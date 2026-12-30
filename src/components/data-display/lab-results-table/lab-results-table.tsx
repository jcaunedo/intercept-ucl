import * as React from "react";
import { CopyIcon, EllipsisIcon, MoveRightIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { GridSection } from "@/components/data-display/grid-section";
import { labTileFlags } from "@/components/data-display/lab-tile";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/overlays/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { useTableSort, type SortKey } from "@/lib/hooks/use-table-sort";
import { formatDayLabel } from "@/lib/relative-date";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Data                                                                       */
/* -------------------------------------------------------------------------- */

type LabResultFlag = "high" | "low" | "critical";

/**
 * `resulted`: final. `preliminary`: a value the lab may still change (e.g. before a smear review); shown like a final
 * one. `pending`: collected, not resulted. `corrected`: changed after it resulted (`original` keeps what was first
 * reported). `cancelled`: the lab didn't run it (`reason` says why), no value. `none`: no result in the window, which
 * reads "No result in 24 h" rather than looking normal.
 */
type LabResultStatus = "resulted" | "preliminary" | "pending" | "corrected" | "cancelled" | "none";

/** One test's latest result, as the hospital's lab reported it. */
type LabResult = {
	/** The test, e.g. "Lactate". */
	name: string;
	/** As written by the lab, e.g. "4.1" or "Negative". None while pending. */
	value?: string;
	unit?: string;
	/** The lab's own reference range, preformatted ("0.5–2.0", "Under 0.5"). Never made up. */
	range?: string;
	/** The lab's flag: never worked out here. */
	flag?: LabResultFlag;
	/** `resulted` when left out. */
	status?: LabResultStatus;
	/** When the specimen was collected, ISO 8601. */
	collectedAt?: string;
	/** When it resulted, ISO 8601: shown as "Resulted …" only when the record has no collection time. */
	resultedAt?: string;
	/** The result before this one, with the lab's flag for it. */
	previous?: { value: string; at: string; flag?: LabResultFlag };
	/** A corrected result's first value. */
	original?: string;
	/** Why a cancelled test wasn't run, as the lab wrote it ("Specimen hemolyzed. Redraw requested."). */
	reason?: string;
};

/** A panel of results (Chemistry, Hematology…), headed by its name. */
type LabResultGroup = { name: string; results: LabResult[] };

/** An item in a row's "…" menu, before Copy result. */
type LabResultsTableAction = {
	label: string;
	icon?: React.ReactNode;
	onSelect?: () => void;
	disabled?: boolean;
};

/** What the page adds to a row: what a click on it does, whether it's on, and its menu. */
type LabResultsTableRow = {
	/** The row is one toggle (a click anywhere on it), e.g. the test on a chart. */
	onToggle?: () => void;
	/** The toggle is on: the row takes Table's selected fill, `aria-pressed`. */
	pressed?: boolean;
	/** The toggle's accessible name, read after the test's name ("Lactate, on Lab trends"). */
	toggleLabel?: string;
	/** Shown on hover over the row, e.g. "Show on Lab trends". */
	toggleHint?: string;
	/** The toggle can't be used now (e.g. the chart is full). */
	toggleDisabled?: boolean;
	/** A 16px mark before the test's name, e.g. the test's line on the chart. `group-hover/row:` reveals it on hover. */
	marker?: React.ReactNode;
	/** The "…" menu's items, before Copy result. */
	actions?: LabResultsTableAction[];
};

/* -------------------------------------------------------------------------- */
/* Rules                                                                      */
/* -------------------------------------------------------------------------- */

// A flag reads as a word here (the table has room), in the color LabTile gives it, so a lab's flag looks the same
// wherever it shows (PRD Patient details PDL-040). Color is never the only signal: the word is always there.
const flagWords: Record<LabResultFlag, string> = {
	high: "High",
	low: "Low",
	critical: "Critical",
};

// A flagged result's cell takes its flag's tint, as a flagged LabTile does (intercept.ds `labs-results-grid`, Nov 30,
// 2026), so an abnormal value stands out down the column. Its text keeps LabTile's `-prominent` colors, AA on the tints.
const flagTints: Record<LabResultFlag, string> = {
	high: "bg-severity-high-subtle",
	low: "bg-severity-low-subtle",
	critical: "bg-severity-critical-subtle",
};

const statusWords: Record<LabResultStatus, string> = {
	resulted: "Final",
	preliminary: "Preliminary",
	pending: "Pending",
	corrected: "Corrected",
	cancelled: "Cancelled",
	none: "--",
};

const hasResult = (result: LabResult) => {
	const status = result.status ?? "resulted";
	return result.value !== undefined && status !== "pending" && status !== "cancelled" && status !== "none";
};

const decimalsOf = (value: string) => value.match(/\.(\d+)/)?.[1].length ?? 0;
/** "1,240" → 1240; words ("Negative") → NaN. */
const toNumber = (value: string) => (/^\s*-?[\d,]*\.?\d+\s*$/.test(value) ? Number.parseFloat(value.replace(/,/g, "")) : Number.NaN);

/** The lab's range as numbers: "a–b", "Under x" / "< x", "Over x" / "> x"; a range in words ("Negative") is none. */
function parseLabRange(range: string | undefined): { low?: number; high?: number } | undefined {
	if (!range) return undefined;
	const between = range.match(/^\s*(-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)\s*$/);
	if (between) return { low: Number(between[1]), high: Number(between[2]) };
	const under = range.match(/^\s*(?:under|<)\s*(\d+(?:\.\d+)?)\s*$/i);
	if (under) return { high: Number(under[1]) };
	const over = range.match(/^\s*(?:over|>)\s*(\d+(?:\.\d+)?)\s*$/i);
	if (over) return { low: Number(over[1]) };
	return undefined;
}

/** How far a value is outside its range; 0 inside it. */
function distanceFromRange(value: number, range: { low?: number; high?: number }) {
	if (range.low !== undefined && value < range.low) return range.low - value;
	if (range.high !== undefined && value > range.high) return value - range.high;
	return 0;
}

type LabResultChange =
	| { comparable: false }
	| {
			comparable: true;
			direction: "up" | "down" | "none";
			/** "+3", "−1.4", "0", at the results' precision. */
			signed: string;
			/** Moved further outside the lab's range: the flag's color. */
			worse: boolean;
			/** Moved into or toward the range from outside it: green. */
			better: boolean;
	  };

/**
 * The change from the previous result. Its color comes only from the lab's own reference range, the one clinical
 * context the table has: a rise or a fall alone is never called better or worse, and a range in words never marks one.
 * Nothing without a previous result.
 */
function labResultChange(result: LabResult): LabResultChange | undefined {
	if (!result.previous || !hasResult(result)) return undefined;
	const current = toNumber(result.value!);
	const before = toNumber(result.previous.value);
	if (Number.isNaN(current) || Number.isNaN(before)) return { comparable: false };
	const decimals = Math.max(decimalsOf(result.value!), decimalsOf(result.previous.value));
	const delta = Number((current - before).toFixed(decimals));
	const amount = Math.abs(delta).toFixed(decimals);
	const range = parseLabRange(result.range);
	const now = range ? distanceFromRange(current, range) : 0;
	const then = range ? distanceFromRange(before, range) : 0;
	return {
		comparable: true,
		direction: delta > 0 ? "up" : delta < 0 ? "down" : "none",
		signed: delta === 0 ? "0" : `${delta > 0 ? "+" : "−"}${amount}`,
		worse: !!range && now > then,
		better: !!range && now < then,
	};
}

const formatTime = (iso: string) =>
	new Intl.DateTimeFormat("en-US", {
		hour: "numeric",
		minute: "2-digit",
	}).format(new Date(iso));

/**
 * A lab's time: "45 min ago" within the hour, then "Today, 7:12 AM", "Yesterday, 6:28 AM", "Nov 22, 9:21 AM". Its day
 * is what tells two draws apart. Without the clock (the server's render), the time alone.
 */
function formatLabTime(iso: string, now: number | null) {
	if (now === null) return formatTime(iso);
	const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000);
	if (minutes >= 0 && minutes < 1) return "Just now";
	if (minutes >= 1 && minutes < 60) return `${minutes} min ago`;
	const day = formatDayLabel(iso, now);
	if (day === "Today" || day === "Yesterday") return `${day}, ${formatTime(iso)}`;
	return `${new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(iso))}, ${formatTime(iso)}`;
}

