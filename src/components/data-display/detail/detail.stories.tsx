import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

import { Detail } from "./detail";

const meta = {
	title: "Data Display/Detail",
	component: Detail,
	parameters: {
		layout: "centered",
	},
	tags: ["autodocs"],
	args: {
		label: "Attending",
		children: "Mark Sullivan, MD",
	},
	decorators: [
		(Story) => (
			<dl className='w-60'>
				<Story />
			</dl>
		),
	],
} satisfies Meta<typeof Detail>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One label over its value, read as a term and its description. */
export const Default: Story = {
	play: async ({ canvas }) => {
		await expect(canvas.getByRole("term")).toHaveTextContent("Attending");
		await expect(canvas.getByRole("definition")).toHaveTextContent("Mark Sullivan, MD");
	},
};

/** Several in a grid: an encounter's particulars. */
export const AllVariants: Story = {
	decorators: [(Story) => <Story />],
	render: () => (
		<dl className='grid w-[28rem] grid-cols-2 gap-x-6 gap-y-3'>
			<Detail label='Admitted'>Dec 3, 2026, 11:42 PM</Detail>
			<Detail label='Attending'>Mark Sullivan, MD</Detail>
			<Detail label='Unit'>ICU · Room 4 - Bed A</Detail>
			<Detail label='Encounter'>Inpatient · 6325DF2</Detail>
		</dl>
	),
};
