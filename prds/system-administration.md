---
requirements: [SA-01, SA-02, SA-03, SA-04, UX-05, UX-11, SC-08]
status: proposed — confirm with Albert and Intercept
---

<!--
Created: Dec 16, 2026
Created by: Julio Caunedo
Last updated: Dec 30, 2026
Latest update: Every column of every Administration table sorts from its heading (SYA-007), so a list can be lined up by what the reader is after; a third click goes back to the default order, with no page refresh. A discipline is named in full, "Advanced Practice Provider (APP)" (SYA-040). Coverage's **Posted, not covered** is in the brand blue in place of yellow, as an open shift is everywhere.
Recent updates: On Dec 29, 2026, Operations' **Call queues** came to say what it means in a tooltip (SYA-062), and a super admin came to post a coverage gap to the Marketplace too, as the Operations Lead can; a System Administrator who isn't one still can't (SYA-042). The same day, Intercept's six Administration pages were defined and built, read only but for posting a coverage gap; the other actions wait for their business rules (SYA-006). On Dec 22, 2026, SYA-005 linked to the new PRD Roles for the System Administrator's workspaces (ROL-020). On Dec 19, 2026, System Administration was deferred to a later phase (SYA-OD-01), since reversed for Intercept's side. The PRD was created on Dec 16.
Scope: Intercept's own Administration workspace in Intercept Live (src/layouts/intercept-live/administration/): Operations, Coverage, Providers, Hospitals, Compliance and System, who uses each and what they can do there. A hospital's own Administration is PRD Client Administration.
Purpose: Gives Intercept's operational workspace one home: what each page shows, the rules they share, and the one thing that can be done from it, so nothing is configured, assigned or overridden before its rules exist.
-->

# PRD — System Administration

**Product:** Intercept Live — Virtual Care OS  
**Module:** System Administration (Spec §5.7), with the reading side of Compliance & Reporting (§5.12), Provider Onboarding (§5.13), Credentialing (§5.14), Scheduling & Coverage (§5.15), Hospital Onboarding (§5.16) and Care Orchestration (§5.17)  
**Location:** the **Administration** workspace as Intercept's staff see it, picked in the account menu's Workspace group. Its pages: **Operations**, **Coverage**, **Providers**, **Hospitals**, **Compliance** and **System**  
**Audience:** Intercept's staff who run the network: the Operations Lead (Spec §3.6), the Scheduling and Support Coordinators (§3.4, §3.5) and the System Administrator (§3.7)  
**Description:** Where Intercept sees how the network stands (who's on shift, which shifts nobody covers, whose credentials are due, which hospital's data is late) and posts a coverage gap to the Marketplace.  
**Source:** `src/layouts/intercept-live/administration/` (`operations-panel.tsx`, `coverage-panel.tsx`, `coverage-shift-dialog.tsx`, `providers-panel.tsx`, `hospitals-panel.tsx`, `compliance-panel.tsx`, `system-panel.tsx`; the shared rules in `administration-data.ts`), `src/layouts/intercept-live/marketplace/requests/new-coverage-request-dialog.tsx` (`CoverageRequestForm`)  
**Figma:** intercept.ds `sidebar` Role=Administration (`1001:544`); no Administration page is drawn  
**Status:** Draft, pending validation with Intercept. Every ⚠️ **Assumption:** and **Decision needed:** below is listed in §16  
**Last updated:** December 30, 2026

---

## 1. Overview

Intercept runs one platform for many hospitals, and staffs part of their care. Its staff need to answer these without opening a patient's chart:

1. **How do we stand right now, and what needs attention?** (Operations, SYA-060)
2. **Which shifts does nobody cover?** (Coverage, SYA-040)
3. **Who can work where, and whose credentials are due?** (Providers, SYA-050)
4. **Which hospitals are on the platform, and is their data arriving?** (Hospitals, SYA-010, SYA-020)
5. **What happened, who did it, and do we meet our obligations?** (Compliance, SYA-070)
6. **What may each AI agent do, and do clinicians accept what it suggests?** (System, SYA-030)

The workspace is for reading, filtering and drilling down, with one exception: an Operations Lead or a super admin posts an unfilled gap to the Marketplace for a hospital (SYA-042).

~~Deferred to a later phase. This phase works on the Clinical workspace; the Sidebar and its empty pages stay as they are, and nothing more is built until then (December client meeting).~~ ✅ **Resolved:** Intercept's side of Administration is part of this phase, all six pages. The hospital's side stays deferred ([client-administration.md](client-administration.md), "1. Overview").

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

