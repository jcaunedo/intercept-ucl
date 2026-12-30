import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
	ArrowUpRightIcon,
	BellRingIcon,
	CheckIcon,
	CloudOffIcon,
	EllipsisIcon,
	FileSignatureIcon,
	HandHelpingIcon,
	InboxIcon,
	PhoneIcon,
	PillIcon,
	StethoscopeIcon,
	UserRoundCheckIcon,
	type LucideIcon,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/data-display/avatar";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { Button } from "@/components/buttons/button";
import { Checkbox } from "@/components/forms/checkbox";
import { Counter } from "@/components/data-display/counter";
import { MessageFamilyIcon } from "@/components/icons/message-family-icon";
import { EmptyState } from "@/components/feedback/empty-state";
import { FilterBar, FilterBarChip, FilterBarControls, FilterBarFilters } from "@/components/forms/filter-bar";
import { Label } from "@/components/forms/label";
import { SearchInput } from "@/components/forms/search-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/forms/select";
import { Textarea } from "@/components/forms/textarea";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/overlays/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/overlays/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/navigation/tabs";
import { Typography } from "@/components/typography/typography";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { useTableSort, type SortKey } from "@/lib/hooks/use-table-sort";
import { expandVariants, fadeVariants, useMotionPreference } from "@/lib/motion";
import { formatRelativeDate } from "@/lib/relative-date";
import { cn } from "@/lib/utils";

import type { TriageAlert, TriageAlertAction, TriageAlertSeverity } from "../monitoring/triage-queue";
import { useCurrentUser } from "../current-user";
import { usePatientNavigation } from "../patient-navigation";
import { useIncomingHandoffs, type IncomingHandoff } from "../shift-handoff/shift-handoff-store";
import { useSpecialistConsultInboxItems } from "./consult-inbox-items";
import { useFamilyMessageInboxItems } from "./family-inbox-items";
import { useHandoffInboxItems } from "./handoff-inbox-items";
import { recommendationOf, useOrderInboxItems } from "./order-inbox-items";
import { decideOrder, useOrderDecider } from "../patient-details/order-decisions";
import type { PatientRecord } from "../patient-details/patient-details";
import type { OrderRecommendationAction } from "../patient-details/sections/orders-section";
import { askForFamilyUpdate } from "../family-update/family-update-store";
import { patientInitials } from "../shared/patient-avatar";
import { usePatientTones } from "../shared/patient-tones";

/* -------------------------------------------------------------------------- */
/* Data                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * What a work item asks for (Spec §6.21; Left Nav Spec: "alerts to acknowledge, AI Scribe drafts to sign, suggested
 * orders, failed EMR write-backs"), plus items handed over from the last shift, follow-ups after discharge (a nurse
 * phone check the readmission risk scheduled, Scenario 6; PRD Inbox INB-002), a specialist's recommendation with
 * suggestions to decide (PRD Specialty Care Access SCA-051) and an APP's order waiting for the intensivist's
 * co-signature (PRD Order entry ORE-030). Alerts come from the alerts themselves.
 */
type InboxItemKind = "signature" | "cosign" | "order" | "consult" | "write-back" | "handoff" | "follow-up" | "family";

/** One work item that isn't an alert. */
type InboxItem = {
	id: string;
	kind: InboxItemKind;
	/** The patient it's about. */
	patientId?: string;
	/** What to act on: "Video consult note", "Repeat lactate". */
	title: string;
	/** Why, or where it came from, in a line. */
	detail?: string;
	/** What produced it: "AI Scribe", "Sepsis bundle", "EHR write-back". */
	source?: string;
	/** `high` ranks it with High alerts; `routine` after them. */
	priority?: "high" | "routine";
	/** ISO 8601. */
	receivedAt: string;
	/** When it's due, ISO 8601. Past it, the row says Overdue. */
	dueAt?: string;
	/** New since the clinician last looked. */
	unread?: boolean;
	/** Completed: when, and by whom when it wasn't the signed-in clinician. */
	done?: { at: string; by?: string };
	/**
	 * Who it's for when that isn't the signed-in clinician, e.g. "Ava Brooks, RN (hub tele-RN)": the row says so, and the
	 * team sees it (a follow-up on the hub tele-RN's list).
	 */
	assignee?: string;
	/**
	 * A suggested order: the patient's order recommendation it is (`records`), so Accept and Decline here decide it on
	 * their Orders tab too, and one decided there is done here.
	 */
	recommendationId?: string;
	/** The patient page's tab the item opens on, e.g. `"discharge"` (a follow-up). The Overview without it. */
	section?: string;
};

/** What the clinician did to an item from the Inbox. */
type InboxItemAction = "done" | "undo" | "decline";

/** The patient a row names. Census and Monitoring patients both fit. */
type InboxPatient = {
	id: string;
	lastName: string;
	firstName?: string;
	hospital?: string;
	unit?: string;
	room?: string;
	bed?: string;
	photo?: string;
};

