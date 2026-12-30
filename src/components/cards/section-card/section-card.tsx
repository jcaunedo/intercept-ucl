import * as React from "react";

import { cn } from "@/lib/utils";

type SectionCardProps = Omit<React.ComponentProps<"section">, "title"> & {
	/** The heading: text, or a node for a term with a tooltip. */
	title: React.ReactNode;
	/** Right of the heading, 12px muted: where the data comes from and how old it is, usually a SourceLabel. */
	meta?: React.ReactNode;
	/** A control at the right of the heading row, after `meta`, e.g. a window switch or "New note". */
	action?: React.ReactNode;
	/**
	 * The heading's level, one below the page's.
	 * @default "h2"
	 */
	headingLevel?: "h2" | "h3" | "h4";
};

/**
 * A titled block of a page's section: its heading, where its data comes from (`meta`), an optional action, then its
 * content. A `section` named by its heading. Use OverviewCard instead for a card in a summary grid, whose rows line up
 * with its neighbors' and whose source sits in a footer.
 *
 * Figma: none yet.
 */
function SectionCard({ title, meta, action, headingLevel = "h2", className, children, ...props }: SectionCardProps) {
	const headingId = React.useId();
	const Heading = headingLevel;
	return (
		<section
			data-slot='section-card'
			aria-labelledby={headingId}
			className={cn("flex min-w-0 flex-col gap-3 rounded-card border border-border bg-card p-4", className)}
			{...props}
		>
			<div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-1'>
				<Heading id={headingId} className='text-base font-semibold text-foreground'>
					{title}
				</Heading>
				{meta || action ? (
					<div className='flex items-center gap-3'>
						{meta ? <p className='flex items-center gap-1.5 text-xs text-muted-foreground'>{meta}</p> : null}
						{action}
					</div>
				) : null}
			</div>
			{children}
		</section>
	);
}

export { SectionCard, type SectionCardProps };
