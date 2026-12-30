import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, waitFor, within } from "storybook/test";

import { sampleClinicianNetwork } from "../marketplace/clinician-network/sample-data/sample-clinician-network";
import { sampleServiceAgreements } from "../marketplace/contracts/sample-data/sample-service-agreements";
import { resetMarketplaceRequests } from "../marketplace/marketplace-requests";
import { sampleRequests } from "../marketplace/requests/sample-data/sample-requests";
import monitoringMeta, { Default as MonitoringDefault } from "../monitoring/monitoring.stories";
import { clearPrototypeLocation } from "../sample-data/prototype-links";
import { sampleAccounts } from "../sample-data/sample-accounts";
import { sampleHospitals } from "../sample-data/sample-workspace";
import { resetSpecialistRequests } from "../specialist-request/specialist-request-store";
import { HospitalWorkspace } from "./hospital-workspace";

const administrator = sampleAccounts.find((account) => account.hospital)!;
const otherHospitals = /Alliance|Bridgeport|Chadron|Regional West/;

// A hospital's own side of Intercept Live (PRD Marketplace §6): Sidney Regional, as Nancy Hollis, its Client
// Administrator, sees it. In the prototype it opens by signing in as her; here each story opens one of its pages.
const meta = {
	title: "Layouts/Intercept Live/Hospital workspace",
	component: HospitalWorkspace,
	parameters: {
		layout: "fullscreen",
		// The layouts' sample data is large: the snippet is the story's source, not every record serialized.
		docs: { source: { type: "code" } },
	},
	beforeEach: () => resetMarketplaceRequests(),
	args: {
		user: administrator.user,
		hospital: administrator.hospital!,
		marketplace: {
			hospitals: sampleHospitals,
			requests: sampleRequests,
			clinicians: sampleClinicianNetwork,
			agreements: sampleServiceAgreements,
		},
		clock: "Tue Dec 29 · 9:12 AM",
		location: { page: "Requests" },
	},
} satisfies Meta<typeof HospitalWorkspace>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Requests (MKT-031): the hospital's own, those waiting for its approval first, then the newest, with no Hospital column, no bar of hospitals and no Agreements
 * to process. Nothing of another hospital is on the page.
 */
export const Requests: Story = {
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "10 requests at Sidney Regional · 3 waiting · 1 to approve" })).toBeVisible();
		const table = within(canvas.getByRole("table", { name: "Requests" }));
		await expect(table.queryByRole("columnheader", { name: "Hospital" })).not.toBeInTheDocument();
		await expect(table.getAllByRole("row")).toHaveLength(11);
		await expect(table.getAllByRole("row")[1]).toHaveTextContent("Awaiting approval");
		await expect(canvas.queryByRole("button", { name: /^Agreements to process/ })).not.toBeInTheDocument();
		await expect(canvas.queryByRole("tab", { name: /^All hospitals/ })).not.toBeInTheDocument();
		await expect(canvas.queryByText(otherHospitals)).not.toBeInTheDocument();
	},
};

/** The same shifts on the calendar (MKT-040): the hospital's alone, without its name on each. */
export const RequestsCalendar: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: /^Calendar$/ }));
		await expect(await canvas.findByRole("heading", { level: 1, name: /^[A-Z][a-z]+ \d{4} - \d+ requests? at Sidney Regional · \d+ waiting( · 1 to approve)?$/ })).toBeVisible();
		await expect(canvas.getByRole("tab", { name: "Month" })).toHaveAttribute("aria-selected", "true");
		await expect(canvas.queryByRole("button", { name: otherHospitals })).not.toBeInTheDocument();
	},
};

/**
 * New coverage request (MKT-030), the Sidebar's button: what's missing is said on the first try, the form says how many
 * clinicians are eligible and free, and the request posted is Open in Requests, under the one waiting for approval.
 */
