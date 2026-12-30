import * as React from "react";
import { LayoutGridIcon, Rows3Icon, UsersIcon } from "lucide-react";

import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { Counter } from "@/components/data-display/counter";
import { Detail } from "@/components/data-display/detail";
import {
	Table,
	TableBody,
	TableCell,
	TableHeader,
	TableRow,
	TableSortHead,
} from "@/components/data-display/table";
import { EmptyState } from "@/components/feedback/empty-state";
import { NoData } from "@/components/feedback/no-data";
import { FilterBar, FilterBarChip, FilterBarControls, FilterBarFilters } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { Tabs, TabsList, TabsTrigger } from "@/components/navigation/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { Typography } from "@/components/typography/typography";
import { useTableSort } from "@/lib/hooks/use-table-sort";

import { useLocationState } from "../../location-state";
import { SegmentedToggle } from "../../monitoring/view-controls";
import { StatusBadgeTooltip } from "../../shared/status-badge-tooltip";
import { TermTooltip } from "../../shared/term-tooltip";
import { expiresLabel, formatFullDate } from "../expiry";
import {
	Assignee,
	byLastName,
	lastNameKey,
	kindIcons,
	kindWords,
	withSubspecialty,
	type MarketplaceRequest,
	type RequestAssignee,
	type RequestsHospital,
} from "../requests/requests-parts";

// Marketplace › Clinician network (PRD Marketplace MKT-041), Intercept oversight's side, and with `ownHospital` a
// hospital's (MKT-032): every independent clinician in the Marketplace, those who take shifts and those who take consults, with their licenses, where they're privileged, the
// work they've done at each hospital and any flag Credentialing raised on them. Read only, with no rates (SC-09). Built
// as Requests is: the hospital bar, the summary, search and quick views, and a Table / Cards toggle.

/* -------------------------------------------------------------------------- */
/* Data shapes (Credentialing and the Marketplace fill these)                 */
/* -------------------------------------------------------------------------- */

/**
 * Something Credentialing raised on a clinician (PRD Marketplace MKT-041, ⚠️ MKT-OD-25, an assumption): a credential that
 * expires soon or has expired, no hospital privileges yet, or no board certification in their specialty.
 */
type ClinicianFlag =
	| {
			kind: "expires" | "expired";
			/** "Nebraska license", "Privileges at Chadron Memorial". */
			credential: string;
			/** ISO 8601. */
			on: string;
			/** For privileges, the hospital they're at: another hospital's side doesn't show the flag. */
			hospitalId?: string;
	  }
	| { kind: "no-privileges" }
	| { kind: "not-board-certified"; specialty: string };

/** One of a clinician's credentials, for their own Credentials page (PRD Marketplace MKT-024). */
type ClinicianCredential = {
	id: string;
	kind: "license" | "privileges" | "board";
	/** "Nebraska", "Sidney Regional", "Cardiology". */
	name: string;
	/** ISO 8601. */
	expiresOn: string;
};

/** The hours a clinician takes consults on a day of the week, in 24-hour time; an end at or before the start is the next day's. */
type ConsultHours = {
	/** 0 is Sunday. */
	day: number;
	/** "18:00". */
	from: string;
	to: string;
};

/** One independent clinician in the Marketplace. */
type NetworkClinician = RequestAssignee & {
	id: string;
	/** "Vascular neurology", shown after the role. */
	subspecialty?: string;
	/** What they take: shift coverage, specialist consults or both. */
	works: MarketplaceRequest["kind"][];
	/** The disciplines they cover on a shift, as requests name them: "Intensivist", "Cardiologist". */
	covers?: string[];
	/** The states they're licensed in, by name: "Nebraska". */
	licensedIn: string[];
	/** The hospitals they're privileged at, by id. */
	privilegedAt: string[];
	/** The shifts they've worked at each hospital, by id. */
	shiftsAt?: Record<string, number>;
	/** The consults they've done at each hospital, by id. */
	consultsAt?: Record<string, number>;
	flags?: ClinicianFlag[];
	/** Each credential with its expiry, and their consult hours: for their own side only (MKT-023, MKT-024). */
	credentials?: ClinicianCredential[];
	consultHours?: ConsultHours[];
};

