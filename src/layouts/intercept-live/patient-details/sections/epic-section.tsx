import { CheckIcon, TriangleAlertIcon } from "lucide-react";

import { OverviewCard, OverviewCardLink, OverviewCardList, OverviewCardRow, OverviewCardSource } from "@/components/cards/overview-card";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { Detail } from "@/components/data-display/detail";
import { NoData } from "@/components/feedback/no-data";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { formatRelativeDate } from "@/lib/relative-date";
import { cn } from "@/lib/utils";

import { formatDateTime, formatWhen, freshness } from "../section-parts";

// The Epic section (PRD Patient details PDP-OD-01, PDP-121): what Intercept receives from the hospital's record for
// this patient, how fresh each part is, and what Intercept has written back. A status page, not a copy of the EMR: the
// record stays in Epic, and "Open chart in Epic" leaves for it. Copy describes what's available, never how it's
// connected (PDP-134).

/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

/** `current`: updating as the hospital records it. `delayed`: no update for longer than usual. `unavailable`: none. */
type EmrFeedState = "current" | "delayed" | "unavailable";

type EmrFeed = {
	id: string;
	/** "Admissions and transfers", "Results"… */
	label: string;
	/** What it carries, in words. */
	description: string;
	state: EmrFeedState;
	updatedAt?: string;
	/** `read`: Intercept shows it. `write`: Intercept also writes signed work back. `read-only`: shown, and the hospital doesn't allow changes from Intercept. */
	access: "read" | "write" | "read-only";
	/** A plain-words note on the feed's state or limits, e.g. why it's delayed. */
	note?: string;
};

type EmrWriteBack = {
	id: string;
	/** What was written, e.g. "Tele-ICU progress note". */
	title: string;
	author: string;
	at: string;
	status: "written" | "failed" | "waiting";
	/** For a failure: what failed and what to do. */
	detail?: string;
};

type PatientEmr = {
	/** The EMR's name, e.g. "Epic". */
	name: string;
	/** The hospital whose record it is. */
	hospital: string;
	state: "connected" | "delayed" | "unavailable";
	checkedAt: string;
	/** The hospital stay: its status, when it began, the account number and this ICU stay's ID (the Patient Header's). */
	encounter?: { status: string; admittedAt?: string; account?: string; icuStay?: string };
	feeds: EmrFeed[];
	writeBacks: EmrWriteBack[];
};

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

const feedStates: Record<EmrFeedState, { label: string; variant: BadgeProps["variant"] }> = {
	current: { label: "Up to date", variant: "green" },
	delayed: { label: "Delayed", variant: "amber" },
	unavailable: { label: "Unavailable", variant: "red" },
};

const connectionStates: Record<PatientEmr["state"], { label: string; dot: string }> = {
	connected: { label: "Connected", dot: "bg-success" },
	delayed: { label: "Some data is delayed", dot: "bg-warning" },
	unavailable: { label: "Not available right now", dot: "bg-destructive" },
};

const accessLabels: Record<EmrFeed["access"], string> = {
	read: "Read",
	write: "Read and write back",
	"read-only": "Read-only at this hospital",
};

const writeBackStatuses = {
	written: { label: "Written", variant: "green", icon: CheckIcon },
	failed: { label: "Failed", variant: "red", icon: TriangleAlertIcon },
	waiting: { label: "Waiting", variant: "secondary", icon: undefined },
} as const;

/* -------------------------------------------------------------------------- */
/* EpicSection                                                                */
/* -------------------------------------------------------------------------- */

type EpicSectionProps = {
	emr: PatientEmr;
	/** Opens the patient's chart in the EMR, where the hospital allows it. */
	onOpenChart?: () => void;
};

/**
 * The hospital record's status for this patient, on the Overview's grid and cards: the connection and encounter, each
 * feed with its freshness and access, and recent write-backs. Both lists show every row (`capped={false}`): unlike the
 * Overview's, they have no other place to be read whole.
 */
