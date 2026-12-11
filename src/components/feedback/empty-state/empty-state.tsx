import * as React from "react";

import { Button } from "@/components/buttons/button";
import { Typography } from "@/components/typography/typography";
import { cn } from "@/lib/utils";

type EmptyStateProps = Omit<React.ComponentProps<"div">, "title"> & {
	/** What's missing, e.g. "No patients match these filters". */
	title: string;
	/** One line on what will appear here, or how to get there. */
	description?: string;
	/** Optional icon above the title. */
	icon?: React.ReactNode;
	/** Names the next step, e.g. "Clear filters". Omit for no button. */
	buttonLabel?: string;
	/** Optional icon before the button's label. Only with `buttonLabel`. */
	buttonIcon?: React.ReactNode;
	/**
	 * Forwarded to the button, e.g. `onClick`. An `outline` `lg` Button unless `variant` or `size` is set here. Only with
	 * `buttonLabel`: without a label there's no button, so its `onClick` never runs.
	 */
	buttonProps?: Omit<React.ComponentProps<typeof Button>, "children">;
	/** Heading level for the title. Defaults to `h2`, under the page's `h1`. */
	headingLevel?: "h2" | "h3";
};

/**
 * A centered message for a view with nothing to show: a list with no items yet, filters that match nothing, or a
 * page that isn't available yet. The same layout for every empty view; only the copy, and whether there's an action,
 * changes. It centers itself in the space its parent gives it (pass `className="flex-1"` to fill a panel). Use NoData
 * instead for one section or card of a page with nothing to show, where a line of plain words takes its content's place.
 *
 * Figma: none yet. Ported from bethere-ucl's EmptyState (DESIGN.md "EmptyState").
 */
function EmptyState({
	title,
	description,
	icon,
	buttonLabel,
	buttonIcon,
	buttonProps,
	headingLevel = "h2",
	className,
	...props
}: EmptyStateProps) {
	return (
		<div
			data-slot='empty-state'
			className={cn("flex w-full flex-col items-center justify-center gap-4 text-center", className)}
			{...props}
		>
			{/* The icon 8px above the title, the description right under it; the button 16px below them. */}
			<div className='flex flex-col items-center gap-2'>
				{icon ? (
					<div data-slot='empty-state-icon' className='flex items-center justify-center text-icon'>
						{icon}
					</div>
				) : null}
				<div className='flex flex-col items-center'>
					<Typography as={headingLevel} size='lg' weight='semibold' className='text-foreground'>
						{title}
					</Typography>
					{/* Capped at 640px so long copy wraps to a comfortable line length. */}
					{description ? (
						<Typography size='base' className='max-w-[640px] text-muted-foreground'>
							{description}
						</Typography>
					) : null}
				</div>
			</div>
			{buttonLabel ? (
				<Button size='lg' variant='outline' {...buttonProps}>
					{buttonIcon}
					{buttonLabel}
				</Button>
			) : null}
		</div>
	);
}

export { EmptyState, type EmptyStateProps };
