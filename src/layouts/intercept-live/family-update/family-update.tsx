import * as React from "react";
import { CheckIcon, ChevronLeftIcon, CircleAlertIcon, CircleSlashIcon, MessageCircleQuestionIcon, PhoneIcon, PlusIcon, XIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Detail } from "@/components/data-display/detail";
import { SourceLabel } from "@/components/data-display/source-label";
import { Label } from "@/components/forms/label";
import { RadioGroup, RadioGroupItem } from "@/components/forms/radio-group";
import { Textarea } from "@/components/forms/textarea";
import { AiSparkleIcon } from "@/components/icons/ai-sparkle-icon";
import { MessageFamilyIcon } from "@/components/icons/message-family-icon";
import { expandVariants, fadeVariants, panelVariants, useExpandClip, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { AddedBadge, FamilyContactAvatar } from "../patient-details/sections/chart-section";
import { familyContactKey, formatFamilyContact, type FamilyContact } from "../shared/family-contact";
import {
	askFamilyQuestion,
	familyUpdateDeclineReasons,
	markFamilyUpdateOpened,
	setFamilyPhoneOpen,
	useSentFamilyUpdates,
	type FamilyUpdateDeclineReason,
	type FamilyQuestion,
	type FamilyUpdateDraft,
	type FamilyUpdateHistoryEntry,
	type FamilyUpdateState,
	type SentFamilyUpdate,
} from "./family-update-store";
import { FamilyRecipients, joinNames, type FamilyRecipient } from "./family-recipients";

// The family update (PRD Family update): Intercept Live drafts a plain-language update to the patient's designated
// contact from their record, and a clinician sends it as drafted, edits it, or doesn't send it. Nothing reaches the
// family that a clinician hasn't read and sent (FAM-001). The panel's body is here; the patient's page puts it in a
// panel right of the page (`consult-panels.tsx`, `PatientFamilyUpdatePanel`), which holds everything about the family's
// updates: the one in hand, New update, and the History of those sent and not sent (FAM-070). Family updates never show
// on the Messages page, which is the team's. The family's screen is a phone mock beside the prototype (FAM-060),
// `FamilyPhone`.

/** "6:12 AM". */
const clockTime = (at: number) => new Date(at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

type FamilyUpdateProps = {
	/** The patient's first name, for "Drafting an update from Margaret's record…". */
	patientFirstName: string;
	/** The patient's hospital, for the No contact state. */
	hospital: string;
	/**
	 * Who the update can go to (FAM-010, FAM-011): the designated contact from the hospital's record first, then those
	 * added in Intercept. All are picked to start, or whoever asked when it's a reply, and the clinician changes it in To. None shows No contact.
	 */
	contacts?: FamilyRecipient[];
	/** Opens the form that adds a family member, from **Add family member**, last in To's list. Without it, no item. */
	onAddContact?: () => void;
	/** What Intercept Live drafted: its sources show under the draft. */
	draft?: Pick<FamilyUpdateDraft, "sources">;
	/** The update as it stands; `undefined` until it starts. */
	state?: FamilyUpdateState;
	onEdit?: (text: string) => void;
	/** Send update, with the contacts picked (at least one). */
	onSend?: (to: FamilyContact[]) => void;
	onDecline?: (reason: FamilyUpdateDeclineReason, note?: string) => void;
	/** Stop while drafting: the clinician writes it. */
	onStop?: () => void;
	/**
	 * Starts the next update once this one is sent or not sent (FAM-070): **New update** at the panel's foot, **Reply**
	 * while the family has a question open.
	 */
	onNewUpdate?: () => void;
	/**
	 * The family's questions not answered yet, oldest first (FAM-021): above the update, each with who asked and when.
	 * The update then reads as the reply, and sending it answers them.
	 */
	questions?: FamilyQuestion[];
	/**
	 * The patient's updates, newest first (FAM-070): each sent one with who sent it, whom it went to and whether it was
	 * opened; each not sent with why. The update in hand shows above, so History leaves it out.
	 */
	history?: FamilyUpdateHistoryEntry[];
	className?: string;
};

/**
 * The family update panel's body (FAM-030, §12): **To**, a dropdown of the patient's family with everyone picked to start
 * (`FamilyRecipients`; Send update needs one), then by state: Drafting (with Stop),
 * the draft to edit with "Drafted by Intercept from the chart" and its Sources, **Send update** and **Don't send** (which
 * asks why first); Couldn't send (the text didn't go out: the draft kept, **Try again**); Sent ("Sent to Karen Hayes ·
 * 6:12 AM", "Edited by you", "Opened 6:20 AM"); Not sent with its reason.
 * No contact on record: nothing to send. Sent and Not sent are announced. Once sent or not sent, **New update** starts the
 * next. Under it all, **History**: the patient's earlier updates, the latest three, then Show all.
 */
function FamilyUpdate({
	patientFirstName,
	hospital,
	contacts = [],
	onAddContact,
	draft,
	state,
	onEdit,
	onSend,
	onDecline,
	onStop,
	onNewUpdate,
	history = [],
	questions = [],
	className,
}: FamilyUpdateProps) {
	const ids = React.useId();
	const { prefersReducedMotion } = useMotionPreference();
	const clip = useExpandClip();
	const [declining, setDeclining] = React.useState(false);
	const [reason, setReason] = React.useState<FamilyUpdateDeclineReason | "">("");
	const [note, setNote] = React.useState("");
	// Who's left out, once the clinician has changed it; `null` until then, so the default below follows the questions.
	const [changed, setChanged] = React.useState<ReadonlySet<string> | null>(null);
	const reveal = prefersReducedMotion ? fadeVariants : expandVariants;
	// Everyone to start (FAM-030). A reply starts with whoever asked (FAM-021): the others didn't ask, and can be picked.
	const askers = new Set(questions.map((question) => question.from));
	const replying = contacts.some((contact) => askers.has(contact.name));
	const unpicked =
		changed ?? new Set(replying ? contacts.filter((contact) => !askers.has(contact.name)).map(familyContactKey) : []);
	const picked = contacts.filter((contact) => !unpicked.has(familyContactKey(contact)));
	// As To says it: everyone by how many they are, so the field's label stays short; a few by name.
	const pickedLabel = picked.length > 1 && picked.length === contacts.length ? `all ${picked.length} family members` : joinNames(picked);

	const announcement =
		state?.status === "sent"
			? `Sent to ${joinNames(state.to)}${state.openedAt ? `, opened ${clockTime(state.openedAt)}` : ""}`
			: state?.status === "not-sent"
				? `Not sent, ${familyUpdateDeclineReasons[state.reason]}`
				: "";

	// The next update starts from the default again.
	const over = state?.status === "sent" || state?.status === "not-sent";
	React.useEffect(() => {
		if (over) setChanged(null);
	}, [over]);

	if (!contacts.length) {
		return (
			<div className={cn("flex flex-col gap-2 p-6", className)}>
				<MessageFamilyIcon aria-hidden='true' className='size-6 text-icon-subtle' />
				<p className='text-sm text-foreground'>No family contact on record.</p>
				<p className='text-sm text-muted-foreground'>
					Add one on the patient&apos;s Overview or Chart, or in {hospital}&apos;s record, to send updates.
				</p>
			</div>
		);
	}

	const draftState = state?.status === "draft" ? state : undefined;
	const edited = draftState ? draftState.text.trim() !== draftState.drafted.trim() : false;
	const sending = Boolean(draftState?.sending);
	// The last send didn't go out (FAM-041): said above the buttons until the next try, and Send update reads Try again.
	const failed = Boolean(draftState?.failed) && !sending;
	const canSend = Boolean(draftState && draftState.text.trim() && picked.length && !sending);
	// Picking happens before the update goes out; once sent or not sent, To says who it went to (or would have).
	const choosing = state === undefined || state.status === "drafting" || state.status === "draft";
	const shownTo = state?.status === "sent" ? state.to : contacts;
	const declineReady = reason !== "" && (reason !== "other" || note.trim() !== "");
	const finished = state?.status === "sent" || state?.status === "not-sent" ? state : undefined;
	const done = finished !== undefined;
	// The update in hand and the open questions show above, so History leaves them out.
	const earlier = history.filter(
		(entry) =>
			!(finished && entry.at === finished.at && entry.kind === finished.status) && !(entry.kind === "question" && !entry.answered),
	);

	return (
		<div className={cn("flex min-h-0 flex-1 flex-col", className)}>
			<p aria-live='polite' className='sr-only'>
				{announcement}
			</p>
			<div className='flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6'>
				{choosing ? (
					<FamilyRecipients
						contacts={contacts}
						unpicked={unpicked}
						onUnpickedChange={setChanged}
						onAddContact={
							onAddContact &&
							(() => {
								// Keeps today's picks, so the person about to be added comes in picked, in a reply too.
								setChanged(unpicked);
								onAddContact();
							})
						}
						disabled={sending}
					/>
				) : (
					<dl>
						<Detail label='To'>
							<span className='flex flex-col gap-2 pt-1'>
								{shownTo.map((contact) => (
									<span key={familyContactKey(contact)} className='flex items-center gap-2'>
										<FamilyContactAvatar contact={contact} family={contacts} size='xs' />
										<span className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
											{formatFamilyContact(contact)}
											{"added" in contact && contact.added ? <AddedBadge /> : null}
										</span>
									</span>
								))}
							</span>
						</Detail>
					</dl>
				)}

				{questions.length ? (
					<section aria-labelledby={`${ids}-questions`} className='flex flex-col gap-3'>
						<h3 id={`${ids}-questions`} className='sr-only'>
							{questions.length === 1 ? "Question from the family" : "Questions from the family"}
						</h3>
						{questions.map((question) => (
							<figure key={question.id} className='flex flex-col gap-1.5 rounded-lg border border-border bg-background-subtle p-4'>
								<figcaption className='flex items-center gap-1.5 text-xs text-muted-foreground'>
									<MessageCircleQuestionIcon aria-hidden='true' className='size-3.5 shrink-0' />
									{question.from} asked · {clockTime(question.at)}
								</figcaption>
								<blockquote className='text-sm whitespace-pre-line text-foreground'>{question.text}</blockquote>
							</figure>
						))}
						<p className='text-xs text-muted-foreground'>Sending an update answers {questions.length === 1 ? "it" : "them"}.</p>
					</section>
				) : null}

				{state === undefined || state.status === "drafting" ? (
					<div className='flex flex-col gap-3' aria-busy='true'>
						<p className='flex items-center gap-1.5 text-sm text-muted-foreground'>
							<AiSparkleIcon aria-hidden='true' className='size-3.5 shrink-0' />
							Drafting an update from {patientFirstName}&apos;s record…
						</p>
						<div aria-hidden='true' className='flex flex-col gap-2'>
							{["w-full", "w-11/12", "w-full", "w-3/4", "w-5/6"].map((width, index) => (
								<span key={index} className={cn("h-3.5 animate-pulse rounded-sm bg-muted motion-reduce:animate-none", width)} />
							))}
						</div>
						{onStop ? (
							<Button variant='outline' size='sm' onClick={onStop} className='self-start'>
								Stop
							</Button>
						) : null}
					</div>
				) : null}

				{draftState ? (
					<div className='flex flex-col gap-2'>
						{draftState.drafted ? null : (
							<p className='text-sm text-muted-foreground'>Couldn&apos;t draft an update. Write one below.</p>
						)}
						<Label htmlFor={`${ids}-text`}>
							{`${questions.length ? "Reply" : "Update"}${picked.length ? ` to ${pickedLabel}` : ""}`}
						</Label>
						<Textarea
							id={`${ids}-text`}
							value={draftState.text}
							onChange={(event) => onEdit?.(event.target.value)}
							readOnly={sending}
							rows={12}
							aria-describedby={draftState.drafted ? `${ids}-drafted` : undefined}
						/>
						{draftState.drafted ? (
							<p id={`${ids}-drafted`} className='flex items-center gap-1.5 text-xs text-muted-foreground'>
								<AiSparkleIcon aria-hidden='true' className='size-3.5 shrink-0' />
								{edited
									? "Drafted by Intercept from the chart, edited by you."
									: "Drafted by Intercept from the chart. Edit it before sending."}
							</p>
						) : null}
					</div>
				) : null}

				{state?.status === "sent" ? (
					<div className='flex flex-col gap-3'>
						<p className='flex items-start gap-2 text-sm text-foreground'>
							<CheckIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-success-ink' />
							<span>
								<span className='font-medium'>
									Sent to {joinNames(state.to)} · {clockTime(state.at)}
								</span>
								<span className='block text-muted-foreground'>
									{[state.edited ? "Edited by you" : "Sent as drafted", state.openedAt ? `Opened ${clockTime(state.openedAt)}` : "Not opened yet"].join(" · ")}
								</span>
							</span>
						</p>
						<p className='rounded-lg border border-border bg-background-subtle p-4 text-sm whitespace-pre-line text-foreground'>
							{state.text}
						</p>
					</div>
				) : null}

				{state?.status === "not-sent" ? (
					<div className='flex flex-col gap-3'>
						<p className='flex items-start gap-2 text-sm text-foreground'>
							<CircleSlashIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-icon' />
							<span>
								<span className='font-medium'>Not sent · {familyUpdateDeclineReasons[state.reason]}</span>
								<span className='block text-muted-foreground'>By you · {clockTime(state.at)}</span>
								{state.note ? <span className='block text-muted-foreground'>{state.note}</span> : null}
							</span>
						</p>
						{state.text ? (
							<p className='rounded-lg border border-border bg-background-subtle p-4 text-sm whitespace-pre-line text-muted-foreground'>
								{state.text}
							</p>
						) : null}
					</div>
				) : null}

				{draft?.sources.length && state?.status !== "drafting" && state !== undefined && (state.status !== "draft" || state.drafted) ? (
					<section aria-labelledby={`${ids}-sources`} className='-mt-3 flex flex-col gap-1'>
						<h3 id={`${ids}-sources`} className='text-xs font-medium text-muted-foreground'>
							Sources
						</h3>
						<ul className='flex flex-col gap-0.5 text-xs text-muted-foreground'>
							{draft.sources.map((source) => (
								<li key={source.label}>
									<SourceLabel className='flex'>{source.when ? `${source.label} · ${source.when}` : source.label}</SourceLabel>
								</li>
							))}
						</ul>
					</section>
				) : null}

				{earlier.length ? <FamilyUpdateHistory entries={earlier} /> : null}
			</div>

			{done && onNewUpdate ? (
				<div className='flex shrink-0 justify-end border-t border-border p-4'>
					<Button onClick={onNewUpdate}>
						{questions.length ? <MessageCircleQuestionIcon aria-hidden='true' /> : <PlusIcon aria-hidden='true' />}
						{questions.length ? "Reply" : "New update"}
					</Button>
				</div>
			) : null}

			{draftState ? (
				<div className='flex shrink-0 flex-col border-t border-border'>
					{/* Don't send asks why first (FAM-040, BR-07): a reason is required, a note with Other. */}
					<AnimatePresence initial={false}>
						{declining ? (
							<motion.div key='decline' {...clip} variants={reveal} initial='initial' animate='animate' exit='exit'>
								<fieldset className='flex flex-col gap-3 px-6 pt-4'>
									<legend className='mb-3 text-sm font-medium text-foreground'>Why not send it?</legend>
									<RadioGroup value={reason} onValueChange={(value) => setReason(value as FamilyUpdateDeclineReason)}>
										{(Object.keys(familyUpdateDeclineReasons) as FamilyUpdateDeclineReason[]).map((key) => (
											<div key={key} className='flex items-center gap-2'>
												<RadioGroupItem id={`${ids}-${key}`} value={key} />
												<Label htmlFor={`${ids}-${key}`} className='font-normal'>
													{familyUpdateDeclineReasons[key]}
												</Label>
											</div>
										))}
									</RadioGroup>
									{reason === "other" ? (
										<div className='flex flex-col gap-2'>
											<Label htmlFor={`${ids}-note`}>Why</Label>
											<Textarea id={`${ids}-note`} value={note} onChange={(event) => setNote(event.target.value)} rows={2} />
										</div>
									) : null}
								</fieldset>
							</motion.div>
						) : null}
					</AnimatePresence>
					{failed && !declining ? (
						<p role='alert' className='flex items-center gap-1.5 px-6 pt-4 text-sm text-destructive'>
							<CircleAlertIcon aria-hidden='true' className='size-4 shrink-0' />
							Couldn&apos;t send the update. Try again.
						</p>
					) : null}
					<div className='flex items-center justify-end gap-2 p-4'>
						{declining ? (
							<>
								<Button variant='outline' onClick={() => setDeclining(false)}>
									Cancel
								</Button>
								<Button
									variant='outline'
									disabled={!declineReady}
									onClick={() => reason && onDecline?.(reason, reason === "other" ? note : undefined)}
								>
									Don&apos;t send
								</Button>
							</>
						) : (
							<>
								<Button variant='outline' disabled={sending} onClick={() => setDeclining(true)}>
									Don&apos;t send
								</Button>
								<Button disabled={!canSend} loading={sending} onClick={() => onSend?.(picked)}>
									{failed ? "Try again" : "Send update"}
								</Button>
							</>
						)}
					</div>
				</div>
			) : null}
		</div>
	);
}

/** How many History entries show before Show all. */
const HISTORY_SHOWN = 3;

/**
 * The panel's **History** (FAM-070): the patient's earlier updates and the family's questions, newest first, the latest
 * three until Show all. Each reads what happened ("Sent to Karen Hayes", "Not sent · Family already updated", "Karen
 * Hayes asked"), who and when, then the text in two lines until Show more.
 */
function FamilyUpdateHistory({ entries }: { entries: FamilyUpdateHistoryEntry[] }) {
	const ids = React.useId();
	const [all, setAll] = React.useState(false);
	const shown = all ? entries : entries.slice(0, HISTORY_SHOWN);
	return (
		<section aria-labelledby={`${ids}-history`} className='flex flex-col gap-3 border-t border-border pt-6'>
			<h3 id={`${ids}-history`} className='text-sm font-semibold text-foreground'>
				History
			</h3>
			<ol className='flex flex-col gap-4'>
				{shown.map((entry) => (
					<FamilyUpdateHistoryItem key={entry.id} entry={entry} />
				))}
			</ol>
			{entries.length > HISTORY_SHOWN ? (
				<Button
					variant='link'
					size='sm'
					className='self-start px-0'
					aria-expanded={all}
					onClick={() => setAll((current) => !current)}
				>
					{all ? "Show fewer" : `Show all · ${entries.length}`}
				</Button>
			) : null}
		</section>
	);
}

/** One History line: what happened, who and when, then the update, two lines until Show more. */
function FamilyUpdateHistoryItem({ entry }: { entry: FamilyUpdateHistoryEntry }) {
	const ids = React.useId();
	const [expanded, setExpanded] = React.useState(false);
	const sent = entry.kind === "sent";
	const meta =
		entry.kind === "sent"
			? [entry.sentBy, clockTime(entry.at), entry.openedAt ? `Opened ${clockTime(entry.openedAt)}` : "Not opened yet"]
			: entry.kind === "question"
				? [clockTime(entry.at), entry.answered ? `Answered ${clockTime(entry.answered.at)} by ${entry.answered.by}` : "Not answered yet"]
				: [entry.by, clockTime(entry.at), entry.note];
	const title =
		entry.kind === "sent"
			? `Sent to ${joinNames(entry.to)}`
			: entry.kind === "question"
				? `${entry.from} asked`
				: `Not sent · ${familyUpdateDeclineReasons[entry.reason]}`;
	return (
		<li className='flex gap-2'>
			{sent ? (
				<CheckIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-success-ink' />
			) : entry.kind === "question" ? (
				<MessageCircleQuestionIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-icon' />
			) : (
				<CircleSlashIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-icon' />
			)}
			<div className='flex min-w-0 flex-1 flex-col gap-1 text-sm'>
				<p className='font-medium text-foreground'>{title}</p>
				<p className='text-xs text-muted-foreground'>{meta.filter(Boolean).join(" · ")}</p>
				{entry.text ? (
					<>
						<p
							id={`${ids}-text`}
							className={cn(
								"whitespace-pre-line",
								entry.kind === "not-sent" ? "text-muted-foreground" : "text-foreground",
								!expanded && "line-clamp-2",
							)}
						>
							{entry.text}
						</p>
						<Button
							variant='link'
							size='xs'
							className='self-start px-0'
							aria-expanded={expanded}
							aria-controls={`${ids}-text`}
							onClick={() => setExpanded((current) => !current)}
						>
							{expanded ? "Show less" : "Show more"}
						</Button>
					</>
				) : null}
			</div>
		</li>
	);
}

/* -------------------------------------------------------------------------- */
/* The family's phone (prototype mock)                                        */
/* -------------------------------------------------------------------------- */

/** The secure link in the text message, as the family sees it. Synthetic: it opens the update on the mock. */
const updateLink = (id: string) => `intercept.live/u/${id.replace(/\D/g, "").padStart(6, "4")}`;

/**
 * What the family sees (FAM-060, FAM-041), a phone mock beside the prototype (DU-26), shown by Prototype › Family's
 * phone: the text message with the secure link, then the update itself (the hospital, who sent it and when, the update,
 * **Call the nurses' station** and the earlier updates), nothing else from the record. Opening the link marks the update
 * opened, which the clinician's panel shows. Shows the latest update's patient.
 */
function FamilyPhone({ updates, onClose, className }: { updates: SentFamilyUpdate[]; onClose?: () => void; className?: string }) {
	const latest = updates.at(-1);
	const forPatient = latest ? updates.filter((item) => item.patientId === latest.patientId).reverse() : [];
	const [openId, setOpenId] = React.useState<string | null>(null);
	const open = forPatient.find((item) => item.id === openId);
	const earlier = open ? forPatient.filter((item) => item.at < open.at) : [];
	const view = open ? "update" : latest ? "message" : "empty";

	return (
		<div className={cn("flex flex-col items-end gap-2", className)}>
			{onClose ? (
				<Button variant='outline' size='icon-sm' aria-label="Hide the family's phone" onClick={onClose} className='bg-background'>
					<XIcon aria-hidden='true' />
				</Button>
			) : null}
			{/* The device: a dark bezel, the same in both modes, around the family's screen. */}
			<section
				aria-label="The family's phone"
				className='flex h-[600px] w-[300px] flex-col overflow-hidden rounded-[44px] border-[10px] border-(--gray-950) bg-background shadow-2xl'
			>
				<div aria-hidden='true' className='flex h-7 shrink-0 items-center justify-center'>
					<span className='h-1.5 w-20 rounded-full bg-(--gray-950)' />
				</div>
				{view === "empty" ? (
					<div className='flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center'>
						<MessageFamilyIcon aria-hidden='true' className='size-6 text-icon-subtle' />
						<p className='text-sm text-muted-foreground'>No updates yet. They arrive here as a text message.</p>
					</div>
				) : null}
				{view === "message" && latest ? (
					<div className='flex flex-1 flex-col'>
						<p className='border-b border-border px-4 pb-2 text-center text-sm font-semibold text-foreground'>{latest.hospital}</p>
						<div className='flex flex-1 flex-col justify-end gap-2 overflow-y-auto p-4'>
							<p className='text-center text-xs text-muted-foreground'>{clockTime(latest.at)}</p>
							<div className='max-w-[85%] rounded-2xl rounded-bl-md bg-neutral-muted px-3 py-2 text-sm text-foreground'>
								{latest.from} sent an update about {latest.patientName} from {latest.hospital}. View it:{" "}
								<button
									type='button'
									onClick={() => {
										setOpenId(latest.id);
										markFamilyUpdateOpened(latest.id);
									}}
									className='text-link underline underline-offset-2'
								>
									{updateLink(latest.id)}
								</button>
							</div>
						</div>
					</div>
				) : null}
				{view === "update" && open ? (
					<div className='flex min-h-0 flex-1 flex-col'>
						<div className='flex items-center gap-1 border-b border-border px-2 pb-2'>
							<Button variant='ghost' size='icon-sm' aria-label='Back to messages' onClick={() => setOpenId(null)}>
								<ChevronLeftIcon aria-hidden='true' />
							</Button>
							<p className='min-w-0 flex-1 truncate text-sm font-semibold text-foreground'>{open.hospital}</p>
						</div>
						<div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4'>
							<div>
								<h2 className='text-lg font-semibold text-foreground'>Update about {open.patientName}</h2>
								<p className='text-sm text-muted-foreground'>
									{open.from} · {clockTime(open.at)}
								</p>
							</div>
							<p className='text-base whitespace-pre-line text-foreground'>{open.text}</p>
							{open.callNumber ? (
								<Button asChild variant='outline' size='lg'>
									<a href={`tel:${open.callNumber.replace(/\D/g, "")}`} aria-label={`Call the nurses' station, ${open.callNumber}`}>
										<PhoneIcon aria-hidden='true' />
										Call the nurses&apos; station
									</a>
								</Button>
							) : null}
							<FamilyPhoneQuestion update={open} />
							{earlier.length ? (
								<section aria-label='Earlier updates' className='flex flex-col gap-3 border-t border-border pt-4'>
									<h3 className='text-sm font-semibold text-foreground'>Earlier updates</h3>
									{earlier.map((item) => (
										<div key={item.id} className='flex flex-col gap-1'>
											<p className='text-xs text-muted-foreground'>
												{item.from} · {clockTime(item.at)}
											</p>
											<p className='text-sm whitespace-pre-line text-foreground'>{item.text}</p>
										</div>
									))}
								</section>
							) : null}
							<p className='mt-auto pt-2 text-center text-xs text-muted-foreground'>Sent with Intercept Live</p>
						</div>
					</div>
				) : null}
			</section>
		</div>
	);
}

/**
 * **Ask a question** on the family's screen (FAM-021, FAM-060): a bounded reply, not a chat. It says the team answers
 * during the day and that anything urgent goes to the nurses' station by phone; Send reaches the patient's team, in the
 * patient's panel and their Inbox.
 */
function FamilyPhoneQuestion({ update }: { update: SentFamilyUpdate }) {
	const ids = React.useId();
	const [text, setText] = React.useState("");
	const [sentAt, setSentAt] = React.useState<number | null>(null);
	const asker = update.to[0];
	const send = () => {
		if (!text.trim()) return;
		askFamilyQuestion({
			patientId: update.patientId,
			patientName: update.patientName,
			from: asker?.name ?? "Family",
			relationship: asker?.relationship,
			text,
		});
		setText("");
		setSentAt(Date.now());
	};
	return (
		<section aria-labelledby={`${ids}-ask`} className='flex flex-col gap-2 border-t border-border pt-4'>
			<h3 id={`${ids}-ask`} className='text-sm font-semibold text-foreground'>
				Ask a question
			</h3>
			<p id={`${ids}-help`} className='text-xs text-muted-foreground'>
				The team answers during the day. For anything urgent, call the nurses&apos; station.
			</p>
			<Textarea
				aria-labelledby={`${ids}-ask`}
				aria-describedby={`${ids}-help`}
				value={text}
				onChange={(event) => setText(event.target.value)}
				rows={3}
			/>
			<Button size='lg' disabled={!text.trim()} onClick={send}>
				Send
			</Button>
			<p aria-live='polite' className='text-xs text-muted-foreground'>
				{sentAt ? `Sent at ${clockTime(sentAt)}. The team will answer with an update.` : ""}
			</p>
		</section>
	);
}

/**
 * The family's phone where the prototype shows it: bottom right, over the app, sliding in while Prototype › Family's
 * phone is on. Reads every sent update from the store.
 */
function FamilyPhoneMock({ open }: { open: boolean }) {
	const updates = useSentFamilyUpdates();
	const { prefersReducedMotion } = useMotionPreference();
	return (
		<AnimatePresence>
			{open ? (
				<motion.div
					key='family-phone'
					variants={prefersReducedMotion ? fadeVariants : panelVariants}
					initial='initial'
					animate='animate'
					exit='exit'
					className='fixed right-6 bottom-6 z-(--z-floating)'
				>
					<FamilyPhone updates={updates} onClose={() => setFamilyPhoneOpen(false)} />
				</motion.div>
			) : null}
		</AnimatePresence>
	);
}

export { FamilyPhone, FamilyPhoneMock, FamilyUpdate, type FamilyRecipient, type FamilyUpdateProps };
