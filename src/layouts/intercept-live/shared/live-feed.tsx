import * as React from "react";
import { ChevronRightIcon } from "lucide-react";
import { AnimatePresence, motion, type Variants } from "motion/react";

import {
	enterTransition,
	exitTransition,
	motionDistance,
	reducedMotionTransition,
	standardTransition,
	useMotionPreference,
} from "@/lib/motion";

import { LiveFeed, LiveFeedFilter, type LiveFeedFilterId } from "@/components/data-display/live-feed";
import { cn } from "@/lib/utils";

import { useCurrentUser } from "../current-user";
import { newRequestId, requestEscalation } from "../escalation/escalation-store";
import { useDeclinedFamilyUpdates, useSentFamilyUpdates, type FamilyUpdateHistoryEntry } from "../family-update/family-update-store";
import { alertStatusChanges, type EscalationTarget, type TriageAlert, type TriageAlertAction } from "../monitoring/triage-queue";
import type { PatientRecord } from "../patient-details";
import { usePatientNavigation } from "../patient-navigation";
import { PagePanel, SidePanel, sidePanelWidth, useHideToasts } from "../side-panel";
import { patientFeedEntries } from "./live-feed-entries";
import { patientInitials } from "./patient-avatar";
import { usePatientTones } from "./patient-tones";

// The live feed, on the Census and Monitoring pages: the "Live feed: …" button right of the page's summary, and the
// panel it opens right of the canvas: everyone's log (UCL LiveFeed, the same lines as a patient's page, each with its
// patient; Nov 11, 2026, user's calls; the triage queue until then).

/* -------------------------------------------------------------------------- */
/* Alert actions                                                              */
/* -------------------------------------------------------------------------- */

const appliedAction = (action: TriageAlertAction, targets: EscalationTarget[]): Pick<TriageAlert, "status" | "addressed"> => {
	const at = new Date().toISOString();
	const by = action.by?.name;
	switch (action.type) {
		case "acknowledge":
			return { status: "acknowledged", addressed: { at, by } };
		case "unacknowledge":
			return { status: "active", addressed: undefined };
		case "escalate":
			return {
				status: "escalated",
				addressed: {
					at,
					by,
					to: action.targetId,
					toName: targets.find((target) => target.id === action.targetId)?.name,
					note: action.note || undefined,
					snapshot: action.snapshot?.length ? action.snapshot : undefined,
					requestId: action.requestId,
				},
			};
		case "resolve":
			return { status: "resolved", addressed: { at, by, reason: action.reason, note: action.note || undefined } };
		case "decline":
			return { status: "declined", addressed: { at, by, note: action.note || undefined } };
	}
};

/**
 * The page's alerts with the clinician's queue actions applied, so the prototype responds; an app gets the updated
 * alerts back from its API. Only the clinician's actions are kept here, over whatever alerts come in, so alerts that
 * change from outside (a live feed, the Live story) still flow through. `escalationTargets` name who an escalated alert
 * went to, for the live feed. What was done before stays in `statusHistory`, except an acknowledgment that was undone.
 * `snapshotOf` gives the patient's values to an escalation that comes without them, from the alert itself (ESC-012).
 */
function useAddressedAlerts(
	alertsProp: TriageAlert[],
	onAlertAction?: (alertId: string, action: TriageAlertAction) => void,
	escalationTargets: EscalationTarget[] = [],
	snapshotOf?: (patientId: string) => string[],
) {
	const [addressed, setAddressed] = React.useState<Record<string, Pick<TriageAlert, "status" | "addressed" | "statusHistory">>>({});
	const alerts = alertsProp.map((alert) => (addressed[alert.id] ? { ...alert, ...addressed[alert.id] } : alert));
	const handleAlertAction = (alertId: string, taken: TriageAlertAction) => {
		const alert = alertsProp.find((item) => item.id === alertId);
		const snapshot = taken.type === "escalate" && !taken.snapshot && alert ? snapshotOf?.(alert.patientId) : undefined;
		const target = taken.type === "escalate" ? escalationTargets.find((item) => item.id === taken.targetId) : undefined;
		let action: TriageAlertAction = taken.type === "escalate" && snapshot?.length ? { ...taken, snapshot } : taken;
		// An Intercept clinician is asked to accept it (ESC-014); a hospital's charge nurse isn't yet (ESC-OD-04).
		const { by } = taken;
		if (action.type === "escalate" && alert && target?.person && by) {
			const requestId = action.requestId ?? newRequestId();
			action = { ...action, requestId };
			requestEscalation({
				id: requestId,
				patientId: alert.patientId,
				alert,
				targetId: target.id,
				to: target.name,
				person: target.person,
				note: action.note || undefined,
				snapshot: action.snapshot ?? [],
				by,
			});
		}
		setAddressed((current) => {
			const before = alert && { ...alert, ...current[alertId] };
			const statusHistory = action.type === "unacknowledge" ? before?.statusHistory : before && alertStatusChanges(before);
			return { ...current, [alertId]: { ...appliedAction(action, escalationTargets), statusHistory } };
		});
		onAlertAction?.(alertId, action);
	};
	return { alerts, handleAlertAction };
}

