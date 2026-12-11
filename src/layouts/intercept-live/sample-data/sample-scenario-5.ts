import type { AlertDetailData } from "../alert-panel/alert-panel";
import type { OverflowStep } from "../alert-panel/overflow";
import {
	sampleScenario5LindaAlertDetail,
	sampleScenario5LindaTransfer,
	sampleScenario5WalterAlertDetail,
} from "../alert-panel/sample-data/sample-alert-panel";
import { sampleScenario5LindaConsult, type LindaConsultStage } from "../alert-panel/sample-data/sample-specialist-consult";
import { sampleScenario5LindaCheckList, sampleScenario5LindaChecks } from "../alert-panel/sample-data/sample-stroke-checks";
import {
	sampleScenario5LindaCensus,
	sampleScenario5LindaCensusAt,
	sampleScenario5WalterCensusAt,
} from "./sample-census";
import {
	sampleScenario5LindaMonitoring,
	sampleScenario5LindaMonitoringAt,
	sampleScenario5WalterMonitoringAt,
} from "../monitoring/sample-data/sample-monitoring";
import type { ScenarioBeat, ScenarioDefinition } from "./sample-scenario-1";
import { pierceRecord, sampleScenario5DocumentationMinutes, sampleScenario5Staff, shawRecord } from "./sample-scenario-5-patients";
import { sampleUser } from "./sample-workspace";

// Story-only: Scenario 5 of the Demo Use Cases, "Surge night across five hospitals and four EHRs", as beats the
// Prototype menu plays. Regional West's hub at 03:10, a Regional West intensivist on the console (the user), Intercept as
// backup. The census is five sites on four record systems (each card's badge says which: step 1, always on).
//
// 2. Two events at once: Walter Pierce (`p30`, Regional West ICU, a base patient) desaturates to 86% on the ventilator,
//    and a minute later Sidney's ED calls a stroke code for Linda Shaw (`p31`, who arrives with it). Both Critical
//    alerts go to the top; a notice says how they rank and why.
// 3. Overflow: the clinician takes Walter (his video consult). Linda's alert offers her to Intercept's backup
//    intensivist with one click (`overflow` in her alert); sending it plays the backup's steps: accepted, connected in
//    under 5 min, tenecteplase at Sidney under remote direction. Tenecteplase starts her post-thrombolysis checks (PRD
//    Clinical surveillance CSU-040): neuro and BP every 15 min, charted by her nurse, the hub reading the same schedule;
//    the 03:47 check finds her BP over target, which alerts her nurse and the backup (labetalol, a recheck under it),
//    and the 04:01 check goes 10 min overdue and nudges them both. The same click requests neurology, Emergent (the
//    overflow's checkbox, `specialist` beats), so neither waits for the other: the neurologist joins the video and the
//    first recommendation comes alongside the stroke pathway, which never waits for it; the intensivist stays responsible
//    for the alert (PRD Specialty Care Access SCA-014, SCA-016; `specialistConsult` in her alert).
// 4. The right transfer: the CTA shows a right M1 occlusion, so her alert gets the transfer (receiving centers, the
//    packet built from the record, door-in-door-out), and the same neurologist reassesses: the second recommendation
//    says thrombectomy, transfer now. Requesting the transfer plays the rest: packet sent and accepted, the helicopter,
//    door-out at 1 h 46 min, alert resolved, the consult closed, outcomes written.
// 5. Walter stabilized: accepting his ventilator and bronchodilator pathway plays his recovery; his score drops back
//    down the list and his alert resolves.
// 6. Documentation returned: once each encounter is done, the AI drafts its note for the intensivist to edit and sign
//    (on the patient's page); after both, a notice says the 07:00 handoff report is ready, with the documentation
//    minutes saved this shift.
//
// The night goes by in seconds, as in Scenarios 1 to 4. The labels and the transfer's times are the scenario's
// (`clock()`, from 03:10).

/* -------------------------------------------------------------------------- */
/* The scenario's clock                                                       */
/* -------------------------------------------------------------------------- */

// 03:10, the last one before the scenario is picked, so the night reads as it happened. Set by the first beat.
let start = lastTenPastThree();

