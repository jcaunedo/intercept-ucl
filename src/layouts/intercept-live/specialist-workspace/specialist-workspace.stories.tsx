import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { sampleClinicianNetwork } from "../marketplace/clinician-network/sample-data/sample-clinician-network";
import { resetMarketplaceRequests } from "../marketplace/marketplace-requests";
import type { CoverageRequest } from "../marketplace/requests/requests-parts";
import { sampleRequests } from "../marketplace/requests/sample-data/sample-requests";
import { sampleHospitals } from "../sample-data/sample-workspace";
import { sampleSpecialistNetwork, sampleSpecialistRequestDrafts } from "../specialist-request/sample-data/sample-specialist-network";
import { sampleDraftRecommendation } from "../specialist-request/sample-data/sample-specialist-recommendations";
import {
	answerSpecialistOffer,
	resetSpecialistRequests,
	sendSpecialistRequest,
} from "../specialist-request/specialist-request-store";
import { SpecialistWorkspace } from "./specialist-workspace";

// Views fade in (Motion), so a check right after one opens waits until it's visible instead of reading it mid-fade.
const visible = (element: HTMLElement) => waitFor(() => expect(element).toBeVisible(), { timeout: 3000 });

// The specialist's side of a consult (PRD Specialty Care Access §4.3, §4.5): the independent clinician's Marketplace
// workspace, on Consults. In the prototype it opens from Prototype › View as specialist, over the clinician's app, with
// the consults the clinician sent; here each story sends its own first. Story-only seeding: the requests are Scenario
// 5's (Linda Shaw's stroke code) and Scenario 1's patient (Margaret Hayes's heart failure).

const specialist = (id: string) => sampleSpecialistNetwork.specialists.find((entry) => entry.id === id)!;

const linda = { id: "p31", name: "Linda Shaw", hospital: "Sidney Regional", location: "ED · Bay 4", age: 66, sex: "F", mrn: "01262093" };
const margaret = { id: "p15", name: "Margaret Hayes", hospital: "Chadron Memorial", location: "Med-Surg · Bed 4", age: 81, sex: "F" };

/** Linda Shaw's Emergent neurology request, sent to the three neurologists available now. */
function sendLindaNeurology() {
	const draft = sampleSpecialistRequestDrafts.p31;
	return sendSpecialistRequest(
		"p31",
		{
			specialty: "Neurology",
			urgency: "emergent",
			question: draft.question ?? "",
			packet: draft.packet ?? [],
			recipients: ["nolan", "sutton", "barrett"],
			sentAt: Date.now() - 40_000,
		},
		{ patient: linda, requester: "Joanna Smith", draftRecommendation: sampleDraftRecommendation },
	);
}

/** Margaret Hayes's Urgent cardiology request, accepted by Thomas Garrison, MD. */
function sendMargaretCardiology() {
	const id = sendSpecialistRequest(
		"p15",
		{
			specialty: "Cardiology",
			urgency: "urgent",
			question: "Diuretic plan overnight? Oxygen up from 2 to 4 L, creatinine 1.9 from 1.6.",
			packet: [
				{ id: "vitals", label: "Latest vitals and their trend", detail: "SpO₂ 92% on 4 L, RR 20, HR 106" },
				{ id: "labs", label: "Labs", detail: "BNP 2,400 from 1,850 · creatinine 1.9 from 1.6 · potassium 4.6" },
				{ id: "medications", label: "Medications and allergies", detail: "Furosemide 80 mg IV every 12 h · spironolactone held · allergic to codeine" },
			],
			recipients: ["garrison"],
			sentAt: Date.now() - 6 * 60_000,
		},
		{ patient: margaret, requester: "Joanna Smith", draftRecommendation: sampleDraftRecommendation },
	);
	answerSpecialistOffer("p15", id, "garrison", { accept: true });
	return id;
}

