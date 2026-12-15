import type { PatientPlanOfCare, PatientPlanOfCareEvaluation, PatientPlanOfCareItem, PatientPlanOfCareStatus } from "../activity";

// Synthetic data (PRD Patient details PDP-150): every patient's plan of care, as the hospital's record system holds it
// (Nov 11, 2026, user's call: every admitted patient has one, ICU or not). A row per problem: its goal, what the bedside
// team does toward it and how it's going, in step with each patient's diagnosis and problems
// (`sample-patient-records.ts`), live values and alerts (`sample-monitoring.ts`): Miller's MAP and Clark's pressure
// aren't at goal, Anderson's, Erickson's and Hughes's alerts show in their fall risk or pain goals. Each hospital's record
// system as in `sample-data/sample-ehr.ts`. The scenario patients' plans start on arrival, with their main problem not
// progressing; their records' later stages turn it (`planOfCareWith`).

type PlanSpec = {
	/** The record system: Sidney and Chadron Meditech, Alliance Cerner, Bridgeport TruBridge, Regional West Epic. */
	source: string;
	/** Hours since the plan was last reviewed (morning rounds, or the admitting nurse for a new patient). */
	reviewedHoursAgo: number;
	items: PatientPlanOfCareItem[];
};

/** "Acute kidney injury, prerenal" → `acute-kidney-injury-prerenal`: a problem's id unless it's given one. */
const slug = (text: string) =>
	text
		.toLowerCase()
		.normalize("NFKD")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");

/**
 * A problem of the plan. `id` is the problem's name as a slug unless given: a problem a scenario's pathway treats gets a
 * short one (`heart-failure`), which its alert names as `problemId`.
 */
const item = (
	problem: string,
	goal: string,
	interventions: string,
	status: PatientPlanOfCareStatus = "progressing",
	id = slug(problem),
): PatientPlanOfCareItem => ({ id, problem, goal, interventions, status });

/** An ISO time `minutes` before the module loads: when a goal's reading was taken, an investigation collected. */
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
/** An ISO time `minutes` after the module loads: when an action is due. */
const inMinutes = (minutes: number) => new Date(Date.now() + minutes * 60_000).toISOString();

const sidney = "Meditech";
const chadron = "Meditech";
const alliance = "Cerner";
const bridgeport = "TruBridge";
const regionalWest = "Epic";

const glucose = (interventions = "Insulin before meals and at bedtime · glucose checks before meals") =>
	item("Type 2 diabetes", "Glucose 140–180 mg/dL", interventions);
// `fall-risk`: what a bed sensor alert's fall prevention pathway treats.
const noFalls = (interventions: string, status?: PatientPlanOfCareStatus) => item("Fall risk", "No falls", interventions, status, "fall-risk");
const droplet = (virus: string, antiviral = "oseltamivir 75 mg twice a day") =>
	item(virus, "No spread on the unit", `Droplet isolation · ${antiviral}`);