function lastTenPastThree() {
	const at = new Date();
	at.setHours(3, 10, 0, 0);
	if (at.getTime() > Date.now()) at.setDate(at.getDate() - 1);
	return at.getTime();
}

/** The scenario's time, `minutes` after 03:10 (ISO 8601). */
const clock = (minutes: number) => new Date(start + minutes * 60_000).toISOString();

// The encounters whose AI note is drafted in this run, for the handoff's documentation count. Reset by the first beat.
let drafted = new Set<"walter" | "linda">();

const { lauren, kevin, ashley, jenna, mark, allison } = sampleScenario5Staff;
const INTENSIVIST = `${sampleUser.name}, MD`;

/* -------------------------------------------------------------------------- */
/* Linda's alert as the backup works it                                       */
/* -------------------------------------------------------------------------- */

/** Adds the backup's next step to Linda's overflow. */
const withStep =
	(step: OverflowStep) =>
	(detail: AlertDetailData): AlertDetailData =>
		detail.overflow
			? { ...detail, overflow: { ...detail.overflow, steps: [...(detail.overflow.steps ?? []).filter((item) => item.id !== step.id), step] } }
			: detail;

/** Changes Linda's transfer. */
const withTransfer =
	(change: (transfer: NonNullable<AlertDetailData["transfer"]>) => NonNullable<AlertDetailData["transfer"]>) =>
	(detail: AlertDetailData): AlertDetailData =>
		detail.transfer ? { ...detail, transfer: change(detail.transfer) } : detail;

/** The receiving center the clinician picked, by name; the first accepting one until then. */
const receivingName = (transfer: NonNullable<AlertDetailData["transfer"]>) => {
	const decided = transfer.decided;
	const id = decided?.type === "transfer" ? decided.receivingId : transfer.receiving.find((item) => item.accepting)?.id;
	return transfer.receiving.find((item) => item.id === id)?.name ?? "the receiving center";
};

/** Linda's neurology consult at `stage` (PRD Specialty Care Access §2). */
const withConsult =
	(stage: LindaConsultStage) =>
	(detail: AlertDetailData): AlertDetailData => ({ ...detail, specialistConsult: sampleScenario5LindaConsult(clock, stage) });


/**
 * Linda's post-thrombolysis checks as charted up to check `upTo` (`overdue`: the last one still open; `rechecked`: the
 * first check's recheck after labetalol). Nothing once she has left Sidney: the schedule stops there, whichever beat
 * comes first.
 */
const withChecks =
	(upTo: 1 | 2 | 3 | 4, options?: { overdue?: boolean; rechecked?: boolean }) =>
	(detail: AlertDetailData): AlertDetailData =>
		detail.strokeChecks && !detail.strokeChecks.left
			? { ...detail, strokeChecks: { ...detail.strokeChecks, checks: sampleScenario5LindaCheckList(clock, upTo, options) } }
			: detail;

/** Several detail changes, in order. */
const all =
	(...changes: ((detail: AlertDetailData) => AlertDetailData)[]) =>
	(detail: AlertDetailData) =>
		changes.reduce((current, change) => change(current), detail);

/* -------------------------------------------------------------------------- */
/* Beats                                                                      */
/* -------------------------------------------------------------------------- */

