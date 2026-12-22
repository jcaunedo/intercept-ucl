import * as React from "react";
import {
	ArrowRightLeftIcon,
	ClipboardPlusIcon,
	BookOpenIcon,
	ChartSplineIcon,
	ClipboardListIcon,
	DoorOpenIcon,
	FileTextIcon,
	FilePenLineIcon,
	FlaskConicalIcon,
	HospitalIcon,
	LinkIcon,
	ListChecksIcon,
	MessageCircleTextIcon,
	PillIcon,
	VideoIcon,
	type LucideIcon,
	ListTodoIcon,
	StethoscopeIcon,
	SendIcon,
	GitForkIcon,
	ClockPlusIcon,
} from "lucide-react";

import type { PatientCensusCardProps } from "@/components/cards/patient-census-card";
import { MessageFamilyIcon } from "@/components/icons/message-family-icon";
import type {
	MonitorLimits,
	MonitorTrends,
	MonitorVitals,
	PatientMonitorProps,
} from "@/components/data-display/patient-monitor";
import type { AvatarFallbackProps } from "@/components/data-display/avatar";
import { PatientHeader, type PatientHeaderClinicalStatus, type PatientHeaderProps } from "@/components/data-display/patient-header";
import { EmptyState } from "@/components/feedback/empty-state";
import { GermIcon } from "@/components/icons/germ-icon";
import type { CareTeamPanelMember } from "@/components/overlays/care-team-panel";
import { TagsPopoverActionsProvider, useTagsPopoverActions } from "@/components/overlays/tags-popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/navigation/tabs";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import { motion } from "motion/react";

