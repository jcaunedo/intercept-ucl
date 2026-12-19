---
requirements: [SC-07, SC-08, SC-09]
status: proposed — confirm with Albert and Intercept
---

<!--
Created: Dec 11, 2026
Created by: Julio Caunedo
Last updated: Dec 19, 2026
Latest update: the Marketplace is explored now and the prototype grows toward it, in two stages: first inside one health system in one state, then nationally once licensing allows (§1.4). Added the use case of a specialist at another of the system's hospitals, and two open questions: a health system's own marketplace (MKT-OD-14) and cross-state licensing (MKT-OD-15). Why: Intercept's clinicians decided it in the December client meeting; they see it as a selling point for hospitals that want only the technology.
Recent updates: On Dec 11, 2026, Contracts & billing's empty state was changed to say it isn't part of this phase, as Earnings does (MKT-003). The PRD was created the same day: the workspace's three sides, what each page does, the rules they share, the Marketplace Curator, a capability × role table and the open decisions.
Scope: The Marketplace workspace in Intercept Live: its three sides (the independent clinician, the hospital requesting coverage, Intercept oversight), what each page is for, its two transaction types (shift coverage and specialist consults), the Marketplace Curator, the rules every page follows, and what stays out until the 2027 Marketplace build. Built today: the workspace switch, Intercept oversight's Sidebar with empty pages, and the specialist's Consults (`specialist-workspace/`).
Purpose: Gives the Marketplace one home. The Sidebar owns its items (NAV-022), Specialty Care Access owns the consult, Schedule owns Open shifts inside Clinical; this PRD owns what the workspace does and the rules its pages share, so they're settled before the pages are designed.
-->

# PRD — Marketplace

**Product:** Intercept Live — Virtual Care OS  
**Module:** Marketplace (Spec §5.18), with the Independent Clinician (§3.10), the Eligibility Rules Engine (§6.7), Credentialing (§5.14) and Scheduling and Coverage (§5.15)  
**Location:** the **Marketplace** workspace, picked in the account menu's Workspace group ([account-menu.md](account-menu.md), "ACM-010 — Workspace switcher"); it lands on Requests, or on Consults or Open shifts for an independent clinician (MKT-010). Entry points from Clinical: Schedule › Open shifts, Request specialist on a patient's page, Administration's Coverage › Post to Marketplace (MKT-012)  
**Audience:** Independent clinicians (specialists who take consults among them); hospitals requesting coverage (Client Administrators, Client Managers, a Client-side Marketplace Curator); Intercept oversight (System Administrators, the Operations Lead, an Intercept-side Marketplace Curator)  
**Description:** Where hospitals that need a clinician meet credentialed clinicians who can cover it: a shift, or a specialist consult for one patient.  
**Source:** `src/layouts/intercept-live/intercept-live.tsx` (`marketplaceGroups`, `workspaceNav`, the Marketplace pages' empty states), `src/layouts/intercept-live/specialist-workspace/specialist-workspace.tsx` (`SpecialistWorkspace`: the independent clinician's Sidebar and Consults)  
**Figma:** intercept.ds `sidebar` Role=Marketplace (`1001:544`); no Marketplace page is drawn  
**Status:** Draft. Concept depth in the Spec (full specification deferred to the 2027 build); ships as **Preview** while its Phase 2 scope is confirmed (MKT-OD-01). Built: the switch, Intercept oversight's Sidebar and empty pages, the specialist's Consults. Not built: the independent clinician's other pages (empty states), the hospital's side and the Curator's. Every ⚠️ **Decision needed:** below is listed in §13  
**Last updated:** December 19, 2026

---

## 1. Overview

The Marketplace matches hospital demand with credentialed clinician supply (Spec §5.18). It has two transaction types, both first class:

- **Shift coverage:** a hospital posts a coverage need (a 12-hour intensivist shift, a weekend APP block, a Sunday-night Critical Care RN slot); eligible clinicians see it and one takes it.
- **Specialist consult:** a hospital needs a specialist for one patient (a neurologist for a stroke code, a cardiologist for an unstable inpatient); eligible specialists get the offer and one accepts. Minutes to hours, not a shift.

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
| **Intercept oversight** | SC-08; §5.18 | MKT-040 to MKT-042 |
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

✅ **Resolved:** the Marketplace is explored now, ahead of the 2027 build, and the prototype grows toward it. Intercept's clinicians see it as a selling point for hospitals that want the technology without Intercept's clinical services: "Uber for physicians", where an eligible specialist takes a request as a driver takes the next fare (SCA-023).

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

