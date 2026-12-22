import * as React from "react";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/data-display/avatar";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { Detail } from "@/components/data-display/detail";
import { NoData } from "@/components/feedback/no-data";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/overlays/dialog";
import { Typography } from "@/components/typography/typography";
import { expandVariants, fadeVariants, useExpandClip, useMotionPreference } from "@/lib/motion";
import { formatRelativeDate } from "@/lib/relative-date";

import {
	Assignee,
	ConsultUrgency,
	isOpenShift,
	kindWords,
	Posted,
	requestDiscipline,
	RequestStatus,
	ShiftWhen,
	type ConsultOffer,
	type ConsultOfferStatus,
	type ConsultRequest,
	type CoverageRequest,
	type MarketplaceRequest,
	type RequestAssignee,
	type RequestClinician,
} from "./requests-parts";

// A request's details, opened from its row on Marketplace › Requests (PRD Marketplace MKT-043, MKT-044): what it is,
// who could take it, and what has happened to it. A modal, so Intercept oversight acts on one request at a time.

/* -------------------------------------------------------------------------- */
/* Words                                                                      */
/* -------------------------------------------------------------------------- */

const offerStatusWords: Record<ConsultOfferStatus, { label: string; variant: BadgeProps["variant"] }> = {
	offered: { label: "Offered", variant: "yellow" },
	accepted: { label: "Accepted", variant: "blue" },
	declined: { label: "Declined", variant: "secondary" },
	withdrawn: { label: "Withdrawn", variant: "secondary" },
};

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
	const id = React.useId();
	return (
		<section aria-labelledby={id} className='flex flex-col gap-3'>
			<Typography as='h3' size='base' weight='semibold' id={id}>
				{title}
				{/* The space outside the muted part, so it's in the heading's name: "Eligible clinicians · 4". */}
				{count !== undefined ? (
					<>
						{" "}
						<span className='font-normal text-muted-foreground'>· {count}</span>
					</>
				) : null}
			</Typography>
			{children}
		</section>
	);
}

/** A clinician's avatar, name and a line under it, as the table's Assigned to. */
function Person({ person, line }: { person: RequestAssignee; line?: React.ReactNode }) {
	return (
		<div className='flex min-w-0 items-center gap-3'>
			<Avatar size='md' aria-hidden='true' className='shrink-0'>
				{person.photo ? <AvatarImage src={person.photo} alt='' /> : null}
				<AvatarFallback tone={person.tone}>{person.initials}</AvatarFallback>
			</Avatar>
			<div className='flex min-w-0 flex-col gap-0.5'>
				<span className='truncate text-sm font-semibold text-foreground'>{person.name}</span>
				{line ? <span className='text-xs text-muted-foreground'>{line}</span> : null}
			</div>
		</div>
	);
}

/** "Offer sent · 2 days ago", the exact time in its tooltip. */
function OfferSent({ at, ref }: { at: string; ref?: React.Ref<HTMLSpanElement> }) {
	const { label, title } = formatRelativeDate(at);
	return (
		<span ref={ref} tabIndex={-1} title={title} className='flex shrink-0 items-center gap-1 text-sm text-muted-foreground outline-none'>
			<CheckIcon aria-hidden='true' className='size-4 text-success' />
			Offer sent · {label}
		</span>
	);
}

/**
 * One eligible clinician: who they are, why they're eligible, and Send offer; once sent, when. A clinician booked
 * elsewhere at that time shows why instead of the button.
 */
function EligibleClinician({
	clinician,
	sentAt,
	onSendOffer,
}: {
	clinician: RequestClinician;
	sentAt?: string;
	onSendOffer: () => void;
}) {
	// The button goes once the offer is sent, so focus moves to what replaced it rather than falling to the page.
	const [justSent, setJustSent] = React.useState(false);
	const sentRef = React.useRef<HTMLSpanElement>(null);
	React.useEffect(() => {
		if (justSent && sentAt) sentRef.current?.focus();
	}, [justSent, sentAt]);

	const history =
		clinician.shiftsHere === undefined
			? null
			: clinician.shiftsHere
				? `${clinician.shiftsHere} ${clinician.shiftsHere === 1 ? "shift" : "shifts"} here`
				: "No shifts here yet";

	return (
		<li className='flex items-center justify-between gap-4 py-3'>
			<Person
				person={clinician}
				line={
					<>
						{[clinician.role, history].filter(Boolean).join(" · ")}
						<br />
						{clinician.credentials.join(" · ")}
					</>
				}
			/>
			{sentAt ? (
				<OfferSent at={sentAt} ref={sentRef} />
			) : clinician.conflict ? (
				<span className='shrink-0 text-right text-sm text-muted-foreground'>{clinician.conflict}</span>
			) : (
				<Button
					variant='outline'
					size='sm'
					className='shrink-0'
					aria-label={`Send offer to ${clinician.name}`}
					onClick={() => {
						setJustSent(true);
						onSendOffer();
					}}
				>
					Send offer
				</Button>
			)}
		</li>
	);
}

