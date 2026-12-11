import type { ConsultRecommendation, SpecialistConsult } from "../specialist-consult";

// Scenario 5's neurology consult for Linda Shaw (PRD Specialty Care Access §2): the hub requests it at 03:12 in the same
// click that sends her stroke code to Intercept's backup intensivist (the overflow), so neither waits for the other; the
// intensivist stays responsible for the alert (the hub until the backup accepts at 03:13, then the backup). It runs alongside the stroke pathway (labetalol, tenecteplase at
// 03:31), and the same neurologist reassesses after the CTA (03:40). Times are minutes after 03:10, on the scenario's
// clock (`at`). The neurologist and their credentials are sample data; every clinical value matches Linda's alert and
// record (NIHSS 9, last known well 02:30, CT no bleed with ASPECTS 9, INR 1.0, platelets 214, BP 192/104).

/** How far the consult has gone, in the scenario's order. */
type LindaConsultStage = "requested" | "accepted" | "in-session" | "recommendation-1" | "reassessing" | "recommendation-2" | "closed";

const order: LindaConsultStage[] = ["requested", "accepted", "in-session", "recommendation-1", "reassessing", "recommendation-2", "closed"];

const BACKUP = "Mark Sullivan, MD";

const recommendation1 = (at: (minutes: number) => string): ConsultRecommendation => ({
	id: "rec-1",
	number: 1,
	at: at(17),
	context: "before thrombolysis",
	impression:
		"Right MCA stroke, NIHSS 9, disabling, 57 min from last known well. No bleed on CT (ASPECTS 9), INR 1.0, platelets 214, off apixaban 4 months: nothing in the record against thrombolysis once BP is under 185/110.",
	items: [
		{
			id: "tnk",
			kind: "order",
			text: "Tenecteplase 0.25 mg/kg IV (18 mg), once",
			decision: { status: "covered", note: "Already in the stroke pathway" },
		},
		{
			id: "bp",
			kind: "monitoring",
			text: "BP under 180/105 for 24 h after thrombolysis",
			decision: { status: "accepted", by: BACKUP, at: at(18) },
		},
		{
			id: "checks",
			kind: "monitoring",
			text: "Neuro checks and BP every 15 min for 2 h, every 30 min for 6 h, then hourly to 24 h",
			decision: { status: "accepted", by: BACKUP, at: at(18) },
		},
		{
			id: "hold",
			kind: "order",
			text: "No antiplatelets or anticoagulants for 24 h; repeat head CT at 24 h",
			decision: { status: "accepted", by: BACKUP, at: at(18) },
		},
		{ id: "follow", kind: "follow-up", text: "I'll reassess as soon as the CTA is read." },
	],
	disposition: "Pending the CTA",
});

const recommendation2 = (at: (minutes: number) => string): ConsultRecommendation => ({
	id: "rec-2",
	number: 2,
	at: at(34),
	context: "after the CTA",
	impression:
		"Right M1 occlusion after tenecteplase, NIHSS still 9: a large-vessel stroke and a thrombectomy candidate. Changes recommendation 1's disposition: transfer now, without waiting to see whether tenecteplase opens it.",
	items: [
		{
			id: "transfer",
			kind: "disposition",
			text: "Transfer for thrombectomy to a comprehensive stroke center now",
			decision: { status: "accepted", by: BACKUP, at: at(35) },
		},
		{
			id: "images",
			kind: "order",
			text: "Send the CT and CTA images and the NIHSS ahead to the receiving stroke team",
			decision: { status: "accepted", by: BACKUP, at: at(35) },
		},
		{
			id: "transport",
			kind: "monitoring",
			text: "Keep the post-thrombolysis checks and BP under 180/105 through transport",
			decision: { status: "accepted", by: BACKUP, at: at(35) },
		},
		{
			id: "nihss",
			kind: "order",
			text: "Repeat NIHSS before she leaves",
			decision: { status: "accepted", by: BACKUP, at: at(35) },
		},
		{ id: "handover", kind: "follow-up", text: "I'll hand over to the receiving stroke team by phone." },
	],
	disposition: "Transfer for thrombectomy",
});

/** Linda Shaw's neurology consult at `stage` (Scenario 5). */
const sampleScenario5LindaConsult = (at: (minutes: number) => string, stage: LindaConsultStage): SpecialistConsult => {
	const reached = (step: LindaConsultStage) => order.indexOf(stage) >= order.indexOf(step);
	const steps: SpecialistConsult["steps"] = [
		{ id: "requested", label: "Requested with the overflow", at: at(2), detail: "Sent to 3 eligible neurologists at once (Emergent), as the backup was asked" },
	];
	if (reached("accepted"))
		steps.push({ id: "accepted", label: "Accepted by Allison Nolan, MD", at: at(3), detail: "1 min after the request. Reviewing the packet: CT, NIHSS, times" });
	if (reached("in-session"))
		steps.push({ id: "joined", label: "Joined the video with Sidney's ED", at: at(9), detail: "With Mark Sullivan, MD and Ashley Brooks, RN at the bedside" });
	if (reached("recommendation-1")) steps.push({ id: "rec-1", label: "Recommendation 1 delivered", at: at(17) });
	if (reached("reassessing"))
		steps.push({ id: "reassess", label: "Reassessing after the CTA", at: at(31), detail: "Back on video with Sidney's ED" });
	if (reached("recommendation-2")) steps.push({ id: "rec-2", label: "Recommendation 2 delivered", at: at(34) });
	if (reached("closed"))
		steps.push({ id: "closed", label: `Closed by ${BACKUP}`, at: at(88), detail: "Every suggestion decided. Specialist consult note signed by Allison Nolan, MD" });

	const status: SpecialistConsult["status"] =
		stage === "requested"
			? "requested"
			: stage === "accepted"
				? "accepted"
				: stage === "in-session" || stage === "reassessing"
					? "in-session"
					: stage === "closed"
						? "closed"
						: "delivered";

	return {
		id: "consult-shaw-neuro",
		specialty: "Neurology",
		urgency: "emergent",
		status,
		question:
			"Stroke code: NIHSS 9, last known well 02:30, CT no bleed (ASPECTS 9). Thrombolysis going ahead per protocol: anything against it? CTA being read: thrombectomy candidate?",
		requestedBy: "you, with the overflow",
		requestedAt: at(2),
		responsible: stage === "requested" ? "you, until the backup accepts" : `${BACKUP}, backup intensivist`,
		specialist: reached("accepted")
			? {
					name: "Allison Nolan, MD",
					specialty: "Vascular neurology",
					credentials: ["Board-certified", "Licensed in Nebraska", "Privileged at Sidney Regional"],
					initials: "AN",
					tone: 8,
				}
			: undefined,
		steps,
		recommendations: [
			...(reached("recommendation-1") ? [recommendation1(at)] : []),
			...(reached("recommendation-2") ? [recommendation2(at)] : []),
		],
	};
};

export { sampleScenario5LindaConsult, type LindaConsultStage };
