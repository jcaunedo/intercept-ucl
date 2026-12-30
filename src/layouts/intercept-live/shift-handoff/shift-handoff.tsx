import * as React from "react";
import { ArrowLeftIcon, ArrowRightIcon, CircleCheckIcon, ClockIcon, LogOutIcon, MessageCirclePlusIcon, SendIcon, XIcon } from "lucide-react";
import { motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/data-display/avatar";
import { Badge } from "@/components/data-display/badge";
import { Logo } from "@/components/data-display/logo";
import { EmptyState } from "@/components/feedback/empty-state";
import { NoData } from "@/components/feedback/no-data";
import { Label } from "@/components/forms/label";
import { RadioGroup, RadioGroupItem } from "@/components/forms/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/forms/select";
import { Textarea } from "@/components/forms/textarea";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/overlays/dialog";
import { Typography } from "@/components/typography/typography";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { fadeVariants, motionDuration, revealVariants, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { clinicianRole } from "../current-user";
import { formatTime } from "../patient-details/section-parts";
import { illnessSeverities, illnessSeverityOf, OpenItems, PatientPart, PatientRow, ShiftEvents } from "./handoff-parts";
import type { HandoffDeparture, HandoffPatient } from "./shift-handoff-data";
import {
	acknowledgeHandoff,
	joinNames,
	openHandoffPatient,
	sendShiftHandoff,
	setHandoffRecipient,
	updateHandoffEntry,
	useShiftHandoff,
	type HandoffClinician,
	type HandoffDelivery,
	type HandoffEntry,
	type HandoffRecipient,
	type IllnessSeverity,
	type ShiftHandoff,
} from "./shift-handoff-store";

// The shift handoff, a full page of its own (PRD Shift handoff HND-020; user's call, Dec 16, 2026: the conclusion of the
// shift, not one more clinical interaction). No Sidebar, a header of its own, one centered column. The outgoing
// clinician reviews each patient and sends it, then sees it's done; the incoming one opens each patient and
// acknowledges. The shell keeps it mounted under a patient's page opened from it, so Back finds it as it was.

/* -------------------------------------------------------------------------- */
/* Who it goes to                                                             */
/* -------------------------------------------------------------------------- */

/** Who a handoff goes to before the clinician picks: the same role on the next shift (HND-022). */
const defaultRecipient = (clinician: HandoffClinician, nextShift: HandoffRecipient[]) =>
	nextShift.find((person) => clinicianRole(person.role) === clinicianRole(clinician.role));

const canOpen = (recipient: HandoffRecipient, patient: HandoffPatient) =>
	!recipient.hospitalIds || recipient.hospitalIds.includes(patient.hospitalId);

/**
 * The clinician's handoff as it stands: who each patient goes to, who's left to review, and what stops it from being
 * sent. The shell uses it too, to send the handoff as it stands when they sign out without sending it (HND-023).
 */
function handoffPlan(
	handoff: ShiftHandoff | undefined,
	clinician: HandoffClinician,
	patients: HandoffPatient[],
	nextShift: HandoffRecipient[],
) {
	const entries = handoff?.entries ?? {};
	const main = nextShift.find((person) => person.id === handoff?.recipientId) ?? defaultRecipient(clinician, nextShift);
	const recipientOf = (patientId: string) =>
		nextShift.find((person) => person.id === entries[patientId]?.recipientId) ?? main;
	const recipients = nextShift.filter((person) => patients.some((patient) => recipientOf(patient.id) === person));
	return {
		main,
		recipientOf,
		recipients,
		unreviewed: patients.filter((patient) => !entries[patient.id]?.severity),
		// A patient whose record the next clinician can't open (HND-011).
		blocked: patients.filter((patient) => {
			const recipient = recipientOf(patient.id);
			return recipient && !canOpen(recipient, patient);
		}),
	};
}

/** Sends the handoff as it stands. A patient nobody can take stays out of it. */
function sendHandoffAsItStands(
	handoff: ShiftHandoff | undefined,
	clinician: HandoffClinician,
	patients: HandoffPatient[],
	nextShift: HandoffRecipient[],
	options: { shift?: string; unsent?: boolean } = {},
) {
	const { recipientOf, recipients, blocked } = handoffPlan(handoff, clinician, patients, nextShift);
	if (!recipients.length) return false;
	sendShiftHandoff(clinician, {
		patients: patients.filter((patient) => !blocked.includes(patient)),
		recipients,
		recipientOf: (patientId) => recipientOf(patientId)?.id,
		...options,
	});
	return true;
}

/* -------------------------------------------------------------------------- */
/* The page                                                                   */
/* -------------------------------------------------------------------------- */

type ShiftHandoffPageProps = {
	/** The clinician signed in. */
	clinician: HandoffClinician;
	/** The handoff they received, to read and acknowledge. Without it, the page is their own, to review and send. */
	incoming?: { handoff: ShiftHandoff; delivery: HandoffDelivery };
	/** Their patients as they stand now, sickest first. The handoff keeps up with them until it's sent. */
	patients: HandoffPatient[];
	/** The outgoing clinician's patients who left during the shift. */
	departures?: HandoffDeparture[];
	/** The clinicians on the next shift it can go to. */
	nextShift: HandoffRecipient[];
	/** "Day shift, Wed, Dec 16 · ends 8:00 PM". */
	shift?: string;
	/** The page the header's back button names: "Monitoring". Leave it out in a tab of its own: the button reads Close. */
	backTo?: string;
	onBack: () => void;
	onOpenPatient?: (patientId: string) => void;
	/** Opens a new message to the outgoing clinician about a patient (HND-032). Leave it out once they've signed out. */
	onAsk?: (patientId: string) => void;
	onSignOut: () => void;
	/** Called once the handoff is acknowledged: the app lands on the new shift's work. */
	onAcknowledged?: (handoff: ShiftHandoff) => void;
	/** Whether it's on screen: false while a patient opened from it shows over it. */
	active?: boolean;
};

/** Intercept Live's shift handoff: the outgoing clinician's, or one they received. */
function ShiftHandoffPage({ incoming, ...props }: ShiftHandoffPageProps) {
	const own = useShiftHandoff(props.clinician.name);
	const [reading, setReading] = React.useState(false);
	if (incoming) return <IncomingHandoffView key={incoming.handoff.from.name} {...props} {...incoming} />;
	if (own?.status === "sent" && !reading) return <SentView {...props} handoff={own} onView={() => setReading(true)} />;
	return <OutgoingView {...props} handoff={own} onDone={() => setReading(false)} />;
}

/**
 * The page's frame: its own header over one centered column. The header has the logo, then on the right how far along the
 * handoff is, Close and what the clinician does here. Opened in place, the way back is on the left instead of Close.
 */
function HandoffFrame({
	backTo,
	onBack,
	active = true,
	status,
	action,
	children,
	label,
}: {
	backTo?: string;
	onBack: () => void;
	active?: boolean;
	/** How far along it is, before Close. */
	status?: React.ReactNode;
	/** What the clinician does here (Send handoff), last. */
	action?: React.ReactNode;
	children: React.ReactNode;
	/** The page's name, for its landmark. */
	label: string;
}) {
	const { prefersReducedMotion } = useMotionPreference();
	// Back from a patient, focus goes back to what opened them (the page under it can't hold focus while hidden).
	const focused = React.useRef<HTMLElement | null>(null);
	const wasActive = React.useRef(active);
	React.useEffect(() => {
		if (active && !wasActive.current) focused.current?.focus({ preventScroll: true });
		wasActive.current = active;
	}, [active]);
	return (
		<div
			data-slot='shift-handoff'
			onFocus={(event) => {
				focused.current = event.target;
			}}
			className='h-full overflow-y-auto bg-background-subtle'
		>
			<header className='sticky top-0 z-20 flex min-h-15 items-center justify-between gap-4 border-b border-border bg-background px-6 py-2'>
				<div className='flex shrink-0 items-center gap-4'>
					{backTo ? (
						<Button variant='ghost' onClick={onBack} className='-ml-3'>
							<ArrowLeftIcon aria-hidden='true' />
							{backTo}
						</Button>
					) : null}
					<Logo className='hidden sm:block' />
				</div>
				<div className='flex items-center gap-4'>
					{status}
					<div className='flex shrink-0 items-center gap-2 empty:hidden'>
						{backTo ? null : (
							<Button variant='outline' onClick={onBack} className='max-sm:w-9 max-sm:px-0!'>
								<XIcon aria-hidden='true' />
								<span className='max-sm:sr-only'>Close</span>
							</Button>
						)}
						{action}
					</div>
				</div>
			</header>
			<motion.main
				aria-label={label}
				variants={prefersReducedMotion ? fadeVariants : revealVariants}
				initial='initial'
				animate='animate'
				className='mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 pt-12 pb-24'
			>
				{children}
			</motion.main>
		</div>
	);
}

/** The page's heading takes focus as the page opens, so a screen reader starts there (§9). */
function HandoffHeading({ children }: { children: React.ReactNode }) {
	const heading = React.useRef<HTMLHeadingElement>(null);
	React.useEffect(() => {
		// The menu or dialog that opened the page holds the focus until it has closed, so it's asked again after.
		const focus = () => {
			if (!document.activeElement || document.activeElement === document.body) heading.current?.focus({ preventScroll: true });
		};
		heading.current?.focus({ preventScroll: true });
		const timers = [50, motionDuration.slow * 1000].map((delay) => window.setTimeout(focus, delay));
		return () => timers.forEach((timer) => window.clearTimeout(timer));
	}, []);
	return (
		<Typography ref={heading} as='h1' size='3xl' weight='semibold' tabIndex={-1} className='outline-none'>
			{children}
		</Typography>
	);
}

function PersonAvatar({ person, size = "sm" }: { person: HandoffClinician; size?: "sm" | "lg" }) {
	return (
		<Avatar size={size}>
			{person.src ? <AvatarImage src={person.src} alt='' /> : null}
			<AvatarFallback tone={person.tone}>{person.initials}</AvatarFallback>
		</Avatar>
	);
}

/** Who a handoff, or one patient of it, goes to. */
function RecipientSelect({
	label,
	value,
	options,
	onChange,
	size = "md",
}: {
	label: string;
	value?: string;
	options: HandoffRecipient[];
	onChange: (id: string) => void;
	size?: "sm" | "md";
}) {
	return (
		<Select value={value ?? ""} onValueChange={onChange}>
			<SelectTrigger aria-label={label} size={size} className='max-w-full min-w-56'>
				<SelectValue placeholder='Pick someone' />
			</SelectTrigger>
			<SelectContent position='popper'>
				{options.map((person) => (
					<SelectItem key={person.id} value={person.id}>
						{person.name}, {roleWords(person.role)}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}

/** "Advanced Practice Provider (APP)" → "APP": short enough for a line. */
const roleWords = (role?: string) => /\(([^)]+)\)/.exec(role ?? "")?.[1] ?? role ?? "";

const patientsLabel = (count: number) => `${count} ${count === 1 ? "patient" : "patients"}`;

function Departures({ departures = [] }: { departures?: HandoffDeparture[] }) {
	if (!departures.length) return null;
	return (
		<section aria-labelledby='handoff-left' className='flex flex-col gap-2'>
			<h2 id='handoff-left' className='text-base font-semibold text-foreground'>
				Left this shift
			</h2>
			<ul className='flex flex-col gap-1 text-base text-muted-foreground'>
				{departures.map((departure) => (
					<li key={departure.id}>
						<span className='text-foreground'>{departure.name}</span> · {departure.text}
					</li>
				))}
			</ul>
		</section>
	);
}

/** Opens one patient at a time; Next patient moves to the one after and brings its row into view. */
function useOpenPatient(patients: HandoffPatient[], onOpen?: (patientId: string) => void) {
	const [openId, setOpenId] = React.useState<string | null>(null);
	const rows = React.useRef(new Map<string, HTMLButtonElement>());
	const toggle = (id: string) => {
		if (openId !== id) onOpen?.(id);
		setOpenId(openId === id ? null : id);
	};
	return {
		openId,
		toggle,
		rowRef: (id: string) => (element: HTMLButtonElement | null) => {
			if (element) rows.current.set(id, element);
			else rows.current.delete(id);
		},
		next: (id: string) => {
			const index = patients.findIndex((patient) => patient.id === id);
			const following = patients[index + 1];
			if (!following) return undefined;
			return () => {
				toggle(following.id);
				const row = rows.current.get(following.id);
				row?.focus({ preventScroll: true });
				// Once the row above has closed, so it lands where it will stay.
				setTimeout(() => row?.scrollIntoView({ behavior: "smooth", block: "start" }), 320);
			};
		},
	};
}

/** What ends an open patient: their page, and the next one. */
function PatientFooter({
	patient,
	onOpenPatient,
	next,
	children,
}: {
	patient: HandoffPatient;
	onOpenPatient?: (patientId: string) => void;
	next?: () => void;
	children?: React.ReactNode;
}) {
	return (
		<div className='flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4'>
			<div className='flex flex-wrap items-center gap-4'>
				{onOpenPatient ? (
					<Button variant='link' size='sm' aria-label={`Open ${patient.fullName}'s page`} onClick={() => onOpenPatient(patient.id)}>
						Open patient
					</Button>
				) : null}
				{children}
			</div>
			{next ? (
				<Button variant='outline' size='sm' onClick={next}>
					Next patient
					<ArrowRightIcon aria-hidden='true' data-icon='inline-end' />
				</Button>
			) : null}
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* Outgoing                                                                   */
/* -------------------------------------------------------------------------- */

type ViewProps = Omit<ShiftHandoffPageProps, "incoming">;

/** The clinician's own handoff: review each patient, then send. Once sent, it's read, and notes can still be added. */
function OutgoingView({
	clinician,
	handoff,
	patients: livePatients,
	departures,
	nextShift,
	shift,
	backTo,
	onBack,
	onOpenPatient,
	active,
	onDone,
}: ViewProps & { handoff?: ShiftHandoff; onDone: () => void }) {
	const sent = handoff?.status === "sent";
	const patients = sent ? handoff.patients : livePatients;
	const now = useCurrentMinute() ?? Date.now();
	const [confirming, setConfirming] = React.useState(false);
	const { openId, toggle, rowRef, next } = useOpenPatient(patients);
	const { main, recipientOf, recipients, unreviewed, blocked } = handoffPlan(handoff, clinician, patients, nextShift);
	const reviewed = patients.length - unreviewed.length;
	const send = () => {
		setConfirming(false);
		sendHandoffAsItStands(handoff, clinician, patients, nextShift, { shift });
		onDone();
	};
	const entryOf = (id: string): HandoffEntry => handoff?.entries[id] ?? {};

	return (
		<HandoffFrame
			label='Shift handoff'
			backTo={sent ? "Handoff sent" : backTo}
			onBack={sent ? onDone : onBack}
			active={active}
			status={
				sent || !patients.length ? null : (
					<p role='status' className='text-sm text-muted-foreground'>
						{reviewed} of {patients.length} reviewed
					</p>
				)
			}
			action={
				sent || !patients.length ? null : (
					<Button disabled={!main || blocked.length > 0} onClick={() => (unreviewed.length ? setConfirming(true) : send())}>
						<SendIcon aria-hidden='true' />
						Send handoff
					</Button>
				)
			}
		>
			<div className='flex flex-col gap-4'>
				<div className='flex flex-col gap-1'>
					<HandoffHeading>
						{recipients.length ? `Handoff to ${joinNames(recipients.map((person) => person.name))}` : "Shift handoff"}
					</HandoffHeading>
					<p className='text-base text-muted-foreground'>{[shift, patientsLabel(patients.length)].filter(Boolean).join(" · ")}</p>
				</div>
				{sent || !patients.length ? null : (
					<div className='flex flex-col gap-2'>
						<div className='flex flex-wrap items-center gap-3'>
							<span className='text-sm font-medium text-foreground'>Goes to</span>
							<RecipientSelect
								label='Who this handoff goes to'
								value={main?.id}
								options={nextShift}
								onChange={(id) => setHandoffRecipient(clinician, id)}
							/>
							{main?.startsAt ? <span className='text-sm text-muted-foreground'>Starts {formatTime(main.startsAt)}</span> : null}
						</div>
						{main ? null : (
							<p role='status' className='text-sm text-foreground'>
								No one on the next shift yet. Pick who takes your patients.
							</p>
						)}
					</div>
				)}
			</div>

			{patients.length ? (
				<>
					{blocked.length ? (
						<p role='alert' className='rounded-lg border border-warning bg-warning-subtle px-4 py-3 text-base text-foreground'>
							{blockedText(blocked, recipientOf)}
						</p>
					) : null}
					<Departures departures={departures} />
					<section aria-labelledby='handoff-patients' className='flex flex-col gap-3'>
						<div className='flex flex-col'>
							<h2 id='handoff-patients' className='text-base font-semibold text-foreground'>
								Your patients, sickest first
							</h2>
							{sent ? null : (
								<p className='text-sm text-muted-foreground'>
									Intercept drafted each one from your shift. Set how sick they are, change what's wrong and add what only you know.
								</p>
							)}
						</div>
						<ul className='flex flex-col gap-3'>
							{patients.map((patient) => {
								const entry = entryOf(patient.id);
								const recipient = recipientOf(patient.id);
								return (
									<PatientRow
										key={patient.id}
										ref={rowRef(patient.id)}
										patient={patient}
										now={now}
										open={openId === patient.id}
										onToggle={() => toggle(patient.id)}
										severity={entry.severity}
										pending={entry.severity ? undefined : sent ? "Not reviewed" : "To review"}
									>
										{sent ? (
											<ReadParts patient={patient} entry={entry} now={now} />
										) : (
											<EditParts clinician={clinician} patient={patient} entry={entry} now={now} />
										)}
										<NoteField clinician={clinician} patient={patient} entry={entry} sent={sent} />
										<PatientFooter patient={patient} onOpenPatient={onOpenPatient} next={next(patient.id)}>
											{sent || !main ? (
												recipient ? <span className='text-sm text-muted-foreground'>Goes to {recipient.name}</span> : null
											) : (
												<div className='flex items-center gap-2'>
													<span className='text-sm text-muted-foreground'>Goes to</span>
													<RecipientSelect
														size='sm'
														label={`Who takes ${patient.fullName}`}
														value={recipient?.id}
														options={nextShift}
														onChange={(id) =>
															updateHandoffEntry(clinician, patient.id, { recipientId: id === main.id ? undefined : id })
														}
													/>
												</div>
											)}
										</PatientFooter>
									</PatientRow>
								);
							})}
						</ul>
					</section>
				</>
			) : (
				<>
					<Departures departures={departures} />
					<EmptyState title='No patients to hand off' description='Nobody is assigned to you right now.' buttonLabel={backTo ? `Back to ${backTo}` : "Close"} buttonProps={{ onClick: onBack }} />
				</>
			)}

			<Dialog open={confirming} onOpenChange={setConfirming}>
				<DialogContent className='w-[480px]' showCloseButton={false}>
					<DialogHeader>
						<DialogTitle>
							{unreviewed.length === 1 ? "1 patient isn't reviewed yet" : `${unreviewed.length} patients aren't reviewed yet`}
						</DialogTitle>
						<DialogDescription>
							{joinNames(unreviewed.map((patient) => patient.fullName))}. If you send now, they go as Intercept drafted them, marked
							Not reviewed.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant='outline' onClick={send}>
							Send anyway
						</Button>
						<DialogClose asChild>
							<Button>Keep reviewing</Button>
						</DialogClose>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</HandoffFrame>
	);
}

/** "Nathan Cooper can't open Tyler Kessler's record. Give them to someone who can." */
function blockedText(blocked: HandoffPatient[], recipientOf: (id: string) => HandoffRecipient | undefined) {
	const names = [...new Set(blocked.map((patient) => recipientOf(patient.id)?.name ?? ""))];
	const records = `${joinNames(blocked.map((patient) => `${patient.fullName}'s`))} ${blocked.length === 1 ? "record" : "records"}`;
	return `${joinNames(names)} can't open ${records}. Change who they go to before you send.`;
}

/** What the outgoing clinician sets and edits for a patient (HND-021). */
function EditParts({ clinician, patient, entry, now }: { clinician: HandoffClinician; patient: HandoffPatient; entry: HandoffEntry; now: number }) {
	const id = React.useId();
	const set = (patch: Partial<HandoffEntry>) => updateHandoffEntry(clinician, patient.id, patch);
	return (
		<>
			<fieldset className='flex flex-col gap-2'>
				<legend className='mb-2 text-sm font-semibold text-foreground'>How sick are they?</legend>
				<RadioGroup
					aria-label={`Illness severity, ${patient.fullName}`}
					value={entry.severity ?? ""}
					onValueChange={(value) => set({ severity: value as IllnessSeverity })}
					className='grid-cols-1 gap-2 sm:grid-cols-3'
				>
					{illnessSeverities.map((option) => (
						<Label
							key={option.id}
							htmlFor={`${id}-${option.id}`}
							className={cn(
								"flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors duration-160 hover:bg-accent motion-reduce:transition-none",
								entry.severity === option.id ? "border-foreground" : "border-border",
							)}
						>
							<RadioGroupItem id={`${id}-${option.id}`} value={option.id} className='mt-0.5' />
							<span className='flex flex-col gap-0.5'>
								<span className='text-sm font-semibold text-foreground'>{option.label}</span>
								<span className='text-sm font-normal text-muted-foreground'>{option.description}</span>
							</span>
						</Label>
					))}
				</RadioGroup>
				{patient.score ? <p className='text-sm text-muted-foreground'>{patient.score}</p> : null}
			</fieldset>
			<div className='flex flex-col gap-2'>
				<Label htmlFor={`${id}-summary`} className='font-semibold'>
					Summary
				</Label>
				<Textarea id={`${id}-summary`} value={entry.summary ?? patient.summary} onChange={(event) => set({ summary: event.target.value })} />
			</div>
			<PatientPart title='Still open'>
				<OpenItems items={patient.items} now={now} />
			</PatientPart>
			<div className='flex flex-col gap-2'>
				<Label htmlFor={`${id}-watch`} className='font-semibold'>
					What to watch
				</Label>
				<Textarea id={`${id}-watch`} value={entry.watch ?? patient.watch} onChange={(event) => set({ watch: event.target.value })} />
			</div>
			<PatientPart title='This shift'>
				<ShiftEvents events={patient.happened} />
			</PatientPart>
		</>
	);
}

/** The same parts, to read: the sent handoff, and the incoming clinician's. `live` adds what came after it was sent. */
function ReadParts({ patient, entry, now, live }: { patient: HandoffPatient; entry: HandoffEntry; now: number; live?: HandoffPatient }) {
	const level = illnessSeverityOf(entry.severity);
	const before = new Set(patient.items.map((item) => item.id));
	// What's closed since isn't open anymore; what's new is marked.
	const items = live ? live.items : patient.items;
	return (
		<>
			<PatientPart title='How sick they are'>
				<p className='flex flex-wrap items-center gap-2 text-base text-foreground'>
					{level ? (
						<>
							<Badge variant={level.variant} size='xs'>
								{level.label}
							</Badge>
							{level.description}
						</>
					) : (
						<span className='text-muted-foreground'>Not set</span>
					)}
					{patient.score ? <span className='text-muted-foreground'>· {live?.score ?? patient.score}</span> : null}
				</p>
			</PatientPart>
			<PatientPart title='Summary'>
				<p className='text-base whitespace-pre-line text-foreground'>{entry.summary ?? patient.summary}</p>
			</PatientPart>
			<PatientPart title='Still open'>
				<OpenItems items={items} now={now} isNew={(item) => !before.has(item.id)} />
			</PatientPart>
			<PatientPart title='What to watch'>
				<p className='text-base whitespace-pre-line text-foreground'>{entry.watch ?? patient.watch}</p>
			</PatientPart>
			<PatientPart title='This shift'>
				<ShiftEvents events={patient.happened} />
			</PatientPart>
		</>
	);
}

/** The note only the outgoing clinician can write (HO-03). Still open after sending, until it's acknowledged. */
function NoteField({
	clinician,
	patient,
	entry,
	sent,
}: {
	clinician: HandoffClinician;
	patient: HandoffPatient;
	entry: HandoffEntry;
	sent: boolean;
}) {
	const id = React.useId();
	const acknowledged = useShiftHandoff(clinician.name)?.deliveries.find((item) => item.patientIds.includes(patient.id))?.acknowledgedAt;
	if (acknowledged)
		return (
			<PatientPart title='Your note'>
				{entry.note ? <p className='text-base whitespace-pre-line text-foreground'>{entry.note}</p> : <NoData>No note</NoData>}
			</PatientPart>
		);
	return (
		<div className='flex flex-col gap-2'>
			<Label htmlFor={id} className='font-semibold'>
				Note for the next shift<span className='sr-only'>, {patient.fullName}</span>
			</Label>
			<Textarea
				id={id}
				value={entry.note ?? ""}
				placeholder='What isn’t in the chart: family, plans, what worries you'
				onChange={(event) => updateHandoffEntry(clinician, patient.id, { note: event.target.value })}
			/>
			{sent ? <p className='text-sm text-muted-foreground'>A note you add now reaches them marked Added after sending.</p> : null}
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* Sent                                                                       */
/* -------------------------------------------------------------------------- */

/** The end of the shift's work: who has the handoff, whether they acknowledged it, and Sign out next. */
function SentView({ handoff, backTo, onBack, onSignOut, onView, active }: ViewProps & { handoff: ShiftHandoff; onView: () => void }) {
	const { deliveries } = handoff;
	const waiting = deliveries.filter((delivery) => !delivery.acknowledgedAt);
	const names = joinNames(deliveries.map((delivery) => delivery.recipient.name));
	return (
		<HandoffFrame label='Shift handoff' backTo={backTo} onBack={onBack} active={active}>
			<div className='flex flex-col items-center gap-8 pt-8 text-center'>
				<div className='flex flex-col items-center gap-3'>
					<CircleCheckIcon aria-hidden='true' className='size-12 text-success' />
					<HandoffHeading>{waiting.length ? `Handoff sent to ${names}` : `${names} ${deliveries.length === 1 ? "has" : "have"} your patients`}</HandoffHeading>
					<p role='status' className='max-w-xl text-base text-muted-foreground'>
						{waiting.length
							? `You're responsible for your patients until ${joinNames(waiting.map((delivery) => delivery.recipient.name))} ${waiting.length === 1 ? "acknowledges" : "acknowledge"}.`
							: "Your handoff is acknowledged. You can sign out."}
					</p>
				</div>
				<ul className='flex w-full max-w-xl flex-col gap-3 text-left'>
					{deliveries.map((delivery) => (
						<li key={delivery.recipient.id} className='flex flex-col gap-3 rounded-card border border-border bg-background p-4'>
							<div className='flex items-center gap-3'>
								<PersonAvatar person={delivery.recipient} size='lg' />
								<div className='flex min-w-0 flex-1 flex-col'>
									<p className='truncate text-base font-semibold text-foreground'>{delivery.recipient.name}</p>
									<p className='truncate text-sm text-muted-foreground'>
										{roleWords(delivery.recipient.role)} · {patientsLabel(delivery.patientIds.length)}
									</p>
								</div>
								{delivery.acknowledgedAt ? (
									<p className='flex shrink-0 items-center gap-1.5 text-sm font-medium text-foreground'>
										<CircleCheckIcon aria-hidden='true' className='size-4 text-success' />
										Acknowledged {formatTime(delivery.acknowledgedAt)}
									</p>
								) : (
									<p className='flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground'>
										<ClockIcon aria-hidden='true' className='size-4' />
										Sent {formatTime(handoff.sentAt!)}
									</p>
								)}
							</div>
							{delivery.readBack ? (
								<p className='border-t border-border pt-3 text-sm text-foreground'>
									<span className='font-semibold'>What they understood:</span> {delivery.readBack}
								</p>
							) : null}
						</li>
					))}
				</ul>
				<div className='flex flex-wrap items-center justify-center gap-3'>
					<Button variant='outline' size='lg' onClick={onView}>
						View handoff
					</Button>
					<Button size='lg' onClick={onSignOut}>
						<LogOutIcon aria-hidden='true' />
						Sign out
					</Button>
				</div>
			</div>
		</HandoffFrame>
	);
}

/* -------------------------------------------------------------------------- */
/* Incoming                                                                   */
/* -------------------------------------------------------------------------- */

/** A handoff the clinician received: open each patient, then acknowledge it all at once (HND-031). */
function IncomingHandoffView({
	clinician,
	handoff,
	delivery,
	patients: livePatients,
	departures,
	backTo,
	onBack,
	onOpenPatient,
	onAsk,
	onAcknowledged,
	active,
}: ViewProps & { handoff: ShiftHandoff; delivery: HandoffDelivery }) {
	const { from } = handoff;
	const now = useCurrentMinute() ?? Date.now();
	const patients = handoff.patients.filter((patient) => delivery.patientIds.includes(patient.id));
	const opened = new Set(delivery.openedIds);
	const remaining = patients.length - patients.filter((patient) => opened.has(patient.id)).length;
	const [confirming, setConfirming] = React.useState(false);
	const [readBack, setReadBack] = React.useState("");
	const reasonId = React.useId();
	const readBackId = React.useId();
	const { openId, toggle, rowRef, next } = useOpenPatient(patients, (id) => openHandoffPatient(from.name, clinician.name, id));
	const firstName = from.name.split(" ")[0];
	const acknowledge = () => {
		setConfirming(false);
		acknowledgeHandoff(from.name, clinician.name, readBack);
		onAcknowledged?.(handoff);
	};
	return (
		<HandoffFrame
			label='Shift handoff'
			backTo={backTo}
			onBack={onBack}
			active={active}
			status={
				delivery.acknowledgedAt ? (
					<p className='flex items-center gap-1.5 text-sm font-medium text-foreground'>
						<CircleCheckIcon aria-hidden='true' className='size-4 text-success' />
						Acknowledged {formatTime(delivery.acknowledgedAt)}
					</p>
				) : (
					<p id={reasonId} role='status' className='text-sm text-muted-foreground'>
						{remaining ? (
							<>
								<span className='max-lg:sr-only'>Open each patient to acknowledge · </span>
								{patients.length - remaining} of {patients.length} opened
							</>
						) : (
							`All ${patients.length} opened`
						)}
					</p>
				)
			}
			action={
				delivery.acknowledgedAt ? null : (
					<Button disabled={remaining > 0} aria-describedby={reasonId} onClick={() => setConfirming(true)}>
						Acknowledge handoff
					</Button>
				)
			}
		>
			<div className='flex items-center gap-4'>
				<PersonAvatar person={from} size='lg' />
				<div className='flex min-w-0 flex-col gap-1'>
					<HandoffHeading>Handoff from {from.name}</HandoffHeading>
					<p className='text-base text-muted-foreground'>
						{[handoff.shift, patientsLabel(patients.length), `sent ${formatTime(handoff.sentAt!)}`].filter(Boolean).join(" · ")}
					</p>
				</div>
			</div>
			{handoff.unsent ? (
				<p className='rounded-lg border border-warning bg-warning-subtle px-4 py-3 text-base text-foreground'>
					{from.name} signed out before sending this. It's as Intercept drafted it, with what {firstName} had reviewed.
				</p>
			) : null}
			<Departures departures={departures} />
			<section aria-labelledby='handoff-patients' className='flex flex-col gap-3'>
				<div className='flex flex-col'>
					<h2 id='handoff-patients' className='text-base font-semibold text-foreground'>
						Your patients, sickest first
					</h2>
					{delivery.acknowledgedAt ? null : (
						<p className='text-sm text-muted-foreground'>{from.name} is responsible for them until you acknowledge.</p>
					)}
				</div>
				<ul className='flex flex-col gap-3'>
					{patients.map((patient) => {
						const entry = handoff.entries[patient.id] ?? {};
						const live = livePatients.find((item) => item.id === patient.id);
						const before = new Set(patient.items.map((item) => item.id));
						const newItems = delivery.acknowledgedAt ? 0 : (live?.items.filter((item) => !before.has(item.id)).length ?? 0);
						return (
							<PatientRow
								key={patient.id}
								ref={rowRef(patient.id)}
								patient={live ? { ...patient, items: live.items, severity: live.severity } : patient}
								now={now}
								open={openId === patient.id}
								onToggle={() => toggle(patient.id)}
								severity={entry.severity}
								pending={entry.severity ? undefined : "Not reviewed"}
								opened={opened.has(patient.id)}
								newItems={newItems}
							>
								{entry.note ? (
									<PatientPart
										title={`Note from ${from.name}`}
										aside={entry.noteAddedAt ? <span className='text-sm text-muted-foreground'>Added after sending · {formatTime(entry.noteAddedAt)}</span> : undefined}
									>
										<p className='border-l-2 border-foreground pl-3 text-base whitespace-pre-line text-foreground'>{entry.note}</p>
									</PatientPart>
								) : null}
								<ReadParts patient={patient} entry={entry} now={now} live={live} />
								<PatientFooter patient={patient} onOpenPatient={onOpenPatient} next={next(patient.id)}>
									{onAsk && !delivery.acknowledgedAt ? (
										<Button variant='link' size='sm' aria-label={`Ask ${firstName} about ${patient.fullName}`} onClick={() => onAsk(patient.id)}>
											<MessageCirclePlusIcon aria-hidden='true' />
											Ask {firstName}
										</Button>
									) : null}
								</PatientFooter>
							</PatientRow>
						);
					})}
				</ul>
			</section>

			<Dialog open={confirming} onOpenChange={setConfirming}>
				<DialogContent className='w-[520px]'>
					<DialogHeader>
						<DialogTitle>Take over from {from.name}</DialogTitle>
						<DialogDescription>
							From now on you're responsible for {patients.length === 1 ? patients[0]?.fullName : `these ${patients.length} patients`}. What's
							still open goes to your Inbox.
						</DialogDescription>
					</DialogHeader>
					<div className='flex flex-col gap-2 px-6 pb-6'>
						<Label htmlFor={readBackId}>
							What you understood <span className='font-normal text-muted-foreground'>(optional)</span>
						</Label>
						<Textarea
							id={readBackId}
							value={readBack}
							onChange={(event) => setReadBack(event.target.value)}
							placeholder='Who you’ll see first, and what you’re waiting for'
							aria-describedby={`${readBackId}-help`}
							rows={3}
						/>
						<p id={`${readBackId}-help`} className='text-sm text-muted-foreground'>
							{firstName} sees it, and can tell you if something's missing.
						</p>
					</div>
					<DialogFooter>
						<DialogClose asChild>
							<Button variant='outline'>Cancel</Button>
						</DialogClose>
						<Button onClick={acknowledge}>Acknowledge handoff</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</HandoffFrame>
	);
}

export { handoffPlan, sendHandoffAsItStands, ShiftHandoffPage, type ShiftHandoffPageProps };
