import * as React from "react";

import { toastAlert } from "@/components/feedback/alert-toast";
import { setToastKept, toast } from "@/components/feedback/sonner";

import { useCurrentUser } from "../current-user";
import { escalationPersonName, type TriageAlert } from "../monitoring/triage-queue";
import { formatTime } from "../patient-details/section-parts";
import { usePatientNavigation } from "../patient-navigation";
import { NoticeToast, type AlertToastPatient } from "../shared/alert-toasts";
import { patientInitials } from "../shared/patient-avatar";
import { usePatientTones } from "../shared/patient-tones";
import {
	answerEscalation,
	askForPatientForm,
	requestStands,
	useEscalationRequests,
	useEscalationsOnScreen,
	useWaitingEscalations,
	type EscalationRequest,
} from "./escalation-store";

// An escalation's toasts (PRD Escalation ESC-014). The receiver's waits until they answer, wherever they are: it's kept
// (`setToastKept`), as a hospital's call is. It leaves while what was sent is on screen, and comes back if they close it
// without answering. The sender's says what the receiver answered.

/** How long the sender's "accepted", and the receiver's own, stay: long enough to read from across a busy page. */
const acceptedDuration = 8_000;

/**
 * The answers their senders have been told, by request. Outside the component: each page renders its own, and an answer
 * still up when the sender goes to another page shows again there.
 */
const told = new Set<string>();

const alertWords = ({ alerts }: EscalationRequest) =>
	alerts.length > 1 ? `${alerts[0].title} and ${alerts.length - 1} more` : alerts[0]?.title;

