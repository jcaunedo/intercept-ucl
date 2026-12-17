import * as React from "react";

import type { AlertDetailData, PatientConsultData } from "../alert-panel/alert-panel";
import type { CurrentUser } from "../current-user";
import {
	escalationPersonName,
	isOpenAlert,
	type EscalationPerson,
	type TriageAlert,
	type TriageAlertSeverity,
} from "../monitoring/triage-queue";
import type { PatientActivity } from "../patient-details/activity";
import type { PatientRecord } from "../patient-details/patient-details";

// Raise concern and Escalate outside an alert (PRDs Escalation and Clinician concerns): which form is open and for whom, the
// concerns raised and the patients escalated without an alert. One module store, as the family updates'
// (`family-update-store.ts`), so a card's "…" menu and the patient page's header open the same two forms
// (`escalation-dialogs.tsx`) and what they record outlives the page. Mock: Clinical Alerting holds it in the app, and it
// lasts until a reload here.

type PatientFormKind = "concern" | "escalate";

/** The form asked for last. It stays after closing, so the dialog keeps its content while it leaves. */
type PatientFormAsk = {
	kind: PatientFormKind;
	patientId: string;
	open: boolean;
	count: number;
	/** An escalation someone declined, to send to someone else: the form starts with its alerts and its note. */
	resend?: EscalationRequest;
};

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

/** Emergent rings; urgent is a silent toast. Derived until the form asks (ESC-OD-14): Critical is Emergent. */
type EscalationUrgency = "emergent" | "urgent";

/** What the receiver said, and when. Declining says why. */
type EscalationAnswer = { accepted: boolean; at: string; reason?: string };

/**
 * An escalation waiting for an Intercept clinician, or answered (ESC-014). One for each time Escalate is sent, however
 * many alerts go with it: they're one request, answered once.
 */
type EscalationRequest = {
	id: string;
	patientId: string;
	/** The alerts sent with it; none when there was no alert to attach. */
	alerts: { id: string; title: string; severity: TriageAlertSeverity }[];
	targetId: string;
	/** The target's name, as Send to shows it: "Intercept backup intensivist". */
	to: string;
	person: EscalationPerson;
	note?: string;
	snapshot: string[];
	urgency: EscalationUrgency;
	at: string;
	by: CurrentUser;
	answer?: EscalationAnswer;
};

