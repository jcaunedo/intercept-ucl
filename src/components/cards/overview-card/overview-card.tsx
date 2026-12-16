import * as React from "react";
import { ArrowUpRightIcon, ChevronDownIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { SourceLabel } from "@/components/data-display/source-label";
import { cn } from "@/lib/utils";

// The Overview's cards (Intercept-Live `149:4464`, Nov 9, 2026): a summary grid's cards, also the Care Plan and EMR tabs'.
// DESIGN.md "Patient details" → "Cards" holds the measurements to check against.

type OverviewCardProps = Omit<React.ComponentProps<"section">, "title"> & {
	/** The heading's content: words, or a control inside the heading (a disclosure). */
	title: React.ReactNode;
	/** Before the title, e.g. a live dot. */
	leading?: React.ReactNode;
	/** Right of the title, muted, e.g. "3/3 devices connected". */
	meta?: React.ReactNode;
	/** The card's links at the right of the title, OverviewCardLink or OverviewCardToggle. */
	actions?: React.ReactNode;
	/** At the bottom of the card: where its data comes from (OverviewCardSource), or a note. */
	footer?: React.ReactNode;
	/**
	 * The heading's level, one below the page's.
	 * @default "h2"
	 */
	headingLevel?: "h2" | "h3" | "h4";
};

/**
 * One card of a summary grid (a patient's Overview): the title with the card's links at the right, its content, then a
 * footer at the bottom. Cards in a grid row share its height and their footers line up, so the grid should stretch its
 * items (the default). A `section` named by its title. Its parts: OverviewCardList and OverviewCardRow (the list),
 * OverviewCardLink and OverviewCardToggle (the links), OverviewCardSource (the footer's source line); all optional. Use
 * SectionCard instead for a titled block inside a page's section, with its source beside the heading.
 *
 * Figma: none yet in intercept.ds; drawn in the Intercept-Live file (`149:4464`).
 */
function OverviewCard({
	title,
	leading,
	meta,
	actions,
	footer,
	headingLevel = "h2",
	className,
	children,
	...props
}: OverviewCardProps) {
	const headingId = React.useId();
	const Heading = headingLevel;
	return (
		<section
			data-slot='overview-card'
			aria-labelledby={headingId}
			className={cn(
				"flex min-w-0 flex-col justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 shadow-sm",
				className,
			)}
			{...props}
		>
			<div className='flex min-h-0 flex-1 flex-col gap-2'>
				<div className='flex min-h-8 flex-wrap items-center gap-x-2 gap-y-1'>
					{leading}
					<Heading id={headingId} className='min-w-0 flex-1 text-lg font-bold text-foreground'>
						{title}
					</Heading>
					{meta ? <p className='text-sm text-muted-foreground'>{meta}</p> : null}
					{actions ? <div className='-mr-1 flex items-center'>{actions}</div> : null}
				</div>
				{children}
			</div>
			{footer ? <div className='flex flex-col gap-1'>{footer}</div> : null}
		</section>
	);
}

type OverviewCardSourceProps = React.ComponentProps<"p">;

/** An OverviewCard's source line, for its `footer`: the source icon, then where the data comes from and how old it is. */
function OverviewCardSource({ className, children, ...props }: OverviewCardSourceProps) {
	return (
		<p data-slot='overview-card-source' className={cn("text-xs text-muted-foreground", className)} {...props}>
			<SourceLabel>{children}</SourceLabel>
		</p>
	);
}

type OverviewCardLinkProps = Omit<React.ComponentProps<typeof Button>, "variant" | "size">;

/**
 * An OverviewCard's link to where its whole list lives (another tab, a panel), with the ↗ that says it goes there. A
 * Button (`ghost`, `sm`, link-colored); pass `asChild` with an `<a>` for a real link. Use OverviewCardToggle instead
 * when the rest of the list opens in place.
 */
function OverviewCardLink({ className, children, ...props }: OverviewCardLinkProps) {
	return (
		<Button variant='ghost' size='sm' className={cn("text-link hover:text-link", className)} {...props}>
			{children}
			<ArrowUpRightIcon aria-hidden='true' data-icon='inline-end' />
		</Button>
	);
}

type OverviewCardToggleProps = Omit<React.ComponentProps<typeof Button>, "variant" | "size" | "children" | "onClick"> & {
	/** Whether the whole list shows. */
	expanded: boolean;
	/** How many rows the list has, shown after the label while folded: "View all · 7". */
	total: number;
	/** Runs on click, in place of `onClick`. */
	onToggle: () => void;
	/** @default "View all" */
	viewAllLabel?: string;
	/** @default "Show fewer" */
	showFewerLabel?: string;
};

/**
 * An OverviewCard's "View all · n", which shows the rest of an OverviewCardList in place, then "Show fewer"
 * (`aria-expanded`). Pass the list `capped={!expanded}`. Use OverviewCardLink instead when the list lives elsewhere.
 */
function OverviewCardToggle({
	expanded,
	total,
	onToggle,
	viewAllLabel = "View all",
	showFewerLabel = "Show fewer",
	className,
	...props
}: OverviewCardToggleProps) {
	return (
		<Button
			variant='ghost'
			size='sm'
			aria-expanded={expanded}
			onClick={onToggle}
			className={cn("text-link hover:text-link", className)}
			{...props}
		>
			{expanded ? showFewerLabel : `${viewAllLabel} · ${total}`}
			<ChevronDownIcon
				aria-hidden='true'
				className={cn("transition-transform duration-160 motion-reduce:transition-none", expanded && "rotate-180")}
			/>
		</Button>
	);
}

type OverviewCardListProps = React.ComponentProps<"ul"> & {
	/**
	 * At most 400px tall, about five rows. A row that wouldn't fit whole is hidden, never cut, and the list never
	 * scrolls: the card's OverviewCardLink or OverviewCardToggle leads to the rest. `false` shows every row.
	 * @default true
	 */
	capped?: boolean;
};

/**
 * An OverviewCard's list: OverviewCardRow items between rules, the first with one above it too. The first row always
 * shows, so a card is never empty.
 */
function OverviewCardList({ capped = true, className, children, ...props }: OverviewCardListProps) {
	const ref = React.useRef<HTMLUListElement>(null);
	React.useLayoutEffect(() => {
		const list = ref.current;
		if (!list) return;
		const rows = [...list.children] as HTMLElement[];
		const fit = () => {
			for (const row of rows) row.hidden = false;
			if (!capped) return;
			const limit = parseFloat(getComputedStyle(list).maxHeight);
			if (!Number.isFinite(limit)) return;
			for (const row of rows.slice(1)) row.hidden = row.offsetTop + row.offsetHeight > limit;
		};
		fit();
		const observer = new ResizeObserver(fit);
		observer.observe(list);
		return () => {
			observer.disconnect();
			for (const row of rows) row.hidden = false;
		};
	});
	return (
		<ul
			ref={ref}
			data-slot='overview-card-list'
			className={cn("relative flex flex-col", capped && "max-h-100 overflow-hidden", className)}
			{...props}
		>
			{children}
		</ul>
	);
}

type OverviewCardRowProps = Omit<React.ComponentProps<"li">, "title"> & {
	/** What the row is, base semibold. */
	title: React.ReactNode;
	/** The row's particulars, in `foreground` under the title. */
	detail?: React.ReactNode;
	/** More particulars, muted, after `detail`. */
	extra?: React.ReactNode;
	/**
	 * What goes between `detail` and `extra`. Only with both.
	 * @default " · "
	 */
	join?: string;
	/** Before the title, centered on the row, 12px from it: an avatar or an icon. */
	leading?: React.ReactNode;
	/** At the right: a status Badge or a time. */
	aside?: React.ReactNode;
	/** Lines under the title and particulars. */
	children?: React.ReactNode;
};

/**
 * One row of an OverviewCardList, an `li`: what it is, a line with its particulars, and a status or a time at the right;
 * `leading` puts an avatar or icon before them.
 */
function OverviewCardRow({ title, detail, extra, join = " · ", leading, aside, className, children, ...props }: OverviewCardRowProps) {
	const content = (
		<div className='flex min-w-0 flex-col gap-1'>
			<div className='flex flex-col'>
				<span className='text-base font-semibold text-foreground'>{title}</span>
				{detail || extra ? (
					<span className='text-sm text-muted-foreground'>
						{detail ? <span className='text-foreground'>{detail}</span> : null}
						{detail && extra ? join : null}
						{extra}
					</span>
				) : null}
			</div>
			{children}
		</div>
	);
	return (
		<li
			data-slot='overview-card-row'
			className={cn("flex items-center justify-between gap-3 border-b border-border px-2 py-3 first:border-t", className)}
			{...props}
		>
			{leading ? (
				<div className='flex min-w-0 items-center gap-3'>
					<div className='shrink-0'>{leading}</div>
					{content}
				</div>
			) : (
				content
			)}
			{aside ? <div className='shrink-0'>{aside}</div> : null}
		</li>
	);
}

export {
	OverviewCard,
	OverviewCardLink,
	OverviewCardList,
	OverviewCardRow,
	OverviewCardSource,
	OverviewCardToggle,
	type OverviewCardLinkProps,
	type OverviewCardListProps,
	type OverviewCardProps,
	type OverviewCardRowProps,
	type OverviewCardSourceProps,
	type OverviewCardToggleProps,
};
