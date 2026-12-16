---
requirements: [VS-01, VS-02, VS-03, VS-04, VS-05, VS-06, VS-07, VS-08, WF-03, AL-01, OE-03, BR-03, BR-09]
status: proposed — confirm with Carlos
---

<!--
Created: Nov 13, 2026
Created by: Julio Caunedo
Last updated: Dec 16, 2026
Latest update: the compliance summary per hospital is specified and built in the prototype, above the filters (VSP-004, VSP-AC-05 to VSP-AC-09), and it stays when nobody is on sepsis watch (VSP-003). Its open questions are for Carlos and the clinical team (VSP-OD-05 to VSP-OD-09). Why: VS-08 is one line in the requirements spec, so what counts as a case on time had to be written down, and seeing it helps settle where it goes. The hospital's own protocol steps link to PRD Client Administration (CLA-060).
Recent updates: On Dec 15, the compliance summary (VS-08) came into scope as a light summary, since the requirements spec confirms it for this phase and defers only Compliance & Reporting. On Dec 07, the page took every patient with a sepsis status from their record (Sepsis risk, Sepsis suspected or Sepsis confirmed), ranked by who needs a sepsis action first, with no Sort menu (VSP-001, VSP-002).
Scope: The Virtual Sepsis page in Intercept Live (Sidebar › Protocols › Virtual Sepsis): which patients it lists, how it shows them, and what it doesn't do yet. Governs the "Virtual Sepsis" page in `monitoring/monitoring.tsx` and its compliance summary (`monitoring/sepsis-compliance.tsx`). The patient's own Sepsis tab is PRD Patient details'.
Purpose: the page was built on Nov 13, 2026 from the Monitoring page; this PRD records what it does and lists what the spec asks of it that's still open.
-->

# PRD — Virtual Sepsis

**Product:** Intercept Live — Virtual Care OS  
**Module:** Virtual Sepsis ★ (Spec §5.9), with the Sepsis Sniffer (§8.1) and the Sepsis Tracker (§8.2)  
**Name:** **Virtual Sepsis**, the page. A patient on it is **on sepsis watch**  
**Surface:** Sidebar › Protocols › Virtual Sepsis  
**Audience:** Intensivists, APPs and Critical Care RNs; intensivists and APPs confirm or exclude sepsis  
**Version:** 0.1  
**Status:** Draft — pending clinical and product validation  
**Last updated:** December 16, 2026

---

## 1. Overview

Virtual Sepsis is where the clinician sees every patient the platform is watching for sepsis, across their hospitals, in one place.

The spec makes Virtual Sepsis the first Intelligence-layer module: it "continuously screens patients for sepsis … using CMS SEP-1 bundle criteria as the regulatory baseline; tracks identified patients through the three-and-six-hour bundle windows" (Spec §5.9). The Sepsis Sniffer finds candidates and the clinician confirms or excludes them (VS-01, VS-03); the Sepsis Tracker follows confirmed cases through the bundle (VS-04 to VS-06).

The page is reached from **Protocols**, which lists it, not from its own Sidebar row; a **Protocols › Virtual Sepsis** breadcrumb sits over its summary, and the Sidebar keeps Protocols current (PRD Sidebar NAV-044).

**The page is Monitoring, narrowed to sepsis.** It shows the same live monitoring cards, hospital tabs, filters and views as Monitoring, for the sepsis patients only. Each patient's sepsis detail (criteria, Time Zero, bundle elements, prompts) is in Patient details › Sepsis, which the page opens.

### 1.1 Objectives

| Objective | What it means here |
|---|---|
| **One list of sepsis patients** | Every patient on sepsis watch, across the clinician's hospitals, without filtering the Census by hand. |
| **Live, not a report** | The same live vitals and alerts as Monitoring, so deterioration shows on the patients most at risk. |
| **One click to the case** | Each card opens the patient's page, where the sepsis case and its bundle are. |

### 1.2 Out of scope

- The patient's sepsis case itself (criteria, confirm or exclude, Time Zero, bundle elements, prompts): Patient details › Sepsis (PRD Patient details).
- Protocol customization per hospital (Spec §5.9, CA-04): [client-administration.md](client-administration.md) ("CLA-060 — The hospital's sepsis protocol").
- Formal compliance reporting (the SEP-1 abstraction and value-based-purchasing reports): Compliance & Reporting (Spec §5.12), deferred this phase. The light compliance summary per hospital (VS-08) is in scope: see VSP-004.

### 1.3 Source documents