type ClinicianNetworkPanelProps = {
	hospitals: RequestsHospital[];
	/** Every independent clinician, in any order: the panel orders them. */
	clinicians: NetworkClinician[];
	/**
	 * The hospital's side (PRD Marketplace MKT-032): the clinicians privileged there alone, with what they've done there
	 * and nothing of the other hospitals they work at. Without it, Intercept oversight's side.
	 */
	ownHospital?: RequestsHospital;
};

/* -------------------------------------------------------------------------- */
/* Rules and words                                                            */
/* -------------------------------------------------------------------------- */

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const clinicianCountText = (count: number) => plural(count, "clinician");

/**
 * A flag's badge, its color and its meaning (the tooltip, read with the badge): amber for what still works but needs
 * attention (a credential expiring, no privileges yet), red for what keeps the clinician from work (a credential
 * expired, no board certification).
 */
function flagWords(flag: ClinicianFlag, now: number): { label: string; variant: BadgeProps["variant"]; detail?: string; lines: string[] } {
	switch (flag.kind) {
		case "expires":
			return {
				label: expiresLabel(flag.on, now),
				variant: "amber",
				detail: flag.credential,
				lines: [`${flag.credential} expires ${formatFullDate(flag.on)}.`],
			};
		case "expired":
			return {
				label: "Expired",
				variant: "red",
				detail: flag.credential,
				lines: [`${flag.credential} expired ${formatFullDate(flag.on)}.`, "No work that needs it reaches them until it’s renewed."],
			};
		case "no-privileges":
			return {
				label: "No privileges",
				variant: "amber",
				lines: ["Not privileged at any hospital yet.", "No shift or consult reaches them until a hospital privileges them."],
			};
		case "not-board-certified":
			return {
				label: "Not board certified",
				variant: "red",
				detail: flag.specialty,
				lines: [`Not board certified in ${flag.specialty}.`, `${flag.specialty} consults don’t reach them.`],
			};
	}
}

const isFlagged = (clinician: NetworkClinician) => Boolean(clinician.flags?.length);

/** The quick views, one at a time, All when none: what they take, or whether Credentialing flagged them. */
const quickViews = [
	{ id: "coverage", label: kindWords.coverage, icon: kindIcons.coverage, matches: (clinician: NetworkClinician) => clinician.works.includes("coverage") },
	{ id: "consults", label: kindWords.consult, icon: kindIcons.consult, matches: (clinician: NetworkClinician) => clinician.works.includes("consult") },
	{ id: "flagged", label: "Flagged", matches: isFlagged },
] as const;

type QuickViewId = (typeof quickViews)[number]["id"] | "all";

const parseQuickView = (value: string) =>
	value === "all" || quickViews.some((item) => item.id === value) ? (value as QuickViewId) : undefined;

/** How the clinicians show: a table, or a grid of cards. Switched at the right end of the filter row, as Patients' views. */
type ClinicianNetworkLayout = "table" | "cards";

const parseLayout = (value: string) => (value === "table" || value === "cards" ? value : undefined);

const layoutOptions = [
	{ id: "table" as const, label: "Table", icon: Rows3Icon },
	{ id: "cards" as const, label: "Cards", icon: LayoutGridIcon },
];

/** The shifts and consults a clinician has done at a hospital, or across all of them (`hospitalId` "all"). */
function workDone(clinician: NetworkClinician, hospitalId: string) {
	const sum = (counts: Record<string, number> = {}) =>
		hospitalId === "all" ? Object.values(counts).reduce((total, count) => total + count, 0) : (counts[hospitalId] ?? 0);
	const shifts = sum(clinician.shiftsAt);
	const consults = sum(clinician.consultsAt);
	return { shifts, consults, total: shifts + consults };
}

/** "6 shifts · 2 consults"; empty when they've done none. */
const workDoneText = ({ shifts, consults }: ReturnType<typeof workDone>) =>
	[shifts ? plural(shifts, "shift") : "", consults ? plural(consults, "consult") : ""].filter(Boolean).join(" · ");

