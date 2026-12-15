---
requirements: [CC-06, CC-07]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 11, 2026
Created by: Julio Caunedo
Last updated: Dec 14, 2026
Latest update: BTK-OD-08 asks Intercept whether the shared list and the phone view are in this phase: the brief doesn't name them, CC-06 and CC-07 depend on the scenarios (D-12), and the System Specification puts a bedside nurse UI on the long-term roadmap. Why: they came in through the requirements and the scenarios, not the agreed scope, so their place is Intercept's call.
Recent updates: On Dec 11, 2026, the PRD was created: the shared bedside tasks and the bedside nurse's phone view moved out of PRD Care coordination and were defined in full, from the three scenario lists built as explorations.
Scope: The shared bedside tasks in Intercept Live's Clinical workspace: the checks an order, a protocol or a clinician asks of the hospital's bedside team, one list the bedside and the hub both see, with overdue checks nudging both; and the bedside nurse's phone view, a mock of what reaches them. Built as explorations in three scenarios' alert panels (Scenarios 3, 4 and 5).
Purpose: Gives the bedside tasks one home and defines them before the shared list is built (DU-25), so the three scenario lists become one list with one set of words and the open decisions are settled first.
-->

# PRD — Shared bedside tasks

**Product:** Intercept Live — Virtual Care OS  
**Module:** Care Coordination, Communication & Telepresence (Spec §5.3), with Work Management and Inbox (§6.21)  
**Location:** the patient's page, in the care plan's **Actions** and the Overview's **Up next** (BTK-030); the alert panel's pathway while the patient has an alert, as today (BTK-001); the bedside nurse's phone view beside the prototype (BTK-040). Created from the patient page's Create menu, **New task** (BTK-024)  
**Audience:** Intensivists, APPs and Critical Care RNs at the hub. The bedside nurse takes part with no Intercept Live screen of their own  
**Description:** The checks the bedside team does for a patient, in one list the bedside and the hub share, so nothing the hub ordered goes undone without someone noticing.  
**Source:** built today, each an exploration: `src/layouts/intercept-live/alert-panel/bedside-tasks.tsx` (`BedsideTaskList`, Scenario 3), `alert-panel/dka-protocol.tsx` (the DKA protocol's hourly checks, Scenario 4; `checkLook`, `CheckNudge`), `alert-panel/stroke-checks.tsx` (the post-thrombolysis checks, Scenario 5). Not built: the shared list on the patient's page, New task, the phone view  
**Figma:** none yet  
**Status:** Partly built (BTK-001); not designed in Figma. In this phase only as the scenarios need it, to confirm with Intercept (BTK-OD-08). Every ⚠️ **Decision needed:** below is listed in §11  
**Last updated:** December 14, 2026

---

## 1. Overview

When the hub orders peripheral norepinephrine, someone at the bedside has to check the IV site every hour. When it starts an insulin drip, someone checks the glucose every hour. Those checks happen at the hospital, but the hub needs to know they happened, and to hear quickly when one didn't.

A **bedside task** is one of those checks: what to do, how often, for whom, and from which order. The bedside nurse marks it done with what they found; the hub sees the same status as it happens; a task left open 10 minutes past its time nudges the nurse and alerts the hub (DU-25). One list, two sides, no second copy to keep in step.

It follows Care coordination's shared rules ([care-coordination.md](care-coordination.md), §3): an agent never creates a task on its own (CCO-001), an overdue task escalates through alerting, not only a list (CCO-002), and each task done or cancelled shows on the patient's record (CCO-003).

ℹ️ Related specs: a task is a care plan action ([care-plan.md](care-plan.md), "CPL-025 — Actions"); the stroke checks' schedule in [clinical-surveillance.md](clinical-surveillance.md) ("CSU-040 — The schedule", "CSU-041 — Where checks go"); the Create menu in [patient-details.md](patient-details.md); Up next in [patient-details-overview.md](patient-details-overview.md); a message to the bedside nurse in [messages.md](messages.md); the terms in [glossary.md](glossary.md) ("Bedside tasks", "Bedside nurse phone view").

### 1.1 Source documents

1. Requirements specification snapshot (`documents/specs/requirements-specification.md`): CC-06 (a shared task list generated from orders, seen by the bedside and the hub), CC-07 (the bedside nurse's view).
2. Design update spec (`documents/specs/design-update-spec.md`): DU-25 (tasks generated from orders and protocols, shared by bedside and remote, due and overdue at 10 min; a phone-style bedside nurse view for a task or a nudge, "time to check the lactate"); §4 data contract (task status open, done, overdue, cancelled; check status due, done, overdue).
3. Demo Use Cases (`documents/scenarios/InterceptLIVE_Demo_Use_Cases.pdf`): Scenario 3 step 5 (line-site checks built into the RN task list; "RN task list generated from intensivist orders"), Scenario 4 step 3 (a check 10 minutes overdue alerts the bedside RN and the hub tele-RN).

### 1.2 Out of scope

| Experience | Where it belongs |
|---|---|
| The care plan's actions beyond the bedside (the clinician's own follow-ups) | [care-plan.md](care-plan.md) ("CPL-025 — Actions") |
| The stroke checks' schedule, its target and its badges | [clinical-surveillance.md](clinical-surveillance.md) ("CSU-040 — The schedule") |
| Messages with the bedside nurse | [messages.md](messages.md) |
| Open tasks handed to the next clinician at shift change | [shift-handoff.md](shift-handoff.md) ("HND-010 — One handoff per clinician and shift") |
| The hospital's own task or EHR worklist | The hospital's systems; Intercept Live doesn't write to them |

## 2. Users and use cases

| User | Part they play |
|---|---|
| **The intensivist or APP** | Orders what generates tasks; reads whether they're done; creates a one-off task |
| **The Critical Care RN** (the hub's tele-RN) | Watches the bedside tasks with the bedside nurse; gets the alert when one is overdue |
| **The bedside nurse** | Counterparty, no Intercept Live screen: gets tasks and nudges through the hospital's messaging, shown in the prototype as a phone (BTK-040) |

| ID | Use case | Example |
|---|---|---|
| BTK-UC-01 | One task list | Scenario 3 step 5: the peripheral norepinephrine order adds an hourly IV site check for Ashley Brooks, RN; she checks it off at the bedside and the hub sees "Done 2:14 AM by Ashley Brooks, RN: Site clean, no swelling". |
| BTK-UC-02 | An overdue check nudges both sides | Scenario 4 step 3: Tyler Kessler's hourly glucose check is 10 minutes overdue; the bedside RN's phone shows the nudge and the hub's tele-RN gets an alert. |
| BTK-UC-03 | A protocol's schedule | Scenario 5: after tenecteplase, Linda Shaw's neuro and blood pressure checks every 15 min, each one a task the bedside charts and the hub reads. |

## 3. What's built today

### BTK-001 — Three lists, one pattern

Each is an exploration in its scenario's alert panel, shown nowhere else:

| Scenario | List | Words |
|---|---|---|
| 3, Rosa Medina | The bedside tasks the accepted orders generated ("Shared with Sidney ED's nurses"), each with what to do, how, how often, who it's for, the order it comes from and when it's due; the list's badge reads "2 overdue", "3 open" or "All done" (DESIGN.md "Alert panel" › "Bedside task list") | Open, Done, Cancelled; Overdue |
| 4, Tyler Kessler | The DKA protocol's hourly checks, with the nudge line | Due, Done, Overdue |
| 5, Linda Shaw | The post-thrombolysis neuro and blood pressure checks ([clinical-surveillance.md](clinical-surveillance.md), "CSU-040 — The schedule") | Due, Done, Overdue |

All three share the rules this PRD keeps: the hub reads the list and doesn't check tasks off, and a task open 10 minutes past its time is Overdue. The stroke checks reuse the DKA checklist's status glyphs, words and nudge line, so a check reads the same in every protocol.

Missing: one shared list on the patient's page, the phone view, New task, and one set of words for all three.

## 4. A task

### BTK-010 — What a task holds

A bedside task is a care plan action assigned to the hospital's team ([care-plan.md](care-plan.md), "CPL-025 — Actions"): the same item, its status kept in step wherever it shows. What a task adds:

| Field | Example |
|---|---|
| What to do | "IV site check, norepinephrine" |
| How | "18 g, right antecubital: redness, swelling, blanching or pain. Stop the infusion and call if any." |
| How often | "Every hour", or a schedule: "Every 15 min for 2 h, then every 30 min for 6 h" |
| From | The order, protocol or clinician: "Norepinephrine, peripheral IV" |
| For | The bedside role or a named nurse: "Ashley Brooks, RN" |
| Due | The next due time |
| Done | Who, when, and what they found: "Site clean, no swelling", or the values charted ("BP 170/92 · HR 106 · NIHSS 7") |

A recurring task is one task with a history: each time it's done, its next due time follows from How often, and the earlier ones show on one line each, newest first, as the stroke checks do.

### BTK-011 — Statuses

⚠️ **Discrepancy:** three vocabularies are in use. The Scenario 3 list says Open, Done and Cancelled; the protocol checks say Due, Done and Overdue (as the data contract's check status); the care plan's actions say Pending, In progress, Completed and Cancelled, with Overdue as a badge beside them (CPL-025). ⚠️ **Decision needed (BTK-OD-01):** one set of words. Recommended: the care plan's, as one action reads the same everywhere, with **Overdue** beside the status as the care plan already shows it; the protocol checks keep **Due** for the open check, which is the care plan's Pending at its time.

Whatever the words, **Overdue isn't stored:** it's an open task 10 minutes past its due time (DU-25), so it can't disagree with the clock.

## 5. Where tasks come from, and when they end

### BTK-020 — From an order or protocol

An order or protocol a clinician accepted creates its tasks: the peripheral norepinephrine's site checks (Scenario 3), the DKA protocol's hourly checks (Scenario 4), a stroke's neuro checks every 15 min for 2 h, then every 30 min for 6 h, then hourly (SV-19; [clinical-surveillance.md](clinical-surveillance.md), "CSU-040 — The schedule").

An agent never creates a task without one of these, or a clinician, behind it (CCO-001).

### BTK-021 — When the order changes or stops

A task follows the order it came from. When the order changes (a new rate, a new interval), the task changes with it. When the order is discontinued or the protocol ends, its open task is **Cancelled**, saying why ("Norepinephrine stopped at 6:10 AM"). When the patient leaves the hospital, every open task is cancelled with where they went.

⚠️ **Assumption:** tasks follow their order automatically, rather than asking a clinician to cancel each one. Also in §11 (BTK-OD-05).

### BTK-022 — One status for both sides

The bedside nurse marks a task done at the bedside (BTK-040), with what they found. The hub sees the same status, who and when, as it happens, without a reload. The hub never marks a bedside task done, since only the bedside saw it done; from the task, it can message the nurse about it ([messages.md](messages.md)).

### BTK-023 — Overdue and nudges

A task is **Overdue** 10 minutes past its due time (DU-25). Then:

- The bedside nurse's phone shows a nudge: "Glucose check overdue · Tyler Kessler, Bed 4" (BTK-040).
- The hub's Critical Care RN gets an alert about the patient (Scenario 4 step 3), following CCO-002; the task reads "10 min overdue at 4:11 AM: nudged Ashley Brooks, RN", as the stroke checks do.
- A task done late says so: "Done 4:13 AM, 12 min late".

⚠️ **Decision needed (BTK-OD-02):** the alert's severity, and whether it goes to the intensivist too.

### BTK-024 — New task

The patient page's Create menu's **New task** ([patient-details.md](patient-details.md), Create) adds a one-off or recurring task for the bedside team: what to do, how often, for whom, when it's first due ("Recheck lactate at 7 PM"). The clinician who creates it is its From. It joins the patient's list as any other task. ⚠️ **Gap:** New task is in the menu and does nothing yet.

## 6. Where the hub sees tasks

### BTK-030 — On the patient, never on a page of their own

- **During an alert:** the alert panel's pathway, as today (BTK-001).
- **On the patient's page:** the care plan's **Actions**, with each problem's tasks ([care-plan.md](care-plan.md), "CPL-025 — Actions"), and the Overview's **Up next**, which lists what's due for the patient ([patient-details-overview.md](patient-details-overview.md), "Up next").
- **At shift change:** open tasks, overdue first, in the handoff ([shift-handoff.md](shift-handoff.md), "HND-010 — One handoff per clinician and shift").

There's no separate task page: a task stays with the patient and the problem it's for.

🙋 **Open question:** whether Patients and Monitoring show a patient's overdue tasks, e.g. on the card (BTK-OD-03).

## 7. The bedside nurse's phone view (CC-07, DU-25)

### BTK-040 — A phone beside the prototype

The bedside nurse has no Intercept Live screen: in production, tasks and nudges reach them through the hospital's messaging, as the video consult's call does ([bedside-camera.md](bedside-camera.md), CAM-007). The prototype shows that side as a phone screen, a mock:

- A nudge: "Time to check the lactate", or an overdue task (BTK-023).
- The task, with **Mark done** and a field for what they found.
- What they send back shows on the hub's list (BTK-022).

The Design Status lists a phone view in the Archie build; there's none in this repo.

⚠️ **Decision needed (BTK-OD-04):** how a presenter opens the phone in the prototype. Recommended: a switch in the Prototype menu, as the specialist's side opens. The family's phone follows the same answer ([family-update.md](family-update.md), FAM-OD-10).

## 8. Who can do what

Requirements §4 is the baseline.

| Capability | Intensivist | APP | Critical Care RN |
|---|---|---|---|
| See a patient's bedside tasks | ✓ | ✓ | ✓ |
| Create a task (New task) | ✓ | ✓ | ✓ ⚠️ |
| Message the bedside nurse about a task | ✓ | ✓ | ✓ |
| Mark a bedside task done | — | — | — |

⚠️ **Assumption:** the Critical Care RN can create a task, since a task isn't an order. Also in §11 (BTK-OD-06).

## 9. States

| State | What shows | What the hub can do |
|---|---|---|
| **Pending** (open, not yet due) | The task and its due time | Read it, message the nurse |
| **Due** | "Due 4:31 AM" | Read it, message the nurse |
| **Overdue** | "Overdue", in words, and when the nurse was nudged | Message the nurse; the alert (BTK-023) |
| **Done** | Who, when and what they found; "12 min late" when it was | Read it |
| **Cancelled** | Why ("Norepinephrine stopped at 6:10 AM") | Read it |
| **None** | "No bedside tasks" | New task |

The statuses' words follow BTK-OD-01.

## 10. Accessibility

- A task done at the bedside and a task turning Overdue are announced as status messages.
- Overdue is said in words ("Overdue: IV site check"), never by color alone, as the task list does today.
- Each task's status glyph has its word next to it or as its accessible name.

## 11. Acceptance criteria

| ID | Criterion | Today |
|---|---|---|
| BTK-AC-01 | A task left open 10 minutes past its due time reads Overdue, with the word, on the hub's list (BTK-023) | ✅ Passes in Scenarios 3, 4 and 5's alert panels |
| BTK-AC-02 | A task marked done on the bedside nurse's phone shows on the hub's list with who, when and the result, without a reload (BTK-022) | ⚠️ Not built |
| BTK-AC-03 | An overdue task shows a nudge on the phone and alerts the hub's Critical Care RN (BTK-023) | ⚠️ Partly: the protocol checks show the nudge line; no phone, no alert |
| BTK-AC-04 | The hub has no way to mark a bedside task done (BTK-022) | ✅ Passes |
| BTK-AC-05 | A patient's bedside tasks show in the care plan's Actions and the Overview's Up next, with the same status as the alert panel (BTK-030) | ⚠️ Partly: the stroke checks' next check is in Up next (CSU-041) |
| BTK-AC-06 | Discontinuing an order cancels its open task, saying why (BTK-021) | ⚠️ Not built |
| BTK-AC-07 | New task adds a task to the patient's list with its due time (BTK-024) | ⚠️ Not built |
| BTK-AC-08 | Each task done or cancelled shows in the patient's Live feed with who and when (CCO-003) | ⚠️ Not built |

## 12. Open decisions

| ID | Question | Who | Recommendation |
|---|---|---|---|
| BTK-OD-01 | ⚠️ **Discrepancy:** the Scenario 3 list's Open / Done / Cancelled, the protocol checks' Due / Done / Overdue and the care plan's Pending / In progress / Completed / Cancelled | Product | The care plan's words, with Overdue beside them; Due for an open protocol check (BTK-011) |
| BTK-OD-02 | 🙋 An overdue task's alert: its severity, and whether the intensivist gets it too | Clinical | — |
| BTK-OD-03 | 🙋 Whether Patients and Monitoring show a patient's overdue tasks | Product | — |
| BTK-OD-04 | 🙋 How the presenter opens the bedside nurse's phone in the prototype | Product | A Prototype menu switch, as the specialist's side (BTK-040) |
| BTK-OD-05 | ⚠️ **Assumption:** a task follows its order: changed with it, cancelled when it stops (BTK-021) | Clinical, Product | Confirm |
| BTK-OD-06 | ⚠️ **Assumption:** the Critical Care RN can create a task (§8) | Clinical | Confirm |
| BTK-OD-07 | 🙋 The `BTK-` prefix for this PRD's IDs | Team | Keep `BTK-` |
| BTK-OD-08 | 🙋 Whether the shared list and the phone view are in this phase. The Design Phase Team Brief doesn't name them; CC-06 and CC-07 are Should only as the scenarios need them (S\*, D-12); and the System Specification puts a bedside nurse UI on the long-term roadmap (the nurse takes part through the hospital's messaging and the bedside camera) | Intercept | The shared list as Scenarios 3 to 5 need it; the phone view a mock only (BTK-040), to confirm with Intercept |
