---
requirements: [SC-01, SC-02, SC-03, SC-04, SC-05, SC-06, SC-07, SC-08, SC-09, SC-10, SC-11, BR-11, BR-12, WF-07, OBJ-3, OBJ-4, A-02, Q-05, D-12]
status: proposed — confirm with Albert and Intercept
---

<!--
Created: Nov 19, 2026
Created by: Julio Caunedo
Last updated: Dec 11, 2026
Latest update: a consult can start from an order in the hospital's EHR (SCA-015): created on its own, ordered by the clinician of record, routed by the platform (everyone available for Emergent, the top-ranked specialist otherwise), its question following a change to the order and cancelled with it (SCA-063); outside the ICU the nurses' station confirms the camera cart before the video consult; its recommendations go back to the clinician of record in their EHR, read only here. A consult's steps now also reach the patient's Timeline, each opening the consult (SCA-064). Improves: closes DU-27's last missing entry point and the record's Timeline lines. Why: the user asked for both after the lifecycle was built.
Recent updates: earlier on Dec 11 the consult's whole lifecycle was built for a request sent from the page: the specialist's side (Marketplace › Consults), and where a recommendation lands (Orders, Notes, the Inbox, a toast), then Close consult. On Dec 10 the question became optional for an Emergent request (SCA-013), the video consult with the specialist was built on the patient's page (SCA-041), and the Care team panel got Request specialist (CTM-022).
Scope: Specialty Care Access in Intercept Live: the on-demand specialist consult end to end. Requesting it, matching eligible specialists, the specialist's side, the consult session with imaging review, the structured recommendations back to the requesting clinician, and the Marketplace view of consults. Built so far: Scenario 5's consult as a Specialist consult card on Linda Shaw's alert (scripted); from the patient page, the request form with the ranked list, the Specialist consult card, the video consult, the specialist's Consults, the recommendation in Orders, Notes and the Inbox, a consult from an order in the hospital's EHR, and the consult's lines on the Timeline. Not built: imaging review, the specialist's video, the Marketplace's Requests and network view, and the other entry points (§11.1).
Purpose: The Design Phase brief asks us to write this module's specification as well as design it (SC-10), because the System Specification covers it only at concept depth (§5.18). This PRD is that specification's first draft, for Albert and Intercept to validate before the screens are designed.
-->

# PRD — Specialty Care Access

