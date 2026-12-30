import * as React from "react";
import { CalendarClockIcon, StethoscopeIcon, type LucideIcon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/data-display/avatar";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { NoData } from "@/components/feedback/no-data";
import { CircleAlertFilledIcon } from "@/components/icons/circle-alert-filled-icon";
import { TriangleAlertSolidIcon } from "@/components/icons/triangle-alert-solid-icon";
import { formatRelativeDate } from "@/lib/relative-date";
import { cn } from "@/lib/utils";

import {
	consultStatusWords,
	type SpecialistConsultStatus,
	type SpecialistConsultUrgency,
} from "../../alert-panel/specialist-consult";
import { openShiftToneClassName, uncoveredShiftBadgeClassName } from "../../shared/uncovered-shift";
import { StatusBadgeTooltip } from "../../shared/status-badge-tooltip";
import { disciplineName } from "../discipline";

// Marketplace › Requests' shared pieces (PRD Marketplace MKT-040): the request's data shapes, its words, and the cells
// the table and the request's details both show, so a status, a shift's hours or a clinician read the same in both.
/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

/** A hospital in the network, for the tabs and the Hospital column. */
type RequestsHospital = {
	id: string;
	name: string;
	/** The state it's in, by name: a clinician needs its license to work there (PRD Marketplace MKT-002). */
	state?: string;
	/** Its time zone (IANA): a request it posts is in its own hours. */
	timeZone?: string;
	/** Who answers a clinician's questions about its shifts (PRD Marketplace MKT-034). */
	contact?: HospitalContact;
	/**
	 * Its policy approves each booking (PRD Marketplace MKT-035): a clinician requests its shifts, and the hospital
	 * approves or declines. Off, the default: an eligible clinician books at once (MKT-021).
	 */
	approvesBookings?: boolean;
};

/** Whom to call or write to at a hospital about a shift. */
type HospitalContact = {
	/** A person or an office: "Nancy Hollis", "Staffing office". */
	name: string;
	/** "Client Administrator". */
	role?: string;
	/** Formatted: "(308) 555-0150". */
	phone: string;
	email?: string;
};

/** The hospital cancelled a shift a clinician had booked (PRD Marketplace MKT-034): what that clinician is told. */
type BookingCancellation = {
	/** Who had it. */
	clinician: RequestAssignee;
	at: string;
	reason: string;
	/** When the clinician opened the message; none while it's unread. */
	seenAt?: string;
	/** They had only requested it, and the hospital hadn't answered yet. */
	beforeAnswer?: boolean;
};

/** A clinician's request to take a shift at a hospital that approves each booking (PRD Marketplace MKT-035). */
type BookingRequest = { clinician: RequestAssignee; at: string };

/** The hospital's answer to a clinician who requested its shift (PRD Marketplace MKT-035): what that clinician is told. */
type BookingAnswer = {
	outcome: "approved" | "declined";
	clinician: RequestAssignee;
	at: string;
	/** Who answered at the hospital: "Nancy Hollis". */
	by?: string;
	/** A decline's, always. */
	reason?: string;
	/** When the clinician opened it; none while it's unread. */
	seenAt?: string;
};

/**
 * A coverage request's status (⚠️ PRD Marketplace MKT-OD-09, an assumption): Open (posted, nobody booked), Awaiting
 * approval (a clinician asked, the hospital hasn't approved; only when the hospital approves each booking, MKT-OD-12),
 * Booked, Completed (the shift happened), Unfilled (its start passed with nobody booked), Cancelled.
 */
type CoverageRequestStatus = "open" | "awaiting" | "booked" | "completed" | "unfilled" | "cancelled";

/** Who took the request: the clinician booked on the shift, or the specialist who accepted the consult. */
type RequestAssignee = {
	/** "Kevin Marsh, MD". */
	name: string;
	/** "Critical Care Physician". */
	role: string;
	initials: string;
	photo?: string;
	tone?: React.ComponentProps<typeof AvatarFallback>["tone"];
};

/** One step in a request's history (PRD Marketplace MKT-043): "Posted by Bridgeport Valley", "Offer sent to …". */
type RequestActivity = {
	id: string;
	/** When it happened (ISO 8601). */
	at: string;
	/** What happened, "Booked by Kevin Marsh, MD". */
	text: string;
	/** Who did it or why, muted under it: "By Ryan Cooper, Operations Lead", "In another consult". */
	detail?: string;
};

type RequestBase = {
	id: string;
	hospitalId: string;
	/** When the hospital posted the request, or the consult was sent (ISO 8601). */
	postedAt: string;
	assignee?: RequestAssignee;
	/** Its history, in any order: the details show it newest first (PRD Marketplace MKT-043). */
	activity?: RequestActivity[];
};

/**
 * A clinician eligible for a shift (PRD Marketplace MKT-002): licensed in the hospital's state, privileged there,
 * credentials current. Only eligible clinicians are ever listed.
 */
type RequestClinician = RequestAssignee & {
	id: string;
	/** Why they're eligible, in words: "Licensed in Nebraska", "Privileged at Bridgeport Valley". */
	credentials: string[];
	/** The shifts they've worked at this hospital. */
	shiftsHere?: number;
	/** Why they can't take this one, though eligible: "Booked at Alliance Community that day". No Send offer then. */
	conflict?: string;
};

/** A shift offered to one clinician by Intercept oversight (PRD Marketplace MKT-044). */
type ShiftOffer = {
	clinicianId: string;
	/** When it was sent (ISO 8601). */
	at: string;
	/** "Ryan Cooper, Operations Lead". */
	by?: string;
};

/** Where a consult's offer to one specialist stands (PRD Specialty Care Access SCA-023, SCA-024). */
type ConsultOfferStatus = "offered" | "accepted" | "declined" | "withdrawn";

/** A consult offered to one specialist: who, where it stands and since when; read only here. */
type ConsultOffer = {
	specialist: RequestAssignee & { id: string };
	status: ConsultOfferStatus;
	/** When it reached this status (ISO 8601). */
	at: string;
	/** A decline's reason: "In another consult". */
	reason?: string;
};

/** A hospital's request to cover a shift (PRD Marketplace MKT-030). */
type CoverageRequest = RequestBase & {
	kind: "coverage";
	/** "Intensivist", "Critical Care RN", "APP"; shown through `disciplineName`. */
	role: string;
	/** "ICU", "Step-down", "ED". */
	unit: string;
	/** The shift's start and end (ISO 8601). */
	start: string;
	end: string;
	/** The hospital's time zone (IANA), so the shift reads in its own hours: "7:00 AM – 7:00 PM MT". */
	timeZone: string;
	/** What the hospital wrote for the clinician: "Two patients on pressors expected". */
	note?: string;
	status: CoverageRequestStatus;
	/** Who could take it, for the details' Matching while it's open (PRD Marketplace MKT-044). */
	eligible?: RequestClinician[];
	/** The offers Intercept oversight already sent. */
	offers?: ShiftOffer[];
	/** Who requested it, while it's Awaiting approval. Nobody is assigned until the hospital approves (MKT-035). */
	bookingRequest?: BookingRequest;
	/** The hospital's answers to those who requested it, oldest first. */
	bookingAnswers?: BookingAnswer[];
	/** Cancelled by the hospital after a clinician booked it. */
	cancellation?: BookingCancellation;
	/** The shift in Administration › Coverage it was posted from (PRD System Administration SYA-042). */
	slotId?: string;
	/** Who at Intercept posted it on the hospital's behalf. None: the hospital posted it. */
	postedBy?: { name: string; role?: string };
};

/** A specialist consult, listed as a request (PRD Marketplace MKT-OD-13; its statuses are Specialty Care Access's). */
type ConsultRequest = RequestBase & {
	kind: "consult";
	/** "Neurology". */
	specialty: string;
	/** The patient's unit, where the specialist is needed: "ED", "ICU". */
	unit?: string;
	urgency: SpecialistConsultUrgency;
	status: SpecialistConsultStatus;
	/**
	 * Taken by a specialist outside the hospital's service agreements (PRD Marketplace MKT-042): where processing its
	 * agreement stands. None when the specialist was within them.
	 */
	agreement?: ConsultAgreement;
	/** Who it was offered to, and where each offer stands (PRD Marketplace MKT-044, read only). */
	offers?: ConsultOffer[];
};

type MarketplaceRequest = CoverageRequest | ConsultRequest;

/** What processing an agreement decided (PRD Marketplace MKT-042): the specialist added to the hospital's service agreements, or not. */
type AgreementOutcome = "added" | "not-added";

/**
 * A consult's agreement, after a specialist outside the hospital's service agreements took it (PRD Marketplace MKT-042,
 * Specialty Care Access SCA-029). The care never waits for it; the Curator processes it after.
 */
type ConsultAgreement = {
	/** None while it's still to process. */
	outcome?: AgreementOutcome;
	/** When it was processed (ISO 8601). */
	at?: string;
	/** Who processed it: "Ryan Cooper, Operations Lead". */
	by?: string;
	/** Why the specialist wasn't added: "Terms not agreed". */
	reason?: string;
};

/* -------------------------------------------------------------------------- */
/* Words and rules                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Each coverage status's word, tone and meaning (PRD Marketplace MKT-031; the meaning shows in the badge's tooltip).
 * `dashed`: nobody is on the shift (Open, Unfilled), so it's drawn as the calendars draw one, a dashed outline in its
 * tone with no fill (`uncoveredShiftBadgeClassName`), on its badge and on the calendar. `className`: a color of its own,
 * over the variant's: Open is brand blue.
 */
const coverageStatusWords: Record<
	CoverageRequestStatus,
	{ label: string; variant: BadgeProps["variant"]; meaning: string; dashed?: boolean; className?: string }
> = {
	open: {
		label: "Open",
		variant: "blue",
		className: openShiftToneClassName,
		dashed: true,
		meaning: "Posted and waiting for coverage. No clinician has booked it yet.",
	},
	awaiting: {
		label: "Awaiting approval",
		variant: "amber",
		meaning: "A clinician asked to take this shift. The hospital hasn't approved it yet.",
	},
	booked: { label: "Booked", variant: "blue", meaning: "A clinician booked this shift. Coverage is secured." },
	completed: { label: "Completed", variant: "green", meaning: "The shift took place." },
	unfilled: { label: "Unfilled", variant: "red", dashed: true, meaning: "The shift started with nobody booked." },
	cancelled: { label: "Cancelled", variant: "secondary", meaning: "The request was cancelled. It no longer needs coverage." },
};

const kindWords: Record<MarketplaceRequest["kind"], string> = {
	coverage: "Shift coverage",
	consult: "Specialist consult",
};

/** Each type's icon on its quick filter, on Requests and Clinician network alike. A consult's is the app's, as the Inbox's filter. */
const kindIcons: Record<MarketplaceRequest["kind"], LucideIcon> = {
	coverage: CalendarClockIcon,
	consult: StethoscopeIcon,
};

/**
 * Status's order when a table sorts by it (PRD Marketplace MKT-040): how far along a request is, a shift's and a
 * consult's steps together. Waiting for someone first, then taken, then done, then ended with nobody.
 */
const statusOrder: MarketplaceRequest["status"][] = [
	"open",
	"requested",
	"awaiting",
	"matched",
	"booked",
	"accepted",
	"in-session",
	"delivered",
	"completed",
	"closed",
	"unfilled",
	"none-available",
	"cancelled",
];
/** The hospital's last answer to a clinician about a shift, if they requested it (PRD Marketplace MKT-035). */
const bookingAnswerFor = (request: CoverageRequest, clinicianName: string) =>
	request.bookingAnswers?.filter((answer) => answer.clinician.name === clinicianName).at(-1);

/** The hospital declined them for this shift: it's not theirs to request again, though it's open to others. */
const wasDeclined = (request: CoverageRequest, clinicianName: string) =>
	bookingAnswerFor(request, clinicianName)?.outcome === "declined";

const statusSortKey = (request: MarketplaceRequest) => statusOrder.indexOf(request.status);

/**
 * Waiting to be fulfilled: nobody has taken it yet, and it can still be taken: a shift Open or Awaiting approval, a
 * consult Requested or Matched. The Waiting chip shows these (PRD Marketplace MKT-040). Not the Unfilled status (a shift
 * that started with nobody booked), which is past waiting.
 */
const isWaiting = (request: MarketplaceRequest) =>
	request.kind === "coverage"
		? request.status === "open" || request.status === "awaiting"
		: request.status === "requested" || request.status === "matched";

/**
 * An open shift: a shift coverage request still Open whose start is ahead, the one record a clinician sees in Open
 * shifts (PRD Marketplace MKT-005). The Open shifts chip shows these, and only these can be offered (MKT-044). Booked,
 * cancelled or started unfilled, it's no longer one, and stays in Requests.
 */
const isOpenShift = (request: MarketplaceRequest): request is CoverageRequest =>
	request.kind === "coverage" && request.status === "open" && new Date(request.start).getTime() > Date.now();

/** A consult whose agreement is still to process: the Agreements to process chip and the row's badge (PRD Marketplace MKT-042). */
const hasAgreementToProcess = (request: MarketplaceRequest): request is ConsultRequest =>
	request.kind === "consult" && Boolean(request.agreement) && !request.agreement?.outcome;

/** The expertise needed: a shift's role ("Intensivist"), a consult's specialty ("Neurology"). */
/** What a request needs, in full: "Advanced Practice Provider (APP)", "Neurology". */
const requestDiscipline = (request: MarketplaceRequest) => (request.kind === "coverage" ? disciplineName(request.role) : request.specialty);

/** "Kevin Marsh, MD" → "Marsh", for the alphabetical order. */
const lastName = (person: RequestAssignee) => person.name.split(",")[0].trim().split(/\s+/).at(-1) ?? person.name;
/** What a table sorts a person by: last name, then the whole name. Nobody ("—"): last (`useTableSort`). */
const lastNameKey = (person?: RequestAssignee | null) => (person ? [lastName(person), person.name] : undefined);
/** By last name, then by the whole name. */
const byLastName = (a: RequestAssignee, b: RequestAssignee) => lastName(a).localeCompare(lastName(b)) || a.name.localeCompare(b.name);

/** The person with their subspecialty after their role: "Neurologist · Vascular neurology". */
const withSubspecialty = (person: RequestAssignee & { subspecialty?: string }): RequestAssignee => ({
	...person,
	role: person.subspecialty ? `${person.role} · ${person.subspecialty}` : person.role,
});

/* -------------------------------------------------------------------------- */
/* Cells, shared by the table and the request's details                       */
/* -------------------------------------------------------------------------- */

/**
 * A cell's two lines, 6px apart: the value in `foreground` over its detail in `muted-foreground` (When's date over its
 * hours, Discipline over its unit). One line without a detail.
 */
function CellLines({ children, detail }: { children: React.ReactNode; detail?: React.ReactNode }) {
	return (
		<div className='flex flex-col gap-1.5 leading-4'>
			<span className='truncate'>{children}</span>
			{detail ? <span className='truncate font-normal text-muted-foreground'>{detail}</span> : null}
		</div>
	);
}

/** "Sun, Dec 27" over "7:00 AM – 7:00 PM MT", in the hospital's own time zone. */
function ShiftWhen({ request }: { request: CoverageRequest }) {
	const { timeZone } = request;
	const day = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone });
	const hour = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone });
	const zone =
		new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "shortGeneric" })
			.formatToParts(new Date(request.start))
			.find((part) => part.type === "timeZoneName")?.value ?? "";
	return (
		<CellLines detail={`${hour.format(new Date(request.start))} – ${hour.format(new Date(request.end))} ${zone}`}>
			{day.format(new Date(request.start))}
		</CellLines>
	);
}

