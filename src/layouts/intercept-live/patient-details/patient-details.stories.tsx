import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

// Story-only helper, not part of the card's public API.
import { useLivePatients } from "@/components/data-display/patient-monitor/use-live-vitals";
import { scrollContainerOf } from "@/lib/motion";

import { sampleAlertDetails, samplePatientConsults } from "../alert-panel/sample-data/sample-alert-panel";
import { Patients } from "../patients/patients";
import { samplePatients, sampleScenario1ResolvedCensus } from "../sample-data/sample-census";
import { sampleDraftQuickRequest } from "../sample-data/sample-quick-request-drafter";
import { sampleSavedQuickRequests } from "../sample-data/sample-quick-requests";
import { Monitoring } from "../monitoring/monitoring";
import { sampleEscalationTargets, sampleMonitoringAlerts, sampleMonitoringPatients } from "../monitoring/sample-data/sample-monitoring";
import { sampleHospitals, sampleShift, sampleShiftEndsAt, sampleTeam, sampleUser, sampleAppUser } from "../sample-data/sample-workspace";
import { sampleShiftHandoff } from "../shift-handoff/sample-data/sample-shift-handoff";
import { sampleAskIntercept } from "../sample-data/sample-ask-intercept";
import { sortOrderById } from "../shared/patient-panel";
import { sampleSpecialistRequests } from "../specialist-request/sample-data/sample-specialist-network";
import { resetSpecialistRequests } from "../specialist-request/specialist-request-store";
import { resetOrderDecisions } from "./order-decisions";
import { resetFamilyUpdates, setFamilyTextsFail } from "../family-update/family-update-store";
import { sampleFamilyUpdates } from "../family-update/sample-data/sample-family-updates";
import { sampleScenario1Activity, sampleScenario1CarePlan } from "./sample-data/sample-patient-activity";
import { samplePatientRecords } from "./sample-data/sample-patient-details";
import { sampleScenario1ResolvedRecord } from "./sample-data/sample-patient-records";
import { sampleScenario1ResolvedTimeline } from "./sample-data/sample-timeline";
import { sampleScenario1ResolvedVitals } from "./sample-data/sample-vitals";
import { withGlucose } from "./sample-data/sample-glucose";

// The Census's grid as it starts (every patient, sorted by Alert), so the details step through it as from a card.
const censusOrder = [...samplePatients].sort(sortOrderById("alert").compare).map((patient) => patient.id);

const meta = {
	title: "Layouts/Intercept Live/Patient details",
	component: Patients,
	parameters: {
		layout: "fullscreen",
		// The layouts' sample data is large: Storybook's generated code snippet serialized it on every load (megabytes, a
		// freeze of a few seconds while the page was in use), so the snippet is the story's source instead.
		docs: { source: { type: "code" } },
	},
	// Order decisions outlive a story (`order-decisions.ts`): each test starts without another's.
	beforeEach: () => resetOrderDecisions({ onlyInTests: true }),
	// Opened over the Census, with live monitors (`useLivePatients`).
	render: function Render(args) {
		return <Patients {...args} monitoringPatients={useLivePatients(args.monitoringPatients ?? [])} />;
	},
	args: {
		// Opened from the Census (the app opens on Monitoring).
		defaultPage: "Patients",
		hospitals: sampleHospitals,
		patients: samplePatients,
		monitoringPatients: sampleMonitoringPatients,
		patientRecords: samplePatientRecords,
		patientConsults: samplePatientConsults({
			censusPatients: samplePatients,
			monitoringPatients: sampleMonitoringPatients,
			records: samplePatientRecords,
		}),
		alerts: sampleMonitoringAlerts,
		escalationTargets: sampleEscalationTargets,
		user: sampleUser,
		askIntercept: sampleAskIntercept,
		draftQuickRequest: sampleDraftQuickRequest,
		savedQuickRequests: sampleSavedQuickRequests,
		shiftEndsAt: sampleShiftEndsAt,
		shift: sampleShift,
		shiftHandoff: sampleShiftHandoff,
		team: sampleTeam,
		onTeamAction: fn(),
		unreadMessages: 3,
		defaultPatient: { id: "p1", list: censusOrder },
		onOpenPatient: fn(),
		onAlertAction: fn(),
		onOpenLiveFeed: fn(),
		onPatientDetailsAction: fn(),
	},
} satisfies Meta<typeof Patients>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Sarah Miller, opened from the Census (Intercept-Live › Patient Details). The app header turns to its patient variant
 * ("← Census › Miller, Sarah") with Video consult, Messages (3 unread), "…" (Raise concern,
 * Escalate, then Admission note and Share patient link) and "+" (Create: New note, New order, New task, Request specialist, New referral, Start pathway, Log critical care time, Prepare handoff), then her care team. The Patient Header shows her photo and name,
 * then MRN, sex and age, and location, then her flags (organ support, code status only when it limits care, allergy
 * and isolation, all outline). Line tabs: Overview (the AI clinical summary across the top, then her clinical findings:
 * key labs, temperature, MAP and the ventilator; then cards: live monitoring, care plan, Up next, medications, oxygen and
 * infusions, recent orders, encounter and referrals; her alerts are in the Alerts panel, from View alerts), then
 * Timeline (every value on one time axis, each lane ending in its Previous and Now values), Labs, Chart, Care Plan, Sepsis, Medications, Orders, Notes, EMR and Live
 * Camera. Every Census patient has the same
 * depth of data: go back and open another. Back returns to the Census as it was.
 */
export const Default: Story = {
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" })).toBeVisible();
		await expect(canvas.getByText("Allergy: Penicillin")).toBeVisible();
		// The allergy tag opens the allergy list: reaction, severity and whether it's confirmed.
		await userEvent.click(canvas.getByRole("button", { name: /Allergy: Penicillin/ }));
		// The popover fades in, so wait for it.
		const allergy = await within(document.body).findByText("Hives and lip swelling, moderate · confirmed");
		await waitFor(() => expect(allergy).toBeVisible());
		await userEvent.keyboard("{Escape}");

		// Actions are reported to the app. The patient's actions are in the app header's "…" menu.
		const actions = within(canvas.getByRole("group", { name: "Patient actions" }));
		await userEvent.click(actions.getByRole("button", { name: "More actions" }));
		await userEvent.click(await within(document.body).findByRole("menuitem", { name: "Escalate" }));
		await expect(args.onPatientDetailsAction).toHaveBeenCalledWith("p1", "escalate");
		// Escalate opens the same form as a card's menu, with her open alerts attached; Cancel goes back to the menu's button.
		const escalate = within(await within(document.body).findByRole("dialog", { name: "Escalate" }));
		await expect(escalate.getAllByRole("checkbox")[0]).toBeChecked();
		await userEvent.click(escalate.getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(within(document.body).queryByRole("dialog")).not.toBeInTheDocument());
		await expect(actions.getByRole("button", { name: "More actions" })).toHaveFocus();
		// Video consult and Messages are in the app header's patient actions, with her care team after "…".
		await expect(actions.getByRole("button", { name: "Video consult" })).toBeVisible();
		await expect(actions.getByRole("button", { name: "Care team chat, 3 unread" })).toBeVisible();
		await expect(canvas.getByRole("button", { name: /^Care team: / })).toBeVisible();
	},
};

/**
 * The care team's calls (PRD Care team CTM-021, intercept.ds `1784:11143`): two kinds, by team. The hospital's team gets a
 * video consult (the video icon), a call to the bedside: Daniel Reyes, Robert Thompson's attending, rings in the page's
 * Video consult panel. Intercept's team gets a huddle (the webcam), an internal call between colleagues: James Turner
 * opens the huddle call, about Robert Thompson (his line under the title, in the mini window too). Both are reported to
 * the app first.
 */
export const CareTeamCalls: Story = {
	args: { defaultPatient: { id: "p4", list: censusOrder } },
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		await canvas.findByRole("heading", { level: 1, name: "Thompson, Robert" });
		await userEvent.click(canvas.getByRole("button", { name: /^Care team: / }));
		let panel = within(await body.findByRole("dialog", { name: "Care team" }));
		await expect(panel.getByRole("button", { name: "Video consult with Grace Holloway" })).toBeInTheDocument();
		await userEvent.click(panel.getByRole("button", { name: "Video consult with Daniel Reyes" }));
		await expect(args.onPatientDetailsAction).toHaveBeenCalledWith("p4", "care-team-video-consult", {
			name: "Daniel Reyes",
			role: "Attending of record",
		});
		await expect(await canvas.findByText("Calling Daniel Reyes…")).toBeInTheDocument();

		await userEvent.click(canvas.getByRole("button", { name: /^Care team: / }));
		panel = within(await body.findByRole("dialog", { name: "Care team" }));
		await userEvent.click(panel.getByRole("button", { name: "Start huddle with James Turner" }));
		await expect(args.onPatientDetailsAction).toHaveBeenCalledWith("p4", "care-team-huddle", {
			name: "James Turner",
			role: "Intercept APP",
		});
		// Started on his page, the huddle is about him: his line under the title, the dialog's description.
		const huddleDialog = await body.findByRole("dialog", { name: "Huddle with James Turner" });
		await expect(huddleDialog).toHaveAccessibleDescription(/^About Thompson, Robert · /);
		const huddle = within(huddleDialog);
		await userEvent.click(huddle.getByRole("button", { name: "Minimize huddle" }));
		await expect(
			await body.findByRole("region", { name: "Huddle with James Turner, about Thompson, Robert" }),
		).toBeInTheDocument();
		await userEvent.click(body.getByRole("button", { name: "Open huddle" }));
		await userEvent.click(
			within(await body.findByRole("dialog", { name: "Huddle with James Turner" })).getByRole("button", { name: "Cancel" }),
		);
		await waitFor(() => expect(body.queryByRole("dialog", { name: /^Huddle with / })).toBeNull());
	},
};

/**
 * The Timeline (Nov 24, 2026, Intercept-Live `311:8791`): a filter bar (search, a chip per lane group, the events shown,
 * 15 m to 24 h, chart or table), then the chart as a table: time columns over an events lane, each lane ending in an
 * earlier value (Previous: at the window's start, or wherever the pointer is on the chart, its header then that time)
 * beside its value now. Events are a letter on their kind's color; an alert is Monitoring's bell
 * in its severity's color, and an open one opens the alert. A sideways swipe over the plot or the table scrolls through
 * time (Now, by the window toggle, brings it back), and so do the arrow keys past the window's edge.
 */
