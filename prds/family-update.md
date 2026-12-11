---
requirements: [CC-08, CC-09, WF-08, BR-07]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 11, 2026
Created by: Julio Caunedo
Last updated: Dec 11, 2026
Latest update: the family's phone links to the bedside nurse's phone view in the new PRD Shared bedside tasks (BTK-040, BTK-OD-04). Why: the shared bedside tasks moved out of PRD Care coordination into their own PRD.
Recent updates: Earlier on Dec 11, 2026, each scenario patient got a designated contact in the sample data (FAM-010, closing FAM-OD-03), Linda Shaw's daughter becoming Heather Shaw. The PRD was created the same day, moving the family update out of PRD Care coordination.
Scope: The family update in Intercept Live's Clinical workspace: a plain-language update to a patient's designated family contact, drafted by Intercept Live, that a clinician sends as drafted, edits or doesn't send; the reply to a question from the family; the family's link and the optional video call. Not built.
Purpose: Defines the family update before it's designed, so the draft, the clinician's decision and what reaches the family follow one rule, and the open decisions are settled first.
-->

# PRD — Family update

**Product:** Intercept Live — Virtual Care OS  
**Module:** Care Coordination, Communication & Telepresence (Spec §5.3)  
**Location:** **Update family** in the patient page's Create menu (the header's +); a question from the family about the patient (FAM-021); the family's screen is a phone mock beside the prototype (FAM-060)  
**Audience:** Intensivists and APPs; the Critical Care RN is open (FAM-OD-02). The family reads the update on their phone, with no Intercept Live account  
**Description:** The team tells a patient's family how they are, what changed and what's next, in plain language, without writing it from scratch and without anything reaching the family that a clinician hasn't read.  
**Source:** built today: `src/layouts/intercept-live/shared/quick-requests.tsx` (/family, a message to the bedside nurse), the Monitoring card's family message count (`PatientMonitoringCard` `unreadMessages`). Not built: everything in §4 to §9  
**Figma:** none yet  
**Status:** Not yet designed. Defined, not built; in this phase only if a scenario uses it (FAM-OD-01)  
**Last updated:** December 11, 2026

---

## 1. Overview

A patient in a small hospital at night often has family far away: Margaret Hayes's daughter is in Omaha, hours from Chadron. They hear little, late, and usually only when someone has time to call. The family update lets the team keep them in the loop: Intercept Live drafts an update from the patient's record in plain language, the clinician reads it, changes what they want, and sends it, or doesn't. The family gets it by a secure link on their phone, and can be invited to a short video call.

The rule that holds it together: **nothing reaches the family that a clinician hasn't read and sent** (FAM-001). The draft saves the clinician the writing, never the judgment.

ℹ️ Related specs: the family update is one of Care coordination's parts, which share the rules in [care-coordination.md](care-coordination.md) ("CCO-001 — Intercept drafts, a clinician decides", "CCO-003 — It's on the patient's record"). A family member in a specialist consult, by the same kind of link, is in [specialty-care-access.md](specialty-care-access.md) (SCA-044). The video call is the Family update row of [bedside-camera.md](bedside-camera.md). The family message count on the Monitoring card is in [monitoring-card.md](monitoring-card.md) ("PMC-050 — Family messages").

### 1.1 Source documents