type InboxPanelProps = {
	/** Work besides alerts: drafts to sign, suggested orders, failed write-backs, handed-over items. */
	items: InboxItem[];
	/** The layout's alerts, the same as Monitoring's: the active ones are to acknowledge, the rest are done. */
	alerts?: TriageAlert[];
	/** To name each row's patient. */
	patients: InboxPatient[];
	/** The patients' records, for their order recommendations: the suggested orders' decisions, and the ones to co-sign. */
	records?: PatientRecord[];
	/** Acknowledge from the Inbox, as from the alert itself. */
	onAlertAction?: (alertId: string, action: TriageAlertAction) => void;
	/** An item marked done, declined or undone, for the app to record. */
	onItemAction?: (itemId: string, action: InboxItemAction) => void;
};

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

/** The rows' filter chips, by what the work is. */
type InboxFilter = "alerts" | InboxItemKind;

const filterLabels: Record<InboxFilter, { label: string; icon: LucideIcon | React.ComponentType<React.SVGProps<SVGSVGElement>> }> = {
	alerts: { label: "Alerts", icon: BellRingIcon },
	signature: { label: "To sign", icon: FileSignatureIcon },
	cosign: { label: "To co-sign", icon: UserRoundCheckIcon },
	order: { label: "Suggested orders", icon: PillIcon },
	consult: { label: "Specialist consults", icon: StethoscopeIcon },
	"write-back": { label: "Write-backs", icon: CloudOffIcon },
	handoff: { label: "Handoff", icon: HandHelpingIcon },
	"follow-up": { label: "Follow-ups", icon: PhoneIcon },
	family: { label: "Family messages", icon: MessageFamilyIcon },
};
const filterOrder: InboxFilter[] = ["alerts", "signature", "cosign", "order", "consult", "write-back", "handoff", "follow-up", "family"];

const severityBadges: Record<TriageAlertSeverity, { label: string; variant: BadgeProps["variant"] }> = {
	critical: { label: "Critical alert", variant: "red" },
	high: { label: "High alert", variant: "amber" },
	medium: { label: "Medium alert", variant: "yellow" },
	low: { label: "Low alert", variant: "sky" },
};

const kindBadges: Record<InboxItemKind, { label: string; variant: BadgeProps["variant"] }> = {
	signature: { label: "To sign", variant: "purple" },
	cosign: { label: "To co-sign", variant: "purple" },
	order: { label: "Suggested order", variant: "blue" },
	consult: { label: "Specialist consult", variant: "teal" },
	"write-back": { label: "Write-back failed", variant: "outline" },
	handoff: { label: "Handoff", variant: "green" },
	"follow-up": { label: "Follow-up", variant: "sky" },
	family: { label: "Family message", variant: "pink" },
};

/** Each item's main action, and what it does. */
const primaryActions: Record<InboxItemKind, { label: string; opens?: boolean }> = {
	signature: { label: "Review", opens: true },
	// Co-signed after reading it: Review opens the order, with its evidence, in the patient's Orders (ORE-030).
	cosign: { label: "Review", opens: true },
	order: { label: "Accept" },
	// A recommendation's suggestions are decided one by one in the patient's Orders (SCA-052), so its button opens them.
	consult: { label: "Review", opens: true },
	"write-back": { label: "Retry" },
	// Nothing to accept (PRD Shift handoff HND-031): the whole handoff was acknowledged at once, so its items are work.
	handoff: { label: "Open", opens: true },
	// A follow-up is done where it's recorded (the patient's Discharge section), so its button opens it there.
	"follow-up": { label: "Open", opens: true },
	// A family message is answered with an update, written beside the chart (PRD Family update FAM-021): Reply opens the
	// patient's page with the family update panel.
	family: { label: "Reply", opens: true },
};

type SortBy = "priority" | "newest" | "due";
const sortLabels: Record<SortBy, string> = { priority: "Priority", newest: "Newest", due: "Due soonest" };

type InboxColumn = "patient" | "item" | "type" | "at";
/**
 * What the Sort menu calls an order only a heading gives, while it's on. The time's latest first is the menu's Newest, so
 * only its other direction is here.
 */
const columnSortLabels: Record<InboxColumn, string> = { patient: "Patient", item: "Item", type: "Type", at: "Oldest" };

/* -------------------------------------------------------------------------- */
/* Rows                                                                       */
/* -------------------------------------------------------------------------- */

/** An alert or an item, as one row of the queue. */
type Row = {
	id: string;
	filter: InboxFilter;
	patientId?: string;
	title: string;
	detail?: string;
	source?: string;
	badge: { label: string; variant: BadgeProps["variant"] };
	/** Lower first: Critical 0, High 1, Medium 2, routine 3, Low 4. */
	rank: number;
	receivedAt: string;
	dueAt?: string;
	unread: boolean;
	done?: { at: string; by?: string };
	alert?: TriageAlert;
	item?: InboxItem;
};

const severityRank: Record<TriageAlertSeverity, number> = { critical: 0, high: 1, medium: 2, low: 4 };

