import * as React from "react";
import { motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { NoData } from "@/components/feedback/no-data";
import { Checkbox } from "@/components/forms/checkbox";
import { Field, FieldError, FieldLabel } from "@/components/forms/field";
import { Input } from "@/components/forms/input";
import { Label } from "@/components/forms/label";
import { RadioGroup, RadioGroupItem } from "@/components/forms/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/forms/select";
import { Textarea } from "@/components/forms/textarea";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/overlays/dialog";
import { fadeVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { useCurrentUser } from "../current-user";
import {
	compareTriageAlerts,
	escalationPersonName,
	EscalationTargetField,
	escalationTargetsFor,
	isOpenAlert,
	preferredTarget,
	type EscalationTarget,
	type TriageAlert,
	type TriageAlertAction,
} from "../monitoring/triage-queue";
import type { PatientRecord } from "../patient-details/patient-details";
import {
	closePatientForm,
	escalatePatient,
	newRequestId,
	raiseConcern,
	requestEscalation,
	useEscalationRequests,
	usePatientFormAsk,
	type EscalationRequest,
	type PatientEscalation,
} from "./escalation-store";
import { evidenceSnapshot, findPatient, type EscalationPatient, type MonitoredPatient } from "./evidence-snapshot";

// Raise concern and Escalate (PRDs Escalation and Clinician concerns), the forms a card's "…" menu and the patient page's
// header open. Each layout renders them once, inside the shell. They confirm in the dialog, not in a toast: the shell
// hides the toasts on a patient's page.

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

// The watch-list categories. Proposed: each tenant chooses its own (Spec §5.6).
const concernCategories = ["Breathing", "Circulation", "Neuro", "Infection", "Bleeding", "Other"];

const recheckOptions = [
	{ value: "none", label: "No set time" },
	{ value: "30", label: "In 30 min" },
	{ value: "60", label: "In 1 h" },
	{ value: "120", label: "In 2 h" },
	{ value: "240", label: "In 4 h" },
];

const concernSeverities = [
	{ value: "medium", label: "Medium" },
	{ value: "high", label: "High" },
] as const;

const severityWords: Record<TriageAlert["severity"], string> = { critical: "Critical", high: "High", medium: "Medium", low: "Low" };

/* -------------------------------------------------------------------------- */
/* Data                                                                       */
/* -------------------------------------------------------------------------- */

type EscalationDialogsProps = {
	/** The directory's patients. */
	patients?: EscalationPatient[];
	/** The patients on the live monitors: their score and vitals are the latest. */
	monitoringPatients?: MonitoredPatient[];
	records?: PatientRecord[];
	alerts: TriageAlert[];
	escalationTargets?: EscalationTarget[];
	/** The layout's alert action, so an alert escalated here is escalated everywhere. */
	onAlertAction: (alertId: string, action: TriageAlertAction) => void;
	/** A concern was raised, for the app to send to Clinical Alerting. */
	onRaiseConcern?: (concern: TriageAlert) => void;
	/** A patient was escalated with no alert attached. */
	onEscalatePatient?: (escalation: PatientEscalation) => void;
};

const formatTime = (iso: string) =>
	new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

const patientName = ({ lastName, firstName }: EscalationPatient) => [lastName, firstName].filter(Boolean).join(", ");

function FormHeader({ title, patient }: { title: string; patient: EscalationPatient }) {
	return (
		<DialogHeader>
			<DialogTitle>{title}</DialogTitle>
			<DialogDescription>
				{[patientName(patient), patient.hospital, patient.unit, patient.bed].filter(Boolean).join(" · ")}
			</DialogDescription>
		</DialogHeader>
	);
}

/**
 * The submit button stays enabled while something required is missing: pressing it says what, under the field, and moves
 * focus there. A disabled button can't explain itself (ESC-OD-17). `disabled` is for when nothing typed would help.
 */
function FormFooter({ formId, submitLabel, disabled }: { formId: string; submitLabel: string; disabled?: boolean }) {
	return (
		<DialogFooter className='border-t border-border'>
			<DialogClose asChild>
				<Button variant='outline'>Cancel</Button>
			</DialogClose>
			<Button type='submit' form={formId} disabled={disabled}>
				{submitLabel}
			</Button>
		</DialogFooter>
	);
}

/**
 * Asks before closing a form with text in it (ESC-OD-07). Built as the sign out question (`account-dialogs.tsx`): the safe
 * choice is the main button and has the focus, and Escape or a click outside means it too.
 */
function DiscardDialog({
	open,
	title,
	description,
	onKeepEditing,
	onDiscard,
}: {
	open: boolean;
	title: string;
	description: string;
	onKeepEditing: () => void;
	onDiscard: () => void;
}) {
	return (
		<Dialog open={open} onOpenChange={(next) => (next ? undefined : onKeepEditing())}>
			<DialogContent className='w-[480px]' showCloseButton={false}>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					<DialogDescription>{description}</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose asChild>
						<Button className='order-last'>Keep editing</Button>
					</DialogClose>
					<Button variant='outline' onClick={onDiscard}>
						Discard
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/** Tells the dialog whether closing now would lose something typed. */
function useUnsentText(hasText: boolean, onUnsentTextChange: (hasText: boolean) => void) {
	React.useEffect(() => onUnsentTextChange(hasText), [hasText, onUnsentTextChange]);
}

/** What was sent, in place of the form. Focus goes to Done, so Enter closes it. */
function Confirmation({ title, patient, children }: { title: string; patient: EscalationPatient; children: React.ReactNode }) {
	const done = React.useRef<HTMLButtonElement>(null);
	React.useEffect(() => done.current?.focus(), []);
	return (
		<motion.div variants={fadeVariants} initial='initial' animate='animate' className='flex min-h-0 flex-col'>
			<FormHeader title={title} patient={patient} />
			<div
				role='status'
				className='flex min-h-0 flex-col gap-2 overflow-y-auto border-t border-border px-6 py-6 text-sm text-foreground scrollbar-soft'
			>
				{children}
			</div>
			<DialogFooter className='border-t border-border'>
				<DialogClose asChild>
					<Button ref={done}>Done</Button>
				</DialogClose>
			</DialogFooter>
		</motion.div>
	);
}

/** A group's title, the same as a field's label. */
const groupTitleClassName = "text-sm font-medium text-foreground";

const formClassName = "flex min-h-0 flex-col gap-5 overflow-y-auto border-t border-border px-6 py-6 scrollbar-soft";

/* -------------------------------------------------------------------------- */
/* Raise concern                                                              */
/* -------------------------------------------------------------------------- */

function ConcernForm({
	patient,
	by,
	rationaleRef,
	onRaise,
	onUnsentTextChange,
}: {
	patient: EscalationPatient;
	by: string;
	/** The first field, so the dialog can start there. */
	rationaleRef: React.RefObject<HTMLTextAreaElement | null>;
	onRaise?: (concern: TriageAlert) => void;
	onUnsentTextChange: (hasText: boolean) => void;
}) {
	const id = React.useId();
	const [rationale, setRationale] = React.useState("");
	const [category, setCategory] = React.useState<string>();
	const [watch, setWatch] = React.useState("");
	const [recheck, setRecheck] = React.useState("none");
	const [severity, setSeverity] = React.useState<"medium" | "high">("medium");
	const [raised, setRaised] = React.useState<TriageAlert | null>(null);
	// Errors wait for the first try, then clear as each field is filled.
	const [tried, setTried] = React.useState(false);
	const categoryRef = React.useRef<HTMLButtonElement>(null);
	const rationaleMissing = tried && !rationale.trim();
	const categoryMissing = tried && !category;
	useUnsentText(!raised && Boolean(rationale.trim() || watch.trim()), onUnsentTextChange);

	if (raised) {
		return (
			<Confirmation title='Concern raised' patient={patient}>
				<p className='font-medium'>
					{raised.title.replace(/^Concern: /, "")} · {severityWords[raised.severity]} priority
					{raised.recheckAt ? ` · Recheck by ${formatTime(raised.recheckAt)}` : ""}
				</p>
				<p>“{raised.rationale}”</p>
				<p className='text-muted-foreground'>
					It's with the patient's alerts now, and stays there through handoff until someone resolves it.
				</p>
			</Confirmation>
		);
	}

	return (
		<>
			<FormHeader title='Raise concern' patient={patient} />
			<form
				id={id}
				aria-label='Raise concern'
				className={formClassName}
				// The form says what's missing itself, in place of the browser's bubble.
				noValidate
				onSubmit={(event) => {
					event.preventDefault();
					setTried(true);
					if (!rationale.trim()) return rationaleRef.current?.focus();
					if (!category) return categoryRef.current?.focus();
					const concern = raiseConcern({
						patientId: patient.id,
						rationale: rationale.trim(),
						category,
						severity,
						watch: watch.trim() || undefined,
						recheckAt: recheck === "none" ? undefined : new Date(Date.now() + Number(recheck) * 60_000).toISOString(),
						by,
					});
					onRaise?.(concern);
					setRaised(concern);
				}}
			>
				<Field data-invalid={rationaleMissing || undefined}>
					<FieldLabel htmlFor={`${id}-rationale`}>What concerns you? (required)</FieldLabel>
					<Textarea
						ref={rationaleRef}
						id={`${id}-rationale`}
						required
						value={rationale}
						onChange={(event) => setRationale(event.target.value)}
						placeholder='E.g. Quieter than this morning, though the numbers look fine'
						aria-invalid={rationaleMissing || undefined}
						aria-describedby={rationaleMissing ? `${id}-rationale-error` : undefined}
						className='min-h-24'
					/>
					{rationaleMissing ? <FieldError id={`${id}-rationale-error`}>Write what concerns you.</FieldError> : null}
				</Field>
				<div className='grid gap-5 sm:grid-cols-2'>
					<Field data-invalid={categoryMissing || undefined}>
						<FieldLabel htmlFor={`${id}-category`}>Category (required)</FieldLabel>
						<Select required value={category} onValueChange={setCategory}>
							<SelectTrigger
								ref={categoryRef}
								id={`${id}-category`}
								aria-invalid={categoryMissing || undefined}
								aria-describedby={categoryMissing ? `${id}-category-error` : undefined}
								className='w-full'
							>
								<SelectValue placeholder='Choose a category' />
							</SelectTrigger>
							<SelectContent position='popper'>
								{concernCategories.map((item) => (
									<SelectItem key={item} value={item}>
										{item}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						{categoryMissing ? <FieldError id={`${id}-category-error`}>Choose a category.</FieldError> : null}
					</Field>
					<div className='flex flex-col gap-2'>
						<Label htmlFor={`${id}-recheck`}>Recheck</Label>
						<Select value={recheck} onValueChange={setRecheck}>
							<SelectTrigger id={`${id}-recheck`} className='w-full'>
								<SelectValue />
							</SelectTrigger>
							<SelectContent position='popper'>
								{recheckOptions.map((option) => (
									<SelectItem key={option.value} value={option.value}>
										{option.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				</div>
				<div className='flex flex-col gap-2'>
					<Label htmlFor={`${id}-watch`}>What to watch for (optional)</Label>
					<Input
						id={`${id}-watch`}
						value={watch}
						onChange={(event) => setWatch(event.target.value)}
						placeholder='E.g. Urine output, mental status'
					/>
				</div>
				<fieldset className='flex flex-col gap-2'>
					<legend className={cn("mb-2", groupTitleClassName)}>Priority</legend>
					<RadioGroup
						value={severity}
						onValueChange={(value) => setSeverity(value as "medium" | "high")}
						className='flex gap-6'
					>
						{concernSeverities.map((option) => (
							<div key={option.value} className='flex items-center gap-2'>
								<RadioGroupItem id={`${id}-${option.value}`} value={option.value} />
								<Label htmlFor={`${id}-${option.value}`} className='font-normal'>
									{option.label}
								</Label>
							</div>
						))}
					</RadioGroup>
				</fieldset>
			</form>
			<FormFooter formId={id} submitLabel='Raise concern' />
		</>
	);
}

/* -------------------------------------------------------------------------- */
/* Escalate                                                                   */
/* -------------------------------------------------------------------------- */

function EscalatePatientForm({
	patient,
	by,
	record,
	alerts,
	targets: everyTarget,
	resend,
	onAlertAction,
	onEscalatePatient,
	onUnsentTextChange,
}: {
	patient: MonitoredPatient;
	/** Someone declined it: the form starts with its alerts and its note, on someone else (ESC-014). */
	resend?: EscalationRequest;
	by: string;
	record?: PatientRecord;
	/** The patient's open alerts, the highest priority first. */
	alerts: TriageAlert[];
	targets: EscalationTarget[];
	onAlertAction: EscalationDialogsProps["onAlertAction"];
	onEscalatePatient?: (escalation: PatientEscalation) => void;
	onUnsentTextChange: (hasText: boolean) => void;
}) {
	const id = React.useId();
	const user = useCurrentUser();
	const targets = escalationTargetsFor(everyTarget, user);
	const requests = useEscalationRequests();
	/** Who declined the alert, when that's where it stands: nobody has it. */
	const declinedBy = (alert: TriageAlert) => {
		const request = requests.find((item) => item.id === alert.addressed?.requestId);
		return request?.answer && !request.answer.accepted ? escalationPersonName(request.person) : undefined;
	};
	const [targetId, setTargetId] = React.useState(preferredTarget(targets, resend?.targetId)?.id);
	// Every alert nobody has goes along, unless the clinician leaves it out.
	const [attached, setAttached] = React.useState<ReadonlySet<string>>(
		() =>
			new Set(
				alerts
					.filter((alert) =>
						resend ? resend.alerts.some((item) => item.id === alert.id) : alert.status !== "escalated" || declinedBy(alert),
					)
					.map((alert) => alert.id),
			),
	);
	const firstNote = resend?.note ?? "";
	const [note, setNote] = React.useState(firstNote);
	const [sent, setSent] = React.useState<{ to: string; alerts: number; note: string; asks?: string } | null>(null);
	const snapshot = evidenceSnapshot(patient, record);
	const chosen = alerts.filter((alert) => attached.has(alert.id));
	const target = targets.find((item) => item.id === targetId);
	// With no alert to say why, the note has to.
	const noteRequired = !chosen.length;
	// The error waits for the first try, and clears once there's a reason or an alert is attached.
	const [tried, setTried] = React.useState(false);
	const noteRef = React.useRef<HTMLTextAreaElement>(null);
	const noteMissing = tried && noteRequired && !note.trim();
	useUnsentText(!sent && Boolean(note.trim()) && note !== firstNote, onUnsentTextChange);

	if (sent) {
		return (
			<Confirmation title={`Escalated to ${sent.to}`} patient={patient}>
				{sent.note ? <p>“{sent.note}”</p> : null}
				{sent.asks ? <p>{sent.asks} has to accept it. You'll be told as soon as they answer.</p> : null}
				<p className='text-muted-foreground'>
					{sent.alerts
						? `${sent.alerts === 1 ? "The alert shows" : `The ${sent.alerts} alerts show`} who it went to, and ${sent.alerts === 1 ? "stays" : "stay"} open until resolved.`
						: "It's in the patient's live feed."}
				</p>
			</Confirmation>
		);
	}

	return (
		<>
			<FormHeader title='Escalate' patient={patient} />
			<form
				id={id}
				aria-label='Escalate'
				className={formClassName}
				noValidate
				onSubmit={(event) => {
					event.preventDefault();
					if (!target) return;
					const text = note.trim();
					setTried(true);
					if (noteRequired && !text) return noteRef.current?.focus();
					// An Intercept clinician is asked once, however many alerts go with it.
					const asks = user ? target.person : undefined;
					const requestId = newRequestId();
					for (const alert of chosen)
						onAlertAction(alert.id, {
							...(user ? { by: user } : {}),
							type: "escalate",
							targetId: target.id,
							note: text,
							snapshot,
							...(asks ? { requestId } : {}),
						});
					if (!chosen.length) {
						// Recorded first, on its own: as the optional callback's argument, it would be skipped without a callback.
						const escalation = escalatePatient({ patientId: patient.id, targetId: target.id, to: target.name, note: text, snapshot, by });
						if (user && asks)
							requestEscalation({
								id: requestId,
								patientId: patient.id,
								targetId: target.id,
								to: target.name,
								person: asks,
								note: text,
								snapshot,
								by: user,
							});
						onEscalatePatient?.(escalation);
					}
					setSent({ to: target.name, alerts: chosen.length, note: text, asks: asks && escalationPersonName(asks) });
				}}
			>
				{targets.length ? (
					<EscalationTargetField
						targets={targets}
						value={targetId}
						onValueChange={setTargetId}
						legendClassName={groupTitleClassName}
					/>
				) : (
					<NoData>No one to escalate to is set up for this hospital</NoData>
				)}
				{alerts.length ? (
					<fieldset className='flex flex-col gap-2'>
						<legend className={cn("mb-2", groupTitleClassName)}>Alerts to attach</legend>
						{alerts.map((alert) => (
							<div key={alert.id} className='flex items-start gap-2'>
								<Checkbox
									id={`${id}-${alert.id}`}
									checked={attached.has(alert.id)}
									onCheckedChange={(checked) =>
										setAttached((current) => {
											const next = new Set(current);
											if (checked === true) next.add(alert.id);
											else next.delete(alert.id);
											return next;
										})
									}
									className='mt-0.5'
								/>
								<Label htmlFor={`${id}-${alert.id}`} className='flex flex-col items-start gap-0'>
									<span>{alert.title}</span>
									<span className='text-xs font-normal text-muted-foreground'>
										{severityWords[alert.severity]}
										{alert.status === "escalated" && declinedBy(alert)
											? ` · Declined by ${declinedBy(alert)}`
											: alert.status === "escalated"
												? ` · Already escalated to ${alert.addressed?.toName ?? alert.addressed?.to}`
												: ` · ${formatTime(alert.firedAt)}`}
									</span>
								</Label>
							</div>
						))}
					</fieldset>
				) : null}
				{snapshot.length ? (
					<section aria-labelledby={`${id}-snapshot`} className='flex flex-col gap-2'>
						<h3 id={`${id}-snapshot`} className={groupTitleClassName}>
							Latest values, sent with it
						</h3>
						<ul className='flex flex-col gap-1 rounded-lg bg-background-subtle px-3 py-2 text-sm text-foreground tabular-nums'>
							{snapshot.map((line) => (
								<li key={line}>{line}</li>
							))}
						</ul>
					</section>
				) : null}
				<Field data-invalid={noteMissing || undefined}>
					<FieldLabel htmlFor={`${id}-note`}>{noteRequired ? "Why are you escalating? (required)" : "Note (optional)"}</FieldLabel>
					<Textarea
						ref={noteRef}
						id={`${id}-note`}
						rows={3}
						required={noteRequired}
						value={note}
						onChange={(event) => setNote(event.target.value)}
						aria-invalid={noteMissing || undefined}
						aria-describedby={noteMissing ? `${id}-note-error` : undefined}
					/>
					{noteMissing ? <FieldError id={`${id}-note-error`}>Write why you're escalating.</FieldError> : null}
				</Field>
			</form>
			<FormFooter formId={id} submitLabel='Escalate' disabled={!target} />
		</>
	);
}

/* -------------------------------------------------------------------------- */
/* In a layout                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Raise concern and Escalate for the patient asked about last (`askForPatientForm`), in a modal. A layout renders it once
 * inside the shell, so the signed-in clinician signs what it records.
 */
function EscalationDialogs({
	patients = [],
	monitoringPatients = [],
	records,
	alerts,
	escalationTargets = [],
	onAlertAction,
	onRaiseConcern,
	onEscalatePatient,
}: EscalationDialogsProps) {
	const ask = usePatientFormAsk();
	const by = useCurrentUser()?.name ?? "You";
	const rationaleRef = React.useRef<HTMLTextAreaElement>(null);
	const patient = findPatient(patients, monitoringPatients, ask?.patientId);
	const unsentText = React.useRef(false);
	const onUnsentTextChange = React.useCallback((hasText: boolean) => {
		unsentText.current = hasText;
	}, []);
	const [discarding, setDiscarding] = React.useState(false);
	React.useEffect(() => closePatientForm, []);

	return (
		<>
			<Dialog
				open={Boolean(ask?.open && patient)}
				onOpenChange={(open) => {
					if (open) return;
					if (unsentText.current) setDiscarding(true);
					else closePatientForm();
				}}
			>
				<DialogContent
					onOpenAutoFocus={(event) => {
						if (ask?.kind !== "concern") return;
						// Starts in the text box. Not `autoFocus`, which takes focus before the dialog notes where it was.
						event.preventDefault();
						rationaleRef.current?.focus();
					}}
				>
					{ask && patient ? (
						ask.kind === "concern" ? (
							<ConcernForm
								key={ask.count}
								patient={patient}
								by={by}
								rationaleRef={rationaleRef}
								onRaise={onRaiseConcern}
								onUnsentTextChange={onUnsentTextChange}
							/>
						) : (
							<EscalatePatientForm
								key={ask.count}
								patient={patient}
								by={by}
								record={records?.find((record) => record.id === patient.id)}
								alerts={alerts
									.filter((alert) => alert.patientId === patient.id && isOpenAlert(alert))
									.sort(compareTriageAlerts)}
								targets={escalationTargets}
								resend={ask.resend}
								onAlertAction={onAlertAction}
								onEscalatePatient={onEscalatePatient}
								onUnsentTextChange={onUnsentTextChange}
							/>
						)
					) : null}
				</DialogContent>
			</Dialog>
			<DiscardDialog
				open={discarding}
				title={ask?.kind === "concern" ? "Discard this concern?" : "Discard this escalation?"}
				description={ask?.kind === "concern" ? "It hasn't been raised." : "It hasn't been sent."}
				onKeepEditing={() => setDiscarding(false)}
				onDiscard={() => {
					setDiscarding(false);
					closePatientForm();
				}}
			/>
		</>
	);
}

export { EscalationDialogs, type EscalationDialogsProps, type EscalationPatient };
