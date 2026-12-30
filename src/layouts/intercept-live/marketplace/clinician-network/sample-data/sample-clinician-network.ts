import { sampleSpecialistNetwork } from "../../../specialist-request/sample-data/sample-specialist-network";
import { sampleShiftClinicians } from "../../sample-data/sample-shift-clinicians";
import type { ClinicianCredential, NetworkClinician } from "../clinician-network-panel";

// Every independent clinician in the Marketplace for the prototype (PRD Marketplace MKT-041): the clinicians who take
// shifts (`sample-shift-clinicians.ts`, the same people Requests offers its open shifts to) and the specialists who take
// consults (the specialist network's, `sample-specialist-network.ts`, with its names, tones, licenses, privileges and
// consult counts), six of them with a flag. Two cardiologists take shifts too, Thomas Garrison (who the prototype signs
// in as) and Julia Moss. Hospitals by id, as `sampleHospitals` names them.

const DAY = 24 * 60 * 60_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

const hospitalIds: Record<string, string> = {
	"Sidney Regional": "sidney",
	"Alliance Community": "alliance",
	"Bridgeport Valley": "bridgeport",
	"Chadron Memorial": "chadron",
	"Regional West": "regional-west",
};

/** How a specialty's clinician is called, as Requests' consults name them: "Neurologist". */
const specialistRole: Record<string, string> = {
	Neurology: "Neurologist",
	Cardiology: "Cardiologist",
	Psychiatry: "Psychiatrist",
	Nephrology: "Nephrologist",
	Endocrinology: "Endocrinologist",
	"Infectious disease": "Infectious Disease Physician",
};

/** Thomas Garrison's credentials, for his Credentials page: the licenses and privileges the network gives him. */
const garrisonCredentials: ClinicianCredential[] = [
	{ id: "license-nebraska", kind: "license", name: "Nebraska", expiresOn: inDays(412) },
	{ id: "privileges-sidney", kind: "privileges", name: "Sidney Regional", expiresOn: inDays(286) },
	{ id: "privileges-alliance", kind: "privileges", name: "Alliance Community", expiresOn: inDays(286) },
	{ id: "privileges-bridgeport", kind: "privileges", name: "Bridgeport Valley", expiresOn: inDays(355) },
	{ id: "privileges-chadron", kind: "privileges", name: "Chadron Memorial", expiresOn: inDays(198) },
	{ id: "privileges-regional-west", kind: "privileges", name: "Regional West", expiresOn: inDays(26) },
	{ id: "board-cardiology", kind: "board", name: "Cardiology", expiresOn: inDays(1240) },
];

/** What a specialist's shifts add to the network's data: the discipline they cover, and the shifts they've worked. */
const specialistShifts: Record<string, Pick<NetworkClinician, "covers" | "shiftsAt" | "credentials" | "consultHours">> = {
	garrison: {
		covers: ["Cardiologist"],
		shiftsAt: { chadron: 3, sidney: 2 },
		credentials: garrisonCredentials,
		// Weekday evenings.
		consultHours: [1, 2, 3, 4, 5].map((day) => ({ day, from: "18:00", to: "23:00" })),
	},
	moss: { covers: ["Cardiologist"], shiftsAt: { chadron: 1 } },
};

/** The specialists' flags, by id: what Credentialing raised on them. */
const specialistFlags: Record<string, NetworkClinician["flags"]> = {
	// Not eligible anywhere until a hospital privileges him (SCA-020).
	brennan: [{ kind: "no-privileges" }],
	// Not eligible for consults until certified (SCA-020).
	vaughn: [{ kind: "not-board-certified", specialty: "Neurology" }],
	holt: [{ kind: "expires", credential: "Privileges at Chadron Memorial", hospitalId: "chadron", on: inDays(16) }],
	// The one on his Credentials page.
	garrison: [
		{
			kind: "expires",
			credential: "Privileges at Regional West",
			hospitalId: "regional-west",
			on: garrisonCredentials.find((credential) => credential.id === "privileges-regional-west")!.expiresOn,
		},
	],
};

const sampleNetworkSpecialists: NetworkClinician[] = sampleSpecialistNetwork.specialists.map((specialist) => ({
	id: specialist.id,
	name: specialist.name,
	role: specialistRole[specialist.specialty] ?? specialist.specialty,
	initials: specialist.initials,
	photo: specialist.photo,
	tone: specialist.tone,
	subspecialty: specialist.subspecialty,
	works: specialist.id in specialistShifts ? ["consult", "coverage"] : ["consult"],
	...specialistShifts[specialist.id],
	licensedIn: specialist.licensedIn,
	privilegedAt: specialist.privilegedAt.map((name) => hospitalIds[name]),
	consultsAt: Object.fromEntries(
		Object.entries(specialist.consultsAt ?? {}).map(([name, count]) => [hospitalIds[name], count]),
	),
	flags: specialistFlags[specialist.id],
}));

const sampleClinicianNetwork: NetworkClinician[] = [...sampleShiftClinicians, ...sampleNetworkSpecialists];

export { sampleClinicianNetwork };
