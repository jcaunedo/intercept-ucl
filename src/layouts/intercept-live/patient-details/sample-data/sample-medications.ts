import type { PatientInfusion, PatientRecord } from "../patient-details";
import { samplePatientBaseRecords, sampleScenarioCareTeams } from "./sample-patient-records";
import type { ContinuousMedication, PatientMedications, PrnMedication, ScheduledMedication } from "../sections/medications-section";

// Synthetic data (PRD Patient details PDP-150): the active medications of every patient on the Census, from their
// hospital's record. Continuous infusions are the record's own (`sample-patient-records.ts`): same drugs, rates and last
// changes, with the order's concentration, range and titration goal added. Scheduled and as-needed medications fit each
// diagnosis, allergy and hospital. No insulin infusion is proposed for anyone; sliding-scale orders are the hospital's.
//
// Sarah Miller (`p1`) is written out by hand, in step with her penicillin allergy and her sepsis bundle
// (`sample-sepsis.ts`): vancomycin and aztreonam went in 30 min ago, after cultures. Azithromycin is due in 40 min;
// heparin is 15 min overdue.

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const minutesFromNow = (minutes: number) => minutesAgo(-minutes);

const millerMedications: PatientMedications = {
	hospital: "Sidney Regional",
	updatedAt: minutesAgo(4),
	continuous: [
		{
			drug: "Norepinephrine",
			concentration: "8 mg in 250 mL NS",
			orderedRate: "0.02–0.5 mcg/kg/min",
			titration: "Titrate to MAP 65 or more",
			pumpRate: "0.22 mcg/kg/min",
			change: { direction: "up", from: "0.15", at: minutesAgo(40) },
			source: "Pump",
			updatedAt: minutesAgo(1),
		},
		{
			drug: "Vasopressin",
			concentration: "20 units in 100 mL NS",
			orderedRate: "0.03 units/min",
			titration: "Fixed rate",
			pumpRate: "0.03 units/min",
			source: "Pump",
			updatedAt: minutesAgo(1),
		},
		{
			drug: "Propofol",
			concentration: "1,000 mg in 100 mL",
			orderedRate: "5–50 mcg/kg/min",
			titration: "Titrate to RASS −2 to 0",
			pumpRate: "30 mcg/kg/min",
			change: { direction: "down", from: "40", at: minutesAgo(130) },
			source: "Pump",
			updatedAt: minutesAgo(1),
		},
		{
			drug: "Fentanyl",
			concentration: "2,500 mcg in 250 mL NS",
			orderedRate: "25–200 mcg/h",
			titration: "Titrate to CPOT under 3",
			pumpRate: "50 mcg/h",
			source: "Pump",
			updatedAt: minutesAgo(1),
		},
	],
	scheduled: [
		{
			drug: "Vancomycin",
			dose: "1,250 mg",
			route: "IV",
			frequency: "Every 12 h",
			indication: "Pneumonia",
			lastGivenAt: minutesAgo(30),
			nextDueAt: minutesFromNow(690),
			source: "MAR",
			updatedAt: minutesAgo(30),
		},
		{
			drug: "Aztreonam",
			dose: "2 g",
			route: "IV",
			frequency: "Every 8 h",
			indication: "Pneumonia · penicillin allergy",
			lastGivenAt: minutesAgo(30),
			nextDueAt: minutesFromNow(450),
			source: "MAR",
			updatedAt: minutesAgo(30),
		},
		{
			drug: "Azithromycin",
			dose: "500 mg",
			route: "IV",
			frequency: "Every 24 h",
			indication: "Pneumonia",
			lastGivenAt: minutesAgo(1400),
			nextDueAt: minutesFromNow(40),
			source: "MAR",
			updatedAt: minutesAgo(1400),
		},
		{
			drug: "Insulin lispro, sliding scale",
			dose: "Per scale",
			route: "SC",
			frequency: "Every 6 h with glucose",
			indication: "Last dose 2 units for glucose 214",
			lastGivenAt: minutesAgo(150),
			nextDueAt: minutesFromNow(210),
			source: "MAR",
			updatedAt: minutesAgo(150),
		},
		{
			drug: "Heparin",
			dose: "5,000 units",
			route: "SC",
			frequency: "Every 8 h",
			indication: "DVT prophylaxis",
			lastGivenAt: minutesAgo(495),
			nextDueAt: minutesAgo(15),
			source: "MAR",
			updatedAt: minutesAgo(495),
		},
		{
			drug: "Pantoprazole",
			dose: "40 mg",
			route: "IV",
			frequency: "Every 24 h",
			indication: "Stress ulcer prophylaxis",
			lastGivenAt: minutesAgo(300),
			nextDueAt: minutesFromNow(1140),
			source: "MAR",
			updatedAt: minutesAgo(300),
		},
		{
			drug: "Chlorhexidine 0.12% oral rinse",
			dose: "15 mL",
			route: "Oral",
			frequency: "Every 12 h",
			indication: "Ventilator bundle",
			lastGivenAt: minutesAgo(100),
			nextDueAt: minutesFromNow(620),
			source: "MAR",
			updatedAt: minutesAgo(100),
		},
	],
	prn: [
		{
			drug: "Acetaminophen",
			dose: "650 mg",
			route: "Feeding tube",
			frequency: "Every 6 h as needed",
			indication: "Fever over 38.5 °C",
			lastGivenAt: minutesAgo(88),
			givenLast24h: 2,
			source: "MAR",
			updatedAt: minutesAgo(88),
		},
		{
			drug: "Fentanyl",
			dose: "25 mcg",
			route: "IV push",
			frequency: "Every 1 h as needed",
			indication: "Breakthrough pain, CPOT 3 or more",
			lastGivenAt: minutesAgo(190),
			givenLast24h: 3,
			source: "MAR",
			updatedAt: minutesAgo(190),
		},
		{
			drug: "Ipratropium-albuterol",
			dose: "3 mL",
			route: "Inhaled",
			frequency: "Every 4 h as needed",
			indication: "Wheeze or thick secretions",
			lastGivenAt: minutesAgo(110),
			givenLast24h: 1,
			source: "MAR",
			updatedAt: minutesAgo(110),
		},
		{
			drug: "Ondansetron",
			dose: "4 mg",
			route: "IV",
			frequency: "Every 6 h as needed",
			indication: "Nausea",
			givenLast24h: 0,
			source: "Order",
			updatedAt: minutesAgo(3240),
		},
	],
};

/* -------------------------------------------------------------------------- */
/* Builders for the other patients                                            */
/* -------------------------------------------------------------------------- */

