import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { SectionCard } from "@/components/cards/section-card";

import { NoData } from "./no-data";

const meta = {
	title: "Feedback/NoData",
	component: NoData,
	parameters: {
		layout: "centered",
	},
	tags: ["autodocs"],
	args: {
		children: "No notes yet.",
	},
} satisfies Meta<typeof NoData>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The words alone. */
export const Default: Story = {
	play: async ({ canvas }) => {
		await expect(canvas.getByText("No notes yet.")).toBeInTheDocument();
	},
};

/** In a section's card, in place of its content. */
export const AllVariants: Story = {
	render: () => (
		<div className='flex w-96 flex-col gap-4'>
			<SectionCard title='Ventilator'>
				<NoData>No ventilator connected.</NoData>
			</SectionCard>
			<SectionCard title='Microbiology'>
				<NoData>Not in the record yet.</NoData>
			</SectionCard>
		</div>
	),
};