/** The result as one line, for Copy result: "Lactate 4.1 mmol/L (High), collected Today, 7:12 AM". */
function formatLabResult(result: LabResult, now: number | null = Date.now()) {
	const status = result.status ?? "resulted";
	const value = hasResult(result)
		? `${result.value}${result.unit ? ` ${result.unit}` : ""}${result.flag ? ` (${flagWords[result.flag]})` : ""}`
		: status === "none"
			? "no result in 24 h"
			: status === "cancelled"
				? `cancelled${result.reason ? ` (${result.reason})` : ""}`
				: "pending";
	const range = result.range ? `, range ${result.range}${result.unit ? ` ${result.unit}` : ""}` : "";
	const collected = result.collectedAt ? `, collected ${formatLabTime(result.collectedAt, now)}` : "";
	return `${result.name} ${value}${range}${collected}`;
}

/* -------------------------------------------------------------------------- */
/* Cells                                                                      */
/* -------------------------------------------------------------------------- */

// Every column after the first has a rule on its left; the "…" column doesn't.
const ruled = "border-l border-border";
// Every heading is medium, Test included, in place of Table's semibold (intercept.ds `lab-results-grid-header`).
const head = "font-medium";
const headRuled = `${ruled} ${head}`;

/**
 * Previous: its value, then when it was taken, right-aligned. The time is secondary here, so 12px; in Collected the
 * time is the cell's main value and keeps the row's 14px.
 */
