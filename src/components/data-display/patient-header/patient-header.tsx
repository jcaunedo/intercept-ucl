import * as React from "react";
import { BellRingIcon, MapPinIcon, MinusIcon, TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { motion, type Variants } from "motion/react";

import { Button } from "@/components/buttons/button";
import {
	PatientCardTags,
	patientCardAcuityLevels,
	scoreChangeSummary,
	scoreTrendClassName,
	type PatientCensusCardProps,
} from "@/components/cards/patient-census-card";
import { Avatar, AvatarFallback, AvatarImage, type AvatarFallbackProps } from "@/components/data-display/avatar";
import { Typography } from "@/components/typography/typography";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { exitTransition, motionDuration, standardTransition, useMotionPreference } from "@/lib/motion";
import { formatRelativeDate } from "@/lib/relative-date";
import { cn } from "@/lib/utils";

type PatientHeaderProps = Omit<React.ComponentProps<"div">, "children"> &
	Pick<
		PatientCensusCardProps,
		| "lastName"
		| "firstName"
		| "mrn"
		| "sex"
		| "age"
		| "hospital"
		| "unit"
		| "room"
		| "bed"
		| "tags"
	> & {
		/** The hospital account (encounter) number, after the MRN: "MRN 01033876 · ACCT 6325DF2". */
		account?: string;
		/**
		 * This ICU stay's number, after the account: "· ICU 00042851". One per ICU admission within the encounter, so a
		 * patient back in the ICU has a new one.
		 */
		icuStay?: string;
		/**
		 * When the patient was admitted, ISO 8601: last on the ID line, "· Admitted Dec 3" (the year only when it isn't this
		 * year). Left out, or not a date, it isn't shown.
		 */
		admittedAt?: string;
		/** The early-warning score with its level, e.g. NEWS2 10 High: the first column on the right, named by the score. */
		acuity?: PatientCensusCardProps["acuity"];
		/** The score's change in the last 24 h, e.g. +1: the arrow and "1 point up in 24 h" under the score. */
		trajectory?: PatientCensusCardProps["trajectory"];
		/**
		 * How the patient is doing, from a documented clinical assessment or an approved calculation (PRD PC-031), and
		 * when it was last assessed: the Clinical status column ("Deteriorating", "Last assessed 2 min ago").
		 */
		clinicalStatus?: PatientHeaderClinicalStatus;
		/**
		 * Every alert in a recent window, resolved ones included: "Alerts · 6 alerts in last 12 h". Only with `onViewAlerts`:
		 * it's part of the alerts column's label.
		 */
		recentAlerts?: { count: number; period: string };
		/**
		 * The patient's worst open alert, with `count` the number of open alerts: the alerts button's count when there's no
		 * `alertCounts`. Without one, or `resolved`, there are none. Only with `onViewAlerts`.
		 */
		alert?: PatientCensusCardProps["alert"];
		/**
		 * The open alerts by severity, e.g. `{ critical: 1, low: 1 }`: when given, the alerts button counts their total. Only
		 * with `onViewAlerts`.
		 */
		alertCounts?: PatientHeaderAlertCounts;
		/**
		 * Shows the alerts button, e.g. to open a panel with the patient's alerts: "2 active alerts" (red) while any is open,
		 * "No active alerts" (outline) otherwise, so earlier alerts are still a click away. Without it there's no alerts
		 * column, and `alert`, `alertCounts`, `recentAlerts` and `alertsOpen` show nothing.
		 */
		onViewAlerts?: () => void;
		/** Whether what the alerts button opens is open (`aria-expanded`). */
		alertsOpen?: boolean;
		/** @deprecated Ignored since Nov 11, 2026: Live feed moved to AppHeader's patient variant (`onOpenLiveFeed`). */
		onOpenLiveFeed?: () => void;
		/** @deprecated Ignored since Nov 11, 2026, with `onOpenLiveFeed`. */
		liveFeedOpen?: boolean;
		/** Photo URL. Without it, the avatar shows `initials`. */
		photo?: string;
		initials?: string;
		/** Initials color, 1–10. */
		tone?: AvatarFallbackProps["tone"];
		/** More facts after the location, e.g. "ICU day 3", "64 kg". Intercept Live passes none since Nov 11, 2026. */
		details?: string[];
		/**
		 * `default`: the full header. `minimized`: the same patient on less room, for a header that has stuck to the top
		 * while the page scrolls: a smaller avatar, name and details line, no tags, and the columns without their labels
		 * ("NEWS2: 10 High"). Switching animates in place (Motion; near-instant under reduced motion).
		 */
		variant?: PatientHeaderVariant;
		/** Heading level for the name. Defaults to `h1`: the bar heads the patient's page. */
		headingLevel?: "h1" | "h2";
		/** More of the bar's right side, after its columns. */
		actions?: React.ReactNode;
		/** @deprecated Ignored since Nov 9, 2026: the header no longer has "View breakdown". */
		onViewScore?: () => void;
	};

type PatientHeaderVariant = "default" | "minimized";

/**
 * The switch between the variants (Nov 30, 2026, user's call: "faster, quicker" on scroll): the standard curve at
 * `motionDuration.fast` (160ms) instead of `normal` (300ms), so the header settles while the page is still moving.
 */
const variantTransition = { ...standardTransition, duration: motionDuration.fast };

/**
 * What changes size between the two variants, in px, so Motion can animate between them: the bar's top and bottom
 * padding, the avatar, the name's line (3xl 30/36 → 2xl 24/32), sex and age after it (24/32 → 20/24, shorter than the
 * name's line so they never grow it) and the MRN and location
 * line (base 16/24 → sm 14/20). intercept.ds `patient-header` Default `1191:3147` and Minimized `1746:4051`.
 */
const patientHeaderSizes = {
	default: { padding: 16, avatar: 56, name: 30, nameLine: 36, demographics: 24, demographicsLine: 32, details: 16, detailsLine: 24 },
	minimized: { padding: 12, avatar: 48, name: 24, nameLine: 32, demographics: 20, demographicsLine: 24, details: 14, detailsLine: 20 },
} as const satisfies Record<PatientHeaderVariant, Record<string, number>>;

type PatientHeaderAlertSeverity = "critical" | "high" | "medium" | "low";

/** Open alerts by severity. */
type PatientHeaderAlertCounts = Partial<Record<PatientHeaderAlertSeverity, number>>;

const alertSeverities: PatientHeaderAlertSeverity[] = ["critical", "high", "medium", "low"];

// The alerts button by the highest open severity: its fill and white label, as the cards' alert bar, darkened under the
// solid buttons' 20% black on hover. Full class names, so Tailwind sees them.
const alertButtonSeverityClassNames: Record<PatientHeaderAlertSeverity, string> = {
	critical: "bg-severity-critical text-severity-critical-foreground hover:bg-[color-mix(in_srgb,var(--severity-critical)_80%,black)]",
	high: "bg-severity-high text-severity-high-foreground hover:bg-[color-mix(in_srgb,var(--severity-high)_80%,black)]",
	medium: "bg-severity-medium text-severity-medium-foreground hover:bg-[color-mix(in_srgb,var(--severity-medium)_80%,black)]",
	low: "bg-severity-low text-severity-low-foreground hover:bg-[color-mix(in_srgb,var(--severity-low)_80%,black)]",
};

/** PRD PC-031's trajectory statuses. */
type PatientHeaderClinicalStatusValue = "improving" | "stable" | "deteriorating" | "insufficient-data";

type PatientHeaderClinicalStatus = {
	status: PatientHeaderClinicalStatusValue;
	/** When it was last assessed: "Last assessed 2 min ago", updated each minute. */
	assessedAt?: string;
};

const clinicalStatusLabels: Record<PatientHeaderClinicalStatusValue, string> = {
	improving: "Improving",
	stable: "Relatively stable",
	deteriorating: "Deteriorating",
	"insufficient-data": "Insufficient data",
};

/**
 * A part that closes in place in the minimized header (the tags, the columns' labels): its height and opacity, with the
 * room around it inside (so the gap closes too), clipped while it moves and while closed. Stays in the DOM, so a label
 * still names its column for screen readers.
 */
function PatientHeaderCollapse({
	open,
	className,
	children,
	...props
}: { open: boolean; className?: string; children: React.ReactNode } & Pick<React.ComponentProps<"div">, "inert" | "aria-hidden">) {
	const { resolve } = useMotionPreference();
	const ref = React.useRef<HTMLDivElement>(null);
	// Expand's motion (`expandVariants`), at the variants' quicker pace: the height on the standard curve both ways in
	// 160ms, the content fading out faster still (`instant`, 120ms) so it's gone before the room closes. Built here so reduced motion swaps every transition for a near-instant one.
	const variants: Variants = {
		open: { height: "auto", opacity: 1, transition: resolve(variantTransition) },
		closed: { height: 0, opacity: 0, transition: resolve({ ...variantTransition, opacity: { ...exitTransition, duration: motionDuration.instant } }) },
	};
	return (
		<motion.div
			ref={ref}
			initial={false}
			animate={open ? "open" : "closed"}
			variants={variants}
			// Clipped only while moving or closed, so the open tags' focus rings aren't cut.
			onAnimationStart={() => ref.current?.style.setProperty("overflow", "hidden")}
			onAnimationComplete={() => {
				if (open) ref.current?.style.removeProperty("overflow");
			}}
			style={open ? undefined : { overflow: "hidden" }}
			className={className}
			{...props}
		>
			{children}
		</motion.div>
	);
}

/**
 * One of the right side's columns, after a rule: its label, then its value and the line under it, centered. In the
 * minimized header the label closes (still read by screen readers).
 */
function PatientHeaderColumn({
	label,
	minimized,
	children,
}: {
	label: React.ReactNode;
	minimized: boolean;
	children: React.ReactNode;
}) {
	const labelId = React.useId();
	return (
		<>
			<span aria-hidden='true' className='w-px shrink-0 self-stretch bg-border' />
			<div role='group' aria-labelledby={labelId} className='flex min-w-0 flex-1 flex-col justify-center'>
				<PatientHeaderCollapse open={!minimized}>
					{/* 8px to the value, inside the part that closes, so the gap closes with it. */}
					<p id={labelId} className='pb-2 text-sm text-foreground'>
						{label}
					</p>
				</PatientHeaderCollapse>
				<div className='flex min-w-0 flex-col items-start'>{children}</div>
			</div>
		</>
	);
}

/** "Dec 3", with the year ("Dec 3, 2025") only when it isn't this year; `undefined` for an invalid date. */
function formatAdmittedDate(iso: string | undefined) {
	if (!iso) return undefined;
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return undefined;
	const thisYear = date.getFullYear() === new Date().getFullYear();
	return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: thisYear ? undefined : "numeric" }).format(date);
}

