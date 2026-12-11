import * as React from "react";

import type { AvatarFallbackProps } from "@/components/data-display/avatar";

import type {
	ConsultRecommendation,
	ConsultRecommendationItem,
	ConsultSuggestionDecision,
	SpecialistConsult,
	SpecialistConsultUrgency,
} from "../alert-panel/specialist-consult";
import type {
	RespondToSpecialistRequest,
	SentSpecialistRequest,
	SpecialistRequestPatient,
	SpecialistRequestProgress,
} from "./specialist-request";

// A patient's specialist consults sent from their page, and the asks that open the page's Specialist consult panel
// (PRD Specialty Care Access §3, SCA-060). The app header's + › Request specialist is built outside the page
// (`patientDetailsView`), and the Overview's Specialist consult card opens a consult, so both ask here and the page's
// panel, subscribed, opens: each ask is counted, so asking again for an open panel is no change and asking after it
// closed opens it again. The requests live here, not in the panel, so a consult outlives the panel and the page: the
// Overview's card and the panel read the same one, and the specialists' answers keep coming while the clinician is on
// another patient. Both sides of a consult read and write the same one (SCA-062: one status everywhere): the
// requesting clinician's page, Orders, Notes and Inbox, and the specialist's Consults, which answer the offer, deliver
// recommendations and offer to reassess. A consult can also come from an order in the hospital's EHR (SCA-015): created
// on its own, its changes and cancellation following the order, the cart check first outside the ICU. Mock: the consult
// service holds them in the app.

/** One request sent from a patient's page, and how it's going. */
type PageSpecialistRequest = {
	id: string;
	request: SentSpecialistRequest;
	progress: SpecialistRequestProgress;
	/** The patient as the request was sent: the specialist's offer and packet read it (SCA-030, SCA-031). */
	patient?: SpecialistRequestPatient;
	/** Who sent it, by name, for the specialist: "Joanna Smith, MD". The requesting clinician reads "you". */
	requester?: string;
	/** Delivered by the specialist, oldest first, with the requesting clinician's decisions (SCA-050 to SCA-055). */
	recommendations: ConsultRecommendation[];
	/** The requesting clinician closed it (SCA-054), in ms. */
	closed?: { at: number };
	/** Ordered in the hospital's EHR (SCA-015): created on its own, the clinician of record its requester. */
	ehrOrder?: EhrConsultOrder;
	/**
	 * Outside the ICU, the nurses' station's check that the camera cart and the patient are ready, asked once a specialist
	 * accepts (SCA-015, SCA-041), in ms. The video consult waits for `ready`.
	 */
	cartCheck?: { asked: number; ready?: number };
};

/**
 * A consult order placed in the hospital's EHR to a specialty, as the EHR integration sends it (SCA-015, SC-11):
 * "Inpatient Consult to Neurology", its priority as the urgency, its reason as the question, and who ordered it.
 */
type EhrConsultOrder = {
	/** The order's number in the EHR: "CONS-48213". */
	number: string;
	/** "Meditech". */
	system: string;
	/** "Inpatient Consult to Neurology". */
	name: string;
	specialty: string;
	urgency: SpecialistConsultUrgency;
	/** The order's reason: the consult's question. */
	reason: string;
	/** The clinician of record, as shown: "Ellen Park, MD". */
	orderedBy: string;
	/** "ED physician". */
	role?: string;
	/** When it was placed, in ms. */
	placedAt: number;
	/** Outside the ICU: the cart check comes before the video consult. */
	cartCheck: boolean;
	/** The prototype's stand-in for the integration's next message: the reason the order is changed to. */
	revisedReason?: string;
};

/**
 * The EHR integration's order for a patient, without what the platform sets (when it arrived, the cart check): the
 * prototype's stand-in, placed by `attending`, the patient's attending of record from their care team.
 */
type EhrConsultOrderSource = (
	patient: SpecialistRequestPatient,
	attending?: { name: string; role?: string },
) => Omit<EhrConsultOrder, "placedAt" | "cartCheck"> | undefined;

