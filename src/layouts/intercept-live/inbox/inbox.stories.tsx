import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import { sampleHospitals, sampleShift, sampleShiftEndsAt, sampleTeam, sampleUser } from "../sample-data/sample-workspace";
import { sampleShiftHandoff } from "../shift-handoff/sample-data/sample-shift-handoff";
import { samplePatients } from "../sample-data/sample-census";
import { samplePatientRecords } from "../patient-details/sample-data/sample-patient-details";
import { sampleMonitoringAlerts, sampleMonitoringPatients } from "../monitoring/sample-data/sample-monitoring";
import { Inbox } from "./inbox";
import { clearPrototypeLocation } from "../sample-data/prototype-links";
import { sampleInboxItems } from "./sample-data/sample-inbox";
import { resetFamilyUpdates } from "../family-update/family-update-store";
import { sampleFamilyUpdates } from "../family-update/sample-data/sample-family-updates";

// The Inbox layout (`inbox.tsx`): Intercept Live's shell opened on Inbox. Its alerts are Monitoring's, so an alert
// acknowledged here is acknowledged on Monitoring too. Its content is `InboxPanel`.
const meta = {
	title: "Layouts/Intercept Live/Inbox",
	component: Inbox,
	parameters: {
		layout: "fullscreen",
		// The layouts' sample data is large: Storybook's generated code snippet serialized it on every load (megabytes, a
		// freeze of a few seconds while the page was in use), so the snippet is the story's source instead.
		docs: { source: { type: "code" } },
	},
	// The family update store lives across stories: start each without another story's family messages.
	beforeEach: () => {
		clearPrototypeLocation({ onlyInTests: true });
		resetFamilyUpdates();
	},
	args: {
		hospitals: sampleHospitals,
		patients: sampleMonitoringPatients,
		alerts: sampleMonitoringAlerts,
		onAlertAction: fn(),
		censusPatients: samplePatients,
		patientRecords: samplePatientRecords,
		user: sampleUser,
		unreadMessages: 3,
		shiftEndsAt: sampleShiftEndsAt,
		shift: sampleShift,
		shiftHandoff: sampleShiftHandoff,
		team: sampleTeam,
		onTeamAction: fn(),
		inbox: { items: sampleInboxItems, onItemAction: fn() },
	},
} satisfies Meta<typeof Inbox>;

export default meta;
type Story = StoryObj<typeof meta>;

const toDo = (canvas: ReturnType<typeof within>) => canvas.findByRole("table", { name: "To do" });

/**
 * Everything to act on, the most urgent first: alerts to acknowledge (Monitoring's own), the sepsis bundle's repeat
 * lactate, an APP's order to co-sign, a progress note that didn't reach the EHR, AI Scribe drafts to sign and an item handed over from the
 * night shift. To do's count is red while anything critical waits.
 */
export const Default: Story = {
	play: async ({ canvas }) => {
		const table = within(await toDo(canvas));
		const rows = table.getAllByRole("row").slice(1);
		await expect(within(rows[0]).getByText("Critical alert")).toBeVisible();
		await expect(canvas.getByRole("tab", { name: /^To do, \d+ items, \d+ critical/ })).toBeVisible();
	},
};

/**
 * Every heading sorts: a click sorts by the column, the second reverses it, the third goes back to Priority. The Sort menu
 * and the headings always agree: Received's latest first is the menu's Newest, and a heading's own order shows in the
 * menu while it's on. Done starts with the latest done.
 */
