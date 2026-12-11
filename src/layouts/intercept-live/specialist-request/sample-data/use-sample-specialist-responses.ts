import * as React from "react";

import type { SentSpecialistRequest, SpecialistRequestProgress } from "../specialist-request";

// The specialists' answers to a sent request, for the stories and the prototype (the consult service in the app). An
// Emergent request: the last recipient declines (in another consult) at 1.5 s, the first accepts at 3 s and the rest
// are withdrawn. Urgent or Routine: the one picked accepts at 3 s. Either way, the one who accepted calls for the video
// consult at 23 s (SCA-041). With `noneAvailable`, everyone declines and the
// escalation runs its steps (PRD Specialty Care Access SCA-026) until nobody is left. Seconds, not minutes, so a demo
// doesn't wait.

/**
 * Plays the specialists' answers to `request`, calling `update` with each change; returns a function that stops it.
 * The consult service's stand-in, for the prototype's patient page (`respondToSpecialistRequest`).
 */
function sampleRespondToSpecialistRequest(
	request: SentSpecialistRequest,
	update: (change: (current: SpecialistRequestProgress) => SpecialistRequestProgress) => void,
	{ noneAvailable = false }: { noneAvailable?: boolean } = {},
) {
	const timers: ReturnType<typeof setTimeout>[] = [];
	const later = (seconds: number, change: (current: SpecialistRequestProgress) => SpecialistRequestProgress) =>
		timers.push(setTimeout(() => update(change), seconds * 1000));
	const [first, ...rest] = request.recipients;
	const at = (seconds: number) => request.sentAt + seconds * 1000;
	if (noneAvailable) {
		later(1.5, (current) => ({
			...current,
			offers: Object.fromEntries(request.recipients.map((id) => [id, { status: "declined", at: at(1.5), reason: "In another consult" }])),
			escalation: [{ label: "Offered to on-call specialists", at: at(1.5), detail: "Nobody accepted within the threshold" }],
		}));
		later(3, (current) => ({
			...current,
			escalation: [...(current.escalation ?? []), { label: "Paged the network's on-call lead", at: at(3) }],
		}));
		later(4.5, (current) => ({ ...current, noneAvailable: true }));
	} else {
		const last = rest.at(-1);
		if (last)
			later(1.5, (current) => ({
				...current,
				offers: { ...current.offers, [last]: { status: "declined", at: at(1.5), reason: "In another consult" } },
			}));
		later(3, (current) => ({
			...current,
			offers: {
				...Object.fromEntries(rest.map((id) => [id, current.offers[id] ?? { status: "withdrawn", at: at(3) }])),
				[first]: { status: "accepted", at: at(3) },
			},
		}));
		// Ready to talk: the specialist calls 20 s after accepting, unless the clinician started the video consult first.
		later(23, (current) => ({ ...current, call: { at: at(23) } }));
	}
	return () => timers.forEach(clearTimeout);
}

/** `sampleRespondToSpecialistRequest` as a hook: the progress, and `onSend` to start it. */
function useSampleSpecialistResponses({ noneAvailable = false }: { noneAvailable?: boolean } = {}) {
	const [progress, setProgress] = React.useState<SpecialistRequestProgress>();
	const stop = React.useRef<() => void>(undefined);
	React.useEffect(() => () => stop.current?.(), []);
	const onSend = React.useCallback(
		(request: SentSpecialistRequest) => {
			stop.current?.();
			setProgress(undefined);
			stop.current = sampleRespondToSpecialistRequest(request, (change) => setProgress((current) => change(current ?? { offers: {} })), {
				noneAvailable,
			});
		},
		[noneAvailable],
	);
	return { progress, onSend };
}

export { sampleRespondToSpecialistRequest, useSampleSpecialistResponses };
