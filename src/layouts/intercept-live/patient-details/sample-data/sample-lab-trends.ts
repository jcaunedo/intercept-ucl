import type { PatientRecord } from "../patient-details";
import type { PatientChart } from "../sections/chart-section";
import type { PatientTimeline } from "../sections/timeline-section";
import type { LabTrendBaseline, LabTrendEvent, LabTrendPoint, PatientLabTrends } from "../sections/lab-trends";
import { sampleChartByPatient } from "./sample-chart";
import { samplePatientBaseRecords } from "./sample-patient-records";

// Synthetic data (PRD Patient details PDP-150) for the Labs tab's Lab trends: each Census patient's earlier results,
// before the chart's previous and latest, so every test has a history to chart. The history covers the whole stay
// (Dec 3, 2026, user's call: "Labs expanded throughout all time, from admission date to current day"): a draw on
// arrival, then once a day in the early morning, drifting from a value near the edge of the range toward the chart's
// previous result, with a small deterministic wobble. Sarah Miller (`p1`) is written by hand to tell her sepsis story:
// lactate 3.4 on arrival, down to 1.8 with fluids, back up to 2.2 and 4.1 as she becomes septic again; creatinine from
// her outpatient 0.8 to 1.9; procalcitonin rising, the latest one pending.

const MINUTE = 60_000;
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * MINUTE).toISOString();
const hoursAgo = (hours: number) => minutesAgo(hours * 60);
/** "Aug 18": the day `days` ago, for an outpatient baseline. */
const dayLabel = (days: number) => new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(Date.now() - days * 24 * 60 * MINUTE);

/** A stable number from a string, so every session draws the same history. */
const hash = (text: string) => [...text].reduce((total, char) => (total * 31 + char.charCodeAt(0)) % 1_000_003, 7);
const wobble = (seed: number, step: number) => Math.sin(seed / 97 + step * 1.7) * 0.6 + Math.sin(seed / 31 + step * 3.1) * 0.4;

const toNumber = (value: string | undefined) => (value === undefined ? Number.NaN : Number.parseFloat(value.replace(/,/g, "")));
const decimalsOf = (value: string) => value.match(/\.(\d+)/)?.[1].length ?? 0;

function rangeOf(range: string | undefined) {
	if (!range) return undefined;
	const between = range.match(/^\s*(-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)\s*$/);
	if (between) return { low: Number(between[1]), high: Number(between[2]) };
	const under = range.match(/^\s*under\s+(\d+(?:\.\d+)?)\s*$/i);
	if (under) return { high: Number(under[1]) };
	const over = range.match(/^\s*over\s+(\d+(?:\.\d+)?)\s*$/i);
	if (over) return { low: Number(over[1]) };
	return undefined;
}

/**
 * The results an admission note quotes from arrival, by test (`sample-notes.ts`'s histories), so the arrival draw says
 * the same. Keep in step with the notes.
 */
const admissionValues: Record<string, Record<string, string>> = {
	p3: { Lactate: "4.6" },
	p8: { Hemoglobin: "7.2" },
	p11: { Platelets: "131" },
	p28: { Hemoglobin: "10.9" },
	// The directory's other patients, as their admission notes and briefs tell their stays.
	h1: { Creatinine: "2.1", WBC: "19.6", Lactate: "4.4" },
	h2: { Bilirubin: "3.1", WBC: "17.9", Creatinine: "1.1" },
	h4: { "Troponin I": "0.92", Potassium: "5.6" },
	h6: { Magnesium: "1.2", AST: "121" },
	h7: { Sodium: "129", WBC: "16.4" },
};

/**
 * Earlier draws for every numeric test in a chart, over the whole stay: one half an hour after the hospital admission
 * (the value the admission note quotes, if it does), then one each early morning up to the day before the chart's
 * previous result (or its latest, without one). None when that result is itself the arrival draw (within 3 h of it).
 */
