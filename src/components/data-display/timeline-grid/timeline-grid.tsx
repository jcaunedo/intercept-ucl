import * as React from "react";
import { BellRingIcon } from "lucide-react";
import { motion, type HTMLMotionProps } from "motion/react";

import { PatientCardAlert } from "@/components/cards/patient-census-card";
import type { MonitorVitals } from "@/components/data-display/patient-monitor";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { GridSection } from "@/components/data-display/grid-section";
import { layoutSpring, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

// A patient's values and the events between them on one time axis, so cause and effect line up (PRD PDT-030–PDT-032): a
// header (the window, its time columns, the events lane, Previous and Now), then a lane per value, grouped by source. A
// crosshair (pointer, or the arrow keys once the grid has focus) reads every lane at one moment; a sideways swipe
// scrolls through time. The page owns the window (which lanes, which span, where it ends); the grid draws and reads it.

/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

/** One reading. `null` is a gap (no data), drawn as a gap, never interpolated (PDT-031). */
type TimelinePoint = {
	at: string;
	value: number | null;
	/** A band lane's range around the value, e.g. systolic (`high`) and diastolic (`low`) around MAP. */
	low?: number;
	high?: number;
};

/** `oxygen` is charted oxygen (nasal cannula, mask); `support` is other organ support (ECMO, CRRT) by device. */
type TimelineLaneGroup = "monitor" | "pump" | "ventilator" | "oxygen" | "support" | "labs";

/** Each parameter keeps one color across the page (PRD SV-072). */
type TimelineLaneColor =
	| "heart"
	| "pressure"
	| "oxygen"
	| "breathing"
	| "temperature"
	| "infusion"
	| "sedation"
	| "fluid"
	| "other"
	| "fio2"
	| "peep"
	| "lab"
	| "lab-2";

type TimelineLane = {
	/** A monitor lane named after a monitor reading (`hr`, `spo2`, `map`, `rr`) shows the live value in Now. */
	id: string;
	group: TimelineLaneGroup;
	label: string;
	unit: string;
	/** `line` for continuous values, `band` for a line with its range, `step` for settings and rates, `dots` for discrete results. */
	kind: "line" | "band" | "step" | "dots";
	color: TimelineLaneColor;
	/** Where the values come from, e.g. "Monitor", "Pump", "Lab" (PDT-032). */
	source: string;
	/** Alarm or reference limits, drawn as dashed lines. */
	limits?: { low?: number; high?: number };
	/** A latest reading older than this reads stale: kept, dimmed, with its time (PDP-120). */
	staleAfterMinutes?: number;
	/** Print each dot's value beside it (labs). */
	showValues?: boolean;
	/** Decimal places to show, so 3.0 doesn't read as 3. Values print as given when unset. */
	decimals?: number;
	/** Oldest first. */
	points: TimelinePoint[];
};

type TimelineEventKind = "care" | "drip" | "ventilator" | "lab" | "note" | "alert";

/** An alert's severity, as Monitoring's alert badge shows it; `resolved` marks when it was resolved. */
type TimelineAlertSeverity = "critical" | "high" | "medium" | "low" | "resolved";

type TimelineEvent = {
	id: string;
	at: string;
	kind: TimelineEventKind;
	label: string;
	/** An alert's severity: its bell takes the severity's color. An alert without one (a status change) shows a grey bell. */
	severity?: TimelineAlertSeverity;
	/** An open alert's id: its bell opens the alert (`onOpenAlert`). A resolved alert's doesn't, as in the Live feed. */
	alertId?: string;
	/**
	 * Opens what the event is about (e.g. a specialist consult's card): its marker becomes a button, as an open alert's
	 * bell is, named "{the event}. {selectLabel}".
	 */
	onSelect?: () => void;
	/** What `onSelect` does, read after the event and shown in its tooltip: "Open consult". Default "Open". */
	selectLabel?: string;
};

type PatientTimeline = { lanes: TimelineLane[]; events: TimelineEvent[] };

/* -------------------------------------------------------------------------- */
/* Content                                                                    */
/* -------------------------------------------------------------------------- */

const MINUTE = 60_000;

/** The lane groups in the order the grid shows them. `label` names a group's filter chip; `heading` its rows. */
const timelineLaneGroups: { id: TimelineLaneGroup; label: string; heading: string }[] = [
	{ id: "monitor", label: "Monitor", heading: "Monitoring" },
	{ id: "pump", label: "Pump", heading: "Pump" },
	{ id: "ventilator", label: "Ventilator", heading: "Ventilator" },
	{ id: "oxygen", label: "Oxygen", heading: "Oxygen" },
	{ id: "support", label: "Other support", heading: "Other support" },
	{ id: "labs", label: "Labs", heading: "Labs" },
];

const laneColors: Record<TimelineLaneColor, string> = {
	heart: "text-monitor-ecg-ink",
	pressure: "text-monitor-abp-ink",
	oxygen: "text-monitor-spo2-ink",
	breathing: "text-monitor-resp-ink",
	temperature: "text-badge-amber-foreground",
	infusion: "text-badge-blue-foreground",
	sedation: "text-badge-sky-foreground",
	fluid: "text-badge-green-foreground",
	other: "text-badge-yellow-foreground",
	fio2: "text-chart-4",
	peep: "text-chart-3",
	lab: "text-chart-2",
	"lab-2": "text-chart-1",
};

// Each kind's marker: a letter on its color, so the kind never rests on color alone. Alerts are Monitoring's bell in
// the severity's color instead (PatientCardAlert), so `letter` is unset. The fills are the same in both modes, under white.
// An alert without a severity keeps a dark gray in both (gray-600, graphite-700 in dark): `neutral-prominent` is light
// text in dark mode, which would hide the white bell.
const timelineEventKinds: Record<TimelineEventKind, { label: string; plural: string; letter?: string; className: string }> = {
	alert: { label: "Alert", plural: "Alerts", className: "bg-(--gray-600) text-white [.dark_&]:bg-(--graphite-700)" },
	care: { label: "Care event", plural: "Care events", letter: "C", className: "bg-(--pink-700) text-white" },
	drip: { label: "Drip change", plural: "Drip changes", letter: "D", className: "bg-(--blue-700) text-white" },
	ventilator: { label: "Ventilator change", plural: "Ventilator changes", letter: "V", className: "bg-chart-4 text-white" },
	lab: { label: "Lab result", plural: "Lab results", letter: "L", className: "bg-tone-accent text-tone-accent-foreground" },
	note: { label: "Note", plural: "Notes", letter: "N", className: "bg-(--gray-500) text-white" },
};

/** The kinds in the order a legend lists them. */
const timelineEventKindOrder: TimelineEventKind[] = ["alert", "care", "drip", "ventilator", "lab", "note"];

const timelineSeverityWords: Record<TimelineAlertSeverity, string> = {
	critical: "Critical alert",
	high: "High alert",
	medium: "Medium alert",
	low: "Low alert",
	resolved: "Alert resolved",
};

// Every lane row is 56px with its rule; the plot takes the rest.
const LANE_HEIGHT = 55;
const EVENTS_HEIGHT = 31;
const MARKER = 24;
const MARKER_GAP = 2;

// A line or band reading counts at a moment if it's within this of it; further away, the moment has no reading.
const NEAREST = 10 * MINUTE;

/* -------------------------------------------------------------------------- */
/* Reading values                                                             */
/* -------------------------------------------------------------------------- */

const time = (point: { at: string }) => Date.parse(point.at);

/** "2:14 PM" in the user's locale. */
const formatTime = (iso: string) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** "Oct 26, 9:02 AM" in the user's locale. */
const formatDateTime = (iso: string) =>
	new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** The lane's reading at a moment: the nearest line reading (a gap reads as none), or the step or result in force. */
function timelineValueAt(lane: TimelineLane, at: number): TimelinePoint | undefined {
	if (lane.kind === "dots") {
		let found: TimelinePoint | undefined;
		for (const point of lane.points) {
			if (time(point) > at) break;
			if (point.value !== null) found = point;
		}
		return found;
	}
	// A step holds until the next record; a record with no value (a drip stopped, a setting off) ends it, as the plot draws.
	if (lane.kind === "step") {
		let found: TimelinePoint | undefined;
		for (const point of lane.points) {
			if (time(point) > at) break;
			found = point.value === null ? undefined : point;
		}
		return found;
	}
	let nearest: TimelinePoint | undefined;
	for (const point of lane.points) {
		const distance = Math.abs(time(point) - at);
		if (distance <= NEAREST && (!nearest || distance < Math.abs(time(nearest) - at))) nearest = point;
	}
	return nearest?.value === null ? undefined : nearest;
}

/** A reading as the lane writes it. */
const formatTimelineValue = (lane: TimelineLane, value: number) =>
	lane.decimals === undefined ? String(value) : value.toFixed(lane.decimals);

// High and low read the same as on the Labs tab and its tiles (Nov 30, 2026, user's call: low apart from high at a
// glance): high in the high severity's color, low in the low's. The flags take the colors' text shades, as the Labs tab's;
// the thin dashed lines take the base colors, since the text shades are too dark to read as a hue at 60% (low read grey).
// Exported (`timelineLimitTones`) so every chart in the app draws a limit the same way: Lab trends' reference range,
// the vitals sparklines (Dec 3, 2026, user's call).
const limitTones = {
	high: { text: "text-severity-high-prominent", stroke: "stroke-severity-high/60" },
	low: { text: "text-severity-low-prominent", stroke: "stroke-severity-low/60" },
} as const;

/** Above or below the lane's limits, in words (flags never rely on color alone). */
function limitFlag(lane: TimelineLane, value: number) {
	if (lane.limits?.high !== undefined && value > lane.limits.high) return { letter: "H", label: "above limit", tone: limitTones.high };
	if (lane.limits?.low !== undefined && value < lane.limits.low) return { letter: "L", label: "below limit", tone: limitTones.low };
	return undefined;
}

/** A reading's limit flag: H or L after the value, in its side's color, its words for screen readers; nothing within the limits. */
function TimelineValueFlag({ lane, value }: { lane: TimelineLane; value: number }) {
	const flag = limitFlag(lane, value);
	if (!flag) return null;
	return (
		<span className={cn("ml-1 text-xs font-bold", flag.tone.text)}>
			<span aria-hidden='true'>{flag.letter}</span>
			<span className='sr-only'>, {flag.label}</span>
		</span>
	);
}

/** The values a lane shows in the window, with any step in force at its start, for its scale. */
function visibleValues(lane: TimelineLane, start: number, end: number) {
	const values: number[] = [];
	lane.points.forEach((point, index) => {
		const at = time(point);
		const next = lane.points[index + 1];
		// A step in force at the window's start counts, though it began before it.
		const inForce = (lane.kind === "step" && at < start && next && time(next) > start) || false;
		if ((at >= start && at <= end) || inForce) {
			if (point.value !== null) values.push(point.value);
			if (point.low !== undefined) values.push(point.low);
			if (point.high !== undefined) values.push(point.high);
		}
	});
	return values;
}

/**
 * The lane's vertical range: steps from zero (their fill is an amount), the rest padded around what's visible. A limit
 * near the values joins the range so its line shows; a far one (HR's low limit beside a tachycardia) would flatten the
 * line, so it stays out.
 */
function laneDomain(lane: TimelineLane, start: number, end: number, extra: TimelinePoint[] = []): [number, number] {
	const values = visibleValues(lane, start, end);
	// The live reading the line ends on (a monitor lane) is in the scale too, so it's never cut off.
	for (const point of extra) values.push(...[point.value, point.low, point.high].filter((value): value is number => value != null));
	if (!values.length) return [0, 1];
	let min = Math.min(...values);
	let max = Math.max(...values);
	if (lane.kind === "step") return [0, max * 1.25 || 1];
	// One reading has no spread to judge by, so its limit may sit further away.
	const reach = max > min ? Math.max(max - min, Math.abs(max) * 0.1) : Math.abs(max) * 0.5;
	for (const limit of [lane.limits?.low, lane.limits?.high]) {
		if (limit !== undefined && limit >= min - reach && limit <= max + reach) {
			min = Math.min(min, limit);
			max = Math.max(max, limit);
		}
	}
	const pad = (max - min) * 0.2 || Math.abs(max) * 0.1 || 1;
	return [min - pad, max + pad];
}

const hourFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric" });
const dayFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

/** The tick at or before a moment: the clock's last multiple of `tickMinutes` (10 PM, 12 AM… or 10:25, 10:30…). */
function floorTick(at: number, tickMinutes: number) {
	const date = new Date(at);
	const minutes = date.getHours() * 60 + date.getMinutes();
	date.setHours(0, Math.floor(minutes / tickMinutes) * tickMinutes, 0, 0);
	return date.getTime();
}

/** Ticks inside the window, on the clock's multiples of the window's tick. */
function windowTicks(start: number, end: number, tickMinutes: number) {
	const ticks: number[] = [];
	for (let tick = floorTick(start, tickMinutes) + tickMinutes * MINUTE; tick < end; tick += tickMinutes * MINUTE) ticks.push(tick);
	return ticks;
}

const tickLabel = (at: number, tickMinutes: number) =>
	tickMinutes >= 60 ? hourFormat.format(at) : formatTime(new Date(at).toISOString());

/**
 * How long ago the crosshair's moment is, roughly, under its time in Previous's head (Nov 25, 2026, user's call):
 * "~25 min ago" under an hour, then hours to the nearest half hour ("~1.5 h ago"), then days ("~2 d ago").
 */
function approximateAgo(at: number, now: number) {
	const minutes = Math.round((now - at) / MINUTE);
	if (minutes < 1) return "Just now";
	const hours = Math.round(minutes / 30) / 2;
	if (minutes < 60 || hours < 1) return `~${minutes} min ago`;
	if (hours < 24) return `~${hours} h ago`;
	return `~${Math.round(hours / 24)} d ago`;
}

/** A reading's time, with its date when it's from another day. */
const readingTime = (at: string, now: number) =>
	new Date(at).toDateString() === new Date(now).toDateString() ? formatTime(at) : formatDateTime(at);

type Reading = { value: number; detail?: string; stale?: boolean };

/** The lane's reading at a moment, with what goes under it: the range for a band, the time for a result, else the unit. */
function readingAt(lane: TimelineLane, at: number, now: number, latest: boolean): Reading | undefined {
	const point = timelineValueAt(lane, at);
	if (!point || point.value === null) return undefined;
	const stale = latest && lane.staleAfterMinutes !== undefined && now - time(point) > lane.staleAfterMinutes * MINUTE;
	const detail =
		lane.kind === "band" && point.high !== undefined && point.low !== undefined
			? `${point.high}/${point.low}`
			: stale
				? `${readingTime(point.at, now)} · stale`
				: lane.kind === "dots"
					? readingTime(point.at, now)
					: lane.unit;
	return { value: point.value, detail, stale };
}

const liveReadings = ["hr", "spo2", "map", "rr"] as const;

/** The monitor's live value for a lane named after one of its readings. */
function liveReading(lane: TimelineLane, vitals?: MonitorVitals): Reading | undefined {
	const id = liveReadings.find((item) => item === lane.id);
	const value = id ? vitals?.[id] : undefined;
	if (!id || value === undefined) return undefined;
	const range = id === "map" && vitals?.systolic !== undefined && vitals.diastolic !== undefined;
	return { value, detail: range ? `${vitals.systolic}/${vitals.diastolic}` : lane.unit };
}

/**
 * The monitor's live reading as the lane's point at `at` (now), so a monitor lane's line ends at the value Now shows
 * (Nov 25, 2026, user's call). MAP's band takes the live systolic and diastolic. None without a live value.
 */
function livePoint(lane: TimelineLane, vitals: MonitorVitals | undefined, at: number): TimelinePoint | undefined {
	const id = liveReadings.find((item) => item === lane.id);
	const value = id ? vitals?.[id] : undefined;
	if (!id || value === undefined || value === null) return undefined;
	const point: TimelinePoint = { at: new Date(at).toISOString(), value };
	if (lane.kind !== "band") return point;
	// A band needs both edges, or its fill would drop to zero.
	if (vitals?.systolic == null || vitals.diastolic == null) return undefined;
	return { ...point, high: vitals.systolic, low: vitals.diastolic };
}

/* -------------------------------------------------------------------------- */
/* Drawing                                                                    */
/* -------------------------------------------------------------------------- */

type Frame = {
	start: number;
	end: number;
	width: number;
	ticks: number[];
	lastViewed?: number;
	cursor: number | null;
	x: (at: number) => number;
};

/** What every row draws behind its content: the tick grid, the "since you last looked" shading, and the crosshair. */
function Backdrop({ frame, height }: { frame: Frame; height: number }) {
	const lastViewedX = frame.lastViewed !== undefined && frame.lastViewed > frame.start ? frame.x(frame.lastViewed) : undefined;
	return (
		<>
			{lastViewedX !== undefined ? (
				<>
					<rect x={lastViewedX} y={0} width={frame.width - lastViewedX} height={height} className='fill-info-subtle' />
					<line x1={lastViewedX} x2={lastViewedX} y1={0} y2={height} strokeDasharray='3 3' className='stroke-info' />
				</>
			) : null}
			{/* A lane row's hover (Table's `bg-muted/50`), over the "since you last looked" shading (opaque, it would hide a
			    background) but under the grid, the lines and the dots, so the readings keep their full color (Nov 25, 2026,
			    user's call). Only a lane row (`group/lane`) shows it; the events lane never does. */}
			<rect width={frame.width} height={height} className='fill-muted/50 opacity-0 transition-opacity group-hover/lane:opacity-100' />
			{frame.ticks.map((tick) => (
				<line key={tick} x1={frame.x(tick)} x2={frame.x(tick)} y1={0} y2={height} strokeDasharray='2 3' className='stroke-border' />
			))}
		</>
	);
}

function Crosshair({ frame, height }: { frame: Frame; height: number }) {
	if (frame.cursor === null) return null;
	const x = frame.x(frame.cursor);
	return <line x1={x} x2={x} y1={0} y2={height} className='stroke-foreground/50' />;
}

/** A lane's plot: its limits, then its line, band, steps or dots. */
function LanePlot({ lane, frame, live }: { lane: TimelineLane; frame: Frame; live?: TimelinePoint }) {
	const height = LANE_HEIGHT;
	// A result's value sits beside its dot, so dots keep clear of the edges.
	const top = lane.kind === "dots" ? 10 : 6;
	const bottom = height - (lane.kind === "dots" ? 10 : 6);
	const [low, high] = laneDomain(lane, frame.start, frame.end, live ? [live] : []);
	const y = (value: number) => bottom - ((value - low) / (high - low)) * (bottom - top);
	const points = lane.points.filter((point) => time(point) <= frame.end);

	// Lines and bands break at every gap.
	const segments: TimelinePoint[][] = [];
	if (lane.kind === "line" || lane.kind === "band") {
		let current: TimelinePoint[] = [];
		for (const point of points) {
			if (point.value === null) {
				if (current.length) segments.push(current);
				current = [];
			} else current.push(point);
		}
		if (current.length) segments.push(current);
		// A monitor lane runs on to now at its live value (Now's), joining the last stored sample when it's recent enough to
		// read as one trace (`NEAREST`, the crosshair's reach); after a longer silence the live value stands alone.
		const last = segments.at(-1)?.at(-1);
		if (live && last && time(live) - time(last) <= NEAREST && time(live) > time(last)) segments.at(-1)?.push(live);
	}
	const linePath = (segment: TimelinePoint[], key: "value" | "low" | "high" = "value") =>
		segment.map((point, index) => `${index ? "L" : "M"}${frame.x(time(point)).toFixed(1)} ${y(point[key] ?? 0).toFixed(1)}`).join(" ");

	const valued = points.filter((point): point is TimelinePoint & { value: number } => point.value !== null);
	// Steps hold each value until the next record, and the last one until now: a rate or setting stays in force until it
	// changes, as Now and Previous read it (Nov 25, 2026, user's call: the plot agrees with the values shown). A record
	// with no value (stopped, off) ends the step there. One closed run per stretch in force, for its fill and its line.
	const stepRuns: { line: string; fill: string }[] = [];
	if (lane.kind === "step") {
		let run: { startX: number; d: string } | null = null;
		const close = (x: number) => {
			if (!run) return;
			const line = `${run.d} H${x.toFixed(1)}`;
			stepRuns.push({ line, fill: `${line} V${bottom} H${run.startX.toFixed(1)} Z` });
			run = null;
		};
		for (const point of points) {
			const x = frame.x(time(point));
			if (point.value === null) close(x);
			else if (!run) run = { startX: x, d: `M${x.toFixed(1)} ${y(point.value).toFixed(1)}` };
			else run.d += ` H${x.toFixed(1)} V${y(point.value).toFixed(1)}`;
		}
		close(frame.x(frame.end));
	}
	const cursorPoint = frame.cursor !== null ? timelineValueAt(lane, frame.cursor) : undefined;

	return (
		<svg width={frame.width} height={height} aria-hidden='true' className={cn("block overflow-hidden", laneColors[lane.color])}>
			<Backdrop frame={frame} height={height} />
			{(["low", "high"] as const).map((side) => {
				const limit = lane.limits?.[side];
				return limit !== undefined && limit > low && limit < high ? (
					<line
						key={side}
						data-limit={side}
						x1={0}
						x2={frame.width}
						y1={y(limit)}
						y2={y(limit)}
						strokeDasharray='4 3'
						className={limitTones[side].stroke}
					/>
				) : null;
			})}
			{lane.kind === "band"
				? segments.map((segment, index) => (
						<path
							key={`band-${index}`}
							d={`${linePath(segment, "high")} ${linePath([...segment].reverse(), "low").replace(/^M/, "L")} Z`}
							className='fill-current opacity-15'
						/>
					))
				: null}
			{lane.kind === "line" || lane.kind === "band"
				? segments.map((segment, index) => (
						<path
							key={`line-${index}`}
							d={linePath(segment)}
							fill='none'
							strokeWidth={1.75}
							strokeLinejoin='round'
							className='stroke-current'
						/>
					))
				: null}
			{stepRuns.map((run, index) => (
				<React.Fragment key={`step-${index}`}>
					<path d={run.fill} className='fill-current opacity-12' />
					<path d={run.line} fill='none' strokeWidth={1.75} className='stroke-current' />
				</React.Fragment>
			))}
			{lane.kind === "dots"
				? valued.map((point) => {
						const x = frame.x(time(point));
						if (x < -8 || x > frame.width + 8) return null;
						const dotY = y(point.value);
						// The value under a dot in the lane's top half, over one in its bottom half, so it stays in the lane.
						const textY = dotY < height / 2 ? dotY + 17 : dotY - 7;
						return (
							<g key={point.at}>
								<circle cx={x} cy={dotY} r={3} className='fill-current' />
								{lane.showValues ? (
									<text
										x={Math.min(Math.max(x, 14), frame.width - 14)}
										y={textY}
										textAnchor='middle'
										className='fill-foreground text-sm font-medium tabular-nums'
									>
										{formatTimelineValue(lane, point.value)}
									</text>
								) : null}
							</g>
						);
					})
				: null}
			<Crosshair frame={frame} height={height} />
			{cursorPoint && cursorPoint.value !== null && lane.kind !== "dots" ? (
				<circle
					cx={frame.x(frame.cursor ?? 0)}
					cy={y(cursorPoint.value)}
					r={3}
					strokeWidth={1.5}
					className='fill-card stroke-current'
				/>
			) : null}
		</svg>
	);
}

/* -------------------------------------------------------------------------- */
/* Events                                                                     */
/* -------------------------------------------------------------------------- */

const markerClassName =
	"inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 text-xs leading-[18px] font-semibold whitespace-nowrap";

/** An event as its tooltip and a table read it: "4:02 AM · Lab result: Lactate 4.1". */
const timelineEventWords = (event: TimelineEvent) =>
	`${formatTime(event.at)} · ${event.kind === "alert" && event.severity ? timelineSeverityWords[event.severity] : timelineEventKinds[event.kind].label}: ${event.label}`;

/** A kind's marker: its letter on its color, or the bell (in the severity's color for an alert that has one). */
function TimelineEventMarker({
	kind,
	severity,
	className,
}: {
	kind: TimelineEventKind;
	severity?: TimelineAlertSeverity;
	className?: string;
}) {
	if (kind === "alert" && severity) {
		return (
			<PatientCardAlert
				aria-hidden='true'
				variant={severity}
				iconOnly
				className={cn("h-6 w-6 justify-center p-0 [&>svg]:size-3", className)}
			/>
		);
	}
	const item = timelineEventKinds[kind];
	return (
		<span aria-hidden='true' className={cn(markerClassName, item.className, className)}>
			{item.letter ?? <BellRingIcon className='size-3' />}
		</span>
	);
}

type Marker = { key: string; left: number } & ({ type: "event"; event: TimelineEvent } | { type: "more"; events: TimelineEvent[] });

/**
 * Markers sit at their time. Ones that would overlap sit side by side from the first; past two non-alert events in a
 * run, they all become one neutral cluster showing how many ("4"), listed in its tooltip. Alerts never fold, so each stays one
 * click from its alert.
 */
function layoutMarkers(events: TimelineEvent[], frame: Frame): Marker[] {
	const runs: { x: number; lastX: number; events: TimelineEvent[] }[] = [];
	for (const event of [...events].sort((a, b) => time(a) - time(b))) {
		const x = frame.x(time(event));
		const run = runs.at(-1);
		if (run && x - run.lastX < MARKER + MARKER_GAP) {
			run.events.push(event);
			run.lastX = x;
		} else runs.push({ x, lastX: x, events: [event] });
	}
	const markers: Marker[] = runs.flatMap((run) => {
		const others = run.events.filter((event) => event.kind !== "alert");
		// Past two, the run's events become one cluster, where the first of them was (Nov 24, 2026, user's call).
		const folded = others.length > 2 ? others : [];
		const items: ({ type: "event"; event: TimelineEvent } | { type: "more"; events: TimelineEvent[] })[] = [];
		for (const event of run.events) {
			if (event === folded[0]) items.push({ type: "more", events: folded });
			if (folded.includes(event)) continue;
			items.push({ type: "event", event });
		}
		return items.map((item, index) => ({
			...item,
			key: item.type === "event" ? item.event.id : `more-${item.events[0].id}`,
			left: run.x - MARKER / 2 + index * (MARKER + MARKER_GAP),
		}));
	});
	// Keep every marker inside the lane without covering another: push right past the one before, then back left from
	// the lane's end (a run near now would otherwise slide over the run before it).
	const step = MARKER + MARKER_GAP;
	markers.forEach((marker, index) => {
		marker.left = Math.max(marker.left, index ? markers[index - 1].left + step : 0);
	});
	for (let index = markers.length - 1; index >= 0; index--) {
		const limit = index === markers.length - 1 ? frame.width - MARKER : markers[index + 1].left - step;
		markers[index].left = Math.max(0, Math.min(markers[index].left, limit));
	}
	return markers;
}

/**
 * One marker on the events lane, named in a tooltip; an open alert's bell is a button that opens the alert, and so is an
 * event with `onSelect`, which opens what it's about.
 */
function EventMarker({ marker, onOpenAlert }: { marker: Marker; onOpenAlert?: (alertId: string) => void }) {
	const style = { left: marker.left };
	// A marker only names itself (its tooltip), so the arrow cursor, and its letter isn't selectable text. An open
	// alert's bell, a button, takes the pointer.
	const position = "absolute top-1/2 -translate-y-1/2 cursor-default select-none";

	if (marker.type === "more") {
		return (
			<Tooltip>
				<TooltipTrigger asChild>
					<span aria-hidden='true' style={style} className={cn(position, markerClassName, "bg-foreground text-background")}>
						{marker.events.length}
					</span>
				</TooltipTrigger>
				<TooltipContent side='top' className='flex flex-col items-start'>
					{marker.events.map((event) => (
						<span key={event.id}>{timelineEventWords(event)}</span>
					))}
				</TooltipContent>
			</Tooltip>
		);
	}

	const { event } = marker;
	const words = timelineEventWords(event);
	if (event.kind === "alert" && event.alertId && onOpenAlert) {
		const alertId = event.alertId;
		return (
			<Tooltip>
				<TooltipTrigger asChild>
					<button
						type='button'
						aria-label={`${words}. Open alert`}
						style={style}
						onClick={() => onOpenAlert(alertId)}
						className={cn(position, "group/alert flex cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring")}
					>
						{/* Monitoring's alert badge hover: a dark layer under the bell. */}
						<TimelineEventMarker
							kind='alert'
							severity={event.severity}
							className='relative isolate before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:bg-(--gray-700)/32 before:opacity-0 before:transition-opacity group-hover/alert:before:opacity-100'
						/>
					</button>
				</TooltipTrigger>
				<TooltipContent side='top'>{`${words} · Open alert`}</TooltipContent>
			</Tooltip>
		);
	}
	if (event.onSelect) {
		const action = event.selectLabel ?? "Open";
		return (
			<Tooltip>
				<TooltipTrigger asChild>
					<button
						type='button'
						aria-label={`${words}. ${action}`}
						style={style}
						onClick={event.onSelect}
						className={cn(position, "group/event flex cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring")}
					>
						{/* The alert bell's hover: a dark layer under the marker. */}
						<TimelineEventMarker
							kind={event.kind}
							severity={event.severity}
							className='relative isolate before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:bg-(--gray-700)/32 before:opacity-0 before:transition-opacity group-hover/event:before:opacity-100'
						/>
					</button>
				</TooltipTrigger>
				<TooltipContent side='top'>{`${words} · ${action}`}</TooltipContent>
			</Tooltip>
		);
	}
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<span aria-hidden='true' style={style} className={cn(position, "flex")}>
					<TimelineEventMarker kind={event.kind} severity={event.severity} />
				</span>
			</TooltipTrigger>
			<TooltipContent side='top'>{words}</TooltipContent>
		</Tooltip>
	);
}