/** What a specialist writes, or the AI Notetaker drafts from the session for them to edit (SCA-043, SCA-050). */
type RecommendationDraft = {
	impression: string;
	/** Orders and monitoring steps the requesting clinician decides, and follow-ups, which need no decision. */
	items: { kind: Exclude<ConsultRecommendationItem["kind"], "disposition">; text: string }[];
	/** "Keep at Chadron Memorial", "Transfer for thrombectomy". */
	disposition?: string;
};

/** The AI Notetaker's draft of a consult's next recommendation (the prototype's stand-in for the session's notes). */
type DraftRecommendation = (consult: {
	specialty: string;
	patient?: SpecialistRequestPatient;
	/** 1 for the first assessment, 2 after a reassessment… */
	number: number;
}) => RecommendationDraft | undefined;

/** What the page passes with a request: the consult service's answers, the patient, who sent it and the drafts. */
type SendSpecialistRequestOptions = {
	respond?: RespondToSpecialistRequest;
	patient?: SpecialistRequestPatient;
	requester?: string;
	draftRecommendation?: DraftRecommendation;
	/** Try again after nobody accepted: the new request takes this one's place. */
	replaceId?: string;
	/** It came from an order in the hospital's EHR (SCA-015), not from Send request. */
	ehrOrder?: EhrConsultOrder;
};

/**
 * What the page's panel is asked to show: the request form, one consult (`consultId`), or an EHR consult order to
 * receive (`ehrOrder`: the prototype's Prototype › EHR consult order, which the page turns into the order and shows).
 */
type SpecialistConsultAsk = { patientId: string; count: number; consultId?: string; ehrOrder?: boolean };

let asked: SpecialistConsultAsk | null = null;
let requests: Record<string, PageSpecialistRequest[]> = {};
const stops = new Map<string, () => void>();
const drafters = new Map<string, DraftRecommendation>();
// The prototype's switch (Prototype › Specialists answer on their own): on, the consult service plays the specialists'
// answers and delivers a recommendation after each video consult; off, offers wait for the specialist's own Consults.
let answerOnTheirOwn = true;
const listeners = new Set<() => void>();
const none: PageSpecialistRequest[] = [];
let nextId = 1;

const emit = () => listeners.forEach((listener) => listener());

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

/** Ask the page showing `patientId` to open its Request specialist form. */
function askForSpecialistRequest(patientId: string) {
	asked = { patientId, count: (asked?.count ?? 0) + 1 };
	emit();
}

/** Ask the page showing `patientId` to open one of its consults in the Specialist consult panel. */
function openSpecialistConsult(patientId: string, consultId: string) {
	asked = { patientId, count: (asked?.count ?? 0) + 1, consultId };
	emit();
}

/** The prototype: an EHR consult order for `patientId` comes in, from their page's sample order. */
function askForEhrConsultOrder(patientId: string) {
	asked = { patientId, count: (asked?.count ?? 0) + 1, ehrOrder: true };
	emit();
}

/** The latest ask, for the page's panel. */
function useSpecialistRequestAsk() {
	return React.useSyncExternalStore(
		subscribe,
		() => asked,
		() => null,
	);
}

function change(patientId: string, id: string, update: (item: PageSpecialistRequest) => PageSpecialistRequest) {
	const list = requests[patientId] ?? none;
	if (!list.some((item) => item.id === id)) return;
	requests = { ...requests, [patientId]: list.map((item) => (item.id === id ? update(item) : item)) };
	startCartCheck(patientId, id);
	emit();
}

// The nurses' station confirms in a few seconds (the prototype's stand-in for the hospital's answer).
const CART_CHECK_MS = 4000;
const cartTimers = new Map<string, ReturnType<typeof setTimeout>>();

/**
 * Once a specialist accepts an EHR-ordered consult outside the ICU, the platform asks the nurses' station to confirm the
 * camera cart and the patient are ready (SCA-015); the video consult waits for it (SCA-041).
 */
