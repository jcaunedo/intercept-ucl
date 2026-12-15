---
requirements: [CC-01, CC-02, CC-03, CC-04, CC-05, CC-09, WF-02, WF-06, HO-01, UX-03]
status: proposed — confirm with Carlos
---

<!--
Created: Dec 14, 2026
Created by: Julio Caunedo
Last updated: Dec 14, 2026
Latest update: Created. Later the same day, family updates were kept off the Messages page: the updates and the family's messages stay in the patient page's family update panel, and a message from the family comes in to the Inbox, because messages with the family aren't clinical (§2; PRD Messages MSG-027, PRD Family update FAM-070, FAM-021); they had briefly shown there as each patient's family thread. Also that day, the Monitoring card stopped counting family messages (PRD Monitoring card PMC-050), which removes one of `unreadMessages`' two meanings. Defines one human communication system with two ways to use it (Care team chat, in the moment, beside the patient; Messages, the workspace) on one conversation model, apart from Ask Intercept Live, the AI; a message's states from sent to follow-up done; urgency, acknowledgment and escalation; what happens when a hospital's messaging can't do something; the contract with Ask Intercept Live; and who owns each rule across the PRDs. Four decisions settled the same day: the header's and the alert panel's Messages become Care team chat (COM-016), showing the conversation with the patient's bedside nurse from the shared conversations (COM-011); a conversation about a patient goes to the next clinician covering them (COM-035); the clinician and the hospital can both mark a message urgent, and every urgent message asks for an acknowledgment (COM-030, COM-031). Why: the header's Messages panel, the alert panel's column, the patient's Messages tab and the Messages page grew as separate pieces with separate data, and the team asked for one model before building further; the four decisions are the user's calls.
Scope: Human communication in Intercept Live's Clinical workspace, across every surface that shows it: the Messages page, the patient's Messages tab, the patient page's header panel (Care team chat), the alert panel's Messages column, and the places that start a message (care team panel, shift handoff). Its integration with Ask Intercept Live, the Video consult and the hospital's messaging. The rules each surface shows stay in its own PRD (Messages, Care team, Chat composer, Video consult, Patient details).
Purpose: The single home for the communication model: what a conversation is everywhere, how its states behave, what's urgent and who must answer, and which PRD owns what, so the surfaces stop diverging and the open decisions are settled before the next build.
-->

# PRD — Clinical communication

