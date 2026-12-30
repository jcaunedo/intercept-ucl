import * as React from "react";
import { ChevronRightIcon } from "lucide-react";

import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { Counter } from "@/components/data-display/counter";
import type { TableSortDirection } from "@/components/data-display/table";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/navigation/breadcrumb";
import { Tabs, TabsList, TabsTrigger } from "@/components/navigation/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { Typography } from "@/components/typography/typography";
import { cn } from "@/lib/utils";

import { useLocationState } from "../location-state";
import type { RequestsHospital } from "../marketplace/requests/requests-parts";
import { StatusBadgeTooltip } from "../shared/status-badge-tooltip";
import { openShiftToneClassName, uncoveredShiftBadgeClassName } from "../shared/uncovered-shift";
import type { Connection, CoverageStatus, Eligibility, FeedState } from "./administration-data";

// What Administration's pages share (PRD System Administration): the hospital bar, the title, a page opened from a list,
// and the words and colors of each state, so one state reads the same on every page (SYA-004).

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/* -------------------------------------------------------------------------- */
/* States: their words and colors                                             */
/* -------------------------------------------------------------------------- */

type StatusWords = { label: string; variant: BadgeProps["variant"]; meaning: string; dashed?: boolean; className?: string };

/** Nobody on the shift is dashed, as an open or unfilled one is everywhere (`uncovered-shift.ts`). */
const coverageWords: Record<CoverageStatus, StatusWords> = {
	covered: { label: "Covered", variant: "green", meaning: "A clinician who can work it is on this shift." },
	"not-eligible": { label: "Not eligible", variant: "amber", meaning: "The clinician scheduled can’t work this shift." },
	posted: {
		label: "Posted, not covered",
		variant: "blue",
		className: openShiftToneClassName,
		dashed: true,
		meaning: "On the Marketplace. The shift stays uncovered until a clinician books it.",
	},
	gap: { label: "Gap", variant: "red", dashed: true, meaning: "Nobody is on this shift, and it isn’t on the Marketplace." },
	uncovered: { label: "Not covered", variant: "red", dashed: true, meaning: "The shift started with nobody on it." },
};

const connectionWords: Record<Connection, StatusWords> = {
	live: { label: "Live", variant: "green", meaning: "Every connected feed is up to date." },
	delayed: { label: "Delayed", variant: "amber", meaning: "Data is arriving late, or part of it stopped." },
	offline: { label: "Offline", variant: "red", meaning: "Nothing is arriving from this hospital." },
};

const feedWords: Record<FeedState, StatusWords> = {
	current: { label: "Up to date", variant: "green", meaning: "Arriving as expected." },
	delayed: { label: "Delayed", variant: "amber", meaning: "Nothing new for longer than usual." },
	unavailable: { label: "Unavailable", variant: "red", meaning: "Nothing is arriving." },
	off: { label: "Off", variant: "secondary", meaning: "The hospital turned it off. This isn’t a fault." },
	"not-connected": { label: "Not connected", variant: "secondary", meaning: "The hospital doesn’t send this feed. This isn’t a fault." },
};

const eligibilityVariants: Record<Eligibility["state"], BadgeProps["variant"]> = {
	eligible: "green",
	expiring: "amber",
	"not-eligible": "secondary",
	onboarding: "blue",
};

/** Eligibility's order when a table sorts by it: where they can work first, then why they can't. */
const eligibilityOrder: Eligibility["state"][] = ["eligible", "expiring", "not-eligible", "onboarding"];
const eligibilitySortKey = ({ state, label }: Eligibility) => [eligibilityOrder.indexOf(state), label];

/** A state's badge, its meaning in a tooltip and read with it. */
function StatusBadge({ words, lines }: { words: StatusWords; lines?: string[] }) {
	return (
		<StatusBadgeTooltip lines={lines ?? [words.meaning]}>
			<Badge variant={words.variant} size='xs' className={cn(words.dashed && uncoveredShiftBadgeClassName, words.className)}>
				{words.label}
			</Badge>
		</StatusBadgeTooltip>
	);
}

/** Whether a provider can work at a hospital, the reason in its tooltip. */
const EligibilityBadge = ({ eligibility }: { eligibility: Eligibility }) => (
	<StatusBadgeTooltip lines={[`${eligibility.reason}.`]}>
		<Badge variant={eligibilityVariants[eligibility.state]} size='xs'>
			{eligibility.label}
		</Badge>
	</StatusBadgeTooltip>
);

/* -------------------------------------------------------------------------- */
/* The page                                                                   */
/* -------------------------------------------------------------------------- */

