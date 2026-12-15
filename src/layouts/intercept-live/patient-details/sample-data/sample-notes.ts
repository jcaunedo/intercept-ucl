import type { PatientRecord } from "../patient-details";
import { samplePatientBaseRecords } from "./sample-patient-records";
import type { PatientNote, PatientNotes } from "../sections/notes-section";
import { sampleEhrFor } from "../../sample-data/sample-ehr";

// Synthetic data (PRD Patient details PDP-150): every Census patient's notes, newest first, written by their own care
// team (`sample-patient-records.ts`). Where a hospital takes Intercept notes back, signed Intercept notes are written to
// their record (Sidney and Alliance); elsewhere they stay signed in Intercept. Sidney took Harbor Point General's place
// here on Nov 6, 2026, when Harbor Point's patients moved to Sidney and it became Bridgeport (user's call).
// `sample-epic.ts` lists the same write-backs.
//
// Sarah Miller (`p1`) is the reference: one note of each status and an AI Scribe draft, in step with her record. She
// came in on aztreonam and azithromycin (penicillin allergy); vancomycin and aztreonam went in 30 min ago with her
// sepsis bundle, after blood cultures ×2.

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const hoursAgo = (hours: number) => minutesAgo(hours * 60);

// Regional West, the hub's own ICU on Epic (Scenario 5), takes its intensivists' notes into its record.
const writesBack: Record<string, boolean> = {
	"Alliance Community": true,
	"Sidney Regional": true,
	"Bridgeport Valley": false,
	"Regional West": true,
};

const sarahNotes: PatientNote[] = [
	{
		id: "p1-n1",
		type: "Tele-ICU progress note",
		author: { name: "Joanna Smith", role: "Intercept intensivist" },
		at: minutesAgo(18),
		origin: "intercept",
		status: "draft",
		sections: [
			{
				heading: "Assessment",
				text: "59-year-old woman, ICU day 3, septic shock from right lower lobe pneumonia with moderate ARDS and AKI stage 2. Worse over the last 6 hours: MAP 58 on norepinephrine 0.22 (from 0.08 this morning), lactate 4.1 from 2.2, SpO₂ 89% on FiO₂ 60% and PEEP 10. Flagged as a sepsis candidate by Sepsis Sniffer.",
			},
			{
				heading: "Plan",
				text: "Vancomycin and aztreonam given 30 min ago, after blood cultures ×2, for MRSA colonization and the preliminary sputum Gram stain. Vasopressin started. Repeat lactate in 2 hours. Discuss with Dr. Mitchell whether to keep azithromycin.",
			},
		],
	},
	{
		id: "p1-n2",
		type: "Huddle note",
		author: { name: "Joanna Smith", role: "Intercept intensivist" },
		at: minutesAgo(46),
		origin: "intercept",
		status: "draft",
		scribe: { sessionAt: minutesAgo(52) },
		sections: [
			{ heading: "Present", text: "Joanna Smith (Intercept intensivist), Kelly Ortiz (bedside RN), James Turner (Intercept APP)." },
			{
				heading: "Discussed",
				text: "Sats dipping to 88–89% with suctioning, thick secretions. MAP 58 to 62 on norepinephrine 0.22. Kelly reports cool extremities and urine output under 20 mL/h for 2 hours.",
			},
			{
				heading: "Tasks captured",
				text: "• Kelly: blood cultures ×2 now, then repeat lactate at 13:00.\n• James: ask pharmacy for vancomycin and aztreonam now, and vasopressin.\n• Joanna: call Dr. Mitchell about the antibiotics.",
			},
		],
	},
	{
		id: "p1-n3",
		type: "Nursing note",
		author: { name: "Kelly Ortiz", role: "RN", organization: "Sidney Regional" },
		at: minutesAgo(25),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "Norepinephrine titrated to 0.22 mcg/kg/min per order for MAP under 65. Blood cultures ×2 drawn, one peripheral and one from the right IJ line, then vancomycin and aztreonam started. Suctioned for thick tan secretions, SpO₂ 88% during suctioning, back to 92% after. Foley draining 15–20 mL/h, amber. Propofol 30. RASS -2.",
			},
		],
	},
	{
		id: "p1-n4",
		type: "Respiratory therapy note",
		author: { name: "Dana Brooks", role: "RRT", organization: "Sidney Regional" },
		at: hoursAgo(3),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "AC/VC, rate 22, tidal volume 420 mL. FiO₂ increased from 50% to 60% and PEEP from 8 to 10 per order for SpO₂ 87–89%. Plateau pressure 28 cmH₂O. Patient breathing over the set rate, total 30–32. Breath sounds coarse, diminished in the right base.",
			},
		],
	},
	{
		id: "p1-n5",
		type: "Tele-ICU progress note",
		author: { name: "James Turner", role: "Intercept APP" },
		at: hoursAgo(5),
		origin: "intercept",
		status: "written-back",
		writtenBackAt: minutesAgo(5 * 60 - 4),
		// The APP's note waits for the attending's attestation (PRD Patient details — Notes NTE-013): Joanna Smith covers her this shift.
		attestation: { attending: "Joanna Smith" },
		sections: [
			{
				heading: "Events",
				text: "MAP drifting to 62–66 overnight. Norepinephrine increased from 0.08 to 0.12 at 07:28 by the bedside team. Morning labs: creatinine 1.9 from 1.4, potassium 3.3.",
			},
			{ heading: "Plan", text: "Potassium replacement per protocol. Hold nephrotoxins. Reassess volume status with the bedside team." },
		],
	},
	{
		id: "p1-n6",
		type: "Tele-ICU event note",
		author: { name: "Maria Ruiz", role: "Intercept RN" },
		at: hoursAgo(7),
		origin: "intercept",
		status: "write-back-failed",
		failure:
			"Meditech didn't accept this note: Sidney closed the night encounter for review at 06:00. Your note is kept here. Try again, or ask Sidney's health information team to reopen it.",
		sections: [
			{
				text: "Camera check at the bedside team's request: patient comfortable on the ventilator, no distress. MAP 64 on norepinephrine 0.08. Bedside RN aware. No changes made.",
			},
		],
	},
	{
		id: "p1-n7",
		type: "ICU progress note",
		author: { name: "Laura Mitchell", role: "MD, Attending", organization: "Sidney Regional" },
		at: hoursAgo(26),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				heading: "Assessment and plan",
				text: "Septic shock from community-acquired pneumonia, improving on norepinephrine 0.05. Moderate ARDS: low tidal volume ventilation, PEEP 8. AKI stage 2, creatinine 1.4, monitor. Continue aztreonam and azithromycin (penicillin allergy). Glucose by insulin protocol.",
			},
		],
	},
	{
		id: "p1-n8",
		type: "Tele-ICU initial note",
		author: { name: "Joanna Smith", role: "Intercept intensivist" },
		at: hoursAgo(50),
		origin: "intercept",
		status: "written-back",
		writtenBackAt: hoursAgo(50),
		sections: [
			{
				text: "Tele-ICU admission. Septic shock from right lower lobe pneumonia, intubated in the ED. Reviewed with Dr. Mitchell and the bedside team on camera. Lung-protective ventilation, norepinephrine for MAP under 65, aztreonam and azithromycin after cultures.",
			},
		],
		// Results that came back after she signed (her chart's MRSA nares PCR and sputum Gram stain): the note stays as signed,
		// the addendum says what changed. Vancomycin started 30 min ago, when she worsened, as the addendum planned.
		addenda: [
			{
				id: "p1-n8-a1",
				author: { name: "Joanna Smith", role: "Intercept intensivist" },
				at: hoursAgo(48),
				writtenBackAt: hoursAgo(48),
				text: "Reviewed after signing: MRSA nares PCR positive, and the sputum Gram stain shows gram-positive cocci in clusters. Discussed with Dr. Mitchell: hold vancomycin for now; start it if the sputum culture grows Staphylococcus aureus or she worsens.",
			},
		],
	},
	{
		id: "p1-n9",
		type: "History and physical",
		author: { name: "Laura Mitchell", role: "MD, Attending", organization: "Sidney Regional" },
		at: hoursAgo(52),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				heading: "History",
				text: "59-year-old woman with type 2 diabetes and hypertension, 4 days of cough, fever and shortness of breath. In the ED: SpO₂ 82% on room air, BP 84/50, lactate 3.4. Chest X-ray with right lower lobe consolidation. Intubated in the ED for hypoxic respiratory failure.",
			},
			{
				heading: "Plan",
				text: "Admit to MICU. Fluids 30 mL/kg, norepinephrine for MAP under 65, aztreonam and azithromycin after cultures (penicillin allergy). Lung-protective ventilation.",
			},
		],
	},
];

/* -------------------------------------------------------------------------- */
/* Builder                                                                    */
/* -------------------------------------------------------------------------- */

type NotesSpec = {
	/** The H&P: history, then the admission plan. */
	history: string;
	admitPlan: string;
	/** The bedside nurse's latest note, and how long ago. */
	nursing: [text: string, minutes: number];
	/** The respiratory therapist's note, for a patient on a ventilator. */
	rt?: string;
	/** The attending's progress note from yesterday, for a stay longer than a day. */
	yesterday?: string;
	/** James Turner's tele-ICU note this morning: events, then plan. */
	events: string;
	apPlan: string;
	/** Joanna Smith's draft today: the plan (the assessment is the brief's story). */
	plan: string;
};

const therapists: Record<string, [name: string, role: string]> = {
	"Alliance Community": ["Rachel Lindgren", "RRT"],
	"Sidney Regional": ["Ben Carter", "RRT"],
	// A critical access hospital: the respiratory therapist covers the ED and the floor.
	"Bridgeport Valley": ["Erin Walsh", "RRT"],
};