const meta = {
	title: "Layouts/Intercept Live/Specialist workspace",
	component: SpecialistWorkspace,
	parameters: {
		layout: "fullscreen",
		// The layouts' sample data is large: Storybook's generated code snippet serialized it on every load (megabytes, a
		// freeze of a few seconds while the page was in use), so the snippet is the story's source instead.
		docs: { source: { type: "code" } },
	},
	args: {
		specialist: specialist("nolan"),
		network: sampleSpecialistNetwork,
		clock: "Fri Dec 11 · 3:13 AM",
	},
} satisfies Meta<typeof SpecialistWorkspace>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No offers yet: Consults is empty. */
export const Empty: Story = {
	beforeEach: () => resetSpecialistRequests(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await visible(await canvas.findByRole("heading", { level: 1, name: "Consults" }));
		await visible(canvas.getByText("No consult offers"));
	},
};

/**
 * An Emergent offer (SCA-031): only what the specialist needs to decide, the patient's age and sex but not her name, and
 * Accept or Decline. Accepted, the consult opens on the patient and the consult packet (SCA-030).
 */
export const EmergentOffer: Story = {
	beforeEach: () => {
		resetSpecialistRequests();
		sendLindaNeurology();
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const offer = await canvas.findByRole("region", { name: "Neurology consult" });
		await visible(within(offer).getByText("Female, 66"));
		await expect(canvas.queryByText("Linda Shaw")).toBeNull();
		await visible(within(offer).getByText(/also offered to 2 other specialists/));

		await userEvent.click(within(offer).getByRole("button", { name: "Accept" }));
		await visible(await canvas.findByRole("heading", { level: 2, name: "Linda Shaw" }));
		await visible(canvas.getByRole("region", { name: "Consult packet" }));
		await visible(canvas.getByText("02:30 · NIHSS 9"));
	},
};

/** Declining asks why (SCA-031); the offer moves to Past. */
export const DeclineOffer: Story = {
	beforeEach: () => {
		resetSpecialistRequests();
		sendLindaNeurology();
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const offer = await canvas.findByRole("region", { name: "Neurology consult" });
		await userEvent.click(within(offer).getByRole("button", { name: "Decline" }));
		await userEvent.click(await within(offer).findByRole("radio", { name: "Outside my scope" }));
		await userEvent.click(within(offer).getByRole("button", { name: "Decline offer" }));
		await expect((await canvas.findAllByText("You declined: Outside my scope", { exact: false })).length).toBeGreaterThan(0);
	},
};

/**
 * Writing the recommendation (SCA-050, SCA-051): Write recommendation 1 opens the AI Notetaker's draft to edit (SCA-043);
 * Deliver recommendation sends it, signed, and the consult is Delivered, with Offer to reassess.
 */
export const WriteRecommendation: Story = {
	args: { specialist: specialist("garrison") },
	beforeEach: () => {
		resetSpecialistRequests();
		sendMargaretCardiology();
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await visible(await canvas.findByRole("heading", { level: 2, name: "Margaret Hayes" }));
		await userEvent.click(canvas.getByRole("button", { name: "Write recommendation 1" }));
		const form = await canvas.findByRole("form", { name: "Recommendation 1" });
		await visible(within(form).getByText(/Drafted by AI Notetaker/));
		await expect((within(form).getByRole("textbox", { name: "Impression" }) as HTMLTextAreaElement).value).toContain("EF 25%");
		await userEvent.click(within(form).getByRole("button", { name: "Deliver recommendation" }));

		await waitFor(() => expect(canvas.queryByRole("form", { name: "Recommendation 1" })).toBeNull());
		await visible(canvas.getByRole("heading", { name: /^Recommendation 1/ }));
		await expect(canvas.getAllByText("Delivered").length).toBeGreaterThan(0);
		await userEvent.click(canvas.getByRole("button", { name: "Offer to reassess" }));
		const offered = await canvas.findByText("Thomas Garrison, MD offered to reassess");
		await visible(offered);
	},
};

