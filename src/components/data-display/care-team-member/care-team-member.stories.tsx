import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

import samplePhoto2 from "../avatar/images/sample-photo-2.png";
import { CareTeamMember } from "./care-team-member";

const meta = {
	title: "Data Display/Care Team Member",
	component: CareTeamMember,
	parameters: {
		layout: "padded",
	},
	tags: ["autodocs"],
	args: {
		name: "Kayla Brandt",
		role: "Bedside nurse",
		initials: "KB",
		tone: 2,
		presence: "online",
		onVideoCall: fn(),
		onMessage: fn(),
	},
	decorators: [
		(Story) => (
			<div className='w-[379px] p-2'>
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof CareTeamMember>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Online, on the hospital's team: the green dot, "· Online" after the role, Video consult (lucide `video`) and Message,
 * each with a tooltip. Hover the row to see its fill.
 */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("button", { name: "Video consult with Kayla Brandt" })).toBeInTheDocument();
		await expect(canvasElement.querySelector("[data-call='video-consult'] .lucide-video")).not.toBeNull();
		// Each button says what it does in a tooltip.
		await userEvent.hover(canvas.getByRole("button", { name: "Video consult with Kayla Brandt" }));
		await expect(await within(document.body).findByRole("tooltip", { name: "Video consult" })).toBeInTheDocument();
		await userEvent.hover(canvas.getByRole("button", { name: "Message Kayla Brandt" }));
		await expect(await within(document.body).findByRole("tooltip", { name: "Message" })).toBeInTheDocument();
	},
};

/** Away: no dot, the role alone, an "Away" badge in place of the video button; message stays. Figma draws no Away variant. */
export const Away: Story = {
	args: { name: "Maria Ruiz", role: "Intercept RN", initials: "MR", tone: 7, presence: "away" },
};

/** Offline: the pale dot and an Offline badge in place of the video button; message stays. */
export const Offline: Story = {
	args: { name: "Tom Weller", role: "Family physician on call", initials: "TW", tone: 3, presence: "offline" },
};

/**
 * `call='huddle'`: Intercept's colleagues, an internal call (lucide `webcam`, "Start huddle with"), where the hospital's
 * team gets a video consult.
 */
export const Huddle: Story = {
	args: { name: "James Turner", role: "Intercept APP", initials: "JT", tone: 6, call: "huddle" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("button", { name: "Start huddle with James Turner" })).toBeInTheDocument();
		await expect(canvasElement.querySelector("[data-call='huddle'] .lucide-webcam")).not.toBeNull();
	},
};

/** A photo in place of the initials. */
export const WithPhoto: Story = {
	args: { name: "Maria Ruiz", role: "Intercept RN", initials: "MR", photo: samplePhoto2, tone: 3 },
};

/** No handlers: no buttons, the row is read only. */
export const ReadOnly: Story = {
	args: { onVideoCall: undefined, onMessage: undefined },
};

/** A long role truncates; the buttons keep their place. */
export const LongRole: Story = {
	args: { role: "Respiratory therapist on call, cardiothoracic step-down unit" },
};

/** Every presence, as the care team panel stacks them (8px apart). */
export const AllVariants: Story = {
	render: (args) => (
		<div className='flex flex-col gap-2'>
			<CareTeamMember {...args} />
			<CareTeamMember {...args} name='Tom Weller' role='Family physician on call' initials='TW' tone={3} presence='offline' />
			<CareTeamMember {...args} name='Ben Collins' role='Respiratory therapist on call' initials='BC' tone={6} />
			<CareTeamMember {...args} name='Maria Ruiz' role='Intercept RN' initials='MR' tone={7} presence='away' />
		</div>
	),
};
