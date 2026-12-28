import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor, within } from "storybook/test";

import monitoringMeta, { Default as MonitoringDefault } from "../../monitoring/monitoring.stories";
import { clearPrototypeLocation } from "../../sample-data/prototype-links";
import { Requests } from "./requests";
import { sampleClinicianNetwork } from "../clinician-network/sample-data/sample-clinician-network";
import { sampleRequests } from "./sample-data/sample-requests";

// The Marketplace Requests layout (`requests.tsx`): Intercept Live's shell opened on Marketplace › Requests, so the
// Sidebar is the Marketplace workspace's and the header and account menu are the app's. Its content is `RequestsPanel`.
const meta = {
	title: "Layouts/Intercept Live/Marketplace Requests",
	component: Requests,
	parameters: {
		layout: "fullscreen",
		// The layouts' sample data is large: the generated snippet serialized it on every load, so the snippet is the
		// story's source instead.
		docs: { source: { type: "code" } },
	},
	beforeEach: () => clearPrototypeLocation({ onlyInTests: true }),
	// Monitoring's live app, opened on Requests: it keeps the place in the address (`?workspace=marketplace&page=requests`
	// and Requests' own `view`, `layout`, `period`, `status`), so a copied link opens the same view.
	render: (args, context) => MonitoringDefault.render!({ ...args, defaultPage: args.defaultPage ?? "Requests" } as never, context as never),
	// The whole app's sample data, as Monitoring's story passes it, so every page the Sidebar or the account menu's
	// workspaces open has its data (Schedule's shifts, Messages, Inbox, Analytics…), not only Requests.
	args: {
		...monitoringMeta.args,
		marketplaceRequests: { requests: sampleRequests },
		clinicianNetwork: { clinicians: sampleClinicianNetwork },
	},
} satisfies Meta<typeof Requests>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Every hospital's requests, unfilled first (oldest first), then the rest by when they were posted. Each hospital tab
 * counts its requests and its urgent and emergent consults; the chips count the current tab's requests.
 */
export const Default: Story = {
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "25 requests across 5 hospitals · 8 waiting" })).toBeVisible();
		const table = within(canvas.getByRole("table", { name: "Requests" }));
		// Status right after what names the row, as on every Marketplace table (MKT-008).
		await expect(table.getAllByRole("columnheader")[1]).toHaveTextContent("Status");
		// Waiting first, oldest first: the open Bridgeport shift (4 days old), then Chadron's open APP shift (3 days old).
		const rows = table.getAllByRole("row").slice(1);
		// The discipline over its unit.
		await expect(rows[0]).toHaveTextContent("IntensivistICU");
		await expect(rows[1]).toHaveTextContent("APPMed-Surg");
		// The tab names its counts: Alliance has an emergent consult.
		await expect(canvas.getByRole("tab", { name: "Alliance Community, 6 requests, 1 emergent consult" })).toBeVisible();

		// Agreements to process: the two consults taken outside a hospital's agreements.
		await userEvent.click(canvas.getByRole("button", { name: /^Agreements to process/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: "2 requests across 2 hospitals · 0 waiting" })).toBeVisible();
		await expect(table.getByText("Laura Fleming, MD")).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "All" }));
		await expect(canvas.getByRole("heading", { level: 1, name: "25 requests across 5 hospitals · 8 waiting" })).toBeVisible();
	},
};

/**
 * Open shifts, Intercept oversight's way to the open shifts (no Sidebar item on its side): the upcoming shift coverage
 * requests still Open, the same rows as Requests: seven, at four hospitals, Bridgeport's oldest; the booked, cancelled and
 * unfilled shifts stay under Shift coverage. The Sidebar has no Open shifts.
 */
export const OpenShifts: Story = {
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "25 requests across 5 hospitals · 8 waiting" })).toBeVisible();
		await expect(canvas.queryByRole("link", { name: /^Open shifts/ })).not.toBeInTheDocument();
		await expect(canvas.queryByRole("button", { name: /^Open shifts$/ })).not.toBeInTheDocument();

		await userEvent.click(canvas.getByRole("button", { name: /^Open shifts/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: "7 requests across 4 hospitals · 7 waiting" })).toBeVisible();
		const rows = within(canvas.getByRole("table", { name: "Requests" })).getAllByRole("row").slice(1);
		await expect(rows).toHaveLength(7);
		await expect(rows[0]).toHaveTextContent("Bridgeport Valley");
		await expect(rows[0]).toHaveTextContent("Open");

		// Shift coverage keeps every shift, whatever its status.
		await userEvent.click(canvas.getByRole("button", { name: /^Shift coverage/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: "21 requests across 5 hospitals · 7 waiting" })).toBeVisible();
		// Waiting: the open shifts and the Nephrology consult nobody has accepted yet.
		await userEvent.click(canvas.getByRole("button", { name: /^Waiting/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: "8 requests across 5 hospitals · 8 waiting" })).toBeVisible();
	},
};

