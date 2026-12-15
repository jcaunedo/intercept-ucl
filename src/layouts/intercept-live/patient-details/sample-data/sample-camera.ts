import type { CareTeamMember } from "../patient-details";
import { samplePatientBaseRecords, sampleScenarioCareTeams } from "./sample-patient-records";
import type { CameraPerson, CameraPreset, CameraSession, PatientCamera } from "../sections/camera-section";

// Synthetic data (PRD Patient details PDP-150): every Census patient's bedside camera. Who's here comes from each
// record's care team (`sample-patient-records.ts`), with what each person is doing now; anyone else in the room (a
// respiratory therapist, a perfusionist) is added per patient. Cameras and consent follow the hospital: Sidney is
// all-party, so a huddle waits for consent before the AI Scribe listens (NTE-073); Alliance's cameras have no pump preset;
// Chadron's med-surg room has only bed and monitor; Bridgeport's has only bed and monitor and no two-way audio. Sidney
// took Harbor Point General's cameras and consent on Nov 6, 2026, with its patients, when Harbor Point became
// Bridgeport (user's call); until then Sidney's cameras had no two-way audio and no door preset.

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const preset = {
	bed: { id: "bed", label: "Bed" },
	monitor: { id: "monitor", label: "Monitor" },
	pumps: { id: "pumps", label: "Pumps" },
	door: { id: "door", label: "Door" },
} satisfies Record<CameraPreset["id"], CameraPreset>;

const hospitals = {
	alliance: { presets: [preset.bed, preset.monitor, preset.door], talk: true, consent: "one-party" },
	sidney: { presets: [preset.bed, preset.monitor, preset.pumps, preset.door], talk: true, consent: "all-party" },
	chadron: { presets: [preset.bed, preset.monitor], talk: true, consent: "one-party" },
	bridgeport: { presets: [preset.bed, preset.monitor], talk: false, consent: "one-party" },
	// The hub's own ICU (Scenario 5): every preset, two-way audio, one-party consent.
	regionalWest: { presets: [preset.bed, preset.monitor, preset.pumps, preset.door], talk: true, consent: "one-party" },
} satisfies Record<string, Pick<PatientCamera, "presets" | "talk" | "consent">>;

const presenceOrder: CameraPerson["presence"][] = ["online", "away", "offline"];

// What someone's doing when the patient's spec doesn't say.
const defaultActivity = (member: CareTeamMember) =>
	member.you
		? "Viewing the chart"
		: member.name === "James Turner"
			? "On another patient"
			: member.name === "Maria Ruiz"
				? "Away · on break"
				: { online: "Available", away: "Away", offline: "Off shift" }[member.presence ?? "offline"];

/** Who's here: the patient's care team with what each is doing, plus anyone else in the room; present first, you last. */
function people(patientId: string, activities: Record<string, string>, others: CameraPerson[]): CameraPerson[] {
	const careTeam =
		samplePatientBaseRecords.find((record) => record.id === patientId)?.careTeam ?? sampleScenarioCareTeams[patientId] ?? [];
	const team = careTeam.map(
		(member): CameraPerson => ({
			name: member.name,
			role: member.role,
			initials: member.initials,
			src: member.src,
			tone: member.tone,
			presence: member.presence ?? "offline",
			activity: activities[member.name] ?? defaultActivity(member),
			you: member.you,
		}),
	);
	return [...others, ...team].sort(
		(a, b) => Number(Boolean(a.you)) - Number(Boolean(b.you)) || presenceOrder.indexOf(a.presence) - presenceOrder.indexOf(b.presence),
	);
}

/** A past session: kind, who started it, how long ago (minutes), how long (minutes) and the scribe's note, if any. */
type SessionSpec = [kind: CameraSession["kind"], by: string, ago: number, minutes: number, note?: CameraSession["scribeNote"]];

function camera(
	patientId: string,
	hospital: keyof typeof hospitals,
	room: string,
	activities: Record<string, string>,
	sessions: SessionSpec[],
	others: CameraPerson[] = [],
): PatientCamera {
	return {
		room,
		...hospitals[hospital],
		people: people(patientId, activities, others),
		sessions: sessions
			.map(([kind, by, ago, minutes, scribeNote], index) => ({
				id: `${patientId}-session-${index}`,
				kind,
				by,
				startedAt: minutesAgo(ago),
				minutes,
				scribeNote,
			}))
			.sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
	};
}

/** Someone in the room who isn't on the care team. */
const visitor = (name: string, role: string, initials: string, tone: CameraPerson["tone"], activity: string): CameraPerson => ({
	name,
	role,
	initials,
	tone,
	presence: "online",
	activity,
});

