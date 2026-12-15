---
requirements: [CC-08, CC-09, WF-08, BR-07]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 11, 2026
Created by: Julio Caunedo
Last updated: Dec 14, 2026
Latest update: the family video call (FAM-050) is out of this phase (FAM-OD-09 resolved): the update has no Invite to a video call, and the family's screen no Join video call. Why: the user's call, as recommended; the update, the family's messages and the history show the flow without it.
Recent updates: Earlier on Dec 14, 2026, each update sent or not sent became a line in the Live feed (FAM-004), Couldn't send was built with Try again (FAM-041), and the patient page's header got a Family updates button (FAM-020); before that the same day, family updates moved out of Messages into the patient page's panel with a History (FAM-070), and the family's messages came to reach the Inbox (FAM-021).
Scope: The family update in Intercept Live's Clinical workspace: a plain-language update to a patient's designated family contact, drafted by Intercept Live, that a clinician sends as drafted, edits or doesn't send; the reply to a question from the family; the family's link; the video call is defined, out of this phase. Built: the panel, with a draft for every patient who has a family contact and the patient's History, the family's message in the Inbox, the Live feed lines, Couldn't send, and the family's phone; out of this phase: the video call (FAM-OD-09).
Purpose: Defines the family update before it's designed, so the draft, the clinician's decision and what reaches the family follow one rule, and the open decisions are settled first.
-->

# PRD — Family update

**Product:** Intercept Live — Virtual Care OS  
**Module:** Care Coordination, Communication & Telepresence (Spec §5.3)  
**Location:** **Family updates** in the patient page's header and **Update family** in its Create menu (the header's +), in a Monitoring card's "…" menu, on the **Family contact** card on the Overview and the Chart (FAM-011), and from a family message in the Inbox (FAM-021); the updates sent and not sent, and the family's messages, in the panel's History (FAM-070); the family's screen is a phone mock beside the prototype (FAM-060)  
**Audience:** Intensivists and APPs; the Critical Care RN is open (FAM-OD-02). The family reads the update on their phone, with no Intercept Live account  
**Description:** The team tells a patient's family how they are, what changed and what's next, in plain language, without writing it from scratch and without anything reaching the family that a clinician hasn't read.  
**Source:** `src/layouts/intercept-live/family-update/` (`family-update.tsx`: `FamilyUpdate`, the panel's body, and `FamilyPhone`, the family's screen; `family-update-store.ts`), `patient-details/consult-panels.tsx` (`PatientFamilyUpdatePanel`), the Family contact cards (`FamilyContactCard` in `patient-details/patient-overview.tsx`, `ChartFamilyContactCard` in `patient-details/sections/chart-section.tsx`), the Create menu in `patient-details/patient-details.tsx`, the Inbox's Family messages (`inbox/family-inbox-items.ts`, `inbox/inbox-panel.tsx`); sample data `family-update/sample-data/sample-family-updates.ts` and `sample-data/sample-family-contacts.ts`. Also `shared/quick-requests.tsx` (/family, a message to the bedside nurse)  
**Figma:** none for the screens; the family message icon is intercept.ds `message-family` (`1865:18694`), UCL's `MessageFamilyIcon`  
**Status:** Built, with a draft for every patient with a family contact and the family's message (FAM-021), Margaret Hayes (Scenario 1) the demo's, pending Intercept's validation and FAM-OD-01; the video call (FAM-050) defined, out of this phase (FAM-OD-09)  
**Last updated:** December 14, 2026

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

