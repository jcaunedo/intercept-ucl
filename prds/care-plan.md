---
requirements: [OE-03, OE-04, CC-09]
status: proposed — confirm with Intercept
---

<!--
Created: Nov 20, 2026
Created by: Julio Caunedo
Last updated: Dec 04, 2026
Latest update: The care plan is now a problem-centric model (§3): clinical problems beyond diagnoses, several goals per problem, an overall progress set by clinical judgment, progress Intercept suggests and a clinician confirms, Active and Resolved apart from progress, pathways inside their problem or under Pathways, actions, evidence, recommendations, history, clinical updates, role-based permissions, the page's layout, edge cases (§5.1), validation workstreams (§9) and dependencies (§10). The same day, the open decisions it raised were settled: the pathway reads Recommended, In progress, Completed, Discontinued or Declined; problems are their own list, linked to the record's diagnoses; resolving a problem reviews its open work and ends none of it on its own; a resolved problem can be reopened or come back as a new linked one; an order recommendation is one record; recommendations can elapse and be routed; assigned actions reach the Inbox; today's tasks map to one action model (proposed); keep or transfer follows Pathways; the Overview's card leads with problems; and the Summary's counts, the order, collapsed cards, history in place, "No next action documented" and clinical updates kept in Intercept. Most of it isn't built. Why: the remote clinician asks what's wrong, what's being done, whether it's working and what's next; a pathway supports that work but doesn't define the patient's state.
Recent updates: On Nov 24, Update progress (CPL-014) let the hub record a problem's status with a note and propose goal and intervention changes to the attending. The PRD was created on Nov 20 out of PRD Patient details, with each pathway shown inside the problem it treats, Completed, and keep or transfer.
Scope: The care plan in Intercept Live: its model (problems, goals, interventions, pathways, actions, evidence, recommendations, history), the Patient details Care Plan tab (`CarePlanSection`) and the Overview's Care plan card (`CarePlanCard`), in src/layouts/intercept-live/patient-details/sections/care-plan-section.tsx. Moved out of PRD Patient details ("Care plan and activity", "Care Plan tab").
Purpose: One place for what the care plan is and does, so the tab, the Overview's card, the alert's pathway and the work that follows agree, and the decisions behind them aren't reopened.
-->

# PRD — Care plan

**Product:** Intercept Live — Virtual Care OS  
**Module:** Provider Desktop, Patient details (Spec §5.1), with Order Entry (pathways, OE-03, OE-04) and Clinical Alerting (the alerts that suggest them)  
**Surface:** the **Care Plan** tab of Patient details, and the **Care plan** card on its Overview  
**Audience:** Intensivists, APPs and Critical Care RNs; the hospital team where it has access (CPL-070)  
**Source:** `src/layouts/intercept-live/patient-details/sections/care-plan-section.tsx` (`CarePlanSection`, `CarePlanCard`); a problem's card and its pathway blocks are UCL's `CarePlanProblemCard` and `CarePlanPathway` (`src/components/cards/care-plan-problem-card/`); rendered by `patient-details.tsx` (`sectionContent`) and `patient-overview.tsx`; data types in `patient-details/activity.tsx`; the Pathway panel's status and **Mark completed** in `alert-panel/care-pathway.tsx`  
**Figma:** a problem's card is intercept.ds `careplan-card` (`1590:4164`); the rest of the tab has none; the Overview's card follows Intercept-Live "Care plan" (`242:12310`)  
**Version:** 0.3  
**Status:** Draft — the prototype builds one goal and one status per problem, pathways inside the problems they treat (in today's status words), Other pathways, chips, Show met and keep or transfer. The problem-centric model (§3) and every requirement marked ⚠️ **Not built** are specified only. Pending clinical and client validation (§9).  
**Last updated:** December 4, 2026

---

## 1. Overview

The care plan is the patient's clinical workspace for the ICU stay: the active **clinical problems**, the **goals** for each, the **interventions** and **pathways** working toward them, the **actions** that need doing, the **evidence** behind each assessment, and whether each is progressing. It answers four questions:

1. **What are we treating?** The clinical problems.
2. **What are we doing about it?** The interventions, the pathways and the actions.
3. **Is it working?** Each goal's progress and the problem's overall progress, with their evidence.
4. **What needs to happen next?** Each problem's **Up next** and the actions due.

It is problem-oriented, goal-driven, actionable, dynamic, collaborative, traceable and clinician-controlled. It isn't another patient dashboard: it links to what the other tabs hold instead of repeating it (CPL-003).

The tab shows the plan **as it stands now, by priority**, not as a timeline. A clinician taking over asks "which problems aren't working, and what's being done", not "what happened first". Time order lives inside each problem (CPL-013) and in the Care Plan History (CPL-060), and the whole patient's sequence is the Timeline's events lane (PRD Patient details, "Care plan and activity").

ℹ️ Related: the page and its tabs are in [patient-details.md](patient-details.md); how a pathway is reviewed, accepted and co-signed in the alert is in [alert-maximized-modal.md](alert-maximized-modal.md); order recommendations are in [patient-details-orders.md](patient-details-orders.md); the record's problem list is in [patient-details-chart.md](patient-details-chart.md); the care team (the hospital team and the Intercept team) is in [care-team.md](care-team.md). What this PRD needs from each is in §10.

## 2. Users and use cases

| Moment | What the clinician needs from it |
|---|---|
| Taking over the patient (shift start, handoff, first look) | What's the plan and is it working: the problems by priority, each with its progress and Up next |
| After an alert | Does the plan cover this, or does it need to change: the recommended pathway under the problem it would treat, or under Pathways when no problem fits yet |
| While a pathway runs | Is it on track: time left on the bundle, the protocol's next check, overdue tasks |
| Before calling the attending, or on rounds | Problem by problem, goal by goal, with when each was last assessed, the evidence and how it got here |
| Reviewing a recommendation | Accept, modify or decline it with its evidence beside it, where the decision is made (CPL-028) |
| Something the next clinician should know | An observation, concern or discussion that changes nothing in the plan: **Add update** (CPL-061) |
| Deciding to keep or transfer | Whether keeping the patient is still safe: the checkpoints and how they went |

ℹ️ The hospital team (the bedside nurse, the attending) may or may not have access to Intercept Live, depending on the hospital. Nothing in the care plan assumes they do, and none of the collaboration it supports replaces the hospital's own channels (CPL-061, §9 "Clinical collaboration").

## 3. The care plan model

ℹ️ This section is the model the rest of the PRD builds on: the concepts and how they relate, not a database schema. The prototype builds an earlier, simpler model (one goal and one status per problem); what it lacks is marked ⚠️ **Not built** in §4.

### 3.1 Who owns the plan

The hospital owns the official care plan. The attending and the hospital's authorized clinicians are accountable for it. Intercept Live adds clinical intelligence and care coordination to it, and never becomes a competing source of clinical truth.

| Responsibility | What it holds | Whose |
|---|---|---|
| **Clinical truth** | Established clinical problems, authorized goals, official clinical documentation, authorized treatments and orders | The hospital: its record system, the attending, its authorized clinicians |
| **Clinical intelligence** | Continuous monitoring, emerging clinical concerns, contextual evidence, recommendations, suggested progress assessments, pathway recommendations | Intercept Live: its agents and the Intercept team |
| **Care coordination** | Collaboration, pathway execution, action tracking, reassessments, progress monitoring, clinical updates, shift continuity | Both teams, in Intercept Live |

- **The hospital keeps it.** Every admitted patient has one, the **plan of care** in the hospital's record system (CMS Conditions of Participation, Joint Commission), kept by the bedside team and evaluated on rounds. The **attending** owns it.
- **Intercept adds to it; it doesn't rewrite it.** From the hub, the intensivist proposes changes (**pathways**) and decisions (**keep or transfer**) that the hospital's physician agrees to or co-signs. ✅ **Resolved:** the hub also records **progress** on each problem (its status, with a note) and proposes changes to its goal and interventions (CPL-014); a proposal still needs the attending, as a pathway does.
- **Clinical ownership and permissions are separate.** What an Intercept clinician may establish, confirm or authorize depends on the hospital's operating model and the permissions it grants, not on which team they're on (CPL-070).

So in Intercept Live the care plan is the hospital's plan of care, plus what Intercept adds: recommendations, the pathways and what they run (an hour-1 sepsis bundle, a DKA protocol's checks, bedside tasks), actions, clinical updates, and keep or transfer with its checkpoints.

### 3.2 Problems first, pathways inside them

✅ **Resolved:** the care plan is **problem-centric, not pathway-centric**. Clinical problems are its primary objects. Pathways are structured guidance for managing a problem; they sit inside the problem and don't define the plan's structure.

```text
Patient
└── Care Plan
    ├── Clinical Problems
    │   ├── Clinical Goals
    │   │   ├── Assessment Criteria
    │   │   ├── Clinical Evidence
    │   │   └── Goal Progress
    │   ├── Overall Problem Progress
    │   ├── Interventions
    │   ├── Associated Pathways
    │   ├── Actions
    │   ├── Clinical Updates
    │   └── Problem History
    ├── Pathways
    │   ├── Recommended
    │   └── Active
    └── Care Plan History
```

**Why:** the remote ICU clinician's question is "what problems does this patient have, what are we doing about them, and what needs attention next", not "which pathways is this patient on". A problem matters whether or not a standard pathway exists for it; in a pathway-centric plan, a problem without one would be awkward to show or missing. The pathway supports managing the problem; it isn't the patient's state.

