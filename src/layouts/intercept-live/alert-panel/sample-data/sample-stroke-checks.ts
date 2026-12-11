import type { StrokeCheck, StrokeCheckAssessment, StrokeCheckPhase, StrokeCheckReadings, StrokeCheckSchedule } from "../stroke-checks";

// Scenario 5: Linda Shaw's (`p31`) checks after tenecteplase at 03:31 in Sidney's ED (PRD Clinical surveillance
// CSU-040). Typical post-thrombolysis values: every 15 min for 2 h, every 30 min for 6 h, hourly to 24 h, blood pressure
// under 180/105 (neurology's first recommendation says the same). Her values agree with her monitor and Census card:
// 172/94, HR 104, NIHSS 6 at about 04:15 (`lysed`); 168/92, HR 98 at door-out, 04:38 (`transferred`). NIHSS 9 at the
// stroke code. The first check, 03:47, finds 184/100, over target: her nurse and the backup intensivist are alerted, she
// gets a second labetalol 10 mg IV (the first, 03:24, took 192/104 to 176/98) and the 03:57 recheck reads 172/94. The
// 04:01 check is charted 12 min late, after the CTA read: the nurse and the backup are nudged at 04:11. No neuro change,
// headache, vomiting or bleeding at any check. Antithrombotics wait for the CT head at 24 h, 03:31 the next night.

/** Typical post-thrombolysis intervals, until the hospital's protocol replaces them. */
const sampleStrokeCheckPhases: StrokeCheckPhase[] = [
	{ everyMinutes: 15, forHours: 2 },
	{ everyMinutes: 30, forHours: 6 },
	{ everyMinutes: 60, forHours: 16 },
];

/** Linda's schedule as tenecteplase goes in, before the first check. `startedAt` is 03:31. */
const sampleScenario5LindaChecks = (startedAt: string): StrokeCheckSchedule => ({
	title: "Post-thrombolysis checks",
	source: "Typical post-thrombolysis values, until Sidney Regional's stroke protocol replaces them",
	startedWith: "Tenecteplase 18 mg IV",
	startedAt,
	sharedWith: "Sidney Regional",
	phases: sampleStrokeCheckPhases,
	bpTarget: { systolic: 180, diastolic: 105 },
	baselineNihss: 9,
	checks: [],
	antithromboticHold: {
		imaging: "24 h CT head",
		dueAt: new Date(Date.parse(startedAt) + 24 * 60 * 60_000).toISOString(),
		status: "pending",
	},
});

/** Nothing found at a check. */
const noFindings: StrokeCheckAssessment = { neuroChange: false, headacheOrVomiting: false, bleeding: false };

/** Linda's charted values, by check number (1 is 03:46). */
const sampleScenario5LindaCheckReadings: Record<1 | 2 | 3 | 4, StrokeCheckReadings> = {
	1: {
		systolic: 184,
		diastolic: 100,
		heartRate: 108,
		nihss: 8,
		neuro: "Alert, follows commands. Left arm drift less than at the code",
		assessment: noFindings,
	},
	2: { systolic: 170, diastolic: 92, heartRate: 106, nihss: 7, neuro: "Alert, oriented. No new deficit", assessment: noFindings },
	3: { systolic: 172, diastolic: 94, heartRate: 104, nihss: 6, neuro: "Alert, oriented. Speech clearer", assessment: noFindings },
	4: { systolic: 168, diastolic: 92, heartRate: 98, nihss: 6, neuro: "Unchanged. Ready for transport", assessment: noFindings },
};

/**
 * Linda's checks as charted up to `upTo` (1 to 4), each at its scheduled time from `at(minutes after 03:10)`: the first
 * over target and alerted, the second late and nudged. `overdue` leaves the last one open and overdue, before it's
 * charted. `rechecked` adds the first check's recheck after labetalol (from the second check on, unless set).
 */
function sampleScenario5LindaCheckList(
	at: (minutes: number) => string,
	upTo: 1 | 2 | 3 | 4,
	{ overdue = false, rechecked = upTo > 1 }: { overdue?: boolean; rechecked?: boolean } = {},
): StrokeCheck[] {
	const ashley = "Ashley Brooks, RN";
	const mark = "Mark Sullivan, MD";
	const nudge = { at: at(61), to: [ashley, mark] };
	// 03:47: 184/100 alerts the nurse and the backup; labetalol at 03:49; the recheck at 03:57.
	const overTarget: Partial<StrokeCheck> = {
		alert: { reason: "BP over target", at: at(37), to: [ashley, mark] },
		...(rechecked ? { rechecks: [{ at: at(47), systolic: 172, diastolic: 94, by: ashley, after: "labetalol 10 mg IV" }] } : {}),
	};
	// Scheduled 03:46, 04:01, 04:16, 04:31; charted 03:47, 04:13 (late), 04:15, 04:31.
	const scheduled = [36, 51, 66, 81];
	const charted = [37, 63, 65, 81];
	return ([1, 2, 3, 4] as const).slice(0, upTo).map((number) => {
		const id = `c${number}`;
		const open = overdue && number === upTo;
		if (open) return { id, at: at(scheduled[number - 1]), status: "overdue", ...(number === 2 ? { nudge } : {}) };
		return {
			id,
			at: at(scheduled[number - 1]),
			status: "done",
			readings: sampleScenario5LindaCheckReadings[number],
			done: { by: ashley, at: at(charted[number - 1]) },
			...(number === 1 ? overTarget : {}),
			...(number === 2 ? { nudge } : {}),
		};
	});
}

export { sampleScenario5LindaCheckList, sampleScenario5LindaChecks, sampleStrokeCheckPhases };