export const Timeline: Story = {
	// The alerts' details, so a bell has an alert modal to open.
	args: {
		alertDetails: sampleAlertDetails({
			alerts: sampleMonitoringAlerts,
			censusPatients: samplePatients,
			monitoringPatients: sampleMonitoringPatients,
			records: samplePatientRecords,
		}),
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		await userEvent.click(canvas.getByRole("tab", { name: "Timeline" }));
		// The tab is heavy (every lane drawn); under a full test run it can take more than a second.
		const chart = within(await canvas.findByRole("group", { name: /^Timeline chart/ }, { timeout: 5000 }));
		// The latest values are the chart's last two columns, no longer tiles over it.
		await expect(chart.getByText("Previous")).toBeInTheDocument();
		await expect(chart.getByText("Now")).toBeInTheDocument();
		await expect(canvas.queryByRole("heading", { name: "Latest values" })).toBeNull();
		await expect(chart.getByText("Last 12 h")).toBeInTheDocument();
		// The arrow keys move the crosshair: Previous reads it (its header the time), Now stays now.
		const chartGroup = canvas.getByRole("group", { name: /^Timeline chart/ });
		chartGroup.focus();
		await userEvent.keyboard("{ArrowLeft}");
		await expect(chart.queryByText("Previous")).toBeNull();
		await expect(chart.getByText("Now")).toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await expect(chart.getByText("Previous")).toBeInTheDocument();

		// A chip shows its group's lanes alone; pressed again, every lane is back.
		const filters = within(canvas.getByRole("group", { name: "Timeline filters" }));
		const labs = filters.getByRole("button", { name: "Labs" });
		await userEvent.click(labs);
		await expect(labs).toHaveAttribute("aria-pressed", "true");
		await expect(chart.queryByText("HR")).toBeNull();
		await expect(chart.getByText("Lactate")).toBeInTheDocument();
		await userEvent.click(labs);
		await expect(chart.getByText("HR")).toBeInTheDocument();

		// The ICU's short windows.
		await userEvent.click(within(filters.getByRole("group", { name: "Time window" })).getByRole("button", { name: "15 m" }));
		await expect(chart.getByText("Last 15 min")).toBeInTheDocument();

		// A sideways swipe over the plot scrolls back in time: the corner shows the window's span and Now; an up-and-down
		// one leaves the window alone. Now brings it back. Past the window's left edge, the arrow keys scroll too.
		const plot = canvasElement.querySelector<HTMLElement>("[data-timeline-plot]")!;
		const swipe = (deltaX: number, deltaY = 0) =>
			plot.dispatchEvent(new WheelEvent("wheel", { deltaX, deltaY, bubbles: true, cancelable: true }));
		swipe(0, -400);
		await expect(chart.getByText("Last 15 min")).toBeInTheDocument();
		await expect(swipe(-400)).toBe(false);
		// Now sits by the window toggle, so it's there in the table view too.
		const backToNow = await filters.findByRole("button", { name: "Back to now" });
		await expect(chart.queryByText("Last 15 min")).toBeNull();
		await userEvent.click(backToNow);
		await expect(chart.getByText("Last 15 min")).toBeInTheDocument();
		await waitFor(() => expect(filters.queryByRole("button", { name: "Back to now" })).toBeNull());
		chartGroup.focus();
		await userEvent.keyboard("{Home}{ArrowLeft}");
		await userEvent.click(await filters.findByRole("button", { name: "Back to now" }));
		await waitFor(() => expect(filters.queryByRole("button", { name: "Back to now" })).toBeNull());
		await userEvent.click(within(filters.getByRole("group", { name: "Time window" })).getByRole("button", { name: "12 h" }));

		// Her open alert's bell opens the alert.
		await userEvent.click(chart.getByRole("button", { name: /Critical alert: Sepsis candidate\. Open alert$/ }));
		const alert = within(await within(document.body).findByRole("dialog"));
		// The modal fades in, so its heading turns visible a moment after it's there.
		const heading = await alert.findByRole("heading", { name: "Sepsis candidate" });
		await waitFor(() => expect(heading).toBeVisible());
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());

		// The side toggle moves Previous and Now left of the plot, and back (right is the default; the pick is kept).
		const sides = within(filters.getByRole("group", { name: "Previous and Now position" }));
		const grid = canvasElement.querySelector<HTMLElement>("[data-slot='timeline-grid']")!;
		await userEvent.click(sides.getByRole("button", { name: "Previous and Now on the left" }));
		await expect(grid).toHaveAttribute("data-values-side", "left");
		await userEvent.click(sides.getByRole("button", { name: "Previous and Now on the right" }));
		await expect(grid).toHaveAttribute("data-values-side", "right");

		// The table view lists the events with their kind; it has no Previous and Now, so the side toggle is disabled.
		await userEvent.click(within(filters.getByRole("group", { name: "View" })).getByRole("button", { name: "Table" }));
		await expect(sides.getByRole("button", { name: "Previous and Now on the left" })).toBeDisabled();
		const events = within(await canvas.findByRole("table", { name: "Events, newest first." }));
		await expect(events.getAllByText("Critical alert").length).toBeGreaterThan(0);
		// A sideways swipe over the table scrolls back in time too, once the table can't scroll sideways itself.
		const values = canvasElement.querySelector<HTMLElement>("[data-timeline-table]")!;
		values.scrollLeft = 0;
		const firstTime = values.querySelector("tbody th")!.textContent;
		values.dispatchEvent(new WheelEvent("wheel", { deltaX: -2000, bubbles: true, cancelable: true }));
		await userEvent.click(await filters.findByRole("button", { name: "Back to now" }));
		await waitFor(() => expect(values.querySelector("tbody th")!.textContent).toBe(firstTime));
	},
};

/**
 * Live feed, right of the tabs as on Monitoring (Nov 11, 2026, user's call: it left the Patient Header), opens this
 * patient's feed beside the page: a log of everything that happened to her, newest first by day, her earlier alerts
 * included, not only alerts; × closes it.
 */
export const PatientLiveFeed: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		// On a patient's page no Sidebar item is active (Nov 11, 2026, user's call).
		await expect(canvasElement.querySelector("[data-active][aria-current='page']")).toBeNull();
		const button = canvas.getByRole("button", { name: /^Live feed/ });
		await userEvent.click(button);
		const panel = within(await canvas.findByRole("complementary", { name: "Live feed" }));
		await expect(button).toHaveAttribute("aria-expanded", "true");
		const log = within(panel.getByRole("log", { name: "Live feed" }));
		await expect(log.getAllByRole("heading", { level: 3 })[0]).toHaveTextContent("Today");
		// Her history stays (the MAP alert 20 h ago), and it isn't only alerts: care, drips, labs and notes are there too.
		// It fired and was resolved: a line each.
		await expect(log.getByText(/^Low alert: MAP below 65 for 10 min|alert: MAP below 65 for 10 min$/)).toBeInTheDocument();
		await expect(log.getByText(/^Resolved: MAP below 65 for 10 min$/)).toBeInTheDocument();
		const kinds = log.getAllByRole("listitem").map((item) => item.textContent?.split(":")[0]);
		await expect(kinds.some((kind) => kind !== "Alert")).toBe(true);
		await expect(panel.queryByText(/Johnson, Daniel/)).toBeNull();
		// Its filter sits left of ×, as the Messages panel's.
		await expect(panel.getByRole("button", { name: "Filter live feed" })).toBeInTheDocument();
		await userEvent.click(panel.getByRole("button", { name: "Close live feed" }));
		await waitFor(() => expect(canvas.queryByRole("complementary", { name: "Live feed" })).toBeNull());
	},
};

/**
 * The header's alerts button ("2 active alerts") opens the Alerts panel (Nov 9, 2026, user's call): every alert of the
 * patient, the unresolved at the top, then the resolved; × closes it. Every alert stays (Nov 10, 2026, user's call): her
 * earlier ones, from her record's history, are listed with the resolved, grouped by the day they fired ("Yesterday",
 * "Sunday, Nov 8"). Each card's bottom padding matches its sides, 16px (Nov 11, 2026, user's call).
 */
export const ViewAlertsOpensPanel: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		await userEvent.click(canvas.getByRole("button", { name: /^\d+ active alerts?$/ }));
		const panel = within(await canvas.findByRole("complementary", { name: "Alerts" }));
		await expect(panel.getByRole("region", { name: "Alerts" })).toBeInTheDocument();
		await expect(panel.queryByRole("button", { name: /Show resolved/ })).toBeNull();
		// Her history: the MAP alert 20 h ago and the sepsis candidate 52 h ago, under their days.
		await expect(panel.getByRole("heading", { name: "MAP below 65 for 10 min" })).toBeInTheDocument();
		await expect(panel.getByRole("heading", { name: "Lactate 4.1, fever, new infiltrate" })).toBeInTheDocument();
		await expect(panel.getAllByRole("heading", { level: 3 }).some((heading) => /^(Today|Yesterday)$/.test(heading.textContent ?? ""))).toBe(true);
		// Each card: as much room under its last line as beside it (16px), resolved ones included.
		for (const card of panel.getAllByRole("group")) {
			const content = card.lastElementChild as HTMLElement;
			const last = [...content.children].filter((child) => (child as HTMLElement).offsetHeight > 0).at(-1) as HTMLElement;
			const box = card.getBoundingClientRect();
			await expect(Math.round(box.bottom - last.getBoundingClientRect().bottom)).toBe(16);
			await expect(Math.round(last.getBoundingClientRect().left - box.left)).toBe(16);
			// A resolved alert's bar doesn't open it (no maximize icon); an open one's does (Nov 11, 2026, user's call).
			const resolved = /^Resolved/.test(card.firstElementChild?.textContent ?? "") || /Resolved ·/.test(card.textContent ?? "");
			const opens = within(card).queryAllByRole("button", { name: /^Open alert/ });
			if (resolved) await expect(opens).toHaveLength(0);
		}
		await expect(panel.queryAllByRole("button", { name: /^Open alert/ }).length).toBeGreaterThan(0);
		await userEvent.click(panel.getByRole("button", { name: "Close alerts" }));
		await waitFor(() => expect(canvas.queryByRole("complementary", { name: "Alerts" })).toBeNull());
	},
};

