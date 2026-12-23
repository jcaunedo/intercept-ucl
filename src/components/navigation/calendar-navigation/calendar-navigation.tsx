import * as React from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { cn } from "@/lib/utils";

type CalendarNavigationProps = Omit<React.ComponentProps<"div">, "children"> & {
	/** Moves the calendar back one period. */
	onPrevious?: () => void;
	/** Moves the calendar forward one period. */
	onNext?: () => void;
	/** Brings the calendar back to the period that holds today. */
	onToday?: () => void;
	/** The period one step moves by, read in the arrows' names ("Previous week"). */
	unit?: string;
	/** The back arrow's accessible name, in place of "Previous {unit}". */
	previousLabel?: string;
	/** The forward arrow's accessible name, in place of "Next {unit}". */
	nextLabel?: string;
	/** Today's label. */
	todayLabel?: string;
	/** The group's accessible name. */
	label?: string;
};

/**
 * The controls that move a calendar through time: Previous and Next joined as one pair of outline icon buttons, then
 * Today 8px after them. The page owns the date and the view (month, week or day): each control only calls its handler,
 * and `unit` names the period in the arrows' names, "Previous month" by default. A `role='group'` named by `label`.
 * Put the period's title before it and a view switch (Tabs) after it, as Schedule and Marketplace › Requests do.
 *
 * Figma: [intercept.ds › calendar-navigation](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1923-263)
 */
function CalendarNavigation({
	onPrevious,
	onNext,
	onToday,
	unit = "month",
	previousLabel,
	nextLabel,
	todayLabel = "Today",
	label = "Calendar navigation",
	className,
	...props
}: CalendarNavigationProps) {
	return (
		<div
			role='group'
			aria-label={label}
			data-slot='calendar-navigation'
			className={cn("flex items-center gap-2", className)}
			{...props}
		>
			{/* One pair: Next draws the rule between them, and a focused arrow comes forward so its ring isn't cut by the other. */}
			<div className='flex'>
				<Button
					variant='outline'
					size='icon-md'
					aria-label={previousLabel ?? `Previous ${unit}`}
					onClick={onPrevious}
					className='rounded-r-none border-r-0 focus-visible:z-10'
				>
					<ChevronLeftIcon />
				</Button>
				<Button
					variant='outline'
					size='icon-md'
					aria-label={nextLabel ?? `Next ${unit}`}
					onClick={onNext}
					className='rounded-l-none focus-visible:z-10'
				>
					<ChevronRightIcon />
				</Button>
			</div>
			<Button variant='outline' onClick={onToday}>
				{todayLabel}
			</Button>
		</div>
	);
}

export { CalendarNavigation, type CalendarNavigationProps };