function buildNotes(record: PatientRecord, spec: NotesSpec): PatientNote[] {
	const staff = (role: string) => record.careTeam?.find((member) => member.role === role);
	const nurse = staff("Bedside nurse");
	const attending = staff("Attending of record");
	const hospital = nurse?.organization ?? attending?.organization ?? "";
	const hoursSince = (iso?: string) => (iso ? (Date.now() - Date.parse(iso)) / 3_600_000 : 0);
	const stay = hoursSince(record.admittedAt);
	const icu = hoursSince(record.icuAdmittedAt);
	// Signed Intercept notes: written to the hospital's record where it takes them back, otherwise signed in Intercept.
	const signed = (minutes: number): Pick<PatientNote, "status" | "writtenBackAt"> =>
		writesBack[hospital] ? { status: "written-back", writtenBackAt: minutesAgo(minutes - 3) } : { status: "signed" };
	const id = (n: number) => `${record.id}-n${n}`;
	const fromHospital = (name: string, role: string): PatientNote["author"] => ({ name, role, organization: hospital });
	const apMinutes = Math.min(300, Math.round((icu * 60) / 2));

	const notes: PatientNote[] = [
		{
			id: id(1),
			type: "Tele-ICU progress note",
			author: { name: "Joanna Smith", role: "Intercept intensivist" },
			at: minutesAgo(20),
			origin: "intercept",
			status: "draft",
			sections: [
				...(record.brief ? [{ heading: "Assessment", text: record.brief.text }] : []),
				{ heading: "Plan", text: spec.plan },
			],
		},
		...(nurse
			? [
					{
						id: id(2),
						type: "Nursing note",
						author: fromHospital(nurse.name, "RN"),
						at: minutesAgo(spec.nursing[1]),
						origin: "hospital" as const,
						status: "signed" as const,
						sections: [{ text: spec.nursing[0] }],
					},
				]
			: []),
		...(spec.rt
			? [
					{
						id: id(3),
						type: "Respiratory therapy note",
						author: fromHospital(...(therapists[hospital] ?? ["Respiratory therapist", "RRT"])),
						at: hoursAgo(3),
						origin: "hospital" as const,
						status: "signed" as const,
						sections: [{ text: spec.rt }],
					},
				]
			: []),
		{
			id: id(4),
			type: "Tele-ICU progress note",
			author: { name: "James Turner", role: "Intercept APP" },
			at: minutesAgo(apMinutes),
			origin: "intercept",
			...signed(apMinutes),
			attestation: { attending: "Joanna Smith" },
			sections: [
				{ heading: "Events", text: spec.events },
				{ heading: "Plan", text: spec.apPlan },
			],
		},
		...(spec.yesterday && attending && icu > 26
			? [
					{
						id: id(5),
						type: "ICU progress note",
						author: fromHospital(attending.name, "MD, Attending"),
						at: hoursAgo(26),
						origin: "hospital" as const,
						status: "signed" as const,
						sections: [{ heading: "Assessment and plan", text: spec.yesterday }],
					},
				]
			: []),
		{
			id: id(6),
			type: "Tele-ICU initial note",
			author: { name: "Joanna Smith", role: "Intercept intensivist" },
			at: hoursAgo(Math.max(icu - 1, 1)),
			origin: "intercept",
			...signed(Math.max(icu - 1, 1) * 60),
			sections: [
				{
					text: `Tele-ICU admission. ${record.diagnosis ?? "Diagnosis to follow"}.${attending ? ` Reviewed with Dr. ${attending.name.split(" ").pop()} and the bedside team on camera.` : ""} ${spec.admitPlan}`,
				},
			],
		},
		...(attending
			? [
					{
						id: id(7),
						type: "History and physical",
						author: fromHospital(attending.name, "MD, Attending"),
						at: hoursAgo(Math.max(stay - 1, 1)),
						origin: "hospital" as const,
						status: "signed" as const,
						sections: [
							{ heading: "History", text: spec.history },
							{ heading: "Plan", text: spec.admitPlan },
						],
					},
				]
			: []),
	];
	return notes;
}

/* -------------------------------------------------------------------------- */
/* Patients                                                                   */
/* -------------------------------------------------------------------------- */