- **Update family** in the patient page's Create menu opens the family update panel right of the page (FAM-020): To, Drafting, the draft with its sources, **Send update** and **Don't send** with a reason, then Sent or Not sent (FAM-030, FAM-040). Every patient with a designated contact can open it, with a draft from their record (FAM-031); a patient without a contact opens on No contact. ~~Only Margaret Hayes has a draft; another patient's panel opens on Couldn't draft.~~ ✅ **Resolved:** every patient with a contact gets a draft, so the panel never opens empty in the demo; Couldn't draft shows only when the clinician stops the drafting.
- ~~Each update sent shows in the patient's family thread on the **Messages** page, under its **Family** tab, and on the patient's Messages tab (FAM-070); the panel's **View in Messages** opens it.~~ ✅ **Resolved:** the panel keeps the patient's **History**: each update sent or not sent and each message from the family, newest first, with who and when; **New update** starts the next (FAM-070). Nothing about the family is on the Messages page.
- A message from the family comes in to the **Inbox** as a **Family message**, unread until it's answered; **Reply** opens the patient's page with the panel, the message above the drafted reply (FAM-021). Margaret Hayes's daughter has one waiting in the demo.
- **Prototype › Family's phone** shows the family's phone beside the prototype (FAM-060): the text message with the link, then the update, **Call the nurses' station** and **Ask a question**. Opening the link marks the update opened in the clinician's panel; a question sent from it reaches the Inbox and the panel.
- The quick request **/family** asks the bedside nurse "Is the family at the bedside? I'd like to update them." ([messages.md](messages.md), MSG-005). It's a message to the bedside, not to the family.
- ~~The Monitoring card counts unread family messages, with nothing to open them ([monitoring-card.md](monitoring-card.md), "PMC-050 — Family messages").~~ ✅ **Resolved:** the Monitoring card no longer shows family messages (PMC-050).
- Margaret Hayes's video consult has the bedside nurse say her daughter asked to be called if anything changed.

- Each update sent or not sent is a line in the patient's **Live feed** and in everyone's (FAM-004).
- A text message that doesn't go out shows **Couldn't send**, the draft kept, with **Try again** (FAM-041); **Prototype › Texts fail to send** makes every send fail, to show it.
- **Family updates** in the patient page's header opens the panel (FAM-020).

Out of this phase: the video call (FAM-050, FAM-OD-09). The update lives in the prototype's session, not on the patient's record.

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
| FAM-UC-03 | Talk to the family on video | With the update, the intensivist invites the daughter to a video call and asks the bedside nurse to join. Out of this phase (FAM-050). |
| FAM-UC-04 | Decide not to send | The daughter just called the nurses' station and heard the news. The intensivist picks **Don't send**, "Family already updated by phone". |

## 3. Rules

### FAM-001 — A clinician sends it, or nothing goes

An update reaches the family only when a clinician picks **Send update**, as drafted or edited. Intercept Live never sends one on its own, on a timer or when a draft is left open. This is Care coordination's rule ([care-coordination.md](care-coordination.md), "CCO-001 — Intercept drafts, a clinician decides"): the update speaks for the team to someone who will act on it.

### FAM-002 — The designated contact, that patient only

An update goes only to the patient's family contacts: the designated contact from the hospital's record (FAM-010) and those added in Intercept (FAM-011), the ones the clinician picks. Its link opens only that update and the ones before it for that patient: never the record, the chart, values, images or anyone else. Who may receive updates, and the patient's consent to it, follow the hospital's own process, as for a family member in a specialist consult ([specialty-care-access.md](specialty-care-access.md), SCA-044).

### FAM-003 — Plain language, nothing the record doesn't say

The draft is written for a family member, not a clinician (FAM-031). Every statement in it comes from the record; the clinician sees where each one comes from. It never gives a prognosis, odds or a promise ("she'll be home Friday"), and never states a value without what it means.

### FAM-004 — Every outcome is recorded