Operations, Coverage, Providers and Compliance have no SA- requirement: they come from the System Specification (§5.12 to §5.17) and the Left Nav Spec's Administration items ([sidebar.md](sidebar.md), "NAV-021 — Administration items"). Posting a gap serves the Marketplace's network view (SC-08).

### 1.3 Out of scope

| What a reader might expect | Where it belongs |
|---|---|
| Changing a hospital's settings | [client-administration.md](client-administration.md) |
| Assigning a clinician to a shift by hand; building, approving and publishing the schedule | Deferred until their business rules are defined (SYA-006; Spec §5.15) |
| Setting someone's presence, or signing them out of a queue | Deferred (SYA-006; Spec §5.17) |
| Resolving a credential exception; approving, contracting or activating a clinician | Deferred (SYA-006; Spec §5.13, §5.14) |
| Adding a hospital, moving its setup along, suspending or removing it | Deferred (SYA-006; Spec §5.16, §5.7) |
| The global protocol library, eligibility templates, platform performance and security, an agent's autonomy or model provider | Spec §5.7 and §8.14, with no SA- requirement in this phase (SYA-OD-07) |
| The Marketplace's independent clinicians and their credentials | [marketplace.md](marketplace.md) ("MKT-041 — Clinician network") |

## 2. Users and use cases

| User | What they do here |
|---|---|
| **Operations Lead** | Reads the six pages and posts a coverage gap to the Marketplace (SYA-042) |
| **Super admin** | The same, beside their own clinical work ([roles.md](roles.md), "ROL-040 — One person, several roles") |
| **Scheduling and Support Coordinators** | Read the six pages. ⚠️ Not a prototype user |
| **System Administrator** | Reads the six pages. Exists only at Intercept |

| Use case | What happens |
|---|---|
| **Start the day** | Operations says 4 clinicians are on shift and 4 things need a look: 4 coverage gaps, 4 shifts with a clinician who can't work them, Sidney Regional delayed, 4 providers with a credential to renew. Each opens its page, already filtered |
| **Cover a gap** | Coverage shows Thursday night at Alliance Community with no Critical Care RN. The Operations Lead opens it, posts it to the Marketplace and sees it reaches 3 eligible clinicians. It reads Posted, not covered, until one books it |
| **"Can Nathan work at Alliance?"** | Providers' eligibility by hospital says Not privileged; their page says why, and where else they can work |
| **A hospital calls about missing labs** | Opens Hospitals, sees Sidney Regional is Delayed, opens it: Lab results is Delayed, the last result came 42 min ago, every other feed is up to date |
| **Check the network in the morning** | Opens Hospitals: the hospitals with a problem are first |
| **Answer "what does the AI decide on its own?"** | Opens System: each agent says in words what it may do alone and how it's classified |
| **An agent's suggestions stop being accepted** | Sees the Order-Entry Suggestion Agent's acceptance for the period, with how many were accepted, modified, declined or left to elapse |

## 3. Rules every page follows

### SYA-001 — Operational data only, never a patient

No page here shows a patient: no name, MRN, bed, value, note or alert about one person (SA-04, DEC-05). What crosses hospitals is operational: a hospital's status, its feeds, an agent's counts. It holds for search, links, tooltips and Ask Intercept Live too: there's no way from here into a chart.

⚠️ **Constraint:** the System Specification gives this role "unrestricted cross-tenant data access" (§3.7). The requirements narrow it to operational data, confirmed (SA-04, DEC-05), and this PRD follows the requirements.

### SYA-002 — Read only

Hospitals and System change nothing: no hospital, feed or agent (SA-01 to SA-03 ask for a list, a health view and a registry, not for controls). ✅ **Resolved:** the same holds for Operations, Providers and Compliance, and for Coverage but for posting a gap (SYA-042). There's no disabled button standing in for a future control (UX-11).

### SYA-003 — The only place that names devices and vendors

Everywhere else, a source has a generic name ("Bedside monitor", "Ventilator"). Here, the administrator also sees the product behind it ("Bedside monitors · GE CARESCAPE"), because finding a fault needs it (UX-05, CL-03).

### SYA-004 — The same words as the clinician's screens

A hospital's state and a feed's state use the words clinicians already read, so a call between the two needs no translation:

| What | Words | Owned by |
|---|---|---|
| A hospital's connection | **Live**, **Delayed**, **Offline** | [clinical-surveillance.md](clinical-surveillance.md) ("CSU-010 — Three states per hospital") |
| One feed | **Up to date**, **Delayed**, **Unavailable** | [patient-details-emr.md](patient-details-emr.md) ("What the tab shows") |

