---
requirements: [SA-01, SA-02, SA-03, SA-04, UX-05]
status: proposed — confirm with Albert and Intercept
---

<!--
Created: Dec 16, 2026
Created by: Julio Caunedo
Last updated: Dec 22, 2026
Latest update: SYA-005 links to the new PRD Roles for the System Administrator's workspaces (ROL-020).
Recent updates: On Dec 19, 2026, System Administration was deferred to a later phase while this phase works on the Clinical workspace (SYA-OD-01). The PRD was created on Dec 16.
Scope: System Administration in Intercept Live: what Intercept's own System Administrator sees and does in the Administration workspace. The hospital list, each hospital's integration health and the AI agent registry. Built today: the workspace switch and the Sidebar, with empty pages.
Purpose: Turns SA-01 to SA-04 into pages that can be designed, and keeps Intercept's side of Administration apart from the hospital's (PRD Client Administration): different users, different reach, different Sidebar.
-->

# PRD — System Administration

**Product:** Intercept Live — Virtual Care OS  
**Module:** System Administration (Spec §5.7)  
**Location:** the **Administration** workspace as Intercept's staff see it, picked in the account menu's Workspace group. Its pages here: **Hospitals** and **System**  
**Audience:** The System Administrator (Spec §3.7), who works at Intercept and reaches every hospital in the network  
**Description:** Where Intercept sees which hospitals run on the platform, whether their data is arriving, and what each AI agent is allowed to do.  
**Source:** `src/layouts/intercept-live/intercept-live.tsx` (`administrationGroups`, the pages' empty states)  
**Figma:** intercept.ds `sidebar` Role=Administration (`1001:544`); no Administration page is drawn  
**Status:** Draft, deferred to a later phase (§1). Nothing built beyond the Sidebar and empty pages. Every ⚠️ **Assumption:** and **Decision needed:** below is listed in §11  
**Last updated:** December 22, 2026

---

## 1. Overview

Intercept runs one platform for many hospitals. The System Administrator needs to answer three questions without opening a patient's chart:

1. **Which hospitals are on the platform, and in what state?** (Hospitals, SYA-010)
2. **Is each hospital's data arriving?** (a hospital's page, SYA-020)
3. **What may each AI agent do, and do clinicians accept what it suggests?** (System, SYA-030)

It's read only in this phase. The requirements ask for a list, a health view and a registry (SA-01 to SA-03), not for controls, and a hospital's settings belong to the hospital.

✅ **Resolved:** deferred to a later phase. This phase works on the Clinical workspace; the Sidebar and its empty pages stay as they are, and nothing more is built until then. This PRD stays as the definition for when the work is picked up (December client meeting).

ℹ️ Related specs: a hospital's own settings (write-back, access, thresholds, sepsis protocol, consent) are in [client-administration.md](client-administration.md); the Sidebar's items in [sidebar.md](sidebar.md) ("NAV-021 — Administration items"); the workspace switch in [account-menu.md](account-menu.md) ("ACM-010 — Workspace switcher"); what a clinician sees when a hospital's feed drops in [clinical-surveillance.md](clinical-surveillance.md) ("CSU-010 — Three states per hospital").

### 1.1 Source documents

1. System Specification (`documents/Intercept Live - Virtual Care OS - System Specifications.md`): §5.7 System Administration, §3.7 System Administrator, §4 Operating Modes, §6.16 AI Governance and Safety, §8 AI agents (§8.13 Agent Governance Lifecycle).
2. Requirements specification snapshot (`documents/specs/requirements-specification.md`): SA-01 to SA-04, §4 (roles), UX-05 and CL-03 (named platforms only here), BR-07 (a suggestion's outcomes), Q-07 (Administration's prototype depth).
3. Team Brief (`documents/Intercept Live Design Phase Team Brief.md`): the module is in scope; patient data never crosses tenants; no screen-operated or overlay fallback paths in external material.

### 1.2 What's in this PRD

| Requirement | Asks for | Priority | Here |
|---|---|---|---|
| SA-01 | Hospital list with status, EHR and deployment posture (internal view only) | Design, Should | SYA-010, SYA-011 |
| SA-02 | Integration health per hospital, on simulated feeds | Design, Should | SYA-020, SYA-021 |
| SA-03 | AI agent registry: regulatory posture, autonomy posture, acceptance rate (synthetic) | Design, Should | SYA-030, SYA-031 |
| SA-04 | Views across hospitals show operational, non-patient data only | Design | SYA-001 |