/* -------------------------------------------------------------------------- */
/* LiveFeedButton                                                             */
/* -------------------------------------------------------------------------- */

// A ticker: the new change rises in from below while the last one rises out the top, both clipped to the line. The
// travel is more than the 20px line, so each clears it completely.
const feedVariants: Variants = {
	initial: { opacity: 0, y: motionDistance.medium },
	animate: { opacity: 1, y: 0, transition: enterTransition },
	exit: { opacity: 0, y: -motionDistance.medium, transition: exitTransition },
};

const reducedFeedVariants: Variants = {
	initial: { opacity: 0 },
	animate: { opacity: 1, transition: reducedMotionTransition },
	exit: { opacity: 0, transition: reducedMotionTransition },
};

/**
 * The live feed line, right of the page's summary (on a patient's page, right of its tabs; Nov 11, 2026), 14px, 16px on
 * Monitoring (`size`; Nov 11, 2026, user's calls): "Live feed:" in `muted-foreground`, the latest change in
 * `foreground`, then a chevron (Intercept-Live Census `179:8347`; it sat in the hospital bar until Oct 30, 2026); just "Live feed" before the first change. A button that opens and
 * closes the live feed panel, underlined on hover. Each new change rolls in like a ticker: it rises from below the
 * line as the last one rises out the top, at the same time. Both sit in one grid cell, right-aligned, so the leaving
 * one doesn't jump sideways; "Live feed:" glides to the new length. A near-instant cross-fade under reduced motion.
 * Truncates, with the full text in `title`.
 */
function LiveFeedButton({
	change,
	open,
	onOpen,
	controls = "live-feed",
	size = "sm",
}: {
	change?: string;
	open: boolean;
	onOpen: () => void;
	/** The id of the panel it opens. */
	controls?: string;
	/** 14px (`sm`), or 16px (`md`) on Monitoring (Nov 11, 2026, user's call). */
	size?: "sm" | "md";
}) {
	const { prefersReducedMotion, resolve } = useMotionPreference();

	return (
		<button
			type='button'
			onClick={onOpen}
			aria-expanded={open}
			aria-controls={controls}
			title={change ? `Live feed: ${change}` : undefined}
			// Gives up room before the summary does (a high shrink factor), but only down to "Live feed:" and the chevron
			// (its automatic minimum width; the change itself truncates to nothing), so it always stays visible and clickable.
			className={cn(
				"group/feed flex shrink-[100] cursor-pointer items-center gap-2 rounded-sm px-1.5 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
				size === "md" ? "text-base" : "text-sm",
			)}
		>
			<span className='flex min-w-0 items-center'>
				<motion.span
					layout='position'
					transition={resolve(standardTransition)}
					className='shrink-0 whitespace-pre text-muted-foreground group-hover/feed:underline'
				>
					{change ? "Live feed: " : "Live feed"}
				</motion.span>
				{change ? (
					<span className='grid min-w-0 grid-cols-[minmax(0,max-content)] overflow-hidden'>
						<AnimatePresence initial={false}>
							<motion.span
								key={change}
								variants={prefersReducedMotion ? reducedFeedVariants : feedVariants}
								initial='initial'
								animate='animate'
								exit='exit'
								className='col-start-1 row-start-1 min-w-0 max-w-full justify-self-end truncate group-hover/feed:underline'
							>
								{change}
							</motion.span>
						</AnimatePresence>
					</span>
				) : null}
			</span>
			<ChevronRightIcon aria-hidden='true' className='size-4 shrink-0 text-icon' />
		</button>
	);
}

/* -------------------------------------------------------------------------- */
/* LiveFeedPanel                                                              */
/* -------------------------------------------------------------------------- */