ℹ️ The data contract's `connectionStatus` values are normal, degraded and offline; these are their labels.

### SYA-006 — What waits for its business rules

✅ **Resolved:** these are left out until their rules are defined, and no page hints at them with a control, disabled or not: assigning a clinician by hand, overriding someone's presence, resolving a credential exception, and changing a configuration. Where a page shows the problem (a clinician who can't work a shift, someone away, an expired credential), it says what's wrong and leads to the detail, never to a button that doesn't work yet.

### SYA-007 — Every column sorts

On every table, a hospital's and a provider's pages included, a click on a column's heading sorts by it, a second reverses it and a third goes back to the default order, as the Marketplace's do ([marketplace.md](marketplace.md), "MKT-009 — Every column sorts"): the same first click, "nothing here" last in both directions, and the page's own order until then. What needs someone comes first when a state sorts:

- **Coverage:** Not covered, Gap, Not eligible, Posted, Covered.
- **A provider's status:** a credential expired, then expiring, the soonest first, then Active, then Onboarding.
- **Connection:** Offline, Delayed, Live. **A feed:** Unavailable, Delayed, Up to date, then Off and Not connected.
- **A hospital's status:** Suspended, Setting up, Active.
- **Presence:** Offline, Away, Online.
- **Eligibility** is the exception: where they can work first. On Eligibility by hospital, each hospital's column sorts, so it says who can work there.
- **An agent's autonomy:** from the least it does alone to the most. AI agents sort inside their groups.

Coverage's grid doesn't sort: its columns are days.

✅ **Resolved:** every column sorts on all of Administration's tables.

## 4. Reaching it

### SYA-005 — The workspace and its pages

The Operations Lead and the System Administrator have Administration and Marketplace, the Coordinators Administration alone ([roles.md](roles.md), "ROL-020 — Which workspaces each role has"). It lands on **Operations** ([sidebar.md](sidebar.md), "NAV-010 — Workspaces"). A hospital's staff never see this Sidebar.

✅ **Resolved:** the workspace lands on Operations, and every item of its Sidebar opens a page with content.

Each page keeps its place in the address: the page, its quick view (`view`), its layout (`layout`), its hospital (`hospital`) and what's open on it (`record`), so a link opens the same thing for whoever has the page.

## 5. Hospitals

### SYA-010 — The hospital list

A table with every hospital on the platform, one row each (SA-01):

| Column | Shows | Example |
|---|---|---|
| **Hospital** | Its name, then city and state | "Sidney Regional · Sidney, NE" |
| **Role** | Hub or spoke | "Spoke" |
| **Status** | **Active**, **Setting up** or **Suspended** | "Active" |
| **EHR** | The hospital's record system | "Meditech" |
| **Connection** | SYA-004's state, what's behind in its tooltip; "Not live yet" while setting up | "Delayed" |
| **Last update** | When data last arrived; when it isn't Live, from the feed furthest behind | "1 hr ago" |

- **Order:** hospitals that are Offline first, then Delayed, then the rest by name, so a problem is never below the fold. Every column sorts (SYA-007).
- **Search** by hospital name, city or EHR. **Quick filters:** All, **Delayed or offline** and **Setting up**, each with its count.
- **A row opens the hospital's page** (SYA-020). The whole row is the target.
- **Status comes after Connection:** whether data is arriving is what the page is opened for.
- **Nothing is ranked or scored.** The list says what state each hospital is in, not which does better.

⚠️ **Assumption:** the three statuses. The spec names the lifecycle's actions (provision, configure, suspend, decommission), not its states. A decommissioned hospital leaves the list (SYA-OD-04).

### SYA-011 — Deployment posture stays internal

How a hospital is connected, **Integrated**, **Overlay** or **Hybrid** (Spec §4), shows here and nowhere else in the product (SA-01).

✅ **Resolved:** the pages don't show it. How it would show, if it does, is still open (SYA-OD-05).

⚠️ **Constraint:** material Intercept may show outside never depicts screen-operated or overlay fallback paths (Team Brief). The prototype is shown to hospitals and investors, so a Deployment column on screen during a demo breaks that rule.

⚠️ **Decision needed (SYA-OD-05):** how to keep it internal. Recommended: the column is hidden by default and turned on from the Prototype menu, for internal reviews only. The alternative is to leave it out of the prototype and show it only in the design files.

## 6. A hospital's integration health

