import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, waitFor, within } from "storybook/test";

import { cancelCoverageRequest, postCoverageRequest, resetMarketplaceRequests } from "../marketplace/marketplace-requests";
import monitoringMeta, { Default as MonitoringDefault } from "../monitoring/monitoring.stories";
import { sampleAccounts } from "../sample-data/sample-accounts";
import { clearPrototypeLocation } from "../sample-data/prototype-links";
import { Administration } from "./administration";
import { sampleAdministration } from "./sample-data/sample-administration";

const ryanCooper = sampleAccounts.find((account) => account.id === "ryan-cooper")!;

// Intercept's Administration (`administration.tsx`; PRD System Administration), as the Operations Lead: Intercept Live's
// shell opened on each of its six pages. A hospital's own Administration is Hospital workspace's.
const meta = {
	title: "Layouts/Intercept Live/Administration",
	component: Administration,
	parameters: {
		layout: "fullscreen",
		docs: { source: { type: "code" } },
	},
	beforeEach: () => {
		clearPrototypeLocation({ onlyInTests: true });
		// What's posted lasts until a reload, so each story starts from the samples.
		resetMarketplaceRequests();
	},
	render: (args, context) => MonitoringDefault.render!({ ...args, defaultPage: args.defaultPage ?? "Operations" } as never, context as never),
	args: {
		...monitoringMeta.args,
		administration: sampleAdministration,
		user: ryanCooper.user,
	},
} satisfies Meta<typeof Administration>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The gap the stories post: Alliance's night nurse, in two days. */
const gap = /^Critical Care RN, Alliance Community, .*, Gap$/;
const posted = /^Critical Care RN, Alliance Community, .*, Posted, not covered$/;

/** Who's on shift, what needs attention, the call queues, the coverage ahead and who's being onboarded. */
export const Operations: Story = {
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "4 clinicians on shift · 4 things to look at" })).toBeVisible();
		const table = within(canvas.getByRole("table", { name: "Clinicians on shift" }));
		await expect(table.getAllByRole("row")).toHaveLength(5);

		// A queue shows who answers it; it says how many wait, never who.
		await userEvent.click(canvas.getByRole("button", { name: /^Bedside support/ }));
		await expect(within(canvas.getByRole("table", { name: "Clinicians on shift" })).getAllByRole("row")).toHaveLength(3);
		await userEvent.click(canvas.getByRole("button", { name: "Answers Bedside support" }));

		await userEvent.click(canvas.getByRole("button", { name: /^Away or offline/ }));
		await expect(canvas.getByText("Maria Ruiz, RN")).toBeVisible();
		await expect(canvas.queryByText("James Turner, APP")).not.toBeInTheDocument();

		// Each line opens the page behind it, already filtered.
		await userEvent.click(canvas.getByRole("button", { name: /^4 coverage gaps in the next 7 days/ }));
		await expect(await canvas.findByRole("heading", { level: 1, name: "4 shifts across 5 hospitals · 4 not covered" })).toBeVisible();
		await expect(canvas.getByRole("button", { name: /^Gaps/ })).toHaveAttribute("aria-pressed", "true");
	},
};

/** Seven days of shifts by hospital and discipline; the tabs count what isn't covered, posted or not. */
export const Coverage: Story = {
	args: { defaultPage: "Coverage" },
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "203 shifts across 5 hospitals · 12 not covered" })).toBeVisible();
		await userEvent.click(canvas.getByRole("tab", { name: "Sidney Regional, 3 shifts not covered" }));
		await expect(canvas.getByRole("heading", { level: 1, name: "42 shifts at Sidney Regional · 3 not covered" })).toBeVisible();
		await userEvent.click(canvas.getByRole("tab", { name: /^All hospitals/ }));

		// Someone scheduled who can't work it isn't covered, and the shift says why.
		await userEvent.click(canvas.getByRole("button", { name: /^Not eligible/ }));
		await userEvent.click(canvas.getByRole("button", { name: /^Critical Care RN, Alliance Community, .*Not eligible, Paul Bishop, RN$/ }));
		const dialog = within(await screen.findByRole("dialog"));
		await waitFor(() => expect(dialog.getByText("Nebraska license expires before the shift", { selector: "p" })).toBeVisible());
		// Nobody assigns or overrides here, and only a shift with nobody on it can be posted.
		await expect(dialog.getAllByRole("button")).toHaveLength(1);
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

		// The list has the same shifts, what isn't covered first.
		await userEvent.click(canvas.getByRole("button", { name: "All" }));
		await userEvent.click(canvas.getByRole("button", { name: "List" }));
		await expect(within(canvas.getByRole("table", { name: "Coverage" })).getAllByRole("row")[1]).toHaveTextContent("Gap");
	},
};

