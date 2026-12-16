---
requirements: [HO-01, HO-02, HO-03]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 11, 2026
Created by: Julio Caunedo
Last updated: Dec 16, 2026
Latest update: the handoff page is built and its open points are settled: a full page with no Sidebar (HND-012), the outgoing clinician responsible until it's acknowledged (HND-024), each patient to whoever takes them (HND-025), what's new since it was sent (HND-034) and the receiver's own summary (HND-035). It's also the start-of-shift briefing, and **Start handoff** is in the app header as well as the account menu. Start handoff and Review handoff open it in a window of its own, so the app stays up beside it (HND-013); alert toasts don't show over it, and it has its own address (HND-012). Why: handing off concludes the shift, so it should look and behave differently from clinical work in progress, and one page for both sides keeps them reading the same thing.
Recent updates: On Dec 14, 2026, the handoff's unresolved messages linked to the new PRD Clinical communication (COM-033, COM-035). On Dec 11, the PRD was created, moving the shift handoff out of PRD Care coordination and defining it in full, and its open bedside tasks came to link to PRD Shared bedside tasks (BTK-010).
Scope: The shift handoff in Intercept Live's Clinical workspace: the outgoing clinician's handoff, drafted from the shift, reviewed and sent; the incoming clinician receiving and acknowledging it; what moves to their Inbox. Built in the prototype, except the alert for a handoff nobody acknowledges (HND-033).
Purpose: Gives the handoff one home and defines it (DU-31), so sending, acknowledging and escalating follow one rule and the open decisions are settled first.
-->

# PRD — Shift handoff

**Product:** Intercept Live — Virtual Care OS  
**Module:** Care Coordination, Communication & Telepresence (Spec §5.3), with Work Management and Inbox's Shift Summary and Handoff (§6.21) and the Provider Desktop's shift lifecycle (§5.1)  
**Location:** the **handoff page**, a full page opened by the outgoing clinician, in a window of its own (HND-013), from **Start handoff**, in the app header ([app-header.md](app-header.md), "HDR-002 — Start handoff") and in the account menu, and from signing out on shift ([account-menu.md](account-menu.md), "ACM-031 — Start handoff", "ACM-060 — Sign out"), and by the incoming clinician, in a window of its own too, from the **Handoff from {name}** notice at the start of their shift and from their Inbox (HND-030)  
**Audience:** Intensivists, APPs and Critical Care RNs, each handing off to the next clinician of the same role  
**Description:** What the outgoing clinician leaves for the next shift, and the incoming clinician's acknowledgment that they have it, so nothing is dropped at shift change.  
**Source:** `src/layouts/intercept-live/shift-handoff/` (`shift-handoff.tsx`: the page; `shift-handoff-data.ts`: what a handoff holds, from the live data; `shift-handoff-store.ts`: each clinician's handoff, sent, opened and acknowledged; `handoff-window.ts`: the handoff's window; `handoff-notices.tsx`: the notices), `src/layouts/intercept-live/intercept-live.tsx` (opens it), `src/layouts/intercept-live/account-dialogs.tsx` (signing out on shift), `src/layouts/intercept-live/inbox/handoff-inbox-items.ts` (handed-over items in the Inbox). In Storybook: Layouts/Intercept Live/Shift handoff  
**Figma:** none yet  
**Status:** Built in the prototype, except HND-033; not designed in Figma. Every open decision below is listed in §12  
**Last updated:** December 16, 2026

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
| HND-UC-01 | Hand off the shift | At the end of her day shift, Joanna Smith opens Start handoff: her patients, sickest first, each with what's open. She adds "Family meeting at 10 AM, daughter driving in" to Margaret Hayes and sends it to the night intensivist, Mark Sullivan. |
| HND-UC-02 | Inherit the shift | Coming on at 8 PM, Mark Sullivan gets Joanna's handoff, opens each patient, writes who they'll see first and acknowledges it; what's still open is now in their Inbox. |
| HND-UC-03 | The handoff builds itself | Scenario 5 step 6: after a surge night, the 07:00 handoff already lists what happened to each patient and what's still open. |