### 1.3 Out of scope

| What a reader might expect | Where it belongs |
|---|---|
| Changing a hospital's settings | [client-administration.md](client-administration.md) |
| Operations (shift state, call queues) | Care Orchestration (Spec §5.17), deferred |
| Coverage, Providers | Scheduling & Coverage, Provider Onboarding and Credentialing (Spec §5.13 to §5.15), deferred |
| Adding a hospital and taking it live | Hospital Onboarding & Deployment (Spec §5.16), deferred |
| Compliance reports across hospitals | Compliance & Reporting (Spec §5.12), deferred |
| Suspending or removing a hospital; the global protocol library and eligibility templates; platform performance and security; changing an agent's autonomy or model provider | Spec §5.7 and §8.14, with no SA- requirement in this phase (SYA-OD-07) |

## 2. Users and use cases

| User | What they do here |
|---|---|
| **System Administrator** | Everything in this PRD. Exists only at Intercept |

ℹ️ The Operations Lead and the Scheduling and Support Coordinators share this Sidebar (NAV-021), but aren't prototype users in this phase: their modules are deferred.

| Use case | What happens |
|---|---|
| **A hospital calls about missing labs** | Opens Hospitals, sees Sidney Regional is Delayed, opens it: Lab results is Delayed, the last result came 42 min ago, every other feed is up to date |
| **Check the network in the morning** | Opens Hospitals: the hospitals with a problem are first |
| **Answer "what does the AI decide on its own?"** | Opens System: each agent says in words what it may do alone and how it's classified |
| **An agent's suggestions stop being accepted** | Sees the Order-Entry Suggestion Agent's acceptance for the period, with how many were accepted, modified, declined or left to elapse |

## 3. Rules every page follows

### SYA-001 — Operational data only, never a patient

No page here shows a patient: no name, MRN, bed, value, note or alert about one person (SA-04, DEC-05). What crosses hospitals is operational: a hospital's status, its feeds, an agent's counts. It holds for search, links, tooltips and Ask Intercept Live too: there's no way from here into a chart.

⚠️ **Constraint:** the System Specification gives this role "unrestricted cross-tenant data access" (§3.7). The requirements narrow it to operational data, confirmed (SA-04, DEC-05), and this PRD follows the requirements.

### SYA-002 — Read only

Nothing on these pages changes a hospital, a feed or an agent. There's no disabled button standing in for a future control (UX-11).

### SYA-003 — The only place that names devices and vendors

Everywhere else, a source has a generic name ("Bedside monitor", "Ventilator"). Here, the administrator also sees the product behind it ("Bedside monitors · GE CARESCAPE"), because finding a fault needs it (UX-05, CL-03).

### SYA-004 — The same words as the clinician's screens

A hospital's state and a feed's state use the words clinicians already read, so a call between the two needs no translation:

| What | Words | Owned by |
|---|---|---|
| A hospital's connection | **Live**, **Delayed**, **Offline** | [clinical-surveillance.md](clinical-surveillance.md) ("CSU-010 — Three states per hospital") |
| One feed | **Up to date**, **Delayed**, **Unavailable** | [patient-details-emr.md](patient-details-emr.md) ("What the tab shows") |

ℹ️ The data contract's `connectionStatus` values are normal, degraded and offline; these are their labels.

## 4. Reaching it

### SYA-005 — The workspace and its pages

The System Administrator has Administration and Marketplace ([roles.md](roles.md), "ROL-020 — Which workspaces each role has"), and lands on Administration's first page ([sidebar.md](sidebar.md), "NAV-010 — Workspaces"). Of the Sidebar's six items, this PRD defines two, for the later phase (§1): **Hospitals** and **System**, which is tagged **Intercept only**. A hospital's staff never see this Sidebar.

⚠️ **Decision needed (SYA-OD-02):** the workspace lands on **Operations**, whose module is deferred, so the first thing an administrator sees is an empty page. Recommended: land on **Hospitals** until Operations is designed.

⚠️ **Decision needed (SYA-OD-03):** what Operations, Coverage, Providers and Compliance say in this phase. Today their copy reads as if data were missing ("No providers yet"). Recommended: "Not shown in this phase", as the Marketplace's Earnings does ([marketplace.md](marketplace.md), "MKT-003 — No money in this phase"), so a demo doesn't promise them.

