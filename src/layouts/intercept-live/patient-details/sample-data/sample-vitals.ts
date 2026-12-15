import type { PatientVitals, VitalReading, VitalSeries } from "../sections/vitals-section";

// Synthetic data (PRD Patient details PDP-150): the last 24 hours of charted vitals for every patient on the Census, in
// step with their records and alerts. Each series ends at the patient's live value in `sample-monitoring.ts` and follows
// their story. Temperatures are charted by hand every 4 hours. EtCO₂ is only for intubated patients. A stay shorter than
// 24 hours starts at ICU admission. Carter's SpO₂ (14 min) and Whitfield's RR (27 min) have stopped reporting, so their
// last values are Stale.
//
// Sarah Miller (`p1`) is written out by hand: MAP falls from about 75 to 58 as norepinephrine goes up; SpO₂ recovers to
// 94% after FiO₂ goes to 60% about 3 hours ago, then falls back to 89%; HR climbs to 128 and RR to 32. Her last
// temperature is 92 min old (Stale). EtCO₂ has a 2-hour gap while the sensor was off.

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

/** The start of the hour `hoursBack` hours ago. */
function hourMark(hoursBack: number) {
	const date = new Date();
	date.setMinutes(0, 0, 0);
	date.setHours(date.getHours() - hoursBack);
	return date.toISOString();
}

/**
 * 24 hourly readings, oldest first: one at the start of each past hour and the newest 2 min ago. `null` is a missing
 * reading.
 */
const hourly = (values: (number | null)[], diastolic?: number[]): VitalReading[] =>
	values.flatMap((value, index) =>
		value === null
			? []
			: [
					{
						at: index === values.length - 1 ? minutesAgo(2) : hourMark(values.length - 1 - index),
						value,
						...(diastolic ? { diastolic: diastolic[index] } : {}),
					},
				],
	);

const systolic = [108, 106, 107, 105, 104, 103, 104, 102, 100, 99, 98, 97, 96, 95, 94, 92, 91, 90, 88, 87, 86, 85, 84, 82];
const diastolic = [58, 57, 58, 57, 56, 56, 55, 55, 54, 54, 53, 53, 52, 52, 51, 51, 50, 49, 49, 48, 48, 47, 47, 46];
// MAP is (systolic + 2 × diastolic) / 3, as on Monitoring.
const map = systolic.map((value, index) => Math.round((value + 2 * diastolic[index]) / 3));

const millerVitals: PatientVitals = {
	series: [
		{
			parameter: "hr",
			source: "Monitor",
			limits: [50, 120],
			staleAfterMinutes: 10,
			chartedEveryMinutes: 60,
			readings: hourly([104, 105, 103, 106, 108, 107, 109, 110, 108, 111, 112, 113, 114, 116, 115, 117, 118, 120, 121, 122, 124, 125, 127, 128]),
		},
		{
			parameter: "bp",
			source: "Arterial line",
			limits: [90, 160],
			staleAfterMinutes: 10,
			chartedEveryMinutes: 60,
			readings: hourly(systolic, diastolic),
		},
		{
			parameter: "map",
			source: "Arterial line",
			limits: [65, 110],
			staleAfterMinutes: 10,
			chartedEveryMinutes: 60,
			readings: hourly(map),
		},
		{
			parameter: "spo2",
			source: "Monitor",
			limits: [90, 100],
			staleAfterMinutes: 10,
			chartedEveryMinutes: 60,
			readings: hourly([96, 96, 95, 96, 95, 95, 95, 94, 94, 94, 93, 93, 92, 92, 91, 91, 90, 90, 89, 90, 91, 94, 92, 89]),
		},
		{
			parameter: "rr",
			source: "Ventilator",
			limits: [8, 30],
			staleAfterMinutes: 10,
			chartedEveryMinutes: 60,
			readings: hourly([22, 22, 23, 22, 23, 24, 24, 24, 25, 25, 26, 26, 27, 27, 28, 28, 29, 29, 30, 30, 31, 31, 32, 32]),
		},
		{
			parameter: "temp",
			source: "Manual · Kelly Ortiz, RN",
			limits: [36, 38],
			staleAfterMinutes: 60,
			chartedEveryMinutes: 240,
			readings: [
				{ at: minutesAgo(1292), value: 37.6 },
				{ at: minutesAgo(1052), value: 37.9 },
				{ at: minutesAgo(812), value: 38.1 },
				{ at: minutesAgo(572), value: 38.4 },
				{ at: minutesAgo(332), value: 38.6 },
				{ at: minutesAgo(92), value: 38.9 },
			],
		},
		{
			parameter: "etco2",
			source: "Capnography",
			limits: [35, 45],
			staleAfterMinutes: 10,
			chartedEveryMinutes: 60,
			readings: hourly([38, 38, 39, 39, 39, 40, 40, 40, 41, 41, 41, 42, 42, 42, null, null, 44, 44, 44, 45, 45, 46, 46, 46]),
		},
	],
};