### SYA-020 — The hospital's page

Opens from the list, with the hospital's name as its heading and a breadcrumb back to Hospitals, which keeps its search, filters and order. It has its own link. From top to bottom:

1. **The hospital:** status, role, city and state, time zone, EHR, and the connection state in words.
2. **Feeds:** SYA-021.
3. **Setup,** in place of the feeds and settings while a hospital is Setting up: the date it's planned to go live and each step, Done, In progress or Not started. Read only.
4. **Settings at this hospital:** what the hospital has set, read only: note and order write-back, the alert thresholds' and sepsis protocol's version, the consent profile, and when each last changed. The settings and their rules are [client-administration.md](client-administration.md)'s.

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
| Conversational Operational Data Agent (§8.8) | Recommendation only | Operational | Not in this phase: Ask Intercept Live answers from the clinical pages only |
| Credentialing Concierge, Coverage Optimizer (§8.9, §8.10) | Semi-autonomous; Recommendation only | Operational | Not in this phase: their modules are deferred |
| Status Appropriateness, Professional Fee Optimization (§8.11, §8.12) | Recommendation only | Operational | ⚠️ SYA-OD-09 |
| Deterioration Predictor (§8.4) | Recommendation only | Clinical decision-making | Not available: needs FDA clearance |

- **An agent opens in place,** one at a time, to show what it reads, what it produces, what it never does ("Never charts a diagnosis. Never places an order.") and which screens it appears on.
- **The Deterioration Predictor** is listed as not available, with the reason. It never shows a rate, a date or an example result: it isn't in v1, and no screen may suggest it runs.
- **Two postures are always words**, never a color alone, and each has a one-line explanation in a tooltip.

⚠️ **Decision needed (SYA-OD-10):** the names. The pages show the names clinicians see where there is one (AI Notetaker, Ask Intercept Live) and the spec's for the rest. The spec's are working names pending brand review, and the AI Scribe reads "AI Notetaker" in the video consult ([patient-details-notes.md](patient-details-notes.md), NTE-OD-04). Recommended: show the name clinicians see, so both sides mean the same thing.

### SYA-031 — Acceptance

How often clinicians take what an agent suggests, across the network, over the last 30 days. A suggestion ends in one of four ways (BR-07): **accepted**, **modified**, **declined** or **elapsed**.

- The rate is accepted plus modified, over the suggestions a clinician decided. The count always goes with it ("77% accepted · 41 of 53"), because a rate from few suggestions misleads.
- **Elapsed** suggestions show apart ("9 elapsed"), outside the rate: nobody decided them.
- An agent that answers questions and suggests nothing (the two conversational agents) reads "Doesn't make suggestions", not 0%.
- No target and no good or bad color until Intercept sets one.
- ~~Rates are synthetic in this phase, and the page says so: "Sample data".~~ ✅ **Resolved:** no page carries a sample-data label ([app-header.md](app-header.md), HDR-010); the page says what the rate covers: "Acceptance is over the last 30 days, across every hospital."

⚠️ **Assumption:** the 30 days, leaving elapsed out of the rate, and counting a modified suggestion as taken. Network-wide only: a rate by hospital would compare hospitals (SYA-OD-11).

## 8. Coverage

### SYA-040 — The week's shifts

Seven days of shifts at every hospital Intercept covers, from today, with who's on each. A shift is one discipline (Intensivist, Advanced Practice Provider (APP), Critical Care RN) at one hospital, by day or by night, in the hospital's own hours. A clinician often covers several hospitals in the same hours, and shows on each.

- **Hospital bar:** All hospitals, then each hospital by name, with a count of the shifts not covered in the seven days.
- **Title:** "**203 shifts across 5 hospitals** · 12 not covered".
- **Grid** (the default): hospitals as groups, disciplines as rows, days as columns, a day and a night shift in each. A covered shift is quiet and says who ("Ruiz +1"); one covered by a Marketplace clinician is blue; the rest stand out (SYA-041).
- **List:** the same shifts as a table with status, when, hospital and who covers it, what isn't covered first.
- **Quick filters:** All, **Gaps**, **On the Marketplace** (posted or booked there) and **Not eligible**. **Search** by discipline, unit, hospital or clinician.
- **Previous** and **Next** move seven days at a time, and **Today** comes back to today. Days with no published schedule say so.

⚠️ **Assumption:** seven days starting today, not a calendar week, so the shifts ahead are never cut off on a Sunday; and two 12-hour shifts a day (SYA-OD-12).

### SYA-041 — Where a shift's coverage stands

