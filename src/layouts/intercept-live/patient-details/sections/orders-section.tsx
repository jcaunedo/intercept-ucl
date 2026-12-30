import * as React from "react";
import {
	CheckIcon,
	CircleSlashIcon,
	GitForkIcon,
	InfoIcon,
	PencilIcon,
	ShieldCheckIcon,
	SparklesIcon,
	StethoscopeIcon,
	UserRoundCheckIcon,
	XIcon,
	type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/buttons/button";
import { SectionCard } from "@/components/cards/section-card";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { GridSection } from "@/components/data-display/grid-section";
import { SourceLabel } from "@/components/data-display/source-label";
import { Table, TableBody, TableCaption, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { NoData } from "@/components/feedback/no-data";
import { FilterBar, FilterBarChip, FilterBarFilters } from "@/components/forms/filter-bar";
import { Label } from "@/components/forms/label";
import { SearchInput } from "@/components/forms/search-input";
import { Textarea } from "@/components/forms/textarea";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { useTableSort, type SortKey } from "@/lib/hooks/use-table-sort";
import { formatRelativeDate } from "@/lib/relative-date";
import { cn } from "@/lib/utils";

import { formatTime, formatWhen, freshness, matchesSearch, orderStatusVariants } from "../section-parts";

// The Orders section (PRD Patient details PDR-060–PDR-062): order recommendations first, then the active orders from the
// hospital's EMR, read-only. A recommendation is never an order (dashed edge, agent chip, "Recommendation"), never
// places itself, and records its outcome as taken, declined with rationale, or elapsed. A care pathway an alert suggests
// is an order set: it shows here while it's open, its orders listed, and is reviewed in the Pathway panel (DU-23). An
// APP's order that needs supervision waits here for the intensivist's co-signature (PDR-062). The decisions themselves
// are the page's (`order-decisions.ts`). A specialist's recommendation
// (PRD Specialty Care Access SCA-052) is one too, marked with who recommended it instead of the AI chip. Accepting sends it to the EMR
// through write-back for signature (Integrated, PDP-134). Insulin dosing is never proposed here (Spec §8.5).

/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

/** The v1 recommendation classes (PRD PDR-061), and a care pathway's order set accepted in an alert (DU-23). */
type OrderRecommendationKind = "sepsis-bundle" | "electrolyte" | "vent-order" | "glucose" | "care-pathway" | "specialist-consult";

type OrderRecommendationOutcome =
	| {
			kind: "taken";
			at: string;
			by: string;
			/** The order as accepted, when the clinician changed it (Modify). */
			modified?: string;
			/** An APP's supervised order: the intensivist who co-signs it, and when they did. Not sent on before that. */
			cosign?: { by: string; at?: string };
			/** Where write-back is: sent to the hospital's physician (`by`) for signature, or signed in the EMR. */
			writeBack?: { status: "sent" | "signed"; by?: string; at: string };
	  }
	/** `accepted`: declined at the co-signature, by the intensivist, after an APP had accepted it. */
	| { kind: "declined"; at: string; by: string; rationale?: string; accepted?: { by: string; at: string } }
	/** No one acted within its window. */
	| { kind: "elapsed"; at: string };

type OrderRecommendation = {
	id: string;
	/** "Order-Entry Suggestion", "Vent-Order Mismatch". */
	agent: string;
	kind: OrderRecommendationKind;
	/** The proposed order, short. */
	title: string;
	/** The order in full, as it would be written. */
	order: string;
	/** What the order is, for the active list once it's signed. */
	type?: ActiveOrder["type"];
	/** A care pathway's orders, one by one, with the suggested dose of each the clinician changed. */
	orders?: { name: string; dose: string; suggested?: string }[];
	/** When the order should happen by, e.g. the bundle's 6-hour mark. */
	dueAt?: string;
	/** Why, in a sentence. */
	reason: string;
	/** The values that triggered it, each with its source and time. */
	evidence: { label: string; source: string; at: string }[];
	/** The protocol behind it. A specialist's recommendation has none: `recommendedBy` says where it's from. */
	protocol?: { kind: "hospital" | "intercept" | "sep-1" | "glycemic"; name: string };
	/**
	 * A specialist consult's suggestion (PRD Specialty Care Access SCA-052): "Recommended by Allison Nolan, MD, Neurology"
	 * in place of the AI chip, and `detail` ("Neurology consult · Recommendation 1 · Order") in place of the protocol.
	 */
	recommendedBy?: { name: string; specialty: string; detail: string };
	suggestedAt: string;
	/** For an APP, the supervising intensivist co-signs it (PRD PDR-062). */
	needsCosign?: boolean;
	outcome?: OrderRecommendationOutcome;
};

/** An agent that checked and has nothing to recommend, and why (silence has a reason). */
type OrderAgentCheck = { agent: string; result: string; detail: string; at: string };

type ActiveOrder = {
	id: string;
	type: "medication" | "lab" | "imaging" | "respiratory" | "nursing" | "diet";
	name: string;
	details: string;
	orderedBy: string;
	orderedAt: string;
	/** As the EMR names it: "Active", "Collected", "Scheduled", "Pending". */
	status: string;
};

type PatientOrders = {
	hospital: string;
	/** The EMR the orders come from, e.g. "Epic". */
	source: string;
	updatedAt: string;
	/** The hospital permits write-back, so an accepted recommendation goes to the EMR for signature. */
	writeBack: boolean;
	/** The supervising intensivist, who co-signs an APP's accepted recommendations. */
	supervisor?: string;
	/** Who signs Intercept's orders at the hospital: the attending of record. */
	signer?: string;
	recommendations: OrderRecommendation[];
	checks?: OrderAgentCheck[];
	active: ActiveOrder[];
};

/**
 * What the clinician did to a recommendation. The app records it, with who and when. `cosign`: the supervising
 * intensivist co-signed an APP's order; their `decline` turns it down.
 */
type OrderRecommendationAction =
	| { type: "accept" }
	| { type: "modify"; order: string }
	| { type: "decline"; rationale: string }
	| { type: "cosign" };

/** An order set a care pathway suggests (DU-23), from the patient's alert, until it's decided in the Pathway panel. */
type SuggestedOrderSet = {
	id: string;
	/** "CHF exacerbation pathway". */
	title: string;
	/** Why this patient needs it. */
	reason: string;
	/** The protocol it comes from. */
	source: string;
	suggestedAt: string;
	orders: { id: string; name: string; dose: string; evidence?: string }[];
	/** Who co-signs its orders at the hospital. */
	cosigner: string;
	/** Opens it in the Pathway panel, where it's edited, accepted or declined. */
	onReview?: () => void;
};

type OrdersSectionProps = {
	orders: PatientOrders;
	/** Who's signed in. An APP sees co-signature before accepting; an RN sees recommendations read-only (PDR-062). */
	role?: "intensivist" | "app" | "rn";
	/** Their name, as the record has it: what they did reads "you", and an APP's order naming them waits for them. */
	userName?: string;
	/** The order sets waiting for review, from the patient's alerts. */
	orderSets?: SuggestedOrderSet[];
	/** The app records the decision, and the recommendation comes back with its `outcome`. */
	onRecommendationAction?: (recommendation: OrderRecommendation, action: OrderRecommendationAction) => void;
};

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

const kindLabels: Record<OrderRecommendationKind, string> = {
	"sepsis-bundle": "Sepsis bundle",
	electrolyte: "Electrolyte replacement",
	"vent-order": "Vent-order alignment",
	glucose: "Glycemic management",
	"care-pathway": "Care pathway",
	"specialist-consult": "Specialist consult",
};

const protocolLabels: Record<NonNullable<OrderRecommendation["protocol"]>["kind"], string> = {
	hospital: "Hospital protocol",
	intercept: "Intercept protocol",
	"sep-1": "CMS measure",
	glycemic: "Glycemic system criteria",
};

const orderTypes: { type: ActiveOrder["type"]; label: string }[] = [
	{ type: "medication", label: "Medications" },
	{ type: "lab", label: "Labs" },
	{ type: "imaging", label: "Imaging" },
	{ type: "respiratory", label: "Respiratory" },
	{ type: "nursing", label: "Nursing" },
	{ type: "diet", label: "Diet" },
];

/* -------------------------------------------------------------------------- */
/* Recommendation                                                             */
/* -------------------------------------------------------------------------- */

/** An inline form under the actions, like the triage queue's. */
function InlineForm({
	submitLabel,
	submitDisabled,
	onSubmit,
	onCancel,
	children,
}: {
	submitLabel: string;
	submitDisabled?: boolean;
	onSubmit: () => void;
	onCancel: () => void;
	children: React.ReactNode;
}) {
	return (
		<form
			className='flex flex-col gap-3 border-t border-border-muted pt-3'
			onSubmit={(event) => {
				event.preventDefault();
				if (!submitDisabled) onSubmit();
			}}
		>
			{children}
			<div className='flex justify-end gap-2'>
				<Button type='button' variant='ghost' size='sm' onClick={onCancel}>
					Cancel
				</Button>
				<Button type='submit' size='sm' disabled={submitDisabled}>
					{submitLabel}
				</Button>
			</div>
		</form>
	);
}

/** The outcome in words: who did what and when, then each step of its route (co-signature, signature). */
function outcomeLine(
	outcome: OrderRecommendationOutcome,
	source: string,
	who: (name: string) => string,
): { icon: LucideIcon; text: string; details: string[] } {
	switch (outcome.kind) {
		case "taken": {
			const { modified, cosign, writeBack } = outcome;
			return {
				icon: CheckIcon,
				text: `${modified ? "Accepted with changes" : "Accepted"} by ${who(outcome.by)} · ${formatTime(outcome.at)}`,
				details: [
					modified,
					cosign?.at && `Co-signed by ${who(cosign.by)} · ${formatTime(cosign.at)}`,
					cosign && !cosign.at && `Waiting for ${who(cosign.by)} to co-sign`,
					writeBack &&
						(writeBack.status === "signed"
							? `Signed in ${source}${writeBack.by ? ` by ${writeBack.by}` : ""} · ${formatTime(writeBack.at)}`
							: `Sent to ${writeBack.by ?? source} for signature · ${formatTime(writeBack.at)}`),
				].filter((line): line is string => Boolean(line)),
			};
		}
		case "declined":
			return {
				icon: XIcon,
				text: `Declined by ${who(outcome.by)} · ${formatTime(outcome.at)}`,
				details: [
					outcome.rationale && `“${outcome.rationale}”`,
					outcome.accepted && `Accepted by ${who(outcome.accepted.by)} · ${formatTime(outcome.accepted.at)}`,
				].filter((line): line is string => Boolean(line)),
			};
		default:
			return { icon: CircleSlashIcon, text: `Elapsed · no action by ${formatTime(outcome.at)}`, details: [] };
	}
}

function EvidenceList({ evidence, now }: { evidence: OrderRecommendation["evidence"]; now: number | null }) {
	return (
		<div className='flex flex-wrap items-center gap-1.5'>
			<span className='text-xs text-muted-foreground'>Evidence</span>
			<ul className='contents'>
				{evidence.map((item) => (
					<li
						key={item.label}
						className='inline-flex items-baseline gap-1.5 rounded-md border border-border bg-background-subtle px-2 py-0.5'
					>
						<span className='font-mono text-xs text-foreground'>{item.label}</span>
						<SourceLabel className='text-xs text-muted-foreground'>{freshness(item.source, item.at, now)}</SourceLabel>
					</li>
				))}
			</ul>
		</div>
	);
}

/**
 * An open recommendation: what, why, the evidence and protocol, and Accept, Modify, Decline. With `cosigning`, an APP's
 * accepted order in front of the intensivist who supervises it: the same evidence, then Co-sign or Decline.
 */
function RecommendationCard({
	recommendation,
	now,
	role,
	supervisor,
	signer,
	writeBack,
	source,
	cosigning,
	onAction,
}: {
	recommendation: OrderRecommendation;
	now: number | null;
	role: NonNullable<OrdersSectionProps["role"]>;
	supervisor?: string;
	signer?: string;
	writeBack: boolean;
	source: string;
	cosigning?: Extract<OrderRecommendationOutcome, { kind: "taken" }>;
	onAction: (action: OrderRecommendationAction) => void;
}) {
	const id = React.useId();
	const [form, setForm] = React.useState<"modify" | "decline" | null>(null);
	const [order, setOrder] = React.useState(recommendation.order);
	const [rationale, setRationale] = React.useState("");
	const cosign = role === "app" && recommendation.needsCosign && supervisor;
	// What's being signed is the order as the APP accepted it.
	const shownOrder = cosigning?.modified ?? recommendation.order;

	return (
		// A recommendation, never an order (PRD PDR-061): the dashed edge sets it apart, as AI rows in the triage queue.
		<li className='flex flex-col gap-3 rounded-lg border border-dashed border-badge-purple-foreground/50 bg-card p-4'>
			<div className='flex flex-wrap items-center gap-2'>
				{recommendation.recommendedBy ? (
					<Badge variant='teal' size='xs'>
						<StethoscopeIcon aria-hidden='true' />
						Recommended by {recommendation.recommendedBy.name}, {recommendation.recommendedBy.specialty}
					</Badge>
				) : (
					<Badge variant='purple' size='xs'>
						<SparklesIcon aria-hidden='true' />
						AI · {recommendation.agent}
					</Badge>
				)}
				<span className='text-xs font-semibold text-badge-purple-foreground'>Recommendation</span>
				{now !== null ? (
					<span className='ml-auto text-xs text-muted-foreground'>{freshness("Suggested", recommendation.suggestedAt, now)}</span>
				) : null}
			</div>

			<div className='flex flex-col gap-1'>
				<h3 className='text-base font-semibold text-foreground'>{recommendation.title}</h3>
				{/* A specialist's suggestion is written as the order already: its title says it once. */}
				{shownOrder !== recommendation.title || recommendation.dueAt ? (
					<p className='font-mono text-xs text-foreground'>
						{shownOrder !== recommendation.title ? shownOrder : null}
						{recommendation.dueAt ? ` · by ${formatTime(recommendation.dueAt)}` : null}
					</p>
				) : null}
				{cosigning?.modified ? (
					<p className='text-xs text-muted-foreground'>Changed from the recommendation: {recommendation.order}</p>
				) : null}
			</div>
			<p className='text-sm text-foreground'>{recommendation.reason}</p>
			{recommendation.evidence.length ? <EvidenceList evidence={recommendation.evidence} now={now} /> : null}
			<p className='text-xs text-muted-foreground'>
				{recommendation.recommendedBy ? (
					recommendation.recommendedBy.detail
				) : recommendation.protocol ? (
					<>
						{kindLabels[recommendation.kind]} · {protocolLabels[recommendation.protocol.kind]}:{" "}
						<span className='font-medium text-foreground'>{recommendation.protocol.name}</span>
					</>
				) : (
					kindLabels[recommendation.kind]
				)}
			</p>

			{cosigning ? (
				<p className='flex items-start gap-1.5 rounded-md bg-background-subtle px-3 py-2 text-xs text-foreground'>
					<UserRoundCheckIcon aria-hidden='true' className='mt-px size-3.5 shrink-0' />
					Accepted by {cosigning.by}, APP, at {formatTime(cosigning.at)}. It isn't ordered until you co-sign it.
				</p>
			) : null}
			{cosign ? (
				<p className='flex items-start gap-1.5 rounded-md bg-background-subtle px-3 py-2 text-xs text-foreground'>
					<UserRoundCheckIcon aria-hidden='true' className='mt-px size-3.5 shrink-0' />
					Needs co-signature by {supervisor}, your supervising intensivist. Accepting routes it to them.
				</p>
			) : null}

			{role === "rn" ? null : form === "modify" ? (
				<InlineForm
					submitLabel='Accept with changes'
					submitDisabled={!order.trim() || order.trim() === recommendation.order}
					onCancel={() => setForm(null)}
					onSubmit={() => onAction({ type: "modify", order: order.trim() })}
				>
					<div className='flex flex-col gap-1.5'>
						<Label htmlFor={`${id}-order`}>Order</Label>
						<Textarea id={`${id}-order`} rows={2} value={order} onChange={(event) => setOrder(event.target.value)} />
					</div>
				</InlineForm>
			) : form === "decline" ? (
				<InlineForm
					submitLabel={cosigning ? "Decline order" : "Decline recommendation"}
					submitDisabled={!rationale.trim()}
					onCancel={() => setForm(null)}
					onSubmit={() => onAction({ type: "decline", rationale: rationale.trim() })}
				>
					<div className='flex flex-col gap-1.5'>
						<Label htmlFor={`${id}-rationale`}>Why decline?</Label>
						<Textarea id={`${id}-rationale`} rows={2} value={rationale} onChange={(event) => setRationale(event.target.value)} />
					</div>
				</InlineForm>
			) : (
				<div className='flex flex-wrap items-center gap-2'>
					{cosigning ? (
						<Button size='sm' onClick={() => onAction({ type: "cosign" })}>
							<UserRoundCheckIcon aria-hidden='true' />
							Co-sign
						</Button>
					) : (
						<>
							<Button size='sm' onClick={() => onAction({ type: "accept" })}>
								<CheckIcon aria-hidden='true' />
								{cosign ? "Accept and route" : "Accept"}
							</Button>
							<Button variant='outline' size='sm' onClick={() => setForm("modify")}>
								<PencilIcon aria-hidden='true' />
								Modify
							</Button>
						</>
					)}
					<Button variant='ghost' size='sm' onClick={() => setForm("decline")}>
						<XIcon aria-hidden='true' />
						Decline
					</Button>
					{writeBack && !cosign ? (
						<span className='text-xs text-muted-foreground'>
							{signer ? `Goes to ${signer} for signature in ${source}` : `Goes to ${source} for signature`}
						</span>
					) : null}
				</div>
			)}
		</li>
	);
}

/**
 * An order set a care pathway suggests (PRD PDR-061 "Care pathways from an alert"): its orders one by one with the values
 * behind each, its protocol and who co-signs it. It's decided whole in the Pathway panel, where each dose can be edited.
 */
function OrderSetCard({ orderSet, now, readOnly }: { orderSet: SuggestedOrderSet; now: number | null; readOnly: boolean }) {
	return (
		<li className='flex flex-col gap-3 rounded-lg border border-dashed border-badge-purple-foreground/50 bg-card p-4 @min-[60rem]:col-span-2'>
			<div className='flex flex-wrap items-center gap-2'>
				<Badge variant='purple' size='xs'>
					<SparklesIcon aria-hidden='true' />
					AI · Care pathway
				</Badge>
				<span className='text-xs font-semibold text-badge-purple-foreground'>Recommendation</span>
				{now !== null ? (
					<span className='ml-auto text-xs text-muted-foreground'>{freshness("Suggested", orderSet.suggestedAt, now)}</span>
				) : null}
			</div>
			<div className='flex flex-col gap-1'>
				<h3 className='text-base font-semibold text-foreground'>{orderSet.title}</h3>
				<p className='text-sm text-foreground'>{orderSet.reason}</p>
			</div>
			<ul aria-label={`Orders in ${orderSet.title}`} className='flex flex-col divide-y divide-border-muted border-y border-border-muted'>
				{orderSet.orders.map((order) => (
					<li key={order.id} className='grid gap-x-4 gap-y-0.5 py-2 @min-[40rem]:grid-cols-[14rem_1fr]'>
						<span className='text-sm font-medium text-foreground'>{order.name}</span>
						<span className='flex min-w-0 flex-col gap-0.5'>
							<span className='text-sm text-foreground'>{order.dose}</span>
							{order.evidence ? <span className='text-xs text-muted-foreground'>Based on {order.evidence}</span> : null}
						</span>
					</li>
				))}
			</ul>
			<p className='text-xs text-muted-foreground'>
				{kindLabels["care-pathway"]} · <span className='font-medium text-foreground'>{orderSet.source}</span>
			</p>
			{orderSet.onReview ? (
				<div className='flex flex-wrap items-center gap-2'>
					{/* The Care Plan tab's button for the same pathway. */}
					<Button size='sm' variant='outline' onClick={orderSet.onReview}>
						<GitForkIcon aria-hidden='true' />
						{readOnly ? "Open pathway" : "Review pathway"}
					</Button>
					{readOnly ? null : (
						<span className='text-xs text-muted-foreground'>Once accepted, goes to {orderSet.cosigner} for co-signature</span>
					)}
				</div>
			) : null}
		</li>
	);
}

/** An addressed recommendation, compact: what it was, its outcome, and where its signature is. */
function AddressedRow({
	recommendation,
	source,
	who,
}: {
	recommendation: OrderRecommendation & { outcome: OrderRecommendationOutcome };
	source: string;
	who: (name: string) => string;
}) {
	const { outcome } = recommendation;
	const line = outcomeLine(outcome, source, who);
	return (
		<li data-outcome={outcome.kind} className='flex items-start gap-3 py-2.5'>
			<line.icon aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-muted-foreground' />
			<div className='flex min-w-0 flex-1 flex-col gap-0.5'>
				<p className='text-sm text-foreground'>
					<span className='font-medium'>{recommendation.title}</span>
					<span className='text-muted-foreground'>
						{" "}
						·{" "}
						{recommendation.recommendedBy
							? `Recommended by ${recommendation.recommendedBy.name}`
							: kindLabels[recommendation.kind]}
					</span>
				</p>
				<p className='text-xs text-muted-foreground'>{line.text}</p>
				{recommendation.orders ? (
					<ul aria-label={`Orders in ${recommendation.title}`} className='my-0.5 flex flex-col gap-0.5 text-xs text-foreground'>
						{recommendation.orders.map((order) => (
							<li key={order.name}>
								<span className='font-medium'>{order.name}</span> · {order.dose}
								{order.suggested ? <span className='text-muted-foreground'> · changed from {order.suggested}</span> : null}
							</li>
						))}
					</ul>
				) : null}
				{line.details.map((detail) => (
					<p key={detail} className='text-xs text-muted-foreground'>
						{detail}
					</p>
				))}
			</div>
			{outcome.kind === "taken" && outcome.cosign && !outcome.cosign.at ? (
				<Badge variant='amber' size='xs'>
					Awaiting co-signature
				</Badge>
			) : null}
		</li>
	);
}

/* -------------------------------------------------------------------------- */
/* Active orders                                                              */
/* -------------------------------------------------------------------------- */

// The active orders are a grid in the Medications tab's format (`medications-section.tsx`, from the Labs tab's): a 34px
// heading row, a rule between columns, 40px read-only rows, and its six columns (Details takes two), so the rules stay
// put from one tab to the other. Every type has the same columns, so they share one grid, each under its own grid
// section. Status is second, right after the order (PRD Orders PDR-060). No column hides when the page is narrow: under 832px the grid scrolls sideways.

const ruled = "border-l border-border";

type OrderColumn = "name" | "status" | "details" | "by" | "at";

const orderColumns: { id: OrderColumn; label: string; span?: number }[] = [
	{ id: "name", label: "Order" },
	{ id: "status", label: "Status" },
	{ id: "details", label: "Details", span: 2 },
	{ id: "by", label: "Ordered by" },
	{ id: "at", label: "Ordered" },
];

/** The order Status sorts in: what isn't under way yet first. Any other word the EMR has comes after, A–Z. */
const orderStatusOrder = ["Pending", "Scheduled", "Collected", "Active"];

const orderKeys: Record<OrderColumn, (order: ActiveOrder) => SortKey> = {
	name: (order) => order.name,
	status: (order) => {
		const place = orderStatusOrder.indexOf(order.status);
		return [place === -1 ? orderStatusOrder.length : place, order.status];
	},
	details: (order) => order.details,
	// By last name, as every list of people; "James Turner, co-signed by Joanna Smith" is James Turner's.
	by: (order) => [order.orderedBy.split(",")[0].trim().split(" ").at(-1), order.orderedBy],
	at: (order) => Date.parse(order.orderedAt),
};

const COLUMNS = orderColumns.reduce((total, column) => total + (column.span ?? 1), 0);

/**
 * The EMR's active orders by type, read-only (PRD PDR-060), with no card around them. Filtered with the app's filter bar,
 * as Medications: a search, and a chip per type the patient has, one at a time, with All to start.
 */
function ActiveOrders({ orders, now }: { orders: PatientOrders; now: number | null }) {
	const headingId = React.useId();
	const groups = orderTypes
		.map((group) => ({ ...group, orders: orders.active.filter((order) => order.type === group.type) }))
		.filter((group) => group.orders.length);
	const [picked, setPicked] = React.useState<ActiveOrder["type"] | "all">("all");
	const [query, setQuery] = React.useState("");
	// Back to All when the picked type's last order leaves the record, as its chip goes with it.
	const type = groups.some((group) => group.type === picked) ? picked : "all";
	const { sortHead, sortRows } = useTableSort<OrderColumn>({ first: { at: "descending" } });
	// A type the search emptied is left out, so the result reads as one list. A sort runs inside each type.
	const shown = groups
		.filter((group) => type === "all" || group.type === type)
		.map((group) => ({ ...group, orders: sortRows(group.orders.filter((order) => matchesSearch(query, order.name, order.details)), orderKeys) }))
		.filter((group) => group.orders.length);

	return (
		<section aria-labelledby={headingId} className='flex min-w-0 flex-col gap-4'>
			<div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-1'>
				<h2 id={headingId} className='text-base font-semibold text-foreground'>
					Active orders
				</h2>
				<SourceLabel className='text-xs text-muted-foreground'>{freshness(orders.source, orders.updatedAt, now)}</SourceLabel>
			</div>
			{groups.length ? (
				<>
					<FilterBar aria-label='Active order filters'>
						<FilterBarFilters>
							<SearchInput label='Search orders' value={query} onValueChange={setQuery} />
							<FilterBarChip
								pressed={type === "all"}
								onPressedChange={() => setPicked("all")}
								count={groups.reduce((total, group) => total + group.orders.length, 0)}
							>
								All
							</FilterBarChip>
							{groups.map((group) => (
								<FilterBarChip
									key={group.type}
									pressed={type === group.type}
									onPressedChange={(pressed) => setPicked(pressed ? group.type : "all")}
									count={group.orders.length}
								>
									{group.label}
								</FilterBarChip>
							))}
						</FilterBarFilters>
					</FilterBar>
					<p className='-mt-1 text-xs text-muted-foreground'>Orders from {orders.hospital} are read-only here.</p>
				</>
			) : null}
			{!groups.length ? (
				<NoData>No active orders from {orders.hospital}.</NoData>
			) : shown.length ? (
				<Table size='sm' className='min-w-[52rem] table-fixed [--table-head-h:2.125rem] [--table-head-py:0]'>
					<TableCaption className='sr-only'>Active orders from {orders.source}, by type</TableCaption>
					<TableHeader variant='flat'>
						<TableRow className='hover:bg-transparent'>
							{orderColumns.map((column, index) => (
								<TableSortHead
									key={column.id}
									{...sortHead(column.id)}
									scope='col'
									colSpan={column.span}
									className={cn("font-medium", index === 0 ? "w-[30%] @5xl:w-75" : ruled)}
								>
									{column.label}
								</TableSortHead>
							))}
						</TableRow>
					</TableHeader>
					{shown.map((group) => (
						<TableBody key={group.type}>
							<TableRow className='hover:bg-transparent'>
								<GridSection asChild>
									<th scope='rowgroup' colSpan={COLUMNS}>
										{group.label}
									</th>
								</GridSection>
							</TableRow>
							{group.orders.map((order) => (
								<TableRow key={order.id} className='hover:bg-transparent'>
									<TableCell className='whitespace-normal'>{order.name}</TableCell>
									<TableCell className={ruled}>
										<Badge variant={orderStatusVariants[order.status] ?? "secondary"} size='xs'>
											{order.status}
										</Badge>
									</TableCell>
									<TableCell colSpan={2} className={cn("whitespace-normal tabular-nums", ruled)}>
										{order.details}
									</TableCell>
									<TableCell className={cn("whitespace-normal", ruled)}>{order.orderedBy}</TableCell>
									<TableCell className={cn("whitespace-normal tabular-nums", ruled)}>
										{/* In a narrow column the date wraps before the time, never before its AM or PM. */}
										{formatWhen(order.orderedAt, now).replace(/ (?=[AP]M$)/, "\u00a0")}
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					))}
				</Table>
			) : (
				<NoData>No orders match “{query.trim()}”.</NoData>
			)}
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* OrdersSection                                                              */
/* -------------------------------------------------------------------------- */

/**
 * The patient's orders (PRD PDR-060–PDR-062): what waits for the clinician first (an APP's orders to co-sign, the order
 * sets to review, the open recommendations), the agents that checked and found nothing, the ones addressed this shift,
 * then the EMR's active orders by type. Each decision goes to the app (`onRecommendationAction`), which keeps it.
 */
function OrdersSection({ orders, role = "intensivist", userName, orderSets = [], onRecommendationAction }: OrdersSectionProps) {
	const now = useCurrentMinute();
	const who = (name: string) => (name === userName ? "you" : name);
	const { recommendations } = orders;
	const open = recommendations.filter((item) => !item.outcome);
	const cosigning = recommendations.flatMap((item) =>
		role === "intensivist" && item.outcome?.kind === "taken" && item.outcome.cosign && !item.outcome.cosign.at && item.outcome.cosign.by === userName
			? [{ item, outcome: item.outcome }]
			: [],
	);
	const addressed = recommendations
		.filter((item): item is OrderRecommendation & { outcome: OrderRecommendationOutcome } => Boolean(item.outcome))
		.filter((item) => !cosigning.some((waiting) => waiting.item === item))
		.sort((a, b) => b.outcome.at.localeCompare(a.outcome.at));
	const openCount = open.length + orderSets.length;
	const meta = [openCount && `${openCount} open`, cosigning.length && `${cosigning.length} to co-sign`].filter(Boolean).join(" · ");
	const cardProps = {
		now,
		role,
		supervisor: orders.supervisor,
		signer: orders.signer,
		writeBack: orders.writeBack,
		source: orders.source,
	};

	return (
		<div className='@container'>
			<div className='flex flex-col gap-6'>
				<SectionCard title='Recommendations' meta={meta || undefined}>
					{role === "rn" ? (
						<p className='flex items-start gap-1.5 text-sm text-muted-foreground'>
							<InfoIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
							View only. An intensivist or APP accepts or declines recommendations.
						</p>
					) : null}

					{openCount || cosigning.length ? (
						<ul className='grid gap-3 @min-[60rem]:grid-cols-2'>
							{cosigning.map(({ item, outcome }) => (
								<RecommendationCard
									key={`cosign-${item.id}`}
									recommendation={item}
									{...cardProps}
									cosigning={outcome}
									onAction={(action) => onRecommendationAction?.(item, action)}
								/>
							))}
							{orderSets.map((orderSet) => (
								<OrderSetCard key={orderSet.id} orderSet={orderSet} now={now} readOnly={role === "rn"} />
							))}
							{open.map((recommendation) => (
								<RecommendationCard
									key={recommendation.id}
									recommendation={recommendation}
									{...cardProps}
									onAction={(action) => onRecommendationAction?.(recommendation, action)}
								/>
							))}
						</ul>
					) : (
						<NoData>No open recommendations for this patient.</NoData>
					)}

					{orders.checks?.length ? (
						<ul className='flex flex-col gap-2'>
							{orders.checks.map((check) => (
								<li key={check.agent} className='flex items-start gap-2 rounded-md bg-background-subtle px-3 py-2'>
									<ShieldCheckIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-success' />
									<p className='text-sm text-foreground'>
										<span className='font-medium'>{check.agent}</span> · {check.result}
										<span className='block text-xs text-muted-foreground'>
											{check.detail}
											{now !== null ? ` Checked ${formatRelativeDate(check.at, now).label.toLowerCase()}.` : null}
										</span>
									</p>
								</li>
							))}
						</ul>
					) : null}

					{addressed.length ? (
						<div className='flex flex-col'>
							<h3 className='border-b border-border-muted pb-1.5 text-sm font-semibold text-foreground'>Addressed</h3>
							<ul className='flex flex-col divide-y divide-border-muted'>
								{addressed.map((recommendation) => (
									<AddressedRow key={recommendation.id} recommendation={recommendation} source={orders.source} who={who} />
								))}
							</ul>
						</div>
					) : null}
				</SectionCard>

				<ActiveOrders orders={orders} now={now} />
			</div>
		</div>
	);
}

export {
	OrdersSection,
	type ActiveOrder,
	type OrderAgentCheck,
	type OrderRecommendation,
	type OrderRecommendationAction,
	type OrderRecommendationKind,
	type OrderRecommendationOutcome,
	type OrdersSectionProps,
	type PatientOrders,
	type SuggestedOrderSet,
};