/* -------------------------------------------------------------------------- */
/* Builders for the other patients                                            */
/* -------------------------------------------------------------------------- */

const limits = {
	hr: [50, 120],
	bp: [90, 160],
	map: [65, 110],
	spo2: [90, 100],
	rr: [8, 30],
	temp: [36, 38],
	etco2: [35, 45],
	glucose: [70, 180],
} satisfies Record<VitalSeries["parameter"], [number, number]>;

/**
 * 24 hourly values from `start` to `end`, with a small deterministic wobble (none on the last, which matches the
 * monitor). Hours before ICU admission (`hours` back) are missing. More than two values are the hourly readings
 * themselves, oldest first, ending now.
 */
function trend(course: number[], wobble: number, seed: number, hours = 24): (number | null)[] {
	if (course.length > 2) return [...Array<null>(24 - course.length).fill(null), ...course];
	const [start, end] = course;
	const first = 24 - hours;
	return Array.from({ length: 24 }, (_, index) => {
		if (index < first) return null;
		const progress = first === 23 ? 1 : (index - first) / (23 - first);
		const noise = index === 23 ? 0 : Math.sin(index * 0.9 + seed) * wobble + Math.sin(index * 2.3 + seed * 3) * (wobble / 3);
		return Math.round(start + (end - start) * progress + noise);
	});
}

/** A series that stopped reporting `minutes` ago: its latest value moves to just before then, and nothing comes after. */
function stoppedFor(readings: VitalReading[], minutes: number) {
	const latest = readings.at(-1);
	const before = readings.filter((reading) => Date.parse(reading.at) <= Date.now() - minutes * 60_000);
	return latest ? [...before.slice(0, -1), { ...latest, at: minutesAgo(minutes + 1) }] : before;
}

type VitalsSpec = {
	seed: number;
	/** Hours since ICU admission, when under 24. */
	hours?: number;
	/** `[start, end]`, or every hourly reading (see `trend`). */
	hr: number[];
	systolic: number[];
	diastolic: number[];
	spo2: number[];
	rr: number[];
	/** Intubated: end-tidal CO₂ from capnography. */
	etco2?: [number, number];
	/** An arterial line, or a cuff. */
	arterialLine: boolean;
	/** On a ventilator or NIV, which reports RR. */
	ventilated: boolean;
	/** The bedside nurse who charts temperature, and the readings every 4 h, oldest first, the last `lastTemp` min ago. */
	nurse: string;
	temps: number[];
	lastTemp: number;
	/** Minutes since SpO₂ or RR stopped reporting. */
	spo2Stopped?: number;
	rrStopped?: number;
};

function buildVitals(spec: VitalsSpec): PatientVitals {
	const { seed, hours } = spec;
	const systolic = trend(spec.systolic, 2.5, seed, hours);
	const diastolic = trend(spec.diastolic, 1.5, seed + 1, hours);
	const map = systolic.map((value, index) =>
		value === null || diastolic[index] === null ? null : Math.round((value + 2 * (diastolic[index] ?? 0)) / 3),
	);
	const bpSource = spec.arterialLine ? "Arterial line" : "Cuff";
	const monitored = { staleAfterMinutes: 10, chartedEveryMinutes: 60 };
	const spo2 = hourly(trend(spec.spo2, 0.7, seed + 2, hours).map((value) => (value === null ? null : Math.min(100, value))));
	const rr = hourly(trend(spec.rr, 0.8, seed + 3, hours));
	const temps = spec.temps.slice(-Math.ceil((hours ?? 24) / 4));

	const series: VitalSeries[] = [
		{ parameter: "hr", source: "Monitor", limits: limits.hr, ...monitored, readings: hourly(trend(spec.hr, 2, seed, hours)) },
		{
			parameter: "bp",
			source: bpSource,
			limits: limits.bp,
			...monitored,
			readings: hourly(
				systolic,
				diastolic.map((value) => value ?? 0),
			),
		},
		{ parameter: "map", source: bpSource, limits: limits.map, ...monitored, readings: hourly(map) },
		{
			parameter: "spo2",
			source: "Monitor",
			limits: limits.spo2,
			...monitored,
			readings: spec.spo2Stopped ? stoppedFor(spo2, spec.spo2Stopped) : spo2,
		},
		{
			parameter: "rr",
			source: spec.ventilated ? "Ventilator" : "Monitor",
			limits: limits.rr,
			...monitored,
			readings: spec.rrStopped ? stoppedFor(rr, spec.rrStopped) : rr,
		},
		{
			parameter: "temp",
			source: `Manual · ${spec.nurse}, RN`,
			limits: limits.temp,
			staleAfterMinutes: 60,
			chartedEveryMinutes: 240,
			readings: temps.map((value, index) => ({ at: minutesAgo(spec.lastTemp + (temps.length - 1 - index) * 240), value })),
		},
	];
	if (spec.etco2) {
		series.push({
			parameter: "etco2",
			source: "Capnography",
			limits: limits.etco2,
			...monitored,
			readings: hourly(trend(spec.etco2, 0.8, seed + 4, hours)),
		});
	}
	return { series };
}