No page shows a price, rate, take rate, settlement, payout or invoice (SC-09, DEC-03). **Earnings** and **Contracts & billing** stay in the Sidebar and show an empty state that says so (both built):

- Earnings: "Not shown in this phase" / "Earnings will appear here once the Marketplace launches."
- Contracts & billing: "Not shown in this phase" / "Contracts and billing will appear here once the Marketplace launches."

Contracts & billing's empty state says the page isn't part of this phase, as Earnings does, rather than promising rates and invoices SC-09 keeps out.

⚠️ **Decision needed (MKT-OD-03):** keep both items as "not shown in this phase" pages, or hide them until 2027. Recommended: keep them, so the Sidebar matches intercept.ds and the 2027 scope is visible.

### MKT-004 — Treatment first; curation widens access

The Marketplace Curator widens a hospital's access to clinicians; it never holds up care.

- **Consults:** no curation step before a consult, at any urgency. An eligible specialist outside the hospital's service agreements can take it; the Curator processes the agreement after (SCA-029).
- **Shifts:** ⚠️ **Decision needed (MKT-OD-04):** whether a Client-side Curator approves an independent clinician before they can book shifts at the hospital. The Spec has both: routine bookings between known participants flow with no curation, while a hospital may approve which independent clinicians work there (§5.18). Recommended: the Curator approves a clinician for the hospital once, and that clinician's bookings there then flow without a per-shift approval. A shift isn't urgent the way a consult is, so a one-time approval doesn't hold up care.

### MKT-005 — One record, the same status everywhere

A hospital's request and the open shift a clinician sees are the same record. Its status is the same on the hospital's Requests, Intercept's Requests, the clinician's Open shifts or My bookings, and Schedule in Clinical, and it changes everywhere at once. The consult's statuses follow Specialty Care Access (SCA-062).

### MKT-006 — Workspace-wide tools

Ask Intercept Live works in Marketplace with the operational data agent (§8.8), not the clinical one ([sidebar.md](sidebar.md), "NAV-030 — Ask Intercept Live"). ⌘K searches shifts, clinicians and requests (Left Nav Spec). Neither shows a patient's record outside an accepted consult (SCA-032) or a booked shift (MKT-022).

## 4. The workspace

### MKT-010 — Who has it, and where they land

| User | Workspaces | Lands on in Marketplace |
|---|---|---|
| Independent clinician | Marketplace, Clinical (on booked shifts) | **Consults** if they take consults; **Open shifts** otherwise |
| Hospital Client Administrator | Administration, Marketplace | **Requests** |
| System Administrator | Administration, Marketplace | **Requests** |
| Operations Lead who also covers APP shifts | Clinical, Administration, Marketplace | **Requests** |

The account menu switches workspace and lands on the workspace's first page; it never changes the hospital in view or the user's organization ([account-menu.md](account-menu.md), "ACM-010 — Workspace switcher"). Marketplace carries a **Preview** tag in the switcher while its Phase 2 scope is confirmed. Someone with one workspace never sees the switcher.

The prototype's switch shows Intercept oversight's Sidebar (Requests, Open shifts, Clinician network · Contracts & billing) and lands on Requests; every page shows its empty state. The specialist's side opens from Prototype › View as specialist instead (SCA-033).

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

- **Taking a shift:** ⚠️ **Decision needed:** instant booking, or a request the hospital approves. It's the same question as Schedule's (SCH-OD-04) and gets one answer for both. Once taken, the shift leaves Open shifts for everyone and appears in the clinician's My bookings and on the hospital's Requests as Booked (MKT-005).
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

ℹ️ Not built, and not drawn in Figma (intercept.ds Role=Marketplace may be this side; NAV-OD-11).

### MKT-030 — New coverage request

The button at the top of the hospital's Sidebar opens a form for one coverage need: the role, the unit, the date, the start and end times, and a note for the clinician. Before posting, it shows how many clinicians are eligible for it, so the hospital knows whether it's likely to be filled. Administration's Coverage › Post to Marketplace opens the same form, filled in from the gap in the schedule.

⚠️ **Assumption:** the form's fields and the eligible count follow the consult's request form (SCA-021); not designed. Also in §13 (MKT-OD-09).

### MKT-031 — Requests

The hospital's own requests, coverage and consults (SCA-070), newest first, each with its type, the role or specialty, the unit, the date or urgency, its status and how long it has waited. A hospital never sees another hospital's requests.