## 3. What's built

### HND-001 — The page, and the drafts in Ask Intercept Live

- **Start handoff** (app header and account menu, while on shift) ~~opens Ask Intercept Live asking "/handoff"~~ opens the handoff page ([account-menu.md](account-menu.md), "ACM-031 — Start handoff"). ✅ **Resolved:** it never opens Ask Intercept Live: the handoff has its own page, and a chat answer reads as one more question, not as the end of the shift.
- Ask Intercept Live still answers "/handoff" with the clinician's patients, sickest first, led by **Overnight** (each patient's outcomes in the last 12 h) and **Documentation** (the notes AI drafted this shift and the minutes saved). Its **Open handoff** opens the page.
- "/handoff Miller" drafts that patient's I-PASS ([chat-composer.md](chat-composer.md), "CMP-022 — /handoff draft").
- Signing out on shift asks to hand off first ([account-menu.md](account-menu.md), "ACM-060 — Sign out").
- ⚠️ **Gap:** in the prototype a handoff lasts until the page is reloaded, the patients don't change hands after it's acknowledged (My patients stays as it was), and the page's Overnight and Documentation summaries are only in Ask's answer.

## 4. What a handoff holds (HO-01)

### HND-010 — One handoff per clinician and shift

One handoff per outgoing clinician and shift. It lists their patients, sickest first, and for each the parts below. The order is the triage order while it's drafted; once sent, the severity the outgoing clinician set comes first: Unstable at the top, Stable at the end.

| Part | From |
|---|---|
| Open alerts, by severity | Clinical Alerting |
| Watchlist and Clinician Intuition Alerts raised this shift | Clinical Alerting (Spec §5.6) |
| Sepsis bundles and protocol checks in progress | Virtual Sepsis, the care plan's pathways |
| Pending results, orders to decide | The patient's labs, cultures and order recommendations |
| Open actions and bedside tasks, overdue first | The care plan's actions ([care-plan.md](care-plan.md), "CPL-025 — Actions"), the bedside tasks ([bedside-tasks.md](bedside-tasks.md), "BTK-010 — What a task holds") |
| Unresolved messages | Messages; what counts as unresolved: [clinical-communication.md](clinical-communication.md) (COM-033) |
| The I-PASS draft | CMP-022, in the format PDP-OD-10 settles |
| What happened this shift | The shift's outcomes, as Start handoff's **Overnight** lists them (HND-001) |
| The outgoing clinician's note | HND-021 |

It's built from the live state when the outgoing clinician opens it, not from the chart alone, and it keeps updating until they send it. A patient admitted to them during the shift is in it; a patient discharged or transferred out isn't, but shows under **Left this shift**, one line each ("Linda Shaw · transferred to Front Range at 4:38 AM"), so the next clinician knows where they went.

✅ **Resolved:** each patient reads in the same five parts, I-PASS's without naming it on screen: how sick they are, a summary, what's still open, what to watch, and what happened this shift. The format stays Clinical's call (HND-OD-02).

⚠️ **Gap:** "unresolved message" is an unread one in the prototype; COM-033's fuller definition isn't applied.

### HND-011 — Only what the incoming clinician may see

The incoming clinician sees only patients whose record they can open (Spec §6.21, "Governance"). A patient they can't open stays with the outgoing clinician's handoff and is flagged to them before sending: "Nathan Cooper can't open Keith Norman's record. Change who they go to before you send." Send handoff waits until every patient goes to someone who can open them (HND-025).

## 5. Sending the handoff (HO-03)

### HND-020 — The handoff page

The handoff opens as a full page, ~~in a panel over the current page,~~ the same page for the outgoing and the incoming clinician. What it holds, in order:

1. **Header:** "Handoff to {name}" (outgoing) or "Handoff from {name}" (incoming), the shift ("Day shift, Wed, Dec 16 · ends 8:00 PM"), the number of patients and, for the outgoing clinician, who it goes to.
2. **Left this shift** (HND-010), when any patient did.
3. **The patients**, sickest first, each a row that opens to its parts (HND-010). A patient's row shows its open alert's severity and the number of open items, so the list scans without opening each.
4. **The action:** Send handoff (outgoing) or Acknowledge handoff (incoming), ~~at the page's end~~ in the page's own header, which stays in view, beside how far along it is ("3 of 8 reviewed", "3 of 8 opened"). ✅ **Resolved:** in the header, so it's in reach from any patient.

✅ **Resolved:** the handoff is a full page, not a side panel, a modal or the drafted answer in Ask Intercept Live. Handing off is the conclusion of the shift, not one more clinical interaction, so it looks and behaves differently from the panels clinicians work in. It also has what a chat answer can't hold: a note per patient, sending and an acknowledgment. Ask Intercept Live keeps drafting one patient's I-PASS ("/handoff Miller"), and its "/handoff" answer has **Open handoff**, which opens the page.

✅ **Resolved:** the incoming clinician reads and acknowledges the handoff on the same full page.

### HND-012 — The page's frame

✅ **Resolved:** the page stands apart from the workspace. It has no Sidebar, hospital bar or app header; a simple header of its own has a way out: **Close** in its own window (HND-013), or the page it goes back to ("← Monitoring") when it opens in place. Leaving keeps the handoff as it was. ~~Alert toasts still show over it, every severity, since the clinician is on shift until it ends.~~

✅ **Resolved:** no toast shows over the page, so nothing interrupts the handoff. Alert toasts wait, silent, as on a patient's page, and come back when the clinician leaves it. With the handoff in its own window, they keep showing in the app's (HND-013). A hospital's incoming video consult call is the one exception, as everywhere in the app: it rings until it's answered or declined.

- ⚠️ **Risk (AL-02):** a new Critical alert doesn't interrupt the handoff either: it shows in the app's window, which may be behind this one, or waits until they leave when the page is open in place. Whether a Critical should come through is the same open decision for both.
- The page has its own address, so a reload or a shared link opens it: `?page=handoff`, plus `back` with the page under it when it isn't the default one. A handoff someone received adds `from`, who sent it. In the prototype it isn't kept through a reload of the app, so its link then opens the clinician's own.

- A patient opened from it shows their page, with "Handoff" in the breadcrumb; Back returns to the same patient in the handoff.
- Only one patient is open at a time; **Next patient** moves to the one after.

✅ **Resolved:** this page is also the start-of-shift briefing. The separate briefing over Monitoring that PRD Sidebar described is dropped ([sidebar.md](sidebar.md), "NAV-070 — Not in the Sidebar"): the incoming clinician would have read the same patients twice.

### HND-013 — A window of its own

✅ **Resolved:** **Start handoff** opens the page in a window of its own, and the app stays where it was. Every Start handoff does the same: the app header's, the account menu's, the one offered when signing out, and **Open handoff** in a notice or in Ask Intercept Live's "/handoff" answer.

✅ **Resolved:** **Review handoff** does the same for the incoming clinician, from the notice and from the Inbox, so both sides open the handoff the same way.

- One window per handoff: the clinician's own, and each one they received. Pressing the same button again brings its window to the front, as it was left.
- **Ask {first name}** (HND-032) opens the message in the app's window; the handoff stays up in its own.
- Acknowledging closes the window, and the app says so: "You have Joanna Smith's 8 patients", "What's still open is in your Inbox." The app stays on the page it was on.
- The windows stay in step: the patients as they change, the draft, what's sent and who acknowledged it.
- **Close**, in the page's header, closes the window. The draft is kept, and Start handoff opens it again.
- Signing out in any window signs out of all of them, and closes the handoff's.
- It opens in the app's theme, light or dark.
- When the browser blocks the window, the page opens in place of the app, with the way back in its header (HND-012).

