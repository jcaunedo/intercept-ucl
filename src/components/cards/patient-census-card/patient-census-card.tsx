"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { cva, type VariantProps } from "class-variance-authority";
import {
	BellRingIcon,
	DropletsIcon,
	MapPinIcon,
	MinusIcon,
	TrendingDownIcon,
	TrendingUpIcon,
	WindIcon,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage, type AvatarFallbackProps } from "@/components/data-display/avatar";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { GermIcon } from "@/components/icons/germ-icon";
import { MessageCircleSolidIcon } from "@/components/icons/message-circle-solid-icon";
import { TagsPopover, TagsPopoverGroup, type TagsPopoverDetails } from "@/components/overlays/tags-popover";
import {
	dismissVariants,
	liftPattern,
	pressPattern,
	resolvedFadeTransition,
	standardTransition,
	useMotionPreference,
} from "@/lib/motion";
import { handleLinkClick } from "@/lib/new-tab-click";
import { cn } from "@/lib/utils";

import {
	PatientCardMoreActions,
	patientCardInteractiveClassName,
	patientCardOpenTargetClassName,
	usePatientCardActionsReveal,
	usePatientCardAlertRing,
	type PatientCardAction,
} from "./patient-census-card-parts";

/* -------------------------------------------------------------------------- */
/* PatientCardAlert                                                           */
/* -------------------------------------------------------------------------- */

const patientCardAlertVariants = cva(
	"inline-flex shrink-0 items-center gap-1.5 rounded-full py-1 pr-2.5 pl-2 text-sm font-medium whitespace-nowrap [&>svg]:size-3.5 [&>svg]:shrink-0",
	{
		variants: {
			variant: {
				critical: "bg-severity-critical text-severity-critical-foreground",
				high: "bg-severity-high text-severity-high-foreground",
				medium: "bg-severity-medium text-severity-medium-foreground",
				low: "bg-severity-low text-severity-low-foreground",
				resolved: "bg-severity-resolved text-severity-resolved-foreground",
				// Unread messages, not an alert: a quiet fill so it never reads as a severity. Its icon is 16px, the bell 14px.
				message: "bg-severity-message text-severity-on-message [&>svg]:size-4",
			},
		},
		defaultVariants: {
			variant: "critical",
		},
	},
);

type PatientCardAlertVariant = NonNullable<VariantProps<typeof patientCardAlertVariants>["variant"]>;

const alertLabels: Record<Exclude<PatientCardAlertVariant, "message">, string> = {
	critical: "Critical",
	high: "High",
	medium: "Medium",
	low: "Low",
	resolved: "Resolved",
};

type PatientCardAlertProps = React.ComponentProps<"span"> & {
		/**
		 * The alert's severity, its fill and its name (`critical`, `high`, `medium`, `low`, `resolved`), or `message` for
		 * unread messages, a quiet fill that never reads as a severity.
		 * @default "critical"
		 */
		variant?: VariantProps<typeof patientCardAlertVariants>["variant"];
		/** Number of active alerts the pill stands for. Shown after the label ("Critical · 3") only when it's 2 or more. */
		count?: number;
		/**
		 * The icon and the count alone (the bell and "3"; the bell alone for one alert), the severity told by the fill. Screen readers
		 * still hear the label. 28px tall either way.
		 */
		iconOnly?: boolean;
	};

/**
 * The patient's highest-priority alert, or their unread messages. Severities show their name unless `children`
 * replaces it; `message` needs `children` (e.g. "1 message"). `iconOnly` drops the label from view.
 *
 * Figma: [intercept.ds › patient-card-alerts-badge](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1060-3605)
 */
function PatientCardAlert({
	className,
	variant = "critical",
	count,
	iconOnly = false,
	children,
	...props
}: PatientCardAlertProps) {
	const resolvedVariant = variant ?? "critical";
	const label = children ?? (resolvedVariant === "message" ? null : alertLabels[resolvedVariant]);
	const showCount = count !== undefined && count > 1;

	return (
		<span
			data-slot='patient-card-alert'
			data-variant={resolvedVariant}
			className={cn(
				patientCardAlertVariants({ variant: resolvedVariant }),
				// Without a text line the pill would shrink to the icon. With the icon alone, 8px on both sides, so it's centered.
				iconOnly && "h-7",
				iconOnly && !showCount && "pr-2",
				className,
			)}
			{...props}
		>
			{resolvedVariant === "message" ? <MessageCircleSolidIcon /> : <BellRingIcon aria-hidden='true' />}
			{iconOnly ? (
				<>
					<span className='sr-only'>{label}</span>
					{showCount ? (
						<span>
							{count}
							<span className='sr-only'> alerts</span>
						</span>
					) : null}
				</>
			) : (
				<span className='flex items-center gap-1'>
					<span>{label}</span>
					{showCount ? (
						<span>
							<span aria-hidden='true'>· </span>
							{count}
							<span className='sr-only'> alerts</span>
						</span>
					) : null}
				</span>
			)}
		</span>
	);
}

/* -------------------------------------------------------------------------- */
/* PatientCardMetric                                                          */
/* -------------------------------------------------------------------------- */

const patientCardMetricVariants = cva("flex min-w-0 flex-col whitespace-nowrap", {
	variants: {
		variant: {
			default: "text-foreground",
			// Out of range. The label takes the color too, so the reading stands out in a row of vitals.
			destructive: "text-destructive",
			success: "text-success",
			// Not monitored: the value shows "--".
			missing: "text-muted-foreground",
		},
	},
	defaultVariants: {
		variant: "default",
	},
});