export const NewCoverageRequest: Story = {
	args: { location: { page: "Clinician network" } },
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: "New coverage request" }));
		const dialog = within(await screen.findByRole("dialog", { name: "New coverage request" }));
		await userEvent.click(dialog.getByRole("button", { name: "Post request" }));
		await expect(await dialog.findAllByRole("alert")).toHaveLength(2);
		await expect(dialog.getByRole("combobox", { name: "Discipline" })).toHaveFocus();

		await userEvent.click(dialog.getByRole("combobox", { name: "Discipline" }));
		await userEvent.click(await screen.findByRole("option", { name: "Cardiologist" }));
		await expect(dialog.getByRole("status")).toHaveTextContent(/^\d eligible clinicians? · \d available at that time$/);
		await userEvent.click(dialog.getByRole("combobox", { name: "Unit" }));
		await userEvent.click(await screen.findByRole("option", { name: "ICU" }));
		await expect(dialog.queryByRole("alert")).not.toBeInTheDocument();
		await userEvent.type(dialog.getByRole("textbox", { name: /^Note for the clinician/ }), "Echo on site until 5 PM.");
		await userEvent.click(dialog.getByRole("button", { name: "Post request" }));

		await expect(await canvas.findByRole("heading", { level: 1, name: "11 requests at Sidney Regional · 4 waiting · 1 to approve" })).toBeInTheDocument();
		await expect(canvas.getByText(/^Request posted\. \d eligible clinicians? sees? it in Open shifts\.$/)).toBeInTheDocument();
		const posted = within(canvas.getByRole("table", { name: "Requests" })).getAllByRole("row")[2];
		await expect(posted).toHaveTextContent("CardiologistICU");
		await expect(posted).toHaveTextContent("Open");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await userEvent.click(within(posted).getByRole("button"));
		const details = within(await screen.findByRole("dialog", { name: "Cardiologist · ICU" }));
		await expect(details.getByText("Echo on site until 5 PM.")).toBeInTheDocument();
		await expect(details.getByText("By Nancy Hollis")).toBeInTheDocument();
	},
};

/** Cancel request (MKT-031), on an open shift's details, with why: it's Cancelled, and its history says so. */
export const CancelRequest: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole("button", { name: /^Open shifts/ }));
		const table = within(canvas.getByRole("table", { name: "Requests" }));
		await userEvent.click(table.getByRole("button", { name: /^Cardiologist/ }));
		const dialog = within(await screen.findByRole("dialog", { name: "Cardiologist · Step-down" }));
		await userEvent.click(dialog.getByRole("button", { name: "Cancel request" }));
		const submit = () => dialog.getAllByRole("button", { name: "Cancel request" }).at(-1)!;
		await userEvent.click(submit());
		await expect(await dialog.findByText("Choose a reason.")).toBeInTheDocument();
		await userEvent.click(dialog.getAllByRole("radio")[0]);
		await userEvent.click(submit());
		await expect(await dialog.findByText("Cancelled by Sidney Regional")).toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await expect(canvas.getByRole("heading", { level: 1, name: "1 request at Sidney Regional · 1 waiting" })).toBeVisible();
	},
};

/**
 * Approve (MKT-035): Sidney approves each booking. Every page but Requests says who's waiting, with a dot on Requests;
 * the request's details show the clinician and why they're eligible. Approved, the shift is theirs.
 */
export const ApproveBooking: Story = {
	args: { location: { page: "Clinician network" } },
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByText(/^Lauren Bennett, RN requested your Critical Care RN shift on /)).toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: "Requests, Unread" })).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "Approve or decline" }));

		const dialog = within(await screen.findByRole("dialog", { name: "Critical Care RN · ICU" }));
		await expect(dialog.getByRole("heading", { name: "Booking request" })).toBeInTheDocument();
		await expect(dialog.getByText(/^Requested · /)).toBeInTheDocument();
		await userEvent.click(dialog.getByRole("button", { name: "Approve" }));
		await waitFor(() => expect(dialog.getByText(/^Approved: Lauren Bennett, RN is booked/)).toHaveTextContent("Nancy Hollis"));
		await expect(dialog.getByText("Approved by Sidney Regional")).toBeInTheDocument();
		await expect(dialog.getByText("Lauren Bennett, RN was told")).toBeInTheDocument();
		await expect(dialog.queryByRole("button", { name: "Decline" })).not.toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await expect(canvas.getByRole("heading", { level: 1, name: "10 requests at Sidney Regional · 2 waiting" })).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Requests" })).toBeInTheDocument();
	},
};

/**
 * Decline (MKT-035): with a reason, which the clinician reads. The shift is Open again to everyone eligible but them, and
 * the hospital can't send them an offer for it.
 */