## 5. Hospitals

### SYA-010 — The hospital list

A table with every hospital on the platform, one row each (SA-01):

| Column | Shows | Example |
|---|---|---|
| **Hospital** | Its name, then city and state | "Sidney Regional · Sidney, NE" |
| **Role** | Hub or spoke | "Spoke" |
| **Status** | **Active**, **Setting up** or **Suspended** | "Active" |
| **EHR** | The hospital's record system | "Meditech" |
| **Connection** | SYA-004's state and, when it isn't Live, since when | "Delayed · last update 2:14 AM" |
| **Deployment** | SYA-011 | |

- **Order:** hospitals that are Offline first, then Delayed, then the rest by name, so a problem is never below the fold. A click on a column heading sorts by it, as in every table.
- **Search** by hospital name or city. **Filters:** status, connection, EHR.
- **A row opens the hospital's page** (SYA-020). The whole row is the target, and a link, so it opens in a new tab too.
- **Nothing is ranked or scored.** The list says what state each hospital is in, not which does better.

⚠️ **Assumption:** the three statuses. The spec names the lifecycle's actions (provision, configure, suspend, decommission), not its states. A decommissioned hospital leaves the list (SYA-OD-04).

### SYA-011 — Deployment posture stays internal

How a hospital is connected, **Integrated**, **Overlay** or **Hybrid** (Spec §4), shows here and nowhere else in the product (SA-01).

⚠️ **Constraint:** material Intercept may show outside never depicts screen-operated or overlay fallback paths (Team Brief). The prototype is shown to hospitals and investors, so a Deployment column on screen during a demo breaks that rule.

⚠️ **Decision needed (SYA-OD-05):** how to keep it internal. Recommended: the column is hidden by default and turned on from the Prototype menu, for internal reviews only. The alternative is to leave it out of the prototype and show it only in the design files.

## 6. A hospital's integration health

### SYA-020 — The hospital's page

Opens from the list, with the hospital's name as its heading and a breadcrumb back to Hospitals, which keeps its search, filters and order. It has its own link. From top to bottom:

1. **The hospital:** status, role, city and state, time zone, EHR, and the connection state in words.
2. **Feeds:** SYA-021.
3. **Settings at this hospital:** what the hospital has set, read only: note and order write-back, the alert thresholds' and sepsis protocol's version, the consent profile, and when each last changed. The settings and their rules are [client-administration.md](client-administration.md)'s.

⚠️ **Assumption:** the administrator sees a hospital's settings but doesn't change them. The spec has both roles configure the operating mode together during onboarding (§4), which is deferred (SYA-OD-06).

### SYA-021 — Feeds

One row per feed the hospital sends (SA-02):

| Feed | What it carries | Named platform (example) |
|---|---|---|
| **Bedside monitors** | Vitals, waveforms, device alarms | GE CARESCAPE |
| **Ventilators** | Settings, measured values, alarms | Dräger |
| **Infusion pumps** | Drugs, rates, status | B. Braun |
| **Lab results** | Labs and microbiology | The hospital's lab interface |
| **Admissions and transfers** | Who is where | The hospital's ADT feed |
| **EHR** | The chart, orders and notes, and what Intercept writes back | Meditech |

Each row shows its state, when the last message arrived ("42 min ago", the exact time in a tooltip) and, when something is wrong, one plain sentence: "No results since 1:32 AM. Other feeds are up to date."

- **A feed the hospital doesn't have** reads **Not connected**, muted. It isn't a fault, and doesn't count toward the hospital's state.
- **A feed the hospital turned off** reads **Off**, with who turned it off and when ([client-administration.md](client-administration.md), "CLA-040 — What connects"). It isn't a fault either.
- **The hospital's state** comes from its feeds: Live when every connected feed is up to date, Delayed when at least one is delayed or unavailable, Offline when nothing arrives.
- **States update while the page is open**, without a reload.

⚠️ **Assumption:** a feed is Delayed past three times its expected interval, the rule for a stale value (BR-08). How long before it's Unavailable isn't set (SYA-OD-08).

⚠️ **Gap:** the feeds are simulated in this phase. Health over time (uptime, past outages) has no source, so the page shows only now.

## 7. AI agents

### SYA-030 — The registry

The **System** page lists every AI agent on the platform (SA-03), grouped by whether it's running:

| Column | Shows | Example |
|---|---|---|
| **Agent** | Its name and, under it, its job in one line | "Sepsis Sniffer" / "Screens patients for sepsis and flags candidates" |
| **What it may do alone** (autonomy posture) | **Recommendation only**, **Semi-autonomous** or **Autonomous with audit** | "Recommendation only" |
| **Classification** (regulatory posture) | **Clinical decision support**, **Clinical decision-making** or **Operational** | "Clinical decision support" |
| **Acceptance** | SYA-031 | "77% accepted · 41 of 53" |

The agents and their postures, from Spec §8:

| Agent | Autonomy | Classification | Shown as |
|---|---|---|---|
| Sepsis Sniffer (§8.1) | Recommendation only | Clinical decision support | Running |
| Sepsis Tracker (§8.2) | Semi-autonomous | Clinical decision support | Running |
| Vent-Order Mismatch Agent (§8.3) | Recommendation only | Clinical decision support | Running |
| Order-Entry Suggestion Agent (§8.5) | Recommendation only | Clinical decision support | Running |
| AI Scribe (§8.6) | Semi-autonomous | Clinical decision support | Running |
| Conversational Clinical Data Agent (§8.7) | Recommendation only | Clinical decision support | Running |
| Conversational Operational Data Agent (§8.8) | Recommendation only | Operational | Running |
| Credentialing Concierge, Coverage Optimizer (§8.9, §8.10) | Semi-autonomous; Recommendation only | Operational | Not in this phase: their modules are deferred |
| Status Appropriateness, Professional Fee Optimization (§8.11, §8.12) | Recommendation only | Operational | ⚠️ SYA-OD-09 |
| Deterioration Predictor (§8.4) | Recommendation only | Clinical decision-making | Not available: needs FDA clearance |

- **An agent opens in place** to show what it reads, what it produces, what it never does ("Never charts a diagnosis. Never places an order.") and which screens it appears on.
- **The Deterioration Predictor** is listed as not available, with the reason. It never shows a rate, a date or an example result: it isn't in v1, and no screen may suggest it runs.
- **Two postures are always words**, never a color alone, and each has a one-line explanation in a tooltip.

⚠️ **Decision needed (SYA-OD-10):** the names. The spec's are working names pending brand review, and the AI Scribe reads "AI Notetaker" in the video consult ([patient-details-notes.md](patient-details-notes.md), NTE-OD-04). Recommended: show the name clinicians see, so both sides mean the same thing.

### SYA-031 — Acceptance

How often clinicians take what an agent suggests, across the network, over the last 30 days. A suggestion ends in one of four ways (BR-07): **accepted**, **modified**, **declined** or **elapsed**.

- The rate is accepted plus modified, over the suggestions a clinician decided. The count always goes with it ("77% accepted · 41 of 53"), because a rate from few suggestions misleads.
- **Elapsed** suggestions show apart ("9 elapsed"), outside the rate: nobody decided them.
- An agent that answers questions and suggests nothing (the two conversational agents) reads "Doesn't make suggestions", not 0%.
- No target and no good or bad color until Intercept sets one.
- Rates are synthetic in this phase, and the page says so: "Sample data".

⚠️ **Assumption:** the 30 days, leaving elapsed out of the rate, and counting a modified suggestion as taken. Network-wide only: a rate by hospital would compare hospitals (SYA-OD-11).

## 8. States

| State | What shows | What the administrator can do |
|---|---|---|
| Loading | The table's outline, its headings in place | Wait |
| No hospital matches | "No hospitals match" / "Try another name or clear the filters." with **Clear filters** | Clear them |
| A hospital is Delayed or Offline | First in the list, its state in words with since when | Open it |
| Every feed up to date | "All feeds are up to date." over the feeds | Nothing |
| The page can't load | "We couldn't load the hospitals" / "Check your connection and try again." with **Try again** | Try again |
| An agent with no suggestions in the period | "No suggestions in the last 30 days" | Nothing |
| Someone without the role opens the link | "You don't have access to this page" / "Ask your administrator if you need it." with a way back to their own workspace | Go back |

⚠️ **Copy needed:** the copy in this PRD is a draft. DESIGN.md "Brand voice" isn't defined, so it's plain by default.

## 9. Accessibility

