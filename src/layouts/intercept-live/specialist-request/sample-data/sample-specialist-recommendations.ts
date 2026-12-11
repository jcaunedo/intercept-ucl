import type { DraftRecommendation, RecommendationDraft } from "../specialist-request-store";

// What the AI Notetaker drafts from a specialist's video consult (PRD Specialty Care Access SCA-043), for the
// specialist's recommendation form to start from and for the prototype's delivery after the call. By patient where the
// prototype has a consult to show, so every value matches the patient's record: Margaret Hayes's cardiology (`p15`,
// HFrEF with EF 25%, weight up 2.1 kg, BNP 2,400 from 1,850, creatinine 1.9 from 1.6, potassium 4.6, furosemide 80 mg IV
// every 12 h, spironolactone held, oxygen up to 4 L) and Linda Shaw's neurology (`p31`, Scenario 5's stroke code, as
// her alert's consult reads). Any other patient gets a draft for the specialty that names no values, for the specialist
// to fill in. The first draft is the first assessment; later ones follow a reassessment.

type Drafts = { first: (hospital: string) => RecommendationDraft; later: (hospital: string) => RecommendationDraft };

const byPatient: Record<string, Drafts> = {
	p15: {
		first: (hospital) => ({
			impression:
				"Acute on chronic HFrEF (EF 25%) with volume overload: weight up 2.1 kg in 48 h, BNP 2,400 from 1,850, oxygen up from 2 to 4 L. Under-diuresed on furosemide 80 mg IV every 12 h; creatinine 1.9 from 1.6 reads as congestion, not over-diuresis. No need to transfer if she responds in the next 6 h.",
			items: [
				{ kind: "order", text: "Furosemide 80 mg IV now, then an infusion at 10 mg/h" },
				{ kind: "order", text: "BMP and magnesium in 6 h, then every 12 h; keep potassium 4.0 to 5.0" },
				{ kind: "monitoring", text: "Strict intake and output; call if urine output is under 100 mL/h 2 h into the infusion" },
				{ kind: "order", text: "Keep spironolactone held until creatinine is back under 1.6" },
				{ kind: "follow-up", text: "I'll review her response on video at 8 AM." },
			],
			disposition: `Keep at ${hospital}`,
		}),
		later: (hospital) => ({
			impression:
				"Responding to the infusion: urine output above 150 mL/h, oxygen back to 2 L, creatinine steady at 1.9. Changes recommendation 1: back to intermittent dosing now that she's diuresing.",
			items: [
				{ kind: "order", text: "Stop the furosemide infusion; furosemide 80 mg IV every 12 h" },
				{ kind: "monitoring", text: "Wean oxygen to keep SpO₂ at 92% or above; daily weight before breakfast" },
				{ kind: "follow-up", text: "Cardiology clinic within 7 days of discharge." },
			],
			disposition: `Keep at ${hospital}`,
		}),
	},
	p31: {
		first: () => ({
			impression:
				"Right MCA stroke, NIHSS 9, disabling, inside the window from last known well 02:30. No bleed on CT (ASPECTS 9), INR 1.0, platelets 214, off apixaban 4 months: nothing in the record against thrombolysis once BP is under 185/110.",
			items: [
				{ kind: "monitoring", text: "BP under 180/105 for 24 h after thrombolysis" },
				{ kind: "monitoring", text: "Neuro checks and BP every 15 min for 2 h, every 30 min for 6 h, then hourly to 24 h" },
				{ kind: "order", text: "No antiplatelets or anticoagulants for 24 h; repeat head CT at 24 h" },
				{ kind: "follow-up", text: "I'll reassess as soon as the CTA is read." },
			],
			disposition: "Pending the CTA",
		}),
		later: () => ({
			impression:
				"Right M1 occlusion on the CTA, NIHSS still 9: a large-vessel stroke and a thrombectomy candidate. Changes recommendation 1's disposition: transfer now.",
			items: [
				{ kind: "order", text: "Send the CT and CTA images and the NIHSS ahead to the receiving stroke team" },
				{ kind: "monitoring", text: "Keep the post-thrombolysis checks and BP under 180/105 through transport" },
				{ kind: "order", text: "Repeat NIHSS before she leaves" },
				{ kind: "follow-up", text: "I'll hand over to the receiving stroke team by phone." },
			],
			disposition: "Transfer for thrombectomy",
		}),
	},
};