export const DeclineBooking: Story = {
	args: { location: { page: "Requests", state: { request: "req-c30" } } },
	play: async ({ userEvent }) => {
		const dialog = within(await screen.findByRole("dialog", { name: "Critical Care RN · ICU" }));
		await userEvent.click(dialog.getByRole("button", { name: "Decline" }));
		const submit = () => dialog.getAllByRole("button", { name: "Decline" }).at(-1)!;
		await expect(dialog.getByText(/Lauren Bennett, RN sees your reason\./)).toBeInTheDocument();
		await userEvent.click(submit());
		await expect(await dialog.findByText("Choose a reason.")).toBeInTheDocument();
		await userEvent.click(dialog.getByRole("radio", { name: "Needs different experience" }));
		await userEvent.click(submit());
		await expect(await dialog.findByText(/^Lauren Bennett, RN not approved: Needs different experience/)).toBeInTheDocument();
		await expect(dialog.getByText("Open")).toBeInTheDocument();
		await userEvent.click(await dialog.findByRole("button", { name: /^Review clinicians/ }));
		await expect(await dialog.findByText("Not approved for this shift")).toBeInTheDocument();
	},
};

/** Clinician network (MKT-032): who's privileged here. Other hospitals' privileges and flags aren't shown. */
export const ClinicianNetwork: Story = {
	args: { location: { page: "Clinician network" } },
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: /^13 clinicians at Sidney Regional/ })).toBeVisible();
		await expect(canvas.queryByRole("columnheader", { name: "Privileged at" })).not.toBeInTheDocument();
		await expect(canvas.queryByText(otherHospitals)).not.toBeInTheDocument();
	},
};

/** Contracts & billing (MKT-033): the hospital's own service agreement, read only, and no amounts. */
export const Contracts: Story = {
	args: { location: { page: "Contracts & billing" } },
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: /^Sidney Regional’s service agreement/ })).toBeVisible();
		await expect(canvas.getByRole("heading", { name: "Agreement" })).toBeVisible();
		await expect(canvas.getByText(/^Not shown in this phase/)).toBeVisible();
		await expect(canvas.queryByText(otherHospitals)).not.toBeInTheDocument();
	},
};

/** A hospital that hasn't posted anything: Requests starts one. */
export const NoRequests: Story = {
	args: { marketplace: { hospitals: sampleHospitals, requests: [], clinicians: sampleClinicianNetwork, agreements: [] } },
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByText("No coverage requests")).toBeVisible();
		await userEvent.click(within(canvas.getByRole("main")).getByRole("button", { name: "New coverage request" }));
		await expect(await screen.findByRole("dialog", { name: "New coverage request" })).toBeInTheDocument();
	},
};

const prototype = {
	render: (_args, context) =>
		MonitoringDefault.render!(
			{
				...monitoringMeta.args,
				marketplaceRequests: { requests: sampleRequests },
				clinicianNetwork: { clinicians: sampleClinicianNetwork },
				serviceAgreements: { agreements: sampleServiceAgreements },
				defaultSignedOut: true,
			} as never,
			context as never,
		),
	beforeEach: () => {
		clearPrototypeLocation();
		resetSpecialistRequests();
		resetMarketplaceRequests();
	},
} satisfies Partial<Story>;

/**
 * One record on every side (MKT-005), in the whole prototype: Thomas Garrison requests Sidney Regional's open shift, the
 * hospital is told and approves it (MKT-035), he reads that he's booked, and the Operations Lead sees it Booked too.
 */
