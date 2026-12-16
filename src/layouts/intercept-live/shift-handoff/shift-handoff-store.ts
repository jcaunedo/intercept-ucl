import * as React from "react";

import type { AvatarFallbackProps } from "@/components/data-display/avatar";

import type { PatientActivity } from "../patient-details/activity";
import type { PatientRecord } from "../patient-details/patient-details";
import type { HandoffPatient } from "./shift-handoff-data";

// The shift's handoffs, in one place (PRD Shift handoff), one per outgoing clinician: what they reviewed and wrote, who
// each patient goes to, the copy they sent, and each recipient's acknowledgment. The handoff page, the notice, the
// Inbox, signing out and the patients' records read it, so leaving the page never loses a draft and they all agree.
// Mock: the app's API holds the handoffs, and the recipient is someone else's browser; it lasts until a reload.

/** I-PASS's illness severity (HND-021), which only the clinician sets. */
type IllnessSeverity = "stable" | "watcher" | "unstable";

/** Someone on the next shift a patient can go to. */
type HandoffRecipient = {
	id: string;
	name: string;
	/** "Intensivist", "Advanced Practice Provider (APP)", "Critical Care RN". */
	role: string;
	initials: string;
	src?: string;
	tone?: AvatarFallbackProps["tone"];
	/** When their shift starts, ISO 8601. */
	startsAt?: string;
	/** The hospitals whose records they can open (HND-011). Without it, every one. */
	hospitalIds?: string[];
};

/** Who hands off. */
type HandoffClinician = Pick<HandoffRecipient, "name" | "initials" | "src" | "tone"> & { role?: string };

/** What the outgoing clinician set and wrote for one patient. */
type HandoffEntry = {
	/** Set: the patient counts as reviewed. */
	severity?: IllnessSeverity;
	/** The draft's lines, once edited. */
	summary?: string;
	watch?: string;
	note?: string;
	/** The note was added or changed after sending ("Added after sending"). */
	noteAddedAt?: string;
	/** Who this patient goes to, when it isn't the handoff's own recipient. */
	recipientId?: string;
};

/** One recipient's side of a sent handoff. */
type HandoffDelivery = {
	recipient: HandoffRecipient;
	patientIds: string[];
	/** The patients they opened: all of them, and Acknowledge is enabled (HND-031). */
	openedIds: string[];
	acknowledgedAt?: string;
	/** I-PASS's synthesis by receiver: what they understood, in their words (HND-035). */
	readBack?: string;
};

type ShiftHandoff = {
	from: HandoffClinician;
	/** "Day shift, Wed, Dec 16 · ends 8:00 PM". */
	shift?: string;
	status: "draft" | "sent";
	recipientId?: string;
	entries: Record<string, HandoffEntry>;
	sentAt?: string;
	/** Sent by signing out, without the clinician sending it (HND-023). */
	unsent?: boolean;
	/** The patients as they stood when it was sent. */
	patients: HandoffPatient[];
	deliveries: HandoffDelivery[];
};

type Handoffs = Record<string, ShiftHandoff>;

const none: Handoffs = {};
let handoffs: Handoffs = none;
const listeners = new Set<() => void>();

