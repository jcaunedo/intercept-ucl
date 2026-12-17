---
requirements: [AL-05]
status: proposed — confirm with Carlos
---

<!--
Created: Dec 17, 2026
Created by: Julio Caunedo
Last updated: Dec 17, 2026
Latest update: The form says what's required and what's missing instead of disabling **Raise concern** (CNC-010), and closing it with text in it asks first (CNC-002); both are built, as in Escalate. Why: a stray click lost what was written, and a disabled button can't explain itself.
Recent updates: Earlier on Dec 17, 2026, the PRD was created from the PRD Escalation, then checked against current standards (1.3). What they ask for that it doesn't do yet was added as decisions needed (CNC-OD-04 to CNC-OD-09), each beside the path proposed to settle it (10), because a concern can be raised today with nobody confirming they saw it, and its recheck does nothing.
Scope: Raise concern in Intercept Live's Clinical workspace: when a clinician raises one, its form, what it becomes, the recheck, how it ends and how it carries across shifts. Built in the prototype as `EscalationDialogs`.
Purpose: Gives concerns (the Specification's Clinician Intuition Alerts) one home. The alert model they follow is PRD Patient card's.
-->

# PRD — Clinician concerns

**Product:** Intercept Live — Virtual Care OS  
**Module:** Clinical Alerting & Events (Spec §5.6)  
**Location:** a form over the page, opened from a patient card's "…" menu on Monitoring and Virtual Sepsis, and from "…" in the header of a patient's page (CNC-002)  
**Audience:** Intensivists, APPs and Critical Care RNs  
**Description:** How a clinician puts a worry no alert has caught in front of the whole team.  
**Source:** `src/layouts/intercept-live/escalation/` (`escalation-dialogs.tsx`: the form, beside Escalate's; `escalation-store.ts`: the concern and the alert it becomes)  
**Figma:** none yet  
**Status:** Draft, pending clinical and product validation. The form is built in the prototype on sample data. Not built: the recheck (CNC-021) and converting a concern (CNC-022)  
**Last updated:** December 17, 2026

---

## 1. Overview

Sometimes a clinician is worried about a patient and no threshold has caught it. They **raise a concern**: they put the worry in their own words, and it becomes an alert that the whole team sees and that outlasts their shift. The Specification calls it a **Clinician Intuition Alert** (Spec §5.6).

When it works, no one has to remember to pass a worry on, and the next clinician knows what to watch for and why.

ℹ️ Related specs: asking someone to act now is [escalation.md](escalation.md); the alert lifecycle a concern follows is in [patient-card.md](patient-card.md) ("PC-071 — Alert lifecycle", "PC-073 — Clinician Intuition Alerts"); where an alert is read and acted on, [alert-maximized-modal.md](alert-maximized-modal.md); concerns at shift change, [shift-handoff.md](shift-handoff.md) ("HND-010 — One handoff per clinician and shift").

### 1.1 Source documents

1. System Specification (`documents/Intercept Live - Virtual Care OS - System Specifications.md`): §5.6 (Clinician Intuition Alerts, the alert lifecycle, outcome linkage), §6.21 (concerns in the handoff).
2. Requirements specification snapshot (`documents/specs/requirements-specification.md`): AL-05 (the Clinician Intuition Alert, Should), §4 (what each role can do).
3. Intercept Live Monitoring exploration, October 27, 2026 ([monitoring.md](monitoring.md), §12.1): the first proposal for the form.

### 1.2 Out of scope

| Experience | Where it belongs |
|---|---|
| Asking a specific person to act now | [escalation.md](escalation.md) |
| Acknowledging, escalating and resolving a concern once it's raised | [alert-maximized-modal.md](alert-maximized-modal.md) (AMM-005 to AMM-007), as for any alert |

### 1.3 Standards it's checked against

Checked December 17, 2026. No single standard covers how a remote clinician raises a concern, so these are the closest sources. What they ask for that this PRD doesn't do yet is a decision needed, never a rule, until clinicians approve it.

| Source | What it says | Where it applies here |
|---|---|---|
| [NEWS2 implementation guidance (Royal College of Physicians, 2020)](https://www.rcp.ac.uk/media/umzn4ntq/news2_additional-guidance-002-_0.pdf) | A score doesn't replace clinical judgment. Any concern about a patient prompts an urgent clinical review, whatever the score | CNC-001, CNC-OD-04 |
| [TeamSTEPPS pocket guide (AHA, 2024)](https://www.aha.org/system/files/media/file/2024/04/TeamTraining_PocketGuide_Feb2024_022824.pdf) | A concern is voiced at least twice, until it's heard, and whoever hears it has to say so. If it still isn't settled, it goes to a supervisor. The whole team works from the same picture | CNC-OD-04, CNC-OD-05, CNC-OD-09 |
| [SCCM guideline on clinical deterioration (2023)](https://sccm.org/clinical-resources/guidelines/guidelines/guidelines-on-recognizing-and-responding-to-clinical-deterioration-outside-the-icu) | Concerns from patients, families and care partners are part of the early warning system; quality improvement is part of the response system | CNC-OD-06, CNC-OD-08 |
| [AACN tele-critical care nursing consensus (2022)](https://www.americantelemed.org/wp-content/themes/ata-custom/download.php?id=19995) | Judgment applied to emerging trends, with closer surveillance when they suggest the patient may become unstable; measured outcomes | CNC-001, CNC-OD-02, CNC-OD-07, CNC-OD-08 |
| [SAFER Guide, Clinician Communication (2025)](https://www.healthit.gov/sites/default/files/topiclanding/2025-01/1.%20Clinical%20Communication%20Final.pdf) | The acknowledgment is recorded; a message can be marked for a later date and comes back as new on that date | CNC-OD-02, CNC-OD-04 |
| [Joint Commission, National Performance Goals 2026](https://digitalassets.jointcommission.org/api/public/content/9ca80055182b4274842a5780a94f2c82), NPG.01.04.01 | A handoff gives both sides the chance to discuss the patient, recent and expected changes included | CNC-023 |
| [Nurses' worry or concern, systematic review (Douw et al., 2015)](https://pmc.ncbi.nlm.nih.gov/articles/PMC4461986) | Research, not a standard: 18 studies, with ten kinds of sign behind a nurse's worry, "convinced that something is wrong without a rationale" among them | CNC-OD-01 |
| [WCAG 2.2](https://www.w3.org/TR/WCAG22/), 3.3.2 (level A) | Labels or instructions when a field needs input | §7 (met) |

⚠️ **Constraint:** how far each one applies.

- The review and SCCM's guideline cover patients outside the ICU. The review also says it's unclear whether acting on worry improves outcomes.
- AACN's is expert consensus, because it found too little evidence for a guideline.
- NEWS2 is for hospital patients in general. It doesn't say how soon a concern in an ICU watched remotely has to be reviewed.
- SAFER is guidance for health record systems, about messages. It isn't a legal requirement.

**What already meets them:** the clinician's own words are required, and a concern needs no score or threshold (NEWS2). It reaches the incoming clinician with its author and rationale (Joint Commission).

## 2. Users and use cases

| ID | Use case | Who | What happens |
|---|---|---|---|
| CNC-UC-01 | **Raise a concern** | Any clinician | "Quieter than this morning, though the numbers look fine." It joins the patient's alerts in their words. |
| CNC-UC-02 | **Inherit a concern** | The incoming clinician | They find it in the handoff's open items, with who raised it and why. |

## 3. Raising a concern

### CNC-001 — When a clinician raises one

When their judgment says something is wrong, or may be about to be, and **no alert has caught it** (Spec §5.6). No one has to act yet, but someone should keep watching.

| | Raise concern | Escalate |
|---|---|---|
| **What it is** | A new alert, from a clinician's judgment | A request to act, about a patient or an alert |
| **Used when** | Nobody has to act yet, but someone should keep watching | Someone else has to act now |
| **Goes to** | Everyone who sees the patient's alerts | One person or role the clinician picks |
| **Must say why** | Always | Only when no alert is attached |
| **Is done when** | Someone resolves it | That person has the patient and acts |

- **A concern can become an escalation.** Like any alert, it can be escalated later, if the patient gets worse (ESC-005).
- **If someone has to act now, the clinician escalates instead.** A patient can be escalated with no alert, so raising a concern first is never needed.
- ⚠️ **Decision needed:** "no one has to act yet" doesn't mean no one has to look. NEWS2 says any concern prompts an urgent clinical review, and nothing here asks for one (CNC-OD-04). Recommended: an intensivist or APP reviews every High concern. Why: today a concern nobody opens looks the same as one the team is watching.

### CNC-002 — Where it opens

From the same two places as Escalate, right beside it: a card's "…" menu on Monitoring and Virtual Sepsis ([monitoring-card.md](monitoring-card.md), PMC-051), and "…" in the header of the patient's page ([patient-details.md](patient-details.md), "PDP-014 — Header actions"). It isn't offered on an alert, because the alert already exists.

It opens over the page, names the patient, confirms in place and closes without sending as Escalate's form does ([escalation.md](escalation.md), ESC-001 to ESC-003). Closing with text in **What concerns you?** or **What to watch for** asks first, as there: "Discard this concern?", "It hasn't been raised.", with **Keep editing** and **Discard**.

### CNC-010 — The form

*Was MON-041.*

| Field | Required | Options |
|---|---|---|
| **What concerns you?** | Yes | The rationale, in the clinician's words |
| **Category** | Yes | Breathing, Circulation, Neuro, Infection, Bleeding, Other |
| **Recheck** | No | No set time (default), in 30 min, 1 h, 2 h or 4 h |
| **What to watch for** | No | Free text |
| **Priority** | Yes | Medium (default) or High |

- The form opens with the cursor in **What concerns you?**: the clinician's words are what makes a concern useful.
- **What concerns you?** and **Category** say "(required)" in their labels. ✅ **Resolved:** **Raise concern** stays enabled. Pressed with either missing, nothing is raised: each says what it needs, "Write what concerns you." and "Choose a category.", and focus moves to the first. Each message goes as its field is filled. It's the same rule as Escalate's (ESC-011).
- ⚠️ **Decision needed:** the categories are a proposal, and each tenant chooses its own (Spec §5.6). The priority is too: the Specification gives a concern no severity, but the alerts are ordered by it (CNC-OD-01). Recommended: keep the two priorities, and add categories for pain or agitation, for a patient not going as expected, and for a worry the clinician can't explain yet. Why: they're among the signs research finds behind a nurse's worry (1.3), and today they'd all be Other.
- ⚠️ **Decision needed:** the form doesn't ask who noticed. What a bedside nurse or a family member said reads as the remote clinician's own observation (CNC-OD-06). Recommended: one optional choice, starting on the clinician.
- ⚠️ **Decision needed:** the values at that moment aren't kept, as they are when escalating (ESC-012). At the recheck there's nothing to compare with (CNC-OD-07). Recommended: keep the same values, with nothing to fill in.

## 4. Once it's raised

### CNC-020 — What it becomes

A concern is an alert like any other, titled "Concern: {category}", with the priority as its severity. It can be acknowledged, escalated and resolved by any clinician who can act on the patient's alerts. It always reads as a person's judgment, never as a device's or an AI agent's finding ([patient-card.md](patient-card.md), "PC-073 — Clinician Intuition Alerts").

| Where | What shows |
|---|---|
| **The patient's card** | Its alert bar, in the concern's severity |
| **The alert modal and the page's Alerts panel** | The rationale, quoted; **Watch for** and **Recheck by** when given; "Raised by {name}" and when, until someone acts on it. The concern's words stay through every action |
| **The header of the patient's page** | Counted in the active alerts |
| **Inbox** | An alert with a **Concern** tag, "Concern from {name}", with the rationale |
| **Live feed** | "Medium concern: Neuro", then who raised it and why |
| **Shift handoff** | Among the patient's open items, with who raised it and why (CNC-023) |

- It doesn't toast for the clinician who raised it: they already know.
- A concern never shows Overdue. It has no response target, only the recheck time its author chose.
- The confirmation, "Concern raised", repeats what was recorded and says it stays with the patient's alerts through handoff until someone resolves it.
- ⚠️ **Decision needed:** nobody is named as the one watching, and the author never learns whether anyone saw it (CNC-OD-04). Recommended: name one person at all times, the author until someone else takes it.
- ⚠️ **Decision needed:** if nobody responds or the patient gets worse, the author has to remember to escalate. A second clinician with the same worry raises a separate concern (CNC-OD-05). Recommended: offer Escalate at those moments, never send it, and let a second clinician add to the first concern.
- ⚠️ **Decision needed:** the bedside nurse isn't told, though the team is now worried about their patient (CNC-OD-09). Recommended: offer a message from the confirmation, for the clinician to send.

### CNC-021 — The recheck

The recheck time shows on the concern as "Recheck by 4:30 PM". ⚠️ **Gap:** nothing happens when that time passes, and a concern with no recheck time is never brought back (CNC-OD-02).

### CNC-022 — How a concern ends

A concern closes when someone resolves it, with the same reasons as any alert (AMM-007). ⚠️ **Gap:** the Specification also lets a clinician **convert it to a confirmed clinical event**, and tracks each concern to its outcome (Spec §5.6). Neither is built, and the reasons were written for machine alerts: "Artifact or false alarm" doesn't fit a person's judgment (CNC-OD-03).

⚠️ **Decision needed:** nothing is measured yet. The Specification asks how often a concern is followed by an event, so clinicians get feedback (CNC-OD-08). Recommended: keep the time of every step from the start, and report later.

### CNC-023 — Across shifts

An open concern outlasts the shift of whoever raised it. It goes in the shift handoff's open items, with its author and rationale ([shift-handoff.md](shift-handoff.md), HND-010), so one clinician's pattern recognition isn't lost when they sign out.

## 5. Who can do what

Intensivists, APPs and Critical Care RNs can all raise a concern (Requirements §4), only for patients at hospitals in their scope. The bedside nurse has no form here: they reach the hub by calling or messaging. A patient's family has none either. Whether a concern says it came from them is CNC-OD-06.

## 6. States

| State | What shows | What the clinician can do |
|---|---|---|
| **Incomplete** | After pressing Raise concern, what's missing under each field (CNC-010) | Write the rationale and pick a category |
| **Closing with text in it** | "Discard this concern?" (CNC-002) | Keep editing, or Discard |
| **Raised** | "Concern raised", with what was recorded | Done |
| **Offline, or it couldn't be sent** | ⚠️ Not built (ESC-OD-10, shared with Escalate) | — |

## 7. Accessibility

- The form is a dialog named by its title, "Raise concern", and every field has a visible label.
- It opens with focus in **What concerns you?**. On sending, focus moves to **Done** and the confirmation is announced.
- Closing returns focus to the "…" button that opened the menu.
- A concern's severity is written in words, not only shown by color.
- A required field says "(required)" in its label. When one is missing, its message is tied to it and announced, and focus moves to the first (CNC-010).

## 8. Acceptance criteria

| ID | Criterion | Today |
|---|---|---|
| CNC-AC-01 | Raise concern, from a card's "…" menu or the header of the patient's page, can't be sent without a rationale and a category. Once raised, it's on the card, in the Inbox and in the live feed, and its alert bar opens it with the rationale (was MON-AC-22) | ✅ Built |
| CNC-AC-02 | A concern raised on one of the clinician's patients is in their shift handoff's open items, with who raised it and why (was MON-AC-23) | ✅ Built |
| CNC-AC-03 | A concern opens in the alert modal with its rationale, what to watch for and its recheck time, and can be acknowledged, escalated and resolved (CNC-020) | ✅ Built |
| CNC-AC-04 | Raising a concern doesn't toast for the clinician who raised it, and it never shows Overdue (CNC-020) | ✅ Built |
| CNC-AC-05 | Cancel, the × and Escape close the form with nothing raised, and focus returns to the "…" button (CNC-002) | ✅ Built |
| CNC-AC-06 | Closing the form with text in it asks first: Keep editing or Escape goes back with the text as it was, Discard closes it with nothing raised. With nothing typed it closes at once (CNC-002) | ✅ Built |
| CNC-AC-07 | The rationale and the category say they're required. Pressing Raise concern without them raises nothing, says what's missing under each and moves focus to the first (CNC-010) | ✅ Built |

## 9. Dependencies

| Depends on | For |
|---|---|
| Clinical Alerting & Events (Spec §5.6) | Recording concerns, with who and when; the lifecycle; tracking each to its outcome |
| [escalation.md](escalation.md) | How the form opens, confirms and closes |
| [patient-card.md](patient-card.md), [alert-maximized-modal.md](alert-maximized-modal.md) | What an alert is; where a concern is read and acted on |
| [client-administration.md](client-administration.md) | Each hospital's concern categories and, if approved, its review time and list of events (CNC-OD-01, CNC-OD-03, CNC-OD-04) |
| [shift-handoff.md](shift-handoff.md), [inbox.md](inbox.md) | Where a concern carries on |

## 10. Open decisions

Each row has a decision needed and, beside it, the path proposed to settle it, in short. The link opens its full steps in 10.2, with what they're based on and what's left to confirm. When one is approved, its rule moves to the section it belongs to, and its row here is marked ✅, with the answer.

| ID | Decision needed | Proposed path | Who decides |
|---|---|---|---|
| CNC-OD-01 | 🙋 A concern's severity, which sets its place among the alerts, and its categories (was MON-OD-13) | Medium (default) or High. Add Pain or agitation and Not going as expected, and replace Other with Something's not right. Each hospital can then change the list. → [Categories and priority](#categories-and-priority-cnc-od-01) | Clinical, Product |
| CNC-OD-02 | 🙋 What happens when a concern's recheck time passes, and to whom | Whoever is watching is reminded, in the Inbox and with a toast, and answers: still concerned, worse, or resolved. One with no set time is asked about at handoff. → [The recheck](#the-recheck-cnc-od-02) | Clinical, Product |
| CNC-OD-03 | 🙋 How a concern is converted to a confirmed clinical event, and which reasons resolve one (CNC-022) | Reasons of its own: Confirmed, Treated, Expected for this patient, No longer a concern, or Duplicate. Confirmed asks which event and when, and that converts it. → [How it ends, and confirming it](#how-it-ends-and-confirming-it-cnc-od-03) | Clinical |
| CNC-OD-04 | 🙋 Who watches a concern, and whether someone has to review it, and how soon (CNC-001, CNC-020) | One named person always watches: the author, until someone else takes it. An intensivist or APP also reviews every High one, in a time each hospital sets. → [Who's watching, and who reviews it](#whos-watching-and-who-reviews-it-cnc-od-04) | Clinical, Product |
| CNC-OD-05 | 🙋 What happens when nobody responds to a concern, the patient gets worse, or a second clinician has the same worry (CNC-020) | Intercept offers Escalate with the concern attached, and never sends it. A second clinician adds their words to the first concern. → [When it isn't heard, or the patient gets worse](#when-it-isnt-heard-or-the-patient-gets-worse-cnc-od-05) | Clinical, Product |
| CNC-OD-06 | 🙋 Whether a concern records who noticed it: the clinician, the bedside nurse, or the patient or family (CNC-010) | Yes, with one choice that starts on **Me**. The clinician who raises it is still its author. → [Who noticed it](#who-noticed-it-cnc-od-06) | Clinical, Product, Privacy |
| CNC-OD-07 | 🙋 Whether a concern keeps the patient's values at the time it was raised (CNC-010) | Yes, the same ones an escalation sends, with nothing to fill in. At the recheck they're shown beside the current ones. → [The values when it was raised](#the-values-when-it-was-raised-cnc-od-07) | Clinical, Product |
| CNC-OD-08 | 🙋 What's measured about concerns, and who sees it (CNC-022) | Keep the time of every step from the start. Later, how many were followed by a confirmed event, for feedback and never to rank people. → [What's measured](#whats-measured-cnc-od-08) | Clinical, Product |
| CNC-OD-09 | 🙋 Whether the bedside nurse is told about a concern (CNC-020) | The confirmation offers a message to the bedside nurse, drafted from the concern. The clinician sends it or doesn't. → [Telling the bedside](#telling-the-bedside-cnc-od-09) | Clinical, Product |

ℹ️ One open decision is shared with Escalate and applies to both forms: what the form does when it can't be sent. Its question and proposed path are in [escalation.md](escalation.md), "10.2 Each decision and its proposed path" (ESC-OD-10).

### 10.1 How they fit together

**The whole path, if all of it is approved:**

1. A clinician raises the concern, says who noticed it, and Intercept keeps the values at that moment.
2. Someone is always named as watching: its author, until another clinician takes it.
3. A High one is also reviewed by an intensivist or APP. The bedside nurse is told when the author chooses to.
4. At the recheck, whoever is watching compares the values then and now, and answers: still concerned, worse, or resolved.
5. Worse, or not heard: **Escalate** is one click away, with everything attached.
6. It ends with what it turned out to be. A confirmed one is linked to the event.

**The order to settle them:**

1. **With a clinical lead, together, because each depends on the others:** CNC-OD-01, CNC-OD-02, CNC-OD-04, CNC-OD-05. Take them with the escalation's own group (ESC-OD-12, 13 and 14), so responsibility and waiting times follow one rule.
2. **With Clinical and Product, next:** CNC-OD-03, CNC-OD-06, CNC-OD-07, CNC-OD-09.
3. **Later:** CNC-OD-08, once concerns have an outcome to measure (CNC-OD-03).

### 10.2 Each decision and its proposed path

⚠️ **Decision needed:** every path is a recommendation. Nothing is approved or built, and every label is a draft. **Based on** says how much is behind it: a standard (1.3), a rule this product already has, or only this PRD's judgment.

#### Categories and priority (CNC-OD-01)

🙋 **Open question:** A concern's severity, which sets its place among the alerts, and its categories (was MON-OD-13).  
**Who decides:** Clinical, Product

**Proposed path (recommended):**

1. The clinician picks one category: **Breathing**, **Circulation**, **Neuro**, **Infection**, **Bleeding**, **Pain or agitation**, **Not going as expected** or **Something's not right**.
2. The last one replaces Other. It's for what fits nowhere else, and for a worry the clinician can't explain yet.
3. Each hospital can hide or add categories. **Something's not right** always stays, so no one is stopped by the list.
4. Priority stays Medium (default) or High. There's no Critical: a patient in immediate danger is escalated. There's no Low: a worry worth writing down is worth a look.
5. The form says what each one means: Medium, "Keep watching"; High, "Needs a review soon" (CNC-OD-04).

**Based on:** the review of nurses' worry. Pain, agitation, an unexpected course and being sure without a reason are on its list, and not on today's. Infection stands for its "rigors"; Bleeding is this PRD's. The priorities are this PRD's judgment.  
**To confirm:** the list, with ICU clinicians, because the review left ICUs out; that the priority may set the concern's place among the alerts.

#### The recheck (CNC-OD-02)

🙋 **Open question:** What happens when a concern's recheck time passes, and to whom.  
**Who decides:** Clinical, Product

**Proposed path (recommended):**

1. A High concern starts on **In 1 h**; a Medium one on **No set time**. The clinician can change either.
2. At that time, whoever is watching (CNC-OD-04) gets it in the Inbox's To do, "Recheck Neuro concern", and as a toast that opens it.
3. The concern shows the rationale, what to watch for, and the values when raised beside the values now (CNC-OD-07). It asks: "Still concerned?"
   - **Still concerned:** pick the next recheck; a note is optional.
   - **Worse:** opens Escalate with the concern attached (CNC-OD-05).
   - **Resolve:** asks what it turned out to be (CNC-OD-03).
4. Not answered, it reads "Recheck due since 4:30 PM", never Overdue. After 15 more minutes, a High one alerts Intercept's team on shift, because urgent work can't only wait in a list ([care-coordination.md](care-coordination.md), CCO-002).
5. A concern with no set time is asked about once, when the shift handoff is prepared, so none passes from shift to shift unread.
6. Each answer is in the live feed, with who gave it.

⚠️ **Assumption:** 1 hour and 15 minutes are starting points for the conversation. No source gives a time.

**Based on:** SAFER (something marked for later comes back as new), AACN (closer surveillance), and the Specification's "suggested timeline" (Spec §5.6).  
**To confirm:** both times; whether a recheck can be answered from the numbers alone, or needs a look at the patient on camera.

#### How it ends, and confirming it (CNC-OD-03)

🙋 **Open question:** How a concern is converted to a confirmed clinical event, and which reasons resolve one (CNC-022).  
**Who decides:** Clinical

**Proposed path (recommended):**

1. Resolving a concern asks "What did it turn out to be?", in place of the reasons for a machine's alert:
   - **Confirmed:** it happened.
   - **Treated:** someone acted, and it didn't happen.
   - **Expected for this patient:** there's an explanation.
   - **No longer a concern:** it passed without treatment.
   - **Duplicate:** it's the same as another concern or alert.
2. **Artifact or false alarm** isn't offered, and no reason calls the clinician wrong.
3. **Confirmed** asks what happened, from the hospital's list of events, and when. That's the Specification's conversion: the event keeps a link to the concern, and the concern closes.
4. If an alert fires for the same patient while the concern is open, whoever is watching can link the two. Intercept suggests it and never links them by itself.
5. A note is optional in every case. The concern's words are never edited.

**Based on:** Spec §5.6 (convert to a confirmed clinical event; track each concern to its outcome). Treated, Expected for this patient and Duplicate are the ones any alert has (AMM-007). The standards don't cover the reasons.  
**To confirm:** the list of events, which no document gives: unplanned intubation, cardiac arrest, sepsis and major bleeding are examples to start from; who may confirm one; whether an event lives anywhere besides the concern.

#### Who's watching, and who reviews it (CNC-OD-04)

🙋 **Open question:** Who watches a concern, and whether someone has to review it, and how soon (CNC-001, CNC-020).  
**Who decides:** Clinical, Product

**Proposed path (recommended):**

1. Every open concern names one person: "Watching: Joanna Smith". It's the author from the start.
2. For anyone else, **Acknowledge** reads **I'll watch**. It tells the author they were heard, and makes that clinician the one watching. The author isn't asked to acknowledge their own.
3. A **High** concern also needs an intensivist or an APP to review it. Until then it reads "Waiting for review"; after, "Reviewed by Mark Sullivan, MD · 1:52 AM". If one of them raised it, they choose whether to ask a second clinician.
4. If nobody reviews it in the hospital's time, the author is told, and offered **Escalate** (CNC-OD-05).
5. At the end of the shift, whoever acknowledges the handoff becomes the one watching ([shift-handoff.md](shift-handoff.md), "HND-024 — Who's responsible, and when it changes").
6. Watching covers the concern only. It doesn't change who is responsible for the patient.

ℹ️ A concern still never shows Overdue (CNC-020). The review has a waiting time; the concern itself has no target.

**Based on:** NEWS2 (any concern prompts an urgent review) and TeamSTEPPS (whoever hears a concern says so). That only a High one needs the review, and that an intensivist's own concern doesn't, is this PRD's judgment: NEWS2 makes neither exception.  
**To confirm:** those two exceptions, first of all; the time for a review, with no default until clinicians give one; whether someone can watch patients outside their own list.

#### When it isn't heard, or the patient gets worse (CNC-OD-05)

🙋 **Open question:** What happens when nobody responds to a concern, the patient gets worse, or a second clinician has the same worry (CNC-020).  
**Who decides:** Clinical, Product

**Proposed path (recommended):**

1. **Escalate** stays on the concern for as long as it's open, as today. It goes with the rationale, the category, what to watch for and both sets of values.
2. Intercept offers it, and never sends it, at three moments: a High concern not reviewed in time, a recheck answered **Worse**, and a new Critical or High alert on the same patient.
3. The offer says why: "Nobody has reviewed this in 15 minutes. Escalate it?" It can be dismissed, and comes back only if something changes.
4. When the patient already has an open concern, the form shows it first: "Joanna Smith raised a Neuro concern at 1:40 AM." **Add to it** puts the second clinician's words under the first; **Raise a new one** is for something different.
5. A second clinician adding to it brings the concern back as new for everyone watching the patient. Two people worried separately says more than one.

**Based on:** TeamSTEPPS (voice it at least twice, then take it further). Escalating by the clinician's choice only is ESC-005's rule. Step 4 is this PRD's judgment.  
**To confirm:** the three moments. The 15 minutes are an example, set with CNC-OD-04's time.

#### Who noticed it (CNC-OD-06)

🙋 **Open question:** Whether a concern records who noticed it: the clinician, the bedside nurse, or the patient or family (CNC-010).  
**Who decides:** Clinical, Product, Privacy

**Proposed path (recommended):**

1. The form asks "Who noticed it?": **Me** (default), **Bedside nurse**, or **Patient or family**. One click, and no extra step for most concerns.
2. It shows with the author: "Raised by Joanna Smith, from the bedside nurse".
3. The clinician who raises it is still its author and the one watching. They write down what they were told, in the other person's words when they can.
4. For a family, it records only that it came from them. Names and relationships stay where the family's contacts are.
5. A message or a call from the bedside can start one: the message's "…" offers **Raise concern**, with the text already in the form.
6. Families and the bedside nurse still have no form of their own here. Each hospital's own way of calling for help still applies.

**Based on:** SCCM (the concerns of patients, families and care partners count). Step 5 is this PRD's judgment.  
**To confirm:** whether saying who noticed is useful to clinicians, or one field too many; what may be recorded about a family (Privacy).

#### The values when it was raised (CNC-OD-07)

🙋 **Open question:** Whether a concern keeps the patient's values at the time it was raised (CNC-010).  
**Who decides:** Clinical, Product

**Proposed path (recommended):**

1. Raising a concern keeps the patient's values at that moment, the same ones an escalation sends ([escalation.md](escalation.md), "ESC-012 — The evidence snapshot").
2. The form doesn't show them or ask about them. Nothing is added for the clinician to do.
3. On the concern they read **Values when raised**. At the recheck, the current ones sit beside them.
4. A missing value says so. Normal values are kept too: "the numbers look fine" is often the point of a concern.

**Based on:** AACN (judgment applied to trends), and the snapshot the product already has.  
**To confirm:** Clinical, that they're the right values for a concern too.

#### What's measured (CNC-OD-08)

🙋 **Open question:** What's measured about concerns, and who sees it (CNC-022).  
**Who decides:** Clinical, Product

**Proposed path (recommended):**

1. **From the start:** the time of each step is kept: raised, heard, reviewed, each recheck, escalated and ended, with the reason it ended.
2. **Then, by hospital and category:** how many were followed by a confirmed event, the time from the concern to the event, how many were escalated, and how many were never reviewed or rechecked.
3. A clinician can see how their own concerns turned out. No one is ranked, and a concern that came to nothing isn't counted as an error, so nobody has a reason to keep one to themselves.

**Based on:** Spec §5.6, which asks for how often concerns are followed by events, to support feedback and education; SCCM and AACN (quality improvement, measured outcomes). Not ranking people is this PRD's judgment.  
**To confirm:** who sees what. Clinical Analytics is deferred in this phase (Spec §5.11), so only step 1 is needed now.

#### Telling the bedside (CNC-OD-09)

🙋 **Open question:** Whether the bedside nurse is told about a concern (CNC-020).  
**Who decides:** Clinical, Product

**Proposed path (recommended):**

1. The confirmation, "Concern raised", adds "The bedside nurse doesn't see this", with **Message bedside nurse**.
2. It opens the patient's conversation with a draft: the rationale and what to watch for. The clinician edits it and sends it, or closes it.
3. Nothing goes out by itself, and the concern is raised either way.
4. Once sent, the concern says so: "Bedside nurse told · 1:44 AM".
5. It isn't offered when the concern came from the bedside nurse (CNC-OD-06).

**Based on:** TeamSTEPPS (the whole team on the same page). The bedside nurse is the one person always in the room, and has no Intercept screen.  
**To confirm:** Clinical, whether High ones should always be told to the bedside; whether a message is enough or a call is expected.