type PatientCardMetricProps = Omit<React.ComponentProps<"div">, "children"> & {
		/**
		 * The reading's color: `default`, `destructive` out of range (the label too), `success`, or `missing` when it
		 * isn't monitored (the value shows "--").
		 * @default "default"
		 */
		variant?: VariantProps<typeof patientCardMetricVariants>["variant"];
		label: string;
		value?: React.ReactNode;
		/** Direction of change, shown before the value (▲ / ▼). */
		trend?: "up" | "down";
		/** Which side of the normal range the reading is on, shown after the value (↑ / ↓). */
		range?: "above" | "below";
		/**
		 * Colors the trend arrow only, e.g. a rising acuity in `critical`, a slight rise in `medium`, a falling one in
		 * `success`.
		 */
		trendVariant?: "critical" | "medium" | "success";
		/**
		 * `sm` sets the value at 16px instead of 20px, for the small card.
		 * @default "md"
		 */
		size?: "md" | "sm";
	};

const trendVariantClassNames = {
	critical: "text-severity-critical",
	medium: "text-severity-medium",
	success: "text-success",
} as const;

const trendGlyphs = { up: ["▲", "rising"], down: ["▼", "falling"] } as const;
const rangeGlyphs = { above: ["↑", "above range"], below: ["↓", "below range"] } as const;

/** Arrow glyphs are decorative; screen readers get the word instead. */
function MetricGlyph({ glyph, text, className }: { glyph: string; text: string; className?: string }) {
	return (
		<>
			<span aria-hidden='true' className={cn("text-base", className)}>
				{glyph}
			</span>
			<span className='sr-only'>{text}</span>
		</>
	);
}

/**
 * One reading on the Patient card: a vital sign, or a score such as the change in acuity.
 *
 * Figma: [intercept.ds › patient-card-metrics](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1053-4684)
 */
function PatientCardMetric({
	className,
	variant = "default",
	label,
	value,
	trend,
	range,
	trendVariant,
	size = "md",
	...props
}: PatientCardMetricProps) {
	const missing = variant === "missing";
	const valueSize = size === "sm" ? "text-base" : "text-xl";

	return (
		<div
			data-slot='patient-card-metric'
			data-variant={variant}
			className={cn(patientCardMetricVariants({ variant, className }))}
			{...props}
		>
			<span className={cn("text-xs font-medium", variant === "default" && "text-muted-foreground")}>{label}</span>
			<span className='flex items-center gap-0.5 font-semibold'>
				{missing ? (
					<>
						<span aria-hidden='true' className={valueSize}>
							--
						</span>
						<span className='sr-only'>Not monitored</span>
					</>
				) : (
					<>
						{trend ? (
							<MetricGlyph
								glyph={trendGlyphs[trend][0]}
								text={trendGlyphs[trend][1]}
								className={trendVariant ? trendVariantClassNames[trendVariant] : undefined}
							/>
						) : null}
						<span className={valueSize}>{value}</span>
						{range ? <MetricGlyph glyph={rangeGlyphs[range][0]} text={rangeGlyphs[range][1]} /> : null}
					</>
				)}
			</span>
		</div>
	);
}

/* -------------------------------------------------------------------------- */
/* PatientCensusCard                                                          */
/* -------------------------------------------------------------------------- */

/** A reading in the card's trajectory or vitals rows. */
type PatientCardVital = Pick<PatientCardMetricProps, "label" | "value" | "variant" | "trend" | "range" | "trendVariant"> & {
	/**
	 * Abbreviation, e.g. "HR" for Heart Rate. It was for the compact card's vitals line, which the compact card no longer
	 * has (Oct 27, 2026), so it has no effect on PatientCensusCard now. Kept so apps that pass it still compile.
	 */
	shortLabel?: string;
};

/** A vital's metric props, without `shortLabel`, which isn't a DOM attribute. */
const toMetric = ({ shortLabel: _shortLabel, ...metric }: PatientCardVital) => metric;

/**
 * The color of a score's change arrow, the same everywhere the app shows it (the cards, the patient header, the Census
 * List; Oct 31, 2026, user's call): by the change itself, since a rising early-warning score is worse. ▲ by 1 is
 * `medium` (the medium alert color), ▲ by more `critical` red, ▼ `success` green. Only a change that isn't a number
 * falls back to the data's `trendVariant`.
 */
function scoreTrendVariant(
	trajectory?: Pick<PatientCardVital, "trend" | "trendVariant" | "value">,
): "critical" | "medium" | "success" | undefined {
	if (!trajectory?.trend) return undefined;
	if (trajectory.trend === "down") return "success";
	// The change arrives preformatted ("+1", "−2"); an API would send the number.
	const change = Math.abs(Number(String(trajectory.value ?? "").replace(/[−–]/g, "-")));
	if (Number.isFinite(change) && String(trajectory.value ?? "").trim() !== "") return change <= 1 ? "medium" : "critical";
	return trajectory.trendVariant ?? "critical";
}

/** `scoreTrendVariant` as the arrow's text color class. */
const scoreTrendClassName = (trajectory?: Pick<PatientCardVital, "trend" | "trendVariant" | "value">) => {
	const variant = scoreTrendVariant(trajectory);
	return variant ? trendVariantClassNames[variant] : undefined;
};

