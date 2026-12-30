import * as React from "react";
import { BuildingIcon, CalendarCheckIcon, ContactIcon } from "lucide-react";

import { SectionCard } from "@/components/cards/section-card";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { Counter } from "@/components/data-display/counter";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { NoData } from "@/components/feedback/no-data";
import { FilterBar, FilterBarChip, FilterBarFilters } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { useTableSort } from "@/lib/hooks/use-table-sort";
import { formatRelativeDate } from "@/lib/relative-date";
import { cn } from "@/lib/utils";

import { useLocationState } from "../location-state";
import { Assignee, byLastName, lastNameKey } from "../marketplace/requests/requests-parts";
import { usePatientNavigation } from "../patient-navigation";
import { CallQueuesTerm } from "../shared/call-queues-term";
import { disciplineName } from "../marketplace/discipline";
import {
	connectionOf,
	disciplines,
	feedsBehind,
	flaggedCredentials,
	isUncovered,
	onboardingStages,
	type AdministrationContext,
	type CallQueue,
	type ShiftPresence,
} from "./administration-data";
import { connectionWords, DrillRow, PageTitle, plural, RowOpener, shiftDay } from "./administration-parts";
import { useAdministration, weekFrom } from "./use-administration";

// Administration › Operations (PRD System Administration SYA-060): how the hub stands now. Who's on shift, what needs
// attention, the call queues, the coverage ahead and who's being onboarded. Read only: each line opens the page that has
// the rest, and nobody's presence is changed here.

const views = [
	{ id: "now", label: "On shift now", matches: (item: ShiftPresence) => item.shift === "now" },
	{ id: "next", label: "Next shift", matches: (item: ShiftPresence) => item.shift === "next" },
	{ id: "away", label: "Away or offline", matches: (item: ShiftPresence) => item.shift === "now" && item.presence !== "online" },
] as const;

type ViewId = (typeof views)[number]["id"];

const parseView = (value: string) => (views.some((item) => item.id === value) ? (value as ViewId) : undefined);

const presenceWords: Record<ShiftPresence["presence"], { label: string; variant: BadgeProps["variant"] }> = {
	online: { label: "Online", variant: "green" },
	away: { label: "Away", variant: "amber" },
	offline: { label: "Offline", variant: "secondary" },
};

/** Who isn't answering first. */
const presenceOrder: ShiftPresence["presence"][] = ["offline", "away", "online"];

const clock = (at: string) => new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(new Date(at));

const list = new Intl.ListFormat("en-US", { type: "conjunction" });

/** One call queue: how many wait and for how long, never who. Pressing it shows who answers it in the table. */
function QueueRow({ queue, pressed, onToggle }: { queue: CallQueue; pressed: boolean; onToggle: () => void }) {
	return (
		<li>
			<button
				type='button'
				aria-pressed={pressed}
				onClick={onToggle}
				className={cn(
					"flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
					pressed && "bg-accent",
				)}
			>
				<span className='flex min-w-0 flex-1 flex-col gap-0.5'>
					<span className='font-medium'>{queue.name}</span>
					<span className='text-xs text-muted-foreground'>{queue.description}</span>
				</span>
				<span className='flex shrink-0 flex-col items-end gap-0.5'>
					<span className={cn(!queue.waiting && "text-muted-foreground")}>{queue.waiting ? `${queue.waiting} waiting` : "Nobody waiting"}</span>
					{queue.waiting && queue.oldestAt ? (
						<span className='text-xs text-muted-foreground'>Oldest {formatRelativeDate(queue.oldestAt).label.toLowerCase()}</span>
					) : null}
				</span>
			</button>
		</li>
	);
}

/**
 * Administration › Operations: the clinicians on shift as a table, with search and the Next shift and Away or offline
 * views (`view` in the address), beside what needs attention, the call queues, the next seven days' coverage and the
 * people being onboarded. Every line leads to the page behind it, already filtered.
 */