const notesSpecs: Record<string, NotesSpec> = {
	p2: {
		history: "58-year-old man with obesity and hypertension, 5 days of fever, myalgia and cough, then worsening shortness of breath. Influenza A positive. SpO₂ 78% on a non-rebreather in the ED; intubated.",
		admitPlan: "Admit to MICU. Lung-protective ventilation, oseltamivir, ceftriaxone and vancomycin until cultures return. Droplet isolation.",
		nursing: ["Proned at 04:00, supine at 20:00 per protocol. Cisatracurium at 3, train-of-four 2 of 4. Skin intact. SpO₂ 82–86% on FiO₂ 80% this hour; RT and Intercept aware.", 30],
		rt: "AC/VC, tidal volume 450 mL, rate 26, PEEP 14, FiO₂ 80%. Plateau 31 cmH₂O. Recruitment maneuver tolerated, SpO₂ up 3 points for 20 min. ABG pH 7.27, PaCO₂ 58.",
		yesterday: "Severe ARDS from influenza A. P/F 96. Continue paralysis and prone positioning. Vancomycin stopped, MRSA swab negative. Oseltamivir day 6 of 10.",
		events: "Proned overnight, P/F 110 prone, 78 supine. Fentanyl increased to 100 for ventilator dyssynchrony.",
		apPlan: "Prone again this afternoon. Hold sedation wean while paralyzed. Daily ABG.",
		plan: "Prone now rather than at 16:00. If P/F stays under 80 prone, call Sidney's ECMO team for a consult. Conservative fluids.",
	},
	p3: {
		history: "67-year-old woman with CKD stage 3 and atrial fibrillation on apixaban, 2 days of confusion and fever. BP 78/40, lactate 4.6, pyuria. Intubated for airway protection after fluids.",
		admitPlan: "Admit to MICU. 30 mL/kg fluids, norepinephrine, ceftriaxone after blood and urine cultures. Hold apixaban and metoprolol.",
		nursing: ["Norepinephrine weaned to 0.08 per titration order, MAP 68–72. Urine output 40 mL/h. Afebrile overnight. Daughter called for an update.", 90],
		rt: "AC/VC, FiO₂ 40%, PEEP 8. Passed a spontaneous breathing trial for 30 min at 06:00, stopped for agitation. Plan another trial tomorrow.",
		yesterday: "E. coli bacteremia from the urine, sensitive to ceftriaxone. Norepinephrine 0.10. Creatinine 2.6, improving. Restart rate control when off pressors.",
		events: "Norepinephrine down to 0.08 from 0.10 overnight. Morning WBC 14.1 from 18.0, procalcitonin 3.2 from 7.8.",
		apPlan: "Keep weaning norepinephrine to MAP 65. Ceftriaxone day 3 of 7. Spontaneous breathing trial tomorrow.",
		plan: "Off norepinephrine by tonight if MAP holds. Ask Sidney's team about restarting apixaban once she's off pressors and creatinine keeps improving.",
	},
	p4: {
		history: "72-year-old man with ischemic cardiomyopathy, NSTEMI with cardiogenic shock. PCI to the circumflex in the cath lab, then dobutamine for a cardiac index of 1.8.",
		admitPlan: "Admit to CVICU. Dobutamine 5, heparin, aspirin and clopidogrel. Goals of care with family tomorrow. Contrast allergy premedication noted for the cath.",
		nursing: ["Norepinephrine up to 0.12 per titration order, MAP 66. Cool feet, cap refill 3 seconds. Urine 25 mL/h. Wife at the bedside, aware of the DNR order.", 35],
		yesterday: "Cardiogenic shock after NSTEMI. Cardiac index 2.1 on dobutamine 5. Goals of care meeting with the family: DNR, continue current treatment, no mechanical support.",
		events: "Norepinephrine 0.06 to 0.12 in the last hour by the bedside team. NT-proBNP up to 6,820. Troponin I pending.",
		apPlan: "Repeat lactate in 2 hours. Bedside echo. Check heparin level.",
		plan: "Discuss with Dr. Reyes whether to add milrinone, within the DNR goals agreed yesterday. Diuretics on hold while norepinephrine is going up.",
	},
	p5: {
		history: "62-year-old woman with severe persistent asthma, two prior ICU stays, 3 days of wheeze after a cold. Peak flow 30% of her best, PaCO₂ 61 in the ED. BiPAP, continuous albuterol, steroids and magnesium.",
		admitPlan: "Admit to MICU on BiPAP. Continuous albuterol, methylprednisolone 60 mg every 6 hours, low threshold to intubate.",
		nursing: ["SpO₂ probe off her finger and not reading since 14 min ago; replaced on the earlobe. Speaking in short sentences. On continuous albuterol. Anxious, reassured.", 12],
		rt: "BiPAP 14/6, FiO₂ 45%. Tolerating the mask. Continuous albuterol 10 mg/h. Wheeze less than at midnight. Peak flow 41% of her best.",
		events: "On BiPAP since last night, PaCO₂ 52 from 61. Potassium 3.2 on continuous albuterol.",
		apPlan: "Potassium replacement. Repeat ABG in 2 hours. Wean albuterol to every 2 hours if she keeps improving.",
		plan: "Confirm the SpO₂ reading is back before weaning anything. Repeat ABG at 2 hours. Intubate if PaCO₂ rises or she tires.",
	},
	p6: {
		history: "81-year-old man with Parkinson's disease, fell at home and broke his left hip. Hemiarthroplasty the next morning. Moved to the SICU for confusion and low blood pressure after surgery.",
		admitPlan: "Admit to SICU. Delirium precautions, carbidopa-levodopa on time, fluids for low blood pressure, check hemoglobin and sodium daily.",
		nursing: ["Bed exit alarm at 41 min ago; found sitting on the edge of the bed, not hurt. Confused to time and place overnight. Son coming in this afternoon. Carbidopa-levodopa given on time.", 38],
		yesterday: "Post-op day 1, hemiarthroplasty. Delirium, no new medications to blame. Sodium 134. Restart levodopa on schedule. Physical therapy tomorrow.",
		events: "Confused overnight, needed redirection. Hemoglobin 8.9 from 10.4, sodium 131 from 134.",
		apPlan: "Repeat hemoglobin this afternoon. Fluid restriction 1.5 L. No sedatives.",
		plan: "Bedside sitter or camera watch for the bed exits. Transfuse if hemoglobin is under 8 this afternoon. Ask Dr. Grant about a hip X-ray after the bed exit.",
	},
	p7: {
		history: "65-year-old woman with hypothyroidism, 2 days of left lower abdominal pain and fever. CT showed perforated sigmoid diverticulitis. Hartmann's procedure in the operating room.",
		admitPlan: "Admit to SICU after surgery. Piperacillin-tazobactam, fluids, pain control without codeine (allergy).",
		nursing: ["Off oxygen since 07:00, SpO₂ 96% on room air. Colostomy pink, small output. Walked to the chair twice. Contact isolation for MRSA in the wound.", 60],
		yesterday: "Post-op day 5, improving. WBC 16.8, down from 17.6. Wound swab grew MRSA: contact isolation, add vancomycin. Advance diet as tolerated.",
		events: "Off oxygen this morning. WBC 12.1 from 16.8, lactate normal.",
		apPlan: "Fluids down to 100 mL/h. Clear diet. Plan transfer to the surgical floor tomorrow.",
		plan: "Ready for the floor tomorrow if WBC keeps falling. Ask Dr. Grant's surgical team about vancomycin's end date.",
	},
	p8: {
		history: "60-year-old man with alcohol use disorder, vomited blood twice at home. Hemoglobin 7.2 and BP 92/58 in the ED. 2 units of blood, pantoprazole, endoscopy.",
		admitPlan: "Admit to PCU after endoscopy. Pantoprazole drip, alcohol withdrawal watch, thiamine, hemoglobin every 6 hours.",
		nursing: ["No bleeding charted overnight. Hemoglobin 8.4 holding. Withdrawal score 6, no medication needed. Tolerating clear liquids.", 70],
		yesterday: "Duodenal ulcer, clipped. One more unit given, hemoglobin 8.4. Start H. pylori treatment when the biopsy is back.",
		events: "No new bleeding overnight. Hemoglobin 8.4, steady. H. pylori biopsy positive.",
		apPlan: "Switch to oral pantoprazole tomorrow if hemoglobin holds. Start H. pylori treatment.",
		plan: "Stable for the floor. Hemoglobin every 12 hours now. Social work consult about alcohol treatment before discharge.",
	},
	p9: {
		history: "70-year-old man in a nursing facility after a stroke, with COPD, coughing at meals for a week, then fever and low oxygen. Right lower lobe pneumonia. Intubated on the medical ward and moved to the MICU.",
		admitPlan: "Admit to MICU. Ventilator, ampicillin-sulbactam after cultures, hold apixaban until the airway is settled.",
		nursing: ["SpO₂ 91% on FiO₂ 50%. Thick yellow secretions, suctioned every 2 hours. Propofol 25. Low-grade temperature 38.2 °C. Wife at the bedside.", 50],
		rt: "AC/VC, FiO₂ 50%. PEEP reads 8, though the order is 10; set to 8 at 05:00 for a leak and not set back. Called Intercept.",
		events: "SpO₂ 90–92% overnight on FiO₂ 50%. Lactate 2.6 from 1.9. Sputum shows gram-negative rods.",
		apPlan: "Repeat blood cultures. Broaden to cefepime if gram-negative rods grow. Repeat lactate.",
		plan: "Ask RT to set PEEP back to 10 per the order, then recheck SpO₂ in 30 min. Repeat lactate in 2 hours. Sepsis bundle if it keeps rising.",
	},
	p10: {
		history: "61-year-old woman on hemodialysis with diabetes and PAD, 2 days of left thigh pain out of proportion to a red patch, then blistering. CK 1,380. Taken to the operating room for debridement.",
		admitPlan: "Admit to SICU. Vancomycin, piperacillin-tazobactam and clindamycin. CRRT for her kidney disease. Back to the OR tomorrow for a second look.",
		nursing: ["Norepinephrine up to 0.06 per titration order, MAP 61. Dressing on the left thigh with moderate drainage. CRRT running, no alarms. Glucose 214, insulin drip per protocol.", 45],
		events: "Norepinephrine doubled to 0.06 since debridement. Lactate 3.0, WBC 21.4. Potassium 5.4 on CRRT.",
		apPlan: "Second look in the OR this afternoon. Increase CRRT dose for potassium. Repeat lactate.",
		plan: "Confirm the OR time with Dr. Brooks's team. Group A Strep in the tissue: keep clindamycin. Sepsis bundle elements are done; keep MAP over 65.",
	},
	p11: {
		history: "69-year-old woman with hypertension and type 2 diabetes, out of her blood pressure pills for a week, with 2 days of headache and blurred vision, and influenza B. One seizure at home. BP 178/110, platelets 131. MRI shows PRES. To the ICU for blood pressure control.",
		admitPlan: "Admit to MICU. Nicardipine for BP over 160/110, no more than 25% lower in the first hours. Levetiracetam, oseltamivir, droplet isolation.",
		nursing: ["BP 162/96, nicardipine up to 7.5 per order. Neuro checks unchanged, no seizures since admission. Headache 3/10. Husband visiting.", 30],
		events: "BP 148/88 an hour ago, now 162/96. Platelets 98 from 131, AST 142.",
		apPlan: "Labs every 6 hours: platelets, LDH and AST. Levetiracetam while the PRES settles. Nicardipine to BP under 160/110.",
		plan: "Ask about raising oral labetalol so nicardipine can come down. Repeat platelets and AST at 18:00, with a smear.",
	},
	p12: {
		history: "83-year-old woman with atrial fibrillation not on anticoagulation, sudden left-sided weakness and neglect. Right M1 occlusion; thrombectomy restored flow. DNR per her advance directive.",
		admitPlan: "Admit to Neuro ICU. Neuro checks every hour, BP under 180/105, swallow screen before food, start aspirin at 24 hours.",
		nursing: ["Neuro checks unchanged overnight. RR probe disconnected 27 min ago and replaced. Failed the swallow screen; nothing by mouth. Daughter at the bedside.", 25],
		yesterday: "Day 1 after thrombectomy. CT head without hemorrhage. Aspirin started. Failed the swallow screen. Speech therapy tomorrow.",
		events: "CT head with early swelling of the infarct, no midline shift; 3% saline started, sodium 134 to 141. Neuro checks unchanged. Glucose 182 to 156. RR not reporting at times.",
		apPlan: "Insulin sliding scale. Speech therapy today. Talk with the family about a feeding tube.",
		plan: "3% saline to sodium 145–155, sodium every 6 h. Check that respiratory rate is reporting again. Insulin sliding scale. Family meeting about feeding within her DNR wishes.",
	},
	p13: {
		history: "63-year-old man, anterior STEMI with cardiac arrest in the field, ROSC after 12 min. PCI to the proximal LAD, then VA-ECMO for refractory cardiogenic shock.",
		admitPlan: "Admit to CVICU on VA-ECMO. Heparin to anti-Xa 0.3–0.5, epinephrine and norepinephrine, targeted temperature 36 °C for 24 hours.",
		nursing: ["ECMO flow 3.8 L/min, sweep 3. MAP 55 on epinephrine and norepinephrine. Left foot pulses by Doppler. Repeat lactate drawn. Wife updated by phone.", 18],
		rt: "PC, FiO₂ 40%, PEEP 10. Lung rest settings on ECMO. Tidal volumes 380 mL. Secretions thin.",
		yesterday: "VA-ECMO day 10. Aortic valve opens every beat. AKI stage 1. Trial of lower ECMO flow tonight if lactate stays under 2.5.",
		events: "Maria Ruiz carried over a concern: ECMO flow cut to 3.8 L/min at 05:30, lactate 2.6 to 3.1. Norepinephrine up to 0.18.",
		apPlan: "Repeat lactate. If over 3, return flow to 4.2 L/min. Echo this morning.",
		plan: "Repeat lactate pending. If it's over 3, ask the perfusionist to return flow to 4.2 L/min. Call Dr. Reyes about the night's flow change.",
	},
	p14: {
		history: "63-year-old woman with hypertension and sleep apnea, 6 hours of palpitations. Atrial fibrillation at 150 in the ED. Diltiazem bolus, then infusion. No chest pain.",
		admitPlan: "Admit to CCU. Diltiazem infusion to HR under 110, magnesium and potassium replacement, TSH, echo, anticoagulation decision with the team. Code status to discuss.",
		nursing: ["HR 88 on diltiazem 10. BP 118/72. Magnesium replacement running. Asked about code status; she'd like to talk with her partner first.", 20],
		events: "Rate down to 88 on diltiazem, now 10 from 15. Magnesium 1.7. TSH pending.",
		apPlan: "Magnesium 2 g. Echo. Start heparin per Dr. Parker if no bleeding risk.",
		plan: "Document code status today with her and her partner. Decide on anticoagulation with Dr. Parker after the echo.",
	},
	p17: {
		history: "67-year-old woman with hypertension and a hysterectomy 12 years ago, 2 days of cramping, vomiting and no stool. CT showed an adhesive small bowel obstruction. Laparotomy, adhesions released, 20 cm of ischemic small bowel resected.",
		admitPlan: "Admit to med-surg after surgery, with tele-ICU coverage. Nasogastric tube to suction, fluids, hydromorphone PCA, enoxaparin from tomorrow. Incentive spirometry every hour awake.",
		nursing: ["Splinting with pain at 6/10, RR 21, HR 104. PCA increased to 0.3 mg per Dr. Reed. Incentive spirometry 750 mL. NG draining 150 mL bilious since 06:00. Urine 40 mL/h.", 35],
		events: "RR up to 21 and HR to 104 overnight, SpO₂ 95% on 2 L, so NEWS2 is 6. Lactate 1.4 from 2.1, hemoglobin 10.8 after the OR.",
		apPlan: "Pain control first; recheck RR and HR in an hour. Chest X-ray shows atelectasis only. Out of bed to the chair this morning.",
		plan: "Recheck her in an hour after the PCA change. If RR stays over 20, ask Dr. Reed about a chest exam and a CBC.",
	},
	p18: {
		history: "58-year-old man with type 1 diabetes, out of insulin for 3 days. Vomiting and abdominal pain. Glucose 512, bicarbonate 9, anion gap 28, beta-hydroxybutyrate 6.4.",
		admitPlan: "Admit to med-surg with tele-ICU coverage. DKA protocol: fluids, insulin infusion at 0.1 units/kg/h, potassium replacement, hourly glucose, BMP every 4 h. Social work for insulin access.",
		nursing: ["Gap closed at 12. Glucose 168 on insulin 3 units/h with dextrose. Ate half his breakfast without nausea. Asked about getting his insulin pump back.", 25],
		events: "Anion gap 12 from 28, bicarbonate 20. Insulin down to 3 units/h, dextrose running.",
		apPlan: "Glargine 18 units subcutaneous now, then stop the drip in 2 h. Diabetes educator and social work today.",
		plan: "Glargine at 09:00, drip off at 11:00 if glucose stays under 250. Social work about insulin coverage before he goes to the floor.",
	},
	p22: {
		history: "79-year-old woman with hypertension and osteoporosis who slipped on ice outside her home. Unable to bear weight on the right leg. X-ray showed a displaced right femoral neck fracture. Right hip hemiarthroplasty by the visiting orthopedic surgeon.",
		admitPlan: "Admit to med-surg with tele-ICU coverage. Pain control without codeine, cefazolin for 24 hours, enoxaparin from tomorrow, physical therapy on post-op day 1, fall precautions.",
		nursing: ["Pain 3/10 on scheduled acetaminophen, one dose of oxycodone overnight. Stood at the bedside with PT, weight bearing as tolerated. Dressing dry. SpO₂ 95% on 2 L; weaning as she moves more. Son visiting this afternoon.", 30],
		events: "HR 98 to 86 and BP up to 126/70 after fluids. Hemoglobin 9.4 from 11.8, expected after surgery, no bleeding at the wound. NEWS2 5 to 3.",
		apPlan: "Wean oxygen to room air today. Repeat hemoglobin tomorrow. PT twice a day. Case management about rehab at a skilled nursing facility.",
		plan: "Wean oxygen to keep SpO₂ 92% or more. If hemoglobin drops under 8, ask Dr. Reed about a transfusion. Rehab placement with case management before discharge.",
	},
};