import {
	iconSwapReducedVariants,
	iconSwapVariants,
	scrollContainerOf,
	unreadFlashVariants,
	urgencyRingVariants,
	useMotionPreference,
	useUrgencyPhase,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

import type { PatientDetailsView, PatientStepper } from "../intercept-live";
import {
	compareTriageAlerts,
	isOpenAlert,
	type EscalationTarget,
	type TriageAlert,
	type TriageAlertAction,
} from "../monitoring/triage-queue";
import type { PatientCareTeamGroup } from "../shared/care-team";
import { fallPathwayActions, flagDetails } from "../shared/flag-details";
import { avatarTone, avatarTones, patientInitials, type AvatarTone } from "../shared/patient-avatar";
import { patientStatuses, type PatientCensusStatus } from "../patients/patient-status";
import type { AlertConsultState, AlertDetailData, PatientConsultData } from "../alert-panel/alert-panel";
import { pathwaySessionKey, type CarePathwayDecision, type CarePathwayStatus } from "../alert-panel/care-pathway";
import { ConsultSessionScope, useSessionState, useSessionValues } from "../alert-panel/consult-session";
import type { DischargeDecision, DischargePlan } from "../alert-panel/discharge-plan";
import type { KeepOrTransferDecision } from "../alert-panel/keep-or-transfer";
import type { BundleDecision } from "../alert-panel/sepsis-bundle";
import {
	formatLocationList,
	parseLocationList,
	useInitialLocation,
	useLocationReport,
	useLocationState,
} from "../location-state";
import { usePatientNavigation } from "../patient-navigation";
import { withActivityEvents, type PatientActivity, type PatientCarePlan, type PatientPlanOfCare } from "./activity";
import {
	PatientAlertsPanel,
	PatientConsultPanels,
	PatientFamilyUpdatePanel,
	type PatientFamilyUpdateSource,
	PatientLiveFeedPanel,
	PatientSpecialistConsultPanel,
	usePatientSpecialistConsults,
	type PatientSpecialistRequestSource,
	useAlertPathwayPanel,
	useOpenPathwayPanel,
	type PatientPathways,
} from "./consult-panels";
import type { RespondToSpecialistRequest, SentSpecialistRequest, SpecialistRequestDraft } from "../specialist-request/specialist-request";
import type { SpecialistNetwork } from "../specialist-request/specialist-ranking";
import { useCurrentUser } from "../current-user";
import { askForPatientForm } from "../escalation/escalation-store";
import { askForFamilyUpdate, useFamilyUpdateHistory, type FamilyUpdateDraft } from "../family-update/family-update-store";
import type { FamilyContact } from "../shared/family-contact";
import type { SpecialistConsult } from "../alert-panel/specialist-consult";
import {
	askForSpecialistRequest,
	decideSpecialistSuggestion,
	openSpecialistConsult,
	type DraftRecommendation,
	type EhrConsultOrderSource,
} from "../specialist-request/specialist-request-store";
import { consultDecisionOf, consultSuggestionOf, withSpecialistConsults } from "./specialist-consult-record";
import { PatientBriefBanner, PatientOverview } from "./patient-overview";
import type { LiveFeedEntry } from "@/components/data-display/live-feed";
import type { TimelineEvent } from "@/components/data-display/timeline-grid";
import { LiveFeedButton } from "../shared/live-feed";
import { patientFeedEntries, withAlertEvents } from "../shared/live-feed-entries";
import { withSepsisFlag } from "../shared/sepsis-status";
import { MessagesPanel, hasUrgentUnread, type MessagesPanelProps } from "../messages/messages-panel";
import { AlertsSection } from "./sections/alerts-section";
import { CameraSection, type PatientCamera } from "./sections/camera-section";
import { CarePlanSection, type OverviewPathway } from "./sections/care-plan-section";
import { ChartSection, chartWithRecord, type FamilyContactSource, type PatientChart } from "./sections/chart-section";
import { DischargeSection } from "./sections/discharge-section";
import { EpicSection, type PatientEmr } from "./sections/epic-section";
import { LabsSection } from "./sections/labs-section";
import type { LabTrendsRequest, PatientLabTrends } from "./sections/lab-trends";
import { MedicationsSection, type PatientMedications } from "./sections/medications-section";
import { NotesSection, type NotesRequest, type PatientNotes } from "./sections/notes-section";
import { noteContextFrom } from "./sections/note-chart";
import {
	OrdersSection,
	type OrderRecommendation,
	type OrderRecommendationAction,
	type PatientOrders,
	type SuggestedOrderSet,
} from "./sections/orders-section";
import { decideOrder, toCosign, useOrderDecider, useRecordWithOrderDecisions, type OrderDecider } from "./order-decisions";
import { SepsisSection, type SepsisCase } from "./sections/sepsis-section";
import { TimelineSection, withLabLanes, type PatientTimeline } from "./sections/timeline-section";
import type { CareTransition, TransitionDecision } from "./sections/transition-section";
import { LatestVitals, type PatientVitals } from "./sections/vitals-section";

// Patient details (PRD Patient details): one patient's page, opened over the Census or Monitoring. Follows
// Intercept-Live › Patient Details (`149:4464`, Oct 28, 2026): the app header's patient actions, the Patient Header, Line
// tabs, and the Overview (rebuilt from the screen Nov 9, 2026). The other sections (`sections/`) are from the PRD
// (§5–§12) until Figma draws them. A section the record has no data for shows an empty state saying what it will hold.

/* -------------------------------------------------------------------------- */
/* Data shapes (the app's API fills these)                                    */
/* -------------------------------------------------------------------------- */

/** Who the patient is and where, as the Census and Monitoring know them. */
type PatientDetailsPatient = Pick<
	PatientCensusCardProps,
	| "lastName"
	| "firstName"
	| "photo"
	| "mrn"
	| "sex"
	| "age"
	| "hospital"
	| "unit"
	| "room"
	| "bed"
	| "acuity"
	| "trajectory"
	| "tags"
> & {
	id: string;
};

/** Sepsis Sniffer's indicators for a patient at Sepsis risk: what it found, when, before anyone evaluates them. */
type SepsisScreen = {
	agent: string;
	/** When it flagged them, ISO 8601. */
	flaggedAt: string;
	/** One line each, a reading with its value, e.g. "WBC 13.0 K/µL, up from 9.2". */
	indicators: string[];
};

/** A ventilator setting: the measured value, and the set value when the two differ (e.g. tidal volume, rate). */
type VentilatorSetting = {
	label: string;
	value: string;
	unit?: string;
	set?: string;
	/** The last change to the setting (the set value when there is one): the value before it, same units, and when. */
	change?: { from: string; at: string };
};

type PatientVentilator = {
	/** Invasive, NIV, high-flow, oxygen, room air. */
	support: string;
	mode?: string;
	settings: VentilatorSetting[];
	/** The last arterial blood gas, preformatted ("pH 7.29 · PaCO₂ 46 · …"). */
	abg?: { values: string; collectedAt: string };
	/** Where the values come from, e.g. "Ventilator" (PRD SV-074). */
	source: string;
	updatedAt: string;
};

/** The latest fall risk assessment, behind the Fall risk flag. Who assessed is the bedside nurse (`careTeam`). */
type PatientFallRisk = {
	/** "Morse Fall Scale". */
	scale: string;
	score: number;
	/** "High risk": the scale's band for the score. */
	risk: string;
	assessedAt: string;
	/** The assessment before, when the score changed. */
	previous?: { score: number; at: string };
	/** What's in place, e.g. "Bed alarm on", "Low bed". */
	precautions: string[];
};

/** The order behind a code status flag (DNR). Who ordered it is the attending of record (`careTeam`). */
type PatientCodeStatusOrder = {
	orderedAt: string;
	/** Who it was discussed with, e.g. "Patient and wife". */
	discussedWith?: string;
	/** The code status before, when it changed. */
	previous?: { status: string; at: string };
};

/** One entry on the patient's allergy list, behind the Allergy tag's popover (Nov 5, 2026, user's call). */
type PatientAllergy = {
	/** As it reads in `allergies`, e.g. "Iodinated contrast". */
	substance: string;
	/** "Hives and itching". */
	reaction: string;
	severity: "mild" | "moderate" | "severe";
	/** An intolerance (nausea from codeine) rather than an allergy. Defaults to allergy. */
	kind?: "allergy" | "intolerance";
	/** Confirmed by a clinician or pharmacist, or only reported by the patient or family. */
	verified: boolean;
	/** When it was added to the list. */
	recordedAt: string;
};

/** The order behind an isolation flag: why, and since when. */
type PatientIsolationOrder = {
	/** "MRSA in the wound swab". */
	reason: string;
	orderedAt: string;
};

/** The ECMO circuit, behind the ECMO flag: the console's settings, written like the ventilator's. */
type PatientEcmo = {
	/** "VA-ECMO". */
	mode: string;
	settings: VentilatorSetting[];
	source: string;
	updatedAt: string;
};

type PatientInfusion = {
	drug: string;
	/** Rate with its units, e.g. "0.22 mcg/kg/min". Missing reads "Rate unavailable", never "stopped" (PRD PC-060). */
	rate?: string;
	/** The last rate change: its direction, the rate before it (same units) and when. */
	change?: { direction: "up" | "down"; from: string; at: string };
	updatedAt: string;
};

type PatientLab = {
	name: string;
	value?: string;
	unit?: string;
	/** Outside the hospital's reference range. Shown as words and a letter, not color alone (PRD PDL-040). */
	flag?: "high" | "low" | "critical";
	resultedAt?: string;
	/** The result before this one, with the lab's flag for it when it had one (an in-range result after a flagged one is "back in range"). */
	previous?: { value: string; at: string; flag?: "high" | "low" | "critical" };
	/** Collected but not resulted: shows "Pending · collected 13:10". */
	collectedAt?: string;
};

type CareTeamMember = {
	role: string;
	name: string;
	initials: string;
	src?: string;
	tone?: AvatarFallbackProps["tone"];
	/** The hospital, for the hospital's own staff. */
	organization?: string;
	presence?: "online" | "away" | "offline";
	/** The signed-in clinician. */
	you?: boolean;
};

/** An AI-written brief of what matters now (PRD PDO-024), by the Conversational Clinical Data Agent. */
type PatientBrief = {
	/** Its headline, e.g. "Worsening hemodynamic and respiratory status". */
	title?: string;
	text: string;
	/** How many sources it was written from. */
	sourceCount: number;
	/** When the data behind it last changed. */
	updatedAt: string;
	/** When the signed-in clinician last viewed the patient. */
	lastViewedAt?: string;
};

/** What the page knows about the patient beyond the card: safety, encounter, organ support, labs and care team. */
/**
 * The deterioration score with what drove it (PRD PC-030, SV-09, DU-14): its value and band, its trend, each input with
 * its points, and when it crossed into its alert band, if it has. A current-state score, never a prediction.
 */
type PatientEarlyWarning = {
	/** The score's name, e.g. "NEWS2". */
	score: string;
	value: number;
	/** The band the value is in, e.g. "Medium". */
	band: string;
	/** The alert band and its threshold, e.g. "High" at 7. */
	alertBand: string;
	threshold: number;
	/** When the score was last worked out, ISO 8601. */
	updatedAt: string;
	/** When it crossed into the alert band, ISO 8601. Missing while it's below the threshold. */
	crossedAt?: string;
	/** Earlier values, oldest first, for the trend. The current value is the last point. */
	trend: { at: string; value: number }[];
	/** Each input with its value and points, e.g. RR "26/min", 3. */
	inputs: { label: string; value: string; points: number }[];
};

/** Charted intake and output (DU-18): the net fluid balance and the weight change, preformatted ("+1.8 L"). */
type PatientFluids = {
	netBalance: string;
	weightChange: string;
	/** The period both cover, e.g. "48 h". */
	window: string;
	/** When the nurse charted them, ISO 8601. */
	chartedAt: string;
	/** Who charted them, e.g. "Kayla Brandt, RN". */
	chartedBy?: string;
};

/**
 * A finding that matters for this patient's situation, shown after the key labs (Intercept-Live `242:11805`, Nov 9, 2026:
 * "contextual clinical findings"): a vital watched against a rule, or the breathing support and since when.
 */
type PatientFinding = {
	/** "Temp", "SBP", "BiPAP". */
	name: string;
	/** As charted, e.g. "36.8", "10/5 · 40%". */
	value: string;
	unit?: string;
	/** Why it's watched, at the top right: "Nitro stops < 110". */
	context?: string;
	/** When the current support started, ISO 8601: "Since 8:03 AM" at the top right, in place of `context`. */
	since?: string;
	/** When it was charted, ISO 8601. Older than `staleAfterMinutes`, "2 h old" in red takes the top right. */
	chartedAt?: string;
	staleAfterMinutes?: number;
	/** The line under the value when there's no previous: "Charted · Normal", "IPAP/EPAP · FiO₂". */
	note?: string;
	/** The value before this one: "▲ Was 117 at 2:43 AM". */
	previous?: { value: string; at: string };
};

type PatientRecord = {
	id: string;
	/** Photo URL, for the Patient Header's avatar. */
	photo?: string;
	/** Preformatted, e.g. "64 kg". */
	weight?: string;
	/** The hospital account (encounter) number, after the MRN in the Patient Header: "ACCT 6325DF2". */
	account?: string;
	/** This ICU stay's number, after the account in the Patient Header: "ICU 00042851". */
	icuStay?: string;
	/** Unread messages in the patient's thread. */
	unreadMessages?: number;
	brief?: PatientBrief;
	/**
	 * The patient's earlier alerts, before the ones the live feed shows, all resolved: the Alerts panel lists every alert
	 * the patient had (Nov 10, 2026, user's call: "all alerts, historical data, should stay").
	 */
	alertHistory?: TriageAlert[];
	/** "Full code", "DNR", "DNR/DNI". Missing reads "Code status unknown", never blank (PRD PDP-011). */
	codeStatus?: string;
	/** An empty list reads "No known allergies"; missing reads "Allergies unknown". */
	allergies?: string[];
	/** Each allergy's reaction, severity and status, behind the Allergy tag's popover. */
	allergyDetails?: PatientAllergy[];
	isolation?: string;
	diagnosis?: string;
	problems?: string[];
	admittedAt?: string;
	admittedFrom?: string;
	/** When the patient came to the ICU, for "ICU day 3". */
	icuAdmittedAt?: string;
	ventilator?: PatientVentilator;
	infusions?: PatientInfusion[];
	/** The key labs: the Overview's clinical findings, and the top of the Labs tab. */
	labs?: PatientLab[];
	/** The Labs tab's AI summary (PDO-024's brief about the labs alone), "Labs summary" across its top. */
	labsBrief?: PatientBrief;
	/** Each test's earlier results, baselines and clinical events, for the Labs tab's Lab trends. */
	labTrends?: PatientLabTrends;
	/** What matters for this patient's situation beyond the labs, after them on the Overview. */
	findings?: PatientFinding[];
	careTeam?: CareTeamMember[];
	/** The hospital's shift the care team is on: when it ends (ISO) and who comes on next (PRD Care team CTM-030). */
	careTeamShift?: { endsAt: string; upcoming: CareTeamMember[] };
	/** Each section's data. A section without it shows its empty state. */
	vitals?: PatientVitals;
	chart?: PatientChart;
	timeline?: PatientTimeline;
	medications?: PatientMedications;
	orders?: PatientOrders;
	emr?: PatientEmr;
	notes?: PatientNotes;
	/** Only for a patient under sepsis screening or tracking (PRD PDS-080): Sepsis suspected, then Sepsis confirmed. */
	sepsis?: SepsisCase;
	/**
	 * Sepsis Sniffer's screen before any case is open: the indicators it found, so the patient's Sepsis risk flag can say
	 * what they are (`shared/sepsis-status.ts`). No Sepsis tab until a case opens.
	 */
	sepsisScreen?: SepsisScreen;
	camera?: PatientCamera;
	/** Behind the Fall risk, DNR, isolation and ECMO flags' popovers (Nov 5, 2026, user's call: every flag opens one). */
	fallRisk?: PatientFallRisk;
	codeStatusOrder?: PatientCodeStatusOrder;
	isolationOrder?: PatientIsolationOrder;
	ecmo?: PatientEcmo;
	/** The deterioration score's breakdown, for the Overview's Early warning score. */
	earlyWarning?: PatientEarlyWarning;
	fluids?: PatientFluids;
	/** What was done and decided about the patient, with who and when: the Overview's Activity and the Timeline's events. */
	activity?: PatientActivity[];
	/** The care plan in force: the pathway sent from an alert and the decision to keep or transfer, for the Overview. */
	carePlan?: PatientCarePlan;
	/** The hospital's plan of care (problems, goals, interventions), under Intercept's rows in the Overview's Care plan. */
	planOfCare?: PatientPlanOfCare;
	/** How the patient is doing, as the bedside team last assessed it: the Patient Header's Clinical status. */
	clinicalStatus?: PatientHeaderClinicalStatus;
	/**
	 * Social needs at discharge, once the discharge workflow has flagged them (Scenario 2, step 6): adds the Discharge
	 * section, the same panel as in the alert's Pathway panel.
	 */
	discharge?: DischargePlan;
	/**
	 * The transition of care at discharge (Scenario 6; PRD Transitions of care): the primary-care handoff, the readmission
	 * risk, the follow-up it scheduled and a return to the network matched to the stay. Adds the Discharge section.
	 */
	transition?: CareTransition;
};

/** The patient's live bedside values, from Monitoring. */
type PatientMonitorData = Pick<
	PatientMonitorProps,
	"vitals" | "limits" | "alarmPriorities" | "acknowledgedAlarms" | "trends"
>;

type PatientDetailsProps = {
	patient: PatientDetailsPatient;
	/** The avatar's color, as on the patient's card (`avatarTones` over the roster). Without it, one from their id. */
	tone?: AvatarFallbackProps["tone"];
	record?: PatientRecord;
	monitor?: PatientMonitorData;
	/** The patient's alerts, for the Overview's alerts (PRD PDO-020). */
	alerts?: TriageAlert[];
	/**
	 * Alerts that left `alerts` (the feed resolved them), shown as resolved in the Alerts panel with the record's
	 * `alertHistory`, so every alert the patient had stays there.
	 */
	leftAlerts?: TriageAlert[];
	escalationTargets?: EscalationTarget[];
	onAlertAction?: (alertId: string, action: TriageAlertAction) => void;
	/** A patient action (Messages here; the app header's Raise concern, Escalate…). The prototype only reports it. */
	onAction?: (action: PatientAction) => void;
	/** A referral in the Discharge section sent (with who agreed to it) or skipped, or a skip taken back. */
	onDischargeDecision?: (decision: DischargeDecision) => void;
	/** The primary-care handoff sent from the Discharge section (Scenario 6). */
	onTransitionDecision?: (decision: TransitionDecision) => void;
	/** The tab the page opens on, e.g. `"discharge"` (a notice's Review handoff). The Overview by default. */
	defaultSection?: string;
	/**
	 * Who the patient's video consult reaches and their thread with the bedside nurse: with it, the app header's Video
	 * consult and Messages open their panels right of the page (`consult-panels.tsx`). Without it, they only report the
	 * click (`onAction`).
	 */
	consult?: PatientConsultData;
	/**
	 * The call's state as the page opens: `live` when it opens answering a consult request (the toast's answer on the
	 * patient's page, Nov 9, 2026), with the Video consult panel open. Idle by default.
	 */
	defaultConsult?: AlertConsultState;
	/**
	 * Opens the page with an alert's pathway out in the Pathway panel, at `focus` (a notice's Review referrals opens the
	 * discharge referrals). Needs `consult`, as the panel does.
	 */
	defaultPathway?: { alertId?: string; focus?: "discharge" };
	/**
	 * The patient's alerts that come with a pathway (or a sepsis bundle, or a protocol), the one to show first leading:
	 * the Overview's Care plan shows it (suggested, or what it runs) and opens it in the Pathway panel right of the page.
	 * The same pathway as the alert panel's (Pathway, on its score line), kept in step through the consult session. The panel
	 * needs `consult` (it's one of the page's panels); without it, the Care plan's way to it opens the alert.
	 */
	pathways?: PatientPathways;
	/**
	 * The Create menu's Request specialist (PRD Specialty Care Access): with it, the request form with the ranked list opens
	 * in a panel right of the page. Without it, the menu only reports the click (`onAction`).
	 */
	specialistRequest?: PatientSpecialistRequestSource;
	/**
	 * The patient's specialist consults the app has (Scenario 5's, from the alert it started from): the Overview's
	 * Specialist consult card lists them with those sent from this page, and opens each in the Specialist consult panel.
	 */
	specialistConsults?: SpecialistConsult[];
	/**
	 * The clinician's conversations, as the Messages page has them: the Messages tab shows this patient's (PRD Messages
	 * MSG-026), with the same list, thread and New message. Without it, the tab shows its empty state.
	 */
	messages?: PatientMessagesSource;
	/**
	 * The patient's designated family contact and Intercept Live's draft (PRD Family update): with it, Create › Update
	 * family opens the family update panel right of the page. Without it, the menu only reports the click (`onAction`).
	 */
	familyUpdate?: PatientFamilyUpdateSource;
};

/** Unread messages about the patient: `urgent` when an unread conversation is urgent, else `unread`; none when all is read. */
type MessagesTabUnread = "urgent" | "unread" | undefined;

/**
 * The patient's unread messages (PRD Messages MSG-026): from the conversations about them, each read once opened.
 */
function messagesTabUnread(
	conversations: PatientMessagesSource["conversations"] | undefined,
	patientId: string,
	readIds: ReadonlySet<string>,
): MessagesTabUnread {
	const unread = (conversations ?? []).filter(
		(conversation) => conversation.patient?.id === patientId && !readIds.has(conversation.id) && (conversation.unread ?? 0) > 0,
	);
	if (!unread.length) return undefined;
	return hasUrgentUnread(unread, readIds) ? "urgent" : "unread";
}

const messagesTabDot = {
	// Urgent: the critical red, as ConversationRow's urgent mark; it flashes on the Urgency clock the alert dots share.
	urgent: { className: "bg-severity-critical", label: "Urgent unread messages" },
	// Unread: the brand color, as the Sidebar's Messages dot and the unread Counters, on the calmer Unread pattern.
	unread: { className: "bg-primary", label: "Unread messages" },
} as const;

/**
 * The Messages tab's unread dot, on the label's top-right corner as the Sidebar's dot sits on its icon: the same 6px
 * dot, colors and flashes (DESIGN.md "Unread dots"). Always mounted, so it fades in and out; steady under reduced motion.
 */
function MessagesTabDot({ unread }: { unread: MessagesTabUnread }) {
	const { prefersReducedMotion } = useMotionPreference();
	const [shown, setShown] = React.useState(unread);
	if (unread && unread !== shown) setShown(unread);
	const urgent = shown === "urgent";
	const phase = useUrgencyPhase(Boolean(unread) && urgent && !prefersReducedMotion);
	return (
		<motion.span
			data-slot='tab-unread-dot'
			data-unread={unread}
			aria-hidden='true'
			variants={prefersReducedMotion ? iconSwapReducedVariants : iconSwapVariants}
			initial={false}
			animate={unread ? "shown" : "hidden"}
			className='pointer-events-none absolute -top-0.5 -right-2 flex size-1.5'
		>
			<motion.span
				key={urgent ? "urgency" : "unread"}
				variants={urgent ? urgencyRingVariants : unreadFlashVariants}
				initial={false}
				animate={urgent ? phase : unread && !prefersReducedMotion ? "flash" : "rest"}
				className={cn("size-full rounded-full transition-colors duration-160 ease-in-out", shown && messagesTabDot[shown].className)}
			/>
		</motion.span>
	);
}

/** What the Messages tab needs: the Messages page's props, every conversation; the tab narrows them to the patient. */
type PatientMessagesSource = Omit<MessagesPanelProps, "patientId">;

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

/** The patient's actions (PRD PDP-014): the app header's, the "…" menu's, and the Patient Header's Video consult and Messages. */
type PatientAction =
	| "raise-concern"
	| "video-consult"
	| "escalate"
	| "messages"
	| "new-note"
	| "new-order"
	| "new-task"
	| "consult-request"
	| "new-referral"
	| "start-pathway"
	| "log-time"
	| "handoff"
	/** Create › Update family: the family update panel, with Intercept Live's draft (PRD Family update FAM-020). */
	| "family-update"
	| "copy-link"
	| "admission-note"
	| "care-team"
	/** A huddle with one of Intercept's team from the care team panel (its webcam; the huddle call opens). */
	| "care-team-huddle"
	/** A video consult with one of the hospital's team, not the bedside nurse (the panel's video icon; the call's panel rings them). */
	| "care-team-video-consult"
	/** A message to one person from the care team panel (not the bedside nurse, whose thread is the Messages panel). */
	| "care-team-message";

/** Who a care team action is for (`care-team-huddle`, `care-team-video-consult`, `care-team-message`). */
type PatientActionTarget = { name: string; role?: string };

type SectionId =
	| "overview"
	| "timeline"
	| "labs"
	| "chart"
	| "care-plan"
	| "medications"
	| "orders"
	| "discharge"
	| "emr"
	| "notes"
	| "messages"
	| "sepsis"
	| "camera";

// The sections after Overview (Nov 11, 2026, user's calls: Overview · Timeline · Labs · Chart · Care Plan · Medications ·
// Orders · Notes · EMR · Live Camera; Vitals merged into the Timeline the same day), with the empty state each shows when
// the record has no data for it. Messages comes last, after Live Camera (Dec 14, 2026, user's
// calls: the Messages page narrowed to the patient).
// Sepsis and Discharge, shown only for some patients, follow Care Plan: they're plans too.
const pendingSections: { id: Exclude<SectionId, "overview">; label: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; title: string; description: string }[] = [
	{
		id: "timeline",
		label: "Timeline",
		icon: ChartSplineIcon,
		title: "No timeline yet",
		description: "The latest vital signs, then vitals, infusions, ventilator settings, labs and events on one time axis, will appear here.",
	},
	{
		id: "labs",
		label: "Labs",
		icon: FlaskConicalIcon,
		title: "No labs yet",
		description: "Results and microbiology from the hospital's record will appear here.",
	},
	{
		id: "chart",
		label: "Chart",
		icon: BookOpenIcon,
		title: "Nothing in the chart yet",
		description: "The reason for admission, problems, history, allergies, home medications and imaging reports from the hospital's record will appear here.",
	},
	{
		id: "care-plan",
		label: "Care Plan",
		icon: ListChecksIcon,
		title: "No care plan yet",
		description: "The hospital's plan of care and the pathways sent from Intercept will appear here.",
	},
	{
		id: "sepsis",
		label: "Sepsis",
		icon: GermIcon,
		title: "No sepsis screening yet",
		description: "Screening criteria, validation and bundle tracking for this patient will appear here.",
	},
	{
		id: "discharge",
		label: "Discharge",
		icon: DoorOpenIcon,
		title: "No discharge plan yet",
		description: "The primary-care handoff, follow-up, social needs and referrals for discharge will appear here.",
	},
	{
		id: "medications",
		label: "Medications",
		icon: PillIcon,
		title: "No medications yet",
		description: "Scheduled, as-needed and continuous medications from the hospital's record will appear here.",
	},
	{
		id: "orders",
		label: "Orders",
		icon: ClipboardListIcon,
		title: "No orders yet",
		description: "Active orders and order recommendations will appear here.",
	},
	{
		id: "notes",
		label: "Notes",
		icon: FileTextIcon,
		title: "No notes yet",
		description: "Notes from the hospital's record and Intercept notes will appear here, newest first.",
	},
	{
		id: "emr",
		label: "EMR",
		icon: HospitalIcon,
		title: "Nothing from the EMR yet",
		description: "The patient's record in the hospital's EMR will appear here, where the hospital allows it.",
	},
	{
		id: "camera",
		label: "Live Camera",
		icon: VideoIcon,
		title: "Camera is off",
		description: "The bedside camera will appear here when you start a video consult.",
	},
	{
		id: "messages",
		label: "Messages",
		icon: MessageCircleTextIcon,
		title: "No messages yet",
		description: "Conversations with the hospital's staff about this patient will appear here.",
	},
];

/** The Patient Header's badges: safety first, in words (PRD PDP-011), then the patient's tags. */
/** "Full code": no limit on resuscitation, every patient's default. */
const isFullCode = (codeStatus?: string) => codeStatus?.trim().toLowerCase() === "full code";

function patientBadges(patient: PatientDetailsPatient, record?: PatientRecord): NonNullable<PatientHeaderProps["tags"]> {
	const allergies = record?.allergies;
	// A card tag that repeats the record's code status or isolation ("DNR", "Contact isolation") shows once, as the
	// safety badge.
	const shown = [record?.codeStatus, record?.isolation].map((label) => label?.toLowerCase());
	// intercept.ds `Patient Header` (`1191:3147`, Nov 5, 2026): every tag is Badge `outline` (PatientHeader's default),
	// the words carry the meaning (PRD PDP-011); the interventions come first, then the safety tags.
	return [
		// Every flag opens its popover here too. The sepsis status's flag leads, as on the cards (`withSepsisFlag`).
		...(withSepsisFlag(patient.tags, record) ?? [])
			.filter(({ label }) => !shown.includes(label.toLowerCase()))
			.map(({ label, details }) => ({ label, details: details ?? flagDetails(label, record) })),
		// The safety badges open what's behind them too, as every flag does (Nov 5, 2026, user's call): the code status
		// order, the allergy list, the isolation order, or "Nothing more on this in the record".
		// Full code, the default (everything is done if the heart or breathing stops), isn't a tag (Nov 5, 2026, user's
		// call): only a limit on it (DNR, DNR/DNI) or not knowing it changes what the team does.
		...[
			...(isFullCode(record?.codeStatus) ? [] : [record?.codeStatus ?? "Code status unknown"]),
			allergies === undefined
				? "Allergies unknown"
				: allergies.length
					? `${allergies.length === 1 ? "Allergy" : "Allergies"}: ${allergies.join(", ")}`
					: "No known allergies",
			...(record?.isolation ? [record.isolation] : []),
		].map((label) => ({ label, details: flagDetails(label, record) })),
	];
}

/** The bar's alert pill from the patient's open alerts, as on the cards: the worst severity and how many are open. */
function alertPill(alerts: TriageAlert[]): PatientHeaderProps["alert"] {
	const open = alerts.filter(isOpenAlert).sort(compareTriageAlerts);
	return open.length ? { variant: open[0].severity, count: open.length } : undefined;
}

// The header's Alerts column counts every alert that fired in this window, resolved ones included.
const RECENT_ALERT_HOURS = 12;

/** "Alerts · 6 alerts in last 12 h": the patient's alerts fired in the last 12 h, each once. */
function recentAlertCount(alerts: TriageAlert[]): NonNullable<PatientHeaderProps["recentAlerts"]> {
	const since = Date.now() - RECENT_ALERT_HOURS * 3_600_000;
	const ids = new Set(alerts.filter((alert) => Date.parse(alert.firedAt) >= since).map((alert) => alert.id));
	return { count: ids.size, period: `${RECENT_ALERT_HOURS} h` };
}

/** The newest line of the patient's live feed, for its button right of the tabs. */
function latestFeedLine(entries: ReturnType<typeof patientFeedEntries>) {
	return entries.reduce<(typeof entries)[number] | undefined>(
		(newest, entry) => (!newest || Date.parse(entry.at) > Date.parse(newest.at) ? entry : newest),
		undefined,
	)?.title;
}

/** The header's alert box breakdown: the patient's open alerts by severity ("1 critical · 1 low"). */
function alertCountsBySeverity(alerts: TriageAlert[]): NonNullable<PatientHeaderProps["alertCounts"]> {
	const counts: NonNullable<PatientHeaderProps["alertCounts"]> = {};
	for (const alert of alerts.filter(isOpenAlert)) counts[alert.severity] = (counts[alert.severity] ?? 0) + 1;
	return counts;
}

/** The Create menu, the header's "+" (PRD PDP-014; Nov 9, 2026, user's call: out of "…"). */
const createActions: { label: string; icon: React.ComponentType<React.SVGProps<SVGSVGElement>>; action: PatientAction }[] = [
	{ label: "New note", icon: FilePenLineIcon, action: "new-note" },
	// Opens Order Entry in context (Nov 13, 2026, user's call).
	{ label: "New order", icon: ClipboardPlusIcon, action: "new-order" },
	// A follow-up for the bedside or the clinician, with a due time, and a specialist consult for this patient (Nov 13,
	// 2026, user's call).
	{ label: "New task", icon: ListTodoIcon, action: "new-task" },
	// "Request specialist", not "Request consult": a consult request is a hospital calling the hub (PRD Specialty Care
	// Access SCA-OD-10).
	{ label: "Request specialist", icon: StethoscopeIcon, action: "consult-request" },
	// A referral outside the discharge workflow, a care pathway without waiting for an alert, and the minutes toward the
	// critical care attestation (Nov 13, 2026, user's call: "add them now"; whether all belong here is open, PDP-014).
	{ label: "New referral", icon: SendIcon, action: "new-referral" },
	{ label: "Start pathway", icon: GitForkIcon, action: "start-pathway" },
	{ label: "Log critical care time", icon: ClockPlusIcon, action: "log-time" },
	// A plain-language update to the patient's designated family contact, drafted by Intercept Live (PRD Family update
	// FAM-020), with the family message icon (intercept.ds `message-family`).
	{ label: "Update family", icon: MessageFamilyIcon, action: "family-update" },
	{ label: "Prepare handoff", icon: ArrowRightLeftIcon, action: "handoff" },
];

/**
 * The "…" menu's own items, after the patient's actions (PRD PDP-014 More). Admission note opens the note the patient
 * was admitted with, the original clinical documentation.
 */
const moreActions: { label: string; icon: LucideIcon; action: PatientAction }[] = [
	{ label: "Admission note", icon: FileTextIcon, action: "admission-note" },
	{ label: "Share patient link", icon: LinkIcon, action: "copy-link" },
];

/** A section's content from the patient's record, or null when the record has nothing for it. */
function sectionContent(
	id: Exclude<SectionId, "overview">,
	{
		patient,
		record,
		monitor,
		onAction,
		onDischargeDecision,
		onTransitionDecision,
		onShowSection,
		carePlanPathways,
		timelineAlerts,
		onOpenAlert,
		labTrendRequest,
		noteRequest,
		onShowNote,
		onOrderAction,
		orderSets,
		clinician,
		messages,
		familyContact,
	}: Pick<
		PatientDetailsProps,
		"patient" | "record" | "monitor" | "onAction" | "onDischargeDecision" | "onTransitionDecision" | "messages"
	> & {
		/** The patient's family contact, for the Chart's Family contact card (PRD Family update FAM-011). */
		familyContact?: FamilyContactSource;
		/** A decision on an Orders recommendation (`order-decisions.ts`): a specialist's goes back to its consult too (SCA-052). */
		onOrderAction?: (recommendation: OrderRecommendation, action: OrderRecommendationAction) => void;
		/** The order sets the patient's alerts suggest, for Orders, until they're decided (PDR-061). */
		orderSets?: SuggestedOrderSet[];
		/** The signed-in clinician: what they may do with orders, and which wait for their co-signature (PDR-062). */
		clinician: OrderDecider;
		onShowSection: (id: SectionId) => void;
		/** Every alert the patient had (live, left and history), for the Timeline's events lane. */
		timelineAlerts: TriageAlert[];
		/** Opens an open alert in the alert modal, from its bell on the Timeline. */
		onOpenAlert?: (alertId: string) => void;
		/** Every pathway the patient's alerts brought, for the Care Plan tab: each under the problem it treats. */
		carePlanPathways: OverviewPathway[];
		/** The lab an Overview tile asked Lab trends to chart. */
		labTrendRequest?: LabTrendsRequest;
		/** The note another tab asked the Notes tab to open (the Chart's "View functional assessment"). */
		noteRequest?: NotesRequest;
		/** Opens the Notes tab on a note. Without it, the Notes tab opens on its newest note. */
		onShowNote?: (noteId: string) => void;
	},
): React.ReactNode {
	switch (id) {
		case "labs":
			// The labs' AI summary and the key labs across the top, then Lab trends, then the results and microbiology
			// (Intercept-Live `320:9153`, Nov 25, 2026).
			return record?.chart ? (
				<LabsSection
					chart={record.chart}
					summary={
						record.labsBrief ? (
							<PatientBriefBanner
								patient={patient}
								brief={record.labsBrief}
								title='Labs summary'
								label='AI labs summary'
								question="Summarize what's behind the labs summary"
							/>
						) : undefined
					}
					keyLabs={record.labs}
					trends={record.labTrends}
					encounterStart={record.admittedAt}
					trendRequest={labTrendRequest}
				/>
			) : null;
		case "chart":
			// The code status, precautions and care plan statuses come from the rest of the record, so the tab never
			// contradicts the header, the orders or the Care Plan tab. "View admission note" is the "…" menu's Admission note.
			return record?.chart ? (
				<ChartSection
					chart={chartWithRecord(record.chart, record)}
					patientId={patient.id}
					onOpenAdmissionNote={onAction ? () => onAction("admission-note") : undefined}
					onShowMedications={() => onShowSection("medications")}
					onOpenNote={onShowNote ?? (() => onShowSection("notes"))}
					onShowOrders={() => onShowSection("orders")}
					onShowRecord={() => onShowSection("emr")}
					familyContact={familyContact}
				/>
			) : null;
		case "care-plan":
			return record?.planOfCare || record?.carePlan || carePlanPathways.length ? (
				<CarePlanSection record={record} pathways={carePlanPathways} />
			) : null;
		case "timeline":
			// The activity log and the patient's alerts on the events lane, so each decision lines up with the vitals. The
			// latest values are the Timeline's Previous and Now columns (Nov 24, 2026, Figma `311:8791`), live from the
			// monitor; the tiles stay only for a record with vitals and no timeline. The lab lanes are the Labs tab's results
			// (`withLabLanes`), so the two tabs never disagree.
			return record?.timeline ? (
				<TimelineSection
					timeline={withAlertEvents(
						withActivityEvents(withLabLanes(record.timeline, record.chart, record.labTrends), record.activity),
						timelineAlerts,
					)}
					lastViewedAt={record.brief?.lastViewedAt}
					liveVitals={monitor?.vitals}
					onOpenAlert={onOpenAlert}
				/>
			) : record?.vitals ? (
				<LatestVitals vitals={record.vitals} monitor={monitor} />
			) : null;
		case "medications":
			// An infusion's pump values are on the Timeline.
			return record?.medications ? (
				<MedicationsSection medications={record.medications} onShowPumpValues={() => onShowSection("timeline")} />
			) : null;
		case "orders":
			return record?.orders ? (
				<OrdersSection
					orders={record.orders}
					role={clinician.role}
					userName={clinician.name}
					orderSets={orderSets}
					onRecommendationAction={onOrderAction}
				/>
			) : null;
		case "discharge":
			return record?.discharge || record?.transition ? (
				<DischargeSection
					transition={record.transition}
					discharge={record.discharge}
					patientName={[`${patient.firstName ?? ""} ${patient.lastName}`.trim(), patient.age, patient.sex]
						.filter(Boolean)
						.join(", ")}
					onTransitionDecision={onTransitionDecision}
					onDischargeDecision={onDischargeDecision}
				/>
			) : null;
		case "emr":
			return record?.emr ? <EpicSection emr={record.emr} /> : null;
		case "notes":
			// New note opens the note editor here, filled from the record and the live monitor (PRD Patient details — Notes NTE-004).
			return record?.notes ? (
				<NotesSection
					notes={record.notes}
					request={noteRequest}
					context={noteContextFrom(record, monitor?.vitals)}
					onNewNote={() => onAction?.("new-note")}
				/>
			) : null;
		case "messages":
			// The Messages page narrowed to the patient (Dec 14, 2026, user's call), keyed by patient so the open conversation
			// and a draft never carry over to the next one.
			return messages ? <MessagesPanel key={patient.id} {...messages} patientId={patient.id} /> : null;
		case "sepsis":
			return record?.sepsis ? <SepsisSection sepsis={record.sepsis} /> : null;
		case "camera":
			return record?.camera ? (
				<CameraSection
					patient={patient}
					camera={record.camera}
					vitals={monitor?.vitals}
					infusions={record.infusions}
					ventilator={record.ventilator}
				/>
			) : null;
	}
}

/** Every tab, in the page's order: Overview, then the sections. */
const patientDetailsTabs: { id: SectionId; label: string }[] = [
	{ id: "overview", label: "Overview" },
	...pendingSections.map(({ id, label }) => ({ id, label })),
];

type PatientDetailsTabProps = Pick<
	PatientDetailsProps,
	"patient" | "record" | "monitor" | "alerts" | "onAction" | "onDischargeDecision" | "onTransitionDecision" | "messages"
> & {
	/** The tab to show. */
	section: SectionId;
	/** Opens another tab, e.g. the Overview's links to Medications and Orders. */
	onShowSection?: (section: SectionId) => void;
};

/**
 * One tab's content alone, as the page shows it under its tab (the same content, padding and empty state), without the
 * page around it: Storybook's per-tab layouts (Patient details › Tabs), so each tab can be reviewed and handed off on
 * its own. No pathways: those come with an alert's consult on the page.
 */
function PatientDetailsTab({
	section,
	patient,
	record: recordProp,
	monitor,
	alerts = [],
	onAction,
	onDischargeDecision,
	onTransitionDecision,
	onShowSection = () => {},
	messages,
}: PatientDetailsTabProps) {
	const record = useRecordWithOrderDecisions(recordProp);
	const clinician = useOrderDecider();
	if (section === "overview") {
		return (
			<ConsultSessionScope patientId={patient.id}>
				<div className='p-6'>
					<PatientOverview patient={patient} record={record} monitor={monitor} onShowSection={onShowSection} />
				</div>
			</ConsultSessionScope>
		);
	}
	const item = pendingSections.find((entry) => entry.id === section)!;
	const content = sectionContent(section, {
		patient,
		record,
		monitor,
		onAction,
		onDischargeDecision,
		onTransitionDecision,
		onShowSection,
		carePlanPathways: [],
		clinician,
		onOrderAction: (recommendation, action) =>
			record?.orders && decideOrder(patient.id, record.orders, recommendation, action, clinician),
		timelineAlerts: [...alerts, ...(record?.alertHistory ?? [])],
		messages,
	});
	return (
		<ConsultSessionScope patientId={patient.id}>
			{content ? (
				<div className={section === "notes" ? "flex h-[48rem]" : section === "messages" ? "flex h-[48rem] flex-col" : "p-6"}>
					{content}
				</div>
			) : (
				<div className='flex p-6'>
					<EmptyState
						className='m-auto py-16'
						headingLevel='h2'
						icon={<item.icon aria-hidden='true' />}
						title={item.title}
						description={item.description}
					/>
				</div>
			)}
		</ConsultSessionScope>
	);
}

const patientName = (patient: Pick<PatientDetailsPatient, "lastName" | "firstName">) =>
	`${patient.lastName}, ${patient.firstName}`;

/* -------------------------------------------------------------------------- */
/* PatientDetails                                                             */
/* -------------------------------------------------------------------------- */

/**
 * One patient's page (PRD Patient details): the Patient Header, then the sections as Line tabs (PDP-OD-02), Overview first.
 * Stepping to another patient keeps the section and announces the new patient to screen readers (PDP-015). The page is
 * in the patient's consult session (`consult-session.tsx`), so its panels, its Care plan and the alert panel share the
 * call, the thread and the pathway.
 */

/**
 * The Patient Header and the tabs on scroll (PRD Patient details PDP-016). The Patient Header and the tabs under it stick
 * to the very top of the canvas as one row, once the app header (which scrolls with the page here) has gone above them.
 * The tabs never leave. A pixel past sticking, the Patient Header minimizes (intercept.ds `patient-header` Minimized),
 * and it grows back when the page is back at the sticking point.
 *
 * **A crossfade on the compositor (Dec 22, 2026, user's calls: the timed size animation was "choppy" on scroll; a
 * scroll-linked crossfade could rest half-way, the full header faded and its tags cut, which the user didn't want; "trigger
 * the transition as soon as the header's top moves 1px up").** Both variants are rendered, the minimized one over the
 * full one. The first pixel the page scrolls past the sticking point sets `--patient-minimize` to 1 (0 again back at the
 * sticking point), and CSS transitions only opacity, a clip and a translate, on the standard curve at
 * `motionDuration.fast` (160ms): the full header fades out as the minimized one fades in, the header's area is clipped
 * from the bottom by the height the header gives up (`--patient-minimize-distance`, the full header's height less the
 * minimized one's), and the tabs move up by the same. The row's own height shrinks by that much on the same 160ms
 * (`--patient-row-height`, the full header and the tabs), so the content under it moves up with the header (Dec 22,
 * 2026, user's call: no empty band under the minimized header). It minimizes only with room to scroll past twice that,
 * so the page getting shorter can't flip it back. The variables are set straight from the scroll and a
 * ResizeObserver, never through React state; React only hears when the row sticks (the shadow) and which variant shows
 * (the other is `inert` and hidden from screen readers). Instant under reduced motion.
 *
 * Gives the page's CSS variables, so what sticks under the row (the Notes list, a note's header) and the sections' scroll
 * margins follow: `--patient-header-top` (where the row sticks), `--patient-sticky-bottom` (the bottom of what shows of
 * it, where what sticks under it goes) and `--patient-sticky-height` (that height).
 */
function useStickyPatientHeader() {
	// The app header scrolls with the page (it isn't sticky here), so the row sticks at the very top.
	const top = 0;
	const stickyRef = React.useRef<HTMLDivElement>(null);
	// A 0px marker where the row sits in the flow: once it's above the sticky line, the row is stuck.
	const markerRef = React.useRef<HTMLDivElement>(null);
	// The page (`<main>`), which carries the variables for what sticks under the row; the full and the minimized header.
	const rootRef = React.useRef<HTMLElement>(null);
	const fullRef = React.useRef<HTMLDivElement>(null);
	const minimizedRef = React.useRef<HTMLDivElement>(null);
	const tabsRef = React.useRef<HTMLDivElement>(null);
	const [stuck, setStuck] = React.useState(false);
	const [minimized, setMinimized] = React.useState(false);
	// The minimized header mounts in idle time once the page is up (or on the first scroll, if that comes first), so
	// neither opening the page nor scrolling pays for rendering it, and stays.
	const [scrolled, setScrolled] = React.useState(false);
	React.useEffect(() => {
		const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 200));
		const cancel = window.cancelIdleCallback ?? window.clearTimeout;
		const handle = idle(() => setScrolled(true), { timeout: 1000 });
		return () => cancel(handle);
	}, []);
	const update = React.useRef(() => {});

	React.useLayoutEffect(() => {
		const marker = markerRef.current;
		const row = stickyRef.current;
		if (!marker || !row) return;
		const scroller = scrollContainerOf(marker);
		const page = scroller === document.documentElement;
		let last = "";
		let progress = 0;
		const apply = () => {
			const full = fullRef.current?.offsetHeight ?? 0;
			const small = minimizedRef.current?.offsetHeight ?? full;
			const tabs = tabsRef.current?.offsetHeight ?? 0;
			const distance = Math.max(0, full - small);
			const viewTop = page ? 0 : scroller.getBoundingClientRect().top;
			const scrollTop = page ? window.scrollY : scroller.scrollTop;
			// Where the row sticks, as a scroll position: the marker's place in the page, less the sticky line.
			const stickAt = marker.getBoundingClientRect().top - viewTop + scrollTop - top;
			const past = scrollTop - stickAt;
			const maxScroll = page ? document.documentElement.scrollHeight - window.innerHeight : scroller.scrollHeight - scroller.clientHeight;
			// Minimized from the first pixel past the sticking point, the switch itself a short transition in CSS; full again
			// back at the sticking point. The row shrinks with the header, so the page gets shorter by `distance`: it minimizes
			// only with room to scroll past twice that (measured at full size), so the browser pulling the scroll position up
			// at the end of a short page can't bring it back to the sticking point and flip it back and forth.
			if (distance <= 0 || past < 1) progress = 0;
			else if (progress === 0 && maxScroll - stickAt > distance * 2) progress = 1;
			const shown = Math.round(full + tabs - distance * progress);
			const key = `${progress}|${distance}|${shown}|${full + tabs}`;
			if (key !== last) {
				last = key;
				row.style.setProperty("--patient-minimize", `${progress}`);
				row.style.setProperty("--patient-minimize-distance", `${distance}px`);
				row.style.setProperty("--patient-row-height", `${full + tabs}px`);
				rootRef.current?.style.setProperty("--patient-sticky-height", `${shown}px`);
				rootRef.current?.style.setProperty("--patient-sticky-bottom", `${top + shown}px`);
			}
			setStuck(scrollTop > 0 && past >= 0);
			setMinimized(progress === 1);
			if (scrollTop > 0) setScrolled(true);
		};
		update.current = apply;
		apply();
		const observer = new ResizeObserver(apply);
		if (fullRef.current) observer.observe(fullRef.current);
		if (tabsRef.current) observer.observe(tabsRef.current);
		const target = page ? window : scroller;
		target.addEventListener("scroll", apply, { passive: true });
		return () => {
			observer.disconnect();
			target.removeEventListener("scroll", apply);
		};
	}, [top]);

	// Measure the minimized header once it's mounted.
	React.useLayoutEffect(() => {
		const element = minimizedRef.current;
		if (!element) return;
		update.current();
		const observer = new ResizeObserver(() => update.current());
		observer.observe(element);
		return () => observer.disconnect();
	}, [scrolled]);

	// Back to the top of the page, where a tab's content starts under the header. The header and the tabs stick from the
	// top of the page, so a tab's content starts only an app header's height down: any lower place to stop would be the
	// top anyway, with the app header back over the content's first lines.
	const scrollToContentStart = React.useCallback(() => {
		const marker = markerRef.current;
		if (!marker) return;
		const scroller = scrollContainerOf(marker);
		if (scroller === document.documentElement) window.scrollTo({ top: 0, behavior: "instant" });
		else scroller.scrollTo({ top: 0, behavior: "instant" });
	}, []);

	const style = { "--patient-header-top": `${top}px` } as React.CSSProperties;
	return { stickyRef, markerRef, rootRef, fullRef, minimizedRef, tabsRef, stuck, minimized, mountMinimized: scrolled, style, scrollToContentStart };
}

