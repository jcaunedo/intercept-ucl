import * as React from "react";

import type { ConsultMessage } from "../alert-panel/consult-messages";
import type { CensusPatient } from "../patients/patients-panel";
import type { PanelHospital } from "../shared/patient-panel";
import type { MessageConversation } from "./messages-panel";

// One conversation system (PRD Clinical communication COM-001, COM-011): the Messages page, the patient's Messages tab,
// the patient page's Care team chat and the alert panel's Care team chat column all show the same conversations. The
// layout that owns them (Monitoring, Patients) puts them here, with what's read, around the shell; each surface takes a
// conversation from here and keeps what's sent in it here, so a message sent from one is in all of them, and reading it
// in one reads it in all. Without the provider, each surface keeps its own thread, as before.

/** A message added this session, and which thread added it: a reply sent elsewhere doesn't open a closed thread. */
type StoredMessage = { message: ConsultMessage; origin: symbol };

type Listener = () => void;

const noMessages: readonly StoredMessage[] = [];

/**
 * What the clinician sent and what came back in each conversation this session, by conversation id, and the
 * conversations started from Care team chat. The app sends and receives these through the hospital's messaging; the
 * prototype keeps them here for as long as the app is open.
 */
class ConversationStore {
	private added = new Map<string, readonly StoredMessage[]>();
	private startedList: readonly MessageConversation[] = [];
	private listeners = new Set<Listener>();

	subscribe = (listener: Listener) => {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	};

	private emit() {
		this.listeners.forEach((listener) => listener());
	}

	messages(conversationId: string) {
		return this.added.get(conversationId) ?? noMessages;
	}

	add(conversationId: string, message: ConsultMessage, origin: symbol) {
		this.added.set(conversationId, [...this.messages(conversationId), { message, origin }]);
		this.emit();
	}

	/** Conversations started from Care team chat (its first message), for the Messages page and tab to list. */
	started() {
		return this.startedList;
	}

	start(conversation: MessageConversation) {
		if (this.startedList.some((item) => item.id === conversation.id)) return;
		this.startedList = [conversation, ...this.startedList];
		this.emit();
	}
}

type SharedConversations = {
	/** The clinician's conversations, as the Messages page has them. */
	conversations: readonly MessageConversation[];
	/** The conversations read. */
	readIds: ReadonlySet<string>;
	/** A conversation was opened, so it's read. */
	onRead?: (conversationId: string) => void;
	/** A message the clinician sent, for the app to send through the hospital's messaging. */
	onSendMessage?: (conversationId: string, text: string, patientId?: string) => void;
	/** The patients a conversation can be about, and their hospitals: a conversation Care team chat starts is about one. */
	patients?: readonly CensusPatient[];
	hospitals?: readonly PanelHospital[];
	store: ConversationStore;
};

const SharedConversationsContext = React.createContext<SharedConversations | null>(null);

/**
 * The layout's conversations for every surface inside it (the shell's pages, the alert panel, the patient page). Without
 * `conversations` (a layout with no Messages), nothing is shared: each surface keeps its own thread.
 */
function SharedConversationsProvider({
	conversations,
	readIds,
	onRead,
	onSendMessage,
	patients,
	hospitals,
	children,
}: Omit<SharedConversations, "store" | "conversations"> & {
	conversations?: SharedConversations["conversations"];
	children: React.ReactNode;
}) {
	const [store] = React.useState(() => new ConversationStore());
	const value = React.useMemo(
		() => (conversations ? { conversations, readIds, onRead, onSendMessage, patients, hospitals, store } : null),
		[conversations, readIds, onRead, onSendMessage, patients, hospitals, store],
	);
	return <SharedConversationsContext.Provider value={value}>{children}</SharedConversationsContext.Provider>;
}

/** The layout's conversations, or `null` outside a provider. */
function useSharedConversations() {
	return React.useContext(SharedConversationsContext);
}

const noStore = {
	subscribe: () => () => {},
};

/** What was added to a conversation this session (`null` outside a provider or without an id), kept up to date. */
function useStoredMessages(conversationId: string | undefined): readonly StoredMessage[] | null {
	const shared = useSharedConversations();
	const store = shared && conversationId ? shared.store : null;
	const stored = React.useSyncExternalStore(
		store ? store.subscribe : noStore.subscribe,
		() => (store && conversationId ? store.messages(conversationId) : noMessages),
		() => noMessages,
	);
	return store ? stored : null;
}

/** The conversations started from Care team chat, kept up to date; none outside a provider. */
function useStartedConversations(): readonly MessageConversation[] {
	const shared = useSharedConversations();
	return React.useSyncExternalStore(
		shared ? shared.store.subscribe : noStore.subscribe,
		() => (shared ? shared.store.started() : noConversations),
		() => noConversations,
	);
}

const noConversations: readonly MessageConversation[] = [];

/**
 * The clinician's conversation with `nurse` about the patient: one per person and patient (PRD Messages MSG-001), so
 * Care team chat finds it by both (COM-011).
 */
const bedsideConversationOf = (conversations: readonly MessageConversation[], patientId: string, nurse: string) =>
	conversations.find((conversation) => conversation.patient?.id === patientId && conversation.with.name === nurse);

/** The id of the conversation Care team chat starts with a bedside nurse when there's none yet. */
const bedsideConversationId = (patientId: string, nurse: string) =>
	`bedside-${patientId}-${nurse.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

export {
	ConversationStore,
	SharedConversationsProvider,
	bedsideConversationId,
	bedsideConversationOf,
	useSharedConversations,
	useStartedConversations,
	useStoredMessages,
	type SharedConversations,
	type StoredMessage,
};
