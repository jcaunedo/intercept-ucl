import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import { muteToasts, toastsOnScreen } from "@/components/feedback/sonner";

import { sampleAlertDetails } from "../alert-panel/sample-data/sample-alert-panel";
import { sampleInboxItems } from "../inbox/sample-data/sample-inbox";
import { sampleMessageConversations } from "../messages/sample-data/sample-messages";
import { Monitoring } from "../monitoring/monitoring";
import { sampleMonitoringAlerts, sampleMonitoringPatients } from "../monitoring/sample-data/sample-monitoring";
import { samplePatientRecords } from "../patient-details/sample-data/sample-patient-details";
import { clearPrototypeLocation } from "../sample-data/prototype-links";
import { samplePatients } from "../sample-data/sample-census";
import {
	sampleAppUser,
	sampleHospitals,
	sampleShift,
	sampleShiftEndsAt,
	sampleTeam,
	sampleUser,
} from "../sample-data/sample-workspace";
import { sampleAccounts } from "../sample-data/sample-accounts";
import { sampleClinicianViews, sampleNextShift, sampleNightUser, sampleShiftHandoff } from "./sample-data/sample-shift-handoff";
import { handoffPatients } from "./shift-handoff-data";
import {
	acknowledgeHandoff,
	openHandoffPatient,
	resetShiftHandoffs,
	sendShiftHandoff,
	updateHandoffEntry,
} from "./shift-handoff-store";

const alertDetails = sampleAlertDetails({
	alerts: sampleMonitoringAlerts,
	censusPatients: samplePatients,
	monitoringPatients: sampleMonitoringPatients,
	records: samplePatientRecords,
});

// The shift handoff (PRD Shift handoff; `shift-handoff.tsx`): a full page over Intercept Live's shell, opened by Start
// handoff in the account menu. Here on Monitoring, with the same patients, alerts and messages as the other layouts. In
// the prototype, Prototype › View as Mark Sullivan shows the incoming clinician's side of a handoff sent.
const meta = {
	title: "Layouts/Intercept Live/Shift handoff",
	component: Monitoring,
	parameters: {
		layout: "fullscreen",
		// The layouts' sample data is large: Storybook's generated code snippet serialized it on every load (megabytes, a
		// freeze of a few seconds while the page was in use), so the snippet is the story's source instead.
		docs: { source: { type: "code" } },
	},
	// The handoffs live across stories: each starts without another's.
	beforeEach: () => {
		clearPrototypeLocation({ onlyInTests: true });
		resetShiftHandoffs();
		muteToasts(null);
	},
	args: {
		hospitals: sampleHospitals,
		patients: sampleMonitoringPatients,
		censusPatients: samplePatients,
		patientRecords: samplePatientRecords,
		alerts: sampleMonitoringAlerts,
		alertDetails,
		onAlertAction: fn(),
		user: sampleUser,
		unreadMessages: 3,
		shiftEndsAt: sampleShiftEndsAt,
		shift: sampleShift,
		shiftHandoff: sampleShiftHandoff,
		accounts: sampleAccounts,
		onResetPrototype: fn(),
		team: sampleTeam,
		inbox: { items: sampleInboxItems, onItemAction: fn() },
		messages: { conversations: sampleMessageConversations },
	},
} satisfies Meta<typeof Monitoring>;

export default meta;
type Story = StoryObj<typeof meta>;
type Play = Parameters<NonNullable<Story["play"]>>[0];

const [mark, nathan] = sampleNextShift;
// The night intensivist signed in, until the morning.
const nightShift = { user: sampleNightUser, shiftEndsAt: sampleClinicianViews.find((view) => view.user === sampleNightUser)?.shiftEndsAt };
// For a patient of the clinician's who leaves during the shift.
const leaving = samplePatients.find((patient) => patient.mine && patient.lastName === "Hansen");
const joanna = { name: sampleUser.name, initials: sampleUser.initials, src: sampleUser.src, tone: sampleUser.tone, role: sampleUser.role };

/** Opens the account menu and picks an item. */
async function accountMenu(canvas: Play["canvas"], userEvent: Play["userEvent"], user: string, item: string) {
	await userEvent.click(await canvas.findByRole("button", { name: new RegExp(`^${user}`) }));
	await userEvent.click(await screen.findByRole("menuitem", { name: item }));
}

async function startHandoff({ canvas, userEvent }: Pick<Play, "canvas" | "userEvent">, user = "Joanna Smith") {
	await accountMenu(canvas, userEvent, user, "Start handoff");
	return within(await canvas.findByRole("main", { name: "Shift handoff" }));
}

const patientRows = (page: ReturnType<typeof within>) =>
	page.getAllByRole("button", { expanded: false }).filter((button: HTMLElement) => button.closest("[data-slot='handoff-patient']"));

