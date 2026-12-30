import * as React from "react";

import type { ConsultHours, NetworkClinician } from "./clinician-network/clinician-network-panel";
import { useRequestsWithAgreements } from "./processed-agreements";
import {
	bookingAnswerFor,
	isOpenShift,
	wasDeclined,
	type BookingAnswer,
	type BookingCancellation,
	type BookingRequest,
	type CoverageRequest,
	type MarketplaceRequest,
	type RequestActivity,
	type RequestAssignee,
	type RequestClinician,
	type RequestsHospital,
	type ShiftOffer,
} from "./requests/requests-parts";

// One record for every side of the Marketplace (PRD Marketplace MKT-005): the shift a hospital posts is the one a
// clinician books and Intercept oversight sees, so what any of them does is kept here, over the requests the app gives,
// and each page reads the requests through `useMarketplaceRequests`. Mock: the app's API holds the requests; what's done
// here lasts until a reload. People are matched by name, as the requests name them; the API has their ids.

/* -------------------------------------------------------------------------- */
/* Rules                                                                      */
/* -------------------------------------------------------------------------- */

type Shift = Pick<CoverageRequest, "role" | "hospitalId" | "start" | "end">;

/**
 * Whether a clinician is eligible for a shift (PRD Marketplace MKT-002): they cover its discipline, are licensed in the
 * hospital's state and privileged there, and no credential it needs has expired. The one rule for what a clinician sees
 * in Open shifts, and for who a hospital's new request reaches.
 */
function isEligibleForShift(clinician: NetworkClinician, shift: Pick<Shift, "role" | "hospitalId">, hospital?: RequestsHospital) {
	return (
		Boolean(clinician.covers?.includes(shift.role)) &&
		clinician.privilegedAt.includes(shift.hospitalId) &&
		(!hospital?.state || clinician.licensedIn.includes(hospital.state)) &&
		!clinician.flags?.some((flag) => flag.kind === "expired" && (!flag.hospitalId || flag.hospitalId === shift.hospitalId))
	);
}

const time = (iso: string) => new Date(iso).getTime();

const overlap = (a: Pick<Shift, "start" | "end">, b: Pick<Shift, "start" | "end">) =>
	time(a.start) < time(b.end) && time(b.start) < time(a.end);

/** The shift a clinician already has at that time, if any: booked, or requested and waiting for the hospital's answer (MKT-035). */
const bookedAtThatTime = (name: string, shift: Pick<Shift, "start" | "end"> & { id?: string }, requests: MarketplaceRequest[]) =>
	requests.find(
		(request): request is CoverageRequest =>
			request.kind === "coverage" &&
			request.id !== shift.id &&
			((request.status === "booked" && request.assignee?.name === name) ||
				(request.status === "awaiting" && request.bookingRequest?.clinician.name === name)) &&
			overlap(request, shift),
	);

/** The clinicians eligible for a shift, as its details list them, with why and the shifts they've worked there. */
const eligibleClinicians = (
	shift: Pick<Shift, "role" | "hospitalId">,
	clinicians: NetworkClinician[],
	hospital?: RequestsHospital,
): RequestClinician[] =>
	clinicians
		.filter((clinician) => isEligibleForShift(clinician, shift, hospital))
		.map(({ id, name, role, initials, photo, tone, shiftsAt }) => ({
			id,
			name,
			role,
			initials,
			photo,
			tone,
			credentials: [hospital?.state ? `Licensed in ${hospital.state}` : "", hospital ? `Privileged at ${hospital.name}` : ""].filter(Boolean),
			shiftsHere: shiftsAt?.[shift.hospitalId] ?? 0,
		}));

/**
 * The open shifts with who among their eligible clinicians can't take them: booked at that time, or declined for that
 * shift by the hospital (MKT-044, MKT-035). `ownHospitalId`: for a
 * hospital's side, which isn't told where else a clinician is booked (MKT-031).
 */
function withConflicts(requests: MarketplaceRequest[], hospitals: RequestsHospital[], ownHospitalId?: string): MarketplaceRequest[] {
	return requests.map((request) => {
		if (!isOpenShift(request) || !request.eligible?.length) return request;
		return {
			...request,
			eligible: request.eligible.map((clinician) => {
				if (clinician.conflict) return clinician;
				if (wasDeclined(request, clinician.name)) return { ...clinician, conflict: "Not approved for this shift" };
				const booked = bookedAtThatTime(clinician.name, request, requests);
				if (!booked) return clinician;
				const where =
					ownHospitalId && booked.hospitalId !== ownHospitalId
						? undefined
						: hospitals.find((hospital) => hospital.id === booked.hospitalId)?.name;
				const has = booked.status === "booked" ? "Booked" : "Requested a shift";
				return { ...clinician, conflict: `${has} ${where ? `at ${where}` : "elsewhere"} at that time` };
			}),
		};
	});
}

