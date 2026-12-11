import * as React from "react";
import { BellRingIcon, MonitorSmartphoneIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { SourceLabel } from "@/components/data-display/source-label";
import { confirmPattern, fadeVariants, iconSwapReducedVariants, iconSwapVariants, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { Expand } from "./care-pathway";
import { CheckNudge, checkLook } from "./dka-protocol";

// Exploration (PRD Clinical surveillance CSU-040, CSU-041; SV-19, DU-21): Scenario 5. After thrombolysis the stroke
// protocol sets neuro and blood pressure checks every 15 min for 2 h, every 30 min for 6 h, then hourly to 24 h, with a
// blood pressure target. The bedside nurse does each check; the hub reads the same schedule and doesn't enter checks.
// A check open 10 min past its time nudges the nurse and alerts the hub, as the DKA protocol's hourly checks do
// (`dka-protocol.tsx`, whose status glyphs and nudge line this shares). A blood pressure over target turns red, with
// the words "Over target", and alerts the nurse and the hub; the nurse treats it and rechecks, and the recheck shows
// under the check. Each check also records three findings (a new neuro change, headache or vomiting, bleeding), and
// antithrombotics wait for the imaging at 24 h, which the summary shows.
//
// The intervals and the target are typical post-thrombolysis values; they live in the data (`phases`, `bpTarget`), so
// the hospital's protocol replaces them.

/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

/** One stretch of the schedule: a check every `everyMinutes`, for `forHours`. */
type StrokeCheckPhase = { everyMinutes: number; forHours: number };

/** One check's values, as the nurse charts them. */
type StrokeCheckReadings = {
	/** mmHg. */
	systolic: number;
	diastolic: number;
	/** beats/min. */
	heartRate?: number;
	/** NIH Stroke Scale, 0 to 42. */
	nihss?: number;
	/** The nurse's neuro note, e.g. "Alert, oriented. No new deficit". */
	neuro?: string;
	/** What the nurse looked for at the check. */
	assessment?: StrokeCheckAssessment;
};

/**
 * What the nurse looked for at a check, each `false` (none) or what was found, e.g. "Oozing at the IV site". Any finding
 * can mean bleeding in the brain, so it shows in red and alerts, as a blood pressure over target does.
 */
type StrokeCheckAssessment = {
	/** A new or worse neuro deficit since the last check. */
	neuroChange: false | string;
	headacheOrVomiting: false | string;
	bleeding: false | string;
};

/** A blood pressure taken again after treating one over target, e.g. 10 min after labetalol. */
type StrokeCheckRecheck = {
	at: string;
	/** mmHg. */
	systolic: number;
	diastolic: number;
	/** Who charted it. */
	by: string;
	/** What was given before it, e.g. "labetalol 10 mg IV". */
	after?: string;
};

/**
 * A check the bedside did or owes. `at` is its scheduled time. Status from the data: done, due, or overdue (open 10 min
 * past its time; the app works it out, as a bedside task's). Checks still ahead aren't listed: the schedule gives them.
 */
type StrokeCheck = {
	id: string;
	at: string;
	status: "done" | "due" | "overdue";
	readings?: StrokeCheckReadings;
	/** Who charted it and when. */
	done?: { by: string; at: string };
	/** The overdue nudge: when it went and to whom. */
	nudge?: { at: string; to: string[] };
	/** The alert a blood pressure over target or a finding raised: why, when and to whom. */
	alert?: { reason: string; at: string; to: string[] };
	/** The blood pressure taken again after treating it, oldest first. The latest is the patient's blood pressure now. */
	rechecks?: StrokeCheckRecheck[];
};

type StrokeCheckSchedule = {
	/** E.g. "Post-thrombolysis checks". */
	title: string;
	/** Where the intervals and target come from. */
	source: string;
	/** What started the schedule, e.g. "Tenecteplase 18 mg IV". */
	startedWith: string;
	/** When it was given (ISO 8601): the schedule counts from it. */
	startedAt: string;
	/** Where the same schedule shows, e.g. "Sidney Regional": the nurse's screen. */
	sharedWith?: string;
	/** In order: every 15 min for 2 h, every 30 min for 6 h, hourly for 16 h. */
	phases: StrokeCheckPhase[];
	/** Blood pressure stays under this, mmHg. */
	bpTarget: { systolic: number; diastolic: number };
	/** The NIHSS before thrombolysis, for the change. */
	baselineNihss?: number;
	/** Oldest first: the checks done so far, then the one open. */
	checks: StrokeCheck[];
	/** The patient left the hospital: when, and where to. The schedule stops listing checks after it. */
	left?: { at: string; to: string };
	/** Antithrombotics wait for this scan at 24 h: what it is, when it's due, and its result once done. */
	antithromboticHold?: { imaging: string; dueAt: string; status: "pending" | "done"; result?: string };
};

type BloodPressureReading = Pick<StrokeCheckReadings, "systolic" | "diastolic">;

/* -------------------------------------------------------------------------- */
/* The schedule                                                               */
/* -------------------------------------------------------------------------- */

const MINUTE = 60_000;

/** Every check's scheduled time (ISO 8601), from the start, phase by phase. */
function strokeCheckTimes(schedule: Pick<StrokeCheckSchedule, "startedAt" | "phases">): string[] {
	const times: string[] = [];
	let at = Date.parse(schedule.startedAt);
	for (const phase of schedule.phases) {
		const end = at + phase.forHours * 60 * MINUTE;
		while (at + phase.everyMinutes * MINUTE <= end) {
			at += phase.everyMinutes * MINUTE;
			times.push(new Date(at).toISOString());
		}
		at = end;
	}
	return times;
}

/** Whether a blood pressure is at or over the target (the target reads "< 180/105"). */
const bpOverTarget = (target: StrokeCheckSchedule["bpTarget"], readings?: BloodPressureReading) =>
	readings !== undefined && (readings.systolic >= target.systolic || readings.diastolic >= target.diastolic);

/** The assessment's three findings, in order, with their names. */
const assessmentNames: [keyof StrokeCheckAssessment, string][] = [
	["neuroChange", "Neuro change"],
	["headacheOrVomiting", "Headache or vomiting"],
	["bleeding", "Bleeding"],
];

/** What a check found, by name: none when everything was negative or nothing was charted. */
function strokeCheckFindings(assessment?: StrokeCheckAssessment): { name: string; found: string }[] {
	if (!assessment) return [];
	return assessmentNames.flatMap(([key, name]) => {
		const found = assessment[key];
		return found ? [{ name, found }] : [];
	});
}

/** The latest check done. */
const lastDoneCheck = (schedule: StrokeCheckSchedule) => [...schedule.checks].reverse().find((check) => check.status === "done");

/** The patient's latest blood pressure: the latest check's last recheck, else the check's own, with when it was taken. */
function latestStrokeBloodPressure(schedule: StrokeCheckSchedule): (BloodPressureReading & { at?: string; recheck: boolean }) | undefined {
	const last = lastDoneCheck(schedule);
	const recheck = last?.rechecks?.at(-1);
	if (recheck) return { systolic: recheck.systolic, diastolic: recheck.diastolic, at: recheck.at, recheck: true };
	return last?.readings ? { systolic: last.readings.systolic, diastolic: last.readings.diastolic, at: last.done?.at, recheck: false } : undefined;
}

/** The next check: the first scheduled after the last one listed. None once the patient left or the 24 h are over. */
function nextStrokeCheck(schedule: StrokeCheckSchedule): { at: string; number: number } | undefined {
	if (schedule.left) return undefined;
	const open = schedule.checks.find((check) => check.status !== "done");
	const times = strokeCheckTimes(schedule);
	if (open) return { at: open.at, number: times.indexOf(open.at) + 1 };
	const last = schedule.checks.at(-1)?.at;
	const index = last ? times.findIndex((time) => time > last) : 0;
	return index >= 0 && index < times.length ? { at: times[index], number: index + 1 } : undefined;
}

/** The panel's badge: the patient left, a check overdue, a finding, the blood pressure over target, or running. */
function scheduleBadge(schedule: StrokeCheckSchedule): { label: string; variant: BadgeProps["variant"] } {
	if (schedule.left) return { label: "Transferred", variant: "secondary" };
	if (schedule.checks.some((check) => check.status === "overdue")) return { label: "Check overdue", variant: "red" };
	if (strokeCheckFindings(lastDoneCheck(schedule)?.readings?.assessment).length > 0) return { label: "New finding", variant: "red" };
	if (bpOverTarget(schedule.bpTarget, latestStrokeBloodPressure(schedule))) return { label: "BP over target", variant: "red" };
	return { label: "Running", variant: "amber" };
}

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

const formatTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const minutesBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / MINUTE);
const formatTarget = (target: StrokeCheckSchedule["bpTarget"]) => `< ${target.systolic}/${target.diastolic}`;

/** "Every 15 min to 5:31 AM · every 30 min to 11:31 AM · hourly to 3:31 AM". */
function scheduleLine(schedule: Pick<StrokeCheckSchedule, "startedAt" | "phases">) {
	let at = Date.parse(schedule.startedAt);
	return schedule.phases
		.map((phase, index) => {
			at += phase.forHours * 60 * MINUTE;
			const every = phase.everyMinutes === 60 ? "hourly" : `every ${phase.everyMinutes} min`;
			const words = `${every} to ${formatTime(new Date(at).toISOString())}`;
			return index === 0 ? words.charAt(0).toUpperCase() + words.slice(1) : words;
		})
		.join(" · ");
}

/** "Blood pressure 172 over 94, within target", for screen readers. */
const bpSpoken = (readings: BloodPressureReading, over: boolean) =>
	`Blood pressure ${readings.systolic} over ${readings.diastolic}, ${over ? "over target" : "within target"}`;

/** A blood pressure with its target or "Over target" under it. Red when over, in words too. */
function BloodPressure({ readings, target, size = "md" }: { readings?: BloodPressureReading; target: StrokeCheckSchedule["bpTarget"]; size?: "md" | "lg" }) {
	const over = bpOverTarget(target, readings);
	return (
		<span className='flex flex-col'>
			<span
				className={cn(
					"font-semibold tabular-nums",
					size === "lg" ? "font-mono text-3xl" : "text-sm",
					over ? "text-severity-critical" : "text-foreground",
				)}
			>
				{readings ? (
					<>
						<span aria-hidden='true'>
							{readings.systolic}/{readings.diastolic}
						</span>
						<span className='sr-only'>{bpSpoken(readings, over)}</span>
					</>
				) : (
					"--"
				)}
			</span>
			<span aria-hidden='true' className={cn("text-xs", over ? "font-medium text-severity-critical" : "text-muted-foreground")}>
				{over ? `Over target · ${formatTarget(target)}` : `Target ${formatTarget(target)}`}
			</span>
		</span>
	);
}

/**
 * Where the checks are: the latest blood pressure against its target (a recheck's when there is one), the NIHSS against
 * the one before thrombolysis, the next check (or Overdue), the imaging antithrombotics wait for, then what started the
 * schedule, where it's shared and its intervals.
 */
function ScheduleSummary({ schedule }: { schedule: StrokeCheckSchedule }) {
	const last = lastDoneCheck(schedule);
	const bp = latestStrokeBloodPressure(schedule);
	const hold = schedule.antithromboticHold;
	const next = nextStrokeCheck(schedule);
	const overdue = schedule.checks.find((check) => check.status === "overdue");
	const nihss = last?.readings?.nihss;
	const nihssChange = nihss !== undefined && schedule.baselineNihss !== undefined ? nihss - schedule.baselineNihss : undefined;

	return (
		<div className='flex flex-col gap-4 rounded-card border border-border bg-background p-4'>
			<div className='flex items-end justify-between gap-3'>
				<div className='flex flex-col'>
					<span className='text-xs text-muted-foreground'>
						Blood pressure{bp?.at ? ` · ${bp.recheck ? "rechecked " : ""}${formatTime(bp.at)}` : ""}
					</span>
					<BloodPressure readings={bp} target={schedule.bpTarget} size='lg' />
				</div>
				{next ? (
					<p className='flex flex-col text-right text-sm'>
						<span className={cn("font-semibold", overdue ? "text-severity-critical" : "text-foreground")}>
							{overdue ? "Overdue" : "Next check"} · <span className='whitespace-nowrap'>{formatTime(next.at)}</span>
						</span>
						<span className='text-xs text-muted-foreground'>Check {next.number}</span>
					</p>
				) : null}
			</div>
			<dl className='grid grid-cols-2 gap-3'>
				<div className='flex flex-col gap-0.5'>
					<dt className='text-xs text-muted-foreground'>NIHSS</dt>
					<dd className='flex flex-col'>
						<span className='text-lg font-semibold text-foreground tabular-nums'>{nihss ?? "--"}</span>
						{nihssChange !== undefined && nihssChange !== 0 ? (
							<span className='text-xs text-muted-foreground tabular-nums'>
								{nihssChange > 0 ? "▲" : "▼"} {Math.abs(nihssChange)} from {schedule.baselineNihss} before thrombolysis
							</span>
						) : null}
					</dd>
				</div>
				<div className='flex flex-col gap-0.5'>
					<dt className='text-xs text-muted-foreground'>Heart rate</dt>
					<dd className='text-lg font-semibold text-foreground tabular-nums'>{last?.readings?.heartRate ?? "--"}</dd>
				</div>
				{hold ? (
					<div className='col-span-2 flex flex-col gap-0.5'>
						<dt className='text-xs text-muted-foreground'>Before antithrombotics</dt>
						<dd className='text-sm text-foreground'>
							<span className='font-semibold'>{hold.imaging}</span>
							{hold.status === "done"
								? ` · Done${hold.result ? `: ${hold.result}` : ""}`
								: ` · Pending, due ${formatTime(hold.dueAt)}. No antithrombotics until it's read`}
						</dd>
					</div>
				) : null}
			</dl>
			<div className='flex flex-col gap-0.5 text-xs text-muted-foreground'>
				<span>
					{schedule.startedWith} · {formatTime(schedule.startedAt)}
				</span>
				<span>{scheduleLine(schedule)}</span>
				{schedule.left ? (
					<span className='font-medium text-foreground'>
						Left for {schedule.left.to} at {formatTime(schedule.left.at)}
					</span>
				) : schedule.sharedWith ? (
					<span className='inline-flex items-center gap-1'>
						<MonitorSmartphoneIcon aria-hidden='true' className='size-3' />
						Same checks on {schedule.sharedWith}&rsquo;s screen
					</span>
				) : null}
			</div>
		</div>
	);
}

/** The three findings the nurse looks for: "None", or what was found, in red. */
function Assessment({ assessment }: { assessment: StrokeCheckAssessment }) {
	return (
		<dl className='grid grid-cols-3 gap-2'>
			{assessmentNames.map(([key, name]) => {
				const found = assessment[key];
				return (
					<div key={key} className='flex flex-col'>
						<dt className='text-xs text-muted-foreground'>{name}</dt>
						<dd className={cn("text-xs", found ? "font-medium text-severity-critical" : "text-foreground")}>{found || "None"}</dd>
					</div>
				);
			})}
		</dl>
	);
}

/** "Rechecked 3:57 AM after labetalol 10 mg IV: 172/94, within target · Ashley Brooks, RN". */
function Recheck({ recheck, target }: { recheck: StrokeCheckRecheck; target: StrokeCheckSchedule["bpTarget"] }) {
	const over = bpOverTarget(target, recheck);
	return (
		<p className='text-xs text-muted-foreground'>
			Rechecked {formatTime(recheck.at)}
			{recheck.after ? ` after ${recheck.after}` : ""}:{" "}
			<span className={cn("font-medium tabular-nums", over ? "text-severity-critical" : "text-foreground")}>
				<span aria-hidden='true'>
					{recheck.systolic}/{recheck.diastolic}, {over ? "over target" : "within target"}
				</span>
				<span className='sr-only'>{bpSpoken(recheck, over)}</span>
			</span>{" "}
			· {recheck.by}
		</p>
	);
}

/**
 * One check. The latest done and the open one show in full: blood pressure against target, heart rate, NIHSS, the neuro
 * note, the three findings, any nudge or alert, the rechecks and who charted it. Earlier checks fold to one line. The next check still ahead shows as Upcoming.
 */
function StrokeCheckRow({
	check,
	number,
	target,
	full,
}: {
	check: StrokeCheck | { id: string; at: string; status: "upcoming" };
	number: number;
	target: StrokeCheckSchedule["bpTarget"];
	full: boolean;
}) {
	const { prefersReducedMotion } = useMotionPreference();
	const look = checkLook(check);
	const done = "done" in check ? check.done : undefined;
	const readings = "readings" in check ? check.readings : undefined;
	const nudge = "nudge" in check ? check.nudge : undefined;
	const alert = "alert" in check ? check.alert : undefined;
	const rechecks = "rechecks" in check ? (check.rechecks ?? []) : [];
	const findings = strokeCheckFindings(readings?.assessment);
	const late = done ? minutesBetween(check.at, done.at) : 0;
	const over = bpOverTarget(target, readings);
	const lastRecheck = rechecks.at(-1);
	const statusText =
		check.status === "done" && done
			? `Done ${formatTime(done.at)}${late > 10 ? `, ${late} min late` : ""}`
			: check.status === "overdue"
				? "Overdue"
				: check.status === "due"
					? "Due"
					: "Upcoming";

	return (
		<div
			data-status={check.status}
			className={cn(
				"flex flex-col gap-3 rounded-card border p-4 transition-colors duration-500",
				check.status === "overdue"
					? "border-severity-critical-muted bg-severity-critical-subtle"
					: check.status === "due"
						? "border-severity-medium-muted bg-background"
						: "border-border bg-background",
				!full && "gap-1 py-3",
			)}
		>
			<div className='flex items-start gap-3'>
				<AnimatePresence mode='wait' initial={false}>
					<motion.span
						key={look.label}
						variants={prefersReducedMotion ? iconSwapReducedVariants : iconSwapVariants}
						initial='hidden'
						animate='shown'
						exit='hidden'
						className='flex h-[1lh] shrink-0 items-center text-sm'
					>
						<motion.span className='flex' {...(check.status === "done" && !prefersReducedMotion ? confirmPattern : {})}>
							<look.icon aria-hidden='true' className={cn("size-4", look.className)} />
						</motion.span>
					</motion.span>
				</AnimatePresence>
				<div className='flex min-w-0 flex-1 flex-col gap-0.5'>
					<span className='text-sm font-semibold text-foreground'>
						<span className='sr-only'>{look.label}: </span>
						Check {number} · {formatTime(check.at)}
					</span>
					{!full && readings ? (
						<span className={cn("text-xs tabular-nums", over || findings.length > 0 ? "text-severity-critical" : "text-muted-foreground")}>
							{[
								`BP ${readings.systolic}/${readings.diastolic}${over ? ", over target" : ""}${
									lastRecheck ? ` → ${lastRecheck.systolic}/${lastRecheck.diastolic}` : ""
								}`,
								readings.heartRate !== undefined ? `HR ${readings.heartRate}` : undefined,
								readings.nihss !== undefined ? `NIHSS ${readings.nihss}` : undefined,
								...findings.map((finding) => finding.name),
							]
								.filter(Boolean)
								.join(" · ")}
						</span>
					) : null}
				</div>
				<span
					className={cn(
						"shrink-0 text-right text-xs font-medium",
						check.status === "overdue" || late > 10
							? "text-severity-critical"
							: check.status === "done"
								? "text-success"
								: "text-muted-foreground",
					)}
				>
					{statusText}
				</span>
			</div>
			{full ? (
				<>
					{readings ? (
						<>
							<dl className='grid grid-cols-3 gap-2'>
								<div className='flex flex-col'>
									<dt className='text-xs text-muted-foreground'>BP</dt>
									<dd>
										<BloodPressure readings={readings} target={target} />
									</dd>
								</div>
								<div className='flex flex-col'>
									<dt className='text-xs text-muted-foreground'>HR</dt>
									<dd className='text-sm font-semibold text-foreground tabular-nums'>{readings.heartRate ?? "--"}</dd>
								</div>
								<div className='flex flex-col'>
									<dt className='text-xs text-muted-foreground'>NIHSS</dt>
									<dd className='text-sm font-semibold text-foreground tabular-nums'>{readings.nihss ?? "--"}</dd>
								</div>
							</dl>
							{readings.neuro ? <p className='text-xs text-muted-foreground'>Neuro: {readings.neuro}</p> : null}
							{readings.assessment ? <Assessment assessment={readings.assessment} /> : null}
						</>
					) : (
						<p className='text-sm text-muted-foreground'>
							Blood pressure, heart rate and NIHSS, charted at the bedside. Target {formatTarget(target)}.
						</p>
					)}
					{nudge ? <CheckNudge nudge={nudge} /> : null}
					{alert ? (
						<p className='inline-flex items-start gap-1 text-xs text-severity-critical'>
							<BellRingIcon aria-hidden='true' className='mt-0.5 size-3 shrink-0' />
							<span>
								{alert.reason} at {formatTime(alert.at)}: alerted {alert.to.join(" and ")}
							</span>
						</p>
					) : null}
					{rechecks.map((recheck) => (
						<Recheck key={recheck.at} recheck={recheck} target={target} />
					))}
					{done ? <p className='text-xs text-muted-foreground'>Charted by {done.by}</p> : null}
				</>
			) : null}
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* Post-thrombolysis checks                                                   */
/* -------------------------------------------------------------------------- */

/**
 * The post-thrombolysis neuro and blood pressure checks (Scenario 5; PRD Clinical surveillance CSU-040): where they are,
 * then the checks as the bedside nurse charts them, newest first: the next one ahead, the open one, the latest done in
 * full and the earlier ones folded to a line. Overdue checks show their nudge, and a blood pressure over target or a
 * finding its alert and rechecks. Read-only: the nurse charts at the bedside.
 */
function StrokeChecksPanel({
	schedule,
	headingLevel = "h3",
	className,
}: {
	schedule: StrokeCheckSchedule;
	headingLevel?: "h2" | "h3";
	className?: string;
}) {
	const badge = scheduleBadge(schedule);
	const Heading = headingLevel;
	const times = strokeCheckTimes(schedule);
	const numberOf = (at: string) => times.indexOf(at) + 1;
	const lastDone = lastDoneCheck(schedule);
	const next = nextStrokeCheck(schedule);
	const open = schedule.checks.some((check) => check.status !== "done");
	// Newest first; the check still ahead leads while none is open.
	const rows: (StrokeCheck | { id: string; at: string; status: "upcoming" })[] = [
		...(next && !open ? [{ id: `upcoming-${next.at}`, at: next.at, status: "upcoming" as const }] : []),
		...[...schedule.checks].reverse(),
	];
	const overdue = schedule.checks.find((check) => check.status === "overdue");
	const bp = latestStrokeBloodPressure(schedule);
	const findings = strokeCheckFindings(lastDone?.readings?.assessment);
	const announcement = schedule.left
		? ""
		: overdue
			? `Check ${numberOf(overdue.at)} overdue, due at ${formatTime(overdue.at)}.`
			: findings.length > 0
				? `New finding: ${findings.map((finding) => `${finding.name}, ${finding.found}`).join("; ")}.`
				: bp && bpOverTarget(schedule.bpTarget, bp)
					? `${bpSpoken(bp, true)}.`
					: "";

	return (
		<section aria-label={schedule.title} className={cn("flex flex-col gap-4", className)}>
			<div className='flex flex-col gap-1'>
				<div className='flex flex-wrap items-center gap-2'>
					<Heading className='text-base font-bold text-foreground'>{schedule.title}</Heading>
					<AnimatePresence mode='wait' initial={false}>
						<motion.span key={badge.label} variants={fadeVariants} initial='initial' animate='animate' exit='exit'>
							<Badge variant={badge.variant} size='xs'>
								{badge.label}
							</Badge>
						</motion.span>
					</AnimatePresence>
				</div>
				<SourceLabel className='text-xs text-muted-foreground'>Source: {schedule.source}</SourceLabel>
				{/* Read out when a check goes overdue, a finding comes in or the blood pressure goes over target, so a screen
				    reader hears it without hunting for it. */}
				<p className='sr-only' aria-live='polite'>
					{announcement}
				</p>
			</div>
			<ScheduleSummary schedule={schedule} />
			<div className='flex flex-col gap-2'>
				<p className='text-sm font-semibold text-foreground'>Neuro and blood pressure checks</p>
				<ol aria-label='Neuro and blood pressure checks' className='flex flex-col gap-2'>
					{/* A new check slides in at the top (Expand); checks are only ever added. */}
					<AnimatePresence initial={false}>
						{rows.map((check) => (
							<li key={check.id}>
								<Expand>
									<StrokeCheckRow
										check={check}
										number={numberOf(check.at)}
										target={schedule.bpTarget}
										full={check.status !== "done" || check.id === lastDone?.id}
									/>
								</Expand>
							</li>
						))}
					</AnimatePresence>
				</ol>
			</div>
		</section>
	);
}

export {
	bpOverTarget,
	latestStrokeBloodPressure,
	nextStrokeCheck,
	strokeCheckFindings,
	strokeCheckTimes,
	StrokeChecksPanel,
	type StrokeCheck,
	type StrokeCheckAssessment,
	type StrokeCheckPhase,
	type StrokeCheckReadings,
	type StrokeCheckRecheck,
	type StrokeCheckSchedule,
};
