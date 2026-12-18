import { photoMessage, type ConsultMessage, type ConsultReplies } from "../alert-panel/consult-messages";
import type { AlertDetailData, PatientConsultData } from "../alert-panel/alert-panel";
import type { CensusPatient } from "../patients/patients-panel";
import type { PanelHospital } from "../shared/patient-panel";
import type { MessageConversation } from "./messages-panel";
import { bedsideConversationId, bedsideConversationOf } from "./shared-conversations";

// Prototype only. The app's API gives every conversation, the bedside nurse's included, so Care team chat finds it
// among them (PRD Clinical communication COM-001, COM-011). The prototype's samples still give each patient's consult
// and alert a thread of their own with the bedside nurse (what the nurse wrote before the page opened, and what a
// scenario's beats send: Scenario 2's messages and photos). This folds those threads into the conversations, so the
// Messages page, the patient's Messages tab and Care team chat show the same one: a thread joins the nurse's
// conversation about the patient when there is one (only its photos: its messages are the samples' stand-in for that
// conversation), or becomes that conversation when there's none.

type BedsideThread = {
	patientId: string;
	bedside: NonNullable<PatientConsultData["bedside"]>;
	patient: PatientConsultData["patient"];
	messages: ConsultMessage[];
	replies?: ConsultReplies;
};

/** Each consult's and alert's thread with the bedside nurse, one per patient and nurse, its messages and photos merged. */
function bedsideThreads(consults: readonly PatientConsultData[], alertDetails: readonly AlertDetailData[]) {
	const threads = new Map<string, BedsideThread>();
	const sources = [
		...consults.map((consult) => ({ ...consult, patientId: consult.patientId })),
		...alertDetails.map((detail) => ({ ...detail, patientId: detail.alert.patientId })),
	];
	for (const source of sources) {
		if (!source.bedside) continue;
		const key = `${source.patientId}:${source.bedside.name}`;
		const thread = threads.get(key) ?? {
			patientId: source.patientId,
			bedside: source.bedside,
			patient: source.patient,
			messages: [],
			replies: source.scriptedReplies,
		};
		const added = [...(source.messages ?? []), ...(source.connection?.photos ?? []).map(photoMessage)];
		thread.messages = [...thread.messages, ...added.filter((message) => !thread.messages.some((item) => item.id === message.id))];
		threads.set(key, thread);
	}
	return [...threads.values()];
}

/**
 * The conversations with every consult's and alert's bedside thread folded in (see above), for the layout's shared
 * conversations (`SharedConversationsProvider`) and every page it gives them to.
 */
function withBedsideConversations(
	conversations: readonly MessageConversation[],
	{
		consults = [],
		alertDetails = [],
		patients = [],
		hospitals = [],
	}: {
		consults?: readonly PatientConsultData[];
		alertDetails?: readonly AlertDetailData[];
		patients?: readonly CensusPatient[];
		hospitals?: readonly PanelHospital[];
	},
): MessageConversation[] {
	const result = [...conversations];
	for (const thread of bedsideThreads(consults, alertDetails)) {
		const existing = bedsideConversationOf(result, thread.patientId, thread.bedside.name);
		if (existing) {
			// Only the photos the bedside sent: the thread's messages stand in for this very conversation.
			const photos = thread.messages.filter(
				(message) => message.photo && !existing.messages.some((item) => item.id === message.id),
			);
			if (photos.length)
				result[result.indexOf(existing)] = { ...existing, messages: sortMessages([...existing.messages, ...photos]) };
			continue;
		}
		if (!thread.messages.length) continue;
		const census = patients.find((item) => item.id === thread.patientId);
		const hospital = hospitals.find((item) => item.id === census?.hospitalId || item.name === thread.patient.hospital);
		const { lastName, firstName = "", photo, initials, tone, sex, age, mrn, unit, bed } = thread.patient;
		const patient: CensusPatient = census ?? {
			id: thread.patientId,
			hospitalId: hospital?.id ?? "",
			hospital: thread.patient.hospital,
			lastName,
			firstName,
			photo,
			initials,
			tone,
			sex,
			age,
			mrn,
			unit,
			bed,
		};
		const messages = sortMessages(thread.messages.map((message) => ({ ...message, patientId: thread.patientId })));
		result.push({
			id: bedsideConversationId(thread.patientId, thread.bedside.name),
			with: {
				name: thread.bedside.name,
				credential: "RN",
				role: "Bedside nurse",
				initials: thread.bedside.initials,
				photo: thread.bedside.src,
				tone: thread.bedside.tone,
				presence: thread.bedside.presence,
			},
			hospitalId: patient.hospitalId,
			hospital: hospital?.name ?? patient.hospital ?? "",
			channel: "Hospital messaging",
			patient,
			messages,
			// Nothing the nurse wrote has been read yet.
			unread: messages.filter((message) => message.from === "bedside").length,
			replies: thread.replies,
		});
	}
	return result;
}

const sortMessages = (messages: ConsultMessage[]) =>
	[...messages].sort((a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt));

export { withBedsideConversations };
