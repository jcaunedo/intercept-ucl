import * as React from "react";

import type { FamilyContact } from "../shared/family-contact";

// The family update's state outside the page (PRD Family update): the Create menu's Update family asks the page to open
// its panel, each patient's update lives here so closing the panel never loses a draft or a sent update (FAM-040), and
// the family's phone (FAM-060, the prototype's mock) reads what was sent. One module store, as the specialist requests'
// (`specialist-request-store.ts`); Reset prototype reloads the page, which starts it over.

/** One thing a draft drew on, with when it happened when the record has it (FAM-030): "RR 20, SpO₂ 95% on 2 L · 6:00 AM". */
type FamilyUpdateSource = { label: string; when?: string };

/**
 * What Intercept Live drafts for a patient's family from their record (FAM-031): the text, its sources, and who it
 * speaks for. `from` and `hospital` are what the family's text message and screen say; `callNumber` is the hospital's
 * number from the record, for **Call the nurses' station**.
 */
type FamilyUpdateDraft = {
	text: string;
	sources: FamilyUpdateSource[];
	/** Who's writing, as the family reads it: "Dr. Joanna Smith". */
	from: string;
	hospital: string;
	callNumber: string;
};

/** Why an update wasn't sent (FAM-040). */
type FamilyUpdateDeclineReason = "already-updated" | "not-now" | "calling" | "other";

const familyUpdateDeclineReasons: Record<FamilyUpdateDeclineReason, string> = {
	"already-updated": "Family already updated",
	"not-now": "Not the right time",
	calling: "I'll call them myself",
	other: "Other",
};

/** An update as it stands (PRD Family update §12). Times are epoch ms. */
type FamilyUpdateState =
	| { status: "drafting" }
	/**
	 * The draft, as drafted (`drafted`) and as the clinician has it now (`text`); `drafted` is empty when drafting failed.
	 * `failed`: the last Send update didn't go out (Couldn't send, FAM-041); the draft is kept for Try again.
	 */
	| { status: "draft"; text: string; drafted: string; sending?: boolean; failed?: boolean }
	/** `to`: who it went to, the record's contact and any added in Intercept the clinician kept (FAM-011). */
	| { status: "sent"; text: string; edited: boolean; at: number; openedAt?: number; to: FamilyContact[] }
	| { status: "not-sent"; text: string; reason: FamilyUpdateDeclineReason; note?: string; at: number };

/** A sent update, as the family's phone shows it: who it's from, about whom, and when. */
type SentFamilyUpdate = {
	id: string;
	patientId: string;
	patientName: string;
	/** Everyone it went to. */
	to: FamilyContact[];
	/** Who it's from, as the family reads it: "Dr. Joanna Smith". */
	from: string;
	/**
	 * The clinician who sent it, as the team reads it in the panel's History: "Joanna Smith" (FAM-070). The history is
	 * the patient's, so each update names its sender.
	 */
	sentBy: string;
	hospital: string;
	callNumber: string;
	text: string;
	/** Whether the clinician changed the draft before sending it: Sent edited, else Sent as drafted (FAM-004). */
	edited: boolean;
	at: number;
	openedAt?: number;
};

/** An update the clinician didn't send (FAM-040), kept in the patient's History with its reason and who decided. */
type DeclinedFamilyUpdate = {
	id: string;
	patientId: string;
	text: string;
	reason: FamilyUpdateDeclineReason;
	note?: string;
	/** The clinician who decided not to send it. */
	by: string;
	at: number;
};

/**
 * A question the family sent from their link (FAM-021): a bounded reply, not a chat. It waits in the patient's panel and
 * as an Inbox item (Family question) until an update is sent, which answers it.
 */
type FamilyQuestion = {
	id: string;
	patientId: string;
	patientName: string;
	/** Who asked: the contact's name, "Karen Hayes". */
	from: string;
	/** How they're related to the patient, "daughter". */
	relationship?: string;
	text: string;
	at: number;
	/** The update that answered it: when, its id and who sent it. */
	answered?: { at: number; updateId: string; by: string };
};

/** One line of a patient's family update History (FAM-070), newest first: an update sent, one not sent, or a question. */
type FamilyUpdateHistoryEntry =
	| ({ kind: "sent" } & SentFamilyUpdate)
	| ({ kind: "not-sent" } & DeclinedFamilyUpdate)
	| ({ kind: "question" } & FamilyQuestion);

