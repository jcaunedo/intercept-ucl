---
requirements: [HO-01, HO-02, HO-03]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 11, 2026
Created by: Julio Caunedo
Last updated: Dec 14, 2026
Latest update: the handoff's unresolved messages link to the new PRD Clinical communication, which proposes what counts as one (COM-033) and who sees a conversation after the shift (COM-035). Why: the communication model has its own PRD.
Recent updates: On Dec 11, 2026, the handoff's open bedside tasks came to link to PRD Shared bedside tasks (BTK-010). Created earlier that day, moving the shift handoff out of PRD Care coordination and defining it in full.
Scope: The shift handoff in Intercept Live's Clinical workspace: the outgoing clinician's handoff, drafted from the shift, reviewed and sent; the incoming clinician receiving and acknowledging it; what moves to their Inbox. Not built beyond the drafts in Ask Intercept Live and the Inbox's Handoff kind.
Purpose: Gives the handoff one home and defines it before it's designed (DU-31), so sending, acknowledging and escalating follow one rule and the open decisions are settled first.
-->

# PRD — Shift handoff

**Product:** Intercept Live — Virtual Care OS  
**Module:** Care Coordination, Communication & Telepresence (Spec §5.3), with Work Management and Inbox's Shift Summary and Handoff (§6.21) and the Provider Desktop's shift lifecycle (§5.1)  
**Location:** the **handoff panel**, opened by the outgoing clinician from the account menu's **Start handoff** and from signing out on shift ([account-menu.md](account-menu.md), "ACM-031 — Start handoff", "ACM-060 — Sign out"), and by the incoming clinician from the **Handoff from {name}** notice at the start of their shift (HND-030)  
**Audience:** Intensivists, APPs and Critical Care RNs, each handing off to the next clinician of the same role  
**Description:** What the outgoing clinician leaves for the next shift, and the incoming clinician's acknowledgment that they have it, so nothing is dropped at shift change.  
**Source:** built today: `src/layouts/intercept-live/sample-data/sample-ask-intercept.ts` (`shiftHandoff`, `handoffFor`: the drafted handoff in Ask Intercept Live), `src/layouts/intercept-live/intercept-live.tsx` (`startHandoff`), `src/layouts/intercept-live/account-dialogs.tsx` (signing out on shift), `src/layouts/intercept-live/inbox/inbox-panel.tsx` (the Handoff kind; its items are sample data in `inbox/sample-data/sample-inbox.ts`). Not built: the handoff panel, sending, receiving and acknowledging  
**Figma:** none yet  
**Status:** Partly built (HND-001); not designed in Figma. Every ⚠️ **Decision needed:** below is listed in §12  
**Last updated:** December 14, 2026

---

## 1. Overview

At shift change, everything the outgoing clinician knows about their patients has to reach the next clinician: who's sickest, what's open, what to watch. Today Intercept does it with a verbal Teams sign-out and a SharePoint document (Spec §3.3), and nothing records that the next clinician got it.

In Intercept Live the handoff **builds itself from the shift** (Scenario 5 step 6: "the 07:00 handoff report builds itself"), the outgoing clinician **reviews it, adds what only they know, and sends it**, and the incoming clinician **acknowledges it**; what's still open then lands in their Inbox. Each step is recorded on the patient.

It follows Care coordination's shared rules ([care-coordination.md](care-coordination.md), §3): Intercept drafts and a clinician decides (CCO-001), urgent work never waits in a list alone (CCO-002), and every step shows on the patient's record (CCO-003).

ℹ️ Related specs: the per-patient I-PASS draft in [chat-composer.md](chat-composer.md) ("CMP-022 — /handoff draft") and [patient-details.md](patient-details.md) ("PDP-110 — Prepare handoff"); Start handoff and signing out on shift in [account-menu.md](account-menu.md); handed-over items in the Inbox in [inbox.md](inbox.md) ("INB-050 — Handoff"); who's on the next shift in [schedule.md](schedule.md); the term in [glossary.md](glossary.md) ("Handoff acknowledgment").