| Status | Means | Looks |
|---|---|---|
| **Covered** | Someone who can work it is on it: Intercept's clinician, or one who booked it on the Marketplace | Quiet, or blue from the Marketplace |
| **Not eligible** | The clinician scheduled can't work it (SYA-052), and nobody else is on it. It says why | Amber |
| **Posted, not covered** | On the Marketplace, nobody has booked it | Dashed, ~~yellow~~ in the brand blue, as an open shift everywhere |
| **Gap** | Nobody is on it and it isn't on the Marketplace | Dashed red |
| **Not covered** | It started with nobody on it | Dashed red |

✅ **Resolved:** posting a request doesn't cover a shift. Only Covered counts as covered: a posted shift stays in every count of what isn't, here and on Operations, until a clinician books it.

### SYA-042 — Post a gap to the Marketplace

A shift opens in a modal: its status and what it means, who's on it and whether they can work it, its Marketplace request if it has one, and Intercept's own note on it. On a **Gap**, an Operations Lead or a super admin has **Post to Marketplace**.

1. **Post to Marketplace** turns the modal into the Marketplace's own coverage request form ([marketplace.md](marketplace.md), "MKT-030 — New coverage request"), filled in from the gap. It says it's on behalf of the hospital, and how many clinicians are eligible and free.
2. **The shift isn't edited there.** Its discipline, unit, date and hours show as text; the only field is the optional note for the clinician. Intercept's own note isn't copied into it.
3. **Post request:** the request is Open at once on every side ([marketplace.md](marketplace.md), MKT-005): in Requests, in eligible clinicians' Open shifts and on the hospital's own Requests, whose Activity says "Posted by Intercept for Alliance Community", by whom and as what: "By Joanna Smith, Super admin", not their clinical role.
4. **The modal comes back to the shift,** which now reads Posted, not covered, with **View request** in place of Post to Marketplace. View request opens the request on Marketplace › Requests.

- **One active request per shift.** A shift with a request that's open, waiting for approval, booked or completed can't be posted again, whoever posted it: a request the hospital posted itself for the same discipline, unit and hours counts, and shows as the shift's request.
- **Coverage follows the Marketplace:** booked, the shift is Covered, with the clinician's name; the clinician cancels, it's Posted again; the hospital cancels the request, it's a Gap again and can be posted.
- **Who:** the Operations Lead and a super admin ([roles.md](roles.md), "ROL-050 — Who can do what"). Everyone else sees the shift and View request, and no Post to Marketplace (ROL-051).
- **When:** only a shift that hasn't started.

⚠️ **Assumption:** the shift is fixed text rather than editable fields, so a request can't end up covering something else than its gap. To ask for part of a shift, the hospital posts its own (SYA-OD-13).

⚠️ **Assumption:** a **Not eligible** shift can't be posted, because someone is still scheduled on it: posting would settle a credential exception without its rules (SYA-006, SYA-OD-14).

🙋 **Open question:** who withdraws a request Intercept posted. Today only the hospital can cancel it, as any of its requests (SYA-OD-15).

⚠️ **Gap:** an open shift an Intercept clinician books from Schedule doesn't cover it here yet: Schedule's bookings and Coverage aren't one record ([schedule.md](schedule.md), "SCH-070 — Open shifts").

## 9. Providers

### SYA-050 — The provider list

Intercept's own clinicians, working or being onboarded, flagged first. The Marketplace's independent clinicians are its Clinician network's ([marketplace.md](marketplace.md), MKT-041).

- **Table:** the provider, their status (Active, Onboarding, "Expires in 6 days", Credential expired), discipline, how many hospitals they can work at, the credential that expires next and their next shift.
- **Eligibility by hospital:** each provider against each hospital, in words: Eligible, Expiring soon, Not privileged, Not licensed, Credential expired or Onboarding, with why in a tooltip.
- **Quick filters:** All, Active, Onboarding and **Flagged** (a credential expired or due in 30 days). **Search** by name or discipline.

### SYA-051 — A provider's page

Opens from the list, with a breadcrumb back to it as it was. It shows where they can work and why, every credential (state licenses, hospital privileges, board certification, DEA registration, training) with its status, expiry date and when it was last verified, and their upcoming shifts. The credentialing partner keeps the credentials; the page names it as their source and changes nothing.

### SYA-052 — Eligibility