// How long Intercept Live takes to draft and to send, in the prototype (the service's stand-in).
const DRAFT_MS = 1400;
const SEND_MS = 700;

/** The latest Update family, until the patient's page has opened its panel for it (`handled`). */
let asked: { patientId: string; count: number; handled: boolean } | null = null;
let updates: Record<string, FamilyUpdateState> = {};
let sent: SentFamilyUpdate[] = [];
let declined: DeclinedFamilyUpdate[] = [];
let questions: FamilyQuestion[] = [];
const noQuestions: FamilyQuestion[] = [];
// Each patient's questions not answered yet, built once per change (the hook's snapshot).
let openQuestions: Record<string, FamilyQuestion[]> = {};
// Each patient's History, built once per change so the hook returns the same list until something changes.
let histories: Record<string, FamilyUpdateHistoryEntry[]> = {};
const noHistory: FamilyUpdateHistoryEntry[] = [];
let phoneOpen = false;
// Prototype › Family update › Texts fail to send: every send fails as if the number couldn't take texts (FAM-041).
let textsFail = false;
// Contacts added in Intercept (the Overview's and the Chart's "+"), by patient, for as long as the app is open.
let addedContacts: Record<string, FamilyContact[]> = {};
const noContacts: FamilyContact[] = [];
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const listeners = new Set<() => void>();
let nextId = 1;