function generatedHistory(chart: PatientChart, admittedHoursAgo: number, onArrival: Record<string, string> = {}): Record<string, LabTrendPoint[]> {
	const history: Record<string, LabTrendPoint[]> = {};
	for (const panel of chart.panels) {
		for (const result of panel.results) {
			const anchorValue = toNumber(result.previous?.value ?? result.value);
			const anchorAt = result.previous?.at ?? result.resultedAt ?? result.collectedAt;
			if (Number.isNaN(anchorValue) || !anchorAt) continue;
			const latest = toNumber(result.value);
			const range = rangeOf(result.range);
			const seed = hash(`${chart.updatedAt.slice(0, 10)}${result.name}`);
			const decimals = Math.max(decimalsOf(result.value ?? ""), decimalsOf(result.previous?.value ?? ""));
			// Where it started: inside the range, at the side the patient is heading to, so the line tells the change.
			const heading = Number.isNaN(latest) ? 0 : Math.sign(latest - anchorValue);
			const quoted = toNumber(onArrival[result.name]);
			const start = !Number.isNaN(quoted)
				? quoted
				: range?.low !== undefined && range.high !== undefined
					? heading > 0
						? range.low + (range.high - range.low) * 0.7
						: heading < 0
							? range.low + (range.high - range.low) * 0.3
							: anchorValue
					: anchorValue * (heading > 0 ? 0.8 : heading < 0 ? 1.15 : 1);
			const anchorHours = (Date.now() - Date.parse(anchorAt)) / (60 * MINUTE);
			const arrivalHours = admittedHoursAgo - 0.5;
			if (arrivalHours - anchorHours < 3) continue;
			// Daily draws at least 6 h after the arrival draw, so the two never crowd each other.
			const days = Math.max(0, Math.floor((arrivalHours - 6 - anchorHours) / 24));
			const points: LabTrendPoint[] = [
				{ at: hoursAgo(arrivalHours), resultedAt: hoursAgo(arrivalHours - 0.75), value: Math.max(0, start).toFixed(decimals) },
			];
			for (let day = days; day >= 1; day--) {
				// Early morning draws, a little apart each day.
				const hours = anchorHours + day * 24 + ((seed + day * 13) % 50) / 60;
				const share = 1 - day / (days + 1);
				const value = start + (anchorValue - start) * share + wobble(seed, day) * Math.abs(anchorValue) * 0.04;
				points.push({
					at: hoursAgo(hours),
					resultedAt: hoursAgo(hours - 0.75),
					value: Math.max(0, value).toFixed(decimals),
				});
			}
			history[result.name] = points;
		}
	}
	return history;
}

/**
 * Each earlier result with the flag the lab gave it, from its test's range in the chart (the sample stands in for the
 * lab: Lab trends never works a flag out itself).
 */
function withFlags(history: Record<string, LabTrendPoint[]>, chart: PatientChart): Record<string, LabTrendPoint[]> {
	const ranges = new Map(chart.panels.flatMap((panel) => panel.results.map((result) => [result.name, rangeOf(result.range)] as const)));
	return Object.fromEntries(
		Object.entries(history).map(([name, points]) => {
			const range = ranges.get(name);
			return [
				name,
				points.map((point) => {
					const value = toNumber(point.value);
					if (!range || Number.isNaN(value)) return point;
					const flag = range.low !== undefined && value < range.low ? "low" : range.high !== undefined && value > range.high ? "high" : undefined;
					return flag ? { ...point, flag } : point;
				}),
			];
		}),
	);
}

/** An outpatient creatinine, when the patient had one: their kidneys' normal before this illness. */
function creatinineBaseline(problems: string[], sex: "F" | "M"): LabTrendBaseline | undefined {
	if (problems.some((problem) => /end-stage|dialysis/i.test(problem))) return undefined;
	if (problems.some((problem) => /chronic kidney/i.test(problem))) return { value: 1.7, label: `Outpatient, ${dayLabel(84)}` };
	return { value: sex === "M" ? 1 : 0.8, label: `Outpatient, ${dayLabel(97)}` };
}

