import * as React from "react";

import { toast } from "@/components/feedback/sonner";

import { NoticeToast } from "../shared/alert-toasts";
import { formatTime } from "../patient-details/section-parts";
import { useIncomingHandoffs, useShiftHandoff } from "./shift-handoff-store";

const incomingId = (from: string) => `handoff-from-${from}`;

/**
 * The handoff's notices (PRD Shift handoff HND-030, HND-031): the incoming clinician's "Handoff from…", which waits until
 * they review or close it (the Inbox keeps it either way), and the outgoing one's "acknowledged". Each shows once.
 */
function HandoffNotices({
	clinician,
	reviewing,
	onReview,
}: {
	/** The clinician signed in, by name. */
	clinician: string;
	/** Whose handoff is on screen, if any: its notice has nothing left to say. */
	reviewing?: string;
	onReview: (from: string) => void;
}) {
	const incoming = useIncomingHandoffs(clinician);
	const own = useShiftHandoff(clinician);
	// The notices shown, so each shows once: a handoff's by its sender and when it was sent.
	const shown = React.useRef(new Set<string>());
	const onScreen = React.useRef(new Map<string, string>());
	const review = React.useRef(onReview);
	review.current = onReview;

	React.useEffect(() => {
		for (const { handoff, delivery } of incoming) {
			const id = incomingId(handoff.from.name);
			const key = `${id}-${handoff.sentAt}`;
			if (delivery.acknowledgedAt || reviewing === handoff.from.name) {
				toast.dismiss(id);
				shown.current.add(key);
				onScreen.current.delete(id);
				continue;
			}
			if (shown.current.has(key)) continue;
			shown.current.add(key);
			onScreen.current.set(id, key);
			const close = () => {
				toast.dismiss(id);
				onScreen.current.delete(id);
			};
			const count = delivery.patientIds.length;
			toast.custom(
				() => (
					<NoticeToast
						notice={{
							title: "Handoff to review",
							description: `${count} ${count === 1 ? "patient" : "patients"}. ${handoff.from.name} is responsible for them until you acknowledge.`,
							actionLabel: "Review handoff",
						}}
						patientName={`From ${handoff.from.name}`}
						location={handoff.shift}
						photo={handoff.from.src}
						initials={handoff.from.initials}
						tone={handoff.from.tone}
						onAction={() => {
							close();
							review.current(handoff.from.name);
						}}
						onClose={close}
					/>
				),
				{ id, duration: Number.POSITIVE_INFINITY, priority: 1 },
			);
		}
	}, [incoming, reviewing]);

	// Someone else signed in: a notice still up was for the last one, who sees it again once back.
	React.useEffect(() => {
		const notices = onScreen.current;
		const seen = shown.current;
		return () => {
			for (const [id, key] of notices) {
				toast.dismiss(id);
				seen.delete(key);
			}
			notices.clear();
		};
	}, [clinician]);

	React.useEffect(() => {
		for (const { recipient, acknowledgedAt } of own?.deliveries ?? []) {
			const key = `acknowledged-${recipient.name}-${acknowledgedAt}`;
			if (!acknowledgedAt || shown.current.has(key)) continue;
			shown.current.add(key);
			toast.success(`${recipient.name} acknowledged your handoff`, { description: `At ${formatTime(acknowledgedAt)}. They have your patients now.` });
		}
	}, [own]);

	return null;
}

export { HandoffNotices };