// Margaret Hayes (`p15`), Scenario 1 at 01:40: only the hospital's notes. She's on a med-surg floor and no one from
// Intercept has looked in yet, so there's no Intercept note to draft or sign.
const chadron = "Chadron Memorial";
const hayesNotes: PatientNote[] = [
	{
		id: "p15-n1",
		type: "Nursing note",
		author: { name: "Kayla Brandt", role: "RN", organization: chadron },
		at: minutesAgo(25),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "Short of breath lying flat; head of bed up 45°. SpO₂ 89% on 4 L, RR 26, HR 112, BP 148/86. Crackles halfway up both lungs. 350 mL urine since 18:00 after IV furosemide; net +1.8 L since admission. Weight 78 kg, up 2.1 kg from her home weight 2 days ago. Paged Dr. Weller again.",
			},
		],
	},
	{
		id: "p15-n2",
		type: "Telephone encounter",
		author: { name: "Tom Weller", role: "MD, Family medicine", organization: chadron },
		at: minutesAgo(140),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "Called by the RN for rising oxygen needs, now 4 L. Repeat BMP and BNP now. Continue furosemide 80 mg IV every 12 h. Call back with the results or if she needs more than 4 L.",
			},
		],
	},
	{
		id: "p15-n3",
		type: "History and physical",
		author: { name: "Tom Weller", role: "MD, Family medicine", organization: chadron },
		at: hoursAgo(18),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				heading: "History",
				text: "72-year-old woman with HFrEF (EF 25%), stage 3 CKD and type 2 diabetes. A week of weight gain and leg swelling, then two nights sleeping in her recliner. Lives alone 20 miles outside town and drove herself in. BNP 1,850, creatinine 1.6 from a baseline of 1.5. Chest X-ray: vascular congestion and small effusions.",
			},
			{
				heading: "Plan",
				text: "Admit to med-surg. Furosemide 80 mg IV every 12 h, strict intake and output, daily weights, 2 g sodium diet with a 1.5 L fluid limit. Oxygen to SpO₂ 92% or more. Hold spironolactone while creatinine is up. BMP and BNP in the morning.",
			},
		],
	},
];

// Walter Erickson (`p16`), on the same floor: also only the hospital's notes.
const ericksonNotes: PatientNote[] = [
	{
		id: "p16-n1",
		type: "Nursing note",
		author: { name: "Kayla Brandt", role: "RN", organization: chadron },
		at: minutesAgo(110),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "Sleeping well. SpO₂ 96% on 2 L, RR 18, afebrile since yesterday afternoon. Coughing up less. Bed alarm on; walked the hall with his walker this evening.",
			},
		],
	},
	{
		id: "p16-n2",
		type: "Progress note",
		author: { name: "Tom Weller", role: "MD, Family medicine", organization: chadron },
		at: hoursAgo(19),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				heading: "Assessment",
				text: "Right lower lobe pneumococcal pneumonia, day 3, improving. WBC 10.4 from 15.2, procalcitonin 0.4 from 1.8.",
			},
			{
				heading: "Plan",
				text: "Continue ceftriaxone, finish azithromycin tomorrow. Wean oxygen to keep SpO₂ 90% or more (COPD). Switch to oral antibiotics and plan discharge home if he's on room air by Saturday. DNR, confirmed with him and his wife.",
			},
		],
	},
];

// Linda Carlson (`p19`) and Robert Hansen (`p20`), on the same floor: also only the hospital's notes.
const carlsonNotes: PatientNote[] = [
	{
		id: "p19-n1",
		type: "Nursing note",
		author: { name: "Kayla Brandt", role: "RN", organization: chadron },
		at: minutesAgo(130),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "Resting. Left leg elevated; redness inside the border marked this morning, less warm. Afebrile, SpO₂ 95% on room air. Bedtime glucose 172, 2 units lispro given.",
			},
		],
	},
	{
		id: "p19-n2",
		type: "Progress note",
		author: { name: "Tom Weller", role: "MD, Family medicine", organization: chadron },
		at: hoursAgo(20),
		origin: "hospital",
		status: "signed",
		sections: [
			{ heading: "Assessment", text: "Left lower leg cellulitis, day 2, improving. WBC 9.6 from 13.8. Ultrasound: no DVT, no abscess." },
			{ heading: "Plan", text: "Continue cefazolin; switch to oral cephalexin tomorrow if the redness keeps receding. Metformin on hold while she eats less; sliding scale insulin with her glargine." },
		],
	},
];

const hansenNotes: PatientNote[] = [
	{
		id: "p20-n1",
		type: "Nursing note",
		author: { name: "Kayla Brandt", role: "RN", organization: chadron },
		at: minutesAgo(150),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "Sleeping. Saline at 100 mL/h. Urine output 70 mL/h over the last 4 h. Ate dinner and drank 600 mL, no nausea or diarrhea since this afternoon.",
			},
		],
	},
	{
		id: "p20-n2",
		type: "Progress note",
		author: { name: "Tom Weller", role: "MD, Family medicine", organization: chadron },
		at: hoursAgo(18),
		origin: "hospital",
		status: "signed",
		sections: [
			{ heading: "Assessment", text: "Prerenal acute kidney injury from gastroenteritis, improving. Creatinine 1.4 from 2.3, potassium back to 4.2." },
			{ heading: "Plan", text: "Saline down to 100 mL/h, stop once he's drinking well. Keep lisinopril and metformin on hold until creatinine is near his baseline of 1.0. Home tomorrow if it keeps falling." },
		],
	},
];

// Bridgeport's patients (Nov 6, 2026, user's call): only the hospital's notes, in its record (TruBridge). No one from
// Intercept has written on them, and Bridgeport doesn't take Intercept notes back. The inpatient side's one night RN and
// its family physician; the ED's nurse and physician for Sofia Ramirez.
const bridgeport = "Bridgeport Valley";
const sorensen = { name: "Paul Sorensen", role: "MD, Family medicine", organization: bridgeport };
const brittanyCole = { name: "Brittany Cole", role: "RN", organization: bridgeport };

const petersonNotes: PatientNote[] = [
	{
		id: "p25-n1",
		type: "Nursing note",
		author: brittanyCole,
		at: minutesAgo(120),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "Resting. Pain 3/10 in the left lower abdomen, down from 7 on admission. Afebrile since yesterday afternoon. Tolerating clear liquids, no nausea. Passing gas, one soft stool. Walks to the bathroom on his own.",
			},
		],
	},
	{
		id: "p25-n2",
		type: "Progress note",
		author: sorensen,
		at: hoursAgo(18),
		origin: "hospital",
		status: "signed",
		sections: [
			{ heading: "Assessment", text: "Acute uncomplicated sigmoid diverticulitis, day 2, improving. WBC 11.2 from 15.6, afebrile since yesterday afternoon." },
			{
				heading: "Plan",
				text: "Continue ceftriaxone and metronidazole. Low-residue diet if he's comfortable on liquids tonight. Switch to oral amoxicillin-clavulanate and send him home tomorrow if he eats without pain. No ibuprofen. Colonoscopy in 6 to 8 weeks.",
			},
		],
	},
];

const lambertNotes: PatientNote[] = [
	{
		id: "p26-n1",
		type: "Nursing note",
		author: brittanyCole,
		at: minutesAgo(60),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "Droplet isolation. Coughing, sputum white. SpO₂ 94% on 2 L, RR 21. Temp 37.6 °C; the fever broke overnight with acetaminophen. Drank 500 mL this evening with encouragement, ate a few bites. Daughter called and was updated.",
			},
		],
	},
	{
		id: "p26-n2",
		type: "History and physical",
		author: sorensen,
		at: hoursAgo(17),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				heading: "History",
				text: "83-year-old woman with hypothyroidism, 3 days of fever, cough, body aches and poor appetite. Lives alone; her daughter found her weak. Influenza A PCR positive. SpO₂ 89% on room air in the ED, 94% on 2 L, temp 38.4 °C. Chest X-ray: patchy opacities in both lower lobes.",
			},
			{
				heading: "Plan",
				text: "Admit to med-surg. Oseltamivir 30 mg twice a day (renal dose), ceftriaxone until the sputum culture is back, oxygen to SpO₂ 92% or more, droplet isolation. DNR, confirmed with her and her daughter; POLST on file.",
			},
		],
	},
];

const jacobsNotes: PatientNote[] = [
	{
		id: "p27-n1",
		type: "Nursing note",
		author: brittanyCole,
		at: minutesAgo(180),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "Up to the bathroom with his walker and one assist. Pain 3/10 after oxycodone before evening therapy. Incision dry, staples intact. Bed alarm on. Fall risk reassessed this shift: Morse 45, down from 55.",
			},
		],
	},
	{
		id: "p27-n2",
		type: "Swing bed progress note",
		author: sorensen,
		at: hoursAgo(20),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				heading: "Assessment",
				text: "Rehab day 3 after a left total knee replacement at Sidney Regional. Walking 120 feet with a walker; knee flexion 85°. Hemoglobin 11.2, up from 10.6 after surgery.",
			},
			{
				heading: "Plan",
				text: "Physical therapy twice a day, occupational therapy daily; practice the three steps at home. Aspirin 81 mg twice a day for 4 weeks. Home with his wife in 2 to 3 days with home health PT. Staples out at 2 weeks with orthopedics at Sidney.",
			},
		],
	},
];

const hughesNotes: PatientNote[] = [
	{
		id: "p28-n1",
		type: "Nursing note",
		author: brittanyCole,
		at: minutesAgo(90),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "No black stools since she arrived. Lightheaded standing earlier, better sitting first; orthostatics negative on recheck. Bed alarm on. Nothing by mouth for the endoscopy, saline at 75 mL/h. Husband at the bedside.",
			},
		],
	},
	{
		id: "p28-n2",
		type: "History and physical",
		author: sorensen,
		at: hoursAgo(15),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				heading: "History",
				text: "58-year-old woman with hypertension and chronic low back pain, taking ibuprofen 800 mg three times a day for a week. Two days of black stools and lightheadedness, no vomiting of blood. In the ED: HR 104, BP 104/62, hemoglobin 10.9 (13.2 a year ago), BUN 38, INR 1.0.",
			},
			{
				heading: "Plan",
				text: "Observation. Two large IVs, saline, pantoprazole 40 mg IV every 12 h, hemoglobin every 6 h, transfuse under 7. Stop NSAIDs. Upper endoscopy with the visiting general surgeon. Transfer to Sidney Regional if she bleeds again or hemoglobin falls under 8.",
			},
		],
	},
];

const ramirezNotes: PatientNote[] = [
	{
		id: "p29-n1",
		type: "Nursing note",
		author: { name: "Kelsey Morgan", role: "RN", organization: bridgeport },
		at: minutesAgo(10),
		origin: "hospital",
		status: "signed",
		sections: [{ text: "Peak flow 62% of her best, up from 55% an hour ago. Mild end-expiratory wheeze. SpO₂ 96% on room air, RR 20, HR 104. Talking in full sentences. Husband on his way to drive her home if she's discharged." }],
	},
	{
		id: "p29-n2",
		type: "ED provider note",
		author: { name: "Ryan Mercer", role: "MD, Emergency medicine", organization: bridgeport },
		at: minutesAgo(150),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				heading: "History",
				text: "59-year-old woman with moderate persistent asthma on budesonide-formoterol. A cold for 4 days, then worse wheeze and shortness of breath since last night despite her albuterol inhaler every 2 hours. One ED visit last year, never intubated.",
			},
			{
				heading: "Assessment",
				text: "Moderate asthma exacerbation. RR 24, SpO₂ 93% on room air, HR 108, speaking in phrases, peak flow 38% of her best. Chest X-ray: hyperinflation only.",
			},
			{
				heading: "Plan",
				text: "Ipratropium-albuterol nebulizers ×3, prednisone 50 mg. Reassess after an hour of observation; home on a 5-day prednisone burst if peak flow stays over 60% and SpO₂ 94% or more.",
			},
		],
	},
	{
		id: "p29-n3",
		type: "ED triage note",
		author: { name: "Kelsey Morgan", role: "RN", organization: bridgeport },
		at: minutesAgo(178),
		origin: "hospital",
		status: "signed",
		sections: [
			{
				text: "Walk-in. Wheezing, short of breath, speaking in phrases. RR 24, SpO₂ 93% on room air, HR 108, BP 128/74, temp 36.9 °C. Peak flow 38% of her best. ESI 3.",
			},
		],
	},
];

