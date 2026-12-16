---
requirements: [CC-09]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 11, 2026
Created by: Julio Caunedo
Last updated: Dec 16, 2026
Latest update: the shift handoff is built in the prototype, with each one sent and acknowledged in the patient's Live feed (CCO-003, CCO-AC-12); what's left of it is the alert when nobody acknowledges it (PRD Shift handoff HND-033).
Recent updates: On Dec 14, 2026, the overview came to link to the new PRD Clinical communication for the messaging model, and CCO-001 to list a message Intercept drafts among the things only a clinician sends (COM-052). On Dec 11, the three parts moved to PRDs of their own; this one kept the rules they share.
Scope: The rules Care Coordination's three parts share in Intercept Live's Clinical workspace (Intercept drafts, a clinician decides; urgent work never waits in a list; each step is on the patient's record), with a link to each part's PRD: the shift handoff (shift-handoff.md, DU-31), the shared bedside tasks with the bedside nurse's phone view (bedside-tasks.md, DU-25) and the family update (family-update.md, DU-26).
Purpose: Defines these parts before they're built, so the handoff, the tasks and the family update follow one rule (Intercept drafts, a clinician decides) and the open decisions are settled before design.
-->

# PRD — Care coordination

**Product:** Intercept Live — Virtual Care OS  
**Module:** Care Coordination, Communication & Telepresence (Spec §5.3), with Work Management and Inbox's Shift Summary and Handoff (§6.21)  
**Location:** each part's own PRD: the shift handoff in [shift-handoff.md](shift-handoff.md), the shared bedside tasks and the bedside nurse's phone view in [bedside-tasks.md](bedside-tasks.md), the family update in [family-update.md](family-update.md)  
**Audience:** Intensivists, APPs and Critical Care RNs. The bedside nurse and the family take part with no Intercept Live screen of their own  
**Description:** How the hub and the people around a patient stay in step: the next clinician inherits the shift, the bedside and the hub work from one task list, and the family hears from the team.  
**Source:** none of its own: each part's sources are in its PRD  
**Figma:** none yet  
**Status:** The shared rules for three parts, each with its own PRD; not designed in Figma  
**Last updated:** December 16, 2026

---

## 1. Overview

A patient in Intercept Live is looked after by people who never share a room: the clinician at the hub, the next clinician who takes over at shift change, the bedside nurse at the hospital, and the patient's family. Care Coordination is how they stay in step. The spec's core is unified messaging: its model in [clinical-communication.md](clinical-communication.md), its screens in [messages.md](messages.md). This PRD covers the three parts still missing:

- **Shift handoff:** what the outgoing clinician leaves, and the incoming clinician acknowledging it, so nothing is dropped at shift change. Its own PRD: [shift-handoff.md](shift-handoff.md).
- **Shared bedside tasks:** the checks an order or protocol asks of the bedside nurse, one list seen by the bedside and the hub, with overdue checks nudging both. Its own PRD, with the bedside nurse's phone view: [bedside-tasks.md](bedside-tasks.md).
- **Family update:** a plain-language update to the patient's designated contact, drafted by Intercept and sent only once a clinician accepts it.

They share one rule (CCO-001): Intercept drafts, a clinician decides, and nothing reaches another person on its own.

ℹ️ Related specs: an action's model and statuses are in [care-plan.md](care-plan.md) ("CPL-025 — Actions"); handed-over items in the Inbox in [inbox.md](inbox.md) ("INB-050 — Handoff"); Start handoff and signing out on shift in [account-menu.md](account-menu.md); the per-patient I-PASS draft in [chat-composer.md](chat-composer.md) ("CMP-022 — /handoff draft") and [patient-details.md](patient-details.md) ("PDP-110 — Prepare handoff"); messages with the bedside in [messages.md](messages.md); a family member in a specialist consult in [specialty-care-access.md](specialty-care-access.md) (SCA-044).

### 1.1 Source documents

1. System Specification (`documents/Intercept Live - Virtual Care OS - System Specifications.md`): §5.3 Care Coordination, Communication & Telepresence; §6.21 Work Management and Inbox, "Shift Summary and Handoff" (handoff summaries; the incoming clinician acknowledges explicitly; acknowledged items flow into their inbox; nothing in a handoff is visible to a clinician without access to the patient's record); §3.3 (today's Teams sign-out and SharePoint document).
2. Requirements specification snapshot (`documents/specs/requirements-specification.md`): CC-06, CC-07, CC-08 (Should, only if chosen for a scenario, D-12), CC-09 (Nice), HO-01 to HO-03 (Should).
3. Design update spec (`documents/specs/design-update-spec.md`): DU-25 (shared task list and bedside nurse phone view), DU-26 (family update; the family's phone screen can be a mock), DU-31 (handoff layout).
4. Demo Use Cases (`documents/scenarios/InterceptLIVE_Demo_Use_Cases.pdf`): Scenario 3 step 5 (line-site checks built into the RN task list; "RN task list generated from intensivist orders", Demo), Scenario 4 step 3 (a check 10 minutes overdue alerts the bedside RN and the hub tele-RN), Scenario 5 step 6 ("the 07:00 handoff report builds itself"; "Auto-generated shift handoff report", Demo).

### 1.2 What's in this PRD

| Part | Requirements | Today |
|---|---|---|
| **Shift handoff** | HO-01, HO-02, HO-03; DU-31 | ✅ Built in the prototype, except the alert when nobody acknowledges it (HND-033); its own PRD, [shift-handoff.md](shift-handoff.md) |
| **Shared bedside tasks** and the **bedside nurse phone view** | CC-06, CC-07; DU-25 | ⚠️ Partly built; its own PRD, [bedside-tasks.md](bedside-tasks.md) |
| **Family update** | CC-08, CC-09; DU-26 | ⚠️ Not built; its own PRD, [family-update.md](family-update.md) |

### 1.3 Out of scope

| Experience | Where it belongs |
|---|---|
| Messages with the bedside nurse and the hospital's team | [messages.md](messages.md) |
| The handoff to the patient's clinic at discharge | [transitions-of-care.md](transitions-of-care.md) |
| A family member invited into a specialist consult | [specialty-care-access.md](specialty-care-access.md) (SCA-044) |
| Per-shift digests and operational rollups (Spec §6.21) | [outcomes-dashboard.md](outcomes-dashboard.md), later |
| The action model (statuses, assignment, Inbox sync) | [care-plan.md](care-plan.md) ("CPL-025 — Actions") |
| Group threads with the hospitalist and residents | [messages.md](messages.md) (MSG-018), later |

## 2. Users and use cases

| User | Part they play |
|---|---|
| **The outgoing and incoming clinicians** (intensivist, APP or Critical Care RN) | Hand off and inherit the shift ([shift-handoff.md](shift-handoff.md)) |
| **The Critical Care RN and the bedside nurse** | Share the bedside tasks ([bedside-tasks.md](bedside-tasks.md)) |
| **The family** | Counterparty, no account: gets the update by a secure link on their phone ([family-update.md](family-update.md), "FAM-041 — Delivery") |

| ID | Use case | Example |
|---|---|---|
| CCO-UC-06 | Update the family | Margaret's daughter asks how her mother's night went. Intercept drafts a plain-language reply; the intensivist changes one line and sends it ([family-update.md](family-update.md), FAM-UC-02). |

## 3. Rules every part follows

### CCO-001 — Intercept drafts, a clinician decides

Nothing in this PRD reaches another person on its own:

- A handoff goes to the next clinician only when the outgoing clinician sends it ([shift-handoff.md](shift-handoff.md), "HND-022 — Sending, and to whom").
- A family update goes out only when a clinician sends it, as drafted or edited ([family-update.md](family-update.md), "FAM-001 — A clinician sends it, or nothing goes").
- A task an agent creates comes from an order or protocol a clinician accepted ([bedside-tasks.md](bedside-tasks.md), "BTK-020 — From an order or protocol").
- A message Intercept drafts goes to the hospital's team only when the clinician sends it ([clinical-communication.md](clinical-communication.md), "COM-052 — The clinician sends, or nothing goes").

This is the product's rule for every draft (order recommendations in [patient-details-orders.md](patient-details-orders.md), "PDR-061 — Order recommendations"; drafts in Ask Intercept Live in [chat-composer.md](chat-composer.md)). It holds because each of these speaks for the clinician to someone who will act on it.

### CCO-002 — Urgent work never depends on this alone

An overdue bedside task and an unacknowledged handoff escalate through Clinical Alerting (Spec §5.6), not only through a list or the Inbox. This follows the care plan's rule that urgent actions follow the escalation protocols ([care-plan.md](care-plan.md), "CPL-025 — Actions").

### CCO-003 — It's on the patient's record

Each handoff sent and acknowledged, each task done or cancelled, and each family update sent or declined shows as a line in the patient's Live feed, with who and when (CC-09), as the specialist consult's lines do ([specialty-care-access.md](specialty-care-access.md), SCA-064). ⚠️ **Assumption:** the Live feed is the per-patient audit trail CC-09 asks for; a separate communication log isn't needed in the prototype.

## 4. Shift handoff (HO-01 to HO-03, DU-31)

ℹ️ The shift handoff has its own PRD: [shift-handoff.md](shift-handoff.md). What was CCO-010 to CCO-014 is there: what's built, what a handoff holds, sending it, acknowledging it, and where it lives. It follows this PRD's shared rules (CCO-001 to CCO-003).

## 5. Shared bedside tasks and the bedside nurse's phone view (CC-06, CC-07, DU-25)

ℹ️ The shared bedside tasks and the bedside nurse's phone view have their own PRD: [bedside-tasks.md](bedside-tasks.md). What was CCO-020 to CCO-025 and CCO-030 is there: what's built, a task and its statuses, where tasks come from, one status for both sides, overdue and nudges, where the hub sees them, and the phone. It follows this PRD's shared rules (CCO-001 to CCO-003).

## 6. Family update (CC-08, DU-26)

ℹ️ The family update has its own PRD: [family-update.md](family-update.md). What was CCO-040 to CCO-044 is there: what's built, the two ways in, the draft, sending, the video invite and whether it's in this phase. It follows this PRD's shared rules (CCO-001, CCO-003).

## 7. Who can do what

Each part's PRD says who can do what: [shift-handoff.md](shift-handoff.md), [bedside-tasks.md](bedside-tasks.md), [family-update.md](family-update.md).

## 8. States

Each part's states are in its PRD.

## 9. Accessibility

- Each part's PRD says what's announced; the shared rule: a step that reaches another person (a handoff sent, a task done at the bedside, a family update sent) is announced as a status message.

## 10. Acceptance criteria

| ID | Criterion | Today |
|---|---|---|
| CCO-AC-12 | Each handoff sent and acknowledged, task done and family update sent shows in the patient's Live feed with who and when (CCO-003) | ⚠️ Partly: a handoff (sent, acknowledged) and a family update do |

ℹ️ CCO-AC-05 to CCO-AC-09 (the bedside tasks) moved to [bedside-tasks.md](bedside-tasks.md) as BTK-AC-01 to BTK-AC-05. CCO-AC-01 to CCO-AC-04 (the handoff) moved to [shift-handoff.md](shift-handoff.md) as HND-AC-01 to HND-AC-04. CCO-AC-10 and CCO-AC-11 (the family update) moved to [family-update.md](family-update.md) as FAM-AC-01 and FAM-AC-04.

## 11. Dependencies

| Depends on | For |
|---|---|
| [bedside-tasks.md](bedside-tasks.md) | The shared bedside tasks and the phone view, which follow this PRD's shared rules |
| [shift-handoff.md](shift-handoff.md) | The shift handoff, which follows this PRD's shared rules |
| Clinical Alerting (Spec §5.6) | The alerts for overdue tasks and unacknowledged handoffs (CCO-002) |

## 12. Open decisions

| ID | Question | Who | Recommendation |
|---|---|---|---|
| CCO-OD-13 | 🙋 The `CCO-` prefix for this PRD's IDs (`CC-` is Cowork's) | Team | Keep `CCO-` |

ℹ️ CCO-OD-06 to CCO-OD-09 (the bedside tasks) moved to [bedside-tasks.md](bedside-tasks.md) as BTK-OD-01 to BTK-OD-04. CCO-OD-01 to CCO-OD-05 (the handoff) moved to [shift-handoff.md](shift-handoff.md) as HND-OD-01 to HND-OD-05. CCO-OD-10 to CCO-OD-12 (the family update) moved to [family-update.md](family-update.md) as FAM-OD-01 to FAM-OD-03.

## 13. Build order (proposed)

ℹ️ A suggested order, smallest step first; nothing here is decided.

1. **Handoff:** built ([shift-handoff.md](shift-handoff.md)); left: the alert when nobody acknowledges it (HND-033), once Clinical decides when and whom.
2. **Bedside tasks:** the list on the patient's page in one set of words, then the phone mock and the overdue nudge ([bedside-tasks.md](bedside-tasks.md)).
3. **Family update:** only if FAM-OD-01 says yes ([family-update.md](family-update.md)).
