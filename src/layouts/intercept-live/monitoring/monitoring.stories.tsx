import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";

// Story-only helper, not part of the card's public API.
import { useLivePatients } from "@/components/data-display/patient-monitor/use-live-vitals";
import { expect, fn, screen, spyOn, userEvent, waitFor, within } from "storybook/test";

import { sampleAlertDetails, samplePatientConsults } from "../alert-panel/sample-data/sample-alert-panel";
import {
	sampleHospitalAtHomePatients,
	samplePastPatients,
	samplePatients,
	sampleUncertainStatusPatients,
} from "../sample-data/sample-census";
import { sampleDraftQuickRequest } from "../sample-data/sample-quick-request-drafter";
import { sampleSavedQuickRequests } from "../sample-data/sample-quick-requests";
import { samplePatientRecords } from "../patient-details/sample-data/sample-patient-details";
import { sampleHospitals, sampleShift, sampleShiftEndsAt, sampleTeam, sampleUser } from "../sample-data/sample-workspace";
import { sampleAccounts } from "../sample-data/sample-accounts";
import { sampleShiftHandoff } from "../shift-handoff/sample-data/sample-shift-handoff";
import type { HandoffPatient } from "../shift-handoff/shift-handoff-data";
import { resetShiftHandoffs, sendShiftHandoff } from "../shift-handoff/shift-handoff-store";
import { sampleAdministration } from "../administration/sample-data/sample-administration";
import { sampleClinicianNetwork } from "../marketplace/clinician-network/sample-data/sample-clinician-network";
import { sampleServiceAgreements } from "../marketplace/contracts/sample-data/sample-service-agreements";
import { sampleRequests } from "../marketplace/requests/sample-data/sample-requests";
import { sampleOpenShifts, sampleScheduleShifts } from "../schedule/sample-data/sample-schedule";
import { sampleMessageConversations, sampleNewConversationReplies } from "../messages/sample-data/sample-messages";
import { sampleInboxItems } from "../inbox/sample-data/sample-inbox";
import { sampleOutcomes } from "../analytics/sample-data/sample-analytics";
import { sampleAskIntercept, useLiveAskIntercept } from "../sample-data/sample-ask-intercept";
import { interceptLivePages } from "../intercept-live";
import {
	clearPrototypeLocation,
	familyPhoneShortcut,
	familyTextsFailShortcut,
	prototypeShortcuts,
	resetPrototype,
	usePrototypeLocation,
} from "../sample-data/prototype-links";
import { FamilyPhoneMock } from "../family-update/family-update";
import { resetEscalations } from "../escalation/escalation-store";
import { resetFamilyUpdates, setFamilyPhoneOpen, setFamilyTextsFail, useFamilyPhoneOpen, useFamilyTextsFail } from "../family-update/family-update-store";
import { sampleFamilyUpdates } from "../family-update/sample-data/sample-family-updates";
import { useSampleLiveFeed, withFeedAlerts } from "../sample-data/use-sample-live-feed";
import { sampleSpecialistRequests } from "../specialist-request/sample-data/sample-specialist-network";
import { Monitoring, type MonitoringProps } from "./monitoring";
import { sampleEscalationTargets, sampleMonitoringAlerts, sampleMonitoringPatients } from "./sample-data/sample-monitoring";
import { sampleSepsisCompliance } from "./sample-data/sample-sepsis-compliance";

const meta = {
	title: "Layouts/Intercept Live/Monitoring",
	component: Monitoring,
	parameters: {
		layout: "fullscreen",
		// The layouts' sample data is large: Storybook's generated code snippet serialized it on every load (megabytes, a
		// freeze of a few seconds while the page was in use), so the snippet is the story's source instead.
		docs: { source: { type: "code" } },
	},
	// As tests, each story starts with a clean address: the stories of a file share one, and a tab, panel or modal an
	// earlier story left there would open in the next (Storybook itself keeps a shared link's).
	beforeEach: () => clearPrototypeLocation({ onlyInTests: true }),
	// The monitors are live in every story: the numbers vary as on a bedside monitor (`useLivePatients`), without
	// crossing an alarm limit, so tags, filters and tests stay put. Ask Intercept Live answers from the same alerts
	// (with the queue's actions) and values the cards show (`useLiveAskIntercept`).
	render: function Render(args) {
		const patients = useLivePatients(args.patients);
		const live = useLiveAskIntercept(args.alerts ?? [], patients, args.onAlertAction);
		return <Monitoring {...args} patients={patients} askIntercept={live.askIntercept}
			askInterceptNotice={live.notice} onAlertAction={live.onAlertAction} />;
	},
	args: {
		hospitals: sampleHospitals,
		// The Sidebar's Schedule: the clinician's shifts and the open shifts they can take.
		schedule: { shifts: sampleScheduleShifts, openShifts: sampleOpenShifts, onShiftAction: fn(), onNewRequest: fn() },
		marketplaceRequests: { requests: sampleRequests },
		clinicianNetwork: { clinicians: sampleClinicianNetwork },
		serviceAgreements: { agreements: sampleServiceAgreements },
		// Intercept's Administration: its six pages.
		administration: sampleAdministration,
		// The Sidebar's Messages: every thread with the bedside, across the hospitals.
		messages: {
			conversations: sampleMessageConversations,
			onSendMessage: fn(),
			onStartConversation: fn(),
			newConversationReplies: sampleNewConversationReplies,
		},
		// The Sidebar's Inbox: work besides alerts (the alerts come from `alerts`).
		inbox: { items: sampleInboxItems, onItemAction: fn() },
		// The Sidebar's Analytics: the outcomes dashboard, one synthetic month (Scenario 6 ends on it).
		analytics: { data: sampleOutcomes, onExport: fn() },
		// Virtual Sepsis's compliance summary, a hospital at a time.
		sepsisCompliance: sampleSepsisCompliance,
		patients: sampleMonitoringPatients,
		alerts: sampleMonitoringAlerts,
		escalationTargets: sampleEscalationTargets,
		onAlertAction: fn(),
		// The Patients page's directory: the census, the patients treated before and two with an uncertain status.
		censusPatients: [...samplePatients, ...sampleHospitalAtHomePatients, ...samplePastPatients, ...sampleUncertainStatusPatients],
		patientRecords: samplePatientRecords,
		onPatientDetailsAction: fn(),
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
		onOpenPatient: fn(),
		onOpenLiveFeed: fn(),
	},
} satisfies Meta<typeof Monitoring>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Opens the live feed panel (the triage queue) from the hospital bar and returns it to query. */
async function openLiveFeed(
	canvas: ReturnType<typeof within>,
	userEvent: { click: (element: Element) => Promise<void> },
) {
	await userEvent.click(canvas.getByRole("button", { name: /^Live feed/ }));
	return within(await canvas.findByRole("complementary", { name: "Live feed" }));
}

/**
 * The screen with a simulated live feed (PRD SV-081): at 8 s, then every 15 to 30 s, a patient's vitals and
 * alerts change; an alert's severity goes up or down (a Medium becomes High, a Critical eases to Medium), a new one
 * fires, another resolves. The cards' alert bars follow. Sorted by Latest alert or Alert severity, they move to their new place (Reorder motion) at the panel's next re-sort, 2 s after the page
 * opens, then every 15 to 30 s; sorted by Last name (the default), they keep their order. The triage queue reorders right away; the hospital bar says what changed ("Live
 * feed: …", the page's `liveFeed`). Then it loops. The hospital tabs, the chips and Filters narrow the panel; the queue
 * always shows every alert on it.
 * Margaret Hayes holds at NEWS2 5 until the Prototype menu's "Scenario 1: Heart failure" plays her early warning: her
 * NEWS2 reaches 10 and her Critical alert lands at #1 in the queue, above Miller's, because her score rose 5 in 4 h
 * (DU-09). Her card, monitor and record (score breakdown, vitals, timeline) change with it.
 * ⚠️ Cards moving on their own is what PRD SV-013 rules out ("Panel order changed · Update"); this shows the live
 * alternative for comparison (SV-OD-05).
 */
export const Default: Story = {
	render: (args) => <LiveMonitoring {...args} />,
};

/**
 * Group by hospital from a hospital's tab: the switch shows off there (one hospital has nothing to group) but stays
 * enabled, and turning it on goes to All hospitals, grouped.
 */
export const GroupByHospitalFromHospitalTab: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("tab", { name: /^Bridgeport Valley/ }, { timeout: 10000 }));
		const toggle = canvas.getByRole("switch", { name: "Group by hospital" });
		await expect(toggle).not.toBeChecked();
		await expect(toggle).toBeEnabled();
		await userEvent.click(toggle);
		await expect(canvas.getByRole("tab", { name: /^All hospitals/ })).toHaveAttribute("aria-selected", "true");
		await expect(toggle).toBeChecked();
	},
};

/**
 * Update family, last in a card's "…" menu (PRD Family update FAM-020): the patient's page opens with its Family update
 * panel out. Thomas Walker has no family contact on record, so the panel says so.
 */
export const UpdateFamilyFromCard: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	beforeEach: () => resetFamilyUpdates(),
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: "More actions for Walker, Thomas" }, { timeout: 10000 }));
		const items = await screen.findAllByRole("menuitem");
		await expect(items[items.length - 1]).toHaveTextContent("Update family");
		await userEvent.click(items[items.length - 1]);
		const panel = within(await waitFor(() => document.querySelector<HTMLElement>("#patient-family-update")!, { timeout: 5000 }));
		await expect(await panel.findByText("No family contact on record.")).toBeInTheDocument();
	},
};

/**
 * Raise concern from a card's "…" menu (PRD Clinician concerns CNC-020): why and a category are required, and
 * pressing Raise concern without them says so under each and goes to the first; the priority starts at Medium. Once raised, it's an alert from the clinician: the card shows it, its bar opens the alert modal with the
 * concern in their words, and the Inbox lists it as a Concern.
 */