function PreviousCell({ result, now }: { result: LabResult; now: number | null }) {
	if (!result.previous) return <span className='text-muted-foreground'>--</span>;
	const { value, at, flag } = result.previous;
	return (
		<span className='flex items-center justify-between gap-3'>
			<span className='tabular-nums'>
				{value}
				{flag ? <span className='sr-only'> ({flagWords[flag]})</span> : null}
			</span>
			<span className='truncate text-xs text-muted-foreground'>{formatLabTime(at, now)}</span>
		</span>
	);
}

/**
 * What the trend icon's color means, for its tooltip: the rule in words, with the test's own range, so the reader
 * doesn't have to learn the colors.
 */
function changeMeaning(change: Extract<LabResultChange, { comparable: true }>, result: LabResult) {
	const range = result.range ? `${result.range}${result.unit ? ` ${result.unit}` : ""}` : "";
	if (change.direction === "none") return { title: "No change", text: "Same value as the previous result." };
	if (change.worse) {
		return { title: "Further out of range", text: `Moved further from the reference range (${range}) since the previous result.` };
	}
	if (change.better && !result.flag) {
		return { title: "Back in range", text: `Moved back into the reference range (${range}) since the previous result.` };
	}
	if (change.better) {
		return { title: "Toward range", text: `Still out of range, but closer to the reference range (${range}) than the previous result.` };
	}
	if (parseLabRange(result.range)) {
		return { title: "Within range", text: `Inside the reference range (${range}) both times, so the change isn't flagged.` };
	}
	return { title: "Not rated", text: "There's no numeric reference range to compare with, so the change isn't flagged." };
}

/**
 * Change: a trend icon and the signed amount. Green when the value moved into or toward its range, in the result's
 * flag color when it moved further out, muted otherwise; "—" with nothing to compare. The icon's tooltip says what its
 * color means.
 */
function ChangeCell({ result }: { result: LabResult }) {
	const change = labResultChange(result);
	if (!change || !change.comparable) {
		return (
			<span className='text-muted-foreground'>
				<span aria-hidden='true'>—</span>
				<span className='sr-only'>{change ? "Not comparable" : "No earlier result"}</span>
			</span>
		);
	}
	const Icon = change.direction === "up" ? TrendingUpIcon : change.direction === "down" ? TrendingDownIcon : MoveRightIcon;
	const tone = change.worse
		? result.flag
			? labTileFlags[result.flag].className
			: "text-severity-high-prominent"
		: change.better
			? "text-success-ink"
			: "text-icon-subtle";
	const words = change.direction === "up" ? "Up" : change.direction === "down" ? "Down" : "No change";
	const meaning = changeMeaning(change, result);
	return (
		<span className='flex items-center gap-2'>
			<Tooltip>
				<TooltipTrigger asChild>
					{/* Above the row's hit area, so hover and focus reach it; 4px around the icon makes it easier to hit. */}
					<span
						role='img'
						tabIndex={0}
						aria-label={meaning.title}
						className='relative z-10 -m-1 flex shrink-0 rounded-sm p-1 outline-none focus-visible:ring-2 focus-visible:ring-ring'
					>
						<Icon aria-hidden='true' className={cn("size-3.5", tone)} />
					</span>
				</TooltipTrigger>
				<TooltipContent side='top' className='max-w-64'>
					<span className='block font-semibold'>{meaning.title}</span>
					{meaning.text}
				</TooltipContent>
			</Tooltip>
			<span aria-hidden='true' className='tabular-nums'>
				{change.signed}
			</span>
			<span className='sr-only'>
				{words}
				{change.direction === "none" ? "" : ` ${change.signed.slice(1)}`}
				{change.worse ? ", further out of range" : change.better ? ", toward range" : ""}
			</span>
		</span>
	);
}

