import * as React from "react";
import { CalendarCheckIcon, CalendarClockIcon } from "lucide-react";

import { GridSection } from "@/components/data-display/grid-section";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { EmptyState } from "@/components/feedback/empty-state";
import { Typography } from "@/components/typography/typography";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { useTableSort } from "@/lib/hooks/use-table-sort";

import type { NetworkClinician } from "../marketplace/clinician-network/clinician-network-panel";
import { useInitialLocation, useLocationReport } from "../location-state";
import {
	bookedAtThatTime,
	bookShift,
	cancelBooking,
	cancelledBookings,
	declinedShifts,
	isEligibleForShift,
	markAnswerSeen,
	markCancellationSeen,
	requestShift,
	useMarketplaceRequests,
	withdrawShiftRequest,
} from "../marketplace/marketplace-requests";
import {
	bookingAnswerFor,
	CellLines,
	isOpenShift,
	Posted,
	RequestDiscipline,
	requestDiscipline,
	RequestStatus,
	ShiftWhen,
	statusSortKey,
	wasDeclined,
	type CoverageRequest,
	type MarketplaceRequest,
	type RequestAssignee,
	type RequestsHospital,
} from "../marketplace/requests/requests-parts";
import type { WorkspaceNoticeContent } from "../shared/workspace-notice";
import type { ShiftLink } from "./booking-cancelled";
import { ClinicianShiftStatus, ShiftDialog } from "./shift-dialog";

// The independent clinician's shifts (PRD Marketplace MKT-021, MKT-022): Open shifts, what they can take, and My
// bookings, what they took. Both read the requests the hospitals posted (MKT-005), and each row opens the shift.

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
const time = (iso: string) => new Date(iso).getTime();
const soonestFirst = (a: CoverageRequest, b: CoverageRequest) => time(a.start) - time(b.start);

/** What both tables sort a shift by; the unit orders the shifts of one discipline. */
const shiftSortKeys = (hospitalOf: (shift: CoverageRequest) => RequestsHospital | undefined) => ({
	discipline: (shift: CoverageRequest) => [requestDiscipline(shift), shift.unit ?? ""],
	status: statusSortKey,
	hospital: (shift: CoverageRequest) => hospitalOf(shift)?.name,
	when: (shift: CoverageRequest) => time(shift.start),
	posted: (shift: CoverageRequest) => time(shift.postedAt),
});

/** The clinician as a request names who took it. */
const assigneeOf = ({ name, role, initials, photo, tone }: NetworkClinician): RequestAssignee => ({ name, role, initials, photo, tone });

/** The clinician's shifts, from every hospital's requests: those they can take, and those they booked or worked. */
function useClinicianShifts(clinician: NetworkClinician, hospitals: RequestsHospital[], given: MarketplaceRequest[]) {
	const requests = useMarketplaceRequests(given);
	// Re-renders on each minute, so a shift that starts leaves Open shifts on a page left open.
	const minute = useCurrentMinute();
	return React.useMemo(() => {
		const hospitalOf = (shift: CoverageRequest) => hospitals.find((hospital) => hospital.id === shift.hospitalId);
		const own = requests
			.filter((request): request is CoverageRequest => request.kind === "coverage" && request.assignee?.name === clinician.name)
			.sort(soonestFirst);
		const now = minute ?? Date.now();
		const cancelled = cancelledBookings(requests, clinician.name);
		return {
			hospitalOf,
			requests,
			// Anything they can't take never appears (MKT-002).
			open: requests
				.filter(isOpenShift)
				// One the hospital declined them for isn't theirs to request again (MKT-035).
				.filter((shift) => isEligibleForShift(clinician, shift, hospitalOf(shift)) && !wasDeclined(shift, clinician.name))
				.sort(soonestFirst),
			upcoming: own.filter((shift) => shift.status === "booked" && time(shift.end) > now),
			// Requested and not answered yet, at a hospital that approves each booking; and those it didn't approve them for,
			// kept until they would have started (MKT-035).
			waiting: requests
				.filter(
					(request): request is CoverageRequest =>
						request.kind === "coverage" && request.status === "awaiting" && request.bookingRequest?.clinician.name === clinician.name,
				)
				.sort(soonestFirst),
			declined: declinedShifts(requests, clinician.name, now),
			// A shift the hospital cancelled stays apart until it would have started, then joins the past ones.
			cancelled: cancelled.filter((shift) => time(shift.start) > now),
			past: [
				...own.filter((shift) => shift.status === "completed" || (shift.status === "booked" && time(shift.end) <= now)),
				...cancelled.filter((shift) => time(shift.start) <= now),
			].sort((a, b) => soonestFirst(b, a)),
		};
	}, [requests, clinician, hospitals, minute]);
}

