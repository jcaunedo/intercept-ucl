import type { MonitorVitals } from "@/components/data-display/patient-monitor/index";

import type { TriageAlert } from "../monitoring";

// Synthetic data (PRD MON-080, MON-081): a scripted live feed for the Monitoring Live story. Each step changes some
// patients' vitals and alerts, over `sampleMonitoringPatients` / `sampleMonitoringAlerts`: an alert's severity goes up or
// down (a Medium becomes High, a Critical eases to Medium), new ones fire, others resolve. It starts from the three
// default alerts (Miller Critical, Johnson and Anderson Low) and builds up from there. Sorted by Alert, the
// panel moves patients as their worst alert changes, highest severity first. After the last step the feed returns to
// the start.
//
// Margaret Hayes isn't in it: her story is Scenario 1 (`sample-data/sample-scenario-1.ts`), which plays only from the
// Prototype menu.

type LiveStep = {
	/** What happens, for the story's caption. */
	label: string;
	/** Vitals that change, by patient id. MAP is (systolic + 2 × diastolic) / 3. */
	vitals?: Record<string, Partial<MonitorVitals>>;
	/** Existing alerts whose severity (and wording) changes, by alert id. */
	update?: Record<string, Partial<Pick<TriageAlert, "severity" | "title">>>;
	/** Alerts that fire now (`firedAt` is set when the step runs). */
	fire?: Omit<TriageAlert, "firedAt">[];
	/** Ids of alerts resolved now. */
	resolve?: string[];
	/** Who resolved each (by alert id), and why: someone at the hospital, not the signed-in clinician. */
	resolvedBy?: Record<string, { by: string; reason?: string }>;
};

const sampleLiveScenario: LiveStep[] = [
	{
		// Johnson's card is in the first row, so the resolve (green blink, "Resolved", then the move) is easy to see.
		label: "Johnson's SpO₂ recovers: the alert is resolved",
		vitals: { p2: { hr: 104, spo2: 94 } },
		resolve: ["a4"],
		resolvedBy: { a4: { by: "Ashley Bell, RN", reason: "Treated" } },
	},
	{
		label: "Moore's pressure drifts down: a new Medium alert",
		vitals: { p10: { hr: 108, systolic: 82, diastolic: 44, map: 57 } },
		fire: [
			{ id: "live-1", patientId: "p10", severity: "medium", title: "MAP below 65 mmHg", flag: "MAP", source: { kind: "rule", name: "Hemodynamics" } },
		],
	},
	{
		label: "Thompson's pressor dose climbs: a new Medium alert",
		vitals: { p4: { hr: 104, systolic: 88, diastolic: 47, map: 61 } },
		fire: [
			{ id: "live-2", patientId: "p4", severity: "medium", title: "Norepinephrine up 2 steps in 1 h", flag: "Norepinephrine", source: { kind: "rule", name: "Vasopressors" } },
		],
	},
	{
		label: "Moore worsens: Medium becomes Critical",
		vitals: { p10: { hr: 124, systolic: 74, diastolic: 40, map: 51, rr: 28 } },
		update: { "live-1": { severity: "critical", title: "MAP below 60 mmHg" } },
	},
	{
		label: "Miller responds to treatment: Critical eases to Medium",
		vitals: { p1: { hr: 114, systolic: 96, diastolic: 56, map: 69 } },
		update: { a1: { severity: "medium", title: "Sepsis candidate, bundle started" } },
	},
	{
		label: "Harris's PEEP differs from the order: a new High alert",
		fire: [
			{
				id: "live-3",
				patientId: "p9",
				severity: "high",
				title: "PEEP differs from the active order",
				flag: "PEEP",
				source: { kind: "ai", name: "Vent-Order Mismatch" },
				recommendation: "Check the ventilator against the order.",
				evidence: ["Ventilator PEEP 8 cmH₂O", "Active order: PEEP 10 cmH₂O (James Turner, 10:42)"],
			},
		],
	},
	{
		label: "Thompson's pressor dose climbs again: Medium becomes High",
		vitals: { p4: { hr: 110, systolic: 84, diastolic: 45, map: 58 } },
		update: { "live-2": { severity: "high", title: "Norepinephrine up 3 steps in 1 h" } },
	},
	{
		label: "Harris's PEEP is corrected: the alert is resolved",
		resolve: ["live-3"],
		resolvedBy: { "live-3": { by: "Kelly Ortiz, RN", reason: "Treated" } },
	},
];

export { sampleLiveScenario, type LiveStep };
