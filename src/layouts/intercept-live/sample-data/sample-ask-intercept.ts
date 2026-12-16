import { labResultChange, parseLabRange } from "@/components/data-display/lab-results-table";
import { defaultMonitorLimits, type MonitorVitals } from "@/components/data-display/patient-monitor";

import * as React from "react";

import type {
	AskInterceptAction,
	AskInterceptAnswer,
	AskInterceptContext,
	AskInterceptNotice,
	AskInterceptResponder,
} from "../ask-intercept-panel";
import { isActiveProblem, type ChartResult } from "../patient-details/sections/chart-section";
import type { CensusPatient } from "../patients/patients-panel";
import { samplePatients } from "./sample-census";
import { sampleMonitoringAlerts, sampleMonitoringPatients } from "../monitoring/sample-data/sample-monitoring";
import { compareTriageAlerts, isOpenAlert, type TriageAlert, type TriageAlertAction } from "../monitoring/triage-queue";
import type { PatientRecord } from "../patient-details";
import { samplePatientRecords } from "../patient-details/sample-data/sample-patient-details";
import { alertChanges } from "../shared/alert-changes";
import { useAddressedAlerts } from "../shared/live-feed";
import { bedsideChanges, flagSummary } from "../shared/flag-details";
import { isPressorFlag, pressorPattern } from "../shared/pressors";
import { avatarTones, patientInitials } from "../shared/patient-avatar";
import { sampleHospitals, sampleTeam, sampleUser } from "./sample-workspace";

// Synthetic Ask Intercept Live (PRD Patient details PDP-100): a stand-in for the Conversational Clinical Data Agent that
// answers from every sample file: the census, the monitoring panel's live values and alerts, each patient's record and
// sections (vitals, chart, timeline, medications, orders, EMR, notes, sepsis, camera), the hospitals, the user and the
// team. It works out who a question is about (a patient it names, else the patient on screen, else the census, narrowed
// by hospital, unit or "my patients") and what it's about, then builds the answer from the data, naming its sources.
// Within the agent's limits (Spec §8.7): it retrieves and summarizes, never diagnoses or recommends therapy, and says when
// the data can't answer. The real agent replaces all of this.

/* -------------------------------------------------------------------------- */
/* The data, joined per patient                                               */
/* -------------------------------------------------------------------------- */

/** The Census cards and patient records the page shows now, when they differ from the sample. */
type LiveData = { censusPatients?: CensusPatient[]; patientRecords?: PatientRecord[] };

type Patient = {
	census: CensusPatient;
	vitals?: MonitorVitals;
	record?: PatientRecord;
	alerts: TriageAlert[];
};

/**
 * Every patient with their monitor values, record and open alerts (worst first, then oldest). `alerts`, `vitals` and
 * `data` are what the page shows now (the live feed, the queue's actions, the monitors' live values, Scenario 1's
 * changes to the cards and records); without them, the sample as it starts.
 */
const joinPatients = (
	alerts: TriageAlert[],
	vitals: Partial<Record<string, MonitorVitals>> = {},
	{ censusPatients = samplePatients, patientRecords = samplePatientRecords }: LiveData = {},
): Patient[] =>
	censusPatients.map((census) => ({
		census,
		vitals: vitals[census.id] ?? sampleMonitoringPatients.find((item) => item.id === census.id)?.vitals,
		record: patientRecords.find((item) => item.id === census.id),
		alerts: alerts.filter((alert) => alert.patientId === census.id && isOpenAlert(alert)).sort(compareTriageAlerts),
	}));

const startingPatients = joinPatients(sampleMonitoringAlerts);

// The data the answer being built reads; `answerWith` sets it for one answer, so every helper below sees the same.
let patients: Patient[] = startingPatients;

/* -------------------------------------------------------------------------- */
/* Words                                                                      */
/* -------------------------------------------------------------------------- */

const MINUTE = 60_000;

/** "just now", "12 min ago", "2 h 5 min ago", "yesterday", "3 days ago". */
function ago(iso: string) {
	const minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / MINUTE));
	if (minutes < 1) return "just now";
	if (minutes < 60) return `${minutes} min ago`;
	if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""} ago`;
	const days = Math.floor(minutes / (24 * 60));
	return days === 1 ? "yesterday" : `${days} days ago`;
}

/** "in 40 min" or "15 min overdue". */
function due(iso: string) {
	const minutes = Math.round((Date.parse(iso) - Date.now()) / MINUTE);
	if (minutes < 0) return `${-minutes < 60 ? `${-minutes} min` : `${Math.floor(-minutes / 60)} h ${-minutes % 60} min`} overdue`;
	return `in ${minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`}`;
}

const clock = (iso: string) => new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(iso));

// A patient's name is always bold in an answer, full ("**Miller, Sarah**") or first ("**Sarah**"), so it's found at a
// glance; `fullName` is the plain form, for matching.
const fullName = ({ census }: Patient) => `${census.lastName}, ${census.firstName}`;
const patientName = (patient: Patient) => `**${fullName(patient)}**`;
const firstName = ({ census }: Patient) => `**${census.firstName ?? census.lastName}**`;
const where = ({ census }: Patient) => [census.unit, census.bed].filter(Boolean).join(" ");
/** "**Miller, Sarah** (MICU Bed 11)". */
const who = (patient: Patient) => `${patientName(patient)} (${where(patient)})`;
// The record system a patient's chart comes from, for an answer's Sources (Meditech, Cerner or TruBridge).
const ehrOf = (record: PatientRecord | undefined) => record?.emr?.name ?? record?.chart?.source ?? "Hospital record";

const severityWords = { critical: "Critical", high: "High", medium: "Medium", low: "Low" } as const;
// The score's band words, as on the card. An answer always names the score with them ("NEWS2 10, High"), so a band is
// never taken for an alert's severity.
const levelWords = { low: "Low", moderate: "Moderate", medium: "Medium", high: "High", critical: "Critical", unknown: "Unknown" };
/** "NEWS2 10, High", or "NEWS2 unknown" without a score. */
const scoreWords = (acuity: CensusPatient["acuity"]) =>
	!acuity
		? "Score unknown"
		: acuity.score !== undefined && acuity.level
			? `${acuity.label} ${acuity.score}, ${levelWords[acuity.level]}`
			: `${acuity.label} unknown`;
const flagWords = { high: "high", low: "low", critical: "critical" } as const;

const list = (items: string[]) => items.map((item) => `- ${item}`).join("\n");

/** "Sidney Regional · MICU Bed 11": the hospital, then the unit and bed. */
const placeOf = (patient: Patient) =>
	[sampleHospitals.find((hospital) => hospital.id === patient.census.hospitalId)?.name, where(patient)]
		.filter(Boolean)
		.join(" · ");

/**
 * A count linked to its patients (Nov 10, 2026, user's call): "[5 on pressors](list:pressors)" in the text, and the
 * patients under `lists.pressors`, by name with their hospital and bed. A count of none stays plain text.
 */
function linkedCount(
	lists: NonNullable<AskInterceptAnswer["lists"]>,
	id: string,
	rows: Patient[],
	words: string,
	title: string,
) {
	if (!rows.length) return `0 ${words}`;
	// Their avatars as on their cards: the colors come from the whole roster, as the pages give them.
	const tones = avatarTones(patients.map((patient) => patient.census));
	lists[id] = {
		title,
		patients: rows.map((patient) => ({
			id: patient.census.id,
			name: fullName(patient),
			photo: patient.census.photo,
			initials: patientInitials(patient.census),
			tone: tones.get(patient.census.id),
			detail: placeOf(patient),
		})),
	};
	return `[${rows.length} ${words}](list:${id})`;
}
const unique = (items: (string | undefined)[]) => [...new Set(items.filter((item): item is string => Boolean(item)))];
const sentence = (text: string) => text.split(/(?<=\.)\s/)[0];

/**
 * What the bedside team changed in the last 12 hours, the drips' titrations and the ventilator's settings, in the flag
 * popovers' words (client feedback, Nov 4, 2026; PRD Patient card PC-064): nurses and respiratory therapists change them
 * on their own and the intensivist has to seek them out, so a patient's summary says them. None without drips or
 * settings.
 */
function bedsideChangesLine(record: PatientRecord | undefined) {
	const changes = bedsideChanges(record);
	if (!changes) return undefined;
	return `**Changed at the bedside:** ${changes.length ? changes.join("; ") : "nothing in the last 12 hours"}`;
}
/** Lowercases a label's first letter to run on in a sentence, unless it starts an abbreviation ("ABG", "SpO₂"). */
const runOn = (label: string) => (/^[A-Z][a-z]/.test(label) && !/^[A-Z][a-z]?[A-Z₀-₉]/.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label);

/**
 * A list of at most `max` items, then "…and 6 more." with the rest as `more`. An answer that shows a cut list passes
 * its `more` on (`AskInterceptAnswer.more`), so the chat puts Show all on that line, always (Nov 13, 2026, user's call:
 * every cut list in an answer opens in place). One cut list per answer: Show all opens the first.
 */
function capped(items: string[], max = 8): { text: string; more?: string } {
	return items.length > max
		? { text: `${list(items.slice(0, max))}\n…and ${items.length - max} more.`, more: list(items.slice(max)) }
		: { text: list(items) };
}

/** "A, B and C". */
function joinWords(items: string[]) {
	return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? "");
}

/* -------------------------------------------------------------------------- */
/* Who the question is about                                                  */
/* -------------------------------------------------------------------------- */

/** Patients the question names: by last name, by first name, or by "bed 11". */
function namedPatients(question: string) {
	const lower = question.toLowerCase();
	return patients.filter(({ census }) => {
		const names = [census.lastName, census.firstName].filter(Boolean).map((name) => name!.toLowerCase());
		return (
			names.some((name) => new RegExp(`\\b${name}\\b`).test(lower)) ||
			(census.bed !== undefined && census.unit !== undefined && lower.includes(`${census.unit.toLowerCase()} ${census.bed.toLowerCase()}`))
		);
	});
}

/** The census, narrowed by a hospital, a unit or "my patients" the question mentions. */
function censusScope(question: string) {
	const lower = question.toLowerCase();
	let scope = patients;
	const labels: string[] = [];
	const hospital = sampleHospitals.find(
		(item) => lower.includes(item.name.toLowerCase()) || lower.includes(item.name.split(" ")[0].toLowerCase()) || lower.includes(item.id),
	);
	if (hospital) {
		scope = scope.filter(({ census }) => census.hospitalId === hospital.id);
		labels.push(`at ${hospital.name}`);
	}
	const unit = unique(patients.map(({ census }) => census.unit)).find((name) => new RegExp(`\\b${name.toLowerCase()}\\b`).test(lower));
	if (unit) {
		scope = scope.filter(({ census }) => census.unit === unit);
		labels.push(`in the ${unit}`);
	}
	// "my patients", not "my shift".
	if (/\b(my patients|mine|assigned to me|my census)\b/.test(lower)) {
		scope = scope.filter(({ census }) => census.mine);
		labels.push("assigned to you");
	}
	return { scope, label: labels.join(" ") };
}

/* -------------------------------------------------------------------------- */
/* What it's about                                                            */
/* -------------------------------------------------------------------------- */

// Short names and words clinicians use for the results in the charts.
const labAliases: Record<string, RegExp> = {
	Potassium: /\b(k|potassium)\b/,
	Hemoglobin: /\b(hgb|hb|hemoglobin|haemoglobin)\b/,
	Creatinine: /\b(cr|creat|creatinine|kidney function)\b/,
	Platelets: /\b(plt|platelets?)\b/,
	WBC: /\b(wbc|white (blood )?count|white cells?)\b/,
	Procalcitonin: /\b(pct|procalcitonin)\b/,
	Sodium: /\b(na|sodium)\b/,
	Magnesium: /\b(mg|magnesium|mag)\b/,
	Lactate: /\b(lactate|lactic)\b/,
	Glucose: /\b(glucose|sugar|bg)\b/,
};

/** The chart results the question names, from every patient's chart. */
function namedLabs(question: string) {
	const lower = question.toLowerCase();
	const names = unique(
		patients.flatMap(({ record }) => [
			...(record?.chart?.panels.flatMap((panel) => panel.results.map((result) => result.name)) ?? []),
			...(record?.labs?.map((lab) => lab.name) ?? []),
		]),
	);
	return names.filter((name) => (labAliases[name] ?? new RegExp(`\\b${name.toLowerCase().replace(/[^a-z0-9 ]/g, ".")}\\b`)).test(lower));
}

// Drug groups clinicians ask about.
const drugGroups: Record<string, RegExp> = {
	pressors: pressorPattern,
	sedation: /propofol|midazolam|dexmedetomidine|fentanyl|ketamine|lorazepam|hydromorphone/i,
	antibiotics: /vancomycin|aztreonam|cefepime|ceftriaxone|meropenem|piperacillin|azithromycin|ampicillin|clindamycin|cefazolin|metronidazole|oseltamivir/i,
};
const drugAliases: Record<string, RegExp> = { Norepinephrine: /\b(norepi|levo|levophed)\b/i, Vasopressin: /\bvaso\b/i };