/** When the specimen was collected; a record without it says when it resulted, in so many words; with neither, "--". */
function CollectedCell({ result, now }: { result: LabResult; now: number | null }) {
	if (result.collectedAt) return <>{formatLabTime(result.collectedAt, now)}</>;
	if (hasResult(result) && result.resultedAt) {
		return (
			<span className='text-muted-foreground'>
				Resulted {formatLabTime(result.resultedAt, now)}
				<span className='sr-only'>, collection time not recorded</span>
			</span>
		);
	}
	return <span className='text-muted-foreground'>--</span>;
}

/**
 * Status: Final, Preliminary, Pending, Corrected (what was first reported in its tooltip, on hover or focus), Cancelled
 * (why, the same way).
 */
function StatusCell({ result }: { result: LabResult }) {
	const status = result.status ?? "resulted";
	if (status === "none") return <span className='text-muted-foreground'>--</span>;
	const details =
		status === "corrected" && result.original
			? `First reported ${result.original}`
			: status === "cancelled" && result.reason
				? result.reason
				: undefined;
	if (!details) return <>{statusWords[status]}</>;
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				{/* Above the row's hit area, so hover and focus reach it. */}
				<span
					tabIndex={0}
					className='relative z-10 -mx-1 rounded-sm px-1 underline decoration-border-defined decoration-dotted underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring'
				>
					{statusWords[status]}
					<span className='sr-only'>, {details}</span>
				</span>
			</TooltipTrigger>
			<TooltipContent side='top' className='max-w-64'>
				{details}
			</TooltipContent>
		</Tooltip>
	);
}

/* -------------------------------------------------------------------------- */
/* Sorting                                                                    */
/* -------------------------------------------------------------------------- */

type SortColumn = "test" | "result" | "previous" | "change" | "collected" | "status";

// Tests don't share a unit, so their values never compare: Result and Change sort by what they mean, as their colors
// read (the worst first), Previous by when it was taken.
const flagOrder: LabResultFlag[] = ["critical", "high", "low"];
/** What can still change first. */
const statusOrder: LabResultStatus[] = ["pending", "preliminary", "corrected", "resulted", "cancelled"];

const timeOf = (iso: string | undefined) => (iso ? Date.parse(iso) : undefined);

/** What each column sorts by. Nothing in the column (`undefined`): last both ways. */
const sortKeys: Record<SortColumn, (result: LabResult) => SortKey> = {
	test: (result) => result.name,
	result: (result) => (hasResult(result) ? (result.flag ? flagOrder.indexOf(result.flag) : flagOrder.length) : undefined),
	previous: (result) => timeOf(result.previous?.at),
	change: (result) => {
		const change = labResultChange(result);
		if (!change?.comparable) return undefined;
		return change.worse ? 0 : change.better ? 1 : 2;
	},
	collected: (result) => timeOf(result.collectedAt ?? (hasResult(result) ? result.resultedAt : undefined)),
	status: (result) => (result.status === "none" ? undefined : statusOrder.indexOf(result.status ?? "resulted")),
};

/* -------------------------------------------------------------------------- */
/* LabResultsTable                                                            */
/* -------------------------------------------------------------------------- */

type OptionalColumn = "collected" | "change" | "status" | "previous";

// The container width (px) each optional column needs, so a narrow column drops Previous first, then Status, Change and
// Collected; the test, its result and the menu always show. Picked in JS, not with CSS, so a panel's heading row spans
// exactly the columns shown (a hidden cell still counts in `colSpan`, and a fixed table turns the extra into columns).
const columnMinWidths: Record<OptionalColumn, number> = { collected: 480, change: 576, status: 768, previous: 960 };
/** Test is Figma's 300px from 1024px wide, 30% of the table from 768px, 40% under it (its range needs the room). */
const testWidth = (width: number | null) => (width === null || width >= 1024 ? "w-75" : width >= 768 ? "w-[30%]" : "w-[40%]");