/** The discipline over its unit ("Intensivist" over "ICU"), styled as When's hours; one line for a consult with no unit. */
function RequestDiscipline({ request }: { request: MarketplaceRequest }) {
	return <CellLines detail={request.unit}>{requestDiscipline(request)}</CellLines>;
}

/** A consult's urgency: Emergent and Urgent with their solid mark, Routine as a word. Emergent and Urgent take the Critical and High severities' colors, as the tab's urgent counter does. */
function ConsultUrgency({ urgency }: { urgency: SpecialistConsultUrgency }) {
	if (urgency === "routine") return <>Routine</>;
	const Icon = urgency === "emergent" ? CircleAlertFilledIcon : TriangleAlertSolidIcon;
	return (
		<span className='flex items-center gap-1'>
			<Icon aria-hidden='true' className={cn("size-4 shrink-0", urgency === "emergent" ? "text-severity-critical" : "text-severity-high")} />
			{urgency === "emergent" ? "Emergent" : "Urgent"}
		</span>
	);
}

/** A request's status badge, the table's and the details', with its meaning in a tooltip. */
function RequestStatus({ request }: { request: MarketplaceRequest }) {
	const words = request.kind === "coverage" ? coverageStatusWords[request.status] : consultStatusWords[request.status];
	const dashed = "dashed" in words && words.dashed === true;
	const tone = request.kind === "coverage" ? coverageStatusWords[request.status].className : undefined;
	return (
		<StatusBadgeTooltip lines={[words.meaning]}>
			<Badge variant={words.variant} size='xs' className={cn(dashed && uncoveredShiftBadgeClassName, tone)}>
				{words.label}
			</Badge>
		</StatusBadgeTooltip>
	);
}