| Document | What it gives this page |
|---|---|
| System spec §5.9 Virtual Sepsis ★ | Purpose, capabilities, users (Intensivist, APP, Critical Care RN, Client Admin) |
| System spec §8.1 Sepsis Sniffer, §8.2 Sepsis Tracker | Candidates "presented in the Virtual Sepsis screening queue"; bundle tracking and prompts |
| Requirements spec §5.9 (VS-01 to VS-08), WF-03 | What the module must do; the sepsis early-catch workflow |
| PRD Monitoring | The page this one reuses |
| PRD Patient details | The Sepsis tab |
| Design update spec §2 | Hospital isolation: no cross-hospital comparisons (VSP-004) |

## 2. Users and use cases

| ID | Use case | Who |
|---|---|---|
| VSP-UC-01 | **See everyone on sepsis watch.** At the start of a shift or after a page, the clinician sees every sepsis patient across their hospitals at once. | Intensivist, APP, Critical Care RN |
| VSP-UC-02 | **Notice who's getting worse.** Live vitals, scores and alerts on each card show which sepsis patient needs attention first. | Intensivist, Critical Care RN |
| VSP-UC-03 | **Open the case.** From a card, the clinician opens the patient's page to confirm or exclude a candidate, or to move the bundle on. | Intensivist, APP |

## 3. Page

### VSP-001 — Who's on the page

