import { sampleHospitals } from "../../../sample-data/sample-workspace";
import { sampleClinicianNetwork } from "../../clinician-network/sample-data/sample-clinician-network";
import { eligibleClinicians } from "../../marketplace-requests";
import { sampleShiftClinicians } from "../../sample-data/sample-shift-clinicians";
import type { CoverageRequest, MarketplaceRequest, RequestAssignee, RequestClinician } from "../requests-panel";

// Synthetic Marketplace requests across the five Nebraska hospitals (Intercept-Live `Marketplace - Requests` `491:7635`):
// five coverage requests and four specialist consults, built around today so the shifts stay in the coming and past
// days. Every hospital is in Mountain Time. Two consults went to a specialist outside the hospital's service agreements
// (Agreements to process); the specialists are the specialist network's (Nolan, Garrison, Fleming, Porter…), with its
// tones. Each request has its history (MKT-043); Bridgeport's open shift has its eligible clinicians, one already
// offered it, one booked elsewhere that day, and each consult the offers it went out as (MKT-044).
// Sidney approves each booking (MKT-035; `approvesBookings` in `sample-workspace.ts`), so one of its shifts is Awaiting
// approval and its booked ones were requested, then approved.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const mountain = "America/Denver";

/** `minutes` before now, as an ISO string. */
const ago = (minutes: number) => new Date(Date.now() - minutes * MINUTE).toISOString();

const DAY = 24 * 60;

// Independent intensivists and nurses who take Marketplace shifts.
const kevinMarsh: RequestAssignee = { name: "Kevin Marsh, MD", role: "Critical Care Physician", initials: "KM", tone: 7 };
const margaretSimmons: RequestAssignee = { name: "Margaret Simmons, MD", role: "Critical Care Physician", initials: "MS", tone: 4 };

const nebraska = "Licensed in Nebraska";

/** The shifts a clinician has worked at a hospital, from the Clinician network's (`sample-shift-clinicians.ts`). */
const shiftsWorked = (id: string, hospitalId: string) =>
	sampleShiftClinicians.find((clinician) => clinician.id === id)?.shiftsAt?.[hospitalId] ?? 0;
const bridgeportEligible: RequestClinician[] = [
	{
		...kevinMarsh,
		id: "kevin-marsh",
		credentials: [nebraska, "Privileged at Bridgeport Valley"],
		shiftsHere: shiftsWorked("kevin-marsh", "bridgeport"),
	},
	{
		...margaretSimmons,
		id: "margaret-simmons",
		credentials: [nebraska, "Privileged at Bridgeport Valley"],
		shiftsHere: shiftsWorked("margaret-simmons", "bridgeport"),
	},
	{
		name: "Emily Carter, DO",
		role: "Critical Care Physician",
		initials: "EC",
		tone: 6,
		id: "emily-carter",
		credentials: [nebraska, "Privileged at Bridgeport Valley"],
		shiftsHere: shiftsWorked("emily-carter", "bridgeport"),
	},
	{
		name: "Brian Walsh, MD",
		role: "Critical Care Physician",
		initials: "BW",
		tone: 3,
		id: "brian-walsh",
		credentials: [nebraska, "Privileged at Bridgeport Valley"],
		shiftsHere: shiftsWorked("brian-walsh", "bridgeport"),
	},
];

// The specialist network's (sample-specialist-network.ts), same names and tones.
const allisonNolan = { id: "nolan", name: "Allison Nolan, MD", role: "Neurologist", initials: "AN", tone: 8 } as const;
const brianSutton = { id: "sutton", name: "Brian Sutton, MD", role: "Neurologist", initials: "BS", tone: 1 } as const;
const stevenHolt = { id: "holt", name: "Steven Holt, MD", role: "Neurologist", initials: "SH", tone: 4 } as const;
const rachelDunn = { id: "dunn", name: "Rachel Dunn, MD", role: "Neurologist", initials: "RD", tone: 6 } as const;
const thomasGarrison = { id: "garrison", name: "Thomas Garrison, MD", role: "Cardiologist", initials: "TG", tone: 9 } as const;
const juliaMoss = { id: "moss", name: "Julia Moss, MD", role: "Cardiologist", initials: "JM", tone: 10 } as const;
const lauraFleming = { id: "fleming", name: "Laura Fleming, MD", role: "Psychiatrist", initials: "LF", tone: 2 } as const;
const dianePorter = { id: "porter", name: "Diane Porter, MD", role: "Nephrologist", initials: "DP", tone: 5 } as const;