const scenario5Beats: ScenarioBeat[] = [
	{
		after: "start",
		// 2. 03:10: Walter's SpO₂ falls to 86% on FiO₂ 0.40; peak pressure 48, auto-PEEP 9, RR 30 over a set 18. NEWS2 up 5
		// in 4 h, into High. His Critical alert lands at the top.
		label: "Regional West, 03:10: Pierce desaturates to 86% on the ventilator",
		changes: () => {
			start = lastTenPastThree();
			drafted = new Set();
			const detail = sampleScenario5WalterAlertDetail();
			return {
				census: { p30: sampleScenario5WalterCensusAt("desat") },
				monitoring: { p30: sampleScenario5WalterMonitoringAt("desat") },
				records: { p30: pierceRecord("desat") },
				fire: [
					{
						...detail.alert,
						evidence: [
							"SpO₂ 86% on FiO₂ 0.40, PEEP 5 (92% 20 min ago)",
							"Peak pressure 48 cmH₂O, plateau 26: auto-PEEP 9",
							"RR 30 over a set rate of 18, HR 118, BP 158/90",
							"COPD GOLD 3 and obesity (BMI 41), intubated 2 days ago",
						],
					},
				],
				log: [
					{ patientId: "p30", kind: "alert", title: "Ventilator alarm: low SpO₂, high pressure", detail: "SpO₂ 86%, peak 48 cmH₂O", by: "Ventilator" },
				],
			};
		},
	},
	{
		after: "start",
		delay: 6,
		// 2. 03:11: Sidney's ED calls a stroke code: left-sided weakness, NIHSS 9, last known well 02:30, AFib off apixaban
		// for 4 months (cost). CT shows no bleed. Her NEWS2 is low; the stroke code makes her Critical.
		label: "Sidney ED, 03:11: stroke code for Shaw, NIHSS 9. Two Critical alerts at once",
		changes: () => {
			const detail = sampleScenario5LindaAlertDetail();
			return {
				admit: [{ census: sampleScenario5LindaCensus(), monitoring: sampleScenario5LindaMonitoring(), record: shawRecord("alert") }],
				fire: [
					{
						...detail.alert,
						evidence: [
							"NIHSS 9 at 02:58: left face and arm weakness, dysarthria, gaze to the right",
							"Last known well 02:30; in the ED at 02:52",
							"CT head at 03:05: no bleed, ASPECTS 9. CTA being read",
							"AFib, HR 112; off apixaban 4 months for cost. BP 192/104",
						],
					},
				],
				log: [
					{ patientId: "p31", kind: "alert", title: "Stroke code called", detail: "NIHSS 9, last known well 02:30. CT: no bleed", by: jenna },
				],
			};
		},
	},
	{
		after: "start",
		delay: 9,
		// 2. How they rank, and why: both Critical. Walter's score is High (10) and rose 5 in 4 h, so he's #1. Linda's
		// NEWS2 is Low (3): the score doesn't see a stroke, so Active alerts ranks her after him and after any older
		// Critical alert on a High score (Sarah Miller's, while it lasts). The notice says so rather than a fixed rank.
		label: "Two Critical alerts in a minute: Pierce ranked #1, Shaw after him",
		changes: () => ({
			notices: [
				{
					id: "surge-ranking",
					patientId: "p30",
					alertId: "live-pierce",
					title: "2 Critical alerts in a minute",
					description:
						"#1 Pierce, Regional West: SpO₂ 86% on the ventilator, NEWS2 10 High, up 5 in 4 h. Shaw, Sidney: stroke code, NIHSS 9, inside the thrombolysis window. NEWS2 doesn't score a stroke (hers is 3, Low), so she ranks after him. Intercept's backup can take one.",
					actionLabel: "Open Pierce's alert",
				},
			],
		}),
	},
	{
		after: "consult",
		alertId: "live-pierce",
		delay: 5,
		// 3. The clinician took Walter: the platform offers Linda to the backup.
		label: "You're on Pierce's consult. Shaw's stroke code can go to Intercept's backup",
		changes: () => ({
			notices: [
				{
					id: "shaw-overflow",
					patientId: "p31",
					alertId: "live-shaw",
					title: "Send Shaw to Intercept's backup?",
					description:
						"You're on Pierce's consult. Intercept's backup intensivist, Mark Sullivan, MD, can take the stroke code now: the panel, CT images and NIHSS go with it.",
					actionLabel: "Open Shaw's alert",
				},
			],
		}),
	},

	// 3. Overflow, once Linda's alert is sent to the backup (escalated to Intercept's backup intensivist).
	{
		after: "overflow",
		alertId: "live-shaw",
		delay: 3,
		label: "Intercept's backup intensivist accepts Shaw's stroke code",
		changes: () => ({
			details: {
				"live-shaw": all(
					// Sent at 03:12, on the scenario's clock, as the coverage service records it.
					(detail) => (detail.overflow ? { ...detail, overflow: { ...detail.overflow, sentAt: clock(2) } } : detail),
					withStep({ id: "accepted", label: "Accepted by Mark Sullivan, MD", at: clock(3), detail: "Intercept backup intensivist, reviewing the panel and CT" }),
				),
			},
			log: [{ patientId: "p31", kind: "consult", title: "Stroke code accepted by Intercept's backup", detail: "Panel, CT images and NIHSS received", by: mark }],
		}),
	},
	// The neurology consult, requested in the same click as the overflow (its checkbox) and running alongside the stroke
	// pathway: nothing waits for it (SCA-014, SCA-016). These beats play only when it went with the overflow.
	{
		after: "specialist",
		alertId: "live-shaw",
		delay: 0.5,
		label: "Shaw, 03:12: neurology, Emergent, requested with the overflow",
		changes: () => ({
			details: {
				"live-shaw": all(
					(detail) =>
						detail.overflow?.consult
							? { ...detail, overflow: { ...detail.overflow, consult: { ...detail.overflow.consult, requestedAt: clock(2) } } }
							: detail,
					withConsult("requested"),
				),
			},
			log: [{ patientId: "p31", kind: "consult", title: "Neurology consult requested, Emergent", detail: "With the overflow to Intercept's backup. Thrombolysis going ahead per protocol meanwhile" }],
		}),
	},
	{
		after: "specialist",
		alertId: "live-shaw",
		delay: 4,
		label: "Shaw, 03:13: a vascular neurologist accepts",
		changes: () => ({
			details: { "live-shaw": withConsult("accepted") },
			log: [
				{
					patientId: "p31",
					kind: "consult",
					title: "Neurology consult accepted",
					detail: "Vascular neurology: licensed in Nebraska, privileged at Sidney Regional",
					by: allison,
				},
			],
		}),
	},
	{
		after: "overflow",
		alertId: "live-shaw",
		delay: 7,
		label: "Intercept on video with Sidney's ED: 3 min 50 s after the offer",
		changes: () => ({
			details: {
				"live-shaw": withStep({
					id: "connected",
					label: "On video with Sidney's ED",
					at: clock(6),
					detail: `3 min 50 s after the offer: under 5 min. With ${ashley} and ${jenna}`,
				}),
			},
			log: [
				{ patientId: "p31", kind: "consult", title: "Video consult with Sidney's ED", detail: "Intercept's backup intensivist, 3 min 50 s after the offer", by: mark },
				{ patientId: "p31", kind: "outcome", title: "Overflow response time", detail: "Offered 03:12, connected 03:16: 3 min 50 s (goal under 5 min)" },
			],
		}),
	},
	{
		after: "specialist",
		alertId: "live-shaw",
		delay: 9,
		label: "Shaw, 03:19: the neurologist joins the video with Sidney's ED",
		changes: () => ({
			details: { "live-shaw": withConsult("in-session") },
			log: [{ patientId: "p31", kind: "consult", title: "Neurologist joined the video", detail: "7 min after the request", by: allison }],
		}),
	},
	{
		after: "specialist",
		alertId: "live-shaw",
		delay: 12,
		// Her first recommendation agrees with thrombolysis and sets what follows it; tenecteplase (03:31) never waited.
		label: "Shaw, 03:27: neurology's first recommendation, before thrombolysis",
		changes: () => ({
			details: { "live-shaw": withConsult("recommendation-1") },
			log: [
				{
					patientId: "p31",
					kind: "consult",
					title: "Neurology recommendation 1",
					detail: "Nothing against thrombolysis. BP under 180/105, neuro checks, no antithrombotics for 24 h",
					by: allison,
				},
			],
		}),
	},
	{
		after: "overflow",
		alertId: "live-shaw",
		delay: 14,
		// 4. Under the backup's direction: labetalol for BP 192/104, then tenecteplase at 03:31, door-to-needle 39 min.
		label: "Shaw, 03:31: tenecteplase at Sidney under Intercept's direction, door-to-needle 39 min",
		changes: () => ({
			census: { p31: sampleScenario5LindaCensusAt("lysed") },
			monitoring: { p31: sampleScenario5LindaMonitoringAt("lysed") },
			records: { p31: shawRecord("lysed") },
			details: {
				"live-shaw": all(
					withStep({ id: "bp", label: "Labetalol 10 mg IV", at: clock(14), detail: "BP 192/104 → 176/98, under 185/110" }),
					withStep({ id: "lysis", label: "Tenecteplase 18 mg IV", at: clock(21), detail: "0.25 mg/kg. Door-to-needle 39 min" }),
					// Tenecteplase starts the neuro and BP checks, on Sidney's screen and the hub's.
					(detail) => (detail.strokeChecks ? detail : { ...detail, strokeChecks: sampleScenario5LindaChecks(clock(21)) }),
					// The backup accepted her stroke pathway and Sidney's APP co-signed it: it reads Active, unless the hub
					// already decided it (its own decision stands).
					(detail) =>
						detail.pathwayStatus && detail.pathwayStatus !== "suggested"
							? detail
							: {
									...detail,
									pathwayStatus: "active",
									pathwayRecord: { sentAt: clock(12), cosignedAt: clock(13), note: `Directed by ${mark} (Intercept)` },
								},
				),
			},
			log: [
				{ patientId: "p31", kind: "order", title: "Labetalol 10 mg IV", detail: "BP 192/104 → 176/98", by: mark },
				{ patientId: "p31", kind: "order", title: "Tenecteplase 18 mg IV given", detail: "0.25 mg/kg at 03:31. Door-to-needle 39 min", by: ashley },
				{ patientId: "p31", kind: "order", title: "Post-thrombolysis checks started", detail: "Neuro and BP every 15 min for 2 h, then every 30 min. BP under 180/105", by: "Stroke protocol" },
			],
		}),
	},
	// 4. Her checks, charted at Sidney's bedside; the hub reads them. The 03:47 one finds her BP over target, which alerts
	// her nurse and the backup (PRD Clinical surveillance CSU-041); the 04:01 one is late: nudged at 04:11.
	{
		after: "overflow",
		alertId: "live-shaw",
		delay: 27,
		label: "Shaw, 03:47: first check, BP 184/100, over target. Her nurse and the backup are alerted",
		changes: () => ({
			// Her monitor reads the same cuff pressure; NEWS2 stays 1 (a systolic of 184 scores 0).
			census: {
				p31: {
					...sampleScenario5LindaCensusAt("lysed"),
					vitals: [
						{ label: "Heart Rate", shortLabel: "HR", value: 108 },
						{ label: "MAP", value: 128 },
						{ label: "SpO₂", value: "96%" },
						{ label: "Resp. Rate", shortLabel: "RR", value: 16 },
					],
				},
			},
			monitoring: {
				p31: { ...sampleScenario5LindaMonitoringAt("lysed"), vitals: { hr: 108, spo2: 96, systolic: 184, diastolic: 100, map: 128, rr: 16 } },
			},
			details: { "live-shaw": withChecks(1, { rechecked: false }) },
			log: [
				{ patientId: "p31", kind: "order", title: "Neuro and BP check charted", detail: "BP 184/100, HR 108, NIHSS 8. No headache, vomiting or bleeding", by: ashley },
				{ patientId: "p31", kind: "alert", title: "BP over target after thrombolysis", detail: `184/100 at the 03:47 check, target under 180/105. Alerted ${ashley} and ${mark}`, by: "Stroke protocol" },
			],
			notices: [
				{
					id: "shaw-bp-over-target",
					patientId: "p31",
					alertId: "live-shaw",
					title: "BP over target after thrombolysis",
					description: `Shaw's 03:47 check: 184/100, target under 180/105. ${ashley} and ${mark} were alerted.`,
					actionLabel: "Open checks",
				},
			],
		}),
	},
	{
		after: "overflow",
		alertId: "live-shaw",
		delay: 29,
		label: "Shaw, 03:57: labetalol 10 mg IV again; the recheck reads 172/94",
		changes: () => ({
			census: { p31: sampleScenario5LindaCensusAt("lysed") },
			monitoring: { p31: sampleScenario5LindaMonitoringAt("lysed") },
			details: { "live-shaw": withChecks(1, { rechecked: true }) },
			log: [
				{ patientId: "p31", kind: "order", title: "Labetalol 10 mg IV", detail: "BP over target after thrombolysis: 184/100 → 172/94 on the 03:57 recheck", by: ashley },
			],
		}),
	},
	{
		after: "overflow",
		alertId: "live-shaw",
		delay: 31,
		label: "Shaw's 04:01 check is 10 min overdue. Her nurse and the backup are nudged",
		changes: () => ({
			details: { "live-shaw": withChecks(2, { overdue: true }) },
			log: [{ patientId: "p31", kind: "alert", title: "Neuro and BP check 10 min overdue", detail: `04:01 check. Nudged ${ashley} and ${mark}`, by: "Stroke protocol" }],
			notices: [
				{
					id: "shaw-check-overdue",
					patientId: "p31",
					alertId: "live-shaw",
					title: "Neuro and BP check 10 min overdue",
					description: `Shaw's 04:01 post-thrombolysis check isn't charted. ${ashley} and ${mark} were nudged.`,
					actionLabel: "Open checks",
				},
			],
		}),
	},
	{
		after: "overflow",
		alertId: "live-shaw",
		delay: 34,
		label: "Shaw, 04:13: the late check is in. BP 170/92, NIHSS 7",
		changes: () => ({
			details: { "live-shaw": withChecks(2) },
			log: [{ patientId: "p31", kind: "order", title: "Neuro and BP check charted, 12 min late", detail: "BP 170/92, HR 106, NIHSS 7", by: ashley }],
		}),
	},
	{
		after: "overflow",
		alertId: "live-shaw",
		delay: 37,
		label: "Shaw, 04:15: BP 172/94, NIHSS 6",
		changes: () => ({
			details: { "live-shaw": withChecks(3) },
			log: [{ patientId: "p31", kind: "order", title: "Neuro and BP check charted", detail: "BP 172/94, HR 104, NIHSS 6", by: ashley }],
		}),
	},
	{
		after: "overflow",
		alertId: "live-shaw",
		delay: 41,
		label: "Shaw, 04:31: BP 168/92, NIHSS 6. Ready for transport",
		changes: () => ({
			details: { "live-shaw": withChecks(4) },
			log: [{ patientId: "p31", kind: "order", title: "Neuro and BP check charted", detail: "BP 168/92, HR 98, NIHSS 6", by: ashley }],
		}),
	},
	{
		after: "overflow",
		alertId: "live-shaw",
		delay: 20,
		// 4. CTA read at 03:40: right M1 occlusion. Sidney can't do a thrombectomy, so the transfer comes up, with the
		// centers, the packet built from her record and door-in-door-out from 02:52.
		label: "Shaw's CTA: right M1 occlusion. Transfer for thrombectomy, packet built",
		changes: () => ({
			details: {
				"live-shaw": all(
					withStep({ id: "cta", label: "CTA: right M1 occlusion", at: clock(30), detail: "Large-vessel occlusion: needs a thrombectomy" }),
					(detail) => ({ ...detail, transfer: { ...sampleScenario5LindaTransfer(clock), decided: detail.transfer?.decided } }),
				),
			},
			log: [{ patientId: "p31", kind: "alert", title: "CTA: right M1 occlusion", detail: "Thrombectomy needed. Transfer packet built from the record", by: "Radiology, Sidney" }],
			notices: [
				{
					id: "shaw-transfer",
					patientId: "p31",
					alertId: "live-shaw",
					title: "Transfer needed: right M1 occlusion",
					description: "Shaw needs a thrombectomy. Two centers are accepting, and her transfer packet is built from the record.",
					actionLabel: "Open transfer",
				},
			],
		}),
	},
	{
		after: "specialist",
		alertId: "live-shaw",
		delay: 22,
		label: "Shaw, 03:41: the neurologist reassesses after the CTA",
		changes: () => ({
			details: { "live-shaw": withConsult("reassessing") },
			log: [{ patientId: "p31", kind: "consult", title: "Neurologist reassessing after the CTA", detail: "Back on video with Sidney's ED", by: allison }],
		}),
	},
	{
		after: "specialist",
		alertId: "live-shaw",
		delay: 25,
		label: "Shaw, 03:44: neurology's second recommendation: thrombectomy, transfer now",
		changes: () => ({
			details: { "live-shaw": withConsult("recommendation-2") },
			log: [{ patientId: "p31", kind: "consult", title: "Neurology recommendation 2", detail: "Thrombectomy candidate: transfer now", by: allison }],
		}),
	},

	// 4. The transfer, once requested.
	{
		after: "transfer",
		alertId: "live-shaw",
		delay: 3,
		label: "Shaw's transfer packet sent and accepted",
		changes: () => ({
			details: {
				"live-shaw": withTransfer((transfer) => ({
					...transfer,
					packet: transfer.packet && { ...transfer.packet, sent: { at: clock(34), to: receivingName(transfer) } },
				})),
			},
			log: [{ patientId: "p31", kind: "order", title: "Transfer packet sent", detail: "Images, NIHSS, times, tenecteplase, labs, consent. Bed accepted", by: "Transfer center" }],
		}),
	},
	{
		after: "transfer",
		alertId: "live-shaw",
		delay: 8,
		label: "Shaw, 04:05: the helicopter lifts off from Scottsbluff",
		changes: () => ({
			log: [{ patientId: "p31", kind: "order", title: "Helicopter dispatched", detail: "25 min to Sidney. NIHSS 6 at 04:15", by: "Transfer center" }],
		}),
	},
	{
		after: "transfer",
		alertId: "live-shaw",
		delay: 14,
		// 4. Door-out at 04:38: door-in-door-out 1 h 46 min, under the 2 h goal. Her alert resolves and the outcomes are
		// written for the night's report (Scenario 6).
		label: "Shaw leaves Sidney at 04:38: door-in-door-out 1 h 46 min",
		changes: () => ({
			census: { p31: sampleScenario5LindaCensusAt("transferred") },
			monitoring: { p31: sampleScenario5LindaMonitoringAt("transferred") },
			records: { p31: shawRecord("transferred") },
			details: {
				"live-shaw": all(
					withTransfer((transfer) => ({
						...transfer,
						doorInDoorOut: transfer.doorInDoorOut && { ...transfer.doorInDoorOut, doorOut: clock(88) },
					})),
					// Every suggestion decided: the backup closes the consult, and the neurologist's note is filed.
					(detail) => (detail.specialistConsult ? withConsult("closed")(detail) : detail),
					// Her checks stop listing at door-out (who watches them after is open, CSU-OD-05).
					(detail) =>
						detail.strokeChecks
							? {
									...detail,
									strokeChecks: {
										...detail.strokeChecks,
										left: { at: clock(88), to: detail.transfer ? receivingName(detail.transfer) : "the receiving center" },
									},
								}
							: detail,
				),
			},
			resolve: {
				"live-shaw": {
					by: mark,
					reason: "Transferred",
					note: "Tenecteplase at 03:31; right M1 occlusion, to a thrombectomy center by helicopter at 04:38.",
				},
			},
			log: [
				{
					patientId: "p31",
					kind: "outcome",
					title: "Stroke outcomes recorded",
					detail:
						"Time to intensivist 5 min (overflow to Intercept, 3 min 50 s) · Time to neurologist 7 min · Door-to-needle 39 min · Door-in-door-out 1 h 46 min (goal 2 h) · Payer: Medicaid",
				},
				{ patientId: "p31", kind: "consult", title: "Neurology consult closed", detail: "Specialist consult note signed by Allison Nolan, MD", by: mark },
			],
		}),
	},
	{
		after: "transfer",
		alertId: "live-shaw",
		delay: 20,
		// 6. Linda's encounter is done: the AI drafts its note from the data and the call, for Mark Sullivan to sign.
		label: "AI drafted the note for Shaw's stroke code",
		changes: () => {
			drafted.add("linda");
			return {
				records: { p31: shawRecord("transferred", { drafted: true }) },
				log: [{ patientId: "p31", kind: "note", title: "Event note drafted by AI", detail: `From the data and the call, for ${mark} to edit and sign`, by: "AI Scribe" }],
			};
		},
	},

	// 5. Walter stabilized, once his pathway is accepted.
	{
		after: "pathway",
		alertId: "live-pierce",
		delay: 4,
		label: "Pierce: FiO₂ 0.60, rate 14, nebulizers in. Thick plug suctioned",
		changes: () => ({
			log: [
				{ patientId: "p30", kind: "order", title: "Ventilator changed", detail: "FiO₂ 0.60, rate 14, I:E 1:4", by: kevin },
				{ patientId: "p30", kind: "order", title: "Albuterol and ipratropium in-line", detail: "First of three, every 2 h", by: kevin },
				{ patientId: "p30", kind: "order", title: "Suctioned: thick tan plug", detail: "SpO₂ 86% → 89%", by: lauren },
			],
		}),
	},
	{
		after: "pathway",
		alertId: "live-pierce",
		delay: 12,
		// 5. 04:30: SpO₂ 92% on FiO₂ 0.45, auto-PEEP 3, peak 34, RR 20. NEWS2 back to Medium, so he drops down the list.
		label: "Pierce, 04:30: SpO₂ 92%, auto-PEEP 3. His score drops back down the list",
		changes: () => ({
			census: { p30: sampleScenario5WalterCensusAt("stabilized") },
			monitoring: { p30: sampleScenario5WalterMonitoringAt("stabilized") },
			records: { p30: pierceRecord("stabilized") },
			resolve: {
				"live-pierce": {
					by: INTENSIVIST,
					reason: "Treated",
					note: "Plug suctioned, air trapping eased (rate 14, I:E 1:4), bronchodilators every 2 h. SpO₂ 92% on FiO₂ 0.45.",
				},
			},
			log: [
				{ patientId: "p30", kind: "outcome", title: "SpO₂ 92% on FiO₂ 0.45", detail: "Auto-PEEP 3, peak 34. ABG pH 7.34, PaCO₂ 56", by: "Lab, Regional West" },
				{ patientId: "p30", kind: "outcome", title: "Ventilator event outcomes recorded", detail: "Time to intensivist 2 min · SpO₂ back in range in 80 min · Payer: Medicare" },
			],
		}),
	},
	{
		after: "pathway",
		alertId: "live-pierce",
		delay: 18,
		// 6. Walter's encounter is done: the AI drafts its note for the clinician to edit and sign on his page.
		label: "AI drafted the note for Pierce's ventilator event",
		changes: () => {
			drafted.add("walter");
			return {
				records: { p30: pierceRecord("stabilized", { drafted: true }) },
				log: [{ patientId: "p30", kind: "note", title: "Event note drafted by AI", detail: "From the ventilator data and your call, to edit and sign", by: "AI Scribe" }],
				notices: [
					{
						id: "pierce-note",
						patientId: "p30",
						title: "Pierce's event note is drafted",
						description: `Drafted by AI from the ventilator data and your call: review, edit and sign it in Notes. About ${sampleScenario5DocumentationMinutes.walter} min of typing saved.`,
						actionLabel: "Open patient",
						opens: "patient",
					},
				],
			};
		},
	},
	// 6. The 07:00 handoff report builds itself once the night's events are in; it counts the documentation minutes the
	// drafts saved this shift. After Walter's pathway or Linda's transfer, whichever comes last.
	...(["pathway", "transfer"] as const).map(
		(after): ScenarioBeat => ({
			after,
			alertId: after === "pathway" ? "live-pierce" : "live-shaw",
			delay: 26,
			label: "07:00 handoff report built from the night's events",
			changes: () => {
				// Only once both encounters are drafted, so it plays after whichever finishes last.
				if (!(drafted.has("walter") && drafted.has("linda"))) return {};
				const minutes = sampleScenario5DocumentationMinutes.walter + sampleScenario5DocumentationMinutes.linda;
				return {
					notices: [
						{
							id: "surge-handoff",
							patientId: "p30",
							title: "07:00 handoff report is ready",
							description: `Built from the night across five hospitals: 2 events, 1 overflow, 1 specialist consult, 1 transfer. 2 notes drafted by AI: ${minutes} min of documentation saved this shift.`,
							actionLabel: "Open handoff",
							opens: "handoff",
						},
					],
				};
			},
		}),
	),
];

const sampleScenario5: ScenarioDefinition = {
	patientIds: ["p30", "p31"],
	alertIds: ["live-pierce", "live-shaw"],
	beats: scenario5Beats,
};

export { sampleScenario5 };