function startCartCheck(patientId: string, id: string) {
	const item = requests[patientId]?.find((entry) => entry.id === id);
	if (!item?.ehrOrder?.cartCheck || item.cartCheck || item.progress.cancelled) return;
	if (!item.request.recipients.some((other) => item.progress.offers[other]?.status === "accepted")) return;
	const asked = Date.now();
	requests = {
		...requests,
		[patientId]: requests[patientId].map((entry) => (entry.id === id ? { ...entry, cartCheck: { asked } } : entry)),
	};
	cartTimers.set(
		id,
		setTimeout(() => {
			cartTimers.delete(id);
			change(patientId, id, (entry) => (entry.cartCheck ? { ...entry, cartCheck: { ...entry.cartCheck, ready: Date.now() } } : entry));
		}, CART_CHECK_MS),
	);
}

/** Whether the consult's video consult is still waiting for the cart check. */
function waitingForCart(consultId: string) {
	const item = Object.values(requests)
		.flat()
		.find((entry) => entry.id === consultId);
	return Boolean(item?.cartCheck && !item.cartCheck.ready);
}

/**
 * Sends a request for `patientId` and, while the specialists answer on their own, plays their answers through
 * `respond` (the consult service). With `replaceId` (Try again after nobody accepted), the new request takes that one's
 * place. Returns its id.
 */
function sendSpecialistRequest(
	patientId: string,
	request: SentSpecialistRequest,
	{ respond, patient, requester, draftRecommendation, replaceId, ehrOrder }: SendSpecialistRequestOptions = {},
) {
	if (replaceId) removeSpecialistRequest(patientId, replaceId);
	const id = `page-consult-${nextId++}`;
	// An EHR order nobody eligible can take: No specialist available at once, and the escalation is the platform's.
	const progress: SpecialistRequestProgress = { offers: {}, noneAvailable: request.recipients.length === 0 || undefined };
	requests = {
		...requests,
		[patientId]: [...(requests[patientId] ?? none), { id, request, progress, patient, requester, recommendations: [], ehrOrder }],
	};
	if (draftRecommendation) drafters.set(id, draftRecommendation);
	emit();
	const stop = answerOnTheirOwn && request.recipients.length
		? respond?.(request, (update) => change(patientId, id, (item) => ({ ...item, progress: update(item.progress) })))
		: undefined;
	if (stop) stops.set(id, stop);
	return id;
}

/* -------------------------------------------------------------------------- */
/* From the hospital's EHR (SCA-015, SCA-063)                                 */
/* -------------------------------------------------------------------------- */

/**
 * A consult order placed in the hospital's EHR reaches Intercept Live: the consult is created on its own, already
 * Requested, sent to `recipients` (the platform's routing: every eligible specialist available now for Emergent, the
 * top-ranked one otherwise), with the clinician of record as its requester and the order's reason as its question.
 * Returns its id.
 */
function receiveEhrConsultOrder(
	patientId: string,
	order: EhrConsultOrder,
	{ recipients, packet, ...options }: { recipients: string[]; packet: SentSpecialistRequest["packet"] } & Omit<
		SendSpecialistRequestOptions,
		"requester" | "replaceId" | "ehrOrder"
	>,
) {
	return sendSpecialistRequest(
		patientId,
		{ specialty: order.specialty, urgency: order.urgency, question: order.reason, packet, recipients, sentAt: order.placedAt },
		{ ...options, requester: order.orderedBy, ehrOrder: order },
	);
}

/** The order was changed in the EHR (SCA-015): the consult's question follows, and the step says so. */
function changeEhrConsultOrder(patientId: string, id: string) {
	const item = requests[patientId]?.find((entry) => entry.id === id);
	const order = item?.ehrOrder;
	if (!order?.revisedReason) return;
	const reason = order.revisedReason;
	change(patientId, id, (entry) => ({
		...entry,
		request: { ...entry.request, question: reason },
		ehrOrder: { ...order, reason, revisedReason: undefined },
	}));
	logStep(id, `Order changed in ${order.system}`, `By ${order.orderedBy}: the question is updated`);
	emit();
}