/**
 * A shift's dialog, opened from a row, the calendar or a link: which one, kept while it animates out. The address keeps
 * it (`shift`), so a message can link to a shift; `known` says which ones this page may open.
 */
function useShiftDialog(known: CoverageRequest[]) {
	const linked = useInitialLocation("shift");
	const [found] = React.useState(() => (linked && known.some((shift) => shift.id === linked) ? linked : null));
	const [openId, setOpenId] = React.useState<string | null>(found);
	const [shownId, setShownId] = React.useState<string | null>(found);
	useLocationReport("shift", openId ?? undefined);
	return {
		/** A link to a shift this page doesn't have: booked by someone else, cancelled or started since. */
		linkGone: Boolean(linked) && !found,
		shownId,
		open: openId !== null,
		openShift: (id: string) => {
			setShownId(id);
			setOpenId(id);
		},
		close: () => setOpenId(null),
	};
}

/** The shift's name on a row: a click anywhere on the row opens it, and this is the keyboard's way in. */
function ShiftName({ shift, onOpen }: { shift: CoverageRequest; onOpen: () => void }) {
	return (
		<button
			type='button'
			aria-haspopup='dialog'
			onClick={(event) => {
				event.stopPropagation();
				onOpen();
			}}
			className='rounded-sm text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
		>
			<RequestDiscipline request={shift} />
		</button>
	);
}

// Requests' rows (DESIGN.md "Intercept Live › Marketplace Requests"), so a shift looks the same on every side.
const tableClassName = "min-w-[52rem] [--table-cell-h:4.5rem] [--table-cell-py:0.75rem]";
// Status is second, as on every Marketplace table (MKT-008).
const columns = [
	{ id: "discipline", heading: "Discipline" },
	{ id: "status", heading: "Status" },
	{ id: "hospital", heading: "Hospital" },
	{ id: "when", heading: "When" },
	{ id: "posted", heading: "Posted" },
] as const;
type ShiftColumn = (typeof columns)[number]["id"];
const columnClassNames = ["w-[27%]", "w-[17%]", "w-[20%]", "w-[22%]", "w-[14%]"];

type ShiftPageProps = {
	clinician: NetworkClinician;
	hospitals: RequestsHospital[];
	/** Every hospital's requests: the page keeps the clinician's. */
	requests: MarketplaceRequest[];
	/** Says what was just done, under the app's header. */
	onNotice: (notice: WorkspaceNoticeContent) => void;
	/** The way to Open shifts, or to one shift there. */
	openShiftLink: (shiftId?: string) => ShiftLink;
};

/**
 * Open shifts (MKT-021): what the clinician can take, soonest first, with those offered to them marked. One at the time
 * of a shift they booked or requested says so and can't be booked. Book this shift, in the shift's details, books it at
 * once; at a hospital that approves each booking it's Request this shift, and it waits for the answer (MKT-035).
 */
