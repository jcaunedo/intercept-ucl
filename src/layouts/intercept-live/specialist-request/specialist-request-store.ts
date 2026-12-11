import * as React from "react";

import type { AvatarFallbackProps } from "@/components/data-display/avatar";

import type { SpecialistConsult } from "../alert-panel/specialist-consult";
import type { RespondToSpecialistRequest, SentSpecialistRequest, SpecialistRequestProgress } from "./specialist-request";

// A patient's specialist consults sent from their page, and the asks that open the page's Specialist consult panel
// (PRD Specialty Care Access §3, SCA-060). The app header's + › Request specialist is built outside the page
// (`patientDetailsView`), and the Overview's Specialist consult card opens a consult, so both ask here and the page's
// panel, subscribed, opens: each ask is counted, so asking again for an open panel is no change and asking after it
// closed opens it again. The requests live here, not in the panel, so a consult outlives the panel and the page: the
// Overview's card and the panel read the same one, and the specialists' answers keep coming while the clinician is on
// another patient. Mock: the consult service holds them in the app.

/** One request sent from a patient's page, and how it's going. */
type PageSpecialistRequest = {
	id: string;
	request: SentSpecialistRequest;
	progress: SpecialistRequestProgress;
};

/** What the page's panel is asked to show: the request form, or one consult (`consultId`). */
type SpecialistConsultAsk = { patientId: string; count: number; consultId?: string };

let asked: SpecialistConsultAsk | null = null;
let requests: Record<string, PageSpecialistRequest[]> = {};
const stops = new Map<string, () => void>();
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
	emit();
}

/**
 * Sends a request for `patientId` and plays the specialists' answers through `respond` (the consult service). With
 * `replaceId` (Try again after nobody accepted), the new request takes that one's place. Returns its id.
 */
function sendSpecialistRequest(
	patientId: string,
	request: SentSpecialistRequest,
	respond?: RespondToSpecialistRequest,
	replaceId?: string,
) {
	if (replaceId) removeSpecialistRequest(patientId, replaceId);
	const id = `page-consult-${nextId++}`;
	requests = { ...requests, [patientId]: [...(requests[patientId] ?? none), { id, request, progress: { offers: {} } }] };
	emit();
	const stop = respond?.(request, (update) => change(patientId, id, (item) => ({ ...item, progress: update(item.progress) })));
	if (stop) stops.set(id, stop);
	return id;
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

function joined(patientId: string) {
	const session = sessions[patientId];
	if (!session || session.status === "joined") return;
	setSession(patientId, { ...session, status: "joined" });
	logStep(session.consultId, `${session.specialist.name} joined`);
	emit();
}

/**
 * The clinician starts the session (Start video consult on the card), or brings it back into view when it's already
 * on. The specialist joins a few seconds later.
 */
function startSpecialistSession(patientId: string, consultId: string, specialist: SessionSpecialist) {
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
 * The specialist starts the session: their call rings on the patient's page. Once per consult, and not while a session
 * is on or after one already happened (the clinician started it first).
 */
function specialistCalls(patientId: string, consultId: string, specialist: SessionSpecialist) {
	if (sessions[patientId] || rang.has(consultId) || sessionSteps[consultId]?.length) return;
	rang.add(consultId);
	setSession(patientId, { patientId, consultId, specialist, status: "incoming", startedBy: "specialist", at: Date.now(), count: 0 });
	emit();
}

/** The clinician answers the specialist's call: the session opens with the specialist already in it. */
function answerSpecialistSession(patientId: string) {
	const session = sessions[patientId];
	if (session?.status !== "incoming") return;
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
	requests = {};
	asked = null;
	sessions = {};
	sessionSteps = {};
	rang.clear();
	emit();
}

export {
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