⚠️ **Gap:** in the prototype a patient opened from the handoff's window shows their record as the prototype starts, without what a scenario changed in the app's window, and reloading the app's window breaks the link between them.

### HND-021 — Reviewing

For each patient the outgoing clinician can:

- Set the illness severity, which the draft leaves for them (CMP-022): **Unstable** (needs someone now), **Watcher** (could get worse this shift) or **Stable** (nothing expected). Setting it is what marks the patient reviewed.
- Add a note for the next shift, e.g. "Family meeting at 10 AM, daughter driving in".
- Edit the draft's summary and what to watch. What's still open and what happened this shift come from the record and aren't edited here.

Opening a patient's page from the handoff keeps the handoff as it was (HND-012). ⚠️ **Gap:** the patient page's **Prepare handoff** should edit that patient's part of it ([patient-details.md](patient-details.md), "PDP-110 — Prepare handoff"); today it drafts in Ask Intercept Live, apart from the page.

### HND-022 — Sending, and to whom

**Send handoff** sends it to the incoming clinician and says so: "Handoff sent to {name}". Until it's sent, nothing leaves the outgoing clinician (CCO-001). With patients not reviewed yet, it asks first, naming them: "2 patients aren't reviewed yet", with **Keep reviewing** and **Send anyway**; those go as Intercept drafted them, marked **Not reviewed**.

The page's header names who receives it: by default the clinician of the same role on the next shift for the same hospitals, from the schedule ([schedule.md](schedule.md)), which the outgoing clinician can change before sending. With nobody scheduled, the header says "No one on the next shift yet" and asks them to pick someone.

⚠️ **Decision needed (HND-OD-03):** one named clinician, or the next shift's clinician for the same hospitals. Recommended, and built: as above, the scheduled clinician, changeable. ⚠️ **Gap:** the next shift is sample data; it doesn't come from the Schedule.

After sending, the outgoing clinician can still add a note until the incoming clinician acknowledges; the note reaches them marked "Added after sending".

### HND-023 — Signing out without sending

Signing out on shift asks to hand off first (ACM-060). **Sign out anyway** doesn't lose the handoff: it's sent as it stands ~~at the shift's end~~ when they sign out, and says so to the next clinician ("Joanna Smith signed out before sending this. It's as Intercept drafted it, with what Joanna had reviewed."), so they aren't left with nothing. A patient the next clinician can't open is left out of it (HND-011).

⚠️ **Assumption:** an unsent handoff goes out when the clinician signs out rather than staying a draft nobody sees. Also in §12 (HND-OD-06).

### HND-024 — Who's responsible, and when it changes

✅ **Resolved:** the outgoing clinician is responsible for their patients until the incoming clinician acknowledges the handoff. Sending doesn't hand over responsibility, acknowledging does, and both sides are told so: "You're responsible for your patients until Mark Sullivan acknowledges." and "Joanna Smith is responsible for them until you acknowledge."

- Once it's sent, the page becomes the end of the shift: "Handoff sent to {name}", who has it and whether they acknowledged it, **View handoff** and **Sign out**. Acknowledged, it says "{name} has your patients".
- Signing out while it isn't acknowledged asks first: "Mark Sullivan hasn't acknowledged yet", with **Stay signed in** and **Sign out anyway**.

⚠️ **Assumption:** to confirm with Intercept's clinical team (HND-OD-10), with what happens between the outgoing clinician signing out anyway and the acknowledgment.

### HND-025 — Several clinicians taking over

✅ **Resolved:** a handoff can go to more than one clinician. Each patient goes to the one named in the page's heading unless the outgoing clinician picks someone else for them (**Goes to**, on the patient's row). Each clinician gets only their patients and acknowledges their part; the outgoing one sees who has acknowledged and who hasn't.

## 6. Receiving and acknowledging (HO-02)