/* -------------------------------------------------------------------------- */
/* Shifts (PRD Marketplace §5): Thomas Garrison takes them as well as consults */
/* -------------------------------------------------------------------------- */

const shifts = (page: string, requests = sampleRequests) =>
	({
		args: {
			specialist: specialist("garrison"),
			marketplace: { hospitals: sampleHospitals, requests, clinicians: sampleClinicianNetwork },
			clock: "Tue Dec 29 · 9:12 AM",
			location: { page },
		},
		beforeEach: () => {
			resetSpecialistRequests();
			resetMarketplaceRequests();
		},
	}) satisfies Partial<Story>;

const closed = () => waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
const rowOf = (canvas: ReturnType<typeof within>, text: string) =>
	canvas.getAllByRole("row").find((row: HTMLElement) => row.textContent?.includes(text))!;

/**
 * Open shifts (MKT-021): only what he can take, soonest first. One at the time of a shift he booked says so and can't be
 * booked. Book this shift books it at once, and it moves to My bookings.
 */
export const OpenShifts: Story = {
	...shifts("Open shifts"),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await visible(await canvas.findByRole("heading", { level: 1, name: "4 open shifts · 1 offered to you" }));
		// Nothing outside his discipline.
		await expect(canvas.queryByText("Intensivist")).not.toBeInTheDocument();

		await userEvent.click(within(rowOf(canvas, "Bridgeport Valley")).getByRole("button"));
		const taken = within(await screen.findByRole("dialog", { name: "Cardiologist · ED" }));
		await expect(taken.getByText("At the same time as your shift at Alliance Community. You can’t book both.")).toBeInTheDocument();
		await expect(taken.queryByRole("button", { name: "Book this shift" })).not.toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await closed();

		await userEvent.click(within(rowOf(canvas, "Regional West")).getByRole("button"));
		const shift = within(await screen.findByRole("dialog", { name: "Cardiologist · ICU" }));
		await userEvent.click(shift.getByRole("button", { name: "Book this shift" }));
		await closed();
		await expect(canvas.getByRole("heading", { level: 1, name: "3 open shifts · 1 offered to you" })).toBeInTheDocument();
		await userEvent.click(await canvas.findByRole("button", { name: "View in My bookings" }));
		await visible(await canvas.findByRole("heading", { level: 1, name: "3 upcoming bookings · 2 past" }));
	},
};

/**
 * A hospital that approves each booking (MKT-035): Request this shift, which waits for its answer in My bookings and holds
 * that time. Withdraw request takes it back until the hospital answers.
 */
export const RequestShift: Story = {
	...shifts("Open shifts"),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Needs approval")).toBeInTheDocument();
		await userEvent.click(within(rowOf(canvas, "Sidney Regional")).getByRole("button"));
		const shift = within(await screen.findByRole("dialog", { name: "Cardiologist · Step-down" }));
		await expect(shift.getByText("Telemetry and Step-down rounds. Echo on site until 5:00 PM.")).toBeInTheDocument();
		await expect(shift.getByText(/^Sidney Regional approves each booking\./)).toBeInTheDocument();
		await userEvent.click(shift.getByRole("button", { name: "Request this shift" }));
		await closed();
		await expect(canvas.getByText("Shift requested. Sidney Regional will approve or decline it.")).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "View in My bookings" }));
		await visible(await canvas.findByRole("heading", { level: 1, name: "2 upcoming bookings · 1 waiting for approval · 2 past" }));
		await expect(canvas.getByRole("rowheader", { name: "Waiting for approval" })).toBeInTheDocument();

		const row = canvas.getAllByRole("row").find((item) => item.textContent?.includes("Awaiting approval"))!;
		await userEvent.click(within(row).getByRole("button"));
		const waiting = within(await screen.findByRole("dialog", { name: "Cardiologist · Step-down" }));
		await userEvent.click(waiting.getByRole("button", { name: "Withdraw request" }));
		await closed();
		await expect(canvas.getByText("Request withdrawn. The shift at Sidney Regional is open again.")).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "Open shifts" }));
		await visible(await canvas.findByRole("heading", { level: 1, name: "4 open shifts · 1 offered to you" }));
	},
};

