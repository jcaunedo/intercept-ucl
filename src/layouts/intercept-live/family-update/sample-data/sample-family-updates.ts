import { sampleFamilyContacts } from "../../sample-data/sample-family-contacts";
import type { PatientRecord } from "../../patient-details/patient-details";
import type { FamilyQuestion, FamilyUpdateDraft, FamilyUpdateSource } from "../family-update-store";

// What Intercept Live drafts for a patient's family from their record (PRD Family update FAM-031): plain language, under
// 120 words, who's writing, how they are, what changed and what the team did, what's next, and who to call. No values,
// no prognosis, no discharge dates, no sensitive history (a cost that stopped a medicine, a mental health diagnosis),
// no staff named but the sender. Every patient with a family contact has one, in step with their record's brief, so a
// draft never says what the chart doesn't. A patient whose record changes as their scenario plays has one draft per
// stage, picked by the brief's title (Margaret Hayes's by her clinical status); the first is the record before the
// scenario. The sender is the care team's signed-in clinician; the number is the hospital's nurses' station.

/** Each hospital's nurses' station, the number the update gives the family (fiction's 555-01xx range). */
const nursesStations: Record<string, string> = {
	"Chadron Memorial": "(308) 555-0100",
	"Sidney Regional": "(308) 555-0190",
	"Alliance Community": "(308) 555-0191",
	"Bridgeport Valley": "(308) 555-0192",
	"Regional West": "(308) 555-0193",
};

/** One draft: what's said after the greeting (how they are, what changed, what's next) and what it drew on. */
type DraftBody = {
	text: string;
	sources: string[];
	/** In place of "We'll let you know…" and the nurses' station, when that no longer fits (a patient transferred out). */
	closing?: string;
};

/** A patient's drafts: their hospital, then one draft, or one per brief title as their scenario plays. */
type PatientDrafts = { hospital: string; drafts: DraftBody | Record<string, DraftBody> };