// A card with an active alert takes a 2px border in the alert's severity color. The padding drops to 14px so the
// content stays 16px in, as with the 1px border.
// `medium` is NEWS2's band between Low and High; `moderate` stays for scores whose bands use that word.
type PatientCardAcuityLevel = "low" | "moderate" | "medium" | "high" | "critical" | "unknown";

// Acuity is the level's word alone, the same words as some alert severities; it stays apart from an alert as plain text
// after its score, with no fill or border, never competing with the alert's solid pill. Every level is neutral text for
// now: no color carries its meaning until acuity's design is settled. Unknown is muted, as a missing value. Exported for
// pages that show acuity outside the card (e.g. Patient details), so the words and colors stay the same.
const acuityLevels: Record<PatientCardAcuityLevel, { label: string; className: string }> = {
	unknown: { label: "Unknown", className: "text-muted-foreground" },
	low: { label: "Low", className: "text-foreground" },
	moderate: { label: "Moderate", className: "text-foreground" },
	medium: { label: "Medium", className: "text-foreground" },
	high: { label: "High", className: "text-foreground" },
	critical: { label: "Critical", className: "text-foreground" },
};

type PatientCardAlertStatus = "active" | "acknowledged" | "escalated";

/** What a tag's popover says. Same as TagsPopover's details. */
type PatientCardTagDetails = TagsPopoverDetails;

/** A flag that leads the row: its name, the labels it covers (its name alone by default) and its icon, if it has one. */
type PatientCardLeadingFlag = {
	label: string;
	matches?: (label: string) => boolean;
	icon?: React.ComponentType<React.SVGProps<SVGSVGElement>>;
};

/**
 * The flags that lead a patient's flag row, in this order (Dec 7, 2026, user's calls): what an ICU provider checks
 * first. A limit on code status (DNR, DNR/DNI), since it decides what the team may do; the sepsis status (a patient has
 * one at most: Sepsis confirmed, Sepsis suspected or Sepsis risk), with `GermIcon`, sepsis's mark; the pressors ("1
 * pressor", "2 pressors"), with lucide `droplets`, a drug running into the vein; Ventilated, with lucide `wind`, the live feed's ventilator icon; then ECMO. The rest follow as
 * given. Every flag row and flag list reads them from here.
 */
const patientCardLeadingFlags: readonly PatientCardLeadingFlag[] = [
	{ label: "DNR", matches: (label) => /^DNR\b/.test(label) },
	{ label: "Sepsis confirmed", icon: GermIcon },
	{ label: "Sepsis suspected", icon: GermIcon },
	{ label: "Sepsis risk", icon: GermIcon },
	{ label: "Pressors", matches: (label) => /^\d+ pressors?$/.test(label), icon: DropletsIcon },
	{ label: "Ventilated", icon: WindIcon },
	{ label: "ECMO" },
];

/** The leading flag a label is, if any. */
const leadingFlag = (label: string) =>
	patientCardLeadingFlags.findIndex((flag) => (flag.matches ? flag.matches(label) : flag.label === label));

/** The icon a flag carries, if it's a leading flag with one. */
const patientCardFlagIcon = (label: string) => patientCardLeadingFlags[leadingFlag(label)]?.icon;

/** The flags in the order a row shows them: the leading flags first, in their order, then the rest as given. */
function orderPatientCardTags<Tag extends { label: string }>(tags: readonly Tag[]): Tag[] {
	const rank = (tag: Tag) => {
		const index = leadingFlag(tag.label);
		return index < 0 ? patientCardLeadingFlags.length : index;
	};
	return [...tags].sort((a, b) => rank(a) - rank(b));
}

type PatientCardTag = {
	label: string;
	/** Badge variant. Defaults to `outline`. */
	variant?: BadgeProps["variant"];
	/** Makes the tag a button that opens these details in a popover, without opening the patient. */
	details?: PatientCardTagDetails;
};

type PatientCensusCardProps = Omit<
	React.ComponentProps<"article">,
	"children" | "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart" | "onAnimationEnd"
