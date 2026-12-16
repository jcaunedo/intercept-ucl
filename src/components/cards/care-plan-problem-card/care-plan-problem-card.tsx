import * as React from "react";
import {
	CheckIcon,
	ChevronsDownUpIcon,
	ChevronsUpDownIcon,
	CircleCheckIcon,
	GitForkIcon,
	HistoryIcon,
	PencilIcon,
	TriangleAlertIcon,
	XIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { Counter } from "@/components/data-display/counter";
import { LogoSymbol } from "@/components/data-display/logo";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/overlays/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { expandVariants, fadeVariants, useExpandClip, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** A problem's overall progress, in the words of the nursing care plan's evaluation. */
type CarePlanProblemStatus = "not-progressing" | "progressing" | "met";

/** A badge's words and tone. */
type CarePlanStatusInfo = { label: string; variant: BadgeProps["variant"] };

/** Each progress's words and Badge tone: Not progressing red, Progressing teal, Met green. */
const carePlanProblemStatuses: Record<CarePlanProblemStatus, CarePlanStatusInfo> = {
	"not-progressing": { label: "Not progressing", variant: "red" },
	progressing: { label: "Progressing", variant: "teal" },
	met: { label: "Met", variant: "green" },
};

/** A goal's progress: a problem's three, plus Not assessed (no assessment yet, never read as Not progressing). */
type CarePlanGoalStatus = "not-assessed" | CarePlanProblemStatus;

const carePlanGoalStatuses: Record<CarePlanGoalStatus, CarePlanStatusInfo> = {
	"not-assessed": { label: "Not assessed", variant: "secondary" },
	...carePlanProblemStatuses,
};

/** An intervention's status, shown only when verified clinical information supports it (an order, an administration). */
type CarePlanInterventionStatus = "planned" | "active" | "on-hold" | "completed" | "discontinued";

/** Active is green, as an active order and an active pathway are. */
const carePlanInterventionStatuses: Record<CarePlanInterventionStatus, CarePlanStatusInfo> = {
	planned: { label: "Planned", variant: "secondary" },
	active: { label: "Active", variant: "green" },
	"on-hold": { label: "On hold", variant: "amber" },
	completed: { label: "Completed", variant: "secondary" },
	discontinued: { label: "Discontinued", variant: "secondary" },
};

/** An action's status (CPL-025). Overdue isn't a status: show it beside one. */
type CarePlanActionStatus = "pending" | "in-progress" | "completed" | "cancelled";

/** In progress is green, as a pathway in progress and an active intervention are. */
const carePlanActionStatuses: Record<CarePlanActionStatus, CarePlanStatusInfo> = {
	pending: { label: "Pending", variant: "secondary" },
	"in-progress": { label: "In progress", variant: "green" },
	completed: { label: "Completed", variant: "secondary" },
	cancelled: { label: "Cancelled", variant: "secondary" },
};

type HeadingLevel = "h2" | "h3" | "h4";

const nextHeading: Record<HeadingLevel, "h3" | "h4" | "h5"> = { h2: "h3", h3: "h4", h4: "h5" };

/** The heading level for what sits inside a problem's card: its sections' titles and its pathways' titles. */
const InnerHeadingContext = React.createContext<"h3" | "h4" | "h5">("h4");

/** A controlled or uncontrolled open state, for the card, its sections and its details. */
function useOpenState(open: boolean | undefined, defaultOpen: boolean, onOpenChange?: (open: boolean) => void) {
	const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
	const value = open ?? uncontrolled;
	const setValue = (next: boolean) => {
		if (open === undefined) setUncontrolled(next);
		onOpenChange?.(next);
	};
	return [value, setValue] as const;
}

/** What opens and closes in place: Expand, a fade under reduced motion. */
function Collapsible({ open, children }: { open: boolean; children: React.ReactNode }) {
	const { prefersReducedMotion } = useMotionPreference();
	const clip = useExpandClip();
	return (
		<AnimatePresence initial={false}>
			{open ? (
				<motion.div
					key='content'
					{...clip}
					variants={prefersReducedMotion ? fadeVariants : expandVariants}
					initial='initial'
					animate='animate'
					exit='exit'
				>
					{children}
				</motion.div>
			) : null}
		</AnimatePresence>
	);
}

/* -------------------------------------------------------------------------- */
/* CarePlanProblemCard                                                        */
/* -------------------------------------------------------------------------- */

type CarePlanProblemCardProps = Omit<React.ComponentProps<"section">, "children"> & {
	/** The problem, e.g. "New atrial fibrillation with rapid ventricular response". The card's heading. */
	problem: React.ReactNode;
	/** Its overall progress: the badge on the right. None: no badge. */
	status?: CarePlanProblemStatus;
	/** Its goals in short, under the problem: "1 of 3 goals met" after a green check. */
	goals?: { met: number; total: number };
	/** What waits for the clinician's review (a suggested progress, a pathway): "1 to review" after a warning sign. 0: none. */
	toReview?: number;
	/**
	 * Its most relevant upcoming action, after "Up next:" under the goals, shown whether the card is open or not: the
	 * action and how soon it's due, or "No next action documented". None: no Up next line.
	 */
	upNext?: React.ReactNode;
	/**
	 * The words before it.
	 * @default "Up next"
	 */
	upNextLabel?: string;
	/** Its sections (`CarePlanProblemSection`: Goals, Interventions, Investigations, Pathways, Actions), each its own container, 4px apart. */
	children?: React.ReactNode;
	/** Whether the sections show, when the page holds that state (with `onOpenChange`). */
	open?: boolean;
	/**
	 * Whether the sections start shown, when the card holds the state. Ignored with `open`.
	 * @default true
	 */
	defaultOpen?: boolean;
	/** Called when the collapse button shows or hides the sections. */
	onOpenChange?: (open: boolean) => void;
	/**
	 * The collapse button's name while the sections show ("Collapse"), read with the problem.
	 * @default "Collapse"
	 */
	collapseLabel?: string;
	/**
	 * The collapse button's name while they're hidden ("Expand"), read with the problem.
	 * @default "Expand"
	 */
	expandLabel?: string;
	/**
	 * Under the sections, 8px below them, in a row that wraps: e.g. Add update and Update progress on the left and "Last
	 * assessed 8 h ago" on the right (`justify-between`). It opens and closes with the sections; without `children` it
	 * always shows.
	 */
	footer?: React.ReactNode;
	/**
	 * The problem's details (its history, its pathways' orders). With them, View history in the header opens them in a
	 * modal Dialog titled with the problem, which scrolls inside when they're long.
	 */
	details?: React.ReactNode;
	/** Whether the details' Dialog is open, when the page holds that state (with `onDetailsOpenChange`). Only with `details`. */
	detailsOpen?: boolean;
	/** Whether it starts open, when the card holds the state. Ignored with `detailsOpen`. Only with `details`. */
	defaultDetailsOpen?: boolean;
	/** Called when View history opens the Dialog, or it closes (×, Escape, a click outside). Only with `details`. */
	onDetailsOpenChange?: (open: boolean) => void;
	/**
	 * View history's name, in its tooltip. Only with `details`.
	 * @default "View history"
	 */
	historyLabel?: string;
	/**
	 * The problem's heading element; its sections' and pathways' headings sit one level below.
	 * @default "h3"
	 */
	headingLevel?: HeadingLevel;
};

/**
 * For reviewing one problem of a patient's care plan, e.g. the Care Plan tab's problems. The header holds the problem,
 * its goals in short and what waits for review, then on the right its overall progress and two icon buttons, each named
 * in a tooltip: View history and one that collapses the card to that header (a click anywhere else on the header does
 * too), and its Up next under the goals, shown open or collapsed. Under it, its sections (`CarePlanProblemSection`), each opening on its own. View history opens the problem's
 * details in a modal Dialog titled with the problem; the footer (its actions, last assessed) opens and closes with the
 * sections. Without `details` there's no View history, and `detailsOpen`,
 * `defaultDetailsOpen`, `onDetailsOpenChange` and `historyLabel` do nothing. Without `children`
 * there's no collapse button.
 *
 * Figma: [Intercept-Live › Care Plan › careplan-card](https://www.figma.com/design/EKg9ovtsHlQoK3DAS0F5IM/Intercept-Live?node-id=428-9890)
 */
function CarePlanProblemCard({
	problem,
	status,
	goals,
	toReview = 0,
	upNext,
	upNextLabel = "Up next",
	children,
	open: openProp,
	defaultOpen = true,
	onOpenChange,
	collapseLabel = "Collapse",
	expandLabel = "Expand",
	footer,
	details,
	detailsOpen,
	defaultDetailsOpen = false,
	onDetailsOpenChange,
	historyLabel = "View history",
	headingLevel = "h3",
	className,
	...props
}: CarePlanProblemCardProps) {
	const [open, setOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
	const [historyOpen, setHistoryOpen] = useOpenState(detailsOpen, defaultDetailsOpen, onDetailsOpenChange);
	const headingId = React.useId();
	const bodyId = React.useId();
	const Heading = headingLevel;
	const statusInfo = status ? carePlanProblemStatuses[status] : undefined;

	// A click anywhere on the header opens or closes the card (the collapse button is the control keyboards and screen
	// readers use), except on its own buttons and links, and except when the click ends selecting text (copying a name).
	const toggleFromHeader = (event: React.MouseEvent<HTMLDivElement>) => {
		if (!children) return;
		if ((event.target as Element).closest("button, a, input, [role='button']")) return;
		if (window.getSelection()?.toString()) return;
		setOpen(!open);
	};

	return (
		<section
			data-slot='care-plan-problem-card'
			data-status={status}
			data-state={open ? "open" : "closed"}
			aria-labelledby={headingId}
			className={cn("flex min-w-0 flex-col rounded-avatar-square border border-border-muted bg-background-soft px-4 pt-3 pb-4", className)}
			{...props}
		>
			{/* The click target reaches the card's edges and down to the sections: the negative margins take in the card's
			    padding and the 16px over the sections, the padding puts the content back where it was. */}
			<div
				data-slot='care-plan-problem-header'
				onClick={toggleFromHeader}
				className={cn(
					"relative z-[1] -mx-4 -mt-3 -mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-3 pb-4",
					children && "cursor-pointer",
				)}
			>
				<div className='flex min-w-0 flex-col gap-1'>
					<Heading id={headingId} className='text-xl font-semibold text-foreground'>
						{problem}
					</Heading>
					{goals || toReview > 0 ? (
						<p className='flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-medium text-foreground'>
							{goals ? (
								<span className='flex items-center gap-1.5'>
									<CircleCheckIcon aria-hidden='true' className='size-4 shrink-0 text-success' />
									{goals.met} of {goals.total} {goals.total === 1 ? "goal" : "goals"} met
								</span>
							) : null}
							{toReview > 0 ? (
								<span className='flex items-center gap-1.5'>
									<TriangleAlertIcon aria-hidden='true' className='size-4 shrink-0 text-warning' />
									{toReview} to review
								</span>
							) : null}
						</p>
					) : null}
					{upNext ? (
						<p data-slot='care-plan-problem-up-next' className='flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-foreground'>
							<span className='font-medium text-muted-foreground'>{upNextLabel}:</span>
							{upNext}
						</p>
					) : null}
				</div>
				{/* The progress, then 16px to the icon buttons, 8px apart: View history, then collapse. */}
				<div className='ml-auto flex shrink-0 items-center gap-4'>
					{statusInfo ? (
						<Badge variant={statusInfo.variant} size='sm'>
							{statusInfo.label}
						</Badge>
					) : null}
					{details || children ? (
						<div className='flex items-center gap-2'>
							{details ? (
								<IconTooltip label={historyLabel}>
									<Button
										variant='ghost'
										size='icon-md'
										data-slot='care-plan-problem-history'
										aria-haspopup='dialog'
										aria-label={historyLabel}
										aria-describedby={headingId}
										onClick={() => setHistoryOpen(true)}
										className='[&_svg:not([class*=size-])]:size-[18px]'
									>
										<HistoryIcon aria-hidden='true' />
									</Button>
								</IconTooltip>
							) : null}
							{children ? (
								<IconTooltip label={open ? collapseLabel : expandLabel}>
									<Button
										variant='ghost'
										size='icon-md'
										aria-expanded={open}
										aria-controls={bodyId}
										aria-label={open ? collapseLabel : expandLabel}
										aria-describedby={headingId}
										onClick={() => setOpen(!open)}
										// Hovering the header shows what a click there does: the collapse button takes its hover look, except
										// over View history, which does something else.
										className='[[data-slot=care-plan-problem-header]:hover:not(:has([data-slot=care-plan-problem-history]:hover))_&]:bg-accent [[data-slot=care-plan-problem-header]:hover:not(:has([data-slot=care-plan-problem-history]:hover))_&]:text-accent-foreground [&_svg:not([class*=size-])]:size-[18px]'
									>
										{open ? <ChevronsDownUpIcon aria-hidden='true' /> : <ChevronsUpDownIcon aria-hidden='true' />}
									</Button>
								</IconTooltip>
							) : null}
						</div>
					) : null}
				</div>
			</div>
			{children ? (
				// Always there for `aria-controls`; the 16px gap opens with the sections.
				<div id={bodyId}>
					<Collapsible open={open}>
						<InnerHeadingContext.Provider value={nextHeading[headingLevel]}>
							<div className='pt-4'>
								<div className='flex flex-col gap-1'>{children}</div>
							</div>
							{footer ? <CardFooter>{footer}</CardFooter> : null}
						</InnerHeadingContext.Provider>
					</Collapsible>
				</div>
			) : null}
			{details ? (
				// Outside the header, so a click inside the Dialog (a portal, whose events still bubble through React) never
				// reaches the header's toggle. Dialog returns focus to View history when it closes (useReturnFocus: there's no
				// DialogTrigger here, so Radix alone would leave it on the page's body).
				<Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
					<DialogContent className='w-[640px]' aria-describedby={undefined}>
						<DialogHeader>
							<DialogTitle>{problem}</DialogTitle>
						</DialogHeader>
						<div className='min-h-0 overflow-y-auto px-6 pb-6'>{details}</div>
					</DialogContent>
				</Dialog>
			) : null}
			{footer && !children ? <CardFooter>{footer}</CardFooter> : null}
		</section>
	);
}

/** The card's last row: what it holds spread across it, wrapping on a narrow card. */
function CardFooter({ children }: { children: React.ReactNode }) {
	return (
		<div data-slot='care-plan-problem-footer' className='flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-2 text-sm text-muted-foreground'>
			{children}
		</div>
	);
}

/** An icon button's name as a tooltip above it, as every icon-only button in the app has (CareTeamMember's). */
function IconTooltip({ label, children }: { label: string; children: React.ReactElement }) {
	return (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger asChild>{children}</TooltipTrigger>
				<TooltipContent side='top'>{label}</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
}

/* -------------------------------------------------------------------------- */
/* CarePlanProblemSection                                                     */
/* -------------------------------------------------------------------------- */

type CarePlanProblemSectionProps = Omit<React.ComponentProps<"div">, "title"> & {
	/** "Goals", "Interventions", "Investigations", "Pathways". */
	title: React.ReactNode;
	/** How many it holds: a Counter after the title. */
	count?: number;
	/** Whether it's open, when the page holds that state (with `onOpenChange`). */
	open?: boolean;
	/**
	 * Whether it starts open, when the section holds the state. Ignored with `open`.
	 * @default false
	 */
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
	/** Under its items, e.g. an Add goal button. */
	action?: React.ReactNode;
	/**
	 * Its items are `CarePlanItem`s, in a list. `false` for other content.
	 * @default true
	 */
	list?: boolean;
};

/** A section row's chevrons: `icon-subtle`, `icon` while the row is hovered or focused, as every bare icon in the app. */
const sectionChevron =
	"size-4 shrink-0 text-icon-subtle transition-colors duration-160 group-hover/section-row:text-icon group-focus-visible/section-row:text-icon motion-reduce:transition-none";

/**
 * One section of a problem's card, a container of its own (a bordered white box): its title and count on a row that
 * opens and closes it (the chevrons on the right), then its items and its action. Put it in a `CarePlanProblemCard`;
 * sections stack 4px apart.
 */
function CarePlanProblemSection({
	title,
	count,
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	action,
	list = true,
	children,
	className,
	...props
}: CarePlanProblemSectionProps) {
	const [open, setOpen] = useOpenState(openProp, defaultOpen, onOpenChange);
	const Heading = React.useContext(InnerHeadingContext);
	const contentId = React.useId();
	const Items = list ? "ul" : "div";
	return (
		<div
			data-slot='care-plan-problem-section'
			data-state={open ? "open" : "closed"}
			className={cn("overflow-hidden rounded-lg border border-border bg-background", className)}
			{...props}
		>
			<Heading>
				<button
					type='button'
					aria-expanded={open}
					aria-controls={contentId}
					onClick={() => setOpen(!open)}
					// Open, the row has more room (12px above and below, 16px on the left); the padding moves in step with the
					// content opening (Expand's 300ms), so the title glides there instead of jumping.
					className={cn(
						"group/section-row flex w-full items-center justify-between gap-2 pr-4 text-left outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
						"[transition:padding_300ms_cubic-bezier(0.4,0,0.2,1),background-color_160ms_cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
						open ? "py-3 pl-4" : "py-2 pl-3",
					)}
				>
					<span className='flex min-w-0 items-center gap-2 text-base font-semibold text-foreground'>
						{title}
						{count === undefined ? null : (
							<Counter variant='secondary' aria-hidden='true'>
								{count}
							</Counter>
						)}
						{count === undefined ? null : <span className='sr-only'>, {count}</span>}
					</span>
					{open ? (
						<ChevronsDownUpIcon aria-hidden='true' className={sectionChevron} />
					) : (
						<ChevronsUpDownIcon aria-hidden='true' className={sectionChevron} />
					)}
				</button>
			</Heading>
			<div id={contentId}>
				<Collapsible open={open}>
					<div className='flex flex-col items-start gap-3 px-4 pt-1 pb-5'>
						{/* Items 12px apart; two one-line items in a row (no line under the title) 4px, as a plain list. */}
						{children ? (
							<Items className='flex w-full flex-col gap-3 px-1 [&>[data-single-line]+[data-single-line]]:-mt-2'>{children}</Items>
						) : null}
						{action}
					</div>
				</Collapsible>
			</div>
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* CarePlanItem                                                               */
/* -------------------------------------------------------------------------- */

type CarePlanItemProps = Omit<React.ComponentProps<"li">, "title"> & {
	/** The goal, intervention, investigation or pathway: "Resting heart rate under 110 bpm". */
	title: React.ReactNode;
	/** Badges beside the title, in order: its status, then indicators such as Needs review. */
	badges?: CarePlanStatusInfo[];
	/** The muted line under it: "Latest HR: 88 bpm", "Treatment · Supports the heart rate goal". */
	detail?: React.ReactNode;
	/** Under the lines, e.g. a `CarePlanSuggestion`, or what a pathway runs and its Open pathway button. */
	children?: React.ReactNode;
};

/**
 * One goal, intervention, investigation, pathway or action in a problem's section: a bullet, its name with its badges, a
 * muted line, and what goes with it (an Intercept suggestion, a pathway's button). Put it in a `CarePlanProblemSection`,
 * which lists them. A pathway outside a problem's card is a `CarePlanPathway`.
 */
function CarePlanItem({ title, badges, detail, children, className, ...props }: CarePlanItemProps) {
	return (
		<li
			data-slot='care-plan-item'
			data-single-line={detail || children ? undefined : ""}
			className={cn("flex items-start gap-3", className)}
			{...props}
		>
			<span aria-hidden='true' className='flex h-6 shrink-0 items-center'>
				<span className='size-1.5 rounded-full bg-icon' />
			</span>
			<div className='flex min-w-0 flex-1 flex-col gap-2'>
				<div className='flex flex-col'>
					<div className='flex flex-wrap items-center gap-1.5'>
						<span className='text-base font-medium text-foreground'>{title}</span>
						{badges?.map((badge) => (
							<Badge key={badge.label} variant={badge.variant} size='xs'>
								{badge.label}
							</Badge>
						))}
					</div>
					{detail ? <p className='text-sm text-muted-foreground'>{detail}</p> : null}
				</div>
				{children}
			</div>
		</li>
	);
}

/* -------------------------------------------------------------------------- */
/* CarePlanSuggestion                                                         */
/* -------------------------------------------------------------------------- */

type CarePlanSuggestionProps = React.ComponentProps<"div"> & {
	/**
	 * Its title, after Intercept's mark.
	 * @default "Intercept suggestion"
	 */
	label?: string;
	/** What Intercept suggests and why: "Resting heart rate has stayed under 110 bpm… consider marking this goal as met." */
	children: React.ReactNode;
	/** Dismiss: the suggestion goes, nothing else changes. Shown with its handler. */
	onDismiss?: () => void;
	/** Revise assessment: record another progress than the one suggested. Shown with its handler. */
	onRevise?: () => void;
	/** The suggested change, confirmed: "Confirm goal met". Shown with its handler. */
	onConfirm?: () => void;
	/** @default "Dismiss" */
	dismissLabel?: string;
	/** @default "Revise assessment" */
	reviseLabel?: string;
	/** @default "Confirm goal met" */
	confirmLabel?: string;
};

/**
 * A change Intercept suggests (a goal's progress), for a clinician to confirm: dashed, so it never looks like an
 * established assessment, with Intercept's mark, the suggestion and its reasons, then Dismiss, Revise assessment and
 * the confirmation as equal buttons.
 */
function CarePlanSuggestion({
	label = "Intercept suggestion",
	children,
	onDismiss,
	onRevise,
	onConfirm,
	dismissLabel = "Dismiss",
	reviseLabel = "Revise assessment",
	confirmLabel = "Confirm goal met",
	className,
	...props
}: CarePlanSuggestionProps) {
	const labelId = React.useId();
	return (
		<div
			role='group'
			aria-labelledby={labelId}
			data-slot='care-plan-suggestion'
			className={cn("flex w-full flex-col gap-1.5 rounded-avatar-square border border-dashed border-input-ring bg-background px-4 pt-2.5 pb-4", className)}
			{...props}
		>
			<p id={labelId} className='flex items-center gap-1.5 text-sm font-semibold text-foreground'>
				<LogoSymbol aria-hidden='true' className='h-3.5' />
				{label}
			</p>
			<div className='flex flex-col gap-2.5'>
				<p className='text-base text-foreground'>{children}</p>
				{onDismiss || onRevise || onConfirm ? (
					<div className='flex flex-wrap gap-2 [&>*]:min-w-36 [&>*]:flex-1'>
						{onDismiss ? (
							<Button variant='outline' size='sm' onClick={onDismiss}>
								<XIcon aria-hidden='true' />
								{dismissLabel}
							</Button>
						) : null}
						{onRevise ? (
							<Button variant='outline' size='sm' onClick={onRevise}>
								<PencilIcon aria-hidden='true' />
								{reviseLabel}
							</Button>
						) : null}
						{onConfirm ? (
							<Button variant='neutral' size='sm' onClick={onConfirm}>
								<CheckIcon aria-hidden='true' />
								{confirmLabel}
							</Button>
						) : null}
					</div>
				) : null}
			</div>
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* CarePlanPathway                                                            */
/* -------------------------------------------------------------------------- */

type CarePlanPathwayProps = Omit<React.ComponentProps<"div">, "title"> & {
	/** The pathway, e.g. "Sepsis bundle, hour 1". */
	title: React.ReactNode;
	/** Where it is: Recommended, Awaiting co-signature, In progress, Completed, Declined… The badge on the right of the title. */
	status?: CarePlanStatusInfo;
	/** A suggestion waiting for review: a dashed border, as in the alert. */
	suggested?: boolean;
	/** Under the title: the orders waiting for review, or where the pathway is, with when. */
	line?: React.ReactNode;
	/** Muted under the line: where a suggestion comes from, how many orders were sent. */
	extra?: React.ReactNode;
	/** The way to it, under the lines: Review pathway while suggested, Open pathway after. */
	action?: { label: string; onSelect: () => void };
	/** What it runs now (a bundle, a protocol, bedside tasks), under the lines. */
	children?: React.ReactNode;
};

/**
 * A pathway on its own, outside a problem's card (the Care Plan tab's additional pathways): its title with its status on
 * the right, where it is, what it runs now, and the way to it under them. A suggestion is dashed. In a problem's Pathways
 * section use `CarePlanItem`, as every section does.
 *
 * Figma: [Intercept-Live › Care Plan › PathwayBlock](https://www.figma.com/design/EKg9ovtsHlQoK3DAS0F5IM/Intercept-Live?node-id=416-7915)
 */
function CarePlanPathway({ title, status, suggested = false, line, extra, action, children, className, ...props }: CarePlanPathwayProps) {
	const Heading = React.useContext(InnerHeadingContext);
	return (
		<div
			data-slot='care-plan-pathway'
			data-suggested={suggested || undefined}
			className={cn(
				"flex w-full flex-col items-start gap-3 rounded-card border bg-background p-4",
				suggested ? "border-dashed border-input-ring" : "border-border",
				className,
			)}
			{...props}
		>
			<div className='flex w-full min-w-0 flex-col gap-1.5'>
				<div className='flex items-start gap-2'>
					<Heading className='min-w-0 flex-1 text-base font-semibold text-foreground'>{title}</Heading>
					{status ? (
						<Badge variant={status.variant} size='xs' className='shrink-0'>
							{status.label}
						</Badge>
					) : null}
				</div>
				{line || extra ? (
					<div className='flex flex-col'>
						{line ? <p className='text-base text-foreground'>{line}</p> : null}
						{extra ? <p className='text-sm text-muted-foreground'>{extra}</p> : null}
					</div>
				) : null}
				{children ? <div className='flex flex-col gap-1'>{children}</div> : null}
			</div>
			{action ? (
				<Button variant='outline' size='sm' onClick={action.onSelect}>
					<GitForkIcon aria-hidden='true' />
					{action.label}
				</Button>
			) : null}
		</div>
	);
}

/**
 * The heading level a pathway outside a problem's card takes (the Care Plan tab's additional pathways), so its title sits
 * under the column's heading.
 */
function CarePlanPathwayHeadings({ level, children }: { level: "h3" | "h4" | "h5"; children: React.ReactNode }) {
	return <InnerHeadingContext.Provider value={level}>{children}</InnerHeadingContext.Provider>;
}

export {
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
	type CarePlanActionStatus,
	type CarePlanGoalStatus,
	type CarePlanInterventionStatus,
	type CarePlanItemProps,
	type CarePlanPathwayProps,
	type CarePlanProblemCardProps,
	type CarePlanProblemSectionProps,
	type CarePlanProblemStatus,
	type CarePlanStatusInfo,
	type CarePlanSuggestionProps,
};