/**
 * The order was cancelled in the EHR (SCA-063, SCA-AC-12): the consult is Cancelled, and the specialist is told. Before a
 * recommendation only; a video consult under way ends.
 */
function cancelEhrConsultOrder(patientId: string, id: string) {
	const order = requests[patientId]?.find((entry) => entry.id === id)?.ehrOrder;
	if (!order) return;
	clearTimeout(cartTimers.get(id));
	cartTimers.delete(id);
	// The EHR doesn't wait on the platform: a video consult on for it ends with the order.
	if (sessions[patientId]?.consultId === id) endSpecialistSession(patientId);
	cancelSpecialistRequest(patientId, id, `Order cancelled in ${order.system} by ${order.orderedBy}`);
}

/** Every patient's requests, by patient id: the specialist's Consults reads them all (`useSpecialistRequests` is one patient's). */
function useAllSpecialistRequests() {
	return React.useSyncExternalStore(
		subscribe,
		() => requests,
		() => noRequests,
	);
}
const noRequests: Record<string, PageSpecialistRequest[]> = {};

// The prototype is showing the specialist's side (Prototype › View as specialist): the clinician's ringing call waits
// until it's back, so a call the specialist starts never rings over the specialist's own screen.
let specialistViewOn = false;

/** The shell says whether the specialist's side is on screen. */
function setSpecialistViewOn(on: boolean) {
	if (specialistViewOn === on) return;
	specialistViewOn = on;
	emit();
}

/** Whether the specialist's side is on screen, as a hook. */
function useSpecialistViewOn() {
	return React.useSyncExternalStore(
		subscribe,
		() => specialistViewOn,
		() => false,
	);
}

/** Whether the specialists answer on their own (the prototype's switch), as a hook. */
function useSpecialistsAnswerOnTheirOwn() {
	return React.useSyncExternalStore(
		subscribe,
		() => answerOnTheirOwn,
		() => true,
	);
}

/** Prototype › Specialists answer on their own. Off, offers already out stop answering too: the specialist answers them. */
function setSpecialistsAnswerOnTheirOwn(on: boolean) {
	answerOnTheirOwn = on;
	if (!on) {
		stops.forEach((stop) => stop());
		stops.clear();
		deliveryTimers.forEach((timer) => clearTimeout(timer));
		deliveryTimers.clear();
	}
	emit();
}

/* -------------------------------------------------------------------------- */
/* The specialist's side (SCA-030 to SCA-033)                                 */
/* -------------------------------------------------------------------------- */

/**
 * The specialist answers their offer (SCA-031) from their Consults. Accept: the consult is theirs, and the other
 * specialists' offers are withdrawn ("Taken by another specialist"). Decline, with a reason: once everyone it went to has
 * declined, nobody is available (SCA-026). Either way the consult service's own answers stop.
 */
function answerSpecialistOffer(
	patientId: string,
	id: string,
	specialistId: string,
	answer: { accept: true } | { accept: false; reason: string },
) {
	stops.get(id)?.();
	stops.delete(id);
	const at = Date.now();
	change(patientId, id, (item) => {
		const { offers } = item.progress;
		if (answer.accept) {
			return {
				...item,
				progress: {
					...item.progress,
					offers: {
						...Object.fromEntries(
							item.request.recipients.map((other) => [
								other,
								offers[other]?.status === "declined" ? offers[other] : { status: "withdrawn" as const, at },
							]),
						),
						[specialistId]: { status: "accepted", at },
					},
				},
			};
		}
		const next = { ...offers, [specialistId]: { status: "declined" as const, at, reason: answer.reason } };
		const everyone = item.request.recipients.every((other) => next[other]?.status === "declined");
		return { ...item, progress: { ...item.progress, offers: next, noneAvailable: everyone || item.progress.noneAvailable } };
	});
}

