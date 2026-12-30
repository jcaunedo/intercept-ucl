---
requirements: [OE-01, OE-03, OE-04, OE-06, OE-07, OE-08]
status: proposed — confirm with Intercept
---

<!--
Created: Nov 25, 2026
Created by: Julio Caunedo
Last updated: Dec 30, 2026
Latest update: every column of the active orders sorts from its heading, inside each type, and a third click goes back to the record's order ("PDR-060 — Active orders"). Why: what isn't under way yet, or was ordered last, can be brought to the top of its type in one click.
Recent updates: On Dec 28, 2026, **Status** became the second column of the active orders, right after the order, so whether it's active, collected or pending is read next to its name. On Dec 15, a care pathway an alert suggests started showing here while it's undecided, with **Review pathway** ("Care pathways from an alert"); an APP's order that needs supervision came to route to the intensivist, who co-signs or declines it here ("PDR-062 — Scope of practice"); and the active orders became a grid in the Medications tab's format with the app's filter bar.
Scope: The Orders tab of Patient details in Intercept Live (`OrdersSection`, src/layouts/intercept-live/patient-details/sections/orders-section.tsx): the AI agents' order recommendations and what the clinician decides on them, the patient's active orders from the hospital's EMR, and who may act on them. Moved out of PRD Patient details (§9 "Orders", its PDR-171 row in "3.2.1 Tab review", the Orders row of "Care plan and activity", PDP-AC-11 (now PDR-AC-01), PDP-AC-12 (now PDR-AC-02), PDP-OD-09 (now PDR-OD-01)).
Purpose: One place for what the Orders tab shows and does, and for the scope-of-practice rules on it, so they aren't spread across the page's PRD or reopened.
-->

# Patient details — Orders

**Location:** Intercept Live › a patient's page (Patient details) › **Orders** tab, after Medications; also reached from the Overview's Recent orders card  
**Audience:** Intensivists, APPs and Critical Care RNs  
**Description:** The order recommendations Intercept's agents make for the patient, to accept, modify or decline, and the patient's active orders from the hospital's EMR, read-only.  
**Source:** `src/layouts/intercept-live/patient-details/sections/orders-section.tsx` (`OrdersSection`), with UCL's `SectionCard`, `Table`, `GridSection`, `FilterBar`, `SearchInput`, `NoData` and `SourceLabel` and the shared parts in `patient-details/section-parts.tsx` (`formatWhen`, `freshness`, `matchesSearch`); rendered by `patient-details.tsx` (`sectionContent`); the Overview's Recent orders card in `patient-overview.tsx` (`RecentOrdersCard`); sample data in `patient-details/sample-data/sample-orders.ts`  
**Status:** Draft — built in the prototype (recommendations with Accept, Modify and Decline; read-only active orders), a suggested pathway's order set, the APP's co-signature route and what follows an Accept included, pending clinical and product validation. No Figma: the tab was drafted from this PRD (DESIGN.md "Intercept Live › Patient details", Sections). The actions proposed in PDR-171 aren't built.

---

## Purpose

From the hub, the clinician sees what's ordered for the patient at the hospital, and what Intercept's agents recommend adding, with the evidence and protocol behind each. The intensivist or APP decides on each recommendation; a recommendation never becomes an order on its own (Spec §8.5). What's accepted goes to the hospital's EMR for signature where the hospital allows write-back, so the order of record stays the hospital's.

ℹ️ Related specs: the page itself (header, tabs, panels, freshness, data depth, page states, accessibility, audit) is in [patient-details.md](patient-details.md); how a pathway's order set is suggested, edited, accepted and co-signed in the alert is in [alert-maximized-modal.md](alert-maximized-modal.md), "5. Requirements" (AMM-014, AMM-015); how a pathway attaches to the care plan and shows its orders is in [care-plan.md](care-plan.md), "3.5 How a pathway moves today"; the patient's medications are in [patient-details-medications.md](patient-details-medications.md).

## Reaching the tab

