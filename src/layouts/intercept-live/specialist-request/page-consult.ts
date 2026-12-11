import type { SpecialistConsult, SpecialistConsultStatus } from "../alert-panel/specialist-consult";
import { practitioner, type SpecialistRequestPatient } from "./specialist-request";
import type { PageSpecialistRequest } from "./specialist-request-store";
import { emergentHeadStart, type SpecialistNetwork } from "./specialist-ranking";

// A request sent from the patient's page, as the Specialist consult card shows it (PRD Specialty Care Access SCA-060):
// its status, the specialist once one accepts, with why they may take it, and its steps as they happen (SCA-064's
// lines: requested, offered, declined, escalated, accepted, cancelled). Recommendations come from the specialist's
// side, which the prototype doesn't have yet, so a page consult stays Accepted.

const iso = (ms: number) => new Date(ms).toISOString();

/** The consult's status, as the request panel reads it (§5): Matched while the offers are out. */
function pageConsultStatus({ request, progress }: PageSpecialistRequest): SpecialistConsultStatus {
	if (progress.cancelled) return "cancelled";
	if (progress.noneAvailable) return "none-available";
	return request.recipients.some((id) => progress.offers[id]?.status === "accepted") ? "accepted" : "matched";
}

/** Who requested it, as the card reads it: "Requested by you". */
const REQUESTER = "you";

function pageSpecialistConsult(item: PageSpecialistRequest, network: SpecialistNetwork, patient: SpecialistRequestPatient): SpecialistConsult {
	const { request, progress } = item;
	const nameOf = (id: string) => network.specialists.find((specialist) => specialist.id === id)?.name ?? id;
	const hospital = network.hospitals.find((entry) => entry.name === patient.hospital);
	const acceptedId = request.recipients.find((id) => progress.offers[id]?.status === "accepted");
	const accepted = acceptedId ? network.specialists.find((specialist) => specialist.id === acceptedId) : undefined;
	const others = request.recipients.filter((id) => id !== request.prioritized);

	const steps: (SpecialistConsult["steps"][number] & { ms: number })[] = [
		{ id: "requested", label: `Requested by ${REQUESTER}`, at: iso(request.sentAt), ms: request.sentAt },
	];
	if (request.urgency !== "emergent") {
		steps.push({ id: "offered", label: `Offered to ${nameOf(request.recipients[0])}`, at: iso(request.sentAt), ms: request.sentAt + 1 });
	} else if (request.prioritized && others.length) {
		steps.push({ id: "offered", label: `Offered to ${nameOf(request.prioritized)} first`, at: iso(request.sentAt), ms: request.sentAt + 1 });
		const later = request.sentAt + emergentHeadStart * 1000;
		// The others get it after the head start, unless someone accepted before.
		const acceptedAt = acceptedId ? progress.offers[acceptedId]?.at : undefined;
		if (!acceptedAt || acceptedAt >= later) {
			steps.push({
				id: "broadcast",
				label: `Sent to the other ${others.length} ${practitioner(request.specialty, others.length)}`,
				at: iso(later),
				ms: later,
				detail: others.map(nameOf).join(", "),
			});
		}
	} else {
		steps.push({
			id: "offered",
			label: `Sent to ${request.recipients.length} ${practitioner(request.specialty, request.recipients.length)}`,
			at: iso(request.sentAt),
			ms: request.sentAt + 1,
			detail: request.recipients.map(nameOf).join(", "),
		});
	}
	for (const id of request.recipients) {
		const offer = progress.offers[id];
		if (offer?.status !== "declined" || !offer.at) continue;
		steps.push({ id: `declined-${id}`, label: `${nameOf(id)} declined`, at: iso(offer.at), ms: offer.at, detail: offer.reason });
	}
	progress.escalation?.forEach((step, index) =>
		steps.push({ id: `escalation-${index}`, label: step.label, at: iso(step.at), ms: step.at, detail: step.detail }),
	);
	if (accepted && acceptedId) {
		const at = progress.offers[acceptedId]?.at ?? request.sentAt;
		const withdrawn = request.recipients.filter((id) => progress.offers[id]?.status === "withdrawn").length;
		steps.push({
			id: "accepted",
			label: `${accepted.name} accepted`,
			at: iso(at),
			ms: at,
			detail: withdrawn ? `Withdrawn from the other ${withdrawn}` : undefined,
		});
	}
	if (progress.noneAvailable) {
		const at = progress.escalation?.at(-1)?.at ?? request.sentAt;
		steps.push({ id: "none", label: `No ${practitioner(request.specialty)} available`, at: iso(at), ms: at + 1 });
	}
	if (progress.cancelled) {
		steps.push({ id: "cancelled", label: "Cancelled", at: iso(progress.cancelled.at), ms: progress.cancelled.at, detail: progress.cancelled.reason });
	}

	return {
		id: item.id,
		specialty: request.specialty,
		urgency: request.urgency,
		status: pageConsultStatus(item),
		question: request.question,
		requestedBy: REQUESTER,
		requestedAt: iso(request.sentAt),
		specialist: accepted
			? {
					name: accepted.name,
					specialty: accepted.subspecialty ?? accepted.specialty,
					credentials: [
						...(accepted.boardCertified ? ["Board-certified"] : []),
						...(hospital ? [`Licensed in ${hospital.state}`, `Privileged at ${hospital.name}`] : []),
					],
					initials: accepted.initials,
					tone: accepted.tone,
				}
			: undefined,
		steps: steps.sort((a, b) => a.ms - b.ms).map(({ ms: _ms, ...step }) => step),
		recommendations: [],
	};
}

export { pageConsultStatus, pageSpecialistConsult };
