import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";

import monitoringMeta, { Default as MonitoringDefault } from "../../monitoring/monitoring.stories";
import { clearPrototypeLocation } from "../../sample-data/prototype-links";
import { Contracts } from "./contracts";
import { sampleServiceAgreements } from "./sample-data/sample-service-agreements";

// The Marketplace Contracts & billing layout (`contracts.tsx`): Intercept Live's shell opened on Marketplace ›
// Contracts & billing. Its content is `ContractsPanel`.
const meta = {
	title: "Layouts/Intercept Live/Marketplace Contracts & billing",
	component: Contracts,
	parameters: {
		layout: "fullscreen",
		docs: { source: { type: "code" } },
	},
	beforeEach: () => clearPrototypeLocation({ onlyInTests: true }),
	// Monitoring's live app, opened on Contracts & billing: it keeps the place in the address
	// (`?workspace=marketplace&page=contracts+%26+billing`, and the page's own `hospital` and `view`).
	render: (args, context) =>
		MonitoringDefault.render!({ ...args, defaultPage: args.defaultPage ?? "Contracts & billing" } as never, context as never),
	args: {
		...monitoringMeta.args,
		serviceAgreements: { agreements: sampleServiceAgreements },
	},
} satisfies Meta<typeof Contracts>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Every hospital's service agreement, the ones due for renewal first; a row opens its hospital's tab. */
export const Default: Story = {
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "5 service agreements · 1 expiring" })).toBeVisible();
		const table = within(canvas.getByRole("table", { name: "Service agreements" }));
		// Status right after what names the row, as on every Marketplace table (MKT-008).
		await expect(table.getAllByRole("columnheader")[1]).toHaveTextContent("Status");
		const rows = table.getAllByRole("row").slice(1);
		await expect(rows[0]).toHaveTextContent("Bridgeport Valley");
		await expect(rows[0]).toHaveTextContent("Expires in 24 days");
		await expect(rows[0]).toHaveTextContent("3 specialists");
		await expect(canvas.getByText(/^Not shown in this phase\./)).toBeVisible();

		await userEvent.click(canvas.getByRole("button", { name: /^Expiring/ }));
		await expect(canvas.getByRole("heading", { level: 1, name: "1 service agreement · 1 expiring" })).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "All" }));

		// A row opens its hospital's agreement, and focus goes with it.
		await userEvent.click(table.getByRole("button", { name: "Sidney Regional" }));
		const title = canvas.getByRole("heading", { level: 1, name: "Sidney Regional’s service agreement · 7 specialists" });
		await expect(title).toHaveFocus();
		await expect(canvas.getByRole("tab", { name: "Sidney Regional" })).toHaveAttribute("aria-selected", "true");
		const specialists = within(canvas.getByRole("table", { name: "Specialists within the agreement" }));
		await expect(within(specialists.getByText("Steven Holt, MD").closest("tr")!).getByText("12 consults")).toBeVisible();
	},
};

/** Every column sorts from its heading, on the list and on an agreement's specialists. */
export const Sorting: Story = {
	play: async ({ canvas, userEvent }) => {
		const table = within(await canvas.findByRole("table", { name: "Service agreements" }));
		const row = (index: number) => table.getAllByRole("row").slice(1).at(index)!;
		const sortBy = (name: string) => userEvent.click(table.getByRole("button", { name }));
		await sortBy("Specialists");
		await expect(row(0)).toHaveTextContent("7 specialists");
		await sortBy("To process");
		await expect(row(0)).toHaveTextContent("1 agreement");
		await sortBy("Status");
		await expect(row(0)).toHaveTextContent("Expires in 24 days");
		await sortBy("Status");
		await expect(row(-1)).toHaveTextContent("Expires in 24 days");
		await sortBy("Started");
		await expect(table.getByRole("columnheader", { name: "Started" })).toHaveAttribute("aria-sort", "descending");

		await userEvent.click(table.getByRole("button", { name: "Sidney Regional" }));
		const specialists = within(await canvas.findByRole("table", { name: "Specialists within the agreement" }));
		await userEvent.click(specialists.getByRole("button", { name: "Covered since" }));
		await expect(specialists.getByRole("columnheader", { name: "Covered since" })).toHaveAttribute("aria-sort", "descending");
	},
};

/**
 * One record with Requests: Chadron's agreement to process opens Requests on it, and once the Curator adds the
 * specialist they're within Chadron's agreement here too, with a line in its Activity.
 */
export const AgreementProcessed: Story = {
	play: async ({ canvas, canvasElement, userEvent }) => {
		await userEvent.click(await canvas.findByRole("tab", { name: "Chadron Memorial" }));
		await expect(canvas.getByRole("heading", { level: 1, name: "Chadron Memorial’s service agreement · 4 specialists" })).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "1 agreement to process at Chadron Memorial, open in Requests" }));

		// Requests, on Chadron's Agreements to process.
		await expect(await canvas.findByRole("heading", { level: 1, name: "1 request at Chadron Memorial · 0 waiting" })).toBeVisible();
		await userEvent.click(within(canvas.getByRole("table", { name: "Requests" })).getByRole("button", { name: "Psychiatry" }));
		const body = within(canvasElement.ownerDocument.body);
		const dialog = within(await body.findByRole("dialog"));
		await userEvent.click(dialog.getByRole("button", { name: "Add to agreements" }));
		await userEvent.click(dialog.getByRole("button", { name: "Close request details" }));
		await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());

		await userEvent.click(canvas.getByRole("link", { name: "Contracts & billing" }));
		await userEvent.click(await canvas.findByRole("tab", { name: "Chadron Memorial" }));
		await expect(canvas.getByRole("heading", { level: 1, name: "Chadron Memorial’s service agreement · 5 specialists" })).toBeVisible();
		await expect(canvas.getByText("Laura Fleming, MD added")).toBeVisible();
		await expect(canvas.queryByRole("button", { name: /to process at Chadron/ })).toBeNull();
	},
};

const daysFromNow = (days: number) => new Date(Date.now() + days * 24 * 60 * 60_000).toISOString();

/** An agreement whose term ended, and a hospital with none. */
export const ExpiredAndMissing: Story = {
	args: {
		serviceAgreements: {
			agreements: sampleServiceAgreements
				.filter((agreement) => agreement.hospitalId !== "regional-west")
				.map((agreement) => (agreement.hospitalId === "alliance" ? { ...agreement, endsOn: daysFromNow(-6) } : agreement)),
		},
	},
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "4 service agreements · 1 expiring · 1 expired" })).toBeVisible();
		const rows = within(canvas.getByRole("table", { name: "Service agreements" })).getAllByRole("row").slice(1);
		await expect(rows[0]).toHaveTextContent("Alliance Community");
		await expect(rows[0]).toHaveTextContent("Expired");
		await userEvent.click(canvas.getByRole("tab", { name: "Regional West" }));
		await expect(canvas.getByRole("heading", { name: "No service agreement yet" })).toBeVisible();
	},
};

/** No agreements at all. */
export const Empty: Story = {
	args: { serviceAgreements: { agreements: [] } },
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("heading", { name: "No service agreements yet" })).toBeVisible();
	},
};