function EpicSection({ emr, onOpenChart }: EpicSectionProps) {
	const now = useCurrentMinute();
	const connection = connectionStates[emr.state];
	const delayed = emr.feeds.filter((feed) => feed.state !== "current");
	const writesBack = emr.feeds.some((feed) => feed.access === "write");

	return (
		<div className='@container'>
			{/* The Overview's grid (`patient-overview.tsx`): two columns, three when wide. */}
			<div className='grid gap-4 @min-[50rem]:grid-cols-2 @min-[80rem]:grid-cols-3'>
				<OverviewCard
					title={`${emr.name} at ${emr.hospital}`}
					actions={onOpenChart ? <OverviewCardLink onClick={onOpenChart}>Open chart in {emr.name}</OverviewCardLink> : undefined}
					footer={
						<OverviewCardSource>
							{emr.name}
							{now !== null ? ` · checked ${formatRelativeDate(emr.checkedAt, now).label.toLowerCase()}` : null}
						</OverviewCardSource>
					}
				>
					<div className='flex flex-col gap-3'>
						{/* The state in words beside its dot, never color alone. */}
						<p className='flex items-center gap-2 text-base font-semibold text-foreground'>
							<span aria-hidden='true' className={cn("size-2 shrink-0 rounded-full", connection.dot)} />
							{connection.label}
						</p>
						<p className='text-sm text-foreground'>
							{emr.name} is the record of care. Intercept shows part of it in Timeline, Labs, Chart, Medications, Orders and Notes
							{writesBack ? ", and writes signed Intercept notes back to it." : "."}
							{delayed.length ? ` Behind right now: ${delayed.map((feed) => feed.label.toLowerCase()).join(", ")}.` : null}
						</p>
						{emr.encounter ? (
							<dl className='flex flex-col gap-3'>
								<Detail label='Encounter'>{emr.encounter.status}</Detail>
								{emr.encounter.admittedAt ? <Detail label='Admitted'>{formatDateTime(emr.encounter.admittedAt)}</Detail> : null}
								{emr.encounter.account ? <Detail label='Account'>{emr.encounter.account}</Detail> : null}
								{emr.encounter.icuStay ? <Detail label='ICU stay'>{emr.encounter.icuStay}</Detail> : null}
							</dl>
						) : null}
					</div>
				</OverviewCard>

				<OverviewCard title='What Intercept receives'>
					{emr.feeds.length ? (
						<OverviewCardList capped={false}>
							{emr.feeds.map((feed) => {
								const state = feedStates[feed.state];
								return (
									<OverviewCardRow
										key={feed.id}
										title={feed.label}
										detail={feed.description}
										aside={
											<Badge variant={state.variant} size='xs'>
												{state.label}
											</Badge>
										}
									>
										<span className='text-sm text-muted-foreground'>
											{[
												feed.updatedAt && now !== null
													? `Updated ${formatRelativeDate(feed.updatedAt, now).label.toLowerCase()}`
													: undefined,
												accessLabels[feed.access],
											]
												.filter(Boolean)
												.join(" · ")}
										</span>
										{feed.note ? <span className='text-sm text-foreground'>{feed.note}</span> : null}
									</OverviewCardRow>
								);
							})}
						</OverviewCardList>
					) : (
						<NoData>Nothing from {emr.name} for this patient yet.</NoData>
					)}
				</OverviewCard>

				<OverviewCard
					title='Written back'
					footer={
						emr.writeBacks.length ? (
							<OverviewCardSource>{freshness(emr.name, emr.writeBacks[0].at, now)}</OverviewCardSource>
						) : undefined
					}
				>
					{emr.writeBacks.length ? (
						<OverviewCardList capped={false}>
							{emr.writeBacks.map((item) => {
								const status = writeBackStatuses[item.status];
								return (
									<OverviewCardRow
										key={item.id}
										title={item.title}
										detail={item.author}
										extra={formatWhen(item.at, now)}
										aside={
											<Badge variant={status.variant} size='xs'>
												{status.icon ? <status.icon aria-hidden='true' /> : null}
												{status.label}
											</Badge>
										}
									>
										{item.detail ? <span className='text-sm text-foreground'>{item.detail}</span> : null}
									</OverviewCardRow>
								);
							})}
						</OverviewCardList>
					) : (
						<NoData>Nothing written to {emr.name} for this patient yet.</NoData>
					)}
				</OverviewCard>
			</div>
		</div>
	);
}

export { EpicSection, type EmrFeed, type EmrFeedState, type EmrWriteBack, type EpicSectionProps, type PatientEmr };
