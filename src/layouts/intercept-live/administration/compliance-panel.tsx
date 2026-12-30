import * as React from "react";

import { Button } from "@/components/buttons/button";
import { SectionCard } from "@/components/cards/section-card";
import { Detail } from "@/components/data-display/detail";
import { SourceLabel } from "@/components/data-display/source-label";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { NoData } from "@/components/feedback/no-data";
import { FilterBar, FilterBarChip, FilterBarFilters } from "@/components/forms/filter-bar";
import { SearchInput } from "@/components/forms/search-input";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { useTableSort } from "@/lib/hooks/use-table-sort";

import { useLocationState } from "../location-state";
import { expiryStatus } from "../marketplace/expiry";
import { Posted } from "../marketplace/requests/requests-parts";
import { SepsisCompliance } from "../monitoring/sepsis-compliance";
import { usePatientNavigation } from "../patient-navigation";
import { auditCategories, postedEvents, type AdministrationContext, type AuditCategory, type Provider } from "./administration-data";
import { HospitalTabs, PageTitle, plural } from "./administration-parts";
import { useAdministration } from "./use-administration";

// Administration › Compliance (PRD System Administration SYA-070): the reports and the audit trail. Read only, and no
// patient's name: what crosses hospitals is operational (SYA-001). One hospital's sepsis results never sit beside
// another's (PRD Virtual Sepsis VSP-004).

type CategoryId = AuditCategory | "all";

const parseCategory = (value: string) => (value === "all" || value in auditCategories ? (value as CategoryId) : undefined);

/** The working clinicians by their credentials' standing; at a hospital, only the ones its shifts need. */
function CredentialReport({ providers, hospitalId, hospitalName, now }: { providers: Provider[]; hospitalId?: string; hospitalName?: string; now: number }) {
	const openPage = usePatientNavigation()?.openPage;
	const standing = providers
		.filter((provider) => !provider.onboarding && (!hospitalId || provider.credentials.some((item) => item.hospitalId === hospitalId)))
		.map((provider) => {
			const states = provider.credentials
				.filter((item) => !hospitalId || !item.hospitalId || item.hospitalId === hospitalId)
				.map((item) => expiryStatus(item.expiresOn, now));
			return states.includes("expired") ? "expired" : states.includes("expiring") ? "expiring" : "active";
		});
	const count = (state: (typeof standing)[number]) => standing.filter((item) => item === state).length;
	return (
		<SectionCard
			title='Provider credentials'
			meta={<SourceLabel>Credentialing partner</SourceLabel>}
			action={
				openPage && count("active") < standing.length ? (
					<Button variant='link' size='sm' onClick={() => openPage("Providers", { view: "flagged" })}>
						View flagged providers
					</Button>
				) : undefined
			}
		>
			<p className='text-sm text-muted-foreground'>
				{plural(standing.length, "provider")} {hospitalName ? `privileged at ${hospitalName}` : "working across the hospitals"}
			</p>
			<dl className='grid grid-cols-3 gap-x-4 gap-y-3 [&_dd]:text-xl [&_dd]:font-semibold [&_dd]:tabular-nums'>
				<Detail label='Everything current'>{count("active")}</Detail>
				<Detail label='Due in 30 days'>{count("expiring")}</Detail>
				<Detail label='Expired'>{count("expired")}</Detail>
			</dl>
		</SectionCard>
	);
}

/**
 * Administration › Compliance: a hospital bar, then the credential and sepsis bundle reports and the audit trail, newest
 * first, with search and a category at a time (`view` in the address). A coverage request Intercept posts is in the
 * trail at once.
 */
