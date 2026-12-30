import * as React from "react";

import type { AvatarFallbackProps } from "@/components/data-display/avatar";

import type { LocationState } from "./location-state";

// How a page opens a patient's details over itself (PRD Patient details PDP-001, PDP-015). The shell provides it; a page
// calls it from a card, a list row or an alert. Outside the shell (a page's own story) there's no provider, and opening
// a patient only calls the page's `onOpenPatient`.

type PatientNavigation = {
	/**
	 * Opens the patient's details over the current page. `list` is the patients the page shows, in its current order and
	 * filters, so the details page can step to the previous and next one; without it (e.g. from an alert) the patient gets
	 * the page's list as `setPageList` last set it. `consult: "answered"` opens it with the video consult already on: a
	 * consult request answered on the patient's page (Nov 9, 2026, user's call). `pathway` opens it with an alert's
	 * pathway out in its Pathway panel, at `focus` (e.g. the discharge referrals). `section` opens it on a tab, e.g.
	 * `"discharge"` (a notice's Review handoff, Scenario 6).
	 */
	openPatient: (
		patientId: string,
		list?: string[],
		options?: { consult?: "answered"; pathway?: { alertId?: string; focus?: "discharge" }; section?: string },
	) => void;
	/**
	 * Opens a Sidebar page by its name ("Inbox", "Analytics"), closing a patient's page or an alert open over it: a
	 * notice's Open Inbox or Open outcomes (Scenario 6). Does nothing for a page the layout doesn't render. `state` opens it
	 * on a view of its own, by its address keys: Requests on one hospital's Agreements to process.
	 */
	openPage?: (page: string, state?: LocationState) => void;
	/**
	 * The patients the page shows now, in its order and filters. A patient opened without a list (an alert, a toast, the
	 * live feed, the chat) gets this one, so the patient list is always there (Nov 3, 2026, user's call).
	 */
	setPageList: (list: string[]) => void;
	/**
	 * Opens one of the patient's alerts, from its bar on a monitoring card or the maximize button in its toast: the alert
	 * modal when the layout has one (`renderAlert`), else the patient's details. `consult` opens it with the video consult
	 * already calling the bedside (a card's Video consult); with no active alert, the modal without one (Nov 4, 2026).
	 */
	/**
	 * `consult`: with the video consult ringing the bedside (`true`), or already on, a consult request answered
	 * (`"answered"`). `focus`: opened at a part of its pathway, e.g. the discharge referrals a notice is about (its
	 * Pathway panel there; without an alert modal, the patient's page's). `escalation`: to answer that escalation request,
	 * with or without an alert; `declining`, asking why they can't take it (PRD Escalation ESC-014).
	 */
	openAlert: (
		patientId: string,
		alertId?: string,
		options?: { consult?: boolean | "answered"; focus?: "discharge"; escalation?: string; declining?: boolean },
	) => void;
	/** The patient whose alert is open now (the alert modal), so a toast about it can stay away. */
	alertPatientId?: string;
	/**
	 * Opens Ask Intercept Live about the patient, from any page (e.g. Ask in an alert toast), and asks for a quick
	 * overview. The chat stays about them until the chip is removed, the chat closes or another patient's details open.
	 * `tags` are the patient's tags ("Ventilated"…), for the chat's questions about them. `question` asks something else
	 * first, e.g. the Overview's brief asks what's behind it.
	 */
	askAboutPatient: (patientId: string, patientName: string, tags?: string[], question?: string) => void;
	/**
	 * The patient Ask Intercept Live is open about now, or `null` while it's closed (or about no one), so a control that
	 * opened it can close it on a second click (an AI summary banner, Nov 25, 2026, user's call).
	 */
	askPatientId?: string | null;
	/** Closes Ask Intercept Live. */
	closeAsk?: () => void;
	/**
	 * The patient the page is about now without their details open (Messages: the open conversation's patient), or
	 * `null`. The Sidebar's Ask Intercept Live then opens about them, as it does on a patient's page, without asking
	 * anything. `name` is "Last, First"; `tags` their tags' labels. The page clears it when it leaves.
	 */
	setScreenPatient?: (patient: { id: string; name: string; tags?: string[] } | null) => void;
	/**
	 * Opens Messages with a new message (PRD Messages MSG-025): to `to`, about `patientId`, either or neither picked. A
	 * conversation with that person about that patient opens instead. The care team panels' Message uses it. Undefined
	 * when the layout has no Messages page.
	 */
	newMessage?: (request: Omit<NewMessageRequest, "key">) => void;
	/** The pending `newMessage` request, which Messages applies when it opens (or at once, if it's on screen). */
	newMessageRequest?: NewMessageRequest | null;
	/** Messages calls it once it has applied the request. */
	clearNewMessageRequest?: () => void;
	/**
	 * Opens the clinician's shift handoff, its own page (the account menu's Start handoff; PRD Shift handoff). A notice's
	 * Open handoff uses it (Scenario 5, step 6: the 07:00 handoff report), and so does Ask Intercept Live's Open handoff.
	 */
	startHandoff?: () => void;
	/** Opens the handoff a colleague sent them, by the colleague's name, to read and acknowledge. */
	openHandoff?: (from: string) => void;
	/**
	 * Opens Monitoring on a hospital tab (`"all"` for All hospitals) with the Active alerts chip on, from a hospital tab's
	 * alert count on any page (Nov 5, 2026, user's call). `scope` carries the source page's My patients, so Monitoring
	 * shows the patients the count counted. Undefined when the layout has no Monitoring page.
	 */
	showActiveAlerts?: (hospitalId: string, scope?: "all" | "mine") => void;
	/** The pending `showActiveAlerts` request, which Monitoring applies when it opens (or at once, if it's on screen). */
	activeAlertsRequest: ActiveAlertsRequest | null;
	/** Monitoring calls it once it has applied the request, so coming back later opens it as usual. */
	clearActiveAlertsRequest: () => void;
	/** The pending request to open Schedule on some of the clinician's shifts (the account menu's My shift, PRD Account menu ACM-030). */
	scheduleRequest?: ScheduleRequest | null;
	/** Schedule calls it once it has applied the request, so coming back later opens it as usual. */
	clearScheduleRequest?: () => void;
	/** Whether the canvas is scrolled, so the header and the patient header compact together. */
	compact: boolean;
	/** Whether a patient's details are open, so the page under them is hidden. */
	patientOpen: boolean;
	/** When the clinician opened each patient's details in this session, ISO 8601 by patient id (Recently viewed). */
	viewedAt: Record<string, string>;
	/**
	 * A patient's page over the current one, as an address (the shell's `locationHref`), so a card or a row can be a link:
	 * a plain click still opens the patient in place, and Cmd/Ctrl+click, a middle-click or "Open in new tab" open them in
	 * a new tab. Undefined without addresses.
	 */
	patientHref?: (patientId: string) => string | undefined;
};

