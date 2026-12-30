---
requirements: [PD-10, UX-07, UX-11, SA-04, CA-02, CA-06, OE-07, SC-01]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 22, 2026
Created by: Julio Caunedo
Last updated: Dec 29, 2026
Latest update: A super admin can post a coverage gap to the Marketplace for a hospital, as the Operations Lead can; a System Administrator who isn't one can't (ROL-040, ROL-050).
Recent updates: Earlier on Dec 29, 2026, the Operations Lead came to post coverage gaps and to land on Administration › Operations (ROL-050, ROL-061), a super admin came to reach all three workspaces (ROL-040), as Joanna Smith does, and the prototype came to give each person only their own role's workspaces (ROL-060, ROL-061; the new PRD Sign in). On Dec 23, 2026, reviewing an open shift's eligible clinicians and sending direct offers came to go with posting a coverage request (ROL-050, MKT-044).
Scope: The user roles of Intercept Live (the System Specification's User Types): who each one is, which hospitals it can see, which workspaces it has and where it lands, how roles combine, and what each can do, across the Clinical, Administration and Marketplace workspaces. Sources: documents/Intercept Live — Left Nav Spec.md ("Workspaces and the switcher", "Who sees what", the Administration and Marketplace sidebars), the System Specification §3, §5.18, §6.2–§6.4, §9.2, and the Requirements Specification §3–§4.
Purpose: Gives the roles one home, so a workspace, a page or an action never has to work out on its own who may use it. Each surface's PRD keeps the role rules that only apply there and links here for the rest.
-->

# PRD — Roles

**Product:** Intercept Live — Virtual Care OS  
**Module:** Authorization and Role Management (Spec §6.3), with User Management (§6.2) and Tenancy and Data Isolation (§6.4); the three workspaces (§9.2)  
**Surface:** a shared rule, not a screen: who sees which workspace, which hospitals and which actions, in every workspace  
**Audience:** Product, design and engineering; every PRD whose behavior differs by role  
**Applies to:** [sidebar.md](sidebar.md), [account-menu.md](account-menu.md), [marketplace.md](marketplace.md), [system-administration.md](system-administration.md), [client-administration.md](client-administration.md), [order-entry.md](order-entry.md), [escalation.md](escalation.md), [specialty-care-access.md](specialty-care-access.md), [inbox.md](inbox.md)  
**Version:** 0.1  
**Status:** Draft — pending product validation with Intercept  
**Last updated:** December 29, 2026

---

## 1. Overview

A **role** is what a person is on the platform: an Intensivist, a Client Administrator, an Independent Clinician. The System Specification calls roles **User Types** (§3), and both words mean the same thing here. A role decides three things:

1. **The workspaces** the person has: Clinical, Administration, Marketplace, or several (ROL-020).
2. **The hospitals** whose data they can see, their operational scope (ROL-030).
3. **What they can do** in each workspace (ROL-050).

A workspace is not a role. It's an area of the product with its own Sidebar and landing page; a role gives access to one or more of them, and someone with several switches between them in the account menu ([account-menu.md](account-menu.md), "ACM-010 — Workspace switcher"). Switching workspace never changes who the person is, which hospital is in view, or their organization.

ℹ️ Related specs: each workspace's Sidebar is in [sidebar.md](sidebar.md); the switcher in [account-menu.md](account-menu.md); the Marketplace's sides and its capability table in [marketplace.md](marketplace.md); what a hospital administrator configures, clinician access included, in [client-administration.md](client-administration.md); Intercept's own administration in [system-administration.md](system-administration.md). The terms are in [glossary.md](glossary.md), §3 "Tenancy, roles and access" and §4 "User types and stakeholders".

### 1.1 Source documents

| Document | What this PRD takes from it |
|---|---|
| Left Nav Spec (Nov 14, 2026) | The three workspaces and who each is for; "Who sees what": each user type's workspaces, landing page and whether they see the switcher; the Administration sidebar by organization (Intercept, hospital) and the Marketplace sidebar by side |
| System Specification | §3 (the User Types, home tenant and operational scope, the tenant-fixed and tenant-independent roles, role composition for CMOs and CNOs), §5.18 (the Marketplace's participants and Curators), §6.2 (who provisions whom), §6.3 (role-based access, role composition), §6.4 (tenant isolation), §9.2 (three workspaces) |
| Requirements Specification | §3 (personas and who's in the prototype), §4 (each prototype role's scope, what it can and can't do, the role switcher allowed in the prototype), SA-04 (cross-tenant views show operational data only), CA-02 (the hospital's clinician access list), CA-06 (audit trail read only for the Client Manager), OE-07 (an APP's supervised orders), SC-01 (Request specialist) |

### 1.2 What this PRD owns, and what it doesn't

| This PRD owns | Owned elsewhere |
|---|---|
| The list of roles, and the people who use the platform without a role | What each term means: [glossary.md](glossary.md) |
| Which workspaces each role has, where it lands, who sees the switcher | Each workspace's Sidebar items: [sidebar.md](sidebar.md). The switcher itself: [account-menu.md](account-menu.md) |
| Which hospitals each role can see | What a hospital lets each clinician see at its facility: [client-administration.md](client-administration.md) |
| How roles combine | — |
| What each role can do, as an overview linking the rule's PRD | The detailed rule for one surface (who an RN can escalate to, how an APP's order is routed): that surface's PRD |
| What someone without the role sees | — |

### 1.3 Out of scope

- Signing in, single sign-on and identity federation (Spec §6.1). The prototype's sign-in is simulated (Requirements §4).
- The screens where roles are assigned: the hospital's clinician access is [client-administration.md](client-administration.md); Intercept's user management has no PRD yet.
- The future Intercept roles the Spec lists without detail (§3.11: Customer Success Manager, Revenue Cycle Specialist, Quality and Performance Lead, Compliance Officer, Clinical Informaticist, Recruiter).
- Prices, rates and earnings by role: the Marketplace shows none in this phase ([marketplace.md](marketplace.md), "MKT-003 — No money in this phase").

## 2. The roles

### ROL-010 — Who uses the platform

| Role | Who they are | Works for | In the prototype |
|---|---|---|---|
| **Intensivist** | A board-certified critical care physician covering several hospitals at once; the primary and most loaded user (§3.1) | Intercept, or a hospital running its own program | The signed-in user, Joanna Smith; also Mark Sullivan, the night intensivist |
| **Advanced Practice Provider (APP)** | A critical care NP or PA, under each state's scope-of-practice rules; pairs with an intensivist or covers alone where scope allows (§3.2) | Intercept, or a hospital | James Turner, APP |
| **Critical Care RN** | A remote critical care nurse: monitors, triages alerts, escalates, coordinates with the bedside. Never the hospital's bedside nurse (§3.3) | Intercept, or a hospital | On the care team; can't be signed in as |
| **Specialist (consult)** | A specialist answering one consult: an Independent Clinician or a contracted specialty group (Requirements §3; §3.10) | Nobody: a network member | Thomas Garrison, MD; also Prototype › View as the latest consult's specialist |
| **Independent Clinician** | A credentialed intensivist, APP, Critical Care RN or specialist who finds and books shifts and consults through the Marketplace (§3.10). 2027 | Nobody: a network member | Not a prototype user, except as a specialist |
| **Operations Lead** | Runs credentialing, licensing, privileging and hospital rollouts (§3.6) | Intercept, or a hospital | Ryan Cooper |
| **Scheduling Coordinator** | Builds and publishes the clinicians' schedule (§3.4) | Intercept, or a hospital | Not a prototype user |
| **Support Coordinator** | Keeps shifts running: call queues, online and offline, schedule against coverage (§3.5) | Intercept, or a hospital | Not a prototype user |
| **System Administrator** | Intercept's platform administrator: hospitals, integrations, AI agents (§3.7) | Intercept only | Joanna Smith, a super admin (ROL-040) |
| **Client Administrator** | A hospital's administrator, with full authority over its own configuration: integrations, protocols, alerts, clinician access (§3.8) | One hospital or health system | Nancy Hollis, at Sidney Regional |
| **Client Manager** | A hospital's program or operations leader who sees what the Client Administrator sees and changes nothing (§3.9) | One hospital or health system | Not yet |

The Marketplace adds two governance roles, both 2027 (§5.18): the **Intercept-side Marketplace Curator**, who reviews high-risk matches and processes agreements after a consult, and the **Client-side Marketplace Curator**, whom a hospital names to approve which Independent Clinicians may work there. What each can do is in [marketplace.md](marketplace.md) ("8. Who can do what").

### ROL-011 — People without a role

These people take part in the care but have no Intercept screen and no role (§3.11). Nothing in the product signs them in or checks what they may do; they're reached through other systems.

| Person | How they take part |
|---|---|
| **Hospital Bedside Nurse** | Messages from their hospital's messaging tool and appears on the bedside camera ([messages.md](messages.md)) |
| **Family or patient representative** | Encounter-scoped: consents to, joins or receives one consult, for a limited time ([specialty-care-access.md](specialty-care-access.md)) |
| **Hospital CMIO, Hospital IT and Security, Hospital Administrator** | Govern through the Client Administrator, deployment and audits, or receive reports |
| **Demo Operator** | Runs the simulator's scenarios. Internal, never shown or named in the product (Requirements §3) |

### ROL-012 — The same clinical role at Intercept or at a hospital

The clinical and operational roles (Intensivist, APP, Critical Care RN, Operations Lead, Scheduling and Support Coordinators) exist at Intercept, for hospitals that buy Intercept's coverage, and at a hospital that runs its own program on the platform (SaaS-only). They can do the same things in both. What changes is the hospitals they see (ROL-030).

Three roles belong to one kind of organization only: the System Administrator to Intercept; the Client Administrator and Client Manager to a hospital. The Independent Clinician belongs to none.

### ROL-013 — The service's two sides never share a role

A role that delivers the service is never combined with one that receives it. The Critical Care RN at Intercept and the bedside nurse at the hospital are both nurses, but different roles: one is part of the service, the other its counterpart (§3). PRDs never write "the nurse" alone ([CONVENTIONS.md](../CONVENTIONS.md), "Users").

### ROL-014 — Who gives someone a role

| For | Given by |
|---|---|
| Intercept's people | The Operations Lead (Spec §6.2) |
| A hospital's people | The hospital's Client Administrator, who also decides which clinicians, Intercept's or the hospital's own, can see its patients (§3.8; [client-administration.md](client-administration.md), CA-02) |
| Independent Clinicians | Themselves, by registering and passing credentialing (§6.2). 2027 |

ℹ️ The screens where Intercept assigns roles have no PRD yet (1.3).

## 3. Workspaces by role

### ROL-020 — Which workspaces each role has

| Role | Clinical | Administration | Marketplace | Lands on | Sees the switcher |
|---|---|---|---|---|---|
| **Intensivist, APP, Critical Care RN** | ✓ | — | — | Monitoring | No |
| **Operations Lead** | When they also cover clinical shifts | ✓ (Intercept's) | ✓ (Intercept oversight) | Administration › Operations | Yes |
| **Scheduling Coordinator, Support Coordinator** | — | ✓ (Intercept's) | — | Administration › Operations | No |
| **System Administrator** | — | ✓ (Intercept's) | ✓ (Intercept oversight) | Administration › Operations | Yes |
| **Client Administrator** | — | ✓ (the hospital's) | ✓ (the hospital's side) | Administration › Overview | Yes |
| **Client Manager** | — | ✓ (the hospital's, read only) | ✓ (the hospital's side) | Administration › Overview | Yes |
| **Independent Clinician** | During a booked shift, at that hospital only (ROL-034) | — | ✓ (the clinician's side) | Marketplace › Consults if they take consults; Open shifts otherwise | Yes |
| **Specialist (consult)** | — | — | ✓ (Consults) | Marketplace › Consults | No |
| **CMO or CNO with admin rights** (ROL-040) | ✓ | ✓ | — | Monitoring | Yes |

Each workspace lands on its first page, so none has a separate Home ([sidebar.md](sidebar.md), "NAV-010 — Workspaces"). Someone with one workspace never sees the switcher, and their Sidebar starts at Ask Intercept Live ([sidebar.md](sidebar.md), "NAV-011 — Workspace switcher").

The Operations Lead, System Administrator, Client Administrator and Independent Clinician rows are the Left Nav Spec's ("Who sees what"). The Client Manager has what the Client Administrator has ([client-administration.md](client-administration.md), "CLA-010 — The hospital's workspace"), and changes nothing (§3.9).

⚠️ **Assumption:** the Scheduling and Support Coordinators have Administration only. The Left Nav Spec lists them under Intercept's Administration sidebar but leaves them out of "Who sees what" (ROL-OD-02).

⚠️ **Assumption:** a specialist who only answers consults has Marketplace alone, with Consults; one who also books shifts is an Independent Clinician ([marketplace.md](marketplace.md), "MKT-010 — Who has it, and where they land").

### ROL-021 — A workspace comes with a role

A person has a workspace because one of their roles gives it. There's no separate setting that grants or removes a workspace: giving someone the Client Administrator role gives them Administration and Marketplace; taking it away removes both, unless another of their roles gives them too.

⚠️ **Assumption:** the Spec maps roles to capabilities "per module, per tenant" (§6.3) and the Left Nav Spec ties each workspace to user types, but neither says outright that a workspace can't be granted on its own (ROL-OD-01).

### ROL-022 — Opening a workspace or page without the role

A workspace the person doesn't have isn't in their switcher, and nothing in their Sidebar or search leads to its pages. A link to one of its pages (shared, bookmarked, or from before their role changed) opens a page that says "You don't have access to this page" and "Ask your administrator if you need it.", shows nothing of the page asked for, and offers a way back to their own workspace's landing page. The same holds for a page of another hospital (ROL-030).

The page's address keeps the workspace and the page asked for ([account-menu.md](account-menu.md), "ACM-010 — Workspace switcher"), so the administrator can see what was refused.

ℹ️ The copy is System Administration's and Client Administration's ([system-administration.md](system-administration.md), "13. States"; [client-administration.md](client-administration.md), "CLA-010 — The hospital's workspace"); this PRD makes it the rule for every workspace.

### ROL-023 — Marketplace features without the Marketplace workspace

Intercept's clinicians have Clinical only, and still use the Marketplace from where they work: Schedule › **Open shifts** to pick up a shift, and a patient's **Request specialist** to get a consult. They never switch workspace for either ([marketplace.md](marketplace.md), "MKT-012 — Reaching the Marketplace from Clinical"). Having the Marketplace workspace is for people whose work is the Marketplace itself: Independent Clinicians, hospitals asking for coverage, and Intercept's oversight.

### ROL-024 — Which side of the Marketplace each role sees

The Marketplace has three Sidebars, one per side ([sidebar.md](sidebar.md), "NAV-022 — Marketplace items"); the role picks the side:

| Side | Roles | Lands on |
|---|---|---|
| **The clinician's** | Independent Clinician, Specialist (consult) | Consults or Open shifts |
| **The hospital's** | Client Administrator, Client Manager, Client-side Marketplace Curator | Requests |
| **Intercept oversight** | System Administrator, Operations Lead, Intercept-side Marketplace Curator | Requests |

Likewise, Administration has two Sidebars: Intercept's (Operations Lead, Coordinators, System Administrator) and the hospital's (Client Administrator, Client Manager) ([sidebar.md](sidebar.md), "NAV-021 — Administration items").

## 4. Hospitals each role can see

### ROL-030 — Operational scope

Who someone works for (their **home organization**) and which hospitals' data they can see (their **operational scope**) are separate (§3). An Intercept clinician works for Intercept and sees the hospitals they cover.

| Role | Hospitals they see |
|---|---|
| **Intensivist, APP, Critical Care RN at Intercept** | The hospitals they cover: all, some or one of Intercept's clients, by shift, credentialing and assignment |
| **The same roles at a hospital running its own program** | That hospital or health system only |
| **Operations Lead, Coordinators** | Intercept's: the hospitals their work covers. A hospital's: that hospital |
| **Client Administrator, Client Manager** | Their own hospital only. No page names, counts or compares another hospital ([client-administration.md](client-administration.md); BR-09) |
| **System Administrator** | Every hospital, operational data only: never a patient (ROL-031) |
| **Independent Clinician** | The hospital of a booked shift, for its hours (ROL-034) |
| **Specialist (consult)** | The patient of an accepted consult, until it closes ([specialty-care-access.md](specialty-care-access.md), "6. Who can do what") |

The hospital in view is a filter on the page, never a workspace or a role: changing it never changes what the person may do ([sidebar.md](sidebar.md), "NAV-010 — Workspaces").

### ROL-031 — The System Administrator sees no patient

The System Administrator is the only role that sees every hospital, and what crosses hospitals is operational: a hospital's status, its feeds, an agent's counts. No patient's name, record, value or alert, anywhere: pages, search, links or Ask Intercept Live ([system-administration.md](system-administration.md), "SYA-001 — Operational data only, never a patient").

⚠️ **Constraint:** the System Specification gives this role "unrestricted cross-tenant data access" (§3.7); the requirements narrow it to operational data, confirmed (SA-04, DEC-05). This PRD follows the requirements ([glossary.md](glossary.md), conflict 14).

### ROL-032 — Patient data never mixes hospitals

A view that shows patients from several hospitals (Monitoring, Patients, the Inbox) shows each patient from their own hospital's data. Nothing adds up or merges identifiable records across hospitals ([glossary.md](glossary.md), "3. Tenancy, roles and access": Tenant isolation).

### ROL-033 — A hospital decides who sees its patients

A clinician sees a hospital's patients only while the hospital's clinician access lets them, Intercept's clinicians included ([client-administration.md](client-administration.md), CA-02). Being an Intensivist at Intercept is never enough on its own.

### ROL-034 — Access that ends: shifts and consults

Two roles get patient access for a limited time:

- **An Independent Clinician's booked shift:** Clinical, with that hospital's patients, for the shift's hours. It ends when the shift does ([marketplace.md](marketplace.md), "MKT-022 — My bookings").
- **A specialist's accepted consult:** the consult's patient, its packet and session. It ends when the consult closes; afterward they read only their own recommendation and note ([specialty-care-access.md](specialty-care-access.md), "6. Who can do what").

## 5. Combined roles

### ROL-040 — One person, several roles

A person can hold more than one role, and has everything each gives: every workspace, every hospital and every action. The platform never invents a role for the combination (§6.3, "role composition").

| Who | Roles | Workspaces | Lands on |
|---|---|---|---|
| **CMO or CNO** | Intensivist (a CMO) or Critical Care RN (a CNO), plus System Administrator at Intercept or Client Administrator at a hospital (§3.11) | Clinical, Administration | Monitoring |
| **Operations Lead who also covers APP shifts** | Operations Lead, APP | Clinical, Administration, Marketplace | Administration › Operations |
| **Super admin** (Joanna Smith) | Intensivist, System Administrator | Clinical, Administration (Intercept's), Marketplace (Intercept oversight) | Monitoring |

⚠️ **Assumption:** someone with several roles lands on the workspace of the role they spend most of their time in: the clinical one for a CMO, Administration for the Operations Lead. Those two rows are the Left Nav Spec's; it states no rule for other combinations (ROL-OD-04).

✅ **Resolved:** a super admin reaches all three workspaces on one account, and can post a coverage gap for a hospital, as the Operations Lead can (ROL-050).

⚠️ **Assumption:** "super admin" is this combination plus that one permission, not a role of its own: the System Specification has no such role, and a System Administrator alone sees no patient (ROL-031). A hospital's own pages and an independent clinician's stay theirs, because combining never joins the service's two sides (ROL-041) (ROL-OD-08).

### ROL-041 — What combining never does

Combining roles never joins the service's two sides (ROL-013), and never widens a hospital's scope: an Intercept Intensivist who is also a Client Administrator at one hospital still sees only the hospitals they cover as a clinician, and configures only that one.

## 6. What each role can do

### ROL-050 — Who can do what

The baseline is the Requirements Specification's §4. Each row's detailed rule lives in the PRD named in its last column; when the two differ, that PRD wins and this table is updated.

Clinical work:

| Capability | Intensivist | APP | Critical Care RN | Specialist (consult) | Rule in |
|---|---|---|---|---|---|
| See the patients of the hospitals in scope | ✓ | ✓ | ✓ | The consult's patient only | ROL-030 |
| Acknowledge an alert | ✓ | ✓ | ✓ | — | [alert-maximized-modal.md](alert-maximized-modal.md) |
| Resolve an alert | ✓ | ✓ | — | — | [alert-maximized-modal.md](alert-maximized-modal.md) |
| Escalate | ✓ | ✓ | ✓, to the intensivist or the APP | — | [escalation.md](escalation.md), "5. Who can do what" |
| Raise a concern | ✓ | ✓ | ✓ | — | [clinician-concerns.md](clinician-concerns.md) |
| Message the bedside | ✓ | ✓ | ✓ | — | [messages.md](messages.md) |
| Sign a note | ✓ | ✓ | — | Their own consult note | [patient-details-notes.md](patient-details-notes.md) |
| Place and sign an order | ✓ | ✓, supervised orders routed to the intensivist | — | — | [order-entry.md](order-entry.md), "9. Who can do what" |
| Co-sign an APP's order | ✓ | — | — | — | [order-entry.md](order-entry.md), "9. Who can do what" |
| Confirm or exclude sepsis | ✓ | ✓ | — | — | [patient-details-sepsis.md](patient-details-sepsis.md), "PDS-080 — Screening and tracking" |
| Request a specialist | ✓ | ✓ | — | — | [specialty-care-access.md](specialty-care-access.md), "6. Who can do what" |
| Join a consult's session | ✓ | ✓ | ✓ | ✓ | [specialty-care-access.md](specialty-care-access.md), "6. Who can do what" |
| Return a consult's recommendation | — | — | — | ✓ | [specialty-care-access.md](specialty-care-access.md), "6. Who can do what" |

Administration:

| Capability | Client Administrator | Client Manager | Operations Lead | Coordinators | System Administrator | Rule in |
|---|---|---|---|---|---|---|
| Configure the hospital: integrations and write-back, clinician access, alert thresholds, sepsis protocol, recording consent | ✓, their hospital | — | — | — | — | [client-administration.md](client-administration.md) |
| See the hospital's settings, activity and analytics | ✓ | ✓ | Its settings, on Hospitals | Its settings, on Hospitals | Its settings, on Hospitals | [client-administration.md](client-administration.md) |
| Read the hospital's audit trail | ✓ | ✓, read only | — | — | — | [client-administration.md](client-administration.md) (CA-06) |
| See Operations, Coverage, Providers, Hospitals, Compliance (its audit trail across hospitals included) and System | — | — | ✓, read only | ✓, read only | ✓, read only | [system-administration.md](system-administration.md), SYA-002 |
| Post a coverage gap to the Marketplace for a hospital | — (they post their own request, MKT-030) | — | ✓ | — | — | [system-administration.md](system-administration.md), "SYA-042 — Post a gap to the Marketplace" |
| Assign a clinician by hand, override presence, resolve a credential exception, change a configuration from Intercept's side | — | — | — | — | — | Deferred: [system-administration.md](system-administration.md), "SYA-006 — What waits for its business rules" |

✅ **Resolved:** the Operations Lead and a super admin (ROL-040) post a gap for a hospital. A System Administrator who isn't a super admin sees the gap and its request without the button (ROL-051).

The care plan's authority (View, Contribute, Authorize) is set per hospital, not by role alone; its levels are in [care-plan.md](care-plan.md) ("CPL-070 — Who can do what"), and who gets each is still open there.

The Marketplace's capabilities by side (take a shift, answer a consult offer, post a coverage request, review an open shift's eligible clinicians and offer it to one, approve a clinician, process an agreement) are in [marketplace.md](marketplace.md) ("8. Who can do what"). At a hospital, reviewing the eligible clinicians by name and sending direct offers goes with posting a coverage request: a role that can post one can do both, and one that can't sees the eligible and available counts only ([marketplace.md](marketplace.md), "MKT-044 — Matching").

✅ **Resolved:** a Marketplace capability can follow another instead of having its own role list: offering an open shift follows posting the request, so whoever answers ROL-OD-03 answers both for the Client Manager.

The Independent Clinician's clinical work has no rows yet: its pages aren't specified.

### ROL-051 — An action the role doesn't have

An action the person's role never has doesn't show: no disabled button standing in for it (UX-11). A Critical Care RN sees no **Sign**, **Request specialist** or **Co-sign**.

An action the role has, but can't take on this patient or right now, shows and says why, so the clinician knows what to do instead: an APP's order outside their scope says it goes to the intensivist to co-sign ([order-entry.md](order-entry.md), ORE-030).

⚠️ **Decision needed:** this splits "never yours" (hidden) from "yours, not now" (shown with the reason). The prototype disables **Start intervention** for a Critical Care RN instead of hiding it ([escalation.md](escalation.md), ESC-OD-03). Recommended: hide it, as the rule says (ROL-OD-05).

### ROL-052 — Defaults by role

A role can open the app differently, never with different data: the default Monitoring view is Waveforms for a Critical Care RN and Cards for an intensivist or APP (§9.1 #4, PD-10). Which view each role gets is open ([sidebar.md](sidebar.md), "NAV-020 — Clinical items"; NAV-OD-04, ACM-OD-04).

ℹ️ Other role questions stay with their surface's PRD: which work reaches an RN's Inbox (INB-OD-05), Ask Intercept Live's suggestions by role (CMP-OD-01, CMP-OD-02), who each role can escalate to and whether a hospital can change it (ESC-OD-01), and whether an RN sees order recommendations (PDR-OD-01).

## 7. In the prototype

### ROL-060 — Who the prototype signs in as

The prototype opens signed in as Joanna Smith, an Intensivist at Intercept and a super admin (ROL-040). The Sign in page and **Prototype › Signed in as** switch to anyone else ([sign-in.md](sign-in.md), "SGN-030 — Sign in as"): James Turner, APP (whose supervised orders wait for a co-signature); Mark Sullivan, the night intensivist (who receives the handoff); Thomas Garrison, MD, a specialist who takes consults; Ryan Cooper, an Operations Lead (Intercept's Administration and Intercept oversight's Marketplace); and Nancy Hollis, the Client Administrator at Sidney Regional. Sign-in is simulated (Requirements §4).

### ROL-061 — Each role's own workspaces

~~The prototype gives the signed-in Intensivist all three workspaces, so the switcher shows in demos.~~ ✅ **Resolved:** in the prototype, as in the product, each person has only the workspaces ROL-020 gives their role. James Turner and Mark Sullivan have Clinical alone and no switcher. Joanna Smith has all three because of the roles they hold (ROL-040), not because the prototype makes an exception. To show a hospital's side or an independent clinician's, sign in as someone who has it.

## 8. States

| State | What shows | What the user can do |
|---|---|---|
| **One workspace** | No Workspace group in the account menu; the Sidebar starts at Ask Intercept Live | Work in it |
| **Several workspaces** | The account menu's Workspace group, the current one checked | Switch; each lands on its first page |
| **A page without the role, or of another hospital** | "You don't have access to this page" / "Ask your administrator if you need it." Nothing of the page | Go back to their own workspace (ROL-022) |
| **A booked shift or a consult ends** | The hospital's patients, or the consult's patient, leave their views | Read their own recommendation and note (a specialist) |

⚠️ **Assumption:** a role added or removed while the person is signed in applies at their next sign-in, not mid-session (ROL-OD-06).

## 9. Accessibility

- The "You don't have access to this page" page has the message as its heading, focus starts on it, and its way back is a link with its destination in its name ("Back to Monitoring").
- An action the role doesn't have isn't in the page at all (ROL-051), so a screen reader never finds a control it can't use. One the role has but can't take now says why in its accessible description, not only in a tooltip.

## 10. Acceptance criteria

| ID | Criterion |
|---|---|
| ROL-AC-01 | An Intensivist, APP or Critical Care RN with no other role signs in to Monitoring, sees no Workspace group in the account menu, and finds no Administration or Marketplace page in the Sidebar or search (ROL-020). |
| ROL-AC-02 | A Client Administrator signs in to Administration › Overview and switches to the Marketplace's hospital side, landing on Requests; a System Administrator signs in to Administration › Operations and switches to Intercept oversight (ROL-020, ROL-024). |
| ROL-AC-03 | A link to an Administration page, opened by someone without Administration, shows "You don't have access to this page", nothing of the page, and a link back to their landing page (ROL-022). |
| ROL-AC-04 | A Client Administrator never sees another hospital's name, count or setting on any page; opening another hospital's page shows the no-access page (ROL-030). |
| ROL-AC-05 | A System Administrator's pages, search and Ask Intercept Live show no patient's name, record, value or alert (ROL-031). |
| ROL-AC-06 | A Critical Care RN sees no Sign, Request specialist or Co-sign anywhere; an APP's order outside their scope shows that it goes to the intensivist (ROL-050, ROL-051). |
| ROL-AC-07 | A CMO who is an Intensivist and a System Administrator has Clinical and Administration, lands on Monitoring, and as a clinician sees only the hospitals they cover (ROL-040, ROL-041). |
| ROL-AC-08 | An Independent Clinician sees a hospital's patients during their booked shift there and not after it ends (ROL-034). |
| ROL-AC-09 | A super admin signs in to Monitoring and switches to the Marketplace (Intercept oversight's Requests) and to Intercept's Administration; no hospital's or independent clinician's own page opens for them (ROL-040, ROL-041). |
| ROL-AC-10 | An Operations Lead signs in to Administration › Operations and can post a coverage gap to the Marketplace; so can a super admin; a System Administrator who isn't one opens the same gap and finds no such action, not even disabled (ROL-020, ROL-040, ROL-050, ROL-051). |

## 11. Dependencies

| Service | What it provides here |
|---|---|
| Identity and Authentication (Spec §6.1) | Who's signed in |
| User Management (§6.2) | Each person's roles, home organization and operational scope |
| Authorization and Role Management (§6.3) | Each role's capabilities, per workspace and hospital; role composition |
| Tenancy and Data Isolation (§6.4) | Each hospital's data kept apart; the System Administrator's operational-only access |
| Eligibility Rules Engine (§6.7) | Which shifts and consults an Independent Clinician can take |

## 12. Open decisions

| ID | Question | Owner | Affects |
|---|---|---|---|
| ROL-OD-01 | ⚠️ **Decision needed:** whether a workspace only ever comes with a role, or an administrator can also grant one on its own. Recommended: only with a role, so access is read from one place. | Intercept | ROL-021 |
| ROL-OD-02 | 🙋 Which workspaces the Scheduling and Support Coordinators have: Administration only, or the Marketplace too. Until it's answered, neither posts a gap from Coverage (SYA-042). | Intercept | ROL-020 |
| ROL-OD-03 | 🙋 Whether a Client Manager can post a coverage request: the Marketplace's table lets the hospital side post one ([marketplace.md](marketplace.md), "8. Who can do what"), while §3.9 has the Client Manager read and report only. The answer also decides whether they review an open shift's eligible clinicians and send offers (MKT-044). | Intercept | ROL-020, MKT-030, MKT-044 |
| ROL-OD-04 | ⚠️ **Assumption:** someone with several roles lands on the workspace of the role they spend most time in. Recommended: confirm, or let each person pick where they land. | Product | ROL-040 |
| ROL-OD-05 | ⚠️ **Decision needed:** whether an action a role never has is hidden (ROL-051) everywhere, Start intervention for a Critical Care RN included. Recommended: hide it. | Product, Clinical | ROL-051, ESC-OD-03 |
| ROL-OD-06 | ⚠️ **Assumption:** a change to someone's roles applies at their next sign-in. | Product, Engineering | §8 |
| ROL-OD-07 | 🙋 Whether the Marketplace Curators are roles of their own or a permission added to an existing role (a hospital's Client Administrator, Intercept's Operations Lead), as §5.18 says some hospitals will do. Recommended: a permission added to an existing role, through role composition. | Intercept | ROL-010, ROL-024 |
| ROL-OD-08 | ⚠️ **Assumption:** a super admin is an Intensivist who is also a System Administrator and can post a coverage gap, not a role of its own. Recommended: confirm, and say who at Intercept holds both. | Intercept | ROL-040 |