export const RaiseConcernFromCard: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	beforeEach: () => {
		resetEscalations();
		return resetEscalations;
	},
	play: async ({ canvas, userEvent }) => {
		const card = () =>
			canvas.getAllByRole("article").find((article) => within(article).queryByText("Walker, Thomas")) as HTMLElement;
		await userEvent.click(await canvas.findByRole("button", { name: "More actions for Walker, Thomas" }, { timeout: 10000 }));
		await userEvent.click(await screen.findByRole("menuitem", { name: "Raise concern" }));
		const dialog = within(await screen.findByRole("dialog", { name: "Raise concern" }));
		const rationale = dialog.getByRole("textbox", { name: "What concerns you? (required)" });
		await waitFor(() => expect(rationale).toHaveFocus());
		const submit = dialog.getByRole("button", { name: "Raise concern" });
		const category = dialog.getByRole("combobox", { name: "Category (required)" });
		await expect(dialog.getByRole("radio", { name: "Medium" })).toBeChecked();
		// With both missing, each says so and focus goes to the first.
		await userEvent.click(submit);
		await expect(rationale).toHaveFocus();
		await expect(rationale).toHaveAccessibleDescription("Write what concerns you.");
		await expect(category).toHaveAccessibleDescription("Choose a category.");
		await userEvent.type(rationale, "Quieter than this morning");
		await expect(dialog.queryByText("Write what concerns you.")).not.toBeInTheDocument();
		await userEvent.click(submit);
		await expect(category).toHaveFocus();
		await userEvent.click(category);
		await userEvent.click(await screen.findByRole("option", { name: "Neuro" }));
		await userEvent.type(dialog.getByRole("textbox", { name: "What to watch for (optional)" }), "Mental status");
		await userEvent.click(submit);
		const confirmed = within(await screen.findByRole("dialog", { name: "Concern raised" }));
		await expect(confirmed.getByText("Neuro · Medium priority")).toBeInTheDocument();
		await userEvent.click(confirmed.getByRole("button", { name: "Done" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await userEvent.click(await within(card()).findByRole("button", { name: /Open alert/ }));
		const modal = within(await screen.findByRole("dialog", { name: "Concern: Neuro" }));
		await expect(modal.getByText("“Quieter than this morning”")).toBeInTheDocument();
		await expect(modal.getByText("Mental status")).toBeInTheDocument();
		await expect(modal.getByText(/^Raised by Joanna Smith/)).toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await userEvent.click(canvas.getByRole("link", { name: /^Inbox/ }));
		await expect(await canvas.findByText("Concern from Joanna Smith", { exact: false })).toBeInTheDocument();
	},
};

/**
 * Escalate from a card's "…" menu (PRD Escalation ESC-011). Thomas Walker has no open alert, so the form asks why and it
 * goes in his log; with an alert, the form attaches it and the alert says who it went to. Sent again to someone else,
 * both escalations stay in the live feed.
 */
export const EscalateFromCard: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	beforeEach: () => {
		resetEscalations();
		return resetEscalations;
	},
	play: async ({ canvas, userEvent, args }) => {
		const openEscalate = async (name: string) => {
			await userEvent.click(await canvas.findByRole("button", { name: `More actions for ${name}` }, { timeout: 10000 }));
			await userEvent.click(await screen.findByRole("menuitem", { name: "Escalate" }));
			return within(await screen.findByRole("dialog", { name: "Escalate" }));
		};
		const done = async (title: string) => {
			const confirmed = within(await screen.findByRole("dialog", { name: title }));
			await userEvent.click(confirmed.getByRole("button", { name: "Done" }));
			await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		};
		let dialog = await openEscalate("Walker, Thomas");
		await expect(dialog.queryByRole("checkbox")).not.toBeInTheDocument();
		const reason = dialog.getByRole("textbox", { name: "Why are you escalating? (required)" });
		await userEvent.click(dialog.getByRole("button", { name: "Escalate" }));
		await expect(reason).toHaveFocus();
		await expect(reason).toHaveAccessibleDescription("Write why you're escalating.");
		await userEvent.click(dialog.getByRole("radio", { name: /^Bedside charge nurse/ }));
		await userEvent.type(reason, "Family wants an update");
		await userEvent.click(dialog.getByRole("button", { name: "Escalate" }));
		await done("Escalated to Bedside charge nurse");

		dialog = await openEscalate("Miller, Sarah");
		// Only who an intensivist can send to, never herself, the intensivist on call (ESC-010).
		await expect(dialog.queryByRole("radio", { name: /^Intensivist on call/ })).not.toBeInTheDocument();
		await expect(dialog.getByRole("radio", { name: /^Intercept backup intensivist Available/ })).toBeChecked();
		const alerts = dialog.getAllByRole("checkbox");
		await expect(alerts[0]).toBeChecked();
		await expect(dialog.getByRole("heading", { name: "Latest values, sent with it" })).toBeInTheDocument();
		await userEvent.click(dialog.getByRole("button", { name: "Escalate" }));
		await done("Escalated to Intercept backup intensivist");
		await expect(args.onAlertAction).toHaveBeenCalledWith(expect.any(String), {
			by: expect.objectContaining({ name: "Joanna Smith" }),
			requestId: expect.any(String),
			type: "escalate",
			targetId: "intercept-backup",
			note: "",
			snapshot: expect.arrayContaining([expect.stringMatching(/^NEWS2: /)]),
		});
		// Sent again, to someone else: it starts unchecked and says who has it (ESC-011).
		dialog = await openEscalate("Miller, Sarah");
		const again = dialog.getAllByRole("checkbox")[0];
		await expect(again).not.toBeChecked();
		await expect(dialog.getAllByText(/Already escalated to Intercept backup intensivist/)[0]).toBeInTheDocument();
		await userEvent.click(again);
		await userEvent.click(dialog.getByRole("radio", { name: /^Bedside charge nurse/ }));
		await userEvent.click(dialog.getByRole("button", { name: "Escalate" }));
		await done("Escalated to Bedside charge nurse");
		// All are in the live feed: his with why, hers on the alert with who sent it and who to, both times.
		await userEvent.click(canvas.getByRole("button", { name: /^Live feed/ }));
		await expect(await canvas.findByText(/^Escalated to Bedside charge nurse: Family wants an update/)).toBeInTheDocument();
		const escalatedTo = (name: string) =>
			canvas.getAllByText(`Joanna Smith to ${name}`).map((detail) => detail.closest("li")?.textContent?.match(/Escalated: .*?(?= ?Joanna Smith to )/)?.[0]);
		const [resent] = escalatedTo("Bedside charge nurse");
		await expect(resent).toBeTruthy();
		await expect(escalatedTo("Intercept backup intensivist")).toContain(resent);
		// The alert shows the values it was sent with (ESC-012), and sending it on from the alert itself sends them too.
		await userEvent.click(canvas.getAllByText("Joanna Smith to Bedside charge nurse")[0]);
		const modal = within(await screen.findByRole("dialog"));
		await expect(within(await modal.findByRole("list", { name: "Values when sent" })).getByText(/^NEWS2: /)).toBeInTheDocument();
		await userEvent.click(modal.getByRole("button", { name: "Escalate" }));
		const buttons = await modal.findAllByRole("button", { name: "Escalate" });
		await userEvent.click(buttons[buttons.length - 1]);
		await expect(await modal.findByText(/^Escalated to Intercept backup intensivist by you/)).toBeInTheDocument();
		await expect(args.onAlertAction).toHaveBeenLastCalledWith(
			expect.any(String),
			expect.objectContaining({ targetId: "intercept-backup", snapshot: expect.arrayContaining([expect.stringMatching(/^NEWS2: /)]) }),
		);
		await waitFor(() => expect(modal.getAllByRole("list", { name: "Values when sent" })).toHaveLength(1));
	},
};

/** Prototype › an item, e.g. "View as Mark Sullivan, next shift". */
const fromPrototypeMenu = async (item: string) => {
	await userEvent.click(await screen.findByRole("button", { name: "Prototype" }));
	await userEvent.click(await screen.findByRole("menuitem", { name: item }));
};

/** Escalates a patient from their card, as it opens: the alerts attached and the first person picked. */
const escalateFromCard = async (patient: string, reason?: string) => {
	await userEvent.click(await screen.findByRole("button", { name: `More actions for ${patient}` }, { timeout: 10000 }));
	await userEvent.click(await screen.findByRole("menuitem", { name: "Escalate" }));
	const form = within(await screen.findByRole("dialog", { name: "Escalate" }));
	if (reason) await userEvent.type(form.getByRole("textbox"), reason);
	await userEvent.click(form.getByRole("button", { name: "Escalate" }));
	const sent = within(await screen.findByRole("dialog", { name: /^Escalated to/ }));
	await expect(sent.getByText("Mark Sullivan, MD has to accept it. You'll be told as soon as they answer.")).toBeInTheDocument();
	await userEvent.click(sent.getByRole("button", { name: "Done" }));
	await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
};

const escalationToast = async () => {
	const toast = await waitFor(() => {
		const found = screen.getAllByRole("alert").find((item) => item.dataset.severity === "escalation-request");
		expect(found).toBeTruthy();
		return found!;
	});
	return within(toast);
};
/** Opens what was sent. On a collapsed stack of toasts, the first click only spreads it, as on an alert's. */
const openEscalation = async (patient: string) => {
	const name = `Open escalation: ${patient}`;
	await userEvent.click((await escalationToast()).getByRole("button", { name }));
	await waitFor(async () => {
		if (screen.queryByRole("dialog")) return;
		const button = screen.queryByRole("button", { name });
		if (button) await userEvent.click(button);
		expect(screen.queryByRole("dialog")).toBeInTheDocument();
	});
};
const noEscalationToast = () =>
	waitFor(() => expect(document.querySelector("[data-severity='escalation-request']")).not.toBeInTheDocument());

/**
 * The receiver's side of an escalation (PRD Escalation ESC-014). Joanna Smith sends Sarah Miller's alerts to the backup
 * intensivist; as Mark Sullivan, the toast opens them, and opening isn't answering: closed, it comes back. Declining asks
 * why, and Joanna is told and can send it to someone else.
 */
export const DeclineEscalation: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	beforeEach: () => {
		resetEscalations();
		return resetEscalations;
	},
	play: async ({ canvas }) => {
		await escalateFromCard("Miller, Sarah");
		await fromPrototypeMenu("View as Mark Sullivan, next shift");
		let toast = await escalationToast();
		await expect(toast.getByText("Emergent")).toBeInTheDocument();
		await expect(toast.getByText("Joanna Smith, Intensivist")).toBeInTheDocument();
		await openEscalation("Miller, Sarah");
		let modal = within(await screen.findByRole("dialog"));
		await expect(await modal.findByText(/^Escalated to you by Joanna Smith/)).toBeInTheDocument();
		await expect(modal.getByText("Waiting for your answer")).toBeInTheDocument();
		await expect(modal.getByRole("list", { name: "Values when sent" })).toBeInTheDocument();
		// Accept and Decline in place of the alert's own buttons, and no toast while it's open.
		await expect(modal.getByRole("button", { name: "Accept" })).toBeInTheDocument();
		await expect(modal.queryByRole("button", { name: "Resolve" })).not.toBeInTheDocument();
		await noEscalationToast();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		toast = await escalationToast();
		await userEvent.click(toast.getByRole("button", { name: "Decline" }));
		modal = within(await screen.findByRole("dialog"));
		const form = within((await modal.findByRole("group", { name: "Why can't you take it? (required)" })).closest("form")!);
		await userEvent.click(form.getByRole("button", { name: "Decline" }));
		await expect(form.getByText("Choose a reason.")).toBeInTheDocument();
		await userEvent.click(form.getByRole("radio", { name: "With another patient" }));
		await userEvent.click(form.getByRole("button", { name: "Decline" }));
		await expect(await modal.findByText(/^You declined: With another patient · /)).toBeInTheDocument();
		await expect(await modal.findByRole("button", { name: "Resolve" })).toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

		await fromPrototypeMenu("Back to Joanna Smith");
		await expect(await screen.findByText("Mark Sullivan, MD declined")).toBeInTheDocument();
		await userEvent.click(screen.getByRole("button", { name: "Send to someone else" }));
		const again = within(await screen.findByRole("dialog", { name: "Escalate" }));
		await expect(again.getAllByText(/Declined by Mark Sullivan, MD/)[0]).toBeInTheDocument();
		await expect(again.getAllByRole("checkbox")[0]).toBeChecked();
		await expect(again.getByRole("radio", { name: /^Bedside charge nurse/ })).toBeChecked();
		await userEvent.click(again.getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await userEvent.click(canvas.getByRole("button", { name: /^Live feed/ }));
		await expect(
			await canvas.findByText("Escalation declined: With another patient · Mark Sullivan, MD"),
		).toBeInTheDocument();
	},
};

/**
 * An escalation with no alert attached, accepted (PRD Escalation ESC-014): the modal shows the patient and what was sent,
 * with no call started. The sender is told who has it.
 */
export const AcceptEscalationWithNoAlert: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	beforeEach: () => {
		resetEscalations();
		return resetEscalations;
	},
	play: async () => {
		await escalateFromCard("Walker, Thomas", "Needs a sedation order");
		await fromPrototypeMenu("View as Mark Sullivan, next shift");
		const toast = await escalationToast();
		// Nothing Critical with it: Urgent, so it doesn't ring.
		await expect(toast.getByText("Urgent")).toBeInTheDocument();
		await expect(toast.getByText("Needs a sedation order")).toBeInTheDocument();
		await openEscalation("Walker, Thomas");
		const modal = within(await screen.findByRole("dialog", { name: /^Walker, Thomas/ }));
		const sent = within(modal.getByRole("region", { name: /^Escalated to you by Joanna Smith/ }));
		await expect(sent.getByText("“Needs a sedation order”")).toBeInTheDocument();
		await expect(sent.getByRole("list", { name: "Values when sent" })).toBeInTheDocument();
		await expect(modal.queryByRole("complementary", { name: "Video consult" })).not.toBeInTheDocument();
		await userEvent.click(sent.getByRole("button", { name: "Accept" }));
		await expect(await sent.findByText(/^You accepted · /)).toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await noEscalationToast();
		await fromPrototypeMenu("Back to Joanna Smith");
		await expect(await screen.findByText(/^Mark Sullivan, MD accepted · /)).toBeInTheDocument();
	},
};

