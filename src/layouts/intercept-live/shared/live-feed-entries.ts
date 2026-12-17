import type { LiveFeedEntry, LiveFeedKind, LiveFeedPatient } from "@/components/data-display/live-feed";

import { familyUpdateDeclineReasons, type FamilyUpdateHistoryEntry } from "../family-update/family-update-store";
import { alertStatusChanges, isOpenAlert, type TriageAlert, type TriageAlertSeverity } from "../monitoring/triage-queue";
import { withActivityEvents, type PatientActivity } from "../patient-details/activity";
import type { PatientTimeline, TimelineEvent } from "../patient-details/sections/timeline-section";

// The Live feed's lines for one patient (Nov 11, 2026, user's calls: "like a log, not just alerts", "keep historical
// data"; the same lines on the patient's page and in everyone's feed, "applied globally"): the record's timeline events
// and activity (care, drips, ventilator, labs, notes), the patient's alerts, live, each as it fired and each change of
// status as its own line, and each family update sent or not sent (PRD Family update FAM-004).

const severityWords: Record<TriageAlertSeverity, string> = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };

const statusWords: Record<string, string> = {
	acknowledged: "Acknowledged",
	escalated: "Escalated",
	resolved: "Resolved",
	declined: "Declined",
};

type PatientFeedSource = {
	timeline?: PatientTimeline;
	activity?: PatientActivity[];
	/** The patient's alerts: the live ones, the ones the feed resolved and the record's history. One alert counts once. */
	alerts: TriageAlert[];
	/**
	 * The patient's family updates (the family update store's History): each one sent or not sent is a line, with who and
	 * when (FAM-004). The family's own messages aren't lines; they're in the Inbox.
	 */
	familyUpdates?: FamilyUpdateHistoryEntry[];
	/** Who the lines are about, in everyone's feed. Leave it out on the patient's own page. */
	patient?: LiveFeedPatient;
	/** The signed-in clinician's name: who did a step that names no one (`TriageAlert.addressed.by`). */
	clinician?: string;
	/** Opens an open alert (its lines). A resolved alert's lines don't open it (Nov 11, 2026, user's call). */
	onOpenAlert?: (alertId: string) => void;
	/** What the other lines open, e.g. the patient's page from everyone's feed. */
	onOpenPatient?: () => void;
	/** The patient's page as an address, with `onOpenPatient`: those lines become links (Cmd/Ctrl+click opens a new tab). */
	patientHref?: string;
};