// Without the patient's values: the specialist writes them in before delivering.
const bySpecialty: Record<string, Drafts> = {
	Neurology: {
		first: (hospital) => ({
			impression: "Reviewed the exam on video, the imaging and the labs in the packet. Findings to complete before delivering.",
			items: [
				{ kind: "monitoring", text: "Neuro checks every 2 h for 24 h; call for any new deficit" },
				{ kind: "order", text: "MRI brain without contrast when stable" },
				{ kind: "follow-up", text: "I'll review the MRI when it's read." },
			],
			disposition: `Keep at ${hospital}`,
		}),
		later: (hospital) => ({
			impression: "Reassessed on video with the new results. Findings to complete before delivering.",
			items: [{ kind: "follow-up", text: "Neurology clinic within 2 weeks of discharge." }],
			disposition: `Keep at ${hospital}`,
		}),
	},
	Cardiology: {
		first: (hospital) => ({
			impression: "Reviewed the ECG, the troponin trend and the echo in the packet. Findings to complete before delivering.",
			items: [
				{ kind: "order", text: "12-lead ECG and troponin in 6 h" },
				{ kind: "monitoring", text: "Continuous telemetry; call for sustained arrhythmia" },
				{ kind: "follow-up", text: "I'll review the repeat troponin." },
			],
			disposition: `Keep at ${hospital}`,
		}),
		later: (hospital) => ({
			impression: "Reassessed with the repeat results. Findings to complete before delivering.",
			items: [{ kind: "follow-up", text: "Cardiology clinic within 7 days of discharge." }],
			disposition: `Keep at ${hospital}`,
		}),
	},
	Psychiatry: {
		first: (hospital) => ({
			impression: "Assessed on video with the bedside nurse present. Findings to complete before delivering.",
			items: [
				{ kind: "monitoring", text: "1:1 observation until reassessed" },
				{ kind: "order", text: "Hold sedating medications not already on the list" },
				{ kind: "follow-up", text: "I'll reassess within 24 h." },
			],
			disposition: `Keep at ${hospital}`,
		}),
		later: (hospital) => ({
			impression: "Reassessed on video. Findings to complete before delivering.",
			items: [{ kind: "follow-up", text: "Outpatient psychiatry referral at discharge." }],
			disposition: `Keep at ${hospital}`,
		}),
	},
	Nephrology: {
		first: (hospital) => ({
			impression: "Reviewed the creatinine trend, the urine output and the medications in the packet. Findings to complete before delivering.",
			items: [
				{ kind: "order", text: "Renally dose every medication on the list" },
				{ kind: "monitoring", text: "Strict intake and output; BMP every 12 h" },
				{ kind: "follow-up", text: "I'll review the next BMP." },
			],
			disposition: `Keep at ${hospital}`,
		}),
		later: (hospital) => ({
			impression: "Reassessed with the new results. Findings to complete before delivering.",
			items: [{ kind: "follow-up", text: "Nephrology clinic within 2 weeks of discharge." }],
			disposition: `Keep at ${hospital}`,
		}),
	},
};

const fallback: Drafts = {
	first: (hospital) => ({
		impression: "Reviewed the packet and assessed on video. Findings to complete before delivering.",
		items: [{ kind: "follow-up", text: "I'll reassess when the next results are in." }],
		disposition: `Keep at ${hospital}`,
	}),
	later: (hospital) => ({
		impression: "Reassessed with the new results. Findings to complete before delivering.",
		items: [{ kind: "follow-up", text: "Follow up in clinic after discharge." }],
		disposition: `Keep at ${hospital}`,
	}),
};

/** The AI Notetaker's draft for a consult's next recommendation (`DraftRecommendation`). */
const sampleDraftRecommendation: DraftRecommendation = ({ specialty, patient, number }) => {
	const drafts = (patient && byPatient[patient.id]) ?? bySpecialty[specialty] ?? fallback;
	const hospital = patient?.hospital || "this hospital";
	return number === 1 ? drafts.first(hospital) : drafts.later(hospital);
};

export { sampleDraftRecommendation };
