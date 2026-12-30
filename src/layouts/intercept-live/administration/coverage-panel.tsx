import * as React from "react";
import { CalendarCheckIcon, CalendarDaysIcon, ListIcon, MoonIcon, SunIcon } from "lucide-react";

import { GridSection } from "@/components/data-display/grid-section";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { EmptyState } from "@/components/feedback/empty-state";
import { NoData } from "@/components/feedback/no-data";
import { FilterBar, FilterBarChip, FilterBarControls, FilterBarFilters } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { CalendarNavigation } from "@/components/navigation/calendar-navigation";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { Typography } from "@/components/typography/typography";
import { useTableSort } from "@/lib/hooks/use-table-sort";
import { cn } from "@/lib/utils";

import { useLocationState } from "../location-state";
import { disciplineName } from "../marketplace/discipline";
import { Assignee, CellLines, lastNameKey, type RequestAssignee } from "../marketplace/requests/requests-parts";
import { SegmentedToggle } from "../monitoring/view-controls";
import { openShiftToneClassName, uncoveredShiftClassName } from "../shared/uncovered-shift";
import {
	disciplines,
	isUncovered,
	type AdministrationContext,
	type CoverageStatus,
	type Discipline,
	type SlotCoverage,
} from "./administration-data";
import { coverageWords, HospitalTabs, PageTitle, plural, RowOpener, shiftDay, shiftHours, StatusBadge } from "./administration-parts";
import { CoverageShiftDialog } from "./coverage-shift-dialog";
import { addDays, useAdministration, weekFrom } from "./use-administration";

// Administration › Coverage (PRD System Administration SYA-040): seven days of shifts across the hospitals, who's on each
// and which have nobody. Read only but for one thing: an Operations Lead posts a gap to the Marketplace (SYA-042).

/** The quick views, one at a time, All when none. */
const quickViews = [
	{ id: "gaps", label: "Gaps", matches: ({ status }: SlotCoverage) => status === "gap" || status === "uncovered" },
	{ id: "marketplace", label: "On the Marketplace", matches: ({ status, booked }: SlotCoverage) => status === "posted" || Boolean(booked) },
	{ id: "not-eligible", label: "Not eligible", matches: ({ status }: SlotCoverage) => status === "not-eligible" },
] as const;

type QuickViewId = (typeof quickViews)[number]["id"] | "all";

const parseQuickView = (value: string) => (value === "all" || quickViews.some((item) => item.id === value) ? (value as QuickViewId) : undefined);

const layoutOptions = [
	{ id: "grid" as const, label: "Grid", icon: CalendarDaysIcon },
	{ id: "list" as const, label: "List", icon: ListIcon },
];

const people = ({ booked, providers }: SlotCoverage): RequestAssignee[] => (booked ? [booked, ...providers] : providers);

const lastName = (person: RequestAssignee) => person.name.split(",")[0].trim().split(/\s+/).at(-1) ?? person.name;

/** A chip's colors. Covered is quiet, so what isn't stands out; nobody on it is dashed, as an open shift is everywhere. */
const chipTones: Record<CoverageStatus, string> = {
	covered: "bg-neutral-subtle text-foreground",
	"not-eligible": "bg-badge-amber text-badge-amber-foreground",
	posted: cn(openShiftToneClassName, uncoveredShiftClassName),
	gap: cn("bg-badge-red text-badge-red-foreground", uncoveredShiftClassName),
	uncovered: cn("bg-badge-red text-badge-red-foreground", uncoveredShiftClassName),
};
const chipWords: Partial<Record<CoverageStatus, string>> = { posted: "Posted", gap: "Gap", uncovered: "Not covered" };

const statusText = (shift: SlotCoverage) => (shift.booked ? "Covered through the Marketplace" : coverageWords[shift.status].label);

