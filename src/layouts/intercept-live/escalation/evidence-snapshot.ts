import { patientCardAcuityLevels, scoreChangeSummary, type PatientCensusCardProps } from "@/components/cards/patient-census-card";
import type { MonitorVitals } from "@/components/data-display/patient-monitor";

import type { PatientRecord } from "../patient-details/patient-details";

// The evidence snapshot (PRD Escalation ESC-012): a patient's values as they're escalated. The Escalate form shows it
// before sending, every escalated alert keeps it, and the alert shows it after.

/** What the forms read of a patient: the Patients page's and Monitoring's both fit. */
type EscalationPatient = {
	id: string;
	lastName: string;
	firstName?: string;
	hospital?: string;
	unit?: string;
	bed?: string;
	acuity?: PatientCensusCardProps["acuity"];
	trajectory?: PatientCensusCardProps["trajectory"];
};

/** One on the live monitors, whose values the evidence snapshot reads. */
type MonitoredPatient = EscalationPatient & { vitals?: MonitorVitals };

/**
 * The evidence snapshot (ESC-012): the patient's score, vitals, drips and respiratory support now, one line each. A
 * source with nothing to say has no line.
 */
function evidenceSnapshot({ acuity, trajectory, vitals }: MonitoredPatient, record?: PatientRecord): string[] {
	const score =
		acuity?.score !== undefined
			? [
					// As the cards write it: "NEWS2: 17 High · 7 points up in 24 h".
					[`${acuity.label}: ${acuity.score}`, acuity.level && patientCardAcuityLevels[acuity.level].label].filter(Boolean).join(" "),
					scoreChangeSummary(trajectory).text,
				]
					.filter(Boolean)
					.join(" · ")
			: undefined;
	const pressure =
		vitals?.systolic !== undefined && vitals.diastolic !== undefined
			? `BP ${vitals.systolic}/${vitals.diastolic}${vitals.map !== undefined ? ` (MAP ${vitals.map})` : ""}`
			: undefined;
	const monitor = [
		vitals?.hr !== undefined && `HR ${vitals.hr}`,
		vitals?.spo2 !== undefined && `SpO₂ ${vitals.spo2}%`,
		pressure,
		vitals?.rr !== undefined && `RR ${vitals.rr}`,
	]
		.filter(Boolean)
		.join(" · ");
	const drips = (record?.infusions ?? []).map(({ drug, rate }) => `${drug} ${rate ?? "(rate unavailable)"}`).join(" · ");
	const support = [record?.ventilator?.support, record?.ventilator?.mode].filter(Boolean).join(" · ");
	return [score, monitor, drips, support].filter((line): line is string => Boolean(line));
}

/** The patient as the directory has them, with the live monitor's score and vitals over it. */
function findPatient(patients: EscalationPatient[], monitoringPatients: MonitoredPatient[], id?: string): MonitoredPatient | undefined {
	const monitored = monitoringPatients.find((patient) => patient.id === id);
	const listed = patients.find((patient) => patient.id === id);
	if (!listed) return monitored;
	return {
		...listed,
		acuity: monitored?.acuity ?? listed.acuity,
		trajectory: monitored?.trajectory ?? listed.trajectory,
		// The directory's own vitals are its card's, in another shape.
		vitals: monitored?.vitals,
	};
}

/** A patient's snapshot by id, for an alert escalated from the alert itself (`useAddressedAlerts`). */
const snapshotOf =
	(patients: EscalationPatient[] = [], monitoringPatients: MonitoredPatient[] = [], records: PatientRecord[] = []) =>
	(patientId: string): string[] => {
		const patient = findPatient(patients, monitoringPatients, patientId);
		return patient ? evidenceSnapshot(patient, records.find((record) => record.id === patientId)) : [];
	};

export { evidenceSnapshot, findPatient, snapshotOf, type EscalationPatient, type MonitoredPatient };
