import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRightToLineIcon, ChartLineIcon, TableIcon } from "lucide-react";

import { NoData } from "@/components/feedback/no-data";
import { ColumnsLeftAlignedIcon } from "@/components/icons/columns-left-aligned-icon";
import { ColumnsRightAlignedIcon } from "@/components/icons/columns-right-aligned-icon";

import { Button } from "@/components/buttons/button";
import type { MonitorVitals } from "@/components/data-display/patient-monitor";
import {
	formatTimelineValue,
	TimelineEventMarker,
	timelineEventKindOrder,
	timelineEventKinds,
	TimelineGrid,
	timelineLaneGroups,
	timelineSeverityWords,
	timelineValueAt,
	TimelineValueFlag,
	type PatientTimeline,
	type TimelineAlertSeverity,
	type TimelineEvent,
	type TimelineEventKind,
	type TimelineLane,
	type TimelineLaneColor,
	type TimelineLaneGroup,
	type TimelinePoint,
} from "@/components/data-display/timeline-grid";
import { FilterBar, FilterBarChip, FilterBarControls, FilterBarFilters } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { exitTransition, standardTransition, useMotionPreference } from "@/lib/motion";

import { SegmentedToggle, type ToggleOption } from "../../monitoring/view-controls";
import { formatDateTime, formatTime } from "../section-parts";
import type { PatientChart } from "./chart-section";
import { labTests, type PatientLabTrends } from "./lab-trends";

// Patient details › Timeline (PRD PDT-030–PDT-032): the patient's monitor, pump, ventilator and lab values and the
// events between them on one time axis, so cause and effect line up. The grid itself (lanes, events, crosshair,
// Previous / Now) is UCL's TimelineGrid; this tab adds the filter bar, the window, the table view and the legend.

type TimelineSectionProps = {
	timeline: PatientTimeline;
	/** When the signed-in clinician last viewed the patient: everything after it is shaded. */
	lastViewedAt?: string;
	/** The bedside monitor's live readings: Now shows them on the lanes they name. */
	liveVitals?: MonitorVitals;
	/** Opens an open alert (its bell on the events lane) in the alert modal. */
	onOpenAlert?: (alertId: string) => void;
};

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

const MINUTE = 60_000;

// 15 m, 30 m and 1 h for the ICU's minute-by-minute view (PDT-030, Nov 24, 2026); 12 h is the default.
const windows = [
	{ id: "15m", label: "15 m", name: "15 min", minutes: 15, tickMinutes: 5, tableMinutes: 1, keyStep: 0.5 },
	{ id: "30m", label: "30 m", name: "30 min", minutes: 30, tickMinutes: 5, tableMinutes: 5, keyStep: 1 },
	{ id: "1h", label: "1 h", name: "1 h", minutes: 60, tickMinutes: 10, tableMinutes: 5, keyStep: 1 },
	{ id: "6h", label: "6 h", name: "6 h", minutes: 360, tickMinutes: 60, tableMinutes: 30, keyStep: 5 },
	{ id: "12h", label: "12 h", name: "12 h", minutes: 720, tickMinutes: 120, tableMinutes: 60, keyStep: 10 },
	{ id: "24h", label: "24 h", name: "24 h", minutes: 1440, tickMinutes: 240, tableMinutes: 120, keyStep: 20 },
] as const;

type TimelineWindow = (typeof windows)[number];
type TimelineWindowId = TimelineWindow["id"];
type TimelineView = "chart" | "table";

const windowOptions: ToggleOption<TimelineWindowId>[] = windows.map(({ id, label }) => ({ id, label }));
const viewOptions: ToggleOption<TimelineView>[] = [
	{ id: "chart", label: "Chart", icon: ChartLineIcon },
	{ id: "table", label: "Table", icon: TableIcon },
];