function OpenShiftsPage({ clinician, hospitals, requests: given, onNotice, onOpenBookings }: Omit<ShiftPageProps, "openShiftLink"> & { onOpenBookings: () => void }) {
	const { open: shifts, hospitalOf, requests } = useClinicianShifts(clinician, hospitals, given);
	const dialog = useShiftDialog(shifts);
	const { linkGone } = dialog;
	React.useEffect(() => {
		if (linkGone) onNotice({ tone: "warning", text: "That shift is no longer open. These are the ones you can take now." });
		// Once, as the page opens on the link.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);
	const conflictOf = (shift: CoverageRequest) => {
		const booked = bookedAtThatTime(clinician.name, shift, requests);
		if (!booked) return undefined;
		return booked.status === "booked"
			? { short: "You’re booked then", text: `At the same time as your shift at ${hospitalOf(booked)?.name}.` }
			: { short: "You requested a shift then", text: `At the same time as the shift you requested at ${hospitalOf(booked)?.name}.` };
	};
	const offerOf = (shift: CoverageRequest) => shift.offers?.filter((offer) => offer.clinicianId === clinician.id).at(-1);
	const offered = shifts.filter(offerOf).length;
	const { sortHead, sortRows } = useTableSort<ShiftColumn>({ first: { posted: "descending" } });
	const rows = sortRows(shifts, {
		...shiftSortKeys(hospitalOf),
		// Every one is Open, so by what's under it: offered to them first, and what they can't book last.
		status: (shift) => (conflictOf(shift) ? 2 : offerOf(shift) ? 0 : 1),
	});
	// From every request, so a shift just booked stays in the dialog while it closes.
	const shown = requests.find((request): request is CoverageRequest => request.kind === "coverage" && request.id === dialog.shownId);

	if (!shifts.length && !dialog.open)
		return <NoShifts page='Open shifts' icon={<CalendarClockIcon />} title='No open shifts' description="Shifts you're eligible for will appear here." />;
	return (
		<main className='flex flex-1 flex-col gap-6 p-6'>
			<div className='flex flex-col gap-1'>
				<Typography as='h1' size='2xl' weight='regular' aria-live='polite'>
					<span className='font-bold'>{plural(shifts.length, "open shift")}</span>
					{offered ? ` · ${offered} offered to you` : null}
				</Typography>
				<p className='text-sm text-muted-foreground'>
					Only shifts you can take: licensed in the state, privileged at the hospital and credentials current.
				</p>
			</div>
			<Table size='md' aria-label='Open shifts' className={tableClassName}>
				<TableHeader variant='flat'>
					<TableRow className='hover:bg-transparent'>
						{columns.map(({ id, heading }, index) => (
							<TableSortHead key={id} scope='col' className={columnClassNames[index]} {...sortHead(id)}>
								{heading}
							</TableSortHead>
						))}
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.map((shift) => {
						const hospital = hospitalOf(shift);
						const conflict = conflictOf(shift);
						return (
							<TableRow key={shift.id} onClick={() => dialog.openShift(shift.id)} className='cursor-pointer'>
								<TableCell>
									<ShiftName shift={shift} onOpen={() => dialog.openShift(shift.id)} />
								</TableCell>
								<TableCell>
									<div className='flex flex-col items-start gap-1'>
										<RequestStatus request={shift} />
										{conflict ? (
											<span className='text-xs text-muted-foreground'>{conflict.short}</span>
										) : offerOf(shift) ? (
											<span className='text-xs font-medium text-foreground'>Offered to you</span>
										) : hospital?.approvesBookings ? (
											<span className='text-xs text-muted-foreground'>Needs approval</span>
										) : null}
									</div>
								</TableCell>
								<TableCell>
									<CellLines detail={hospital?.state}>{hospital?.name}</CellLines>
								</TableCell>
								<TableCell>
									<ShiftWhen request={shift} />
								</TableCell>
								<TableCell className='whitespace-nowrap'>
									<Posted at={shift.postedAt} />
								</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
			<ShiftDialog
				shift={shown}
				hospital={shown && hospitalOf(shown)}
				open={dialog.open}
				onOpenChange={(open) => (open ? undefined : dialog.close())}
				conflict={shown?.status === "open" ? conflictOf(shown)?.text : undefined}
				offeredAt={shown?.status === "open" ? offerOf(shown)?.at : undefined}
				onBook={(shift) => {
					const hospital = hospitalOf(shift);
					(hospital?.approvesBookings ? requestShift : bookShift)(shift.id, assigneeOf(clinician));
					dialog.close();
					onNotice({
						text: hospital?.approvesBookings
							? `Shift requested. ${hospital.name} will approve or decline it.`
							: `Shift booked at ${hospital?.name}.`,
						action: { label: "View in My bookings", onSelect: onOpenBookings },
					});
				}}
			/>
		</main>
	);
}

/**
 * My bookings (MKT-022): the shifts a hospital didn't approve the clinician for (MKT-035) or cancelled on them (MKT-034)
 * first, then those waiting for its approval, then those they booked, upcoming soonest first, then past ones, the latest
 * first.
 */
function MyBookingsPage(props: ShiftPageProps) {
	const { clinician, hospitals, requests: given } = props;
	const { upcoming, waiting, declined, cancelled, past, hospitalOf } = useClinicianShifts(clinician, hospitals, given);
	const own = [...declined, ...cancelled, ...waiting, ...upcoming, ...past];
	const dialog = useShiftDialog(own);
	// A column sorts the shifts inside each group.
	const { sortHead, sortRows } = useTableSort<ShiftColumn>();
	const sorted = (shifts: CoverageRequest[]) => sortRows(shifts, shiftSortKeys(hospitalOf));

	if (!own.length && !dialog.open)
		return <NoShifts page='My bookings' icon={<CalendarCheckIcon />} title='No bookings' description="Shifts you've booked will appear here." />;
	return (
		<main className='flex flex-1 flex-col gap-6 p-6'>
			<Typography as='h1' size='2xl' weight='regular' aria-live='polite'>
				<span className='font-bold'>{plural(upcoming.length, "upcoming booking")}</span>
				{waiting.length ? ` · ${waiting.length} waiting for approval` : null}
				{declined.length ? ` · ${declined.length} not approved` : null}
				{cancelled.length ? ` · ${cancelled.length} cancelled` : null} · {past.length} past
			</Typography>
			<Table size='md' aria-label='My bookings' className={tableClassName}>
				<TableHeader variant='flat'>
					<TableRow className='hover:bg-transparent'>
						{columns.slice(0, 4).map(({ id, heading }, index) => (
							<TableSortHead key={id} scope='col' className={["w-[29%]", "w-[21%]", "w-[25%]", "w-[25%]"][index]} {...sortHead(id)}>
								{heading}
							</TableSortHead>
						))}
					</TableRow>
				</TableHeader>
				{[
					{ label: "Not approved", shifts: sorted(declined) },
					{ label: "Cancelled by the hospital", shifts: sorted(cancelled) },
					{ label: "Waiting for approval", shifts: sorted(waiting) },
					{ label: "Upcoming", shifts: sorted(upcoming) },
					{ label: "Past", shifts: sorted(past) },
				]
					.filter((group) => group.shifts.length)
					.map((group) => (
						<TableBody key={group.label}>
							<TableRow className='hover:bg-transparent'>
								<GridSection asChild>
									<th scope='rowgroup' colSpan={4}>
										{group.label}
									</th>
								</GridSection>
							</TableRow>
							{group.shifts.map((shift) => {
								const hospital = hospitalOf(shift);
								return (
									<TableRow key={shift.id} onClick={() => dialog.openShift(shift.id)} className='cursor-pointer'>
										<TableCell>
											<ShiftName shift={shift} onOpen={() => dialog.openShift(shift.id)} />
										</TableCell>
										<TableCell>
											<ClinicianShiftStatus shift={shift} declined={wasDeclined(shift, clinician.name)} />
										</TableCell>
										<TableCell>
											<CellLines detail={hospital?.state}>{hospital?.name}</CellLines>
										</TableCell>
										<TableCell>
											<ShiftWhen request={shift} />
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					))}
			</Table>
			<BookingDialog {...props} shift={own.find((shift) => shift.id === dialog.shownId)} dialog={dialog} />
		</main>
	);
}

// How many other shifts the message about a cancelled one offers; See all open shifts has the rest.
const maxOthers = 3;

/**
 * A shift of theirs: requested, booked, past, or cancelled or not approved by the hospital, with what else they can take.
 * From My bookings and from the calendar. Opening one the hospital answered or cancelled marks its message read.
 */
function BookingDialog({
	clinician,
	hospitals,
	requests: given,
	shift,
	dialog,
	onNotice,
	openShiftLink,
}: ShiftPageProps & { shift?: CoverageRequest; dialog: ReturnType<typeof useShiftDialog> }) {
	const { open: openShifts, hospitalOf, requests } = useClinicianShifts(clinician, hospitals, given);
	const hospital = shift && hospitalOf(shift);
	const unread = dialog.open && shift?.cancellation && !shift.cancellation.seenAt ? shift : undefined;
	React.useEffect(() => {
		if (unread) markCancellationSeen(unread);
	}, [unread]);
	const answer = shift && bookingAnswerFor(shift, clinician.name);
	const unreadAnswer = dialog.open && answer && !answer.seenAt ? shift : undefined;
	React.useEffect(() => {
		if (unreadAnswer) markAnswerSeen(unreadAnswer, clinician.name);
	}, [unreadAnswer, clinician.name]);
	const declined = answer?.outcome === "declined" ? answer : undefined;
	const others = shift && (shift.cancellation || declined)
		? openShifts
				.filter((other) => !bookedAtThatTime(clinician.name, other, requests))
				.sort((a, b) => Math.abs(time(a.start) - time(shift.start)) - Math.abs(time(b.start) - time(shift.start)))
				.slice(0, maxOthers)
				.map((other) => ({ shift: other, hospital: hospitalOf(other), link: openShiftLink(other.id) }))
		: undefined;
	return (
		<ShiftDialog
			shift={shift}
			hospital={hospital}
			open={dialog.open}
			onOpenChange={(open) => (open ? undefined : dialog.close())}
			declined={declined}
			others={others}
			allShifts={openShiftLink()}
			onWithdraw={(requested) => {
				withdrawShiftRequest(requested.id, assigneeOf(clinician));
				dialog.close();
				onNotice({ text: `Request withdrawn. The shift at ${hospital?.name} is open again.` });
			}}
			onCancelBooking={(booked, reason) => {
				cancelBooking(booked.id, assigneeOf(clinician), reason);
				dialog.close();
				onNotice({ text: `Booking cancelled. The shift at ${hospital?.name} is open again.` });
			}}
		/>
	);
}

/** A page with nothing on it: its name, so the user knows where they are, and the empty state. */
function NoShifts({ page, ...state }: { page: string; icon: React.ReactNode; title: string; description: string }) {
	return (
		<main className='flex flex-1 flex-col p-6'>
			<Typography as='h1' size='2xl' weight='bold'>
				{page}
			</Typography>
			<div className='flex flex-1 items-center justify-center'>
				<EmptyState {...state} />
			</div>
		</main>
	);
}

export { BookingDialog, MyBookingsPage, OpenShiftsPage, useClinicianShifts, useShiftDialog, type ShiftPageProps };