A provider can work a hospital's shift when they're licensed in its state, privileged there, and no credential they need has expired by the time it starts. It's the Marketplace's rule ([marketplace.md](marketplace.md), "MKT-002 — Eligibility is never waived"), and Coverage reads it for each shift: a license that expires on Monday morning makes Monday night's shift Not eligible today. Nobody waives it here.

⚠️ **Assumption:** which credentials a shift needs: the license, the privileges there, and the board certification, DEA registration and ACLS the provider holds (SYA-OD-16).

### SYA-053 — Onboarding

Someone being onboarded shows which step they're on and since when: Screening and interview, Contract, Primary source verification, State licensing, Hospital privileging, Activation (Spec §5.13, §5.14). They can't work anywhere until the last one is done. Read only.

## 10. Operations

### SYA-060 — Who's on shift

The workspace's landing page: "**4 clinicians on shift** · 4 things to look at". A table of the clinicians on shift now, with their presence (Online, Away or Offline, and since when), when their shift ends and which call queues they answer. **Next shift** shows who comes on next; **Away or offline**, who's on shift and not there. A row opens the provider's page (SYA-051). Presence is read, never set here (SYA-006).

### SYA-061 — What needs attention

One line each, with where it leads, and none when there's nothing:

| Line | Opens |
|---|---|
| Coverage gaps in the next 7 days, and the first one | Coverage, on Gaps |
| Shifts with a clinician who can't work them, and why | Coverage, on Not eligible |
| Each hospital that's delayed or offline, and what's behind | That hospital's page |
| Providers with a credential expired or due in 30 days | Providers, on Flagged |

Every number is worked out from the page it opens, so the two always agree. A posted shift isn't a gap here, but still counts as not covered under the coverage ahead.

⚠️ **Assumption:** 7 days for coverage and 30 for credentials (SYA-OD-17).

### SYA-062 — Queues, coverage ahead and onboarding

- **Call queues** (Tele-ICU, Rapid response, Bedside support): how many calls wait and how long the oldest has, never who they're about (SYA-001). Pressing one shows who answers it in the table. The heading says what a call queue is in a tooltip. 🙋 **Open question:** the three are sample names; how Intercept splits its queues is open ([account-menu.md](account-menu.md), ACM-OD-08).
- **Coverage, next 7 days:** by discipline, how many shifts are covered ("62 of 70 shifts covered · 8 not covered"). Opens Coverage.
- **Onboarding:** who's on each step. Opens the person's page.

⚠️ **Gap:** presence and queues are simulated in this phase.

## 11. Compliance

### SYA-070 — Reports

By hospital, or across all of them:

- **Provider credentials:** how many providers have everything current, something due in 30 days, or something expired; at a hospital, only the ones privileged there and what its shifts need. It leads to Providers' flagged.
- **Sepsis bundle compliance:** Virtual Sepsis's summary ([virtual-sepsis.md](virtual-sepsis.md), VSP-004), one hospital at a time, never side by side.

### SYA-071 — Audit trail

What happened, who did it and their role, at which hospital and when, newest first. **Quick filters:** Access, Settings, Coverage, Credentials and AI. **Search** in all of it. It names people who work here, never a patient: "Opened a chart in the hospital's EHR" says the hospital, not whose chart. A request Intercept posts for a hospital is in it at once, and a hospital's change of settings is the one its own trail has ([client-administration.md](client-administration.md), CA-06).

⚠️ **Assumption:** the five kinds, and that the trail across hospitals is read by every Administration role (SYA-OD-18). Export isn't offered: what leaves the platform needs its own rule.

## 12. Who can do what

| Capability | Operations Lead | Super admin | Coordinators | System Administrator |
|---|---|---|---|---|
| Read the six pages | ✓ | ✓ | ✓ | ✓ |
| Post a coverage gap to the Marketplace for a hospital (SYA-042) | ✓ | ✓ | — | — |

✅ **Resolved:** a super admin posts a gap too. A System Administrator who isn't one reads the pages and doesn't post. Whether the Scheduling Coordinator posts too is ROL-OD-02.

## 13. States

| State | What shows | What the administrator can do |
|---|---|---|
| No shift, provider or audit line matches | "No shifts match these filters", and the same for each list | Change the filters |
| Days with no published schedule | "No schedule published for these days" / "Shifts appear here once the schedule is published." | Go back to Today |
| Nobody in the network is eligible for a gap | The form says so; it can still be posted, and stays open | Post it, or wait |
| The gap started while its form was open | "This shift already started, so it can't be posted." | Cancel |
| Loading | The table's outline, its headings in place | Wait |
| No hospital matches | "No hospitals match these filters" | Change them |
| A hospital is Delayed or Offline | First in the list, its state in words with since when | Open it |
| A hospital is Setting up | "Not live yet" for its connection; its page has the setup steps | Open it |
| Every feed up to date | "All feeds are up to date." over the feeds | Nothing |
| The page can't load | "We couldn't load the hospitals" / "Check your connection and try again." with **Try again** | Try again |
| An agent with no suggestions in the period | "No suggestions in the last 30 days" | Nothing |
| Someone without the role opens the link | "You don't have access to this page" / "Ask your administrator if you need it." with a way back to their own workspace | Go back |

