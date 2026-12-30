import * as React from "react";
import { PlayIcon } from "lucide-react";

import {
	interceptLiveWorkspaces,
	type InterceptLivePage,
	type InterceptLiveWorkspace,
	type OpenPatient,
	type PrototypeShortcut,
} from "../intercept-live";
import { locationStateKeys, parseLocationList, type LocationState } from "../location-state";
import { resetEscalations } from "../escalation/escalation-store";
import { resetMarketplaceRequests } from "../marketplace/marketplace-requests";
import { resetProcessedAgreements } from "../marketplace/processed-agreements";
import { resetScheduleChanges } from "../schedule/schedule-shifts";
import { resetOrderDecisions } from "../patient-details/order-decisions";
import { resetShiftHandoffs } from "../shift-handoff/shift-handoff-store";
import type { ScenarioId } from "./use-sample-live-feed";

// Story-only: the Sidebar's Prototype menu for the Intercept Live stories (as bethere-ucl's prototype links). Not part
// of the product, and not exported from the package. Add new scenarios, views and shortcuts here; "Reset prototype"
// always comes last, after a divider.

/**
 * The menu's entries. Each scenario opens Monitoring and plays its beats from the start (Demo Use Cases). Scenario 1:
 * Heart failure ("Heart failure at 2 a.m. in a 25-bed hospital"): Margaret Hayes, holding until then, has her early
 * warning (NEWS2 5 → 10) and her Critical alert ranks #1. Scenario 2: COPD ("COPD respiratory failure during a
 * blizzard"): Alliance's ED requests a consult for Dale Reynolds, who joins the Census with his Critical alert.
 * Scenario 3: Sepsis ("Sepsis in a patient with diabetes and kidney disease"): Rosa Medina joins Sidney's ED with a
 * Critical alert for probable septic shock, and her hour-1 bundle starts. Scenario 4: DKA ("DKA caused by insulin
 * rationing, managed by one night nurse"): Tyler Kessler joins Bridgeport with a Critical alert for severe DKA, and
 * accepting his DKA pathway starts the hourly protocol. Scenario 5: Surge night ("Surge night across five hospitals and
 * four EHRs"): Walter Pierce desaturates on the ventilator at Regional West and Linda Shaw joins Sidney's ED with a
 * stroke code a minute later; her alert offers her to Intercept's backup intensivist (overflow), then her transfer.
 * Scenario 6: After the ICU ("After the ICU, a readmission caught early and the outcomes report"): Margaret Hayes, ready
 * to go home, has her primary-care handoff to send; her follow-up lands in the Inbox, she comes back to Chadron's ED on
 * day 11 and is caught before readmission, and the last notice opens Analytics.
 * Alert expanded opens Sarah Miller's Critical alert (Sepsis candidate) in the alert modal over Monitoring, and Alert
 * with video consult the same with its video consult calling, as its Video consult button does (Nov 5, 2026, user's
 * call); the address's `alert` and `consult` do the same. (Sections by hospital, the grid's hospital sections in place of
 * the Kanban board, left the menu on Nov 5, 2026, user's call; the panels' `groupedView` still takes it.)
 */
const prototypeShortcuts = ({ startScenario }: { startScenario: (scenario: ScenarioId) => void }): PrototypeShortcut[] => [
	{ group: "Scenarios", label: "Scenario 1: Heart failure", page: "Monitoring", icon: PlayIcon, onSelect: () => startScenario("scenario-1") },
	{ group: "Scenarios", label: "Scenario 2: COPD", page: "Monitoring", icon: PlayIcon, onSelect: () => startScenario("scenario-2") },
	{ group: "Scenarios", label: "Scenario 3: Sepsis", page: "Monitoring", icon: PlayIcon, onSelect: () => startScenario("scenario-3") },
	{ group: "Scenarios", label: "Scenario 4: DKA", page: "Monitoring", icon: PlayIcon, onSelect: () => startScenario("scenario-4") },
	{ group: "Scenarios", label: "Scenario 5: Surge night", page: "Monitoring", icon: PlayIcon, onSelect: () => startScenario("scenario-5") },
	{ group: "Scenarios", label: "Scenario 6: After the ICU", page: "Monitoring", icon: PlayIcon, onSelect: () => startScenario("scenario-6") },
	// Served by Storybook from `storyboards/` (`.storybook/main.ts`), relative to the story frame.
	{ group: "Storyboard", label: "Scenario 1", href: "storyboards/scenario-1/index.html" },
	{ group: "Storyboard", label: "Scenario 2", href: "storyboards/scenario-2/index.html" },
	{ group: "Storyboard", label: "Scenario 3", href: "storyboards/scenario-3/index.html" },
	{ group: "Storyboard", label: "Scenario 4", href: "storyboards/scenario-4/index.html" },
	{ group: "Storyboard", label: "Scenario 5", href: "storyboards/scenario-5/index.html" },
	{ group: "Storyboard", label: "Scenario 6", href: "storyboards/scenario-6/index.html" },
	{ group: "Views", label: "Alert expanded", page: "Monitoring", alert: { patientId: alertViewPatient } },
	{
		group: "Views",
		label: "Alert with video consult",
		page: "Monitoring",
		alert: { patientId: alertViewPatient, consult: true },
	},
];

