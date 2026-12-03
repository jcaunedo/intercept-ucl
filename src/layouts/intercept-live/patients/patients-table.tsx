import * as React from "react";
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/data-display/avatar";
import { Button } from "@/components/buttons/button";
import { Badge } from "@/components/data-display/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/data-display/table";
import { TagsPopover, TagsPopoverGroup } from "@/components/overlays/tags-popover";
import { handleLinkClick, openInNewTab } from "@/lib/new-tab-click";
import { cn } from "@/lib/utils";

import { patientInitials } from "../shared/patient-avatar";
import type { SortOrderId } from "../shared/patient-panel";
import { patientStatus, patientStatuses } from "./patient-status";
import { isClinicalContextFlag } from "./patients-filters";
import {
	Attending,
	DirectoryActions,
	directoryIdentity,
	directoryName,
	directoryPlace,
	LastEncounter,
	PatientStatus,
} from "./patients-parts";
import type { DirectoryPatient } from "./patients-panel";

// Patients' Table view, the default (PRD Patients CEN-012): one row per patient, identity first, then status, location,
// the attending, last encounter and clinical context. No score column: NEWS2 isn't how a directory is read (it's
// Monitoring's); no alert column either. No Last viewed column (Nov 17, 2026, user's call): it drives Recently viewed.

// The row's name, its keyboard target: a link with an address, else a button.
const nameClassName =
	"block max-w-full truncate rounded-sm font-semibold text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

// The columns and their share of the table's width (the "…" column aside, fixed), so spare width spreads over every
// column and the table reads balanced (DESIGN.md "Patients table columns"). Patient was 24%: too much space after names.
// A sortable column names its sort and the direction that sort runs in (a name A–Z is ascending; the most recent
// encounter first is descending), for `aria-sort` and the arrow.
type TableColumn = { label: string; className: string; sort?: SortOrderId; direction?: "ascending" | "descending" };

const columns: TableColumn[] = [
	{ label: "Patient", className: "w-[19%]", sort: "name", direction: "ascending" },
	{ label: "Status", className: "w-[17%]", sort: "status", direction: "ascending" },
	{ label: "Location", className: "w-[22%]", sort: "hospital", direction: "ascending" },
	{ label: "Attending", className: "w-[13%]", sort: "attending", direction: "ascending" },
	{ label: "Last encounter", className: "w-[14%]", sort: "encounter", direction: "descending" },
	{ label: "Clinical context", className: "w-[15%]", sort: "clinical", direction: "descending" },
];

/**
 * A column header that sorts, as shadcn's data table: a ghost button with the column's name and the sort's state (up
 * and down chevrons while another sort is on, an arrow for the direction while it's this one). A click sorts by the
 * column; another click reverses it. The header cell carries `aria-sort`.
 */
function SortableHead({
	column,
	sortBy,
	sortReversed,
	onSort,
}: {
	column: TableColumn & { sort: SortOrderId };
	sortBy?: SortOrderId;
	sortReversed: boolean;
	onSort: (order: SortOrderId) => void;
}) {
	const active = sortBy === column.sort;
	const natural = column.direction ?? "ascending";
	const direction = !active ? undefined : sortReversed ? (natural === "ascending" ? "descending" : "ascending") : natural;
	const Icon = direction === "ascending" ? ArrowUpIcon : direction === "descending" ? ArrowDownIcon : ChevronsUpDownIcon;
	return (
		<TableHead scope='col' aria-sort={direction ?? "none"} className={column.className}>
			<Button
				variant='ghost'
				size='xs'
				onClick={() => onSort(column.sort)}
				// Header text, its padding pulled back so the label lines up with the column's values.
				className='-ml-2 h-7 px-2 text-sm font-semibold text-foreground'
			>
				{column.label}
				<Icon aria-hidden='true' data-icon='inline-end' className={active ? "text-icon" : "text-icon-muted"} />
			</Button>
		</TableHead>
	);
}

// Up to this many flags show in a row; the rest count as "+n" (all of them are in its accessible name).
const maxFlags = 2;

