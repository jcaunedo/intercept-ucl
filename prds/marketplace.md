---
requirements: [SC-07, SC-08, SC-09]
status: proposed — confirm with Albert and Intercept
---

<!--
Created: Dec 11, 2026
Created by: Julio Caunedo
Last updated: Dec 28, 2026
Latest update: On every Marketplace table, **Status** is the second column, right after what names the row, and Clinician network's **Flags** take that place (MKT-008, with its design rationale). Why: the three pages had it in different places, so it had to be found again on each; now what needs attention is read next to who or what it's about. The same day, Intercept oversight's **Contracts & billing** was built: each hospital's **service agreement** (MKT-045), read only and with no amounts.
Recent updates: On Dec 23, 2026, Intercept oversight's **Clinician network** was built (MKT-041): every independent clinician with their licenses, privileges, work done and credential flags. The same day **Open** and **Unfilled** became dashed in every view, and Requests got its calendar, where the consults-only filters are muted but clickable.
Scope: The Marketplace workspace in Intercept Live: its three sides (the independent clinician, the hospital requesting coverage, Intercept oversight), what each page is for, its two transaction types (shift coverage and specialist consults), the Marketplace Curator, the rules every page follows, and what stays out until the 2027 Marketplace build. Built today: the workspace switch, Intercept oversight's Sidebar, its Requests (`marketplace/requests/`) with a request's details, its Clinician network (`marketplace/clinician-network/`), its Contracts & billing (`marketplace/contracts/`), and the specialist's Consults (`specialist-workspace/`).
Purpose: Gives the Marketplace one home. The Sidebar owns its items (NAV-022), Specialty Care Access owns the consult, Schedule owns Open shifts inside Clinical; this PRD owns what the workspace does and the rules its pages share, so they're settled before the pages are designed.
-->

# PRD — Marketplace

**Product:** Intercept Live — Virtual Care OS  
**Module:** Marketplace (Spec §5.18), with the Independent Clinician (§3.10), the Eligibility Rules Engine (§6.7), Credentialing (§5.14) and Scheduling and Coverage (§5.15)  
**Location:** the **Marketplace** workspace, picked in the account menu's Workspace group ([account-menu.md](account-menu.md), "ACM-010 — Workspace switcher"); it lands on Requests, or on Consults or Open shifts for an independent clinician (MKT-010). Entry points from Clinical: Schedule › Open shifts, Request specialist on a patient's page, Administration's Coverage › Post to Marketplace (MKT-012)  
**Audience:** Independent clinicians (specialists who take consults among them); hospitals requesting coverage (Client Administrators, Client Managers, a Client-side Marketplace Curator); Intercept oversight (System Administrators, the Operations Lead, an Intercept-side Marketplace Curator)  
**Description:** Where hospitals that need a clinician meet credentialed clinicians who can cover it: a shift, or a specialist consult for one patient.  
**Source:** `src/layouts/intercept-live/intercept-live.tsx` (`marketplaceGroups`, `workspaceNav`, the Marketplace pages' empty states), `src/layouts/intercept-live/marketplace/requests/requests-panel.tsx` (`RequestsPanel`: Intercept oversight's Requests), `src/layouts/intercept-live/marketplace/requests/request-details-dialog.tsx` (`RequestDetailsDialog`: a request's details), `src/layouts/intercept-live/marketplace/clinician-network/clinician-network-panel.tsx` (`ClinicianNetworkPanel`: Intercept oversight's Clinician network), `src/layouts/intercept-live/marketplace/contracts/contracts-panel.tsx` (`ContractsPanel`: Intercept oversight's Contracts & billing), `src/layouts/intercept-live/specialist-workspace/specialist-workspace.tsx` (`SpecialistWorkspace`: the independent clinician's Sidebar and Consults)  
**Figma:** intercept.ds `sidebar` Role=Marketplace oversight (`1001:544`), Intercept oversight's Sidebar; Intercept-Live `Marketplace - Requests` (`491:7635`), Intercept oversight's Requests  
**Status:** Draft. Concept depth in the Spec (full specification deferred to the 2027 build); ships as **Preview** while its Phase 2 scope is confirmed (MKT-OD-01). Built: the switch, Intercept oversight's Sidebar, its Requests with a request's details, its Clinician network, its Contracts & billing (the service agreements; no billing), the specialist's Consults. Not built: the independent clinician's other pages (empty states), the hospital's side and the Curator's. Every ⚠️ **Decision needed:** below is listed in §13  
**Last updated:** December 28, 2026

---

## 1. Overview

The Marketplace matches hospital demand with credentialed clinician supply (Spec §5.18). It has two transaction types, both first class:

- **Shift coverage:** fulfilling a staffing need for a defined period. A hospital posts a coverage need (a 12-hour intensivist shift, a weekend APP block, a Sunday-night Critical Care RN slot); eligible clinicians see it and one takes it.
- **Specialist consult:** fulfilling a patient-specific clinical need. A hospital needs a specialist for one patient (a neurologist for a stroke code, a cardiologist for an unstable inpatient); eligible specialists get the offer and one accepts. Minutes to hours, not a shift.

Both use the same eligibility rules, credentialing data and clinicians: many specialists take both kinds of work. The difference is in how each is shown, not in what's behind it (§5.18).

The workspace has three sides, each with its own Sidebar ([sidebar.md](sidebar.md), "NAV-022 — Marketplace items"): the **independent clinician** who supplies coverage, the **hospital** that needs it, and **Intercept oversight**, which sees the whole network. Intercept's own clinicians rarely open the workspace: they reach the Marketplace from where they already work in Clinical (MKT-012).

