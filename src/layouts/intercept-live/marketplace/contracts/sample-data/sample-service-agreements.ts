import { sampleSpecialistNetwork } from "../../../specialist-request/sample-data/sample-specialist-network";
import { sampleClinicianNetwork } from "../../clinician-network/sample-data/sample-clinician-network";
import type { ServiceAgreement } from "../contracts-panel";

// Each hospital's service agreement for the prototype (PRD Marketplace MKT-045). Who is within each one is the
// specialist network's `agreements`, the same list Request specialist ranks by, so a specialist reads as inside or
// outside a hospital's agreements everywhere; their roles and consult counts are the Clinician network's. The terms are
// sample data, set from today so Bridgeport Valley's is always due for renewal in 24 days.

const DAY = 24 * 60 * 60_000;
const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

const added = "By Joanna Smith";

/** By hospital: how long ago it started and when it ends, in days, and the specialists added after it started. */
const terms: Record<string, { hospitalId: string; started: number; ends: number; addedLater?: Record<string, number> }> = {
	"Sidney Regional": { hospitalId: "sidney", started: 420, ends: 310, addedLater: { porter: 96, fleming: 41 } },
	"Alliance Community": { hospitalId: "alliance", started: 610, ends: 120, addedLater: { moss: 205 } },
	"Bridgeport Valley": { hospitalId: "bridgeport", started: 706, ends: 24 },
	"Chadron Memorial": { hospitalId: "chadron", started: 330, ends: 400, addedLater: { moss: 64 } },
	"Regional West": { hospitalId: "regional-west", started: 88, ends: 642 },
};

const sampleServiceAgreements: ServiceAgreement[] = sampleSpecialistNetwork.hospitals.map((hospital) => {
	const { hospitalId, started, ends, addedLater = {} } = terms[hospital.name];
	const specialists = hospital.agreements.map((id) => {
		const clinician = sampleClinicianNetwork.find((person) => person.id === id)!;
		return {
			id,
			name: clinician.name,
			role: clinician.role,
			subspecialty: clinician.subspecialty,
			specialty: sampleSpecialistNetwork.specialists.find((specialist) => specialist.id === id)!.specialty,
			initials: clinician.initials,
			photo: clinician.photo,
			tone: clinician.tone,
			addedAt: inDays(-(addedLater[id] ?? started)),
			consultsHere: clinician.consultsAt?.[hospitalId],
		};
	});
	const later = specialists.filter((specialist) => specialist.id in addedLater);
	const atStart = specialists.length - later.length;
	return {
		id: `agreement-${hospitalId}`,
		hospitalId,
		startsOn: inDays(-started),
		endsOn: inDays(ends),
		specialists,
		activity: [
			{ id: `${hospitalId}-start`, at: inDays(-started), text: "Agreement started", detail: `With ${atStart} specialists` },
			...later.map((specialist) => ({
				id: `${hospitalId}-${specialist.id}`,
				at: specialist.addedAt,
				text: `${specialist.name} added`,
				detail: added,
			})),
		],
	};
});

export { sampleServiceAgreements };
