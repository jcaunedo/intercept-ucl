import * as React from "react";
import { ArrowUpRightIcon, CheckIcon, ClockIcon, XIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Badge } from "@/components/data-display/badge";
import { escalationUrgencies } from "@/components/feedback/alert-toast";
import { FieldError } from "@/components/forms/field";
import { Label } from "@/components/forms/label";
import { RadioGroup, RadioGroupItem } from "@/components/forms/radio-group";
import { fadeVariants, revealVariants, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { useCurrentUser } from "../current-user";
import { escalationPersonName, NoteField, RowForm } from "../monitoring/triage-queue";
import { formatTime } from "../patient-details/section-parts";
import { answerEscalation, useEscalationOnScreen, useEscalationRequest, type EscalationRequest } from "./escalation-store";

// The receiver's answer to an escalation (PRD Escalation ESC-014): where it stands, Accept and Decline, and why they
// can't take it. The alert modal and the Alerts panel show them on the alert (`useAlertLifecycle`); an escalation with no
// alert shows them in a card of its own (`EscalationRequestCard`).

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

// Why the receiver can't take it. Their own words go in `otherReason`'s field.
const declineReasons = ["With another patient", "Outside my role", "Off shift"];
const otherReason = "Something else";

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

/** Whether the signed-in clinician is the one who has to answer, and hasn't yet. */
function useAskedToAnswer(request?: EscalationRequest) {
	const user = useCurrentUser();
	return Boolean(request && !request.answer && user && request.person.name === user.name);
}

/** Where an escalation stands: waiting, accepted or declined, who said so and when. */
function EscalationStanding({ request, className }: { request: EscalationRequest; className?: string }) {
	const { prefersReducedMotion } = useMotionPreference();
	const user = useCurrentUser();
	const { answer } = request;
	const own = user?.name === request.person.name;
	const who = own ? "You" : escalationPersonName(request.person);
	const Icon = answer ? (answer.accepted ? CheckIcon : XIcon) : ClockIcon;
	const text = answer
		? [
				answer.accepted ? `${who} accepted` : `${who} declined${answer.reason ? `: ${answer.reason}` : ""}`,
				formatTime(answer.at),
			].join(" · ")
		: own
			? "Waiting for your answer"
			: `Waiting for ${who} to answer`;
	return (
		<motion.p
			key={text}
			variants={prefersReducedMotion ? fadeVariants : revealVariants}
			initial={answer ? "initial" : false}
			animate='animate'
			className={cn("flex items-start gap-1.5", className)}
		>
			{/* A box one line tall, so the icon stays on the first line when the words wrap. */}
			<span className='flex h-[1lh] shrink-0 items-center'>
				<Icon aria-hidden='true' className='size-3' />
			</span>
			<span>{text}</span>
		</motion.p>
	);
}

/** Decline and Accept, in the place of an alert's own buttons until the receiver answers. */
function EscalationAnswerButtons({
	request,
	declining,
	onDecliningChange,
}: {
	request: EscalationRequest;
	/** The form that asks why is open. */
	declining: boolean;
	onDecliningChange: (declining: boolean) => void;
}) {
	return (
		<>
			<Button
				variant='outline'
				size='sm'
				aria-expanded={declining}
				onClick={() => onDecliningChange(!declining)}
				className='flex-1 aria-expanded:bg-accent'
			>
				<XIcon />
				Decline
			</Button>
			<Button size='sm' onClick={() => answerEscalation(request.id, { accepted: true })} className='flex-1'>
				<CheckIcon />
				Accept
			</Button>
		</>
	);
}

/** Why the receiver can't take it. Nothing is sent without a reason: the sender has to know who to ask next. */
function DeclineEscalationForm({ request, onClose }: { request: EscalationRequest; onClose: () => void }) {
	const id = React.useId();
	const [reason, setReason] = React.useState<string>();
	const [words, setWords] = React.useState("");
	// The error waits for the first try, then clears once there's a reason (as the Escalate form, ESC-011).
	const [tried, setTried] = React.useState(false);
	const given = reason === otherReason ? words.trim() : reason;
	const missing = tried && !given;
	const groupRef = React.useRef<HTMLFieldSetElement>(null);
	return (
		<RowForm
			submitLabel='Decline'
			onCancel={onClose}
			onSubmit={() => {
				setTried(true);
				if (given) {
					answerEscalation(request.id, { accepted: false, reason: given });
					onClose();
				} else groupRef.current?.querySelector<HTMLElement>(reason ? "textarea" : "[role=radio]")?.focus();
			}}
		>
			<fieldset ref={groupRef} aria-describedby={missing ? `${id}-error` : undefined} className='flex flex-col gap-3'>
				<legend className='mb-2 text-xs font-semibold text-muted-foreground'>Why can't you take it? (required)</legend>
				<RadioGroup value={reason} onValueChange={setReason} className='grid gap-2'>
					{[...declineReasons, otherReason].map((option, index) => (
						<div key={option} className='flex items-center gap-2'>
							<RadioGroupItem id={`${id}-${index}`} value={option} />
							<Label htmlFor={`${id}-${index}`} className='font-normal'>
								{option}
							</Label>
						</div>
					))}
				</RadioGroup>
				{reason === otherReason ? <NoteField id={`${id}-words`} label='Your reason' value={words} onChange={setWords} /> : null}
				{missing ? (
					<FieldError id={`${id}-error`}>{reason === otherReason ? "Write your reason." : "Choose a reason."}</FieldError>
				) : null}
			</fieldset>
		</RowForm>
	);
}

/* -------------------------------------------------------------------------- */
/* With no alert to show it on                                                */
/* -------------------------------------------------------------------------- */

/** An escalation in a card of its own: who sent it, why, the values when sent, where it stands, and the answer. */
function EscalationRequestCard({
	requestId,
	defaultDeclining = false,
	className,
}: {
	requestId: string;
	/** Opens asking why: Decline pressed in the toast. */
	defaultDeclining?: boolean;
	className?: string;
}) {
	const request = useEscalationRequest(requestId);
	const asked = useAskedToAnswer(request);
	const [declining, setDeclining] = React.useState(defaultDeclining);
	const id = React.useId();
	useEscalationOnScreen(request?.id);
	const user = useCurrentUser();
	if (!request) return null;
	const urgency = escalationUrgencies[request.urgency];
	const to = user?.name === request.person.name ? "you" : request.to;
	return (
		<section
			aria-labelledby={`${id}-title`}
			className={cn("flex min-w-0 flex-col gap-3 rounded-xl border border-border bg-background-subtle p-4 text-sm text-foreground", className)}
		>
			<div className='flex items-start justify-between gap-3'>
				<h3 id={`${id}-title`} className='flex items-start gap-1.5 font-semibold'>
					<span className='flex h-[1lh] shrink-0 items-center'>
						<ArrowUpRightIcon aria-hidden='true' className='size-3' />
					</span>
					{`Escalated to ${to} by ${user?.name === request.by.name ? "you" : request.by.name} · ${formatTime(request.at)}`}
				</h3>
				<Badge variant={urgency.variant} size='xxs' className='shrink-0'>
					{urgency.label}
				</Badge>
			</div>
			{request.alerts.length ? <p>{request.alerts.map((alert) => alert.title).join(" · ")}</p> : null}
			{request.note ? <p>“{request.note}”</p> : null}
			{request.snapshot.length ? (
				<div>
					<p id={`${id}-values`} className='text-muted-foreground'>
						Values when sent
					</p>
					<ul aria-labelledby={`${id}-values`} className='tabular-nums'>
						{request.snapshot.map((line) => (
							<li key={line}>{line}</li>
						))}
					</ul>
				</div>
			) : null}
			<div role='status'>
				<EscalationStanding request={request} />
			</div>
			{asked ? (
				<div className='flex gap-2'>
					<EscalationAnswerButtons request={request} declining={declining} onDecliningChange={setDeclining} />
				</div>
			) : null}
			<AnimatePresence initial={false}>
				{asked && declining ? <DeclineEscalationForm key='decline' request={request} onClose={() => setDeclining(false)} /> : null}
			</AnimatePresence>
		</section>
	);
}

export { DeclineEscalationForm, EscalationAnswerButtons, EscalationRequestCard, EscalationStanding, useAskedToAnswer };
