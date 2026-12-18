import * as React from "react";
import { ListFilterIcon, XIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { LiveFeed, LiveFeedFilter, type LiveFeedEntry, type LiveFeedFilterId } from "@/components/data-display/live-feed";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/overlays/dropdown-menu";
import { enterTransition, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/forms/select";

import {
	ConsultNotetaker,
	ConsultPanelContent,
	ConsultTile,
	PathwayContent,
	bedsideAuthor,
	threadWith,
	useConsult,
	type AlertConsultState,
	type AlertDetailBedside,
	type AlertDetailData,
	type PatientConsultData,
} from "../alert-panel/alert-panel";
import type { CarePathwayDecision } from "../alert-panel/care-pathway";
import { useSessionState } from "../alert-panel/consult-session";
import type { DischargeDecision } from "../alert-panel/discharge-plan";
import type { KeepOrTransferDecision } from "../alert-panel/keep-or-transfer";
import type { BundleDecision } from "../alert-panel/sepsis-bundle";
import {
	ConsultMessages,
	useCareTeamChat,
	useNewIncoming,
	useUnreadMessages,
	type ConsultMessage,
} from "../alert-panel/consult-messages";
import { PagePanel, useHideToasts, usePatientHeaderActions } from "../side-panel";
import {
	SpecialistRequest,
	type RespondToSpecialistRequest,
	type SentSpecialistRequest,
	type SpecialistRequestDraft,
	type SpecialistRequestPatient,
} from "../specialist-request/specialist-request";
import { broadcastTo, rankSpecialists, type SpecialistNetwork } from "../specialist-request/specialist-ranking";
import { isAcceptedConsult, pageConsultStatus, pageSpecialistConsult } from "../specialist-request/page-consult";
import {
	answerSpecialistSession,
	cancelSpecialistRequest,
	openSpecialistConsult,
	receiveEhrConsultOrder,
	type EhrConsultOrderSource,
	closeSpecialistConsult,
	type DraftRecommendation,
	declineSpecialistSession,
	endSpecialistSession,
	removeSpecialistRequest,
	sendSpecialistRequest,
	specialistCalls,
	startSpecialistSession,
	useSpecialistRequestAsk,
	useSpecialistRequests,
	useSpecialistSession,
	useSpecialistSessionSteps,
	useSpecialistViewOn,
	withSpecialistSession,
} from "../specialist-request/specialist-request-store";
import { SpecialistConsultCard, consultUrgencyWords, noQuestionWords, type SpecialistConsult } from "../alert-panel/specialist-consult";
import { toast } from "@/components/feedback/sonner";
import { toastAlert } from "@/components/feedback/alert-toast";

import { useCurrentUser } from "../current-user";
import { FamilyUpdate, type FamilyRecipient } from "../family-update/family-update";
import {
	declineFamilyUpdate,
	editFamilyUpdate,
	sendFamilyUpdate,
	startFamilyUpdate,
	stopDraftingFamilyUpdate,
	takeFamilyUpdateAsk,
	useAddedFamilyContacts,
	useFamilyUpdate,
	useFamilyUpdateAsk,
	useFamilyUpdateHistory,
	useOpenFamilyQuestions,
	type FamilyUpdateDraft,
} from "../family-update/family-update-store";
import type { FamilyContact } from "../shared/family-contact";
import { AddEntryDialog, addFamilyContactFrom } from "./sections/chart-section";

// The patient page's Video consult and Messages (Nov 5, 2026, Intercept-Live "Video and Messages Interations",
// `219:16129`): the app header's two buttons open them as panels right of the page, full height, Video consult first.
// The call, its AI Notetaker and the thread with the bedside nurse are the alert panel's (`alert-panel.tsx`,
// `consult-messages.tsx`). Pathway (Nov 6, 2026, user's call: a side panel, as on the alert) shares the Messages panel's
// place, one at a time as on the alert panel, and shows the alert panel's own Pathway column (`PathwayContent`).

/**
 * The patient's pathways, for the page's Pathway panel: the details of their alerts that come with one (a pathway, a
 * sepsis bundle or a protocol), the alert to show first, then the others, and where each decision goes, by alert.
 */
type PatientPathways = {
	details: AlertDetailData[];
	onPathwayDecision?: (alertId: string, decision: CarePathwayDecision, detail: AlertDetailData) => void;
	onTransferDecision?: (alertId: string, decision: KeepOrTransferDecision, detail: AlertDetailData) => void;
	onBundleDecision?: (alertId: string, decision: BundleDecision) => void;
	onDischargeDecision?: (decision: DischargeDecision) => void;
};

/**
 * Opens the page's Pathway panel, in Messages' place, from anywhere on the patient's page (the Care plan's Open
 * pathway): it's kept in the patient's consult session, which the page's panels read.
 */
function useOpenPathwayPanel() {
	const [, setPathwayOpen] = useSessionState("pathwayOpen", false);
	const [, setMessagesOpen] = useSessionState("messagesOpen", false);
	const [, setAlertsOpen] = useSessionState("alertsOpen", false);
	return React.useCallback(() => {
		setMessagesOpen(false);
		setPathwayOpen(true);
	}, [setMessagesOpen, setPathwayOpen]);
}

/**
 * Opens the page's Alerts panel from the patient header's View alerts (Nov 9, 2026, user's call): an open call, Messages
 * or Pathway stays beside it (three panels at once). Kept in the patient's consult session, as the other panels.
 */
function useOpenAlertsPanel() {
	const [, setAlertsOpen] = useSessionState("alertsOpen", false);
	return React.useCallback(() => setAlertsOpen(true), [setAlertsOpen]);
}

/**
 * An alert's own way to its pathway, from its card in the Alerts panel (Nov 9, 2026, user's call: "without opening the
 * modal"): `toggle(alertId)` opens that alert's pathway in the Pathway panel, right of Alerts, which stays open (Messages
 * closes), or closes it when it's the one shown. `shownAlertId` is the alert whose pathway is showing.
 */
function useAlertPathwayPanel() {
	const [pathwayOpen, setPathwayOpen] = useSessionState("pathwayOpen", false);
	const [messagesOpen, setMessagesOpen] = useSessionState("messagesOpen", false);
	const [pathwayAlertId, setPathwayAlertId] = useSessionState<string | undefined>("pathwayAlert", undefined);
	const shownAlertId = pathwayOpen && !messagesOpen ? pathwayAlertId : undefined;
	const toggle = React.useCallback(
		(alertId: string) => {
			if (shownAlertId === alertId) {
				setPathwayOpen(false);
				return;
			}
			setPathwayAlertId(alertId);
			setMessagesOpen(false);
			setPathwayOpen(true);
		},
		[shownAlertId, setPathwayOpen, setPathwayAlertId, setMessagesOpen],
	);
	/** Opens the panel on this alert's pathway, or keeps it there (the Care Plan tab's Review / Open pathway). */
	const show = React.useCallback(
		(alertId: string) => {
			setPathwayAlertId(alertId);
			setMessagesOpen(false);
			setPathwayOpen(true);
		},
		[setPathwayOpen, setPathwayAlertId, setMessagesOpen],
	);
	return { shownAlertId, toggle, show };
}

/** Each panel's width, Figma's. Fixed: the call keeps its 352 × 248 shape at any width, and nothing needs resizing. */
const panelWidth = 416;

// The shadows fall to the right (Nov 5, 2026, user's call: "review the shadows, are to the right"): each panel sits
// under whatever is on its left, the page or the call. The canvas sits under the shell's page panel slot in the stacking
// order, so a panel can't show the page's shadow from below: each panel draws it as an inset on its own left edge, and
// casts none itself. The same shadow on both (user's call, same day: "use the shadow 1 in 2"; Messages had Figma's 8%).
const panelShadow = "shadow-[inset_16px_0_32px_-16px_oklch(0_0_0/5%)]";

/**
 * A panel right of the page, in the shell's page panel slot: a 60px header (its title, `lg` medium, and one control on
 * the right) over a rule, then its content. It slides open by growing its width (`enterTransition`, as the shell's side
 * panels), so the page narrows beside it; instant under reduced motion. `onOpened` runs once it's open.
 */
function PatientPanel({
	id,
	title,
	open,
	action,
	onOpened,
	onKeyDown,
	className,
	children,
}: {
	id: string;
	title: string;
	open: boolean;
	/** The header's control, right of the title. */
	action?: React.ReactNode;
	onOpened?: (heading: HTMLHeadingElement | null) => void;
	onKeyDown?: React.KeyboardEventHandler<HTMLElement>;
	className?: string;
	children: React.ReactNode;
}) {
	const { resolve } = useMotionPreference();
	const heading = React.useRef<HTMLHeadingElement>(null);
	return (
		<AnimatePresence initial={false}>
			{open ? (
				<motion.aside
					key={id}
					id={id}
					aria-labelledby={`${id}-title`}
					initial={{ width: 0 }}
					animate={{ width: panelWidth }}
					exit={{ width: 0 }}
					transition={resolve(enterTransition)}
					onAnimationComplete={(definition) => {
						if ((definition as { width?: number }).width === panelWidth) onOpened?.(heading.current);
					}}
					onKeyDown={onKeyDown}
					className={cn("relative h-full shrink-0 overflow-hidden border-l border-border bg-background", className)}
				>
					{/* At the panel's width and kept to its right edge, so the content slides in with the edge without reflowing. */}
					<div className='absolute inset-y-0 right-0 flex flex-col' style={{ width: panelWidth }}>
						<div className='flex h-15 shrink-0 items-center gap-4 border-b border-border px-4'>
							<h2
								ref={heading}
								id={`${id}-title`}
								tabIndex={-1}
								// 16px semibold, 8px in, as Figma's title (a Breadcrumb `sm` page; Intercept-Live `221:18234`, Nov 6, 2026).
							className='min-w-0 flex-1 truncate px-2 text-base font-semibold text-foreground outline-none'
							>
								{title}
							</h2>
							{action}
						</div>
						{children}
					</div>
				</motion.aside>
			) : null}
		</AnimatePresence>
	);
}

/* -------------------------------------------------------------------------- */
/* Messages filter                                                            */
/* -------------------------------------------------------------------------- */

/** Who sent a message: the clinician, the thread's nurse, or someone else at the bedside by name. */
const senderOf = (message: ConsultMessage) => (message.from === "you" ? "you" : (message.by ?? "nurse"));

/** What the thread shows: the senders left out, and whether only photos show. */
type MessagesFilterState = { hidden: string[]; photosOnly: boolean };

const noFilter: MessagesFilterState = { hidden: [], photosOnly: false };

/**
 * The Messages panel's filter (Nov 5, 2026, Intercept-Live `222:18380`; user's call: by sender and photos): a ghost
 * `list-filter` button, on the hover fill while a filter is on, opening a menu. From: a checkbox per sender in the thread
 * (the nurse, anyone else at the bedside who sent something, You), all checked at first; then Photos only (the bedside's
 * pictures of a monitor, a blood gas); then Show all while anything is filtered. The menu stays open while boxes are
 * ticked.
 */
function MessagesFilter({
	messages,
	nurse,
	value,
	onValueChange,
}: {
	messages: readonly ConsultMessage[];
	/** The thread's nurse, "Kelly Ortiz, RN". */
	nurse: string;
	value: MessagesFilterState;
	onValueChange: (value: MessagesFilterState) => void;
}) {
	// The nurse first, then the others at the bedside in the order they first wrote, then You.
	const others = [...new Set(messages.map(senderOf))].filter((sender) => sender !== "nurse" && sender !== "you");
	const senders = [
		{ key: "nurse", label: nurse },
		...others.map((sender) => ({ key: sender, label: sender })),
		{ key: "you", label: "You" },
	];
	const filtered = value.hidden.length > 0 || value.photosOnly;
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant='ghost'
					size='icon-md'
					aria-label={filtered ? "Filter messages, filtered" : "Filter messages"}
					className={cn(filtered && "bg-accent")}
				>
					<ListFilterIcon aria-hidden='true' />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align='end'>
				<DropdownMenuLabel>From</DropdownMenuLabel>
				{senders.map(({ key, label }) => (
					<DropdownMenuCheckboxItem
						key={key}
						checked={!value.hidden.includes(key)}
						onCheckedChange={(checked) =>
							onValueChange({
								...value,
								hidden: checked ? value.hidden.filter((item) => item !== key) : [...value.hidden, key],
							})
						}
						onSelect={(event) => event.preventDefault()}
					>
						{label}
					</DropdownMenuCheckboxItem>
				))}
				<DropdownMenuSeparator />
				<DropdownMenuCheckboxItem
					checked={value.photosOnly}
					onCheckedChange={(checked) => onValueChange({ ...value, photosOnly: checked })}
					onSelect={(event) => event.preventDefault()}
				>
					Photos only
				</DropdownMenuCheckboxItem>
				{filtered ? (
					<>
						<DropdownMenuSeparator />
						<DropdownMenuItem onSelect={() => onValueChange(noFilter)}>Show all</DropdownMenuItem>
					</>
				) : null}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

/* -------------------------------------------------------------------------- */
/* Panels                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * The patient page's video consult, messages with the bedside nurse and pathway, in panels right of the page (Intercept-Live
 * `219:16129`, Nov 5, 2026). The app header's Video consult opens the call's panel and rings the bedside at once (the
 * call, then the AI Notetaker under it, its button in the panel's header); pressed again (it's an icon then), it ends
 * the call and closes the panel. The call's own End leaves the panel open, the notes still to come, with Video consult in
 * the tile to call again. Messages opens the thread to the right of the call (it takes focus in its field); its × or the
 * header's pressed Messages closes it, and so does Escape inside it. A new message from the bedside opens it on its own,
 * without moving focus, as on the alert panel. The header's unread count is the thread's. Mounted per patient (keyed by
 * the page): switching patient or going Back ends the call. The call, its notetaker and the thread are the patient's
 * consult session (`consult-session.tsx`): opened from the alert panel's patient name, the page picks them up as they
 * were, the call still on with its panel open and Messages open or closed (Nov 5, 2026, user's call).
 *
 * With `pathways`, the header's Pathway opens the alert's Pathway column as a panel in Messages' place (Nov 6, 2026):
 * the pathway to review, edit, accept or decline, then what it runs (the sepsis bundle, the DKA protocol, the bedside
 * tasks) and keep or transfer, as on the alert. What's being done on it (a dose edit, a note, a decline's reason) and
 * whether it's open go with the consult session too, both ways between here and the alert panel. With more than one
 * alert's pathway, a select at its top picks the alert. Its × or the header's pressed Pathway closes it; Escape closes
 * an open edit or form first.
 *
 * Inside the patient's `ConsultSessionScope`, which the page provides around everything on it.
 */
function PatientConsultPanels({
	data,
	pathways,
	defaultConsult = "idle",
	defaultPathway,
	onOpenConsult,
	onOpenMessages,
	onConsultNote,
	onSendMessage,
	onConsultOpenChange,
}: {
	data: PatientConsultData;
	/** The call as the panels open: `live` for a consult request answered on the patient's page, its panel open. */
	defaultConsult?: AlertConsultState;
	/** Opens with this alert's pathway out, scrolled to `focus` (a notice's Review referrals). */
	defaultPathway?: { alertId?: string; focus?: "discharge" };
	pathways?: PatientPathways;
	/** The call's panel opened (the call rings). */
	onOpenConsult?: () => void;
	/** The messages panel opened from the header. */
	onOpenMessages?: () => void;
	/** The clinician approved the AI Notetaker's draft. */
	onConsultNote?: (note: string) => void;
	/** A message the clinician sent the bedside nurse. */
	onSendMessage?: (text: string) => void;
	/** The call's panel opened or closed (and closed as the panels leave), e.g. for the address's `panels`. */
	onConsultOpenChange?: (open: boolean) => void;
}) {
	const [consult, setConsult] = useConsult(defaultConsult);
	// Who the call rings: the bedside nurse, or someone else on the hospital's team picked in the care team panel (its
	// video icon, PRD Care team CTM-021). The thread stays the bedside nurse's.
	const [callee, setCallee] = React.useState<AlertDetailBedside | null>(null);
	// A consult's specialist in the call (PRD Specialty Care Access SCA-040, SCA-041): started from the consult card or
	// answered when the specialist calls, the session opens this panel, rings the bedside if no call is on, and adds the
	// specialist to the call. Ending the call ends the session.
	const session = useSpecialistSession(data.patientId);
	const guest =
		session && session.status !== "incoming"
			? {
					name: session.specialist.name,
					role: session.specialist.specialty,
					initials: session.specialist.initials,
					tone: session.specialist.tone,
					status: session.status,
				}
			: undefined;
	const callData = { ...data, ...(callee ? { bedside: callee } : null), guest };
	// A call picked up from the alert panel opens with its panel; Messages as they were there.
	const [consultOpen, setConsultOpen] = React.useState(consult !== "idle");
	const consultOpenChange = React.useRef(onConsultOpenChange);
	consultOpenChange.current = onConsultOpenChange;
	React.useEffect(() => consultOpenChange.current?.(consultOpen), [consultOpen]);
	React.useEffect(() => () => consultOpenChange.current?.(false), []);
	const [messagesOpen, setMessagesOpen] = useSessionState("messagesOpen", false);
	// Pathway shares Messages' place: one at a time.
	const [pathwayOpen, setPathwayOpen] = useSessionState("pathwayOpen", false);
	// Alerts (`PatientAlertsPanel`) stays open beside either (Nov 9, 2026, user's call: three panels at once: the call,
	// Alerts, and Messages or Pathway).
	const pathwayDetails = pathways?.details ?? [];
	const [pathwayAlertId, setPathwayAlertId] = useSessionState<string | undefined>("pathwayAlert", undefined);
	const pathwayDetail = pathwayDetails.find((detail) => detail.alert.id === pathwayAlertId) ?? pathwayDetails[0];
	const pathwayShown = pathwayOpen && !messagesOpen && Boolean(pathwayDetail);
	// Opened at an alert's pathway (a notice's Review referrals): its pathway out, in Messages' place.
	React.useEffect(() => {
		if (!defaultPathway) return;
		if (defaultPathway.alertId) setPathwayAlertId(defaultPathway.alertId);
		setMessagesOpen(false);
		setPathwayOpen(true);
		// eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the page opens.
	}, []);
	const pathwayEscape = React.useRef<(() => boolean) | null>(null);
	// The field takes focus when the clinician opens the thread, not when a new message opens it.
	const [focusMessages, setFocusMessages] = React.useState(false);
	const [notetakerSlot, setNotetakerSlot] = React.useState<HTMLDivElement | null>(null);
	const [noteSlot, setNoteSlot] = React.useState<HTMLDivElement | null>(null);
	// The call's microphone, so the notetaker stops transcribing the clinician while they're muted.
	const [micMuted, setMicMuted] = React.useState(false);
	// Care team chat: the conversation with the bedside nurse, the same one the Messages tab and page show (PRD Clinical
	// communication COM-011), in the layout's shared conversations.
	const chat = useCareTeamChat(data, onSendMessage);
	const { messages, send: sendMessage, typing: nurseTyping } = chat;
	if (useNewIncoming(chat.arrivals) && !messagesOpen) {
		setFocusMessages(false);
		setMessagesOpen(true);
		setPathwayOpen(false);
	}
	const unread = useUnreadMessages(chat.arrivals, messagesOpen, chat.seen);
	const [filter, setFilter] = React.useState<MessagesFilterState>(noFilter);
	const nurse = threadWith(data.bedside);

	// Closing the call's panel ends the call: no call runs out of sight.
	const closeConsult = () => {
		setConsult("idle");
		setConsultOpen(false);
		setCallee(null);
		endSpecialistSession(data.patientId);
	};
	const ring = (person: AlertDetailBedside | null) => {
		setCallee(person);
		setConsultOpen(true);
		setConsult("connecting");
		onOpenConsult?.();
	};

	// Each time the session is started, answered or asked to be shown: the panel opens, and rings the bedside when no call
	// is on (one call of three, SCA-040). Not on mount: a session already on comes back with the call as it was.
	const sessionSeen = React.useRef(session?.count ?? 0);
	React.useEffect(() => {
		if (!session || session.status === "incoming" || session.count === sessionSeen.current) return;
		sessionSeen.current = session.count;
		if (consult === "idle") ring(callee);
		else setConsultOpen(true);
		// eslint-disable-next-line react-hooks/exhaustive-deps -- on each ask, with the call as it is then.
	}, [session?.count, session?.status]);

	usePatientHeaderActions({
		videoConsultOpen: consultOpen,
		onVideoConsult: () => {
			if (consultOpen) {
				closeConsult();
				return;
			}
			ring(null);
		},
		// Someone else on the hospital's team: rings them, or leaves a call with them that's already on as it is. A call
		// with someone else gives way to it.
		onVideoConsultWith: (person) => {
			const current = callee ?? data.bedside;
			if (consultOpen && consult !== "idle" && current?.name === person.name) return;
			ring(person.name === data.bedside?.name ? null : person);
		},
		messagesOpen,
		unreadMessages: unread,
		onOpenMessages: () => {
			if (messagesOpen) {
				setMessagesOpen(false);
				return;
			}
			setFocusMessages(true);
			setPathwayOpen(false);
			setMessagesOpen(true);
			onOpenMessages?.();
		},
		// No Pathway in the header (Nov 9, 2026, user's call: a pathway belongs to the alert that suggests it, not to the
		// patient): the panel opens from the alert, through the Overview's Care plan (Review / Open pathway), and closes
		// with its own ×.
	});

	return (
		<PagePanel>
			<PatientPanel
				id='patient-video-consult'
				title='Video consult'
				open={consultOpen}
				action={
					// The notetaker's button, then × (Nov 9, 2026, user's call; none since Nov 6), 8px apart, as Messages'. × does
					// what the app header's "Close video consult" does: closes the panel, which ends the call.
					<div className='flex shrink-0 items-center gap-2'>
						<div ref={setNotetakerSlot} className='flex shrink-0 items-center empty:hidden' />
						<Button variant='ghost' size='icon-md' aria-label='Close video consult' onClick={closeConsult}>
							<XIcon aria-hidden='true' />
						</Button>
					</div>
				}
				onOpened={(heading) => heading?.focus({ preventScroll: true })}
				className={cn(panelShadow, "order-1")}
			>
				<div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pt-6 pb-4'>
					<ConsultPanelContent
						data={callData}
						tile={
							<ConsultTile
								data={callData}
								state={consult}
								onEnd={() => {
									setConsult("idle");
									endSpecialistSession(data.patientId);
								}}
								onStart={() => setConsult("connecting")}
								onMutedChange={setMicMuted}
							/>
						}
						notetaker={
							<ConsultNotetaker
								data={callData}
								live={consult === "live"}
								muted={micMuted}
								onApprove={onConsultNote}
								actionSlot={notetakerSlot}
								noteSlot={noteSlot}
							/>
						}
					/>
				</div>
				{/* Add a note, pinned under the scrolling content, 16px from the panel's bottom (Intercept-Live `230:6415`). */}
				<div ref={setNoteSlot} className='shrink-0 px-6 pb-4 empty:hidden' />
			</PatientPanel>
			<PatientPanel
				id='patient-messages'
				title='Care team chat'
				open={messagesOpen}
				action={
					// The filter, then ×, 8px apart (Intercept-Live `222:18380`).
					<div className='flex shrink-0 items-center gap-2'>
						<MessagesFilter
							messages={messages}
							nurse={nurse}
							value={filter}
							onValueChange={setFilter}
						/>
						<Button variant='ghost' size='icon-md' aria-label='Close care team chat' onClick={() => setMessagesOpen(false)}>
							<XIcon aria-hidden='true' />
						</Button>
					</div>
				}
				onKeyDown={(event) => {
					// Escape in the filter's menu (a portal, outside the panel's DOM) closes only the menu.
					if (event.key === "Escape" && event.currentTarget.contains(event.target as Node)) setMessagesOpen(false);
				}}
				className={cn(panelShadow, "order-3")}
			>
				{/* 24px bottom: the thread pulls its field 8px down, to Figma's 16px. */}
				<div className='flex min-h-0 flex-1 flex-col px-6 pt-6 pb-6'>
					<ConsultMessages
						messages={messages}
						onSend={sendMessage}
						nurse={nurse}
						patientName={`${data.patient.firstName} ${data.patient.lastName}`}
						patientId={data.patientId}
						contact={bedsideAuthor(data.bedside)}
						onAttach={(attachment) => sendMessage("", undefined, attachment)}
						typing={nurseTyping}
						autoFocus={focusMessages}
						filter={
							filter.hidden.length || filter.photosOnly
								? (message) =>
										!filter.hidden.includes(senderOf(message)) && (!filter.photosOnly || Boolean(message.photo))
								: undefined
						}
					/>
				</div>
			</PatientPanel>
			<PatientPanel
				id='patient-pathway'
				title='Pathway'
				open={pathwayShown}
				action={
					<Button variant='ghost' size='icon-md' aria-label='Close pathway' onClick={() => setPathwayOpen(false)}>
						<XIcon aria-hidden='true' />
					</Button>
				}
				onOpened={(heading) => heading?.focus({ preventScroll: true })}
				onKeyDown={(event) => {
					// Escape closes an open dose edit, decline or form first, then the panel. Not from a select's list (a
					// portal, outside the panel's DOM).
					if (event.key !== "Escape" || !event.currentTarget.contains(event.target as Node)) return;
					if (!pathwayEscape.current?.()) setPathwayOpen(false);
				}}
				className={cn(panelShadow, "order-3")}
			>
				{pathwayDetail ? (
					// The alert panel's Pathway column: 24px in, its parts 16px apart, its decision stuck to the bottom.
					<div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6'>
						{pathwayDetails.length > 1 ? (
							<Select value={pathwayDetail.alert.id} onValueChange={setPathwayAlertId}>
								<SelectTrigger size='sm' aria-label='Alert' className='w-full'>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{pathwayDetails.map((detail) => (
										<SelectItem key={detail.alert.id} value={detail.alert.id}>
											{detail.alert.title}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						) : null}
						<PathwayContent
							key={pathwayDetail.alert.id}
							data={pathwayDetail}
							onPathwayDecision={
								pathways?.onPathwayDecision &&
								((decision) => pathways.onPathwayDecision?.(pathwayDetail.alert.id, decision, pathwayDetail))
							}
							onTransferDecision={
								pathways?.onTransferDecision &&
								((decision) => pathways.onTransferDecision?.(pathwayDetail.alert.id, decision, pathwayDetail))
							}
							onBundleDecision={
								pathways?.onBundleDecision &&
								((decision) => pathways.onBundleDecision?.(pathwayDetail.alert.id, decision))
							}
							onDischargeDecision={pathways?.onDischargeDecision}
							escapeRef={pathwayEscape}
							fill
							focusDischarge={defaultPathway?.focus === "discharge"}
						/>
					</div>
				) : null}
			</PatientPanel>
		</PagePanel>
	);
}

/**
 * The page's Alerts panel (Nov 9, 2026, user's call): every alert of the patient, the unresolved at the top, opened by
 * the patient header's View alerts. It stays open beside the call and Messages or Pathway (three panels at once; an
 * alert's Pathway opens right of it), and the panels keep their order with CSS `order`: the call, Alerts, then
 * Messages or Pathway. × or Escape closes it.
 * It lists the alerts itself, so the shell's alert toasts hide while it's open, as with the live feed.
 */
function PatientAlertsPanel({ children }: { children: React.ReactNode }) {
	const [alertsOpen, setAlertsOpen] = useSessionState("alertsOpen", false);
	useHideToasts(alertsOpen);
	return (
		<PagePanel>
			<PatientPanel
				id='patient-alerts'
				title='Alerts'
				open={alertsOpen}
				action={
					<Button variant='ghost' size='icon-md' aria-label='Close alerts' onClick={() => setAlertsOpen(false)}>
						<XIcon aria-hidden='true' />
					</Button>
				}
				onOpened={(heading) => heading?.focus({ preventScroll: true })}
				onKeyDown={(event) => {
					// Not from an alert's menus or forms in a portal, outside the panel's DOM.
					if (event.key === "Escape" && event.currentTarget.contains(event.target as Node)) setAlertsOpen(false);
				}}
				// Between the call and Messages / Pathway, whichever opened first, so an alert's pathway opens on its right.
				className={cn(panelShadow, "order-2")}
			>
				<div className='flex min-h-0 flex-1 flex-col overflow-y-auto p-6'>{children}</div>
			</PatientPanel>
		</PagePanel>
	);
}

/**
 * The page's Live feed (Nov 11, 2026, user's calls: "this patient's feed", "like a log, not just alerts", "keep
 * historical data"): the patient's log (`PatientLiveLog`), opened by the patient header's Live feed. It stays open beside
 * the other panels, right of Alerts (CSS `order`, as Alerts). × or Escape closes it, and the shell's alert toasts hide
 * while it's open, as with the app's feed.
 */
function PatientLiveFeedPanel({ entries }: { entries: LiveFeedEntry[] }) {
	const [feedOpen, setFeedOpen] = useSessionState("feedOpen", false);
	const [hiddenKinds, setHiddenKinds] = React.useState<LiveFeedFilterId[]>([]);
	useHideToasts(feedOpen);
	return (
		<PagePanel>
			<PatientPanel
				id='patient-live-feed'
				title='Live feed'
				open={feedOpen}
				action={
					// The filter, then ×, 8px apart, as the Messages panel's.
					<div className='flex shrink-0 items-center gap-2'>
						<LiveFeedFilter entries={entries} value={hiddenKinds} onValueChange={setHiddenKinds} />
						<Button variant='ghost' size='icon-md' aria-label='Close live feed' onClick={() => setFeedOpen(false)}>
							<XIcon aria-hidden='true' />
						</Button>
					</div>
				}
				onOpened={(heading) => heading?.focus({ preventScroll: true })}
				onKeyDown={(event) => {
					// Not from the filter's menu (a portal, outside the panel's DOM).
					if (event.key === "Escape" && event.currentTarget.contains(event.target as Node)) setFeedOpen(false);
				}}
				className={cn(panelShadow, "order-2")}
			>
				<div className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
					<LiveFeed entries={entries} hiddenKinds={hiddenKinds} emptyText='Nothing has happened for this patient yet.' className='p-6' />
				</div>
			</PatientPanel>
		</PagePanel>
	);
}

/** What the page's Family update panel needs (PRD Family update): the patient, their contact and Intercept Live's draft. */
type PatientFamilyUpdateSource = {
	patientName: string;
	patientFirstName: string;
	hospital: string;
	/** The family contacts on the hospital's record, the designated one first (FAM-010); none shows No contact. */
	contacts?: FamilyContact[];
	/** What Intercept Live drafts from the record as it stands now; none opens on Couldn't draft. */
	draft?: FamilyUpdateDraft;
	/**
	 * The signed-in clinician (the care team's `you`), named on each update they send or decide not to send, in the panel's
	 * History (FAM-070), and as the family's sender when there's no draft to say who's writing.
	 */
	sender?: string;
};

/**
 * The page's Family update panel (PRD Family update FAM-020), right of the page like the Live feed, so the chart stays
 * in view while the clinician reads the draft. Create › Update family opens it (`askForFamilyUpdate`) and starts the
 * draft the first time; the header's Family updates opens and closes it (`usePatientHeaderActions`). The update lives in the store, so closing the panel keeps it as it was, unsent (FAM-040). Once
 * it's sent or not sent, New update starts the next; the patient's History, every update sent and not sent, is under it
 * (FAM-070). × or Escape closes it; the shell's toasts hide while it's open, so they never cover Send update.
 */
function PatientFamilyUpdatePanel({ patientId, source }: { patientId: string; source: PatientFamilyUpdateSource }) {
	const [open, setOpen] = React.useState(false);
	const [addingContact, setAddingContact] = React.useState(false);
	const ask = useFamilyUpdateAsk();
	const history = useFamilyUpdateHistory(patientId);
	// The family's messages waiting for an answer (FAM-021): above the update, which reads as the reply.
	const questions = useOpenFamilyQuestions(patientId);
	const draftText = source.draft?.text;
	const added = useAddedFamilyContacts(patientId);
	// The record's contacts first, then those added in Intercept (FAM-011): the update can go to any of them.
	const contacts = React.useMemo<FamilyRecipient[]>(
		() => [...(source.contacts ?? []), ...added.map((contact) => ({ ...contact, added: true }))],
		[source.contacts, added],
	);
	const hasContact = contacts.length > 0;
	React.useEffect(() => {
		// An ask for this patient, made here or before the page opened (a card's "…" › Update family), taken once.
		if (!ask || ask.patientId !== patientId || !takeFamilyUpdateAsk(ask.count)) return;
		setOpen(true);
		// Nothing to draft without a contact: the panel says so (FAM-010).
		if (hasContact) startFamilyUpdate(patientId, draftText);
	}, [ask, patientId, hasContact, draftText]);
	useHideToasts(open);
	const state = useFamilyUpdate(patientId);
	const { draft } = source;
	// The header's Family updates (intercept.ds `app-header`, Dec 14, 2026) opens the panel to look: the update in hand and
	// its History. A draft starts only when there's no update yet; after one was sent, New update starts the next. Pressed
	// while the panel is open, it closes it.
	usePatientHeaderActions({
		familyUpdatesOpen: open,
		onOpenFamilyUpdates: () => {
			if (open) {
				setOpen(false);
				return;
			}
			setOpen(true);
			if (hasContact && !state) startFamilyUpdate(patientId, draftText);
		},
	});

	return (
		<PagePanel>
			<PatientPanel
				id='patient-family-update'
				title='Family update'
				open={open}
				action={
					<Button variant='ghost' size='icon-md' aria-label='Close family update' onClick={() => setOpen(false)}>
						<XIcon aria-hidden='true' />
					</Button>
				}
				onOpened={(heading) => heading?.focus({ preventScroll: true })}
				onKeyDown={(event) => {
					if (event.key === "Escape" && event.currentTarget.contains(event.target as Node)) setOpen(false);
				}}
				className={cn(panelShadow, "order-2")}
			>
				<FamilyUpdate
					patientFirstName={source.patientFirstName}
					hospital={source.hospital}
					contacts={contacts}
					onAddContact={() => setAddingContact(true)}
					draft={draft}
					state={state}
					onEdit={(text) => editFamilyUpdate(patientId, text)}
					onStop={() => stopDraftingFamilyUpdate(patientId)}
					history={history}
					questions={questions}
					onNewUpdate={() => startFamilyUpdate(patientId, draftText)}
					onDecline={(reason, note) =>
						declineFamilyUpdate(patientId, { reason, note, by: source.sender ?? draft?.from ?? "Your care team" })
					}
					onSend={(to) =>
						sendFamilyUpdate(patientId, {
							patientName: source.patientName,
							to,
							sentBy: source.sender ?? draft?.from ?? "Your care team",
							draft: {
								from: draft?.from ?? source.sender ?? "Your care team",
								hospital: draft?.hospital ?? source.hospital,
								callNumber: draft?.callNumber ?? "",
							},
						})
					}
				/>
				{/* The Family contact cards' "+" form: who's added here joins those cards too, and is picked in To. */}
				<AddEntryDialog
					cardKey='familyContact'
					open={addingContact}
					onOpenChange={setAddingContact}
					onAdd={(values) => addFamilyContactFrom(patientId, values)}
				/>
			</PatientPanel>
		</PagePanel>
	);
}

/** What the page's Request specialist panel needs: the patient, the network, Intercept's draft and the consult service. */
type PatientSpecialistRequestSource = {
	patient: SpecialistRequestPatient;
	network: SpecialistNetwork;
	draft?: SpecialistRequestDraft;
	/** Send request, for the app. */
	onSend?: (request: SentSpecialistRequest) => void;
	/** The specialists' answers (the consult service; the prototype's simulation). */
	respond?: RespondToSpecialistRequest;
	/** The AI Notetaker's draft of each recommendation (SCA-043): the specialist's form starts from it. */
	draftRecommendation?: DraftRecommendation;
	/** A consult order from the hospital's EHR (SCA-015), for the prototype's Prototype › EHR consult order. */
	ehrConsultOrder?: EhrConsultOrderSource;
	/** The patient's attending of record, from their care team: who places an EHR consult order. */
	attending?: { name: string; role?: string };
};

/**
 * An EHR consult order for the patient reaches the platform (SCA-015): routed as the platform routes one nobody picks
 * from, every eligible specialist available now for Emergent, else the top-ranked one; nobody eligible, and it's No
 * specialist available. Outside the ICU the cart check comes before the video consult. Returns the consult's id.
 */
function receivePatientEhrOrder(patientId: string, source: PatientSpecialistRequestSource) {
	const order = source.ehrConsultOrder?.(source.patient, source.attending);
	const hospital = source.network.hospitals.find((entry) => entry.name === source.patient.hospital);
	if (!order || !hospital) return undefined;
	const { ranked } = rankSpecialists({
		network: source.network,
		hospital,
		specialty: order.specialty,
		urgency: order.urgency,
		patientId,
	});
	const recipients = (order.urgency === "emergent" ? broadcastTo(ranked) : ranked.slice(0, 1)).map((item) => item.specialist.id);
	return receiveEhrConsultOrder(
		patientId,
		{ ...order, placedAt: Date.now(), cartCheck: !/\bICU\b/.test(source.patient.location ?? "") },
		{
			recipients,
			packet: source.draft?.packet ?? [],
			respond: source.respond,
			patient: source.patient,
			draftRecommendation: source.draftRecommendation,
		},
	);
}

/**
 * The patient's specialist consults, newest first (PRD Specialty Care Access SCA-060): those the app has (`consults`,
 * e.g. Scenario 5's, on the alert they started from) and those sent from this page, as the card shows them. A request
 * that was cancelled never became a consult and is left out; one nobody accepted stays, as the clinician still has to
 * try again or transfer.
 */
function usePatientSpecialistConsults(
	patientId: string,
	source: PatientSpecialistRequestSource | undefined,
	consults: SpecialistConsult[] = [],
) {
	const sent = useSpecialistRequests(patientId);
	const session = useSpecialistSession(patientId);
	const sessionSteps = useSpecialistSessionSteps();
	return React.useMemo(
		() =>
			[
				...consults,
				...(source
					? sent
							// A cancelled request never became a consult; a cancelled EHR order did, and reads Cancelled (SCA-AC-12).
							.filter((item) => !item.progress.cancelled || item.ehrOrder)
							.map((item) => pageSpecialistConsult(item, source.network, source.patient))
					: []),
			]
				// "In session" while the specialist is in the call, and the session's steps among the consult's (SCA-041).
				.map((consult) => withSpecialistSession(consult, session, sessionSteps))
				.sort((a, b) => b.requestedAt.localeCompare(a.requestedAt)),
		[consults, sent, source, session, sessionSteps],
	);
}

/** Who a consult's session adds to the call. */
function sessionSpecialist(consult: SpecialistConsult) {
	const specialist = consult.specialist;
	return {
		name: specialist?.name ?? consult.specialty,
		specialty: specialist?.specialty ?? consult.specialty,
		initials: specialist?.initials ?? "",
		tone: specialist?.tone,
	};
}

/**
 * The specialist's call, ringing (SCA-041): an incoming consult request's toast, with the specialist as the caller, the
 * consult's question as the reason, **Decline** and **Answer**. It rings through muted toasts and open panels, as any
 * incoming call, and leaves once answered, declined or ended. Answer opens the page's Video consult with the specialist
 * in it.
 */
function useSpecialistCallToast(
	patientId: string,
	patient: PatientSpecialistRequestSource["patient"] | undefined,
	consults: SpecialistConsult[],
) {
	const session = useSpecialistSession(patientId);
	// Not while the prototype shows the specialist's side: it rings once the clinician's is back.
	const elsewhere = useSpecialistViewOn();
	const incoming = session?.status === "incoming" && !elsewhere ? session : undefined;
	const consult = incoming && consults.find((item) => item.id === incoming.consultId);
	const latest = React.useRef({ consult, patient });
	latest.current = { consult, patient };
	const id = incoming ? `specialist-call-${incoming.consultId}` : undefined;
	React.useEffect(() => {
		if (!incoming || !id) return;
		const { consult: shown, patient: who } = latest.current;
		toastAlert({
			id,
			severity: "consult-request",
			title: shown ? `${shown.specialty} consult · ${consultUrgencyWords[shown.urgency]}` : "Specialist consult",
			firedAt: new Date(incoming.at).toISOString(),
			requester: {
				name: incoming.specialist.name,
				role: incoming.specialist.specialty,
				site: "Specialist network",
				initials: incoming.specialist.initials,
				tone: incoming.specialist.tone,
			},
			patientName: who?.name ?? "",
			location: [who?.hospital, who?.location].filter(Boolean).join(" · "),
			reason: shown ? shown.question || noQuestionWords : undefined,
			onAnswer: () => answerSpecialistSession(patientId),
			onDecline: () => declineSpecialistSession(patientId),
		});
		return () => {
			toast.dismiss(id);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- once per call.
	}, [id]);
}

/** What the panel shows: the request form, or one consult. */
type SpecialistPanelView = { kind: "form" } | { kind: "consult"; id: string };

/**
 * The page's Specialist consult panel (PRD Specialty Care Access §3, SCA-060), right of the page like Alerts and the Live
 * feed, so the chart stays in view. It shows one of three things:
 * - **Request specialist** (the app header's + › Request specialist, `askForSpecialistRequest`): the request form with
 *   the ranked list (`SpecialistRequest`).
 * - A request sent from here, until a specialist accepts: its offers in real time, Cancel request, and what's left when
 *   nobody accepts (Try again, Change urgency).
 * - **Specialist consult** (the Overview's card, `openSpecialistConsult`; and a request once accepted, in place): the
 *   Specialist consult card, the alert's, read only.
 * Sent requests live in the store, not the panel, so closing it never loses one. × or Escape closes it; the shell's
 * toasts hide while it's open, so they never cover Send.
 */
function PatientSpecialistConsultPanel({
	patientId,
	source,
	consults = [],
	onDecide,
}: {
	patientId: string;
	source?: PatientSpecialistRequestSource;
	/** The consults the app has for the patient, read only here (Scenario 5's, from its alert). */
	consults?: SpecialistConsult[];
	/** Decide in Orders, for a request sent from here once a recommendation is in (SCA-052): the page's Orders tab. */
	onDecide?: () => void;
}) {
	const user = useCurrentUser();
	const [open, setOpen] = React.useState(false);
	const [view, setView] = React.useState<SpecialistPanelView>({ kind: "form" });
	const ask = useSpecialistRequestAsk();
	const seen = React.useRef(ask?.count);
	React.useEffect(() => {
		if (!ask || ask.count === seen.current) return;
		seen.current = ask.count;
		if (ask.patientId !== patientId) return;
		if (ask.ehrOrder) {
			// The order arrives on its own; the prototype shows it where it lands, the consult's card.
			const id = source && receivePatientEhrOrder(patientId, source);
			if (id) openSpecialistConsult(patientId, id);
			return;
		}
		setView(ask.consultId ? { kind: "consult", id: ask.consultId } : { kind: "form" });
		setOpen(true);
	}, [ask, patientId, source]);
	useHideToasts(open);

	const sent = useSpecialistRequests(patientId);
	const shownSent = view.kind === "consult" ? sent.find((item) => item.id === view.id) : undefined;
	const shownConsult = view.kind === "consult" ? consults.find((item) => item.id === view.id) : undefined;
	const sentStatus = shownSent ? pageConsultStatus(shownSent) : undefined;
	// Once a specialist accepts, the request is a consult: the card takes the panel's place, as on the alert. An EHR order
	// is a consult from the start, and its clinician of record drives it from their EHR: always the card.
	const acceptedConsult =
		shownSent && source && sentStatus && (isAcceptedConsult(sentStatus) || shownSent.ehrOrder)
			? pageSpecialistConsult(shownSent, source.network, source.patient)
			: undefined;
	// The requesting clinician decides and closes what they sent (SCA-052, SCA-054); an EHR order's are decided there.
	const ownConsult = acceptedConsult && !shownSent?.ehrOrder ? acceptedConsult : undefined;
	const session = useSpecialistSession(patientId);
	const sessionSteps = useSpecialistSessionSteps();
	const shown = shownConsult ?? acceptedConsult;
	const card = shown && withSpecialistSession(shown, session, sessionSteps);
	const writing = !card && !shownSent;
	// A video consult with the bedside already on: starting the session adds the specialist to it (SCA-041).
	const [call] = useSessionState<AlertConsultState>("call", "idle");
	const sessionHere = session?.consultId === card?.id ? session : undefined;

	// The specialist calls once they're ready (the consult service's `call`), for a request sent from this page.
	React.useEffect(() => {
		if (!source) return;
		for (const item of sent) {
			// Once, when the consult service says they're ready; never once a recommendation is in.
			if (!item.progress.call || pageConsultStatus(item) !== "accepted") continue;
			const consult = pageSpecialistConsult(item, source.network, source.patient);
			if (consult.specialist) specialistCalls(patientId, item.id, sessionSpecialist(consult));
		}
	}, [sent, source, patientId]);
	useSpecialistCallToast(patientId, source?.patient, [
		...consults,
		...(source ? sent.map((item) => pageSpecialistConsult(item, source.network, source.patient)) : []),
	]);

	return (
		<PagePanel>
			<PatientPanel
				id='patient-specialist-consult'
				title={writing ? "Request specialist" : "Specialist consult"}
				open={open && Boolean(card || source)}
				action={
					<Button
						variant='ghost'
						size='icon-md'
						aria-label={writing ? "Close request specialist" : "Close specialist consult"}
						onClick={() => setOpen(false)}
					>
						<XIcon aria-hidden='true' />
					</Button>
				}
				onOpened={(heading) => heading?.focus({ preventScroll: true })}
				onKeyDown={(event) => {
					// Not from the form's lists (a portal, outside the panel's DOM).
					if (event.key === "Escape" && event.currentTarget.contains(event.target as Node)) setOpen(false);
				}}
				className={cn(panelShadow, "order-2")}
			>
				{card ? (
					<div className='flex min-h-0 flex-1 flex-col overflow-y-auto p-6'>
						<SpecialistConsultCard
							consult={card}
							layout='panel'
							session={
								card.specialist
									? {
											state: sessionHere?.status ?? "none",
											inCall: call !== "idle",
											onStart: () => startSpecialistSession(patientId, card.id, sessionSpecialist(card)),
											onAnswer: () => answerSpecialistSession(patientId),
											onDecline: () => declineSpecialistSession(patientId),
										}
									: undefined
							}
							// A request sent from here: the requesting clinician decides and closes it (SCA-052, SCA-054). Scenario
							// 5's consult is decided by its script.
							onDecide={
								ownConsult && onDecide
									? () => {
											setOpen(false);
											onDecide();
										}
									: undefined
							}
							onCloseConsult={ownConsult ? () => closeSpecialistConsult(patientId, card.id) : undefined}
						/>
					</div>
				) : source ? (
					<SpecialistRequest
						patient={source.patient}
						network={source.network}
						draft={source.draft}
						request={shownSent?.request}
						progress={shownSent?.progress}
						onRequestChange={(next) => {
							// Change urgency after nobody accepted: back to the form, its fields kept; that request is dropped.
							if (next || !shownSent) return;
							removeSpecialistRequest(patientId, shownSent.id);
							setView({ kind: "form" });
						}}
						onSend={(request) => {
							source.onSend?.(request);
							// Try again takes the unanswered request's place.
							const id = sendSpecialistRequest(patientId, request, {
								respond: source.respond,
								patient: source.patient,
								requester: user?.name,
								draftRecommendation: source.draftRecommendation,
								replaceId: shownSent?.id,
							});
							setView({ kind: "consult", id });
						}}
						onCancelRequest={(reason) => shownSent && cancelSpecialistRequest(patientId, shownSent.id, reason)}
						onDone={(finished) => {
							setOpen(false);
							// Done on a cancelled or unanswered request: it never became a consult, so it goes. Close while it waits
							// keeps it, on the Overview and here when reopened.
							if (finished && shownSent && sentStatus !== "matched") {
								removeSpecialistRequest(patientId, shownSent.id);
								setView({ kind: "form" });
							}
						}}
					/>
				) : null}
			</PatientPanel>
		</PagePanel>
	);
}

export {
	PatientAlertsPanel,
	PatientFamilyUpdatePanel,
	type PatientFamilyUpdateSource,
	PatientSpecialistConsultPanel,
	usePatientSpecialistConsults,
	type PatientSpecialistRequestSource,
	PatientConsultPanels,
	PatientLiveFeedPanel,
	useAlertPathwayPanel,
	useOpenAlertsPanel,
	useOpenPathwayPanel,
	type PatientPathways,
};