⚠️ **Assumption:** a coverage request's statuses are **Open** (posted, nobody booked), **Booked** (a clinician took it), **Completed** (the shift happened), **Unfilled** (its start passed with nobody booked) and **Cancelled**. A consult's are Specialty Care Access's (SCA-062). Also in §13 (MKT-OD-09).

### MKT-032 — Clinician network

The clinicians who can work at the hospital: their role or specialty, the states they're licensed in, whether they're privileged at this hospital, and the shifts and consults they've done there. Read only, with no rates (SC-08, SC-09; SCA-071). Where a Client-side Curator approves clinicians (MKT-004), they do it here.

### MKT-033 — Contracts & billing

An empty state in this phase (MKT-003).

⚠️ **Decision needed (NAV-OD-11):** whether the hospital side lists Open shifts, as intercept.ds draws, or not, as the Left Nav Spec says.

## 7. Intercept oversight

### MKT-040 — Requests

Every request in the network, coverage and consults, from every hospital, with the hospital and the same columns as the hospital's Requests (MKT-031). Filters by hospital, type and status. Oldest unfilled first, so what's waiting longest is seen first.

- **Nothing to show:** "No coverage requests" / "Hospitals' requests for specialists and shift coverage will appear here." (built).

⚠️ **Assumption:** oldest unfilled first; not decided. Also in §13 (MKT-OD-10).

### MKT-041 — Open shifts, Clinician network, Contracts & billing

- **Open shifts:** every open shift in the network, with the number of eligible clinicians for each, so a shift nobody can take stands out. "No open shifts" / "Shifts hospitals need covered will appear here." (built).
- **Clinician network:** every independent clinician, with their credentials and any flag on them (§5.18). "No clinicians yet" / "Clinicians who take Marketplace shifts will appear here, with their credentials." (built).
- **Contracts & billing:** an empty state in this phase (MKT-003).

### MKT-042 — Agreements to process

The consults taken by a specialist outside the hospital's service agreements, waiting for the Curator to process the agreement (SCA-029). Each shows the hospital, the specialist, the specialty, when the consult happened and its status. Treatment already happened; processing it widens the hospital's access to that specialist for the next time.

⚠️ **Decision needed (MKT-OD-02):** where they live, and on whose side. Recommended: a view of Requests ("Agreements to process"), not a new Sidebar item, for the Intercept-side Curator, until it's decided which side curates for each hospital (PRD Specialty Care Access, §2, "Marketplace Curator").

## 8. Who can do what

| Capability | Independent clinician | Hospital (Client Administrator, Client Manager) | Client-side Curator | Intercept oversight | Intercept-side Curator |
|---|---|---|---|---|---|
| See open shifts | Only those they're eligible for | Its own requests | Its own requests | Every one | Every one |
| Take a shift | ✓ | — | — | — | — |
| Answer a consult offer | ✓ (specialists) | — | — | — | — |
| Post a coverage request | — | ✓ | ✓ | — | — |
| See requests | — | Its hospital's | Its hospital's | Every hospital's | Every hospital's |
| See the clinician network | — | Those who can work at the hospital | Those who can work at the hospital | Every clinician | Every clinician |
| Approve a clinician for a hospital | — | — | ✓ (MKT-OD-04) | — | — |
| Process an agreement after a consult | — | — | ⚠️ (MKT-OD-02) | — | ✓ |
| See a patient's record | During an accepted consult or a booked shift only | — | — | — | — |
| See prices, rates or earnings | — (SC-09) | — | — | — | — |

## 9. States

| State | What shows | What the user can do |
|---|---|---|
| **Preview** | The workspace's **Preview** tag in the switcher | Everything the page offers |
| **Page not built** | The page's empty state (built copy in §5 to §7) | Go to another page |
| **Nothing to show** | The page's empty state | Go to another page; the hospital can post a request |
| **Nothing eligible** | Open shifts' empty state, and why when a credential expired (MKT-OD-06) | Open Credentials |
| **Not part of this phase** | Earnings and Contracts & billing (MKT-003) | Go to another page |
| **Emergent offer waiting** | Consults' red dot; the offer rings (SCA-031) | Accept or decline |

## 10. Accessibility

- The Consults dot is read after the label: "Consults, Critical alert" for an Emergent offer, "Consults, Unread" for any other ([sidebar.md](sidebar.md)).
- Each empty state's title is a heading, so a screen reader user hears where they are.
- A request's or a shift's status is words, never a color alone.

