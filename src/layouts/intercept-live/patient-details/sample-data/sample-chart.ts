import { sampleDirectoryPatients } from "../../sample-data/sample-census";
import type { PatientRecord } from "../patient-details";
import { samplePatientBaseRecords } from "./sample-patient-records";
import type {
	ChartCulture,
	ChartHomeMedication,
	ChartImagingReport,
	ChartReportSection,
	ChartMedicalCondition,
	ChartProblem,
	ChartSurgicalProcedure,
	ChartResult,
	ChartResultPanel,
	PatientChart,
} from "../sections/chart-section";
import type { PatientNote } from "../sections/notes-section";
import { sampleChartBackground } from "./sample-chart-background";
import { sampleEhrByHospital, sampleEhrFor } from "../../sample-data/sample-ehr";

// Synthetic data (PRD Patient details PDP-150): every Census patient's record at their hospital. Each chart is built
// from the patient's base record (`sample-patient-records.ts`), so its results hold their key labs with the same values
// and times, its problems start with their diagnosis, and its allergies match the Patient Header. A short spec per
// patient adds the rest: history, home medications, more results, cultures and reports. Sarah Miller (`p1`) is the
// reference: her last ABG and the labs in her sepsis story (lactate 4.1 up from 2.2, cultures before antibiotics).

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const hoursAgo = (hours: number) => minutesAgo(hours * 60);
/**
 * When a resulted sample was collected: `turnaround` minutes before it resulted, 40 by default, the turnaround Lab
 * trends' history uses (`sample-lab-trends.ts`), so a test's latest point sits with its earlier draws. The scenarios
 * pass 0: their nights play in minutes, so 40 would put a stage's result before the checks the story had just shown.
 */
const collectedBefore = (resultedAt: string | undefined, turnaround: number) =>
	resultedAt ? new Date(Date.parse(resultedAt) - turnaround * 60_000).toISOString() : undefined;
/**
 * "0.4 mg by mouth at bedtime" → "0.4 mg" and "Oral at bedtime": the amount, then the route and frequency, as the Chart
 * tab's Home medications show them. An instruction without a leading amount ("Nightly", "160/4.5 mcg inhaled, 2 puffs twice a day")
 * stays whole.
 */
function splitInstruction(instruction: string) {
	const match = instruction.match(/^([\d.,/]+\s*(?:mg|mcg|g|mL|units?|puffs?|inhalations?))\b[,\s]*(.*)$/);
	if (!match || !match[2]) return { dose: instruction };
	const schedule = match[2]
		.replace(/^by mouth\b/, "oral")
		.replace(/\bby mouth\b/, "orally")
		.replace(/\b(SC|subcut|under the skin)\b/, "subcutaneous");
	return { dose: match[1], schedule: schedule.charAt(0).toUpperCase() + schedule.slice(1) };
}

/**
 * When and by whom the functional baseline was taken: the bedside or ED nurse's admission assessment, about 30 min after
 * admission (20 min after arrival in the emergency department), never in the future. Its note carries the same id.
 */
function functionalAssessment(record: PatientRecord, emergencyDepartment?: boolean) {
	const nurse = record.careTeam?.find((member) => /nurse/i.test(member.role));
	const after = (emergencyDepartment ? 20 : 30) * 60_000;
	// On the admission's day ("Assessed on admission, Nov 28"), even for a patient admitted just before midnight.
	const admitted = new Date(record.admittedAt ?? "");
	const endOfDay = new Date(admitted.getFullYear(), admitted.getMonth(), admitted.getDate(), 23, 59).getTime();
	const at = new Date(Math.min(admitted.getTime() + after, endOfDay, Date.now() - 5 * 60_000)).toISOString();
	return {
		at,
		by: nurse ? `${nurse.name}, RN` : undefined,
		organization: nurse?.organization,
		setting: emergencyDepartment ? ("emergency" as const) : ("admission" as const),
		noteId: `${record.id}-functional-assessment`,
	};
}

/**
 * The patient's notes with the admission nursing assessment the Chart's Functional baseline comes from, written from the
 * same baseline, so the card and the note never disagree. Added once, whatever builds the notes.
 */
function withFunctionalAssessmentNote(notes: PatientNote[], chart: PatientChart | undefined): PatientNote[] {
	const assessment = chart?.functionalAssessment;
	if (!assessment?.noteId || !chart?.functionalBaseline?.length || notes.some((note) => note.id === assessment.noteId)) return notes;
	const [name] = (assessment.by ?? "").split(", ");
	const note: PatientNote = {
		id: assessment.noteId,
		type: assessment.setting === "emergency" ? "ED nursing assessment" : "Nursing admission assessment",
		author: { name: name || "Bedside nurse", role: "RN", organization: assessment.organization },
		at: assessment.at,
		origin: "hospital",
		status: "signed",
		sections: [
			{
				heading: "Functional baseline",
				text: chart.functionalBaseline.map((fact) => `${fact.label}: ${fact.value}.`).join("\n"),
			},
			...(chart.precautions?.length
				? [{ heading: "Precautions", text: chart.precautions.map((item) => (item.detail ? `${item.name}: ${item.detail}.` : `${item.name}.`)).join("\n") }]
				: []),
		],
	};
	return [...notes, note];
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const words = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 1);

/**
 * The medical history as the Chart's table reads it: each condition with when it was diagnosed, its clinical details and
 * its status. "COPD, mild · no home oxygen" → COPD, details "Mild · No home oxygen". A leading year or age in the details
 * is the diagnosis ("Stroke · 2024, left-sided weakness"); otherwise it's the onset of the problem the condition is (every
 * word of the condition in the problem's name), whose clinical status it takes too. Resolved and remitted problems join
 * it, as history the team no longer manages.
 */
function medicalHistory(items: string[], problems: ChartProblem[]): ChartMedicalCondition[] {
	const conditions = items.map((item): ChartMedicalCondition => {
		const [full, rawDetail] = item.split(" · ");
		const [name, ...qualifier] = full.split(", ");
		const lead = rawDetail?.match(/^(\d{4}|childhood|since age \d+)\b[,;]?\s*(.*)$/i);
		const detail = [qualifier.join(", "), lead ? lead[2] : rawDetail].filter(Boolean).map((part) => capitalize(part!)).join(" · ");
		// The problem is this condition when its name starts with it ("COPD, mild" for COPD, not "Dysphagia after stroke"
		// for Stroke), chronic or past ones first: this stay's acute problems are the illness, not its history.
		const key = words(name).join(" ");
		const problem = problems
			.filter((candidate) => candidate.type === "chronic" || !["active", "recurrence", "relapse"].includes(candidate.status))
			.find((candidate) => words(candidate.name).join(" ").startsWith(key));
		return {
			name,
			diagnosed: lead ? capitalize(lead[1].replace(/^since /i, "")) : problem?.onset,
			detail: detail || undefined,
			status: problem?.status,
		};
	});
	const past = problems
		.filter((problem) => problem.status === "resolved" || problem.status === "remission" || problem.status === "inactive")
		.filter((problem) => !conditions.some((condition) => words(problem.name).join(" ").startsWith(words(condition.name).join(" "))))
		.map((problem): ChartMedicalCondition => ({ name: problem.name, diagnosed: problem.onset, status: problem.status }));
	return [...conditions, ...past];
}

/**
 * The surgical history as the Chart's table reads it: each procedure with its date and details. "Debridement, left thigh ·
 * yesterday" → Debridement, the date a day back, details "Left thigh · This admission". The operation the stay is about
 * ("post-op day 2") takes its date and day from `surgeryHours`, the same count as the Reason for admission card; "this
 * admission" the admission's date; "2 days ago" its date. A year stays a year.
 */
function surgicalHistory(
	items: string[],
	admittedHours: number,
	admittedAt: string | undefined,
	surgeryHours: number | undefined,
	surgeryDay: number | undefined,
): ChartSurgicalProcedure[] {
	return items.map((item) => {
		const [full, rawWhen = ""] = item.split(" · ");
		const [name, ...qualifier] = full.split(", ");
		const [when, ...rest] = rawWhen.split(", ");
		let date: string | undefined;
		let stay: string | undefined;
		const daysAgo = when.match(/^(\d+) days ago$/)?.[1];
		const hours = when === "yesterday" ? 24 : daysAgo ? Number(daysAgo) * 24 : undefined;
		if (/^post-op day \d+$/.test(when)) {
			date = surgeryHours === undefined ? undefined : dayAgo(surgeryHours);
			stay = surgeryDay === undefined ? capitalize(when) : `Post-op day ${surgeryDay}`;
		} else if (when === "this admission") {
			date = admittedAt ? dayAgo(admittedHours) : undefined;
			stay = "This admission";
		} else if (hours !== undefined) {
			date = dayAgo(hours);
			stay = hours <= admittedHours ? "This admission" : undefined;
		} else if (when) {
			date = capitalize(when);
		}
		const detail = [...qualifier, stay, ...rest].filter(Boolean).map((part) => capitalize(part!)).join(" · ");
		return { name, date, detail: detail || undefined };
	});
}