ℹ️ Related specs: the consult end to end (request, matching, routing, the specialist's side, recommendations) is in [specialty-care-access.md](specialty-care-access.md); the Sidebar items of each side in [sidebar.md](sidebar.md) ("NAV-022 — Marketplace items"); the workspace switch in [account-menu.md](account-menu.md) ("ACM-010 — Workspace switcher"); Open shifts inside Clinical in [schedule.md](schedule.md) ("SCH-070 — Open shifts"); the terms in [glossary.md](glossary.md) (Marketplace, Independent Clinician, Request (Marketplace), Open shifts, Consults (Marketplace), Marketplace Curator).

### 1.1 Source documents

1. System Specification (`documents/Intercept Live - Virtual Care OS - System Specifications.md`): §5.18 Marketplace (two transaction types, the Marketplace Curators, encounter-scoped patient-side participants, take-rate accounting and settlement), §3.10 Independent Clinician, §6.7 Eligibility Rules Engine, §6.24 Billing, §7.35 Stripe Connect, §9.2 (three workspaces).
2. Requirements specification snapshot (`documents/specs/requirements-specification.md`): SC-07 (the specialist's own consult view), SC-08 (network view, read only), SC-09 (no pricing, booking, take rate or settlement shown; DEC-03).
3. Left Nav Spec (`documents/Intercept Live — Left Nav Spec.md`): the Marketplace workspace's sides, items and landing pages; "Preview" while its Phase 2 scope is confirmed; ⌘K's scope in Marketplace; the Marketplace's entry points in Clinical.
4. Client meeting, December 2026 (`documents/meetings/Physician Marketplace Development.md`): the Marketplace explored now, its two stages, a specialist from another of the health system's hospitals, cross-state licensing.

### 1.2 What's in this PRD

| Part | Requirements | Here |
|---|---|---|
| **The workspace** (who has it, switching, landing, entry points) | Left Nav Spec; NAV-022 | MKT-010 to MKT-012 |
| **Independent clinician's side** | SC-07; §3.10 | MKT-020 to MKT-025 |
| **Hospital's side** | §5.18 | MKT-030 to MKT-033 |
| **Intercept oversight** | SC-08; §5.18 | MKT-040 to MKT-045 |
| **Marketplace Curator** | §5.18; SCA-029 | MKT-004, MKT-042 |
| **How it rolls out** (its two stages) | Client meeting, December 2026 | §1.4 |

### 1.3 Out of scope

| Experience | Where it belongs |
|---|---|
| The consult itself: request, eligible list, routing, offer, packet, session, recommendations | [specialty-care-access.md](specialty-care-access.md) |
| Open shifts and requesting a shift inside Clinical | [schedule.md](schedule.md) ("SCH-070 — Open shifts") |
| Building and publishing the schedule (Coverage) | Administration, no PRD yet |
| Pricing, rates, take rate, settlement, payouts, invoices, earnings | The 2027 Marketplace build (SC-09; MKT-003) |
| Self-registration, KYC, tax forms, payout setup | The 2027 Marketplace build (§3.10, §7.35) |
| Disputes, quality assurance, supply-demand balancing, liquidity monitoring | The 2027 Marketplace build (§5.18) |
| Patient-side participants in a consult (consent, the family joining) | [specialty-care-access.md](specialty-care-access.md) (SCA-044) |

### 1.4 How it rolls out

The Marketplace is explored now, ahead of the 2027 build, and the prototype grows toward it. Intercept's clinicians see it as a selling point for hospitals that want the technology without Intercept's clinical services: "Uber for physicians", where an eligible specialist takes a request as a driver takes the next fare (SCA-023).

It comes in two stages, set by licensing law rather than by the product:

1. **Inside one health system, in one state (the next one to two years).** A health system's own marketplace: its hospitals in one state, its clinicians credentialed by the system and licensed in that state. A hospital without a specialty reaches the system's specialist at another of its hospitals, hundreds of miles away, instead of sending the patient outside the system. E.g. Integris (16 hospitals in Oklahoma) or Cleveland Clinic (eight hospitals in Ohio).
2. **National (about five years out).** Open across states once one national license lets a physician practice anywhere in the US. The platform is ready when the law follows.

ℹ️ The first stage fits MKT-002 as it stands: every clinician is licensed in the patient's state and privileged at the hospital.

🙋 **Open question:** whether a health system's marketplace is limited to its own hospitals and clinicians in the first stage, and how it joins the wider network later (MKT-OD-14).

🙋 **Open question:** whether any state lets an out-of-state physician consult without its license (a second opinion, a telemedicine permit, an exception for underserved areas). If so, MKT-002 would need an exception; until then it holds (MKT-OD-15).

## 2. Users and use cases

| User | Side | What they do here |
|---|---|---|
| **Independent clinician** (§3.10) | Supply | A credentialed intensivist, APP, Critical Care RN or specialist working as a network member, not an employee of a hospital. Finds shifts they're eligible for, books them, keeps their credentials current. Works their booked shifts in Clinical (MKT-022) |
| **Specialist who takes consults** | Supply | An independent clinician who also answers consult offers; lands on Consults (SCA-033) |
| **Hospital requesting coverage** (Client Administrator, Client Manager) | Demand | Posts coverage requests, follows their status, sees the clinicians who can cover them |
| **Client-side Marketplace Curator** | Demand | A person the hospital names (often a Medical Director or Department Chair, or the Client Administrator) who approves which independent clinicians may work at the hospital (§5.18; MKT-004) |
| **Intercept oversight** (System Administrator, Operations Lead) | Platform | Sees every request, open shift and clinician in the network |
| **Intercept-side Marketplace Curator** | Platform | Processes the agreement after a consult taken by a specialist outside the hospital's service agreements (SCA-029); handles flagged credentials |
| **Intercept clinician** (intensivist, APP, Critical Care RN) | Either | Picks up open shifts from Schedule and requests specialists from a patient's page, without opening the workspace (MKT-012) |

ℹ️ The profile in CONVENTIONS.md lists the independent clinician as not a prototype user (Marketplace, 2027). The specialist's Consults is the exception: Specialty Care Access needed a specialist's side to run (SCA-033), and the prototype reaches it from Prototype › View as specialist.

| Use case | Who | What happens |
|---|---|---|
| **Answer an Emergent consult** | Specialist | Consults rings; they accept and the consult opens (SCA-031). Built |
| **Reach a specialist elsewhere in the system** | Clinician at one of a health system's hospitals | A hand injury in an ED with no hand surgeon: a hand surgeon at another of the system's hospitals accepts the request, looks at the X-ray on video and says whether the patient needs the nearest hospital now, or a splint and a follow-up next week (§1.4, SCA-023) |
| **Pick up a weekend shift** | Independent clinician | Open shifts lists a Saturday night at Sidney Regional; they take it and it moves to My bookings (MKT-021) |
| **Cover a gap** | Hospital | Posts a coverage request for a Sunday-night Critical Care RN; Requests shows it Open until someone books it (MKT-030, MKT-031) |
| **Watch the network** | Intercept oversight | Requests shows every open request and consult, and how long each has waited (MKT-040) |
| **Process an agreement after a consult** | Intercept-side Curator | A consult taken by a specialist outside Sidney Regional's agreements shows up to process; treatment already happened (MKT-042) |

## 3. Rules every page follows

### MKT-001 — Two transaction types, one Marketplace

Shift coverage and specialist consults share the Marketplace's pages: a hospital's Requests and Intercept's Requests list both (SCA-070), and a specialist sees consults and shifts in one Sidebar. Each keeps its own shape: a consult is offered and accepted in minutes and lives under **Consults**; a shift is booked ahead and lives under **My bookings**. Kept apart in the Sidebar because a consult lasts minutes and a booking a shift (NAV-022).

### MKT-002 — Eligibility is never waived

A clinician sees and can take only work they're eligible for: licensed in the hospital's state, privileged at the hospital, credentials current (§6.7), and for a consult also board-certified in the specialty (SCA-020). What they can't take never appears in their lists. No urgency, curation or agreement overrides it.

### MKT-003 — No money in this phase

No page shows a price, rate, take rate, settlement, payout or invoice (SC-09, DEC-03). **Earnings** and **Contracts & billing** stay in the Sidebar and say so:

- Earnings: "Not shown in this phase" / "Earnings will appear here once the Marketplace launches."
- ~~Contracts & billing: "Not shown in this phase" / "Contracts and billing will appear here once the Marketplace launches."~~ Intercept oversight's Contracts & billing shows the service agreements, with no amounts, and a **Billing** card: "Not shown in this phase. Billing will appear here once the Marketplace launches." (MKT-045). The hospital's side keeps the empty state (MKT-033).

✅ **Resolved:** an agreement's status, term and specialists aren't money, so they show in this phase; what it costs, and billing, don't.

⚠️ **Decision needed (MKT-OD-03):** keep Earnings as a "not shown in this phase" page, or hide it until 2027. Recommended: keep it, so the Sidebar matches intercept.ds and the 2027 scope is visible.

### MKT-004 — Treatment first; curation widens access

The Marketplace Curator widens a hospital's access to clinicians; it never holds up care.

- **Consults:** no curation step before a consult, at any urgency. An eligible specialist outside the hospital's service agreements can take it; the Curator processes the agreement after (SCA-029).
- **Shifts:** ⚠️ **Decision needed (MKT-OD-04):** whether a Client-side Curator approves an independent clinician before they can book shifts at the hospital. The Spec has both: routine bookings between known participants flow with no curation, while a hospital may approve which independent clinicians work there (§5.18). Recommended: the Curator approves a clinician for the hospital once, and that clinician's bookings there then flow without a per-shift approval. A shift isn't urgent the way a consult is, so a one-time approval doesn't hold up care.

### MKT-005 — One record, the same status everywhere

A hospital's request and the open shift a clinician sees are the same record. Its status is the same on the hospital's Requests, Intercept's Requests (its Open shifts view included, MKT-041), the clinician's Open shifts or My bookings, and Schedule in Clinical, and it changes everywhere at once. No page keeps a copy: an open shift is the request while it's Open and ahead. The consult's statuses follow Specialty Care Access (SCA-062).

### MKT-006 — Workspace-wide tools

Ask Intercept Live works in Marketplace with the operational data agent (§8.8), not the clinical one ([sidebar.md](sidebar.md), "NAV-030 — Ask Intercept Live"). ⌘K searches shifts, clinicians and requests (Left Nav Spec). Neither shows a patient's record outside an accepted consult (SCA-032) or a booked shift (MKT-022).

### MKT-007 — Clinical alerts wait outside Clinical

Patients' alert toasts don't show anywhere in the Marketplace: the work there is staffing, not a patient's care. They aren't lost: they wait, and come back when the user returns to Clinical, as on the handoff page (PRD Shift handoff HND-012). The alerts stay in Clinical's Sidebar dot, its cards and the live feed. A call that rings for the user (a hospital's consult request, an escalation sent to them) still comes through: it waits for an answer wherever they are (PRD Escalation ESC-014).

No clinical alert toasts in the Marketplace workspace; they come back in Clinical.

### MKT-008 — Status is the second column on every table

Every Marketplace table that shows where its rows stand has that column **second**, right after the one that names the row, on every tab, quick filter and width:

| Page | Names the row | Second column |
|---|---|---|
| **Requests** (MKT-040, MKT-031) | Discipline, over its unit | **Status** |
| **Clinician network** (MKT-041, MKT-032) | Clinician, over their role | **Flags** |
| **Contracts & billing** (MKT-045) | Hospital | **Status** |

- **"Status" is the row's own state**, one per row. Clinician network's column stays **Flags**: a clinician has no status, only credentials that need attention, and may have none or several. It takes the same place because it answers the same question: does this row need someone?
- **It never moves.** A view whose rows all share one status (Open shifts) keeps the column where it is.
- **A new Marketplace table follows it**, the independent clinician's and the hospital's included.

**Design rationale:**

- **Same place, no searching.** The people who use one of these pages use the others. A column that keeps its place is found without reading the headers again; TraceLink's design guidelines ask for it, with Status as their example ([Table view](https://opus.tracelink.com/documentation/en-US/anthem/Content/topics/components/cards_data_display/table_view.htm)).
- **The name first.** A state means little until the reader knows whose it is, so what names the row stays first, as Nielsen Norman Group advises ([Data tables](https://www.nngroup.com/articles/data-tables/)).
- **Then what matters most.** Columns run by importance, left to right ([Cloudscape](https://cloudscape.design/patterns/resource-management/view/table-view), [GitLab](https://design.gitlab.com/components/table)). These pages are opened to find what needs someone: a shift still open, a license or an agreement about to expire.
- **Why not first:** "Expires in 23 days" before the hospital's name says nothing yet.
- **Why not last**, as Shopify's example tables have it ([Index table](https://shopify.dev/docs/api/app-home/latest/patterns/compositions/index-table.md)): it's far from the name, it's the first column out of view when a narrow page scrolls sideways, and the last place is where row actions go.
- **"Second" holds where "after the dates" can't:** the three tables have different columns, and all of them have a first one.
- **The rest of the app does it:** Clinical's Patients table has Status second, after the patient, and so do a patient's active orders ([patient-details-orders.md](patient-details-orders.md), "PDR-060 — Active orders") and, on their Chart, the problem list, medical history and imaging reports ([patient-details-chart.md](patient-details-chart.md)). Lab results are the exception: their status says whether a result is final, and the result itself comes first.

ℹ️ No standard sets where a status column goes; second is this product's choice, from the general guidance above.

✅ **Resolved:** Status, or Flags on Clinician network, is the second column on every Marketplace table.

## 4. The workspace

### MKT-010 — Who has it, and where they land

Who has the Marketplace, which side each role sees and where it lands are in [roles.md](roles.md) ("ROL-020 — Which workspaces each role has", "ROL-024 — Which side of the Marketplace each role sees"): the clinician's side lands on **Consults** for someone who takes consults and **Open shifts** otherwise; the hospital's side and Intercept oversight land on **Requests**.

The account menu switches workspace and lands on the workspace's first page; it never changes the hospital in view or the user's organization ([account-menu.md](account-menu.md), "ACM-010 — Workspace switcher"). Marketplace carries a **Preview** tag in the switcher while its Phase 2 scope is confirmed. Someone with one workspace never sees the switcher.

The prototype's switch shows Intercept oversight's Sidebar (Requests, Clinician network · Contracts & billing) and lands on Requests; every page shows its empty state. The specialist's side opens from Prototype › View as specialist instead (SCA-033).

### MKT-011 — Each side's Sidebar

Each side has its own items, in [sidebar.md](sidebar.md) ("NAV-022 — Marketplace items"). This PRD defines what each page does (§5 to §7). The hospital side has a **New coverage request** button at the top of its Sidebar, because it's an action, not a place.

### MKT-012 — Reaching the Marketplace from Clinical

Clinicians shouldn't switch workspaces to pick up a shift or get a consult ([sidebar.md](sidebar.md), "NAV-070 — Not in the Sidebar"):

| From | Opens | Owned by |
|---|---|---|
| Schedule › **Open shifts** | The Marketplace shifts the clinician is eligible for, beside their own hospitals' open shifts | [schedule.md](schedule.md) ("SCH-070 — Open shifts") |
| A patient's page › **Request specialist** | The consult request form | [specialty-care-access.md](specialty-care-access.md) |
| Administration › Coverage › **Post to Marketplace** | A coverage request from a gap in the schedule (MKT-030) | Administration, no PRD yet |

⚠️ **Decision needed (MKT-OD-05):** whether Schedule's Open shifts mixes the Marketplace's shifts with the clinician's own hospitals' open shifts, and how it tells them apart. Recommended: one list, each Marketplace shift marked with its hospital, so an Intercept clinician picks up extra work in one place.

## 5. The independent clinician's side

### MKT-020 — Consults

A specialist's consult offers, the consults under way, those delivered and the past ones. First in the Sidebar for specialists who take consults, with a red dot while an Emergent offer waits and a blue one for any other offer. Everything it does is in [specialty-care-access.md](specialty-care-access.md) (SCA-030 to SCA-033). Built.

### MKT-021 — Open shifts

The shifts the clinician can take, across every hospital they're eligible for (MKT-002), soonest first. Each shift shows the hospital and its state, the unit, the role (intensivist, APP, Critical Care RN), the date and the start and end times in the hospital's time zone, saying which zone. Only shifts still to come.

- **Taking a shift:** an authorized, eligible clinician books it at once, with no approval step: being eligible (MKT-002) and approved for the hospital (MKT-004) is the approval. A hospital whose policy explicitly requires approving each booking keeps that step: the shift shows **Awaiting approval** until the hospital approves it. Instant booking by default, approval only where hospital policy requires it (MKT-OD-12); Schedule's open shifts follow the same rule (SCH-OD-04). Once taken, the shift leaves Open shifts for everyone and appears in the clinician's My bookings and on the hospital's Requests as Booked (MKT-005).
- **A shift that clashes** with one of their bookings or their rest rules: as Schedule decides (SCH-OD-04).
- **Nothing to show:** "No open shifts" / "Shifts you're eligible for will appear here." (built).

🙋 **Open question:** when the clinician sees nothing because a credential has expired, should Open shifts say so ("Your Nebraska license expired Dec 1. Renew it in Credentials to see shifts in Nebraska.")? Recommended: yes. MKT-002 keeps ineligible shifts out, but the clinician should know why the list is empty (MKT-OD-06).

### MKT-022 — My bookings

The shifts the clinician has booked, upcoming first, then past ones. Each shows what Open shifts showed, and its status. During a booked shift, the clinician works in Clinical with the access of that shift: that hospital's patients, for the shift's hours (§3.10, "per-shift access"). Access ends when the shift does.

- **Nothing to show:** "No bookings" / "Shifts you've booked will appear here." (built).

⚠️ **Decision needed (MKT-OD-07):** whether a clinician can cancel a booking, until when, and what the hospital sees. Recommended: cancel up to a cutoff the hospital sets; the shift goes back to Open shifts and the hospital's request reads Open again.

### MKT-023 — Schedule

The clinician's booked shifts and the hours they take consults, on a calendar, as Schedule shows an Intercept clinician's shifts ([schedule.md](schedule.md)).

- **Nothing to show:** "Nothing scheduled" / "Your shifts and consult hours will appear here." (built).

⚠️ **Assumption:** a specialist sets the hours they take consults here, and those hours feed the availability the consult's eligible list shows (SCA-021). Also in §13 (MKT-OD-08).

### MKT-024 — Credentials

The clinician's state licenses, hospital privileges and board certifications, each with when it expires. They decide what Open shifts and consult offers the clinician gets (MKT-002). It's the independent clinician's version of the account menu's Profile & credentials ([account-menu.md](account-menu.md)); the data comes from Credentialing (§5.14).

- **Nothing to show:** "No credentials on file" / "Your licenses, privileges and board certifications will appear here." (built).

ℹ️ Self-registration and the credentialing workflow (§3.10) are 2027.

### MKT-025 — Earnings

An empty state in this phase: "Not shown in this phase" / "Earnings will appear here once the Marketplace launches." (built; MKT-003).

## 6. The hospital's side

ℹ️ Not built, and not drawn in Figma: intercept.ds's Marketplace variant is Intercept oversight's side (Role=Marketplace oversight; NAV-OD-11).

### MKT-030 — New coverage request

The button at the top of the hospital's Sidebar opens a form for one coverage need: the discipline (the role), the unit, the date, the start and end times, and a note for the clinician. Before posting, it shows how many clinicians are eligible for it, so the hospital knows whether it's likely to be filled. Administration's Coverage › Post to Marketplace opens the same form, filled in from the gap in the schedule.

⚠️ **Assumption:** the form's fields and the eligible count follow the consult's request form (SCA-021); not designed. Also in §13 (MKT-OD-09).

### MKT-031 — Requests

The hospital's own requests, coverage and consults (SCA-070), newest first, with Intercept oversight's columns but the hospital (MKT-040): its discipline and unit, its status (MKT-008), its type, the date or urgency, who it's assigned to and how long it has waited. A hospital never sees another hospital's requests. Its quick filters are Intercept oversight's but Agreements to process (Intercept's, MKT-042): All, Shift coverage, Specialist consult, **Open shifts** and Waiting.

The hospital side has no **Open shifts** page or Sidebar item: its open shifts are its own coverage requests still Open and ahead, which Requests' **Open shifts** filter shows (MKT-005, MKT-041). The Left Nav Spec's hospital side never had it, and intercept.ds draws it on no side (MKT-OD-11).

⚠️ **Assumption:** a coverage request's statuses are **Open** (posted, nobody booked), **Booked** (a clinician took it), **Completed** (the shift happened), **Unfilled** (its start passed with nobody booked) and **Cancelled**. A consult's are Specialty Care Access's (SCA-062). Also in §13 (MKT-OD-09).

### MKT-032 — Clinician network

The clinicians who can work at the hospital: their role or specialty, the states they're licensed in, whether they're privileged at this hospital, and the shifts and consults they've done there. Read only, with no rates (SC-08, SC-09; SCA-071). Where a Client-side Curator approves clinicians (MKT-004), they do it here.

### MKT-033 — Contracts & billing

An empty state in this phase (MKT-003).

The hospital side doesn't list Open shifts in its Sidebar (MKT-031).

## 7. Intercept oversight

### MKT-040 — Requests

Every request in the network, coverage and consults, from every hospital, with the hospital and the same columns as the hospital's Requests (MKT-031). Requests still waiting for a clinician (a shift Open or Awaiting approval, a consult Requested or Matched) come first, longest-waiting at the top, so what has waited longest is seen first; then the rest, oldest posted first. Built from Intercept-Live `Marketplace - Requests` (`491:7635`):

- **Hospital tabs:** All hospitals, then each hospital alphabetically, each with its number of requests; a hospital's tab also counts its urgent and emergent consults, closed ones included, in Critical's red when one is Emergent, High's orange otherwise (MKT-OD-17). All hospitals has no second counter. Picking a hospital narrows the page to it.

  The second counter is the hospital's urgent and emergent consults, closed ones included, red when one is Emergent; none on All hospitals, as the design draws (Alliance, Sidney, Chadron).
- **Title:** Monitoring's summary: the requests shown and where, bold, then how many of them are waiting: "**9 requests across 5 hospitals** · 2 waiting"; one hospital, picked on its tab or the only one the filters leave, by name: "**2 requests at Alliance Community** · 1 waiting". It follows the search and the quick filter.

  The title follows Monitoring's naming ("27 patients across 5 hospitals · 8 active alerts"), with **waiting** in the place of active alerts: what still needs someone.
- **Search and quick filters:** Search requests (discipline, type, hospital, assignee), then the quick filters, one at a time, each but All with its count in the hospital picked (on the calendar, its shifts only; below):
  - **All:** every type and status.
  - **Shift coverage:** every shift coverage request, whatever its status.
  - **Specialist consult:** every specialist consult.
  - **Open shifts:** shift coverage still **Open** whose start is ahead: what clinicians can still book (MKT-041). A shift booked, cancelled or started unfilled leaves it, and stays under All and Shift coverage.
  - **Waiting:** what's still waiting to be fulfilled: a shift Open or Awaiting approval, a consult Requested or Matched.
  - **Agreements to process:** consults whose agreement is still to process (MKT-042); a processed one leaves it.

  The filter picked is in the page's address (`view=open-shifts`), so a link opens on it.

  The filter is **Waiting**, so **Unfilled** stays the status of a shift that started with nobody booked (MKT-031). Closes MKT-OD-18.
- **Table and Calendar:** at the right end of the quick filters' row, Monitoring's icon toggle switches how the requests show (`rows-3` Table, `calendar` Calendar; the name in a tooltip). Table is the default.
  - **Table:** Discipline over its unit, **Status** (MKT-008), Type, Hospital, When, Assigned to, Posted.
  - **Calendar:** Schedule's calendar. Its bar has the period's title on the left~~, with the consults it leaves out after it~~; on the right the arrows and **Today**, **Day**, **Week** and **Month** (Month by default), and a status filter, **All statuses** by default, that narrows every view to one status. Each shift coverage request is in its status's colors (Open yellow, Booked blue, Completed green, Unfilled red, Cancelled gray and struck through), drawn as Schedule draws its shifts: the day or night icon first (sun or moon, from the start in the hospital's hours), ~~a 2px left edge on Week and Day,~~ no edge on Week and Day (their fill alone), and an **Open** or **Unfilled** shift dashed with no fill, as Schedule's open shifts, since nobody is on it; ~~with a legend~~ the status filter's options carry each color, and there's no legend. The whole request is in its tooltip, its hours with the hospital's time zone spelled out ("7:00 PM – 7:00 AM Mountain Time"; the grid and the table keep the short "MT"); it opens the request's details (MKT-043).

    ✅ **Resolved:** the hover card spells the time zone out, since "MT" alone wasn't explained anywhere.
    - **Month:** Sunday first. Each request is a chip on its day in the hospital's own time zone: its start, its role, and on All hospitals its hospital ("7 AM Intensivist · Bridgeport"). A day shows three, then **+n more**, ~~which lists the day's every shift~~ which opens that day, as does the day's date (as on Schedule).
    - **Week** and **Day:** the hours, opening at 6 AM. Each request is a block from its start to its end in its hospital's own hours (a night shift runs into the next day, marked "(cont.)"): its role (and hospital on All hospitals), its hours with the zone, its status and who's booked. Shifts at the same time sit side by side. No line for now: the hospitals keep different clocks.
  - **Consults aren't on the calendar:** a consult is for now, not a shift on a day. ~~The calendar says how many the filters leave ("4 specialist consults aren't on the calendar") with **Show in table**~~ The calendar doesn't mention the consults it leaves out: the title counts what it holds, and the consults-only chips lead to the table (below). ~~with only consults left (Specialist consult, Agreements to process), it says so in an empty state with Show in table~~ With only consults left (Waiting, or a search), it shows an empty period ~~with that same line~~.
  - The hospital tabs, search and quick filters apply in both; Group by hospital is the table's only and shows only there.
  - **The quick filters on the calendar:** each chip counts the calendar's shifts only, as the title does ("Waiting · 7" beside "7 waiting"; the table's Waiting · 8 counts a consult too). **Specialist consult** and **Agreements to process**, which only ever match consults, stay in their place, muted, ~~without a count~~ with the table's count (the consults they open there, "Specialist consult · 4"), so the row keeps its width between Table and Calendar, their tooltip saying "Consults aren't on the calendar. The table shows them." ~~They're disabled.~~ They stay clickable: the label turns dark on hover, and a click opens the table with that view picked. Switching to the calendar with one of them picked shows All, and a link that pairs one with the calendar opens on All.

  ✅ **Resolved:** on the calendar the chips count its shifts, so they match the title, and the consults-only chips are muted with a tooltip instead of leading to an empty state.

  ✅ **Resolved:** the two calendars show a shift the same way; only the color differs (Requests' is the status, Schedule's the kind of shift). An open shift is dashed in both.

  ✅ **Resolved:** a muted consults-only chip is clickable and opens the table on its view, so it's the way to the consults from the calendar; the bar's note of consults left out, with Show in table, is gone. It keeps the table's count, so the chips don't change width when switching between Table and Calendar.

  ✅ **Resolved:** Requests offers a calendar of its shift coverage beside the table, consults left to the table, chips in the status badges' colors. A coverage board (hospitals by day) was tried and left out.

  ✅ **Resolved:** the calendar has Schedule's Month, Week and Day, and behaves as Schedule's: a day's date and its +n more open that day.

  ✅ **Resolved:** the calendar's bar follows Figma: ~~the consults note beside the title,~~ the title alone, Day · Week · Month in that order (Schedule's too), and a status filter in place of the legend, its options in each status's colors.

  ✅ **Resolved:** the page's address keeps the calendar as it keeps the quick filter (`view=`): `layout=calendar`, the calendar's Week or Day (`period=week`), and its status filter (`status=booked`), each left out at its default (Table, Month, All statuses). A copied link opens the same view.

  🙋 **Open question:** does the hospital's own Requests (MKT-031) get the calendar too?
- **Group by hospital:** a switch right of the tabs; on, the rows are grouped by hospital, alphabetically, a band with the hospital's name over its requests (MKT-OD-20). Named for what it groups by, as Monitoring's: "location" also reads as unit or bed, which the rows show under the discipline. Grouping is for All hospitals: on a hospital's tab the switch shows off, and All hospitals brings back the choice. The switch is always enabled: turning it on from a hospital's tab goes to All hospitals, grouped, as Monitoring's Group by hospital does (PRD Monitoring MON-015).

  The switch stays enabled on a hospital's tab, and turning it on there goes to All hospitals, grouped.

  The switch is **Group by hospital** (was Group by location), and grouping puts a band with each hospital's name over its requests, as built.
- **Columns:** Discipline (a shift's role or a consult's specialty, over its unit in muted text as When's hours: "Intensivist" over "ICU"; a consult without a unit has one line), Type (Shift coverage / Specialist consult), Hospital, When (a shift's date over its hours in the hospital's time zone, "7:00 AM – 7:00 PM MT"; a consult's urgency, Emergent with a solid red icon (circle-alert-filled), Urgent a solid orange one (triangle-alert-solid), Routine as text), Status (a coverage request's, MKT-031, plus **Awaiting approval**, MKT-OD-12; a consult's, SCA-062; ~~beside it, an amber **Agreement to process** badge while a consult's agreement waits, MKT-042~~ the status alone: a consult whose agreement waits has no badge on the row, the Agreements to process chip finds it and its details carry the badge, MKT-042), Assigned to (the clinician's avatar, name and role; "—" while nobody has it) and Posted ("4 days ago", the exact time in its tooltip). When and Posted sort the table.
- **Rows:** a click anywhere on a row, or the discipline from the keyboard, opens the request's details in a modal (MKT-043).
- **Status meanings:** hovering or focusing a status badge shows what the status means, in a tooltip; screen readers hear it with the badge. The same badge in the request's details does the same. A coverage request's (MKT-031, MKT-OD-12):
  - **Open:** Posted and waiting for coverage. No clinician has booked it yet.
  - **Awaiting approval:** A clinician asked to take this shift. The hospital hasn't approved it yet. Only at a hospital whose policy requires approving each booking (MKT-021).
  - **Booked:** A clinician booked this shift. Coverage is secured.
  - **Completed:** The shift took place.
  - **Unfilled:** The shift started with nobody booked.
  - **Cancelled:** The request was cancelled. It no longer needs coverage.

  A consult's are Specialty Care Access's (§5), with the same tooltip wherever a consult's status shows (SCA-062).

  Every status badge on Requests explains itself in a tooltip, as the Patients table's status does.

What the columns mean:

| Column | What it says |
|---|---|
| **Type** | The transaction type. **Shift coverage**: fulfilling a staffing need for a defined period. **Specialist consult**: fulfilling a patient-specific clinical need. Never shortened to "Coverage" or "Consult", in the column or the quick filters |
| **Discipline** | The professional expertise needed: a clinical role for a shift (Intensivist, APP, Critical Care RN), a medical specialty for a consult (Neurology, Cardiology). Named for neither type, so it holds both |
| **Unit** | The hospital department or care setting where that expertise is needed: a shift's unit, or the consult's patient's unit. Not a column: Discipline's second line, styled as When's hours ("Critical Care RN" over "Step-down") |
| **Assigned to** | The clinician who booked the shift or accepted the consult |

The column is **Discipline**, not "Request": it holds clinical roles and medical specialties without favoring either transaction type. The types read **Shift coverage** and **Specialist consult**, not "Coverage" and "Consult".

The unit values are ICU, Step-down, ED (Emergency Department), Med-Surg (Medical-Surgical Unit), NICU (Neonatal Intensive Care Unit), PICU (Pediatric Intensive Care Unit), Telemetry and Oncology. A discipline can be needed in more than one unit: Critical Care RN in ICU and Critical Care RN in Step-down are two different needs. The unit is Discipline's second line, not a column of its own.

The column stays **Assigned to**: the clinician who booked the shift or accepted the consult. A clinician assigned doesn't mean the request is fulfilled; the status says how far it got:

| Status | Assigned to | Meaning |
|---|---|---|
| Open | — | Shift awaiting coverage |
| Requested | — | Consult awaiting acceptance |
| Booked | Kevin Marsh, MD | Shift coverage secured |
| In session | Allison Nolan, MD | Consult underway |
| Completed | Kevin Marsh, MD | Shift completed |
| Delivered | Laura Fleming, MD | Consult delivered |

**Open** and **Requested** both mean nobody has the request yet, each in its own type's lifecycle. They're never two views of one request: a request is either a shift or a consult, and has only its own type's statuses.

- **Open** is a shift coverage request's first status: posted to the Marketplace, where any eligible clinician can book it (MKT-021). It stays Open until a clinician books it (Booked, or Awaiting approval where the hospital's policy requires approving each booking), it's cancelled, or its start passes with nobody booked (Unfilled). The **Open shifts** and **Waiting** quick filters show it. Its badge is dashed, a yellow outline with no fill, as the calendars draw an open shift, wherever it shows: the table, the request's details, the calendar's status filter (a dashed dot) and its chips and blocks.

  ✅ **Resolved:** Open is dashed in every view, so an open shift looks the same in the table, the details and the calendar.