/** Every column of Open shifts and My bookings sorts from its heading; on My bookings, inside each group. */
export const SortingShifts: Story = {
	...shifts("Open shifts"),
	play: async ({ canvas, userEvent }) => {
		const table = within(await canvas.findByRole("table", { name: "Open shifts" }));
		const row = (index: number) => table.getAllByRole("row").slice(1).at(index)!;
		// Every one is Open: the one offered to them first.
		await userEvent.click(table.getByRole("button", { name: "Status" }));
		await expect(row(0)).toHaveTextContent("Offered to you");
		await userEvent.click(table.getByRole("button", { name: "Status" }));
		await expect(row(-1)).toHaveTextContent("Offered to you");
		for (const name of ["Discipline", "Hospital", "When"]) {
			await userEvent.click(table.getByRole("button", { name }));
			await expect(table.getByRole("columnheader", { name })).toHaveAttribute("aria-sort", "ascending");
		}
	},
};

/** My bookings (MKT-022): Cancel booking, with why, up to 24 hours before it starts; the shift is open again. */
export const CancelBooking: Story = {
	...shifts("My bookings"),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await visible(await canvas.findByRole("heading", { level: 1, name: "2 upcoming bookings · 2 past" }));
		await userEvent.click(within(rowOf(canvas, "Alliance Community")).getByRole("button"));
		const dialog = within(await screen.findByRole("dialog", { name: "Cardiologist · ICU" }));
		await userEvent.click(dialog.getByRole("button", { name: "Cancel booking" }));
		const submit = () => dialog.getAllByRole("button", { name: "Cancel booking" }).at(-1)!;
		await userEvent.click(submit());
		await expect(await dialog.findByText("Choose a reason.")).toBeInTheDocument();
		await userEvent.click(dialog.getByRole("radio", { name: "Schedule conflict" }));
		await userEvent.click(submit());
		await closed();
		await expect(canvas.getByRole("heading", { level: 1, name: "1 upcoming booking · 2 past" })).toBeInTheDocument();
		await expect(canvas.getByText("Booking cancelled. The shift at Alliance Community is open again.")).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "Open shifts" }));
		await visible(await canvas.findByRole("heading", { level: 1, name: "5 open shifts · 1 offered to you" }));
	},
};

const inTenHours = (request: CoverageRequest): CoverageRequest => ({
	...request,
	start: new Date(Date.now() + 10 * 3_600_000).toISOString(),
	end: new Date(Date.now() + 22 * 3_600_000).toISOString(),
});

/** A shift that starts in less than 24 hours: no Cancel booking, and who to contact instead. */
export const TooLateToCancel: Story = {
	...shifts(
		"My bookings",
		sampleRequests
			.filter((request) => request.kind === "coverage" && request.id === "req-c24")
			.map((request) => inTenHours(request as CoverageRequest)),
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await visible(await canvas.findByRole("heading", { level: 1, name: "1 upcoming booking · 0 past" }));
		await userEvent.click(within(rowOf(canvas, "Sidney Regional")).getByRole("button"));
		const dialog = within(await screen.findByRole("dialog"));
		await expect(dialog.getByText(/^This shift starts in less than 24 hours.*contact Sidney Regional now\.$/)).toBeInTheDocument();
		await expect(dialog.getByRole("link", { name: "Call Nancy Hollis, (308) 555-0150" })).toBeInTheDocument();
		await expect(dialog.queryByRole("button", { name: "Cancel booking" })).not.toBeInTheDocument();
	},
};

