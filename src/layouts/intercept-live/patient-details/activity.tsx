import * as React from "react";
import { CircleCheckIcon, ClockIcon, GitForkIcon, TriangleAlertIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { SectionCard } from "@/components/cards/section-card";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { cn } from "@/lib/utils";

import { formatWhen } from "./section-parts";
import type { PatientTimeline, TimelineEventKind } from "./sections/timeline-section";

// What was done and decided about the patient, so the page tracks it (Nov 3, 2026, user's call): the care plan in force,
// on the Overview (the pathway sent, and keep or transfer with its checkpoints: DU-22, DU-23), and the activity log, in
// the Overview's log (`patient-overview.tsx`) and on the Timeline's events lane, so each decision lines up with the vitals.
// The app records the log as things happen, with who and when (PRD PDP-133).

/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

type PatientActivityKind = "alert" | "consult" | "order" | "decision" | "note" | "outcome";

/** One thing done or decided about the patient. */
type PatientActivity = {
	id: string;
	at: string;
	kind: PatientActivityKind;
	/** What happened, e.g. "CHF exacerbation pathway sent for co-signature". */
	title: string;
	/** The particulars, e.g. the edited dose, or the reason for a decision. */
	detail?: string;
	/** Who: "You", "Dr. Tom Weller", "Kayla Brandt, RN", or what ("Deterioration score"). */
	by?: string;
	/** How long it lasted, on a video consult's "ended" entry: a note's attestation adds up the day's (PRD Patient details — Notes NTE-009). */
	durationMs?: number;
};

/** One order of the pathway in force, with its dose as sent. */
type PatientCarePlanOrder = {
	name: string;
	dose: string;
	/** The suggested dose, when the clinician changed it before sending. */
	suggested?: string;
};

/** A check after a decision to keep: when it's due, what has to hold, and how it went. */
type PatientCarePlanCheckpoint = {
	id: string;
	/** "1 h", "4 h". */
	label: string;
	due: string;
	criteria: string;
	result?: { status: "passed" | "missed"; detail?: string };
};

/** The care plan in force: the pathway sent from an alert, and the decision to keep or transfer the patient. */
type PatientCarePlan = {
	pathway?: {
		title: string;
		/** Sent and waiting for the local co-signature, active once co-signed, completed once it has done its job, or declined. */
		status: "pending" | "active" | "completed" | "declined";
		orders: PatientCarePlanOrder[];
		/** When it was sent, or declined. */
		at: string;
		by?: string;
		/** Who co-signs it, e.g. "Dr. Tom Weller". */
		cosigner?: string;
		cosignedAt?: string;
		/** Why it was declined. */
		rationale?: string;
		/** When it was completed: marked by the clinician, or its problem evaluated Met. */
		completedAt?: string;
		/** Why it's completed when the clinician didn't mark it, e.g. "Acute on chronic heart failure met". */
		completedBecause?: string;
		/** The plan-of-care problem it treats (a `PatientPlanOfCareItem`'s `id`). */
		problemId?: string;
	};
	transfer?: {
		/** "Keeping at Chadron", "Transfer to Regional West Medical Center". */
		label: string;
		rationale: string;
		at: string;
		by?: string;
		/** A decision to keep only. */
		checkpoints: PatientCarePlanCheckpoint[];
		/** What keeping the patient saved, once every checkpoint passed: "Transfer avoided". */
		outcome?: { label: string; items: { label: string; value: string }[] };
	};
};

/** How a plan-of-care goal is going, as the bedside team last evaluated it. */
type PatientPlanOfCareStatus = "progressing" | "not-progressing" | "met";

/** One evaluation of a problem by the bedside team, in the record system: how it was going, when and by whom. */
type PatientPlanOfCareEvaluation = {
	at: string;
	status: PatientPlanOfCareStatus;
	/** Who evaluated it, e.g. "Kayla Brandt, RN" or "Charge nurse". */
	by?: string;
	note?: string;
};

/** A goal's progress: a problem's three, plus Not assessed (no assessment yet, or not enough evidence for one). */
type PatientPlanOfCareGoalStatus = "not-assessed" | PatientPlanOfCareStatus;

/**
 * One goal of a problem (PRD Care plan CPL-015): what success looks like, its own progress, the reading that tells, and
 * the progress Intercept suggests for a clinician to confirm (CPL-017).
 */
type PatientPlanOfCareGoal = {
	/** Stable within the problem, so a confirmed suggestion keeps to its goal. */
	id: string;
	/** "Resting heart rate under 110 bpm". */
	goal: string;
	status: PatientPlanOfCareGoalStatus;
	/** The reading that tells how it's going: "Latest HR", "88 bpm", when it was taken. */
	latest?: { label: string; value: string; at?: string };
	/** In place of a reading: "Waiting on the echo". */
	note?: string;
	/** A progress Intercept suggests, waiting for a clinician: the progress and why. */
	suggestion?: { status: PatientPlanOfCareStatus; text: string };
};

/** An intervention's status, only when verified clinical information supports it (an order, an administration). */
type PatientPlanOfCareInterventionStatus = "planned" | "active" | "on-hold" | "completed" | "discontinued";

/** One intervention (CPL-019): what the team does toward the problem's goals. */
type PatientPlanOfCareIntervention = {
	name: string;
	/** "Treatment", "Monitoring", "Prevention". */
	kind?: string;
	/** The order's dose or setting: "10 mg/h", "Alarm over 130". */
	detail?: string;
	/** The goals it supports, in words: "the heart rate goal". */
	supports?: string;
	status?: PatientPlanOfCareInterventionStatus;
};

/**
 * One investigation: a test ordered to work the problem up (a lab, imaging), with its order's status as the Orders tab
 * names it ("Scheduled", "Collected", "Resulted") and its result once there is one.
 */
type PatientPlanOfCareInvestigation = {
	name: string;
	/** "Lab", "Imaging". */
	kind: string;
	status: string;
	/** When it was collected or done. */
	at?: string;
	/** "2.1 mIU/L, normal". */
	result?: string;
};

/** An action's status (PRD Care plan §3.4). Overdue isn't one: it's a timing indicator beside Pending or In progress. */
type PatientPlanOfCareActionStatus = "pending" | "in-progress" | "completed" | "cancelled";

/**
 * One action (CPL-025): a task to be done for the problem, with the team responsible, the clinician when one is
 * assigned, and when it's due. The same record shows on the problem's card, in its Up next, on the Overview's Up next
 * and in the assignee's Inbox.
 */
type PatientPlanOfCareAction = {
	id: string;
	/** What to do: "Decide rate or rhythm control with cardiology". */
	title: string;
	status: PatientPlanOfCareActionStatus;
	/** When it's due. None: no due time, after the ones that have one. */
	dueAt?: string;
	/** The team responsible: the Intercept team or the hospital's. */
	team: "intercept" | "hospital";
	/** The clinician assigned, when there is one: "Ellen Parker, MD". */
	assignee?: string;
	/** Where it comes from, when it isn't the problem itself: "Rounds", "Anticoagulation pathway". */
	source?: string;
};

/** One problem of the plan of care, with its goal and what the team does toward it. */
type PatientPlanOfCareItem = {
	/** Stable within the plan, so a pathway can name the problem it treats (`problemId`), e.g. `heart-failure`. */
	id: string;
	/** The problem, e.g. "Hypertensive emergency with PRES". */
	problem: string;
	/** The goal, measurable where it can be: "SBP 140–160 mmHg". */
	goal: string;
	/** What the team does toward it: "Nicardipine titration · neuro checks every hour". */
	interventions?: string;
	/**
	 * Its goals, each with its own progress, when the record has them one by one (PRD Care plan CPL-015). Without them,
	 * `goal` is its one goal, at the problem's progress.
	 */
	goals?: PatientPlanOfCareGoal[];
	/** Its interventions one by one, with their kind and status. Without them, `interventions` split at " · ", no status. */
	interventionList?: PatientPlanOfCareIntervention[];
	/** The tests ordered for it: to work it up, or to keep its treatment safe (a blood count before anticoagulation). */
	investigations?: PatientPlanOfCareInvestigation[];
	/**
	 * The pathways the hospital's plan runs for it, started there rather than from an alert (e.g. its anticoagulation
	 * protocol). The tab shows them in the problem's Pathways section; `problemId` is this problem's `id` whatever it says.
	 */
	pathways?: NonNullable<PatientCarePlan["pathway"]>[];
	/** Its actions (CPL-025), done or not: the card's Actions and Up next show the open ones. */
	actions?: PatientPlanOfCareAction[];
	/** Its overall progress, set by clinical judgment, never counted from its goals (CPL-016). */
	status: PatientPlanOfCareStatus;
	/** When the bedside team last evaluated this problem, when it differs from the plan's review (`reviewedAt`). */
	evaluatedAt?: string;
	/** The record system's evaluations of this problem, in any order: the Care Plan tab's problem history. */
	history?: PatientPlanOfCareEvaluation[];
};

/**
 * The hospital's plan of care, from its record system: every admitted patient has one (CMS and Joint Commission), kept
 * by the bedside team and reviewed on rounds. Intercept's own decisions (`PatientCarePlan`) add to it.
 */
type PatientPlanOfCare = {
	items: PatientPlanOfCareItem[];
	/** The record system it comes from: "Meditech", "Cerner". */
	source: string;
	/** When it was last reviewed. */
	reviewedAt: string;
};

/**
 * A pathway an open alert suggests that nobody has decided on yet: the Care plan shows it dashed, as the alert does, so
 * the clinician who opens the patient first sees what's waiting for them (Nov 6, 2026).
 */
type PatientPathwaySuggestion = {
	title: string;
	/** Where it comes from, e.g. "Reference protocol, CHF exacerbation (configurable per hospital)". */
	source: string;
	/** How many orders it holds. */
	orders: number;
};

/** Something the pathway runs now, in a line: "Hour-1 sepsis bundle", "3 of 5 done · 42 min left". */
type PatientPathwayRunning = {
	label: string;
	detail?: string;
	/** Overdue, or past its deadline: the line turns red. */
	overdue?: boolean;
};

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

type PathwayStatus = NonNullable<PatientCarePlan["pathway"]>["status"];

// The alert panel's words and colors for the same states.
const pathwayStatuses: Record<PathwayStatus, { label: string; variant: BadgeProps["variant"] }> = {
	pending: { label: "Awaiting co-signature", variant: "amber" },
	active: { label: "In progress", variant: "green" },
	completed: { label: "Completed", variant: "secondary" },
	declined: { label: "Declined", variant: "secondary" },
};

// Where each kind sits on the Timeline's events lane: alerts as alerts, notes as notes, the rest as care events.
const timelineKinds: Record<PatientActivityKind, TimelineEventKind> = {
	alert: "alert",
	consult: "care",
	order: "care",
	decision: "care",
	note: "note",
	outcome: "care",
};

const byTime = (a: { at: string }, b: { at: string }) => Date.parse(a.at) - Date.parse(b.at);

/* -------------------------------------------------------------------------- */
/* Parts                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * The pathway's state in words: who it waits on, who co-signed it, or why it was declined, each with when (a time within
 * the last 12 h, a date before that: `formatWhen`).
 */
function pathwayLine(pathway: NonNullable<PatientCarePlan["pathway"]>, now: number | null) {
	const by = pathway.by ? ` by ${pathway.by}` : "";
	switch (pathway.status) {
		case "completed":
			return [
				pathway.completedBecause ? `Completed: ${pathway.completedBecause}` : `Completed${by}`,
				pathway.completedAt ? formatWhen(pathway.completedAt, now) : undefined,
			]
				.filter(Boolean)
				.join(" · ");
		case "declined":
			return `Declined${by} · ${formatWhen(pathway.at, now)}${pathway.rationale ? `: “${pathway.rationale}”` : ""}`;
		case "active":
			return pathway.cosigner && pathway.cosignedAt
				? `Co-signed by ${pathway.cosigner} · ${formatWhen(pathway.cosignedAt, now)}. Orders active.`
				: `In progress · ${formatWhen(pathway.at, now)}`;
		default:
			return `Sent${by} to ${pathway.cosigner ?? "the local physician"} for co-signature · ${formatWhen(pathway.at, now)}`;
	}
}

/**
 * The care plan (Overview): the pathway sent from an alert, its orders as sent (an edited dose marked, the suggestion
 * struck through, as in the alert) and where co-signature is; then keep or transfer, its reason, the checkpoints and how
 * they went, and "Transfer avoided" once they've passed. Before anything is decided, the pathway an open alert suggests,
 * dashed, as in the alert. What the pathway runs now (a sepsis bundle, a DKA protocol, the bedside tasks) follows in a
 * line each. `onOpenPathway` adds the way to the pathway itself, in the heading row: Review pathway while it's a
 * suggestion, Open pathway after (Nov 6, 2026: the page's Pathway panel, where the clinician acts on it).
 */
function CarePlanCard({
	plan = {},
	suggestion,
	running = [],
	onOpenPathway,
	headingLevel = "h2",
	className,
}: {
	plan?: PatientCarePlan;
	suggestion?: PatientPathwaySuggestion;
	running?: PatientPathwayRunning[];
	onOpenPathway?: () => void;
	/** The card's heading; its parts' headings are one level below. */
	headingLevel?: "h2" | "h3";
	className?: string;
}) {
	const now = useCurrentMinute();
	const { pathway, transfer } = plan;
	const Part = headingLevel === "h2" ? "h3" : "h4";
	const suggested = !pathway && suggestion;
	return (
		<SectionCard
			title='Care plan'
			headingLevel={headingLevel}
			className={className}
			action={
				onOpenPathway ? (
					<Button variant='outline' size='sm' onClick={onOpenPathway}>
						<GitForkIcon aria-hidden='true' />
						{suggested ? "Review pathway" : "Open pathway"}
					</Button>
				) : undefined
			}
		>
			{suggested ? (
				// Dashed while it's a suggestion, as the alert's order set.
				<section
					aria-label={suggestion.title}
					className='flex flex-col gap-1 rounded-xl border border-dashed border-muted-foreground p-3'
				>
					<div className='flex flex-wrap items-center gap-2'>
						<Part className='text-sm font-semibold text-foreground'>{suggestion.title}</Part>
						<Badge variant='secondary' size='xs'>
							Suggested
						</Badge>
					</div>
					<p className='text-sm text-foreground'>
						{suggestion.orders === 1 ? "1 order" : `${suggestion.orders} orders`} waiting for your review
					</p>
					<p className='text-xs text-muted-foreground'>Source: {suggestion.source}</p>
				</section>
			) : null}
			{pathway ? (
				<section aria-label={pathway.title} className='flex flex-col gap-2'>
					<div className='flex flex-wrap items-center gap-2'>
						<Part className='text-sm font-semibold text-foreground'>{pathway.title}</Part>
						<Badge variant={pathwayStatuses[pathway.status].variant} size='xs'>
							{pathwayStatuses[pathway.status].label}
						</Badge>
					</div>
					{pathway.status === "declined" ? null : (
						<ul aria-label='Orders' className='flex flex-col gap-2 text-sm'>
							{pathway.orders.map((order) => (
								<li key={order.name} className='flex flex-col'>
									<span className='flex flex-wrap items-center gap-1.5 font-medium text-foreground'>
										{order.name}
										{order.suggested ? (
											<Badge variant='blue' size='xs'>
												Edited
											</Badge>
										) : null}
									</span>
									<span className='text-foreground'>{order.dose}</span>
									{order.suggested ? (
										<span className='text-xs text-muted-foreground'>
											Suggested: <s>{order.suggested}</s>
										</span>
									) : null}
								</li>
							))}
						</ul>
					)}
					<p className='text-xs text-muted-foreground'>{pathwayLine(pathway, now)}</p>
				</section>
			) : null}

			{running.length ? (
				<ul aria-label='Running now' className='flex flex-col gap-1'>
					{running.map((item) => (
						<li
							key={item.label}
							className='flex flex-col rounded-lg bg-background-subtle px-3 py-2 text-sm'
						>
							<span className='font-medium text-foreground'>{item.label}</span>
							{item.detail ? (
								<span className={cn("text-xs", item.overdue ? "text-destructive" : "text-muted-foreground")}>
									{item.detail}
								</span>
							) : null}
						</li>
					))}
				</ul>
			) : null}

			{(pathway || suggested || running.length > 0) && transfer ? <hr className='border-border-muted' /> : null}

			{transfer ? (
				<section aria-label='Keep or transfer' className='flex flex-col gap-2'>
					<div className='flex flex-col'>
						<Part className='text-sm font-semibold text-foreground'>{transfer.label}</Part>
						<p className='text-xs text-muted-foreground'>
							{transfer.by ? `${transfer.by} · ` : null}
							{formatWhen(transfer.at, now)}
						</p>
					</div>
					<p className='text-sm text-foreground'>
						<span className='text-muted-foreground'>Why: </span>
						{transfer.rationale}
					</p>
					{transfer.checkpoints.length ? (
						<ol aria-label='Checkpoints' className='flex flex-col gap-2'>
							{transfer.checkpoints.map((checkpoint) => {
								const status = checkpoint.result?.status;
								const Icon = status === "passed" ? CircleCheckIcon : status === "missed" ? TriangleAlertIcon : ClockIcon;
								return (
									<li key={checkpoint.id} className='flex items-start gap-2'>
										<Icon
											aria-hidden='true'
											className={cn(
												"mt-0.5 size-4 shrink-0",
												status === "passed" ? "text-success" : status === "missed" ? "text-destructive" : "text-icon-muted",
											)}
										/>
										<div className='flex min-w-0 flex-col text-sm'>
											<span className='font-medium text-foreground'>
												{checkpoint.label} · {formatWhen(checkpoint.due, now)}
												{status ? (
													<span className={status === "passed" ? "text-success" : "text-destructive"}>
														{" "}
														· {status === "passed" ? "Passed" : "Missed"}
													</span>
												) : null}
											</span>
											<span className='text-muted-foreground'>{checkpoint.criteria}</span>
											{checkpoint.result?.detail ? <span className='text-foreground'>{checkpoint.result.detail}</span> : null}
										</div>
									</li>
								);
							})}
						</ol>
					) : null}
					{transfer.outcome ? (
						<div className='flex flex-col gap-1 rounded-xl bg-badge-green p-3 text-sm text-foreground'>
							<span className='flex items-center gap-2 font-semibold'>
								<CircleCheckIcon aria-hidden='true' className='size-4 shrink-0 text-success' />
								{transfer.outcome.label}
							</span>
							{transfer.outcome.items.map((item) => (
								<span key={item.label}>
									<span className='text-muted-foreground'>{item.label}: </span>
									{item.value}
								</span>
							))}
						</div>
					) : null}
				</section>
			) : null}
		</SectionCard>
	);
}

/** The Timeline with the activity on its events lane, in time order, each entry named with who did it. */
function withActivityEvents(timeline: PatientTimeline, activity?: PatientActivity[]): PatientTimeline {
	if (!activity?.length) return timeline;
	return {
		...timeline,
		events: [
			...timeline.events,
			...activity.map((entry) => ({
				id: `activity-${entry.id}`,
				at: entry.at,
				kind: timelineKinds[entry.kind],
				label: entry.by ? `${entry.title} · ${entry.by}` : entry.title,
			})),
		].sort(byTime),
	};
}

export {
	CarePlanCard,
	pathwayLine,
	pathwayStatuses,
	timelineKinds as activityTimelineKinds,
	withActivityEvents,
	type PatientActivity,
	type PatientActivityKind,
	type PatientCarePlan,
	type PatientCarePlanCheckpoint,
	type PatientCarePlanOrder,
	type PatientPathwayRunning,
	type PatientPathwaySuggestion,
	type PatientPlanOfCare,
	type PatientPlanOfCareAction,
	type PatientPlanOfCareActionStatus,
	type PatientPlanOfCareEvaluation,
	type PatientPlanOfCareGoal,
	type PatientPlanOfCareGoalStatus,
	type PatientPlanOfCareIntervention,
	type PatientPlanOfCareInterventionStatus,
	type PatientPlanOfCareInvestigation,
	type PatientPlanOfCareItem,
	type PatientPlanOfCareStatus,
};