- States are words, with an icon or dot beside them, never a color alone.
- A hospital's row is read with its state: "Sidney Regional, Active, Delayed since 2:14 AM".
- A feed that changes state while the page is open is announced once, politely; the list doesn't reorder under the pointer or the focus until the page is reloaded or sorted.
- Opening an agent keeps the focus on its row and says whether it's open.

## 10. Acceptance criteria

| ID | Criterion |
|---|---|
| SYA-AC-01 | No page shows a patient's name, MRN, bed, value, note or alert, and none links into a chart (SYA-001). |
| SYA-AC-02 | Hospitals lists every hospital with its role, status, EHR and connection, and the Offline and Delayed ones come first (SYA-010). |
| SYA-AC-03 | The deployment posture never shows unless it's been turned on for an internal review (SYA-011). |
| SYA-AC-04 | Given Sidney Regional's lab feed stops, when its page is open, then Lab results turns Delayed with the time of the last result, the hospital reads Delayed, and no other hospital changes (SYA-021). |
| SYA-AC-05 | Given the same moment, when a clinician looks at Sidney Regional on Monitoring and the administrator looks at Hospitals, then both read the same state (SYA-004). |
| SYA-AC-06 | A feed the hospital turned off reads Off, and one it never had reads Not connected; neither makes the hospital Delayed (SYA-021). |
| SYA-AC-07 | Every running agent shows its autonomy and its classification in words (SYA-030). |
| SYA-AC-08 | The Deterioration Predictor reads as not available, with the reason, and shows no rate (SYA-030). |
| SYA-AC-09 | An acceptance rate always shows its count, and elapsed suggestions show apart from it (SYA-031). |
| SYA-AC-10 | Nothing on these pages changes a hospital, a feed or an agent (SYA-002). |
| SYA-AC-11 | Back from a hospital's page returns to the list with its search, filters and order (SYA-020). |
| SYA-AC-12 | A Client Administrator or a clinician who opens one of these links sees that they don't have access, and nothing of the page (§8). |

## 11. Open decisions

| ID | Question | Owner | Affects |
|---|---|---|---|
| SYA-OD-02 | ⚠️ **Decision needed:** where the workspace lands while Operations is deferred. Recommended: Hospitals. | Product | SYA-005, NAV-010 |
| SYA-OD-03 | ⚠️ **Decision needed:** what the deferred modules' pages say. Recommended: "Not shown in this phase". | Product | SYA-005 |
| SYA-OD-04 | ⚠️ **Assumption:** a hospital's statuses are Active, Setting up and Suspended. | Intercept | SYA-010 |
| SYA-OD-05 | ⚠️ **Decision needed:** how the deployment posture stays internal. Recommended: hidden by default, turned on from the Prototype menu. | Albert, Carlos | SYA-011 |
| SYA-OD-06 | ⚠️ **Assumption:** Intercept sees a hospital's settings and never changes them. | Intercept | SYA-020 |
| SYA-OD-07 | 🙋 Whether any capability from Spec §5.7 with no SA- requirement belongs in this phase: an audit trail across hospitals, the protocol library, agent autonomy controls. Recommended: none; they need their own requirements first. | Albert, Carlos | §1.3 |
| SYA-OD-08 | 🙋 When a delayed feed counts as Unavailable, per feed. | Engineering | SYA-021 |
| SYA-OD-09 | 🙋 Whether the two revenue agents are listed (Q-10 asks whether those items appear only in an investor version). Recommended: leave them out until Q-10 is answered. | Albert | SYA-030 |
| SYA-OD-10 | ⚠️ **Decision needed:** the agents' names here: the spec's working names, or what clinicians see. Recommended: what clinicians see. | Product | SYA-030 |
| SYA-OD-11 | ⚠️ **Assumption:** how acceptance is counted (30 days, elapsed apart, modified counts as taken, network-wide). | Clinical, Intercept | SYA-031 |

### Settled

Their rules are in the sections named here; the IDs stay so they're never reused.

- **SYA-OD-01** → 1. Overview

## 12. Dependencies

| Depends on | For |
|---|---|
| The simulator's feeds and "hospital feed down" | Live states (SYA-021) |
| [client-administration.md](client-administration.md) | The hospital's settings shown read only (SYA-020) |
| AI Governance and Safety (Spec §6.16) | Postures and acceptance (SYA-030, SYA-031) |
| Authorization and Role Management (Spec §6.3) | Who opens these pages (SYA-AC-12) |