/** One patient's row. The name is the row's keyboard target; a click anywhere on the row (but its menu) opens too. */
function PatientsTableRow({
	patient,
	onOpenPatient,
	patientHref,
	href,
}: {
	patient: DirectoryPatient;
	onOpenPatient: (patientId: string) => void;
	patientHref?: (patientId: string) => string;
	/** The patient's page as an address: the name is a link to it. */
	href?: string;
}) {
	const name = directoryName(patient);
	const identity = directoryIdentity(patient);
	const place = directoryPlace(patient);
	const inHospital = patientStatuses[patientStatus(patient)].inHospital;
	const flags = (patient.tags ?? []).filter((tag) => isClinicalContextFlag(tag.label));
	const open = () => onOpenPatient(patient.id);

	// The last row has no bottom rule: it would double the frame's bottom border.
	return (
		<TableRow
			onClick={(event) => {
				// Cmd/Ctrl+click anywhere on the row opens the patient in a new tab and moves there, as on the name's link.
				if (href && (event.metaKey || event.ctrlKey)) openInNewTab(href);
				else open();
			}}
			className='cursor-pointer last:border-b-0'
		>
			<TableCell className='max-w-80'>
				<div className='flex items-center gap-3'>
					{/* Decorative: the name beside it says who it is. */}
					<Avatar aria-hidden='true' className='shrink-0'>
						{patient.photo ? <AvatarImage src={patient.photo} alt='' /> : null}
						<AvatarFallback tone={patient.tone}>{patient.initials ?? patientInitials(patient)}</AvatarFallback>
					</Avatar>
					<div className='flex min-w-0 flex-col'>
						{href ? (
							// A link the app follows in place; Cmd/Ctrl+click opens the patient in a new tab.
							<a
								href={href}
								title={name}
								onClick={(event) => {
									event.stopPropagation();
									handleLinkClick(event, href, open);
								}}
								className={nameClassName}
							>
								{name}
							</a>
						) : (
							<button
								type='button'
								title={name}
								onClick={(event) => {
									// The row's own click opens; this one is the keyboard's way in.
									event.stopPropagation();
									open();
								}}
								className={cn("text-left", nameClassName)}
							>
								{name}
							</button>
						)}
						{identity ? <span className='truncate text-xs font-normal text-muted-foreground'>{identity}</span> : null}
					</div>
				</div>
			</TableCell>
			<TableCell>
				<PatientStatus patient={patient} />
			</TableCell>
			<TableCell className='max-w-80'>
				{/* One line, as on the patient cards and the Patient Header: "Sidney Regional · SICU · Bed 2". Only the hospital
				    truncates (full name in `title`); unit, room and bed always stay visible. Always `foreground` (Nov 17, 2026, user's
				    call): out of hospital it's the last place they were, which the Status column says; screen readers hear "Last
				    location". */}
				<div className='flex min-w-0'>
					{!inHospital ? <span className='sr-only'>Last location: </span> : null}
					{patient.hospital ? (
						<span title={patient.hospital} className='min-w-0 truncate'>
							{patient.hospital}
						</span>
					) : null}
					{place ? <span className='shrink-0 whitespace-pre'>{patient.hospital ? ` · ${place}` : place}</span> : null}
					{!patient.hospital && !place ? "—" : null}
				</div>
			</TableCell>
			<TableCell className='max-w-56'>
				<Attending patient={patient} />
			</TableCell>
			<TableCell>
				<LastEncounter patient={patient} />
			</TableCell>
			<TableCell>
				{flags.length ? (
					<div className='flex items-center gap-1' aria-label={flags.map((tag) => tag.label).join(", ")} role='group'>
						{/* The same flags as the patient cards' (PatientCardTags): a flag with details opens them in its popover, one
						    open at a time, the mouse swapping between them once one is open. Its clicks stay off the row. */}
						<TagsPopoverGroup>
							{flags.slice(0, maxFlags).map((tag) =>
								tag.details ? (
									<TagsPopover key={tag.label} label={tag.label} variant={tag.variant} details={tag.details} size='xs' />
								) : (
									<Badge key={tag.label} variant={tag.variant ?? "outline"} size='xs' className='shrink-0'>
										{tag.label}
									</Badge>
								),
							)}
						</TagsPopoverGroup>
						{flags.length > maxFlags ? (
							<Badge variant='ghost' size='xs' aria-hidden='true' title={flags.slice(maxFlags).map((tag) => tag.label).join(", ")}>
								+{flags.length - maxFlags}
							</Badge>
						) : null}
					</div>
				) : (
					<span className='text-muted-foreground'>
						<span aria-hidden='true'>—</span>
						<span className='sr-only'>None</span>
					</span>
				)}
			</TableCell>
			{/* The menu's clicks (its portal's too: React events follow the tree) stay off the row. */}
			<TableCell onClick={(event) => event.stopPropagation()} className='w-10'>
				<DirectoryActions patient={patient} onOpen={open} patientHref={patientHref} />
			</TableCell>
		</TableRow>
	);
}