/** The element's width, following its resizes; `null` until measured (the server's render shows every column). */
function useWidth(ref: React.RefObject<HTMLElement | null>) {
	const [width, setWidth] = React.useState<number | null>(null);
	React.useLayoutEffect(() => {
		const element = ref.current;
		if (!element || typeof ResizeObserver === "undefined") return;
		setWidth(element.getBoundingClientRect().width);
		const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
		observer.observe(element);
		return () => observer.disconnect();
	}, [ref]);
	return width;
}

/** Which optional columns show at a width, and the Test column's width class. `null` (not measured yet): all of them. */
function labResultsTableColumns(width: number | null) {
	const shows = (column: OptionalColumn) => width === null || width >= columnMinWidths[column];
	return {
		previous: shows("previous"),
		change: shows("change"),
		collected: shows("collected"),
		status: shows("status"),
		/** The Test column's width class. */
		testClassName: testWidth(width),
	};
}

/**
 * LabResultsTable's columns for an element's width, following its resizes: for a table that lines up under the grid
 * (Intercept Live's Microbiology), so both drop the same columns at the same widths.
 */
function useLabResultsTableColumns(ref: React.RefObject<HTMLElement | null>) {
	return labResultsTableColumns(useWidth(ref));
}

/** The table's rows while they sort: a result with its group. */
type Entry = { result: LabResult; group: LabResultGroup };
const entryKeys = Object.fromEntries(
	Object.entries(sortKeys).map(([column, key]) => [column, (entry: Entry) => key(entry.result)]),
) as Record<SortColumn, (entry: Entry) => SortKey>;

type LabResultsTableProps = Omit<React.ComponentProps<"div">, "children"> & {
	/** The results, by panel, in the order to show. Each panel is a row group headed by its name. */
	groups: LabResultGroup[];
	/** What the page adds to each row: its toggle, mark and menu. */
	rowOf?: (result: LabResult, group: LabResultGroup) => LabResultsTableRow | undefined;
	/**
	 * With it, the "…" menu ends with Copy result, which puts the result on the clipboard as one line, then calls it (e.g.
	 * to show a toast). The "…" column shows only with it or a row's `actions`: without either the table is read only.
	 */
	onCopyResult?: (text: string, result: LabResult) => void;
	/**
	 * A GridSection over each group with its name (default `true`; intercept.ds `labs-results-grid-with-sections`). `false` runs the groups together, e.g. when a filter
	 * outside the table already names them (the Labs tab's chips).
	 */
	groupHeadings?: boolean;
	/**
	 * Every heading sorts, in a loop: a first click sorts by the column (Result: critical, high, low, then in range; Change:
	 * further out of range first; Previous and Collected: the latest), the second reverses it, the third goes back to
	 * the order given. Each group sorts inside itself; with `groupHeadings` off, the whole table sorts as one list.
	 * @default false
	 */
	sortable?: boolean;
	/**
	 * Read by screen readers over the table.
	 * @default "Lab results by group"
	 */
	caption?: string;
	/**
	 * The "…" button's name, before the test's: "More actions, Lactate".
	 * @default "More actions"
	 */
	moreLabel?: string;
	/**
	 * Copy result's label in the "…" menu. Only with `onCopyResult`.
	 * @default "Copy result"
	 */
	copyLabel?: string;
};

/**
 * Lab results as a grid: Test (its range on the right), Result (its flag in words), Previous (and when), Change,
 * Collected and Status, each sortable with `sortable`, then a "…" menu per row when the page gives it items (`rowOf`'s `actions`, `onCopyResult`);
 * without them it's read only. Columns after the first have rules between them; Previous, Status, then Change and
 * Collected hide on a narrow container, never the test or its result. Times update each minute. For one result on its
 * own (a key labs panel), use LabTile; for a lab's values as a line over time beside the vitals, TimelineGrid; for an
 * imaging or diagnostic report, ImagingRow; for any other data, Table.
 *
 * Figma: [intercept.ds › labs-results-grid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1757-17347)
 */