/* -------------------------------------------------------------------------- */
/* The directory's other patients                                             */
/* -------------------------------------------------------------------------- */

// Past stays, an uncertain status and Hospital at home (`sample-patient-records.ts`): each stay's notes as it ended,
// ending in its discharge summary or transfer note. Intercept wrote only on the patients it was asked about (Foster,
// Gray, Simmons: Joanna Smith's); Chadron doesn't take Intercept notes back, Sidney and Alliance do. Michael Price's old
// stay keeps only its discharge summary.

/** A signed note `hours` ago, from the hospital's record unless `origin` says Intercept. */
const stayNote = (
	id: string,
	type: string,
	author: PatientNote["author"],
	hours: number,
	sections: PatientNote["sections"],
	origin: PatientNote["origin"] = "hospital",
): PatientNote => ({ id, type, author, at: hoursAgo(hours), origin, status: "signed", sections });

/** An Intercept note written back to the hospital's record (Sidney, Alliance) 3 minutes after it was signed. */
const writtenBackNote = (note: PatientNote): PatientNote => ({
	...note,
	status: "written-back",
	writtenBackAt: new Date(Date.parse(note.at) + 3 * 60_000).toISOString(),
});

const joannaSmith = { name: "Joanna Smith", role: "Intercept intensivist" };
const sidneyStaff = (name: string, role: string) => ({ name, role, organization: "Sidney Regional" });
const chadronStaff = (name: string, role: string) => ({ name, role, organization: "Chadron Memorial" });
const allianceStaff = (name: string, role: string) => ({ name, role, organization: "Alliance Community" });
const bridgeportStaff = (name: string, role: string) => ({ name, role, organization: "Bridgeport Valley" });

const brooksNotes: PatientNote[] = [
	stayNote("h1-n1", "Discharge summary", sidneyStaff("Ellen Parker", "MD, Critical care"), 29.5, [
		{ heading: "Hospital course", text: "Septic shock from E. coli pyelonephritis. Norepinephrine for 2 days, off on day 3. Ceftriaxone, then cefpodoxime once afebrile. AKI on CKD 3a peaked at creatinine 2.4, now 1.3. Glucose 150s–210s on basal-bolus insulin." },
		{ heading: "Discharge plan", text: "Cefpodoxime 200 mg twice a day to finish 10 days. Metformin held until creatinine is rechecked in 1 week. Amlodipine held while BP runs 110s. Primary care in 5 days, urology referral for recurrent UTIs. Daughter staying the first week." },
	]),
	stayNote("h1-n2", "Nursing note", sidneyStaff("Grace Holloway", "RN"), 33, [
		{ text: "Walked the hall twice with a walker and standby assist, steady. Morse 50, bed alarm on at night. Ate 75% of breakfast. Discharge teaching started with her daughter: antibiotics, blood sugar checks, signs of infection." },
	]),
	stayNote("h1-n3", "ICU progress note", sidneyStaff("Ellen Parker", "MD, Critical care"), 82, [
		{ heading: "Assessment", text: "Off norepinephrine since 18:00, MAP 70s. Lactate 1.1. Afebrile 24 h. Creatinine 1.8 from 2.4, urine 60 mL/h." },
		{ heading: "Plan", text: "Ceftriaxone to day 5, then cefpodoxime. Remove the central line. Physical therapy. Out of the ICU tomorrow if a bed opens; home from here if not." },
	]),
	stayNote("h1-n4", "History and physical", sidneyStaff("Ellen Parker", "MD, Critical care"), 142, [
		{ heading: "History", text: "66-year-old woman with diabetes and CKD 3a, 3 days of right flank pain and fever, confused this morning. BP 76/40 after 2 L, lactate 4.4, pyuria. Ciprofloxacin last year gave her tendon pain." },
		{ heading: "Plan", text: "MICU. Norepinephrine to MAP 65, ceftriaxone after cultures, CT for obstruction. Hold metformin and amlodipine." },
	]),
];

const fosterNotes: PatientNote[] = [
	stayNote("h2-n1", "Transfer note", chadronStaff("Tom Weller", "MD, Family medicine"), 20.5, [
		{ heading: "Reason for transfer", text: "Acute cholangitis from a common bile duct stone; bilirubin rising (4.2 → 5.6) despite 2 days of piperacillin-tazobactam. Needs ERCP, not available at Chadron." },
		{ heading: "Condition at transfer", text: "Afebrile 18 h, HR 88, BP 128/72, SpO₂ 95% on 2 L. Alert and oriented. Apixaban held since admission (last dose 3 days ago). DNR per POLST; wants every other treatment, ERCP included." },
		{ heading: "Accepted by", text: "Dr. Alan Pierce, gastroenterology, Denver Health. Ground ambulance with a paramedic. Imaging and records sent." },
	]),
	stayNote(
		"h2-n2",
		"Tele-ICU progress note",
		joannaSmith,
		24.5,
		[
			{ heading: "Assessment", text: "Cholangitis improving clinically (afebrile, lactate 1.6) but bilirubin 5.6 from 4.2 and AST/ALT rising: the duct is still blocked. E. coli bacteremia on appropriate antibiotics." },
			{ heading: "Plan", text: "Transfer for ERCP today. Discussed with Dr. Weller and the patient; he agrees. Continue piperacillin-tazobactam and fluids during transport." },
		],
		"intercept",
	),
	stayNote("h2-n3", "Nursing note", chadronStaff("Kayla Brandt", "RN"), 30, [
		{ text: "Afebrile since 06:00. Pain 2/10 in the right upper belly. Skin and eyes more yellow than yesterday. Urine dark. Wife at the bedside, aware a transfer is being discussed." },
	]),
	stayNote(
		"h2-n4",
		"Tele-ICU consult note",
		joannaSmith,
		69,
		[
			{ heading: "Reason", text: "Sepsis alert: fever 39.1 °C, HR 118, lactate 2.6." },
			{ heading: "Assessment", text: "Sepsis from acute cholangitis: Charcot's triad, dilated duct with a stone on ultrasound. DNR per POLST; full treatment otherwise." },
			{ heading: "Plan", text: "Blood cultures ×2, piperacillin-tazobactam, 30 mL/kg lactated Ringer's. Hold apixaban for a procedure. Repeat lactate in 2 h. Call Denver Health about ERCP if bilirubin rises." },
		],
		"intercept",
	),
	stayNote("h2-n5", "History and physical", chadronStaff("Tom Weller", "MD, Family medicine"), 71, [
		{ heading: "History", text: "71-year-old man with atrial fibrillation on apixaban, HFpEF and diabetes. A day of right upper belly pain, fever and shaking chills, then yellow eyes. Temp 39.1 °C, HR 118, BP 104/62." },
		{ heading: "Plan", text: "Admit to Med-Surg. Antibiotics, fluids, ultrasound. Intercept consulted for the sepsis alert. Code status: DNR, confirmed with him and his wife." },
	]),
];

const simmonsNotes: PatientNote[] = [
	stayNote("h3-n1", "ED discharge note", allianceStaff("Brian Keller", "MD, Emergency medicine"), 72.5, [
		{ heading: "Course", text: "Glucose 38 on arrival from glipizide with AKI (creatinine 1.6). Dextrose 10% overnight; two lows before midnight, none after. Eating breakfast, glucose 112 off the drip for 6 h. Creatinine 1.3." },
		{ heading: "Plan", text: "Stop glipizide. Metformin 500 mg twice a day (lower dose until creatinine is rechecked). Hold losartan 3 days. Primary care in 3 days with a BMP. Glucose checks before meals; return for any reading under 70." },
	]),
	writtenBackNote(
		stayNote(
			"h3-n2",
			"Tele-ICU consult note",
			joannaSmith,
			88,
			[
				{ heading: "Reason", text: "Recurrent hypoglycemia overnight in the ED, glucose 52 on dextrose 5%." },
				{ heading: "Plan", text: "Change to dextrose 10% at 75 mL/h, checks every hour. Glipizide's half-life is longer with her kidney function: expect lows for 24 h. Octreotide if she drops again on D10." },
			],
			"intercept",
		),
	),
	stayNote("h3-n3", "ED provider note", allianceStaff("Brian Keller", "MD, Emergency medicine"), 95, [
		{ heading: "History", text: "54-year-old woman on glipizide and metformin, a week of vomiting from a stomach bug, found confused by her husband. Glucose 38 by EMS, better with dextrose." },
		{ heading: "Plan", text: "Dextrose infusion, glucose every hour, BMP. Observe in the ED overnight; Intercept to follow." },
	]),
];

const powellNotes: PatientNote[] = [
	stayNote("h4-n1", "Transfer note", sidneyStaff("Daniel Reyes", "MD, Cardiology"), 121, [
		{ heading: "Reason for transfer", text: "Three-vessel coronary artery disease after NSTEMI, not suited to stents. Accepted by cardiac surgery at UCHealth Medical Center of the Rockies for bypass." },
		{ heading: "Condition at transfer", text: "Chest pain free 72 h on heparin. Dialyzed yesterday, potassium 5.3. Clopidogrel held 5 days for surgery. Contrast allergy: premedicate. Dialysis schedule Monday, Wednesday, Friday." },
	]),
	stayNote("h4-n2", "Cardiac catheterization report", sidneyStaff("Daniel Reyes", "MD, Cardiology"), 170, [
		{ text: "Right radial access after steroid and antihistamine premedication. LAD 90% proximal, circumflex 80%, right coronary 95%, all calcified. EF 40%. Recommend surgical revascularization; heart team agrees." },
	]),
	stayNote("h4-n3", "Dialysis note", sidneyStaff("Lucy Hart", "RN"), 145, [
		{ text: "3.5 h run through the left arm fistula, 2.2 kg off. Potassium 5.9 before. BP steady, no chest pain. Heparin held during the run per cardiology." },
	]),
	stayNote("h4-n4", "History and physical", sidneyStaff("Daniel Reyes", "MD, Cardiology"), 190, [
		{ heading: "History", text: "63-year-old man on hemodialysis with diabetes, 2 h of chest pressure at dialysis. ECG: ST depression V4–V6. Troponin I 0.92." },
		{ heading: "Plan", text: "CVICU. Heparin, aspirin, clopidogrel, high-dose statin. Cath tomorrow after premedication; dialysis the day after." },
	]),
];