/**
 * An Operations Lead posts a gap for its hospital: Marketplace's own form with the shift filled in, then View request in
 * its place. The shift stays not covered, and the request is in Requests and in the audit trail.
 */
export const PostAGap: Story = {
	args: { defaultPage: "Coverage" },
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: gap }));
		await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Post to Marketplace" }));
		const form = within(await screen.findByRole("dialog", { name: "Post to Marketplace" }));
		// The shift is the gap's: only the note is asked for.
		await expect(form.getAllByRole("textbox")).toHaveLength(1);
		await expect(form.queryByRole("combobox")).not.toBeInTheDocument();
		await waitFor(() => expect(form.getByText("Critical Care RN")).toBeVisible());
		await waitFor(() => expect(form.getByText("3 eligible clinicians")).toBeVisible());
		await userEvent.type(form.getByRole("textbox"), "Two patients on ventilators expected.");
		await userEvent.click(form.getByRole("button", { name: "Post request" }));

		const shift = within(await screen.findByRole("dialog", { name: "Critical Care RN, night shift" }));
		await waitFor(() => expect(shift.getByText("Posted, not covered")).toBeVisible());
		await waitFor(() => expect(shift.getByText("Ryan Cooper, for Alliance Community")).toBeVisible());
		await expect(shift.queryByRole("button", { name: "Post to Marketplace" })).not.toBeInTheDocument();
		// Posting doesn't cover it.
		await expect(canvas.getByRole("heading", { level: 1, name: /12 not covered$/, hidden: true })).toBeInTheDocument();

		await userEvent.click(shift.getByRole("button", { name: "View request" }));
		await expect(await canvas.findByRole("heading", { level: 1, name: /^35 requests/, hidden: true })).toBeInTheDocument();
		const request = within(await screen.findByRole("dialog"));
		await waitFor(() => expect(request.getByText("Posted by Intercept for Alliance Community")).toBeVisible());
		await waitFor(() => expect(request.getByText("By Ryan Cooper, Operations Lead")).toBeVisible());
	},
};

/** A shift with a request can't be posted again, whoever posted it; once the hospital cancels the request, it's a gap again. */
export const NoSecondRequest: Story = {
	args: { defaultPage: "Coverage" },
	play: async ({ canvas, userEvent }) => {
		await canvas.findByRole("button", { name: gap });
		const slot = sampleAdministration.slots.find(
			(item) => item.hospitalId === "alliance" && item.role === "Critical Care RN" && item.kind === "night" && item.note,
		)!;
		// The hospital posts the same shift from its own side.
		const { hospitalId, role, unit, start, end, timeZone } = slot;
		const request = postCoverageRequest({ hospitalId, role, unit, start, end, timeZone, eligible: [] }, "Alliance Community");
		// The night before is posted too, from the samples.
		await waitFor(() => expect(canvas.getAllByRole("button", { name: posted })).toHaveLength(2));
		await userEvent.click(canvas.getAllByRole("button", { name: posted })[1]);
		const dialog = within(await screen.findByRole("dialog"));
		await waitFor(() => expect(dialog.getByRole("button", { name: "View request" })).toBeVisible());
		await expect(dialog.queryByRole("button", { name: "Post to Marketplace" })).not.toBeInTheDocument();

		cancelCoverageRequest(request, "Alliance Community", "No longer needed");
		await expect(await dialog.findByRole("button", { name: "Post to Marketplace" })).toBeVisible();
		await expect(dialog.queryByRole("button", { name: "View request" })).not.toBeInTheDocument();
	},
};