const plans: Record<string, PlanSpec> = {
	p1: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item(
				"Septic shock from community-acquired pneumonia",
				"MAP 65 mmHg or more, lactate clearing",
				"Norepinephrine and vasopressin titration · ceftriaxone and azithromycin",
				"not-progressing",
			),
			item(
				"ARDS, moderate",
				"SpO₂ 88–95%, plateau pressure under 30",
				"Lung-protective ventilation, 6 mL/kg · prone if P/F under 150",
				"not-progressing",
			),
			item(
				"Acute kidney injury, stage 2",
				"Urine output 0.5 mL/kg/h or more",
				"Strict intake and output · renal dosing · no nephrotoxins",
			),
			item(
				"Sedated on the ventilator",
				"RASS −1 to 0, daily awakening trial",
				"Head of bed 30° · oral care every 4 h · awakening trial at 6 AM",
			),
			glucose("Insulin infusion protocol · glucose every hour"),
		],
	},
	p2: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item(
				"Severe ARDS from influenza A pneumonia",
				"SpO₂ 88–95%",
				"Lung-protective ventilation · prone 16 h a day",
				"not-progressing",
			),
			droplet("Influenza A"),
			item("Skin while prone", "No pressure injury", "Turn every 2 h · face and pressure-point checks"),
		],
	},
	p3: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item("Septic shock from E. coli bacteremia", "MAP 65 mmHg or more off norepinephrine", "Ceftriaxone, day 5 · norepinephrine wean"),
			item(
				"Acute kidney injury on chronic kidney disease",
				"Creatinine back toward her baseline of 1.3",
				"Strict intake and output · daily weights · renal dosing",
			),
			item("Atrial fibrillation", "HR under 110", "Telemetry · rate control · anticoagulation per pharmacy"),
		],
	},
	p4: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item(
				"Cardiogenic shock after NSTEMI",
				"MAP 65 mmHg or more, cardiac index 2.2 or more",
				"Dobutamine and norepinephrine · lactate every 4 h",
			),
			item("Heart failure, EF 25%", "Net 1 L negative a day", "Furosemide infusion · daily weights · strict intake and output"),
			item("Goals of care", "Care in line with his DNR, family updated daily", "Palliative care consult · family meeting today"),
			glucose(),
		],
	},
	p5: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item(
				"Status asthmaticus",
				"Peak flow 60% of her best, no accessory muscle use",
				"Continuous albuterol · methylprednisolone · magnesium given",
			),
			item("Oxygenation", "SpO₂ 92–96%", "Oxygen to target · blood gas if she tires"),
			item("Anxiety disorder", "Calm and able to rest", "Coaching, low-stimulation room · hydroxyzine as needed"),
		],
	},
	p6: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			noFalls("Bed alarm on · low bed · hourly rounding", "not-progressing"),
			item(
				"Postoperative delirium",
				"CAM-ICU negative, oriented",
				"Reorientation · sleep protocol · no benzodiazepines",
				"not-progressing",
			),
			item("Hyponatremia", "Sodium 130 or more, up no more than 8 in 24 h", "Fluid restriction 1.2 L · sodium every 6 h"),
			item(
				"Left hip fracture, after hemiarthroplasty",
				"Pain 3/10 or less, out of bed to the chair",
				"Scheduled acetaminophen · physical therapy twice a day · hip precautions",
			),
			item("Parkinson's disease", "Carbidopa-levodopa on time", "Each dose within 30 min of its time", "met"),
		],
	},
	p7: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item(
				"Perforated diverticulitis, after Hartmann's procedure",
				"Stoma pink and working, pain 3/10 or less",
				"Stoma checks every 4 h · epidural · diet as tolerated",
			),
			item("Intra-abdominal infection", "No fever for 48 h, WBC falling", "Piperacillin-tazobactam · drain output every shift"),
			item("MRSA wound colonization", "No spread on the unit", "Contact isolation · wound care daily"),
		],
	},
	p8: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item(
				"Upper GI bleed, after endoscopic clipping",
				"Hemoglobin 7 or more, no rebleeding",
				"Pantoprazole infusion · hemoglobin every 6 h · two large IVs",
			),
			item("Alcohol withdrawal risk", "CIWA score under 10", "CIWA every 2 h · thiamine and folate"),
			item("Nutrition", "Clear liquids 24 h after endoscopy", "Diet advanced by GI", "met"),
		],
	},
	p9: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item("Aspiration pneumonia with sepsis", "No fever, SpO₂ 88–92%", "Ampicillin-sulbactam · oxygen to target"),
			item("Dysphagia after stroke", "No further aspiration", "Nothing by mouth until a swallow study · head of bed 30°"),
			item("COPD", "SpO₂ 88–92%, CO₂ not rising", "Scheduled bronchodilators · blood gas if drowsy"),
			item("Atrial fibrillation", "HR under 110", "Telemetry · rate control"),
		],
	},
	p10: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item(
				"Necrotizing soft tissue infection, after debridement",
				"Clean wound bed at the second look",
				"Vancomycin, piperacillin-tazobactam and clindamycin · back to the OR tomorrow",
			),
			item(
				"End-stage kidney disease, on hemodialysis",
				"Potassium under 5.5, fluid even",
				"Dialysis today · renal dosing",
			),
			glucose("Insulin sliding scale · glucose every 6 h"),
			item("Peripheral artery disease", "Both feet warm, pulses unchanged", "Pulse checks every 4 h"),
		],
	},
	p11: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item(
				"Hypertensive emergency with PRES",
				"SBP 140–160 mmHg",
				"Nicardipine titration · arterial line · labetalol by mouth to take over",
				"not-progressing",
			),
			item("Seizures from PRES", "No seizures", "Levetiracetam · neuro checks every hour · seizure precautions"),
			droplet("Influenza B"),
			glucose(),
		],
	},
	p12: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item(
				"Right MCA stroke, after thrombectomy",
				"Neuro exam stable, SBP under 140",
				"Neuro checks every hour · nicardipine as needed",
			),
			item("Dysphagia", "No aspiration", "Nothing by mouth except medications · speech therapy"),
			noFalls("Bed alarm on · assist of 2 · hourly rounding"),
			item("Atrial fibrillation", "Anticoagulation started safely", "Telemetry · anticoagulation after the 48 h CT"),
		],
	},
	p13: {
		source: sidney,
		reviewedHoursAgo: 7,
		items: [
			item(
				"Cardiogenic shock on VA-ECMO",
				"MAP 65–80 mmHg, lactate under 2",
				"ECMO flow 4 L/min · cannula and leg checks every hour",
			),
			item("Anticoagulation on ECMO", "Anti-Xa 0.3–0.5, no bleeding", "Heparin per the ECMO protocol"),
			item("Acute kidney injury, stage 1", "Urine output 0.5 mL/kg/h or more", "Strict intake and output · renal dosing"),
		],
	},
	// Bennett, rate controlled on diltiazem (HR 148 → 88, MAP 77; `sample-vitals.ts`), apixaban started, TSH collected 4 h
	// ago and the echo scheduled (`sample-orders.ts`). The Care Plan tab as Intercept-Live draws it (Care Plan
	// `440:22439`): her goals one by one, Intercept suggesting the heart rate goal is met, interventions and investigations.
	p14: {
		source: sidney,
		reviewedHoursAgo: 4,
		items: [
			{
				...item(
					"New atrial fibrillation with rapid ventricular response",
					"Resting heart rate under 110 bpm",
					"Diltiazem infusion · telemetry · TSH and echo",
				),
				goals: [
					{
						id: "heart-rate",
						goal: "Resting heart rate under 110 bpm",
						status: "progressing",
						latest: { label: "Latest HR", value: "88 bpm", at: ago(2) },
						suggestion: {
							status: "met",
							text: "Resting heart rate has stayed under the 110 bpm target for the last 2 hours, most recently 96, 91 and 88 bpm. Consider marking this goal as met.",
						},
					},
					{ id: "map", goal: "MAP 65 mmHg or more", status: "met", latest: { label: "Latest MAP", value: "77 mmHg", at: ago(2) } },
					{
						id: "rhythm",
						goal: "Rate or rhythm control decided",
						status: "not-assessed",
						note: "Echo back: EF about 50%, left atrium mildly enlarged. Not decided yet",
					},
				],
				interventionList: [
					{ name: "Diltiazem infusion", kind: "Treatment", detail: "10 mg/h", supports: "the heart rate goal", status: "active" },
					{
						name: "Continuous telemetry",
						kind: "Monitoring",
						detail: "Alarm over 130",
						supports: "the heart rate and MAP goals",
						status: "active",
					},
				],
				investigations: [
					{ name: "TSH", kind: "Lab", status: "Collected", at: ago(240) },
					// The chart's report: read 2 h ago (sample-chart.ts).
					{ name: "Transthoracic echo", kind: "Imaging", status: "Resulted", at: ago(120), result: "EF about 50%, left atrium mildly enlarged" },
				],
				// The echo is back, so the rhythm decision is next; the heart rate reassessment follows the diltiazem rate.
				actions: [
					{
						id: "rhythm-decision",
						title: "Decide rate or rhythm control with cardiology",
						status: "pending",
						dueAt: inMinutes(45),
						team: "hospital",
						assignee: "Ellen Parker, MD",
						source: "Rounds",
					},
					{ id: "diltiazem-reassess", title: "Reassess heart rate on diltiazem 10 mg/h", status: "pending", dueAt: inMinutes(110), team: "intercept" },
					{ id: "tsh-review", title: "Review the TSH result", status: "pending", team: "intercept" },
				],
			},
			{
				...item("Stroke prevention", "Anticoagulation decided and charted", "CHA₂DS₂-VASc 2 · apixaban"),
				goals: [
					{ id: "anticoagulation", goal: "Anticoagulation decided and charted", status: "met", note: "Apixaban, CHA₂DS₂-VASc 2" },
					{ id: "bleeding", goal: "No bleeding", status: "progressing", latest: { label: "Latest hemoglobin", value: "13.1 g/dL", at: ago(240) } },
				],
				interventionList: [{ name: "Apixaban", kind: "Treatment", detail: "5 mg by mouth twice a day", supports: "the anticoagulation goal", status: "active" }],
				// Before the first dose: her labs from admission (sample-patient-records.ts, sample-chart.ts).
				investigations: [
					{ name: "Complete blood count", kind: "Lab", status: "Resulted", at: ago(240), result: "Hemoglobin 13.1 g/dL · platelets 245" },
					{ name: "Creatinine", kind: "Lab", status: "Resulted", at: ago(240), result: "0.8 mg/dL, no apixaban dose reduction" },
				],
				actions: [
					{
						id: "hemoglobin-recheck",
						title: "Recheck hemoglobin",
						status: "pending",
						dueAt: inMinutes(14 * 60),
						team: "hospital",
						source: "Atrial fibrillation anticoagulation pathway",
					},
				],
				// Sidney's own protocol, started with her apixaban order (Ellen Parker, sample-orders.ts).
				pathways: [
					{
						title: "Atrial fibrillation anticoagulation pathway",
						status: "active",
						at: ago(280),
						by: "Ellen Parker",
						orders: [
							{ name: "Apixaban", dose: "5 mg by mouth twice a day" },
							{ name: "Complete blood count", dose: "Before the first dose" },
							{ name: "Creatinine", dose: "Before the first dose" },
						],
					},
				],
			},
			{
				...item("Code status", "Charted after talking with her", "Discuss on rounds today"),
				// Rounds ran long: the talk is past its time.
				actions: [
					{
						id: "code-status-talk",
						title: "Talk with her about code status",
						status: "pending",
						dueAt: ago(20),
						team: "hospital",
						assignee: "Ellen Parker, MD",
						source: "Rounds",
					},
				],
			},
			item("Obstructive sleep apnea", "SpO₂ 92% or more asleep", "Home CPAP at night"),
		],
	},
	p15: {
		source: chadron,
		reviewedHoursAgo: 9,
		items: [
			item(
				"Acute on chronic heart failure",
				"Net 1–1.5 L negative a day, SpO₂ 92% or more",
				"Furosemide 40 mg IV twice a day · daily weights · strict intake and output",
				undefined,
				"heart-failure",
			),
			item("Chronic kidney disease, stage 3", "Creatinine near her baseline", "Renal dosing · BMP daily"),
			noFalls("Bed alarm on · non-slip socks · toileting every 2 h"),
			glucose(),
		],
	},
	p16: {
		source: chadron,
		reviewedHoursAgo: 9,
		items: [
			item(
				"Community-acquired pneumonia, right lower lobe",
				"No fever, SpO₂ 92% or more on room air",
				"Ceftriaxone and azithromycin, day 3 · incentive spirometer",
			),
			noFalls("Bed alarm on · low bed · hourly rounding", "not-progressing"),
			item("Benign prostatic hyperplasia", "Voiding without retention", "Bladder scan after voiding · tamsulosin"),
		],
	},
	p19: {
		source: chadron,
		reviewedHoursAgo: 9,
		items: [
			item(
				"Cellulitis, left lower leg",
				"Redness inside the marked line, no fever",
				"Cefazolin · leg raised · line redrawn each shift",
			),
			glucose(),
			item("Skin", "No new breakdown on the legs", "Skin check every shift"),
		],
	},
	p20: {
		source: chadron,
		reviewedHoursAgo: 9,
		items: [
			item(
				"Acute kidney injury, prerenal",
				"Creatinine back to his baseline of 1.0",
				"IV fluids · strict intake and output · lisinopril and metformin held",
			),
			item("Gastroenteritis", "Eating, no vomiting for 24 h", "Ondansetron as needed · diet as tolerated", "met"),
			item("Hypertension", "BP under 160/100 off lisinopril", "BP every 4 h"),
		],
	},
	p17: {
		source: alliance,
		reviewedHoursAgo: 8,
		items: [
			item(
				"Adhesive small bowel obstruction",
				"Passing gas, NG output under 500 mL a day",
				"NG tube to suction · nothing by mouth · surgery reviews each morning",
				"not-progressing",
			),
			item("Fluids and electrolytes", "Potassium 4 or more, magnesium 2 or more", "IV fluids · electrolyte replacement"),
			item("Pain", "Pain 4/10 or less", "Hydromorphone as needed · reassessed 1 h after each dose"),
		],
	},
	p18: {
		source: alliance,
		reviewedHoursAgo: 8,
		items: [
			item(
				"Diabetic ketoacidosis",
				"Anion gap closed, then insulin under the skin",
				"Insulin infusion · glucose every hour · BMP every 2 h",
			),
			item("Type 1 diabetes", "Back on his home insulin, missed doses explained", "Diabetes educator · check he can get insulin"),
			item("Hypothyroidism", "Levothyroxine on time", "Daily dose before breakfast", "met"),
		],
	},
	p22: {
		source: alliance,
		reviewedHoursAgo: 8,
		items: [
			item(
				"Right hip fracture, after hemiarthroplasty",
				"Out of bed to the chair twice a day, pain 4/10 or less",
				"Physical therapy twice a day · hip precautions · scheduled acetaminophen",
			),
			noFalls("Bed alarm on · assist of 1 · hourly rounding"),
			item("Blood clot prevention", "No DVT", "Enoxaparin · compression devices in bed"),
			item("Osteoporosis", "Bone health plan before discharge", "Vitamin D · DEXA referral"),
		],
	},
	p25: {
		source: bridgeport,
		reviewedHoursAgo: 10,
		items: [
			item(
				"Acute sigmoid diverticulitis",
				"Pain 3/10 or less on clear liquids",
				"Amoxicillin-clavulanate IV · diet as tolerated",
			),
			item("Discharge", "Home on antibiotics by mouth", "Diet teaching · GI follow-up in 6 weeks"),
		],
	},
	p26: {
		source: bridgeport,
		reviewedHoursAgo: 10,
		items: [
			item(
				"Influenza A with viral pneumonia",
				"SpO₂ 92% or more, RR 20 or less",
				"Oxygen by nasal cannula · incentive spirometer",
				"not-progressing",
			),
			droplet("Influenza A"),
			item("Goals of care", "Care in line with her DNR", "Daughter updated each day"),
		],
	},
	p27: {
		source: bridgeport,
		reviewedHoursAgo: 10,
		items: [
			item(
				"Left knee replacement, rehabilitation",
				"Knee bends 90°, walks 150 ft with a walker",
				"Physical and occupational therapy twice a day · ice and elevation",
			),
			noFalls("Walker within reach · assist of 1 to the bathroom"),
			item("Blood clot prevention", "No DVT", "Aspirin twice a day · compression devices in bed"),
		],
	},
	p28: {
		source: bridgeport,
		reviewedHoursAgo: 10,
		items: [
			item(
				"Upper GI bleed, suspected NSAID ulcer",
				"Hemoglobin stable, no black stools",
				"Pantoprazole IV twice a day · hemoglobin every 8 h · no NSAIDs",
			),
			item(
				"Chronic low back pain",
				"Pain 4/10 or less without NSAIDs",
				"Scheduled acetaminophen · lidocaine patch · reassessed 1 h after each dose",
				"not-progressing",
			),
			noFalls("Bed alarm on · call light within reach"),
		],
	},
	p29: {
		source: bridgeport,
		reviewedHoursAgo: 2,
		items: [
			item(
				"Asthma exacerbation",
				"Peak flow 70% of her best, SpO₂ 94% or more on room air",
				"Nebulizers every 4 h · prednisone 50 mg",
			),
			item("Discharge", "Home with an asthma action plan", "Inhaler teaching · prednisone burst · follow-up in a week"),
		],
	},
	// The scenario patients, started on arrival by the admitting nurse.
	p21: {
		source: alliance,
		reviewedHoursAgo: 0.3,
		items: [
			item(
				"Hypercapnic respiratory failure, COPD exacerbation",
				"SpO₂ 88–92%, pH 7.30 or more on BiPAP",
				"BiPAP · blood gas at 1 and 2 h",
				"not-progressing",
				"respiratory-failure",
			),
			item("COPD exacerbation", "Less work of breathing", "Nebulizers · methylprednisolone · azithromycin"),
			item("Tobacco use", "Nicotine replacement offered", "Nicotine patch"),
		],
	},
	// Walter Pierce (Regional West, Scenario 5): holding on the ventilator until 03:10.
	p30: {
		source: regionalWest,
		reviewedHoursAgo: 7,
		items: [
			item(
				"Acute on chronic hypercapnic respiratory failure, COPD exacerbation",
				"SpO₂ 88–92% and PaCO₂ near his baseline, then a breathing trial",
				"Ventilator, AC/VC · nebulizers in line · methylprednisolone · azithromycin",
				undefined,
				"respiratory-failure",
			),
			item("Obesity with obstructive sleep apnea", "CPAP after extubation", "Head of bed up 30° · respiratory therapy to fit his home CPAP"),
			item("Sedation", "RASS 0 to −1, awake and comfortable", "Light propofol · daily sedation pause"),
		],
	},
	p23: {
		source: sidney,
		reviewedHoursAgo: 0.3,
		items: [
			item(
				"Septic shock from left pyelonephritis",
				"MAP 65 mmHg or more, lactate clearing",
				"Hour-1 bundle: cultures, antibiotics, 30 mL/kg fluids",
				"not-progressing",
				"septic-shock",
			),
			item("Chronic kidney disease, stage 4", "Creatinine back toward her baseline of 2.4", "Renal dosing · strict intake and output"),
			glucose("Insulin per protocol · glucose every hour"),
			item("Communication", "An interpreter at every update", "Spanish interpreter by video"),
		],
	},
	p24: {
		source: bridgeport,
		reviewedHoursAgo: 0.3,
		items: [
			item(
				"Severe diabetic ketoacidosis",
				"Anion gap closed, then insulin under the skin",
				"DKA protocol: fluids, insulin infusion, potassium · glucose every hour",
				"not-progressing",
				"dka",
			),
			item("Acute kidney injury from dehydration", "Creatinine back to his baseline of 0.9", "IV fluids · strict intake and output"),
			item("Type 1 diabetes", "Insulin he can afford, before discharge", "Social work · diabetes educator"),
		],
	},
	// Linda Shaw (Sidney ED, Scenario 5): the stroke code from arrival.
	p31: {
		source: sidney,
		reviewedHoursAgo: 0.2,
		items: [
			item(
				"Acute ischemic stroke, right hemisphere",
				"Reperfusion: thrombolysis inside 4.5 h, thrombectomy for a large-vessel occlusion",
				"Stroke code: CT, NIHSS, BP under 185/110, tenecteplase · neuro checks every 15 min",
				"not-progressing",
				"stroke",
			),
			item("Atrial fibrillation", "Rate under 110; an anticoagulant she can afford, later", "Telemetry · no antithrombotics for 24 h after thrombolysis"),
			item("Swallowing", "No aspiration", "Nothing by mouth until a swallow screen"),
		],
	},

	// The directory's other patients (`sample-patient-records.ts`). A past stay's plan as it was last reviewed, on the day
	// the patient left. Paula Simmons's ED visit and Michael Price's old stay have none (empty states kept on purpose).
	h1: {
		source: sidney,
		reviewedHoursAgo: 31,
		items: [
			item("Septic shock from pyelonephritis", "Off pressors, afebrile, lactate normal", "Antibiotics to day 10 · cultures followed", "met"),
			item("Acute kidney injury on CKD", "Creatinine back near 1.2", "Metformin held · daily BMP", "met"),
			noFalls("Bed alarm on · assist of 1 to the bathroom", "met"),
			item("Discharge", "Home with her daughter", "Antibiotic and glucose teaching", "met"),
		],
	},
	h2: {
		source: chadron,
		reviewedHoursAgo: 24,
		items: [
			item("Acute cholangitis", "Bile duct drained; afebrile", "Piperacillin-tazobactam · ERCP at Denver Health", "not-progressing"),
			item("Atrial fibrillation", "Rate under 110 off anticoagulation", "Metoprolol · apixaban held for ERCP"),
			item("Goals of care", "Care in line with his DNR", "Wife updated each day"),
		],
	},
	h4: {
		source: sidney,
		reviewedHoursAgo: 126,
		items: [
			item("NSTEMI, three-vessel disease", "Chest pain free; revascularized", "Heparin · aspirin · statin · bypass at the receiving hospital"),
			item("End-stage kidney disease", "Potassium under 5.5, at dry weight", "Hemodialysis Monday, Wednesday, Friday"),
			item("Transfer", "Accepted for bypass surgery", "Records and imaging sent", "met"),
		],
	},
	h5: {
		source: bridgeport,
		reviewedHoursAgo: 292,
		items: [
			item("Deconditioning after pneumonia", "Walk 150 ft with a walker, one flight of stairs", "PT and OT twice a day", "met"),
			noFalls("Bed alarm on · walker within reach", "met"),
			item("Heart failure", "Weight steady", "Daily weights · furosemide", "met"),
			item("Discharge", "Home with her daughter", "Home health PT · shower chair", "met"),
		],
	},
	h6: {
		source: sidney,
		reviewedHoursAgo: 508,
		items: [
			item("Alcohol withdrawal delirium", "CIWA under 8 for 48 h", "Phenobarbital taper · thiamine", "met"),
			item("Electrolytes", "Magnesium and potassium in range", "Daily replacement protocol", "met"),
			item("Alcohol use disorder", "A treatment plan he agrees to", "Social work · naltrexone · residential program", "met"),
		],
	},
	h7: {
		source: chadron,
		reviewedHoursAgo: 98,
		items: [
			item("Community-acquired pneumonia", "SpO₂ 92% or more on room air", "Antibiotics, 5 days · incentive spirometer", "met"),
			item("Delirium", "Back to her baseline", "Sitter at night · day and night routine · family at the bedside", "met"),
			item("Hyponatremia", "Sodium 133 or more", "Fluid restriction 1.5 L", "met"),
			item("Discharge", "Home with remote monitoring", "Pulse oximeter · daily nurse call for 2 weeks", "met"),
		],
	},
	r1: {
		source: bridgeport,
		reviewedHoursAgo: 4,
		items: [
			noFalls("Bed alarm on · assist of 1 · non-slip socks"),
			item("Urinary tract infection", "Afebrile, no burning", "Ceftriaxone, then cephalexin by mouth"),
			item("Disposition", "A safe place to go home to", "PT evaluation this morning · son to visit", "not-progressing"),
		],
	},
	hah1: {
		source: sidney,
		reviewedHoursAgo: 3,
		items: [
			item("Acute on chronic heart failure", "Down to 69 kg, no orthopnea", "IV furosemide twice a day · daily weights"),
			item("Kidney function", "Creatinine under 1.5", "Daily BMP"),
			item("Safety at home", "Escalate early", "Visits twice a day · video visit daily · 24 h nurse line"),
		],
	},
};