/** A patient as the panel names them: the card's identity, location and photo. */
type LiveFeedPanelPatient = {
	id: string;
	lastName: string;
	firstName: string;
	hospital?: string;
	unit?: string;
	bed?: string;
	photo?: string;
};

type LiveFeedPanelProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** The page's alerts, live. */
	alerts: TriageAlert[];
	/** The page's patients: whose lines the feed shows. */
	patients: LiveFeedPanelPatient[];
	/** Their records: each one's timeline, activity and earlier alerts. */
	records?: PatientRecord[];
	/** Opens a patient's page (a line that isn't an open alert's). */
	onOpenPatient?: (patientId: string) => void;
};

/**
 * The live feed panel: everyone's log (UCL LiveFeed), right of the canvas in the shell's page panel slot, like the chat
 * on the left. Each line starts with its patient, as the chat's patient rows: an open alert's line opens the alert (the
 * alert modal, where Acknowledge, Escalate and Resolve are), any other line the patient's page. Its width stays while
 * the page is open.
 */
function LiveFeedPanel({ open, onOpenChange, alerts, patients, records = [], onOpenPatient }: LiveFeedPanelProps) {
	const [width, setWidth] = React.useState<number>(sidePanelWidth.default);
	// The kinds left out with the header's filter (Nov 11, 2026, user's call: a menu as the Messages panel's).
	const [hiddenKinds, setHiddenKinds] = React.useState<LiveFeedFilterId[]>([]);
	const navigation = usePatientNavigation();
	// The feed lists every alert, so the toasts wait (hidden, timers paused) while it's open.
	useHideToasts(open);
	// The app's colors (`patient-tones.tsx`), as on the cards.
	const tones = usePatientTones(patients);
	const clinician = useCurrentUser()?.name;
	// Every family update sent or not sent, each a line of its patient's (PRD Family update FAM-004).
	const sentFamilyUpdates = useSentFamilyUpdates();
	const declinedFamilyUpdates = useDeclinedFamilyUpdates();
	const entries = React.useMemo(() => {
		const familyUpdates: FamilyUpdateHistoryEntry[] = [
			...sentFamilyUpdates.map((update) => ({ kind: "sent" as const, ...update })),
			...declinedFamilyUpdates.map((update) => ({ kind: "not-sent" as const, ...update })),
		];
		return patients.flatMap((patient) => {
			const record = records.find((item) => item.id === patient.id);
			return patientFeedEntries({
				timeline: record?.timeline,
				activity: record?.activity,
				alerts: [...alerts.filter((alert) => alert.patientId === patient.id), ...(record?.alertHistory ?? [])],
				familyUpdates: familyUpdates.filter((update) => update.patientId === patient.id),
				patient: {
					name: `${patient.lastName}, ${patient.firstName}`,
					// "Sidney Regional · MICU Bed 11", as the chat's patient rows.
					detail: [patient.hospital, [patient.unit, patient.bed].filter(Boolean).join(" ")].filter(Boolean).join(" · "),
					photo: patient.photo ?? record?.photo,
					initials: patientInitials(patient),
					tone: tones.get(patient.id),
				},
				clinician,
				onOpenAlert: navigation ? (alertId) => navigation.openAlert(patient.id, alertId) : undefined,
				onOpenPatient: onOpenPatient ? () => onOpenPatient(patient.id) : undefined,
				patientHref: navigation?.patientHref?.(patient.id),
			});
		});
	}, [alerts, patients, records, navigation, onOpenPatient, tones, clinician, sentFamilyUpdates, declinedFamilyUpdates]);

	return (
		<PagePanel>
			<SidePanel
				id='live-feed'
				side='right'
				title='Live feed'
				open={open}
				onOpenChange={onOpenChange}
				width={width}
				onWidthChange={setWidth}
				action={<LiveFeedFilter entries={entries} value={hiddenKinds} onValueChange={setHiddenKinds} size='icon-sm' />}
				className='border-l border-border bg-background'
			>
				{/* The log scrolls under the panel's header, which stays put (as the chat and patient list do). */}
				<LiveFeed
					entries={entries}
					hiddenKinds={hiddenKinds}
					className='scrollbar-soft min-h-0 flex-1 overflow-y-auto px-6 pb-6'
				/>
			</SidePanel>
		</PagePanel>
	);
}

export { LiveFeedButton, LiveFeedPanel, useAddressedAlerts, type LiveFeedPanelPatient, type LiveFeedPanelProps };
