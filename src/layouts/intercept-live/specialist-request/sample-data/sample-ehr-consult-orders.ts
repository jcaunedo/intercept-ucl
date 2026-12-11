import { sampleEhrByHospital } from "../../sample-data/sample-ehr";
import type { SpecialistRequestPatient } from "../specialist-request";
import type { EhrConsultOrder, EhrConsultOrderSource } from "../specialist-request-store";

// A consult order placed in a hospital's EHR (PRD Specialty Care Access SCA-015), for the prototype's Prototype › EHR
// consult order: what the EHR integration would send. Placed by the patient's attending of record, in the hospital's
// own EHR (Meditech at Chadron and Sidney, Cerner at Alliance…). Margaret Hayes's (`p15`) asks cardiology about her
// diuresis, as her record reads (BNP 2,400 from 1,850, weight up 2.1 kg, creatinine 1.9 from 1.6, oxygen up to 4 L);
// Linda Shaw's (`p31`) is Sidney's stroke code, by the hospitalist APP. Any other patient gets a routine cardiology
// order that names no values. `revisedReason` is the change the order gets later (Prototype › Change the EHR order).

/** The order for `patient`, placed by their attending of record, with the parts the platform sets left out. */
type SampleEhrConsultOrder = Omit<EhrConsultOrder, "placedAt" | "cartCheck">;

const sampleEhrConsultOrder = ((
	patient: SpecialistRequestPatient,
	attending?: { name: string; role?: string },
): SampleEhrConsultOrder => {
	const system = sampleEhrByHospital[patient.hospital] ?? "Epic";
	const number = `CONS-${(patient.id.replace(/\D/g, "") || "1").padStart(5, "4")}`;
	const orderedBy = attending?.name ?? "the attending of record";
	if (patient.id === "p31") {
		return {
			number,
			system,
			name: "Inpatient Consult to Neurology",
			specialty: "Neurology",
			urgency: "emergent",
			reason: "Stroke code: NIHSS 9, last known well 02:30, CT no bleed. Thrombolysis decision and thrombectomy candidacy.",
			revisedReason:
				"Stroke code: NIHSS 9, last known well 02:30, CT no bleed (ASPECTS 9), CTA being read. Thrombolysis decision and thrombectomy candidacy.",
			orderedBy: "Jenna Collins, NP",
			role: "Hospitalist APP",
		};
	}
	if (patient.id === "p15") {
		return {
			number,
			system,
			name: "Inpatient Consult to Cardiology",
			specialty: "Cardiology",
			urgency: "urgent",
			reason: "HFrEF, EF 25%: weight up 2.1 kg and BNP 2,400 from 1,850 on furosemide 80 mg IV every 12 h. Diuretic plan?",
			revisedReason:
				"HFrEF, EF 25%: weight up 2.1 kg, BNP 2,400 from 1,850, oxygen up to 4 L on furosemide 80 mg IV every 12 h. Diuretic plan, and can she stay here?",
			orderedBy,
			role: attending?.role,
		};
	}
	return {
		number,
		system,
		name: "Inpatient Consult to Cardiology",
		specialty: "Cardiology",
		urgency: "routine",
		reason: "Cardiology input on the current plan.",
		revisedReason: "Cardiology input on the current plan, and on follow-up after discharge.",
		orderedBy,
		role: attending?.role,
	};
}) satisfies EhrConsultOrderSource;

export { sampleEhrConsultOrder, type SampleEhrConsultOrder };
