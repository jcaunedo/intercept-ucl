import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor, within } from "storybook/test";

import { sampleMonitoringAlerts, sampleMonitoringPatients } from "../../monitoring/sample-data/sample-monitoring";
import { clearPrototypeLocation } from "../../sample-data/prototype-links";
import { samplePatients } from "../../sample-data/sample-census";
import { sampleHospitals, sampleShift, sampleShiftEndsAt, sampleTeam, sampleUser } from "../../sample-data/sample-workspace";
import { Requests } from "./requests";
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
	args: {
		hospitals: sampleHospitals,
		patients: sampleMonitoringPatients,
		alerts: sampleMonitoringAlerts,
		censusPatients: samplePatients,
		user: sampleUser,
		unreadMessages: 3,
		shiftEndsAt: sampleShiftEndsAt,
		shift: sampleShift,
		team: sampleTeam,
		onTeamAction: fn(),
		marketplaceRequests: { requests: sampleRequests },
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
		await expect(await canvas.findByRole("heading", { level: 1, name: "9 requests across 5 hospitals · 2 waiting" })).toBeVisible();
		const table = within(canvas.getByRole("table", { name: "Requests" }));
		// Waiting first: the open Bridgeport shift (4 days old), then the Nephrology consult sent 24 min ago.
		const rows = table.getAllByRole("row").slice(1);
		// The discipline over its unit.
		await expect(rows[0]).toHaveTextContent("IntensivistICU");
		await expect(rows[1]).toHaveTextContent("Nephrology");
		// The tab names its counts: Alliance has an emergent consult.
		await expect(canvas.getByRole("tab", { name: "Alliance Community, 2 requests, 1 emergent consult" })).toBeVisible();

		// Agreements to process: the two consults taken outside a hospital's agreements.
		await userEvent.click(canvas.getByRole("button", { name: /^Agreements to process/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: "2 requests across 2 hospitals · 0 waiting" })).toBeVisible();
		await expect(table.getByText("Laura Fleming, MD")).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "All" }));
		await expect(canvas.getByRole("heading", { level: 1, name: "9 requests across 5 hospitals · 2 waiting" })).toBeVisible();
	},
};

/**
 * Open shifts, Intercept oversight's way to the open shifts (no Sidebar item on its side): the upcoming shift coverage
 * requests still Open, the same rows as Requests. Bridgeport's is the only one; the booked, cancelled and unfilled
 * shifts stay under Shift coverage. The Sidebar has no Open shifts.
 */
export const OpenShifts: Story = {
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "9 requests across 5 hospitals · 2 waiting" })).toBeVisible();
		await expect(canvas.queryByRole("link", { name: /^Open shifts/ })).not.toBeInTheDocument();
		await expect(canvas.queryByRole("button", { name: /^Open shifts$/ })).not.toBeInTheDocument();

		await userEvent.click(canvas.getByRole("button", { name: /^Open shifts/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: "1 request at Bridgeport Valley · 1 waiting" })).toBeVisible();
		const rows = within(canvas.getByRole("table", { name: "Requests" })).getAllByRole("row").slice(1);
		await expect(rows).toHaveLength(1);
		await expect(rows[0]).toHaveTextContent("Bridgeport Valley");
		await expect(rows[0]).toHaveTextContent("Open");

		// Shift coverage keeps every shift, whatever its status.
		await userEvent.click(canvas.getByRole("button", { name: /^Shift coverage/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: "5 requests across 4 hospitals · 1 waiting" })).toBeVisible();
		// Waiting: the open shift and the Nephrology consult nobody has accepted yet.
		await userEvent.click(canvas.getByRole("button", { name: /^Waiting/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: "2 requests across 2 hospitals · 2 waiting" })).toBeVisible();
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

/** Group by location: a band names each hospital, alphabetical; off on a single hospital's tab. */
export const GroupedByLocation: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("switch", { name: "Group by location" }));
		const table = within(canvas.getByRole("table", { name: "Requests" }));
		await expect(table.getByRole("rowheader", { name: "Alliance Community" })).toBeVisible();
		await userEvent.click(canvas.getByRole("tab", { name: /^Sidney Regional/ }));
		await expect(canvas.getByRole("switch", { name: "Group by location" })).toBeDisabled();
		await expect(canvas.getByRole("heading", { level: 1, name: "2 requests at Sidney Regional · 0 waiting" })).toBeVisible();
	},
};

/** No requests yet: the page's empty state. */
export const Empty: Story = {
	args: { marketplaceRequests: { requests: [] } },
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("No coverage requests")).toBeVisible();
	},
};
