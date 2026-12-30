import * as React from "react";
import { CheckIcon, Grid3x3Icon, ListIcon } from "lucide-react";

import { SectionCard } from "@/components/cards/section-card";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { SourceLabel } from "@/components/data-display/source-label";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { NoData } from "@/components/feedback/no-data";
import { FilterBar, FilterBarChip, FilterBarControls, FilterBarFilters } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { useTableSort } from "@/lib/hooks/use-table-sort";
import { cn } from "@/lib/utils";

import { useLocationState } from "../location-state";
import { disciplineName } from "../marketplace/discipline";
import { expiresLabel, expirySortKey, formatFullDate } from "../marketplace/expiry";
import { ExpiryBadge } from "../marketplace/expiry-badge";
import { Assignee, byLastName, CellLines, lastNameKey, Posted } from "../marketplace/requests/requests-parts";
import { SegmentedToggle } from "../monitoring/view-controls";
import { StatusBadgeTooltip } from "../shared/status-badge-tooltip";
import {
	credentialKinds,
	credentialName,
	eligibilityAt,
	flaggedCredentials,
	onboardingStages,
	type AdministrationContext,
	type Provider,
	type ProviderCredential,
	type SlotCoverage,
} from "./administration-data";
import { EligibilityBadge, eligibilitySortKey, PageTitle, plural, RecordBreadcrumb, RowOpener, shiftDay, shiftHours, useRecord } from "./administration-parts";
import { useAdministration, type Administration } from "./use-administration";

// Administration › Providers (PRD System Administration SYA-050): Intercept's own clinicians, their credentials and where
// each can work. Read only: the credentialing partner keeps the credentials, and resolving an exception isn't here.

const quickViews = [
	{ id: "active", label: "Active", matches: (provider: Provider) => !provider.onboarding },
	{ id: "onboarding", label: "Onboarding", matches: (provider: Provider) => Boolean(provider.onboarding) },
	{ id: "flagged", label: "Flagged", matches: (provider: Provider, now: number) => flaggedCredentials(provider, now).length > 0 },
] as const;

type QuickViewId = (typeof quickViews)[number]["id"] | "all";

const parseQuickView = (value: string) => (value === "all" || quickViews.some((item) => item.id === value) ? (value as QuickViewId) : undefined);

const layoutOptions = [
	{ id: "table" as const, label: "Table", icon: ListIcon },
	{ id: "matrix" as const, label: "Eligibility by hospital", icon: Grid3x3Icon },
];

/** Where a provider stands: onboarding, a credential past due or due soon, or active. */
function statusOf(provider: Provider, now: number): { label: string; variant: BadgeProps["variant"]; lines: string[] } {
	if (provider.onboarding) return { label: "Onboarding", variant: "blue", lines: [`${provider.onboarding.stage}. Can’t be scheduled yet.`] };
	const flagged = flaggedCredentials(provider, now);
	if (!flagged.length) return { label: "Active", variant: "green", lines: ["Every credential is current."] };
	const first = flagged[0];
	const expired = Date.parse(first.expiresOn) <= now;
	return {
		label: expired ? "Credential expired" : expiresLabel(first.expiresOn, now),
		variant: expired ? "red" : "amber",
		lines: flagged.map(
			(credential) =>
				`${credentialName(credential)}: ${Date.parse(credential.expiresOn) <= now ? "expired" : "expires"} ${formatFullDate(credential.expiresOn)}.`,
		),
	};
}

function ProviderStatus({ provider, now }: { provider: Provider; now: number }) {
	const { label, variant, lines } = statusOf(provider, now);
	return (
		<StatusBadgeTooltip lines={lines}>
			<Badge variant={variant} size='xs'>
				{label}
			</Badge>
		</StatusBadgeTooltip>
	);
}

/** Their shifts still ahead, one entry per start: a clinician covers several hospitals at once. */
function upcomingShifts(provider: Provider, coverage: SlotCoverage[], now: number) {
	const byStart = new Map<string, SlotCoverage[]>();
	for (const shift of coverage) {
		if (Date.parse(shift.slot.start) <= now || !shift.providers.includes(provider)) continue;
		byStart.set(shift.slot.start, [...(byStart.get(shift.slot.start) ?? []), shift]);
	}
	return [...byStart.values()].sort((a, b) => Date.parse(a[0].slot.start) - Date.parse(b[0].slot.start));
}