> & {
	/**
	 * `compact` (default), for the Census: who the patient is, where, the top alert, acuity and tags, without vitals
	 * (live values belong on Monitoring). `expanded` adds the vitals as metrics in their own row (PRD §3.1). Both take
	 * the same data.
	 */
	variant?: "expanded" | "compact";
	/**
	 * `sm` is the small card, for denser grids (the Census's Compact): 12px padding, 16px name, 12px lines.
	 * @default "md"
	 */
	size?: "md" | "sm";
	lastName: string;
	firstName: string;
	mrn?: string;
	sex?: string;
	age?: number | string;
	hospital?: string;
	unit?: string;
	room?: string;
	bed?: string;
	/**
	 * The record system the patient's data comes from, e.g. "Epic": a small badge at the end of the location line, so a
	 * census drawn from several hospitals' systems shows where each patient comes from without changing how they read.
	 * Only with a location (`hospital`, `unit`, `room` or `bed`): without that line there's nowhere to show it.
	 */
	source?: string;
	/** The highest-priority unresolved alert, or unread messages. */
	alert?: {
		variant: PatientCardAlertVariant;
		count?: number;
		/** Replaces the severity's name; required for `message`. */
		label?: React.ReactNode;
		/**
		 * Where the alert is in its lifecycle (PRD PC-071). `active` (default) pulses the card's ring until the user clicks
		 * the card or the alert is addressed; `acknowledged` or `escalated` keep the ring steady. A resolved alert is the
		 * `resolved` variant.
		 */
		status?: PatientCardAlertStatus;
		/**
		 * When the alert started, ISO 8601; for `resolved`, when it resolved. PatientMonitoringCard's alert bar shows how
		 * long ago ("3:34 m ago"); PatientCensusCard doesn't show it.
		 */
		since?: string;
		/**
		 * How many alerts the patient had in the last 24 h, resolved ones included. PatientMonitoringCard's alert bar shows
		 * it ("Critical · 3 in the last 24 h") in place of `count`; PatientCensusCard doesn't show it.
		 */
		inLast24h?: number;
	};
	/** Acuity score with its level, e.g. NEWS2 10, High. `label` is the score's name ("NEWS2"), shown with it. Without a score the level is Unknown. */
	acuity?: {
		label: string;
		score?: React.ReactNode;
		level?: PatientCardAcuityLevel;
	};
	/**
	 * The score's change over the last 24 h, after the score: `value` "+1" with `trend` "up" reads "· 1 point up in 24 h"
	 * after a rising arrow, "0" reads "· No change in 24 h". The line doesn't show `label` ("Change in last 24 h").
	 */
	trajectory?: PatientCardVital;
	/** Shown on the `expanded` card only; `compact` doesn't show vitals. */
	vitals?: PatientCardVital[];
	/**
	 * Interventions and context, e.g. Ventilated, Contact isolation. Without it there's no tag row (as on
	 * PatientMonitoringCard); an empty list shows "No tags", so cards with and without tags line up.
	 */
	tags?: PatientCardTag[];
	/**
	 * The patient's photo URL. With it or `initials`, an avatar leads the name row (44px; 32px on the small card); without
	 * either, there's none.
	 */
	photo?: string;
	/** Shown in the avatar until the photo loads, or without one, e.g. "MS". */
	initials?: string;
	/** The initials' color (Avatar's tones, 1–10); neutral by default. */
	tone?: AvatarFallbackProps["tone"];
	/** Opens the patient. Makes the whole card one click target. */
	onOpen?: () => void;
	/**
	 * Opens the patient as a link. Alone, when the app routes with URLs; with `onOpen`, the card is a link the app opens
	 * in place (a plain click calls `onOpen`), so Cmd/Ctrl+click, a middle-click or "Open in new tab" open its address.
	 */
	href?: string;
	/**
	 * Opens the alert (Intercept Live's alert modal). Makes the alert badge a button, raised above the card's open target,
	 * so a click on it opens the alert, not the patient. As on PatientMonitoringCard's alert bar. Only with `alert`.
	 */
	onOpenAlert?: () => void;
	/**
	 * Whether a severity alert rings the card in its color over a light tint, pulsing while it's active. `false` keeps the
	 * card's default border and fill, so the alert pill alone shows the alert: for pages where patients are managed rather
	 * than watched, e.g. the Census. Defaults to `true`.
	 */
	alertRing?: boolean;
	/**
	 * The "…" menu right of the name, shown on hover or keyboard focus in the card, as on PatientMonitoringCard (Nov 3,
	 * 2026). Without items there's no button.
	 */
	moreActions?: PatientCardAction[];
	/** @deprecated Ignored: use `moreActions`, the "…" menu's items (Nov 3, 2026). */
	onMoreActions?: React.MouseEventHandler<HTMLButtonElement>;
	/**
	 * More about the patient, as a section of its own after the location and score, before the tags: e.g. Patients'
	 * status, care relationship and last activity. Not interactive: the whole card is the open target.
	 */
	children?: React.ReactNode;
};

/** A score's change as a number: "+1" is 1, "−2" is -2, "0" is 0. None when the value isn't a number ("First score 06:00"). */
function scoreChange(value: unknown) {
	if (typeof value !== "string" && typeof value !== "number") return undefined;
	const text = String(value).trim().replace(/[−–]/g, "-");
	const change = Number(text);
	return text !== "" && Number.isFinite(change) ? change : undefined;
}

/**
 * The line under a patient card's name, "MRN: 01033876 - F, 59", each part shown when known. Both patient cards
 * (PatientCensusCard, PatientMonitoringCard) write it with this, so it reads the same on every card.
 */
function patientCardIdentity({ mrn, sex, age }: Pick<PatientCensusCardProps, "mrn" | "sex" | "age">) {
	const demographics = [sex, age].filter((part) => part !== undefined && part !== "").join(", ");
	return [mrn ? `MRN: ${mrn}` : undefined, demographics].filter(Boolean).join(" - ");
}

/**
 * How a score's change reads, everywhere it's shown: which way it went (the data's direction, else the change's sign;
 * none for no change) and "1 point up in 24 h", "No change in 24 h", or the value as given when it isn't a number.
 * `text` is undefined when there's no change to show.
 */
function scoreChangeSummary(trajectory: PatientCensusCardProps["trajectory"], period = "24 h") {
	const change = scoreChange(trajectory?.value);
	const direction: "up" | "down" | undefined =
		change === 0 ? undefined : (trajectory?.trend ?? (change === undefined ? undefined : change > 0 ? "up" : "down"));
	const points = Math.abs(change ?? 0);
	const hasChange = Boolean(trajectory) && (change !== undefined || (trajectory?.value != null && trajectory.value !== ""));
	const text = !hasChange
		? undefined
		: change === undefined
			? String(trajectory?.value)
			: direction
				? `${points} ${points === 1 ? "point" : "points"} ${direction} in ${period}`
				: `No change in ${period}`;
	return { direction, text };
}