function patientFeedEntries({
	timeline,
	activity,
	alerts,
	familyUpdates = [],
	patient,
	clinician,
	onOpenAlert,
	onOpenPatient,
	patientHref,
}: PatientFeedSource): LiveFeedEntry[] {
	const unique = [...new Map(alerts.map((alert) => [alert.id, alert])).values()];
	const titles = unique.map((alert) => alert.title.toLowerCase());
	const events = timeline ? withActivityEvents(timeline, activity).events : [];
	const prefix = patient ? `${patient.name}-` : "";
	return [
		// The timeline's own alert marks, unless the alert is in the live list (which has its status and times).
		...events
			.filter((event) => event.kind !== "alert" || !titles.some((title) => event.label.toLowerCase().includes(title)))
			.map(
				(event): LiveFeedEntry => ({
					id: `${prefix}event-${event.id}`,
					at: event.at,
					kind: event.kind as LiveFeedKind,
					title: event.label,
					patient,
					onSelect: onOpenPatient,
					href: onOpenPatient ? patientHref : undefined,
				}),
			),
		...unique.flatMap((alert): LiveFeedEntry[] => {
			const open = isOpenAlert(alert);
			const onSelect = open && onOpenAlert ? () => onOpenAlert(alert.id) : undefined;
			const fired: LiveFeedEntry = {
				id: `${prefix}alert-${alert.id}`,
				at: alert.firedAt,
				kind: "alert",
				// A clinician's concern says who raised it and why, in place of the alert's reason (PRD Clinician concerns CNC-020).
				title: alert.rationale
					? `${severityWords[alert.severity]} concern: ${alert.title.replace(/^Concern: /, "")}`
					: `${severityWords[alert.severity]} alert: ${alert.title}`,
				detail: alert.rationale ? `${alert.source.name} · ${alert.rationale}` : alert.reason,
				severity: alert.severity,
				patient,
				onSelect,
			};
			return [
				fired,
				// Everything done to it, a line each: escalated again, the first escalation stays (PRD ESC-011).
				...alertStatusChanges(alert).map(({ status, addressed }, index): LiveFeedEntry => {
					const to = addressed.toName ?? addressed.to;
					// "Joanna Smith to Intensivist on call": a log names everyone, the reader included (PRD ESC-013).
					const who = [addressed.by ?? clinician, to ? `to ${to}` : undefined].filter(Boolean).join(" ");
					return {
						id: `${prefix}alert-${alert.id}-${index}-${status}`,
						at: addressed.at,
						kind: "alert-status",
						title: `${statusWords[status] ?? status}: ${alert.title}`,
						detail: [who, addressed.reason ?? addressed.note].filter(Boolean).join(" · ") || undefined,
						resolved: status === "resolved",
						patient,
						onSelect,
					};
				}),
			];
		}),
		// "Family update sent to Karen Hayes", "Joanna Smith · Sent edited"; "Family update not sent: Family already
		// updated", "Joanna Smith · {note}". The outcome as BR-07 records it (FAM-004).
		...familyUpdates.flatMap((update): LiveFeedEntry[] => {
			if (update.kind === "question") return [];
			const line = {
				id: `${prefix}${update.id}`,
				at: new Date(update.at).toISOString(),
				kind: "family" as const,
				patient,
				onSelect: onOpenPatient,
				href: onOpenPatient ? patientHref : undefined,
			};
			return update.kind === "sent"
				? [
						{
							...line,
							title: `Family update sent to ${joinNames(update.to.map((contact) => contact.name))}`,
							detail: `${update.sentBy} · ${update.edited ? "Sent edited" : "Sent as drafted"}`,
						},
					]
				: [
						{
							...line,
							title: `Family update not sent: ${familyUpdateDeclineReasons[update.reason]}`,
							detail: [update.by, update.note].filter(Boolean).join(" · "),
						},
					];
		}),
	];
}

/** "Karen Hayes", "Karen Hayes and Michael Hayes", "A, B and C". */
const joinNames = (names: string[]) =>
	names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/**
 * The timeline with the patient's alerts on its events lane (Nov 24, 2026): each alert as it fired, in its severity, and
 * a resolved one again as it was resolved. They replace the timeline's own alert marks for the same alert, as in the
 * feed. An open alert keeps its id, so its bell opens it; a resolved alert's doesn't (as its feed lines).
 */
function withAlertEvents(timeline: PatientTimeline, alerts: TriageAlert[]): PatientTimeline {
	const unique = [...new Map(alerts.map((alert) => [alert.id, alert])).values()];
	if (!unique.length) return timeline;
	const titles = unique.map((alert) => alert.title.toLowerCase());
	const alertEvents = unique.flatMap((alert): TimelineEvent[] => {
		const fired: TimelineEvent = {
			id: `alert-${alert.id}`,
			at: alert.firedAt,
			kind: "alert",
			label: alert.title,
			severity: alert.severity,
			alertId: isOpenAlert(alert) ? alert.id : undefined,
		};
		if (alert.status !== "resolved" || !alert.addressed) return [fired];
		return [
			fired,
			{ id: `alert-${alert.id}-resolved`, at: alert.addressed.at, kind: "alert", label: alert.title, severity: "resolved" },
		];
	});
	return {
		...timeline,
		events: [
			...timeline.events.filter((event) => event.kind !== "alert" || !titles.some((title) => event.label.toLowerCase().includes(title))),
			...alertEvents,
		].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)),
	};
}

export { patientFeedEntries, withAlertEvents, type PatientFeedSource };