### HND-030 — The notice

When their shift starts, or as soon as the handoff is sent if they're already on, the incoming clinician gets a notice: "Handoff to review", from whom and how many patients, with **Review handoff**, which opens the handoff page in a window of its own (HND-013, HND-020). The handoff also waits at the top of their Inbox until it's acknowledged ([inbox.md](inbox.md), "INB-050 — Handoff"). ⚠️ **Gap:** in the prototype the notice comes as soon as it's sent; it doesn't wait for the shift to start.

### HND-031 — Acknowledging

**Acknowledge handoff** sits ~~at the page's end~~ in the page's header (HND-020). Until each patient's row has been opened, it's disabled, with "Open each patient to acknowledge · 3 of 8 opened". It opens a confirmation, "Take over from Joanna Smith", which says they're responsible from now on (HND-024) and takes their summary (HND-035). Acknowledging:

- Records that they have it (CCO-003), and tells the outgoing clinician: "Mark Sullivan acknowledged your handoff", with the time.
- Moves each open item, and each note the outgoing clinician wrote, into their Inbox's To do as a **Handoff** item naming who handed it over; an open alert stays an Alert item, not a second one ([inbox.md](inbox.md), "INB-050 — Handoff").

⚠️ **Decision needed (HND-OD-04):** acknowledge the whole handoff once, or each patient. Recommended, and built: once, for the whole handoff (each clinician their part, HND-025), after every patient has been opened, as Spec §6.21 says "the incoming clinician acknowledges the handoff explicitly". Opening each patient is what makes the acknowledgment mean something.

### HND-032 — Asking the outgoing clinician

While the outgoing clinician is still signed in, each patient's row has **Ask {first name}**, which opens Messages' New message to them about that patient ([messages.md](messages.md)). Once they've signed out, it isn't shown. ⚠️ **Gap:** the prototype only knows they signed out when they did it without sending.

### HND-033 — Nobody acknowledges

A handoff not acknowledged in time can't only wait in a list (CCO-002). ⚠️ **Decision needed (HND-OD-05):** after how long, and who is alerted. Recommended: 30 minutes after the incoming clinician's shift starts, an alert to them and to the outgoing clinician if still on; who it goes to after that is the clinical team's call. ⚠️ **Gap:** not built until it's decided.

### HND-034 — What changed after it was sent

✅ **Resolved:** a sent handoff keeps up with the patients until it's acknowledged. What came in after it was sent is marked **New since sent**, on the item and as a count on the patient's row ("1 new"); what was closed meanwhile is no longer listed as open. The outgoing clinician's words (severity, summary, what to watch) stay as they sent them.

### HND-035 — What the receiver understood

✅ **Resolved:** when acknowledging, the incoming clinician can write what they understood ("What you understood", optional): who they'll see first and what they're waiting for. The outgoing clinician sees it with the acknowledgment, so a gap can be caught before they leave. It's I-PASS's synthesis by receiver.

⚠️ **Assumption:** optional; whether it's required, e.g. for an Unstable patient, is the clinical team's call (HND-OD-11).

## 7. Who can do what

Requirements §4 is the baseline. Each role hands off to the next clinician of the same role: the Critical Care RN to the next Critical Care RN, as the intensivist to the next intensivist.

| Capability | Intensivist | APP | Critical Care RN |
|---|---|---|---|
| Send their handoff, add notes | ✓ | ✓ | ✓ |
| Change who receives it, or one patient of it | ✓ | ✓ | ✓ |
| Acknowledge a handoff sent to them | ✓ | ✓ | ✓ |
| See a patient in a handoff whose record they can't open | — | — | — |

## 8. States

