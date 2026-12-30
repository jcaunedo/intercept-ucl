import * as React from "react";
import { CheckIcon } from "lucide-react";

import { SectionCard } from "@/components/cards/section-card";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { Detail } from "@/components/data-display/detail";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { NoData } from "@/components/feedback/no-data";
import { FilterBar, FilterBarChip, FilterBarFilters } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { useTableSort } from "@/lib/hooks/use-table-sort";
import { cn } from "@/lib/utils";

import { useLocationState } from "../location-state";
import { formatFullDate } from "../marketplace/expiry";
import { CellLines, Posted } from "../marketplace/requests/requests-parts";
import { connectionOf, feedsBehind, isConnected, type AdministrationContext, type FeedState, type PlatformHospital } from "./administration-data";
import { connectionWords, feedWords, PageTitle, plural, RecordBreadcrumb, RowOpener, StatusBadge, useRecord } from "./administration-parts";

// Administration › Hospitals (PRD System Administration SYA-010 to SYA-021): every hospital on the platform, whether its
// data is arriving, and what it set. Read only (SYA-002): a hospital's settings are its own Administration's.

const statusWords: Record<PlatformHospital["status"], { label: string; variant: BadgeProps["variant"] }> = {
	active: { label: "Active", variant: "secondary" },
	"setting-up": { label: "Setting up", variant: "blue" },
	suspended: { label: "Suspended", variant: "amber" },
};

const needsAttention = (hospital: PlatformHospital) => ["delayed", "offline"].includes(connectionOf(hospital) ?? "");

const quickViews = [
	{ id: "attention", label: "Delayed or offline", matches: needsAttention },
	{ id: "setting-up", label: "Setting up", matches: (hospital: PlatformHospital) => hospital.status === "setting-up" },
] as const;

type QuickViewId = (typeof quickViews)[number]["id"] | "all";

const parseQuickView = (value: string) => (value === "all" || quickViews.some((item) => item.id === value) ? (value as QuickViewId) : undefined);

/** When the feed furthest behind last sent something. */
const behindSince = (hospital: PlatformHospital) =>
	feedsBehind(hospital)
		.map((feed) => feed.lastMessageAt)
		.filter((at): at is string => Boolean(at))
		.sort()[0];

/** When a hospital last sent anything: the feed furthest behind, or the latest message. */
const lastUpdate = (hospital: PlatformHospital) =>
	behindSince(hospital) ||
	hospital.feeds
		.map((feed) => feed.lastMessageAt ?? "")
		.sort()
		.at(-1);

/** A date a table sorts by; none stays last. */
const dateKey = (at?: string) => (at ? Date.parse(at) : undefined);

const list = new Intl.ListFormat("en-US", { type: "conjunction" });

/** The hospital's state and what's behind, "Lab results and EHR". */
function ConnectionState({ hospital }: { hospital: PlatformHospital }) {
	const connection = connectionOf(hospital);
	if (!connection) return <span className='text-muted-foreground'>Not live yet</span>;
	const behind = feedsBehind(hospital).map((feed) => feed.name);
	return <StatusBadge words={connectionWords[connection]} lines={behind.length ? [`Behind: ${list.format(behind)}.`] : undefined} />;
}

/* -------------------------------------------------------------------------- */
/* A hospital's page                                                          */
/* -------------------------------------------------------------------------- */

/** What isn't arriving first, then what is, then what was never meant to. */
const feedOrder: FeedState[] = ["unavailable", "delayed", "current", "off", "not-connected"];