export const Sorting: Story = {
	play: async ({ canvas, userEvent }) => {
		const table = within(await toDo(canvas));
		const header = (name: string) => table.getByRole("columnheader", { name: new RegExp(`${name}$`) });
		const titles = () =>
			table
				.getAllByRole("row")
				.slice(1)
				.map((row) => within(within(row).getAllByRole("cell")[1]).getByRole("button").firstElementChild?.textContent ?? "");
		const menu = canvas.getByRole("combobox", { name: "Sort" });
		const byPriority = titles();
		const alphabetical = [...byPriority].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

		await userEvent.click(table.getByRole("button", { name: "Item" }));
		await expect(header("Item")).toHaveAttribute("aria-sort", "ascending");
		await expect(titles()).toEqual(alphabetical);
		await expect(menu).toHaveTextContent("Item");
		await userEvent.click(table.getByRole("button", { name: "Item" }));
		await expect(header("Item")).toHaveAttribute("aria-sort", "descending");
		await expect(titles()[0]).toBe(alphabetical.at(-1));
		await userEvent.click(table.getByRole("button", { name: "Item" }));
		await expect(header("Item")).toHaveAttribute("aria-sort", "none");
		await expect(titles()).toEqual(byPriority);
		await expect(menu).toHaveTextContent("Priority");

		// Newest in the menu is Received, latest first; the other way it's Oldest.
		await userEvent.click(menu);
		await userEvent.click(await screen.findByRole("option", { name: "Newest" }));
		await waitFor(() => expect(header("Received")).toHaveAttribute("aria-sort", "descending"));
		await userEvent.click(table.getByRole("button", { name: "Received" }));
		await expect(header("Received")).toHaveAttribute("aria-sort", "ascending");
		await expect(menu).toHaveTextContent("Oldest");
		await userEvent.click(table.getByRole("button", { name: "Received" }));
		await expect(menu).toHaveTextContent("Priority");
		await expect(titles()).toEqual(byPriority);

		await userEvent.click(canvas.getByRole("tab", { name: "Done" }));
		const done = within(await canvas.findByRole("table", { name: "Done" }));
		await expect(done.getByRole("columnheader", { name: "Done" })).toHaveAttribute("aria-sort", "descending");
	},
};

/** Acknowledging an alert here acknowledges it everywhere: the layout gets the action, and the row moves to Done. */
export const AcknowledgeAnAlert: Story = {
	play: async ({ canvas, userEvent, args }) => {
		const table = within(await toDo(canvas));
		const [first] = table.getAllByRole("button", { name: "Acknowledge" });
		await userEvent.click(first);
		await expect(args.onAlertAction).toHaveBeenCalledWith(expect.any(String), { type: "acknowledge" });
		await userEvent.click(canvas.getByRole("tab", { name: "Done" }));
		await expect(await canvas.findByRole("table", { name: "Done" })).toBeVisible();
	},
};

/** Several at once: pick rows, then Mark done. */
export const MarkSeveralDone: Story = {
	play: async ({ canvas, userEvent, args }) => {
		const table = within(await toDo(canvas));
		await userEvent.click(table.getByRole("checkbox", { name: "Select Daily progress note" }));
		await userEvent.click(table.getByRole("checkbox", { name: "Select Follow up the 4 PM blood gas" }));
		const bar = within(await canvas.findByRole("region", { name: "Selected items" }));
		// The bar expands in (Expand), so wait for it.
		await waitFor(() => expect(bar.getByText("2 selected")).toBeVisible());
		await userEvent.click(bar.getByRole("button", { name: "Mark done" }));
		await expect(args.inbox?.onItemAction).toHaveBeenCalledWith("sign-lambert", "done");
		await expect(args.inbox?.onItemAction).toHaveBeenCalledWith("handoff-peterson", "done");
	},
};

/** Filter by kind: only the drafts to sign. */
export const ToSign: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: /^To sign/ }));
		const table = within(await toDo(canvas));
		await waitFor(() => expect(table.getAllByRole("row")).toHaveLength(3));
	},
};

/**
 * Unread, right after the search: only the new items, each with the blue dot, as many as the chip counts. It combines
 * with the kind chips, and Done has none.
 */
export const Unread: Story = {
	play: async ({ canvas, userEvent }) => {
		const chip = await canvas.findByRole("button", { name: /^Unread/ });
		const count = Number(chip.textContent?.match(/(\d+)$/)?.[1]);
		await expect(count).toBeGreaterThan(0);
		await userEvent.click(chip);
		const table = within(await toDo(canvas));
		await waitFor(() => expect(table.getAllByRole("row")).toHaveLength(count + 1));
		await expect(table.getAllByRole("img", { name: "New" })).toHaveLength(count);
		await userEvent.click(canvas.getByRole("tab", { name: /^Done/ }));
		await waitFor(() => expect(canvas.queryByRole("button", { name: /^Unread/ })).toBeNull());
	},
};

/** A suggested order declined from its row's menu asks why, as the Orders tab does, then leaves To do. */
export const DeclineAnOrder: Story = {
	play: async ({ canvas, userEvent, args }) => {
		const table = within(await toDo(canvas));
		await userEvent.click(table.getByRole("button", { name: "More for Magnesium sulfate 2 g IV" }));
		await userEvent.click(await screen.findByRole("menuitem", { name: "Decline order" }));
		const dialog = within(await screen.findByRole("dialog", { name: "Decline Magnesium sulfate 2 g IV" }));
		await expect(dialog.getByRole("button", { name: "Decline order" })).toBeDisabled();
		await userEvent.type(dialog.getByRole("textbox", { name: "Why decline?" }), "Replaced by mouth");
		await userEvent.click(dialog.getByRole("button", { name: "Decline order" }));
		await expect(args.inbox?.onItemAction).toHaveBeenCalledWith("order-magnesium", "decline");
		await waitFor(() => expect(table.queryByText("Magnesium sulfate 2 g IV")).toBeNull());
	},
};