/** Who evaluates the plan on rounds: the charge nurse of the unit, by role (the record system names them). */
const ROUNDS = "Charge nurse";
/** Who re-evaluates a problem as a scenario moves on: the bedside nurse, by role. */
const BEDSIDE = "Bedside nurse";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

/**
 * A patient's plan of care, reviewed relative to now (so its age reads the same in every session). Each problem's history
 * holds that review's evaluation, so every problem has at least one.
 */
function samplePlanOfCare(patientId: string): PatientPlanOfCare | undefined {
	const plan = plans[patientId];
	if (!plan) return undefined;
	const reviewedAt = minutesAgo(plan.reviewedHoursAgo * 60);
	return {
		items: plan.items.map((item) => ({ ...item, history: [{ at: reviewedAt, status: item.status, by: ROUNDS }] })),
		source: plan.source,
		reviewedAt,
	};
}

/**
 * The plan of care with some goals' status changed, by row (0 is the main problem), as a scenario's later stage
 * re-evaluates them, reviewed `reviewedMinutesAgo`. The rows it doesn't change keep their last evaluation, the plan's
 * earlier review. A changed row's history keeps the earlier review, adds the evaluations in between (`earlier`, e.g. Not
 * progressing at the alert before Progressing now), then the new one.
 */
function planOfCareWith(
	patientId: string,
	statuses: Record<number, PatientPlanOfCareStatus>,
	reviewedMinutesAgo = 0,
	earlier: Record<number, { status: PatientPlanOfCareStatus; minutesAgo: number }[]> = {},
): PatientPlanOfCare | undefined {
	const plan = samplePlanOfCare(patientId);
	if (!plan) return undefined;
	const reviewedAt = minutesAgo(reviewedMinutesAgo);
	return {
		...plan,
		items: plan.items.map((row, index) => {
			const status = statuses[index];
			if (!status) return { ...row, evaluatedAt: row.evaluatedAt ?? plan.reviewedAt };
			const history: PatientPlanOfCareEvaluation[] = [
				...(row.history ?? []),
				...(earlier[index] ?? []).map((step) => ({ at: minutesAgo(step.minutesAgo), status: step.status, by: BEDSIDE })),
				{ at: reviewedAt, status, by: BEDSIDE },
			];
			return { ...row, status, history };
		}),
		reviewedAt,
	};
}

export { planOfCareWith, samplePlanOfCare };