/** One shift on the grid: day or night, then who's on it or what's missing. The whole shift is in its tooltip and name. */
function ShiftChip({ shift, onOpen }: { shift: SlotCoverage; onOpen: () => void }) {
	const { slot, hospital, status, booked } = shift;
	const Icon = slot.kind === "day" ? SunIcon : MoonIcon;
	const on = people(shift);
	const hours = shiftHours(slot.start, slot.end, slot.timeZone);
	const names = on.map((person) => person.name).join(", ");
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<button
					type='button'
					aria-haspopup='dialog'
					aria-label={[disciplineName(slot.role), hospital.name, `${shiftDay(slot.start, slot.timeZone)}, ${hours}`, statusText(shift), names].filter(Boolean).join(", ")}
					onClick={onOpen}
					data-status={status}
					className={cn(
						"flex h-6 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left text-xs font-medium transition-[filter] hover:brightness-95 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
						booked ? "bg-badge-blue text-badge-blue-foreground" : chipTones[status],
					)}
				>
					<Icon className='size-3 shrink-0' aria-hidden />
					<span className='truncate'>{chipWords[status] ?? `${lastName(on[0])}${on.length > 1 ? ` +${on.length - 1}` : ""}`}</span>
				</button>
			</TooltipTrigger>
			<TooltipContent side='top' className='flex max-w-72 flex-col items-start gap-0.5'>
				<span className='font-semibold'>
					{disciplineName(slot.role)} · {slot.unit} · {hospital.name}
				</span>
				<span>
					{shiftDay(slot.start, slot.timeZone)}, {hours}
				</span>
				<span>{[statusText(shift), names].filter(Boolean).join(" · ")}</span>
				{shift.problems.map(({ provider, reason }) => (
					<span key={provider.id}>{reason}</span>
				))}
			</TooltipContent>
		</Tooltip>
	);
}

type GridProps = { shifts: SlotCoverage[]; days: string[]; today: string; showHospital: boolean; onOpen: (id: string) => void };

/** The week as a grid: hospitals as groups, disciplines as rows, days as columns, a day and a night shift in each. */
function CoverageGrid({ shifts, days, today, showHospital, onOpen }: GridProps) {
	const hospitals = [...new Map(shifts.map(({ hospital }) => [hospital.id, hospital])).values()].sort((a, b) => a.name.localeCompare(b.name));
	const dayName = (date: string, options: Intl.DateTimeFormatOptions) =>
		new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
	const row = (hospitalId: string, role: Discipline) => {
		const inRow = shifts.filter(({ slot }) => slot.hospitalId === hospitalId && slot.role === role);
		if (!inRow.length) return null;
		return (
			<tr key={role} className='border-t border-border first:border-t-0'>
				<th scope='row' className='sticky left-0 z-10 bg-background px-3 py-1.5 text-left align-middle font-semibold'>
					{disciplineName(role)}
				</th>
				{days.map((date) => (
					<td key={date} className='border-l border-border px-1.5 py-1.5 align-top'>
						<div className='flex flex-col gap-1'>
							{(["day", "night"] as const).map((kind) => {
								const shift = inRow.find(({ slot }) => slot.date === date && slot.kind === kind);
								return shift ? <ShiftChip key={kind} shift={shift} onOpen={() => onOpen(shift.slot.id)} /> : null;
							})}
						</div>
					</td>
				))}
			</tr>
		);
	};
	return (
		<div className='overflow-x-auto rounded-card border border-border'>
			<table aria-label='Coverage' className='w-full min-w-[60rem] table-fixed border-collapse text-sm'>
				<thead className='bg-background-subtle'>
					<tr>
						<th scope='col' className='sticky left-0 z-10 w-40 bg-background-subtle px-3 py-2 text-left font-medium text-muted-foreground'>
							Discipline
						</th>
						{days.map((date) => (
							<th key={date} scope='col' className='border-l border-border px-3 py-2 text-left font-normal'>
								<span className='flex items-center gap-1.5'>
									<span className='font-medium text-muted-foreground'>{dayName(date, { weekday: "short" })}</span>
									<span
										aria-current={date === today ? "date" : undefined}
										className={cn(
											"flex size-6 items-center justify-center rounded-full font-semibold",
											date === today && "bg-foreground text-background",
										)}
									>
										{dayName(date, { day: "numeric" })}
									</span>
								</span>
							</th>
						))}
					</tr>
				</thead>
				{hospitals.map((hospital) => (
					<tbody key={hospital.id}>
						{showHospital ? (
							<tr className='border-t border-border'>
								<GridSection asChild>
									<th scope='rowgroup' colSpan={days.length + 1}>
										{hospital.name}
									</th>
								</GridSection>
							</tr>
						) : null}
						{disciplines.map((role) => row(hospital.id, role))}
					</tbody>
				))}
			</table>
		</div>
	);
}

