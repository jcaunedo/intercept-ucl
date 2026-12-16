import * as React from "react";

import { clinicianRole, useCurrentUser } from "../current-user";
import type { PatientActivity } from "./activity";
import type { PatientRecord } from "./patient-details";
import type {
	ActiveOrder,
	OrderRecommendation,
	OrderRecommendationAction,
	OrderRecommendationOutcome,
	PatientOrders,
} from "./sections/orders-section";

// What clinicians decided on order recommendations, in one place (PRD Patient details — Orders PDR-061, PDR-062; PRD
// Order entry ORE-014, ORE-030), so the Orders tab, the Overview, the Inbox and the activity log read one record and
// never disagree. A decision lives here, not in the tab: it outlives the page, and a reload (PDR-AC-09), until the
// browser tab closes or Reset prototype.
//
// The route an accepted order takes: an APP's order that needs supervision waits for the supervising intensivist's
// co-signature first; then, as the intensivist's own, it goes to the hospital's physician for signature where the
// hospital allows write-back; once signed, it's an active order. Mock: the app's API holds the decisions, and the
// hospital's record sends the signature back (here, `SIGN_DELAY_MS` later).

type Taken = Extract<OrderRecommendationOutcome, { kind: "taken" }>;
type Decisions = Record<string, Record<string, OrderRecommendationOutcome>>;

// Stands in for the hospital's physician signing, as the pathway's co-signature does (`care-pathway.tsx`).
const SIGN_DELAY_MS = 4000;
const STORAGE_KEY = "intercept-live:order-decisions";
// A specialist's recommendation (`specialist-consult-record.ts`): its consult lives in memory only, and its ids start
// over on a reload, so a kept decision could land on another consult's suggestion.
const CONSULT_PREFIX = "consult:";

const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const none: Decisions = {};

function readStored(): Decisions {
	if (typeof window === "undefined") return none;
	try {
		return JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "{}") as Decisions;
	} catch {
		return none;
	}
}

let decisions: Decisions = readStored();

function commit(next: Decisions) {
	decisions = next;
	try {
		const kept = Object.fromEntries(
			Object.entries(next).map(([patientId, byId]) => [
				patientId,
				Object.fromEntries(Object.entries(byId).filter(([id]) => !id.startsWith(CONSULT_PREFIX))),
			]),
		);
		window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(kept));
	} catch {
		// No storage (private mode): the decisions last until a reload.
	}
	listeners.forEach((listener) => listener());
}

/** The hospital's physician signs an order sent to them, a few seconds later. */
function scheduleSignature(patientId: string, recommendationId: string) {
	const key = `${patientId}:${recommendationId}`;
	clearTimeout(timers.get(key));
	timers.set(
		key,
		setTimeout(() => {
			timers.delete(key);
			const outcome = decisions[patientId]?.[recommendationId];
			if (outcome?.kind !== "taken" || outcome.writeBack?.status !== "sent") return;
			const signed: Taken = { ...outcome, writeBack: { ...outcome.writeBack, status: "signed", at: new Date().toISOString() } };
			commit({ ...decisions, [patientId]: { ...decisions[patientId], [recommendationId]: signed } });
		}, SIGN_DELAY_MS),
	);
}

// A reload while an order waited for its signature: it still comes.
for (const [patientId, byId] of Object.entries(decisions))
	for (const [id, outcome] of Object.entries(byId))
		if (outcome.kind === "taken" && outcome.writeBack?.status === "sent") scheduleSignature(patientId, id);

/** Who's deciding: their name as the record has it ("you" outside the shell), and their role. */
type OrderDecider = { name: string; role: ReturnType<typeof clinicianRole> };

/** Whether an APP's Accept routes the recommendation to the supervising intensivist first (PDR-062). */
const needsCosignature = (recommendation: OrderRecommendation, orders: PatientOrders, decider: OrderDecider) =>
	Boolean(decider.role === "app" && recommendation.needsCosign && orders.supervisor && orders.supervisor !== decider.name);

