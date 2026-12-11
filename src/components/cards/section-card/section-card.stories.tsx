import type { Meta, StoryObj } from "@storybook/react-vite";
import { PlusIcon } from "lucide-react";
import { expect, fn } from "storybook/test";

import { Button } from "@/components/buttons/button";
import { Detail } from "@/components/data-display/detail";
import { SourceLabel } from "@/components/data-display/source-label";
import { NoData } from "@/components/feedback/no-data";

import { SectionCard } from "./section-card";

const meta = {
	title: "Cards/SectionCard",
	component: SectionCard,
	parameters: {
		layout: "centered",
	},
	tags: ["autodocs"],
	args: {
		title: "Encounter",
		meta: <SourceLabel>Epic · 12 min ago</SourceLabel>,
		children: (
			<dl className='grid grid-cols-2 gap-x-6 gap-y-3'>
				<Detail label='Admitted'>Dec 3, 2026, 11:42 PM</Detail>
				<Detail label='Attending'>Mark Sullivan, MD</Detail>
			</dl>
		),
	},
	decorators: [
		(Story) => (
			<div className='w-[28rem]'>
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof SectionCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A heading, where the data comes from, then the content. The section is named by its heading. */
export const Default: Story = {
	play: async ({ canvas }) => {
		await expect(canvas.getByRole("region", { name: "Encounter" })).toBeInTheDocument();
		await expect(canvas.getByText("Epic · 12 min ago")).toBeInTheDocument();
	},
};

/** With an action at the right of the heading row. */
export const WithAction: Story = {
	args: {
		title: "Notes",
		meta: undefined,
		action: (
			<Button variant='outline' size='sm' onClick={fn()}>
				<PlusIcon aria-hidden='true' />
				New note
			</Button>
		),
		children: <NoData>No notes yet.</NoData>,
	},
};

/** Every case together. */
export const AllVariants: Story = {
	render: () => (
		<div className='flex flex-col gap-4'>
			<SectionCard title='Encounter' meta={<SourceLabel>Epic · 12 min ago</SourceLabel>}>
				<dl className='grid grid-cols-2 gap-x-6 gap-y-3'>
					<Detail label='Admitted'>Dec 3, 2026, 11:42 PM</Detail>
					<Detail label='Attending'>Mark Sullivan, MD</Detail>
				</dl>
			</SectionCard>
			<SectionCard
				title='Notes'
				action={
					<Button variant='outline' size='sm'>
						<PlusIcon aria-hidden='true' />
						New note
					</Button>
				}
			>
				<NoData>No notes yet.</NoData>
			</SectionCard>
			<SectionCard title='Ventilator' headingLevel='h3'>
				<NoData>No ventilator connected.</NoData>
			</SectionCard>
		</div>
	),
};