const at = (minutes: number, value: string, note?: string): LabTrendPoint => ({
	at: minutesAgo(minutes),
	resultedAt: minutesAgo(minutes - 40),
	value,
	note,
});

/** A result by when it came back, minutes ago (as the Timeline and notes say it), drawn 40 minutes before. */
const resulted = (minutes: number, value: string): LabTrendPoint => at(minutes + 40, value);

/**
 * Earlier results the Timeline and notes quote, by hand (Nov 30, 2026: the generated draws didn't hold them, so a
 * "Lactate 3.1 resulted" in the Timeline had no point on Lab trends). Each replaces the generated draws from its first
 * point on; the generated ones before it stay. Keep these in step with `sample-timeline.ts` and `sample-notes.ts`.
 */
const writtenHistory: Record<string, Record<string, LabTrendPoint[]>> = {
	// Septic shock from a UTI: lactate 4.6 in the ED (the arrival draw, `admissionValues`), 3.1 resulted yesterday
	// (Timeline), then her chart's 2.4 and 1.6.
	p3: { Lactate: [resulted(1380, "3.1")] },
	// Post-op leukocytosis coming down: 18.9 the day of surgery, 17.6, then her chart's 16.8 (yesterday's note) and 12.1.
	p7: { WBC: [at(8520, "18.9"), at(4560, "17.6")] },
	// Upper GI bleed: hemoglobin 7.2 in the ED (the arrival draw, `admissionValues`), 7.9 after two units (Timeline),
	// then his chart's 7.6 and 8.4.
	p8: { Hemoglobin: [resulted(1300, "7.9")] },
	// Stroke with swelling: sodium 134 when 3% saline started, 136 (Timeline), then her chart's 138 and 141.
	p12: { Sodium: [resulted(1200, "134"), resulted(840, "136")] },
	// Harold Jacobs, a week of labs to fill Lab trends' 7d range (Dec 1, 2026, user's call): his knee replacement at
	// Sidney Regional 6 days ago (144 h), pre-admission testing the day before, then post-op days 0 to 2 there. His chart
	// holds the transfer morning's draw (POD 3, the previous) and yesterday's at Bridgeport (the latest). Blood loss after
	// surgery takes hemoglobin from 14.1 to 10.3, then it climbs (10.6, 11.2: his progress note); creatinine bumps to 1.2
	// on meloxicam (stopped) and settles; glucose rises with the stress of surgery (diet-controlled diabetes).
	p27: {
		Hemoglobin: [at(9720, "14.1"), at(8160, "12.0"), at(7320, "10.9"), at(5880, "10.3")],
		Creatinine: [at(9720, "0.9"), at(7320, "1.2"), at(5880, "1.1")],
		Potassium: [at(9720, "4.4"), at(7320, "4.0"), at(5880, "3.8")],
		Sodium: [at(9720, "140"), at(7320, "136"), at(5880, "135")],
		Glucose: [at(9720, "118"), at(7320, "164"), at(5880, "142")],
		Platelets: [at(9720, "236"), at(7320, "198"), at(5880, "207")],
		Bicarbonate: [at(9720, "25"), at(7320, "23"), at(5880, "24")],
	},
};

/** Clinical events before the admission, by hand, for a patient whose earlier results come from another stay. */
const writtenEvents: Record<string, LabTrendEvent[]> = {
	p27: [{ id: "p27-surgery", at: hoursAgo(144), label: "Left total knee replacement, Sidney Regional" }],
};

/** The generated draws with a patient's written results in place of those from the first written one on. */
function withWritten(history: Record<string, LabTrendPoint[]>, written: Record<string, LabTrendPoint[]> | undefined) {
	if (!written) return history;
	const merged = { ...history };
	for (const [name, points] of Object.entries(written)) {
		const first = Math.min(...points.map((point) => Date.parse(point.at)));
		merged[name] = [...(history[name] ?? []).filter((point) => Date.parse(point.at) < first), ...points];
	}
	return merged;
}