const familyDrafts: Record<string, PatientDrafts> = {
	/* Sidney Regional ------------------------------------------------------------------------------------------------ */
	// Sarah Miller: septic shock from pneumonia, worsening (MAP 70 → 58 on more norepinephrine, lactate 4.1, ventilated).
	p1: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your wife is very sick tonight. The infection from her pneumonia is affecting her whole body and keeping her blood pressure low. She's on a breathing machine and a medicine that supports her blood pressure, and over the last couple of hours she has needed more of it. The team is with her and adjusting her treatment closely.",
			sources: ["MAP 70 → 58 mmHg, norepinephrine up to 0.22", "Lactate 4.1, nearly doubled", "Ventilated, SpO₂ 89% on FiO₂ 60%"],
		},
	},
	// Daniel Johnson: severe ARDS from influenza, low oxygen on high ventilator support, steady without pressors.
	p2: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your husband's lungs are still very inflamed from the flu, and the breathing machine is doing a lot of the work. His oxygen level has been lower than we'd like for the last little while, so the team is adjusting the machine to help him. His heart and blood pressure are steady.",
			sources: ["SpO₂ 82–86% for 20 min on FiO₂ 80%, PEEP 14", "P/F ratio 78", "No pressors"],
		},
	},
	// Linda Davis: septic shock from a urinary infection, improving on day 3. Her daughter is her healthcare proxy.
	p3: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your mother had a steady night and is slowly improving on day 3 of antibiotics for the infection that started in her urine and spread to her blood. She needs less of the medicine that supports her blood pressure, the signs of infection in her blood work are coming down, and her kidneys are a little better.",
			sources: ["Norepinephrine 0.10 → 0.08", "Lactate 1.6, WBC 18 → 14.1", "Creatinine 2.4, slightly better"],
		},
	},
	// Robert Thompson: cardiogenic shock after a heart attack, pressors rising, DNR with goals of care documented yesterday.
	p4: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your husband's heart is still very weak after his heart attack. In the last hour he has needed more of the medicine that keeps his blood pressure up, and his blood pressure is holding with it. His care follows the wishes recorded with his doctors yesterday, and the team is watching him closely.",
			sources: ["Norepinephrine 0.06 → 0.12, MAP 66", "Dobutamine unchanged at 5", "Goals of care documented yesterday"],
		},
	},
	// Emily Carter: status asthmaticus on BiPAP and continuous albuterol.
	p5: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your sister is still working hard to breathe with her asthma. She's had a mask that helps her breathe since last night, and she's getting breathing treatments continuously. The team is checking on her closely.",
			sources: ["On BiPAP since last night", "Continuous albuterol", "PaCO₂ 52 on the last blood gas"],
		},
	},
	// James Anderson: two days after hip surgery, confused overnight, hemoglobin falling.
	p6: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your father is two days out from his hip surgery. He's been confused overnight, so the team is keeping him safe and checking on him often. His blood count has dropped a little since surgery, and the team is following it closely.",
			sources: ["Post-op day 2, left hip hemiarthroplasty", "Confused overnight, bed exit alarm", "Hemoglobin 10.4 → 8.9"],
		},
	},
	// Susan Taylor: improving three days after bowel surgery, off oxygen; contact isolation for MRSA in her wound.
	p7: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your wife is improving, three days after her bowel surgery. The signs of infection in her blood work are coming down, and she's been breathing well without extra oxygen since this morning. Her wound has a germ that spreads by touch, so visitors wear a gown and gloves in her room.",
			sources: ["Post-op day 3, Hartmann's procedure", "WBC 16.8 → 12.1, lactate normal", "Off oxygen since this morning", "Contact isolation: MRSA in the wound swab"],
		},
	},
	// William Harris: aspiration pneumonia with sepsis, ventilated, lactate rising.
	p9: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your husband is on a breathing machine for the pneumonia in his lungs. His blood work shows the infection is still active, so the team is watching him closely for any sign it's getting worse and adjusting his breathing support.",
			sources: ["SpO₂ 91% on FiO₂ 50%", "Lactate 1.9 → 2.6", "Sepsis Sniffer tracking him"],
		},
	},
	// Patricia Moore: necrotizing infection of the thigh after surgery, pressors rising, CRRT for her kidneys.
	p10: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your wife had surgery to remove the infected tissue in her left thigh. Since then her blood pressure has been low, and she has needed more of the medicine that supports it. A machine is doing the work of her kidneys around the clock. The team is watching her closely.",
			sources: ["Debridement, left thigh", "MAP 61, norepinephrine 0.03 → 0.06", "Lactate 3.0, WBC 21.4", "CRRT running"],
		},
	},
	// Jennifer Clark: hypertensive emergency with PRES after a seizure at home; BP rising on nicardipine, no seizures since.
	p11: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your wife is on her second day with us after the seizure at home, which came from very high blood pressure. She hasn't had another seizure since starting her seizure medicine. Her blood pressure has crept up in the last hour, so the team is adjusting the medicine that brings it down.",
			sources: ["BP 148/88 → 162/96 on nicardipine", "No seizures since levetiracetam", "Day 2, hypertensive emergency with PRES"],
		},
	},
	// Grace Whitfield: two days after thrombectomy for a stroke, early swelling on CT, 3% saline; neuro checks unchanged.
	p12: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your mother is two days out from the procedure that removed the clot causing her stroke. Last night's scan showed some swelling in her brain, and she's getting a medicine through her IV to keep it down. Her neurological checks haven't changed overnight.",
			sources: ["Day 2 after thrombectomy, right MCA stroke", "Early swelling on CT, 3% saline, sodium 141", "Neuro checks unchanged overnight"],
		},
	},
	// Karen Bennett: new atrial fibrillation 6 h ago, rate controlled on diltiazem.
	p14: {
		hospital: "Sidney Regional",
		drafts: {
			text: "Your partner came in a few hours ago with a new fast, irregular heartbeat. A medicine has brought her heart rate down, and she's on a heart monitor. The team is running blood tests to look for the cause.",
			sources: ["New atrial fibrillation, admitted 6 h ago", "HR 88 on diltiazem", "TSH pending, magnesium 1.7"],
		},
	},

	/* Chadron Memorial ----------------------------------------------------------------------------------------------- */
	// Walter Erickson: pneumonia improving on day 3.
	p16: {
		hospital: "Chadron Memorial",
		drafts: {
			text: "Your husband's pneumonia is getting better on day 3 of antibiotics. He hasn't had a fever since yesterday afternoon, he needs less oxygen than before, and his blood work shows the infection is settling.",
			sources: ["No fever since yesterday afternoon", "Oxygen 3 → 2 L, SpO₂ 96%", "WBC 15.2 → 10.4", "NEWS2 2, down from 5"],
		},
	},
	// Linda Carlson: cellulitis improving on day 2 of IV cefazolin.
	p19: {
		hospital: "Chadron Memorial",
		drafts: {
			text: "Your wife's leg infection is improving on day 2 of IV antibiotics. The redness is shrinking, she hasn't had a fever since yesterday morning, and her blood work is back to normal.",
			sources: ["Redness inside the marked border", "No fever since yesterday morning", "WBC 13.8 → 9.6", "Day 2 of IV cefazolin"],
		},
	},
	// Robert Hansen: kidney injury from dehydration, improving; two home medicines on hold.
	p20: {
		hospital: "Chadron Memorial",
		drafts: {
			text: "Your husband's kidneys are recovering from the dehydration his stomach bug caused. He's getting fluids through his IV, he has been eating and drinking since last evening, and he hasn't vomited. Two of his home medicines are paused while his kidneys recover.",
			sources: ["Creatinine 2.3 → 1.4", "Eating and drinking since last evening", "Lisinopril and metformin on hold"],
		},
	},

	/* Alliance Community --------------------------------------------------------------------------------------------- */
	// Lucía Ortega: a day after bowel surgery, in pain when breathing deeply, PCA increased, score rising. Her husband reads
	// Spanish best; the draft is in English until FAM-OD-04 settles drafting in the contact's language.
	p17: {
		hospital: "Alliance Community",
		drafts: {
			text: "Your wife is one day out from surgery on her bowel. She's in pain when she breathes deeply, so her pain medicine was increased an hour ago. Her heart rate and breathing are a little fast, and the team is checking on her more often.",
			sources: ["Post-op day 1, small bowel resection", "NEWS2 6, up from 4: RR 21, HR 104", "PCA increased 1 h ago"],
		},
	},
	// Carol Jensen: a day after hip surgery, recovering; stood with physical therapy this morning.
	p22: {
		hospital: "Alliance Community",
		drafts: {
			text: "Your mother is recovering one day after her hip surgery. She stood at the bedside with the physical therapist this morning. Her blood count is a little lower after surgery, her wound looks good, and the team is keeping an eye on both.",
			sources: ["Post-op day 1, right hip hemiarthroplasty", "Stood with physical therapy this morning", "Hemoglobin 11.8 → 9.4, no bleeding at the wound"],
		},
	},
	// Dale Reynolds (Scenario 2): on BiPAP for a COPD flare; then the NIV works and he stays at Alliance. His wife is at the
	// bedside during the video consult.
	p21: {
		hospital: "Alliance Community",
		drafts: {
			"COPD exacerbation, out of home oxygen": {
				text: "Your husband's COPD has flared up badly, and his lungs aren't clearing the air well. He's on a mask that helps him breathe, and the team is with him now, watching closely to see how he responds.",
				sources: ["pH 7.24, PaCO₂ 78 on arrival", "BiPAP for 20 min, SpO₂ 88%", "NEWS2 7, up from 6"],
			},
			"NIV is working": {
				text: "Your husband is responding well to the mask that helps him breathe. He's more alert, breathing more easily and talking in full sentences again. He's staying at Alliance in a monitored bed, without a breathing tube or a transfer, and we're watching him closely.",
				sources: ["pH 7.24 → 7.31, PaCO₂ 78 → 64", "RR 21, HR 96, SpO₂ 91% on BiPAP", "Both checkpoints passed: stays at Alliance"],
			},
		},
	},

	/* Bridgeport Valley ---------------------------------------------------------------------------------------------- */
	// Gary Peterson: diverticulitis improving on day 2.
	p25: {
		hospital: "Bridgeport Valley",
		drafts: {
			text: "Your husband is improving on day 2 of IV antibiotics for the infection in his bowel. His pain is much better, he hasn't had a fever since yesterday afternoon, and he's drinking clear liquids.",
			sources: ["Pain 7/10 → 3/10", "No fever since yesterday afternoon", "WBC 15.6 → 11.2", "Tolerating clear liquids"],
		},
	},
	// Dorothy Lambert: influenza with viral pneumonia, slightly better; her daughter checks on her daily.
	p26: {
		hospital: "Bridgeport Valley",
		drafts: {
			text: "Your mother has the flu with pneumonia, and she's a little better than when she arrived. Her fever broke overnight, she's on a flu medicine and a little oxygen, and she's drinking with encouragement, though not eating much yet.",
			sources: ["Day 1 of oseltamivir", "Fever broke overnight", "SpO₂ 94% on 2 L", "NEWS2 5, down from 6"],
		},
	},
	// Harold Jacobs: rehab after a knee replacement, on track; home once he manages his steps (no date in the draft).
	p27: {
		hospital: "Bridgeport Valley",
		drafts: {
			text: "Your husband is doing well in rehab after his knee replacement. He's walking with a walker, his knee bends further each day, and his pain is under control. The team is working with him on the steps at your door so he's ready for home.",
			sources: ["Walking 120 feet with a walker", "Knee bending to 85°", "Pain 2–4/10"],
		},
	},
	// Brenda Hughes: observation for an upper GI bleed, hemoglobin holding, nothing by mouth before an endoscopy.
	p28: {
		hospital: "Bridgeport Valley",
		drafts: {
			text: "Your wife is being watched for bleeding from her stomach, likely from the ibuprofen she took for her back. Her blood count has held steady since she arrived, and she's had no more bleeding. She isn't eating for now, until a scope of her stomach.",
			sources: ["Hemoglobin 10.9 → 10.6, holding", "No black stools since arrival", "Nothing by mouth for an upper endoscopy"],
		},
	},
	// Sofia Ramirez: asthma attack in the ED, improving; watched 1 more hour (no promise of going home in the draft).
	p29: {
		hospital: "Bridgeport Valley",
		drafts: {
			text: "Your wife came to the emergency room with an asthma attack after a cold, and she's improving. After breathing treatments and a steroid, she's breathing more easily without extra oxygen. The team is watching her for another hour to make sure it holds.",
			sources: ["Peak flow 38% → 62% of her best", "SpO₂ 96% on room air", "Observing 1 more hour"],
		},
	},
	// Tyler Kessler (Scenario 4): severe DKA, then 6 h into the protocol, then the gap closed and back on his own insulin.
	// His sister is his contact; why he ran short of insulin is his to tell.
	p24: {
		hospital: "Bridgeport Valley",
		drafts: {
			"Ketoacidosis after rationing insulin": {
				text: "Your brother is very sick from his diabetes: without enough insulin, acid has built up in his blood, and he has been vomiting and is dehydrated. He's getting IV fluids now, and the team is setting up the treatment that brings his sugar and blood acid back to normal, with checks every hour.",
				sources: ["pH 7.08, bicarbonate 6, glucose 520", "Second liter of saline", "DKA pathway suggested"],
			},
			"DKA protocol, 6 hours in": {
				text: "Your brother is responding well, six hours into treatment for his diabetes emergency. His blood sugar is down, and the acid in his blood is clearing. His potassium dipped once overnight and was corrected. His nurse checks on him every hour.",
				sources: ["Glucose 520 → 238", "Anion gap 17, bicarbonate 14", "Potassium 3.1, now 3.9"],
			},
			"Anion gap closed, back on home insulin": {
				text: "Your brother is out of his diabetes emergency. His blood is back to normal, he ate lunch, and he's back on his usual insulin shots. His kidneys are back to normal too. He's staying at Bridgeport, and the team is planning what he'll need when he goes home.",
				sources: ["Anion gap closed at hour 13", "Glargine, his home dose, with lunch", "Creatinine 0.9, his baseline"],
			},
		},
	},

	/* Regional West -------------------------------------------------------------------------------------------------- */
	// Walter Pierce (Scenario 5): day 2 on the ventilator for a COPD flare; desaturates at 03:10; the plug is cleared.
	p30: {
		hospital: "Regional West",
		drafts: {
			"Holding on the ventilator, day 2": {
				text: "Your husband is on his second day on the breathing machine for his COPD flare-up. His breathing numbers are improving, and he's awake on light sedation, nodding to answer questions. He's on steroids and antibiotics, and his breathing treatments go in through the machine.",
				sources: ["PaCO₂ 82 → 58, pH 7.36", "SpO₂ 92% on FiO₂ 40%", "Awake on light propofol", "Day 2 of methylprednisolone and azithromycin"],
			},
			"Desaturating on the ventilator": {
				text: "Your husband is having a harder time getting air: his oxygen level dropped in the last few minutes while on the breathing machine, likely from mucus or tight airways. His nurse and the team are with him now, treating it.",
				sources: ["SpO₂ 92% → 86% on FiO₂ 40%", "Peak pressure 32 → 48, auto-PEEP 9", "Wheezing on both sides"],
			},
			"Plug cleared, air trapping down": {
				text: "Your husband had a harder time breathing tonight: a thick plug of mucus was blocking his airway. His nurse and respiratory therapist cleared it, and with breathing treatments and a steroid his oxygen is back where it was. The team adjusted his breathing machine and is watching him closely.",
				sources: ["Plug suctioned, albuterol and ipratropium", "SpO₂ back to 92%", "No pneumothorax on chest X-ray"],
			},
		},
	},

	/* Sidney Regional: the scenarios' ED --------------------------------------------------------------------------- */
	// Rosa Medina (Scenario 3): possible urosepsis, then the bundle, then lactate cleared, then out of shock and admitted.
	// Her daughter, who brought her in, speaks English.
	p23: {
		hospital: "Sidney Regional",
		drafts: {
			"Possible urosepsis, blood pressure falling": {
				text: "Your mother is very sick with what looks like a kidney infection that has spread to her blood, and her blood pressure is low. The team is with her now, deciding on treatment, with every dose adjusted for her kidneys. We're watching her closely.",
				sources: ["BP 84/48, HR 124, T 39.4 °C", "Lactate 3.8, WBC 18.6", "Urinalysis positive", "CKD stage 4: renal dosing"],
			},
			"Responding to the sepsis bundle": {
				text: "Your mother is responding to treatment for the infection that spread from her kidney to her blood. She has had antibiotics, IV fluids and a medicine that supports her blood pressure, and her blood pressure is better. Her sugar is coming down on an insulin drip.",
				sources: ["Piperacillin-tazobactam, renal dose", "2,000 mL lactated Ringer's", "Norepinephrine 0.08, MAP 67", "Lactate 3.8 → 2.6"],
			},
			"Bundle done, lactate cleared": {
				text: "Your mother continues to improve. Her blood pressure is holding on a smaller dose of the medicine that supports it, her fever is coming down, and her blood work shows the infection is responding to the antibiotics. She's still in the emergency department, waiting for a bed.",
				sources: ["Lactate cleared to 1.6", "Norepinephrine weaned to 0.04", "T 37.8 °C", "Boarding in the ED"],
			},
			"Out of shock by morning": {
				text: "Your mother is much better this morning. She no longer needs the medicine for her blood pressure, and her kidneys are back to where they usually are. The blood test found the germ causing the infection, and her antibiotics continue. A bed opened, so she's moving to Sidney's inpatient unit.",
				sources: ["Off norepinephrine for 1 h, MAP 83", "Blood cultures: E. coli", "Creatinine 2.5, near her baseline", "Admitted to the inpatient unit"],
			},
		},
	},
	// Linda Shaw (Scenario 5): a stroke in the thrombolysis window, then tenecteplase and a large clot on CTA, then flown to
	// Denver. Her daughter, the emergency contact on her face sheet; the cost behind stopping apixaban stays out.
	p31: {
		hospital: "Sidney Regional",
		drafts: {
			"Acute stroke, inside the thrombolysis window": {
				text: "Your mother came into the emergency department tonight with signs of a stroke: weakness on her left side and slurred speech. The scan shows no bleeding in her brain. The team is bringing her blood pressure down now so she can have a medicine that breaks up the clot.",
				sources: ["Left-sided weakness, slurred speech, NIHSS 9", "CT head: no bleeding", "BP 192/104, over 185"],
			},
			"Thrombolysed; large-vessel occlusion on CTA": {
				text: "Your mother received a clot-busting medicine for her stroke, and her weakness has improved a little since. A second scan shows a large clot that needs a procedure to remove it, which Sidney doesn't do, so the team is arranging her transfer to a stroke center. Her nurses check on her every 15 minutes.",
				sources: ["Tenecteplase at 03:31", "CTA: right M1 occlusion", "NIHSS 9 → 6", "Neuro checks every 15 min"],
			},
			"Flown to Denver for thrombectomy": {
				text: "Your mother left Sidney by helicopter for Front Range Comprehensive Stroke Center in Denver, where a team can remove the clot. Her records and scans went ahead of her, and the stroke center's team is caring for her now.",
				sources: ["Left by helicopter at 04:38", "Transfer packet sent with the images"],
				closing:
					"The stroke center will keep you updated from here. For questions about her time at Sidney, call the nurses' station at (308) 555-0190.",
			},
		},
	},
};