- **The tab row** of Patient details, in the page's tab order ([patient-details.md](patient-details.md), "3.2 Regions").
- **The Overview's Recent orders card:** the newest active orders with their status, and links that open this tab: "n to co-sign" (an APP's orders waiting for this intensivist), "n recommendations" (shown while any wait for a decision, suggested pathways included) and **All orders**.
- **The Inbox:** **Review** on an order **To co-sign** opens this tab ([inbox.md](inbox.md), "INB-023 — Row actions").
- **Up next** on the Overview lists an open recommendation that has a due time. PDP-163 proposes that it opens the recommendation here; not built.
- **New order** in the header's Create menu opens Order Entry with the patient in context, not this tab ([patient-details.md](patient-details.md), "PDP-014 — Header actions").

The page's link, Back and the patient switcher are the page's ([patient-details.md](patient-details.md), "3.1 Entry points"). ℹ️ In the prototype the tab is in the page's address (`tab=orders`), so a reload or a shared link opens it.

## What it shows

Two parts, in this order:

1. **Recommendations**, a card ("2 open · 1 to co-sign" beside the heading): an APP's orders waiting for this intensivist's co-signature, the care pathways to review, the open recommendations, then the agents that checked and found nothing to recommend, then **Addressed**, the ones decided or elapsed, newest first.
2. **Active orders**, a grid with no card around it, with their source and age beside the heading ("Meditech · 2 min ago").

Recommendations come first because they're the only thing on the tab the clinician has to decide.

## Order recommendations

### PDR-061 — Order recommendations

Suggestions from the Order-Entry Suggestion Agent and the Vent-Order Mismatch Agent (Spec §8.3, §8.5), in their v1 classes only: vent-order alignment, sepsis-bundle alignment, electrolyte replacement, glucose-management enrollment.

A specialist's recommended orders join them as recommendations too, for the clinician who requested the consult: the chip reads who recommended it ("Recommended by Allison Nolan, MD, Neurology") instead of an agent, with the same Accept, Modify and Decline ([specialty-care-access.md](specialty-care-access.md), "4.5 The recommendation"). An agent's limits (classes, insulin) don't apply to them; the hospital's sign-off rules do.

Each order and each monitoring step of a delivered recommendation is its own recommendation card (a monitoring step as a nursing order would be); a follow-up and the disposition stay on the consult's card and need no decision, and a suggestion the care already covers isn't shown here. On the card, a teal chip with a stethoscope, "Recommended by Thomas Garrison, MD, Cardiology", replaces the agent chip; the specialist's impression is the reason; there's no evidence list (the impression holds it); and "Cardiology consult · Recommendation 1 · Order" replaces the class and protocol. Accept, Modify and Decline work as on any recommendation, and the decision shows on the consult's card and among its steps (SCA-052). Once decided it moves to the addressed list, "Recommended by …" kept.

| Element | Requirement |
|---|---|
| **Look** | A recommendation, never an order: agent chip, "Recommendation", dashed edge (as AI rows in the triage queue, MON-023) |
| **Evidence** | The values that triggered it, with sources and times |
| **Protocol** | Which protocol it comes from: the hospital's, Intercept's curated one, SEP-1, or the glycemic system's criteria (Spec §8.5) |
| **Actions** | Accept, Modify, Decline with rationale. Each outcome is recorded as taken, declined with rationale, or elapsed (Spec §8.2 three-state telemetry) |
| **After Accept** | Integrated, where the hospital permits write-back: the order goes through write-back with the clinician's approval and is audited. Otherwise the clinician completes it in the hospital EMR (Spec §5.5) |

- Never places an order by itself (Spec §8.5).
- Insulin dosing is never proposed outside an integrated glycemic management system (Spec §8.5).
- ⚠️ **Constraint:** in material Intercept shows externally, "complete it in the hospital EMR" may not be depicted as a deep-link or screen-operated fallback (Brief, "Show the sanctioned integration story"). The prototype shows the Integrated write-back path (PDP-134).

### An open recommendation

Each open recommendation is a card, two side by side where the tab is wide, showing:

- The agent ("AI · Order-Entry Suggestion"), "Recommendation", and how long ago it was suggested ("Suggested · 2 min ago").
- What it proposes ("Repeat lactate"), the order in full as it would be written ("Lactate, whole blood · once"), and the time it's due by, when it has one ("by 2:14 PM").
- Why, in a sentence ("The initial lactate was over 2, so SEP-1 asks for a repeat within 6 h of time zero.").
- **Evidence:** each value that triggered it with its source and age ("Lactate 4.1 · Lab · 35 min ago").
- Its class and protocol: "Sepsis bundle · CMS measure: SEP-1", "Electrolyte replacement · Hospital protocol: Sidney electrolyte replacement". A care pathway's order set accepted in an alert shows as the class **Care pathway** (DU-23; "Care pathways from an alert", below).
- Where the hospital allows write-back, "Goes to Laura Mitchell for signature in Meditech" beside the buttons: the patient's attending of record.

