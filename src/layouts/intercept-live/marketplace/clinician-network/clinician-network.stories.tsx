import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, within } from "storybook/test";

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
			await canvas.findByRole("heading", { level: 1, name: "22 clinicians across 5 hospitals · 6 flagged" }),
		).toBeVisible();
		const table = within(canvas.getByRole("table", { name: "Clinicians" }));
		// Flags where the other Marketplace tables have Status: right after what names the row (MKT-008).
		await expect(table.getAllByRole("columnheader")[1]).toHaveTextContent("Flags");
		const rows = table.getAllByRole("row").slice(1);
		// Flagged first, by last name: Brennan has no privileges anywhere.
		await expect(rows[0]).toHaveTextContent("Gregory Brennan, MD");
		await expect(rows[0]).toHaveTextContent("No privileges");
		await expect(canvas.getByRole("tab", { name: "Sidney Regional, 13 clinicians" })).toBeVisible();

		// Privileged at says what it means, on focus as on hover; the heading's name stays the term alone.
		const heading = table.getByRole("columnheader", { name: "Privileged at" });
		within(heading).getByRole("button", { name: "Privileged at" }).focus();
		await expect(await screen.findByRole("tooltip")).toHaveTextContent("The hospitals that have cleared this clinician to treat patients there.");
		await userEvent.keyboard("{Escape}");

		// A hospital's tab: the clinicians privileged there, and the work done there.
		await userEvent.click(canvas.getByRole("tab", { name: /^Bridgeport Valley/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: /^\d+ clinicians at Bridgeport Valley · \d+ flagged$/ })).toBeVisible();
		await expect(within(table.getByText("Kevin Marsh, MD").closest("tr")!).getByText("6 shifts")).toBeVisible();

		// Flagged, then back to All.
		await userEvent.click(canvas.getByRole("tab", { name: /^All hospitals/ }));
		await userEvent.click(canvas.getByRole("button", { name: /^Flagged/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: "6 clinicians across 5 hospitals · 6 flagged" })).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "All" }));
		await expect(canvas.getByRole("heading", { level: 1, name: "22 clinicians across 5 hospitals · 6 flagged" })).toBeVisible();
	},
};

/**
 * Every column sorts from its heading. Flags puts what keeps a clinician from work first, and those with none last both
 * ways; Worked the most first.
 */
export const Sorting: Story = {
	play: async ({ canvas, userEvent }) => {
		const table = within(await canvas.findByRole("table", { name: "Clinicians" }));
		const row = (index: number) => table.getAllByRole("row").slice(1).at(index)!;
		const sortBy = (name: string) => userEvent.click(table.getByRole("button", { name }));
		await sortBy("Flags");
		await expect(row(0)).toHaveTextContent("Not board certified");
		await expect(row(-1)).toHaveTextContent("No flags");
		await sortBy("Flags");
		await expect(row(0)).toHaveTextContent("No privileges");
		await expect(row(-1)).toHaveTextContent("No flags");
		for (const name of ["Clinician", "Takes", "Licensed in", "Privileged at"]) {
			await sortBy(name);
			await expect(table.getByRole("columnheader", { name })).toHaveAttribute("aria-sort", "ascending");
		}
		await expect(row(0)).toHaveTextContent("Alliance Community");
		await sortBy("Worked");
		await expect(table.getByRole("columnheader", { name: "Worked" })).toHaveAttribute("aria-sort", "descending");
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