/* -------------------------------------------------------------------------- */
/* Patients                                                                   */
/* -------------------------------------------------------------------------- */

// Hayes's hourly readings at 01:40 (Scenario 1, Demo Use Cases): in the last hour RR 20 → 26, SpO₂ 89% and HR 112, so
// her NEWS2 crosses 7 (5 → 10). BP stays up, so a nitrate is an option.
const hayesAt0140: VitalsSpec = {
	seed: 15,
	hours: 20,
	hr: [92, 93, 92, 94, 93, 95, 96, 95, 97, 98, 99, 100, 101, 102, 103, 104, 104, 105, 106, 112],
	systolic: [138, 137, 139, 138, 140, 139, 141, 140, 142, 141, 143, 142, 144, 143, 145, 144, 146, 145, 147, 148],
	diastolic: [80, 80, 81, 80, 81, 81, 82, 81, 82, 82, 83, 82, 83, 83, 84, 84, 85, 84, 85, 86],
	spo2: [94, 94, 95, 94, 94, 94, 93, 93, 93, 93, 93, 93, 93, 92, 92, 93, 92, 92, 92, 89],
	rr: [18, 18, 17, 18, 18, 18, 18, 19, 18, 19, 19, 19, 19, 19, 20, 20, 19, 20, 20, 26],
	arterialLine: false,
	ventilated: false,
	nurse: "Kayla Brandt",
	temps: [36.7, 36.8, 36.6, 36.7, 36.8],
	lastTemp: 40,
};

// The same, an hour earlier: the last reading holds at the one before it (HR 106, BP 147/85, SpO₂ 92%, RR 20; NEWS2 5).
const holdLast = (values: number[]) => [...values.slice(0, -1), values[values.length - 2]];
const hayesBefore: VitalsSpec = {
	...hayesAt0140,
	hr: holdLast(hayesAt0140.hr),
	systolic: holdLast(hayesAt0140.systolic),
	diastolic: holdLast(hayesAt0140.diastolic),
	spo2: holdLast(hayesAt0140.spo2),
	rr: holdLast(hayesAt0140.rr),
};

// Walter Pierce (Regional West, Scenario 5): ventilated 2 days for a COPD exacerbation, arterial line, steady overnight
// at SpO₂ 92% inside his 88–92% target; EtCO₂ high, as his PaCO₂ is. Every hourly reading written out, so Scenario 5's
// stages can change the newest ones.
const pierceBase: VitalsSpec = {
	seed: 30,
	hr: [100, 99, 99, 98, 98, 97, 97, 96, 96, 95, 95, 95, 94, 94, 94, 93, 93, 93, 93, 92, 92, 92, 92, 92],
	systolic: [146, 145, 144, 144, 143, 142, 142, 141, 141, 140, 140, 140, 139, 139, 139, 139, 138, 138, 138, 138, 138, 138, 138, 138],
	diastolic: [82, 82, 81, 81, 81, 80, 80, 80, 80, 79, 79, 79, 79, 79, 78, 78, 78, 78, 78, 78, 78, 78, 78, 78],
	spo2: [91, 91, 92, 92, 91, 92, 92, 92, 93, 92, 92, 92, 93, 92, 92, 92, 92, 93, 92, 92, 92, 92, 92, 92],
	rr: [20, 20, 19, 19, 19, 19, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18, 18],
	etco2: [56, 52],
	arterialLine: true,
	ventilated: true,
	nurse: "Lauren Fisher",
	temps: [37.9, 37.7, 37.6, 37.4, 37.5, 37.4],
	lastTemp: 60,
};

