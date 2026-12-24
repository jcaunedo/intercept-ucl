import { sampleSpecialistNetwork } from "../../../specialist-request/sample-data/sample-specialist-network";
import { sampleShiftClinicians } from "../../sample-data/sample-shift-clinicians";
import type { NetworkClinician } from "../clinician-network-panel";

// Every independent clinician in the Marketplace for the prototype (PRD Marketplace MKT-041): the clinicians who take
// shifts (`sample-shift-clinicians.ts`, the same people Requests offers its open shifts to) and the specialists who take
// consults (the specialist network's, `sample-specialist-network.ts`, with its names, tones, licenses, privileges and
// consult counts), five of them with a flag. Hospitals by id, as `sampleHospitals` names them.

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

/** The specialists' flags, by id: what Credentialing raised on them. */
const specialistFlags: Record<string, NetworkClinician["flags"]> = {
	// Not eligible anywhere until a hospital privileges him (SCA-020).
	brennan: [{ kind: "no-privileges" }],
	// Not eligible for consults until certified (SCA-020).
	vaughn: [{ kind: "not-board-certified", specialty: "Neurology" }],
	holt: [{ kind: "expires", credential: "Privileges at Chadron Memorial", on: inDays(16) }],
};

const sampleNetworkSpecialists: NetworkClinician[] = sampleSpecialistNetwork.specialists.map((specialist) => ({
	id: specialist.id,
	name: specialist.name,
	role: specialistRole[specialist.specialty] ?? specialist.specialty,
	initials: specialist.initials,
	photo: specialist.photo,
	tone: specialist.tone,
	subspecialty: specialist.subspecialty,
	works: ["consult"],
	licensedIn: specialist.licensedIn,
	privilegedAt: specialist.privilegedAt.map((name) => hospitalIds[name]),
	consultsAt: Object.fromEntries(
		Object.entries(specialist.consultsAt ?? {}).map(([name, count]) => [hospitalIds[name], count]),
	),
	flags: specialistFlags[specialist.id],
}));

const sampleClinicianNetwork: NetworkClinician[] = [...sampleShiftClinicians, ...sampleNetworkSpecialists];

export { sampleClinicianNetwork };
