import type { FeedState, HospitalFeed, HospitalSetting, PlatformHospital } from "../administration-data";

// Every hospital on the platform (PRD System Administration SYA-010), synthetic: the network's five and one still setting
// up. A hospital's feeds and settings say what a patient's EMR tab says of the same hospital (`sample-epic.ts`): Sidney's
// lab results are late and its charted vitals 92 minutes behind, and only Alliance, Sidney and Regional West take notes
// back. What the network calls each record system is `sampleHospitals`'.

const DAY = 24 * 60;
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const inDays = (days: number) => new Date(Date.now() + days * DAY * 60_000).toISOString();

type FeedReport = Partial<Pick<HospitalFeed, "state" | "lastMessageAt" | "note">>;

/** The six feeds a hospital sends (SYA-021), up to date unless `reports` says otherwise. */
function feeds(ehr: string, platforms: { ventilators: string; pumps: string }, reports: Record<string, FeedReport> = {}): HospitalFeed[] {
	const feed = (id: string, name: string, carries: string, platform: string, minutes: number): HospitalFeed => {
		const report = reports[id] ?? {};
		const state: FeedState = report.state ?? "current";
		return {
			id,
			name,
			carries,
			platform: state === "not-connected" ? undefined : platform,
			lastMessageAt: state === "not-connected" ? undefined : minutesAgo(minutes),
			...report,
			state,
		};
	};
	return [
		feed("monitors", "Bedside monitors", "Vitals, waveforms, device alarms", "GE CARESCAPE", 0),
		feed("ventilators", "Ventilators", "Settings, measured values, alarms", platforms.ventilators, 1),
		feed("pumps", "Infusion pumps", "Drugs, rates, status", platforms.pumps, 1),
		feed("labs", "Lab results", "Labs and microbiology", `${ehr} lab interface`, 9),
		feed("adt", "Admissions and transfers", "Who is where", "ADT interface", 18),
		feed("ehr", "EHR", "The chart, orders and notes, and what Intercept writes back", ehr, 6),
	];
}

const consent = "One-party";

/** What the hospital set for itself (PRD Client Administration), the same names as its own pages. */
function settings(options: { notes: boolean; thresholds: string; sepsis: string; by: string; changedDaysAgo: number }): HospitalSetting[] {
	const changed = (days: number) => ({ changedAt: minutesAgo((options.changedDaysAgo + days) * DAY), changedBy: options.by });
	return [
		{ id: "notes", name: "Note write-back", value: options.notes ? "On" : "Off", ...changed(42) },
		{ id: "orders", name: "Order write-back", value: "On", ...changed(42) },
		{ id: "thresholds", name: "Alert thresholds", value: options.thresholds, ...changed(0) },
		{ id: "sepsis", name: "Sepsis protocol", value: options.sepsis, ...changed(17) },
		{ id: "consent", name: "Recording consent", value: consent, ...changed(90) },
	];
}

const shared = { timeZoneName: "Mountain Time", status: "active" as const };

const samplePlatformHospitals: PlatformHospital[] = [
	{
		id: "regional-west",
		name: "Regional West",
		city: "Scottsbluff, NE",
		role: "Hub",
		ehr: "Epic",
		...shared,
		feeds: feeds("Epic", { ventilators: "Dräger", pumps: "B. Braun" }, { ehr: { lastMessageAt: minutesAgo(4) } }),
		settings: settings({ notes: true, thresholds: "Version 4", sepsis: "Regional West sepsis protocol, version 3", by: "Denise Keller", changedDaysAgo: 21 }),
	},
	{
		id: "sidney",
		name: "Sidney Regional",
		city: "Sidney, NE",
		role: "Spoke",
		ehr: "Meditech",
		...shared,
		feeds: feeds(
			"Meditech",
			{ ventilators: "Dräger", pumps: "B. Braun" },
			{
				labs: { state: "delayed", lastMessageAt: minutesAgo(42), note: "Results are arriving late today. Monitors, ventilators and pumps are up to date." },
				ehr: { state: "delayed", lastMessageAt: minutesAgo(92), note: "No charted vitals for about 90 minutes. Notes and orders still go through." },
			},
		),
		settings: settings({ notes: true, thresholds: "Version 6", sepsis: "Sidney sepsis protocol, version 2", by: "Nancy Hollis", changedDaysAgo: 2 }),
	},
	{
		id: "alliance",
		name: "Alliance Community",
		city: "Alliance, NE",
		role: "Spoke",
		ehr: "Cerner",
		...shared,
		feeds: feeds("Cerner", { ventilators: "Dräger", pumps: "B. Braun" }),
		settings: settings({ notes: true, thresholds: "Version 2", sepsis: "None of its own: SEP-1 only", by: "Robert Lang", changedDaysAgo: 34 }),
	},
	{
		id: "bridgeport",
		name: "Bridgeport Valley",
		city: "Bridgeport, NE",
		role: "Spoke",
		ehr: "TruBridge",
		...shared,
		// No ICU: it keeps no ventilated patient, so it has nothing to connect there.
		feeds: feeds("TruBridge", { ventilators: "", pumps: "B. Braun" }, { ventilators: { state: "not-connected" }, ehr: { lastMessageAt: minutesAgo(35) } }),
		settings: settings({ notes: false, thresholds: "Version 1", sepsis: "None of its own: SEP-1 only", by: "Cheryl Dunbar", changedDaysAgo: 58 }),
	},
	{
		id: "chadron",
		name: "Chadron Memorial",
		city: "Chadron, NE",
		role: "Spoke",
		ehr: "Meditech",
		...shared,
		feeds: feeds("Meditech", { ventilators: "", pumps: "B. Braun" }, { ventilators: { state: "not-connected" }, ehr: { lastMessageAt: minutesAgo(40) } }),
		settings: settings({ notes: false, thresholds: "Version 2", sepsis: "Chadron sepsis protocol, version 1", by: "Linda Foster", changedDaysAgo: 13 }),
	},
	{
		// On the platform and not live: it has no patients, so no other page lists it.
		id: "ash-hollow",
		name: "Ash Hollow Memorial",
		city: "Oshkosh, NE",
		role: "Spoke",
		ehr: "Meditech",
		timeZoneName: "Mountain Time",
		status: "setting-up",
		feeds: [],
		settings: [],
		setup: {
			goLiveOn: inDays(41),
			steps: [
				{ name: "Agreement signed", state: "done" },
				{ name: "Network and devices", state: "done", detail: "Cameras installed in the ED and on Med-Surg" },
				{ name: "Data feeds", state: "in-progress", detail: "Bedside monitors and lab results are being tested" },
				{ name: "Settings and protocols", state: "not-started" },
				{ name: "Staff training", state: "not-started" },
				{ name: "Go live", state: "not-started" },
			],
		},
	},
];

export { samplePlatformHospitals };