/** Sarah Miller's sepsis story, by hand (her chart holds the previous and latest results). */
const millerTrends: PatientLabTrends = {
	history: {
		Lactate: [at(55 * 60, "3.4"), at(49 * 60, "2.6"), at(1300, "1.8")],
		WBC: [at(55 * 60, "15.6"), at(49 * 60, "14.8")],
		Creatinine: [at(55 * 60, "1.1"), at(49 * 60, "1.2")],
		Potassium: [at(55 * 60, "4.1"), at(49 * 60, "3.9")],
		Hemoglobin: [at(55 * 60, "11.9"), at(49 * 60, "11.2")],
		Procalcitonin: [at(54 * 60, "2.4"), at(1490, "3.1"), at(330, "6.8")],
		Platelets: [at(55 * 60, "214"), at(49 * 60, "196")],
		BUN: [at(55 * 60, "22"), at(49 * 60, "25")],
		Bicarbonate: [at(55 * 60, "22"), at(49 * 60, "22")],
		Glucose: [at(55 * 60, "248"), at(49 * 60, "201")],
		Sodium: [at(55 * 60, "134"), at(49 * 60, "137")],
	},
	baselines: {
		Creatinine: { value: 0.8, label: `Outpatient, ${dayLabel(97)}` },
		Hemoglobin: { value: 12.9, label: `Outpatient, ${dayLabel(97)}` },
	},
	events: [
		{ id: "ev-fluids", at: hoursAgo(54.5), label: "Crystalloid 30 mL/kg" },
		{ id: "ev-abx-1", at: hoursAgo(54), label: "Ceftriaxone and azithromycin started" },
		{ id: "ev-intubated", at: hoursAgo(50), label: "Intubated" },
		{ id: "ev-norepi", at: hoursAgo(26), label: "Norepinephrine started" },
		{ id: "ev-norepi-up", at: minutesAgo(40), label: "Norepinephrine 0.15 → 0.22 mcg/kg/min" },
		{ id: "ev-abx-2", at: minutesAgo(30), label: "Vancomycin and aztreonam started" },
	],
};

const sampleLabTrendsByPatient: Record<string, PatientLabTrends> = Object.fromEntries(
	samplePatientBaseRecords
		.filter((record) => sampleChartByPatient[record.id])
		.map((record) => {
			const chart = sampleChartByPatient[record.id];
			if (record.id === "p1") return [record.id, { ...millerTrends, history: withFlags(millerTrends.history ?? {}, chart) }];
			// The hospital admission, not the ICU's: the history and its "Admitted" marker start where the stay does, as
			// Lab trends' Encounter range does.
			const admittedAt = record.admittedAt ?? record.icuAdmittedAt;
			const admittedHoursAgo = admittedAt ? (Date.now() - Date.parse(admittedAt)) / (60 * MINUTE) : 72;
			const problems = [record.diagnosis ?? "", ...(record.problems ?? [])];
			const sex = chart.panels.some((panel) => panel.results.some((result) => result.name === "Hemoglobin" && result.range === "12.0–17.0")) ? "M" : "F";
			const baseline = creatinineBaseline(problems, sex);
			const events: LabTrendEvent[] = [
				...(writtenEvents[record.id] ?? []),
				...(admittedAt ? [{ id: `${record.id}-admitted`, at: admittedAt, label: "Admitted" }] : []),
			];
			const trends: PatientLabTrends = {
				history: withFlags(withWritten(generatedHistory(chart, admittedHoursAgo, admissionValues[record.id]), writtenHistory[record.id]), chart),
				baselines: baseline ? { Creatinine: baseline } : undefined,
				events,
			};
			return [record.id, trends];
		}),
);