/** The specialist delivers a recommendation (SCA-051): numbered, timed, signed by them, at once on the patient's side. */
function deliverSpecialistRecommendation(patientId: string, id: string, draft: RecommendationDraft, by: string) {
	clearTimeout(deliveryTimers.get(id));
	deliveryTimers.delete(id);
	const item = requests[patientId]?.find((entry) => entry.id === id);
	if (!item || item.closed || item.progress.cancelled) return;
	const number = item.recommendations.length + 1;
	const at = new Date().toISOString();
	const recommendation: ConsultRecommendation = {
		id: `${id}-recommendation-${number}`,
		number,
		at,
		context: number > 1 ? "after the reassessment" : undefined,
		impression: draft.impression,
		items: draft.items.map((line, index) => ({ id: `${id}-${number}-${index}`, kind: line.kind, text: line.text })),
		disposition: draft.disposition,
		signedBy: by,
	};
	change(patientId, id, (entry) => ({ ...entry, recommendations: [...entry.recommendations, recommendation] }));
	logStep(id, `Recommendation ${number} delivered`, `By ${by}`);
	deliveries = [...deliveries, { patientId, consultId: id, recommendationId: recommendation.id, number, by }];
	emit();
}

/** The specialist offers to reassess a delivered consult (§5): the requesting clinician sees it among the steps. */
function offerSpecialistReassessment(id: string, by: string) {
	logStep(id, `${by} offered to reassess`);
	emit();
}

/** The draft the AI Notetaker has for a consult's next recommendation, for the specialist to edit (SCA-043). */
function draftSpecialistRecommendation(patientId: string, id: string) {
	const item = requests[patientId]?.find((entry) => entry.id === id);
	if (!item) return undefined;
	return drafters.get(id)?.({ specialty: item.request.specialty, patient: item.patient, number: item.recommendations.length + 1 });
}

/* -------------------------------------------------------------------------- */
/* The requesting clinician's decisions (SCA-052, SCA-054)                    */
/* -------------------------------------------------------------------------- */

/** Accept, modify or decline one of a recommendation's suggestions (from Orders, SCA-052). */
function decideSpecialistSuggestion(
	patientId: string,
	id: string,
	itemId: string,
	decision: { status: "accepted" | "modified" | "declined"; note?: string },
) {
	let decided: ConsultRecommendationItem | undefined;
	const at = new Date().toISOString();
	change(patientId, id, (entry) => ({
		...entry,
		recommendations: entry.recommendations.map((recommendation) => ({
			...recommendation,
			items: recommendation.items.map((line) => {
				if (line.id !== itemId) return line;
				decided = line;
				const next: ConsultSuggestionDecision = { status: decision.status, by: "you", at, note: decision.note };
				return { ...line, decision: next };
			}),
		})),
	}));
	if (decided) {
		const words = { accepted: "Accepted", modified: "Accepted with changes", declined: "Declined" }[decision.status];
		logStep(id, `${words}: ${decided.text}`, decision.note);
		emit();
	}
}

/**
 * Closes the consult (SCA-054): only once every suggestion is decided. Returns the suggestions still waiting, which
 * keep it open (SCA-AC-18); none, and it's Closed.
 */
function closeSpecialistConsult(patientId: string, id: string) {
	const item = requests[patientId]?.find((entry) => entry.id === id);
	if (!item) return [];
	const waiting = item.recommendations.flatMap((recommendation) =>
		recommendation.items.filter((line) => line.kind !== "follow-up" && !line.decision),
	);
	if (waiting.length) return waiting;
	change(patientId, id, (entry) => ({ ...entry, closed: { at: Date.now() } }));
	logStep(id, "Closed by you");
	emit();
	return [];
}

/* -------------------------------------------------------------------------- */
/* Deliveries, for the toast and the Inbox (SCA-051)                          */
/* -------------------------------------------------------------------------- */

/** One recommendation delivered, in the order they came. */
type SpecialistDelivery = { patientId: string; consultId: string; recommendationId: string; number: number; by: string };

let deliveries: SpecialistDelivery[] = [];
const noDeliveries: SpecialistDelivery[] = [];

/** Every recommendation delivered, oldest first: the shell toasts the new ones. */
function useSpecialistDeliveries() {
	return React.useSyncExternalStore(
		subscribe,
		() => deliveries,
		() => noDeliveries,
	);
}

