import * as React from "react";
import { AnimatePresence, motion } from "motion/react";

import { PatientCardAlert, patientCardIdentity } from "@/components/cards/patient-census-card";
import {
	DeviceAlarmValue,
	MonitorAlarmIcon,
	monitorAlarm,
	resolveMonitorLimits,
	type MonitorAlarmLimits,
	type MonitorAlarmParameter,
	type MonitorAlarmPriorities,
	type MonitorVitals,
} from "@/components/data-display/patient-monitor";
import { Avatar, AvatarFallback, AvatarImage, type AvatarFallbackProps } from "@/components/data-display/avatar";
import { HospitalSectionHeader } from "@/components/data-display/hospital-section-header";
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
import { exitTransition, resolvedFadeTransition, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { patientInitials } from "../shared/patient-avatar";
import {
	activeAlertCount,
	columnSortDirection,
	type PanelHospital,
	type PanelPatient,
	type SortOrderId,
} from "../shared/patient-panel";

// The panel's List density (PRD Monitoring MON-012): one row per patient, the primary numerics as columns, for large
// panels. The numbers keep their parameter colors (MON-072), in the `-ink` shades that read on the page's surface. Built
// on UCL Table as the Patients table is (Dec 3, 2026, user's call): no frame, the flat header, every row's rule.

// The row's name, its keyboard target, as the Patients table's.
const nameClassName =
	"block max-w-full truncate rounded-sm text-left font-semibold text-foreground outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

type MonitoringListPatient = PanelPatient & {
	mrn?: string;
	sex?: string;
	age?: number | string;
	/** The avatar's photo; without it, the initials in `tone` (the panel's `avatarTones`, as on the card). */
	photo?: string;
	tone?: AvatarFallbackProps["tone"];
	vitals?: MonitorVitals;
	limits?: Partial<MonitorAlarmLimits>;
	alarmPriorities?: MonitorAlarmPriorities;
	acknowledgedAlarms?: MonitorAlarmParameter[];
};

type Column = {
	key: "hr" | "spo2" | "bp" | "map" | "rr";
	label: string;
	unit: string;
	color: string;
	/** The readings the column alarms on, as on the card. */
	alarms?: readonly MonitorAlarmParameter[];
	/** The column header's sort: the highest reading first, then the other way. */
	sort: SortOrderId;
};

const columns: Column[] = [
	{ key: "hr", label: "HR", unit: "bpm", color: "text-monitor-ecg-ink", alarms: ["hr"], sort: "hr" },
	{ key: "spo2", label: "SpO₂", unit: "%", color: "text-monitor-spo2-ink", alarms: ["spo2"], sort: "spo2" },
	{ key: "bp", label: "ABP", unit: "mmHg", color: "text-monitor-abp-ink", alarms: ["systolic"], sort: "abp" },
	{ key: "map", label: "MAP", unit: "mmHg", color: "text-monitor-abp-ink", alarms: ["map"], sort: "map" },
	{ key: "rr", label: "RR", unit: "rpm", color: "text-monitor-resp-ink", alarms: ["rr"], sort: "rr" },
];

// The text columns' sorts and the direction each runs in first: names and places A–Z, the worst alert first.
const textColumns: { label: string; sort: SortOrderId; direction: TableSortDirection }[] = [
	{ label: "Patient", sort: "name", direction: "ascending" },
	{ label: "Location", sort: "hospital", direction: "ascending" },
	{ label: "Alert", sort: "severity", direction: "descending" },
];

/** A column's value, its "--" when missing (never zero), and which side of its alarm limits it's on. */
function reading(patient: MonitoringListPatient, column: Column) {
	const vitals = patient.vitals ?? {};
	const raw = column.key === "bp" ? vitals.systolic : vitals[column.key];
	const text =
		column.key === "bp"
			? vitals.systolic !== undefined && vitals.diastolic !== undefined
				? `${vitals.systolic}/${vitals.diastolic}`
				: undefined
			: raw;
	if (!column.alarms || raw === undefined) return { text, alarm: undefined, priority: undefined };
	// The card's limits (a side that's off never alarms) and the device's alarm, until it's acknowledged at the bedside.
	const { side: alarm, priority } = monitorAlarm(vitals, resolveMonitorLimits(patient.limits), column.alarms, {
		priorities: patient.alarmPriorities,
		acknowledged: patient.acknowledgedAlarms,
	});
	return { text, alarm, priority };
}

/** One patient's row. The name opens the patient; the whole row does too, for the mouse. */
function ListRow({ patient, onOpenPatient }: { patient: MonitoringListPatient; onOpenPatient?: (id: string) => void }) {
	const name = `${patient.lastName}, ${patient.firstName}`;
	// As on the patient's card: "MRN: 01033876 - F, 59".
	const identity = patientCardIdentity(patient);
	const { resolve } = useMotionPreference();

	return (
		<TableRow
			onClick={onOpenPatient ? () => onOpenPatient(patient.id) : undefined}
			className={cn(onOpenPatient && "cursor-pointer")}
		>
			<TableCell>
				{/* The patient's avatar, as on their card: the photo, or the initials in their color. Decorative. */}
				<div className='flex items-center gap-3'>
					<Avatar aria-hidden='true'>
						{patient.photo ? <AvatarImage src={patient.photo} alt='' /> : null}
						<AvatarFallback tone={patient.tone}>{patientInitials(patient)}</AvatarFallback>
					</Avatar>
					<div className='flex min-w-0 flex-col'>
						{onOpenPatient ? (
							<button
								type='button'
								onClick={(event) => {
									event.stopPropagation();
									onOpenPatient(patient.id);
								}}
								className={nameClassName}
							>
								{name}
							</button>
						) : (
							<span className={nameClassName}>{name}</span>
						)}
						{identity ? <span className='truncate text-xs font-normal text-muted-foreground'>{identity}</span> : null}
					</div>
				</div>
			</TableCell>
			<TableCell>
				<div className='flex flex-col'>
					<span>{[patient.unit, patient.bed].filter(Boolean).join(" · ")}</span>
					<span className='text-xs text-muted-foreground'>{patient.hospital}</span>
				</div>
			</TableCell>
			<TableCell>
				{/* As on the cards, a "Resolved" pill moves with its row, then fades out slowly; the dash follows it. */}
				<AnimatePresence initial={false} mode='wait'>
					{patient.alert ? (
						<motion.div
							key='alert'
							exit={{
								opacity: 0,
								transition: resolve(patient.alert.variant === "resolved" ? resolvedFadeTransition : exitTransition),
							}}
							className='flex'
						>
							<PatientCardAlert variant={patient.alert.variant} count={patient.alert.count} className='py-1 text-xs'>
								{patient.alert.label}
							</PatientCardAlert>
						</motion.div>
					) : (
						<span key='none' className='text-muted-foreground'>
							<span aria-hidden='true'>—</span>
							<span className='sr-only'>No alert</span>
						</span>
					)}
				</AnimatePresence>
			</TableCell>
			{columns.map((column) => {
				const { text, alarm, priority } = reading(patient, column);
				return (
					<TableCell
						key={column.key}
						data-alarm={alarm}
						className={cn(
							"text-right text-base font-semibold tabular-nums",
							text === undefined ? "text-muted-foreground" : column.color,
						)}
					>
						{/* The same triangle as on the card's monitor, in the page's ink (PRD MON-014, MON-073). */}
						{alarm ? <MonitorAlarmIcon side={alarm} className='mr-1.5 align-[1px] text-foreground' /> : null}
						<DeviceAlarmValue priority={priority}>{text ?? "--"}</DeviceAlarmValue>
						{alarm ? (
							<span className='sr-only'>
								, {alarm} alarm limits{priority ? `, ${priority} priority alarm` : ""}
							</span>
						) : null}
					</TableCell>
				);
			})}
		</TableRow>
	);
}

/**
 * The panel as a table. Group by hospital groups it, with a HospitalSectionHeader row per hospital (the patients
 * must already be sorted by hospital). No frame around it, as the Patients table; scrolls sideways when the page is narrow.
 */
function MonitoringList({
	patients,
	hospitals,
	grouped,
	onOpenPatient,
	sortBy,
	sortReversed = false,
	onSortColumn,
	className,
	...props
}: Omit<React.ComponentProps<"div">, "children"> & {
	patients: MonitoringListPatient[];
	hospitals: PanelHospital[];
	grouped: boolean;
	onOpenPatient?: (patientId: string) => void;
	/** The panel's sort: the column showing it gets its arrow and `aria-sort`. */
	sortBy?: SortOrderId;
	/** The sort runs backwards (its column header clicked again). */
	sortReversed?: boolean;
	/** A column header was clicked: its sort (the page sorts, or reverses it). Without it, the headers are plain text. */
	onSortColumn?: (order: SortOrderId) => void;
}) {
	if (!patients.length) return null;
	const sections = grouped
		? hospitals
				.map((hospital) => ({ hospital, patients: patients.filter((patient) => patient.hospitalId === hospital.id) }))
				.filter((section) => section.patients.length)
		: [{ hospital: undefined, patients }];

	return (
		<div className={className} {...props}>
			<Table size='md' className='min-w-[56rem]'>
				<TableHeader variant='flat'>
					<TableRow className='hover:bg-transparent'>
						{/* Every column sorts from its header (DESIGN.md "Tables sort by their column headers"). */}
						{textColumns.map((column) =>
							onSortColumn ? (
								<TableSortHead
									key={column.label}
									scope='col'
									sorted={columnSortDirection(column, sortBy, sortReversed)}
									onSort={() => onSortColumn(column.sort)}
								>
									{column.label}
								</TableSortHead>
							) : (
								<TableHead key={column.label} scope='col'>
									{column.label}
								</TableHead>
							),
						)}
						{columns.map((column) => {
							// The parameter's name in its color, the unit muted after it.
							const label = (
								<>
									<span className={column.color}>{column.label}</span>{" "}
									<span className='font-normal text-muted-foreground'>{column.unit}</span>
								</>
							);
							return onSortColumn ? (
								<TableSortHead
									key={column.key}
									scope='col'
									align='right'
									sorted={columnSortDirection({ sort: column.sort, direction: "descending" }, sortBy, sortReversed)}
									onSort={() => onSortColumn(column.sort)}
								>
									{label}
								</TableSortHead>
							) : (
								<TableHead key={column.key} scope='col' className='text-right'>
									{label}
								</TableHead>
							);
						})}
					</TableRow>
				</TableHeader>
				{sections.map(({ hospital, patients: rows }) => (
					<TableBody key={hospital?.id ?? "all"}>
						{hospital ? (
							<TableRow className='hover:bg-transparent'>
								<TableCell colSpan={3 + columns.length} className='h-auto pt-4 pb-3 font-normal'>
									<HospitalSectionHeader
										name={hospital.name}
										patientCount={rows.length}
										alertCount={activeAlertCount(rows)}
									/>
								</TableCell>
							</TableRow>
						) : null}
						{rows.map((patient) => (
							<ListRow key={patient.id} patient={patient} onOpenPatient={onOpenPatient} />
						))}
					</TableBody>
				))}
			</Table>
		</div>
	);
}

export { MonitoringList, type MonitoringListPatient };
