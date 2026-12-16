import * as React from "react";
import {
	BellRingIcon,
	CheckIcon,
	ChevronDownIcon,
	ClipboardListIcon,
	FlaskConicalIcon,
	ListTodoIcon,
	type LucideIcon,
	MessageCircleIcon,
	PillIcon,
	TriangleAlertIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/data-display/avatar";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { PatientCardAlert } from "@/components/cards/patient-census-card";
import { NoData } from "@/components/feedback/no-data";
import { expandVariants, fadeVariants, useExpandClip, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { avatarTone } from "../shared/patient-avatar";
import { usePatientTone } from "../shared/patient-tones";
import { dueChip, formatTime } from "../patient-details/section-parts";
import { isOverdue, type HandoffEvent, type HandoffItem, type HandoffItemKind, type HandoffPatient } from "./shift-handoff-data";
import type { IllnessSeverity } from "./shift-handoff-store";

// The handoff page's parts (PRD Shift handoff HND-020), shared by the outgoing and the incoming side so both read alike.

/** I-PASS's three levels, the sickest first, with what each means (HND-021). */
const illnessSeverities: { id: IllnessSeverity; label: string; description: string; variant: BadgeProps["variant"] }[] = [
	{ id: "unstable", label: "Unstable", description: "Needs someone now", variant: "red" },
	{ id: "watcher", label: "Watcher", description: "Could get worse this shift", variant: "amber" },
	{ id: "stable", label: "Stable", description: "Nothing expected", variant: "green" },
];
const illnessSeverityOf = (id?: IllnessSeverity) => illnessSeverities.find((item) => item.id === id);

const itemIcons: Record<HandoffItemKind, LucideIcon> = {
	alert: BellRingIcon,
	concern: TriangleAlertIcon,
	bundle: ListTodoIcon,
	action: ClipboardListIcon,
	task: ListTodoIcon,
	result: FlaskConicalIcon,
	order: PillIcon,
	message: MessageCircleIcon,
};
const severityText: Record<NonNullable<HandoffItem["severity"]>, string> = {
	critical: "text-severity-critical",
	high: "text-severity-high",
	medium: "text-severity-medium",
	low: "text-severity-low",
};
const severityWords: Record<NonNullable<HandoffItem["severity"]>, string> = {
	critical: "Critical alert",
	high: "High alert",
	medium: "Medium alert",
	low: "Low alert",
};

/** A part that opens and closes in place (Expand); a fade under reduced motion. */
function Expand({ open, children }: { open: boolean; children: React.ReactNode }) {
	const { prefersReducedMotion } = useMotionPreference();
	const clip = useExpandClip();
	return (
		<AnimatePresence initial={false}>
			{open ? (
				<motion.div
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

/** "3 open items", "3 open items, 1 overdue". */
function itemsLabel(items: HandoffItem[], now: number) {
	if (!items.length) return { text: "Nothing open", overdue: 0 };
	return {
		text: `${items.length} open ${items.length === 1 ? "item" : "items"}`,
		overdue: items.filter((item) => isOverdue(item, now)).length,
	};
}

type PatientRowProps = {
	/** The row's button. */
	ref?: React.Ref<HTMLButtonElement>;
	patient: HandoffPatient;
	now: number;
	open: boolean;
	onToggle: () => void;
	/** Set by the outgoing clinician; without it the row says what's missing (`pending`). */
	severity?: IllnessSeverity;
	/** What the row waits for: "To review" (outgoing), "Not opened" (incoming). None once it's done. */
	pending?: string;
	/** The incoming clinician opened it: a check in place of `pending`. */
	opened?: boolean;
	/** How many items came after the handoff was sent. */
	newItems?: number;
	children: React.ReactNode;
};

/**
 * One patient: a row that says who, how sick and how much is open, so the list scans closed, and opens to their parts.
 * The whole row is the button (HND-020 §9).
 */
function PatientRow({ ref, patient, now, open, onToggle, severity, pending, opened, newItems = 0, children }: PatientRowProps) {
	const contentId = React.useId();
	const toneOf = usePatientTone();
	const level = illnessSeverityOf(severity);
	const items = itemsLabel(patient.items, now);
	return (
		<li
			data-slot='handoff-patient'
			data-patient={patient.id}
			className={cn(
				"rounded-card border border-border bg-background transition-shadow duration-300 motion-reduce:transition-none",
				open && "shadow-sm",
			)}
		>
			<h3>
				<button
					ref={ref}
					type='button'
					aria-expanded={open}
					aria-controls={contentId}
					aria-label={[
						patient.fullName,
						patient.severity && severityWords[patient.severity],
						items.overdue ? `${items.text}, ${items.overdue} overdue` : items.text,
						newItems ? `${newItems} new since sent` : undefined,
						level?.label,
						pending,
						opened ? "Opened" : undefined,
					]
						.filter(Boolean)
						.join(", ")}
					onClick={onToggle}
					className={cn(
						"group/handoff-row flex w-full scroll-mt-24 items-center gap-3 rounded-card p-4 text-left outline-none transition-colors duration-160 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none",
						open && "rounded-b-none",
					)}
				>
					<Avatar size='lg'>
						{patient.photo ? <AvatarImage src={patient.photo} alt='' /> : null}
						<AvatarFallback tone={toneOf(patient.id, avatarTone(patient.id))}>{patient.initials}</AvatarFallback>
					</Avatar>
					<span className='flex min-w-0 flex-1 flex-col'>
						<span className='truncate text-base font-semibold text-foreground'>
							{patient.name}
							{patient.demographics ? <span className='font-normal text-muted-foreground'> · {patient.demographics}</span> : null}
						</span>
						<span className='truncate text-sm text-muted-foreground'>{patient.location}</span>
					</span>
					<span className='flex shrink-0 items-center gap-3'>
						{newItems ? (
							<Badge variant='blue' size='xs'>
								{newItems} new
							</Badge>
						) : null}
						<span className='hidden text-sm text-muted-foreground sm:block'>
							{items.text}
							{items.overdue ? <span className='font-medium text-severity-critical'> · {items.overdue} overdue</span> : null}
						</span>
						{patient.severity ? <PatientCardAlert variant={patient.severity} iconOnly /> : null}
						{level ? (
							<Badge variant={level.variant} size='xs'>
								{level.label}
							</Badge>
						) : null}
						{pending ? (
							<Badge variant='outline' size='xs'>
								{pending}
							</Badge>
						) : null}
						{opened ? <CheckIcon aria-hidden='true' className='size-4 text-success' /> : null}
						<ChevronDownIcon
							aria-hidden='true'
							className={cn(
								"size-4 text-icon-subtle transition-[rotate,color] duration-300 group-hover/handoff-row:text-icon motion-reduce:transition-none",
								open && "rotate-180",
							)}
						/>
					</span>
				</button>
			</h3>
			<div id={contentId}>
				<Expand open={open}>
					<div className='flex flex-col gap-6 border-t border-border px-4 pt-5 pb-4 sm:pl-[4.25rem]'>{children}</div>
				</Expand>
			</div>
		</li>
	);
}

/** A titled part of a patient: "What to watch". */
function PatientPart({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
	return (
		<section aria-label={title} className='flex flex-col gap-2'>
			<div className='flex items-baseline justify-between gap-3'>
				<h4 className='text-sm font-semibold text-foreground'>{title}</h4>
				{aside}
			</div>
			{children}
		</section>
	);
}

/** The open work, overdue first. `isNew` marks what came in after the handoff was sent. */
function OpenItems({ items, now, isNew }: { items: HandoffItem[]; now: number; isNew?: (item: HandoffItem) => boolean }) {
	if (!items.length) return <NoData>Nothing open</NoData>;
	return (
		<ul className='flex flex-col gap-2.5'>
			{items.map((item) => {
				const Icon = itemIcons[item.kind];
				const due = item.dueAt ? dueChip(item.dueAt, now) : undefined;
				return (
					<li key={item.id} className='flex items-start gap-2.5'>
						<span className='flex h-6 shrink-0 items-center'>
							<Icon aria-hidden='true' className={cn("size-4", item.severity ? severityText[item.severity] : "text-icon-muted")} />
						</span>
						<div className='flex min-w-0 flex-col'>
							<p className='flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-foreground'>
								{item.title}
								{item.severity ? <span className='sr-only'>, {severityWords[item.severity]}</span> : null}
								{due ? (
									<Badge variant={due.variant} size='xs'>
										{due.label}
									</Badge>
								) : null}
								{isNew?.(item) ? (
									<Badge variant='blue' size='xs'>
										New since sent
									</Badge>
								) : null}
							</p>
							{item.detail ? <p className='text-sm text-muted-foreground'>{item.detail}</p> : null}
						</div>
					</li>
				);
			})}
		</ul>
	);
}

/** Past this many, the shift's events wait behind Show all. */
const EVENTS_SHOWN = 4;

/** What happened this shift, the latest first. */
function ShiftEvents({ events }: { events: HandoffEvent[] }) {
	const [all, setAll] = React.useState(false);
	if (!events.length) return <NoData>No events this shift</NoData>;
	const line = (event: HandoffEvent) => (
		<li key={event.id} className='flex items-start gap-3 text-sm'>
			<time dateTime={event.at} className='w-16 shrink-0 text-muted-foreground tabular-nums'>
				{formatTime(event.at)}
			</time>
			<span className='min-w-0 text-foreground'>
				{event.title}
				{event.detail ? <span className='text-muted-foreground'> · {event.detail}</span> : null}
			</span>
		</li>
	);
	return (
		<div className='flex flex-col items-start'>
			<ul className='flex flex-col gap-1.5'>{events.slice(0, EVENTS_SHOWN).map(line)}</ul>
			<Expand open={all}>
				<ul className='flex flex-col gap-1.5 pt-1.5'>{events.slice(EVENTS_SHOWN).map(line)}</ul>
			</Expand>
			{events.length > EVENTS_SHOWN ? (
				<Button variant='link' size='sm' aria-expanded={all} onClick={() => setAll(!all)}>
					{all ? "Show fewer" : `Show all ${events.length}`}
				</Button>
			) : null}
		</div>
	);
}

export { Expand, illnessSeverities, illnessSeverityOf, OpenItems, PatientPart, PatientRow, ShiftEvents };