/**
 * A row opens the request's details in a modal: Bridgeport's open shift shows its counts first (4 eligible, 3 available,
 * 1 offer sent); Review clinicians lists them. Margaret Simmons was already offered it, Brian Walsh is booked elsewhere
 * that day, and Send offer asks Kevin Marsh, which the history records at once.
 */
export const RequestDetails: Story = {
	play: async ({ canvas, userEvent }) => {
		const table = within(await canvas.findByRole("table", { name: "Requests" }));
		await userEvent.click(table.getAllByRole("button", { name: "Intensivist" })[0]);
		const body = within(document.body);
		const dialog = within(await body.findByRole("dialog", { name: "Intensivist · ICU" }));
		await expect(dialog.getByText("Shift coverage · Bridgeport Valley")).toBeInTheDocument();
		// The counts by default: 4 eligible, 3 of them available (Brian Walsh is booked elsewhere), 1 offer sent.
		await expect(dialog.getByRole("heading", { name: "Eligible clinicians" })).toBeInTheDocument();
		const counts = dialog.getAllByRole("definition").map((cell) => cell.textContent);
		await expect(counts.slice(-3)).toEqual(["4", "3", "1"]);
		await expect(dialog.queryByRole("button", { name: /^Send offer/ })).not.toBeInTheDocument();

		await userEvent.click(dialog.getByRole("button", { name: "Review clinicians" }));
		await expect(dialog.getByRole("button", { name: "Hide clinicians" })).toHaveAttribute("aria-expanded", "true");
		await expect(dialog.getByText(/Offer sent ·/)).toBeInTheDocument();
		await expect(dialog.getByText("Booked at Alliance Community that day")).toBeInTheDocument();

		await userEvent.click(dialog.getByRole("button", { name: "Send offer to Kevin Marsh, MD" }));
		await expect(dialog.queryByRole("button", { name: "Send offer to Kevin Marsh, MD" })).not.toBeInTheDocument();
		await expect(dialog.getByText("Offer sent to Kevin Marsh, MD")).toBeInTheDocument();
		await expect(dialog.getAllByText(/Offer sent ·/)).toHaveLength(2);
		await expect(dialog.getAllByRole("definition").map((cell) => cell.textContent).slice(-3)).toEqual(["4", "3", "2"]);

		await userEvent.keyboard("{Escape}");
		// It fades out before it leaves the page.
		await waitFor(() => expect(body.queryByRole("dialog")).not.toBeInTheDocument());
	},
};

/** A consult's details: its offers, read only (the requesting clinician routes it), and its history. */
export const ConsultDetails: Story = {
	play: async ({ canvas, userEvent }) => {
		const table = within(await canvas.findByRole("table", { name: "Requests" }));
		await userEvent.click(table.getByRole("button", { name: "Neurology" }));
		const dialog = within(await within(document.body).findByRole("dialog", { name: "Neurology · ED" }));
		await expect(dialog.getByRole("heading", { name: "Offers · 4" })).toBeInTheDocument();
		await expect(dialog.queryByRole("button", { name: /^Send offer/ })).not.toBeInTheDocument();
		await expect(dialog.getByText("Accepted by Allison Nolan, MD")).toBeInTheDocument();
	},
};

/**
 * Agreements to process (PRD Marketplace MKT-042): a consult taken by a specialist outside the hospital's service
 * agreements shows only its status on the row; the chip counts them. Its details carry the Agreement to process badge
 * and let the Curator add the specialist to the hospital's agreements, or not, with a reason; once processed the badge
 * goes, and the details and the history say what was decided.
 */