function commit(next: Handoffs) {
	handoffs = next;
	listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

const draftFrom = (from: HandoffClinician): ShiftHandoff => ({ from, status: "draft", entries: {}, patients: [], deliveries: [] });

function update(from: HandoffClinician, change: (handoff: ShiftHandoff) => ShiftHandoff) {
	commit({ ...handoffs, [from.name]: change(handoffs[from.name] ?? draftFrom(from)) });
}

/** What the clinician set or wrote for a patient. A note changed after sending is marked so. */
function updateHandoffEntry(from: HandoffClinician, patientId: string, patch: Omit<HandoffEntry, "noteAddedAt">) {
	update(from, (handoff) => {
		const entry = { ...handoff.entries[patientId], ...patch };
		if (handoff.status === "sent" && "note" in patch) entry.noteAddedAt = patch.note?.trim() ? new Date().toISOString() : undefined;
		return { ...handoff, entries: { ...handoff.entries, [patientId]: entry } };
	});
}

/** Who the whole handoff goes to; a patient given to someone else stays with them. */
function setHandoffRecipient(from: HandoffClinician, recipientId: string) {
	update(from, (handoff) => ({ ...handoff, recipientId }));
}

/** Sends the handoff: each recipient gets their patients, as they stand now. */
/** How the outgoing clinician's word orders the patients sent: one they didn't review stays between sick and stable. */
const severityOrder = (severity?: IllnessSeverity) => (severity === "unstable" ? 0 : severity === "stable" ? 2 : 1);

function sendShiftHandoff(
	from: HandoffClinician,
	{
		patients,
		recipients,
		recipientOf,
		shift,
		unsent,
	}: {
		patients: HandoffPatient[];
		recipients: HandoffRecipient[];
		recipientOf: (patientId: string) => string | undefined;
		shift?: string;
		/** Signed out without sending it (HND-023). */
		unsent?: boolean;
	},
) {
	update(from, (handoff) => ({
		...handoff,
		from,
		shift,
		status: "sent",
		sentAt: new Date().toISOString(),
		unsent,
		// Sickest first as they left them: what they set comes before the order the handoff was drafted in.
		patients: [...patients].sort(
			(a, b) => severityOrder(handoff.entries[a.id]?.severity) - severityOrder(handoff.entries[b.id]?.severity),
		),
		deliveries: recipients.flatMap((recipient) => {
			const patientIds = patients.filter((patient) => recipientOf(patient.id) === recipient.id).map((patient) => patient.id);
			return patientIds.length ? [{ recipient, patientIds, openedIds: [] }] : [];
		}),
	}));
}

function updateDelivery(fromName: string, recipientName: string, change: (delivery: HandoffDelivery) => HandoffDelivery) {
	const handoff = handoffs[fromName];
	if (!handoff) return;
	commit({
		...handoffs,
		[fromName]: {
			...handoff,
			deliveries: handoff.deliveries.map((delivery) => (delivery.recipient.name === recipientName ? change(delivery) : delivery)),
		},
	});
}

/** The recipient opened a patient. */
function openHandoffPatient(fromName: string, recipientName: string, patientId: string) {
	updateDelivery(fromName, recipientName, (delivery) =>
		delivery.openedIds.includes(patientId) ? delivery : { ...delivery, openedIds: [...delivery.openedIds, patientId] },
	);
}

/** The recipient has the handoff: their patients are theirs from now on (HND-031, HND-024). */
function acknowledgeHandoff(fromName: string, recipientName: string, readBack?: string) {
	updateDelivery(fromName, recipientName, (delivery) => ({
		...delivery,
		acknowledgedAt: new Date().toISOString(),
		readBack: readBack?.trim() || undefined,
	}));
}

/** The handoffs as they are, and the ones another window of the app sent (`handoff-window.ts`). */
const currentHandoffs = () => handoffs;
const receiveHandoffs = (next: Handoffs) => commit(next);

/** Forgets every handoff: Reset prototype, and before each story when they run as tests (they share one page). */
const resetShiftHandoffs = () => commit(none);

const useHandoffs = () =>
	React.useSyncExternalStore(
		subscribe,
		() => handoffs,
		() => none,
	);

/** The clinician's own handoff, once they've started it. */
const useShiftHandoff = (name: string): ShiftHandoff | undefined => useHandoffs()[name];

/** A handoff sent to the clinician, with their part of it. */
type IncomingHandoff = { handoff: ShiftHandoff; delivery: HandoffDelivery };

/** The handoffs sent to the clinician, the latest first; acknowledged ones included. */
function useIncomingHandoffs(name: string | undefined): IncomingHandoff[] {
	const all = useHandoffs();
	return React.useMemo(
		() =>
			Object.values(all)
				.flatMap((handoff) => {
					const delivery = handoff.deliveries.find((item) => item.recipient.name === name);
					return handoff.status === "sent" && delivery ? [{ handoff, delivery }] : [];
				})
				.sort((a, b) => Date.parse(b.handoff.sentAt!) - Date.parse(a.handoff.sentAt!)),
		[all, name],
	);
}

/** "Mark Sullivan", "Mark Sullivan and Nathan Cooper". */
const joinNames = (names: string[]) =>
	names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** Each patient's record with their handoff sent and acknowledged in the log (HND-AC-08, CCO-003). */
function useRecordsWithHandoffs(records?: PatientRecord[]) {
	const all = useHandoffs();
	return React.useMemo(() => {
		const sent = Object.values(all).filter((handoff) => handoff.status === "sent");
		if (!sent.length) return records;
		return records?.map((record) => {
			const entries = sent.flatMap((handoff): PatientActivity[] => {
				const delivery = handoff.deliveries.find((item) => item.patientIds.includes(record.id));
				if (!delivery) return [];
				const id = `handoff-${handoff.from.name}-${record.id}`;
				return [
					...(delivery.acknowledgedAt
						? [
								{
									id: `${id}-acknowledged`,
									at: delivery.acknowledgedAt,
									kind: "note" as const,
									title: `Handoff from ${handoff.from.name} acknowledged`,
									by: delivery.recipient.name,
								},
							]
						: []),
					{ id: `${id}-sent`, at: handoff.sentAt!, kind: "note", title: `Handed off to ${delivery.recipient.name}`, by: handoff.from.name },
				];
			});
			return entries.length
				? { ...record, activity: [...entries, ...(record.activity ?? [])].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)) }
				: record;
		});
	}, [all, records]);
}

export {
	acknowledgeHandoff,
	currentHandoffs,
	joinNames,
	openHandoffPatient,
	receiveHandoffs,
	resetShiftHandoffs,
	sendShiftHandoff,
	setHandoffRecipient,
	subscribe as subscribeHandoffs,
	updateHandoffEntry,
	useIncomingHandoffs,
	useRecordsWithHandoffs,
	useShiftHandoff,
	type HandoffClinician,
	type HandoffDelivery,
	type HandoffEntry,
	type HandoffRecipient,
	type IllnessSeverity,
	type IncomingHandoff,
	type ShiftHandoff,
};