/** Until when a clinician can cancel a booking: this long before it starts (⚠️ PRD Marketplace MKT-OD-07, an assumption). */
const cancelCutoffHours = 24;

/** Whether a hospital can cancel its shift: open, awaiting its approval or booked, until it starts (PRD Marketplace MKT-031, MKT-034). */
const canCancelRequest = (request: CoverageRequest, now = Date.now()) =>
	(request.status === "open" || request.status === "awaiting" || request.status === "booked") && time(request.start) > now;

/** A shift a clinician requested and the hospital can still answer: until it starts (PRD Marketplace MKT-035). */
const isToApprove = (request: MarketplaceRequest, now = Date.now()): request is CoverageRequest & { bookingRequest: BookingRequest } =>
	request.kind === "coverage" && request.status === "awaiting" && Boolean(request.bookingRequest) && time(request.start) > now;

/** Whether a booked shift can still be cancelled by its clinician. */
const canCancelBooking = (shift: Pick<Shift, "start">, now: number) => time(shift.start) - now >= cancelCutoffHours * 60 * 60_000;

/* -------------------------------------------------------------------------- */
/* What's done here                                                           */
/* -------------------------------------------------------------------------- */

type ShiftChange = {
	status?: CoverageRequest["status"];
	/** `null`: nobody has it anymore. */
	assignee?: RequestAssignee | null;
	/** `null`: nobody's request is waiting anymore. */
	bookingRequest?: BookingRequest | null;
	/** Every answer so far, the given ones included. */
	bookingAnswers?: BookingAnswer[];
	cancellation?: BookingCancellation;
	offers: ShiftOffer[];
	activity: RequestActivity[];
};

type MarketplaceChanges = {
	/** Requests posted here, newest first. */
	posted: CoverageRequest[];
	changes: Record<string, ShiftChange>;
	/** The hours each clinician takes consults, by their id, once they change them. */
	consultHours: Record<string, ConsultHours[]>;
};

const none: MarketplaceChanges = { posted: [], changes: {}, consultHours: {} };
let current = none;
const listeners = new Set<() => void>();

