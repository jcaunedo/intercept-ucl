import * as React from "react";
import { ArrowUpRightIcon, CalendarIcon, HistoryIcon, PlusIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/data-display/avatar";
import { Badge } from "@/components/data-display/badge";
import { ImagingRow } from "@/components/data-display/imaging-row";
import { SourceLabel } from "@/components/data-display/source-label";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { NoData } from "@/components/feedback/no-data";
import { Field, FieldGroup, FieldLabel } from "@/components/forms/field";
import { Input } from "@/components/forms/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/forms/select";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/overlays/dialog";
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/components/overlays/popover";
import { TagsPopover, type TagsPopoverDetails } from "@/components/overlays/tags-popover";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { useTableSort } from "@/lib/hooks/use-table-sort";
import { formatRelativeDate } from "@/lib/relative-date";
import { cn } from "@/lib/utils";

import {
	addFamilyContact,
	familyUpdateDeclineReasons,
	useAddedFamilyContacts,
	useFamilyUpdate,
	type FamilyUpdateState,
} from "../../family-update/family-update-store";
import { familyContactAvatar, familyRelationship, type FamilyContact } from "../../shared/family-contact";
import type { PatientPlanOfCareStatus } from "../activity";
import { formatWhen } from "../section-parts";

// The Chart tab (PRD Patient details — Chart; Intercept-Live `368:20876`, Dec 1, 2026): the slice of the hospital's
// record Intercept shows. The reason for admission, the problem list as a table, then a card per part of the history in
// the main column; safety and background (allergies, code status, precautions, home medications, functional baseline,
// immunizations, implanted devices) in a column a third as wide beside it. One line above the cards names the record
// and how fresh it is. Each card's "+" adds an entry for this session, marked as added in Intercept and never written to
// the record (PDP-OD-17 is open). The record's results and cultures are the Labs tab's (`labs-section.tsx`), which reads
// the same `PatientChart` defined here.

/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

/**
 * A problem's clinical status, as the record's problem list has it (FHIR Condition): `recurrence` is back after it
 * resolved, `relapse` back after a remission. Active, Recurrence and Relapse count as active.
 */
type ChartProblemStatus = "active" | "recurrence" | "relapse" | "inactive" | "remission" | "resolved";

type ChartProblem = {
	name: string;
	status: ChartProblemStatus;
	/** Acute: began with this illness. Chronic: the patient had it before. */
	type?: "acute" | "chronic";
	/** Preformatted, e.g. "Oct 26" or "2019". */
	onset?: string;
	/** Who added it to the problem list, e.g. "Laura Mitchell, MD". */
	notedBy?: string;
	/** When it was noted, then each change of clinical status, oldest first: behind the row's history button. */
	history?: { at: string; status: ChartProblemStatus; by?: string }[];
	/** How the plan of care rates it, when the plan has this problem (`chartWithRecord` matches it). */
	carePlan?: PatientPlanOfCareStatus;
	/** Added in Intercept this session, not in the record. */
	added?: boolean;
};

type ChartAllergy = {
	substance: string;
	reaction?: string;
	severity?: "mild" | "moderate" | "severe";
	added?: boolean;
};

/** An entry: its name, a line under it (`note`, e.g. a fall risk score) and a detail beside it or after a dot. */
type ChartHistoryItem = { name: string; note?: string; detail?: string; added?: boolean };

type ChartHomeMedication = {
	name: string;
	/** The amount, e.g. "18 mcg"; the whole instruction when it doesn't split ("2 puffs as needed"). */
	dose: string;
	/** Route and frequency, e.g. "Inhaled daily", "Oral at bedtime". */
	schedule?: string;
	/**
	 * What the hospital team decided at reconciliation: keep giving it, hold it for now, change the dose or drug, or stop
	 * it for good. Missing: not reconciled yet, which says so.
	 */
	inpatient?: "continued" | "held" | "changed" | "stopped";
	added?: boolean;
};

/** A condition in the medical history: when it was diagnosed ("2016", "Childhood"), its clinical details and its status. */
type ChartMedicalCondition = ChartHistoryItem & { diagnosed?: string; status?: ChartProblemStatus };

/** A procedure in the surgical history: its date ("2018", "Nov 29") and details ("Left thigh · This admission"). */
type ChartSurgicalProcedure = ChartHistoryItem & { date?: string };

/** A label and its value, e.g. Mobility: "Walks with a cane at home". */
type ChartFact = { label: string; value: string; added?: boolean };

/** Outside the hospital's reference range. Shown as a word and a letter, never color alone (PRD PDL-040). */
type ChartResultFlag = "high" | "low" | "critical";

type ChartResult = {
	name: string;
	value?: string;
	unit?: string;
	/** The hospital lab's reference range, preformatted ("3.5–5.1"). Never hard-coded (PRD PDL-040). */
	range?: string;
	flag?: ChartResultFlag;
	/**
	 * `preliminary`: a value the lab may still change, shown like a final one. `pending`: collected, not resulted.
	 * `corrected`: changed after it resulted; `original` keeps what was first reported. `cancelled`: not run, no value;
	 * `reason` says why. `none`: no result in the window, which reads "No result in 24 h" rather than looking normal.
	 */
	status?: "pending" | "resulted" | "preliminary" | "corrected" | "cancelled" | "none";
	resultedAt?: string;
	collectedAt?: string;
	/** The result before this one, with the lab's flag for it when it had one. */
	previous?: { value: string; at: string; flag?: ChartResultFlag };
	original?: string;
	reason?: string;
};

type ChartResultPanel = { name: string; results: ChartResult[] };

type ChartCulture = {
	specimen: string;
	collectedAt: string;
	status: "pending" | "no-growth" | "preliminary" | "final";
	/** The latest report in words, e.g. "No growth at 24 hours". */
	summary: string;
	organism?: string;
	susceptibilities?: { antibiotic: string; result: "S" | "I" | "R" }[];
	updatedAt?: string;
};

/** One part of a full report ("Technique", "Findings"), one line each ("Liver: Normal size, no lesion."). */
type ChartReportSection = { heading: string; lines: string[] };

type ChartImagingReport = {
	study: string;
	performedAt: string;
	status: "preliminary" | "final";
	/** The radiologist's conclusion; a numbered list keeps its line breaks ("1. …\n2. …"). */
	impression: string;
	findings: string;
	/**
	 * The full report's parts before the impression (Indication, Comparison, Technique, Findings…), as the record holds
	 * them. Without them the full report is `findings` alone.
	 */
	sections?: ChartReportSection[];
	/** The report's reads and addenda, oldest first ("Preliminary read", "Final read"), from the history icon. */
	history?: { label: string; at: string; by?: string }[];
	readBy?: string;
	added?: boolean;
};

/** The hospital's record of the patient, as Intercept receives it. */
type PatientChart = {
	/** The record it comes from, e.g. "Epic". The tab says "EMR" (`emrLabel`), as the Labs tab does. */
	source: string;
	updatedAt: string;
	/**
	 * Why the patient is in hospital, as the record's one-paragraph summary: who they are, what brought them in, what was
	 * done and what keeps them here, e.g. "81-year-old male admitted on Nov 28 following a mechanical fall at home…".
	 * Missing reads "No reason for admission recorded."
	 */
	admissionReason?: string;
	/** The stay in one line, over the summary: "Left hip fracture following a fall at home." */
	admissionHeadline?: string;
	/** When the stay began: "Admitted Nov 28", or "Arrived" in the emergency department. */
	admittedAt?: string;
	/** When the operation the stay is about was done: "Postoperative day 2" in place of the hospital day. */
	surgeryAt?: string;
	/** Seen in the emergency department, not admitted. */
	inEmergencyDepartment?: boolean;
	problems: ChartProblem[];
	/** An empty list is "No known allergies"; missing is "Allergies unknown", as the Patient Header says. */
	allergies?: ChartAllergy[];
	/** The code status and its order: when, who it was discussed with, and what it was before. Missing is "Code status unknown". */
	codeStatus?: { status: string; orderedAt?: string; discussedWith?: string; previous?: { status: string; until: string } };
	/** Precautions and isolation in place, from the active orders and the fall risk assessment. */
	precautions?: ChartHistoryItem[];
	/** Past and current conditions, for context: unlike the problem list, including what no longer needs managing. */
	medicalHistory: ChartMedicalCondition[];
	surgicalHistory: ChartSurgicalProcedure[];
	socialHistory: string[];
	/** "Father" with the condition as its detail. */
	familyHistory?: ChartHistoryItem[];
	/** How the patient managed before this illness: mobility, daily activities, medication management, cognition. */
	functionalBaseline?: ChartFact[];
	/**
	 * Where the baseline comes from: the nurse's assessment on admission (or in the emergency department), when and by
	 * whom, and the note that holds it ("View functional assessment").
	 */
	functionalAssessment?: { at: string; by?: string; organization?: string; setting: "admission" | "emergency"; noteId?: string };
	/** Vaccine and when it was given, or "Not this season". */
	immunizations?: { name: string; when: string; added?: boolean }[];
	/** What's implanted (a prosthesis, a stent, lens implants) and since when. */
	implantedDevices?: ChartHistoryItem[];
	/** The main condition's key facts, for whoever takes over: "Hip fracture" with weight bearing, hip precautions… */
	conditionSpecific?: { name: string; items: ChartFact[] };
	homeMedications: ChartHomeMedication[];
	panels: ChartResultPanel[];
	cultures: ChartCulture[];
	imaging: ChartImagingReport[];
};

/* -------------------------------------------------------------------------- */
/* What the rest of the record adds                                           */
/* -------------------------------------------------------------------------- */

/** The parts of the patient's record the chart draws on beyond its own data (a `PatientRecord` fits). */
type ChartRecordFacts = {
	codeStatus?: string;
	codeStatusOrder?: { orderedAt: string; discussedWith?: string; previous?: { status: string; at: string } };
	fallRisk?: { scale: string; score: number; risk: string; precautions: string[] };
	orders?: { active: { type: string; name: string; details: string; status: string }[] };
	planOfCare?: { items: { problem: string; status: PatientPlanOfCareStatus }[] };
};

/** Words too common in problem names to tell two problems apart. */
const commonWords = new Set(["acute", "chronic", "stage", "from", "with", "after", "disease", "moderate", "severe", "mild", "type", "left", "right", "the", "and", "on"]);

const significantWords = (text: string) =>
	text
		.toLowerCase()
		.normalize("NFKD")
		.split(/[^a-z0-9]+/)
		.filter((word) => word.length > 2 && !commonWords.has(word));

/** The plan of care's problem that a problem on the list is, by the words they share (most wins). */
function carePlanStatusFor(problem: string, items: { problem: string; status: PatientPlanOfCareStatus }[]) {
	const words = new Set(significantWords(problem));
	let best: { status: PatientPlanOfCareStatus; score: number } | undefined;
	for (const item of items) {
		const score = significantWords(item.problem).filter((word) => words.has(word)).length;
		if (score && (!best || score > best.score)) best = { status: item.status, score };
	}
	return best?.status;
}

/** "Nov 30": a date in the user's locale, without a time. */
const formatDay = (iso: string) => new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(iso));