/**
 * "Agreement to process", beside a consult's status while its agreement waits for the Curator (PRD Marketplace MKT-042):
 * a mark on the consult, never a status of its own, so the status stays the care's. It explains itself in a tooltip, as
 * the status badges do. Gone once the agreement is processed.
 */
function AgreementBadge() {
	return (
		<StatusBadgeTooltip
			lines={["Taken by a specialist outside the hospital’s service agreements. The care already happened; the agreement is processed after."]}
		>
			<Badge variant='amber' size='xs'>
				Agreement to process
			</Badge>
		</StatusBadgeTooltip>
	);
}

function Assignee({ assignee }: { assignee?: RequestAssignee }) {
	if (!assignee)
		return (
			<span className='text-muted-foreground'>
				<span aria-hidden='true'>—</span>
				<span className='sr-only'>Nobody yet</span>
			</span>
		);
	return (
		<div className='flex min-w-0 items-center gap-2'>
			<Avatar size='md' aria-hidden='true' className='shrink-0'>
				{assignee.photo ? <AvatarImage src={assignee.photo} alt='' /> : null}
				<AvatarFallback tone={assignee.tone}>{assignee.initials}</AvatarFallback>
			</Avatar>
			<div className='flex min-w-0 flex-col gap-1 leading-4'>
				<span className='truncate font-semibold'>{assignee.name}</span>
				<span className='truncate font-normal text-muted-foreground'>{assignee.role}</span>
			</div>
		</div>
	);
}

