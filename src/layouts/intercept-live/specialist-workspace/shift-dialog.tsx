import * as React from "react";
import { XIcon } from "lucide-react";
import { AnimatePresence } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Detail } from "@/components/data-display/detail";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/overlays/dialog";

import { canCancelBooking, cancelCutoffHours } from "../marketplace/marketplace-requests";
import { ReasonForm } from "../marketplace/reason-form";
import { Posted, requestDiscipline, RequestStatus, ShiftWhen, type CoverageRequest, type RequestsHospital } from "../marketplace/requests/requests-parts";
import { shiftLength } from "../marketplace/shift-time";
import { BookingCancelled, ShiftContact, type OtherShift, type ShiftLink } from "./booking-cancelled";

// Why a clinician can't work a shift they booked (⚠️ PRD Marketplace MKT-022, an assumption).
const cancelBookingReasons = ["Sick or a family emergency", "Schedule conflict", "Booked by mistake"];

type ShiftDialogProps = {
	/** The shift shown; as it was when the modal closes, while it animates out. */
	shift?: CoverageRequest;
	hospital?: RequestsHospital;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Why the clinician can't take it, though eligible: "At the same time as your shift at Alliance Community." */
	conflict?: string;
	/** When it was offered to them (ISO 8601). */
	offeredAt?: string;
	/** Books an open shift. */
	onBook?: (shift: CoverageRequest) => void;
	/** For one the hospital cancelled after they booked it: what else they can take, and Open shifts. */
	others?: OtherShift[];
	allShifts?: ShiftLink;
	/** Cancels a booked one, with why. */
	onCancelBooking?: (shift: CoverageRequest, reason: string) => void;
};

/**
 * One shift as the clinician sees it (PRD Marketplace MKT-021, MKT-022): when, where and the hospital's note, then what
 * they can do. An open shift: Book this shift. One they booked: Cancel booking, with a reason, up to the cutoff, and who
 * to contact after it. One the hospital cancelled: why, other shifts and who to ask (MKT-034). The hospital's history and who else is eligible aren't theirs to see.
 */
function ShiftDialog({ open, onOpenChange, onBook, onCancelBooking, ...current }: ShiftDialogProps) {
	// Booking or cancelling changes the shift as the modal closes: it leaves showing what the clinician acted on.
	const shownRef = React.useRef(current);
	if (open) shownRef.current = current;
	const { shift, hospital, conflict, offeredAt, others = [], allShifts } = shownRef.current;
	const [cancelling, setCancelling] = React.useState(false);
	React.useEffect(() => {
		if (open) setCancelling(false);
	}, [open, shift?.id]);
	const now = Date.now();
	const ahead = shift ? new Date(shift.start).getTime() > now : false;
	const canBook = shift?.status === "open" && ahead && !conflict && onBook;
	const booked = shift?.status === "booked" && ahead;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				className='w-[560px]'
				closeLabel='Close shift details'
				// The modal itself takes focus, not its first tab stop: that's the status badge, whose tooltip would open.
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					(event.target as HTMLElement | null)?.focus({ preventScroll: true });
				}}
			>
				{shift ? (
					<>
						<DialogHeader className='pr-16'>
							<div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
								<DialogTitle className='pr-0'>
									{requestDiscipline(shift)} · {shift.unit}
								</DialogTitle>
								<RequestStatus request={shift} />
							</div>
							<DialogDescription>{[hospital?.name, hospital?.state].filter(Boolean).join(", ")}</DialogDescription>
						</DialogHeader>
						<div className='flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 pb-6'>
							<dl className='grid grid-cols-2 gap-x-6 gap-y-4'>
								<Detail label='When'>
									<ShiftWhen request={shift} />
								</Detail>
								<Detail label='Length'>{shiftLength(shift.start, shift.end)}</Detail>
								{shift.status === "open" ? (
									<Detail label='Posted'>
										<Posted at={shift.postedAt} />
									</Detail>
								) : null}
								{offeredAt ? (
									<Detail label='Offered to you'>
										<Posted at={offeredAt} />
									</Detail>
								) : null}
								{shift.note ? (
									<div className='col-span-2'>
										<Detail label='Note from the hospital'>{shift.note}</Detail>
									</div>
								) : null}
							</dl>
							{shift.cancellation && allShifts ? (
								<BookingCancelled shift={shift} hospital={hospital} others={others} allShifts={allShifts} />
							) : null}
							{conflict ? <p className='text-sm text-foreground'>{conflict} You can’t book both.</p> : null}
							{booked ? (
								canCancelBooking(shift, now) ? (
									<div className='flex flex-col gap-3'>
										<p className='text-sm text-muted-foreground'>
											You can cancel until {cancelCutoffHours} hours before it starts. The shift opens again to other clinicians, and the
											hospital sees your reason.
										</p>
										<div>
											<Button
												variant='outline'
												size='sm'
												aria-expanded={cancelling}
												onClick={() => setCancelling((current) => !current)}
												className='aria-expanded:bg-accent'
											>
												<XIcon />
												Cancel booking
											</Button>
										</div>
										<AnimatePresence initial={false}>
											{cancelling ? (
												<ReasonForm
													key='cancel'
													question='Why are you cancelling?'
													reasons={cancelBookingReasons}
													submitLabel='Cancel booking'
													cancelLabel='Keep booking'
													onCancel={() => setCancelling(false)}
													onSubmit={(reason) => onCancelBooking?.(shift, reason)}
												/>
											) : null}
										</AnimatePresence>
									</div>
								) : (
									<div className='flex flex-col gap-3'>
										<p className='text-sm text-muted-foreground'>
											This shift starts in less than {cancelCutoffHours} hours, so you can’t cancel it here. If you can’t work it, contact{" "}
											{hospital?.name ?? "the hospital"} now.
										</p>
										{hospital?.contact ? <ShiftContact hospitalName={hospital.name} contact={hospital.contact} /> : null}
									</div>
								)
							) : null}
						</div>
						{canBook ? (
							<DialogFooter>
								<Button onClick={() => onBook(shift)}>Book this shift</Button>
							</DialogFooter>
						) : null}
					</>
				) : null}
			</DialogContent>
		</Dialog>
	);
}

export { ShiftDialog, type ShiftDialogProps };
