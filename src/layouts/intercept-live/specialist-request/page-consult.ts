import type { SpecialistConsult, SpecialistConsultStatus } from "../alert-panel/specialist-consult";
import { practitioner, type SpecialistRequestPatient } from "./specialist-request";
import type { PageSpecialistRequest } from "./specialist-request-store";
import { emergentHeadStart, type SpecialistNetwork } from "./specialist-ranking";

// A request sent from the patient's page, as the Specialist consult card shows it (PRD Specialty Care Access SCA-060):
// its status, the specialist once one accepts, with why they may take it, its steps as they happen (SCA-064's lines:
// requested, offered, declined, escalated, accepted, cancelled) and the recommendations the specialist delivered, with
// the requesting clinician's decisions. The same consult as the specialist's Consults read it (`asSpecialist`): the
// requesting clinician by name instead of "you". A consult ordered in the hospital's EHR (SCA-015) reads "Ordered in
// Meditech by …" on both sides, and outside the ICU its cart check's steps come after the acceptance.

const iso = (ms: number) => new Date(ms).toISOString();

/** The consult's status, as the request panel reads it (§5): Matched while the offers are out. */
function pageConsultStatus({ request, progress, recommendations, closed }: PageSpecialistRequest): SpecialistConsultStatus {
	if (progress.cancelled) return "cancelled";
	if (closed) return "closed";
	if (progress.noneAvailable) return "none-available";
	if (!request.recipients.some((id) => progress.offers[id]?.status === "accepted")) return "matched";
	return recommendations.length ? "delivered" : "accepted";
}

/** Whether the request became a consult (a specialist accepted): the card takes the request panel's place. */
const isAcceptedConsult = (status: SpecialistConsultStatus) => status === "accepted" || status === "delivered" || status === "closed";

/** The specialist who accepted, by id. */
const acceptedSpecialistId = ({ request, progress }: PageSpecialistRequest) =>
	request.recipients.find((id) => progress.offers[id]?.status === "accepted");

function pageSpecialistConsult(
	item: PageSpecialistRequest,
	network: SpecialistNetwork,
	patient: SpecialistRequestPatient | undefined = item.patient,
	{ asSpecialist = false }: { asSpecialist?: boolean } = {},
): SpecialistConsult {
	const { request, progress } = item;
	// Who requested it: "Requested by you" on the clinician's side, by name on the specialist's.
	const { ehrOrder, cartCheck } = item;
	const REQUESTER = ehrOrder ? ehrOrder.orderedBy : asSpecialist ? (item.requester ?? "the requesting clinician") : "you";
	const nameOf = (id: string) => network.specialists.find((specialist) => specialist.id === id)?.name ?? id;
	const hospital = network.hospitals.find((entry) => entry.name === patient?.hospital);
	const acceptedId = request.recipients.find((id) => progress.offers[id]?.status === "accepted");
	const accepted = acceptedId ? network.specialists.find((specialist) => specialist.id === acceptedId) : undefined;
	const others = request.recipients.filter((id) => id !== request.prioritized);

	const steps: (SpecialistConsult["steps"][number] & { ms: number })[] = [
		ehrOrder
			? {
					id: "requested",
					label: `Ordered in ${ehrOrder.system} by ${ehrOrder.orderedBy}`,
					at: iso(request.sentAt),
					ms: request.sentAt,
					detail: [ehrOrder.name, ehrOrder.role].filter(Boolean).join(" · "),
				}
			: { id: "requested", label: `Requested by ${REQUESTER}`, at: iso(request.sentAt), ms: request.sentAt },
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
	if (cartCheck) {
		steps.push({ id: "cart-asked", label: "Camera cart check sent to the nurses' station", at: iso(cartCheck.asked), ms: cartCheck.asked + 1 });
		if (cartCheck.ready)
			steps.push({
				id: "cart-ready",
				label: "Camera cart and patient ready",
				at: iso(cartCheck.ready),
				ms: cartCheck.ready,
				detail: "Confirmed by the nurses' station",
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
		ehrOrder: ehrOrder
			? { system: ehrOrder.system, name: ehrOrder.name, orderedBy: ehrOrder.orderedBy, role: ehrOrder.role }
			: undefined,
		cartCheck: cartCheck ? (cartCheck.ready ? "ready" : "waiting") : undefined,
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
		recommendations: item.recommendations,
	};
}

export { acceptedSpecialistId, isAcceptedConsult, pageConsultStatus, pageSpecialistConsult };
