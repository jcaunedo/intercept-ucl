import * as React from "react";
import { ChevronRightIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Detail } from "@/components/data-display/detail";
import { GridSection } from "@/components/data-display/grid-section";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { useTableSort } from "@/lib/hooks/use-table-sort";
import { expandVariants, fadeVariants, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { useLocationState } from "../location-state";
import { StatusBadgeTooltip } from "../shared/status-badge-tooltip";
import type { AdministrationContext, AiAgent } from "./administration-data";
import { PageTitle, plural } from "./administration-parts";

// Administration › System (PRD System Administration SYA-030): every AI agent on the platform, what each may do alone and
// how often its suggestions are taken. Read only (SYA-002).

const groups: { status: AiAgent["status"]; title: string }[] = [
	{ status: "running", title: "Running" },
	{ status: "not-in-phase", title: "Not in this phase" },
	{ status: "not-available", title: "Not available" },
];

const autonomyMeanings: Record<AiAgent["autonomy"], string> = {
	"Recommendation only": "It suggests, and a person decides.",
	"Semi-autonomous": "It does part of the work, and a person reviews it.",
	"Autonomous with audit": "It acts alone, and every action is recorded.",
};
const classificationMeanings: Record<AiAgent["classification"], string> = {
	"Clinical decision support": "It informs a clinician, who can check its reasons.",
	"Clinical decision-making": "It could stand in for a clinician’s judgment, so it needs FDA clearance.",
	Operational: "It works on schedules and staffing, never on care.",
};

/** From the least it does alone to the most. */
const autonomyOrder: AiAgent["autonomy"][] = ["Recommendation only", "Semi-autonomous", "Autonomous with audit"];

/** The share of its decided suggestions taken; none when it isn't running or has none. */
function acceptanceRate({ status, outcomes }: AiAgent) {
	if (status !== "running" || !outcomes) return undefined;
	const taken = outcomes.accepted + outcomes.modified;
	return taken + outcomes.declined ? taken / (taken + outcomes.declined) : undefined;
}

/** "77% accepted" over "41 of 53 · 9 elapsed": the rate is never without its count (SYA-031). */
function Acceptance({ agent }: { agent: AiAgent }) {
	if (agent.status !== "running") return <span className='text-muted-foreground'>Not running</span>;
	if (!agent.outcomes) return <span className='text-muted-foreground'>Doesn’t make suggestions</span>;
	const { accepted, modified, declined, elapsed } = agent.outcomes;
	const decided = accepted + modified + declined;
	if (!decided) return <span className='text-muted-foreground'>No suggestions in the last 30 days</span>;
	return (
		<span className='flex flex-col gap-1'>
			<span className='tabular-nums'>{Math.round(((accepted + modified) / decided) * 100)}% accepted</span>
			<span className='text-muted-foreground tabular-nums'>
				{accepted + modified} of {decided}
				{elapsed ? ` · ${elapsed} elapsed` : ""}
			</span>
		</span>
	);
}

function AgentRow({ agent, open, onToggle }: { agent: AiAgent; open: boolean; onToggle: () => void }) {
	const id = React.useId();
	const { prefersReducedMotion } = useMotionPreference();
	// The details' row leaves the table once it has closed, not as it starts to.
	const [shown, setShown] = React.useState(open);
	if (open && !shown) setShown(true);
	return (
		<>
			<TableRow onClick={onToggle} className={cn("cursor-pointer", shown && "[&>td]:border-b-transparent")}>
				<TableCell className='whitespace-normal'>
					<div className='flex items-start gap-2'>
						<ChevronRightIcon aria-hidden='true' className={cn("mt-0.5 size-4 shrink-0 text-icon-subtle transition-transform motion-reduce:transition-none", open && "rotate-90")} />
						<div className='flex min-w-0 flex-col gap-1'>
							<button
								type='button'
								aria-expanded={open}
								aria-controls={id}
								onClick={(event) => {
									event.stopPropagation();
									onToggle();
								}}
								className='self-start rounded-sm text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
							>
								{agent.name}
							</button>
							<span className='font-normal text-muted-foreground'>{agent.job}</span>
						</div>
					</div>
				</TableCell>
				<TableCell className='whitespace-normal'>
					<StatusBadgeTooltip lines={[autonomyMeanings[agent.autonomy]]}>
						<span>{agent.autonomy}</span>
					</StatusBadgeTooltip>
				</TableCell>
				<TableCell className='whitespace-normal'>
					<StatusBadgeTooltip lines={[classificationMeanings[agent.classification]]}>
						<span>{agent.classification}</span>
					</StatusBadgeTooltip>
				</TableCell>
				<TableCell className='whitespace-normal'>
					<Acceptance agent={agent} />
				</TableCell>
			</TableRow>
			<tr id={id} hidden={!shown}>
				<td colSpan={4} className={cn(shown && "border-b border-border")}>
					<AnimatePresence initial={false} onExitComplete={() => setShown(false)}>
						{open ? (
							<motion.div
								variants={prefersReducedMotion ? fadeVariants : expandVariants}
								initial='initial'
								animate='animate'
								exit='exit'
								className='overflow-hidden'
							>
								<dl className='grid grid-cols-1 gap-x-8 gap-y-4 pt-1 pr-6 pb-5 pl-8 sm:grid-cols-2'>
									{agent.statusReason ? <Detail label='Why it isn’t running'>{agent.statusReason}</Detail> : null}
									<Detail label='Reads'>{agent.reads}</Detail>
									<Detail label='Produces'>{agent.produces}</Detail>
									<Detail label='Never does'>{agent.never}</Detail>
									<Detail label='Appears on'>{agent.appearsOn}</Detail>
									{agent.outcomes ? (
										<Detail label='Suggestions, last 30 days'>
											{agent.outcomes.accepted} accepted · {agent.outcomes.modified} modified · {agent.outcomes.declined} declined · {agent.outcomes.elapsed}{" "}
											elapsed
										</Detail>
									) : null}
								</dl>
							</motion.div>
						) : null}
					</AnimatePresence>
				</td>
			</tr>
		</>
	);
}

/** Administration › System: the AI agents, grouped by whether they run. One opens in place at a time (`record` in the address). */
function SystemPanel({ agents }: Pick<AdministrationContext, "agents">) {
	const [openId, setOpenId] = useLocationState<string>("record", "", (value) => (agents.some((agent) => agent.id === value) ? value : undefined));
	const { sortHead, sortRows } = useTableSort<"name" | "autonomy" | "classification" | "acceptance">({ first: { acceptance: "descending" } });
	const running = agents.filter((agent) => agent.status === "running").length;
	return (
		<main className='flex min-w-0 flex-1 flex-col gap-6 p-6'>
			<div className='flex flex-col gap-1'>
				<PageTitle rest={`${running} running`}>{plural(agents.length, "AI agent")}</PageTitle>
				<p className='text-sm text-muted-foreground'>Acceptance is over the last 30 days, across every hospital.</p>
			</div>
			<Table size='md' aria-label='AI agents' className='min-w-[60rem] table-fixed'>
				<TableHeader variant='flat'>
					<TableRow className='hover:bg-transparent'>
						<TableSortHead scope='col' className='w-[38%]' {...sortHead("name")}>
							Agent
						</TableSortHead>
						<TableSortHead scope='col' {...sortHead("autonomy")}>
							What it may do alone
						</TableSortHead>
						<TableSortHead scope='col' {...sortHead("classification")}>
							Classification
						</TableSortHead>
						<TableSortHead scope='col' {...sortHead("acceptance")}>
							Acceptance
						</TableSortHead>
					</TableRow>
				</TableHeader>
				{groups.map(({ status, title }) => {
					// A column sorts the agents inside each group.
					const inGroup = sortRows(
						agents.filter((agent) => agent.status === status),
						{
							name: (agent) => agent.name,
							autonomy: (agent) => autonomyOrder.indexOf(agent.autonomy),
							classification: (agent) => agent.classification,
							acceptance: acceptanceRate,
						},
					);
					if (!inGroup.length) return null;
					return (
						<TableBody key={status}>
							<TableRow className='hover:bg-transparent'>
								<GridSection asChild>
									<th scope='rowgroup' colSpan={4}>
										{title}
									</th>
								</GridSection>
							</TableRow>
							{inGroup.map((agent) => (
								<AgentRow key={agent.id} agent={agent} open={openId === agent.id} onToggle={() => setOpenId(openId === agent.id ? "" : agent.id)} />
							))}
						</TableBody>
					);
				})}
			</Table>
		</main>
	);
}

export { SystemPanel };
