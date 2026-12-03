import * as React from "react";

import { Button } from "@/components/buttons/button";
import { labTileFlags } from "@/components/data-display/lab-tile";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/data-display/table";
import { timelineLimitTones } from "@/components/data-display/timeline-grid";
import { Checkbox } from "@/components/forms/checkbox";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { cn } from "@/lib/utils";

import { SegmentedToggle } from "../../monitoring/view-controls";
import { KeyboardKey } from "../../shared/keyboard-key";
import { formatDateTime, formatTime } from "../section-parts";
import { isActiveProblem, type ChartResult, type ChartResultFlag, type PatientChart } from "./chart-section";

// Lab trends (PRD Patient details — Labs; Intercept-Live `320:9153`, Nov 25, 2026; an exploration until then, its
// artifact in explorations/index.md): one card under the Labs tab's key labs, the chart of the picked tests, in Actual
// values or Relative change, and under it a legend of the suggested tests, each a toggle that shows or hides its line
// (shadcn's chart legend), every test with a numeric result in it; Shift+click compares tests in other units.
//
// Data integrity: only resulted numeric values are points (pending, cancelled and qualitative results never are); a
// point's flag is the lab's own, never worked out here; relative change is measured from a test's first result in the
// window and never from a zero or negative one; lines join real results only.

type LabTrendPoint = { at: string; value: string; resultedAt?: string; flag?: ChartResultFlag; note?: string };
type LabTrendBaseline = { value: number; label: string };
type LabTrendEvent = { id: string; at: string; label: string };
type PatientLabTrends = {
	history?: Record<string, LabTrendPoint[]>;
	baselines?: Record<string, LabTrendBaseline>;
	events?: LabTrendEvent[];
};
/**
 * `show` charts the test alone (an Overview key lab), `toggle` adds or removes it from the tiles' view (a Labs key lab;
 * the last one off puts back what was shown before), `add` adds it, `pick` does what clicking the test in the legend
 * does (a Results row): a drawn test is unselected, a selected one not drawn is charted, any other is selected.
 */
/**
 * What a page asks of Lab trends: a test to show, toggle, add, pick or compare; `actual`, out of relative change to the
 * tests' own units on one scale (the picks stay); or `default`, back to the default view (the suggested tests and their
 * opening mode; the range stays, it's the clinician's). `id` makes each request new.
 */
type LabTrendsRequest =
	| { test: string; action: "show" | "toggle" | "add" | "pick" | "compare"; id: number }
	| { action: "actual"; id: number }
	| { action: "default"; id: number };

/** One test Lab trends has selected: its line's color and dash, and whether the chart draws it now (Actual values draws one unit). */
type LabTrendsSelection = { name: string; style: SeriesStyle; drawn: boolean };

/** Which tests follow which kind of problem, for the first pick. ⚠️ Proposed, for clinical review. */
const labTrendProfiles: { id: string; label: string; match: RegExp; tests: string[] }[] = [
	{
		id: "sepsis",
		label: "sepsis",
		match: /seps|septic/i,
		tests: ["Lactate", "WBC", "Procalcitonin", "Creatinine", "Platelets", "Bilirubin"],
	},
	{
		id: "dka",
		label: "DKA",
		match: /ketoacidosis|\bDKA\b/i,
		tests: ["Glucose", "Anion gap", "Bicarbonate", "Potassium", "Beta-hydroxybutyrate", "pH, venous"],
	},
	{
		id: "cardiac",
		label: "heart failure",
		match: /heart failure|cardiogenic|cardiomyopathy|STEMI|myocard/i,
		tests: ["Troponin I", "BNP", "NT-proBNP", "Lactate", "Creatinine", "Potassium", "Magnesium"],
	},
	{
		id: "kidney",
		label: "kidney injury",
		match: /kidney|renal|\bAKI\b|dialysis/i,
		tests: ["Creatinine", "BUN", "Potassium", "Bicarbonate", "eGFR"],
	},
	{
		id: "respiratory",
		label: "breathing",
		match: /ARDS|respiratory|COPD|asthma|pneumonia|influenza/i,
		tests: ["pH", "PaCO₂", "PaO₂", "HCO₃"],
	},
	{ id: "bleeding", label: "bleeding", match: /bleed|hemorrhag/i, tests: ["Hemoglobin", "Platelets", "INR", "Fibrinogen"] },
	{ id: "ecmo", label: "ECMO", match: /ECMO/i, tests: ["Hemoglobin", "Platelets", "Anti-Xa", "Fibrinogen", "LDH"] },
	{ id: "stroke", label: "stroke", match: /stroke|PRES/i, tests: ["Glucose", "Sodium", "INR", "Platelets"] },
	{ id: "sodium", label: "sodium", match: /natremia/i, tests: ["Sodium"] },
	{ id: "rhythm", label: "arrhythmia", match: /atrial fibrillation|arrhythmia/i, tests: ["Potassium", "Magnesium", "TSH"] },
	{ id: "diabetes", label: "diabetes", match: /diabetes/i, tests: ["Glucose"] },
];

// No limit on the tests on the chart (Dec 3, 2026, user's call: "auto height will resolve that"; ten at most from Nov 30,
// six before): the chart grows to fit their labels. The opening view is every suggested test: critical results, the
// problems' tests, then the other flagged results.
type TrendWindowId = "24h" | "48h" | "7d" | "30d" | "encounter";
const trendWindows: { id: TrendWindowId; label: string; minutes?: number }[] = [
	{ id: "24h", label: "24h", minutes: 24 * 60 },
	{ id: "48h", label: "48h", minutes: 48 * 60 },
	{ id: "7d", label: "7d", minutes: 7 * 24 * 60 },
	{ id: "30d", label: "30d", minutes: 30 * 24 * 60 },
	// From the hospital admission to now (Dec 3, 2026, user's call: "Since admission", was "Encounter"). The id stays,
	// so a clinician's stored pick still opens on it.
	{ id: "encounter", label: "Since admission" },
];
/**
 * The range is the clinician's preference for the day (Dec 3, 2026, user's call: "makes it the default view and then
 * change, remembers the last user selection, will reset daily"): Lab trends opens on Since admission; the last range
 * they pick stays when they open another patient and after a reload, until the day ends, then it's Since admission
 * again. (24h before a pick from Dec 1, kept with no daily reset.) Kept in the browser here, with the day it was
 * picked; an app keeps it with the user's other preferences. Storage can be missing or blocked (a private window), so
 * every read and write is guarded.
 */
