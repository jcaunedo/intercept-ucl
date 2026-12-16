import * as React from "react";

import { inboxKinds } from "../shift-handoff/shift-handoff-data";
import type { IncomingHandoff } from "../shift-handoff/shift-handoff-store";
import type { InboxItem } from "./inbox-panel";

// The handoffs a clinician acknowledged, as their Inbox's Handoff items (PRD Shift handoff HND-031): each patient's note,
// then the open work nothing else brings them. An alert, an order to decide and a message are already theirs.

function useHandoffInboxItems(incoming: IncomingHandoff[]): InboxItem[] {
	return React.useMemo(
		() =>
			incoming.flatMap(({ handoff, delivery }) => {
				const { acknowledgedAt } = delivery;
				if (!acknowledgedAt) return [];
				return handoff.patients
					.filter((patient) => delivery.patientIds.includes(patient.id))
					.flatMap((patient): InboxItem[] => {
						const note = handoff.entries[patient.id]?.note?.trim();
						const base = { kind: "handoff" as const, patientId: patient.id, source: handoff.from.name, receivedAt: acknowledgedAt, unread: true };
						return [
							...(note ? [{ ...base, id: `handoff-${handoff.from.name}-${patient.id}-note`, title: "Handoff note", detail: note }] : []),
							...patient.items
								.filter((item) => inboxKinds.has(item.kind))
								.map((item) => ({
									...base,
									id: `handoff-${handoff.from.name}-${patient.id}-${item.id}`,
									title: item.title,
									detail: item.detail,
									dueAt: item.dueAt,
								})),
						];
					});
			}),
		[incoming],
	);
}

export { useHandoffInboxItems };