/** Two waiting: the Emergent one, which rings, stays in front of an Urgent one sent after it. */
export const EmergentEscalationInFront: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	beforeEach: () => {
		resetEscalations();
		return resetEscalations;
	},
	play: async () => {
		await escalateFromCard("Miller, Sarah");
		await escalateFromCard("Walker, Thomas", "Needs a sedation order");
		await fromPrototypeMenu("View as Mark Sullivan, next shift");
		await waitFor(() => expect(document.querySelectorAll("[data-severity='escalation-request']")).toHaveLength(2));
		await waitFor(() =>
			expect(document.querySelector("[data-sonner-toast][data-front='true']")).toHaveTextContent("Miller, Sarah"),
		);
		// Over the other one's modal, the toast still answers, and answering it leaves that modal open.
		await openEscalation("Miller, Sarah");
		await waitFor(() => expect(document.querySelectorAll("[data-severity='escalation-request']")).toHaveLength(1));
		const walker = await escalationToast();
		await userEvent.click(walker.getByRole("button", { name: "Accept" }));
		await expect(await screen.findByText("You accepted Walker, Thomas")).toBeInTheDocument();
		await expect(within(screen.getByRole("dialog")).getByText("Waiting for your answer")).toBeInTheDocument();
	},
};

/** A Critical Care RN sends to the intensivist on call, the APP on shift or the charge nurse (PRD Escalation ESC-010). */
export const EscalateAsNurse: Story = {
	render: (args) => <LiveMonitoring {...args} user={{ name: "Maria Ruiz", initials: "MR", role: "Critical Care RN", shiftEnds: "" }} />,
	beforeEach: () => {
		resetEscalations();
		return resetEscalations;
	},
	play: async ({ canvas }) => {
		await userEvent.click(await canvas.findByRole("button", { name: "More actions for Miller, Sarah" }, { timeout: 10000 }));
		await userEvent.click(await screen.findByRole("menuitem", { name: "Escalate" }));
		const form = within(await screen.findByRole("dialog", { name: "Escalate" }));
		const options = form.getAllByRole("radio").map((radio) => radio.closest("div")?.textContent);
		await expect(options).toEqual([
			expect.stringMatching(/^Intensivist on callAvailable/),
			expect.stringMatching(/^APP on shiftAvailable/),
			expect.stringMatching(/^Bedside charge nurse/),
		]);
	},
};

/**
 * Closing Escalate or Raise concern with text in it asks first (PRD Escalation ESC-003): Keep editing, or Escape, goes
 * back with the text as it was; Discard closes both and focus returns to the card's "…". With nothing typed it closes at once.
 */
export const DiscardUnsentForm: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	beforeEach: () => {
		resetEscalations();
		return resetEscalations;
	},
	play: async ({ canvas, userEvent, args }) => {
		const menuButton = () => canvas.findByRole("button", { name: "More actions for Walker, Thomas" }, { timeout: 10000 });
		for (const { item, field, title } of [
			{ item: "Escalate", field: "Why are you escalating? (required)", title: "Discard this escalation?" },
			{ item: "Raise concern", field: "What concerns you? (required)", title: "Discard this concern?" },
		]) {
			const open = async () => {
				await userEvent.click(await menuButton());
				await userEvent.click(await screen.findByRole("menuitem", { name: item }));
				return within(await screen.findByRole("dialog", { name: item }));
			};
			const closed = async () => {
				await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
				await waitFor(async () => expect(await menuButton()).toHaveFocus());
			};
			// Nothing typed: it closes at once.
			await open();
			await userEvent.keyboard("{Escape}");
			await closed();

			let form = await open();
			await userEvent.type(form.getByRole("textbox", { name: field }), "Not herself today");
			await userEvent.keyboard("{Escape}");
			let ask = within(await screen.findByRole("dialog", { name: title }));
			await waitFor(() => expect(ask.getByRole("button", { name: "Keep editing" })).toHaveFocus());
			await userEvent.keyboard("{Escape}");
			form = within(await screen.findByRole("dialog", { name: item }));
			await expect(form.getByRole("textbox", { name: field })).toHaveValue("Not herself today");
			await waitFor(() => expect(form.getByRole("textbox", { name: field })).toHaveFocus());

			await userEvent.click(form.getByRole("button", { name: "Cancel" }));
			ask = within(await screen.findByRole("dialog", { name: title }));
			await userEvent.click(ask.getByRole("button", { name: "Discard" }));
			await closed();

			// Opened again, it starts empty.
			form = await open();
			await expect(form.getByRole("textbox", { name: field })).toHaveValue("");
			await userEvent.click(form.getByRole("button", { name: "Close" }));
			await closed();
		}
		await expect(args.onAlertAction).not.toHaveBeenCalled();
	},
};

/**
 * Family updates stay in the panel (PRD Family update FAM-070): Update family on Margaret Hayes's card, then Send update
 * on her page answers her daughter's message; New update drafts the next; Don't send it, "Family already updated", and
 * New update again. The panel's History lists it all, newest first: "Not sent · Family already updated", "Sent to Karen
 * Hayes" and "Karen Hayes asked", each with who and when. Nothing about the family is on the Messages page.
 */
export const FamilyUpdateHistory: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	beforeEach: () => resetFamilyUpdates(),
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: "More actions for Hayes, Margaret" }, { timeout: 10000 }));
		const items = await screen.findAllByRole("menuitem");
		await userEvent.click(items[items.length - 1]);
		const panel = within(await waitFor(() => document.querySelector<HTMLElement>("#patient-family-update")!, { timeout: 5000 }));
		await panel.findByRole("textbox", { name: /^Reply to/ }, { timeout: 5000 });
		await userEvent.click(panel.getByRole("button", { name: "Send update" }));
		await userEvent.click(await panel.findByRole("button", { name: "New update" }, { timeout: 5000 }));
		await panel.findByRole("textbox", { name: /^Update to/ }, { timeout: 5000 });
		// The update just sent is in History while the next is drafted.
		const history = within(panel.getByRole("region", { name: "History" }));
		await expect(history.getByText("Sent to Karen Hayes")).toBeInTheDocument();
		await expect(history.getByText(/^Joanna Smith · .* · Not opened yet$/)).toBeInTheDocument();
		await userEvent.click(panel.getByRole("button", { name: "Don't send" }));
		await userEvent.click(panel.getByRole("radio", { name: "Family already updated" }));
		await userEvent.click(panel.getAllByRole("button", { name: "Don't send" }).at(-1)!);
		await userEvent.click(await panel.findByRole("button", { name: "New update" }));
		await panel.findByRole("textbox", { name: /^Update to/ }, { timeout: 5000 });
		const lines = within(panel.getByRole("region", { name: "History" })).getAllByRole("listitem");
		await expect(lines).toHaveLength(3);
		await expect(within(lines[0]).getByText("Not sent · Family already updated")).toBeInTheDocument();
		await expect(within(lines[1]).getByText("Sent to Karen Hayes")).toBeInTheDocument();
		await expect(within(lines[2]).getByText("Karen Hayes asked")).toBeInTheDocument();
	},
};

/**
 * Video consult in the "…" menu of a patient with no active alert (Thomas Walker) still opens the modal, without an
 * alert on it: his name heads it, the actions row (Video consult, Messages, Pathway, as on an alert; Nov 5, 2026), his
 * score, monitor and flags under it, and the Video consult panel open with the call to his bedside nurse already ringing.
 * End, then Video consult to call again. No Pathway (Nov 10, 2026, user's call): pathways are on the patient's page.
 */
export const VideoConsultWithoutAlert: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: "More actions for Walker, Thomas" }, { timeout: 10000 }));
		await userEvent.click(await screen.findByRole("menuitem", { name: "Video consult" }));
		const consult = within(await screen.findByRole("dialog", { name: /Walker, Thomas/ }, { timeout: 5000 }));
		await expect(consult.getByRole("heading", { level: 2 })).toHaveTextContent("Walker, Thomas");
		// Focus lands on the dialog, not its ×, so no focus ring shows as it opens.
		await expect(screen.getByRole("dialog")).toHaveFocus();
		await expect(await consult.findByText("Calling Grace Holloway…")).toBeInTheDocument();
		await expect(consult.queryByRole("region", { name: "Alert" })).toBeNull();
		await expect(consult.getByRole("button", { name: "2 pressors" })).toBeInTheDocument();
		// Right of the name (Nov 9, 2026): the call's button (End call while it rings or is on) and Messages; no Pathway.
		await expect(consult.getByRole("button", { name: "End call" })).toBeInTheDocument();
		// Messages, in the header only (the Video consult panel's header has none since Nov 5, 2026), with the messages
		// his nurse sent before the call (his record counts them unread).
		await expect(consult.getAllByRole("button", { name: /^Care team chat(, \d+ new)?$/ })).toHaveLength(1);
		await expect(consult.queryByRole("button", { name: /pathway/i })).toBeNull();
		// Live: the calling screen (which names the nurse too) has gone, and the nurse's label is on the video.
		await waitFor(
			() => {
				expect(consult.queryByText(/^Calling /)).not.toBeInTheDocument();
				expect(consult.getByText("Grace Holloway, RN")).toBeInTheDocument();
			},
			{ timeout: 7000 },
		);
		// The AI Notetaker starts on its own as the call connects, asking the nurse first.
		await expect(await consult.findByText("Waiting for approval")).toBeInTheDocument();
		await userEvent.click(consult.getByRole("button", { name: "End" }));
		await expect(await consult.findByText("Call ended")).toBeInTheDocument();
		// Video consult calls again, from the tile or the row.
		await userEvent.click(consult.getAllByRole("button", { name: "Video consult" })[0]);
		await expect(await consult.findByText("Calling Grace Holloway…")).toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
	},
};

/**
 * A huddle with the team on shift (PRD Care team CTM-041): the header's team opens Team on shift, and Start huddle with
 * James Turner opens the call, ringing ("Calling James…", Cancel) until he picks up; then Live with the time, his picture
 * large and the user's camera small. Add people calls Ava Brooks (Maria Ruiz is away, so she can't be added), whose tile
 * rings and joins. Minimize shrinks it to the mini window over the page (bottom left), Open brings it back, Chat picks
 * who to write to and opens Messages' new message to them with the call shrunk, and End closes it.
 */
