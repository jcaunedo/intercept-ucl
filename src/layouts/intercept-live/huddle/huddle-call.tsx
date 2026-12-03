import * as React from "react";
import {
	LoaderCircleIcon,
	Maximize2Icon,
	MessageCircleIcon,
	MicIcon,
	MicOffIcon,
	Minimize2Icon,
	PhoneOffIcon,
	UserPlusIcon,
	VideoIcon,
	VideoOffIcon,
	XIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Avatar, AvatarFallback, AvatarImage, type AvatarFallbackProps } from "@/components/data-display/avatar";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/overlays/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from "@/components/overlays/dropdown-menu";
import { useCurrentSecond } from "@/lib/hooks/use-current-second";
import {
	arriveVariants,
	exitTransition,
	fadeVariants,
	layoutSpring,
	standardTransition,
	useMotionPreference,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

import { useCallAudio } from "../alert-panel/call-audio";
import { LiveDot, SelfView, formatElapsed } from "../shared/call-parts";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

/** A colleague in a huddle, or one who could join it: the team on shift's people. */
type HuddlePerson = {
	name: string;
	/** What they do at the hub: "Intercept APP". */
	role?: string;
	initials: string;
	photo?: string;
	tone?: AvatarFallbackProps["tone"];
	presence?: "online" | "away" | "offline";
};

/** The patient a huddle is about: one started on a patient's page (PRD Care team CTM-041). */
type HuddlePatient = {
	id: string;
	/** As shown, last name first: "Miller, Sarah". */
	name: string;
	/** Where they are: "ICU · Bed 4 · Sidney Regional". */
	location?: string;
	initials?: string;
	photo?: string;
	tone?: AvatarFallbackProps["tone"];
};

/**
 * A Start huddle: who it calls, the patient when it's started on a patient's page, and a new `key` each time, so starting
 * the same person again opens the call.
 */
type HuddleInvite = { person: HuddlePerson; patient?: HuddlePatient; key: number };

type HuddleCallProps = {
	/** The latest Start huddle. The first starts the call; another adds that person (it rings) and opens the window. */
	invite: HuddleInvite;
	/** The team on shift: who Add people offers (online and not in the call). */
	team: HuddlePerson[];
	/** Shrunk to the floating mini window (Minimize, Escape, a click outside, or Chat). */
	minimized: boolean;
	onMinimizedChange: (minimized: boolean) => void;
	/** End (or Cancel while it rings): the call is over. */
	onEnd: () => void;
	/** Someone added from Add people, to report it as the panel's Start huddle is. */
	onAdd?: (person: HuddlePerson) => void;
	/** Chat: the 1:1 conversation with them (Messages' new message), about the huddle's patient if it has one. Without it, no Chat button. */
	onChat?: (person: HuddlePerson, patient?: HuddlePatient) => void;
	/** The mini window's distance from the left edge, past the sidebar. */
	miniLeft?: number;
};

type Participant = HuddlePerson & { calledAt: number; joined: boolean };

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

// Stands in for the colleague picking up, as the video consult's bedside does (`CONNECT_DELAY_MS`, 4.5 s).
const HUDDLE_RING_MS = 4500;

/** "James Turner", "James Turner and Ava Brooks", "James Turner, Ava Brooks and Maria Ruiz". */
function joinNames(names: string[]) {
	if (names.length < 2) return names[0] ?? "";
	return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const firstName = (name: string) => name.split(" ")[0];

const presenceWords = { online: "Online", away: "Away", offline: "Offline" } as const;

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

// A control that's off (camera or mic) reverses, as the video consult's: a white icon on the call's dark overlay.
const offControl =
	"data-off:bg-(--gray-950)/70 data-off:text-(--white) data-off:hover:bg-(--gray-950)/85 data-off:disabled:bg-(--gray-950)/70";

/**
 * One person's tile, as a call shows someone without a picture: their photo blurred behind a large avatar (the prototype
 * has no colleague's camera, and a profile photo blown up to the tile would read as a broken video). While it rings,
 * "Calling James…" under the avatar, with a Cancel when others are already on. Their name on the bottom left.
 */
function HuddleTile({
	person,
	compact = false,
	onCancel,
}: {
	person: Participant;
	compact?: boolean;
	onCancel?: () => void;
}) {
	const { resolve } = useMotionPreference();
	return (
		<motion.div
			layout
			transition={resolve(layoutSpring)}
			variants={fadeVariants}
			initial='initial'
			animate='animate'
			exit='exit'
			data-joined={person.joined || undefined}
			className={cn("relative min-h-0 overflow-hidden bg-(--gray-800)", compact ? "rounded-lg" : "rounded-xl")}
		>
			{person.photo ? (
				<motion.img
					src={person.photo}
					alt=''
					aria-hidden='true'
					initial={false}
					// Brighter once they pick up.
					animate={{ opacity: person.joined ? 0.5 : 0.2, transition: resolve(standardTransition) }}
					className='absolute inset-0 size-full scale-125 object-cover blur-2xl'
				/>
			) : null}
			<div className='absolute inset-0 flex flex-col items-center justify-center gap-3 p-3 text-center'>
				<Avatar className={compact ? "size-12" : "size-28"}>
					{person.photo ? <AvatarImage src={person.photo} alt='' /> : null}
					<AvatarFallback tone={person.tone} className={compact ? "text-lg" : "text-4xl"}>
						{person.initials}
					</AvatarFallback>
				</Avatar>
				<AnimatePresence initial={false}>
					{person.joined || compact ? null : (
						<motion.div
							key='ringing'
							variants={fadeVariants}
							initial='initial'
							animate='animate'
							exit='exit'
							className='flex flex-col items-center gap-3'
						>
							<p className='flex items-center gap-2 text-sm text-(--gray-200)'>
								<LoaderCircleIcon aria-hidden='true' className='size-4 animate-spin motion-reduce:animate-none' />
								Calling {firstName(person.name)}…
							</p>
							{onCancel ? (
								<Button variant='circle' size='xs' onClick={onCancel}>
									<XIcon />
									Cancel
								</Button>
							) : null}
						</motion.div>
					)}
				</AnimatePresence>
			</div>
			<span
				className={cn(
					"absolute max-w-[calc(100%-1rem)] truncate rounded-full bg-(--gray-950)/70 text-xs font-medium",
					compact ? "bottom-2 left-2 px-2 py-0.5" : "bottom-3 left-3 px-2.5 py-1",
				)}
			>
				{person.name}
				{person.role && !compact ? <span className='text-(--gray-300)'> · {person.role}</span> : null}
			</span>
		</motion.div>
	);
}

/* -------------------------------------------------------------------------- */
/* HuddleCall                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * A huddle with the team on shift (PRD Care team CTM-041): a video call between Intercept clinicians, started from the
 * team on shift's panel or a patient's care team panel; started on a patient's page, it's about that patient (its line
 * under the title, and Chat writes about them). It rings ("Calling James…", Cancel), the colleague picks up a few seconds later, and the call is
 * on: their picture large, the user's own camera small in the corner, who's on and for how long. Camera, Mute, Add people
 * (another online colleague, who rings and joins), Chat (the 1:1 conversation, with the call shrunk) and End. Minimize,
 * Escape or a click outside shrink it to a mini window over the app, bottom left, that keeps the call on: Mute, Open and
 * End. Dark in both themes, as the video consult. Only the ringback and the chimes play (no room sound).
 */
function HuddleCall({
	invite,
	team,
	minimized,
	onMinimizedChange,
	onEnd,
	onAdd,
	onChat,
	miniLeft = 80,
}: HuddleCallProps) {
	const [participants, setParticipants] = React.useState<Participant[]>([]);
	const [startedAt, setStartedAt] = React.useState<number | null>(null);
	const [muted, setMuted] = React.useState(false);
	const [cameraOff, setCameraOff] = React.useState(false);
	// What the huddle is about: the patient of the Start huddle that began it, or the first one that brings one.
	const [patient, setPatient] = React.useState<HuddlePatient | undefined>(invite.patient);
	const now = useCurrentSecond();
	const expandButton = React.useRef<HTMLButtonElement>(null);

	const call = React.useCallback((person: HuddlePerson) => {
		setParticipants((current) =>
			current.some((item) => item.name === person.name)
				? current
				: [...current, { ...person, calledAt: Date.now(), joined: false }],
		);
	}, []);

	// Each Start huddle: call them (once), and open the window.
	React.useEffect(() => {
		call(invite.person);
		if (invite.patient) setPatient((current) => current ?? invite.patient);
		onMinimizedChange(false);
		// Only a new Start huddle (a new key) acts.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [invite.key]);

	// Everyone ringing picks up after the ring; the call's time starts with the first.
	React.useEffect(() => {
		const ringing = participants.filter((person) => !person.joined);
		if (!ringing.length) return;
		const timers = ringing.map((person) =>
			window.setTimeout(
				() => {
					setParticipants((current) =>
						current.map((item) => (item.name === person.name ? { ...item, joined: true } : item)),
					);
					setStartedAt((current) => current ?? Date.now());
				},
				Math.max(0, HUDDLE_RING_MS - (Date.now() - person.calledAt)),
			),
		);
		return () => timers.forEach((timer) => window.clearTimeout(timer));
	}, [participants]);

	const live = participants.some((person) => person.joined);
	useCallAudio({ state: live ? "live" : "connecting", freezing: false, audioOnly: false, muted, room: false });

	const elapsed = startedAt !== null && now !== null ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;
	const names = joinNames(participants.map((person) => person.name));
	const title = `Huddle with ${names}`;
	const ringing = participants.filter((person) => !person.joined);
	// What a screen reader hears: who's being called, then who joined.
	const announcement = ringing.length
		? `Calling ${joinNames(ringing.map((person) => person.name))}…`
		: live
			? `${joinNames(participants.map((person) => person.name))} joined`
			: "";
	const canAdd = team.filter((person) => !participants.some((item) => item.name === person.name));
	const cancel = (name: string) => setParticipants((current) => current.filter((item) => item.name !== name));

	const chat = (person: HuddlePerson) => {
		onMinimizedChange(true);
		onChat?.(person, patient);
	};

	const status = (
		<span className='flex items-center gap-1.5 text-xs font-medium text-(--gray-200)'>
			{live ? (
				<>
					<LiveDot />
					Live · <time className='tabular-nums'>{formatElapsed(elapsed)}</time>
				</>
			) : (
				<>
					<LoaderCircleIcon aria-hidden='true' className='size-3.5 animate-spin motion-reduce:animate-none' />
					Calling…
				</>
			)}
		</span>
	);

	const muteButton = (size: "icon-sm" | "icon-md") => (
		<Button
			variant='circle'
			size={size}
			aria-label={muted ? "Unmute" : "Mute"}
			aria-pressed={muted}
			data-off={muted || undefined}
			className={offControl}
			onClick={() => setMuted((current) => !current)}
		>
			{muted ? <MicOffIcon /> : <MicIcon />}
		</Button>
	);

	const chatButton = onChat ? (
		participants.length === 1 ? (
			<Button
				variant='circle'
				size='icon-md'
				aria-label={`Chat with ${participants[0].name}`}
				onClick={() => chat(participants[0])}
			>
				<MessageCircleIcon />
			</Button>
		) : (
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant='circle' size='icon-md' aria-label='Chat'>
						<MessageCircleIcon />
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent side='top' align='center' className='w-64'>
					<DropdownMenuLabel>Chat with</DropdownMenuLabel>
					{participants.map((person) => (
						<DropdownMenuItem key={person.name} onSelect={() => chat(person)}>
							<PersonLine person={person} />
						</DropdownMenuItem>
					))}
				</DropdownMenuContent>
			</DropdownMenu>
		)
	) : null;

	return (
		<>
			<span role='status' className='sr-only'>
				{announcement}
			</span>
			<Dialog open={!minimized} onOpenChange={(open) => (open ? undefined : onMinimizedChange(true))}>
				<DialogContent
					showCloseButton={false}
					// Described by the patient line when the huddle has one.
					{...(patient ? {} : { "aria-describedby": undefined })}
					data-slot='huddle-call'
					// Focus moves to the mini window's Open button, so it's never lost on the page.
					onCloseAutoFocus={(event) => {
						event.preventDefault();
						window.requestAnimationFrame(() => expandButton.current?.focus());
					}}
					className='w-[880px] bg-(--gray-900) text-(--gray-50)'
				>
					<div className='flex items-start justify-between gap-4 px-5 pt-4 pb-3'>
						<div className='flex min-w-0 flex-col gap-1'>
							<DialogTitle className='truncate pr-0 text-base text-(--gray-50)'>{title}</DialogTitle>
							{patient ? (
								// The description's own text classes would win over the line's; set the line's here.
								<DialogDescription asChild className='text-xs text-(--gray-200)'>
									<HuddlePatientLine patient={patient} />
								</DialogDescription>
							) : null}
							{status}
						</div>
						<Button
							variant='circle'
							size='icon-sm'
							aria-label='Minimize huddle'
							onClick={() => onMinimizedChange(true)}
						>
							<Minimize2Icon />
						</Button>
					</div>
					<div className='relative mx-5 aspect-video'>
						<div className={cn("grid size-full gap-2", participants.length > 1 && "grid-cols-2")}>
							<AnimatePresence initial={false}>
								{participants.map((person) => (
									<HuddleTile
										key={person.name}
										person={person}
										onCancel={live && !person.joined ? () => cancel(person.name) : undefined}
									/>
								))}
							</AnimatePresence>
						</div>
						<AnimatePresence>
							{cameraOff ? null : <SelfView key='self' className='top-auto bottom-3 w-1/5' />}
						</AnimatePresence>
					</div>
					<div className='flex items-center justify-center gap-2 px-5 py-4'>
						<Button
							variant='circle'
							size='icon-md'
							aria-label={cameraOff ? "Turn on camera" : "Turn off camera"}
							aria-pressed={cameraOff}
							data-off={cameraOff || undefined}
							className={offControl}
							onClick={() => setCameraOff((current) => !current)}
						>
							{cameraOff ? <VideoOffIcon /> : <VideoIcon />}
						</Button>
						{muteButton("icon-md")}
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant='circle' size='icon-md' aria-label='Add people'>
									<UserPlusIcon />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent side='top' align='center' className='w-72'>
								<DropdownMenuLabel>Add to huddle</DropdownMenuLabel>
								{canAdd.length ? (
									canAdd.map((person) => {
										const online = (person.presence ?? "online") === "online";
										return (
											<DropdownMenuItem
												key={person.name}
												disabled={!online}
												onSelect={() => {
													call(person);
													onAdd?.(person);
												}}
											>
												<PersonLine person={person} detail={online ? person.role : presenceWords[person.presence ?? "offline"]} />
											</DropdownMenuItem>
										);
									})
								) : (
									<DropdownMenuItem disabled>Everyone on shift is in the huddle</DropdownMenuItem>
								)}
							</DropdownMenuContent>
						</DropdownMenu>
						{chatButton}
						<Button variant='destructive' size='md' onClick={onEnd} className='ml-2 rounded-full'>
							<PhoneOffIcon />
							{live ? "End" : "Cancel"}
						</Button>
					</div>
				</DialogContent>
			</Dialog>
			<AnimatePresence>
				{minimized ? (
					<MiniWindow
						key='mini'
						title={title}
						patient={patient}
						left={miniLeft}
						participants={participants}
						cameraOff={cameraOff}
						status={status}
						mute={muteButton("icon-sm")}
						expandButton={expandButton}
						onExpand={() => onMinimizedChange(false)}
						onEnd={onEnd}
						live={live}
					/>
				) : null}
			</AnimatePresence>
		</>
	);
}

/**
 * The patient a huddle started on a patient's page is about: their avatar, "About Miller, Sarah", then where they are,
 * muted (the location left out in the mini window). One line, cut off with an ellipsis.
 */
function HuddlePatientLine({
	patient,
	compact = false,
	className,
	...props
}: React.ComponentProps<"p"> & { patient: HuddlePatient; compact?: boolean }) {
	return (
		<p
			data-slot='huddle-patient'
			className={cn("flex min-w-0 items-center gap-1.5 text-xs text-(--gray-200)", className)}
			{...props}
		>
			<Avatar size='xs' aria-hidden='true' className='size-4'>
				{patient.photo ? <AvatarImage src={patient.photo} alt='' /> : null}
				<AvatarFallback tone={patient.tone} className='text-[8px]'>
					{patient.initials}
				</AvatarFallback>
			</Avatar>
			<span className='min-w-0 truncate'>
				About <span className='font-semibold text-(--gray-50)'>{patient.name}</span>
				{/* A text node, not a span: read as one line, with its space. */}
				{patient.location && !compact ? ` · ${patient.location}` : null}
			</span>
		</p>
	);
}

/** An avatar, a name and a muted detail, for the Add people and Chat menus. */
function PersonLine({ person, detail = person.role }: { person: HuddlePerson; detail?: string }) {
	return (
		<span className='flex min-w-0 items-center gap-2'>
			<Avatar size='xs'>
				{person.photo ? <AvatarImage src={person.photo} alt='' /> : null}
				<AvatarFallback tone={person.tone}>{person.initials}</AvatarFallback>
			</Avatar>
			<span className='min-w-0 truncate'>
				{person.name}
				{detail ? <span className='text-muted-foreground'> · {detail}</span> : null}
			</span>
		</span>
	);
}

/**
 * The huddle shrunk: a small window over the app, bottom left past the sidebar, above the toasts. The first person on
 * (or still ringing) and the user's camera, then the call's time with Mute, Open and End. It keeps the call on while the
 * user works, as a Slack huddle does.
 */
function MiniWindow({
	title,
	patient,
	left,
	participants,
	cameraOff,
	status,
	mute,
	expandButton,
	onExpand,
	onEnd,
	live,
}: {
	title: string;
	patient?: HuddlePatient;
	left: number;
	participants: Participant[];
	cameraOff: boolean;
	status: React.ReactNode;
	mute: React.ReactNode;
	expandButton: React.RefObject<HTMLButtonElement | null>;
	onExpand: () => void;
	onEnd: () => void;
	live: boolean;
}) {
	const { prefersReducedMotion, resolve } = useMotionPreference();
	const shown = participants.find((person) => person.joined) ?? participants[0];
	return (
		<motion.section
			aria-label={patient ? `${title}, about ${patient.name}` : title}
			data-slot='huddle-mini'
			variants={prefersReducedMotion ? fadeVariants : arriveVariants}
			initial='initial'
			animate='animate'
			exit={{ opacity: 0, transition: resolve(exitTransition) }}
			style={{ left }}
			className='fixed bottom-4 z-(--z-floating) w-72 overflow-hidden rounded-card bg-(--gray-900) p-2 text-(--gray-50) shadow-2xl'
		>
			<div className='relative grid aspect-video'>
				{shown ? <HuddleTile person={shown} compact /> : null}
				<AnimatePresence>
					{cameraOff ? null : (
						<SelfView key='self' className='top-2 right-2 w-1/4 rounded-md border' />
					)}
				</AnimatePresence>
			</div>
			{patient ? <HuddlePatientLine patient={patient} compact className='px-1 pt-2' /> : null}
			<div className='flex items-center justify-between gap-2 pt-2 pl-1'>
				{status}
				<div className='flex items-center gap-1.5'>
					{mute}
					<Button ref={expandButton} variant='circle' size='icon-sm' aria-label='Open huddle' onClick={onExpand}>
						<Maximize2Icon />
					</Button>
					<Button
						variant='destructive'
						size='icon-sm'
						aria-label={live ? "End huddle" : "Cancel huddle"}
						onClick={onEnd}
						className='rounded-full'
					>
						<PhoneOffIcon />
					</Button>
				</div>
			</div>
		</motion.section>
	);
}

export { HuddleCall, joinNames, type HuddleCallProps, type HuddleInvite, type HuddlePatient, type HuddlePerson };