Each update records its outcome, as every suggestion does (BR-07): **Sent as drafted**, **Sent edited**, **Not sent** (with the reason) or **Left unsent** (FAM-OD-06). Each sent or not-sent update is a line in the patient's Live feed with who and when ([care-coordination.md](care-coordination.md), "CCO-003 — It's on the patient's record"). ✅ **Resolved:** built, on the patient's page and in everyone's Live feed, with the family message icon: "Family update sent to Karen Hayes", then "Joanna Smith · Sent edited" or "Sent as drafted"; "Family update not sent: Family already updated", then who and the note. The Live feed's filter has **Family updates** for them. The family's messages aren't lines: they're in the Inbox (FAM-021). ⚠️ **Gap:** Left unsent isn't recorded yet (FAM-OD-06), and the lines last while the app is open (the prototype's store).

## 4. The designated contact

### FAM-010 — Who it goes to

The designated contact comes from the hospital's record: their name, how they're related, their mobile number and their preferred language. One designated contact per patient in the record; others can be added in Intercept (FAM-011). The draft panel shows it at the top: "To: Karen Hayes, daughter · (402) 555-0137".

- **No contact on record:** **Update family** stays in the menu, and the panel says "No family contact on record. Add one on the patient's Overview or Chart, or in {hospital}'s record, to send updates." with nothing to send. Intercept Live doesn't edit the record's contact; one added in Intercept can receive updates (FAM-011).
- **Preferred language not English:** see FAM-OD-04.

Each scenario patient's contact, following what their scenario already says about the family (FAM-OD-03). The rest of the census has one too, following each chart's social history (the wife a patient lives with, the daughter who is their healthcare proxy), except three kept for the No contact state: Michael Wilson and Keith Norman, who live alone, and Thomas Walker, whose record names nobody.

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

### FAM-011 — On the patient's Overview and Chart

The patient's Overview has a **Family contact** card, last in its grid ([patient-details-overview.md](patient-details-overview.md), "PD-026 — Context"), and the Chart tab has the same card in its side column, after Code status ([patient-details-chart.md](patient-details-chart.md)). The clinician sees who the family is, and whether they've been updated, before starting an update. Each card follows its tab's look; the content and what it does are the same.

| Part | Content |
|---|---|
| **Contacts** | The record's designated contact first, then any added in Intercept: an initials avatar, the name, then how they're related, the mobile number and the preferred language (FAM-OD-04) ("Daughter · (402) 555-0137 · English") |
| **Last update** | "None sent yet", "Being drafted", "Sent 2:14 PM · Not opened yet" / "Sent 2:14 PM · Opened 2:20 PM", or "Not sent 2:14 PM · Family already updated" |

- **Update family** opens the family update panel, as Create › Update family does (FAM-020): right of the title on the Overview, a link under the card on the Chart.
- **"+"** (Add family contact) opens the Chart's Add dialog: name, relationship and mobile (required), preferred language. The contact joins both cards, marked **Added in Intercept**, for the session only, and isn't sent to the EMR, as every Chart "+" (PD-OD-17). It receives family updates like the record's contact (FAM-030).
- The Overview's source line names the hospital's record ("Chadron Memorial record"); the Chart has one source line for the whole tab. Intercept Live never edits the record's contact (FAM-010).
- **No contact:** "No family contact on record. Add one to send updates.", no Last update and no Update family; "+" stays. Once one is added, Last update and Update family show.
- An app that doesn't send family updates shows neither card.

✅ **Resolved:** the contact shows on the Overview and the Chart, not only in the update's panel, and the card has the Chart's "+". Each contact has an avatar with their initials (Avatar `sm`, a color from their name); a photo shows when the record has one.

~~⚠️ **Decision needed:** whether a contact added in Intercept can receive a family update (FAM-OD-13). Today an update goes only to the record's contact (FAM-002), so an added contact is shown, never written to.~~ ✅ **Resolved:** a contact added in Intercept receives family updates too, picked in the panel's To (FAM-030). ⚠️ **Gap:** the consent and verification an added contact needs follow the hospital's process (FAM-002); the prototype asks for none.

## 5. Starting an update

### FAM-020 — From the patient's page

**Update family** in the patient page's Create menu (the header's +, with New note and Prepare handoff; [patient-details.md](patient-details.md), PD-014) opens the family update panel with a draft. The draft covers what happened since the last update sent to this contact, or since admission when there's none.

**Family updates** in the patient page's header, after Care team chat (intercept.ds `app-header` `1169:318`; [app-header.md](app-header.md)), opens the same panel to look: the update in hand, any family message and the History. ✅ **Resolved:** it starts a draft only when the patient has no update yet; after one was sent or not sent, the panel shows it, and **New update** starts the next. Pressed while the panel is open ("Close family updates"), it closes it.

**Update family** is also the last item of a Monitoring card's "…" menu ([monitoring-card.md](monitoring-card.md), PMC-051): it opens the patient's page with the same panel out, so the clinician starts from the panel without opening the patient first. ✅ **Resolved:** from the card, the update is written on the patient's page, where the chart is in view, not in a panel over Monitoring.

~~⚠️ **Assumption:** the panel opens on the patient's page, as a side panel beside the tabs like the Live feed, so the clinician can check the chart while reading the draft.~~ ✅ **Resolved:** a panel right of the page, like the Live feed and Request specialist, so the chart stays in view while the clinician reads the draft. The Create menu item carries the family message icon (intercept.ds `message-family`). The first Update family starts the draft; closing the panel keeps the update as it is, and Update family reopens it there. ✅ **Resolved:** once an update is sent or not sent, the next Update family starts a new draft; ~~the ones sent stay in the family's thread in Messages (FAM-070)~~ ✅ **Resolved:** the ones sent or not sent stay in the panel's History, and the panel's **New update** starts the next too (FAM-070).