/**
 * An open shift's matching (PRD Marketplace MKT-044): how many clinicians are eligible and how many of them are
 * available, and the offers sent, by default. Someone authorized to (`canReview`) opens the clinicians themselves with
 * Review clinicians, each with Send offer.
 */
function ShiftMatching({
	request,
	canReview,
	onSendOffer,
}: {
	request: CoverageRequest;
	canReview: boolean;
	onSendOffer: (request: CoverageRequest, clinician: RequestClinician) => void;
}) {
	const eligible = request.eligible ?? [];
	const available = eligible.filter((clinician) => !clinician.conflict).length;
	const offered = new Set(request.offers?.map((offer) => offer.clinicianId)).size;
	const sentAt = (id: string) => request.offers?.filter((offer) => offer.clinicianId === id).at(-1)?.at;
	const [reviewing, setReviewing] = React.useState(false);
	const listId = React.useId();
	const { prefersReducedMotion } = useMotionPreference();
	const clip = useExpandClip();

	return (
		<Section title='Eligible clinicians'>
			{eligible.length ? (
				<>
					<dl className='grid grid-cols-3 gap-x-6 gap-y-4'>
						<Detail label='Eligible'>{eligible.length}</Detail>
						<Detail label='Available'>{available}</Detail>
						<Detail label='Offers sent'>{offered}</Detail>
					</dl>
					<p className='text-sm text-muted-foreground'>
						They see this shift in Open shifts and book it at once, unless the hospital’s policy asks to approve each
						booking.{canReview ? " Send offer asks one of them directly." : ""}
					</p>
					{canReview ? (
						<>
							<div>
								<Button
									variant='outline'
									size='sm'
									aria-expanded={reviewing}
									aria-controls={listId}
									onClick={() => setReviewing((open) => !open)}
								>
									{reviewing ? "Hide clinicians" : "Review clinicians"}
									{reviewing ? <ChevronUpIcon data-icon='inline-end' /> : <ChevronDownIcon data-icon='inline-end' />}
								</Button>
							</div>
							<AnimatePresence initial={false}>
								{reviewing ? (
									<motion.div
										key='clinicians'
										{...clip}
										variants={prefersReducedMotion ? fadeVariants : expandVariants}
										initial='initial'
										animate='animate'
										exit='exit'
									>
										<ul
											id={listId}
											aria-label='Eligible clinicians'
											className='flex flex-col divide-y divide-border border-y border-border'
										>
											{eligible.map((clinician) => (
												<EligibleClinician
													key={clinician.id}
													clinician={clinician}
													sentAt={sentAt(clinician.id)}
													onSendOffer={() => onSendOffer(request, clinician)}
												/>
											))}
										</ul>
									</motion.div>
								) : null}
							</AnimatePresence>
						</>
					) : null}
				</>
			) : (
				<NoData>Nobody in the network is eligible for this shift yet</NoData>
			)}
		</Section>
	);
}

/** One specialist a consult went to, and where their offer stands. */
function ConsultOfferRow({ offer }: { offer: ConsultOffer }) {
	const words = offerStatusWords[offer.status];
	const { label, title } = formatRelativeDate(offer.at);
	return (
		<li className='flex items-center justify-between gap-4 py-3'>
			<Person person={offer.specialist} line={[offer.specialist.role, offer.reason].filter(Boolean).join(" · ")} />
			<div className='flex shrink-0 items-center gap-2'>
				<span className='text-sm text-muted-foreground' title={title}>
					{label}
				</span>
				<Badge variant={words.variant} size='xs'>
					{words.label}
				</Badge>
			</div>
		</li>
	);
}

/** A consult's offers, read only: the requesting clinician routes it (PRD Specialty Care Access SCA-023). */
function ConsultMatching({ request }: { request: ConsultRequest }) {
	const offers = request.offers ?? [];
	return (
		<Section title='Offers' count={offers.length}>
			<p className='text-sm text-muted-foreground'>
				The requesting clinician routes a consult. Its offers show here as they go out and come back.
			</p>
			{offers.length ? (
				<ul className='flex flex-col divide-y divide-border border-y border-border'>
					{offers.map((offer) => (
						<ConsultOfferRow key={offer.specialist.id} offer={offer} />
					))}
				</ul>
			) : (
				<NoData>No offers yet</NoData>
			)}
		</Section>
	);
}