/**
 * The brief opens Ask Intercept Live (Nov 6, 2026): clicking it opens the chat about Sarah ("About Miller, Sarah") and
 * asks what's behind the brief. The answer leads with the brief, then her diagnosis, score, alerts, vitals, organ
 * support and flagged labs, then what changed since she was last looked at. Clicked again, it closes the chat.
 */
export const BriefOpensAsk: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		await userEvent.click(within(canvas.getByRole("region", { name: "AI clinical summary" })).getByRole("button", { name: /Ask Intercept Live for more/ }));
		const chat = within(await canvas.findByRole("complementary", { name: "Ask Intercept Live" }));
		await expect(await chat.findByText("Summarize what's behind the brief")).toBeInTheDocument();
		await expect(await chat.findByText(/since you last looked/, {}, { timeout: 10000 })).toBeInTheDocument();
		// Clicked again while the chat is open about her, the brief closes it (Nov 25, 2026, user's call).
		await userEvent.click(within(canvas.getByRole("region", { name: "AI clinical summary" })).getByRole("button", { name: /Close Ask Intercept Live/ }));
		await waitFor(() => expect(canvas.queryByRole("complementary", { name: "Ask Intercept Live" })).toBeNull());
	},
};

/**
 * An Overview key lab opens its trend (Nov 25, 2026, user's call): clicking Sarah's Creatinine tile opens the Labs tab
 * with Creatinine alone on Lab trends, in actual values (the Shift hint under the key lab tiles, no Reset to single test scale view).
 */
export const LabTileOpensTrend: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(await canvas.findByRole("button", { name: "Creatinine, view trend" }));
		await expect(await canvas.findByRole("tab", { name: "Labs", selected: true })).toBeVisible();
		const legend = within(await canvas.findByRole("list", { name: "Tests on the chart" }));
		await expect(await legend.findByRole("button", { name: "Creatinine", pressed: true })).toBeVisible();
		await expect(legend.getByRole("button", { name: "Lactate", pressed: false })).toBeVisible();
		await expect(canvas.getByText(/and click tests to compare their trends/)).toBeVisible();
	},
};

/**
 * The Sidebar's Ask Intercept Live on a patient's page opens the chat about that patient (Nov 6, 2026, user's call): the
 * Miller, Sarah chip over the message box, her avatar leading it (Nov 11, 2026, user's call: in place of "About"),
 * without asking anything for the user.
 */
export const SidebarAskInPatientContext: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		const sidebar = within(canvas.getByRole("navigation", { name: "Main" }));
		await userEvent.click(sidebar.getByRole("button", { name: "Ask Intercept Live" }));
		const chat = within(await canvas.findByRole("complementary", { name: "Ask Intercept Live" }));
		const remove = await chat.findByRole("button", { name: "Remove Miller, Sarah from the chat" });
		await expect(remove.parentElement?.querySelector("[data-slot='avatar']")).not.toBeNull();
		await expect(chat.queryByText("Quick overview")).toBeNull();
	},
};

/**
 * Video consult and Messages (Intercept-Live `219:16129`): the app header's Video consult opens the call in a panel right
 * of the page and rings the bedside (Start notetaker in the panel's header), and turns into a pressed icon that ends the
 * call and closes it. Messages opens the thread with her nurse to its right, the three unread messages in it; its count
 * clears. Its filter narrows the thread by sender and to photos; × closes it.
 */
export const VideoConsultAndMessages: Story = {
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		const actions = within(canvas.getByRole("group", { name: "Patient actions" }));

		await userEvent.click(actions.getByRole("button", { name: "Video consult" }));
		await expect(args.onPatientDetailsAction).toHaveBeenCalledWith("p1", "video-consult");
		const consult = within(await canvas.findByRole("complementary", { name: "Video consult" }));
		await expect(await consult.findByText(/^Calling /)).toBeVisible();
		await expect(consult.getByRole("button", { name: "Start notetaker" })).toBeDisabled();
		await expect(actions.getByRole("button", { name: "Close video consult" })).toHaveAttribute("aria-expanded", "true");

		await userEvent.click(actions.getByRole("button", { name: "Care team chat, 3 unread" }));
		await expect(args.onPatientDetailsAction).toHaveBeenCalledWith("p1", "messages");
		const messages = within(await canvas.findByRole("complementary", { name: "Care team chat" }));
		await expect(within(messages.getByRole("log")).getAllByRole("listitem")).toHaveLength(3);
		await expect(actions.getByRole("button", { name: "Close care team chat" })).toHaveAttribute("aria-expanded", "true");

		// The filter: Photos only leaves none of her nurse's three; Escape closes the menu, not the panel; Show all.
		await userEvent.click(messages.getByRole("button", { name: "Filter messages" }));
		await userEvent.click(await within(document.body).findByRole("menuitemcheckbox", { name: "Photos only" }));
		await expect(await messages.findByText("No messages match the filter")).toBeVisible();
		await userEvent.keyboard("{Escape}");
		await expect(canvas.getByRole("complementary", { name: "Care team chat" })).toBeVisible();
		await userEvent.click(messages.getByRole("button", { name: "Filter messages, filtered" }));
		await userEvent.click(await within(document.body).findByRole("menuitem", { name: "Show all" }));
		await waitFor(() => expect(within(messages.getByRole("log")).getAllByRole("listitem")).toHaveLength(3));

		// Closing both: the messages' ×, then the pressed Video consult, which ends the call.
		await userEvent.click(messages.getByRole("button", { name: "Close care team chat" }));
		await waitFor(() => expect(canvas.queryByRole("complementary", { name: "Care team chat" })).toBeNull());
		await expect(actions.getByRole("button", { name: "Care team chat" })).toBeVisible();
		await userEvent.click(actions.getByRole("button", { name: "Close video consult" }));
		await waitFor(() => expect(canvas.queryByRole("complementary", { name: "Video consult" })).toBeNull());
		await expect(actions.getByRole("button", { name: "Video consult" })).toBeVisible();
	},
};

/**
 * The pathway on the patient's page (Nov 6, 2026): Sarah's open alert suggests a pathway, so her Care plan shows it
 * dashed, "Recommended", with Review pathway (the app header has no Pathway since Nov 9, 2026: it belongs to the alert).
 * Review pathway opens the alert panel's Pathway column as a panel right of the page, in Messages' place (Messages takes
 * it back, the Care plan brings it again), where she can edit a dose, accept or decline as on the alert. Accepting sends the orders for co-signature. × closes it.
 */
export const Pathway: Story = {
	args: {
		alertDetails: sampleAlertDetails({
			alerts: sampleMonitoringAlerts,
			censusPatients: samplePatients,
			monitoringPatients: sampleMonitoringPatients,
			records: samplePatientRecords,
		}),
		onPathwayDecision: fn(),
	},
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		const overviewPlan = within(canvas.getByRole("region", { name: "Care plan" }));
		await expect(overviewPlan.getByText("Recommended")).toBeVisible();
		// The Overview's card has no way into the pathway (Nov 13, 2026); the Care Plan tab's pathway blocks do.
		await expect(overviewPlan.queryByRole("button", { name: /pathway/i })).toBeNull();
		await userEvent.click(canvas.getByRole("tab", { name: "Care Plan" }));
		const plan = within(await canvas.findByRole("tabpanel", { name: "Care Plan" }));
		// Every section starts closed: open the problems' Pathways sections to reach the recommended pathway.
		const openPathways = async () => {
			for (const section of plan.queryAllByRole("button", { name: /^Pathways/ }))
				if (section.getAttribute("aria-expanded") === "false") await userEvent.click(section);
		};
		const reviewPathway = async () => {
			await openPathways();
			return (await plan.findAllByRole("button", { name: "Review pathway" }))[0];
		};

		// A suggested pathway's Review pathway opens the panel. The header has no Pathway: it belongs to the alert (Nov 9, 2026).
		await userEvent.click(await reviewPathway());
		await canvas.findByRole("complementary", { name: "Pathway" });
		const actions = within(canvas.getByRole("group", { name: "Patient actions" }));
		await expect(actions.queryByRole("button", { name: /pathway/i })).toBeNull();

		// Messages takes its place, and the Care plan brings Pathway back.
		await userEvent.click(actions.getByRole("button", { name: "Care team chat, 3 unread" }));
		await waitFor(() => expect(canvas.queryByRole("complementary", { name: "Pathway" })).toBeNull());
		await userEvent.click(await reviewPathway());
		await waitFor(() => expect(canvas.queryByRole("complementary", { name: "Care team chat" })).toBeNull());

		// Accept, as on the alert: the orders go for co-signature.
		const reopened = within(await canvas.findByRole("complementary", { name: "Pathway" }));
		await userEvent.click(await reopened.findByRole("button", { name: "Accept" }));
		// The banner expands in, so it's visible once it has.
		const sent = await reopened.findByText(/^Sent to .* for co-signature/);
		await waitFor(() => expect(sent).toBeVisible());
		await expect(args.onPathwayDecision).toHaveBeenCalled();

		await userEvent.click(reopened.getByRole("button", { name: "Close pathway" }));
		await waitFor(() => expect(canvas.queryByRole("complementary", { name: "Pathway" })).toBeNull());
	},
};

/**
 * The Alerts panel has no View pathway under an open alert's buttons (Nov 10, 2026, user's call, as on the alert
 * panel): the Care plan opens the pathway.
 */
export const AlertPathwayBesideAlerts: Story = {
	args: Pathway.args,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		await userEvent.click(canvas.getByRole("button", { name: /^\d+ active alerts?$/ }));
		const alertsPanel = await canvas.findByRole("complementary", { name: "Alerts" });
		await expect(within(alertsPanel).queryByRole("button", { name: /pathway/i })).toBeNull();
	},
};

/**
 * Three panels at once (Nov 9, 2026, user's call): the video consult, Alerts and Messages, in that order left to right.
 */