const withoutId = ({ id: _id, ...person }: RequestAssignee & { id: string }): RequestAssignee => person;

// The shifts, so their history can say when they started and ended.
const c1 = shift(5, 7, 19);
const c2 = shift(-4, 7, 19);
const c3 = shift(1, 7, 19);
const c4 = shift(-1, 7, 19);
const c5 = shift(2, 7, 19);


/** Mountain Time's offset from UTC in hours at `time` (−7 in winter, −6 in summer). */
function mountainOffset(time: number) {
	const name = new Intl.DateTimeFormat("en-US", { timeZone: mountain, timeZoneName: "longOffset" })
		.formatToParts(new Date(time))
		.find((part) => part.type === "timeZoneName")?.value;
	const match = name?.match(/GMT([+-])(\d{2}):(\d{2})/);
	return match ? (match[1] === "-" ? -1 : 1) * (Number(match[2]) + Number(match[3]) / 60) : -7;
}

/** A shift `day` days from today, from `start` to `end` o'clock Mountain Time (an `end` before `start` is the next day). */
function shift(day: number, start: number, end: number) {
	const [year, month, date] = new Intl.DateTimeFormat("en-CA", { timeZone: mountain }).format(new Date()).split("-").map(Number);
	const at = (hour: number) => {
		const utcGuess = Date.UTC(year, month - 1, date + day, hour);
		return new Date(utcGuess - mountainOffset(utcGuess) * HOUR).toISOString();
	};
	return { start: at(start), end: at(end > start ? end : end + 24), timeZone: mountain };
}

