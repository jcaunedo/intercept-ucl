import * as React from "react";
import { ClockIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { GridSection } from "@/components/data-display/grid-section";
import { Table, TableBody, TableCaption, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { NoData } from "@/components/feedback/no-data";
import { FilterBar, FilterBarChip, FilterBarFilters } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { useTableSort, type SortKey } from "@/lib/hooks/use-table-sort";
import { cn } from "@/lib/utils";

import { formatDateTime, formatElapsed, formatTime, matchesSearch } from "../section-parts";

// Patient details › Medications (PRD PDM-050): the active medications from the hospital's record, read-only. Continuous
// infusions show the ordered rate beside the pump's when both are known; a difference isn't flagged until an infusion
// mismatch rule is approved (PDM-OD-01). Scheduled medications say when they're due; as-needed ones, when they were last
// given and how often today.

/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

/** Where a row's data comes from, e.g. "Pump", "MAR", "Order", and when it last changed. */
type MedicationProvenance = { source: string; updatedAt: string };

type ContinuousMedication = MedicationProvenance & {
	drug: string;
	/** e.g. "8 mg in 250 mL NS". */
	concentration?: string;
	/** The order's rate or range, with units. */
	orderedRate?: string;
	/** The order's titration goal, e.g. "Titrate to MAP 65 or more". */
	titration?: string;
	/** The pump's rate with units. Missing reads "Rate unavailable", never "stopped" (PRD PC-060). */
	pumpRate?: string;
	/** The last rate change on the pump: its direction, the rate before it (same units) and when. */
	change?: { direction: "up" | "down"; from: string; at: string };
};

type ScheduledMedication = MedicationProvenance & {
	drug: string;
	dose: string;
	route: string;
	/** e.g. "Every 8 h". */
	frequency: string;
	indication?: string;
	lastGivenAt?: string;
	nextDueAt?: string;
};

type PrnMedication = MedicationProvenance & {
	drug: string;
	dose: string;
	route: string;
	frequency: string;
	/** What it's given for, e.g. "Fever over 38.5 °C". */
	indication?: string;
	lastGivenAt?: string;
	/** Doses given in the last 24 hours. */
	givenLast24h: number;
};

type PatientMedications = {
	/** The hospital whose record they come from, for the data-depth line. */
	hospital: string;
	/** When the record was last read. */
	updatedAt: string;
	continuous: ContinuousMedication[];
	scheduled: ScheduledMedication[];
	prn: PrnMedication[];
};

type MedicationsSectionProps = {
	medications: PatientMedications;
	/** Shows an infusion's pump values on the Timeline. Without it, there's no link. */
	onShowPumpValues?: (drug: string) => void;
};

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

type GroupId = "all" | "continuous" | "scheduled" | "prn";

const groupLabels: Record<Exclude<GroupId, "all">, string> = {
	continuous: "Continuous infusions",
	scheduled: "Scheduled",
	prn: "As needed",
};

// "Due in 40 min" from this close; a time further out.
const DUE_SOON = 60;

/** "Overdue · 15 min", "Due in 40 min", or the due time, in words with a glyph, never color alone. */
function DueLabel({ at, now }: { at?: string; now: number | null }) {
	if (!at) return <span className='text-muted-foreground'>--</span>;
	if (now === null) return <span>{formatTime(at)}</span>;
	const minutes = Math.round((Date.parse(at) - now) / 60_000);
	if (minutes < 0) {
		return (
			<span className='flex items-center gap-1 font-semibold text-foreground'>
				<ClockIcon aria-hidden='true' className='size-3.5 shrink-0' />
				<span>
					Overdue · <span className='whitespace-nowrap'>{formatElapsed(at, now).replace(" ago", "")}</span>
				</span>
			</span>
		);
	}
	if (minutes <= DUE_SOON) return <span className='font-semibold text-foreground'>Due in {minutes} min</span>;
	const sameDay = new Date(at).toDateString() === new Date(now).toDateString();
	// In a narrow column the date wraps before the time, never before its AM or PM.
	return <span>{(sameDay ? formatTime(at) : formatDateTime(at)).replace(/ (?=[AP]M$)/, "\u00a0")}</span>;
}

/* -------------------------------------------------------------------------- */
/* Groups                                                                     */
/* -------------------------------------------------------------------------- */

// Each group is a grid in the Labs tab's format (LabResultsTable's: `labs-section.tsx` draws its cultures the same way):
// a 34px heading row, the group's name in a grid section under it, a rule between columns, and 40px read-only rows with
// the secondary text at the right of its cell. The three grids share six columns, so their rules line up down the page;
// an infusion's Ordered and Pump take two each. A cell whose text doesn't fit on one line wraps, and its row grows. No
// column hides when the page is narrow, unlike a lab's: a missing due time could be read as nothing due. Under 832px the
// grid scrolls sideways.

const COLUMNS = 6;
const ruled = "border-l border-border";

type ContinuousColumn = "drug" | "ordered" | "pump" | "source";
type ScheduledColumn = "drug" | "dose" | "frequency" | "given" | "due" | "source";
type PrnColumn = "drug" | "dose" | "frequency" | "given" | "count" | "source";
type Column<Id extends string> = { id: Id; label: string; span?: number };

const continuousColumns: Column<ContinuousColumn>[] = [
	{ id: "drug", label: "Medication" },
	{ id: "ordered", label: "Ordered", span: 2 },
	{ id: "pump", label: "Pump", span: 2 },
	{ id: "source", label: "Source" },
];
const scheduledColumns: Column<ScheduledColumn>[] = [
	{ id: "drug", label: "Medication" },
	{ id: "dose", label: "Dose · route" },
	{ id: "frequency", label: "Frequency" },
	{ id: "given", label: "Last given" },
	{ id: "due", label: "Next due" },
	{ id: "source", label: "Source" },
];
const prnColumns: Column<PrnColumn>[] = [
	{ id: "drug", label: "Medication" },
	{ id: "dose", label: "Dose · route" },
	{ id: "frequency", label: "Frequency" },
	{ id: "given", label: "Last given" },
	{ id: "count", label: "In 24 h" },
	{ id: "source", label: "Source" },
];

const milligrams: Record<string, number> = { g: 1000, mg: 1, mcg: 0.001 };

/**
 * What a dose or a rate sorts by: its unit, then its amount (a range's low end), so only amounts in one unit are
 * compared; g, mg and mcg are one unit. One in words ("Per scale", "Per heparin nomogram") goes after the amounts.
 */
function quantityKey(text?: string): SortKey {
	if (!text) return undefined;
	const [, amount, prefix, unit] = text.match(/^([\d.,]+)(?:[–-][\d.,]+)?\s*([a-zA-Z]+)(\S*)/) ?? [];
	if (!amount) return [1, text];
	const mass = milligrams[prefix];
	return [0, (mass ? "mg" : prefix) + unit, Number(amount.replaceAll(",", "")) * (mass ?? 1)];
}

const timeKey = (iso?: string) => (iso ? Date.parse(iso) : undefined);
const sourceKey = (item: MedicationProvenance) => item.source;

// Last given and In 24 h start from the latest and the most; Next due from the soonest, an overdue dose first.
const continuousKeys: Record<ContinuousColumn, (item: ContinuousMedication) => SortKey> = {
	drug: (item) => item.drug,
	ordered: (item) => quantityKey(item.orderedRate),
	pump: (item) => quantityKey(item.pumpRate),
	source: sourceKey,
};
const doseKeys = {
	drug: (item: ScheduledMedication | PrnMedication) => item.drug,
	dose: (item: ScheduledMedication | PrnMedication) => quantityKey(item.dose),
	frequency: (item: ScheduledMedication | PrnMedication) => item.frequency,
	given: (item: ScheduledMedication | PrnMedication) => timeKey(item.lastGivenAt),
	source: sourceKey,
};
const scheduledKeys: Record<ScheduledColumn, (item: ScheduledMedication) => SortKey> = {
	...doseKeys,
	due: (item) => timeKey(item.nextDueAt),
};
const prnKeys: Record<PrnColumn, (item: PrnMedication) => SortKey> = { ...doseKeys, count: (item) => item.givenLast24h };

const groupCaptions: Record<Exclude<GroupId, "all">, string> = {
	continuous: "Continuous infusions: ordered rate, pump rate and source",
	scheduled: "Scheduled medications: dose, frequency, last given, next due and source",
	prn: "As-needed medications: dose, when to give, last given, doses in 24 hours and source",
};

const groupEmptyText: Record<Exclude<GroupId, "all">, string> = {
	continuous: "No infusions running.",
	scheduled: "No scheduled medications.",
	prn: "No as-needed medications.",
};

/** One group's grid: its columns (each sorts the group), its name, then its rows, or a line saying it has none. */
function MedicationGrid<Id extends string>({
	group,
	columns,
	sortHead,
	children,
}: {
	group: Exclude<GroupId, "all">;
	columns: Column<Id>[];
	/** The group's own sort (`useTableSort`). */
	sortHead: (column: Id) => Pick<React.ComponentProps<typeof TableSortHead>, "sorted" | "onSort">;
	children: React.ReactNode;
}) {
	const headingId = React.useId();
	return (
		<section aria-labelledby={headingId} className='@container min-w-0'>
			<Table size='sm' className='min-w-[52rem] table-fixed [--table-head-h:2.125rem] [--table-head-py:0]'>
				<TableCaption className='sr-only'>{groupCaptions[group]}</TableCaption>
				<TableHeader variant='flat'>
					<TableRow className='hover:bg-transparent'>
						{columns.map((column, index) => (
							<TableSortHead
								key={column.id}
								{...sortHead(column.id)}
								scope='col'
								colSpan={column.span}
								// The Labs grid's first column: 300px, 30% of the grid under 1024px.
								className={cn("font-medium", index === 0 ? "w-[30%] @5xl:w-75" : ruled)}
							>
								{column.label}
							</TableSortHead>
						))}
					</TableRow>
				</TableHeader>
				<TableBody>
					<TableRow className='hover:bg-transparent'>
						<GridSection asChild>
							<th scope='rowgroup' colSpan={COLUMNS}>
								<h2 id={headingId}>{groupLabels[group]}</h2>
							</th>
						</GridSection>
					</TableRow>
					{React.Children.count(children) ? (
						children
					) : (
						<TableRow className='hover:bg-transparent'>
							<TableCell colSpan={COLUMNS}>
								{/* Regular, not the first cell's semibold. */}
								<NoData className='font-normal'>{groupEmptyText[group]}</NoData>
							</TableCell>
						</TableRow>
					)}
				</TableBody>
			</Table>
		</section>
	);
}

/** A cell's value, then its secondary text at the right, or on the next line when both don't fit. */
function GridCell({ aside, className, colSpan, children }: { aside?: React.ReactNode; className?: string; colSpan?: number; children: React.ReactNode }) {
	return (
		<TableCell colSpan={colSpan} className={cn("whitespace-normal", className)}>
			<span className='flex flex-wrap items-center justify-between gap-x-3'>
				<span>{children}</span>
				{aside ? <span className='text-xs font-normal text-muted-foreground'>{aside}</span> : null}
			</span>
		</TableCell>
	);
}

/** "10:02 AM" and "2 h 10 min ago", or "Not given" when it hasn't been. */
function GivenCell({ at, now }: { at?: string; now: number | null }) {
	return (
		<GridCell className={cn(ruled, "tabular-nums")} aside={at && now !== null ? formatElapsed(at, now) : undefined}>
			{at ? formatTime(at) : <span className='text-muted-foreground'>Not given</span>}
		</GridCell>
	);
}

/**
 * Where the row comes from and how old it is (PRD PDM-050: every row has source and time). A row whose Last given already
 * shows the time only names the source.
 */
function SourceCell({ provenance, now, timeShown }: { provenance: MedicationProvenance; now: number | null; timeShown?: boolean }) {
	return (
		<GridCell className={ruled} aside={timeShown || now === null ? undefined : formatElapsed(provenance.updatedAt, now)}>
			{provenance.source}
		</GridCell>
	);
}

function ContinuousRow({
	item,
	now,
	onShowPumpValues,
}: {
	item: ContinuousMedication;
	now: number | null;
	onShowPumpValues?: (drug: string) => void;
}) {
	return (
		<TableRow className='hover:bg-transparent'>
			<GridCell aside={item.concentration}>{item.drug}</GridCell>
			<GridCell colSpan={2} className={cn(ruled, "tabular-nums")} aside={item.titration}>
				{item.orderedRate ?? <span className='text-muted-foreground'>--</span>}
			</GridCell>
			<GridCell
				colSpan={2}
				className={cn(ruled, "tabular-nums")}
				aside={
					item.change || onShowPumpValues ? (
						<span className='flex flex-wrap items-center gap-x-3'>
							{item.change ? (
								<span>
									<span aria-hidden='true'>{item.change.direction === "up" ? "▲" : "▼"} </span>
									{item.change.direction === "up" ? "Up" : "Down"} from {item.change.from} at {formatTime(item.change.at)}
								</span>
							) : null}
							{onShowPumpValues ? (
								<Button
									variant='link'
									size='xs'
									className='h-auto px-0'
									aria-label={`Pump values, ${item.drug}`}
									onClick={() => onShowPumpValues(item.drug)}
								>
									Pump values
								</Button>
							) : null}
						</span>
					) : undefined
				}
			>
				{item.pumpRate ?? <span className='text-muted-foreground'>Rate unavailable</span>}
			</GridCell>
			<SourceCell provenance={item} now={now} />
		</TableRow>
	);
}

/** A scheduled or as-needed medication: the same cells but the fifth, Next due or In 24 h (`children`). */
function DoseRow({ item, now, children }: { item: ScheduledMedication | PrnMedication; now: number | null; children: React.ReactNode }) {
	return (
		<TableRow className='hover:bg-transparent'>
			<GridCell aside={item.indication}>{item.drug}</GridCell>
			<GridCell className={cn(ruled, "tabular-nums")}>
				{item.dose} · {item.route}
			</GridCell>
			<GridCell className={ruled}>{item.frequency}</GridCell>
			<GivenCell at={item.lastGivenAt} now={now} />
			<GridCell className={cn(ruled, "tabular-nums")}>{children}</GridCell>
			<SourceCell provenance={item} now={now} timeShown={item.lastGivenAt === item.updatedAt} />
		</TableRow>
	);
}

/** "2 doses", "1 dose", "None". */
const dosesGiven = (count: number) => (count ? `${count} ${count === 1 ? "dose" : "doses"}` : "None");

/* -------------------------------------------------------------------------- */
/* MedicationsSection                                                         */
/* -------------------------------------------------------------------------- */

/**
 * Patient details › Medications (PRD PDM-050): continuous infusions, scheduled and as-needed medications from the
 * hospital's record, read-only, each with its source and time. Filtered with the app's filter bar: a search, and a chip per group, one at a
 * time, with All to start.
 */
function MedicationsSection({ medications, onShowPumpValues }: MedicationsSectionProps) {
	const now = useCurrentMinute();
	const [group, setGroup] = React.useState<GroupId>("all");
	const [query, setQuery] = React.useState("");
	const filtered = {
		continuous: medications.continuous.filter((item) => matchesSearch(query, item.drug, item.concentration)),
		scheduled: medications.scheduled.filter((item) => matchesSearch(query, item.drug, item.indication)),
		prn: medications.prn.filter((item) => matchesSearch(query, item.drug, item.indication)),
	};
	// Each grid sorts on its own, and keeps its sort while a chip hides it.
	const continuousSort = useTableSort<ContinuousColumn>();
	const scheduledSort = useTableSort<ScheduledColumn>({ first: { given: "descending" } });
	const prnSort = useTableSort<PrnColumn>({ first: { given: "descending", count: "descending" } });
	const counts = {
		continuous: medications.continuous.length,
		scheduled: medications.scheduled.length,
		prn: medications.prn.length,
	};
	const total = counts.continuous + counts.scheduled + counts.prn;
	const shown = (Object.keys(groupLabels) as (keyof typeof groupLabels)[]).filter((id) => group === "all" || group === id);
	const nothingFound = shown.every((id) => filtered[id].length === 0);

	return (
		<div className='flex flex-col gap-4'>
			<FilterBar aria-label='Medication filters'>
				<FilterBarFilters>
					<SearchInput label='Search medications' value={query} onValueChange={setQuery} />
					<FilterBarChip pressed={group === "all"} onPressedChange={() => setGroup("all")} count={total}>
						All
					</FilterBarChip>
					{(Object.keys(groupLabels) as (keyof typeof groupLabels)[]).map((id) => (
						<FilterBarChip
							key={id}
							pressed={group === id}
							onPressedChange={(pressed) => setGroup(pressed ? id : "all")}
							count={counts[id]}
						>
							{groupLabels[id]}
						</FilterBarChip>
					))}
				</FilterBarFilters>
			</FilterBar>

			<p className='-mt-1 text-xs text-muted-foreground'>
				Medications from {medications.hospital}'s record · read-only
				{now !== null ? ` · updated ${formatElapsed(medications.updatedAt, now)}` : null}
			</p>

			{nothingFound && query ? (
				<NoData>No medications match “{query}”.</NoData>
			) : (
				// 24px between the grids, as the Labs tab's results and cultures.
				<div className='flex min-w-0 flex-col gap-6'>
					{shown.map((id) =>
						// A group the search emptied is left out, so the result reads as one list.
						query && !filtered[id].length ? null : id === "continuous" ? (
							<MedicationGrid key={id} group={id} columns={continuousColumns} sortHead={continuousSort.sortHead}>
								{continuousSort.sortRows(filtered.continuous, continuousKeys).map((item, index) => (
									<ContinuousRow key={`${item.drug}-${index}`} item={item} now={now} onShowPumpValues={onShowPumpValues} />
								))}
							</MedicationGrid>
						) : id === "scheduled" ? (
							<MedicationGrid key={id} group={id} columns={scheduledColumns} sortHead={scheduledSort.sortHead}>
								{scheduledSort.sortRows(filtered.scheduled, scheduledKeys).map((item, index) => (
									<DoseRow key={`${item.drug}-${index}`} item={item} now={now}>
										<DueLabel at={item.nextDueAt} now={now} />
									</DoseRow>
								))}
							</MedicationGrid>
						) : (
							<MedicationGrid key={id} group={id} columns={prnColumns} sortHead={prnSort.sortHead}>
								{prnSort.sortRows(filtered.prn, prnKeys).map((item, index) => (
									<DoseRow key={`${item.drug}-${index}`} item={item} now={now}>
										{dosesGiven(item.givenLast24h)}
									</DoseRow>
								))}
							</MedicationGrid>
						),
					)}
				</div>
			)}
		</div>
	);
}

export {
	MedicationsSection,
	type ContinuousMedication,
	type MedicationProvenance,
	type MedicationsSectionProps,
	type PatientMedications,
	type PrnMedication,
	type ScheduledMedication,
};
