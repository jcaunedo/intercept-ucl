import type { ChartProblemStatus } from "../sections/chart-section";

// Synthetic data (PRD Patient details — Chart): the parts of each patient's hospital record the Chart tab shows beyond
// `sample-chart.ts`: the stay's one-line headline, family history, functional baseline, immunizations, implanted
// devices and the main condition's key facts. Each agrees with the patient's story: their problems, surgical history,
// orders (weight bearing, isolation, therapy) and admission summary. Devices come from the surgical history (a hip
// replacement leaves a prosthesis, cataract surgery lens implants). Every date is relative or a year, so the samples
// never age. Keyed by patient id, the scenario arrivals (p21, p23, p24, p31) included.

type ChartBackground = {
	/** The stay in one line, e.g. "Left hip fracture following a fall at home." */
	headline: string;
	/** Hours since the operation the stay is about, for "Postoperative day 2" (its surgical history's day follows). */
	surgeryHours?: number;
	/** In the emergency department, not admitted: "Arrived …" in place of "Admitted …". */
	emergencyDepartment?: boolean;
	/** "Relative · condition", e.g. "Father · Parkinson's disease". */
	family: string[];
	/** How the patient managed before this illness: mobility, daily activities, medication management, cognition. */
	baseline: [label: string, value: string][];
	/** Vaccine and when: a month and year, a year, or "Not this season". */
	immunizations: [vaccine: string, when: string][];
	/** What's implanted, and since when. */
	devices: [device: string, since: string][];
	/** The main condition's key facts, for whoever takes over. */
	condition: { name: string; items: [label: string, value: string][] };
	/**
	 * Problems whose clinical status isn't Active, by name: the status now and each change after it was noted, oldest
	 * first, in hours ago.
	 */
	problemChanges?: Record<string, { status: ChartProblemStatus; at: number; by?: string }[]>;
};

const independent: [string, string][] = [
	["Mobility", "Independent, no aids"],
	["Daily activities", "Independent"],
	["Medication management", "Independent"],
	["Cognition", "No impairment"],
];

const working: [string, string][] = [
	["Mobility", "Independent, no aids"],
	["Daily activities", "Independent; works full time"],
	["Medication management", "Independent"],
	["Cognition", "No impairment"],
];

