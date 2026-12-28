import * as React from "react";
import { BriefcaseBusinessIcon, CalendarIcon, Rows3Icon } from "lucide-react";

import { Counter } from "@/components/data-display/counter";
import { GridSection } from "@/components/data-display/grid-section";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	TableSortHead,
	type TableSortDirection,
} from "@/components/data-display/table";
import { EmptyState } from "@/components/feedback/empty-state";
import { NoData } from "@/components/feedback/no-data";
import { FilterBar, FilterBarChip, FilterBarControls, FilterBarFilters } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { Switch } from "@/components/forms/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/navigation/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { Typography } from "@/components/typography/typography";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";

import { useInitialLocation, useLocationReport, useLocationState } from "../../location-state";
import { SegmentedToggle } from "../../monitoring/view-controls";
import { startOfDay } from "../../schedule/schedule-calendar";
import { recordProcessedAgreement, useRequestsWithAgreements } from "../processed-agreements";
import { RequestDetailsDialog } from "./request-details-dialog";
import { RequestsCalendar, type RequestsCalendarView } from "./requests-calendar";
import {
	Assignee,
	ConsultUrgency,
	hasAgreementToProcess,
	isOpenShift,
	isWaiting,
	kindWords,
	Posted,
	CellLines,
	requestDiscipline,
	RequestStatus,
	ShiftWhen,
	type AgreementOutcome,
	type ConsultAgreement,
	type ConsultRequest,
	type CoverageRequest,
	type CoverageRequestStatus,
	type MarketplaceRequest,
	type ConsultOffer,
	type RequestActivity,
	type RequestAssignee,
	type RequestClinician,
	type RequestsHospital,
	type ShiftOffer,
} from "./requests-parts";

// Marketplace › Requests, Intercept oversight's side (PRD Marketplace MKT-040; Intercept-Live `Marketplace - Requests`
// `491:7635`): every hospital's coverage requests and specialist consults in one table, under a hospital bar like
// Monitoring's. A row opens the request's details in a modal: details, matching and its history (MKT-043, MKT-044).

type RequestsPanelProps = {
	hospitals: RequestsHospital[];
	/** Every hospital's requests, coverage and consults, in any order: the panel orders them. */
	requests: MarketplaceRequest[];
	/**
	 * Intercept oversight sent an open shift to one eligible clinician (PRD Marketplace MKT-044). The panel shows the
	 * offer as sent and adds it to the request's history at once; the app sends it.
	 */
	onSendOffer?: (request: CoverageRequest, clinician: RequestClinician) => void;
	/**
	 * Intercept oversight's Curator processed a consult's agreement (PRD Marketplace MKT-042): the specialist added to
	 * the hospital's service agreements, or not, with the reason. The panel shows it as processed and adds it to the
	 * consult's history at once; the app records it.
	 */
	onProcessAgreement?: (request: ConsultRequest, outcome: AgreementOutcome, reason?: string) => void;
	/** Who is signed in, for the history's "By …" on an offer they send or an agreement they process: "Ryan Cooper, Operations Lead". */
	currentUser?: string;
};

/* -------------------------------------------------------------------------- */
/* Rules                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * The urgent and emergent consults a hospital tab counts, closed ones included, in the color of the most urgent: Emergent
 * is Critical's red, Urgent High's orange (Intercept-Live `497:23371`; PRD Marketplace MKT-OD-17).
 */
function urgentConsults(requests: MarketplaceRequest[]) {
	const consults = requests.filter(
		(request): request is ConsultRequest => request.kind === "consult" && request.urgency !== "routine",
	);
	const emergent = consults.filter((consult) => consult.urgency === "emergent").length;
	return {
		count: consults.length,
		severity: emergent ? ("critical" as const) : ("high" as const),
		text: consults.length
			? `${consults.length} ${emergent === consults.length ? "emergent" : emergent ? "urgent or emergent" : "urgent"} ${consults.length === 1 ? "consult" : "consults"}`
			: "",
	};
}

