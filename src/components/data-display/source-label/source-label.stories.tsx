import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { SourceLabel } from "./source-label";

const meta = {
	title: "Data Display/SourceLabel",
	component: SourceLabel,
	parameters: {
		layout: "centered",
	},
	tags: ["autodocs"],
	args: {
		children: "Epic · 5 min ago",
	},
	decorators: [
		(Story) => (
			<p className='w-80 text-xs text-muted-foreground'>
				<Story />
			</p>
		),
	],
} satisfies Meta<typeof SourceLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One source and how old the data is, inside a muted 12px line. */
export const Default: Story = {
	play: async ({ canvas }) => {
		await expect(canvas.getByText("Epic · 5 min ago")).toBeInTheDocument();
	},
};

/** Words that wrap: the icon stays on the first line. */
export const Wrapped: Story = {
	args: { children: "Sources: Monitor · Ventilator · Lab · Epic medication administration record · 2 min ago" },
	decorators: [
		(Story) => (
			<div className='w-48'>
				<Story />
			</div>
		),
	],
};

/** Every case together, at the sizes the app uses it. */
export const AllVariants: Story = {
	render: () => (
		<div className='flex flex-col gap-3'>
			<p className='text-xs text-muted-foreground'>
				<SourceLabel>Epic · 5 min ago</SourceLabel>
			</p>
			<p className='text-sm text-muted-foreground'>
				<SourceLabel>From 12 sources</SourceLabel>
			</p>
			<p className='w-48 text-xs text-muted-foreground'>
				<SourceLabel>Sources: Monitor · Ventilator · Lab · Epic medication administration record</SourceLabel>
			</p>
		</div>
	),
};
