import { samplePatients } from "../../sample-data/sample-census";
import type { PatientRecord } from "../patient-details";
import { samplePatientBaseRecords } from "./sample-patient-records";
import type { ChartCulture, ChartHomeMedication, ChartImagingReport, ChartProblem, ChartResult, ChartResultPanel, PatientChart } from "../sections/chart-section";
import { sampleEhrByHospital, sampleEhrFor } from "../../sample-data/sample-ehr";

// Synthetic data (PRD Patient details PD-150): every Census patient's record at their hospital. Each chart is built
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
	options?: { minutes?: number; previous?: [value: string, minutes: number]; status?: ChartResult["status"]; original?: string },
];

type ChartSpec = {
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
): ChartImagingReport => ({ study, performedAt: hoursAgo(hours), status, impression, findings, readBy });

/** "pH 7.29 · PaCO₂ 46 · …" as name and value pairs. */
const abgValues = (values: string) =>
	values.split(" · ").map((part) => {
		const [name, value] = part.split(" ");
		return { name, value };
	});

function buildChart(record: PatientRecord, spec: ChartSpec, turnaround = 40): PatientChart {
	const patient = samplePatients.find((item) => item.id === record.id);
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
				resultedAt,
				collectedAt: collectedBefore(resultedAt, turnaround),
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

	const problems: ChartProblem[] = [
		...(record.diagnosis ? [{ name: record.diagnosis, status: "active" as const, onset: dayAgo(record.admittedAt ? (Date.now() - Date.parse(record.admittedAt)) / 3_600_000 : 0), notedBy }] : []),
		...(record.problems ?? []).map((name, index) => ({
			name,
			status: "active" as const,
			onset: spec.onsets[index] === undefined ? undefined : onset(spec.onsets[index]),
			notedBy: typeof spec.onsets[index] === "number" ? notedBy : undefined,
		})),
		...(spec.moreProblems ?? []).map(([name, when]) => ({ name, status: "active" as const, onset: onset(when), notedBy })),
		...(spec.resolved ?? []).map(([name, when]) => ({ name, status: "resolved" as const, onset: when })),
	];

	const updatedAt = results.reduce<string>(
		(latest, result) => (result.resultedAt && result.resultedAt > latest ? result.resultedAt : latest),
		hoursAgo(24),
	);

	return {
		source: spec.hospital ? (sampleEhrByHospital[spec.hospital] ?? "Epic") : sampleEhrFor(record.id),
		updatedAt,
		problems,
		allergies: (record.allergies ?? []).map((substance) => ({ substance, ...allergyDetails[substance] })),
		medicalHistory: spec.medical.map((item) => {
			const [name, detail] = item.split(" · ");
			return { name, detail };
		}),
		surgicalHistory: spec.surgical.map((item) => {
			const [name, detail] = item.split(" · ");
			return { name, detail };
		}),
		socialHistory: spec.social,
		homeMedications: spec.home.map(([name, dose, inpatient]) => ({ name, dose, inpatient })),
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
const sidney = radiologists.Sidney;
const chadron = radiologists["Chadron Memorial"];
const bridgeport = radiologists["Bridgeport Valley"];
const regionalWest = radiologists["Regional West"];
const day = 1520;

// Walter Pierce (Regional West, Scenario 5): severe COPD on home oxygen, obesity with sleep apnea, ventilated 2 days.
// Penicillin allergy, so azithromycin alone for the exacerbation. Respiratory panel negative.
const pierceChart: ChartSpec = {
	onsets: ["2014", "2009", "2006"],
	medical: [
		"COPD, severe (GOLD 3) · FEV₁ 38% predicted, home oxygen 2 L since 2022",
		"Obesity, BMI 41, with obstructive sleep apnea · CPAP at home, not always worn",
		"Hypertension",
		"Two exacerbations in the last year, one intubated (2025)",
	],
	surgical: ["Cholecystectomy · 2011"],
	social: ["Former smoker, 50 pack-years, quit 2019", "No alcohol", "Lives with his wife in Scottsbluff", "Retired rail yard worker", "Medicare"],
	home: [
		["Tiotropium", "18 mcg inhaled daily", "continued"],
		["Budesonide-formoterol", "160/4.5 mcg, 2 puffs twice a day", "changed"],
		["Albuterol", "2 puffs every 4 h as needed", "changed"],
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
			["Albuterol inhaler", "2 puffs as needed for wheeze", "changed"],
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
		onsets: [40, "2012", "2016"],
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
			culture("Respiratory viral PCR", 40, "final", "Influenza A detected.", { updatedHours: 37 }),
			culture("Sputum culture (endotracheal aspirate)", 37, "final", "Normal respiratory flora. No Staphylococcus aureus or Pseudomonas.", { updatedHours: 6 }),
			culture("Blood cultures ×2 (admission)", 40, "no-growth", "No growth at 24 hours.", { updatedHours: 15 }),
		],
		imaging: [
			report("Chest X-ray, portable", 8, "Diffuse bilateral opacities, unchanged from yesterday.", "Endotracheal tube 4 cm above the carina. Left internal jugular line tip in the superior vena cava. Diffuse bilateral airspace opacities, no larger than yesterday. No pneumothorax.", sidneyIcu),
		],
	},
	p3: {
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
			report("Echocardiogram, transthoracic", 30, "EF 20 to 25% with anterior and apical akinesis. Moderate mitral regurgitation.", "Severely reduced left ventricular function. Akinetic anterior wall and apex, no thrombus seen. Moderate functional mitral regurgitation. Right ventricle mildly reduced.", "Kofi Mensah, MD, Cardiology"),
			report("Chest X-ray, portable", 6, "Mild pulmonary vascular congestion. Small bilateral effusions.", "Enlarged cardiac silhouette. Mild vascular congestion. Small bilateral pleural effusions. Right internal jugular line tip in the superior vena cava.", sidney),
		],
	},
	p5: {
		onsets: ["2005", "2018"],
		medical: ["Severe persistent asthma · two ICU stays, intubated once in 2019", "Anxiety disorder", "Eczema"],
		surgical: ["Tonsillectomy · 1971"],
		social: ["Never smoker", "Vaped occasionally, stopped in June", "Lives with her sister", "Librarian"],
		home: [
			["Budesonide-formoterol", "160/4.5, 2 puffs twice a day", "changed"],
			["Albuterol inhaler", "2 puffs as needed", "changed"],
			["Montelukast", "10 mg by mouth at bedtime", "continued"],
			["Sertraline", "50 mg by mouth daily", "continued"],
		],
		extras: [["Sodium", "138"], ["Bicarbonate", "25"], ["Glucose", "158"], ["Platelets", "312"]],
		abgBefore: ["pH 7.26 · PaCO₂ 61 · PaO₂ 70 · HCO₃ 26", 14],
		cultures: [culture("Respiratory viral PCR", 20, "final", "Rhinovirus/enterovirus detected.", { updatedHours: 16 })],
		imaging: [report("Chest X-ray, portable", 19, "Hyperinflated lungs. No pneumothorax or pneumonia.", "Hyperinflated lungs with flattened diaphragms. No consolidation, effusion or pneumothorax.", sidneyIcu)],
	},
	p6: {
		onsets: [40, 30, "2017"],
		medical: ["Parkinson's disease", "Benign prostatic hyperplasia", "Mild cognitive impairment"],
		surgical: ["Left hip hemiarthroplasty · post-op day 2", "Cataract surgery · 2018"],
		social: ["Former smoker", "No alcohol", "Lives with his son", "Walks with a cane at home"],
		home: [
			["Carbidopa-levodopa", "25/100 mg by mouth three times a day", "continued"],
			["Tamsulosin", "0.4 mg by mouth at bedtime", "continued"],
		],
		extras: [["Bicarbonate", "24"], ["Glucose", "112"], ["Platelets", "174"], ["Albumin", "3.0"]],
		cultures: [culture("Urine culture", 30, "final", "No growth.", { updatedHours: 8 })],
		imaging: [
			report("CT head, without contrast", 10, "No acute intracranial abnormality.", "No hemorrhage, mass or acute infarct. Chronic small-vessel changes and age-appropriate volume loss.", sidney),
			report("X-ray, left hip", 46, "Left hip hemiarthroplasty in good position.", "Cemented left hip hemiarthroplasty, well seated. No periprosthetic fracture.", sidney),
		],
	},
	p7: {
		onsets: [30, "2014"],
		medical: ["Hypothyroidism", "Diverticulitis · 2022, treated without surgery"],
		surgical: ["Hartmann's procedure · post-op day 3", "Appendectomy · 1995"],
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
			culture("Peritoneal fluid culture", 82, "final", "Mixed enteric flora.", { organism: "Escherichia coli and Bacteroides fragilis", updatedHours: 40 }),
			culture("Blood cultures ×2 (admission)", 84, "final", "No growth at 5 days.", { updatedHours: 2 }),
		],
		imaging: [report("CT abdomen and pelvis, with contrast", 85, "Perforated sigmoid diverticulitis with free air and a pelvic fluid collection.", "Sigmoid wall thickening with surrounding inflammation and extraluminal gas. 4 cm pelvic fluid collection. Free air under the diaphragm.", sidney)],
	},
	p8: {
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
		onsets: ["2012", "2024", "2020"],
		medical: ["COPD", "Stroke · 2024, left-sided weakness", "Atrial fibrillation", "Hypertension"],
		surgical: ["Carotid endarterectomy · 2024"],
		social: ["Former smoker, 40 pack-years", "Lives in a nursing facility since the stroke", "His wife visits daily"],
		home: [
			["Apixaban", "5 mg twice a day by feeding tube", "held"],
			["Tiotropium", "1 inhalation daily", "changed"],
			["Metoprolol tartrate", "25 mg twice a day", "held"],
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
		onsets: ["2019", "2004", "2020"],
		medical: ["End-stage kidney disease · hemodialysis Monday, Wednesday, Friday", "Type 2 diabetes", "Peripheral artery disease", "Hypertension"],
		surgical: ["Debridement, left thigh · yesterday", "Left arm fistula · 2019", "Right femoral-popliteal bypass · 2021"],
		social: ["Never smoker", "No alcohol", "Lives with her husband", "Retired"],
		home: [
			["Insulin glargine", "20 units at bedtime", "changed"],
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
		onsets: [99, 50, "2015"],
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
			["Insulin glargine", "16 units at bedtime", "changed"],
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
		onsets: ["1989", "2015"],
		medical: ["Type 1 diabetes · A1c 9.8%, insulin pump until last year", "Hypothyroidism"],
		surgical: [],
		social: ["Never smoker", "Alcohol socially", "Lives alone", "Line cook"],
		home: [
			["Insulin glargine", "22 units at bedtime", "held"],
			["Insulin lispro", "Carb ratio 1:10 with meals", "held"],
			["Levothyroxine", "88 mcg by mouth daily", "continued"],
		],
		extras: [["Sodium", "138", { previous: ["131", 1260] }], ["Phosphate", "2.4", { previous: ["4.8", 1260] }], ["Hemoglobin A1c", "9.8", { minutes: 1250 }], ["WBC", "11.2", { previous: ["16.4", 1260] }]],
		cultures: [],
		imaging: [report("Chest X-ray, portable", 21, "No acute findings.", "Clear lungs. Normal heart size. No effusion.", alliance)],
	},
	// Jensen: slipped on ice outside her home; osteoporosis on alendronate.
	p22: {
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
		onsets: ["2015", "2012", "2019"],
		medical: ["Osteoarthritis, both knees · the right one next", "Hypertension", "Type 2 diabetes · diet-controlled, A1c 6.4%"],
		surgical: ["Left total knee replacement · 6 days ago, Sidney Regional", "Right rotator cuff repair · 2011"],
		social: ["Former smoker, quit 1990", "A beer now and then", "Lives with his wife on a farm outside town; three steps to the door", "Retired farmer"],
		home: [
			["Losartan", "50 mg by mouth daily", "continued"],
			["Acetaminophen", "1,000 mg by mouth three times a day", "continued"],
			["Meloxicam", "7.5 mg by mouth daily", "held"],
		],
		extras: [["Platelets", "244"], ["Glucose", "126"], ["Bicarbonate", "26"]],
		cultures: [],
		imaging: [
			report("X-ray, left knee, after surgery", 144, "Total knee replacement in good position.", "Left total knee arthroplasty components in expected position. No fracture around the implant. Skin staples in place.", radiologists["Sidney Regional"]),
		],
	},
	// Hughes: a week of ibuprofen for back pain, then black stools; both NSAIDs and amlodipine held.
	p28: {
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
		onsets: ["1998", "2005"],
		medical: ["Asthma, moderate persistent · one ED visit last year, never intubated", "Allergic rhinitis"],
		surgical: [],
		social: ["Never smoker", "No alcohol", "Married, two children; lives in town", "Works at the school district office"],
		home: [
			["Budesonide-formoterol", "160/4.5 mcg, 2 puffs twice a day"],
			["Albuterol inhaler", "2 puffs every 4 h as needed"],
			["Cetirizine", "10 mg by mouth daily"],
		],
		extras: [["Sodium", "139"], ["Bicarbonate", "23"], ["Creatinine", "0.7"], ["Hemoglobin", "13.4"]],
		cultures: [],
		imaging: [report("Chest X-ray, 2 views", 2.6, "Hyperinflation. No pneumonia or pneumothorax.", "Hyperinflated lungs. No consolidation, effusion or pneumothorax. Normal heart size.", bridgeport)],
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
		"Lives alone on his ranch, 25 miles out of town",
		"Rancher; uninsured since a seasonal job ended",
		"Often can't afford to refill his home oxygen; ran out 4 days ago",
	],
	home: [
		["Tiotropium", "18 mcg inhaled daily", "continued"],
		["Fluticasone-salmeterol", "250/50 mcg inhaled twice a day", "continued"],
		["Albuterol", "2 puffs every 4 h as needed", "changed"],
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
	sampleChartByPatient,
	sampleScenario2Chart,
	sampleScenario3Chart,
	sampleScenario4Chart,
	sampleScenario5LindaChart,
	sampleScenario5WalterChart,
};
