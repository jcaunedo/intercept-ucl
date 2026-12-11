import type { Meta, StoryObj } from "@storybook/react-vite";
import { StethoscopeIcon } from "lucide-react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { Button } from "@/components/buttons/button";
import { CareTeamPanel, type CareTeamPanelGroup } from "./care-team-panel";

// Scenario 1's hospital (Sidney Regional) and Intercept's hub, as Figma draws them.
const groups: CareTeamPanelGroup[] = [
	{
		id: "hospital",
		label: "Hospital team · Sidney Regional",
		kind: "hospital",
		members: [
			{ id: "kb", name: "Kayla Brandt", role: "Bedside nurse", initials: "KB", tone: 2, presence: "online" },
			{ id: "tw", name: "Tom Weller", role: "Family physician on call", initials: "TW", tone: 3, presence: "offline" },
			{ id: "bc", name: "Ben Collins", role: "Respiratory therapist on call", initials: "BC", tone: 6, presence: "online" },
		],
		shift: {
			label: "Current shift ending at 7 PM",
			upcoming: [
				{ id: "lh", name: "Lauren Hayes", role: "Bedside nurse", initials: "LH", tone: 9, presence: "offline" },
				{ id: "dr", name: "Daniel Reyes", role: "Family physician on call", initials: "DR", tone: 4, presence: "offline" },
			],
		},
	},
	{
		id: "intercept",
		label: "Intercept team",
		kind: "intercept",
		members: [
			{ id: "jt", name: "James Turner", role: "Intercept APP", initials: "JT", tone: 5, presence: "online" },
			{ id: "mr", name: "Maria Ruiz", role: "Intercept RN", initials: "MR", tone: 7, presence: "away" },
		],
	},
];

const meta = {
	title: "Overlays/Care Team Panel",
	component: CareTeamPanel,
	parameters: {
		layout: "padded",
	},
	tags: ["autodocs"],
	args: {
		groups,
		defaultOpen: true,
		onVideoCall: fn(),
		onMessage: fn(),
		children: <Button variant='outline'>Care team</Button>,
	},
	decorators: [
		(Story) => (
			<div className='flex h-[640px] justify-end'>
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof CareTeamPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Open from its trigger: the hospital's team, a rule, Intercept's team. The hospital's team gets a video consult (the
 * video icon), Intercept's a huddle (the webcam): an internal call between colleagues, not a call to the bedside.
 */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const panel = within(await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Care team" }));
		await expect(panel.getByRole("button", { name: "Video consult with Kayla Brandt" })).toBeInTheDocument();
		await expect(panel.getByRole("button", { name: "Start huddle with James Turner" })).toBeInTheDocument();
	},
};

/**
 * With `action`: a full-width button pinned at the bottom, under a rule, for someone the team doesn't have yet (Intercept
 * Live's Request specialist, on a patient's page). Selecting it closes the panel, then runs `onSelect`.
 */
export const WithAction: Story = {
	args: { action: { label: "Request specialist", icon: StethoscopeIcon, onSelect: fn() } },
	play: async ({ canvasElement, args }) => {
		const body = within(canvasElement.ownerDocument.body);
		const panel = await body.findByRole("dialog", { name: "Care team" });
		await userEvent.click(within(panel).getByRole("button", { name: "Request specialist" }));
		await expect(args.action?.onSelect).toHaveBeenCalledOnce();
		await waitFor(() => expect(body.queryByRole("dialog", { name: "Care team" })).toBeNull());
	},
};

/** Closed: the trigger alone; click it to open. */
export const Closed: Story = {
	args: { defaultOpen: false },
};

/** No handlers: the rows have no buttons; an offline member still shows the Offline badge. */
export const ReadOnly: Story = {
	args: { onVideoCall: undefined, onMessage: undefined },
};

/** One team, no shift line. */
export const SingleGroup: Story = {
	args: { groups: [groups[1]] },
};

/**
 * Outside a patient (`variant="intercept"`; the default app header's team on shift): the Intercept team alone, titled
 * "Team on shift". The same groups as Default: the hospital's team is left out.
 */
export const InterceptOnly: Story = {
	args: { variant: "intercept", children: <Button variant='outline'>Team on shift</Button> },
	play: async ({ canvasElement }) => {
		const body = within(canvasElement.ownerDocument.body);
		const panel = await body.findByRole("dialog", { name: "Team on shift" });
		await expect(panel).toHaveAttribute("data-variant", "intercept");
		await expect(within(panel).getByText("Connect with the Intercept clinicians on shift.")).toBeInTheDocument();
		await expect(within(panel).getByRole("heading", { name: "Intercept team" })).toBeInTheDocument();
		await expect(within(panel).queryByText(/Hospital team/)).toBeNull();
		await expect(within(panel).queryByText("Kayla Brandt")).toBeNull();
	},
};

/**
 * The upcoming shift team opened (intercept.ds `1784:11143`): closed, only the link; opened, when the current shift
 * ends, then who comes on.
 */
export const UpcomingShiftOpen: Story = {
	play: async ({ canvasElement }) => {
		const panel = within(await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Care team" }));
		await expect(panel.queryByText("Current shift ending at 7 PM")).toBeNull();
		await userEvent.click(panel.getByRole("button", { name: "View upcoming shift team" }));
		await expect(panel.getByRole("button", { name: "Hide upcoming shift team" })).toHaveAttribute("aria-expanded", "true");
		await expect(await panel.findByText("Current shift ending at 7 PM")).toBeInTheDocument();
		await expect(panel.getByRole("list", { name: "Upcoming shift team" })).toBeInTheDocument();
	},
};