const longNotes: PatientNote[] = [
	stayNote("h5-n1", "Discharge summary", bridgeportStaff("Paul Sorensen", "MD, Family medicine"), 289, [
		{ heading: "Swing bed course", text: "Two weeks of rehab after community-acquired pneumonia. Physical and occupational therapy twice a day: from a wheelchair to 150 ft with a walker, stairs with one rail. No falls. Weight stable on furosemide 20 mg." },
		{ heading: "Discharge plan", text: "Home with her daughter next door. Home health PT twice a week for 4 weeks, a shower chair and a raised toilet seat. Primary care in 2 weeks. DNR per POLST." },
	]),
	stayNote("h5-n2", "Physical therapy note", bridgeportStaff("Jenna Ross", "PT"), 300, [
		{ text: "Walked 150 ft with a front-wheeled walker, standby assist. Climbed 12 steps with one rail, contact guard. Timed up and go 19 s, from 34 s on arrival. Safe for home with help." },
	]),
	stayNote("h5-n3", "Nursing note", bridgeportStaff("Brittany Cole", "RN"), 320, [
		{ text: "Up to the bathroom with her walker at night, bed alarm on. Eating well. Lungs clear. Looking forward to going home; daughter visited." },
	]),
];

const baileyNotes: PatientNote[] = [
	stayNote("h6-n1", "Discharge summary", sidneyStaff("Ellen Parker", "MD, Critical care"), 505, [
		{ heading: "Hospital course", text: "Alcohol withdrawal that became delirium on day 2, treated with a phenobarbital load and taper in the MICU, without intubation. Magnesium, potassium and thiamine replaced. CIWA under 8 for 48 h." },
		{ heading: "Discharge plan", text: "To a residential treatment program in Scottsbluff. Naltrexone 50 mg daily, thiamine and folate. Liver tests and platelets in 4 weeks. Quitline referral." },
	]),
	stayNote("h6-n2", "Social work note", sidneyStaff("Dana Wells", "LCSW"), 530, [
		{ text: "Motivated for treatment this time. Bed confirmed at the Scottsbluff program for discharge day; his brother will drive him. Employer aware of medical leave." },
	]),
	stayNote("h6-n3", "ICU progress note", sidneyStaff("Ellen Parker", "MD, Critical care"), 600, [
		{ heading: "Assessment", text: "Withdrawal delirium resolving on phenobarbital. Calm, oriented ×3 since this morning. No seizures. Magnesium 1.6 after replacement." },
		{ heading: "Plan", text: "Continue the phenobarbital taper. Out of the ICU tomorrow if he stays calm. Start talking about treatment options." },
	]),
];

const grayNotes: PatientNote[] = [
	stayNote("h7-n1", "Discharge summary", chadronStaff("Tom Weller", "MD, Family medicine"), 96.5, [
		{ heading: "Hospital course", text: "Right lower lobe pneumococcal pneumonia with delirium on mild dementia. Up to 4 L of oxygen and a sitter for two nights. Ceftriaxone after a test dose (penicillin rash as a child) and azithromycin, 5 days. Sodium 129 → 134 with fluid restriction. Back to baseline on day 4; off oxygen 36 h." },
		{ heading: "Discharge plan", text: "Home with her son under Chadron Memorial Remote Monitoring: pulse oximeter twice a day, a nurse call daily for 2 weeks. Restart donepezil. Sodium in 1 week. Primary care in 1 week." },
	]),
	stayNote(
		"h7-n2",
		"Tele-ICU progress note",
		joannaSmith,
		197.5,
		[
			{ heading: "Assessment", text: "SpO₂ 87% on 2 L with RR 26, no distress on camera. Right lower lobe pneumonia, day 1 of antibiotics. Delirious overnight, sitter in place." },
			{ heading: "Plan", text: "Up to 4 L, target SpO₂ 92%. Keep at Chadron: no work of breathing, and a 2 h trip would worsen her delirium. Recheck in 1 h; BiPAP or transfer if she needs more than 6 L." },
		],
		"intercept",
	),
	stayNote("h7-n3", "Nursing note", chadronStaff("Kayla Brandt", "RN"), 150, [
		{ text: "Calm and oriented to her son and the hospital today. Slept 6 h without the sitter. Room air since 10:00, SpO₂ 93%. Walked to the chair with her cane." },
	]),
	stayNote("h7-n4", "History and physical", chadronStaff("Tom Weller", "MD, Family medicine"), 214, [
		{ heading: "History", text: "83-year-old woman with mild dementia and AF, 2 days of cough and fever, then confused and not eating. SpO₂ 89% on room air, RR 24, temp 38.6 °C. Sodium 129." },
		{ heading: "Plan", text: "Admit to Med-Surg. Ceftriaxone after a test dose, azithromycin, oxygen. Delirium precautions, sitter at night. Intercept to follow overnight." },
	]),
];

const priceNotes: PatientNote[] = [
	stayNote("h8-n1", "Discharge summary", sidneyStaff("Daniel Reyes", "MD, Cardiology"), 1081, [
		{ heading: "Hospital course", text: "MRSA bacteremia and endocarditis of the native aortic valve after a tooth extraction, 12 mm vegetation, severe regurgitation. Mechanical aortic valve replacement on day 4. Blood cultures negative from day 3. Contact isolation for MRSA." },
		{ heading: "Discharge plan", text: "IV vancomycin through a PICC to finish 6 weeks, with home infusion nursing and weekly levels. Warfarin to INR 2.5–3.5. Cardiology and infectious disease in 2 weeks. Antibiotics before dental work for life." },
	]),
];

const wardNotes: PatientNote[] = [
	stayNote("r1-n1", "ED progress note", bridgeportStaff("Ryan Mercer", "MD, Emergency medicine"), 2, [
		{ heading: "Assessment", text: "Fall from orthostasis and a UTI. CT head and neck negative. No longer orthostatic after a liter. Laceration closed. Walking with her cane, a little unsteady." },
		{ heading: "Plan", text: "Ceftriaxone, then cephalexin by mouth. Hold tamsulosin. PT this morning: home with home health if safe, otherwise a swing bed. Disposition and the visit's status to confirm with registration." },
	]),
	stayNote("r1-n2", "Nursing note", bridgeportStaff("Kelsey Morgan", "RN"), 5, [
		{ text: "Slept on and off. Staples clean and dry. To the bathroom with assist of 1, steady. Bed alarm on. Son called, coming this afternoon." },
	]),
	stayNote("r1-n3", "ED provider note", bridgeportStaff("Ryan Mercer", "MD, Emergency medicine"), 13.5, [
		{ heading: "History", text: "68-year-old woman, got up to the bathroom at night and fell, hit the back of her head. No loss of consciousness. Not on blood thinners. Burning with urination for 3 days." },
		{ heading: "Plan", text: "CT head and C-spine, urinalysis, orthostatic vitals, staple the laceration, liter of saline. Tetanus booster." },
	]),
];

const whitakerNotes: PatientNote[] = [
	stayNote("hah1-n1", "Hospital at home visit note", sidneyStaff("Erin Lowell", "RN"), 2.5, [
		{ text: "Morning visit. Weight 71.2 kg (73.3 on admission). BP 112/68, HR 78, SpO₂ 95% on room air. Ankles 1+ swelling, from 3+. Slept on two pillows. Furosemide 40 mg IV given. Labs drawn. Husband managing her pills well." },
	]),
	stayNote("hah1-n2", "Hospital at home progress note", sidneyStaff("Helen Foster", "MD, Hospital medicine"), 3.5, [
		{ heading: "Assessment", text: "Acute on chronic HFrEF, day 2 at home. Down 2.1 kg, less orthopnea. Creatinine 1.3 from 1.1, potassium 3.7: acceptable diuresis." },
		{ heading: "Plan", text: "Furosemide 40 mg IV twice a day today. Potassium chloride 20 mEq. Oral torsemide 40 mg tomorrow if weight falls another 0.5 kg. Daily BMP. Escalate to the hospital for SpO₂ under 90% or SBP under 90." },
	]),
	stayNote("hah1-n3", "Hospital at home admission note", sidneyStaff("Helen Foster", "MD, Hospital medicine"), 47, [
		{ heading: "History", text: "76-year-old woman with ischemic cardiomyopathy (EF 30%), AF and CKD 3a. 3 kg weight gain over a week after running out of torsemide. BNP 890. Chest X-ray: edema and small effusions." },
		{ heading: "Plan", text: "Admit to Hospital at home: IV furosemide twice a day by the program nurse, daily video visit, scale and cuff at home. Hold torsemide while on IV." },
	]),
];

// A hospital that takes Intercept's notes back (`writesBack`) shows it in its notes: some were written to its record, or
// failed to be. A note signed in the editor follows the same rule (`writeBack`).
const notesFor = (id: string, notes: PatientNote[]): PatientNotes => ({
	emr: sampleEhrFor(id),
	writeBack: notes.some((note) => note.status === "written-back" || note.status === "write-back-failed"),
	notes,
});

const sampleNotesByPatient: Record<string, PatientNotes> = {
	p1: notesFor("p1", sarahNotes),
	p30: notesFor("p30", sampleScenario5WalterNotes()),
	p15: notesFor("p15", hayesNotes),
	p16: notesFor("p16", ericksonNotes),
	p19: notesFor("p19", carlsonNotes),
	p20: notesFor("p20", hansenNotes),
	p25: notesFor("p25", petersonNotes),
	p26: notesFor("p26", lambertNotes),
	p27: notesFor("p27", jacobsNotes),
	p28: notesFor("p28", hughesNotes),
	p29: notesFor("p29", ramirezNotes),
	h1: notesFor("h1", brooksNotes),
	h2: notesFor("h2", fosterNotes),
	h3: notesFor("h3", simmonsNotes),
	h4: notesFor("h4", powellNotes),
	h5: notesFor("h5", longNotes),
	h6: notesFor("h6", baileyNotes),
	h7: notesFor("h7", grayNotes),
	h8: notesFor("h8", priceNotes),
	r1: notesFor("r1", wardNotes),
	hah1: notesFor("hah1", whitakerNotes),
	...Object.fromEntries(
		samplePatientBaseRecords
			.filter((record) => notesSpecs[record.id])
			.map((record) => [record.id, notesFor(record.id, buildNotes(record, notesSpecs[record.id]))]),
	),
};