type ValuesSide = "left" | "right";
// Where Previous and Now sit (Dec 2, 2026, user's call; Intercept-Live `376:9069`): right of the plot (default) or
// between each lane's name and its plot. The left option comes first, as in Figma.
const sideOptions: ToggleOption<ValuesSide>[] = [
	{ id: "left", label: "Previous and Now on the left", icon: ColumnsLeftAlignedIcon },
	{ id: "right", label: "Previous and Now on the right", icon: ColumnsRightAlignedIcon },
];

/**
 * The side is the clinician's preference, as Lab trends' range is: the last one picked stays when they open another
 * patient and after a reload; right until they pick one. Kept in the browser here; an app keeps it with the user's
 * other preferences. Storage can be missing or blocked (a private window), so every read and write is guarded.
 */
const valuesSideKey = "intercept-live.timeline.values-side";
/** The last pick in this page, so moving between patients keeps it even where storage is blocked. */
let pickedValuesSide: ValuesSide | undefined;
function storedValuesSide(): ValuesSide {
	if (pickedValuesSide) return pickedValuesSide;
	try {
		const stored = typeof window === "undefined" ? null : window.localStorage.getItem(valuesSideKey);
		return stored === "left" ? "left" : "right";
	} catch {
		return "right";
	}
}
function storeValuesSide(side: ValuesSide) {
	pickedValuesSide = side;
	try {
		window.localStorage.setItem(valuesSideKey, side);
	} catch {
		// Not kept past a reload: the pick still holds across patients until then.
	}
}

const time = (point: { at: string }) => Date.parse(point.at);

/** A reading's time, with its date when it's from another day. */
const readingTime = (at: string, now: number) =>
	new Date(at).toDateString() === new Date(now).toDateString() ? formatTime(at) : formatDateTime(at);

/* -------------------------------------------------------------------------- */
/* Table alternative                                                          */
/* -------------------------------------------------------------------------- */

const intervalWords = (minutes: number) => (minutes >= 60 ? `${minutes / 60} h` : `${minutes} min`);

