import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
	ArrowLeftRightIcon,
	CalendarCheckIcon,
	PalmtreeIcon,
	PlusIcon,
} from "lucide-react";

import { Button } from "@/components/buttons/button";
import { Checkbox } from "@/components/forms/checkbox";
import { Counter } from "@/components/data-display/counter";
import { toast } from "@/components/feedback/sonner";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/overlays/dropdown-menu";
import { CalendarNavigation } from "@/components/navigation/calendar-navigation";
import { Tabs, TabsList, TabsTrigger } from "@/components/navigation/tabs";
import { Typography } from "@/components/typography/typography";
import { expandVariants, fadeVariants, slideVariants, useExpandClip, useMotionPreference } from "@/lib/motion";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { cn } from "@/lib/utils";

import { formatLocationList, parseLocationList, useInitialLocation, useLocationReport } from "../location-state";
import { usePatientNavigation } from "../patient-navigation";
import { CallQueuesTerm } from "../shared/call-queues-term";
import type { PanelHospital } from "../shared/patient-panel";
import {
	MiniCalendar,
	MonthView,
	TimeGridView,
	addDays,
	addMonths,
	parseShift,
	shiftHours,
	shiftKindOrder,
	shiftKinds,
	startOfDay,
	startOfWeek,
	type ParsedShift,
	type ScheduleShift,
	type ScheduleShiftAction,
	type ScheduleShiftKind,
	type ScheduleShiftStatus,
} from "./schedule-calendar";
import {
	bookOpenShift,
	cancelTimeOff,
	isUpcomingShift,
	ownShifts,
	requestOpenShift,
	setShiftStatus,
	useScheduleChanges,
} from "./schedule-shifts";

/** How much of the calendar shows at once. */
type ScheduleView = "month" | "week" | "day";
/** The clinician's own shifts, or the open shifts they can take. */
type ScheduleTab = "mine" | "open";
/** What New request asks the coordinator for. */
type ScheduleRequestKind = "time-off" | "swap" | "availability";

type SchedulePanelProps = {
	/** The clinician's shifts, on-call blocks and time off, published and draft. */
	shifts: ScheduleShift[];
	/** Shifts open for the clinician to take: only ones they're eligible for (Left Nav Spec). */
	openShifts?: ScheduleShift[];
	/** The hospitals the clinician covers, to filter by and to name in a shift's details. */
	hospitals: PanelHospital[];
	defaultView?: ScheduleView;
	defaultTab?: ScheduleTab;
	/** The day the calendar opens on, as an ISO date; today by default. */
	defaultDate?: string;
	/**
	 * Request swap, Give away, Cancel request (time off) or Book this shift (open; `pick-up`), from a shift's details.
	 */
	onShiftAction?: (shiftId: string, action: ScheduleShiftAction) => void;
	/**
	 * Policy requires the coordinator to approve each open shift taken (PRD Schedule SCH-070). Off by default: an
	 * eligible clinician books an open shift at once and it moves to My shifts. On: Request this shift, then "Requested,
	 * waiting for approval".
	 */
	bookingApproval?: boolean;
	/** New request's items. Without it, no New request button. */
	onNewRequest?: (kind: ScheduleRequestKind) => void;
};

// New request's items.
const requestKinds: { kind: ScheduleRequestKind; label: string; icon: typeof PlusIcon }[] = [
	{ kind: "time-off", label: "Time off", icon: PalmtreeIcon },
	{ kind: "swap", label: "Shift swap", icon: ArrowLeftRightIcon },
	{ kind: "availability", label: "Availability", icon: CalendarCheckIcon },
];

// Day, Week, Month, shortest first (intercept.ds, Marketplace › Requests · Calendar), on Schedule and Requests alike.
const viewLabels: Record<ScheduleView, string> = { day: "Day", week: "Week", month: "Month" };