const emit = () => {
	histories = {};
	openQuestions = {};
	listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

function set(patientId: string, state: FamilyUpdateState) {
	updates = { ...updates, [patientId]: state };
	emit();
}

function clearTimer(patientId: string) {
	const timer = timers.get(patientId);
	if (timer) clearTimeout(timer);
	timers.delete(patientId);
}

/**
 * Ask the page showing `patientId` to open its Family update panel (Create › Update family, a card's "…" › Update
 * family; FAM-020). The ask waits until that page's panel takes it, so a card can open the patient's page and ask in
 * one go.
 */
function askForFamilyUpdate(patientId: string) {
	asked = { patientId, count: (asked?.count ?? 0) + 1, handled: false };
	emit();
}

/** The panel takes an ask once: `true` the first time for the latest ask, never again (a remount, Strict Mode). */
function takeFamilyUpdateAsk(count: number) {
	if (!asked || asked.count !== count || asked.handled) return false;
	asked.handled = true;
	return true;
}

/** The latest ask, for the page's panel. */
function useFamilyUpdateAsk() {
	return React.useSyncExternalStore(
		subscribe,
		() => asked,
		() => null,
	);
}

/** The patient's update as it stands, or `undefined` before the first Update family. */
function useFamilyUpdate(patientId: string) {
	return React.useSyncExternalStore(
		subscribe,
		() => updates[patientId],
		() => undefined,
	);
}

/**
 * Starts the patient's update, unless one is already being drafted or written: Intercept Live drafts it (Drafting), then
 * the draft shows. After one was sent or not sent, Update family or the panel's New update starts the next (the earlier
 * ones stay in the panel's History, FAM-070). `draft` is the text Intercept Live writes; without one, drafting fails and the field
 * starts empty (Couldn't draft).
 */
function startFamilyUpdate(patientId: string, draft: string | undefined) {
	const current = updates[patientId];
	if (current && (current.status === "drafting" || current.status === "draft")) return;
	set(patientId, { status: "drafting" });
	clearTimer(patientId);
	timers.set(
		patientId,
		setTimeout(() => {
			timers.delete(patientId);
			set(patientId, { status: "draft", text: draft ?? "", drafted: draft ?? "" });
		}, DRAFT_MS),
	);
}

/** Stop while drafting: nothing is drafted, and the clinician writes it (Couldn't draft). */
function stopDraftingFamilyUpdate(patientId: string) {
	if (updates[patientId]?.status !== "drafting") return;
	clearTimer(patientId);
	set(patientId, { status: "draft", text: "", drafted: "" });
}

/** The clinician's edit to the draft. */
function editFamilyUpdate(patientId: string, text: string) {
	const current = updates[patientId];
	if (current?.status !== "draft" || current.sending) return;
	set(patientId, { ...current, text });
}

/**
 * **Send update** (FAM-040, FAM-041): sends the draft as it reads now to `to`, the record's contact and any added in
 * Intercept the clinician kept (FAM-011), after the text message goes out. The family's phone gets it.
 */
function sendFamilyUpdate(
	patientId: string,
	{
		patientName,
		to,
		sentBy,
		draft,
	}: {
		patientName: string;
		to: FamilyContact[];
		/** The clinician sending it (FAM-070). */
		sentBy: string;
		draft: Omit<FamilyUpdateDraft, "text" | "sources">;
	},
) {
	const current = updates[patientId];
	if (current?.status !== "draft" || current.sending || !current.text.trim() || !to.length) return;
	set(patientId, { ...current, sending: true, failed: false });
	clearTimer(patientId);
	timers.set(
		patientId,
		setTimeout(() => {
			timers.delete(patientId);
			// The text message didn't go out (Couldn't send): nothing reached the family, the draft stays for Try again.
			if (textsFail) {
				set(patientId, { ...current, sending: false, failed: true });
				return;
			}
			const at = Date.now();
			const text = current.text.trim();
			const id = `family-update-${nextId++}`;
			const edited = text !== current.drafted.trim();
			set(patientId, { status: "sent", text, edited, at, to });
			sent = [...sent, { id, patientId, patientName, to, sentBy, ...draft, text, edited, at }];
			// An update sent answers the family's open questions (FAM-021); Don't send leaves them open.
			questions = questions.map((question) =>
				question.patientId === patientId && !question.answered ? { ...question, answered: { at, updateId: id, by: sentBy } } : question,
			);
			emit();
		}, SEND_MS),
	);
}

/**
 * **Don't send** with its reason (FAM-040): nothing goes out, and the draft is kept as Not sent, in the patient's
 * History with who decided (`by`).
 */
function declineFamilyUpdate(
	patientId: string,
	{ reason, note, by }: { reason: FamilyUpdateDeclineReason; note?: string; by: string },
) {
	const current = updates[patientId];
	if (current?.status !== "draft" || current.sending) return;
	const at = Date.now();
	const kept = note?.trim() || undefined;
	declined = [...declined, { id: `family-update-${nextId++}`, patientId, text: current.text, reason, note: kept, by, at }];
	set(patientId, { status: "not-sent", text: current.text, reason, note: kept, at });
}

/**
 * The family's **Ask a question** (FAM-021, FAM-060): the question reaches the patient's panel, above the update, and
 * the Inbox as a Family question, until an update is sent.
 */
function askFamilyQuestion(question: Omit<FamilyQuestion, "id" | "at" | "answered"> & { at?: number }) {
	const text = question.text.trim();
	if (!text) return;
	questions = [...questions, { ...question, text, id: `family-question-${nextId++}`, at: question.at ?? Date.now() }];
	emit();
}

/** Questions the family sent before the app opened (the sample's), added once; asking again by id is ignored. */
function seedFamilyQuestions(seed: readonly FamilyQuestion[]) {
	const fresh = seed.filter((question) => !questions.some((item) => item.id === question.id));
	if (!fresh.length) return;
	questions = [...questions, ...fresh];
	emit();
}

/** Every family question, oldest first, for the Inbox. */
function useFamilyQuestions() {
	return React.useSyncExternalStore(
		subscribe,
		() => questions,
		() => noQuestions,
	);
}

/** The patient's questions not answered yet, oldest first, for the panel. */
function useOpenFamilyQuestions(patientId: string) {
	return React.useSyncExternalStore(
		subscribe,
		() =>
			(openQuestions[patientId] ??= questions.filter((question) => question.patientId === patientId && !question.answered)),
		() => noQuestions,
	);
}

/** Every sent update, oldest first, for the family's phone. */
function useSentFamilyUpdates() {
	return React.useSyncExternalStore(
		subscribe,
		() => sent,
		() => sent,
	);
}

/** Every update not sent, oldest first, for everyone's Live feed (FAM-004). */
function useDeclinedFamilyUpdates() {
	return React.useSyncExternalStore(
		subscribe,
		() => declined,
		() => declined,
	);
}

/**
 * The patient's family update History (FAM-070): every update sent, with whom it went to and whether it was opened, and
 * every one not sent, with why; newest first. The panel shows it under the update in hand.
 */
function useFamilyUpdateHistory(patientId: string) {
	return React.useSyncExternalStore(
		subscribe,
		() =>
			(histories[patientId] ??= [
				...sent.filter((item) => item.patientId === patientId).map((item) => ({ kind: "sent" as const, ...item })),
				...declined.filter((item) => item.patientId === patientId).map((item) => ({ kind: "not-sent" as const, ...item })),
				...questions.filter((item) => item.patientId === patientId).map((item) => ({ kind: "question" as const, ...item })),
			].sort((first, second) => second.at - first.at)),
		() => noHistory,
	);
}

/** The family opened the update from their text message (FAM-041): the panel reads "opened" with the time. */
function markFamilyUpdateOpened(id: string) {
	const update = sent.find((item) => item.id === id);
	if (!update || update.openedAt) return;
	const openedAt = Date.now();
	sent = sent.map((item) => (item.id === id ? { ...item, openedAt } : item));
	const state = updates[update.patientId];
	if (state?.status === "sent" && state.at === update.at) updates = { ...updates, [update.patientId]: { ...state, openedAt } };
	emit();
}

/** Whether the prototype shows the family's phone (Prototype › Family's phone, FAM-OD-10). */
function useFamilyPhoneOpen() {
	return React.useSyncExternalStore(
		subscribe,
		() => phoneOpen,
		() => false,
	);
}

function setFamilyPhoneOpen(open: boolean) {
	phoneOpen = open;
	emit();
}

/** Whether family texts fail to send (Prototype › Family update › Texts fail to send, FAM-041). */
function useFamilyTextsFail() {
	return React.useSyncExternalStore(
		subscribe,
		() => textsFail,
		() => false,
	);
}

function setFamilyTextsFail(fail: boolean) {
	textsFail = fail;
	emit();
}

/**
 * Adds a family contact in Intercept, from the Family contact card's "+" (PRD Family update FAM-011): shown beside the
 * record's, marked Added in Intercept, for this session only, and never written to the record. Family updates go to
 * them too (the panel's To).
 */
function addFamilyContact(patientId: string, contact: FamilyContact) {
	addedContacts = { ...addedContacts, [patientId]: [...(addedContacts[patientId] ?? []), contact] };
	emit();
}

/** The contacts added in Intercept for the patient, oldest first. */
function useAddedFamilyContacts(patientId: string) {
	return React.useSyncExternalStore(
		subscribe,
		() => addedContacts[patientId] ?? noContacts,
		() => noContacts,
	);
}

/** Forgets every update, ask, message and the phone, for stories and tests that each start from nothing. */
function resetFamilyUpdates() {
	timers.forEach((timer) => clearTimeout(timer));
	timers.clear();
	asked = null;
	updates = {};
	sent = [];
	declined = [];
	questions = [];
	phoneOpen = false;
	textsFail = false;
	addedContacts = {};
	emit();
}

export {
	addFamilyContact,
	askFamilyQuestion,
	askForFamilyUpdate,
	declineFamilyUpdate,
	editFamilyUpdate,
	familyUpdateDeclineReasons,
	markFamilyUpdateOpened,
	resetFamilyUpdates,
	seedFamilyQuestions,
	sendFamilyUpdate,
	takeFamilyUpdateAsk,
	setFamilyPhoneOpen,
	setFamilyTextsFail,
	startFamilyUpdate,
	stopDraftingFamilyUpdate,
	useAddedFamilyContacts,
	useDeclinedFamilyUpdates,
	useFamilyPhoneOpen,
	useFamilyTextsFail,
	useFamilyUpdate,
	useFamilyUpdateAsk,
	useFamilyQuestions,
	useFamilyUpdateHistory,
	useOpenFamilyQuestions,
	useSentFamilyUpdates,
	type DeclinedFamilyUpdate,
	type FamilyQuestion,
	type FamilyUpdateHistoryEntry,
	type FamilyUpdateDeclineReason,
	type FamilyUpdateDraft,
	type FamilyUpdateSource,
	type FamilyUpdateState,
	type SentFamilyUpdate,
};