/** Who a new message is for, as the care team panel shows them; `organization` is their hospital (none: Intercept's). */
type NewMessageRecipient = {
	name: string;
	role?: string;
	organization?: string;
	initials: string;
	photo?: string;
	tone?: AvatarFallbackProps["tone"];
	presence?: "online" | "away" | "offline";
};

/** A new message to start: its person and patient, either optional. `key` tells one request from the next. */
type NewMessageRequest = { to?: NewMessageRecipient; patientId?: string; key: number };

/** My shifts at one hospital, or in one call queue, to open Schedule on. `key` tells one click from the next. */
type ScheduleRequest = { hospitalId?: string; callQueue?: string; key: number };

/** A hospital tab's alert count, clicked: the hospital to open Monitoring on. `key` tells one click from the next. */
type ActiveAlertsRequest = { hospitalId: string; key: number };

const PatientNavigationContext =React.createContext<PatientNavigation | null>(null);

const PatientNavigationProvider = PatientNavigationContext.Provider;

/** The shell's patient navigation, or null outside it. */
function usePatientNavigation() {
	return React.useContext(PatientNavigationContext);
}

export {
	PatientNavigationProvider,
	usePatientNavigation,
	type ActiveAlertsRequest,
	type NewMessageRecipient,
	type NewMessageRequest,
	type PatientNavigation,
	type ScheduleRequest,
};