/** The day's handoff, sent: two patients reviewed, the rest as Intercept drafted them. */
function sendSample({ unsent = false } = {}) {
	const patients = handoffPatients({
		patients: samplePatients,
		records: samplePatientRecords,
		alerts: sampleMonitoringAlerts,
		alertDetails,
		conversations: sampleMessageConversations,
		now: Date.now(),
	});
	updateHandoffEntry(joanna, patients[0].id, {
		severity: "watcher",
		note: "Her daughter is driving in from Omaha tonight. Call her before any change of plan.",
	});
	updateHandoffEntry(joanna, patients[1].id, { severity: "unstable" });
	sendShiftHandoff(joanna, {
		patients,
		recipients: [mark],
		recipientOf: () => mark.id,
		shift: "Day shift · ends 8:00 PM",
		unsent,
	});
	return patients;
}

/**
 * The header's Start handoff, between Theme and the clinician's name, opens the same page as the account menu's. No alert
 * toast shows over it; they come back on leaving.
 */
export const FromTheHeader: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: "Start handoff" }));
		const page = within(await canvas.findByRole("main", { name: "Shift handoff" }));
		await waitFor(() => expect(page.getByRole("heading", { level: 1, name: "Handoff to Mark Sullivan" })).toHaveFocus());
		await expect(canvas.queryByRole("complementary", { name: "Ask Intercept Live" })).not.toBeInTheDocument();
		await waitFor(() => expect(toastsOnScreen()).toBe(false));
		await userEvent.click(canvas.getByRole("button", { name: "Monitoring" }));
		await waitFor(() => expect(toastsOnScreen()).toBe(true));
	},
};

/**
 * Start handoff, in the account menu, opens the handoff on its own page (never Ask Intercept Live): who it goes to, then
 * the clinician's patients, sickest first, each drafted from the shift. No Sidebar; Back leaves it as it was.
 */
export const Outgoing: Story = {
	play: async ({ canvas, userEvent }) => {
		const page = await startHandoff({ canvas, userEvent });
		await waitFor(() => expect(page.getByRole("heading", { level: 1, name: "Handoff to Mark Sullivan" })).toHaveFocus());
		await expect(canvas.queryByRole("complementary", { name: "Ask Intercept Live" })).not.toBeInTheDocument();
		await expect(canvas.queryByRole("navigation")).not.toBeInTheDocument();
		const rows = patientRows(page);
		await userEvent.click(rows[0]);
		await userEvent.click(await page.findByRole("radio", { name: /^Watcher/ }));
		await expect(canvas.getByText(`1 of ${rows.length} reviewed`)).toBeVisible();
	},
};

/**
 * Send with patients not reviewed asks first, naming them. Sent, the page says who has it and that the clinician stays
 * responsible until it's acknowledged; signing out then says it's still waiting.
 */
export const Send: Story = {
	play: async ({ canvas, userEvent }) => {
		await startHandoff({ canvas, userEvent });
		await userEvent.click(canvas.getByRole("button", { name: "Send handoff" }));
		await userEvent.click(await screen.findByRole("button", { name: "Send anyway" }));
		await expect(await canvas.findByRole("heading", { level: 1, name: "Handoff sent to Mark Sullivan" })).toBeInTheDocument();
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await expect(canvas.getByText("You're responsible for your patients until Mark Sullivan acknowledges.")).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "Sign out" }));
		await expect(await screen.findByRole("dialog", { name: "Mark Sullivan hasn't acknowledged yet" })).toBeInTheDocument();
		await userEvent.click(screen.getByRole("button", { name: "Stay signed in" }));
	},
};

/** A patient opened from the handoff shows their page, its breadcrumb back to Handoff, with what was written kept. */
export const OpenPatientAndBack: Story = {
	play: async ({ canvas, userEvent }) => {
		const page = await startHandoff({ canvas, userEvent });
		await userEvent.click(patientRows(page)[0]);
		const note = await page.findByRole("textbox", { name: /^Note for the next shift/ });
		await userEvent.type(note, "Call the family first");
		await userEvent.click(page.getByRole("button", { name: /^Open .* page$/ }));
		await userEvent.click(await canvas.findByRole("button", { name: "Back to Handoff" }));
		await waitFor(() => expect(canvas.getByRole("textbox", { name: /^Note for the next shift/ })).toHaveValue("Call the family first"));
	},
};

/**
 * One patient to someone else on the next shift; a clinician who can't open a hospital's records can't get its patients,
 * so Send waits until they go to someone who can.
 */
