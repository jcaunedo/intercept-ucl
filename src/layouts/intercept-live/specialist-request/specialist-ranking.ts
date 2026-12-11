import type { AvatarFallbackProps } from "@/components/data-display/avatar";

import type { SpecialistConsultUrgency } from "../alert-panel/specialist-consult";

// Who can take a specialist consult, and in what order they're recommended (PRD Specialty Care Access §4.2). Two
// things, kept apart: eligibility is a rule (SCA-020), never a judgment, so a specialist missing a license, privileges
// or board certification is never offered; the ranking is a recommendation (SCA-025), which orders the eligible list by
// the consult's urgency and says why with facts the clinician can check (SCA-027), never a score. The platform runs
// these on the server with the network's configured rules (SCA-028); this is the reference the request form is built
// on, with the defaults the PRD proposes.

/* -------------------------------------------------------------------------- */
/* Data shapes (the specialist network's API fills these)                     */
/* -------------------------------------------------------------------------- */

/** Whether the specialist can take a consult now: "Available now", "In a consult · free in about 20 min", "Off until 7:00 AM". */
type SpecialistAvailability =
	| { kind: "now" }
	| { kind: "busy"; freeInMinutes: number }
	| { kind: "off"; until: string };

/** One specialist in Intercept's network (an Independent Clinician or a contracted specialty group's). */
type NetworkSpecialist = {
	id: string;
	/** As shown: "Allison Nolan, MD". */
	name: string;
	initials: string;
	photo?: string;
	tone?: AvatarFallbackProps["tone"];
	/** The specialty they take consults in: "Neurology". */
	specialty: string;
	/** "Vascular neurology", when narrower than the specialty. */
	subspecialty?: string;
	/** Board-certified in `specialty`. */
	boardCertified: boolean;
	/** The states they're licensed in, by name: "Nebraska". */
	licensedIn: string[];
	/** The hospitals they hold privileges at, by name: "Sidney Regional". */
	privilegedAt: string[];
	availability: SpecialistAvailability;
	/** How fast they usually accept an offer, in minutes. */
	responseMinutes: number;
	/** Consults under way now (workload). */
	activeConsults: number;
	/** Patients they've consulted on before, by id (continuity of care). */
	consultedPatients?: string[];
	/** Consults they've done at each hospital, by name (familiarity). */
	consultsAt?: Record<string, number>;
};

/** A hospital as the network sees it: where it is, and its own preferences (SCA-028). */
type NetworkHospital = {
	/** As on the patient's card: "Sidney Regional". */
	name: string;
	/** The state its specialists must be licensed in: "Nebraska". */
	state: string;
	/** Specialists within its service agreements, by id. Outside them, a specialist is still eligible (SCA-029). */
	agreements: string[];
	/** Specialists it prefers, by id. */
	preferred?: string[];
};

/** The specialty list (a network setting, SCA-011), the hospitals and the specialists. */
type SpecialistNetwork = {
	specialties: string[];
	hospitals: NetworkHospital[];
	specialists: NetworkSpecialist[];
};

/** One eligible specialist in the ranked list, with the facts behind their place. */
type RankedSpecialist = {
	specialist: NetworkSpecialist;
	/** Up to three, the strongest for this urgency first (SCA-027). */
	reasons: string[];
	/** Within the hospital's service agreements. */
	inAgreement: boolean;
	/** "Licensed in Nebraska", "Privileged at Sidney Regional", in words (PRD §7). */
	eligibility: string[];
};

/** A specialist in the specialty who can't take this consult, and why (SCA-022). */
type IneligibleSpecialist = { specialist: NetworkSpecialist; reasons: string[] };

/* -------------------------------------------------------------------------- */
/* Defaults the PRD proposes (SCA-023, SCA-024; configurable, SCA-028)        */
/* -------------------------------------------------------------------------- */

/** How long an offer waits before it escalates (Emergent) or moves to the next ranked (Urgent, Routine), in seconds. */
const responseThresholds: Record<SpecialistConsultUrgency, number> = { emergent: 120, urgent: 600, routine: 1800 };

/** The head start a prioritized specialist gets before an Emergent broadcast goes out, in seconds. */
const emergentHeadStart = 30;

/* -------------------------------------------------------------------------- */
/* Eligibility (SCA-020)                                                      */
/* -------------------------------------------------------------------------- */

/** Why a specialist can't take a consult for this hospital, or none when they can. All three, always. */
function ineligibility(specialist: NetworkSpecialist, hospital: NetworkHospital): string[] {
	const reasons: string[] = [];
	if (!specialist.licensedIn.includes(hospital.state)) reasons.push(`Not licensed in ${hospital.state}`);
	if (!specialist.privilegedAt.includes(hospital.name)) reasons.push(`No privileges at ${hospital.name}`);
	if (!specialist.boardCertified) reasons.push(`Not board-certified in ${specialist.specialty.toLowerCase()}`);
	return reasons;
}

/** The specialties with at least one eligible specialist for the hospital, in the network's order (SCA-011). */
function eligibleSpecialties(network: SpecialistNetwork, hospital: NetworkHospital) {
	return network.specialties
		.map((specialty) => ({
			specialty,
			eligible: network.specialists.filter(
				(specialist) => specialist.specialty === specialty && ineligibility(specialist, hospital).length === 0,
			).length,
		}))
		.filter((item) => item.eligible > 0);
}