type ClinicianSortColumn = "name" | "flags" | "takes" | "licensed" | "privileged" | "work";

/** Flagged first, then by last name. */
const flaggedFirst = (a: NetworkClinician, b: NetworkClinician) => Number(isFlagged(b)) - Number(isFlagged(a)) || byLastName(a, b);

/** Flags' order: what keeps the clinician from work first, then what expires, the soonest first. */
const flagOrder: ClinicianFlag["kind"][] = ["expired", "not-board-certified", "expires", "no-privileges"];
/** A clinician's most serious flag; none without one, so they stay last. */
const flagSortKey = ({ flags = [] }: NetworkClinician) =>
	flags
		.map((flag) => [flagOrder.indexOf(flag.kind), "on" in flag ? new Date(flag.on).getTime() : 0])
		.sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * All hospitals, then one tab per hospital in alphabetical order, as Requests' hospital bar: each counts the clinicians
 * who can work there (privileged there), muted at rest and solid on the active tab, named in a tooltip and in the tab's
 * name for screen readers.
 */
function NetworkHospitalTabs({
	hospitals,
	clinicians,
	value,
	onValueChange,
}: {
	hospitals: RequestsHospital[];
	clinicians: NetworkClinician[];
	value: string;
	onValueChange: (value: string) => void;
}) {
	const tab = (id: string, name: string, count: number) => (
		<TabsTrigger key={id} value={id} aria-label={`${name}, ${clinicianCountText(count)}`}>
			{name}
			{count ? (
				<Tooltip>
					{/* TooltipTrigger's own `data-slot` would replace the counter's, which TabsTrigger needs. */}
					<TooltipTrigger asChild>
						<Counter
							data-slot='counter'
							aria-hidden
							variant={value === id ? "neutral" : "secondary"}
							count={count}
							className='transition-colors'
						/>
					</TooltipTrigger>
					<TooltipContent side='top'>{clinicianCountText(count)}</TooltipContent>
				</Tooltip>
			) : null}
		</TabsTrigger>
	);
	return (
		<TooltipProvider disableHoverableContent>
			<Tabs
				value={value}
				onValueChange={onValueChange}
				className='-mb-px min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
			>
				<TabsList variant='line' size='lg' aria-label='Hospital'>
					{tab("all", "All hospitals", clinicians.length)}
					{hospitals.map((hospital) =>
						tab(hospital.id, hospital.name, clinicians.filter((clinician) => clinician.privilegedAt.includes(hospital.id)).length),
					)}
				</TabsList>
			</Tabs>
		</TooltipProvider>
	);
}

/** A muted dash for a cell with nothing in it, named for screen readers. */
function Nothing({ label }: { label: string }) {
	return (
		<span className='text-muted-foreground'>
			<span aria-hidden='true'>—</span>
			<span className='sr-only'>{label}</span>
		</span>
	);
}

/** The clinician's flags: each a badge that explains itself in a tooltip, with what it's about under it. */
function ClinicianFlags({ flags, now }: { flags?: ClinicianFlag[]; now: number }) {
	if (!flags?.length) return <Nothing label='No flags' />;
	return (
		<ul className='flex flex-col gap-2'>
			{flags.map((flag) => {
				const words = flagWords(flag, now);
				return (
					<li key={`${flag.kind}-${words.detail ?? ""}`} className='flex min-w-0 flex-col items-start gap-1'>
						<StatusBadgeTooltip lines={words.lines}>
							<Badge variant={words.variant} size='xs'>
								{words.label}
							</Badge>
						</StatusBadgeTooltip>
						{words.detail ? <span className='max-w-full truncate text-xs text-muted-foreground'>{words.detail}</span> : null}
					</li>
				);
			})}
		</ul>
	);
}

/** What the clinician takes, one per line: "Shift coverage", "Specialist consult". */
const worksText = (clinician: NetworkClinician) => clinician.works.map((kind) => kindWords[kind]);

/** What "Privileged at" means, in the tooltip of the table's heading and of the cards' label. */
const privilegedAtLines = ["The hospitals that have cleared this clinician to treat patients there.", "Each hospital decides for itself."];

