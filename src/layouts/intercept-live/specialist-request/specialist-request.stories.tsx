import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { SpecialistRequest, type SpecialistRequestProps } from "./specialist-request";
import { sampleSpecialistNetwork, sampleSpecialistRequestDrafts } from "./sample-data/sample-specialist-network";
import { useSampleSpecialistResponses } from "./sample-data/use-sample-specialist-responses";

// The request form with the ranked list (PRD Specialty Care Access §4.1, §4.2), in a panel as wide as the patient
// page's, as its Create menu's Request specialist opens it. The specialists answer in seconds (`useSampleSpecialistResponses`).

const linda = { id: "p31", name: "Linda Shaw", hospital: "Sidney Regional", location: "ED · Bay 4" };
const margaret = { id: "p15", name: "Margaret Hayes", hospital: "Chadron Memorial", location: "Med-Surg · Bed 4" };

/** The form's props, plus `noneAvailable` (story only): none of the sample specialists accepts. */
type FrameArgs = SpecialistRequestProps & { noneAvailable?: boolean };

function Frame({ noneAvailable, ...props }: FrameArgs) {
	const responses = useSampleSpecialistResponses({ noneAvailable });
	return (
		<div className='flex h-screen justify-end bg-background-subtle'>
			<aside aria-labelledby='request-title' className='flex h-full w-[416px] flex-col border-l border-border bg-background'>
				<div className='flex h-15 shrink-0 items-center border-b border-border px-6'>
					<h2 id='request-title' className='text-base font-semibold text-foreground'>
						Request specialist
					</h2>
				</div>
				<SpecialistRequest
					{...props}
					progress={responses.progress}
					onSend={(request) => {
						props.onSend?.(request);
						responses.onSend(request);
					}}
				/>
			</aside>
		</div>
	);
}

const meta = {
	title: "Layouts/Intercept Live/Specialist request",
	component: SpecialistRequest,
	parameters: {
		layout: "fullscreen",
		// The layouts' sample data is large: Storybook's generated code snippet serialized it on every load (megabytes, a
		// freeze of a few seconds while the page was in use), so the snippet is the story's source instead.
		docs: { source: { type: "code" } },
	},
	render: (args) => <Frame {...args} />,
	args: {
		patient: linda,
		network: sampleSpecialistNetwork,
		draft: sampleSpecialistRequestDrafts.p31,
		onSend: fn(),
		onCancelRequest: fn(),
		onDone: fn(),
		onStartTransfer: fn(),
	},
} satisfies Meta<FrameArgs>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Linda Shaw's stroke code (Scenario 5), drafted by Intercept: Neurology, Emergent. The request reaches the three
 * neurologists available now, Allison Nolan recommended first; Megan Barrett is outside Sidney's agreements and still
 * gets it. Two more are listed as not available now, and three aren't eligible, each with why.
 */
export const Emergent: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("button", { name: "Send to 3 neurologists" })).toBeEnabled();
		await expect(canvas.getByText("Gets the request now · 3")).toBeVisible();
		await expect(canvas.getByText("Not available now · 2")).toBeVisible();
		await expect(canvas.getByText("Outside Sidney Regional's agreements")).toBeVisible();
		const cards = canvas.getAllByText(/, (MD|DO)$/).map((name) => name.textContent);
		await expect(cards.slice(0, 3)).toEqual(["Allison Nolan, MD", "Brian Sutton, MD", "Megan Barrett, DO"]);
		await userEvent.click(canvas.getByRole("button", { name: "3 neurologists not eligible" }));
		// Once the fold has opened.
		await waitFor(() => expect(canvas.getByText("Not licensed in Nebraska · No privileges at Sidney Regional")).toBeVisible());
		await expect(canvas.getByText("Not board-certified in neurology")).toBeVisible();
	},
};

/**
 * Allison Nolan prioritized: she gets the request 30 s before the others. She accepts in 3 s, so the others' requests
 * are withdrawn before they go out; the panel says who accepted and how long it took.
 */
export const PrioritizeAndSend: Story = {
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Prioritize Allison Nolan, MD" }));
		await expect(canvas.getByText(/gets it first; the other 2 get it 30 s later/)).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Send to 3 neurologists" }));
		await expect(args.onSend).toHaveBeenCalledWith(
			expect.objectContaining({ urgency: "emergent", prioritized: "nolan", recipients: ["nolan", "sutton", "barrett"] }),
		);
		await expect(canvas.getByRole("heading", { name: "Sent to 3 neurologists" })).toBeVisible();
		await expect(canvas.getByText("Offered first")).toBeVisible();
		await waitFor(() => expect(canvas.getByRole("heading", { name: "Allison Nolan, MD accepted" })).toBeVisible(), { timeout: 5000 });
		await expect(canvas.getAllByText(/Withdrawn: Allison Nolan, MD accepted first/)).toHaveLength(1);
		await expect(canvas.getByText("Declined · In another consult")).toBeVisible();
	},
};