### 3.3 Clinical problems and what surrounds them

A **clinical problem** is a patient-specific condition, physiological disturbance, organ dysfunction, complication or clinical risk that needs active management, monitoring or prevention during the ICU stay. It isn't limited to medical diagnoses.

| Type | Examples |
|---|---|
| Medical condition | Sepsis, pneumonia |
| Physiological disturbance | Hemodynamic instability, hypoxemia |
| Organ dysfunction | Acute kidney injury, respiratory failure |
| Clinical complication | Delirium, electrolyte imbalance |
| Clinical risk | Risk of aspiration, pressure injury |
| Recovery limitation | Difficulty weaning from mechanical ventilation |

ℹ️ The types and examples illustrate the range; they aren't a classification the product enforces.

Each concept around a problem answers its own question:

| Concept | Answers | Example |
|---|---|---|
| **Clinical problem** | What are we managing? | Hemodynamic instability |
| **Clinical goal** | What are we trying to achieve, maintain or prevent? | Maintain the prescribed MAP target |
| **Intervention** | What are we doing to achieve it? | Vasopressor support |
| **Pathway** | Which structured approach guides it? | Hemodynamic Support Pathway |
| **Action** | What specifically needs to be done? | Reassess vasopressor requirement |
| **Clinical finding** | What was observed? | Low blood pressure |
| **Clinical evidence** | What supports an assessment? | Elevated lactate |
| **Alert** | Which signal fired? | Low MAP alert |
| **Recommendation** | What does someone propose, for a clinician to review? | A suggested goal, progress update, intervention, pathway or action (CPL-028) |
| **Clinical update** | What should the team know that changes nothing in the plan? | An observation, concern or discussion (CPL-061) |

**An alert or a signal never becomes an established problem on its own.** It goes through a clinical assessment first:

```text
Signal / Alert
    ↓
Clinical assessment
    ↓
A new or an existing clinical problem
    ↓
Care Plan
    ↓
Goals / Interventions / Pathways
    ↓
Actions
    ↓
Progress assessment
    ↓
Ongoing management, or clinical resolution
```