// What needs covering first, when nothing is sorted and by Status: a shift under way with nobody, then gaps, then who can't work.
const statusOrder: CoverageStatus[] = ["uncovered", "gap", "not-eligible", "posted", "covered"];

function CoverageList({ shifts, onOpen }: { shifts: SlotCoverage[]; onOpen: (id: string) => void }) {
	const { sortHead, sortRows } = useTableSort<"discipline" | "status" | "when" | "hospital" | "people">();
	const byWhen = (a: SlotCoverage, b: SlotCoverage) =>
		Date.parse(a.slot.start) - Date.parse(b.slot.start) || a.hospital.name.localeCompare(b.hospital.name);
	const rows = sortRows(
		[...shifts].sort((a, b) => statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status) || byWhen(a, b)),
		{
			discipline: ({ slot }) => [disciplineName(slot.role), slot.unit],
			status: ({ status }) => statusOrder.indexOf(status),
			when: ({ slot, hospital }) => [Date.parse(slot.start), hospital.name],
			hospital: ({ hospital }) => hospital.name,
			people: (shift) => lastNameKey(people(shift)[0]),
		},
	);
	return (
		<Table size='md' aria-label='Coverage' className='min-w-[60rem] table-fixed'>
			<TableHeader variant='flat'>
				<TableRow className='hover:bg-transparent'>
					<TableSortHead scope='col' className='w-[26%]' {...sortHead("discipline")}>
						Discipline
					</TableSortHead>
					<TableSortHead scope='col' {...sortHead("status")}>
						Status
					</TableSortHead>
					<TableSortHead scope='col' {...sortHead("when")}>
						When
					</TableSortHead>
					<TableSortHead scope='col' {...sortHead("hospital")}>
						Hospital
					</TableSortHead>
					<TableSortHead scope='col' {...sortHead("people")}>
						Covered by
					</TableSortHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{rows.map((shift) => {
					const { slot, hospital, status } = shift;
					const on = people(shift);
					return (
						<TableRow key={slot.id} onClick={() => onOpen(slot.id)} className='cursor-pointer'>
							<TableCell>
								<CellLines detail={slot.unit}>
									<RowOpener onOpen={() => onOpen(slot.id)}>{disciplineName(slot.role)}</RowOpener>
								</CellLines>
							</TableCell>
							<TableCell>
								<StatusBadge words={coverageWords[status]} />
							</TableCell>
							<TableCell>
								<CellLines detail={shiftHours(slot.start, slot.end, slot.timeZone)}>{shiftDay(slot.start, slot.timeZone)}</CellLines>
							</TableCell>
							<TableCell className='truncate'>{hospital.name}</TableCell>
							<TableCell>
								<div className='flex items-center gap-2'>
									<Assignee assignee={on[0]} />
									{on.length > 1 ? (
										<span className='shrink-0 text-muted-foreground'>
											+{on.length - 1}
											<span className='sr-only'> more: {on.slice(1).map((person) => person.name).join(", ")}</span>
										</span>
									) : null}
								</div>
							</TableCell>
						</TableRow>
					);
				})}
			</TableBody>
		</Table>
	);
}

/**
 * Administration › Coverage: a hospital bar whose counts are the shifts not covered, then the seven days shown as a grid
 * or a list (`layout` in the address), with search and the Gaps, On the Marketplace and Not eligible views (`view`). A
 * shift opens in a modal (`record`).
 */
