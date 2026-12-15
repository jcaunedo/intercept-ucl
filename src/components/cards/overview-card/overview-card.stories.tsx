import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";

import { Avatar, AvatarFallback } from "@/components/data-display/avatar";
import { Badge } from "@/components/data-display/badge";
import { NoData } from "@/components/feedback/no-data";

import {
	OverviewCard,
	OverviewCardLink,
	OverviewCardList,
	OverviewCardRow,
	OverviewCardSource,
	OverviewCardToggle,
} from "./overview-card";

const medications = [
	{ title: "Norepinephrine", detail: "0.08 mcg/kg/min IV", extra: "Titrate to MAP ≥ 65", status: "Running" },
	{ title: "Furosemide", detail: "40 mg IV", extra: "Every 12 h", status: "Given 2:53 PM" },
	{ title: "Heparin", detail: "5,000 units SC", extra: "Every 8 h", status: "Due 10:00 PM" },
	{ title: "Pantoprazole", detail: "40 mg IV", extra: "Daily", status: "Due 8:00 AM" },
	{ title: "Insulin regular", detail: "Sliding scale SC", extra: "Before meals", status: "Due 6:00 PM" },
	{ title: "Metoprolol", detail: "25 mg PO", extra: "Held: MAP < 65", status: "Held" },
	{ title: "Acetaminophen", detail: "650 mg PO", extra: "Every 6 h as needed", status: "As needed" },
];

function MedicationsCard({ onShowAll }: { onShowAll?: () => void }) {
	const [expanded, setExpanded] = React.useState(false);
	return (
		<OverviewCard
			title='Medications'
			actions={
				onShowAll ? (
					<OverviewCardLink onClick={onShowAll}>View all · {medications.length}</OverviewCardLink>
				) : (
					<OverviewCardToggle expanded={expanded} total={medications.length} onToggle={() => setExpanded(!expanded)} />
				)
			}
			footer={<OverviewCardSource>Epic MAR · 4 min ago</OverviewCardSource>}
		>
			<OverviewCardList capped={!expanded}>
				{medications.map((medication) => (
					<OverviewCardRow
						key={medication.title}
						title={medication.title}
						detail={medication.detail}
						extra={medication.extra}
						aside={<span className='text-xs text-muted-foreground'>{medication.status}</span>}
					/>
				))}
			</OverviewCardList>
		</OverviewCard>
	);
}

const meta = {
	title: "Cards/OverviewCard",
	component: OverviewCard,
	parameters: {
		layout: "centered",
	},
	tags: ["autodocs"],
	args: {
		title: "Medications",
		children: null,
	},
	decorators: [
		(Story) => (
			<div className='w-[26rem]'>
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof OverviewCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * A list capped at about five rows: the rest stay hidden, never cut, until View all shows them in place. Show fewer
 * folds the list again.
 */
export const Default: Story = {
	render: () => <MedicationsCard />,
	play: async ({ canvas }) => {
		await expect(canvas.getByRole("region", { name: "Medications" })).toBeInTheDocument();
		const toggle = canvas.getByRole("button", { name: "View all · 7" });
		await expect(toggle).toHaveAttribute("aria-expanded", "false");
		await expect(canvas.getByText("Acetaminophen").closest("li")).not.toBeVisible();
		await userEvent.click(toggle);
		await expect(canvas.getByRole("button", { name: "Show fewer" })).toHaveAttribute("aria-expanded", "true");
		await expect(canvas.getByText("Acetaminophen").closest("li")).toBeVisible();
	},
};

/** The list lives elsewhere (another tab): the link leads there, with the ↗. */
export const WithLink: Story = {
	render: () => <MedicationsCard onShowAll={fn()} />,
	play: async ({ canvas }) => {
		await expect(canvas.getByRole("button", { name: "View all · 7" })).not.toHaveAttribute("aria-expanded");
	},
};

/** `leading` puts an avatar or icon before a row's title, e.g. a person's initials (Intercept Live's Family contact). */
export const WithAvatars: Story = {
	args: {
		title: "Family contact",
		children: (
			<OverviewCardList>
				<OverviewCardRow
					leading={
						<Avatar size='sm'>
							<AvatarFallback tone={3}>KH</AvatarFallback>
						</Avatar>
					}
					title='Karen Hayes'
					detail='Daughter'
					extra='(402) 555-0137 · English'
				/>
				<OverviewCardRow
					leading={
						<Avatar size='sm'>
							<AvatarFallback tone={7}>MH</AvatarFallback>
						</Avatar>
					}
					title='Michael Hayes'
					detail='Son'
					extra='(402) 555-0182 · English'
				/>
			</OverviewCardList>
		),
	},
};

/** With nothing to show, the card says so in place of the list. */
export const Empty: Story = {
	args: {
		title: "Up next",
		children: <NoData>Nothing due in the next 12 hours.</NoData>,
		footer: <OverviewCardSource>Intercept · just now</OverviewCardSource>,
	},
};

/** A grid row: the cards share its height, so their footers line up. */
export const AllVariants: Story = {
	decorators: [(Story) => <Story />],
	render: () => (
		<div className='grid w-[56rem] grid-cols-2 gap-4'>
			<MedicationsCard />
			<OverviewCard
				title='Care plan'
				meta='3 problems'
				footer={<OverviewCardSource>Intercept · 20 min ago</OverviewCardSource>}
			>
				<OverviewCardList>
					<OverviewCardRow
						title='Acute decompensated heart failure'
						detail='Goal: net negative 1 L by 7 AM'
						aside={<Badge variant='teal' size='xs'>Progressing</Badge>}
					/>
					<OverviewCardRow
						title='Hypotension'
						detail='Goal: MAP ≥ 65'
						aside={<Badge variant='red' size='xs'>Not progressing</Badge>}
					>
						<p className='text-sm text-muted-foreground'>Norepinephrine running, titrating</p>
					</OverviewCardRow>
				</OverviewCardList>
			</OverviewCard>
		</div>
	),
};