const cancelledByHospital = (request: CoverageRequest): CoverageRequest => ({
	...request,
	status: "cancelled",
	assignee: undefined,
	cancellation: {
		clinician: request.assignee!,
		at: new Date(Date.now() - 12 * 60_000).toISOString(),
		reason: "Covered by the hospital's own staff",
	},
});

const withCancelledShift = sampleRequests.map((request) =>
	request.kind === "coverage" && request.id === "req-c24" ? cancelledByHospital(request) : request,
);

/**
 * The hospital cancelled a shift he booked (MKT-034): a line on whatever page he's on, and My bookings' dot, until he
 * opens it. The message says why, offers the open shifts closest in time, each a link, and who to contact.
 */
export const ShiftCancelledByHospital: Story = {
	...shifts("Open shifts", withCancelledShift),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText(/^Sidney Regional cancelled your shift on /)).toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: "My bookings, Unread" })).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "See why and other shifts" }));

		const message = within(await screen.findByRole("dialog", { name: "Cardiologist · ICU" }));
		await expect(message.getByText("Covered by the hospital's own staff")).toBeInTheDocument();
		await expect(message.getByRole("link", { name: "Call Nancy Hollis, (308) 555-0150" })).toHaveAttribute("href", "tel:3085550150");
		await expect(message.getByRole("link", { name: /^Email Nancy Hollis/ })).toHaveAttribute("href", expect.stringMatching(/^mailto:/));
		// Three he can take; not Bridgeport's, at the time of his Alliance shift.
		const others = within(message.getByRole("list")).getAllByRole("link");
		await expect(others).toHaveLength(3);
		await expect(message.queryByText("Bridgeport Valley")).not.toBeInTheDocument();
		await expect(message.queryByRole("button", { name: "Cancel booking" })).not.toBeInTheDocument();
		// Read: the line and the dot go.
		await waitFor(() => expect(canvas.queryByText(/^Sidney Regional cancelled your shift on /)).not.toBeInTheDocument());

		// A link opens that shift in Open shifts, ready to request.
		await userEvent.click(others[0]);
		const other = within(await screen.findByRole("dialog", { name: "Cardiologist · Step-down" }));
		await userEvent.click(other.getByRole("button", { name: "Request this shift" }));
		await closed();
		await userEvent.click(canvas.getByRole("button", { name: "My bookings" }));
		await visible(
			await canvas.findByRole("heading", { level: 1, name: "1 upcoming booking · 1 waiting for approval · 1 cancelled · 2 past" }),
		);
		await expect(canvas.getByRole("rowheader", { name: "Cancelled by the hospital" })).toBeInTheDocument();
	},
};

/** The same with nothing else he can take: it says so, and Open shifts and the contact stay. */
export const ShiftCancelledNoOthers: Story = {
	...shifts(
		"My bookings",
		withCancelledShift.filter((request) => request.id === "req-c24"),
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await visible(await canvas.findByRole("heading", { level: 1, name: "0 upcoming bookings · 1 cancelled · 0 past" }));
		await userEvent.click(within(rowOf(canvas, "Sidney Regional")).getByRole("button"));
		const message = within(await screen.findByRole("dialog"));
		await expect(message.getByText(/^None right now/)).toBeInTheDocument();
		await expect(message.getByRole("link", { name: "See all open shifts" })).toBeInTheDocument();
		await expect(message.getByRole("link", { name: /^Call Nancy Hollis/ })).toBeInTheDocument();
	},
};

/** Sidney's answer to his request for its Step-down shift, 12 minutes ago (MKT-035). */
const answered = (outcome: "approved" | "declined") =>
	sampleRequests.map((request) => {
		if (request.kind !== "coverage" || request.id !== "req-c27") return request;
		const garrison = sampleRequests.find((item) => item.id === "req-c24")!.assignee!;
		return {
			...request,
			status: outcome === "approved" ? "booked" : "open",
			assignee: outcome === "approved" ? garrison : undefined,
			bookingAnswers: [
				{
					outcome,
					clinician: garrison,
					at: new Date(Date.now() - 12 * 60_000).toISOString(),
					by: "Nancy Hollis",
					reason: outcome === "declined" ? "Needs different experience" : undefined,
				},
			],
		} satisfies CoverageRequest;
	});