function FeedsCard({ hospital }: { hospital: PlatformHospital }) {
	const behind = feedsBehind(hospital);
	const { sortHead, sortRows } = useTableSort<"feed" | "status" | "last" | "platform">({ first: { last: "descending" } });
	const feeds = sortRows(hospital.feeds, {
		feed: (feed) => feed.name,
		status: (feed) => feedOrder.indexOf(feed.state),
		last: (feed) => dateKey(feed.lastMessageAt),
		platform: (feed) => feed.platform,
	});
	return (
		<SectionCard title='Feeds'>
			<p className='text-sm text-muted-foreground'>
				{behind.length ? `${behind.length} of ${plural(hospital.feeds.filter(isConnected).length, "connected feed")} behind.` : "All feeds are up to date."}
			</p>
			<Table size='md' aria-label='Feeds' className='min-w-[44rem] table-fixed'>
				<TableHeader>
					<TableRow className='hover:bg-transparent'>
						<TableSortHead scope='col' className='w-[34%]' {...sortHead("feed")}>
							Feed
						</TableSortHead>
						<TableSortHead scope='col' className='w-[16%]' {...sortHead("status")}>
							Status
						</TableSortHead>
						<TableSortHead scope='col' className='w-[16%]' {...sortHead("last")}>
							Last message
						</TableSortHead>
						<TableSortHead scope='col' {...sortHead("platform")}>
							Connected system
						</TableSortHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{feeds.map((feed) => (
						<TableRow key={feed.id} className='align-top hover:bg-transparent'>
							<TableCell className='whitespace-normal'>
								<div className='flex flex-col gap-1'>
									<span>{feed.name}</span>
									<span className='font-normal text-muted-foreground'>{feed.carries}</span>
									{feed.note ? <span className='font-normal text-foreground'>{feed.note}</span> : null}
								</div>
							</TableCell>
							<TableCell>
								<StatusBadge words={feedWords[feed.state]} />
							</TableCell>
							<TableCell>{feed.lastMessageAt ? <Posted at={feed.lastMessageAt} /> : <span className='text-muted-foreground'>None</span>}</TableCell>
							<TableCell className='whitespace-normal'>{feed.platform ?? <span className='text-muted-foreground'>None</span>}</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</SectionCard>
	);
}

function SettingsCard({ hospital }: { hospital: PlatformHospital }) {
	const { sortHead, sortRows } = useTableSort<"name" | "value" | "changed">({ first: { changed: "descending" } });
	const settings = sortRows(hospital.settings, {
		name: (setting) => setting.name,
		value: (setting) => setting.value,
		changed: (setting) => dateKey(setting.changedAt),
	});
	return (
		<SectionCard title='Settings at this hospital'>
			<p className='text-sm text-muted-foreground'>Set by {hospital.name}. Its administrators change them in their own Administration.</p>
			<Table size='md' aria-label='Settings at this hospital' className='min-w-[40rem] table-fixed'>
				<TableHeader>
					<TableRow className='hover:bg-transparent'>
						<TableSortHead scope='col' {...sortHead("name")}>
							Setting
						</TableSortHead>
						<TableSortHead scope='col' className='w-[42%]' {...sortHead("value")}>
							Now
						</TableSortHead>
						<TableSortHead scope='col' {...sortHead("changed")}>
							Last changed
						</TableSortHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{settings.map((setting) => (
						<TableRow key={setting.id} className='hover:bg-transparent'>
							<TableCell>{setting.name}</TableCell>
							<TableCell className='whitespace-normal'>{setting.value}</TableCell>
							<TableCell>
								{setting.changedAt ? (
									<CellLines detail={setting.changedBy}>{formatFullDate(setting.changedAt)}</CellLines>
								) : (
									<span className='text-muted-foreground'>Never</span>
								)}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</SectionCard>
	);
}

const stepWords = { done: "Done", "in-progress": "In progress", "not-started": "Not started" };

function SetupCard({ setup }: { setup: NonNullable<PlatformHospital["setup"]> }) {
	return (
		<SectionCard title='Setup'>
			<p className='text-sm text-muted-foreground'>Planned to go live on {formatFullDate(setup.goLiveOn)}</p>
			<ol className='flex flex-col divide-y divide-border'>
				{setup.steps.map((step) => (
					<li key={step.name} className='flex items-start justify-between gap-4 py-3 text-sm'>
						<span className='flex min-w-0 flex-col gap-0.5'>
							<span className='font-medium'>{step.name}</span>
							{step.detail ? <span className='text-muted-foreground'>{step.detail}</span> : null}
						</span>
						<span className={cn("flex shrink-0 items-center gap-1.5 [&_svg]:size-4", step.state === "not-started" && "text-muted-foreground")}>
							{step.state === "done" ? <CheckIcon aria-hidden='true' className='text-success-ink' /> : null}
							{stepWords[step.state]}
						</span>
					</li>
				))}
			</ol>
		</SectionCard>
	);
}

function HospitalPage({ hospital, titleRef, onBack }: { hospital: PlatformHospital; titleRef: React.Ref<HTMLHeadingElement>; onBack: () => void }) {
	const status = statusWords[hospital.status];
	return (
		<main className='flex min-w-0 flex-1 flex-col gap-6 p-6'>
			<RecordBreadcrumb list='Hospitals' current={hospital.name} onBack={onBack} />
			<PageTitle ref={titleRef} tabIndex={-1} rest={hospital.city}>
				{hospital.name}
			</PageTitle>
			<dl className='flex flex-wrap gap-x-10 gap-y-4'>
				<Detail label='Connection'>
					<ConnectionState hospital={hospital} />
				</Detail>
				<Detail label='Status'>
					<Badge variant={status.variant} size='xs'>
						{status.label}
					</Badge>
				</Detail>
				<Detail label='Role'>{hospital.role}</Detail>
				<Detail label='EHR'>{hospital.ehr}</Detail>
				<Detail label='Time zone'>{hospital.timeZoneName}</Detail>
			</dl>
			{hospital.setup ? <SetupCard setup={hospital.setup} /> : null}
			{hospital.feeds.length ? <FeedsCard hospital={hospital} /> : null}
			{hospital.settings.length ? <SettingsCard hospital={hospital} /> : null}
		</main>
	);
}

/* -------------------------------------------------------------------------- */
/* The page                                                                   */
/* -------------------------------------------------------------------------- */

type Column = "hospital" | "connection" | "updated" | "status" | "role" | "ehr";

/** What isn't running first. */
const statusOrder: PlatformHospital["status"][] = ["suspended", "setting-up", "active"];

const connectionOrder = (hospital: PlatformHospital) => ({ offline: 0, delayed: 1, live: 2 })[connectionOf(hospital) ?? "live"];

/**
 * Administration › Hospitals: every hospital on the platform, Offline and Delayed first, with search and quick views
 * (`view` in the address). A row opens the hospital's page in place (`record`): its feeds and its settings, or the steps
 * left before it goes live.
 */
function HospitalsPanel({ platformHospitals }: Pick<AdministrationContext, "platformHospitals">) {
	const [view, setView] = useLocationState<QuickViewId>("view", "all", parseQuickView);
	const [query, setQuery] = React.useState("");
	const { sortHead, sortRows } = useTableSort<Column>({ first: { updated: "descending" } });
	const record = useRecord((id) => platformHospitals.some((hospital) => hospital.id === id));
	// "42 min ago" moves on by itself.
	useCurrentMinute();
	const open = platformHospitals.find((hospital) => hospital.id === record.id);
	if (open) return <HospitalPage hospital={open} titleRef={record.titleRef} onBack={record.close} />;

	const search = query.trim().toLowerCase();
	const matching = platformHospitals
		.filter((hospital) => {
			const quickView = quickViews.find((item) => item.id === view);
			if (quickView && !quickView.matches(hospital)) return false;
			return !search || `${hospital.name} ${hospital.city} ${hospital.ehr}`.toLowerCase().includes(search);
		})
		.sort((a, b) => connectionOrder(a) - connectionOrder(b) || a.name.localeCompare(b.name));
	const visible = sortRows(matching, {
		hospital: (hospital) => hospital.name,
		// Not live yet: nothing to say of its connection, so last.
		connection: (hospital) => (connectionOf(hospital) ? connectionOrder(hospital) : undefined),
		updated: (hospital) => dateKey(lastUpdate(hospital)),
		status: (hospital) => statusOrder.indexOf(hospital.status),
		role: (hospital) => hospital.role,
		ehr: (hospital) => hospital.ehr,
	});
	const behind = visible.filter(needsAttention).length;
	return (
		<main ref={record.listRef} className='flex min-w-0 flex-1 flex-col gap-6 p-6'>
			<PageTitle rest={behind ? `${behind} delayed or offline` : visible.length ? "all up to date" : undefined}>{plural(visible.length, "hospital")}</PageTitle>
			<FilterBar aria-label='Filter hospitals'>
				<FilterBarFilters>
					<SearchInput value={query} onValueChange={setQuery} placeholder='Search hospitals' />
					<FilterBarChip pressed={view === "all"} onPressedChange={() => setView("all")}>
						All
					</FilterBarChip>
					{quickViews.map((item) => (
						<FilterBarChip
							key={item.id}
							pressed={view === item.id}
							onPressedChange={(pressed) => setView(pressed ? item.id : "all")}
							count={platformHospitals.filter(item.matches).length}
						>
							{item.label}
						</FilterBarChip>
					))}
				</FilterBarFilters>
			</FilterBar>
			{visible.length ? (
				<Table size='md' aria-label='Hospitals' className='min-w-[56rem] table-fixed'>
					<TableHeader variant='flat'>
						<TableRow className='hover:bg-transparent'>
							<TableSortHead scope='col' className='w-[26%]' {...sortHead("hospital")}>
								Hospital
							</TableSortHead>
							<TableSortHead scope='col' {...sortHead("connection")}>
								Connection
							</TableSortHead>
							<TableSortHead scope='col' {...sortHead("updated")}>
								Last update
							</TableSortHead>
							<TableSortHead scope='col' {...sortHead("status")}>
								Status
							</TableSortHead>
							<TableSortHead scope='col' {...sortHead("role")}>
								Role
							</TableSortHead>
							<TableSortHead scope='col' {...sortHead("ehr")}>
								EHR
							</TableSortHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{visible.map((hospital) => {
							const updated = lastUpdate(hospital);
							return (
								<TableRow key={hospital.id} onClick={() => record.open(hospital.id)} className='cursor-pointer'>
									<TableCell>
										<CellLines detail={hospital.city}>
											<RowOpener onOpen={() => record.open(hospital.id)} record={hospital.id}>
												{hospital.name}
											</RowOpener>
										</CellLines>
									</TableCell>
									<TableCell>
										<ConnectionState hospital={hospital} />
									</TableCell>
									<TableCell>
										{updated ? <Posted at={updated} /> : <span className='text-muted-foreground'>None</span>}
									</TableCell>
									<TableCell>
										<Badge variant={statusWords[hospital.status].variant} size='xs'>
											{statusWords[hospital.status].label}
										</Badge>
									</TableCell>
									<TableCell>{hospital.role}</TableCell>
									<TableCell>{hospital.ehr}</TableCell>
								</TableRow>
							);
						})}
					</TableBody>
				</Table>
			) : (
				<NoData>No hospitals match these filters</NoData>
			)}
		</main>
	);
}

export { HospitalsPanel };