/* -------------------------------------------------------------------------- */
/* Ranking (SCA-025, SCA-027, SCA-029)                                        */
/* -------------------------------------------------------------------------- */

const availabilityOrder = (availability: SpecialistAvailability) =>
	availability.kind === "now" ? 0 : availability.kind === "busy" ? 1 : 2;

/** "Available now", "In a consult · free in about 20 min", "Off until 7:00 AM". */
function availabilityWords(availability: SpecialistAvailability) {
	if (availability.kind === "now") return "Available now";
	if (availability.kind === "busy") return `In a consult · free in about ${availability.freeInMinutes} min`;
	return `Off until ${availability.until}`;
}

/** The facts that put a specialist where they are, for this urgency, strongest first. */
function reasonsFor(
	specialist: NetworkSpecialist,
	hospital: NetworkHospital,
	patientId: string,
	urgency: SpecialistConsultUrgency,
): string[] {
	const consulted = specialist.consultedPatients?.includes(patientId);
	const visits = specialist.consultsAt?.[hospital.name] ?? 0;
	const facts = {
		response: `Usually responds in ${specialist.responseMinutes} min`,
		continuity: consulted ? "Previously consulted on this patient" : undefined,
		preferred: hospital.preferred?.includes(specialist.id) ? `Preferred by ${hospital.name}` : undefined,
		familiar: visits > 0 ? `Consulted at ${hospital.name} ${visits === 1 ? "once" : `${visits} times`}` : undefined,
	};
	const order: (keyof typeof facts)[] =
		urgency === "emergent"
			? ["response", "continuity", "familiar", "preferred"]
			: urgency === "urgent"
				? ["continuity", "response", "familiar", "preferred"]
				: ["continuity", "preferred", "familiar", "response"];
	return order.map((key) => facts[key]).filter((fact): fact is string => Boolean(fact)).slice(0, 3);
}

/**
 * How much a specialist suits this urgency, higher first. Emergent: who can be there in minutes. Urgent: availability,
 * response time and continuity together. Routine: continuity, then the hospital's preference, then availability.
 */
function suitability(specialist: NetworkSpecialist, hospital: NetworkHospital, patientId: string, urgency: SpecialistConsultUrgency) {
	const consulted = specialist.consultedPatients?.includes(patientId) ? 1 : 0;
	const preferred = hospital.preferred?.includes(specialist.id) ? 1 : 0;
	const familiar = Math.min(specialist.consultsAt?.[hospital.name] ?? 0, 10) / 10;
	const available = 2 - availabilityOrder(specialist.availability);
	const soon = specialist.availability.kind === "busy" && specialist.availability.freeInMinutes <= 60 ? 1 : 0;
	const fast = 1 / Math.max(specialist.responseMinutes, 1);
	const light = 1 / (1 + specialist.activeConsults);
	if (urgency === "emergent") return available * 100 + fast * 10 + light;
	if (urgency === "urgent") return (available + soon) * 3 + consulted * 4 + familiar * 2 + preferred + fast * 5;
	return consulted * 100 + preferred * 50 + familiar * 10 + available * 2 + fast;
}

/**
 * The eligible specialists in the specialty, in the order recommended for this urgency, and the ones who can't take it
 * with why. Specialists outside the hospital's agreements come after those within them, at every urgency (SCA-029),
 * and are never left out.
 */
function rankSpecialists({
	network,
	hospital,
	specialty,
	urgency,
	patientId,
}: {
	network: SpecialistNetwork;
	hospital: NetworkHospital;
	specialty: string;
	urgency: SpecialistConsultUrgency;
	patientId: string;
}): { ranked: RankedSpecialist[]; ineligible: IneligibleSpecialist[] } {
	const inSpecialty = network.specialists.filter((specialist) => specialist.specialty === specialty);
	const ineligible = inSpecialty
		.map((specialist) => ({ specialist, reasons: ineligibility(specialist, hospital) }))
		.filter((item) => item.reasons.length > 0);
	const ranked = inSpecialty
		.filter((specialist) => ineligibility(specialist, hospital).length === 0)
		.map((specialist) => ({
			specialist,
			inAgreement: hospital.agreements.includes(specialist.id),
			score: suitability(specialist, hospital, patientId, urgency),
		}))
		.sort((a, b) => Number(b.inAgreement) - Number(a.inAgreement) || b.score - a.score)
		.map(({ specialist, inAgreement }) => ({
			specialist,
			inAgreement,
			reasons: reasonsFor(specialist, hospital, patientId, urgency),
			eligibility: [`Licensed in ${hospital.state}`, `Privileged at ${hospital.name}`],
		}));
	return { ranked, ineligible };
}

/** Who an Emergent request goes to: every eligible specialist available now (SCA-023). */
const broadcastTo = (ranked: RankedSpecialist[]) => ranked.filter((item) => item.specialist.availability.kind === "now");

export {
	availabilityWords,
	broadcastTo,
	eligibleSpecialties,
	emergentHeadStart,
	ineligibility,
	rankSpecialists,
	responseThresholds,
	type IneligibleSpecialist,
	type NetworkHospital,
	type NetworkSpecialist,
	type RankedSpecialist,
	type SpecialistAvailability,
	type SpecialistNetwork,
};
