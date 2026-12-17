---
requirements: [SV-10]
status: proposed — confirm with Carlos
---

<!--
Created: Dec 17, 2026
Created by: Julio Caunedo
Last updated: Dec 17, 2026
Latest update: The receiver now answers an escalation (ESC-014): it arrives as a toast that stays until they accept, or decline with a reason, and the sender is told at once. Send to lists only who the clinician's role can send to, with each one's status (ESC-010). Both are built (ESC-OD-01 resolved). Why: "Escalated" only meant sent, and neither side knew whether anyone had the patient.
Recent updates: Earlier on Dec 17, 2026, closing the form with text in it started asking first (ESC-003), and the form says what's missing instead of disabling **Escalate** (ESC-011). It was also checked against current standards (1.3), and each decision left has a proposed path (10).
Scope: Escalate in Intercept Live's Clinical workspace: when and why a clinician does it, where it opens, its form, what travels with it, what happens once it's sent, and who can do it. Built in the prototype as `EscalationDialogs`; an alert's own Escalate is the alert modal's.
Purpose: Gives escalating one home. It was spread over the PRDs Monitoring, Patient details, Monitoring card and Alert maximized modal, with its open decisions in Monitoring's, though it belongs to no one page.
-->

# PRD — Escalation

**Product:** Intercept Live — Virtual Care OS  
**Module:** Clinical Alerting & Events (Spec §5.6), opened from Tele-Critical Care Clinical Surveillance (Spec §5.2) and the Provider Desktop (Spec §5.1)  
**Location:** a form over the page, opened from a patient card's "…" menu on Monitoring and Virtual Sepsis, and from "…" in the header of a patient's page (ESC-001)  
**Audience:** Intensivists, APPs and Critical Care RNs  
**Description:** How a clinician gets someone who can act to act on a patient now.  
**Source:** `src/layouts/intercept-live/escalation/` (`escalation-dialogs.tsx`: the form, beside Raise concern's; `escalation-notices.tsx`: the toasts both sides get; `escalation-answer.tsx`: Accept, Decline and where it stands; `escalation-store.ts`: what it records), `src/layouts/intercept-live/monitoring/triage-queue.tsx` (an alert's own form, the Send to list)  
**Figma:** none yet  
**Status:** Draft, pending clinical and product validation. The form and the receiver's answer (ESC-014) are built in the prototype on sample data. Not built: reaching the charge nurse (ESC-OD-04), what happens when no one answers in time (ESC-OD-13) and Start intervention (ESC-010)  
**Last updated:** December 17, 2026

---

## 1. Overview

A clinician watching patients remotely acts through other people. When a patient needs something now that they can't do themselves, or can't do in time, they **escalate**: they pick who can, and the alerts and latest values go with it, so the receiver doesn't start from zero. When, why and what should follow: ESC-005 to ESC-007.

ℹ️ Related specs: the alert lifecycle it follows is in [patient-card.md](patient-card.md) ("PC-071 — Alert lifecycle"); the queue's actions in [monitoring.md](monitoring.md) ("MON-022 — Actions"); an alert's own Escalate in [alert-maximized-modal.md](alert-maximized-modal.md) (AMM-004, AMM-006); a worry no alert has caught, with no one having to act yet, in [clinician-concerns.md](clinician-concerns.md); the rule that urgent work never waits in a list in [care-coordination.md](care-coordination.md) ("CCO-002 — Urgent work never depends on this alone").

### 1.1 Source documents

1. System Specification (`documents/Intercept Live - Virtual Care OS - System Specifications.md`): §5.2 (the escalation pathway to the intervention loop and to bedside teams), §5.6 (the alert lifecycle, the audit trail).
2. Requirements specification snapshot (`documents/specs/requirements-specification.md`): SV-10 (from surveillance into action, Must), BR-14 (the remote team is never the first responder to bedside alarms), §4 (what each role can do).
3. Intercept Live Monitoring exploration, October 27, 2026 ([monitoring.md](monitoring.md), §12.1): the first proposal for the form.

### 1.2 Out of scope

| Experience | Where it belongs |
|---|---|
| Raising a concern | [clinician-concerns.md](clinician-concerns.md) |
| Acknowledging and resolving an alert | [monitoring.md](monitoring.md) (MON-022), [alert-maximized-modal.md](alert-maximized-modal.md) (AMM-005, AMM-007) |
| The one-click offer to backup coverage | [alert-maximized-modal.md](alert-maximized-modal.md) (AMM-028) |
| An urgent message nobody acknowledges | [clinical-communication.md](clinical-communication.md) ("COM-032 — Unanswered and escalation") |
| Requesting a specialist | [specialty-care-access.md](specialty-care-access.md) |
| Calling a code at the hospital | The hospital's own emergency process. Escalating never replaces it |

### 1.3 Standards it's checked against

Checked December 17, 2026. No single standard covers escalation in tele-critical care, so these are the closest ones. What they ask for that this PRD doesn't do yet is a decision needed, never a rule, until it's approved.