export const ThreePanels: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		const actions = within(canvas.getByRole("group", { name: "Patient actions" }));
		await userEvent.click(actions.getByRole("button", { name: "Video consult" }));
		await userEvent.click(actions.getByRole("button", { name: "Care team chat, 3 unread" }));
		await userEvent.click(canvas.getByRole("button", { name: /^\d+ active alerts?$/ }));
		const consult = await canvas.findByRole("complementary", { name: "Video consult" });
		const alerts = await canvas.findByRole("complementary", { name: "Alerts" });
		const messages = await canvas.findByRole("complementary", { name: "Care team chat" });
		await waitFor(() => {
			expect(consult.getBoundingClientRect().left).toBeLessThan(alerts.getBoundingClientRect().left);
			expect(alerts.getBoundingClientRect().left).toBeLessThan(messages.getBoundingClientRect().left);
		});
	},
};

/** The breadcrumb's back link returns to the Census as it was (PRD PDP-AC-04). */
export const BackToCensus: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		const breadcrumb = within(canvas.getByRole("navigation", { name: "Breadcrumb" }));
		await userEvent.click(breadcrumb.getByRole("button", { name: "Patients" }));
		// Patients glides back in.
		const title = await canvas.findByRole("heading", { level: 1, name: /patients$/ });
		await waitFor(() => expect(title).toBeVisible());
	},
};

/**
 * Scrolling (PRD Patient details PDP-016): the app header scrolls with the page, so scrolling down takes it out of
 * view, and the Patient Header and the tabs stick to the top of the canvas as one row, with a shadow. Scrolling on, the
 * full Patient Header crossfades into the minimized one, the tabs right under it, and the content follows them up with
 * no gap. Back at the top, everything is in its place,
 * full size, no shadow.
 */
export const ScrollHidesAppHeader: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		const appHeader = canvasElement.querySelector<HTMLElement>("[data-slot='app-header']")!;
		const tabs = canvas.getByRole("tablist", { name: "Patient sections" });
		const tabsRow = tabs.parentElement!;
		const row = tabsRow.parentElement!;
		const panel = canvas.getByRole("tabpanel");
		const scroller = scrollContainerOf(row);
		const offset = (element: HTMLElement) =>
			element.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
		const inPage = (element: HTMLElement) => Math.round(offset(element) + scroller.scrollTop);
		const scrollTo = async (top: number) => {
			scroller.scrollTop = top;
			scroller.dispatchEvent(new Event("scroll"));
		};
		const headers = () => [...canvasElement.querySelectorAll<HTMLElement>("[data-slot='patient-header']")];
		const shown = () => headers().filter((header) => !header.closest("[aria-hidden='true']"));
		await expect(shown()).toHaveLength(1);
		await expect(shown()[0]).toHaveAttribute("data-variant", "default");
		const contentAt = inPage(panel);

		// Down past the sticking point: the app header is gone, the row at the top with the shadow, the minimized header
		// shown (the full one faded out and inert), the tabs right under it.
		await scrollTo(200);
		await scrollTo(400);
		await waitFor(() => expect(appHeader.getBoundingClientRect().bottom).toBeLessThanOrEqual(scroller.getBoundingClientRect().top + 1));
		await waitFor(() => expect(Math.abs(offset(row))).toBeLessThan(1));
		await waitFor(() => expect(shown()[0]).toHaveAttribute("data-variant", "minimized"));
		await expect(shown()).toHaveLength(1);
		const minimized = shown()[0];
		await waitFor(() => expect(Math.abs(tabs.getBoundingClientRect().top - minimized.getBoundingClientRect().bottom)).toBeLessThan(2));
		await expect(tabsRow).toHaveClass("shadow-sm");
		await expect(appHeader).not.toHaveClass("shadow-sm");
		// Just past the sticking point, the content follows the minimized header up: right under the tabs, no gap.
		const stickAt = inPage(row.previousElementSibling as HTMLElement);
		await scrollTo(stickAt + 1);
		await waitFor(() => expect(Math.abs(panel.getBoundingClientRect().top - tabsRow.getBoundingClientRect().bottom)).toBeLessThan(2));

		// Back at the top: everything in its place, full size, no shadow.
		await scrollTo(0);
		await waitFor(() => expect(tabsRow).toHaveClass("shadow-none"));
		await waitFor(() => expect(shown()[0]).toHaveAttribute("data-variant", "default"));
		await waitFor(() => expect(Math.abs(offset(appHeader))).toBeLessThan(1));
		await waitFor(() => expect(inPage(panel)).toBe(contentAt));
	},
};

/**
 * Another tab starts at its top: with the page scrolled down the Overview, Labs opens from its start, the page back at
 * the top with the app header and the full Patient Header, not at the Overview's scroll position.
 */
export const TabStartsAtTop: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		const appHeader = canvasElement.querySelector<HTMLElement>("[data-slot='app-header']")!;
		const row = canvas.getByRole("tablist", { name: "Patient sections" }).parentElement!.parentElement!;
		const scroller = scrollContainerOf(row);
		const shownHeader = () =>
			[...canvasElement.querySelectorAll<HTMLElement>("[data-slot='patient-header']")].find((header) => !header.closest("[aria-hidden='true']"))!;
		for (const top of [200, 500, 900]) {
			scroller.scrollTop = top;
			scroller.dispatchEvent(new Event("scroll"));
		}
		await waitFor(() => expect(shownHeader()).toHaveAttribute("data-variant", "minimized"));
		const before = scroller.scrollTop;

		await expect(before).toBeGreaterThan(0);

		await userEvent.click(canvas.getByRole("tab", { name: "Labs" }));
		await expect(scroller.scrollTop).toBe(0);
		await waitFor(() => expect(shownHeader()).toHaveAttribute("data-variant", "default"));
		await waitFor(() => expect(Math.abs(appHeader.getBoundingClientRect().top - scroller.getBoundingClientRect().top)).toBeLessThan(1));
		// The tab's content starts right under the header row, nothing of it hidden.
		const panel = canvas.getByRole("tabpanel", { name: "Labs" });
		await waitFor(() => expect(panel.getBoundingClientRect().top).toBeGreaterThanOrEqual(row.getBoundingClientRect().bottom - 1));
	},
};

/**
 * A family update from Margaret Hayes's page (PRD Family update FAM-020, FAM-021, FAM-030, FAM-040): + › Update family
 * opens the panel right of the page, Karen Hayes's message above it ("How is Mom doing?"), and Intercept Live drafts the
 * reply to her; the clinician changes it and sends it. "Sent to Karen Hayes", edited by you; nothing went out before
 * Send update, and the message moves to History, answered.
 */
export const FamilyUpdateOnPage: Story = {
	args: {
		defaultPatient: { id: "p15", list: censusOrder },
		familyUpdates: sampleFamilyUpdates,
	},
	beforeEach: () => resetFamilyUpdates(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		await userEvent.click(canvas.getByRole("button", { name: "Create" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "Update family" }));
		const heading = await canvas.findByRole("heading", { name: "Family update" });
		await waitFor(() => expect(heading).toHaveFocus());
		const panel = within(canvasElement.querySelector<HTMLElement>("#patient-family-update")!);
		await expect(panel.getByText("Karen Hayes · Daughter")).toBeVisible();

		// Her daughter's message waits above the draft, which reads as the reply, to her and not to her brothers (FAM-021).
		await expect(panel.getByText(/^How is Mom doing\?/)).toBeVisible();
		// The draft arrives; nothing is sent until Send update (FAM-001).
		const field = await panel.findByRole("textbox", { name: "Reply to Karen Hayes" }, { timeout: 4000 });
		await expect((field as HTMLTextAreaElement).value).toMatch(/^Hi, this is Dr\. Joanna Smith/);
		await userEvent.type(field, " Thank you for checking in.");
		await expect(panel.getByText("Drafted by Intercept from the chart, edited by you.")).toBeVisible();
		await userEvent.click(panel.getByRole("button", { name: "Send update" }));

		await waitFor(() => expect(panel.getByText(/^Sent to Karen Hayes · /)).toBeVisible(), { timeout: 4000 });
		await expect(panel.getByText(/Edited by you · Not opened yet/)).toBeVisible();
		await expect(panel.queryByRole("button", { name: "Send update" })).toBeNull();
		await expect(within(panel.getByRole("region", { name: "History" })).getByText(/Answered .* by Joanna Smith$/)).toBeVisible();
	},
};

/** Don't send asks why, sends nothing and keeps the draft as Not sent with its reason (FAM-040, FAM-AC-04). */
export const FamilyUpdateNotSent: Story = {
	args: {
		defaultPatient: { id: "p15", list: censusOrder },
		familyUpdates: sampleFamilyUpdates,
	},
	beforeEach: () => resetFamilyUpdates(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		await userEvent.click(canvas.getByRole("button", { name: "Create" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "Update family" }));
		const panel = within(await waitFor(() => canvasElement.querySelector<HTMLElement>("#patient-family-update")!));
		await panel.findByRole("textbox", { name: "Reply to Karen Hayes" }, { timeout: 4000 });
		await userEvent.click(panel.getByRole("button", { name: "Don't send" }));
		await userEvent.click(panel.getByRole("radio", { name: "Family already updated" }));
		await userEvent.click(panel.getByRole("button", { name: "Don't send" }));
		await expect(panel.getByText("Not sent · Family already updated")).toBeVisible();
		await expect(panel.queryByRole("textbox", { name: "Reply to Karen Hayes" })).toBeNull();
		// Not sending leaves her message open: Reply starts the next.
		await expect(panel.getByRole("button", { name: "Reply" })).toBeVisible();
	},
};

/**
 * Couldn't send, then the Live feed (FAM-041, FAM-004, FAM-AC-08): with Prototype › Texts fail to send on, Send update
 * fails: "Couldn't send the update. Try again.", the draft kept. With it off, Try again sends, and the patient's Live
 * feed has the line: "Family update sent to Karen Hayes", "Joanna Smith · Sent as drafted".
 */