const noRecords: PatientRecord[] = [];

const UNREAD_ALERT_MINUTES = 60;

function alertRow(alert: TriageAlert, now: number): Row {
	const status = alert.status ?? "active";
	// A clinician's concern (Clinician Intuition Alert, Spec §5.6) is an alert from a person: it says so.
	const concern = alert.source.kind === "manual";
	return {
		id: alert.id,
		filter: "alerts",
		patientId: alert.patientId,
		title: alert.title,
		detail: alert.reason ?? alert.recommendation ?? alert.rationale,
		source: concern ? `Concern from ${alert.source.name}` : alert.source.name,
		badge: concern ? { label: "Concern", variant: "sky" } : severityBadges[alert.severity],
		rank: severityRank[alert.severity],
		receivedAt: alert.firedAt,
		dueAt: alert.respondBy,
		unread: status === "active" && now - Date.parse(alert.firedAt) < UNREAD_ALERT_MINUTES * 60_000,
		// Acknowledged, escalated, resolved or declined: nothing left to do here.
		done: status === "active" ? undefined : { at: alert.addressed?.at ?? alert.firedAt, by: alert.addressed?.by },
		alert,
	};
}

function itemRow(item: InboxItem): Row {
	return {
		id: item.id,
		filter: item.kind,
		patientId: item.patientId,
		title: item.title,
		detail: [item.detail, item.assignee && `For ${item.assignee}`].filter(Boolean).join(" · ") || undefined,
		source: item.source,
		badge: kindBadges[item.kind],
		rank: item.priority === "high" ? 1 : 3,
		receivedAt: item.receivedAt,
		dueAt: item.dueAt,
		unread: Boolean(item.unread),
		done: item.done,
		item,
	};
}

const compareRows: Record<"priority" | "due", (a: Row, b: Row) => number> = {
	priority: (a, b) =>
		a.rank - b.rank ||
		Date.parse(a.dueAt ?? "9999") - Date.parse(b.dueAt ?? "9999") ||
		Date.parse(b.receivedAt) - Date.parse(a.receivedAt),
	due: (a, b) =>
		Date.parse(a.dueAt ?? "9999") - Date.parse(b.dueAt ?? "9999") || a.rank - b.rank,
};

/** "Due in 12 min", "Due in 4 h", "Overdue 6 min". */
function dueLabel(dueAt: string, now: number) {
	const minutes = Math.round((Date.parse(dueAt) - now) / 60_000);
	const span = (value: number) => (value >= 90 ? `${Math.round(value / 60)} h` : `${value} min`);
	return minutes < 0 ? { text: `Overdue ${span(-minutes)}`, overdue: true } : { text: `Due in ${span(minutes)}`, overdue: false };
}

const fullName = (patient: InboxPatient) => [patient.firstName, patient.lastName].filter(Boolean).join(" ");
const place = (patient: InboxPatient) =>
	[patient.hospital, patient.unit, patient.bed ?? patient.room].filter(Boolean).join(" · ");

/* -------------------------------------------------------------------------- */
/* Panel                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Intercept Live's Inbox (Left Nav Spec: "one queue: alerts to acknowledge, AI Scribe drafts to sign, suggested orders,
 * failed EMR write-backs"; Spec §6.21 Work Management and Inbox): everything the clinician has to act on, in one table
 * (intercept.ds Inbox table), the most urgent first. Its alerts are the layout's own, so acknowledging one here
 * acknowledges it everywhere. To do and Done; filter by kind, search, sort, and act on several at once. PRD Inbox.
 */