// Margaret Hayes (Scenarios 1 and 6), by her clinical status as Scenario 1 plays: before the alert, holding but needing
// more oxygen (2 L on admission, 4 L now; NEWS2 5, up from 4); during it (01:40), breathing harder with the pathway
// undecided; after the resolution (06:00), kept at Chadron with both checkpoints passed.
const hayesDrafts: Record<"steady" | "worse" | "better", DraftBody> = {
	steady: {
		text: "Your mother came in yesterday with extra fluid from her heart failure. She's getting medicine through her IV to clear it. Over the last few hours she has needed more oxygen to breathe comfortably, so the team is keeping a close eye on her breathing.",
		sources: [
			"Admitted with heart failure, on IV furosemide",
			"Oxygen up from 2 to 4 L by nasal cannula",
			"NEWS2 5, up from 4 on admission",
			"Fluid balance +1.8 L in 48 h",
		],
	},
	worse: {
		text: "Your mother is having a harder time breathing tonight: extra fluid has built up in her lungs. She's getting more oxygen, and the team is with her now, deciding on treatment to clear the fluid. We're watching her closely.",
		sources: ["Critical alert: breathing harder, NEWS2 10", "Oxygen up from 2 to 4 L overnight", "Fluid balance +1.8 L in 48 h"],
	},
	better: {
		text: "Your mother had a hard night with her breathing: extra fluid built up in her lungs. We used a mask that helps her breathe and a stronger medicine to clear the fluid, and she's responding well. By 6 this morning she was breathing more easily and needed less oxygen. She's staying at Chadron, close to home, and we're watching her closely.",
		sources: [
			"Critical alert: breathing harder, NEWS2 10",
			"Heart failure pathway: BiPAP and IV furosemide",
			"Kept at Chadron: both checkpoints passed",
			"RR 20, SpO₂ 95% on 2 L, NEWS2 3",
		],
	},
};

