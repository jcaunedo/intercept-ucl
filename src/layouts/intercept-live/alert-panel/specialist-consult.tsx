import * as React from "react";
import {
	ChevronRightIcon,
	CircleCheckIcon,
	ClipboardListIcon,
	CircleXIcon,
	ClockIcon,
	PencilIcon,
	LockIcon,
	PhoneIcon,
	PhoneOffIcon,
	StethoscopeIcon,
	UserPlusIcon,
	VideoIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Avatar, AvatarFallback, type AvatarFallbackProps } from "@/components/data-display/avatar";
import { Badge } from "@/components/data-display/badge";
import { fadeVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { LiveDot } from "../shared/call-parts";
import { StatusBadgeTooltip } from "../shared/status-badge-tooltip";
import { Expand } from "./care-pathway";
import { LogStep } from "./overflow";

// A specialist consult on an alert (PRD Specialty Care Access, SCA-060): the specialty and urgency, its status, who
// requested it and the question, the specialist once matched, its steps, and each recommendation with what the
// requesting clinician decided on its suggestions. It runs alongside the care: nothing on the alert waits for it
// (SCA-016), and the same specialist can reassess, so a consult can bring several recommendations, newest first
// (SCA-046, SCA-055). Read only here: the requesting clinician decides the suggestions (in Scenario 5, Intercept's
// backup intensivist, while the hub intensivist watches). Mock: the consult service fills it.

/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

/** PRD Specialty Care Access §5. A reassessment takes a delivered consult back to `in-session` (SCA-046). */
type SpecialistConsultStatus =
	"requested" | "matched" | "accepted" | "in-session" | "delivered" | "closed" | "cancelled" | "none-available";

type SpecialistConsultUrgency = "emergent" | "urgent" | "routine";

/** The specialist who accepted. Eligible by rule (SCA-020): their credentials say why, in words. */
type ConsultSpecialist = {
	name: string;
	/** E.g. "Vascular neurology". */
	specialty: string;
	/** E.g. "Board-certified", "Licensed in Nebraska", "Privileged at Sidney Regional". */
	credentials: string[];
	initials: string;
	tone?: AvatarFallbackProps["tone"];
};

/** What the requesting clinician did with one suggestion (SCA-052). `covered`: the care already does it. */
type ConsultSuggestionDecision =
	{ status: "accepted" | "modified" | "declined"; by: string; at: string; note?: string } | { status: "covered"; note: string };

/** One line of a recommendation (SCA-050): an order, a monitoring step, a follow-up or the disposition. */
type ConsultRecommendationItem = {
	id: string;
	kind: "order" | "monitoring" | "follow-up" | "disposition";
	text: string;
	/** Undecided while missing; follow-ups need no decision. */
	decision?: ConsultSuggestionDecision;
};

/** One assessment's answer (SCA-055). */
type ConsultRecommendation = {
	id: string;
	/** 1, 2… in the order delivered. */
	number: number;
	at: string;
	/** What prompted it, e.g. "after the CTA". */
	context?: string;
	impression: string;
	items: ConsultRecommendationItem[];
	/** E.g. "Transfer for thrombectomy". */
	disposition?: string;
	/** The specialist who signed it, by name (SCA-050). */
	signedBy?: string;
};

type SpecialistConsult = {
	id: string;
	/** E.g. "Neurology". */
	specialty: string;
	urgency: SpecialistConsultUrgency;
	status: SpecialistConsultStatus;
	/** The question, in the requesting clinician's words. Empty: none was written (optional for Emergent, SCA-013). */
	question: string;
	requestedBy: string;
	requestedAt: string;
	/**
	 * Who is responsible for the alert, and so decides on the recommendations: the intensivist (the hub, then the backup
	 * once they accept an overflow). The specialist advises and never takes it over (PRD Specialty Care Access SCA-014).
	 */
	responsible?: string;
	/**
	 * Ordered in the hospital's EHR (SCA-015): the order, and the clinician of record who placed it. They decide the
	 * suggestions there, so the card shows them read only.
	 */
	ehrOrder?: { system: string; name: string; orderedBy: string; role?: string };
	/**
	 * Outside the ICU the nurses' station confirms the camera cart and the patient are ready before the video consult
	 * (SCA-015, SCA-041): `waiting` until they do.
	 */
	cartCheck?: "waiting" | "ready";
	/** Once one accepts. */
	specialist?: ConsultSpecialist;
	/** What happened, oldest first: requested, offered, accepted, joined, reassessing, closed. */
	steps: { id: string; label: string; at: string; detail?: string }[];
	/** Oldest first; shown newest first. */
	recommendations: ConsultRecommendation[];
};

/**
 * The video consult with the specialist, as the card shows it (SCA-041): `none` (the card offers to start it),
 * `incoming` (the specialist is calling), `joining` (started, they're on their way in) or `joined`. `inCall`: a video
 * consult with the bedside is already on, so starting adds the specialist to it.
 */
type SpecialistConsultSession = {
	state: "none" | "incoming" | "joining" | "joined";
	inCall?: boolean;
	/** Start video consult, Add to the call, Reassess on video, or Open video consult while it's on. */
	onStart: () => void;
	onAnswer?: () => void;
	onDecline?: () => void;
};

/**
 * Each consult status's word, badge color and meaning (PRD Specialty Care Access §5), the same wherever a consult's
 * status shows; the meaning is the badge's tooltip.
 */
const statusWords: Record<
	SpecialistConsultStatus,
	{ label: string; variant: React.ComponentProps<typeof Badge>["variant"]; meaning: string }
> = {
	requested: { label: "Requested", variant: "yellow", meaning: "The platform is reaching specialists for this consult." },
	matched: { label: "Matched", variant: "yellow", meaning: "Offered to a specialist and waiting for their answer." },
	accepted: { label: "Accepted", variant: "blue", meaning: "A specialist accepted and is reviewing the patient's packet." },
	"in-session": { label: "In session", variant: "blue", meaning: "The video consult with the specialist is underway." },
	delivered: {
		label: "Delivered",
		variant: "green",
		meaning: "The specialist's recommendation is back. The consult stays open for a reassessment.",
	},
	closed: { label: "Closed", variant: "secondary", meaning: "The requesting clinician closed the consult." },
	cancelled: { label: "Cancelled", variant: "secondary", meaning: "Cancelled before the session." },
	"none-available": { label: "No specialist available", variant: "red", meaning: "No eligible specialist accepted in time." },
};

const urgencyWords: Record<SpecialistConsultUrgency, string> = { emergent: "Emergent", urgent: "Urgent", routine: "Routine" };

const kindWords: Record<ConsultRecommendationItem["kind"], string> = {
	order: "Order",
	monitoring: "Monitoring",
	"follow-up": "Follow-up",
	disposition: "Disposition",
};

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** What shows for a consult with no question (Emergent, SCA-013), wherever its question would. */
const noQuestionWords = "No question: see the consult packet";

/**
 * A consult's question in quotes, or "No question: see the consult packet" in muted text when none was written
 * (Emergent, SCA-013). The same on the card, the Overview's row and the sent request.
 */
function ConsultQuestion({ question, className }: { question: string; className?: string }) {
	return question ? (
		<span className={cn("text-foreground", className)}>“{question}”</span>
	) : (
		<span className={cn("text-muted-foreground", className)}>{noQuestionWords}</span>
	);
}

/* -------------------------------------------------------------------------- */
/* SpecialistConsultCard                                                      */
/* -------------------------------------------------------------------------- */

/** The suggestions of a consult's recommendations still waiting for the requesting clinician's decision (SCA-052). */
function consultPendingDecisions(consult: SpecialistConsult) {
	// An EHR-ordered consult's suggestions wait on the clinician of record in their EHR, not on anyone here.
	if (consult.ehrOrder) return 0;
	return consult.recommendations.reduce(
		(count, recommendation) => count + recommendation.items.filter((item) => item.kind !== "follow-up" && !item.decision).length,
		0,
	);
}

/**
 * The Specialist consult card (SCA-060), under the alert's actions and in the patient page's Specialist consult panel:
 * "Neurology · Emergent" and its status, the request and its question, the specialist and why they're eligible, the
 * latest step (all of them behind a toggle), then the recommendations, the newest open and earlier ones folded with
 * their decisions. `layout`: `card` (default; a bordered card headed "Specialist consult", the alert's) or `panel`
 * (no frame, headed by the specialty, inside a panel already titled "Specialist consult"). On the patient's page the
 * requesting clinician also decides and closes it from here: **Decide in Orders** while suggestions wait (SCA-052),
 * and **Close consult** once every one is decided (SCA-054); closing with one left says which.
 */
function SpecialistConsultCard({
	consult,
	layout = "card",
	session,
	onDecide,
	onCloseConsult,
	className,
}: {
	consult: SpecialistConsult;
	layout?: "card" | "panel";
	/** The video consult with the specialist (SCA-041), where the card can start it: the patient's page. */
	session?: SpecialistConsultSession;
	/** Decide in Orders: the page's Orders, where each suggestion is accepted, modified or declined (SCA-052). */
	onDecide?: () => void;
	/** Close consult (SCA-054): returns the suggestions still waiting, which keep it open; none, and it's Closed. */
	onCloseConsult?: () => ConsultRecommendationItem[];
	className?: string;
}) {
	const status = statusWords[consult.status];
	const newestFirst = [...consult.recommendations].sort((a, b) => b.number - a.number);
	const [latest, ...earlier] = newestFirst;
	const pending = consultPendingDecisions(consult);
	const [waiting, setWaiting] = React.useState<ConsultRecommendationItem[]>([]);
	// Decided since Close was tried: the message goes once nothing is left.
	const stillWaiting = waiting.filter((item) =>
		consult.recommendations.some((recommendation) => recommendation.items.some((line) => line.id === item.id && !line.decision)),
	);

	return (
		<section
			aria-label='Specialist consult'
			data-status={consult.status}
			className={cn("flex flex-col gap-3", layout === "card" && "rounded-card border border-border bg-background p-4", className)}
		>
			<div className='flex flex-wrap items-center gap-2'>
				<StethoscopeIcon aria-hidden='true' className='size-4 shrink-0 text-icon-muted' />
				{layout === "card" ? (
					<h3 className='text-sm font-semibold text-foreground'>
						Specialist consult
						<span className='font-normal text-muted-foreground'>
							{" "}
							· {consult.specialty} · {urgencyWords[consult.urgency]}
						</span>
					</h3>
				) : (
					<h3 className='text-base font-semibold text-foreground'>
						{consult.specialty}
						<span className='font-normal text-muted-foreground'> · {urgencyWords[consult.urgency]}</span>
					</h3>
				)}
				{/* Announced as it changes: "In session", "Delivered" (PRD Specialty Care Access §7). */}
				<span aria-live='polite' className='ml-auto'>
					<AnimatePresence mode='wait' initial={false}>
						<motion.span
							key={consult.status}
							variants={fadeVariants}
							initial='initial'
							animate='animate'
							exit='exit'
							className='inline-flex'
						>
							<StatusBadgeTooltip lines={[status.meaning]}>
								<Badge variant={status.variant} size='xs'>
									{status.label}
								</Badge>
							</StatusBadgeTooltip>
						</motion.span>
					</AnimatePresence>
				</span>
			</div>

			<div className='flex flex-col gap-1 text-sm'>
				<span className='text-muted-foreground'>
					{consult.ehrOrder
						? `${consult.ehrOrder.name} · ordered in ${consult.ehrOrder.system} by ${consult.ehrOrder.orderedBy}${consult.ehrOrder.role ? `, ${consult.ehrOrder.role}` : ""}`
						: `Requested by ${consult.requestedBy}`}{" "}
					· {formatTime(consult.requestedAt)}
				</span>
				<p>
					<ConsultQuestion question={consult.question} />
				</p>
				{consult.ehrOrder ? (
					<span className='text-muted-foreground'>
						The recommendations go back to {consult.ehrOrder.orderedBy} in {consult.ehrOrder.system}, who decides them.
					</span>
				) : null}
				{consult.responsible ? (
					<span className='text-muted-foreground'>
						Responsible for the alert: <span className='font-medium text-foreground'>{consult.responsible}</span>. The specialist advises.
					</span>
				) : null}
			</div>

			<AnimatePresence initial={false}>
				{consult.specialist ? (
					<Expand key='specialist'>
						<Specialist specialist={consult.specialist} />
					</Expand>
				) : null}
			</AnimatePresence>

			{session && consult.specialist && sessionStatuses.includes(consult.status) && consult.cartCheck === "waiting" ? (
				<p role='status' className='flex items-center gap-2 text-sm text-muted-foreground'>
					<ClockIcon aria-hidden='true' className='size-4 shrink-0' />
					Waiting for the nurses' station to confirm the camera cart and the patient are ready
				</p>
			) : session && consult.specialist && sessionStatuses.includes(consult.status) ? (
				<SessionControls session={session} specialist={consult.specialist} delivered={consult.recommendations.length > 0} />
			) : null}

			<Steps steps={consult.steps} />

			<AnimatePresence initial={false} mode='popLayout'>
				{latest ? (
					<Expand key={latest.id}>
						<Recommendation recommendation={latest} decidedIn={consult.ehrOrder?.system} />
					</Expand>
				) : null}
			</AnimatePresence>
			{earlier.map((recommendation) => (
				<FoldedRecommendation key={recommendation.id} recommendation={recommendation} decidedIn={consult.ehrOrder?.system} />
			))}

			{consult.status === "delivered" && (onDecide || onCloseConsult) ? (
				<div className='flex flex-col gap-2 border-t border-border-muted pt-3'>
					<div className='flex flex-wrap items-center gap-2'>
						{onDecide && pending ? (
							<Button variant='neutral' size='sm' onClick={onDecide}>
								<ClipboardListIcon />
								Decide in Orders
								<span className='font-normal opacity-80'>· {pending} waiting</span>
							</Button>
						) : null}
						{onCloseConsult ? (
							<Button
								variant='outline'
								size='sm'
								onClick={() => setWaiting(onCloseConsult())}
								aria-describedby={stillWaiting.length ? `${consult.id}-close-blocked` : undefined}
							>
								<LockIcon />
								Close consult
							</Button>
						) : null}
					</div>
					{stillWaiting.length ? (
						<p id={`${consult.id}-close-blocked`} role='alert' className='text-sm text-muted-foreground'>
							Decide {stillWaiting.length === 1 ? "this suggestion" : `these ${stillWaiting.length} suggestions`} first:{" "}
							<span className='text-foreground'>{stillWaiting.map((item) => item.text).join("; ")}</span>
						</p>
					) : null}
				</div>
			) : null}
		</section>
	);
}

/** The specialist, and why they may take the consult, in words (PRD Specialty Care Access §7). */
function Specialist({ specialist }: { specialist: ConsultSpecialist }) {
	return (
		<div className='flex items-center gap-3'>
			<Avatar size='sm'>
				<AvatarFallback tone={specialist.tone}>{specialist.initials}</AvatarFallback>
			</Avatar>
			<div className='flex min-w-0 flex-col text-sm'>
				<span className='font-semibold text-foreground'>
					{specialist.name}
					<span className='font-normal text-muted-foreground'>, {specialist.specialty}</span>
				</span>
				<span className='text-muted-foreground'>{specialist.credentials.join(" · ")}</span>
			</div>
		</div>
	);
}

/** The statuses with a specialist who can be on video: accepted, in session, and delivered (a reassessment, SCA-046). */
const sessionStatuses: SpecialistConsultStatus[] = ["accepted", "in-session", "delivered"];

/**
 * The video consult with the specialist, on the card (SCA-041). Before it: **Start video consult** (a call with the
 * bedside and the specialist), **Add {name} to the call** while a video consult with the bedside is on, or **Reassess on
 * video** once a recommendation is in (SCA-046). The specialist calling: who's calling, **Decline** and **Answer**, as
 * an incoming consult request. While it's on: that it is, and **Open video consult**.
 */
function SessionControls({
	session,
	specialist,
	delivered,
}: {
	session: SpecialistConsultSession;
	specialist: ConsultSpecialist;
	delivered: boolean;
}) {
	const { state } = session;
	return (
		<AnimatePresence mode='wait' initial={false}>
			<motion.div key={state} variants={fadeVariants} initial='initial' animate='animate' exit='exit'>
				{state === "incoming" ? (
					<div role='status' className='flex flex-wrap items-center gap-3 rounded-lg bg-background-subtle p-3 text-sm'>
						<span className='flex min-w-0 flex-1 items-center gap-2 font-medium text-foreground'>
							<PhoneIcon aria-hidden='true' className='size-4 shrink-0 text-icon-muted' />
							{specialist.name} is calling
						</span>
						<span className='flex gap-2'>
							{session.onDecline ? (
								<Button variant='destructive-secondary' size='sm' onClick={session.onDecline}>
									<PhoneOffIcon />
									Decline
								</Button>
							) : null}
							{session.onAnswer ? (
								<Button variant='success' size='sm' onClick={session.onAnswer}>
									<VideoIcon />
									Answer
								</Button>
							) : null}
						</span>
					</div>
				) : state === "joining" || state === "joined" ? (
					<div className='flex flex-wrap items-center gap-3 text-sm'>
						<span role='status' className='flex min-w-0 flex-1 items-center gap-2 font-medium text-foreground'>
							<LiveDot />
							{state === "joining" ? `${specialist.name} is joining the video consult` : "In video consult"}
						</span>
						<Button variant='outline' size='sm' onClick={session.onStart}>
							<VideoIcon />
							Open video consult
						</Button>
					</div>
				) : (
					<Button variant='neutral' size='sm' onClick={session.onStart} className='self-start'>
						{session.inCall ? <UserPlusIcon /> : <VideoIcon />}
						{session.inCall ? `Add ${specialist.name} to the call` : delivered ? "Reassess on video" : "Start video consult"}
					</Button>
				)}
			</motion.div>
		</AnimatePresence>
	);
}

/** The latest step, with every step behind a toggle, so the card stays short as the consult goes on. */
function Steps({ steps }: { steps: SpecialistConsult["steps"] }) {
	const [open, setOpen] = React.useState(false);
	const listId = React.useId();
	if (steps.length === 0) return null;
	const shown = open ? steps : steps.slice(-1);
	return (
		<div className='flex flex-col gap-2'>
			<ol id={listId} aria-label='Consult steps' className='flex flex-col gap-2'>
				{shown.map((step) => (
					<LogStep key={step.id} label={step.label} at={step.at} detail={step.detail} done />
				))}
			</ol>
			{steps.length > 1 ? (
				<button
					type='button'
					aria-expanded={open}
					aria-controls={listId}
					onClick={() => setOpen((value) => !value)}
					className='self-start rounded-sm text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
				>
					{open ? "Show the latest step" : `Show all ${steps.length} steps`}
				</button>
			) : null}
		</div>
	);
}

function recommendationHeading(recommendation: ConsultRecommendation) {
	return `Recommendation ${recommendation.number} · ${formatTime(recommendation.at)}${recommendation.context ? ` · ${recommendation.context}` : ""}`;
}

/** One recommendation in full: impression, each suggestion with its kind and decision, then the disposition. */
function Recommendation({ recommendation, decidedIn }: { recommendation: ConsultRecommendation; decidedIn?: string }) {
	return (
		<article aria-label={`Recommendation ${recommendation.number}`} className='flex flex-col gap-3 rounded-lg bg-background-subtle p-3'>
			<h4 className='text-sm font-semibold text-foreground'>{recommendationHeading(recommendation)}</h4>
			<RecommendationBody recommendation={recommendation} decidedIn={decidedIn} />
		</article>
	);
}

/** `decidedIn`: an EHR-ordered consult's suggestions are decided in that EHR (SCA-015), not here. */
function RecommendationBody({ recommendation, decidedIn }: { recommendation: ConsultRecommendation; decidedIn?: string }) {
	return (
		<>
			<div className='flex flex-col gap-1 text-sm'>
				<span className='text-xs font-semibold text-muted-foreground'>Impression</span>
				<p className='text-foreground'>{recommendation.impression}</p>
			</div>
			<ul aria-label='Recommendations' className='flex flex-col gap-3'>
				{recommendation.items.map((item) => (
					<li key={item.id} className='flex flex-col gap-1 text-sm'>
						<span className='text-xs font-medium text-muted-foreground'>{kindWords[item.kind]}</span>
						<span className='text-foreground'>{item.text}</span>
						{item.kind === "follow-up" ? null : <Decision decision={item.decision} decidedIn={decidedIn} />}
					</li>
				))}
			</ul>
			{recommendation.disposition ? (
				<p className='text-sm'>
					<span className='font-semibold text-foreground'>Disposition: </span>
					<span className='text-foreground'>{recommendation.disposition}</span>
				</p>
			) : null}
		</>
	);
}

/** What the requesting clinician did with a suggestion, or that it's still theirs to decide. */
function Decision({ decision, decidedIn }: { decision?: ConsultSuggestionDecision; decidedIn?: string }) {
	if (!decision) {
		return (
			<span className='flex items-center gap-1.5 text-muted-foreground'>
				<ClockIcon aria-hidden='true' className='size-3.5 shrink-0' />
				{decidedIn ? `Decided in ${decidedIn}` : "Waiting for a decision"}
			</span>
		);
	}
	if (decision.status === "covered") {
		return (
			<span className='flex items-center gap-1.5 text-muted-foreground'>
				<CircleCheckIcon aria-hidden='true' className='size-3.5 shrink-0' />
				{decision.note}
			</span>
		);
	}
	const words = { accepted: "Accepted", modified: "Modified", declined: "Declined" }[decision.status];
	const Icon = decision.status === "declined" ? CircleXIcon : decision.status === "modified" ? PencilIcon : CircleCheckIcon;
	return (
		<span className={cn("flex items-start gap-1.5", decision.status === "declined" ? "text-muted-foreground" : "text-success-ink")}>
			<Icon aria-hidden='true' className='mt-0.5 size-3.5 shrink-0' />
			<span>
				{words} by {decision.by} · {formatTime(decision.at)}
				{decision.note ? <span className='text-muted-foreground'>: {decision.note}</span> : null}
			</span>
		</span>
	);
}

/** An earlier recommendation, folded under the newest one with its decisions (SCA-055). */
function FoldedRecommendation({ recommendation, decidedIn }: { recommendation: ConsultRecommendation; decidedIn?: string }) {
	const [open, setOpen] = React.useState(false);
	const bodyId = React.useId();
	return (
		<article aria-label={`Recommendation ${recommendation.number}`} className='flex flex-col rounded-lg border border-border'>
			<h4>
				<button
					type='button'
					aria-expanded={open}
					aria-controls={bodyId}
					onClick={() => setOpen((value) => !value)}
					className='group/fold flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
				>
					<ChevronRightIcon
						aria-hidden='true'
						className={cn("size-4 shrink-0 text-icon-subtle transition-transform group-hover/fold:text-icon", open && "rotate-90")}
					/>
					{recommendationHeading(recommendation)}
				</button>
			</h4>
			<AnimatePresence initial={false}>
				{open ? (
					<Expand key='body'>
						<div id={bodyId} className='flex flex-col gap-3 px-3 pb-3'>
							<RecommendationBody recommendation={recommendation} decidedIn={decidedIn} />
						</div>
					</Expand>
				) : null}
			</AnimatePresence>
		</article>
	);
}

export {
	ConsultQuestion,
	kindWords as consultKindWords,
	noQuestionWords,
	consultPendingDecisions,
	SpecialistConsultCard,
	urgencyWords as consultUrgencyWords,
	statusWords as consultStatusWords,
	type ConsultRecommendation,
	type ConsultRecommendationItem,
	type ConsultSpecialist,
	type ConsultSuggestionDecision,
	type SpecialistConsult,
	type SpecialistConsultSession,
	type SpecialistConsultStatus,
	type SpecialistConsultUrgency,
};
