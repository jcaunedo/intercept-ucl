import * as React from "react";

import type { AlertDetailData, PatientConsultData } from "../alert-panel/alert-panel";
import type { TriageAlert } from "../monitoring/triage-queue";
import type { PatientActivity } from "../patient-details/activity";
import type { PatientRecord } from "../patient-details/patient-details";

// Raise concern and Escalate outside an alert (PRD Monitoring MON-040, MON-041): which form is open and for whom, the
// concerns raised and the patients escalated without an alert. One module store, as the family updates'
// (`family-update-store.ts`), so a card's "…" menu and the patient page's header open the same two forms
// (`escalation-dialogs.tsx`) and what they record outlives the page. Mock: Clinical Alerting holds it in the app, and it
// lasts until a reload here.

type PatientFormKind = "concern" | "escalate";

/** The form asked for last. It stays after closing, so the dialog keeps its content while it leaves. */
type PatientFormAsk = { kind: PatientFormKind; patientId: string; open: boolean; count: number };

/** What a clinician writes when they raise a concern: a Clinician Intuition Alert (Spec §5.6). */
type ConcernInput = {
	patientId: string;
	rationale: string;
	category: string;
	severity: "high" | "medium";
	/** What to watch for, in their words. */
	watch?: string;
	/** When to look again, ISO 8601. */
	recheckAt?: string;
	/** Who raises it. */
	by: string;
};

/** A patient escalated with no alert attached: who to, why, and the values at that moment. */
type PatientEscalation = {
	id: string;
	patientId: string;
	targetId: string;
	/** The target's name, as the form showed it. */
	to: string;
	note: string;
	snapshot: string[];
	at: string;
	by: string;
};

let asked: PatientFormAsk | null = null;
let concerns: TriageAlert[] = [];
let escalations: PatientEscalation[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

/** Opens Raise concern or Escalate for a patient, over whatever page is open. */
function askForPatientForm(kind: PatientFormKind, patientId: string) {
	asked = { kind, patientId, open: true, count: (asked?.count ?? 0) + 1 };
	emit();
}

function closePatientForm() {
	if (!asked?.open) return;
	asked = { ...asked, open: false };
	emit();
}

/**
 * Raises a concern: an alert from a clinician (`source.kind: "manual"`), so it takes its place wherever alerts show. No
 * `respondBy`: a concern never goes Overdue (MON-041).
 */
function raiseConcern({ patientId, rationale, category, severity, watch, recheckAt, by }: ConcernInput): TriageAlert {
	const concern: TriageAlert = {
		id: `concern-${nextId++}`,
		patientId,
		severity,
		title: `Concern: ${category}`,
		source: { kind: "manual", name: by },
		firedAt: new Date().toISOString(),
		rationale,
		watch,
		recheckAt,
	};
	concerns = [concern, ...concerns];
	emit();
	return concern;
}

/** Records an escalation with no alert attached, for the patient's log. */
function escalatePatient(escalation: Omit<PatientEscalation, "id" | "at">): PatientEscalation {
	const recorded = { ...escalation, id: `escalation-${nextId++}`, at: new Date().toISOString() };
	escalations = [recorded, ...escalations];
	emit();
	return recorded;
}

/** Forgets everything, e.g. before a story. */
function resetEscalations() {
	asked = null;
	concerns = [];
	escalations = [];
	emit();
}

const usePatientFormAsk = () => React.useSyncExternalStore(subscribe, () => asked, () => null);

const noConcerns: TriageAlert[] = [];
const noEscalations: PatientEscalation[] = [];

/** The layout's alerts with the concerns raised here. */
function useAlertsWithConcerns(alerts: TriageAlert[]): TriageAlert[] {
	const raised = React.useSyncExternalStore(subscribe, () => concerns, () => noConcerns);
	return React.useMemo(() => (raised.length ? [...alerts, ...raised] : alerts), [alerts, raised]);
}

/** Why, what to watch and when to look again, as the findings the concern's flag opens. */
const concernReasons = ({ rationale, watch, recheckAt }: TriageAlert): AlertDetailData["reasons"] => [
	...(rationale ? [{ label: "Why", detail: rationale }] : []),
	...(watch ? [{ label: "Watch for", detail: watch }] : []),
	...(recheckAt
		? [
				{
					label: "Recheck by",
					detail: new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(recheckAt)),
				},
			]
		: []),
];

/**
 * The alerts' details with one for each concern raised here, so it opens in the alert modal as any alert does: the
 * patient, their score, monitor and bedside nurse from their video consult's data. A patient without one opens their
 * page instead.
 */
function withConcernDetails<Details extends AlertDetailData[] | undefined>(
	details: Details,
	alerts: TriageAlert[],
	consults: PatientConsultData[] = [],
): Details {
	if (!details) return details;
	const raised = alerts.flatMap((alert): AlertDetailData[] => {
		if (alert.source.kind !== "manual" || details.some((detail) => detail.alert.id === alert.id)) return [];
		const consult = consults.find((item) => item.patientId === alert.patientId);
		if (!consult) return [];
		const { patientId: _patientId, ...patientParts } = consult;
		return [{ ...patientParts, alert, reasons: concernReasons(alert), history: [] }];
	});
	return (raised.length ? [...details, ...raised] : details) as Details;
}

/** Each patient's record with their escalations in the log. One with alerts attached is the alerts' own line. */
function useRecordsWithEscalations(records?: PatientRecord[]) {
	const all = React.useSyncExternalStore(subscribe, () => escalations, () => noEscalations);
	return React.useMemo(() => {
		if (!all.length) return records;
		return records?.map((record) => {
			const entries = all
				.filter((escalation) => escalation.patientId === record.id)
				.map(
					(escalation): PatientActivity => ({
						id: escalation.id,
						at: escalation.at,
						kind: "decision",
						// The note in the line itself: the log and the live feed show no second line for what was done.
						title: `Escalated to ${escalation.to}: ${escalation.note}`,
						detail: escalation.snapshot.join(" · ") || undefined,
						by: escalation.by,
					}),
				);
			return entries.length
				? { ...record, activity: [...entries, ...(record.activity ?? [])].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) }
				: record;
		});
	}, [all, records]);
}

export {
	askForPatientForm,
	closePatientForm,
	escalatePatient,
	raiseConcern,
	resetEscalations,
	useAlertsWithConcerns,
	usePatientFormAsk,
	useRecordsWithEscalations,
	withConcernDetails,
	type ConcernInput,
	type PatientEscalation,
	type PatientFormAsk,
	type PatientFormKind,
};