~~The family's thread in Messages has **Update family** too (FAM-070): it opens the patient's page with this panel, so an update is always written beside the chart.~~ A family message's **Reply** in the Inbox opens the patient's page with this panel too (FAM-021), so an update is always written beside the chart.

### FAM-021 — A question from the family

A question the family sends from their link arrives about the patient: ~~the Monitoring card's family message count goes up (PMC-050)~~ (the Monitoring card shows no family count since PMC-050), ~~in the patient's family thread in Messages (FAM-070), unread until someone covering the patient opens it~~ ✅ **Resolved:** in the **Inbox**, as a **Family message** (pink, the family message icon, "Message from Karen Hayes, daughter", the message after "Family update"), unread until an update answers it, then in Done; its filter chip, **Family messages**, shows once one has come in ([inbox.md](inbox.md)). **Reply** opens the patient's page with this panel: the message above the draft, "Karen Hayes asked · 6:05 AM", "Sending an update answers it.", the field labeled "Reply to Karen Hayes" and **Reply** in the panel's foot while the update is sent or not sent. Sending the next update answers every open message; not sending leaves them open. Then it's in the panel's History, "Answered 6:12 AM by Joanna Smith" (FAM-070). The reply answers the question first, then what changed. ⚠️ **Gap:** the prototype's reply is the record's update; it doesn't open with an answer to the question, which the clinician writes in.

~~⚠️ **Decision needed:** where family questions live, now that the Monitoring card doesn't show them: a family conversation in Messages, or only on the patient's page (FAM-OD-05; [messages.md](messages.md) leaves family conversations open). Recommended: on the patient's page only, in this panel, since the family talks about one patient and never to the bedside.~~ ~~✅ **Resolved:** in Messages, in the patient's family thread, so questions are tracked with the updates and across patients (FAM-OD-05).~~ ✅ **Resolved:** in the Inbox and the patient page's panel, never in Messages: messages with the family aren't clinical, so they stay apart from the care team's conversations, and the Inbox is where each clinician finds what's waiting on them (FAM-OD-05). Asked from the family's phone (FAM-060).

ℹ️ A family question is a bounded reply, not a chat: the family's screen says the team answers during the day and that anything urgent goes to the nurses' station by phone. Decisions and bad news stay in calls and family meetings.

## 6. The draft

### FAM-030 — What the panel shows

From top to bottom:

1. **To:** the contact, their relationship and number (FAM-010). With several (FAM-011), a checkbox for each, all picked to start, those added in Intercept marked; the field's label names who's picked ("Update to Karen Hayes and Michael Hayes"), and Send update needs one ("Pick at least one person to send it to."). Once sent, To lists who it went to, and so does "Sent to Karen Hayes and Michael Hayes · 6:12 AM". ⚠️ **Gap:** the draft greets the record's contact by name ("Hi Karen"), whoever is picked; the clinician edits it.
2. **The question,** when the family asked one (FAM-021).
3. **The draft,** editable in place.
4. ~~"Drafted by Intercept Live. Review it before sending." with the AI mark~~ ✅ **Resolved:** "Drafted by Intercept from the chart. Edit it before sending." with the AI mark, then "Drafted by Intercept from the chart, edited by you." once changed: the line every AI draft in the app shows (the specialist request's question). Then **Sources** (what the draft drew from, each with its time when the record has it: "Kept at Chadron: both checkpoints passed", "RR 20, SpO₂ 95% on 2 L, NEWS2 3"). ⚠️ **Gap:** the prototype's sources have no times, since the scenario's clock times (01:40, 06:00) don't match the prototype's own clock.
5. ~~**Invite to a video call** (FAM-050), off by default. ⚠️ **Gap:** not built (FAM-OD-09).~~ ✅ **Resolved:** no video call invite in this phase (FAM-050).
6. **Send update**, **Don't send**, at the panel's foot.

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

ℹ️ The prototype's draft for Margaret Hayes follows her record as Scenario 1 plays, so it never says what her chart doesn't: ~~steady before the alert~~ ✅ **Resolved:** before the alert, holding but needing more oxygen (up from 2 to 4 L, NEWS2 up from 4 to 5), as her record's brief says; then a harder time breathing during it (the team deciding on treatment), and the example above once she's kept at Chadron (06:00).

✅ **Resolved:** every patient with a family contact has a draft, written from their record's brief so it never says what the chart doesn't. A scenario patient's draft follows their scenario's stages as Margaret's does (Dale Reynolds, Rosa Medina, Tyler Kessler, Walter Pierce, Linda Shaw). The draft names the signed-in clinician as who's writing ("Dr. Joanna Smith, the critical care doctor" for an intensivist) and gives the patient's hospital's nurses' station. It leaves out what the family may not know or that isn't theirs to hear: why a patient ran short of a medicine (Tyler Kessler's insulin, Linda Shaw's apixaban), a mental health diagnosis, a discharge date (Harold Jacobs "ready for home", no day). For a patient transferred out (Linda Shaw), the closing says the receiving hospital will update them from there. ⚠️ **Gap:** Lucía Ortega's husband reads Spanish best; his draft is in English until FAM-OD-04 is settled.

### FAM-032 — What Intercept Live never does in a draft

- Send it (FAM-001).
- Include something the record doesn't say, or that the clinician can't trace to a source.
- Give a prognosis, odds, a discharge date or a promise.
- Mention a sensitive diagnosis the family may not know (a new cancer, HIV, a mental health or substance use diagnosis); the clinician adds it if it's theirs to tell.
- Mention other patients, staff by name other than the sender, or the bedside nurse's workload.

When the record has too little since the last update, it says so instead of padding: "Nothing has changed since your 9 PM update. She's resting, and her breathing is steady."

## 7. Sending, or not

### FAM-040 — The clinician's choice

- **Send update** sends the draft as it reads now. "Sent to Karen Hayes · 6:12 AM" replaces the buttons, then "Edited by you" or "Sent as drafted", and "Not opened yet" until the family opens it; the update as sent shows under it, ~~then **View in Messages**, which opens the family's thread on the Messages page (FAM-070)~~ and **New update** in the panel's foot starts the next; the panel's History keeps it (FAM-070).
- **Don't send** asks why, with one choice: "Family already updated", "Not the right time", "I'll call them myself" or "Other" (with a note), then **Don't send** again, or **Cancel**. Nothing goes out; the draft is kept on the record as Not sent: "Not sent · Family already updated", "By you · 6:12 AM".
- Closing the panel keeps the draft unsent; **Update family** reopens it.

✅ **Resolved:** built as above. The reasons open under the draft (Expand), above the buttons, and **Don't send** stays off until a reason is picked, and a note written for Other.

⚠️ **Assumption:** a reason is required to not send, because BR-07 records a decline with its rationale.

### FAM-041 — Delivery

The update goes to the contact's mobile number as a text message with a secure link: "Dr. Joanna Smith sent an update about Margaret Hayes from Chadron Memorial. View it: {link}". The link needs no account and opens only this patient's updates (FAM-002). The family's screen (FAM-060) shows when it was opened; the panel then reads "Sent · opened 6:20 AM".

- **Couldn't send** (the number fails): "Couldn't send the update. Try again." with **Try again**; the draft is kept. ~~⚠️ **Gap:** not built; the prototype's sends always go through.~~ ✅ **Resolved:** built: the line, with an alert icon, sits above the panel's buttons and is announced; **Send update** reads **Try again** and stays editable; nothing reaches the family and nothing goes to History or the Live feed until a send goes through. In the prototype, **Prototype › Texts fail to send** (with Family's phone) makes every send fail until it's turned off.

⚠️ **Decision needed:** how long a link works (FAM-OD-08). Recommended: until the patient leaves the hospital, then it shows "This link has expired. Call {hospital} for news."

## 8. The video call

### FAM-050 — Invite to a video call

With **Invite to a video call** on, the update ends with **Join video call** on the family's screen. When the family joins, the clinician gets "Karen Hayes is waiting to join" and starts the call from the patient's page; the video consult opens with the family's tile beside the bedside camera ([video-consult.md](video-consult.md)). **Ask the bedside nurse to join** notifies the bedside nurse's phone (the Family update row of [bedside-camera.md](bedside-camera.md)). The AI Notetaker asks for the family's approval like anyone else on the call, as in a specialist consult (SCA-044). ⚠️ **Gap:** the notetaker doesn't ask the patient or family yet ([video-consult.md](video-consult.md), VID-011).

~~⚠️ **Decision needed:** whether the video call is in the prototype (FAM-OD-09). Recommended: not in this phase; the update alone shows the flow.~~ ✅ **Resolved:** out of this phase (FAM-OD-09): the update, the family's messages and the history show the flow. This section stays as the definition for a later phase; nothing in it is built.

## 9. The family's screen (phone mock)

### FAM-060 — What the family sees

A phone screen beside the prototype (DU-26), like the bedside nurse's phone view ([bedside-tasks.md](bedside-tasks.md), "BTK-040 — A phone beside the prototype"):

- The hospital's name, then "Update about Margaret Hayes", who sent it and when ("Dr. Joanna Smith · 6:12 AM").
- The update.
- **Call the nurses' station** (the hospital's number) ~~and, when invited, **Join video call**~~ (the video call is out of this phase, FAM-050).
- **Ask a question:** "The team answers during the day. For anything urgent, call the nurses' station.", a field and **Send**, which reaches the team as a family message in the Inbox and the panel (FAM-021); then "Sent at 6:05 AM. The team will answer with an update." ✅ **Resolved:** built on the phone mock, under the update.
- Earlier updates, newest first.