const requestCountText = (count: number) => `${count} ${count === 1 ? "request" : "requests"}`;

/**
 * The quick views (PRD Marketplace MKT-040), one at a time, All when none. Open shifts is Intercept oversight's
 * way to the open shifts, which have no page of their own on its side: the same records as Requests, never a copy.
 * `consultsOnly`: the view can only ever match consults, which the calendar doesn’t hold, so there its chip is muted and
 * opens the table on it.
 */
const quickViews = [
	{ id: "coverage", label: "Shift coverage", matches: (request: MarketplaceRequest) => request.kind === "coverage" },
	{
		id: "consults",
		label: "Specialist consult",
		matches: (request: MarketplaceRequest) => request.kind === "consult",
		consultsOnly: true,
	},
	{ id: "open-shifts", label: "Open shifts", matches: isOpenShift },
	{ id: "waiting", label: "Waiting", matches: isWaiting },
	{
		id: "agreements",
		label: "Agreements to process",
		matches: hasAgreementToProcess,
		consultsOnly: true,
	},
] as const;

type QuickViewId = (typeof quickViews)[number]["id"] | "all";

const isConsultsOnlyView = (id: QuickViewId) => quickViews.some((item) => item.id === id && "consultsOnly" in item);

const parseQuickView = (value: string) =>
	value === "all" || quickViews.some((item) => item.id === value) ? (value as QuickViewId) : undefined;

/**
 * How the requests show (PRD Marketplace MKT-040): the table, or the month's shift coverage on a calendar. Switched at
 * the right end of the filter row, with Monitoring's icon toggle.
 */
type RequestsLayout = "table" | "calendar";

const parseLayout = (value: string) => (value === "table" || value === "calendar" ? value : undefined);
const parseCalendarView = (value: string | undefined) =>
	value === "month" || value === "week" || value === "day" ? (value as RequestsCalendarView) : undefined;

const layoutOptions = [
	{ id: "table" as const, label: "Table", icon: Rows3Icon },
	{ id: "calendar" as const, label: "Calendar", icon: CalendarIcon },
];

/** The table's sort: a column and its direction, or none (waiting first, then the rest, each oldest first). */
type RequestsSort = { column: "when" | "posted"; direction: TableSortDirection } | null;

const time = (iso: string) => new Date(iso).getTime();

/** When a request is for: a shift's start; a consult is for now, so the time it was sent. */
const requestWhen = (request: MarketplaceRequest) => time(request.kind === "coverage" ? request.start : request.postedAt);

/**
 * The default order (PRD Marketplace MKT-040, MKT-OD-10): what nobody has taken yet first, oldest first, so what has
 * waited longest is seen first; then the rest, oldest posted first.
 */
function defaultOrder(a: MarketplaceRequest, b: MarketplaceRequest) {
	const waitingA = isWaiting(a);
	if (waitingA !== isWaiting(b)) return waitingA ? -1 : 1;
	return time(a.postedAt) - time(b.postedAt);
}

function sortRequests(requests: MarketplaceRequest[], sort: RequestsSort) {
	if (!sort) return [...requests].sort(defaultOrder);
	const sign = sort.direction === "ascending" ? 1 : -1;
	const key = sort.column === "when" ? requestWhen : (request: MarketplaceRequest) => time(request.postedAt);
	return [...requests].sort((a, b) => sign * (key(a) - key(b)));
}

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * One hospital tab's counters, as Monitoring's: its requests (none at 0), then its urgent and emergent consults in the
 * most urgent one's color. Muted at rest, solid on the active tab; each named in a tooltip, and in the tab's name for
 * screen readers, so the counters are hidden from them.
 */