## 11. Acceptance criteria

| ID | Criterion |
|---|---|
| MKT-AC-01 | Picking Marketplace in the account menu shows Intercept oversight's Sidebar (Requests, Open shifts, Clinician network, Contracts & billing) and lands on Requests; the switcher shows its **Preview** tag (MKT-010). |
| MKT-AC-02 | A specialist who takes consults lands on Consults, first in their Sidebar, with a red dot while an Emergent offer waits and a blue one for any other offer (MKT-020). |
| MKT-AC-03 | No Marketplace page shows a price, rate, take rate, settlement, payout or earnings, nor promises them; Earnings and Contracts & billing read "Not shown in this phase" (MKT-003, MKT-025, MKT-033). |
| MKT-AC-04 | Open shifts and consult offers never list work the clinician isn't eligible for (MKT-002). |
| MKT-AC-05 | A consult taken by a specialist outside the hospital's agreements is never held for approval; it appears in Agreements to process after (MKT-004, MKT-042). |
| MKT-AC-06 | Given a booked shift, when the hospital, Intercept and the clinician look at it, then all three show the same status, and a change shows on all three at once (MKT-005). |
| MKT-AC-07 | A hospital's Requests never shows another hospital's requests (MKT-031). |
| MKT-AC-08 | During a booked shift the clinician sees that hospital's patients in Clinical, and none once the shift ends (MKT-022). |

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
| MKT-OD-02 | ⚠️ **Decision needed:** where Agreements to process lives and who sees it. Recommended: a view of Requests for the Intercept-side Curator. | Product, Intercept | MKT-042 |
| MKT-OD-03 | ⚠️ **Decision needed:** keep Earnings and Contracts & billing as "not shown in this phase" pages, or hide them until 2027. Recommended: keep them (NAV-022's ⚠️ **Risk:**). Both pages' copy already says they're not part of this phase (MKT-003). | Intercept | MKT-003 |
| MKT-OD-04 | ⚠️ **Decision needed:** whether a Client-side Curator approves an independent clinician before they book shifts at the hospital. Recommended: once per clinician and hospital, never per shift. | Intercept, hospitals | MKT-004, MKT-032 |
| MKT-OD-05 | ⚠️ **Decision needed:** whether Schedule's Open shifts mixes Marketplace shifts with the clinician's own hospitals'. Recommended: one list, Marketplace shifts marked with their hospital. | Product | MKT-012, SCH-070 |
| MKT-OD-06 | 🙋 Whether Open shifts says why it's empty when a credential expired. Recommended: yes. | Product | MKT-021 |
| MKT-OD-07 | ⚠️ **Decision needed:** cancelling a booking: until when, and what the hospital sees. Recommended: up to a cutoff the hospital sets; the request reopens. | Product, Operations | MKT-022 |
| MKT-OD-08 | ⚠️ **Assumption:** a specialist sets their consult hours in Schedule, and they feed the consult's availability. | Product | MKT-023, SCA-021 |
| MKT-OD-09 | ⚠️ **Assumption:** the coverage request's form and statuses (Open, Booked, Completed, Unfilled, Cancelled). | Product, Operations | MKT-030, MKT-031 |
| MKT-OD-10 | ⚠️ **Assumption:** Intercept's Requests puts the oldest unfilled first. | Product | MKT-040 |
| MKT-OD-11 | 🙋 Which side intercept.ds Role=Marketplace draws, and whether the hospital side lists Open shifts (NAV-OD-11). | Design, Intercept | MKT-011, MKT-033 |
| MKT-OD-12 | 🙋 Taking a shift: instant booking or a request the hospital approves; one answer with Schedule (SCH-OD-04). | Product, Operations | MKT-021 |
| MKT-OD-13 | 🙋 Whether a consult from Request specialist is called a request in Marketplace › Requests, beside coverage requests (glossary conflict 11). | Product | MKT-001, MKT-031 |
| MKT-OD-14 | 🙋 Whether a health system's marketplace is limited to its own hospitals and clinicians in the first stage, and how it joins the wider network later. | Intercept | §1.4, MKT-002, MKT-004 |
| MKT-OD-15 | 🙋 Whether any state lets an out-of-state physician consult without its license (a second opinion, a telemedicine permit, an exception for underserved areas). Intercept's clinicians are looking into it; none is verified. | Intercept (Diego Reino, Israel Villanueva) | MKT-002, SCA-020 |