| State | What shows | What the clinician can do |
|---|---|---|
| **Draft** | Only the outgoing clinician sees it; it keeps updating from the shift | Review, add notes, Send handoff |
| **Sent** | "Handoff sent to {name}" for the outgoing clinician, who stays responsible (HND-024); the notice for the incoming one | Outgoing: add a note, sign out. Incoming: Review handoff |
| **Sent by signing out** | "{name} signed out before sending this" at its top; patients not reviewed say so (HND-023) | Incoming: Review handoff |
| **Partly acknowledged** | Each clinician it went to, with who has acknowledged (HND-025) | Wait, or sign out anyway |
| **Acknowledged** | "Acknowledged" and the time for both; items in the incoming clinician's Inbox | Read it |
| **A patient the next clinician can't open** | Who can't open which records; Send handoff disabled (HND-011) | Change who they go to |
| **Not acknowledged in time** | An alert (HND-033) | Review handoff |
| **No recipient** | "No one on the next shift yet" (HND-022) | Pick someone; Send handoff waits |
| **No patients** | "No patients to hand off" | Close, or go back when it's open in place |

## 9. Accessibility

- The handoff sent, acknowledged and not acknowledged in time are announced as status messages.
- Opening the page moves focus to its heading; Back from a patient opened from it, focus returns to what opened them.
- Each patient's row is a button with `aria-expanded`, named by the patient and their open items ("Margaret Hayes, critical alert, 3 open items").
- Each note field is labeled with the patient's name: "Note for the next shift, Margaret Hayes".
- The disabled Acknowledge handoff says why in text ("Open each patient to acknowledge · 3 of 8 opened"), not only by being dimmed.

## 10. Acceptance criteria

| ID | Criterion | Today |
|---|---|---|
| HND-AC-01 | Start handoff opens the clinician's handoff: their patients, sickest first, each with open alerts, watchlist, bundles in progress, open tasks and unresolved messages (HND-010) | ✅ Built; watchlist items are the concerns raised from the bedside |
| HND-AC-02 | The outgoing clinician adds a note to a patient and sends the handoff; "Handoff sent to {name}" shows, and nothing reaches the incoming clinician before (HND-022) | ✅ Built |
| HND-AC-03 | The incoming clinician gets "Handoff from {name} · n patients", opens it and acknowledges it; each open item is a Handoff item in their Inbox naming who handed it over, and the outgoing clinician is told (HND-030, HND-031) | ✅ Built |
| HND-AC-04 | A patient the incoming clinician can't open doesn't show in the handoff they receive, and the outgoing clinician is told before sending (HND-011) | ✅ Built |
| HND-AC-05 | Acknowledge handoff stays disabled, saying how many patients are opened, until each one has been (HND-031) | ✅ Built |
| HND-AC-06 | A patient transferred out during the shift shows under Left this shift, with where and when, not among the patients (HND-010) | ✅ Built |
| HND-AC-07 | Signing out without sending sends the handoff as it stands, and the incoming clinician reads that {name} signed out before sending it (HND-023) | ✅ Built |
| HND-AC-08 | The handoff sent and acknowledged show in each patient's Live feed with who and when (CCO-003) | ✅ Built |
| HND-AC-09 | The page has no Sidebar; its header has Close, or the page it goes back to when it's open in place, no alert toast shows over it, the address says `page=handoff`, and Ask Intercept Live doesn't open (HND-012) | ✅ Built |
| HND-AC-10 | After sending, and until it's acknowledged, both clinicians read that the outgoing one is responsible; signing out then asks first (HND-024) | ✅ Built |
| HND-AC-11 | One patient set to go to another clinician reaches only that clinician, and each acknowledges their own part (HND-025) | ✅ Built |
| HND-AC-12 | An alert that fires after the handoff was sent shows in it marked New since sent, with "1 new" on the patient's row (HND-034) | ✅ Built |
| HND-AC-13 | What the incoming clinician writes when acknowledging shows to the outgoing one with the acknowledgment; without it, they can still acknowledge (HND-035) | ✅ Built |
| HND-AC-14 | A handoff not acknowledged 30 minutes into the shift alerts both clinicians (HND-033) | ⚠️ Not built (HND-OD-05) |
| HND-AC-15 | Start handoff opens the page in its own window and the app stays on its page; pressing it again brings that window to the front, sending there shows in the app, and Close leaves the draft as it was (HND-013) | ✅ Built |
| HND-AC-16 | Review handoff, in the notice or the Inbox, opens the received handoff in its own window; Ask {first name} opens the message in the app; acknowledging closes the window and the app says whose patients they have (HND-013) | ✅ Built |