const eligibleAt = (provider: Provider, { hospitals, now }: Pick<Administration, "hospitals" | "now">) =>
	hospitals.filter((hospital) => ["eligible", "expiring"].includes(eligibilityAt(provider, hospital, now).state));

/* -------------------------------------------------------------------------- */
/* The two views of the list                                                  */
/* -------------------------------------------------------------------------- */

type ListProps = { providers: Provider[]; data: Administration; onOpen: (id: string) => void };
type Column = "name" | "status" | "discipline" | "hospitals" | "expires" | "next";

const nextExpiry = (provider: Provider) => [...provider.credentials].sort((a, b) => Date.parse(a.expiresOn) - Date.parse(b.expiresOn))[0];

function ProvidersTable({ providers, data, onOpen }: ListProps) {
	const { now, coverage, hospitals } = data;
	const { sortHead, sortRows } = useTableSort<Column>({ first: { hospitals: "descending" } });
	const flagged = (provider: Provider) => Number(flaggedCredentials(provider, now).length > 0);
	const rows = sortRows(
		[...providers].sort(
			(a, b) => flagged(b) - flagged(a) || Number(Boolean(a.onboarding)) - Number(Boolean(b.onboarding)) || byLastName(a, b),
		),
		{
			name: lastNameKey,
			// A credential past due, then due soon, the soonest first, then active, then onboarding.
			status: (provider) => {
				const first = flaggedCredentials(provider, now)[0];
				return provider.onboarding ? 3 : first ? expirySortKey(first.expiresOn, now) : 2;
			},
			discipline: (provider) => disciplineName(provider.discipline),
			hospitals: (provider) => eligibleAt(provider, data).length,
			expires: (provider) => {
				const expiry = nextExpiry(provider);
				return expiry && Date.parse(expiry.expiresOn);
			},
			next: (provider) => {
				const next = upcomingShifts(provider, coverage, now)[0]?.[0].slot;
				return next && Date.parse(next.start);
			},
		},
	);
	return (
		<Table size='md' aria-label='Providers' className='min-w-[64rem] table-fixed'>
			<TableHeader variant='flat'>
				<TableRow className='hover:bg-transparent'>
					<TableSortHead scope='col' className='w-[24%]' {...sortHead("name")}>
						Provider
					</TableSortHead>
					<TableSortHead scope='col' {...sortHead("status")}>
						Status
					</TableSortHead>
					<TableSortHead scope='col' {...sortHead("discipline")}>
						Discipline
					</TableSortHead>
					<TableSortHead scope='col' {...sortHead("hospitals")}>
						Can work at
					</TableSortHead>
					<TableSortHead scope='col' className='w-[20%]' {...sortHead("expires")}>
						Next to expire
					</TableSortHead>
					<TableSortHead scope='col' {...sortHead("next")}>
						Next shift
					</TableSortHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{rows.map((provider) => {
					const next = upcomingShifts(provider, coverage, now)[0]?.[0].slot;
					const eligible = eligibleAt(provider, data).length;
					const expiry = nextExpiry(provider);
					return (
						<TableRow key={provider.id} onClick={() => onOpen(provider.id)} className='cursor-pointer'>
							<TableCell>
								<RowOpener onOpen={() => onOpen(provider.id)} record={provider.id} className='block'>
									<Assignee assignee={provider} />
								</RowOpener>
							</TableCell>
							<TableCell>
								<ProviderStatus provider={provider} now={now} />
							</TableCell>
							<TableCell className='whitespace-normal'>{disciplineName(provider.discipline)}</TableCell>
							<TableCell>
								{eligible ? (
									`${eligible} of ${plural(hospitals.length, "hospital")}`
								) : (
									<span className='text-muted-foreground'>{provider.onboarding ? "Nowhere yet" : "Nowhere"}</span>
								)}
							</TableCell>
							<TableCell>
								{expiry ? (
									<CellLines detail={formatFullDate(expiry.expiresOn)}>{credentialName(expiry)}</CellLines>
								) : (
									<span className='text-muted-foreground'>Nothing verified yet</span>
								)}
							</TableCell>
							<TableCell>
								{next ? (
									<CellLines detail={next.kind === "day" ? "Day" : "Night"}>{shiftDay(next.start, next.timeZone)}</CellLines>
								) : (
									<span className='text-muted-foreground'>None scheduled</span>
								)}
							</TableCell>
						</TableRow>
					);
				})}
			</TableBody>
		</Table>
	);
}