export const AgreementToProcess: Story = {
	args: { marketplaceRequests: { requests: sampleRequests, onProcessAgreement: fn(), currentUser: "Ryan Cooper, Operations Lead" } },
	play: async ({ args, canvas, userEvent }) => {
		const table = within(await canvas.findByRole("table", { name: "Requests" }));
		const chip = canvas.getByRole("button", { name: /^Agreements to process/ });
		await expect(chip).toHaveTextContent("2");
		// No badge on the rows: the status alone.
		await expect(table.queryByText("Agreement to process")).not.toBeInTheDocument();

		// Not added: nothing is recorded without a reason.
		await userEvent.click(table.getByRole("button", { name: "Psychiatry" }));
		const body = within(document.body);
		let dialog = within(await body.findByRole("dialog", { name: "Psychiatry · ED" }));
		await expect(dialog.getByRole("heading", { name: "Agreement" })).toBeInTheDocument();
		// The details carry the badge, beside the status.
		await expect(dialog.getByText("Agreement to process")).toBeInTheDocument();
		const [toggle] = dialog.getAllByRole("button", { name: "Don’t add" });
		await userEvent.click(toggle);
		await expect(toggle).toHaveAttribute("aria-expanded", "true");
		await userEvent.click(dialog.getAllByRole("button", { name: "Don’t add" }).at(-1)!);
		await expect(dialog.getByText("Choose a reason.")).toBeVisible();
		await userEvent.click(dialog.getByRole("radio", { name: "Terms not agreed" }));
		await userEvent.click(dialog.getAllByRole("button", { name: "Don’t add" }).at(-1)!);
		// The outcome fades in (Reveal), so it's checked as there, not yet visible.
		await expect(await dialog.findByText(/^Not added: Terms not agreed/)).toBeInTheDocument();
		await expect(dialog.getByText("Agreement not added")).toBeInTheDocument();
		await expect(dialog.queryByText("Agreement to process")).not.toBeInTheDocument();
		await expect(args.marketplaceRequests.onProcessAgreement).toHaveBeenCalledWith(
			expect.objectContaining({ id: "req-k2" }),
			"not-added",
			"Terms not agreed",
		);
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(body.queryByRole("dialog")).not.toBeInTheDocument());
		await expect(chip).toHaveTextContent("1");

		// Added: the specialist is within the hospital's agreements from now on.
		await userEvent.click(table.getByRole("button", { name: "Cardiology" }));
		dialog = within(await body.findByRole("dialog", { name: "Cardiology · ICU" }));
		await userEvent.click(dialog.getByRole("button", { name: "Add to agreements" }));
		await expect(
			await dialog.findByText(/^Agreement added: Thomas Garrison, MD is now within Alliance Community’s service agreements/),
		).toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(body.queryByRole("dialog")).not.toBeInTheDocument());
		await expect(chip).toHaveTextContent("0");
	},
};

/**
 * Group by hospital: a band names each hospital, alphabetical. Off on a single hospital's tab, still enabled: turning it
 * on there goes to All hospitals, grouped.
 */
export const GroupedByHospital: Story = {
	play: async ({ canvas, userEvent }) => {
		const toggle = await canvas.findByRole("switch", { name: "Group by hospital" });
		await userEvent.click(toggle);
		const table = within(canvas.getByRole("table", { name: "Requests" }));
		await expect(table.getByRole("rowheader", { name: "Alliance Community" })).toBeVisible();
		await userEvent.click(canvas.getByRole("tab", { name: /^Sidney Regional/ }));
		await expect(toggle).not.toBeChecked();
		await expect(toggle).toBeEnabled();
		await expect(canvas.getByRole("heading", { level: 1, name: "6 requests at Sidney Regional · 1 waiting" })).toBeVisible();
		await userEvent.click(toggle);
		await expect(canvas.getByRole("tab", { name: /^All hospitals/ })).toHaveAttribute("aria-selected", "true");
		await expect(toggle).toBeChecked();
		await expect(
			within(canvas.getByRole("table", { name: "Requests" })).getByRole("rowheader", { name: "Alliance Community" }),
		).toBeVisible();
	},
};

/**
 * Calendar, at the right end of the filter row: the shift coverage requests in their status's colors by Month, Week or
 * Day (Schedule's), the consults left to the table and counted. A shift opens the request's details; a day's date on
 * the month opens that day. The chips count the calendar's shifts, as the title does; Specialist consult and
 * Agreements to process, which only match consults, are muted there and open the table on their view, and switching
 * to the calendar with one picked shows All. The calendar doesn't count the consults it leaves out; the toggle goes back to the table.
 */