- **Unfilled** is a shift whose start passed with nobody booked. Like Open, nobody is on it, so it's dashed the same way in its own red, wherever it shows: the table, the request's details, the calendar's status filter (a dashed dot) and its chips and blocks. The dashed outline says nobody is on the shift; the color says whether it's still waiting (Open, yellow) or was missed (Unfilled, red).

  ✅ **Resolved:** Unfilled is dashed in every view too, in red, as Open is in yellow.
- **Requested** is a specialist consult's first status (Specialty Care Access §5, SCA-062): a hospital asked for a specialist for one patient, and the platform is still reaching the specialists. It turns **Matched** once offered to a specialist, then **Accepted** when one takes it. **Waiting** shows it; Open shifts never does.

Requests' **Waiting** quick filter and its default order (MKT-OD-10) treat the four waiting statuses alike: a shift Open or Awaiting approval, a consult Requested or Matched.

- **Nothing matches:** "No requests match these filters".
- **Nothing to show:** "No coverage requests" / "Hospitals' requests for specialists and shift coverage will appear here." (built).

Requests still waiting for a clinician (a shift Open or Awaiting approval, a consult Requested or Matched) first, longest-waiting at the top; then the rest, oldest posted first, as the design draws (MKT-OD-10).

✅ **Resolved:** Posted uses the app's relative dates ("4 days ago", "Yesterday", then the date), as every list and date column does (`formatRelativeDate`), not the design's "4 d ago".