/** Joanna Smith, a super admin, posts a gap too; the request says it was posted as one, not as an Intensivist. */
export const SuperAdminPosts: Story = {
	args: { defaultPage: "Coverage", user: monitoringMeta.args.user },
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: gap }));
		await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Post to Marketplace" }));
		const form = within(await screen.findByRole("dialog", { name: "Post to Marketplace" }));
		await userEvent.click(await form.findByRole("button", { name: "Post request" }));

		const shift = within(await screen.findByRole("dialog", { name: "Critical Care RN, night shift" }));
		await waitFor(() => expect(shift.getByText("Joanna Smith, for Alliance Community")).toBeVisible());
		await userEvent.click(shift.getByRole("button", { name: "View request" }));
		await canvas.findByRole("heading", { level: 1, name: /^35 requests/, hidden: true });
		await expect(await within(await screen.findByRole("dialog")).findByText("By Joanna Smith, Super admin")).toBeInTheDocument();
	},
};

/** A System Administrator who isn't a super admin reads everything here; posting for a hospital isn't theirs. */
export const WithoutPosting: Story = {
	args: {
		defaultPage: "Coverage",
		user: { name: "Karen Doyle", initials: "KD", tone: 5, role: "System Administrator", shiftEnds: "" },
		workspaces: ["Administration", "Marketplace"],
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: gap }));
		const dialog = within(await screen.findByRole("dialog"));
		await waitFor(() => expect(dialog.getByText("Gap")).toBeVisible());
		await expect(dialog.queryByRole("button", { name: "Post to Marketplace" })).not.toBeInTheDocument();
	},
};

/** Intercept's clinicians, flagged first; a row opens where they can work and why, their credentials and shifts. */
export const Providers: Story = {
	args: { defaultPage: "Providers" },
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "16 providers across 5 hospitals · 4 flagged" })).toBeVisible();
		const rows = within(canvas.getByRole("table", { name: "Providers" })).getAllByRole("row");
		await expect(rows[1]).toHaveTextContent("Credential expired");

		await userEvent.click(canvas.getByRole("button", { name: "Eligibility by hospital" }));
		const matrix = within(canvas.getByRole("table", { name: "Eligibility by hospital" }));
		await expect(within(matrix.getByRole("row", { name: /Nathan Cooper/ })).getByText("Not privileged")).toBeVisible();

		await userEvent.click(matrix.getByRole("button", { name: /Nathan Cooper/ }));
		const title = await canvas.findByRole("heading", { level: 1, name: "Nathan Cooper, APP · Advanced Practice Provider (APP)" });
		await waitFor(() => expect(title).toHaveFocus());
		await expect(canvas.getByRole("cell", { name: "Not privileged at Alliance Community" })).toBeVisible();

		// Back to the list as it was, on the row it came from.
		await userEvent.click(canvas.getByRole("button", { name: "Providers" }));
		await waitFor(() => expect(canvas.getByRole("button", { name: /Nathan Cooper/ })).toHaveFocus());
		await expect(canvas.getByRole("table", { name: "Eligibility by hospital" })).toBeVisible();
	},
};

/**
 * Every column of Administration's tables sorts from its heading: Providers here, and a hospital's column on Eligibility
 * by hospital puts who can work there first. Someone with nothing in the column is last both ways.
 */
export const Sorting: Story = {
	args: { defaultPage: "Providers" },
	play: async ({ canvas, userEvent }) => {
		const table = within(await canvas.findByRole("table", { name: "Providers" }));
		const row = (index: number) => table.getAllByRole("row").slice(1).at(index)!;
		const sortBy = (name: string) => userEvent.click(table.getByRole("button", { name }));
		await sortBy("Discipline");
		await expect(row(0)).toHaveTextContent("Advanced Practice Provider (APP)");
		await sortBy("Discipline");
		await expect(row(0)).toHaveTextContent("Intensivist");
		for (const direction of ["ascending", "descending"]) {
			await sortBy("Next shift");
			await expect(table.getByRole("columnheader", { name: "Next shift" })).toHaveAttribute("aria-sort", direction);
			await expect(row(-1)).toHaveTextContent("None scheduled");
		}

		await userEvent.click(canvas.getByRole("button", { name: "Eligibility by hospital" }));
		const matrix = within(canvas.getByRole("table", { name: "Eligibility by hospital" }));
		await userEvent.click(matrix.getByRole("button", { name: "Alliance Community" }));
		await expect(within(matrix.getAllByRole("row")[1]).getAllByRole("cell")[1]).toHaveTextContent(/^Eligible/);
	},
};