export const TeamHuddle: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent, args }) => {
		const body = within(document.body);
		await userEvent.click(await canvas.findByRole("button", { name: /^Team on shift: / }));
		const panel = within(await body.findByRole("dialog", { name: "Team on shift" }));
		await userEvent.click(panel.getByRole("button", { name: "Start huddle with James Turner" }));
		await expect(args.onTeamAction).toHaveBeenCalledWith("huddle", { name: "James Turner", role: "Intercept APP" });
		const call = within(await body.findByRole("dialog", { name: "Huddle with James Turner" }));
		await expect(call.getByText("Calling James…")).toBeInTheDocument();
		await expect(call.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
		// He picks up: Live, with the time.
		await waitFor(() => expect(call.getByText(/^Live ·/)).toBeInTheDocument(), { timeout: 7000 });
		await expect(call.getByRole("button", { name: "End" })).toBeInTheDocument();
		// Add people: Ava Brooks (online); Maria Ruiz is away.
		await userEvent.click(call.getByRole("button", { name: "Add people" }));
		await expect(await body.findByRole("menuitem", { name: /Maria Ruiz/ })).toHaveAttribute("aria-disabled", "true");
		await userEvent.click(body.getByRole("menuitem", { name: /Ava Brooks/ }));
		await expect(await body.findByRole("dialog", { name: "Huddle with James Turner and Ava Brooks" })).toBeInTheDocument();
		await expect(call.getByText("Calling Ava…")).toBeInTheDocument();
		await waitFor(() => expect(call.queryByText("Calling Ava…")).not.toBeInTheDocument(), { timeout: 7000 });
		// Minimize: the mini window over the page, then back.
		await userEvent.click(call.getByRole("button", { name: "Minimize huddle" }));
		const mini = within(await body.findByRole("region", { name: "Huddle with James Turner and Ava Brooks" }));
		await waitFor(() => expect(body.queryByRole("dialog")).not.toBeInTheDocument());
		await userEvent.click(mini.getByRole("button", { name: "Open huddle" }));
		const reopened = within(await body.findByRole("dialog", { name: "Huddle with James Turner and Ava Brooks" }));
		// Chat: pick who, then Messages' new message to them, the call shrunk.
		await userEvent.click(reopened.getByRole("button", { name: "Chat" }));
		await userEvent.click(await body.findByRole("menuitem", { name: /James Turner/ }));
		await expect(await body.findByRole("region", { name: "Huddle with James Turner and Ava Brooks" })).toBeInTheDocument();
		await expect(await canvas.findByRole("button", { name: "Remove James Turner" })).toBeInTheDocument();
		// End.
		await userEvent.click(body.getByRole("button", { name: "End huddle" }));
		await waitFor(() =>
			expect(body.queryByRole("region", { name: /^Huddle with / })).not.toBeInTheDocument(),
		);
	},
};

/**
 * The Prototype menu's "Scenario 1: Heart failure": Margaret Hayes has no alert until it's picked; 1.5 s later her
 * NEWS2 crosses into High (5 → 10) and her Critical alert arrives at the top of the live feed. Ask in her toast (or Ask
 * Intercept Live in her card's menu) answers why she's #1, the reason line explained, then her history and labs.
 */
export const Scenario1HeartFailure: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		const title = "NEWS2 10, High: up 5 in 4 h";
		const feed = await openLiveFeed(canvas, userEvent);
		await expect(feed.queryByText(`Critical alert: ${title}`)).toBeNull();
		await userEvent.click(canvas.getByRole("button", { name: "Prototype" }));
		await userEvent.click(await screen.findByRole("menuitem", { name: "Scenario 1: Heart failure" }));
		await expect(await feed.findByText(`Critical alert: ${title}`, {}, { timeout: 4000 })).toBeInTheDocument();
		// Her toast waits while the feed is open (it lists the alert already) and shows once the feed closes.
		await userEvent.click(canvas.getByRole("button", { name: /^Live feed/ }));
		await waitFor(() => expect(canvas.queryByRole("complementary", { name: "Live feed" })).not.toBeInTheDocument());
		const toast = (await screen.findAllByText("Hayes, Margaret", { selector: "[data-sonner-toast] *" }))[0].closest("[data-sonner-toast]");
		await userEvent.click(within(toast as HTMLElement).getByRole("button", { name: /^Ask/ }));
		const chat = within(await screen.findByRole("complementary", { name: /Ask Intercept Live/ }));
		await expect(await chat.findByText(/#1/, { selector: "strong" }, { timeout: 20000 })).toBeInTheDocument();
		// The answer types out, so the consult's last line comes later.
		await expect(await chat.findByText(/Normal is under 100 pg\/mL/, {}, { timeout: 20000 })).toBeInTheDocument();
		// Then its follow-ups: her details first, then her active Critical alert, then what a physician asks next about her.
		const followUps = within(await chat.findByRole("list", { name: "Follow-up actions" }, { timeout: 20000 }));
		await expect(followUps.getAllByRole("button").map((button) => button.textContent)).toEqual([
			"Open patient details",
			"Open the Critical alert",
			"What changed since I last looked?",
			"Ventilator and last blood gas",
			"What's due in the next 2 hours?",
			"Latest imaging",
		]);
		// Her card's alert bar opens the alert panel: the reason line as its title, and the one-click consult.
		const card = canvas.getAllByRole("article").find((article) => within(article).queryByText("Hayes, Margaret"));
		await userEvent.click(within(card as HTMLElement).getByRole("button", { name: /Open alert/ }));
		const reason = "Rising work of breathing, positive fluid balance, HFrEF";
		const modal = within(await screen.findByRole("dialog", { name: reason }));
		await expect(modal.getByRole("button", { name: "Video consult" })).toBeInTheDocument();
		// The toasts hide while the modal is open and come back when it closes.
		const toasts = () => document.querySelector("[data-slot='toaster-region']");
		await expect(toasts()).toHaveAttribute("data-hidden");
		// Video consult in her card's "…" menu is the one click: the same modal, the call already ringing, then live.
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await expect(toasts()).not.toHaveAttribute("data-hidden");
		await userEvent.click(within(card as HTMLElement).getByRole("button", { name: "More actions for Hayes, Margaret" }));
		await userEvent.click(await screen.findByRole("menuitem", { name: "Video consult" }));
		const consult = within(await screen.findByRole("dialog", { name: reason }));
		await expect(await consult.findByText("Calling Kayla Brandt…")).toBeInTheDocument();
		// Live: the calling screen (which names the nurse too) has gone, and the nurse's label is on the video.
		await waitFor(
			() => {
				expect(consult.queryByText(/^Calling /)).not.toBeInTheDocument();
				expect(consult.getByText("Kayla Brandt, RN")).toBeInTheDocument();
			},
			{ timeout: 7000 },
		);
		// Under the call, the AI Notetaker, started on its own: it asks Kayla before it captures the consultation.
		await expect(await consult.findByText("Waiting for approval")).toBeInTheDocument();
		// Messages open too, so her page picks them up. They're her conversation with Kayla, as on the Messages page, so
		// its unread message counts here too.
		await userEvent.click(consult.getByRole("button", { name: /^Care team chat(, \d+ new)?$/ }));
		// The header's and the panel's × (Nov 10, 2026).
		await expect(await consult.findAllByRole("button", { name: "Close care team chat" })).toHaveLength(2);
		// Her name leaves the modal for her page; the toasts stay hidden there too.
		await userEvent.click(consult.getByRole("button", { name: "Hayes, Margaret, open patient" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await expect(toasts()).toHaveAttribute("data-hidden");
		// The call goes with her: her page opens with the Video consult panel, still live (no ringing again), the notetaker
		// where it was, and Messages open as they were.
		const pageCall = within(await canvas.findByRole("complementary", { name: "Video consult" }));
		await expect(pageCall.getByText("Kayla Brandt, RN")).toBeInTheDocument();
		await expect(pageCall.queryByText(/^Calling /)).not.toBeInTheDocument();
		await expect(pageCall.queryByText("AI Notetaker")).not.toBeInTheDocument();
		await expect(await canvas.findByRole("complementary", { name: "Care team chat" })).toBeInTheDocument();
		// Her Timeline has the call, and not as ended: the alert closing behind her page didn't end it.
		await userEvent.click(canvas.getByRole("tab", { name: "Timeline" }));
		// The table view (the View toggle's Table, Nov 24, 2026; a "Show as table" switch before).
		await userEvent.click(await canvas.findByRole("button", { name: "Table" }));
		const events = () => within(canvas.getByRole("table", { name: "Events, newest first." }));
		await expect(await events().findByText(/^Video consult with Kayla Brandt, RN/)).toBeInTheDocument();
		await expect(events().queryByText(/^Video consult ended/)).toBeNull();
		// Opened from the alert, her page still has the patient list: Monitoring's, as it shows now.
		await userEvent.click(canvas.getByRole("button", { name: "Patient list" }));
		const list = within(await canvas.findByRole("complementary", { name: "Census" }));
		// The list has no "From Monitoring · n of n" line since Nov 16, 2026 (PRD Census list CNL-011): she is marked in it.
		await expect(list.getByRole("list").querySelector("[aria-current]")).not.toBeNull();
		// Ended on her page (the panel's ×, as the header's), the call is logged as ended, against her alert.
		await userEvent.click(pageCall.getByRole("button", { name: "Close video consult" }));
		await expect(await events().findByText(/^Video consult ended/)).toBeInTheDocument();
	},
};

/**
 * Fall risk's popover links to the patient's fall prevention pathway (Nov 10, 2026, user's call): on Anderson's card
 * (his bed exit alarm suggested it), View fall prevention pathway opens his page with the pathway out, its reason, the
 * hospital's protocol and the event behind it.
 */
export const FallPreventionPathway: Story = {
	// Starts on Monitoring, whatever page, patient or alert an earlier story left in the prototype's address.
	beforeEach: () => clearPrototypeLocation(),
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		const anderson = await waitFor(
			() => canvas.getAllByRole("article").find((article) => within(article).queryByText("Anderson, James")) as HTMLElement,
			{ timeout: 10000 },
		);
		await userEvent.click(within(anderson).getByRole("button", { name: "Fall risk" }));
		const popover = within(await screen.findByRole("dialog", { name: "Fall risk" }));
		await userEvent.click(popover.getByRole("button", { name: "View fall prevention pathway" }));
		const pathway = within(await screen.findByRole("complementary", { name: "Pathway" }, { timeout: 5000 }));
		const section = within(await pathway.findByRole("region", { name: "Fall prevention pathway" }));
		await expect(section.getByText("Patient identified as at risk for falls")).toBeInTheDocument();
		await expect(section.getByText(/Hospital fall prevention protocol/)).toBeInTheDocument();
		await expect(section.getByText("Related event: Bed exit alarm")).toBeInTheDocument();
	},
};

/** The prototype's address, the frame's own (the test runs in the bare story frame). */
const addressParam = (name: string) => new URL(window.location.href).searchParams.get(name);

/**
 * A shared link opens the same place (Nov 11, 2026, user's call): the patient's tab, the panels and the chat in the
 * address open as they were, and each change goes back into it. Here Sarah Miller's EMR tab with Alerts open and the
 * chat beside it; then Chart, Alerts closed, Back, and the live feed.
 */
export const ShareableLink: Story = {
	beforeEach: () => {
		clearPrototypeLocation();
		const url = new URL(window.location.href);
		const link = { page: "monitoring", patient: "p1", tab: "emr", panels: "alerts", side: "chat" };
		for (const [name, value] of Object.entries(link)) url.searchParams.set(name, value);
		window.history.replaceState(window.history.state, "", url);
		return () => clearPrototypeLocation();
	},
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		// Opened as the link says.
		await expect(await canvas.findByRole("tab", { name: "EMR", selected: true }, { timeout: 10000 })).toBeInTheDocument();
		await expect(await canvas.findByRole("complementary", { name: "Alerts" })).toBeInTheDocument();
		await expect(await canvas.findByRole("complementary", { name: "Ask Intercept Live" })).toBeInTheDocument();
		// Each change goes into the address.
		await userEvent.click(canvas.getByRole("tab", { name: "Labs" }));
		await waitFor(() => expect(addressParam("tab")).toBe("labs"));
		await userEvent.click(canvas.getByRole("button", { name: "Close alerts" }));
		await waitFor(() => expect(addressParam("panels")).toBeNull());
		await expect(addressParam("side")).toBe("chat");
		// Back: no patient, so no tab either; the page's own panels go in instead.
		await userEvent.click(canvas.getByRole("button", { name: "Back to Monitoring" }));
		await waitFor(() => expect(addressParam("patient")).toBeNull());
		await expect(addressParam("tab")).toBeNull();
		// Her page has left (it has a Live feed button of its own, right of its tabs).
		await waitFor(() => expect(canvas.queryByRole("heading", { level: 1, name: "Miller, Sarah" })).toBeNull());
		await openLiveFeed(canvas, userEvent);
		await waitFor(() => expect(addressParam("feed")).toBe("1"));
	},
};

/**
 * The shift handoff in a shared link (PRD Shift handoff HND-012): `page=handoff` opens the clinician's handoff, `back`
 * the page under it. Back there puts that page in the address.
 */
export const ShareableLinkHandoff: Story = {
	beforeEach: () => {
		clearPrototypeLocation();
		const url = new URL(window.location.href);
		for (const [name, value] of Object.entries({ page: "handoff", back: "patients" })) url.searchParams.set(name, value);
		window.history.replaceState(window.history.state, "", url);
		return () => clearPrototypeLocation();
	},
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		await canvas.findByRole("main", { name: "Shift handoff" }, { timeout: 10000 });
		await expect(addressParam("page")).toBe("handoff");
		await expect(addressParam("back")).toBe("patients");
		await userEvent.click(canvas.getByRole("button", { name: "Patients" }));
		await waitFor(() => expect(addressParam("page")).toBe("patients"));
		await expect(addressParam("back")).toBeNull();
	},
};