/**
 * The chart with what the rest of the patient's record says, so the tab never contradicts it: the code status and its
 * order (the Patient Header's flag), precautions and isolation from the active orders and the fall risk assessment, and
 * each problem's status in the plan of care (the Care Plan tab's).
 */
function chartWithRecord(chart: PatientChart, record: ChartRecordFacts | undefined): PatientChart {
	if (!record) return chart;
	const active = (record.orders?.active ?? []).filter((order) => order.status !== "Discontinued");
	const order = record.codeStatusOrder;
	const codeStatus = record.codeStatus
		? {
				status: record.codeStatus,
				orderedAt: order?.orderedAt,
				discussedWith: order?.discussedWith,
				previous: order?.previous ? { status: order.previous.status, until: order.previous.at } : undefined,
			}
		: undefined;
	// A precaution is a nursing order that names one (isolation, fall, seizure, aspiration, latex, hip precautions).
	const precautionOrders = active.filter(
		(item) => item.type === "nursing" && !/^code status/i.test(item.name) && /precaution|isolation/i.test(`${item.name} ${item.details}`),
	);
	const fall = record.fallRisk;
	const fallItem = fall
		? { name: "Fall precautions", note: `${fall.scale} ${fall.score}, ${fall.risk.toLowerCase()}`, detail: fall.precautions.join(", ") || undefined }
		: undefined;
	const precautions = [
		...(fallItem ? [fallItem] : []),
		...precautionOrders
			.filter((item) => !(fallItem && /^fall precautions/i.test(item.name)))
			.map((item) => ({ name: item.name, detail: item.details || undefined })),
	];
	const planItems = record.planOfCare?.items ?? [];
	return {
		...chart,
		codeStatus: codeStatus ?? chart.codeStatus,
		precautions,
		problems: chart.problems.map((problem) =>
			problem.status === "resolved" ? problem : { ...problem, carePlan: carePlanStatusFor(problem.name, planItems) },
		),
	};
}

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

/** What the cards call the hospital's record: the EMR tab's name (Labs' cards too). */
const emrLabel = "EMR";

const severityLabels = { mild: "Mild", moderate: "Moderate", severe: "Severe" } as const;

const inpatientLabels = { continued: "Continued", held: "Held", changed: "Changed", stopped: "Stopped" } as const;

const problemStatusLabels: Record<ChartProblemStatus, string> = {
	active: "Active",
	recurrence: "Recurrence",
	relapse: "Relapse",
	inactive: "Inactive",
	remission: "Remission",
	resolved: "Resolved",
};

/** The order a Status column sorts in: what the team is treating now first. */
const statusOrder = Object.keys(problemStatusLabels) as ChartProblemStatus[];

const problemTypeLabels = { acute: "Acute", chronic: "Chronic" } as const;

const carePlanLabels: Record<PatientPlanOfCareStatus, string> = {
	progressing: "Progressing",
	"not-progressing": "Not progressing",
	met: "Met",
};

/** Active, Recurrence and Relapse: a problem the team is treating now. */
const isActiveProblem = (problem: Pick<ChartProblem, "status">) =>
	problem.status === "active" || problem.status === "recurrence" || problem.status === "relapse";

/** Whole calendar days from `iso` to today: 0 the same day. */
function calendarDaysSince(iso: string, now: number) {
	const start = new Date(iso);
	const today = new Date(now);
	return Math.round(
		(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) - Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / 86_400_000,
	);
}

/**
 * The Reason for admission card's line: "Admitted Nov 28 · Postoperative day 2", "Admitted today · Hospital day 1", or
 * "Arrived 9:40 AM · Emergency department". The admission day is hospital day 1; the day of the operation is day 0.
 */
function stayLine(chart: PatientChart, now: number | null) {
	if (!chart.admittedAt) return undefined;
	if (chart.inEmergencyDepartment) return `Arrived ${formatWhen(chart.admittedAt, now)} · Emergency department`;
	if (now === null) return `Admitted ${formatDay(chart.admittedAt)}`;
	const admittedToday = calendarDaysSince(chart.admittedAt, now) === 0;
	const day = chart.surgeryAt
		? `Postoperative day ${calendarDaysSince(chart.surgeryAt, now)}`
		: `Hospital day ${calendarDaysSince(chart.admittedAt, now) + 1}`;
	return `Admitted ${admittedToday ? "today" : formatDay(chart.admittedAt)} · ${day}`;
}

/**
 * The Functional baseline card's line: "Assessed on admission, Nov 28 · Kelly Ortiz, RN", or "Assessed in the emergency
 * department, 9:52 AM · …".
 */
function assessedLine(assessment: PatientChart["functionalAssessment"], now: number | null) {
	if (!assessment) return undefined;
	const where = assessment.setting === "emergency" ? `in the emergency department, ${formatWhen(assessment.at, now)}` : `on admission, ${formatDay(assessment.at)}`;
	return [`Assessed ${where}`, assessment.by].filter(Boolean).join(" · ");
}

/* -------------------------------------------------------------------------- */
/* Adding to the chart (this session only)                                    */
/* -------------------------------------------------------------------------- */

type AddField = { id: string; label: string; placeholder?: string; options?: string[]; required?: boolean };