function CoveragePanel(props: AdministrationContext) {
	const { coverage, clinicians, requests, hospitals, now, today } = useAdministration(props);
	const [hospitalId, setHospitalId] = useLocationState<string>("hospital", "all", (value) =>
		hospitals.some((hospital) => hospital.id === value) ? value : undefined,
	);
	const [view, setView] = useLocationState<QuickViewId>("view", "all", parseQuickView);
	const [layout, setLayout] = useLocationState<"grid" | "list">("layout", "grid", (value) => (value === "list" ? "list" : undefined));
	const [openId, setOpenId] = useLocationState<string>("record", "", (value) => (coverage.some(({ slot }) => slot.id === value) ? value : undefined));
	const [query, setQuery] = React.useState("");
	const open = coverage.find(({ slot }) => slot.id === openId);
	// Seven days from today, so the shifts still ahead are never cut off at a week's end; a linked shift opens on its days.
	const [first, setFirst] = React.useState(() => {
		if (!open) return today;
		const days = Math.round((Date.parse(open.slot.date) - Date.parse(today)) / (24 * 60 * 60_000));
		return addDays(today, Math.floor(days / 7) * 7);
	});

	const days = weekFrom(first);
	const inWeek = coverage.filter(({ slot }) => days.includes(slot.date));
	const inTab = inWeek.filter(({ slot }) => hospitalId === "all" || slot.hospitalId === hospitalId);
	const search = query.trim().toLowerCase();
	const visible = inTab.filter((shift) => {
		const quickView = quickViews.find((item) => item.id === view);
		if (quickView && !quickView.matches(shift)) return false;
		if (!search) return true;
		const { slot, hospital } = shift;
		return [disciplineName(slot.role), slot.unit, hospital.name, ...people(shift).map((person) => person.name)].join(" ").toLowerCase().includes(search);
	});
	const notCovered = visible.filter(isUncovered).length;
	const hospital = hospitals.find((item) => item.id === hospitalId);
	const range = (() => {
		const format = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
		return `${format.format(new Date(`${days[0]}T12:00:00Z`))} – ${format.format(new Date(`${days[6]}T12:00:00Z`))}`;
	})();

	return (
		<div className='flex min-w-0 flex-1 flex-col'>
			<HospitalTabs
				hospitals={hospitals}
				value={hospitalId}
				onValueChange={setHospitalId}
				count={(id) => inWeek.filter((shift) => (id === "all" || shift.slot.hospitalId === id) && isUncovered(shift)).length}
				countText={(count) => `${plural(count, "shift")} not covered`}
			/>
			<main className='flex min-w-0 flex-1 flex-col gap-6 p-6'>
				<PageTitle rest={notCovered ? `${notCovered} not covered` : visible.length ? "all covered" : undefined}>
					{plural(visible.length, "shift")} {hospital ? `at ${hospital.name}` : `across ${plural(hospitals.length, "hospital")}`}
				</PageTitle>
				<FilterBar aria-label='Filter shifts'>
					<FilterBarFilters>
						<SearchInput value={query} onValueChange={setQuery} placeholder='Search shifts' />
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
					<FilterBarControls>
						<Typography size='sm' weight='semibold' aria-live='polite' className='whitespace-nowrap'>
							{range}
						</Typography>
						<CalendarNavigation
							previousLabel='Previous 7 days'
							nextLabel='Next 7 days'
							onPrevious={() => setFirst(addDays(first, -7))}
							onNext={() => setFirst(addDays(first, 7))}
							onToday={() => setFirst(today)}
						/>
						<SegmentedToggle label='View' options={layoutOptions} value={layout} onValueChange={setLayout} iconOnly />
					</FilterBarControls>
				</FilterBar>

				{visible.length ? (
					layout === "grid" ? (
						<TooltipProvider>
							<CoverageGrid shifts={visible} days={days} today={today} showHospital={hospitalId === "all"} onOpen={setOpenId} />
						</TooltipProvider>
					) : (
						<CoverageList shifts={visible} onOpen={setOpenId} />
					)
				) : inTab.length ? (
					<NoData>No shifts match these filters</NoData>
				) : (
					<div className='flex flex-1 items-center justify-center'>
						<EmptyState
							icon={<CalendarCheckIcon />}
							title='No schedule published for these days'
							description='Shifts appear here once the schedule is published.'
						/>
					</div>
				)}
			</main>
			<CoverageShiftDialog shift={open} clinicians={clinicians} requests={requests} now={now} onClose={() => setOpenId("")} />
		</div>
	);
}

export { CoveragePanel };