/**
 * Who's writing, from the care team's signed-in clinician: "Dr. Joanna Smith, the critical care doctor" for an
 * intensivist, the name and "on the critical care team" otherwise; Joanna Smith when the record has no team.
 */
function writer(record?: PatientRecord): { from: string; introduction: string } {
	const you = record?.careTeam?.find((member) => member.you);
	if (!you || /intensivist/i.test(you.role)) {
		const from = `Dr. ${you?.name ?? "Joanna Smith"}`;
		return { from, introduction: `${from}, the critical care doctor` };
	}
	return { from: you.name, introduction: `${you.name}, on the critical care team` };
}

/** The draft as the family reads it: the greeting and who's writing, the body, then who to call. */
function composeDraft(patientId: string, hospital: string, body: DraftBody, record?: PatientRecord): FamilyUpdateDraft {
	// By name with one contact; with several, no name, so it reads right whoever the clinician picks.
	const contacts = sampleFamilyContacts[patientId] ?? [];
	const hello = contacts.length === 1 ? `Hi ${contacts[0].name.split(" ")[0]}` : "Hi";
	const callNumber = nursesStations[hospital] ?? "";
	const { from, introduction } = writer(record);
	const greeting = `${hello}, this is ${introduction} working with the nurses at ${hospital}.`;
	const closing =
		body.closing ??
		`We'll let you know if anything changes. If you have questions, call the nurses' station at ${callNumber}.`;
	const sources: FamilyUpdateSource[] = body.sources.map((label) => ({ label }));
	return { text: `${greeting} ${body.text} ${closing}`, sources, from, hospital, callNumber };
}