// The order behind each infusion: concentration, ordered rate or range, and titration goal. A fixed-rate order's rate is
// the pump's (`undefined` here).
const drips: Record<string, { concentration?: string; orderedRate?: string; titration: string }> = {
	Norepinephrine: { concentration: "8 mg in 250 mL NS", orderedRate: "0.02–0.5 mcg/kg/min", titration: "Titrate to MAP 65 or more" },
	Epinephrine: { concentration: "4 mg in 250 mL NS", orderedRate: "0.01–0.3 mcg/kg/min", titration: "Titrate to MAP 65 or more" },
	Vasopressin: { concentration: "20 units in 100 mL NS", titration: "Fixed rate" },
	Dobutamine: { concentration: "500 mg in 250 mL D5W", titration: "Fixed rate" },
	Propofol: { concentration: "1,000 mg in 100 mL", orderedRate: "5–50 mcg/kg/min", titration: "Titrate to RASS −2 to 0" },
	Fentanyl: { concentration: "2,500 mcg in 250 mL NS", orderedRate: "25–200 mcg/h", titration: "Titrate to CPOT under 3" },
	Cisatracurium: { concentration: "200 mg in 200 mL NS", orderedRate: "1–5 mcg/kg/min", titration: "Titrate to train-of-four 1 to 2 of 4" },
	Heparin: { concentration: "25,000 units in 250 mL", orderedRate: "Per heparin nomogram", titration: "Adjust to anti-Xa 0.3–0.7" },
	Amiodarone: { concentration: "450 mg in 250 mL D5W", titration: "Maintenance, after the load" },
	"Lactated Ringer's": { titration: "Maintenance fluid" },
	"Normal saline": { titration: "Maintenance fluid" },
	Pantoprazole: { concentration: "80 mg in 100 mL NS", titration: "For 72 h after endoscopy" },
	"CRRT citrate": { concentration: "ACD-A", orderedRate: "Per CRRT protocol", titration: "Adjust to post-filter ionized calcium" },
	Nicardipine: { concentration: "40 mg in 200 mL NS", orderedRate: "5–15 mg/h", titration: "Titrate to BP under 160/110" },
	Diltiazem: { concentration: "125 mg in 125 mL D5W", orderedRate: "5–15 mg/h", titration: "Titrate to HR under 110" },
};

/** The record's infusions as continuous medications, with their orders. */
const continuousFrom = (infusions: PatientInfusion[] = []): ContinuousMedication[] =>
	infusions.map((infusion) => {
		const order = drips[infusion.drug] ?? { titration: "Per order" };
		return {
			drug: infusion.drug,
			concentration: order.concentration,
			orderedRate: order.orderedRate ?? infusion.rate,
			titration: order.titration,
			pumpRate: infusion.rate,
			change: infusion.change,
			source: "Pump",
			updatedAt: infusion.updatedAt,
		};
	});

/**
 * A scheduled medication, last given `lastGiven` min ago and due every `hours`, so it's overdue once `lastGiven` passes
 * the interval. Not given yet: `firstDueIn` min from now, from its order `ordered` min ago.
 */
function scheduled(
	drug: string,
	dose: string,
	route: string,
	[frequency, hours]: [string, number],
	lastGiven: number | { firstDueIn: number; ordered: number },
	indication?: string,
): ScheduledMedication {
	if (typeof lastGiven === "number") {
		return {
			drug,
			dose,
			route,
			frequency,
			indication,
			lastGivenAt: minutesAgo(lastGiven),
			nextDueAt: minutesFromNow(hours * 60 - lastGiven),
			source: "MAR",
			updatedAt: minutesAgo(lastGiven),
		};
	}
	return {
		drug,
		dose,
		route,
		frequency,
		indication,
		nextDueAt: minutesFromNow(lastGiven.firstDueIn),
		source: "Order",
		updatedAt: minutesAgo(lastGiven.ordered),
	};
}

/** An as-needed medication, last given `lastGiven` min ago (or never, from its order 2 days ago), `count` times in 24 h. */
function prn(drug: string, dose: string, route: string, frequency: string, indication: string, lastGiven?: number, count = 0): PrnMedication {
	return {
		drug,
		dose,
		route,
		frequency,
		indication,
		lastGivenAt: lastGiven === undefined ? undefined : minutesAgo(lastGiven),
		givenLast24h: lastGiven === undefined ? 0 : count,
		source: lastGiven === undefined ? "Order" : "MAR",
		updatedAt: minutesAgo(lastGiven ?? 2880),
	};
}

const every = (hours: number): [string, number] => [`Every ${hours} h`, hours];
const daily: [string, number] = ["Every 24 h", 24];
const nightly: [string, number] = ["Nightly", 24];

/** Minutes since the last 9 PM, so a bedtime dose reads as given in the evening whatever time the prototype is opened. */
const sinceBedtime = () => {
	const bedtime = new Date();
	bedtime.setHours(21, 0, 0, 0);
	if (bedtime.getTime() > Date.now()) bedtime.setDate(bedtime.getDate() - 1);
	return (Date.now() - bedtime.getTime()) / 60_000;
};

/** A patient's medications: the hospital and infusions from their record, plus their scheduled and as-needed orders. */
function medicationsFor(id: string, scheduledMeds: ScheduledMedication[], prnMeds: PrnMedication[]): PatientMedications {
	const record = samplePatientBaseRecords.find((item) => item.id === id);
	const careTeam = record?.careTeam ?? sampleScenarioCareTeams[id];
	const hospital = careTeam?.find((member) => member.organization)?.organization ?? "";
	return { hospital, updatedAt: minutesAgo(4), continuous: continuousFrom(record?.infusions), scheduled: scheduledMeds, prn: prnMeds };
}

/** A medication of a stay that ended: its last dose `hours` ago, from the MAR, and no next dose. */
const lastGiven = (drug: string, dose: string, route: string, frequency: string, hours: number, indication?: string): ScheduledMedication => ({
	drug,
	dose,
	route,
	frequency,
	indication,
	lastGivenAt: minutesAgo(hours * 60),
	source: "MAR",
	updatedAt: minutesAgo(hours * 60),
});

/** An as-needed medication of a stay that ended, last given `hours` ago: none in the last 24 h. */
const lastPrn = (drug: string, dose: string, route: string, frequency: string, indication: string, hours: number): PrnMedication => ({
	drug,
	dose,
	route,
	frequency,
	indication,
	lastGivenAt: minutesAgo(hours * 60),
	givenLast24h: 0,
	source: "MAR",
	updatedAt: minutesAgo(hours * 60),
});

/** A past stay's medications, as of when the patient left `leftHours` ago: nothing running. */
function pastMedicationsFor(id: string, leftHours: number, scheduledMeds: ScheduledMedication[], prnMeds: PrnMedication[]): PatientMedications {
	return { ...medicationsFor(id, scheduledMeds, prnMeds), updatedAt: minutesAgo(leftHours * 60), continuous: [] };
}

/* -------------------------------------------------------------------------- */
/* Patients                                                                   */
/* -------------------------------------------------------------------------- */

