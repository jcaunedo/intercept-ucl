import * as React from "react";

import { SectionCard } from "@/components/cards/section-card";
import { SourceLabel } from "@/components/data-display/source-label";
import { EmptyState } from "@/components/feedback/empty-state";
import { NoData } from "@/components/feedback/no-data";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/forms/select";
import { Typography } from "@/components/typography/typography";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { formatRelativeDate } from "@/lib/relative-date";
import { cn } from "@/lib/utils";

import { ParentBreadcrumb, type ParentPage } from "../shared/parent-breadcrumb";
import type { PanelHospital } from "../shared/patient-panel";

// The sepsis compliance summary on Virtual Sepsis (PRD Virtual Sepsis VSP-004): at one hospital, how many finished cases
// had every bundle element on time. SEP-1 and the hospital's protocol are two results, never added up, and hospitals are
// never shown side by side (hospital isolation, BR-09). No target, so no good or bad color.

/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

/** The finished cases against one bundle. Each case is in one count only, so together they're every case counted. */
type SepsisComplianceResult = {
	/** Every element that applies, done on time. */
	onTime: number;
	/** Nothing missed, but an element declined with a reason (VSP-OD-07: whether it's a miss). */
	declined: number;
	/** An element done late or not at all. */
	missed: number;
	/** The element missed in the most cases. */
	missedMost?: { element: string; cases: number };
};

/** One hospital's finished cases in the period. */
type HospitalSepsisCompliance = {
	hospitalId: string;
	sep1: SepsisComplianceResult;
	/** The hospital's own protocol. Without it, the hospital has none set up. */
	protocol?: SepsisComplianceResult & { name: string };
	/** Cases in neither result, for missing data. */
	leftOut?: number;
	/** ISO 8601. */
	updatedAt: string;
};

type SepsisComplianceProps = {
	/** Every hospital the clinician covers, with or without a sepsis patient now. */
	hospitals: PanelHospital[];
	compliance: HospitalSepsisCompliance[];
	/** The page's hospital tab. Without one (All hospitals), the hospital is picked here. */
	hospitalId?: string;
	/** The hospital shown until one is picked. */
	defaultHospitalId?: string;
};

/* -------------------------------------------------------------------------- */
/* The summary                                                                */
/* -------------------------------------------------------------------------- */

const period = "Last 30 days";

const casesLabel = (count: number) => `${count} ${count === 1 ? "case" : "cases"}`;

// Told apart by fill, from solid to an outline, never by a status color.
const outcomes = [
	{ key: "onTime", label: "on time", mark: "bg-neutral" },
	{ key: "declined", label: "declined with a reason", mark: "bg-icon-subtle" },
	{ key: "missed", label: "missed", mark: "bg-background inset-ring inset-ring-border-prominent" },
] as const;

/** One bundle's result: the count, a mark per case, what the marks are, and the element missed most. */
function BundleResult({ label, name, result }: { label: string; name?: string; result: SepsisComplianceResult }) {
	const headingId = React.useId();
	const cases = result.onTime + result.declined + result.missed;
	const { missedMost } = result;
	return (
		<section aria-labelledby={headingId} className='flex min-w-0 flex-1 flex-col gap-3'>
			<h3 id={headingId} className='text-sm text-muted-foreground'>
				<span className='font-semibold text-foreground'>{label}</span>
				{name ? <> · {name}</> : null}
			</h3>
			{cases ? (
				<>
					<div className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1'>
						<p className='flex items-baseline gap-2'>
							<span className='text-xl font-semibold text-foreground tabular-nums'>
								{result.onTime} of {casesLabel(cases)}
							</span>
							<span className='text-sm text-muted-foreground tabular-nums'>{Math.round((result.onTime / cases) * 100)}% on time</span>
						</p>
						<p className='text-sm text-muted-foreground'>
							{missedMost ? (
								<>
									Missed most: <span className='text-foreground'>{missedMost.element}</span> · {casesLabel(missedMost.cases)}
								</>
							) : (
								"No element missed"
							)}
						</p>
					</div>
					{/* A mark per case, so a small hospital's few cases look like few. The counts under it say the same in words. */}
					<div aria-hidden='true' className='flex h-2 gap-0.5'>
						{outcomes.flatMap(({ key, mark }) =>
							Array.from({ length: result[key] }, (_, index) => (
								<span key={`${key}-${index}`} className={cn("max-w-16 min-w-0 flex-1 rounded-xs", mark)} />
							)),
						)}
					</div>
					<ul className='flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground'>
						{outcomes
							.filter(({ key }) => result[key])
							.map(({ key, label: outcome, mark }) => (
								<li key={key} className='flex items-center gap-1.5 tabular-nums'>
									<span aria-hidden='true' className={cn("size-2 rounded-xs", mark)} />
									{result[key]} {outcome}
								</li>
							))}
					</ul>
				</>
			) : (
				<NoData>No finished sepsis cases in the last 30 days</NoData>
			)}
		</section>
	);
}