export const FamilyUpdateCouldntSend: Story = {
	args: {
		defaultPatient: { id: "p15", list: censusOrder },
		familyUpdates: sampleFamilyUpdates,
	},
	beforeEach: () => {
		resetFamilyUpdates();
		setFamilyTextsFail(true);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		await userEvent.click(canvas.getByRole("button", { name: "Create" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "Update family" }));
		const panel = within(await waitFor(() => canvasElement.querySelector<HTMLElement>("#patient-family-update")!));
		const field = await panel.findByRole("textbox", { name: "Reply to Karen Hayes" }, { timeout: 4000 });
		const text = (field as HTMLTextAreaElement).value;
		await userEvent.click(panel.getByRole("button", { name: "Send update" }));
		await expect(await panel.findByRole("alert")).toHaveTextContent("Couldn't send the update. Try again.");
		await expect(panel.getByRole("textbox", { name: "Reply to Karen Hayes" })).toHaveValue(text);

		setFamilyTextsFail(false);
		await userEvent.click(panel.getByRole("button", { name: "Try again" }));
		await expect(await panel.findByText(/^Sent to Karen Hayes · /)).toBeVisible();
		await expect(panel.queryByRole("alert")).toBeNull();

		await userEvent.click(canvas.getByRole("button", { name: /^Live feed/ }));
		const feed = within(await canvas.findByRole("complementary", { name: "Live feed" }));
		const log = within(feed.getByRole("log", { name: "Live feed" }));
		await expect(log.getByText("Family update sent to Karen Hayes")).toBeVisible();
		await expect(log.getByText("Joanna Smith · Sent as drafted")).toBeVisible();
	},
};

/**
 * The header's Family updates (intercept.ds `app-header` `1169:318`): after Care team chat, it opens the family update
 * panel and is pressed while it's open ("Close family updates"), closing it again. Opened after an update was sent, it
 * shows that update and its History, with no new draft until New update.
 */
export const FamilyUpdatesHeaderButton: Story = {
	args: {
		defaultPatient: { id: "p15", list: censusOrder },
		familyUpdates: sampleFamilyUpdates,
	},
	beforeEach: () => resetFamilyUpdates(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		const actions = within(canvas.getByRole("group", { name: "Patient actions" }));
		const names = actions.getAllByRole("button").map((button) => button.getAttribute("aria-label") ?? button.textContent);
		await expect(names.indexOf("Family updates")).toBe(names.findIndex((name) => name?.startsWith("Care team chat")) + 1);
		await userEvent.click(actions.getByRole("button", { name: "Family updates" }));
		const panel = within(await waitFor(() => canvasElement.querySelector<HTMLElement>("#patient-family-update")!));
		await panel.findByRole("textbox", { name: "Reply to Karen Hayes" }, { timeout: 4000 });
		await userEvent.click(panel.getByRole("button", { name: "Send update" }));
		await expect(await panel.findByText(/^Sent to Karen Hayes · /)).toBeVisible();

		const close = actions.getByRole("button", { name: "Close family updates" });
		await expect(close).toHaveAttribute("aria-expanded", "true");
		await userEvent.click(close);
		await waitFor(() => expect(actions.getByRole("button", { name: "Family updates" })).toHaveAttribute("aria-expanded", "false"));
		// Opened again: the update sent, not a new draft.
		await userEvent.click(actions.getByRole("button", { name: "Family updates" }));
		await expect(await panel.findByText(/^Sent to Karen Hayes · /)).toBeVisible();
		await expect(panel.queryByRole("textbox")).toBeNull();
		await expect(panel.getByRole("button", { name: "New update" })).toBeVisible();
	},
};

/**
 * Michael Wilson, with no family contact on record: the panel says so, with nothing to send (FAM-010, FAM-AC-05).
 */
export const FamilyUpdateNoContact: Story = {
	args: {
		defaultPatient: { id: "p8", list: censusOrder },
		familyUpdates: sampleFamilyUpdates,
	},
	beforeEach: () => resetFamilyUpdates(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		await canvas.findByRole("heading", { level: 1 });
		await userEvent.click(canvas.getByRole("button", { name: "Create" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "Update family" }));
		const panel = within(await waitFor(() => canvasElement.querySelector<HTMLElement>("#patient-family-update")!));
		await expect(await panel.findByText("No family contact on record.")).toBeVisible();
		await expect(panel.queryByRole("button", { name: "Send update" })).toBeNull();
	},
};

/**
 * The Overview's Family contact card (FAM-011): Karen Hayes from the hospital's record, read only, with where the latest
 * update stands. Its Update family opens the same panel as + › Update family, and once the update is sent the card says
 * so.
 */
export const FamilyContactOnOverview: Story = {
	args: {
		defaultPatient: { id: "p15", list: censusOrder },
		familyUpdates: sampleFamilyUpdates,
	},
	beforeEach: () => resetFamilyUpdates(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const card = within(await canvas.findByRole("region", { name: "Family contact" }));
		await expect(card.getByText("Karen Hayes")).toBeVisible();
		await expect(card.getByText(/\(402\) 555-0137 · English/)).toBeVisible();
		await expect(card.getByText("None sent yet")).toBeVisible();
		await expect(card.getByText(/record$/)).toBeVisible();

		await userEvent.click(card.getByRole("button", { name: "Update family" }));
		const panel = within(await waitFor(() => canvasElement.querySelector<HTMLElement>("#patient-family-update")!));
		await userEvent.click(await panel.findByRole("button", { name: "Send update" }, { timeout: 4000 }));
		await waitFor(() => expect(card.getByText(/^Sent .* · Not opened yet$/)).toBeVisible(), { timeout: 4000 });
	},
};

/**
 * The Family contact card's "+" (FAM-011): the Chart's Add dialog, the contact joining the card marked Added in
 * Intercept, and the same card on the Chart tab showing it too. The family update then offers everyone, James Anderson's
 * four on the record and the one added, each picked. No two share an avatar color, and each keeps theirs in all three.
 */
export const FamilyContactAdded: Story = {
	args: {
		defaultPatient: { id: "p6", list: censusOrder },
		familyUpdates: sampleFamilyUpdates,
	},
	beforeEach: () => resetFamilyUpdates(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		const overviewCard = await canvas.findByRole("region", { name: "Family contact" });
		const card = within(overviewCard);
		const tones = (root: HTMLElement) =>
			[...root.querySelectorAll<HTMLElement>("[data-slot=avatar-fallback]")].map((avatar) => avatar.dataset.tone);
		const recordTones = tones(overviewCard);
		await expect(new Set(recordTones).size).toBe(4);
		await userEvent.click(card.getByRole("button", { name: "Add family contact" }));
		const dialog = within(await body.findByRole("dialog", { name: "Add family contact" }));
		await userEvent.type(dialog.getByLabelText("Name"), "Ruth Anderson");
		await userEvent.type(dialog.getByLabelText("Relationship"), "Sister");
		await userEvent.type(dialog.getByLabelText("Mobile"), "(308) 555-0128");
		await userEvent.click(dialog.getByRole("button", { name: "Add" }));
		await waitFor(() => expect(card.getByText("Ruth Anderson")).toBeVisible());
		await expect(card.getByText("Added in Intercept")).toBeVisible();
		const familyTones = tones(overviewCard);
		await expect(new Set(familyTones).size).toBe(5);
		await expect(familyTones.slice(0, 4)).toEqual(recordTones);

		// The dialog hides the page from assistive tech until it has closed.
		await userEvent.click(await canvas.findByRole("tab", { name: "Chart" }));
		const chartRegion = await canvas.findByRole("region", { name: "Family contact" });
		const chartCard = within(chartRegion);
		await expect(chartCard.getByText("Mark Anderson")).toBeVisible();
		await expect(tones(chartRegion)).toEqual(familyTones);
		await expect(chartCard.getByText("Ruth Anderson")).toBeVisible();
		await expect(chartCard.getByRole("button", { name: "Add family contact" })).toBeVisible();

		await userEvent.click(chartCard.getByRole("button", { name: "Update family" }));
		const panel = within(await waitFor(() => canvasElement.querySelector<HTMLElement>("#patient-family-update")!));
		const to = await panel.findByRole("button", { name: "To All 5 family members" });
		await userEvent.click(to);
		await expect(await body.findByRole("menuitemcheckbox", { name: /^Mark Anderson/ })).toBeChecked();
		await expect(body.getByRole("menuitemcheckbox", { name: /^Ruth Anderson/ })).toBeChecked();
		// All 5 family members leads the list with a neutral avatar, and Add family member ends it with another.
		await expect(tones(body.getByRole("menu")).filter((tone) => tone !== "none")).toEqual(familyTones);

		// Added from To's own list (FAM-030): the same form, the new person picked, and on the Chart's card too.
		await userEvent.click(body.getByRole("menuitem", { name: "Add family member" }));
		const second = within(await body.findByRole("dialog", { name: "Add family contact" }));
		await userEvent.type(second.getByLabelText("Name"), "Neil Anderson");
		await userEvent.type(second.getByLabelText("Relationship"), "Nephew");
		await userEvent.type(second.getByLabelText("Mobile"), "(308) 555-0129");
		await userEvent.click(second.getByRole("button", { name: "Add" }));
		await waitFor(() => expect(to).toHaveTextContent("All 6 family members"));
		await waitFor(() => expect(to).toHaveFocus());
		await expect(chartCard.getByText("Neil Anderson")).toBeInTheDocument();
	},
};

/**
 * The Medications tab's filter bar (PRD Medications, "Finding a medication"): a chip per group with its count, one on at a
 * time; a picked chip clicked again goes back to All. The search narrows every group by name.
 */
export const MedicationFilters: Story = {
	args: { defaultPatient: { id: "p6", list: censusOrder } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(await canvas.findByRole("tab", { name: "Medications" }));
		const bar = within(await canvas.findByRole("group", { name: "Medication filters" }));
		const all = bar.getByRole("button", { name: /^All/ });
		const scheduled = bar.getByRole("button", { name: /^Scheduled/ });
		await expect(all).toHaveAttribute("aria-pressed", "true");

		await userEvent.click(scheduled);
		await expect(all).toHaveAttribute("aria-pressed", "false");
		await expect(canvas.getByRole("heading", { name: "Scheduled" })).toBeVisible();
		await expect(canvas.queryByRole("heading", { name: "As needed" })).toBeNull();
		const grid = within(canvas.getByRole("region", { name: "Scheduled" }));
		await expect(grid.getAllByRole("columnheader").map((head) => head.textContent)).toEqual([
			"Medication",
			"Dose · route",
			"Frequency",
			"Last given",
			"Next due",
			"Source",
		]);
		await userEvent.click(scheduled);
		await expect(all).toHaveAttribute("aria-pressed", "true");
		await expect(canvas.getByRole("heading", { name: "As needed" })).toBeVisible();

		await userEvent.type(bar.getByRole("searchbox", { name: "Search medications" }), "levodopa");
		await waitFor(() => expect(canvas.queryByRole("heading", { name: "Continuous infusions" })).toBeNull());
		await expect(canvas.getByText("Carbidopa-levodopa")).toBeVisible();
	},
};