/** What has happened to a request or an agreement, newest first (PRD Marketplace MKT-043): a dot per step, joined by a rule. */
function ActivityList({ activity = [] }: { activity?: RequestActivity[] }) {
	if (!activity.length) return <NoData>Nothing recorded yet</NoData>;
	// Reversed first, so of two steps in the same moment the later one is on top.
	const newestFirst = [...activity].reverse().sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
	return (
		<ol className='flex flex-col'>
			{newestFirst.map((item, index) => (
				<li key={item.id} className='relative flex gap-3 pb-4 last:pb-0'>
					{/* A dot per step, joined by a rule down to the next (older) one. */}
					<span aria-hidden='true' className='relative flex w-2 shrink-0 justify-center pt-1.5'>
						<span className='size-2 rounded-full bg-icon-subtle' />
						{index < newestFirst.length - 1 ? <span className='absolute top-4 -bottom-4 w-px bg-border' /> : null}
					</span>
					<div className='flex min-w-0 flex-1 items-start justify-between gap-4'>
						<div className='flex min-w-0 flex-col gap-0.5'>
							<span className='text-sm text-foreground'>{item.text}</span>
							{item.detail ? <span className='text-xs text-muted-foreground'>{item.detail}</span> : null}
						</div>
						<span className='shrink-0 text-sm'>
							<Posted at={item.at} />
						</span>
					</div>
				</li>
			))}
		</ol>
	);
}

