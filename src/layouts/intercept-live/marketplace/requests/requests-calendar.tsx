import * as React from "react";
import { MoonIcon, SunIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { CalendarNavigation } from "@/components/navigation/calendar-navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/navigation/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { Typography } from "@/components/typography/typography";
import { fadeVariants, slideVariants, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import {
	FIRST_HOUR_IN_VIEW,
	HOUR,
	HOUR_HEIGHT,
	MonthWeekdays,
	addDays,
	formatTime,
	isSameDay,
	monthWeeks,
	startOfDay,
	startOfWeek,
} from "../../schedule/schedule-calendar";
import { uncoveredShiftClassName } from "../../shared/uncovered-shift";
import { periodKey, periodTitle, stepPeriod, viewLabels, type ScheduleView } from "../../schedule/schedule-panel";
import { coverageStatusWords, requestDiscipline, type CoverageRequest, type CoverageRequestStatus } from "./requests-parts";

// Marketplace › Requests' Calendar view (PRD Marketplace MKT-040): the shift coverage requests on Schedule's calendar
// (Month, Week, Day), each in its status's color. Consults aren't on it: a consult is for now, not for a day's shift.

/** Month, Week or Day, as Schedule's. */
type RequestsCalendarView = ScheduleView;

/**
 * A chip's colors: its status badge's (`coverageStatusWords`), so a status reads the same in the table and on the
 * calendar (DESIGN.md "Requests' calendar chips take the status colors"). Cancelled is struck through as well, being
 * no longer needed.
 */
const chipTones: Record<string, string> = {
	yellow: "bg-badge-yellow text-badge-yellow-foreground",
	amber: "bg-badge-amber text-badge-amber-foreground",
	blue: "bg-badge-blue text-badge-blue-foreground",
	green: "bg-badge-green text-badge-green-foreground",
	red: "bg-badge-red text-badge-red-foreground",
	secondary: "bg-neutral-muted text-muted-foreground line-through decoration-muted-foreground/60",
};

const statusTone = (status: CoverageRequestStatus) => {
	const { variant, className } = coverageStatusWords[status];
	return cn(chipTones[variant ?? "secondary"], className);
};

/** Nobody on the shift (Open, Unfilled): dashed, as Schedule draws an open shift (`coverageStatusWords[…].dashed`). */
const isDashed = (status: CoverageRequestStatus) => coverageStatusWords[status].dashed === true;

/**
 * A chip's or block's colors: its status's, or, with nobody on the shift, a dashed border in its tone and no fill
 * (`uncoveredShiftClassName`); `surface` fills such a block with the page's background over the hour lines. Keep it in
 * step with Schedule's `shift.open` (DESIGN.md "Open and Unfilled are dashed wherever they show").
 */
const shiftTone = (status: CoverageRequestStatus, surface?: "background") =>
	isDashed(status)
		? cn(statusTone(status), uncoveredShiftClassName, surface === "background" && "bg-background")
		: statusTone(status);

const time = (iso: string) => new Date(iso).getTime();

/** The shift's day in its hospital's own time zone, as a key: "2026-12-27". */
const shiftDayKey = (request: CoverageRequest) =>
	new Intl.DateTimeFormat("en-CA", { timeZone: request.timeZone }).format(new Date(request.start));

/** A calendar day as the same key. */
const dayKey = (day: Date) =>
	`${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;

/**
 * An instant as its hospital's wall clock, a local Date with the same date and time: the week and day grids place a
 * shift by its hospital's hours, as the month places it on its hospital's day.
 */
function wallClock(iso: string, timeZone: string) {
	const parts = Object.fromEntries(
		new Intl.DateTimeFormat("en-US", {
			timeZone,
			hourCycle: "h23",
			year: "numeric",
			month: "numeric",
			day: "numeric",
			hour: "numeric",
			minute: "numeric",
		})
			.formatToParts(new Date(iso))
			.map((part) => [part.type, Number(part.value)]),
	);
	return new Date(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
}

/**
 * Whether a shift is in the period on screen, as the calendar places it: on Month, its start is on one of the month's own
 * days (not the next month's first days in the last week); on Week and Day, any of its hours are. The page counts its
 * title and its quick filters with it.
 */
function isInPeriod(request: CoverageRequest, view: RequestsCalendarView, date: Date) {
	if (view === "month") return shiftDayKey(request).startsWith(dayKey(date).slice(0, 7));
	const from = view === "week" ? startOfWeek(date) : startOfDay(date);
	const to = addDays(from, view === "week" ? 7 : 1);
	return wallClock(request.start, request.timeZone) < to && wallClock(request.end, request.timeZone) > from;
}

/**
 * Schedule's day or night icon (sun, moon) for a shift, from its start in its hospital's hours: from 5 AM to before
 * 5 PM it's a day shift. A request has no kind of its own; this keeps the chips and blocks drawn as Schedule's.
 */
const shiftIcon = (request: CoverageRequest) => {
	const hour = wallClock(request.start, request.timeZone).getHours();
	return hour >= 5 && hour < 17 ? SunIcon : MoonIcon;
};

/** "7 AM": the shift's start in its hospital's hours. */
const startHour = (request: CoverageRequest) =>
	new Intl.DateTimeFormat("en-US", { hour: "numeric", timeZone: request.timeZone }).format(new Date(request.start));

/**
 * "7:00 AM – 7:00 PM MT", as the table's When; `zoneName` "longGeneric" spells the zone out ("… Mountain Time"), for
 * the hover card and the accessible name, where the abbreviation would be unexplained.
 */
function shiftHours(request: CoverageRequest, zoneName: "shortGeneric" | "longGeneric" = "shortGeneric") {
	const hour = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: request.timeZone });
	const zone =
		new Intl.DateTimeFormat("en-US", { timeZone: request.timeZone, timeZoneName: zoneName })
			.formatToParts(new Date(request.start))
			.find((part) => part.type === "timeZoneName")?.value ?? "";
	return `${hour.format(new Date(request.start))} – ${hour.format(new Date(request.end))} ${zone}`;
}

/** The hospital's first word on a chip ("Bridgeport"); "Regional West" stays whole. */
const shortHospital = (name: string) => (name.startsWith("Regional") ? name : name.split(" ")[0]);

/** A shift request's accessible name: role, unit, hospital, hours, status and who's booked. */
const shiftRequestLabel = (request: CoverageRequest, hospitalName: string) =>
	`${requestDiscipline(request)}, ${request.unit}, ${hospitalName}, ${shiftHours(request, "longGeneric")}, ${coverageStatusWords[request.status].label}${request.assignee ? `, ${request.assignee.name}` : ""}`;

/** Whether a shift says who's booked: not on a clinician's own schedule, where it's always them. */
const ShowAssigneeContext = React.createContext(true);

/** The whole request in a tooltip over a chip or a block. */
function ShiftRequestTooltip({
	request,
	hospitalName,
	children,
}: {
	request: CoverageRequest;
	hospitalName: string;
	children: React.ReactElement;
}) {
	const showAssignee = React.useContext(ShowAssigneeContext);
	return (
		<Tooltip>
			<TooltipTrigger asChild>{children}</TooltipTrigger>
			<TooltipContent side='top' className='flex max-w-72 flex-col items-start gap-0.5'>
				<span className='font-semibold'>
					{requestDiscipline(request)} · {request.unit} · {hospitalName}
				</span>
				<span>{shiftHours(request, "longGeneric")}</span>
				<span>
					{coverageStatusWords[request.status].label}
					{showAssignee && request.assignee ? ` · ${request.assignee.name}` : ""}
				</span>
			</TooltipContent>
		</Tooltip>
	);
}

/**
 * One shift on the month: its start and role, and on All hospitals its hospital, in its status's colors. The whole
 * request in a tooltip and in its name; a click opens its details.
 */
function ShiftRequestChip({
	request,
	hospitalName,
	showHospital,
	onOpen,
}: {
	request: CoverageRequest;
	hospitalName: string;
	showHospital: boolean;
	onOpen: () => void;
}) {
	const showAssignee = React.useContext(ShowAssigneeContext);
	const Icon = shiftIcon(request);
	// Schedule's chip (`ShiftChip`): the day or night icon, then the start and the label, one medium line.
	return (
		<ShiftRequestTooltip request={request} hospitalName={hospitalName}>
			<button
				type='button'
				aria-haspopup='dialog'
				aria-label={shiftRequestLabel(request, hospitalName)}
				onClick={onOpen}
				className={cn(
					"flex h-6 w-full min-w-0 shrink-0 items-center gap-1.5 rounded-md px-1.5 text-left text-xs font-medium transition-[filter] hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
					shiftTone(request.status),
				)}
			>
				<Icon className='size-3 shrink-0' aria-hidden />
				<span className='truncate'>
					{startHour(request)}{" "}
					{showAssignee
						? [request.role, showHospital && shortHospital(hospitalName)].filter(Boolean).join(" · ")
						: // Their own schedule: always their discipline, so where comes first.
							`${shortHospital(hospitalName)} · ${request.unit}`}
				</span>
			</button>
		</ShiftRequestTooltip>
	);
}

/* -------------------------------------------------------------------------- */
/* Month                                                                      */
/* -------------------------------------------------------------------------- */

// A day shows this many chips, then "+n more", as Schedule's month view.
const MAX_CHIPS = 3;

type GridProps = {
	shifts: CoverageRequest[];
	today: Date;
	hospitalName: (id: string) => string;
	showHospital: boolean;
	onOpenRequest: (id: string) => void;
};

/**
 * The month, Sunday first, each day its shifts in their hospital's own day (at most three, then "+n more"). As on
 * Schedule, a day's date and its "+n more" open that day.
 */
function MonthGrid({ month, shifts, today, hospitalName, showHospital, onOpenRequest, onOpenDay }: GridProps & { month: Date; onOpenDay: (day: Date) => void }) {
	const weeks = monthWeeks(month);
	const byDay = React.useMemo(() => {
		const map = new Map<string, CoverageRequest[]>();
		for (const shift of [...shifts].sort((a, b) => time(a.start) - time(b.start))) {
			const key = shiftDayKey(shift);
			map.set(key, [...(map.get(key) ?? []), shift]);
		}
		return map;
	}, [shifts]);

	return (
		<div className='flex min-h-0 flex-1 flex-col overflow-hidden rounded-card border border-border'>
			<MonthWeekdays week={weeks[0]} />
			<ol className='grid flex-1 auto-rows-fr grid-cols-7' aria-label={month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}>
				{weeks.flat().map((day, index) => {
					const dayShifts = byDay.get(dayKey(day)) ?? [];
					const inMonth = day.getMonth() === month.getMonth();
					const isToday = isSameDay(day, today);
					const hidden = dayShifts.length - MAX_CHIPS;
					const open = dayShifts.filter((shift) => shift.status === "open").length;
					return (
						<li
							key={day.toISOString()}
							className={cn(
								"flex min-h-28 min-w-0 flex-col gap-1 overflow-hidden border-border px-1.5 py-2",
								index % 7 !== 6 && "border-r",
								index < weeks.length * 7 - 7 && "border-b",
								!inMonth && "bg-background-subtle",
							)}
						>
							<button
								type='button'
								onClick={() => onOpenDay(day)}
								aria-label={`${day.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}${isToday ? ", today" : ""}, ${dayShifts.length ? `${dayShifts.length} ${dayShifts.length === 1 ? "shift" : "shifts"}${open ? `, ${open} open` : ""}` : "no shifts"}`}
								aria-current={isToday ? "date" : undefined}
								className={cn(
									"flex size-7 shrink-0 items-center justify-center self-start rounded-full text-sm hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
									!inMonth && "text-muted-foreground",
									isToday && "bg-foreground font-semibold text-background hover:bg-foreground",
								)}
							>
								{day.getDate()}
							</button>
							{dayShifts.slice(0, hidden > 0 ? MAX_CHIPS - 1 : MAX_CHIPS).map((shift) => (
								<ShiftRequestChip
									key={shift.id}
									request={shift}
									hospitalName={hospitalName(shift.hospitalId)}
									showHospital={showHospital}
									onOpen={() => onOpenRequest(shift.id)}
								/>
							))}
							{hidden > 0 ? (
								<button
									type='button'
									onClick={() => onOpenDay(day)}
									className='h-6 shrink-0 rounded-md px-1.5 text-left text-xs font-medium text-muted-foreground hover:bg-accent'
								>
									+{hidden + 1} more
								</button>
							) : null}
						</li>
					);
				})}
			</ol>
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* Week and day                                                               */
/* -------------------------------------------------------------------------- */

/** A shift's part on one day's column, and its lane among the shifts it overlaps there. */
type Segment = { request: CoverageRequest; from: number; to: number; continues: boolean; lane: number; lanes: number };

/**
 * The day's shifts as segments, side by side where they overlap: each group of overlapping shifts splits the column
 * into as many lanes as it needs at most.
 */
function daySegments(shifts: CoverageRequest[], day: Date): Segment[] {
	const dayStart = startOfDay(day).getTime();
	const dayEnd = addDays(startOfDay(day), 1).getTime();
	const segments = shifts
		.map((request) => {
			const start = wallClock(request.start, request.timeZone).getTime();
			const end = wallClock(request.end, request.timeZone).getTime();
			return { request, start, end };
		})
		.filter(({ start, end }) => start < dayEnd && end > dayStart)
		.map(({ request, start, end }) => ({
			request,
			from: Math.max(start, dayStart),
			to: Math.min(end, dayEnd),
			continues: start < dayStart,
			lane: 0,
			lanes: 1,
		}))
		.sort((a, b) => a.from - b.from || b.to - a.to);

	let group: Segment[] = [];
	let groupEnd = -Infinity;
	const close = () => {
		const lanes = Math.max(1, ...group.map((segment) => segment.lane + 1));
		for (const segment of group) segment.lanes = lanes;
		group = [];
	};
	for (const segment of segments) {
		if (segment.from >= groupEnd) {
			close();
			groupEnd = -Infinity;
		}
		const taken = new Set(group.filter((other) => other.to > segment.from).map((other) => other.lane));
		let lane = 0;
		while (taken.has(lane)) lane += 1;
		segment.lane = lane;
		group.push(segment);
		groupEnd = Math.max(groupEnd, segment.to);
	}
	close();
	return segments;
}

/**
 * Schedule's week and day grid: days as columns on 24 hours, each shift a block from its start to its end in its
 * hospital's hours (a night shift runs into the next day's column), side by side where shifts overlap. No line for
 * now: the hospitals keep different clocks, so no one time is now on every column.
 */
function TimeGrid({
	days,
	shifts,
	today,
	hospitalName,
	showHospital,
	onOpenRequest,
	background,
}: GridProps & { days: Date[]; background?: RequestsCalendarProps["background"] }) {
	const showAssignee = React.useContext(ShowAssigneeContext);
	const scrollRef = React.useRef<HTMLDivElement>(null);
	React.useLayoutEffect(() => {
		if (scrollRef.current) scrollRef.current.scrollTop = (FIRST_HOUR_IN_VIEW - 0.5) * HOUR_HEIGHT;
	}, []);
	const columns = `3.5rem repeat(${days.length}, minmax(0, 1fr))`;

	return (
		<div className='flex min-h-0 flex-1 flex-col overflow-hidden rounded-card border border-border'>
			<div className='grid border-b border-border bg-background-subtle' style={{ gridTemplateColumns: columns }}>
				<div />
				{days.map((day) => {
					const isToday = isSameDay(day, today);
					return (
						<div key={day.toISOString()} className='flex items-center gap-1.5 border-l border-border px-3 py-2'>
							{/* The weekday at the date's size, so "Wed 23" reads as one label. */}
							<span className='text-sm font-medium text-muted-foreground'>
								{day.toLocaleDateString("en-US", { weekday: "short" })}
							</span>
							<span
								aria-current={isToday ? "date" : undefined}
								className={cn(
									"flex size-6 items-center justify-center rounded-full text-sm font-semibold",
									isToday && "bg-foreground text-background",
								)}
							>
								{day.getDate()}
							</span>
						</div>
					);
				})}
			</div>

			<div ref={scrollRef} className='min-h-0 flex-1 overflow-y-auto'>
				<div className='relative grid' style={{ gridTemplateColumns: columns, height: 24 * HOUR_HEIGHT }}>
					<div className='relative' aria-hidden>
						{Array.from({ length: 23 }, (_, index) => index + 1).map((hour) => (
							<span
								key={hour}
								className='absolute right-2 -translate-y-1/2 text-[11px] text-muted-foreground'
								style={{ top: hour * HOUR_HEIGHT }}
							>
								{formatTime(new Date(2000, 0, 1, hour))}
							</span>
						))}
					</div>
					{days.map((day) => {
						const dayStart = startOfDay(day).getTime();
						return (
							<div
								key={day.toISOString()}
								className='relative border-l border-border bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_47px,var(--color-border)_47px,var(--color-border)_48px)]'
							>
								{background?.hoursOn(day).map(({ from, to }) => (
									<div
										key={from}
										className='absolute inset-x-0 border-l-2 border-badge-teal-foreground bg-badge-teal/60 px-2 py-1 text-xs text-badge-teal-foreground'
										style={{ top: from * HOUR_HEIGHT, height: (to - from) * HOUR_HEIGHT }}
									>
										{background.label}
									</div>
								))}
								{daySegments(shifts, day).map(({ request, from, to, continues, lane, lanes }) => {
									const name = hospitalName(request.hospitalId);
									const words = coverageStatusWords[request.status];
									const Icon = shiftIcon(request);
									const top = ((from - dayStart) / HOUR) * HOUR_HEIGHT;
									const height = ((to - from) / HOUR) * HOUR_HEIGHT;
									return (
										<ShiftRequestTooltip key={request.id} request={request} hospitalName={name}>
											<button
												type='button'
												aria-haspopup='dialog'
												aria-label={shiftRequestLabel(request, name)}
												onClick={() => onOpenRequest(request.id)}
												className={cn(
													"absolute flex flex-col gap-0.5 overflow-hidden rounded-md px-2 py-1 text-left text-xs transition-[filter] hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
													// Schedule's block: its fill, no edge; an open one dashed all round.
													shiftTone(request.status, "background"),
												)}
												style={{
													top: top + 1,
													height: height - 2,
													left: `calc(${(lane * 100) / lanes}% + 4px)`,
													width: `calc(${100 / lanes}% - 6px)`,
												}}
											>
												<span className='flex items-center gap-1 font-semibold'>
													<Icon className='size-3 shrink-0' aria-hidden />
													<span className='truncate'>
														{showAssignee
															? [request.role, showHospital && shortHospital(name)].filter(Boolean).join(" · ")
															: `${shortHospital(name)} · ${request.unit}`}
														{continues ? " (cont.)" : null}
													</span>
												</span>
												<span className='truncate'>{shiftHours(request)}</span>
												<span className='truncate'>
													{words.label}
													{showAssignee && request.assignee ? ` · ${request.assignee.name}` : ""}
												</span>
											</button>
										</ShiftRequestTooltip>
									);
								})}
							</div>
						);
					})}
				</div>
			</div>
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* Calendar                                                                   */
/* -------------------------------------------------------------------------- */

type RequestsCalendarProps = {
	/** The shift coverage requests the filters leave, every period's: the calendar shows the period's. */
	shifts: CoverageRequest[];
	/** Month, Week or Day. */
	view: RequestsCalendarView;
	onViewChange: (view: RequestsCalendarView) => void;
	/** A day in the period shown. */
	date: Date;
	onDateChange: (date: Date) => void;
	today: Date;
	hospitalName: (id: string) => string;
	/** On All hospitals: each shift names its hospital. */
	showHospital: boolean;
	onOpenRequest: (id: string) => void;
	/** Who's booked, on each shift: `false` on a clinician's own schedule, where a shift says its hospital and unit first. */
	showAssignee?: boolean;
	/** Hours shaded behind the shifts on Week and Day, in hours of the day: when a clinician takes consults. */
	background?: { label: string; hoursOn: (day: Date) => { from: number; to: number }[] };
	/**
	 * The period's title and the controls over the calendar: `false` on Requests, whose own title names the period and
	 * whose filter row or title row holds `RequestsCalendarControls`.
	 */
	toolbar?: boolean;
};

type RequestsCalendarControlsProps = Pick<RequestsCalendarProps, "view" | "onViewChange" | "date" | "onDateChange" | "today"> & {
	className?: string;
};

/**
 * What moves the calendar: Previous / Today / Next, then Day / Week / Month. In the calendar's own toolbar, or on
 * Requests in the filters' row, left of the Table / Calendar toggle (at the title's right on a narrower page).
 */
function RequestsCalendarControls({ view, onViewChange, date, onDateChange, today, className }: RequestsCalendarControlsProps) {
	return (
		<div className={cn("flex flex-wrap items-center gap-2", className)}>
			<CalendarNavigation
				unit={view}
				onPrevious={() => onDateChange(stepPeriod(view, date, -1))}
				onNext={() => onDateChange(stepPeriod(view, date, 1))}
				onToday={() => onDateChange(today)}
			/>
			<Tabs value={view} onValueChange={(value) => onViewChange(value as RequestsCalendarView)}>
				<TabsList aria-label='Calendar view'>
					{(Object.keys(viewLabels) as RequestsCalendarView[]).map((key) => (
						<TabsTrigger key={key} value={key}>
							{viewLabels[key]}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>
		</div>
	);
}

/**
 * Requests' Calendar view (PRD Marketplace MKT-040), as Schedule's. With `toolbar`, the period's title and its controls
 * over it; Requests shows both itself. Each period glides in from its side. Month: each day its shifts as chips (at most
 * three, then "+n more", which opens the day, as does its date). Week and Day: each shift a block on the hours, in its
 * hospital's own time. Each shift is in its status's colors, the whole request in its tooltip, and opens the request's
 * details. Consults aren't on it: the filter bar's consults-only chips are muted while it shows, and open the table on
 * their view.
 */
function RequestsCalendar({
	shifts,
	view,
	onViewChange,
	date,
	onDateChange,
	today,
	hospitalName,
	showHospital,
	onOpenRequest,
	showAssignee = true,
	background,
	toolbar = true,
}: RequestsCalendarProps) {
	const { prefersReducedMotion } = useMotionPreference();
	// Which way the calendar glides: forward (1) from the right, back (-1) from the left.
	// Worked out from the date itself, since the controls that change it can sit outside the calendar.
	const [{ last, direction }, setMove] = React.useState<{ last: Date; direction: 1 | -1 }>({ last: date, direction: 1 });
	if (date !== last) setMove({ last: date, direction: date >= last ? 1 : -1 });
	const gridProps = { shifts, today, hospitalName, showHospital, onOpenRequest };

	return (
		// The shifts' tooltips; the shell has no provider of its own, as the hospital tabs bring theirs.
		<ShowAssigneeContext.Provider value={showAssignee}>
			<TooltipProvider>
				<div className='flex flex-1 flex-col gap-4'>
					{toolbar ? (
						<div className='flex flex-wrap items-center justify-between gap-x-6 gap-y-3'>
							<Typography as='h2' size='xl' weight='semibold' aria-live='polite'>
								{periodTitle(view, date)}
							</Typography>
							<RequestsCalendarControls view={view} onViewChange={onViewChange} date={date} onDateChange={onDateChange} today={today} />
						</div>
					) : null}

					{/* Each period glides in from the side it's in (Glide); a fade under reduced motion. Clipped sideways only, so
					    the calendar keeps its minimum height and the page scrolls below it on a short screen. The page itself
					    scrolls (unlike Schedule's, whose calendar fills a fixed column), so Week and Day take the screen's height
					    below what's over them, and their hours scroll inside, opening at 6 AM as Schedule's. */}
					<div
						className={cn(
							"relative flex flex-col overflow-x-clip",
							view === "month"
								? "min-h-[36rem] flex-1"
								: toolbar
									? "h-[max(24rem,calc(100dvh-20rem))]"
									: "h-[max(24rem,calc(100dvh-16.75rem))]",
						)}
					>
						<AnimatePresence mode='popLayout' initial={false} custom={direction}>
							<motion.div
								key={periodKey(view, date)}
								custom={direction}
								variants={prefersReducedMotion ? fadeVariants : slideVariants}
								initial='initial'
								animate='animate'
								exit='exit'
								className='flex min-h-0 flex-1 flex-col'
							>
								{view === "month" ? (
									<MonthGrid
										{...gridProps}
										month={date}
										onOpenDay={(day) => {
											onDateChange(day);
											onViewChange("day");
										}}
									/>
								) : (
									<TimeGrid
										{...gridProps}
										background={background}
										days={view === "week" ? Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(date), index)) : [date]}
									/>
								)}
							</motion.div>
						</AnimatePresence>
					</div>
				</div>
			</TooltipProvider>
		</ShowAssigneeContext.Provider>
	);
}

export { isInPeriod, RequestsCalendar, RequestsCalendarControls, type RequestsCalendarProps, type RequestsCalendarView };
