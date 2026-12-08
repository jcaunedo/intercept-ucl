import type { PatientCardTag, PatientCardTagDetails } from "@/components/cards/patient-census-card";

import type { PatientRecord } from "../patient-details/patient-details";

// A patient's sepsis status (Dec 7, 2026, user's call; PRD Patient card "Sepsis flag"): Sepsis risk, Sepsis suspected
// or Sepsis confirmed, worked out from the patient's record, never stored apart from it, so every page agrees: the
// Monitoring and Patients flags, the Sepsis chip and filter, Virtual Sepsis, the patient's header and the alert panel.
// - Sepsis risk: Sepsis Sniffer's screen found indicators (`sepsisScreen`), and nobody is evaluating them yet.
// - Sepsis suspected: a case is open and being evaluated (`sepsis.state` "candidate").
// - Sepsis confirmed: a clinician validated it and the bundle is tracked (`sepsis.state` "tracking").
// A rejected or excluded case has no status. The labels are working names until the team settles the terms.

/** What a sepsis status and its flag read from the patient's record. */
type SepsisRecord = Pick<PatientRecord, "id" | "sepsis" | "sepsisScreen">;

type SepsisStatus = "risk" | "suspected" | "confirmed";

/** From the earliest to the most established, the order the Filters panel lists them in. */
const sepsisStatusOrder: readonly SepsisStatus[] = ["risk", "suspected", "confirmed"];

/** Each status's flag, as every flag row, filter and summary writes it. */
const sepsisStatusLabels: Record<SepsisStatus, string> = {
	risk: "Sepsis risk",
	suspected: "Sepsis suspected",
	confirmed: "Sepsis confirmed",
};

/** The patient's sepsis status from their record, or none. */
function sepsisStatusOf(record?: Pick<SepsisRecord, "sepsis" | "sepsisScreen">): SepsisStatus | undefined {
	const state = record?.sepsis?.state;
	if (state === "tracking") return "confirmed";
	if (state === "candidate") return "suspected";
	// A case a clinician rejected or excluded ends the status, whatever the screen still says.
	if (state) return undefined;
	return record?.sepsisScreen ? "risk" : undefined;
}

/**
 * Whether a flag is about sepsis: a status's own, or an open alert's ("Sepsis", "Septic shock"). The status's flag takes
 * an alert's place, so a patient never shows two (`withSepsisFlag`).
 */
const isSepsisFlag = (label: string) => /\bsep(sis|tic)\b/i.test(label);

const count = (items: { status: string }[], status: string) => items.filter((item) => item.status === status).length;

/** How many of the case's bundle elements are past due and not done. */
const overdueBundleCount = (sepsis: NonNullable<SepsisRecord["sepsis"]>) =>
	sepsis.bundle.filter((element) => element.status === "due" && Date.parse(element.dueAt) < Date.now()).length;

/** The status flag's popover, from the record: where the case or the screen stands, what's met, who flagged it. */
function sepsisFlagDetails(record: SepsisRecord): PatientCardTagDetails | undefined {
	const { sepsis, sepsisScreen } = record;
	if (sepsis) {
		const done = count(sepsis.bundle, "done");
		const overdue = overdueBundleCount(sepsis);
		return {
			description:
				sepsis.state === "tracking"
					? `Validated${sepsis.decision ? ` by ${sepsis.decision.by}` : ""}; the bundle is being tracked.`
					: "Being evaluated: not yet validated or ruled out.",
			items: [
				{ term: "SIRS:", label: `${count(sepsis.sirs, "met")} of ${sepsis.sirs.length} met` },
				{ term: "Organ dysfunction:", label: `${count(sepsis.organDysfunction, "met")} of ${sepsis.organDysfunction.length} met` },
				...(sepsis.bundle.length
					? [{ term: "Bundle:", label: `${done} of ${sepsis.bundle.length} done${overdue ? ` · ${overdue} overdue` : ""}` }]
					: []),
			],
			source: sepsis.agent,
			updatedAt: sepsis.flaggedAt,
			subject: record.id,
		};
	}
	if (sepsisScreen) {
		return {
			description: "Indicators found by screening; nobody is evaluating them yet.",
			items: sepsisScreen.indicators.map((label) => ({ label })),
			source: sepsisScreen.agent,
			updatedAt: sepsisScreen.flaggedAt,
			subject: record.id,
		};
	}
	return undefined;
}