const sampleRequests: MarketplaceRequest[] = [
	{
		kind: "coverage",
		id: "req-c1",
		hospitalId: "bridgeport",
		role: "Intensivist",
		unit: "ICU",
		...c1,
		status: "open",
		postedAt: ago(4 * DAY),
		eligible: bridgeportEligible,
		offers: [{ clinicianId: "margaret-simmons", at: ago(2 * DAY), by: "Ryan Cooper" }],
		activity: [
			{ id: "c1-1", at: ago(4 * DAY), text: "Posted by Bridgeport Valley", detail: "Karen Mitchell, Client Manager" },
			{ id: "c1-2", at: ago(4 * DAY - 1), text: "Shown to 4 eligible clinicians in Open shifts" },
			{ id: "c1-3", at: ago(2 * DAY), text: "Offer sent to Margaret Simmons, MD", detail: "By Ryan Cooper" },
		],
	},
	{
		kind: "consult",
		id: "req-k1",
		hospitalId: "regional-west",
		specialty: "Nephrology",
		unit: "Med-Surg",
		urgency: "routine",
		status: "requested",
		postedAt: ago(24),
		offers: [{ specialist: dianePorter, status: "offered", at: ago(23) }],
		activity: [
			{ id: "k1-1", at: ago(24), text: "Requested by Regional West", detail: "Jason Hill, MD · Hospitalist" },
			{ id: "k1-2", at: ago(23), text: "Offered to Diane Porter, MD", detail: "Picked by the requesting clinician" },
		],
	},
	{
		kind: "coverage",
		id: "req-c2",
		hospitalId: "alliance",
		role: "Intensivist",
		unit: "ICU",
		...c2,
		status: "completed",
		postedAt: ago(10 * DAY),
		assignee: margaretSimmons,
		activity: [
			{ id: "c2-1", at: ago(10 * DAY), text: "Posted by Alliance Community", detail: "Mark Harris, Client Manager" },
			{ id: "c2-2", at: ago(9 * DAY), text: "Booked by Margaret Simmons, MD" },
			{ id: "c2-3", at: c2.start, text: "Shift started" },
			{ id: "c2-4", at: c2.end, text: "Shift completed" },
		],
	},
	{
		kind: "coverage",
		id: "req-c3",
		hospitalId: "bridgeport",
		role: "Intensivist",
		unit: "ICU",
		...c3,
		status: "booked",
		postedAt: ago(5 * DAY),
		assignee: kevinMarsh,
		activity: [
			{ id: "c3-1", at: ago(5 * DAY), text: "Posted by Bridgeport Valley", detail: "Karen Mitchell, Client Manager" },
			{ id: "c3-2", at: ago(4 * DAY + 3 * 60), text: "Offer sent to Kevin Marsh, MD", detail: "By Ryan Cooper" },
			{ id: "c3-3", at: ago(4 * DAY + 2 * 60), text: "Booked by Kevin Marsh, MD" },
		],
	},
	{
		kind: "coverage",
		id: "req-c4",
		hospitalId: "sidney",
		role: "Critical Care RN",
		unit: "Step-down",
		...c4,
		status: "unfilled",
		postedAt: ago(4 * DAY - 60),
		activity: [
			{ id: "c4-1", at: ago(4 * DAY - 60), text: "Posted by Sidney Regional", detail: "Nancy Hollis, Client Administrator" },
			{ id: "c4-2", at: ago(4 * DAY - 61), text: "Shown to 3 eligible clinicians in Open shifts" },
			{ id: "c4-3", at: c4.start, text: "Shift started with nobody booked" },
		],
	},
	{
		kind: "coverage",
		id: "req-c5",
		hospitalId: "regional-west",
		role: "Critical Care RN",
		unit: "ICU",
		...c5,
		status: "cancelled",
		postedAt: ago(3 * DAY),
		activity: [
			{ id: "c5-1", at: ago(3 * DAY), text: "Posted by Regional West", detail: "Susan Ward, Client Manager" },
			{ id: "c5-2", at: ago(DAY + 4 * 60), text: "Cancelled by Regional West", detail: "Covered by the hospital's own staff" },
		],
	},
	{
		kind: "consult",
		id: "req-k2",
		hospitalId: "chadron",
		specialty: "Psychiatry",
		unit: "ED",
		urgency: "urgent",
		status: "delivered",
		postedAt: ago(43 * 60),
		agreement: {},
		assignee: withoutId(lauraFleming),
		offers: [{ specialist: lauraFleming, status: "accepted", at: ago(43 * 60 - 6) }],
		activity: [
			{ id: "k2-1", at: ago(43 * 60), text: "Requested by Chadron Memorial", detail: "Urgent · ED" },
			{ id: "k2-2", at: ago(43 * 60 - 1), text: "Offered to Laura Fleming, MD", detail: "Picked by the requesting clinician" },
			{ id: "k2-3", at: ago(43 * 60 - 6), text: "Accepted by Laura Fleming, MD", detail: "Outside Chadron Memorial’s service agreements" },
			{ id: "k2-4", at: ago(43 * 60 - 15), text: "Session started" },
			{ id: "k2-5", at: ago(43 * 60 - 58), text: "Recommendation delivered" },
		],
	},
	{
		kind: "consult",
		id: "req-k3",
		hospitalId: "alliance",
		specialty: "Cardiology",
		unit: "ICU",
		urgency: "emergent",
		status: "closed",
		postedAt: ago(32 * 60),
		agreement: {},
		assignee: withoutId(thomasGarrison),
		offers: [
			{ specialist: thomasGarrison, status: "accepted", at: ago(32 * 60 - 2) },
			{ specialist: juliaMoss, status: "withdrawn", at: ago(32 * 60 - 2) },
		],
		activity: [
			{ id: "k3-1", at: ago(32 * 60), text: "Requested by Alliance Community", detail: "Emergent: sent to 2 cardiologists at once" },
			{ id: "k3-2", at: ago(32 * 60 - 2), text: "Accepted by Thomas Garrison, MD", detail: "Julia Moss’s offer withdrawn" },
			{ id: "k3-3", at: ago(32 * 60 - 5), text: "Session started" },
			{ id: "k3-4", at: ago(32 * 60 - 40), text: "Recommendation delivered" },
			{ id: "k3-5", at: ago(29 * 60), text: "Consult closed" },
		],
	},
	{
		kind: "consult",
		id: "req-k4",
		hospitalId: "sidney",
		specialty: "Neurology",
		unit: "ED",
		urgency: "emergent",
		status: "in-session",
		postedAt: ago(38),
		assignee: withoutId(allisonNolan),
		offers: [
			{ specialist: allisonNolan, status: "accepted", at: ago(36) },
			{ specialist: brianSutton, status: "withdrawn", at: ago(36) },
			{ specialist: stevenHolt, status: "declined", at: ago(37), reason: "In another consult" },
			{ specialist: rachelDunn, status: "withdrawn", at: ago(36) },
		],
		activity: [
			{ id: "k4-1", at: ago(38), text: "Requested by Sidney Regional", detail: "Emergent: sent to 4 neurologists at once" },
			{ id: "k4-2", at: ago(37), text: "Declined by Steven Holt, MD", detail: "In another consult" },
			{ id: "k4-3", at: ago(36), text: "Accepted by Allison Nolan, MD", detail: "The other offers withdrawn" },
			{ id: "k4-4", at: ago(33), text: "Session started" },
		],
	},
];