Nothing else from the record. No Intercept Live branding beyond "Sent with Intercept Live" at the bottom.

~~⚠️ **Decision needed:** how the presenter opens the family's phone (FAM-OD-10). Recommended: a switch in the Prototype menu, as the bedside nurse's phone (BTK-OD-04).~~ ✅ **Resolved:** **Prototype › Family's phone**, a switch, shows the phone at the bottom right over the app and hides it (also its ×). It opens on the text message (FAM-041) from the hospital; its link opens the update, which marks it opened, and Back returns to the message. It shows the latest update's patient, with that patient's earlier updates. ~~⚠️ **Gap:** **Ask a question** isn't on it yet (FAM-021).~~ ✅ **Resolved:** **Ask a question** is under the update.

## 10. History, in the panel

### FAM-070 — Kept in the panel, never in Messages

Every update sent or not sent to a patient's family, and every message from them (FAM-021), stays with the patient in the family update panel on the patient's page (FAM-020). ~~Every update sent to a patient's family, and every question from them (FAM-021), is in that patient's **family thread** on the Messages page ([messages.md](messages.md), MSG-027). The panel stays where an update is written (FAM-020); Messages is where they're tracked.~~

- **Owned by the patient,** not by a clinician: everyone covering the patient sees the History, and at shift change it goes with the patient, open messages included ([clinical-communication.md](clinical-communication.md), COM-035). Each entry shows who on the team sent it.
- **History,** under the current update, newest first: "Sent to Karen Hayes", then "Joanna Smith · 6:12 AM · Opened 6:20 AM" or "Not opened yet"; "Not sent · Family already updated", then who, when and the note; "Karen Hayes asked", then when and "Answered 6:12 AM by Joanna Smith" or "Not answered yet". The text under each, two lines until **Show more**. Three show, then **Show all · n** and **Show fewer**. The update on screen and messages not answered yet aren't repeated there. ✅ **Resolved:** each update names the clinician who sent it ("Joanna Smith"), never "Your care team", so the team sees who wrote each one. When Intercept couldn't draft the update, the family's text and phone name the sending clinician too.
- **New update:** in the panel's foot once the update is sent or not sent (**Reply** while a family message waits), starting the next draft.
- **Never in Messages:** no family thread, no Family tab, and New message doesn't offer family contacts; they're reached only through an update (FAM-001).