export const OneRecordOnEverySide: Story = {
	...prototype,
	play: async ({ canvas, userEvent }) => {
		const viewAs = async (name: string) => {
			await userEvent.click(await canvas.findByRole("button", { name: "Prototype" }));
			await userEvent.click(await screen.findByRole("menuitem", { name }));
		};
		await userEvent.click(await canvas.findByRole("button", { name: /^Thomas Garrison/ }));
		await userEvent.click(await canvas.findByRole("link", { name: "Open shifts" }));
		await expect(await canvas.findByRole("heading", { level: 1, name: "4 open shifts · 1 offered to you" })).toBeInTheDocument();
		await expect(new URL(window.location.href).searchParams.get("page")).toBe("open shifts");
		const row = canvas.getAllByRole("row").find((item) => item.textContent?.includes("Sidney Regional"))!;
		await userEvent.click(within(row).getByRole("button"));
		await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Request this shift" }));
		await expect(await canvas.findByText("Shift requested. Sidney Regional will approve or decline it.")).toBeInTheDocument();
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

		await viewAs("View as Nancy Hollis, Client Administrator");
		await userEvent.click(await canvas.findByRole("button", { name: /^Nancy Hollis/ }));
		await userEvent.click(await screen.findByRole("menuitemradio", { name: /^Marketplace/ }));
		await expect(
			await canvas.findByRole("heading", { level: 1, name: "10 requests at Sidney Regional · 3 waiting · 2 to approve" }),
		).toBeInTheDocument();
		const stepDown = () => canvas.getAllByRole("row").find((item) => item.textContent?.includes("CardiologistStep-down"))!;
		await expect(stepDown()).toHaveTextContent("Awaiting approval");
		await userEvent.click(within(stepDown()).getByRole("button"));
		await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Approve" }));
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await expect(stepDown()).toHaveTextContent("Booked");
		await expect(stepDown()).toHaveTextContent("Thomas Garrison, MD");

		await viewAs("View as Thomas Garrison, MD");
		await expect(await canvas.findByText(/^Sidney Regional approved your shift on .*You’re booked\.$/)).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "View booking" }));
		await expect(within(await screen.findByRole("dialog")).getByText("Booked")).toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

		await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
		await viewAs("View as Ryan Cooper, Operations Lead");
		// They land on Administration; Requests is the Marketplace's.
		await userEvent.click(await canvas.findByRole("button", { name: /^Ryan Cooper/ }));
		await userEvent.click(await screen.findByRole("menuitemradio", { name: /^Marketplace/ }));
		await expect(await canvas.findByRole("heading", { level: 1, name: "34 requests across 5 hospitals · 12 waiting" })).toBeInTheDocument();
	},
};

/**
 * Cancelling a shift a clinician booked (MKT-034), in the whole prototype: the hospital reads what they'll be told and
 * gives a reason; Thomas Garrison is told, reads it, and the hospital's history says he did.
 */
export const CancelBookedShift: Story = {
	...prototype,
	play: async ({ canvas, userEvent }) => {
		const viewAs = async (name: string) => {
			await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
			await userEvent.click(await canvas.findByRole("button", { name: "Prototype" }));
			await userEvent.click(await screen.findByRole("menuitem", { name }));
			await waitFor(() => expect(screen.queryByRole("menu")).not.toBeInTheDocument());
		};
		const openRequests = async () => {
			await userEvent.click(await canvas.findByRole("button", { name: /^Nancy Hollis/ }));
			await userEvent.click(await screen.findByRole("menuitemradio", { name: /^Marketplace/ }));
			await canvas.findByRole("heading", { level: 1, name: /requests at Sidney Regional/ });
		};
		const openShift = async (status: string) => {
			const row = canvas
				.getAllByRole("row")
				.find((item) => item.textContent?.includes("CardiologistICU") && item.textContent.includes(status))!;
			await userEvent.click(within(row).getByRole("button"));
			return within(await screen.findByRole("dialog", { name: "Cardiologist · ICU" }));
		};
		await userEvent.click(await canvas.findByRole("button", { name: /^Nancy Hollis/ }));
		await openRequests();
		let dialog = await openShift("Booked");
		await expect(dialog.getByText(/^Thomas Garrison, MD booked it\. They’re told right away.*Nancy Hollis, \(308\) 555-0150\.$/)).toBeInTheDocument();
		await userEvent.click(dialog.getByRole("button", { name: "Cancel shift" }));
		await userEvent.click(dialog.getByRole("radio", { name: "No longer needed" }));
		await userEvent.click(dialog.getAllByRole("button", { name: "Cancel shift" }).at(-1)!);
		await expect(await dialog.findByText("Thomas Garrison, MD was told")).toBeInTheDocument();
		await expect(dialog.queryByText("Thomas Garrison, MD read the message")).not.toBeInTheDocument();
		await userEvent.keyboard("{Escape}");

		await viewAs("View as Thomas Garrison, MD");
		await userEvent.click(await canvas.findByRole("button", { name: "See why and other shifts" }));
		const message = within(await screen.findByRole("dialog", { name: "Cardiologist · ICU" }));
		await expect(message.getByText("No longer needed")).toBeInTheDocument();
		const link = within(message.getByRole("list")).getAllByRole("link")[0];
		await expect(link).toHaveAttribute("href", expect.stringMatching(/user=thomas-garrison&page=open\+shifts&shift=req-/));
		await userEvent.keyboard("{Escape}");

		await viewAs("View as Nancy Hollis, Client Administrator");
		await openRequests();
		dialog = await openShift("Cancelled");
		await expect(dialog.getByText("Thomas Garrison, MD read the message")).toBeInTheDocument();
	},
};
