import * as React from "react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { expandVariants, fadeVariants, useExpandClip, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { PatientLab, PatientRecord } from "./patient-details";
import type { ChartResult, ChartResultPanel } from "./sections/chart-section";
import type { LabTrendPoint, PatientLabTrends } from "./sections/lab-trends";

// The lab tiles' grid, shared by the Overview's clinical findings and the Labs tab (Nov 30, 2026, user's calls), so the
// two never drift apart: one full row of six, then Show more (n) / Show less for the rest, and the tiles' data worked
// out the same way (the previous result from the trend history when the result lacks it, the previous result's flag
// for "back in range").

/** The key-lab grid's columns, as the room allows: two, three, four, then six to a row. */
const keyLabsGrid = "grid grid-cols-2 gap-2 @min-[36rem]:grid-cols-3 @min-[60rem]:grid-cols-4 @min-[80rem]:grid-cols-6";

/** Six tiles to a row at the widest grid. */
const tilesPerRow = 6;

/**
 * How many tiles show before Show more: every pinned tile (the key labs, and the Overview's findings), then other
 * results until the last row is full, at least one row of six.
 */
const tilesShown = (pinned: number) => Math.max(tilesPerRow, Math.ceil(pinned / tilesPerRow) * tilesPerRow);

/**
 * A key lab with the lab's flag for its previous result, from the chart's result of the same name when it's the same
 * earlier value, so a tile can tell a result back in range (green) from one that was always in range (Nov 30, 2026).
 */
function withPreviousFlag(lab: PatientLab, panels: ChartResultPanel[] | undefined): PatientLab {
	if (!lab.previous || lab.previous.flag) return lab;
	const result = panels?.flatMap((panel) => panel.results).find((item) => item.name === lab.name);
	const flag = result?.previous?.value === lab.previous.value ? result.previous.flag : undefined;
	return flag ? { ...lab, previous: { ...lab.previous, flag } } : lab;
}

/** A chart result as a lab tile: its value, unit, flag, when it resulted and the one before; pending shows as pending. */
function labFromResult(result: ChartResult): PatientLab {
	const pending = result.status === "pending";
	return {
		name: result.name,
		value: pending ? undefined : result.value,
		unit: result.unit,
		flag: result.flag,
		resultedAt: pending ? undefined : result.resultedAt,
		previous: result.previous ? { value: result.previous.value, at: result.previous.at, flag: result.previous.flag } : undefined,
		collectedAt: pending ? result.collectedAt : undefined,
	};
}

/**
 * Every tile has the same bottom line (Nov 30, 2026, user's call: "standardize… the line trend at the bottom"): the
 * change from the result before, which Lab trends' history holds when the result itself doesn't carry it (the Show test
 * list reads it there too). Without one anywhere, the tile says "No earlier result" (`labTileNote`).
 */
function withPrevious(lab: PatientLab, history: LabTrendPoint[] | undefined, collectedAt: string | undefined): PatientLab {
	if (lab.previous || lab.value === undefined) return lab;
	const latest = Date.parse(collectedAt ?? lab.resultedAt ?? "");
	const before = (history ?? [])
		.filter((point) => Date.parse(point.at) < latest)
		.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
	return before ? { ...lab, previous: { value: before.value, at: before.resultedAt ?? before.at, flag: before.flag } } : lab;
}

/**
 * The lab tiles (Nov 30, 2026, user's call: "at least 6, fill the row"): the record's key labs (PDO-025), then the
 * chart's other results: flagged ones first (critical, then high or low), then the rest in panel order. A result with
 * nothing in the window (`none`) or a cancelled test isn't a tile. Each takes its previous result, and that result's flag, from the chart or
 * the history.
 */
