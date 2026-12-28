"use client";

import * as React from "react";
import { ChevronRightIcon, HistoryIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { TableCell, TableRow } from "@/components/data-display/table";
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/components/overlays/popover";
import { expandVariants, fadeVariants, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** One part of a report before its impression ("Technique", "Findings"), one line each ("Liver: Normal size."). */
type ImagingReportPart = { heading: string; lines: string[] };

/** A step in the report's life: "Preliminary read", "Final read", "Addendum", when (as shown) and by whom. */
type ImagingReportHistoryEntry = { label: string; when: string; by?: string };

type ImagingRowProps = {
	/** The study, "Chest X-ray, 2 views": the row's first cell, semibold. */
	study: string;
	/** Something after the study's name, e.g. an "Added in Intercept" badge. */
	marker?: React.ReactNode;
	/** When it was done, as shown ("Nov 28, 10:56 PM"). */
	date: React.ReactNode;
	/** The report's status in words ("Final", "Preliminary"). */
	status: React.ReactNode;
	/** The radiologist's conclusion. One line while closed; in full, numbered lines kept, while open. */
	impression: string;
	/** Who read it, "Neil Carver, MD, Teleradiology", on the bar's right after "Read by". */
	readBy?: string;
	/**
	 * The report's parts, shown under the impression while open. A one-line part reads "Findings: …". Without them the
	 * bar isn't a button and the report can't be opened.
	 */
	parts?: ImagingReportPart[];
	/** The report's history, opened from the icon beside the study. Without it there's no icon. */
	history?: ImagingReportHistoryEntry[];
	/** Whether the report is open, controlled (with `onOpenChange`). */
	open?: boolean;
	/** Whether it starts open, when the row keeps its own state. Ignored with `open`. */
	defaultOpen?: boolean;
	/** Called when the bar opens or closes the report. Never called without `parts`: the bar isn't a button then. */
	onOpenChange?: (open: boolean) => void;
	/** How many columns each top cell spans, so the row sits on a wider table's grid (the Chart's). */
	spans?: { study?: number; date?: number; status?: number };
	/**
	 * The word before the impression ("Impression").
	 * @default "Impression"
	 */
	impressionLabel?: string;
	/**
	 * The words before `readBy` ("Read by"). Only with `readBy`.
	 * @default "Read by"
	 */
	readByLabel?: string;
	className?: string;
};

// The rule left of the Status and Date cells, as the Chart's tables have.
const ruled = "border-l border-border";

/** "Liver: Normal size, no lesion." with its label medium, so a long CT's organs can be scanned. */
function ReportLine({ line }: { line: string }) {
	const match = line.match(/^([A-Z][^:.]{0,40}):\s(.+)$/);
	if (!match) return <li>{line}</li>;
	return (
		<li>
			<span className='font-medium'>{match[1]}:</span> {match[2]}
		</li>
	);
}

/** The history icon: a bare icon, subtle until hovered or open, as the Chart's problem history (same popover). */
function ReportHistory({ study, history }: { study: string; history: ImagingReportHistoryEntry[] }) {
	return (
		<Popover>
			<PopoverTrigger
				aria-label={`History of ${study} report`}
				className='shrink-0 cursor-pointer rounded-sm text-icon-subtle transition-colors duration-160 outline-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:text-foreground motion-reduce:transition-none'
			>
				<HistoryIcon aria-hidden='true' className='size-4' />
			</PopoverTrigger>
			<PopoverContent side='top' align='start' className='w-80'>
				<PopoverHeader>
					<PopoverTitle>{study}</PopoverTitle>
				</PopoverHeader>
				<ol className='mt-3 flex flex-col gap-2'>
					{history.map((entry, index) => (
						<li key={`${entry.label}-${index}`} className='flex flex-col'>
							<span className='text-sm font-medium text-foreground'>{entry.label}</span>
							<span className='text-xs text-muted-foreground'>{[entry.when, entry.by].filter(Boolean).join(" · ")}</span>
						</li>
					))}
				</ol>
			</PopoverContent>
		</Popover>
	);
}

/**
 * For an imaging or diagnostic report (a CT, an X-ray, an echo) in a table, read by its impression, e.g. the Chart's
 * imaging reports: the study (with its history), its status and when, then a bar with the impression and who read it
 * that opens the report's parts in place (without `parts` it doesn't open). It renders two table rows, so it must go
 * inside a `TableBody`, under the headings Study, Status, Date in that order. For lab results, use LabResultsTable; for any other record that fits on one line with nothing
 * to open, a plain TableRow (ImagingRow is built from two).
 *
 * Figma: [intercept.ds › imaging-row](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1774-11303)
 */
function ImagingRow({
	study,
	marker,
	date,
	status,
	impression,
	readBy,
	parts = [],
	history,
	open: openProp,
	defaultOpen = false,
	onOpenChange,
	spans,
	impressionLabel = "Impression",
	readByLabel = "Read by",
	className,
}: ImagingRowProps) {
	const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
	const open = openProp ?? uncontrolledOpen;
	const setOpen = (next: boolean) => {
		if (openProp === undefined) setUncontrolledOpen(next);
		onOpenChange?.(next);
	};
	const { prefersReducedMotion } = useMotionPreference();
	const partsId = React.useId();
	const studySpan = spans?.study ?? 1;
	const dateSpan = spans?.date ?? 1;
	const statusSpan = spans?.status ?? 1;
	const canOpen = parts.length > 0;

	return (
		<>
			<TableRow data-slot='imaging-row' data-state={open ? "open" : "closed"} className={cn("border-b-0 hover:bg-transparent", className)}>
				<TableCell colSpan={studySpan} className='whitespace-normal'>
					<span className='flex items-center justify-between gap-4'>
						<span className='flex flex-wrap items-center gap-x-2 gap-y-1'>
							{study}
							{marker}
						</span>
						{history?.length ? <ReportHistory study={study} history={history} /> : null}
					</span>
				</TableCell>
				<TableCell colSpan={statusSpan} className={cn("whitespace-normal", ruled)}>
					{status}
				</TableCell>
				<TableCell colSpan={dateSpan} className={cn("whitespace-normal", ruled)}>
					{date}
				</TableCell>
			</TableRow>
			{/* The bar under the cells; the row's rule is under it. No row fill while open: the card says it. */}
			<TableRow className='hover:bg-transparent has-aria-expanded:bg-transparent'>
				<TableCell colSpan={studySpan + dateSpan + statusSpan} className='h-auto pt-0 pb-3 whitespace-normal first:font-normal'>
					{/* Closed, a `background-subtle` bar; open, a card (border and `shadow-sm`). The 1px border is there, see-through,
					    while closed, so opening doesn't move anything. */}
					<div
						className={cn(
							"rounded-lg border transition-[background-color,border-color,box-shadow] duration-160 motion-reduce:transition-none",
							open ? "border-border bg-background shadow-sm" : "border-transparent bg-background-subtle",
							!open && canOpen && "hover:bg-muted",
						)}
					>
						{(() => {
							const content = (
								<>
									<span className='flex min-w-0 items-start gap-2'>
										<ChevronRightIcon
											aria-hidden='true'
											className={cn(
												"mt-0.5 size-4 shrink-0 text-icon-muted transition-transform duration-160 motion-reduce:transition-none",
												open && "rotate-90",
												!canOpen && "invisible",
											)}
										/>
										<span className={cn("min-w-0", open ? "whitespace-pre-line" : "truncate")}>
											<span className='font-medium'>{impressionLabel}:</span> {impression}
										</span>
									</span>
									{readBy ? (
										<span className='shrink-0 pt-px text-xs text-muted-foreground'>
											{readByLabel} {readBy}
										</span>
									) : null}
								</>
							);
							const lineClassName = cn(
								"flex w-full items-start justify-between gap-3 rounded-[7px] pr-[11px] pl-[7px] text-left text-sm text-foreground",
								open ? "pt-[7px]" : "py-[5px]",
							);
							return canOpen ? (
								<button
									type='button'
									aria-expanded={open}
									aria-controls={open ? partsId : undefined}
									onClick={() => setOpen(!open)}
									className={cn(lineClassName, "cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring")}
								>
									{content}
								</button>
							) : (
								<div className={lineClassName}>{content}</div>
							);
						})()}
						<AnimatePresence initial={false}>
							{open ? (
								<motion.div
									key='parts'
									id={partsId}
									variants={prefersReducedMotion ? fadeVariants : expandVariants}
									initial='initial'
									animate='animate'
									exit='exit'
									className='overflow-hidden'
								>
									{/* Lined up with the impression's text, after the chevron. */}
									<div className='flex flex-col gap-1 pt-1 pr-[11px] pb-[7px] pl-[31px] text-sm text-foreground'>
										{parts.map((part) =>
											part.lines.length === 1 ? (
												<p key={part.heading}>
													<span className='font-medium'>{part.heading}:</span> {part.lines[0]}
												</p>
											) : (
												<div key={part.heading} className='flex flex-col'>
													<p className='font-medium'>{part.heading}:</p>
													<ul className='flex flex-col'>
														{part.lines.map((line, index) => (
															<ReportLine key={index} line={line} />
														))}
													</ul>
												</div>
											),
										)}
									</div>
								</motion.div>
							) : null}
						</AnimatePresence>
					</div>
				</TableCell>
			</TableRow>
		</>
	);
}

export { ImagingRow };
export type { ImagingReportHistoryEntry, ImagingReportPart, ImagingRowProps };