1. Requirements specification snapshot (`documents/specs/requirements-specification.md`): CC-08 (family communication: question in, AI-drafted reply, clinician accepts, edits or refuses, sent; optional video invite; a Should only if a scenario uses it, D-12), CC-09 (audit), WF-08 (the family update workflow), BR-07 (every suggestion records an outcome: accepted, modified, declined with rationale, elapsed), the patient's designated family contact (scenario fields), Act 1 (Margaret, "family update").
2. Design update spec (`documents/specs/design-update-spec.md`): DU-26 (new component: family update; the family's phone screen can be a mock; Scenario 1).
3. Client notes (`documents/slack-notes-from-client.md`), Idea 1, "Enhancing Family Engagement": a notification to the designated contact when the clinician starts an encounter, a video update that can loop in the bedside RN, and scheduling a follow-up; consent, authorized-contact verification and notification preferences.
4. System Specification §5.3 and §5.18 (patient-side participants are encounter-scoped).

### 1.2 What's built today

- The quick request **/family** asks the bedside nurse "Is the family at the bedside? I'd like to update them." ([messages.md](messages.md), MSG-005). It's a message to the bedside, not to the family.
- The Monitoring card counts unread family messages, with nothing to open them ([monitoring-card.md](monitoring-card.md), "PMC-050 — Family messages").
- Margaret Hayes's video consult has the bedside nurse say her daughter asked to be called if anything changed.

There's no family update and no family question. Each scenario patient has a designated contact in the sample data (FAM-010), which no screen shows yet.

## 2. Users and use cases

| User | Role here |
|---|---|
| **Intensivist** | Starts an update, reviews and sends it; answers a family question; invites the family to a video call |
| **APP** | As the intensivist |
| **Critical Care RN** | Open (FAM-OD-02) |
| **Bedside nurse** | No Intercept Live screen; can be asked to join the family's video call, by a notification on their phone |
| **The family** | The patient's designated contact: a counterparty with no account. Gets the update by a secure link, can reply with a question, can join a video call when invited |

| ID | Use case | Example |
|---|---|---|
| FAM-UC-01 | Update the family after a change | Scenario 1, 06:10: Margaret is breathing more easily and stays at Chadron. Joanna Smith picks **Update family**, changes one sentence, and sends it to Margaret's daughter. |
| FAM-UC-02 | Answer a family question | Margaret's daughter writes "How did Mom's night go?" Intercept Live drafts a reply under the question; the intensivist sends it as drafted. |
| FAM-UC-03 | Talk to the family on video | With the update, the intensivist invites the daughter to a video call and asks the bedside nurse to join. |
| FAM-UC-04 | Decide not to send | The daughter just called the nurses' station and heard the news. The intensivist picks **Don't send**, "Family already updated by phone". |

## 3. Rules

### FAM-001 — A clinician sends it, or nothing goes

An update reaches the family only when a clinician picks **Send update**, as drafted or edited. Intercept Live never sends one on its own, on a timer or when a draft is left open. This is Care coordination's rule ([care-coordination.md](care-coordination.md), "CCO-001 — Intercept drafts, a clinician decides"): the update speaks for the team to someone who will act on it.

### FAM-002 — The designated contact, that patient only

An update goes only to the patient's designated contact from the hospital's record (FAM-010), and its link opens only that update and the ones before it for that patient: never the record, the chart, values, images or anyone else. Who may receive updates, and the patient's consent to it, follow the hospital's own process, as for a family member in a specialist consult ([specialty-care-access.md](specialty-care-access.md), SCA-044).

### FAM-003 — Plain language, nothing the record doesn't say

The draft is written for a family member, not a clinician (FAM-031). Every statement in it comes from the record; the clinician sees where each one comes from. It never gives a prognosis, odds or a promise ("she'll be home Friday"), and never states a value without what it means.

### FAM-004 — Every outcome is recorded

Each update records its outcome, as every suggestion does (BR-07): **Sent as drafted**, **Sent edited**, **Not sent** (with the reason) or **Left unsent** (FAM-OD-06). Each sent or not-sent update is a line in the patient's Live feed with who and when ([care-coordination.md](care-coordination.md), "CCO-003 — It's on the patient's record").

## 4. The designated contact

### FAM-010 — Who it goes to

The designated contact comes from the hospital's record: their name, how they're related, their mobile number and their preferred language. One contact per patient. The draft panel shows it at the top: "To: Karen Hayes, daughter · (402) 555-0137".

- **No contact on record:** **Update family** stays in the menu, and the panel says "No family contact on record. Add one in {hospital}'s record to send updates." with nothing to send. Intercept Live doesn't edit the contact.
- **Preferred language not English:** see FAM-OD-04.

Each scenario patient's contact, following what their scenario already says about the family (FAM-OD-03). The other patients have none, so they show the No contact state.

| Patient | Contact |
|---|---|
| Margaret Hayes (Scenarios 1, 6) | Karen Hayes, daughter · (402) 555-0137 |
| Dale Reynolds (Scenario 2) | Carol Reynolds, wife · (308) 555-0142 |
| Rosa Medina (Scenario 3) | Elena Medina, daughter · (308) 555-0168. Rosa speaks Spanish; Elena, English |
| Tyler Kessler (Scenario 4) | Lisa Kessler, sister · (308) 555-0119 |
| Walter Pierce (Scenario 5) | Nancy Pierce, wife · (308) 555-0183 |
| Linda Shaw (Scenario 5) | Heather Shaw, daughter · (308) 555-0154, the emergency contact on her face sheet |

ℹ️ For developers: `sample-data/sample-family-contacts.ts`, typed with `FamilyContact` (`shared/family-contact.ts`).

Margaret Hayes's daughter is Karen Hayes everywhere: in Omaha, she asked to be called if anything changed (Scenario 1's video consult), and checks in daily (Scenario 6's discharge plan). The name avoids confusion with Linda Shaw (Scenario 5).

## 5. Starting an update

### FAM-020 — From the patient's page

**Update family** in the patient page's Create menu (the header's +, with New note and Prepare handoff; [patient-details.md](patient-details.md), PD-014) opens the family update panel with a draft. The draft covers what happened since the last update sent to this contact, or since admission when there's none.