function OperationsPanel(props: AdministrationContext) {
	const { presence, providers, queues, coverage, platformHospitals, now, today } = useAdministration(props);
	const openPage = usePatientNavigation()?.openPage;
	const [view, setView] = useLocationState<ViewId>("view", "now", parseView);
	const [queueId, setQueueId] = React.useState<string | null>(null);
	const [query, setQuery] = React.useState("");
	const { sortHead, sortRows } = useTableSort<"name" | "presence" | "shift" | "answers">();
	// The queues' waits and "Away 14 min" move on by themselves.
	useCurrentMinute();

	const search = query.trim().toLowerCase();
	const rows = presence
		.flatMap((item) => {
			const provider = providers.find((person) => person.id === item.providerId);
			return provider ? [{ item, provider }] : [];
		})
		.sort((a, b) => byLastName(a.provider, b.provider));
	const matching = rows.filter(
		({ item, provider }) =>
			views.find(({ id }) => id === view)!.matches(item) &&
			(!queueId || item.queueIds.includes(queueId)) &&
			(!search || `${provider.name} ${provider.role} ${disciplineName(provider.discipline)}`.toLowerCase().includes(search)),
	);
	const queueNames = (item: ShiftPresence) =>
		item.queueIds
			.map((id) => queues.find((entry) => entry.id === id)?.name)
			.filter(Boolean)
			.join(", ");
	const visible = sortRows(matching, {
		name: ({ provider }) => lastNameKey(provider),
		// Someone on the next shift has no presence yet, so they're last.
		presence: ({ item }) =>
			item.shift === "next" ? undefined : [presenceOrder.indexOf(item.presence), item.since ? Date.parse(item.since) : 0],
		shift: ({ item }) => (item.shift === "now" ? [0, Date.parse(item.endsAt)] : [1, Date.parse(item.startsAt)]),
		answers: ({ item }) => queueNames(item) || undefined,
	});
	const onNow = rows.filter(({ item }) => item.shift === "now").length;

	const week = weekFrom(today);
	const ahead = coverage.filter(({ slot }) => week.includes(slot.date) && Date.parse(slot.end) > now);
	const gaps = ahead.filter(({ status }) => status === "gap" || status === "uncovered").sort((a, b) => a.slot.start.localeCompare(b.slot.start));
	const notEligible = ahead.filter(({ status }) => status === "not-eligible");
	const flagged = providers.filter((provider) => flaggedCredentials(provider, now).length);
	const expired = flagged.filter((provider) => Date.parse(flaggedCredentials(provider, now)[0].expiresOn) <= now).length;

	// What someone should look at, each line the page and view that has it (SYA-061).
	const attention: { id: string; icon: React.ReactNode; title: string; detail: string; page: string; state: Parameters<NonNullable<typeof openPage>>[1] }[] = [
		...(gaps.length
			? [
					{
						id: "gaps",
						icon: <CalendarCheckIcon />,
						title: `${plural(gaps.length, "coverage gap")} in the next 7 days`,
						detail: `First: ${gaps[0].hospital.name}, ${disciplineName(gaps[0].slot.role)}, ${shiftDay(gaps[0].slot.start, gaps[0].slot.timeZone)}`,
						page: "Coverage",
						state: { view: "gaps" },
					},
				]
			: []),
		...(notEligible.length
			? [
					{
						id: "not-eligible",
						icon: <CalendarCheckIcon />,
						title: `${plural(notEligible.length, "shift")} with a clinician who can’t work it`,
						detail: [...new Set(notEligible.flatMap(({ problems }) => problems.map(({ provider, reason }) => `${provider.name}: ${reason}`)))][0],
						page: "Coverage",
						state: { view: "not-eligible" },
					},
				]
			: []),
		...platformHospitals.flatMap((hospital) => {
			const connection = connectionOf(hospital);
			if (connection !== "delayed" && connection !== "offline") return [];
			return [
				{
					id: hospital.id,
					icon: <BuildingIcon />,
					title: `${hospital.name} is ${connectionWords[connection].label.toLowerCase()}`,
					detail: `Behind: ${list.format(feedsBehind(hospital).map((feed) => feed.name))}`,
					page: "Hospitals",
					state: { record: hospital.id },
				},
			];
		}),
		...(flagged.length
			? [
					{
						id: "credentials",
						icon: <ContactIcon />,
						title: `${plural(flagged.length, "provider")} with a credential to renew`,
						detail: [expired ? `${expired} expired` : "", flagged.length - expired ? `${flagged.length - expired} due in 30 days` : ""].filter(Boolean).join(" · "),
						page: "Providers",
						state: { view: "flagged" },
					},
				]
			: []),
	];

	const stages = onboardingStages
		.map((stage) => ({ stage, people: providers.filter((provider) => provider.onboarding?.stage === stage) }))
		.filter(({ people }) => people.length);
	const queue = queues.find(({ id }) => id === queueId);

	return (
		<main className='@container flex min-w-0 flex-1 flex-col gap-6 p-6'>
			<PageTitle rest={attention.length ? `${plural(attention.length, "thing")} to look at` : "nothing needs attention"}>
				{plural(onNow, "clinician")} on shift
			</PageTitle>
			<div className='grid grid-cols-1 items-start gap-6 @min-[1024px]:grid-cols-[minmax(0,1fr)_24rem]'>
				<div className='flex min-w-0 flex-col gap-4'>
					<FilterBar aria-label='Filter clinicians'>
						<FilterBarFilters>
							<SearchInput value={query} onValueChange={setQuery} placeholder='Search clinicians' />
							{views.map((item) => (
								<FilterBarChip key={item.id} pressed={view === item.id} onPressedChange={() => setView(item.id)} count={presence.filter(item.matches).length}>
									{item.label}
								</FilterBarChip>
							))}
							{queue ? (
								<FilterBarChip pressed onPressedChange={() => setQueueId(null)}>
									Answers {queue.name}
								</FilterBarChip>
							) : null}
						</FilterBarFilters>
					</FilterBar>
					{visible.length ? (
						<Table size='md' aria-label='Clinicians on shift' className='min-w-[44rem] table-fixed'>
							<TableHeader variant='flat'>
								<TableRow className='hover:bg-transparent'>
									<TableSortHead scope='col' className='w-[32%]' {...sortHead("name")}>
										Clinician
									</TableSortHead>
									<TableSortHead scope='col' className='w-[22%]' {...sortHead("presence")}>
										Presence
									</TableSortHead>
									<TableSortHead scope='col' className='w-[18%]' {...sortHead("shift")}>
										Shift
									</TableSortHead>
									<TableSortHead scope='col' {...sortHead("answers")}>
										Answers
									</TableSortHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{visible.map(({ item, provider }) => {
									const open = () => openPage?.("Providers", { record: provider.id });
									return (
										<TableRow key={`${item.shift}-${provider.id}`} onClick={open} className='cursor-pointer'>
											<TableCell>
												<RowOpener onOpen={open} className='block'>
													<Assignee assignee={provider} />
												</RowOpener>
											</TableCell>
											<TableCell>
												{item.shift === "next" ? (
													<span className='text-muted-foreground'>Not started</span>
												) : (
													<span className='flex items-center gap-2'>
														<Badge variant={presenceWords[item.presence].variant} size='xs'>
															{presenceWords[item.presence].label}
														</Badge>
														{item.since ? <span className='text-xs text-muted-foreground'>since {clock(item.since)}</span> : null}
													</span>
												)}
											</TableCell>
											<TableCell>{item.shift === "now" ? `Until ${clock(item.endsAt)}` : `From ${clock(item.startsAt)}`}</TableCell>
											<TableCell className='whitespace-normal'>
												{queueNames(item)}
												{item.shift === "now" && !item.signedIn ? <span className='text-muted-foreground'> · Signed out</span> : null}
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					) : (
						<NoData>No clinicians match these filters</NoData>
					)}
					<div className='mt-2 grid grid-cols-1 items-start gap-4 @min-[1280px]:grid-cols-2'>
						<SectionCard title='Coverage, next 7 days'>
							<ul className='-mx-2 flex flex-col'>
								{disciplines.map((discipline) => {
									const shifts = ahead.filter(({ slot }) => slot.role === discipline);
									const missing = shifts.filter(isUncovered).length;
									return (
										<DrillRow
											key={discipline}
											title={disciplineName(discipline)}
											detail={`${shifts.length - missing} of ${plural(shifts.length, "shift")} covered${missing ? ` · ${missing} not covered` : ""}`}
											onOpen={() => openPage?.("Coverage", {})}
										/>
									);
								})}
							</ul>
						</SectionCard>
						<SectionCard title='Onboarding'>
							{stages.length ? (
								<ul className='-mx-2 flex flex-col'>
									{stages.map(({ stage, people }) => (
										<DrillRow
											key={stage}
											icon={<Counter variant='secondary' count={people.length} />}
											title={stage}
											detail={people.map((person) => person.name).join(", ")}
											onOpen={() => openPage?.("Providers", people.length === 1 ? { record: people[0].id } : { view: "onboarding" })}
										/>
									))}
								</ul>
							) : (
								<NoData>Nobody is being onboarded</NoData>
							)}
						</SectionCard>
					</div>
				</div>

				<div className='flex min-w-0 flex-col gap-4'>
					<SectionCard title='Needs attention'>
						{attention.length ? (
							<ul className='-mx-2 flex flex-col'>
								{attention.map(({ id, icon, title, detail, page, state }) => (
									<DrillRow key={id} icon={icon} title={title} detail={detail} onOpen={() => openPage?.(page, state)} />
								))}
							</ul>
						) : (
							<NoData>Nothing needs attention</NoData>
						)}
					</SectionCard>
					<SectionCard title={<CallQueuesTerm />}>
						<ul className='-mx-2 flex flex-col'>
							{queues.map((item) => (
								<QueueRow key={item.id} queue={item} pressed={queueId === item.id} onToggle={() => setQueueId(queueId === item.id ? null : item.id)} />
							))}
						</ul>
					</SectionCard>
				</div>
			</div>
		</main>
	);
}

export { OperationsPanel };
