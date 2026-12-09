import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { formatDayLabel, formatRelativeDate } from "@/lib/relative-date";
import { cn } from "@/lib/utils";

// A flagged result tints the whole tile, so an abnormal lab stands out in a grid of them; the flag is also a letter and
// a screen-reader word, never color alone (PRD Patient details PD-040). Small text uses each severity's `prominent`
// step: the base severity colors are under 4.5:1 at 12px on the tinted fills (DESIGN.md "LabTile").
const labTileVariants = cva("flex min-w-0 flex-col gap-1 rounded-lg px-3 py-2.5", {
	variants: {
		flag: {
			none: "bg-background-subtle",
			high: "bg-severity-high-subtle",
			low: "bg-severity-low-subtle",
			critical: "bg-severity-critical-subtle",
		},
	},
	defaultVariants: { flag: "none" },
});

type LabTileFlag = NonNullable<VariantProps<typeof labTileVariants>["flag"]>;

// A tile that opens something darkens one step in its own tone on hover (Nov 30, 2026, user's call), as the flat
// buttons do. Pressed has no look of its own (Dec 3, 2026, user's call). Full class names, so Tailwind sees them.
const hoverFills: Record<LabTileFlag, string> = {
	none: "has-[>button:hover]:bg-neutral-muted",
	high: "has-[>button:hover]:bg-severity-high-muted",
	low: "has-[>button:hover]:bg-severity-low-muted",
	critical: "has-[>button:hover]:bg-severity-critical-muted",
};

/** Each flag's letter, its words for screen readers and its color: LabTile's, for any place that shows a lab result's flag. */
const flags: Record<Exclude<LabTileFlag, "none">, { letter: string; label: string; className: string }> = {
	high: { letter: "H", label: "High", className: "text-severity-high-prominent" },
	low: { letter: "L", label: "Low", className: "text-severity-low-prominent" },
	critical: { letter: "C", label: "Critical", className: "text-severity-critical-prominent" },
};

/** "8:10 AM" in the user's locale. */
const formatTime = (iso: string) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/**
 * When the previous result was taken, with its day when it isn't today (Nov 30, 2026: "at 5:02 AM" alone read as this
 * morning for a result from the day before, minutes before the new one): "at 5:02 AM", "yesterday at 5:02 AM",
 * "Nov 28 at 5:02 AM". Days by the calendar, as every day heading in the app (`formatDayLabel`).
 */
function formatPreviousAt(iso: string, now: number | null) {
	const time = `at ${formatTime(iso)}`;
	if (now === null) return time;
	const day = formatDayLabel(iso, now);
	if (day === "Today") return time;
	if (day === "Yesterday") return `yesterday ${time}`;
	return `${new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(iso))} ${time}`;
}

/** Digits after the decimal point, so "+0.5" keeps the results' own precision. */
const decimals = (value: string) => value.match(/\.(\d+)/)?.[1].length ?? 0;

/**
 * The change since the previous result: an arrow, a word and the amount with its sign ("+0.5", "−12"), at the
 * results' precision. Nothing when either value isn't a number or they're equal.
 */
function direction(value: string, previous: string) {
	const delta = Number.parseFloat(value) - Number.parseFloat(previous);
	if (Number.isNaN(delta) || delta === 0) return undefined;
	const amount = Math.abs(delta).toFixed(Math.max(decimals(value), decimals(previous)));
	return delta > 0 ? { arrow: "▲", label: "Up", amount: `+${amount}` } : { arrow: "▼", label: "Down", amount: `−${amount}` };
}

type LabTileProps = Omit<React.ComponentProps<"div">, "children"> & {
		/**
		 * The result against its range: `none` in range, `high`, `low` or `critical`, which tint the tile and show H, L or
		 * C with a word for screen readers. Ignored while pending (no `value`).
		 * @default "none"
		 */
		flag?: LabTileFlag | null;
		/** The lab, e.g. "Lactate". */
		name: string;
		/**
		 * The result as written by the lab, e.g. "4.1". Without it the lab is pending: "--", and `unit`, `flag`, `resultedAt`,
		 * `previous` and `note` don't show.
		 */
		value?: string;
		/** e.g. "mmol/L". */
		unit?: string;
		/** When it resulted, ISO 8601: "43 min ago" at the top right, updated each minute. */
		resultedAt?: string;
		/**
		 * The result before this one: "▲ +0.5 · Was 2.2 at 2:43 AM". With the lab's `flag` for it, a result back in range
		 * after a flagged one shows its change in green (Nov 30, 2026).
		 */
		previous?: { value: string; at: string; flag?: Exclude<LabTileFlag, "none"> };
		/** When a pending lab was collected, ISO 8601: "Collected 7:23 AM". Only while pending (no `value`). */
		collectedAt?: string;
		/**
		 * The top right in place of the result's age, e.g. a vital's context: "Nitro stops < 110", "Since 8:03 AM", or a stale
		 * "2 h old" in red. Lets the tile show a finding that isn't a lab.
		 */
		meta?: React.ReactNode;
		/**
		 * The bottom line when there's no previous result, e.g. "Charted · Normal", "IPAP/EPAP · FiO₂". Not shown with
		 * `previous`, nor while pending.
		 */
		note?: React.ReactNode;
		/**
		 * Makes the whole tile one button, e.g. to open the lab's trend (Nov 25, 2026): its fill a step darker on hover
		 * (Nov 30, 2026; a 2px ring until then), the focus ring on keyboard focus. Named "{name}, {openLabel}". Gets the
		 * click, so a page can read its modifier keys (Patient details' Labs tab: Shift+click compares).
		 */
		onOpen?: (event: React.MouseEvent<HTMLButtonElement>) => void;
		/** What `onOpen` does, read after the lab's name: "view trend" by default. */
		openLabel?: string;
		/**
		 * With `onOpen`, makes the tile a toggle (Nov 25, 2026): `aria-pressed`, for screen readers. No look of its own
		 * (Dec 3, 2026, user's call; a 2px `foreground` ring until then): the page shows what it selects. Patient details'
		 * Labs tab: pressed while Lab trends shows that lab.
		 */
		pressed?: boolean;
	};

