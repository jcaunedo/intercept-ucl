import * as React from "react";

import {
	alertPanelRenderer,
	withAlertFlags,
	type AlertConsultState,
	type AlertDetailData,
	type PatientConsultData,
} from "../alert-panel/alert-panel";
import type { CarePathwayDecision } from "../alert-panel/care-pathway";
import type { DischargeDecision } from "../alert-panel/discharge-plan";
import type { BundleDecision } from "../alert-panel/sepsis-bundle";
import type { KeepOrTransferDecision } from "../alert-panel/keep-or-transfer";
import { InterceptLive, type InterceptLivePage, type InterceptLiveProps, type OpenPatient } from "../intercept-live";
import { MonitoringPanel, type MonitoringPanelProps, type MonitoringPatient } from "../monitoring/monitoring-panel";
import { worstOpenSeverity, type TriageAlert } from "../monitoring/triage-queue";
import { AnalyticsPanel, type AnalyticsPanelProps } from "../analytics/analytics-panel";
import { useRecordsWithOrderDecisions } from "../patient-details/order-decisions";
import { EscalationDialogs } from "../escalation/escalation-dialogs";
import { EscalationNotices } from "../escalation/escalation-notices";
import { findPatient, snapshotOf } from "../escalation/evidence-snapshot";
import { useAlertsWithConcerns, useRecordsWithEscalations, withConcernDetails, type PatientEscalation } from "../escalation/escalation-store";
import { useShiftHandoffData, type ShiftHandoffSource } from "../shift-handoff/shift-handoff-data";
import { useRecordsWithHandoffs } from "../shift-handoff/shift-handoff-store";
import { InboxPanel, type InboxPanelProps } from "../inbox/inbox-panel";
import { PatientTonesProvider, usePatientToneStore } from "../shared/patient-tones";
import { withSepsis } from "../shared/sepsis-status";
import type { TransitionDecision } from "../patient-details/sections/transition-section";
import { seedFamilyQuestions, type FamilyQuestion } from "../family-update/family-update-store";
import { MessagesPanel, type MessagesPanelProps } from "../messages/messages-panel";
import { withBedsideConversations } from "../messages/bedside-conversations";
import { SharedConversationsProvider } from "../messages/shared-conversations";
import { ClinicianNetworkPanel, type ClinicianNetworkPanelProps } from "../marketplace/clinician-network/clinician-network-panel";
import { administrationPages } from "../administration/administration-pages";
import type { AdministrationData } from "../administration/administration-data";
import { ContractsPanel, type ContractsPanelProps } from "../marketplace/contracts/contracts-panel";
import { useNetworkWithAgreements } from "../marketplace/processed-agreements";
import { RequestsPanel, type RequestsPanelProps } from "../marketplace/requests/requests-panel";
import { SchedulePanel, type SchedulePanelProps } from "../schedule/schedule-panel";
import {
	patientDetailsView,
	type PatientAction,
	type PatientActionTarget,
	type PatientDetailsSources,
	type PatientRecord,
} from "../patient-details";
import { AlertToasts, useClosedResolutions, type AlertNotice } from "../shared/alert-toasts";
import { withFlagDetails } from "../shared/flag-details";
import { useAddressedAlerts } from "../shared/live-feed";
import {
	PatientsPanel,
	type CensusHospital,
	type PatientsPanelProps,
	type CensusPatient,
	type CensusUser,
} from "./patients-panel";

