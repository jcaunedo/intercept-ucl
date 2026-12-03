import {
	ArrowRightLeftIcon,
	CircleCheckIcon,
	CircleHelpIcon,
	HourglassIcon,
	HouseHeartIcon,
	HouseIcon,
	type LucideIcon,
	SquareArrowRightEnterIcon,
} from "lucide-react";

import type { BadgeProps } from "@/components/data-display/badge";

// The patient's census status (PRD Patients CEN-040): where they are in their stay, from ADT. The values are the
// Requirements Specification's Patient / Encounter contract ("Census status: admitted / transferred / discharged /
// pending reconciliation / unknown"), not a new concept. On screen, `admitted` reads "Admitted", ADT's own word (the
// patient is in hospital now; it read "Current" until Nov 24, 2026; glossary "Patient status"). `hospital-at-home` is
// an admitted patient whose stay is in the hospital's Hospital at home program (acute care in their own home; PRD
// Patients CEN-043): ADT still says admitted, and the status names where the care happens. `home-monitoring` is a
// patient discharged from hospital and followed at home by a remote monitoring program (CEN-040): out of hospital,
// never shown as live.

type PatientCensusStatus =
	| "admitted"
	| "hospital-at-home"
	| "pending-reconciliation"
	| "home-monitoring"
	| "transferred"
	| "discharged"
	| "unknown";

type PatientStatusInfo = {
	label: string;
	/** Shown with the label, so the status never relies on color alone. */
	icon: LucideIcon;
	variant: NonNullable<BadgeProps["variant"]>;
	/**
	 * The stay is still going, in hospital or in its Hospital at home program: on the census, and the census list's.
	 * Its location is where the patient is now, not their last one.
	 */
	inHospital: boolean;
	/** Admitted, at whatever level or place: what the Patients filter bar's Admitted chip counts. */
	admitted?: boolean;
};

const patientStatuses: Record<PatientCensusStatus, PatientStatusInfo> = {
	// The Patients filter bar's Admitted chip takes its icon from here, so the two always match.
	admitted: { label: "Admitted", icon: SquareArrowRightEnterIcon, variant: "green", inHospital: true, admitted: true },
	"hospital-at-home": { label: "Hospital at home", icon: HouseIcon, variant: "purple", inHospital: true, admitted: true },
	"pending-reconciliation": { label: "Pending reconciliation", icon: HourglassIcon, variant: "amber", inHospital: true },
	"home-monitoring": { label: "Home monitoring", icon: HouseHeartIcon, variant: "sky", inHospital: false },
	transferred: { label: "Transferred", icon: ArrowRightLeftIcon, variant: "blue", inHospital: false },
	discharged: { label: "Discharged", icon: CircleCheckIcon, variant: "secondary", inHospital: false },
	unknown: { label: "Status unknown", icon: CircleHelpIcon, variant: "outline", inHospital: false },
};

/** The order statuses are listed in (the Status menu and the Filters panel's Patient status). */
const patientStatusOrder: PatientCensusStatus[] = [
	"admitted",
	"hospital-at-home",
	"pending-reconciliation",
	"home-monitoring",
	"discharged",
	"transferred",
	"unknown",
];

/**
 * Where the status sits in the Status menu (PRD Patients CEN-044): In hospital (a stay still going, Hospital at home
 * included) or Not in hospital; Status unknown sits in neither.
 */
const patientStatusSection = (status: PatientCensusStatus) =>
	status === "unknown" ? undefined : patientStatuses[status].inHospital ? "In hospital" : "Not in hospital";

/** A patient's status: missing is Unknown, never Admitted (SV-08: missing is never shown as normal). */
const patientStatus = (patient: { status?: PatientCensusStatus }): PatientCensusStatus => patient.status ?? "unknown";

/** Admitted, in hospital or at home: the Admitted chip's patients (PRD Patients CEN-006). */
const isAdmitted = (patient: { status?: PatientCensusStatus }) => Boolean(patientStatuses[patientStatus(patient)].admitted);

/**
 * How intensive an admitted patient's care is (PRD Patients CEN-040): from ADT, the unit's level of care as the hospital
 * maps it (a PCU or intermediate care unit is Step-down). A unit outside the three (the ED, Observation, a swing bed)
 * has none, and the status reads "Admitted" alone.
 */
type LevelOfCare = "icu" | "step-down" | "med-surg";

const levelsOfCare: Record<LevelOfCare, { label: string }> = {
	icu: { label: "ICU" },
	"step-down": { label: "Step-down" },
	"med-surg": { label: "Med-surg" },
};

/** Most intensive first: the order the Filters panel lists them in. */
const levelOfCareOrder: LevelOfCare[] = ["icu", "step-down", "med-surg"];

/** An admitted patient's level, if the record has one; none for any other status (the level is the stay's now). */
const patientLevelOfCare = (patient: { status?: PatientCensusStatus; levelOfCare?: LevelOfCare }): LevelOfCare | undefined =>
	patientStatus(patient) === "admitted" ? patient.levelOfCare : undefined;

/**
 * Where the patient stands in the Status sort (PRD Patients CEN-044): by level of care, most intensive first: Admitted ·
 * ICU, · Step-down, · Med-surg, Admitted on another unit, Hospital at home, Pending reconciliation, then out of
 * hospital: Home monitoring, Discharged, Transferred; Status unknown last.
 */
function patientStatusRank(patient: { status?: PatientCensusStatus; levelOfCare?: LevelOfCare }) {
	const status = patientStatus(patient);
	if (status === "admitted") {
		const level = patientLevelOfCare(patient);
		return level ? levelOfCareOrder.indexOf(level) : levelOfCareOrder.length;
	}
	return levelOfCareOrder.length + patientStatusOrder.indexOf(status);
}

/** The status as the screen writes it: "Admitted · ICU", "Admitted" without a level, else the status's own word. */
function patientStatusLabel(patient: { status?: PatientCensusStatus; levelOfCare?: LevelOfCare }) {
	const status = patientStatus(patient);
	const level = patientLevelOfCare(patient);
	return level ? `${patientStatuses[status].label} · ${levelsOfCare[level].label}` : patientStatuses[status].label;
}

export {
	isAdmitted,
	levelOfCareOrder,
	levelsOfCare,
	patientLevelOfCare,
	patientStatus,
	patientStatusLabel,
	patientStatusOrder,
	patientStatusRank,
	patientStatusSection,
	patientStatuses,
	type LevelOfCare,
	type PatientCensusStatus,
	type PatientStatusInfo,
};