const sampleChartBackground: Record<string, ChartBackground> = {
	p1: {
		headline: "Septic shock from right lower lobe pneumonia.",
		family: ["Mother · type 2 diabetes, hypertension", "Father · coronary artery disease", "Sister · asthma"],
		baseline: working,
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Pneumococcal (PCV20)", "2023"],
			["Tdap", "2020"],
		],
		devices: [],
		condition: {
			name: "Septic shock",
			items: [
				["Source", "Right lower lobe pneumonia"],
				["Vasopressors", "Norepinephrine and vasopressin"],
				["Ventilation", "Lung-protective, 6 mL/kg; prone if P/F under 150"],
			],
		},
	},
	p2: {
		headline: "Severe ARDS from influenza A pneumonia.",
		family: ["Father · hypertension, stroke at 74", "Brother · type 2 diabetes"],
		baseline: working,
		immunizations: [
			["Influenza", "Not this season"],
			["COVID-19", "2024"],
			["Tdap", "2019"],
		],
		devices: [],
		condition: {
			name: "Severe ARDS",
			items: [
				["Ventilation", "AC/VC, tidal volume 450 mL, PEEP 14, FiO₂ 80%"],
				["Prone positioning", "16 h a day"],
				["Paralysis", "Cisatracurium infusion"],
			],
		},
	},
	p3: {
		headline: "Septic shock from an E. coli urinary tract infection.",
		family: ["Mother · chronic kidney disease", "Brother · atrial fibrillation"],
		baseline: [
			["Mobility", "Independent, no aids"],
			["Daily activities", "Independent; lives alone"],
			["Medication management", "Independent; uses a pill organizer"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Pneumococcal (PCV20)", "2024"],
			["Shingles (Shingrix)", "2022"],
		],
		devices: [["Right hip prosthesis", "2021"]],
		condition: {
			name: "Urosepsis",
			items: [
				["Organism", "E. coli, in blood and urine"],
				["Vasopressors", "Norepinephrine, weaning"],
				["Kidneys", "Stage 2 acute kidney injury on CKD stage 3"],
			],
		},
	},
	p4: {
		headline: "Cardiogenic shock after an NSTEMI.",
		family: ["Father · heart attack at 58", "Mother · type 2 diabetes"],
		baseline: [
			["Mobility", "Walks unaided; breathless after one block"],
			["Daily activities", "Independent"],
			["Medication management", "His wife sets up a weekly pill box"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Pneumococcal (PCV20)", "2023"],
		],
		devices: [
			["Coronary stent, circumflex", "This admission"],
			["Coronary stent, LAD", "2019"],
		],
		condition: {
			name: "Cardiogenic shock",
			items: [
				["Ejection fraction", "25%"],
				["Support", "Dobutamine and norepinephrine"],
				["Culprit vessel", "Circumflex, stented this admission"],
			],
		},
	},
	p5: {
		headline: "Status asthmaticus, on BiPAP.",
		family: ["Mother · asthma", "Sister · eczema, allergic rhinitis"],
		baseline: working,
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Pneumococcal (PCV20)", "2021"],
		],
		devices: [],
		condition: {
			name: "Status asthmaticus",
			items: [
				["Support", "BiPAP and continuous albuterol"],
				["Last blood gas", "Hypercapnia"],
				["Potassium", "Low, from the albuterol"],
			],
		},
	},
	p6: {
		headline: "Left hip fracture following a fall at home.",
		surgeryHours: 54,
		family: ["Father · Parkinson's disease", "Mother · osteoporosis, hip fracture at 84"],
		baseline: [
			["Mobility", "Walks with a cane at home"],
			["Daily activities", "Needs help bathing; his son assists"],
			["Medication management", "Assisted by his son"],
			["Cognition", "Mild cognitive impairment; oriented at home"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Pneumococcal (PCV20)", "2022"],
			["Shingles (Shingrix)", "2021"],
		],
		devices: [
			["Left hip prosthesis, cemented hemiarthroplasty", "This admission"],
			["Intraocular lens implant", "2018"],
		],
		condition: {
			name: "Hip fracture",
			items: [
				["Weight bearing", "As tolerated, left leg"],
				["Hip precautions", "Posterior"],
				["Delirium screen", "CAM-ICU every shift"],
			],
		},
		// The delirium cleared on day 1 and came back overnight; the sodium recovered, then fell again this morning.
		problemChanges: {
			"Postoperative delirium": [
				{ status: "resolved", at: 26 },
				{ status: "recurrence", at: 10 },
			],
			Hyponatremia: [
				{ status: "remission", at: 18 },
				{ status: "relapse", at: 4 },
			],
		},
	},
	p7: {
		headline: "Perforated sigmoid diverticulitis, after a Hartmann's procedure.",
		surgeryHours: 141,
		family: ["Mother · hypothyroidism", "Father · colon cancer at 72"],
		baseline: working,
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Tdap", "2022"],
		],
		devices: [],
		condition: {
			name: "Colostomy",
			items: [
				["Stoma", "End colostomy, left lower quadrant"],
				["Ostomy care", "Twice a day, with the wound"],
				["Reversal", "Planned in 3 to 6 months"],
			],
		},
	},
	p8: {
		headline: "Upper GI bleed from a duodenal ulcer, clipped.",
		family: ["Father · alcohol use disorder, cirrhosis", "Mother · hypertension"],
		baseline: working,
		immunizations: [
			["Influenza", "Not this season"],
			["Tdap", "2016"],
		],
		devices: [["Endoscopic clips, duodenal ulcer", "This admission"]],
		condition: {
			name: "Upper GI bleed",
			items: [
				["Endoscopy", "Duodenal ulcer, clipped"],
				["Transfusions", "1 unit of red cells"],
				["Withdrawal watch", "CIWA every 4 h; last drink 2 days ago"],
			],
		},
	},
	p9: {
		headline: "Aspiration pneumonia with sepsis, on the ventilator.",
		family: ["Father · stroke at 68", "Brother · COPD"],
		baseline: [
			["Mobility", "Wheelchair since the stroke; transfers with one assist"],
			["Daily activities", "Needs help with most; nursing facility"],
			["Medication management", "Given by the nursing facility's staff"],
			["Cognition", "Mild word-finding difficulty since the stroke"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Pneumococcal (PCV20)", "2024"],
		],
		devices: [["Carotid patch, from the endarterectomy", "2024"]],
		condition: {
			name: "Dysphagia",
			items: [
				["Diet before admission", "Pureed, thickened liquids"],
				["Swallow study", "2024, aspiration with thin liquids"],
				["Aspiration precautions", "Head of bed 30° or more"],
			],
		},
	},
	p10: {
		headline: "Necrotizing soft tissue infection of the left thigh, after debridement.",
		surgeryHours: 26,
		family: ["Mother · type 2 diabetes, kidney failure", "Father · peripheral artery disease"],
		baseline: [
			["Mobility", "Walks with a walker"],
			["Daily activities", "Independent; her husband drives her to dialysis"],
			["Medication management", "Independent; her husband picks up the prescriptions"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["Hepatitis B", "Series complete, 2019"],
			["Pneumococcal (PCV20)", "2022"],
		],
		devices: [
			["Left arm AV fistula", "2019"],
			["Right femoral-popliteal bypass graft", "2021"],
		],
		condition: {
			name: "Dialysis",
			items: [
				["Schedule", "Monday, Wednesday and Friday"],
				["Access", "Left arm AV fistula"],
				["Now", "CRRT in the SICU"],
			],
		},
	},
	p11: {
		headline: "Hypertensive emergency with PRES, after a seizure at home.",
		family: ["Mother · hypertension, stroke", "Sister · type 2 diabetes"],
		baseline: independent,
		immunizations: [
			["Influenza", "Not this season"],
			["COVID-19", "2025"],
			["Pneumococcal (PCV20)", "2023"],
		],
		devices: [],
		condition: {
			name: "PRES",
			items: [
				["Blood pressure goal", "SBP 140–160 mmHg"],
				["Seizures", "None since admission, on levetiracetam"],
				["Neuro checks", "Every hour"],
			],
		},
	},
	p12: {
		headline: "Right MCA stroke, after thrombectomy.",
		family: ["Mother · stroke at 80", "Brother · atrial fibrillation"],
		baseline: [
			["Mobility", "Walks with a cane"],
			["Daily activities", "Independent; her daughter helps with shopping"],
			["Medication management", "Her daughter sets up a weekly pill box"],
			["Cognition", "No impairment before the stroke"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["Pneumococcal (PCV20)", "2021"],
			["Shingles (Shingrix)", "2020"],
		],
		devices: [["Left knee prosthesis", "2009"]],
		condition: {
			name: "Stroke",
			items: [
				["Treatment", "Thrombectomy, right MCA, this admission"],
				["Swelling", "Early, on 3% saline"],
				["Swallow", "Failed screen; nothing by mouth"],
			],
		},
	},
	p13: {
		headline: "Cardiogenic shock after an anterior STEMI, on VA-ECMO.",
		family: ["Father · heart attack at 55", "Brother · high cholesterol"],
		baseline: working,
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "2025"],
			["Tdap", "2018"],
		],
		devices: [["Coronary stent, proximal LAD", "This admission"]],
		condition: {
			name: "VA-ECMO",
			items: [
				["Flow", "3.8 L/min, sweep 3 L/min"],
				["Cannulation", "Right femoral"],
				["Limb checks", "Distal perfusion every hour"],
			],
		},
	},
	p14: {
		headline: "New atrial fibrillation with a fast heart rate.",
		family: ["Father · atrial fibrillation", "Mother · thyroid disease"],
		baseline: working,
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
		],
		devices: [],
		condition: {
			name: "Atrial fibrillation",
			items: [
				["Rate control", "Diltiazem"],
				["Stroke risk", "CHA₂DS₂-VASc 2 (hypertension, female)"],
				["Thyroid", "TSH pending"],
			],
		},
	},
	p15: {
		headline: "Acute on chronic heart failure, fluid overloaded.",
		family: ["Mother · heart failure", "Father · type 2 diabetes"],
		baseline: [
			["Mobility", "Walks unaided; breathless after half a block"],
			["Daily activities", "Independent; lives alone and drives"],
			["Medication management", "Independent; uses a pill organizer"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Pneumococcal (PCV20)", "2022"],
		],
		devices: [["Right knee prosthesis", "2020"]],
		condition: {
			name: "Heart failure",
			items: [
				["Ejection fraction", "25%"],
				["Diuretic", "IV furosemide"],
				["Daily weight", "Before breakfast, same scale"],
			],
		},
	},
	p16: {
		headline: "Right lower lobe pneumonia, improving.",
		family: ["Father · COPD", "Mother · hip fracture at 88"],
		baseline: [
			["Mobility", "Walks with a walker"],
			["Daily activities", "Independent; lives with his wife on their ranch"],
			["Medication management", "Assisted by his wife"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["Pneumococcal (PCV20)", "2020"],
			["Shingles (Shingrix)", "2019"],
		],
		devices: [["Left hip prosthesis", "2017"]],
		condition: {
			name: "Pneumonia",
			items: [
				["Oxygen", "Weaning"],
				["Fever", "None in 24 h"],
			],
		},
	},
	p17: {
		headline: "Adhesive small bowel obstruction, after resection.",
		surgeryHours: 16,
		family: ["Mother · hypertension", "Father · stomach ulcers"],
		baseline: [
			["Mobility", "Independent; knee pain on stairs"],
			["Daily activities", "Independent"],
			["Medication management", "Independent"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Tdap", "2020"],
		],
		devices: [],
		condition: {
			name: "Bowel obstruction",
			items: [
				["Nasogastric tube", "To low suction; output every 4 h"],
				["Pain", "PCA, limiting her breathing"],
				["Diet", "Nothing by mouth"],
			],
		},
	},
	p18: {
		headline: "Diabetic ketoacidosis after missed insulin doses.",
		family: ["Mother · type 1 diabetes", "Father · hypothyroidism"],
		baseline: working,
		immunizations: [
			["Influenza", "Not this season"],
			["Pneumococcal (PCV20)", "2022"],
		],
		devices: [],
		condition: {
			name: "Diabetes",
			items: [
				["Type", "Type 1, since 1989"],
				["Insulin", "Infusion, changing to subcutaneous"],
				["Education", "Diabetes education today"],
			],
		},
	},
	p19: {
		headline: "Cellulitis of the left lower leg.",
		family: ["Mother · type 2 diabetes", "Sister · venous insufficiency"],
		baseline: independent,
		immunizations: [
			["Influenza", "Oct 2026"],
			["Pneumococcal (PCV20)", "2023"],
			["Tdap", "2021"],
		],
		devices: [],
		condition: {
			name: "Cellulitis",
			items: [
				["Antibiotic", "IV cefazolin"],
				["Redness border", "Marked every shift"],
				["Left leg", "Elevated"],
			],
		},
	},
	p20: {
		headline: "Kidney injury from dehydration after gastroenteritis.",
		family: ["Father · hypertension", "Mother · type 2 diabetes"],
		baseline: working,
		immunizations: [
			["Influenza", "Oct 2026"],
			["Tdap", "2017"],
		],
		devices: [],
		condition: {
			name: "Acute kidney injury",
			items: [
				["Cause", "Dehydration after three days of gastroenteritis"],
				["Held", "Lisinopril and metformin"],
				["Monitoring", "Strict intake and output every 4 h"],
			],
		},
	},
	p21: {
		headline: "COPD exacerbation after four days without home oxygen.",
		emergencyDepartment: true,
		family: ["Father · emphysema", "Brother · COPD"],
		baseline: [
			["Mobility", "Walks short distances on home oxygen"],
			["Daily activities", "Independent; lives with his wife on their ranch"],
			["Medication management", "Independent; can't always afford refills"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Not this season"],
			["Pneumococcal (PPSV23)", "2018"],
		],
		devices: [],
		condition: {
			name: "COPD",
			items: [
				["Severity", "GOLD 3, home oxygen 2 L"],
				["Home oxygen", "Ran out 4 days ago"],
				["Now", "BiPAP"],
			],
		},
	},
	p22: {
		headline: "Right hip fracture after slipping on ice.",
		surgeryHours: 26,
		family: ["Mother · osteoporosis", "Father · hypertension"],
		baseline: [
			["Mobility", "Walked unaided"],
			["Daily activities", "Independent; lives alone, her son nearby"],
			["Medication management", "Independent"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["Pneumococcal (PCV20)", "2021"],
			["Shingles (Shingrix)", "2020"],
		],
		devices: [
			["Right hip prosthesis, hemiarthroplasty", "This admission"],
			["Intraocular lens implants, both eyes", "2020"],
		],
		condition: {
			name: "Hip fracture",
			items: [
				["Weight bearing", "As tolerated"],
				["Physical therapy", "Twice a day"],
				["Hemoglobin", "Dropped after surgery; watching"],
			],
		},
	},
	p23: {
		headline: "Septic shock from left pyelonephritis.",
		emergencyDepartment: true,
		family: ["Mother · type 2 diabetes, kidney failure", "Brother · hypertension"],
		baseline: [
			["Mobility", "Independent, no aids"],
			["Daily activities", "Independent; lives with her daughter"],
			["Medication management", "Independent; her daughter reminds her of her insulin"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["Hepatitis B", "Series complete, 2023"],
			["Pneumococcal (PCV20)", "2023"],
		],
		devices: [],
		condition: {
			name: "Kidneys and diabetes",
			items: [
				["Kidney disease", "CKD stage 4, eGFR 22, baseline creatinine 2.4"],
				["Diabetes", "A1c 10.8%, on insulin"],
				["Language", "Spanish; a medical interpreter for consent and care decisions"],
			],
		},
	},
	p24: {
		headline: "Severe diabetic ketoacidosis after rationing insulin.",
		family: ["Mother · type 1 diabetes", "Father · hypertension"],
		baseline: working,
		immunizations: [
			["Influenza", "Not this season"],
			["Tdap", "2015"],
		],
		devices: [],
		condition: {
			name: "Diabetes",
			items: [
				["Type", "Type 1, since age 11"],
				["A1c", "9.6% in April"],
				["Insulin access", "Uninsured since August; stretching long-acting insulin"],
			],
		},
	},
	p25: {
		headline: "Uncomplicated sigmoid diverticulitis.",
		family: ["Father · diverticulitis", "Mother · high cholesterol"],
		baseline: independent,
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Pneumococcal (PCV20)", "2024"],
		],
		devices: [],
		condition: {
			name: "Diverticulitis",
			items: [
				["CT", "No abscess or perforation"],
				["Antibiotics", "IV ceftriaxone and metronidazole"],
				["Diet", "Clear liquids"],
			],
		},
	},
	p26: {
		headline: "Influenza A with viral pneumonia.",
		family: ["Mother · hypothyroidism", "Sister · osteoarthritis"],
		baseline: [
			["Mobility", "Walks with a cane"],
			["Daily activities", "Independent; her daughter checks on her daily"],
			["Medication management", "Independent; her daughter checks weekly"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Not this season"],
			["COVID-19", "2025"],
			["Pneumococcal (PCV20)", "2021"],
		],
		devices: [],
		condition: {
			name: "Influenza",
			items: [
				["Antiviral", "Oseltamivir"],
				["Isolation", "Droplet"],
				["Intake", "Drinking with encouragement, eating little"],
			],
		},
	},
	p27: {
		headline: "Rehabilitation after a left knee replacement.",
		family: ["Father · osteoarthritis", "Brother · type 2 diabetes"],
		baseline: [
			["Mobility", "Walked unaided before surgery; now a walker"],
			["Daily activities", "Independent before surgery"],
			["Medication management", "Independent; his wife reminds him"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["Pneumococcal (PCV20)", "2023"],
			["Tdap", "2019"],
		],
		devices: [["Left knee prosthesis", "6 days ago, Sidney Regional"]],
		condition: {
			name: "Rehabilitation",
			items: [
				["Therapy", "PT twice a day, OT daily"],
				["Weight bearing", "As tolerated"],
				["Goal", "Home: three steps to the door"],
			],
		},
	},
	p28: {
		headline: "Upper GI bleed, suspected NSAID ulcer.",
		family: ["Mother · hypertension", "Father · stomach ulcer"],
		baseline: working,
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
		],
		devices: [],
		condition: {
			name: "Upper GI bleed",
			items: [
				["Endoscopy", "Waiting for the visiting general surgeon"],
				["Held", "NSAIDs and aspirin"],
				["Orthostatic vital signs", "Every 8 h"],
			],
		},
	},
	p29: {
		headline: "Moderate asthma exacerbation after a cold.",
		emergencyDepartment: true,
		family: ["Mother · asthma", "Daughter · allergic rhinitis"],
		baseline: working,
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Pneumococcal (PCV20)", "2022"],
		],
		devices: [],
		condition: {
			name: "Asthma",
			items: [
				["Peak flow", "Before and after each nebulizer"],
				["Treatment", "Nebulizers and prednisone"],
				["Plan", "Home on a prednisone burst"],
			],
		},
	},
	p30: {
		headline: "Hypercapnic respiratory failure from a COPD exacerbation.",
		family: ["Father · emphysema", "Mother · type 2 diabetes"],
		baseline: [
			["Mobility", "Walks short distances on home oxygen"],
			["Daily activities", "Independent; his wife helps with errands"],
			["Medication management", "Assisted by his wife"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "2025"],
			["Pneumococcal (PCV20)", "2020"],
			["RSV", "2024"],
		],
		devices: [],
		condition: {
			name: "COPD",
			items: [
				["Severity", "GOLD 3, home oxygen 2 L"],
				["Ventilator bundle", "Head of bed 30° or more"],
				["Weaning", "Daily sedation pause and breathing trial"],
			],
		},
	},
	p31: {
		headline: "Acute ischemic stroke, right hemisphere.",
		emergencyDepartment: true,
		family: ["Mother · stroke at 72", "Father · hypertension"],
		baseline: [
			["Mobility", "Independent, no aids"],
			["Daily activities", "Independent; lives with her husband"],
			["Medication management", "Independent; stopped apixaban because of the cost"],
			["Cognition", "No impairment before today"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "2025"],
		],
		devices: [],
		condition: {
			name: "Stroke",
			items: [
				["Symptoms", "Left-sided weakness, slurred speech"],
				["Anticoagulation", "Off apixaban 4 months, because of the cost"],
				["Blood pressure", "Uncontrolled hypertension"],
			],
		},
	},

	// The directory's other patients: their stays as they ended (Paula Simmons's ED visit has no background, an empty
	// state kept on purpose). Problems the stay settled are resolved before the patient left.
	h1: {
		headline: "Septic shock from E. coli pyelonephritis, resolved.",
		family: ["Mother · type 2 diabetes", "Brother · kidney stones"],
		baseline: [
			["Mobility", "Independent, no aids"],
			["Daily activities", "Independent; drives"],
			["Medication management", "Independent, pill organizer"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Pneumococcal (PCV20)", "2024"],
		],
		devices: [["Lens implant, right eye", "2023"]],
		condition: {
			name: "Pyelonephritis",
			items: [
				["Organism", "E. coli, resistant to ciprofloxacin"],
				["Antibiotics", "Cefpodoxime by mouth to day 10"],
				["Kidneys", "Creatinine 1.3, baseline 1.2"],
			],
		},
		problemChanges: {
			"Septic shock from E. coli pyelonephritis": [{ status: "resolved", at: 30 }],
			"Acute kidney injury on CKD": [{ status: "resolved", at: 34 }],
		},
	},
	h2: {
		headline: "Acute cholangitis from a common bile duct stone, transferred for ERCP.",
		family: ["Father · gallstones", "Sister · type 2 diabetes"],
		baseline: independent,
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "2025"],
			["Pneumococcal (PCV20)", "2023"],
		],
		devices: [["Right knee prosthesis", "2017"]],
		condition: {
			name: "Cholangitis",
			items: [
				["Bile duct", "11 mm with a distal stone"],
				["Antibiotics", "Piperacillin-tazobactam"],
				["Anticoagulation", "Apixaban held since admission, for ERCP"],
				["Transfer", "Denver Health gastroenterology, ERCP on arrival"],
			],
		},
	},
	h4: {
		headline: "NSTEMI with three-vessel disease, transferred for bypass surgery.",
		family: ["Father · heart attack at 58", "Mother · type 2 diabetes"],
		baseline: [
			["Mobility", "Independent, no aids"],
			["Daily activities", "Independent; dialysis three times a week"],
			["Medication management", "Independent"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["Hepatitis B", "2022, for dialysis"],
			["Pneumococcal (PCV20)", "2022"],
		],
		devices: [["Left arm AV fistula", "2021"]],
		condition: {
			name: "Coronary artery disease",
			items: [
				["Cath", "LAD 90%, circumflex 80%, right coronary 95%"],
				["Heart function", "EF 40%"],
				["Dialysis", "Monday, Wednesday, Friday; last the day before transfer"],
				["Antiplatelets", "Aspirin; clopidogrel held for surgery"],
			],
		},
	},
	h5: {
		headline: "Rehab for deconditioning after pneumonia.",
		family: ["Mother · osteoporosis", "Sister · heart failure"],
		baseline: [
			["Mobility", "Walked with a cane before the pneumonia"],
			["Daily activities", "Independent; her daughter shops for her"],
			["Medication management", "Her daughter fills a weekly organizer"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "2025"],
			["Pneumococcal (PCV20)", "2021"],
			["Shingles", "2020"],
		],
		devices: [["Plate, right wrist", "2019"]],
		condition: {
			name: "Rehabilitation",
			items: [
				["Walking", "150 ft with a walker, from a wheelchair"],
				["Stairs", "One flight with a rail"],
				["At home", "Home health physical therapy twice a week"],
			],
		},
	},
	h6: {
		headline: "Alcohol withdrawal delirium, resolved.",
		family: ["Father · alcohol use disorder", "Mother · hypertension"],
		baseline: working,
		immunizations: [
			["Influenza", "Not this season"],
			["Tdap", "2010"],
			["Hepatitis B", "Not on record"],
		],
		devices: [["Plate and screws, left ankle", "2010"]],
		condition: {
			name: "Alcohol withdrawal",
			items: [
				["Treatment", "Phenobarbital, no intubation"],
				["Last drink", "The day before admission"],
				["Next", "Residential treatment in Scottsbluff; naltrexone"],
			],
		},
		problemChanges: { "Alcohol withdrawal delirium": [{ status: "resolved", at: 530 }] },
	},
	h7: {
		headline: "Pneumonia with delirium, home with remote monitoring.",
		family: ["Mother · dementia", "Brother · atrial fibrillation"],
		baseline: [
			["Mobility", "Walks with a cane"],
			["Daily activities", "Needs help with bathing and meals; her son lives with her"],
			["Medication management", "Her son gives her medications"],
			["Cognition", "Mild dementia; knows her family, forgets recent events"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "2025"],
			["Pneumococcal (PCV20)", "2020"],
		],
		devices: [
			["Left hip prosthesis", "2012"],
			["Lens implants, both eyes", "2018"],
		],
		condition: {
			name: "Pneumonia",
			items: [
				["Organism", "Streptococcus pneumoniae"],
				["Antibiotics", "Ceftriaxone and azithromycin, 5 days, finished"],
				["Oxygen", "Room air for 36 h before discharge"],
				["At home", "Pulse oximeter and a daily nurse call, 2 weeks"],
			],
		},
		problemChanges: {
			Delirium: [{ status: "resolved", at: 140 }],
			Hyponatremia: [{ status: "resolved", at: 102 }],
		},
	},
	h8: {
		headline: "MRSA endocarditis of the aortic valve, valve replaced.",
		family: ["Father · hypertension"],
		baseline: working,
		immunizations: [
			["Influenza", "Not this season"],
			["Tdap", "2019"],
		],
		devices: [["Mechanical aortic valve", "This admission"]],
		condition: {
			name: "Endocarditis",
			items: [
				["Organism", "MRSA"],
				["Antibiotics", "IV vancomycin for 6 weeks, finished at home"],
				["Valve", "Mechanical; warfarin to INR 2.5–3.5"],
			],
		},
	},
	r1: {
		headline: "Fall at home with a scalp laceration.",
		emergencyDepartment: true,
		family: ["Mother · osteoporosis"],
		baseline: [
			["Mobility", "Walks without aids indoors, a cane outside"],
			["Daily activities", "Independent; her son visits on weekends"],
			["Medication management", "Independent"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["Tdap", "This visit"],
			["Pneumococcal (PCV20)", "2023"],
		],
		devices: [["Right knee prosthesis", "2020"]],
		condition: {
			name: "Fall",
			items: [
				["Injury", "4 cm scalp laceration, 5 staples"],
				["CT head and neck", "No bleeding or fracture"],
				["Cause", "Orthostatic on arrival, UTI"],
				["Disposition", "Physical therapy to decide home or swing bed"],
			],
		},
	},
	hah1: {
		headline: "Heart failure, treated at home.",
		family: ["Father · heart attack", "Mother · type 2 diabetes"],
		baseline: [
			["Mobility", "Independent, no aids"],
			["Daily activities", "Independent; her husband drives"],
			["Medication management", "Her husband fills a weekly organizer"],
			["Cognition", "No impairment"],
		],
		immunizations: [
			["Influenza", "Oct 2026"],
			["COVID-19", "Sep 2026"],
			["Pneumococcal (PCV20)", "2022"],
		],
		devices: [
			["Implantable defibrillator", "2021"],
			["Coronary stent, LAD", "2018"],
		],
		condition: {
			name: "Heart failure",
			items: [
				["Ejection fraction", "30%"],
				["Weight", "71.2 kg, from 73.3 kg on admission; dry weight 69 kg"],
				["Diuretic", "IV furosemide twice a day at home"],
				["Program", "Hospital at home: nurse visits twice a day, daily video visit"],
			],
		},
	},
};

export { sampleChartBackground, type ChartBackground };
