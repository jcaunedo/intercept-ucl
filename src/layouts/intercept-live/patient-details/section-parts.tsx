import * as React from "react";

import type { BadgeProps } from "@/components/data-display/badge";
import { formatRelativeDate } from "@/lib/relative-date";

// Helpers every Patient details section shares, so the Overview and the other tabs read as one page: how times and
// freshness are written, a group without a card, a row's time, a due chip. Every value says where it's from and how old
// it is (PRD PDP-120). The sections' cards and their parts are UCL components: SectionCard, OverviewCard (with its list,
// links and source line), NoData (a section without data says so, PDP-121), Detail and SourceLabel.

/**
 * An order's status badge, as the record system names the status ("Active", "Collected", "Scheduled", "Pending"): the
 * Orders tab's orders and the Care Plan tab's investigations. Any other status is `secondary`.
 */
const orderStatusVariants: Record<string, BadgeProps["variant"]> = {
	Active: "green",
	Collected: "blue",
	Scheduled: "secondary",
	Pending: "yellow",
};

/** "8:10 AM" in the user's locale. */
const formatTime = (iso: string) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** "Oct 26, 9:02 AM" in the user's locale, for anything older than today. */
const formatDateTime = (iso: string) =>
	new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/**
 * A time when it's within the last 12 hours ("2:14 PM"), a date and time for anything older ("Nov 18, 8:10 AM") or before
 * the first client render. Every tab writes a past time this way, so a multi-day stay never shows a bare time.
 */
function formatWhen(iso: string, now: number | null) {
	return now !== null && now - Date.parse(iso) < 12 * 3_600_000 ? formatTime(iso) : formatDateTime(iso);
}

/** "Ventilator · 2 min ago": a value's source and age, or just the source before the first client render. */
function freshness(source: string, at: string, now: number | null) {
	return now === null ? source : `${source} · ${formatRelativeDate(at, now).label.toLowerCase()}`;
}

/** "2 h 21 min ago", "21 min ago", "just now". */
function formatElapsed(from: string, now: number) {
	const minutes = Math.max(0, Math.floor((now - Date.parse(from)) / 60_000));
	if (minutes < 1) return "just now";
	const hours = Math.floor(minutes / 60);
	return `${hours ? `${hours} h ` : ""}${minutes % 60 || !hours ? `${minutes % 60} min ` : ""}ago`;
}

/**
 * A section's group without a card (Nov 13, 2026, user's call: tables without containers): its heading, a note at the
 * right (e.g. the source), then its content, usually a UCL Table.
 */
function SectionGroup({ title, meta, children }: { title: string; meta?: React.ReactNode; children: React.ReactNode }) {
	const headingId = React.useId();
	return (
		<section aria-labelledby={headingId} className='flex min-w-0 flex-col gap-3'>
			<div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-1'>
				<h2 id={headingId} className='text-base font-semibold text-foreground'>
					{title}
				</h2>
				{meta ? <p className='flex items-center gap-1.5 text-xs text-muted-foreground'>{meta}</p> : null}
			</div>
			{children}
		</section>
	);
}

/** The latest of the timestamps, for a section's freshness. */
const latest = (times: (string | undefined)[]) =>
	times.reduce<string | undefined>((last, time) => (time && (!last || time > last) ? time : last), undefined);

/** "45 min", "2 h 39 min", "5 h". */
function formatSpan(minutes: number) {
	const hours = Math.floor(minutes / 60);
	const rest = minutes % 60;
	if (!hours) return `${rest} min`;
	return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** A time at the right of a row: "Given 2:53 PM", "Just now". */
function RowTime({ children }: { children: React.ReactNode }) {
	return <span className='text-xs text-muted-foreground'>{children}</span>;
}

/** When something is due, as a chip: overdue in red, within the hour in amber, later in grey. */
function dueChip(at: string, now: number): { label: string; variant: BadgeProps["variant"] } {
	const minutes = Math.round((Date.parse(at) - now) / 60_000);
	if (minutes < 0) return { label: `Overdue ${formatSpan(-minutes)}`, variant: "red" };
	if (minutes < 1) return { label: "Due now", variant: "amber" };
	if (minutes <= 60) return { label: `In ${formatSpan(minutes)}`, variant: "amber" };
	return { label: `In ${formatSpan(minutes)}`, variant: "secondary" };
}

export {
	orderStatusVariants,
	dueChip,
	formatDateTime,
	formatElapsed,
	formatSpan,
	formatTime,
	formatWhen,
	freshness,
	latest,
	RowTime,
	SectionGroup,
};