## 11. Dependencies

| Depends on | For |
|---|---|
| [inbox.md](inbox.md) | Where acknowledged items land (INB-050) |
| [app-header.md](app-header.md) | Start handoff in the header (HDR-002) |
| [account-menu.md](account-menu.md) | Start handoff and signing out on shift (ACM-031, ACM-060) |
| [chat-composer.md](chat-composer.md), [patient-details.md](patient-details.md) | The per-patient I-PASS draft (CMP-022, PDP-110) and its format (PDP-OD-10) |
| [schedule.md](schedule.md), [care-team.md](care-team.md) | Who is on the next shift (HND-022) |
| [care-plan.md](care-plan.md), [bedside-tasks.md](bedside-tasks.md) | Open actions and bedside tasks (CPL-025, BTK-010) |
| Clinical Alerting (Spec §5.6) | The alert for a handoff nobody acknowledges (HND-033) |

## 12. Open decisions

| ID | Question | Who | Recommendation |
|---|---|---|---|
| HND-OD-01 | Where the handoff lives: its own surface (DU-31) or the drafted answer in Ask Intercept Live (counted "Done differently") | Intercept, Product | ~~The handoff panel, with Ask keeping the per-patient draft~~ ✅ **Resolved:** a full page of its own, with Ask keeping the per-patient draft (HND-020) |
| HND-OD-02 | 🙋 The handoff format: I-PASS or Intercept's current sign-out | Clinical | PDP-OD-10; I-PASS until decided |
| HND-OD-03 | 🙋 Who receives a handoff: one named clinician, or the next shift's clinician for the same hospitals | Product, Clinical | The next shift's clinician of the same role for the same hospitals, from the schedule, changeable before sending (HND-022) |
| HND-OD-04 | 🙋 Acknowledge the whole handoff, or each patient | Clinical | The whole handoff, once each patient has been opened (HND-031) |
| HND-OD-05 | 🙋 When an unacknowledged handoff alerts, and whom | Clinical | 30 min after the shift starts, to both clinicians; who next is Clinical's call (HND-033) |
| HND-OD-06 | ⚠️ **Assumption:** a handoff left unsent at sign-out goes out as it stands when they sign out, marked so (HND-023) | Clinical, Product | Confirm |
| HND-OD-07 | 🙋 The `HND-` prefix for this PRD's IDs (`HO-` is Cowork's) | Team | Keep `HND-` |
| HND-OD-08 | Whether the incoming clinician reviews and acknowledges on the same full page (HND-020) | Product, Design | ✅ **Resolved:** yes, the same full page |
| HND-OD-09 | Whether the page stands apart: the page has no Sidebar, a header of its own with a way to leave, and keeps the handoff as it was left; ~~alert toasts still show over it, since the clinician is on shift until it ends~~ no toast shows over it (HND-012) | Design, Clinical | ✅ **Resolved:** yes, as described |
| HND-OD-10 | ⚠️ **Assumption:** the outgoing clinician is responsible until the handoff is acknowledged, even if they sign out first (HND-024) | Clinical | Confirm; and who covers if they sign out anyway |
| HND-OD-11 | ⚠️ **Assumption:** the receiver's summary is optional when acknowledging (HND-035) | Clinical | Optional; ask whether an Unstable patient requires it |
| HND-OD-12 | Whether Review handoff, the incoming clinician's, opens in a window of its own too (HND-013) | Product, Design | ✅ **Resolved:** yes, so both sides open the same way |