export const SeveralRecipients: Story = {
	play: async ({ canvas, userEvent }) => {
		const page = await startHandoff({ canvas, userEvent });
		const alliance = patientRows(page).find((row: HTMLElement) => row.textContent?.includes("Alliance"))!;
		await userEvent.click(alliance);
		await userEvent.click(await page.findByRole("combobox", { name: /^Who takes/ }));
		await userEvent.click(await screen.findByRole("option", { name: /Nathan Cooper/ }));
		await expect(await page.findByRole("alert")).toHaveTextContent(/Nathan Cooper can't open .* record/);
		await expect(canvas.getByRole("button", { name: "Send handoff" })).toBeDisabled();
		await userEvent.click(await page.findByRole("combobox", { name: /^Who takes/ }));
		await userEvent.click(await screen.findByRole("option", { name: /Erin Sutton/ }));
		await expect(await page.findByRole("heading", { level: 1, name: "Handoff to Mark Sullivan and Erin Sutton" })).toBeVisible();
		await waitFor(() => expect(canvas.getByRole("button", { name: "Send handoff" })).toBeEnabled());
	},
};

/**
 * The incoming clinician's side, on the same page: the notice or the Inbox opens it, each patient is opened, and
 * Acknowledge takes them all over. What's still open is then in their Inbox.
 */
export const Incoming: Story = {
	args: nightShift,
	beforeEach: () => {
		sendSample();
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await screen.findByRole("button", { name: "Review handoff" }, { timeout: 5000 }));
		const page = within(await canvas.findByRole("main", { name: "Shift handoff" }));
		const acknowledge = canvas.getByRole("button", { name: "Acknowledge handoff" });
		await expect(acknowledge).toBeDisabled();
		for (const row of patientRows(page)) await userEvent.click(row);
		await waitFor(() => expect(acknowledge).toBeEnabled());
		await userEvent.click(acknowledge);
		const dialog = within(await screen.findByRole("dialog", { name: "Take over from Joanna Smith" }));
		await userEvent.type(dialog.getByRole("textbox", { name: /^What you understood/ }), "Harris first");
		await userEvent.click(dialog.getByRole("button", { name: "Acknowledge handoff" }));
		await waitFor(() => expect(canvas.queryByRole("main", { name: "Shift handoff" })).not.toBeInTheDocument());
		await userEvent.click(canvas.getByRole("button", { name: /^Inbox/ }));
		await expect(await canvas.findByRole("button", { name: /^Handoff note/ })).toBeInTheDocument();
	},
};

/** What came in after the handoff was sent is marked New since sent, on the patient and the item. */
export const NewSinceSent: Story = {
	args: nightShift,
	beforeEach: () => {
		// Sent before the first patient's alert fired.
		const [first] = sendSample();
		const patients = handoffPatients({
			patients: samplePatients,
			records: samplePatientRecords,
			alerts: sampleMonitoringAlerts.filter((alert) => alert.patientId !== first.id),
			alertDetails,
			conversations: sampleMessageConversations,
			now: Date.now(),
		});
		sendShiftHandoff(joanna, { patients, recipients: [mark], recipientOf: () => mark.id, shift: "Day shift · ends 8:00 PM" });
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await screen.findByRole("button", { name: "Review handoff" }, { timeout: 5000 }));
		const page = within(await canvas.findByRole("main", { name: "Shift handoff" }));
		await userEvent.click(page.getAllByRole("button", { name: /new since sent/ })[0]);
		await expect((await page.findAllByText("New since sent")).length).toBeGreaterThan(0);
	},
};

/** The outgoing clinician signed out without sending: the handoff came as it stood, and says so. */
export const SentBySigningOut: Story = {
	args: nightShift,
	beforeEach: () => {
		sendSample({ unsent: true });
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await screen.findByRole("button", { name: "Review handoff" }, { timeout: 5000 }));
		const page = within(await canvas.findByRole("main", { name: "Shift handoff" }));
		await expect(page.getByText(/signed out before sending this/)).toBeInTheDocument();
	},
};

/** The hub's APP hands off to the next APP, who can't open Alliance's records yet: Send waits, and the page says why. */
export const RecordsAccess: Story = {
	args: { user: sampleAppUser },
	play: async ({ canvas, userEvent }) => {
		const page = await startHandoff({ canvas, userEvent }, "James Turner");
		await expect(page.getByRole("heading", { level: 1, name: `Handoff to ${nathan.name}` })).toBeInTheDocument();
		await expect(page.getByRole("alert")).toHaveTextContent(/Nathan Cooper can't open/);
	},
};

/** Nobody scheduled for the next shift: the patients can be reviewed, but not sent. */
export const NoOneOnTheNextShift: Story = {
	args: { shiftHandoff: { ...sampleShiftHandoff, nextShift: [] } },
	play: async ({ canvas, userEvent }) => {
		const page = await startHandoff({ canvas, userEvent });
		await expect(page.getByText(/No one on the next shift yet/)).toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: "Send handoff" })).toBeDisabled();
	},
};