const sampleVitalsByPatient: Record<string, PatientVitals> = {
	p1: millerVitals,
	p30: buildVitals(pierceBase),
	// Johnson: severe ARDS from influenza, desaturating on FiO₂ 80% with permissive hypercapnia.
	p2: buildVitals({
		seed: 2,
		hr: [104, 118],
		systolic: [112, 104],
		diastolic: [60, 56],
		spo2: [92, 84],
		rr: [24, 28],
		etco2: [44, 52],
		arterialLine: true,
		ventilated: true,
		nurse: "Brooke Sullivan",
		temps: [38.6, 38.9, 38.4, 38.7, 38.5, 38.8],
		lastTemp: 50,
	}),
	// Davis: septic shock improving on day 3 of ceftriaxone; norepinephrine coming down.
	p3: buildVitals({
		seed: 3,
		hr: [108, 94],
		systolic: [88, 98],
		diastolic: [48, 53],
		spo2: [92, 93],
		rr: [20, 18],
		etco2: [40, 38],
		arterialLine: true,
		ventilated: true,
		nurse: "Tara Becker",
		temps: [38.3, 38.1, 37.9, 37.7, 37.5, 37.4],
		lastTemp: 70,
	}),
	// Thompson: cardiogenic shock, pressure sagging over the last hours as norepinephrine goes up.
	p4: buildVitals({
		seed: 4,
		hr: [84, 88],
		systolic: [104, 96],
		diastolic: [56, 51],
		spo2: [95, 95],
		rr: [18, 18],
		arterialLine: true,
		ventilated: false,
		nurse: "Grace Holloway",
		temps: [36.8, 36.7, 36.9, 36.8, 36.6, 36.8],
		lastTemp: 40,
	}),
	// Carter: status asthmaticus easing on BiPAP; SpO₂ stopped reporting 14 min ago.
	p5: buildVitals({
		seed: 5,
		hours: 19,
		hr: [124, 102],
		systolic: [128, 112],
		diastolic: [72, 64],
		spo2: [90, 94],
		rr: [30, 24],
		arterialLine: false,
		ventilated: true,
		nurse: "Kelly Ortiz",
		temps: [37.2, 37.1, 37.3, 37.0, 37.1, 37.0],
		lastTemp: 120,
		spo2Stopped: 14,
	}),
	// Anderson: post-op day 2, hemodynamically steady.
	p6: buildVitals({
		seed: 6,
		hr: [78, 72],
		systolic: [134, 128],
		diastolic: [68, 64],
		spo2: [96, 97],
		rr: [16, 14],
		arterialLine: false,
		ventilated: false,
		nurse: "Lucy Hart",
		temps: [37.4, 37.6, 37.3, 37.5, 37.2, 37.3],
		lastTemp: 30,
	}),
	// Taylor: improving after Hartmann's; fever settling, off oxygen.
	p7: buildVitals({
		seed: 7,
		hr: [98, 84],
		systolic: [112, 120],
		diastolic: [60, 63],
		spo2: [94, 96],
		rr: [20, 16],
		arterialLine: false,
		ventilated: false,
		nurse: "Hannah Cole",
		temps: [38.1, 37.9, 37.7, 37.5, 37.3, 37.2],
		lastTemp: 55,
	}),
	// Wilson: stable after the ulcer was clipped and one unit went in.
	p8: buildVitals({
		seed: 8,
		hr: [92, 76],
		systolic: [112, 128],
		diastolic: [64, 71],
		spo2: [98, 98],
		rr: [16, 15],
		arterialLine: false,
		ventilated: false,
		nurse: "Rachel Dixon",
		temps: [36.9, 37.0, 36.8, 36.9, 37.0, 36.9],
		lastTemp: 100,
	}),
	// Harris: aspiration pneumonia getting worse; febrile, pressure drifting down, PEEP below its order.
	p9: buildVitals({
		seed: 9,
		hr: [98, 112],
		systolic: [104, 92],
		diastolic: [56, 50],
		spo2: [94, 91],
		rr: [22, 26],
		etco2: [42, 47],
		arterialLine: true,
		ventilated: true,
		nurse: "Kelly Ortiz",
		temps: [38.0, 38.1, 38.3, 38.2, 38.5, 38.6],
		lastTemp: 45,
	}),
	// Moore: after debridement, MAP 61 as norepinephrine doubled; febrile.
	p10: buildVitals({
		seed: 10,
		hr: [102, 98],
		systolic: [100, 88],
		diastolic: [54, 48],
		spo2: [96, 96],
		rr: [20, 19],
		arterialLine: true,
		ventilated: false,
		nurse: "Rachel Dixon",
		temps: [38.8, 38.6, 38.9, 38.5, 38.7, 38.4],
		lastTemp: 65,
	}),
	// Clark: hypertensive emergency with PRES, pressure climbing on nicardipine.
	p11: buildVitals({
		seed: 11,
		hr: [88, 92],
		systolic: [146, 162],
		diastolic: [86, 96],
		spo2: [98, 98],
		rr: [18, 20],
		arterialLine: true,
		ventilated: false,
		nurse: "Amy Dalton",
		temps: [37.9, 37.6, 37.8, 37.5, 37.7, 37.6],
		lastTemp: 35,
	}),
	// Whitfield: after thrombectomy, pressure kept down; RR stopped reporting 27 min ago.
	p12: buildVitals({
		seed: 12,
		hr: [82, 80],
		systolic: [118, 104],
		diastolic: [66, 59],
		spo2: [95, 94],
		rr: [16, 16],
		arterialLine: false,
		ventilated: false,
		nurse: "Amy Dalton",
		temps: [37.1, 37.0, 37.2, 37.1, 37.0, 37.1],
		lastTemp: 85,
		rrStopped: 27,
	}),
	// Walker: on VA-ECMO, MAP 55 and HR 134 after the flow cut; low EtCO₂ is expected on ECMO.
	p13: buildVitals({
		seed: 13,
		hr: [118, 134],
		systolic: [92, 84],
		diastolic: [48, 41],
		spo2: [97, 94],
		rr: [14, 22],
		etco2: [28, 30],
		arterialLine: true,
		ventilated: true,
		nurse: "Grace Holloway",
		temps: [36.6, 36.5, 36.7, 36.6, 36.5, 36.6],
		lastTemp: 25,
	}),
	// Bennett: admitted 5 h ago in rapid AF, rate controlled on diltiazem.
	p14: buildVitals({
		seed: 14,
		hours: 5,
		hr: [148, 88],
		systolic: [98, 110],
		diastolic: [58, 61],
		spo2: [96, 97],
		rr: [22, 17],
		arterialLine: false,
		ventilated: false,
		nurse: "Lucy Hart",
		temps: [36.9, 37.0],
		lastTemp: 60,
	}),
	// Hayes, just before Scenario 1: heart failure on the med-surg floor, admitted 20 h ago. NEWS2 4 on admission, 5
	// through the night as HR creeps up and SpO₂ holds at 92–93% while her oxygen goes 2 → 4 L. The last hour holds
	// (`hayesBefore`); Scenario 1 plays the next one (`sampleScenario1Vitals`).
	p15: buildVitals(hayesBefore),
	// Erickson: pneumonia, day 3. Yesterday's fever (38.2 °C) and HR in the 90s made NEWS2 5; now 2, the oxygen alone.
	p16: buildVitals({
		seed: 16,
		hr: [94, 84],
		systolic: [118, 126],
		diastolic: [68, 72],
		spo2: [95, 96],
		rr: [20, 18],
		arterialLine: false,
		ventilated: false,
		nurse: "Kayla Brandt",
		temps: [38.2, 38.0, 37.6, 37.4, 37.3, 37.2],
		lastTemp: 110,
	}),
	// Carlson: cellulitis, day 2. Yesterday's fever (38.3 °C) and HR 92 made NEWS2 3; now 1, SpO₂ 95% on room air.
	p19: buildVitals({
		seed: 19,
		hr: [92, 76],
		systolic: [128, 134],
		diastolic: [76, 78],
		spo2: [95, 95],
		rr: [18, 16],
		arterialLine: false,
		ventilated: false,
		nurse: "Kayla Brandt",
		temps: [38.3, 37.8, 37.3, 37.1, 37.0, 37.0],
		lastTemp: 130,
	}),
	// Hansen: dehydrated on arrival, HR 96 (NEWS2 1); now 0 on IV fluids.
	p20: buildVitals({
		seed: 20,
		hr: [96, 80],
		systolic: [112, 128],
		diastolic: [70, 76],
		spo2: [97, 97],
		rr: [17, 16],
		arterialLine: false,
		ventilated: false,
		nurse: "Kayla Brandt",
		temps: [37.1, 37.0, 36.9, 36.8, 36.8, 36.8],
		lastTemp: 150,
	}),
	// Ortega: post-op day 1, out of the OR 20 h ago. NEWS2 4 on arrival (SpO₂ 95%, oxygen, HR 96), 5 four hours ago as
	// RR reached 21, 6 now with SpO₂ back to 95%.
	p17: buildVitals({
		seed: 17,
		hours: 20,
		hr: [96, 104],
		systolic: [118, 112],
		diastolic: [66, 64],
		spo2: [95, 95],
		rr: [18, 21],
		arterialLine: false,
		ventilated: false,
		nurse: "Ashley Bell",
		temps: [37.2, 37.5, 37.7, 37.8, 37.9],
		lastTemp: 45,
	}),
	// Norman: DKA, admitted 21 h ago breathing deep and fast (RR 24) with HR 112 and SBP 104, NEWS2 5; now 1.
	p18: buildVitals({
		seed: 18,
		hours: 21,
		hr: [112, 92],
		systolic: [104, 128],
		diastolic: [60, 74],
		spo2: [98, 98],
		rr: [24, 16],
		arterialLine: false,
		ventilated: false,
		nurse: "Ashley Bell",
		temps: [36.4, 36.6, 36.8, 36.9, 36.9, 36.9],
		lastTemp: 70,
	}),
	// Jensen: back from the OR 24 h ago with HR 98 and SBP 108 on 2 L, NEWS2 5; now 3, the oxygen and SpO₂ 95%.
	p22: buildVitals({
		seed: 22,
		hr: [98, 86],
		systolic: [108, 126],
		diastolic: [62, 70],
		spo2: [94, 95],
		rr: [18, 16],
		arterialLine: false,
		ventilated: false,
		nurse: "Ashley Bell",
		temps: [37.4, 37.6, 37.5, 37.3, 37.2, 37.1],
		lastTemp: 50,
	}),
	// Peterson: diverticulitis, day 2. Yesterday's fever (38.4 °C) and HR 96 made NEWS2 2; now 0 on room air.
	p25: buildVitals({
		seed: 25,
		hr: [96, 84],
		systolic: [128, 134],
		diastolic: [74, 76],
		spo2: [96, 97],
		rr: [18, 16],
		arterialLine: false,
		ventilated: false,
		nurse: "Brittany Cole",
		temps: [38.4, 38.1, 37.6, 37.4, 37.2, 37.2],
		lastTemp: 120,
	}),
	// Lambert: influenza pneumonia, admitted 18 h ago on 2 L with RR 22, SpO₂ 94% and 38.4 °C, NEWS2 6; now 5, the
	// fever gone and RR 21.
	p26: buildVitals({
		seed: 26,
		hours: 18,
		hr: [90, 88],
		systolic: [114, 120],
		diastolic: [62, 66],
		spo2: [94, 94],
		rr: [22, 21],
		arterialLine: false,
		ventilated: false,
		nurse: "Brittany Cole",
		temps: [38.4, 38.2, 37.6, 37.3, 37.6],
		lastTemp: 60,
	}),
	// Jacobs: in a swing bed for rehab after a knee replacement, steady at NEWS2 0.
	p27: buildVitals({
		seed: 27,
		hr: [76, 72],
		systolic: [132, 136],
		diastolic: [74, 76],
		spo2: [96, 96],
		rr: [16, 16],
		arterialLine: false,
		ventilated: false,
		nurse: "Brittany Cole",
		temps: [36.8, 36.9, 36.7, 36.8, 36.8, 36.7],
		lastTemp: 180,
	}),
	// Hughes: GI bleed under observation, admitted 16 h ago with HR 104 and SBP 104, NEWS2 2; now 1 (HR 94).
	p28: buildVitals({
		seed: 28,
		hours: 16,
		hr: [104, 94],
		systolic: [104, 114],
		diastolic: [62, 66],
		spo2: [98, 98],
		rr: [16, 16],
		arterialLine: false,
		ventilated: false,
		nurse: "Brittany Cole",
		temps: [36.7, 36.6, 36.8, 36.7],
		lastTemp: 90,
	}),
	// Ramirez: in the ED 3 h with asthma. Triage RR 24, SpO₂ 93% and HR 108, NEWS2 5; after three nebulizers RR 20,
	// SpO₂ 96% on room air and HR 104 (albuterol), NEWS2 1.
	p29: buildVitals({
		seed: 29,
		hours: 3,
		hr: [108, 104],
		systolic: [128, 124],
		diastolic: [74, 70],
		spo2: [93, 96],
		rr: [24, 20],
		arterialLine: false,
		ventilated: false,
		nurse: "Kelsey Morgan",
		temps: [36.9],
		lastTemp: 30,
	}),
};