const openOrders = async (canvasElement: HTMLElement) => {
	const canvas = within(canvasElement);
	await userEvent.click(await canvas.findByRole("tab", { name: "Orders" }));
	return {
		canvas,
		recommendations: within(await canvas.findByRole("region", { name: "Recommendations" })),
		active: within(await canvas.findByRole("region", { name: "Active orders" })),
	};
};
const cardOf = (region: ReturnType<typeof within>, title: string) =>
	within(region.getByRole("heading", { level: 3, name: title }).closest("li") as HTMLElement);

/**
 * A care pathway's order set in Orders before anyone decides it (PRD Orders, "Care pathways from an alert"; DU-23): its
 * orders one by one with the values behind them, its source and who co-signs it. Review pathway opens the same Pathway
 * panel as the Care Plan tab.
 */
export const SuggestedOrderSet: Story = {
	args: { ...Pathway.args },
	play: async ({ canvasElement }) => {
		const { canvas, recommendations } = await openOrders(canvasElement);
		const [orders] = recommendations.getAllByRole("list", { name: /^Orders in / });
		await expect(within(orders).getAllByRole("listitem").length).toBeGreaterThan(1);
		await userEvent.click(recommendations.getAllByRole("button", { name: "Review pathway" })[0]);
		const panel = within(await canvas.findByRole("complementary", { name: "Pathway" }));
		await expect(await panel.findByRole("button", { name: "Accept" })).toBeInTheDocument();
	},
};

/**
 * What happens after Accept (PRD Order entry ORE-014): the order goes to the hospital's physician, named before and
 * after, and once they sign it's an active order. The decision is kept when the clinician leaves the tab.
 */
export const AcceptedOrderBecomesActive: Story = {
	play: async ({ canvasElement }) => {
		const { canvas, recommendations, active } = await openOrders(canvasElement);
		const card = cardOf(recommendations, "Repeat lactate");
		await expect(card.getByText("Goes to Laura Mitchell for signature in Meditech")).toBeVisible();
		await userEvent.click(card.getByRole("button", { name: "Accept" }));
		await expect(await recommendations.findByText(/^Sent to Laura Mitchell for signature · /)).toBeVisible();
		await expect(active.queryByText("Repeat lactate")).toBeNull();
		await userEvent.click(canvas.getByRole("tab", { name: "Overview" }));
		const reopened = await openOrders(canvasElement);
		// Other orders of this patient are signed already: the active order says this one is.
		await expect(await reopened.active.findByText("Repeat lactate", undefined, { timeout: 8000 })).toBeVisible();
		const addressed = within(reopened.recommendations.getByText("Repeat lactate").closest("li") as HTMLElement);
		await expect(addressed.getByText(/^Signed in Meditech by Laura Mitchell · /)).toBeVisible();
		await expect(reopened.active.getByText("Joanna Smith, co-signed by Laura Mitchell")).toBeVisible();
	},
};

/**
 * Signed in as the hub's APP (PRD Orders PDR-062): an order that needs supervision says who co-signs it before Accept and
 * route, then waits for them, and isn't active meanwhile.
 */
export const AppRoutesForCosignature: Story = {
	args: { user: sampleAppUser },
	play: async ({ canvasElement }) => {
		const { recommendations, active } = await openOrders(canvasElement);
		const card = cardOf(recommendations, "Repeat lactate");
		await expect(card.getByText(/^Needs co-signature by Joanna Smith/)).toBeVisible();
		await userEvent.click(card.getByRole("button", { name: "Accept and route" }));
		await expect(await recommendations.findByText("Waiting for Joanna Smith to co-sign")).toBeVisible();
		await expect(recommendations.getByText("Awaiting co-signature")).toBeVisible();
		await expect(active.queryByText("Repeat lactate")).toBeNull();
	},
};

/**
 * The other side of it: James Turner, APP, accepted Emily Carter's potassium, and it waits for Joanna Smith first in the
 * tab, with its evidence. Co-sign sends it to the hospital's physician, as her own orders go.
 */
export const CosignAnAppsOrder: Story = {
	args: { defaultPatient: { id: "p5", list: censusOrder } },
	play: async ({ canvasElement }) => {
		const { recommendations, active } = await openOrders(canvasElement);
		await expect(recommendations.getByText("1 to co-sign")).toBeVisible();
		const card = cardOf(recommendations, "Potassium chloride 40 mEq IV");
		await expect(card.getByText(/^Accepted by James Turner, APP, at /)).toBeVisible();
		await userEvent.click(card.getByRole("button", { name: "Co-sign" }));
		await expect(await recommendations.findByText(/^Co-signed by you · /)).toBeVisible();
		await waitFor(() => expect(active.getByText("James Turner, co-signed by Joanna Smith")).toBeVisible(), { timeout: 8000 });
	},
};

/** Declined at the co-signature, with a reason: who had accepted it stays on record, and it never becomes an order. */
export const DeclineAnAppsOrder: Story = {
	args: { defaultPatient: { id: "p5", list: censusOrder } },
	play: async ({ canvasElement }) => {
		const { recommendations, active } = await openOrders(canvasElement);
		const card = cardOf(recommendations, "Potassium chloride 40 mEq IV");
		await userEvent.click(card.getByRole("button", { name: "Decline" }));
		await expect(card.getByRole("button", { name: "Decline order" })).toBeDisabled();
		await userEvent.type(card.getByRole("textbox", { name: "Why decline?" }), "Recheck potassium first");
		await userEvent.click(card.getByRole("button", { name: "Decline order" }));
		await expect(await recommendations.findByText(/^Declined by you · /)).toBeVisible();
		await expect(recommendations.getByText(/^Accepted by James Turner · /)).toBeVisible();
		await expect(active.queryByText("Potassium chloride 40 mEq IV")).toBeNull();
	},
};

/**
 * The Orders tab's filter bar (PRD Orders, "Finding an order"): a chip per type the patient has, one on at a time; a picked
 * chip clicked again goes back to All. The search narrows the active orders by name and details, and leaves the
 * recommendations alone.
 */
export const OrderFilters: Story = {
	args: { defaultPatient: { id: "p14", list: censusOrder } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(await canvas.findByRole("tab", { name: "Orders" }));
		const active = within(await canvas.findByRole("region", { name: "Active orders" }));
		// Status right after the order.
		await expect(active.getAllByRole("columnheader").map((head) => head.textContent)).toEqual([
			"Order",
			"Status",
			"Details",
			"Ordered by",
			"Ordered",
		]);
		const bar = within(active.getByRole("group", { name: "Active order filters" }));
		const all = bar.getByRole("button", { name: /^All/ });
		const labs = bar.getByRole("button", { name: /^Labs/ });
		await expect(all).toHaveAttribute("aria-pressed", "true");
		// No imaging ordered, so no chip for it.
		await expect(bar.queryByRole("button", { name: /^Imaging/ })).toBeNull();

		await userEvent.click(labs);
		await expect(all).toHaveAttribute("aria-pressed", "false");
		await expect(active.getByRole("rowheader", { name: "Labs" })).toBeVisible();
		await expect(active.queryByRole("rowheader", { name: "Medications" })).toBeNull();
		await userEvent.click(labs);
		await expect(all).toHaveAttribute("aria-pressed", "true");
		await expect(active.getByRole("rowheader", { name: "Medications" })).toBeVisible();

		const search = bar.getByRole("searchbox", { name: "Search orders" });
		await userEvent.type(search, "apixaban");
		await waitFor(() => expect(active.queryByRole("rowheader", { name: "Labs" })).toBeNull());
		await expect(active.getByText("Apixaban")).toBeVisible();
		await expect(canvas.getByRole("region", { name: "Recommendations" })).toBeVisible();
		await userEvent.type(search, "xyz");
		await expect(await active.findByText("No orders match “apixabanxyz”.")).toBeVisible();
	},
};

/**
 * Michael Wilson, with no family contact on record: the card says so, with no Update family until one is added in
 * Intercept; the update then goes to that contact (FAM-011).
 */
export const FamilyContactNone: Story = {
	args: {
		defaultPatient: { id: "p8", list: censusOrder },
		familyUpdates: sampleFamilyUpdates,
	},
	beforeEach: () => resetFamilyUpdates(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const card = within(await canvas.findByRole("region", { name: "Family contact" }));
		await expect(card.getByText(/^No family contact on record\./)).toBeVisible();
		await expect(card.queryByRole("button", { name: "Update family" })).toBeNull();

		const body = within(document.body);
		await userEvent.click(card.getByRole("button", { name: "Add family contact" }));
		const dialog = within(await body.findByRole("dialog", { name: "Add family contact" }));
		await userEvent.type(dialog.getByLabelText("Name"), "Tina Wilson");
		await userEvent.type(dialog.getByLabelText("Relationship"), "Sister");
		await userEvent.type(dialog.getByLabelText("Mobile"), "(308) 555-0124");
		await userEvent.click(dialog.getByRole("button", { name: "Add" }));
		await waitFor(() => expect(card.getByText("None sent yet")).toBeVisible());

		await userEvent.click(await canvas.findByRole("button", { name: "Update family" }));
		const panel = within(await waitFor(() => canvasElement.querySelector<HTMLElement>("#patient-family-update")!));
		await expect(await panel.findByText("Tina Wilson · Sister")).toBeVisible();
		// No draft for Michael Wilson (FAM-OD-01): the clinician writes it.
		await userEvent.type(await panel.findByRole("textbox", { name: "Update to Tina Wilson" }, { timeout: 4000 }), "Your brother is resting.");
		await userEvent.click(panel.getByRole("button", { name: "Send update" }));
		await waitFor(() => expect(panel.getByText(/^Sent to Tina Wilson · /)).toBeVisible(), { timeout: 4000 });
	},
};