⚠️ **Copy needed:** the copy in this PRD is a draft. DESIGN.md "Brand voice" isn't defined, so it's plain by default.

## 14. Accessibility

- States are words, with an icon or dot beside them, never a color alone.
- A hospital's row is read with its state: "Sidney Regional, Active, Delayed since 2:14 AM".
- A feed that changes state while the page is open is announced once, politely; the list doesn't reorder under the pointer or the focus until the page is reloaded or sorted.
- Opening an agent keeps the focus on its row and says whether it's open.
- A shift on the grid is read whole: "Critical Care RN, Alliance Community, Thu, Dec 31, 7:00 PM – 7:00 AM MT, Gap".
- Opening a provider or a hospital moves the focus to its title; going back returns it to the row it came from.
- After posting, the shift's new status is announced.

## 15. Acceptance criteria

| ID | Criterion |
|---|---|
| SYA-AC-01 | No page shows a patient's name, MRN, bed, value, note or alert, and none links into a chart (SYA-001). |
| SYA-AC-02 | Hospitals lists every hospital with its role, status, EHR and connection, and the Offline and Delayed ones come first (SYA-010). |
| SYA-AC-03 | No page shows the deployment posture (SYA-011). |
| SYA-AC-04 | Given Sidney Regional's lab feed stops, when its page is open, then Lab results turns Delayed with the time of the last result, the hospital reads Delayed, and no other hospital changes (SYA-021). |
| SYA-AC-05 | Given the same moment, when a clinician looks at Sidney Regional on Monitoring and the administrator looks at Hospitals, then both read the same state (SYA-004). |
| SYA-AC-06 | A feed the hospital turned off reads Off, and one it never had reads Not connected; neither makes the hospital Delayed (SYA-021). |
| SYA-AC-07 | Every running agent shows its autonomy and its classification in words (SYA-030). |
| SYA-AC-08 | The Deterioration Predictor reads as not available, with the reason, and shows no rate (SYA-030). |
| SYA-AC-09 | An acceptance rate always shows its count, and elapsed suggestions show apart from it (SYA-031). |
| SYA-AC-10 | Nothing on these pages changes a hospital, a feed or an agent, and posting a gap is the only action in the workspace (SYA-002, SYA-042). |
| SYA-AC-11 | Back from a hospital's page returns to the list with its search, filters and order (SYA-020). |
| SYA-AC-13 | An Operations Lead signs in to Administration › Operations, and each item of its Sidebar opens a page with content (SYA-005). |
| SYA-AC-14 | Given a gap, when an Operations Lead opens it and chooses Post to Marketplace, then Marketplace's request form opens with the hospital, discipline, unit, date and hours of the gap, none of them editable (SYA-042). |
| SYA-AC-15 | Given that form, when they post it, then the shift reads Posted, not covered, View request replaces Post to Marketplace, and the request is Open on Requests with who posted it for which hospital (SYA-042). |
| SYA-AC-16 | Posting a request doesn't change how many shifts are not covered, on Coverage or on Operations (SYA-041). |
| SYA-AC-17 | A shift with an active request, posted by Intercept or by the hospital, has View request and no Post to Marketplace (SYA-042). |
| SYA-AC-18 | When a clinician books the request, the shift reads Covered with their name; when they cancel, Posted, not covered; when the hospital cancels the request, Gap, and it can be posted again (SYA-042). |
| SYA-AC-19 | A System Administrator who isn't a super admin sees a gap with no Post to Marketplace, enabled or disabled (SYA-042, §12). |
| SYA-AC-20 | Given a provider's license expires before a shift starts, then that shift reads Not eligible with the reason, and the ones before it stay Covered (SYA-052). |
| SYA-AC-21 | Every number on Operations equals what the page it opens shows (SYA-061). |
| SYA-AC-22 | No page has a control, disabled or not, to assign a clinician, change presence, resolve a credential or change a setting (SYA-006). |
| SYA-AC-23 | A request Intercept posts is the first line of the audit trail, and no line names a patient (SYA-071). |
| SYA-AC-24 | Given a gap, when a super admin posts it, then it behaves as an Operations Lead's, and its Activity and the audit trail say Super admin, not their clinical role (SYA-042). |
| SYA-AC-25 | Given any of these tables, when a column's heading is clicked, then the rows sort by it, a second click reverses them and a third goes back to the default order; rows with nothing in that column stay last both ways (SYA-007). |
| SYA-AC-12 | A Client Administrator or a clinician who opens one of these links sees that they don't have access, and nothing of the page (§13). |

