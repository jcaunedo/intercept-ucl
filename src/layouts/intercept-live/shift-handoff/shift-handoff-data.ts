import * as React from "react";

import { useCurrentMinute } from "@/lib/hooks/use-current-minute";

import type { AlertDetailData } from "../alert-panel/alert-panel";
import type { MessageConversation } from "../messages/messages-panel";
import { isOpenAlert, type TriageAlert, type TriageAlertSeverity } from "../monitoring/triage-queue";
import type { PatientRecord } from "../patient-details/patient-details";
import { patientStatus, patientStatuses } from "../patients/patient-status";
import type { CensusPatient } from "../patients/patients-panel";
import { patientInitials } from "../shared/patient-avatar";
import type { HandoffRecipient } from "./shift-handoff-store";

// What a shift handoff holds for each patient (PRD Shift handoff HND-010), worked out from the live state: the open
// alerts, the sepsis bundle, the plan's open actions, the bedside tasks, pending results, orders to decide, unread
// messages, what happened this shift, and an I-PASS draft (HND-OD-02: the format until Clinical settles it). The
// handoff page shows it as it stands until it's sent; sending keeps a copy, so what came after reads as new.

/** What kind of open work a line is, in the order the list reads once the overdue ones are first. */
type HandoffItemKind = "alert" | "concern" | "bundle" | "action" | "task" | "result" | "order" | "message";

/** One thing still open for a patient. */
type HandoffItem = {
	id: string;
	kind: HandoffItemKind;
	title: string;
	/** Who does it, or where it comes from: "Hospital team", "Sidney sepsis protocol". */
	detail?: string;
	/** ISO 8601. Past it, the item is overdue and leads the list. */
	dueAt?: string;
	severity?: TriageAlertSeverity;
};

/** Something that happened this shift. */
type HandoffEvent = { id: string; at: string; title: string; detail?: string };

/** One patient in the handoff. */
type HandoffPatient = {
	id: string;
	/** "Hayes, Margaret", as the cards show it. */
	name: string;
	/** "Margaret Hayes", in sentences. */
	fullName: string;
	/** "Chadron Memorial · Med-Surg · Bed 4". */
	location: string;
	hospitalId: string;
	photo?: string;
	initials: string;
	/** "62 F". */
	demographics?: string;
	/** Their worst open alert. */
	severity?: TriageAlertSeverity;
	/** "NEWS2 7 High (+2 in 24 h)". */
	score?: string;
	/** I-PASS: the patient in a few sentences. */
	summary: string;
	/** I-PASS: situation awareness, one line each. */
	watch: string;
	items: HandoffItem[];
	happened: HandoffEvent[];
};

/** A patient who left during the shift: "Linda Shaw · transferred to Front Range at 4:38 AM". */
type HandoffDeparture = { id: string; name: string; text: string; at: string };

/** The clinician's shift and who comes on after it. */
type ShiftHandoffSource = {
	/** "Day shift". */
	shiftName: string;
	/** The clinicians on the next shift. Empty while nobody is scheduled. */
	nextShift: HandoffRecipient[];
};

/** What the shell needs for the handoff page: the shift, and the clinician's patients as they stand now. */
type ShiftHandoffData = ShiftHandoffSource & { patients: HandoffPatient[]; departures: HandoffDeparture[] };

/** The handoff covers the last 12 h, a shift's length. */
const SHIFT_MS = 12 * 60 * 60_000;

const severityRank: Record<TriageAlertSeverity, number> = { critical: 4, high: 3, medium: 2, low: 1 };
const bandRank: Record<string, number> = { critical: 5, high: 4, medium: 3, moderate: 3, low: 1, unknown: 0 };
const bandWords: Record<string, string> = {
	critical: "Critical",
	high: "High",
	medium: "Medium",
	moderate: "Moderate",
	low: "Low",
	unknown: "Unknown",
};

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const formatTime = (iso: string) => new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

const isOverdue = (item: HandoffItem, now: number) => Boolean(item.dueAt) && Date.parse(item.dueAt!) < now;