/**
 * A specialist consult from the patient's page (PRD Specialty Care Access SCA-010, SCA-060, SCA-064): + › Request
 * specialist opens the form; once Thomas Garrison, MD accepts, the panel turns into the Specialist consult card. Closed,
 * the consult leads the Overview's cards and its steps reach the Live feed; its row opens the card again.
 */
export const SpecialistConsultOnPage: Story = {
	args: {
		defaultPatient: { id: "p15", list: censusOrder },
		specialistRequests: sampleSpecialistRequests,
	},
	beforeEach: () => resetSpecialistRequests(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		// No consult yet: no card on the Overview.
		await expect(canvas.queryByRole("region", { name: "Specialist consult" })).toBeNull();

		await userEvent.click(canvas.getByRole("button", { name: "Create" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "Request specialist" }));
		// The panel focuses its heading once it has slid open; wait for it, so typing isn't interrupted.
		const heading = await canvas.findByRole("heading", { name: "Request specialist" });
		await waitFor(() => expect(heading).toHaveFocus());
		await userEvent.click(canvas.getByRole("combobox", { name: "Specialty" }));
		await userEvent.click(await body.findByRole("option", { name: /Cardiology/ }));
		await userEvent.type(canvas.getByRole("textbox", { name: "Question for the specialist" }), "Diuretic plan overnight?");
		await userEvent.click(canvas.getByRole("button", { name: /^Send to / }));

		const panel = canvasElement.querySelector<HTMLElement>("#patient-specialist-consult")!;
		// While the offer is out, the panel follows it; once he accepts, it's the consult's card.
		await waitFor(() => expect(within(panel).getByRole("heading", { name: "Specialist consult" })).toBeVisible());
		await waitFor(() => expect(within(panel).getByText("Accepted")).toBeVisible(), { timeout: 6000 });
		await expect(within(panel).getByRole("heading", { name: /^Cardiology/ })).toBeVisible();
		await expect(within(panel).getByText("Thomas Garrison, MD")).toBeVisible();
		await expect(within(panel).getByText("Requested by you", { exact: false })).toBeVisible();

		// Closed, it leads the Overview's cards and the Live feed has its latest step; its row opens it again.
		await userEvent.click(within(panel).getByRole("button", { name: "Close specialist consult" }));
		const card = await canvas.findByRole("region", { name: "Specialist consult" });
		const row = within(card).getByRole("button", { name: /Cardiology/ });
		await expect(row).toHaveTextContent("Thomas Garrison, MD");
		await expect(canvas.getByText(/Cardiology consult: Thomas Garrison, MD accepted/)).toBeVisible();
		await userEvent.click(row);
		await waitFor(() => expect(within(canvasElement.querySelector<HTMLElement>("#patient-specialist-consult")!).getByText("Thomas Garrison, MD")).toBeVisible());
	},
};

/**
 * The video consult with the specialist (PRD Specialty Care Access SCA-040, SCA-041): once he accepts, the card's Start
 * video consult opens the page's Video consult, ringing the bedside, and adds him to the call: "Joining…", then in the
 * call, the consult "In session". Ending the call ends the session, and the card can start another.
 */
export const SpecialistVideoConsult: Story = {
	args: {
		defaultPatient: { id: "p15", list: censusOrder },
		specialistRequests: sampleSpecialistRequests,
	},
	beforeEach: () => resetSpecialistRequests(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		await userEvent.click(canvas.getByRole("button", { name: "Create" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "Request specialist" }));
		const heading = await canvas.findByRole("heading", { name: "Request specialist" });
		await waitFor(() => expect(heading).toHaveFocus());
		await userEvent.click(canvas.getByRole("combobox", { name: "Specialty" }));
		await userEvent.click(await body.findByRole("option", { name: /Cardiology/ }));
		await userEvent.type(canvas.getByRole("textbox", { name: "Question for the specialist" }), "Diuretic plan overnight?");
		await userEvent.click(canvas.getByRole("button", { name: /^Send to / }));

		const panel = () => within(canvasElement.querySelector<HTMLElement>("#patient-specialist-consult")!);
		await waitFor(() => expect(panel().getByText("Accepted")).toBeVisible(), { timeout: 6000 });
		await userEvent.click(panel().getByRole("button", { name: "Start video consult" }));

		// The call opens, ringing the bedside, with the specialist on his way in.
		const call = () => within(canvasElement.querySelector<HTMLElement>("#patient-video-consult")!);
		await waitFor(() => expect(call().getByRole("region", { name: "Video consult" })).toBeVisible());
		await waitFor(() => expect(panel().getByText("Thomas Garrison, MD is joining the video consult")).toBeVisible());
		// In: the card says so and the consult is In session.
		await waitFor(() => expect(panel().getByText("In video consult")).toBeVisible(), { timeout: 6000 });
		await expect(panel().getByText("In session")).toBeVisible();
		await waitFor(() => expect(call().getByRole("img", { name: "Thomas Garrison, MD, Cardiology" })).toBeVisible(), { timeout: 6000 });

		// Ending the call ends the session: Accepted again, and the card can start another.
		await userEvent.click(call().getByRole("button", { name: "End" }));
		await waitFor(() => expect(panel().getByRole("button", { name: "Start video consult" })).toBeVisible());
		await expect(panel().getByText("Accepted")).toBeVisible();
	},
};

/**
 * A recommendation back from the specialist (PRD Specialty Care Access SCA-050 to SCA-054): once the video consult ends,
 * Thomas Garrison, MD delivers recommendation 1 (the prototype's simulated delivery, the AI Notetaker's draft), and the
 * card shows it, Delivered. Close consult says which suggestions are left; Decide in Orders opens Orders, where each is a
 * recommendation marked "Recommended by Thomas Garrison, MD, Cardiology". With all four accepted, the signed note is in
 * Notes and the consult closes.
 */
export const SpecialistRecommendationToOrders: Story = {
	args: {
		defaultPatient: { id: "p15", list: censusOrder },
		specialistRequests: sampleSpecialistRequests,
	},
	beforeEach: () => resetSpecialistRequests(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		await userEvent.click(canvas.getByRole("button", { name: "Create" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "Request specialist" }));
		const heading = await canvas.findByRole("heading", { name: "Request specialist" });
		await waitFor(() => expect(heading).toHaveFocus());
		await userEvent.click(canvas.getByRole("combobox", { name: "Specialty" }));
		await userEvent.click(await body.findByRole("option", { name: /Cardiology/ }));
		await userEvent.type(canvas.getByRole("textbox", { name: "Question for the specialist" }), "Diuretic plan overnight?");
		await userEvent.click(canvas.getByRole("button", { name: /^Send to / }));

		const panel = () => within(canvasElement.querySelector<HTMLElement>("#patient-specialist-consult")!);
		const call = () => within(canvasElement.querySelector<HTMLElement>("#patient-video-consult")!);
		await waitFor(() => expect(panel().getByText("Accepted")).toBeVisible(), { timeout: 6000 });
		await userEvent.click(panel().getByRole("button", { name: "Start video consult" }));
		await waitFor(() => expect(panel().getByText("In video consult")).toBeVisible(), { timeout: 6000 });
		await waitFor(() => expect(call().getByRole("img", { name: "Thomas Garrison, MD, Cardiology" })).toBeVisible(), { timeout: 6000 });
		await userEvent.click(await call().findByRole("button", { name: "End" }, { timeout: 6000 }));

		// The recommendation comes back a few seconds after the call.
		await waitFor(() => expect(panel().getByText("Delivered")).toBeVisible(), { timeout: 9000 });
		await expect(panel().getByRole("heading", { name: /^Recommendation 1/ })).toBeVisible();
		// Not closed while suggestions wait: it says which.
		await userEvent.click(panel().getByRole("button", { name: "Close consult" }));
		await expect(await panel().findByRole("alert")).toHaveTextContent("Decide these 4 suggestions first");

		// Decide in Orders: each suggestion a recommendation from the specialist.
		await userEvent.click(panel().getByRole("button", { name: /Decide in Orders/ }));
		const orders = await canvas.findByRole("tabpanel", { name: "Orders" });
		const fromSpecialist = () =>
			within(orders)
				.queryAllByText("Recommended by Thomas Garrison, MD, Cardiology")
				.map((badge) => badge.closest("li")!);
		await waitFor(() => expect(fromSpecialist()).toHaveLength(4));
		while (fromSpecialist().length) {
			await userEvent.click(within(fromSpecialist()[0]).getByRole("button", { name: "Accept" }));
		}

		// The specialist's signed note is in Notes.
		await userEvent.click(canvas.getByRole("tab", { name: "Notes" }));
		const notes = await canvas.findByRole("tabpanel", { name: "Notes" });
		await expect((await within(notes).findAllByText(/Thomas Garrison, MD/)).length).toBeGreaterThan(0);

		// Every suggestion decided: the consult closes.
		await userEvent.click(canvas.getByRole("tab", { name: "Overview" }));
		const card = await canvas.findByRole("region", { name: "Specialist consult" });
		await userEvent.click(within(card).getByRole("button", { name: /Cardiology/ }));
		await userEvent.click(await panel().findByRole("button", { name: "Close consult" }));
		await waitFor(() => expect(panel().getByText("Closed")).toBeVisible());
	},
};

/**
 * The specialist's side, from the Prototype menu (PRD Specialty Care Access §4.3): with Specialists answer on their own
 * off, the offer waits for the specialist. View as Thomas Garrison, MD opens his Consults: he accepts, writes
 * recommendation 1 from the AI Notetaker's draft and delivers it. Back to the clinician, her card reads Delivered.
 */