/**
 * Start handoff opens the handoff in a new tab (PRD Shift handoff HND-013), and Monitoring stays as it was.
 * Pressed again, it brings that tab to the front. When the browser blocks it, the handoff opens in place.
 */
export const HandoffTab: Story = {
	beforeEach: () => clearPrototypeLocation({ onlyInTests: true }),
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		const handoff = { closed: false, focus: fn(), postMessage: fn() };
		const open = spyOn(window, "open").mockReturnValue(handoff as unknown as Window);
		try {
			const start = await canvas.findByRole("button", { name: "Start handoff" }, { timeout: 10000 });
			await userEvent.click(start);
			await expect(open).toHaveBeenCalledTimes(1);
			await expect(new URL(String(open.mock.calls[0][0])).searchParams.get("page")).toBe("handoff");
			// No window features: with them, it's a separate window instead of a tab.
			await expect(open.mock.calls[0][2]).toBeUndefined();
			await expect(canvas.queryByRole("main", { name: "Shift handoff" })).not.toBeInTheDocument();
			await expect(addressParam("page")).toBe("monitoring");
			await userEvent.click(start);
			await expect(open).toHaveBeenCalledTimes(1);
			await expect(handoff.focus).toHaveBeenCalledTimes(2);
			// Closed, then blocked by the browser: in place.
			handoff.closed = true;
			open.mockReturnValue(null);
			await userEvent.click(start);
			await expect(await canvas.findByRole("main", { name: "Shift handoff" })).toBeInTheDocument();
		} finally {
			open.mockRestore();
		}
	},
};

/**
 * Review handoff opens the handoff the clinician received in a new tab too (PRD Shift handoff HND-013), its
 * sender in the address, and the notice goes. What they do there comes back here: acknowledging says they have the
 * patients.
 */
export const ReviewHandoffTab: Story = {
	beforeEach: () => clearPrototypeLocation({ onlyInTests: true }),
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		const tab = { closed: false, focus: fn(), postMessage: fn() };
		const open = spyOn(window, "open").mockReturnValue(tab as unknown as Window);
		try {
			await canvas.findByRole("button", { name: "Start handoff" }, { timeout: 10000 });
			const mark = sampleShiftHandoff.nextShift[0];
			const { name, initials } = sampleUser;
			const patient: HandoffPatient = {
				id: "p1",
				name: "Miller, Sarah",
				fullName: "Sarah Miller",
				location: "Sidney Regional · MICU · Bed 11",
				hospitalId: "sidney",
				initials: "SM",
				summary: "",
				watch: "",
				items: [],
				happened: [],
			};
			sendShiftHandoff(mark, {
				patients: [patient],
				recipients: [{ id: "me", name, initials, role: "Intensivist" }],
				recipientOf: () => "me",
			});
			await userEvent.click(await screen.findByRole("button", { name: "Review handoff" }, { timeout: 5000 }));
			await expect(open).toHaveBeenCalledTimes(1);
			const address = new URL(String(open.mock.calls[0][0])).searchParams;
			await expect(address.get("page")).toBe("handoff");
			await expect(address.get("from")).toBe(mark.name);
			await expect(canvas.queryByRole("main", { name: "Shift handoff" })).not.toBeInTheDocument();
			await waitFor(() => expect(screen.queryByRole("button", { name: "Review handoff" })).not.toBeInTheDocument());
			window.postMessage(
				{ source: "intercept-live-handoff", kind: "acknowledged", clinician: name, from: mark.name, count: 1 },
				window.location.origin,
			);
			await expect(await screen.findByText(`You have ${mark.name}'s patient`)).toBeInTheDocument();
		} finally {
			open.mockRestore();
			resetShiftHandoffs();
		}
	},
};

/**
 * The Messages tab's unread dot (PRD Messages MSG-026): Sarah Miller's conversation with Kelly Ortiz is urgent and
 * unread, so her page's Messages tab carries a red dot, read as "Urgent unread messages". Opening the tab opens that
 * conversation, which reads it, and the dot goes: nothing about her is left unread.
 */
export const MessagesTabUnreadDot: Story = {
	beforeEach: () => {
		clearPrototypeLocation();
		const url = new URL(window.location.href);
		for (const [name, value] of Object.entries({ page: "monitoring", patient: "p1", tab: "overview" })) url.searchParams.set(name, value);
		window.history.replaceState(window.history.state, "", url);
		return () => clearPrototypeLocation();
	},
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, canvasElement, userEvent }) => {
		const tab = await canvas.findByRole("tab", { name: "Messages, Urgent unread messages" }, { timeout: 10000 });
		// The Sidebar's Messages dot is red too while an urgent conversation is unread.
		await expect(canvas.getByRole("link", { name: "Messages, Urgent unread" })).toBeInTheDocument();
		const dot = () => canvasElement.querySelector("[data-slot='tab-unread-dot']");
		await expect(dot()).toHaveAttribute("data-unread", "urgent");
		await userEvent.click(tab);
		await waitFor(() => expect(canvas.getByRole("tab", { name: "Messages", selected: true })).toBeInTheDocument());
		await waitFor(() => expect(dot()).not.toHaveAttribute("data-unread"));
	},
};

/**
 * The alert modal's panels in a shared link (`alertPanels`): Sarah Miller's alert opens with Messages out, and closing
 * the modal takes the alert and its panels out of the address.
 */
export const ShareableLinkAlert: Story = {
	beforeEach: () => {
		clearPrototypeLocation();
		const url = new URL(window.location.href);
		const link = { page: "monitoring", alert: "p1", alertPanels: "messages" };
		for (const [name, value] of Object.entries(link)) url.searchParams.set(name, value);
		window.history.replaceState(window.history.state, "", url);
		return () => clearPrototypeLocation();
	},
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ userEvent }) => {
		const alert = within(await screen.findByRole("dialog", {}, { timeout: 10000 }));
		await expect(await alert.findByRole("complementary", { name: "Care team chat" })).toBeInTheDocument();
		await waitFor(() => expect(addressParam("alertPanels")).toBe("messages"));
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(addressParam("alert")).toBeNull());
		await expect(addressParam("alertPanels")).toBeNull();
	},
};

/**
 * Scenario 1, steps 4 to 6: in Hayes's alert the intensivist opens Pathway (back Nov 11, 2026, user's
 * call), accepts the CHF pathway and keeps her at Chadron. A few seconds later it's 06:00: both checkpoints pass, the
 * panel logs Transfer avoided, her alert resolves (by her bedside nurse) and her card settles at NEWS2 3, Low. Reopened,
 * the alert keeps the decision, and her page's Care plan tracks it.
 */
export const Scenario1Resolution: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Prototype" }));
		await userEvent.click(await screen.findByRole("menuitem", { name: "Scenario 1: Heart failure" }));
		const hayes = () => canvas.getAllByRole("article").find((article) => within(article).queryByText("Hayes, Margaret"));
		await waitFor(() => expect(within(hayes() as HTMLElement).getByRole("button", { name: /Open alert/ })).toBeInTheDocument(), {
			timeout: 4000,
		});
		await userEvent.click(within(hayes() as HTMLElement).getByRole("button", { name: /Open alert/ }));
		const modal = within(await screen.findByRole("dialog"));
		await userEvent.click(modal.getByRole("button", { name: "Pathway" }));
		const pathway = within(await modal.findByRole("complementary", { name: "Pathway" }));
		await userEvent.click(await pathway.findByRole("button", { name: "Accept" }));
		const panel = within(await pathway.findByRole("region", { name: "Keep or transfer" }));
		await userEvent.click(panel.getByRole("button", { name: "Keep at Chadron" }));
		// The form's own button: the one that opened it may still be fading out.
		const form = within(await panel.findByRole("form", { name: "Keep at Chadron" }));
		await userEvent.type(form.getByRole("textbox", { name: "Why keep at Chadron?" }), "BiPAP and RT are here");
		await userEvent.click(form.getByRole("button", { name: "Keep at Chadron" }));
		// 06:00, while the alert is open: the checkpoints pass and the transfer is avoided.
		await expect(await panel.findByText("Transfer avoided", {}, { timeout: 10000 })).toBeInTheDocument();
		await expect(panel.getAllByText(/Passed/)).toHaveLength(2);
		await expect(await modal.findByText(/Resolved by Kayla Brandt, RN/)).toBeInTheDocument();
		// Closed and reopened, the decision and the outcome stay.
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		const card = within(hayes() as HTMLElement);
		await waitFor(() => expect(card.getByText(/NEWS2: 3/)).toBeInTheDocument());
		// Once the Critical bar has faded out, only the Resolved one is left.
		await waitFor(() => expect(card.getAllByRole("button", { name: /Open alert/ })).toHaveLength(1));
		await userEvent.click(card.getByRole("button", { name: /Open alert/ }));
		const reopened = within(await screen.findByRole("dialog"));
		await expect(await reopened.findByText(/Keeping at Chadron/)).toBeInTheDocument();
		await expect(reopened.getByText("Transfer avoided")).toBeInTheDocument();
		// Her page tracks it all in the care plan.
		await userEvent.click(reopened.getByRole("button", { name: "Hayes, Margaret, open patient" }));
		const plan = within(await screen.findByRole("region", { name: "Care plan" }, { timeout: 5000 }));
		await expect(plan.getByText("Keeping at Chadron")).toBeInTheDocument();
		await expect(plan.getByText("Transfer avoided")).toBeInTheDocument();
	},
};

/**
 * The Prototype menu's "Scenario 6: After the ICU": Margaret Hayes is ready to go home on day 4. Her notice opens her
 * page's Discharge section, where the intensivist sends her primary-care handoff; her readmission risk is High, so the
 * next notice opens the Inbox, with the hub tele-RN's 72-hour phone check on it. Days later she's back at Chadron's ED,
 * matched to her stay, with a High alert: accepting the ED's diuretic pathway sends her home without admission, and the
 * last notice opens Analytics, the month's outcomes.
 */