/** The time zone the calendar's times are in, e.g. "MST". */
function timeZoneName() {
	return new Intl.DateTimeFormat("en-US", { timeZoneName: "short" })
		.formatToParts(new Date())
		.find((part) => part.type === "timeZoneName")?.value;
}

/** The toolbar's title: "November 2026", "Nov 15 – 21, 2026" or "Tuesday, November 17, 2026". */
function periodTitle(view: ScheduleView, date: Date) {
	if (view === "month") return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
	if (view === "day") {
		return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
	}
	const first = startOfWeek(date);
	const last = addDays(first, 6);
	const sameMonth = first.getMonth() === last.getMonth();
	const from = first.toLocaleDateString("en-US", { month: "short", day: "numeric" });
	const to = last.toLocaleDateString("en-US", sameMonth ? { day: "numeric" } : { month: "short", day: "numeric" });
	return `${from} – ${to}, ${last.getFullYear()}`;
}

/** The date one period before or after (`step` -1 or 1). */
function stepPeriod(view: ScheduleView, date: Date, step: 1 | -1) {
	if (view === "month") return addMonths(date, step);
	return addDays(date, view === "week" ? 7 * step : step);
}

/** A key for the period on screen, so the calendar glides when it changes. */
function periodKey(view: ScheduleView, date: Date) {
	if (view === "month") return `month-${date.getFullYear()}-${date.getMonth()}`;
	if (view === "week") return `week-${startOfWeek(date).toDateString()}`;
	return `day-${date.toDateString()}`;
}

/** The ones a filter leaves out when the address (or the account menu) names only those it keeps; `none` keeps none. */
function hiddenFrom(all: string[], kept: string | undefined): ReadonlySet<string> {
	if (!kept) return new Set();
	const names = new Set(parseLocationList(kept.toLowerCase()));
	const hidden = all.filter((item) => !names.has(item.toLowerCase()));
	// Names this schedule doesn't have (an old link) filter nothing.
	return new Set(hidden.length === all.length && !names.has("none") ? [] : hidden);
}

/** What a filter keeps, for the address: nothing while it keeps everything. */
const keptIn = (all: string[], hidden: ReadonlySet<string>) =>
	hidden.size ? (formatLocationList(all.filter((item) => !hidden.has(item)).map((item) => item.toLowerCase())) ?? "none") : undefined;

/**
 * Intercept Live's Schedule page (Left Nav Spec: "the clinician's own shifts across hospitals, plus an Open shifts
 * tab"; System Specification §5.15): a calendar of the clinician's shifts (Month, Week, Day), with a rail to jump to a
 * day and filter by shift type, hospital and call queue. A shift opens its details, where the clinician asks for a swap, gives it
 * away or, on Open shifts, books one (or asks for it, where policy requires approval). PRD Schedule.
 */