// While the specialists answer on their own, the specialist delivers a recommendation a few seconds after a video
// consult ends, when none came during it: the AI Notetaker's draft, as the specialist would sign it (the prototype's
// stand-in for the specialist writing it).
const SIMULATED_DELIVERY_MS = 5000;
const deliveryTimers = new Map<string, ReturnType<typeof setTimeout>>();
const recommendationsAtJoin = new Map<string, number>();

function simulateDelivery(patientId: string, id: string) {
	const item = requests[patientId]?.find((entry) => entry.id === id);
	if (!answerOnTheirOwn || !item || item.closed || item.progress.cancelled || !drafters.has(id)) return;
	if (item.recommendations.length > (recommendationsAtJoin.get(id) ?? 0)) return;
	clearTimeout(deliveryTimers.get(id));
	deliveryTimers.set(
		id,
		setTimeout(() => {
			deliveryTimers.delete(id);
			const current = requests[patientId]?.find((entry) => entry.id === id);
			const acceptedId = current?.request.recipients.find((other) => current.progress.offers[other]?.status === "accepted");
			const draft = draftSpecialistRecommendation(patientId, id);
			if (!current || !draft || !acceptedId) return;
			deliverSpecialistRecommendation(patientId, id, draft, sessionNames.get(id) ?? "the specialist");
		}, SIMULATED_DELIVERY_MS),
	);
}

/** The clinician cancelled before anyone accepted (SCA-063): the answers stop and the request keeps the reason. */
function cancelSpecialistRequest(patientId: string, id: string, reason: string) {
	stops.get(id)?.();
	stops.delete(id);
	change(patientId, id, (item) => ({ ...item, progress: { ...item.progress, cancelled: { reason, at: Date.now() } } }));
}

/** Drops a request that never became a consult (cancelled, or nobody available) once the clinician is done with it. */
function removeSpecialistRequest(patientId: string, id: string) {
	stops.get(id)?.();
	stops.delete(id);
	const list = requests[patientId];
	if (!list) return;
	requests = { ...requests, [patientId]: list.filter((item) => item.id !== id) };
	emit();
}

/** The requests sent from `patientId`'s page, oldest first. */
function useSpecialistRequests(patientId: string) {
	return React.useSyncExternalStore(
		subscribe,
		() => requests[patientId] ?? none,
		() => none,
	);
}

/* -------------------------------------------------------------------------- */
/* The video consult with the specialist (SCA-040, SCA-041)                   */
/* -------------------------------------------------------------------------- */

// Once a specialist accepts, either side starts the session (SCA-041): the clinician from the consult card (Start video
// consult), or the specialist, whose call rings on the patient's page until answered or declined. The session is the
// patient's video consult with the specialist added: the page's Video consult panel rings the bedside if no call is on,
// and the specialist joins it, so it's one call of three (SCA-040). One session per patient at a time. Its steps
// (started, joined, ended) join the consult's own. Mock: the consult service and the video platform run it.

/** Who the session adds to the call. */
type SessionSpecialist = { name: string; specialty: string; initials: string; tone?: AvatarFallbackProps["tone"] };

/**
 * A patient's session with a specialist: `incoming` (the specialist is calling), `joining` (the clinician started it,
 * the specialist is on their way in) or `joined`. `count` goes up each time the clinician asks to see it, so the page
 * opens the Video consult panel again.
 */
type SpecialistSession = {
	patientId: string;
	consultId: string;
	specialist: SessionSpecialist;
	status: "incoming" | "joining" | "joined";
	startedBy: "you" | "specialist";
	at: number;
	count: number;
};

/** A session's steps, by consult: they're added to the consult's (SCA-060, SCA-064). */
type SessionStep = { id: string; label: string; at: number; detail?: string };

/** How long the specialist takes to join a session the clinician started (the prototype's stand-in). */
const SPECIALIST_JOIN_MS = 3000;

let sessions: Record<string, SpecialistSession> = {};
let sessionSteps: Record<string, SessionStep[]> = {};
const joinTimers = new Map<string, ReturnType<typeof setTimeout>>();
let nextStep = 1;
// Consults whose specialist already called: they call once.
const rang = new Set<string>();

