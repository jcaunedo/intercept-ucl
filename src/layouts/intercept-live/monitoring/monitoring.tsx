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
import { administrationPages } from "../administration/administration-pages";
import type { AdministrationData } from "../administration/administration-data";
import { PatientsPanel, type CensusPatient } from "../patients/patients-panel";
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
import type { TransitionDecision } from "../patient-details/sections/transition-section";
import { seedFamilyQuestions, type FamilyQuestion } from "../family-update/family-update-store";
import { MessagesPanel, hasUrgentUnread, unreadMessageCount, type MessagesPanelProps } from "../messages/messages-panel";
import { withBedsideConversations } from "../messages/bedside-conversations";
import { SharedConversationsProvider } from "../messages/shared-conversations";
import { ClinicianNetworkPanel, type ClinicianNetworkPanelProps } from "../marketplace/clinician-network/clinician-network-panel";
import { ContractsPanel, type ContractsPanelProps } from "../marketplace/contracts/contracts-panel";
import { useNetworkWithAgreements } from "../marketplace/processed-agreements";
import { RequestsPanel, type RequestsPanelProps } from "../marketplace/requests/requests-panel";
import { SchedulePanel, type SchedulePanelProps } from "../schedule/schedule-panel";
import { InterceptLive, type InterceptLivePage, type InterceptLiveProps, type OpenPatient } from "../intercept-live";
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
import { withSepsis } from "../shared/sepsis-status";
import {
	MonitoringPanel,
	type EscalationTarget,
	type MonitoringHospital,
	type MonitoringPanelProps,
	type MonitoringPatient,
	type TriageAlert,
	type TriageAlertAction,
} from "./monitoring-panel";
import { isOpenAlert, worstOpenSeverity } from "./triage-queue";
import { NoSepsisPatients, SepsisCompliance, type HospitalSepsisCompliance } from "./sepsis-compliance";
import { ProtocolsPanel } from "../protocols/protocols-panel";

/** Virtual Sepsis's place: opened from Protocols (PRD Sidebar NAV-044). */
const sepsisPage = { label: "Protocols", page: "Protocols", current: "Virtual Sepsis" };

type MonitoringProps = Omit<InterceptLiveProps, "pages" | "defaultPage" | "shiftHandoff"> &
	MonitoringPanelProps & {
		/** The census's patients. With them, the Sidebar's Patients opens the Census page's list, with the same live feed. */
		censusPatients?: CensusPatient[];
		/**
		 * The page shown first, Monitoring by default (the app's default page). The Sidebar switches between Monitoring,
		 * Patients and the pages that aren't built.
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
		/**
		 * What Intercept's Administration shows. With it, the Administration workspace's six pages open, over the same
		 * hospitals, Marketplace requests and clinicians as the rest of the app (PRD System Administration).
		 */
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
		/**
		 * Each hospital's finished sepsis cases against SEP-1 and its own protocol. With them, Virtual Sepsis shows the
		 * compliance summary (PRD Virtual Sepsis VSP-004).
		 */
		sepsisCompliance?: HospitalSepsisCompliance[];
		/** The outcomes dashboard (PRD Outcomes dashboard). With it, the Sidebar's Analytics opens it. */
		analytics?: AnalyticsPanelProps;
	};

/**
 * The Monitoring screen of Intercept Live (the Tele-Critical Care Clinical Surveillance module): the clinician's panel
 * as live bedside monitors, filtered and sorted as on the Census, beside the triage queue of its alerts. Draft from PRD
 * Monitoring; not in Intercept-Live yet.
 */