/** Each card's "+": what it's called and what its form asks. */
const addForms = {
	problems: {
		noun: "problem",
		fields: [
			{ id: "name", label: "Problem", placeholder: "Pressure injury, sacrum", required: true },
			{ id: "type", label: "Type", options: ["Acute", "Chronic"] },
			{ id: "onset", label: "Onset", placeholder: "Today, or a year" },
			{ id: "status", label: "Clinical status", options: ["Active", "Recurrence", "Relapse", "Inactive", "Remission", "Resolved"] },
		],
	},
	medical: {
		noun: "medical history",
		fields: [
			{ id: "name", label: "Condition", placeholder: "Hypothyroidism", required: true },
			{ id: "diagnosed", label: "Diagnosed", placeholder: "2015" },
			{ id: "detail", label: "Clinical details", placeholder: "On levothyroxine" },
			{ id: "status", label: "Status", options: ["Active", "Resolved", "Remission"] },
		],
	},
	surgical: {
		noun: "surgical history",
		fields: [
			{ id: "name", label: "Procedure", placeholder: "Appendectomy", required: true },
			{ id: "date", label: "Date", placeholder: "1995" },
			{ id: "detail", label: "Details", placeholder: "Laparoscopic" },
		],
	},
	imaging: {
		noun: "report",
		fields: [
			{ id: "study", label: "Study", placeholder: "Echocardiogram, transthoracic", required: true },
			{ id: "impression", label: "Impression", placeholder: "EF 25%, no effusion", required: true },
		],
	},
	family: {
		noun: "family history",
		fields: [
			{ id: "name", label: "Relative", placeholder: "Mother", required: true },
			{ id: "detail", label: "Condition", placeholder: "Breast cancer", required: true },
			{ id: "age", label: "Age at onset", placeholder: "60" },
		],
	},
	social: {
		noun: "social history",
		fields: [
			{ id: "topic", label: "Topic", options: ["Tobacco", "Alcohol", "Living situation", "Support", "Mobility", "Occupation", "Language", "Coverage", "Advance directive", "Other"] },
			{ id: "name", label: "Details", placeholder: "Lives with her husband", required: true },
		],
	},
	condition: {
		noun: "information",
		fields: [
			{ id: "label", label: "Item", placeholder: "Weight bearing", required: true },
			{ id: "value", label: "Value", placeholder: "Non-weight bearing, right leg", required: true },
		],
	},
	allergies: {
		noun: "allergy",
		fields: [
			{ id: "substance", label: "Substance", placeholder: "Penicillin", required: true },
			{ id: "reaction", label: "Reaction", placeholder: "Hives" },
			{ id: "severity", label: "Severity", options: ["Mild", "Moderate", "Severe"] },
		],
	},
	code: {
		noun: "code status",
		fields: [
			{ id: "status", label: "Code status", options: ["Full code", "DNR", "DNR/DNI", "Comfort care only"], required: true },
			{ id: "detail", label: "Discussed with", placeholder: "Patient and his son" },
		],
	},
	precautions: {
		noun: "precaution",
		fields: [
			{ id: "name", label: "Precaution", placeholder: "Aspiration precautions", required: true },
			{ id: "detail", label: "Detail", placeholder: "Head of bed 30° or more" },
		],
	},
	home: {
		noun: "home medication",
		fields: [
			{ id: "name", label: "Medication", placeholder: "Metoprolol succinate", required: true },
			{ id: "dose", label: "Dose", placeholder: "25 mg", required: true },
			{ id: "schedule", label: "Route and frequency", placeholder: "Oral daily" },
			{ id: "decision", label: "In hospital", options: ["Continued", "Held", "Changed", "Stopped"] },
		],
	},
	baseline: {
		noun: "functional baseline",
		fields: [
			{ id: "label", label: "Area", placeholder: "Hearing", required: true },
			{ id: "value", label: "Baseline", placeholder: "Hearing aids, both ears", required: true },
		],
	},
	immunizations: {
		noun: "immunization",
		fields: [
			{ id: "name", label: "Vaccine", placeholder: "Influenza", required: true },
			{ id: "when", label: "When", placeholder: "Oct 2026", required: true },
		],
	},
	familyContact: {
		noun: "family contact",
		fields: [
			{ id: "name", label: "Name", placeholder: "Michael Hayes", required: true },
			{ id: "relationship", label: "Relationship", placeholder: "Son", required: true },
			{ id: "phone", label: "Mobile", placeholder: "(308) 555-0100", required: true },
			{ id: "language", label: "Preferred language", options: ["English", "Spanish", "Other"] },
		],
	},
	devices: {
		noun: "implanted device",
		fields: [
			{ id: "name", label: "Device", placeholder: "Pacemaker, dual chamber", required: true },
			{ id: "detail", label: "Since", placeholder: "2022, MRI conditional" },
		],
	},
} satisfies Record<string, { noun: string; fields: AddField[] }>;

type ChartCardKey = keyof typeof addForms;

type AddedEntries = Partial<Record<ChartCardKey, Record<string, string>[]>>;

// What was added in Intercept, by patient, for as long as the app is open: switching tabs or patients keeps it.
const sessionEntries = new Map<string, AddedEntries>();