/**
 * The tags with the patient's sepsis flag first, in place of any other flag about sepsis (an open sepsis alert's, e.g.
 * "Sepsis"): one sepsis flag per patient, named for the status. Its popover is the alert's findings when an alert
 * raised it, after where the case stands; otherwise the record's. Without a status, the tags as they are.
 */
function withSepsisFlag(tags: PatientCardTag[] | undefined, record?: SepsisRecord): PatientCardTag[] | undefined {
	const status = sepsisStatusOf(record);
	if (!status || !record) return tags;
	const alertFlag = tags?.find((tag) => isSepsisFlag(tag.label) && !Object.values(sepsisStatusLabels).includes(tag.label));
	const own = sepsisFlagDetails(record);
	const details: PatientCardTagDetails | undefined = alertFlag?.details
		? {
				...alertFlag.details,
				description: [own?.description, alertFlag.details.description].filter(Boolean).join(" "),
				subject: record.id,
			}
		: own;
	return [{ label: sepsisStatusLabels[status], details }, ...(tags ?? []).filter((tag) => !isSepsisFlag(tag.label))];
}

/** What `withSepsis` adds to a patient with a sepsis status. */
type SepsisFields = {
	sepsis?: SepsisStatus;
	/** When the case or the screen flagged them (`flaggedAt`), for the Sepsis chip's order. */
	sepsisSince?: string;
	/** How many bundle elements are overdue (a case only), for the Sepsis chip's order. */
	sepsisOverdue?: number;
};

/**
 * The patients with their sepsis status (`sepsis`), its flag and what the Sepsis chip orders by (`sepsisSince`,
 * `sepsisOverdue`), from their records: Monitoring's and Patients' lists, for the cards, the Sepsis chip, the Filters
 * panel and Virtual Sepsis.
 */
function withSepsis<Patient extends { id: string; tags?: PatientCardTag[] }>(
	patients: Patient[],
	records: readonly SepsisRecord[] = [],
): (Patient & SepsisFields)[] {
	return patients.map((patient) => {
		const record = records.find((item) => item.id === patient.id);
		const status = sepsisStatusOf(record);
		if (!status || !record) return patient;
		return {
			...patient,
			sepsis: status,
			sepsisSince: record.sepsis?.flaggedAt ?? record.sepsisScreen?.flaggedAt,
			sepsisOverdue: record.sepsis ? overdueBundleCount(record.sepsis) : 0,
			tags: withSepsisFlag(patient.tags, record),
		};
	});
}

// The Sepsis chip's order (Dec 7, 2026, user's call; PRD Monitoring MON-013): who needs a sepsis action first. A case
// with an overdue bundle element (the clock already ran out), then Sepsis suspected (the hour-1 clock is running), then
// Sepsis risk (nobody is evaluating it yet), then Sepsis confirmed and on track. A proposal, not a clinical standard:
// pending the clinicians' confirmation.
const sepsisUrgencyRank = ({ sepsis, sepsisOverdue }: SepsisFields) =>
	!sepsis ? 4 : sepsisOverdue ? 0 : sepsis === "suspected" ? 1 : sepsis === "risk" ? 2 : 3;

/** Sepsis urgency (`sepsisUrgencyRank`), then the one flagged longest ago first. 0 for a tie, so a name can break it. */
const bySepsisUrgency = (a: SepsisFields, b: SepsisFields) =>
	sepsisUrgencyRank(a) - sepsisUrgencyRank(b) ||
	(a.sepsisSince ? Date.parse(a.sepsisSince) : Infinity) - (b.sepsisSince ? Date.parse(b.sepsisSince) : Infinity) ||
	0;

export {
	bySepsisUrgency,
	isSepsisFlag,
	sepsisFlagDetails,
	sepsisStatusLabels,
	sepsisStatusOf,
	sepsisStatusOrder,
	withSepsis,
	withSepsisFlag,
	type SepsisFields,
	type SepsisRecord,
	type SepsisStatus,
};
