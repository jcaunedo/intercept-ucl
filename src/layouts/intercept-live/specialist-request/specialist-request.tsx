import * as React from "react";
import { CheckIcon, ChevronRightIcon, ChevronsUpIcon, ShieldCheckIcon, TriangleAlertIcon } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from "@/components/data-display/avatar";
import { Badge } from "@/components/data-display/badge";
import { Checkbox } from "@/components/forms/checkbox";
import { Label } from "@/components/forms/label";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { RadioGroup, RadioGroupItem } from "@/components/forms/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/forms/select";
import { Textarea } from "@/components/forms/textarea";
import { AiSparkleIcon } from "@/components/icons/ai-sparkle-icon";
import { useCurrentSecond } from "@/lib/hooks/use-current-second";
import { layoutSpring, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { Expand } from "../alert-panel/care-pathway";
import { LogStep } from "../alert-panel/overflow";
import { ConsultQuestion, consultStatusWords, type SpecialistConsultUrgency } from "../alert-panel/specialist-consult";
import { StatusBadgeTooltip } from "../shared/status-badge-tooltip";
import {
	availabilityWords,
	broadcastTo,
	eligibleSpecialties,
	emergentHeadStart,
	rankSpecialists,
	responseThresholds,
	type NetworkSpecialist,
	type RankedSpecialist,
	type SpecialistNetwork,
} from "./specialist-ranking";

// The request form with the ranked list of specialists (PRD Specialty Care Access §4.1, §4.2): the clinician names the
// specialty, the urgency and the question, checks what the specialist will see, and sees the eligible specialists
// ranked for that urgency, each with the facts behind their place, while filling it in. Who gets the request depends
// on the urgency (routing, SCA-023): Emergent goes to every specialist available now at once, one of them optionally
// first; Urgent and Routine go to the one the clinician picks, the recommended one to start with. After Send request,
// the same panel follows the request until a specialist accepts (SCA-024). Nothing is sent before Send request, and the
// form never waits on the care: the pathway keeps running (SCA-016).

/* -------------------------------------------------------------------------- */
/* Data shapes                                                                */
/* -------------------------------------------------------------------------- */

/** One part of the consult packet the specialist sees once they accept (SCA-013, SCA-030). */
type PacketPart = { id: string; label: string; detail?: string };

/** What Intercept Live drafts from the chart (SCA-080); the clinician edits all of it. */
type SpecialistRequestDraft = {
	specialty?: string;
	urgency?: SpecialistConsultUrgency;
	question?: string;
	/** The question was drafted by Intercept, not the clinician: say so. */
	drafted?: boolean;
	packet?: PacketPart[];
};

/** The patient the request is for, as on their page. */
type SpecialistRequestPatient = {
	id: string;
	name: string;
	hospital: string;
	location?: string;
	/** For the specialist's offer and packet (SCA-030, SCA-031): the offer shows age and sex only, the packet the rest. */
	age?: number | string;
	sex?: string;
	mrn?: string;
};

/** What Send request sends. */
type SentSpecialistRequest = {
	specialty: string;
	urgency: SpecialistConsultUrgency;
	question: string;
	packet: PacketPart[];
	/** Who gets the offer, in the ranked order: every specialist available now (Emergent), or the one picked. */
	recipients: string[];
	/** Emergent: the one who gets it first, `emergentHeadStart` seconds before the others. */
	prioritized?: string;
	/** When it was sent, in ms. */
	sentAt: number;
};

/** Where one specialist's offer is (§5, Matched). */
type SpecialistOfferState = {
	status: "offered" | "declined" | "withdrawn" | "accepted";
	/** When it got there, in ms. */
	at?: number;
	/** A decline's reason: "In another consult". */
	reason?: string;
};

/** How the request is going, from the consult service. Without it, every recipient's offer reads as sent. */
type SpecialistRequestProgress = {
	offers: Record<string, SpecialistOfferState>;
	/** Escalation steps as they happen (SCA-026): "Offered to on-call neurologists". */
	escalation?: { label: string; at: number; detail?: string }[];
	/** Nobody eligible accepted in time (§5, No specialist available). */
	noneAvailable?: boolean;
	/** The clinician cancelled it (SCA-063): why, and when in ms. Kept with the request, so it reads cancelled when reopened. */
	cancelled?: { reason: string; at: number };
	/** The specialist who accepted started the video consult (SCA-041): their call rings on the patient's page. */
	call?: { at: number };
};

/** Plays a sent request's answers through `update`; returns a function that stops it (the consult service). */
type RespondToSpecialistRequest = (
	request: SentSpecialistRequest,
	update: (change: (current: SpecialistRequestProgress) => SpecialistRequestProgress) => void,
) => () => void;

type SpecialistRequestProps = {
	patient: SpecialistRequestPatient;
	network: SpecialistNetwork;
	draft?: SpecialistRequestDraft;
	/** How the sent request is going (the consult service; a story's simulation). */
	progress?: SpecialistRequestProgress;
	/** Send request: the request, once, for the consult service. */
	onSend?: (request: SentSpecialistRequest) => void;
	/** The clinician cancelled before anyone accepted (SCA-063), with why. */
	onCancelRequest?: (reason: string) => void;
	/**
	 * Cancel before sending, Done once it's accepted or cancelled (`finished`), or Close while it waits (not finished:
	 * the request goes on, and its panel shows it again when reopened).
	 */
	onDone?: (finished: boolean) => void;
	/**
	 * The sent request, when the panel around keeps it (so it outlives the panel closing); with `onRequestChange`. Without
	 * them, the form keeps it itself.
	 */
	request?: SentSpecialistRequest;
	onRequestChange?: (request: SentSpecialistRequest | undefined) => void;
	/** No specialist available: Start a transfer (SCA-026). Shown with it. */
	onStartTransfer?: () => void;
	className?: string;
};

/* -------------------------------------------------------------------------- */
/* Words                                                                      */
/* -------------------------------------------------------------------------- */

const urgencies: {
	id: SpecialistConsultUrgency;
	label: string;
	hint: string;
}[] = [
	{ id: "emergent", label: "Emergent", hint: "Minutes" },
	{ id: "urgent", label: "Urgent", hint: "Within the hour" },
	{ id: "routine", label: "Routine", hint: "Today" },
];

/** "neurologist" / "neurologists" for a specialty, for "Send to 3 neurologists". */
function practitioner(specialty: string, count = 1) {
	if (!specialty) return count === 1 ? "specialist" : "specialists";
	const one =
		{
			Neurology: "neurologist",
			Cardiology: "cardiologist",
			Psychiatry: "psychiatrist",
			Endocrinology: "endocrinologist",
			Nephrology: "nephrologist",
		}[specialty] ?? `${specialty.toLowerCase()} specialist`;
	return count === 1 ? one : `${one}s`;
}

const cancelReasons = ["No longer needed", "Wrong specialty", "Patient transferred", "Asked another way"];

/** "0:38", "12:05". */
function formatElapsed(ms: number) {
	const seconds = Math.max(0, Math.floor(ms / 1000));
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** The specialist's presence dot: available, busy (in a consult) or off, as every avatar's (AvatarBadge). */
const presenceOf = (specialist: NetworkSpecialist) =>
	specialist.availability.kind === "now" ? "online" : specialist.availability.kind === "busy" ? "away" : "offline";

/* -------------------------------------------------------------------------- */
/* SpecialistRequest                                                          */
/* -------------------------------------------------------------------------- */

/**
 * The request form and, once sent, the request's progress, filling the panel it's in: a scrolling body over a footer
 * with the one action. Picks up the draft (specialty, urgency, question, packet) and keeps the clinician's edits.
 */
function SpecialistRequest({
	patient,
	network,
	draft,
	progress,
	onSend,
	onCancelRequest,
	onDone,
	onStartTransfer,
	request,
	onRequestChange,
	className,
}: SpecialistRequestProps) {
	const [ownSent, setOwnSent] = React.useState<SentSpecialistRequest>();
	const sent = onRequestChange ? request : ownSent;
	const setSent = (next: SentSpecialistRequest | undefined) => (onRequestChange ? onRequestChange(next) : setOwnSent(next));
	// The form keeps its fields when the clinician goes back to change the urgency after nobody accepted.
	const [form, setForm] = React.useState(() => ({
		specialty: draft?.specialty ?? "",
		urgency: draft?.urgency ?? ("urgent" as SpecialistConsultUrgency),
		question: draft?.question ?? "",
		edited: false,
		packet: new Set((draft?.packet ?? defaultPacket).map((part) => part.id)),
	}));
	const hospital = network.hospitals.find((item) => item.name === patient.hospital);

	const send = (request: SentSpecialistRequest) => {
		setSent(request);
		onSend?.(request);
	};

	return (
		<div className={cn("flex min-h-0 flex-1 flex-col", className)}>
			{!hospital ? (
				<div className='flex flex-col gap-2 p-6 text-sm'>
					<p className='font-semibold text-foreground'>{patient.hospital} isn't in Intercept's specialist network yet</p>
					<p className='text-muted-foreground'>Ask Intercept's operations team to add it.</p>
				</div>
			) : sent ? (
				<SentRequest
					request={sent}
					patient={patient}
					network={network}
					progress={progress}
					onCancelRequest={onCancelRequest}
					onDone={onDone}
					onTryAgain={() => send({ ...sent, sentAt: Date.now() })}
					onChangeUrgency={() => setSent(undefined)}
					onStartTransfer={onStartTransfer}
				/>
			) : (
				<RequestForm
					patient={patient}
					network={network}
					hospital={hospital}
					packet={draft?.packet ?? defaultPacket}
					drafted={Boolean(draft?.drafted)}
					form={form}
					onFormChange={setForm}
					onSend={send}
					onCancel={onDone ? () => onDone(true) : undefined}
				/>
			)}
		</div>
	);
}

/** The packet's usual parts, when Intercept has no draft for the patient. */
const defaultPacket: PacketPart[] = [
	{ id: "vitals", label: "Latest vitals and their trend" },
	{ id: "labs", label: "Labs" },
	{ id: "medications", label: "Medications and allergies" },
	{ id: "imaging", label: "Imaging" },
	{ id: "notes", label: "Recent notes" },
];

type FormState = {
	specialty: string;
	urgency: SpecialistConsultUrgency;
	question: string;
	edited: boolean;
	packet: Set<string>;
};

/* -------------------------------------------------------------------------- */
/* The form                                                                   */
/* -------------------------------------------------------------------------- */

function RequestForm({
	patient,
	network,
	hospital,
	packet,
	drafted,
	form,
	onFormChange,
	onSend,
	onCancel,
}: {
	patient: SpecialistRequestPatient;
	network: SpecialistNetwork;
	hospital: SpecialistNetwork["hospitals"][number];
	packet: PacketPart[];
	drafted: boolean;
	form: FormState;
	onFormChange: React.Dispatch<React.SetStateAction<FormState>>;
	onSend: (request: SentSpecialistRequest) => void;
	onCancel?: () => void;
}) {
	const ids = React.useId();
	const specialties = eligibleSpecialties(network, hospital);
	const specialty = specialties.some((item) => item.specialty === form.specialty) ? form.specialty : "";
	const { urgency } = form;
	const { ranked, ineligible } = specialty
		? rankSpecialists({
				network,
				hospital,
				specialty,
				urgency,
				patientId: patient.id,
			})
		: { ranked: [], ineligible: [] };
	const broadcast = broadcastTo(ranked);

	// Urgent and Routine: the one picked, the recommended one until the clinician picks another (SCA-023).
	const [picked, setPicked] = React.useState<string>();
	const chosen = ranked.some((item) => item.specialist.id === picked) ? picked : ranked[0]?.specialist.id;
	// Emergent: the one who gets it first, if any; only someone the broadcast reaches.
	const [prioritized, setPrioritized] = React.useState<string>();
	const first = broadcast.some((item) => item.specialist.id === prioritized) ? prioritized : undefined;

	const recipients = urgency === "emergent" ? broadcast.map((item) => item.specialist.id) : chosen ? [chosen] : [];
	const question = form.question.trim();
	// The question is optional for Emergent (Dec 10, 2026, user's call; SCA-013): in a stroke code, typing shouldn't hold
	// the request up, and the specialty, urgency and packet say enough. Urgent and Routine need it.
	const questionRequired = urgency !== "emergent";
	const blocked = !specialty
		? "Choose a specialty first."
		: !question && questionRequired
			? "Write the question first."
			: recipients.length === 0
				? null
				: undefined;
	const nameOf = (id?: string) => ranked.find((item) => item.specialist.id === id)?.specialist.name ?? "";

	const send = () => {
		if (!specialty || (!question && questionRequired) || recipients.length === 0) return;
		onSend({
			specialty,
			urgency,
			question,
			packet: packet.filter((part) => form.packet.has(part.id)),
			recipients: first ? [first, ...recipients.filter((id) => id !== first)] : recipients,
			prioritized: urgency === "emergent" ? first : undefined,
			sentAt: Date.now(),
		});
	};

	const sendLabel = !specialty
		? "Send request"
		: urgency === "emergent"
			? `Send to ${broadcast.length} ${practitioner(specialty, broadcast.length)}`
			: chosen
				? `Send to ${nameOf(chosen)}`
				: "Send request";

	return (
		<>
			<div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6'>
				{/* No patient and hospital line on top (Dec 10, 2026, user's call): the page already names the patient, and the
				    list says why each specialist can take it ("Licensed in Nebraska · Privileged at Chadron Memorial"). */}
				<div className='flex flex-col gap-2'>
					<Label htmlFor={`${ids}-specialty`}>Specialty</Label>
					<Select value={specialty} onValueChange={(value) => onFormChange((current) => ({ ...current, specialty: value }))}>
						<SelectTrigger id={`${ids}-specialty`} className='w-full'>
							<SelectValue placeholder='Choose a specialty' />
						</SelectTrigger>
						<SelectContent position='popper'>
							{specialties.map((item) => (
								<SelectItem key={item.specialty} value={item.specialty}>
									{item.specialty}
									<span className='text-muted-foreground'> · {item.eligible} eligible</span>
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>

				{/* The question right after the specialty, before urgency and who gets it (Dec 10, 2026, user's call). */}
				<div className='flex flex-col gap-2'>
					<Label htmlFor={`${ids}-question`}>
						Question for the specialist
						{questionRequired ? null : <span className='font-normal text-muted-foreground'>Optional for Emergent</span>}
					</Label>
					<Textarea
						id={`${ids}-question`}
						value={form.question}
						onChange={(event) =>
							onFormChange((current) => ({
								...current,
								question: event.target.value,
								edited: true,
							}))
						}
						placeholder='What do you need them to answer?'
						rows={5}
						aria-describedby={drafted ? `${ids}-drafted` : undefined}
					/>
					{drafted ? (
						<p id={`${ids}-drafted`} className='flex items-center gap-1.5 text-xs text-muted-foreground'>
							<AiSparkleIcon aria-hidden='true' className='size-3.5 shrink-0' />
							{form.edited
								? "Drafted by Intercept from the chart, edited by you."
								: "Drafted by Intercept from the chart. Edit it before sending."}
						</p>
					) : null}
				</div>

				<fieldset className='flex flex-col gap-2'>
					<legend className='mb-2 text-sm font-medium text-foreground'>Urgency</legend>
					<RadioGroup
						value={urgency}
						onValueChange={(value) =>
							onFormChange((current) => ({
								...current,
								urgency: value as SpecialistConsultUrgency,
							}))
						}
						className='grid grid-cols-3 gap-2'
					>
						{/* The tile is the radio, no dot (Dec 10, 2026, user's call): the picked one has the dark border and the fill.
						    Named by the urgency, its hint read as its description. */}
						{urgencies.map((item) => (
							<RadioGroupPrimitive.Item
								key={item.id}
								value={item.id}
								aria-labelledby={`${ids}-urgency-${item.id}`}
								aria-describedby={`${ids}-urgency-${item.id}-hint`}
								className='flex cursor-pointer flex-col items-start gap-0.5 rounded-lg border border-border-defined p-3 text-left text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:border-foreground data-[state=checked]:bg-accent'
							>
								<span id={`${ids}-urgency-${item.id}`} className='font-semibold text-foreground'>
									{item.label}
								</span>
								<span id={`${ids}-urgency-${item.id}-hint`} className='text-xs text-muted-foreground'>
									{item.hint}
								</span>
							</RadioGroupPrimitive.Item>
						))}
					</RadioGroup>
					{/* How it's routed, in words, so the clinician knows who gets it before sending (SCA-023). */}
					<p className='text-sm text-muted-foreground'>
						{urgency === "emergent"
							? `Goes to every ${practitioner(specialty || "")} available now at once. The first to accept takes it; the others' requests are withdrawn.`
							: `Goes to the one you choose. If they don't answer in ${responseThresholds[urgency] / 60} min, it moves to the next in the list.`}
					</p>
				</fieldset>

				{specialty ? (
					<SpecialistList
						specialty={specialty}
						urgency={urgency}
						ranked={ranked}
						broadcast={broadcast}
						ineligible={ineligible}
						hospitalName={hospital.name}
						chosen={chosen}
						onChoose={setPicked}
						prioritized={first}
						onPrioritize={setPrioritized}
					/>
				) : null}

				<fieldset className='flex flex-col gap-3'>
					<legend className='mb-1 text-sm font-medium text-foreground'>What the specialist sees</legend>
					<p className='-mt-1 text-sm text-muted-foreground'>
						Once they accept. Before that, only the question, the urgency and the hospital.
					</p>
					{/* The checkboxes close together, as one list (Dec 10, 2026, user's call); 12px from the line above. */}
					<div className='flex flex-col gap-1.5'>
						{packet.map((part) => (
							<div key={part.id} className='flex items-start gap-2'>
								<Checkbox
									id={`${ids}-packet-${part.id}`}
									checked={form.packet.has(part.id)}
									onCheckedChange={(checked) =>
										onFormChange((current) => {
											const next = new Set(current.packet);
											if (checked) next.add(part.id);
											else next.delete(part.id);
											return { ...current, packet: next };
										})
									}
									className='mt-0.5'
								/>
								<Label htmlFor={`${ids}-packet-${part.id}`} className='flex flex-col items-start gap-0 font-normal'>
									<span className='font-medium text-foreground'>{part.label}</span>
									{part.detail ? <span className='text-muted-foreground'>{part.detail}</span> : null}
								</Label>
							</div>
						))}
					</div>
				</fieldset>
			</div>

			<div className='flex shrink-0 flex-col gap-3 p-4'>
				{urgency === "emergent" && first ? (
					<p className='text-sm text-muted-foreground'>
						<span className='font-medium text-foreground'>{nameOf(first)}</span> gets it first;{" "}
						{broadcast.length - 1 === 1 ? "the other gets it" : `the other ${broadcast.length - 1} get it`} {emergentHeadStart} s later.
					</p>
				) : null}
				{blocked ? <p className='text-sm text-muted-foreground'>{blocked}</p> : null}
				<div className='flex items-center justify-end gap-2'>
					{onCancel ? (
						<Button variant='ghost' onClick={onCancel}>
							Cancel
						</Button>
					) : null}
					<Button onClick={send} disabled={blocked !== undefined}>
						{sendLabel}
					</Button>
				</div>
			</div>
		</>
	);
}

/* -------------------------------------------------------------------------- */
/* The ranked list                                                            */
/* -------------------------------------------------------------------------- */

/**
 * The eligible specialists in their ranked order (SCA-021), the recommended one marked so the order is never the only
 * sign (PRD §7), then who isn't eligible and why, folded (SCA-022). Emergent splits them into who the request reaches
 * now and who it doesn't; Urgent and Routine are one list to pick from. Changing the urgency reorders the list.
 */
function SpecialistList({
	specialty,
	urgency,
	ranked,
	broadcast,
	ineligible,
	hospitalName,
	chosen,
	onChoose,
	prioritized,
	onPrioritize,
}: {
	specialty: string;
	urgency: SpecialistConsultUrgency;
	ranked: RankedSpecialist[];
	broadcast: RankedSpecialist[];
	ineligible: ReturnType<typeof rankSpecialists>["ineligible"];
	hospitalName: string;
	chosen?: string;
	onChoose: (id: string) => void;
	prioritized?: string;
	onPrioritize: (id?: string) => void;
}) {
	const ids = React.useId();
	const [showIneligible, setShowIneligible] = React.useState(false);
	const recommendedId = (urgency === "emergent" ? broadcast[0] : ranked[0])?.specialist.id;
	const later = ranked.filter((item) => !broadcast.includes(item));

	return (
		<section aria-labelledby={`${ids}-heading`} className='flex flex-col gap-3'>
			<div className='flex flex-col gap-1'>
				<h3 id={`${ids}-heading`} className='text-base font-semibold text-foreground'>
					Eligible {practitioner(specialty, 2)}
					<span className='font-normal text-muted-foreground'> · {ranked.length}</span>
				</h3>
				<p className='text-sm text-muted-foreground'>
					{urgency === "emergent"
						? "Ranked by who can be with you soonest."
						: urgency === "urgent"
							? "Ranked by availability, response time and who knows the patient or hospital."
							: "Ranked by who knows the patient, the hospital's preference, then availability."}{" "}
					You can choose anyone eligible.
				</p>
			</div>

			{ranked.length === 0 ? (
				<p className='rounded-lg bg-background-subtle p-3 text-sm text-foreground'>
					No {practitioner(specialty)} is available for {hospitalName} right now.
				</p>
			) : urgency === "emergent" ? (
				<LayoutGroup>
					{broadcast.length === 0 ? (
						<p className='flex items-start gap-2 rounded-lg bg-background-subtle p-3 text-sm text-foreground'>
							<TriangleAlertIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-icon-muted' />
							No {practitioner(specialty)} is available now. Change the urgency to choose one who's busy or off.
						</p>
					) : (
						<>
							<h4 className='text-sm font-medium text-muted-foreground'>Gets the request now · {broadcast.length}</h4>
							<ul className='flex flex-col gap-2'>
								{broadcast.map((item) => (
									<SpecialistCard
										key={item.specialist.id}
										item={item}
										hospitalName={hospitalName}
										recommended={item.specialist.id === recommendedId}
										action={
											<Button
												variant='outline'
												size='xs'
												aria-pressed={prioritized === item.specialist.id}
												aria-label={`${prioritized === item.specialist.id ? "Prioritized" : "Prioritize"} ${item.specialist.name}`}
												onClick={() => onPrioritize(prioritized === item.specialist.id ? undefined : item.specialist.id)}
												className='aria-pressed:border-foreground aria-pressed:bg-accent'
											>
												<ChevronsUpIcon aria-hidden='true' />
												{prioritized === item.specialist.id ? "First" : "Prioritize"}
											</Button>
										}
									/>
								))}
							</ul>
						</>
					)}
					{later.length > 0 ? (
						<>
							<h4 className='mt-2 text-sm font-medium text-muted-foreground'>Not available now · {later.length}</h4>
							<ul className='flex flex-col gap-2'>
								{later.map((item) => (
									<SpecialistCard key={item.specialist.id} item={item} hospitalName={hospitalName} />
								))}
							</ul>
						</>
					) : null}
				</LayoutGroup>
			) : (
				<RadioGroup value={chosen} onValueChange={onChoose} aria-labelledby={`${ids}-heading`} className='flex flex-col gap-2'>
					<LayoutGroup>
						{ranked.map((item) => (
							<SpecialistCard
								key={item.specialist.id}
								item={item}
								hospitalName={hospitalName}
								recommended={item.specialist.id === recommendedId}
								radioId={`${ids}-${item.specialist.id}`}
							/>
						))}
					</LayoutGroup>
				</RadioGroup>
			)}

			{ineligible.length > 0 ? (
				<div className='flex flex-col gap-2'>
					<button
						type='button'
						aria-expanded={showIneligible}
						aria-controls={`${ids}-ineligible`}
						onClick={() => setShowIneligible((value) => !value)}
						className='group/fold flex items-center gap-1.5 self-start rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
					>
						<ChevronRightIcon aria-hidden='true' className={cn("size-4 shrink-0 transition-transform", showIneligible && "rotate-90")} />
						{ineligible.length} {practitioner(specialty, ineligible.length)} not eligible
					</button>
					<AnimatePresence initial={false}>
						{showIneligible ? (
							<Expand key='ineligible'>
								<ul id={`${ids}-ineligible`} className='flex flex-col gap-2 pl-5.5'>
									{ineligible.map(({ specialist, reasons }) => (
										<li key={specialist.id} className='flex flex-col text-sm'>
											<span className='font-medium text-foreground'>{specialist.name}</span>
											<span className='text-muted-foreground'>{reasons.join(" · ")}</span>
										</li>
									))}
								</ul>
							</Expand>
						) : null}
					</AnimatePresence>
				</div>
			) : null}
		</section>
	);
}

/**
 * One specialist: avatar with their presence dot, name, specialty and board certification, availability, up to three
 * reasons for their place (facts, never a score; SCA-027), their eligibility in words, and "Outside {hospital}'s
 * agreements" when it applies (SCA-029). With `radioId`, the whole card is a radio to pick them, with no dot: the
 * picked card has the dark border and the fill, as the urgency tiles. It moves to its new place when the urgency reorders
 * the list.
 */
function SpecialistCard({
	item,
	hospitalName,
	recommended = false,
	radioId,
	action,
}: {
	item: RankedSpecialist;
	hospitalName: string;
	recommended?: boolean;
	radioId?: string;
	action?: React.ReactNode;
}) {
	const { resolve } = useMotionPreference();
	const { specialist, reasons, eligibility, inAgreement } = item;
	// Who they are on top, beside the avatar; why they're here and that they're eligible under it, from the card's edge
	// (Dec 10, 2026, user's call: not indented under the name).
	const body = (
		<>
			<div className='flex items-start gap-3'>
				<Avatar size='md' className='shrink-0'>
					{specialist.photo ? <AvatarImage src={specialist.photo} alt='' /> : null}
					<AvatarFallback tone={specialist.tone}>{specialist.initials}</AvatarFallback>
					<AvatarBadge presence={presenceOf(specialist)} />
				</Avatar>
				<div className='flex min-w-0 flex-1 flex-col text-sm'>
					<span className='flex flex-wrap items-center gap-x-2 gap-y-1'>
						<span className='font-semibold text-foreground'>{specialist.name}</span>
						{recommended ? (
							<Badge variant='blue' size='xxs'>
								Recommended
							</Badge>
						) : null}
					</span>
					<span className='font-normal text-muted-foreground'>{specialist.subspecialty ?? specialist.specialty} · Board-certified</span>
					<span className={cn("font-normal", specialist.availability.kind === "now" ? "text-success-ink" : "text-muted-foreground")}>
						{availabilityWords(specialist.availability)}
					</span>
				</div>
			</div>
			<div className='flex min-w-0 flex-col gap-1.5 text-sm'>
				{reasons.length > 0 ? (
					<ul aria-label='Why they are here' className='flex flex-col gap-0.5 font-normal text-foreground'>
						{reasons.map((reason) => (
							<li key={reason} className='flex items-start gap-1.5'>
								<CheckIcon aria-hidden='true' className='mt-0.5 size-3.5 shrink-0 text-icon-muted' />
								{reason}
							</li>
						))}
					</ul>
				) : null}
				<span className='flex items-start gap-1.5 text-xs font-normal text-muted-foreground'>
					<ShieldCheckIcon aria-hidden='true' className='mt-px size-3.5 shrink-0' />
					{eligibility.join(" · ")}
				</span>
				{inAgreement ? null : (
					<Badge variant='outline' size='xxs' className='self-start'>
						Outside {hospitalName}'s agreements
					</Badge>
				)}
				{action ? <div className='pt-1'>{action}</div> : null}
			</div>
		</>
	);
	// Stretched: a radio card is a Label, which centers its children.
	const card = "flex flex-col items-stretch gap-2 rounded-lg border border-border-defined p-3";
	// A radio card sits in the RadioGroup (a div); the others in a list.
	const Item = radioId ? motion.div : motion.li;
	return (
		<Item layout='position' transition={resolve(layoutSpring)}>
			{radioId ? (
				// The card is the radio, no dot (Dec 10, 2026, user's call), as the urgency tiles: the radio stays for keyboards and
				// screen readers, hidden, and the card shows its state (the dark border and the fill) and its focus.
				<Label
					htmlFor={radioId}
					className={cn(
						card,
						"cursor-pointer font-normal transition-colors hover:bg-accent has-focus-visible:ring-2 has-focus-visible:ring-ring has-[[data-state=checked]]:border-foreground has-[[data-state=checked]]:bg-accent",
					)}
				>
					<RadioGroupItem id={radioId} value={specialist.id} className='sr-only' />
					{body}
				</Label>
			) : (
				<div className={card}>{body}</div>
			)}
		</Item>
	);
}

/* -------------------------------------------------------------------------- */
/* After Send request                                                         */
/* -------------------------------------------------------------------------- */

/**
 * The request in real time (SCA-024): who has the offer and how long it's been, each specialist's answer, escalation
 * steps as they happen, then who accepted. Cancel request until then, with a reason (SCA-063). With nobody available,
 * what's left: try again, change the urgency, or start a transfer (SCA-026).
 */
function SentRequest({
	request,
	patient,
	network,
	progress,
	onCancelRequest,
	onDone,
	onTryAgain,
	onChangeUrgency,
	onStartTransfer,
}: {
	request: SentSpecialistRequest;
	patient: SpecialistRequestPatient;
	network: SpecialistNetwork;
	progress?: SpecialistRequestProgress;
	onCancelRequest?: (reason: string) => void;
	onDone?: (finished: boolean) => void;
	onTryAgain: () => void;
	onChangeUrgency: () => void;
	onStartTransfer?: () => void;
}) {
	const now = useCurrentSecond() ?? request.sentAt;
	const elapsed = now - request.sentAt;
	const [ownCancelled, setCancelled] = React.useState<string>();
	const cancelled = progress?.cancelled?.reason ?? ownCancelled;
	const [cancelling, setCancelling] = React.useState(false);
	const [reason, setReason] = React.useState(cancelReasons[0]);
	const specialistOf = (id: string) => network.specialists.find((specialist) => specialist.id === id);
	const hospital = network.hospitals.find((item) => item.name === patient.hospital);

	const offerOf = (id: string): SpecialistOfferState | { status: "queued" } => {
		const offer = progress?.offers[id];
		if (offer) return offer;
		const waiting = request.prioritized && id !== request.prioritized && elapsed < emergentHeadStart * 1000;
		return waiting ? { status: "queued" } : { status: "offered" };
	};
	const acceptedId = request.recipients.find((id) => offerOf(id).status === "accepted");
	const accepted = acceptedId ? specialistOf(acceptedId) : undefined;
	const acceptedAt = acceptedId ? progress?.offers[acceptedId]?.at : undefined;
	const status = cancelled ? "cancelled" : progress?.noneAvailable ? "none-available" : accepted ? "accepted" : "matched";
	const words = consultStatusWords[status];
	const threshold = responseThresholds[request.urgency] * 1000;
	const names = (id: string) => specialistOf(id)?.name ?? id;
	const others = request.recipients.length - 1;

	const title = cancelled
		? "Request cancelled"
		: progress?.noneAvailable
			? `No ${practitioner(request.specialty)} is available for ${patient.hospital} right now`
			: accepted
				? `${accepted.name} accepted`
				: request.urgency === "emergent"
					? `Sent to ${request.recipients.length} ${practitioner(request.specialty, request.recipients.length)}`
					: `Offered to ${names(request.recipients[0])}`;

	const announcement = cancelled ? "Request cancelled" : accepted ? `${accepted.name} accepted` : progress?.noneAvailable ? title : "";

	return (
		<>
			<div className='flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6'>
				<p aria-live='polite' className='sr-only'>
					{announcement}
				</p>
				<div className='flex flex-col gap-2'>
					<div className='flex flex-wrap items-center gap-2 text-sm text-muted-foreground'>
						<span>
							{request.specialty} · {urgencies.find((item) => item.id === request.urgency)?.label}
						</span>
						<span className='ml-auto inline-flex'>
							<StatusBadgeTooltip lines={[words.meaning]}>
								<Badge variant={words.variant} size='xs'>
									{words.label}
								</Badge>
							</StatusBadgeTooltip>
						</span>
					</div>
					<h3 className='text-lg font-semibold text-foreground'>{title}</h3>
					{status === "matched" ? (
						<p className='text-sm text-muted-foreground'>
							<span className='font-medium text-foreground tabular-nums'>{formatElapsed(elapsed)}</span> since you sent it.{" "}
							{request.urgency === "emergent"
								? `Escalates at ${formatElapsed(threshold)} if nobody accepts.`
								: `Moves to the next ${practitioner(request.specialty)} at ${formatElapsed(threshold)} if they don't answer.`}
						</p>
					) : accepted && acceptedAt ? (
						<p className='text-sm text-muted-foreground'>
							{formatElapsed(acceptedAt - request.sentAt)} after you sent it. Reviewing what you shared. You'll be told when the
							recommendation arrives; the consult is on {patient.name}'s page.
						</p>
					) : cancelled ? (
						<p className='text-sm text-muted-foreground'>
							{cancelled}. {request.recipients.length === 1 ? "The specialist was" : "The specialists were"} told.
						</p>
					) : null}
				</div>

				{accepted && hospital ? (
					<ul className='flex flex-col'>
						<SpecialistCard
							item={{
								specialist: accepted,
								reasons: [],
								inAgreement: hospital.agreements.includes(accepted.id),
								eligibility: [`Licensed in ${hospital.state}`, `Privileged at ${hospital.name}`],
							}}
							hospitalName={hospital.name}
						/>
					</ul>
				) : null}

				{progress?.noneAvailable ? (
					<div className='flex flex-wrap gap-2'>
						<Button variant='outline' size='sm' onClick={onTryAgain}>
							Try again
						</Button>
						<Button variant='outline' size='sm' onClick={onChangeUrgency}>
							Change urgency
						</Button>
						{onStartTransfer ? (
							<Button variant='outline' size='sm' onClick={onStartTransfer}>
								Start a transfer
							</Button>
						) : null}
					</div>
				) : null}

				{/* Once accepted, one offer is the card above; several still show who else had it. */}
				{accepted && request.recipients.length === 1 ? null : (
					<section aria-label='Who has it' className='flex flex-col gap-2'>
						<h4 className='text-sm font-medium text-muted-foreground'>{request.urgency === "emergent" ? "Who has it" : "Offer"}</h4>
						<ul className='flex flex-col divide-y divide-border rounded-lg border border-border'>
							{request.recipients.map((id) => {
								const specialist = specialistOf(id);
								const offer = offerOf(id);
								const line =
									offer.status === "queued"
										? `Gets it at ${formatElapsed(emergentHeadStart * 1000)}`
										: offer.status === "offered"
											? request.prioritized === id && others > 0
												? "Offered first"
												: "Offered"
											: offer.status === "declined"
												? `Declined${offer.reason ? ` · ${offer.reason}` : ""}`
												: offer.status === "withdrawn"
													? `Withdrawn: ${accepted?.name ?? "another specialist"} accepted first`
													: "Accepted";
								return (
									<li key={id} className='flex items-start gap-3 px-3 py-2 text-sm'>
										<Avatar size='xs' className='mt-0.5'>
											<AvatarFallback tone={specialist?.tone}>{specialist?.initials}</AvatarFallback>
										</Avatar>
										<span className='flex min-w-0 flex-1 flex-col'>
											<span className='font-medium text-foreground'>{specialist?.name ?? id}</span>
											<span className={offer.status === "accepted" ? "font-medium text-success-ink" : "text-muted-foreground"}>{line}</span>
										</span>
									</li>
								);
							})}
						</ul>
					</section>
				)}

				{progress?.escalation?.length ? (
					<section aria-label='Escalation' className='flex flex-col gap-2'>
						<h4 className='text-sm font-medium text-muted-foreground'>Escalation</h4>
						<ol className='flex flex-col gap-2'>
							{progress.escalation.map((step) => (
								<LogStep key={step.label} label={step.label} at={new Date(step.at).toISOString()} detail={step.detail} done />
							))}
						</ol>
					</section>
				) : null}

				<section aria-label='Your question' className='flex flex-col gap-1 text-sm'>
					<h4 className='font-medium text-muted-foreground'>Your question</h4>
					<p>
						<ConsultQuestion question={request.question} />
					</p>
					<p className='text-muted-foreground'>
						Shared once they accept:{" "}
						{request.packet.map((part) => part.label.charAt(0).toLowerCase() + part.label.slice(1)).join(", ") || "nothing else"}.
					</p>
				</section>

				<AnimatePresence initial={false}>
					{cancelling && status === "matched" ? (
						<Expand key='cancel'>
							<div className='flex flex-col gap-3 rounded-lg bg-background-subtle p-3'>
								<Label htmlFor='specialist-request-cancel-reason'>Why are you cancelling?</Label>
								<Select value={reason} onValueChange={setReason}>
									<SelectTrigger id='specialist-request-cancel-reason' className='w-full bg-background'>
										<SelectValue />
									</SelectTrigger>
									<SelectContent position='popper'>
										{cancelReasons.map((item) => (
											<SelectItem key={item} value={item}>
												{item}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<div className='flex justify-end gap-2'>
									<Button variant='ghost' size='sm' onClick={() => setCancelling(false)}>
										Keep it
									</Button>
									<Button
										variant='destructive-secondary'
										size='sm'
										onClick={() => {
											setCancelled(reason);
											setCancelling(false);
											onCancelRequest?.(reason);
										}}
									>
										Cancel request
									</Button>
								</div>
							</div>
						</Expand>
					) : null}
				</AnimatePresence>
			</div>

			<div className='flex shrink-0 items-center justify-end gap-2 p-4'>
				{status === "matched" && !cancelling ? (
					<Button variant='ghost' onClick={() => setCancelling(true)}>
						Cancel request
					</Button>
				) : null}
				<Button variant={status === "matched" ? "secondary" : "neutral"} onClick={() => onDone?.(status !== "matched")}>
					{status === "matched" ? "Close" : "Done"}
				</Button>
			</div>
		</>
	);
}

export {
	practitioner,
	SpecialistRequest,
	urgencies as specialistUrgencies,
	type PacketPart,
	type RespondToSpecialistRequest,
	type SentSpecialistRequest,
	type SpecialistOfferState,
	type SpecialistRequestDraft,
	type SpecialistRequestPatient,
	type SpecialistRequestProgress,
	type SpecialistRequestProps,
};