/**
 * Intercept Live's draft for a patient's family, from their record as it stands: each patient with a contact has one,
 * in step with their brief. None for a patient without a contact (No contact), or whose record has nothing to draft from.
 */
function sampleDraftFamilyUpdate(patientId: string, record?: PatientRecord): FamilyUpdateDraft | undefined {
	if (patientId === "p15") {
		const status = record?.clinicalStatus?.status;
		const stage = status === "improving" ? "better" : status === "deteriorating" ? "worse" : "steady";
		return composeDraft(patientId, "Chadron Memorial", hayesDrafts[stage], record);
	}
	const patient = familyDrafts[patientId];
	if (!patient || !sampleFamilyContacts[patientId]?.length) return undefined;
	const { drafts } = patient;
	// One draft, or the stage the record is at by its brief's title; the first stage until the scenario starts.
	const body =
		"text" in drafts
			? (drafts as DraftBody)
			: ((record?.brief?.title ? (drafts as Record<string, DraftBody>)[record.brief.title] : undefined) ??
				Object.values(drafts)[0]);
	return composeDraft(patientId, patient.hospital, body, record);
}

/**
 * Messages the family sent from their link before the app opened (FAM-021), each waiting in the Inbox as a Family
 * message: Karen Hayes, who hasn't heard anything since her mother was admitted (FAM-UC-02; her draft answers it).
 */
const sampleFamilyQuestions: FamilyQuestion[] = [
	{
		id: "family-question-p15-1",
		patientId: "p15",
		patientName: "Margaret Hayes",
		from: "Karen Hayes",
		relationship: "daughter",
		text: "How is Mom doing? I haven't heard anything since she was admitted.",
		at: Date.now() - 35 * 60_000,
	},
];

/** All of it for a layout's `familyUpdates`: each patient's contacts, Intercept Live's drafts and the family's messages. */
const sampleFamilyUpdates = {
	familyContacts: sampleFamilyContacts,
	draftFamilyUpdate: sampleDraftFamilyUpdate,
	questions: sampleFamilyQuestions,
};

export { sampleDraftFamilyUpdate, sampleFamilyQuestions, sampleFamilyUpdates };