const sampleCameraByPatient: Record<string, PatientCamera> = {
	// Pierce (Regional West, Scenario 5): awake on the ventilator, his nurse charting outside the room.
	p30: sampleScenario5WalterCamera(),
	// Miller: septic shock, ventilated, on pressors.
	p1: camera("p1", "sidney", "Bed 11", { "Kelly Ortiz": "At the bedside", "Laura Mitchell": "Away · in the OR", "James Turner": "Viewing the chart" }, [
		["look-in", "James Turner", 48, 4],
		["huddle", "Joanna Smith", 205, 12, "drafted"],
		["huddle", "Maria Ruiz", 1180, 9, "signed"],
	]),
	// Johnson: ARDS, proned.
	p2: camera(
		"p2",
		"sidney",
		"Bed 3",
		{ "Brooke Sullivan": "At the bedside", "Laura Mitchell": "Rounding in the unit" },
		[
			["huddle", "Joanna Smith", 90, 14, "drafted"],
			["look-in", "Maria Ruiz", 370, 3],
		],
		[visitor("Lena Fox", "Respiratory therapist", "LF", 5, "At the bedside · prone check")],
	),
	p3: camera("p3", "sidney", "Bed 7", { "Tara Becker": "At the bedside", "Ellen Parker": "Away · family meeting", "James Turner": "Viewing the chart" }, [
		["look-in", "James Turner", 25, 5],
		["huddle", "Joanna Smith", 300, 10, "signed"],
	]),
	p4: camera("p4", "sidney", "Bed 5", { "Grace Holloway": "Charting at the station", "Daniel Reyes": "At the bedside" }, [
		["look-in", "Joanna Smith", 70, 3],
		["look-in", "Maria Ruiz", 520, 2],
	]),
	// Carter: on NIV, Kelly also covers Miller in Bed 11.
	p5: camera("p5", "sidney", "Bed 6", { "Kelly Ortiz": "In Bed 11", "Laura Mitchell": "Away · in the OR" }, [
		["look-in", "James Turner", 15, 6],
		["huddle", "Maria Ruiz", 400, 8, "drafted"],
	]),
	p6: camera("p6", "sidney", "Bed 2", { "Lucy Hart": "At the bedside" }, [["look-in", "Maria Ruiz", 240, 2]]),
	p7: camera("p7", "sidney", "Bed 12", { "Hannah Cole": "Gowning in · contact isolation", "Samuel Grant": "Away · in the OR" }, [
		["look-in", "Joanna Smith", 130, 4],
	]),
	p8: camera("p8", "sidney", "Bed 14", { "Rachel Dixon": "Charting at the station", "Laura Mitchell": "Away · in the OR" }, [
		["look-in", "James Turner", 600, 2],
	]),
	// Harris: a vent-order mismatch.
	p9: camera(
		"p9",
		"sidney",
		"Bed 8",
		{ "Kelly Ortiz": "In Bed 11", "Laura Mitchell": "Away · in the OR" },
		[
			["huddle", "Joanna Smith", 55, 9, "drafted"],
			["look-in", "James Turner", 200, 3],
		],
		[visitor("Owen Price", "Respiratory therapist", "OP", 9, "At the bedside · checking vent settings")],
	),
	// Moore: on CRRT and norepinephrine.
	p10: camera("p10", "sidney", "Bed 4", { "Rachel Dixon": "At the bedside", "Nathan Brooks": "Rounding in the unit" }, [
		["huddle", "James Turner", 80, 11, "signed"],
		["look-in", "Maria Ruiz", 380, 4],
	]),
	p11: camera("p11", "sidney", "Bed 1", { "Amy Dalton": "At the bedside", "Helen Foster": "At the bedside" }, [
		["look-in", "Joanna Smith", 35, 5],
	]),
	p12: camera("p12", "sidney", "Bed 2", { "Amy Dalton": "On another patient", "Victor Hale": "Away · in clinic" }, [
		["look-in", "Maria Ruiz", 150, 3],
		["huddle", "Joanna Smith", 1300, 15, "signed"],
	]),
	// Walker: VA-ECMO, with the perfusionist in the room.
	p13: camera(
		"p13",
		"sidney",
		"Bed 3",
		{ "Grace Holloway": "At the bedside", "Daniel Reyes": "At the bedside", "James Turner": "Viewing the chart" },
		[
			["huddle", "Joanna Smith", 20, 16, "drafted"],
			["huddle", "Maria Ruiz", 330, 10, "signed"],
		],
		[visitor("Mark Hadley", "Perfusionist", "MH", 2, "At the ECMO console")],
	),
	p14: camera("p14", "sidney", "Bed 9", { "Lucy Hart": "On another patient", "Ellen Parker": "At the bedside" }, [
		["look-in", "James Turner", 95, 4],
	]),
	// Hayes: no one from Intercept has looked in yet; Dr. Weller is on call from home.
	p15: camera("p15", "chadron", "Bed 4", { "Kayla Brandt": "At the bedside", "Tom Weller": "On call from home" }, []),
	// Erickson: asleep; his nurse is with Hayes next door.
	p16: camera("p16", "chadron", "Bed 6", { "Kayla Brandt": "With another patient", "Tom Weller": "On call from home" }, []),
	// Carlson and Hansen: asleep on the same floor.
	p19: camera("p19", "chadron", "Bed 2", { "Kayla Brandt": "With another patient", "Tom Weller": "On call from home" }, []),
	p20: camera("p20", "chadron", "Bed 8", { "Kayla Brandt": "With another patient", "Tom Weller": "On call from home" }, []),
	p17: camera("p17", "alliance", "Bed 10", { "Ashley Bell": "At the bedside", "Marcus Reed": "Away · in the OR" }, [
		["look-in", "James Turner", 180, 3],
	]),
	p18: camera("p18", "alliance", "Bed 5", { "Ashley Bell": "With another patient", "Marcus Reed": "Viewing the chart" }, [
		["look-in", "Joanna Smith", 240, 5],
	]),
	// Jensen: up in the chair after physical therapy.
	p22: camera("p22", "alliance", "Bed 3", { "Ashley Bell": "With another patient", "Marcus Reed": "Viewing the chart" }, [
		["look-in", "James Turner", 300, 3],
	]),
	// Bridgeport's floor: one nurse for all four rooms, the physician off shift. Peterson and Jacobs are asleep.
	p25: camera("p25", "bridgeport", "Bed 1", { "Brittany Cole": "With another patient" }, []),
	// Lambert: in droplet isolation; her nurse gowned at the bedside.
	p26: camera("p26", "bridgeport", "Bed 2", { "Brittany Cole": "At the bedside" }, [["look-in", "Maria Ruiz", 240, 3]]),
	p27: camera("p27", "bridgeport", "Bed 6", { "Brittany Cole": "With another patient" }, []),
	// Hughes: her husband at the bedside.
	p28: camera("p28", "bridgeport", "Bed 4", { "Brittany Cole": "With another patient" }, [], [
		visitor("Dennis Hughes", "Husband", "DH", 3, "At the bedside"),
	]),
	// Ramirez: in the ED, her nurse checking her peak flow.
	p29: camera("p29", "bridgeport", "Bay 1", { "Kelsey Morgan": "At the bedside", "Ryan Mercer": "With another patient" }, []),
};