type PatientsProps = Omit<InterceptLiveProps, "pages" | "defaultPage" | "shiftHandoff"> &
	Omit<PatientsPanelProps, "records"> &
	// Monitoring's and the shell's: every alert (the triage queue, the cards' alerts, the toasts) and the live feed.
	Pick<MonitoringPanelProps, "alerts" | "escalationTargets" | "onAlertAction" | "liveFeed" | "onOpenLiveFeed" | "groupedView"> & {
		/**
		 * The panel's patients with their live values. With them, the Sidebar's Monitoring opens the Monitoring page, which
		 * takes the same `alerts` for its triage queue and its cards' alert pills.
		 */
		monitoringPatients?: MonitoringPatient[];
		/**
		 * The page shown first, Monitoring by default (the app's default page). The Sidebar switches between Monitoring, the
		 * Census and the pages that aren't built.
		 */
		defaultPage?: InterceptLivePage;
		/** What's known about each patient beyond the card, for their details page. A patient without one shows the card's. */
		patientRecords?: PatientRecord[];
		/** A patient's details opened first, over the default page. */
		defaultPatient?: OpenPatient;
		/** An action in a patient's details header (Look in, Message, Escalate…); a care team action says who it's for. */
		onPatientDetailsAction?: (patientId: string, action: PatientAction, target?: PatientActionTarget) => void;
		/**
		 * What each alert's modal shows by alert id. With them, a monitoring card's alert bar and an alert
		 * toast's maximize button open the alert modal; an alert without one opens the patient.
		 */
		alertDetails?: AlertDetailData[];
		/**
		 * Each patient's video consult without an alert: a card's Video consult opens it when the patient has no active
		 * alert (Nov 4, 2026, user's call). A patient without one opens their details.
		 */
		patientConsults?: PatientConsultData[];
		/** A concern raised from a card or the patient's page (PRD Clinician concerns CNC-020), for Clinical Alerting. It's in the alerts at once. */
		onRaiseConcern?: (concern: TriageAlert) => void;
		/** A patient escalated with no alert attached (ESC-013). One with alerts is `onAlertAction`'s, alert by alert. */
		onEscalatePatient?: (escalation: PatientEscalation) => void;
		/**
		 * Intercept's specialist network, Intercept's drafts and the consult service: with them, a patient page's Create ›
		 * Request specialist opens the request form with the ranked list (PRD Specialty Care Access).
		 */
		specialistRequests?: Pick<
			PatientDetailsSources,
			"specialistNetwork" | "specialistRequestDrafts" | "onSpecialistRequest" | "respondToSpecialistRequest" | "draftSpecialistRecommendation" | "ehrConsultOrder"
		>;
		/**
		 * Each patient's designated family contact and Intercept Live's drafts: with them, a patient page's Create › Update
		 * family opens the family update panel (PRD Family update).
		 */
		familyUpdates?: Pick<PatientDetailsSources, "familyContacts" | "draftFamilyUpdate"> & {
			/** Messages the family sent before the app opened (PRD Family update FAM-021): the Inbox's Family messages. */
			questions?: FamilyQuestion[];
		};
		/** A pathway accepted, declined or written in the alert modal, by alert, with the alert's detail as opened. */
		onPathwayDecision?: (alertId: string, decision: CarePathwayDecision, detail: AlertDetailData) => void;
		/** Keep or transfer decided in the alert modal, by alert (Scenario 1, step 5). */
		onTransferDecision?: (alertId: string, decision: KeepOrTransferDecision, detail: AlertDetailData) => void;
		/**
		 * A discharge referral sent or skipped (Scenario 2, step 6), by patient, from the alert modal or the patient's
		 * Discharge section.
		 */
		onDischargeDecision?: (patientId: string, decision: DischargeDecision) => void;
		/** A primary-care handoff sent from a patient's Discharge section, by patient (Scenario 6). */
		onTransitionDecision?: (patientId: string, decision: TransitionDecision) => void;
		/** A sepsis bundle check (Scenario 3's renal dose review) confirmed or undone in the alert modal, by alert. */
		onBundleDecision?: (alertId: string, decision: BundleDecision) => void;
		/** The alert modal's video consult rang, went live or ended, by alert. */
		onConsultChange?: (alertId: string, state: AlertConsultState, detail: AlertDetailData) => void;
		/** The AI Notetaker's draft of a consult, approved in the alert modal, by alert. */
		onConsultNote?: (alertId: string, note: string, detail: AlertDetailData) => void;
		/** Things to act on, each a toast unless its alert is open (Scenario 2's social needs; `AlertToasts`). */
		notices?: AlertNotice[];
		/** The clinician's schedule. With it, the Sidebar's Schedule opens the calendar of their shifts and open shifts. */
		schedule?: Omit<SchedulePanelProps, "hospitals">;
		/** Every hospital's Marketplace requests. With them, the Marketplace's Requests lists them (PRD Marketplace MKT-040). */
		marketplaceRequests?: Omit<RequestsPanelProps, "hospitals">;
		/** Every independent clinician in the Marketplace. With them, the Marketplace's Clinician network lists them (PRD Marketplace MKT-041). */
		clinicianNetwork?: Omit<ClinicianNetworkPanelProps, "hospitals">;
		/** Each hospital's service agreement. With them, the Marketplace's Contracts & billing lists them, with no amounts (PRD Marketplace MKT-045). */
		serviceAgreements?: Omit<ContractsPanelProps, "hospitals" | "requests">;
		/** What Intercept's Administration shows. With it, the Administration workspace's six pages open (PRD System Administration). */
		administration?: AdministrationData;
		/** Every conversation, one per person at the hospitals. With them, the Sidebar's Messages opens the inbox (PRD Messages MSG-018). */
		messages?: Omit<MessagesPanelProps, "hospitals">;
		/**
		 * Work besides alerts (drafts to sign, suggested orders, failed write-backs, handed-over items). With it, the
		 * Sidebar's Inbox opens the queue, with this layout's alerts in it.
		 */
		inbox?: Pick<InboxPanelProps, "items" | "onItemAction">;
		/** The shift and who comes on next. With it, Start handoff opens the handoff page with the clinician's patients (PRD Shift handoff). */
		shiftHandoff?: ShiftHandoffSource;
		/** The outcomes dashboard (PRD Outcomes dashboard). With it, the Sidebar's Analytics opens it. */
		analytics?: AnalyticsPanelProps;
	};