function CompliancePanel(props: AdministrationContext) {
	const { auditEvents, requests, hospitals, providers, sepsisCompliance, now } = useAdministration(props);
	const [hospitalId, setHospitalId] = useLocationState<string>("hospital", "all", (value) =>
		hospitals.some((hospital) => hospital.id === value) ? value : undefined,
	);
	const [category, setCategory] = useLocationState<CategoryId>("view", "all", parseCategory);
	const [query, setQuery] = React.useState("");
	const { sortHead, sortRows } = useTableSort<"action" | "who" | "hospital" | "category" | "at">({
		first: { at: "descending" },
		initial: { column: "at", direction: "descending" },
	});
	useCurrentMinute();

	const hospital = hospitals.find((item) => item.id === hospitalId);
	const hospitalName = (id?: string) => hospitals.find((item) => item.id === id)?.name;
	const trail = [...postedEvents(requests), ...auditEvents].filter((event) => !hospital || event.hospitalId === hospital.id);
	const search = query.trim().toLowerCase();
	const matching = trail
		.filter(
			(event) =>
				(category === "all" || event.category === category) &&
				(!search ||
					[event.who, event.role, event.action, event.detail, hospitalName(event.hospitalId)].filter(Boolean).join(" ").toLowerCase().includes(search)),
		)
		.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
	const visible = sortRows(matching, {
		action: (event) => event.action,
		who: (event) => event.who,
		hospital: (event) => hospitalName(event.hospitalId) ?? "Intercept",
		category: (event) => auditCategories[event.category],
		at: (event) => Date.parse(event.at),
	});

	return (
		<div className='flex min-w-0 flex-1 flex-col'>
			<HospitalTabs hospitals={hospitals} value={hospitalId} onValueChange={setHospitalId} />
			<main className='@container flex min-w-0 flex-1 flex-col gap-6 p-6'>
				<PageTitle rest={hospital ? hospital.name : `across ${plural(hospitals.length, "hospital")}`}>Compliance</PageTitle>
				<CredentialReport providers={providers} hospitalId={hospital?.id} hospitalName={hospital?.name} now={now} />
				{sepsisCompliance ? (
					<SepsisCompliance hospitals={hospitals} compliance={sepsisCompliance} hospitalId={hospital?.id} defaultHospitalId={sepsisCompliance[0]?.hospitalId} />
				) : null}
				<SectionCard title='Audit trail'>
					<FilterBar aria-label='Filter the audit trail'>
						<FilterBarFilters>
							<SearchInput value={query} onValueChange={setQuery} placeholder='Search the audit trail' />
							<FilterBarChip pressed={category === "all"} onPressedChange={() => setCategory("all")}>
								All
							</FilterBarChip>
							{(Object.keys(auditCategories) as AuditCategory[]).map((id) => (
								<FilterBarChip
									key={id}
									pressed={category === id}
									onPressedChange={(pressed) => setCategory(pressed ? id : "all")}
									count={trail.filter((event) => event.category === id).length}
								>
									{auditCategories[id]}
								</FilterBarChip>
							))}
						</FilterBarFilters>
					</FilterBar>
					{visible.length ? (
						<Table size='md' aria-label='Audit trail' className='min-w-[56rem] table-fixed'>
							<TableHeader>
								<TableRow className='hover:bg-transparent'>
									<TableSortHead scope='col' className='w-[36%]' {...sortHead("action")}>
										What happened
									</TableSortHead>
									<TableSortHead scope='col' {...sortHead("who")}>
										Who
									</TableSortHead>
									<TableSortHead scope='col' {...sortHead("hospital")}>
										Hospital
									</TableSortHead>
									<TableSortHead scope='col' {...sortHead("category")}>
										Category
									</TableSortHead>
									<TableSortHead scope='col' {...sortHead("at")}>
										When
									</TableSortHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{visible.map((event) => (
									<TableRow key={event.id} className='hover:bg-transparent'>
										<TableCell className='whitespace-normal'>
											<div className='flex flex-col gap-1'>
												<span>{event.action}</span>
												{event.detail ? <span className='font-normal text-muted-foreground'>{event.detail}</span> : null}
											</div>
										</TableCell>
										<TableCell className='whitespace-normal'>
											<div className='flex flex-col gap-1'>
												<span>{event.who}</span>
												{event.role ? <span className='text-muted-foreground'>{event.role}</span> : null}
											</div>
										</TableCell>
										<TableCell>{hospitalName(event.hospitalId) ?? <span className='text-muted-foreground'>Intercept</span>}</TableCell>
										<TableCell>{auditCategories[event.category]}</TableCell>
										<TableCell className='whitespace-nowrap'>
											<Posted at={event.at} />
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					) : (
						<NoData>{trail.length ? "Nothing in the trail matches these filters" : "Nothing recorded here yet"}</NoData>
					)}
				</SectionCard>
			</main>
		</div>
	);
}

export { CompliancePanel };