### 1.1 Source documents

1. System Specification (`documents/Intercept Live - Virtual Care OS - System Specifications.md`): §6.21 Work Management and Inbox, "Shift Summary and Handoff" (handoff summaries; the incoming clinician acknowledges explicitly; acknowledged items flow into their inbox; nothing in a handoff is visible to a clinician without access to the patient's record); §5.1 shift lifecycle; §3.3 (today's Teams sign-out and SharePoint document).
2. Requirements specification snapshot (`documents/specs/requirements-specification.md`): HO-01 (the handoff summary), HO-02 (the incoming clinician acknowledges), HO-03 (a note per patient from the outgoing clinician), all Should.
3. Design update spec (`documents/specs/design-update-spec.md`): DU-31 (handoff layout).
4. Demo Use Cases (`documents/scenarios/InterceptLIVE_Demo_Use_Cases.pdf`): Scenario 5 step 6 ("the 07:00 handoff report builds itself"; "Auto-generated shift handoff report", Demo).

### 1.2 Out of scope

| Experience | Where it belongs |
|---|---|
| The per-patient I-PASS draft and its format | [chat-composer.md](chat-composer.md) (CMP-022), [patient-details.md](patient-details.md) (PDP-110, PDP-OD-10) |
| The Inbox's Handoff items once they're there | [inbox.md](inbox.md) ("INB-050 — Handoff") |
| The handoff to the patient's clinic at discharge | [transitions-of-care.md](transitions-of-care.md) |
| A shift swap or give-away | [schedule.md](schedule.md) |
| Per-shift digests and operational rollups (Spec §6.21) | [outcomes-dashboard.md](outcomes-dashboard.md), later |

## 2. Users and use cases

| User | Part they play |
|---|---|
| **The outgoing clinician** (intensivist, APP or Critical Care RN) | Reviews the drafted handoff, adds a note per patient and sends it |
| **The incoming clinician** (the same role on the next shift) | Reads the handoff, asks about it while the outgoing clinician is still on, and acknowledges it; what's left becomes their work |

| ID | Use case | Example |
|---|---|---|
| HND-UC-01 | Hand off the shift | At the end of her day shift, Joanna Smith opens Start handoff: her patients, sickest first, each with what's open. She adds "Family meeting at 10 AM, daughter driving in" to Margaret Hayes and sends it to the night intensivist, James Turner. |
| HND-UC-02 | Inherit the shift | Coming on in the morning, Joanna gets James Turner's night handoff, opens each patient and acknowledges it; "Follow up the 4 PM blood gas" is now in her Inbox. |
| HND-UC-03 | The handoff builds itself | Scenario 5 step 6: after a surge night, the 07:00 handoff already lists what happened to each patient and what's still open. |

## 3. What's built today

### HND-001 — Drafts in Ask Intercept Live