A patient is on the page when they have a **sepsis status**, from their record: **Sepsis risk** (Sepsis Sniffer's indicators, no case yet), **Sepsis suspected** (a case being evaluated) or **Sepsis confirmed** (a validated case the Tracker follows) (PRD Patient card PC-086). The census flag is gone.

The page lists those patients from the Monitoring panel, with their alerts, and shows only the hospitals they're at.

- A rejected or excluded case has no status, so the patient leaves the page; whether they should stay a while with their state shown is still VSP-OD-02. Whether they leave it, leave it after a while, or stay with their state shown is open (VSP-OD-02).
- ℹ️ In the prototype's default story: Carter, Emily (Sepsis risk); Harris, William and Miller, Sarah (Sepsis suspected); Moore, Patricia (Sepsis confirmed), all at Sidney Regional. Medina, Rosa (Scenario 3) joins, Sepsis confirmed, when her scenario opens her case.

### VSP-002 — Monitoring's cards

The page uses the **monitoring card** (PatientMonitoringCard), as Monitoring does, with everything Monitoring has:

| Part | On this page |
|---|---|
| **Hospital tabs** | All hospitals, then each hospital with a sepsis patient, with its patient count and active alert count |
| **Heading** | The panel summary, e.g. "3 patients at Sidney Regional · 1 active alert" |
| **Filter bar** | Search and Filters (an icon button right of the search), then My patients, Active alerts, Ventilated, Rising score, Outside limits (Monitoring's chips but Sepsis, which every patient here has); the views, no Sort menu (the order is always the one below) |
| **Order** | By who needs a sepsis action first, as Monitoring's Sepsis chip ranks them (PRD Monitoring MON-013): a patient with an **overdue bundle element**, then **Sepsis suspected**, **Sepsis risk**, **Sepsis confirmed**; within each, the one flagged longest ago first, then by name. The List view's headers don't sort. Active alerts, while pressed, ranks by its own order (who to see first). ⚠️ The order is a product proposal: confirm it with the clinicians |
| **Cards** | Live bedside monitor, NEWS2, the alert bar, flags, the sepsis flag first (**Sepsis risk**, **Sepsis suspected** or **Sepsis confirmed**) |
| **Live feed** | The page's alerts only |

Each card opens the patient's page, where **Sepsis** is among the tabs once the patient has a sepsis case (Sepsis suspected or confirmed; Sepsis risk has no tab yet, PRD Patient details — Sepsis).

### VSP-003 — Nobody on sepsis watch

With no sepsis patients, the page shows its empty state: **"No patients on sepsis watch"**, "Patients flagged by sepsis screening will appear here." The compliance summary stays above it (VSP-004).

### VSP-004 — Compliance summary per hospital

**Status:** Built in the prototype, on sample data. *Proposed*, for VS-08 (Requirements spec §5.9: confirmed, Should; §13); its place on this page is to confirm with Carlos (VSP-OD-05).

A light, read-only summary that answers one question: at this hospital, how often is the sepsis bundle completed on time? It looks back over finished cases, while the cards below it show the patients being treated now. It's one card between the page's heading and the filters, so the filters stay next to the patients they filter.

**What it shows**

| Part | Content |
|---|---|
| **Title** | "Sepsis bundle compliance", with the period ("Last 30 days") and the hospital on the right |
| **SEP-1** | The cases with every SEP-1 element on time: "18 of 22 cases", with the percentage after it ("82% on time") |
| **Hospital protocol** | The same count for the hospital's own elements, under the protocol's name ("Sidney sepsis protocol"): "15 of 22 cases" |
| **Each case** | For each of the two, one mark per case, so a hospital with few cases looks like one, then the counts: "18 on time", "1 declined with a reason", "3 missed" |
| **Missed most** | For each of the two, the element missed in the most cases: "Missed most: Repeat lactate · 3 cases" |
| **Source** | What the numbers come from and when they were last updated, with the source icon: "Sepsis Tracker · Updated 12 min ago" |

**Rules**

- **SEP-1 and the hospital's protocol are two separate results.** They're never added up, averaged or shown as one score: a case can meet one and miss the other (Spec §5.9, PC-084, PDS-AC-01).
- **The count leads, not the percentage.** Small hospitals have few cases, so "2 of 3 cases" says more than "67%".
- **One hospital at a time.** Hospitals are never ranked, compared or added together, as hospital isolation asks ("no cross-hospital comparisons", BR-09, DEC-05). On a hospital's tab, the summary is that hospital's; under All hospitals, the clinician picks the hospital in the summary, which starts on the first one with a sepsis patient.
- **Every hospital the clinician covers can be picked**, with or without a sepsis patient now. The page's tabs list only hospitals with one (VSP-002), so they aren't enough on their own.
- **It stays when nobody is on sepsis watch**, above the page's empty state (VSP-003): past cases don't depend on today's patients.
- **Each case is in one count only.** A case with one element missed and another declined is a missed one.
- **No target and no good or bad color** until the team sets a target. The marks differ by fill, from solid to an outline.
- **Nothing to export or submit.** That's Compliance & Reporting (§1.2).

**Which cases count**

| Case | Counted? |
|---|---|
| Confirmed, its time zero in the period and its 6-hour window closed | Yes |
| Confirmed, its 6-hour window still open | Not yet |
| Sepsis risk or Sepsis suspected | No: nobody has confirmed sepsis |
| Rejected or excluded | No |

A case meets SEP-1 when **every element that applies** was done by its due time, counted from time zero. An element that doesn't apply to the patient isn't a miss, e.g. a repeat lactate when the first was 2 or under (BR-03).

⚠️ **Decision needed:** whether an element **declined with a reason** counts as a miss (VSP-OD-07). Until that's settled, such a case isn't counted as on time, and the summary says how many there are ("1 declined with a reason"), so a clinical decision never reads as an oversight. The spec keeps done, declined and elapsed apart for that reason (Spec §8.2, VS-06).

⚠️ **Dependency:** the windows count from time zero, and nothing in the build confirms a proposed one yet (PRD Patient details — Sepsis, PDS-OD-05).

**States**

| State | What shows |
|---|---|
| No finished cases in the period | "No finished sepsis cases in the last 30 days", never 0% |
| The hospital has no protocol of its own | SEP-1's result, and "No hospital protocol set up" in place of the second. SEP-1's result is never repeated there |
| A case has missing data | The case isn't counted as on time or as missed; the summary says how many were left out ("1 case left out: missing data") |

ℹ️ Analytics shows "Sepsis bundle compliance" for the whole program (PRD Outcomes dashboard, OUT-001). Both use the same definition of a case on time, so the two never disagree.

ℹ️ In the prototype the numbers are sample data of their own, since the sample patients are being treated now: Sidney Regional 18 of 22 cases for SEP-1 and 15 of 22 for its protocol; Alliance has no protocol of its own; Regional West has one case left out; Bridgeport has no finished cases. SEP-1 across them is 34 of 42, the 81% Analytics shows.

## 4. Acceptance criteria

| ID | Criterion |
|---|---|
| VSP-AC-01 | Every patient on sepsis watch or with a sepsis case appears on the page, and no one else. |
| VSP-AC-02 | The hospital tabs list only hospitals with a sepsis patient; the counts and the heading count only the page's patients and their alerts. |
| VSP-AC-03 | A card opens the patient's page, and that page has the Sepsis tab. |
| VSP-AC-04 | With no sepsis patients, the page shows the empty state, never an empty grid. |
| VSP-AC-05 | The summary shows SEP-1 and the hospital's protocol as two separate results, never one combined number. |
| VSP-AC-06 | The summary shows one hospital at a time, never a ranking, comparison or total across hospitals; every hospital the clinician covers can be picked. |
| VSP-AC-07 | Only confirmed cases whose 6-hour window has closed are counted; risk, suspected, rejected and excluded cases never are. |
| VSP-AC-08 | With no finished cases the summary says so, never 0%; with no hospital protocol it says so, and never repeats SEP-1's result. |
| VSP-AC-09 | The summary still shows when nobody is on sepsis watch. |

## 5. Not built yet

What the spec asks of Virtual Sepsis that the page doesn't do yet. Each is a candidate for the next pass.

| Spec | What's missing on the page |
|---|---|
| VS-01, Spec §8.1 | A **screening queue**: the Sniffer's candidates waiting for review, with the criteria met and their evidence. Today a candidate is a card with the **Sepsis candidate** flag. |
| VS-02 | **Exclusions** applied at screening (liver failure, OB, pediatric, oncology), with the reason. |
| VS-03 | Confirm or exclude **from the page**. Today it's done on the patient's page. |
| VS-04 | The case's **state and bundle clock** on the card: candidate or confirmed, Time Zero, the 3 h and 6 h windows, on track or off track. |
| VS-05, VS-06 | The **prompts** due soon across patients (e.g. repeat lactate), with their outcomes. |
| VS-08 | The **compliance summary** per hospital is built (VSP-004). Missing: the finished cases behind it, which the Sepsis Tracker keeps, with time zero confirmed (PDS-OD-05). |

- ⚠️ **Gap:** only the Monitoring layout renders the page. In the Census's layout, Virtual Sepsis still shows its empty state.

## 6. Open decisions

| ID | Question | Notes |
|---|---|---|
| VSP-OD-01 | 🙋 Should the page lead with a **screening queue** (candidates to review), then the patients being tracked, instead of one grid? | Spec §8.1 names "the Virtual Sepsis screening queue". |
| VSP-OD-02 | 🙋 Do patients whose case was **rejected or excluded** leave the page, and when? | See VSP-001. |
| VSP-OD-03 | 🙋 Should the card show the **sepsis state and bundle clock** (VS-04), and where on the card? | Glossary: Sepsis screening, validation and bundle tracking states (proposed). |
| VSP-OD-04 | 🙋 Should the page **sort by the nearest bundle deadline** by default? | Monitoring sorts by patient name or score. |
| VSP-OD-05 | 🙋 Does the **compliance summary** (VSP-004) go on this page, and is it enough for VS-08? | To confirm with Carlos. Proposed, and built: on this page, above the filters and the patient cards, since Compliance & Reporting is deferred. |
| VSP-OD-06 | 🙋 **Who** is the summary for: the clinicians on this page, the hospital's Client Administrator, or both? | To confirm with Carlos. The spec lists both as Virtual Sepsis users (§5.9), but the Client Administrator works in Administration, which has no screens yet. |
| VSP-OD-07 | 🙋 Does an element **declined with a reason** count as a miss for SEP-1, and for the hospital's protocol? | For the clinical team. E.g. Patricia Moore's 30 mL/kg of fluids, declined for end-stage kidney disease. |
| VSP-OD-08 | 🙋 What **period** does it cover: the last 30 days, the month or the quarter, and can the user change it? | To confirm with Carlos. Proposed, and built: the last 30 days, fixed. |
| VSP-OD-09 | 🙋 How do the hospital protocol's **repeating elements** count? | For the clinical team. E.g. Sidney's vital signs every 15 min on vasopressors, which has no single due time. |

## 7. Design and code

| Item | Where |
|---|---|
| Page | `src/layouts/intercept-live/monitoring/monitoring.tsx` (the `"Virtual Sepsis"` page: `MonitoringPanel` given the sepsis patients) |
| Cards and panel | `monitoring/monitoring-panel.tsx`, UCL `PatientMonitoringCard` |
| Compliance summary | `monitoring/sepsis-compliance.tsx` (`SepsisCompliance`), `monitoring/sample-data/sample-sepsis-compliance.ts` |
| Sepsis cases | `patient-details/sections/sepsis-section.tsx` (`SepsisCase`), `sample-data/sample-sepsis.ts` |
| Storybook | Layouts › Intercept Live › Monitoring, Sidebar › Protocols › Virtual Sepsis (story Protocols Opens Virtual Sepsis); the compliance summary in the stories Sepsis Bundle Compliance and Sepsis Bundle Compliance No Patients |