/** The hospitals they're privileged at, by name, in alphabetical order. */
const privilegedNames = (clinician: NetworkClinician, hospitalName: (id: string) => string) =>
	clinician.privilegedAt.map(hospitalName).filter(Boolean).sort((a, b) => a.localeCompare(b));

// The columns and their share of the table's width, spaced by their content as Requests' (DESIGN.md "Intercept Live ›
// Marketplace Requests"); Privileged at gets the most, since its hospitals wrap. Flags take the second place, where the other Marketplace tables have
// Status: what needs attention, right after who it's about (PRD Marketplace MKT-008).
const columnClassNames = ["w-[21%]", "w-[16%]", "w-[12%]", "w-[13%]", "w-[26%]", "w-[12%]"];
// The hospital's side, without Privileged at: everyone on it is privileged there.
const ownColumnClassNames = ["w-[28%]", "w-[21%]", "w-[18%]", "w-[18%]", "w-0", "w-[15%]"];

/** A clinician as one hospital sees them: no flag about their privileges at another. */
const seenFrom = (hospitalId: string) => (clinician: NetworkClinician): NetworkClinician => ({
	...clinician,
	flags: clinician.flags?.filter((flag) => !("hospitalId" in flag) || !flag.hospitalId || flag.hospitalId === hospitalId),
});

function ClinicianRow({
	clinician,
	hospitalId,
	hospitalName,
	now,
	own,
}: {
	clinician: NetworkClinician;
	hospitalId: string;
	hospitalName: (id: string) => string;
	now: number;
	/** On the hospital's own side: nothing of where else they're privileged. */
	own: boolean;
}) {
	const done = workDoneText(workDone(clinician, hospitalId));
	const privileged = privilegedNames(clinician, hospitalName);
	return (
		// Read only: the row doesn't open anything (PRD Marketplace MKT-041), so it keeps no hover fill.
		<TableRow className='hover:bg-transparent'>
			<TableCell>
				<Assignee assignee={withSubspecialty(clinician)} />
			</TableCell>
			<TableCell>
				<ClinicianFlags flags={clinician.flags} now={now} />
			</TableCell>
			<TableCell>
				<div className='flex flex-col gap-1 leading-4'>
					{worksText(clinician).map((line) => (
						<span key={line} className='truncate'>
							{line}
						</span>
					))}
				</div>
			</TableCell>
			<TableCell className='whitespace-normal'>{clinician.licensedIn.join(", ")}</TableCell>
			{own ? null : (
				<TableCell className='whitespace-normal'>{privileged.length ? privileged.join(", ") : <Nothing label='None' />}</TableCell>
			)}
			<TableCell className='whitespace-nowrap'>{done || <Nothing label='None yet' />}</TableCell>
		</TableRow>
	);
}

/** The same clinician as a card: who they are, then their flags, what they take, licenses, privileges and work done. */
function ClinicianCard({
	clinician,
	hospitalId,
	hospitalName,
	now,
	own,
}: {
	clinician: NetworkClinician;
	hospitalId: string;
	hospitalName: (id: string) => string;
	now: number;
	/** On the hospital's own side: nothing of where else they're privileged. */
	own: boolean;
}) {
	const done = workDoneText(workDone(clinician, hospitalId));
	const privileged = privilegedNames(clinician, hospitalName);
	return (
		<li className='flex min-w-0 flex-col gap-4 rounded-card border border-border bg-card p-4'>
			<div className='text-sm'>
				<Assignee assignee={withSubspecialty(clinician)} />
			</div>
			{clinician.flags?.length ? <ClinicianFlags flags={clinician.flags} now={now} /> : null}
			<dl className='grid grid-cols-2 gap-x-4 gap-y-3'>
				<Detail label='Takes'>{worksText(clinician).join(", ")}</Detail>
				<Detail label={hospitalId === "all" ? "Worked" : "Worked here"}>{done || "None yet"}</Detail>
				<Detail label='Licensed in'>{clinician.licensedIn.join(", ")}</Detail>
				{own ? null : <Detail label={<TermTooltip lines={privilegedAtLines}>Privileged at</TermTooltip>}>{privileged.length ? privileged.join(", ") : "None yet"}</Detail>}
			</dl>
		</li>
	);
}