export const Scenario6AfterTheIcu: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		const hayes = () => canvas.queryAllByRole("article").find((article) => within(article).queryByText("Hayes, Margaret"));
		// Her avatar's color, the same on every page, toast and alert, before and after she leaves Monitoring.
		const toneIn = (element: Element | null | undefined) =>
			element?.querySelector("[data-slot='avatar-fallback']")?.getAttribute("data-tone");
		await waitFor(() => expect(toneIn(hayes())).toBeTruthy());
		const tone = toneIn(hayes());
		await userEvent.click(canvas.getByRole("button", { name: "Prototype" }));
		await userEvent.click(await screen.findByRole("menuitem", { name: "Scenario 6: After the ICU" }));
		// 1. The handoff, in her Discharge section.
		await userEvent.click(await screen.findByRole("button", { name: "Review handoff" }, { timeout: 5000 }));
		const transition = within(await canvas.findByRole("region", { name: "Transition of care" }, { timeout: 5000 }));
		await expect(transition.getByRole("article", { name: "Margaret Hayes, 72, F" })).toBeInTheDocument();
		await expect(transition.getByText("High")).toBeInTheDocument();
		await userEvent.click(transition.getByRole("button", { name: "Send to clinic" }));
		await expect(await transition.findByText(/Sent to Chadron Rural Health Clinic/)).toBeInTheDocument();
		// 2. The follow-up, on the hub tele-RN's list: its row links to the Inbox (the notice waits while her page is open).
		await userEvent.click(await transition.findByRole("button", { name: "Open Inbox" }, { timeout: 8000 }));
		const todo = within(await canvas.findByRole("table", { name: "To do" }, { timeout: 5000 }));
		await expect(todo.getByText("72-hour nurse phone check")).toBeInTheDocument();
		await expect(todo.getByText(/For Ava Brooks, RN/)).toBeInTheDocument();
		await expect(toneIn(todo.getByText("72-hour nurse phone check").closest("tr"))).toBe(tone);
		// 3. Day 11: back at Chadron's ED, matched, with a High alert.
		await userEvent.click(canvas.getByRole("link", { name: /^Monitoring/ }));
		await waitFor(() => expect(within(hayes() as HTMLElement).getByRole("button", { name: /Open alert/ })).toBeInTheDocument(), {
			timeout: 35000,
		});
		await expect(toneIn(hayes())).toBe(tone);
		await userEvent.click(within(hayes() as HTMLElement).getByRole("button", { name: /Open alert/ }));
		const dialog = await screen.findByRole("dialog", { name: "Weight up 1.5 kg since discharge, new orthopnea, HFrEF" });
		await expect(toneIn(dialog)).toBe(tone);
		const modal = within(dialog);
		await userEvent.click(modal.getByRole("button", { name: "Pathway" }));
		const pathway = within(await modal.findByRole("complementary", { name: "Pathway" }));
		await expect(await pathway.findByText("Heart failure: diuretic adjustment in the ED")).toBeInTheDocument();
		await userEvent.click(await pathway.findByRole("button", { name: "Accept" }));
		await userEvent.keyboard("{Escape}");
		// 4. Home without admission; the last notice opens the outcomes.
		await userEvent.click(await screen.findByRole("button", { name: "Open outcomes" }, { timeout: 12000 }));
		await expect(await canvas.findByRole("heading", { level: 1, name: "Outcomes" }, { timeout: 5000 })).toBeInTheDocument();
	},
};

/**
 * The Prototype menu's "Scenario 2: COPD": Dale Reynolds isn't on Monitoring until it's picked; 1.5 s later Alliance's
 * ED requests the hub's consult and he joins with his Critical alert. On the video consult, Alliance's connection drops:
 * the call goes on as audio, in low-bandwidth mode, and the BiPAP's photo arrives. The intensivist opens Pathway,
 * accepts the COPD pathway and keeps him at Alliance: air is grounded and the road closed, so there's no transfer to
 * pick. A few seconds later it's 2 h on NIV: both checkpoints pass, his alert resolves (by his nurse) and
 * his card settles at NEWS2 5.
 */
export const Scenario2Copd: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		const reynolds = () => canvas.queryAllByRole("article").find((article) => within(article).queryByText("Reynolds, Dale"));
		await expect(reynolds()).toBeUndefined();
		await userEvent.click(canvas.getByRole("button", { name: "Prototype" }));
		await userEvent.click(await screen.findByRole("menuitem", { name: "Scenario 2: COPD" }));
		await waitFor(() => expect(within(reynolds() as HTMLElement).getByRole("button", { name: /Open alert/ })).toBeInTheDocument(), {
			timeout: 4000,
		});
		await userEvent.click(within(reynolds() as HTMLElement).getByRole("button", { name: /Open alert/ }));
		const modal = within(await screen.findByRole("dialog", { name: "pH 7.24 and PaCO₂ 78 on arrival, severe COPD, on BiPAP" }));
		// Step 2: 6 s after the call is on, Alliance's connection drops. The call goes on as audio, the banner says so, the
		// monitor's numbers are held, and the BiPAP's photo arrives 8 s later.
		await userEvent.click(modal.getByRole("button", { name: "Video consult" }));
		// Live: the calling screen (which names the nurse too) has gone, and the nurse's label is on the video.
		await waitFor(
			() => {
				expect(modal.queryByText(/^Calling /)).not.toBeInTheDocument();
				expect(modal.getByText("Megan Foster, RN")).toBeInTheDocument();
			},
			{ timeout: 7000 },
		);
		await expect(await modal.findByText("Low-bandwidth mode", {}, { timeout: 10000 })).toBeInTheDocument();
		await expect(modal.getByText("Low bandwidth:")).toBeInTheDocument();
		await expect(await modal.findByText("Video paused for low bandwidth", {}, { timeout: 5000 })).toBeInTheDocument();
		await expect(await modal.findByText("BiPAP screen", {}, { timeout: 12000 })).toBeInTheDocument();
		await userEvent.click(modal.getByRole("button", { name: "Pathway" }));
		const pathway = within(await modal.findByRole("complementary", { name: "Pathway" }));
		await expect(await pathway.findByText("COPD exacerbation pathway")).toBeInTheDocument();
		await userEvent.click(await pathway.findByRole("button", { name: "Accept" }));
		const panel = within(await pathway.findByRole("region", { name: "Keep or transfer" }));
		await expect(panel.getByText(/Grounded by the storm/)).toBeInTheDocument();
		await expect(panel.getByText(/Highway to Scottsbluff closed/)).toBeInTheDocument();
		await userEvent.click(panel.getByRole("button", { name: "Keep at Alliance" }));
		const form = within(await panel.findByRole("form", { name: "Keep at Alliance" }));
		await userEvent.type(form.getByRole("textbox", { name: "Why keep at Alliance?" }), "No way out tonight; NIV with checkpoints");
		await userEvent.click(form.getByRole("button", { name: "Keep at Alliance" }));
		// 2 h on NIV, while the alert is open: the blood gases' photos and Megan's note arrive, and Messages opens on its own
		// in Pathway's place.
		await expect(await modal.findByText("Blood gas, 2 h on BiPAP", {}, { timeout: 10000 })).toBeInTheDocument();
		await expect(await modal.findByText(/Resolved by Megan Foster, RN/)).toBeInTheDocument();
		// Back to Pathway: both checkpoints passed and no transfer was needed.
		await userEvent.click(modal.getByRole("button", { name: "Pathway" }));
		const resolved = within(await modal.findByRole("region", { name: "Keep or transfer" }));
		await expect(await resolved.findByText("Transfer avoided")).toBeInTheDocument();
		await expect(resolved.getAllByText(/Passed/)).toHaveLength(2);
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await waitFor(() => expect(within(reynolds() as HTMLElement).getByText(/NEWS2: 5/)).toBeInTheDocument());
	},
};

/**
 * The same screen without the scripted feed: the sample as it starts, alerts unchanged, the monitors still live. The
 * Sidebar's Monitoring carries the worst open alert's dot, flashing: Miller's Critical sepsis alert.
 */
export const Static: Story = {
	play: async ({ canvas }) => {
		const monitoring = await canvas.findByRole("button", { name: "Monitoring, Critical alert" });
		await expect(monitoring.querySelector("[data-slot='sidebar-menu-button-alert']")).toHaveAttribute("data-severity", "critical");
	},
};

/**
 * Sort by offers Last name (the default), Recently viewed, Alert severity, Latest alert, NEWS2 score, NEWS2 change and
 * Admission date (Dec 7, 2026, user's call). NEWS2 score puts Miller (17) first. The Active alerts chip orders the
 * patients by who to see first, Alert severity's order: Miller (Critical), Erickson (High), Lambert (Medium), then the
 * Lows; the menu shows Alert severity, disabled, until the chip is off. The Sepsis chip shows Sepsis urgency the same way.
 */
export const SortOrders: Story = {
	play: async ({ canvas, userEvent }) => {
		const sort = canvas.getByRole("combobox", { name: "Sort by" });
		await expect(sort).toHaveTextContent("Last name");
		await userEvent.click(sort);
		const options = await within(document.body).findAllByRole("option");
		await expect(options.map((option) => option.textContent)).toEqual([
			"Last name",
			"Recently viewed",
			"Alert severity",
			"Latest alert",
			"NEWS2 score",
			"NEWS2 change",
			"Admission date",
		]);
		const names = () =>
			canvas.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent?.split(",")[0]);
		await userEvent.click(options[4]);
		await waitFor(() => expect(names()[0]).toBe("Miller"));
		await userEvent.click(canvas.getByRole("combobox", { name: "Sort by" }));
		await userEvent.click(await within(document.body).findByRole("option", { name: "Last name" }));
		// Active alerts orders by who to see first instead: Miller (Critical), Erickson (High), Lambert (Medium), then the
		// Lows by acuity band, Johnson (NEWS2 15, High) first, then the three Low bands by the longest wait: Carlson
		// (22 min), Hughes (12 min), Anderson (1 min).
		await userEvent.click(canvas.getByRole("button", { name: /Active alerts/ }));
		await waitFor(() =>
			expect(names()).toEqual(["Miller", "Erickson", "Lambert", "Johnson", "Carlson", "Hughes", "Anderson"]),
		);
		// Meanwhile the menu shows the chip's order, Alert severity, disabled with the reason; the clinician's sort comes
		// back when the chip is off.
		const locked = canvas.getByRole("combobox", { name: "Sort by" });
		await expect(locked).toHaveTextContent("Alert severity");
		await expect(locked).toBeDisabled();
		await expect(locked).toHaveAccessibleDescription("Active alerts sorts by alert severity");
		await userEvent.click(canvas.getByRole("button", { name: /Active alerts/ }));
		await waitFor(() => expect(canvas.getByRole("combobox", { name: "Sort by" })).toHaveTextContent("Last name"));
		await expect(canvas.getByRole("combobox", { name: "Sort by" })).toBeEnabled();
		// Sepsis sets its own order, Sepsis urgency, which the menu doesn't offer: shown the same way.
		await userEvent.click(canvas.getByRole("button", { name: /^Sepsis \d/, pressed: false }));
		const sepsisLocked = canvas.getByRole("combobox", { name: "Sort by" });
		await waitFor(() => expect(sepsisLocked).toHaveTextContent("Sepsis urgency"));
		await expect(sepsisLocked).toBeDisabled();
		await expect(sepsisLocked).toHaveAccessibleDescription("Sepsis sorts by sepsis urgency");
		await userEvent.click(canvas.getByRole("button", { name: /^Sepsis \d/, pressed: true }));
		await waitFor(() => expect(canvas.getByRole("combobox", { name: "Sort by" })).toHaveTextContent("Last name"));
	},
};