/* -------------------------------------------------------------------------- */
/* More shifts, so Calendar has a month to show                               */
/* -------------------------------------------------------------------------- */

// Shift coverage across the five hospitals from about ten days ago to two weeks ahead: done, booked, cancelled and still
// open, so Requests' Calendar (MKT-040) shows a month of coverage. After the design's nine in the table.

const emilyCarter: RequestAssignee = { name: "Emily Carter, DO", role: "Critical Care Physician", initials: "EC", tone: 6 };
const brianWalsh: RequestAssignee = { name: "Brian Walsh, MD", role: "Critical Care Physician", initials: "BW", tone: 3 };
const laurenBennett: RequestAssignee = { name: "Lauren Bennett, RN", role: "Critical Care RN", initials: "LB", tone: 2 };
const amandaPrice: RequestAssignee = { name: "Amanda Price, RN", role: "Critical Care RN", initials: "AP", tone: 9 };
const hannahCole: RequestAssignee = { name: "Hannah Cole, RN", role: "Critical Care RN", initials: "HC", tone: 8 };
const meganBrooks: RequestAssignee = { name: "Megan Brooks, NP", role: "Nurse Practitioner", initials: "MB", tone: 5 };

const drGarrison: RequestAssignee = { name: "Thomas Garrison, MD", role: "Cardiologist", initials: "TG", tone: 9 };

const hospitalNames: Record<string, string> = {
	"regional-west": "Regional West",
	bridgeport: "Bridgeport Valley",
	alliance: "Alliance Community",
	sidney: "Sidney Regional",
	chadron: "Chadron Memorial",
};

/** A shift's eligible clinicians at a hospital, by the Marketplace's own rule over the Clinician network (MKT-002). */
const eligibleAt = (hospitalId: string, role: string): RequestClinician[] =>
	eligibleClinicians({ hospitalId, role }, sampleClinicianNetwork, sampleHospitals.find((hospital) => hospital.id === hospitalId));

/**
 * One more shift: `day` from today, `hours` Mountain Time, posted `postedDaysAgo`. `person` took it, or, on one Awaiting
 * approval, requested it.
 */
function coverage(
	id: string,
	hospitalId: string,
	role: string,
	unit: string,
	day: number,
	hours: [number, number],
	status: CoverageRequest["status"],
	postedDaysAgo: number,
	person?: RequestAssignee,
): CoverageRequest {
	const when = shift(day, hours[0], hours[1]);
	const posted = ago(postedDaysAgo * DAY);
	const hospital = hospitalNames[hospitalId];
	const eligible = eligibleAt(hospitalId, role);
	const waiting = status === "open" || status === "awaiting";
	// Sidney's policy approves each booking; everywhere else a clinician books at once.
	const { approvesBookings, contact } = sampleHospitals.find((item) => item.id === hospitalId) ?? {};
	const tookAt = ago(postedDaysAgo * DAY - 6 * 60);
	return {
		kind: "coverage",
		id: `req-${id}`,
		hospitalId,
		role,
		unit,
		...when,
		status,
		postedAt: posted,
		assignee: status === "awaiting" ? undefined : person,
		bookingRequest: status === "awaiting" && person ? { clinician: person, at: tookAt } : undefined,
		// A booked or requested one too: it's open again if its clinician cancels or the hospital declines.
		eligible: waiting || status === "booked" ? eligible : undefined,
		activity: [
			{ id: `${id}-1`, at: posted, text: `Posted by ${hospital}` },
			...(waiting
				? [{ id: `${id}-2`, at: ago(postedDaysAgo * DAY - 1), text: `Shown to ${eligible.length} eligible ${eligible.length === 1 ? "clinician" : "clinicians"} in Open shifts` }]
				: []),
			...(person ? [{ id: `${id}-3`, at: tookAt, text: `${approvesBookings ? "Requested" : "Booked"} by ${person.name}` }] : []),
			...(person && approvesBookings && status !== "awaiting"
				? [{ id: `${id}-approved`, at: ago(postedDaysAgo * DAY - 9 * 60), text: `Approved by ${hospital}`, detail: `By ${contact?.name}` }]
				: []),
			...(status === "completed" ? [{ id: `${id}-4`, at: when.end, text: "Shift completed" }] : []),
			...(status === "cancelled"
				? [{ id: `${id}-5`, at: ago(DAY), text: `Cancelled by ${hospital}`, detail: "Covered by the hospital's own staff" }]
				: []),
		],
	};
}