/** Hayes's vitals at Scenario 1's early warning, built when the beat plays so the last reading is "now". */
const sampleScenario1Vitals = () => buildVitals(hayesAt0140);

// Scenario 1's resolution (06:00): the alert's readings an hour back, and now RR 20, SpO₂ 95% on 2 L, HR 88, BP 128/74,
// as on her monitor (`sampleScenario1ResolvedMonitoring`). The prototype's night passes in seconds, so it's an hour here.
const hayesAt0600: VitalsSpec = {
	...hayesAt0140,
	hours: 21,
	hr: [...hayesAt0140.hr, 88],
	systolic: [...hayesAt0140.systolic, 128],
	diastolic: [...hayesAt0140.diastolic, 74],
	spo2: [...hayesAt0140.spo2, 95],
	rr: [...hayesAt0140.rr, 20],
};

const sampleScenario1ResolvedVitals = () => buildVitals(hayesAt0600);

// Dale Reynolds (Scenario 2): in the ED 40 min, on 2 L at first (SpO₂ 86%, RR 26), then BiPAP; at the consult RR 30,
// HR 112, BP 156/88, SpO₂ 88% (his target is 88–92%). Two hourly readings: the ED's first set and now.
const reynoldsAt2215: VitalsSpec = {
	seed: 21,
	hours: 2,
	hr: [104, 112],
	systolic: [150, 156],
	diastolic: [86, 88],
	spo2: [86, 88],
	rr: [26, 30],
	arterialLine: false,
	ventilated: true,
	nurse: "Megan Foster",
	temps: [37.4],
	lastTemp: 35,
};