const trendWindowKey = "intercept-live.lab-trends.range";
const defaultTrendWindow: TrendWindowId = "encounter";
/** Today in the clinician's time zone, "2026-12-03": a pick from another day is dropped. */
const today = () => new Date().toLocaleDateString("en-CA");
/** The last pick in this page, so moving between patients keeps it even where storage is blocked. */
let pickedTrendWindow: { id: TrendWindowId; day: string } | undefined;
function storedTrendWindow(): TrendWindowId {
	if (pickedTrendWindow) return pickedTrendWindow.day === today() ? pickedTrendWindow.id : defaultTrendWindow;
	try {
		const stored = typeof window === "undefined" ? null : window.localStorage.getItem(trendWindowKey);
		// "24h@2026-12-03"; a value without a day (kept before Dec 3, 2026) is from another day.
		const [id, day] = (stored ?? "").split("@");
		return day === today() ? (trendWindows.find((item) => item.id === id)?.id ?? defaultTrendWindow) : defaultTrendWindow;
	} catch {
		return defaultTrendWindow;
	}
}
function storeTrendWindow(id: TrendWindowId) {
	pickedTrendWindow = { id, day: today() };
	try {
		window.localStorage.setItem(trendWindowKey, `${id}@${pickedTrendWindow.day}`);
	} catch {
		// Not kept past a reload: the pick still holds across patients until then.
	}
}
type TrendMode = "actual" | "relative";
/** By the slot a test took when picked: categorical colors (never severity), plus a dash so color isn't the only cue. */
const seriesStyles: { color: string; dash?: string }[] = [
	{ color: "text-chart-1" },
	{ color: "text-chart-3" },
	{ color: "text-chart-5" },
	{ color: "text-chart-4", dash: "7 4" },
	{ color: "text-chart-2", dash: "7 4" },
	{ color: "text-foreground", dash: "2 3" },
	// Seven to ten (Nov 30, 2026): the chart's five colors again, each with a dash it doesn't have above, so every line
	// is still its own color and dash.
	{ color: "text-chart-1", dash: "7 4" },
	{ color: "text-chart-3", dash: "2 3" },
	{ color: "text-chart-5", dash: "7 4" },
	{ color: "text-chart-4", dash: "2 3" },
	// Eleven to eighteen (Dec 3, 2026, with no limit): the color and dash pairs left, so eighteen lines are all different;
	// past them the styles start over (`styleAt`).
	{ color: "text-chart-4" },
	{ color: "text-chart-2" },
	{ color: "text-chart-2", dash: "2 3" },
	{ color: "text-chart-3", dash: "7 4" },
	{ color: "text-chart-5", dash: "2 3" },
	{ color: "text-chart-1", dash: "2 3" },
	{ color: "text-foreground" },
	{ color: "text-foreground", dash: "7 4" },
];
const MINUTE = 60_000;

function parseRange(range: string | undefined): { low?: number; high?: number } | undefined {
	if (!range) return undefined;
	const between = range.match(/^\s*(-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)\s*$/);
	if (between) return { low: Number(between[1]), high: Number(between[2]) };
	const under = range.match(/^\s*under\s+(\d+(?:\.\d+)?)\s*$/i);
	if (under) return { high: Number(under[1]) };
	const over = range.match(/^\s*over\s+(\d+(?:\.\d+)?)\s*$/i);
	if (over) return { low: Number(over[1]) };
	return undefined;
}
const decimalsOf = (value: string) => value.match(/\.(\d+)/)?.[1].length ?? 0;
const toNumber = (value: string | undefined) =>
	value === undefined || !/^\s*-?[\d,]*\.?\d+\s*$/.test(value) ? Number.NaN : Number.parseFloat(value.replace(/,/g, ""));

type Point = { at: number; value: number; text: string; collectedAt?: string; resultedAt?: string; flag?: ChartResultFlag; note?: string };
type LabTest = {
	name: string;
	panel: string;
	unit?: string;
	rangeText?: string;
	range?: { low?: number; high?: number };
	points: Point[];
	baseline?: LabTrendBaseline;
	latest: ChartResult;
};

function labTests(chart: PatientChart, trends: PatientLabTrends | undefined): LabTest[] {
	const tests: LabTest[] = [];
	for (const panel of chart.panels) {
		for (const result of panel.results) {
			const points: Point[] = [];
			for (const point of trends?.history?.[result.name] ?? []) {
				const value = toNumber(point.value);
				if (Number.isNaN(value)) continue;
				points.push({
					at: Date.parse(point.at),
					value,
					text: point.value,
					collectedAt: point.at,
					resultedAt: point.resultedAt,
					flag: point.flag,
					note: point.note,
				});
			}
			const previous = toNumber(result.previous?.value);
			if (result.previous && !Number.isNaN(previous)) {
				points.push({
					at: Date.parse(result.previous.at),
					value: previous,
					text: result.previous.value,
					resultedAt: result.previous.at,
					flag: result.previous.flag,
				});
			}
			const value = toNumber(result.value);
			const resulted = result.value !== undefined && result.status !== "pending" && result.status !== "cancelled" && result.status !== "none";
			if (resulted && !Number.isNaN(value) && (result.resultedAt || result.collectedAt)) {
				points.push({
					at: Date.parse(result.collectedAt ?? result.resultedAt!),
					value,
					text: result.value!,
					collectedAt: result.collectedAt,
					resultedAt: result.resultedAt,
					flag: result.flag,
					note: result.status === "corrected" ? `Corrected${result.original ? `, first reported ${result.original}` : ""}` : undefined,
				});
			}
			if (!points.length) continue;
			points.sort((a, b) => a.at - b.at);
			tests.push({
				name: result.name,
				panel: panel.name,
				unit: result.unit,
				rangeText: result.range,
				range: parseRange(result.range),
				points,
				baseline: trends?.baselines?.[result.name],
				latest: result,
			});
		}
	}
	return tests;
}
const trendableTests = (chart: PatientChart, trends?: PatientLabTrends) => new Set(labTests(chart, trends).map((test) => test.name));

/**
 * The suggested tests, two criteria combined (Dec 3, 2026, user's call): the tests the patient's active problems call for
 * (`labTrendProfiles`) and the tests out of range now, critical first, then furthest out. `names` is their legend order:
 * critical, the problems' tests, the other flagged ones.
 */