function commit(next: MarketplaceChanges) {
	current = next;
	listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

const useChanges = () => React.useSyncExternalStore(subscribe, () => current, () => none);

let steps = 0;
const step = (text: string, detail?: string): RequestActivity => ({
	id: `step-${++steps}`,
	at: new Date().toISOString(),
	text,
	detail,
});

function change(
	id: string,
	{ offer, activity, ...next }: Partial<Omit<ShiftChange, "offers" | "activity">> & { offer?: ShiftOffer; activity: RequestActivity[] },
) {
	const before = current.changes[id] ?? { offers: [], activity: [] };
	commit({
		...current,
		changes: {
			...current.changes,
			[id]: {
				...before,
				...next,
				offers: offer ? [...before.offers, offer] : before.offers,
				activity: [...before.activity, ...activity],
			},
		},
	});
}

/**
 * A coverage request is posted (MKT-030): Open at once, on every side. By the hospital, or by Intercept on its behalf
 * (`postedBy`; PRD System Administration SYA-042).
 */
function postCoverageRequest(request: Omit<CoverageRequest, "id" | "kind" | "status" | "postedAt" | "activity">, hospitalName: string, by?: string) {
	const posted: CoverageRequest = {
		...request,
		kind: "coverage",
		id: `posted-${Date.now()}-${++steps}`,
		status: "open",
		postedAt: new Date().toISOString(),
		activity: [
			request.postedBy
				? step(`Posted by Intercept for ${hospitalName}`, `By ${[request.postedBy.name, request.postedBy.role].filter(Boolean).join(", ")}`)
				: step(`Posted by ${hospitalName}`, by ? `By ${by}` : undefined),
			...(request.eligible?.length
				? [step(`Shown to ${request.eligible.length} eligible ${request.eligible.length === 1 ? "clinician" : "clinicians"} in Open shifts`)]
				: []),
		],
	};
	commit({ ...current, posted: [posted, ...current.posted] });
	return posted;
}

/**
 * The hospital no longer needs a shift covered. An open one leaves Open shifts for everyone (MKT-031); one a clinician
 * booked, or requested and is waiting on, leaves their bookings, and they're told at once (MKT-034).
 */
function cancelCoverageRequest({ id, assignee, bookingRequest }: CoverageRequest, hospitalName: string, reason: string, by?: string) {
	const cancelled = step(`Cancelled by ${hospitalName}`, [reason, by ? `By ${by}` : ""].filter(Boolean).join(" · "));
	const clinician = assignee ?? bookingRequest?.clinician;
	if (!clinician) return change(id, { status: "cancelled", activity: [cancelled] });
	change(id, {
		status: "cancelled",
		assignee: null,
		bookingRequest: null,
		cancellation: { clinician, at: cancelled.at, reason, beforeAnswer: !assignee },
		activity: [cancelled, step(`${clinician.name} was told`, "With the reason, other open shifts and who to contact")],
	});
}

/** The clinician opened what they were told about a shift the hospital cancelled: the hospital sees they know (MKT-034). */
function markCancellationSeen({ id, cancellation }: CoverageRequest) {
	if (!cancellation || cancellation.seenAt) return;
	const seen = step(`${cancellation.clinician.name} read the message`);
	change(id, { cancellation: { ...cancellation, seenAt: seen.at }, activity: [seen] });
}

/** An open shift offered to one eligible clinician (MKT-044). It stays open to everyone eligible. */
const sendShiftOffer = (id: string, clinician: Pick<RequestClinician, "id" | "name">, by?: string) =>
	change(id, {
		offer: { clinicianId: clinician.id, at: new Date().toISOString(), by },
		activity: [step(`Offer sent to ${clinician.name}`, by ? `By ${by}` : undefined)],
	});

/** An eligible clinician books an open shift: theirs at once, with no approval (MKT-021). */
const bookShift = (id: string, clinician: RequestAssignee) =>
	change(id, { status: "booked", assignee: clinician, activity: [step(`Booked by ${clinician.name}`)] });

/**
 * An eligible clinician requests a shift at a hospital that approves each booking (MKT-035): it's Awaiting approval, and
 * nobody else can take it until the hospital answers.
 */
function requestShift(id: string, clinician: RequestAssignee) {
	const requested = step(`Requested by ${clinician.name}`);
	change(id, { status: "awaiting", bookingRequest: { clinician, at: requested.at }, activity: [requested] });
}

/** The clinician takes their request back before the hospital answers: the shift is Open again (MKT-035). */
const withdrawShiftRequest = (id: string, clinician: RequestAssignee) =>
	change(id, { status: "open", bookingRequest: null, activity: [step(`Request withdrawn by ${clinician.name}`)] });

/**
 * The hospital answers a clinician's request (MKT-035). Approved, the shift is theirs. Declined, with why, it's Open
 * again to everyone eligible but them. Either way they're told at once.
 */
function answerBookingRequest(request: CoverageRequest, hospitalName: string, answer: { approve: true } | { approve: false; reason: string }, by?: string) {
	const clinician = request.bookingRequest?.clinician;
	if (!clinician || request.status !== "awaiting") return;
	const who = by ? `By ${by}` : "";
	const reason = answer.approve ? undefined : answer.reason;
	const answered = answer.approve
		? step(`Approved by ${hospitalName}`, who || undefined)
		: step(`${clinician.name} not approved`, [reason, who].filter(Boolean).join(" · "));
	change(request.id, {
		status: answer.approve ? "booked" : "open",
		assignee: answer.approve ? clinician : null,
		bookingRequest: null,
		bookingAnswers: [
			...(request.bookingAnswers ?? []),
			{ outcome: answer.approve ? "approved" : "declined", clinician, at: answered.at, by, reason },
		],
		activity: [answered, step(`${clinician.name} was told`, answer.approve ? undefined : "With the reason, other open shifts and who to contact")],
	});
}

/** The clinician opened the hospital's answer: it's no longer unread. */
const markAnswerSeen = (request: CoverageRequest, clinicianName: string) =>
	change(request.id, {
		bookingAnswers: request.bookingAnswers?.map((answer) =>
			answer.clinician.name === clinicianName && !answer.seenAt ? { ...answer, seenAt: new Date().toISOString() } : answer,
		),
		activity: [],
	});

/** The clinician cancels their booking (MKT-022): the shift is Open again, for everyone eligible. */
const cancelBooking = (id: string, clinician: RequestAssignee, reason: string) =>
	change(id, { status: "open", assignee: null, activity: [step(`Booking cancelled by ${clinician.name}`, reason)] });

const setConsultHours = (clinicianId: string, hours: ConsultHours[]) =>
	commit({ ...current, consultHours: { ...current.consultHours, [clinicianId]: hours } });

/** Forgets everything done: between stories run as tests. */
const resetMarketplaceRequests = () => commit(none);

/* -------------------------------------------------------------------------- */
/* Reading them                                                               */
/* -------------------------------------------------------------------------- */

/** The Marketplace's requests with everything done to them here, those posted first: what every page reads. */
function useMarketplaceRequests(given: MarketplaceRequest[]): MarketplaceRequest[] {
	const { posted, changes } = useChanges();
	const merged = React.useMemo(
		() =>
			[...posted, ...given].map((request): MarketplaceRequest => {
				const done = changes[request.id];
				if (request.kind !== "coverage" || !done) return request;
				return {
					...request,
					status: done.status ?? request.status,
					assignee: done.assignee === undefined ? request.assignee : (done.assignee ?? undefined),
					bookingRequest: done.bookingRequest === undefined ? request.bookingRequest : (done.bookingRequest ?? undefined),
					bookingAnswers: done.bookingAnswers ?? request.bookingAnswers,
					cancellation: done.cancellation ?? request.cancellation,
					offers: [...(request.offers ?? []), ...done.offers],
					activity: [...(request.activity ?? []), ...done.activity],
				};
			}),
		[given, posted, changes],
	);
	return useRequestsWithAgreements(merged);
}

/** The shifts hospitals cancelled after a clinician booked them, soonest first. */
const cancelledBookings = (requests: MarketplaceRequest[], clinicianName: string) =>
	requests
		.filter(
			(request): request is CoverageRequest =>
				request.kind === "coverage" && request.status === "cancelled" && request.cancellation?.clinician.name === clinicianName,
		)
		.sort((a, b) => time(a.start) - time(b.start));

/** The shifts a hospital declined a clinician for, still ahead, soonest first (MKT-035). */
const declinedShifts = (requests: MarketplaceRequest[], clinicianName: string, now = Date.now()) =>
	requests
		.filter(
			(request): request is CoverageRequest =>
				request.kind === "coverage" && time(request.start) > now && wasDeclined(request, clinicianName),
		)
		.sort((a, b) => time(a.start) - time(b.start));

/** What a hospital told a clinician about a shift and they haven't opened yet (MKT-034, MKT-035). */
type ShiftNews = { kind: "cancelled" | "declined" | "approved"; shift: CoverageRequest };

function unreadShiftNews(requests: MarketplaceRequest[], clinicianName: string): ShiftNews[] {
	const news = (kind: ShiftNews["kind"], shifts: CoverageRequest[]) => shifts.map((shift) => ({ kind, shift }));
	const unread = (shift: CoverageRequest) => {
		const answer = bookingAnswerFor(shift, clinicianName);
		return answer && !answer.seenAt ? answer.outcome : undefined;
	};
	const cancelled = cancelledBookings(requests, clinicianName).filter((shift) => !shift.cancellation?.seenAt);
	const approved = requests.filter(
		(request): request is CoverageRequest =>
			request.kind === "coverage" &&
			request.status === "booked" &&
			request.assignee?.name === clinicianName &&
			unread(request) === "approved",
	);
	return [
		...news("cancelled", cancelled),
		...news("declined", declinedShifts(requests, clinicianName).filter((shift) => unread(shift) === "declined")),
		...news("approved", approved),
	];
}

/** The hours a clinician takes consults: theirs once changed here, else the ones given. */
const useConsultHours = (clinician: Pick<NetworkClinician, "id" | "consultHours"> | undefined) => {
	const { consultHours } = useChanges();
	return (clinician && consultHours[clinician.id]) ?? clinician?.consultHours ?? noHours;
};

const noHours: ConsultHours[] = [];

export {
	answerBookingRequest,
	bookedAtThatTime,
	bookShift,
	canCancelBooking,
	canCancelRequest,
	cancelBooking,
	cancelCoverageRequest,
	cancelCutoffHours,
	cancelledBookings,
	declinedShifts,
	eligibleClinicians,
	isEligibleForShift,
	isToApprove,
	markAnswerSeen,
	markCancellationSeen,
	postCoverageRequest,
	requestShift,
	resetMarketplaceRequests,
	sendShiftOffer,
	setConsultHours,
	unreadShiftNews,
	useConsultHours,
	useMarketplaceRequests,
	withConflicts,
	withdrawShiftRequest,
	type ShiftNews,
};