/** Whole calendar days from `iso` to today: 0 the same day, 1 the day after. */
const calendarDaysSince = (iso: string) => {
	const start = new Date(iso);
	const today = new Date();
	return Math.round(
		(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / 86_400_000,
	);
};
/** "Oct 26": the day `hours` ago, for problem onsets. */
const dayAgo = (hours: number) =>
	new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(Date.now() - hours * 3_600_000);

/* -------------------------------------------------------------------------- */
/* Reference ranges (one hospital lab's, shared so flags never contradict)    */
/* -------------------------------------------------------------------------- */

type Panel = "Chemistry" | "Hematology" | "Blood gases" | "Coagulation" | "Cardiac" | "Other";
type Reference = { unit?: string; range: string | { F: string; M: string }; panel: Panel };

const references: Record<string, Reference> = {
	Lactate: { unit: "mmol/L", range: "0.5–2.0", panel: "Chemistry" },
	"Lactate (repeat)": { unit: "mmol/L", range: "0.5–2.0", panel: "Chemistry" },
	Sodium: { unit: "mmol/L", range: "135–145", panel: "Chemistry" },
	Potassium: { unit: "mmol/L", range: "3.5–5.0", panel: "Chemistry" },
	Bicarbonate: { unit: "mmol/L", range: "22–29", panel: "Chemistry" },
	BUN: { unit: "mg/dL", range: "7–20", panel: "Chemistry" },
	Creatinine: { unit: "mg/dL", range: { F: "0.5–1.0", M: "0.7–1.1" }, panel: "Chemistry" },
	Glucose: { unit: "mg/dL", range: "70–140", panel: "Chemistry" },
	Magnesium: { unit: "mg/dL", range: "1.8–2.4", panel: "Chemistry" },
	Albumin: { unit: "g/dL", range: "3.5–5.0", panel: "Chemistry" },
	AST: { unit: "U/L", range: "10–40", panel: "Chemistry" },
	ALT: { unit: "U/L", range: "7–56", panel: "Chemistry" },
	LDH: { unit: "U/L", range: "120–250", panel: "Chemistry" },
	CK: { unit: "U/L", range: "30–170", panel: "Chemistry" },
	CRP: { unit: "mg/L", range: "Under 10", panel: "Chemistry" },
	Bilirubin: { unit: "mg/dL", range: "0.1–1.2", panel: "Chemistry" },
	Procalcitonin: { unit: "ng/mL", range: "Under 0.25", panel: "Chemistry" },
	WBC: { unit: "K/µL", range: "4.5–11.0", panel: "Hematology" },
	Neutrophils: { unit: "%", range: "40–70", panel: "Hematology" },
	Hemoglobin: { unit: "g/dL", range: { F: "12.0–15.5", M: "12.0–17.0" }, panel: "Hematology" },
	Platelets: { unit: "K/µL", range: "150–400", panel: "Hematology" },
	pH: { range: "7.35–7.45", panel: "Blood gases" },
	"PaCO₂": { unit: "mmHg", range: "35–45", panel: "Blood gases" },
	"PaO₂": { unit: "mmHg", range: "80–100", panel: "Blood gases" },
	"HCO₃": { unit: "mmol/L", range: "22–26", panel: "Blood gases" },
	INR: { range: "0.9–1.2", panel: "Coagulation" },
	aPTT: { unit: "s", range: "25–35", panel: "Coagulation" },
	Fibrinogen: { unit: "mg/dL", range: "200–400", panel: "Coagulation" },
	"Anti-Xa": { unit: "units/mL", range: "0.3–0.7", panel: "Coagulation" },
	BNP: { unit: "pg/mL", range: "Under 100", panel: "Cardiac" },
	"NT-proBNP": { unit: "pg/mL", range: "Under 450", panel: "Cardiac" },
	"Troponin I": { unit: "ng/mL", range: "Under 0.04", panel: "Cardiac" },
	"Hemoglobin A1c": { unit: "%", range: "4.0–5.6", panel: "Other" },
	// Shown as the lab reports it; the patient's record carries the flag (Scenario 3's Rosa Medina).
	eGFR: { unit: "mL/min/1.73 m²", range: "Over 60", panel: "Chemistry" },
	"Urine nitrite": { range: "Negative", panel: "Other" },
	"Urine leukocyte esterase": { range: "Negative", panel: "Other" },
	"Urine WBC": { unit: "/hpf", range: "0–5", panel: "Other" },
	"Urine bacteria": { range: "None", panel: "Other" },
	TSH: { unit: "mIU/L", range: "0.4–4.0", panel: "Other" },
	// Scenario 4's Tyler Kessler (DKA): his venous gas, ketones and the gap the protocol closes.
	"pH, venous": { range: "7.31–7.41", panel: "Blood gases" },
	"Anion gap": { unit: "mmol/L", range: "4–12", panel: "Chemistry" },
	"Beta-hydroxybutyrate": { unit: "mmol/L", range: "Under 0.4", panel: "Chemistry" },
	Chloride: { unit: "mmol/L", range: "98–107", panel: "Chemistry" },
	Lipase: { unit: "U/L", range: "13–60", panel: "Chemistry" },
};

const panelOrder: Panel[] = ["Chemistry", "Hematology", "Blood gases", "Coagulation", "Cardiac", "Other"];

const number = (value: string) => Number.parseFloat(value.replace(/,/g, ""));

/** The flag a value earns against its range ("3.5–5.0" or "Under 450"). */
function flagFor(value: string, range: string): ChartResult["flag"] {
	const under = range.match(/^Under ([\d.,]+)/);
	if (under) return number(value) > number(under[1]) ? "high" : undefined;
	const [low, high] = range.split("–").map(number);
	return number(value) < low ? "low" : number(value) > high ? "high" : undefined;
}

/** A previous result with the flag the lab gave it (the sample's own flag rule stands in for the lab). */
const withFlag = (previous: { value: string; at: string } | undefined, range: string | undefined): ChartResult["previous"] =>
	previous && range ? { ...previous, flag: flagFor(previous.value, range) } : previous;

/* -------------------------------------------------------------------------- */
/* Builders                                                                   */
/* -------------------------------------------------------------------------- */

/** A result beyond the key labs: value (null when there's none), and when; flag from the range. */
type ExtraResult = [
	name: string,
	value: string | null,
	options?: {
		minutes?: number;
		previous?: [value: string, minutes: number];
		status?: ChartResult["status"];
		original?: string;
		/** Why a cancelled test wasn't run. */
		reason?: string;
		/** Minutes ago the specimen was collected, for a pending result (a resulted one's is worked back). */
		collected?: number;
	},
];

type ChartSpec = {
	/**
	 * The reason for admission after "81-year-old male ", with `{on}` where the admission day goes ("on Nov 28", or
	 * "today"), e.g. "admitted {on} following a mechanical fall…". The age, sex and day come from the patient's card and
	 * record, so the summary never contradicts them.
	 */
	admission: string;
	/** Onset of each of the record's problems, in its order: hours ago, or a year or month. */
	onsets: (number | string)[];
	/** Problems the record's short list leaves out. */
	moreProblems?: [name: string, onset: number | string][];
	resolved?: [name: string, when: string][];
	medical: string[];
	surgical: string[];
	social: string[];
	home: [name: string, dose: string, inpatient?: ChartHomeMedication["inpatient"]][];
	extras: ExtraResult[];
	/** The ABG before the last one, for its previous values. */
	abgBefore?: [values: string, hours: number];
	/** Ranges this patient reads against instead, e.g. a therapeutic magnesium level. */
	ranges?: Record<string, string>;
	/** For a patient not on the Census yet (a scenario's arrival); everyone else's comes from their card. */
	sex?: "M" | "F";
	/** The same, for the age. */
	age?: number;
	/** The same, for the hospital, whose record system is the chart's source. */
	hospital?: string;
	/**
	 * Who noted the problems, when it isn't the attending of record (an MD), e.g. a hospitalist APP leading an ED
	 * encounter.
	 */
	notedBy?: string;
	cultures: ChartCulture[];
	imaging: ChartImagingReport[];
};

const culture = (
	specimen: string,
	collectedHours: number,
	status: ChartCulture["status"],
	summary: string,
	more: Partial<ChartCulture> & { updatedHours?: number } = {},
): ChartCulture => {
	const { updatedHours, ...rest } = more;
	return {
		specimen,
		collectedAt: hoursAgo(collectedHours),
		status,
		summary,
		updatedAt: updatedHours === undefined ? undefined : hoursAgo(updatedHours),
		...rest,
	};
};

// Who reads each hospital's imaging. Sidney's ICU studies keep the radiologist who read them at Harbor Point General,
// which became Bridgeport on Nov 6, 2026 (user's call); a critical access hospital like Bridgeport sends its studies to
// teleradiology.
const radiologists = {
	"Alliance Community": "Owen Mitchell, MD, Teleradiology",
	"Sidney Regional": "Farah Hadley, MD, Radiology",
	"Chadron Memorial": "Neil Carver, MD, Teleradiology",
	"Bridgeport Valley": "Claire Donovan, MD, Teleradiology",
	// The hub's own radiologists read Regional West's studies (Scenario 5).
	"Regional West": "Paul Hendricks, MD, Radiology",
} as Record<string, string>;

const report = (
	study: string,
	hours: number,
	impression: string,
	findings: string,
	readBy: string,
	status: ChartImagingReport["status"] = "final",
): ChartImagingReport => {
	// Its history: a preliminary report about 25 minutes after the study, then, when final, the signed report later
	// (half the time since, at most 6 hours after the study), never in the future.
	const preliminaryHours = hours > 0.5 ? hours - 25 / 60 : hours / 2;
	const finalHours = Math.max(0.05, hours - Math.max(0.75, Math.min(hours / 2, 6)));
	const history = [
		{ label: "Preliminary report", at: hoursAgo(preliminaryHours), by: readBy },
		...(status === "final" ? [{ label: "Final report", at: hoursAgo(Math.min(finalHours, preliminaryHours - 0.05)), by: readBy }] : []),
	];
	return { study, performedAt: hoursAgo(hours), status, impression, findings, readBy, history };
};

/** A report with its full text in parts (Indication, Comparison, Technique, Findings), as a long CT or an echo has. */
const withSections = (base: ChartImagingReport, sections: ChartReportSection[]): ChartImagingReport => ({ ...base, sections });

/** "pH 7.29 · PaCO₂ 46 · …" as name and value pairs. */
const abgValues = (values: string) =>
	values.split(" · ").map((part) => {
		const [name, value] = part.split(" ");
		return { name, value };
	});

function buildChart(record: PatientRecord, spec: ChartSpec, turnaround = 40): PatientChart {
	const patient = sampleDirectoryPatients.find((item) => item.id === record.id);
	const sex = spec.sex ?? (patient?.sex === "M" ? "M" : "F");
	const rangeOf = (name: string) => {
		const reference = references[name];
		if (spec.ranges?.[name]) return spec.ranges[name];
		if (!reference) return undefined;
		return typeof reference.range === "string" ? reference.range : reference.range[sex];
	};
	const attending = record.careTeam?.find((member) => member.role === "Attending of record")?.name;
	const notedBy = spec.notedBy ?? (attending ? `${attending}, MD` : undefined);
	const onset = (value: number | string) => (typeof value === "number" ? dayAgo(value) : value);
	const labs = record.labs ?? [];
	// Most of the key labs come from one morning draw; the extras result with it.
	const morning = labs.find((lab) => lab.name === "Creatinine" || lab.name === "Hemoglobin")?.resultedAt ?? labs[0]?.resultedAt ?? minutesAgo(120);

	const results: (ChartResult & { panel: Panel })[] = [
		...labs.map((lab) => ({
			name: lab.name,
			value: lab.value,
			unit: lab.unit || references[lab.name]?.unit,
			range: rangeOf(lab.name),
			flag: lab.flag,
			status: lab.value === undefined ? ("pending" as const) : undefined,
			resultedAt: lab.resultedAt,
			// A pending lab's collection time is the record's; a resulted one's is worked back from when it resulted.
			collectedAt: lab.collectedAt ?? collectedBefore(lab.resultedAt, turnaround),
			previous: withFlag(lab.previous, rangeOf(lab.name)),
			panel: references[lab.name]?.panel ?? "Other",
		})),
		...spec.extras.map(([name, value, options = {}]) => {
			const range = rangeOf(name);
			const resultedAt = value === null ? undefined : options.minutes === undefined ? morning : minutesAgo(options.minutes);
			return {
				name,
				value: value ?? undefined,
				unit: references[name]?.unit,
				range,
				flag: value !== null && range ? flagFor(value, range) : undefined,
				status: options.status,
				original: options.original,
				reason: options.reason,
				resultedAt,
				collectedAt: options.collected === undefined ? collectedBefore(resultedAt, turnaround) : minutesAgo(options.collected),
				previous: options.previous ? withFlag({ value: options.previous[0], at: minutesAgo(options.previous[1]) }, range) : undefined,
				panel: references[name]?.panel ?? "Other",
			};
		}),
	];

	const abg = record.ventilator?.abg;
	if (abg) {
		const before = spec.abgBefore ? abgValues(spec.abgBefore[0]) : [];
		for (const { name, value } of abgValues(abg.values)) {
			const range = rangeOf(name);
			const previous = before.find((item) => item.name === name);
			results.push({
				name,
				value,
				unit: references[name]?.unit,
				range,
				flag: range ? flagFor(value, range) : undefined,
				resultedAt: abg.collectedAt,
				collectedAt: abg.collectedAt,
				previous: previous && spec.abgBefore ? withFlag({ value: previous.value, at: hoursAgo(spec.abgBefore[1]) }, range) : undefined,
				panel: "Blood gases",
			});
		}
	}

	const panels: ChartResultPanel[] = panelOrder
		.map((panel) => ({
			name: panel,
			results: results.filter((result) => result.panel === panel).map(({ panel: _panel, ...result }) => result),
		}))
		.filter((panel) => panel.results.length);

	const background = sampleChartBackground[record.id];
	// A problem from this stay (an onset in hours) is acute; one with a year or a month is chronic.
	const problemType = (when: number | string | undefined) => (typeof when === "string" ? ("chronic" as const) : ("acute" as const));
	// Each problem's history: when it was noted, then any change of clinical status (the background's).
	const withHistory = (problem: ChartProblem, notedHours?: number): ChartProblem => {
		const changes = background?.problemChanges?.[problem.name] ?? [];
		const noted = notedHours === undefined ? [] : [{ at: hoursAgo(notedHours), status: "active" as const, by: problem.notedBy }];
		const history = [...noted, ...changes.map((change) => ({ at: hoursAgo(change.at), status: change.status, by: change.by ?? problem.notedBy }))];
		return { ...problem, status: changes.at(-1)?.status ?? problem.status, history: history.length ? history : undefined };
	};
	const admittedHours = record.admittedAt ? (Date.now() - Date.parse(record.admittedAt)) / 3_600_000 : 0;

	const problems: ChartProblem[] = [
		...(record.diagnosis
			? [withHistory({ name: record.diagnosis, status: "active", type: "acute", onset: dayAgo(admittedHours), notedBy }, admittedHours)]
			: []),
		...(record.problems ?? []).map((name, index) => {
			const when = spec.onsets[index];
			return withHistory(
				{
					name,
					status: "active",
					type: problemType(when),
					onset: when === undefined ? undefined : onset(when),
					notedBy: typeof when === "number" ? notedBy : undefined,
				},
				typeof when === "number" ? when : undefined,
			);
		}),
		...(spec.moreProblems ?? []).map(([name, when]) =>
			withHistory({ name, status: "active", type: problemType(when), onset: onset(when), notedBy }, typeof when === "number" ? when : undefined),
		),
		...(spec.resolved ?? []).map(([name, when]) => ({ name, status: "resolved" as const, type: "acute" as const, onset: when })),
	];

	const age = spec.age ?? patient?.age;
	const admittedDay = record.admittedAt
		? new Date(record.admittedAt).toDateString() === new Date().toDateString()
			? "today"
			: `on ${new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(record.admittedAt))}`
		: "today";
	const admissionReason = `${age ? `${age}-year-old ` : ""}${sex === "M" ? "male" : "female"} ${spec.admission.replace("{on}", admittedDay)}`;

	const surgeryDay = background?.surgeryHours === undefined ? undefined : calendarDaysSince(hoursAgo(background.surgeryHours));

	const updatedAt = results.reduce<string>(
		(latest, result) => (result.resultedAt && result.resultedAt > latest ? result.resultedAt : latest),
		hoursAgo(24),
	);

	return {
		source: spec.hospital ? (sampleEhrByHospital[spec.hospital] ?? "Epic") : sampleEhrFor(record.id),
		updatedAt,
		admissionReason: admissionReason.charAt(0).toUpperCase() + admissionReason.slice(1),
		admissionHeadline: background?.headline,
		admittedAt: record.admittedAt,
		surgeryAt: background?.surgeryHours === undefined ? undefined : hoursAgo(background.surgeryHours),
		inEmergencyDepartment: background?.emergencyDepartment,
		problems,
		// No list at all is "not recorded"; an empty one is the record's "No known allergies" (as the Patient Header).
		allergies: record.allergies?.map((substance) => ({ substance, ...allergyDetails[substance] })),
		medicalHistory: medicalHistory(spec.medical, problems),
		surgicalHistory: surgicalHistory(spec.surgical, admittedHours, record.admittedAt, background?.surgeryHours, surgeryDay),
		socialHistory: spec.social,
		familyHistory: (background?.family ?? []).map((item) => {
			const [name, detail] = item.split(" · ");
			return { name, detail };
		}),
		functionalBaseline: (background?.baseline ?? []).map(([label, value]) => ({ label, value })),
		functionalAssessment: background && record.admittedAt ? functionalAssessment(record, background.emergencyDepartment) : undefined,
		immunizations: (background?.immunizations ?? []).map(([name, when]) => ({ name, when })),
		implantedDevices: (background?.devices ?? []).map(([name, detail]) => ({ name, detail })),
		conditionSpecific: background
			? { name: background.condition.name, items: background.condition.items.map(([label, value]) => ({ label, value })) }
			: undefined,
		homeMedications: spec.home.map(([name, instruction, inpatient]) => ({ name, ...splitInstruction(instruction), inpatient })),
		panels,
		cultures: spec.cultures,
		imaging: spec.imaging,
	};
}

const allergyDetails: Record<string, { reaction: string; severity: "mild" | "moderate" | "severe" }> = {
	Penicillin: { reaction: "Rash, hives", severity: "moderate" },
	"Sulfa drugs": { reaction: "Rash", severity: "mild" },
	"Iodinated contrast": { reaction: "Hives", severity: "moderate" },
	Latex: { reaction: "Contact dermatitis", severity: "mild" },
	Codeine: { reaction: "Nausea and vomiting", severity: "mild" },
	Morphine: { reaction: "Itching, hives", severity: "moderate" },
	Shellfish: { reaction: "Anaphylaxis", severity: "severe" },
	Sulfonamides: { reaction: "Rash", severity: "mild" },
};

/* -------------------------------------------------------------------------- */
/* Patients                                                                   */
/* -------------------------------------------------------------------------- */

const sidneyIcu = "Alan Reyes, MD, Radiology";
const alliance = radiologists["Alliance Community"];
const sidney = radiologists["Sidney Regional"];
const chadron = radiologists["Chadron Memorial"];
const bridgeport = radiologists["Bridgeport Valley"];
const regionalWest = radiologists["Regional West"];
const day = 1520;

// Walter Pierce (Regional West, Scenario 5): severe COPD on home oxygen, obesity with sleep apnea, ventilated 2 days.
// Penicillin allergy, so azithromycin alone for the exacerbation. Respiratory panel negative.
const pierceChart: ChartSpec = {
	admission:
		"admitted {on} with acute on chronic hypercapnic respiratory failure from a COPD exacerbation, intubated on arrival. Remains on mechanical ventilation, steroids and azithromycin, in the setting of severe COPD on home oxygen and obesity with obstructive sleep apnea.",
	onsets: ["2014", "2009", "2006"],
	medical: [
		"COPD, severe (GOLD 3) · FEV₁ 38% predicted, home oxygen 2 L since 2022",
		"Obesity, BMI 41, with obstructive sleep apnea · CPAP at home, not always worn",
		"Hypertension",
		"COPD exacerbations · two in the last year, one intubated (2025)",
	],
	surgical: ["Cholecystectomy · 2011"],
	social: ["Former smoker, 50 pack-years, quit 2019", "No alcohol", "Lives with his wife in Scottsbluff", "Retired rail yard worker", "Medicare"],
	home: [
		["Tiotropium", "18 mcg inhaled daily", "continued"],
		["Budesonide-formoterol", "160/4.5 mcg inhaled, 2 puffs twice a day", "changed"],
		["Albuterol", "2 puffs inhaled every 4 h as needed", "changed"],
		["Home oxygen", "2 L/min by nasal cannula", "held"],
		["Lisinopril", "20 mg by mouth daily", "held"],
		["CPAP", "10 cmH₂O at night", "held"],
	],
	extras: [
		["Sodium", "139", { minutes: 300 }],
		["Magnesium", "2.0", { minutes: 300 }],
		["Platelets", "248", { minutes: 300 }],
		["Procalcitonin", "0.12", { minutes: 1700 }],
	],
	abgBefore: ["pH 7.21 · PaCO₂ 82 · PaO₂ 58 · HCO₃ 33", 50],
	cultures: [
		culture("Respiratory pathogen panel", 51, "final", "Negative for influenza, RSV and SARS-CoV-2.", { updatedHours: 48 }),
		culture("Sputum culture", 50, "final", "Normal respiratory flora.", { updatedHours: 26 }),
	],
	imaging: [
		report(
			"Chest X-ray, portable",
			20,
			"Endotracheal tube 4 cm above the carina. Hyperinflation. No pneumothorax or consolidation.",
			"Tube in good position. Hyperinflated lungs, flattened diaphragms. No focal consolidation, effusion or pneumothorax. Heart size normal.",
			regionalWest,
		),
	],
};

const chartSpecs: Record<string, ChartSpec> = {
	p30: pierceChart,
	// Sarah Miller: cultures ×2 drawn just before vancomycin and aztreonam went in, 30 min ago.
	p1: {
		admission:
			"admitted {on} from the emergency department with community-acquired pneumonia of the right lower lobe, complicated by septic shock. Intubated shortly after reaching the ICU and remains on mechanical ventilation and norepinephrine, with moderate ARDS and stage 2 acute kidney injury, in the setting of type 2 diabetes, hypertension and mild asthma.",
		onsets: [30, 26, "2019"],
		moreProblems: [["Community-acquired pneumonia, right lower lobe", 55], ["Hypokalemia", 2]],
		resolved: [["Gestational diabetes", "1998"]],
		medical: ["Type 2 diabetes · A1c 8.1% in August", "Hypertension", "Mild intermittent asthma · childhood"],
		surgical: ["Laparoscopic cholecystectomy · 2016", "Cesarean section · 1998"],
		social: ["Never smoker", "Alcohol socially", "Lives with her husband; two grown children", "Teacher"],
		home: [
			["Metformin", "1,000 mg by mouth twice a day", "held"],
			["Lisinopril", "10 mg by mouth daily", "held"],
			["Atorvastatin", "20 mg by mouth at bedtime", "continued"],
			["Albuterol inhaler", "2 puffs inhaled as needed for wheeze", "changed"],
		],
		extras: [
			["Sodium", "136", { previous: ["138", day] }],
			["Bicarbonate", "19", { previous: ["21", day] }],
			["BUN", "38", { previous: ["29", day] }],
			["Glucose", "212", { previous: ["186", day] }],
			["Magnesium", "1.8", { minutes: 80, previous: ["1.9", day], status: "corrected", original: "1.4 (hemolyzed sample)" }],
			["Neutrophils", "88", { previous: ["84", day] }],
			["Platelets", "142", { previous: ["168", day] }],
			["INR", null, { status: "none", previous: ["1.3", 2880] }],
			["aPTT", null, { status: "none", previous: ["33", 2880] }],
			["Fibrinogen", "512"],
		],
		abgBefore: ["pH 7.33 · PaCO₂ 42 · PaO₂ 68 · HCO₃ 21", 9],
		cultures: [
			culture("Blood culture, set 1 (left arm)", 40 / 60, "pending", "Received in the lab. First read at 24 hours."),
			culture("Blood culture, set 2 (right IJ line)", 38 / 60, "pending", "Received in the lab. First read at 24 hours."),
			culture("Sputum culture (endotracheal aspirate)", 50, "preliminary", "Gram-positive cocci in clusters, moderate growth. Identification and susceptibilities to follow.", { updatedHours: 8 }),
			culture("Blood cultures ×2 (admission)", 55, "no-growth", "No growth at 48 hours.", { updatedHours: 7 }),
			culture("MRSA nares PCR", 54, "final", "Positive for MRSA colonization.", {
				organism: "Staphylococcus aureus, methicillin-resistant",
				susceptibilities: [
					{ antibiotic: "Vancomycin", result: "S" },
					{ antibiotic: "Linezolid", result: "S" },
					{ antibiotic: "Oxacillin", result: "R" },
				],
				updatedHours: 30,
			}),
		],
		imaging: [
			report(
				"Chest X-ray, portable",
				6,
				"Worse bilateral airspace opacities, most in the right lower lobe, consistent with ARDS and pneumonia.",
				"Endotracheal tube 4 cm above the carina. Right internal jugular line with its tip at the cavoatrial junction. Orogastric tube below the diaphragm. Bilateral patchy airspace opacities, worse than yesterday, densest in the right lower lobe. Small right pleural effusion. No pneumothorax.",
				sidneyIcu,
			),
			report(
				"Chest X-ray, portable (after intubation)",
				51,
				"Endotracheal tube in good position. Right lower lobe consolidation.",
				"Endotracheal tube 5 cm above the carina. Right lower lobe consolidation with air bronchograms. Left lung clear. No effusion or pneumothorax.",
				sidneyIcu,
			),
		],
	},
	p2: {
		admission:
			"admitted {on} with influenza A pneumonia that progressed within hours to severe ARDS, requiring intubation. Remains on mechanical ventilation with high oxygen and PEEP needs, without vasopressors, in the setting of obesity and hypertension.",
		onsets: [168, "2012", "2016"],
		medical: ["Obesity · BMI 34", "Hypertension", "Gout"],
		surgical: ["Right knee arthroscopy · 2010"],
		social: ["Former smoker, 10 pack-years", "Drinks rarely", "Lives with his wife", "Truck dispatcher"],
		home: [
			["Amlodipine", "10 mg by mouth daily", "held"],
			["Allopurinol", "300 mg by mouth daily", "continued"],
		],
		extras: [["Sodium", "141"], ["Bicarbonate", "25"], ["Glucose", "168"], ["Platelets", "162"], ["INR", "1.1"]],
		abgBefore: ["pH 7.30 · PaCO₂ 54 · PaO₂ 70 · HCO₃ 25", 6],
		cultures: [
			culture("Respiratory viral PCR", 168, "final", "Influenza A detected.", { updatedHours: 165 }),
			culture("Sputum culture (endotracheal aspirate)", 165, "final", "Normal respiratory flora. No Staphylococcus aureus or Pseudomonas.", { updatedHours: 118 }),
			culture("Blood cultures ×2 (admission)", 168, "final", "No growth at 5 days.", { updatedHours: 48 }),
		],
		imaging: [
			report("Chest X-ray, portable", 8, "Diffuse bilateral opacities, unchanged from yesterday.", "Endotracheal tube 4 cm above the carina. Left internal jugular line tip in the superior vena cava. Diffuse bilateral airspace opacities, no larger than yesterday. No pneumothorax.", sidneyIcu),
		],
	},
	p3: {
		admission:
			"admitted {on} with septic shock from an E. coli urinary tract infection with bacteremia, requiring intubation and norepinephrine. Improving on targeted antibiotics as norepinephrine is weaned, with stage 2 acute kidney injury on chronic kidney disease stage 3, in the setting of atrial fibrillation and recurrent urinary tract infections.",
		onsets: [110, "2020", "2019"],
		medical: ["Atrial fibrillation · on apixaban", "Chronic kidney disease, stage 3", "Recurrent urinary tract infections", "Osteoporosis"],
		surgical: ["Hysterectomy · 2004", "Right hip replacement · 2021"],
		social: ["Never smoker", "No alcohol", "Widowed, lives alone", "Daughter is her healthcare proxy"],
		home: [
			["Apixaban", "5 mg by mouth twice a day", "held"],
			["Metoprolol tartrate", "25 mg by mouth twice a day", "held"],
			["Alendronate", "70 mg by mouth weekly", "held"],
		],
		extras: [["Sodium", "139"], ["Bicarbonate", "21"], ["Glucose", "128"], ["Platelets", "118"], ["INR", "1.4"]],
		cultures: [
			culture("Blood cultures ×2 (admission)", 116, "final", "Grew in both sets.", {
				organism: "Escherichia coli",
				susceptibilities: [
					{ antibiotic: "Ceftriaxone", result: "S" },
					{ antibiotic: "Piperacillin-tazobactam", result: "S" },
					{ antibiotic: "Ciprofloxacin", result: "R" },
					{ antibiotic: "TMP-SMX", result: "R" },
				],
				updatedHours: 70,
			}),
			culture("Urine culture", 116, "final", "Over 100,000 CFU/mL.", { organism: "Escherichia coli", updatedHours: 92 }),
			culture("Blood cultures ×2 (repeat)", 72, "no-growth", "No growth at 48 hours.", { updatedHours: 24 }),
		],
		imaging: [
			report("CT abdomen and pelvis, without contrast", 114, "Left pyelonephritis. No abscess or obstruction.", "Mild left perinephric stranding with a swollen left kidney. No hydronephrosis or stone. No abscess. Bladder decompressed around a Foley catheter.", sidney),
		],
	},
	p4: {
		admission:
			"admitted {on} from the cath lab after an NSTEMI treated with PCI to the circumflex, complicated by cardiogenic shock. Remains in the CVICU on dobutamine and norepinephrine, in the setting of ischemic cardiomyopathy with an EF of 25%, chronic kidney disease stage 3 and type 2 diabetes.",
		onsets: ["2023", "2018", "2009"],
		medical: ["Coronary artery disease · LAD stent 2019", "Ischemic cardiomyopathy", "Type 2 diabetes", "Hyperlipidemia"],
		surgical: ["PCI to the circumflex · this admission", "PCI to the LAD · 2019"],
		social: ["Former smoker, quit 2015", "No alcohol", "Lives with his wife", "Retired machinist"],
		home: [
			["Metformin", "500 mg by mouth twice a day", "held"],
			["Atorvastatin", "80 mg by mouth at bedtime", "continued"],
			["Metoprolol succinate", "50 mg by mouth daily", "held"],
			["Aspirin", "81 mg by mouth daily", "continued"],
		],
		extras: [["Sodium", "133"], ["Bicarbonate", "22"], ["Glucose", "176"], ["Platelets", "188"], ["aPTT", "68"]],
		cultures: [culture("MRSA nares PCR", 74, "final", "Negative.", { updatedHours: 60 })],
		imaging: [
			withSections(
				report("Echocardiogram, transthoracic", 30, "EF 20 to 25% with anterior and apical akinesis. Moderate mitral regurgitation.", "Severely reduced left ventricular function. Akinetic anterior wall and apex, no thrombus seen. Moderate functional mitral regurgitation. Right ventricle mildly reduced.", "Kofi Mensah, MD, Cardiology"),
				[
					{ heading: "Indication", lines: ["Cardiogenic shock after NSTEMI. Assess left ventricular function and mechanical complications."] },
					{
						heading: "Measurements",
						lines: [
							"LV end-diastolic diameter: 6.1 cm (normal up to 5.8)",
							"LV ejection fraction (biplane): 22%",
							"LV wall thickness: Septum 1.0 cm, posterior wall 1.0 cm",
							"Left atrium volume index: 42 mL/m² (enlarged)",
							"TAPSE: 1.5 cm (reduced)",
							"Mitral E/e′: 18",
							"RV systolic pressure: 45 mmHg",
							"IVC: 2.3 cm, under 50% collapse",
						],
					},
					{
						heading: "Findings",
						lines: [
							"Left ventricle: Dilated. Akinetic anterior wall, anterior septum and apex; the other walls hypokinetic. No thrombus with contrast.",
							"Right ventricle: Normal size, mildly reduced function.",
							"Atria: Left atrium moderately enlarged. Right atrium normal.",
							"Mitral valve: Moderate functional regurgitation, central jet. No leaflet prolapse or flail.",
							"Aortic valve: Trileaflet. No stenosis or regurgitation.",
							"Tricuspid valve: Mild regurgitation.",
							"Pericardium: No effusion.",
							"Septum: Intact. No ventricular septal rupture.",
						],
					},
				],
			),
			report("Chest X-ray, portable", 6, "Mild pulmonary vascular congestion. Small bilateral effusions.", "Enlarged cardiac silhouette. Mild vascular congestion. Small bilateral pleural effusions. Right internal jugular line tip in the superior vena cava.", sidney),
		],
	},
	p5: {
		admission:
			"admitted {on} with status asthmaticus that didn't respond to treatment in the emergency department. In the MICU on BiPAP and continuous albuterol, with hypercapnia on her last blood gas and low potassium from the albuterol, in the setting of severe persistent asthma and an anxiety disorder.",
		onsets: ["2005", "2018"],
		medical: ["Severe persistent asthma · two ICU stays, intubated once in 2019", "Anxiety disorder", "Eczema"],
		surgical: ["Tonsillectomy · 1971"],
		social: ["Never smoker", "Vaped occasionally, stopped in June", "Lives with her sister", "Librarian"],
		home: [
			["Budesonide-formoterol", "160/4.5 mcg inhaled, 2 puffs twice a day", "changed"],
			["Albuterol inhaler", "2 puffs inhaled as needed", "changed"],
			["Montelukast", "10 mg by mouth at bedtime", "continued"],
			["Sertraline", "50 mg by mouth daily", "continued"],
		],
		extras: [["Sodium", "138"], ["Bicarbonate", "25"], ["Glucose", "158"], ["Platelets", "312"]],
		abgBefore: ["pH 7.26 · PaCO₂ 61 · PaO₂ 70 · HCO₃ 26", 14],
		cultures: [culture("Respiratory viral PCR", 20, "final", "Rhinovirus/enterovirus detected.", { updatedHours: 16 })],
		imaging: [report("Chest X-ray, portable", 19, "Hyperinflated lungs. No pneumothorax or pneumonia.", "Hyperinflated lungs with flattened diaphragms. No consolidation, effusion or pneumothorax.", sidneyIcu)],
	},
	p6: {
		admission:
			"admitted {on} following a mechanical fall at home resulting in a displaced left femoral neck fracture. Underwent left hip hemiarthroplasty and remains hospitalized for postoperative management, complicated by delirium and hyponatremia in the setting of Parkinson's disease and baseline mild cognitive impairment.",
		onsets: [40, 30, "2017"],
		medical: ["Parkinson's disease", "Benign prostatic hyperplasia", "Mild cognitive impairment"],
		surgical: ["Left hip hemiarthroplasty · post-op day 2", "Cataract surgery · 2018"],
		social: ["Former smoker", "No alcohol", "Lives with his son", "Walks with a cane at home"],
		home: [
			["Carbidopa-levodopa", "25/100 mg by mouth three times a day", "continued"],
			["Tamsulosin", "0.4 mg by mouth at bedtime", "continued"],
		],
		extras: [
			["Bicarbonate", "24"],
			["Glucose", "112"],
			["Platelets", "174", { status: "preliminary" }],
			["Albumin", "3.0", { status: "corrected", original: "2.4 (drawn above an IV line)" }],
			["Magnesium", null, { status: "cancelled", reason: "Specimen hemolyzed. Redraw requested.", collected: 25 }],
			["CRP", null, { status: "pending", collected: 25 }],
		],
		cultures: [culture("Urine culture", 30, "final", "No growth.", { updatedHours: 8 })],
		imaging: [
			withSections(
				report("CT head, without contrast", 10, "No acute intracranial abnormality.", "No hemorrhage, mass or acute infarct. Chronic small-vessel changes and age-appropriate volume loss.", sidney),
				[
					{ heading: "Indication", lines: ["81-year-old man with new confusion after hip surgery. Parkinson's disease, mild cognitive impairment."] },
					{ heading: "Comparison", lines: ["None available."] },
					{ heading: "Technique", lines: ["Axial images of the head without contrast, with coronal and sagittal reformats."] },
					{
						heading: "Findings",
						lines: [
							"Brain: No hemorrhage, mass, mass effect or acute territorial infarct. Gray-white differentiation preserved.",
							"White matter: Patchy low density around the ventricles, consistent with chronic small-vessel disease.",
							"Ventricles: Mildly prominent, in proportion to the sulci, consistent with age-related volume loss. No hydrocephalus.",
							"Extra-axial spaces: No subdural or epidural collection.",
							"Skull and soft tissues: No fracture.",
							"Sinuses and mastoids: Clear.",
						],
					},
				],
			),
			report("X-ray, left hip", 46, "Left hip hemiarthroplasty in good position.", "Cemented left hip hemiarthroplasty, well seated. No periprosthetic fracture.", sidney),
		],
	},
	p7: {
		admission:
			"admitted {on} with perforated sigmoid diverticulitis and taken straight to the operating room for a Hartmann's procedure. Recovering in the SICU and now off oxygen, with MRSA in the wound swab managed with contact isolation, in the setting of hypothyroidism.",
		onsets: [30, "2014"],
		medical: ["Hypothyroidism", "Diverticulitis · 2022, treated without surgery"],
		surgical: ["Hartmann's procedure · post-op day 5", "Appendectomy · 1995"],
		social: ["Never smoker", "Alcohol socially", "Married", "Accountant"],
		home: [["Levothyroxine", "100 mcg by mouth daily", "continued"]],
		extras: [["Sodium", "139"], ["Bicarbonate", "24"], ["Glucose", "118"], ["Platelets", "286"], ["Albumin", "2.9"]],
		cultures: [
			culture("Wound swab, midline incision", 50, "final", "Moderate growth.", {
				organism: "Staphylococcus aureus, methicillin-resistant",
				susceptibilities: [
					{ antibiotic: "Vancomycin", result: "S" },
					{ antibiotic: "Doxycycline", result: "S" },
					{ antibiotic: "Oxacillin", result: "R" },
				],
				updatedHours: 30,
			}),
			culture("Peritoneal fluid culture", 142, "final", "Mixed enteric flora.", { organism: "Escherichia coli and Bacteroides fragilis", updatedHours: 96 }),
			culture("Blood cultures ×2 (admission)", 144, "final", "No growth at 5 days.", { updatedHours: 24 }),
		],
		imaging: [
			withSections(
				report(
					"CT abdomen and pelvis, with contrast",
					145,
					"1. Perforated sigmoid diverticulitis with free air under the diaphragm and gas beside the sigmoid colon.\n2. 4.1 × 3.2 cm rim-enhancing pelvic collection next to the sigmoid, likely an abscess.\n3. Small amount of free fluid in the pelvis and right paracolic gutter.\n4. No bowel obstruction. No portal venous gas.\n5. Findings called to the surgical team at the time of the study.",
					"Sigmoid wall thickening with surrounding inflammation and extraluminal gas. 4 cm pelvic fluid collection. Free air under the diaphragm.",
					sidney,
				),
				[
					{ heading: "Indication", lines: ["65-year-old woman with lower abdominal pain, fever and guarding. History of diverticulitis."] },
					{ heading: "Comparison", lines: ["CT abdomen and pelvis, 2022: uncomplicated sigmoid diverticulitis."] },
					{ heading: "Technique", lines: ["Axial images from the lung bases to the pubic symphysis after 100 mL of IV contrast, with coronal and sagittal reformats."] },
					{
						heading: "Findings",
						lines: [
							"Lung bases: Small left basilar atelectasis. No effusion.",
							"Liver: Normal size. No focal lesion.",
							"Gallbladder and bile ducts: Normal. No ductal dilation.",
							"Pancreas: Normal.",
							"Spleen: Normal size.",
							"Adrenal glands: Normal.",
							"Kidneys and ureters: Normal enhancement. No hydronephrosis or stones.",
							"Bladder: Partly distended, normal wall.",
							"Reproductive organs: Uterus and ovaries unremarkable for age.",
							"Bowel: Sigmoid wall thickening over 12 cm with many diverticula and surrounding fat stranding. Focal wall defect at the mid sigmoid with extraluminal gas bubbles. Small bowel not dilated. Appendix surgically absent.",
							"Peritoneum: Free air under the diaphragm and along the anterior abdominal wall. 4.1 × 3.2 cm rim-enhancing collection beside the sigmoid. Small amount of free fluid in the pelvis and right paracolic gutter.",
							"Lymph nodes: Several small reactive mesenteric nodes, none enlarged.",
							"Vessels: Normal-caliber aorta. Patent portal and mesenteric veins. No portal venous gas.",
							"Abdominal wall: No hernia.",
							"Bones: Degenerative changes in the lower lumbar spine. No aggressive bone lesion.",
						],
					},
				],
			),
		],
	},
	p8: {
		admission:
			"admitted {on} with an upper GI bleed from a duodenal ulcer, treated with endoscopic clipping and one unit of blood. Stable since on a pantoprazole drip, in the setting of alcohol use disorder and hypertension.",
		onsets: ["2015", "2017"],
		medical: ["Alcohol use disorder", "Hypertension", "Gastroesophageal reflux"],
		surgical: [],
		social: ["Drinks 6 to 8 beers a day, last drink 2 days ago", "Smokes a pack a day", "Lives alone", "Construction foreman"],
		home: [
			["Lisinopril", "20 mg by mouth daily", "held"],
			["Omeprazole", "20 mg by mouth daily", "changed"],
		],
		extras: [["Sodium", "136"], ["Bicarbonate", "23"], ["Glucose", "104"], ["Platelets", "132"], ["AST", "68"], ["ALT", "54"]],
		cultures: [culture("Helicobacter pylori, gastric biopsy", 22, "final", "Positive.", { updatedHours: 4 })],
		imaging: [report("Upper endoscopy", 22, "Bleeding duodenal ulcer, treated with two clips and epinephrine.", "Duodenal bulb ulcer, 12 mm, with a visible vessel. Two clips placed and epinephrine injected. No active bleeding at the end. Mild gastritis; biopsies taken.", "Rafael Soto, MD, Gastroenterology")],
	},
	p9: {
		admission:
			"admitted {on} with aspiration pneumonia and moved to the MICU when sepsis and worsening hypoxemia required intubation. Remains on mechanical ventilation, in the setting of dysphagia after a stroke, COPD and atrial fibrillation. Lives in a nursing facility since the stroke.",
		onsets: ["2012", "2024", "2020"],
		medical: ["COPD", "Stroke · 2024, left-sided weakness", "Atrial fibrillation", "Hypertension"],
		surgical: ["Carotid endarterectomy · 2024"],
		social: ["Former smoker, 40 pack-years", "Lives in a nursing facility since the stroke", "His wife visits daily"],
		home: [
			["Apixaban", "5 mg twice a day by feeding tube", "held"],
			["Tiotropium", "18 mcg inhaled daily", "changed"],
			["Metoprolol tartrate", "25 mg twice a day by feeding tube", "held"],
		],
		extras: [["Sodium", "140"], ["Bicarbonate", "26"], ["Glucose", "132"], ["Platelets", "214"], ["INR", null, { status: "none", previous: ["1.3", 2880] }]],
		cultures: [
			culture("Blood cultures ×2", 1, "pending", "Received in the lab. First read at 24 hours."),
			culture("Sputum culture (endotracheal aspirate)", 25, "preliminary", "Gram-negative rods, many. Identification to follow.", { updatedHours: 5 }),
			culture("Blood cultures ×2 (admission)", 28, "no-growth", "No growth at 24 hours.", { updatedHours: 4 }),
		],
		imaging: [report("Chest X-ray, portable", 7, "Right lower lobe consolidation, larger than on admission.", "Endotracheal tube 5 cm above the carina. Right lower lobe consolidation, larger than on admission. Hyperinflated lungs. No pneumothorax.", sidneyIcu)],
	},
	p10: {
		admission:
			"admitted {on} with a necrotizing soft tissue infection of the left thigh and taken to the operating room for debridement. In the SICU with septic shock on norepinephrine and on CRRT, in the setting of end-stage kidney disease on hemodialysis, type 2 diabetes and peripheral artery disease.",
		onsets: ["2019", "2004", "2020"],
		medical: ["End-stage kidney disease · hemodialysis Monday, Wednesday, Friday", "Type 2 diabetes", "Peripheral artery disease", "Hypertension"],
		surgical: ["Debridement, left thigh · yesterday", "Left arm fistula · 2019", "Right femoral-popliteal bypass · 2021"],
		social: ["Never smoker", "No alcohol", "Lives with her husband", "Retired"],
		home: [
			["Insulin glargine", "20 units SC at bedtime", "changed"],
			["Sevelamer", "800 mg by mouth with meals", "held"],
			["Clopidogrel", "75 mg by mouth daily", "continued"],
		],
		extras: [["Sodium", "134"], ["Bicarbonate", "20"], ["Glucose", "214"], ["Bilirubin", "0.9"], ["Platelets", "168"], ["INR", "1.3"]],
		cultures: [
			culture("Tissue culture, left thigh", 24, "preliminary", "Heavy growth. Susceptibilities to follow.", { organism: "Streptococcus pyogenes (group A)", updatedHours: 6 }),
			culture("Blood cultures ×2", 27, "preliminary", "Gram-positive cocci in chains in 1 of 2 sets.", { updatedHours: 12 }),
		],
		imaging: [report("CT left thigh, without contrast", 30, "Gas along the fascia of the left thigh, consistent with necrotizing infection.", "Soft tissue gas tracking along the fascial planes of the anterior left thigh with surrounding edema. No drainable collection.", sidneyIcu)],
	},
	p11: {
		admission:
			"admitted {on} after a seizure at home, with a hypertensive emergency and posterior reversible encephalopathy syndrome (PRES). On a nicardipine drip in the MICU and seizure-free on levetiracetam, with influenza B, in the setting of hypertension and type 2 diabetes.",
		onsets: [31, "2014"],
		medical: ["Type 2 diabetes · A1c 7.4% in August", "Hypertension · out of her pills for a week", "Migraine"],
		surgical: [],
		social: ["Never smoker", "Alcohol rarely", "Married; her husband is visiting", "Retired bank teller"],
		home: [
			["Amlodipine", "10 mg by mouth daily", "held"],
			["Metformin", "500 mg by mouth twice a day", "held"],
		],
		extras: [["Sodium", "137"], ["Bicarbonate", "22"], ["Glucose", "124"], ["ALT", "98"], ["Fibrinogen", "410"], ["INR", "1.0"]],
		cultures: [culture("Respiratory viral PCR", 30, "final", "Influenza B detected.", { updatedHours: 27 })],
		imaging: [],
	},
	p12: {
		admission:
			"admitted {on} with a right MCA ischemic stroke and treated with thrombectomy. In the Neuro ICU with early cerebral swelling on hypertonic saline and with dysphagia, in the setting of atrial fibrillation and hypertension.",
		onsets: ["2016", 45, "1998"],
		medical: ["Atrial fibrillation · not anticoagulated after a fall in 2023", "Hypertension", "Osteoarthritis"],
		surgical: ["Thrombectomy, right MCA · 2 days ago", "Left knee replacement · 2009"],
		social: ["Never smoker", "Lives at home with her daughter", "Advance directive on file"],
		home: [
			["Amlodipine", "5 mg by mouth daily", "held"],
			["Acetaminophen", "650 mg by mouth as needed", "continued"],
		],
		extras: [["Bicarbonate", "25"], ["Platelets", "201"], ["INR", "1.0"], ["Hemoglobin A1c", "6.8"]],
		cultures: [culture("Urine culture", 24, "no-growth", "No growth at 24 hours.", { updatedHours: 2 })],
		imaging: [
			report("CT head, without contrast", 20, "Evolving right MCA infarct with early swelling, without hemorrhage. No midline shift.", "Hypodensity in the right frontal and temporal lobes and insula, as expected after the stroke, with early effacement of the nearby sulci. No hemorrhage. No midline shift.", sidneyIcu),
			report("CT angiography, head and neck", 50, "Occlusion of the right M1 segment.", "Abrupt occlusion of the right middle cerebral artery's M1 segment. Carotids patent without significant narrowing.", sidneyIcu),
		],
	},
	p13: {
		admission:
			"admitted {on} with an anterior STEMI treated with PCI to the proximal LAD, complicated by cardiogenic shock requiring VA-ECMO. Remains in the CVICU intubated, on ECMO, epinephrine and norepinephrine, with stage 1 acute kidney injury, in the setting of hyperlipidemia.",
		onsets: [239, 50, "2015"],
		medical: ["Hyperlipidemia"],
		surgical: ["PCI to the proximal LAD · this admission", "VA-ECMO cannulation, right femoral · this admission"],
		social: ["Former smoker, quit 2020", "Alcohol socially", "Married, two adult sons", "Electrician"],
		home: [["Atorvastatin", "40 mg by mouth at bedtime", "changed"]],
		extras: [["Sodium", "136"], ["Bicarbonate", "20"], ["Glucose", "152"], ["Platelets", "96"], ["Fibrinogen", "260"], ["LDH", "480"]],
		cultures: [
			culture("Blood cultures ×2", 50, "no-growth", "No growth at 48 hours.", { updatedHours: 2 }),
			culture("Sputum culture (endotracheal aspirate)", 50, "final", "Normal respiratory flora.", { updatedHours: 10 }),
		],
		imaging: [
			report("Echocardiogram, transthoracic", 20, "EF 10 to 15%. The aortic valve opens with every beat on ECMO.", "Severely reduced left ventricular function with an akinetic anterior wall. Aortic valve opening every beat. No pericardial effusion.", "Kofi Mensah, MD, Cardiology"),
			report("Chest X-ray, portable", 6, "Cannulas stable. Mild pulmonary edema.", "Endotracheal tube in good position. ECMO return cannula unchanged. Mild interstitial edema, unchanged.", sidney),
		],
	},
	p14: {
		admission:
			"admitted {on} with new-onset atrial fibrillation with a rapid ventricular rate. Rate controlled on diltiazem in the CCU, with low magnesium and thyroid function pending, in the setting of hypertension and obstructive sleep apnea.",
		onsets: ["2018", "2021"],
		medical: ["Hypertension", "Obstructive sleep apnea · uses CPAP"],
		surgical: [],
		social: ["Never smoker", "2 to 3 glasses of wine most nights", "Lives with her partner", "Teacher"],
		home: [
			["Losartan", "50 mg by mouth daily", "held"],
			["CPAP", "Nightly", "continued"],
		],
		extras: [["Sodium", "139"], ["Bicarbonate", "24"], ["Glucose", "109"], ["WBC", "8.1"], ["Platelets", "245"], ["INR", "1.0"]],
		cultures: [],
		imaging: [
			report("Chest X-ray, portable", 5, "No acute findings.", "Normal heart size. Lungs clear. No effusion.", sidney),
			report("Echocardiogram, transthoracic", 2, "Normal left ventricular size. EF about 50%.", "Normal left ventricular size, low-normal function in atrial fibrillation. Left atrium mildly enlarged. No significant valve disease.", "Kofi Mensah, MD, Cardiology", "preliminary"),
		],
	},
	// Hayes: her last echo was at Regional West 4 months ago; home furosemide went to IV on admission.
	p15: {
		admission:
			"admitted {on} with acute on chronic heart failure with reduced ejection fraction (EF 25%), breathless and fluid overloaded. On IV furosemide with rising oxygen needs and creatinine, in the setting of chronic kidney disease stage 3, type 2 diabetes and hypertension. Lives alone outside Chadron.",
		onsets: ["2019", "2011", "2004"],
		medical: [
			"Heart failure with reduced ejection fraction · EF 25%, two admissions this year",
			"Chronic kidney disease, stage 3 · baseline creatinine 1.5",
			"Type 2 diabetes · A1c 7.9%",
			"Hypertension",
		],
		surgical: ["Right total knee replacement · 2020", "Cholecystectomy · 1998"],
		social: ["Former smoker, quit 1995", "No alcohol", "Widowed, lives alone 20 miles outside Chadron", "Retired librarian"],
		home: [
			["Furosemide", "40 mg by mouth daily", "changed"],
			["Carvedilol", "6.25 mg by mouth twice a day", "continued"],
			["Sacubitril-valsartan", "24/26 mg by mouth twice a day", "continued"],
			["Spironolactone", "12.5 mg by mouth daily", "held"],
			["Insulin glargine", "16 units SC at bedtime", "changed"],
			["Atorvastatin", "40 mg by mouth at bedtime", "continued"],
		],
		extras: [
			["Bicarbonate", "27", { previous: ["26", 1180] }],
			["Magnesium", "2.0", { previous: ["2.1", 1180] }],
			["Troponin I", "0.03", { minutes: 1180 }],
			["Hemoglobin", "11.4", { previous: ["11.6", 1180] }],
			["WBC", "8.2", { minutes: 1180 }],
			["Platelets", "196", { minutes: 1180 }],
			["Hemoglobin A1c", "7.9", { minutes: 1180 }],
		],
		cultures: [],
		imaging: [
			report("Echocardiogram, transthoracic", 24 * 122, "EF 25%. Dilated left ventricle with global hypokinesis.", "Dilated left ventricle with global hypokinesis, EF about 25%. Moderate functional mitral regurgitation. Estimated pulmonary artery systolic pressure 48 mmHg.", "Ellen Marsh, MD, Cardiology, Regional West"),
			report("Chest X-ray, portable", 19, "Pulmonary vascular congestion with small bilateral pleural effusions.", "Enlarged heart. Upper-lobe vascular redistribution and interstitial edema. Small effusions on both sides. No consolidation.", chadron),
		],
	},
	// Erickson: pneumonia on ceftriaxone and azithromycin; sputum grew pneumococcus, sensitive to both.
	p16: {
		admission:
			"admitted {on} with community-acquired pneumonia of the right lower lobe. Improving on antibiotics, without fever and on less oxygen, in the setting of mild COPD.",
		onsets: ["2016", "2012"],
		medical: ["COPD, mild · no home oxygen", "Benign prostatic hyperplasia"],
		surgical: ["Left hip replacement · 2017"],
		social: ["Former smoker, quit 2005", "A beer on weekends", "Lives with his wife on their ranch", "Retired rancher"],
		home: [
			["Tiotropium", "18 mcg inhaled daily", "continued"],
			["Tamsulosin", "0.4 mg by mouth at bedtime", "continued"],
		],
		extras: [["Hemoglobin", "13.2"], ["Platelets", "212"], ["Glucose", "112"], ["Bicarbonate", "26"]],
		cultures: [
			culture("Sputum culture", 64, "final", "Moderate growth.", {
				organism: "Streptococcus pneumoniae",
				susceptibilities: [
					{ antibiotic: "Ceftriaxone", result: "S" },
					{ antibiotic: "Azithromycin", result: "S" },
					{ antibiotic: "Penicillin", result: "S" },
				],
				updatedHours: 20,
			}),
			culture("Blood cultures ×2 (admission)", 66, "preliminary", "No growth at 2 days.", { updatedHours: 6 }),
		],
		imaging: [report("Chest X-ray, 2 views", 66, "Right lower lobe pneumonia.", "Consolidation in the right lower lobe with air bronchograms. No effusion. Heart size normal.", chadron)],
	},
	// Carlson: cellulitis on cefazolin; blood cultures negative so far.
	p19: {
		admission:
			"admitted {on} with cellulitis of the left lower leg. Improving on IV cefazolin, in the setting of type 2 diabetes on insulin, obesity and chronic venous insufficiency of both legs.",
		onsets: ["2011", "2014", "2019"],
		medical: ["Type 2 diabetes · on insulin", "Obesity", "Chronic venous insufficiency, both legs"],
		surgical: ["Cholecystectomy · 2008"],
		social: ["Never smoker", "No alcohol", "Lives with her husband in town", "Retired postal clerk"],
		home: [
			["Insulin glargine", "20 units under the skin at bedtime", "continued"],
			["Metformin", "1,000 mg by mouth twice daily", "held"],
			["Lisinopril", "10 mg by mouth daily", "continued"],
		],
		extras: [["Hemoglobin", "12.8"], ["Platelets", "268"], ["Sodium", "138"], ["Hemoglobin A1c", "8.1"]],
		cultures: [culture("Blood cultures ×2 (admission)", 40, "preliminary", "No growth at 1 day.", { updatedHours: 8 })],
		imaging: [report("Ultrasound, left leg veins", 38, "No deep vein thrombosis.", "Compressible deep veins from the groin to the calf. Subcutaneous edema in the lower leg. No abscess.", chadron)],
	},
	// Hansen: kidney injury from dehydration; lisinopril and metformin held until his creatinine is back.
	p20: {
		admission:
			"admitted {on} with prerenal acute kidney injury from dehydration after three days of gastroenteritis. Improving on IV fluids and eating and drinking again, with lisinopril and metformin on hold, in the setting of hypertension and type 2 diabetes.",
		onsets: ["2015", "2018"],
		medical: ["Hypertension", "Type 2 diabetes"],
		surgical: ["Right knee arthroscopy · 2012"],
		social: ["Former smoker, quit 2010", "A beer now and then", "Lives with his wife on a farm outside town", "Farmer"],
		home: [
			["Lisinopril", "20 mg by mouth daily", "held"],
			["Metformin", "500 mg by mouth twice daily", "held"],
			["Atorvastatin", "20 mg by mouth at bedtime", "continued"],
		],
		extras: [["Hemoglobin", "14.6"], ["Platelets", "241"], ["Bicarbonate", "23"], ["Glucose", "138"]],
		cultures: [culture("Stool culture", 30, "final", "No Salmonella, Shigella, Campylobacter or E. coli O157 isolated.", { updatedHours: 4 })],
		imaging: [report("Ultrasound, kidneys", 28, "Normal-size kidneys. No hydronephrosis.", "Right kidney 11.2 cm, left 11.0 cm. Normal echogenicity. No hydronephrosis or stones. Bladder decompressed.", chadron)],
	},
	// Ortega: adhesions from a hysterectomy 12 years ago; 20 cm of small bowel resected.
	p17: {
		admission:
			"admitted {on} with an adhesive small bowel obstruction and underwent small bowel resection. Recovering on Med-Surg, with pain limiting her breathing despite a PCA, in the setting of hypertension, osteoarthritis and a prior abdominal hysterectomy.",
		onsets: ["2010", "2018"],
		medical: ["Hypertension", "Osteoarthritis, both knees"],
		surgical: ["Small bowel resection · post-op day 1", "Abdominal hysterectomy · 2013"],
		social: ["Never smoker", "No alcohol", "Married, two adult children nearby", "Retired school cook"],
		home: [
			["Amlodipine", "5 mg by mouth daily", "held"],
			["Acetaminophen", "500 mg by mouth as needed", "changed"],
		],
		extras: [["Sodium", "137"], ["Bicarbonate", "23"], ["Glucose", "132"], ["Platelets", "231"], ["Albumin", "3.1"]],
		cultures: [],
		imaging: [
			report("CT abdomen and pelvis, with contrast", 28, "Small bowel obstruction with a transition point in the right lower quadrant, likely adhesive.", "Dilated small bowel loops up to 4 cm with a transition point in the right lower quadrant. Collapsed distal bowel. No free air. Small amount of free fluid.", alliance),
			report("Chest X-ray, portable", 14, "Low lung volumes with basilar atelectasis.", "Low lung volumes. Linear atelectasis at both bases. No consolidation or effusion.", alliance),
		],
	},
	// Norman: type 1 diabetes since childhood; ran out of insulin for three days.
	p18: {
		admission:
			"admitted {on} with diabetic ketoacidosis after missed insulin doses. Resolving on an insulin drip, with the change to subcutaneous insulin planned, in the setting of type 1 diabetes and hypothyroidism.",
		onsets: ["1989", "2015"],
		medical: ["Type 1 diabetes · A1c 9.8%, insulin pump until last year", "Hypothyroidism"],
		surgical: [],
		social: ["Never smoker", "Alcohol socially", "Lives alone", "Line cook"],
		home: [
			["Insulin glargine", "22 units SC at bedtime", "held"],
			["Insulin lispro", "Carb ratio 1:10 with meals", "held"],
			["Levothyroxine", "88 mcg by mouth daily", "continued"],
		],
		extras: [["Sodium", "138", { previous: ["131", 1260] }], ["Phosphate", "2.4", { previous: ["4.8", 1260] }], ["Hemoglobin A1c", "9.8", { minutes: 1250 }], ["WBC", "11.2", { previous: ["16.4", 1260] }]],
		cultures: [],
		imaging: [report("Chest X-ray, portable", 21, "No acute findings.", "Clear lungs. Normal heart size. No effusion.", alliance)],
	},
	// Jensen: slipped on ice outside her home; osteoporosis on alendronate.
	p22: {
		admission:
			"admitted {on} after slipping on ice outside her home, with a right femoral neck fracture. Underwent right hip hemiarthroplasty and is recovering on Med-Surg, standing with physical therapy, with a postoperative drop in hemoglobin, in the setting of osteoporosis and hypertension.",
		onsets: ["2008", "2019"],
		medical: ["Hypertension", "Osteoporosis · on alendronate since 2019"],
		surgical: ["Right hip hemiarthroplasty · post-op day 1", "Cataract surgery, both eyes · 2020"],
		social: ["Never smoker", "A glass of wine on Sundays", "Widowed, lives alone in town; her son lives nearby", "Retired postal clerk"],
		home: [
			["Amlodipine", "5 mg by mouth daily", "continued"],
			["Alendronate", "70 mg by mouth weekly", "held"],
			["Vitamin D3", "1,000 units by mouth daily", "continued"],
		],
		extras: [["Platelets", "198"], ["Glucose", "124"], ["Albumin", "3.4"], ["INR", "1.1"]],
		cultures: [],
		imaging: [
			report("X-ray, right hip and pelvis", 34, "Displaced right femoral neck fracture.", "Displaced subcapital fracture of the right femoral neck. Osteopenia. No other fracture.", alliance),
			report("X-ray, right hip, after surgery", 23, "Hemiarthroplasty in good position.", "Right hip hemiarthroplasty in expected position. No fracture around the implant. Skin staples in place.", alliance),
		],
	},
	// Peterson: diverticulitis on ceftriaxone and metronidazole; ibuprofen held.
	p25: {
		admission:
			"admitted {on} with acute uncomplicated sigmoid diverticulitis, without an abscess on CT. Improving on IV ceftriaxone and metronidazole and tolerating clear liquids, in the setting of hypertension and hyperlipidemia.",
		onsets: ["2014", "2016"],
		medical: ["Hypertension", "Hyperlipidemia", "Diverticulosis · seen on colonoscopy, 2021"],
		surgical: ["Appendectomy · 1976"],
		social: ["Never smoker", "A beer or two on weekends", "Married, lives with his wife in town", "Retired; ran the hardware store"],
		home: [
			["Lisinopril", "10 mg by mouth daily", "continued"],
			["Atorvastatin", "20 mg by mouth at bedtime", "continued"],
			["Ibuprofen", "400 mg by mouth as needed", "held"],
		],
		extras: [["Hemoglobin", "13.9"], ["Platelets", "286"], ["Glucose", "108"], ["Bicarbonate", "25"]],
		cultures: [],
		imaging: [
			report("CT abdomen and pelvis, with contrast", 45, "Acute sigmoid diverticulitis without abscess or free air.", "Wall thickening of the sigmoid colon with surrounding fat stranding and scattered diverticula. No abscess, free air or obstruction.", bridgeport),
		],
	},
	// Lambert: influenza A; ceftriaxone until her sputum culture is back. Sulfa allergy.
	p26: {
		admission:
			"admitted {on} with influenza A and viral pneumonia. On oseltamivir and oxygen, drinking with encouragement but eating little, in the setting of hypothyroidism and osteoarthritis. Lives alone.",
		onsets: ["2009", "2012"],
		medical: ["Hypothyroidism", "Osteoarthritis, knees and hands"],
		surgical: ["Left carpal tunnel release · 2004"],
		social: ["Never smoker", "No alcohol", "Widowed, lives alone in town; her daughter checks on her daily", "Retired schoolteacher"],
		home: [
			["Levothyroxine", "50 mcg by mouth daily", "continued"],
			["Acetaminophen", "500 mg by mouth as needed", "changed"],
			["Vitamin D3", "1,000 units by mouth daily", "held"],
		],
		extras: [
			["Influenza A/B PCR", "Influenza A positive", { minutes: 1140 }],
			["Hemoglobin", "12.4"],
			["Platelets", "164"],
			["Glucose", "118"],
			["Bicarbonate", "24"],
		],
		cultures: [
			culture("Sputum culture", 17, "preliminary", "Normal respiratory flora so far.", { updatedHours: 4 }),
			culture("Blood cultures ×2 (admission)", 19, "preliminary", "No growth at 18 h.", { updatedHours: 3 }),
		],
		imaging: [
			report("Chest X-ray, 2 views", 19, "Patchy opacities in both lower lobes, likely viral pneumonia.", "Patchy interstitial opacities in both lower lobes. No effusion. Heart size normal for age. Degenerative change in the spine.", bridgeport),
		],
	},
	// Jacobs: rehab after a left knee replacement at Sidney Regional; meloxicam held while he's on aspirin.
	p27: {
		admission:
			"admitted {on} to a swing bed for rehabilitation, transferred from Sidney Regional after a left total knee arthroplasty for osteoarthritis. Walking with a walker and working toward going home, in the setting of hypertension and diet-controlled type 2 diabetes.",
		onsets: ["2015", "2012", "2019"],
		medical: ["Osteoarthritis, both knees · the right one next", "Hypertension", "Type 2 diabetes · diet-controlled, A1c 6.4%"],
		surgical: ["Left total knee replacement · 6 days ago, Sidney Regional", "Right rotator cuff repair · 2011"],
		social: ["Former smoker, quit 1990", "A beer now and then", "Lives with his wife on a farm outside town; three steps to the door", "Retired farmer"],
		home: [
			["Losartan", "50 mg by mouth daily", "continued"],
			["Acetaminophen", "1,000 mg by mouth three times a day", "continued"],
			// Stopped for good: an NSAID on top of his blood clot prevention after the knee replacement.
			["Meloxicam", "7.5 mg by mouth daily", "stopped"],
		],
		// The transfer morning's draw at Sidney Regional is each one's previous (`sample-lab-trends.ts` holds the week before).
		extras: [
			["Platelets", "244", { previous: ["226", 4300] }],
			["Glucose", "126", { previous: ["131", 4300] }],
			["Bicarbonate", "26", { previous: ["25", 4300] }],
		],
		cultures: [],
		imaging: [
			report("X-ray, left knee, after surgery", 144, "Total knee replacement in good position.", "Left total knee arthroplasty components in expected position. No fracture around the implant. Skin staples in place.", radiologists["Sidney Regional"]),
		],
	},
	// Hughes: a week of ibuprofen for back pain, then black stools; both NSAIDs and amlodipine held.
	p28: {
		admission:
			"admitted {on} to observation with an upper GI bleed, suspected from an NSAID-related ulcer after a week of ibuprofen for back pain. Hemoglobin holding on IV pantoprazole while she waits for an upper endoscopy, in the setting of chronic low back pain and hypertension.",
		onsets: ["2018", "2015"],
		medical: ["Chronic low back pain · ibuprofen 800 mg three times a day for the last week", "Hypertension"],
		surgical: ["Cesarean section · 1994"],
		social: ["Never smoker", "A glass of wine on weekends", "Married, lives with her husband in town", "Works at the county clerk's office"],
		home: [
			["Amlodipine", "5 mg by mouth daily", "held"],
			["Ibuprofen", "800 mg by mouth three times a day", "held"],
		],
		extras: [["Platelets", "248"], ["Sodium", "138"], ["Potassium", "4.1"], ["Glucose", "112"]],
		cultures: [],
		imaging: [],
	},
	// Ramirez: asthma since childhood; a cold set this one off.
	p29: {
		admission:
			"seen in Bridgeport Valley's emergency department {on} with a moderate asthma exacerbation after a cold. Improving after nebulizers and prednisone and expected to go home on a prednisone burst, in the setting of moderate persistent asthma and allergic rhinitis.",
		onsets: ["1998", "2005"],
		medical: ["Asthma, moderate persistent · one ED visit last year, never intubated", "Allergic rhinitis"],
		surgical: [],
		social: ["Never smoker", "No alcohol", "Married, two children; lives in town", "Works at the school district office"],
		home: [
			["Budesonide-formoterol", "160/4.5 mcg inhaled, 2 puffs twice a day"],
			["Albuterol inhaler", "2 puffs inhaled every 4 h as needed"],
			["Cetirizine", "10 mg by mouth daily"],
		],
		extras: [["Sodium", "139"], ["Bicarbonate", "23"], ["Creatinine", "0.7"], ["Hemoglobin", "13.4"]],
		cultures: [],
		imaging: [report("Chest X-ray, 2 views", 2.6, "Hyperinflation. No pneumonia or pneumothorax.", "Hyperinflated lungs. No consolidation, effusion or pneumothorax. Normal heart size.", bridgeport)],
	},

	// The directory's other patients (`sample-patient-records.ts`): their stays as they ended, every time inside the stay.
	// Brooks: septic shock from E. coli pyelonephritis, home on cefpodoxime. Ciprofloxacin gave her tendon pain.
	h1: {
		admission:
			"admitted {on} with septic shock from E. coli pyelonephritis, needing norepinephrine for 2 days in the MICU, in the setting of type 2 diabetes, CKD stage 3a and hypertension. Discharged home on oral cefpodoxime.",
		onsets: ["2011", "2019", "2008"],
		moreProblems: [["Acute kidney injury on CKD", 140]],
		medical: ["Type 2 diabetes · A1c 7.8% in August", "Chronic kidney disease, stage 3a · baseline creatinine 1.2", "Hypertension", "Recurrent urinary tract infections · 3 in 2026"],
		surgical: ["Cholecystectomy · 2015", "Right cataract surgery · 2023"],
		social: ["Never smoker", "No alcohol", "Widowed, lives alone; her daughter lives in Sidney", "Retired bank teller"],
		home: [
			["Metformin", "500 mg by mouth twice a day", "held"],
			["Insulin glargine", "18 units under the skin at bedtime", "changed"],
			["Amlodipine", "5 mg by mouth daily", "held"],
			["Atorvastatin", "40 mg by mouth at bedtime", "continued"],
		],
		extras: [["Hemoglobin", "10.9"], ["Platelets", "188"], ["Sodium", "139"], ["Bicarbonate", "24"], ["Procalcitonin", "0.31", { minutes: 34 * 60, previous: ["18.6", 140 * 60] }]],
		cultures: [
			culture("Blood culture ×2", 143, "final", "E. coli in 2 of 2 bottles, sensitive to ceftriaxone and cefpodoxime, resistant to ciprofloxacin.", { updatedHours: 100 }),
			culture("Urine culture", 143, "final", "E. coli over 100,000 CFU/mL, same sensitivities.", { updatedHours: 110 }),
			culture("Blood culture ×2, repeat", 96, "final", "No growth at 5 days.", { updatedHours: 30 }),
		],
		imaging: [
			report("CT abdomen and pelvis, without contrast", 141, "Right pyelonephritis without abscess or obstruction.", "Swollen right kidney with surrounding fat stranding. No stone, hydronephrosis or abscess. Left kidney normal.", sidney),
			report("Chest X-ray, portable", 139, "Right internal jugular line in good position. Clear lungs.", "Right internal jugular central line tip at the cavoatrial junction. No pneumothorax. Lungs clear.", sidney),
		],
	},
	// Foster: acute cholangitis from a common bile duct stone; transferred to Denver Health for ERCP. Apixaban held.
	h2: {
		admission:
			"admitted {on} with acute cholangitis from a common bile duct stone, E. coli in his blood, in the setting of atrial fibrillation on apixaban, heart failure with preserved ejection fraction and type 2 diabetes. Transferred to Denver Health for ERCP when his bilirubin kept rising on antibiotics.",
		onsets: ["2018", "2021", "2013"],
		moreProblems: [["Bacteremia, E. coli", 66]],
		medical: ["Atrial fibrillation · on apixaban", "Heart failure with preserved ejection fraction · EF 55% in 2025", "Type 2 diabetes · A1c 7.1% in October", "Gallstones · seen on ultrasound, 2022"],
		surgical: ["Right knee replacement · 2017", "Inguinal hernia repair · 1998"],
		social: ["Former smoker, quit 1995", "A glass of wine with dinner", "Married, lives with his wife on a farm 12 miles from Chadron", "Retired farmer"],
		home: [
			["Apixaban", "5 mg by mouth twice a day", "held"],
			["Metoprolol succinate", "50 mg by mouth daily", "continued"],
			["Furosemide", "20 mg by mouth daily", "held"],
			["Metformin", "1,000 mg by mouth twice a day", "held"],
		],
		extras: [
			["AST", "142"],
			["ALT", "188"],
			["Lipase", "48"],
			["Hemoglobin", "13.1"],
			["Platelets", "142"],
			["Procalcitonin", "4.8", { minutes: 46 * 60, previous: ["7.2", 70 * 60] }],
		],
		cultures: [
			culture("Blood culture ×2", 70, "final", "E. coli in 2 of 2 bottles, sensitive to piperacillin-tazobactam and ceftriaxone.", { updatedHours: 30 }),
			culture("Blood culture ×2, repeat", 46, "preliminary", "No growth at 24 hours.", { updatedHours: 22 }),
		],
		imaging: [
			report("Ultrasound, right upper quadrant", 69, "Dilated common bile duct (11 mm) with a distal stone. Gallstones.", "Common bile duct 11 mm with an echogenic distal stone and shadowing. Multiple gallstones, no gallbladder wall thickening. Liver normal.", chadron),
			report("Chest X-ray, 1 view", 70, "No pneumonia. Mild cardiomegaly.", "Mild cardiomegaly. No consolidation, effusion or edema.", chadron),
		],
	},
	// Simmons: hypoglycemia on glipizide as her kidneys slipped; an overnight in Alliance's ED. No imaging.
	h3: {
		admission:
			"brought by ambulance {on} confused with a glucose of 38 mg/dL after a week of vomiting, from glipizide building up as her kidney function fell, in the setting of type 2 diabetes and hypertension. Kept overnight in the emergency department on a dextrose infusion.",
		onsets: ["2016", 95, "2012"],
		medical: ["Type 2 diabetes · A1c 6.4%", "Hypertension", "Obesity · BMI 38"],
		surgical: ["Cesarean section · 1998"],
		social: ["Never smoker", "No alcohol", "Married, lives with her husband in Alliance", "Works at the county clerk's office"],
		home: [
			["Glipizide", "10 mg by mouth twice a day", "stopped"],
			["Metformin", "1,000 mg by mouth twice a day", "changed"],
			["Losartan", "50 mg by mouth daily", "held"],
		],
		extras: [["Sodium", "138"], ["Bicarbonate", "21"], ["BUN", "31"], ["Hemoglobin", "13.2"]],
		cultures: [],
		imaging: [],
	},
	// Powell: NSTEMI on hemodialysis, three-vessel disease; transferred for bypass surgery. Contrast premedication.
	h4: {
		admission:
			"admitted {on} with an NSTEMI, troponin peaking at 4.1, in the setting of end-stage kidney disease on hemodialysis (Monday, Wednesday, Friday), type 2 diabetes and hypertension. Cardiac catheterization showed three-vessel disease; transferred to UCHealth Medical Center of the Rockies for bypass surgery.",
		onsets: ["2022", "2004", "2001"],
		medical: [
			"End-stage kidney disease · hemodialysis since 2022, left arm fistula",
			"Type 2 diabetes · on insulin",
			"Hypertension",
			"Anemia of kidney disease",
		],
		surgical: ["Left arm AV fistula · 2021", "Cardiac catheterization · this admission"],
		social: ["Former smoker, 30 pack-years, quit 2015", "No alcohol", "Married, lives in Sidney", "Retired from the railroad"],
		home: [
			["Insulin glargine", "22 units under the skin at bedtime", "continued"],
			["Sevelamer", "800 mg by mouth with meals", "continued"],
			["Carvedilol", "12.5 mg by mouth twice a day", "continued"],
			["Aspirin", "81 mg by mouth daily", "continued"],
		],
		extras: [["Sodium", "136"], ["Platelets", "176"], ["INR", "1.1"], ["aPTT", "68"], ["Glucose", "164"]],
		cultures: [],
		imaging: [
			withSections(
				report("Cardiac catheterization", 170, "Three-vessel coronary artery disease, best treated with bypass.", "Left main without disease. 90% proximal LAD, 80% circumflex and 95% mid right coronary stenoses, heavily calcified. Ejection fraction 40% on ventriculogram.", "Daniel Reyes, MD, Cardiology"),
				[
					{ heading: "Indication", lines: ["NSTEMI, troponin I 4.1."] },
					{ heading: "Technique", lines: ["Right radial access. 60 mL of contrast after premedication; dialyzed the next morning."] },
					{ heading: "Findings", lines: ["Left main: no disease.", "LAD: 90% proximal, calcified.", "Circumflex: 80% mid.", "Right coronary: 95% mid.", "Ventriculogram: EF 40%, inferior hypokinesis."] },
				],
			),
			report("Echocardiogram, transthoracic", 180, "Ejection fraction 40% with inferior hypokinesis.", "Mildly reduced left ventricular function, EF 40%, inferior and inferolateral hypokinesis. Mild mitral regurgitation. No effusion.", "Daniel Reyes, MD, Cardiology"),
		],
	},
	// Long: rehab in Bridgeport's swing bed after pneumonia; morphine makes her confused. DNR.
	h5: {
		admission:
			"moved to a swing bed {on} for rehab after 5 days in Bridgeport Valley's inpatient unit with community-acquired pneumonia, weak and walking only a few steps, in the setting of heart failure with preserved ejection fraction, osteoporosis and hypothyroidism.",
		onsets: ["2020", "2015", "2009"],
		resolved: [["Community-acquired pneumonia", "This admission"]],
		medical: ["Heart failure with preserved ejection fraction · EF 60%", "Osteoporosis · T-score −3.0", "Hypothyroidism", "Right wrist fracture · 2019"],
		surgical: ["Right wrist fracture repair · 2019", "Hysterectomy · 1988"],
		social: ["Never smoker", "No alcohol", "Widowed; lives in her own house, her daughter next door", "Retired rancher's bookkeeper"],
		home: [
			["Furosemide", "20 mg by mouth daily", "continued"],
			["Levothyroxine", "75 mcg by mouth daily", "continued"],
			["Alendronate", "70 mg by mouth weekly", "continued"],
			["Vitamin D3", "1,000 units by mouth daily", "continued"],
		],
		extras: [["Potassium", "4.2"], ["Glucose", "102"], ["Albumin", "3.2"], ["TSH", "2.1"]],
		cultures: [],
		imaging: [report("Chest X-ray, 2 views", 470, "Right lower lobe pneumonia, clearing.", "Patchy right lower lobe opacity, smaller than on admission. No effusion. Heart size normal.", bridgeport)],
	},
	// Bailey: alcohol withdrawal delirium in the MICU, phenobarbital; to residential treatment.
	h6: {
		admission:
			"admitted {on} with alcohol withdrawal that became delirium on day 2, treated with phenobarbital in the MICU, in the setting of severe alcohol use disorder, fatty liver disease and hypertension. Discharged to a residential treatment program.",
		onsets: ["2014", "2021", "2019"],
		medical: ["Alcohol use disorder, severe · two earlier withdrawals, no seizures", "Fatty liver disease · on ultrasound, 2021", "Hypertension"],
		surgical: ["Left ankle fracture repair · 2010"],
		social: ["Smoker, 1 pack a day", "About 18 drinks a day before admission", "Divorced, lives alone in Sidney", "Works construction"],
		home: [
			["Lisinopril", "10 mg by mouth daily", "continued"],
			["Thiamine", "100 mg by mouth daily", "continued"],
			["Naltrexone", "50 mg by mouth daily", "changed"],
		],
		extras: [["ALT", "64"], ["Bilirubin", "1.4"], ["Hemoglobin", "13.0"], ["Sodium", "138"], ["INR", "1.2"], ["Lipase", "42"]],
		cultures: [],
		imaging: [
			report("CT head, without contrast", 640, "No bleeding or fracture. Mild atrophy.", "No intracranial hemorrhage, mass or fracture. Mild generalized atrophy for age.", sidney),
			report("Ultrasound, abdomen", 600, "Fatty liver. No cirrhosis or ascites.", "Diffusely echogenic liver, normal size and contour. No ascites. Spleen normal.", sidney),
		],
	},
	// Gray: pneumonia with delirium; home with remote monitoring. Penicillin allergy, so ceftriaxone after a test dose.
	h7: {
		admission:
			"admitted {on} with right lower lobe pneumonia and delirium on top of mild dementia, needing 4 L of oxygen, in the setting of atrial fibrillation and hypothyroidism. Discharged home with her son under Chadron Memorial's remote monitoring program.",
		onsets: ["2023", "2016", "2004"],
		moreProblems: [["Delirium", 212], ["Hyponatremia", 210]],
		medical: ["Dementia, mild · lives with help from her son", "Atrial fibrillation · rate controlled, on apixaban", "Hypothyroidism"],
		surgical: ["Left hip replacement · 2012", "Bilateral cataract surgery · 2018"],
		social: ["Never smoker", "No alcohol", "Widowed, lives with her son in Chadron", "Retired postmaster"],
		home: [
			["Apixaban", "2.5 mg by mouth twice a day", "continued"],
			["Diltiazem", "120 mg by mouth daily", "continued"],
			["Levothyroxine", "50 mcg by mouth daily", "continued"],
			["Donepezil", "5 mg by mouth at bedtime", "held"],
		],
		extras: [["Hemoglobin", "11.8"], ["Potassium", "4.0"], ["Glucose", "110"], ["Albumin", "3.1"]],
		cultures: [
			culture("Blood culture ×2", 214, "final", "No growth at 5 days.", { updatedHours: 100 }),
			culture("Sputum culture", 212, "final", "Streptococcus pneumoniae, sensitive to ceftriaxone.", { updatedHours: 160 }),
		],
		imaging: [
			report("Chest X-ray, 2 views", 214, "Right lower lobe pneumonia.", "Consolidation in the right lower lobe with air bronchograms. No effusion. Heart size normal. Left hip prosthesis noted.", chadron),
			report("Chest X-ray, 1 view", 120, "Right lower lobe pneumonia, improving.", "Less consolidation in the right lower lobe. No new opacity or effusion.", chadron),
		],
	},
	// Price: MRSA endocarditis, aortic valve replaced. An old stay: no results kept, only the reports.
	h8: {
		admission:
			"admitted {on} with MRSA bacteremia and endocarditis of the native aortic valve, a 12 mm vegetation and severe regurgitation, in the setting of hypertension and hyperlipidemia. Aortic valve replaced on day 4; 6 weeks of IV vancomycin.",
		onsets: ["2017", "2017"],
		medical: ["Hypertension", "Hyperlipidemia"],
		surgical: ["Aortic valve replacement, mechanical · this admission", "Tooth extraction · 2 weeks before admission"],
		social: ["Never smoker", "A few beers a week", "Married, lives in Gering", "Owns an auto repair shop"],
		home: [
			["Warfarin", "5 mg by mouth daily, to INR 2.5–3.5", "changed"],
			["Metoprolol succinate", "25 mg by mouth daily", "continued"],
			["Atorvastatin", "40 mg by mouth at bedtime", "continued"],
		],
		extras: [],
		cultures: [
			culture("Blood culture ×2", 1247, "final", "MRSA in 2 of 2 bottles, sensitive to vancomycin and daptomycin.", { updatedHours: 1220 }),
			culture("Blood culture ×2, repeat", 1176, "final", "No growth at 5 days.", { updatedHours: 1056 }),
		],
		imaging: [
			report("Echocardiogram, transesophageal", 1236, "Aortic valve vegetation, 12 mm, with severe regurgitation. No abscess.", "12 mm mobile vegetation on the right coronary cusp of the aortic valve. Severe aortic regurgitation. No root abscess. EF 55%.", "Daniel Reyes, MD, Cardiology"),
			report("Echocardiogram, transthoracic", 1100, "Mechanical aortic valve working normally.", "Well-seated mechanical aortic valve, normal gradients, no leak. EF 55%. No effusion.", "Daniel Reyes, MD, Cardiology"),
		],
	},
	// Ward: a fall at home, a scalp laceration and a UTI; in Bridgeport's ED overnight. Sulfa allergy.
	r1: {
		admission:
			"brought in {on} after a fall at home getting up at night, with a 4 cm scalp laceration, orthostatic on arrival and a urinary tract infection, in the setting of osteoarthritis.",
		onsets: [13, 13.5, "2014"],
		medical: ["Osteoarthritis, knees and hips", "Hypertension · diet controlled", "Two falls in 2026, no injuries"],
		surgical: ["Right knee replacement · 2020"],
		social: ["Never smoker", "No alcohol", "Widowed, lives alone in Bridgeport; her son in Scottsbluff", "Retired school cook"],
		home: [
			["Acetaminophen", "650 mg by mouth every 8 h as needed", "continued"],
			["Tamsulosin", "0.4 mg by mouth at bedtime", "held"],
			["Vitamin D3", "1,000 units by mouth daily", "continued"],
		],
		extras: [
			["Urine nitrite", "Positive", { minutes: 12.5 * 60 }],
			["Urine leukocyte esterase", "Large", { minutes: 12.5 * 60 }],
			["Urine WBC", "45", { minutes: 12.5 * 60 }],
			["Potassium", "3.9"],
			["Glucose", "118"],
			["Platelets", "214"],
		],
		cultures: [culture("Urine culture", 13, "preliminary", "Gram-negative rods over 100,000 CFU/mL; identification to follow.", { updatedHours: 2 })],
		imaging: [
			report("CT head, without contrast", 13.4, "No bleeding or fracture.", "No intracranial hemorrhage or skull fracture. Small left parietal scalp hematoma. Mild atrophy.", bridgeport),
			report("CT cervical spine, without contrast", 13.4, "No fracture. Arthritis.", "No fracture or malalignment. Multilevel degenerative changes.", bridgeport),
		],
	},
	// Whitaker: heart failure in Sidney's Hospital at home program, IV furosemide at home. Lisinopril angioedema.
	hah1: {
		admission:
			"admitted {on} from Sidney Regional's emergency department to its Hospital at home program with acute on chronic heart failure (EF 30%): 3 kg up in a week, swollen legs, breathless lying flat. In the setting of atrial fibrillation, CKD stage 3a and type 2 diabetes.",
		onsets: ["2019", "2020", "2010"],
		medical: [
			"Heart failure with reduced ejection fraction · EF 30% in 2025, ischemic",
			"Atrial fibrillation · on apixaban",
			"Chronic kidney disease, stage 3a · baseline creatinine 1.1",
			"Type 2 diabetes",
			"Heart attack · 2018, stent to the LAD",
		],
		surgical: ["Coronary stent, LAD · 2018", "Implantable defibrillator · 2021"],
		social: ["Former smoker, quit 2018", "No alcohol", "Lives with her husband in Sidney; he helps with her medications", "Retired nurse's aide"],
		home: [
			["Sacubitril-valsartan", "49/51 mg by mouth twice a day", "continued"],
			["Carvedilol", "12.5 mg by mouth twice a day", "continued"],
			["Torsemide", "20 mg by mouth daily", "held"],
			["Spironolactone", "25 mg by mouth daily", "continued"],
			["Apixaban", "5 mg by mouth twice a day", "continued"],
		],
		extras: [["Hemoglobin", "12.1"], ["Magnesium", "1.9"], ["BUN", "34"], ["Glucose", "142"], ["NT-proBNP", "5,240", { minutes: 47 * 60 }]],
		cultures: [],
		imaging: [
			report("Chest X-ray, 2 views", 49, "Pulmonary edema, small effusions. Defibrillator in place.", "Interstitial edema and small bilateral pleural effusions. Enlarged heart. Left chest defibrillator, leads in place.", sidney),
		],
	},
};

const sampleChartByPatient: Record<string, PatientChart> = Object.fromEntries(
	samplePatientBaseRecords
		.filter((record) => chartSpecs[record.id])
		.map((record) => [record.id, buildChart(record, chartSpecs[record.id])]),
);

// Dale Reynolds (Scenario 2, `p21`): severe COPD on home oxygen he often can't afford to refill; uninsured since his
// seasonal job ended. Built when the scenario's first beat plays, from his record then.
const reynoldsChart: ChartSpec = {
	admission:
		"brought by ambulance to Alliance Community's emergency department {on} through a blizzard, after three days of worsening breathlessness and four days without the home oxygen he couldn't afford. Acute on chronic hypercapnic respiratory failure from a COPD exacerbation, treated with BiPAP, in the setting of severe COPD on home oxygen, 40 pack-years of smoking and secondary polycythemia.",
	age: 64,
	sex: "M",
	hospital: "Alliance Community",
	onsets: ["2017", "1980", "2021"],
	medical: [
		"COPD, severe (GOLD 3) · FEV₁ 42% predicted, home oxygen 2 L since 2021",
		"Two exacerbations in the last year, one admitted (2025, PaCO₂ 55 at discharge)",
		"Secondary polycythemia",
	],
	surgical: ["Right inguinal hernia repair · 2009"],
	social: [
		"Current smoker, 40 pack-years, cutting down",
		"A beer on weekends",
		"Lives with his wife, Carol, on their ranch, 25 miles out of town",
		"Rancher; uninsured since a seasonal job ended",
		"Often can't afford to refill his home oxygen; ran out 4 days ago",
	],
	home: [
		["Tiotropium", "18 mcg inhaled daily", "continued"],
		["Fluticasone-salmeterol", "250/50 mcg inhaled twice a day", "continued"],
		["Albuterol", "2 puffs inhaled every 4 h as needed", "changed"],
		["Home oxygen", "2 L/min by nasal cannula, at night and walking", "changed"],
	],
	extras: [
		["Sodium", "138", { minutes: 30 }],
		["Glucose", "142", { minutes: 30 }],
		["Platelets", "232", { minutes: 30 }],
		["Troponin I", "0.01", { minutes: 30 }],
	],
	abgBefore: ["pH 7.38 · PaCO₂ 55 · PaO₂ 62 · HCO₃ 32", 24 * 300],
	cultures: [culture("Sputum culture", 0.5, "pending", "Collected in the ED. Gram stain to follow.")],
	imaging: [
		report(
			"Chest X-ray, portable",
			0.6,
			"Hyperinflated lungs. No pneumothorax or consolidation.",
			"Hyperinflated, flattened diaphragms. Bullous change at both apexes. No focal consolidation, no pneumothorax, no effusion. Heart size normal.",
			alliance,
		),
	],
};

/** Dale Reynolds's chart, from his record at Scenario 2's first beat. */
const sampleScenario2Chart = (record: PatientRecord) => buildChart(record, reynoldsChart, 0);

// Rosa Medina (Scenario 3, `p23`): type 2 diabetes on insulin (metformin stopped when her eGFR fell under 30) and CKD
// stage 4, followed in Sidney's nephrology clinic. Built when the scenario's first beat plays, from her record then: the
// first draw resulted 22 min before the screen, the urinalysis with it, and the urine culture reflexed from it (the
// scenario doesn't name one; illustrative). No blood cultures or imaging yet: cultures come with the bundle, and the
// renal ultrasound (no CT contrast at eGFR 22) at about 2 h. Plausible where the scenario is silent: her history's
// dates, one earlier UTI, sodium, BUN, neutrophils and the September A1c's date.
const medinaChart: ChartSpec = {
	admission:
		"seen in Sidney Regional's emergency department {on}, walking in with her daughter after three days of painful urination and left flank pain, with fevers, rigors and vomiting. Septic shock from left pyelonephritis, in the setting of type 2 diabetes on insulin, chronic kidney disease stage 4 and hypertension.",
	age: 58,
	sex: "F",
	hospital: "Sidney Regional",
	notedBy: "Jenna Collins, NP",
	onsets: ["2011", "2023", "2009", "2024"],
	medical: [
		"Type 2 diabetes · A1c 10.8% in September; on insulin since 2019",
		"CKD stage 4 · eGFR 22, baseline creatinine 2.4; metformin stopped when eGFR fell under 30",
		"Hypertension",
		"Anemia of CKD",
		"Urinary tract infection · 2025, treated as an outpatient",
	],
	surgical: ["Cesarean section · 2002"],
	social: [
		"Never smoker",
		"No alcohol",
		"Lives with her daughter Elena, 24",
		"Prefers Spanish; a medical interpreter for consent and care decisions",
		"Medicaid expansion enrollee",
	],
	home: [
		["Insulin glargine", "20 units SC at bedtime"],
		["Insulin lispro", "Sliding scale SC with meals"],
		["Amlodipine", "10 mg by mouth daily", "held"],
		["Atorvastatin", "40 mg by mouth daily"],
		["Sodium bicarbonate", "650 mg by mouth twice a day"],
		["Calcitriol", "0.25 mcg by mouth daily"],
	],
	extras: [
		["Sodium", "134", { minutes: 22 }],
		["BUN", "52", { minutes: 22 }],
		["Neutrophils", "88", { minutes: 22 }],
		["Platelets", "162", { minutes: 22 }],
		["Urine nitrite", "Positive", { minutes: 22 }],
		["Urine leukocyte esterase", "3+", { minutes: 22 }],
		["Urine WBC", "Over 50", { minutes: 22 }],
		["Urine bacteria", "Many", { minutes: 22 }],
		["Hemoglobin A1c", "10.8", { minutes: 60 * 24 * 50 }],
	],
	cultures: [culture("Urine culture", 45 / 60, "pending", "Reflexed from the urinalysis. First read at 24 hours.")],
	imaging: [],
};

/** Rosa Medina's chart, from her record at Scenario 3's first beat. */
const sampleScenario3Chart = (record: PatientRecord) => buildChart(record, medinaChart, 0);

// Tyler Kessler (Scenario 4, `p24`): type 1 diabetes since age 11, uninsured since Medicaid ended at redetermination in
// August. Built when the scenario's first beat plays, from his record then: the first draw (venous gas, BMP, CBC,
// lipase, beta-hydroxybutyrate) resulted as the alert fired. No cultures or imaging: no sign of infection. Plausible where
// the scenario is silent: his history's dates, alcohol and smoking, and lipase 34.
const kesslerChart: ChartSpec = {
	admission:
		"admitted {on} to Med-Surg from the emergency department with severe diabetic ketoacidosis, after two days without his long-acting insulin, which he had been stretching since losing Medicaid in August. Complicated by acute kidney injury from dehydration, in the setting of type 1 diabetes since age 11.",
	age: 60,
	sex: "M",
	hospital: "Bridgeport Valley",
	notedBy: "Derek Lawson, PA-C",
	onsets: ["1977", 0.5],
	medical: ["Type 1 diabetes · since age 11; A1c 9.6% in April", "Diabetic ketoacidosis · last admitted 6 years ago"],
	surgical: [],
	social: [
		"Never smoker",
		"A few beers on weekends",
		"Works at a grain elevator",
		"Uninsured since August: Medicaid ended at redetermination",
		"Says he's been making his insulin last since losing coverage (ED note)",
	],
	home: [
		["Insulin glargine", "22 units SC at bedtime; out for 2 days", "held"],
		["Insulin lispro", "4–8 units SC with meals; stretched", "held"],
	],
	extras: [
		["Chloride", "97", { minutes: 1 }],
		["BUN", "32", { minutes: 1 }],
		["WBC", "14.2", { minutes: 1 }],
		["Lipase", "34", { minutes: 1 }],
		["Hemoglobin A1c", "9.6", { minutes: 210 * 24 * 60 }],
	],
	cultures: [],
	imaging: [],
};

/** Tyler Kessler's chart, from his record at Scenario 4's first beat. */
const sampleScenario4Chart = (record: PatientRecord) => buildChart(record, kesslerChart, 0);

// Linda Shaw (Scenario 5, `p31`): atrial fibrillation off apixaban for 4 months because of cost, uncontrolled
// hypertension. Built when the scenario plays, from her record then: the stroke code's labs and CT head before the alert
// (`alert`), the CTA once she's thrombolysed (`lysed`, `transferred`).
const shawChart = (stage: "alert" | "lysed" | "transferred"): ChartSpec => ({
	admission: [
		"brought by ambulance to Sidney Regional's emergency department {on} with sudden left-sided weakness and slurred speech after her husband heard her fall: an acute ischemic stroke of the right hemisphere, in the setting of atrial fibrillation off apixaban for 4 months because of the cost, uncontrolled hypertension and hyperlipidemia.",
		stage === "lysed" ? "Given tenecteplase, with a right M1 occlusion on CTA that needs thrombectomy." : undefined,
		stage === "transferred" ? "Given tenecteplase and flown to Front Range Comprehensive Stroke Center in Denver for thrombectomy of a right M1 occlusion." : undefined,
	]
		.filter(Boolean)
		.join(" "),
	age: 66,
	sex: "F",
	hospital: "Sidney Regional",
	notedBy: "Jenna Collins, NP",
	onsets: ["2019", "2008", "2012"],
	medical: [
		"Atrial fibrillation · CHA₂DS₂-VASc 4; apixaban stopped 4 months ago because of the cost",
		"Hypertension · on two drugs, often out of range",
		"Hyperlipidemia",
	],
	surgical: ["Hysterectomy · 2004"],
	social: ["Never smoker", "A glass of wine on weekends", "Lives with her husband, Ron", "Medicaid", "Stopped apixaban when she couldn't afford it"],
	home: [
		["Apixaban", "5 mg by mouth twice a day; not taken for 4 months", "held"],
		["Metoprolol succinate", "50 mg by mouth daily", "held"],
		["Amlodipine", "10 mg by mouth daily", "held"],
		["Atorvastatin", "40 mg by mouth nightly"],
	],
	extras: [
		["Sodium", "139", { minutes: 10 }],
		["Potassium", "4.1", { minutes: 10 }],
		["aPTT", "29", { minutes: 10 }],
		["WBC", "8.6", { minutes: 10 }],
	],
	cultures: [],
	imaging: [
		...(stage === "alert"
			? []
			: [
					report(
						"CT angiogram, head and neck",
						0.1,
						"Occlusion of the right middle cerebral artery, M1 segment: a large-vessel occlusion, a thrombectomy candidate.",
						"Abrupt cutoff of the proximal right M1. Collaterals moderate. Carotids patent without significant stenosis. No dissection.",
						radiologists["Sidney Regional"],
					),
				]),
		report(
			"CT head without contrast",
			stage === "alert" ? 0.1 : 0.2,
			"No intracranial hemorrhage. ASPECTS 9. Hyperdense right MCA.",
			"Subtle loss of gray-white differentiation in the right insula. Hyperdense right middle cerebral artery. No hemorrhage, mass or midline shift.",
			radiologists["Sidney Regional"],
		),
	],
});

/** Linda Shaw's chart at a stage of Scenario 5, from her record then. */
const sampleScenario5LindaChart = (record: PatientRecord, stage: "alert" | "lysed" | "transferred") => buildChart(record, shawChart(stage), 0);

/** Walter Pierce's chart from his record at a stage of Scenario 5 (his base chart is in `sampleChartByPatient`). */
const sampleScenario5WalterChart = (record: PatientRecord) => buildChart(record, pierceChart, 0);

export {
	withFunctionalAssessmentNote,
	sampleChartByPatient,
	sampleScenario2Chart,
	sampleScenario3Chart,
	sampleScenario4Chart,
	sampleScenario5LindaChart,
	sampleScenario5WalterChart,
};
