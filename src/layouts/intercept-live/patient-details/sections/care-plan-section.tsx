import * as React from "react";
import { AnimatePresence } from "motion/react";
import {
	ChevronDownIcon,
	CircleAlertIcon,
	CircleCheckIcon,
	ClockIcon,
	GitForkIcon,
	InfoIcon,
	LightbulbIcon,
	MessageSquarePlusIcon,
	PencilIcon,
	PlusIcon,
	TriangleAlertIcon,
	type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/buttons/button";
import {
	CarePlanItem,
	CarePlanPathway,
	CarePlanPathwayHeadings,
	CarePlanProblemCard,
	CarePlanProblemSection,
	CarePlanSuggestion,
	carePlanActionStatuses,
	carePlanGoalStatuses,
	carePlanInterventionStatuses,
	carePlanProblemStatuses,
} from "@/components/cards/care-plan-problem-card";
import {
	OverviewCard,
	OverviewCardLink,
	OverviewCardList,
	OverviewCardRow,
	OverviewCardSource,
	OverviewCardToggle,
} from "@/components/cards/overview-card";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { Detail } from "@/components/data-display/detail";
import { NoData } from "@/components/feedback/no-data";
import { FilterBar, FilterBarChip, FilterBarControls, FilterBarFilters } from "@/components/forms/filter-bar";
import { Label } from "@/components/forms/label";
import { RadioGroup, RadioGroupItem } from "@/components/forms/radio-group";
import { SearchInput } from "@/components/forms/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/forms/select";
import { Textarea } from "@/components/forms/textarea";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/overlays/dialog";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { formatRelativeDate } from "@/lib/relative-date";
import { cn } from "@/lib/utils";

import type { AlertDetailData } from "../../alert-panel/alert-panel";
import { Expand, type CarePathwayStatus } from "../../alert-panel/care-pathway";
import { nextStrokeCheck } from "../../alert-panel/stroke-checks";
import {
	pathwayLine,
	pathwayStatuses,
	type PatientCarePlan,
	type PatientPathwayRunning,
	type PatientPathwaySuggestion,
	type PatientPlanOfCare,
	type PatientPlanOfCareGoal,
	type PatientPlanOfCareGoalStatus,
	type PatientPlanOfCareIntervention,
	type PatientPlanOfCareInvestigation,
	type PatientPlanOfCareItem,
	type PatientPlanOfCareStatus,
} from "../activity";
import type { PatientRecord } from "../patient-details";
import { dueChip, formatSpan, formatTime, formatWhen, freshness, latest, orderStatusVariants } from "../section-parts";

// The care plan (PRD Patient details, "Care Plan tab"): what's wrong with the patient (the problems), what the team wants
// for each (a measurable goal), what it does toward it (the interventions) and whether it's working (the status). The
// hospital keeps it, its plan of care in the record system; Intercept adds pathways (order sets an alert suggested, sent
// for the local physician's co-signature), what they run (a bundle, a protocol, bedside tasks) and keep or transfer.
//
// The Care Plan tab (`CarePlanSection`, Nov 20, 2026, user's call: problem-centered) shows it problem by problem, each
// pathway inside the problem it treats (`problemId`). The Overview's Care plan (`CarePlanCard`) is its compact summary.
// The data types are in `../activity.tsx`, shared with the alert modal's care plan.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/* -------------------------------------------------------------------------- */
/* The pathway's lines                                                        */
/* -------------------------------------------------------------------------- */

/**
 * The pathway an open alert brought, as the Overview shows it (Nov 6, 2026): the alert's detail (its pathway, sepsis
 * bundle, protocol and bedside tasks), where the pathway is now, and the way to the page's Pathway panel.
 */
type OverviewPathway = {
	detail: AlertDetailData;
	status: CarePathwayStatus;
	/** When the clinician marked it completed, as the session has it. */
	completedAt?: string;
	onOpen?: () => void;
};

type RecordedPathway = NonNullable<PatientCarePlan["pathway"]>;

/**
 * The pathway as it stands: an active pathway is **Completed** when the clinician marked it (`sessionStatus`), or when the
 * bedside team evaluated the problem it treats as Met (Nov 20, 2026, user's call: the problem's goal says when the
 * pathway worked), then with when and why.
 */
function withCompletion(
	pathway: RecordedPathway,
	planOfCare: PatientPlanOfCare | undefined,
	sessionStatus?: CarePathwayStatus,
	sessionCompletedAt?: string,
): RecordedPathway {
	if (pathway.status !== "active") return pathway;
	if (sessionStatus === "completed") return { ...pathway, status: "completed", completedAt: sessionCompletedAt ?? pathway.completedAt };
	const problem = planOfCare?.items.find((item) => item.id === pathway.problemId);
	if (problem?.status !== "met") return pathway;
	return {
		...pathway,
		status: "completed",
		completedAt: problem.evaluatedAt ?? planOfCare?.reviewedAt,
		completedBecause: `${problem.problem} met`,
	};
}

/** A bedside task is overdue 10 min past its due time (DU-25), as in the alert's task list. */
const TASK_OVERDUE_AFTER = 10 * MINUTE;

/**
 * The Care plan's lines from the pathway: the suggestion while nobody has decided on it, and what it runs now, a line
 * each: the hour-1 bundle (done so far, time left), the protocol (its next check), the bedside tasks once the orders are
 * sent (how many are open, overdue ones first).
 */
function pathwaySummary(
	{ detail, status }: OverviewPathway,
	now: number | null,
): { suggestion?: PatientPathwaySuggestion; running: PatientPathwayRunning[] } {
	const running: PatientPathwayRunning[] = [];
	const { bundle, protocol, tasks, pathway } = detail;
	if (bundle) {
		const elements = bundle.elements.filter((element) => element.status !== "not-applicable");
		const done = elements.filter((element) => element.status === "complete").length;
		const left = now === null ? null : Math.round((Date.parse(bundle.startedAt) + HOUR - now) / MINUTE);
		running.push({
			label: "Hour-1 sepsis bundle",
			detail: [
				`${done} of ${elements.length} done`,
				done === elements.length || left === null
					? undefined
					: left >= 0
						? `${formatSpan(left)} left`
						: `Past the hour by ${formatSpan(-left)}`,
			]
				.filter(Boolean)
				.join(" · "),
			overdue: left !== null && left < 0 && done < elements.length,
		});
	}
	if (protocol) {
		const next = protocol.checks.find((check) => check.status !== "done");
		running.push({
			label: protocol.title,
			detail: protocol.stopped
				? "Drip stopped"
				: protocol.gapClosed
					? `Gap closed at hour ${protocol.gapClosed.hour}`
					: next
						? `Hour ${next.hour} check ${next.status === "upcoming" ? `at ${formatTime(next.at)}` : next.status}`
						: undefined,
			overdue: !protocol.stopped && next?.status === "overdue",
		});
	}
	const sent = status === "pending" || status === "active";
	if (tasks && sent) {
		const open = tasks.tasks.filter((task) => task.status === "open");
		const overdue = now === null ? [] : open.filter((task) => task.dueAt && now - Date.parse(task.dueAt) > TASK_OVERDUE_AFTER);
		if (open.length)
			running.push({
				label: "Bedside tasks",
				detail: [`${open.length} open`, overdue.length ? `${overdue.length} overdue` : undefined, `shared with ${tasks.sharedWith}`]
					.filter(Boolean)
					.join(" · "),
				overdue: overdue.length > 0,
			});
	}
	return {
		suggestion:
			pathway && status === "suggested" ? { title: pathway.title, source: pathway.source, orders: pathway.orders.length } : undefined,
		running,
	};
}

/** A thing the pathway runs, under its row: the info icon, or the alert icon in red when it's overdue. */
function RunningLine({ item }: { item: PatientPathwayRunning }) {
	const Icon = item.overdue ? CircleAlertIcon : InfoIcon;
	return (
		<p className={cn("flex items-start gap-1.5 text-sm font-medium", item.overdue ? "text-severity-critical-prominent" : "text-info")}>
			<span className='flex h-[1lh] shrink-0 items-center'>
				<Icon aria-hidden='true' className='size-4' />
			</span>
			<span>
				{item.label}
				{item.detail ? ` · ${item.detail}` : null}
				{item.overdue ? <span className='sr-only'> (overdue)</span> : null}
			</span>
		</p>
	);
}

/** One thing due, as Up next lists it: the Overview's card, and a problem's actions. */
type UpNextItem = { id: string; at: string; title: string; detail?: string };

/** What the pathway has due: the bundle's open elements, the protocol's checks, and the open bedside tasks once sent. */
function pathwayUpNext({ detail, status }: OverviewPathway): UpNextItem[] {
	const { bundle, protocol, strokeChecks, tasks } = detail;
	// The stroke schedule's open check (due or overdue), else the next one ahead.
	const strokeNext = strokeChecks ? nextStrokeCheck(strokeChecks) : undefined;
	const sent = status === "pending" || status === "active";
	return [
		...(bundle?.elements ?? []).flatMap((element) =>
			element.status === "pending" || element.status === "in-progress"
				? [
						{
							id: `bundle-${element.id}`,
							at: new Date(Date.parse(bundle!.startedAt) + (element.dueAfter ?? 60) * MINUTE).toISOString(),
							title: element.label,
							detail: `Hour-1 sepsis bundle · ${element.target}`,
						},
					]
				: [],
		),
		// The checks open now (due or overdue), then only the next one coming.
		...(protocol && !protocol.stopped
			? [
					...protocol.checks.filter((check) => check.status === "due" || check.status === "overdue"),
					...protocol.checks.filter((check) => check.status === "upcoming").slice(0, 1),
				]
			: []
		).map((check) => ({ id: `dka-${check.id}`, at: check.at, title: `Hour ${check.hour} check`, detail: protocol!.title })),
		...(strokeNext
			? [{ id: `stroke-${strokeNext.at}`, at: strokeNext.at, title: `Neuro and BP check ${strokeNext.number}`, detail: strokeChecks!.title }]
			: []),
		...(tasks && sent ? tasks.tasks : []).flatMap((task) =>
			task.status === "open" && task.dueAt
				? [{ id: `task-${task.id}`, at: task.dueAt, title: task.title, detail: `${task.assignee} · ${task.from}` }]
				: [],
		),
	];
}

/* -------------------------------------------------------------------------- */
/* CarePlanCard                                                               */
/* -------------------------------------------------------------------------- */

// A plan-of-care goal's status, in the words of the nursing care plan's evaluation: the problem card's own words.
const planOfCareStatuses: Record<PatientPlanOfCareStatus, { label: string; variant: BadgeProps["variant"] }> = carePlanProblemStatuses;

/**
 * The Care plan's rows on the Overview, Intercept's included, before View all: its three-line rows fill about the height
 * of Up next's five two-line rows (Nov 13, 2026, user's call: Up next is the reference, no scrolling inside a card).
 */
const CARE_PLAN_ROWS = 4;

/**
 * The care plan (Intercept-Live `242:12310`, Nov 9, 2026, user's call: Figma's rows): a row each for the pathway (the
 * suggestion waiting for review, or the one sent with where co-signature is) with what it runs now under it, and the
 * decision to keep or transfer with how its checkpoints went. Under them, the hospital's plan of care from its record
 * system (Nov 11, 2026, user's call: every admitted patient has one): a row per problem with its goal, what's done toward
 * it and how it's going. A source line each, Intercept's and the record system's. The Overview's compact summary; the
 * Care Plan tab (`CarePlanSection`) shows the same plan problem by problem.
 */
function CarePlanCard({
	plan,
	planOfCare,
	suggestion,
	running,
	now,
	onShowAll,
	className,
}: {
	plan?: PatientCarePlan;
	planOfCare?: PatientPlanOfCare;
	suggestion?: PatientPathwaySuggestion;
	running: PatientPathwayRunning[];
	now: number | null;
	/** "View all · n" opens the Care Plan tab instead of showing the rest in place. */
	onShowAll?: () => void;
	className?: string;
}) {
	const [showAll, setShowAll] = React.useState(false);
	const pathway = plan?.pathway && withCompletion(plan.pathway, planOfCare);
	const transfer = plan?.transfer;
	const passed = transfer?.checkpoints.filter((checkpoint) => checkpoint.result?.status === "passed").length ?? 0;
	const missed = transfer?.checkpoints.some((checkpoint) => checkpoint.result?.status === "missed");
	const updated = latest([pathway?.at, pathway?.cosignedAt, transfer?.at]);
	const hasPathwayRow = Boolean(pathway || suggestion);
	const hasInterceptRows = hasPathwayRow || running.length > 0 || Boolean(transfer);
	const planItems = planOfCare?.items ?? [];
	// The problems fill the rows Intercept's (the pathway or what runs, keep or transfer) leave, at least one.
	const interceptRows = (hasPathwayRow ? 1 : running.length) + (transfer ? 1 : 0);
	const problemRows = Math.max(1, CARE_PLAN_ROWS - interceptRows);
	const hasMore = planItems.length > problemRows;
	const shownPlanItems = showAll ? planItems : planItems.slice(0, problemRows);

	return (
		<OverviewCard
			title='Care plan'
			className={className}
			// No "View full plan" since Nov 13, 2026 (user's call): the Care Plan tab's pathway blocks open the pathway.
			actions={
				hasMore ? (
					onShowAll ? (
						<OverviewCardLink onClick={onShowAll} aria-label={`View all ${planItems.length} problems of the care plan`}>
							View all · {planItems.length}
						</OverviewCardLink>
					) : (
						<OverviewCardToggle expanded={showAll} total={planItems.length} onToggle={() => setShowAll(!showAll)} />
					)
				) : undefined
			}
			footer={
				updated || planOfCare ? (
					<>
						{updated ? <OverviewCardSource>{freshness("Intercept", updated, now)}</OverviewCardSource> : null}
						{planOfCare ? <OverviewCardSource>{freshness(planOfCare.source, planOfCare.reviewedAt, now)}</OverviewCardSource> : null}
					</>
				) : undefined
			}
		>
			{hasInterceptRows || planItems.length ? (
				<OverviewCardList capped={!showAll}>
					{pathway ? (
						<OverviewCardRow
							title={pathway.title}
							detail={`${pathway.orders.length} ${pathway.orders.length === 1 ? "order" : "orders"}`}
							extra={pathwayLine(pathway, now)}
							aside={
								<Badge variant={pathwayStatuses[pathway.status].variant} size='xs'>
									{pathwayStatuses[pathway.status].label}
								</Badge>
							}
						>
							{running.map((item) => (
								<RunningLine key={item.label} item={item} />
							))}
						</OverviewCardRow>
					) : suggestion ? (
						<OverviewCardRow
							title={suggestion.title}
							detail={`${suggestion.orders === 1 ? "1 order" : `${suggestion.orders} orders`} waiting for your review`}
							aside={
								<Badge variant={recommendedBadge.variant} size='xs'>
									{recommendedBadge.label}
								</Badge>
							}
						>
							{running.map((item) => (
								<RunningLine key={item.label} item={item} />
							))}
						</OverviewCardRow>
					) : (
						running.map((item) => (
							<OverviewCardRow
								key={item.label}
								title={item.label}
								detail={item.detail}
								aside={
									<Badge variant={item.overdue ? "red" : "blue"} size='xs'>
										{item.overdue ? "Overdue" : "In progress"}
									</Badge>
								}
							/>
						))
					)}
					{transfer ? (
						<OverviewCardRow
							title={transfer.label}
							detail={transfer.checkpoints.length ? `${passed} of ${transfer.checkpoints.length} checkpoints passed` : transfer.rationale}
							extra={[transfer.by, formatWhen(transfer.at, now)].filter(Boolean).join(" · ")}
							aside={
								transfer.outcome ? (
									<Badge variant='green' size='xs'>
										{transfer.outcome.label}
									</Badge>
								) : missed ? (
									<Badge variant='red' size='xs'>
										Checkpoint missed
									</Badge>
								) : transfer.checkpoints.length > passed ? (
									<Badge variant='secondary' size='xs'>
										Checkpoints due
									</Badge>
								) : undefined
							}
						/>
					) : null}
					{shownPlanItems.map((item) => (
						<OverviewCardRow
							key={item.problem}
							title={item.problem}
							detail={`Goal: ${item.goal}`}
							aside={
								<Badge variant={planOfCareStatuses[item.status].variant} size='xs'>
									{planOfCareStatuses[item.status].label}
								</Badge>
							}
						>
							{item.interventions ? <p className='text-sm text-muted-foreground'>{item.interventions}</p> : null}
						</OverviewCardRow>
					))}
				</OverviewCardList>
			) : (
				<NoData>Care plan not received from the record system yet.</NoData>
			)}
		</OverviewCard>
	);
}

/* -------------------------------------------------------------------------- */
/* CarePlanSection                                                            */
/* -------------------------------------------------------------------------- */

/** A pathway as the tab shows it, from an alert or from the recorded plan. */
type PathwayBlockData = {
	key: string;
	title: string;
	/** Recommended (suggested), Awaiting co-signature, In progress, Declined; or, for what runs without a pathway, In progress / Overdue. */
	badge: { label: string; variant: BadgeProps["variant"] };
	suggested: boolean;
	/** Under the title: the orders waiting for review, or where the pathway is, with when. */
	line?: string;
	/** Muted, after the line: where a suggestion comes from, how many orders were sent. */
	extra?: string;
	running: PatientPathwayRunning[];
	/** The plan-of-care problem it treats. */
	problemId?: string;
	onOpen?: () => void;
	/** Its steps, for its problem's history: the alert that suggested it, sent, co-signed, declined, completed. */
	events: ProblemEvent[];
	/** Its orders, for its problem's details, with their status from the pathway (none while it's suggested). */
	orders: ProblemOrder[];
};

/** One line of a problem's history: an evaluation by the bedside team (`status`), or a step of a pathway that treats it. */
type ProblemEvent = { key: string; at: string; title: string; detail?: string; by?: string; status?: PatientPlanOfCareStatus };

/** One order of a pathway, as the problem's details list it. `suggested`: the dose it replaced, when edited. */
type ProblemOrder = { name: string; dose: string; suggested?: string; status?: { label: string; variant: BadgeProps["variant"] } };

const severityWords = { critical: "Critical", high: "High", medium: "Medium", low: "Low" } as const;

/** The alert that suggested a pathway, as its first step. */
const alertEvent = (detail: AlertDetailData, pathwayTitle?: string): ProblemEvent => ({
	key: `${detail.alert.id}-alert`,
	at: detail.alert.firedAt,
	title: `${severityWords[detail.alert.severity] ?? "An"} alert: ${detail.alert.title}`,
	detail: pathwayTitle ? `Recommended the ${pathwayTitle}` : undefined,
	by: detail.alert.source.name,
});

/** A pathway's steps once it was decided: sent, co-signed, declined, completed. */
function decidedEvents(key: string, state: RecordedPathway): ProblemEvent[] {
	if (state.status === "declined")
		return [{ key: `${key}-declined`, at: state.at, title: `${state.title} declined`, detail: state.rationale, by: state.by }];
	const edited = state.orders.filter((order) => order.suggested).length;
	return [
		{
			key: `${key}-sent`,
			at: state.at,
			title: `${state.title} sent for co-signature`,
			detail: edited ? `${edited} edited ${edited === 1 ? "dose" : "doses"}` : undefined,
			by: state.by,
		},
		...(state.cosignedAt
			? [
					{
						key: `${key}-cosigned`,
						at: state.cosignedAt,
						title: `Co-signed by ${state.cosigner ?? "the local physician"}`,
						detail: "Orders active",
					},
				]
			: []),
		...(state.status === "completed" && state.completedAt
			? [
					{
						key: `${key}-completed`,
						at: state.completedAt,
						title: `${state.title} completed`,
						detail: state.completedBecause,
						by: state.completedBecause ? undefined : (state.by ?? "You"),
					},
				]
			: []),
	];
}

/** A pathway's orders with their status: awaiting co-signature, or active (still once it's completed). */
function pathwayOrders(state: RecordedPathway | undefined, orders: { name: string; dose: string; suggested?: string }[]): ProblemOrder[] {
	if (state?.status === "declined") return [];
	const status = !state
		? undefined
		: state.status === "pending"
			? { label: "Awaiting co-signature", variant: "amber" as const }
			: { label: "Active", variant: "green" as const };
	return orders.map((order) => ({ ...order, status }));
}

/**
 * The Summary's filters (PRD Care plan CPL-010), chips in the filter bar: each applies one, All problems clears it. One
 * at a time, as Monitoring's quick views.
 */
type CarePlanFilterId = "attention" | "not-progressing" | "actions-due" | "recommendations" | "met";

/** The Summary's chips, in Figma's order, each with what its filter says when nothing matches. */
const summaryIndicators: { id: CarePlanFilterId | null; label: string; icon?: LucideIcon; empty: string }[] = [
	{ id: null, label: "All problems", empty: "Care plan not received from the record system yet." },
	{ id: "attention", label: "Requires attention", icon: TriangleAlertIcon, empty: "Nothing requires your attention." },
	{ id: "not-progressing", label: "Not progressing", icon: CircleAlertIcon, empty: "Every problem is progressing or met." },
	{ id: "actions-due", label: "Actions due", icon: ClockIcon, empty: "No action is due in the next hour." },
	{ id: "recommendations", label: "Pending recommendations", icon: LightbulbIcon, empty: "No recommendation is waiting for review." },
	{ id: "met", label: "Met", icon: CircleCheckIcon, empty: "No problem is met yet." },
];

/**
 * How soon an action counts in Actions due: overdue, or due within the hour, as Up next turns its due time amber. An
 * assumption until clinical prioritization sets it (PRD Care plan §9).
 */
const ACTION_DUE_WITHIN = HOUR;

/** The badge beside a goal's suggested progress, waiting for the clinician's review. */
const needsReviewBadge = { label: "Needs review", variant: "yellow" } as const;
// A pathway waiting for the clinician's decision: its status, Recommended (PRD Care plan §3.4), the alert panel's word and color.
const recommendedBadge = { label: "Recommended", variant: "yellow" } as const;

/** Where each problem sits: one with a pathway waiting for review first, then not progressing, progressing, met. */
const problemOrder: Record<PatientPlanOfCareStatus, number> = { "not-progressing": 1, progressing: 2, met: 3 };

/** "9 h ago", "just now": how long ago, for "Evaluated 9 h ago" and "Meditech · reviewed 9 h ago". */
const ago = (at: string, now: number) => formatRelativeDate(at, now).label.toLowerCase();

const ordersLabel = (count: number) => `${count} ${count === 1 ? "order" : "orders"}`;

/**
 * The tab's pathways: each alert's (suggested, or where it is, from the recorded plan when it's the same pathway), what
 * each runs, and the recorded plan's pathway when no alert brings it (the alert has left). An alert with no pathway but
 * something running (a sepsis bundle before its pathway) shows each running line as its own block, as the Overview does.
 */
function pathwayBlocks(
	plan: PatientCarePlan | undefined,
	planOfCare: PatientPlanOfCare | undefined,
	pathways: OverviewPathway[],
	now: number | null,
): PathwayBlockData[] {
	const recorded = plan?.pathway && withCompletion(plan.pathway, planOfCare);
	const blocks: PathwayBlockData[] = [];
	let recordedShown = false;
	for (const item of pathways) {
		const { detail, status, onOpen } = item;
		const { suggestion, running } = pathwaySummary(item, now);
		const problemId = detail.problemId;
		const key = detail.alert.id;
		if (suggestion) {
			blocks.push({
				key,
				title: suggestion.title,
				badge: recommendedBadge,
				suggested: true,
				line: `${ordersLabel(suggestion.orders)} waiting for your review`,
				extra: suggestion.source,
				running,
				problemId,
				onOpen,
				events: [alertEvent(detail, suggestion.title)],
				orders: pathwayOrders(undefined, detail.pathway?.orders ?? []),
			});
		} else if (detail.pathway) {
			const same = recorded && recorded.title === detail.pathway.title ? recorded : undefined;
			if (same) recordedShown = true;
			const record = detail.pathwayRecord;
			// The recorded plan when it has this pathway; the alert's record of it otherwise. Completed when marked, or when
			// its problem is Met.
			const recordedState: RecordedPathway | undefined =
				same ??
				(status !== "suggested" && record?.sentAt
					? {
							title: detail.pathway.title,
							status: status === "completed" ? "active" : status,
							orders: detail.pathway.orders,
							at: record.sentAt,
							cosigner: detail.pathway.cosigner.name,
							cosignedAt: record?.cosignedAt,
							completedAt: record?.completedAt,
							rationale: record?.rationale,
							problemId,
						}
					: undefined);
			const state =
				recordedState &&
				withCompletion({ ...recordedState, problemId: recordedState.problemId ?? problemId }, planOfCare, status, item.completedAt);
			const done = (state?.status ?? status) === "completed";
			const badgeStatus = status === "suggested" ? "pending" : status;
			const edited = same ? same.orders.filter((order) => order.suggested).length : (record?.edited?.length ?? 0);
			const count = same ? same.orders.length : detail.pathway.orders.length;
			blocks.push({
				key,
				title: detail.pathway.title,
				badge: pathwayStatuses[state?.status ?? badgeStatus],
				suggested: false,
				line: state ? pathwayLine(state, now) : done && item.completedAt ? `Completed · ${formatWhen(item.completedAt, now)}` : undefined,
				extra: [ordersLabel(count), edited ? `${edited} edited` : undefined].filter(Boolean).join(" · "),
				// Nothing runs once it's done.
				running: done ? [] : running,
				problemId: same?.problemId ?? problemId,
				onOpen,
				events: [alertEvent(detail, detail.pathway.title), ...(state ? decidedEvents(key, state) : [])],
				orders: pathwayOrders(
					state,
					same
						? same.orders
						: detail.pathway.orders.map((order) => ({
								name: order.name,
								dose: order.dose,
								suggested: record?.edited?.includes(order.id) ? record.suggested?.find((item) => item.id === order.id)?.dose : undefined,
							})),
				),
			});
		} else {
			for (const line of running)
				blocks.push({
					key: `${key}-${line.label}`,
					title: line.label,
					badge: line.overdue ? { label: "Overdue", variant: "red" } : { label: "In progress", variant: "blue" },
					suggested: false,
					line: line.detail,
					running: [],
					problemId,
					onOpen,
					events: [{ ...alertEvent(detail), key: `${key}-${line.label}-alert`, detail: `Started ${line.label}` }],
					orders: [],
				});
		}
	}
	if (recorded && !recordedShown) {
		const edited = recorded.orders.filter((order) => order.suggested).length;
		blocks.push({
			key: "recorded",
			title: recorded.title,
			badge: pathwayStatuses[recorded.status],
			suggested: false,
			line: pathwayLine(recorded, now),
			extra: [ordersLabel(recorded.orders.length), edited ? `${edited} edited` : undefined].filter(Boolean).join(" · "),
			running: [],
			problemId: recorded.problemId,
			events: decidedEvents("recorded", recorded),
			orders: pathwayOrders(recorded, recorded.orders),
		});
	}
	// The pathways the hospital's plan runs for a problem, started there, not from an alert: no panel to open them in.
	for (const problem of planOfCare?.items ?? [])
		(problem.pathways ?? []).forEach((pathway, index) => {
			const key = `${problem.id}-pathway-${index}`;
			const state = withCompletion({ ...pathway, problemId: problem.id }, planOfCare);
			blocks.push({
				key,
				title: state.title,
				badge: pathwayStatuses[state.status],
				suggested: false,
				// Who started it and when, rather than its badge again ("In progress · 11:48 AM").
				line:
					state.status === "active" && !state.cosignedAt
						? [`Started${state.by ? ` by ${state.by}` : ""}`, formatWhen(state.at, now)].filter(Boolean).join(" · ")
						: pathwayLine(state, now),
				extra: ordersLabel(state.orders.length),
				running: [],
				problemId: problem.id,
				// Started by the hospital, so no "sent for co-signature": its start, then what follows it.
				events: [
					{ key: `${key}-started`, at: state.at, title: `${state.title} started`, by: state.by },
					...decidedEvents(key, state).filter((event) => event.key !== `${key}-sent`),
				],
				orders: pathwayOrders(state, state.orders),
			});
		});
	return blocks;
}

/** The way to a pathway: **Review pathway** while it's a suggestion, **Open pathway** after. */
const pathwayActionLabel = (block: PathwayBlockData) => (block.suggested ? "Review pathway" : "Open pathway");

/**
 * A pathway in its problem's Pathways section, laid out as every other section's items (`CarePlanItem`): its name with
 * its status beside it, one muted line (where it is, with when, then its orders), what it runs now, and the way to it
 * (the page's Pathway panel, or the alert without one).
 */
function PathwayItem({ block }: { block: PathwayBlockData }) {
	// The line can be a sentence ("Orders active."), so its period goes when its orders follow it.
	const detail = [block.extra ? block.line?.replace(/\.$/, "") : block.line, block.extra].filter(Boolean).join(" · ");
	return (
		<CarePlanItem title={block.title} badges={[block.badge]} detail={detail || undefined}>
			{block.running.length || block.onOpen ? (
				<div className='flex flex-col items-start gap-2'>
					{block.running.length ? (
						<div className='flex flex-col gap-1'>
							{block.running.map((item) => (
								<RunningLine key={item.label} item={item} />
							))}
						</div>
					) : null}
					{block.onOpen ? (
						<Button variant='outline' size='sm' onClick={block.onOpen}>
							<GitForkIcon aria-hidden='true' />
							{pathwayActionLabel(block)}
						</Button>
					) : null}
				</div>
			) : null}
		</CarePlanItem>
	);
}

/**
 * A pathway that treats no problem on the plan, on its own beside the problems: a block with its title and status, where
 * it is, what it runs now and the way to it. A suggestion is dashed, as in the alert.
 */
function PathwayBlock({ block }: { block: PathwayBlockData }) {
	return (
		<CarePlanPathway
			title={block.title}
			status={block.badge}
			suggested={block.suggested}
			line={block.line}
			extra={block.extra}
			action={block.onOpen ? { label: pathwayActionLabel(block), onSelect: block.onOpen } : undefined}
		>
			{block.running.length ? block.running.map((item) => <RunningLine key={item.label} item={item} />) : null}
		</CarePlanPathway>
	);
}

/** A problem's history, newest first: the bedside team's evaluations, then the steps of every pathway that treats it. */
function problemHistory(item: PatientPlanOfCareItem, blocks: PathwayBlockData[]): ProblemEvent[] {
	const evaluations: ProblemEvent[] = (item.history ?? []).map((evaluation, index) => ({
		key: `${item.id}-evaluation-${index}`,
		at: evaluation.at,
		title: "Evaluated",
		detail: evaluation.note,
		by: evaluation.by,
		status: evaluation.status,
	}));
	return [...evaluations, ...blocks.flatMap((block) => block.events)].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

/** A goal's key within the page's session, so a confirmed or dismissed suggestion stays with its patient and problem. */
const goalKey = (recordId: string | undefined, item: PatientPlanOfCareItem, goal: PatientPlanOfCareGoal) => `${recordId ?? ""}:${item.id}:${goal.id}`;

/**
 * What the clinician did with a goal's suggestion this session: confirmed it (the goal takes its progress), dismissed it,
 * or revised it (recorded another progress through Update progress).
 */
type GoalDecision = { decision: "confirmed" | "dismissed" | "revised"; at: string };

/** A problem's goals: its own, one by one, or its one goal at the problem's progress when the record has them as one line. */
function goalsOf(item: PatientPlanOfCareItem): PatientPlanOfCareGoal[] {
	return item.goals ?? [{ id: "goal", goal: item.goal, status: item.status }];
}

/** Its goals as they stand after the session's decisions: a confirmed suggestion's progress taken, a decided one gone. */
function goalsNow(recordId: string | undefined, item: PatientPlanOfCareItem, decisions: Record<string, GoalDecision>) {
	return goalsOf(item).map((goal) => {
		const decided = decisions[goalKey(recordId, item, goal)];
		if (!decided || !goal.suggestion) return goal;
		return {
			...goal,
			status: decided.decision === "confirmed" ? goal.suggestion.status : goal.status,
			suggestion: undefined,
		};
	});
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** A problem's interventions: its own, one by one, or its line split at " · ", with no status (none is verified). */
function interventionsOf(item: PatientPlanOfCareItem): PatientPlanOfCareIntervention[] {
	if (item.interventionList) return item.interventionList;
	return (item.interventions ?? "")
		.split(" · ")
		.filter(Boolean)
		.map((name) => ({ name: capitalize(name) }));
}

/** The suggestion's confirm button, in the words of the progress it suggests. */
const confirmLabels: Record<PatientPlanOfCareStatus, string> = {
	met: "Confirm goal met",
	progressing: "Confirm progressing",
	"not-progressing": "Confirm not progressing",
};

/** A reading's label muted, its value and time in the text color: "Latest HR: 88 bpm · 10:42 AM". */
function GoalReading({ latest }: { latest: NonNullable<PatientPlanOfCareGoal["latest"]> }) {
	return (
		<>
			{latest.label}:{" "}
			<span className='text-foreground'>
				{latest.value}
				{latest.at ? ` · ${formatTime(latest.at)}` : null}
			</span>
		</>
	);
}

/** An investigation's line: its kind, then when it was collected and that the result is pending, or its result. */
function investigationLine(investigation: PatientPlanOfCareInvestigation, now: number | null) {
	const when = investigation.at && now !== null ? `${investigation.status} ${ago(investigation.at, now)}` : undefined;
	return [investigation.kind, investigation.result ?? (when ? `${when}, result pending` : undefined)].filter(Boolean).join(" · ");
}

/** One of a problem's open actions, from its plan of care or from what the pathway that treats it has due. */
type ProblemAction = {
	key: string;
	title: string;
	status: "pending" | "in-progress";
	dueAt?: string;
	/** Who does it and where it comes from: "Hospital team · Ellen Parker, MD · Rounds", or the pathway's line. */
	detail?: string;
};

const teamWords = { intercept: "Intercept team", hospital: "Hospital team" } as const;

/**
 * A problem's open actions (PRD Care plan CPL-025), soonest due first (overdue ones lead), those without a due time last:
 * its own, and what the pathways that treat it have due (their bundle, protocol checks and bedside tasks), the same
 * records the Overview's Up next lists.
 */
function problemActions(item: PatientPlanOfCareItem, pathways: OverviewPathway[]): ProblemAction[] {
	const own: ProblemAction[] = (item.actions ?? []).flatMap((action) =>
		action.status === "pending" || action.status === "in-progress"
			? [
					{
						key: `${item.id}-${action.id}`,
						title: action.title,
						status: action.status,
						dueAt: action.dueAt,
						detail: [teamWords[action.team], action.assignee, action.source].filter(Boolean).join(" · "),
					},
				]
			: [],
	);
	const fromPathways: ProblemAction[] = pathways
		.filter((pathway) => pathway.detail.problemId === item.id)
		.flatMap((pathway) => pathwayUpNext(pathway))
		.map((due) => ({ key: due.id, title: due.title, status: "pending", dueAt: due.at, detail: due.detail }));
	const dueOrder = (action: ProblemAction) => (action.dueAt ? Date.parse(action.dueAt) : Number.MAX_SAFE_INTEGER);
	return [...own, ...fromPathways].sort((a, b) => dueOrder(a) - dueOrder(b));
}

const isOverdue = (action: ProblemAction, now: number | null) => now !== null && !!action.dueAt && Date.parse(action.dueAt) < now;
const isDue = (action: ProblemAction, now: number | null) =>
	now !== null && !!action.dueAt && Date.parse(action.dueAt) - now <= ACTION_DUE_WITHIN;

/** A progress update recorded this session (CPL-014): the problem's progress, each goal's, the note, a proposed change. */
type ProgressUpdate = {
	at: string;
	status: PatientPlanOfCareStatus;
	goals: Record<string, PatientPlanOfCareGoalStatus>;
	note?: string;
	/** A new goal or intervention, proposed until the hospital's attending accepts or declines it. */
	proposal?: { goal?: string; intervention?: string };
};

/** What the clinician added to a problem this session: progress updates and clinical updates (CPL-061), oldest first. */
type ProblemSession = { updates: ProgressUpdate[]; notes: { at: string; text: string }[] };

/** When the problem was last assessed and by whom: this session's update, else the record's latest evaluation. */
function lastAssessment(item: PatientPlanOfCareItem, session: ProblemSession | undefined, reviewedAt: string | undefined) {
	const update = session?.updates.at(-1);
	if (update) return { at: update.at, by: "You" };
	const evaluation = [...(item.history ?? [])].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
	if (evaluation) return { at: evaluation.at, by: evaluation.by };
	const at = item.evaluatedAt ?? reviewedAt;
	return at ? { at } : undefined;
}

/** This session's progress updates, proposals and clinical updates, as lines of the problem's history. */
function sessionEvents(item: PatientPlanOfCareItem, session: ProblemSession | undefined): ProblemEvent[] {
	if (!session) return [];
	return [
		...session.updates.flatMap((update, index): ProblemEvent[] => [
			{ key: `${item.id}-update-${index}`, at: update.at, title: "Evaluated", detail: update.note, by: "You", status: update.status },
			...(update.proposal
				? [
						{
							key: `${item.id}-proposal-${index}`,
							at: update.at,
							title: "Proposed a change to the plan",
							detail: [
								update.proposal.goal ? `Goal: ${update.proposal.goal}` : undefined,
								update.proposal.intervention ? `Intervention: ${update.proposal.intervention}` : undefined,
								"Awaiting the attending",
							]
								.filter(Boolean)
								.join(" · "),
							by: "You",
						},
					]
				: []),
		]),
		...session.notes.map((note, index) => ({ key: `${item.id}-note-${index}`, at: note.at, title: "Clinical update", detail: note.text, by: "You" })),
	];
}

/** A proposed goal or intervention, under the established ones: marked, so it never reads as part of the plan yet. */
const proposedBadge = { label: "Proposed · Awaiting the attending", variant: "outline" } as const;

const addButton = (label: string) => (
	// Inert in the prototype: the forms to add a goal, an intervention or a problem aren't designed yet (PRD Care plan).
	<Button variant='neutral' size='sm'>
		<PlusIcon aria-hidden='true' />
		{label}
	</Button>
);

/**
 * One problem of the plan of care (Intercept-Live Care Plan `440:22439`, Dec 9, 2026): the problem, its goals in short and
 * what waits for review, View history and its progress, then its Goals (each with its progress, its reading and
 * Intercept's suggestion), Interventions, Investigations and Pathways, each opening on its own. View history opens its
 * details in place (read-only, the plan is the hospital's): its history, newest first, and the orders its pathways placed.
 */
function ProblemCard({
	item,
	goals,
	blocks,
	actions,
	evaluations,
	proposals,
	lastAssessed,
	now,
	onDecideGoal,
	onReviseGoal,
	onUpdateProgress,
	onAddUpdate,
}: {
	/** The problem, its progress as it stands after this session's updates. */
	item: PatientPlanOfCareItem;
	/** Its goals as they stand (`goalsNow`). */
	goals: PatientPlanOfCareGoal[];
	blocks: PathwayBlockData[];
	/** Its open actions, soonest due first (`problemActions`). */
	actions: ProblemAction[];
	/** The session's lines for its history: decisions on its goals' suggestions, progress and clinical updates. */
	evaluations: ProblemEvent[];
	/** The goals and interventions proposed this session, awaiting the attending. */
	proposals: { goals: string[]; interventions: string[] };
	lastAssessed?: { at: string; by?: string };
	now: number | null;
	onDecideGoal: (goal: PatientPlanOfCareGoal, decision: "confirmed" | "dismissed") => void;
	/** Revise assessment: Update progress, the goal set to the progress Intercept suggests, for the clinician to change. */
	onReviseGoal: (goal: PatientPlanOfCareGoal) => void;
	onUpdateProgress: () => void;
	onAddUpdate: () => void;
}) {
	const history = [...evaluations, ...problemHistory(item, blocks)].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
	const next = actions[0];
	const nextChip = next?.dueAt && now !== null ? dueChip(next.dueAt, now) : undefined;
	const orders = blocks.flatMap((block) => block.orders.map((order) => ({ ...order, key: `${block.key}-${order.name}` })));
	const interventions = interventionsOf(item);
	const investigations = item.investigations ?? [];
	const toReview = goals.filter((goal) => goal.suggestion).length + blocks.filter((block) => block.suggested).length;
	return (
		<CarePlanProblemCard
			problem={item.problem}
			status={item.status}
			goals={{ met: goals.filter((goal) => goal.status === "met").length, total: goals.length }}
			toReview={toReview}
			// The soonest action, overdue first (CPL-026): shown open or collapsed, and never made up.
			upNext={
				next ? (
					<>
						<span className='font-medium'>{next.title}</span>
						{nextChip ? (
							<Badge variant={nextChip.variant} size='xs'>
								{nextChip.label}
							</Badge>
						) : null}
					</>
				) : (
					<span className='text-muted-foreground'>No next action documented</span>
				)
			}
			footer={
				<>
					{/* Links have no padding, so 16px keeps the two apart. */}
					<span className='flex flex-wrap gap-x-4'>
						<Button variant='link' size='sm' onClick={onAddUpdate}>
							<MessageSquarePlusIcon aria-hidden='true' />
							Add update
						</Button>
						<Button variant='link' size='sm' onClick={onUpdateProgress}>
							<PencilIcon aria-hidden='true' />
							Update progress
						</Button>
					</span>
					<span>
						{lastAssessed
							? `Last assessed ${now === null ? formatWhen(lastAssessed.at, now) : ago(lastAssessed.at, now)}${lastAssessed.by ? ` · ${lastAssessed.by}` : ""}`
							: "Not assessed yet"}
					</span>
				</>
			}
			details={
				<div className='flex flex-col gap-4'>
					<div className='flex flex-col gap-1'>
						<h3 className='text-sm font-semibold text-foreground'>History</h3>
						<ul className='flex flex-col'>
							{history.map((event) => (
								<li key={event.key} className='flex items-start gap-4 border-b border-border py-2.5 first:border-t'>
									<time dateTime={event.at} className='w-28 shrink-0 text-sm text-muted-foreground tabular-nums'>
										{formatWhen(event.at, now)}
									</time>
									<div className='flex min-w-0 flex-1 flex-col'>
										<span className='flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-foreground'>
											{event.title}
											{event.status ? (
												<Badge variant={planOfCareStatuses[event.status].variant} size='xs'>
													{planOfCareStatuses[event.status].label}
												</Badge>
											) : null}
										</span>
										{event.detail || event.by ? (
											<span className='text-sm text-muted-foreground'>{[event.detail, event.by].filter(Boolean).join(" · ")}</span>
										) : null}
									</div>
								</li>
							))}
						</ul>
					</div>
					{orders.length ? (
						<div className='flex flex-col gap-1'>
							<h3 className='text-sm font-semibold text-foreground'>Orders</h3>
							<ul className='flex flex-col'>
								{orders.map((order) => (
									<li key={order.key} className='flex items-start justify-between gap-3 border-b border-border py-2.5 first:border-t'>
										<div className='flex min-w-0 flex-col'>
											<span className='flex flex-wrap items-center gap-x-2 text-sm font-medium text-foreground'>
												{order.name}
												{order.suggested ? (
													<Badge variant='secondary' size='xs'>
														Edited
													</Badge>
												) : null}
											</span>
											<span className='text-sm text-foreground'>{order.dose}</span>
											{order.suggested ? <span className='text-sm text-muted-foreground line-through'>{order.suggested}</span> : null}
										</div>
										{order.status ? (
											<Badge variant={order.status.variant} size='xs' className='shrink-0'>
												{order.status.label}
											</Badge>
										) : null}
									</li>
								))}
							</ul>
						</div>
					) : null}
				</div>
			}
		>
			<CarePlanProblemSection
				title='Goals'
				count={goals.length}
				// Every section starts closed, a review included (user's call, Dec 9, 2026): the card's "n to review" and the
				// Needs review chip say where one waits.
				action={addButton("Add goal")}
			>
				{goals.map((goal) => (
					<CarePlanItem
						key={goal.id}
						title={goal.goal}
						badges={[carePlanGoalStatuses[goal.status], ...(goal.suggestion ? [needsReviewBadge] : [])]}
						detail={goal.latest ? <GoalReading latest={goal.latest} /> : goal.note}
					>
						{goal.suggestion ? (
							<CarePlanSuggestion
								confirmLabel={confirmLabels[goal.suggestion.status]}
								onDismiss={() => onDecideGoal(goal, "dismissed")}
								onRevise={() => onReviseGoal(goal)}
								onConfirm={() => onDecideGoal(goal, "confirmed")}
							>
								{goal.suggestion.text}
							</CarePlanSuggestion>
						) : null}
					</CarePlanItem>
				))}
				{proposals.goals.map((goal, index) => (
					<CarePlanItem key={`proposed-${index}`} title={goal} badges={[proposedBadge]} />
				))}
			</CarePlanProblemSection>
			<CarePlanProblemSection
				title='Interventions'
				count={interventions.length}
				action={addButton("Add intervention")}
			>
				{interventions.map((intervention) => (
					<CarePlanItem
						key={intervention.name}
						title={intervention.name}
						badges={intervention.status ? [carePlanInterventionStatuses[intervention.status]] : undefined}
						detail={
							[intervention.kind, intervention.detail, intervention.supports ? `Supports ${intervention.supports}` : undefined]
								.filter(Boolean)
								.join(" · ") || undefined
						}
					/>
				))}
				{proposals.interventions.map((intervention, index) => (
					<CarePlanItem key={`proposed-${index}`} title={intervention} badges={[proposedBadge]} />
				))}
			</CarePlanProblemSection>
			{investigations.length ? (
				<CarePlanProblemSection title='Investigations' count={investigations.length}>
					{investigations.map((investigation) => (
						<CarePlanItem
							key={investigation.name}
							title={investigation.name}
							badges={[{ label: investigation.status, variant: orderStatusVariants[investigation.status] ?? "secondary" }]}
							detail={investigationLine(investigation, now)}
						/>
					))}
				</CarePlanProblemSection>
			) : null}
			{blocks.length ? (
				<CarePlanProblemSection title='Pathways' count={blocks.length}>
					{blocks.map((block) => (
						<PathwayItem key={block.key} block={block} />
					))}
				</CarePlanProblemSection>
			) : null}
			{/* Its open actions (CPL-025), each with its status and, beside it, how soon it's due or how overdue. */}
			{actions.length ? (
				<CarePlanProblemSection title='Actions' count={actions.length}>
					{actions.map((action) => {
						const chip = action.dueAt && now !== null ? dueChip(action.dueAt, now) : undefined;
						return (
							<CarePlanItem
								key={action.key}
								title={action.title}
								badges={[carePlanActionStatuses[action.status], ...(chip ? [chip] : [])]}
								detail={[action.dueAt ? `Due ${formatWhen(action.dueAt, now)}` : "No due time", action.detail].filter(Boolean).join(" · ")}
							/>
						);
					})}
				</CarePlanProblemSection>
			) : null}
		</CarePlanProblemCard>
	);
}

/**
 * Keep or transfer: the decision, who made it and when, the reason, each checkpoint (when it's due or how soon, what it
 * checks, how it went) and what keeping the patient saved once every checkpoint passed.
 */
function DispositionCard({ transfer, now }: { transfer: NonNullable<PatientCarePlan["transfer"]>; now: number | null }) {
	const passed = transfer.checkpoints.filter((checkpoint) => checkpoint.result?.status === "passed").length;
	return (
		<OverviewCard
			title={transfer.label}
			actions={
				transfer.outcome ? (
					<Badge variant='green' size='sm'>
						{transfer.outcome.label}
					</Badge>
				) : undefined
			}
		>
			<div className='flex flex-col gap-3'>
				<div className='flex flex-col gap-0.5'>
					<p className='text-sm text-foreground'>{transfer.rationale}</p>
					<p className='text-sm text-muted-foreground'>
						{[transfer.by ? `Decided by ${transfer.by}` : "Decided", formatWhen(transfer.at, now)].join(" · ")}
					</p>
				</div>
				{transfer.checkpoints.length ? (
					<div className='flex flex-col gap-2'>
						<h4 className='text-sm font-semibold text-foreground'>
							Checkpoints · {passed} of {transfer.checkpoints.length} passed
						</h4>
						<ul className='flex flex-col'>
							{transfer.checkpoints.map((checkpoint) => {
								const chip = checkpoint.result
									? checkpoint.result.status === "passed"
										? { label: "Passed", variant: "green" as const }
										: { label: "Missed", variant: "red" as const }
									: now === null
										? undefined
										: dueChip(checkpoint.due, now);
								return (
									<li key={checkpoint.id} className='flex items-start justify-between gap-3 border-b border-border py-2.5 first:border-t'>
										<div className='flex min-w-0 flex-col'>
											<span className='text-sm font-medium text-foreground'>
												{checkpoint.label} · {formatWhen(checkpoint.due, now)}
											</span>
											<span className='text-sm text-muted-foreground'>{checkpoint.criteria}</span>
											{checkpoint.result?.detail ? <span className='text-sm text-foreground'>{checkpoint.result.detail}</span> : null}
										</div>
										{chip ? (
											<Badge variant={chip.variant} size='xs' className='shrink-0'>
												{chip.label}
											</Badge>
										) : null}
									</li>
								);
							})}
						</ul>
					</div>
				) : null}
				{transfer.outcome?.items.length ? (
					<dl className='grid gap-x-6 gap-y-2 @min-[32rem]:grid-cols-3'>
						{transfer.outcome.items.map((item) => (
							<Detail key={item.label} label={item.label}>
								{item.value}
							</Detail>
						))}
					</dl>
				) : null}
			</div>
		</OverviewCard>
	);
}

/** Words a problem matches in the search: the problem, its goals, interventions, investigations and pathways. */
function problemText(item: PatientPlanOfCareItem, blocks: PathwayBlockData[]) {
	return [
		item.problem,
		...goalsOf(item).map((goal) => goal.goal),
		...interventionsOf(item).map((intervention) => intervention.name),
		...(item.investigations ?? []).map((investigation) => investigation.name),
		...blocks.map((block) => block.title),
	]
		.join(" ")
		.toLowerCase();
}

const countLabel = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/* -------------------------------------------------------------------------- */
/* Update progress and Add update                                             */
/* -------------------------------------------------------------------------- */

const goalStatusOrder: PatientPlanOfCareGoalStatus[] = ["not-assessed", "not-progressing", "progressing", "met"];
const problemStatusOrder: PatientPlanOfCareStatus[] = ["not-progressing", "progressing", "met"];

/**
 * Update progress's form (PRD Care plan CPL-014): each goal's progress, with its reading or note beside it as the
 * evidence; the problem's overall progress, set by clinical judgment; a note, required when a progress changes (the
 * history's reason for change); and, closed by default, a goal or intervention to propose. Mounted each time the modal
 * opens, so it starts from the problem as it stands. `reviseGoalId`: the goal whose suggestion was revised, set to the
 * suggested progress.
 */
function UpdateProgressForm({
	formId,
	status,
	goals,
	reviseGoalId,
	onSave,
}: {
	formId: string;
	status: PatientPlanOfCareStatus;
	goals: PatientPlanOfCareGoal[];
	reviseGoalId?: string;
	onSave: (update: Omit<ProgressUpdate, "at">) => void;
}) {
	const fieldId = React.useId();
	const initialGoals = Object.fromEntries(
		goals.map((goal) => [goal.id, goal.id === reviseGoalId && goal.suggestion ? goal.suggestion.status : goal.status]),
	) as Record<string, PatientPlanOfCareGoalStatus>;
	const [overall, setOverall] = React.useState(status);
	const [goalStatuses, setGoalStatuses] = React.useState(initialGoals);
	const [note, setNote] = React.useState("");
	const [proposing, setProposing] = React.useState(false);
	const [proposedGoal, setProposedGoal] = React.useState("");
	const [proposedIntervention, setProposedIntervention] = React.useState("");
	const [missingNote, setMissingNote] = React.useState(false);
	const noteRef = React.useRef<HTMLTextAreaElement>(null);
	const changed = overall !== status || goals.some((goal) => goalStatuses[goal.id] !== goal.status);
	const noteHelpId = `${fieldId}-note-help`;

	return (
		<form
			id={formId}
			aria-label='Update progress'
			noValidate
			className='flex min-h-0 flex-col gap-6 overflow-y-auto border-t border-border px-6 py-6 scrollbar-soft'
			onSubmit={(event) => {
				event.preventDefault();
				if (changed && !note.trim()) {
					setMissingNote(true);
					noteRef.current?.focus();
					return;
				}
				const goal = proposing ? proposedGoal.trim() : "";
				const intervention = proposing ? proposedIntervention.trim() : "";
				onSave({
					status: overall,
					goals: goalStatuses,
					note: note.trim() || undefined,
					proposal: goal || intervention ? { goal: goal || undefined, intervention: intervention || undefined } : undefined,
				});
			}}
		>
			<fieldset className='flex flex-col gap-4'>
				<legend className='mb-3 text-sm font-semibold text-foreground'>Goals</legend>
				{goals.map((goal) => (
					<div key={goal.id} className='flex items-start justify-between gap-4'>
						<div className='flex min-w-0 flex-col gap-0.5'>
							<Label htmlFor={`${fieldId}-${goal.id}`}>{goal.goal}</Label>
							{goal.latest || goal.note ? (
								<span className='text-sm text-muted-foreground'>{goal.latest ? <GoalReading latest={goal.latest} /> : goal.note}</span>
							) : null}
							{goal.suggestion ? (
								<span className='text-sm text-muted-foreground'>Intercept suggests {carePlanGoalStatuses[goal.suggestion.status].label}</span>
							) : null}
						</div>
						<Select
							value={goalStatuses[goal.id]}
							onValueChange={(value) => setGoalStatuses((current) => ({ ...current, [goal.id]: value as PatientPlanOfCareGoalStatus }))}
						>
							<SelectTrigger id={`${fieldId}-${goal.id}`} size='sm' className='w-40 shrink-0'>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{goalStatusOrder.map((value) => (
									<SelectItem key={value} value={value}>
										{carePlanGoalStatuses[value].label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				))}
			</fieldset>
			<fieldset className='flex flex-col gap-3'>
				<legend className='mb-1 text-sm font-semibold text-foreground'>Overall progress</legend>
				<p className='text-sm text-muted-foreground'>Your clinical judgment of the problem, not a count of its goals.</p>
				<RadioGroup value={overall} onValueChange={(value) => setOverall(value as PatientPlanOfCareStatus)} className='grid gap-3'>
					{problemStatusOrder.map((value) => (
						<div key={value} className='flex items-center gap-2'>
							<RadioGroupItem id={`${fieldId}-overall-${value}`} value={value} />
							<Label htmlFor={`${fieldId}-overall-${value}`}>{carePlanProblemStatuses[value].label}</Label>
						</div>
					))}
				</RadioGroup>
			</fieldset>
			<div className='flex flex-col gap-2'>
				<Label htmlFor={`${fieldId}-note`}>{changed ? "Note" : "Note (optional)"}</Label>
				<Textarea
					ref={noteRef}
					id={`${fieldId}-note`}
					value={note}
					onChange={(event) => {
						setNote(event.target.value);
						if (event.target.value.trim()) setMissingNote(false);
					}}
					aria-invalid={missingNote || undefined}
					aria-describedby={noteHelpId}
					placeholder='E.g. Heart rate under 110 for 2 h on diltiazem 10 mg/h'
				/>
				<p id={noteHelpId} className={cn("text-sm", missingNote ? "text-destructive" : "text-muted-foreground")}>
					{missingNote
						? "Add a note: why the progress changed."
						: "Required when a progress changes. It shows in the problem's history as the reason."}
				</p>
			</div>
			<div className='flex flex-col items-start gap-3'>
				<Button type='button' variant='ghost' size='sm' aria-expanded={proposing} onClick={() => setProposing(!proposing)} className='-ml-2'>
					<ChevronDownIcon aria-hidden='true' className={cn("transition-transform duration-160 motion-reduce:transition-none", proposing && "rotate-180")} />
					Propose a change to the plan
				</Button>
				<AnimatePresence initial={false}>
					{proposing ? (
						<Expand key='proposal' className='w-full'>
							<div className='flex flex-col gap-4'>
								<p className='text-sm text-muted-foreground'>
									It shows as proposed on the card until the hospital's attending accepts or declines it.
								</p>
								<div className='flex flex-col gap-2'>
									<Label htmlFor={`${fieldId}-proposed-goal`}>New goal</Label>
									<Textarea
										id={`${fieldId}-proposed-goal`}
										value={proposedGoal}
										onChange={(event) => setProposedGoal(event.target.value)}
										placeholder='E.g. Sinus rhythm restored'
									/>
								</div>
								<div className='flex flex-col gap-2'>
									<Label htmlFor={`${fieldId}-proposed-intervention`}>New intervention</Label>
									<Textarea
										id={`${fieldId}-proposed-intervention`}
										value={proposedIntervention}
										onChange={(event) => setProposedIntervention(event.target.value)}
										placeholder='E.g. Cardiology consult for cardioversion'
									/>
								</div>
							</div>
						</Expand>
					) : null}
				</AnimatePresence>
			</div>
		</form>
	);
}

/**
 * Add update's form (PRD Care plan CPL-061): an observation, concern or discussion the team should know, changing
 * nothing in the plan. It shows in the problem's history; it isn't a note (not signed, not written to the record).
 */
function AddUpdateForm({
	formId,
	textRef,
	onSave,
}: {
	formId: string;
	/** The text box, so the modal can start there. */
	textRef: React.Ref<HTMLTextAreaElement>;
	onSave: (text: string) => void;
}) {
	const fieldId = React.useId();
	const [text, setText] = React.useState("");
	return (
		<form
			id={formId}
			aria-label='Add update'
			className='flex min-h-0 flex-col gap-2 overflow-y-auto border-t border-border px-6 py-6 scrollbar-soft'
			onSubmit={(event) => {
				event.preventDefault();
				if (text.trim()) onSave(text.trim());
			}}
		>
			<Label htmlFor={`${fieldId}-text`}>Update</Label>
			<Textarea
				ref={textRef}
				id={`${fieldId}-text`}
				value={text}
				onChange={(event) => setText(event.target.value)}
				aria-describedby={`${fieldId}-help`}
				placeholder='E.g. Family asked to be called before any cardioversion'
				className='min-h-32'
			/>
			<p id={`${fieldId}-help`} className='text-sm text-muted-foreground'>
				The team sees it in this problem's history. It isn't a note: it isn't signed or written to the record.
			</p>
		</form>
	);
}

/** Which form the modal holds, for which problem; Update progress from Revise assessment names the goal it revises. */
type ProblemForm = { kind: "progress" | "update"; itemId: string; reviseGoalId?: string };

/**
 * The modal a problem's Update progress and Add update open (PRD Care plan CPL-005), as its View history does: the form,
 * which scrolls inside when it's taller than the screen, then Cancel and Save.
 */
function ProblemDialog({
	open,
	onOpenChange,
	form,
	item,
	goals,
	onSaveProgress,
	onSaveUpdate,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	form: ProblemForm | null;
	item?: PatientPlanOfCareItem;
	goals: PatientPlanOfCareGoal[];
	onSaveProgress: (update: Omit<ProgressUpdate, "at">, reviseGoalId?: string) => void;
	onSaveUpdate: (text: string) => void;
}) {
	const formId = React.useId();
	const progress = form?.kind === "progress";
	const updateRef = React.useRef<HTMLTextAreaElement>(null);
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				onOpenAutoFocus={(event) => {
					if (progress) return;
					// Add update starts in its text box. Not `autoFocus`: that takes focus before the dialog notes what opened it,
					// so focus couldn't return to the link on close.
					event.preventDefault();
					updateRef.current?.focus();
				}}
			>
				<DialogHeader>
					<DialogTitle>{progress ? "Update progress" : "Add update"}</DialogTitle>
					<DialogDescription>{item?.problem}</DialogDescription>
				</DialogHeader>
				{item && form ? (
					progress ? (
						<UpdateProgressForm
							formId={formId}
							status={item.status}
							goals={goals}
							reviseGoalId={form.reviseGoalId}
							onSave={(update) => onSaveProgress(update, form.reviseGoalId)}
						/>
					) : (
						<AddUpdateForm formId={formId} textRef={updateRef} onSave={onSaveUpdate} />
					)
				) : null}
				<DialogFooter className='border-t border-border'>
					<DialogClose asChild>
						<Button variant='outline' size='md'>
							Cancel
						</Button>
					</DialogClose>
					<Button type='submit' form={formId} variant='neutral' size='md'>
						Save
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

/* -------------------------------------------------------------------------- */
/* Summary                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * The Summary (PRD Care plan CPL-010; Intercept-Live Filter Bar `432:10590`): treatment progress, outstanding work and
 * decisions waiting, as the filter bar's chips after the search, each with its count, 0 included. One at a time: a
 * chip shows only its problems, pressing it again (or All problems) shows the whole plan.
 */
function CarePlanSummaryChips({
	counts,
	filter,
	onFilterChange,
}: {
	counts: Record<CarePlanFilterId | "active", number>;
	filter: CarePlanFilterId | null;
	onFilterChange: (filter: CarePlanFilterId | null) => void;
}) {
	return summaryIndicators.map(({ id, label, icon: Icon }) => (
		<FilterBarChip
			key={id ?? "all"}
			count={counts[id ?? "active"]}
			pressed={filter === id}
			onPressedChange={(pressed) => onFilterChange(pressed ? id : null)}
		>
			{Icon ? <Icon aria-hidden='true' /> : null}
			{label}
		</FilterBarChip>
	));
}

/* -------------------------------------------------------------------------- */
/* CarePlanSection                                                            */
/* -------------------------------------------------------------------------- */

/**
 * The Care Plan tab (Intercept-Live Care Plan `440:22439`, Dec 9, 2026; problem-centered since Nov 20, 2026): the filter
 * bar (search, the Summary's chips, which are the filters, and Add problem), then two columns: the clinical problems, a card
 * each, a problem waiting for review first, then not progressing, progressing and met, each with its goals,
 * interventions, investigations, the pathways that treat it and its actions; and beside them the pathways that treat no
 * problem on the plan, then keep or transfer. Where the plan comes from under the problems. A problem's Update progress
 * and Add update open a modal; what they record lasts the session.
 */
function CarePlanSection({ record, pathways = [] }: { record?: PatientRecord; pathways?: OverviewPathway[] }) {
	const now = useCurrentMinute();
	const planOfCare = record?.planOfCare;
	const transfer = record?.carePlan?.transfer;
	const blocks = pathwayBlocks(record?.carePlan, planOfCare, pathways, now);
	const problemIds = new Set((planOfCare?.items ?? []).map((item) => item.id));
	const blocksFor = (id: string) => blocks.filter((block) => block.problemId === id);
	const unlinked = blocks.filter((block) => !block.problemId || !problemIds.has(block.problemId));
	// What the clinician did with Intercept's suggestions this session, and what they recorded with Update progress and
	// Add update, per patient and problem.
	const [decisions, setDecisions] = React.useState<Record<string, GoalDecision>>({});
	const [sessions, setSessions] = React.useState<Record<string, ProblemSession>>({});
	const problemKey = (item: PatientPlanOfCareItem) => `${record?.id ?? ""}:${item.id}`;
	const sessionOf = (item: PatientPlanOfCareItem) => sessions[problemKey(item)];
	// Each problem as it stands: its progress from this session's latest update.
	const items = (planOfCare?.items ?? []).map((item) => {
		const update = sessions[`${record?.id ?? ""}:${item.id}`]?.updates.at(-1);
		return update ? { ...item, status: update.status } : item;
	});
	// Its goals as they stand: a decided suggestion, then the latest update's progress unless a decision came after it.
	const goalsFor = (item: PatientPlanOfCareItem) => {
		const update = sessionOf(item)?.updates.at(-1);
		return goalsNow(record?.id, item, decisions).map((goal) => {
			const decided = decisions[goalKey(record?.id, item, goal)];
			const status = update?.goals[goal.id];
			return status && (!decided || Date.parse(update.at) >= Date.parse(decided.at)) ? { ...goal, status } : goal;
		});
	};
	const actionsFor = (item: PatientPlanOfCareItem) => problemActions(item, pathways);
	const goalReviews = (item: PatientPlanOfCareItem) => goalsFor(item).filter((goal) => goal.suggestion).length;
	const needsReview = (item: PatientPlanOfCareItem) => goalReviews(item) > 0 || blocksFor(item.id).some((block) => block.suggested);
	const decideGoal = (item: PatientPlanOfCareItem, goal: PatientPlanOfCareGoal, decision: GoalDecision["decision"], at = new Date().toISOString()) =>
		setDecisions((current) => ({ ...current, [goalKey(record?.id, item, goal)]: { decision, at } }));
	// The session's decisions as lines of the problem's history, with the evaluations and the pathways' steps.
	const decisionEvents = (item: PatientPlanOfCareItem): ProblemEvent[] =>
		goalsOf(item).flatMap((goal) => {
			const decided = decisions[goalKey(record?.id, item, goal)];
			if (!decided || !goal.suggestion) return [];
			const key = `${item.id}-${goal.id}-${decided.decision}`;
			return [
				decided.decision === "confirmed"
					? { key, at: decided.at, title: `${goal.goal}: confirmed`, detail: "Suggested by Intercept", by: "You", status: goal.suggestion.status }
					: {
							key,
							at: decided.at,
							title: decided.decision === "revised" ? "Intercept's suggestion revised" : "Intercept's suggestion dismissed",
							detail: goal.goal,
							by: "You",
						},
			];
		});

	// Update progress and Add update: one modal, its content kept while it fades out.
	const [form, setForm] = React.useState<ProblemForm | null>(null);
	const [formOpen, setFormOpen] = React.useState(false);
	const openForm = (next: ProblemForm) => {
		setForm(next);
		setFormOpen(true);
	};
	const formItem = form ? items.find((item) => item.id === form.itemId) : undefined;
	const addToSession = (item: PatientPlanOfCareItem, change: (session: ProblemSession) => ProblemSession) =>
		setSessions((current) => {
			const key = problemKey(item);
			return { ...current, [key]: change(current[key] ?? { updates: [], notes: [] }) };
		});

	const problems = items
		.map((item, index) => ({ item, index }))
		.sort(
			(a, b) =>
				Number(needsReview(b.item)) - Number(needsReview(a.item)) ||
				problemOrder[a.item.status] - problemOrder[b.item.status] ||
				a.index - b.index,
		)
		.map(({ item }) => item);

	// The Summary's indicators are the filters (CPL-010). Requires attention: a recommendation waiting for review (the one
	// case the PRD defines) or an overdue action (an assumption, until clinical prioritization sets the criteria).
	const [filter, setFilter] = React.useState<CarePlanFilterId | null>(null);
	const [query, setQuery] = React.useState("");
	const search = query.trim().toLowerCase();
	const requiresAttention = (item: PatientPlanOfCareItem) => needsReview(item) || actionsFor(item).some((action) => isOverdue(action, now));
	const matches = (id: CarePlanFilterId, item: PatientPlanOfCareItem) =>
		id === "attention"
			? requiresAttention(item)
			: id === "not-progressing"
				? item.status === "not-progressing"
				: id === "actions-due"
					? actionsFor(item).some((action) => isDue(action, now))
					: id === "met"
						? item.status === "met"
						: needsReview(item);
	// An action counts once, whichever problems it serves.
	const dueActions = new Map(items.flatMap((item) => actionsFor(item).filter((action) => isDue(action, now)).map((action) => [action.key, action])));
	const goalRecommendations = items.reduce((sum, item) => sum + goalReviews(item), 0);
	const pathwayRecommendations = blocks.filter((block) => block.suggested).length;
	const unlinkedWaiting = unlinked.filter((block) => block.suggested).length;
	const counts: Record<CarePlanFilterId | "active", number> = {
		active: items.length,
		attention: items.filter(requiresAttention).length + unlinkedWaiting,
		"not-progressing": items.filter((item) => item.status === "not-progressing").length,
		"actions-due": dueActions.size,
		recommendations: goalRecommendations + pathwayRecommendations,
		met: items.filter((item) => item.status === "met").length,
	};
	const shown = problems.filter(
		(item) => (!filter || matches(filter, item)) && (!search || problemText(item, blocksFor(item.id)).includes(search)),
	);
	// Under Requires attention or Pending recommendations, the additional pathways waiting for review; under a search,
	// those it matches.
	const shownUnlinked = unlinked.filter(
		(block) =>
			(filter === null || ((filter === "attention" || filter === "recommendations") && block.suggested)) &&
			(!search || block.title.toLowerCase().includes(search)),
	);
	const narrowed = filter !== null || search !== "";
	const problemCard = (item: PatientPlanOfCareItem) => {
		const session = sessionOf(item);
		const updates = session?.updates ?? [];
		return (
			<ProblemCard
				key={item.id}
				item={item}
				goals={goalsFor(item)}
				blocks={blocksFor(item.id)}
				actions={actionsFor(item)}
				evaluations={[...decisionEvents(item), ...sessionEvents(item, session)]}
				proposals={{
					goals: updates.flatMap((update) => (update.proposal?.goal ? [update.proposal.goal] : [])),
					interventions: updates.flatMap((update) => (update.proposal?.intervention ? [update.proposal.intervention] : [])),
				}}
				lastAssessed={lastAssessment(item, session, planOfCare?.reviewedAt)}
				now={now}
				onDecideGoal={(goal, decision) => decideGoal(item, goal, decision)}
				onReviseGoal={(goal) => openForm({ kind: "progress", itemId: item.id, reviseGoalId: goal.id })}
				onUpdateProgress={() => openForm({ kind: "progress", itemId: item.id })}
				onAddUpdate={() => openForm({ kind: "update", itemId: item.id })}
			/>
		);
	};
	const updated = latest([record?.carePlan?.pathway?.at, record?.carePlan?.pathway?.cosignedAt, transfer?.at]);
	const empty = search
		? `No problem matches “${query.trim()}”.`
		: (summaryIndicators.find((item) => item.id === filter)?.empty ?? "Care plan not received from the record system yet.");
	const aside = shownUnlinked.length > 0 || (transfer && !narrowed);

	return (
		// The filter bar (the search, then the Summary's chips), then the plan, 24px apart; the columns 24px apart (2 : 1, Figma's).
		<div className='@container flex flex-col gap-6'>
			<FilterBar aria-label='Care plan filters'>
				<FilterBarFilters>
					<SearchInput value={query} onValueChange={setQuery} label='Search the care plan' />
					{planOfCare ? <CarePlanSummaryChips counts={counts} filter={filter} onFilterChange={setFilter} /> : null}
				</FilterBarFilters>
				<FilterBarControls>
					{/* Inert in the prototype: the form to add a problem isn't designed yet (PRD Care plan). */}
					<Button variant='neutral' size='md'>
						<PlusIcon aria-hidden='true' />
						Add problem
					</Button>
				</FilterBarControls>
			</FilterBar>
			<div className={cn("grid items-start gap-6", aside && "@min-[64rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]")}>
				<section aria-labelledby='care-plan-problems' className='flex min-w-0 flex-col gap-2'>
					{/* Announced when a filter or the search changes the list (CPL-010). */}
					<h2 id='care-plan-problems' aria-live='polite' className='text-base font-medium text-foreground'>
						{countLabel(shown.length, "clinical problem", "clinical problems")}
					</h2>
					<div className='flex flex-col gap-4'>
						{planOfCare && shown.length === 0 ? <NoData>{empty}</NoData> : null}
						{planOfCare ? null : <NoData>Care plan not received from the record system yet.</NoData>}
						{shown.map((item) => problemCard(item))}
					</div>
					{/* Where the plan comes from, under the problems, as the cards' source lines. */}
					{planOfCare || updated ? (
						<div className='flex flex-col gap-1'>
							{planOfCare ? (
								<OverviewCardSource>
									{now === null ? planOfCare.source : `${planOfCare.source} · reviewed ${ago(planOfCare.reviewedAt, now)}`}
								</OverviewCardSource>
							) : null}
							{updated ? <OverviewCardSource>{freshness("Intercept", updated, now)}</OverviewCardSource> : null}
						</div>
					) : null}
				</section>
				{aside ? (
					<div className='flex min-w-0 flex-col gap-6'>
						{shownUnlinked.length ? (
							<section aria-labelledby='care-plan-pathways' className='flex flex-col gap-2'>
								<h2 id='care-plan-pathways' className='text-base font-medium text-foreground'>
									{countLabel(shownUnlinked.length, "additional pathway", "additional pathways")}
								</h2>
								<CarePlanPathwayHeadings level='h3'>
									<div className='flex flex-col gap-4 rounded-avatar-square border border-border-muted bg-background-soft p-4'>
										{shownUnlinked.map((block) => (
											<PathwayBlock key={block.key} block={block} />
										))}
									</div>
								</CarePlanPathwayHeadings>
							</section>
						) : null}
						{transfer && !narrowed ? <DispositionCard transfer={transfer} now={now} /> : null}
					</div>
				) : null}
			</div>
			<ProblemDialog
				open={formOpen}
				onOpenChange={setFormOpen}
				form={form}
				item={formItem}
				goals={formItem ? goalsFor(formItem) : []}
				onSaveProgress={(update, reviseGoalId) => {
					if (!formItem) return;
					const at = new Date().toISOString();
					const revised = reviseGoalId ? goalsFor(formItem).find((goal) => goal.id === reviseGoalId) : undefined;
					if (revised?.suggestion) decideGoal(formItem, revised, "revised", at);
					addToSession(formItem, (session) => ({ ...session, updates: [...session.updates, { ...update, at }] }));
					setFormOpen(false);
				}}
				onSaveUpdate={(text) => {
					if (!formItem) return;
					addToSession(formItem, (session) => ({ ...session, notes: [...session.notes, { at: new Date().toISOString(), text }] }));
					setFormOpen(false);
				}}
			/>
		</div>
	);
}

export { CarePlanCard, CarePlanSection, pathwaySummary, pathwayUpNext, type OverviewPathway, type UpNextItem };
