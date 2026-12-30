import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn } from "storybook/test";

import { Typography } from "@/components/typography/typography";

import { CalendarNavigation } from "./calendar-navigation";

const meta = {
	title: "Navigation/CalendarNavigation",
	component: CalendarNavigation,
	parameters: {
		layout: "centered",
	},
	tags: ["autodocs"],
	args: {
		onPrevious: fn(),
		onNext: fn(),
		onToday: fn(),
	},
} satisfies Meta<typeof CalendarNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Month by default: "Previous month", Today, "Next month", in that order. */
export const Default: Story = {
	play: async ({ canvas, args, userEvent }) => {
		const names = canvas.getAllByRole("button").map((button) => button.getAttribute("aria-label") ?? button.textContent);
		await expect(names).toEqual(["Previous month", "Today", "Next month"]);
		await userEvent.click(canvas.getByRole("button", { name: "Previous month" }));
		await expect(args.onPrevious).toHaveBeenCalledTimes(1);
		await userEvent.click(canvas.getByRole("button", { name: "Next month" }));
		await expect(args.onNext).toHaveBeenCalledTimes(1);
		await userEvent.click(canvas.getByRole("button", { name: "Today" }));
		await expect(args.onToday).toHaveBeenCalledTimes(1);
	},
};

/** A week view names its arrows by the week. */
export const Week: Story = {
	args: { unit: "week" },
	play: async ({ canvas }) => {
		await expect(canvas.getByRole("button", { name: "Previous week" })).toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: "Next week" })).toBeInTheDocument();
	},
};

const monthTitle = (date: Date) => date.toLocaleDateString("en-US", { month: "long", year: "numeric" });

/** After a period's title, moving it, as Schedule and Marketplace › Requests show it. */
export const WithTitle: Story = {
	render: (args) => {
		const [date, setDate] = React.useState(() => new Date(2026, 11, 1));
		const step = (by: number) => setDate((current) => new Date(current.getFullYear(), current.getMonth() + by, 1));
		return (
			<div className='flex items-center gap-2'>
				<Typography as='h2' size='lg' weight='semibold' aria-live='polite' className='mr-2 min-w-36'>
					{monthTitle(date)}
				</Typography>
				<CalendarNavigation
					{...args}
					onPrevious={() => step(-1)}
					onNext={() => step(1)}
					onToday={() => setDate(new Date(2026, 11, 1))}
				/>
			</div>
		);
	},
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Next month" }));
		await expect(canvas.getByRole("heading", { name: "January 2027" })).toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "Today" }));
		await expect(canvas.getByRole("heading", { name: "December 2026" })).toBeInTheDocument();
	},
};

/** Every unit a calendar view steps by. */
export const AllVariants: Story = {
	render: (args) => (
		<div className='flex flex-col items-start gap-4'>
			<CalendarNavigation {...args} unit='month' />
			<CalendarNavigation {...args} unit='week' />
			<CalendarNavigation {...args} unit='day' />
		</div>
	),
};