### Accepting, modifying and declining

- **Accept** records the recommendation as taken by the clinician. Where the hospital allows write-back, ~~it's sent to the EMR for signature~~ it's sent to the hospital's physician for signature: its line under **Addressed** reads "Accepted by you · 2:14 PM" and "Sent to Laura Mitchell for signature · 2:14 PM", then "Signed in Meditech by Laura Mitchell · 2:21 PM" once signed.
- ✅ **Resolved:** once signed, the order joins **Active orders**, ordered by the clinician and co-signed by who signed ("Joanna Smith, co-signed by Laura Mitchell"). Until then it isn't in the list. A ventilator set back to its order adds none: the order it matches is already active.
- ✅ **Resolved:** a decision is the patient's, not the tab's. It's the same wherever the recommendation shows (this tab, the Overview, the Inbox, the Live feed), and it's kept when the clinician leaves the page or reloads it. Each step (accepted, co-signed, signed, declined) is in the patient's activity with who and when.
- The clinician's own name reads "you" under **Addressed**.
- **Modify** opens the order's text in place, under the buttons. **Accept with changes** is enabled only once the text differs from the recommendation; the outcome reads "Accepted with changes", with the order as accepted. **Cancel** leaves the recommendation open, unchanged.
- **Decline** opens "Why decline?" in place. **Decline recommendation** is enabled only once a reason is written, so every decline carries its rationale; the outcome reads "Declined by you · 2:25 PM" with the reason in quotes. **Cancel** leaves it open.
- **Elapsed:** a recommendation nobody decided in time moves to **Addressed** as "Elapsed · no action by 9:10 AM".
- 🙋 **Open question:** when a recommendation elapses: its due time, a window per class, or the end of the shift. The build only shows the sample's elapsed ones.
- ℹ️ In the prototype the hospital's signature arrives about 4 seconds after the order is sent, and decisions last until the browser tab closes or Reset prototype. A decision on a specialist's recommendation lasts as long as its consult, so a reload clears it.

### When no agent has anything to recommend

An agent that checked the patient and found nothing to recommend says so, and why, under the open recommendations, so silence has a reason: "Vent-Order Mismatch · No mismatch. Settings match the active order: AC/VC, rate 22, tidal volume 420 mL, FiO₂ 60%, PEEP 10. Checked 2 min ago."

### Care pathways from an alert

✅ **Resolved:** a pathway an alert suggests is an order set, and it shows under **Recommendations** while nobody has decided it (DU-23), before the open recommendations:

- **What it shows:** "AI · Care pathway", "Recommendation" and when it was suggested; the pathway's name and the alert behind it; each order with its dose and the value it's based on; the protocol it comes from.
- **Review pathway** opens the page's Pathway panel, the one the Care Plan tab opens, where each dose can be edited and the set accepted or declined. The set is decided there, not on this card, so it's read before it's accepted. Beside the button: "Once accepted, goes to Dr. Laura Mitchell for co-signature".
- A Critical Care RN gets **Open pathway**, to read it.
- It never suggests what the patient's record rules out: an order already given or declined, or a drug they're allergic to. ⚠️ **Gap:** this is true of the sample data only; the check itself is PRD Order entry's ORE-020 and ORE-021, not built.

A pathway accepted in an alert ([alert-maximized-modal.md](alert-maximized-modal.md), "5. Requirements", AMM-015) shows here too, from Recommendations › Addressed to Active orders:

| Part | Where | What it shows |
|---|---|---|
| **Orders** | Recommendations › Addressed, and Active orders | The pathway as a **Care pathway** recommendation: accepted by the intensivist (with the edited dose), sent for signature, then signed by the local physician (OE-03, OE-04); once co-signed, its orders are Active, ordered by the intensivist and co-signed by the local physician |