/** The hospital approved his request (MKT-035): said on every page until he opens the booking, his from then on. */
export const ShiftApproved: Story = {
	...shifts("Open shifts", answered("approved")),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText(/^Sidney Regional approved your shift on .*You’re booked\.$/)).toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: "My bookings, Unread" })).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "View booking" }));
		const booking = within(await screen.findByRole("dialog", { name: "Cardiologist · Step-down" }));
		await expect(booking.getByRole("button", { name: "Cancel booking" })).toBeInTheDocument();
		await waitFor(() => expect(canvas.queryByText(/^Sidney Regional approved your shift on /)).not.toBeInTheDocument());
	},
};

/**
 * The hospital didn't approve him (MKT-035): why, the open shifts closest in time and who to contact, as when it cancels
 * one. The shift is open to others, never to him again.
 */
export const ShiftNotApproved: Story = {
	...shifts("Open shifts", answered("declined")),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText(/^Sidney Regional didn’t approve your shift on /)).toBeInTheDocument();
		await expect(canvas.getByRole("heading", { level: 1, name: "3 open shifts · 1 offered to you" })).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "See why and other shifts" }));
		const message = within(await screen.findByRole("dialog", { name: "Cardiologist · Step-down" }));
		await expect(message.getByText("Not approved")).toBeInTheDocument();
		await expect(message.getByText("Needs different experience")).toBeInTheDocument();
		await expect(message.getByRole("link", { name: /^Call Nancy Hollis/ })).toBeInTheDocument();
		await expect(message.queryByRole("button", { name: "Request this shift" })).not.toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await closed();
		await visible(await canvas.findByRole("heading", { level: 1, name: "2 upcoming bookings · 1 not approved · 2 past" }));
	},
};

/** A link to a shift someone else has taken since: Open shifts says so and shows what's left. */
export const LinkToTakenShift: Story = {
	...shifts("Open shifts"),
	args: { ...shifts("Open shifts").args, location: { page: "Open shifts", state: { shift: "req-c25" } } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText(/^That shift is no longer open\./)).toBeInTheDocument();
		await expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
	},
};

/** Schedule (MKT-023): his shifts on the calendar, over the hours he takes consults, which he sets a day at a time. */
export const Schedule: Story = {
	...shifts("Schedule"),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await visible(await canvas.findByRole("heading", { level: 1, name: "Schedule" }));
		await userEvent.click(canvas.getByRole("tab", { name: "Week" }));
		await waitFor(() => expect(canvas.getAllByText("Consult hours").length).toBeGreaterThan(5));
		const saturday = canvas.getByRole("switch", { name: "Saturday" });
		await expect(saturday).not.toBeChecked();
		await userEvent.click(saturday);
		await expect(canvas.getByLabelText("Saturday, from")).toHaveValue("08:00");
		await waitFor(() => expect(canvas.getAllByText("Consult hours")).toHaveLength(7));
	},
};

/** Credentials (MKT-024): what lets him work, read only, the ones expiring first in each group. */
export const Credentials: Story = {
	...shifts("Credentials"),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await visible(await canvas.findByRole("heading", { level: 1, name: "7 credentials · 1 expiring" }));
		await expect(rowOf(canvas, "Regional West")).toHaveTextContent("Expires in 26 days");
	},
};

/** Earnings: not shown in this phase (SC-09). */
export const Earnings: Story = {
	...shifts("Earnings"),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await visible(await canvas.findByRole("heading", { level: 1, name: "Earnings" }));
		await expect(canvas.queryByText(/\$/)).not.toBeInTheDocument();
	},
};