/** Overdue first, the longest overdue leading; then alerts by severity; then what's due soonest; then the rest. */
function compareItems(now: number) {
	const rank = (item: HandoffItem) =>
		isOverdue(item, now) ? 0 : item.severity ? 5 - severityRank[item.severity] : item.dueAt ? 5 : 6;
	return (a: HandoffItem, b: HandoffItem) =>
		rank(a) - rank(b) || Date.parse(a.dueAt ?? "9999") - Date.parse(b.dueAt ?? "9999");
}

/** What the handoff reads of a patient: the Patients page's and Monitoring's both fit. */
type HandoffSourcePatient = Pick<
	CensusPatient,
	| "id"
	| "lastName"
	| "firstName"
	| "photo"
	| "age"
	| "sex"
	| "hospital"
	| "hospitalId"
	| "unit"
	| "room"
	| "bed"
	| "mine"
	| "acuity"
	| "trajectory"
	| "scoreChange4h"
	| "status"
	| "statusAt"
	| "transferredTo"
>;

type HandoffSources = {
	patients: HandoffSourcePatient[];
	records?: PatientRecord[];
	alerts: TriageAlert[];
	/** The alerts' details, for the bedside tasks their pathways started. */
	alertDetails?: AlertDetailData[];
	conversations?: readonly MessageConversation[];
	readIds?: ReadonlySet<string>;
	now: number;
};

function itemsOf(
	patientId: string,
	record: PatientRecord | undefined,
	alerts: TriageAlert[],
	{ alertDetails = [], conversations = [], readIds, now }: HandoffSources,
): HandoffItem[] {
	const bundle = [...(record?.sepsis?.bundle ?? []), ...(record?.sepsis?.hospitalProtocol?.elements ?? [])];
	const tasks = alertDetails
		.filter((detail) => detail.alert.patientId === patientId && detail.pathwayStatus && detail.pathwayStatus !== "suggested")
		.flatMap((detail) => detail.tasks?.tasks ?? []);
	const items: HandoffItem[] = [
		...alerts.map(
			(alert): HandoffItem => ({
				id: `alert-${alert.id}`,
				kind: alert.source.kind === "manual" ? "concern" : "alert",
				title: alert.title,
				detail:
					alert.source.kind === "manual"
						? [`Concern from ${alert.source.name}`, alert.rationale].filter(Boolean).join(" · ")
						: alert.reason,
				severity: alert.severity,
			}),
		),
		...bundle
			.filter((element) => element.status === "due")
			.map((element): HandoffItem => ({ id: `bundle-${element.id}`, kind: "bundle", title: element.label, detail: "Sepsis bundle", dueAt: element.dueAt })),
		...(record?.planOfCare?.items ?? []).flatMap((problem) =>
			(problem.actions ?? [])
				.filter((action) => action.status === "pending" || action.status === "in-progress")
				.map(
					(action): HandoffItem => ({
						id: `action-${action.id}`,
						kind: "action",
						title: action.title,
						detail: action.assignee ?? (action.team === "intercept" ? "Intercept team" : "Hospital team"),
						dueAt: action.dueAt,
					}),
				),
		),
		...tasks
			.filter((task) => task.status === "open")
			.map((task): HandoffItem => ({ id: `task-${task.id}`, kind: "task", title: task.title, detail: task.assignee, dueAt: task.dueAt })),
		...(record?.labs ?? [])
			.filter((lab) => lab.value === undefined && lab.collectedAt)
			.map((lab): HandoffItem => ({ id: `lab-${lab.name}`, kind: "result", title: `${lab.name} result`, detail: `Collected ${formatTime(lab.collectedAt!)}` })),
		...(record?.chart?.cultures ?? [])
			.filter((culture) => culture.status === "pending" || culture.status === "preliminary")
			.map((culture): HandoffItem => ({ id: `culture-${culture.specimen}`, kind: "result", title: `${culture.specimen}${/culture/i.test(culture.specimen) ? "" : " culture"} result`, detail: culture.summary })),
		...(record?.orders?.recommendations ?? [])
			.filter((order) => !order.outcome)
			.map((order): HandoffItem => ({ id: `order-${order.id}`, kind: "order", title: order.title, detail: "Order to decide", dueAt: order.dueAt })),
		...conversations
			.filter((conversation) => conversation.patient?.id === patientId && conversation.unread && !readIds?.has(conversation.id))
			.map(
				(conversation): HandoffItem => ({
					id: `message-${conversation.id}`,
					kind: "message",
					title: `${conversation.urgent ? "Urgent message" : "Message"} from ${conversation.with.name}`,
					detail: "Unread",
				}),
			),
	];
	// The same work can come from two places (a bundle element the plan also lists): once.
	return [...new Map(items.map((item) => [item.id, item])).values()].sort(compareItems(now));
}