/**
 * Values outside their alarm limits are marked ▲ / ▼ by their label, in place, alert or not: Moore's and Clark's
 * pressures have drifted without one. There's no "Outside limits" filter; the panel stays whole.
 */
export const OutsideLimits: Story = {
	play: async ({ canvas }) => {
		const moore = within(canvas.getByRole("region", { name: "Bedside monitor, Moore, Patricia" }));
		await expect(moore.getByText(/below alarm limits/)).toBeInTheDocument();
		const clark = within(canvas.getByRole("region", { name: "Bedside monitor, Clark, Jennifer" }));
		await expect(clark.getByText(/above alarm limits/)).toBeInTheDocument();
	},
};

/**
 * The monitor-view buttons (Full is the default): Condensed view shows the ECG strip over the four numerics on every
 * card; Minimal view swaps every card for the Patients page's (no monitor, the score and tags kept) and turns Card
 * monitor off; Full view brings back the four waveform lanes.
 */
export const MonitorViews: Story = {
	play: async ({ canvas, canvasElement, userEvent }) => {
		const expandedCards = () => canvasElement.querySelectorAll("[data-slot='patient-monitoring-card'][data-expanded]");
		const monitoringCards = () => canvasElement.querySelectorAll("[data-slot='patient-monitoring-card']");
		const censusCards = () => canvasElement.querySelectorAll("[data-slot='patient-census-card']");
		const scores = () => canvas.queryAllByText(/^NEWS2: /);
		await expect(expandedCards()).toHaveLength(sampleMonitoringPatients.length);
		await userEvent.click(canvas.getByRole("button", { name: "Condensed view" }));
		await waitFor(() => expect(expandedCards()).toHaveLength(0));
		await expect(scores().length).toBeGreaterThan(0);
		await userEvent.click(canvas.getByRole("button", { name: "Minimal view" }));
		await waitFor(() => expect(censusCards()).toHaveLength(sampleMonitoringPatients.length));
		await expect(monitoringCards()).toHaveLength(0);
		await expect(scores().length).toBeGreaterThan(0);
		await expect(canvas.getByRole("group", { name: "Card monitor" }).querySelector("button:disabled")).not.toBeNull();
		await userEvent.click(canvas.getByRole("button", { name: "Full view" }));
		await waitFor(() => expect(expandedCards()).toHaveLength(sampleMonitoringPatients.length));
		await waitFor(() => expect(scores().length).toBeGreaterThan(0));
	},
};

/**
 * Protocols lists the protocols tracking the patients, Virtual Sepsis the only one; Open shows its page, Monitoring
 * narrowed to the patients on sepsis watch, under a "Protocols › Virtual Sepsis" breadcrumb, while the Sidebar keeps
 * Protocols current (Virtual Sepsis isn't a Sidebar row since Nov 20, 2026; PRD Sidebar NAV-044). The breadcrumb leads
 * back.
 */
export const ProtocolsOpensVirtualSepsis: Story = {
	args: { defaultPage: "Protocols" },
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas }) => {
		const nav = within(await canvas.findByRole("navigation", { name: /main/i }));
		await expect(nav.queryByRole("button", { name: /^Virtual Sepsis/ })).toBeNull();
		await expect(nav.getByRole("link", { name: /^Protocols/ })).toHaveAttribute("aria-current", "page");
		const table = within(await canvas.findByRole("table", { name: "Protocols" }));
		await expect(table.getByText("Virtual Sepsis")).toBeVisible();
		await userEvent.click(table.getByRole("button", { name: "Open Virtual Sepsis" }));

		const crumbs = within(await canvas.findByRole("navigation", { name: "Breadcrumb" }));
		await expect(crumbs.getByText("Virtual Sepsis")).toHaveAttribute("aria-current", "page");
		await expect(nav.getByRole("link", { name: /^Protocols/ })).toHaveAttribute("aria-current", "page");

		await userEvent.click(crumbs.getByRole("button", { name: "Protocols" }));
		await canvas.findByRole("table", { name: "Protocols" });
	},
};

/**
 * Virtual Sepsis leads with its compliance summary (PRD Virtual Sepsis VSP-004): one hospital's finished cases, SEP-1 and
 * the hospital's own protocol as two results. Under All hospitals the hospital is picked in it, any the clinician covers;
 * on a hospital's tab it follows the tab. Alliance has no protocol of its own, Bridgeport no finished cases.
 */
export const SepsisBundleCompliance: Story = {
	args: { defaultPage: "Virtual Sepsis" },
	play: async ({ canvas, userEvent }) => {
		const summary = within(await canvas.findByRole("region", { name: "Sepsis bundle compliance" }));
		await expect(within(summary.getByRole("region", { name: /^SEP-1/ })).getByText("18 of 22 cases")).toBeVisible();
		await expect(within(summary.getByRole("region", { name: /^Hospital protocol/ })).getByText("15 of 22 cases")).toBeVisible();
		const pick = async (name: string) => {
			await userEvent.click(summary.getByRole("combobox", { name: "Hospital" }));
			await userEvent.click(await screen.findByRole("option", { name }));
		};
		await pick("Alliance Community");
		await expect(await summary.findByText("3 of 4 cases")).toBeVisible();
		await expect(summary.getByText("No hospital protocol set up")).toBeVisible();
		await pick("Bridgeport Valley");
		await expect(await summary.findByText("No finished sepsis cases in the last 30 days")).toBeVisible();
		await expect(summary.queryByText(/%/)).not.toBeInTheDocument();
		await userEvent.click(canvas.getByRole("tab", { name: /^Sidney/ }));
		await expect(await summary.findByText("18 of 22 cases")).toBeVisible();
		await expect(summary.queryByRole("combobox")).not.toBeInTheDocument();
	},
};

/** Nobody on sepsis watch: the compliance summary stays, over the page's empty state. */
export const SepsisBundleComplianceNoPatients: Story = {
	args: { defaultPage: "Virtual Sepsis", patients: [] },
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("region", { name: "Sepsis bundle compliance" })).toBeInTheDocument();
		await expect(canvas.getByText("No patients on sepsis watch")).toBeInTheDocument();
	},
};

/** No patients on the panel: the summary reads 0 and an empty state explains what will appear. */
export const Empty: Story = {
	args: { patients: [] },
};

/**
 * A hospital with no patients at all (here Bridgeport, its five left out of the roster): its tab says so, "No patients
 * at Bridgeport Valley", rather than blaming the filters, and Show all hospitals goes back to everyone.
 */
export const EmptyHospital: Story = {
	args: {
		patients: sampleMonitoringPatients.filter((patient) => patient.hospitalId !== "bridgeport"),
		censusPatients: samplePatients.filter((patient) => patient.hospitalId !== "bridgeport"),
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("tab", { name: /^Bridgeport/ }));
		await waitFor(() => expect(canvas.getByText("No patients at Bridgeport Valley")).toBeVisible());
		await expect(canvas.queryByText("No patients match these filters")).not.toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "Show all hospitals" }));
		await waitFor(() => expect(canvas.getByRole("tab", { name: /^All hospitals/ })).toHaveAttribute("aria-selected", "true"));
		await expect(canvas.queryByText("No patients at Bridgeport Valley")).not.toBeInTheDocument();
	},
};

/** Filters that match nobody (CCU and ECMO): an empty state with Clear filters, which brings every patient back. */
export const NoMatches: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
		await userEvent.click(await screen.findByRole("checkbox", { name: "CCU" }));
		await userEvent.click(screen.getByRole("checkbox", { name: "ECMO" }));
		await userEvent.click(screen.getByRole("button", { name: "Done" }));
		// The empty state Reveals in (opacity 0 → 1), so wait for it to finish appearing.
		await waitFor(() => expect(canvas.getByText("No patients match these filters")).toBeVisible());
	},
};

/**
 * The Filters panel, as on the Census: Unit, Highest alert, Outside alarm limits (per parameter, and Not reporting; a
 * picked option holds the patients who matched then), Organ support and Code status & safety. It opens where the live
 * feed does, one at a time.
 */
export const Filters: Story = {
	play: async ({ canvas, userEvent }) => {
		await expect(canvas.queryByRole("combobox", { name: "Unit" })).not.toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
		await userEvent.click(await screen.findByRole("checkbox", { name: "Ventilated" }));
		// Six ventilated: Walter Pierce (Regional West, Scenario 5) joined the five on Nov 17, 2026.
		await expect(screen.getByText(`6 of ${sampleMonitoringPatients.length} patients in this view`)).toBeInTheDocument();
		// A modal: the page behind is hidden from assistive tech until Done closes the sheet.
		await userEvent.click(screen.getByRole("button", { name: "Done" }));
		await waitFor(() => expect(screen.queryByRole("dialog", { name: "Filters" })).not.toBeInTheDocument());
		await expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent(/^6 patients/);
		const filtersButton = canvas.getByRole("button", { name: "Filters, 1 picked" });
		await expect(filtersButton).toHaveAttribute("aria-expanded", "false");
		await userEvent.click(filtersButton);
		await userEvent.click(await screen.findByRole("button", { name: "Clear all" }));
		// With nothing picked, the footer (Clear all, Done) leaves; the close button closes the sheet.
		await waitFor(() => expect(screen.queryByRole("button", { name: "Done" })).not.toBeInTheDocument());
		await userEvent.click(screen.getByRole("button", { name: "Close Filters" }));
		await waitFor(() =>
			expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent(
				new RegExp(`^${sampleMonitoringPatients.length} patients`),
			),
		);
	},
};

/**
 * Everyone's live feed (Nov 11, 2026, user's calls): a log, each line starting with its patient as the chat's patient
 * rows. An open alert's line opens the alert (here, without alert details, the patient's page, the shell's fallback);
 * the actions (Acknowledge, Escalate, Resolve) are in the alert modal, no longer in the feed.
 */