/** The card's "+" form: its fields in a dialog, the entry joining the card on Add. */
function AddEntryDialog({
	cardKey,
	open,
	onOpenChange,
	onAdd,
}: {
	cardKey: ChartCardKey;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onAdd: (values: Record<string, string>) => void;
}) {
	const form = addForms[cardKey];
	const fields: AddField[] = form.fields;
	const [values, setValues] = React.useState<Record<string, string>>({});
	const [submitted, setSubmitted] = React.useState(false);
	const ids = React.useId();

	// Each opening starts afresh.
	React.useEffect(() => {
		if (!open) return;
		setValues({});
		setSubmitted(false);
	}, [open]);

	const missing = fields.filter((field) => field.required && !values[field.id]?.trim());
	const submit = (event: React.FormEvent) => {
		event.preventDefault();
		setSubmitted(true);
		if (missing.length) return;
		onAdd(Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()])));
		onOpenChange(false);
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className='w-[480px]'>
				<form onSubmit={submit} noValidate className='flex min-h-0 flex-col'>
					<DialogHeader>
						<DialogTitle>Add {form.noun}</DialogTitle>
						<DialogDescription>Added in Intercept for this session. It isn't sent to the EMR.</DialogDescription>
					</DialogHeader>
					<FieldGroup className='px-6'>
						{fields.map((field) => {
							const id = `${ids}-${field.id}`;
							const invalid = submitted && missing.includes(field);
							return (
								<Field key={field.id} data-invalid={invalid ? true : undefined}>
									<FieldLabel htmlFor={id}>{field.label}</FieldLabel>
									{field.options ? (
										<Select
											value={values[field.id] ?? ""}
											onValueChange={(value) => setValues((current) => ({ ...current, [field.id]: value }))}
										>
											<SelectTrigger id={id} aria-invalid={invalid ? true : undefined} className='w-full'>
												<SelectValue placeholder='Choose' />
											</SelectTrigger>
											<SelectContent>
												{field.options.map((option) => (
													<SelectItem key={option} value={option}>
														{option}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									) : (
										<Input
											id={id}
											value={values[field.id] ?? ""}
											onChange={(event) => setValues((current) => ({ ...current, [field.id]: event.target.value }))}
											placeholder={field.placeholder}
											autoComplete='off'
											aria-invalid={invalid ? true : undefined}
										/>
									)}
									{invalid ? <p className='text-sm text-destructive'>Add the {field.label.toLowerCase()}.</p> : null}
								</Field>
							);
						})}
					</FieldGroup>
					<DialogFooter>
						<DialogClose asChild>
							<Button type='button' variant='ghost'>
								Cancel
							</Button>
						</DialogClose>
						<Button type='submit'>Add</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

/** Marks an entry added in Intercept this session, so it's never taken for the record's. */
function AddedBadge() {
	return (
		<Badge variant='secondary' size='xs' className='shrink-0'>
			Added in Intercept
		</Badge>
	);
}

/* -------------------------------------------------------------------------- */
/* Cards                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * A card's "+" (Intercept-Live `368:20876`), which opens its Add dialog: 28px, a 14px icon and a 10px radius (Figma
 * `radius/button/sm`, the same 10px as `rounded-input`). UCL's Button has no 28px size, so `icon-sm` (32px) is resized
 * here (user's call). The Overview's Family contact card uses it too.
 */
function ChartAddButton({ label, onClick }: { label?: string; onClick: () => void }) {
	return (
		<Button variant='outline' size='icon-sm' aria-label={label} onClick={onClick} className='size-7 shrink-0 rounded-input'>
			<PlusIcon aria-hidden='true' className='size-3.5' />
		</Button>
	);
}

/**
 * One of the Chart's cards (Intercept-Live `368:20876`): an 18px bold title with its "+" on the right, an optional line
 * under it, then the content.
 */
function ChartCard({
	title,
	subtitle,
	compact = false,
	addLabel,
	onAdd,
	className,
	children,
}: {
	title: string;
	subtitle?: React.ReactNode;
	/** The side column's cards: 10px between the header, the rows and the link (the main column's 4px). */
	compact?: boolean;
	/** The "+" button's name, e.g. "Add allergy". */
	addLabel?: string;
	onAdd?: () => void;
	className?: string;
	children: React.ReactNode;
}) {
	const headingId = React.useId();
	return (
		<section
			aria-labelledby={headingId}
			className={cn(
				"flex min-w-0 flex-col rounded-card border border-border bg-background p-4 shadow-sm",
				// The side column's cards keep 10px between the header, the rows and the link; the others 4px.
				compact ? "gap-[10px]" : "gap-1",
				className,
			)}
		>
			{/* The line under the title is the same everywhere: 14px, 4px under it (user's call, Dec 1, 2026). */}
			<div className='flex flex-col gap-1'>
				<div className='flex items-start justify-between gap-3'>
					<h2 id={headingId} className='text-lg font-bold text-foreground'>
						{title}
					</h2>
					{onAdd ? <ChartAddButton label={addLabel} onClick={onAdd} /> : null}
				</div>
				{subtitle ? <div className='text-sm text-foreground'>{subtitle}</div> : null}
			</div>
			{children}
		</section>
	);
}

/**
 * A card's rows in two columns (Home medications, Functional baseline; Intercept-Live `367:20620`, `370:20921`): a rule
 * above the list and under each row, the first column 215px, the second the rest, 4px apart. Figma's rules sit inside its
 * rows; here they add to the box, so the padding gives up their 1px.
 */
function RowList({ children }: { children: React.ReactNode }) {
	return <ul className='flex flex-col border-t border-border text-sm text-foreground'>{children}</ul>;
}

function Row({ first, second }: { first: React.ReactNode; second: React.ReactNode }) {
	return (
		<li className='flex items-center gap-1 border-b border-border pt-2 pb-[7px] first:pt-[7px]'>
			<div className='flex w-[215px] max-w-[50%] shrink-0 flex-col'>{first}</div>
			<div className='min-w-0 flex-1'>{second}</div>
		</li>
	);
}

/**
 * A card's link to where the rest lives (the Medications tab, the assessment's note): link-colored text with ↗, as
 * Figma draws it, no button chrome; underlined on hover.
 */
function TextLink({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
	return (
		<button
			type='button'
			onClick={onClick}
			className='group/link flex h-6 cursor-pointer items-center gap-1 self-start rounded-sm text-sm font-medium text-link outline-none focus-visible:ring-2 focus-visible:ring-ring'
		>
			<span className='group-hover/link:underline'>{children}</span>
			<ArrowUpRightIcon aria-hidden='true' className='size-4 shrink-0' />
		</button>
	);
}



/**
 * What the condition's flag opens: the problem it's about, with the problem list's columns, from the record. That's the
 * first problem whose name has the condition's ("Pneumonia" in "Community-acquired pneumonia, right lower lobe"), else
 * the stay's main problem, the first active one (Urosepsis, Colostomy, a hip fracture recorded as "femoral neck").
 */
function conditionDetails(condition: string, problems: ChartProblem[], source: string, updatedAt?: string): TagsPopoverDetails {
	const name = condition.toLowerCase();
	const problem = problems.find((entry) => entry.name.toLowerCase().includes(name)) ?? problems.find(isActiveProblem);
	const record = { source: `${emrLabel} (${source}) · Problem list`, updatedAt };
	if (!problem) return { description: "Not on the problem list.", ...record };
	return {
		description: problem.name,
		items: [
			{ label: "Type", value: problem.type ? problemTypeLabels[problem.type] : "Not recorded" },
			{ label: "Onset", value: problem.onset ?? "Not recorded" },
			{ label: "Clinical status", value: problemStatusLabels[problem.status] },
			{ label: "Care plan", value: problem.carePlan ? carePlanLabels[problem.carePlan] : "None" },
		],
		...record,
	};
}

/* -------------------------------------------------------------------------- */
/* Problem list                                                               */
/* -------------------------------------------------------------------------- */

const ruled = "border-l border-border";

// The problem list's grid, which the history tables share (user's calls: Problem a little wider; the other four "all
// the same size"): Problem 300px, then Clinical status, Onset, Type and Care plan sharing the rest equally. The status is
// second and the date third in every table of the Chart, so both read down one line (PRD Chart).
// The four need 127px each, "Clinical status" with its sort icon, so in a card too narrow for both it's Problem that
// gives way, down to 152px: its names wrap. `cqw`, not a percentage: a fixed table ignores a calc() with one.
const problemWidth = "w-[clamp(9.5rem,calc(100cqw-31.75rem),18.75rem)]";

/** The Chart's tables: the problem list's grid, sized by the card it's in. */
function ChartTable({ children }: { children: React.ReactNode }) {
	return (
		<div className='@container'>
			<Table size='sm' className='min-w-[41.25rem] table-fixed [--table-head-h:2.125rem] [--table-head-py:0]'>
				{children}
			</Table>
		</div>
	);
}


/** The row's history button: when the problem was noted and each change of its clinical status, in a popover. */
function ProblemHistory({ problem, now }: { problem: ChartProblem; now: number | null }) {
	const history = problem.history ?? [];
	return (
		<Popover>
			{/* An icon, as Figma draws it (user's call): no button chrome, subtle until hovered. Still a focusable trigger. */}
			<PopoverTrigger
				aria-label={`History of ${problem.name}`}
				className='shrink-0 cursor-pointer rounded-sm text-icon-subtle transition-colors duration-160 outline-none hover:text-foreground focus-visible:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:text-foreground motion-reduce:transition-none'
			>
				<HistoryIcon aria-hidden='true' className='size-4' />
			</PopoverTrigger>
			{/* Above the icon, running right over the Type column, so it never covers the problem's name (user's call). */}
			<PopoverContent side='top' align='start' className='w-80'>
				<PopoverHeader>
					<PopoverTitle>{problem.name}</PopoverTitle>
				</PopoverHeader>
				{history.length ? (
					<ol className='mt-3 flex flex-col gap-2'>
						{history.map((entry, index) => (
							<li key={`${entry.at}-${index}`} className='flex flex-col'>
								<span className='text-sm font-medium text-foreground'>{index === 0 ? "Noted" : problemStatusLabels[entry.status]}</span>
								<span className='text-xs text-muted-foreground'>
									{[formatWhen(entry.at, now), entry.by].filter(Boolean).join(" · ")}
								</span>
							</li>
						))}
					</ol>
				) : (
					<p className='mt-3 text-sm text-muted-foreground'>
						{problem.added
							? "Added in Intercept this session."
							: `${problem.onset ? `Since ${problem.onset}. ` : ""}No changes recorded.`}
					</p>
				)}
			</PopoverContent>
		</Popover>
	);
}

/**
 * What a date on the chart sorts by, as the record writes it: "2016", "Oct 26" (within the last year), "Today". One from
 * the patient's early years ("Childhood", "Age 12") comes before any year; one that can't be read is last.
 */
function chartDateKey(text: string | undefined, now: number | null) {
	if (!text) return undefined;
	if (/^(childhood|age )/i.test(text)) return Number.NEGATIVE_INFINITY;
	const today = now ?? Date.now();
	if (/^today$/i.test(text)) return today;
	if (/^\d{4}$/.test(text)) return new Date(Number(text), 0).getTime();
	if (/\d{4}/.test(text)) return Date.parse(text) || undefined;
	const year = new Date(today).getFullYear();
	const at = Date.parse(`${text} ${year}`);
	if (Number.isNaN(at)) return undefined;
	return at > today ? Date.parse(`${text} ${year - 1}`) : at;
}

/** The problem list as a table (Intercept-Live `365:10605`): active problems first, then the rest. */
function ProblemTable({ problems, now }: { problems: ChartProblem[]; now: number | null }) {
	const { sortHead, sortRows } = useTableSort<"name" | "status" | "onset" | "type" | "carePlan">({ first: { onset: "descending" } });
	const ordered = sortRows([...problems.filter(isActiveProblem), ...problems.filter((problem) => !isActiveProblem(problem))], {
		name: (problem) => problem.name,
		status: (problem) => statusOrder.indexOf(problem.status),
		onset: (problem) => chartDateKey(problem.onset, now),
		type: (problem) => problem.type,
		carePlan: (problem) => problem.carePlan && carePlanLabels[problem.carePlan],
	});
	return (
		<ChartTable>
			<TableHeader variant='flat'>
				<TableRow className='hover:bg-transparent'>
					<TableSortHead scope='col' className={cn(problemWidth, "font-medium")} {...sortHead("name")}>
						Problem
					</TableSortHead>
					{/* 4px after the icon, not the cells' 12: the longest heading fits its 127px. */}
					<TableSortHead scope='col' className={cn("pr-1 font-medium", ruled)} {...sortHead("status")}>
						Clinical status
					</TableSortHead>
					<TableSortHead scope='col' className={cn("font-medium", ruled)} {...sortHead("onset")}>
						Onset
					</TableSortHead>
					<TableSortHead scope='col' className={cn("font-medium", ruled)} {...sortHead("type")}>
						Type
					</TableSortHead>
					<TableSortHead scope='col' className={cn("font-medium", ruled)} {...sortHead("carePlan")}>
						Care plan
					</TableSortHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{ordered.map((problem, index) => {
					const inactive = !isActiveProblem(problem);
					return (
						<TableRow key={`${problem.name}-${index}`} className={cn("hover:bg-transparent", inactive && "text-muted-foreground")}>
							<TableCell className='whitespace-normal'>
								{/* A long name wraps rather than cutting off: the row grows. 16px to the history icon (user's call). */}
								<span className='flex items-center justify-between gap-4'>
									<span className='flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1'>
										<span className={cn(inactive && "font-medium")}>{problem.name}</span>
										{problem.added ? <AddedBadge /> : null}
									</span>
									<ProblemHistory problem={problem} now={now} />
								</span>
							</TableCell>
							<TableCell className={ruled}>{problemStatusLabels[problem.status]}</TableCell>
							<TableCell className={ruled}>{problem.onset ?? "--"}</TableCell>
							<TableCell className={cn("font-medium", ruled)}>{problem.type ? problemTypeLabels[problem.type] : "--"}</TableCell>
							<TableCell className={ruled}>{problem.carePlan ? carePlanLabels[problem.carePlan] : "--"}</TableCell>
						</TableRow>
					);
				})}
			</TableBody>
		</ChartTable>
	);
}

/** A row of a history table: a condition, a procedure, a relative's condition, a report, a social history topic. */
type HistoryRow = { name: string; date?: string; detail?: string; status?: ChartProblemStatus; added?: boolean };

/**
 * The Chart's tables (the medical, surgical and family history, imaging reports, social history, condition-specific
 * information), on the problem list's grid: the name spans its Problem and Clinical status columns, the date its Onset, the
 * details its Type and Care plan. A status, right after the name, sits under Clinical status, so nothing else moves. Without a date
 * column the details take its place too. So the rules line up between the cards at every width (user's call: "align
 * Clinical details"); a calc() width with a percentage is ignored in a fixed table, hence the colgroup. "—" where the
 * record has nothing.
 */
function HistoryTable({
	rows,
	columns,
	now,
}: {
	rows: HistoryRow[];
	/** The headings; leave out `date` for a table without one, `status` for one without a status column. */
	columns: { name: string; date?: string; detail: string; status?: string };
	/** To read the dates' years by, for a table with dates; without it they're ages, and sort from the youngest. */
	now?: number | null;
}) {
	const { sortHead, sortRows } = useTableSort<"name" | "status" | "date" | "detail">({
		first: { date: now === undefined ? "ascending" : "descending" },
	});
	const sorted = sortRows(rows, {
		name: (row) => row.name,
		status: (row) => row.status && statusOrder.indexOf(row.status),
		date: (row) => (now === undefined ? row.date && Number(row.date) : chartDateKey(row.date, now)),
		detail: (row) => row.detail,
	});
	const nameSpan = columns.status ? 1 : 2;
	const detailSpan = columns.date ? 2 : 3;

	return (
		<ChartTable>
			<colgroup>
				<col className={problemWidth} />
				<col />
				<col />
				<col />
				<col />
			</colgroup>
			<TableHeader variant='flat'>
				<TableRow className='hover:bg-transparent'>
					<TableSortHead scope='col' colSpan={nameSpan} className='font-medium' {...sortHead("name")}>
						{columns.name}
					</TableSortHead>
					{columns.status ? (
						<TableSortHead scope='col' className={cn("font-medium", ruled)} {...sortHead("status")}>
							{columns.status}
						</TableSortHead>
					) : null}
					{columns.date ? (
						<TableSortHead scope='col' className={cn("font-medium", ruled)} {...sortHead("date")}>
							{columns.date}
						</TableSortHead>
					) : null}
					<TableSortHead scope='col' colSpan={detailSpan} className={cn("font-medium", ruled)} {...sortHead("detail")}>
						{columns.detail}
					</TableSortHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{sorted.map((row, index) => (
					<TableRow key={index} className='hover:bg-transparent'>
						<TableCell colSpan={nameSpan} className='whitespace-normal'>
							<span className='flex flex-wrap items-center gap-x-2 gap-y-1'>
								{row.name}
								{row.added ? <AddedBadge /> : null}
							</span>
						</TableCell>
						{columns.status ? <TableCell className={ruled}>{row.status ? problemStatusLabels[row.status] : "—"}</TableCell> : null}
						{columns.date ? <TableCell className={cn("whitespace-normal", ruled)}>{row.date ?? "—"}</TableCell> : null}
						<TableCell colSpan={detailSpan} className={cn("whitespace-normal", ruled)}>
							{row.detail ?? "—"}
						</TableCell>
					</TableRow>
				))}
			</TableBody>
		</ChartTable>
	);
}

/** Whether any row of a history needs the Status column: one that isn't active (resolved, in remission). */
const needsStatus = (rows: { status?: ChartProblemStatus }[]) => rows.some((row) => row.status && !isActiveProblem({ status: row.status }));

/** "Father · type 2 diabetes, stroke at 74" as rows: one per condition, its age at onset ("stroke at 74") apart. */
function familyRows(items: ChartHistoryItem[]): HistoryRow[] {
	return items.flatMap((item) =>
		(item.detail ?? "").split(", ").filter(Boolean).map((condition, index) => {
			const age = condition.match(/ at (\d+)$/)?.[1];
			const text = condition.replace(/ at \d+$/, "");
			return {
				name: item.name,
				date: age,
				detail: text.charAt(0).toUpperCase() + text.slice(1),
				added: item.added && index === 0,
			};
		}),
	);
}

/** Social history topics, in the order they show: what each line of the record is about. */
const socialTopics: [topic: string, pattern: RegExp][] = [
	["Tobacco", /smok|vap|pack-years|tobacco/i],
	["Alcohol", /alcohol|drink|beer|wine/i],
	["Living situation", /lives|married|widowed|alone|ranch|farm/i],
	["Support", /proxy|daughter|son |husband|wife|visits/i],
	["Mobility", /walks|cane|walker/i],
	["Occupation", /retired|works|teacher|librarian|cook|clerk|rancher|farmer|dispatcher|machinist|electrician|accountant|foreman|bank|postal|store/i],
	["Language", /spanish|interpreter|language/i],
	["Coverage", /medicaid|medicare|uninsured|insur|afford|coverage/i],
	["Advance directive", /advance directive|polst/i],
];

// The order lines are matched in, which isn't the order they show: an occupation first ("Retired rancher" isn't where
// he lives), then the specific topics before where and with whom the patient lives.
const socialMatchOrder = ["Tobacco", "Alcohol", "Occupation", "Language", "Coverage", "Advance directive", "Mobility", "Living situation", "Support"];

/** The social history's lines grouped by topic, each topic one row ("Living situation": "Lives with his wife; …"). */
function socialRows(items: ChartHistoryItem[]): HistoryRow[] {
	const groups = new Map<string, ChartHistoryItem[]>();
	for (const item of items) {
		const topic =
			item.detail || (socialMatchOrder.find((name) => socialTopics.find(([topic]) => topic === name)?.[1].test(item.name)) ?? "Other");
		groups.set(topic, [...(groups.get(topic) ?? []), item]);
	}
	const order = [...socialTopics.map(([topic]) => topic), "Other"];
	return [...groups.entries()]
		.sort(([a], [b]) => (order.indexOf(a) === -1 ? 99 : order.indexOf(a)) - (order.indexOf(b) === -1 ? 99 : order.indexOf(b)))
		.map(([topic, lines]) => ({ name: topic, detail: lines.map((line) => line.name).join("; "), added: lines.some((line) => line.added) }));
}

/* -------------------------------------------------------------------------- */
/* Imaging                                                                    */
/* -------------------------------------------------------------------------- */

/** A report's parts for its row: as the record holds them, or its findings alone. */
const reportParts = (report: ChartImagingReport) =>
	report.sections?.length ? report.sections : report.findings ? [{ heading: "Findings", lines: [report.findings] }] : [];

/**
 * The imaging and diagnostic reports, one `ImagingRow` each (intercept.ds `imaging-row`), on the problem list's grid:
 * Study under Problem, Status under Clinical status, Date under Onset and the rest.
 */
function ImagingTable({ reports, now }: { reports: ChartImagingReport[]; now: number | null }) {
	const { sortHead, sortRows } = useTableSort<"study" | "status" | "date">({ first: { date: "descending" } });
	const sorted = sortRows(reports, {
		study: (report) => report.study,
		// A preliminary read can still change, so it's first, as in Labs.
		status: (report) => (report.status === "final" ? 1 : 0),
		date: (report) => Date.parse(report.performedAt),
	});
	return (
		<ChartTable>
			<colgroup>
				<col className={problemWidth} />
				<col />
				<col />
				<col />
				<col />
			</colgroup>
			<TableHeader variant='flat'>
				<TableRow className='hover:bg-transparent'>
					<TableSortHead scope='col' className='font-medium' {...sortHead("study")}>
						Study
					</TableSortHead>
					<TableSortHead scope='col' className={cn("font-medium", ruled)} {...sortHead("status")}>
						Status
					</TableSortHead>
					<TableSortHead scope='col' colSpan={3} className={cn("font-medium", ruled)} {...sortHead("date")}>
						Date
					</TableSortHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{sorted.map((report) => (
					<ImagingRow
						key={`${report.study}-${report.performedAt}`}
						spans={{ study: 1, status: 1, date: 3 }}
						study={report.study}
						marker={report.added ? <AddedBadge /> : undefined}
						date={formatWhen(report.performedAt, now)}
						status={report.status === "final" ? "Final" : "Preliminary"}
						impression={report.impression}
						readBy={report.readBy}
						parts={reportParts(report)}
						history={report.history?.map((entry) => ({ label: entry.label, when: formatWhen(entry.at, now), by: entry.by }))}
					/>
				))}
			</TableBody>
		</ChartTable>
	);
}

/* -------------------------------------------------------------------------- */
/* Family contact                                                             */
/* -------------------------------------------------------------------------- */

/**
 * The Family contact card's data, on the Overview and the Chart (PRD Family update FAM-011): the family contacts on
 * the hospital's record, the hospital, and what opens the family update panel.
 */
type FamilyContactSource = {
	/** The family contacts on the hospital's record, the designated one first; none says there's none on record. */
	contacts?: FamilyContact[];
	/** The hospital whose record holds it. */
	hospital: string;
	/** Opens the page's Family update panel (Create › Update family). */
	onUpdate?: () => void;
};

type ListedFamilyContact = FamilyContact & { added: boolean };

/**
 * A family contact's avatar on the Family contact cards (FAM-011) and in the family update's To (FAM-030): their photo
 * when the record has one, else initials. `family` is all the patient's contacts, even where only some show: each one's
 * color is dealt among them, so no two look alike.
 */
function FamilyContactAvatar({
	contact,
	family,
	...props
}: { contact: FamilyContact; family: FamilyContact[] } & React.ComponentProps<typeof Avatar>) {
	const { initials, tone } = familyContactAvatar(contact, family);
	return (
		<Avatar size='sm' aria-hidden='true' {...props}>
			{contact.photo ? <AvatarImage src={contact.photo} alt='' /> : null}
			<AvatarFallback tone={tone}>{initials}</AvatarFallback>
		</Avatar>
	);
}

const familyTime = (at: number) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** Where the latest family update stands: "None sent yet", "Being drafted", "Sent 2:14 PM · Opened 2:20 PM"… */
function familyLastUpdate(update: FamilyUpdateState | undefined) {
	if (update === undefined) return "None sent yet";
	if (update.status === "sent")
		return `Sent ${familyTime(update.at)} · ${update.openedAt ? `Opened ${familyTime(update.openedAt)}` : "Not opened yet"}`;
	if (update.status === "not-sent") return `Not sent ${familyTime(update.at)} · ${familyUpdateDeclineReasons[update.reason]}`;
	return "Being drafted";
}

/**
 * The Family contact card's content, the same wherever it shows: the record's contacts first, then those added in
 * Intercept this session (marked), and where the latest update stands. An update can go to any of them (FAM-011), so
 * its status and Update family show once there's one.
 */
function useFamilyContacts(patientId: string, source: FamilyContactSource) {
	const added = useAddedFamilyContacts(patientId);
	const update = useFamilyUpdate(patientId);
	const contacts: ListedFamilyContact[] = [
		...(source.contacts ?? []).map((contact) => ({ ...contact, added: false })),
		...added.map((contact) => ({ ...contact, added: true })),
	];
	return {
		contacts,
		lastUpdate: contacts.length ? familyLastUpdate(update) : undefined,
		onUpdate: contacts.length ? source.onUpdate : undefined,
		noContact: `No family contact on record. Add one to send updates.`,
	};
}

/** Adds a contact from the "+" dialog's values. */
const addFamilyContactFrom = (patientId: string, values: Record<string, string>) =>
	addFamilyContact(patientId, { name: values.name, relationship: values.relationship.toLowerCase(), phone: values.phone, language: values.language ?? "" });

/** The Chart's Family contact card, in the side column after Code status. */
function ChartFamilyContactCard({ patientId, source, onAdd }: { patientId: string; source: FamilyContactSource; onAdd: () => void }) {
	const { contacts, lastUpdate, onUpdate, noContact } = useFamilyContacts(patientId, source);
	return (
		<ChartCard title='Family contact' compact addLabel='Add family contact' onAdd={onAdd}>
			{contacts.length ? (
				<RowList>
					{contacts.map((contact, index) => (
						<Row
							key={`${contact.name}-${index}`}
							first={
								<span className='flex min-w-0 items-center gap-3'>
									<FamilyContactAvatar contact={contact} family={contacts} />
									<span className='flex min-w-0 flex-col'>
										<span className='flex flex-wrap items-center gap-2 font-semibold'>
											{contact.name}
											{contact.added ? <AddedBadge /> : null}
										</span>
										<span className='text-muted-foreground'>{familyRelationship(contact)}</span>
									</span>
								</span>
							}
							second={
								<span className='flex flex-col'>
									<span>{contact.phone}</span>
									{contact.language ? <span className='text-muted-foreground'>{contact.language}</span> : null}
								</span>
							}
						/>
					))}
				</RowList>
			) : (
				<NoData>{noContact}</NoData>
			)}
			{lastUpdate ? (
				<p className='text-sm text-foreground'>
					<span className='text-muted-foreground'>Last update: </span>
					{lastUpdate}
				</p>
			) : null}
			{onUpdate ? <TextLink onClick={onUpdate}>Update family</TextLink> : null}
		</ChartCard>
	);
}

/* -------------------------------------------------------------------------- */
/* ChartSection                                                               */
/* -------------------------------------------------------------------------- */

type ChartSectionProps = {
	chart: PatientChart;
	/** Whose chart it is: what's added in Intercept stays with the patient for the session. */
	patientId?: string;
	/** Opens the note the patient was admitted with (the "…" menu's Admission note). Without it, no link. */
	onOpenAdmissionNote?: () => void;
	/** Opens the Medications tab, from the Home medications card's "View all medications". Without it, no link. */
	onShowMedications?: () => void;
	/** Opens a note on the Notes tab: the Functional baseline card's "View functional assessment". Without it, no link. */
	onOpenNote?: (noteId: string) => void;
	/** Opens the Orders tab: Code status's and Precautions' "View orders", where both are ordered. Without it, no link. */
	onShowOrders?: () => void;
	/** Opens the EMR tab, the hospital's whole record: Medical history's "View full history". Without it, no link. */
	onShowRecord?: () => void;
	/** The patient's family contact (PRD Family update FAM-011): without it, no Family contact card. */
	familyContact?: FamilyContactSource;
};

/**
 * The Chart tab: the hospital's record beyond the labs. The reason for admission, the problem list and the history in
 * the main column; allergies, code status, precautions, home medications, functional baseline, immunizations and
 * implanted devices in a column half as wide beside it on a wide canvas (after them on a narrow one).
 */
function ChartSection({
	chart,
	patientId,
	onOpenAdmissionNote,
	onShowMedications,
	onOpenNote,
	onShowOrders,
	onShowRecord,
	familyContact,
}: ChartSectionProps) {
	const now = useCurrentMinute();
	const [added, setAdded] = React.useState<AddedEntries>(() => (patientId ? (sessionEntries.get(patientId) ?? {}) : {}));
	const [adding, setAdding] = React.useState<ChartCardKey | null>(null);
	// The form last opened, kept while the dialog closes so it doesn't change under its exit animation.
	const [formKey, setFormKey] = React.useState<ChartCardKey>("problems");

	React.useEffect(() => {
		setAdded(patientId ? (sessionEntries.get(patientId) ?? {}) : {});
	}, [patientId]);

	const add = (key: ChartCardKey, values: Record<string, string>) => {
		// A family contact is shared with the Overview's card, so it lives in the family update's store.
		if (key === "familyContact") {
			if (patientId) addFamilyContactFrom(patientId, values);
			return;
		}
		setAdded((current) => {
			const next = { ...current, [key]: [...(current[key] ?? []), values] };
			if (patientId) sessionEntries.set(patientId, next);
			return next;
		});
	};
	const entries = (key: ChartCardKey) => added[key] ?? [];
	const addProps = (key: ChartCardKey) => ({
		addLabel: `Add ${addForms[key].noun}`,
		onAdd: () => {
			setFormKey(key);
			setAdding(key);
		},
	});

	const problems: ChartProblem[] = [
		...chart.problems,
		...entries("problems").map((values) => {
			const status = (values.status?.toLowerCase() || "active") as ChartProblemStatus;
			return {
				name: values.name,
				status,
				type: values.type ? (values.type.toLowerCase() as "acute" | "chronic") : undefined,
				onset: values.onset || undefined,
				added: true,
			};
		}),
	];
	const activeCount = problems.filter(isActiveProblem).length;
	const withCarePlan = problems.filter((problem) => isActiveProblem(problem) && problem.carePlan).length;
	const historyItems = (key: ChartCardKey, record: ChartHistoryItem[]): ChartHistoryItem[] => [
		...record,
		...entries(key).map((values) => ({ name: values.name, detail: values.detail || undefined, added: true })),
	];
	const facts = (key: ChartCardKey, record: ChartFact[]) => [
		...record,
		...entries(key).map((values) => ({ label: values.label, value: values.value, added: true })),
	];
	const allergies: ChartAllergy[] | undefined =
		chart.allergies || entries("allergies").length
			? [
					...(chart.allergies ?? []),
					...entries("allergies").map((values) => ({
						substance: values.substance,
						reaction: values.reaction || undefined,
						severity: values.severity ? (values.severity.toLowerCase() as ChartAllergy["severity"]) : undefined,
						added: true,
					})),
				]
			: undefined;
	// The newest first: a code status added in Intercept is the current one, the record's then reads "In the EMR".
	const codeStatuses = [
		...entries("code")
			.map((values) => ({ status: values.status, discussedWith: values.detail || undefined, added: true }))
			.reverse(),
		...(chart.codeStatus ? [{ ...chart.codeStatus, added: false }] : []),
	];
	const precautions = historyItems("precautions", chart.precautions ?? []);
	const family: ChartHistoryItem[] = [
		...(chart.familyHistory ?? []),
		...entries("family").map((values) => ({
			name: values.name,
			detail: values.age ? `${values.detail} at ${values.age}` : values.detail,
			added: true,
		})),
	];
	const conditionFacts = facts("condition", chart.conditionSpecific?.items ?? []);
	const surgical: ChartSurgicalProcedure[] = [
		...chart.surgicalHistory,
		...entries("surgical").map((values) => ({
			name: values.name,
			date: values.date || undefined,
			detail: values.detail || undefined,
			added: true,
		})),
	];
	const medical: ChartMedicalCondition[] = [
		...chart.medicalHistory,
		...entries("medical").map((values) => ({
			name: values.name,
			diagnosed: values.diagnosed || undefined,
			detail: values.detail || undefined,
			status: values.status ? (values.status.toLowerCase() as ChartProblemStatus) : undefined,
			added: true,
		})),
	];
	const devices = historyItems("devices", chart.implantedDevices ?? []);
	const count = (n: number, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : undefined);
	const homeMedications: ChartHomeMedication[] = [
		...chart.homeMedications,
		...entries("home").map((values) => ({
			name: values.name,
			dose: values.dose,
			schedule: values.schedule || undefined,
			inpatient: values.decision ? (values.decision.toLowerCase() as ChartHomeMedication["inpatient"]) : undefined,
			added: true,
		})),
	];
	const imaging: ChartImagingReport[] = [
		...entries("imaging")
			.map((values) => ({
				study: values.study,
				impression: values.impression,
				findings: "",
				performedAt: new Date().toISOString(),
				status: "preliminary" as const,
				added: true,
			}))
			.reverse(),
		...chart.imaging,
	];
	const immunizations = [
		...(chart.immunizations ?? []),
		...entries("immunizations").map((values) => ({ name: values.name, when: values.when, added: true })),
	];
	const social: ChartHistoryItem[] = [
		...chart.socialHistory.map((name) => ({ name })),
		// An added line keeps the topic it was given (its `detail`), else it's sorted like the record's.
		...entries("social").map((values) => ({ name: values.name, detail: values.topic || undefined, added: true })),
	];
	const baseline = facts("baseline", chart.functionalBaseline ?? []);
	const stay = stayLine(chart, now);
	const updated = now === null ? undefined : formatRelativeDate(chart.updatedAt, now).label.toLowerCase();

	return (
		<div className='@container flex flex-col gap-4'>
			<div className='grid gap-6 @min-[64rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]'>
				<div className='flex min-w-0 flex-col gap-4'>
					<section
						aria-labelledby='chart-admission'
						className='flex min-w-0 flex-col gap-2 rounded-card border border-border bg-background px-5 pt-4 pb-5 shadow-sm'
					>
						<h2 id='chart-admission' className='text-lg font-bold text-foreground'>
							Reason for admission
						</h2>
						{stay ? (
							<p className='flex items-center gap-2 text-sm font-medium text-foreground'>
								<CalendarIcon aria-hidden='true' className='size-4 shrink-0 text-icon' />
								{stay}
							</p>
						) : null}
						{chart.admissionReason || chart.admissionHeadline ? (
							<div className='flex flex-col gap-0.5 text-foreground'>
								{chart.admissionHeadline ? <p className='text-base font-semibold'>{chart.admissionHeadline}</p> : null}
								{/* At most 900px wide, a readable line on a wide screen (user's call). */}
								{chart.admissionReason ? <p className='max-w-[900px] text-base'>{chart.admissionReason}</p> : null}
							</div>
						) : (
							<NoData>No reason for admission recorded.</NoData>
						)}
						{onOpenAdmissionNote ? (
							// The side cards' link, with its ↗ (user's call: the same as View orders).
							<TextLink onClick={onOpenAdmissionNote}>View admission note</TextLink>
						) : null}
					</section>

					<ChartCard
						title='Problem list'
						subtitle={
							problems.length
								? `${activeCount} active ${activeCount === 1 ? "problem" : "problems"} · ${withCarePlan ? `${withCarePlan} with ${withCarePlan === 1 ? "a care plan" : "care plans"}` : "none with a care plan"}`
								: undefined
						}
						className='pb-5'
						{...addProps("problems")}
					>
						{problems.length ? (
							<div className='mt-3'>
								<ProblemTable problems={problems} now={now} />
							</div>
						) : (
							<NoData>No problems recorded.</NoData>
						)}
					</ChartCard>

					<ChartCard title='Medical history' className='pb-5' {...addProps("medical")}>
						{medical.length ? (
							<div className='mt-3'>
								<HistoryTable
									rows={medical.map((condition) => ({
										...condition,
										date: condition.diagnosed,
									}))}
									columns={{ name: "Condition", date: "Diagnosed", detail: "Clinical details", status: needsStatus(medical) ? "Status" : undefined }}
									now={now}
								/>
							</div>
						) : (
							<NoData>No medical history recorded.</NoData>
						)}
						{onShowRecord ? (
							<div className='mt-3'>
								<TextLink onClick={onShowRecord}>View full history</TextLink>
							</div>
						) : null}
					</ChartCard>

					<ChartCard title='Surgical history' className='pb-5' {...addProps("surgical")}>
						{surgical.length ? (
							<div className='mt-3'>
								<HistoryTable rows={surgical} columns={{ name: "Procedure", date: "Date", detail: "Details" }} now={now} />
							</div>
						) : (
							<NoData>No surgical history recorded.</NoData>
						)}
						{onShowRecord ? (
							<div className='mt-3'>
								<TextLink onClick={onShowRecord}>View full history</TextLink>
							</div>
						) : null}
					</ChartCard>

					<ChartCard title='Imaging & diagnostic reports' className='pb-5' {...addProps("imaging")}>
						{imaging.length ? (
							<div className='mt-3'>
								<ImagingTable reports={imaging} now={now} />
							</div>
						) : (
							<NoData>No imaging or diagnostic reports this stay.</NoData>
						)}
						{onShowRecord ? (
							<div className='mt-3'>
								<TextLink onClick={onShowRecord}>View all reports</TextLink>
							</div>
						) : null}
					</ChartCard>

					<ChartCard title='Family medical history' className='pb-5' {...addProps("family")}>
						{family.length ? (
							<div className='mt-3'>
								<HistoryTable rows={familyRows(family)} columns={{ name: "Relative", date: "Age at onset", detail: "Condition" }} />
							</div>
						) : (
							<NoData>No family history recorded.</NoData>
						)}
						{onShowRecord ? (
							<div className='mt-3'>
								<TextLink onClick={onShowRecord}>View full history</TextLink>
							</div>
						) : null}
					</ChartCard>

					<ChartCard title='Social history' className='pb-5' {...addProps("social")}>
						{social.length ? (
							<div className='mt-3'>
								<HistoryTable rows={socialRows(social)} columns={{ name: "Topic", detail: "Details" }} />
							</div>
						) : (
							<NoData>No social history recorded.</NoData>
						)}
						{onShowRecord ? (
							<div className='mt-3'>
								<TextLink onClick={onShowRecord}>View full history</TextLink>
							</div>
						) : null}
					</ChartCard>

					<ChartCard title='Condition-specific information' subtitle={
							// The condition as a flag, the patient header's and the monitoring cards' (TagsPopover, outline `sm`; user's
							// call): it opens the problem behind it.
							chart.conditionSpecific ? (
								<TagsPopover label={chart.conditionSpecific.name} details={conditionDetails(chart.conditionSpecific.name, problems, chart.source, chart.updatedAt)} />
							) : undefined
						}
						className='pb-5' {...addProps("condition")}>
						{conditionFacts.length ? (
							<div className='mt-3'>
								<HistoryTable
									rows={conditionFacts.map((fact) => ({ name: fact.label, detail: fact.value, added: fact.added }))}
									columns={{ name: "Item", detail: "Value" }}
								/>
							</div>
						) : (
							<NoData>No condition-specific information recorded.</NoData>
						)}
					</ChartCard>
				</div>

				<div className='flex min-w-0 flex-col gap-4'>
					<ChartCard title='Allergies' subtitle={count(allergies?.length ?? 0, "allergy", "allergies")} compact {...addProps("allergies")}>
						{allergies === undefined ? (
							<NoData>Allergies unknown. None recorded yet.</NoData>
						) : allergies.length ? (
							<RowList>
								{allergies.map((allergy, index) => (
									<Row
										key={`${allergy.substance}-${index}`}
										first={
											<>
												<span className='flex flex-wrap items-center gap-2 font-semibold'>
													{allergy.substance}
													{allergy.added ? <AddedBadge /> : null}
												</span>
												{allergy.reaction ? <span className='text-muted-foreground'>{allergy.reaction}</span> : null}
											</>
										}
										// Severity in words; Severe stands out, never by color alone.
										second={
											allergy.severity ? (
												<span className={cn(allergy.severity === "severe" && "font-semibold text-destructive")}>
													{severityLabels[allergy.severity]}
												</span>
											) : (
												<span className='text-muted-foreground'>Severity not recorded</span>
											)
										}
									/>
								))}
							</RowList>
						) : (
							<NoData>No known allergies.</NoData>
						)}
					</ChartCard>

					<ChartCard
						title='Code status'
						subtitle={
							chart.codeStatus ? (chart.codeStatus.orderedAt ? `Ordered ${formatDay(chart.codeStatus.orderedAt)}` : "No code status order on file") : undefined
						}
						compact
						{...addProps("code")}
					>
						{codeStatuses.length ? (
							<RowList>
								{/* The status with whether it's current on the left, who it was discussed with on the right, where it fits. */}
								{codeStatuses.map((code, index) => (
									<Row
										key={`${code.status}-${index}`}
										first={
											<>
												<span className='flex flex-wrap items-center gap-2 font-semibold'>
													{code.status}
													{code.added ? <AddedBadge /> : null}
												</span>
												<span className='text-muted-foreground'>{index === 0 ? "Current" : `In the ${emrLabel}`}</span>
											</>
										}
										second={
											code.discussedWith
												? `Discussed with ${code.discussedWith.charAt(0).toLowerCase()}${code.discussedWith.slice(1)}`
												: null
										}
									/>
								))}
								{chart.codeStatus?.previous ? (
									<Row
										first={
											<>
												<span className='font-semibold'>{chart.codeStatus.previous.status}</span>
												<span className='text-muted-foreground'>Until {formatDay(chart.codeStatus.previous.until)}</span>
											</>
										}
										second={null}
									/>
								) : null}
							</RowList>
						) : (
							<NoData>Code status unknown. Not documented yet.</NoData>
						)}
						{onShowOrders && chart.codeStatus?.orderedAt ? <TextLink onClick={onShowOrders}>View orders</TextLink> : null}
					</ChartCard>

					{familyContact && patientId ? (
						<ChartFamilyContactCard patientId={patientId} source={familyContact} onAdd={addProps("familyContact").onAdd} />
					) : null}

					<ChartCard title='Precautions' subtitle={count(precautions.length, "precaution", "precautions")} compact {...addProps("precautions")}>
						{precautions.length ? (
							<RowList>
								{precautions.map((item, index) => (
									<Row
										key={`${item.name}-${index}`}
										first={
											<>
												<span className='flex flex-wrap items-center gap-2 font-semibold'>
													{item.name}
													{item.added ? <AddedBadge /> : null}
												</span>
												{item.note ? <span className='text-muted-foreground'>{item.note}</span> : null}
											</>
										}
										second={item.detail ?? null}
									/>
								))}
							</RowList>
						) : (
							<NoData>No precautions ordered.</NoData>
						)}
						{onShowOrders && precautions.some((item) => !item.added) ? <TextLink onClick={onShowOrders}>View orders</TextLink> : null}
					</ChartCard>

					<ChartCard
						title='Home medications'
						subtitle={homeMedications.length ? `${homeMedications.length} ${homeMedications.length === 1 ? "medication" : "medications"}` : undefined}
						compact
						{...addProps("home")}
					>
						{homeMedications.length ? (
							<RowList>
								{homeMedications.map((medication, index) => (
									<Row
										key={`${medication.name}-${index}`}
										first={
											<>
												<span className='flex flex-wrap items-center gap-2 font-semibold'>
													{medication.name}
													{medication.added ? <AddedBadge /> : null}
												</span>
												<span>
													{medication.dose}
													{medication.schedule ? <span className='text-muted-foreground'> · {medication.schedule}</span> : null}
												</span>
											</>
										}
										// The hospital team's reconciliation decision, named as such; none yet says so.
										second={medication.inpatient ? `In hospital: ${inpatientLabels[medication.inpatient]}` : "Not reconciled"}
									/>
								))}
							</RowList>
						) : (
							<NoData>No home medications recorded.</NoData>
						)}
						{onShowMedications ? <TextLink onClick={onShowMedications}>View all medications</TextLink> : null}
					</ChartCard>

					<ChartCard
						title='Functional baseline'
						subtitle={assessedLine(chart.functionalAssessment, now)}
						compact
						{...addProps("baseline")}
					>
						{baseline.length ? (
							<RowList>
								{baseline.map((fact, index) => (
									<Row
										key={`${fact.label}-${index}`}
										first={
											<span className='flex flex-wrap items-center gap-2 font-semibold'>
												{fact.label}
												{fact.added ? <AddedBadge /> : null}
											</span>
										}
										second={fact.value}
									/>
								))}
							</RowList>
						) : (
							<NoData>No functional baseline recorded.</NoData>
						)}
						{onOpenNote && chart.functionalAssessment?.noteId ? (
							<TextLink onClick={() => onOpenNote(chart.functionalAssessment!.noteId!)}>View functional assessment</TextLink>
						) : null}
					</ChartCard>

					<ChartCard title='Immunizations' subtitle={count(immunizations.length, "vaccine", "vaccines")} compact {...addProps("immunizations")}>
						{immunizations.length ? (
							<RowList>
								{immunizations.map((item, index) => (
									<Row
										key={`${item.name}-${index}`}
										first={
											<span className='flex flex-wrap items-center gap-2 font-semibold'>
												{item.name}
												{item.added ? <AddedBadge /> : null}
											</span>
										}
										second={item.when}
									/>
								))}
							</RowList>
						) : (
							<NoData>No immunizations recorded.</NoData>
						)}
					</ChartCard>

					<ChartCard title='Implanted devices' subtitle={count(devices.length, "device", "devices")} compact {...addProps("devices")}>
						{devices.length ? (
							<RowList>
								{devices.map((item, index) => (
									<Row
										key={`${item.name}-${index}`}
										first={
											<span className='flex flex-wrap items-center gap-2 font-semibold'>
												{item.name}
												{item.added ? <AddedBadge /> : null}
											</span>
										}
										second={item.detail ?? null}
									/>
								))}
							</RowList>
						) : (
							<NoData>No implanted devices recorded.</NoData>
						)}
					</ChartCard>
				</div>
			</div>
			{/* Where every card comes from, once, at the bottom of the tab (user's call). */}
			<p className='text-xs text-muted-foreground'>
				<SourceLabel>
					From the {emrLabel} ({chart.source}){updated ? ` · updated ${updated}` : null}
				</SourceLabel>
			</p>

			<AddEntryDialog
				cardKey={formKey}
				open={adding !== null}
				onOpenChange={(open) => {
					if (!open) setAdding(null);
				}}
				onAdd={(values) => add(formKey, values)}
			/>
		</div>
	);
}

export {
	AddEntryDialog,
	AddedBadge,
	addFamilyContactFrom,
	ChartAddButton,
	ChartSection,
	FamilyContactAvatar,
	useFamilyContacts,
	type FamilyContactSource,
	chartWithRecord,
	emrLabel,
	isActiveProblem,
	type ChartAllergy,
	type ChartCulture,
	type ChartFact,
	type ChartHistoryItem,
	type ChartHomeMedication,
	type ChartImagingReport,
	type ChartReportSection,
	type ChartMedicalCondition,
	type ChartProblem,
	type ChartProblemStatus,
	type ChartSurgicalProcedure,
	type ChartRecordFacts,
	type ChartResult,
	type ChartResultFlag,
	type ChartResultPanel,
	type ChartSectionProps,
	type PatientChart,
};
