import * as React from "react";
import { FileTextIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { SectionCard } from "@/components/cards/section-card";
import { Badge } from "@/components/data-display/badge";
import { Detail } from "@/components/data-display/detail";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/navigation/tabs";
import { Typography } from "@/components/typography/typography";

import { useLocationState } from "../../location-state";
import { usePatientNavigation } from "../../patient-navigation";
import { StatusBadgeTooltip } from "../../shared/status-badge-tooltip";
import { daysLeft, expiresLabel, expiresSoonDays, formatFullDate } from "../expiry";
import { useRequestsWithAgreements } from "../processed-agreements";
import {
	ActivityList,
	Assignee,
	byLastName,
	CellLines,
	hasAgreementToProcess,
	withSubspecialty,
	type ConsultRequest,
	type MarketplaceRequest,
	type RequestActivity,
	type RequestAssignee,
	type RequestsHospital,
} from "../requests/requests-parts";

// Marketplace › Contracts & billing, Intercept oversight's side (PRD Marketplace MKT-045): each hospital's service
// agreement, its term, the specialists it covers and its history. Read only: agreements are processed in Requests
// (MKT-042). No price, rate or invoice shows, and billing isn't part of this phase (SC-09, MKT-003).

/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

/** A specialist within a hospital's service agreement. */
type AgreementSpecialist = RequestAssignee & {
	id: string;
	/** "Neurology", counted among the agreement's specialties. */
	specialty: string;
	/** "Vascular neurology", shown after the role. */
	subspecialty?: string;
	/** Since when they're within it (ISO 8601). */
	addedAt: string;
	/** The consults they've done at this hospital. */
	consultsHere?: number;
};

/** A hospital's service agreement with Intercept (⚠️ PRD Marketplace MKT-OD-27: one per hospital is an assumption). */
type ServiceAgreement = {
	id: string;
	hospitalId: string;
	/** Its term (ISO 8601): when it started, and when it ends unless it's renewed. */
	startsOn: string;
	endsOn: string;
	specialists: AgreementSpecialist[];
	/** Its history, in any order: shown newest first. */
	activity?: RequestActivity[];
};

type ContractsPanelProps = {
	hospitals: RequestsHospital[];
	/** Each hospital's agreement, in any order: the panel orders them. A hospital without one says so on its tab. */
	agreements: ServiceAgreement[];
	/**
	 * The Marketplace's requests, Requests' own: the consults whose agreement is still to process are counted here, and
	 * the ones processed add their specialist and their line in the history (PRD Marketplace MKT-005, MKT-042).
	 */
	requests?: MarketplaceRequest[];
};

/* -------------------------------------------------------------------------- */
/* Rules and words                                                            */
/* -------------------------------------------------------------------------- */

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

type AgreementStatus = "active" | "expiring" | "expired";

/** Where the agreement's term stands (⚠️ PRD Marketplace MKT-OD-28, an assumption). */
function agreementStatus(agreement: ServiceAgreement, now: number): AgreementStatus {
	if (new Date(agreement.endsOn).getTime() < now) return "expired";
	return daysLeft(agreement.endsOn, now) <= expiresSoonDays ? "expiring" : "active";
}

/** The quick views, one at a time, All when none: the agreements that need a renewal. */
const quickViews = [
	{ id: "expiring", label: "Expiring" },
	{ id: "expired", label: "Expired" },
] as const;

type QuickViewId = (typeof quickViews)[number]["id"] | "all";

const parseQuickView = (value: string) =>
	value === "all" || quickViews.some((item) => item.id === value) ? (value as QuickViewId) : undefined;

/** The specialties an agreement covers, each once, in alphabetical order: "Cardiology, Neurology". */
const specialtiesText = (agreement: ServiceAgreement) =>
	[...new Set(agreement.specialists.map((specialist) => specialist.specialty))].sort((a, b) => a.localeCompare(b)).join(", ");

const isConsultOf = (hospitalId: string) => (request: MarketplaceRequest): request is ConsultRequest =>
	request.kind === "consult" && request.hospitalId === hospitalId;

/**
 * The agreement with what the Curator processed from its hospital's consults (MKT-042): a specialist added is within it
 * from then on, and each outcome is in its history.
 */
function withProcessed(agreement: ServiceAgreement, requests: MarketplaceRequest[]): ServiceAgreement {
	const consults = requests.filter(isConsultOf(agreement.hospitalId));
	const specialists = [...agreement.specialists];
	const activity = [...(agreement.activity ?? [])];
	for (const consult of consults) {
		const { assignee, agreement: outcome } = consult;
		if (!assignee || !outcome?.outcome || !outcome.at) continue;
		const by = outcome.by ? `By ${outcome.by}` : undefined;
		if (outcome.outcome === "added") {
			if (!specialists.some((specialist) => specialist.name === assignee.name))
				specialists.push({
					...assignee,
					id: consult.id,
					specialty: consult.specialty,
					addedAt: outcome.at,
					consultsHere: consults.filter((other) => other.assignee?.name === assignee.name).length,
				});
			activity.push({ id: `${consult.id}-added`, at: outcome.at, text: `${assignee.name} added`, detail: by });
		} else {
			activity.push({
				id: `${consult.id}-not-added`,
				at: outcome.at,
				text: `${assignee.name} not added`,
				detail: [outcome.reason, by].filter(Boolean).join(" · ") || undefined,
			});
		}
	}
	return { ...agreement, specialists, activity };
}

/** An agreement as the page shows it: its hospital's name, its status and the consults waiting for the Curator. */
type AgreementRow = { agreement: ServiceAgreement; hospitalName: string; status: AgreementStatus; toProcess: number };

const statusOrder: Record<AgreementStatus, number> = { expired: 0, expiring: 1, active: 2 };

/** The table's sort: a column and its direction, or none (what needs a renewal first, then by hospital). */
type AgreementSort = { column: "hospital" | "renewal"; direction: TableSortDirection } | null;

function sortAgreements(rows: AgreementRow[], sort: AgreementSort) {
	const byHospital = (a: AgreementRow, b: AgreementRow) => a.hospitalName.localeCompare(b.hospitalName);
	if (!sort) return [...rows].sort((a, b) => statusOrder[a.status] - statusOrder[b.status] || byHospital(a, b));
	const sign = sort.direction === "ascending" ? 1 : -1;
	if (sort.column === "hospital") return [...rows].sort((a, b) => sign * byHospital(a, b));
	return [...rows].sort(
		(a, b) => sign * (new Date(a.agreement.endsOn).getTime() - new Date(b.agreement.endsOn).getTime()) || byHospital(a, b),
	);
}

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

/** The agreement's status, its meaning in a tooltip: Active, "Expires in 23 days" (as a clinician's credential) or Expired. */
function AgreementStatusBadge({ agreement, status, now }: { agreement: ServiceAgreement; status: AgreementStatus; now: number }) {
	const on = formatFullDate(agreement.endsOn);
	const words = {
		active: { label: "Active", variant: "green", line: `In effect until ${on}.` },
		expiring: { label: expiresLabel(agreement.endsOn, now), variant: "amber", line: `In effect until ${on}. It’s due for renewal.` },
		expired: { label: "Expired", variant: "red", line: `Its term ended ${on}.` },
	} as const;
	const { label, variant, line } = words[status];
	return (
		<StatusBadgeTooltip lines={[line]}>
			<Badge variant={variant} size='xs'>
				{label}
			</Badge>
		</StatusBadgeTooltip>
	);
}

/**
 * The hospital's consults whose agreement is still to process, "1 agreement": it opens Requests on them, where the
 * Curator processes each (MKT-042). "None" without any.
 */
function ToProcess({ count, hospitalId, hospitalName }: { count: number; hospitalId: string; hospitalName: string }) {
	const openPage = usePatientNavigation()?.openPage;
	if (!count) return <span className='text-muted-foreground'>None</span>;
	const label = plural(count, "agreement");
	if (!openPage) return <>{label}</>;
	return (
		<Button
			variant='link'
			size='sm'
			className='h-auto'
			aria-label={`${label} to process at ${hospitalName}, open in Requests`}
			onClick={(event) => {
				// Its row opens the agreement; this opens Requests instead.
				event.stopPropagation();
				openPage("Requests", { view: "agreements", hospital: hospitalId });
			}}
		>
			{label}
		</Button>
	);
}

/** What stays out of this phase, said on the page the item's name promises it on (MKT-003). */
function BillingNote() {
	return (
		<SectionCard title='Billing'>
			<NoData>Not shown in this phase. Billing will appear here once the Marketplace launches.</NoData>
		</SectionCard>
	);
}

/** One hospital's agreement: the specialists it covers, beside its term, what's to process and its history. */
function AgreementDetails({ row, now }: { row: AgreementRow; now: number }) {
	const { agreement, hospitalName, status, toProcess } = row;
	const [sort, setSort] = React.useState<{ column: "name" | "consults"; direction: TableSortDirection }>({
		column: "name",
		direction: "ascending",
	});
	const sign = sort.direction === "ascending" ? 1 : -1;
	const specialists = [...agreement.specialists].sort(
		(a, b) =>
			(sort.column === "name" ? sign * byLastName(a, b) : sign * ((a.consultsHere ?? 0) - (b.consultsHere ?? 0))) || byLastName(a, b),
	);
	const sortBy = (column: "name" | "consults") =>
		setSort((current) => ({
			column,
			// First click: names A to Z, the most consults first; the next click reverses it.
			direction:
				current.column === column
					? current.direction === "ascending"
						? "descending"
						: "ascending"
					: column === "name"
						? "ascending"
						: "descending",
		}));

	return (
		<div className='grid grid-cols-1 items-start gap-6 @min-[1024px]:grid-cols-[minmax(0,1fr)_22rem]'>
			{specialists.length ? (
				<Table size='md' aria-label='Specialists within the agreement' className='min-w-[36rem]'>
					<TableHeader variant='flat'>
						<TableRow className='hover:bg-transparent'>
							<TableSortHead
								scope='col'
								className='w-1/2'
								sorted={sort.column === "name" ? sort.direction : undefined}
								onSort={() => sortBy("name")}
							>
								Specialist
							</TableSortHead>
							<TableSortHead
								scope='col'
								className='w-1/4'
								sorted={sort.column === "consults" ? sort.direction : undefined}
								onSort={() => sortBy("consults")}
							>
								Consults here
							</TableSortHead>
							<TableHead scope='col' className='w-1/4'>
								Covered since
							</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{specialists.map((specialist) => (
							// Read only: the row doesn't open anything, so it keeps no hover fill.
							<TableRow key={specialist.id} className='hover:bg-transparent'>
								<TableCell>
									<Assignee assignee={withSubspecialty(specialist)} />
								</TableCell>
								<TableCell>
									{specialist.consultsHere ? (
										plural(specialist.consultsHere, "consult")
									) : (
										<span className='text-muted-foreground'>None yet</span>
									)}
								</TableCell>
								<TableCell className='whitespace-nowrap'>{formatFullDate(specialist.addedAt)}</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			) : (
				<NoData>No specialists within this agreement yet</NoData>
			)}

			<div className='flex min-w-0 flex-col gap-4'>
				<SectionCard title='Agreement'>
					<dl className='grid grid-cols-2 gap-x-4 gap-y-3'>
						<Detail label='Status'>
							<AgreementStatusBadge agreement={agreement} status={status} now={now} />
						</Detail>
						<Detail label='Agreements to process'>
							<ToProcess count={toProcess} hospitalId={agreement.hospitalId} hospitalName={hospitalName} />
						</Detail>
						<Detail label='Started'>{formatFullDate(agreement.startsOn)}</Detail>
						<Detail label='Renewal due'>{formatFullDate(agreement.endsOn)}</Detail>
					</dl>
				</SectionCard>
				<SectionCard title='Activity'>
					<ActivityList activity={agreement.activity} />
				</SectionCard>
				<BillingNote />
			</div>
		</div>
	);
}

// The columns and their share of the table's width, spaced by their content as Requests' (DESIGN.md "Intercept Live ›
// Marketplace Requests"). Status is second, as on every Marketplace table (PRD Marketplace MKT-008).
const columnClassNames = ["w-[16%]", "w-[16%]", "w-[28%]", "w-[13%]", "w-[14%]", "w-[13%]"];

/* -------------------------------------------------------------------------- */
/* The page                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Marketplace › Contracts & billing for Intercept oversight. All hospitals lists the service agreements ("5 service
 * agreements · 1 expiring"), those due for renewal first, with search and the Expiring and Expired quick views (in the
 * address as `view`); a row opens its hospital's tab. A hospital's tab (`hospital` in the address) is its agreement: the
 * specialists it covers, its term and its history. Read only, with no amounts; Billing says it isn't part of this phase.
 */
function ContractsPanel({ hospitals, agreements, requests: givenRequests = [] }: ContractsPanelProps) {
	const [hospitalId, setHospitalId] = useLocationState<string>("hospital", "all", (value) =>
		hospitals.some((hospital) => hospital.id === value) ? value : undefined,
	);
	const [view, setView] = useLocationState<QuickViewId>("view", "all", parseQuickView);
	const [query, setQuery] = React.useState("");
	const [sort, setSort] = React.useState<AgreementSort>(null);
	// When the page opened: "Expires in 23 days" counts from it.
	const [now] = React.useState(() => Date.now());
	const requests = useRequestsWithAgreements(givenRequests);

	const alphabetical = React.useMemo(() => [...hospitals].sort((a, b) => a.name.localeCompare(b.name)), [hospitals]);
	const rows = agreements.map((given): AgreementRow => {
		const agreement = withProcessed(given, requests);
		return {
			agreement,
			hospitalName: hospitals.find((hospital) => hospital.id === agreement.hospitalId)?.name ?? "",
			status: agreementStatus(agreement, now),
			toProcess: requests.filter((request) => request.hospitalId === agreement.hospitalId && hasAgreementToProcess(request)).length,
		};
	});

	const search = query.trim().toLowerCase();
	const visible = sortAgreements(
		rows.filter(({ agreement, hospitalName, status }) => {
			if (view !== "all" && status !== view) return false;
			if (!search) return true;
			return [hospitalName, ...agreement.specialists.flatMap(({ name, specialty, subspecialty }) => [name, specialty, subspecialty ?? ""])]
				.join(" ")
				.toLowerCase()
				.includes(search);
		}),
		sort,
	);
	const expiredCount = visible.filter((row) => row.status === "expired").length;
	const expiringCount = visible.filter((row) => row.status === "expiring").length;

	const singleHospital = hospitals.find((hospital) => hospital.id === hospitalId);
	const singleRow = rows.find((row) => row.agreement.hospitalId === hospitalId);

	// A row opens its hospital's tab and is gone with the table, so focus moves to the title, which names the agreement.
	const titleRef = React.useRef<HTMLHeadingElement>(null);
	const [openedFromRow, setOpenedFromRow] = React.useState<string | null>(null);
	React.useEffect(() => {
		if (openedFromRow) titleRef.current?.focus();
	}, [openedFromRow]);
	const openAgreement = (id: string) => {
		setHospitalId(id);
		setOpenedFromRow(id);
	};
	const pickTab = (id: string) => {
		setHospitalId(id);
		setOpenedFromRow(null);
	};

	const sortBy = (column: "hospital" | "renewal") =>
		setSort((current) => ({
			column,
			// First click: hospitals A to Z, the soonest renewal first; the next click reverses it.
			direction: current?.column === column && current.direction === "ascending" ? "descending" : "ascending",
		}));
	const sortedAs = (column: "hospital" | "renewal") => (sort?.column === column ? sort.direction : undefined);

	return (
		<div className='flex min-w-0 flex-1 flex-col'>
			<div className='flex items-center border-b border-border pr-6 pl-4'>
				<Tabs
					value={hospitalId}
					onValueChange={pickTab}
					className='-mb-px min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
				>
					{/* No counters: a hospital has one agreement. */}
					<TabsList variant='line' size='lg' aria-label='Hospital'>
						<TabsTrigger value='all'>All hospitals</TabsTrigger>
						{alphabetical.map((hospital) => (
							<TabsTrigger key={hospital.id} value={hospital.id}>
								{hospital.name}
							</TabsTrigger>
						))}
					</TabsList>
				</Tabs>
			</div>

			<main className='@container flex flex-1 flex-col gap-6 p-6'>
				<Typography as='h1' size='2xl' weight='regular' aria-live='polite' ref={titleRef} tabIndex={-1} className='outline-none'>
					{singleHospital ? (
						<>
							<span className='font-bold'>{singleHospital.name}’s service agreement</span>
							{singleRow ? ` · ${plural(singleRow.agreement.specialists.length, "specialist")}` : null}
						</>
					) : (
						<>
							<span className='font-bold'>{plural(visible.length, "service agreement")}</span> · {expiringCount} expiring
							{expiredCount ? ` · ${expiredCount} expired` : null}
						</>
					)}
				</Typography>

				{singleHospital ? (
					singleRow ? (
						<AgreementDetails key={singleHospital.id} row={singleRow} now={now} />
					) : (
						<div className='flex flex-1 items-center justify-center'>
							<EmptyState
								icon={<FileTextIcon />}
								title='No service agreement yet'
								description={`${singleHospital.name}’s service agreement, and the specialists within it, will appear here.`}
							/>
						</div>
					)
				) : agreements.length ? (
					<>
						<FilterBar aria-label='Filter service agreements'>
							<FilterBarFilters>
								<SearchInput value={query} onValueChange={setQuery} placeholder='Search agreements' />
								<FilterBarChip pressed={view === "all"} onPressedChange={() => setView("all")}>
									All
								</FilterBarChip>
								{quickViews.map((item) => (
									<FilterBarChip
										key={item.id}
										pressed={view === item.id}
										onPressedChange={(pressed) => setView(pressed ? item.id : "all")}
										count={rows.filter((row) => row.status === item.id).length}
									>
										{item.label}
									</FilterBarChip>
								))}
							</FilterBarFilters>
						</FilterBar>

						{visible.length ? (
							<Table size='md' aria-label='Service agreements' className='min-w-[60rem]'>
								<TableHeader variant='flat'>
									<TableRow className='hover:bg-transparent'>
										<TableSortHead
											scope='col'
											className={columnClassNames[0]}
											sorted={sortedAs("hospital")}
											onSort={() => sortBy("hospital")}
										>
											Hospital
										</TableSortHead>
										<TableHead scope='col' className={columnClassNames[1]}>
											Status
										</TableHead>
										<TableHead scope='col' className={columnClassNames[2]}>
											Specialists
										</TableHead>
										<TableHead scope='col' className={columnClassNames[3]}>
											Started
										</TableHead>
										<TableSortHead
											scope='col'
											className={columnClassNames[4]}
											sorted={sortedAs("renewal")}
											onSort={() => sortBy("renewal")}
										>
											Renewal due
										</TableSortHead>
										<TableHead scope='col' className={columnClassNames[5]}>
											To process
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{visible.map(({ agreement, hospitalName, status, toProcess }) => (
										// A click anywhere on the row opens the agreement; the hospital is the keyboard's way in.
										<TableRow key={agreement.id} onClick={() => openAgreement(agreement.hospitalId)} className='cursor-pointer'>
											<TableCell>
												<button
													type='button'
													onClick={(event) => {
														event.stopPropagation();
														openAgreement(agreement.hospitalId);
													}}
													className='rounded-sm text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
												>
													{hospitalName}
												</button>
											</TableCell>
											<TableCell>
												<AgreementStatusBadge agreement={agreement} status={status} now={now} />
											</TableCell>
											<TableCell className='whitespace-normal'>
												<CellLines detail={specialtiesText(agreement)}>{plural(agreement.specialists.length, "specialist")}</CellLines>
											</TableCell>
											<TableCell className='whitespace-nowrap'>{formatFullDate(agreement.startsOn)}</TableCell>
											<TableCell className='whitespace-nowrap'>{formatFullDate(agreement.endsOn)}</TableCell>
											<TableCell>
												<ToProcess count={toProcess} hospitalId={agreement.hospitalId} hospitalName={hospitalName} />
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						) : (
							<NoData>No service agreements match these filters</NoData>
						)}
						<BillingNote />
					</>
				) : (
					<div className='flex flex-1 items-center justify-center'>
						<EmptyState
							icon={<FileTextIcon />}
							title='No service agreements yet'
							description='Each hospital’s service agreement, and the specialists within it, will appear here.'
						/>
					</div>
				)}
			</main>
		</div>
	);
}

export { ContractsPanel, type AgreementSpecialist, type ContractsPanelProps, type ServiceAgreement };