export const FeedLineOpensAlert: Story = {
	play: async ({ canvas, userEvent }) => {
		const feed = await openLiveFeed(canvas, userEvent);
		const log = within(feed.getByRole("log", { name: "Live feed" }));
		const line = log.getAllByRole("button", { name: /Critical alert: / }).find((button) => button.textContent?.includes("Miller, Sarah"));
		await expect(line).toBeDefined();
		await userEvent.click(line as HTMLElement);
		await expect(await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" })).toBeInTheDocument();
	},
};

/** The feed's filter, in its header left of ×, as the Messages panel's: unchecking Alerts leaves every other kind. */
export const FeedFilters: Story = {
	play: async ({ canvas, userEvent }) => {
		const feed = await openLiveFeed(canvas, userEvent);
		const all = within(feed.getByRole("log", { name: "Live feed" })).getAllByRole("listitem").length;
		await userEvent.click(feed.getByRole("button", { name: "Filter live feed" }));
		await userEvent.click(await screen.findByRole("menuitemcheckbox", { name: "Alerts" }));
		// Counted in the DOM: the open menu hides the page from role queries.
		const lines = () => [...feed.getByRole("log", { name: "Live feed", hidden: true }).querySelectorAll("li")];
		await waitFor(() => expect(lines().length).toBeLessThan(all));
		for (const line of lines()) await expect(line.textContent).not.toMatch(/Alert: /);
	},
};

/**
 * The live feed panel: "Live feed" in the hospital bar opens everyone's log right of the canvas, like the chat on the
 * left; it resizes from its left edge, and its close button, Escape inside it or the link again closes it.
 */
export const LiveFeedPanel: Story = {
	play: async ({ canvas, userEvent }) => {
		const link = canvas.getByRole("button", { name: /^Live feed/ });
		await expect(link).toHaveAttribute("aria-expanded", "false");
		const panel = await openLiveFeed(canvas, userEvent);
		await expect(link).toHaveAttribute("aria-expanded", "true");
		// Each line names its patient, with the avatar, as the chat's patient rows.
		const firstLine = within(panel.getByRole("log", { name: "Live feed" })).getAllByRole("listitem")[0];
		await expect(firstLine.querySelector("[data-slot='avatar']")).not.toBeNull();
		await expect(panel.getByRole("separator", { name: "Resize Live feed" })).toBeInTheDocument();
		// The feed lists every alert, so the toasts hide (paused) while it's open and come back when it closes.
		const toasts = () => document.querySelector("[data-slot='toaster-region']");
		await waitFor(() => expect(toasts()).toHaveAttribute("data-hidden"));
		await userEvent.click(panel.getByRole("button", { name: "Close Live feed" }));
		await waitFor(() => expect(canvas.queryByRole("complementary", { name: "Live feed" })).not.toBeInTheDocument());
		await waitFor(() => expect(toasts()).not.toHaveAttribute("data-hidden"));
		// The link toggles it too.
		await openLiveFeed(canvas, userEvent);
		await userEvent.click(link);
		await waitFor(() => expect(canvas.queryByRole("complementary", { name: "Live feed" })).not.toBeInTheDocument());
	},
};

/** Compact density: smaller cards, five a row at 1728. */
export const Compact: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Compact" }));
		await waitFor(() => expect(canvas.getAllByRole("article")[0]).toHaveAttribute("data-size", "sm"));
	},
};

/** List density: one row per patient, the primary numerics as columns, marked when outside their limits. */
export const List: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "List" }));
		const table = within(await canvas.findByRole("table"));
		await expect(table.getAllByRole("row")).toHaveLength(sampleMonitoringPatients.length + 1);
		await expect(table.getByRole("button", { name: "Miller, Sarah" })).toBeVisible();
	},
};

/**
 * The List's column headers sort, as the Patients table's (DESIGN.md "Tables sort by their column headers"): a click sorts
 * by the column (a vital highest first), the second reverses it, the third goes back to Last name. The Sort menu names a column sort while it's on, and
 * picking Last name there returns to it.
 */
export const ListSortByColumn: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "List" }));
		const table = within(await canvas.findByRole("table"));
		const header = (name: RegExp) => table.getByRole("columnheader", { name });
		await expect(header(/^Patient/)).toHaveAttribute("aria-sort", "ascending");

		await userEvent.click(table.getByRole("button", { name: "HR bpm" }));
		await waitFor(() => expect(header(/^HR/)).toHaveAttribute("aria-sort", "descending"));
		await expect(header(/^Patient/)).toHaveAttribute("aria-sort", "none");
		const sort = canvas.getByRole("combobox", { name: "Sort by" });
		await expect(sort).toHaveTextContent("HR");

		await userEvent.click(table.getByRole("button", { name: "HR bpm" }));
		await waitFor(() => expect(header(/^HR/)).toHaveAttribute("aria-sort", "ascending"));

		await userEvent.click(table.getByRole("button", { name: "HR bpm" }));
		await waitFor(() => expect(header(/^HR/)).toHaveAttribute("aria-sort", "none"));
		await expect(header(/^Patient/)).toHaveAttribute("aria-sort", "ascending");
		await expect(sort).toHaveTextContent("Last name");

		await userEvent.click(table.getByRole("button", { name: "Alert" }));
		await waitFor(() => expect(header(/^Alert/)).toHaveAttribute("aria-sort", "descending"));

		await userEvent.click(sort);
		await userEvent.click(await screen.findByRole("option", { name: "Last name" }));
		await waitFor(() => expect(header(/^Patient/)).toHaveAttribute("aria-sort", "ascending"));
	},
};

/** 1 h trends in condensed monitors: each card shows its numerics over their last hour instead of the ECG strip. */
export const Trends: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Condensed view" }));
		await userEvent.click(canvas.getByRole("button", { name: "1 h trends" }));
		await waitFor(() => expect(canvas.queryByText("II")).not.toBeInTheDocument());
	},
};

/** 1 h trends in the full monitors (the default): each lane is a parameter's last hour; ECG strip brings back waveforms. */
export const FullTrends: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "1 h trends" }));
		await waitFor(() => expect(canvas.getAllByText("HR · 1 h")).toHaveLength(sampleMonitoringPatients.length));
		await userEvent.click(canvas.getByRole("button", { name: "ECG strip" }));
		await waitFor(() => expect(canvas.queryByText("HR · 1 h")).not.toBeInTheDocument());
		await expect(canvas.getAllByText("Pleth")).toHaveLength(sampleMonitoringPatients.length);
	},
};

/**
 * The Outside limits filter keeps the patients outside their alarm limits when it's pressed: Miller, Johnson, Walker,
 * Moore and Clark (Hayes only once Scenario 1 plays). Membership holds while readings move; pressing it again shows everyone.
 */
export const OutsideLimitsFilter: Story = {
	play: async ({ canvas, userEvent }) => {
		const chip = canvas.getByRole("button", { name: /Outside limits/ });
		await expect(chip).toHaveTextContent(/Outside limits\s*·\s*5/);
		await userEvent.click(chip);
		await waitFor(() => expect(canvas.getAllByRole("article")).toHaveLength(5));
		await userEvent.click(chip);
		await waitFor(() => expect(canvas.getAllByRole("article")).toHaveLength(sampleMonitoringPatients.length));
	},
};

function LiveMonitoring(props: MonitoringProps) {
	const {
		patients: fed,
		alerts,
		everyAlert,
		notices,
		caption,
		startScenario,
		withScenarioCensus,
		withScenarioRecords,
		withScenarioAlertDetails,
		withScenarioActivity,
		onPathwayDecision,
		onTransferDecision,
		onDischargeDecision,
		onTransitionDecision,
		withScenarioInbox,
		onBundleDecision,
		onConsultChange,
		onConsultNote,
		logAlertAction,
	} = useSampleLiveFeed();
	// The page and patient in the address (`?page=…&patient=…`), so a copied link opens the same place.
	const location = usePrototypeLocation(interceptLivePages, {
		page: props.defaultPage ?? "Monitoring",
		patient: props.defaultPatient,
	});
	const patients = useLivePatients(fed);
	// The scenarios change their patients' Census cards and records too (and add Scenario 2's arrival), so the Census page, their details and the chat follow.
	const censusPatients = props.censusPatients && withScenarioCensus(props.censusPatients);
	const scenarioRecords = props.patientRecords && withScenarioRecords(props.patientRecords);
	const alertDetails = withScenarioAlertDetails(
		sampleAlertDetails({ alerts: everyAlert, censusPatients, monitoringPatients: patients, records: scenarioRecords }),
	);
	// Her page tracks what was done and decided: the activity log, the care plan, the orders and the consult note.
	const patientRecords = scenarioRecords && withScenarioActivity(scenarioRecords, alertDetails);
	// Every alert action goes in the log, wherever it was taken.
	const live = useLiveAskIntercept(
		alerts,
		patients,
		(alertId, action) => {
			logAlertAction(alertId, action, props.escalationTargets);
			props.onAlertAction?.(alertId, action);
		},
		{ censusPatients, patientRecords },
	);
	// Prototype › Family's phone: the family's screen beside the prototype (PRD Family update FAM-060).
	const familyPhoneOpen = useFamilyPhoneOpen();
	const familyTextsFail = useFamilyTextsFail();
	// What the feed just changed shows at the right of the hospital bar. The Census page (Sidebar) follows the same feed.
	return (
		<>
			<Monitoring
				{...props}
				patients={patients}
				alerts={alerts}
				askIntercept={live.askIntercept}
				askInterceptNotice={live.notice}
				onAlertAction={live.onAlertAction}
				liveFeed={caption}
				censusPatients={censusPatients && withFeedAlerts(censusPatients, alerts)}
				patientRecords={patientRecords}
				alertDetails={alertDetails}
				patientConsults={samplePatientConsults({ censusPatients, monitoringPatients: patients, records: patientRecords })}
				// Create › Request specialist on a patient's page (PRD Specialty Care Access).
				specialistRequests={sampleSpecialistRequests}
				// Create › Update family on a patient's page (PRD Family update).
				familyUpdates={sampleFamilyUpdates}
				onPathwayDecision={onPathwayDecision}
				onTransferDecision={onTransferDecision}
				onDischargeDecision={onDischargeDecision}
				onTransitionDecision={onTransitionDecision}
				// Scenario 6 adds a follow-up to the Inbox (the hub tele-RN's phone check), then marks it done.
				inbox={props.inbox && { ...props.inbox, items: withScenarioInbox(props.inbox.items) }}
				onBundleDecision={onBundleDecision}
				onConsultChange={onConsultChange}
				onConsultNote={onConsultNote}
				notices={notices}
				prototype={[
					...prototypeShortcuts({ startScenario }),
					familyPhoneShortcut(familyPhoneOpen, setFamilyPhoneOpen),
					familyTextsFailShortcut(familyTextsFail, setFamilyTextsFail),
				]}
				onResetPrototype={resetPrototype}
				// The Sign in page's people, and Prototype › View as: each with only their own role's workspaces.
				accounts={sampleAccounts}
				defaultAccountId={location.defaultAccountId}
				defaultOwnAppPage={location.defaultOwnAppPage}
				defaultWorkspace={location.defaultWorkspace}
				defaultPage={location.defaultPage}
				defaultPatient={location.defaultPatient}
				defaultAlert={location.defaultAlert}
				defaultHandoff={location.defaultHandoff}
				defaultLocationState={location.defaultLocationState}
				onLocationChange={location.onLocationChange}
				locationHref={location.locationHref}
			/>
			<FamilyPhoneMock open={familyPhoneOpen} />
		</>
	);
}

/**
 * Scenario 2's consult request answered from its toast, then the patient's name in the alert panel: the call goes on on
 * his page, live, with the same nurse (Nov 10, 2026, user's report: the answered call was lost on the way, because a
 * call that opens already live wasn't in the patient's consult session until its next change).
 */
export const AnsweredCallGoesToPatientPage: Story = {
	render: (args) => <LiveMonitoring {...args} />,
	play: async ({ canvas, userEvent }) => {
		const reynolds = () => canvas.queryAllByRole("article").find((article) => within(article).queryByText("Reynolds, Dale"));
		await userEvent.click(canvas.getByRole("button", { name: "Prototype" }));
		await userEvent.click(await screen.findByRole("menuitem", { name: "Scenario 2: COPD" }));
		await waitFor(() => expect(within(reynolds() as HTMLElement).getByRole("button", { name: /Open alert/ })).toBeInTheDocument(), { timeout: 4000 });
		const call = await screen.findByRole("button", { name: "Answer" }, { timeout: 10000 });
		await userEvent.click(call);
		const modal = within(await screen.findByRole("dialog", { name: "pH 7.24 and PaCO₂ 78 on arrival, severe COPD, on BiPAP" }));
		await waitFor(() => expect(modal.getByText("Megan Foster, RN")).toBeInTheDocument(), { timeout: 7000 });
		await userEvent.click(modal.getByRole("button", { name: "Reynolds, Dale, open patient" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		const pageCall = within(await canvas.findByRole("complementary", { name: "Video consult" }, { timeout: 5000 }));
		await expect(pageCall.getByText("Megan Foster, RN")).toBeInTheDocument();
		await expect(pageCall.queryByText(/^Calling /)).not.toBeInTheDocument();
	},
};