// The cards' grid, as the Patients page's: 2 a row above 657px of page, then one more every ~256px.
const gridClassName =
	"@min-[657px]:grid-cols-2 @min-[913px]:grid-cols-3 @min-[1169px]:grid-cols-4 @min-[1617px]:grid-cols-5 @min-[1809px]:grid-cols-6 @min-[2056px]:grid-cols-7 @min-[2352px]:grid-cols-8";

/* -------------------------------------------------------------------------- */
/* The page                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Marketplace › Clinician network for Intercept oversight: the hospital bar (All hospitals, then each hospital with the
 * clinicians privileged there), the summary ("22 clinicians across 5 hospitals · 5 flagged"), search and the quick views
 * (All, Shift coverage, Specialist consult, Flagged; one at a time, in the address as `view`) with the Table / Cards
 * toggle at the row's right end (`layout`), then the clinicians, flagged first, then by last name. The table sorts by
 * Clinician and Worked. Worked counts the shifts and consults done across the network, or at the hospital whose tab is
 * picked. Read only: nothing opens, and no rates show (SC-09). With `ownHospital`, the same for the clinicians privileged
 * at that hospital, without the bar or Privileged at.
 */
function ClinicianNetworkPanel({ hospitals, clinicians: everyClinician, ownHospital }: ClinicianNetworkPanelProps) {
	const [tab, setHospitalId] = useLocationState<string>("hospital", "all", (value) =>
		!ownHospital && hospitals.some((hospital) => hospital.id === value) ? value : undefined,
	);
	const hospitalId = ownHospital?.id ?? tab;
	const clinicians = ownHospital
		? everyClinician.filter((clinician) => clinician.privilegedAt.includes(ownHospital.id)).map(seenFrom(ownHospital.id))
		: everyClinician;
	const columns = ownHospital ? ownColumnClassNames : columnClassNames;
	const [view, setView] = useLocationState<QuickViewId>("view", "all", parseQuickView);
	const [layout, setLayout] = useLocationState<ClinicianNetworkLayout>("layout", "table", parseLayout);
	const [query, setQuery] = React.useState("");
	const { sortHead, sortRows } = useTableSort<ClinicianSortColumn>({ first: { work: "descending" } });
	// When the page opened: a flag's "Expires in 23 days" counts from it.
	const [now] = React.useState(() => Date.now());

	const alphabetical = React.useMemo(() => [...hospitals].sort((a, b) => a.name.localeCompare(b.name)), [hospitals]);
	const hospitalName = (id: string) => hospitals.find((hospital) => hospital.id === id)?.name ?? "";

	const inTab = clinicians.filter((clinician) => hospitalId === "all" || clinician.privilegedAt.includes(hospitalId));
	const search = query.trim().toLowerCase();
	const visible = sortRows(
		inTab.filter((clinician) => {
			const quickView = quickViews.find((item) => item.id === view);
			if (quickView && !quickView.matches(clinician)) return false;
			if (!search) return true;
			return [
				clinician.name,
				clinician.role,
				clinician.subspecialty ?? "",
				...clinician.licensedIn,
				...(ownHospital ? [] : privilegedNames(clinician, hospitalName)),
			]
				.join(" ")
				.toLowerCase()
				.includes(search);
		}).sort(flaggedFirst),
		{
			name: lastNameKey,
			flags: flagSortKey,
			takes: (clinician) => worksText(clinician).join(", "),
			licensed: (clinician) => clinician.licensedIn.join(", ") || undefined,
			privileged: (clinician) => privilegedNames(clinician, hospitalName).join(", ") || undefined,
			work: (clinician) => workDone(clinician, hospitalId).total,
		},
	);

	// The summary, Requests' convention: the clinicians shown and where they can work, bold, then how many are flagged.
	const singleHospital = ownHospital ?? hospitals.find((hospital) => hospital.id === hospitalId);
	const shownHospitalCount = new Set(visible.flatMap((clinician) => clinician.privilegedAt)).size;
	const flaggedCount = visible.filter(isFlagged).length;

	return (
		<div className='flex min-w-0 flex-1 flex-col'>
			{ownHospital ? null : (
				<div className='flex items-center border-b border-border pr-6 pl-4'>
					<NetworkHospitalTabs hospitals={alphabetical} clinicians={clinicians} value={hospitalId} onValueChange={setHospitalId} />
				</div>
			)}

			<main className='@container flex flex-1 flex-col gap-6 p-6'>
				<Typography as='h1' size='2xl' weight='regular' aria-live='polite'>
					<span className='font-bold'>
						{clinicianCountText(visible.length)}
						{singleHospital
							? ` at ${singleHospital.name}`
							: shownHospitalCount
								? ` across ${plural(shownHospitalCount, "hospital")}`
								: null}
					</span>{" "}
					· {flaggedCount} flagged
				</Typography>

				<FilterBar aria-label='Filter clinicians'>
					<FilterBarFilters>
						<SearchInput value={query} onValueChange={setQuery} placeholder='Search clinicians' />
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
								{"icon" in item ? <item.icon aria-hidden='true' /> : null}
								{item.label}
							</FilterBarChip>
						))}
					</FilterBarFilters>
					<FilterBarControls>
						<SegmentedToggle label='View' options={layoutOptions} value={layout} onValueChange={setLayout} iconOnly />
					</FilterBarControls>
				</FilterBar>

				{visible.length ? (
					layout === "cards" ? (
						<ul aria-label='Clinicians' className={`grid grid-cols-1 gap-4 ${gridClassName}`}>
							{visible.map((clinician) => (
								<ClinicianCard
									key={clinician.id}
									clinician={clinician}
									hospitalId={hospitalId}
									hospitalName={hospitalName}
									now={now}
									own={Boolean(ownHospital)}
								/>
							))}
						</ul>
					) : (
						<Table size='md' aria-label='Clinicians' className='min-w-[64rem]'>
							<TableHeader variant='flat'>
								<TableRow className='hover:bg-transparent'>
									<TableSortHead scope='col' className={columns[0]} {...sortHead("name")}>
										Clinician
									</TableSortHead>
									<TableSortHead scope='col' className={columns[1]} {...sortHead("flags")}>
										Flags
									</TableSortHead>
									<TableSortHead scope='col' className={columns[2]} {...sortHead("takes")}>
										Takes
									</TableSortHead>
									<TableSortHead scope='col' className={columns[3]} {...sortHead("licensed")}>
										Licensed in
									</TableSortHead>
									{ownHospital ? null : (
										<TableSortHead scope='col' className={columns[4]} {...sortHead("privileged")} tooltip={privilegedAtLines.map((line) => <span key={line}>{line}</span>)}>
											Privileged at
										</TableSortHead>
									)}
									<TableSortHead scope='col' className={columns[5]} {...sortHead("work")}>
										{hospitalId === "all" ? "Worked" : "Worked here"}
									</TableSortHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{visible.map((clinician) => (
									<ClinicianRow
										key={clinician.id}
										clinician={clinician}
										hospitalId={hospitalId}
										hospitalName={hospitalName}
										now={now}
										own={Boolean(ownHospital)}
									/>
								))}
							</TableBody>
						</Table>
					)
				) : inTab.length ? (
					<NoData>No clinicians match these filters</NoData>
				) : (
					<div className='flex flex-1 items-center justify-center'>
						<EmptyState
							icon={<UsersIcon />}
							title='No clinicians yet'
							description={
								ownHospital
									? "Clinicians who can work at your hospital will appear here, with their credentials."
									: "Clinicians who take Marketplace shifts will appear here, with their credentials."
							}
						/>
					</div>
				)}
			</main>
		</div>
	);
}

export {
	ClinicianNetworkPanel,
	type ClinicianCredential,
	type ClinicianFlag,
	type ClinicianNetworkPanelProps,
	type ConsultHours,
	type NetworkClinician,
};