✅ **Resolved:** the care plan's problems are their own list, apart from the record's **problem list** (the Chart tab's diagnoses, each with its clinical status). A clinical problem can be a diagnosis on that list or something the list doesn't hold (a risk, a disturbance). One that is also a diagnosis names it, so the Chart's "care plan" column links to it ([patient-details-chart.md](patient-details-chart.md)).

### 3.4 Statuses

✅ **Resolved:** lifecycle, progress, urgency and scheduling are **separate dimensions**, never one status. An action can be Pending and Overdue at once; a problem can be Active, Progressing and clinically urgent at once.

| Concept | Its statuses |
|---|---|
| Clinical problem, lifecycle | Active, Resolved |
| Clinical problem, overall progress | Not assessed, Not progressing, Progressing, Met |
| Clinical goal, progress | Not assessed, Not progressing, Progressing, Met |
| Intervention | Planned, Active, On hold, Completed, Discontinued |
| Pathway | Recommended, In progress, Completed, Discontinued, Declined |
| Action | Pending, In progress, Completed, Cancelled |
| Recommendation | Pending review, Accepted, Accepted with changes, Declined, Elapsed |

Indicators that sit beside a status, never in place of one:

| Indicator | Means |
|---|---|
| **Overdue** | An action has passed its due time. Not a status: a Pending action can be Overdue. |
| **Scheduled** | An activity has a time it's to be done. |
| **Requires attention** | An item needs clinical review or action. A recommendation pending review always does; the other criteria wait on §9 "Clinical prioritization". |
| **Priority** | How clinically important or urgent an item is. No validated rule sets it yet (§9). |

**Not assessed** means there's no assessment, or not enough evidence for one. It never reads as Not progressing: a missing assessment isn't a lack of progress.

These words meet words the product already uses. Where a row is settled, every screen takes this model's words; until the build changes, the alert, the Orders tab and the code keep theirs, and no screen mixes the two sets.

| Concept | Today (built, or in another PRD) | This model | Resolution |
|---|---|---|---|
| Problem progress | Not progressing, Progressing, Met (one status per problem) | Adds Not assessed, and a progress per goal | Same three words; Not assessed added |
| Problem lifecycle | None: Met closed a problem (CPL-014) | Active, Resolved | Resolving is its own decision (CPL-018) |
| Pathway | Suggested in the alert, **Needs review** on the tab; Awaiting co-signature; Active; Completed; Declined ([alert-maximized-modal.md](alert-maximized-modal.md), [patient-details-orders.md](patient-details-orders.md)) | Recommended, In progress, Completed, Discontinued, Declined | ✅ **Resolved:** Recommended replaces Suggested and Needs review, In progress replaces Active, and Discontinued is new. Awaiting co-signature is the state of the pathway's **orders**, shown in the block's line, since accepting a pathway doesn't authorize its orders. The alert, the Orders tab, the glossary and the code take these words. ⚠️ **Discrepancy:** the build still says Suggested, Needs review and Active |
| Recommendation | Accepted, Accepted with changes, Declined, Elapsed (order recommendations) | Pending review, Accepted, Accepted with changes, Declined, Elapsed | ✅ **Resolved:** the same words; a care plan recommendation elapses by the Orders tab's rule (CPL-028) |
| Intervention | One line of text per problem; orders carry the record's status (Active, Collected, Scheduled, Pending) | Planned, Active, On hold, Completed, Discontinued | How an order's status maps to its intervention's waits on §9 "EHR integration" (CPL-OD-12) |
| Action | Bedside tasks (open, overdue), bundle elements, DKA checks, checkpoints (Passed, Missed, In …), Up next's **Mark done**; the Inbox's To do and Done | Pending, In progress, Completed, Cancelled, with Overdue beside | ✅ **Resolved:** a proposed mapping, pending clinical validation (CPL-025). A checkpoint's Passed or Missed stays its result, not its status; an action assigned to a clinician is also in their Inbox's To do, as the same action |

### 3.5 How a pathway moves today

A pathway is a means; a problem is the end. A **pathway** is a structured way of managing a problem, a risk or a situation, usually a standard set of orders for a condition (CHF exacerbation, sepsis, DKA, fall prevention). The pathway guides the treatment; the interventions deliver it. The **problem** is what it treats, and its goals say whether the treatment is working.

The flow the prototype builds, in today's status words (§3.4 replaces them with Recommended and In progress):

1. An alert fires and suggests a pathway: **Needs review**.
2. The intensivist reviews it in the Pathway panel (or the alert's), edits a dose, then accepts or declines it with a reason.
3. Accepted, it goes to the hospital's physician for co-signature: **Awaiting co-signature**.
4. Co-signed, its orders are live: **Active**. It's now one of its problem's interventions.
5. It runs: the bundle, the protocol's checks, the bedside tasks.
6. The bedside team re-evaluates the problem (Progressing, then Met).
7. It's **Completed** once it has done its job (CPL-022).

## 4. Requirements

### CPL-001 — Where the care plan shows

- **The Care Plan tab** of Patient details: the whole plan (CPL-002 to CPL-070).
- **The Overview's Care plan card:** its compact summary (CPL-040). Its **View all · n** opens the tab.
- **The alert's care plan** (the alert panel): the pathway and keep or transfer for that alert, as [alert-maximized-modal.md](alert-maximized-modal.md) describes.

Every patient has a care plan: an admitted patient always has a plan of care, so the tab and the card are never empty for lack of an alert.

### CPL-002 — The tab's layout

⚠️ **Not built.** The tab has three areas:

```text
Care Plan
├── Summary
├── Clinical Problems
│   └── Expandable Clinical Problem Cards
├── Pathways
│   ├── Recommended
│   └── Active
└── Keep or transfer
```

- **Summary** (CPL-010): treatment progress, outstanding work and decisions waiting.
- **Clinical problems** (CPL-011, CPL-012): a card per active problem.
- **Pathways** (CPL-023): pathways not associated with a problem.
- **Keep or transfer** (CPL-030), when the patient has one.
- For the whole plan: **Add update** (CPL-061) and **View history** (CPL-060). The history opens on demand; it isn't a section of the page.
- At the bottom, where the plan comes from (CPL-010).

Three levels of detail, each with its own job:

| Level | The clinician |
|---|---|
| The care plan | Sees overall progress, the actions outstanding and the decisions waiting |
| A Clinical Problem Card | Understands one problem: its goals, progress, evidence, interventions, pathways and actions |
| Clinical details | Investigates evidence, assessments, recommendations, a pathway's details and history |

The rule for all three: **scan first, investigate second, act when necessary.**

✅ **Resolved:** keep or transfer (CPL-030) is a card after Pathways, as today, until UI design places it. It's a decision about where the patient is treated, not a problem or a pathway.

### CPL-003 — The care plan among the patient's tabs

Each tab answers its own question. The care plan connects what the others hold without repeating it: evidence shows the reading that matters and opens it where it lives (CPL-027).

| Tab | Answers |
|---|---|
| Overview | What is happening now? |
| Timeline | How is the patient responding physiologically? (vitals, monitoring, drips over time) |
| Labs | What does the diagnostic evidence show? |
| Chart | What do we know about the patient? |
| Care Plan | What are we doing about it, and is it working? |
| Orders | What has been prescribed? |
| Notes | What has been formally documented? |

ℹ️ The vitals have no tab of their own: the Timeline holds them ([patient-details.md](patient-details.md), "3.2 Regions").

### CPL-005 — Where each interaction happens

⚠️ **Not built.** The clinician stays on the patient's page throughout, keeping their scroll position and context.

- **In place,** for quick, routine work: expanding or collapsing a problem's card, completing an assigned action where allowed, applying a filter.
- **A side panel,** the main pattern for review and decisions: Update progress (CPL-014), reviewing evidence (CPL-027), reviewing a recommendation (CPL-028), a pathway's details (CPL-024), investigating clinical information. Supporting evidence shows beside the decision.
- **A modal,** to confirm a decision with consequences: resolving a problem (CPL-018) and other significant changes to the plan.

Routine work isn't slowed by confirmations; consequential changes always confirm.

ℹ️ The page already opens panels beside it (Pathway, Messages, Video consult). Whether care plan panels share that place or open their own is for UI design.

### CPL-010 — Summary, filters and sources

~~✅ **Resolved:** at the top of the tab, Monitoring's chips, in the problems' order: **Needs review · n** (pathways waiting for review), **Not progressing · n**, **Progressing · n** and **Met · n**. They behave as Monitoring's quick views ([monitoring.md](monitoring.md)): one at a time, pressing one shows only the problems it names, pressing it again shows everything, and every chip shows its count, 0 included. A chip used as a filter, not a line of counts, so the counts are also the way to those problems.~~

~~- **Needs review** shows the problems with a pathway waiting for review, and the unlinked pathways waiting for review.~~
~~- **Met** shows the Met problems open, with no Show met.~~
~~- While a chip is pressed, keep or transfer and the other unlinked pathways don't show.~~
~~- A chip that matches nothing says so: "No pathway is waiting for review.", "Every problem is progressing or met.", "No problem is progressing.", "No problem is met yet."~~

✅ **Resolved:** the top of the tab is a **Summary** of treatment progress, outstanding work and decisions waiting for the clinician. It doesn't repeat the Overview. Its proposed indicators:

- **Active problems**
- **Not progressing**
- **Actions due**
- **Pending recommendations**

Each indicator is also the way to its items: it applies the matching filter. The filters are **All**, **Requires attention**, **Not progressing**, **Actions due** and **Pending recommendations**. The care plan is one patient's workspace, so filtering stays light: the indicators apply the filters, with no second row of controls repeating them, and an active filter always shows as active.

- ⚠️ **Assumption:** the indicators behave as the chips did, as Monitoring's quick views ([monitoring.md](monitoring.md)): one at a time, pressing one again returns to All, and each shows its count, 0 included.
- ✅ **Resolved:** what each count counts, so nothing is counted twice. **Active problems** counts active problems. **Not progressing** counts problems whose overall progress is Not progressing, not goals. **Actions due** counts actions due or overdue, each once even when it serves several problems. **Pending recommendations** counts recommendations pending review, each once wherever it shows. How soon an action counts as due waits on §9 "Clinical prioritization".
- **Requires attention** has no validated criteria yet (§9 "Clinical prioritization"); a recommendation pending review is the one case defined (§3.4).
- ⚠️ **Copy needed:** what each filter says when nothing matches.
- The exact look and the indicators' logic come with UI design.

✅ **Resolved:** at the bottom of the tab, under keep or transfer, where the plan comes from: the record system with when the plan was reviewed ("Meditech · reviewed 9 hr ago"), and Intercept with its latest decision ("Intercept · 27 min ago"), a line each, as the cards' source lines.

The tab takes the page's full width.

### CPL-011 — Problems and their order

~~A card per problem, in this order: a problem with a pathway waiting for review first, then Not progressing, Progressing and Met, in the record's order within each. A review comes first because it's work only the clinician can do.~~

~~✅ **Resolved:** Met problems fold away under the others, behind **Show met (n)** / **Hide met**, the same control as the Alerts panel's Show resolved. They open in place, under the others. A Met problem with a pathway waiting for review stays with the others, and when every problem is Met they all show (there's nothing to fold them under). A long stay piles up met problems that would otherwise push the open ones down.~~

✅ **Resolved:** a card per **active** problem; every active problem shows, whatever its progress. A problem whose goals are met can still need care (a patient at the MAP target still on vasopressors), so it stays in view. Resolved problems leave the list and stay in the Care Plan History (CPL-060).

The preliminary order, the record's order within each group:

1. Problems that require immediate clinical attention (a recommendation pending review always does).
2. Not progressing.
3. Not assessed.
4. Progressing.
5. Active, with overall progress Met.

✅ **Resolved:** Not assessed problems come after Not progressing and before Progressing: nobody has confirmed they're working, so they sit with the problems that may need a look.

ℹ️ This order is a UX direction, not a validated prioritization. A progressing problem can be more urgent than one not progressing: once validated urgency exists (§9 "Clinical prioritization"), it comes before progress.

### CPL-012 — A problem's card

~~The problem, its status beside it (Not progressing in red, Progressing in blue, Met in green), "Goal: …", the interventions in grey, then a block per pathway that treats it (CPL-021). A **View history** button on the right opens its details (CPL-013). "Evaluated 8 hr ago" at the bottom when the bedside team evaluated the problem before the plan's latest review.~~

✅ **Resolved:** each problem is a **Clinical Problem Card** that expands and collapses, so the clinician scans every problem and opens the ones they need. ⚠️ **Not built:** today's card always shows the problem, its status, "Goal: …", the interventions in grey, its pathway blocks, **Update progress** and **View history**, and "Evaluated 8 hr ago" at the bottom.

**Collapsed,** for a quick read:

- The problem and its overall progress.
- Its goals in short ("Goals: 2 of 3 met"), a summary beside the overall progress, never its source (CPL-016).
- Its active interventions in short, when it has any ("Interventions: 2 active").
- Its pathways in short, when it has any ("Pathways: 1 in progress").
- **Up next** (CPL-026), or "No next action documented" when there's none.

```text
Hemodynamic instability
Progressing

Goals: 2 of 3 met
Interventions: 2 active
Pathways: 1 in progress

Up next
Reassess vasopressor requirement · 14:30
```

ℹ️ The example shows what's said and in what order, not the visual design.

**Expanded,** in this order:

| Part | Holds |
|---|---|
| **Header** | The problem, its overall progress, the expand and collapse control |
| **Goals** | Each goal with its own progress, its evidence beside it (CPL-027), and its assessment actions (CPL-014) |
| **Interventions** | The current interventions with their verified status (CPL-019) |
| **Pathways** | The pathways associated with it, each with its status and progress (CPL-021), and recommendations about it |
| **Actions** | Upcoming, pending and overdue actions, with the team and clinician responsible (CPL-025) |
| **Footer** | Last assessed, **Add update** (CPL-061), **View history** (CPL-013) |

The expanded card answers: are we achieving our goals, what are we doing about the problem, and what needs to happen next.

- Goals and progress stand out most.
- Evidence shows beside the goal it supports.
- Interventions and pathways stay apart.
- **Up next** stays visible while collapsed.
- A recommendation never looks like an established decision (CPL-028).
- A part with nothing to show can be left out, but clinically important information that is missing or unavailable says so; it's never hidden silently.
- One card built from these parts for every problem, not a layout per kind of problem.
- The clinician doesn't leave the care plan to read or act on a problem.
- ✅ **Resolved:** every card starts collapsed, whatever its progress or attention, so the whole list can be scanned first; the clinician opens the ones they need.

~~✅ **Resolved:** the card follows intercept.ds `careplan-card`: the problem as the card's title, its status as a badge under it, then the goal and interventions; the History button on the right, lined up with the pathways' buttons.~~

✅ **Resolved:** the card follows intercept.ds `careplan-card`: the problem as the card's title with its status as a badge beside it (under it only when a long problem leaves no room), then the goal and interventions; **View history** on the right, lined up with the pathways' buttons.

⚠️ **Figma update:** `careplan-card` draws today's card. It has no collapsed state, list of goals with their progress, Actions, Up next, or footer with Last assessed and Add update.

~~The problem is read-only: the plan of care is the hospital's, and Intercept changes it only through pathways.~~ ✅ **Resolved:** the problem is editable through **Update progress** (CPL-014): a status the clinician records shows at once; a goal or intervention change is a proposal until the attending accepts it, because the plan of care is the hospital's.

### CPL-013 — A problem's details

~~✅ **Resolved:** the card's top row (the problem, its status and a chevron) opens its details in place, under the card's content, and closes them again. Any number can be open at once; the rest of the tab doesn't move away. A pathway's own buttons stay outside that row.~~

✅ **Resolved:** the card's **View history** button (a clock icon and its label; ~~an icon alone, named and tooltipped "History"~~) opens its details in place, under the card's content, and closes them again; it looks pressed while they're open. The problem's title is no longer a button, and there's no chevron. Any number can be open at once; the rest of the tab doesn't move away.

The problem's history is the Care Plan History seen from one problem (CPL-060), not a separate record. ✅ **Resolved:** it keeps opening in place, as today, since it's read alongside the card; investigation still opens in a side panel (CPL-005).

The details hold:

1. **History**, newest first, a line each, with its time on the left and who at the end:
   - The bedside team's **evaluations** from the record system: "Evaluated" with the status it gave, and by whom ("Bedside nurse", "Charge nurse").
   - For each pathway that treats it: the **alert** that suggested it ("Low alert: Bed exit alarm · Suggested the Fall prevention pathway"), **sent for co-signature** ("1 edited dose · You"), **Co-signed by Dr. Tom Weller** ("Orders active"), **declined** (its reason), **completed** (by whom, or "Acute on chronic heart failure met").
   - ⚠️ **Not built:** the other events about the problem (CPL-060), clinical updates (CPL-061) included.
   Every problem has at least its latest evaluation, so the history is never empty.
2. **Orders**, when a pathway treats the problem: each of its orders with its dose, an edited dose marked **Edited** with the suggested dose struck through, and its status: **Awaiting co-signature** or **Active** (still Active once the pathway is Completed). A suggestion's orders show without a status; a declined pathway's don't show.

✅ **Resolved:** the history and orders, not the plan's whole sequence: time order belongs inside one problem, where it explains how this problem got here.

### CPL-014 — Update progress

Each problem's card has **Update progress** (Button `outline` `md`, left of **View history**). ~~It opens a form in place, under the card's content:~~ ✅ **Resolved:** it opens a side panel (CPL-005), the problem's evidence beside the form:

1. **Status**, required: Not progressing, Progressing or Met (radio buttons, the current one picked). ⚠️ **Not built:** a progress for each goal, then the problem's overall progress, each set separately (CPL-016).
2. **Note**, required when the status changes ("Lactate down to 2.1, MAP above 65 off norepinephrine"), optional otherwise; dictation as in the note editor. It's the change's **reason for change** in the history (CPL-060).
3. **Goal** and **Interventions**, editable text, under **Propose a change to the plan**, closed by default.

**Save** records it; **Cancel** leaves everything as it was.

- **A status takes effect at once.** The badge changes, the problem moves to its place in the order (CPL-011), and the history gets an evaluation line ("Evaluated · Progressing · Dr. Ana Brooks, Intercept", with the note). It's written back to the record system as a plan-of-care evaluation where the hospital allows write-back, its status shown as a note's is (PRD Patient details PD-072); elsewhere it's kept in Intercept and marked "Intercept only". ~~Met closes the problem as an evaluation from the record does: its pathways complete (CPL-022).~~ ✅ **Resolved:** Met changes progress only: the problem stays Active until a clinician resolves it (CPL-018), and its pathways don't complete with it (CPL-022).
- **Recorded by a clinician who may, it's confirmed.** A progress update Intercept suggests (CPL-017) prefills the form; it changes nothing until a clinician with the permission saves it.
- **A goal or intervention change is a proposal.** The card shows the proposed text under the current one, marked **Proposed · Awaiting the attending**, until the hospital's attending accepts it (it replaces the current text) or declines it (with a reason); both go in the history. The attending answers in the hospital's record or in Intercept's co-signature flow, as for a pathway (§3.5).
- **Who:** the intensivist and the APP record status and propose changes; the Critical Care RN records status and a note, but proposes no changes (CPL-OD-07). A user who can't sees no button. ⚠️ **Constraint:** this is the default for Intercept's roles; who may confirm progress is configurable per hospital (CPL-070).
- **Also:** on the Overview's Care plan card, a row's status opens the tab on that problem with Update progress open.

⚠️ **Not built.** CarePlanProblemCard needs an action slot beside **View history**, and a place for proposed text (new optional props: a minor version). 🙋 CPL-OD-06, CPL-OD-07.

### CPL-015 — Clinical goals

⚠️ **Not built:** the prototype has one goal per problem, a line of text ("SBP 140–160 mmHg").

A **clinical goal** is the outcome the team wants for a problem: what it means to achieve, maintain or prevent. The problem says what needs managing; the goal says what success looks like.

- A problem has one goal or several.
- Goals are the patient's own, quantitative or qualitative, and change as the patient does.
- Each goal has its own progress (CPL-016).
- Meeting a goal doesn't resolve its problem (CPL-018).
- A goal comes from an authorized clinical source or decision. Intercept may recommend a goal; a recommended goal never looks like an established one (CPL-028).
- Not every goal has a number or a deadline.

Where it applies, a goal holds: its objective; its target or expected outcome; how it's measured or assessed; its timeframe; its problem; its clinical context; its source; who established it and when; its supporting evidence; its progress; when it was last assessed; its history.

Proposed ways a goal can be measured, as capabilities of the model, not assessment rules:

| Measured as | Example |
|---|---|
| Threshold | Maintain the prescribed MAP target |
| Range | Maintain the prescribed SpO₂ range |
| Trend | Reduce vasopressor dependency |
| Milestone | Successful extubation |
| Clinical assessment | Maintain skin integrity |

⚠️ **Constraint:** targets come from the patient's authorized treatment decisions; the product never supplies a default target.

Goals are defined together by the hospital team and the Intercept team: from the hospital's plan of care, decisions on multidisciplinary rounds or tele-rounds, reassessments through the shift, and recommendations from clinicians or from Intercept. Collaboration can be on rounds, asynchronous through the shift, or an immediate consult when the patient changes. How that works, who may confirm a goal and who has access to Intercept Live wait on §9 "Clinical collaboration" and "Clinical authority".

### CPL-016 — Goal progress and the problem's overall progress

✅ **Resolved:** each goal has its own progress, and each problem has an **overall progress** set by clinical judgment: informed by the goals' assessments, the evidence and the response to treatment, never calculated from the goals' statuses.

| Problem: Hemodynamic instability · overall progress: **Progressing** | |
|---|---|
| Maintain the prescribed MAP target | Met |
| Reduce vasopressor dependency | Progressing |
| Improve tissue perfusion | Not progressing |

- Both use Not assessed, Not progressing, Progressing and Met (§3.4).
- Meeting a goal, a problem's progress, and resolving the problem are three separate things: none changes another on its own.
- "Goals: 2 of 3 met" summarizes the goals; it doesn't set the overall progress.

**Why:** the overall progress has to reflect clinical judgment, weighing the goals with the evidence and the response to treatment; a count of goals met can't, and the goals can be met while the patient still needs support.

⚠️ **Not built:** one status per problem today.

### CPL-017 — Assessing progress: Intercept suggests, a clinician confirms

✅ **Resolved:** a hybrid assessment. Intercept watches the evidence and suggests progress updates; a clinician confirms any change to a formal progress status.

- Where a validated assessment rule exists, Intercept evaluates a measurable goal continuously and suggests a progress update.
- Goals that need clinical judgment are assessed by a clinician.
- A suggestion is a recommendation (CPL-028), never mistaken for a confirmed assessment.
- Readings update on their own as data arrives; formal progress statuses change only when an authorized clinician confirms them.
- Every confirmed change goes in the history (CPL-060).

```text
Established clinical goal
    ↓
Continuous monitoring
    ↓
Evaluate the available evidence
    ↓
Validated assessment rule
    ↓
Suggested progress update
    ↓
A clinician reviews the evidence
    ↓
The clinician confirms or changes the assessment
    ↓
Formal progress status updated
    ↓
Recorded in history
```

A reading inside the prescribed range at one moment doesn't show that an ongoing goal is met.

⚠️ **Constraint:** no assessment rule has been validated. Until the **Validated Clinical Assessment Rules** workstream defines them (§9), the product evaluates no goal on its own and suggests no progress update from a rule.

**Why:** progress statuses go into the hospital's plan and into handoffs; an automatic status a clinician didn't confirm would let a passing reading stand in for clinical judgment.

### CPL-018 — Active and Resolved

⚠️ **Not built.**

✅ **Resolved:** a problem's lifecycle (Active, Resolved) is separate from its progress. A problem can stay Active with every goal met: a patient may be at the prescribed blood pressure and still need vasopressors.

- Meeting a goal, completing an intervention or completing a pathway never resolves a problem on its own.
- Resolving a problem is an authorized clinical decision, confirmed in a modal (CPL-005), with its reason recorded.
- A resolved problem leaves the list and stays in the Care Plan History (CPL-060), with its goals, interventions, pathways, actions and assessments kept as they were.

✅ **Resolved:** resolving a problem never ends its work on its own.

- Resolving lists the problem's outstanding actions and active pathways for the clinician to review.
- For each, an authorized clinician can complete, cancel, discontinue or keep it, or associate it with another problem, as applies to the item.
- A kept item stays visible in its place on the plan: a pathway under **Pathways** (CPL-023), unless it's associated with another problem. 🙋 Where a kept action with no problem shows (CPL-OD-29).
- Every decision goes in the Care Plan History.
- ⚠️ **Constraint:** which items may be kept, and who may decide each, wait on client validation (§9 "Clinical authority").

✅ **Resolved:** a problem that comes back can be **reopened**, or added as a **new problem linked** to the resolved one. An authorized clinician decides which, from their assessment.

- **Reopened:** its history is kept, and its goals, interventions and progress are reassessed. Earlier progress statuses don't come back: until a clinician reassesses them, they read Not assessed (§3.4). Completed treatments don't restart on their own.
- **New, linked:** the new problem keeps the link to the earlier episode, so its history stays one step away.
- Intercept may recommend either, from the evidence (CPL-028); a clinician confirms.
- Reopening and its reason go in the Care Plan History.
- ⚠️ **Constraint:** the clinical criteria that tell a recurrence from a new episode wait on clinical validation (§9 "Validated Clinical Assessment Rules").

### CPL-019 — Interventions

⚠️ **Not built:** the prototype shows interventions as one line of text per problem.

An **intervention** is a clinical activity done to manage a problem and support one or more of its goals.

- A problem has any number of interventions, and an intervention can support several goals; there's no one-to-one link between goals and interventions.
- An intervention can exist without a pathway.
- It can be ongoing, scheduled or one-time.
- Its status shows only when verified clinical information supports it (an order, an administration record); otherwise it has none, never a guessed one.
- Intercept may recommend an intervention (CPL-028); it never authorizes treatment itself. Authorization follows the hospital's workflow and the clinician's permissions.

### CPL-020 — A pathway inside the problem it treats

Each pathway names the problem it treats, and shows inside that problem's card. ~~A pathway whose problem isn't on the plan shows in an **Other pathways** card after the problems ("Not tied to a problem on the plan of care.").~~ ✅ **Resolved:** a pathway not associated with a problem shows in the tab's **Pathways** section (CPL-023). Every alert's pathway shows, not only the first.

- A problem has no pathway, one or several.
- A pathway can organize several interventions and actions.
- Association is a link between a pathway and a problem, not a kind of pathway. Once a pathway is associated with a problem, it shows in that problem's card only, never also under Pathways.
- A pathway's progress is separate from its problem's and its goals' progress.
- Completing a pathway doesn't resolve its problem (CPL-018).
- Accepting a pathway doesn't authorize every order or intervention in it; each follows its own authorization.
- Clinical oversight stays with the clinicians throughout.

ℹ️ For developers: the link is the alert's `problemId` (or the recorded pathway's), a plan-of-care problem's `id`. In the prototype it's sample data: the scenarios' pathways name their problem, and other alerts are matched to the patient's plan by kind (`sampleProblemFor`); the app gets it from Order Entry with the plan of care.