function SchedulePanel({
	shifts,
	openShifts = [],
	hospitals,
	defaultView = "month",
	defaultTab = "mine",
	defaultDate,
	onShiftAction,
	onNewRequest,
	bookingApproval = false,
}: SchedulePanelProps) {
	const { prefersReducedMotion } = useMotionPreference();
	const [today] = React.useState(() => startOfDay(new Date()));
	const [date, setDate] = React.useState(() => (defaultDate ? startOfDay(new Date(defaultDate)) : today));
	// Which way the calendar glides: forward (1) from the right, back (-1) from the left.
	const [direction, setDirection] = React.useState<1 | -1>(1);
	const [view, setView] = React.useState<ScheduleView>(defaultView);
	const [tab, setTab] = React.useState<ScheduleTab>(defaultTab);
	const [hiddenKinds, setHiddenKinds] = React.useState<ReadonlySet<ScheduleShiftKind>>(new Set());
	const hospitalIds = hospitals.map((hospital) => hospital.id);
	// Every call queue a shift here answers, the filter's options.
	const callQueues = React.useMemo(
		() => [...new Set([...shifts, ...openShifts].flatMap((shift) => shift.callQueues ?? []))].sort((a, b) => a.localeCompare(b)),
		[shifts, openShifts],
	);
	// The address keeps the hospitals and call queues checked, while some aren't (`hospital`, `queue`).
	const linkedHospitals = useInitialLocation("hospital");
	const linkedQueues = useInitialLocation("queue");
	const [hiddenHospitals, setHiddenHospitals] = React.useState(() => hiddenFrom(hospitalIds, linkedHospitals));
	const [hiddenQueues, setHiddenQueues] = React.useState(() => hiddenFrom(callQueues, linkedQueues));
	useLocationReport("hospital", keptIn(hospitalIds, hiddenHospitals));
	useLocationReport("queue", keptIn(callQueues, hiddenQueues));
	// What the clinician did here, shared with the account menu's counts, until the app sends the updated schedule back.
	// An open shift they booked is theirs at once, so it moves from Open shifts to My shifts.
	const changes = useScheduleChanges();
	const { requested, booked } = changes;
	const now = useCurrentMinute() ?? today.getTime();

	const mine = React.useMemo(
		() => ownShifts(shifts, openShifts, changes).map((shift) => parseShift(shift)),
		[shifts, openShifts, changes],
	);
	// A hospital or call queue picked in the account menu's My shift: the clinician's shifts there and nothing else
	// filtered, from the next one. Applied while rendering, so the page opens on them instead of changing to them.
	const navigation = usePatientNavigation();
	const request = navigation?.scheduleRequest ?? null;
	const clearRequest = navigation?.clearScheduleRequest;
	const [appliedRequest, setAppliedRequest] = React.useState<number | null>(null);
	if (request && request.key !== appliedRequest) {
		setAppliedRequest(request.key);
		setTab("mine");
		setHiddenKinds(new Set());
		setHiddenHospitals(hiddenFrom(hospitalIds, request.hospitalId));
		setHiddenQueues(hiddenFrom(callQueues, request.callQueue));
		const next = mine
			.filter(
				(shift) =>
					isUpcomingShift(shift, now) &&
					(!request.hospitalId || shift.hospitalIds.includes(request.hospitalId)) &&
					(!request.callQueue || shift.callQueues?.includes(request.callQueue)),
			)
			.sort((a, b) => a.startDate.getTime() - b.startDate.getTime())[0];
		// A shift under way that began yesterday shows today.
		const day = next && next.startDate > today ? startOfDay(next.startDate) : today;
		setDirection(day < date ? -1 : 1);
		setDate(day);
	}
	// Used up, so coming back to Schedule later opens it as usual. The next click starts over.
	React.useEffect(() => {
		if (!request) return;
		clearRequest?.();
		setAppliedRequest(null);
	}, [request, clearRequest]);
	const open = React.useMemo(
		() =>
			openShifts
				.filter((shift) => !booked.has(shift.id))
				.map((shift) => parseShift(shift, true))
				.filter((shift) => shift.endDate >= today),
		[openShifts, booked, today],
	);
	const openCount = open.filter((shift) => !requested.has(shift.id)).length;

	const source = tab === "mine" ? mine : open;
	const visible = source
		.filter((shift) => !hiddenKinds.has(shift.kind))
		// Time off covers no hospital, so the hospital filter leaves it.
		.filter((shift) => !shift.hospitalIds.length || shift.hospitalIds.some((id) => !hiddenHospitals.has(id)))
		// Nor a call queue. A shift in no queue shows while no queue is left out.
		.filter(
			(shift) =>
				!hiddenQueues.size || shift.kind === "time-off" || shift.callQueues?.some((queue) => !hiddenQueues.has(queue)),
		)
		.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

	// With a hospital or call queue left out: what's shown, in words, as the account menu's My shift counts it. The rail's
	// checkboxes say it too, but not below lg, and the shifts can be in another month.
	const filteredTo =
		hiddenHospitals.size || hiddenQueues.size
			? filterSentence({
					count: visible.filter((shift) => isUpcomingShift(shift, now)).length,
					noun: tab === "mine" ? "upcoming shift" : "open shift",
					hospitals: hospitals.filter((hospital) => !hiddenHospitals.has(hospital.id)).map((hospital) => hospital.name),
					hospitalCount: hospitals.length,
					queues: callQueues.filter((queue) => !hiddenQueues.has(queue)),
					queueCount: callQueues.length,
				})
			: null;
	const clip = useExpandClip();
	const titleRef = React.useRef<HTMLHeadingElement>(null);

	// The month on screen in numbers: the clinician's shifts in it (time off aside) and their hours.
	const monthShifts = mine.filter(
		(shift) =>
			shift.kind !== "time-off" &&
			shift.startDate.getFullYear() === date.getFullYear() &&
			shift.startDate.getMonth() === date.getMonth(),
	);
	const monthHours = monthShifts.reduce((total, shift) => total + shiftHours(shift), 0);

	const goTo = (next: Date) => {
		setDirection(next < date ? -1 : 1);
		setDate(startOfDay(next));
	};

	const handleAction = (shift: ParsedShift, action: ScheduleShiftAction) => {
		if (action === "pick-up" && bookingApproval) requestOpenShift(shift.id);
		else if (action === "pick-up") {
			bookOpenShift(shift.id);
			toast.success("Shift booked", { description: "It's in My shifts now." });
		} else if (action === "cancel") cancelTimeOff(shift.id);
		else setShiftStatus(shift.id, action === "swap" ? "swap-requested" : "offered");
		onShiftAction?.(shift.id, action);
	};

	const toggle = <T,>(set: ReadonlySet<T>, value: T, shown: boolean) => {
		const next = new Set(set);
		if (shown) next.delete(value);
		else next.add(value);
		return next;
	};

	const zone = timeZoneName();
	const viewProps = { shifts: visible, hospitals, requestedIds: requested, bookingApproval, onAction: handleAction, today };

	return (
		<>
			{/* My shifts and Open shifts, right under the header, as the Patients page's hospital bar. */}
			<div className='flex items-center justify-between gap-6 border-b border-border pr-6 pl-4'>
				<Tabs value={tab} onValueChange={(value) => setTab(value as ScheduleTab)} className='-mb-px min-w-0'>
					<TabsList variant='line' size='lg' aria-label='Schedule'>
						<TabsTrigger value='mine'>My shifts</TabsTrigger>
						<TabsTrigger value='open' aria-label={`Open shifts, ${openCount} you can take`}>
							Open shifts
							{openCount ? <Counter variant='secondary' count={openCount} /> : null}
						</TabsTrigger>
					</TabsList>
				</Tabs>
				{zone ? (
					<Typography size='sm' className='shrink-0 text-muted-foreground'>
						Times in {zone}
					</Typography>
				) : null}
			</div>

			{/* The page fills the canvas to the bottom of the screen: the calendar stretches, and the rail and the calendar
			    each scroll on their own when the screen is too short. The row is positioned over a `flex-1` box, so its
			    content (a week's 24 hours) never makes the canvas taller and the hours scroll inside the calendar instead of
			    the page (DESIGN.md "Schedule fills the screen"). */}
			<div className='relative flex-1'>
				<div className='absolute inset-0 flex'>
					{/* The rail: jump to a day, and what the calendar shows. From lg up; below, the toolbar is enough. */}
					<aside
						aria-label='Calendar options'
						className='hidden w-72 shrink-0 flex-col gap-6 overflow-y-auto border-r border-border p-6 lg:flex'
					>
						<MiniCalendar selected={date} onSelect={goTo} shifts={visible} today={today} />
						<Separator />

						<fieldset className='flex flex-col gap-3'>
							<legend className='mb-3 text-sm font-semibold'>Shift types</legend>
							{shiftKindOrder.map((kind) => (
								<FilterOption
									key={kind}
									label={shiftKinds[kind].label}
									swatch={shiftKinds[kind].swatch}
									checked={!hiddenKinds.has(kind)}
									onCheckedChange={(shown) => setHiddenKinds((set) => toggle(set, kind, shown))}
								/>
							))}
						</fieldset>
						<Separator />
						<fieldset className='flex flex-col gap-3'>
							<legend className='mb-3 text-sm font-semibold'>Hospitals</legend>
							{[...hospitals]
								.sort((a, b) => a.name.localeCompare(b.name))
								.map((hospital) => (
									<FilterOption
										key={hospital.id}
										label={hospital.name}
										checked={!hiddenHospitals.has(hospital.id)}
										onCheckedChange={(shown) => setHiddenHospitals((set) => toggle(set, hospital.id, shown))}
									/>
								))}
						</fieldset>
						{callQueues.length ? (
							<>
								<Separator />
								<fieldset className='flex flex-col gap-3'>
									<legend className='mb-3 text-sm font-semibold'>
										<CallQueuesTerm />
									</legend>
									{callQueues.map((queue) => (
										<FilterOption
											key={queue}
											label={queue}
											checked={!hiddenQueues.has(queue)}
											onCheckedChange={(shown) => setHiddenQueues((set) => toggle(set, queue, shown))}
										/>
									))}
								</fieldset>
							</>
						) : null}

						<div className='flex flex-col gap-1 rounded-lg bg-background-subtle p-4'>
							<Typography size='sm' className='text-muted-foreground'>
								Your {date.toLocaleDateString("en-US", { month: "long" })}
							</Typography>
							<Typography size='base' weight='semibold'>
								{monthShifts.length} {monthShifts.length === 1 ? "shift" : "shifts"} · {monthHours} h
							</Typography>
						</div>
					</aside>

					<main className='flex min-h-0 min-w-0 flex-1 flex-col gap-6 overflow-y-auto p-6'>
						{/* The period on the left; moving, the view and New request on the right, as on Requests' calendar. */}
						<div className='flex flex-wrap items-center justify-between gap-x-6 gap-y-3'>
							<Typography as='h1' size='2xl' weight='bold' aria-live='polite' ref={titleRef} tabIndex={-1} className='outline-none'>
								{periodTitle(view, date)}
							</Typography>
							<div className='flex flex-wrap items-center gap-2'>
								<CalendarNavigation
									unit={view}
									onPrevious={() => goTo(stepPeriod(view, date, -1))}
									onNext={() => goTo(stepPeriod(view, date, 1))}
									onToday={() => goTo(today)}
								/>
								<Tabs value={view} onValueChange={(value) => setView(value as ScheduleView)}>
									<TabsList aria-label='View'>
										{(Object.keys(viewLabels) as ScheduleView[]).map((key) => (
											<TabsTrigger key={key} value={key}>
												{viewLabels[key]}
											</TabsTrigger>
										))}
									</TabsList>
								</Tabs>
								{onNewRequest ? (
									<DropdownMenu>
										<DropdownMenuTrigger asChild>
											<Button>
												<PlusIcon />
												New request
											</Button>
										</DropdownMenuTrigger>
										<DropdownMenuContent align='end'>
											{requestKinds.map(({ kind, label, icon: Icon }) => (
												<DropdownMenuItem key={kind} onSelect={() => onNewRequest(kind)}>
													<Icon />
													{label}
												</DropdownMenuItem>
											))}
										</DropdownMenuContent>
									</DropdownMenu>
								) : null}
							</div>
						</div>

						{tab === "open" ? (
							<Typography size='sm' className='-mt-3 text-muted-foreground'>
								Only shifts you can take: licensed in the state, privileged at the hospital and credentials current.
							</Typography>
						) : null}

						<AnimatePresence initial={false}>
							{filteredTo ? (
								<motion.div
									key='filtered-to'
									{...clip}
									variants={prefersReducedMotion ? fadeVariants : expandVariants}
									initial='initial'
									animate='animate'
									exit='exit'
									className='-mt-3 shrink-0'
								>
									<div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
										<Typography size='sm' role='status'>
											{filteredTo}
										</Typography>
										<Button
											variant='link'
											size='sm'
											className='h-auto'
											onClick={() => {
												setHiddenKinds(new Set());
												setHiddenHospitals(new Set());
												setHiddenQueues(new Set());
												// The button leaves with the line, so focus goes to the period above it.
												titleRef.current?.focus();
											}}
										>
											Show all shifts
										</Button>
									</div>
								</motion.div>
							) : null}
						</AnimatePresence>

						{/* Each period glides in from the side it's in (Glide); a fade under reduced motion. Clipped sideways only, so
						    the calendar keeps its minimum height and the page scrolls below it on a short screen. */}
						<div className={cn("relative flex flex-1 flex-col overflow-x-clip", view === "month" ? "min-h-[36rem]" : "min-h-96")}>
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
										<MonthView
											{...viewProps}
											month={date}
											onOpenDay={(day) => {
												goTo(day);
												setView("day");
											}}
										/>
									) : (
										<TimeGridView
											{...viewProps}
											days={
												view === "week"
													? Array.from({ length: 7 }, (_, index) => addDays(startOfWeek(date), index))
													: [date]
											}
										/>
									)}
								</motion.div>
							</AnimatePresence>
						</div>
						{tab === "open" && !open.length ? (
							<Typography size='sm' className='text-center text-muted-foreground'>
								No open shifts you can take right now.
							</Typography>
						) : null}
					</main>
				</div>
			</div>
		</>
	);
}