function Monitoring({
	hospitals,
	patients,
	alerts: alertsProp = [],
	escalationTargets,
	onAlertAction,
	liveFeed,
	onOpenLiveFeed,
	groupedView,
	censusPatients,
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
	sepsisCompliance,
	shiftHandoff,
	...shell
}: MonitoringProps) {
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
	// Alert actions apply here, above the pages, so one taken on a patient's details shows on Monitoring and the Census.
	// The concerns raised here are alerts like any other (CNC-020), each with an alert modal of its own.
	const { alerts, handleAlertAction } = useAddressedAlerts(
		useAlertsWithConcerns(alertsProp),
		onAlertAction,
		escalationTargets,
		snapshotOf(censusPatients, patients, patientRecords),
	);
	const alertDetails = withConcernDetails(alertDetailsProp, alerts, patientConsults);
	// One conversation system (PRD Clinical communication COM-001): each patient's thread with their bedside nurse is a
	// conversation like any other, so Care team chat, the patient's Messages tab and the Messages page show the same one.
	const messages = React.useMemo(
		() =>
			messagesProp && {
				...messagesProp,
				conversations: withBedsideConversations(messagesProp.conversations, {
					consults: patientConsults,
					alertDetails,
					patients: censusPatients,
					hospitals,
				}),
			},
		[messagesProp, patientConsults, alertDetails, censusPatients, hospitals],
	);
	// Closing a Resolved toast resets that patient's Monitoring card to no alert.
	const { closedResolutions, closeResolved } = useClosedResolutions();
	// Each flag opens what it means and what's behind it now, from the patient's record.
	// One avatar color per patient on every page, toast and alert (`shared/patient-tones.tsx`): dealt over everyone the
	// layout knows, the directory and the monitors, and kept as patients come and go.
	const toneStore = usePatientToneStore(React.useMemo(() => [...(censusPatients ?? []), ...patients], [censusPatients, patients]));
	const flaggedPatients = React.useMemo(() => withFlagDetails(patients, patientRecords), [patients, patientRecords]);
	const flaggedCensusPatients = React.useMemo(
		() => censusPatients && withFlagDetails(censusPatients, patientRecords),
		[censusPatients, patientRecords],
	);
	// The cards show each open alert's flag first, as its alert panel does, and the sepsis status's flag before it, in
	// place of a sepsis alert's (`withSepsis`): `sepsis` on each card, for Virtual Sepsis, the Sepsis chip and filter.
	const monitoringCards = React.useMemo(
		() => withSepsis(withAlertFlags(flaggedPatients, alerts, alertDetails), patientRecords),
		[flaggedPatients, alerts, alertDetails, patientRecords],
	);

	// The monitors' first: their location and photo are the latest.
	const everyPatient = React.useMemo(() => [...patients, ...(censusPatients ?? [])], [patients, censusPatients]);

	// Virtual Sepsis (Nov 13, 2026, user's calls: "identify the patients we have with sepsis", "use the monitoring card"):
	// Monitoring's cards, for the patients with a sepsis status, with their alerts and only the hospitals they're at.
	const sepsis = React.useMemo(() => {
		const cards = monitoringCards.filter((patient) => patient.sepsis);
		const ids = new Set(cards.map((patient) => patient.id));
		return {
			cards,
			alerts: alerts.filter((alert) => ids.has(alert.patientId)),
			hospitals: hospitals.filter((hospital) => cards.some((patient) => patient.hospitalId === hospital.id)),
		};
	}, [monitoringCards, alerts, hospitals]);

	// Its compliance summary (VSP-004): every hospital the clinician covers, opening on one with a sepsis patient now.
	const sepsisOverview = sepsisCompliance
		? (hospitalId?: string) => (
				<SepsisCompliance
					hospitals={hospitals}
					compliance={sepsisCompliance}
					hospitalId={hospitalId}
					defaultHospitalId={sepsis.hospitals[0]?.id}
				/>
			)
		: undefined;

	// The conversations read, kept here above the pages, so the Sidebar's Messages dot follows them: it leaves once
	// nothing is unread (Nov 18, 2026, user's call), and reading survives leaving the Messages page.
	const [ownReadConversations, setReadConversations] = React.useState<ReadonlySet<string>>(() => new Set());
	const readConversations = messages?.readIds ?? ownReadConversations;
	const onReadConversation = messages?.onRead;
	const readConversation = React.useCallback(
		(id: string) => {
			setReadConversations((ids) => (ids.has(id) ? ids : new Set(ids).add(id)));
			onReadConversation?.(id);
		},
		[onReadConversation],
	);

	const handoff = useShiftHandoffData(shiftHandoff, {
		patients: censusPatients ?? patients,
		records: patientRecords,
		alerts,
		alertDetails,
		conversations: messages?.conversations,
		readIds: readConversations,
	});

	return (
		<PatientTonesProvider value={toneStore}>
			<SharedConversationsProvider
				conversations={messages?.conversations}
				readIds={readConversations}
				onRead={readConversation}
				onSendMessage={messages?.onSendMessage}
				patients={censusPatients}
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
					// With the conversations, the Sidebar's dot counts what's still unread in them; without, the app's number.
					unreadMessages={messages ? unreadMessageCount(messages.conversations, readConversations) : shell.unreadMessages}
					urgentMessages={messages ? hasUrgentUnread(messages.conversations, readConversations) : shell.urgentMessages}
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
									patientOf: (id) => findPatient(censusPatients ?? [], patients, id),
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
							patients: flaggedCensusPatients,
							monitoringPatients: flaggedPatients,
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
							// The Messages page's conversations, so the patient's Messages tab shows theirs, read as on the page.
							messages: messages
								? {
										hospitals,
										patientRecords,
										patients: censusPatients,
										...messages,
										readIds: readConversations,
										onRead: readConversation,
									}
								: undefined,
						})
					}
					pages={{
						Monitoring: (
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
								offersFamilyUpdate={Boolean(familyUpdates?.familyContacts)}
							/>
						),
						// The protocols tracking the patients, each opening its page (PRD Sidebar NAV-044). Virtual Sepsis is the
						// only one in v1, listed even with no one on it.
						Protocols: (
							<ProtocolsPanel
								protocols={[
									{
										id: "virtual-sepsis",
										name: "Virtual Sepsis",
										description: "Patients with sepsis: at risk on screening, suspected and being evaluated, and confirmed through the bundle",
										patients: sepsis.cards.length,
										alerts: sepsis.alerts.filter(isOpenAlert).length,
										page: "Virtual Sepsis",
									},
								]}
							/>
						),
						"Virtual Sepsis": sepsis.cards.length ? (
							<MonitoringPanel
								records={patientRecords}
								hospitals={sepsis.hospitals}
								patients={sepsis.cards}
								parent={sepsisPage}
								overview={sepsisOverview}
								// Ranked as Monitoring's Sepsis chip ranks them: who needs a sepsis action first (PRD Virtual Sepsis).
								sepsisOrder
								alerts={sepsis.alerts}
								escalationTargets={escalationTargets}
								onOpenPatient={onOpenPatient}
								onAlertAction={handleAlertAction}
								liveFeed={liveFeed}
								onOpenLiveFeed={onOpenLiveFeed}
								groupedView={groupedView}
								closedResolutions={closedResolutions}
								offersFamilyUpdate={Boolean(familyUpdates?.familyContacts)}
							/>
						) : sepsisOverview ? (
							<NoSepsisPatients parent={sepsisPage}>{sepsisOverview()}</NoSepsisPatients>
						) : undefined,
						Schedule: schedule ? <SchedulePanel hospitals={hospitals} {...schedule} /> : undefined,
						Requests: marketplaceRequests ? (
							// Offers sent from Requests' details say who sent them: the signed-in user.
							<RequestsPanel hospitals={hospitals} {...marketplaceRequests} />
						) : undefined,
						"Clinician network": clinicianNetwork ? (
							<ClinicianNetworkPanel hospitals={hospitals} {...clinicianNetwork} />
						) : undefined,
						"Contracts & billing": serviceAgreements ? (
							<ContractsPanel hospitals={hospitals} requests={marketplaceRequests?.requests} {...serviceAgreements} />
						) : undefined,
						...(administration
							? administrationPages({
									...administration,
									hospitals,
									requests: marketplaceRequests?.requests ?? [],
									clinicians: clinicianNetwork?.clinicians ?? [],
									sepsisCompliance,
								})
							: null),
						Messages: messages ? (
							<MessagesPanel
								hospitals={hospitals}
								patientRecords={patientRecords}
								patients={censusPatients}
								{...messages}
								readIds={readConversations}
								onRead={readConversation}
							/>
						) : undefined,
						// The same alerts as Monitoring's, so acknowledging one in the Inbox acknowledges it everywhere.
						Analytics: analytics ? <AnalyticsPanel {...analytics} /> : undefined,
						Inbox: inbox ? (
							<InboxPanel
								{...inbox}
								alerts={alerts}
								patients={[...(censusPatients ?? []), ...patients]}
								records={patientRecords}
								onAlertAction={handleAlertAction}
							/>
						) : undefined,
						Patients: flaggedCensusPatients ? (
							<PatientsPanel
								records={patientRecords}
								hospitals={hospitals}
								patients={flaggedCensusPatients}
								onOpenPatient={onOpenPatient}
							/>
						) : undefined,
					}}
				>
					{/* Raise concern and Escalate, from a card's "…" menu or the patient page's header. */}
					<EscalationDialogs
						patients={censusPatients}
						monitoringPatients={patients}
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
						// A discharged patient has left Monitoring; a notice about them names them from the directory (Scenario 6).
						noticePatients={censusPatients}
					/>
				</InterceptLive>
			</SharedConversationsProvider>
		</PatientTonesProvider>
	);
}

export {
	Monitoring,
	MonitoringPanel,
	type EscalationTarget,
	type MonitoringHospital,
	type MonitoringPanelProps,
	type MonitoringPatient,
	type MonitoringProps,
	type TriageAlert,
	type TriageAlertAction,
};