- ⚠️ **Gap:** an order the pathway replaces isn't discontinued: Furosemide IV 120 mg is Active beside the earlier furosemide order.
- ℹ️ The rest of what a pathway leaves on the page (the care plan, the activity, the note) is in [patient-details-overview.md](patient-details-overview.md), "Care plan and activity" and [care-plan.md](care-plan.md).

### Order recommendations on the care plan

An intervention the care plan recommends as an order is this tab's order recommendation: one record, shown on its problem in the Care Plan tab and here, decided once in either place ([care-plan.md](care-plan.md), "CPL-028 — Recommendations"). Its outcome reads the same in both, Elapsed included; care plan recommendations elapse by this tab's rule. ⚠️ **Not built.**

## Active orders

### PDR-060 — Active orders

Active orders aggregated from the hospital EMR: type, details, ordering clinician, time, status and source (Spec §5.5 "read-only visibility into active orders").

- Under the filter bar, a line says they're read-only: "Orders from Sidney Regional are read-only here."
- The orders are grouped by type, each type's count on its filter chip: Medications, Labs, Imaging, Respiratory, Nursing, Diet. A type with no orders isn't shown.
- ~~The list is a table in a card, each order's details under its name.~~ ✅ **Resolved:** one grid in the Medications tab's format ([patient-details-medications.md](patient-details-medications.md), "What it shows"): the column headings once, each type's name in a band, then a row per order on one line.
- The columns are **Order**, **Status**, **Details**, **Ordered by** and **Ordered**: each order shows its name, its status as the EMR names it (Active, Collected, Scheduled, Pending), its details ("Vancomycin", "1,250 mg IV every 12 h · pharmacy to dose"), who ordered it and when.
- ✅ **Resolved:** Status is second, right after the order, as on the Patients and Marketplace tables ([marketplace.md](marketplace.md), "MKT-008 — Status is the second column on every table", which has the full rationale). Whether an order is active, collected or still pending decides whether the rest of the row matters, so it's read next to the name; last, it was the farthest from it and the first column out of view when a narrow grid scrolls sideways.
- ✅ **Resolved:** every column sorts: a click on its heading sorts by it, a second reverses it and a third goes back to the record's order, as on every table of the app ([marketplace.md](marketplace.md), "MKT-009 — Every column sorts"). The types stay in their order and each sorts inside itself. **Order** and **Details** go A–Z; **Status** puts what isn't under way yet first (Pending, Scheduled, Collected, Active, then any other word the EMR has); **Ordered by** goes by last name; **Ordered** starts with the latest.
- ⚠️ **Gap:** OE-08 asks the list to reflect each order event from the EMR (new, modified, discontinued, PRN to scheduled, past due, not given). The list shows each order's current status only.

### Finding an order

✅ **Resolved:** the filter bar the Medications tab and every other list use, under the **Active orders** heading. It filters the active orders only; the recommendations always show.

- **Filter chips:** **All**, then a chip for each type the patient has orders of, each with how many it holds ("Labs · 2"). One is on at a time, All to start. Another chip shows only its type, and clicking it again goes back to All. The counts are the totals, whatever the search.
- **Search orders** narrows the list by the order's name and details as the clinician types. A type the search empties is left out; when nothing matches: 'No orders match "xyz".'

### PDR-171 — Acting on an active order

From the tab review ([patient-details.md](patient-details.md), "3.2.1 Tab review: what each tab lets the clinician do", under PDP-160 to PDP-162):

- **Today:** Recommendations: Accept, Modify, Decline and, for an APP's order, Co-sign.
- **Made actionable (proposed):** An active order gets **Discontinue** and **Modify**, as recommendations for the hospital's sign-off in Overlay mode or as orders where Integrated.

## Scope of practice

### PDR-062 — Scope of practice

For an APP, orders that need the supervising intensivist's sign-off say so before Accept, name the supervisor, and route for co-signature (Spec §3.2). An RN sees recommendations read-only, or not at all. ⚠️ **Decision needed:** which (PDR-OD-01).