~~✅ **Resolved:** family updates are tracked in Messages, in one thread per patient owned by the patient's team, and written on the patient's page.~~ ✅ **Resolved:** family updates and messages stay in the patient page's panel, and a message from the family comes in to the Inbox (FAM-021): messages with the family aren't clinical, so they're kept apart from the care team's conversations in Messages. ⚠️ **Gap:** the History lasts while the app is open (the prototype's store), not on the patient's record (FAM-004).

## 11. Who can do what

| Capability | Intensivist | APP | Critical Care RN |
|---|---|---|---|
| Start an update, answer a question | ✓ | ✓ | ⚠️ |
| Edit and send | ✓ | ✓ | ⚠️ |
| Don't send | ✓ | ✓ | ⚠️ |
| Invite to a video call | ✓ | ✓ | ⚠️ |
| See sent updates on the patient's record | ✓ | ✓ | ✓ |

⚠️ **Decision needed:** whether a Critical Care RN can send a family update, or only draft it for the intensivist or APP to send (FAM-OD-02).

## 12. States

| State | What shows |
|---|---|
| **Drafting** | "Drafting an update from Margaret's record…" with **Stop**; the panel's buttons wait |
| **Draft** | The draft, its sources, **Send update** and **Don't send** |
| **Family message** | The family's message above the draft, "Sending an update answers it.", the field labeled "Reply to Karen Hayes" (FAM-021) |
| **Edited** | The same, and "Edited by you" under the draft |
| **Sent** | "Sent to Karen Hayes · 6:12 AM", then "opened 6:20 AM" once the family opens it; **New update** in the foot |
| **Not sent** | "Not sent · Family already updated", with who and when; kept on the record |
| **Couldn't send** | "Couldn't send the update. Try again." with **Try again** |
| **Couldn't draft** | "Couldn't draft an update. Write one below." with an empty field the clinician can fill and send |
| **No contact** | "No family contact on record. Add one in {hospital}'s record to send updates." |
| **Nothing new** | The draft says so (FAM-032) |

## 13. Accessibility

- ~~The panel's heading is "Family update, Margaret Hayes"~~ ✅ **Resolved:** the panel's heading is "Family update", as the page's other panels are named; the patient's page names the patient. Opening it moves focus there. ⚠️ **Accessibility:** closing doesn't return focus to the Create menu's trigger yet, as none of the page's panels do.
- Sent, opened and couldn't send are announced as status messages.
- The draft field is labeled "Update to Karen Hayes", or "Reply to Karen Hayes" while a family message waits; its sources are a list, each with its time. History is a list under its heading.
- The family's screen: large text by default, the update readable by a screen reader, the call button named with the number it calls.

## 14. Acceptance criteria

| ID | Criterion | Today |
|---|---|---|
| FAM-AC-01 | Update family on Margaret Hayes's page drafts an update to her designated contact, with its sources; nothing is sent until the clinician picks Send update (FAM-001, FAM-020) | ✅ Built |
| FAM-AC-02 | The draft is in plain language, under 120 words, with who's writing, how she is, what changed, what's next and the nurses' station number, and no values without their meaning (FAM-031) | ✅ Built (a sample draft for every patient with a contact) |
| FAM-AC-03 | An edited update is sent as edited and reads "Edited by you"; the outcome records Sent edited (FAM-004, FAM-040) | ✅ Built (kept in the prototype's session, not on the record) |
| FAM-AC-04 | Don't send asks for a reason, sends nothing, and keeps the draft on the record as Not sent with the reason (FAM-040) | ✅ Built (kept in the prototype's session) |
| FAM-AC-05 | A patient with no contact on record shows "No family contact on record…" and nothing to send (FAM-010) | ✅ Built |
| FAM-AC-06 | The family's screen shows only the update, who sent it and when, the call button and Ask a question; never a value, the chart or another patient (FAM-002, FAM-060) | ✅ Built |
| FAM-AC-07 | A question sent from the family's screen ~~raises the Monitoring card's family count and~~ comes in to the Inbox as an unread Family message, whose Reply opens the patient's page with the panel, the message above a drafted reply; sending answers it (FAM-021) | ✅ Built (the draft doesn't answer the question first) |
| FAM-AC-08 | Each update sent or not sent shows in the patient's Live feed with who and when (FAM-004) | ✅ Built (and in everyone's Live feed) |
| FAM-AC-12 | With texts failing, Send update shows "Couldn't send the update. Try again.", keeps the draft and reads Try again; once texts go through, Try again sends it (FAM-041) | ✅ Built (Prototype › Texts fail to send) |
| FAM-AC-13 | The header's Family updates, after Care team chat, opens the panel, is pressed while it's open and closes it; opened after an update was sent, it shows that update, not a new draft (FAM-020) | ✅ Built |
| FAM-AC-09 | The Overview's and the Chart's Family contact cards show the contact from the record and the latest update's status, and their Update family opens the panel; without a contact they say so, with no Update family (FAM-011) | ✅ Built |
| FAM-AC-11 | ~~After Send update, View in Messages opens the Messages page on the patient's family thread~~ After Send update, New update starts the next draft, and the panel's History lists the update sent ("Sent to Karen Hayes", "Joanna Smith · … · Not opened yet") and every one not sent, newest first; the Messages page shows nothing about the family (FAM-070) | ✅ Built |
| FAM-AC-10 | The card's "+" adds a contact that shows on both cards marked Added in Intercept, stays while the app is open, is never sent to the EMR, and can receive an update: the panel offers each contact as a checkbox, all picked, and sends to those picked (FAM-011, FAM-030) | ✅ Built |

