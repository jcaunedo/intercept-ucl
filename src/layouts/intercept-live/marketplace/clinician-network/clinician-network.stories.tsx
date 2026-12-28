import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";

import monitoringMeta, { Default as MonitoringDefault } from "../../monitoring/monitoring.stories";
import { clearPrototypeLocation } from "../../sample-data/prototype-links";
import { ClinicianNetwork } from "./clinician-network";
import { sampleClinicianNetwork } from "./sample-data/sample-clinician-network";

// The Marketplace Clinician network layout (`clinician-network.tsx`): Intercept Live's shell opened on Marketplace ›
// Clinician network. Its content is `ClinicianNetworkPanel`.
const meta = {
	title: "Layouts/Intercept Live/Marketplace Clinician network",
	component: ClinicianNetwork,
	parameters: {
		layout: "fullscreen",
		docs: { source: { type: "code" } },
	},
	beforeEach: () => clearPrototypeLocation({ onlyInTests: true }),
	// Monitoring's live app, opened on Clinician network: it keeps the place in the address
	// (`?workspace=marketplace&page=clinician+network`, and the page's own `view` and `layout`).
	render: (args, context) =>
		MonitoringDefault.render!({ ...args, defaultPage: args.defaultPage ?? "Clinician network" } as never, context as never),
	args: {
		...monitoringMeta.args,
		clinicianNetwork: { clinicians: sampleClinicianNetwork },
	},
} satisfies Meta<typeof ClinicianNetwork>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Every independent clinician, flagged first, then by last name. Each hospital tab counts the clinicians privileged
 * there; the chips count the current tab's.
 */
export const Default: Story = {
	play: async ({ canvas, userEvent }) => {
		await expect(
			await canvas.findByRole("heading", { level: 1, name: "22 clinicians across 5 hospitals · 5 flagged" }),
		).toBeVisible();
		const table = within(canvas.getByRole("table", { name: "Clinicians" }));
		// Flags where the other Marketplace tables have Status: right after what names the row (MKT-008).
		await expect(table.getAllByRole("columnheader")[1]).toHaveTextContent("Flags");
		const rows = table.getAllByRole("row").slice(1);
		// Flagged first, by last name: Brennan has no privileges anywhere.
		await expect(rows[0]).toHaveTextContent("Gregory Brennan, MD");
		await expect(rows[0]).toHaveTextContent("No privileges");
		await expect(canvas.getByRole("tab", { name: "Sidney Regional, 13 clinicians" })).toBeVisible();

		// A hospital's tab: the clinicians privileged there, and the work done there.
		await userEvent.click(canvas.getByRole("tab", { name: /^Bridgeport Valley/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: /^\d+ clinicians at Bridgeport Valley · \d+ flagged$/ })).toBeVisible();
		await expect(within(table.getByText("Kevin Marsh, MD").closest("tr")!).getByText("6 shifts")).toBeVisible();

		// Flagged, then back to All.
		await userEvent.click(canvas.getByRole("tab", { name: /^All hospitals/ }));
		await userEvent.click(canvas.getByRole("button", { name: /^Flagged/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: "5 clinicians across 4 hospitals · 5 flagged" })).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "All" }));
		await expect(canvas.getByRole("heading", { level: 1, name: "22 clinicians across 5 hospitals · 5 flagged" })).toBeVisible();
	},
};

/** The same clinicians as cards, from the toggle at the filter row's right end. */
export const Cards: Story = {
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("table", { name: "Clinicians" })).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Cards" }));
		const list = canvas.getByRole("list", { name: "Clinicians" });
		// One card a clinician (the flags inside a card are lists of their own).
		await expect(list.children).toHaveLength(22);
		await expect(within(list).getByText("Kevin Marsh, MD")).toBeVisible();
	},
};