// Dale Reynolds (`p21`, Scenario 2): the ED's notes when the hub consult is requested. Built when the scenario's first
// beat plays, so their times read from then.
const sampleScenario2Notes = (): PatientNote[] => {
	const alliance = "Alliance Community";
	return [
		{
			id: "p21-n1",
			type: "ED provider note",
			author: { name: "Brian Keller", role: "MD, Emergency medicine", organization: alliance },
			at: minutesAgo(5),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					heading: "History",
					text: "64-year-old rancher with severe COPD (GOLD 3) on 2 L home oxygen. Three days of worse breathlessness, cough and green sputum; out of oxygen for 4 days because he couldn't afford the refill. Uninsured. Brought in by ambulance through the storm.",
				},
				{
					heading: "Assessment",
					text: "Acute on chronic hypercapnic respiratory failure from a COPD exacerbation. ABG pH 7.24, PaCO₂ 78. Chest X-ray: hyperinflation, no pneumothorax. Alert, speaking in short phrases, using his neck muscles.",
				},
				{
					heading: "Plan",
					text: "BiPAP started, IPAP 12 / EPAP 5, FiO₂ 35% for SpO₂ 88–92%. Nebulizers, steroids, azithromycin. Requested the hub intensivist's consult. Transfer isn't possible tonight: air is grounded and the highway is closed.",
				},
			],
		},
		{
			id: "p21-n2",
			type: "Respiratory therapy note",
			author: { name: "Rachel Lindgren", role: "RRT", organization: alliance },
			at: minutesAgo(18),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					text: "BiPAP on with a full-face mask, IPAP 12, EPAP 5, FiO₂ 35%. Tolerating it. Leak under 20 L/min. Nebulizer in line. Will stay at the bedside for the first hour.",
				},
			],
		},
		{
			id: "p21-n3",
			type: "ED triage note",
			author: { name: "Megan Foster", role: "RN", organization: alliance },
			at: minutesAgo(40),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					text: "Arrived by ambulance on 2 L. SpO₂ 86%, RR 26, HR 104, BP 150/86, temp 37.4 °C. Tripod position, pursed lips, speaking in short phrases. Ran out of home oxygen 4 days ago. No insurance. ESI 2.",
				},
			],
		},
	];
};

// Rosa Medina (`p23`, Scenario 3): Sidney ED's notes when the sepsis screen fires. Built when the scenario's first beat
// plays, so their times read from then. Hospital notes, signed in Sidney's record (Meditech); none of them is an Intercept
// note, so there's nothing to write back. The nurse's note on the falling pressure is
// illustrative (the scenario only gives the reading, 5 min before the screen).
const sampleScenario3Notes = (): PatientNote[] => {
	const sidney = "Sidney Regional";
	return [
		{
			id: "p23-n1",
			type: "ED provider note",
			author: { name: "Jenna Collins", role: "NP, Hospital medicine", organization: sidney },
			at: minutesAgo(3),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					heading: "History",
					text: "58-year-old woman with type 2 diabetes on insulin (A1c 10.8%) and CKD stage 4 (baseline creatinine 2.4). Three days of dysuria and left flank pain, fevers and rigors since last night, vomiting this morning. Walked in with her daughter. Prefers Spanish; history taken with a medical interpreter. Sulfonamide allergy (rash).",
				},
				{
					heading: "Assessment",
					text: "Sepsis from left pyelonephritis, now hypotensive: BP 84/48 (MAP 60), HR 124, T 39.4 °C, RR 24, SpO₂ 95% on room air, alert. Lactate 3.8, WBC 18.6. Urinalysis nitrite positive, leukocyte esterase 3+, WBC over 50/hpf. Creatinine 2.6 from her baseline 2.4, eGFR 22; potassium 5.1, bicarbonate 17, glucose 390. Left CVA tenderness. Probable septic shock.",
				},
				{
					heading: "Plan",
					text: "Sepsis screen positive. Blood cultures ×2, then piperacillin-tazobactam 4.5 g IV, then 2.25 g every 6 h for her kidney function. Fluids by 500 mL boluses with reassessment after each, given CKD 4. No CT contrast; renal ultrasound instead. Hold amlodipine. Hub intensivist to review. Boarding in the ED: our inpatient unit is full.",
				},
			],
		},
		{
			id: "p23-n2",
			type: "Nursing note",
			author: { name: "Ashley Brooks", role: "RN", organization: sidney },
			at: minutesAgo(5),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					text: "BP down to 84/48 on recheck, HR 124, T 39.4 °C. Alert, says she feels worse, and her daughter says she's more tired. Second 18 g IV placed by Kristen. Jenna Collins, NP at the bedside.",
				},
			],
		},
		{
			id: "p23-n3",
			type: "ED triage note",
			author: { name: "Ashley Brooks", role: "RN", organization: sidney },
			at: minutesAgo(48),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					text: "Walk-in with her daughter. Dysuria and left flank pain for 3 days, fevers and rigors since last night, vomited this morning. BP 96/58, HR 112, T 39.0 °C, RR 22, SpO₂ 96% on room air. Alert. Diabetic on insulin, kidney disease. Prefers Spanish; daughter interpreting for triage only, medical interpreter requested. ESI 2.",
				},
			],
		},
	];
};

// Tyler Kessler (`p24`, Scenario 4): Bridgeport's notes, built when a beat plays so their times read from then. Hospital
// notes in Bridgeport's record (TruBridge), none of them Intercept's, and Bridgeport doesn't take Intercept notes back
// anyway. At 23:00 (`admission`): the ED physician's note with triage, the on-call APP's phone orders from home, and the
// night RN's admission note. At 07:30 (`noted`) the APP's history and physical joins them: it records the rationing as a
// structured social need (`fields`), not only in its text (step 5). The earlier notes sit 10 min further back then, as
// the night passes in seconds. Ryan Mercer, the ED physician, and the notes' wording are illustrative.
const sampleScenario4Notes = (stage: "admission" | "noted" = "admission"): PatientNote[] => {
	const bridgeport = "Bridgeport Valley";
	const back = stage === "noted" ? 10 : 0;
	const admission: PatientNote[] = [
		{
			id: "p24-n1",
			type: "Nursing admission note",
			author: { name: "Brittany Cole", role: "RN", organization: bridgeport },
			at: minutesAgo(back + 3),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					text: "Up from the ED to Med-Surg Bed 3. Drowsy but answers questions, oriented ×3. Deep, fast breathing, RR 30. HR 122, BP 98/58, SpO₂ 99% on room air. Second liter of saline running through an 18 g in the left forearm; second IV placed, 20 g right hand. No vomiting since the ondansetron. Fingerstick reads HI. Only RN on the inpatient side tonight.",
				},
			],
		},
		{
			id: "p24-n2",
			type: "Telephone orders",
			author: { name: "Derek Lawson", role: "PA-C", organization: bridgeport },
			at: minutesAgo(back + 14),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					text: "Called by Dr. Mercer from the ED; on call from home. Admit to Med-Surg, Bed 3, under my care, for severe DKA. The hub intensivist will start and supervise the DKA protocol tonight; I'll co-sign its orders. Hourly vitals, strict intake and output, nothing by mouth. I'll see him in the morning and write the history and physical.",
				},
			],
		},
		{
			id: "p24-n3",
			type: "ED provider note",
			author: { name: "Ryan Mercer", role: "MD, Emergency medicine", organization: bridgeport },
			at: minutesAgo(back + 15),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					heading: "History",
					text: "60-year-old man with type 1 diabetes since age 11. Out of his glargine for 2 days; says he's been making his insulin last since he lost his insurance. Vomiting since yesterday, belly pain, very thirsty. Walked in at 22:20. Triage: HR 116, BP 104/62, RR 24, SpO₂ 99% on room air, T 37.0 °C; meter glucose reads HI.",
				},
				{
					heading: "Assessment",
					text: "Severe DKA. Venous pH 7.08, bicarbonate 6, anion gap 28, beta-hydroxybutyrate 7.2, glucose 520, potassium 5.6, sodium 131, chloride 97, creatinine 1.4 (baseline 0.9), BUN 32. WBC 14.2, likely stress; lipase normal, no sign of infection. Kussmaul breathing at 30, alert and oriented.",
				},
				{
					heading: "Plan",
					text: "0.9% saline 1 L bolus, then 1 L/h. No insulin bolus. Ondansetron. Admitted to Med-Surg under Derek Lawson, PA-C, on call; the hub intensivist is asked to run the DKA protocol tonight. No ICU here, and one RN on the inpatient side.",
				},
			],
		},
	];
	if (stage === "admission") return admission;
	return [
		{
			id: "p24-n4",
			type: "History and physical",
			author: { name: "Derek Lawson", role: "PA-C", organization: bridgeport },
			at: minutesAgo(0),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					heading: "History of present illness",
					text: "60-year-old man with type 1 diabetes since age 11, on glargine 22 units at bedtime and lispro 4–8 units with meals. Works at a grain elevator. He lost Medicaid at redetermination in August, and since then he has been rationing his insulin because of the cost: skipping meal doses and cutting his glargine to make each pen last. He ran out of glargine 2 days ago, started vomiting yesterday and came to our ED last night. Last DKA admission 6 years ago. A1c 9.6% in April.",
				},
				{
					heading: "Hospital course",
					text: "Severe DKA on arrival: venous pH 7.08, bicarbonate 6, anion gap 28, glucose 520, potassium 5.6. DKA protocol started from the hub at 23:00, insulin 7 units/h. Potassium 3.1 at 03:00: insulin held 1 h with KCl 20 mEq/h IV. Glucose 238 at 05:00: D5 0.45% saline added, insulin 3.5 units/h. At the 06:00 check, glucose 182, gap 16, bicarbonate 15.",
				},
				{
					heading: "Assessment",
					text: "Severe DKA from missed insulin, improving on the protocol. The cause is cost-related insulin rationing after he lost his coverage. Prerenal acute kidney injury, improving with fluids.",
				},
				{
					heading: "Plan",
					text: "Continue the DKA protocol with hourly checks. When the gap closes and he's eating, glargine 22 units, his home dose, then stop the drip 1 to 2 h later. Financial counseling today for Medicaid re-enrollment, and an insulin-assistance program so he leaves with insulin he can afford. Diabetes educator visit at our rural health clinic after discharge.",
				},
			],
			fields: [
				{ label: "Social need", value: "Cost-related insulin rationing", code: "Z91.120" },
				{ label: "Coverage", value: "Lapsed: Medicaid ended at redetermination in August" },
			],
		},
		...admission,
	];
};

/* -------------------------------------------------------------------------- */
/* Scenario 5: Walter Pierce and Linda Shaw                                   */
/* -------------------------------------------------------------------------- */

// The AI drafts for Scenario 5's two encounters (step 6, "Documentation returned"): a Tele-ICU event note each, written
// by the AI from the data and the call, a draft until the clinician reviews, edits and signs it (PRD Patient details — Notes NTE-007). Its
// sections are the event note's template's, so the draft opens in them. Each says how many minutes of writing it saved
// the clinician (`scribe.minutesSaved`), for the shift's documentation counter: the time a clinician takes to write an
// event note like it by hand, illustrative until it's measured.
const sampleScenario5DocumentationMinutes = { walter: 18, linda: 24 };

/**
 * Walter Pierce's notes (Regional West, Epic, which takes Intercept notes back). Before the scenario (`base`): the hub's
 * progress note from yesterday evening, written back; his pulmonologist's progress note; his respiratory therapist's and
 * nurse's tonight. `drafted`: the AI's event note for the 03:10 desaturation, for Joanna Smith to sign. Built when a
 * beat plays, so the times read from then.
 */