let asked: PatientFormAsk | null = null;
let concerns: TriageAlert[] = [];
let escalations: PatientEscalation[] = [];
let requests: EscalationRequest[] = [];
// The requests on screen now (the alert modal, the Alerts panel), so their toast stays away and nothing rings.
let onScreen: string[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

/** Opens Raise concern or Escalate for a patient, over whatever page is open. */
function askForPatientForm(kind: PatientFormKind, patientId: string, resend?: EscalationRequest) {
	asked = { kind, patientId, open: true, count: (asked?.count ?? 0) + 1, resend };
	emit();
}

function closePatientForm() {
	if (!asked?.open) return;
	asked = { ...asked, open: false };
	emit();
}

/**
 * Raises a concern: an alert from a clinician (`source.kind: "manual"`), so it takes its place wherever alerts show. No
 * `respondBy`: a concern never goes Overdue (CNC-020).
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

/** An id for a request, so alerts sent together share it. */
const newRequestId = () => `request-${nextId++}`;

/**
 * Asks the receiver (ESC-014). Called once for each alert sent, with the same `id` for the ones sent together, or once
 * with no alert.
 */
function requestEscalation({
	alert,
	...request
}: Omit<EscalationRequest, "alerts" | "urgency" | "at" | "answer"> & { alert?: TriageAlert }) {
	const sent = requests.find((item) => item.id === request.id);
	const added = alert ? [{ id: alert.id, title: alert.title, severity: alert.severity }] : [];
	const alerts = [...(sent?.alerts ?? []).filter((item) => item.id !== alert?.id), ...added];
	const next: EscalationRequest = {
		...request,
		alerts,
		urgency: alerts.some((item) => item.severity === "critical") ? "emergent" : "urgent",
		at: sent?.at ?? new Date().toISOString(),
	};
	requests = sent ? requests.map((item) => (item === sent ? next : item)) : [...requests, next];
	emit();
}

/** The receiver's answer. The first one stands. */
function answerEscalation(id: string, answer: Omit<EscalationAnswer, "at">) {
	if (!requests.some((item) => item.id === id && !item.answer)) return;
	requests = requests.map((item) => (item.id === id ? { ...item, answer: { ...answer, at: new Date().toISOString() } } : item));
	emit();
}

/** Accepts the latest request about an alert, for a scripted receiver (Scenario 5's backup intensivist). */
function acceptAlertEscalation(alertId: string) {
	const request = requests.filter((item) => item.alerts.some((alert) => alert.id === alertId)).at(-1);
	if (request) answerEscalation(request.id, { accepted: true });
}

/** Forgets everything, e.g. before a story. */
function resetEscalations() {
	asked = null;
	concerns = [];
	escalations = [];
	requests = [];
	emit();
}

const noRequests: EscalationRequest[] = [];
const noneOnScreen: string[] = [];

/** Every request, oldest first. */
const useEscalationRequests = () => React.useSyncExternalStore(subscribe, () => requests, () => noRequests);

/** One request, live. */
function useEscalationRequest(id?: string) {
	const all = useEscalationRequests();
	return id ? all.find((request) => request.id === id) : undefined;
}

/**
 * Whether a request still stands: one of its alerts is open and went to this receiver last. Sent on to someone else, or
 * resolved, there's nothing left to answer. With no alert, it stands until it's answered.
 */
const requestStands = (request: EscalationRequest, alerts: TriageAlert[]) =>
	!request.alerts.length ||
	alerts.some((alert) => alert.status === "escalated" && isOpenAlert(alert) && alert.addressed?.requestId === request.id);

/** The requests nobody has answered yet, oldest first. */
function useWaitingEscalations(alerts: TriageAlert[]) {
	const all = useEscalationRequests();
	return React.useMemo(() => all.filter((request) => !request.answer && requestStands(request, alerts)), [all, alerts]);
}

/** Says a request is on screen while the caller is mounted: opening it stops the ring, and closing it brings it back. */
function useEscalationOnScreen(id?: string) {
	React.useEffect(() => {
		if (!id) return;
		onScreen = [...onScreen, id];
		emit();
		return () => {
			const index = onScreen.indexOf(id);
			onScreen = onScreen.filter((_, position) => position !== index);
			emit();
		};
	}, [id]);
}

const useEscalationsOnScreen = () => React.useSyncExternalStore(subscribe, () => onScreen, () => noneOnScreen);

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

/**
 * Each patient's record with their escalations in the log, and each answer. Sending one with alerts attached is the
 * alerts' own line.
 */
function useRecordsWithEscalations(records?: PatientRecord[]) {
	const all = React.useSyncExternalStore(subscribe, () => escalations, () => noEscalations);
	const asks = useEscalationRequests();
	return React.useMemo(() => {
		if (!all.length && !asks.some((request) => request.answer)) return records;
		return records?.map((record) => {
			const answers = asks.flatMap((request): PatientActivity[] => {
				if (request.patientId !== record.id || !request.answer) return [];
				const { accepted, at, reason } = request.answer;
				const who = escalationPersonName(request.person);
				return [
					{
						id: `${request.id}-answer`,
						at,
						kind: "decision",
						// The logs add who, after it.
						title: accepted ? "Escalation accepted" : `Escalation declined${reason ? `: ${reason}` : ""}`,
						detail: request.alerts.map((alert) => alert.title).join(" · ") || undefined,
						by: who,
					},
				];
			});
			const sent = all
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
			const entries = [...sent, ...answers];
			return entries.length
				? { ...record, activity: [...entries, ...(record.activity ?? [])].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) }
				: record;
		});
	}, [all, asks, records]);
}

export {
	acceptAlertEscalation,
	answerEscalation,
	askForPatientForm,
	closePatientForm,
	escalatePatient,
	newRequestId,
	raiseConcern,
	requestEscalation,
	requestStands,
	resetEscalations,
	useAlertsWithConcerns,
	useEscalationOnScreen,
	useEscalationRequest,
	useEscalationRequests,
	useEscalationsOnScreen,
	usePatientFormAsk,
	useRecordsWithEscalations,
	useWaitingEscalations,
	withConcernDetails,
	type ConcernInput,
	type EscalationRequest,
	type EscalationUrgency,
	type PatientEscalation,
	type PatientFormAsk,
	type PatientFormKind,
};
