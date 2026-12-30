import * as React from "react";

import { formatLabTime, LabResultsTable, useLabResultsTableColumns } from "@/components/data-display/lab-results-table";
import { Table, TableBody, TableCaption, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { Button } from "@/components/buttons/button";
import { NoData } from "@/components/feedback/no-data";
import { Switch } from "@/components/forms/switch";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { useTableSort } from "@/lib/hooks/use-table-sort";
import { scrollContainerOf } from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { PatientLab } from "../patient-details";
import { labTileNote, labTiles, TileGrid } from "../lab-tile-grid";
import { KeyLabTile } from "../patient-overview";
import { type ChartCulture, type ChartResult, type ChartResultPanel, type ChartSectionProps } from "./chart-section";
import {
	LabTrends,
	LabTrendsShiftHint,
	trendableTests,
	type LabTrendsRequest,
	type LabTrendsSelection,
	type PatientLabTrends,
} from "./lab-trends";

// The Labs tab (PRD Patient details — Labs; Intercept-Live `320:9153`, Nov 25, 2026): the labs' AI summary and the key
// labs across the top (the Overview's banner and tiles, `patient-overview.tsx`), then Lab trends (`lab-trends.tsx`),
// then the results by panel and microbiology, from the hospital's record, read only, under Abnormal tests only
// (Intercept-Live `359:12541`, Nov 30, 2026). The results are the record's `chart`, the same the Chart tab reads
// (`chart-section.tsx` has the data shapes).

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

// A culture's status in words, as the results grid's Status column (no badge; user's call, Nov 30, 2026).
const cultureStatuses: Record<ChartCulture["status"], string> = {
	pending: "Pending",
	"no-growth": "No growth to date",
	preliminary: "Preliminary",
	final: "Final",
};

/** The order Status sorts in: what can still change first, as the results grid's. */
const cultureStatusOrder: ChartCulture["status"][] = ["pending", "preliminary", "no-growth", "final"];

const susceptibilityLabels = {
	S: "Susceptible",
	I: "Intermediate",
	R: "Resistant",
} as const;

/** "a", "a and b", "a, b and c". */
const listInWords = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);

/**
 * A culture's latest report as one paragraph (Nov 30, 2026, user's call: "more description, as a paragraph", no tags or
 * bold): the organism, the summary, then the susceptibilities in words, by result: "Susceptible to Vancomycin and
 * Linezolid. Resistant to Oxacillin."
 */
function cultureReport(culture: ChartCulture) {
	const sentences = [culture.organism ? `${culture.organism}.` : "", culture.summary];
	for (const result of ["S", "I", "R"] as const) {
		const drugs = (culture.susceptibilities ?? []).filter((item) => item.result === result).map((item) => item.antibiotic);
		if (drugs.length) sentences.push(`${susceptibilityLabels[result]} to ${listInWords(drugs)}.`);
	}
	return sentences.filter(Boolean).join(" ");
}

const hasResult = (result: ChartResult) => {
	const status = result.status ?? "resulted";
	return result.value !== undefined && status !== "pending" && status !== "cancelled" && status !== "none";
};

/** What Abnormal tests only keeps: a resulted value the lab flagged (H, L or Critical). */
const isAbnormal = (result: ChartResult) => hasResult(result) && !!result.flag;

/** A culture Abnormal tests only keeps: one that grew an organism. */
const hasGrowth = (culture: ChartCulture) => !!culture.organism;


/* -------------------------------------------------------------------------- */
/* Results                                                                    */
/* -------------------------------------------------------------------------- */

const ruled = "border-l border-border";

/**
 * Every panel in one UCL LabResultsTable (intercept.ds `labs-results-grid`, Nov 30, 2026): Test (its range on the
 * right), Result, Previous, Change, Collected and Status, each sorting inside its panel. Read only (Nov 30, 2026,
 * user's call): no row selects or charts anything, and there's no row menu; tests reach Lab trends from its legend, Show test and the key lab tiles.
 */
function ResultsTable({ panels }: { panels: ChartResultPanel[] }) {
	// Each panel under a grid section (Intercept-Live `359:12541`, Nov 30, 2026, user's call), the compact 24px band that
	// replaced the 14px titles taken out earlier the same day.
	return (
		<LabResultsTable
			groups={panels}
			sortable
			caption='Results by group: result, previous result, change, collection time and status'
		/>
	);
}