**Product:** Intercept Live — Virtual Care OS  
**Module:** Care Coordination, Communication & Telepresence (Spec §5.3), on the Messaging (Spec §6.11) and Presence and Status (Spec §6.12) services  
**Location:** Sidebar › **Messages** (the Messages page); a patient's page › **Messages** tab; a patient's page › the app header's **Care team chat**; the alert panel's **Messages**; the care team panel's **Message**; the shift handoff's **Ask {first name}**  
**Audience:** Intensivists, APPs and Critical Care RNs. The bedside nurse and the rest of the hospital's team take part from their hospital's messaging, with no Intercept Live screen  
**Description:** How Intercept's clinicians and the people at the client hospitals talk about patients: one set of conversations, used in the moment beside the patient or as a workspace, with Intercept's AI kept apart.  
**Source:** none of its own: each surface's files are in its PRD ([messages.md](messages.md) §9, [care-team.md](care-team.md), [chat-composer.md](chat-composer.md), [video-consult.md](video-consult.md))  
**Figma:** none: no surface in this PRD's proposals is drawn  
**Status:** Pending product, clinical and compliance validation. The principle (§3) comes from the team's brief; the panel's name and content, shift change and urgency are decided (✅ below); every other choice is a ⚠️ **Decision needed:** with a recommendation, listed in §17. Built today: the Messages page and tab, and Care team chat (the header panel and the alert panel's column, named but on their own data) (§15)  
**Applies to:** [messages.md](messages.md), [patient-details.md](patient-details.md) (PD-091, the Messages tab), [care-team.md](care-team.md), [chat-composer.md](chat-composer.md) (Ask Intercept Live), [video-consult.md](video-consult.md), [alert-maximized-modal.md](alert-maximized-modal.md), [shift-handoff.md](shift-handoff.md), [care-coordination.md](care-coordination.md)

---

## 1. Overview

**One human communication system. Two ways to use it. One AI assistant, kept apart.**

Intercept's clinician covers patients at several hospitals, each with its own messaging tool. The spec's answer is one surface where "every message from every covered hospital reaches the on-shift clinician through one surface, on one device", with replies routed back to each hospital automatically (Spec §5.3). This PRD makes that surface one system inside Intercept Live too: whichever screen the clinician writes from, it's the same conversation, with the same messages, read state and draft.

| Part | What it is | Who it's with |
|---|---|---|
| **Care team chat** (the patient page's header panel and the alert panel's column) | The conversation with the patient's bedside nurse, beside whatever the clinician is doing, for a quick exchange without leaving the patient | The patient's bedside nurse |
| **Messages** (the Sidebar's page and the patient's tab) | The workspace: every conversation, searched, filtered and followed up | Everyone in the clinician's scope, about any patient or none |
| **Ask Intercept Live** | The AI chat: the clinician asks Intercept about patients | Intercept's Conversational Clinical Data Agent, never a person |

Care team chat and Messages are two ways into one set of conversations. Ask Intercept Live is not a communication channel: it can read, summarize and draft, and the clinician sends (§8).

### 1.1 Who owns what

Each rule has one home. This PRD owns the model and the rules that hold on every surface; each surface's PRD owns what it shows.

| Topic | Owner |
|---|---|
| The communication model: conversations, participants, the message lifecycle, urgency, acknowledgment, escalation of a message, what happens when a hospital's messaging can't do something, the contract with Ask Intercept Live, access and record | This PRD |
| One conversation per person and patient (MSG-001), provenance (MSG-019), the Messages page, the patient's Messages tab, the header panel, the alert panel's column, the thread, the composer, New message | [messages.md](messages.md) |
| Ask Intercept Live: its answers, commands, drafts, sources and history | [chat-composer.md](chat-composer.md) |
| Who's on a patient's care team, their presence, the call and Message buttons | [care-team.md](care-team.md) |
| The patient page's tabs and header actions | [patient-details.md](patient-details.md) (§3.2, PD-091) |
| The app header's buttons | [app-header.md](app-header.md) |
| The Sidebar's Messages item, its unread dot, Ask Intercept Live's column | [sidebar.md](sidebar.md) (NAV-030), [messages.md](messages.md) (MSG-012) |
| The video consult with the bedside; the huddle call between Intercept colleagues | [video-consult.md](video-consult.md), [bedside-camera.md](bedside-camera.md); [care-team.md](care-team.md) (CTM-041) |
| "Intercept drafts, a clinician decides"; urgent work never waits in a list; each step on the patient's record | [care-coordination.md](care-coordination.md) (CCO-001 to CCO-003) |
| The handoff and its unresolved messages | [shift-handoff.md](shift-handoff.md) |
| Tasks and nudges to the bedside | [bedside-tasks.md](bedside-tasks.md) |
| Messages to the family | [family-update.md](family-update.md) |
| Orders and notes | [order-entry.md](order-entry.md), [clinical-documentation.md](clinical-documentation.md) |
| How a notification shows (toasts, sounds) | ⚠️ **Gap:** no PRD owns notifications; alert toasts are specified with the alerts. Which communication events notify is this PRD's (COM-036); how they show is open (COM-OD-12) |

ℹ️ MSG-001, MSG-019, MSG-020 and MSG-021 are model rules that stay in [messages.md](messages.md) for now, linked from here, not copied. Whether they move here is COM-OD-13.

### 1.2 Source documents

1. System Specification (`documents/Intercept Live - Virtual Care OS - System Specifications.md`): §3.11 (Hospital Bedside Nurse), §5.3 (multi-hospital consolidation, bridge-and-collate, prioritization, group chat, presence, audit), §6.11 (Messaging), §6.12 (Presence and Status), §6.14 (Conversational AI), §8.7 (Conversational Clinical Data Agent).
2. Requirements specification snapshot (`documents/specs/requirements-specification.md`): CC-01 to CC-05, CC-09; WF-02, WF-06; HO-01; UX-03; §4 (prototype permissions); §8 data model (Message / Thread: hospital, channel, sender role, urgency, read state); Q-09.
3. The team's brief for this PRD (Dec 14, 2026): the principle, the two modes and Ask Intercept Live's place, the workflows in §9.
4. PRDs: Messages, Patient details (PD-091, PD-OD-11), Care team, Chat composer, Video consult, Care coordination, Shift handoff, Sidebar (NAV-030), Clinical surveillance (a hospital's connection state).

---

## 2. Participants

| Who | Role in a conversation | Where they write from |
|---|---|---|
| **The clinician** (intensivist, APP or Critical Care RN) | Starts and answers conversations about the patients in their scope | Intercept Live |
| **The hospital's team**: the bedside nurse, a charge nurse, a pharmacist, a respiratory therapist, a hospitalist | Answers and writes to the hub, about a patient or about none | Their hospital's messaging (Epic Secure Chat, Cerner Secure Messaging, TigerConnect…); no Intercept Live screen (Spec §3.11) |
| **Intercept's team**: other intensivists, APPs and Critical Care RNs on shift | Coordinates with the clinician inside Intercept | Intercept Live ("Intercept messaging", MSG-025) |
| **The specialist** | Takes part in one consult | 🙋 Whether a specialist messages the requesting clinician outside the consult session is open (COM-OD-10) |
| **Ask Intercept Live** | Never a participant. It reads, summarizes and drafts for the clinician (§8) | — |

The family isn't a participant here: what reaches them is the family update ([family-update.md](family-update.md)). ~~✅ **Resolved:** the updates sent, and the family's questions, show on the Messages page as the patient's family thread, owned by the patient's team, with no message box: an update is written on the patient's page ([messages.md](messages.md) MSG-027, [family-update.md](family-update.md) FAM-070).~~ ✅ **Resolved:** nothing about the family is on the Messages page: the updates sent and not sent, and the family's messages, stay in the patient page's family update panel, owned by the patient's team, and a message from the family comes in to the Inbox ([family-update.md](family-update.md) FAM-070, FAM-021; [messages.md](messages.md) MSG-027). Messages with the family aren't clinical, so they're kept apart from this system's conversations.

---

## 3. The model

### COM-001 — One human communication system

Every surface that shows a conversation shows the same one: the Messages page, the patient's Messages tab, the header panel and the alert panel's column. A message sent from any of them is in all of them; a conversation read in one is read in all; an unsent draft follows the conversation, not the screen.

Why: the bedside nurse sees one conversation in their hospital's tool. If Intercept kept a second copy per screen, the clinician could answer one copy and miss a message in the other, and the unread counts would disagree. They already do: the header panel's sample thread and the tab's conversations show different messages and unread counts (MSG-026, PD-OD-11).

### COM-002 — Two ways to use it

| | **Care team chat** (in the moment) | **Messages** (the workspace) |
|---|---|---|
| What it's for | A quick exchange about the patient in view, without leaving the vitals, the alert or the chart | Reading, finding and following up every conversation |
| Where | A panel beside the patient's page; the alert panel's column | The Sidebar's page (every patient); the patient's tab (one patient) |
| What it shows | One conversation: the patient's bedside nurse's | Every conversation in scope, with search, filters, Unread and Urgent |
| Who it's with | The patient's bedside nurse | Anyone in scope, about any patient or none |
| Starts a conversation | With the bedside nurse, about the patient, when there's none yet | With anyone in scope, about any patient or none (MSG-025) |

Both show the same messages, unread state, urgency and lifecycle states (§5, §6). What differs is how much room they take and what they list.

### COM-003 — Real time is how a conversation is used, not a kind of conversation

There is one kind of conversation. Whether it runs in real time depends on whether the people in it are present, not on where it was opened: the bedside nurse can answer a Messages page conversation in seconds, and a Care team chat message to someone offline waits.

- No conversation is created, copied or moved when the clinician switches from Care team chat to Messages or back.
- Urgency is the message's, never the surface's (COM-030).

Why: separate types for "chat" and "messages" would split one exchange with one nurse into two histories, two unread counts and two audit trails, only because two screens lay it out differently. The hospital's tool makes no such split either.

### COM-004 — What a conversation is made of

| Concept | Belongs to | What it is | Today |
|---|---|---|---|
| **Conversation** | — | The clinician's messages with one person, about one patient or about none; never two patients ([messages.md](messages.md), MSG-001) | Built on the Messages page and tab |
| **Message** | A conversation | Text, a photo or a file, from one participant, at one time; never changes once shown (MSG-003) | Built |
| **Participants** | A conversation | The clinician and the other person; several people in a group conversation (COM-006) | One person only |
| **Patient** | A conversation | The patient it's about, fixed for its life, or none | Built |
| **Hospital and organization** | A conversation | The hospital whose team the person belongs to, or Intercept for a colleague; it decides the channel and who may see it (§11) | Built (hospital); organization not modeled |
| **Channel** | A conversation | How it reaches the person: the hospital's messaging, or Intercept messaging (MSG-019, Q-09) | Built as "Hospital messaging" |
| **Presence** | A participant | Whether they can be reached now: Online, Away, Offline ([care-team.md](care-team.md), CTM-020) | Built on the care team and the Messages rows |
| **Category** | A message | What kind of request it is (a lab request, a medication update, a patient-status update), for the operational logging the spec asks for (Spec §5.3) | ⚠️ **Decision needed:** COM-OD-08 |
| **Urgency** | A message | Urgent or routine (COM-030) | Built per conversation only (MSG-020) |
| **Lifecycle state** | A message | Sent, delivered, read, acknowledged, answered (COM-020) | Not built |
| **Acknowledgment request** | A message | Whether the sender asked for an explicit acknowledgment (COM-031) | Not built |
| **Follow-up** | A message | An answer or an action still owed (COM-033) | Not built |
| **Escalation** | A message | What happens when an urgent message isn't acknowledged in time (COM-032) | Not built |
| **Attachment** | A message | A photo or a file (MSG-005, MSG-006) | Built in the thread; not carried to the hospital |
| **Read state** | The clinician, per conversation | Which messages the clinician has seen (COM-005) | Built, separately per surface |
| **Draft** | The clinician, per conversation | What they've written and not sent | Built, separately per surface |
| **Source** | A message | Which hospital system it came through, as the clinician's record of provenance (CC-01) | Not in the data |
| **Audit entry** | A message and each state change | Who, what, when, for the medical-legal record (CC-09; COM-062) | Not built |

### COM-005 — One unread state

A conversation is unread while it has a message the clinician hasn't seen, wherever it's shown. Opening it anywhere reads it everywhere. Every count derives from that one state:

- The Sidebar's Messages dot: any conversation unread (MSG-012).
- The header button's count and the alert panel's: the patient's unread messages, across the patient's conversations (MSG-011).
- The Messages page's Unread tab: the conversations unread (MSG-018).

⚠️ **Discrepancy:** today the header panel and the alert panel count a separate sample thread, ~~and `unreadMessages` also means family messages on the Monitoring card~~ ([messages.md](messages.md) §8, "One unread count"). ℹ️ The Monitoring card no longer shows family messages (PRD Monitoring card PMC-050).

### COM-006 — Group conversations

⚠️ **Decision needed:** whether a conversation can have more than one person besides the clinician (the spec's group chat with the bedside nurse, hospitalist, residents and APCs, Spec §5.3). Recommended: yes, later, on the same model: a group conversation is still about one patient or none, its participants listed in its header, and every rule here holds for it. Wait for the hospitals' messaging to confirm group support (COM-OD-04). The Care team chat brief asks for group conversations; nothing is built.

---

## 4. Where it opens

| Way in | Opens | Scope | Today |
|---|---|---|---|
| Sidebar › **Messages** | The Messages page | Every conversation in scope | Built (MSG-018) |
| A patient's page › **Messages** tab | The Messages page narrowed to the patient | The patient's conversations | Built (MSG-026) |
| A patient's page › app header › **Care team chat** | The header panel, right of the page | The conversation with the patient's bedside nurse (COM-011) | Built, on a sample thread apart from the conversations (MSG-014) |
| The alert panel › **Care team chat** | The alert panel's column | The same conversation (COM-011) | Built, on the same sample thread (MSG-009) |
| The care team panel › **Message** on someone | The bedside nurse: Care team chat. Anyone else: their conversation about the patient on the Messages page, or New message to them | One person | Built (CTM-021, MSG-025) |
| The shift handoff › **Ask {first name}** | New message to the outgoing clinician about the patient | One person | Specified ([shift-handoff.md](shift-handoff.md)) |
| Sidebar › **Ask Intercept Live**; the header's sparkle | Ask Intercept Live's column, left of the page | The AI, not a person | Built (NAV-030) |

No new navigation item: Care team chat is the header panel that's already there.

### COM-010 — The same conversation from every way in

Whichever way the clinician opens a conversation, it's the same one, at the same place: its messages, its draft, what's read, its urgency and its states (COM-001). A conversation that exists is opened, never started again (MSG-025).

### COM-011 — Care team chat: the bedside nurse's conversation beside the page

~~⚠️ **Decision needed:** what the header panel and the alert panel's column show. Recommended: the patient's conversations, one open at a time, with a switcher and New message.~~ ✅ **Resolved:** Care team chat shows one conversation: the clinician's conversation with the patient's bedside nurse (the record's care team names them, MSG-002), taken from the same conversations as the patient's Messages tab and the Messages page, not a thread of its own. So it has the same messages, draft, read state and urgency as the tab's conversation with that nurse, which closes PD-OD-11's one source of truth.

- With no conversation with the bedside nurse yet, the panel shows an empty thread (MSG-004) and the first message sent starts the conversation, about the patient.
- Everyone else on the care team, the hospital's and Intercept's, is reached from the care team panel's **Message** (the Messages page's conversation with them, or New message) and read on the Messages tab.
- The thread and message box are the Messages page's (MSG-003 to MSG-008); the filter stays the panel's (MSG-015).
- ⚠️ **Assumption:** the panel's header has **Open in Messages**, which opens the patient's Messages tab on the same conversation, for search, older history and the patient's other conversations.
- ⚠️ **Decision needed:** when the patient's bedside nurse changes at shift change, whether the panel moves to the new nurse's conversation and the old one stays on the Messages tab (Recommended), or keeps the old one until the clinician changes it (COM-OD-02).
- ⚠️ **Risk:** the name says "care team" and the panel holds one person. Read beside the care team avatars next to it, which open everyone else, it should hold; to check with clinicians.

Why one conversation: the panel is for the quick exchange with the person at the bedside, without leaving the patient. Everything wider belongs in the workspace.

### COM-012 — Moving between the patient's tabs

The header panel stays open, on the same conversation, while the clinician moves between the patient's tabs, the Messages tab included. Its draft stays.

### COM-013 — Switching patients

On another patient's page (the census list, Back, a link), the header panel shows that patient's conversations, or closes when the clinician had it closed there. The previous patient's drafts stay with their conversations. ⚠️ **Assumption:** drafts last for the session; whether they're kept across devices is COM-OD-11.

### COM-014 — Care team chat and Ask Intercept Live, side by side

Both can be open at once: Ask Intercept Live is a column on the left, next to the Sidebar (NAV-030); Care team chat is a panel on the right, beside the Video consult's. They don't share a place, so the clinician can ask Intercept about the patient while writing to the nurse. Opening one never closes the other.

### COM-015 — Care team chat while the Messages tab is open

⚠️ **Assumption:** the header button stays and opens the panel on the Messages tab too. Both show the same conversation in the same state, so nothing disagrees; the panel just repeats the tab. 🙋 Whether the button should instead be pressed and do nothing there is COM-OD-17.

### COM-016 — The header button's name

✅ **Resolved:** the header's **Messages** button and its panel are **Care team chat**, and so is the alert panel's **Messages**. **Messages** stays the name of the Sidebar's workspace and the patient's tab, so two different things don't share one name on the same page. Sentence case, as every label in the app: built on both buttons and both panels, with the `message-circle-heart` icon (intercept.ds `app-header` `1169:318`). ⚠️ **Figma update:** Figma's label reads "Care Team Chat". ⚠️ **Constraint:** the brief calls the AI **Ask Intercept**; the product's name is **Ask Intercept Live** ([glossary.md](glossary.md)), and this PRD keeps it.

---

## 5. A message's life

### COM-020 — From sent to done

A message moves through these states. Each is a different fact, and none implies the next.

| State | It means | Caused by |
|---|---|---|
| **Sent** | It left Intercept | The clinician sends |
| **Delivered** | The person's messaging received it | The hospital's messaging reports it |
| **Read** | The person opened it | The hospital's messaging reports it |
| **Acknowledged** | The person confirmed they have it and own it | The person acknowledges (COM-031) |
| **Answered** | The person wrote back in the conversation | A reply arrives |
| **Follow-up done** | What it asked for is done | The clinician marks it, or the action it asked for is recorded (COM-033) |

Read is not acknowledged: a nurse can open a message and still not have taken it on. Answered is not done: "On it" answers a request for a fluid bolus; the bolus given is done.

⚠️ **Gap:** none of these show today: a sent message shows at once and never fails ([messages.md](messages.md) §5, "Sending, failed, delivered").

### COM-021 — Show only what's reported

A state shows only when the hospital's messaging reports it. When it doesn't (COM-040), the message shows **Sent** and nothing after it; Intercept never shows "Delivered" or "Read" it can't confirm. ⚠️ **Decision needed:** how the clinician sees which states a hospital reports, so "nothing after Sent" isn't read as "not delivered" (COM-OD-06). Recommended: the conversation's channel line names it once ("Hospital messaging · delivery not reported").

### COM-022 — A message that doesn't go

When a message can't be sent (the hospital's messaging is down, the person's account can't be reached), it stays in the thread marked **Not sent**, with **Retry**; it's never dropped silently. An urgent message that can't be sent says so at once, in place, so the clinician can call instead. ⚠️ **Assumption:** the wording; no Figma.

---

## 6. Urgency, acknowledgment and escalation

### COM-030 — Urgency is the message's, whatever the surface

Any message can be urgent, from Care team chat or the Messages page. Real time doesn't mean urgent, and a message on the Messages page isn't routine because of where it was written. Urgent messages look different from routine ones everywhere they show (CC-03, Spec §5.3 "message prioritization"). ⚠️ **Gap:** urgency is the conversation's today, not each message's, and only the Messages page shows it (MSG-020).

✅ **Resolved:** both mark it: the clinician sending a message can mark it urgent, and a message the hospital's messaging flags as high priority arrives urgent.

### COM-031 — Asking for an acknowledgment

✅ **Resolved:** every urgent message asks for an acknowledgment, whoever marked it urgent; a routine message doesn't. The person acknowledges in their own tool when it supports it; when it doesn't, an answer in the conversation counts, and the message says it's awaiting acknowledgment until one comes. ⚠️ **Gap:** whether the hospitals' tools support an acknowledgment at all is unknown (COM-040).

### COM-032 — Unanswered and escalation

An urgent message that isn't acknowledged doesn't wait in a list: it escalates through Clinical Alerting, as every urgent piece of work does ([care-coordination.md](care-coordination.md), "CCO-002 — Urgent work never depends on this alone"). ⚠️ **Constraint:** this PRD sets no time limit, escalation target or hospital policy. How long before it escalates, and to whom (the charge nurse, the unit's phone, a call), need clinical validation and each hospital's policy (COM-OD-07, with MON-OD-08's escalation targets).

### COM-033 — Follow-ups

⚠️ **Decision needed:** whether a message can carry a follow-up owed by the clinician or the person (COM-OD-09). Recommended: not as a separate object in this phase. A request that needs action at the bedside is a bedside task ([bedside-tasks.md](bedside-tasks.md)); a follow-up the clinician owes is in their Inbox ([inbox.md](inbox.md)). What the handoff counts as an "unresolved message" ([shift-handoff.md](shift-handoff.md)) is then: an urgent message not acknowledged, or a message from the hospital the clinician hasn't answered.

### COM-034 — An unavailable person

When the person is Away or Offline (their presence, CTM-020), the message box says so before sending ("Kelly Ortiz, RN is offline. Your message waits until they're back.") and the message is still sent. Nothing stops it. For an urgent message to someone unavailable, the line points to who else is on the patient's care team now. ⚠️ **Gap:** presence comes from the hospital's systems only where they expose it (Spec §5.3, Overlay mode); without it, no dot and no line (COM-040).

### COM-035 — Shift change

✅ **Resolved:** a conversation about a patient belongs to Intercept's coverage of that patient: when the clinician's shift ends, the next clinician covering the patient sees it, with its history and what's unread, and the person at the hospital keeps writing in the same conversation. A conversation about no patient stays with the clinician who had it. The handoff lists what's unresolved (COM-033). On the hospital's side, when the bedside nurse goes off shift, a new message about the patient goes to the bedside nurse on shift (the care team), not to the old conversation.

### COM-036 — What notifies

A message from the hospital notifies the clinician through the unread dot and counts (COM-005); a routine message never interrupts. ⚠️ **Decision needed:** whether an urgent message interrupts (a toast, a sound) when no surface showing its conversation is on screen (COM-OD-12; [messages.md](messages.md) §8, "Urgent vs routine"). Recommended: an urgent message notifies once, with the alert toasts' place on screen and the muted-toasts rule, and never again for the same message from another surface, so the clinician isn't told twice.

### COM-037 — Messages aren't orders, notes or emergencies

A message is informal clinical communication. It never:

- Carries an order to sign: orders are signed in Order entry ([order-entry.md](order-entry.md)). A message may ask the bedside to act on an order already placed.
- Replaces the patient's note: notes are written and signed in Clinical documentation ([clinical-documentation.md](clinical-documentation.md)).
- Replaces the hospital's emergency response: a deteriorating patient is escalated (PD-092) and a code is called by the hospital's own process.

Why: each of those has its own sign-off, record and accountability. A message that reads like an order, without them, is a safety risk.

---

## 7. The hospital's messaging

### COM-040 — When a hospital's messaging can't do something

The bridge to each hospital's tool (Spec §5.3, §6.11) decides what Intercept can show. For each capability, what Intercept does when the tool doesn't support it:

| Capability | Needed for | Without it |
|---|---|---|
| Identity of each person (who they are in the hospital's tool) | Starting a conversation, presence | The person can't be messaged from Intercept; they show without Message |
| A patient per conversation | MSG-001 | A message about no patient, or about several, needs a rule before it's shown (MSG-001's Gap; COM-OD-04) |
| History | Showing earlier messages | The conversation starts at the first message through Intercept |
| Presence | COM-034 | No presence dot or line |
| Typing | MSG-007 | No "is typing…" |
| Delivered, read | COM-020 | The message shows Sent and nothing after (COM-021) |
| Acknowledgment | COM-031 | An answer in the conversation counts as one |
| Priority | COM-030 | Only the clinician's urgent mark |
| Attachments | MSG-005, MSG-006 | Photos and files can't be sent to that hospital; the + says so |
| Group conversations | COM-006 | One person per conversation |
| Retention and deletion rules | COM-062 | ⚠️ **Gap:** unknown |

⚠️ **Gap:** what each hospital's tool supports (Epic Secure Chat, Cerner Secure Messaging, TigerConnect), in Integrated and Overlay mode, isn't known (COM-OD-04). Overlay mode may reach a tool only through deep links or screen operation, with less of the above (Spec §5.3).

### COM-041 — The prototype simulates; it doesn't promise

The prototype's replies, typing line, presence and delivery are made up (MSG-008, MSG-024). None of them is a claim about what a hospital's tool can do. A demo shows them as a simulation.

### COM-042 — A hospital's messaging is down

When Intercept loses its connection to a hospital's messaging, that hospital's conversations say so in place ("Can't reach Sidney Regional's messaging. Messages wait to send."), new messages wait as **Not sent** (COM-022) and nothing pretends to be delivered. The hospital's connection state is the one Clinical surveillance shows ([clinical-surveillance.md](clinical-surveillance.md)). ⚠️ **Assumption:** the wording; no Figma.

---

## 8. Ask Intercept Live and communication

### COM-050 — Ask Intercept Live isn't a channel

Ask Intercept Live is the clinician's conversation with Intercept's AI ([chat-composer.md](chat-composer.md)); no person reads it. It has its own history, kept apart from human conversations: nothing said to Ask Intercept Live is sent to a person, and no human conversation is stored in its history.

### COM-051 — What it may do with communication

| Ask Intercept Live may… | Today |
|---|---|
| Summarize the patient's conversations ("What did the bedside tell us overnight?"), citing each message it uses | Not built |
| List questions still unanswered and urgent messages not acknowledged | Not built |
| Draft a message to someone, from the patient's chart and the conversation | Built inside the thread: quick requests with instructions are drafted by Intercept, marked as such, for the clinician to review (MSG-005). Not from Ask Intercept Live's column |
| Suggest who to write to, from the care team and their presence | Not built |
| Prepare a message from a finding it reports ("Draft a message to Kelly about the lactate") | Not built |

### COM-052 — The clinician sends, or nothing goes

A draft from Intercept lands in the message box of the right conversation (opening Care team chat on it when needed), marked as drafted by Intercept, and goes only when the clinician sends it, as drafted or edited. Intercept never sends a message, starts a conversation or acknowledges one on its own. This is the product's draft rule ([care-coordination.md](care-coordination.md), "CCO-001 — Intercept drafts, a clinician decides").

⚠️ **Decision needed:** whether a sent message keeps a record that Intercept drafted it: in the audit only, or visible to the person too (COM-OD-14). Recommended: in the audit only; to the person it's the clinician's message, which they reviewed and sent.

### COM-053 — What it may read

Ask Intercept Live reads only the conversations the clinician can read (§11), and only for the clinician asking. ⚠️ **Decision needed:** whether reading clinicians' conversations is allowed at all, and under which retention and consent rules, needs compliance validation (COM-OD-15).

---

## 9. Workflows

| # | Scenario | Way in | Who | What happens | Outcome | Today |
|---|---|---|---|---|---|---|
| 1 | Immediate update while reviewing vitals | Sarah Miller's page, Live monitoring › header › Care team chat | The intensivist; Kelly Ortiz, RN (bedside nurse, Online) | The panel opens on Kelly's conversation about Sarah, the bedside nurse's, beside the monitor; /vitals writes "Can you send a new set of vitals?"; Sent, then Delivered and Read where Sidney's messaging reports them; Kelly answers in seconds | The answer is in the same conversation on the Messages tab and page; nothing to read twice | Thread built, on separate data (COM-011) |
| 2 | Non-urgent specialist review | The patient's Specialist consult request ([specialty-care-access.md](specialty-care-access.md)) | The intensivist; a specialist | The consult is requested, not messaged; questions before or after the session are COM-OD-10 | The consult's own lifecycle carries it | Consult built; messaging the specialist not defined |
| 3 | Continue a conversation in the workspace | Sidebar › Messages | The intensivist; Kelly Ortiz, RN | The conversation started in Care team chat is in the list, its draft and read state as left | Same conversation, more room | Built for page and tab; not with the panel |
| 4 | Message someone off shift | The care team panel › Message on a hospitalist shown Offline | The APP | New message to them about the patient; the line says they're offline and the message waits (COM-034) | It's delivered when their tool takes it; the handoff and Inbox don't count it as the clinician's to chase | New message built; the line not built |
| 5 | Review conversations at handoff | The handoff panel | The outgoing and incoming clinicians | The handoff lists each patient's unresolved messages (COM-033); the incoming clinician opens them from it, history intact (COM-035) | Nothing unanswered is lost at shift change | Not built ([shift-handoff.md](shift-handoff.md)) |
| 6 | Urgent message needing acknowledgment | Care team chat on Margaret Hayes | The intensivist; Nicole Bennett, RN (charge nurse) | Sent as urgent, which asks for an acknowledgment; unacknowledged past the hospital's limit, it escalates through Clinical Alerting (COM-032) | Acknowledged, or escalated; both in the audit | Not built; limits undecided (COM-OD-07) |
| 7 | Summarize the patient's communication | Ask Intercept Live, on Sarah Miller's page | The intensivist; Ask Intercept Live | "What has the bedside told us since midnight?" gets a summary citing each message, and any urgent message not acknowledged | The clinician knows what's open without reading every conversation | Not built (COM-051) |
| 8 | Intercept drafts, the clinician sends | Ask Intercept Live, or a quick request in the thread | The intensivist; Kelly Ortiz, RN | The draft lands in Kelly's conversation, marked "Drafted by Intercept…"; the clinician edits and sends (COM-052) | Only what the clinician sent reaches Kelly | Built in the thread (MSG-005); not from Ask |
| 9 | From a conversation to a video consult | Care team chat or the Messages tab, Kelly Ortiz's conversation | The intensivist; Kelly Ortiz, RN | The header's Video consult calls Kelly through the room's camera ([video-consult.md](video-consult.md)); the panel stays beside the call | The call and the conversation sit side by side on the patient's page | Built (the header's Video consult) |
| 10 | Conversations about several patients | Sidebar › Messages | The intensivist; nurses at three hospitals | One row per person and patient; Unread and Urgent narrow them; each opens with its patient's bar | No message read against the wrong patient (MSG-001) | Built |

---

## 10. Who can do what

Requirements §4 is the baseline. This is the repo's first capability × role table.

| Capability | Intensivist | APP | Critical Care RN | Specialist |
|---|---|---|---|---|
| Read and write conversations about the patients in their scope | ✓ | ✓ | ✓ | 🙋 COM-OD-10 |
| Start a conversation (New message, the care team's Message) | ✓ | ✓ | ✓ | 🙋 |
| Mark a message urgent and ask for an acknowledgment | ✓ | ✓ | ✓ | 🙋 |
| Message Intercept colleagues on shift | ✓ | ✓ | ✓ | — |
| Ask Intercept Live to summarize or draft from conversations | ✓ | ✓ | ✓ | — |
| See conversations at hospitals outside their scope | — | — | — | — |

A role without a permission doesn't see the control. The bedside nurse and the hospital's team use their own tool and its permissions.

---

## 11. Privacy, access and record

| Rule | Source | Status |
|---|---|---|
| A clinician sees only conversations at the hospitals in their scope, about patients they may see | Requirements §4; Spec §5.3 | Confirmed |
| A conversation belongs to one hospital's tenant; a conversation with an Intercept colleague belongs to Intercept, as the service-deliverer | Spec §5.3 (tenant scope), §6.11 | ⚠️ **Assumption:** to validate with security |
| A conversation about a patient is read by its participants and by the clinicians covering the patient, the next shift's included (COM-035) | — | ✅ **Resolved:** to validate with security |
| Every message and state change is kept and auditable per patient | CC-09; Spec §5.3, §6.11 "medical-legal record retention" | Confirmed; not built (MSG-021) |
| How long conversations are kept, and whether the hospital's or Intercept's retention rule applies | Spec §6.11 | 🙋 COM-OD-15 |
| Messages carry protected health information, handled as the rest of the patient's record | Spec §6.8, §6.11 | Confirmed |
| Ask Intercept Live reads conversations only for the clinician asking, within their access | — | ⚠️ **Decision needed:** COM-OD-15 |
| Nothing Intercept drafts is sent without the clinician (COM-052) | CCO-001 | Confirmed |

### COM-062 — The record

Each message, its states, an urgent mark, an acknowledgment and an escalation are recorded with who and when. ⚠️ **Assumption:** the patient's Live feed shows the steps that matter (an urgent message sent, acknowledged, escalated), as the care coordination parts do ([care-coordination.md](care-coordination.md), CCO-003); routine messages don't fill it.

---

## 12. Shared building blocks

The surfaces share pieces, not one interaction model: Care team chat stays compact and Messages stays a workspace.

| Piece | Shared component today | Used by | Missing |
|---|---|---|---|
| A conversation in a list | `ConversationRow` | Messages page and tab | — |
| The conversation's header | `MessageHeader` | Messages page and tab | — |
| A message | `ChatMessage`, `ChatDayDivider` | Every thread | Lifecycle state, Not sent with Retry, an urgent mark per message, awaiting acknowledgment |
| The message box | `ChatComposer` | Every thread and Ask Intercept Live | The urgent and acknowledgment choice; the unavailable line |
| A person and their presence | `Avatar`, `AvatarBadge`, `CareTeamMember` | Care team panel, Messages rows | — |
| Unread and urgent marks | `UnreadIcon`, `CircleAlertFilledIcon`, `Counter` | Messages rows, header buttons | — |
| Empty | `EmptyState` | Messages page and tab | Loading, can't reach the hospital (COM-042) |
| The side panel | The patient page's panel place | Video consult, Messages, Pathway | — |

⚠️ **Gap:** two thread implementations exist: the alert panel and header panel's (`ConsultMessages`, a sample thread per patient) and the Messages page's (`MessagesPanel`, per conversation). COM-001 needs one, on the conversations.

---

## 13. States

| State | Every surface shows | The clinician can |
|---|---|---|
| No conversation about the patient | "No messages yet" and New message (MSG-026) | Start one |
| Loading | ⚠️ **Gap:** not designed | Wait |
| A message sending | It in the thread at once, Sent once it leaves | Keep writing |
| Not sent (COM-022) | **Not sent** on the message, **Retry** | Retry, or call |
| Hospital's messaging down (COM-042) | A line on that hospital's conversations | Read; messages wait |
| Person away or offline (COM-034) | Their dot; the line over the message box | Send anyway |
| Urgent, awaiting acknowledgment (COM-031) | The urgent mark and "Awaiting acknowledgment" | Wait, call, or see it escalate |
| Escalated (COM-032) | The escalation on the message and in the patient's Live feed | Follow the alert |

---

## 14. Accessibility

- A lifecycle state is text, not only an icon ("Sent", "Read", "Not sent"), and read with the message.
- Urgent is said in words wherever it's marked ("Urgent"), never by color alone (UX-03).
- A message that fails, an escalation and an acknowledgment arriving are announced as status messages.
- Opening Care team chat by its button focuses the message box; opening on its own for a new message never moves focus (MSG-010, MSG-022).

---

## 15. What this changes in the build

ℹ️ For the build that follows the decisions in §17; nothing here changes code now.

1. **One conversation source for every surface:** the header panel and the alert panel's column show the bedside nurse's conversation from the Messages page's data, retiring the separate sample thread (`ConsultMessages`, `sampleBedsideThread`) and its own unread count (COM-001, COM-005, COM-011).
2. **Care team chat:** the panel on the bedside nurse's conversation, with Open in Messages (COM-011). The buttons and panels are already renamed (COM-016).
3. **Message lifecycle in the data and the thread:** `sentAt` plus states, Not sent with Retry (COM-020 to COM-022); `ChatMessage` gains a state line.
4. **Urgency per message and acknowledgment:** in the data, the composer and the thread, the hospital's priority carried in (COM-030, COM-031); `MessageConversation.urgent` derives from its messages.
5. **Shift change:** conversations about a patient follow the patient's coverage (COM-035).
6. **One unread count:** the Sidebar dot, header counts and Unread tab from one read state; family messages get their own name (COM-005).
7. **Ask Intercept Live:** a summary and a draft that lands in a conversation (COM-051, COM-052).
8. **Stories:** Messages (Not sent, Awaiting acknowledgment, Offline person), Patient details (Care team chat on the bedside nurse's conversation, Open in Messages), the alert panel's column on the conversations.

---

## 16. Acceptance criteria

| ID | Given | When | Then |
|---|---|---|---|
| COM-AC-01 | Sarah Miller's page, Kelly Ortiz's conversation about her open in the header panel | The clinician sends "Can you send a new set of vitals?" and opens the Messages tab | The tab's Kelly Ortiz conversation has the message, and only once (COM-001) |
| COM-AC-02 | A message from Kelly Ortiz about Sarah Miller, unread | The clinician reads it in the header panel | The Messages page and tab show it read, the header count and the Sidebar dot drop by it (COM-005) |
| COM-AC-03 | A draft in Kelly Ortiz's conversation in the header panel | The clinician opens the Messages tab, then the Timeline tab | The draft is in the conversation on the tab, and still in the panel after (COM-010, COM-012) |
| COM-AC-04 | Sarah Miller's page; the record names Kelly Ortiz, RN as her bedside nurse | The clinician opens Care team chat | It shows Kelly Ortiz's conversation about Sarah Miller, the same as the Messages tab's, and no other (COM-011) |
| COM-AC-05 | Care team chat open | The clinician opens Ask Intercept Live | Both are open, Ask Intercept Live on the left and Care team chat on the right (COM-014) |
| COM-AC-06 | A hospital whose messaging reports no read state | The clinician sends a message | It shows Sent and nothing after it; never Read (COM-021) |
| COM-AC-07 | The hospital's messaging is down | The clinician sends a message | It shows Not sent with Retry and the conversation says the hospital can't be reached (COM-022, COM-042) |
| COM-AC-08 | Mark Ellison, PharmD, Away | The clinician writes to Mark Ellison | The line over the message box says Mark Ellison is away and the message waits; Send still sends (COM-034) |
| COM-AC-09 | An urgent message, which asks for an acknowledgment | No acknowledgment comes within the hospital's limit | It escalates through Clinical Alerting and the patient's Live feed records it (COM-032) |
| COM-AC-10 | Ask Intercept Live drafts a message to Kelly Ortiz | The draft appears | It's in Kelly's conversation's message box, marked drafted by Intercept, unsent until the clinician sends it (COM-052) |
| COM-AC-11 | A conversation with Ask Intercept Live about Sarah Miller | The clinician opens her Messages tab | None of it is in any conversation (COM-050) |
| COM-AC-13 | The clinician's shift ends with an unread message from Kelly Ortiz about Sarah Miller | The next clinician covering Sarah Miller opens her Messages tab | Kelly Ortiz's conversation is there with its history, the message unread (COM-035) |
| COM-AC-14 | A message from Sidney Regional flagged high priority by its messaging | It arrives | It shows urgent and asks for an acknowledgment (COM-030, COM-031) |
| COM-AC-12 | An urgent message, the clinician on Monitoring | It arrives | One notification; opening the conversation from it or from Messages doesn't notify again (COM-036) |

---

## 17. Open decisions

| ID | Question | Owner | Recommendation |
|---|---|---|---|
| COM-OD-01 | ~~Rename the header's and the alert panel's **Messages** to **Care team chat** (COM-016)~~ ✅ **Resolved:** yes | Product | |
| COM-OD-02 | ~~What Care team chat shows (COM-011)~~ ✅ **Resolved:** the conversation with the patient's bedside nurse, from the shared conversations (closes PD-OD-11). 🙋 Still open: whether it moves to the new bedside nurse's conversation at shift change | Product, Design | Moves to the new nurse's |
| COM-OD-03 | ~~Who reads a conversation after the clinician's shift (COM-035, §11)~~ ✅ **Resolved:** the next clinician covering the patient, for a conversation about a patient | Product, Clinical | |
| COM-OD-04 | ⚠️ **Gap:** what each hospital's messaging supports (identity, patient per conversation, history, presence, typing, delivered, read, acknowledgment, priority, attachments, groups), in Integrated and Overlay mode (COM-040, COM-006) | Engineering, Intercept | Survey Epic Secure Chat, Cerner Secure Messaging, TigerConnect first |
| COM-OD-05 | ~~Who marks a message urgent, and whether every urgent message asks for an acknowledgment (COM-030, COM-031)~~ ✅ **Resolved:** both the clinician and the hospital's flag; every urgent message asks for one | Clinical | |
| COM-OD-06 | 🙋 How a hospital's missing states are explained, so "Sent" alone isn't read as "not delivered" (COM-021) | Product, Design | Name it once on the channel line |
| COM-OD-07 | 🙋 How long an urgent message waits for an acknowledgment, and who it escalates to, per hospital (COM-032; MON-OD-08) | Clinical, Intercept | Each hospital's policy; no default until validated |
| COM-OD-08 | 🙋 Whether messages carry a category (lab request, medication update, status update) for operational logging, and who sets it (COM-004; Spec §5.3) | Product, Operations | From the quick request when one is used; none otherwise |
| COM-OD-09 | 🙋 Whether a message can carry a follow-up, or follow-ups stay bedside tasks and Inbox items (COM-033) | Product | Tasks and Inbox items |
| COM-OD-10 | 🙋 Whether the specialist messages the requesting clinician outside the consult session, and through which channel (§2, §10) | Product, Clinical | Inside the consult only for now |
| COM-OD-11 | 🙋 Whether drafts are kept across sessions and devices (COM-013) | Product, Engineering | — |
| COM-OD-12 | 🙋 Whether an urgent message interrupts (toast, sound), and which PRD owns notifications (COM-036, §1.1) | Product | A toast once, in this PRD until notifications grow beyond alerts and messages |
| COM-OD-13 | 🙋 Whether MSG-001, MSG-019, MSG-020 and MSG-021 move here from PRD Messages (§1.1) | Product | Move them once this model is approved |
| COM-OD-14 | 🙋 Whether a message Intercept drafted says so to the person, or only in the audit (COM-052) | Product, Compliance | Audit only |
| COM-OD-15 | 🙋 Retention of conversations (whose rule applies), and whether Ask Intercept Live may read clinicians' conversations (§11, COM-053) | Compliance, Security | — |
| COM-OD-17 | 🙋 Whether the header's button opens Care team chat on the patient's Messages tab too, or stays pressed and does nothing there (COM-015) | Product, Design | It opens the panel |
| COM-OD-16 | 🙋 ID prefix: `COM-`, `COM-AC-` and `COM-OD-` are new repo-local IDs, to confirm with the team | Product | — |

---

## 18. Out of scope

- The Messages page's and tab's layout, the thread, the composer and New message: [messages.md](messages.md).
- Ask Intercept Live's answers, commands and sources: [chat-composer.md](chat-composer.md).
- The video consult and the huddle call: [video-consult.md](video-consult.md), [care-team.md](care-team.md) (CTM-041).
- Bedside tasks and nudges: [bedside-tasks.md](bedside-tasks.md).
- Messages to the family: [family-update.md](family-update.md).
- Voice calls and call queues (Spec §5.3, §6.13): not specified.
- A screen for the bedside nurse inside Intercept: on the roadmap (Spec §3.11).
