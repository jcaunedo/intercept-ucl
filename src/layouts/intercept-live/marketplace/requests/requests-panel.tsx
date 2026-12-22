import * as React from "react";
import { BriefcaseBusinessIcon } from "lucide-react";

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
import { FilterBar, FilterBarChip, FilterBarFilters } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { Switch } from "@/components/forms/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/navigation/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { Typography } from "@/components/typography/typography";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";

import { useLocationState } from "../../location-state";
import { RequestDetailsDialog } from "./request-details-dialog";
import {
	Assignee,
	ConsultUrgency,
	isOpenShift,
	isWaiting,
	kindWords,
	Posted,
	CellLines,
	requestDiscipline,
	RequestStatus,
	ShiftWhen,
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
	/** Who is signed in, for the history's "By …" on an offer they send: "Ryan Cooper, Operations Lead". */
	currentUser?: string;
};

/* -------------------------------------------------------------------------- */
/* Rules                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * The urgent and emergent consults a hospital tab counts, in the color of the most urgent: Emergent is Critical's red,
 * Urgent High's orange (⚠️ read from the design, Intercept-Live `497:23371`; PRD Marketplace MKT-OD-17).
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
 */
const quickViews = [
	{ id: "coverage", label: "Shift coverage", matches: (request: MarketplaceRequest) => request.kind === "coverage" },
	{ id: "consults", label: "Specialist consult", matches: (request: MarketplaceRequest) => request.kind === "consult" },
	{ id: "open-shifts", label: "Open shifts", matches: isOpenShift },
	{ id: "waiting", label: "Waiting", matches: isWaiting },
	{
		id: "agreements",
		label: "Agreements to process",
		matches: (request: MarketplaceRequest) => request.kind === "consult" && Boolean(request.agreementToProcess),
	},
] as const;

type QuickViewId = (typeof quickViews)[number]["id"] | "all";

const parseQuickView = (value: string) =>
	value === "all" || quickViews.some((item) => item.id === value) ? (value as QuickViewId) : undefined;

/** The table's sort: a column and its direction, or none (waiting first, then the rest, each oldest first). */
type RequestsSort = { column: "when" | "posted"; direction: TableSortDirection } | null;

const time = (iso: string) => new Date(iso).getTime();

/** When a request is for: a shift's start; a consult is for now, so the time it was sent. */
const requestWhen = (request: MarketplaceRequest) => time(request.kind === "coverage" ? request.start : request.postedAt);

/**
 * The default order (PRD Marketplace MKT-040, ⚠️ MKT-OD-10): what nobody has taken yet first, oldest first, so what has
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

// The columns and their share of the table's width, from the design's widths (`491:7991`).
const columnClassNames = ["w-[19%]", "w-[13%]", "w-[14%]", "w-[17%]", "w-[10%]", "w-[17%]", "w-[10%]"];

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
			<TableCell className='truncate'>{kindWords[request.kind]}</TableCell>
			<TableCell className='truncate'>{hospitalName}</TableCell>
			<TableCell>{request.kind === "coverage" ? <ShiftWhen request={request} /> : <ConsultUrgency urgency={request.urgency} />}</TableCell>
			<TableCell>
				<RequestStatus request={request} />
			</TableCell>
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
 * and its urgent and emergent consults; Group by location at its right), the count, search and the quick views (All
 * requests, Shift coverage, Specialist consult, Open shifts, Waiting, Agreements to process; one at a time, in the address as `view`, so
 * a link opens on one), then the table, its When and
 * Posted columns sortable. Grouped, a band names each hospital. A row opens the request's details in a modal
 * (RequestDetailsDialog): an open shift's eligible clinicians, each with Send offer, and every request's history.
 */