/** An open shift Ryan Cooper offered to one clinician, `minutes` ago. */
const offered = (request: CoverageRequest, person: RequestAssignee, clinicianId: string, minutes: number): CoverageRequest => ({
	...request,
	offers: [{ clinicianId, at: ago(minutes), by: "Ryan Cooper" }],
	activity: [
		...(request.activity ?? []),
		{ id: `${request.id}-offer`, at: ago(minutes), text: `Offer sent to ${person.name}`, detail: "By Ryan Cooper" },
	],
});

const moreShifts: CoverageRequest[] = [
	coverage("c6", "alliance", "Intensivist", "ICU", -9, [19, 7], "completed", 20, kevinMarsh),
	coverage("c7", "sidney", "Critical Care RN", "ICU", -6, [7, 19], "completed", 15, laurenBennett),
	coverage("c8", "chadron", "APP", "Med-Surg", -3, [19, 7], "completed", 11, meganBrooks),
	coverage("c9", "regional-west", "Intensivist", "ICU", -2, [19, 7], "cancelled", 8),
	coverage("c10", "sidney", "Critical Care RN", "ED", 0, [19, 7], "booked", 6, amandaPrice),
	coverage("c11", "alliance", "Critical Care RN", "ICU", 1, [7, 19], "booked", 3, hannahCole),
	coverage("c12", "alliance", "Critical Care RN", "ICU", 1, [19, 7], "open", 2),
	coverage("c13", "chadron", "APP", "Med-Surg", 3, [19, 7], "open", 3),
	coverage("c14", "regional-west", "Intensivist", "ICU", 4, [19, 7], "booked", 9, margaretSimmons),
	coverage("c15", "sidney", "Intensivist", "ICU", 7, [7, 19], "booked", 4, emilyCarter),
	coverage("c16", "bridgeport", "Critical Care RN", "Med-Surg", 6, [19, 7], "open", 1),
	// The day of Bridgeport's first open shift, so Brian Walsh can't take that one.
	coverage("c17", "alliance", "Intensivist", "ICU", 5, [7, 19], "booked", 7, brianWalsh),
	coverage("c18", "sidney", "Critical Care RN", "Step-down", 8, [7, 19], "open", 2),
	coverage("c19", "regional-west", "Critical Care RN", "ICU", 10, [7, 19], "booked", 5, amandaPrice),
	coverage("c20", "chadron", "APP", "ED", 12, [19, 7], "open", 1, undefined),
	coverage("c21", "bridgeport", "Intensivist", "ICU", 13, [7, 19], "open", 0.5),
	// Cardiology shifts, for Thomas Garrison's side (Open shifts, My bookings, Schedule): two he worked, two he has booked,
	// and four open, one at the time of a booking of his and one offered to him.
	coverage("c22", "chadron", "Cardiologist", "ICU", -8, [7, 19], "completed", 18, drGarrison),
	coverage("c23", "sidney", "Cardiologist", "ICU", -5, [7, 19], "completed", 14, drGarrison),
	coverage("c24", "sidney", "Cardiologist", "ICU", 2, [7, 19], "booked", 6, drGarrison),
	coverage("c25", "alliance", "Cardiologist", "ICU", 4, [7, 19], "booked", 5, drGarrison),
	coverage("c26", "bridgeport", "Cardiologist", "ED", 4, [7, 19], "open", 1.5),
	{
		...coverage("c27", "sidney", "Cardiologist", "Step-down", 6, [7, 19], "open", 1),
		note: "Telemetry and Step-down rounds. Echo on site until 5:00 PM.",
	},
	offered(coverage("c28", "chadron", "Cardiologist", "ICU", 9, [19, 7], "open", 2), drGarrison, "garrison", 3 * 60),
	coverage("c29", "regional-west", "Cardiologist", "ICU", 11, [7, 19], "open", 0.8),
	// Awaiting approval: requested by a nurse who has worked there, waiting for Sidney's answer (MKT-035).
	coverage("c30", "sidney", "Critical Care RN", "ICU", 9, [7, 19], "awaiting", 0.5, laurenBennett),
];

sampleRequests.push(...moreShifts);

export { sampleRequests };