/** One hospital's sepsis bundle compliance: SEP-1, then the hospital's own protocol. */
function SepsisCompliance({ hospitals, compliance, hospitalId, defaultHospitalId }: SepsisComplianceProps) {
	const [picked, setPicked] = React.useState<string>();
	const now = useCurrentMinute();
	const shownId = hospitalId ?? picked ?? defaultHospitalId ?? hospitals[0]?.id;
	const hospital = hospitals.find(({ id }) => id === shownId);
	if (!hospital) return null;
	const shown = compliance.find((item) => item.hospitalId === hospital.id);
	const finished = shown && shown.sep1.onTime + shown.sep1.declined + shown.sep1.missed > 0;
	return (
		<SectionCard
			title='Sepsis bundle compliance'
			meta={
				finished && now !== null ? (
					<SourceLabel>Sepsis Tracker · Updated {formatRelativeDate(shown.updatedAt, now).label.replace(/^Just/, "just")}</SourceLabel>
				) : undefined
			}
			action={
				<div className='flex items-center gap-3 text-sm'>
					<span className='text-muted-foreground'>{period}</span>
					{hospitalId ? (
						<span className='font-medium text-foreground'>{hospital.name}</span>
					) : (
						<Select value={hospital.id} onValueChange={setPicked}>
							<SelectTrigger size='sm' aria-label='Hospital' className='w-52'>
								<SelectValue />
							</SelectTrigger>
							<SelectContent position='popper' align='end'>
								{hospitals.map(({ id, name }) => (
									<SelectItem key={id} value={id}>
										{name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					)}
				</div>
			}
		>
			{finished ? (
				<div className='flex flex-col gap-3'>
					<div className='flex flex-col gap-4 @[56rem]:flex-row @[56rem]:gap-6'>
						<BundleResult label='SEP-1' name='CMS bundle' result={shown.sep1} />
						<div aria-hidden='true' className='h-px bg-border @[56rem]:h-auto @[56rem]:w-px' />
						{shown.protocol ? (
							<BundleResult label='Hospital protocol' name={shown.protocol.name} result={shown.protocol} />
						) : (
							<section aria-label='Hospital protocol' className='flex min-w-0 flex-1 flex-col gap-3'>
								<h3 className='text-sm font-semibold text-foreground'>Hospital protocol</h3>
								<NoData>No hospital protocol set up</NoData>
							</section>
						)}
					</div>
					{shown.leftOut ? (
						<p className='text-xs text-muted-foreground'>{casesLabel(shown.leftOut)} left out: missing data</p>
					) : null}
				</div>
			) : (
				<NoData>No finished sepsis cases in the last 30 days</NoData>
			)}
		</SectionCard>
	);
}

/** Virtual Sepsis with nobody on sepsis watch: the summary stays, since past cases don't depend on today's patients. */
function NoSepsisPatients({ parent, children }: { parent: ParentPage; children: React.ReactNode }) {
	return (
		<main className='@container flex flex-1 flex-col gap-6 p-6'>
			<ParentBreadcrumb {...parent} />
			<Typography as='h1' size='2xl' weight='bold'>
				{parent.current}
			</Typography>
			{children}
			<div className='flex flex-1 items-center justify-center py-16'>
				<EmptyState title='No patients on sepsis watch' description='Patients flagged by sepsis screening will appear here.' />
			</div>
		</main>
	);
}

export {
	NoSepsisPatients,
	SepsisCompliance,
	type HospitalSepsisCompliance,
	type SepsisComplianceProps,
	type SepsisComplianceResult,
};