function logStep(consultId: string, label: string, detail?: string) {
	sessionSteps = {
		...sessionSteps,
		[consultId]: [...(sessionSteps[consultId] ?? []), { id: `session-${nextStep++}`, label, at: Date.now(), detail }],
	};
}

function setSession(patientId: string, session: SpecialistSession | undefined) {
	const next = { ...sessions };
	if (session) next[patientId] = session;
	else delete next[patientId];
	sessions = next;
}

// The specialist's name by consult, for the simulated delivery's step ("By Thomas Garrison, MD").
const sessionNames = new Map<string, string>();

/** The specialist is in the call: what's been delivered so far, so the session's own recommendation is told apart. */
function noteJoined(patientId: string, session: SpecialistSession) {
	sessionNames.set(session.consultId, session.specialist.name);
	clearTimeout(deliveryTimers.get(session.consultId));
	deliveryTimers.delete(session.consultId);
	const item = requests[patientId]?.find((entry) => entry.id === session.consultId);
	recommendationsAtJoin.set(session.consultId, item?.recommendations.length ?? 0);
}

function joined(patientId: string) {
	const session = sessions[patientId];
	if (!session || session.status === "joined") return;
	noteJoined(patientId, session);
	setSession(patientId, { ...session, status: "joined" });
	logStep(session.consultId, `${session.specialist.name} joined`);
	emit();
}

/**
 * The clinician starts the session (Start video consult on the card), or brings it back into view when it's already
 * on. The specialist joins a few seconds later.
 */
function startSpecialistSession(patientId: string, consultId: string, specialist: SessionSpecialist) {
	if (waitingForCart(consultId)) return;
	const current = sessions[patientId];
	if (current?.consultId === consultId && current.status !== "incoming") {
		setSession(patientId, { ...current, count: current.count + 1 });
		emit();
		return;
	}
	if (current) endSpecialistSession(patientId);
	setSession(patientId, {
		patientId,
		consultId,
		specialist,
		status: "joining",
		startedBy: "you",
		at: Date.now(),
		count: (current?.count ?? 0) + 1,
	});
	logStep(consultId, "Video consult started", "By you");
	joinTimers.set(
		patientId,
		setTimeout(() => {
			joinTimers.delete(patientId);
			joined(patientId);
		}, SPECIALIST_JOIN_MS),
	);
	emit();
}

/**
 * The specialist starts the session: their call rings on the patient's page. The consult service's call comes once per
 * consult, and not while a session is on or after one already happened (the clinician started it first); `again` is
 * the specialist's own Start video consult, from their Consults, which can call any time no session is on.
 */
function specialistCalls(patientId: string, consultId: string, specialist: SessionSpecialist, again = false) {
	if (sessions[patientId] || waitingForCart(consultId)) return;
	if (!again && (rang.has(consultId) || sessionSteps[consultId]?.length)) return;
	rang.add(consultId);
	setSession(patientId, { patientId, consultId, specialist, status: "incoming", startedBy: "specialist", at: Date.now(), count: 0 });
	emit();
}

/** The clinician answers the specialist's call: the session opens with the specialist already in it. */
function answerSpecialistSession(patientId: string) {
	const session = sessions[patientId];
	if (session?.status !== "incoming") return;
	noteJoined(patientId, session);
	setSession(patientId, { ...session, status: "joined", at: Date.now(), count: session.count + 1 });
	logStep(session.consultId, "Video consult started", `By ${session.specialist.name}`);
	logStep(session.consultId, `${session.specialist.name} joined`);
	emit();
}

/** The clinician declines the specialist's call: it stops ringing, and the card can start the session later. */
function declineSpecialistSession(patientId: string) {
	const session = sessions[patientId];
	if (session?.status !== "incoming") return;
	setSession(patientId, undefined);
	logStep(session.consultId, `Declined ${session.specialist.name}'s call`);
	emit();
}