function summaryOf(patient: HandoffSourcePatient, record: PatientRecord | undefined, now: number) {
	const who = [patient.age, patient.sex].filter(Boolean).join(" ");
	// The brief usually opens with the diagnosis: said once.
	const named = record?.diagnosis?.split(/[\s,]/)[0]?.toLowerCase();
	const inBrief = Boolean(named && record?.brief?.text.toLowerCase().includes(named));
	const diagnosis = inBrief ? undefined : (record?.diagnosis ?? "diagnosis not recorded");
	const day = record?.icuAdmittedAt
		? `ICU day ${Math.floor((now - Date.parse(record.icuAdmittedAt)) / (24 * 60 * 60_000)) + 1}`
		: undefined;
	const lead = [who, who ? diagnosis && diagnosis.charAt(0).toLowerCase() + diagnosis.slice(1) : diagnosis, day].filter(Boolean).join(", ");
	return [lead && `${capitalize(lead)}.`, record?.brief?.text].filter(Boolean).join(" ");
}

function watchOf(record: PatientRecord | undefined) {
	const allergies = record?.allergies?.length
		? `Allergic to ${record.allergies.join(", ")}`
		: record?.allergies
			? "No known allergies"
			: "Allergies unknown";
	return [
		record?.infusions?.length &&
			`Infusions: ${record.infusions.map((item) => `${item.drug} ${item.rate ?? "(rate unavailable)"}`).join(", ")}`,
		record?.ventilator && `Breathing: ${[record.ventilator.support, record.ventilator.mode].filter(Boolean).join(", ")}`,
		[record?.codeStatus ?? "Code status not documented", allergies, record?.isolation].filter(Boolean).join(". "),
	]
		.filter(Boolean)
		.join("\n");
}