/**
 * The record system a patient's data comes from ("Epic", "Meditech"), as a small badge at the end of the location line,
 * after the place, which truncates first. Read after the place: "Sidney Regional · ED · Bay 2, record from Meditech".
 * Shared by PatientCensusCard and PatientMonitoringCard.
 */
function PatientCardSource({ source, className }: { source: string; className?: string }) {
	return (
		<span
			data-slot='patient-card-source'
			className={cn(
				"ml-auto shrink-0 rounded-sm border border-border px-1 text-xs leading-4 font-medium text-muted-foreground",
				className,
			)}
		>
			<span className='sr-only'>, record from </span>
			{source}
		</span>
	);
}

/**
 * The acuity score and its change as one line, for under a patient's location: a trend arrow, then "NEWS2: 7 High · 1
 * point up in 24 h" (the score medium, the dot and the change muted, the change regular). The change says how many
 * points and which way over `period`; the arrow points the same way, in `scoreTrendClassName`'s color. No change reads
 * "No change in 24 h" after a muted dash; a change that isn't a number shows as given, and one with no value isn't
 * shown. A line too long for its card wraps under itself, after the arrow. Shared by PatientCensusCard,
 * PatientMonitoringCard and AlertModal.
 */
function PatientCardScore({
	acuity,
	trajectory,
	size = "md",
	period = "24 h",
	className,
}: Pick<PatientCensusCardProps, "acuity" | "trajectory"> & {
	size?: "md" | "sm";
	/** The window the change is measured over, as the line writes it. */
	period?: string;
	className?: string;
}) {
	const acuityLevel = acuity?.level ?? (acuity && acuity.score === undefined ? "unknown" : undefined);
	const { direction, text: changeText } = scoreChangeSummary(trajectory, period);
	const TrendIcon = direction === "up" ? TrendingUpIcon : direction === "down" ? TrendingDownIcon : MinusIcon;

	return (
		<p className={cn("flex min-w-0 gap-1 text-foreground", size === "sm" ? "text-xs" : "text-sm", className)}>
			{/* As tall as one line, so the arrow stays on the first line when the text wraps. */}
			<span className='flex h-[1lh] shrink-0 items-center'>
				<TrendIcon
					aria-hidden='true'
					className={cn("size-4", direction ? scoreTrendClassName({ ...trajectory, trend: direction }) : "text-icon-muted")}
				/>
			</span>
			<span className='min-w-0'>
				{acuity ? (
					<span className='font-medium'>
						{acuity.label}: {acuity.score ?? "--"}
						{acuityLevel ? <span className={acuityLevels[acuityLevel].className}> {acuityLevels[acuityLevel].label}</span> : null}
					</span>
				) : null}
				{changeText ? (
					<span className='text-muted-foreground'>
						{acuity ? <span className='font-medium'> · </span> : null}
						{changeText}
					</span>
				) : null}
			</span>
		</p>
	);
}

// How far the pointer moves before a press on the tags becomes a drag, in px: less is still a click.
const dragThreshold = 4;

/**
 * Lets a mouse drag the row sideways (Nov 5, 2026, user's call: "User can click and slide tags"). Touch already scrolls
 * natively. Past `dragThreshold` the press is a drag: the click that ends it is swallowed, so it neither opens a tag's
 * details nor the patient. Returns whether a drag is under way, for the cursor.
 */
function useDragScroll(ref: React.RefObject<HTMLElement | null>, enabled: boolean) {
	const [dragging, setDragging] = React.useState(false);
	const drag = React.useRef<{ x: number; scroll: number; moved: boolean } | null>(null);
	const swallowClick = React.useRef(false);
	React.useEffect(() => {
		const row = ref.current;
		if (!row || !enabled) return;
		const onPointerDown = (event: PointerEvent) => {
			if (event.pointerType !== "mouse" || event.button !== 0) return;
			drag.current = { x: event.clientX, scroll: row.scrollLeft, moved: false };
		};
		const onPointerMove = (event: PointerEvent) => {
			const current = drag.current;
			if (!current) return;
			const dx = event.clientX - current.x;
			if (!current.moved) {
				if (Math.abs(dx) < dragThreshold) return;
				current.moved = true;
				// Keeps the drag going when the pointer leaves the row. A pointer the browser doesn't track (a scripted one) can't
				// be captured; the drag works without it.
				try {
					row.setPointerCapture(event.pointerId);
				} catch {}
				setDragging(true);
			}
			row.scrollLeft = current.scroll - dx;
		};
		const onPointerUp = (event: PointerEvent) => {
			const current = drag.current;
			drag.current = null;
			if (!current?.moved) return;
			if (row.hasPointerCapture(event.pointerId)) row.releasePointerCapture(event.pointerId);
			setDragging(false);
			swallowClick.current = true;
			// The click comes right after the pointerup, if at all; don't let a later one be swallowed.
			window.setTimeout(() => {
				swallowClick.current = false;
			});
		};
		// Capture phase, so the click stops before a tag or the card sees it.
		const onClick = (event: MouseEvent) => {
			if (!swallowClick.current) return;
			swallowClick.current = false;
			event.preventDefault();
			event.stopPropagation();
		};
		row.addEventListener("pointerdown", onPointerDown);
		row.addEventListener("pointermove", onPointerMove);
		row.addEventListener("pointerup", onPointerUp);
		row.addEventListener("pointercancel", onPointerUp);
		row.addEventListener("click", onClick, true);
		return () => {
			row.removeEventListener("pointerdown", onPointerDown);
			row.removeEventListener("pointermove", onPointerMove);
			row.removeEventListener("pointerup", onPointerUp);
			row.removeEventListener("pointercancel", onPointerUp);
			row.removeEventListener("click", onClick, true);
		};
	}, [ref, enabled]);
	return dragging;
}

