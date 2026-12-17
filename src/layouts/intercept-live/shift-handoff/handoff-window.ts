import * as React from "react";

import { currentHandoffs, receiveHandoffs, subscribeHandoffs, type ShiftHandoff } from "./shift-handoff-store";
import type { ShiftHandoffData } from "./shift-handoff-data";

// Start handoff and Review handoff open the handoff page in a new tab (PRD Shift handoff HND-013), so the app stays as it
// was in its own: one tab per handoff, the clinician's own and each one they received. Every tab (a `Window` here) is the
// same app with the same clinician, so what one does shows in the others: the draft, what's sent and acknowledged, the patients as
// they stand, and signing out. Mock: they talk to each other directly (`postMessage`), through the app's tab; in the
// app they all read the API, and this file goes.

const source = "intercept-live-handoff";
/** The tab's name, one per handoff: the clinician's own, or (`from`) one they received. */
const windowNameOf = (clinician: string, from?: string) => `${source}:${clinician}:${from ?? ""}`;
/** How long a received handoff's tab waits for the app to send it, before it shows what it has. */
const syncTimeout = 3000;

/** Who the window is for and what it hands off, as the app has them. */
type HandoffWindowShift = { clinician: string; theme: "light" | "dark"; data?: ShiftHandoffData };

type HandoffWindowMessage =
	| { kind: "hello"; window: string }
	| { kind: "shift"; shift: HandoffWindowShift }
	| { kind: "handoffs"; handoffs: Record<string, ShiftHandoff> }
	| { kind: "signed-out"; clinician: string }
	| { kind: "acknowledged"; clinician: string; from: string; count: number }
	| { kind: "ask"; clinician: string; from: string; patientId: string };

/**
 * The handoff's tab, from both sides. In the app: `open` opens it, or brings it to the front when it's already open,
 * and says whether it could (the browser may block it). In the handoff's tab (`isHandoffWindow`): `shift` is what the
 * app sent, `synced` says the app has sent everything, `close` goes back to the app, and `acknowledged` and `ask` hand
 * over to it what it does next. `signedOut` tells the other windows.
 */
function useHandoffWindow({
	opensHandoff,
	shift,
	onSignedOut,
	onAcknowledged,
	onAsk,
}: {
	/** The app opened on the handoff page (`defaultHandoff`): it may be the handoff's tab. */
	opensHandoff: boolean;
	/** The app's shift, to send to the handoff's tab. */
	shift: HandoffWindowShift;
	/** The clinician signed out in the other window. */
	onSignedOut: () => void;
	/** In the app: the clinician acknowledged a handoff in its window, which closed. */
	onAcknowledged: (from: string, count: number) => void;
	/** In the app: the clinician asks who handed off about a patient, from the handoff's tab. */
	onAsk: (from: string, patientId: string) => void;
}) {
	const [isHandoffWindow] = React.useState(
		() => opensHandoff && typeof window !== "undefined" && window.name.startsWith(`${source}:`) && Boolean(window.opener),
	);
	// The app's: the windows it opened, by name.
	const opened = React.useRef(new Map<string, Window>());
	const [received, setReceived] = React.useState<HandoffWindowShift>();
	const [synced, setSynced] = React.useState(false);
	// Read when a message comes in or goes out, so the listeners don't start over on every render.
	const latest = React.useRef({ shift, received, onSignedOut, onAcknowledged, onAsk });
	latest.current = { shift, received, onSignedOut, onAcknowledged, onAsk };

	const post = React.useCallback(
		(message: HandoffWindowMessage, except?: MessageEventSource | null) => {
			const others = isHandoffWindow ? [window.opener as Window | null] : [...opened.current.values()];
			for (const other of others)
				if (other && other !== except && !other.closed) other.postMessage({ source, ...message }, window.location.origin);
		},
		[isHandoffWindow],
	);

	React.useEffect(() => {
		// What came from the other window isn't sent back to it.
		let receiving = false;
		const onMessage = (event: MessageEvent<HandoffWindowMessage & { source?: string }>) => {
			if (event.origin !== window.location.origin || event.data?.source !== source) return;
			const message = event.data;
			if (message.kind === "hello") {
				if (isHandoffWindow) return;
				opened.current.set(message.window, event.source as Window);
				post({ kind: "shift", shift: latest.current.shift });
				post({ kind: "handoffs", handoffs: currentHandoffs() });
			} else if (message.kind === "shift") {
				// The window stays with the clinician it opened for, though the app may go on as another (View as).
				const current = latest.current.received;
				if (!current || current.clinician === message.shift.clinician) setReceived(message.shift);
			} else if (message.kind === "handoffs") {
				receiving = true;
				receiveHandoffs(message.handoffs);
				receiving = false;
				if (isHandoffWindow) setSynced(true);
				// The app's tab passes it on to the others.
				else post(message, event.source);
			} else if (message.clinician !== latest.current.shift.clinician) {
				return;
			} else if (message.kind === "signed-out") {
				if (!isHandoffWindow) post(message, event.source);
				latest.current.onSignedOut();
			} else if (message.kind === "acknowledged") {
				latest.current.onAcknowledged(message.from, message.count);
			} else if (message.kind === "ask") {
				latest.current.onAsk(message.from, message.patientId);
			}
		};
		window.addEventListener("message", onMessage);
		const unsubscribe = subscribeHandoffs(() => {
			if (!receiving) post({ kind: "handoffs", handoffs: currentHandoffs() });
		});
		if (isHandoffWindow) post({ kind: "hello", window: window.name });
		const waited = isHandoffWindow ? window.setTimeout(() => setSynced(true), syncTimeout) : undefined;
		return () => {
			window.clearTimeout(waited);
			window.removeEventListener("message", onMessage);
			unsubscribe();
		};
	}, [isHandoffWindow, post]);

	// The patients as they change, while the handoff's tab is open.
	const { clinician, theme, data } = shift;
	React.useEffect(() => {
		if (!isHandoffWindow) post({ kind: "shift", shift: { clinician, theme, data } });
	}, [isHandoffWindow, post, clinician, theme, data]);

	const open = (href: string, from?: string) => {
		const name = windowNameOf(clinician, from);
		const current = opened.current.get(name);
		if (current && !current.closed) {
			current.focus();
			return true;
		}
		// No features: with a size, the browser opens a separate window instead of a tab.
		const next = window.open(href, name);
		if (next) opened.current.set(name, next);
		else opened.current.delete(name);
		next?.focus();
		return Boolean(next);
	};
	// By name: Chrome ignores `opener.focus()` between tabs, but opening a tab that's already there, with no address, brings
	// it to the front as it is. The app may have moved to another site, whose name can't be read: then `focus` is all there is.
	const showApp = () => {
		const app = window.opener as Window | null;
		if (!app || app.closed) return;
		try {
			app.name ||= `${source}-app:${Date.now()}`;
			window.open("", app.name);
		} catch {
			app.focus();
		}
	};
	const close = () => {
		showApp();
		window.close();
	};

	return {
		isHandoffWindow,
		shift: isHandoffWindow ? received : undefined,
		synced: synced && (!received || received.clinician === clinician),
		open,
		close,
		acknowledged: (from: string, count: number) => {
			post({ kind: "acknowledged", clinician, from, count });
			close();
		},
		ask: (from: string, patientId: string) => {
			post({ kind: "ask", clinician, from, patientId });
			showApp();
		},
		signedOut: () => post({ kind: "signed-out", clinician }),
	};
}

export { useHandoffWindow, type HandoffWindowShift };