function RequestsTabCounters({
	requests,
	active,
	urgentCount = true,
}: {
	requests: MarketplaceRequest[];
	active: boolean;
	/** The urgent and emergent consults' counter; All hospitals has none (Intercept-Live `497:23373`). */
	urgentCount?: boolean;
}) {
	const urgent = urgentConsults(requests);
	return (
		<>
			{requests.length ? (
				<Tooltip>
					{/* TooltipTrigger's own `data-slot` would replace the counter's, which TabsTrigger needs to set the pair 2px
					    apart, so the counters restate theirs. */}
					<TooltipTrigger asChild>
						<Counter
							data-slot='counter'
							aria-hidden
							variant={active ? "neutral" : "secondary"}
							count={requests.length}
							className='transition-colors'
						/>
					</TooltipTrigger>
					<TooltipContent side='top'>{requestCountText(requests.length)}</TooltipContent>
				</Tooltip>
			) : null}
			{urgentCount && urgent.count ? (
				<Tooltip>
					<TooltipTrigger asChild>
						<Counter
							data-slot='counter'
							aria-hidden
							variant={active ? urgent.severity : `${urgent.severity}-muted`}
							count={urgent.count}
							className='transition-colors'
						/>
					</TooltipTrigger>
					<TooltipContent side='top'>{urgent.text}</TooltipContent>
				</Tooltip>
			) : null}
		</>
	);
}

/** The tab's accessible name: "Alliance Community, 2 requests, 1 emergent consult". */
function tabLabel(name: string, requests: MarketplaceRequest[], urgentCount = true) {
	return [name, requestCountText(requests.length), urgentCount ? urgentConsults(requests).text : ""].filter(Boolean).join(", ");
}

/** All hospitals, then one tab per hospital in alphabetical order, as Monitoring's hospital tabs. */
function RequestsHospitalTabs({
	hospitals,
	requests,
	value,
	onValueChange,
}: {
	hospitals: RequestsHospital[];
	requests: MarketplaceRequest[];
	value: string;
	onValueChange: (value: string) => void;
}) {
	return (
		// As Monitoring's: the tabs scroll sideways when the bar is narrow, and the counters' tooltips close as soon as
		// the pointer leaves, so one doesn't block the other 2px away.
		<TooltipProvider disableHoverableContent>
			<Tabs
				value={value}
				onValueChange={onValueChange}
				className='-mb-px min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
			>
				<TabsList variant='line' size='lg' aria-label='Hospital'>
					<TabsTrigger value='all' aria-label={tabLabel("All hospitals", requests, false)}>
						All hospitals
						<RequestsTabCounters requests={requests} active={value === "all"} urgentCount={false} />
					</TabsTrigger>
					{hospitals.map((hospital) => {
						const own = requests.filter((request) => request.hospitalId === hospital.id);
						return (
							<TabsTrigger key={hospital.id} value={hospital.id} aria-label={tabLabel(hospital.name, own)}>
								{hospital.name}
								<RequestsTabCounters requests={own} active={value === hospital.id} />
							</TabsTrigger>
						);
					})}
				</TabsList>
			</Tabs>
		</TooltipProvider>
	);
}

// The columns and their share of the table's width: each its longest value plus about the same space after it, so the
// table reads evenly spaced (DESIGN.md "Intercept Live › Marketplace Requests"). Status is second, right after what names
// the row, as on every Marketplace table (PRD Marketplace MKT-008).
const columnClassNames = ["w-[14%]", "w-[13%]", "w-[13%]", "w-[14%]", "w-[16%]", "w-[18%]", "w-[12%]"];

/**
 * One request. A click anywhere on the row opens its details (as the Patients table's rows); the discipline is the
 * keyboard's way in.
 */
function RequestRow({
	request,
	hospitalName,
	onOpen,
}: {
	request: MarketplaceRequest;
	hospitalName: string;
	onOpen: () => void;
}) {
	return (
		<TableRow onClick={onOpen} className='cursor-pointer'>
			<TableCell>
				<CellLines detail={request.unit}>
					<button
						type='button'
						aria-haspopup='dialog'
						onClick={(event) => {
							// The row's own click opens; this one is the keyboard's way in.
							event.stopPropagation();
							onOpen();
						}}
						className='rounded-sm text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
					>
						{requestDiscipline(request)}
					</button>
				</CellLines>
			</TableCell>
			<TableCell>
				{/* The status alone: a consult's agreement to process shows in its details and under the chip, not on the row. */}
				<RequestStatus request={request} />
			</TableCell>
			<TableCell className='truncate'>{kindWords[request.kind]}</TableCell>
			<TableCell className='truncate'>{hospitalName}</TableCell>
			<TableCell>{request.kind === "coverage" ? <ShiftWhen request={request} /> : <ConsultUrgency urgency={request.urgency} />}</TableCell>
			<TableCell>
				<Assignee assignee={request.assignee} />
			</TableCell>
			<TableCell className='whitespace-nowrap'>
				<Posted at={request.postedAt} />
			</TableCell>
		</TableRow>
	);
}