### CPL-021 — A pathway block

- Its title and status: ~~**Needs review**, **Awaiting co-signature**, **Active**, **Completed** or **Declined**~~ ✅ **Resolved:** **Recommended**, **In progress**, **Completed**, **Discontinued** or **Declined** (§3.4). While its orders wait for co-signature, the pathway's line says so; that's its orders' state, not the pathway's. ⚠️ **Discrepancy:** the prototype shows Needs review, Awaiting co-signature and Active.
- Where it is, with when: "Co-signed by Dr. Tom Weller · 1:31 PM. Orders active."; "Declined by You · Nov 18, 8:10 AM: "reason""; "Completed: Acute on chronic heart failure met · 6:02 AM".
- Its orders: "3 orders · 1 edited"; for a suggestion, "4 orders waiting for your review" and where it comes from.
- What it runs now, a line each, red when overdue: the hour-1 sepsis bundle (done so far, time left), the DKA protocol (its next check), the bedside tasks (open, overdue). Nothing once it's Completed.
- **Review pathway** while it's a suggestion, **Open pathway** after. Either opens the page's Pathway panel on that alert's pathway, or the alert when the page has no panel.

✅ **Resolved:** the block follows intercept.ds `careplan-card`: the title, its status as a badge beside it (~~under it~~), then where it is and its orders, with **Review pathway** / **Open pathway** on the right. What it runs goes under those lines.