/** The clinician's patients in hospital, sickest first: the cards' order with Active alerts on (`byAlertPriority`). */
function handoffPatients(sources: HandoffSources): HandoffPatient[] {
	const { patients, records = [], alerts, now } = sources;
	const recordById = new Map(records.map((record) => [record.id, record]));
	const since = now - SHIFT_MS;
	const worst = (open: TriageAlert[]) => open[0];
	return patients
		.filter((patient) => patient.mine && patientStatuses[patientStatus(patient)].inHospital)
		.map((patient) => ({
			patient,
			open: alerts
				.filter((alert) => alert.patientId === patient.id && isOpenAlert(alert))
				.sort((a, b) => severityRank[b.severity] - severityRank[a.severity] || Date.parse(a.firedAt) - Date.parse(b.firedAt)),
		}))
		.sort((a, b) => {
			const severity = (entry: typeof a) => (worst(entry.open) ? severityRank[worst(entry.open).severity] : 0);
			const band = (entry: typeof a) => bandRank[entry.patient.acuity?.level ?? ""] ?? -1;
			const score = (entry: typeof a) => Number(entry.patient.acuity?.score ?? -1);
			const waited = (entry: typeof a) => (worst(entry.open) ? Date.parse(worst(entry.open).firedAt) : Infinity);
			return (
				severity(b) - severity(a) ||
				band(b) - band(a) ||
				(b.patient.scoreChange4h ?? 0) - (a.patient.scoreChange4h ?? 0) ||
				(waited(a) === waited(b) ? 0 : waited(a) - waited(b)) ||
				score(b) - score(a) ||
				a.patient.lastName.localeCompare(b.patient.lastName)
			);
		})
		.map(({ patient, open }): HandoffPatient => {
			const record = recordById.get(patient.id);
			const { acuity, trajectory } = patient;
			const change = trajectory?.value && !/^[+−-]?0$/.test(String(trajectory.value)) ? ` (${trajectory.value} in 24 h)` : "";
			return {
				id: patient.id,
				name: [patient.lastName, patient.firstName].filter(Boolean).join(", "),
				fullName: [patient.firstName, patient.lastName].filter(Boolean).join(" "),
				location: [patient.hospital, patient.unit, patient.bed ?? patient.room].filter(Boolean).join(" · "),
				hospitalId: patient.hospitalId,
				photo: record?.photo ?? patient.photo,
				initials: patientInitials(patient),
				demographics: [patient.age, patient.sex].filter(Boolean).join(" ") || undefined,
				severity: worst(open)?.severity,
				score: acuity?.score === undefined ? undefined : `${acuity.label} ${acuity.score} ${bandWords[acuity.level ?? "unknown"]}${change}`,
				summary: summaryOf(patient, record, now),
				watch: watchOf(record),
				items: itemsOf(patient.id, record, open, sources),
				happened: (record?.activity ?? [])
					.filter((entry) => Date.parse(entry.at) >= since && Date.parse(entry.at) <= now && !entry.id.startsWith("handoff-"))
					.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
					.map(({ id, at, title, detail }) => ({ id, at, title, detail })),
			};
		});
}

/** The clinician's patients who left during the shift (HND-010), the latest first. */
function handoffDepartures(patients: HandoffSourcePatient[], now: number): HandoffDeparture[] {
	return patients
		.filter((patient) => patient.mine && (patient.status === "transferred" || patient.status === "discharged"))
		.filter((patient) => patient.statusAt && Date.parse(patient.statusAt) >= now - SHIFT_MS)
		.sort((a, b) => Date.parse(b.statusAt!) - Date.parse(a.statusAt!))
		.map((patient) => ({
			id: patient.id,
			name: [patient.firstName, patient.lastName].filter(Boolean).join(" "),
			at: patient.statusAt!,
			text: `${patient.status === "transferred" ? `transferred${patient.transferredTo ? ` to ${patient.transferredTo}` : ""}` : "discharged"} at ${formatTime(patient.statusAt!)}`,
		}));
}

/** The shell's handoff, from the layout's live data. Nothing without a `shift`: there's no Start handoff then. */
function useShiftHandoffData(
	shift: ShiftHandoffSource | undefined,
	{ patients, records, alerts, alertDetails, conversations, readIds }: Omit<HandoffSources, "now">,
): ShiftHandoffData | undefined {
	const now = useCurrentMinute();
	return React.useMemo(() => {
		if (!shift) return undefined;
		const at = now ?? Date.now();
		return {
			...shift,
			patients: handoffPatients({ patients, records, alerts, alertDetails, conversations, readIds, now: at }),
			departures: handoffDepartures(patients, at),
		};
	}, [shift, patients, records, alerts, alertDetails, conversations, readIds, now]);
}

/**
 * What becomes a Handoff item in the incoming clinician's Inbox once they acknowledge (HND-031): the open work nothing
 * else brings them. An alert, an order to decide and a message are already in their Inbox or Messages.
 */
const inboxKinds: ReadonlySet<HandoffItemKind> = new Set(["bundle", "action", "task", "result"]);

export {
	handoffDepartures,
	handoffPatients,
	inboxKinds,
	isOverdue,
	useShiftHandoffData,
	type HandoffDeparture,
	type HandoffEvent,
	type HandoffItem,
	type HandoffItemKind,
	type HandoffPatient,
	type ShiftHandoffData,
	type ShiftHandoffSource,
};