/** No patients assigned: nothing to hand off. */
export const NoPatients: Story = {
	args: { censusPatients: samplePatients.map((patient) => ({ ...patient, mine: false })) },
	play: async ({ canvas, userEvent }) => {
		const page = await startHandoff({ canvas, userEvent });
		await expect(page.getByRole("heading", { name: "No patients to hand off" })).toBeInTheDocument();
	},
};

/** Signing out on shift without a handoff: it says who gets it as it stands. × stays signed in; Start handoff opens the page. */
export const SignOutFirst: Story = {
	play: async ({ canvas, userEvent }) => {
		await accountMenu(canvas, userEvent, "Joanna Smith", "Sign out");
		const dialog = within(await screen.findByRole("dialog", { name: "You're still on shift" }));
		await expect(dialog.getByText(/goes to Mark Sullivan as it stands/)).toBeInTheDocument();
		await waitFor(() => expect(dialog.getByRole("button", { name: "Start handoff" })).toHaveFocus());
		await expect(dialog.getAllByRole("button").map((button) => button.textContent || button.ariaLabel)).toEqual([
			"Start handoff",
			"Sign out anyway",
			"Close",
		]);
		await userEvent.click(dialog.getByRole("button", { name: "Close" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

		await accountMenu(canvas, userEvent, "Joanna Smith", "Sign out");
		await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Start handoff" }));
		await expect(await canvas.findByRole("main", { name: "Shift handoff" })).toBeInTheDocument();
	},
};

/** Signing out with the handoff sent and not acknowledged: they're still responsible, and can look at it first. */
export const SignOutWaiting: Story = {
	beforeEach: () => {
		sendSample();
	},
	play: async ({ canvas, userEvent }) => {
		await accountMenu(canvas, userEvent, "Joanna Smith", "Sign out");
		const dialog = within(await screen.findByRole("dialog", { name: "Mark Sullivan hasn't acknowledged yet" }));
		await expect(dialog.getByRole("button", { name: "Sign out anyway" })).toBeInTheDocument();
		await userEvent.click(dialog.getByRole("button", { name: "View handoff" }));
		await expect(await canvas.findByRole("main", { name: "Shift handoff" })).toBeInTheDocument();
	},
};

/** A patient transferred during the shift isn't in the list: one line says where they went and when. */
export const LeftThisShift: Story = {
	args: {
		censusPatients: samplePatients.map((patient) =>
			patient.id === leaving?.id
				? { ...patient, status: "transferred", statusAt: new Date(Date.now() - 2 * 60 * 60_000).toISOString(), transferredTo: "Front Range" }
				: patient,
		),
		patients: sampleMonitoringPatients.filter((patient) => patient.id !== leaving?.id),
	},
	play: async ({ canvas, userEvent }) => {
		const page = await startHandoff({ canvas, userEvent });
		const left = within(page.getByRole("region", { name: "Left this shift" }));
		await expect(left.getByText(new RegExp(`${leaving?.lastName}$`))).toBeInTheDocument();
		await expect(left.getByText(/transferred to Front Range at/)).toBeInTheDocument();
		await expect(page.queryByRole("button", { name: new RegExp(`${leaving?.lastName}`) })).not.toBeInTheDocument();
	},
};

/** Acknowledged: the outgoing clinician reads who has their patients and what they understood, and can sign out. */
export const Acknowledged: Story = {
	beforeEach: () => {
		const patients = sendSample();
		for (const patient of patients) openHandoffPatient(joanna.name, mark.name, patient.id);
		acknowledgeHandoff(joanna.name, mark.name, "Carlson first. Waiting on Harris's repeat lactate.");
	},
	play: async ({ canvas, userEvent }) => {
		const page = await startHandoff({ canvas, userEvent });
		await expect(page.getByRole("heading", { level: 1, name: "Mark Sullivan has your patients" })).toBeInTheDocument();
		await expect(page.getByText(/Waiting on Harris's repeat lactate/)).toBeInTheDocument();
		await userEvent.click(page.getByRole("button", { name: "View handoff" }));
		await userEvent.click(patientRows(within(await canvas.findByRole("main", { name: "Shift handoff" })))[0]);
		await userEvent.click(await canvas.findByRole("button", { name: /^Open .* page$/ }));
		// Each step is on the patient's record (PRD Care coordination CCO-003).
		await waitFor(() => expect(canvas.getAllByText(/Handoff from Joanna Smith acknowledged/).length).toBeGreaterThan(0));
	},
};