function InboxPanel({ items: itemsProp, alerts = [], patients, records = noRecords, onAlertAction, onItemAction }: InboxPanelProps) {
	const navigation = usePatientNavigation();
	// Specialists' recommendations come in while the app runs, from the consult service (SCA-051).
	const consultItems = useSpecialistConsultInboxItems();
	// Messages from patients' families come in from their link (PRD Family update FAM-021).
	const familyItems = useFamilyMessageInboxItems();
	// Suggested orders as they stand on the patients' Orders tabs, and an APP's orders to co-sign.
	const decider = useOrderDecider();
	const orderItems = useOrderInboxItems(itemsProp, records, decider);
	// What a colleague handed over, once acknowledged; until then, the handoff itself asks for it, over the list.
	const you = useCurrentUser()?.name;
	const incoming = useIncomingHandoffs(you);
	const handoffItems = useHandoffInboxItems(incoming);
	const items = React.useMemo(
		() => [...consultItems, ...familyItems, ...orderItems, ...handoffItems],
		[consultItems, familyItems, orderItems, handoffItems],
	);
	const minute = useCurrentMinute();
	const { prefersReducedMotion } = useMotionPreference();
	const now = minute ?? Date.now();
	const [tab, setTab] = React.useState<"todo" | "done">("todo");
	const [query, setQuery] = React.useState("");
	const [filters, setFilters] = React.useState<ReadonlySet<InboxFilter>>(new Set());
	// Unread, the chip before the kinds (Nov 17, 2026, user's call): the new items only, with any kinds picked. To do only.
	const [unreadOnly, setUnreadOnly] = React.useState(false);
	// To do's order: Priority or Due soonest, until a column sorts it. The Sort menu and the headings are one choice:
	// Newest is Received's latest first, and a heading's own order shows in the menu while it's on (INB-031).
	const [order, setOrder] = React.useState<keyof typeof compareRows>("priority");
	const todoSort = useTableSort<InboxColumn>({ first: { at: "descending" } });
	const doneSort = useTableSort<InboxColumn>({ initial: { column: "at", direction: "descending" } });
	const sortHead = (column: InboxColumn) => {
		const head = (tab === "todo" ? todoSort : doneSort).sortHead(column);
		return {
			...head,
			onSort: () => {
				head.onSort();
				// The loop's third click goes back to the page's default, Priority, whatever the menu had.
				if (tab === "todo") setOrder("priority");
			},
		};
	};
	const newestFirst = todoSort.sort?.column === "at" && todoSort.sort.direction === "descending";
	const columnSort = todoSort.sort && !newestFirst ? todoSort.sort.column : undefined;
	const sortBy: SortBy | InboxColumn = columnSort ?? (newestFirst ? "newest" : order);
	const pickSort = (next: SortBy) => {
		todoSort.setSort(next === "newest" ? { column: "at", direction: "descending" } : null);
		setOrder(next === "newest" ? "priority" : next);
	};
	const [selected, setSelected] = React.useState<ReadonlySet<string>>(new Set());
	// What the clinician did here, over the data, until the app sends the items back.
	const [doneHere, setDoneHere] = React.useState<Record<string, string>>({});
	const [undone, setUndone] = React.useState<ReadonlySet<string>>(new Set());
	// The suggested order being declined: it asks why, as the Orders tab does (PDR-AC-05).
	const [declining, setDeclining] = React.useState<Row | null>(null);
	const [seen, setSeen] = React.useState<ReadonlySet<string>>(new Set());

	// A patient can come from both the census and Monitoring: once each.
	const patientById = React.useMemo(() => new Map(patients.map((patient) => [patient.id, patient])), [patients]);
	const roster = React.useMemo(() => [...patientById.values()], [patientById]);
	// The app's colors (`patient-tones.tsx`), as on the cards.
	const tones = usePatientTones(roster);

	const rows = [...alerts.map((alert) => alertRow(alert, now)), ...items.map(itemRow)].map((row) => {
		const done = undone.has(row.id) ? undefined : doneHere[row.id] ? { at: doneHere[row.id] } : row.done;
		return { ...row, done, unread: row.unread && !seen.has(row.id) && !done };
	});
	const todo = rows.filter((row) => !row.done);
	const done = rows.filter((row) => row.done);
	const criticalCount = todo.filter((row) => row.rank === 0).length;
	const source = tab === "todo" ? todo : done;

	const needle = query.trim().toLowerCase();
	const ofKinds = source.filter((row) => !filters.size || filters.has(row.filter));
	const unreadCount = ofKinds.filter((row) => row.unread).length;
	const matching = ofKinds
		.filter((row) => tab !== "todo" || !unreadOnly || row.unread)
		.filter((row) => {
			if (!needle) return true;
			const patient = row.patientId ? patientById.get(row.patientId) : undefined;
			return [row.title, row.detail, row.source, row.badge.label, patient && fullName(patient), patient?.hospital]
				.join(" ")
				.toLowerCase()
				.includes(needle);
		});
	const rowPatient = (row: Row) => (row.patientId ? patientById.get(row.patientId) : undefined);
	const sortKeys: Record<InboxColumn, (row: Row) => SortKey> = {
		// By last name, as every list of people. An item without a patient is last.
		patient: (row) => [rowPatient(row)?.lastName, rowPatient(row)?.firstName],
		item: (row) => row.title,
		// In the chips' order, the alerts by severity.
		type: (row) => [filterOrder.indexOf(row.filter), row.rank, row.badge.label],
		at: (row) => Date.parse(row.done?.at ?? row.receivedAt),
	};
	const shown =
		tab === "todo"
			? todoSort.sortRows(matching.sort(compareRows[order]), sortKeys)
			: doneSort.sortRows(
					matching.sort((a, b) => Date.parse(b.done!.at) - Date.parse(a.done!.at)),
					sortKeys,
				);
	const selectedRows = shown.filter((row) => selected.has(row.id));

	/** Decides a suggested order on the patient's record, so their Orders tab has it too. */
	const decide = (row: Row, action: OrderRecommendationAction) => {
		const orders = records.find((record) => record.id === row.patientId)?.orders;
		const recommendation = row.item && recommendationOf(row.item, records);
		if (row.patientId && orders && recommendation) decideOrder(row.patientId, orders, recommendation, action, decider);
		else setDoneHere((current) => ({ ...current, [row.id]: new Date().toISOString() }));
		onItemAction?.(row.id, action.type === "decline" ? "decline" : "done");
	};

	const markDone = (rows: Row[]) => {
		// An order to co-sign is done only by co-signing or declining it: until then it isn't ordered.
		const targets = rows.filter((row) => row.item?.kind !== "cosign");
		const at = new Date().toISOString();
		for (const row of targets) {
			if (row.alert) onAlertAction?.(row.alert.id, { type: "acknowledge" });
			else onItemAction?.(row.id, "done");
		}
		setDoneHere((current) => ({ ...current, ...Object.fromEntries(targets.map((row) => [row.id, at])) }));
		setUndone((ids) => new Set([...ids].filter((id) => !targets.some((row) => row.id === id))));
		setSelected(new Set());
	};

	const undo = (row: Row) => {
		if (row.alert) onAlertAction?.(row.alert.id, { type: "unacknowledge" });
		else onItemAction?.(row.id, "undo");
		setDoneHere(({ [row.id]: _removed, ...rest }) => rest);
		setUndone((ids) => new Set(ids).add(row.id));
	};

	const open = (row: Row) => {
		setSeen((ids) => new Set(ids).add(row.id));
		if (!row.patientId || !navigation) return;
		if (row.alert) navigation.openAlert(row.patientId, row.alert.id);
		else navigation.openPatient(row.patientId, undefined, row.item?.section ? { section: row.item.section } : undefined);
		// A family message opens the family update panel on the patient's page, the message above the reply.
		if (row.item?.kind === "family") askForFamilyUpdate(row.patientId);
	};

	const toggleSelected = (id: string, checked: boolean) =>
		setSelected((ids) => {
			const next = new Set(ids);
			if (checked) next.add(id);
			else next.delete(id);
			return next;
		});
	const allSelected = shown.length > 0 && selectedRows.length === shown.length;

	const filterCounts = Object.fromEntries(
		filterOrder.map((filter) => [filter, source.filter((row) => row.filter === filter).length]),
	) as Record<InboxFilter, number>;

	return (
		<>
			{/* To do and Done, right under the header, as the Patients page's hospital bar. */}
			<div className='flex items-center justify-between gap-6 border-b border-border pr-6 pl-4'>
				<Tabs
					value={tab}
					onValueChange={(value) => {
						setTab(value as "todo" | "done");
						setSelected(new Set());
					}}
					className='-mb-px min-w-0'
				>
					<TabsList variant='line' size='lg' aria-label='Inbox'>
						<TabsTrigger
							value='todo'
							aria-label={`To do, ${todo.length} items${criticalCount ? `, ${criticalCount} critical` : ""}`}
						>
							To do
							{todo.length ? (
								// Red while anything critical is waiting (Left Nav Spec: a count that includes critical items).
								<Counter variant={criticalCount ? "critical" : "secondary"} count={todo.length} />
							) : null}
						</TabsTrigger>
						<TabsTrigger value='done'>Done</TabsTrigger>
					</TabsList>
				</Tabs>
				<Typography size='sm' className='hidden shrink-0 text-muted-foreground md:block'>
					What's left goes to the next shift at handoff
				</Typography>
			</div>

			<main className='flex min-w-0 flex-1 flex-col gap-6 p-6'>
				<Typography as='h1' size='2xl' weight='regular' aria-live='polite'>
					{tab === "todo" ? (
						<>
							<span className='font-bold'>
								{todo.length} {todo.length === 1 ? "item" : "items"} to act on
							</span>
							{criticalCount ? <span className='text-severity-critical'> · {criticalCount} critical</span> : null}
						</>
					) : (
						<span className='font-bold'>
							{done.length} done
						</span>
					)}
				</Typography>

				{tab === "todo" && navigation?.openHandoff
					? incoming
							.filter(({ delivery }) => !delivery.acknowledgedAt)
							.map((item) => (
								<HandoffToReview
									key={item.handoff.from.name}
									incoming={item}
									onReview={() => navigation.openHandoff?.(item.handoff.from.name)}
								/>
							))
					: null}

				<FilterBar aria-label='Inbox filters'>
					<FilterBarFilters>
						<SearchInput value={query} onValueChange={setQuery} placeholder='Search inbox' />
						{/* The new items, marked by the same dot as their rows. Done has nothing unread, so it's on To do only. */}
						{tab === "todo" ? (
							<FilterBarChip pressed={unreadOnly} onPressedChange={setUnreadOnly} count={unreadCount}>
								<span aria-hidden='true' className='size-2 shrink-0 rounded-full bg-inbox-unread' />
								Unread
							</FilterBarChip>
						) : null}
						{/* Specialist consults, family messages and orders to co-sign only once one has come in: most shifts have none. */}
						{filterOrder
							.filter((filter) => filter !== "cosign" || orderItems.some((item) => item.kind === "cosign"))
							.filter((filter) => (filter !== "consult" || consultItems.length) && (filter !== "family" || familyItems.length))
							.map((filter) => {
								const { label, icon: Icon } = filterLabels[filter];
								return (
									<FilterBarChip
										key={filter}
										pressed={filters.has(filter)}
										onPressedChange={(pressed) =>
											setFilters((current) => {
												const next = new Set(current);
												if (pressed) next.add(filter);
												else next.delete(filter);
												return next;
											})
										}
										count={filterCounts[filter]}
									>
										<Icon />
										{label}
									</FilterBarChip>
								);
							})}
					</FilterBarFilters>
					{tab === "todo" ? (
						<FilterBarControls>
							<Select value={sortBy} onValueChange={(value) => (value in sortLabels ? pickSort(value as SortBy) : undefined)}>
								<SelectTrigger aria-label='Sort' className='w-40'>
									<SelectValue />
								</SelectTrigger>
								<SelectContent position='popper' align='end'>
									{(Object.keys(sortLabels) as SortBy[]).map((key) => (
										<SelectItem key={key} value={key}>
											{sortLabels[key]}
										</SelectItem>
									))}
									{columnSort ? <SelectItem value={columnSort}>{columnSortLabels[columnSort]}</SelectItem> : null}
								</SelectContent>
							</Select>
						</FilterBarControls>
					) : null}
				</FilterBar>

				{/* Several at once (Spec §6.21 bulk operations): appears with the first row picked. */}
				<AnimatePresence initial={false}>
					{selectedRows.length ? (
						<motion.div
							key='bulk'
							variants={prefersReducedMotion ? fadeVariants : expandVariants}
							initial='initial'
							animate='animate'
							exit='exit'
							className='overflow-hidden'
						>
							<div
								role='region'
								aria-label='Selected items'
								className='flex items-center gap-3 rounded-lg bg-background-subtle px-4 py-2'
							>
								<Typography size='sm' weight='semibold' className='flex-1'>
									{selectedRows.length} selected
								</Typography>
								<Button variant='outline' size='sm' onClick={() => markDone(selectedRows)}>
									<CheckIcon />
									Mark done
								</Button>
								<Button variant='ghost' size='sm' onClick={() => setSelected(new Set())}>
									Clear
								</Button>
							</div>
						</motion.div>
					) : null}
				</AnimatePresence>

				{/* The space between columns grows with the viewport (Nov 17, 2026, user's call: 3x on a wide screen):
				    `--inbox-gap` stays 24px (the cells' own spacing) up to a 1280px viewport, so Item keeps its room there, then
				    grows with it to 72px at 1920px (`7.5vw - 72px`). Every column after the first starts with it, and the fixed columns are widened by the same extra, so their content keeps its room. */}
				{shown.length ? (
					<Table
						size='lg'
						aria-label={tab === "todo" ? "To do" : "Done"}
						className='min-w-[60rem] table-fixed [--inbox-gap:clamp(1.5rem,7.5vw-4.5rem,4.5rem)] [&_:is(td,th):not(:first-child)]:pl-[calc(var(--inbox-gap)-0.75rem)]'
					>
						{/* Each column as wide as its content plus the cells' 24px (Nov 17, 2026, user's calls): Patient fits a name with
						    its full location ("Bridgeport Valley · Med-Surg · Bed 2") and no more; Type the longest badge (Write-back
						    failed, 141px); Received "Due in 24 min"; the actions an Acknowledge-wide button and the "…". Item takes the
						    rest, so the gaps between the right-hand columns stay even. */}
						<colgroup>
							<col className='w-[23rem]' />
							<col />
							<col className='w-[calc(9rem+var(--inbox-gap))]' />
							<col className='w-[calc(6rem+var(--inbox-gap))]' />
							<col className='w-[calc(10rem+var(--inbox-gap))]' />
						</colgroup>
						<TableHeader variant='flat'>
							<TableRow className='hover:bg-transparent'>
								<TableSortHead
									scope='col'
									{...sortHead("patient")}
									leading={
										tab === "todo" ? (
											<Checkbox
												aria-label='Select every item'
												checked={allSelected ? true : selectedRows.length ? "indeterminate" : false}
												onCheckedChange={(checked) =>
													setSelected(checked === true ? new Set(shown.map((row) => row.id)) : new Set())
												}
											/>
										) : undefined
									}
								>
									Patient
								</TableSortHead>
								<TableSortHead scope='col' {...sortHead("item")}>
									Item
								</TableSortHead>
								<TableSortHead scope='col' {...sortHead("type")}>
									Type
								</TableSortHead>
								<TableSortHead scope='col' {...sortHead("at")}>
									{tab === "todo" ? "Received" : "Done"}
								</TableSortHead>
								<TableHead scope='col'>
									<span className='sr-only'>Actions</span>
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{shown.map((row) => {
								const patient = row.patientId ? patientById.get(row.patientId) : undefined;
								const received = formatRelativeDate(row.done?.at ?? row.receivedAt, now);
								const due = !row.done && row.dueAt ? dueLabel(row.dueAt, now) : undefined;
								const primary = row.item ? primaryActions[row.item.kind] : undefined;
								return (
									<TableRow key={row.id} data-state={selected.has(row.id) ? "selected" : undefined}>
										<TableCell>
											<div className='flex items-center gap-2'>
												{tab === "todo" ? (
													<Checkbox
														aria-label={`Select ${row.title}`}
														checked={selected.has(row.id)}
														onCheckedChange={(checked) => toggleSelected(row.id, checked === true)}
													/>
												) : null}
												{/* The Inbox row's unread dot, on To do only: its slot keeps read and unread rows aligned there. Done has
												    no checkbox or dot, so the avatar starts at the row's edge, under the heading (Nov 17, 2026). */}
												{tab === "todo" ? (
													<span
														aria-label={row.unread ? "New" : undefined}
														role={row.unread ? "img" : undefined}
														className={cn("size-2 shrink-0 rounded-full", row.unread && "bg-inbox-unread")}
													/>
												) : null}
												{patient ? (
													<div className='flex min-w-0 items-center gap-2'>
														<Avatar size='md' className='shrink-0'>
															{patient.photo ? <AvatarImage src={patient.photo} alt='' /> : null}
															<AvatarFallback tone={tones.get(patient.id)}>{patientInitials(patient)}</AvatarFallback>
														</Avatar>
														<div className='flex min-w-0 flex-col gap-0.5'>
															{/* Unread: the name bold, as the title (Inbox row State=Unread). */}
															<span className={cn("truncate", row.unread && "font-bold")}>{fullName(patient)}</span>
															<span className='truncate font-normal text-muted-foreground'>{place(patient)}</span>
														</div>
													</div>
												) : (
													<span className='text-muted-foreground'>No patient</span>
												)}
											</div>
										</TableCell>
										<TableCell>
											{/* The item's open target: an alert opens the alert, anything else the patient. */}
											<button
												type='button'
												onClick={() => open(row)}
												className='flex w-full min-w-0 flex-col gap-0.5 rounded-sm text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none'
											>
												<span
													className={cn(
														"truncate hover:underline",
														row.unread ? "font-bold" : "font-semibold",
														row.done && "text-muted-foreground",
													)}
												>
													{row.title}
												</span>
												<span className={cn("truncate", row.done && "text-muted-foreground")}>
													{[row.source, row.detail].filter(Boolean).join(" · ")}
												</span>
											</button>
										</TableCell>
										<TableCell>
											<Badge variant={row.badge.variant} size='xs'>
												{row.item?.kind === "write-back" ? <CloudOffIcon /> : null}
												{row.badge.label}
											</Badge>
										</TableCell>
										<TableCell>
											<div className='flex flex-col gap-0.5'>
												<time dateTime={row.done?.at ?? row.receivedAt} title={received.title}>
													{received.label}
												</time>
												{due ? (
													<span
														className={cn("text-xs", due.overdue ? "text-destructive" : "text-muted-foreground")}
													>
														{due.text}
													</span>
												) : row.done?.by && row.done.by !== you ? (
													<span className='truncate text-xs text-muted-foreground'>by {row.done.by}</span>
												) : null}
											</div>
										</TableCell>
										<TableCell>
											{/* Every row's action button is one width (Acknowledge's), so the buttons line up and the space before
											    them is the same on every row (Nov 17, 2026, user's call). */}
											<div className='flex items-center justify-end gap-4'>
												{row.done ? null : row.alert ? (
													<Button variant='outline' size='sm' className='min-w-28' onClick={() => markDone([row])}>
														Acknowledge
													</Button>
												) : primary ? (
													<Button
														variant='outline'
														size='sm'
														className='min-w-28'
														onClick={() =>
															primary.opens ? open(row) : row.item?.kind === "order" ? decide(row, { type: "accept" }) : markDone([row])
														}
													>
														{primary.label}
													</Button>
												) : null}
												<RowMenu
													row={row}
													onOpen={navigation && row.patientId ? () => open(row) : undefined}
													onOpenPatient={
														navigation && row.patientId && row.alert
															? () => navigation.openPatient(row.patientId!)
															: undefined
													}
													onDone={row.done || row.item?.kind === "cosign" ? undefined : () => markDone([row])}
													onDecline={!row.done && row.item?.kind === "order" ? () => setDeclining(row) : undefined}
													// Only what was done here: an alert someone else addressed isn't the clinician's to undo.
													onUndo={row.done && doneHere[row.id] ? () => undo(row) : undefined}
												/>
											</div>
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				) : (
					<EmptyState
						className='py-16'
						icon={<InboxIcon />}
						title={
							tab === "todo"
								? source.length
									? "Nothing matches"
									: "You're all caught up"
								: source.length
									? "Nothing matches"
									: "Nothing done yet"
						}
						description={
							tab === "todo"
								? source.length
									? "Try another search or filter."
									: "Alerts, drafts to sign and suggested orders will appear here as they come in."
								: source.length
									? "Try another search or filter."
									: "What you complete this shift will appear here."
						}
					/>
				)}
			</main>
			<DeclineOrderDialog
				order={declining}
				onClose={() => setDeclining(null)}
				onDecline={(rationale) => declining && decide(declining, { type: "decline", rationale })}
			/>
		</>
	);
}

/** A colleague's handoff waiting to be reviewed and acknowledged (PRD Shift handoff HND-030). */
function HandoffToReview({ incoming: { handoff, delivery }, onReview }: { incoming: IncomingHandoff; onReview: () => void }) {
	const { from } = handoff;
	const count = delivery.patientIds.length;
	return (
		<section
			aria-label={`Handoff from ${from.name}`}
			className='flex flex-wrap items-center gap-3 rounded-card border border-border bg-background-subtle p-4'
		>
			<Avatar size='md'>
				{from.src ? <AvatarImage src={from.src} alt='' /> : null}
				<AvatarFallback tone={from.tone}>{from.initials}</AvatarFallback>
			</Avatar>
			<div className='flex min-w-0 flex-1 flex-col'>
				<p className='truncate text-base font-semibold'>Handoff from {from.name}</p>
				<p className='text-sm text-muted-foreground'>
					{count} {count === 1 ? "patient" : "patients"}. {from.name} is responsible for them until you acknowledge.
				</p>
			</div>
			<Button size='sm' onClick={onReview}>
				Review handoff
			</Button>
		</section>
	);
}

/** Why a suggested order is declined: the reason is required and goes on the patient's order recommendation (OE-03). */
function DeclineOrderDialog({
	order,
	onClose,
	onDecline,
}: {
	order: Row | null;
	onClose: () => void;
	onDecline: (rationale: string) => void;
}) {
	const id = React.useId();
	const [rationale, setRationale] = React.useState("");
	// The order stays named while the dialog closes.
	const shown = React.useRef(order);
	if (order) shown.current = order;
	React.useEffect(() => {
		if (order) setRationale("");
	}, [order]);
	return (
		<Dialog open={Boolean(order)} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className='w-[480px]'>
				<form
					onSubmit={(event) => {
						event.preventDefault();
						if (!rationale.trim()) return;
						onDecline(rationale.trim());
						onClose();
					}}
				>
					<DialogHeader>
						<DialogTitle>Decline {shown.current?.title}</DialogTitle>
						<DialogDescription>Your reason is kept with the recommendation on the patient's Orders tab.</DialogDescription>
					</DialogHeader>
					<div className='flex flex-col gap-1.5 px-6 pb-6'>
						<Label htmlFor={id}>Why decline?</Label>
						<Textarea id={id} rows={3} value={rationale} onChange={(event) => setRationale(event.target.value)} />
					</div>
					<DialogFooter>
						<DialogClose asChild>
							<Button type='button' variant='outline'>
								Cancel
							</Button>
						</DialogClose>
						<Button type='submit' disabled={!rationale.trim()}>
							Decline order
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

/** A row's "…": open it, its patient, mark done, decline an order, undo. */
function RowMenu({
	row,
	onOpen,
	onOpenPatient,
	onDone,
	onDecline,
	onUndo,
}: {
	row: Row;
	onOpen?: () => void;
	onOpenPatient?: () => void;
	onDone?: () => void;
	onDecline?: () => void;
	onUndo?: () => void;
}) {
	if (!onOpen && !onOpenPatient && !onDone && !onDecline && !onUndo) return <span className='size-8' />;
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				{/* Outlined and 32px, as the row's action (intercept.ds Inbox row). */}
				<Button variant='outline' size='icon-sm' aria-label={`More for ${row.title}`}>
					<EllipsisIcon />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align='end'>
				{onOpen ? (
					<DropdownMenuItem onSelect={onOpen}>
						<ArrowUpRightIcon />
						{row.alert ? "Open alert" : "Open patient"}
					</DropdownMenuItem>
				) : null}
				{onOpenPatient ? (
					<DropdownMenuItem onSelect={onOpenPatient}>
						<ArrowUpRightIcon />
						Open patient
					</DropdownMenuItem>
				) : null}
				{(onOpen || onOpenPatient) && (onDone || onDecline || onUndo) ? <DropdownMenuSeparator /> : null}
				{onDone ? (
					<DropdownMenuItem onSelect={onDone}>
						<CheckIcon />
						{row.alert ? "Acknowledge" : "Mark done"}
					</DropdownMenuItem>
				) : null}
				{onDecline ? (
					<DropdownMenuItem variant='destructive' onSelect={onDecline}>
						Decline order
					</DropdownMenuItem>
				) : null}
				{onUndo ? <DropdownMenuItem onSelect={onUndo}>Move back to To do</DropdownMenuItem> : null}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

export {
	InboxPanel,
	type InboxItem,
	type InboxItemAction,
	type InboxItemKind,
	type InboxPanelProps,
	type InboxPatient,
};