/** Records a decision on a recommendation, from the Orders tab or the Inbox, and sends the order on its way. */
function decideOrder(
	patientId: string,
	orders: PatientOrders,
	recommendation: OrderRecommendation,
	action: OrderRecommendationAction,
	decider: OrderDecider,
) {
	const at = new Date().toISOString();
	const current = recommendation.outcome;
	const sent: Taken["writeBack"] = orders.writeBack ? { status: "sent", by: orders.signer, at } : undefined;
	let outcome: OrderRecommendationOutcome;
	if (action.type === "decline") {
		outcome = {
			kind: "declined",
			at,
			by: decider.name,
			rationale: action.rationale,
			// Declined at the co-signature: who had accepted it stays on record.
			accepted: current?.kind === "taken" ? { by: current.by, at: current.at } : undefined,
		};
	} else if (action.type === "cosign") {
		if (current?.kind !== "taken" || !current.cosign || current.cosign.at) return;
		outcome = { ...current, cosign: { ...current.cosign, at }, writeBack: sent };
	} else {
		const cosign = needsCosignature(recommendation, orders, decider);
		outcome = {
			kind: "taken",
			at,
			by: decider.name,
			modified: action.type === "modify" ? action.order : undefined,
			cosign: cosign ? { by: orders.supervisor! } : undefined,
			writeBack: cosign ? undefined : sent,
		};
	}
	commit({ ...decisions, [patientId]: { ...decisions[patientId], [recommendation.id]: outcome } });
	if (outcome.kind === "taken" && outcome.writeBack) scheduleSignature(patientId, recommendation.id);
}

/** Forgets every decision: Reset prototype, and before each story when they run as tests (they share one page). */
function resetOrderDecisions({ onlyInTests = false } = {}) {
	if (onlyInTests && import.meta.env.MODE !== "test") return;
	timers.forEach((timer) => clearTimeout(timer));
	timers.clear();
	commit(none);
}

/* -------------------------------------------------------------------------- */
/* The record with its decisions                                              */
/* -------------------------------------------------------------------------- */

/** An order's type when the recommendation doesn't say, from its words. The app's API sends the type. */
function orderTypeOf({ type, kind, title, order }: OrderRecommendation): ActiveOrder["type"] {
	if (type) return type;
	const text = `${title} ${order}`;
	if (kind === "vent-order" || /bipap|cpap|ventilat|oxygen/i.test(text)) return "respiratory";
	if (/x-ray|\bct\b|\bcta\b|\bmri\b|echo|ultrasound/i.test(text)) return "imaging";
	if (/lactate|culture|panel|troponin|\bbnp\b|\bgas\b|\binr\b|\bcbc\b/i.test(text)) return "lab";
	if (/\b(mg|mcg|meq|g|units?|ml)\b/i.test(text)) return "medication";
	return "nursing";
}

/** The active order a signed recommendation became, as the hospital's record lists it. */
function activeOrderOf(recommendation: OrderRecommendation, outcome: Taken): ActiveOrder | undefined {
	// A ventilator set back to its order adds none: the order it matches is already active.
	if (outcome.writeBack?.status !== "signed" || recommendation.kind === "vent-order") return undefined;
	const cosigner = outcome.cosign?.by ?? outcome.writeBack.by;
	const details = outcome.modified ?? recommendation.order;
	return {
		id: `accepted-${recommendation.id}`,
		type: orderTypeOf(recommendation),
		name: recommendation.title,
		// A specialist's suggestion is written as the order already: its title says it once.
		details: details === recommendation.title ? "As recommended" : details,
		orderedBy: cosigner ? `${outcome.by}, co-signed by ${cosigner}` : outcome.by,
		orderedAt: outcome.writeBack.at,
		status: "Active",
	};
}

/** What was decided, as the patient's activity log has it: each step with who and when (PDP-133, PDP-161). */
function activityOf(recommendation: OrderRecommendation, outcome: OrderRecommendationOutcome): PatientActivity[] {
	const entry = (step: string, words: string, at: string, by?: string, detail?: string): PatientActivity => ({
		id: `order-${recommendation.id}-${step}`,
		at,
		kind: "order",
		title: `Order ${words}: ${recommendation.title}`,
		detail,
		by,
	});
	// A consult logs its own decisions (SCA-064).
	const fromConsult = recommendation.id.startsWith(CONSULT_PREFIX);
	if (outcome.kind === "declined") return fromConsult ? [] : [entry("declined", "declined", outcome.at, outcome.by, outcome.rationale)];
	if (outcome.kind !== "taken") return [];
	return [
		...(outcome.writeBack?.status === "signed" ? [entry("signed", "signed", outcome.writeBack.at, outcome.writeBack.by)] : []),
		...(outcome.cosign?.at ? [entry("cosigned", "co-signed", outcome.cosign.at, outcome.cosign.by)] : []),
		...(fromConsult
			? []
			: [
					entry(
						"accepted",
						outcome.modified ? "accepted with changes" : "accepted",
						outcome.at,
						outcome.by,
						outcome.modified ?? recommendation.order,
					),
				]),
	];
}