## 15. Open decisions

| ID | Question | Who | Recommendation |
|---|---|---|---|
| FAM-OD-01 | 🙋 Whether the family update is in this phase, and in which scenario (D-12). ℹ️ Built for Scenario 1 (Margaret Hayes) on Dec 14, 2026, with drafts for every patient with a contact, to confirm with Intercept | Intercept | Scenario 1, as DU-26 and the requirements' Act 1 say: after the 06:00 resolution |
| FAM-OD-02 | 🙋 Whether a Critical Care RN can send an update, or only draft it | Clinical | Draft and send, as they already update families by phone |
| FAM-OD-03 | ~~⚠️ **Gap:** no designated contact in the sample data. Margaret's daughter has two names (Linda, Karen Hayes)~~ | Product | ✅ **Resolved:** one contact per scenario patient in the sample data (FAM-010); Margaret's daughter is Karen Hayes in every scenario |
| FAM-OD-04 | 🙋 A contact whose preferred language isn't English: draft in their language, with the English beside it for the clinician, or English only | Clinical, Product | Their language, with the English beside it; the clinician reviews the English |
| FAM-OD-05 | ~~Where family questions live: the patient's page only, or a family conversation in Messages~~ ~~✅ **Resolved:** in Messages, in the patient's family thread, owned by the patient's team (FAM-021, FAM-070)~~ ✅ **Resolved:** in the Inbox, as a Family message, and in the patient page's panel with its History; never in Messages (FAM-021, FAM-070) | Product | ~~The patient's page only (FAM-021)~~ |
| FAM-OD-06 | 🙋 When an unsent draft counts as Left unsent (BR-07's "elapsed") | Product | At the end of the clinician's shift |
| FAM-OD-07 | 🙋 The draft's voice: the sending clinician in the first person, or the care team | Clinical | The sending clinician (FAM-031) |
| FAM-OD-08 | 🙋 How long the family's link works | Privacy, Product | Until the patient leaves the hospital (FAM-041) |
| FAM-OD-09 | ~~🙋 Whether the video call is in the prototype~~ ✅ **Resolved:** not in this phase (FAM-050) | Intercept | Not in this phase (FAM-050) |
| FAM-OD-10 | ~~How the presenter opens the family's phone~~ ✅ **Resolved:** Prototype › Family's phone, a switch (FAM-060) | Product | A Prototype menu switch (FAM-060) |
| FAM-OD-11 | 🙋 The client's other family ideas: a notification when a clinician starts an encounter, and scheduling a follow-up | Intercept, via Carlos | Out of this phase; place with the Dec 5 decision on the three new ideas |
| FAM-OD-12 | 🙋 The `FAM-` prefix for this PRD's IDs | Team | Keep `FAM-` |
| FAM-OD-13 | 🙋 Whether a family contact added in Intercept (the Family contact card's "+") can receive a family update, and what consent and verification that needs (FAM-011, FAM-002) | Product, Privacy, Intercept | ✅ **Resolved:** yes, picked in the panel's To with the record's contact; consent and verification follow the hospital's process (FAM-002) |

## 16. Out of scope

- A notification to the family when a clinician starts an encounter, and scheduling a follow-up meeting (client Idea 1; FAM-OD-11).
- Group messages with several family members, and free chat with the family: an update goes out from the panel, and the family's question is a bounded reply (FAM-021, FAM-070).
- Editing the designated contact in Intercept Live: it's the hospital's record.
- A family member in a specialist consult ([specialty-care-access.md](specialty-care-access.md), SCA-044).
- Consent capture: it follows the hospital's process (FAM-002).
- The video call with the family, in this phase: defined in FAM-050 for later (FAM-OD-09).