/** The events lane: the grid and shading, then each event's marker at its time. */
function EventsLane({ events, frame, onOpenAlert }: { events: TimelineEvent[]; frame: Frame; onOpenAlert?: (alertId: string) => void }) {
	return (
		<div className='relative h-full'>
			<svg width={frame.width} height={EVENTS_HEIGHT} aria-hidden='true' className='absolute inset-0 block overflow-hidden'>
				<Backdrop frame={frame} height={EVENTS_HEIGHT} />
				<Crosshair frame={frame} height={EVENTS_HEIGHT} />
			</svg>
			{layoutMarkers(events, frame).map((marker) => (
				<EventMarker key={marker.key} marker={marker} onOpenAlert={onOpenAlert} />
			))}
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* Header and rows                                                            */
/* -------------------------------------------------------------------------- */

// Every row shares the columns, so the plots line up on one axis: the lane's name and unit, its plot, its earlier value
// (Previous: at the crosshair, else at the window's start), and its value now, to compare the two. The values sit after
// the plot (`right`, the default) or before it (`left`). Cells name their column and row, so the DOM order (name,
// plot, Previous, Now) holds either way; a rule on the left of whatever follows another cell.
const valueLayouts = {
	right: {
		columns: "grid grid-cols-[7.5rem_minmax(0,1fr)_6.5rem_6.5rem] @min-[72rem]:grid-cols-[272px_minmax(0,1fr)_120px_120px]",
		plot: "col-start-2",
		previous: "col-start-3 border-l border-border",
		now: "col-start-4 border-l border-border",
	},
	left: {
		columns: "grid grid-cols-[7.5rem_6.5rem_6.5rem_minmax(0,1fr)] @min-[72rem]:grid-cols-[272px_120px_120px_minmax(0,1fr)]",
		plot: "col-start-4 border-l border-border",
		previous: "col-start-2",
		now: "col-start-3 border-l border-border",
	},
} as const;

/** The time axis as a table head: one column per tick interval, named by its start, the date over a new day's first. */
function TimeHeader({ frame, tickMinutes, lastViewedX }: { frame: Frame; tickMinutes: number; lastViewedX?: number }) {
	const bounds = [frame.start, ...frame.ticks, frame.end];
	const columns = bounds.slice(0, -1).map((from, index) => {
		const labelAt = index === 0 ? floorTick(frame.start, tickMinutes) : from;
		return { from, to: bounds[index + 1], labelAt };
	});
	return (
		<>
			{lastViewedX !== undefined ? (
				<div aria-hidden='true' className='absolute inset-y-0 right-0 bg-info-subtle' style={{ left: lastViewedX }} />
			) : null}
			{columns.map((column, index) => {
				const left = frame.x(column.from);
				const width = frame.x(column.to) - left;
				const previous = columns[index - 1];
				const newDay = previous && new Date(previous.labelAt).toDateString() !== new Date(column.labelAt).toDateString();
				return (
					<div
						key={column.from}
						aria-hidden='true'
						style={{ left, width }}
						className={cn(
							"absolute inset-y-0 flex flex-col items-center justify-center whitespace-nowrap text-foreground",
							index > 0 && "border-l border-border",
						)}
					>
						{/* A sliver of an interval at either end has no room for its name. */}
						{width >= 44 ? (
							<>
								{newDay ? <span className='text-xs'>{dayFormat.format(column.labelAt)}</span> : null}
								<span className='text-sm font-medium'>{tickLabel(column.labelAt, tickMinutes)}</span>
							</>
						) : null}
					</div>
				);
			})}
			{frame.cursor !== null ? (
				<>
					<div aria-hidden='true' className='absolute inset-y-0 w-px bg-foreground/50' style={{ left: frame.x(frame.cursor) }} />
					<span
						aria-hidden='true'
						className='absolute top-1.5 -translate-x-1/2 rounded-sm bg-foreground px-1.5 py-0.5 text-xs text-background tabular-nums'
						style={{ left: Math.min(Math.max(frame.x(frame.cursor), 36), frame.width - 36) }}
					>
						{formatTime(new Date(frame.cursor).toISOString())}
					</span>
				</>
			) : null}
		</>
	);
}

/** A value cell: the reading large, its unit, range or time under it; a stale one dimmed, with its time in amber. */
function ValueCell({
	lane,
	reading,
	className,
	...props
}: Omit<HTMLMotionProps<"div">, "children"> & { lane: TimelineLane; reading?: Reading }) {
	return (
		<motion.div className={cn("flex flex-col items-end justify-center px-3 text-right whitespace-nowrap", className)} {...props}>
			{reading ? (
				<>
					<span className={cn("-mb-[3px] text-lg font-semibold tabular-nums", reading.stale ? "text-muted-foreground" : "text-foreground")}>
						{formatTimelineValue(lane, reading.value)}
						<TimelineValueFlag lane={lane} value={reading.value} />
					</span>
					{reading.detail ? (
						<span className={cn("text-xs", reading.stale ? "text-badge-amber-foreground" : "text-muted-foreground")}>{reading.detail}</span>
					) : null}
				</>
			) : (
				<>
					<span className='-mb-[3px] text-lg text-muted-foreground'>--</span>
					<span className='text-xs text-muted-foreground'>No reading</span>
				</>
			)}
		</motion.div>
	);
}

/* -------------------------------------------------------------------------- */
/* TimelineGrid                                                               */
/* -------------------------------------------------------------------------- */

type TimelineGridProps = Omit<React.ComponentProps<"div">, "children"> & {
	/** The lanes to draw, in order; the grid groups them under their group's heading (`timelineLaneGroups`' order). */
	lanes: TimelineLane[];
	/** The events; those in the window show on the events lane. */
	events: TimelineEvent[];
	/** The window, in ms since the epoch. */
	windowStart: number;
	windowEnd: number;
	/** Minutes between the time axis' ticks (120 for 12 h). */
	tickMinutes: number;
	/**
	 * Minutes an arrow key moves the crosshair (Shift: six times as far).
	 * @default `tickMinutes / 12` (10 minutes on a 12 h window)
	 */
	keyStep?: number;
	/** The head's first cell: "Last 12 h" while the window follows now, else its span. */
	label: string;
	/** The clock (`useCurrentMinute`): Now's time, and how long ago the crosshair is. `null` before the first client render. */
	now: number | null;
	/** When the signed-in clinician last viewed the patient: everything after it is shaded. */
	lastViewedAt?: string;
	/** The bedside monitor's live readings: Now shows them on the lanes they name. */
	liveVitals?: MonitorVitals;
	/** Opens an open alert (its bell on the events lane) in the alert modal. */
	onOpenAlert?: (alertId: string) => void;
	/**
	 * A sideways swipe or Shift+wheel over a plot, or the arrow keys past an edge, scrolls through time: called with the
	 * window's new end, already kept between a window after the first reading and now. Without it, time doesn't scroll.
	 */
	onWindowEndChange?: (windowEnd: number) => void;
	/** Where Previous and Now sit: `right` (default) after the plot, or `left` between each lane's name and its plot. */
	valuesSide?: "right" | "left";
	/**
	 * Shown in place of the lanes when there are none (the page's filters left nothing).
	 * @default "No lanes to show."
	 */
	emptyText?: string;
};

/**
 * For reading a patient's values against the same hours, e.g. what changed before an alert: the Patient details
 * Timeline tab (PRD PDT-030). A head with the window, its time columns, the events lane and Previous / Now; then the
 * lanes, grouped by source, each a name, a plot (dashed limits, gaps drawn as gaps, what's new since the clinician last
 * looked shaded) and two values: Previous (at the crosshair while it's on, else at the window's start) and Now (live
 * from the monitor where it has one). The page owns the window, the filters, a table view and the legend. Use it when
 * the values matter as lines over time, side by side; for lab results by test (range, previous result, status), use
 * LabResultsTable, and for values to read or sort row by row, Table.
 *
 * Keyboard: Tab focuses the chart. ← and → move the crosshair one `keyStep` (six with Shift) and read every lane's value
 * at that moment to screen readers; past an edge they scroll the window, with `onWindowEndChange`. Home and End go to the
 * window's start and end. Escape turns the crosshair off.
 *
 * Figma: [intercept.ds › timeline-grid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1751-17332)
 */
function TimelineGrid({
	lanes,
	events,
	windowStart: start,
	windowEnd: viewEnd,
	tickMinutes,
	keyStep = tickMinutes / 12,
	label,
	now,
	lastViewedAt,
	liveVitals,
	onOpenAlert,
	onWindowEndChange,
	valuesSide = "right",
	emptyText = "No lanes to show.",
	className,
	...props
}: TimelineGridProps) {
	const layout = valueLayouts[valuesSide];
	// Switching sides slides the plot, Previous and Now to their new columns (Motion's layout animation, `layoutSpring`;
	// instant under reduced motion) instead of jumping. Only their position animates (the plot keeps its width, so it
	// never stretches), and `layoutDependency` measures them only when the side changes, not on every crosshair move.
	const { resolve } = useMotionPreference();
	const swap = {
		layout: "position",
		layoutDependency: valuesSide,
		transition: { layout: resolve(layoutSpring) },
	} as const;
	const [rawCursor, setCursor] = React.useState<number | null>(null);
	const [announcement, setAnnouncement] = React.useState("");
	const [width, setWidth] = React.useState(0);
	const plotRef = React.useRef<HTMLDivElement>(null);
	const rootRef = React.useRef<HTMLDivElement>(null);
	const summaryId = React.useId();

	// Now: the clock, or the latest reading before the first client render; never before the window's end.
	const times = [...lanes.flatMap((lane) => lane.points.map(time)), ...events.map(time)];
	const latest = Math.max(...times, viewEnd, 0);
	const end = now === null ? latest : Math.max(now, latest);
	const windowLength = viewEnd - start;
	const earliest = Math.min(...times, end);
	const following = viewEnd >= end;
	// The window's end, kept between a full window after the first reading and now.
	const clampEnd = (at: number) => Math.min(end, Math.max(at, Math.min(end, earliest + windowLength)));
	const scrollTo = (nextEnd: number) => {
		const clamped = clampEnd(nextEnd);
		onWindowEndChange?.(clamped);
		return clamped;
	};
	// A crosshair left outside the window (the page moved it, e.g. back to now) reads nothing.
	const cursor = rawCursor !== null && rawCursor >= start && rawCursor <= viewEnd ? rawCursor : null;

	React.useEffect(() => {
		const element = plotRef.current;
		if (!element) return;
		const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	// A new window length drops the crosshair, which may be outside it.
	React.useEffect(() => setCursor(null), [windowLength]);

	const frame: Frame = {
		start,
		end: viewEnd,
		width,
		ticks: windowTicks(start, viewEnd, tickMinutes),
		lastViewed: lastViewedAt ? Date.parse(lastViewedAt) : undefined,
		cursor,
		x: (at) => ((at - start) / (viewEnd - start)) * width,
	};
	const lastViewedX = frame.lastViewed !== undefined && frame.lastViewed > start ? frame.x(frame.lastViewed) : undefined;
	const windowEvents = events.filter((event) => time(event) >= start && time(event) <= viewEnd);
	// Previous reads the crosshair while it's on, else the window's start; Now always reads now.
	const previousAt = cursor ?? start;

	const readout = (moment: number) =>
		`${formatTime(new Date(moment).toISOString())}: ${lanes
			.map((lane) => {
				const point = timelineValueAt(lane, moment);
				return point?.value != null ? `${lane.label} ${formatTimelineValue(lane, point.value)} ${lane.unit}` : `${lane.label} no reading`;
			})
			.join(", ")}`;

	const moveCursor = (next: number, announce: boolean) => {
		let [from, to] = [start, viewEnd];
		// The keyboard's way to scroll: moving past an edge scrolls the window with it, as far as there's data or now.
		if (announce && onWindowEndChange && (next < from || next > to)) {
			to = scrollTo(next < from ? next + windowLength : next);
			from = to - windowLength;
		}
		const clamped = Math.min(to, Math.max(from, next));
		setCursor(clamped);
		if (announce) setAnnouncement(readout(clamped));
	};

	const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
		const step = keyStep * MINUTE * (event.shiftKey ? 6 : 1);
		const from = cursor ?? viewEnd;
		if (event.key === "ArrowLeft") moveCursor(cursor === null ? viewEnd : from - step, true);
		else if (event.key === "ArrowRight") moveCursor(from + step, true);
		else if (event.key === "Home") moveCursor(start, true);
		else if (event.key === "End") moveCursor(viewEnd, true);
		else if (event.key === "Escape") setCursor(null);
		else return;
		event.preventDefault();
	};

	const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
		const rect = plotRef.current?.getBoundingClientRect();
		if (!rect || !width) return;
		const x = event.clientX - rect.left;
		if (x < 0 || x > rect.width) setCursor(null);
		else moveCursor(start + (x / rect.width) * (viewEnd - start), false);
	};

	// A sideways swipe (or Shift+wheel) over a plot scrolls through time (Nov 25, 2026, user's call); an up-and-down one is
	// left to the page. Not passive, so the browser's own sideways gesture (back / forward) doesn't fire meanwhile. The
	// latest values are read from a ref, so the listener is added once.
	const scrollState = React.useRef({ viewEnd, windowLength, width, scrollTo, setCursor, enabled: !!onWindowEndChange });
	scrollState.current = { viewEnd, windowLength, width, scrollTo, setCursor, enabled: !!onWindowEndChange };
	React.useEffect(() => {
		const root = rootRef.current;
		if (!root) return;
		const onWheel = (event: WheelEvent) => {
			if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
			const target = event.target instanceof Element ? event.target : null;
			if (!target?.closest("[data-timeline-plot]")) return;
			const { viewEnd: from, windowLength: span, width: plotWidth, scrollTo: scroll, setCursor: setAt, enabled } = scrollState.current;
			if (!enabled || !plotWidth) return;
			const pixels = event.deltaX * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? plotWidth : 1);
			event.preventDefault();
			// Content follows the fingers: a swipe left brings later times in.
			const to = scroll(from + (pixels / plotWidth) * span);
			// The crosshair stays under the pointer, reading the moment now there.
			const rect = plotRef.current?.getBoundingClientRect();
			if (rect) {
				const x = event.clientX - rect.left;
				if (x >= 0 && x <= rect.width) setAt(to - span + (x / rect.width) * span);
			}
		};
		root.addEventListener("wheel", onWheel, { passive: false });
		return () => root.removeEventListener("wheel", onWheel);
	}, []);

	// The grid in words for screen readers: each lane's range in the window and its latest value.
	const summary = `${label}. ${lanes
		.map((lane) => {
			const values = lane.points
				.filter((point) => time(point) >= start && time(point) <= viewEnd)
				.flatMap((point) => (point.value === null ? [] : [point.value]));
			const latestValue = timelineValueAt(lane, viewEnd)?.value;
			if (!values.length) return `${lane.label}: no readings in this window.`;
			const [min, max] = [Math.min(...values), Math.max(...values)];
			if (values.length === 1) return `${lane.label} ${min} ${lane.unit}, one reading.`;
			return min === max
				? `${lane.label} ${min} ${lane.unit} throughout.`
				: `${lane.label} ${min} to ${max} ${lane.unit}, latest ${latestValue ?? "none"}.`;
		})
		.join(" ")} ${windowEvents.length} events.`;

	const headCell = "row-span-2 row-start-1 flex flex-col items-center justify-center border-b border-border px-3 text-sm font-semibold text-foreground tabular-nums";

	return (
		<div ref={rootRef} data-slot='timeline-grid' data-values-side={valuesSide} className={cn("@container", className)} {...props}>
			<TooltipProvider>
				<p id={summaryId} className='sr-only'>
					{summary}
				</p>
				<p aria-live='polite' className='sr-only'>
					{announcement}
				</p>
				<div
					role='group'
					tabIndex={0}
					aria-label='Timeline chart. Left and right arrow keys read every lane at one moment, and past either edge scroll through time; Escape returns to now.'
					aria-describedby={summaryId}
					onKeyDown={onKeyDown}
					onPointerMove={onPointerMove}
					onPointerLeave={() => setCursor(null)}
					className='overflow-hidden overscroll-x-contain rounded-lg border border-border outline-none focus-visible:ring-2 focus-visible:ring-ring'
				>
					{/* The head: the window and its time columns over the events lane; Previous and Now span both rows. */}
					<div className={cn(layout.columns, "grid-rows-[56px_32px]")}>
						<div className='col-start-1 row-start-1 flex min-w-0 items-center border-r border-b border-border pr-3 pl-2 text-sm text-foreground'>
							<span className='truncate tabular-nums' title={following ? undefined : label}>
								{label}
							</span>
						</div>
						<motion.div
							ref={plotRef}
							data-timeline-plot=''
							className={cn("row-start-1 relative overflow-hidden border-b border-border", layout.plot)}
							{...swap}
						>
							{width ? <TimeHeader frame={frame} tickMinutes={tickMinutes} lastViewedX={lastViewedX} /> : null}
						</motion.div>
						<motion.div className={cn(headCell, layout.previous)} {...swap}>
							{/* Previous says the moment it reads (Nov 24, 2026, user's call): a lab or charted value shows the
							    result current then, which can be the same one as Now, taken earlier. */}
							{cursor === null ? (
								<>
									Previous
									<span className='text-xs font-normal text-muted-foreground'>
										<span className='sr-only'>, </span>
										{formatTime(new Date(start).toISOString())}
									</span>
								</>
							) : (
								// The crosshair's moment: its time in the head's place, how long ago under it ("~1.5 h ago").
								<>
									{formatTime(new Date(cursor).toISOString())}
									{now !== null ? (
										<span className='text-xs font-normal text-muted-foreground'>
											<span className='sr-only'>, </span>
											{approximateAgo(cursor, now)}
										</span>
									) : null}
								</>
							)}
						</motion.div>
						<motion.div className={cn(headCell, layout.now)} {...swap}>
							Now
							{/* The clock's time, updated each minute (user's call), as Previous shows its moment. */}
							{now !== null ? (
								<span className='text-xs font-normal text-muted-foreground'>
									<span className='sr-only'>, </span>
									{formatTime(new Date(now).toISOString())}
								</span>
							) : null}
						</motion.div>
						<div className='col-start-1 row-start-2 flex items-center border-r border-b border-border pr-3 pl-2 text-sm text-foreground'>
							Events
						</div>
						<motion.div data-timeline-plot='' className={cn("row-start-2 overflow-hidden border-b border-border", layout.plot)} {...swap}>
							{width ? <EventsLane events={windowEvents} frame={frame} onOpenAlert={onOpenAlert} /> : null}
						</motion.div>
					</div>

					{lanes.length ? (
						timelineLaneGroups.map((group) => {
							const groupLanes = lanes.filter((lane) => lane.group === group.id);
							if (!groupLanes.length) return null;
							return (
								<React.Fragment key={group.id}>
									{/* The grid's section band, as the Labs results grid draws its groups (Nov 30, 2026, user's call). */}
									<GridSection>{group.heading}</GridSection>
									{groupLanes.map((lane) => (
										<div key={lane.id} className={cn(layout.columns, "group/lane h-14 border-b border-border last:border-b-0")}>
											{/* Hovering a lane fills the whole row, name, plot, Previous and Now, with a Table row's hover
											    (`bg-muted/50`), so the eye finds which lane the pointer is on (Nov 24, 2026, user's call: the name;
											    the whole row since Nov 25, 2026). The plot draws it in its backdrop (`Backdrop`), over the "since
											    you last looked" shading and under the lines. */}
											<div className='col-start-1 row-start-1 flex min-w-0 items-center justify-between gap-2 border-r border-border pr-3 pl-2 transition-colors group-hover/lane:bg-muted/50'>
												<span className='truncate text-sm font-semibold text-foreground'>{lane.label}</span>
												<span className='shrink-0 text-xs text-muted-foreground'>{lane.unit}</span>
											</div>
											<motion.div data-timeline-plot='' className={cn("row-start-1 relative overflow-hidden", layout.plot)} {...swap}>
												{width ? <LanePlot lane={lane} frame={frame} live={livePoint(lane, liveVitals, end)} /> : null}
											</motion.div>
											<ValueCell
												lane={lane}
												reading={readingAt(lane, previousAt, end, false)}
												className={cn("row-start-1 transition-colors group-hover/lane:bg-muted/50", layout.previous)}
												{...swap}
											/>
											<ValueCell
												lane={lane}
												reading={liveReading(lane, liveVitals) ?? readingAt(lane, end, end, true)}
												className={cn("row-start-1 transition-colors group-hover/lane:bg-muted/50", layout.now)}
												{...swap}
											/>
										</div>
									))}
								</React.Fragment>
							);
						})
					) : (
						<p className='px-3 py-4 text-sm text-muted-foreground'>{emptyText}</p>
					)}
				</div>
			</TooltipProvider>
		</div>
	);
}

export {
	TimelineGrid,
	TimelineEventMarker,
	TimelineValueFlag,
	formatTimelineValue,
	timelineEventKindOrder,
	timelineEventKinds,
	timelineEventWords,
	timelineLaneGroups,
	timelineSeverityWords,
	timelineValueAt,
	limitTones as timelineLimitTones,
	type PatientTimeline,
	type TimelineAlertSeverity,
	type TimelineEvent,
	type TimelineEventKind,
	type TimelineGridProps,
	type TimelineLane,
	type TimelineLaneColor,
	type TimelineLaneGroup,
	type TimelinePoint,
};