⚠️ **Assumption:** the panel opens on the patient's page, as a side panel beside the tabs like the Live feed, so the clinician can check the chart while reading the draft.

### FAM-021 — A question from the family

A question the family sends from their link arrives about the patient: the Monitoring card's family message count goes up (PMC-050), and opening it shows the question with a reply drafted under it, in the same panel. The reply answers the question first, then what changed.

⚠️ **Decision needed:** where family questions live besides the card: a family conversation in Messages, or only on the patient's page (FAM-OD-05; [messages.md](messages.md) leaves family conversations open). Recommended: on the patient's page only, in this panel, since the family talks about one patient and never to the bedside.

## 6. The draft

### FAM-030 — What the panel shows

From top to bottom:

1. **To:** the contact, their relationship and number (FAM-010).
2. **The question,** when the family asked one (FAM-021).
3. **The draft,** editable in place.
4. "Drafted by Intercept Live. Review it before sending." with the AI mark, and **Sources** (what the draft drew from, each with its time: "Keep at Chadron · 2:58 AM", "SpO₂ 95% on 2 L · 6:00 AM").
5. **Invite to a video call** (FAM-050), off by default.
6. **Send update**, **Don't send**.

### FAM-031 — How it's written

- **Who's writing:** the clinician by name and role, and the hospital: "This is Dr. Joanna Smith, the critical care doctor working with the nurses at Chadron Memorial."
- **How they are now,** in a sentence.
- **What changed and what the team did,** in everyday words: "a mask that helps her breathe" for BiPAP, "medicine to clear the extra fluid" for IV furosemide.
- **What's next,** without dates or outcomes the record doesn't hold.
- **Who to call:** the hospital's number from the record.
- Short: under 120 words. No values unless the family asked for one, and then with what it means.

Example, Margaret Hayes, Scenario 1, 06:10:

> Hi Karen, this is Dr. Joanna Smith, the critical care doctor working with the nurses at Chadron Memorial. Your mother had a hard night with her breathing: extra fluid built up in her lungs. We started a mask that helps her breathe and a stronger medicine to clear the fluid. She's responding well. By 6 this morning she was breathing more easily and needed less oxygen. She's staying at Chadron, close to home, and we're watching her closely. We'll let you know if anything changes. If you have questions, call the nurses' station at (308) 555-0100.

⚠️ **Assumption:** the draft speaks for the clinician who sends it, in the first person. A team voice ("Your mother's care team") is the alternative (FAM-OD-07).

### FAM-032 — What Intercept Live never does in a draft

- Send it (FAM-001).
- Include something the record doesn't say, or that the clinician can't trace to a source.
- Give a prognosis, odds, a discharge date or a promise.
- Mention a sensitive diagnosis the family may not know (a new cancer, HIV, a mental health or substance use diagnosis); the clinician adds it if it's theirs to tell.
- Mention other patients, staff by name other than the sender, or the bedside nurse's workload.

When the record has too little since the last update, it says so instead of padding: "Nothing has changed since your 9 PM update. She's resting, and her breathing is steady."

## 7. Sending, or not

### FAM-040 — The clinician's choice