A suggestion's block is dashed, as in the alert. Something an alert runs without a pathway (a sepsis bundle before its pathway) shows as its own block, **In progress** or **Overdue**.

### CPL-022 — Completed

~~✅ **Resolved:** a pathway is **Completed** once it has done its job, in either of two ways:~~

~~- **Its problem is Met:** when the bedside team evaluates the problem it treats as Met, an active pathway reads Completed, with why and when ("Completed: Acute on chronic heart failure met · 6:02 AM"). The problem's goal is what says the pathway worked.~~

✅ **Resolved:** a pathway's progress is separate from its problem's: a problem evaluated Met doesn't complete its pathways, and a completed pathway doesn't resolve its problem. A pathway is **Completed** when the clinician marks it, or by its own completion criteria once those are defined (§9 "Pathway intelligence"). ⚠️ **Discrepancy:** the prototype still completes an active pathway when its problem is evaluated Met ("Completed: Acute on chronic heart failure met · 6:02 AM").

- **The clinician marks it:** **Mark completed** in the co-signed banner of the Pathway panel (and the alert's), for a pathway that ends for a reason the data doesn't show. The banner then reads "Completed · 2:20 PM" with the co-signature under it, and **Reopen** takes it back to ~~Active~~ In progress (§3.4). Both are logged on the Timeline ("CHF exacerbation pathway completed", "CHF exacerbation pathway reopened").

✅ **Resolved:** only the intensivist and the APP may **Mark completed** or **Reopen**: they're the ones who accept pathways. A Critical Care RN sees the same banners without either button (Requirements §4: the RN can't sign orders). ℹ️ This is the default for Intercept's roles; the permission model makes it configurable per hospital (CPL-070).

A Completed pathway shows a grey **Completed** badge on the tab, the Overview's card and in the alert. What it ran no longer shows under it. Its orders stay as the hospital keeps them: Completed doesn't discontinue an order.

⚠️ **Not built:** **Discontinued**, a pathway stopped before it did its job. Who may discontinue one, and what happens to its open actions, wait on §9 "Pathway intelligence".

### CPL-023 — The Pathways section

⚠️ **Not built:** the prototype shows these under **Other pathways**.

✅ **Resolved:** pathways not associated with a problem show in the tab's **Pathways** section (not "Other pathways"), in two groups:

- **Recommended:** suggested by Intercept or a clinician, waiting for clinical review.
- **Active:** accepted and running, with no established problem to sit under.

⚠️ **Decision needed:** the group's name. Its pathways read **In progress** now (§3.4), so a group named Active mixes the two sets of words. Recommended: name the group **In progress** (CPL-OD-28).

An unassociated pathway can address an emerging concern, a possible problem, a preventive need, a clinical risk, or a situation with no established problem. Unassociated doesn't mean preventive.

- Associating a pathway with an established problem moves it into that problem's card (CPL-020).
- Recommendations to establish a new problem show in the Clinical problems section, not here (CPL-028).
- ⚠️ **Assumption:** the section doesn't show when there's no unassociated pathway.
- ℹ️ A pathway started from the page's **Create (+)** › **Start pathway** without a problem lands here ([patient-details.md](patient-details.md), "PD-014 — Header actions").

### CPL-024 — A pathway's details and actions

⚠️ **Not built,** except where marked: the Pathway panel already reviews, edits a dose, accepts and declines ([alert-maximized-modal.md](alert-maximized-modal.md)).

A pathway shows, where it applies: its name; its status; its clinical rationale; its supporting evidence; its progress; its next action; the team responsible and the clinician assigned; its history.

What the clinician can do with it, each as their permissions allow (CPL-070):

- Review a recommendation and its evidence; accept, modify or decline it (built in the Pathway panel).
- Open its details (built: **Open pathway**).
- Update the actions assigned to them.
- Associate it with a problem (CPL-020).
- **Add update** (CPL-061) and **View history** (CPL-060).

⚠️ **Constraint:** pathway definitions, preventive pathways, triggers, activation criteria, evidence requirements, association rules, ownership, recommendation workflows, who may accept or modify, and completion criteria aren't clinically defined (§9 "Pathway intelligence"). The prototype's pathways are reference protocols for the demo scenarios.

### CPL-025 — Actions

⚠️ **Not built:** today the actions are what a pathway runs (bundle elements, protocol checks, bedside tasks) and keep or transfer's checkpoints.

An **action** is a specific clinical or coordination task to be done. It comes from an intervention, a pathway, an assessment or a follow-up a clinician sets.

An action holds: what to do; its problem, when it has one; its source; the team responsible; the clinician assigned, when there is one; when it's due; its status (§3.4); who completed it and when; its context; its history.

- An action is assigned to the **Intercept team** or the **hospital team** ([care-team.md](care-team.md)), and to one clinician when that's known and appropriate.
- The clinician sees the actions that matter for the patient, whichever team does them.
- Whether Intercept can assign directly to the hospital team depends on clinical authority, access and integration (§9).
- An action can exist without a pathway.
- An overdue action is always marked Overdue.
- Completing an action doesn't meet a goal on its own.
- Which action comes first depends on the clinical context, urgency and timing; the rules wait on §9 "Clinical prioritization".
- **One action, every view:** an action shows on its problem, in Up next, under its pathway and in the Inbox as the same record, never a copy.

✅ **Resolved:** today's work maps to actions as below. This is a proposed default, pending clinical validation (§9). Actionable bedside tasks, bundle elements, protocol checks and checkpoints share one action model, and each keeps its clinical context and what's particular to its source.