/** "17 upcoming shifts at Chadron Memorial", "No open shifts in the Rapid response queue at 2 of 5 hospitals". */
function filterSentence({
	count,
	noun,
	hospitals,
	hospitalCount,
	queues,
	queueCount,
}: {
	count: number;
	noun: string;
	hospitals: string[];
	hospitalCount: number;
	queues: string[];
	queueCount: number;
}) {
	if (hospitalCount && !hospitals.length) return "No hospitals selected";
	if (queueCount && !queues.length) return "No call queues selected";
	const parts = [`${count || "No"} ${noun}${count === 1 ? "" : "s"}`];
	if (queues.length < queueCount)
		parts.push(queues.length === 1 ? `in the ${queues[0]} queue` : `in ${queues.length} of ${queueCount} call queues`);
	if (hospitals.length < hospitalCount)
		parts.push(hospitals.length === 1 ? `at ${hospitals[0]}` : `at ${hospitals.length} of ${hospitalCount} hospitals`);
	return parts.join(" ");
}

/** The rail's rule between its sections (a fieldset's own border would run through its legend). */
function Separator() {
	return <hr className='border-border' />;
}

/** One of the rail's filters: a checkbox, an optional color swatch, the label. */
function FilterOption({
	label,
	swatch,
	checked,
	onCheckedChange,
}: {
	label: string;
	swatch?: string;
	checked: boolean;
	onCheckedChange: (checked: boolean) => void;
}) {
	const id = React.useId();
	return (
		<div className='flex items-center gap-2'>
			<Checkbox id={id} checked={checked} onCheckedChange={(value) => onCheckedChange(value === true)} />
			<label htmlFor={id} className='flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-sm'>
				<span className='truncate'>{label}</span>
				{swatch ? <span className={cn("ml-auto size-2.5 shrink-0 rounded-full", swatch)} aria-hidden /> : null}
			</label>
		</div>
	);
}

export {
	SchedulePanel,
	periodKey,
	periodTitle,
	stepPeriod,
	viewLabels,
	type ScheduleRequestKind,
	type ScheduleShift,
	type ScheduleShiftAction,
	type ScheduleShiftKind,
	type ScheduleShiftStatus,
	type SchedulePanelProps,
	type ScheduleTab,
	type ScheduleView,
};