- **Send update** sends the draft as it reads now. "Sent to Karen Hayes · 6:12 AM" replaces the buttons, with "Edited by you" when it was changed.
- **Don't send** asks why, with one choice: "Family already updated", "Not the right time", "I'll call them myself" or "Other" (with a note). Nothing goes out; the draft is kept on the record as Not sent.
- Closing the panel keeps the draft unsent; **Update family** reopens it.

⚠️ **Assumption:** a reason is required to not send, because BR-07 records a decline with its rationale.

### FAM-041 — Delivery

The update goes to the contact's mobile number as a text message with a secure link: "Dr. Joanna Smith sent an update about Margaret Hayes from Chadron Memorial. View it: {link}". The link needs no account and opens only this patient's updates (FAM-002). The family's screen (FAM-060) shows when it was opened; the panel then reads "Sent · opened 6:20 AM".

- **Couldn't send** (the number fails): "Couldn't send the update. Try again." with **Try again**; the draft is kept.

⚠️ **Decision needed:** how long a link works (FAM-OD-08). Recommended: until the patient leaves the hospital, then it shows "This link has expired. Call {hospital} for news."

## 8. The video call

### FAM-050 — Invite to a video call

With **Invite to a video call** on, the update ends with **Join video call** on the family's screen. When the family joins, the clinician gets "Karen Hayes is waiting to join" and starts the call from the patient's page; the video consult opens with the family's tile beside the bedside camera ([video-consult.md](video-consult.md)). **Ask the bedside nurse to join** notifies the bedside nurse's phone (the Family update row of [bedside-camera.md](bedside-camera.md)). The AI Notetaker asks for the family's approval like anyone else on the call, as in a specialist consult (SCA-044). ⚠️ **Gap:** the notetaker doesn't ask the patient or family yet ([video-consult.md](video-consult.md), VID-011).

⚠️ **Decision needed:** whether the video call is in the prototype (FAM-OD-09). Recommended: not in this phase; the update alone shows the flow.

## 9. The family's screen (phone mock)

### FAM-060 — What the family sees

A phone screen beside the prototype (DU-26), like the bedside nurse's phone view ([bedside-tasks.md](bedside-tasks.md), "BTK-040 — A phone beside the prototype"):

- The hospital's name, then "Update about Margaret Hayes", who sent it and when ("Dr. Joanna Smith · 6:12 AM").
- The update.
- **Call the nurses' station** (the hospital's number) and, when invited, **Join video call**.
- **Ask a question:** a field and **Send**, which reaches the clinician as a family question (FAM-021).
- Earlier updates, newest first.

Nothing else from the record. No Intercept Live branding beyond "Sent with Intercept Live" at the bottom.

⚠️ **Decision needed:** how the presenter opens the family's phone (FAM-OD-10). Recommended: a switch in the Prototype menu, as the bedside nurse's phone (BTK-OD-04).

## 10. Who can do what

| Capability | Intensivist | APP | Critical Care RN |
|---|---|---|---|
| Start an update, answer a question | ✓ | ✓ | ⚠️ |
| Edit and send | ✓ | ✓ | ⚠️ |
| Don't send | ✓ | ✓ | ⚠️ |
| Invite to a video call | ✓ | ✓ | ⚠️ |
| See sent updates on the patient's record | ✓ | ✓ | ✓ |

⚠️ **Decision needed:** whether a Critical Care RN can send a family update, or only draft it for the intensivist or APP to send (FAM-OD-02).

## 11. States

| State | What shows |
|---|---|
| **Drafting** | "Drafting an update from Margaret's record…" with **Stop**; the panel's buttons wait |
| **Draft** | The draft, its sources, **Send update** and **Don't send** |
| **Edited** | The same, and "Edited by you" under the draft |
| **Sent** | "Sent to Karen Hayes · 6:12 AM", then "opened 6:20 AM" once the family opens it |
| **Not sent** | "Not sent · Family already updated", with who and when; kept on the record |
| **Couldn't send** | "Couldn't send the update. Try again." with **Try again** |
| **Couldn't draft** | "Couldn't draft an update. Write one below." with an empty field the clinician can fill and send |
| **No contact** | "No family contact on record. Add one in {hospital}'s record to send updates." |
| **Nothing new** | The draft says so (FAM-032) |

## 12. Accessibility

