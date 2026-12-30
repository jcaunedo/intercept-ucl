import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from "lucide-react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { cn } from "@/lib/utils";

// The table's size sets its cells' height, padding and distance from the row's edges as variables, so a part (the
// footer) can set its own for the cells inside it. Cells are 24px apart (12px each side).
const tableVariants = cva("w-full caption-bottom text-sm text-foreground", {
	variants: {
		size: {
			sm: "[--table-cell-h:2.5rem] [--table-cell-py:0.375rem] [--table-edge:0.5rem] [--table-head-h:2.5rem] [--table-head-py:0.375rem]",
			md: "[--table-cell-h:3rem] [--table-cell-py:0.5rem] [--table-edge:0.5rem] [--table-head-h:2.5rem] [--table-head-py:0.375rem]",
			lg: "[--table-cell-h:auto] [--table-cell-py:0.8125rem] [--table-edge:0.75rem] [--table-head-h:2.75rem] [--table-head-py:0.75rem]",
		},
	},
	defaultVariants: { size: "sm" },
});

type TableProps = React.ComponentProps<"table"> & {
	/**
	 * The body rows' height: `sm` 40px, `md` 48px (56px with two lines), `lg` the Inbox rows (68px with two lines).
	 * @default "sm"
	 */
	size?: VariantProps<typeof tableVariants>["size"];
};

/**
 * For records to scan and compare across the same columns, e.g. the Patients table, Monitoring's List and the Inbox:
 * shadcn's Table, styled from intercept.ds. `size` sets the body rows: `sm` 40px, `md` 48px (a cell with two lines
 * grows its row, e.g. an avatar with a name and a detail, 56px), `lg` the roomier Inbox rows (13px above and below the
 * content: 68px with two lines of text 2px apart (Figma 4px, DESIGN.md "Table"), Figma's 17px around its 16px-tall text
 * boxes; a 44px heading row). Scrolls sideways when it's wider than its container.
 *
 * Lab results have their own table, LabResultsTable, built on this one; an imaging report's rows are ImagingRow, inside a
 * TableBody.
 *
 * Figma: [intercept.ds › Table Row](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1531-4265)
 */
function Table({ className, size = "sm", ...props }: TableProps) {
	return (
		<div data-slot='table-container' className='relative w-full overflow-x-auto'>
			<table data-slot='table' data-size={size} className={cn(tableVariants({ size, className }))} {...props} />
		</div>
	);
}

const tableHeaderVariants = cva("[&_tr]:border-b [&_tr]:border-border", {
	variants: {
		variant: {
			default: "bg-background",
			// On a grey fill with its top corners rounded, for a table that stands on its own.
			flat: "bg-background-subtle [&_th:first-child]:rounded-tl-lg [&_th:last-child]:rounded-tr-lg",
		},
	},
	defaultVariants: { variant: "default" },
});

type TableHeaderProps = React.ComponentProps<"thead"> & {
	/**
	 * `default` on the page's background, `flat` on a grey fill with its top corners rounded (a table on its own).
	 * @default "default"
	 */
	variant?: VariantProps<typeof tableHeaderVariants>["variant"];
};

/** The column headings' row group: `default` on the page's background, `flat` on a grey fill. */
function TableHeader({ className, variant = "default", ...props }: TableHeaderProps) {
	return (
		<thead
			data-slot='table-header'
			data-variant={variant}
			className={cn(tableHeaderVariants({ variant, className }))}
			{...props}
		/>
	);
}

/** The rows. Every row keeps its bottom rule, the last one included. */
function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
	return <tbody data-slot='table-body' className={className} {...props} />;
}

/**
 * The total row: on a grey fill with no rules, 16px from the row's edges, its label medium and its last cell (the
 * total) semibold and right-aligned.
 */
function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
	return (
		<tfoot
			data-slot='table-footer'
			className={cn(
				"bg-background-subtle font-medium [--table-cell-h:2.5rem] [--table-cell-py:0.625rem] [--table-edge:1rem] [&_td:first-child]:font-medium [&_td:last-child]:text-right [&_td:last-child]:font-semibold [&_tr]:border-b-0",
				className,
			)}
			{...props}
		/>
	);
}

/** One row, with a rule under it. A selected row (`data-state='selected'`) and the row under the pointer are tinted. */
function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
	return (
		<tr
			data-slot='table-row'
			className={cn(
				"border-b border-border transition-colors hover:bg-muted/50 has-aria-expanded:bg-muted/50 data-[state=selected]:bg-muted",
				className,
			)}
			{...props}
		/>
	);
}

// The space between cells and from the row's edges, shared by headings and cells.
const cellSpacing = "px-3 first:pl-(--table-edge) last:pr-(--table-edge)";