/**
 * The Patients screen of Intercept Live (PRD Patients): the directory of every patient the clinician is authorized to
 * see, in hospital or not, as a table (default) or cards, to find a patient and open their record. The shell's other
 * pages (Monitoring, Inbox, Messages, Schedule) come with it. Figma origin: Intercept-Live › Census (1:350), redesigned
 * in code as a directory on Nov 17, 2026.
 */
function Patients({
	hospitals,
	patients,
	monitoringPatients,
	alerts: alertsProp = [],
	escalationTargets,
	onAlertAction,
	liveFeed,
	onOpenLiveFeed,
	groupedView,
	onOpenPatient,
	defaultPage,
	patientRecords: patientRecordsProp,
	defaultPatient,
	onPatientDetailsAction,
	alertDetails: alertDetailsProp,
	patientConsults,
	onRaiseConcern,
	onEscalatePatient,
	specialistRequests: specialistRequestsProp,
	familyUpdates,
	loading,
	loadError,
	onRetry,
	patientHref,
	onPathwayDecision,
	onTransferDecision,
	onDischargeDecision,
	onTransitionDecision,
	onBundleDecision,
	onConsultChange,
	onConsultNote,
	notices,
	schedule,
	marketplaceRequests,
	clinicianNetwork,
	serviceAgreements,
	administration,
	messages: messagesProp,
	inbox,
	analytics,
	shiftHandoff,
	...shell
}: PatientsProps) {
	const specialistRequests = useNetworkWithAgreements(specialistRequestsProp, hospitals, marketplaceRequests?.requests);
	// The family's messages from before the app opened join the store, so the Inbox lists them (FAM-021).
	const familyQuestions = familyUpdates?.questions;
	React.useEffect(() => {
		if (familyQuestions) seedFamilyQuestions(familyQuestions);
	}, [familyQuestions]);
	// What was decided on order recommendations, for every page alike: Orders, the Overview, the Inbox (PRD Order entry).
	// A handoff sent or acknowledged is in each patient's log too (PRD Shift handoff).
	// A patient escalated with no alert attached is too (PRD Escalation ESC-011).
	const patientRecords = useRecordsWithEscalations(useRecordsWithHandoffs(useRecordsWithOrderDecisions(patientRecordsProp)));
	// Alert actions apply here, above the pages, so one taken on a patient's details shows on the Census and Monitoring.
	// The concerns raised here are alerts like any other (CNC-020), each with an alert modal of its own.
	const { alerts, handleAlertAction } = useAddressedAlerts(
		useAlertsWithConcerns(alertsProp),
		onAlertAction,
		escalationTargets,
		snapshotOf(patients, monitoringPatients, patientRecords),
	);
	const alertDetails = withConcernDetails(alertDetailsProp, alerts, patientConsults);
	// One conversation system (PRD Clinical communication COM-001): each patient's thread with their bedside nurse is a
	// conversation like any other, so Care team chat, the patient's Messages tab and the Messages page show the same one.
	// What's read is kept here, above the pages, unless the app keeps it.
	const [ownReadConversations, setReadConversations] = React.useState<ReadonlySet<string>>(() => new Set());
	const readConversations = messagesProp?.readIds ?? ownReadConversations;
	const onReadConversation = messagesProp?.onRead;
	const readConversation = React.useCallback(
		(id: string) => {
			setReadConversations((ids) => (ids.has(id) ? ids : new Set(ids).add(id)));
			onReadConversation?.(id);
		},
		[onReadConversation],
	);
	const messages = React.useMemo(
		() =>
			messagesProp && {
				...messagesProp,
				conversations: withBedsideConversations(messagesProp.conversations, {
					consults: patientConsults,
					alertDetails,
					patients,
					hospitals,
				}),
				readIds: readConversations,
				onRead: readConversation,
			},
		[messagesProp, patientConsults, alertDetails, patients, hospitals, readConversations, readConversation],
	);
	// Closing a Resolved toast resets that patient's Monitoring card to no alert.
	const { closedResolutions, closeResolved } = useClosedResolutions();
	// Each flag opens what it means and what's behind it now, from the patient's record.
	// One avatar color per patient on every page, toast and alert (`shared/patient-tones.tsx`): dealt over everyone the
	// layout knows, the directory and the monitors, and kept as patients come and go.
	const toneStore = usePatientToneStore(React.useMemo(() => [...patients, ...(monitoringPatients ?? [])], [patients, monitoringPatients]));
	// Each one's sepsis status leads their flags (`withSepsis`), for the table's Clinical context and the Filters panel.
	const flaggedPatients = React.useMemo(
		() => withSepsis(withFlagDetails(patients, patientRecords), patientRecords),
		[patients, patientRecords],
	);
	const flaggedMonitoringPatients = React.useMemo(
		() => monitoringPatients && withFlagDetails(monitoringPatients, patientRecords),
		[monitoringPatients, patientRecords],
	);
	// Monitoring's cards show each open alert's flag first, as its alert panel does, and the sepsis status's flag before
	// it, carrying `sepsis` for the Sepsis chip. The Census shows no alerts.
	const monitoringCards = React.useMemo(
		() => flaggedMonitoringPatients && withSepsis(withAlertFlags(flaggedMonitoringPatients, alerts, alertDetails), patientRecords),
		[flaggedMonitoringPatients, alerts, alertDetails, patientRecords],
	);

	// The monitors' first: their location and photo are the latest.
	const everyPatient = React.useMemo(() => [...(monitoringPatients ?? []), ...patients], [monitoringPatients, patients]);

	const handoff = useShiftHandoffData(shiftHandoff, {
		patients: patients,
		records: patientRecords,
		alerts,
		alertDetails,
		conversations: messages?.conversations,
		readIds: messages?.readIds,
	});

	return (
		<PatientTonesProvider value={toneStore}>
			<SharedConversationsProvider
				conversations={messages?.conversations}
				readIds={readConversations}
				onRead={readConversation}
				onSendMessage={messages?.onSendMessage}
				patients={patients}
				hospitals={hospitals}
			>
				<InterceptLive
					{...shell}
					shiftHandoff={handoff}
					// For the account menu's My shift: its hospitals and call queues open the user's shifts there.
					shiftSchedule={schedule ? { shifts: schedule.shifts, openShifts: schedule.openShifts, hospitals } : undefined}
					// The Marketplace for the specialist's and the hospital's apps: the same requests its own pages show.
					marketplace={{
						hospitals,
						requests: marketplaceRequests?.requests,
						clinicians: clinicianNetwork?.clinicians,
						agreements: serviceAgreements?.agreements,
					}}
					// The specialist's side of a consult, from the Prototype menu (PRD Specialty Care Access §4.3).
					specialistWorkspace={
						shell.specialistWorkspace ??
						(specialistRequests?.specialistNetwork ? { network: specialistRequests.specialistNetwork } : undefined)
					}
					// For the flags whose popover leads to an alert's pathway (Fall risk's fall prevention pathway).
					alerts={alerts}
					// The Sidebar's Monitoring shows the worst open alert, flashing, from any page.
					navAlerts={shell.navAlerts ?? { Monitoring: worstOpenSeverity(alerts) }}
					defaultPage={defaultPage}
					defaultPatient={defaultPatient}
					renderAlert={
						alertDetails
							? alertPanelRenderer({
									details: alertDetails,
									consults: patientConsults,
									records: patientRecords,
									alerts,
									escalationTargets,
									patientOf: (id) => findPatient(patients, monitoringPatients ?? [], id),
									onAlertAction: handleAlertAction,
									onPathwayDecision,
									onTransferDecision,
									onDischargeDecision,
									onBundleDecision,
									onConsultChange,
									onConsultNote,
								})
							: shell.renderAlert
					}
					renderPatientDetails={(patientId, stepper) =>
						patientDetailsView(patientId, stepper, {
							tones: toneStore.tones,
							patients: flaggedPatients,
							monitoringPatients: flaggedMonitoringPatients,
							records: patientRecords,
							alerts,
							escalationTargets,
							onAlertAction: handleAlertAction,
							onAction: onPatientDetailsAction,
							onDischargeDecision,
							onTransitionDecision,
							consults: patientConsults,
							...specialistRequests,
							...familyUpdates,
							// The alerts' pathways, on the patient's page too (its Pathway panel and Care plan).
							alertDetails,
							onPathwayDecision,
							onTransferDecision,
							onBundleDecision,
							// The Messages page's conversations, so the patient's Messages tab shows theirs.
							messages: messages ? { hospitals, patientRecords, patients, ...messages } : undefined,
						})
					}
					pages={{
						Patients: (
							<PatientsPanel
								records={patientRecords}
								hospitals={hospitals}
								patients={flaggedPatients}
								onOpenPatient={onOpenPatient}
								loading={loading}
								loadError={loadError}
								onRetry={onRetry}
								patientHref={patientHref}
							/>
						),
						Schedule: schedule ? <SchedulePanel hospitals={hospitals} {...schedule} /> : undefined,
						Requests: marketplaceRequests ? <RequestsPanel hospitals={hospitals} {...marketplaceRequests} /> : undefined,
						"Clinician network": clinicianNetwork ? (
							<ClinicianNetworkPanel hospitals={hospitals} {...clinicianNetwork} />
						) : undefined,
						...(administration
							? administrationPages({
									...administration,
									hospitals,
									requests: marketplaceRequests?.requests ?? [],
									clinicians: clinicianNetwork?.clinicians ?? [],
								})
							: null),
						"Contracts & billing": serviceAgreements ? (
							<ContractsPanel hospitals={hospitals} requests={marketplaceRequests?.requests} {...serviceAgreements} />
						) : undefined,
						Messages: messages ? (
							<MessagesPanel hospitals={hospitals} patientRecords={patientRecords} patients={patients} {...messages} />
						) : undefined,
						// The same alerts as Monitoring's, so acknowledging one in the Inbox acknowledges it everywhere.
						Analytics: analytics ? <AnalyticsPanel {...analytics} /> : undefined,
						Inbox: inbox ? (
							<InboxPanel
								{...inbox}
								alerts={alerts}
								patients={[...patients, ...(monitoringPatients ?? [])]}
								records={patientRecords}
								onAlertAction={handleAlertAction}
							/>
						) : undefined,
						Monitoring: monitoringCards ? (
							<MonitoringPanel
								records={patientRecords}
								hospitals={hospitals}
								patients={monitoringCards}
								alerts={alerts}
								escalationTargets={escalationTargets}
								onOpenPatient={onOpenPatient}
								onAlertAction={handleAlertAction}
								liveFeed={liveFeed}
								onOpenLiveFeed={onOpenLiveFeed}
								groupedView={groupedView}
								closedResolutions={closedResolutions}
							/>
						) : undefined,
					}}
				>
					{/* Raise concern and Escalate, from a card's "…" menu or the patient page's header. */}
					<EscalationDialogs
						patients={patients}
						monitoringPatients={monitoringPatients}
						records={patientRecords}
						alerts={alerts}
						escalationTargets={escalationTargets}
						onAlertAction={handleAlertAction}
						onRaiseConcern={onRaiseConcern}
						onEscalatePatient={onEscalatePatient}
					/>
					{/* An escalation sent to the clinician, and the answer to one they sent (PRD Escalation ESC-014). */}
					<EscalationNotices alerts={alerts} patients={everyPatient} />
					{/* The feed's alerts, so the clinician's own actions (a concern they raise too) don't toast. */}
					<AlertToasts
						alerts={alertsProp}
						patients={patients}
						onCloseResolved={closeResolved}
						notices={notices}
					/>
				</InterceptLive>
			</SharedConversationsProvider>
		</PatientTonesProvider>
	);
}

export {
	Patients,
	PatientsPanel,
	type CensusHospital,
	type PatientsPanelProps,
	type CensusPatient,
	type PatientsProps,
	type CensusUser,
};