/** The directory as a table: semantic markup, a row per patient. Scrolls sideways inside its frame when the page is narrow. */
function PatientsTable({
	patients,
	onOpenPatient,
	patientHref,
	rowHref,
	sortBy,
	sortReversed = false,
	onSortColumn,
	className,
}: {
	patients: DirectoryPatient[];
	/** The directory's sort: the column showing it gets its arrow and `aria-sort`. */
	sortBy?: SortOrderId;
	/** The sort runs backwards (its column header clicked again). */
	sortReversed?: boolean;
	/** A sortable column header was clicked: its sort. Without it, the headers are plain text. */
	onSortColumn?: (order: SortOrderId) => void;
	onOpenPatient: (patientId: string) => void;
	patientHref?: (patientId: string) => string;
	/** Each row's patient page as an address: the name becomes a link, and Cmd/Ctrl+click on the row opens a new tab. */
	rowHref?: (patientId: string) => string | undefined;
	className?: string;
}) {
	if (!patients.length) return null;
	return (
		<div className={cn("rounded-card border border-border bg-card shadow-sm", className)}>
			<Table size='md' aria-label='Patients' className='min-w-[64rem]'>
				<TableHeader variant='flat'>
					<TableRow className='hover:bg-transparent'>
						{/* Balance (Dec 3, 2026, user's call): each column has a share of the width, so spare width spreads over
						    every column instead of piling into one; a column whose content needs more (a long status badge) still
						    gets it (DESIGN.md "Patients table columns"). The "…" column is fixed. */}
						{columns.map((column) =>
							column.sort && onSortColumn ? (
								<SortableHead
									key={column.label}
									column={{ ...column, sort: column.sort }}
									sortBy={sortBy}
									sortReversed={sortReversed}
									onSort={onSortColumn}
								/>
							) : (
								<TableHead key={column.label} scope='col' className={column.className}>
									{column.label}
								</TableHead>
							),
						)}
						<TableHead scope='col'>
							<span className='sr-only'>Actions</span>
						</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{patients.map((patient) => (
						<PatientsTableRow
							key={patient.id}
							patient={patient}
							onOpenPatient={onOpenPatient}
							patientHref={patientHref}
							href={rowHref?.(patient.id)}
						/>
					))}
				</TableBody>
			</Table>
		</div>
	);
}

/** Placeholder rows while the directory loads: the table's shape, pulsing (still under reduced motion). */
function PatientsTableSkeleton({ rows = 8 }: { rows?: number }) {
	return (
		<div aria-hidden='true' className='rounded-card border border-border bg-card shadow-sm'>
			<div className='h-10 rounded-t-card border-b border-border bg-background-subtle' />
			{Array.from({ length: rows }, (_, index) => (
				<div key={index} className='flex h-14 items-center gap-6 border-b border-border px-2 last:border-b-0'>
					<div className='flex w-72 items-center gap-3'>
						<div className='size-8 shrink-0 rounded-full bg-muted motion-safe:animate-pulse' />
						<div className='flex flex-1 flex-col gap-1.5'>
							<div className='h-3 w-3/4 rounded bg-muted motion-safe:animate-pulse' />
							<div className='h-2.5 w-1/2 rounded bg-muted motion-safe:animate-pulse' />
						</div>
					</div>
					<div className='h-5 w-20 rounded-full bg-muted motion-safe:animate-pulse' />
					<div className='h-3 w-40 rounded bg-muted motion-safe:animate-pulse' />
					<div className='h-3 w-28 rounded bg-muted motion-safe:animate-pulse' />
				</div>
			))}
		</div>
	);
}

export { PatientsTable, PatientsTableSkeleton };