- **The APP:** a recommendation that needs co-signature says so on its card before any button: "Needs co-signature by Joanna Smith, your supervising intensivist. Accepting routes it to them." Its button reads **Accept and route**, and once accepted ~~the outcome reads "Sent to Meditech for co-signature by Joanna Smith"~~ it moves to **Addressed** with an **Awaiting co-signature** badge and "Waiting for Joanna Smith to co-sign". A recommendation that doesn't need co-signature is accepted as the intensivist's are.
- ✅ **Resolved: the supervising intensivist's side.** The order waits for them first under **Recommendations**, with the same evidence and protocol: "Accepted by James Turner, APP, at 6:20 PM. It isn't ordered until you co-sign it." **Co-sign** sends it to the hospital's physician, as their own orders go; **Decline** asks for a reason, and the record keeps who had accepted it. It's also in their Inbox as **To co-sign** ([inbox.md](inbox.md), INB-001). Only the supervising intensivist the order names sees Co-sign.
- ✅ **Resolved:** an APP's order needs both signatures: the supervising intensivist's, then the hospital physician's, as the intensivist's own orders do ([order-entry.md](order-entry.md), "ORE-030 — Two routes"). It isn't active until both have signed.
- ℹ️ In the prototype, the Sidebar's Prototype menu › **Signed in as** switches between Joanna Smith (intensivist) and James Turner (APP), to show both sides.
- ⚠️ **Discrepancy:** the build already shows the Critical Care RN the recommendations read-only, with "View only. An intensivist or APP accepts or declines recommendations." and no buttons, ahead of PDR-OD-01.

Order actions are for intensivists and APPs only, as the page's role rule says ([patient-details.md](patient-details.md), "17. Multi-tenant, authorization and audit", PDP-132).

## Who can do what

| Capability | Intensivist | APP | Critical Care RN |
|---|---|---|---|
| See active orders | ✓ | ✓ | ✓ |
| See order recommendations | ✓ | ✓ | Read-only, or not at all (PDR-OD-01; built read-only) |
| Accept, Modify or Decline a recommendation | ✓ | ✓; one that needs sign-off routes to the supervising intensivist | — |
| Co-sign an APP's order | ✓, the one who supervises it | — | — |
| Review a suggested pathway | ✓ | ✓ | Read-only |
| Discontinue or Modify an active order (proposed, PDR-171) | ✓ | ✓, routed for co-signature where required | — |

A role that can't take an action doesn't see its button (PDP-162).

## States

| State | What shows | What the clinician can do |
|---|---|---|
| No order data for the patient | "No orders yet" and "Active orders and order recommendations will appear here." | Other tabs |
| No open recommendations | "No open recommendations for this patient.", then any agent checks and Addressed | Read what was addressed |
| An APP's order waits for this intensivist | The order first, with who accepted it and when; "n to co-sign" beside the heading | Co-sign, or Decline with a reason |
| The APP's order waits for co-signature (the APP's view) | Under Addressed: "Waiting for Joanna Smith to co-sign", **Awaiting co-signature** | — |
| No active orders | "No active orders from Sidney Regional.", with no filter bar | — |
| The search matches nothing | 'No orders match "xyz".' | Change or clear the search |
| The hospital doesn't allow write-back | No "Goes to … for signature"; Accept records the decision only | Accept, Modify, Decline |
| Signed in as a Critical Care RN | The recommendations read-only, with the View only line | Read them |
| The hospital's feed is delayed, offline, or the patient discharged | The page's banners and rules ([patient-details.md](patient-details.md), "PDP-122 — Page states") | As the page allows |

- ⚠️ **Discrepancy:** where the hospital doesn't allow write-back, the Design Update spec's DU-23 (Proposed) asks the tab to say "Complete in hospital EHR", while PDR-061's Constraint keeps any "complete it in the hospital EMR" path out of material shown externally. The build says nothing in that case. The notice's wording, if any, follows the page's data-depth rule ([patient-details.md](patient-details.md), "PDP-121 — Data depth").

## Dates and times

Times follow the page's rule ([patient-details.md](patient-details.md), "PDP-120 — Freshness"): an active order's time reads as a time within the last 12 hours ("8:10 AM") and with its date before ("Nov 18, 8:10 AM"); a recommendation's age reads as an age ("Suggested · 2 min ago").

- ⚠️ **Discrepancy:** the outcome lines under **Addressed** ("Accepted by you · 2:14 PM", "Elapsed · no action by 9:10 AM", "Signed in Meditech …") show a bare time whatever its age, where PDP-120 asks for the date after 12 hours.

## Accessibility

The page's rules apply ([patient-details.md](patient-details.md), "Accessibility"). On this tab:

- Recommendations and Active orders are regions named by their headings; each recommendation's title is a heading under them, and Addressed has its own.
- A recommendation is told apart by words, not only its dashed edge: the agent chip and "Recommendation".
- The Modify and Decline forms open in place with labeled fields ("Order", "Why decline?"); their submit buttons stay disabled until there's something to send.
- The active orders table has a caption screen readers hear ("Active orders from Meditech, by type"), and each type is a row group. On a narrow page the grid scrolls sideways and keeps every column.
- The filter bar is a group named "Active order filters"; each chip is a toggle button, pressed while on; the search field is named "Search orders".
- Status is always a word (Active, Collected…), never color alone.

## Acceptance Criteria

| ID | Criterion |
|---|---|
| PDR-AC-01 | An order recommendation records its outcome as taken, declined with rationale or elapsed. (was PD-AC-11) |
| PDR-AC-02 | An APP sees which recommendations need co-signature before accepting; an RN can't accept one. (was PD-AC-12) |
| PDR-AC-03 | Every recommendation shows its agent, "Recommendation", its evidence with source and age, and its protocol; none becomes an order without a clinician's Accept. |
| PDR-AC-04 | No recommendation proposes insulin dosing. |
| PDR-AC-05 | **Decline recommendation** stays disabled until a reason is written; **Accept with changes** stays disabled until the order differs from the recommendation. |
| PDR-AC-06 | Where the hospital allows write-back, an accepted recommendation shows "Sent to {physician} for signature", then "Signed in {EMR} by {physician}" once signed, and is then in Active orders. |
| PDR-AC-07 | An agent with nothing to recommend says so and why. |
| PDR-AC-08 | Active orders are read-only, grouped by type with counts, each with its status right after its name, then its details, who ordered it and when. |
| PDR-AC-09 | A decision on a recommendation survives a reload and shows on the Timeline's events lane (PDP-161). |
| PDR-AC-10 | Picking **Labs** shows only the lab orders; **All** shows every type. Typing in **Search orders** leaves out the types with no match; with no match anywhere, the list says so with the search text. The recommendations don't change. |
| PDR-AC-11 | A pathway an alert suggests is listed with its orders while undecided; **Review pathway** opens the Pathway panel with Accept and Decline. |
| PDR-AC-12 | Signed in as James Turner, APP, **Accept and route** on Sarah Miller's repeat lactate shows "Waiting for Joanna Smith to co-sign", and the lactate isn't in Active orders. |
| PDR-AC-13 | Signed in as Joanna Smith, Emily Carter's potassium waits first with "Accepted by James Turner, APP"; **Co-sign** sends it on, and once signed it's in Active orders as "James Turner, co-signed by Joanna Smith". |
| PDR-AC-14 | Given the active orders, when a column's heading is clicked, then the orders sort by it inside each type, a second click reverses them and a third goes back to the record's order. |

## Open Questions

| ID | Question | Owner |
|---|---|---|
| PDR-OD-01 | 🙋 Whether an RN sees order recommendations (read-only) or not at all. (was PD-OD-09) | Clinical / Product |
| PDR-OD-02 | 🙋 When a recommendation elapses, and whether the clinician is told before it does. | — |
| PDR-OD-03 | 🙋 What the tab says where the hospital doesn't allow write-back: DU-23's "Complete in hospital EHR", or a data-depth notice that keeps within PDR-061's Constraint. | — |
| PDR-OD-04 | 🙋 Whether an order a pathway replaces is discontinued with it, and who signs that. | — |

### Settled

Their rules are in the sections named here; the IDs stay so they're never reused.

- **PDR-OD-05** → PDR-062

## Out of scope

- Writing a new order (search, order sets, the basket, sign; OE-02, OE-04, OE-05): Order Entry, opened from the header's **New order** ([patient-details.md](patient-details.md), "PDP-014 — Header actions"), defined in [order-entry.md](order-entry.md).
- Reviewing, editing and accepting a pathway's order set: [alert-maximized-modal.md](alert-maximized-modal.md) and the page's Pathway panel ([care-plan.md](care-plan.md)).
- The patient's medications as given and the pumps' rates: [patient-details-medications.md](patient-details-medications.md).
- Being the order record: the hospital's EMR ([patient-details.md](patient-details.md), "23. Out of scope").
