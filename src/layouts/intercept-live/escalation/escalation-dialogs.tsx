import * as React from "react";
import { motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { NoData } from "@/components/feedback/no-data";
import { Checkbox } from "@/components/forms/checkbox";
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
import type { MonitorVitals } from "@/components/data-display/patient-monitor";
import { patientCardAcuityLevels, scoreChangeSummary, type PatientCensusCardProps } from "@/components/cards/patient-census-card";
import { fadeVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { useCurrentUser } from "../current-user";
import {
	compareTriageAlerts,
	EscalationTargetField,
	isOpenAlert,
	type EscalationTarget,
	type TriageAlert,
	type TriageAlertAction,
} from "../monitoring/triage-queue";
import type { PatientRecord } from "../patient-details/patient-details";
import {
	closePatientForm,
	escalatePatient,
	raiseConcern,
	usePatientFormAsk,
	type PatientEscalation,
} from "./escalation-store";

// Raise concern and Escalate (PRD Monitoring MON-040, MON-041), the forms a card's "…" menu and the patient page's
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

/** What the forms read of a patient: the Patients page's and Monitoring's both fit. */
type EscalationPatient = {
	id: string;
	lastName: string;
	firstName?: string;
	hospital?: string;
	unit?: string;
	bed?: string;
	acuity?: PatientCensusCardProps["acuity"];
	trajectory?: PatientCensusCardProps["trajectory"];
};

/** One on the live monitors, whose values the evidence snapshot reads. */
type MonitoredPatient = EscalationPatient & { vitals?: MonitorVitals };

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

/**
 * The evidence snapshot (MON-040): the patient's score, vitals, drips and respiratory support now, one line each. A
 * source with nothing to say has no line.
 */
function evidenceSnapshot({ acuity, trajectory, vitals }: MonitoredPatient, record?: PatientRecord): string[] {
	const score =
		acuity?.score !== undefined
			? [
					// As the cards write it: "NEWS2: 17 High · 7 points up in 24 h".
					[`${acuity.label}: ${acuity.score}`, acuity.level && patientCardAcuityLevels[acuity.level].label].filter(Boolean).join(" "),
					scoreChangeSummary(trajectory).text,
				]
					.filter(Boolean)
					.join(" · ")
			: undefined;
	const pressure =
		vitals?.systolic !== undefined && vitals.diastolic !== undefined
			? `BP ${vitals.systolic}/${vitals.diastolic}${vitals.map !== undefined ? ` (MAP ${vitals.map})` : ""}`
			: undefined;
	const monitor = [
		vitals?.hr !== undefined && `HR ${vitals.hr}`,
		vitals?.spo2 !== undefined && `SpO₂ ${vitals.spo2}%`,
		pressure,
		vitals?.rr !== undefined && `RR ${vitals.rr}`,
	]
		.filter(Boolean)
		.join(" · ");
	const drips = (record?.infusions ?? []).map(({ drug, rate }) => `${drug} ${rate ?? "(rate unavailable)"}`).join(" · ");
	const support = [record?.ventilator?.support, record?.ventilator?.mode].filter(Boolean).join(" · ");
	return [score, monitor, drips, support].filter((line): line is string => Boolean(line));
}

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

function FormFooter({ formId, submitLabel, disabled }: { formId: string; submitLabel: string; disabled: boolean }) {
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
}: {
	patient: EscalationPatient;
	by: string;
	/** The first field, so the dialog can start there. */
	rationaleRef: React.Ref<HTMLTextAreaElement>;
	onRaise?: (concern: TriageAlert) => void;
}) {
	const id = React.useId();
	const [rationale, setRationale] = React.useState("");
	const [category, setCategory] = React.useState<string>();
	const [watch, setWatch] = React.useState("");
	const [recheck, setRecheck] = React.useState("none");
	const [severity, setSeverity] = React.useState<"medium" | "high">("medium");
	const [raised, setRaised] = React.useState<TriageAlert | null>(null);
	const ready = Boolean(rationale.trim() && category);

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
				onSubmit={(event) => {
					event.preventDefault();
					if (!ready || !category) return;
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
				<div className='flex flex-col gap-2'>
					<Label htmlFor={`${id}-rationale`}>What concerns you?</Label>
					<Textarea
						ref={rationaleRef}
						id={`${id}-rationale`}
						required
						value={rationale}
						onChange={(event) => setRationale(event.target.value)}
						placeholder='E.g. Quieter than this morning, though the numbers look fine'
						className='min-h-24'
					/>
				</div>
				<div className='grid gap-5 sm:grid-cols-2'>
					<div className='flex flex-col gap-2'>
						<Label htmlFor={`${id}-category`}>Category</Label>
						<Select required value={category} onValueChange={setCategory}>
							<SelectTrigger id={`${id}-category`} className='w-full'>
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
					</div>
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
			<FormFooter formId={id} submitLabel='Raise concern' disabled={!ready} />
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
	targets,
	onAlertAction,
	onEscalatePatient,
}: {
	patient: MonitoredPatient;
	by: string;
	record?: PatientRecord;
	/** The patient's open alerts, the highest priority first. */
	alerts: TriageAlert[];
	targets: EscalationTarget[];
	onAlertAction: EscalationDialogsProps["onAlertAction"];
	onEscalatePatient?: (escalation: PatientEscalation) => void;
}) {
	const id = React.useId();
	const [targetId, setTargetId] = React.useState(targets[0]?.id);
	// Every alert nobody has been sent yet goes along, unless the clinician leaves it out.
	const [attached, setAttached] = React.useState<ReadonlySet<string>>(
		() => new Set(alerts.filter((alert) => alert.status !== "escalated").map((alert) => alert.id)),
	);
	const [note, setNote] = React.useState("");
	const [sent, setSent] = React.useState<{ to: string; alerts: number; note: string } | null>(null);
	const snapshot = evidenceSnapshot(patient, record);
	const chosen = alerts.filter((alert) => attached.has(alert.id));
	const target = targets.find((item) => item.id === targetId);
	// With no alert to say why, the note has to.
	const noteRequired = !chosen.length;
	const ready = Boolean(target && (!noteRequired || note.trim()));

	if (sent) {
		return (
			<Confirmation title={`Escalated to ${sent.to}`} patient={patient}>
				{sent.note ? <p>“{sent.note}”</p> : null}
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
				onSubmit={(event) => {
					event.preventDefault();
					if (!ready || !target) return;
					const text = note.trim();
					for (const alert of chosen) onAlertAction(alert.id, { type: "escalate", targetId: target.id, note: text, snapshot });
					if (!chosen.length) {
						// Recorded first, on its own: as the optional callback's argument, it would be skipped without a callback.
						const escalation = escalatePatient({ patientId: patient.id, targetId: target.id, to: target.name, note: text, snapshot, by });
						onEscalatePatient?.(escalation);
					}
					setSent({ to: target.name, alerts: chosen.length, note: text });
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
										{alert.status === "escalated"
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
				<div className='flex flex-col gap-2'>
					<Label htmlFor={`${id}-note`}>{noteRequired ? "Why are you escalating?" : "Note (optional)"}</Label>
					<Textarea
						id={`${id}-note`}
						rows={3}
						required={noteRequired}
						value={note}
						onChange={(event) => setNote(event.target.value)}
					/>
				</div>
			</form>
			<FormFooter formId={id} submitLabel='Escalate' disabled={!ready} />
		</>
	);
}

/* -------------------------------------------------------------------------- */
/* In a layout                                                                */
/* -------------------------------------------------------------------------- */

/** The patient as the directory has them, with the live monitor's score and vitals over it. */
function findPatient(patients: EscalationPatient[], monitoringPatients: MonitoredPatient[], id?: string): MonitoredPatient | undefined {
	const monitored = monitoringPatients.find((patient) => patient.id === id);
	const listed = patients.find((patient) => patient.id === id);
	if (!listed) return monitored;
	return {
		...listed,
		acuity: monitored?.acuity ?? listed.acuity,
		trajectory: monitored?.trajectory ?? listed.trajectory,
		// The directory's own vitals are its card's, in another shape.
		vitals: monitored?.vitals,
	};
}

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
	React.useEffect(() => closePatientForm, []);

	return (
		<Dialog open={Boolean(ask?.open && patient)} onOpenChange={(open) => (open ? undefined : closePatientForm())}>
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
						<ConcernForm key={ask.count} patient={patient} by={by} rationaleRef={rationaleRef} onRaise={onRaiseConcern} />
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
							onAlertAction={onAlertAction}
							onEscalatePatient={onEscalatePatient}
						/>
					)
				) : null}
			</DialogContent>
		</Dialog>
	);
}

export { EscalationDialogs, type EscalationDialogsProps, type EscalationPatient };
