import * as React from "react";
import { CheckIcon, ChevronDownIcon, ChevronUpIcon, XIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/data-display/avatar";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { Detail } from "@/components/data-display/detail";
import { NoData } from "@/components/feedback/no-data";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/overlays/dialog";
import { Typography } from "@/components/typography/typography";
import { expandVariants, fadeVariants, revealVariants, useExpandClip, useMotionPreference } from "@/lib/motion";
import { formatRelativeDate } from "@/lib/relative-date";

import { canCancelRequest, isToApprove } from "../marketplace-requests";
import { ReasonForm } from "../reason-form";
import {
	ActivityList,
	AgreementBadge,
	Assignee,
	ConsultUrgency,
	hasAgreementToProcess,
	isOpenShift,
	kindWords,
	Posted,
	requestDiscipline,
	RequestStatus,
	ShiftWhen,
	type AgreementOutcome,
	type BookingAnswer,
	type ConsultOffer,
	type ConsultOfferStatus,
	type ConsultRequest,
	type CoverageRequest,
	type HospitalContact,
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

// Why a specialist wasn't added to the hospital's service agreements (⚠️ PRD Marketplace MKT-042, an assumption).
const notAddedReasons = ["The hospital declined", "The specialist declined", "Terms not agreed"];

// Why a hospital no longer needs a shift covered (⚠️ PRD Marketplace MKT-031, an assumption).
const cancelRequestReasons = ["Covered by the hospital's own staff", "No longer needed", "Posted by mistake"];

// Why a hospital doesn't approve a clinician for a shift; the clinician reads it (⚠️ PRD Marketplace MKT-035, an assumption).
const declineReasons = [
	"Needs different experience",
	"Prefer someone who has worked here before",
	"Too close to another shift",
];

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

/** Their role and the shifts they've worked here, over why they're eligible: the hospital's or Intercept's basis to choose. */
function ClinicianLine({ clinician }: { clinician: RequestAssignee & Partial<Pick<RequestClinician, "shiftsHere" | "credentials">> }) {
	const { shiftsHere } = clinician;
	const history =
		shiftsHere === undefined ? null : shiftsHere ? `${shiftsHere} ${shiftsHere === 1 ? "shift" : "shifts"} here` : "No shifts here yet";
	return (
		<>
			{[clinician.role, history].filter(Boolean).join(" · ")}
			{clinician.credentials?.length ? (
				<>
					<br />
					{clinician.credentials.join(" · ")}
				</>
			) : null}
		</>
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

	return (
		<li className='flex items-center justify-between gap-4 py-3'>
			<Person person={clinician} line={<ClinicianLine clinician={clinician} />} />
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
 * A clinician's request to take a shift, at a hospital that approves each booking (PRD Marketplace MKT-035): who, why
 * they're eligible and since when they wait, with Approve and Decline for the hospital (`onAnswer`). Declining asks why.
 * Once answered, what was decided, by whom and when, while it still holds. Without `onAnswer` (Intercept oversight), it
 * says the hospital hasn't answered: only the hospital does.
 */
function BookingRequestSection({
	request,
	hospitalName,
	onAnswer,
}: {
	request: CoverageRequest;
	hospitalName: string;
	onAnswer?: (request: CoverageRequest, answer: { approve: true } | { approve: false; reason: string }) => void;
}) {
	const [declining, setDeclining] = React.useState(false);
	// The buttons go once it's answered, so focus moves to what replaced them rather than falling to the page.
	const [justAnswered, setJustAnswered] = React.useState(false);
	const answerRef = React.useRef<HTMLParagraphElement>(null);
	const waiting = request.status === "awaiting" ? request.bookingRequest : undefined;
	React.useEffect(() => {
		if (justAnswered && !waiting) answerRef.current?.focus();
	}, [justAnswered, waiting]);
	const answer = (next: { approve: true } | { approve: false; reason: string }) => {
		setJustAnswered(true);
		setDeclining(false);
		onAnswer?.(request, next);
	};

	const last = request.bookingAnswers?.at(-1);
	if (!waiting) {
		// Only while it holds: a booking cancelled since, or a declined shift someone else took, says so by its status.
		const holds =
			last && (last.outcome === "approved" ? request.status === "booked" && request.assignee?.name === last.clinician.name : request.status === "open");
		if (!last || !holds) return null;
		return (
			<Section title='Booking request'>
				<BookingAnswerLine answer={last} ref={answerRef} />
			</Section>
		);
	}

	const { clinician } = waiting;
	const known = request.eligible?.find((person) => person.name === clinician.name);
	const { label, title } = formatRelativeDate(waiting.at);
	return (
		<Section title='Booking request'>
			<div className='flex items-center justify-between gap-4 border-y border-border py-3'>
				<Person person={clinician} line={<ClinicianLine clinician={known ?? clinician} />} />
				<span title={title} className='shrink-0 text-sm text-muted-foreground'>
					Requested · {label}
				</span>
			</div>
			{onAnswer && isToApprove(request) ? (
				<>
					<p className='text-sm text-muted-foreground'>
						Approve to book {clinician.name}. If you decline, the shift opens again to the other eligible clinicians and{" "}
						{clinician.name} sees your reason. They’re told your answer right away.
					</p>
					<div className='flex flex-wrap gap-2'>
						<Button
							variant='outline'
							size='sm'
							aria-expanded={declining}
							onClick={() => setDeclining((open) => !open)}
							className='aria-expanded:bg-accent'
						>
							<XIcon />
							Decline
						</Button>
						<Button size='sm' onClick={() => answer({ approve: true })}>
							<CheckIcon />
							Approve
						</Button>
					</div>
					<AnimatePresence initial={false}>
						{declining ? (
							<ReasonForm
								key='decline'
								question='Why not?'
								reasons={declineReasons}
								submitLabel='Decline'
								onCancel={() => setDeclining(false)}
								onSubmit={(reason) => answer({ approve: false, reason })}
							/>
						) : null}
					</AnimatePresence>
				</>
			) : (
				<p className='text-sm text-muted-foreground'>{hospitalName} approves each booking and hasn’t answered yet.</p>
			)}
		</Section>
	);
}

/** "Approved: Lauren Bennett, RN is booked · Nancy Hollis · Just now". */
function BookingAnswerLine({ answer, ref }: { answer: BookingAnswer; ref?: React.Ref<HTMLParagraphElement> }) {
	const { prefersReducedMotion } = useMotionPreference();
	const when = formatRelativeDate(answer.at);
	const approved = answer.outcome === "approved";
	return (
		<motion.p
			ref={ref}
			tabIndex={-1}
			variants={prefersReducedMotion ? fadeVariants : revealVariants}
			initial='initial'
			animate='animate'
			className='flex items-start gap-1.5 text-sm text-foreground outline-none'
		>
			<span className='flex h-[1lh] shrink-0 items-center'>
				{approved ? (
					<CheckIcon aria-hidden='true' className='size-4 text-success' />
				) : (
					<XIcon aria-hidden='true' className='size-4 text-icon' />
				)}
			</span>
			<span>
				{approved ? `Approved: ${answer.clinician.name} is booked` : `${answer.clinician.name} not approved: ${answer.reason}`}
				<span className='text-muted-foreground'>
					{answer.by ? ` · ${answer.by}` : ""} · <span title={when.title}>{when.label}</span>
				</span>
			</span>
		</motion.p>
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
	own,
	approver,
	onSendOffer,
}: {
	request: CoverageRequest;
	canReview: boolean;
	/** The hospital, when its policy approves each booking (MKT-035): "Your hospital", "Sidney Regional". */
	approver?: string;
	/** The hospital looks at its own shift: "your hospital's policy". */
	own?: boolean;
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
						{approver
							? `They see this shift in Open shifts and request it. ${approver} approves each booking.`
							: `They see this shift in Open shifts and book it at once, unless ${own ? "your" : "the"} hospital’s policy asks to approve each booking.`}
						{canReview ? " Send offer asks one of them directly." : ""}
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

/**
 * A consult taken by a specialist outside the hospital's service agreements (PRD Marketplace MKT-042, Specialty Care
 * Access SCA-029): what that means and, for the Curator (`canProcess`), processing it: the specialist added to the
 * hospital's agreements, or not, with a reason. Once processed, what was decided, by whom and when. Without `canProcess`
 * (the hospital's side), the note alone.
 */
function AgreementSection({
	request,
	hospitalName,
	canProcess,
	onProcess,
}: {
	request: ConsultRequest;
	hospitalName: string;
	canProcess: boolean;
	onProcess: (request: ConsultRequest, outcome: AgreementOutcome, reason?: string) => void;
}) {
	const [declining, setDeclining] = React.useState(false);
	const { prefersReducedMotion } = useMotionPreference();
	const agreement = request.agreement;
	if (!agreement) return null;
	const specialist = request.assignee?.name ?? "The specialist";
	const toProcess = hasAgreementToProcess(request);
	const processed = canProcess && agreement.outcome;
	const when = agreement.at ? formatRelativeDate(agreement.at) : undefined;

	return (
		<Section title='Agreement'>
			<p className='text-sm text-muted-foreground'>
				{specialist} took this consult from outside {hospitalName}’s service agreements. The care already happened;{" "}
				{canProcess
					? "processing the agreement decides whether this specialist is within them next time."
					: "the agreement is processed after."}
			</p>
			{processed ? (
				<motion.p
					key={agreement.outcome}
					variants={prefersReducedMotion ? fadeVariants : revealVariants}
					initial='initial'
					animate='animate'
					className='flex items-start gap-1.5 text-sm text-foreground'
				>
					{/* A box one line tall, so the icon stays on the first line when the words wrap. */}
					<span className='flex h-[1lh] shrink-0 items-center'>
						{agreement.outcome === "added" ? (
							<CheckIcon aria-hidden='true' className='size-4 text-success' />
						) : (
							<XIcon aria-hidden='true' className='size-4 text-icon' />
						)}
					</span>
					<span>
						{agreement.outcome === "added"
							? `Agreement added: ${specialist} is now within ${hospitalName}’s service agreements`
							: `Not added${agreement.reason ? `: ${agreement.reason}` : ""}`}
						<span className='text-muted-foreground'>
							{agreement.by ? ` · ${agreement.by}` : ""}
							{when ? (
								<>
									{" · "}
									<span title={when.title}>{when.label}</span>
								</>
							) : null}
						</span>
					</span>
				</motion.p>
			) : canProcess && toProcess ? (
				<>
					<div className='flex flex-wrap gap-2'>
						<Button
							variant='outline'
							size='sm'
							aria-expanded={declining}
							onClick={() => setDeclining((open) => !open)}
							className='aria-expanded:bg-accent'
						>
							<XIcon />
							Don’t add
						</Button>
						<Button size='sm' onClick={() => onProcess(request, "added")}>
							<CheckIcon />
							Add to agreements
						</Button>
					</div>
					<AnimatePresence initial={false}>
						{declining ? (
							<ReasonForm
								key='not-added'
								question='Why not?'
								reasons={notAddedReasons}
								submitLabel='Don’t add'
								onCancel={() => setDeclining(false)}
								onSubmit={(reason) => {
									setDeclining(false);
									onProcess(request, "not-added", reason);
								}}
							/>
						) : null}
					</AnimatePresence>
				</>
			) : null}
		</Section>
	);
}

/**
 * The hospital cancels its own shift, with a reason. An open one leaves Open shifts for everyone (PRD Marketplace
 * MKT-031). One a clinician booked is cancelled too, and the hospital reads what they'll be told before it does (MKT-034).
 */
function CancelRequest({
	request,
	contact,
	onCancelRequest,
}: {
	request: CoverageRequest;
	contact?: HospitalContact;
	onCancelRequest: (reason: string) => void;
}) {
	const [cancelling, setCancelling] = React.useState(false);
	const booked = request.assignee;
	const told = booked ?? request.bookingRequest?.clinician;
	const words = booked
		? { title: "Cancel this shift", action: "Cancel shift", keep: "Keep shift" }
		: { title: "Cancel this request", action: "Cancel request", keep: "Keep request" };
	return (
		<Section title={words.title}>
			<p className='text-sm text-muted-foreground'>
				{told
					? `${told.name} ${booked ? "booked" : "requested"} it. They’re told right away, with your reason, other open shifts they can take and who to contact${contact ? `: ${contact.name}, ${contact.phone}` : ""}.`
					: "If you no longer need it covered. Clinicians stop seeing it in Open shifts."}
			</p>
			<div>
				<Button
					variant='outline'
					size='sm'
					aria-expanded={cancelling}
					onClick={() => setCancelling((open) => !open)}
					className='aria-expanded:bg-accent'
				>
					<XIcon />
					{words.action}
				</Button>
			</div>
			<AnimatePresence initial={false}>
				{cancelling ? (
					<ReasonForm
						key='cancel'
						question='Why are you cancelling it?'
						reasons={cancelRequestReasons}
						submitLabel={words.action}
						cancelLabel={words.keep}
						onCancel={() => setCancelling(false)}
						onSubmit={onCancelRequest}
					/>
				) : null}
			</AnimatePresence>
		</Section>
	);
}

/** What has happened to the request, newest first (PRD Marketplace MKT-043). */
function Activity({ request }: { request: MarketplaceRequest }) {
	return (
		<Section title='Activity'>
			<ActivityList activity={request.activity} />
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
	/**
	 * A consult's agreement was processed (PRD Marketplace MKT-042): the specialist added to the hospital's service
	 * agreements, or not, with the reason.
	 */
	onProcessAgreement?: (request: ConsultRequest, outcome: AgreementOutcome, reason?: string) => void;
	/**
	 * Whether the person processes agreements: the Curator (PRD Marketplace MKT-042). Without it, a consult outside the
	 * hospital's agreements says so, with no action. Intercept oversight does.
	 */
	canProcessAgreements?: boolean;
	/** The hospital cancels its own shift, open or booked, with why (PRD Marketplace MKT-031, MKT-034). Without it, it can't. */
	onCancelRequest?: (request: CoverageRequest, reason: string) => void;
	/** The hospital's policy approves each booking (PRD Marketplace MKT-035). */
	approvesBookings?: boolean;
	/** The hospital answers a clinician who requested its shift (PRD Marketplace MKT-035). Without it, it only shows. */
	onAnswerBookingRequest?: (request: CoverageRequest, answer: { approve: true } | { approve: false; reason: string }) => void;
	/** The hospital's contact, which a clinician whose shift it cancels is given. */
	hospitalContact?: HospitalContact;
};

/**
 * A request's details in a modal, for Intercept oversight and the hospital that posted it: the discipline and unit as its title with the status, then
 * the request's particulars (type, hospital, when, posted, who it's assigned to); then, at a hospital that approves each
 * booking, the clinician who requested the shift, with Approve and Decline for the hospital; then Matching: an open shift's
 * eligible and available counts, with its clinicians and Send offer behind Review clinicians for someone authorized, or
 * a consult's offers, read only; a consult taken outside the hospital's service agreements, its Agreement, which the
 * Curator processes (`canProcessAgreements`); then Activity, its history newest first, and, for the hospital, a way to
 * cancel its shift until it starts.
 */
function RequestDetailsDialog({
	request,
	hospitalName,
	open,
	onOpenChange,
	onSendOffer,
	canReviewClinicians = false,
	onProcessAgreement,
	canProcessAgreements = false,
	onCancelRequest,
	approvesBookings = false,
	onAnswerBookingRequest,
	hospitalContact,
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
								{canProcessAgreements && hasAgreementToProcess(request) ? <AgreementBadge /> : null}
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
								{request.kind === "coverage" && request.note ? (
									<div className='col-span-3'>
										<Detail label='Note for the clinician'>{request.note}</Detail>
									</div>
								) : null}
							</dl>

							{request.kind === "consult" ? (
								<AgreementSection
									key={request.id}
									request={request}
									hospitalName={hospitalName}
									canProcess={canProcessAgreements}
									onProcess={(consult, outcome, reason) => onProcessAgreement?.(consult, outcome, reason)}
								/>
							) : null}

							{request.kind === "coverage" ? (
								<BookingRequestSection
									key={`${request.id}-booking`}
									request={request}
									hospitalName={hospitalName}
									onAnswer={onAnswerBookingRequest}
								/>
							) : null}

							{request.kind === "coverage" ? (
								isOpenShift(request) ? (
									<ShiftMatching
										key={request.id}
										request={request}
										canReview={canReviewClinicians}
										own={Boolean(onCancelRequest)}
										approver={approvesBookings ? (onCancelRequest ? "Your hospital" : hospitalName) : undefined}
										onSendOffer={onSendOffer}
									/>
								) : null
							) : (
								<ConsultMatching request={request} />
							)}

							<Activity request={request} />

							{onCancelRequest && request.kind === "coverage" && canCancelRequest(request) ? (
								<CancelRequest
									key={`${request.id}-cancel`}
									request={request}
									contact={hospitalContact}
									onCancelRequest={(reason) => onCancelRequest(request, reason)}
								/>
							) : null}
						</div>
					</>
				) : null}
			</DialogContent>
		</Dialog>
	);
}

export { RequestDetailsDialog, type RequestDetailsDialogProps };
