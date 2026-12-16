import * as React from "react";

import { toCosign, type OrderDecider } from "../patient-details/order-decisions";
import type { PatientRecord } from "../patient-details/patient-details";
import type { OrderRecommendation } from "../patient-details/sections/orders-section";
import type { InboxItem } from "./inbox-panel";

// Orders in the Inbox (PRD Inbox INB-023; PRD Order entry ORE-030). A suggested order is the patient's order
// recommendation (`recommendationId`), not a copy of it: decided here or in their Orders tab, it's done in both. An APP's
// order waiting for the signed-in intensivist's co-signature is an item of its own, To co-sign, whose Review opens the
// order in Orders, where the evidence is; it's done once they co-sign or decline it.

const recommendationOf = (item: InboxItem, records: PatientRecord[]): OrderRecommendation | undefined =>
	item.recommendationId
		? records.find((record) => record.id === item.patientId)?.orders?.recommendations.find(({ id }) => id === item.recommendationId)
		: undefined;

/** A suggested order with what was decided on it, wherever that was. */
function withDecision(item: InboxItem, records: PatientRecord[], decider: OrderDecider): InboxItem {
	const outcome = recommendationOf(item, records)?.outcome;
	if (!outcome) return item;
	const by = outcome.kind === "elapsed" || outcome.by === decider.name ? undefined : outcome.by;
	return { ...item, done: { at: outcome.at, by } };
}

function cosignItem(record: PatientRecord, recommendation: OrderRecommendation, acceptedBy: string, at: string, done?: string): InboxItem {
	const { outcome } = recommendation;
	return {
		id: `cosign-${record.id}-${recommendation.id}`,
		kind: "cosign",
		patientId: record.id,
		title: recommendation.title,
		detail: (outcome?.kind === "taken" && outcome.modified) || recommendation.order,
		source: `Accepted by ${acceptedBy}, APP`,
		priority: recommendation.dueAt ? "high" : "routine",
		receivedAt: at,
		dueAt: recommendation.dueAt,
		unread: !done,
		done: done ? { at: done } : undefined,
		section: "orders",
	};
}

/** The orders an APP routed to this intensivist: waiting, then the ones they co-signed or declined. */
function cosignItems(records: PatientRecord[], decider: OrderDecider): InboxItem[] {
	return records.flatMap((record) => [
		...toCosign(record.orders, decider).flatMap((item) =>
			item.outcome?.kind === "taken" ? [cosignItem(record, item, item.outcome.by, item.outcome.at)] : [],
		),
		...(record.orders?.recommendations ?? []).flatMap((item) => {
			const { outcome } = item;
			if (outcome?.kind === "taken" && outcome.cosign?.at && outcome.cosign.by === decider.name)
				return [cosignItem(record, item, outcome.by, outcome.at, outcome.cosign.at)];
			if (outcome?.kind === "declined" && outcome.accepted && outcome.by === decider.name)
				return [cosignItem(record, item, outcome.accepted.by, outcome.accepted.at, outcome.at)];
			return [];
		}),
	]);
}

/** The Inbox's items with each suggested order as it stands, and the orders to co-sign. */
function useOrderInboxItems(items: InboxItem[], records: PatientRecord[], decider: OrderDecider): InboxItem[] {
	return React.useMemo(
		() => [...cosignItems(records, decider), ...items.map((item) => withDecision(item, records, decider))],
		[items, records, decider],
	);
}

export { recommendationOf, useOrderInboxItems };