const sampleMedicationsByPatient: Record<string, PatientMedications> = {
	p1: millerMedications,
	// Pierce (Regional West): COPD exacerbation on the ventilator, day 2. Penicillin allergy, so azithromycin alone.
	p30: pierceMedications(),
	// Johnson: influenza ARDS, no known allergies; vancomycin due in 20 min.
	p2: medicationsFor(
		"p2",
		[
			scheduled("Oseltamivir", "75 mg", "Feeding tube", every(12), 300, "Influenza A"),
			scheduled("Ceftriaxone", "2 g", "IV", daily, 600, "Secondary bacterial pneumonia"),
			scheduled("Vancomycin", "1,750 mg", "IV", every(12), 700, "Secondary bacterial pneumonia"),
			scheduled("Heparin", "7,500 units", "SC", every(8), 420, "DVT prophylaxis"),
			scheduled("Pantoprazole", "40 mg", "IV", daily, 540, "Stress ulcer prophylaxis"),
			scheduled("Chlorhexidine 0.12% oral rinse", "15 mL", "Oral", every(12), 260, "Ventilator bundle"),
		],
		[
			prn("Acetaminophen", "1,000 mg", "Feeding tube", "Every 6 h as needed", "Fever over 38.5 °C", 200, 2),
			prn("Fentanyl", "50 mcg", "IV push", "Every 1 h as needed", "Breakthrough pain, CPOT 3 or more", 130, 2),
			prn("Midazolam", "2 mg", "IV push", "Every 2 h as needed", "Ventilator dyssynchrony", 310, 1),
		],
	),
	// Davis: E. coli bacteremia on day 3 of ceftriaxone; sulfa allergy.
	p3: medicationsFor(
		"p3",
		[
			scheduled("Ceftriaxone", "2 g", "IV", daily, 480, "E. coli bacteremia, day 3"),
			scheduled("Heparin", "5,000 units", "SC", every(8), 380, "DVT prophylaxis"),
			scheduled("Pantoprazole", "40 mg", "IV", daily, 600, "Stress ulcer prophylaxis"),
			scheduled("Atorvastatin", "40 mg", "Feeding tube", nightly, 1080),
			scheduled("Chlorhexidine 0.12% oral rinse", "15 mL", "Oral", every(12), 420, "Ventilator bundle"),
		],
		[
			prn("Acetaminophen", "650 mg", "Feeding tube", "Every 6 h as needed", "Fever over 38.5 °C", 900, 1),
			prn("Fentanyl", "25 mcg", "IV push", "Every 1 h as needed", "Breakthrough pain, CPOT 3 or more", 240, 1),
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea"),
		],
	),
	// Thompson: cardiogenic shock after NSTEMI, on heparin and amiodarone drips; contrast allergy; DNR.
	p4: medicationsFor(
		"p4",
		[
			scheduled("Aspirin", "81 mg", "PO", daily, 420, "After NSTEMI"),
			scheduled("Clopidogrel", "75 mg", "PO", daily, 420, "After NSTEMI"),
			scheduled("Atorvastatin", "80 mg", "PO", nightly, 1020),
			scheduled("Furosemide", "40 mg", "IV", every(12), 690, "Volume overload"),
			scheduled("Insulin lispro, sliding scale", "Per scale", "SC", ["Before meals and at bedtime", 6], 200, "Last dose 2 units for glucose 196"),
			scheduled("Pantoprazole", "40 mg", "PO", daily, 420, "Stress ulcer prophylaxis"),
		],
		[
			prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Pain or fever", 380, 1),
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea", 600, 1),
			prn("Melatonin", "3 mg", "PO", "Nightly as needed", "Sleep", 1060, 1),
		],
	),
	// Carter: status asthmaticus on BiPAP, no infusions; latex allergy.
	p5: medicationsFor(
		"p5",
		[
			scheduled("Albuterol, continuous", "10 mg/h", "Nebulized via BiPAP", ["Continuous", 24], 2, "Status asthmaticus"),
			scheduled("Ipratropium", "0.5 mg", "Nebulized", every(6), 330, "Status asthmaticus"),
			scheduled("Methylprednisolone", "60 mg", "IV", every(6), 250, "Status asthmaticus"),
			scheduled("Famotidine", "20 mg", "IV", every(12), 500, "Stress ulcer prophylaxis on steroids"),
			scheduled("Heparin", "5,000 units", "SC", every(12), 420, "DVT prophylaxis"),
		],
		[
			prn("Lorazepam", "0.5 mg", "IV", "Every 6 h as needed", "Anxiety on BiPAP", 480, 1),
			prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Pain or fever"),
		],
	),
	// Anderson: post-op day 2 after hemiarthroplasty, delirium, Parkinson's (carbidopa-levodopa on time; no haloperidol).
	p6: medicationsFor(
		"p6",
		[
			scheduled("Carbidopa-levodopa", "25/100 mg", "PO", every(6), 340, "Parkinson's disease, give on time"),
			scheduled("Enoxaparin", "40 mg", "SC", daily, 600, "DVT prophylaxis after hip surgery"),
			scheduled("Acetaminophen", "1,000 mg", "PO", every(8), 400, "Post-op pain"),
			scheduled("Quetiapine", "12.5 mg", "PO", nightly, 1080, "Delirium"),
			scheduled("Senna", "2 tablets", "PO", nightly, 1080, "Constipation on opioids"),
		],
		[
			prn("Oxycodone", "5 mg", "PO", "Every 4 h as needed", "Moderate pain", 180, 2),
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea"),
		],
	),
	// Taylor: after Hartmann's, MRSA in the wound; codeine allergy (hydromorphone for pain).
	p7: medicationsFor(
		"p7",
		[
			scheduled("Piperacillin-tazobactam", "4.5 g", "IV", every(6), 320, "Perforated diverticulitis"),
			scheduled("Vancomycin", "1,250 mg", "IV", every(12), 680, "MRSA wound"),
			scheduled("Levothyroxine", "75 mcg", "PO", daily, 600, "Hypothyroidism"),
			scheduled("Enoxaparin", "40 mg", "SC", daily, 540, "DVT prophylaxis"),
			scheduled("Pantoprazole", "40 mg", "IV", daily, 600, "Stress ulcer prophylaxis"),
		],
		[
			prn("Hydromorphone", "0.5 mg", "IV push", "Every 3 h as needed", "Moderate to severe pain", 150, 3),
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea", 500, 1),
			prn("Acetaminophen", "1,000 mg", "IV", "Every 6 h as needed", "Fever over 38.5 °C"),
		],
	),
	// Wilson: after clipping a duodenal ulcer, on a pantoprazole drip; alcohol use disorder (CIWA, thiamine).
	p8: medicationsFor(
		"p8",
		[
			scheduled("Thiamine", "100 mg", "IV", daily, 560, "Alcohol use disorder"),
			scheduled("Folic acid", "1 mg", "IV", daily, 560, "Alcohol use disorder"),
			scheduled("Multivitamin", "1 tablet", "PO", daily, 560),
		],
		[
			prn("Lorazepam", "1 mg", "IV push", "Every 1 h as needed", "Per CIWA score 10 or more", 260, 2),
			prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed, 2 g a day at most", "Pain or fever"),
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea", 720, 1),
		],
	),
	// Harris: aspiration pneumonia with sepsis, COPD, AF; morphine allergy (fentanyl for pain).
	p9: medicationsFor(
		"p9",
		[
			scheduled("Ampicillin-sulbactam", "3 g", "IV", every(6), 390, "Aspiration pneumonia"),
			scheduled("Ipratropium-albuterol", "3 mL", "Nebulized", every(6), 300, "COPD"),
			scheduled("Budesonide", "0.5 mg", "Nebulized", every(12), 640, "COPD"),
			scheduled("Metoprolol tartrate", "12.5 mg", "Feeding tube", every(12), 700, "AF rate control, hold for SBP under 90"),
			scheduled("Heparin", "5,000 units", "SC", every(8), 450, "DVT prophylaxis"),
			scheduled("Chlorhexidine 0.12% oral rinse", "15 mL", "Oral", every(12), 520, "Ventilator bundle"),
		],
		[
			prn("Fentanyl", "25 mcg", "IV push", "Every 1 h as needed", "Breakthrough pain, CPOT 3 or more", 95, 2),
			prn("Acetaminophen", "650 mg", "Feeding tube", "Every 6 h as needed", "Fever over 38.5 °C", 50, 2),
		],
	),
	// Moore: necrotizing soft tissue infection after debridement, on CRRT; dosed for CRRT.
	p10: medicationsFor(
		"p10",
		[
			scheduled("Meropenem", "1 g", "IV", every(12), 300, "Necrotizing soft tissue infection"),
			scheduled("Vancomycin", "1,000 mg", "IV", daily, 1320, "Necrotizing soft tissue infection, dosed for CRRT"),
			scheduled("Clindamycin", "900 mg", "IV", every(8), 500, "Toxin suppression"),
			scheduled("Insulin lispro, sliding scale", "Per scale", "SC", every(6), 230, "Last dose 4 units for glucose 248"),
			scheduled("Heparin", "5,000 units", "SC", every(8), 360, "DVT prophylaxis"),
		],
		[
			prn("Hydromorphone", "0.5 mg", "IV push", "Every 2 h as needed", "Wound pain", 110, 5),
			prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Fever over 38.5 °C", 300, 2),
		],
	),
	// Clark: hypertensive emergency with PRES after a seizure at home, and influenza B.
	p11: medicationsFor(
		"p11",
		[
			scheduled("Oseltamivir", "75 mg", "PO", every(12), 380, "Influenza B"),
			scheduled("Labetalol", "200 mg", "PO", every(12), 650, "Blood pressure"),
			scheduled("Levetiracetam", "500 mg", "IV", every(12), 420, "Seizure, PRES"),
			scheduled("Enoxaparin", "40 mg", "SC", daily, 700, "DVT prophylaxis"),
			scheduled("Acetaminophen", "1,000 mg", "PO", every(6), 330, "Headache"),
			scheduled("Docusate", "100 mg", "PO", every(12), 400),
		],
		[
			prn("Hydralazine", "10 mg", "IV", "Every 20 min as needed", "BP 160/110 or more for 15 min", 40, 2),
			prn("Oxycodone", "5 mg", "PO", "Every 4 h as needed", "Moderate pain", 200, 3),
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea", 800, 1),
		],
	),
	// Whitfield: after thrombectomy for a right MCA stroke, dysphagia (by tube or rectally); sulfa allergy; DNR.
	p12: medicationsFor(
		"p12",
		[
			scheduled("Aspirin", "81 mg", "Feeding tube", daily, 620, "Stroke"),
			scheduled("Atorvastatin", "80 mg", "Feeding tube", nightly, 1100, "Stroke"),
			scheduled("Heparin", "5,000 units", "SC", every(8), 400, "DVT prophylaxis"),
			scheduled("Insulin lispro, sliding scale", "Per scale", "SC", every(6), 90, "Last dose 2 units for glucose 182"),
		],
		[
			prn("Labetalol", "10 mg", "IV push", "Every 15 min as needed", "SBP over 180"),
			prn("Acetaminophen", "650 mg", "Rectal", "Every 6 h as needed", "Fever or headache", 600, 1),
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea"),
		],
	),
	// Walker: VA-ECMO after anterior STEMI, on heparin, epinephrine and norepinephrine.
	p13: medicationsFor(
		"p13",
		[
			scheduled("Aspirin", "81 mg", "Feeding tube", daily, 500, "After STEMI"),
			scheduled("Ticagrelor", "90 mg", "Feeding tube", every(12), 560, "After STEMI"),
			scheduled("Atorvastatin", "80 mg", "Feeding tube", nightly, 1060),
			scheduled("Cefazolin", "2 g", "IV", every(8), 470, "ECMO cannula sites"),
			scheduled("Pantoprazole", "40 mg", "IV", daily, 500, "Stress ulcer prophylaxis"),
			scheduled("Chlorhexidine 0.12% oral rinse", "15 mL", "Oral", every(12), 380, "Ventilator bundle"),
		],
		[
			prn("Fentanyl", "25 mcg", "IV push", "Every 1 h as needed", "Breakthrough pain, CPOT 3 or more", 70, 3),
			prn("Acetaminophen", "650 mg", "Feeding tube", "Every 6 h as needed", "Pain or fever"),
		],
	),
	// Bennett: new AF with rapid response, admitted 5 h ago; first metoprolol dose is due as the drip comes down.
	p14: medicationsFor(
		"p14",
		[
			scheduled("Apixaban", "5 mg", "PO", every(12), 220, "Stroke prevention in AF"),
			scheduled("Metoprolol tartrate", "25 mg", "PO", every(6), { firstDueIn: 50, ordered: 70 }, "AF rate control, transition off diltiazem"),
			scheduled("Magnesium oxide", "400 mg", "PO", every(12), 230, "Low magnesium"),
		],
		[
			prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Pain or fever"),
			prn("Melatonin", "3 mg", "PO", "Nightly as needed", "Sleep"),
		],
	),
	// Hayes: heart failure on IV furosemide, no infusions. Spironolactone held while creatinine is up; glargine cut from
	// her home 16 units while she's eating less.
	p15: medicationsFor(
		"p15",
		[
			scheduled("Furosemide", "80 mg", "IV push", every(12), 400, "Heart failure, volume overload"),
			scheduled("Carvedilol", "6.25 mg", "PO", every(12), 280, "Heart failure"),
			scheduled("Sacubitril-valsartan", "24/26 mg", "PO", every(12), 280, "Heart failure"),
			scheduled("Insulin glargine", "12 units", "SC", nightly, 280, "Down from 16 units at home"),
			scheduled("Insulin lispro, sliding scale", "Per scale", "SC", ["Before meals and at bedtime", 6], 280, "Last dose 2 units for glucose 192"),
			scheduled("Atorvastatin", "40 mg", "PO", nightly, 280),
			scheduled("Heparin", "5,000 units", "SC", every(8), 220, "VTE prophylaxis"),
		],
		[
			prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Pain or fever", 600, 1),
			prn("Melatonin", "3 mg", "PO", "Nightly as needed", "Sleep", 280, 1),
		],
	),
	// Erickson: pneumococcal pneumonia, day 3; mild COPD.
	p16: medicationsFor(
		"p16",
		[
			scheduled("Ceftriaxone", "1 g", "IV", daily, 600, "Pneumonia"),
			scheduled("Azithromycin", "500 mg", "PO", daily, 600, "Pneumonia, day 3 of 5"),
			scheduled("Tiotropium", "18 mcg", "Inhaled", daily, 600, "COPD"),
			scheduled("Tamsulosin", "0.4 mg", "PO", nightly, 280),
			scheduled("Enoxaparin", "40 mg", "SC", daily, 600, "VTE prophylaxis"),
		],
		[
			prn("Albuterol", "2.5 mg", "Nebulized", "Every 4 h as needed", "Wheeze or shortness of breath", 900, 1),
			prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Fever or pain", 1300, 2),
		],
	),
	// Carlson: cellulitis on cefazolin (a penicillin rash, not anaphylaxis); type 2 diabetes on insulin.
	p19: medicationsFor(
		"p19",
		[
			scheduled("Cefazolin", "2 g", "IV", every(8), 300, "Cellulitis"),
			scheduled("Insulin glargine", "20 units", "SC", nightly, sinceBedtime(), "Home dose"),
			scheduled("Insulin lispro, sliding scale", "Per scale", "SC", ["Before meals and at bedtime", 6], 280, "Last dose 2 units for glucose 172"),
			scheduled("Enoxaparin", "40 mg", "SC", daily, 600, "VTE prophylaxis"),
		],
		[
			prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Pain or fever", 1300, 2),
			prn("Oxycodone", "5 mg", "PO", "Every 4 h as needed", "Moderate pain", 900, 1),
		],
	),
	// Hansen: kidney injury on IV fluids; lisinopril and metformin held.
	p20: medicationsFor(
		"p20",
		[
			scheduled("Insulin lispro, sliding scale", "Per scale", "SC", ["Before meals and at bedtime", 6], 280, "Metformin on hold"),
			scheduled("Heparin", "5,000 units", "SC", every(8), 220, "VTE prophylaxis"),
		],
		[prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea", 1500, 1)],
	),
	// Ortega: post-op day 1, nothing by mouth; sulfa allergy.
	p17: medicationsFor(
		"p17",
		[
			scheduled("Cefazolin", "2 g", "IV", every(8), 300, "Surgical prophylaxis, 24 h"),
			scheduled("Acetaminophen", "1,000 mg", "IV", every(6), 180, "Pain, with the PCA"),
			scheduled("Pantoprazole", "40 mg", "IV", daily, 600, "Stress ulcer prophylaxis"),
			scheduled("Enoxaparin", "40 mg", "SC", daily, { firstDueIn: 240, ordered: 1200 }, "DVT prophylaxis, from today"),
		],
		[
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea", 420, 1),
			prn("Labetalol", "10 mg", "IV push", "Every 2 h as needed", "SBP over 170"),
		],
	),
	// Norman: DKA on an insulin infusion; glargine due before the drip comes off.
	p18: medicationsFor(
		"p18",
		[
			scheduled("Insulin glargine", "18 units", "SC", daily, { firstDueIn: 20, ordered: 40 }, "Before stopping the insulin drip"),
			scheduled("Levothyroxine", "88 mcg", "PO", daily, 120, "Hypothyroidism"),
			scheduled("Potassium phosphate", "15 mmol", "IV", ["Once", 24], 90, "Phosphate 2.4"),
		],
		[
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea", 1100, 2),
			prn("Dextrose 50%", "25 mL", "IV push", "As needed", "Glucose under 70"),
		],
	),
	// Jensen: post-op day 1 after a hip hemiarthroplasty; codeine allergy, so oxycodone for pain.
	p22: medicationsFor(
		"p22",
		[
			scheduled("Cefazolin", "2 g", "IV", every(8), 360, "Surgical prophylaxis, 24 h"),
			scheduled("Acetaminophen", "1,000 mg", "PO", every(6), 200, "Pain"),
			scheduled("Enoxaparin", "40 mg", "SC", daily, { firstDueIn: 180, ordered: 1400 }, "DVT prophylaxis after hip surgery"),
			scheduled("Amlodipine", "5 mg", "PO", daily, 600, "Hypertension"),
		],
		[
			prn("Oxycodone", "2.5 mg", "PO", "Every 4 h as needed", "Moderate pain", 300, 2),
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea"),
		],
	),
	// Peterson: diverticulitis, day 2 of IV antibiotics; ibuprofen held.
	p25: medicationsFor(
		"p25",
		[
			scheduled("Ceftriaxone", "2 g", "IV", daily, 1260, "Diverticulitis"),
			scheduled("Metronidazole", "500 mg", "IV", every(8), 300, "Diverticulitis"),
			scheduled("Lisinopril", "10 mg", "PO", daily, 600, "Hypertension"),
			scheduled("Atorvastatin", "20 mg", "PO", nightly, 280),
			scheduled("Enoxaparin", "40 mg", "SC", daily, 600, "VTE prophylaxis"),
		],
		[
			prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Pain or fever", 900, 2),
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea"),
		],
	),
	// Lambert: influenza A, oseltamivir at her kidney function's dose; ceftriaxone until the sputum culture is back.
	p26: medicationsFor(
		"p26",
		[
			scheduled("Oseltamivir", "30 mg", "PO", every(12), 420, "Influenza A · renal dose"),
			scheduled("Ceftriaxone", "1 g", "IV", daily, 1000, "Pneumonia, until the sputum culture is back"),
			scheduled("Levothyroxine", "50 mcg", "PO", daily, 600, "Hypothyroidism"),
			scheduled("Heparin", "5,000 units", "SC", every(8), 200, "VTE prophylaxis"),
		],
		[
			prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Fever or pain", 780, 2),
			prn("Benzonatate", "100 mg", "PO", "Every 8 h as needed", "Cough", 500, 1),
		],
	),
	// Jacobs: rehab after a knee replacement; morphine intolerance, so oxycodone before therapy.
	p27: medicationsFor(
		"p27",
		[
			scheduled("Acetaminophen", "1,000 mg", "PO", every(8), 200, "Pain"),
			scheduled("Aspirin", "81 mg", "PO", every(12), 300, "VTE prophylaxis, 4 weeks after knee replacement"),
			scheduled("Losartan", "50 mg", "PO", daily, 600, "Hypertension"),
			scheduled("Docusate", "100 mg", "PO", every(12), 300, "With oxycodone"),
		],
		[
			prn("Oxycodone", "5 mg", "PO", "Every 4 h as needed", "Moderate pain, before therapy", 600, 2),
			prn("Ondansetron", "4 mg", "PO", "Every 6 h as needed", "Nausea"),
		],
	),
	// Hughes: upper GI bleed under observation; NSAIDs and amlodipine held, nothing by mouth for the endoscopy.
	p28: medicationsFor(
		"p28",
		[scheduled("Pantoprazole", "40 mg", "IV", every(12), 220, "Upper GI bleed")],
		[
			prn("Acetaminophen", "1,000 mg", "IV", "Every 6 h as needed", "Back pain · no NSAIDs", 500, 1),
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea", 700, 1),
		],
	),
	// Ramirez: asthma in the ED, after three back-to-back nebulizers and prednisone.
	p29: medicationsFor(
		"p29",
		[
			scheduled("Prednisone", "50 mg", "PO", daily, 160, "Asthma exacerbation, 5-day burst"),
			scheduled("Albuterol", "2.5 mg", "Nebulized", every(4), { firstDueIn: 110, ordered: 100 }, "Asthma, after the three nebulizers"),
		],
		[prn("Ipratropium-albuterol", "3 mL", "Nebulized", "Every 20 min as needed, up to 3", "Wheeze or shortness of breath", 130, 3)],
	),

	// The directory's other patients (`sample-patient-records.ts`). A past stay's medications are the MAR as the stay
	// ended: each with its last dose, none due, nothing running. Michael Price's old stay has none (an empty state).
	// Brooks: home on cefpodoxime; metformin and amlodipine held.
	h1: pastMedicationsFor("h1", 29.5, [
		lastGiven("Cefpodoxime", "200 mg", "PO", "Every 12 h", 30, "Pyelonephritis, to day 10"),
		lastGiven("Insulin glargine", "18 units", "SC", "Nightly", 42),
		lastGiven("Insulin lispro", "Sliding scale", "SC", "With meals", 31, "Type 2 diabetes"),
		lastGiven("Atorvastatin", "40 mg", "PO", "Nightly", 42),
		lastGiven("Heparin", "5,000 units", "SC", "Every 8 h", 34, "VTE prophylaxis"),
	], [lastPrn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Pain or fever", 60)]),
	// Foster: cholangitis on piperacillin-tazobactam until he left; apixaban held for ERCP.
	h2: pastMedicationsFor("h2", 20.5, [
		lastGiven("Piperacillin-tazobactam", "3.375 g", "IV", "Every 8 h", 21, "Cholangitis, E. coli bacteremia"),
		lastGiven("Metoprolol succinate", "50 mg", "PO", "Every 24 h", 27, "Atrial fibrillation"),
		lastGiven("Insulin lispro", "Sliding scale", "SC", "With meals", 23, "Type 2 diabetes"),
	], [
		lastPrn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Pain or fever", 26),
		lastPrn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea", 40),
	]),
	// Simmons: dextrose in the ED overnight, glipizide stopped.
	h3: pastMedicationsFor("h3", 72.5, [
		lastGiven("Dextrose 10%", "75 mL/h", "IV", "Continuous, stopped at 06:00", 78, "Hypoglycemia from glipizide"),
		lastGiven("Metformin", "500 mg", "PO", "Every 12 h", 73, "Type 2 diabetes, lower dose"),
	], [lastPrn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea", 90)]),
	// Powell: on heparin, aspirin and a statin until the transfer; clopidogrel held for surgery.
	h4: pastMedicationsFor("h4", 121, [
		lastGiven("Aspirin", "81 mg", "PO", "Every 24 h", 125, "NSTEMI"),
		lastGiven("Atorvastatin", "80 mg", "PO", "Nightly", 135, "NSTEMI"),
		lastGiven("Carvedilol", "12.5 mg", "PO", "Every 12 h", 123),
		lastGiven("Sevelamer", "800 mg", "PO", "With meals", 124, "End-stage kidney disease"),
		lastGiven("Insulin glargine", "22 units", "SC", "Nightly", 135),
	], [lastPrn("Nitroglycerin", "0.4 mg", "SL", "Every 5 min as needed, up to 3", "Chest pain", 180)]),
	// Long: her home medications in the swing bed. Morphine confuses her: acetaminophen only.
	h5: pastMedicationsFor("h5", 289, [
		lastGiven("Furosemide", "20 mg", "PO", "Every 24 h", 292, "Heart failure"),
		lastGiven("Levothyroxine", "75 mcg", "PO", "Every 24 h", 292, "Hypothyroidism"),
		lastGiven("Vitamin D3", "1,000 units", "PO", "Every 24 h", 292),
		lastGiven("Enoxaparin", "30 mg", "SC", "Every 24 h", 295, "VTE prophylaxis"),
	], [lastPrn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Pain", 300)]),
	// Bailey: thiamine and the phenobarbital taper's last dose; naltrexone started.
	h6: pastMedicationsFor("h6", 505, [
		lastGiven("Naltrexone", "50 mg", "PO", "Every 24 h", 507, "Alcohol use disorder"),
		lastGiven("Thiamine", "100 mg", "PO", "Every 24 h", 507),
		lastGiven("Folic acid", "1 mg", "PO", "Every 24 h", 507),
		lastGiven("Lisinopril", "10 mg", "PO", "Every 24 h", 507, "Hypertension"),
	], [lastPrn("Phenobarbital", "32.4 mg", "PO", "Every 8 h as needed", "CIWA over 10", 560)]),
	// Gray: antibiotics finished; her home medications restarted. Penicillin allergy.
	h7: pastMedicationsFor("h7", 96.5, [
		lastGiven("Apixaban", "2.5 mg", "PO", "Every 12 h", 98, "Atrial fibrillation"),
		lastGiven("Diltiazem", "120 mg", "PO", "Every 24 h", 98, "Atrial fibrillation"),
		lastGiven("Levothyroxine", "50 mcg", "PO", "Every 24 h", 98, "Hypothyroidism"),
		lastGiven("Azithromycin", "500 mg", "PO", "Every 24 h", 98, "Pneumonia, day 5 of 5"),
	], [lastPrn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Pain or fever", 140)]),
	// Ward: in Bridgeport's ED, ceftriaxone for the UTI; tamsulosin held while orthostatic. Sulfa allergy.
	r1: medicationsFor(
		"r1",
		[
			scheduled("Ceftriaxone", "1 g", "IV", daily, 720, "Urinary tract infection"),
			scheduled("Vitamin D3", "1,000 units", "PO", daily, 300),
		],
		[
			prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Headache or pain", 420, 2),
			prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea"),
		],
	),
	// Whitaker: IV furosemide twice a day from the Hospital at home nurse; torsemide held while on it.
	hah1: medicationsFor(
		"hah1",
		[
			scheduled("Furosemide", "40 mg", "IV", every(12), 150, "Heart failure, given by the program nurse"),
			scheduled("Potassium chloride", "20 mEq", "PO", every(12), 150, "With furosemide"),
			scheduled("Sacubitril-valsartan", "49/51 mg", "PO", every(12), 150, "Heart failure"),
			scheduled("Carvedilol", "12.5 mg", "PO", every(12), 150, "Heart failure"),
			scheduled("Spironolactone", "25 mg", "PO", daily, 150, "Heart failure"),
			scheduled("Apixaban", "5 mg", "PO", every(12), 150, "Atrial fibrillation"),
		],
		[prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Pain")],
	),
};


/**
 * Dale Reynolds (Scenario 2): the ED's COPD orders, built when the scenario's first beat plays. Bronchodilators every
 * 4 h through the BiPAP circuit, steroids and azithromycin given in the ED; enoxaparin not yet due.
 */
const sampleScenario2Medications = () =>
	medicationsFor(
		"p21",
		[
			scheduled("Ipratropium-albuterol", "3 mL", "Nebulized, in line", every(4), 35, "COPD exacerbation"),
			scheduled("Methylprednisolone", "40 mg", "IV", daily, 25, "COPD exacerbation, day 1 of 5"),
			scheduled("Azithromycin", "500 mg", "IV", daily, 15, "COPD exacerbation, purulent sputum"),
			scheduled("Enoxaparin", "40 mg", "SC", daily, { firstDueIn: 120, ordered: 15 }, "VTE prophylaxis"),
		],
		[prn("Albuterol", "2.5 mg", "Nebulized, in line", "Every 1 h as needed", "Wheeze or shortness of breath")],
	);

/**
 * Rosa Medina (Scenario 3): her medications at the sepsis screen, built when the scenario's first beat plays. What the
 * ED gave before it, acetaminophen 1 g by mouth and ondansetron 4 mg IV 40 min ago, and the antibiotic ordered with the
 * screen, not yet given (after blood cultures): piperacillin-tazobactam 4.5 g first, a full dose, then 2.25 g every 6 h
 * for her CrCl of about 27 mL/min (renal dosing, eGFR 22). No infusions yet; fluids, norepinephrine and insulin come with
 * the scenario's later beats. Her home insulin and amlodipine aren't ordered in the ED (amlodipine is held).
 */
/**
 * Rosa Medina's medications (Scenario 3). At the screen: the antibiotic's first dose due in 10 min, after the cultures.
 * At 12 h (`resolved`): the first dose given, the renal maintenance dose next, so Up next doesn't still list the first.
 * The norepinephrine and insulin infusions are the record's `infusions`.
 */
const sampleScenario3Medications = (stage: "alert" | "resolved" = "alert") => {
	const given = (drug: string, dose: string, route: string, indication: string, minutes: number): ScheduledMedication => ({
		drug,
		dose,
		route,
		frequency: "Once",
		indication,
		lastGivenAt: minutesAgo(minutes),
		source: "MAR",
		updatedAt: minutesAgo(minutes),
	});
	if (stage === "resolved") {
		const medications = medicationsFor(
			"p23",
			[scheduled("Piperacillin-tazobactam", "2.25 g", "IV", every(6), { firstDueIn: 50, ordered: 30 }, "Renal dose for CrCl about 27 mL/min")],
			[
				prn("Acetaminophen", "650 mg", "PO", "Every 6 h as needed", "Fever or pain, at most 3 g a day", 20, 1),
				prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea or vomiting", 40, 1),
			],
		);
		return {
			...medications,
			updatedAt: minutesAgo(1),
			scheduled: [
				...medications.scheduled,
				given("Piperacillin-tazobactam", "4.5 g", "IV", "Pyelonephritis with septic shock, first dose, after blood cultures", 28),
				given("Acetaminophen", "1,000 mg", "PO", "Fever 39.0 °C at triage", 40),
			],
		};
	}
	const medications = medicationsFor(
		"p23",
		[
			scheduled("Piperacillin-tazobactam", "4.5 g", "IV", ["Once", 24], { firstDueIn: 10, ordered: 0 }, "Pyelonephritis with septic shock, first dose, after blood cultures"),
			scheduled(
				"Piperacillin-tazobactam",
				"2.25 g",
				"IV",
				every(6),
				{ firstDueIn: 6 * 60 + 10, ordered: 0 },
				"Renal dose for CrCl about 27 mL/min",
			),
		],
		[prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea or vomiting", 40, 1)],
	);
	return {
		...medications,
		updatedAt: minutesAgo(1),
		scheduled: [...medications.scheduled, given("Acetaminophen", "1,000 mg", "PO", "Fever 39.0 °C at triage", 40)],
	};
};

/**
 * Tyler Kessler (Scenario 4): Bridgeport's medications for his DKA, built when the beat plays. The DKA protocol's
 * insulin infusion and fluids are written out here (`continuous`), with their order; the record's `infusions` say the
 * same on the Overview.
 * - `alert`: the protocol as it starts, insulin 7 units/h (0.1 units/kg/h) and the second liter of saline. In the
 *   prototype the drip starts seconds after the alert, once the hub accepts the pathway, so these stand for the night.
 * - `dextrose` (05:00): insulin 3.5 units/h with D5 0.45% saline and KCl at 150 mL/h; KCl 20 mEq/h IV ran from 03:00.
 * - `closed` (13:00): glargine 22 units and lispro 6 units given at 12:12, the drip stopped after its 1 h overlap.
 */
const sampleScenario4Medications = (stage: "alert" | "dextrose" | "closed" = "alert") => {
	const insulinOrder = {
		drug: "Insulin, regular",
		concentration: "100 units in 100 mL NS",
		orderedRate: "0.1 units/kg/h to start (7 units/h), then by the hourly glucose",
		titration: "DKA protocol: glucose to fall 50–75 mg/dL an hour; hold while potassium is under 3.3",
		source: "Pump",
	};
	const fluidsOrder = { titration: "DKA protocol: D5 0.45% saline at 150 mL/h once glucose is under 250", source: "Pump" };
	const ondansetron = prn("Ondansetron", "4 mg", "IV", "Every 6 h as needed", "Nausea or vomiting", 30, 1);
	const dextrose50 = prn("Dextrose 50%", "25 mL", "IV push", "As needed", "Glucose under 70");
	const potassium = (lastGiven?: number) =>
		prn("Potassium chloride", "20 mEq/h", "IV", "Per DKA protocol", "Potassium under 3.3, with insulin held", lastGiven, 1);

	if (stage === "closed") {
		const medications = medicationsFor(
			"p24",
			[
				scheduled("Insulin glargine", "22 units", "SC", daily, 4, "Basal insulin, his home dose; given 1 h before the drip stopped"),
				scheduled("Insulin lispro", "6 units", "SC", ["With meals", 5], 4, "Meal dose, with lunch"),
			],
			[
				prn("Insulin lispro", "Per correction scale", "SC", "Before meals and at bedtime", "Fingerstick glucose over 150"),
				potassium(30),
				dextrose50,
				ondansetron,
			],
		);
		return { ...medications, updatedAt: minutesAgo(1) };
	}

	const medications = medicationsFor("p24", [], [potassium(stage === "dextrose" ? 6 : undefined), dextrose50, ondansetron]);
	const continuous: ContinuousMedication[] =
		stage === "dextrose"
			? [
					{ ...insulinOrder, pumpRate: "3.5 units/h", change: { direction: "down", from: "8", at: minutesAgo(1) }, updatedAt: minutesAgo(0) },
					{ drug: "D5 0.45% saline + KCl 20 mEq/L", orderedRate: "150 mL/h", ...fluidsOrder, pumpRate: "150 mL/h", updatedAt: minutesAgo(1) },
				]
			: [
					{ ...insulinOrder, pumpRate: "7 units/h", updatedAt: minutesAgo(0) },
					{
						drug: "Normal saline",
						orderedRate: "1,000 mL/h for the second liter, then 0.45% saline + KCl 20 mEq/L at 250 mL/h",
						...fluidsOrder,
						pumpRate: "1,000 mL/h",
						updatedAt: minutesAgo(5),
					},
				];
	return { ...medications, updatedAt: minutesAgo(1), continuous };
};

/**
 * Walter Pierce (Regional West, Scenario 5): his COPD exacerbation's medications on the ventilator, day 2. At `desat`
 * (03:10) his nurse has just given an extra in-line albuterol; at `stabilized` (about 04:30) the hub's plan is in:
 * albuterol and ipratropium every 2 h for 6 h, then every 4 h, an extra methylprednisolone 40 mg IV, and deeper
 * sedation (the record's infusions, passed in).
 */
function pierceMedications(stage: "base" | "desat" | "stabilized" = "base", record?: PatientRecord): PatientMedications {
	const plan = stage === "stabilized";
	const medications = medicationsFor(
		"p30",
		[
			plan
				? scheduled("Ipratropium-albuterol", "0.5 mg / 2.5 mg", "In line, nebulized", ["Every 2 h for 6 h, then every 4 h", 2], 5, "Bronchospasm · the hub's plan")
				: scheduled("Ipratropium-albuterol", "0.5 mg / 2.5 mg", "In line, nebulized", every(4), 180, "COPD exacerbation"),
			scheduled("Budesonide", "0.5 mg", "In line, nebulized", every(12), 420, "COPD exacerbation"),
			scheduled("Methylprednisolone", "40 mg", "IV", plan ? every(12) : daily, plan ? 5 : 900, plan ? "COPD exacerbation · extra dose at 03:25" : "COPD exacerbation"),
			scheduled("Azithromycin", "500 mg", "IV", daily, 600, "COPD exacerbation · penicillin allergy"),
			scheduled("Heparin", "5,000 units", "SC", every(8), 300, "VTE prophylaxis"),
			scheduled("Pantoprazole", "40 mg", "IV", daily, 600, "Stress ulcer prophylaxis"),
			scheduled("Chlorhexidine 0.12% oral rinse", "15 mL", "Oral", every(12), 320, "Ventilator bundle"),
			scheduled("Insulin lispro", "Per correction scale", "SC", every(6), 120, "Steroid hyperglycemia"),
		],
		[
			prn("Albuterol", "2.5 mg", "In line, nebulized", "Every 1 h as needed", "Wheezing or high airway pressure", stage === "base" ? 420 : stage === "desat" ? 2 : 9, stage === "base" ? 1 : 2),
			prn("Acetaminophen", "650 mg", "Feeding tube", "Every 6 h as needed", "Fever or pain", 700, 1),
		],
	);
	return stage === "base" ? medications : { ...medications, updatedAt: minutesAgo(1), continuous: continuousFrom(record?.infusions) };
}

/**
 * Linda Shaw (Scenario 5): Sidney ED's stroke code. At the alert, labetalol as needed to bring BP under 185/110 before
 * thrombolysis, and nothing by mouth. Once `lysed` (and `transferred`): labetalol given at 03:24 and tenecteplase 18 mg
 * at 03:31, then BP under 180/105 for 24 h with labetalol (given again at 03:49 for 184/100), or nicardipine if it isn't
 * enough; no antithrombotics.
 */
function sampleScenario5LindaMedications(stage: "alert" | "lysed" | "transferred" = "alert"): PatientMedications {
	const lysed = stage !== "alert";
	const back = stage === "transferred" ? 4 : 0;
	return {
		...medicationsFor(
			"p31",
			lysed
				? [
						{
							drug: "Tenecteplase",
							dose: "18 mg (0.25 mg/kg)",
							route: "IV push over 5 seconds",
							frequency: "Once",
							indication: "Acute ischemic stroke · door-to-needle 39 min",
							lastGivenAt: minutesAgo(back + 5),
							source: "MAR",
							updatedAt: minutesAgo(back + 5),
						},
					]
				: [],
			[
				prn(
					"Labetalol",
					"10 mg",
					"IV",
					"Every 10 min as needed",
					lysed ? "SBP over 180 or DBP over 105, after thrombolysis" : "SBP over 185 or DBP over 110, before thrombolysis",
					lysed ? back + 3 : undefined,
					2,
				),
				prn("Nicardipine", "5 mg/h IV, up to 15", "IV infusion", "If labetalol isn't enough", "BP over the limit after two doses"),
				prn("Acetaminophen", "650 mg", "Rectal", "Every 6 h as needed", "Fever or headache · nothing by mouth"),
			],
		),
		updatedAt: minutesAgo(1),
	};
}

/** Walter Pierce's medications at a stage of Scenario 5, with the infusions from his record then. */
const sampleScenario5WalterMedications = (stage: "base" | "desat" | "stabilized", record?: PatientRecord) => pierceMedications(stage, record);

export {
	sampleMedicationsByPatient,
	sampleScenario2Medications,
	sampleScenario3Medications,
	sampleScenario4Medications,
	sampleScenario5LindaMedications,
	sampleScenario5WalterMedications,
};