export const SpecialistSideFromPrototype: Story = {
	args: {
		defaultPatient: { id: "p15", list: censusOrder },
		specialistRequests: sampleSpecialistRequests,
		onResetPrototype: fn(),
	},
	beforeEach: () => resetSpecialistRequests(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		await userEvent.click(canvas.getByRole("button", { name: "Prototype" }));
		await userEvent.click(await body.findByRole("menuitemcheckbox", { name: "Specialists answer on their own" }));

		await userEvent.click(canvas.getByRole("button", { name: "Create" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "Request specialist" }));
		const heading = await canvas.findByRole("heading", { name: "Request specialist" });
		await waitFor(() => expect(heading).toHaveFocus());
		await userEvent.click(canvas.getByRole("combobox", { name: "Specialty" }));
		await userEvent.click(await body.findByRole("option", { name: /Cardiology/ }));
		await userEvent.type(canvas.getByRole("textbox", { name: "Question for the specialist" }), "Diuretic plan overnight?");
		await userEvent.click(canvas.getByRole("button", { name: /^Send to / }));

		// As the specialist: the offer waits for them.
		await userEvent.click(canvas.getByRole("button", { name: "Prototype" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "View as Thomas Garrison, MD" }));
		await expect(await canvas.findByRole("heading", { level: 1, name: "Consults" })).toBeVisible();
		const offer = await canvas.findByRole("region", { name: "Cardiology consult" });
		await userEvent.click(within(offer).getByRole("button", { name: "Accept" }));
		await userEvent.click(await canvas.findByRole("button", { name: "Write recommendation 1" }));
		const form = await canvas.findByRole("form", { name: "Recommendation 1" });
		await userEvent.click(within(form).getByRole("button", { name: "Deliver recommendation" }));
		await waitFor(() => expect(canvas.queryByRole("form", { name: "Recommendation 1" })).toBeNull());

		// Back as the clinician, her page as she left it: the consult panel, now Delivered.
		await userEvent.click(canvas.getByRole("button", { name: "Prototype" }));
		await userEvent.click(await body.findByRole("menuitem", { name: /^Back to / }));
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		const panel = within(canvasElement.querySelector<HTMLElement>("#patient-specialist-consult")!);
		await waitFor(() => expect(panel.getByText("Delivered")).toBeVisible());
		await expect(panel.getByRole("button", { name: /Decide in Orders/ })).toBeVisible();
	},
};

/**
 * A consult ordered in the hospital's EHR (PRD Specialty Care Access SCA-015, SCA-063, SCA-064): Prototype › EHR consult
 * order for this patient stands in for Chadron's Meditech. The consult is created on its own, ordered by her attending
 * of record, and routed to the top-ranked cardiologist; on her med-surg floor the nurses' station confirms the camera
 * cart before the video consult. A change to the order updates the question; its steps are on the Timeline (its table
 * view opens the consult); cancelling the order cancels the consult.
 */
export const SpecialistConsultFromEhrOrder: Story = {
	args: {
		defaultPatient: { id: "p15", list: censusOrder },
		specialistRequests: sampleSpecialistRequests,
		onResetPrototype: fn(),
	},
	beforeEach: () => resetSpecialistRequests(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		await userEvent.click(canvas.getByRole("button", { name: "Prototype" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "EHR consult order for this patient" }));

		const panelElement = await waitFor(() => {
			const element = canvasElement.querySelector<HTMLElement>("#patient-specialist-consult");
			expect(element).not.toBeNull();
			return element!;
		});
		const panel = within(panelElement);
		await expect(
			await panel.findByText(/Inpatient Consult to Cardiology · ordered in Meditech by Tom Weller, Attending of record/),
		).toBeInTheDocument();
		await expect(panel.getByText("The recommendations go back to Tom Weller in Meditech, who decides them.")).toBeInTheDocument();
		// Accepted, then the cart check before the video consult.
		await expect(
			await panel.findByText("Waiting for the nurses' station to confirm the camera cart and the patient are ready", {}, { timeout: 6000 }),
		).toBeInTheDocument();
		await expect(await panel.findByRole("button", { name: "Start video consult" }, { timeout: 8000 })).toBeInTheDocument();

		// The order changes in Meditech: the question follows.
		await userEvent.click(canvas.getByRole("button", { name: "Prototype" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "Change the Meditech order" }));
		await expect(await panel.findByText(/can she stay here\?/)).toBeInTheDocument();

		// Its steps on the Timeline, each opening the consult.
		await userEvent.click(panel.getByRole("button", { name: "Close specialist consult" }));
		await userEvent.click(canvas.getByRole("tab", { name: "Timeline" }));
		const filters = within(await canvas.findByRole("group", { name: "Timeline filters" }, { timeout: 5000 }));
		await userEvent.click(within(filters.getByRole("group", { name: "View" })).getByRole("button", { name: "Table" }));
		await userEvent.click(
			await canvas.findByRole("button", { name: "Cardiology consult: Ordered in Meditech by Tom Weller. Open consult" }),
		);
		await waitFor(() => expect(panel.getByText(/can she stay here\?/)).toBeVisible());

		// Cancelled in Meditech: the consult reads Cancelled, and says why.
		await userEvent.click(canvas.getByRole("button", { name: "Prototype" }));
		await userEvent.click(await body.findByRole("menuitem", { name: "Cancel the Meditech order" }));
		await expect(await panel.findByText("Cancelled")).toBeInTheDocument();
		await expect(panel.queryByRole("button", { name: "Start video consult" })).toBeNull();
	},
};

/**
 * Request specialist from the care team (PRD Specialty Care Access §3): the panel the care team avatars open ends with
 * a Request specialist button, the same as + › Request specialist. It closes the panel and opens the request form.
 */
export const CareTeamRequestsSpecialist: Story = {
	args: {
		defaultPatient: { id: "p15", list: censusOrder },
		specialistRequests: sampleSpecialistRequests,
	},
	beforeEach: () => resetSpecialistRequests(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		await userEvent.click(canvas.getByRole("button", { name: /^Care team: / }));
		const team = await body.findByRole("dialog", { name: "Care team" });
		await userEvent.click(within(team).getByRole("button", { name: "Request specialist" }));
		await waitFor(() => expect(body.queryByRole("dialog", { name: "Care team" })).toBeNull());
		await expect(await canvas.findByRole("heading", { name: "Request specialist" })).toBeVisible();
	},
};

/**
 * A patient whose record hasn't arrived (Anderson's, left out here): what the card and the monitor know. Code status and
 * allergies say they're unknown, never blank (PRD PDP-011), and each section without data says so.
 */
export const WithoutRecord: Story = {
	args: {
		defaultPatient: { id: "p6", list: censusOrder },
		patientRecords: samplePatientRecords.filter((record) => record.id !== "p6"),
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Code status unknown")).toBeVisible();
		await expect(canvas.getByText("Allergies unknown")).toBeVisible();
		await expect(canvas.getByText("No ventilator or oxygen data for this patient.")).toBeVisible();
	},
};

/** Opened from Monitoring: the breadcrumb goes back to Monitoring. */
export const FromMonitoring: Story = {
	render: function Render(args) {
		return (
			<Monitoring
				hospitals={args.hospitals}
				patients={useLivePatients(sampleMonitoringPatients)}
				censusPatients={args.patients}
				patientRecords={args.patientRecords}
				alerts={args.alerts}
				escalationTargets={args.escalationTargets}
				user={args.user}
				askIntercept={args.askIntercept}
				shiftEndsAt={args.shiftEndsAt}
				team={args.team}
				unreadMessages={args.unreadMessages}
				defaultPatient={{ id: "p1" }}
				onAlertAction={args.onAlertAction}
				onPatientDetailsAction={args.onPatientDetailsAction}
			/>
		);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" });
		const breadcrumb = within(canvas.getByRole("navigation", { name: "Breadcrumb" }));
		await expect(breadcrumb.getByRole("button", { name: "Monitoring" })).toBeVisible();
	},
};

/**
 * Margaret Hayes after Scenario 1 (06:00): her page tracks what was done and decided. Her findings show SBP 128 against
 * "Nitro stops < 110" and a temperature charted 2 h ago. The Care plan: the CHF exacerbation pathway, co-signed; Keeping
 * at Chadron, 2 of 2 checkpoints passed, Transfer avoided (the orders and checkpoints are in its full plan). Up next
 * lists her scheduled medications. Every action and decision, with who and when, is on the Timeline's events lane,
 * beside her vitals. Her brief and vitals are at 06:00.
 */
export const CarePlanAndActivity: Story = {
	args: {
		patients: samplePatients.map((patient) => (patient.id === "p15" ? { ...patient, ...sampleScenario1ResolvedCensus } : patient)),
		patientRecords: samplePatientRecords.map((record) =>
			record.id === "p15"
				? {
						...record,
						...sampleScenario1ResolvedRecord(),
						...withGlucose("p15", { vitals: sampleScenario1ResolvedVitals(), timeline: sampleScenario1ResolvedTimeline() }),
						activity: sampleScenario1Activity,
						carePlan: sampleScenario1CarePlan,
					}
				: record,
		),
		defaultPatient: { id: "p15", list: censusOrder },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" });
		const plan = within(canvas.getByRole("region", { name: "Care plan" }));
		await expect(plan.getByText("Keeping at Chadron")).toBeVisible();
		await expect(plan.getByText("2 of 2 checkpoints passed")).toBeVisible();
		await expect(plan.getByText("Transfer avoided")).toBeVisible();
		// Her findings: SBP against the nitro rule, and the charted temperature gone stale.
		const findings = within(canvas.getByRole("region", { name: "Clinical findings" }));
		await expect(findings.getByText("Nitro stops < 110")).toBeVisible();
		await expect(findings.getByText("2 h old")).toBeVisible();
		await expect(within(canvas.getByRole("region", { name: "Up next" })).getAllByRole("listitem").length).toBeGreaterThan(0);

		// The Care Plan tab: a problem's View history button opens its history and its pathway's orders in a modal, titled with the problem.
		await userEvent.click(canvas.getByRole("tab", { name: "Care Plan" }));
		const tab = within(await canvas.findByRole("tabpanel", { name: "Care Plan" }));
		const problem = await tab.findByRole("region", { name: /^Acute on chronic heart failure/ });
		const heartFailure = within(problem).getByRole("button", { name: "View history" });
		await expect(heartFailure).toHaveAttribute("aria-haspopup", "dialog");
		await userEvent.click(heartFailure);
		const page = within(canvasElement.ownerDocument.body);
		const history = within(await page.findByRole("dialog", { name: /^Acute on chronic heart failure/ }));
		await waitFor(() => expect(history.getByText("Co-signed by Dr. Tom Weller")).toBeVisible());
		await expect(history.getByText("Furosemide IV")).toBeVisible();
		await expect(history.getByText("Edited")).toBeVisible();
		await userEvent.click(history.getByRole("button", { name: /close/i }));
		await waitFor(() => expect(page.queryByRole("dialog")).toBeNull());
	},
};