/** A suggested order accepted here is the patient's own recommendation: their Orders tab has it accepted and sent. */
export const AcceptAnOrder: Story = {
	play: async ({ canvas, userEvent, args }) => {
		const table = within(await toDo(canvas));
		const row = table.getByText("Repeat lactate").closest("tr") as HTMLElement;
		await userEvent.click(within(row).getByRole("button", { name: "Accept" }));
		await expect(args.inbox?.onItemAction).toHaveBeenCalledWith("order-lactate", "done");
		await waitFor(() => expect(table.queryByText("Repeat lactate")).toBeNull());
		await userEvent.click(canvas.getByRole("tab", { name: "Done" }));
		const done = within(await canvas.findByRole("table", { name: "Done" }));
		await userEvent.click(done.getByRole("button", { name: /^Repeat lactate/ }));
		await canvas.findByRole("heading", { level: 1, name: "Miller, Sarah" }, { timeout: 5000 });
		await userEvent.click(canvas.getByRole("tab", { name: "Orders" }));
		const orders = within(await canvas.findByRole("region", { name: "Recommendations" }));
		const addressed = within((await orders.findByText("Repeat lactate")).closest("li") as HTMLElement);
		// The tab fades in.
		await waitFor(() => expect(addressed.getByText(/^Accepted by you · /)).toBeVisible());
		await expect(addressed.getByText(/^(Sent to|Signed in Meditech by) Laura Mitchell/)).toBeVisible();
	},
};

/**
 * An APP's order waiting for this intensivist (PRD Order entry ORE-030): To co-sign, with who accepted it. Review opens
 * the order in the patient's Orders, where the evidence and Co-sign are; co-signed there, it's done here.
 */
export const ToCosign: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: /^To co-sign/ }));
		const table = within(await toDo(canvas));
		await waitFor(() => expect(table.getAllByRole("row")).toHaveLength(2));
		await expect(table.getByText(/^Accepted by James Turner, APP/)).toBeVisible();
		await userEvent.click(table.getByRole("button", { name: "Review" }));
		const orders = within(await canvas.findByRole("region", { name: "Recommendations" }, { timeout: 5000 }));
		await userEvent.click(await orders.findByRole("button", { name: "Co-sign" }));
		await expect(await orders.findByText(/^Co-signed by you/)).toBeInTheDocument();
		await userEvent.click(canvas.getAllByRole("button", { name: /^Inbox/ })[0] ?? canvas.getAllByRole("link", { name: /^Inbox/ })[0]);
		await waitFor(() => expect(canvas.getByRole("button", { name: /^To co-sign\D*0$/ })).toBeVisible());
	},
};

/**
 * A message from a patient's family arrives in the Inbox, never in Messages (PRD Family update FAM-021, FAM-070): Karen
 * Hayes's "How is Mom doing?" is a Family message row, unread until answered. Reply opens Margaret Hayes's page with the
 * family update panel, her message above the drafted reply.
 */
export const FamilyMessage: Story = {
	args: { familyUpdates: sampleFamilyUpdates },
	play: async ({ canvas, userEvent }) => {
		const table = within(await toDo(canvas));
		const title = await table.findByText("Message from Karen Hayes, daughter");
		const row = title.closest("tr") as HTMLElement;
		await expect(within(row).getByText("Family message")).toBeVisible();
		await expect(within(row).getByRole("img", { name: "New" })).toBeInTheDocument();
		await userEvent.click(within(row).getByRole("button", { name: "Reply" }));
		await canvas.findByRole("heading", { level: 1, name: "Hayes, Margaret" }, { timeout: 5000 });
		await canvas.findByRole("heading", { name: "Family update" });
		const panel = within(document.querySelector<HTMLElement>("#patient-family-update")!);
		await expect(panel.getByText(/^How is Mom doing\?/)).toBeVisible();
		await expect(await panel.findByRole("textbox", { name: "Reply to Karen Hayes" }, { timeout: 5000 })).toBeVisible();
	},
};

/** Nothing to do. */
export const AllCaughtUp: Story = {
	// The orders to co-sign come from the patients' records, not from the Inbox's own items.
	args: { alerts: [], patientRecords: [], inbox: { items: [] } },
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("heading", { name: "You're all caught up" })).toBeVisible();
	},
};
