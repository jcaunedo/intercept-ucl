import type { NetworkClinician } from "../clinician-network/clinician-network-panel";

// The independent clinicians who take Marketplace shifts (PRD Marketplace MKT-041): intensivists, critical care nurses
// and APPs, with where they're privileged and the shifts they've worked at each hospital, by hospital id. Requests'
// samples (`requests/sample-data/sample-requests.ts`) take their people from here, so an open shift's eligible
// clinicians, their "shifts here" and the Clinician network agree: whoever an open shift lists is privileged at its
// hospital, and whoever booked or worked one there has worked there. Names, counts and dates are sample data.

const DAY = 24 * 60 * 60_000;

/** `days` from today, as an ISO date: a credential's expiry stays as near as it was written. */
const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

const sampleShiftClinicians: NetworkClinician[] = [
	// Intensivists.
	{
		id: "kevin-marsh",
		name: "Kevin Marsh, MD",
		role: "Critical Care Physician",
		initials: "KM",
		tone: 7,
		works: ["coverage"],
		covers: ["Intensivist"],
		licensedIn: ["Nebraska"],
		privilegedAt: ["bridgeport", "alliance"],
		shiftsAt: { bridgeport: 6, alliance: 3 },
	},
	{
		id: "margaret-simmons",
		name: "Margaret Simmons, MD",
		role: "Critical Care Physician",
		initials: "MS",
		tone: 4,
		works: ["coverage"],
		covers: ["Intensivist"],
		licensedIn: ["Nebraska", "Colorado"],
		privilegedAt: ["bridgeport", "alliance", "regional-west"],
		shiftsAt: { bridgeport: 2, alliance: 5, "regional-west": 1 },
	},
	{
		id: "emily-carter",
		name: "Emily Carter, DO",
		role: "Critical Care Physician",
		initials: "EC",
		tone: 6,
		works: ["coverage"],
		covers: ["Intensivist"],
		licensedIn: ["Nebraska"],
		privilegedAt: ["bridgeport", "sidney"],
		shiftsAt: { sidney: 1 },
	},
	{
		id: "brian-walsh",
		name: "Brian Walsh, MD",
		role: "Critical Care Physician",
		initials: "BW",
		tone: 3,
		works: ["coverage"],
		covers: ["Intensivist"],
		licensedIn: ["Nebraska"],
		privilegedAt: ["bridgeport", "alliance"],
		shiftsAt: { bridgeport: 4, alliance: 2 },
	},
	// Critical care nurses.
	{
		id: "lauren-bennett",
		name: "Lauren Bennett, RN",
		role: "Critical Care RN",
		initials: "LB",
		tone: 2,
		works: ["coverage"],
		covers: ["Critical Care RN"],
		licensedIn: ["Nebraska"],
		privilegedAt: ["sidney", "alliance", "bridgeport"],
		shiftsAt: { sidney: 8, alliance: 1 },
	},
	{
		id: "amanda-price",
		name: "Amanda Price, RN",
		role: "Critical Care RN",
		initials: "AP",
		tone: 9,
		works: ["coverage"],
		covers: ["Critical Care RN"],
		licensedIn: ["Nebraska", "Wyoming"],
		privilegedAt: ["sidney", "regional-west", "alliance", "bridgeport"],
		shiftsAt: { sidney: 4, "regional-west": 2, bridgeport: 1 },
	},
	{
		id: "hannah-cole",
		name: "Hannah Cole, RN",
		role: "Critical Care RN",
		initials: "HC",
		tone: 8,
		works: ["coverage"],
		covers: ["Critical Care RN"],
		licensedIn: ["Nebraska"],
		privilegedAt: ["alliance", "bridgeport", "sidney"],
		shiftsAt: { alliance: 3 },
		flags: [{ kind: "expires", credential: "Nebraska license", on: inDays(23) }],
	},
	// Advanced practice providers.
	{
		id: "megan-brooks",
		name: "Megan Brooks, NP",
		role: "Nurse Practitioner",
		initials: "MB",
		tone: 5,
		works: ["coverage"],
		covers: ["APP"],
		licensedIn: ["Nebraska"],
		privilegedAt: ["chadron"],
		shiftsAt: { chadron: 5 },
	},
	{
		id: "nathan-ellis",
		name: "Nathan Ellis, PA",
		role: "Physician Assistant",
		initials: "NE",
		tone: 1,
		works: ["coverage"],
		covers: ["APP"],
		licensedIn: ["Nebraska"],
		privilegedAt: ["chadron"],
		flags: [{ kind: "expires", credential: "Privileges at Chadron Memorial", hospitalId: "chadron", on: inDays(13) }],
	},
];

export { sampleShiftClinicians };