/** Every hospital on the platform, the ones behind first; a row opens its feeds and what it set. */
export const Hospitals: Story = {
	args: { defaultPage: "Hospitals" },
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "6 hospitals · 1 delayed or offline" })).toBeVisible();
		await expect(within(canvas.getByRole("table", { name: "Hospitals" })).getAllByRole("row")[1]).toHaveTextContent("Sidney Regional");

		await userEvent.click(canvas.getByRole("button", { name: "Sidney Regional" }));
		await expect(await canvas.findByRole("heading", { level: 1, name: "Sidney Regional · Sidney, NE" })).toBeVisible();
		await expect(canvas.getByText("2 of 6 connected feeds behind.")).toBeVisible();
		await expect(canvas.getByRole("row", { name: /^Note write-back On/ })).toBeVisible();

		await userEvent.click(canvas.getByRole("button", { name: "Hospitals" }));
		await userEvent.click(canvas.getByRole("button", { name: /^Setting up/ }));
		await userEvent.click(canvas.getByRole("button", { name: "Ash Hollow Memorial" }));
		await expect(await canvas.findByRole("heading", { level: 2, name: "Setup" })).toBeVisible();
	},
};

/** The credential and sepsis bundle reports, one hospital's sepsis at a time, and the audit trail. */
export const Compliance: Story = {
	args: { defaultPage: "Compliance" },
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "Compliance · across 5 hospitals" })).toBeVisible();
		// What Intercept posts for a hospital is in the trail at once.
		postCoverageRequest(
			{
				hospitalId: "chadron",
				role: "Critical Care RN",
				unit: "Med-Surg",
				start: new Date(Date.now() + 30 * 60 * 60_000).toISOString(),
				end: new Date(Date.now() + 42 * 60 * 60_000).toISOString(),
				timeZone: "America/Denver",
				postedBy: { name: "Ryan Cooper", role: "Operations Lead" },
			},
			"Chadron Memorial",
		);
		const trail = () => within(canvas.getByRole("table", { name: "Audit trail" })).getAllByRole("row");
		await waitFor(() => expect(trail()[1]).toHaveTextContent("Posted a coverage gap to the Marketplace"));
		await userEvent.click(canvas.getByRole("button", { name: /^Settings/ }));
		await expect(trail()[1]).toHaveTextContent("Changed alert thresholds");

		await userEvent.click(canvas.getByRole("tab", { name: "Alliance Community" }));
		await expect(canvas.getByRole("heading", { level: 1, name: "Compliance · Alliance Community" })).toBeVisible();
		await expect(canvas.getByText("11 providers privileged at Alliance Community")).toBeVisible();
	},
};

/** The AI agents: what each may do alone and how often its suggestions are taken. One opens in place. */
export const System: Story = {
	args: { defaultPage: "System" },
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "10 AI agents · 6 running" })).toBeVisible();
		await expect(canvas.getByRole("row", { name: /^Sepsis Sniffer .* 77% accepted 41 of 53 · 9 elapsed$/ })).toBeVisible();
		const predictor = canvas.getByRole("button", { name: "Deterioration Predictor" });
		await userEvent.click(predictor);
		await expect(predictor).toHaveAttribute("aria-expanded", "true");
		await waitFor(() => expect(canvas.getByText("It needs FDA clearance before anyone can use it.")).toBeVisible());
		await userEvent.click(predictor);
		await waitFor(() => expect(canvas.queryByText("It needs FDA clearance before anyone can use it.")).not.toBeInTheDocument());
	},
};