## 16. Open decisions

| ID | Question | Owner | Affects |
|---|---|---|---|
| SYA-OD-04 | ⚠️ **Assumption:** a hospital's statuses are Active, Setting up and Suspended. | Intercept | SYA-010 |
| SYA-OD-05 | ⚠️ **Decision needed:** how the deployment posture stays internal. Recommended: hidden by default, turned on from the Prototype menu. | Albert, Carlos | SYA-011 |
| SYA-OD-06 | ⚠️ **Assumption:** Intercept sees a hospital's settings and never changes them. | Intercept | SYA-020 |
| SYA-OD-07 | 🙋 Whether any other capability from Spec §5.7 with no SA- requirement belongs in this phase: the protocol library, agent autonomy controls. Recommended: none; they need their own requirements first. ✅ **Resolved:** the audit trail across hospitals is in (SYA-071). | Albert, Carlos | §1.3 |
| SYA-OD-08 | 🙋 When a delayed feed counts as Unavailable, per feed. | Engineering | SYA-021 |
| SYA-OD-09 | 🙋 Whether the two revenue agents are listed (Q-10 asks whether those items appear only in an investor version). Recommended: leave them out until Q-10 is answered. | Albert | SYA-030 |
| SYA-OD-10 | ⚠️ **Decision needed:** the agents' names here: the spec's working names, or what clinicians see. Recommended: what clinicians see. | Product | SYA-030 |
| SYA-OD-11 | ⚠️ **Assumption:** how acceptance is counted (30 days, elapsed apart, modified counts as taken, network-wide). | Clinical, Intercept | SYA-031 |
| SYA-OD-12 | ⚠️ **Assumption:** Coverage shows seven days from today, in two 12-hour shifts a day; whether hospitals need other shift lengths. | Operations | SYA-040 |
| SYA-OD-13 | ⚠️ **Assumption:** a gap is posted whole; its discipline, unit, date and hours can't be changed in the form. | Operations | SYA-042 |
| SYA-OD-14 | 🙋 What can be done with a shift whose clinician isn't eligible: replace them, post it, or wait for the credential. Today it's shown and explained only. | Operations, Credentialing | SYA-042, SYA-006 |
| SYA-OD-15 | 🙋 Who withdraws or edits a request Intercept posted for a hospital, and whether the hospital approves it before it's posted. | Operations, Intercept | SYA-042 |
| SYA-OD-16 | ⚠️ **Assumption:** the credentials a shift needs. | Credentialing | SYA-052 |
| SYA-OD-17 | ⚠️ **Assumption:** Operations looks 7 days ahead for coverage and 30 for credentials. | Operations | SYA-061 |
| SYA-OD-18 | ⚠️ **Assumption:** the audit trail's five kinds, and that every Administration role reads it. How long it's kept and whether it's exported are open. | Compliance, Intercept | SYA-071 |

### Settled

Their rules are in the sections named here; the IDs stay so they're never reused.

- **SYA-OD-01** → 1. Overview
- **SYA-OD-02** → SYA-005
- **SYA-OD-03** → SYA-005
- **SYA-OD-19** → SYA-042

## 17. Dependencies

| Depends on | For |
|---|---|
| The simulator's feeds and "hospital feed down" | Live states (SYA-021) |
| [marketplace.md](marketplace.md) (MKT-002, MKT-005, MKT-030) | Eligibility, one record on every side and the request form (SYA-042, SYA-052) |
| The published schedule, presence and call routing (Spec §5.15, §5.17) | Coverage and Operations (SYA-040, SYA-060) |
| The credentialing partner (§5.14) | Credentials and when they were verified (SYA-051) |
| [client-administration.md](client-administration.md) | The hospital's settings shown read only (SYA-020) |
| AI Governance and Safety (Spec §6.16) | Postures and acceptance (SYA-030, SYA-031) |
| Authorization and Role Management (Spec §6.3) | Who opens these pages (SYA-AC-12) |