/**
 * The tags on one line. When they're wider than the card, the row scrolls sideways (wheel, trackpad, touch, a mouse
 * drag, or the arrow keys once focused) and its thin scrollbar shows there's more. It sits above the card's open target so it can
 * scroll; `onClick` passes a click through to that target, so the row still opens the patient.
 */
function PatientCardTags({
	tags,
	name,
	size = "md",
	openRef,
	bleed = false,
}: {
	tags: PatientCardTag[];
	name: string;
	/** On a card: the row runs through the card's side padding up to its 2px alert ring and hover border, so tags that
	 * don't fit scroll out at the card's edges, not short of them. Matches the cards' padding (15px, 11px small). */
	bleed?: boolean;
	/** The card's size: `sm` (32px) tags on the card, `xs` (24px) on the small card. */
	size?: "md" | "sm";
	/** The card's open target. A click on the row is re-sent to it with its modifier keys, so ⌘/Ctrl-click still opens
	 * a link in a new tab. */
	openRef?: React.RefObject<HTMLElement | null>;
}) {
	const small = size === "sm";
	const rowRef = React.useRef<HTMLDivElement>(null);
	const [overflowing, setOverflowing] = React.useState(false);

	// A row that scrolls must be reachable by keyboard (a tab stop); one that fits stays out of the tab order.
	React.useLayoutEffect(() => {
		const row = rowRef.current;
		if (!row) return;
		const measure = () => setOverflowing(row.scrollWidth > row.clientWidth);
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(row);
		for (const child of row.children) observer.observe(child);
		return () => observer.disconnect();
	}, [tags]);
	const dragging = useDragScroll(rowRef, overflowing);

	if (!tags.length) {
		// No tags: a line of text the height of a tag, so cards with and without tags line up.
		return <p className={cn("flex items-center text-muted-foreground", small ? "h-6 text-xs" : "h-8 text-sm")}>No tags</p>;
	}

	return (
		<div
			ref={rowRef}
			role={overflowing ? "group" : undefined}
			aria-label={overflowing ? `Tags for ${name}` : undefined}
			tabIndex={overflowing ? 0 : undefined}
			onClick={
				openRef
					? (event) =>
							openRef.current?.dispatchEvent(
								new MouseEvent("click", {
									bubbles: true,
									cancelable: true,
									ctrlKey: event.ctrlKey,
									metaKey: event.metaKey,
									shiftKey: event.shiftKey,
									altKey: event.altKey,
								}),
							)
					: undefined
			}
			className={cn(
				"relative z-10 flex gap-1.5 overflow-x-auto rounded-md scrollbar-soft outline-none focus-visible:ring-2 focus-visible:ring-ring",
				// The row scrolls sideways, so it clips whatever passes its edges: 4px of room on every side for a tag's focus
				// ring (2px, 2px out), taken back by the margin so nothing moves (Nov 10, 2026, user's call: the outline was
				// cut on keyboard focus). DESIGN.md "Flag details".
				"-m-1 p-1",
				// Through the card's side padding to its borders (Dec 7, 2026, user's call: the tags stopped short of the
				// edge), 1px short of them: the alert ring and the hover border are 2px, drawn over the 1px border, and the
				// tags must never cover them. The same padding inside the row, so at rest the first tag, and at the end of
				// the scroll the last, line up with the content. DESIGN.md "Patient census card".
				bleed && (small ? "-mx-[10px] px-[10px]" : "-mx-[14px] px-[14px]"),
				openRef && "cursor-pointer",
				// More to see: the row can be slid with the mouse. It keeps the pointer on hover (Nov 5, 2026, user's call); the
				// grabbing hand shows only while sliding.
				overflowing && "select-none",
				// The scrollbar sits under the tags, not over them (Nov 5, 2026, user's call): 8px of room below them, taken back
				// from the space under the row so the card keeps its height. It holds the focus ring's 4px too.
				overflowing && "-mb-2 pb-2",
				dragging && "cursor-grabbing [&_*]:cursor-grabbing",
			)}
		>
			{/* One popover open at a time, and once one is open the mouse swaps between them (TagsPopoverGroup). */}
			<TagsPopoverGroup>
				{orderPatientCardTags(tags).map((tag) => {
					const Icon = patientCardFlagIcon(tag.label);
					const icon = Icon ? <Icon aria-hidden='true' /> : undefined;
					return tag.details ? (
						<TagsPopover
							key={tag.label}
							label={tag.label}
							icon={icon}
							variant={tag.variant}
							details={tag.details}
							size={small ? "xs" : "sm"}
						/>
					) : (
						<Badge key={tag.label} variant={tag.variant ?? "outline"} size={small ? "xs" : "sm"} className='shrink-0'>
							{icon}
							{tag.label}
						</Badge>
					);
				})}
			</TagsPopoverGroup>
		</div>
	);
}

/**
 * A patient's identity, location, top alert, acuity and vitals in a census or monitoring grid. With `onOpen` or
 * `href` the whole card opens the patient and lifts on hover. When the card should show the live bedside monitor
 * (waveforms, numbers, alarm limits), use PatientMonitoringCard. For the census as a narrow list in a side panel, to
 * jump between patients, use CensusList.
 *
 * Figma: [intercept.ds › patient-card](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1058-2360)
 */