// Whose alert the Views open: Sarah Miller, whose Critical Sepsis candidate is in the base samples, so it's there from
// the start (Scenario 1's and 2's patients only get theirs as their scenario plays).
const alertViewPatient = "p1";

// The story "Reset prototype" starts over in: Monitoring's live prototype, the app's default page.
const resetStoryId = "layouts-intercept-live-monitoring--default";

/**
 * "Reset prototype": loads the prototype afresh on Monitoring, from the Census's story too, so every page, panel,
 * alert action and the live feed start over. In Storybook's UI it changes the story in the address bar (keeping the
 * toolbar's globals, e.g. the theme); in the bare story frame (`iframe.html`), the frame's. Elsewhere it reloads.
 */
function resetPrototype() {
	// Order decisions outlive a reload (PDR-AC-09), so starting over clears them.
	resetOrderDecisions();
	resetShiftHandoffs();
	const go = (target: Window, param: "path" | "id", value: string) => {
		const url = new URL(target.location.href);
		url.searchParams.set(param, value);
		url.searchParams.delete("args");
		for (const name of locationParams) url.searchParams.delete(name);
		target.location.assign(url.toString());
	};
	try {
		// Storybook's UI hosts the story in a same-origin frame and reads the story from `?path=`.
		if (window.top && window.top !== window && new URL(window.top.location.href).searchParams.has("path")) {
			go(window.top, "path", `/story/${resetStoryId}`);
			return;
		}
	} catch {
		// A cross-origin parent: fall through to the frame itself.
	}
	if (new URL(window.location.href).searchParams.has("id")) go(window, "id", resetStoryId);
	else window.location.reload();
}

/* -------------------------------------------------------------------------- */
/* Shareable links                                                            */
/* -------------------------------------------------------------------------- */

// The workspace, the page and the open patient, in the address: `?page=census&patient=p15`. Read once when the prototype opens, and
// kept in step as the user moves, so a copied link opens the same place (Nov 2, 2026, user's call). `alert` (a patient
// id) opens that patient's alert modal over it, and `consult=1` with its video consult calling, as its Video consult
// button does (Nov 5, 2026, user's call): `?page=monitoring&alert=p1&consult=1`. Since Nov 11, 2026 (user's call), the
// patient's tab, the open panels and modals too (`location-state.tsx`): `?page=monitoring&patient=p1&tab=labs&panels=
// video,messages`, `&alert=p1&alertPanels=video,pathway`, `&side=chat`, `&feed=1`, `&filters=1`. `consult=1` is still
// read (older links) but no longer written: `alertPanels=video` says it. The shift handoff's page is `page=handoff`
// (Dec 16, 2026, user's call), with the page under it, where its Back goes, in `back` when it isn't the story's own:
// `?page=handoff&back=patients`. A handoff the clinician received adds `from`, who sent it. The workspace on screen
// (the account menu's) comes first (Dec 21, 2026, user's call): `?workspace=marketplace&page=requests`. A Sidebar page
// opens in its own workspace whatever the link says; `workspace` decides only for a page outside the sidebars (Profile).
// Signed in as anyone but the story's user (PRD Sign in SGN-032), `user` says who, first: `?user=ryan-cooper&workspace=
// marketplace&page=requests`; a specialist's or a hospital administrator's app has no workspace, and its own pages and
// views: `?user=thomas-garrison&page=my+bookings`.
const locationParams = ["user", "workspace", "page", "back", "from", "patient", "alert", "consult", ...locationStateKeys] as const;

/**
 * Clears the prototype's place from the story frame's address (not Storybook UI's): the page, patient, alert, tab,
 * panels and modals an earlier story left there. `onlyInTests`: only when the stories run as tests (Vitest's `test`
 * mode), where every story of a file shares one address, so a shared link still opens its place in Storybook.
 */