/** A column heading: 14/20 semibold, on a 40px row (44px at `lg`). */
function TableHead({ className, ...props }: React.ComponentProps<"th">) {
	return (
		<th
			data-slot='table-head'
			className={cn("h-(--table-head-h) py-(--table-head-py) text-left align-middle font-semibold whitespace-nowrap text-foreground", cellSpacing, className)}
			{...props}
		/>
	);
}

/** How a sortable column is sorted: `aria-sort`'s words. */
type TableSortDirection = "ascending" | "descending";

type TableSortHeadProps = Omit<React.ComponentProps<"th">, "onClick"> & {
	/** How the table is sorted by this column; `undefined` while another column (or nothing) sorts it. */
	sorted?: TableSortDirection;
	/**
	 * The header was clicked. The page moves this column's sort one step on: its first direction, the other one, then no
	 * sort, back to the table's default order.
	 */
	onSort: () => void;
	/**
	 * `right` for a column of numbers, so the label sits over its right-aligned values.
	 * @default "left"
	 */
	align?: "left" | "right";
	/**
	 * Content before the heading in the same cell, outside the sort button, 12px before it: e.g. a checkbox that selects
	 * every row.
	 */
	leading?: React.ReactNode;
	/**
	 * What the heading means, for a term people may not know, in a tooltip on the sort button's hover and focus. The
	 * heading takes a dotted underline. Several children are a line each.
	 */
	tooltip?: React.ReactNode;
};

/**
 * A column heading that sorts the table, as shadcn's data table: the heading with the sort's state after it (up and
 * down chevrons while the column doesn't sort the table, an arrow for its direction while it does). The heading and its
 * icon are the button, with no fill or padding of their own, so the label lines up with the column's values; the
 * chevrons darken on hover. A click calls `onSort`; the page decides the order, looping: a first click sorts by the
 * column, the second reverses it, the third goes back to the table's default order. The cell carries `aria-sort`, so
 * screen readers hear how the table is sorted. The label takes the cell's weight (`font-medium` in `className`).
 * `leading` puts a control before the heading (a select-all checkbox), outside the button. `tooltip` explains the
 * heading; don't put a tooltip's trigger in the children, a control inside the button.
 *
 * Figma: [intercept.ds › sortable-column-header](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1816-20276)
 */
function TableSortHead({ sorted, onSort, align = "left", leading, tooltip, className, children, ...props }: TableSortHeadProps) {
	const Icon = sorted === "ascending" ? ArrowUpIcon : sorted === "descending" ? ArrowDownIcon : ChevronsUpDownIcon;
	const sortButton = (
		<button
			type='button'
			onClick={onSort}
			className={cn(
				"group/sort flex w-fit max-w-full cursor-pointer items-center gap-1 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
				align === "right" && !leading && "ml-auto",
			)}
		>
			<span
				className={cn("truncate", tooltip && "underline decoration-border-defined decoration-dotted underline-offset-4")}
			>
				{children}
			</span>
			<Icon
				aria-hidden='true'
				className={cn(
					"size-3.5 shrink-0 transition-colors",
					sorted ? "text-icon" : "text-icon-subtle group-hover/sort:text-icon",
				)}
			/>
		</button>
	);
	const button = tooltip ? (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger asChild>{sortButton}</TooltipTrigger>
				<TooltipContent side='top' arrow className='flex max-w-md flex-col gap-0.5 font-normal'>
					{tooltip}
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	) : (
		sortButton
	);
	return (
		<TableHead
			data-slot='table-sort-head'
			aria-sort={sorted ?? "none"}
			className={cn(align === "right" && "text-right", className)}
			{...props}
		>
			{leading ? (
				<div className={cn("flex items-center gap-3", align === "right" && "justify-end")}>
					{leading}
					{button}
				</div>
			) : (
				button
			)}
		</TableHead>
	);
}

/**
 * A cell: 14/20 regular, the row's first cell semibold (what the row is about). Its height follows the table's size,
 * as at least that tall: content taller than it (two lines) grows the row.
 */
function TableCell({ className, ...props }: React.ComponentProps<"td">) {
	return (
		<td
			data-slot='table-cell'
			className={cn(
				"h-(--table-cell-h) py-(--table-cell-py) align-middle whitespace-nowrap first:font-semibold",
				cellSpacing,
				className,
			)}
			{...props}
		/>
	);
}

/** A caption under the table, muted. */
function TableCaption({ className, ...props }: React.ComponentProps<"caption">) {
	return <caption data-slot='table-caption' className={cn("mt-4 text-sm text-muted-foreground", className)} {...props} />;
}

export {
	Table,
	TableBody,
	TableCaption,
	TableCell,
	TableFooter,
	TableHead,
	TableHeader,
	TableRow,
	TableSortHead,
	tableHeaderVariants,
	tableVariants,
	type TableHeaderProps,
	type TableProps,
	type TableSortDirection,
	type TableSortHeadProps,
};