- **Start handoff** (account menu, while on shift) opens Ask Intercept Live asking "/handoff". The answer leads with **Overnight** (each patient's outcomes in the last 12 h), then **Documentation** (the notes AI drafted this shift and the minutes saved), then "**Your handoff:** 9 patients assigned to you, sickest first", each with their open alert or score ([account-menu.md](account-menu.md), "ACM-031 — Start handoff").
- "/handoff Miller" drafts that patient's I-PASS ([chat-composer.md](chat-composer.md), "CMP-022 — /handoff draft"). Drafts say "Review and edit it before you use it; it isn't saved or sent."
- Signing out on shift asks to hand off first ([account-menu.md](account-menu.md), "ACM-060 — Sign out").
- The Inbox has a **Handoff** kind with **Accept**, but its items are sample data: nothing hands them over ([inbox.md](inbox.md), "INB-050 — Handoff").

Missing: a handoff that is sent, received and acknowledged (HO-02), a note per patient (HO-03), and a summary that includes the watchlist and unresolved messages (HO-01).

## 4. What a handoff holds (HO-01)

### HND-010 — One handoff per clinician and shift

One handoff per outgoing clinician and shift. It lists their patients, sickest first (the triage order), and for each:

| Part | From |
|---|---|
| Open alerts, by severity | Clinical Alerting |
| Watchlist and Clinician Intuition Alerts raised this shift | Clinical Alerting (Spec §5.6) |
| Sepsis bundles and protocol checks in progress | Virtual Sepsis, the care plan's pathways |
| Open actions and bedside tasks, overdue first | The care plan's actions ([care-plan.md](care-plan.md), "CPL-025 — Actions"), the bedside tasks ([bedside-tasks.md](bedside-tasks.md), "BTK-010 — What a task holds") |
| Unresolved messages | Messages; what counts as unresolved: [clinical-communication.md](clinical-communication.md) (COM-033) |
| The I-PASS draft | CMP-022, in the format PDP-OD-10 settles |
| What happened this shift | The shift's outcomes, as Start handoff's **Overnight** lists them (HND-001) |
| The outgoing clinician's note | HND-021 |

It's built from the live state when the outgoing clinician opens it, not from the chart alone, and it keeps updating until they send it. A patient admitted to them during the shift is in it; a patient discharged or transferred out isn't, but shows under **Left this shift**, one line each ("Linda Shaw · transferred to Front Range at 4:38 AM"), so the next clinician knows where they went.

### HND-011 — Only what the incoming clinician may see

The incoming clinician sees only patients whose record they can open (Spec §6.21, "Governance"). A patient they can't open stays with the outgoing clinician's handoff and is flagged to them before sending: "Ava Brooks can't open Dale Reynolds's record. Hand him to someone who can." (HND-022).

## 5. Sending the handoff (HO-03)

### HND-020 — The handoff panel

The handoff opens in a panel over the current page, the same panel for the outgoing and the incoming clinician. From top to bottom:

1. **Header:** "Handoff to {name}" (outgoing) or "Handoff from {name}" (incoming), the shift ("Day shift, Dec 11 · ends 7 PM") and the number of patients.
2. **Left this shift** (HND-010), when any patient did.
3. **The patients**, sickest first, each a row that opens to its parts (HND-010). A patient's row shows its open alert's severity and the number of open items, so the list scans without opening each.
4. **The action:** Send handoff (outgoing) or Acknowledge handoff (incoming).

⚠️ **Decision needed (HND-OD-01):** DU-31 asks for a handoff layout; the Design Status counts it "Done differently" as the drafted answer in Ask Intercept Live. A chat answer can't hold a note per patient or an acknowledgment, because it isn't saved or sent. Recommended: this panel, built from the same draft. Ask Intercept Live keeps drafting one patient's I-PASS ("/handoff Miller"), and its Start handoff answer gains **Review handoff**, which opens the panel.

### HND-021 — Reviewing

For each patient the outgoing clinician can:

- Set the illness severity, which the draft leaves for them (CMP-022).
- Add a note for the next shift, e.g. "Family meeting at 10 AM, daughter driving in".
- Edit the draft's lines.

Opening a patient's page from the panel keeps the handoff open behind it, and the patient page's **Prepare handoff** edits that patient's part of it ([patient-details.md](patient-details.md), "PDP-110 — Prepare handoff").

### HND-022 — Sending, and to whom

**Send handoff** sends it to the incoming clinician and says so: "Handoff sent to {name}". Until it's sent, nothing leaves the outgoing clinician (CCO-001).

The panel's header names who receives it: by default the clinician of the same role on the next shift for the same hospitals, from the schedule ([schedule.md](schedule.md)), which the outgoing clinician can change before sending. With nobody scheduled, the header says "No one on the next shift yet" and asks them to pick someone.

⚠️ **Decision needed (HND-OD-03):** one named clinician, or the next shift's clinician for the same hospitals. Recommended: as above, the scheduled clinician, changeable.

After sending, the outgoing clinician can still add a note until the incoming clinician acknowledges; the note reaches them marked "Added after sending".

### HND-023 — Signing out without sending

Signing out on shift asks to hand off first (ACM-060). **Sign out anyway** leaves the handoff unsent; it isn't lost: it's sent as it stands at the shift's end, marked "Not reviewed by {name}", so the next clinician isn't left with nothing.

⚠️ **Assumption:** an unreviewed handoff goes out at the shift's end rather than staying a draft nobody sees. Also in §12 (HND-OD-06).

## 6. Receiving and acknowledging (HO-02)

### HND-030 — The notice

When their shift starts, or as soon as the handoff is sent if they're already on, the incoming clinician gets a notice: "Handoff from James Turner · 12 patients", with **Review handoff**, which opens the panel (HND-020). The handoff also waits at the top of their Inbox until it's acknowledged ([inbox.md](inbox.md)).

### HND-031 — Acknowledging

**Acknowledge handoff** sits at the panel's end. Until each patient's row has been opened, it's disabled, with "Open each patient to acknowledge (3 of 12 opened)". Acknowledging:

- Records that they have it (CCO-003), and tells the outgoing clinician: "James Turner acknowledged your handoff · 7:12 AM".
- Moves each open item into their Inbox's To do as a **Handoff** item naming who handed it over ([inbox.md](inbox.md), "INB-050 — Handoff").

⚠️ **Decision needed (HND-OD-04):** acknowledge the whole handoff once, or each patient. Recommended: once, for the whole handoff, after every patient has been opened, as Spec §6.21 says "the incoming clinician acknowledges the handoff explicitly". Opening each patient is what makes the acknowledgment mean something.

### HND-032 — Asking the outgoing clinician

While the outgoing clinician is still signed in, each patient's row has **Ask {first name}**, which opens Messages' New message to them about that patient ([messages.md](messages.md)). Once they've signed out, it isn't shown.

### HND-033 — Nobody acknowledges

A handoff not acknowledged in time can't only wait in a list (CCO-002). ⚠️ **Decision needed (HND-OD-05):** after how long, and who is alerted. Recommended: 30 minutes after the incoming clinician's shift starts, an alert to them and to the outgoing clinician if still on; who it goes to after that is the clinical team's call.

## 7. Who can do what

Requirements §4 is the baseline. Each role hands off to the next clinician of the same role: the Critical Care RN to the next Critical Care RN, as the intensivist to the next intensivist.

| Capability | Intensivist | APP | Critical Care RN |
|---|---|---|---|
| Send their handoff, add notes | ✓ | ✓ | ✓ |
| Change who receives it | ✓ | ✓ | ✓ |
| Acknowledge a handoff sent to them | ✓ | ✓ | ✓ |
| See a patient in a handoff whose record they can't open | — | — | — |

## 8. States

| State | What shows | What the clinician can do |
|---|---|---|
| **Draft** | Only the outgoing clinician sees it; it keeps updating from the shift | Review, add notes, Send handoff |
| **Sent** | "Handoff sent to {name}" for the outgoing clinician; the notice for the incoming one | Outgoing: add a note. Incoming: Review handoff |
| **Sent unreviewed** | "Not reviewed by {name}" in its header (HND-023) | Incoming: Review handoff |
| **Acknowledged** | "Acknowledged by {name} · time" for both; items in the incoming clinician's Inbox | Read it |
| **Not acknowledged in time** | An alert (HND-033) | Review handoff |
| **No recipient** | "No one on the next shift yet" (HND-022) | Pick someone |
| **No patients** | "No patients to hand off" | Close |

## 9. Accessibility

- The handoff sent, acknowledged and not acknowledged in time are announced as status messages.
- Opening the panel moves focus to its heading; acknowledging returns focus to where the notice was.
- Each patient's row is a button with `aria-expanded`, named by the patient and their open items ("Margaret Hayes, critical alert, 3 open items").
- Each note field is labeled with the patient's name: "Note for the next shift, Margaret Hayes".
- The disabled Acknowledge handoff says why in text ("Open each patient to acknowledge (3 of 12 opened)"), not only by being dimmed.

## 10. Acceptance criteria

| ID | Criterion | Today |
|---|---|---|
| HND-AC-01 | Start handoff opens the clinician's handoff: their patients, sickest first, each with open alerts, watchlist, bundles in progress, open tasks and unresolved messages (HND-010) | ⚠️ Partly: the Ask answer lists patients and their open alert or score |
| HND-AC-02 | The outgoing clinician adds a note to a patient and sends the handoff; "Handoff sent to {name}" shows, and nothing reaches the incoming clinician before (HND-022) | ⚠️ Not built |
| HND-AC-03 | The incoming clinician gets "Handoff from {name} · n patients", opens it and acknowledges it; each open item is a Handoff item in their Inbox naming who handed it over, and the outgoing clinician is told (HND-030, HND-031) | ⚠️ Not built |
| HND-AC-04 | A patient the incoming clinician can't open doesn't show in the handoff they receive, and the outgoing clinician is told before sending (HND-011) | ⚠️ Not built |
| HND-AC-05 | Acknowledge handoff stays disabled, saying how many patients are opened, until each one has been (HND-031) | ⚠️ Not built |
| HND-AC-06 | A patient transferred out during the shift shows under Left this shift, with where and when, not among the patients (HND-010) | ⚠️ Not built |
| HND-AC-07 | Signing out without sending sends the handoff at the shift's end, marked "Not reviewed by {name}" (HND-023) | ⚠️ Not built |
| HND-AC-08 | The handoff sent and acknowledged show in each patient's Live feed with who and when (CCO-003) | ⚠️ Not built |

## 11. Dependencies

| Depends on | For |
|---|---|
| [inbox.md](inbox.md) | Where acknowledged items land (INB-050) |
| [account-menu.md](account-menu.md) | Start handoff and signing out on shift (ACM-031, ACM-060) |
| [chat-composer.md](chat-composer.md), [patient-details.md](patient-details.md) | The per-patient I-PASS draft (CMP-022, PDP-110) and its format (PDP-OD-10) |
| [schedule.md](schedule.md), [care-team.md](care-team.md) | Who is on the next shift (HND-022) |
| [care-plan.md](care-plan.md), [bedside-tasks.md](bedside-tasks.md) | Open actions and bedside tasks (CPL-025, BTK-010) |
| Clinical Alerting (Spec §5.6) | The alert for a handoff nobody acknowledges (HND-033) |

## 12. Open decisions

| ID | Question | Who | Recommendation |
|---|---|---|---|
| HND-OD-01 | 🙋 Where the handoff lives: its own panel (DU-31) or the drafted answer in Ask Intercept Live (counted "Done differently") | Intercept, Product | The handoff panel, with Ask keeping the per-patient draft (HND-020) |
| HND-OD-02 | 🙋 The handoff format: I-PASS or Intercept's current sign-out | Clinical | PDP-OD-10; I-PASS until decided |
| HND-OD-03 | 🙋 Who receives a handoff: one named clinician, or the next shift's clinician for the same hospitals | Product, Clinical | The next shift's clinician of the same role for the same hospitals, from the schedule, changeable before sending (HND-022) |
| HND-OD-04 | 🙋 Acknowledge the whole handoff, or each patient | Clinical | The whole handoff, once each patient has been opened (HND-031) |
| HND-OD-05 | 🙋 When an unacknowledged handoff alerts, and whom | Clinical | 30 min after the shift starts, to both clinicians; who next is Clinical's call (HND-033) |
| HND-OD-06 | ⚠️ **Assumption:** a handoff left unsent at sign-out goes out at the shift's end, marked unreviewed (HND-023) | Clinical, Product | Confirm |
| HND-OD-07 | 🙋 The `HND-` prefix for this PRD's IDs (`HO-` is Cowork's) | Team | Keep `HND-` |