/** Dale Reynolds's vitals at Scenario 2's first beat, built when it plays so the last reading is "now". */
const sampleScenario2Vitals = () => buildVitals(reynoldsAt2215);

// Scenario 2's resolution (2 h on NIV): RR 21, HR 96, BP 138/82, SpO₂ 91%, as on his monitor. The night passes in
// seconds, so it's an hour here.
const sampleScenario2ResolvedVitals = () =>
	buildVitals({
		...reynoldsAt2215,
		hours: 3,
		hr: [...reynoldsAt2215.hr, 96],
		systolic: [...reynoldsAt2215.systolic, 138],
		diastolic: [...reynoldsAt2215.diastolic, 82],
		spo2: [...reynoldsAt2215.spo2, 91],
		rr: [...reynoldsAt2215.rr, 21],
		temps: [37.4, 37.2],
	});

// Rosa Medina (Scenario 3): in Sidney's ED 50 min, on a cuff and room air. Two hourly readings at the screen: triage
// (BP 96/58, HR 112, RR 22, SpO₂ 96%) and now (BP 84/48, HR 124, RR 24, SpO₂ 95%). Triage's 39.0 °C is in the
// timeline; the chart keeps the last, 39.4 °C, 5 min ago.
const medinaAt1530: VitalsSpec = {
	seed: 23,
	hours: 2,
	hr: [112, 124],
	systolic: [96, 84],
	diastolic: [58, 48],
	spo2: [96, 95],
	rr: [22, 24],
	arterialLine: false,
	ventilated: false,
	nurse: "Ashley Brooks",
	temps: [39.4],
	lastTemp: 5,
};