/** Who can work where, a provider a row and a hospital a column; the reason is in each cell's tooltip (SYA-052). */
function EligibilityMatrix({ providers, data, onOpen }: ListProps) {
	const { hospitals, now } = data;
	const columns = [...hospitals].sort((a, b) => a.name.localeCompare(b.name));
	// A column per hospital, by its id: who can work there first.
	const { sortHead, sortRows } = useTableSort<string>();
	const rows = sortRows([...providers].sort(byLastName), {
		name: lastNameKey,
		...Object.fromEntries(
			hospitals.map((hospital) => [hospital.id, (provider: Provider) => eligibilitySortKey(eligibilityAt(provider, hospital, now))]),
		),
	});
	return (
		<Table size='md' aria-label='Eligibility by hospital' className='min-w-[73rem] table-fixed'>
			<TableHeader variant='flat'>
				<TableRow className='hover:bg-transparent'>
					<TableSortHead scope='col' className='w-[22%]' {...sortHead("name")}>
						Provider
					</TableSortHead>
					{columns.map((hospital) => (
						<TableSortHead key={hospital.id} scope='col' {...sortHead(hospital.id)}>
							{hospital.name}
						</TableSortHead>
					))}
				</TableRow>
			</TableHeader>
			<TableBody>
				{rows.map((provider) => (
					<TableRow key={provider.id} onClick={() => onOpen(provider.id)} className='cursor-pointer'>
						<TableCell>
							<RowOpener onOpen={() => onOpen(provider.id)} record={provider.id} className='block'>
								<Assignee assignee={provider} />
							</RowOpener>
						</TableCell>
						{columns.map((hospital) => (
							<TableCell key={hospital.id}>
								<EligibilityBadge eligibility={eligibilityAt(provider, hospital, now)} />
							</TableCell>
						))}
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}

/* -------------------------------------------------------------------------- */
/* A provider's page                                                          */
/* -------------------------------------------------------------------------- */

const partner = <SourceLabel>Credentialing partner</SourceLabel>;

function CredentialsCard({ credentials, now }: { credentials: ProviderCredential[]; now: number }) {
	const { sortHead, sortRows } = useTableSort<"credential" | "status" | "expires" | "verified">({ first: { verified: "descending" } });
	// Kind by kind until a column sorts them.
	const kinds = Object.keys(credentialKinds) as ProviderCredential["kind"][];
	const rows = sortRows(
		[...credentials].sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || a.name.localeCompare(b.name)),
		{
			credential: credentialName,
			status: (credential) => expirySortKey(credential.expiresOn, now),
			expires: (credential) => Date.parse(credential.expiresOn),
			verified: (credential) => Date.parse(credential.verifiedAt),
		},
	);
	return (
		<SectionCard title='Credentials' meta={partner}>
			{credentials.length ? (
				<Table aria-label='Credentials' className='min-w-[36rem] table-fixed'>
					<TableHeader>
						<TableRow className='hover:bg-transparent'>
							<TableSortHead scope='col' className='w-[40%]' {...sortHead("credential")}>
								Credential
							</TableSortHead>
							<TableSortHead scope='col' {...sortHead("status")}>
								Status
							</TableSortHead>
							<TableSortHead scope='col' {...sortHead("expires")}>
								Expires
							</TableSortHead>
							<TableSortHead scope='col' {...sortHead("verified")}>
								Last verified
							</TableSortHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{rows.map((credential) => (
							<TableRow key={credential.id} className='hover:bg-transparent'>
							<TableCell className='whitespace-normal'>{credentialName(credential)}</TableCell>
							<TableCell>
								<ExpiryBadge
									endsOn={credential.expiresOn}
									now={now}
									expiring='Shifts after that day won’t count as covered.'
									expired='Shifts that need it don’t count as covered.'
								/>
							</TableCell>
							<TableCell className='whitespace-nowrap'>{formatFullDate(credential.expiresOn)}</TableCell>
							<TableCell>
								<Posted at={credential.verifiedAt} />
							</TableCell>
						</TableRow>
						))}
					</TableBody>
				</Table>
			) : (
				<NoData>Nothing verified yet</NoData>
			)}
		</SectionCard>
	);
}

/** The steps to working, where they are and since when (SYA-053). */
function OnboardingCard({ onboarding }: { onboarding: NonNullable<Provider["onboarding"]> }) {
	const current = onboardingStages.indexOf(onboarding.stage);
	return (
		<SectionCard title='Onboarding' meta={partner}>
			<p className='text-sm text-muted-foreground'>Started {formatFullDate(onboarding.startedAt)}</p>
			<ol className='flex flex-col gap-3'>
				{onboardingStages.map((stage, index) => (
					<li key={stage} aria-current={index === current ? "step" : undefined} className='flex items-start gap-3 text-sm'>
						<span
							aria-hidden='true'
							className={cn(
								"flex size-5 shrink-0 items-center justify-center rounded-full border text-xs [&_svg]:size-3",
								index < current && "border-transparent bg-success-subtle text-success-ink",
								index === current && "border-foreground font-semibold",
								index > current && "border-border text-muted-foreground",
							)}
						>
							{index < current ? <CheckIcon /> : index + 1}
						</span>
						<span className={cn("flex flex-col gap-0.5", index > current && "text-muted-foreground")}>
							<span className={cn(index === current && "font-semibold")}>
								{stage}
								<span className='sr-only'>{index < current ? ", done" : index === current ? ", in progress" : ", not started"}</span>
							</span>
							{index === current ? <span className='text-xs text-muted-foreground'>Since {formatFullDate(onboarding.since)}</span> : null}
						</span>
					</li>
				))}
			</ol>
		</SectionCard>
	);
}

const shiftsShown = 6;

function ProviderPage({ provider, data, titleRef, onBack }: { provider: Provider; data: Administration; titleRef: React.Ref<HTMLHeadingElement>; onBack: () => void }) {
	const { hospitals, coverage, now } = data;
	const shifts = upcomingShifts(provider, coverage, now);
	const { sortHead, sortRows } = useTableSort<"hospital" | "eligibility" | "why">();
	const workplaces = sortRows(
		[...hospitals]
			.sort((a, b) => a.name.localeCompare(b.name))
			.map((hospital) => ({ hospital, eligibility: eligibilityAt(provider, hospital, now) })),
		{
			hospital: ({ hospital }) => hospital.name,
			eligibility: ({ eligibility }) => eligibilitySortKey(eligibility),
			why: ({ eligibility }) => eligibility.reason,
		},
	);
	return (
		<main className='@container flex min-w-0 flex-1 flex-col gap-6 p-6'>
			<RecordBreadcrumb list='Providers' current={provider.name} onBack={onBack} />
			<div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
				<PageTitle ref={titleRef} tabIndex={-1} rest={disciplineName(provider.discipline)}>
					{provider.name}
				</PageTitle>
				<ProviderStatus provider={provider} now={now} />
			</div>
			<div className='grid grid-cols-1 items-start gap-4 @min-[1024px]:grid-cols-[minmax(0,1fr)_22rem]'>
				<div className='flex min-w-0 flex-col gap-4'>
					<SectionCard title='Where they can work'>
						<Table aria-label='Where they can work' className='min-w-[32rem] table-fixed'>
							<TableHeader>
								<TableRow className='hover:bg-transparent'>
									<TableSortHead scope='col' {...sortHead("hospital")}>
										Hospital
									</TableSortHead>
									<TableSortHead scope='col' {...sortHead("eligibility")}>
										Eligibility
									</TableSortHead>
									<TableSortHead scope='col' className='w-1/2' {...sortHead("why")}>
										Why
									</TableSortHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{workplaces.map(({ hospital, eligibility }) => (
									<TableRow key={hospital.id} className='hover:bg-transparent'>
										<TableCell>{hospital.name}</TableCell>
										<TableCell>
											<EligibilityBadge eligibility={eligibility} />
										</TableCell>
										<TableCell className='whitespace-normal text-muted-foreground'>{eligibility.reason}</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</SectionCard>
					<CredentialsCard credentials={provider.credentials} now={now} />
				</div>
				<div className='flex min-w-0 flex-col gap-4'>
					{provider.onboarding ? <OnboardingCard onboarding={provider.onboarding} /> : null}
					<SectionCard title='Upcoming shifts'>
						{shifts.length ? (
							<>
								<ul className='flex flex-col divide-y divide-border'>
									{shifts.slice(0, shiftsShown).map((at) => (
										<li key={at[0].slot.id} className='flex flex-col gap-0.5 py-2.5 text-sm first:pt-0 last:pb-0'>
											<span className='font-medium'>{shiftDay(at[0].slot.start, at[0].slot.timeZone)}</span>
											<span className='text-muted-foreground'>{shiftHours(at[0].slot.start, at[0].slot.end, at[0].slot.timeZone)}</span>
											<span className='text-muted-foreground'>
												{at.length === hospitals.length ? "Every hospital" : at.map(({ hospital }) => hospital.name).join(", ")}
											</span>
										</li>
									))}
								</ul>
								{shifts.length > shiftsShown ? (
									<p className='text-xs text-muted-foreground'>{plural(shifts.length - shiftsShown, "more shift")} on the published schedule</p>
								) : null}
							</>
						) : (
							<NoData>No shifts scheduled</NoData>
						)}
					</SectionCard>
				</div>
			</div>
		</main>
	);
}

/* -------------------------------------------------------------------------- */
/* The page                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Administration › Providers: Intercept's clinicians, flagged first, as a table or as who can work at which hospital
 * (`layout` in the address), with search and the Active, Onboarding and Flagged views (`view`). A row opens the
 * provider's page in place (`record`): where they can work and why, their credentials, shifts and onboarding.
 */
function ProvidersPanel(props: AdministrationContext) {
	const data = useAdministration(props);
	const { providers, hospitals, now } = data;
	const [view, setView] = useLocationState<QuickViewId>("view", "all", parseQuickView);
	const [layout, setLayout] = useLocationState<"table" | "matrix">("layout", "table", (value) => (value === "matrix" ? "matrix" : undefined));
	const [query, setQuery] = React.useState("");
	const record = useRecord((id) => providers.some((provider) => provider.id === id));
	const open = providers.find((provider) => provider.id === record.id);
	if (open) return <ProviderPage provider={open} data={data} titleRef={record.titleRef} onBack={record.close} />;

	const search = query.trim().toLowerCase();
	const visible = providers.filter((provider) => {
		const quickView = quickViews.find((item) => item.id === view);
		if (quickView && !quickView.matches(provider, now)) return false;
		return !search || `${provider.name} ${provider.role} ${disciplineName(provider.discipline)}`.toLowerCase().includes(search);
	});
	const flagged = visible.filter((provider) => flaggedCredentials(provider, now).length).length;
	return (
		<main ref={record.listRef} className='flex min-w-0 flex-1 flex-col gap-6 p-6'>
			<PageTitle rest={`${flagged} flagged`}>
				{plural(visible.length, "provider")} across {plural(hospitals.length, "hospital")}
			</PageTitle>
			<FilterBar aria-label='Filter providers'>
				<FilterBarFilters>
					<SearchInput value={query} onValueChange={setQuery} placeholder='Search providers' />
					<FilterBarChip pressed={view === "all"} onPressedChange={() => setView("all")}>
						All
					</FilterBarChip>
					{quickViews.map((item) => (
						<FilterBarChip
							key={item.id}
							pressed={view === item.id}
							onPressedChange={(pressed) => setView(pressed ? item.id : "all")}
							count={providers.filter((provider) => item.matches(provider, now)).length}
						>
							{item.label}
						</FilterBarChip>
					))}
				</FilterBarFilters>
				<FilterBarControls>
					<SegmentedToggle label='View' options={layoutOptions} value={layout} onValueChange={setLayout} iconOnly />
				</FilterBarControls>
			</FilterBar>
			{!visible.length ? (
				<NoData>No providers match these filters</NoData>
			) : layout === "matrix" ? (
				<EligibilityMatrix providers={visible} data={data} onOpen={record.open} />
			) : (
				<ProvidersTable providers={visible} data={data} onOpen={record.open} />
			)}
		</main>
	);
}

export { ProvidersPanel };