function LabResultsTable({
	groups: given,
	rowOf,
	onCopyResult,
	groupHeadings = true,
	sortable = false,
	caption = "Lab results by group",
	moreLabel = "More actions",
	copyLabel = "Copy result",
	className,
	...props
}: LabResultsTableProps) {
	const now = useCurrentMinute();
	const { sort, sortHead, sortRows } = useTableSort<SortColumn>({ first: { previous: "descending", collected: "descending" } });
	// Each result keeps the group it came from, for `rowOf`: without headings, a sort runs across the groups.
	const entries = given.map((group) => ({ name: group.name, rows: group.results.map((result) => ({ result, group })) }));
	const sections = (sort && !groupHeadings ? [{ name: "", rows: entries.flatMap((entry) => entry.rows) }] : entries).map((section) => ({
		name: section.name,
		rows: sortRows(section.rows, entryKeys).map(({ result, group }) => ({ result, group, row: rowOf?.(result, group) })),
	}));
	const rows = sections.flatMap((section) => section.rows.map(({ row }) => row));
	// The mark's slot is kept on every row once one row has a mark or a toggle, so every name starts at the same place.
	const markers = rows.some((row) => !!row?.marker || !!row?.onToggle);
	const ref = React.useRef<HTMLDivElement>(null);
	const width = useWidth(ref);
	const { testClassName, ...visible } = labResultsTableColumns(width);
	// The "…" column, Figma's, shows only when some row has something in its menu.
	const menu = !!onCopyResult || rows.some((row) => !!row?.actions?.length);
	const columns = 2 + (menu ? 1 : 0) + Object.values(visible).filter(Boolean).length;

	const copy = (result: LabResult) => {
		const text = formatLabResult(result, now);
		void navigator.clipboard?.writeText(text).then(
			() => onCopyResult?.(text, result),
			() => undefined,
		);
	};

	const heading = (column: SortColumn, label: string, className: string) =>
		sortable ? (
			<TableSortHead scope='col' className={className} {...sortHead(column)}>
				{label}
			</TableSortHead>
		) : (
			<TableHead scope='col' className={className}>
				{label}
			</TableHead>
		);

	return (
		<div ref={ref} data-slot='lab-results-table' className={cn("min-w-0", className)} {...props}>
			<TooltipProvider>
				{/* Cells 8px from the row's edges (Table `sm`'s, every data grid's; Dec 3, 2026), the header 34px, rows 40px. */}
				<Table size='sm' className='table-fixed [--table-head-h:2.125rem] [--table-head-py:0]'>
					<TableCaption className='sr-only'>{caption}</TableCaption>
					<TableHeader variant='flat'>
						<TableRow className='hover:bg-transparent'>
							{heading("test", "Test", cn(testClassName, head))}
							{heading("result", "Result", headRuled)}
							{visible.previous ? heading("previous", "Previous", headRuled) : null}
							{visible.change ? heading("change", "Change", headRuled) : null}
							{visible.collected ? heading("collected", "Collected", headRuled) : null}
							{visible.status ? heading("status", "Status", headRuled) : null}
							{menu ? (
								<TableHead scope='col' className='w-11 pl-2 last:pr-2'>
									<span className='sr-only'>Actions</span>
								</TableHead>
							) : null}
						</TableRow>
					</TableHeader>
					{sections.map((section) => (
						<TableBody key={section.name}>
							{groupHeadings && section.name ? (
								// A grid section (intercept.ds `labs-results-grid-with-sections` `1760:1555`): a 24px band with the
								// group's name, across every column.
								<TableRow className='hover:bg-transparent'>
									<GridSection asChild>
										<th scope='rowgroup' colSpan={columns}>
											{section.name}
										</th>
									</GridSection>
								</TableRow>
							) : null}
							{section.rows.map(({ result, group, row }) => (
								<LabResultRow
									key={`${group.name}-${result.name}`}
									result={result}
									row={row}
									now={now}
									markers={markers}
									visible={visible}
									moreLabel={moreLabel}
									copyLabel={copyLabel}
									onCopy={onCopyResult ? () => copy(result) : undefined}
									menu={menu}
								/>
							))}
						</TableBody>
					))}
				</Table>
			</TooltipProvider>
		</div>
	);
}