/**
 * Rosa Medina's vitals at Scenario 3's first beat (`alert`), or at its resolution (`resolved`): then every point of the
 * scenario is an hourly reading (triage, the screen, after fluids, on norepinephrine, at 6 h, at 12 h), as the
 * prototype's 12 h pass in a few beats. The diastolics give the scenario's MAPs (`sample-monitoring.ts` says why: 88/49
 * and 104/49). Built when the beat plays so the last reading is "now".
 */
function sampleScenario3Vitals(stage: "alert" | "resolved") {
	if (stage === "alert") return buildVitals(medinaAt1530);
	return buildVitals({
		...medinaAt1530,
		hours: 6,
		hr: [112, 124, 112, 104, 96, 88],
		systolic: [96, 84, 88, 104, 112, 118],
		diastolic: [58, 48, 49, 49, 60, 66],
		spo2: [96, 95, 95, 96, 97, 97],
		rr: [22, 24, 22, 20, 18, 16],
		temps: [37.8, 37.4],
		lastTemp: 10,
	});
}

// Tyler Kessler (Scenario 4): in Bridgeport 40 min, on a cuff and room air. Two hourly readings at the alert: triage
// (BP 104/62, HR 116, RR 24, SpO₂ 99%) and now (BP 98/58, HR 122, RR 30, SpO₂ 99%). Triage's 37.0 °C is in the
// timeline; the chart keeps the last, 37.2 °C, 5 min ago. Triage's RR is 24 so it scores NEWS2 5 (`sample-monitoring.ts`).
const kesslerAt2300: VitalsSpec = {
	seed: 24,
	hours: 2,
	hr: [116, 122],
	systolic: [104, 98],
	diastolic: [62, 58],
	spo2: [99, 99],
	rr: [24, 30],
	arterialLine: false,
	ventilated: false,
	nurse: "Brittany Cole",
	temps: [37.2],
	lastTemp: 5,
};