function PatientDetails(props: PatientDetailsProps) {
	return (
		<ConsultSessionScope patientId={props.patient.id}>
			<PatientDetailsContent {...props} />
		</ConsultSessionScope>
	);
}

/** The page, inside the patient's consult session (`PatientDetails`). */
function PatientDetailsContent({
	patient,
	tone,
	record,
	monitor,
	alerts = [],
	leftAlerts = [],
	escalationTargets = [],
	onAlertAction,
	onAction,
	onDischargeDecision,
	onTransitionDecision,
	defaultSection,
	consult,
	defaultConsult,
	defaultPathway,
	pathways,
	specialistRequest,
	specialistConsults,
	messages,
	familyUpdate,
}: PatientDetailsProps) {
	// The conversations read: the app's when it keeps them (Monitoring, shared with the Messages page and the Sidebar),
	// else the page's, so the Messages tab's dot leaves once its conversations are opened either way.
	const [ownReadConversations, setOwnReadConversations] = React.useState<ReadonlySet<string>>(() => new Set());
	const readConversations = messages?.readIds ?? ownReadConversations;
	const onReadConversation = messages?.onRead;
	const patientMessages = React.useMemo<PatientMessagesSource | undefined>(
		() =>
			messages
				? {
						...messages,
						readIds: readConversations,
						onRead: (id) => {
							setOwnReadConversations((ids) => (ids.has(id) ? ids : new Set(ids).add(id)));
							onReadConversation?.(id);
						},
					}
				: undefined,
		[messages, readConversations, onReadConversation],
	);
	const messagesUnread = messagesTabUnread(messages?.conversations, patient.id, readConversations);
	// The tab is in the address (`tab`), so a shared link opens it; one the page doesn't know opens the Overview.
	// An older link's `tab=vitals` opens the Timeline, where the vitals are now.
	const [section, setSection] = useLocationState<SectionId>("tab", (defaultSection as SectionId | undefined) ?? "overview", (value) =>
		value === "vitals"
			? "timeline"
			: value === "overview" || pendingSections.some((item) => item.id === value)
				? (value as SectionId)
				: undefined,
	);
	// An Overview key lab tile opens the Labs tab on its trend (Nov 25, 2026, user's call): the lab, for this patient only.
	const [labTrendRequest, setLabTrendRequest] = React.useState<{ patientId: string; request: LabTrendsRequest }>();
	const openLabTrend = (test: string) => {
		setLabTrendRequest({ patientId: patient.id, request: { test, action: "show", id: Date.now() } });
		setSection("labs");
	};
	// The Chart's "View functional assessment" opens the Notes tab on that note, for this patient only.
	const [noteRequest, setNoteRequest] = React.useState<{ patientId: string; request: NotesRequest }>();
	const openNote = (noteId: string) => {
		setNoteRequest({ patientId: patient.id, request: { noteId, id: Date.now() } });
		setSection("notes");
	};
	// The panels open on the right, in the address too (`panels`: video, alerts, messages, pathway). Alerts, Messages and
	// Pathway are the patient's consult session's; the call's panel is PatientConsultPanels' own, which reports it.
	const [alertsOpen, setAlertsOpen] = useSessionState("alertsOpen", false);
	const [messagesOpen, setMessagesOpen] = useSessionState("messagesOpen", false);
	const [pathwayOpen, setPathwayOpen] = useSessionState("pathwayOpen", false);
	const [feedOpen, setFeedOpen] = useSessionState("feedOpen", false);
	const [videoOpen, setVideoOpen] = React.useState(false);
	const initialPanelsValue = useInitialLocation("panels");
	const initialPanels = React.useMemo(() => parseLocationList(initialPanelsValue), [initialPanelsValue]);
	const hasPathways = Boolean(pathways?.details.length);
	React.useEffect(() => {
		if (initialPanels.includes("alerts")) setAlertsOpen(true);
		if (initialPanels.includes("feed")) setFeedOpen(true);
		if (!consult) return;
		if (initialPanels.includes("messages")) {
			setPathwayOpen(false);
			setMessagesOpen(true);
		} else if (initialPanels.includes("pathway") && hasPathways) {
			setMessagesOpen(false);
			setPathwayOpen(true);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- once, as the page opens from a shared link.
	}, []);
	useLocationReport(
		"panels",
		formatLocationList([
			consult && videoOpen && "video",
			alertsOpen && "alerts",
			feedOpen && "feed",
			consult && messagesOpen && "messages",
			consult && !messagesOpen && pathwayOpen && hasPathways && "pathway",
		]),
	);
	// The pathway the Overview shows: the first alert's, where it is now (the session's, as the panels have it, or the
	// app's), and the way to it: the page's Pathway panel, or the alert without one.
	const navigation = usePatientNavigation();
	// The patient's specialist consults: the app's (Scenario 5's, from its alert) and those sent from this page.
	const patientConsults = usePatientSpecialistConsults(patient.id, specialistRequest, specialistConsults);
	// The Family contact card on the Overview and the Chart (PRD Family update FAM-011), only where the app sends family
	// updates; its Update family opens the panel, as Create › Update family does.
	const familyContact: FamilyContactSource | undefined = familyUpdate
		? { contacts: familyUpdate.contacts, hospital: familyUpdate.hospital, onUpdate: () => askForFamilyUpdate(patient.id) }
		: undefined;
	// The consults sent from this page or ordered in the EHR; Scenario 5's come with their own lines in the record and are
	// decided by its script, on its card.
	const pageConsults = React.useMemo(
		() => patientConsults.filter((item) => !specialistConsults?.some((own) => own.id === item.id)),
		[patientConsults, specialistConsults],
	);
	// Each step of those consults, with who and when, for the Live feed and the Timeline (SCA-064); each opens the consult.
	const consultLines = React.useMemo(
		() =>
			pageConsults.flatMap((item) =>
				item.steps.map((step) => ({
					id: `${item.id}-${step.id}`,
					at: step.at,
					title: `${item.specialty} consult: ${step.label}`,
					detail: step.detail,
					open: () => openSpecialistConsult(patient.id, item.id),
				})),
			),
		[pageConsults, patient.id],
	);
	// They land in Orders and Notes once a recommendation is in (SCA-052, SCA-053), and their steps on the Timeline's
	// events lane, as care events.
	const consultRecord = React.useMemo(() => {
		const withConsults = withSpecialistConsults(record, pageConsults, { hospital: patient.hospital });
		if (!withConsults?.timeline || !consultLines.length) return withConsults;
		return {
			...withConsults,
			timeline: {
				...withConsults.timeline,
				events: [
					...withConsults.timeline.events,
					...consultLines.map(
						(line): TimelineEvent => ({
							id: `consult-${line.id}`,
							at: line.at,
							kind: "care",
							label: line.title,
							onSelect: line.open,
							selectLabel: "Open consult",
						}),
					),
				].sort((a, b) => Date.parse(a.at) - Date.parse(b.at)),
			},
		};
	}, [record, pageConsults, consultLines, patient.hospital]);
	// With what was decided on its order recommendations (PDR-061): a specialist's join here, the platform's already have
	// theirs from the layout, which gives every page the same record.
	const decidedRecord = useRecordWithOrderDecisions(consultRecord);
	const clinician = useOrderDecider();
	const onOrderAction = React.useCallback(
		(recommendation: OrderRecommendation, action: OrderRecommendationAction) => {
			if (decidedRecord?.orders) decideOrder(patient.id, decidedRecord.orders, recommendation, action, clinician);
			const suggestion = consultSuggestionOf(recommendation.id);
			if (suggestion && action.type !== "cosign")
				decideSpecialistSuggestion(patient.id, suggestion.consultId, suggestion.itemId, consultDecisionOf(action));
		},
		[patient.id, decidedRecord, clinician],
	);
	// Each family update sent or not sent is a line of the patient's feed (PRD Family update FAM-004).
	const familyUpdates = useFamilyUpdateHistory(patient.id);
	const currentUser = useCurrentUser();
	// The patient's Live feed (UCL LiveFeed), history included: an open alert's lines open it. A consult sent from this
	// page adds its steps as they happen (PRD Specialty Care Access SCA-064), each opening the consult; the app's consults
	// come with their own lines in the record.
	const feedEntries = React.useMemo(
		() => [
			...patientFeedEntries({
				timeline: record?.timeline,
				activity: decidedRecord?.activity,
				alerts: [...alerts, ...leftAlerts, ...(record?.alertHistory ?? [])],
				familyUpdates,
				clinician: currentUser?.name,
				onOpenAlert: navigation ? (alertId) => navigation.openAlert(patient.id, alertId) : undefined,
			}),
			...consultLines.map(
				(line): LiveFeedEntry => ({ id: line.id, at: line.at, kind: "care", title: line.title, detail: line.detail, onSelect: line.open }),
			),
		],
		[record, decidedRecord, alerts, leftAlerts, familyUpdates, currentUser?.name, navigation, patient.id, consultLines],
	);
	const openPathwayPanel = useOpenPathwayPanel();
	const alertPathway = useAlertPathwayPanel();
	const appTagActions = useTagsPopoverActions();
	const fallPathwayInPlace = React.useMemo(
		() =>
			consult && pathways
				? fallPathwayActions(
						alerts,
						(patientId, alertId) => {
							if (patientId === patient.id && alertPathway.shownAlertId !== alertId) alertPathway.toggle(alertId);
						},
						appTagActions,
					)
				: (appTagActions ?? (() => undefined)),
		[consult, pathways, alerts, patient.id, alertPathway, appTagActions],
	);
	const pathwayDetail = pathways?.details[0];
	const [pathwayStatus] = useSessionState<CarePathwayStatus>(
		pathwaySessionKey(pathwayDetail?.alert.id ?? "", "status"),
		pathwayDetail?.pathwayStatus ?? "suggested",
	);
	const overviewPathway = pathwayDetail
		? {
				detail: pathwayDetail,
				status: pathwayStatus,
				// The page's Pathway panel; without one (no consult), the alert, with its pathway (back Nov 11, 2026).
				onOpen: consult
					? openPathwayPanel
					: navigation
						? () => navigation.openAlert(patient.id, pathwayDetail.alert.id)
						: undefined,
			}
		: undefined;
	// The Care Plan tab shows every alert's pathway (Nov 20, 2026), each where the session has it, and opens each in the
	// page's Pathway panel on that alert (or the alert, without the panel).
	const pathwayDetails = pathways?.details ?? [];
	const pathwayStatuses = useSessionValues<CarePathwayStatus>(
		pathwayDetails.map((detail) => pathwaySessionKey(detail.alert.id, "status")),
		pathwayDetails.map((detail) => detail.pathwayStatus ?? "suggested"),
	);
	const pathwayCompletedAt = useSessionValues<string>(
		pathwayDetails.map((detail) => pathwaySessionKey(detail.alert.id, "completedAt")),
		pathwayDetails.map((detail) => detail.pathwayRecord?.completedAt ?? ""),
	);
	const carePlanPathways: OverviewPathway[] = pathwayDetails.map((detail, index) => ({
		detail,
		status: pathwayStatuses[index],
		completedAt: pathwayCompletedAt[index] || undefined,
		onOpen: consult
			? () => alertPathway.show(detail.alert.id)
			: navigation
				? () => navigation.openAlert(patient.id, detail.alert.id)
				: undefined,
	}));
	// The order sets still to decide, for Orders and the Overview's count: each opens in the same Pathway panel.
	const orderSets: SuggestedOrderSet[] = carePlanPathways.flatMap(({ detail, status, onOpen }) =>
		detail.pathway && status === "suggested"
			? [
					{
						id: detail.alert.id,
						title: detail.pathway.title,
						reason: detail.pathway.reason ?? detail.alert.reason ?? detail.alert.title,
						source: detail.pathway.source,
						suggestedAt: detail.alert.firedAt,
						orders: detail.pathway.orders,
						cosigner: detail.pathway.cosigner.name,
						onReview: onOpen,
					},
				]
			: [],
	);
	const ordersToReview = (decidedRecord?.orders?.recommendations.filter((item) => !item.outcome).length ?? 0) + orderSets.length;
	// Sepsis is a section only once the patient has a sepsis case, Suspected or Confirmed, or one rejected or excluded
	// (PRD PDS-080; Sepsis risk alone has none: nothing is being evaluated yet), Discharge only once the
	// discharge workflow has something for it: a transition of care (Scenario 6) or social needs (Scenario 2, step 6).
	// The hospital's record tab is always "EMR", whatever its system (Meditech, Epic, Cerner…; Nov 11, 2026, user's call);
	// its empty state names the system when the record knows it.
	const sections = pendingSections
		.filter((item) => item.id !== "sepsis" || record?.sepsis)
		.filter((item) => item.id !== "discharge" || record?.discharge || record?.transition)
		.map((item) => (item.id === "emr" && record?.emr ? { ...item, title: `Nothing from ${record.emr.name} yet` } : item));
	const shownSection = sections.some((item) => item.id === section) ? section : "overview";

	// A switch is announced, so it's never mistaken for an update; the first patient isn't (the page title says it).
	const [announcement, setAnnouncement] = React.useState("");
	const now = useCurrentMinute();
	// The header's "View breakdown" and "View alerts" open the Overview and bring the card into view, with focus on it.
	const { prefersReducedMotion } = useMotionPreference();
	const showOverviewCard = (id: string) => {
		setSection("overview");
		requestAnimationFrame(() => {
			const card = document.getElementById(id);
			card?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
			card?.focus({ preventScroll: true });
		});
	};
	const shownId = React.useRef(patient.id);
	React.useEffect(() => {
		if (shownId.current === patient.id) return;
		shownId.current = patient.id;
		setAnnouncement(`${patientName(patient)}${patient.mrn ? `, MRN ${patient.mrn}` : ""}`);
	}, [patient]);

	const stickyHeader = useStickyPatientHeader();
	// One array while the patient and record stay the same: the tag rows re-measure (a forced layout) whenever their tags
	// change, and the page re-renders on every live update.
	const headerTags = React.useMemo(() => patientBadges(patient, record), [patient, record]);
	// Another tab starts at its top (Dec 10, 2026, user's call): opened while the page is scrolled down, it shows from its
	// start, not at the old tab's scroll position. Before paint, so the new tab never shows scrolled.
	const { scrollToContentStart } = stickyHeader;
	const shownBefore = React.useRef(shownSection);
	React.useLayoutEffect(() => {
		if (shownBefore.current === shownSection) return;
		shownBefore.current = shownSection;
		scrollToContentStart();
	}, [shownSection, scrollToContentStart]);

	return (
		// Fall risk's button (the app's, TagsPopoverActionsProvider) opens this patient's fall prevention pathway in the
		// page's Pathway panel, in place, rather than opening the page again (Nov 10, 2026, user's call).
		<TagsPopoverActionsProvider resolve={fallPathwayInPlace}>
		{/* No scroll anchoring: the sticky row shrinking as the Patient Header minimizes would otherwise scroll the page
		    back by as much, unsticking it and growing it again; the content glides up under it instead. */}
		<main ref={stickyHeader.rootRef} data-patient-id={patient.id} className='flex flex-1 flex-col [overflow-anchor:none]' style={stickyHeader.style}>
			<p aria-live='polite' className='sr-only'>
				{announcement}
			</p>
			{/* Keyed by patient: switching patient ends the call and closes both panels. */}
			{consult ? (
				<PatientConsultPanels
					key={patient.id}
					data={consult}
					// A shared link's `panels=video` opens the call's panel, calling the bedside, as Video consult does.
					defaultConsult={defaultConsult ?? (initialPanels.includes("video") ? "connecting" : undefined)}
					onConsultOpenChange={setVideoOpen}
					defaultPathway={defaultPathway}
					pathways={pathways}
					onOpenConsult={() => onAction?.("video-consult")}
					onOpenMessages={() => onAction?.("messages")}
				/>
			) : null}
			{/* The header's View alerts opens every alert here, the unresolved at the top (Nov 9, 2026, user's call). */}
			<PatientAlertsPanel>
				<AlertsSection
					id='patient-alerts-list'
					patientId={patient.id}
					alerts={alerts}
					// Every alert the patient had stays here (Nov 10, 2026, user's call): the ones the feed resolved, then the
					// record's history.
					history={[...leftAlerts, ...(record?.alertHistory ?? [])]}
					escalationTargets={escalationTargets}
					onAlertAction={onAlertAction}
					allResolved
					// Each alert that comes with a pathway opens it right of the panel, Alerts staying open.
					pathwayAlertIds={pathways?.details.map((detail) => detail.alert.id)}
					pathwayShownId={alertPathway.shownAlertId}
					onTogglePathway={alertPathway.toggle}
					// An alert's bar opens the alert modal and closes this panel (Nov 13, 2026, user's call).
					onAlertOpened={() => setAlertsOpen(false)}
				/>
			</PatientAlertsPanel>
			{/* The header's Live feed: this patient's log, history included (Nov 11, 2026, user's calls). */}
			<PatientLiveFeedPanel entries={feedEntries} />
			{/* The Create menu's Request specialist and the Overview's consults (PRD Specialty Care Access §3, SCA-060). Keyed
			    by patient, as the call's panels. */}
			{/* Create › Update family (PRD Family update FAM-020). Keyed by patient, as the other panels. */}
			{familyUpdate ? <PatientFamilyUpdatePanel key={patient.id} patientId={patient.id} source={familyUpdate} /> : null}
			{specialistRequest || patientConsults.length ? (
				<PatientSpecialistConsultPanel
					key={patient.id}
					patientId={patient.id}
					source={specialistRequest}
					consults={specialistConsults}
					onDecide={() => setSection("orders")}
				/>
			) : null}

			<Tabs
				value={shownSection}
				onValueChange={(value) => setSection(value as SectionId)}
				className='flex flex-1 flex-col gap-0'
			>
				{/* The Patient Header (16px below the app header: its own padding, intercept.ds `patient-header` `1746:4050`) and
				    the tabs under it stick to the very top of the canvas as one row (`useStickyPatientHeader`; PRD PDP-016), once
				    the app header, which scrolls with the page here, has gone above them. The tabs stay. A pixel past that, the
				    full header crossfades into the minimized one (160ms), the header's area clipped and the tabs moving up by the
				    height it gives up, and the row shrinking by the same so the content follows. Inside Tabs, so it can stick for the whole page beside the tab panels.
				    Above the page's own raised layers (z-15), under the app header (z-20). */}
				<div ref={stickyHeader.markerRef} aria-hidden='true' />
				<div
					ref={stickyHeader.stickyRef}
					className='pointer-events-none sticky top-(--patient-header-top) z-15 h-[calc(var(--patient-row-height,auto)-var(--patient-minimize,0)*var(--patient-minimize-distance,0px))] transition-[height] duration-160 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none'
				>
					<div className='pointer-events-auto relative bg-background transition-[clip-path] duration-160 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none [clip-path:inset(0_0_calc(var(--patient-minimize,0)*var(--patient-minimize-distance,0px))_0)]'>
						<div
							ref={stickyHeader.fullRef}
							className='transition-opacity duration-160 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none'
							style={{ opacity: "calc(1 - var(--patient-minimize, 0))" }}
							inert={stickyHeader.minimized}
							aria-hidden={stickyHeader.minimized || undefined}
						>
							<PatientHeader
								variant='default'
								lastName={patient.lastName}
								firstName={patient.firstName}
								photo={record?.photo}
								initials={patientInitials(patient)}
								tone={tone ?? avatarTone(patient.id)}
								mrn={patient.mrn}
								sex={patient.sex}
								age={patient.age}
								hospital={patient.hospital}
								unit={patient.unit}
								room={patient.room}
								bed={patient.bed}
								account={record?.account}
								icuStay={record?.icuStay}
								admittedAt={record?.admittedAt}
								tags={headerTags}
								acuity={patient.acuity}
								trajectory={patient.trajectory}
								alert={alertPill(alerts)}
								alertCounts={alertCountsBySeverity(alerts)}
								clinicalStatus={record?.clinicalStatus}
								recentAlerts={recentAlertCount([...alerts, ...leftAlerts, ...(record?.alertHistory ?? [])])}
								onViewAlerts={() => setAlertsOpen((open) => !open)}
								alertsOpen={alertsOpen}
							/>
						</div>
						{stickyHeader.mountMinimized ? (
							<div
								ref={stickyHeader.minimizedRef}
								className='absolute inset-x-0 top-0 transition-opacity duration-160 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none'
								style={{ opacity: "var(--patient-minimize, 0)" }}
								inert={!stickyHeader.minimized}
								aria-hidden={!stickyHeader.minimized || undefined}
							>
								<PatientHeader
									variant='minimized'
									lastName={patient.lastName}
									firstName={patient.firstName}
									photo={record?.photo}
									initials={patientInitials(patient)}
									tone={tone ?? avatarTone(patient.id)}
									mrn={patient.mrn}
									sex={patient.sex}
									age={patient.age}
									hospital={patient.hospital}
									unit={patient.unit}
									room={patient.room}
									bed={patient.bed}
									account={record?.account}
									icuStay={record?.icuStay}
									admittedAt={record?.admittedAt}
									tags={headerTags}
									acuity={patient.acuity}
									trajectory={patient.trajectory}
									alert={alertPill(alerts)}
									alertCounts={alertCountsBySeverity(alerts)}
									clinicalStatus={record?.clinicalStatus}
									recentAlerts={recentAlertCount([...alerts, ...leftAlerts, ...(record?.alertHistory ?? [])])}
									onViewAlerts={() => setAlertsOpen((open) => !open)}
									alertsOpen={alertsOpen}
								/>
							</div>
						) : null}
					</div>
					{/* The tabs, then the patient's Live feed at the right end, as on Monitoring: the newest line, a chevron, the
					    panel it opens (Nov 11, 2026, user's call: it left the Patient Header). */}
					<div
						ref={stickyHeader.tabsRef}
						className={cn(
							"pointer-events-auto relative flex translate-y-[calc(var(--patient-minimize,0)*var(--patient-minimize-distance,0px)*-1)] items-center justify-between gap-4 border-y border-border bg-background px-4 transition-[translate,box-shadow] duration-160 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
							stickyHeader.stuck ? "shadow-sm" : "shadow-none",
						)}
					>
						<TabsList variant='line' size='lg' aria-label='Patient sections'>
							<TabsTrigger value='overview'>Overview</TabsTrigger>
							{sections.map((item) =>
								item.id === "messages" ? (
									// Unread messages about the patient put a dot on the tab, red when one is urgent (MSG-026).
									// Named as the Sidebar names its items ("Messages, Urgent unread messages"); the dot is hidden.
									<TabsTrigger
										key={item.id}
										value={item.id}
										aria-label={messagesUnread ? `${item.label}, ${messagesTabDot[messagesUnread].label}` : undefined}
									>
										<span className='relative'>
											{item.label}
											<MessagesTabDot unread={messagesUnread} />
										</span>
									</TabsTrigger>
								) : (
									<TabsTrigger key={item.id} value={item.id}>
										{item.label}
									</TabsTrigger>
								),
							)}
						</TabsList>
						<LiveFeedButton
							change={latestFeedLine(feedEntries)}
							open={feedOpen}
							onOpen={() => setFeedOpen((open) => !open)}
							controls='patient-live-feed'
						/>
					</div>
				</div>
				<TabsContent value='overview' className='p-6'>
					<PatientOverview
						patient={patient}
						record={decidedRecord}
						monitor={monitor}
						onShowSection={setSection}
						ordersToReview={ordersToReview}
						ordersToCosign={toCosign(decidedRecord?.orders, clinician).length}
						pathway={overviewPathway}
						onOpenLabTrend={openLabTrend}
						consults={patientConsults}
						onOpenConsult={(id) => openSpecialistConsult(patient.id, id)}
						family={familyContact}
					/>
				</TabsContent>
				{sections.map((item) => {
					const content = sectionContent(item.id, {
						patient,
						record: decidedRecord,
						monitor,
						onAction,
						onDischargeDecision,
						onTransitionDecision,
						onOrderAction,
						orderSets,
						clinician,
						onShowSection: setSection,
						carePlanPathways,
						timelineAlerts: [...alerts, ...leftAlerts, ...(record?.alertHistory ?? [])],
						onOpenAlert: navigation ? (alertId) => navigation.openAlert(patient.id, alertId) : undefined,
						labTrendRequest: labTrendRequest?.patientId === patient.id ? labTrendRequest.request : undefined,
						noteRequest: noteRequest?.patientId === patient.id ? noteRequest.request : undefined,
						onShowNote: openNote,
						messages: patientMessages,
						familyContact,
					});
					// Keyed by patient, so a section's local state (an open form, an accepted recommendation) never
					// carries over to the next patient. Block, not flex: the sections are size containers, which a flex
					// row would shrink to nothing.
					// Notes is two panes edge to edge under the tabs (intercept.ds `1516:405`), so it takes no padding and the
					// tab's full height; the other sections sit 24px in. Messages is the Messages page's columns edge to edge,
					// down to the screen's bottom under the sticky Patient Header and tabs, so the message box stays in view and
					// each column scrolls on its own (DESIGN.md "A patient's Messages tab fills the screen").
					return content ? (
						<TabsContent
							key={`${item.id}-${patient.id}`}
							value={item.id}
							className={
								item.id === "notes"
									? "flex flex-1"
									: item.id === "messages"
										? "flex h-[calc(100dvh-var(--patient-sticky-bottom))] min-h-[32rem] flex-col"
										: "p-6"
							}
						>
							{content}
						</TabsContent>
					) : (
						<TabsContent key={item.id} value={item.id} className='flex flex-1 p-6'>
							<EmptyState
								className='m-auto py-16'
								headingLevel='h2'
								icon={<item.icon aria-hidden='true' />}
								title={item.title}
								description={item.description}
							/>
						</TabsContent>
					);
				})}
			</Tabs>
		</main>
		</TagsPopoverActionsProvider>
	);
}

/* -------------------------------------------------------------------------- */
/* Assembling a patient for the shell                                         */
/* -------------------------------------------------------------------------- */

type PatientDetailsSources = {
	/** The census's patients: identity, location, acuity and tags. */
	patients?: PatientDetailsPatient[];
	/** The monitoring panel's patients: live values, and identity for a patient the census doesn't list. */
	monitoringPatients?: (PatientDetailsPatient & PatientMonitorData)[];
	records?: PatientRecord[];
	alerts?: TriageAlert[];
	escalationTargets?: EscalationTarget[];
	onAlertAction?: (alertId: string, action: TriageAlertAction) => void;
	onAction?: (patientId: string, action: PatientAction, target?: PatientActionTarget) => void;
	/** A referral in a patient's Discharge section, by patient. */
	onDischargeDecision?: (patientId: string, decision: DischargeDecision) => void;
	/** A primary-care handoff sent from a patient's Discharge section, by patient (Scenario 6). */
	onTransitionDecision?: (patientId: string, decision: TransitionDecision) => void;
	/** Each patient's video consult and thread with the bedside nurse, for the page's Video consult and Messages panels. */
	consults?: PatientConsultData[];
	/**
	 * The alerts' details, as the alert panel shows them: a patient's alerts that come with a pathway give their page's
	 * Pathway panel and Care plan (Nov 6, 2026).
	 */
	alertDetails?: AlertDetailData[];
	/** A pathway accepted, declined or written on a patient's page, by alert, as from the alert panel. */
	onPathwayDecision?: (alertId: string, decision: CarePathwayDecision, detail: AlertDetailData) => void;
	/** Keep or transfer decided on a patient's page, by alert. */
	onTransferDecision?: (alertId: string, decision: KeepOrTransferDecision, detail: AlertDetailData) => void;
	/** A sepsis bundle check confirmed or undone on a patient's page, by alert. */
	onBundleDecision?: (alertId: string, decision: BundleDecision) => void;
	/** The app's avatar colors (`shared/patient-tones.tsx`). Without them, dealt over `patients` and `monitoringPatients`. */
	tones?: ReadonlyMap<string, AvatarTone>;
	/**
	 * Intercept's specialist network (PRD Specialty Care Access §4.2): with it, the Create menu's Request specialist opens
	 * the request form on the patient's page.
	 */
	specialistNetwork?: SpecialistNetwork;
	/** What Intercept drafts for a patient's request, by patient id (SCA-080). */
	specialistRequestDrafts?: Record<string, SpecialistRequestDraft>;
	/** A request sent, by patient. */
	onSpecialistRequest?: (patientId: string, request: SentSpecialistRequest) => void;
	/** The specialists' answers (the consult service; the prototype's simulation). */
	respondToSpecialistRequest?: RespondToSpecialistRequest;
	/** The AI Notetaker's draft of a consult's recommendation (SCA-043): the specialist's form, and the prototype's delivery. */
	draftSpecialistRecommendation?: DraftRecommendation;
	/** A consult order from the hospital's EHR (SCA-015): the prototype's Prototype › EHR consult order places it. */
	ehrConsultOrder?: EhrConsultOrderSource;
	/** The clinician's conversations, as the Messages page has them: each patient's Messages tab shows theirs. */
	messages?: PatientMessagesSource;
	/**
	 * Each patient's family contacts on the hospital's record, by patient id, the designated one first (PRD Family update
	 * FAM-010): with them, a patient page's
	 * Create › Update family opens the family update panel. A patient without one shows No contact.
	 */
	familyContacts?: Record<string, FamilyContact[]>;
	/** What Intercept Live drafts for a patient's family from their record as it stands (FAM-031); none: Couldn't draft. */
	draftFamilyUpdate?: (patientId: string, record?: PatientRecord) => FamilyUpdateDraft | undefined;
};

/**
 * The patient's consult with the bedside connection their alert carries (its photos: the BiPAP screen, the blood gases;
 * low-bandwidth mode), when the consult has none of its own. The pathway is decided on this page since Nov 10, 2026, so
 * what the bedside sends with its beats (Scenario 2's resolution) has to reach this page's thread too.
 */
function withAlertConnection(consult: PatientConsultData | undefined, details: AlertDetailData[]) {
	const connection = details.find((detail) => detail.connection)?.connection;
	return consult && connection && !consult.connection ? { ...consult, connection } : consult;
}

/**
 * A patient's alerts that come with a pathway, a sepsis bundle, a protocol or a transfer they need (Scenario 5's stroke),
 * with each alert as it stands now: the open ones first, most urgent first (the alert their cards show), then the rest,
 * newest first.
 */
function patientPathwayDetails(patientId: string, details: AlertDetailData[], alerts: TriageAlert[]) {
	return details
		.filter((detail) => detail.alert.patientId === patientId && (detail.pathway || detail.bundle || detail.protocol || detail.transfer?.mode === "transfer"))
		.map((detail) => ({ ...detail, alert: alerts.find((alert) => alert.id === detail.alert.id) ?? detail.alert }))
		.sort(
			(a, b) =>
				Number(isOpenAlert(b.alert)) - Number(isOpenAlert(a.alert)) ||
				(isOpenAlert(a.alert) ? compareTriageAlerts(a.alert, b.alert) : b.alert.firedAt.localeCompare(a.alert.firedAt)),
		);
}

/** The hour a shift ends, as the care team panel reads it: "7 PM", "7:30 AM". */
function shiftEndLabel(endsAt: string) {
	return new Date(endsAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(":00", "");
}

const careTeamMemberData = (member: CareTeamMember): CareTeamPanelMember => ({
	id: `${member.role}-${member.name}`,
	name: member.name,
	role: member.role,
	initials: member.initials,
	photo: member.src,
	tone: member.tone,
	presence: member.presence,
});

/**
 * The care team panel's groups (PRD Care team CTM-010): the hospital's staff, with its shift line and who comes on
 * next, then Intercept's clinicians. The signed-in clinician is left out: they don't call or message themselves.
 * Each person's call (while online: a video consult with the hospital's team, a huddle with Intercept's) and Message go
 * to `report` with who it's for (CTM-021); the shell then opens the call or Messages (`withCareTeamActions`).
 */
function careTeamGroups(
	record: PatientRecord | undefined,
	report?: (
		action: "care-team-huddle" | "care-team-video-consult" | "care-team-message",
		target: PatientActionTarget,
	) => void,
): PatientCareTeamGroup[] {
	const careTeamPanelMember = (member: CareTeamMember): CareTeamPanelMember => {
		const target = { name: member.name, role: member.role };
		const call = member.organization ? "care-team-video-consult" : "care-team-huddle";
		return {
			...careTeamMemberData(member),
			onVideoCall: report ? () => report(call, target) : undefined,
			onMessage: report ? () => report("care-team-message", target) : undefined,
		};
	};
	const team = (record?.careTeam ?? []).filter((member) => !member.you);
	const hospital = team.find((member) => member.organization)?.organization;
	const shift = record?.careTeamShift;
	const groups: PatientCareTeamGroup[] = [];
	const hospitalStaff = team.filter((member) => member.organization);
	if (hospitalStaff.length) {
		groups.push({
			id: "hospital",
			label: `Hospital team · ${hospital}`,
			kind: "hospital",
			organization: hospital,
			members: hospitalStaff.map(careTeamPanelMember),
			shift: shift
				? { label: `Current shift ending at ${shiftEndLabel(shift.endsAt)}`, upcoming: shift.upcoming.map(careTeamPanelMember) }
				: undefined,
		});
	}
	const intercept = team.filter((member) => !member.organization);
	if (intercept.length) groups.push({ id: "intercept", label: "Intercept team", kind: "intercept", members: intercept.map(careTeamPanelMember) });
	return groups;
}

/**
 * A patient's details for the shell's `renderPatientDetails`: their name for the breadcrumb and the page, from the
 * census, the monitoring panel and the patient's record. Null for a patient none of them has.
 */
function patientDetailsView(
	patientId: string,
	// The shell's previous / next isn't shown (Intercept-Live's Patient Header has none); its list feeds the app header's
	// patient list instead.
	stepper: PatientStepper,
	{
		patients = [],
		monitoringPatients = [],
		records = [],
		alerts = [],
		escalationTargets,
		onAlertAction,
		onAction,
		onDischargeDecision,
		onTransitionDecision,
		consults = [],
		alertDetails = [],
		onPathwayDecision,
		onTransferDecision,
		onBundleDecision,
		tones: appTones,
		specialistNetwork,
		specialistRequestDrafts,
		onSpecialistRequest,
		respondToSpecialistRequest,
		draftSpecialistRecommendation,
		ehrConsultOrder,
		messages,
		familyContacts,
		draftFamilyUpdate,
	}: PatientDetailsSources,
): PatientDetailsView | null {
	const find = (id?: string) => patients.find((item) => item.id === id) ?? monitoringPatients.find((item) => item.id === id);
	const patient = find(patientId);
	if (!patient) return null;
	const live = monitoringPatients.find((item) => item.id === patientId);
	const {
		vitals: _vitals,
		limits: _limits,
		alarmPriorities: _alarmPriorities,
		acknowledgedAlarms: _acknowledgedAlarms,
		trends: _trends,
		...identity
	} = patient as PatientDetailsPatient & PatientMonitorData;

	const act = (action: PatientAction) => () => {
		// Request specialist opens the request form on the page, when the network is known (PRD Specialty Care Access §3).
		if (action === "consult-request" && specialistNetwork) askForSpecialistRequest(patientId);
		// Update family opens the family update panel on the page, when the contacts are known (PRD Family update FAM-020).
		if (action === "family-update" && familyContacts) askForFamilyUpdate(patientId);
		// Escalate and Raise concern open the layout's forms, as a card's "…" menu does (PRDs Escalation and Clinician concerns).
		if (action === "escalate") askForPatientForm("escalate", patientId);
		if (action === "raise-concern") askForPatientForm("concern", patientId);
		onAction?.(patientId, action);
	};
	const pathwayDetails = patientPathwayDetails(patientId, alertDetails, alerts);

	// The census list (PRD Census list CNL-001, Nov 30, 2026, user's call: "Census should show all Census always, with
	// current one selected"): every patient in hospital, whatever page the patient was opened from. The source page's
	// patients come first, in its order (the clinician's working order), then the rest of the census; the patient on
	// screen is marked in it. Each with their avatar and score line as on their card (Nov 16, 2026, user's call).
	const tones = appTones ?? avatarTones([...patients, ...monitoringPatients]);
	const censusIds = [...new Set([...(stepper.list ?? []), patientId, ...patients.map((item) => item.id), ...monitoringPatients.map((item) => item.id)])];
	const patientList = censusIds
		.map((id) => find(id))
		.filter((item): item is NonNullable<typeof item> => Boolean(item))
		.map((item) => ({
			id: item.id,
			name: patientName(item),
			location: [item.unit, item.bed, item.hospital].filter(Boolean).join(" · "),
			photo: item.photo ?? records.find((record) => record.id === item.id)?.photo,
			initials: patientInitials(item),
			tone: tones.get(item.id),
			// No alert pill for now (Nov 16, 2026, user's call; PRD Census list CNL-013): CensusList still shows one when given
			// `alert: alertPill(alerts.filter((alert) => alert.patientId === item.id))`.
			acuity: item.acuity,
			trajectory: item.trajectory,
			// The census list is the patients in hospital now: a discharged or transferred patient from Patients' directory
			// stays out of it (PRD Patients CEN-040).
			inHospital: "status" in item && item.status ? patientStatuses[item.status as PatientCensusStatus].inHospital : undefined,
		}));

	const tone = tones.get(patientId);
	return {
		name: patientName(patient),
		// As the header's avatar, for Ask Intercept Live's patient chip.
		avatar: { photo: records.find((item) => item.id === patientId)?.photo, initials: patientInitials(patient), tone },
		patientList,
		tags: patient.tags?.map((tag) => tag.label),
		headerActions: {
			// Video consult and Messages are in the app header since Nov 5, 2026 (intercept.ds `1169:319`, user's call). With
			// the patient's consult, the page runs them instead (its panels, the thread's unread count; `consult-panels.tsx`).
			onVideoConsult: act("video-consult"),
			onOpenMessages: act("messages"),
			unreadMessages: records.find((item) => item.id === patientId)?.unreadMessages,
			onRaiseConcern: act("raise-concern"),
			onEscalate: act("escalate"),
			moreActions: moreActions.map(({ label, icon, action }) => ({ label, icon, onSelect: act(action) })),
			createActions: createActions.map(({ label, icon, action }) => ({ label, icon, onSelect: act(action) })),
			// The patient's care team, after "…" (intercept.ds `1169:319`, Nov 5, 2026, user's call).
			team: records
				.find((item) => item.id === patientId)
				?.careTeam?.map(({ name, initials, src, tone }) => ({ name, initials, src, tone })),
			onOpenTeam: act("care-team"),
		},
		// The care team panel's Request specialist, as the Create menu's: someone the team doesn't have yet.
		onRequestSpecialist: specialistNetwork ? act("consult-request") : undefined,
		// The panel the care team avatars open (PRD Care team); the shell adds the bedside nurse's call and message.
		careTeam: careTeamGroups(
			records.find((item) => item.id === patientId),
			onAction ? (action, target) => onAction(patientId, action, target) : undefined,
		),
		content: (
			<PatientDetails
				patient={identity}
				tone={tone}
				record={records.find((item) => item.id === patientId)}
				monitor={
					live
						? {
								vitals: live.vitals,
								limits: live.limits,
								alarmPriorities: live.alarmPriorities,
								acknowledgedAlarms: live.acknowledgedAlarms,
								trends: live.trends,
							}
						: undefined
				}
				alerts={alerts.filter((alert) => alert.patientId === patientId)}
				// Alerts the feed resolved drop out of `alerts`; their details keep them, so the Alerts panel still lists them.
				leftAlerts={alertDetails
					.filter((detail) => detail.alert.patientId === patientId && !alerts.some((alert) => alert.id === detail.alert.id))
					.map((detail): TriageAlert => ({ ...detail.alert, status: "resolved" }))}
				escalationTargets={escalationTargets}
				onAlertAction={onAlertAction}
				onAction={onAction ? (action) => onAction(patientId, action) : undefined}
				onDischargeDecision={onDischargeDecision ? (decision) => onDischargeDecision(patientId, decision) : undefined}
				onTransitionDecision={onTransitionDecision ? (decision) => onTransitionDecision(patientId, decision) : undefined}
				defaultSection={stepper.section}
				consult={withAlertConnection(
					consults.find((item) => item.patientId === patientId),
					pathwayDetails,
				)}
				defaultConsult={stepper.consult === "answered" ? "live" : undefined}
				defaultPathway={stepper.pathway}
				messages={messages}
				familyUpdate={
					familyContacts
						? {
								patientName: [patient.firstName, patient.lastName].filter(Boolean).join(" "),
								patientFirstName: patient.firstName ?? patient.lastName,
								hospital: patient.hospital ?? "",
								contacts: familyContacts[patientId],
								draft: draftFamilyUpdate?.(
									patientId,
									records.find((item) => item.id === patientId),
								),
								sender: records.find((item) => item.id === patientId)?.careTeam?.find((member) => member.you)?.name,
							}
						: undefined
				}
				specialistConsults={alertDetails
					.filter((detail) => detail.alert.patientId === patientId)
					.flatMap((detail) => (detail.specialistConsult ? [detail.specialistConsult] : []))}
				specialistRequest={
					specialistNetwork
						? {
								patient: {
									id: patientId,
									// As it reads in a sentence: "the consult is on Margaret Hayes's page".
									name: [patient.firstName, patient.lastName].filter(Boolean).join(" "),
									hospital: patient.hospital ?? "",
									location: [patient.unit, patient.room, patient.bed].filter(Boolean).join(" · ") || undefined,
									age: patient.age,
									sex: patient.sex,
									mrn: patient.mrn,
								},
								network: specialistNetwork,
								draft: specialistRequestDrafts?.[patientId],
								onSend: onSpecialistRequest && ((request) => onSpecialistRequest(patientId, request)),
								respond: respondToSpecialistRequest,
								draftRecommendation: draftSpecialistRecommendation,
								ehrConsultOrder,
								// Who places an EHR consult order: the attending of record on the patient's care team.
								attending: records
									.find((item) => item.id === patientId)
									?.careTeam?.filter((member) => member.role === "Attending of record")
									.map((member) => ({ name: member.name, role: member.role }))[0],
							}
						: undefined
				}
				pathways={
					pathwayDetails.length
						? {
								details: pathwayDetails,
								onPathwayDecision,
								onTransferDecision,
								onBundleDecision,
								onDischargeDecision: onDischargeDecision && ((decision) => onDischargeDecision(patientId, decision)),
							}
						: undefined
				}
			/>
		),
	};
}

export {
	PatientDetails,
	PatientDetailsTab,
	patientDetailsTabs,
	patientDetailsView,
	type PatientDetailsTabProps,
	type CareTeamMember,
	type PatientDetailsPatient,
	type PatientDetailsProps,
	type PatientDetailsSources,
	type PatientMessagesSource,
	type PatientInfusion,
	type PatientFallRisk,
	type PatientAllergy,
	type PatientCodeStatusOrder,
	type PatientIsolationOrder,
	type PatientEcmo,
	type PatientLab,
	type PatientAction,
	type PatientBrief,
	type PatientMonitorData,
	type PatientEarlyWarning,
	type PatientFinding,
	type PatientFluids,
	type PatientActionTarget,
	type PatientRecord,
	type SepsisScreen,
	type PatientVentilator,
	type VentilatorSetting,
};