| Today | Action status | Beside it |
|---|---|---|
| An open task, a bundle element not done, a protocol check or checkpoint not yet recorded | Pending | **Overdue** once past its due time |
| Done, or recorded (Up next's **Mark done**, a check entered) | Completed | A checkpoint's result: **Passed** or **Missed** |

- Overdue is a timing indicator and Passed or Missed a checkpoint's result; neither is an action's status (§3.4).
- In progress and Cancelled have no counterpart in today's work.

✅ **Resolved:** an action assigned to a clinician is also in their **Inbox**, under **To do** ([inbox.md](inbox.md)).

- Both places show the same action: a change of status, a reassignment or completing it shows in both.
- Opening it from the Inbox opens the patient on its problem.
- An urgent action follows the escalation paths ([monitoring.md](monitoring.md), "MON-040 — Escalation paths"); it never relies on the Inbox alone.

### CPL-026 — Up next

⚠️ **Not built** on the problem's card. The Overview's **Up next** card lists what's due for the whole patient ([patient-details-overview.md](patient-details-overview.md), "Up next").

Each problem shows its most relevant upcoming action as **Up next**, visible while the card is collapsed, whenever such an action exists.

- It comes from what's already recorded: the problem's actions, scheduled interventions, pending activities, pathway steps and documented reassessments. There's no separate next-action field to fill in.
- The product never makes up an action. ✅ **Resolved:** with none documented, the card says "No next action documented", whatever the problem's progress.
- ⚠️ **Assumption:** until prioritization rules exist (§9), "most relevant" is the soonest due, overdue first, as the Overview's Up next orders them. Both show due times the same way: "In 45 min", "Overdue 10 min" (CPL-050).

### CPL-027 — Clinical evidence

⚠️ **Not built.**

**Clinical evidence** links the patient's actual condition to the plan's goals and assessments. It comes from vitals, labs, the chart, devices, clinical assessments, relevant clinical events and verified intervention information.

- Evidence belongs to a problem and a goal, and shows beside the goal it supports.
- Readings update as new data arrives, each with its time and source.
- Evidence supports assessments and suggestions; it never overwrites a confirmed progress status.
- **View evidence** opens what's behind it, where it lives (the Timeline, Labs, the Chart) or in a side panel (CPL-005).
- Only the most relevant evidence shows; the care plan doesn't repeat the Timeline, Labs or Chart. What counts as relevant waits on the assessment rules (§9).
- Missing, stale or insufficient evidence says so, with the page's freshness rule ([patient-details.md](patient-details.md), "PD-120 — Freshness"). 🙋 How conflicting readings from different sources show (§5.1).

### CPL-028 — Recommendations

⚠️ **Not built** in the care plan, except a pathway's (CPL-021) and the Orders tab's order recommendations.

A **recommendation** proposes a change or an activity for a clinician to review. It can propose a problem, a goal, a goal's progress, a problem's overall progress, an intervention, a pathway or an action. It comes from Intercept or from a clinician.

Each holds: what it recommends; the clinical rationale; the supporting evidence; its source; the clinical context; what the reviewer can do.

```text
Recommendation
    ↓
Clinical review
    ├── Accept
    ├── Modify and accept
    └── Decline
```

- Accepting or modifying needs the clinical authority for that change (CPL-070). Accepted, it becomes the authorized change to the plan, or starts the documented workflow it needs; it never skips treatment authorization or order management.
- Each decision goes in the history (CPL-060).
- A recommendation never looks like an established decision, and the difference isn't color alone.
- There's no recommendations page. Each shows where its decision is made:
  - The Summary: the count, and the way to them (CPL-010).
  - A problem's card: the recommendations about that problem.
  - The Clinical problems section: recommendations to establish a new problem.
  - Pathways: recommended pathways with no established problem (CPL-023).
- ✅ **Resolved:** an intervention recommended as an order is the Orders tab's order recommendation: one record, shown on its problem and on the Orders tab, decided once in either place ([patient-details-orders.md](patient-details-orders.md)).
- ✅ **Resolved:** a recommendation nobody decides in time is **Elapsed**, by the Orders tab's rule. When it elapses is open there too.
- ✅ **Resolved:** a clinician without the authority to decide a recommendation can **route** it to one who has, as the APP's **Accept and route** does on the Orders tab. It stays Pending review, and the history records who routed it, to whom and when.

**Why:** a decision is best made beside the problem it changes, with its evidence; a separate queue would pull the clinician away from the plan.

### CPL-030 — Keep or transfer

A card after ~~the problems~~ Pathways (CPL-002): the decision as its title ("Keeping at Chadron"), its outcome ("Transfer avoided"), the reason, who decided and when, then "Checkpoints · 2 of 2 passed" with each checkpoint's due time, criteria and result (**Passed**, **Missed**, or how soon it's due: "In 45 min", "Overdue 10 min"), then what keeping the patient saved (the trip the family didn't make, the estimated transfer cost avoided, the ICU-level care delivered here).

### CPL-040 — The Overview's Care plan card

The plan's compact summary, in the Overview's grid beside Up next. ~~Rows, in order: the pathway (Needs review while suggested, its status once sent, with what it runs under it), keep or transfer ("2 of 2 checkpoints passed", Transfer avoided), then the plan's problems with their goal, interventions and status.~~ Rows as below. Four rows in all, about Up next's five in height; it never scrolls, and a narrow card shows fewer rows rather than cutting one. **View all · n** opens the Care Plan tab. No way into the pathway from the card: the tab's pathway blocks have it. A source line each at the bottom: Intercept's, and the record system's with when the plan was last reviewed. Before the plan arrives from the record system: "Care plan not received from the record system yet."

✅ **Resolved:** the card leads with the problems, in the tab's order (CPL-011), each with its overall progress and its Up next, so the card and the tab tell the same story. ⚠️ **Not built:** the card leads with the pathway and shows one goal per problem.

- ⚠️ **Assumption:** pathways under Pathways and keep or transfer follow the problems while rows remain, as the tab orders them.

### CPL-050 — Dates and times

Every time follows Patient details' rule ([patient-details.md](patient-details.md), "PD-120 — Freshness"): a time within the last 12 hours reads as a time ("8:10 AM"), anything older carries its date ("Nov 18, 8:10 AM"). How old something is reads as an age ("reviewed 9 hr ago", "Evaluated 8 hr ago"); what's due reads as how soon ("In 45 min", "Overdue 10 min").

### CPL-060 — Care Plan History

⚠️ **Not built,** except a problem's history (CPL-013).

The history carries the plan across shifts and handoffs, and keeps who decided what. It records:

- A problem established, changed or resolved.
- A goal established or changed.
- A progress assessment updated.
- An intervention changed.
- A pathway recommended, accepted, modified or declined.
- An action completed.
- A recommendation reviewed.
- A clinical update added (CPL-061).

Each event holds, where it applies: what changed; the old and new values; when; who; their role; their team; why (the **reason for change**); any context.

- **Two views of one record:** the **Care Plan History** (every event, newest first, from **View history** on the plan) and a **problem's history** (its own events, CPL-013). Never two copies.
- It holds decisions, assessments, meaningful changes and clinical updates. Raw readings stay in their tabs.
- A correction or amendment keeps what it corrects: the history shows both.
- 🙋 Which events also go on the Timeline's events lane (§10).

### CPL-061 — Clinical updates

⚠️ **Not built.**

Two kinds of words a clinician adds:

- **Reason for change:** why a decision, assessment, goal, intervention or pathway changed. Asked for with the change.
- **Clinical update:** an observation, context, concern, discussion or decision worth the team knowing, added any time, with no change to the plan.

**Add update** sits on the plan (CPL-002) and on each problem's card (CPL-012). The Intercept team and the hospital team can add one, as their permissions and access allow. Each is recorded with its author, role, team and time, and shows in the Care Plan History and, when it's about a problem, in that problem's history.

- A clinical update isn't a note: it isn't signed or filed as clinical documentation ([notes.md](notes.md)), and it doesn't repeat the record's documentation. ✅ **Resolved:** it stays Intercept's own and is never written back to the hospital's record; what belongs in the record is written as a note.
- ⚠️ **Risk:** urgent communication must never depend on a clinical update or a recommendation being read. Escalation, calls and messages stay the way to reach someone now ([monitoring.md](monitoring.md), "MON-040 — Escalation paths"; [messages.md](messages.md)).

### CPL-070 — Who can do what

⚠️ **Not built** as a configurable model; the prototype's defaults are in CPL-014 and CPL-022.

✅ **Resolved:** clinical authority is role-based and configurable per hospital, not set by which team someone is on. Three levels:

| Level | The clinician can |
|---|---|
| **View** | Read the care plan |
| **Contribute** | Add updates, propose changes, recommend activities |
| **Authorize** | Establish or change confirmed clinical decisions |

The capabilities the model has to grant one by one: view the care plan; add a clinical update; recommend a problem; establish a problem; recommend a goal; establish or change a goal; update or confirm progress; recommend a pathway; accept, modify or decline a pathway; recommend an intervention; manage an assigned action; resolve a problem.

- What Intercept clinicians and hospital clinicians may each do is set per hospital, from validated roles and the permissions granted.
- A user without a capability sees no button for it (as CPL-014). ✅ **Resolved:** a clinician without the authority to decide a recommendation can still route it to one who has (CPL-028).
- ⚠️ **Constraint:** the full matrix isn't set here; it comes from §9 "Clinical authority".

## 5. States

| State | What shows | What the clinician can do |
|---|---|---|
| Plan not received yet (a patient admitted minutes ago) | "Care plan not received from the record system yet.", then any pathways under **Pathways** | Review or open the pathways |
| No pathway | The problems only | Open a problem's details |
| A pathway Recommended, waiting for review | Its problem first, the block dashed, ~~**Needs review · 1**~~ counted in **Pending recommendations** | **Review pathway**; ~~press **Needs review**~~ press **Pending recommendations** to see only those |
| ~~Every problem Met~~ | ~~All of them, no Show met~~ | ~~Open a problem's details~~ |
| Every problem's overall progress Met | All of them, as active problems (CPL-011) | Update progress; resolve a problem, with the authority (CPL-018) |
| A problem or goal not assessed | **Not assessed**, never Not progressing | Update progress |
| Evidence stale or missing | The evidence marked stale or missing, by the freshness rule (CPL-027) | View evidence |
| No documented next action | "No next action documented" on the card (CPL-026) | Open the problem |
| A recommendation pending review | Marked as a recommendation, apart from established decisions (CPL-028) | Review it, with the authority; route it without |
| Resolving a problem with outstanding work | Its outstanding actions and active pathways, for review (CPL-018) | Complete, cancel, discontinue, keep or reassociate each, with the authority |
| A problem resolved | Gone from the list; in the Care Plan History | View history; reopen it, or add a new linked problem (CPL-018) |
| Pathway Completed | Grey **Completed**, why and when, nothing running under it | **Open pathway**; **Reopen** in the Pathway panel when it was marked |

### 5.1 Edge cases

What the PRD says for each, and what still needs a decision. None of these gets a clinical rule invented here.

| Case | What the PRD says | Open, or waiting on |
|---|---|---|
| A problem without a pathway | Shown like any other; interventions and actions don't need a pathway (CPL-019, CPL-025) | — |
| A problem with several goals | Each with its own progress; overall progress set by a clinician (CPL-016) | — |
| A problem with several pathways | Each a block in the card (CPL-020) | — |
| A pathway without an established problem | Under Pathways, Recommended or Active (CPL-023) | — |
| A goal met, the problem still active | The goal reads Met, the problem stays Active (CPL-018) | — |
| Goals progressing in different directions | Overall progress is the clinician's judgment, not a count (CPL-016) | — |
| Not enough evidence to assess | Not assessed (§3.4) | What counts as enough: §9 "Validated Clinical Assessment Rules" |
| Stale evidence | Marked stale (CPL-027) | Each reading's staleness limit: §9 |
| Conflicting data from different sources | — | 🙋 How it shows, and which source wins: §9 "EHR integration" |
| Several upcoming actions | Up next shows one (CPL-026); the Actions part lists all | Which one: §9 "Clinical prioritization" |
| Overdue actions | Marked Overdue, still Pending (§3.4) | — |
| No documented next action | "No next action documented" (CPL-026) | — |
| Recommendations awaiting confirmation | Marked, counted in the Summary, shown where decided; Elapsed when nobody decides in time (CPL-028) | When it elapses: as on the Orders tab |
| A clinician without the authority to confirm | No button to decide; they can route it (CPL-028, CPL-070) | — |
| A pathway completed, the problem still active | The problem stays Active (CPL-020, CPL-022) | — |
| Resolving a problem with open actions or running pathways | Each reviewed; nothing ends on its own (CPL-018) | Which may be kept, and who decides: §9 "Clinical authority"; where a kept action with no problem shows: CPL-OD-29 |
| A resolved problem comes back | Reopened, or a new linked problem (CPL-018) | Recurrence vs new episode: §9 "Validated Clinical Assessment Rules" |
| Correcting or amending past information | The history keeps both (CPL-060) | — |
| The patient worsens after progress was confirmed | — | 🙋 Whether a new reading against a confirmed status raises a suggested update, and how fast: §9 "Validated Clinical Assessment Rules" |

## 6. Accessibility

- ~~A problem's top row is a button named by the problem and its status ("Acute on chronic heart failure Progressing"), with `aria-expanded`; it stays inside the problem's heading, so heading navigation still lists the problems.~~
- Each problem is a region named by its heading (the problem), so heading and landmark navigation list the problems. Its **View history** button has `aria-expanded` and `aria-controls` pointing at the details.
- ~~**Show met (n)** says whether it's open (`aria-expanded`).~~
- A problem card's expand control says whether it's open (`aria-expanded`), and the problem's heading stays outside it, so heading navigation still lists the problems.
- A Summary indicator says whether its filter is on (`aria-pressed`), and the list's change is announced with its count.
- History times are `<time>` elements with the full date and time.
- Status is never color alone: every badge has its word, and so does each dimension (lifecycle, progress, Overdue, a recommendation).
- A side panel takes focus when it opens and returns it to what opened it; a modal confirmation does the same.
- The Pathway panel's **Mark completed** and **Reopen** are buttons; the banner announces the change (`role="status"`).

## 7. Acceptance criteria

- **CPL-AC-01:** Given a patient whose plan has a problem a pathway treats, the pathway shows inside that problem's card; given one whose problem isn't on the plan, it shows ~~under **Other pathways**~~ under **Pathways**, in Recommended or Active.
- ~~**CPL-AC-02:** A problem with a pathway that needs review is first, then Not progressing, Progressing, Met.~~
- **CPL-AC-02a:** Problems requiring attention come first, then Not progressing, Not assessed, Progressing, then active problems whose overall progress is Met.
- ~~**CPL-AC-03:** With some problems Met and some not, the Met ones are behind **Show met (n)** and open under the others; with every problem Met, all show.~~
- **CPL-AC-03a:** Every active problem shows, whatever its progress; a resolved problem doesn't, and its events are in the Care Plan History.
- **CPL-AC-04:** Clicking a problem's **View history** button opens its history, newest first, and its pathway's orders; clicking again closes them. Margaret Hayes's heart failure shows "Co-signed by Dr. Tom Weller", and Furosemide IV marked **Edited**.
- **CPL-AC-05:** **Review pathway** / **Open pathway** opens the Pathway panel on that pathway.
- **CPL-AC-06:** **Mark completed** in the Pathway panel turns the pathway **Completed** in the panel, the tab and the Overview's card, and logs it on the Timeline; **Reopen** turns it back to ~~**Active**~~ **In progress**.
- **CPL-AC-11:** Signed in as a Critical Care RN, the co-signed banner has no **Mark completed** and the Completed banner no **Reopen**; as an intensivist or APP, both show.
- ~~**CPL-AC-07:** When the problem a pathway treats is evaluated Met, the pathway reads "Completed: <problem> met" with when.~~
- **CPL-AC-07a:** When the problem a pathway treats is evaluated Met, the pathway keeps its status, and the problem stays Active.
- **CPL-AC-08:** A time older than 12 hours shows its date.
- **CPL-AC-09:** The Overview's card shows at most four rows and **View all · n** opens the tab.
- ~~**CPL-AC-10:** Pressing **Not progressing** shows only the Not progressing problems and hides keep or transfer; pressing it again shows everything. Each chip's count matches what it shows.~~
- **CPL-AC-10a:** Pressing a Summary indicator applies its filter and shows it as active; pressing it again returns to All. Each count matches what its filter shows, and an action or recommendation linked to several problems counts once.
- **CPL-AC-12:** Recording Progressing with a note on a Not progressing problem changes its badge at once, moves it after the Not progressing problems, and adds the evaluation, note included, to its history.
- **CPL-AC-13:** A proposed goal shows under the current one as **Proposed · Awaiting the attending**, and replaces it only once accepted; declined, the current goal stays and the history says why.
- **CPL-AC-14:** Signed in as a Critical Care RN, Update progress has Status and Note but no Propose a change.
- **CPL-AC-15:** A problem with three goals shows each goal's progress, and an overall progress that a clinician set; marking one goal Met doesn't change the overall progress.
- **CPL-AC-16:** A problem or goal with no assessment reads **Not assessed**, never Not progressing, and counts in no Not progressing figure.
- **CPL-AC-17:** A progress update Intercept suggests shows as a recommendation and changes no status until a clinician with the permission confirms it; the confirmed change is in the history with who and why.
- **CPL-AC-18:** Resolving a problem asks for confirmation in a modal and a reason; once resolved, it leaves the list and its goals, interventions, pathways, actions and assessments stay readable in the Care Plan History.
- **CPL-AC-19:** A collapsed card shows its problem's Up next when the problem has a documented upcoming action, and "No next action documented" when it has none.
- **CPL-AC-20:** Associating a pathway from Pathways with a problem moves it into that problem's card; it no longer shows under Pathways.
- **CPL-AC-21:** A recommendation shows apart from established decisions, by more than color, with its rationale, evidence and source; Accept, Modify and Decline are recorded in the history; a clinician without the authority sees no Accept.
- **CPL-AC-22:** **Add update** on the plan and on a problem records the update with its author, role, team and time; a problem's update shows in its history and in the Care Plan History, as one entry.
- **CPL-AC-23:** Resolving a problem with an overdue action and an In progress pathway lists both for review; nothing is cancelled or discontinued unless the clinician chooses it, a kept pathway shows under Pathways, and each choice is in the Care Plan History.
- **CPL-AC-24:** Reopening a resolved problem keeps its history; its goals and overall progress read Not assessed until a clinician reassesses them, and none of its completed interventions restarts.
- **CPL-AC-25:** An action assigned to a clinician shows in their Inbox's To do; completing it in the Inbox completes it on the problem's card and in Up next, and the other way round.
- **CPL-AC-26:** A clinician without the authority to accept a recommendation can route it to one who has; it stays Pending review, and the history records the routing.
- **CPL-AC-27:** The tab opens with every problem's card collapsed, those requiring attention and Not progressing included.

## 8. Open decisions

| ID | Question |
|---|---|
| CPL-OD-01 | ⚠️ **Gap (Figma):** the Care Plan tab and a problem's details aren't drawn; they follow the Overview's card style (`242:12310`). The Clinical Problem Card's collapsed and expanded states, the Summary and the Pathways section aren't drawn either (CPL-012). |
| CPL-OD-02 | ~~🙋 Who may **Mark completed** and **Reopen**: the prototype lets anyone signed in. Recommended: the intensivist and the APP (who can accept pathways), not the Critical Care RN (Requirements §4: can't sign orders).~~ ✅ **Resolved:** the intensivist and the APP only (CPL-022). |
| CPL-OD-03 | ⚠️ **Gap:** a pathway reopened after being marked Completed shows in the Timeline, not in its problem's history; the history only knows the latest completion. |
| CPL-OD-04 | ⚠️ **Assumption:** evaluations name a role ("Bedside nurse", "Charge nurse"), not a person, until the record system's evaluator is known per hospital. |
| CPL-OD-05 | ~~🙋 Whether a problem's details should also list the medications and notes about it. Needs those records tagged with the problem.~~ ✅ **Resolved:** no; the medications and notes that matter show as the problem's evidence (CPL-027), not as lists of their own. |
| CPL-OD-06 | 🙋 Whether a status recorded in Intercept is written back to the hospital's plan of care (and in which integration modes), or stays Intercept's own; and what the card shows when the record later says otherwise. Part of §9 "EHR integration". |
| CPL-OD-07 | 🙋 Who may record progress (the Critical Care RN too, as bedside nurses evaluate the plan today) and who may propose goal and intervention changes. Part of §9 "Clinical authority". |
| CPL-OD-08 | ~~🙋 Whether the hub may record **Met** without the attending, since Met closes the problem and completes its pathways.~~ ✅ **Resolved:** Met no longer closes the problem or completes its pathways (CPL-016, CPL-022). Who may **resolve** a problem is part of §9 "Clinical authority". |
| CPL-OD-09 | 🙋 Whether the hub may **add a problem** to the plan (from the Chart's problems, PRD Patient details PD-166), as a proposal like a goal change. The model has "recommend a problem" and "establish a problem" as separate capabilities (CPL-070). Part of §9 "Clinical authority". |
| CPL-OD-10 | ~~⚠️ **Decision needed:** the pathway's status words.~~ ✅ **Resolved:** Recommended replaces Suggested and Needs review, In progress replaces Active, Discontinued is added, and Awaiting co-signature is the state of its orders (§3.4). The alert, the Orders tab, the glossary and the code take them; the build doesn't yet. |
| CPL-OD-11 | ~~🙋 Whether a care plan recommendation can be **Elapsed** (no decision in time), as an order recommendation can.~~ ✅ **Resolved:** yes, by the Orders tab's rule (CPL-028). |
| CPL-OD-12 | 🙋 How an intervention's status (Planned, Active, On hold, Completed, Discontinued) comes from the orders and administration records behind it. Part of §9 "EHR integration": it depends on what each hospital's record exposes. |
| CPL-OD-13 | ~~🙋 How today's tasks, bundle elements, protocol checks and checkpoints map to actions and their statuses.~~ ✅ **Resolved:** a proposed default, one shared action model (CPL-025), pending clinical validation. |
| CPL-OD-14 | ~~⚠️ **Decision needed:** how clinical problems relate to the record's problem list (§3.3).~~ ✅ **Resolved:** their own list; a problem that is also a diagnosis names it, and the Chart's "care plan" column links to it (§3.3). |
| CPL-OD-15 | ~~⚠️ **Decision needed:** where keep or transfer goes in the tab's layout.~~ ✅ **Resolved:** a card after Pathways, until UI design (CPL-002). |
| CPL-OD-16 | ~~⚠️ **Decision needed:** what each Summary indicator counts.~~ ✅ **Resolved:** problems, not goals; each action and recommendation once (CPL-010). How soon an action counts as due waits on §9 "Clinical prioritization". |
| CPL-OD-17 | ~~🙋 Where Not assessed problems sit in the order.~~ ✅ **Resolved:** after Not progressing, before Progressing (CPL-011). |
| CPL-OD-18 | ~~🙋 Whether problems requiring attention, or Not progressing, start expanded.~~ ✅ **Resolved:** every card starts collapsed (CPL-012). |
| CPL-OD-19 | ~~⚠️ **Decision needed:** a problem's history in place or in a side panel.~~ ✅ **Resolved:** in place (CPL-013). |
| CPL-OD-20 | ~~🙋 What happens to a problem's open actions and running pathways when it's resolved.~~ ✅ **Resolved:** each is reviewed and decided; nothing ends on its own (CPL-018). Which may be kept, and who decides, wait on §9 "Clinical authority". |
| CPL-OD-21 | ~~🙋 Whether a resolved problem can be reopened, or comes back as a new problem.~~ ✅ **Resolved:** both, by a clinician's assessment (CPL-018). Recurrence vs new episode waits on §9. |
| CPL-OD-22 | ~~🙋 Whether a card with no documented next action says so.~~ ✅ **Resolved:** always: "No next action documented" (CPL-026). |
| CPL-OD-23 | ~~⚠️ **Decision needed:** one record for an intervention recommended as an order.~~ ✅ **Resolved:** one record, shown on the problem and on the Orders tab (CPL-028). |
| CPL-OD-24 | ~~⚠️ **Decision needed:** the Overview's Care plan card leads with the problems.~~ ✅ **Resolved:** it leads with the problems, their overall progress and Up next (CPL-040). |
| CPL-OD-25 | ~~🙋 Whether care plan actions assigned to a clinician also reach their Inbox.~~ ✅ **Resolved:** yes, in To do, as the same action (CPL-025, [inbox.md](inbox.md)). |
| CPL-OD-26 | ~~🙋 Whether clinical updates are ever written back to the hospital's record.~~ ✅ **Resolved:** no; they stay Intercept's own (CPL-061). |
| CPL-OD-27 | ~~🙋 Whether a clinician without the authority to accept a recommendation can send it on to someone who has.~~ ✅ **Resolved:** yes, they route it; it stays Pending review (CPL-028). |
| CPL-OD-28 | ⚠️ **Decision needed:** the Pathways section's **Active** group, now that its pathways read In progress. Recommended: name it **In progress** (CPL-023). |
| CPL-OD-29 | 🙋 Where an action kept after its problem is resolved shows when it isn't associated with another problem; it still counts in **Actions due** (CPL-018). |

## 9. Validation workstreams

⚠️ **Constraint:** none of these is defined. The PRD names what each must answer and assumes none of the answers; until one settles, the requirements that wait on it say so.

| Workstream | Must answer |
|---|---|
| **Validated Clinical Assessment Rules** | Which goals can be evaluated automatically; the evidence each needs; data sources; thresholds; assessment timeframes; what sustained achievement means; trends; missing, stale or unreliable data; conflicting evidence; what triggers a suggestion; clinical validation; who owns and governs the rules; versions and traceability. Foundational to Intercept's clinical intelligence (CPL-017). |
| **Pathway intelligence** | Pathway definitions and scope; preventive pathways; triggers; activation criteria; evidence requirements; association rules; clinical ownership; recommendation workflows; who may accept or modify; completion criteria (CPL-022 to CPL-024). |
| **Clinical authority** | Which clinicians, Intercept's and the hospital's, can establish problems, define goals, authorize interventions, confirm progress and resolve problems: the full matrix of CPL-070. |
| **Clinical collaboration** | Intercept's part in ICU rounds; the hospital team's access to Intercept Live; synchronous and asynchronous workflows; how recommendations are approved; who documents officially; urgent communication and escalation (CPL-015, CPL-061). |
| **EHR integration** | Whether structured problems and goals are available; interventions and orders; data freshness; the source of truth; synchronization; write-back permissions; conflicting information (CPL-OD-06). |
| **Clinical prioritization** | What makes an item require attention; a problem's urgency; an action's urgency; how Up next is chosen; overdue activities; which evidence is relevant; how recommendations are ranked (CPL-010, CPL-011, CPL-026). |

## 10. Dependencies on other PRDs

What other PRDs depend on this one. Where a decision here settled, the PRD that restates it now points to it; the rest wait on the decision named.

| PRD | What depends on this one | Resolution |
|---|---|---|
| [alert-maximized-modal.md](alert-maximized-modal.md) | The pathway's status words (Suggested, Awaiting co-signature, Active); accepting a pathway doesn't authorize its orders | ✅ **Resolved:** it takes the words of §3.4 (CPL-OD-10); its rows and the build don't yet |
| [patient-details-orders.md](patient-details-orders.md) | Recommendation outcomes (Elapsed); an order recommendation is also an intervention recommendation; the **Care pathway** class | ✅ **Resolved:** one record shown in both, care plan recommendations elapse by its rule, and a recommendation can be routed (CPL-028) |
| [patient-details-overview.md](patient-details-overview.md) | The Care plan card (CPL-040); **Up next** on the Overview and on each problem | The card is this PRD's (CPL-040), now leading with problems; both Up nexts read the same actions and words (CPL-026) |
| [patient-details-chart.md](patient-details-chart.md) | The problem list's "care plan" column (PDC-AC-06, PDC-OD-07) now has two dimensions: progress and lifecycle | ✅ **Resolved:** the column links to the care plan problem that names the diagnosis (§3.3). Showing the overall progress, and Resolved once resolved, is still to settle there |
| [patient-details.md](patient-details.md) | PD-167 (the tab's actions: chips, Show met); **Start pathway** in the Create menu | Rewrite PD-167 once the layout is designed; Start pathway lands under Pathways (CPL-023) |
| [patient-details-timeline.md](patient-details-timeline.md) | Which care plan events go on the events lane | Decide with CPL-060 |
| [notes.md](notes.md) | Clinical updates aren't notes; the A/P draws on the care plan | Kept apart: a clinical update is never written back (CPL-061) |
| [inbox.md](inbox.md) | Care plan actions assigned to a clinician | ✅ **Resolved:** an assigned action is in the clinician's To do, as the same action (CPL-025). Which kind and filter chip it shows under is the Inbox's to settle |
| [care-team.md](care-team.md) | The two teams actions are assigned to | Use its names: the hospital team, the Intercept team |
| [prds/glossary.md](glossary.md) | The model's terms | Updated with each decision; naming conflict 13 (the pathway's status words) is settled |