/** The chart as tables (PDP-AC-17): each lane's value at regular times, newest first, then the events. */
function TimelineTable({
	timeline,
	timeWindow,
	start,
	end,
}: {
	timeline: PatientTimeline;
	timeWindow: TimelineWindow;
	start: number;
	end: number;
}) {
	const interval = timeWindow.tableMinutes * MINUTE;
	// Now, then round times back to the window's start (10:30, 10:00…), so rows read like a flowsheet.
	const times: number[] = [end];
	const zone = new Date(end).getTimezoneOffset() * MINUTE;
	for (let at = Math.floor((end - zone) / interval) * interval + zone; at >= start; at -= interval) {
		if (at < end) times.push(at);
	}
	const events = timeline.events.filter((event) => time(event) >= start && time(event) <= end).reverse();

	const cell = (lane: TimelineLane, at: number) => {
		if (lane.kind === "dots") {
			const result = lane.points.find((point) => point.value !== null && time(point) > at - interval && time(point) <= at);
			return result?.value != null ? (
				<>
					{formatTimelineValue(lane, result.value)}
					<TimelineValueFlag lane={lane} value={result.value} />
				</>
			) : null;
		}
		const point = timelineValueAt(lane, at);
		return point?.value != null ? (
			<>
				{formatTimelineValue(lane, point.value)}
				<TimelineValueFlag lane={lane} value={point.value} />
			</>
		) : (
			<span className='text-muted-foreground'>--</span>
		);
	};

	return (
		<div className='flex flex-col gap-4'>
			{/* `data-timeline-table`: a sideways swipe here scrolls through time once the table can't scroll further sideways. */}
			<div data-timeline-table='' className='overflow-x-auto overscroll-x-contain rounded-lg border border-border'>
				<table className='w-full text-sm'>
					<caption className='sr-only'>
						Values every {intervalWords(timeWindow.tableMinutes)}, newest first. Lab results show in the interval they resulted in.
					</caption>
					<thead className='bg-background-subtle text-xs text-muted-foreground'>
						<tr>
							<th scope='col' className='px-3 py-2 text-left font-medium'>
								Time
							</th>
							{timeline.lanes.map((lane) => (
								<th key={lane.id} scope='col' className='px-3 py-2 text-right font-medium whitespace-nowrap'>
									{lane.label}
									<span className='block font-normal'>{lane.unit}</span>
								</th>
							))}
						</tr>
					</thead>
					<tbody className='divide-y divide-border-muted'>
						{times.map((at) => (
							<tr key={at}>
								<th scope='row' className='px-3 py-2 text-left font-medium whitespace-nowrap text-foreground'>
									{formatTime(new Date(at).toISOString())}
								</th>
								{timeline.lanes.map((lane) => (
									<td key={lane.id} className='px-3 py-2 text-right font-mono tabular-nums whitespace-nowrap'>
										{cell(lane, at)}
									</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<div data-timeline-table='' className='overflow-x-auto overscroll-x-contain rounded-lg border border-border'>
				<table className='w-full text-sm'>
					<caption className='sr-only'>Events, newest first.</caption>
					<thead className='bg-background-subtle text-xs text-muted-foreground'>
						<tr>
							<th scope='col' className='px-3 py-2 text-left font-medium'>
								Time
							</th>
							<th scope='col' className='px-3 py-2 text-left font-medium'>
								Type
							</th>
							<th scope='col' className='px-3 py-2 text-left font-medium'>
								Event
							</th>
						</tr>
					</thead>
					<tbody className='divide-y divide-border-muted'>
						{events.length ? (
							events.map((event) => (
								<tr key={event.id}>
									<td className='px-3 py-2 whitespace-nowrap text-foreground'>{formatTime(event.at)}</td>
									<td className='px-3 py-2 whitespace-nowrap text-muted-foreground'>
										<span className='inline-flex items-center gap-2'>
											<TimelineEventMarker kind={event.kind} severity={event.severity} />
											{event.kind === "alert" && event.severity
												? timelineSeverityWords[event.severity]
												: timelineEventKinds[event.kind].label}
										</span>
									</td>
									<td className='px-3 py-2 text-foreground'>
										{/* An event that opens something (a specialist consult's card) does here too, as on the events lane. */}
										{event.onSelect ? (
											<button
												type='button'
												onClick={event.onSelect}
												aria-label={`${event.label}. ${event.selectLabel ?? "Open"}`}
												className='rounded-sm text-left underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
											>
												{event.label}
											</button>
										) : (
											event.label
										)}
									</td>
								</tr>
							))
						) : (
							<tr>
								<td colSpan={3} className='px-3 py-2 text-muted-foreground'>
									No events in this window.
								</td>
							</tr>
						)}
					</tbody>
				</table>
			</div>
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* TimelineSection                                                            */
/* -------------------------------------------------------------------------- */

/**
 * The patient's Timeline (PRD PDT-030): a filter bar (search, a chip per lane group, the window and chart or table),
 * then the TimelineGrid (an events lane and the Monitor, Pump, Ventilator, Oxygen and Labs lanes on one time axis over
 * 15 min to 24 h, each ending in Previous beside Now) and its legend, or the table view.
 *
 * Figma: [Intercept-Live › Timeline](https://www.figma.com/design/EKg9ovtsHlQoK3DAS0F5IM/Intercept-Live?node-id=311-8791)
 */
function TimelineSection({ timeline, lastViewedAt, liveVitals, onOpenAlert }: TimelineSectionProps) {
	const now = useCurrentMinute();
	const { prefersReducedMotion, resolve } = useMotionPreference();
	// 12 h by default (Nov 11, 2026, user's call): its table is hourly, the old flowsheet's step.
	const [windowId, setWindowId] = React.useState<TimelineWindowId>("12h");
	const [view, setView] = React.useState<TimelineView>("chart");
	const [valuesSide, setValuesSide] = React.useState<ValuesSide>(storedValuesSide);
	const pickValuesSide = (side: ValuesSide) => {
		setValuesSide(side);
		storeValuesSide(side);
	};
	const [query, setQuery] = React.useState("");
	const [pickedGroups, setPickedGroups] = React.useState<TimelineLaneGroup[]>([]);

	const timeWindow = windows.find((item) => item.id === windowId) ?? windows[4];
	// Before the first client render there's no clock; the latest reading stands in for it. The clock ticks each minute,
	// so a reading or event newer than its last tick moves the end up to it, rather than falling off the right edge.
	const latest = Math.max(...timeline.lanes.flatMap((lane) => lane.points.map(time)), ...timeline.events.map(time), 0);
	const end = now === null ? latest : Math.max(now, latest);
	const windowLength = timeWindow.minutes * MINUTE;
	// Scrolling through time (Nov 25, 2026, user's call): `anchor` is the window's right edge while scrolled back, held at
	// that moment (it doesn't drift as the clock ticks); `null` follows now. It goes from the patient's first reading (a
	// full window after it) up to now. Now always reads now; the plot, Previous and the table follow the window.
	const [anchor, setAnchor] = React.useState<number | null>(null);
	const earliest = Math.min(...timeline.lanes.flatMap((lane) => lane.points.map(time)), ...timeline.events.map(time), end);
	const clampEnd = (at: number) => Math.min(end, Math.max(at, Math.min(end, earliest + windowLength)));
	const viewEnd = anchor === null ? end : clampEnd(anchor);
	const following = viewEnd >= end;
	const start = viewEnd - windowLength;
	const scrollTo = (nextEnd: number) => {
		const clamped = clampEnd(nextEnd);
		setAnchor(clamped >= end ? null : clamped);
		return clamped;
	};

	// What the filter bar leaves: lanes in the picked groups (all when none is picked) whose name or group matches the
	// search, and events that match it. Every kind of event shows (no events menu since Nov 24, 2026, user's call).
	const search = query.trim().toLowerCase();
	const presentGroups = timelineLaneGroups.filter((group) => timeline.lanes.some((lane) => lane.group === group.id));
	const presentKinds = timelineEventKindOrder.filter((kind) => timeline.events.some((event) => event.kind === kind));
	const lanes = timeline.lanes.filter((lane) => {
		const group = timelineLaneGroups.find((item) => item.id === lane.group);
		if (pickedGroups.length && !pickedGroups.includes(lane.group)) return false;
		return !search || [lane.label, group?.label, group?.heading].some((text) => text?.toLowerCase().includes(search));
	});
	const events = timeline.events.filter(
		(event) => !search || `${event.label} ${timelineEventKinds[event.kind].label}`.toLowerCase().includes(search),
	);
	const shown: PatientTimeline = { lanes, events };
	const lastViewed = lastViewedAt ? Date.parse(lastViewedAt) : undefined;

	// A sideways swipe (or Shift+wheel) over the table view scrolls through time too (Nov 25, 2026, user's call; the grid
	// handles its own plots). The table's own sideways scroll (more lanes than fit) goes first, and time scrolls once it's
	// at that edge. Not passive, so the browser's own sideways gesture (back / forward) doesn't fire meanwhile. The
	// latest values are read from a ref, so the listener is added once.
	const sectionRef = React.useRef<HTMLDivElement>(null);
	const scrollState = React.useRef({ viewEnd, windowLength, scrollTo });
	scrollState.current = { viewEnd, windowLength, scrollTo };
	React.useEffect(() => {
		const section = sectionRef.current;
		if (!section) return;
		const onWheel = (event: WheelEvent) => {
			if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
			const target = event.target instanceof Element ? event.target : null;
			const table = target?.closest<HTMLElement>("[data-timeline-table]");
			if (!table) return;
			const { viewEnd: from, windowLength: span, scrollTo: scroll } = scrollState.current;
			const scale = table.clientWidth;
			if (!scale) return;
			const pixels = event.deltaX * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scale : 1);
			const room = pixels > 0 ? table.scrollWidth - table.clientWidth - table.scrollLeft : table.scrollLeft;
			if (room > 1) return;
			event.preventDefault();
			// Content follows the fingers: a swipe left brings later times in.
			scroll(from + (pixels / scale) * span);
		};
		section.addEventListener("wheel", onWheel, { passive: false });
		return () => section.removeEventListener("wheel", onWheel);
	}, []);

	// The window's span when scrolled back. One day says its date once, before the first time ("Nov 24, 2:40 AM – 2:40
	// PM"), none when it's today ("10:05 AM – 11:05 AM"); across midnight each time has its date (Nov 25, 2026, user's call:
	// don't repeat the date).
	const rangeLabel = (() => {
		const [from, to] = [new Date(start).toISOString(), new Date(viewEnd).toISOString()];
		if (new Date(start).toDateString() !== new Date(viewEnd).toDateString()) return `${formatDateTime(from)} – ${formatDateTime(to)}`;
		return `${readingTime(from, end)} – ${formatTime(to)}`;
	})();

	if (!timeline.lanes.length) return <NoData>No values recorded for this patient yet.</NoData>;

	return (
		<div ref={sectionRef} className='@container flex flex-col gap-6'>
			<FilterBar aria-label='Timeline filters'>
				<FilterBarFilters>
					<SearchInput label='Search the timeline' value={query} onValueChange={setQuery} />
					{presentGroups.length > 1
						? presentGroups.map((group) => (
								<FilterBarChip
									key={group.id}
									pressed={pickedGroups.includes(group.id)}
									onPressedChange={(pressed) =>
										setPickedGroups((current) => (pressed ? [...current, group.id] : current.filter((item) => item !== group.id)))
									}
								>
									{group.label}
								</FilterBarChip>
							))
						: null}
				</FilterBarFilters>
				<FilterBarControls className='gap-3'>
					{/* Scrolled back (chart or table): Now, before the window, brings it back to now. It opens its width as it
					    comes in, so the window toggle slides over rather than jumping. */}
					<AnimatePresence initial={false}>
						{following ? null : (
							<motion.div
								key='back-to-now'
								// Closed, its width and the row's 12px gap after it are both taken back (`marginRight`), so nothing
								// jumps when it leaves. Clipped while it moves, then not, so its focus ring shows.
								initial={prefersReducedMotion ? { opacity: 0 } : { width: 0, marginRight: -12, opacity: 0, overflow: "hidden" }}
								animate={{
									width: "auto",
									marginRight: 0,
									opacity: 1,
									transition: resolve(standardTransition),
									transitionEnd: { overflow: "visible" },
								}}
								exit={
									prefersReducedMotion
										? { opacity: 0, transition: resolve(exitTransition) }
										: { width: 0, marginRight: -12, opacity: 0, overflow: "hidden", transition: resolve(exitTransition) }
								}
								className='flex shrink-0 justify-end'
							>
								{/* Solid (Nov 25, 2026, user's call): the way out of a scrolled-back view stands out. */}
								<Button variant='neutral' size='md' aria-label='Back to now' onClick={() => setAnchor(null)}>
									<ArrowRightToLineIcon aria-hidden='true' />
									Now
								</Button>
							</motion.div>
						)}
					</AnimatePresence>
					<SegmentedToggle label='Time window' options={windowOptions} value={windowId} onValueChange={setWindowId} />
					{/* Disabled in the table view, which has no Previous and Now columns, so the toolbar doesn't shift. */}
					<SegmentedToggle
						label='Previous and Now position'
						options={sideOptions}
						value={valuesSide}
						onValueChange={pickValuesSide}
						iconOnly
						disabled={view === "table"}
					/>
					<SegmentedToggle label='View' options={viewOptions} value={view} onValueChange={setView} iconOnly />
				</FilterBarControls>
			</FilterBar>

			{view === "table" ? (
				<TimelineTable timeline={shown} timeWindow={timeWindow} start={start} end={viewEnd} />
			) : (
				<>
					<TimelineGrid
						lanes={lanes}
						events={events}
						windowStart={start}
						windowEnd={viewEnd}
						tickMinutes={timeWindow.tickMinutes}
						keyStep={timeWindow.keyStep}
						// Following now: "Last 1 h". Scrolled back: the window's span (Now, by the window toggle, returns).
						label={following ? `Last ${timeWindow.name}` : rangeLabel}
						now={now}
						lastViewedAt={lastViewedAt}
						liveVitals={liveVitals}
						onOpenAlert={onOpenAlert}
						onWindowEndChange={(next) => scrollTo(next)}
						valuesSide={valuesSide}
						emptyText='No values match these filters.'
					/>

					<ul aria-label='Legend' className='flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground'>
						{/* The markers' key: each kind the patient's timeline has, its letter or the bell. */}
						{presentKinds.map((kind) => (
							<li key={kind} className='flex items-center gap-1.5'>
								<TimelineEventMarker
									kind={kind}
									severity={kind === "alert" ? "critical" : undefined}
									className='h-4 w-auto min-w-4 px-1 text-[10px] leading-none [&>svg]:size-2.5'
								/>
								{kind === "alert" ? "Alert, in its severity's color" : timelineEventKinds[kind].label}
							</li>
						))}
						<li className='flex items-center gap-1.5'>
							<span aria-hidden='true' className='w-4 border-t border-dashed border-severity-high/60' />
							High limit
						</li>
						<li className='flex items-center gap-1.5'>
							<span aria-hidden='true' className='w-4 border-t border-dashed border-severity-low/60' />
							Low limit
						</li>
						{lastViewed !== undefined && lastViewed > start ? (
							<li className='flex items-center gap-1.5'>
								<span aria-hidden='true' className='size-3 rounded-[2px] border border-dashed border-info bg-info-subtle' />
								Since you last looked
							</li>
						) : null}
						<li>Gaps in a line mean no data.</li>
					</ul>
				</>
			)}
		</div>
	);
}


/**
 * The Timeline's lab lanes are the Labs tab's results (Nov 30, 2026, user's call: "data should be consistent within the
 * patient"): a lane for every test with a numeric result in the record's chart, in the Results table's order, each
 * result where Lab trends draws it (its collection time, else when it resulted), from the same series (`labTests`: Lab
 * trends' history, then the chart's previous and latest results), against the lab's reference range. The record's own
 * lab lanes (`source` "Lab") give way to them; a Labs lane from another source (fingerstick glucose) stays, after them.
 */
function withLabLanes(timeline: PatientTimeline, chart: PatientChart | undefined, trends: PatientLabTrends | undefined): PatientTimeline {
	if (!chart) return timeline;
	const decimalsOf = (text: string) => text.match(/\.(\d+)/)?.[1].length ?? 0;
	const labLanes: TimelineLane[] = labTests(chart, trends).map((test, index) => ({
		id: `lab-${test.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
		group: "labs",
		label: test.name,
		unit: test.unit ?? "",
		kind: "dots",
		color: index % 2 ? "lab-2" : "lab",
		source: "Lab",
		limits: test.range,
		showValues: true,
		decimals: Math.max(0, ...test.points.map((point) => decimalsOf(point.text))),
		points: test.points.map((point) => ({ at: new Date(point.at).toISOString(), value: point.value })),
	}));
	const others = timeline.lanes.filter((lane) => !(lane.group === "labs" && lane.source === "Lab"));
	const firstOtherLab = others.findIndex((lane) => lane.group === "labs");
	const at = firstOtherLab === -1 ? others.length : firstOtherLab;
	return { ...timeline, lanes: [...others.slice(0, at), ...labLanes, ...others.slice(at)] };
}


export {
	TimelineSection,
	withLabLanes,
	type PatientTimeline,
	type TimelineAlertSeverity,
	type TimelineEvent,
	type TimelineEventKind,
	type TimelineLane,
	type TimelineLaneColor,
	type TimelineLaneGroup,
	type TimelinePoint,
	type TimelineSectionProps,
};