/**
 * Tyler Kessler's vitals at Scenario 4's first beat (`alert`), or once the gap has closed (`closed`): then every point
 * of the scenario is an hourly reading (triage, the alert, 01:00, 05:00, 12:00), as the prototype's 14 h pass in a few
 * beats. The day nurse charts the last temperature. Built when the beat plays so the last reading is "now".
 */
function sampleScenario4Vitals(stage: "alert" | "closed") {
	if (stage === "alert") return buildVitals(kesslerAt2300);
	return buildVitals({
		...kesslerAt2300,
		hours: 5,
		hr: [116, 122, 108, 96, 82],
		systolic: [104, 98, 108, 116, 122],
		diastolic: [62, 58, 64, 70, 76],
		spo2: [99, 99, 99, 99, 99],
		rr: [24, 30, 24, 20, 16],
		nurse: "Hannah Price",
		temps: [37.2, 36.8],
		lastTemp: 10,
	});
}

/**
 * Walter Pierce's vitals at a stage of Scenario 5, over his 24 hourly readings: at `desat` the newest is the
 * desaturation (SpO₂ 86%, RR 30, HR 118, BP 158/90); at `stabilized` the desaturation moves an hour back and the
 * newest is the recovery (SpO₂ 92%, RR 20, HR 96, BP 134/76), as the prototype's night passes in a few beats. The
 * values follow `sample-monitoring.ts`. Built when the beat plays so the last reading is "now".
 */
function sampleScenario5WalterVitals(stage: "base" | "desat" | "stabilized") {
	if (stage === "base") return buildVitals(pierceBase);
	const next = (values: number[], ...latest: number[]) => [...values.slice(latest.length - 1, -1), ...latest];
	const points = {
		desat: { hr: [118], systolic: [158], diastolic: [90], spo2: [86], rr: [30] },
		stabilized: { hr: [118, 96], systolic: [158, 134], diastolic: [90, 76], spo2: [86, 92], rr: [30, 20] },
	}[stage];
	return buildVitals({
		...pierceBase,
		hr: next(pierceBase.hr, ...points.hr),
		systolic: next(pierceBase.systolic, ...points.systolic),
		diastolic: next(pierceBase.diastolic, ...points.diastolic),
		spo2: next(pierceBase.spo2, ...points.spo2),
		rr: next(pierceBase.rr, ...points.rr),
		etco2: stage === "desat" ? [56, 58] : [56, 54],
	});
}

// Linda Shaw (Scenario 5): in Sidney's ED since 02:52, on a cuff and room air. Two hourly readings at the alert: triage
// (BP 198/108, HR 116, SpO₂ 95%) and now (BP 192/104, HR 112). Afebrile.
const shawAt0311: VitalsSpec = {
	seed: 31,
	hours: 2,
	hr: [116, 112],
	systolic: [198, 192],
	diastolic: [108, 104],
	spo2: [95, 95],
	rr: [18, 18],
	arterialLine: false,
	ventilated: false,
	nurse: "Ashley Brooks",
	temps: [36.9],
	lastTemp: 15,
};

/**
 * Linda Shaw's vitals at a stage of Scenario 5: at her alert, after thrombolysis (`lysed`: BP 172/94, HR 104) and at
 * door-out (`transferred`: 168/92, HR 98), each an hourly reading as the night passes in a few beats.
 */
function sampleScenario5LindaVitals(stage: "alert" | "lysed" | "transferred") {
	if (stage === "alert") return buildVitals(shawAt0311);
	const lysed = stage === "lysed";
	return buildVitals({
		...shawAt0311,
		hours: lysed ? 3 : 4,
		hr: lysed ? [116, 112, 104] : [116, 112, 104, 98],
		systolic: lysed ? [198, 192, 172] : [198, 192, 172, 168],
		diastolic: lysed ? [108, 104, 94] : [108, 104, 94, 92],
		spo2: lysed ? [95, 95, 96] : [95, 95, 96, 97],
		rr: lysed ? [18, 18, 16] : [18, 18, 16, 16],
		temps: [36.9, 36.8],
		lastTemp: 10,
	});
}

export {
	sampleScenario1ResolvedVitals,
	sampleScenario1Vitals,
	sampleScenario2ResolvedVitals,
	sampleScenario2Vitals,
	sampleScenario3Vitals,
	sampleScenario4Vitals,
	sampleScenario5LindaVitals,
	sampleScenario5WalterVitals,
	sampleVitalsByPatient,
};