/* -------------------------------------------------------------------------- */
/* The page                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Marketplace › Requests for Intercept oversight: the hospital bar (All hospitals, then each hospital with its requests
 * and its urgent and emergent consults; Group by hospital at its right), the count, search and the quick views (All
 * requests, Shift coverage, Specialist consult, Open shifts, Waiting, Agreements to process; one at a time, in the address as `view`, so
 * a link opens on one) with the Table / Calendar toggle at the row's right end, then the table, its When and Posted
 * columns sortable (grouped, a band names each hospital), or the calendar: the shift coverage requests by Month, Week or
 * Day, in their status's colors (RequestsCalendar), consults left to the table. A row opens the request's details in a modal
 * (RequestDetailsDialog): an open shift's eligible clinicians, each with Send offer, a consult's agreement to process,
 * and every request's history. A consult whose agreement is still to process shows only its status on the row; the
 * Agreements to process chip finds it, and its details carry the badge.
 */
function RequestsPanel({ hospitals, requests: givenRequests, onSendOffer, onProcessAgreement, currentUser }: RequestsPanelProps) {
	// Re-renders on each minute, so Posted stays current on a page left open.
	useCurrentMinute();
	const [hospitalId, setHospitalId] = useLocationState<string>("hospital", "all", (value) =>
		hospitals.some((hospital) => hospital.id === value) ? value : undefined,
	);
	const [grouped, setGrouped] = React.useState(false);
	const [view, setView] = useLocationState<QuickViewId>("view", "all", parseQuickView);
	const [query, setQuery] = React.useState("");
	const [sort, setSort] = React.useState<RequestsSort>(null);
	// The table or the calendar, and the calendar's view (`layout`, `period`), in the address so a link opens on them.
	const [layout, setLayout] = useLocationState<RequestsLayout>("layout", "table", parseLayout);
	// The calendar's view and the day it shows, the month and today to start; Today brings it back. The view is kept
	// while the table shows, but the address names it only with the calendar on screen.
	const initialPeriod = useInitialLocation("period");
	const [calendarView, setCalendarView] = React.useState<RequestsCalendarView>(() => parseCalendarView(initialPeriod) ?? "month");
	useLocationReport("period", layout === "calendar" && calendarView !== "month" ? calendarView : undefined);
	const [calendarDate, setCalendarDate] = React.useState(() => startOfDay(new Date()));
	// The offers sent from here, by request, until the app's data brings them back: shown as sent, and in the history.
	const [sent, setSent] = React.useState<Record<string, { offer: ShiftOffer; activity: RequestActivity }[]>>({});
	// The agreements processed, which Contracts & billing reads too.
	const withAgreements = useRequestsWithAgreements(givenRequests);
	// The request whose details are open; `shownId` keeps the last one while the modal animates out.
	const [openId, setOpenId] = React.useState<string | null>(null);
	const [shownId, setShownId] = React.useState<string | null>(null);

	const requests = React.useMemo(
		() =>
			withAgreements.map((request): MarketplaceRequest => {
				if (request.kind === "consult") return request;
				const own = sent[request.id];
				if (!own?.length) return request;
				return {
					...request,
					offers: [...(request.offers ?? []), ...own.map((item) => item.offer)],
					activity: [...(request.activity ?? []), ...own.map((item) => item.activity)],
				};
			}),
		[withAgreements, sent],
	);
	const shown = requests.find((request) => request.id === shownId);

	const openRequest = (id: string) => {
		setShownId(id);
		setOpenId(id);
	};

	const sendOffer = (request: CoverageRequest, clinician: RequestClinician) => {
		const at = new Date().toISOString();
		setSent((current) => ({
			...current,
			[request.id]: [
				...(current[request.id] ?? []),
				{
					offer: { clinicianId: clinician.id, at, by: currentUser },
					activity: {
						id: `sent-${clinician.id}-${at}`,
						at,
						text: `Offer sent to ${clinician.name}`,
						detail: currentUser ? `By ${currentUser}` : undefined,
					},
				},
			],
		}));
		onSendOffer?.(request, clinician);
	};

	const processAgreement = (request: ConsultRequest, outcome: AgreementOutcome, reason?: string) => {
		const at = new Date().toISOString();
		const specialist = request.assignee?.name ?? "the specialist";
		recordProcessedAgreement(request.id, {
			agreement: { outcome, at, by: currentUser, reason },
			activity: {
				id: `agreement-${at}`,
				at,
				text: outcome === "added" ? `${specialist} added to ${hospitalName(request.hospitalId)}’s agreements` : `Agreement not added`,
				detail: [reason, currentUser ? `By ${currentUser}` : undefined].filter(Boolean).join(" · ") || undefined,
			},
		});
		onProcessAgreement?.(request, outcome, reason);
	};

	const alphabetical = React.useMemo(() => [...hospitals].sort((a, b) => a.name.localeCompare(b.name)), [hospitals]);
	const hospitalName = (id: string) => hospitals.find((hospital) => hospital.id === id)?.name ?? "";

	const onCalendar = layout === "calendar";
	// A consults-only view has nothing to place on a day: the calendar shows All, and a link that pairs the two opens
	// that way. Switching to the calendar sets it back to All (`changeLayout`), so no muted chip stays pressed.
	const shownView = onCalendar && isConsultsOnlyView(view) ? "all" : view;
	const changeLayout = (next: RequestsLayout) => {
		if (next === "calendar" && isConsultsOnlyView(view)) setView("all");
		setLayout(next);
	};

	const inTab = requests.filter((request) => hospitalId === "all" || request.hospitalId === hospitalId);
	// The chips count what the view can show, as Monitoring's do: the requests in the current tab, and on the calendar
	// only its shifts, so a chip's count matches the title's (PRD Marketplace MKT-040).
	const countable = onCalendar ? inTab.filter((request) => request.kind === "coverage") : inTab;
	const search = query.trim().toLowerCase();
	const filtered = inTab.filter((request) => {
			const quickView = quickViews.find((item) => item.id === shownView);
			if (quickView && !quickView.matches(request)) return false;
			if (!search) return true;
			return [requestDiscipline(request), request.unit ?? "", kindWords[request.kind], hospitalName(request.hospitalId), request.assignee?.name ?? ""]
				.join(" ")
				.toLowerCase()
				.includes(search);
		});
	// The calendar places shifts on days; a consult is for now, not a day's shift, so it stays in the table, and the
	// title counts what the calendar holds.
	const visible = sortRequests(onCalendar ? filtered.filter((request) => request.kind === "coverage") : filtered, sort);
	const calendarShifts = visible.filter((request): request is CoverageRequest => request.kind === "coverage");

	// The page's summary, Monitoring's convention (PRD Marketplace MKT-040): the requests shown and where, bold, then what's
	// still waiting. One hospital, picked on its tab or the only one the filters leave, reads by name ("2 requests at
	// Alliance Community"); otherwise "across 5 hospitals".
	const shownHospitalIds = new Set((visible.length ? visible : inTab).map((request) => request.hospitalId));
	const singleHospital =
		hospitalId !== "all"
			? hospitals.find((hospital) => hospital.id === hospitalId)
			: shownHospitalIds.size === 1
				? hospitals.find((hospital) => shownHospitalIds.has(hospital.id))
				: undefined;
	const waitingCount = visible.filter(isWaiting).length;

	// Grouping is for All hospitals only: a single hospital's tab is already one group, so there the switch shows off and
	// All hospitals brings back the choice. It stays enabled: turning it on from a hospital's tab goes to All hospitals,
	// grouped. Monitoring's Group by hospital does the same (Dec 23, 2026, user's call).
	const showGrouped = grouped && hospitalId === "all";
	const changeGrouped = (checked: boolean) => {
		if (checked && hospitalId !== "all") setHospitalId("all");
		setGrouped(checked);
	};
	const groups =
		showGrouped
			? alphabetical
					.map((hospital) => ({ hospital, rows: visible.filter((request) => request.hospitalId === hospital.id) }))
					.filter((group) => group.rows.length)
			: [{ hospital: null, rows: visible }];

	const sortBy = (column: "when" | "posted") =>
		setSort((current) => ({
			column,
			// First click: When soonest first, Posted newest first; the next click reverses it.
			direction:
				current?.column === column
					? current.direction === "ascending"
						? "descending"
						: "ascending"
					: column === "when"
						? "ascending"
						: "descending",
		}));
	const sortedAs = (column: "when" | "posted") => (sort?.column === column ? sort.direction : undefined);

	return (
		<div className='flex min-w-0 flex-1 flex-col'>
			<div className='flex items-center justify-between gap-6 border-b border-border pr-6 pl-4'>
				<RequestsHospitalTabs hospitals={alphabetical} requests={requests} value={hospitalId} onValueChange={setHospitalId} />
				{/* Grouping is the table's: the calendar is by day. */}
				{onCalendar ? null : (
					<div className='shrink-0'>
						<Switch
							label='Group by hospital'
							labelSide='left'
							checked={showGrouped}
							onCheckedChange={changeGrouped}
						/>
					</div>
				)}
			</div>

			<main className='flex flex-1 flex-col gap-6 p-6'>
				<Typography as='h1' size='2xl' weight='regular' aria-live='polite'>
					<span className='font-bold'>
						{requestCountText(visible.length)}
						{singleHospital
							? ` at ${singleHospital.name}`
							: shownHospitalIds.size
								? ` across ${shownHospitalIds.size} ${shownHospitalIds.size === 1 ? "hospital" : "hospitals"}`
								: null}
					</span>{" "}
					· {waitingCount} waiting
				</Typography>

				{/* For the consults-only chips' tooltips on the calendar. */}
				<TooltipProvider>
					<FilterBar aria-label='Filter requests'>
						<FilterBarFilters>
							<SearchInput value={query} onValueChange={setQuery} placeholder='Search requests' />
							<FilterBarChip pressed={shownView === "all"} onPressedChange={() => setView("all")}>
								All
							</FilterBarChip>
							{quickViews.map((item) =>
								onCalendar && "consultsOnly" in item ? (
									// Consults aren't on the calendar: the chip stays in its place, muted, its tooltip saying why;
									// pressing it opens the table on that view. It keeps the table's count, the consults it opens
									// there, so the row doesn't change width between Table and Calendar (PRD Marketplace MKT-040).
									<Tooltip key={item.id}>
										<TooltipTrigger asChild>
											<FilterBarChip
												muted
												pressed={false}
												onPressedChange={() => {
													setView(item.id);
													setLayout("table");
												}}
												count={inTab.filter(item.matches).length}
											>
												{item.label}
											</FilterBarChip>
										</TooltipTrigger>
										<TooltipContent side='top'>
											Consults aren’t on the calendar. The table shows them.
										</TooltipContent>
									</Tooltip>
								) : (
									<FilterBarChip
										key={item.id}
										pressed={shownView === item.id}
										onPressedChange={(pressed) => setView(pressed ? item.id : "all")}
										count={countable.filter(item.matches).length}
									>
										{item.label}
									</FilterBarChip>
								),
							)}
						</FilterBarFilters>
						<FilterBarControls>
							<SegmentedToggle label='View' options={layoutOptions} value={layout} onValueChange={changeLayout} iconOnly />
						</FilterBarControls>
					</FilterBar>
				</TooltipProvider>

				{/* The calendar shows whatever the filters leave, even only consults (Waiting, or a search): it holds shifts
				alone, and the consults-only chips are muted here, their tooltip pointing to the table, a press opening it. */}
				{onCalendar && inTab.length ? (
					<RequestsCalendar
						shifts={calendarShifts}
						view={calendarView}
						onViewChange={setCalendarView}
						date={calendarDate}
						onDateChange={setCalendarDate}
						today={startOfDay(new Date())}
						hospitalName={hospitalName}
						showHospital={hospitalId === "all"}
						onOpenRequest={openRequest}
					/>
				) : visible.length ? (
					// The design's rows are 72px with 12px above and below (`491:7991`), taller than Table's sizes (DESIGN.md
					// "Intercept Live › Marketplace Requests").
					<Table size='md' aria-label='Requests' className='min-w-[64rem] [--table-cell-h:4.5rem] [--table-cell-py:0.75rem]'>
						<TableHeader variant='flat'>
							<TableRow className='hover:bg-transparent'>
								<TableHead scope='col' className={columnClassNames[0]}>
									Discipline
								</TableHead>
								<TableHead scope='col' className={columnClassNames[1]}>
									Status
								</TableHead>
								<TableHead scope='col' className={columnClassNames[2]}>
									Type
								</TableHead>
								<TableHead scope='col' className={columnClassNames[3]}>
									Hospital
								</TableHead>
								<TableSortHead scope='col' className={columnClassNames[4]} sorted={sortedAs("when")} onSort={() => sortBy("when")}>
									When
								</TableSortHead>
								<TableHead scope='col' className={columnClassNames[5]}>
									Assigned to
								</TableHead>
								<TableSortHead
									scope='col'
									className={columnClassNames[6]}
									sorted={sortedAs("posted")}
									onSort={() => sortBy("posted")}
								>
									Posted
								</TableSortHead>
							</TableRow>
						</TableHeader>
						{groups.map(({ hospital, rows }) => (
							<TableBody key={hospital?.id ?? "all"}>
								{hospital ? (
									<TableRow className='hover:bg-transparent'>
										<GridSection asChild>
											<th scope='rowgroup' colSpan={columnClassNames.length}>
												{hospital.name}
											</th>
										</GridSection>
									</TableRow>
								) : null}
								{rows.map((request) => (
									<RequestRow
										key={request.id}
										request={request}
										hospitalName={hospitalName(request.hospitalId)}
										onOpen={() => openRequest(request.id)}
									/>
								))}
							</TableBody>
						))}
					</Table>
				) : inTab.length ? (
					<NoData>No requests match these filters</NoData>
				) : (
					<div className='flex flex-1 items-center justify-center'>
						<EmptyState
							icon={<BriefcaseBusinessIcon />}
							title='No coverage requests'
							description="Hospitals' requests for specialists and shift coverage will appear here."
						/>
					</div>
				)}
			</main>

			<RequestDetailsDialog
				request={shown}
				hospitalName={shown ? hospitalName(shown.hospitalId) : ""}
				open={openId !== null}
				onOpenChange={(open) => setOpenId(open ? shownId : null)}
				onSendOffer={sendOffer}
				// Intercept oversight may open a shift's eligible clinicians and offer it to one (PRD Marketplace MKT-044).
				canReviewClinicians
				onProcessAgreement={processAgreement}
				// Intercept oversight processes the agreements after a consult outside a hospital's (PRD Marketplace MKT-042).
				canProcessAgreements
			/>
		</div>
	);
}

export {
	RequestsPanel,
	type AgreementOutcome,
	type ConsultAgreement,
	type ConsultOffer,
	type ConsultRequest,
	type CoverageRequest,
	type CoverageRequestStatus,
	type MarketplaceRequest,
	type RequestActivity,
	type RequestAssignee,
	type RequestClinician,
	type RequestsHospital,
	type RequestsPanelProps,
	type ShiftOffer,
};