**Product:** Intercept Live — Virtual Care OS  
**Module:** Specialty Care Access (requirements spec §5.10; System Specification §5.18 Marketplace, the "on-demand specialist consultation" transaction, and §3.10 Independent Clinician)  
**Name:** **Specialist consult** (the UI's name for one consult); **Specialty Care Access** is the module  
**Surface:** the request form from a patient's page or a video consult; the patient page's Specialist consult panel; the specialist's consult workspace; the Marketplace workspace's Requests  
**Audience:** Intensivists and APPs, who request consults; the specialist, for one consult; Critical Care RNs see the packet and join the session. The hospital clinician of record, the bedside nurse and the family take part with no Intercept screen  
**Version:** 0.1  
**Source:** `src/layouts/intercept-live/specialist-request/specialist-request.tsx` (the request form with the ranked list), `specialist-request/specialist-ranking.ts` (eligibility and ranking), `specialist-request/page-consult.ts` (a request sent from the page as a consult), `specialist-request/specialist-request-store.ts` (the page's sent requests), `patient-details/consult-panels.tsx` (`PatientSpecialistConsultPanel`), `patient-details/patient-overview.tsx` (the Overview's Specialist consult card); `src/layouts/intercept-live/alert-panel/specialist-consult.tsx` (the Specialist consult card, on an alert and in the panel); Scenario 5's consult in `src/layouts/intercept-live/sample-data/sample-scenario-5.ts`  
**Status:** Draft — the product decisions are settled; what's left is the clinical advisors' points (§10, SCA-OD-11) and the stakeholders' values for ranking, routing and escalation (SCA-OD-13). Built: Scenario 5's consult (the card on the alert and the overflow's Request neurology), and from the patient's page the whole lifecycle: the request form with the ranked list, the Specialist consult card, the video consult, the specialist's Consults, the recommendation in Orders, Notes and the Inbox, a consult from an order in the hospital's EHR, and the consult's lines on the Timeline. Not built: imaging review, the specialist's video, the Marketplace view; no Figma frame yet  
**Last updated:** December 11, 2026

---

## 1. Overview

A rural or community hospital often has no neurologist, cardiologist or psychiatrist on site. A specialist consult brings one to the patient through Intercept Live: the clinician asks for a specialty, the platform shows only specialists who are allowed to treat this patient, one accepts, joins a video session at the bedside with the patient's data and images in front of them, and sends back a structured recommendation the requesting clinician can act on.

A consult runs alongside the patient's care, not in front of it. The team keeps treating while the specialist reviews, and the specialist can come back as results arrive: one consult can bring several recommendations over the course of the patient's care (SCA-016, SCA-046, SCA-055).

The System Specification describes this at concept depth: the request, routing to eligible specialists, "the first available specialist accepts", a telepresence session with imaging review, and "structured order recommendations flowing back to the requesting hospital's clinician of record" (§5.18). The requirements spec turns it into SC-01 to SC-11. This PRD defines the experience around them.

ℹ️ Everything traced to a requirement ID in the tables below is confirmed in the requirements spec. Rows marked **Proposed** are this draft's proposals, for review.

### 1.1 What this PRD owns, and what it uses

| Topic | Owned by | This PRD |
|---|---|---|
| The Create menu and its **Request specialist** item | PRD Patient details PDP-014 | What Request specialist opens (SCA-010) |
| The video call, its tile and the AI Notetaker | PRD Video consult VID-001–VID-019 | Uses them for the session; adds the specialist and imaging review (SCA-040–SCA-045) |
| The bedside camera session and calling the bedside nurse | PRD Bedside camera CAM-001, CAM-007 | Uses it for the bedside end of the session |
| Proposed orders, accepting them, write-back and co-sign | PRD Patient details (Orders) | Sends the specialist's order suggestions there as proposed (SCA-052) |
| Notes, signing and write-back | PRD Patient details — Notes | Files the specialist's consult note there (SCA-053) |
| The Marketplace workspace and its sidebar | PRD Sidebar NAV-022 | Adds consults to Requests (SCA-070) |
| The overflow offer during a surge | PRD Alert maximized modal AMM-028 | What choosing a specialist in it opens (SCA-014) |
| Care pathways and what they order | PRD Care plan; PRD Alert maximized modal | That a consult can start while one runs, and never pauses it (SCA-016) |
| A hospital calling the hub, and an EHR consult order to Intercept's intensivist | PRD Bedside camera CAM-017 | Only the EHR order to a specialist (SCA-015) |

### 1.2 Out of scope

| Experience | Why | Where |
|---|---|---|
| **Shift coverage** in the Marketplace | The Marketplace's other transaction type; this module is the consult | System Specification §5.18; PRD Sidebar NAV-022 |
| **Pricing, booking fees, take rate, settlement, earnings** | Not shown in this phase (SC-09) | 2027 Marketplace build |
| **Specialist registration and credentialing** | Self-registration, primary source verification, licenses and privileges are maintained in Credentialing | System Specification §5.13, §5.14 (deferred modules) |
| **A hospital calling the hub** (Consult request) | A hospital asking Intercept's intensivist for a video consult; not a specialist | PRD Bedside camera CAM-017; glossary "Consult request" |
| **Transfer to a receiving center** | The transfer packet and door-in-door-out time | PRD Alert maximized modal (keep or transfer); Scenario 5 step 4 |
| **Family update** outside a consult | A message to the family about the patient's day | CC-08, DU-26 |

### 1.3 Source documents

1. Intercept Live Design Phase Team Brief (`documents/Intercept Live Design Phase Team Brief.md`): Specialty Care Access is in scope at the highest prototype fidelity, and its specification is a deliverable.
2. Intercept Live — Virtual Care OS System Specification (`documents/Intercept Live - Virtual Care OS - System Specifications.md`): §5.18 Marketplace (on-demand specialist consultation, Marketplace Curators, patient-side participants), §3.10 Independent Clinician, §6.7 Eligibility Rules Engine.
3. Requirements specification snapshot (`documents/specs/requirements-specification.md`): SC-01–SC-11, BR-11, BR-12, WF-07, the Specialist row of §4 (roles), OBJ-3, OBJ-4, A-02, Q-05, D-12; Act 3 of the proposed scenario baseline (P-DEC-20: "surge night (S5 + Specialty Care Access)").
4. Design update spec snapshot (`documents/specs/design-update-spec.md`): DU-27 (new layout: specialist consult), DU-15 (overflow offer), DU-21 (post-thrombolysis surveillance).
5. InterceptLIVE Demo Use Cases (`documents/scenarios/`): Scenario 5 (Walter and Linda, surge night; Linda's stroke at Sidney ED).
6. PRD Patient details (PDP-014), PRD Video consult, PRD Bedside camera, PRD Sidebar (NAV-022), PRD Patient details — Notes.

---

## 2. Users and use cases

| User | Use case |
|---|---|
| **Intercept intensivist or APP** (the requesting clinician) | Asks for a specialist for a patient they cover, picks one from the eligible list, runs the session with the bedside, reviews the recommendation and accepts, edits or declines each order suggestion. |
| **Hospital clinician of record** (an ED physician, a hospitalist) | Asks for a consult from their own EHR by placing a consult order (SC-11). Receives the recommendation in their EHR. Doesn't use Intercept's screens. |
| **Specialist** (an Independent Clinician, §3.10, or a contracted specialty group) | Gets an offer, accepts or declines it, reviews the consult packet and the images, joins the session, and returns a structured recommendation and a signed consult note. Sees only that one consult (§4 roles: "Browse the census" is what a specialist can't do). |
| **Bedside nurse** (at the client hospital) | Brings the camera cart to the patient, confirms they're ready, and takes part in the session at the bedside. No Intercept screen (D-12). |
| **Critical Care RN** (Intercept) | Sees the consult and its packet, and joins the session; can't request one or decide its order suggestions (§6). |
| **Patient's family or representative** | Can be invited into the session and receive a plain-language summary of the recommendation, for that consult only (§5.18 "encounter-scoped"; SCA-044). No Intercept Live account. Their consent to the consult follows the hospital's own process, outside Intercept Live. |
| **Marketplace Curator** (Intercept or hospital side) | Widens a hospital's access to specialists: processes the agreement for a consult a specialist outside the hospital's service agreements took (SCA-029), after the fact. Never a step before a consult. ⚠️ **Assumption:** which side the Curator is on for each hospital. |

**The demo's consult.** Scenario 5 (Act 3) shows it with Linda Shaw's stroke at Sidney ED, and adds no seventh scenario. At 03:12, one click on the overflow sends her stroke code to Intercept's backup intensivist, Mark Sullivan, MD (AMM-028), and requests **Neurology, Emergent** at the same time (SCA-014): neither waits for the other. The consult runs alongside the stroke pathway, not before it (SCA-016), and the intensivist stays responsible for the alert: the hub until the backup accepts at 03:13, then the backup:

1. **03:12–03:19:** the request goes to every available eligible neurologist at once (Emergent). Allison Nolan, MD, a vascular neurologist licensed in Nebraska and privileged at Sidney Regional, accepts at 03:13 and joins the video already running with Sidney's ED at 03:19.
2. **03:24–03:31:** the backup keeps running the stroke pathway as without the consult: labetalol for the blood pressure, then tenecteplase at 03:31 (door-to-needle 39 min). Dr. Nolan's first recommendation, at 03:27, agrees with thrombolysis and sets the post-thrombolysis checks; tenecteplase never waits for it.
3. **03:40:** the CT angiogram shows a right M1 occlusion. Dr. Nolan reassesses Linda on video in the same consult, and at 03:44 the second recommendation says Linda is a thrombectomy candidate: transfer now, without waiting to see whether tenecteplase works. The transfer then runs as built (PRD Alert maximized modal, keep or transfer).
4. **04:38:** Linda leaves Sidney; the backup closes the consult once every order suggestion is decided, and Dr. Nolan's signed note is in Linda's Notes.

ℹ️ The hub intensivist (the prototype's user) requests it and watches it on Linda's alert, in the Specialist consult card. The backup, responsible for the alert once they accept, decides on the suggestions, and those decisions show there as they're made.

---

## 3. Where a consult starts

| Entry point | Who | Opens | Source |
|---|---|---|---|
| Patient page › **+** (Create) › **Request specialist** | Intensivist, APP | The request form (SCA-010), for this patient | SC-01; PDP-014 |
| Patient page › the app header's care team › **Request specialist**, at the bottom of the Care team panel | Intensivist, APP | The request form (SCA-010), for this patient; the panel closes ([care-team.md](care-team.md), CTM-022) | User's call |
| A video consult or Look in, the call's **Request specialist** | Intensivist, APP | The request form; the session the specialist joins is this call | SC-01 |
| Alert panel, the overflow offer during a surge | Intensivist | No form: **Request neurology, Emergent, at the same time** on the offer, checked, sends the consult with the alert to the backup in one click, the alert's data as the packet (SCA-014) | DU-15 |
| An alert or a care pathway under way, at any point while it runs | Intensivist, APP | The request form, with the alert and the pathway in the packet; the pathway keeps running (SCA-016) | User's call |
| A consult order in the hospital's EHR to a specialty ("Inpatient Consult to Neurology") | Hospital clinician of record | A consult created on its own, already Requested; changes and cancellations in the EHR follow it (SCA-015) | SC-11 |
| Ask Intercept Live ("get neurology on Linda") | Intensivist, APP | The request form, filled in from the conversation, for the clinician to review and send | Proposed |

Nothing sends itself: every way in ends at the clinician's own click, the request form's **Send request** (SCA-013) or, on the overflow, **Send to Intercept backup** with the consult checked (SCA-014). The one exception is an EHR order, which the hospital's clinician placed there (SCA-015).

---

## 4. Requirements

### 4.1 Requesting a consult

| ID | Requirement | Detail | Source |
|---|---|---|---|
| SCA-010 | **The request form** | Every way in is labeled **Request specialist**, because "consult request" already names a hospital calling the hub ([glossary.md](glossary.md)). Opens in a panel beside the patient's page, the patient already named, so the chart stays in view while it's written; the app's toasts hide while it's open. Asks, in this order, for the **specialty**, the **question** for the specialist and the **urgency**; the eligible specialists follow (SCA-021), then the consult packet (SCA-013). The question comes right after the specialty, because what the clinician needs answered is decided with the specialty, before how fast and who. No line naming the patient and the hospital on top of the form: the page already names the patient, and each specialist's card says why they can take it at this hospital ("Licensed in Nebraska · Privileged at Chadron Memorial"; SCA-021). | SC-01; DU-27 |
| SCA-011 | **Specialty** | One specialty per consult. A configurable list, a network setting Intercept changes without a design change, starting with Neurology (tele-stroke), Cardiology, Psychiatry, Infectious disease, Endocrinology and Nephrology (§3.10, §5.18). The form shows only the specialties with at least one eligible specialist for the patient's hospital. ⚠️ **Assumption:** the starting six, to confirm with Intercept (Q-05). | SC-01; Q-05 |
| SCA-012 | **Urgency** | Three levels: **Emergent** (minutes: a stroke code), **Urgent** (within the hour), **Routine** (today). Urgency sets how the request is routed (SCA-023), how the list is ranked (SCA-025) and the response threshold (SCA-024); the thresholds are proposals for the clinical stakeholders (SCA-OD-13). | SC-01; Proposed |
| SCA-013 | **The question and the packet** | The question is written in the clinician's words ("Stroke code: NIHSS 9, last known well 02:30, CT no bleed. Thrombolysis going ahead per protocol: anything against it? CTA being read: thrombectomy candidate?"). After the eligible specialists, the **consult packet**: what the specialist will see (SCA-030), each part with a checkbox, all checked by default. Intercept Live drafts the question and picks the packet's parts from the chart (SCA-080); the clinician edits both. The question is required for Urgent and Routine ("Write the question first." until it's written) and optional for Emergent, where the label reads "Optional for Emergent". Without one, the offer, the card, the Overview's row and the specialist's call read "No question: see the consult packet". Why: before accepting, the question is almost all the specialist sees (SCA-031), so it decides whether the consult is in their scope; in an emergency, the specialty, the urgency and the packet say enough, and typing shouldn't hold the request up. **Send request** sends it; nothing is sent before. | SC-01; Proposed |
| SCA-014 | **With the overflow** | The overflow offer (PRD Alert maximized modal, AMM-028) can request a specialist in the same click as the backup intensivist, so neither waits for the other. When the alert's condition calls for a specialty (a stroke code: Neurology, Emergent), the offer shows **Request neurology, Emergent, at the same time**, checked, with why; the clinician can uncheck it. **Send to Intercept backup** then sends the alert to the backup and the consult request at once, with the alert's data in the packet. The specialist never takes over the alert: the intensivist stays responsible for it, the hub until the backup accepts, then the backup, who decides on the recommendations. The consult card says who that is ("Responsible for the alert: Mark Sullivan, MD, backup intensivist. The specialist advises."). Why: in a stroke code the neurologist's minutes matter as much as the intensivist's, but one clinician has to answer for the patient. ⚠️ **Assumption:** which alerts suggest which specialty (a stroke code → Neurology; others to define), and that the consult takes the alert's urgency. | DU-15; Proposed |
| SCA-015 | **From the hospital's EHR** | A consult order placed in the hospital's EHR creates the consult as Requested, with the ordering clinician as the clinician of record and the order's reason as the question. A change to the order updates the consult; a cancellation cancels it (SCA-063). Outside the ICU, before the session connects, the platform asks the nurses' station to confirm the camera cart and the patient are ready. SC-11 covers both kinds of EHR consult order. An order to a specialty ("Inpatient Consult to Neurology") creates a specialist consult, here. An order to Intercept's intensivist ("Inpatient Consult to Intensivist") creates the hub's incoming consult request, with the same cart check (PRD Bedside camera CAM-017). The order's priority sets the urgency (STAT Emergent, Urgent, Routine) and nobody picks from the ranked list, so the platform routes it: every eligible specialist available now for Emergent, the top-ranked one for Urgent and Routine; nobody eligible, and it's No specialist available at once. The card reads "Inpatient Consult to Cardiology · ordered in Meditech by Tom Weller, Attending of record" and "The recommendations go back to Tom Weller in Meditech, who decides them": its suggestions read "Decided in Meditech", with no Decide in Orders or Close consult, and they reach neither Orders, the Inbox nor a toast here; the Specialist consult note still files in Notes. A change to the order updates the question, with "Order changed in Meditech" among the steps. Cancelling the order cancels the consult before a recommendation, ending a video consult under way, and it stays on the page as Cancelled with "Order cancelled in Meditech by …" (unlike a request the clinician cancels, which leaves no row). The specialist sees "Ordered by Tom Weller, Attending of record, through an order in Meditech". The cart check: once a specialist accepts, outside the ICU, "Camera cart check sent to the nurses' station", then "Camera cart and patient ready · Confirmed by the nurses' station"; until then the card and the specialist's Consults say they're waiting, and the video consult can't start. | SC-11 |
| SCA-016 | **Alongside the care, never in its way** | Requesting a consult never pauses, holds or reorders anything already under way: a care pathway, its orders, a protocol, a transfer. The team keeps treating while the consult is Requested, Matched or In session, and a time-critical step (thrombolysis, a sepsis bundle) never waits for a specialist. A recommendation arrives as advice for the requesting clinician to act on (SCA-052); it doesn't undo what was done before it. A consult can start at any point while an alert or a pathway is open. Concurrent, not a step the care waits on, so a specialist adds expertise without delaying time-critical treatment. | User's call |

### 4.2 Finding a specialist

Two things happen, kept apart: **ranking** decides how the eligible specialists are recommended and shown (SCA-025 to SCA-028); **routing** decides how the request is sent, who gets it and when it escalates (SCA-023, SCA-024, SCA-026). Intercept recommends the most appropriate specialist for the clinical situation, not simply the most available one, and the clinician can always choose another.

| ID | Requirement | Detail | Source |
|---|---|---|---|
| SCA-020 | **Who is eligible** | A specialist is eligible only when they're **licensed in the patient's state**, **privileged at the patient's hospital** and **board-certified in the specialty**. All three, always: a specialist missing one is never offered, whatever the urgency. | BR-12 |
| SCA-021 | **The eligible list** | As soon as a specialty is picked, the form shows the eligible specialists under the urgency, as profile cards in their ranked order for that urgency (SCA-025), and reorders them when the urgency changes, so the clinician sees who can take it before sending. Each card: photo or initials with the presence dot (available, in a consult, off), name, subspecialty and board certification, availability ("Available now", "In a consult · free in about 20 min", "Off until 7:00 AM"), up to three reasons for their place (SCA-027), "Licensed in Nebraska · Privileged at Sidney Regional", and "Outside Sidney Regional's agreements" when it applies (SCA-029). The first is marked **Recommended**, so the order is never the only sign. For Emergent the list is split: **Gets the request now** (every specialist available now) and **Not available now**. The specialty list shows how many are eligible for each ("Neurology · 5 eligible"). No price or rate anywhere (SC-09). Why: the clinician picks the urgency knowing who it will reach, and with Intercept's draft an Emergent request is one click. | SC-02; SC-09 |
| SCA-022 | **Who isn't eligible, and why** | Under the list, a folded line, "3 specialists not eligible", opens each one with the reason ("Not licensed in Nebraska", "No privileges at Sidney Regional"). So the clinician knows the list isn't short by accident. | DU-27 |
| SCA-023 | **Routing** | By urgency. **Emergent** is broadcast by default: the request goes at once to every available eligible specialist, the first to accept takes it, and the others' offers are withdrawn the moment someone accepts (their offer reads "Taken by another specialist"). The clinician can **prioritize** one specialist first (**Prioritize** on their card, one at a time; it reads **First**), typically one already involved in the patient's care: that specialist gets the offer a short head start before the broadcast goes out, so the choice never holds the request up for long. The button says who it reaches (**Send to 3 neurologists**), and with one prioritized the footer says so ("Allison Nolan, MD gets it first; the other 2 get it 30 s later"). An Emergent consult is never sent to one specialist alone. Why: in an emergency, Intercept minimizes the time to qualified clinical help, not the time to choosing a specialist. 🙋 **Open question:** whether any circumstances allow an exclusive choice for Emergent (SCA-OD-13). **Urgent** and **Routine** let the clinician pick any eligible specialist (the card is a radio; the recommended one is picked to start with), whatever their place in the ranking, and the button names them (**Send to Allison Nolan, MD**); if that specialist declines or doesn't answer in time, the offer moves to the next ranked. ⚠️ **Assumption:** the head start is 30 s and configurable (SCA-028). | SC-02; WF-07; §5.18 |
| SCA-024 | **Waiting for an answer** | The consult shows, in real time, where the request is and how long it's been: who has the offer ("Offered to Allison Nolan, MD · 1:42", or for Emergent "Sent to 4 neurologists · 0:38"), the time elapsed since Send request, and each escalation step as it happens (SCA-026). For Urgent and Routine, an offer that's declined or not answered in time moves to the next ranked specialist and the clinician sees it move. ⚠️ **Assumption:** the response thresholds: 2 min Emergent, 10 min Urgent, 30 min Routine, configurable (SCA-028). | SC-05; Proposed |
| SCA-025 | **Ranking** | Context-aware, not one fixed order. First the list is **filtered**: eligibility (SCA-020), and clinical relevance (the subspecialty the question needs, such as vascular neurology for a stroke code). The hospital's service agreements don't filter the list: specialists outside them are listed, at every urgency, after those within them (SCA-029). Then the eligible specialists are **ranked by the consult's urgency**: **Emergent** puts immediate availability and estimated response time first; **Urgent** balances availability, response time and continuity of care; **Routine** puts continuity of care first, then the hospital's preferences, then availability. Across all three, the other signals are previous involvement in this patient's care, familiarity with the hospital, current workload and estimated response time. The ranking is a recommendation: it orders the list and, for Emergent, who is shown first, but never removes an eligible specialist or stops the clinician choosing one. Why: the right specialist for a stroke code at 3 a.m. is the one who can be on video in minutes; for a routine question, it's the one who already knows the patient. | SC-02; Proposed |
| SCA-026 | **Nobody available** | With no eligible specialist, or none accepting within the threshold (SCA-024), the consult says so ("No neurologist is available for Sidney Regional right now") and offers what's left: try again, change the urgency, or start a transfer (PRD Alert maximized modal, keep or transfer). It never offers an ineligible specialist. For **Emergent**, the escalation starts on its own when the threshold passes, and its progress shows on the consult as it goes. ⚠️ **Assumption:** the escalation steps, to validate with the clinical stakeholders: first the offer widens to eligible specialists who are busy or on call; then the specialty's on-call lead for the network is paged; then the requesting clinician is told, with the transfer offered. | Proposed |
| SCA-027 | **Why a specialist is where they are** | Each card shows up to three short reasons for its place, the strongest first: "Available now", "Typically responds within 3 min", "Previously consulted on this patient", "Hospital preferred", "Familiar with this hospital" ("Consulted at Sidney Regional 4 times"). The reasons are facts the clinician can check, never a score. | SC-02; Proposed |
| SCA-028 | **Rules are configurable** | The ranking's filters and signals by urgency, the response thresholds, the Emergent head start and the escalation steps are settings, not fixed in the product: Intercept sets the network's defaults, and a hospital sets its own preferences (its preferred specialists, its agreements) within them. ⚠️ **Assumption:** who sets each, and where (Administration); the defaults in SCA-023, SCA-024 and SCA-026 are proposals for the clinical stakeholders (SCA-OD-13). | Proposed |
| SCA-029 | **Outside the hospital's agreements** | Treatment comes first; the agreement is processed after. At every urgency, an eligible specialist (SCA-020) outside the hospital's service agreements can take the consult: listed after those within them and marked "Outside Sidney Regional's agreements", picked like any other, and included in an Emergent broadcast. The consult never waits for an agreement or an approval. Once such a specialist accepts, the consult is flagged for the Marketplace Curator, who processes the agreement afterward; the clinician has nothing to do about it. Eligibility itself is never waived: licensed in the state, privileged at the hospital and board-certified, always. Why: the Curator widens a hospital's access to specialists; a contract should never stand between a patient and the specialist they need. ⚠️ **Assumption:** what the Curator does with an agreement they can't process (the consult isn't affected; future consults with that specialist are). | §5.18; Proposed |

### 4.3 The specialist's side

| ID | Requirement | Detail | Source |
|---|---|---|---|
| SCA-030 | **The consult packet** | What the specialist sees once they accept: the patient (name, age, sex, MRN), the hospital, unit and bed, the question and the urgency, the requesting clinician and how to reach them, and the parts the clinician left checked: the latest vitals and their trend, labs, medications and allergies, imaging studies with their reports, relevant notes, and for a stroke the last known well time and NIHSS. Each item says where it came from and how old it is. ⚠️ **Gap:** in the prototype each part shows what the request carried and "From the chart · as of" the time it was sent, not the chart's live values. | SC-07; Proposed |
| SCA-031 | **The offer** | Before accepting, the specialist sees only what they need to decide: specialty, urgency, hospital and state, the patient's age and sex, and the question. No name or record until they accept. **Accept** or **Decline**, with a reason for declining ("In another consult", "Outside my scope"). Emergent offers ring, like an incoming call. ⚠️ **Assumption:** identity is held back until acceptance, as the minimum the specialist needs to decide. | SC-07; Proposed |
| SCA-032 | **Only this consult** | A specialist sees the patients of their accepted consults and nothing else: no census, no other patient, no hospital list. Access ends when the consult closes; afterward they can read their own recommendation and note, not the patient's record. | §4 roles; §5.18 |
| SCA-033 | **Where the specialist works** | The specialist's consults live in the Marketplace workspace, under **Consults**, the first item of the independent clinician's Sidebar and where they land, for specialists who take consults (PRD Sidebar NAV-022): the offers waiting, an Emergent one ringing (SCA-032), then the consults under way and the ones Delivered. Specialists who don't take consults don't see it. A Consults item of its own, first, rather than inside My bookings, because a consult is minutes, not a 12-hour shift, and an Emergent offer has to be one click away. Consults lists the consults in four groups, **Offers** (an Emergent one rings, and the Consults item shows a red dot; a brand dot for any other offer), **Under way**, **Delivered** and **Past** (closed, cancelled, declined, or "Taken by another specialist"), beside the one selected. An Emergent offer says how many others have it ("also offered to 2 other specialists: the first to accept takes it"), and declining asks why: In another consult, Outside my scope, Not available now. Once accepted: the patient, the consult packet beside the consult's card, **Start video consult** (it rings on the requesting clinician's page, SCA-041) and **Write recommendation 1**. | SC-07; NAV-022 |

### 4.4 The session

| ID | Requirement | Detail | Source |
|---|---|---|---|
| SCA-040 | **Who's in it** | The specialist, the requesting clinician and the bedside, through the room's camera or the camera cart. It's a video consult (PRD Video consult) with a third party: the specialist's video sits beside the bedside's. | SC-03 |
| SCA-041 | **Starting it** | Once the specialist accepts, either side can start the session when ready. If it started from a video consult (SCA-010's second entry), the specialist joins that call. Outside the ICU, the cart check (SCA-015) comes first. On the patient's page, the Specialist consult card offers it under the specialist. **Start video consult** opens the page's Video consult, ringing the bedside, and adds the specialist to the call: the card reads "Thomas Garrison, MD is joining the video consult", then "In video consult" with **Open video consult**, and the consult is In session. While a video consult with the bedside is already on, the button reads **Add Thomas Garrison, MD to the call**; once a recommendation is in, **Reassess on video** (SCA-046). When the specialist starts it, their call rings like an incoming consult request: a toast ("Incoming call from Thomas Garrison, MD, Cardiology", the patient, the question as the reason, **Decline** and **Answer**), and on the card "Thomas Garrison, MD is calling" with the same two buttons. Answer opens the call with the specialist already in it; Decline stops the ringing and the card can still start it. Ending the call ends the session: the consult goes back to Accepted (or Delivered), and the card can start another. The session's steps join the consult's: "Video consult started" (by whom), "… joined", "Video consult ended". Why: the request is written, but the assessment is a conversation, and the card is where the clinician follows the consult. ⚠️ **Assumption:** the label is "Video consult", the app's word for a video call about the patient (PRD Video consult), rather than "session". | SC-03; SC-11 |
| SCA-042 | **Imaging review** | A panel in the session with the patient's studies (CT head, CT angiogram, chest X-ray, echo), each with its report when there is one. Opening a study shows it to both the specialist and the requesting clinician. ⚠️ **Assumption:** both see the same image while it's open, so they can talk about it. In the prototype the images are synthetic. | SC-06 |
| SCA-043 | **The specialist's note** | The AI Notetaker drafts the specialist's consult note from the session, with the same consent rule as any video consult (PRD Bedside camera CAM-008a). The specialist is the note's author and signs it. The draft is the recommendation itself: **Write recommendation** opens the form already filled from the session (impression, recommendations, disposition), headed "Drafted by AI Notetaker from the video consult. Review and edit it before you deliver: it's signed by you." The signed recommendations are the note (SCA-053). | Proposed; VID-010 |
| SCA-044 | **Family in the session** | The requesting clinician can invite a family member or representative into the session, and send them a summary after. **Invite family** sends a secure link to their phone, the same kind of link as a Family update (CC-08): no account, that consult only, and it stops working when the consult is Closed or Cancelled. They join the video and hear the discussion, but never see the record, the packet or the imaging review. The AI Notetaker asks for their approval like anyone else on the call (PRD Video consult, VID-011). After a recommendation, **Send summary to family** drafts a plain-language summary from it (what the specialist found and what happens next, no orders or doses); the clinician reviews and edits it before it's sent, by the same link. Consent to the consult isn't recorded here: it follows the hospital's own process. Not in the prototype for now. ⚠️ **Assumption:** the family can join only while the clinician is in the session, and the clinician can remove them at any time. | §5.18; Q-05; D-12 |
| SCA-045 | **In the prototype** | The specialist's video is prerecorded and plays beside the live bedside view, so the demo needs no second clinician. | SC-03 |
| SCA-046 | **Reassessment** | After a recommendation, the consult stays open: when something changes (a new result, a change in the exam, a step in the pathway), the requesting clinician asks the same specialist to reassess, or the specialist offers to. The consult goes back In session with the same specialist, the same packet (refreshed with what's new) and the same call when it's still running, and ends in a new recommendation (SCA-055). No new request, no new match. ⚠️ **Assumption:** the specialist stays matched until the consult closes, so a reassessment never goes back to the eligible list; if they're unavailable, the clinician requests a new consult. | User's call |

### 4.5 The recommendation

| ID | Requirement | Detail | Source |
|---|---|---|---|
| SCA-050 | **What a recommendation holds** | **Impression** (a few sentences), **Recommendations** (a list, each one an order, a monitoring step, a follow-up or a disposition), **Disposition** (keep at this hospital, transfer, or follow up as an outpatient) and **Follow-up** (whether the specialist will see the patient again, and when). Signed by the specialist. The form has three fields: Impression, Recommendations (each line Order, Monitoring or Follow-up, added or removed) and Disposition, a line of its own; a follow-up is a Follow-up line. **Deliver recommendation** needs the impression and at least one recommendation, and the form says "Signed by" the specialist. A recommendation can be written once the consult is Accepted, and again during a reassessment (In session); while it's Delivered the specialist can **Offer to reassess**, which shows among the consult's steps. | SC-04; Proposed |
| SCA-051 | **Delivering it** | The specialist sends it with **Deliver recommendation**. The requesting clinician gets it at once: an Inbox item ([inbox.md](inbox.md)), a toast if they're in Intercept Live, and the Specialist consult card on the alert and the patient's page (SCA-060). The toast reads "Cardiology recommendation 1 delivered", the specialist and the patient under it, and **Review** opens the patient's Orders. The Inbox item is a **Specialist consult** (its own kind, not a Suggested order, because one recommendation holds several suggestions): "Cardiology recommendation 1", how many suggestions wait and the disposition; **Review** opens Orders, and it's done once every suggestion is decided. | SC-04; SC-05 |
| SCA-052 | **Order suggestions** | Each recommended order goes to the patient's Orders as a recommendation, marked "Recommended by Allison Nolan, MD, Neurology" ([patient-details-orders.md](patient-details-orders.md)). The requesting clinician accepts, modifies or declines each one (**Accept**, **Modify**, **Decline**, as every recommendation in Orders); nothing is ordered until they do. An APP's accepted order follows the co-sign rule (BR-11), and at a hospital where Intercept's orders need local sign-off, it goes to the hospital's clinician as any accepted recommendation does. A suggestion the care already covers (the pathway gave it) reads "Already in the stroke pathway" and needs no decision. Monitoring steps go to Orders too, each its own recommendation, as nursing orders are; follow-ups and the disposition need no decision. In Orders a specialist's suggestion shows "Recommended by Thomas Garrison, MD, Cardiology" in place of the AI chip, the impression as its reason, and "Cardiology consult · Recommendation 1 · Order" in place of the protocol. Each decision shows on the consult's card and among its steps ("Accepted: …"). On the card, **Decide in Orders · 4 waiting** opens the Orders tab. | SC-04; BR-11 |
| SCA-053 | **The note in the chart** | The specialist's signed note goes to the patient's Notes as a **Specialist consult** note, one per consult, holding every recommendation in order ([patient-details-notes.md](patient-details-notes.md), "4.1 The client's note types"). Write-back to the hospital's EHR follows the hospital's setup, as for any note. For a consult ordered from the EHR (SCA-015), the recommendation returns to the clinician of record there. | SC-04; SC-11 |
| SCA-054 | **Closing it** | The requesting clinician closes the consult once every order suggestion of every recommendation is accepted, modified or declined and no reassessment is pending (SCA-061). **Close consult** on the card while it's Delivered. With suggestions still waiting it stays open and says which ("Decide these 4 suggestions first: …"); otherwise it's Closed, "Closed by you" among its steps, and the specialist sees "Closed by the requesting clinician" with their recommendations and nothing of the record (SCA-032). | SC-05; Proposed |
| SCA-055 | **More than one recommendation** | A consult can bring several recommendations, one per assessment (SCA-046), numbered and timed ("Recommendation 2 · 03:44 · after the CTA"). The newest shows first; earlier ones stay, folded, with their decisions. Each order suggestion is decided on its own. A later recommendation can change an earlier one; it says so in its impression ("Changes recommendation 1: transfer now"), and the earlier one isn't edited. Ongoing collaboration in one consult, rather than a new consult per question, so the specialist's reasoning reads as one record. | User's call |

### 4.6 Following a consult

| ID | Requirement | Detail | Source |
|---|---|---|---|
| SCA-060 | **The Specialist consult card** | On the alert the consult started from, and on the patient's page: the specialty and urgency, the status, who requested it and when, the question, the specialist once matched (with "Licensed in Nebraska · Privileged at Sidney Regional"), the consult's steps as they happen, and each recommendation once delivered (SCA-055). It opens from the consult's line in the patient's Timeline and Live feed and from its Inbox item. Anyone who can see the patient sees it; only the clinician responsible for the alert decides its suggestions: the requesting clinician, or the backup once an overflow moved the alert to them (SCA-014, §6). **On the patient's page:** while the patient has a consult, a **Specialist consult** card leads the Overview's cards (none without one), a row per consult, newest first: specialty and urgency, the status, the specialist (or the latest step while the offers are out), the newest recommendation ("Recommendation 2 · 3:44 AM: Transfer for thrombectomy"; the question before one arrives) and how many suggestions wait for a decision. A row opens the full card in the **Specialist consult** panel right of the page. A request sent from the page shows its offers in that panel until a specialist accepts, then becomes the card in place. A cancelled request never becomes a consult and leaves no row; one nobody accepted keeps its row until the clinician tries again or is done with it. The card leads the Overview while there's a consult, because a consult runs alongside the care (SCA-016) and the team works from the patient's page, not only from the alert. | SC-05; Proposed |
| SCA-061 | **The consult's status** | Every consult is in one of the statuses in §5 at a time, and moves through them in order, with one way back: a Delivered consult goes back In session for a reassessment (SCA-046). Only Cancelled and No specialist available end it early. | SC-05 |
| SCA-062 | **One status everywhere** | The patient's page, the Inbox, the specialist's workspace and the Marketplace's Requests all show the same status for a consult, updated together. | Proposed |
| SCA-063 | **Cancelling** | The requesting clinician can cancel a consult until it's In session, with a reason. The specialist, if matched, is told. A consult ordered from the EHR cancels when its order is cancelled there. | SC-11; Proposed |
| SCA-064 | **The record** | Each step goes into the patient's Timeline and Live feed with who and when: requested, offered, accepted or declined, session started and ended, each recommendation delivered, each order suggestion accepted, modified or declined, reassessment asked, closed. Each line opens the consult's card (SCA-060). For a consult sent from the page or ordered in the EHR, each step is a care event (C) on the Timeline's events lane, "Cardiology consult: Ordered in Meditech by Tom Weller", and a line in the Live feed; both open the consult's card ("Open consult"), on the lane and in the Timeline's table view. Scenario 5's consult keeps its own lines in the record. | Proposed |

### 4.7 The Marketplace view

| ID | Requirement | Detail | Source |
|---|---|---|---|
| SCA-070 | **Requests** | Marketplace › Requests lists consults next to coverage requests, each with the specialty, the hospital, the urgency, the status and how long it has waited. A hospital sees its own; Intercept oversight sees every one in the network. | NAV-022; Proposed |
| SCA-071 | **Network view** | A read-only view of the specialist network: specialists by specialty, the states they're licensed in and the hospitals they're privileged at. No rates or earnings (SC-09). Nice to have. | SC-08; SC-09 |

### 4.8 What Intercept Live's AI does

| ID | It | What, and the limit | Source |
|---|---|---|---|
| SCA-080 | Prepares | Drafts the question and picks the packet's parts from the chart, for the clinician to edit. Never sends the request. | Proposed |
| SCA-081 | Recommends | Ranks the eligible specialists and says why. Eligibility itself (SCA-020) is a rule, not a judgment: the AI never offers a specialist the rule excludes, and never hides one it includes. | BR-12; Proposed |
| SCA-082 | Generates | The AI Notetaker drafts the specialist's note (SCA-043); the specialist edits and signs it. | Proposed |
| SCA-083 | Never | Places an order, sends a recommendation, accepts an offer or closes a consult on anyone's behalf. Each of those is a person's action. | OBJ-2; Proposed |

---

## 5. States

| Status | Means | The requesting clinician sees | The specialist sees |
|---|---|---|---|
| **Requested** | Sent; the platform is reaching the specialists | Who it goes to, and the time since Send request | — |
| **Matched** | Offered and waiting for an answer: to one specialist, or for Emergent to every available one at once | Who has the offer, the time elapsed and any escalation step (SCA-024, SCA-026) | The offer (SCA-031); "Taken by another specialist" once someone else accepts an Emergent one |
| **Accepted** | A specialist accepted and is reviewing the packet | The specialist's card and **Start video consult**; the specialist's call when they start it (SCA-041) | The packet, **Start video consult** |
| **In session** | The session is live: the first assessment or a reassessment | The session with imaging review | The session with imaging review and the note's draft |
| **Delivered** | A recommendation is back; the consult stays open for a reassessment | The recommendations and their order suggestions to decide, and **Ask to reassess** | Their recommendations, read only, and **Offer to reassess** |
| **Closed** | The requesting clinician closed it | A summary in the Timeline and Notes | Their recommendations and note, read only |
| **Cancelled** | Cancelled before the session | Who cancelled and why | "Cancelled by the requesting clinician" |
| **No specialist available** | Nobody eligible accepted in time | What's left to do (SCA-026) | — |

ℹ️ Requested → Matched → Accepted → In session → Delivered → Closed is SC-05's lifecycle. Delivered → In session (a reassessment), Cancelled and No specialist available are this draft's additions. ⚠️ **Assumption:** a reassessment reuses In session rather than adding a status, so every place keeps SC-05's six words.

---

## 6. Who can do what

| Action | Intensivist | APP | Critical Care RN | Specialist | Hospital clinician of record |
|---|---|---|---|---|---|
| Request a consult | ✓ | ✓ | — | — | ✓ (EHR order) |
| See the eligible list and choose, or prioritize one for Emergent | ✓ | ✓ | — | — | — |
| Accept or decline an offer | — | — | — | ✓ | — |
| See the consult packet | ✓ | ✓ | ✓ | ✓ once accepted | — |
| Join the session | ✓ | ✓ | ✓ | ✓ | At the bedside |
| Deliver the recommendation | — | — | — | ✓ | — |
| Accept, modify or decline an order suggestion | ✓ | ✓, with co-sign where required (BR-11) | — | — | In their EHR |
| Ask for a reassessment | ✓ | ✓ | — | Offer one | — |
| Invite family or a representative; send them the summary | ✓ | ✓ | — | — | — |
| Cancel the consult | ✓ | ✓ | — | — | ✓ (cancel the order) |
| Set ranking and routing rules (SCA-028) | — | — | — | — | Hospital administrator: the hospital's preferences only |

ℹ️ The specialist's rights come from the requirements spec's roles table (§4); the rest of this table is proposed. The Marketplace Curator, not in this table, processes the agreement after a consult with a specialist outside the hospital's agreements (SCA-029).

⚠️ **Assumption:** an APP can request a consult. The roles table lists "request consults" for the intensivist and gives the APP the intensivist's rights apart from supervised orders.

---

## 7. Accessibility

- An Emergent offer that rings is also announced to screen readers ("Emergent neurology consult, Sidney Regional"), with Accept and Decline reachable by keyboard, and it stops ringing when either is chosen.
- Each specialist card's eligibility is in words ("Licensed in Nebraska"), not only a check mark.
- Status changes are announced where the clinician is: "Allison Nolan, MD accepted", "Recommendation 2 delivered".
- The offer's countdown can be read as text ("1 min 42 s left") and isn't the only sign the offer will move on.
- The family's link opens on a phone without signing in, and the session's controls they see (mute, camera, leave) are labeled and reachable by keyboard and screen reader.
- The reasons on a specialist card are text, read with the card ("Allison Nolan, MD, available now, previously consulted on this patient"), and the list's order is never the only way to tell who's recommended.
- Each escalation step is announced as it happens ("No neurologist accepted in 2 min: offering to on-call neurologists").

---

## 8. Acceptance criteria

| ID | Given | When | Then |
|---|---|---|---|
| SCA-AC-01 | Linda Shaw's patient page | The intensivist opens + › Request specialist | The request form opens with Linda named, Sidney Regional and Nebraska shown, and a drafted question and packet to edit |
| SCA-AC-02 | The request form with Neurology picked | The intensivist picks an urgency | The eligible neurologists show as cards under it, ranked for that urgency, the first marked Recommended; none shows a price |
| SCA-AC-03 | A neurologist licensed in Nebraska but not privileged at Sidney Regional | The eligible list shows | They're not among the cards; "Not eligible" lists them with "No privileges at Sidney Regional" |
| SCA-AC-04 | An Urgent consult offered to the specialist the clinician picked | The specialist doesn't answer in the wait time | The offer moves to the next ranked eligible specialist and the requesting clinician sees it move |
| SCA-AC-05 | An offer before acceptance | The specialist opens it | They see the specialty, urgency, hospital, state, age, sex and question, not the patient's name or record |
| SCA-AC-06 | The specialist accepted | They open the consult | The packet shows the checked parts, each with its source and age |
| SCA-AC-07 | The session is live | Either side opens the CT angiogram | Both see the same study, with its report |
| SCA-AC-08 | The specialist delivers a recommendation with two orders | The requesting clinician opens it | The two orders are proposed in Orders, marked as recommended by the specialist; nothing is ordered |
| SCA-AC-09 | An APP accepts a recommended order that needs supervision | — | The order waits for the intensivist's co-sign |
| SCA-AC-10 | Every order suggestion decided | The clinician selects **Close consult** on the card | The consult is Closed, and its note is in Notes as a Specialist consult note |
| SCA-AC-11 | A consult that's Accepted | The requesting clinician cancels it with a reason | It's Cancelled, the specialist sees who cancelled and why, and the Timeline records it |
| SCA-AC-12 | A consult ordered in the hospital's EHR | The order is cancelled there | The consult is Cancelled |
| SCA-AC-13 | A specialist's consult closed | They look for the patient | They can read their recommendation and note, and can't open the patient's record or any other patient |
| SCA-AC-14 | No eligible neurologist available | The intensivist sends the request | "No neurologist is available for Sidney Regional right now", with try again, change urgency and start a transfer |
| SCA-AC-15 | Linda's stroke pathway running and a neurology consult In session | The backup intensivist gives tenecteplase | It's given and recorded with no consult step in the way; the consult stays In session |
| SCA-AC-16 | A consult Delivered with recommendation 1 | The CTA shows an occlusion and the specialist reassesses | The consult goes back In session with the same specialist, then shows recommendation 2 first and recommendation 1 folded under it, with its decisions |
| SCA-AC-17 | A consult order in the hospital's EHR to Intercept's intensivist | It reaches Intercept Live | It rings as the hub's incoming consult request (CAM-017), not as a specialist consult |
| SCA-AC-18 | A consult with a suggestion still undecided | The requesting clinician tries to close it | It stays open and says which suggestion is left |
| SCA-AC-19 | An Emergent neurology consult for Linda Shaw | The clinician sends it without prioritizing anyone | Every available eligible neurologist gets the offer at once, and the consult shows how many and the time elapsed |
| SCA-AC-20 | An Emergent consult sent to four neurologists | One accepts | That one has the consult, and the other three see "Taken by another specialist" |
| SCA-AC-21 | An Emergent consult with one specialist prioritized | The head start passes with no answer | The offer goes to every available eligible specialist, the prioritized one included |
| SCA-AC-22 | An Emergent consult | Nobody accepts within the threshold | The escalation starts on its own, and each step shows on the consult with the time elapsed |
| SCA-AC-23 | An Urgent consult, two neurologists available, one who consulted on this patient yesterday | The list shows | The one who consulted ranks first, with "Previously consulted on this patient" on the card |
| SCA-AC-24 | A ranked list | The clinician picks the third specialist | The request goes to that specialist, not the first |
| SCA-AC-25 | A specialist with every signal in their favor but no privileges at the hospital | The list shows | They're not in it; they're under "not eligible" with the reason |
| SCA-AC-26 | A Routine cardiology consult, the clinician picks an eligible cardiologist outside Sidney Regional's agreements | The clinician sends it | It's offered at once, with no approval step, and once accepted it's flagged for the Curator |
| SCA-AC-27 | An Emergent consult, two eligible neurologists within the agreements and one outside them | The clinician sends it | All three get the offer at once |
| SCA-AC-28 | A specialist outside the hospital's agreements and not privileged at the hospital | The list shows | They're not in it; they're under "not eligible" with the reason |
| SCA-AC-29 | A consult In session | The clinician invites the patient's family member | They get a link, join the video, and can't open the record, the packet or the studies |
| SCA-AC-30 | A family member invited to a consult | The consult is Closed | Their link no longer opens anything |
| SCA-AC-31 | A recommendation Delivered | The clinician chooses Send summary to family | A plain-language draft opens for the clinician to edit; nothing is sent until they send it |
| SCA-AC-32 | Linda's stroke-code alert with the overflow offered | The hub clinician sends it with Request neurology checked | The alert goes to the backup and the neurology consult is requested at the same moment; neither waits for the other |
| SCA-AC-33 | The same, with Request neurology unchecked | The hub clinician sends it | Only the alert goes to the backup; no consult is requested |
| SCA-AC-35 | Linda Shaw's request form, Emergent | The intensivist switches to Routine | The list reorders in place (Sidney's preferred neurologist first), and the button changes from "Send to 3 neurologists" to "Send to" the one picked |
| SCA-AC-36 | A request form with no question written | — | Send is unavailable and the form says "Write the question first." |
| SCA-AC-37 | A request sent and waiting | The clinician closes the panel, then selects the request's row in the Overview's Specialist consult card | The panel shows the same request, its offers and the time elapsed; + › Request specialist opens a new, empty request instead |
| SCA-AC-38 | A request sent from the patient's page | A specialist accepts | The panel turns into the Specialist consult card: Accepted, the specialist with "Licensed in … · Privileged at …", and the steps from "Requested by you" to "… accepted" |
| SCA-AC-39 | A patient with a consult | The clinician opens their page | The Overview's first card is Specialist consult, with the consult's row; selecting it opens the card in the Specialist consult panel |
| SCA-AC-40 | A request sent from the patient's page | Each step happens | A line for it reaches the patient's Live feed ("Cardiology consult: Thomas Garrison, MD accepted"); selecting it opens the consult's card |
| SCA-AC-44 | The request form, Neurology picked, no question | The clinician picks Emergent | The label reads "Optional for Emergent", the request sends, and the sent request and the card read "No question: see the consult packet"; with Urgent or Routine, "Write the question first." and Send stays disabled |
| SCA-AC-41 | An accepted consult on Margaret Hayes's page, no call on | The clinician selects **Start video consult** | The Video consult panel opens ringing the bedside; the card reads "Thomas Garrison, MD is joining the video consult", then "In video consult", the consult In session, and the call shows him beside the room; **End** takes the consult back to Accepted with **Start video consult** |
| SCA-AC-42 | An accepted consult, no session yet | The specialist calls | A ringing toast "Incoming call from Thomas Garrison, MD, Cardiology" and "Thomas Garrison, MD is calling" on the card; **Answer** opens the call with him in it and the consult In session; **Decline** stops the ringing and leaves **Start video consult** |
| SCA-AC-43 | A video consult with the bedside on, and an accepted consult | The clinician opens the consult's card | The button reads **Add Thomas Garrison, MD to the call**; selecting it adds him to the call that's on, without ringing the bedside again |
| SCA-AC-34 | A consult requested with the overflow, and the backup has accepted the alert | The neurologist delivers a recommendation | The backup decides on its suggestions; the card reads "Responsible for the alert: Mark Sullivan, MD, backup intensivist" |

---

## 9. Open decisions

| ID | Topic | Decision needed |
|---|---|---|
| SCA-OD-07 | 🙋 **Specialties** | Whether the list starts with the six in SCA-011, to confirm with Intercept (Q-05). |
| SCA-OD-11 | 🙋 **Clinical validation** | The clinical points in §10, for the clinical advisors. |
| SCA-OD-13 | 🙋 **Ranking, routing and escalation values** | For the clinical stakeholders: the signals by urgency and their order, hospital-specific policies, the response thresholds and Emergent head start, the escalation steps and who they reach, and whether any circumstances allow sending an Emergent consult to one specialist alone (SCA-023, SCA-024, SCA-026, SCA-028). |

### Settled

Their rules are in the sections named here; the IDs stay so they're never reused.

- **SCA-OD-01** → "The demo's consult", in 2. Users and use cases
- **SCA-OD-02** → SCA-023
- **SCA-OD-03** → SCA-023, SCA-025 to SCA-028
- **SCA-OD-04** → SCA-029
- **SCA-OD-05** → SCA-033
- **SCA-OD-06** → SCA-044
- **SCA-OD-08** → SCA-012
- **SCA-OD-09** → [CONVENTIONS.md](../CONVENTIONS.md), "IDs"
- **SCA-OD-10** → SCA-010
- **SCA-OD-12** → SCA-014

---

## 10. Clinical points to validate

Scenario 5's consult rests on these. Each is this draft's reading, for the clinical advisors to confirm or correct before the screens are final.

- ⚠️ **Assumption: who decides thrombolysis.** Intercept's backup intensivist directs tenecteplase under the hospital's stroke protocol, and Sidney's APP co-signs the order; the neurologist's first recommendation agrees but isn't required for it. In many tele-stroke programs the neurologist makes that call. Confirm who holds the decision when a neurologist is on the consult, and whether a protocol may proceed before they've spoken.
- ⚠️ **Assumption: who is responsible for the patient.** Sidney's clinician of record (the ED physician or the hospitalist APP) stays responsible; Intercept's backup intensivist directs care remotely; the neurologist advises and never orders directly (SCA-052, SCA-083). Confirm, and who escalates when they disagree.
- ⚠️ **Decision needed: when the specialist disagrees.** If a recommendation conflicts with what the pathway already did or ordered, the requesting clinician decides and the disagreement is recorded in the consult and the note. Recommended: the platform shows the conflict on the suggestion ("Differs from the stroke pathway: …") and never changes an order on its own. Confirm who arbitrates and whether the clinician of record is told.
- ⚠️ **Assumption: ordering authority.** The neurologist's orders are recommendations; the backup intensivist accepts them, and at Sidney they need the hospital's sign-off as any Intercept order does (Overlay mode). Confirm whether an eligible, privileged specialist may enter orders directly at a hospital that allows it.
- ⚠️ **Assumption: consent.** Thrombolysis consent follows Sidney's stroke protocol (often implied in an emergency), and the tele-consult itself needs no separate consent beyond the AI Notetaker's (CAM-008a). Confirm both, and whether the family must be asked (SCA-OD-06).
- ⚠️ **Assumption: the transfer decision.** The neurologist recommends thrombectomy and the transfer; the backup intensivist requests it and the transfer center places it (PRD Alert maximized modal). Confirm who calls the receiving center and whether the neurologist speaks to the receiving stroke team.
- ⚠️ **Assumption: monitoring after thrombolysis.** The post-thrombolysis checks (neuro checks and BP every 15 min for 2 h, then every 30 min, BP under 180/105; DU-21) are Sidney's bedside team's until Linda leaves, then the transport team's. Confirm the handover and who watches them remotely.
- ⚠️ **Assumption: credentials.** The neurologist is licensed in Nebraska, privileged at Sidney Regional and board-certified in vascular neurology (BR-12). Confirm whether tele-stroke privileges by proxy (from the hub's credentialing) count as "privileged at the hospital".
- 🙋 **Open question: timing targets.** A target for time to specialist (Scenario 5: requested 03:12, on video 03:19) next to door-to-needle and door-in-door-out, for the outcomes the night records.

## 11. Design and code

- **Built:** Scenario 5's consult, as the **Specialist consult** card on Linda Shaw's alert (`alert-panel/specialist-consult.tsx`), under the overflow: status, the request, the neurologist, the steps, and both recommendations with their decisions, played by the scenario's script. Its lines also reach her Timeline and Live feed.
- **Built:** the request form with the ranked list (SCA-010 to SCA-029), in a panel on the patient page from + › Request specialist (`specialist-request/specialist-request.tsx`; story Layouts › Intercept Live › Specialist request): the specialty, urgency, drafted question and packet, the ranked list, sending, the offers in real time, Cancel request, and No specialist available with its escalation steps. Eligibility and ranking run in the page from `specialist-request/specialist-ranking.ts`, the reference for the platform's rules with this PRD's defaults; the specialists' answers are simulated in seconds. Linda Shaw's draft is the only one; other patients get the form empty.
- **Built:** the Specialist consult card on the patient's page (SCA-060): the Overview's Specialist consult card and the Specialist consult panel (`patient-details/consult-panels.tsx`, `patient-details/patient-overview.tsx`; story Layouts › Intercept Live › Patient details › Specialist Consult On Page). It shows Scenario 5's consult on Linda Shaw's page, from her alert, and every request sent from a page, which becomes the card once accepted; their steps reach the patient's Live feed (SCA-064).
- **Built:** the video consult with the specialist on the patient's page (SCA-040, SCA-041): the card's **Start video consult** (or **Add … to the call**, **Reassess on video**), the specialist's incoming call as a toast and on the card, the specialist in the page's Video consult beside the room, and In session while he's in (`specialist-request/specialist-request-store.ts`, the session; `alert-panel/alert-panel.tsx`, the call's tile; story Layouts › Intercept Live › Patient details › Specialist Video Consult). In the prototype he joins 3 s after Start, and calls on his own 20 s after accepting if the clinician hasn't started it.
- **Built:** the specialist's side (SCA-030 to SCA-033, SCA-050, SCA-051): Marketplace › Consults (`specialist-workspace/specialist-workspace.tsx`; story Layouts › Intercept Live › Specialist workspace), the independent clinician's Sidebar with Consults first. Offers with Accept and Decline (an Emergent one rings), the packet once accepted, Start video consult, the recommendation form from the AI Notetaker's draft, Deliver recommendation, Offer to reassess, and the past consults read only. In the prototype it opens from **Prototype › View as** the latest consult's specialist, over the clinician's app, and **Back to** the clinician; both sides read the same consults, so each sees the other's change at once (story Patient details › Specialist Side From Prototype).
- **Built:** where a recommendation lands (SCA-051 to SCA-054): Orders (`patient-details/sections/orders-section.tsx`, `recommendedBy`), the Specialist consult note in Notes (`patient-details/specialist-consult-record.ts`), the Inbox's Specialist consult items (`inbox/consult-inbox-items.ts`), the toast (the shell), and **Decide in Orders** and **Close consult** on the card (story Patient details › Specialist Recommendation To Orders).
- **Built:** a consult from an order in the hospital's EHR (SCA-015, SCA-063): `receiveEhrConsultOrder`, `changeEhrConsultOrder` and `cancelEhrConsultOrder` in `specialist-request/specialist-request-store.ts`, routed in `patient-details/consult-panels.tsx`; in the prototype, **Prototype › EHR consult order for this patient** places the sample order (`specialist-request/sample-data/sample-ehr-consult-orders.ts`), then **Change the Meditech order** and **Cancel the Meditech order** (story Patient details › Specialist Consult From Ehr Order). The consult's steps on the Timeline (SCA-064).
- **In the prototype:** **Prototype › Specialists answer on their own** (on by default) plays the specialists: they answer offers in seconds, and a few seconds after each video consult ends the specialist delivers the AI Notetaker's draft as their recommendation, so the clinician's demo reaches Delivered without switching sides. Off, offers wait for the specialist's Consults and only the specialist delivers. Drafts match Margaret Hayes's cardiology and Linda Shaw's neurology; any other patient gets a draft for the specialty without values ("Findings to complete before delivering").
- ⚠️ **Gap:** the specialist has no picture in the call, only their initials, until the prerecorded specialist video is made (SCA-045). Their call rings only while the patient's page is open, and waits while the prototype shows the specialist's side. The alert's card (Scenario 5) has no Start video consult, Decide in Orders or Close consult: its consult is played by the scenario's script.
- ⚠️ **Gap:** the requesting clinician's **Ask to reassess** while Delivered (§5) isn't built; the card offers **Reassess on video** instead. The cart check (SCA-015, SCA-041) runs only for a consult ordered in the EHR, not yet for one sent from the page outside the ICU. An EHR-ordered consult's decisions, made in the EHR, don't come back to its card, so it stays Delivered. Steps close together on the Timeline's lane fold into a count, which doesn't open a consult; the table view opens each. With Specialists answer on their own off, a declined Urgent or Routine offer doesn't move to the next ranked specialist (SCA-024): once everyone it went to declines, it's No specialist available. The packet shows what the request carried, not the chart's live values (SCA-030).
- **Not built:** the session's imaging review (SCA-042), inviting family (SCA-044, deferred), the Marketplace's Requests and network view (SCA-070, SCA-071), and Request specialist from a video consult, an alert or pathway, or Ask Intercept Live (§11.1). No Figma frame exists for this module.

### 11.1 Where it shows, flow by flow

The consult isn't a page of its own: it shows up inside the flows Intercept Live already has. One piece is new UI, the request form with the ranked list of specialists (SCA-010 to SCA-028), reached from several of them; everything else extends a screen that exists.

| Flow | Where the consult shows | Requirements |
|---|---|---|
| Alert → overflow ([alert-maximized-modal.md](alert-maximized-modal.md), AMM-028) | **Request neurology, Emergent, at the same time** on the overflow offer, checked; **Send to Intercept backup** sends both in one click | SCA-014 |
| The alert panel ([alert-maximized-modal.md](alert-maximized-modal.md)) | The **Specialist consult** card under the alert: status, who's responsible, the specialist, the steps, the recommendations with their decisions | SCA-060, SCA-055 |
| Patient page › **+** (Create) ([patient-details.md](patient-details.md), PDP-014) | **Request specialist** opens the request form, with the ranked list under the urgency | SCA-010 to SCA-029 |
| Patient page › Care team panel ([care-team.md](care-team.md), CTM-022) | **Request specialist** at the bottom of the panel opens the same request form | SCA-010 |
| Patient page › Specialist consult panel | **Start video consult** on the card, or the specialist's call: the page's Video consult with the specialist beside the bedside | SCA-040, SCA-041 |
| Patient page › Overview ([patient-details.md](patient-details.md)) | The **Specialist consult** card leads the cards while there's a consult; a row opens the full card in the Specialist consult panel | SCA-060 |
| A video consult or Look in ([video-consult.md](video-consult.md), [bedside-camera.md](bedside-camera.md)) | The call's **Request specialist**; the specialist joins the same call as a third person | SCA-040 to SCA-045 |
| An alert or care pathway under way | **Request specialist** at any point, with the alert and the pathway in the packet; nothing pauses | SCA-016 |
| Ask Intercept Live | "Get neurology on Linda" fills in the request form for the clinician to review and send | §3 |
| A consult order in the hospital's EHR | The consult is created on its own, already Requested | SCA-015 |
| Toasts | "Cardiology recommendation 1 delivered" when one comes back, **Review** opening Orders | SCA-051 |
| Inbox ([inbox.md](inbox.md)) | An item for each recommendation, a **Specialist consult** item, **Review** opening Orders | SCA-051 |
| Patient page › Orders ([patient-details-orders.md](patient-details-orders.md)) | Each recommended order and monitoring step as a suggestion: Accept, Modify or Decline | SCA-052 |
| Patient page › Notes ([patient-details-notes.md](patient-details-notes.md)) | The signed Specialist consult note | SCA-053 |
| Patient page › Specialist consult panel | **Decide in Orders** while suggestions wait, **Close consult** once all are decided | SCA-052, SCA-054 |
| Patient page › Timeline and Live feed ([patient-details-timeline.md](patient-details-timeline.md)) | Every step as a line: requested, accepted, joined, each recommendation, closed; the consult card from its line | SCA-064, SCA-060 |
| Handoff and outcomes | "1 specialist consult" in the handoff; "Time to neurologist" in the outcomes | §10 (timing targets) |
| Marketplace workspace, the specialist's side ([sidebar.md](sidebar.md), NAV-022) | **Consults**: offers waiting, consults under way, writing a recommendation | SCA-030 to SCA-033, SCA-050 |
