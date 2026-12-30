import { ArrowRightIcon, MailIcon, PhoneIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { Detail } from "@/components/data-display/detail";
import { NoData } from "@/components/feedback/no-data";
import { Typography } from "@/components/typography/typography";
import { handleLinkClick } from "@/lib/new-tab-click";

import {
	Posted,
	RequestDiscipline,
	ShiftWhen,
	type BookingAnswer,
	type CoverageRequest,
	type HospitalContact,
	type RequestsHospital,
} from "../marketplace/requests/requests-parts";

// What a clinician is told when a hospital cancels a shift they booked or requested (PRD Marketplace MKT-034), or doesn't
// approve them for one (MKT-035): why, what else they can take, and who to ask.

/** Goes to a page or one of its shifts, in place on a plain click, in a new tab with Cmd or Ctrl. */
type ShiftLink = { href?: string; onSelect: () => void };

type OtherShift = { shift: CoverageRequest; hospital?: RequestsHospital; link: ShiftLink };

/** Whom to ask about a shift, each a link that calls or writes. */
function ShiftContact({ hospitalName, contact }: { hospitalName?: string; contact?: HospitalContact }) {
	if (!contact) return <p className='text-sm text-foreground'>Contact {hospitalName ?? "the hospital"}.</p>;
	return (
		<div className='flex flex-col gap-2 text-sm'>
			<p className='text-foreground'>
				<span className='font-semibold'>{contact.name}</span>
				<span className='text-muted-foreground'> · {[contact.role, hospitalName].filter(Boolean).join(", ")}</span>
			</p>
			<div className='flex flex-wrap gap-x-6 gap-y-2'>
				<Button asChild variant='link' size='sm'>
					<a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`} aria-label={`Call ${contact.name}, ${contact.phone}`}>
						<PhoneIcon />
						{contact.phone}
					</a>
				</Button>
				{contact.email ? (
					<Button asChild variant='link' size='sm'>
						<a href={`mailto:${contact.email}`} aria-label={`Email ${contact.name}, ${contact.email}`}>
							<MailIcon />
							{contact.email}
						</a>
					</Button>
				) : null}
			</div>
		</div>
	);
}

/** The message itself, in the shift's details: cancelled by the hospital, or with `declined`, not approved. */
function BookingCancelled({
	shift,
	declined,
	hospital,
	others,
	allShifts,
}: {
	shift: CoverageRequest;
	/** The hospital's answer, when it didn't approve them for the shift. */
	declined?: BookingAnswer;
	hospital?: RequestsHospital;
	/** The open shifts they can take instead, the closest in time first. */
	others: OtherShift[];
	/** Open shifts, whole. */
	allShifts: ShiftLink;
}) {
	const name = hospital?.name ?? "The hospital";
	const { cancellation } = shift;
	const message = declined
		? {
				text: `${name} didn’t approve you for this shift. It isn’t on your schedule, and you don’t need to do anything.`,
				reason: declined.reason,
				when: "Answered",
				at: declined.at,
			}
		: cancellation && {
				text: cancellation.beforeAnswer
					? `${name} cancelled this shift before answering your request. You don’t need to do anything.`
					: `${name} cancelled this shift. It’s off your schedule, and you don’t need to do anything.`,
				reason: cancellation.reason,
				when: "Cancelled",
				at: cancellation.at,
			};
	if (!message) return null;
	return (
		<>
			<div className='flex flex-col gap-4 rounded-lg bg-warning-subtle p-4'>
				<p className='text-sm text-foreground'>
					{message.text}
				</p>
				<dl className='grid grid-cols-2 gap-x-6 gap-y-4'>
					<Detail label='Reason'>{message.reason}</Detail>
					<Detail label={message.when}>
						<Posted at={message.at} />
					</Detail>
				</dl>
			</div>
			<section aria-labelledby={`${shift.id}-others`} className='flex flex-col gap-3'>
				<Typography as='h3' id={`${shift.id}-others`} size='base' weight='semibold'>
					Other shifts you can take
				</Typography>
				{others.length ? (
					<ul className='flex flex-col divide-y divide-border-muted border-y border-border-muted'>
						{others.map(({ shift: other, hospital: where, link }) => (
							<li key={other.id}>
								<a
									href={link.href ?? "#"}
									onClick={(event) => {
										if (!link.href) event.preventDefault();
										handleLinkClick(event, link.href, link.onSelect);
									}}
									className='group/other -mx-2 grid grid-cols-[1fr_1fr_1.3fr_auto] items-center gap-4 rounded-md px-2 py-3 text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring'
								>
									<span className='font-semibold text-foreground'>{where?.name}</span>
									<RequestDiscipline request={other} />
									<ShiftWhen request={other} />
									<ArrowRightIcon aria-hidden='true' className='size-4 text-icon-subtle group-hover/other:text-icon' />
								</a>
							</li>
						))}
					</ul>
				) : (
					<NoData>None right now. New ones show in Open shifts as hospitals post them.</NoData>
				)}
				<div>
					<Button asChild variant='outline' size='sm'>
						<a
							href={allShifts.href ?? "#"}
							onClick={(event) => {
								if (!allShifts.href) event.preventDefault();
								handleLinkClick(event, allShifts.href, allShifts.onSelect);
							}}
						>
							See all open shifts
						</a>
					</Button>
				</div>
			</section>
			<section aria-labelledby={`${shift.id}-contact`} className='flex flex-col gap-3'>
				<Typography as='h3' id={`${shift.id}-contact`} size='base' weight='semibold'>
					Questions?
				</Typography>
				<ShiftContact hospitalName={hospital?.name} contact={hospital?.contact} />
			</section>
		</>
	);
}

export { BookingCancelled, ShiftContact, type OtherShift, type ShiftLink };