### MKT-041 — Open shifts, Clinician network, Contracts & billing

- **Open shifts:** not a page on Intercept oversight's side. Its open shifts are Requests' **Open shifts** quick filter (MKT-040): the upcoming shift coverage requests still Open, the same records as Requests, with their eligible clinicians and Send offer in each one's details (MKT-044).

Intercept oversight has one page, **Requests**, its landing page, and no **Open shifts** in its Sidebar. An open shift is a published shift coverage request still available to book, not a record of its own, so two pages showed the same records twice. Independent clinicians keep **Open shifts** as a page (MKT-021): finding and booking a shift is their main work there. Links to the old page open Requests on its Open shifts filter.

- **Clinician network:** every independent clinician, with their credentials and any flag on them (§5.18). Read only, with no rates (SC-09). Built as Requests (MKT-040):
  - **Hospital tabs:** All hospitals, then each hospital alphabetically, each counting the clinicians privileged there. Picking a hospital narrows the page to them.
  - **Title:** the clinicians shown and where they can work, bold, then how many are flagged: "**22 clinicians across 5 hospitals** · 5 flagged"; on a hospital's tab, by name: "**13 clinicians at Sidney Regional** · 3 flagged". It follows the search and the quick filter.
  - **Search and quick filters:** search by name, role, specialty, state or hospital; **All**, **Shift coverage**, **Specialist consult** (what the clinician takes, Requests' words) and **Flagged**, one at a time, each with its count in the current tab. The filter is in the page's address (`view`).
  - **Table / Cards:** Patients' icon toggle at the row's right end, in the address (`layout=cards`); the table is the default. Both show the same clinicians in the same order.
  - **What each clinician shows:** name and role (the subspecialty after it: "Neurologist · Vascular neurology"), what they take, the states they're licensed in, the hospitals they're privileged at, **Worked** (the shifts and consults done across the network, or **Worked here**, at the hospital whose tab is picked: "6 shifts · 2 consults"), and their flags. In the table, **Flags** come second, right after the clinician (MKT-008); on a card, right under them.
  - **Flags:** a badge each, its meaning in a tooltip, the credential under it: **Expires in n days** (amber: a license, privileges or certification expiring), **Expired** (red), **No privileges** (amber: not privileged at any hospital yet, so nothing reaches them) and **Not board certified** (red: in their specialty, so its consults don't reach them; SCA-020). The flags come from Credentialing (§5.14). ⚠️ **Assumption:** these four, and expiring meaning within 30 days (MKT-OD-25).
  - **Order:** flagged first, then by last name. **Clinician** sorts by name, **Worked** by the work done, the most first.
  - **Nothing matches:** "No clinicians match these filters".
  - **Nothing to show:** "No clinicians yet" / "Clinicians who take Marketplace shifts will appear here, with their credentials." (built).

  ✅ **Resolved:** the Clinician network shows as a table or as cards, Patients' toggle, both in the address.

  ✅ **Resolved:** one list for clinicians who take shifts and specialists who take consults, told apart by what they take; the specialist network (SCA-071) is the same people, not a page of its own.

  🙋 Whether a clinician opens their profile (each credential with its expiry, the shifts and consults they've done) from here, and whether Intercept oversight acts on a flag from it (MKT-OD-26). Read only for now.
- **Contracts & billing:** ~~an empty state in this phase (MKT-003)~~ each hospital's service agreement, with no amounts (MKT-045).

### MKT-042 — Agreements to process

The consults taken by a specialist outside the hospital's service agreements, waiting for the Curator to process the agreement (SCA-029). Treatment already happened; processing decides whether that specialist is within the hospital's agreements for the next consult.

- **On the row:** ~~an amber **Agreement to process** badge beside the consult's status, never a status value~~ the consult's status alone, no badge. Requests' **Agreements to process** chip shows them, with their count (MKT-040).
- **In the details' title:** an amber **Agreement to process** badge beside the consult's status, never a status value, so the status stays the care's, the same on the patient's page, the Inbox and the specialist's side (SCA-062, MKT-005). Its tooltip says what it means: "Taken by a specialist outside the hospital's service agreements. The care already happened; the agreement is processed after."

  ✅ **Resolved:** no Agreement to process badge on Requests' rows; the chip finds those consults, and the badge stays in their details.
- **In the details:** an **Agreement** section says who took the consult from outside which hospital's agreements, then the Curator processes it with **Add to agreements** (the specialist is within the hospital's service agreements from now on) or **Don't add**, which asks why (required): The hospital declined, The specialist declined, Terms not agreed, or Something else, in their own words. Nothing is recorded without a reason, as an escalation's decline (PRD Escalation ESC-014).
- **Once processed:** the badge leaves the details and the consult leaves the chip; the details say what was decided, by whom and when ("Agreement added: Laura Fleming, MD is now within Chadron Memorial's service agreements", "Not added: Terms not agreed"), and the Activity adds it. The consult itself never changes: its status, its offers and its care stay as they were.
- **The hospital's side:** its own Requests opens the same details, where a consult taken outside its agreements says so, with no badge and no action: processing is the Curator's.

✅ **Resolved:** a mark on the consult (in its details) with a chip, not a view of its own (MKT-OD-02, MKT-OD-19); processing records one of two outcomes, the specialist added to the hospital's agreements or not, with a reason (answers SCA-029's open case); the hospital sees a note in the details only; once processed, the outcome lives in the details and the Activity, not on the row. As explored in Marketplace exploration v2.

⚠️ **Assumption:** the reasons for Don't add (The hospital declined, The specialist declined, Terms not agreed, Something else). Not specified anywhere; confirm with Intercept.

ℹ️ Who processes it for each hospital, the Intercept-side or the Client-side Curator, is still open (PRD Specialty Care Access, §2, "Marketplace Curator"). Intercept oversight's Requests has it today.

### MKT-045 — Contracts & billing

Each hospital's **service agreement** with Intercept: whether it's in effect, until when, and the specialists within it. Read only, with no price, rate or invoice (SC-09). Built as the other pages (MKT-040, MKT-041):

- **Hospital tabs:** All hospitals, then each hospital alphabetically, with no counters: a hospital has one agreement.
- **All hospitals** lists the agreements: hospital, status (second, MKT-008), how many specialists and their specialties, started, renewal due, and the agreements to process. The title counts them: "**5 service agreements** · 1 expiring", then "· 1 expired" when there is one. Expired first, then expiring, then by hospital; **Hospital** and **Renewal due** sort. Search by hospital, specialist or specialty; **All**, **Expiring** and **Expired**, one at a time. A row opens its hospital's tab.
- **A hospital's tab** is its agreement: "**Sidney Regional's service agreement** · 7 specialists", the specialists within it (role, consults done here, since when they're covered), its status and dates, and its **Activity**: when it started, each specialist added, and each one not added, with the reason.
- **Status:** **Active** (green), **Expires in n days** (amber, within 30 days) and **Expired** (red), the words and colors a clinician's credential flags use (MKT-041); the badge's tooltip gives the date.
- **To process:** the hospital's consults whose agreement waits for the Curator ("1 agreement") open Requests on that hospital's Agreements to process, where each is processed (MKT-042). Nothing is processed here.
- **One record (MKT-005):** a specialist added there is within the agreement here at once, with who added them and when, and Request specialist stops marking them outside the hospital's agreements (SCA-029).
- **Billing:** a card says "Not shown in this phase. Billing will appear here once the Marketplace launches."
- **Nothing to show:** "No service agreements yet", or on a hospital without one, "No service agreement yet". Nothing matches: "No service agreements match these filters".
- **In the address:** the hospital tab (`hospital`) and the quick filter (`view`). Requests and Clinician network keep their hospital tab there too.

✅ **Resolved:** Contracts & billing starts with the hospitals' service agreements only, read only and with no amounts; billing waits.

⚠️ **Assumption:** one agreement per hospital, covering its specialists across specialties (MKT-OD-27), and the statuses, with expiring meaning within 30 days (MKT-OD-28). No document defines them.

🙋 Whether clinicians who take shifts are within an agreement too, and whether each clinician's own contract with Intercept shows here (MKT-OD-29). Today an agreement holds the specialists who take consults.

### MKT-043 — A request's details

A row of Intercept oversight's Requests opens the request in a modal over the page, one request at a time:

- **Title:** the discipline and unit ("Intensivist · ICU"), the status beside it; under it the type and hospital ("Shift coverage · Bridgeport Valley").
- **Particulars:** When (a shift's date over its hours) or Urgency (a consult's), Posted (Sent for a consult), Assigned to, as the table shows them; the Agreement to process badge beside the status while it waits (MKT-042).
- **Agreement:** a consult taken outside the hospital's service agreements, and processing it (MKT-042).
- **Matching:** what MKT-044 says, for an open shift or a consult.
- **Activity:** the request's history, newest first, each step with when it happened (relative, the exact time in its tooltip) and, muted under it, who did it or why: posted (by whom at the hospital), shown to the eligible clinicians, an offer sent (by whom at Intercept), asked to book, booked, cancelled (with the reason), the shift started or completed; for a consult, requested, offered, declined (with the reason), accepted (the others withdrawn), the session started, a recommendation delivered, closed. "Nothing recorded yet" without any.
- **Closing:** ×, Escape or a click outside; focus goes back to the row.

A request's details open in a modal (a Dialog), not a side panel: Intercept oversight looks at one request and acts on it, then goes back to the list. The Marketplace explorations' side panel (a Sheet) isn't carried over. Closes MKT-OD-16.

### MKT-044 — Matching

- **An open shift** (Open, its start still ahead): **Eligible clinicians**, with three counts by default: **Eligible** (the clinicians eligible for it, MKT-002), **Available** (those of them not booked elsewhere at that time) and **Offers sent**, then a line saying eligible clinicians see the shift in Open shifts and book it at once, unless the hospital's policy asks to approve each booking (MKT-021). Someone authorized (Intercept oversight, and at the hospital whoever can post a coverage request, MKT-044) also gets **Review clinicians**, which opens the list in place (**Hide clinicians** closes it): each clinician with their avatar, name, role, the shifts they've worked at the hospital ("6 shifts here", "No shifts here yet") and why they're eligible ("Licensed in Nebraska · Privileged at Bridgeport Valley"). **Send offer** asks one of them directly: the offer shows as sent at once ("Offer sent · Just now"), the Offers sent count goes up, and the offer joins the Activity with who sent it. A clinician already offered it shows when instead of the button. A clinician booked elsewhere at that time says so ("Booked at Alliance Community that day") and has no button. Eligible clinicians still see the shift in Open shifts; an offer doesn't hold it for anyone. "Nobody in the network is eligible for this shift yet" when no one is. Not shown once the shift is taken, has started or is cancelled.

  The counts show by default; the clinicians by name, and Send offer, only for someone authorized, on request (Review clinicians).
- **A consult:** **Offers · n**, read only: each specialist it went to, when, and where their offer stands: **Offered**, **Accepted**, **Declined** (with the reason) or **Withdrawn** (someone else accepted first). Intercept oversight doesn't send a consult to anyone: the requesting clinician routes it (SCA-023), and nothing sends itself (PRD Specialty Care Access, §3, "Where a consult starts").

Intercept oversight can offer an open shift to an eligible clinician by hand, so a shift nobody takes gets acted on; a consult's offers are shown, never sent from here, so the requesting clinician keeps its routing.

A clinician who takes a shift from a direct offer books it as any booking does: at once, with no redundant approval, unless the hospital's policy explicitly requires approving each booking (MKT-021). An offer only asks.

A hospital's own Requests (MKT-031) opens the same details. Everyone sees the eligible and available counts by default; an authorized user can review the clinicians by name and send direct offers. At the hospital, the authorized users are the roles that can post a coverage request (MKT-030; §8): the Client Administrator, the Client-side Curator and, if it can post (ROL-OD-03), the Client Manager. A hospital role that can't post a request sees the counts only.

Reviewing the clinicians and sending offers follows posting a coverage request, not a role list of its own. Whoever posts a gap is accountable for covering it, so whoever can post a request can work it; eligibility (MKT-002) is the safeguard, and an offer only asks. Staffing marketplaces put named clinicians and direct invites in the hands of the facility staff who schedule (ShiftKey's Send Shift, Clipboard Health's invites to favorite workers).

✅ **Resolved:** names stay visible to the roles that can post a coverage request (MKT-044). Hiding them wouldn't keep a hospital from hiring a clinician directly and leaving the Marketplace (disintermediation): after one shift the hospital knows the clinician anyway.

🙋 **Open question (MKT-OD-24):** which term in the hospital's agreement guards against a direct hire (a conversion fee, or none). To discuss with Intercept; it doesn't change what the page shows.

## 8. Who can do what

| Capability | Independent clinician | Hospital (Client Administrator, Client Manager) | Client-side Curator | Intercept oversight | Intercept-side Curator |
|---|---|---|---|---|---|
| See open shifts | Only those they're eligible for (Open shifts) | Its own (Requests' Open shifts filter) | Its own (Requests' Open shifts filter) | Every one (Requests' Open shifts filter) | Every one (Requests' Open shifts filter) |
| Take a shift | ✓ | — | — | — | — |
| Answer a consult offer | ✓ (specialists) | — | — | — | — |
| Post a coverage request | — | ✓ | ✓ | — | — |
| See requests | — | Its hospital's | Its hospital's | Every hospital's | Every hospital's |
| See the clinician network | — | Those who can work at the hospital | Those who can work at the hospital | Every clinician | Every clinician |
| Approve a clinician for a hospital | — | — | ✓ (MKT-OD-04) | — | — |
| See the hospitals' service agreements | — | 🙋 Its own (MKT-033, not built) | 🙋 Its own | Every one, read only (MKT-045) | Every one, read only |
| Process an agreement after a consult | — | — | 🙋 Which side curates for each hospital (SCA §2) | ✓, today (MKT-042) | ✓ |
| See an open shift's eligible and available counts | — | ✓ (MKT-044) | ✓ | ✓ | ✓ |
| Review an open shift's eligible clinicians and offer it to one | — | ✓, the roles that post a coverage request (MKT-044; the Client Manager per ROL-OD-03) | ✓ | ✓ (MKT-044) | ✓ |
| Approve a booking | — | Only where hospital policy requires it (MKT-021) | Only where hospital policy requires it | — | — |
| See a patient's record | During an accepted consult or a booked shift only | — | — | — | — |
| See prices, rates or earnings | — (SC-09) | — | — | — | — |

## 9. States

| State | What shows | What the user can do |
|---|---|---|
| **Preview** | The workspace's **Preview** tag in the switcher | Everything the page offers |
| **Page not built** | The page's empty state (built copy in §5 to §7) | Go to another page |
| **Nothing to show** | The page's empty state | Go to another page; the hospital can post a request |
| **Nothing eligible** | Open shifts' empty state, and why when a credential expired (MKT-OD-06) | Open Credentials |
| **Not part of this phase** | Earnings, and Contracts & billing's Billing card (MKT-003) | Go to another page |
| **Agreement expiring or expired** | Its status badge, first in the list (MKT-045) | Read when; filter by Expiring or Expired |
| **Clinician flagged** | Its flag badges on the Clinician network, the clinician first in the list (MKT-041) | Read what the flag means; filter by Flagged |
| **Emergent offer waiting** | Consults' red dot; the offer rings (SCA-031) | Accept or decline |

## 10. Accessibility

- The Consults dot is read after the label: "Consults, Critical alert" for an Emergent offer, "Consults, Unread" for any other ([sidebar.md](sidebar.md)).
- Each empty state's title is a heading, so a screen reader user hears where they are.
- A request's or a shift's status is words, never a color alone.

## 11. Acceptance criteria

| ID | Criterion |
|---|---|
| MKT-AC-01 | Picking Marketplace in the account menu shows Intercept oversight's Sidebar (Requests, Clinician network, Contracts & billing; no Open shifts) and lands on Requests; the switcher shows its **Preview** tag (MKT-010). |
| MKT-AC-02 | A specialist who takes consults lands on Consults, first in their Sidebar, with a red dot while an Emergent offer waits and a blue one for any other offer (MKT-020). |
| MKT-AC-03 | No Marketplace page shows a price, rate, take rate, settlement, payout or earnings, nor promises them; Earnings and Contracts & billing's Billing card read "Not shown in this phase" (MKT-003, MKT-025, MKT-045). |
| MKT-AC-04 | Open shifts and consult offers never list work the clinician isn't eligible for (MKT-002). |
| MKT-AC-05 | A consult taken by a specialist outside the hospital's agreements is never held for approval; it appears in Agreements to process after (MKT-004, MKT-042). |
| MKT-AC-06 | Given a booked shift, when the hospital, Intercept and the clinician look at it, then all three show the same status, and a change shows on all three at once (MKT-005). |
| MKT-AC-07 | A hospital's Requests never shows another hospital's requests (MKT-031). |
| MKT-AC-08 | During a booked shift the clinician sees that hospital's patients in Clinical, and none once the shift ends (MKT-022). |
| MKT-AC-09 | Given a patient's alert changes while the user is in Marketplace, then no alert toast shows there, and it shows once they're back in Clinical (MKT-007). |
| MKT-AC-10 | Given Intercept oversight's Requests, when a row is clicked, then its details open in a modal with its particulars, Matching and Activity, newest first; Escape closes it (MKT-043). |
| MKT-AC-11 | Given an open shift's details, then its Eligible, Available and Offers sent counts show and no clinician is listed; when an authorized user picks Review clinicians and Send offer for an eligible clinician, then the button gives way to "Offer sent", Offers sent goes up by one, and the Activity shows the offer and who sent it; a clinician booked elsewhere at that time has no Send offer (MKT-044). |
| MKT-AC-15 | Given a hospital whose policy doesn't require approving bookings, when an eligible clinician takes an open shift, from Open shifts or a direct offer, then it's Booked at once, never Awaiting approval (MKT-021, MKT-044). |
| MKT-AC-12 | A consult's details list its offers and their status, with no way to send it to anyone (MKT-044, SCA-023). |
| MKT-AC-13 | Given Intercept oversight's Requests, when Open shifts is picked, then only shift coverage requests still Open with their start ahead show; when one is booked, cancelled or its start passes, it leaves Open shifts and stays under All and Shift coverage with its new status (MKT-040, MKT-041, MKT-005). |
| MKT-AC-14 | A link to Intercept oversight's old Open shifts page opens Requests with Open shifts picked (MKT-041). |
| MKT-AC-16 | Given a hospital's Requests, when a user whose role can post a coverage request opens an open shift's details, then Review clinicians and Send offer show; a hospital user whose role can't post one sees the Eligible, Available and Offers sent counts only (MKT-044). |
| MKT-AC-17 | Given Intercept oversight's Requests, a consult whose agreement is still to process shows its status alone on the row, counts in the Agreements to process chip and shows Agreement to process beside its status in its details; once processed, the badge goes and the consult leaves the chip (MKT-042). |
| MKT-AC-18 | Given a consult's details with its agreement to process, when the Curator picks Don't add without a reason, then nothing is recorded and the form asks for one; with a reason, or with Add to agreements, the details and the Activity say what was decided, by whom and when (MKT-042). |
| MKT-AC-19 | Given Intercept oversight's Requests on the calendar, then each quick filter's count is its shifts only and Waiting's matches the title's "n waiting"; Specialist consult and Agreements to process are muted ~~with no count~~ with the table's count, ~~and picking either does nothing~~ and picking either opens the table with that view on; when the calendar is picked with one of them on, then All is on (MKT-040). |
| MKT-AC-20 | Given Intercept oversight's Clinician network, then flagged clinicians come first, then by last name; the title counts the clinicians shown, the hospitals they're privileged at and how many are flagged; a hospital's tab shows only the clinicians privileged there, and Worked becomes Worked here, counting that hospital's shifts and consults (MKT-041). |
| MKT-AC-21 | Given the Clinician network, when Cards is picked, then the same clinicians show as cards in the same order, and a copied link opens on Cards with the same quick filter (MKT-041). |
| MKT-AC-22 | Given Intercept oversight's Contracts & billing, then every hospital's service agreement shows with its status, specialists, start and renewal dates, expired first, then expiring, and no amount anywhere; a row opens its hospital's tab, and a copied link opens on that tab (MKT-045). |
| MKT-AC-23 | Given a hospital with an agreement to process, when it's picked on Contracts & billing, then Requests opens on that hospital's Agreements to process; once the specialist is added, they show within the hospital's agreement and in its Activity, and Request specialist no longer marks them outside it (MKT-045, MKT-042, MKT-005). |
| MKT-AC-24 | Given Requests, Clinician network and Contracts & billing, on any hospital tab, quick filter or width, then the second column is Status, Flags on Clinician network, right after the one that names the row (MKT-008). |

## 12. Dependencies

| Depends on | For |
|---|---|
| Eligibility Rules Engine (§6.7) | Who sees which shift and offer (MKT-002) |
| Credentialing (§5.14) | Credentials (MKT-024), the clinician network (MKT-032, MKT-041) |
| Scheduling and Coverage (§5.15) | Post to Marketplace, Schedule (MKT-012, MKT-023) |
| Authorization and Role Management (§6.3) | Per-shift and per-consult access (MKT-022, SCA-032) |
| Billing, Payments and Subscription (§6.24), Stripe Connect (§7.35) | Earnings, Contracts & billing, payouts, in 2027 (MKT-003) |

## 13. Open decisions

| ID | Question | Owner | Affects |
|---|---|---|---|
| MKT-OD-01 | 🙋 Whether the Marketplace ships in Phase 2 as Preview, or stays hidden (NAV-OD-01). ℹ️ It's explored now and the prototype grows toward it (§1.4). | Intercept | The whole workspace |
| MKT-OD-02 | ✅ **Resolved:** a mark on the consult (Agreement to process beside its status in the details, not on the row) with a chip on Intercept oversight's Requests, not a view or a Sidebar item; the hospital sees a note in the details only (MKT-042). Which side curates for each hospital stays with SCA §2. | Product, Intercept | MKT-042 |
| MKT-OD-03 | ⚠️ **Decision needed:** keep Earnings as a "not shown in this phase" page, or hide it until 2027. Recommended: keep it (NAV-022's ⚠️ **Risk:**). ✅ **Resolved:** Contracts & billing stays, showing the service agreements with no amounts (MKT-045). | Intercept | MKT-003 |
| MKT-OD-04 | ⚠️ **Decision needed:** whether a Client-side Curator approves an independent clinician before they book shifts at the hospital. Recommended: once per clinician and hospital, never per shift. | Intercept, hospitals | MKT-004, MKT-032 |
| MKT-OD-05 | ⚠️ **Decision needed:** whether Schedule's Open shifts mixes Marketplace shifts with the clinician's own hospitals'. Recommended: one list, Marketplace shifts marked with their hospital. | Product | MKT-012, SCH-070 |
| MKT-OD-06 | 🙋 Whether Open shifts says why it's empty when a credential expired. Recommended: yes. | Product | MKT-021 |
| MKT-OD-07 | ⚠️ **Decision needed:** cancelling a booking: until when, and what the hospital sees. Recommended: up to a cutoff the hospital sets; the request reopens. | Product, Operations | MKT-022 |
| MKT-OD-08 | ⚠️ **Assumption:** a specialist sets their consult hours in Schedule, and they feed the consult's availability. | Product | MKT-023, SCA-021 |
| MKT-OD-09 | ⚠️ **Assumption:** the coverage request's form and statuses (Open, Booked, Completed, Unfilled, Cancelled). The design adds **Awaiting approval**, which exists only where hospital policy requires approving each booking (MKT-OD-12, resolved). | Product, Operations | MKT-030, MKT-031 |
| MKT-OD-10 | Intercept's Requests puts requests still waiting for a clinician (a shift Open or Awaiting approval, a consult Requested or Matched) first, longest-waiting at the top; then the rest, oldest posted first, as the design draws. | Product | MKT-040 |
| MKT-OD-11 | intercept.ds draws Intercept oversight's side, as Role=Marketplace oversight (Expanded and Collapsed), with no Open shifts (NAV-OD-11). No side lists Open shifts in its Sidebar (MKT-031, MKT-041). The hospital's and the clinician's sides aren't drawn yet. | Design, Intercept | MKT-011, MKT-033 |
| MKT-OD-12 | Instant booking for authorized, eligible clinicians; a separate approval only where hospital policy explicitly requires it (MKT-021). Schedule takes the same answer (SCH-070). | Product, Operations | MKT-021 |
| MKT-OD-13 | 🙋 Whether a consult from Request specialist is called a request in Marketplace › Requests, beside coverage requests (glossary conflict 11). | Product | MKT-001, MKT-031 |
| MKT-OD-14 | 🙋 Whether a health system's marketplace is limited to its own hospitals and clinicians in the first stage, and how it joins the wider network later. | Intercept | §1.4, MKT-002, MKT-004 |
| MKT-OD-15 | 🙋 Whether any state lets an out-of-state physician consult without its license (a second opinion, a telemedicine permit, an exception for underserved areas). Intercept's clinicians are looking into it; none is verified. | Intercept (Diego Reino, Israel Villanueva) | MKT-002, SCA-020 |
| MKT-OD-16 | A row opens the request's details in a modal: particulars, Matching (Send offer on an open shift; a consult's offers read only) and Activity (MKT-043, MKT-044). | Product, Design | MKT-040 |
| MKT-OD-17 | A hospital tab's second counter is its urgent and emergent consults, closed ones included, red when one is Emergent (High's orange otherwise), as the design draws (Alliance, Sidney, Chadron); All hospitals has no second counter. | Design, Product | MKT-040 |
| MKT-OD-18 | The filter is **Waiting**; **Unfilled** stays the status (MKT-040). | Product | MKT-031, MKT-040 |
| MKT-OD-19 | ✅ **Resolved:** ~~the row carries the Agreement to process badge while it waits~~ the row shows the status alone and the chip finds the consult; the details carry the badge and process it, Add to agreements or Don't add with a reason, and once processed the outcome lives in the details and the Activity (MKT-042). | Product, Design | MKT-040, MKT-042 |
| MKT-OD-20 | The switch is **Group by hospital**, and it groups the rows by hospital, alphabetically, a band with each hospital's name over its requests. Grouping shows only on All hospitals, and turning the switch on from a hospital's tab goes there (MKT-040). | Design | MKT-040 |
| MKT-OD-21 | A shift taken from a direct offer books at once, as any booking; approval only where hospital policy requires it (MKT-044). | Product, Operations | MKT-044, MKT-OD-12 |
| MKT-OD-22 | The hospital's Requests opens the same details; the eligible and available counts by default, the clinicians by name and Send offer for authorized users (MKT-044). | Product, Intercept | MKT-031, MKT-043, MKT-044 |
| MKT-OD-23 | The hospital roles that can post a coverage request review an open shift's eligible clinicians and send direct offers; the others see the counts (MKT-044). | Product, Intercept | MKT-044, MKT-OD-22 |
| MKT-OD-24 | 🙋 Which term in the hospital's agreement guards against a hospital hiring Marketplace clinicians directly (a conversion fee, or none). Names stay visible either way (MKT-044). A commercial question, to discuss with Intercept. | Intercept (Albert Santalo) | MKT-044, MKT-OD-23 |
| MKT-OD-25 | ⚠️ **Assumption:** the Clinician network's flags are a credential expiring within 30 days, a credential expired, no hospital privileges and no board certification in the specialty. Credentialing (§5.14) may raise others (a sanction, a pending verification). | Intercept, Credentialing | MKT-041 |
| MKT-OD-26 | 🙋 Whether a clinician opens a profile from the Clinician network (each credential with its expiry, their history), and whether Intercept oversight acts on a flag there. | Product, Intercept | MKT-041, MKT-024 |
| MKT-OD-27 | ⚠️ **Assumption:** one service agreement per hospital, covering its specialists across specialties. The Spec's precedent is an arrangement per specialty group (South Miami Hospital's cardiology, endocrinology and psychiatry, §5.18), which would give a hospital several. | Intercept | MKT-045 |
| MKT-OD-28 | ⚠️ **Assumption:** an agreement is Active, expiring (within 30 days) or Expired, by its renewal date. Whether it renews on its own, how early a renewal is raised, and what an expired agreement means for its specialists' next consult aren't defined. | Intercept | MKT-045 |
| MKT-OD-29 | 🙋 Whether clinicians who take shifts are within a hospital's agreement too, and whether a clinician's own contract with Intercept (§5.13) shows on Contracts & billing. | Intercept | MKT-045 |