/** Dale Reynolds (Scenario 2): ED Bay 3, his nurse, the ED physician and the respiratory therapist at the BiPAP. */
const sampleScenario2Camera = () =>
	camera("p21", "alliance", "Bay 3", { "Megan Foster": "At the bedside", "Brian Keller": "At the bedside" }, [], [
		visitor("Rachel Lindgren", "Respiratory therapist", "RL", 4, "At the BiPAP"),
	]);

/**
 * Rosa Medina (Scenario 3): Sidney ED Bay 2 (Sidney's cameras, all-party consent), at the sepsis screen. Her two ED nurses
 * and the hospitalist APP are at the bedside, with her daughter Elena. No one from Intercept has looked in yet.
 */
const sampleScenario3Camera = () =>
	camera(
		"p23",
		"sidney",
		"Bay 2",
		{ "Ashley Brooks": "At the bedside", "Kristen Webb": "At the bedside · second IV", "Jenna Collins": "At the bedside" },
		[],
		[visitor("Elena Medina", "Daughter", "EM", 5, "At the bedside")],
	);

/**
 * Tyler Kessler (Scenario 4): Bridgeport Med-Surg Bed 3 (its cameras show bed and monitor, one-party consent, no two-way
 * audio), at the alert. The one night RN is at the bedside, the APP on call from home, the day nurse off until 07:00.
 * No one from Intercept has looked in yet.
 */
const sampleScenario4Camera = () =>
	camera(
		"p24",
		"bridgeport",
		"Bed 3",
		{ "Brittany Cole": "At the bedside", "Derek Lawson": "On call from home", "Hannah Price": "Off shift · from 07:00", "Ava Brooks": "Watching the protocol" },
		[],
	);

/**
 * Walter Pierce (Scenario 5): Regional West MICU Bed 4. Before it (`base`), his nurse charting outside and his
 * respiratory therapist on rounds; at the desaturation and after, both at the bedside, with the hub's look-in from
 * yesterday evening. His pulmonologist is off until morning.
 */
function sampleScenario5WalterCamera(stage: "base" | "desat" | "stabilized" = "base") {
	const bedside = stage !== "base";
	return camera(
		"p30",
		"regionalWest",
		"Bed 4",
		{
			"Lauren Fisher": bedside ? "At the bedside" : "Charting outside the room",
			"Kevin Doyle": bedside ? "At the ventilator" : "On rounds",
			"Neil Foster": "Off until 07:00",
		},
		[["look-in", "Joanna Smith", 480, 6]],
	);
}

/**
 * Linda Shaw (Scenario 5): Sidney ED Bay 4 (Sidney's cameras, all-party consent), at her stroke alert. Her two ED nurses
 * and the hospitalist APP at the bedside, with her husband Ron. No one from Intercept has looked in yet.
 */
const sampleScenario5LindaCamera = () =>
	camera(
		"p31",
		"sidney",
		"Bay 4",
		{ "Ashley Brooks": "At the bedside · NIHSS", "Kristen Webb": "At the bedside · labetalol", "Jenna Collins": "At the bedside" },
		[],
		[visitor("Ron Shaw", "Husband", "RS", 6, "At the bedside")],
	);

export {
	sampleCameraByPatient,
	sampleScenario2Camera,
	sampleScenario3Camera,
	sampleScenario4Camera,
	sampleScenario5LindaCamera,
	sampleScenario5WalterCamera,
};
