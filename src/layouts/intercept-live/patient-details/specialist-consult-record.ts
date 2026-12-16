import { consultKindWords, type SpecialistConsult } from "../alert-panel/specialist-consult";
import type { PatientRecord } from "./patient-details";
import type { PatientNote } from "./sections/notes-section";
import type { OrderRecommendation, OrderRecommendationAction, OrderRecommendationOutcome } from "./sections/orders-section";

// Where a specialist's recommendation lands on the patient's page (PRD Specialty Care Access §4.5): each order and
// monitoring step in Orders as a recommendation the requesting clinician accepts, modifies or declines (SCA-052), and
// the specialist's signed note in Notes as a Specialist consult note, one per consult, holding every recommendation in
// order (SCA-053). Both are read from the consult itself, so the card, Orders and Notes never disagree; a decision made
// in Orders goes back to the consult (`consultSuggestionOf`). Follow-ups need no decision, and a suggestion the care
// already covers isn't proposed again.

const ID_PREFIX = "consult:";

const formatTime = (iso: string) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(iso));

function outcomeOf(decision: SpecialistConsult["recommendations"][number]["items"][number]["decision"]): OrderRecommendationOutcome | undefined {
	if (!decision || decision.status === "covered") return undefined;
	if (decision.status === "declined") return { kind: "declined", at: decision.at, by: decision.by, rationale: decision.note };
	return { kind: "taken", at: decision.at, by: decision.by, modified: decision.status === "modified" ? decision.note : undefined };
}

/** Each consult's order and monitoring suggestions, as Orders' recommendations, newest recommendation first. */
function consultOrderRecommendations(consults: SpecialistConsult[]): OrderRecommendation[] {
	return consults.flatMap((consult) => {
		const specialist = consult.specialist;
		// An EHR-ordered consult's suggestions go to its clinician of record in their EHR (SCA-015, SCA-053), not to Orders.
		if (!specialist || consult.ehrOrder) return [];
		return [...consult.recommendations]
			.sort((a, b) => b.number - a.number)
			.flatMap((recommendation) =>
				recommendation.items
					.filter((item) => (item.kind === "order" || item.kind === "monitoring") && item.decision?.status !== "covered")
					.map(
						(item): OrderRecommendation => ({
							id: `${ID_PREFIX}${consult.id}:${item.id}`,
							agent: "Specialist consult",
							kind: "specialist-consult",
							title: item.text,
							order: item.text,
							reason: recommendation.impression,
							evidence: [],
							suggestedAt: recommendation.at,
							recommendedBy: {
								name: specialist.name,
								specialty: consult.specialty,
								detail: `${consult.specialty} consult · Recommendation ${recommendation.number} · ${consultKindWords[item.kind]}`,
							},
							outcome: outcomeOf(item.decision),
						}),
					),
			);
	});
}

/** The consult and suggestion an Orders recommendation came from, or nothing for the platform's own. */
function consultSuggestionOf(recommendationId: string) {
	if (!recommendationId.startsWith(ID_PREFIX)) return undefined;
	const [consultId, itemId] = recommendationId.slice(ID_PREFIX.length).split(":");
	return consultId && itemId ? { consultId, itemId } : undefined;
}

/** An Orders action as the consult records it: Accept, Accept with changes (the order as changed), Decline (why). */
function consultDecisionOf(action: Exclude<OrderRecommendationAction, { type: "cosign" }>) {
	return action.type === "accept"
		? { status: "accepted" as const }
		: action.type === "modify"
			? { status: "modified" as const, note: action.order }
			: { status: "declined" as const, note: action.rationale };
}

/** The specialist's signed note for a consult with a recommendation: every recommendation, oldest first (SCA-053). */
function consultNote(consult: SpecialistConsult, writeBack: boolean): PatientNote | undefined {
	const specialist = consult.specialist;
	const recommendations = [...consult.recommendations].sort((a, b) => a.number - b.number);
	const latest = recommendations.at(-1);
	if (!specialist || !latest) return undefined;
	return {
		id: `consult-note-${consult.id}`,
		type: "Specialist consult",
		author: { name: specialist.name, role: specialist.specialty, organization: "Intercept specialist network" },
		at: latest.at,
		origin: "intercept",
		status: writeBack ? "written-back" : "signed",
		writtenBackAt: writeBack ? latest.at : undefined,
		// Drafted by the AI Notetaker from the session, edited and signed by the specialist (SCA-043).
		aiDrafted: true,
		sections: [
			{ heading: "Question", text: consult.question || "No question: see the consult packet" },
			...recommendations.map((recommendation) => ({
				heading: `Recommendation ${recommendation.number} · ${formatTime(recommendation.at)}${recommendation.context ? ` · ${recommendation.context}` : ""}`,
				text: [
					`Impression: ${recommendation.impression}`,
					...recommendation.items.map((item) => `${consultKindWords[item.kind]}: ${item.text}`),
					...(recommendation.disposition ? [`Disposition: ${recommendation.disposition}`] : []),
				].join("\n"),
			})),
		],
	};
}

/**
 * The patient's record with their consults' recommendations in Orders and the specialists' notes in Notes. A record
 * without orders or notes gets them, so a recommendation always has somewhere to land.
 */
function withSpecialistConsults(
	record: PatientRecord | undefined,
	consults: SpecialistConsult[],
	{ hospital }: { hospital?: string },
): PatientRecord | undefined {
	if (!record || !consults.some((consult) => consult.specialist && consult.recommendations.length)) return record;
	const recommendations = consultOrderRecommendations(consults);
	const orders = record.orders ?? {
		hospital: hospital ?? "the hospital",
		source: "EHR",
		updatedAt: new Date().toISOString(),
		writeBack: false,
		recommendations: [],
		active: [],
	};
	const notes = record.notes ?? { emr: "EHR", notes: [] };
	const consultNotes = consults.flatMap((consult) => consultNote(consult, Boolean(notes.writeBack)) ?? []);
	return {
		...record,
		orders: { ...orders, recommendations: [...recommendations, ...orders.recommendations] },
		notes: { ...notes, notes: [...consultNotes, ...notes.notes] },
	};
}

export { consultDecisionOf, consultSuggestionOf, withSpecialistConsults };