/**
 * Routine reorders the list: continuity, then the hospital's preference, then availability. Steven Holt, Sidney's
 * preferred neurologist, is recommended though he's in a consult; the clinician can pick anyone eligible.
 */
export const RoutineReorders: Story = {
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("radio", { name: /Routine/ }));
		await expect(canvas.getByRole("button", { name: "Send to Steven Holt, MD" })).toBeVisible();
		await expect(canvas.getByText("Preferred by Sidney Regional")).toBeVisible();
		await userEvent.click(canvas.getByRole("radio", { name: /Allison Nolan, MD/ }));
		await userEvent.click(canvas.getByRole("button", { name: "Send to Allison Nolan, MD" }));
		await expect(args.onSend).toHaveBeenCalledWith(expect.objectContaining({ urgency: "routine", recipients: ["nolan"] }));
		await expect(canvas.getByRole("heading", { name: "Offered to Allison Nolan, MD" })).toBeVisible();
		await expect(canvas.getByText(/Moves to the next neurologist at 30:00/)).toBeVisible();
	},
};

/** No draft (Margaret Hayes at Chadron): only the specialties with someone eligible there, and nothing Urgent sends without a question. */
export const NewRequest: Story = {
	args: { patient: margaret, draft: undefined },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("button", { name: "Send request" })).toBeDisabled();
		await expect(canvas.getByText("Choose a specialty first.")).toBeVisible();
		await userEvent.click(canvas.getByRole("combobox", { name: "Specialty" }));
		const options = (await screen.findAllByRole("option")).map((option) => option.textContent);
		await expect(options).toEqual(["Neurology · 2 eligible", "Cardiology · 2 eligible", "Psychiatry · 1 eligible"]);
		await userEvent.click(screen.getByRole("option", { name: /Cardiology/ }));
		await expect(canvas.getByText("Write the question first.")).toBeVisible();
		await userEvent.type(canvas.getByRole("textbox", { name: "Question for the specialist" }), "New atrial fibrillation with RVR: rate or rhythm control?");
		await expect(canvas.getByRole("button", { name: "Send to Thomas Garrison, MD" })).toBeEnabled();
	},
};

/**
 * The question is optional for Emergent (SCA-013): the label says so, the request sends without one, and the sent
 * request reads "No question: see the consult packet".
 */
export const EmergentWithoutQuestion: Story = {
	args: { patient: margaret, draft: undefined },
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("combobox", { name: "Specialty" }));
		await userEvent.click(await screen.findByRole("option", { name: /Neurology/ }));
		await expect(canvas.getByText("Write the question first.")).toBeVisible();
		await userEvent.click(canvas.getByRole("radio", { name: /Emergent/ }));
		await expect(canvas.getByText("Optional for Emergent")).toBeVisible();
		await expect(canvas.queryByText("Write the question first.")).toBeNull();
		await userEvent.click(canvas.getByRole("button", { name: /^Send to / }));
		await expect(args.onSend).toHaveBeenCalledWith(expect.objectContaining({ urgency: "emergent", question: "" }));
		await expect(canvas.getByText("No question: see the consult packet")).toBeVisible();
	},
};

/** Nobody accepts: the escalation's steps, then what's left to do (SCA-026). */
export const NoSpecialistAvailable: Story = {
	args: { noneAvailable: true },
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Send to 3 neurologists" }));
		await waitFor(
			() => expect(canvas.getByRole("heading", { name: "No neurologist is available for Sidney Regional right now" })).toBeVisible(),
			{ timeout: 6000 },
		);
		await expect(canvas.getByText("Paged the network's on-call lead")).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Start a transfer" }));
		await expect(args.onStartTransfer).toHaveBeenCalled();
	},
};

/** Cancelled before anyone accepts, with a reason; the specialist is told. */
export const CancelRequest: Story = {
	args: { draft: { ...sampleSpecialistRequestDrafts.p31, urgency: "urgent" } },
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: /^Send to / }));
		await userEvent.click(canvas.getByRole("button", { name: "Cancel request" }));
		await userEvent.click(canvas.getAllByRole("button", { name: "Cancel request" }).at(-1)!);
		await expect(args.onCancelRequest).toHaveBeenCalledWith("No longer needed");
		await expect(canvas.getByRole("heading", { name: "Request cancelled" })).toBeVisible();
	},
};