/**
 * The patient's record with what was decided on their order recommendations: each outcome, the orders that became
 * active, the log, and who signs Intercept's orders at the hospital (the attending of record). Safe to apply twice (the
 * layouts do it for every page, the patient's page again once a specialist's recommendations are in).
 */
function withOrderDecisions(record: PatientRecord, all: Decisions): PatientRecord {
	const { orders } = record;
	if (!orders) return record;
	const signer = orders.signer ?? record.careTeam?.find((member) => member.role === "Attending of record")?.name;
	const mine = all[record.id];
	if (!mine) return signer === orders.signer ? record : { ...record, orders: { ...orders, signer } };
	const active: ActiveOrder[] = [];
	const activity: PatientActivity[] = [];
	const recommendations = orders.recommendations.map((recommendation) => {
		const outcome = mine[recommendation.id];
		if (!outcome) return recommendation;
		const order = outcome.kind === "taken" ? activeOrderOf(recommendation, outcome) : undefined;
		if (order && !orders.active.some((item) => item.id === order.id)) active.push(order);
		activity.push(...activityOf(recommendation, outcome).filter((entry) => !record.activity?.some((item) => item.id === entry.id)));
		return { ...recommendation, outcome };
	});
	return {
		...record,
		activity: activity.length
			? [...activity, ...(record.activity ?? [])].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
			: record.activity,
		orders: {
			...orders,
			signer,
			recommendations,
			active: [...active, ...orders.active],
			updatedAt: active.reduce((last, order) => (Date.parse(order.orderedAt) > Date.parse(last) ? order.orderedAt : last), orders.updatedAt),
		},
	};
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => listeners.delete(listener);
};

const useDecisions = () =>
	React.useSyncExternalStore(
		subscribe,
		() => decisions,
		() => none,
	);

/** Every patient's record with the decisions made this session, for the layouts' pages, Inbox and patient pages. */
function useRecordsWithOrderDecisions(records?: PatientRecord[]) {
	const all = useDecisions();
	return React.useMemo(() => records?.map((record) => withOrderDecisions(record, all)), [records, all]);
}

/** One patient's, for their page: their log says "You" for what the signed-in clinician did, as its other lines do. */
function useRecordWithOrderDecisions(record?: PatientRecord) {
	const all = useDecisions();
	const name = useCurrentUser()?.name;
	return React.useMemo(() => {
		if (!record) return undefined;
		const decided = withOrderDecisions(record, all);
		if (!all[record.id] || !decided.activity) return decided;
		return {
			...decided,
			activity: decided.activity.map((entry) => (entry.id.startsWith("order-") && entry.by === name ? { ...entry, by: "You" } : entry)),
		};
	}, [record, all, name]);
}

/** The signed-in clinician, as a decision records them. */
function useOrderDecider(): OrderDecider {
	const user = useCurrentUser();
	const name = user?.name ?? "you";
	const role = clinicianRole(user?.role);
	return React.useMemo(() => ({ name, role }), [name, role]);
}

/** The recommendations an APP accepted that wait for this intensivist's co-signature. */
const toCosign = (orders: PatientOrders | undefined, decider: OrderDecider) =>
	decider.role === "intensivist"
		? (orders?.recommendations ?? []).filter(
				({ outcome }) => outcome?.kind === "taken" && outcome.cosign && !outcome.cosign.at && outcome.cosign.by === decider.name,
			)
		: [];

export {
	decideOrder,
	resetOrderDecisions,
	toCosign,
	useOrderDecider,
	useRecordsWithOrderDecisions,
	useRecordWithOrderDecisions,
	type OrderDecider,
};