function sampleScenario5WalterNotes({ drafted = false }: { drafted?: boolean } = {}): PatientNote[] {
	const regionalWest = "Regional West";
	const notes: PatientNote[] = [
		{
			id: "p30-n1",
			type: "Nursing note",
			author: { name: "Lauren Fisher", role: "RN", organization: regionalWest },
			at: minutesAgo(70),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					text: "Awake on propofol 15, nods to questions, follows commands. Suctioned twice this shift for moderate thick white secretions. SpO₂ 91–93% on FiO₂ 40%. Tube feeds at goal. Skin intact; turned every 2 h. Wife called at 21:00, updated.",
				},
			],
		},
		{
			id: "p30-n2",
			type: "Respiratory therapy note",
			author: { name: "Kevin Doyle", role: "RRT", organization: regionalWest },
			at: minutesAgo(180),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					text: "AC/VC 18, tidal volume 520, PEEP 5, FiO₂ 40%. Peak 32, plateau 22, no auto-PEEP on an expiratory hold. Albuterol and ipratropium in line; mild expiratory wheeze before, less after. Cuff pressure 26. Not ready for a breathing trial yet.",
				},
			],
		},
		{
			id: "p30-n3",
			type: "Tele-ICU progress note",
			author: { name: "Joanna Smith", role: "Intercept intensivist" },
			at: hoursAgo(8),
			origin: "intercept",
			status: "written-back",
			writtenBackAt: hoursAgo(8),
			sections: [
				{
					heading: "Assessment",
					text: "71-year-old man, ICU day 2, acute on chronic hypercapnic respiratory failure from a COPD exacerbation, likely viral; obesity with sleep apnea. Improving: PaCO₂ 82 → 58, FiO₂ 50 → 40%, PEEP 8 → 5. Awake on light propofol.",
				},
				{
					heading: "Plan",
					text: "Keep SpO₂ 88–92%. Nebulizers in line every 4 h, methylprednisolone 40 mg daily, azithromycin day 2 of 5. Lighten sedation; breathing trial when FiO₂ 40% and PEEP 5 hold overnight. CPAP after extubation.",
				},
			],
		},
		{
			id: "p30-n4",
			type: "Progress note",
			author: { name: "Neil Foster", role: "MD, Pulmonology", organization: regionalWest },
			at: hoursAgo(16),
			origin: "hospital",
			status: "signed",
			sections: [
				{ heading: "Assessment", text: "COPD exacerbation with hypercapnic respiratory failure, day 2 on the ventilator. Respiratory panel negative; procalcitonin 0.12." },
				{ heading: "Plan", text: "Continue steroids and azithromycin. Wean FiO₂ to 40%. Daily sedation pause. Discussed with his wife: full code." },
			],
		},
	];
	if (!drafted) return notes;
	return [
		{
			id: "p30-n5",
			type: "Tele-ICU event note",
			author: { name: "Joanna Smith", role: "Intercept intensivist" },
			at: minutesAgo(0),
			origin: "intercept",
			status: "draft",
			scribe: { sessionAt: minutesAgo(9), minutesSaved: sampleScenario5DocumentationMinutes.walter },
			sections: [
				{
					heading: "Issue",
					text: "Acute desaturation on the ventilator at 03:10: SpO₂ 92% → 86% over 20 min on FiO₂ 40%, RR 30 over the set 18, HR 118, BP 158/90. Peak pressure 48 from 32 with plateau 26 and auto-PEEP 9. Ranked first of two simultaneous Critical alerts on the network.",
				},
				{
					heading: "Camera / physical exam",
					text: "By camera with Lauren Fisher, RN and Kevin Doyle, RRT at the bedside: agitated, breathing against the ventilator, diffuse expiratory wheeze on both sides, equal chest rise. Thick plug suctioned from the tube. Tube at 24 cm at the lip, unchanged.",
				},
				{
					heading: "Assessment and plan",
					text: "Mucus plugging and bronchospasm with dynamic hyperinflation in severe COPD; no pneumothorax on chest X-ray, tube 4 cm above the carina. Suctioned; FiO₂ 60% briefly, now 45%. Rate 18 → 14, tidal volume 520 → 480, I:E 1:4: auto-PEEP 9 → 3, peak 34. Albuterol and ipratropium in line every 2 h for 6 h, then every 4 h; methylprednisolone 40 mg IV now, then every 12 h. Propofol 30, fentanyl 50 for the overbreathing. ABG pH 7.32, PaCO₂ 64, PaO₂ 68. SpO₂ 92%, NEWS2 10 → 5. Recheck the plateau and auto-PEEP in 1 h; call for a peak over 40 or SpO₂ under 88%.",
				},
				{ heading: "Discussed with", text: "Lauren Fisher, RN; Kevin Doyle, RRT. Dr. Foster to be updated at 07:00." },
			],
		},
		...notes,
	];
}

/**
 * Linda Shaw's notes (Sidney, Meditech, which takes Intercept notes back). At the alert: the ED triage note with her
 * NIHSS and the social need, and the APP's stroke code note. `lysed` and `transferred` add the nurse's thrombolysis
 * note; `transferred` the transfer note. `drafted`: the AI's event note for the stroke code, for Mark Sullivan, MD,
 * Intercept's backup intensivist who directed it, to sign. Built when a beat plays, so the times read from then.
 */
function sampleScenario5LindaNotes(stage: "alert" | "lysed" | "transferred" = "alert", { drafted = false }: { drafted?: boolean } = {}): PatientNote[] {
	const sidney = "Sidney Regional";
	const back = stage === "transferred" ? 12 : stage === "lysed" ? 8 : 0;
	const notes: PatientNote[] = [
		{
			id: "p31-n1",
			type: "ED provider note",
			author: { name: "Jenna Collins", role: "NP, Hospitalist", organization: sidney },
			at: minutesAgo(back + 2),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					heading: "History",
					text: "66-year-old woman with atrial fibrillation and hypertension. Her husband heard her fall getting up at 02:30; left arm and face weak, speech slurred. Stopped apixaban 4 months ago because she couldn't afford it. Ambulance to us, at the door 02:52.",
				},
				{
					heading: "Assessment",
					text: "Acute ischemic stroke, right hemisphere. NIHSS 9. CT head: no hemorrhage, ASPECTS 9, hyperdense right MCA. Glucose 128, INR 1.0, platelets 214. BP 192/104, atrial fibrillation 112. Inside the thrombolysis window until 07:00.",
				},
				{ heading: "Plan", text: "Stroke code. Labetalol for BP under 185/110. Hub consult for thrombolysis now." },
			],
		},
		{
			id: "p31-n2",
			type: "ED triage note",
			author: { name: "Ashley Brooks", role: "RN", organization: sidney },
			at: minutesAgo(back + 13),
			origin: "hospital",
			status: "signed",
			sections: [
				{
					text: "Left face droop, left arm drift, left leg weak, slurred speech, eyes to the right. NIHSS 9 at 02:58. Glucose 128. Last known well 02:30 (husband). Not on a blood thinner: stopped apixaban 4 months ago, cost. ESI 1.",
				},
			],
			fields: [{ label: "Social need", value: "Stopped apixaban because of cost", code: "Z91.120" }],
		},
	];
	const lysed: PatientNote[] =
		stage === "alert"
			? []
			: [
					{
						id: "p31-n3",
						type: "Nursing note",
						author: { name: "Ashley Brooks", role: "RN", organization: sidney },
						at: minutesAgo(stage === "transferred" ? 6 : 1),
						origin: "hospital",
						status: "signed",
						sections: [
							{
								text: "Labetalol 10 mg IV at 03:24, BP 176/98. Tenecteplase 18 mg IV push at 03:31, double-checked with Kristen Webb, RN. No bleeding, no angioedema. Neuro checks every 15 min: BP 184/100 at 03:47, over target, so labetalol 10 mg IV again, 172/94 at 03:57. NIHSS 6 at 04:15, the arm better. BP 172/94.",
							},
						],
					},
				];
	const transferred: PatientNote[] =
		stage === "transferred"
			? [
					{
						id: "p31-n4",
						type: "Transfer note",
						author: { name: "Jenna Collins", role: "NP, Hospitalist", organization: sidney },
						at: minutesAgo(1),
						origin: "hospital",
						status: "signed",
						sections: [
							{
								text: "Transferred by helicopter to Front Range Comprehensive Stroke Center, Denver, for thrombectomy of a right M1 occlusion, accepted by its neurointerventional team at 03:52. Door-out 04:38; door-in-door-out 1 h 46 min. Transfer packet sent ahead: images, NIHSS 9 and 6, tenecteplase 18 mg at 03:31, labs, medications. Husband driving to Denver.",
							},
						],
					},
				]
			: [];
	const all = [...transferred, ...lysed, ...notes];
	if (!drafted) return all;
	return [
		{
			id: "p31-n5",
			type: "Tele-ICU event note",
			author: { name: "Mark Sullivan", role: "Intercept backup intensivist" },
			at: minutesAgo(0),
			origin: "intercept",
			status: "draft",
			scribe: { sessionAt: minutesAgo(back + 7), minutesSaved: sampleScenario5DocumentationMinutes.linda },
			sections: [
				{
					heading: "Issue",
					text: "Stroke alert from Sidney's ED at 03:11, sent to Intercept's backup coverage at 03:12 while the hub intensivist was on another emergency; connected at 03:16. Acute left hemiparesis, NIHSS 9, last known well 02:30.",
				},
				{
					heading: "Camera / physical exam",
					text: "By camera with Ashley Brooks, RN and Jenna Collins, NP: awake, dysarthric, right gaze preference, left face droop, left arm drifts to the bed, left leg drifts. NIHSS 9 confirmed.",
				},
				{
					heading: "Assessment and plan",
					text: "Acute ischemic stroke, right MCA, in atrial fibrillation off apixaban for 4 months because of cost. CT: no hemorrhage, ASPECTS 9. No contraindication to thrombolysis. Labetalol 10 mg IV, BP 176/98; tenecteplase 18 mg IV (0.25 mg/kg) at 03:31, door-to-needle 39 min. BP 184/100 at the first check, under target again after a second labetalol 10 mg. CTA: right M1 occlusion, so transfer for thrombectomy: Front Range Comprehensive Stroke Center accepted at 03:52; helicopter, door-out 04:38, door-in-door-out 1 h 46 min. NIHSS 6 at 04:15. BP under 180/105 for 24 h, neuro checks every 15 min, no antithrombotics for 24 h. Anticoagulation she can afford before discharge.",
				},
				{ heading: "Discussed with", text: "Ashley Brooks, RN; Jenna Collins, NP; the patient and her husband; Front Range's neurointerventional team." },
			],
		},
		...all,
	];
}

export {
	sampleNotesByPatient,
	sampleScenario2Notes,
	sampleScenario3Notes,
	sampleScenario4Notes,
	sampleScenario5DocumentationMinutes,
	sampleScenario5LindaNotes,
	sampleScenario5WalterNotes,
};
