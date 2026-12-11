import * as React from "react";

import { useAllSpecialistRequests } from "../specialist-request/specialist-request-store";
import type { InboxItem } from "./inbox-panel";

// A specialist's recommendation in the requesting clinician's Inbox (PRD Specialty Care Access SCA-051; PRD Inbox): one
// item per recommendation delivered, "Neurology recommendation 1", with how many suggestions wait for a decision. Review
// opens the patient's Orders, where each is accepted, modified or declined (SCA-052); the item is done once every one
// is decided. An Emergent or Urgent consult's ranks with High alerts. Mock: the consult service sends them.

/** Every delivered recommendation of every consult sent from a patient's page, as Inbox items. */
function useSpecialistConsultInboxItems(): InboxItem[] {
	const all = useAllSpecialistRequests();
	return React.useMemo(
		() =>
			Object.entries(all).flatMap(([patientId, requests]) =>
				// An EHR order's recommendations go back to its clinician of record in their EHR (SCA-015), not to an Inbox here.
				requests.flatMap((consult) =>
					(consult.ehrOrder ? [] : consult.recommendations).map((recommendation): InboxItem => {
						const decidable = recommendation.items.filter((item) => item.kind === "order" || item.kind === "monitoring");
						const waiting = decidable.filter((item) => !item.decision).length;
						const decidedAt = decidable
							.map((item) => (item.decision && "at" in item.decision ? item.decision.at : ""))
							.sort()
							.at(-1);
						return {
							id: `consult-${recommendation.id}`,
							kind: "consult",
							patientId,
							title: `${consult.request.specialty} recommendation ${recommendation.number}`,
							detail: waiting
								? `${waiting} ${waiting === 1 ? "suggestion" : "suggestions"} to decide · ${recommendation.disposition ?? recommendation.impression}`
								: (recommendation.disposition ?? recommendation.impression),
							source: recommendation.signedBy,
							priority: consult.request.urgency === "routine" ? "routine" : "high",
							receivedAt: recommendation.at,
							unread: waiting > 0,
							done: waiting ? undefined : { at: decidedAt || recommendation.at },
							section: "orders",
						};
					}),
				),
			),
		[all],
	);
}

export { useSpecialistConsultInboxItems };