function clearPrototypeLocation({ onlyInTests = false } = {}) {
	if (onlyInTests && import.meta.env.MODE !== "test") return;
	// Every story of a file shares the page's order decisions too.
	if (onlyInTests) {
		resetOrderDecisions();
		resetShiftHandoffs();
		resetEscalations();
		resetProcessedAgreements();
		resetMarketplaceRequests();
		resetScheduleChanges();
	}
	const url = new URL(window.location.href);
	for (const name of locationParams) url.searchParams.delete(name);
	if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
}

/**
 * The windows whose address holds the story: the story frame itself (`iframe.html?id=…`) and, inside Storybook's UI
 * (same origin, `?path=/story/…`), the UI's too, since that's the address people copy there.
 */
function storyWindows(): Window[] {
	const windows: Window[] = [window];
	try {
		if (window.top && window.top !== window && new URL(window.top.location.href).searchParams.has("path")) windows.push(window.top);
	} catch {
		// A cross-origin parent: only the frame's address.
	}
	return windows;
}

/** A param from the frame's address, or Storybook UI's when the frame's doesn't have it. */
function readParam(name: (typeof locationParams)[number]) {
	for (const target of storyWindows()) {
		const value = new URL(target.location.href).searchParams.get(name);
		if (value) return value;
	}
	return undefined;
}

// Old page names in saved links (the Sidebar's Clinical items, Nov 16, 2026; Intercept oversight's Open shifts, Dec 22,
// 2026, now Requests' Open shifts quick view, which `movedPageStates` opens).
const renamedPages: Record<string, string> = { census: "patients", "alert queue": "inbox", "open shifts": "requests" };

// What a renamed page opens with on its new page, unless the link says otherwise.
const movedPageStates: Record<string, LocationState> = { "open shifts": { view: "open-shifts" } };

// The shift handoff's name in the address. It isn't a Sidebar page: it opens over one.
const handoffPage = "handoff";

/**
 * The prototype's address: where it opens (`page`, `patient` from the URL, else the story's own; `alert`, a patient whose
 * alert modal opens over it, and `consult=1`, with its video consult calling) and `onLocationChange` for InterceptLive,
 * which writes each move back to the URL without adding history entries. Pages go by their Sidebar name, lowercased
 * ("monitoring", "patients"); a patient by id. Unknown values are ignored. Pages renamed on Nov 16, 2026 still open
 * from old links: "census" opens Patients, "alert queue" opens Inbox, and "open shifts" opens Requests on its Open shifts
 * quick view (Intercept oversight's Open shifts page became that view on Dec 22, 2026). "handoff" opens the clinician's own shift
 * handoff, or with `from` the one that clinician sent them, in the tab the app opened for it (one they received isn't
 * kept through a reload of the app, like everything the prototype's store holds: the link then opens their own).
 */