| Standard | What it asks for | Where it applies here |
|---|---|---|
| [Joint Commission, National Performance Goals 2026](https://digitalassets.jointcommission.org/api/public/content/9ca80055182b4274842a5780a94f2c82), NPG.01.05.02 (the same for [critical access hospitals](https://digitalassets.jointcommission.org/api/public/content/0e0ed74ecb53426c93fbcf9362ab003a)) | Written criteria for the early warning signs of a patient getting worse, and the action to take | ESC-005, ESC-OD-11 |
| [SAFER Guide, Clinician Communication (2025)](https://www.healthit.gov/sites/default/files/topiclanding/2025-01/1.%20Clinical%20Communication%20Final.pdf), practices 1.1, 1.2 and 3.1 | Urgency levels that look distinct; the acknowledgment recorded; an unanswered message escalated after a set time, e.g. to an alternate or supervising clinician; unacknowledged messages and response times tracked | ESC-014 (the answer is recorded), ESC-OD-13, ESC-OD-14, ESC-OD-16 |
| [TeamSTEPPS pocket guide (AHA, 2024)](https://www.aha.org/system/files/media/file/2024/04/TeamTraining_PocketGuide_Feb2024_022824.pdf) | SBAR, which ends with an assessment and a request; the receiver repeats it back, accepts responsibility and says when it's done; a handoff confirms who is responsible | ESC-014 (the receiver accepts), ESC-OD-12, ESC-OD-14 |
| [NEWS2 implementation guidance (Royal College of Physicians, 2020)](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf) | An escalation process that makes sure a response always occurs. A score that's new for the patient is assessed within 60 minutes at 5 or 6, and within 30 minutes at 7 or more. Any concern prompts an urgent review, whatever the score | ESC-005, ESC-OD-13 |
| [AACN tele-critical care nursing consensus (2022)](https://www.americantelemed.org/wp-content/themes/ata-custom/download.php?id=19995) | An escalation process for real-time care concerns; procedures for planned and unexpected downtime; measured outcomes | ESC-OD-10, ESC-OD-16 |
| [SCCM guideline on clinical deterioration (2023)](https://sccm.org/clinical-resources/guidelines/guidelines/guidelines-on-recognizing-and-responding-to-clinical-deterioration-outside-the-icu) | Explicit criteria for calling a response team; responders skilled in discussing goals of care | ESC-OD-11, ESC-OD-15 |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/), 3.3.2 (level A) | Labels or instructions when a field needs input | §7 (met) |

⚠️ **Constraint:** how far each one applies.

- AACN's is expert consensus, because it found too little evidence for a guideline.
- SCCM's covers hospital patients outside the ICU.
- NEWS2's times are for hospital patients in general. They aren't targets for an ICU watched remotely.
- SAFER is guidance for health record systems. It isn't a legal requirement.

## 2. Users and use cases

| ID | Use case | Who | What happens |
|---|---|---|---|
| ESC-UC-01 | **Escalate a patient** | Any clinician | From a card or the patient's page, they send the patient to someone with the open alerts, the latest values and a note. |
| ESC-UC-02 | **Escalate with no alert** | Any clinician | Nothing has fired, but someone needs to act. They say why, and the patient's live feed keeps it. |
| ESC-UC-03 | **Escalate one alert** | Any clinician | While reading an alert, they send that alert on, with an optional note (AMM-006). |
| ESC-UC-04 | **Answer an escalation** | Whoever it was sent to | Wherever they are, they see who needs them and for which patient. They accept, or say why they can't (ESC-014). |

## 3. Opening the form

### ESC-001 — Where it opens

| From | What opens |
|---|---|
| A card's "…" menu, on Monitoring and Virtual Sepsis ([monitoring-card.md](monitoring-card.md), PMC-051) | The patient's form (ESC-011) |
| "…" in the header of the patient's page ([patient-details.md](patient-details.md), "PDP-014 — Header actions") | The same form |
| An alert: the alert modal, or the page's Alerts panel | That alert's own short form (AMM-006) |

- It's the same form wherever it opens, over the page the clinician is on. They never leave the page to send it.
- The form names the patient under its title, with their hospital, unit and bed, so it's clear who it's about.
- The Patients list doesn't offer it: it's for finding a patient, not acting on one ([patients.md](patients.md), CEN-015).

### ESC-002 — Confirming in place

Once sent, the form gives way to a confirmation in the same window: what was sent, and **Done**. It isn't a toast, because toasts are hidden on a patient's page and the clinician would only see it after leaving.

### ESC-003 — Closing without sending

**Cancel**, the ×, Escape or a click outside closes the form, and nothing is sent or recorded. With nothing typed, it closes at once.

✅ **Resolved:** with text in it, it asks first, so a stray click or Escape doesn't lose what was written: "Discard this escalation?", "It hasn't been sent." **Keep editing** is the main button and has the focus, and Escape or a click outside the question means the same: back to the form, with everything in it. **Discard** closes both. Who it was going to and which alerts were checked don't count as text: they're quick to pick again.

## 4. Escalate

**Escalating is asking a specific person to act on a patient now, because the clinician can't do it themselves, or can't do it in time.** It's a request for action, not a notice, and not a handoff.

### ESC-005 — When a clinician escalates

Two things are true at once: **the patient needs something now**, and **it isn't something this clinician can do in time**. If either is missing, another action fits better (ESC-006).

| Situation | Example | Goes to | Basis |
|---|---|---|---|
| **It's outside their role** | A Critical Care RN sees a patient who needs an order. An APP needs an order that a supervising physician signs | The intensivist, or the APP | Requirements §4 |
| **They can't get to it in time** | Two patients get worse within two minutes. The intensivist takes one and sends the other's alert on | Intercept's backup intensivist | Demo Use Cases, Scenario 5, step 3 |
| **It needs more hands at the bedside** | The bedside nurse is with another patient and doesn't answer the video consult | The bedside charge nurse | Spec §5.2 names the bedside team. ⚠️ **Assumption:** when to go past the bedside nurse |
| **What was tried isn't working** | The pressure stays low after fluids, and the RN or the APP wants a more senior decision | The intensivist | ⚠️ **Assumption** |
| **Whoever was asked can't take it** | The intensivist on call is in a procedure | Someone else on the list (ESC-011) | This PRD |

- **It's always a clinician's decision.** No score, severity or alert escalates a patient by itself, and any open alert can be escalated, whatever its severity. Intercept can offer it, as it does with the backup (AMM-028), but a clinician sends it. Why: whether someone else is needed depends on what the clinician can do about it, which no threshold knows.
- **It doesn't need an alert.** The clinician may see it on camera, or hear it from the bedside nurse, before anything fires. A concern can be escalated too, like any alert.
- ⚠️ **Decision needed:** clinicians have to confirm these situations, and whether a hospital's policy can say when escalating is expected (ESC-OD-11). Recommended: yes. Intercept then prompts the clinician when a patient meets the hospital's criteria, and the clinician still decides and sends it, so the rule above holds. Why: hospitals already need written criteria and the action to take (1.3, Joint Commission).

ℹ️ Urgent work left unanswered (an urgent message, an overdue bedside task) also "escalates", on its own, through Clinical Alerting (CCO-002, COM-032). That's the system raising an alert, not this action.

### ESC-006 — Why escalate, and not something else

A clinician escalates so that the patient gets the right person sooner, and that person can decide on what they receive. Compared with a call or a message, it carries the alerts and the values, and it leaves a record of who was asked, when and why.

| What the clinician needs | What they use |
|---|---|
| Someone else to act now | **Escalate** |
| To say they've seen an alert and have it | **Acknowledge** (AMM-005) |
| The team to keep an eye on something, with no one having to act yet | **Raise concern** ([clinician-concerns.md](clinician-concerns.md), "CNC-001 — When a clinician raises one") |
| To see or talk to the bedside nurse | **Video consult**, the first step when the bedside can handle it: the bedside nurse answers the alarms first (BR-14) |
| To ask or tell the bedside team something, with no one else having to take over a problem | **Care team chat** ([clinical-communication.md](clinical-communication.md)) |
| A specialist's opinion | **Request specialist** ([specialty-care-access.md](specialty-care-access.md)) |
| To pass on their patients at the end of the shift | **Start handoff** ([shift-handoff.md](shift-handoff.md)) |
| A code team | The hospital's own emergency process |

### ESC-007 — What's expected of it

An escalation has worked when **someone who can act has the patient, and acts**. Sending it is only the first step:

| Step | What's expected | Today |
|---|---|---|
| **1. Sent** | The alert says who it went to, and the live feed keeps it (ESC-013) | ✅ Built |
| **2. Received** | The receiver is told at once, wherever they are, and opens the patient with what the sender saw | ✅ Built, for someone who's signed in (ESC-014). Not for the charge nurse (ESC-OD-04) |
| **3. Taken** | The receiver says they have it, or that they can't, and the sender sees which. If they can't, or don't answer, the sender sends it to someone else | ✅ Built (ESC-014), except when no one answers: how long the sender waits is ESC-OD-13 |
| **4. Acted on** | The receiver does what was needed: an order, a change of treatment, someone at the bedside, a transfer | Each in its own place, not linked to the escalation |
| **5. Closed** | Someone resolves the alert, with the reason. With no alert attached, nothing closes it | ✅ Built for alerts |

**What escalating doesn't do:**

- It doesn't close the alert, or make it less urgent: nothing has changed for the patient yet.
- It doesn't place an order or start a treatment.
- It doesn't take the patient off the sender's list. ⚠️ **Decision needed:** who is responsible for the patient between sending it and someone taking it. Recommended: the sender, until the receiver confirms (ESC-OD-12). Otherwise each can believe the other has it.

⚠️ **Decision needed:** how long an escalation waits for an answer, and what happens when none comes (ESC-OD-13). Today nothing happens: the toast keeps asking the receiver, and the sender has to notice there's no answer. Recommended:

- Each hospital sets the time, by urgency (ESC-OD-14). There's no default until clinicians validate one, as for an unanswered urgent message (COM-OD-07).
- Once it passes, the sender is told, and offered the next person on the list. The sender stays responsible (ESC-OD-12).

ℹ️ The only time in the project's sources is Scenario 5's: the backup intensivist connects in under 5 minutes. NEWS2's 30 and 60 minutes (1.3) are for hospital patients in general, so an ICU's are probably shorter.

⚠️ **Decision needed:** what's measured, so a hospital can tell whether escalating works (ESC-OD-16). Recommended: the time from sent to taken, how many nobody answered in time, and how many were sent on to someone else.

### ESC-010 — Who it goes to

*Was MON-040.* Three paths:

| Path | What travels with it | Today |
|---|---|---|
| **To an intensivist** | The patient, the alerts attached, the latest values, the note | ✅ Built: **Intensivist on call** and **Intercept backup intensivist** |
| **To the bedside team** | The same, through Care Coordination (Spec §5.3) | ⚠️ Partly: **Bedside charge nurse** can be picked, but nothing is posted to Messages (ESC-OD-04) |
| **To intervention** | Opens Order Entry or Documentation with the patient and alert in context (Spec §5.2) | ⚠️ Not built: it waits for what order entry covers in this phase ([order-entry.md](order-entry.md), ORE-OD-01; ESC-OD-03) |

✅ **Resolved:** each clinician sees only who their role can send to, in this order, and never themselves:

| Who's escalating | Send to |
|---|---|
| **Critical Care RN** | The intensivist on call, the APP on shift, the bedside charge nurse. ⚠️ **Assumption:** the charge nurse only for help at the bedside, which the list says under the name, because Requirements §4 names only the first two |
| **APP** | The intensivist on call, Intercept's backup intensivist, the bedside charge nurse |
| **Intensivist** | Another intensivist on shift, Intercept's backup intensivist, the bedside charge nurse |

- ✅ **Resolved:** each person shows their name and their status, in the words of the account menu ([account-menu.md](account-menu.md), "ACM-020 — Status"), e.g. "Available" or "Busy". The first one available is picked, and anyone can still be chosen: a status may be out of date, and an emergency can interrupt a busy colleague. The charge nurse has no status, because the hospital's staff don't set one in Intercept.
- Every place that escalates offers the same list, under **Send to**.
- With no one set up, the form says "No one to escalate to is set up for this hospital" and can't be sent. An alert doesn't offer **Escalate** when there's no one the clinician can send it to.
- ⚠️ **Decision needed:** clinicians have to confirm the list for each role, and whether a hospital can change it.

### ESC-011 — The form

| Field | Shown | Required |
|---|---|---|
| **Send to** | Always | Yes; the first one available is picked (ESC-010) |
| **Alerts to attach** | When the patient has open alerts | No |
| **Latest values, sent with it** | When there's at least one value (ESC-012) | Not editable |
| **Note** | With an alert attached: "Note (optional)". With none: "Why are you escalating? (required)" | Only with no alert attached, because nothing else tells the receiver why |

- **Alerts to attach** lists the patient's open alerts, highest priority first, each with its severity and time. All are checked, because the receiver usually needs the whole picture; the clinician unchecks what doesn't belong.
- An alert already escalated says who it went to ("Already escalated to Intensivist on call") and starts unchecked, so it isn't sent twice by accident. ✅ **Resolved:** it can be checked and sent again, to someone else, e.g. when the first person can't take it. The alert then shows the latest receiver, and the earlier escalation stays on record: the live feed has a line for each, with who sent it, who to and when.
- ✅ **Resolved:** one that was declined says so ("Declined by Mark Sullivan, MD") and starts checked, because no one has it. Opened from **Send to someone else** (ESC-014), the form also starts with the note as it was written, and on someone other than whoever declined.
- Unchecking every alert makes the reason required, as if there were none.
- ✅ **Resolved:** **Escalate** stays enabled. Pressed with a required reason missing, nothing is sent: the field turns red and says "Write why you're escalating.", and focus moves to it. The message goes once there's a reason, or an alert is attached. A disabled button couldn't say what was missing. With no one to escalate to, it is disabled, because nothing typed would help.
- ⚠️ **Decision needed:** whether the form asks what the sender needs, and how urgent it is (ESC-OD-14). Today the receiver gets the alerts and the values, but nothing says what they're being asked to do, or how soon. Recommended: a short request (e.g. an order, a decision on treatment, someone at the bedside) and an urgency level, both quick to pick; the note stays for the sender's assessment. Why: SBAR ends with the request, and urgent messages should look different from the rest (1.3). An alert's own form (AMM-006) and the offer to the backup (AMM-028) would follow.

### ESC-012 — The evidence snapshot

The patient's values at the moment of sending, so the receiver sees what the sender saw. One line each, in this order:

1. The score, its level and its change in 24 h: "NEWS2: 10 High · 6 points up in 24 h".
2. Vitals: "HR 112 · SpO₂ 89% · BP 148/86 (MAP 107) · RR 26".
3. Drips, with their rates. One with no rate coming in says "(rate unavailable)".
4. Respiratory support and its mode.

A source with no data has no line; a missing value is never written as zero or normal.

⚠️ **Decision needed:** whether the snapshot also says the patient's code status and any goals of care on record (ESC-OD-15). Recommended: yes, code status first, because it limits what the receiver may do. With none on record it says so, and never assumes full code. ⚠️ **Constraint:** code status isn't in the Patient card's data model yet ([patient-card.md](patient-card.md), PC-OD-16).

✅ **Resolved:** an escalated alert shows its snapshot, as **Values when sent**, under who it went to and the note, in the alert modal and the Alerts panel. The values stay as they were when it was sent, while the monitor beside them keeps changing, so anyone reading the alert can tell what has changed since. Sent on to someone else, it shows the values of the latest sending.

Every escalation of an alert carries the snapshot, from the patient's form, the alert's own form or the one-click offer to the backup (AMM-028).

⚠️ **Gap:** an escalation with no alert attached has nowhere to show its snapshot: the live feed's line has only who it went to and why (ESC-OD-05).

### ESC-013 — Once it's sent

- **With alerts attached:** each one becomes **Escalated**, exactly as if it had been escalated from the alert itself. It reads "Escalated to {name} by you", or "by {sender}" for everyone else, and "Escalated to you by {sender}" for the receiver, with where it stands under it (ESC-014), the time, the note and the values when it was sent (ESC-012), in the alert modal and the Alerts panel, and stays open until someone resolves it. Escalating never closes an alert (PC-071).
- **From the alert itself:** **Escalate** stays on an escalated alert, so it can be sent on to someone else. The form then starts on someone other than whoever has it now, so it isn't sent twice to the same person by accident. Until the receiver answers, they see **Accept** and **Decline** in its place.
- **Every step stays on record:** acknowledged, each escalation, each answer and resolved are each a line in the live feed, with the time and who did it. An escalation also says who it went to: "Joanna Smith to Intercept backup intensivist", and its answer, who gave it: "Escalation accepted" or "Escalation declined: With another patient", then "Mark Sullivan, MD". The feed names the signed-in clinician too, where the alert itself says "by you", because it's a log everyone reads. A later step never replaces an earlier one; only an acknowledgment the clinician undoes is taken back.
- **With no alert attached:** the patient's live feed gets "Escalated to {name}: {reason}", with who sent it.
- The confirmation reads "Escalated to {name}", repeats the note and says where to find it. When a person has to answer, it says so first: "Mark Sullivan, MD has to accept it. You'll be told as soon as they answer."

### ESC-014 — The receiver's side

✅ **Resolved:** the receiver has to answer. They **accept**, or **decline** with a reason, and the sender is told at once. Why: a message that was only delivered doesn't show that anyone has the patient (1.3, TeamSTEPPS and SAFER).

**How it arrives**

- It's a toast that stays until it's answered, wherever the receiver is in Intercept Live: who sent it, the patient and where they are, the alert (or the reason, with none), how urgent it is and how long it has waited, with **Decline** and **Accept**.
- An **Emergent** one rings, as a hospital's call does ([bedside-camera.md](bedside-camera.md), CAM-017), and stays in front of any other toast. An **Urgent** one is silent.
- It shows whatever the toast rules: with toasts muted, after Close all, on a patient's page and over an open alert. Answering it there doesn't close what the receiver had open.
- It never opens a modal by itself. The receiver may be in the middle of another patient's care, and a modal would cover it and take the keyboard.

⚠️ **Assumption:** until the form asks how urgent it is (ESC-OD-14), it's Emergent when a Critical alert goes with it, and Urgent otherwise. What's needed isn't shown yet, for the same reason.

**Reading it before answering**

- Clicking the toast opens the alert modal on that patient, with the alert, the note, the values when it was sent and the live monitor. It has the same **Decline** and **Accept**, in place of the alert's own buttons until the receiver answers.
- With no alert attached, the modal opens without one, as a video consult does (CAM-012), with what was sent in the alert's place. It doesn't start a call.
- **Opening it isn't accepting it.** It stops the ring, and the line under the alert says "Waiting for your answer". Closed without an answer, the toast comes back, and an Emergent one rings again.

**Answering**

| Answer | What the receiver does | What the sender sees |
|---|---|---|
| **Accept** | One click, from the toast or the modal. From the toast they stay where they are, and "You accepted Miller, Sarah" offers **Open** | "Mark Sullivan, MD accepted · 1:46 AM", in a toast and on the alert |
| **Decline** | They say why: **With another patient**, **Outside my role**, **Off shift**, or **Something else** in their own words. From the toast, it opens the modal to ask, because the toast has no room for it. Without a reason it isn't sent: "Choose a reason.", or "Write your reason." | "Mark Sullivan, MD declined", with the reason and the time, in a toast that stays until they close it or act on it. **Send to someone else** opens the form again (ESC-011) |

- Until there's an answer, the alert says who the sender is waiting for.
- The sender gets no toast while they're looking at that escalation: the alert already says it.
- One answer covers every alert sent together.
- Sent on to someone else, or with its alerts resolved, an escalation stops asking the first receiver.
- The live feed keeps every answer (ESC-013).

**What's left**

- ⚠️ **Gap:** the bedside charge nurse can't answer, because nothing reaches them yet (ESC-OD-04). Escalating to them still only means sent.
- ⚠️ **Decision needed:** how someone who isn't signed in is reached, by phone or pager (Spec §6.10). Today the toast waits until they sign in.
- Who's responsible until someone accepts is ESC-OD-12. What happens when no one answers is ESC-OD-13.

## 5. Who can do what

Requirements §4 is the baseline.

| Capability | Intensivist | APP | Critical Care RN |
|---|---|---|---|
| Escalate a patient or an alert (who to: ESC-010) | ✓ | ✓ | ✓, to the intensivist or the APP, or to the charge nurse for help at the bedside |
| Accept or decline one sent to them | ✓ | ✓ | No one can send to them (ESC-010) |
| Start intervention (not built) | ✓ | ✓, with sign-off where an order needs it | — |

- Only for patients at hospitals in the clinician's scope. The others don't show at all.
- The bedside nurse has no form here: they reach the hub by calling or messaging. Bedside alarms are theirs to answer first (BR-14).

## 6. States

| State | What shows | What the clinician can do |
|---|---|---|
| **Escalate, with open alerts** | The alerts, checked; the note is optional | Send at once |
| **Escalate, no alert open or none checked** | "Why are you escalating? (required)". Pressed with none, "Write why you're escalating." under it | Send once there's a reason |
| **Every alert already escalated** | Each says who it went to, unchecked | Give a reason, or check one to send it again |
| **No one to escalate to** | "No one to escalate to is set up for this hospital"; Escalate is disabled | Cancel |
| **No values coming in** | No Latest values | Send without them |
| **Closing with text in it** | "Discard this escalation?" (ESC-003) | Keep editing, or Discard |
| **Sent** | The confirmation (ESC-002) | Done |
| **Waiting for an answer** | The sender: who they're waiting for. The receiver: the toast, or "Waiting for your answer" on the alert | The sender: send it to someone else. The receiver: Accept or Decline |
| **Accepted** | Who has it, and since when | Escalate and Resolve, as on any escalated alert |
| **Declined** | Who declined, why and when | The sender: Send to someone else |
| **No answer in time** | ⚠️ Not built (ESC-OD-13). It keeps waiting | — |
| **Offline, or it couldn't be sent** | ⚠️ Not built (ESC-OD-10) | — |

## 7. Accessibility

- The form is a dialog named by its title, "Escalate", and every field has a visible label.
- On sending, focus moves to **Done** and the confirmation is announced.
- Closing returns focus to the "…" button that opened the menu.
- An alert's severity is written in words, not only shown by color.
- ✅ **Resolved:** a required field says "(required)" in its label. When it's missing, the message is tied to the field and announced, and focus moves there (ESC-011).
- The receiver's toast is announced when it arrives, and its whole card is a button named "Open escalation: {patient}". The urgency is written, not only shown by color or sound.
- With a modal open, the keyboard stays in the modal. Escape closes it, and the toast is then reachable with Tab.

## 8. Acceptance criteria

| ID | Criterion | Today |
|---|---|---|
| ESC-AC-03 | Escalate, from a card's "…" menu or the header of the patient's page, attaches the patient's open alerts, and each one sent says who it went to. With none attached it needs a reason, and the live feed shows it (was MON-AC-24) | ✅ Built |
| ESC-AC-04 | An alert already escalated says to whom and starts unchecked (ESC-011) | ✅ Built |
| ESC-AC-05 | Latest values shows the score, vitals, drips and respiratory support the patient has, and no line for one they don't (ESC-012) | ✅ Built |
| ESC-AC-06 | An alert escalated from the patient's form stays open, and shows Escalated on Monitoring, the patient's page and the alert modal (ESC-013) | ✅ Built |
| ESC-AC-09 | Cancel, the × and Escape close the form with nothing sent, and focus returns to the "…" button (ESC-003) | ✅ Built |
| ESC-AC-10 | The receiver and the sender can both read the values sent with an escalation (ESC-012) | ⚠️ Partly: on an escalated alert, as Values when sent; not with no alert attached (ESC-OD-05) |
| ESC-AC-11 | Send to lists only the people the clinician's role may escalate to, never the clinician themselves, each with their status, and starts on the first one available (ESC-010) | ✅ Built |
| ESC-AC-12 | An alert already escalated can be sent to someone else, from the patient's form, the alert modal or the Alerts panel. It then says it went to them, and the live feed keeps both escalations, each with who sent it and who to (ESC-011, ESC-013) | ✅ Built |
| ESC-AC-13 | An escalation is sent only when a clinician sends it: no score, severity or alert does it for them (ESC-005) | ✅ Built |
| ESC-AC-14 | The receiver is told at once and opens the patient with what was sent; the sender sees whether they've taken it (ESC-014) | ✅ Built, except for the charge nurse (ESC-OD-04) and anyone not signed in |
| ESC-AC-15 | Closing the form with text in the note or reason asks first: Keep editing or Escape goes back with the text as it was, Discard closes it with nothing sent. With nothing typed it closes at once (ESC-003) | ✅ Built |
| ESC-AC-16 | With no alert attached, the label says the reason is required. Pressing Escalate without one sends nothing, says what's missing under the field and moves focus there (ESC-011) | ✅ Built |
| ESC-AC-17 | Opening an escalation doesn't answer it: closed without an answer, its toast comes back, and an Emergent one rings again (ESC-014) | ✅ Built |
| ESC-AC-18 | Declining needs a reason. The sender then sees who declined, why and when, and can send it to someone else with the same alerts and note (ESC-014) | ✅ Built |
| ESC-AC-19 | An escalation's toast shows with toasts muted, after Close all, on a patient's page and over an open alert, and can be answered there (ESC-014) | ✅ Built |

## 9. Dependencies

| Depends on | For |
|---|---|
| Clinical Alerting & Events (Spec §5.6) | Recording escalations, with who and when; the lifecycle |
| Notifications (Spec §6.10) | Reaching a receiver who isn't signed in (ESC-014) |
| [account-menu.md](account-menu.md) | Each clinician's status in Send to (ESC-010) |
| [monitoring.md](monitoring.md), [patient-details.md](patient-details.md), [monitoring-card.md](monitoring-card.md) | Where the form opens |
| [alert-maximized-modal.md](alert-maximized-modal.md) | An alert's own Escalate |
| [client-administration.md](client-administration.md) | Each hospital's escalation targets and, if approved, its response times and criteria (ESC-OD-11, ESC-OD-13) |
| [messages.md](messages.md), [order-entry.md](order-entry.md) | The bedside and intervention paths |

## 10. Open decisions

Each row has a decision needed and, beside it, the path proposed to settle it, in short. The link opens its full steps in 10.2, with what they're based on and what's left to confirm. When one is approved, its rule moves to the section it belongs to, and its row here is marked ✅, with the answer.

| ID | Decision needed | Proposed path | Who decides |
|---|---|---|---|
| ESC-OD-01 | Who each role can escalate to, per hospital, and whether the receiver has to confirm they have it (was MON-OD-08) | ✅ **Resolved:** yes, they accept, or decline with a reason, and the sender is told at once (ESC-014). Each role sees only who it can send to, with their status (ESC-010). Still to confirm: the list for each role and whether a hospital can change it, and how someone who isn't signed in is reached | Clinical, Product |
| ESC-OD-03 | 🙋 What Start intervention opens, and for whom | A new order where the hospital allows orders to be written back; an order recommendation elsewhere. For the intensivist and the APP, never the Critical Care RN. It waits for ORE-OD-01. → [Start intervention](#start-intervention-esc-od-03) | Product, Clinical |
| ESC-OD-04 | 🙋 Whether escalating to the charge nurse posts to Messages, calls, or both | An urgent message in the patient's conversation that asks for an acknowledgment. When it's Emergent, the form also offers to call at once. → [Reaching the charge nurse](#reaching-the-charge-nurse-esc-od-04) | Product, Clinical |
| ESC-OD-05 | ⚠️ **Gap:** where an escalation with no alert attached shows its evidence snapshot (ESC-012). ~~Where an escalated alert does.~~ ✅ **Resolved:** on the alert, under the note | Its line in the live feed opens to show what was asked, the note and the values when sent, and says where it stands. → [An escalation with no alert](#an-escalation-with-no-alert-esc-od-05) | Design, Product |
| ESC-OD-07 | Whether closing the form with text in it asks first. Raise concern follows it | ✅ **Resolved:** yes, only when there's text: **Keep editing** or **Discard** (ESC-003) | Design |
| ESC-OD-08 | Whether an escalated alert can be sent again to someone else (ESC-011) | ✅ **Resolved:** yes, everywhere Escalate is: the patient's form, the alert modal and the Alerts panel. The alert shows the latest receiver, and every escalation stays in the live feed | Clinical, Product |
| ESC-OD-10 | 🙋 What the form does offline, when sending fails or during planned downtime. Raise concern follows it | The form stays open with its text, says "Not sent", and offers **Retry** and the unit's phone number. It's never sent later by itself. → [When it can't be sent](#when-it-cant-be-sent-esc-od-10) | Product, Design |
| ESC-OD-11 | 🙋 Whether ESC-005's situations are the right ones, including when to go past the bedside nurse to the charge nurse, and whether a hospital's policy can say when escalating is expected | Keep the five situations as the general guide. Where a hospital has written criteria, Intercept offers Escalate when a patient meets one. The clinician still decides. → [When a hospital expects it](#when-a-hospital-expects-it-esc-od-11) | Clinical |
| ESC-OD-12 | 🙋 Who is responsible for the patient between sending an escalation and someone taking it, and whether an escalation with no alert attached needs closing (ESC-007) | The sender, until someone accepts. Accepting covers what was asked, not the whole patient unless that was the request. With no alert, it closes when the receiver marks it done. → [Who's responsible, and when it's closed](#whos-responsible-and-when-its-closed-esc-od-12) | Clinical, Product |
| ESC-OD-13 | 🙋 How long an escalation waits for an answer, and what happens when none comes (ESC-007) | 2 minutes for Emergent and 10 for Urgent, to be validated. Then the sender is told and can send it to the next person in one click. Intercept never sends it on by itself. → [How long it waits, and what happens then](#how-long-it-waits-and-what-happens-then-esc-od-13) | Clinical, Product |
| ESC-OD-14 | 🙋 Whether the form asks what the sender needs and how urgent it is, and which levels there are (ESC-011) | Both. One of four requests: take over, an order, a decision on treatment, or go to the bedside. Two levels: Emergent or Urgent. → [What's needed, and how urgent](#whats-needed-and-how-urgent-esc-od-14) | Clinical, Design |
| ESC-OD-15 | 🙋 Whether the snapshot includes code status and goals of care (ESC-012) | Code status, yes, as the first line, and "unknown" said outright. Goals of care later, as a link to the note. It needs PC-OD-16 first. → [Code status and goals of care](#code-status-and-goals-of-care-esc-od-15) | Clinical, Product |
| ESC-OD-16 | 🙋 What's measured about escalations, and who sees it (ESC-007) | Keep the time of every step from the start. Report later, by hospital and unit, never to rank people. → [What's measured](#whats-measured-esc-od-16) | Clinical, Product |
| ESC-OD-17 | How the form says the reason is required, and what's missing while it can't be sent (§7). Raise concern follows it | ✅ **Resolved:** "(required)" in the label. The send button stays enabled, and pressing it with the reason missing says so under the field and moves focus there (ESC-011) | Design |

### 10.1 How they fit together

**The whole path, if the rest is approved:** the receiver's answer is (ESC-OD-01). What's needed, how urgent, who's responsible and the time to answer aren't yet.

1. The clinician picks who, what they need and how urgent it is, and sends it with the alerts and the values.
2. The receiver is told at once, and answers **Accept** or **Decline**. Until then the sender is responsible.
3. Accepted: the sender sees who has it and since when.
4. Declined, or no answer in time: the sender is told, and sends it to the next person in one click.
5. The receiver does what was asked. The escalation closes when the alert is resolved or, with no alert, when the receiver marks it done.

**The order to settle them:**

1. **With a clinical lead, together, because each depends on the others:** ESC-OD-12, ESC-OD-13, ESC-OD-14, and what's left to confirm of ESC-OD-01.
2. **With Clinical and Product, next:** ESC-OD-04, ESC-OD-11, ESC-OD-15.
3. **Design can settle these without waiting, with Product's confirmation:** ESC-OD-05, ESC-OD-10.
4. **Later:** ESC-OD-16, once there are answers to measure, and ESC-OD-03, once ORE-OD-01 is settled.

### 10.2 Each decision and its proposed path

⚠️ **Decision needed:** every path is a recommendation. None of these is approved or built, and every label is a draft. **Based on** says how much is behind it: a standard (1.3), a rule this product already has, or only this PRD's judgment.

#### Start intervention (ESC-OD-03)

🙋 **Open question:** What Start intervention opens, and for whom.  
**Who decides:** Product, Clinical

**Proposed path (recommended):**

1. Where the hospital allows orders to be written back, it opens a new order with the patient and the alert in context.
2. Elsewhere it opens an order recommendation.
3. The intensivist and the APP have it, the APP with sign-off where the order needs it. The Critical Care RN doesn't, and escalates with Place or sign an order instead.

**Based on:** Requirements §4 and ORE-OD-01's recommendation. The standards don't cover it.  
**To confirm:** ORE-OD-01 first.

#### Reaching the charge nurse (ESC-OD-04)

🙋 **Open question:** Whether escalating to the charge nurse posts to Messages, calls, or both.  
**Who decides:** Product, Clinical

**Proposed path (recommended):**

1. It goes to the charge nurse as an urgent message in the patient's conversation, with the request, the urgency, the values and the note.
2. The message asks for an acknowledgment. Where the hospital's tool can't send one, a reply counts ([clinical-communication.md](clinical-communication.md), "COM-031 — Asking for an acknowledgment").
3. Emergent: the form also offers to call at once, because a message may not be seen in 2 minutes.
4. When they answer by phone, the sender records it: who, and when. It then counts as accepted.

**Based on:** the product's rules for urgent messages (COM-030 to COM-032), and SAFER (what's said outside the system is recorded: sender, receiver, content, time sent and acknowledged).  
**To confirm:** which hospitals' tools report an acknowledgment; whether charge nurses want the call first.

#### An escalation with no alert (ESC-OD-05)

⚠️ **Gap:** where an escalation with no alert attached shows its evidence snapshot (ESC-012). ~~Where an escalated alert does.~~ ✅ **Resolved:** on the alert, under the note  
**Who decides:** Design, Product

**Proposed path (recommended):**

1. Its line in the live feed opens to show what was asked, the urgency, the note and **Values when sent**, laid out as on an alert.
2. The same line says where it stands: waiting, accepted, declined or done.

**Based on:** this PRD only. It reuses what an escalated alert already shows (ESC-012).  
**To confirm:** Design and Product.

#### When it can't be sent (ESC-OD-10)

🙋 **Open question:** What the form does offline, when sending fails or during planned downtime. Raise concern follows it.  
**Who decides:** Product, Design

**Proposed path (recommended):**

1. The form stays open with everything in it, and says "Not sent", with **Retry** and the unit's phone number when the hospital has given one.
2. It's never kept to send later by itself: one that arrives late describes a patient who has changed, and the sender may have called meanwhile. Retry sends the values as they are then.
3. Known to be offline before sending, the form says so at the top.
4. In planned downtime, it says when it ends and points to the hospital's own procedure.
5. One made by phone meanwhile can be recorded afterwards: who, when, and whether they accepted.

**Based on:** AACN (procedures for planned and unexpected downtime), SAFER (outside communication recorded), and how a message that doesn't go is handled (COM-022).  
**To confirm:** each hospital's downtime procedure and phone numbers.

#### When a hospital expects it (ESC-OD-11)

🙋 **Open question:** Whether ESC-005's situations are the right ones, including when to go past the bedside nurse to the charge nurse, and whether a hospital's policy can say when escalating is expected.  
**Who decides:** Clinical

**Proposed path (recommended):**

1. ESC-005's situations stay as the general guide. Each hospital's written criteria are set in Client Administration. With none set, nothing prompts.
2. When a patient meets one, the alert offers it, as the offer to the backup does (AMM-028): which criterion, who it would go to, and **Escalate**.
3. The clinician sends it, or dismisses it with a reason. Either is in the live feed.
4. It's offered once for each criterion met, and again only if the patient gets worse, so it doesn't add to the noise.
5. Examples to start the conversation with, not defaults: a NEWS2 of 7 or more that's new for this patient; a pressor started or rising; an alert past its response target (PC-OD-15).
6. Going past the bedside nurse to the charge nurse: when the nurse doesn't answer a video consult or an urgent message in the time set in COM-OD-07.

**Based on:** the Joint Commission (written criteria, and the action to take) and SCCM (explicit activation criteria). NEWS2 was built for hospital wards and an ICU patient can score high all day, so a new change matters more than the number.  
**To confirm:** the five situations, and each hospital's criteria.

#### Who's responsible, and when it's closed (ESC-OD-12)

🙋 **Open question:** Who is responsible for the patient between sending an escalation and someone taking it, and whether an escalation with no alert attached needs closing (ESC-007).  
**Who decides:** Clinical, Product

**Proposed path (recommended):**

1. Until someone accepts, the sender is responsible, and both sides read it: "You're responsible until Mark Sullivan accepts."
2. Accepting makes the receiver responsible for **what was asked**. The sender keeps the patient, unless the request was to take over (ESC-OD-14).
3. With alerts attached, it closes when they're resolved. With none, the receiver marks it done, and the sender is told.
4. One still open at the end of the shift goes in the handoff, with who has it.

**Based on:** TeamSTEPPS (a request gives one named person a task; the receiver says when it's complete), and the handoff's own rule: sending doesn't hand over responsibility, acknowledging does ([shift-handoff.md](shift-handoff.md), "HND-024 — Who's responsible, and when it changes").  
**To confirm:** that splitting the task from the patient matches how the hospitals assign responsibility. Confirm it together with HND-OD-10, so both follow one rule.

#### How long it waits, and what happens then (ESC-OD-13)

🙋 **Open question:** How long an escalation waits for an answer, and what happens when none comes (ESC-007).  
**Who decides:** Clinical, Product

**Proposed path (recommended):**

1. The time starts when it's sent, and the sender sees it: "Waiting for Mark Sullivan · 1:42".
2. Past the limit, or on Decline, the sender is told wherever they are in the app, with the next person ready: **Send to {name}** (one click, same content), **Choose someone else**, **Call**.
3. Intercept never sends it on by itself, so ESC-AC-13 holds.
4. If the sender doesn't respond either, Clinical Alerting raises an alert for Intercept's team on shift, because urgent work can't only wait ([care-coordination.md](care-coordination.md), CCO-002).
5. With everyone tried, it says so, and points to calling the unit.

⚠️ **Assumption:** the times to take to clinicians are **2 minutes for Emergent and 10 for Urgent**, the ones proposed for a specialist consult (SCA-024), which aren't validated either. Both are for an answer, not for treating the patient. They leave room inside Scenario 5's 5 minutes for the backup to connect, and NEWS2's 30 minutes for the assessment.

**Based on:** SAFER (unanswered messages escalated after a time set by urgency) and NEWS2 (a process that makes sure a response always occurs).  
**To confirm:** the times, per hospital, with no default until clinicians validate one, decided together with COM-OD-07 and an alert's response targets (PC-OD-15); how long step 4 waits. SAFER also allows forwarding automatically, and an Emergent consult does it (SCA-026). Clinicians should say whether an Emergent escalation ever should, which would change ESC-005.

#### What's needed, and how urgent (ESC-OD-14)

🙋 **Open question:** Whether the form asks what the sender needs and how urgent it is, and which levels there are (ESC-011).  
**Who decides:** Clinical, Design

**Proposed path (recommended):**

1. **What do you need?** One choice, each from a situation in ESC-005:
   - **Take over this patient:** they can't get to it in time.
   - **Place or sign an order:** it's outside their role.
   - **Decide on treatment:** what was tried isn't working.
   - **Go to the bedside:** it needs more hands there.
2. It starts on the likely one when the receiver makes it clear: the charge nurse, Go to the bedside; the backup, Take over this patient. Otherwise the clinician picks.
3. **How urgent is it?** **Emergent** (minutes) or **Urgent** (within the hour). There's no Routine: what can wait isn't an escalation (ESC-006).
4. It starts on Emergent with a Critical alert attached, and on Urgent with any other. With none, the clinician picks.
5. The note stays for the assessment, optional with an alert attached.
6. The alert's own form has both fields. The one-click offer to the backup stays one click: it sends Take over this patient, Emergent.

**Based on:** SBAR, which ends with the request, and SAFER (urgency levels that look distinct). The levels are a specialist consult's (SCA-012), so one word means one thing across the product.  
**To confirm:** the four requests, and the starting urgency.

#### Code status and goals of care (ESC-OD-15)

🙋 **Open question:** Whether the snapshot includes code status and goals of care (ESC-012).  
**Who decides:** Clinical, Product

**Proposed path (recommended):**

1. Code status is the snapshot's first line, with when it was ordered: "DNR · ordered Nov 30".
2. With none on record it reads as the Chart tab does: "Code status unknown. Not documented yet." It never reads as full code.
3. If it changes after sending, the receiver sees the current one beside the one sent.
4. Goals of care come later, as a link to the note that has them. No source gives them as a field.

**Based on:** SCCM (responders able to discuss goals of care), which supports it only indirectly, and the product's flags, where DNR always leads ([patient-card.md](patient-card.md)).  
**To confirm:** PC-OD-16, code status in the data model.

#### What's measured (ESC-OD-16)

🙋 **Open question:** What's measured about escalations, and who sees it (ESC-007).  
**Who decides:** Clinical, Product

**Proposed path (recommended):**

1. **From the start:** the time of each step is kept, sent, accepted or declined, sent on, and done. Without them nothing can be measured later.
2. **Then, by hospital and urgency:** the time to an answer, how many were answered in time, how many were declined or unanswered, and how many had to be sent on.
3. It's reported by hospital and unit, to find where the process fails, not to rank people.

**Based on:** SAFER (response times and unacknowledged messages tracked) and AACN (outcomes measured).  
**To confirm:** who sees it. Clinical Analytics is deferred in this phase (Spec §5.11), so only step 1 is needed now. The rest needs ESC-OD-13 first.