/** All hospitals, then one tab each in alphabetical order, as the Marketplace's hospital bar. `count` is what needs work there. */
function HospitalTabs({
	hospitals,
	value,
	onValueChange,
	count,
	countText,
}: {
	hospitals: Pick<RequestsHospital, "id" | "name">[];
	value: string;
	onValueChange: (value: string) => void;
	/** For a hospital's id, or "all". */
	count?: (hospitalId: string) => number;
	countText?: (count: number) => string;
}) {
	const tab = (id: string, name: string) => {
		const total = count?.(id) ?? 0;
		return (
			<TabsTrigger key={id} value={id} aria-label={total && countText ? `${name}, ${countText(total)}` : name}>
				{name}
				{total ? (
					<Tooltip>
						{/* TooltipTrigger's own `data-slot` would replace the counter's, which TabsTrigger needs. */}
						<TooltipTrigger asChild>
							<Counter
								data-slot='counter'
								aria-hidden
								// Needs attention, not urgent (Left Nav Spec's coverage gaps): High's orange.
								variant={value === id ? "high" : "high-muted"}
								count={total}
								className='transition-colors'
							/>
						</TooltipTrigger>
						<TooltipContent side='top'>{countText?.(total)}</TooltipContent>
					</Tooltip>
				) : null}
			</TabsTrigger>
		);
	};
	return (
		<div className='flex items-center border-b border-border pr-6 pl-4'>
			<TooltipProvider disableHoverableContent>
				<Tabs
					value={value}
					onValueChange={onValueChange}
					className='-mb-px min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
				>
					<TabsList variant='line' size='lg' aria-label='Hospital'>
						{tab("all", "All hospitals")}
						{[...hospitals].sort((a, b) => a.name.localeCompare(b.name)).map((hospital) => tab(hospital.id, hospital.name))}
					</TabsList>
				</Tabs>
			</TooltipProvider>
		</div>
	);
}

/** The page's summary: what it holds, bold, then what needs attention. */
function PageTitle({ children, rest, ...props }: { children: React.ReactNode; rest?: React.ReactNode } & Pick<React.ComponentProps<"h1">, "ref" | "tabIndex">) {
	return (
		<Typography as='h1' size='2xl' weight='regular' aria-live='polite' className='outline-none' {...props}>
			<span className='font-bold'>{children}</span>
			{rest ? <> · {rest}</> : null}
		</Typography>
	);
}

/** "Hospitals › Sidney Regional", over the title of a page opened from a list; the list comes back as it was. */
function RecordBreadcrumb({ list, current, onBack }: { list: string; current: string; onBack: () => void }) {
	return (
		<Breadcrumb className='-mb-4'>
			<BreadcrumbList>
				<BreadcrumbItem>
					<BreadcrumbLink asChild>
						<button type='button' onClick={onBack}>
							{list}
						</button>
					</BreadcrumbLink>
				</BreadcrumbItem>
				<BreadcrumbSeparator />
				<BreadcrumbItem>
					<BreadcrumbPage>{current}</BreadcrumbPage>
				</BreadcrumbItem>
			</BreadcrumbList>
		</Breadcrumb>
	);
}

/** What names a table's row and opens it: the keyboard's way in, while the whole row takes a click. */
function RowOpener({ onOpen, record, children, className }: { onOpen: () => void; /** The id it opens, so Back finds it (`useRecord`). */ record?: string; children: React.ReactNode; className?: string }) {
	return (
		<button
			type='button'
			data-record={record}
			onClick={(event) => {
				event.stopPropagation();
				onOpen();
			}}
			className={cn("max-w-full rounded-sm text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring", className)}
		>
			{children}
		</button>
	);
}

/**
 * What a page has open in its own place (`record` in the address): a provider, a hospital. Opening one moves the focus to
 * its title, and closing it back to the row it came from, both gone with what they replaced.
 */
function useRecord(isKnown: (id: string) => boolean) {
	const [id, setId] = useLocationState<string>("record", "", (value) => (isKnown(value) ? value : undefined));
	const titleRef = React.useRef<HTMLHeadingElement>(null);
	const listRef = React.useRef<HTMLDivElement>(null);
	const from = React.useRef<string | null>(null);
	React.useEffect(() => {
		// Not on the first render: a page opened from a link keeps the focus where it was.
		if (from.current === null || from.current === id) return;
		if (id) titleRef.current?.focus();
		else listRef.current?.querySelector<HTMLElement>(`[data-record='${CSS.escape(from.current)}']`)?.focus();
		from.current = null;
	}, [id]);
	const open = (next: string) => {
		from.current = id;
		setId(next);
	};
	return { id, open, close: () => open(""), titleRef, listRef };
}

/** One line of a card that leads somewhere: what, why, and an arrow. */
function DrillRow({ icon, title, detail, onOpen }: { icon?: React.ReactNode; title: React.ReactNode; detail?: React.ReactNode; onOpen: () => void }) {
	return (
		<li>
			<button
				type='button'
				onClick={onOpen}
				className='group/drill flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4 [&_svg]:shrink-0'
			>
				{icon}
				<span className='flex min-w-0 flex-1 flex-col gap-0.5'>
					<span className='text-sm font-medium text-foreground'>{title}</span>
					{detail ? <span className='text-xs text-muted-foreground'>{detail}</span> : null}
				</span>
				<ChevronRightIcon aria-hidden='true' className='text-icon-subtle group-hover/drill:text-icon' />
			</button>
		</li>
	);
}

/** "Thu, Dec 31" on the hospital's clock. */
const shiftDay = (at: string, timeZone: string) =>
	new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone }).format(new Date(at));

/** "7:00 PM – 7:00 AM MT" on the hospital's clock. */
function shiftHours(start: string, end: string, timeZone: string) {
	const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone });
	const zone =
		new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "shortGeneric" })
			.formatToParts(new Date(start))
			.find((part) => part.type === "timeZoneName")?.value ?? "";
	return `${clock.format(new Date(start))} – ${clock.format(new Date(end))} ${zone}`;
}

export {
	connectionWords,
	coverageWords,
	DrillRow,
	EligibilityBadge,
	eligibilitySortKey,
	feedWords,
	HospitalTabs,
	PageTitle,
	plural,
	RecordBreadcrumb,
	RowOpener,
	shiftDay,
	shiftHours,
	StatusBadge,
	useRecord,
	type StatusWords,
};