// The description must stay right above PatientHeader: anything between them detaches it from the shipped types.
/**
 * Heads a patient's page: photo (a circle) beside the name, with sex and age after it, and a line with the MRN, the
 * account number, the ICU stay's number and the admission date ("Admitted Dec 3"), then the location after a pin;
 * under them the tags, from the left edge (one line that scrolls sideways). On the right, as wide as the patient's
 * side, columns after rules: the early-warning score with its change, the clinical status with when it was assessed,
 * and the alerts ("2 active alerts" in red, "No active alerts" in outline, with `onViewAlerts`), each shown with its
 * data; then any `actions`. `variant="minimized"` is the same on less room (a smaller avatar and type, no tags, no
 * column labels), animating between the two.
 *
 * The app's bar above it, with the page's navigation and the patient's actions, is AppHeader (`variant="patient"`).
 *
 * Figma: [intercept.ds › patient-header](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1746-4050)
 */
function PatientHeader({
	lastName,
	firstName,
	mrn,
	account,
	icuStay,
	admittedAt,
	sex,
	age,
	hospital,
	unit,
	room,
	bed,
	alert,
	alertCounts,
	acuity,
	trajectory,
	clinicalStatus,
	recentAlerts,
	onViewScore: _onViewScore,
	onViewAlerts,
	alertsOpen,
	onOpenLiveFeed: _onOpenLiveFeed,
	liveFeedOpen: _liveFeedOpen,
	tags = [],
	photo,
	initials,
	tone,
	details = [],
	headingLevel = "h1",
	variant = "default",
	actions,
	className,
	...props
}: PatientHeaderProps) {
	const minimized = variant === "minimized";
	const sizes = patientHeaderSizes[variant];
	// "MRN 01033876 · ACCT 6325DF2 · ICU 00042851 · Admitted Dec 3": each shown with its value, the labels muted.
	const admittedDate = formatAdmittedDate(admittedAt);
	const identifiers = (
		[
			["MRN", mrn],
			["ACCT", account],
			["ICU", icuStay],
			["Admitted", admittedDate ? <time dateTime={admittedAt}>{admittedDate}</time> : undefined],
		] satisfies [string, React.ReactNode][]
	).filter((entry) => Boolean(entry[1]));
	const { resolve } = useMotionPreference();
	// Every size change together, at `variantTransition`'s 160ms; near-instant under reduced motion.
	const sizeTransition = resolve(variantTransition);
	// "Miller, Sarah - F, 59": sex and age after the name, regular.
	const demographics = [sex, age].filter((part) => part !== undefined && part !== "").join(", ");
	// "{hospital} · {unit} · {room} - {bed}", then any details.
	const place = [room, bed].filter(Boolean).join(" - ");
	const location = [hospital, unit, place, ...details].filter(Boolean).join(" · ");

	// The open alerts: the counts by severity when given, else the worst alert's count.
	const counted = alertSeverities.reduce((total, severity) => total + (alertCounts?.[severity] ?? 0), 0);
	const pillOpen = alert && alert.variant !== "resolved" && alert.variant !== "message";
	const openAlerts = alertCounts ? counted : pillOpen ? (alert?.count ?? 1) : 0;
	// The highest open severity colors the alerts button: the first in the counts, else the worst alert's.
	const topSeverity: PatientHeaderAlertSeverity | undefined =
		openAlerts === 0
			? undefined
			: ((alertCounts
					? alertSeverities.find((severity) => (alertCounts[severity] ?? 0) > 0)
					: pillOpen
						? (alert?.variant as PatientHeaderAlertSeverity)
						: undefined) ?? "critical");
	const now = useCurrentMinute();
	const acuityLevel = acuity?.level ?? (acuity && acuity.score === undefined ? "unknown" : undefined);
	const { direction, text: changeText } = scoreChangeSummary(trajectory);
	const TrendIcon = direction === "up" ? TrendingUpIcon : direction === "down" ? TrendingDownIcon : MinusIcon;
	const hasColumns = Boolean(acuity || trajectory || clinicalStatus || onViewAlerts || actions);

	return (
		<div data-slot='patient-header' data-variant={variant} className={className} {...props}>
			{/* The bar's top and bottom padding animate between the variants (16 → 12px), so it's on an inner row. Both
			    halves start from the same 36rem, so side by side they share the row equally; narrower than both, the
			    columns wrap to a row of their own under the patient. Breakpoint specifics are still to come. */}
			<motion.div
				initial={false}
				animate={{ paddingTop: sizes.padding, paddingBottom: sizes.padding }}
				transition={sizeTransition}
				className='flex flex-wrap items-center gap-4 pr-10 pl-6'
			>
				<div className='flex min-w-0 flex-1 basis-[36rem] flex-col'>
					{/* The avatar stays at the top when the details line wraps (a narrow page), not centered on the taller block;
					    2px down, where Figma's centering puts it beside a one-line block. */}
					<div className='flex min-w-0 items-start gap-4'>
						{/* 56px (48px minimized), above Avatar's sizes, and Avatar's circle; the initials keep Avatar's proportion
						    (11px at 32px), as a share of the avatar's width so they shrink with it. */}
						<motion.div
							aria-hidden='true'
							initial={false}
							animate={{ width: sizes.avatar, height: sizes.avatar }}
							transition={sizeTransition}
							className='@container mt-0.5 shrink-0'
						>
							<Avatar className='size-full'>
								{photo ? <AvatarImage src={photo} alt='' /> : null}
								<AvatarFallback tone={tone} className='text-[34cqw]'>
									{initials}
								</AvatarFallback>
							</Avatar>
						</motion.div>

						<div className='flex min-w-0 flex-1 flex-col'>
							{/* Sex and age follow the name on its line, outside the heading, so the page is still named by the
							    patient alone (PRD PDP-OD-01). */}
							{/* 3xl 30/36 (2xl 24/32 minimized); the heading takes the line's size, which Motion animates. */}
							<motion.p
								initial={false}
								animate={{ fontSize: sizes.name, lineHeight: `${sizes.nameLine}px` }}
								transition={sizeTransition}
								className='min-w-0 font-display break-words text-foreground'
							>
								<Typography as={headingLevel} size='3xl' weight='bold' className='inline text-[length:inherit] leading-[inherit]'>
									{lastName}, {firstName}
								</Typography>
								{/* 24px regular (20px minimized), on the name's baseline (inline text shares it). */}
								{demographics ? (
									<motion.span
										initial={false}
										animate={{ fontSize: sizes.demographics, lineHeight: `${sizes.demographicsLine}px` }}
										transition={sizeTransition}
									>
										{" "}
										- {demographics}
									</motion.span>
								) : null}
							</motion.p>
							{/* One line, 12px between its parts, wrapping part by part when the room runs out: 16/24 medium (14/20
							    minimized). */}
							<motion.div
								initial={false}
								animate={{ fontSize: sizes.details, lineHeight: `${sizes.detailsLine}px` }}
								transition={sizeTransition}
								className='flex min-w-0 flex-wrap items-center gap-x-3 font-medium text-foreground'
							>
								{identifiers.length ? (
									<p>
										{identifiers.map(([label, value], index) => (
											<React.Fragment key={label}>
												{index ? " · " : null}
												<span className='text-muted-foreground'>{label}</span> {value}
											</React.Fragment>
										))}
									</p>
								) : null}
								{location ? (
									<p className='flex min-w-0 items-center gap-1'>
										<MapPinIcon aria-hidden='true' className='size-4.5 shrink-0 text-icon-muted' />
										<span className='sr-only'>Location: </span>
										{location}
									</p>
								) : null}
							</motion.div>
						</div>
					</div>

					{/* The cards' tag row, 8px under the avatar, from the left edge: 32px outline tags on one line that scrolls
					    sideways, each flag opening its popover. Minimized, the row closes and is out of reach (`inert`). */}
					{tags.length ? (
						<PatientHeaderCollapse open={!minimized} inert={minimized} aria-hidden={minimized || undefined}>
							<div className='pt-2'>
								<PatientCardTags tags={tags} name={`${firstName} ${lastName}`} />
							</div>
						</PatientHeaderCollapse>
					) : null}
				</div>

				{hasColumns ? (
					// As wide as the patient's side, as tall as the bar's content: the columns' rules run its full height.
					<div data-slot='patient-header-columns' className='flex min-w-0 flex-1 basis-[36rem] items-stretch gap-4 self-stretch'>
						{acuity || trajectory ? (
							<PatientHeaderColumn label={acuity?.label ?? "Score"} minimized={minimized}>
								{acuity ? (
									<p className='flex items-baseline gap-2 text-xl/[30px] text-foreground'>
										<span className='font-semibold tabular-nums'>
											{/* Minimized, the score's name moves in front of it ("NEWS2: 10") as its label closes,
											    sliding open from nothing. Hidden from screen readers: the label still names the column. */}
											<motion.span
												aria-hidden='true'
												initial={false}
												animate={minimized ? { width: "auto", opacity: 1 } : { width: 0, opacity: 0 }}
												transition={sizeTransition}
												className='inline-block overflow-hidden align-top whitespace-pre'
											>
												{`${acuity.label ?? "Score"}: `}
											</motion.span>
											{acuity.score ?? "--"}
										</span>
										{/* The level keeps the cards' colors, so it reads the same everywhere. */}
										{acuityLevel ? (
											<span className={patientCardAcuityLevels[acuityLevel].className}>
												{patientCardAcuityLevels[acuityLevel].label}
											</span>
										) : null}
									</p>
								) : null}
								{changeText ? (
									<p
										className={cn(
											"flex items-center gap-1 text-sm font-medium",
											direction ? scoreTrendClassName({ ...trajectory, trend: direction }) : "text-muted-foreground",
										)}
									>
										<TrendIcon aria-hidden='true' className='size-4 shrink-0' />
										{changeText}
									</p>
								) : null}
							</PatientHeaderColumn>
						) : null}
						{clinicalStatus ? (
							<PatientHeaderColumn label='Clinical status' minimized={minimized}>
								<p className='text-xl/[30px] font-semibold text-foreground'>{clinicalStatusLabels[clinicalStatus.status]}</p>
								{clinicalStatus.assessedAt && now !== null ? (
									<p className='text-sm text-muted-foreground'>
										Last assessed{" "}
										<time dateTime={clinicalStatus.assessedAt} title={formatRelativeDate(clinicalStatus.assessedAt, now).title}>
											{formatRelativeDate(clinicalStatus.assessedAt, now).label.replace(/^Just now$/, "just now")}
										</time>
									</p>
								) : null}
							</PatientHeaderColumn>
						) : null}
						{onViewAlerts ? (
							<PatientHeaderColumn
								minimized={minimized}
								label={
									<>
										Alerts
										{/* On its own line under the label; the space keeps the two apart for screen readers. */}
										{recentAlerts ? (
											<span className='block text-muted-foreground'>
												{" "}
												{recentAlerts.count} {recentAlerts.count === 1 ? "alert" : "alerts"} in last {recentAlerts.period}
											</span>
										) : null}
									</>
								}
							>
								{/* While an alert is open, the highest open severity's color, as the cards' alert bar shows it (Critical
								    red, High orange, Medium amber, Low blue); the outline look with none, pressed on `accent` while its
								    panel is open. */}
								<Button
									variant={topSeverity ? "destructive" : "outline"}
									size='sm'
									aria-expanded={alertsOpen}
									onClick={onViewAlerts}
									data-severity={topSeverity}
									className={cn(
										topSeverity && alertButtonSeverityClassNames[topSeverity],
										!topSeverity && alertsOpen && "bg-accent",
									)}
								>
									<BellRingIcon aria-hidden='true' />
									{openAlerts > 0 ? `${openAlerts} active ${openAlerts === 1 ? "alert" : "alerts"}` : "No active alerts"}
								</Button>
							</PatientHeaderColumn>
						) : null}
						{actions ? <div className='flex shrink-0 items-center gap-4'>{actions}</div> : null}
					</div>
				) : null}
			</motion.div>
		</div>
	);
}

export {
	PatientHeader,
	type PatientHeaderAlertCounts,
	type PatientHeaderClinicalStatus,
	type PatientHeaderClinicalStatusValue,
	type PatientHeaderProps,
	type PatientHeaderVariant,
};