/** The drugs the question names, from every patient's medications. */
function namedDrugs(question: string) {
	const lower = question.toLowerCase();
	const drugs = unique(
		patients.flatMap(({ record }) => [
			...(record?.medications?.continuous.map((item) => item.drug) ?? []),
			...(record?.medications?.scheduled.map((item) => item.drug) ?? []),
			...(record?.medications?.prn.map((item) => item.drug) ?? []),
		]),
	);
	return drugs.filter((drug) => lower.includes(drug.split(/[ ,(]/)[0].toLowerCase()) || drugAliases[drug]?.test(lower));
}

type Topic =
	| "shift"
	| "help"
	| "overview"
	| "summary"
	| "changes"
	| "attention"
	| "alerts"
	| "vitals"
	| "outside-limits"
	| "labs"
	| "pending"
	| "cultures"
	| "imaging"
	| "meds"
	| "due"
	| "ventilator"
	| "orders"
	| "notes"
	| "sepsis"
	| "team"
	| "safety"
	| "diagnosis"
	| "history"
	| "camera"
	| "emr"
	| "events"
	| "gaps"
	| "count";

// In order: the first that matches wins, so specific topics come before general ones.
const topics: [Topic, RegExp][] = [
	["shift", /shift|brief me|catch me up|up to speed|start of (my|the) day|morning report|sign.?out/i],
	["help", /^(hi|hello|hey|help|what can you|how do (i|you)|who are you)/i],
	// The short card-like answer, asked by Ask in an alert toast; "overview" alone is still the summary.
	["overview", /quick overview|at a glance/i],
	["attention", /attention|first|priorit|sickest|worst|most urgent|who should i|triage|deteriorat|unstable/i],
	["gaps", /gap|not reporting|missing|stale|no data|offline|disconnect/i],
	["outside-limits", /outside( the)? limits|out of range|abnormal vitals|hypotens|tachy|brady|desat|low map|map (under|below)|hypox/i],
	["sepsis", /sepsis|sirs|sep-1|bundle|septic/i],
	["pending", /pending|waiting (on|for)|not (back|resulted)/i],
	["cultures", /culture|micro|organism|gram|grew|growth|susceptib|sensitiv/i],
	["imaging", /imaging|x-?ray|\bcxr\b|\bct\b|scan|echo|ultrasound|radiolog/i],
	["due", /due|overdue|next dose|missed/i],
	["ventilator", /vent|fio2|fio₂|peep|abg|blood gas|intubat|airway|bipap|niv|oxygen|cannula|breathing support/i],
	["orders", /order|recommendation|suggest/i],
	["notes", /note|documentation|h&p|progress|wrote|charted|scribe/i],
	["camera", /camera|look in|huddle|session|\broom\b|at the bedside|bedside now|video/i],
	["emr", /epic|emr|ehr|write.?back|feed|sync|connection|interface/i],
	["team", /team|nurse|attending|doctor|physician|who('s| is) (on|caring|looking)|contact|covering|staff/i],
	["safety", /allerg|code status|\bdnr\b|\bdni\b|full code|isolation|precaution/i],
	["history", /history|home med|social|smok|alcohol|surgical|past medical|\bpmh\b/i],
	["diagnosis", /diagnos|problem|why (is|was) .* (here|admitted)|admitted for|reason for/i],
	["meds", /med|drug|infusion|drip|pressor|sedat|antibiotic|pump|dose|insulin|heparin/i],
	["labs", /lab|result|level|value|trend/i],
	["vitals", /vital|heart rate|\bhr\b|blood pressure|\bbp\b|\bmap\b|spo2|spo₂|sat|resp|\brr\b|temp|fever|etco2/i],
	["alerts", /alert|alarm|concern|flag/i],
	["events", /event|timeline|what happened|overnight|today/i],
	["changes", /chang|since|new|latest|recent|last (hour|look)|update|anything/i],
	["count", /how many|count|number of|census|list (all|the|my)|who('s| is) on/i],
	["summary", /summar|overview|status|how is|how's|tell me about|doing|condition|24|story/i],
];

function topicOf(question: string, hasPatient: boolean): Topic | undefined {
	if (namedLabs(question).length && !/culture/i.test(question)) return "labs";
	if (namedDrugs(question).length || /pressor|sedat|antibiotic/i.test(question)) {
		const matched = topics.find(([, pattern]) => pattern.test(question))?.[0];
		return matched === "due" ? "due" : "meds";
	}
	const matched = topics.find(([, pattern]) => pattern.test(question))?.[0];
	return matched ?? (hasPatient ? "summary" : undefined);
}

/* -------------------------------------------------------------------------- */
/* Answers about one patient                                                  */
/* -------------------------------------------------------------------------- */

function vitalLines(patient: Patient) {
	const live = patient.vitals;
	const series = patient.record?.vitals?.series ?? [];
	const latest = (parameter: string) => series.find((item) => item.parameter === parameter)?.readings.at(-1);
	const lines: string[] = [];
	if (live?.hr !== undefined) lines.push(`Heart rate ${live.hr}${live.hr > defaultMonitorLimits.hr[1] ? " (above 120)" : live.hr < defaultMonitorLimits.hr[0] ? " (below 50)" : ""}`);
	if (live?.systolic !== undefined) lines.push(`Blood pressure ${live.systolic}/${live.diastolic}, MAP ${live.map}${(live.map ?? 99) < 65 ? " (under 65)" : ""}`);
	if (live?.spo2 !== undefined) lines.push(`SpO₂ ${live.spo2}%${live.spo2 < defaultMonitorLimits.spo2[0] ? " (below 90)" : ""}`);
	else lines.push("SpO₂ isn't reporting");
	if (live?.rr !== undefined) lines.push(`Respiratory rate ${live.rr}${live.rr > defaultMonitorLimits.rr[1] ? " (above 30)" : ""}`);
	else lines.push("Respiratory rate isn't reporting");
	const temp = latest("temp");
	if (temp) lines.push(`Temperature ${temp.value} °C, ${ago(temp.at)}${Date.now() - Date.parse(temp.at) > 60 * MINUTE ? " (stale)" : ""}`);
	const etco2 = latest("etco2");
	if (etco2) lines.push(`EtCO₂ ${etco2.value}`);
	return lines;
}

/** The trend of one vital over the last 12 hours, from the charted series. */
function vitalTrend(patient: Patient, parameter: "hr" | "map" | "spo2" | "rr" | "temp") {
	const readings = patient.record?.vitals?.series.find((item) => item.parameter === parameter)?.readings ?? [];
	const recent = readings.filter((reading) => Date.now() - Date.parse(reading.at) <= 12 * 60 * MINUTE);
	if (recent.length < 2) return undefined;
	const first = recent[0].value;
	const last = recent.at(-1)!.value;
	const values = recent.map((reading) => reading.value);
	return `${first} → ${last} over 12 h (range ${Math.min(...values)}–${Math.max(...values)})`;
}

function labLines(patient: Patient, names?: string[]) {
	const chart = patient.record?.chart;
	const results = chart?.panels.flatMap((panel) => panel.results) ?? [];
	const keyLabs = patient.record?.labs ?? [];
	const wanted = names?.length ? names : keyLabs.map((lab) => lab.name);
	return wanted.flatMap((name) => {
		const result = results.find((item) => item.name === name);
		const lab = keyLabs.find((item) => item.name === name);
		const value = result?.value ?? lab?.value;
		const unit = result?.unit ?? lab?.unit ?? "";
		const flag = result?.flag ?? lab?.flag;
		const at = result?.resultedAt ?? lab?.resultedAt;
		const previous = result?.previous ?? lab?.previous;
		if (!result && !lab) return [];
		if (value === undefined) {
			const collected = result?.collectedAt ?? lab?.collectedAt;
			return [`**${name}**: ${result?.status === "none" ? "no result in 24 h" : `pending${collected ? `, collected ${ago(collected)}` : ""}`}`];
		}
		return [
			`**${name}** ${value}${unit ? ` ${unit}` : ""}${flag ? ` (${flagWords[flag]})` : ""}${previous ? `, ${Number.parseFloat(value) > Number.parseFloat(previous.value) ? "up" : Number.parseFloat(value) < Number.parseFloat(previous.value) ? "down" : "unchanged"} from ${previous.value}` : ""}${at ? `, ${ago(at)}` : ""}${result?.range ? `. Range ${result.range}` : ""}`,
		];
	});
}

/** "hemoglobin", "WBC", "pH", "anti-Xa": a test's name inside a sentence. */
const labInSentence = (name: string) => (/^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name);
const capitalize = (text: string) => text[0].toUpperCase() + text.slice(1);
const numberWords = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const countWords = (count: number) => numberWords[count] ?? String(count);

/** "since this morning", "since yesterday evening", "since Nov 28": when the previous result was taken, in words. */
function sinceWhen(iso: string) {
	const date = new Date(iso);
	const hour = date.getHours();
	const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : hour < 21 ? "evening" : "night";
	const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / (24 * 60 * MINUTE));
	if (days === 0) return part === "night" ? "since earlier tonight" : `since this ${part}`;
	if (days === 1) return part === "night" ? "since last night" : `since yesterday ${part}`;
	return `since ${new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date)}`;
}

/**
 * How many draws in a row a test has moved the same way as its latest change, from Lab trends' history: 2 or more
 * reads "the second fall in a row". Fewer than 2 says nothing.
 */
function streakOf(patient: Patient, name: string, direction: "up" | "down") {
	const points = [...(patient.record?.labTrends?.history?.[name] ?? [])]
		.map((point) => ({ at: Date.parse(point.at), value: Number.parseFloat(point.value) }))
		.filter((point) => !Number.isNaN(point.value))
		.sort((a, b) => a.at - b.at);
	let streak = 0;
	for (let index = points.length - 1; index > 0; index--) {
		const moved = points[index].value - points[index - 1].value;
		if ((direction === "up" && moved > 0) || (direction === "down" && moved < 0)) streak++;
		else break;
	}
	return streak;
}
const ordinalWords = ["", "first", "second", "third", "fourth", "fifth", "sixth"];

/**
 * The labs in conversation (Dec 1, 2026, user's call: "should not be a duplication of the tables' values… a summary
 * about the patient's labs results, how they are behaving"), for "Summarize what's behind the labs summary": how the
 * picture reads overall, what's moving away from its range (biggest move first, with how long it's been going), what's
 * coming back, what's steady, and what isn't final. Better and worse come only from each lab's own range, as the
 * results' Change column (`labResultChange`); no diagnosis is drawn from them.
 */
function labsNarrative(patient: Patient): AskInterceptAnswer {
	const name = firstName(patient);
	const results = patient.record?.chart?.panels.flatMap((panel) => panel.results) ?? [];
	if (!results.length) return { text: `${name} has no lab results in the record yet.`, sources: ["Lab"] };
	const unitOf = (result: ChartResult) => (result.unit ? ` ${result.unit}` : "");
	const resulted = results.filter(
		(result) => result.value !== undefined && result.status !== "pending" && result.status !== "cancelled" && result.status !== "none",
	);
	const moves = resulted.flatMap((result) => {
		const change = labResultChange(result);
		if (!change?.comparable || !result.previous) return [];
		const before = Number.parseFloat(result.previous.value);
		const relative = before ? Math.abs((Number.parseFloat(result.value!) - before) / before) : 0;
		return [{ result, change, relative }];
	});
	const worse = moves.filter((move) => move.change.worse).sort((a, b) => b.relative - a.relative);
	const better = moves.filter((move) => move.change.better).sort((a, b) => b.relative - a.relative);
	const moving = new Set([...worse, ...better].map((move) => move.result.name));
	const flaggedAlone = resulted.filter((result) => result.flag && !moving.has(result.name) && !result.previous);
	const flaggedSteady = resulted.filter((result) => result.flag && !moving.has(result.name) && result.previous);
	const inRange = resulted.filter((result) => !result.flag && !moving.has(result.name) && parseLabRange(result.range));

	const paragraphs: string[] = [];

	// The picture in one sentence.
	if (worse.length && better.length) {
		paragraphs.push(`${name}'s labs are a mixed picture: ${countWords(worse.length)} moving away from their range, ${countWords(better.length)} coming back toward it.`);
	} else if (worse.length >= 4) {
		paragraphs.push(`${name}'s labs are moving the wrong way across the board: ${countWords(worse.length)} results drifted further from their range since the last draw.`);
	} else if (worse.length) {
		const few = `${countWords(worse.length)} ${worse.length === 1 ? "result is" : "results are"} heading the wrong way`;
		paragraphs.push(inRange.length >= worse.length ? `${name}'s labs are mostly steady, but ${few}.` : `${name}'s labs need a look: ${few}.`);
	} else if (better.length) {
		paragraphs.push(`${name}'s labs are moving in the right direction, with nothing drifting further out of range.`);
	} else {
		paragraphs.push(`${name}'s labs are steady: nothing has moved further out of range since the last draw.`);
	}

	// What's moving the wrong way, the biggest move first.
	const verb = (direction: "up" | "down", relative: number) =>
		direction === "down" ? (relative >= 0.1 ? "dropped" : relative >= 0.03 ? "slipped" : "edged down") : relative >= 0.1 ? "climbed" : relative >= 0.03 ? "rose" : "edged up";
	const side = (result: ChartResult) => (result.flag === "low" ? "below" : "above");
	const moveSentence = ({ result, change, relative }: (typeof moves)[number], lead: string) => {
		const direction = change.direction === "up" ? "up" : "down";
		const streak = streakOf(patient, result.name, direction);
		const run = streak >= 2 ? `, its ${ordinalWords[streak] ?? `${streak}th`} ${direction === "down" ? "fall" : "rise"} in a row` : "";
		return `${lead}${labInSentence(result.name)}, which ${verb(direction, relative)} from ${result.previous!.value} to ${result.value}${unitOf(result)} ${sinceWhen(result.previous!.at)}${run}`;
	};
	// The biggest move in a sentence, the next two in a phrase each, and the rest by name only: past three, the values
	// are the table's job.
	if (worse.length) {
		const [first, ...rest] = worse;
		const firstRange = first.result.range ? `, now ${side(first.result)} its ${first.result.range} range` : "";
		const next = rest.slice(0, 2).map((move) => {
			const direction = move.change.direction === "up" ? "up" : "down";
			return `${labInSentence(move.result.name)} ${verb(direction, move.relative)} from ${move.result.previous!.value} to ${move.result.value}${move.result.range ? ` (${side(move.result)} range)` : ""}`;
		});
		const remaining = rest.slice(2).map((move) => labInSentence(move.result.name));
		const tail = remaining.length
			? ` ${capitalize(countWords(remaining.length))} more ${remaining.length === 1 ? "is" : "are"} drifting the same way: ${
					remaining.length > 4 ? `${remaining.slice(0, 3).join(", ")} and ${remaining.length - 3} others` : joinWords(remaining)
				}.`
			: "";
		paragraphs.push(
			`${moveSentence(first, worse.length > 1 ? "The biggest move is " : "The one to watch is ")}${firstRange}.${next.length ? ` ${capitalize(joinWords(next))}.` : ""}${tail}`,
		);
	}

	// What's coming back.
	if (better.length) {
		const phrases = better.map(({ result }) =>
			result.flag
				? `${labInSentence(result.name)} is still ${flagWords[result.flag]} but closer, ${result.previous!.value} → ${result.value}`
				: `${labInSentence(result.name)} is back in range at ${result.value}${unitOf(result)} (was ${result.previous!.value})`,
		);
		paragraphs.push(`${worse.length ? "On the better side, " : ""}${worse.length ? joinWords(phrases) : capitalize(joinWords(phrases))}.`);
	}

	// Out of range but not moving, or with nothing to compare.
	const holding = [
		...flaggedSteady.map((result) => `${labInSentence(result.name)} is still ${flagWords[result.flag!]} at ${result.value}${unitOf(result)}, about where it was`),
		...flaggedAlone.map((result) => `${labInSentence(result.name)} is ${flagWords[result.flag!]} at ${result.value}${unitOf(result)}, with no earlier value to compare`),
	];
	if (holding.length) paragraphs.push(`${capitalize(joinWords(holding))}.`);

	// Steady and in range, named when there are few.
	if (inRange.length) {
		const names = inRange.map((result) => labInSentence(result.name));
		const shown = names.length > 4 ? `${names.slice(0, 3).join(", ")} and ${names.length - 3} others` : joinWords(names);
		paragraphs.push(`${capitalize(shown)} ${inRange.length === 1 ? "is" : "are"} within range${inRange.some((result) => result.previous) ? " and holding" : ""}.`);
	}

	// What isn't final yet.
	const pending = results.filter((result) => result.status === "pending" || (result.value === undefined && !result.status));
	const preliminary = resulted.filter((result) => result.status === "preliminary");
	const corrected = resulted.filter((result) => result.status === "corrected");
	const cancelled = results.filter((result) => result.status === "cancelled");
	const open = [
		...(pending.length
			? [`still waiting on ${joinWords(pending.map((result) => labInSentence(result.name)))}${pending[0].collectedAt ? `, collected ${ago(pending[0].collectedAt)}` : ""}`]
			: []),
		...preliminary.map((result) => `${labInSentence(result.name)} (${result.value}) is preliminary and may still change`),
		...corrected.map((result) => `${labInSentence(result.name)} was corrected${result.original ? ` after first reading ${result.original}` : ""}`),
		...cancelled.map((result) => `${labInSentence(result.name)} was cancelled${result.reason ? ` (${result.reason.replace(/\.$/, "").replace(/\.\s+/g, "; ").toLowerCase()})` : ""}`),
	];
	if (open.length) paragraphs.push(`Not final yet: ${joinWords(open)}.`);

	return { text: paragraphs.join("\n\n"), sources: [patient.record?.chart?.source ?? "Lab"] };
}

function medLines(patient: Patient, filter?: RegExp, names?: string[]) {
	const meds = patient.record?.medications;
	if (!meds) return [];
	const pick = (drug: string) => (!filter && !names?.length) || filter?.test(drug) || names?.includes(drug);
	return [
		...meds.continuous
			.filter((item) => pick(item.drug))
			.map(
				(item) =>
					`**${item.drug}** ${item.pumpRate ?? "rate unavailable"} (infusion)${item.change ? `, ${item.change.direction} from ${item.change.from} ${ago(item.change.at)}` : ""}${item.orderedRate ? `. Ordered ${item.orderedRate}` : ""}`,
			),
		...meds.scheduled
			.filter((item) => pick(item.drug))
			.map(
				(item) =>
					`**${item.drug}** ${item.dose} ${item.route} ${item.frequency.toLowerCase()}${item.lastGivenAt ? `, last given ${ago(item.lastGivenAt)}` : ""}${item.nextDueAt ? `, next ${due(item.nextDueAt)}` : ""}`,
			),
		...meds.prn
			.filter((item) => pick(item.drug))
			.map(
				(item) =>
					`**${item.drug}** ${item.dose} ${item.route} as needed${item.givenLast24h ? `, given ${item.givenLast24h} time${item.givenLast24h === 1 ? "" : "s"} in 24 h` : ", not given in 24 h"}`,
			),
	];
}

function summaryOf(patient: Patient): AskInterceptAnswer {
	const { census, record } = patient;
	const flags = flagSummary(census.tags, record);
	const trend = census.trajectory?.value && census.trajectory.value !== "0" ? ` (${census.trajectory.value} in 24 h)` : "";
	const lines = [
		record?.diagnosis ? `**Diagnosis:** ${record.diagnosis}${record.icuAdmittedAt ? `, ICU day ${Math.floor((Date.now() - Date.parse(record.icuAdmittedAt)) / (24 * 60 * MINUTE)) + 1}` : ""}` : undefined,
		`**Score:** ${scoreWords(census.acuity)}${trend}`,
		patient.alerts.length
			? `**Alerts:** ${patient.alerts.map((alert) => `${alert.title} (${severityWords[alert.severity]})`).join("; ")}`
			: "**Alerts:** none open",
		bedsideChangesLine(record),
		`**Vitals:** ${vitalLines(patient).slice(0, 4).join(", ")}`,
		...flags.lines,
		record?.ventilator && !flags.coversVentilator ? `**Breathing:** ${[record.ventilator.support, record.ventilator.mode].filter(Boolean).join(", ")}${record.ventilator.settings.length ? `, ${record.ventilator.settings.slice(0, 2).map((setting) => `${setting.label} ${setting.value}${setting.unit ? ` ${setting.unit}` : ""}`).join(", ")}` : ""}` : undefined,
		record?.infusions?.length ? `**Infusions:** ${record.infusions.map((item) => `${item.drug} ${item.rate ?? "rate unavailable"}`).join(", ")}` : undefined,
		record?.labs?.length
			? `**Labs:** ${record.labs.filter((lab) => lab.flag).map((lab) => `${lab.name} ${lab.value}${lab.unit ? ` ${lab.unit}` : ""}`).join(", ") || "nothing flagged"}`
			: undefined,
	].filter((line): line is string => Boolean(line));
	return {
		text: `${record?.brief ? `${record.brief.text}\n` : ""}${list(lines)}`,
		sources: ["Census", "Monitor", "Alerts", "Lab", "Pump", ...(record?.ventilator ? [record.ventilator.source] : [])],
	};
}

/** The patient's early-warning score while its crossing into the alert band is recent (12 h), else undefined. */
function recentCrossing(patient: Patient) {
	const warning = patient.record?.earlyWarning;
	const crossedAt = warning?.crossedAt;
	return warning && crossedAt && Date.now() - Date.parse(crossedAt) <= 12 * 60 * MINUTE ? { ...warning, crossedAt } : undefined;
}

/** "4 months ago" for anything over two months old, else `ago`. */
function agoLong(iso: string) {
	const days = (Date.now() - Date.parse(iso)) / (24 * 60 * MINUTE);
	return days > 60 ? `${Math.round(days / 30)} months ago` : ago(iso);
}

// The alert's reason line, phrase by phrase (Scenario 1, step 2: "rising work of breathing, positive fluid balance,
// HFrEF"): each phrase in plain words with the patient's numbers. Words that explain a term, never a diagnosis or a
// prediction (Spec §8.7).
const reasonExplanations: {
	matches: RegExp;
	explain: (patient: Patient, pronouns: { they: string; their: string }) => string | undefined;
}[] = [
	{
		matches: /work of breathing/i,
		explain: (patient, { they, their }) => {
			const series = patient.record?.vitals?.series ?? [];
			const readings = (parameter: string) => series.find((item) => item.parameter === parameter)?.readings ?? [];
			const [rr, spo2] = [readings("rr"), readings("spo2")];
			const oxygen = patient.record?.ventilator?.settings.find((setting) => setting.unit === "L/min");
			if (rr.length < 2) return undefined;
			return `**Rising work of breathing:** ${they}'s breathing faster and harder (RR ${rr[0].value} → ${rr.at(-1)!.value}) and ${their} oxygen is dropping${spo2.length > 1 ? ` (SpO₂ ${spo2[0].value}% → ${spo2.at(-1)!.value}%${oxygen ? `, now on ${oxygen.value} L` : ""})` : ""}.`;
		},
	},
	{
		matches: /fluid balance/i,
		explain: (patient, { they }) => {
			const fluids = patient.record?.fluids;
			if (!fluids) return undefined;
			const xray = patient.record?.chart?.imaging.find((report) => /chest x-ray/i.test(report.study));
			return `**Positive fluid balance:** more fluid has gone into ${patient.census.sex === "M" ? "his" : patient.census.sex === "F" ? "her" : "their"} body than has come out (${fluids.netBalance}), and ${they}'s gained ${fluids.weightChange.replace(/^\+/, "")} over ${fluids.window}. In heart failure, that fluid backs up into the lungs${xray ? `; the chest X-ray ${ago(xray.performedAt)} reads "${xray.impression.replace(/\.$/, "").toLowerCase()}"` : ""}.`;
		},
	},
	{
		matches: /HFrEF/,
		explain: (patient) => {
			const ef = patient.record?.diagnosis?.match(/EF (\d+)%/)?.[1];
			return `**HFrEF:** "heart failure with reduced ejection fraction," a weak heart that pumps out only ${ef ? `${ef}%` : "a small share"} of its blood with each beat, so it can't handle the extra fluid.`;
		},
	},
	// Scenario 5's two events: Walter Pierce on the ventilator, Linda Shaw's stroke code.
	{
		matches: /rising airway pressure/i,
		explain: () =>
			"**Rising airway pressure:** the ventilator needs more pressure to push each breath in (peak 48, up from 32). With the plateau still 26, that points to narrowed airways or a mucus plug, not stiffer lungs.",
	},
	{
		matches: /air trapping/i,
		explain: (_patient, { their }) =>
			`**Air trapping:** in severe COPD the lungs can't empty before the next breath, so pressure stays in them (auto-PEEP 9). It lowers ${their} oxygen and strains the heart; more time to breathe out helps.`,
	},
	{
		matches: /thrombolysis window/i,
		explain: (_patient, { they }) =>
			`**Inside the thrombolysis window:** a clot-dissolving drug can be given up to 4.5 h after ${they} was last known well (02:30), so until 07:00. The sooner, the more brain is saved.`,
	},
	{
		matches: /off anticoagulation/i,
		explain: (_patient, { their }) =>
			`**Atrial fibrillation off anticoagulation:** an irregular heartbeat lets clots form in the heart. ${their.charAt(0).toUpperCase()}${their.slice(1)} blood thinner stopped 4 months ago because of cost, so a clot could have traveled to the brain.`,
	},
];

/**
 * Why the patient leads the work list (Scenario 1, step 2): their place among every patient and the alert's reason
 * line, explained phrase by phrase.
 */
function rankingFor(patient: Patient): string | undefined {
	const reason = patient.alerts[0]?.reason;
	if (!reason) return undefined;
	const rank = [...patients].sort(comparePriority).findIndex((item) => item.census.id === patient.census.id) + 1;
	const hospitals = new Set(patients.map((item) => item.census.hospital)).size;
	const pronouns =
		patient.census.sex === "F" ? { they: "she", their: "her" } : patient.census.sex === "M" ? { they: "he", their: "his" } : { they: "they", their: "their" };
	const lines = reasonExplanations
		.filter((item) => item.matches.test(reason))
		.map((item) => item.explain(patient, pronouns))
		.filter((line): line is string => Boolean(line));
	return [
		`${patientName(patient)} is **#${rank}** of ${patients.length} patients across ${hospitals} hospitals: ${reason.charAt(0).toLowerCase()}${reason.slice(1)}.`,
		lines.length ? list(lines) : undefined,
	]
		.filter(Boolean)
		.join("\n");
}

/**
 * The history and labs behind the patient's heart failure (Scenario 1, step 3: what the intensivist needs for the
 * consult): home meds, the last echo, the creatinine trend and BNP, each with what it is in plain words.
 */
function consultFor(patient: Patient): string | undefined {
	const { record } = patient;
	const chart = record?.chart;
	if (!record || !chart) return undefined;
	const results = chart.panels.flatMap((panel) => panel.results);
	const echo = chart.imaging.find((report) => /echo/i.test(report.study));
	const creatinine = record.labs?.find((lab) => lab.name === "Creatinine");
	const baseline = chart.medicalHistory.map((item) => item.detail?.match(/baseline creatinine ([\d.]+)/)?.[1]).find(Boolean);
	const bnp = record.labs?.find((lab) => lab.name === "BNP");
	const bnpRange = results.find((result) => result.name === "BNP")?.range;
	// "on admission" for a result drawn within the first hour of the stay, else how long ago.
	const when = (at: string) =>
		record.admittedAt && Math.abs(Date.parse(at) - Date.parse(record.admittedAt)) <= 60 * MINUTE ? "on admission" : ago(at);
	const lines = [
		chart.homeMedications.length
			? `**Home meds** (what ${patient.census.sex === "F" ? "she takes" : patient.census.sex === "M" ? "he takes" : "they take"} at home): ${chart.homeMedications.map((item) => `${item.name} ${[item.dose, item.schedule?.toLowerCase()].filter(Boolean).join(" ")} (${item.inpatient ? `${item.inpatient} in hospital` : "not reconciled"})`).join("; ")}.`
			: undefined,
		echo
			? `**Last echo** (the latest heart ultrasound, where the EF comes from): ${agoLong(echo.performedAt)}${echo.readBy ? `, read by ${echo.readBy}` : ""}. ${echo.impression}`
			: undefined,
		creatinine?.value
			? `**Creatinine trend** (kidney function over time, which matters because diuretics strain the kidneys): ${creatinine.previous ? `${creatinine.previous.value} ${when(creatinine.previous.at)} → ` : ""}${creatinine.value} ${creatinine.unit ?? ""} now${baseline ? `, baseline ${baseline}` : ""}.`.replace(/ {2,}/g, " ")
			: undefined,
		bnp?.value
			? `**BNP ${bnp.value}** ${bnp.unit ?? ""} (a blood test that rises when the heart is under strain)${bnp.previous ? `, up from ${bnp.previous.value} ${when(bnp.previous.at)}` : ""}.${bnpRange ? ` Normal is ${bnpRange.charAt(0).toLowerCase()}${bnpRange.slice(1)}${bnp.unit ? ` ${bnp.unit}` : ""}.` : ""}`.replace(/ {2,}/g, " ")
			: undefined,
	].filter((line): line is string => Boolean(line));
	return lines.length ? `**History and labs:**\n${list(lines)}` : undefined;
}

/**
 * What to do after an answer about one patient (Nov 3, 2026, user's call: the quick overview, then every answer after
 * it): open the patient's details, always first, and their worst open alert; then up to four questions a physician at
 * this patient's bedside would ask next (Nov 6, 2026, user's call: "aligned with this use case, a doctor checking a
 * patient"), most pressing first: what changed (an active Critical or High alert, or a rising score), who's caring
 * for them (escalated), the sepsis bundle (under screening), drips and doses (pressors), the ventilator and last blood
 * gas, results still pending, what's due in the next 2 hours, the latest imaging; then the last 24 hours (no alert),
 * labs and meds to fill in. Each is one the chat answers from the record, offered only when the record has something
 * for it; the one just `asked` isn't offered again, so the next one takes its place.
 */
function overviewActions(patient: Patient, asked = ""): AskInterceptAction[] {
	const { census, record } = patient;
	const name = census.firstName ?? census.lastName;
	const alert = patient.alerts[0];
	const status = alert?.status ?? "active";
	const tags = (census.tags ?? []).map((tag) => tag.label);
	const ask = (question: string, label = question): AskInterceptAction => ({ type: "ask", label, question });
	const opens: AskInterceptAction[] = [{ type: "open-patient", label: "Open patient details", patientId: census.id }];
	if (alert)
		opens.push({
			type: "open-alert",
			label: `Open the ${severityWords[alert.severity]} alert${status === "active" ? "" : `, ${status}`}`,
			patientId: census.id,
			alertId: alert.id,
		});
	const pending =
		(record?.chart?.panels.some((panel) => panel.results.some((result) => result.status === "pending")) ?? false) ||
		(record?.chart?.cultures ?? []).some((culture) => culture.status !== "final");
	const dueSoon = (record?.medications?.scheduled ?? []).some(
		(item) => item.nextDueAt && Date.parse(item.nextDueAt) - Date.now() < 2 * 60 * MINUTE,
	);
	const alerting = alert && status === "active" && (alert.severity === "critical" || alert.severity === "high");
	const questions = [
		alerting || census.trajectory?.trend === "up"
			? ask(`What changed for ${name} since I last looked?`, "What changed since I last looked?")
			: undefined,
		alert && status === "escalated" ? ask(`Who's caring for ${name}?`, "Who's caring for them?") : undefined,
		record?.sepsis ? ask(`Where is ${name}'s sepsis bundle?`, "Where is the sepsis bundle?") : undefined,
		tags.some(isPressorFlag) ? ask(`What drips is ${name} on?`, "Show drips and doses") : undefined,
		record?.ventilator || tags.includes("Ventilated") || tags.includes("NIV")
			? ask(`Show ${name}'s ventilator settings and last blood gas`, "Ventilator and last blood gas")
			: undefined,
		pending ? ask(`What results are pending for ${name}?`, "What results are pending?") : undefined,
		dueSoon ? ask(`What's due for ${name} in the next 2 hours?`, "What's due in the next 2 hours?") : undefined,
		record?.chart?.imaging?.length ? ask(`Show ${name}'s latest imaging`, "Latest imaging") : undefined,
		!alert ? ask(`Summarize ${name}'s last 24 hours`, "Summarize the last 24 hours") : undefined,
		ask(`Show ${name}'s latest labs`, "Show latest labs"),
		ask(`What meds is ${name} on?`, "What meds are they on?"),
	].filter((action): action is AskInterceptAction => Boolean(action));
	const same = (question: string) => question.trim().toLowerCase() === asked.trim().toLowerCase();
	return [
		...opens,
		...questions
			.filter((action) => action.type !== "ask" || !same(action.question))
			.filter((action, index, all) => all.findIndex((other) => other.label === action.label) === index)
			.slice(0, 4),
	];
}

/**
 * A quick overview, what the patient's card would show (Scenario 1, step 3): conditions, their flags with what's behind
 * each (the pressors and their rates, the ventilator, high-risk drips and their lab; Nov 3, 2026, user's call), oxygen,
 * latest vitals, and the score with its 24 h change. Shorter than the summary: no brief, alerts or labs. Right after the score crosses into its
 * alert band, it leads with why the patient is at the top of the list (`rankingFor`) and what the consult needs
 * (`consultFor`), as Ask in the alert toast and the card's Ask Intercept Live are asked then.
 */
function overviewOf(patient: Patient): AskInterceptAnswer {
	const { census, record } = patient;
	const trend = census.trajectory?.value && census.trajectory.value !== "0" ? ` (${census.trajectory.value} in 24 h)` : "";
	const conditions = [record?.diagnosis, ...(record?.problems ?? [])].filter(Boolean);
	const flags = flagSummary(census.tags, record);
	const lines = [
		conditions.length ? `**Conditions:** ${conditions.join("; ")}` : undefined,
		bedsideChangesLine(record),
		...flags.lines,
		record?.ventilator && !flags.coversVentilator ? `**Breathing:** ${record.ventilator.settings.length ? record.ventilator.settings.map((setting) => `${setting.label} ${setting.value}${setting.unit ? ` ${setting.unit}` : ""}`).join(", ") : [record.ventilator.support, record.ventilator.mode].filter(Boolean).join(", ")}` : undefined,
		`**Vitals:** ${vitalLines(patient).slice(0, 4).join(", ")}`,
		`**Score:** ${scoreWords(census.acuity)}${trend}`,
	].filter((line): line is string => Boolean(line));
	const glance = `${who(patient)} at a glance:\n${list(lines)}`;
	const sources = unique([
		"Census",
		"Monitor",
		...(record?.ventilator ? [record.ventilator.source] : []),
		...(record?.infusions?.length && (flags.lines.length || bedsideChanges(record)?.length) ? ["Pump"] : []),
	]);
	const actions = overviewActions(patient);
	// A Critical alert that just fired with a reason the chat can explain leads with the ranking too, though the score
	// didn't cross (Scenario 5: a stroke code barely moves NEWS2).
	const freshCritical = patient.alerts.some(
		(alert) =>
			alert.severity === "critical" &&
			Date.now() - Date.parse(alert.firedAt) <= 15 * MINUTE &&
			reasonExplanations.some((item) => alert.reason && item.matches.test(alert.reason)),
	);
	if (!recentCrossing(patient) && !freshCritical) return { text: glance, sources, actions };
	const ranking = rankingFor(patient);
	const consult = consultFor(patient);
	return {
		text: [ranking, consult, `**At a glance:**\n${list(lines)}`].filter(Boolean).join("\n\n"),
		actions,
		sources: unique([
			...sources,
			"Alerts",
			record?.earlyWarning?.score,
			record?.fluids ? "Charted" : undefined,
			record?.chart?.source,
			"Lab",
			"Radiology",
		]),
	};
}

function changesFor(patient: Patient, since: number, label: string): AskInterceptAnswer {
	const events = (patient.record?.timeline?.events ?? []).filter((event) => Date.parse(event.at) >= since).sort((a, b) => b.at.localeCompare(a.at));
	const alerts = patient.alerts.filter((alert) => Date.parse(alert.firedAt) >= since);
	const lines = [
		...alerts.map((alert) => `${alert.title} (${severityWords[alert.severity]} alert), ${ago(alert.firedAt)}`),
		...events.filter((event) => event.kind !== "alert").map((event) => `${event.label}, ${ago(event.at)}`),
	];
	if (!lines.length) return { text: `Nothing new for ${firstName(patient)} ${label}. ${sentence(vitalLines(patient).join(", "))}.`, sources: ["Timeline", "Alerts"] };
	return { text: `For ${firstName(patient)} ${label}:\n${list(lines.slice(0, 8))}`, sources: ["Timeline", "Alerts"] };
}

function sepsisFor(patient: Patient): AskInterceptAnswer {
	const sepsis = patient.record?.sepsis;
	if (!sepsis) {
		const labs = labLines(patient, ["Lactate", "WBC"]);
		return {
			text: `${firstName(patient)} isn't under sepsis screening. The values sepsis screening looks at:\n${list([...vitalLines(patient).slice(0, 4), ...labs])}`,
			sources: ["Monitor", "Lab"],
		};
	}
	const describe = (criterion: (typeof sepsis.sirs)[number]) =>
		`${criterion.status === "met" ? "Met" : criterion.status === "missing" ? "Missing" : "Not met"}: ${criterion.label}${criterion.value ? ` (${criterion.value}${criterion.stale ? ", stale" : ""})` : criterion.missingLabel ? ` (${criterion.missingLabel.toLowerCase()})` : ""}`;
	const sirsMet = sepsis.sirs.filter((criterion) => criterion.status === "met").length;
	const organMet = sepsis.organDysfunction.filter((criterion) => criterion.status === "met").length;
	const open = sepsis.bundle.filter((element) => element.status === "due");
	const state = { candidate: "a sepsis candidate, waiting for validation", tracking: "validated and tracking", rejected: "rejected", excluded: "excluded" }[sepsis.state];
	return {
		text: `${firstName(patient)} is ${state}. ${sepsis.agent} flagged ${patient.census.sex === "M" ? "him" : patient.census.sex === "F" ? "her" : "them"} ${ago(sepsis.flaggedAt)}; time zero ${clock(sepsis.timeZero)}.\n**${sirsMet} of ${sepsis.sirs.length} SIRS** and **${organMet} of ${sepsis.organDysfunction.length} organ dysfunction** criteria are met:\n${list([...sepsis.sirs, ...sepsis.organDysfunction].map(describe))}\n${open.length ? `Bundle elements still open: ${open.map((element) => `${element.label} (${due(element.dueAt)})`).join("; ")}.` : "Every bundle element so far is addressed."}${sepsis.state === "candidate" ? " The decision to validate is a clinician's." : ""}`,
		sources: [sepsis.agent, "Monitor", "Lab", "Pump"],
	};
}

/**
 * Scenario 1's early warning (Demo Use Cases): how the patient got here (the first and last charted vitals, the oxygen,
 * the charted fluids), then the score's crossing, its trend and the inputs that drove it. Only while the crossing is
 * recent (12 h). Current state only: it never says what will happen.
 */
function earlyWarningFor(patient: Patient): string | undefined {
	const warning = recentCrossing(patient);
	if (!warning) return undefined;
	const crossedAt = warning.crossedAt;
	const series = patient.record?.vitals?.series ?? [];
	const readings = (parameter: string) => series.find((item) => item.parameter === parameter)?.readings ?? [];
	const [rr, spo2, hr] = [readings("rr"), readings("spo2"), readings("hr")];
	const oxygen = patient.record?.ventilator?.settings.find((setting) => setting.unit === "L/min");
	const fluids = patient.record?.fluids;
	const overnight = rr[0] && Date.now() - Date.parse(rr[0].at) >= 8 * 60 * MINUTE;
	const course = [
		rr.length > 1 ? `respiratory rate climbed ${rr[0].value} → ${rr.at(-1)!.value}` : undefined,
		spo2.length ? `SpO₂ fell to ${spo2.at(-1)!.value}%${oxygen ? ` on ${oxygen.value} L` : ""}` : undefined,
		hr.length ? `heart rate is ${hr.at(-1)!.value}` : undefined,
		fluids ? `net fluid balance is ${fluids.netBalance}` : undefined,
		fluids ? `weight ${fluids.weightChange} over ${fluids.window}` : undefined,
	].filter((item): item is string => Boolean(item));
	// The trend's last point is the current value.
	const trend = warning.trend
		.map((point, index) => `${point.value} (${index === warning.trend.length - 1 ? "now" : ago(point.at)})`)
		.join(" → ");
	const their = patient.census.sex === "F" ? "Her" : patient.census.sex === "M" ? "His" : "Their";
	const scored = warning.inputs.filter((input) => input.points > 0);
	const zero = warning.inputs.filter((input) => input.points === 0);
	return [
		`**Early warning.** ${overnight ? "Overnight" : "Since admission"}, ${joinWords(course)}.`,
		`${their} deterioration score (${warning.score}) crossed the ${warning.alertBand} threshold (${warning.threshold}) at ${clock(crossedAt)}: ${trend}. What drove it:`,
		list(scored.map((input) => `${input.label} ${input.value}: ${input.points} point${input.points === 1 ? "" : "s"}`)),
		zero.length ? `Scoring 0: ${joinWords(zero.map((input) => `${runOn(input.label)} ${input.value}`))}.` : undefined,
	]
		.filter(Boolean)
		.join("\n");
}

// Questions where a recent early warning leads the answer ("Give me an update on Margaret"). Not the summary, whose brief
// already tells the story.
const earlyWarningTopics: Topic[] = ["changes", "events", "attention", "alerts"];

function answerForPatient(patient: Patient, topic: Topic, question: string): AskInterceptAnswer {
	const answer = answerForPatientTopic(patient, topic, question);
	const warning = earlyWarningTopics.includes(topic) ? earlyWarningFor(patient) : undefined;
	if (!warning) return answer;
	return {
		text: `${warning}\n${answer.text}`,
		sources: unique([patient.record!.earlyWarning!.score, "Monitor", "Charted", ...(answer.sources ?? [])]),
	};
}

function answerForPatientTopic(patient: Patient, topic: Topic, question: string): AskInterceptAnswer {
	const { census, record } = patient;
	const name = firstName(patient);
	switch (topic) {
		case "overview":
			return overviewOf(patient);
		case "summary": {
			// Asked from the Overview's brief ("Summarize what's behind the brief"): the summary, then what changed since the
			// clinician last looked, so the brief's sentence opens up into everything behind it.
			const summary = summaryOf(patient);
			const lastViewedAt = record?.brief?.lastViewedAt;
			if (!/\bbrief\b/i.test(question) || !lastViewedAt) return summary;
			const changes = changesFor(patient, Date.parse(lastViewedAt), `since you last looked, ${ago(lastViewedAt)}`);
			return { text: `${summary.text}\n${changes.text}`, sources: unique([...(summary.sources ?? []), ...(changes.sources ?? [])]) };
		}
		case "changes": {
			const since = /since (i|you) (last )?(look|view|review|check)/i.test(question) && record?.brief?.lastViewedAt ? Date.parse(record.brief.lastViewedAt) : Date.now() - 60 * MINUTE;
			return changesFor(patient, since, since === Date.now() - 60 * MINUTE ? "in the last hour" : `since you last looked, ${ago(record!.brief!.lastViewedAt!)}`);
		}
		case "events":
			return changesFor(patient, Date.now() - 12 * 60 * MINUTE, "in the last 12 hours");
		case "attention":
		case "alerts":
			return {
				text: patient.alerts.length
					? `${name} has ${patient.alerts.length} open alert${patient.alerts.length === 1 ? "" : "s"}:\n${list(
							patient.alerts.map(
								(alert) =>
									`**${alert.title}** (${severityWords[alert.severity]}, ${alert.source.name}), ${ago(alert.firedAt)}${alert.respondBy && Date.parse(alert.respondBy) < Date.now() ? ", overdue" : ""}${alert.carriedOver ? ", carried over from last shift" : ""}${alert.rationale ? `. "${alert.rationale}"` : ""}`,
							),
						)}`
					: `${name} has no open alerts.`,
				sources: ["Alerts"],
			};
		case "vitals":
		case "outside-limits": {
			const trend = (["map", "hr", "spo2"] as const).map((parameter) => [parameter, vitalTrend(patient, parameter)] as const).filter(([, value]) => value);
			return {
				text: `${name}'s vitals now:\n${list(vitalLines(patient))}${trend.length ? `\nOver 12 hours: ${trend.map(([parameter, value]) => `${{ map: "MAP", hr: "HR", spo2: "SpO₂" }[parameter]} ${value}`).join("; ")}.` : ""}`,
				sources: unique(["Monitor", ...(record?.vitals?.series.map((item) => item.source.split(" · ")[0]) ?? [])]),
			};
		}
		case "labs": {
			// "Summarize what's behind the labs summary", or how the labs are doing overall: the labs in conversation, not
			// the tables' values again.
			if (!namedLabs(question).length && /summar|behind|overall|behaving|how (are|is)|doing|picture/i.test(question)) return labsNarrative(patient);
			const lines = labLines(patient, namedLabs(question));
			return lines.length
				? { text: `${name}'s ${namedLabs(question).length ? "results" : "key labs"}:\n${list(lines)}`, sources: [record?.chart?.source ?? "Lab"] }
				: { text: `${name} has no ${joinWords(namedLabs(question)) || "lab"} results in the record.`, sources: ["Lab"] };
		}
		case "pending": {
			const pending = (record?.chart?.panels.flatMap((panel) => panel.results) ?? []).filter((result) => result.status === "pending" || (result.value === undefined && result.status !== "none" && result.status !== "cancelled"));
			const cultures = (record?.chart?.cultures ?? []).filter((culture) => culture.status !== "final");
			const lines = [
				...pending.map((result) => `**${result.name}**: pending${result.collectedAt ? `, collected ${ago(result.collectedAt)}` : ""}`),
				...cultures.map((culture) => `**${culture.specimen}**: ${culture.summary}`),
			];
			return { text: lines.length ? `Still waiting on, for ${name}:\n${list(lines)}` : `Nothing is pending for ${name}.`, sources: ["Lab", "Microbiology"] };
		}
		case "cultures": {
			const cultures = record?.chart?.cultures ?? [];
			return {
				text: cultures.length
					? `${name}'s cultures:\n${list(cultures.map((culture) => `**${culture.specimen}**, collected ${ago(culture.collectedAt)}: ${culture.summary}${culture.organism ? ` (${culture.organism})` : ""}${culture.susceptibilities?.length ? `. Resistant to ${culture.susceptibilities.filter((item) => item.result === "R").map((item) => item.antibiotic).join(", ") || "nothing tested"}` : ""}`))}`
					: `${name} has no cultures in the record.`,
				sources: ["Microbiology"],
			};
		}
		case "imaging": {
			const imaging = record?.chart?.imaging ?? [];
			return {
				text: imaging.length
					? `${name}'s imaging:\n${list(imaging.map((report) => `**${report.study}**, ${ago(report.performedAt)} (${report.status}): ${report.impression}`))}`
					: `${name} has no imaging reports in the record.`,
				sources: ["Radiology"],
			};
		}
		case "meds": {
			const group = Object.entries(drugGroups).find(([key]) => new RegExp(key.slice(0, -1), "i").test(question))?.[1];
			const lines = medLines(patient, group, namedDrugs(question));
			return lines.length
				? { text: `${name}'s ${group ? Object.entries(drugGroups).find(([, value]) => value === group)?.[0] : namedDrugs(question).length ? "matching medications" : "medications"}:\n${list(lines)}`, sources: ["Pump", "MAR"] }
				: { text: `${name} isn't on ${joinWords(namedDrugs(question)) || (group ? Object.entries(drugGroups).find(([, value]) => value === group)?.[0] : "that")} right now.`, sources: ["MAR"] };
		}
		case "due": {
			const scheduled = (record?.medications?.scheduled ?? []).filter((item) => item.nextDueAt && Date.parse(item.nextDueAt) - Date.now() < 2 * 60 * MINUTE).sort((a, b) => a.nextDueAt!.localeCompare(b.nextDueAt!));
			return {
				text: scheduled.length
					? `Due for ${name} in the next 2 hours:\n${list(scheduled.map((item) => `**${item.drug}** ${item.dose} ${item.route}, ${due(item.nextDueAt!)}`))}`
					: `Nothing is due for ${name} in the next 2 hours.`,
				sources: ["MAR"],
			};
		}
		case "ventilator": {
			const vent = record?.ventilator;
			if (!vent) return { text: `There's no ventilator or oxygen data for ${name}.`, sources: ["Ventilator"] };
			return {
				text: `${name} is on ${[vent.support, vent.mode].filter(Boolean).join(", ").toLowerCase()}, ${ago(vent.updatedAt)}:\n${list([
					// A setting's last change, as the drips' (`medLines`): "FiO₂ 60%, up from 40% 2 hours ago".
					...vent.settings.map((setting) => {
						const change = setting.change && Date.now() - Date.parse(setting.change.at) <= 12 * 60 * MINUTE ? setting.change : undefined;
						const up = change && Number.parseFloat(setting.set ?? setting.value) > Number.parseFloat(change.from);
						return `${setting.label} ${setting.value}${setting.unit ? ` ${setting.unit}` : ""}${setting.set ? ` (set ${setting.set})` : ""}${change ? `, ${up ? "up" : "down"} from ${change.from} ${ago(change.at)}` : ""}`;
					}),
					...(vent.abg ? [`Last ABG ${ago(vent.abg.collectedAt)}: ${vent.abg.values}`] : []),
				])}${patient.alerts.some((alert) => alert.source.name === "Vent-Order Mismatch") ? "\nVent-Order Mismatch flagged a difference from the active order." : ""}`,
				sources: [vent.source],
			};
		}
		case "orders": {
			const orders = record?.orders;
			if (!orders) return { text: `There are no orders for ${name} in the record.`, sources: ["Orders"] };
			const open = orders.recommendations.filter((item) => !item.outcome);
			return {
				text: `${open.length ? `**${open.length} open recommendation${open.length === 1 ? "" : "s"}:**\n${list(open.map((item) => `${item.title} (${item.agent}): ${item.reason}`))}\n` : "No open recommendations.\n"}**Active orders** (${orders.active.length}): ${orders.active.slice(0, 6).map((order) => order.name).join(", ")}${orders.active.length > 6 ? "…" : ""}. Orders here are read-only.`,
				sources: [orders.source, ...unique(open.map((item) => item.agent))],
			};
		}
		case "notes": {
			const notes = [...(record?.notes?.notes ?? [])].sort((a, b) => b.at.localeCompare(a.at));
			const latest = notes[0];
			return notes.length
				? {
						text: `${name} has ${notes.length} notes. The latest is the **${latest.type}** by ${latest.author.name}, ${ago(latest.at)} (${latest.status.replace(/-/g, " ")}):\n${latest.sections.map((section) => `${section.heading ? `**${section.heading}:** ` : ""}${section.text}`).join("\n")}\nOthers: ${notes.slice(1, 5).map((note) => `${note.type} (${note.author.name}, ${ago(note.at)})`).join("; ")}.`,
						sources: [record?.notes?.emr ?? "Notes"],
					}
				: { text: `There are no notes for ${name}.`, sources: ["Notes"] };
		}
		case "sepsis":
			return sepsisFor(patient);
		case "team": {
			const team = record?.careTeam ?? [];
			return {
				text: team.length
					? `${name}'s care team:\n${list(team.map((member) => `**${member.name}${member.you ? " (you)" : ""}**, ${member.role}${member.organization ? ` at ${member.organization}` : ""}${member.presence ? `, ${member.presence}` : ""}`))}`
					: `No care team is recorded for ${name}.`,
				sources: ["Care team"],
			};
		}
		case "safety":
			return {
				text: list([
					`**Code status:** ${record?.codeStatus ?? "not documented"}`,
					`**Allergies:** ${record?.allergies === undefined ? "unknown" : record.allergies.length ? (record.chart?.allergies?.map((allergy) => `${allergy.substance}${allergy.reaction ? ` (${allergy.reaction}${allergy.severity ? `, ${allergy.severity}` : ""})` : ""}`).join(", ") ?? record.allergies.join(", ")) : "no known allergies"}`,
					`**Isolation:** ${record?.isolation ?? "none"}`,
				]),
				sources: [ehrOf(record)],
			};
		case "diagnosis":
			return {
				text: `${record?.diagnosis ? `${name} was admitted ${record.admittedAt ? `${ago(record.admittedAt)} ` : ""}${record.admittedFrom ? `from the ${record.admittedFrom.toLowerCase()} ` : ""}with ${record.diagnosis.charAt(0).toLowerCase()}${record.diagnosis.slice(1)}.` : `No diagnosis is recorded for ${name}.`}${record?.chart?.problems.length ? `\nActive problems:\n${list(record.chart.problems.filter(isActiveProblem).map((problem) => problem.name))}` : ""}`,
				sources: [ehrOf(record)],
			};
		case "history": {
			const chart = record?.chart;
			return chart
				? {
						text: list([
							`**Medical:** ${chart.medicalHistory.map((item) => item.name).join(", ") || "none recorded"}`,
							`**Surgical:** ${chart.surgicalHistory.map((item) => item.name).join(", ") || "none recorded"}`,
							`**Social:** ${chart.socialHistory.join("; ") || "none recorded"}`,
							`**Home medications:** ${chart.homeMedications.map((item) => `${item.name} (${item.inpatient ?? "not reconciled"})`).join(", ") || "none recorded"}`,
						]),
						sources: [chart.source],
					}
				: { text: `There's no history for ${name} in the record.`, sources: [ehrOf(record)] };
		}
		case "camera": {
			const camera = record?.camera;
			if (!camera) return { text: `There's no camera for ${name}'s room.`, sources: ["Camera"] };
			const present = camera.people.filter((person) => !person.you);
			return {
				text: `Who's around ${name} in ${where(patient)}:\n${list(present.map((person) => `**${person.name}**, ${person.role}: ${person.activity}`))}\n${camera.sessions.length ? `Last session: ${camera.sessions[0].kind === "huddle" ? "a huddle" : "a look-in"} by ${camera.sessions[0].by}, ${ago(camera.sessions[0].startedAt)}, ${camera.sessions[0].minutes} min.` : "No camera sessions yet."}`,
				sources: ["Camera", "Presence"],
			};
		}
		case "emr": {
			const emr = record?.emr;
			if (!emr) return { text: `There's no EMR connection for ${name}.`, sources: ["EMR"] };
			const delayed = emr.feeds.filter((feed) => feed.state !== "current");
			return {
				text: `${emr.name} at ${emr.hospital} is ${emr.state === "connected" ? "connected" : emr.state === "delayed" ? "partly delayed" : "unavailable"}.${delayed.length ? ` Behind: ${delayed.map((feed) => `${feed.label.toLowerCase()}${feed.updatedAt ? ` (last update ${ago(feed.updatedAt)})` : ""}`).join(", ")}.` : " Every feed is up to date."}${emr.writeBacks.length ? `\nRecent write-backs:\n${list(emr.writeBacks.slice(0, 4).map((item) => `${item.title} by ${item.author}, ${item.status === "failed" ? "failed" : item.status === "waiting" ? "waiting" : "written"} ${ago(item.at)}`))}` : ""}`,
				sources: [emr.name],
			};
		}
		case "gaps": {
			const lines = [
				...(patient.vitals?.spo2 === undefined ? ["SpO₂ isn't reporting"] : []),
				...(patient.vitals?.rr === undefined ? ["Respiratory rate isn't reporting"] : []),
				...(record?.vitals?.series ?? [])
					.filter((series) => series.readings.length && Date.now() - Date.parse(series.readings.at(-1)!.at) > series.staleAfterMinutes * MINUTE)
					.map((series) => `${series.parameter === "temp" ? "Temperature" : series.parameter.toUpperCase()} is ${ago(series.readings.at(-1)!.at).replace(" ago", "")} old`),
				...(record?.chart?.panels.flatMap((panel) => panel.results).filter((result) => result.status === "none").map((result) => `${result.name} has no result in 24 h`) ?? []),
				...(record?.emr?.feeds.filter((feed) => feed.state !== "current").map((feed) => `${feed.label} from ${record.emr!.name} is delayed`) ?? []),
			];
			return { text: lines.length ? `Data gaps for ${name}:\n${list(lines)}` : `No data gaps for ${name}.`, sources: ["Monitor", "Lab", "EMR"] };
		}
		case "help":
		case "count":
		default:
			return summaryOf(patient);
	}
}

/* -------------------------------------------------------------------------- */
/* Answers about the census                                                   */
/* -------------------------------------------------------------------------- */

const severityRank = { critical: 4, high: 3, medium: 2, low: 1 } as const;
const bandRank = { critical: 5, high: 4, medium: 3, moderate: 3, low: 1, unknown: 0 } as const;

/**
 * Who to see first, the cards' order with Active alerts on (`byAlertPriority`) and the live feed's work list (DU-09):
 * the worst open alert's severity, then the acuity band, then the larger score rise over 4 h, then the alert that has
 * waited longest, then the higher score, then name. Negative when `a` comes first.
 */
function comparePriority(a: Patient, b: Patient) {
	const severity = (patient: Patient) => (patient.alerts[0] ? severityRank[patient.alerts[0].severity] : 0);
	const band = (patient: Patient) => (patient.census.acuity?.level ? bandRank[patient.census.acuity.level] : -1);
	const waited = (patient: Patient) => (patient.alerts[0] ? -Date.parse(patient.alerts[0].firedAt) : -Infinity);
	const score = (patient: Patient) => (typeof patient.census.acuity?.score === "number" ? patient.census.acuity.score : -1);
	return (
		severity(b) - severity(a) ||
		band(b) - band(a) ||
		(b.census.scoreChange4h ?? 0) - (a.census.scoreChange4h ?? 0) ||
		waited(b) - waited(a) ||
		score(b) - score(a) ||
		patientName(a).localeCompare(patientName(b))
	);
}

function answerForCensus(topic: Topic | undefined, question: string, scope: Patient[], label: string): AskInterceptAnswer {
	const among = label ? ` ${label}` : "";
	if (!scope.length) return { text: `There are no patients${among}.`, sources: ["Census"] };
	switch (topic) {
		case "help":
			return {
				text: `I can answer from your census and each patient's record. For example:\n${list([
					"Who needs attention first?",
					"What changed for Miller in the last hour?",
					"Lactate for everyone in the MICU",
					"Which of my patients are on pressors?",
					"What's pending for Walker?",
					"Who's in Harris's room?",
				])}`,
			};
		case "shift": {
			const mine = scope.filter((patient) => patient.census.mine);
			const ranked = [...scope].sort(comparePriority).slice(0, 3);
			const overdueAlerts = scope.flatMap((patient) =>
				patient.alerts.filter((alert) => alert.respondBy && Date.parse(alert.respondBy) < Date.now()).map((alert) => `${alert.title}: ${patientName(patient)}`),
			);
			const overdueMeds = scope.flatMap((patient) =>
				(patient.record?.medications?.scheduled ?? [])
					.filter((item) => item.nextDueAt && Date.parse(item.nextDueAt) < Date.now())
					.map((item) => `${item.drug}: ${patientName(patient)}, ${due(item.nextDueAt!)}`),
			);
			const overdueBundles = scope.flatMap((patient) =>
				(patient.record?.sepsis?.bundle ?? [])
					.filter((element) => element.status === "due" && Date.parse(element.dueAt) < Date.now())
					.map((element) => `${element.label} (sepsis bundle): ${patientName(patient)}`),
			);
			const carried = scope.flatMap((patient) =>
				patient.alerts.filter((alert) => alert.carriedOver).map((alert) => `${patientName(patient)}: ${alert.title.replace(/^Concern: /, "")}, raised by ${alert.source.name}${alert.rationale ? `. "${alert.rationale}"` : ""}`),
			);
			const pending = scope.flatMap((patient) => (patient.record?.labs ?? []).filter((lab) => lab.value === undefined).map((lab) => `${lab.name} for ${patientName(patient)}`));
			const gaps = scope.flatMap((patient) => [
				...(patient.vitals && patient.vitals.spo2 === undefined ? [`SpO₂ for ${patientName(patient)}`] : []),
				...(patient.vitals && patient.vitals.rr === undefined ? [`RR for ${patientName(patient)}`] : []),
			]);
			const hospitals = sampleHospitals.filter((hospital) => scope.some((patient) => patient.census.hospitalId === hospital.id));
			const overdue = capped([...overdueAlerts, ...overdueBundles, ...overdueMeds], 6);
			return {
				text: [
					`Here's your shift${among}, ${sampleUser.name.split(" ")[0]}. ${scope.length} patients across ${hospitals.length} hospital${hospitals.length === 1 ? "" : "s"}; ${mine.length} assigned to you. ${scope.filter((patient) => patient.alerts.length).length} have open alerts.`,
					`**Needs you first:**\n${list(ranked.map((patient) => `${who(patient)}: ${patient.alerts[0] ? `${patient.alerts[0].title} (${severityWords[patient.alerts[0].severity]})` : scoreWords(patient.census.acuity)}`))}`,
					overdueAlerts.length || overdueMeds.length || overdueBundles.length ? `**Overdue now:**\n${overdue.text}` : "**Overdue now:** nothing.",
					carried.length ? `**Carried over from last shift:**\n${list(carried)}` : undefined,
					pending.length ? `**Waiting on:** ${joinWords(pending)}.` : undefined,
					gaps.length ? `**Not reporting:** ${joinWords(gaps)}.` : undefined,
				]
					.filter(Boolean)
					.join("\n"),
				sources: ["Census", "Alerts", "MAR", "Sepsis Sniffer", "Lab", "Monitor"],
				more: overdue.more,
			};
		}
		case "attention": {
			const ranked = [...scope].sort(comparePriority).slice(0, 3);
			return {
				text: `${ranked.length === 1 ? "One patient needs" : `${ranked.length} patients need`} you first${among}:\n${list(
					ranked.map(
						(patient) =>
							`${who(patient)}: ${patient.alerts.length ? `${severityWords[patient.alerts[0].severity]}, ${patient.alerts.map((alert) => alert.title).join("; ")}.` : `${scoreWords(patient.census.acuity)}.`} ${patient.record?.brief ? sentence(patient.record.brief.text) : ""}`.trim(),
					),
				)}\nRanked as the cards are with Active alerts on: alert severity, then score band, how much the score rose in 4 h, and how long the alert has waited.`,
				sources: ["Alerts", "Census", "Monitor"],
			};
		}
		case "sepsis": {
			const cases = scope.filter((patient) => patient.record?.sepsis);
			return {
				text: cases.length
					? `${cases.length} patient${cases.length === 1 ? " is" : "s are"} on sepsis watch${among}:\n${list(
							cases.map((patient) => {
								const sepsis = patient.record?.sepsis;
								if (!sepsis) return `${who(patient)}: on watch, no screening yet.`;
								const met = [...sepsis.sirs, ...sepsis.organDysfunction].filter((criterion) => criterion.status === "met").length;
								const overdue = sepsis.bundle.filter((element) => element.status === "due" && Date.parse(element.dueAt) < Date.now());
								return `${who(patient)}: ${sepsis.state === "candidate" ? "candidate" : sepsis.state === "tracking" ? "validated, tracking" : sepsis.state}, flagged ${ago(sepsis.flaggedAt)}. ${met} criteria met${overdue.length ? `; ${overdue.map((element) => element.label.toLowerCase()).join(", ")} overdue` : ""}.`;
							}),
						)}\nSepsis Sniffer flags candidates. The decision to validate is a clinician's.`
					: `No one${among} is on sepsis watch.`,
				sources: ["Sepsis Sniffer", "Lab", "Monitor"],
			};
		}
		case "changes":
		case "events": {
			const since = Date.now() - (topic === "events" ? 12 : 1) * 60 * MINUTE;
			const lines = scope.flatMap((patient) => {
				const events = (patient.record?.timeline?.events ?? []).filter((event) => Date.parse(event.at) >= since && event.kind !== "alert");
				const alerts = patient.alerts.filter((alert) => Date.parse(alert.firedAt) >= since);
				const items = [...alerts.map((alert) => alert.title), ...events.map((event) => runOn(event.label))];
				return items.length ? [`${patientName(patient)}: ${joinWords(unique(items).slice(0, 3))}.`] : [];
			});
			// What a physician reviewing the latest activity asks next (Nov 10, 2026, user's call): who needs them first, the
			// alerts still open, what's overdue and what's still pending, in the same scope (a hospital, a unit, their
			// patients). A cut list carries its rest (`more`), which Show all on its "…and 18 more." line opens in place.
			const within = label ? ` ${label.replace("assigned to you", "for my patients")}` : "";
			const capAt = 8;
			const followUps: AskInterceptAction[] = [
				{ type: "ask", label: "Who needs attention first?", question: `Who needs attention first${within}?` },
				{ type: "ask", label: "Which alerts are still open?", question: `Which alerts are still open${within}?` },
				{ type: "ask", label: "What's overdue?", question: `What's overdue${within}?` },
				{ type: "ask", label: "Any results still pending?", question: `Any results still pending${within}?` },
				topic === "events"
					? { type: "ask", label: "What changed in the last hour?", question: `What changed in the last hour${within}?` }
					: { type: "ask", label: "What happened overnight?", question: `What happened overnight${within}?` },
			];
			return {
				text: lines.length
					? `In the last ${topic === "events" ? "12 hours" : "hour"}${among}:\n${capped(lines, capAt).text}\n${scope.length - lines.length ? `${scope.length - lines.length} other patient${scope.length - lines.length === 1 ? " is" : "s are"} steady.` : ""}`
					: `Nothing new${among} in the last ${topic === "events" ? "12 hours" : "hour"}.`,
				sources: ["Timeline", "Alerts"],
				actions: followUps,
				more: capped(lines, capAt).more,
			};
		}
		case "alerts": {
			// Worst first; within a severity, the patients in the cards' priority order.
			const alerts = scope
				.flatMap((patient) => patient.alerts.map((alert) => ({ patient, alert })))
				.sort((a, b) => severityRank[b.alert.severity] - severityRank[a.alert.severity] || comparePriority(a.patient, b.patient) || compareTriageAlerts(a.alert, b.alert));
			return {
				text: alerts.length
					? `${alerts.length} open alert${alerts.length === 1 ? "" : "s"}${among}, highest first:\n${list(alerts.map(({ patient, alert }) => `**${severityWords[alert.severity]}** · ${alert.title}: ${patientName(patient)}, ${ago(alert.firedAt)}${alert.respondBy && Date.parse(alert.respondBy) < Date.now() ? ", overdue" : ""}`))}`
					: `No open alerts${among}.`,
				sources: ["Alerts"],
			};
		}
		case "outside-limits":
		case "vitals": {
			const lines = scope.flatMap((patient) => {
				const vitals = patient.vitals;
				if (!vitals) return [];
				const out = [
					vitals.hr !== undefined && (vitals.hr > defaultMonitorLimits.hr[1] || vitals.hr < defaultMonitorLimits.hr[0]) ? `HR ${vitals.hr}` : undefined,
					vitals.map !== undefined && vitals.map < 65 ? `MAP ${vitals.map}` : undefined,
					vitals.systolic !== undefined && vitals.systolic > defaultMonitorLimits.systolic[1] ? `BP ${vitals.systolic}/${vitals.diastolic}` : undefined,
					vitals.spo2 !== undefined && vitals.spo2 < defaultMonitorLimits.spo2[0] ? `SpO₂ ${vitals.spo2}%` : undefined,
					vitals.rr !== undefined && vitals.rr > defaultMonitorLimits.rr[1] ? `RR ${vitals.rr}` : undefined,
				].filter(Boolean);
				return out.length ? [`${who(patient)}: ${out.join(", ")}`] : [];
			});
			return {
				text: lines.length ? `Outside the alarm limits${among} right now:\n${list(lines)}` : `Everyone${among} is within limits right now.`,
				sources: ["Monitor"],
			};
		}
		case "gaps": {
			const lines = scope.flatMap((patient) => {
				const missing = [
					patient.vitals && patient.vitals.spo2 === undefined ? "SpO₂ not reporting" : undefined,
					patient.vitals && patient.vitals.rr === undefined ? "RR not reporting" : undefined,
					...(patient.record?.emr?.feeds.filter((feed) => feed.state !== "current").map((feed) => `${feed.label.toLowerCase()} delayed`) ?? []),
				].filter(Boolean);
				return missing.length ? [`${patientName(patient)}: ${missing.join(", ")}`] : [];
			});
			const shown = capped(lines);
			return { text: lines.length ? `Data gaps${among}:\n${shown.text}` : `No data gaps${among}.`, sources: ["Monitor", "EMR"], more: shown.more };
		}
		case "labs": {
			const names = namedLabs(question);
			const name = names[0] ?? "Lactate";
			const rows = scope
				.map((patient) => ({ patient, line: labLines(patient, [name])[0] }))
				.filter((row): row is { patient: Patient; line: string } => Boolean(row.line))
				.map(({ patient, line }) => ({ patient, line, value: Number.parseFloat(line.replace(/^\*\*[^*]+\*\* /, "")) }))
				.sort((a, b) => (Number.isNaN(b.value) ? -1 : b.value) - (Number.isNaN(a.value) ? -1 : a.value));
			return {
				text: rows.length ? `${name}${among}, highest first:\n${list(rows.map(({ patient, line }) => `${patientName(patient)}: ${line.replace(`**${name}** `, "")}`))}` : `No ${name} results${among}.`,
				sources: ["Lab"],
			};
		}
		case "pending": {
			const lines = scope.flatMap((patient) => {
				const pending = [
					...(patient.record?.labs?.filter((lab) => lab.value === undefined).map((lab) => lab.name) ?? []),
					...(patient.record?.chart?.cultures.filter((culture) => culture.status === "pending").map((culture) => culture.specimen) ?? []),
				];
				return pending.length ? [`${patientName(patient)}: ${unique(pending).join(", ")}`] : [];
			});
			return { text: lines.length ? `Pending${among}:\n${list(lines)}` : `Nothing pending${among}.`, sources: ["Lab", "Microbiology"] };
		}
		case "due": {
			const rows = scope
				.flatMap((patient) => (patient.record?.medications?.scheduled ?? []).filter((item) => item.nextDueAt && Date.parse(item.nextDueAt) - Date.now() < 60 * MINUTE).map((item) => ({ patient, item })))
				.sort((a, b) => a.item.nextDueAt!.localeCompare(b.item.nextDueAt!));
			const shown = capped(rows.map(({ patient, item }) => `**${item.drug}** for ${patientName(patient)}, ${due(item.nextDueAt!)}`));
			return {
				text: rows.length ? `Due or overdue in the next hour${among}:\n${shown.text}` : `Nothing is due in the next hour${among}.`,
				sources: ["MAR"],
				more: shown.more,
			};
		}
		case "meds": {
			const group = Object.entries(drugGroups).find(([key]) => new RegExp(key.slice(0, -1), "i").test(question));
			const drugs = namedDrugs(question);
			const lines = scope.flatMap((patient) => {
				const items = medLines(patient, group?.[1], drugs).filter((line) => /\(infusion\)/.test(line) || drugs.length || group?.[0] === "antibiotics");
				return items.length ? [`${patientName(patient)}: ${items.map((line) => line.replace(/\*\*/g, "").split(", last given")[0]).join("; ")}`] : [];
			});
			const what = drugs.length ? joinWords(drugs) : (group?.[0] ?? "infusions");
			return { text: lines.length ? `On ${what}${among}:\n${list(lines)}` : `No one${among} is on ${what}.`, sources: ["Pump", "MAR"] };
		}
		case "ventilator": {
			const rows = scope.filter((patient) => patient.record?.ventilator && patient.record.ventilator.support !== "Room air");
			return {
				text: rows.length
					? `Breathing support${among}:\n${list(rows.map((patient) => { const vent = patient.record!.ventilator!; return `${who(patient)}: ${[vent.support, vent.mode].filter(Boolean).join(", ")}${vent.settings.length ? `, ${vent.settings.slice(0, 2).map((setting) => `${setting.label} ${setting.value}${setting.unit ? ` ${setting.unit}` : ""}`).join(", ")}` : ""}`; }))}`
					: `No one${among} is on breathing support.`,
				sources: ["Ventilator", "Nursing flowsheet"],
			};
		}
		case "orders": {
			const rows = scope.flatMap((patient) => (patient.record?.orders?.recommendations ?? []).filter((item) => !item.outcome).map((item) => ({ patient, item })));
			return {
				text: rows.length ? `${rows.length} open order recommendation${rows.length === 1 ? "" : "s"}${among}:\n${list(rows.map(({ patient, item }) => `${patientName(patient)}: ${item.title} (${item.agent})`))}` : `No open order recommendations${among}.`,
				sources: ["Order-Entry Suggestion", "Vent-Order Mismatch"],
			};
		}
		case "safety": {
			const rows = scope.filter((patient) => patient.record?.codeStatus !== "Full code" || patient.record?.isolation);
			return {
				text: `${list(rows.map((patient) => `${who(patient)}: ${[patient.record?.codeStatus ?? "code status not documented", patient.record?.isolation].filter(Boolean).join(", ")}`))}\nEveryone else${among} is full code with no isolation.`,
				sources: [...new Set(rows.map((patient) => ehrOf(patient.record)))],
			};
		}
		case "team":
			return {
				text: `On shift with you, ${sampleUser.name}: ${joinWords(sampleTeam.map((person) => person.name))}. Each patient's bedside nurse and attending are on their page; ask about a patient by name.`,
				sources: ["Care team"],
			};
		case "count":
		default: {
			if (topic === undefined && !/patient|census|who|list/i.test(question)) {
				return { text: "I don't have enough information to answer that from the chart. Try asking about a patient by name, or about alerts, vitals, labs, medications or what changed." };
			}
			const byHospital = sampleHospitals
				.map((hospital) => ({ hospital, count: scope.filter((patient) => patient.census.hospitalId === hospital.id).length }))
				.filter((row) => row.count);
			const tagged = (tag: string | ((label: string) => boolean)) =>
				scope.filter((patient) => patient.census.tags?.some((item) => (typeof tag === "string" ? item.label === tag : tag(item.label))));
			// Each count opens its patients in the chat, and from there their details (Nov 10, 2026, user's call).
			const lists: NonNullable<AskInterceptAnswer["lists"]> = {};
			return {
				text: `${scope.length} patient${scope.length === 1 ? "" : "s"}${among}: ${byHospital.map((row) => `${row.count} at ${row.hospital.name}`).join(", ")}.\n${list([
					`${linkedCount(lists, "ventilated", tagged("Ventilated"), "ventilated", "Ventilated patients")}, ${linkedCount(lists, "niv", tagged("NIV"), "on NIV", "Patients on NIV")}`,
					linkedCount(lists, "pressors", tagged(isPressorFlag), "on pressors", "Patients on pressors"),
					linkedCount(lists, "alerts", scope.filter((patient) => patient.alerts.length), "with open alerts", "Patients with open alerts"),
					linkedCount(lists, "mine", scope.filter((patient) => patient.census.mine), "assigned to you", "Patients assigned to you"),
				])}`,
				sources: ["Census"],
				lists,
			};
		}
	}
}

/* -------------------------------------------------------------------------- */
/* Slash commands                                                             */
/* -------------------------------------------------------------------------- */

/**
 * A draft handoff in I-PASS (PRD PDP-110), from the patient's record: illness severity left for the clinician to set,
 * a summary, an action list from what's open, and what to watch. Never saved or sent.
 */
function handoffFor(patient: Patient): AskInterceptAnswer {
	const { census, record } = patient;
	const due = (record?.medications?.scheduled ?? []).filter((item) => item.nextDueAt && Date.parse(item.nextDueAt) - Date.now() < 4 * 60 * MINUTE);
	const pending = [
		...(record?.labs?.filter((lab) => lab.value === undefined).map((lab) => `${lab.name} pending`) ?? []),
		...(record?.chart?.cultures.filter((culture) => culture.status === "pending").map((culture) => `${culture.specimen}: ${culture.summary}`) ?? []),
	];
	const recommendations = (record?.orders?.recommendations ?? []).filter((item) => !item.outcome);
	const actions = [
		...patient.alerts.map((alert) => `Address: ${alert.title} (${severityWords[alert.severity]}, ${ago(alert.firedAt)})`),
		...due.map((item) => `${item.drug}${/per scale/i.test(item.dose) ? "" : ` ${item.dose}`} ${item.route}, ${(() => { const when = Date.parse(item.nextDueAt!) - Date.now(); return when < 0 ? "overdue" : `due ${clock(item.nextDueAt!)}`; })()}`),
		...pending.map((item) => `Follow up: ${item}`),
		...recommendations.map((item) => `Decide on the recommendation: ${item.title}`),
	];
	const watch = [
		record?.infusions?.length ? `Infusions: ${record.infusions.map((item) => `${item.drug} ${item.rate ?? "rate unavailable"}`).join(", ")}` : undefined,
		record?.ventilator ? `Breathing: ${[record.ventilator.support, record.ventilator.mode].filter(Boolean).join(", ")}` : undefined,
		record?.sepsis ? `Sepsis: ${record.sepsis.state === "candidate" ? "candidate, not yet validated" : record.sepsis.state}` : undefined,
		`Safety: ${record?.codeStatus ?? "code status not documented"}; ${record?.allergies?.length ? `allergic to ${record.allergies.join(", ")}` : record?.allergies ? "no known allergies" : "allergies unknown"}${record?.isolation ? `; ${record.isolation.toLowerCase()}` : ""}`,
	].filter((line): line is string => Boolean(line));

	return {
		text: [
			`**Draft handoff for ${fullName(patient)}** (${where(patient)}, ${census.hospital}). Review and edit it before you use it; it isn't saved or sent.`,
			`**Illness severity:** for you to set. ${scoreWords(census.acuity)}${census.trajectory?.value && census.trajectory.value !== "0" ? ` (${census.trajectory.value} in 24 h)` : ""}.`,
			`**Patient summary:** ${census.age ? `${census.age} ${census.sex ?? ""}`.trim() + ", " : ""}${record?.diagnosis ? record.diagnosis.charAt(0).toLowerCase() + record.diagnosis.slice(1) : "diagnosis not recorded"}${record?.icuAdmittedAt ? `, ICU day ${Math.floor((Date.now() - Date.parse(record.icuAdmittedAt)) / (24 * 60 * MINUTE)) + 1}` : ""}. ${record?.brief?.text ?? ""}`.trim(),
			`**Action list:**\n${actions.length ? list(actions) : "- Nothing open"}`,
			`**Situation awareness:**\n${list(watch)}`,
			"**Synthesis by receiver:** for the incoming clinician.",
		].join("\n"),
		sources: ["Alerts", "MAR", "Lab", "Orders", "Pump", ehrOf(record)],
	};
}

// Each command as the question it stands for.
/**
 * The shift handoff at a glance: "/handoff" with no patient named or open. It's reviewed and sent on its own page (the
 * account menu's Start handoff, PRD Shift handoff), which Open handoff opens. The clinician's patients, sickest first (`comparePriority`), each with the reason it's high on the list, and how
 * to draft one's I-PASS handoff.
 */
function shiftHandoff(): AskInterceptAnswer {
	const mine = patients.filter(({ census }) => census.mine);
	const ranked = [...(mine.length ? mine : patients)].sort(comparePriority);
	const lines = ranked.map((patient) => {
		const alert = patient.alerts[0];
		const why = alert ? `${severityWords[alert.severity]} alert: ${alert.title}` : scoreWords(patient.census.acuity);
		return `${who(patient)}${why ? `, ${why}` : ""}`;
	});
	const { text, more } = capped(lines);
	// The shift's events and its documentation, so the report builds itself from the night (Scenario 5, step 6): each
	// patient's outcomes in the last 12 h, then the notes the AI drafted and the minutes they saved.
	const since = Date.now() - 12 * 60 * MINUTE;
	const overnight = patients.flatMap((patient) => {
		const outcomes = (patient.record?.activity ?? []).filter((entry) => entry.kind === "outcome" && Date.parse(entry.at) >= since);
		// The latest outcome says it best: the event and the numbers written for the outcomes report.
		const latest = [...outcomes].sort((a, b) => b.at.localeCompare(a.at))[0];
		return latest ? [`${who(patient)}: ${latest.title.replace(/\.$/, "")}${latest.detail ? ` (${latest.detail})` : ""}`] : [];
	});
	// The AI drafts that say how much typing they saved (each encounter's, Scenario 5).
	const drafts = patients.flatMap((patient) =>
		(patient.record?.notes?.notes ?? []).filter((note) => note.scribe?.minutesSaved && Date.parse(note.at) >= since),
	);
	const minutesSaved = drafts.reduce((total, note) => total + (note.scribe?.minutesSaved ?? 0), 0);
	return {
		text: [
			// The night first, then the patients (Scenario 5: the report leads with what happened).
			overnight.length ? `**Overnight:**\n${list(overnight)}` : undefined,
			drafts.length
				? `**Documentation:** ${drafts.length} ${drafts.length === 1 ? "note" : "notes"} drafted by AI this shift${minutesSaved ? `, about ${minutesSaved} min of typing saved` : ""}. Review and sign them in each patient's Notes.`
				: undefined,
			`**Your handoff:** ${ranked.length} ${ranked.length === 1 ? "patient" : "patients"}${mine.length ? " assigned to you" : ""}, sickest first.`,
			text,
			"Open handoff has a draft for each one, to review and send. For one patient's draft here, add their name, like **/handoff Miller**.",
		]
			.filter(Boolean)
			.join("\n"),
		more,
		actions: [{ type: "open-handoff", label: "Open handoff" }],
		sources: unique(["Census", "Alerts", ...(overnight.length ? ["Activity"] : []), ...(drafts.length ? ["Notes"] : [])]),
	};
}

const commandQuestions: Record<string, string> = {
	summarize: "summary",
	changes: "what changed in the last hour",
	labs: "labs",
	meds: "medications",
	sepsis: "sepsis criteria",
};

/* -------------------------------------------------------------------------- */
/* The responder                                                              */
/* -------------------------------------------------------------------------- */

// Outside the agent's limits: what to do, not what's in the chart.
const asksForAdvice = /\b(should (i|we)|do you (recommend|suggest|think)|would you (recommend|give|start)|what (should|would) (i|we|you)|diagnose|prescribe|what dose|how much .* (give|start)|is it (safe|ok) to)\b/i;

/* -------------------------------------------------------------------------- */
/* How the product works                                                      */
/* -------------------------------------------------------------------------- */

// Questions about the product's own rules ("how do active alerts work?", "how are alerts displayed? tell me the
// formula"; Oct 31, 2026, user's call): the answer is the rule the app follows, from the PRDs, the specs and the design
// rules (each section notes which), cited as "Intercept Live". Not about a patient: "how is Miller doing" stays a
// patient question.
const asksHowItWorks =
	/\b(how|why|formula|logic|rules?|explain\w*|works?|working|calculated|decide[sd]?|criteria|algorithm|mean(s|ing)?|based on|what does|what do|what's the|what is the|walk me|describe|tell me about|behind)\b/i;
const aboutAlertRules =
	/\b(active alerts?|alerts?|alarms?|sort(ed|ing)?|order(ed|ing)?|rank(ed|ing)?|priorit\w*|display(ed)?|shown|shows?|appear\w*|colou?rs?|arrows?|bar|chip|filter)\b/i;

function isRulesQuestion(question: string) {
	return asksHowItWorks.test(question) && aboutAlertRules.test(question) && !/how many/i.test(question) && !namedPatients(question).length;
}

const ruleSections = {
	ranking: {
		text: [
			"**Active alerts** (the chip on Monitoring) shows only patients with an open alert, any severity. Resolved alerts and family messages don't count. It keeps the patients who matched when you pressed it, so cards don't come and go as alerts change; its count stays live.",
			"While it's on, the cards are ranked by who to see first:",
			list([
				"**1. Severity** of the worst open alert: Critical, High, Medium, Low",
				"**2. Acuity band** (NEWS2): High, Medium, Low",
				"**3. Score rise** over the last 4 h, the biggest first",
				"**4. Time waiting**: the alert that has waited longest first",
				"**5. NEWS2 score**, the highest first",
				"**6. Last name**, so ties never jump around",
			]),
			"It's the live feed's work-list order, so the first card and the first item in the queue agree.",
		].join("\n"),
		// PRD Monitoring MON-014, spec DU-09, DESIGN.md.
	},
	display: {
		text: [
			"On a Monitoring card, the alert is a bar under the name and location:",
			list([
				"**Its color** is the worst open alert's severity: Critical red, High red-orange, Medium orange, Low blue, with white text",
				'**"Critical · 3 in the last 24 h"**: that severity, and how many alerts the patient had in the last 24 h, resolved ones included',
				'**How long ago** it started, ticking: "3:34 m ago" under an hour, then "1:05 h ago"',
				'**Resolved**, in green, for 24 h after the last alert resolves, its time in whole units from "Just now"',
				'**No active alerts**, in grey, otherwise',
			]),
			"A new alert also rings the card in its color, pulsing until someone opens the card or acknowledges it. The Census cards show no alerts; the Census List keeps an Alert column.",
		].join("\n"),
		// PRD Monitoring MON-014, DESIGN.md (PatientMonitoringCard).
	},
	recent: {
		text: "Monitoring sorts by **Last name** (the default), **Recently viewed** (the patients you opened most recently first), **Alert severity**, **Latest alert**, **NEWS2 score**, **NEWS2 change** or **Admission date**. To see who needs you first, turn on **Active alerts**: it ranks patients with an open alert by severity, acuity band and score rise, whatever the sort.",
		// PRD Monitoring (Sort by), DESIGN.md.
	},
	arrows: {
		text: `The NEWS2 **change in the last 24 h** is colored by how much it moved, the same on every card, the patient header and the Census List:\n${list([
			"**▲ +1**: orange, the medium alert color",
			"**▲ +2 or more**: red",
			"**▼ any fall**: green",
		])}`,
		// PRD Patient card PC-031, DESIGN.md (change arrow colors).
	},
	device: {
		text: `A value outside its alarm limits gets a **▲ / ▼** beside its label. With the bedside monitor's priority, its number shows as the device shows it (GE CARESCAPE):\n${list([
			"**High**: white on red, flashing about 1.5 times a second",
			"**Medium**: black on yellow, flashing about every 2 s",
			"**Low**: black on cyan, steady",
		])}\nThe color clears once the alarm is acknowledged at the bedside; the ▲ / ▼ stays.`,
		// PRD Monitoring MON-073, DESIGN.md (device alarms).
	},
} satisfies Record<string, { text: string }>;

/**
 * The ranking at work on the patients' alerts now (Oct 31, 2026, user's call: from the app's current alerts, not a
 * scenario): who comes first and which step put them there, then the first few in order.
 */
function rankingNow(scope: Patient[]) {
	const ranked = scope.filter((patient) => patient.alerts.length).sort(comparePriority);
	if (!ranked.length) return "**Right now** no patient has an open alert, so Active alerts shows no one.";
	const rise = (patient: Patient) => patient.census.scoreChange4h ?? 0;
	const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${-value}` : "0");
	const waiting = (patient: Patient) => {
		const since = ago(patient.alerts[0].firedAt);
		return since === "just now" ? "just fired" : `waiting ${since.replace(/ ago$/, "")}`;
	};
	const line = (patient: Patient, index: number) =>
		`**${index + 1}. ${fullName(patient)}**: ${severityWords[patient.alerts[0].severity]}, ${scoreWords(patient.census.acuity)}, ${signed(rise(patient))} in 4 h, ${waiting(patient)}`;
	const [first, second] = ranked;
	if (!second) return `**Right now** only ${patientName(first)} has an open alert:\n${list([line(first, 0)])}`;
	// The first step of the ranking where the two differ.
	const severity = (patient: Patient) => severityRank[patient.alerts[0].severity];
	const band = (patient: Patient) => (patient.census.acuity?.level ? bandRank[patient.census.acuity.level] : -1);
	const score = (patient: Patient) => (typeof patient.census.acuity?.score === "number" ? patient.census.acuity.score : -1);
	const reason =
		severity(first) !== severity(second)
			? "a more severe alert"
			: band(first) !== band(second)
				? "the same severity, but a higher acuity band"
				: rise(first) !== rise(second)
					? `the same severity and band, but a bigger rise in 4 h (${signed(rise(first))} against ${signed(rise(second))})`
					: first.alerts[0].firedAt !== second.alerts[0].firedAt
						? "the same severity, band and rise, but an alert that has waited longer"
						: score(first) !== score(second)
							? "the same severity, band, rise and wait, but a higher NEWS2"
							: "everything else equal, so by name";
	return `**Right now** ${patientName(first)} comes first, ahead of ${patientName(second)}: ${reason}.\n${list(ranked.slice(0, 4).map(line))}`;
}

/** The rules a question asks about; a broad one gets how active alerts work and how they're displayed. */
function rulesFor(question: string): AskInterceptAnswer {
	const wanted: (keyof typeof ruleSections)[] = [];
	if (/recent|newest|latest/i.test(question)) wanted.push("recent");
	if (/arrow|change|trend|triangle/i.test(question)) wanted.push("arrows");
	if (/device|monitor|alarm|limit|flash/i.test(question)) wanted.push("device");
	if (/display|shown|shows?|look|appear|bar|colou?r|time|ago|resolved/i.test(question) && !wanted.includes("arrows")) wanted.push("display");
	// The ranking when asked for by name ("active alerts", the formula, the order), or for a general "how does it work"
	// that matched nothing more specific.
	const asksRanking = /active alert|formula|rank|order|sort|priorit|first|criteria|algorithm|decide/i.test(question);
	if ((asksRanking && !wanted.includes("recent")) || (!wanted.length && /works?|working|logic/i.test(question)))
		wanted.unshift("ranking");
	if (!wanted.length) wanted.push("ranking", "display");
	// From the product's own documentation (the PRDs, the specs, the design rules), cited as the product itself (Oct 31,
	// 2026, user's call).
	const text = wanted
		.map((key) => (key === "ranking" ? `${ruleSections.ranking.text}\n${rankingNow(patients)}` : ruleSections[key].text))
		.join("\n");
	return { text, sources: ["Intercept Live"] };
}

/* -------------------------------------------------------------------------- */
/* Drug lookup                                                                */
/* -------------------------------------------------------------------------- */

/**
 * A short drug reference for a lookup ("penicillin", "what is vancomycin?"; Oct 31, 2026, user's call): what it is and
 * what it's generally used for, then the census in its light. `family` matches the drug and the drugs of its class (in
 * medication lists and allergies), e.g. a penicillin allergy for piperacillin-tazobactam. Reference text, kept general;
 * the real agent would use the hospital's drug database.
 */
type DrugReference = { name: string; kind: string; use: string; match: RegExp; family?: RegExp; familyName?: string };

const penicillins = /penicillin|amoxicillin|ampicillin|piperacillin|nafcillin|oxacillin|dicloxacillin/i;
const opioids = /fentanyl|morphine|hydromorphone|codeine|oxycodone|opioid/i;

const drugReference: DrugReference[] = [
	{ name: "Penicillin", kind: "a beta-lactam antibiotic", use: "treats bacterial infections such as streptococcal infections, some skin and soft-tissue infections and syphilis. Its family includes amoxicillin, ampicillin and piperacillin.", match: /\bpenicillins?\b/i, family: penicillins, familyName: "penicillins" },
	{ name: "Piperacillin-tazobactam", kind: "a broad-spectrum penicillin with a beta-lactamase inhibitor", use: "covers many gram-negative bacteria, including Pseudomonas, and anaerobes; common empiric therapy for sepsis, pneumonia and intra-abdominal infection.", match: /piperacillin|pip.?tazo|zosyn/i, family: penicillins, familyName: "penicillins" },
	{ name: "Ampicillin-sulbactam", kind: "a penicillin with a beta-lactamase inhibitor", use: "treats skin, intra-abdominal and some respiratory infections, including aspiration pneumonia.", match: /ampicillin|unasyn/i, family: penicillins, familyName: "penicillins" },
	{ name: "Vancomycin", kind: "a glycopeptide antibiotic", use: "treats serious gram-positive infections, including MRSA. Dosing follows blood levels, and kidney function is watched.", match: /vancomycin|\bvanc\b/i },
	{ name: "Ceftriaxone", kind: "a third-generation cephalosporin antibiotic", use: "treats pneumonia, meningitis, urinary and other infections. It's a beta-lactam, a cousin of the penicillins.", match: /ceftriaxone|rocephin/i },
	{ name: "Meropenem", kind: "a carbapenem antibiotic", use: "is a very broad-spectrum antibiotic kept for serious or resistant infections.", match: /meropenem/i },
	{ name: "Aztreonam", kind: "a monobactam antibiotic", use: "covers gram-negative bacteria; it's often chosen when a patient has a penicillin allergy.", match: /aztreonam/i },
	{ name: "Azithromycin", kind: "a macrolide antibiotic", use: "is used for community-acquired pneumonia, covering atypical bacteria.", match: /azithromycin|zithromax/i },
	{ name: "Sulfa drugs", kind: "the sulfonamide antibiotics, e.g. trimethoprim-sulfamethoxazole", use: "treat urinary, skin and some opportunistic infections. A sulfa allergy is recorded against this class.", match: /\bsulfa\b|sulfonamide|sulfamethoxazole|bactrim/i, family: /sulfa|sulfonamide|sulfamethoxazole/i, familyName: "sulfa drugs" },
	{ name: "Norepinephrine", kind: "a vasopressor", use: "raises blood pressure in shock by tightening blood vessels; it's titrated to a MAP goal, usually 65 mmHg or more.", match: /norepinephrine|norepi|levophed|\blevo\b/i },
	{ name: "Vasopressin", kind: "a vasopressor hormone", use: "is often added to norepinephrine in septic shock to raise blood pressure.", match: /vasopressin|\bvaso\b/i },
	{ name: "Epinephrine", kind: "a catecholamine", use: "is used in cardiac arrest, anaphylaxis and as a vasopressor and inotrope in shock.", match: /(?<!nor)epinephrine|\bepi\b/i },
	{ name: "Dobutamine", kind: "an inotrope", use: "strengthens the heart's contraction when cardiac output is low, e.g. cardiogenic shock.", match: /dobutamine/i },
	{ name: "Heparin", kind: "an anticoagulant", use: "treats and prevents blood clots; an infusion is adjusted to blood tests (aPTT or anti-Xa).", match: /heparin/i },
	{ name: "Insulin", kind: "a hormone", use: "lowers blood glucose, by infusion in DKA or critical illness, or on a sliding scale.", match: /insulin/i },
	{ name: "Propofol", kind: "a sedative-hypnotic", use: "sedates ventilated patients; it can lower blood pressure, and triglycerides are watched on long infusions.", match: /propofol|diprivan/i },
	{ name: "Fentanyl", kind: "an opioid analgesic", use: "treats pain and helps sedation in ventilated patients.", match: /fentanyl/i, family: opioids, familyName: "opioids" },
	{ name: "Morphine", kind: "an opioid analgesic", use: "treats moderate to severe pain.", match: /morphine/i, family: opioids, familyName: "opioids" },
	{ name: "Codeine", kind: "an opioid analgesic and cough suppressant", use: "treats mild to moderate pain.", match: /codeine/i, family: opioids, familyName: "opioids" },
	{ name: "Pantoprazole", kind: "a proton pump inhibitor", use: "reduces stomach acid: stress-ulcer prophylaxis and GI bleeding.", match: /pantoprazole|protonix/i },
	{ name: "Amiodarone", kind: "an antiarrhythmic", use: "treats atrial fibrillation and ventricular arrhythmias.", match: /amiodarone/i },
	{ name: "Acetaminophen", kind: "an analgesic and antipyretic", use: "treats pain and fever.", match: /acetaminophen|paracetamol|tylenol/i },
];

/** The drug a question looks up, when it names no patient. */
const drugLookedUp = (question: string) =>
	namedPatients(question).length ? undefined : drugReference.find((drug) => drug.match.test(question));

/** A drug's reference summary, then who's on it (or a drug of its class) and who's allergic, across `scope`. */
function drugLookup(drug: DrugReference, scope: Patient[]): AskInterceptAnswer {
	const family = drug.family ?? drug.match;
	const meds = (patient: Patient) => [
		...(patient.record?.medications?.continuous ?? []).map((item) => ({ drug: item.drug, detail: item.pumpRate ?? item.orderedRate })),
		...(patient.record?.medications?.scheduled ?? []).map((item) => ({ drug: item.drug, detail: `${item.dose} ${item.route} ${item.frequency}` })),
		...(patient.record?.medications?.prn ?? []).map((item) => ({ drug: item.drug, detail: `${item.dose} ${item.route} as needed` })),
	];
	const onIt = scope.flatMap((patient) =>
		meds(patient)
			.filter((item) => family.test(item.drug))
			.map((item) => ({ patient, line: `${patientName(patient)}: ${item.drug}${item.detail ? `, ${item.detail}` : ""}` })),
	);
	const allergic = scope.flatMap((patient) =>
		(patient.record?.allergies ?? [])
			.filter((substance) => family.test(substance) || drug.match.test(substance))
			.map((substance) => {
				const detail = patient.record?.chart?.allergies?.find((allergy) => allergy.substance === substance);
				const reaction = detail?.reaction ? ` (${detail.reaction}${detail.severity ? `, ${detail.severity}` : ""})` : "";
				const alsoOn = onIt.some((item) => item.patient === patient) ? ", and is on one" : "";
				return `${patientName(patient)}: ${substance} allergy${reaction}${alsoOn}`;
			}),
	);
	const what = drug.familyName && drug.family ? `${drug.name} or another of the ${drug.familyName}` : drug.name;
	return {
		text: [
			`**${drug.name}** is ${drug.kind}. It ${drug.use}`,
			onIt.length ? `**On ${what} now:**\n${list(onIt.map((item) => item.line))}` : `No patient in your census is on ${what}.`,
			allergic.length ? `**Allergic:**\n${list(allergic)}` : `No patient in your census has an allergy recorded against it.`,
			"Reference information to find patients and context, not a recommendation; the prescriber decides.",
		].join("\n"),
		sources: ["Drug reference", "MAR", "Chart"],
	};
}

const outOfScope: AskInterceptAnswer = {
	text: "I can't recommend a treatment or make a diagnosis. I can bring up the data behind the decision, like a trend, the latest results or the sepsis criteria.",
};

/** Builds the answer from `patients` (set by `answerWith`). */
const answer: AskInterceptResponder = (input, context: AskInterceptContext) => {
	// A slash command: "/handoff Miller", or "/labs" for the patient on screen.
	const command = /^\/(\w+)\s*(.*)$/.exec(input.trim());
	if (command) {
		const [, name, rest] = command;
		const target = namedPatients(rest)[0] ?? (context.patientName ? patients.find((patient) => fullName(patient) === context.patientName) : undefined);
		if (name === "handoff") {
			// With no one named or open, the whole shift's handoff.
			return target ? handoffFor(target) : rest.trim() ? { text: "Which patient? Add a name after the command, like **/handoff Miller**, or open the patient first." } : shiftHandoff();
		}
		if (!commandQuestions[name]) return { text: `There's no **/${name}** command. Type **/** to see the commands.` };
		if (!target && name !== "changes") {
			return { text: `Which patient? Add a name after the command, like **/${name} Miller**, or open the patient first.` };
		}
		return answer(`${commandQuestions[name]} ${rest}`.trim(), target ? { ...context, patientName: fullName(target) } : context);
	}
	const question = input;
	if (asksForAdvice.test(question)) return outOfScope;
	if (isRulesQuestion(question)) return rulesFor(question);
	const lookedUp = drugLookedUp(question);
	if (lookedUp) return drugLookup(lookedUp, censusScope(question).scope);
	const named = namedPatients(question);
	const onScreen = context.patientName ? patients.filter((patient) => fullName(patient) === context.patientName) : [];
	const subjects = named.length ? named : /\b(everyone|all patients|census|unit|my patients|which patients|who)\b/i.test(question) ? [] : onScreen;
	const topic = topicOf(question, subjects.length > 0);

	if (subjects.length) {
		const answers = subjects.slice(0, 3).map((patient) => answerForPatient(patient, topic ?? "summary", question));
		// A summary opens with the patient's full name (Nov 1, 2026, user's call), so "/summarize William" says which
		// William; answers about several patients already open each with it.
		// Every answer about one patient ends with what to do next (Nov 3, 2026, user's call).
		const actions = overviewActions(subjects[0], question);
		if (answers.length === 1 && (topic ?? "summary") === "summary") {
			return { ...answers[0], text: `${patientName(subjects[0])}\n${answers[0].text}`, actions };
		}
		if (answers.length === 1) return { ...answers[0], actions };
		return {
			text: subjects
				.slice(0, 3)
				.map((patient, index) => `${patientName(patient)}\n${answers[index].text}`)
				.join("\n"),
			sources: unique(answers.flatMap((answer) => answer.sources ?? [])),
		};
	}

	const { scope, label } = censusScope(question);
	return answerForCensus(topic, question, scope, label);
};

/**
 * Answers from `data`, then puts the module's data back. An answer to a question about alerts (the "alerts" topic:
 * alert, alarm, concern, flag) turns on the chat's alert updates; any other question turns them off.
 */
/**
 * Each patient a list line starts with ("- **Miller, Sarah** …") gets their avatar, as on their card (Nov 10, 2026,
 * user's call); the colors come from the whole roster, as the pages give them.
 */
function withAvatars(reply: AskInterceptAnswer): AskInterceptAnswer {
	const named = new Set(
		[...`${reply.text}\n${reply.more ?? ""}`.matchAll(/^- \*\*([^*]+)\*\*/gm)].map((match) => match[1]),
	);
	if (!named.size) return reply;
	const tones = avatarTones(patients.map((patient) => patient.census));
	const avatars: NonNullable<AskInterceptAnswer["avatars"]> = {};
	for (const patient of patients) {
		const name = fullName(patient);
		if (!named.has(name)) continue;
		avatars[name] = {
			id: patient.census.id,
			photo: patient.census.photo,
			initials: patientInitials(patient.census),
			tone: tones.get(patient.census.id),
			detail: placeOf(patient),
		};
	}
	return Object.keys(avatars).length ? { ...reply, avatars } : reply;
}

function answerWith(data: Patient[], input: string, context: AskInterceptContext): AskInterceptAnswer {
	const previous = patients;
	patients = data;
	try {
		// Any question about alerts turns the updates on, how they work included (Oct 31, 2026, user's call).
		const aboutAlerts = isRulesQuestion(input)
			? /alert|alarm/i.test(input)
			: topicOf(input, Boolean(context.patientName)) === "alerts";
		return withAvatars({ ...answer(input, context), followAlerts: aboutAlerts });
	} finally {
		patients = previous;
	}
}

/** Answers from the sample as it starts: its alerts and monitor values. */
const sampleAskIntercept: AskInterceptResponder = (input, context) => answerWith(startingPatients, input, context);

/**
 * What changed between two sets of the feed's alerts, one line each: a new alert, a severity change, a status change
 * (acknowledged, escalated), a resolution. The clinician's own queue actions aren't in the feed, so they aren't repeated
 * back to them.
 */
function alertUpdateLines(before: TriageAlert[], after: TriageAlert[]) {
	const name = (patientId: string) => {
		const census = samplePatients.find((patient) => patient.id === patientId);
		return census ? `${census.lastName}, ${census.firstName}` : "A patient";
	};
	const statusWords = { active: "active again", acknowledged: "acknowledged", escalated: "escalated" } as const;
	return alertChanges(before, after).map((change) => {
		const { alert } = change;
		switch (change.kind) {
			case "new":
				return `**${severityWords[alert.severity]}** alert for **${name(alert.patientId)}**: ${alert.title}.`;
			case "raised":
			case "lowered":
				return `**${name(alert.patientId)}**: ${alert.title}, ${severityWords[change.from].toLowerCase()} to **${severityWords[alert.severity].toLowerCase()}**.`;
			case "status":
				return `**${name(alert.patientId)}**: ${alert.title}, **${statusWords[change.status]}**.`;
			case "resolved":
				return `**${name(alert.patientId)}**: ${alert.title}, resolved.`;
		}
	});
}

/**
 * Ask Intercept Live answering from what the page shows now (Oct 31, 2026, user's call: its answers and the cards must
 * match): `alerts` (the live feed's) with the clinician's queue actions applied, the monitors' live `patients`, and
 * `data`, the Census cards and records as they are now.
 * Returns the responder, the `onAlertAction` to give the page (which records those actions here too) and a `notice`
 * for the chat whenever the feed changes a patient's alert (user's call: the chat tells the user). Story-only.
 */
function useLiveAskIntercept(
	alerts: TriageAlert[],
	monitored: { id: string; vitals?: MonitorVitals }[],
	onAlertAction?: (alertId: string, action: TriageAlertAction) => void,
	data?: LiveData,
) {
	const { alerts: current, handleAlertAction } = useAddressedAlerts(alerts, onAlertAction);
	const vitals = Object.fromEntries(monitored.map((patient) => [patient.id, patient.vitals]));
	const askIntercept: AskInterceptResponder = (input, context) =>
		answerWith(joinPatients(current, vitals, data), input, context);

	// Each change in the feed's alerts becomes one notice; the first set (the page opening) doesn't.
	const [notice, setNotice] = React.useState<AskInterceptNotice>();
	const previous = React.useRef(alerts);
	const count = React.useRef(0);
	React.useEffect(() => {
		if (previous.current === alerts) return;
		const lines = alertUpdateLines(previous.current, alerts);
		previous.current = alerts;
		if (!lines.length) return;
		count.current += 1;
		setNotice({
			id: String(count.current),
			text: lines.length === 1 ? `Alert update: ${lines[0]}` : `Alert update:\n${list(lines)}`,
			sources: ["Alerts"],
		});
	}, [alerts]);

	return { askIntercept, onAlertAction: handleAlertAction, notice };
}

export { sampleAskIntercept, useLiveAskIntercept };