function labTiles(
	keyLabs: PatientLab[],
	panels: ChartResultPanel[],
	trends: PatientLabTrends | undefined,
): { key: PatientLab[]; others: PatientLab[] } {
	const keyNames = new Set(keyLabs.map((lab) => lab.name));
	const results = panels.flatMap((panel) => panel.results);
	const rest = results.filter((result) => !keyNames.has(result.name) && result.status !== "none" && result.status !== "cancelled");
	const rank = (result: ChartResult) => (result.flag === "critical" ? 0 : result.flag ? 1 : 2);
	const ordered = rest.map((result, index) => ({ result, index })).sort((a, b) => rank(a.result) - rank(b.result) || a.index - b.index);
	// A key lab's time is the chart result's collection time when it has one, so the history's earlier draws compare.
	const collected = new Map(results.map((result) => [result.name, result.collectedAt]));
	const complete = (lab: PatientLab) => withPrevious(lab, trends?.history?.[lab.name], collected.get(lab.name));
	return {
		key: keyLabs.map((lab) => complete(withPreviousFlag(lab, panels))),
		others: ordered.map(({ result }) => complete(labFromResult(result))),
	};
}

/** The tiles of a record: its key labs and other results, for the Overview and the Labs tab. */
function recordLabTiles(record: PatientRecord | undefined) {
	return labTiles(record?.labs ?? [], record?.chart?.panels ?? [], record?.labTrends);
}

/** A resulted lab with no earlier result says so, so every tile has a bottom line. */
const labTileNote = (lab: PatientLab) => (lab.value !== undefined && !lab.previous ? "No earlier result" : undefined);

/**
 * A grid of tiles: the `pinned` first ones always (the key labs, the Overview's findings) and other ones until the last
 * row is full (`tilesShown`), then **Show more (n)** at the bottom left (a text link, user's call) opening the rest under
 * them (Expand; a fade under reduced motion), **Show less** closing them; `aside` sits on the right of that row, 28px tall and 12px under the tiles, as Figma's (Dec 3, 2026). `items`
 * are the grid's `li`s, in order.
 */
function TileGrid({
	label,
	items,
	pinned = 0,
	moreLabel = "More labs",
	aside,
}: {
	label: string;
	items: React.ReactNode[];
	/** How many of the first items always show. */
	pinned?: number;
	moreLabel?: string;
	/** On the right of Show more's row, under the tiles: the Labs tab's Shift hint (Dec 3, 2026). */
	aside?: React.ReactNode;
}) {
	const shown = tilesShown(pinned);
	const [open, setOpen] = React.useState(false);
	const clip = useExpandClip();
	const { prefersReducedMotion } = useMotionPreference();
	const moreId = React.useId();
	if (!items.length) return null;
	return (
		<section aria-label={label} className='flex flex-col items-start'>
			<ul className={cn(keyLabsGrid, "w-full")}>{items.slice(0, shown)}</ul>
			<AnimatePresence initial={false}>
				{open ? (
					<motion.div
						key='more'
						id={moreId}
						{...clip}
						variants={prefersReducedMotion ? fadeVariants : expandVariants}
						initial='initial'
						animate='animate'
						exit='exit'
						className='w-full'
					>
						{/* The grid's 8px gap above, inside the part that opens, so it opens and closes with it. */}
						<ul aria-label={moreLabel} className={cn(keyLabsGrid, "pt-2")}>
							{items.slice(shown)}
						</ul>
					</motion.div>
				) : null}
			</AnimatePresence>
			{items.length > shown || aside ? (
				<div className='mt-3 flex min-h-7 w-full flex-wrap items-center gap-x-4 gap-y-1'>
					{items.length > shown ? (
						<Button
							variant='link'
							size='xs'
							className='px-0 text-sm'
							aria-expanded={open}
							aria-controls={moreId}
							onClick={() => setOpen((value) => !value)}
						>
							{open ? "Show less" : `Show more (${items.length - shown})`}
						</Button>
					) : null}
					{aside ? <div className='ml-auto'>{aside}</div> : null}
				</div>
			) : null}
		</section>
	);
}

export { keyLabsGrid, labTileNote, labTiles, recordLabTiles, TileGrid, tilesShown, withPreviousFlag };