function usePrototypeLocation(pages: readonly InterceptLivePage[], fallback: { page?: InterceptLivePage; patient?: OpenPatient } = {}) {
	const [initial] = React.useState(() => {
		const handoff = readParam("page")?.toLowerCase() === handoffPage;
		const workspaceName = readParam("workspace")?.toLowerCase();
		const workspace = interceptLiveWorkspaces.find((name) => name.toLowerCase() === workspaceName);
		const requested = readParam(handoff ? "back" : "page")?.toLowerCase();
		const pageName = requested ? (renamedPages[requested] ?? requested) : undefined;
		const page = pages.find((name) => name.toLowerCase() === pageName);
		const patient = readParam("patient");
		const alert = readParam("alert");
		const from = readParam("from");
		const consult = readParam("consult");
		const state: LocationState = { ...(requested ? movedPageStates[requested] : undefined) };
		for (const key of locationStateKeys) {
			const value = readParam(key);
			if (value) state[key] = value;
		}
		const call = consult === "1" || consult === "true" || parseLocationList(state.alertPanels).includes("video");
		return {
			accountId: readParam("user"),
			ownAppPage: requested,
			workspace,
			page: page ?? fallback.page,
			patient: patient ? { id: patient } : fallback.patient,
			alert: alert ? { patientId: alert, consult: call || undefined } : undefined,
			handoff: handoff && from ? { from } : handoff,
			state,
		};
	});
	const fallbackPage = fallback.page;
	const onLocationChange = React.useCallback(
		({
			accountId,
			workspace,
			page,
			patientId,
			alert,
			handoff,
			handoffFrom,
			state,
		}: {
			accountId?: string;
			workspace?: InterceptLiveWorkspace;
			page?: string;
			patientId?: string;
			alert?: { patientId: string; consult?: boolean };
			handoff?: boolean;
			handoffFrom?: string;
			state: LocationState;
		}) => {
			// A patient's tab and panels only with their page open, the modal's panels only with the modal: a part still
			// leaving (its exit animation) doesn't keep them in the address.
			const shown: LocationState = {
				...state,
				tab: patientId ? state.tab : undefined,
				panels: patientId ? state.panels : undefined,
				alertPanels: alert ? state.alertPanels : undefined,
			};
			for (const target of storyWindows()) {
				// Written afresh in one order each time (workspace, page, patient, alert, then the rest), after the story's own.
				const url = new URL(target.location.href);
				for (const name of locationParams) url.searchParams.delete(name);
				if (accountId) url.searchParams.set("user", accountId);
				if (workspace) url.searchParams.set("workspace", workspace.toLowerCase());
				if (page) url.searchParams.set("page", handoff ? handoffPage : page.toLowerCase());
				if (page && handoff && page !== fallbackPage) url.searchParams.set("back", page.toLowerCase());
				if (handoffFrom) url.searchParams.set("from", handoffFrom);
				if (patientId) url.searchParams.set("patient", patientId);
				if (alert) url.searchParams.set("alert", alert.patientId);
				for (const key of locationStateKeys) {
					const value = shown[key];
					if (value) url.searchParams.set(key, value);
				}
				// Commas read better unescaped (`panels=video,messages`); both forms parse the same.
				const href = url.href.replace(/%2C/g, ",");
				if (href !== target.location.href) target.history.replaceState(target.history.state, "", href);
			}
		},
		[fallbackPage],
	);
	// A place's address for InterceptLive's links (Cmd/Ctrl+click opens it in a new tab): the address people see (Storybook
	// UI's, else the story frame's), with only the page and the patient, so the new tab opens there with nothing else open.
	// The handoff opens in a tab of its own (PRD Shift handoff HND-013), which shows the story alone, never Storybook's UI.
	const locationHref = React.useCallback(
		({
			accountId,
			workspace,
			page,
			patientId,
			handoff,
			handoffFrom,
			state,
		}: {
			accountId?: string;
			workspace?: InterceptLiveWorkspace;
			page: string;
			patientId?: string;
			handoff?: boolean;
			handoffFrom?: string;
			state?: LocationState;
		}) => {
			const windows = storyWindows();
			const url = new URL(windows[handoff ? 0 : windows.length - 1].location.href);
			for (const name of locationParams) url.searchParams.delete(name);
			if (accountId) url.searchParams.set("user", accountId);
			if (workspace) url.searchParams.set("workspace", workspace.toLowerCase());
			url.searchParams.set("page", handoff ? handoffPage : page.toLowerCase());
			if (handoff && page !== fallbackPage) url.searchParams.set("back", page.toLowerCase());
			if (handoffFrom) url.searchParams.set("from", handoffFrom);
			if (patientId) url.searchParams.set("patient", patientId);
			for (const [key, value] of Object.entries(state ?? {})) if (value) url.searchParams.set(key, value);
			return url.href;
		},
		[fallbackPage],
	);
	return {
		defaultAccountId: initial.accountId,
		defaultOwnAppPage: initial.ownAppPage,
		defaultWorkspace: initial.workspace,
		defaultPage: initial.page,
		defaultPatient: initial.patient,
		defaultAlert: initial.alert,
		defaultHandoff: initial.handoff,
		defaultLocationState: initial.state,
		onLocationChange,
		locationHref,
	};
}

/**
 * Prototype › Family's phone (PRD Family update FAM-060, FAM-OD-10): shows or hides the phone mock beside the
 * prototype, where the family gets the update a clinician sent. A switch, checked while the phone shows; it leaves the
 * page and the open patient as they are.
 */
const familyPhoneShortcut = (open: boolean, onToggle: (open: boolean) => void): PrototypeShortcut => ({
	group: "Family update",
	label: "Family's phone",
	checked: open,
	onSelect: () => onToggle(!open),
});

/**
 * Prototype › Texts fail to send (PRD Family update FAM-041): while checked, every family update's text message fails, so
 * the panel shows Couldn't send with Try again and the draft kept. Uncheck it and Try again sends.
 */
const familyTextsFailShortcut = (fail: boolean, onToggle: (fail: boolean) => void): PrototypeShortcut => ({
	group: "Family update",
	label: "Texts fail to send",
	checked: fail,
	onSelect: () => onToggle(!fail),
});

export {
	clearPrototypeLocation,
	familyPhoneShortcut,
	familyTextsFailShortcut,
	prototypeShortcuts,
	resetPrototype,
	usePrototypeLocation,
};