function PatientCensusCard({
	variant = "compact",
	size = "md",
	lastName,
	firstName,
	mrn,
	sex,
	age,
	hospital,
	unit,
	room,
	bed,
	source,
	alert,
	acuity,
	trajectory,
	vitals = [],
	tags,
	photo,
	initials,
	tone,
	onOpen,
	href,
	onOpenAlert,
	alertRing: showAlertRing = true,
	moreActions = [],
	onMoreActions: _onMoreActions,
	children,
	className,
	onClickCapture,
	onPointerEnter,
	onPointerLeave,
	onFocus,
	onBlur,
	...props
}: PatientCensusCardProps) {
	const { prefersReducedMotion, resolve } = useMotionPreference();
	const interactive = Boolean(onOpen || href);
	const small = size === "sm";
	const alertRing = usePatientCardAlertRing({ alert, interactive, show: showAlertRing });
	const compact = variant === "compact";
	const name = `${lastName}, ${firstName}`;
	const identity = patientCardIdentity({ mrn, sex, age });
	const roomAndBed = room && bed ? `${room} - ${bed}` : (room ?? bed);
	const placeInHospital = [unit, roomAndBed].filter(Boolean).join(" · ");
	// The "…" menu shows while the pointer is on the card, keyboard focus is in it or its menu is open.
	const actionsReveal = usePatientCardActionsReveal({ onPointerEnter, onPointerLeave, onFocus, onBlur });

	// The name is the card's one open control. Its ::after covers the card, so a click anywhere opens the patient.
	const openTargetClassName = patientCardOpenTargetClassName;
	const openRef = React.useRef<HTMLAnchorElement & HTMLButtonElement>(null);
	const nameContent = href ? (
		<a
			ref={openRef}
			href={href}
			// With `onOpen` too, a plain click opens the patient in place, Cmd/Ctrl+click in a new tab.
			onClick={onOpen ? (event) => handleLinkClick(event, href, onOpen) : undefined}
			className={openTargetClassName}
		>
			{name}
		</a>
	) : onOpen ? (
		<button ref={openRef} type='button' onClick={onOpen} className={cn("text-left", openTargetClassName)}>
			{name}
		</button>
	) : (
		name
	);

	return (
		<motion.article
			data-slot='patient-census-card'
			data-variant={variant}
			data-size={size}
			whileHover={interactive && !prefersReducedMotion ? liftPattern.whileHover : undefined}
			transition={liftPattern.transition}
			className={cn(
				// 15px padding + the 1px border: content sits 16px in, as in Figma, where the stroke is drawn inside. Sections
				// are 16px apart on the compact card, 12px on the expanded one; the name and the location are a section of their
				// own, 8px apart. `min-w-0`, so in a flex or grid cell the card can be narrower than its one-line location, and
				// the hospital truncates instead.
				"group/card relative isolate flex min-w-0 flex-col rounded-card border border-border-defined bg-card p-[15px] text-card-foreground shadow-sm transition-[border-color,box-shadow] duration-160 ease-in-out",
				compact ? "gap-4" : "gap-3",
				// The small card: 12px in (11px + the border) and 8px between sections, as PatientMonitoringCard `sm`.
				small && "gap-2 p-[11px]",
				// Hover (interactive cards only): a 2px `foreground` border (the alert ring hides meanwhile) and `shadow-lg`.
				// The padding drops by 1px so content stays put.
				interactive && patientCardInteractiveClassName,
				interactive && small && "hover:p-[10px]",
				className,
			)}
			// Capture, so any click on the card counts: the open target, the "…" button or the card itself.
			onClickCapture={(event) => {
				alertRing.markSeen();
				onClickCapture?.(event);
			}}
			{...actionsReveal.handlers}
			{...props}
		>
			{alertRing.ring}
			{/* Name and location, 8px apart: one section of the card. */}
			<div className='flex flex-col gap-2'>
				{/* 8px between its parts, as margins, not the row's gap, so the hidden "…" slot adds no space. */}
				<div className='flex items-start'>
					{/* Centered on the name and identity. Decorative: the name beside it says who it is. Above Avatar's sizes at
					    44px, so its size is set here; the initials keep Avatar's proportion (11px at 32px). Avatar is positioned,
					    so it would paint over the card's open target; clicks pass through it instead. */}
					{photo || initials ? (
						<Avatar aria-hidden='true' className={cn("pointer-events-none mr-2 self-center", small ? "size-8" : "size-11")}>
							{photo ? <AvatarImage src={photo} alt='' /> : null}
							<AvatarFallback tone={tone} className={small ? "text-[11px]" : "text-[15px]"}>
								{initials}
							</AvatarFallback>
						</Avatar>
					) : null}
					<div className='flex min-w-0 flex-1 flex-col'>
						{/* The name stays on one line and truncates, full name in `title` (screen readers get it whole); the identity
						    line wraps. The open target is a block, so it truncates too (`max-w-full`: a button shrinks to fit). */}
						<h3
							title={name}
							className={cn(
								"-mb-0.5 truncate font-bold text-foreground [&>*]:max-w-full [&>*]:truncate",
								small ? "text-base" : "text-xl",
							)}
						>
							{nameContent}
						</h3>
						{identity ? (
							<p className={cn("break-words text-muted-foreground", small ? "text-xs" : "text-sm")}>{identity}</p>
						) : null}
					</div>
					{/* The alert badge: the bell in the severity's color, with the count from 2 alerts. It fades in when an alert
					    appears and out when it's removed (Dismiss); a "Resolved" badge fades slowly (`resolvedFadeTransition`), so
					    it's seen leaving after its card has moved. A severity change recolors it in place. */}
					<AnimatePresence initial={false}>
						{alert ? (
							<motion.div
								key='alert'
								variants={{
									initial: { opacity: 0 },
									animate: { opacity: 1, transition: resolve(standardTransition) },
									exit:
										alert.variant === "resolved"
											? { opacity: 0, transition: resolve(resolvedFadeTransition) }
											: prefersReducedMotion
												? { opacity: 0 }
												: dismissVariants.exit,
								}}
								initial='initial'
								animate='animate'
								exit='exit'
								className='ml-2 flex'
							>
								{onOpenAlert ? (
									// Raised above the open target. On hover a 32% gray-700 layer darkens the fill under the icon and count
									// (the badge is isolated, so the layer's negative z-index stays inside it), as on the monitoring card's
									// alert bar.
									<motion.button
										type='button'
										onClick={onOpenAlert}
										className='group/alert relative z-10 flex cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
										{...(prefersReducedMotion ? {} : pressPattern)}
									>
										<span className='sr-only'>Open alert: </span>
										<PatientCardAlert
											variant={alert.variant}
											count={alert.count}
											iconOnly
											className='relative isolate before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-full before:bg-(--gray-700)/32 before:opacity-0 before:transition-opacity group-hover/alert:before:opacity-100'
										>
											{alert.label}
										</PatientCardAlert>
									</motion.button>
								) : (
									<PatientCardAlert variant={alert.variant} count={alert.count} iconOnly>
										{alert.label}
									</PatientCardAlert>
								)}
							</motion.div>
						) : null}
					</AnimatePresence>
					{moreActions.length ? (
						<PatientCardMoreActions
							actions={moreActions}
							name={name}
							active={actionsReveal.active}
							onMenuOpenChange={actionsReveal.onMenuOpenChange}
						/>
					) : null}
				</div>

				{/* The location, then the score and its change, 4px apart. */}
				{hospital || placeInHospital || acuity || trajectory ? (
					<div className='flex flex-col gap-1'>
						{hospital || placeInHospital ? (
							<p className={cn("flex items-center gap-1 font-medium text-foreground", small ? "text-xs" : "text-sm")}>
								<MapPinIcon aria-hidden='true' className='size-4 shrink-0 text-icon-muted' />
								{/* Only the hospital truncates; unit, room and bed always stay visible. The full name is in `title`. */}
								<span className='flex min-w-0 flex-1'>
									{hospital ? (
										<span title={hospital} className='min-w-0 truncate'>
											{hospital}
										</span>
									) : null}
									{placeInHospital ? (
										<span className='shrink-0 whitespace-pre'>{hospital ? ` · ${placeInHospital}` : placeInHospital}</span>
									) : null}
								</span>
								{source ? <PatientCardSource source={source} /> : null}
							</p>
						) : null}
						{acuity || trajectory ? <PatientCardScore acuity={acuity} trajectory={trajectory} size={size} /> : null}
					</div>
				) : null}
			</div>

			{children ? <div className={cn("flex flex-col gap-1", small ? "text-xs" : "text-sm")}>{children}</div> : null}

			{!compact && vitals.length > 0 ? (
				<div className='flex gap-2 border-y border-border-muted px-2 py-1.5'>
					{vitals.map((vital) => (
						<PatientCardMetric key={vital.label} {...toMetric(vital)} size={size} className='flex-1' />
					))}
				</div>
			) : null}

			{/* An empty list keeps the row ("No tags"), so every card in a row or column is the same height (Oct 30, 2026,
			    user's call); without `tags`, no row (Nov 18, 2026: Patients' cards). */}
			{/* Pinned to the card's bottom (`mt-auto` takes the spare height), so when a grid row stretches the cards to the
			    tallest one, every tag row lines up along the bottom. On a wrapper: the row's own `-m-1` (its focus ring's room)
			    must keep its top margin. */}
			{tags ? (
				<div className='mt-auto'>
					<PatientCardTags tags={tags} name={name} size={size} openRef={interactive ? openRef : undefined} bleed />
				</div>
			) : null}
		</motion.article>
	);
}

/** @deprecated Renamed to `PatientCensusCard` (Nov 2, 2026). */
const PatientCard = PatientCensusCard;
/** @deprecated Renamed to `PatientCensusCardProps` (Nov 2, 2026). */
type PatientCardProps = PatientCensusCardProps;

export {
	PatientCard,
	PatientCensusCard,
	PatientCardAlert,
	PatientCardMetric,
	PatientCardScore,
	PatientCardSource,
	PatientCardTags,
	acuityLevels as patientCardAcuityLevels,
	patientCardIdentity,
	orderPatientCardTags,
	patientCardFlagIcon,
	patientCardLeadingFlags,
	scoreChangeSummary,
	patientCardAlertVariants,
	patientCardMetricVariants,
	scoreTrendClassName,
	scoreTrendVariant,
	type PatientCardAlertProps,
	type PatientCardAcuityLevel,
	type PatientCardAlertStatus,
	type PatientCardAlertVariant,
	type PatientCardMetricProps,
	type PatientCardProps,
	type PatientCensusCardProps,
	type PatientCardLeadingFlag,
	type PatientCardTag,
	type PatientCardTagDetails,
	type PatientCardVital,
};