/** The call ended (End, or the panel closed): the session ends with it. */
function endSpecialistSession(patientId: string) {
	const session = sessions[patientId];
	if (!session) return;
	clearTimeout(joinTimers.get(patientId));
	joinTimers.delete(patientId);
	setSession(patientId, undefined);
	if (session.status !== "incoming") logStep(session.consultId, "Video consult ended");
	if (session.status === "joined") simulateDelivery(patientId, session.consultId);
	emit();
}

/** The patient's session with a specialist, if one is on or ringing. */
function useSpecialistSession(patientId: string) {
	return React.useSyncExternalStore(
		subscribe,
		() => sessions[patientId],
		() => undefined,
	);
}

/** Every consult's session steps, for the consults' own (`withSpecialistSession`). */
function useSpecialistSessionSteps() {
	return React.useSyncExternalStore(
		subscribe,
		() => sessionSteps,
		() => noSteps,
	);
}
const noSteps: Record<string, SessionStep[]> = {};

/**
 * A consult as its session leaves it: "In session" while the specialist is in the call (an accepted consult; a delivered
 * one being reassessed, SCA-046), and the session's steps among its own, in time order.
 */
function withSpecialistSession(
	consult: SpecialistConsult,
	session: SpecialistSession | undefined,
	steps: Record<string, SessionStep[]>,
): SpecialistConsult {
	const own = steps[consult.id];
	const inSession = session?.consultId === consult.id && session.status === "joined";
	if (!own?.length && !inSession) return consult;
	return {
		...consult,
		status: inSession && (consult.status === "accepted" || consult.status === "delivered") ? "in-session" : consult.status,
		steps: own?.length
			? [
					...consult.steps,
					...own.map((step) => ({ id: step.id, label: step.label, at: new Date(step.at).toISOString(), detail: step.detail })),
				].sort((a, b) => a.at.localeCompare(b.at))
			: consult.steps,
	};
}

/** Forgets every request, ask and session, for stories and tests that each start from nothing. */
function resetSpecialistRequests() {
	stops.forEach((stop) => stop());
	stops.clear();
	joinTimers.forEach((timer) => clearTimeout(timer));
	joinTimers.clear();
	deliveryTimers.forEach((timer) => clearTimeout(timer));
	deliveryTimers.clear();
	cartTimers.forEach((timer) => clearTimeout(timer));
	cartTimers.clear();
	drafters.clear();
	recommendationsAtJoin.clear();
	sessionNames.clear();
	answerOnTheirOwn = true;
	specialistViewOn = false;
	deliveries = [];
	requests = {};
	asked = null;
	sessions = {};
	sessionSteps = {};
	rang.clear();
	emit();
}

export {
	cancelEhrConsultOrder,
	changeEhrConsultOrder,
	receiveEhrConsultOrder,
	askForEhrConsultOrder,
	type EhrConsultOrder,
	type EhrConsultOrderSource,
	answerSpecialistOffer,
	closeSpecialistConsult,
	decideSpecialistSuggestion,
	deliverSpecialistRecommendation,
	draftSpecialistRecommendation,
	offerSpecialistReassessment,
	setSpecialistsAnswerOnTheirOwn,
	setSpecialistViewOn,
	useSpecialistViewOn,
	useAllSpecialistRequests,
	useSpecialistDeliveries,
	useSpecialistsAnswerOnTheirOwn,
	type DraftRecommendation,
	type RecommendationDraft,
	type SendSpecialistRequestOptions,
	type SpecialistDelivery,
	answerSpecialistSession,
	askForSpecialistRequest,
	cancelSpecialistRequest,
	declineSpecialistSession,
	endSpecialistSession,
	specialistCalls,
	startSpecialistSession,
	useSpecialistSession,
	useSpecialistSessionSteps,
	withSpecialistSession,
	openSpecialistConsult,
	removeSpecialistRequest,
	resetSpecialistRequests,
	sendSpecialistRequest,
	useSpecialistRequestAsk,
	useSpecialistRequests,
	type PageSpecialistRequest,
	type SessionSpecialist,
	type SpecialistConsultAsk,
	type SpecialistSession,
};