- The panel's heading is "Family update, Margaret Hayes"; opening it moves focus there, and closing returns focus to the Create menu's trigger.
- Sent, opened and couldn't send are announced as status messages.
- The draft field is labeled "Update to Karen Hayes"; its sources are a list, each with its time.
- The family's screen: large text by default, the update readable by a screen reader, the call button named with the number it calls.

## 13. Acceptance criteria

| ID | Criterion | Today |
|---|---|---|
| FAM-AC-01 | Update family on Margaret Hayes's page drafts an update to her designated contact, with its sources; nothing is sent until the clinician picks Send update (FAM-001, FAM-020) | ⚠️ Not built |
| FAM-AC-02 | The draft is in plain language, under 120 words, with who's writing, how she is, what changed, what's next and the nurses' station number, and no values without their meaning (FAM-031) | ⚠️ Not built |
| FAM-AC-03 | An edited update is sent as edited and reads "Edited by you"; the outcome records Sent edited (FAM-004, FAM-040) | ⚠️ Not built |
| FAM-AC-04 | Don't send asks for a reason, sends nothing, and keeps the draft on the record as Not sent with the reason (FAM-040) | ⚠️ Not built |
| FAM-AC-05 | A patient with no contact on record shows "No family contact on record…" and nothing to send (FAM-010) | ⚠️ Not built |
| FAM-AC-06 | The family's screen shows only the update, who sent it and when, the call button and Ask a question; never a value, the chart or another patient (FAM-002, FAM-060) | ⚠️ Not built |
| FAM-AC-07 | A question sent from the family's screen raises the Monitoring card's family count and opens with a drafted reply (FAM-021) | ⚠️ Not built |
| FAM-AC-08 | Each update sent or not sent shows in the patient's Live feed with who and when (FAM-004) | ⚠️ Not built |

## 14. Open decisions

| ID | Question | Who | Recommendation |
|---|---|---|---|
| FAM-OD-01 | 🙋 Whether the family update is in this phase, and in which scenario (D-12) | Intercept | Scenario 1, as DU-26 and the requirements' Act 1 say: after the 06:00 resolution |
| FAM-OD-02 | 🙋 Whether a Critical Care RN can send an update, or only draft it | Clinical | Draft and send, as they already update families by phone |
| FAM-OD-03 | ~~⚠️ **Gap:** no designated contact in the sample data. Margaret's daughter has two names (Linda, Karen Hayes)~~ | Product | ✅ **Resolved:** one contact per scenario patient in the sample data (FAM-010); Margaret's daughter is Karen Hayes in every scenario |
| FAM-OD-04 | 🙋 A contact whose preferred language isn't English: draft in their language, with the English beside it for the clinician, or English only | Clinical, Product | Their language, with the English beside it; the clinician reviews the English |
| FAM-OD-05 | 🙋 Where family questions live: the patient's page only, or a family conversation in Messages | Product | The patient's page only (FAM-021) |
| FAM-OD-06 | 🙋 When an unsent draft counts as Left unsent (BR-07's "elapsed") | Product | At the end of the clinician's shift |
| FAM-OD-07 | 🙋 The draft's voice: the sending clinician in the first person, or the care team | Clinical | The sending clinician (FAM-031) |
| FAM-OD-08 | 🙋 How long the family's link works | Privacy, Product | Until the patient leaves the hospital (FAM-041) |
| FAM-OD-09 | 🙋 Whether the video call is in the prototype | Intercept | Not in this phase (FAM-050) |
| FAM-OD-10 | 🙋 How the presenter opens the family's phone | Product | A Prototype menu switch (FAM-060) |
| FAM-OD-11 | 🙋 The client's other family ideas: a notification when a clinician starts an encounter, and scheduling a follow-up | Intercept, via Carlos | Out of this phase; place with the Dec 5 decision on the three new ideas |
| FAM-OD-12 | 🙋 The `FAM-` prefix for this PRD's IDs | Team | Keep `FAM-` |

## 15. Out of scope

- A notification to the family when a clinician starts an encounter, and scheduling a follow-up meeting (client Idea 1; FAM-OD-11).
- Group messages with several family members; more than one contact per patient.
- Editing the designated contact in Intercept Live: it's the hospital's record.
- A family member in a specialist consult ([specialty-care-access.md](specialty-care-access.md), SCA-044).
- Consent capture: it follows the hospital's process (FAM-002).