export const Calendar: Story = {
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "25 requests across 5 hospitals · 8 waiting" })).toBeVisible();
		await expect(canvas.getByRole("button", { name: /^Waiting\W+8$/ })).toBeVisible();
		// A consults-only view picked in the table goes back to All on the calendar.
		await userEvent.click(canvas.getByRole("button", { name: /^Specialist consult/ }));
		await userEvent.click(canvas.getByRole("button", { name: /^Calendar$/ }));
		await expect(canvas.getByRole("button", { name: /^All$/ })).toHaveAttribute("aria-pressed", "true");
		await expect(canvas.getByRole("button", { name: /^Calendar$/ })).toHaveAttribute("aria-pressed", "true");
		// The title counts what the calendar holds: the 21 shifts, not the consults.
		await expect(canvas.getByRole("heading", { level: 1, name: "21 requests across 5 hospitals · 7 waiting" })).toBeVisible();
		await expect(canvas.queryByRole("table", { name: "Requests" })).not.toBeInTheDocument();
		await expect(canvas.queryByRole("switch", { name: "Group by hospital" })).not.toBeInTheDocument();
		await expect(canvas.queryByText(/specialist consults? (isn|aren)’t on the calendar/)).not.toBeInTheDocument();
		// The chips count the calendar's shifts, as the title does; the consults-only chips are muted and keep the table's
		// count (the consults they open there), so the row keeps its width, and pressing one opens the table on that view.
		await expect(canvas.getByRole("button", { name: /^Waiting\W+7$/ })).toBeVisible();
		for (const [name, count] of [["Specialist consult", 4], ["Agreements to process", 2]] as const) {
			const chip = canvas.getByRole("button", { name: new RegExp(`^${name}`) });
			await expect(chip).toHaveAttribute("data-muted", "true");
			await expect(chip).toHaveTextContent(new RegExp(`^${name}\\W+${count}$`));
		}
		await userEvent.click(canvas.getByRole("button", { name: /^Specialist consult/ }));
		await expect(await canvas.findByRole("table", { name: "Requests" })).toBeVisible();
		await expect(canvas.getByRole("button", { name: /^Table$/ })).toHaveAttribute("aria-pressed", "true");
		await expect(canvas.getByRole("button", { name: /^Specialist consult/ })).toHaveAttribute("aria-pressed", "true");
		await userEvent.click(canvas.getByRole("button", { name: /^Calendar$/ }));
		await expect(canvas.getByRole("button", { name: /^All$/ })).toHaveAttribute("aria-pressed", "true");

		// Bridgeport's open intensivist shifts (5 and 13 days out): this month, or the next one late in the month.
		const openShift = /^Intensivist, ICU, Bridgeport Valley, .*, Open$/;
		if (!canvas.queryAllByRole("button", { name: openShift }).length) await userEvent.click(canvas.getByRole("button", { name: "Next month" }));
		await userEvent.click(canvas.getAllByRole("button", { name: openShift })[0]);
		const body = within(document.body);
		await expect(await body.findByRole("dialog", { name: "Intensivist · ICU" })).toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(body.queryByRole("dialog")).not.toBeInTheDocument());

		// Month, Week and Day, as Schedule's: Week shows this week's shifts on the hours, each a block that opens it.
		await userEvent.click(canvas.getByRole("button", { name: "Today" }));
		await userEvent.click(canvas.getByRole("tab", { name: "Week" }));
		await expect(canvas.getByRole("tab", { name: "Week" })).toHaveAttribute("aria-selected", "true");
		await expect(canvas.getByRole("button", { name: "Next week" })).toBeVisible();
		await waitFor(() => expect(canvas.getAllByRole("button", { name: /, (Open|Booked|Completed|Unfilled|Cancelled)/ }).length).toBeGreaterThan(0));
		// A day's date on the month opens that day.
		await userEvent.click(canvas.getByRole("tab", { name: "Month" }));
		await userEvent.click(await canvas.findByRole("button", { name: /, today, / }));
		await expect(canvas.getByRole("tab", { name: "Day" })).toHaveAttribute("aria-selected", "true");
		await expect(canvas.getByRole("button", { name: "Previous day" })).toBeVisible();
		await userEvent.click(canvas.getByRole("tab", { name: "Month" }));

		// The status filter narrows the calendar to one status, its options in each status's color.
		await expect(canvas.getByRole("combobox", { name: "Status" })).toHaveTextContent("All statuses");
		await userEvent.click(canvas.getByRole("combobox", { name: "Status" }));
		await userEvent.click(await body.findByRole("option", { name: "Booked" }));
		await waitFor(() => expect(canvas.queryAllByRole("button", { name: /, (Open|Completed|Unfilled|Cancelled)(,|$)/ })).toHaveLength(0));
		await expect(canvas.getAllByRole("button", { name: /, Booked/ }).length).toBeGreaterThan(0);
		await userEvent.click(canvas.getByRole("combobox", { name: "Status" }));
		await userEvent.click(await body.findByRole("option", { name: "All statuses" }));

		await userEvent.click(canvas.getByRole("button", { name: /^Table$/ }));
		await expect(canvas.getByRole("table", { name: "Requests" })).toBeVisible();
		await expect(canvas.getByRole("button", { name: /^Table$/ })).toHaveAttribute("aria-pressed", "true");
	},
};

/** No requests yet: the page's empty state. */
export const Empty: Story = {
	args: { marketplaceRequests: { requests: [] } },
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("No coverage requests")).toBeVisible();
	},
};
