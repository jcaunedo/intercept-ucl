import * as React from "react";

import { useFamilyQuestions } from "../family-update/family-update-store";
import type { InboxItem } from "./inbox-panel";

// A message from a patient's family in the Inbox (PRD Family update FAM-021; PRD Inbox): one item per message sent from
// the family's link, "Message from Karen Hayes, daughter", with what they wrote. Reply opens the patient's page with the
// family update panel, the message above the draft; sending the update answers it and the item is done. Family messages
// never show on the Messages page, which is the team's (FAM-070).

/** Every family message, as Inbox items: to do until an update answers it. */
function useFamilyMessageInboxItems(): InboxItem[] {
	const questions = useFamilyQuestions();
	return React.useMemo(
		() =>
			questions.map(
				(question): InboxItem => ({
					id: `family-${question.id}`,
					kind: "family",
					patientId: question.patientId,
					title: `Message from ${question.from}${question.relationship ? `, ${question.relationship}` : ""}`,
					detail: question.text,
					source: "Family update",
					priority: "routine",
					receivedAt: new Date(question.at).toISOString(),
					unread: !question.answered,
					done: question.answered ? { at: new Date(question.answered.at).toISOString(), by: question.answered.by } : undefined,
				}),
			),
		[questions],
	);
}

export { useFamilyMessageInboxItems };