function suggestTests(conditions: string[], tests: LabTest[]) {
	const available = new Set(tests.map((test) => test.name));
	const kinds: string[] = [];
	const problem: string[] = [];
	for (const condition of conditions) {
		for (const profile of labTrendProfiles) {
			if (!profile.match.test(condition) || kinds.includes(profile.label)) continue;
			const picked = profile.tests.filter((name) => available.has(name) && !problem.includes(name));
			if (!picked.length) continue;
			kinds.push(profile.label);
			problem.push(...picked);
		}
	}
	const flaggedTests = tests
		.filter((test) => test.points.at(-1)?.flag)
		.sort(
			(a, b) =>
				Number(b.points.at(-1)?.flag === "critical") - Number(a.points.at(-1)?.flag === "critical") || outsideBy(b) - outsideBy(a),
		);
	const critical = flaggedTests.filter((test) => test.points.at(-1)?.flag === "critical").map((test) => test.name);
	const flagged = flaggedTests.map((test) => test.name).filter((name) => !critical.includes(name));
	const names = [...new Set([...critical, ...problem, ...flagged])];
	const reasons = [kinds.length ? `Suggested for ${listWords(kinds)}` : "", critical.length || flagged.length ? "flagged now" : ""];
	return { names, problem, critical, flagged, reason: reasons.filter(Boolean).join(" · ") };
}
function outsideBy(test: LabTest) {
	const last = test.points.at(-1);
	if (!last || !test.range) return 0;
	const { low, high } = test.range;
	const span = low !== undefined && high !== undefined ? high - low : Math.abs(high ?? low ?? 1) || 1;
	if (low !== undefined && last.value < low) return (low - last.value) / span;
	if (high !== undefined && last.value > high) return (last.value - high) / span;
	return 0;
}
const listWords = (words: string[]) => (words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
/** The opening view: every suggested test, in its order. */
function defaultSelection(suggestion: ReturnType<typeof suggestTests>) {
	return suggestion.names;
}
/** The first line style no picked test uses; past the last, the styles start over (the chart has no limit). */
const freeSlot = (slots: Record<string, number>) => {
	const used = new Set(Object.values(slots));
	let slot = 0;
	while (used.has(slot)) slot++;
	return slot;
};
const styleAt = (slot: number) => seriesStyles[slot % seriesStyles.length];
/** One unit, values within 3× of each other; a test without a unit shares with none. */
function compatible(tests: LabTest[]) {
	if (tests.length < 2) return true;
	const unit = tests[0].unit;
	if (!unit || tests.some((test) => test.unit !== unit)) return false;
	const peaks = tests.map((test) => Math.max(...test.points.map((point) => Math.abs(point.value)), 0.001));
	return Math.max(...peaks) / Math.min(...peaks) <= 3;
}
function changeFrom(point: Point, before: Point | undefined) {
	if (!before) return undefined;
	const decimals = Math.max(decimalsOf(point.text), decimalsOf(before.text));
	const delta = Number((point.value - before.value).toFixed(decimals));
	if (delta === 0) return { arrow: "", words: "No change", amount: "No change", before };
	return {
		arrow: delta > 0 ? "▲" : "▼",
		words: delta > 0 ? "Up" : "Down",
		amount: `${delta > 0 ? "+" : "−"}${Math.abs(delta).toFixed(decimals)}`,
		before,
	};
}
function formatPercent(value: number) {
	const rounded = Math.abs(value) >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
	if (rounded === 0) return "0%";
	return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)}%`;
}
function niceStep(span: number, count: number) {
	const raw = span / Math.max(count, 1);
	const power = 10 ** Math.floor(Math.log10(raw || 1));
	const unit = raw / power;
	return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
}
function axis(values: number[], { floorAtZero }: { floorAtZero: boolean }) {
	if (!values.length) return { min: 0, max: 1, ticks: [0, 1], step: 1 };
	let min = Math.min(...values);
	let max = Math.max(...values);
	if (min === max) {
		min -= Math.abs(min) * 0.1 || 1;
		max += Math.abs(max) * 0.1 || 1;
	}
	const step = niceStep(max - min, 4);
	min = Math.floor(min / step) * step;
	max = Math.ceil(max / step) * step;
	if (floorAtZero && min < 0 && Math.min(...values) >= 0) min = 0;
	const ticks: number[] = [];
	for (let tick = min; tick <= max + step / 2; tick += step) ticks.push(Number(tick.toFixed(6)));
	return { min, max, ticks, step };
}
const tickLabel = (value: number, step: number) => value.toFixed(Math.max(0, -Math.floor(Math.log10(step || 1))));
const hourFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric" });
const dayFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric" });
function timeTicks(start: number, end: number) {
	const span = end - start;
	const hours = span <= 36 * 60 * MINUTE ? 6 : span <= 4 * 24 * 60 * MINUTE ? 12 : 24;
	const ticks: { at: number; label: string; day: boolean }[] = [];
	const first = new Date(start);
	first.setMinutes(0, 0, 0);
	first.setHours(Math.ceil((first.getHours() + 1) / hours) * hours);
	const every = span > 10 * 24 * 60 * MINUTE ? 2 : 1;
	for (let at = first.getTime(), index = 0; at <= end; at += hours * 60 * MINUTE, index++) {
		const date = new Date(at);
		const midnight = date.getHours() === 0;
		if (hours === 24 && index % every) continue;
		ticks.push({ at, label: midnight ? dayFormat.format(date) : hourFormat.format(date), day: midnight });
	}
	return ticks;
}

type SeriesStyle = (typeof seriesStyles)[number];
type Series = {
	test: LabTest;
	style: SeriesStyle;
	points: (Point & { y: number; index: number })[];
	start?: Point;
	missing?: "none-in-range" | "zero-start";
};
function seriesFor(test: LabTest, style: SeriesStyle, mode: TrendMode, start: number, end: number): Series {
	const inRange = test.points.map((point, index) => ({ ...point, index })).filter((point) => point.at >= start && point.at <= end);
	if (!inRange.length) return { test, style, points: [], missing: "none-in-range" };
	if (mode === "actual") return { test, style, points: inRange.map((point) => ({ ...point, y: point.value })) };
	const first = inRange[0];
	if (!(first.value > 0)) return { test, style, points: [], start: first, missing: "zero-start" };
	return {
		test,
		style,
		start: first,
		points: inRange.map((point) => ({ ...point, y: ((point.value - first.value) / first.value) * 100 })),
	};
}

type Hover = { test: string; index: number; at: number };
function useWidth<T extends HTMLElement>() {
	const ref = React.useRef<T>(null);
	const [width, setWidth] = React.useState(0);
	React.useLayoutEffect(() => {
		const element = ref.current;
		if (!element) return;
		setWidth(element.getBoundingClientRect().width);
		const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
		observer.observe(element);
		return () => observer.disconnect();
	}, []);
	return [ref, width] as const;
}
function SeriesSwatch({ style, className }: { style: SeriesStyle; className?: string }) {
	return (
		<svg aria-hidden='true' width={16} height={6} className={cn("shrink-0", style.color, className)}>
			<line x1={1} x2={15} y1={3} y2={3} className='stroke-current' strokeWidth={2.5} strokeDasharray={style.dash} strokeLinecap='round' />
		</svg>
	);
}

/** The end-of-line labels' spacing: 16px text, 20px apart. */
const labelGap = 20;

/** One chart of the picked tests, in Actual values or Relative change. Hover or arrow keys through the results. */
function TrendPlot({
	series,
	mode,
	start,
	end,
	height: minHeight,
	events,
	highlighted,
	onHighlight,
	hover,
	onHover,
	label,
}: {
	series: Series[];
	mode: TrendMode;
	start: number;
	end: number;
	height: number;
	events: LabTrendEvent[];
	highlighted: string | null;
	onHighlight: (name: string | null) => void;
	hover: Hover | null;
	onHover: (hover: Hover | null) => void;
	label: string;
}) {
	const [ref, width] = useWidth<HTMLDivElement>();
	const drawn = series.filter((item) => item.points.length);
	// The end-of-line labels are 16px (user's call), so they take a wider gutter and 20px apart.
	const labelled = width >= 600;
	const gutter = { left: 48, right: labelled ? 196 : 16, top: 24, bottom: 6 };
	const plotRight = width - gutter.right;
	const x = (at: number) => gutter.left + ((at - start) / (end - start || 1)) * (plotRight - gutter.left);
	const values = drawn.flatMap((item) => item.points.map((point) => point.y));
	if (mode === "relative") values.push(0);
	else
		for (const item of drawn) {
			if (item.test.range) {
				if (item.test.range.low !== undefined) values.push(item.test.range.low);
				if (item.test.range.high !== undefined) values.push(item.test.range.high);
			}
			if (item.test.baseline) values.push(item.test.baseline.value);
		}
	const domain = axis(values, { floorAtZero: mode === "actual" });
	// Taller when the end-of-line labels need it (Dec 3, 2026, user's call): room for every label 20px from the next, so
	// none is cut off at the bottom. Not taller to keep each label by its line: lines that end close together would push
	// the chart to twice its height, mostly empty.
	const height = labelled ? Math.max(minHeight, gutter.top + gutter.bottom + Math.max(0, drawn.length - 1) * labelGap + 12) : minHeight;
	const plotHeight = height - gutter.top - gutter.bottom;
	const y = (value: number) => gutter.top + plotHeight - ((value - domain.min) / (domain.max - domain.min || 1)) * plotHeight;
	const unit = mode === "relative" ? "%" : drawn[0]?.test.unit;
	const all = drawn.flatMap((item) => item.points.map((point) => ({ item, point })));
	const ordered = [...all].sort((a, b) => a.point.at - b.point.at);
	const hovered = hover ? all.find(({ item, point }) => item.test.name === hover.test && point.index === hover.index) : undefined;
	const dim = (name: string) => (highlighted && highlighted !== name ? 0.2 : 1);
	const set = (found: (typeof all)[number] | undefined) => {
		onHover(found ? { test: found.item.test.name, index: found.point.index, at: found.point.at } : null);
		onHighlight(found ? found.item.test.name : null);
	};
	const pick = (event: React.PointerEvent<SVGSVGElement>) => {
		const rect = event.currentTarget.getBoundingClientRect();
		const px = event.clientX - rect.left;
		const py = event.clientY - rect.top;
		let best: (typeof all)[number] | undefined;
		let bestDistance = Infinity;
		for (const entry of all) {
			const distance = Math.hypot(x(entry.point.at) - px, (y(entry.point.y) - py) / 2);
			if (distance < bestDistance) {
				bestDistance = distance;
				best = entry;
			}
		}
		set(best && bestDistance < 40 ? best : undefined);
	};
	const onKeyDown = (event: React.KeyboardEvent) => {
		if (!ordered.length) return;
		if (event.key === "Escape") return set(undefined);
		if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
		event.preventDefault();
		const current = hovered ? ordered.findIndex((entry) => entry.item === hovered.item && entry.point === hovered.point) : -1;
		const next =
			event.key === "Home"
				? 0
				: event.key === "End"
					? ordered.length - 1
					: current < 0
						? ordered.length - 1
						: Math.min(ordered.length - 1, Math.max(0, current + (event.key === "ArrowRight" ? 1 : -1)));
		set(ordered[next]);
	};
	const labels = drawn.map((item) => ({ item, last: item.points.at(-1)!, y: y(item.points.at(-1)!.y) })).sort((a, b) => a.y - b.y);
	// 20px apart downward from their lines' ends, then pulled back up from the bottom edge, so the last one stays inside.
	for (let index = 1; index < labels.length; index++) labels[index].y = Math.max(labels[index].y, labels[index - 1].y + labelGap);
	for (let index = labels.length - 1; index >= 0; index--)
		labels[index].y = Math.min(labels[index].y, index === labels.length - 1 ? height - 9 : labels[index + 1].y - labelGap);
	const ticks = timeTicks(start, end);
	const shownEvents = events.filter((event) => Date.parse(event.at) >= start && Date.parse(event.at) <= end);

	return (
		<div ref={ref} className='relative min-w-0'>
			{width ? (
				<>
					<div
						role='group'
						tabIndex={0}
						aria-label={`${label}. Left and right arrow keys step through the results; Escape clears.`}
						onKeyDown={onKeyDown}
						onBlur={() => set(undefined)}
						className='rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring'
					>
						<svg
							width={width}
							height={height}
							aria-hidden='true'
							className='block'
							onPointerMove={pick}
							onPointerLeave={() => set(undefined)}
						>
							{unit ? (
								<text x={4} y={10} className='fill-muted-foreground text-[11px]'>
									{unit}
								</text>
							) : null}
							{domain.ticks.map((tick) => (
								<g key={tick}>
									<line
										x1={gutter.left}
										x2={plotRight}
										y1={y(tick)}
										y2={y(tick)}
										className={mode === "relative" && tick === 0 ? "stroke-foreground-subtle" : "stroke-border"}
										strokeWidth={1}
									/>
									<text
										x={gutter.left - 8}
										y={y(tick)}
										dy='0.32em'
										textAnchor='end'
										// The scale's numbers in `foreground` (Nov 30, 2026, user's call), as the time axis's days.
										className='fill-foreground text-[11px] tabular-nums'
									>
										{mode === "relative" ? formatPercent(tick) : tickLabel(tick, domain.step)}
									</text>
								</g>
							))}
							{mode === "actual"
								? drawn.map(({ test, style }) => {
										if (!test.range) return null;
										const top = y(Math.min(test.range.high ?? domain.max, domain.max));
										const bottom = y(Math.max(test.range.low ?? domain.min, domain.min));
										return (
											<g key={`range-${test.name}`} className={drawn.length > 1 ? style.color : "text-foreground"} opacity={dim(test.name)}>
												<rect
													x={gutter.left}
													width={plotRight - gutter.left}
													y={top}
													height={Math.max(0, bottom - top)}
													// The reference range on `background-soft` (Dec 3, 2026, user's call; 7% of the text color before).
													className='fill-background-soft'
												/>
												{test.range.high !== undefined && test.range.high <= domain.max ? (
													<line
														x1={gutter.left}
														x2={plotRight}
														y1={top}
														y2={top}
														// The limits as Timeline draws them (Dec 3, 2026, user's call): high orange, low blue, dashed.
														className={timelineLimitTones.high.stroke}
														strokeDasharray='4 3'
													/>
												) : null}
												{test.range.low !== undefined && test.range.low >= domain.min ? (
													<line
														x1={gutter.left}
														x2={plotRight}
														y1={bottom}
														y2={bottom}
														className={timelineLimitTones.low.stroke}
														strokeDasharray='4 3'
													/>
												) : null}
											</g>
										);
									})
								: null}
							{mode === "actual"
								? drawn.map(({ test }) =>
										test.baseline ? (
											<g key={`baseline-${test.name}`} opacity={dim(test.name)}>
												<line
													x1={gutter.left}
													x2={plotRight}
													y1={y(test.baseline.value)}
													y2={y(test.baseline.value)}
													className='stroke-foreground-subtle'
													strokeDasharray='8 4'
												/>
												<text x={gutter.left + 4} y={y(test.baseline.value) - 4} className='fill-muted-foreground text-[11px]'>
													{drawn.length > 1 ? `${test.name} baseline` : "Baseline"} {test.baseline.value} · {test.baseline.label}
												</text>
											</g>
										) : null,
									)
								: null}
							{shownEvents.map((event) => (
								<line
									key={event.id}
									x1={x(Date.parse(event.at))}
									x2={x(Date.parse(event.at))}
									y1={gutter.top}
									y2={height - gutter.bottom}
									className='stroke-icon-muted opacity-50'
									strokeDasharray='2 3'
								/>
							))}
							{hovered ? (
								<line
									x1={x(hovered.point.at)}
									x2={x(hovered.point.at)}
									y1={gutter.top}
									y2={height - gutter.bottom}
									className='stroke-foreground opacity-30'
								/>
							) : null}
							{drawn.map(({ test, style, points }) => (
								<g key={test.name} className={style.color} opacity={dim(test.name)}>
									<polyline
										points={points.map((point) => `${x(point.at)},${y(point.y)}`).join(" ")}
										className='fill-none stroke-current'
										strokeWidth={highlighted === test.name ? 3 : 2}
										strokeDasharray={style.dash}
										strokeLinejoin='round'
									/>
									{points.map((point) => {
										const active = hovered?.item.test === test && hovered.point.index === point.index;
										return (
											<g key={point.index}>
												{point.flag === "critical" ? (
													<circle
														cx={x(point.at)}
														cy={y(point.y)}
														r={active ? 9 : 7}
														className='fill-none stroke-severity-critical'
														strokeWidth={2}
													/>
												) : null}
												<circle
													cx={x(point.at)}
													cy={y(point.y)}
													r={active ? 6 : highlighted === test.name ? 4.5 : 3.5}
													strokeWidth={2}
													className={cn("stroke-current", point.flag ? "fill-current" : "fill-background")}
												/>
											</g>
										);
									})}
								</g>
							))}
							{labelled
								? labels.map(({ item, last, y: labelY }) => (
										<g key={`label-${item.test.name}`} opacity={dim(item.test.name)}>
											<line
												x1={plotRight + 6}
												x2={plotRight + 18}
												y1={labelY}
												y2={labelY}
												className={cn("stroke-current", item.style.color)}
												strokeWidth={2.5}
												strokeDasharray={item.style.dash}
											/>
											<text x={plotRight + 22} y={labelY} dy='0.32em' className='fill-foreground text-base'>
												<tspan className='font-semibold'>
													{item.test.name.length > 13 ? `${item.test.name.slice(0, 12)}…` : item.test.name}
												</tspan>{" "}
												{/* The value in the text color, regular beside the semibold name (Nov 30, 2026, user's call; muted before). */}
												<tspan className='tabular-nums'>
													{mode === "relative" ? formatPercent(last.y) : last.text}
												</tspan>
											</text>
										</g>
									))
								: null}
						</svg>
					</div>
					{shownEvents.length ? (
						<TooltipProvider>
							<ul aria-label='Clinical events' className='absolute top-1 right-0 left-0 h-4'>
								{shownEvents.map((event) => (
									<li key={event.id}>
										<Tooltip>
											<TooltipTrigger asChild>
												<button
													type='button'
													aria-label={`${event.label}, ${formatDateTime(event.at)}`}
													className='absolute top-1 size-2.5 -translate-x-1/2 rotate-45 rounded-[2px] bg-icon-muted outline-none hover:bg-foreground focus-visible:ring-2 focus-visible:ring-ring'
													style={{ left: x(Date.parse(event.at)) }}
												/>
											</TooltipTrigger>
											<TooltipContent size='sm'>
												{event.label} · {formatDateTime(event.at)}
											</TooltipContent>
										</Tooltip>
									</li>
								))}
							</ul>
						</TooltipProvider>
					) : null}
					<div className='relative h-5' aria-hidden='true'>
						{ticks.map((tick) => (
							<span
								key={tick.at}
								className={cn(
									"absolute top-0.5 -translate-x-1/2 text-[11px] whitespace-nowrap",
									tick.day ? "font-semibold text-foreground" : "text-muted-foreground",
								)}
								style={{ left: x(tick.at) }}
							>
								{tick.label}
							</span>
						))}
					</div>
					{hovered ? (
						<PointDetails
							series={hovered.item}
							point={hovered.point}
							mode={mode}
							x={x(hovered.point.at)}
							y={y(hovered.point.y)}
							width={width}
						/>
					) : null}
				</>
			) : null}
		</div>
	);
}

function PointDetails({
	series,
	point,
	mode,
	x,
	y,
	width,
}: {
	series: Series;
	point: Series["points"][number];
	mode: TrendMode;
	x: number;
	y: number;
	width: number;
}) {
	const { test } = series;
	const change = changeFrom(point, test.points[point.index - 1]);
	const flag = point.flag ? labTileFlags[point.flag] : undefined;
	const flip = x > width * 0.6;
	return (
		<div
			role='status'
			className={cn(
				"pointer-events-none absolute z-10 w-60 rounded-lg border border-border bg-popover p-3 text-xs text-popover-foreground shadow-lg",
				flip && "-translate-x-full",
			)}
			style={{ left: flip ? x - 12 : x + 12, top: Math.max(0, y - 28) }}
		>
			<p className='flex items-center gap-1.5 text-muted-foreground'>
				<SeriesSwatch style={series.style} />
				{test.name}
			</p>
			<p className='mt-0.5 flex items-baseline gap-1'>
				<span
					className={cn("text-lg font-semibold tabular-nums", point.flag === "critical" ? "text-severity-critical" : "text-foreground")}
				>
					{point.text}
				</span>
				{test.unit ? <span className='text-muted-foreground'>{test.unit}</span> : null}
				<span className={cn("ml-1", flag ? cn("font-bold", flag.className) : "text-muted-foreground")}>
					{flag ? flag.label : "Not flagged"}
				</span>
			</p>
			<dl className='mt-2 grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-muted-foreground'>
				<dt>{point.collectedAt ? "Collected" : "Resulted"}</dt>
				<dd className='text-foreground tabular-nums'>{formatDateTime(new Date(point.at).toISOString())}</dd>
				{change ? (
					<>
						<dt>Change</dt>
						<dd className='text-foreground tabular-nums'>
							{change.arrow ? <span aria-hidden='true'>{change.arrow} </span> : null}
							<span className='sr-only'>{change.words} </span>
							<span className='font-bold'>{change.amount}</span> from {change.before.text}
						</dd>
					</>
				) : null}
				{mode === "relative" && series.start ? (
					<>
						<dt>From start</dt>
						<dd className='text-foreground tabular-nums'>
							<span className='font-bold'>{formatPercent(point.y)}</span> from {series.start.text} (
							{formatDateTime(new Date(series.start.at).toISOString())})
						</dd>
					</>
				) : null}
				{test.rangeText ? (
					<>
						<dt>Range</dt>
						<dd className='text-foreground tabular-nums'>{test.rangeText}</dd>
					</>
				) : null}
			</dl>
			{point.note ? <p className='mt-1.5 text-foreground'>{point.note}</p> : null}
		</div>
	);
}

/**
 * The tests under the chart, as shadcn's chart legend: every test with a numeric result (Nov 30, 2026, user's call: "show
 * all tests here by default"), the suggested ones first, each a toggle, its line's color and dash while drawn, muted
 * otherwise. Hovering one highlights its line. Any number can be selected (Dec 3, 2026). A selected
 * test Actual values doesn't draw (it draws the latest pick alone) is muted too (Nov 30, 2026, user's call), and clicking it
 * charts it instead (`onShow`) rather than unselecting it.
 */
function TestLegend({
	names,
	selected,
	drawn,
	styleOf,
	highlighted,
	notice,
	onToggle,
	onShow,
	onCompare,
	onHighlight,
	children,
}: {
	names: string[];
	selected: string[];
	/** The selected tests the chart draws (in Actual values, one unit and scale). */
	drawn: string[];
	styleOf: (name: string) => SeriesStyle | undefined;
	highlighted: string | null;
	notice?: string;
	onToggle: (name: string, on: boolean) => void;
	/** Charts a selected test the chart doesn't draw, in place of what it draws. */
	onShow: (name: string) => void;
	/** Shift+click: picks the test and switches to Relative change, to compare it with tests in other units. */
	onCompare?: (name: string) => void;
	onHighlight: (name: string | null) => void;
	children?: React.ReactNode;
}) {
	return (
		<div className='flex flex-col items-center gap-1'>
			<ul aria-label='Tests on the chart' className='flex flex-wrap items-center justify-center gap-1'>
				{names.map((name) => {
					const on = drawn.includes(name);
					const waiting = !on && selected.includes(name);
					const style = styleOf(name);
					return (
						<li key={name}>
							<button
								type='button'
								aria-pressed={on}
								title={
									waiting
										? "Not charted: click to chart it, Shift+click to compare"
										: !on && onCompare
												? "Shift+click to compare with the tests shown"
												: undefined
								}
								onClick={(event) =>
									event.shiftKey && onCompare ? onCompare(name) : waiting ? onShow(name) : onToggle(name, !on)
								}
								onPointerEnter={() => on && onHighlight(name)}
								onPointerLeave={() => onHighlight(null)}
								onFocus={() => on && onHighlight(name)}
								onBlur={() => onHighlight(null)}
								className={cn(
									"inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-sm font-medium transition-colors duration-160 ease-out outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent motion-reduce:transition-none",
									on ? "text-foreground" : "text-muted-foreground",
									on && highlighted === name && "bg-accent",
								)}
							>
								<SeriesSwatch style={on && style ? style : { color: "text-border-defined" }} />
								{name}
							</button>
						</li>
					);
				})}
				{children}
			</ul>
			<p aria-live='polite' className={notice ? "text-xs text-muted-foreground" : "sr-only"}>
				{notice ?? ""}
			</p>
		</div>
	);
}

/**
 * How to compare lab trends: "Hold Shift and click tests to compare their trends", Shift drawn as a key (14px). Under the
 * key lab tiles on the right, on Show more's row (Dec 3, 2026, user's call; under Lab trends' legend before), since
 * Shift+click compares from a tile as from the legend.
 */
function LabTrendsShiftHint() {
	return (
		<p className='flex flex-wrap items-center gap-1 text-sm text-muted-foreground'>
			Hold <KeyboardKey size='sm'>Shift</KeyboardKey> and click tests to compare their trends
		</p>
	);
}

type LabTrendsProps = {
	chart: PatientChart;
	trends?: PatientLabTrends;
	encounterStart?: string;
	source?: React.ReactNode;
	request?: LabTrendsRequest;
	/** The tests the key lab tiles put on the chart (`show` / `toggle`), until the last is off or a change by hand (`[]`). */
	onFocusChange?: (tests: string[]) => void;
	/** The selected tests, in the order picked, each time they change: the Results table marks its rows with them. */
	onSelectionChange?: (selection: LabTrendsSelection[]) => void;
	/** Whether the chart compares in relative change (with a test picked), so a page shows the way back to one scale. */
	onComparingChange?: (comparing: boolean) => void;
	/** Whether the chart differs from its default view (other tests, or the other mode), so a page offers the way back. */
	onDefaultChange?: (changed: boolean) => void;
};
/**
 * Lab trends: one chart of the picked tests over a time range, in actual values (one unit and scale) or relative change
 * (to compare tests in other units: Shift+click in the legend; the page's "Reset to single test scale view" returns), beside the
 * legend of every test that drives it. No Show test, mode switch or Expand since Nov 30, 2026 (user's call).
 */
function LabTrends({ chart, trends, encounterStart, source, request, onFocusChange, onSelectionChange, onComparingChange, onDefaultChange }: LabTrendsProps) {
	const minute = useCurrentMinute();
	const now = minute ?? Date.now();
	const titleId = React.useId();
	const tests = React.useMemo(() => labTests(chart, trends), [chart, trends]);
	const byName = React.useMemo(() => new Map(tests.map((test) => [test.name, test])), [tests]);
	const conditionsKey = chart.problems
		.filter(isActiveProblem)
		.map((problem) => problem.name)
		.join("|");
	const suggestion = React.useMemo(() => suggestTests(conditionsKey ? conditionsKey.split("|") : [], tests), [conditionsKey, tests]);
	// The legend lists every test with a numeric result: the suggested ones first (the chart opens on them), then the rest
	// in panel order, muted until picked. So a test picked from Show test or a key lab tile is already in it, in its place.
	const legendNames = React.useMemo(
		() => [...suggestion.names, ...tests.map((test) => test.name).filter((name) => !suggestion.names.includes(name))],
		[suggestion, tests],
	);
	// At least one test is always on (Dec 3, 2026, user's call): with nothing suggested, the first test with a trend.
	const initial = React.useMemo(() => {
		const picks = defaultSelection(suggestion);
		const fallback = tests.find((test) => test.points.length > 1) ?? tests[0];
		return picks.length || !fallback ? picks : [fallback.name];
	}, [suggestion, tests]);
	const initialSlots = () => Object.fromEntries(initial.map((name, index) => [name, index]));
	const [slots, setSlots] = React.useState<Record<string, number>>(initialSlots);
	const selected = Object.keys(slots).sort((a, b) => slots[a] - slots[b]);
	const styleOf = (name: string) => (name in slots ? styleAt(slots[name]) : undefined);
	const encounter = encounterStart
		? Date.parse(encounterStart)
		: Math.min(...tests.flatMap((test) => test.points.map((point) => point.at)), now);
	// The range opens on the clinician's pick of the day, for every patient; Since admission before they pick one, and
	// again the next day (`storedTrendWindow`). A key lab tile's own range is temporary and isn't kept.
	const [windowId, setWindowId] = React.useState<TrendWindowId>(storedTrendWindow);
	// The mode is the user's (Nov 25, 2026, user's call), then whatever they choose; picking a test never switches it. It
	// opens on the suggested tests (Dec 3, 2026, user's call): Relative change with two or more, so the default view shows
	// them all whatever their units; Actual values with one, the single test scale view.
	const initialMode = (): TrendMode => (initial.length > 1 ? "relative" : "actual");
	const [mode, setMode] = React.useState<TrendMode>(initialMode);
	const [highlighted, setHighlighted] = React.useState<string | null>(null);
	const [hover, setHover] = React.useState<Hover | null>(null);
	const [notice, setNotice] = React.useState<string>();
	// Tests added from Show test (or a key lab tile) stay in the legend, after the suggested ones, until reset.
	const [added, setAdded] = React.useState<string[]>([]);
	// The test picked last. The checkboxes are the selection, whatever the mode (Nov 30, 2026, user's call): Actual values
	// draws this one alone, Relative change every picked test.
	const [latest, setLatest] = React.useState<string | null>(null);
	// The tests the clinician picked, oldest first, so turning the latest off falls back to the one picked before it
	// (Dec 3, 2026, user's call: "Reset to single test scale view" keeps the last one they selected), not to the first.
	const [history, setHistory] = React.useState<string[]>([]);
	const pickLatest = (name: string) => {
		setLatest(name);
		setHistory((current) => [...current.filter((item) => item !== name), name]);
	};
	// The key lab tiles' view: the tests they put on the chart, and what it showed before, put back when the last is off.
	type Snapshot = {
		slots: Record<string, number>;
		mode: TrendMode;
		windowId: TrendWindowId;
		added: string[];
		latest: string | null;
	};
	const [focus, setFocus] = React.useState<{ tests: string[]; before: Snapshot } | null>(null);
	const focusKey = focus?.tests.join("|") ?? "";
	React.useEffect(() => onFocusChange?.(focusKey ? focusKey.split("|") : []), [focusKey]); // eslint-disable-line react-hooks/exhaustive-deps
	const remember = (name: string) => {
		if (!suggestion.names.includes(name)) setAdded((current) => (current.includes(name) ? current : [...current, name]));
	};
	const timeWindow = trendWindows.find((item) => item.id === windowId)!;
	const start = timeWindow.minutes ? now - timeWindow.minutes * MINUTE : Math.min(encounter, now - 60 * MINUTE);
	const picked = selected.map((name) => byName.get(name)).filter((test): test is LabTest => Boolean(test));
	// What the chart draws: in Actual values one test, the latest pick (the first pick without one), even beside a test in
	// the same unit (Dec 3, 2026, user's call: "single test scale view"; same-unit tests were drawn together until then),
	// so the other picked tests stay picked but muted; in Relative change every picked test.
	const anchor = picked.find((test) => test.name === latest) ?? picked[0];
	const drawn = mode === "actual" && anchor ? [anchor] : picked;
	const series = drawn.map((test) => seriesFor(test, styleOf(test.name)!, mode, start, now));
	const notShown = series.filter((item) => item.missing);
	// A highlighted test that left the chart dims nothing.
	const shownHighlight = highlighted && selected.includes(highlighted) ? highlighted : null;
	// The selection, out to the Results table, whenever a test, its color or whether it's drawn changes.
	const drawnNames = new Set(drawn.map((test) => test.name));
	const selectionKey = selected.map((name) => `${name}:${slots[name]}:${drawnNames.has(name) ? 1 : 0}`).join("|");
	React.useEffect(
		() => onSelectionChange?.(selected.map((name) => ({ name, style: styleAt(slots[name]), drawn: drawnNames.has(name) }))),
		[selectionKey], // eslint-disable-line react-hooks/exhaustive-deps
	);
	// In Actual values the one test drawn is the whole selection (Dec 3, 2026, user's call): no test stays picked out of
	// sight, so Shift+click compares what's on screen with the test clicked, never tests charted earlier and hidden since.
	// Whatever path left more picked (opening on several tests, a click, Reset to single test scale view), this trims it.
	React.useEffect(() => {
		if (mode === "actual" && anchor && selected.length > 1) setSlots({ [anchor.name]: slots[anchor.name] });
	}, [mode, selectionKey]); // eslint-disable-line react-hooks/exhaustive-deps
	// Comparing in relative change, for the page's "Reset to single test scale view" after the Shift hint.
	const comparing = mode === "relative" && picked.length > 0;
	React.useEffect(() => onComparingChange?.(comparing), [comparing]); // eslint-disable-line react-hooks/exhaustive-deps
	// Off the default view: other tests picked, or the other mode. The range doesn't count: it's the clinician's
	// preference, which "Reset to default view" keeps.
	const changed = selected.length !== initial.length || selected.some((name) => !initial.includes(name)) || mode !== initialMode();
	React.useEffect(() => onDefaultChange?.(changed), [changed]); // eslint-disable-line react-hooks/exhaustive-deps
	// Clinical events, the reference range and the baseline always show (Nov 25, 2026, user's call): no chips to hide them.
	const events = trends?.events ?? [];
	// A checkbox or a legend toggle picks the test, up to ten, whatever the mode; in Actual values it becomes the unit
	// the chart draws.
	const add = (name: string) => {
		if (name in slots) return;
		setSlots({ ...slots, [name]: freeSlot(slots) });
		pickLatest(name);
	};
	// Shift+click in the legend (Nov 30, 2026, user's call): the test joins the chart (if it isn't on it) and the chart
	// switches to Relative change, so tests in different units are compared at once. Already picked, it just switches.
	const compare = (name: string) => {
		setNotice(undefined);
		setFocus(null);
		if (!(name in slots)) {
			add(name);
			remember(name);
		}
		// The test Shift+clicked last is the one "Reset to single test scale view" charts, picked before or not.
		pickLatest(name);
		setMode("relative");
	};
	// The mode only changes what's drawn; the picks stay.
	const chooseMode = (next: TrendMode) => {
		setNotice(undefined);
		setFocus(null);
		setMode(next);
	};
	const toggle = (name: string, on: boolean) => {
		setNotice(undefined);
		setFocus(null);
		if (on) {
			add(name);
			remember(name);
		} else if (selected.length === 1 && name in slots) {
			// Never no test (Dec 3, 2026, user's call): clicking the only test on switches the chart between its values
			// and its change in percent instead of turning it off.
			setMode((current) => (current === "actual" ? "relative" : "actual"));
		} else {
			setSlots((current) => {
				const { [name]: _removed, ...rest } = current;
				return rest;
			});
			if (latest === name) setLatest(history.filter((item) => item !== name && item in slots).at(-1) ?? null);
		}
	};

	React.useEffect(() => {
		if (!request) return;
		// "Reset to single test scale view", the Labs tab's link after the Shift hint (Dec 3, 2026, user's call): out of
		// relative change, the picks kept.
		if (request.action === "actual") {
			chooseMode("actual");
			return;
		}
		// "Reset to default view", the Labs tab's link (Dec 3, 2026, user's call): the suggested tests and their opening
		// mode, as the chart opened; the range kept.
		if (request.action === "default") {
			setSlots(initialSlots());
			setMode(initialMode());
			setLatest(null);
			setHistory([]);
			setAdded([]);
			setFocus(null);
			setNotice(undefined);
			setHighlighted(null);
			return;
		}
		if (!byName.has(request.test)) return;
		// A key lab tile's Shift+click: the legend's (`compare`).
		if (request.action === "compare") {
			compare(request.test);
			return;
		}
		// A key lab tile's click: the legend's click, by hand (Dec 3, 2026, user's call: the tiles and the legend behave the
		// same), so it lets go of an Overview tile's view (`toggle` does).
		if (request.action === "pick") {
			if (!(request.test in slots)) {
				toggle(request.test, true);
			} else if (drawnNames.has(request.test)) toggle(request.test, false);
			else {
				setNotice(undefined);
				setFocus(null);
				pickLatest(request.test);
			}
			return;
		}
		const test = byName.get(request.test)!;
		const before: Snapshot = focus?.before ?? { slots, mode, windowId, added, latest };
		if (request.action === "toggle" || request.action === "show") {
			setNotice(undefined);
			const current = request.action === "show" ? [] : (focus?.tests ?? []);
			const next = current.includes(request.test) ? current.filter((name) => name !== request.test) : [...current, request.test];
			if (!next.length) {
				// The last tile off: back to what the chart showed before the first.
				setSlots(before.slots);
				setMode(before.mode);
				setWindowId(before.windowId);
				setAdded(before.added);
				setLatest(before.latest);
				setFocus(null);
				setHighlighted(null);
				return;
			}
			const tests = next.map((name) => byName.get(name)!);
			next.forEach(remember);
			// Each test keeps its color while the tiles change; a new one takes the first free.
			setSlots(() => {
				const kept = Object.fromEntries(next.filter((name) => focus?.tests.includes(name) && name in slots).map((name) => [name, slots[name]]));
				for (const name of next)
					if (!(name in kept)) kept[name] = freeSlot(kept);
				return kept;
			});
			// One unit reads in Actual values; a mix needs Relative change.
			setMode(compatible(tests) ? "actual" : "relative");
			if (!current.length) {
				const holding = trendWindows.find(
					(item) => item.minutes && test.points.filter((point) => point.at >= now - item.minutes! * MINUTE).length > 1,
				);
				setWindowId(holding?.id ?? "encounter");
			}
			pickLatest(request.test);
			setFocus({ tests: next, before });
			setHighlighted(null);
			return;
		}
		remember(request.test);
		if (!(request.test in slots)) {
			add(request.test);
			setNotice(`${request.test} added`);
		}
		setHighlighted(request.test);
	}, [request?.id]); // eslint-disable-line react-hooks/exhaustive-deps

	const rangeControl = (
		<SegmentedToggle
			label='Time range'
			options={trendWindows.map(({ id, label }) => ({ id, label }))}
			value={windowId}
			onValueChange={(id) => {
				setWindowId(id);
				storeTrendWindow(id);
			}}
		/>
	);
	const heading = (
		<div className='flex min-h-9 flex-wrap items-baseline gap-x-3 gap-y-1'>
			<h2 id={titleId} className='text-lg font-bold text-foreground'>
				Lab trends
			</h2>
			{source ? <p className='flex items-center gap-1.5 text-xs text-muted-foreground'>{source}</p> : null}
		</div>
	);
	const caption = (
		<div className='text-center text-xs text-muted-foreground empty:hidden'>
			{/* No "Selected, on another scale: …" line (Nov 30, 2026, user's call): a selected test actual values can't draw
			    is muted in the legend, its tooltip says why, and the Shift hint under it says how to compare. */}
			{notShown.length ? (
				<p>
					Not shown:{" "}
					{notShown
						.map(
							(item) =>
								`${item.test.name} (${item.missing === "none-in-range" ? "no results in this range" : `starts at ${item.start?.text}, nothing to measure change from`})`,
						)
						.join(", ")}
					.
				</p>
			) : null}
		</div>
	);
	const chartArea = (height: number, separate: boolean) =>
		picked.length ? (
			separate ? (
				<div className='flex flex-col gap-3'>
					{picked.map((test) => (
						<div key={test.name} className='flex flex-col'>
							<p className='flex items-center gap-1.5 text-xs'>
								<SeriesSwatch style={styleOf(test.name)!} />
								<span className='font-semibold text-foreground'>{test.name}</span>
							</p>
							<TrendPlot
								series={[seriesFor(test, styleOf(test.name)!, "actual", start, now)]}
								mode='actual'
								start={start}
								end={now}
								height={180}
								events={events}
								highlighted={shownHighlight}
								onHighlight={setHighlighted}
								hover={hover}
								onHover={setHover}
								label={`${test.name} over time${test.unit ? `, ${test.unit}` : ""}`}
							/>
						</div>
					))}
				</div>
			) : (
				<TrendPlot
					series={series}
					mode={mode}
					start={start}
					end={now}
					height={height}
					events={events}
					highlighted={shownHighlight}
					onHighlight={setHighlighted}
					hover={hover}
					onHover={setHover}
					label={`${drawn.map((test) => test.name).join(", ")} over time, ${mode === "relative" ? "relative change" : `actual values${drawn[0]?.unit ? ` in ${drawn[0].unit}` : ""}`}`}
				/>
			)
		) : (
			<p
				className='flex items-center justify-center rounded-card border border-dashed border-border px-4 text-center text-sm text-muted-foreground'
				style={{ height: height + 20 }}
			>
				Select laboratory tests to compare their trends over time.
			</p>
		);
	const legend = (
		<TestLegend
			names={legendNames}
			selected={selected}
			drawn={drawn.map((test) => test.name)}
			styleOf={styleOf}
			highlighted={shownHighlight}
			notice={notice}
			onToggle={toggle}
			onCompare={compare}
			onShow={(name) => {
				setNotice(undefined);
				setFocus(null);
				pickLatest(name);
			}}
			onHighlight={setHighlighted}
		>
		</TestLegend>
	);

	return (
		<section aria-labelledby={titleId} className='flex min-w-0 scroll-mt-[calc(var(--patient-sticky-height,0px)+5rem)] flex-col gap-4 @container'>
			{tests.length ? (
				// One card (Intercept-Live `359:12541`, Nov 30, 2026): the title with the time range on its right, then the chart
				// across the card's width, the legend of tests 12px under it with its caption 4px under that. The Shift hint and,
				// while it compares, Reset to single test scale view are the page's, under the key lab tiles.
				// No Show test, mode switch or Expand (user's call): every test is in the legend, Shift+click compares.
				<div className='flex min-w-0 flex-col gap-4 rounded-card border border-border bg-background p-4 shadow-sm'>
					<div className='flex flex-wrap items-center justify-between gap-x-4 gap-y-2'>
						{heading}
						{/* The time range alone: the way back from relative change is the page's link after the Shift hint
						    (`onComparingChange`, Dec 3, 2026, user's call; a button here, and a link under the legend, before). */}
						{rangeControl}
					</div>
					<div className='flex min-w-0 flex-col gap-3'>
						{chartArea(240, false)}
						{/* The caption 4px under the legend (Nov 30, 2026, user's call: "reduce gap"). Nothing else under it: the Shift
						    hint and the way back are under the key lab tiles (Dec 3, 2026, user's calls). */}
						<div className='flex min-w-0 flex-col gap-1'>
							{legend}
							{caption}
						</div>
					</div>
				</div>
			) : (
				<>
					{heading}
					<p className='text-sm text-muted-foreground'>No numeric results to chart yet.</p>
				</>
			)}
		</section>
	);
}

export {
	LabTrends,
	LabTrendsShiftHint,
	labTrendProfiles,
	labTests,
	parseRange,
	SeriesSwatch,
	trendableTests,
	type LabTest,
	type LabTrendsSelection,
	type SeriesStyle,
	type LabTrendBaseline,
	type LabTrendEvent,
	type LabTrendPoint,
	type LabTrendsProps,
	type LabTrendsRequest,
	type PatientLabTrends,
};