/** What has happened to the request, newest first (PRD Marketplace MKT-043). */
function Activity({ request }: { request: MarketplaceRequest }) {
	const activity = [...(request.activity ?? [])].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
	return (
		<Section title='Activity'>
			{activity.length ? (
				<ol className='flex flex-col'>
					{activity.map((item, index) => (
						<li key={item.id} className='relative flex gap-3 pb-4 last:pb-0'>
							{/* A dot per step, joined by a rule down to the next (older) one. */}
							<span aria-hidden='true' className='relative flex w-2 shrink-0 justify-center pt-1.5'>
								<span className='size-2 rounded-full bg-icon-subtle' />
								{index < activity.length - 1 ? <span className='absolute top-4 -bottom-4 w-px bg-border' /> : null}
							</span>
							<div className='flex min-w-0 flex-1 items-start justify-between gap-4'>
								<div className='flex min-w-0 flex-col gap-0.5'>
									<span className='text-sm text-foreground'>{item.text}</span>
									{item.detail ? <span className='text-xs text-muted-foreground'>{item.detail}</span> : null}
								</div>
								<span className='shrink-0 text-sm'>
									<Posted at={item.at} />
								</span>
							</div>
						</li>
					))}
				</ol>
			) : (
				<NoData>Nothing recorded yet</NoData>
			)}
		</Section>
	);
}

/* -------------------------------------------------------------------------- */
/* The modal                                                                  */
/* -------------------------------------------------------------------------- */

type RequestDetailsDialogProps = {
	/** The request shown. Keep the last one while `open` turns false, so the modal animates out with its content. */
	request?: MarketplaceRequest;
	hospitalName: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onSendOffer: (request: CoverageRequest, clinician: RequestClinician) => void;
	/**
	 * Whether the person may open an open shift's eligible clinicians and send them offers (PRD Marketplace MKT-044).
	 * Without it, the counts alone. Intercept oversight may.
	 */
	canReviewClinicians?: boolean;
};

/**
 * A request's details in a modal, for Intercept oversight: the discipline and unit as its title with the status, then
 * the request's particulars (type, hospital, when, posted, who it's assigned to); then Matching: an open shift's
 * eligible and available counts, with its clinicians and Send offer behind Review clinicians for someone authorized, or
 * a consult's offers, read only; then Activity, its history newest first.
 */
function RequestDetailsDialog({
	request,
	hospitalName,
	open,
	onOpenChange,
	onSendOffer,
	canReviewClinicians = false,
}: RequestDetailsDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				className='w-[720px]'
				closeLabel='Close request details'
				// The modal itself takes focus, not its first tab stop: that's the status badge, whose tooltip would open.
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					(event.target as HTMLElement | null)?.focus({ preventScroll: true });
				}}
			>
				{request ? (
					<>
						<DialogHeader className='pr-16'>
							<div className='flex flex-wrap items-center gap-x-3 gap-y-1'>
								<DialogTitle className='pr-0'>
									{requestDiscipline(request)}
									{request.unit ? ` · ${request.unit}` : ""}
								</DialogTitle>
								<RequestStatus request={request} />
							</div>
							<DialogDescription>
								{kindWords[request.kind]} · {hospitalName}
							</DialogDescription>
						</DialogHeader>

						<div className='flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto px-6 pb-6'>
							<dl className='grid grid-cols-3 gap-x-6 gap-y-4'>
								<Detail label={request.kind === "coverage" ? "When" : "Urgency"}>
									{request.kind === "coverage" ? <ShiftWhen request={request} /> : <ConsultUrgency urgency={request.urgency} />}
								</Detail>
								<Detail label={request.kind === "coverage" ? "Posted" : "Sent"}>
									<Posted at={request.postedAt} />
								</Detail>
								<Detail label='Assigned to'>
									<Assignee assignee={request.assignee} />
								</Detail>
							</dl>

							{request.kind === "consult" && request.agreementToProcess ? (
								<p className='rounded-lg bg-warning-subtle px-4 py-3 text-sm text-foreground'>
									Taken by a specialist outside {hospitalName}’s service agreements. The care already happened; the
									agreement is processed after.
								</p>
							) : null}

							{request.kind === "coverage" ? (
								isOpenShift(request) ? (
									<ShiftMatching
										key={request.id}
										request={request}
										canReview={canReviewClinicians}
										onSendOffer={onSendOffer}
									/>
								) : null
							) : (
								<ConsultMatching request={request} />
							)}

							<Activity request={request} />
						</div>
					</>
				) : null}
			</DialogContent>
		</Dialog>
	);
}

export { RequestDetailsDialog, type RequestDetailsDialogProps };