/**
 * One lab result: its name and age, the value with its unit and flag, and the change since the previous result
 * ("▲ +0.5 · Was 2.2 at 2:43 AM"). A pending lab (no `value`) shows "--" and when it was collected, and none of a
 * result's parts. It should sit in a list item (`<li>`), so screen readers count the results; a grid of them makes a key
 * labs panel. For many results as rows, with their ranges and status, use LabResultsTable.
 *
 * Figma: [intercept.ds › lab-tile](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1405-43)
 */
function LabTile({
	className,
	flag = "none",
	name,
	value,
	unit,
	resultedAt,
	previous,
	collectedAt,
	meta,
	note,
	onOpen,
	openLabel = "view trend",
	pressed,
	...props
}: LabTileProps) {
	const now = useCurrentMinute();
	const pending = value === undefined;
	// The change line's color: a flagged result's own (H, L, C); an in-range result after a flagged one is improving,
	// back in range, in green (Nov 30, 2026, user's call); in range before and now, muted. Color never means the
	// direction alone: a falling high result is still the high color.
	const tone = !pending && flag && flag !== "none" ? flags[flag] : undefined;
	const backInRange = !pending && !tone && Boolean(previous?.flag);
	const changeClassName = tone?.className ?? (backInRange ? "text-success-prominent" : undefined);
	const change = !pending && previous ? direction(value, previous.value) : undefined;
	const resulted = !pending && resultedAt && now !== null ? formatRelativeDate(resultedAt, now) : undefined;

	return (
		<div
			data-slot='lab-tile'
			data-flag={pending ? "none" : flag}
			data-state={pending ? "pending" : "resulted"}
			data-trend={backInRange ? "back-in-range" : undefined}
			className={cn(
				labTileVariants({ flag: pending ? "none" : flag }),
				onOpen && ["relative transition-colors duration-160 ease-out motion-reduce:transition-none", hoverFills[pending ? "none" : (flag ?? "none")]],
				// Back in range tints the tile green too, as a flag tints it (Nov 30, 2026, user's call), a step darker on hover.
				backInRange && ["bg-success-subtle", onOpen && "has-[>button:hover]:bg-success-muted"],
				className,
			)}
			{...props}
		>
			{onOpen ? (
				// Over the whole tile, so every part of it is the click target; the tile's text stays readable as text.
				<button
					type='button'
					aria-label={`${name}, ${openLabel}`}
					aria-pressed={pressed}
					onClick={onOpen}
					className={cn(
						"absolute inset-0 cursor-pointer rounded-[inherit] transition-shadow duration-160 ease-out outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transition-none",
					)}
				/>
			) : null}
			<div className='flex flex-col'>
				<div className='flex items-baseline gap-2'>
					<span className='min-w-0 flex-1 truncate text-base font-semibold text-foreground'>{name}</span>
					{meta ? (
						<span className='shrink-0 text-xs text-muted-foreground'>{meta}</span>
					) : resulted ? (
						<time dateTime={resultedAt} title={resulted.title} className='shrink-0 text-xs text-muted-foreground'>
							{resulted.label}
						</time>
					) : null}
				</div>
				{pending ? (
					<span className='font-display text-2xl font-semibold text-muted-foreground'>
						<span aria-hidden='true'>--</span>
						<span className='sr-only'>Pending</span>
					</span>
				) : (
					<div className='flex items-baseline gap-1'>
						<span
							className={cn(
								"font-display text-2xl font-semibold tabular-nums",
								flag === "critical" ? "text-severity-critical" : "text-foreground",
							)}
						>
							{value}
						</span>
						<span className='min-w-0 flex-1 truncate text-xs text-muted-foreground'>{unit}</span>
						{tone ? (
							<span className={cn("shrink-0 text-xs font-bold", tone.className)}>
								<span aria-hidden='true'>{tone.letter}</span>
								<span className='sr-only'>{tone.label}</span>
							</span>
						) : null}
					</div>
				)}
			</div>
			{pending ? (
				<span className='text-xs text-foreground'>
					{collectedAt ? `Collected ${formatTime(collectedAt)}` : "Not resulted yet"}
				</span>
			) : previous ? (
				<span className='text-xs text-muted-foreground'>
					{/* The arrow and the amount take the flag's color; an in-range lab's change stays muted, so color always
					    means out of range. */}
					{change ? (
						<>
							<span className={changeClassName}>
								<span aria-hidden='true'>{change.arrow} </span>
								<span className='sr-only'>{backInRange ? `${change.label}, back in range, ` : `${change.label} `}</span>
								<span className='font-bold'>{change.amount}</span>
							</span>
							<span className='text-foreground'> · </span>
						</>
					) : null}
					<span className='text-foreground'>Was {previous.value}</span> {formatPreviousAt(previous.at, now)}
				</span>
			) : note ? (
				<span className='text-xs text-foreground'>{note}</span>
			) : null}
		</div>
	);
}

export { LabTile, flags as labTileFlags, labTileVariants, type LabTileFlag, type LabTileProps };