function LabResultRow({
	result,
	row,
	now,
	markers,
	visible,
	moreLabel,
	copyLabel,
	onCopy,
	menu,
}: {
	result: LabResult;
	row?: LabResultsTableRow;
	now: number | null;
	markers: boolean;
	visible: Record<OptionalColumn, boolean>;
	moreLabel: string;
	copyLabel: string;
	onCopy?: () => void;
	menu: boolean;
}) {
	const flag = result.flag ? labTileFlags[result.flag] : undefined;
	const status = result.status ?? "resulted";
	const toggle = row?.onToggle;
	const interactive = !!toggle && !row?.toggleDisabled;
	const range = result.range ? `${result.range}${result.unit ? ` ${result.unit}` : ""}` : undefined;

	return (
		<TableRow
			data-state={row?.pressed ? "selected" : undefined}
			className={cn("group/row relative", interactive ? "cursor-pointer" : "hover:bg-transparent")}
		>
			<TableCell>
				<span className='flex items-center justify-between gap-3'>
					<span className='flex max-w-full shrink-0 items-center gap-2'>
						{markers ? <span className='flex w-4 shrink-0 justify-center'>{row?.marker}</span> : null}
						{toggle ? (
							// Its hit area covers the row (`after:inset-0`), so a click anywhere on it toggles; the menu and
							// Status's details sit above it.
							<button
								type='button'
								aria-pressed={!!row?.pressed}
								aria-label={row?.toggleLabel ? `${result.name}, ${row.toggleLabel}` : result.name}
								disabled={row?.toggleDisabled}
								title={row?.toggleHint}
								onClick={toggle}
								className="cursor-pointer truncate text-left outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset disabled:cursor-default"
							>
								{result.name}
							</button>
						) : (
							<span className='truncate'>{result.name}</span>
						)}
					</span>
					{range ? (
						<span className='min-w-0 truncate text-xs font-normal text-muted-foreground tabular-nums'>
							<span className='sr-only'>Range </span>
							{range}
						</span>
					) : null}
				</span>
			</TableCell>
			<TableCell className={cn(ruled, hasResult(result) && result.flag && flagTints[result.flag])}>
				{hasResult(result) ? (
					<span className={cn("flex items-center justify-between gap-3", flag?.className)}>
						{/* A flagged value semibold, in range regular (intercept.ds `lab-results-grid-row`, Dec 3, 2026; medium before); the flag word regular. */}
						<span className={cn("tabular-nums", result.flag && "font-semibold")}>
							{result.value}
							{result.unit ? ` ${result.unit}` : null}
						</span>
						{result.flag ? <span>{flagWords[result.flag]}</span> : null}
					</span>
				) : (
					<span className='text-muted-foreground'>{status === "none" ? "No result in 24 h" : status === "cancelled" ? "Cancelled" : "Pending"}</span>
				)}
			</TableCell>
			{visible.previous ? (
				<TableCell className={ruled}>
					<PreviousCell result={result} now={now} />
				</TableCell>
			) : null}
			{visible.change ? (
				<TableCell className={ruled}>
					<ChangeCell result={result} />
				</TableCell>
			) : null}
			{visible.collected ? (
				<TableCell className={cn("truncate tabular-nums", ruled)}>
					<CollectedCell result={result} now={now} />
				</TableCell>
			) : null}
			{visible.status ? (
				<TableCell className={ruled}>
					<StatusCell result={result} />
				</TableCell>
			) : null}
			{menu ? (
				<TableCell className='pl-2 last:pr-2'>
					{row?.actions?.length || onCopy ? (
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant='ghost'
									size='icon-xs'
									aria-label={`${moreLabel}, ${result.name}`}
									className='relative z-10 size-7 rounded-input text-icon-subtle [&_svg:not([class*="size-"])]:size-3.5'
								>
									<EllipsisIcon />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align='end'>
								{row?.actions?.map((action) => (
									<DropdownMenuItem key={action.label} disabled={action.disabled} onSelect={action.onSelect}>
										{action.icon}
										{action.label}
									</DropdownMenuItem>
								))}
								{row?.actions?.length && onCopy ? <DropdownMenuSeparator /> : null}
								{onCopy ? (
									<DropdownMenuItem onSelect={onCopy}>
										<CopyIcon />
										{copyLabel}
									</DropdownMenuItem>
								) : null}
							</DropdownMenuContent>
						</DropdownMenu>
					) : null}
				</TableCell>
			) : null}
		</TableRow>
	);
}

export {
	labResultsTableColumns,
	useLabResultsTableColumns,
	formatLabResult,
	formatLabTime,
	LabResultsTable,
	labResultChange,
	parseLabRange,
	type LabResult,
	type LabResultChange,
	type LabResultFlag,
	type LabResultGroup,
	type LabResultsTableAction,
	type LabResultsTableProps,
	type LabResultsTableRow,
	type LabResultStatus,
};