/** When it was posted, relative ("4 days ago"), the exact time in its tooltip; the page re-renders it each minute. */
function Posted({ at }: { at: string }) {
	const { label, title } = formatRelativeDate(at);
	return (
		<span className='text-muted-foreground' title={title}>
			{label}
		</span>
	);
}

export {
	ActivityList,
	bookingAnswerFor,
	wasDeclined,
	byLastName,
	lastNameKey,
	statusSortKey,
	withSubspecialty,
	AgreementBadge,
	Assignee,
	CellLines,
	ConsultUrgency,
	coverageStatusWords,
	hasAgreementToProcess,
	isOpenShift,
	isWaiting,
	kindIcons,
	kindWords,
	Posted,
	RequestDiscipline,
	requestDiscipline,
	RequestStatus,
	ShiftWhen,
	type AgreementOutcome,
	type BookingAnswer,
	type BookingCancellation,
	type BookingRequest,
	type HospitalContact,
	type ConsultAgreement,
	type ConsultOffer,
	type ConsultOfferStatus,
	type ConsultRequest,
	type CoverageRequest,
	type CoverageRequestStatus,
	type MarketplaceRequest,
	type RequestActivity,
	type RequestAssignee,
	type RequestClinician,
	type RequestsHospital,
	type ShiftOffer,
};