/**
 * The cultures as a UCL Table on the results grid's columns (Nov 30, 2026, user's call: "make these cols align, the same
 * as table above"; "Report will be where Results is"): Specimen under Test, the Report across Result, Previous and
 * Change, then Collected and Status under theirs, dropping the same columns at the same widths
 * (`useLabResultsTableColumns`). The grid's header, edges, rules and type; the status in words, as the grid's (user's
 * call: no badge), cells middle-aligned as the grid's rows. The latest report is one plain paragraph (`cultureReport`).
 */
function CulturesTable({ cultures, now }: { cultures: ChartCulture[]; now: number | null }) {
	const ref = React.useRef<HTMLDivElement>(null);
	const columns = useLabResultsTableColumns(ref);
	const reportSpan = 1 + (columns.previous ? 1 : 0) + (columns.change ? 1 : 0);
	const { sortHead, sortRows } = useTableSort<"specimen" | "report" | "collected" | "status">({ first: { collected: "descending" } });
	const rows = sortRows(cultures, {
		specimen: (culture) => culture.specimen,
		// The ones that grew an organism first, by its name.
		report: (culture) => [hasGrowth(culture) ? 0 : 1, cultureReport(culture)],
		collected: (culture) => Date.parse(culture.collectedAt),
		status: (culture) => cultureStatusOrder.indexOf(culture.status),
	});
	return (
		<div ref={ref} className='min-w-0'>
			<Table size='sm' className='table-fixed [--table-head-h:2.125rem] [--table-head-py:0]'>
				<TableCaption className='sr-only'>Cultures: latest report, when collected and status</TableCaption>
				<TableHeader variant='flat'>
					<TableRow className='hover:bg-transparent'>
						<TableSortHead scope='col' className={cn(columns.testClassName, "font-medium")} {...sortHead("specimen")}>
							Specimen
						</TableSortHead>
						<TableSortHead scope='col' colSpan={reportSpan} className={cn("font-medium", ruled)} {...sortHead("report")}>
							Report
						</TableSortHead>
						{columns.collected ? (
							<TableSortHead scope='col' className={cn("font-medium", ruled)} {...sortHead("collected")}>
								Collected
							</TableSortHead>
						) : null}
						{columns.status ? (
							<TableSortHead scope='col' className={cn("font-medium", ruled)} {...sortHead("status")}>
								Status
							</TableSortHead>
						) : null}
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.map((culture) => (
						<TableRow key={`${culture.specimen}-${culture.collectedAt}`} className='hover:bg-transparent'>
							<TableCell className='whitespace-normal'>{culture.specimen}</TableCell>
							{/* The report wraps: it's the one long column. */}
							<TableCell colSpan={reportSpan} className={cn("whitespace-normal", ruled)}>
								{cultureReport(culture)}
							</TableCell>
							{columns.collected ? (
								<TableCell className={cn("whitespace-normal tabular-nums", ruled)}>
									<span className='flex flex-col'>
										<span>{formatLabTime(culture.collectedAt, now)}</span>
										{culture.updatedAt ? (
											<span className='text-xs text-muted-foreground'>Updated {formatLabTime(culture.updatedAt, now)}</span>
										) : null}
									</span>
								</TableCell>
							) : null}
							{columns.status ? <TableCell className={ruled}>{cultureStatuses[culture.status]}</TableCell> : null}
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}

/**
 * Results (Intercept-Live `359:12541`, Nov 30, 2026, user's calls): **Abnormal tests only** on the left, then every panel
 * in one grid, each under its grid section, then the cultures. The switch keeps flagged results and cultures that grew
 * an organism; a panel it empties drops out. No search or group chips (`356:1513` had them; the update took them out),
 * no heading, source or counts. Off when the tab opens.
 */
function Results({ panels, cultures, now }: { panels: ChartResultPanel[]; cultures: ChartCulture[]; now: number | null }) {
	const [abnormalOnly, setAbnormalOnly] = React.useState(false);
	// The page stays where it is when the switch changes what's shown (Nov 30, 2026, user's call: "keep scroll position").
	// Fewer rows make the page shorter, and the browser would pull the scroll position up to the new end, moving the switch
	// from under the pointer. So the scroll position is noted on the click, and after the change, before paint, a spacer
	// under the tables takes up exactly what the page would lack to keep it (none when it doesn't lack any).
	const sectionRef = React.useRef<HTMLElement>(null);
	const spacerRef = React.useRef<HTMLDivElement>(null);
	const keptScroll = React.useRef<number | null>(null);
	const toggleAbnormal = (on: boolean) => {
		if (sectionRef.current) keptScroll.current = scrollContainerOf(sectionRef.current).scrollTop;
		setAbnormalOnly(on);
	};
	React.useLayoutEffect(() => {
		const kept = keptScroll.current;
		const section = sectionRef.current;
		const spacer = spacerRef.current;
		keptScroll.current = null;
		if (kept === null || !section || !spacer) return;
		const scroller = scrollContainerOf(section);
		// A page shorter than the window reports no scroll range at all (never a negative one), so the first measure can
		// fall short: top the spacer up until the kept position fits (twice at most in practice).
		let height = 0;
		spacer.style.height = "0px";
		for (let i = 0; i < 4; i++) {
			const lacking = kept - (scroller.scrollHeight - scroller.clientHeight);
			if (lacking <= 0) break;
			height += lacking;
			spacer.style.height = `${height}px`;
		}
		scroller.scrollTop = kept;
	}, [abnormalOnly]);
	const shownPanels = abnormalOnly
		? panels.map((panel) => ({ ...panel, results: panel.results.filter(isAbnormal) })).filter((panel) => panel.results.length)
		: panels;
	const shownCultures = abnormalOnly ? cultures.filter(hasGrowth) : cultures;

	return (
		<section ref={sectionRef} aria-label='Results' className='flex min-w-0 flex-col gap-4'>
			{/* Small (`357:8887`): Figma's 28.8 × 16 track is the default switch scaled to 80%; `sm` is UCL's 28 × 16. */}
			<div className='flex items-center'>
				<Switch size='sm' label='Abnormal tests only' checked={abnormalOnly} onCheckedChange={toggleAbnormal} />
			</div>
			{shownPanels.length || shownCultures.length ? (
				<div className='flex min-w-0 flex-col gap-6'>
					{shownPanels.length ? <ResultsTable panels={shownPanels} /> : null}
					{shownCultures.length ? (
						// Its own header row (Specimen, Status…) sets it apart; named for screen readers.
						<section aria-label='Microbiology' className='min-w-0'>
							<CulturesTable cultures={shownCultures} now={now} />
						</section>
					) : null}
				</div>
			) : (
				<div className='flex flex-col items-center gap-1 rounded-card border border-dashed border-border px-4 py-8 text-center'>
					<p className='text-sm text-muted-foreground'>No abnormal results: everything resulted is within range.</p>
					<Button variant='link' size='xs' className='text-sm' onClick={() => toggleAbnormal(false)}>
						Show all results
					</Button>
				</div>
			)}
			{/* Holds the page's length after a change (above); empty otherwise. The section's gap doesn't apply to it. */}
			<div ref={spacerRef} aria-hidden='true' className='-mt-4 shrink-0' />
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* LabsSection                                                                */
/* -------------------------------------------------------------------------- */

/**
 * The Labs tab (Nov 11, 2026, user's call: Labs and Chart are their own tabs): the summary, key labs and Lab trends, then
 * the results by panel and microbiology from the hospital's record, read only, under one filter bar.
 */
type LabsSectionProps = ChartSectionProps & {
	/** The labs' AI summary across the top (a PatientBriefBanner). */
	summary?: React.ReactNode;
	/** The key labs, as the Overview shows them, under the summary. */
	keyLabs?: PatientLab[];
	/** Earlier results, baselines and events for Lab trends. */
	trends?: PatientLabTrends;
	/** When the encounter started: Lab trends' Encounter range. */
	encounterStart?: string;
	/** A lab to chart when the tab opens, e.g. from an Overview tile: the test alone, in Actual values. */
	trendRequest?: LabTrendsRequest;
};

function LabsSection({ chart, summary, keyLabs, trends, encounterStart, trendRequest }: LabsSectionProps) {
	const now = useCurrentMinute();
	// The key lab tiles behave like Lab trends' legend (Dec 3, 2026, user's call): a tile is pressed while its test is on
	// the chart; a click adds or removes it (a picked test on another scale charts in place of the others), and
	// Shift+click compares it with the tests shown, in Relative change. An Overview tile charts its lab alone, through
	// `trendRequest`.
	const [request, setRequest] = React.useState(trendRequest);
	const [charted, setCharted] = React.useState<string[]>([]);
	const [comparing, setComparing] = React.useState(false);
	const [offDefault, setOffDefault] = React.useState(false);
	const onSelectionChange = React.useCallback(
		(selection: LabTrendsSelection[]) => setCharted(selection.filter((item) => item.drawn).map((item) => item.name)),
		[],
	);
	React.useEffect(() => {
		if (trendRequest) setRequest(trendRequest);
	}, [trendRequest?.id]); // eslint-disable-line react-hooks/exhaustive-deps
	const trendable = React.useMemo(() => trendableTests(chart, trends), [chart, trends]);

	// The key labs, then the other results, six to the first row (the shared grid, as on the Overview).
	const { key: keyTiles, others: otherTiles } = React.useMemo(() => labTiles(keyLabs ?? [], chart.panels, trends), [keyLabs, chart.panels, trends]);
	const tile = (lab: PatientLab) => (
		<li key={lab.name} className='flex'>
			<KeyLabTile
				lab={lab}
				pressed={charted.includes(lab.name)}
				onOpenTrend={
					trendable.has(lab.name)
						? (event) => setRequest({ test: lab.name, action: event?.shiftKey ? "compare" : "pick", id: Date.now() })
						: undefined
				}
				note={labTileNote(lab)}
			/>
		</li>
	);
	return (
		// The key labs 16px under the summary, Lab trends 12px under Show more's row, then the results 24px under them
		// (Intercept-Live `359:12541`, Dec 3, 2026 update).
		<div className='flex min-w-0 flex-col gap-6 @container'>
			<div className='flex flex-col gap-4'>
				{summary}
				<div className='flex flex-col gap-3'>
					<TileGrid
						label='Key labs'
						pinned={keyTiles.length}
						items={[...keyTiles, ...otherTiles].map(tile)}
						aside={
							trendable.size ? (
								// "Reset to single test scale view" 8px after the hint while Lab trends compares in relative change
								// (Intercept-Live `359:12541`, Dec 3, 2026, user's call): back to one unit and scale, the picks kept.
								// Then "Reset to default view" while the chart differs from it (Dec 3, 2026, user's call): the
								// suggested tests and their opening mode, the range kept; a 1px rule between the two links.
								<div className='flex flex-wrap items-center justify-end gap-x-2 gap-y-1'>
									<LabTrendsShiftHint />
									{comparing ? (
										<Button
											variant='link'
											size='xs'
											className='h-5 px-0 text-sm font-medium text-link'
											onClick={() => setRequest({ action: "actual", id: Date.now() })}
										>
											Reset to single test scale view
										</Button>
									) : null}
									{comparing && offDefault ? <span aria-hidden='true' className='mx-1 h-5 w-px bg-border' /> : null}
									{offDefault ? (
										<Button
											variant='link'
											size='xs'
											className='h-5 px-0 text-sm font-medium text-link'
											onClick={() => setRequest({ action: "default", id: Date.now() })}
										>
											Reset to default view
										</Button>
									) : null}
								</div>
							) : undefined
						}
					/>
					<LabTrends
						chart={chart}
						trends={trends}
						encounterStart={encounterStart}
						request={request}
						onSelectionChange={onSelectionChange}
						onComparingChange={setComparing}
						onDefaultChange={setOffDefault}
					/>
				</div>
			</div>
			{chart.panels.length || chart.cultures.length ? (
				<Results panels={chart.panels} cultures={chart.cultures} now={now} />
			) : (
				<NoData>No results or cultures in the last 72 hours.</NoData>
			)}
		</div>
	);
}

export { LabsSection, type LabsSectionProps };