/** A layout renders it once, inside the shell. */
function EscalationNotices({
	alerts,
	patients,
}: {
	/** The layout's alerts with what was done to them, so a request sent on or resolved stops asking. */
	alerts: TriageAlert[];
	patients: AlertToastPatient[];
}) {
	const you = useCurrentUser()?.name;
	const navigation = usePatientNavigation();
	const requests = useEscalationRequests();
	const waiting = useWaitingEscalations(alerts);
	const onScreen = useEscalationsOnScreen();
	const tones = usePatientTones(patients);

	// Read when a toast shows or its button is pressed.
	const latest = React.useRef({ navigation, patients, tones });
	latest.current = { navigation, patients, tones };
	const patientOf = (patientId: string) => {
		const patient = latest.current.patients.find((item) => item.id === patientId);
		return {
			patientName: patient ? `${patient.lastName}, ${patient.firstName}` : "Your patient",
			location: patient && [patient.hospital, patient.unit, patient.bed].filter(Boolean).join(" · "),
			photo: patient?.photo,
			initials: patient && patientInitials(patient),
			tone: latest.current.tones.get(patientId),
		};
	};
	const open = (request: EscalationRequest, declining = false) =>
		latest.current.navigation?.openAlert(request.patientId, request.alerts[0]?.id, { escalation: request.id, declining });

	// The toasts up now, by request. Each showing gets its own id: one that comes back isn't the one still leaving.
	const asking = React.useRef(new Map<string, string | number>());
	const showing = React.useRef(0);
	/** The receiver's own "You accepted". */
	const yours = React.useRef(new Set<string>());
	React.useEffect(() => {
		const due = you ? waiting.filter((request) => request.person.name === you && !onScreen.includes(request.id)) : [];
		for (const [id, toastId] of asking.current) {
			if (due.some((request) => request.id === id)) continue;
			toast.dismiss(toastId);
			asking.current.delete(id);
		}
		for (const request of due) {
			if (asking.current.has(request.id)) continue;
			const toastId = `${request.id}-${showing.current++}`;
			asking.current.set(request.id, toastId);
			toastAlert({
				id: toastId,
				severity: "escalation-request",
				title: "Escalated to you",
				escalationUrgency: request.urgency,
				firedAt: request.at,
				requester: {
					name: request.by.name,
					role: request.by.role,
					photo: request.by.src,
					initials: request.by.initials,
					tone: request.by.tone,
				},
				...patientOf(request.patientId),
				// What it's about: the alerts, or the reason when there are none. The rest is in the modal.
				reason: alertWords(request) ?? request.note,
				reasonLabel: request.alerts.length > 1 ? "Alerts" : request.alerts.length ? "Alert" : "Reason",
				onOpenAlert: () => open(request),
				onDecline: () => open(request, true),
				onAnswer: () => {
					answerEscalation(request.id, { accepted: true });
					// They may be with another patient, so it offers to open this one instead of doing it.
					const id = `${request.id}-yours`;
					toast.success(`You accepted ${patientOf(request.patientId).patientName}`, {
						id,
						description: `${request.by.name} has been told.`,
						duration: acceptedDuration,
						action: { label: "Open", onClick: () => open(request) },
						...forgetKept,
					});
					setToastKept(id, true);
					yours.current.add(id);
				},
			});
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- `open` and `patientOf` read the latest through a ref.
	}, [waiting, onScreen, you]);

	// The sender's side: the answers' toasts up now, by request.
	const answers = React.useRef(new Map<string, string>());
	React.useEffect(() => {
		for (const request of requests) {
			const { answer } = request;
			if (!answer || request.by.name !== you || told.has(request.id)) continue;
			told.add(request.id);
			// They're looking at it: the line under the alert already says so.
			if (onScreen.includes(request.id) || !requestStands(request, alerts)) continue;
			const who = escalationPersonName(request.person);
			const patient = patientOf(request.patientId);
			const id = `${request.id}-answered`;
			const gone = () => {
				setToastKept(id, false);
				answers.current.delete(request.id);
			};
			answers.current.set(request.id, id);
			setToastKept(id, true);
			if (answer.accepted) {
				toast.success(`${who} accepted · ${formatTime(answer.at)}`, {
					id,
					description: patient.patientName,
					duration: acceptedDuration,
					onDismiss: gone,
					onAutoClose: gone,
				});
				continue;
			}
			const close = () => {
				gone();
				toast.dismiss(id);
			};
			toast.custom(
				() => (
					<NoticeToast
						notice={{
							title: `${who} declined`,
							description: `${answer.reason ?? "No reason given"} · ${formatTime(answer.at)}`,
							actionLabel: "Send to someone else",
						}}
						{...patient}
						onAction={() => {
							close();
							askForPatientForm("escalate", request.patientId, request);
						}}
						onClose={close}
					/>
				),
				{ id, duration: Number.POSITIVE_INFINITY, priority: 2, onDismiss: gone, onAutoClose: gone },
			);
		}
		// Sent on to someone else, or resolved, from the alert itself: nothing left to do about it.
		for (const [requestId, toastId] of answers.current) {
			const request = requests.find((item) => item.id === requestId);
			if (request && requestStands(request, alerts)) continue;
			dismissKept(toastId);
			answers.current.delete(requestId);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- `patientOf` reads the latest through a ref.
	}, [requests, onScreen, alerts, you]);

	// Someone else signed in, or the page is leaving: the toasts still up were for the last one, who gets them again. Let go
	// by hand: a Toaster leaving with the page never says they closed, and a toast still kept would show the next page's
	// Toaster wherever it should be hidden.
	React.useEffect(() => {
		const asks = asking.current;
		const answered = answers.current;
		const own = yours.current;
		return () => {
			for (const requestId of answered.keys()) told.delete(requestId);
			for (const toastId of [...asks.values(), ...answered.values(), ...own]) dismissKept(toastId);
			asks.clear();
			answered.clear();
			own.clear();
		};
	}, [you]);

	return null;
}

const dismissKept = (id: string | number) => {
	setToastKept(id, false);
	toast.dismiss(id);
};
const letGo = ({ id }: { id: string | number }) => setToastKept(id, false);
const forgetKept = { onDismiss: letGo, onAutoClose: letGo };

export { EscalationNotices };