/**
 * The results a patient's Timeline sample tells (`sample-timeline.ts`'s lab lanes, the scenarios' stages included) in
 * Lab trends' history (Nov 30, 2026, user's call: data consistent within the patient). The Labs tab and the Timeline's
 * lab lanes both draw from the chart and this history, so a result the Timeline's story holds shows on both. A point the
 * chart already holds (its previous or latest result: same value within 90 min) is left to it; the others replace the
 * history's draws from the first of them on, as `withWritten` does. The sample Timeline's lab points are at their result time:
 * collected the chart's turnaround for the test before (none in the scenarios, 40 minutes otherwise, a blood gas none).
 */
function withTimelineLabs(
	trends: PatientLabTrends | undefined,
	timeline: PatientTimeline | undefined,
	chart: PatientChart | undefined,
): PatientLabTrends | undefined {
	if (!timeline || !chart) return trends;
	const near = (a: string | undefined, b: number) => a !== undefined && Math.abs(Date.parse(a) - b) <= 90 * MINUTE;
	const written: Record<string, LabTrendPoint[]> = {};
	for (const panel of chart.panels) {
		for (const result of panel.results) {
			const lane = timeline.lanes.find((item) => item.group === "labs" && item.source === "Lab" && item.label === result.name);
			if (!lane) continue;
			// The chart's own turnaround for the test (none in the scenarios, which play in minutes), else 40 minutes, a
			// blood gas none.
			const own =
				result.collectedAt && result.resultedAt ? (Date.parse(result.resultedAt) - Date.parse(result.collectedAt)) / MINUTE : undefined;
			const turnaround = own ?? (panel.name === "Blood gases" ? 0 : 40);
			// The precision the lab reports in: the chart's value, the lane's, or the point's own, whichever has the most.
			const decimals = (value: number) =>
				Math.max(lane.decimals ?? 0, decimalsOf(result.value ?? result.previous?.value ?? ""), decimalsOf(String(value)));
			const held = (value: number, at: number) =>
				(toNumber(result.previous?.value) === value && near(result.previous?.at, at)) ||
				(toNumber(result.value) === value && (near(result.resultedAt, at) || near(result.collectedAt, at)));
			const existing = trends?.history?.[result.name] ?? [];
			// A story point the history already holds (same value within 90 min) is that draw, kept as it is.
			const matched = new Set<LabTrendPoint>();
			const fresh = lane.points.flatMap((point) => {
				if (point.value === null) return [];
				const at = Date.parse(point.at);
				if (held(point.value, at)) return [];
				const same = existing.find((item) => toNumber(item.value) === point.value && (near(item.at, at) || near(item.resultedAt, at)));
				if (same) {
					matched.add(same);
					return [];
				}
				return [{ at: new Date(at - turnaround * MINUTE).toISOString(), resultedAt: point.at, value: point.value.toFixed(decimals(point.value)) }];
			});
			if (!fresh.length) continue;
			// From the story's first point on, the story's draws only; before it, the history's, but none within an hour of
			// a story point (two draws minutes apart with different values would read as a repeat that never happened).
			const story = [...fresh, ...matched];
			const first = Math.min(...story.map((point) => Date.parse(point.at)));
			const kept = existing.filter(
				(item) =>
					matched.has(item) ||
					(Date.parse(item.at) < first && !fresh.some((point) => Math.abs(Date.parse(point.at) - Date.parse(item.at)) < 60 * MINUTE)),
			);
			written[result.name] = [...kept, ...fresh].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
		}
	}
	if (!Object.keys(written).length) return trends;
	return { ...trends, history: withFlags({ ...trends?.history, ...written }, chart) };
}

/** A record with its Timeline's lab results in its lab history (`withTimelineLabs`), for a scenario's stage. */
const withLabHistory = (record: PatientRecord): PatientRecord => ({
	...record,
	labTrends: withTimelineLabs(record.labTrends, record.timeline, record.chart),
});

export { sampleLabTrendsByPatient, withLabHistory, withTimelineLabs };