function RequestsPanel({ hospitals, requests: givenRequests, onSendOffer, currentUser }: RequestsPanelProps) {
	// Re-renders on each minute, so Posted stays current on a page left open.
	useCurrentMinute();
	const [hospitalId, setHospitalId] = React.useState("all");
	const [grouped, setGrouped] = React.useState(false);
	const [view, setView] = useLocationState<QuickViewId>("view", "all", parseQuickView);
	const [query, setQuery] = React.useState("");
	const [sort, setSort] = React.useState<RequestsSort>(null);
	// The offers sent from here, by request, until the app's data brings them back: shown as sent, and in the history.
	const [sent, setSent] = React.useState<Record<string, { offer: ShiftOffer; activity: RequestActivity }[]>>({});
	// The request whose details are open; `shownId` keeps the last one while the modal animates out.
	const [openId, setOpenId] = React.useState<string | null>(null);
	const [shownId, setShownId] = React.useState<string | null>(null);

	const requests = React.useMemo(
		() =>
			givenRequests.map((request): MarketplaceRequest => {
				const own = sent[request.id];
				if (!own?.length || request.kind !== "coverage") return request;
				return {
					...request,
					offers: [...(request.offers ?? []), ...own.map((item) => item.offer)],
					activity: [...(request.activity ?? []), ...own.map((item) => item.activity)],
				};
			}),
		[givenRequests, sent],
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

	const alphabetical = React.useMemo(() => [...hospitals].sort((a, b) => a.name.localeCompare(b.name)), [hospitals]);
	const hospitalName = (id: string) => hospitals.find((hospital) => hospital.id === id)?.name ?? "";

	// The chips count the requests in the current tab, as Monitoring's do.
	const inTab = requests.filter((request) => hospitalId === "all" || request.hospitalId === hospitalId);
	const search = query.trim().toLowerCase();
	const visible = sortRequests(
		inTab.filter((request) => {
			const quickView = quickViews.find((item) => item.id === view);
			if (quickView && !quickView.matches(request)) return false;
			if (!search) return true;
			return [requestDiscipline(request), request.unit ?? "", kindWords[request.kind], hospitalName(request.hospitalId), request.assignee?.name ?? ""]
				.join(" ")
				.toLowerCase()
				.includes(search);
		}),
		sort,
	);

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

	// Grouping is for All hospitals only: a single hospital's tab is already one group (as Monitoring's Group by hospital).
	const groups =
		grouped && hospitalId === "all"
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
				<div className='shrink-0'>
					<Switch
						label='Group by location'
						labelSide='left'
						checked={grouped}
						disabled={hospitalId !== "all"}
						onCheckedChange={setGrouped}
					/>
				</div>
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

				<FilterBar aria-label='Filter requests'>
					<FilterBarFilters>
						<SearchInput value={query} onValueChange={setQuery} placeholder='Search requests' />
						<FilterBarChip pressed={view === "all"} onPressedChange={() => setView("all")}>
							All
						</FilterBarChip>
						{quickViews.map((item) => (
							<FilterBarChip
								key={item.id}
								pressed={view === item.id}
								onPressedChange={(pressed) => setView(pressed ? item.id : "all")}
								count={inTab.filter(item.matches).length}
							>
								{item.label}
							</FilterBarChip>
						))}
					</FilterBarFilters>
				</FilterBar>

				{visible.length ? (
					// The design's rows are 72px with 12px above and below (`491:7991`), taller than Table's sizes (DESIGN.md
					// "Intercept Live › Marketplace Requests").
					<Table size='md' aria-label='Requests' className='min-w-[64rem] [--table-cell-h:4.5rem] [--table-cell-py:0.75rem]'>
						<TableHeader variant='flat'>
							<TableRow className='hover:bg-transparent'>
								<TableHead scope='col' className={columnClassNames[0]}>
									Discipline
								</TableHead>
								<TableHead scope='col' className={columnClassNames[1]}>
									Type
								</TableHead>
								<TableHead scope='col' className={columnClassNames[2]}>
									Hospital
								</TableHead>
								<TableSortHead scope='col' className={columnClassNames[3]} sorted={sortedAs("when")} onSort={() => sortBy("when")}>
									When
								</TableSortHead>
								<TableHead scope='col' className={columnClassNames[4]}>
									Status
								</TableHead>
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
			/>
		</div>
	);
}

export {
	RequestsPanel,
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
