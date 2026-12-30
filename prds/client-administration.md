---
requirements: [CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, OE-06, BR-10, BR-15]
status: proposed — confirm with Albert and Intercept
---

<!--
Created: Dec 16, 2026
Created by: Julio Caunedo
Last updated: Dec 29, 2026
Latest update: Intercept's side of Administration is back in this phase; the hospital's side, this PRD's, stays deferred (§1).
Recent updates: Earlier on Dec 29, 2026, the prototype came to sign in as a hospital's Client Administrator and show the hospital's Sidebar, with empty Administration pages (CLA-010), and its Marketplace pages were built (PRD Marketplace §6). On Dec 22, 2026, CLA-010 came to link to the new PRD Roles. On Dec 19, 2026, Client Administration was deferred to a later phase (CLA-OD-01).
Scope: Client Administration in Intercept Live: where a hospital's own administrator sets how the platform works at that hospital. Integrations and write-back, clinician access, alert thresholds, the hospital's sepsis protocol, recording consent and the audit trail. The prototype has the hospital's Sidebar, with empty pages.
Purpose: Turns CA-01 to CA-06 into pages that can be designed, and gives the hospital settings other PRDs rely on one owner, so each one is defined once.
-->

# PRD — Client Administration

**Product:** Intercept Live — Virtual Care OS  
**Module:** Client Administration (Spec §5.8)  
**Location:** the **Administration** workspace as a hospital's staff see it, picked in the account menu's Workspace group. Its pages: **Overview**, **Clinician access**, **Integrations**, **Protocols & alerts**, **Compliance**, **Analytics**  
**Audience:** The Client Administrator (Spec §3.8), who sets up their own hospital, and the Client Manager (§3.9), who sees the same pages and changes nothing  
**Description:** Where a hospital decides what connects to Intercept, who can see its patients, when Intercept alerts, and which protocol it follows.  
**Figma:** none. intercept.ds `sidebar` draws only Intercept's side of Administration (NAV-OD-03)  
**Status:** Draft, deferred to a later phase (§1). The hospital's Sidebar opens in the prototype, with empty pages. Every ⚠️ **Assumption:** and **Decision needed:** below is listed in §13  
**Last updated:** December 29, 2026

---

## 1. Overview

Each client hospital works its own way: its protocols, its rules on recording, how far it lets Intercept write into its record. Intercept follows its clients' protocols and has no separate practice (BR-15), so these are the hospital's settings, changed by the hospital.

What matters most is the link between a setting and a clinician's screen. When the administrator at Sidney Regional turns off order write-back, the intensivist signing an order for a Sidney patient reads **Send to the hospital team** instead. That's the workflow to show end to end (WF-10).

✅ **Resolved:** deferred to a later phase. This phase works on the Clinical workspace; nothing here is built until then. Intercept's side of the workspace isn't deferred any more ([system-administration.md](system-administration.md), "1. Overview"); this side stays so. This PRD stays as the definition for when the work is picked up (December client meeting).

ℹ️ Related specs: Intercept's side of the workspace is in [system-administration.md](system-administration.md); the Sidebar's items in [sidebar.md](sidebar.md) ("NAV-021 — Administration items"); the workspace switch in [account-menu.md](account-menu.md) ("ACM-010 — Workspace switcher"). What each setting changes for the clinician belongs to the PRD of that screen, linked in each section.

### 1.1 Source documents

1. System Specification (`documents/Intercept Live - Virtual Care OS - System Specifications.md`): §5.8 Client Administration, §3.8 and §3.9 (its users), §4 Operating Modes, §5.4 (recording consent), §5.9 (a hospital's additions to the sepsis protocol), §6.8 Audit and Compliance Logging.
2. Requirements specification snapshot (`documents/specs/requirements-specification.md`): CA-01 to CA-06, OE-06, BR-10, BR-15, §7.1 (reference values), WF-10, Q-07 (Administration's prototype depth).
3. Team Brief (`documents/Intercept Live Design Phase Team Brief.md`): the module is in scope; no screen-operated or overlay fallback paths in external material.
4. Left Nav Spec (`documents/Intercept Live — Left Nav Spec.md`): the hospital's Sidebar, still to confirm with Intercept.

### 1.2 What's in this PRD

| Requirement | Asks for | Priority | Here | Page |
|---|---|---|---|---|
| CA-01 | Integrations on or off, and write-back per feature | Design, Should | CLA-040, CLA-041 | Integrations |
| CA-02 | The hospital's clinician access list | Design, Should | CLA-030 to CLA-032 | Clinician access |
| CA-03 | Alert thresholds, a configurable subset | Design, Should | CLA-050, CLA-051 | Protocols & alerts |
| CA-04 | The hospital's sepsis additions on the SEP-1 baseline | Design, Should | CLA-060 | Protocols & alerts |
| CA-05 | Recording consent profile: one-party or all-party | Design, Should | CLA-070 | Protocols & alerts |
| CA-06 | Audit trail, read only for the Client Manager | Design | CLA-080 | Compliance |

All of it is ⚠️ not built.

### 1.3 Out of scope

| What a reader might expect | Where it belongs |
|---|---|
| Connecting a new system, training, go-live | Hospital Onboarding & Deployment (Spec §5.16), deferred |
| Licenses, privileges and credentialing | Credentialing (Spec §5.14), deferred |
| Compliance reports, SEP-1 submission | Compliance & Reporting (Spec §5.12), deferred. The sepsis summary is [virtual-sepsis.md](virtual-sepsis.md)'s ("VSP-004 — Compliance summary per hospital") |
| The hospital's analytics | Clinical Analytics & Benchmarking (Spec §5.11), deferred |
| Posting a shift to the Marketplace | [marketplace.md](marketplace.md) ("MKT-030 — New coverage request") |
| Single sign-on and identity rules | Spec §3.8, with no CA- requirement in this phase |
| Other hospital settings other PRDs mention | Listed in CLA-090 |

## 2. Users and use cases

| User | What they do here |
|---|---|
| **Client Administrator** | Sets up their own hospital. Usually the hospital's CMIO or a clinical informatics lead (§3.8) |
| **Client Manager** | Follows what's set and what changed, without changing it: a program director or a unit leader (§3.9) |

| Use case | What happens |
|---|---|
| **Stop orders from being written to the EHR** | Integrations › turns off order write-back at Sidney Regional and confirms. The next order signed for a Sidney patient goes to the hospital team to enter (WF-10) |
| **Add a step to the sepsis protocol** | Protocols & alerts › adds "ID consult, within 4 h" to the Sidney sepsis protocol, names who authorized it and publishes. The next sepsis case at Sidney lists it apart from SEP-1 (WF-10) |
| **Quiet a noisy alert** | Raises how long a low SpO₂ has to last before Intercept alerts |
| **Someone leaves the program** | Clinician access › removes them. They stop seeing Sidney's patients at once |
| **"Who changed this?"** | Compliance › Audit trail, filtered to settings: who, what it was, what it is now, and who authorized it |

## 3. Rules every page follows

### CLA-001 — One hospital, their own

A Client Administrator and a Client Manager see and change only their hospital. No page names, counts or compares another hospital, and nothing offers to switch to one (BR-09). The hospital's name is on every page, so it's always clear whose settings these are.

### CLA-002 — Say what changes before it changes

Every setting says in plain words what it does for the clinicians, next to the control. Saving a change that affects care first asks to confirm, naming the hospital and the consequence. The button says what it does (**Turn off order write-back**), never OK.

⚠️ **Assumption:** a change applies to new work from the moment it's published, and never rewrites what's under way: an order already sent stays sent, and an open sepsis case keeps the protocol it started with. Otherwise a clinician's checklist or an alert would change in the middle of a case (CLA-OD-03).

### CLA-003 — A clinical rule needs a clinical name

The administrator configures; a clinical leader authorizes. Publishing a change to the sepsis protocol asks who at the hospital authorized it: the name and the role (Medical Director, CMO, sepsis program lead or the person they delegate). It can't be published without it, and it's kept with the change (Spec §5.9).

⚠️ **Assumption:** the same holds for alert thresholds, which also decide when a clinician is called. The spec asks for it only for protocols. The name is a statement by the administrator, not an approval the leader gives in the app (CLA-OD-04).

### CLA-004 — Every change is on the record

Each change adds a line to the audit trail (CLA-080): who, when, what it was, what it is now, and who authorized it when that applies. Each setting also shows its last change where it's set: "Changed by Rebecca Stone · Dec 3, 2026".

### CLA-005 — What flows, never how it's connected

Pages say what Intercept receives and what it writes, never the mechanism behind it: no API, overlay or screen-operated wording, as everywhere else in the product ([patient-details.md](patient-details.md), PDP-134). ⚠️ **Constraint:** the spec puts a per-system choice between API and screen operation on this page (§6.17). The Team Brief keeps those paths out of anything Intercept may show outside, so it isn't here.

Devices keep their generic names ("Bedside monitors"); brands show only in System Administration (UX-05). The EHR keeps its name, as it does for clinicians.

## 4. Reaching it

### CLA-010 — The hospital's workspace

A Client Administrator has Administration and Marketplace; a Client Manager sees the same ([roles.md](roles.md), "ROL-020 — Which workspaces each role has"). Administration shows the hospital's own Sidebar ([sidebar.md](sidebar.md), "NAV-021 — Administration items") and lands on **Overview**. A CMO or CNO with admin rights also has Clinical, and starts there.

Each page has its own link. Opening one from another hospital, or without the role, says "You don't have access to this page" and shows nothing of it ([roles.md](roles.md), "ROL-022 — Opening a workspace or page without the role").

✅ **Resolved:** the prototype signs in as Nancy Hollis, the Client Administrator at Sidney Regional, from the Sign in page or Prototype › **Signed in as** ([sign-in.md](sign-in.md), "SGN-030 — Sign in as"), so WF-10 can go from the hospital's administrator to the clinician.

⚠️ **Not built:** the pages themselves: each shows its empty state, under the hospital's name.

### CLA-011 — Analytics

Deferred in this phase. ⚠️ **Decision needed (CLA-OD-05):** keep the item with "Not shown in this phase", or hide it. Recommended: keep it, as the Marketplace does with Earnings ([marketplace.md](marketplace.md), "MKT-003 — No money in this phase").

## 5. Overview

### CLA-020 — What needs attention

The landing page answers "is everything working, and what changed?", from the other pages' data:

- **Connection:** the hospital's state (Live, Delayed or Offline) and any feed that's behind, with a link to Integrations.
- **Who has access:** how many clinicians, Intercept's and the hospital's own, with a link to Clinician access.
- **Recent changes:** the last five changes to settings, with who made them, and a link to the audit trail. It's how the Client Manager learns that something changed (§3.9).

⚠️ **Decision needed (CLA-OD-06):** no CA- requirement asks for an Overview, and the Left Nav Spec's version (coverage, clinician engagement, open issues) draws on deferred modules. Recommended: the light version above. The alternative is to land on Integrations and leave Overview for later.

## 6. Clinician access

### CLA-030 — The list

Everyone who can see this hospital's patients in Intercept Live (CA-02):

| Column | Shows | Example |
|---|---|---|
| **Name** | Photo or initials, name and credentials | "James Turner, APP" |
| **Role** | Intensivist, APP, Critical Care RN, Client Administrator or Client Manager | "APP" |
| **Works for** | Intercept, or the hospital | "Intercept" |
| **Access since** | The date | "Nov 2, 2026" |
| **Last active** | When they last opened this hospital's patients, or "Not yet" | "Today, 7:12 AM" |

Sorted by name; a click on a heading sorts by it. Search by name; filters by role and by who they work for.

ℹ️ Access isn't eligibility. A clinician also needs a license in the state and privileges at the hospital, which Credentialing keeps. Access here never stands in for either.

ℹ️ A specialist on a consult isn't listed: they see one patient's packet for that consult, and it ends with it ([specialty-care-access.md](specialty-care-access.md), SCA-032). Each time is on the audit trail.

### CLA-031 — Giving access

**Give access** opens a panel: search for a person among Intercept's clinicians and the hospital's own, see their role, and confirm. The role comes from their profile and isn't chosen here. From then on they see the hospital's patients, on their next load of the app.

- Someone who already has access shows as such, and can't be added twice.
- Nobody found: "No one by that name" / "Ask Intercept to add them to the platform first."

⚠️ **Assumption:** the administrator gives access to people already on the platform; they don't create accounts here, though the spec has them provision the hospital's own users (§6.2). Access is to the whole hospital, not by unit (CLA-OD-07).

### CLA-032 — Removing access

**Remove access**, in the row's "…" menu, asks first: "Remove James Turner's access?" / "James Turner, APP won't see any patient at Sidney Regional. This takes effect now." The buttons are **Remove access** and **Cancel**.

- **On shift now:** the question adds it: "James Turner is on shift until 8:00 PM and covers 4 patients here." Removing is still allowed, because the hospital decides who sees its patients.
- **What they wrote stays:** their notes, orders and messages remain in the record under their name.
- **The administrator can't remove themselves**, so a hospital is never left without one.

⚠️ **Risk:** removing a clinician on shift can leave patients uncovered. ⚠️ **Decision needed (CLA-OD-08):** who is told. Recommended: Intercept's operations team, at once.

## 7. Integrations

### CLA-040 — What connects

Two lists: what Intercept **receives** and what it **writes back** (CLA-041). Received, one row per feed: Bedside monitors, Ventilators, Infusion pumps, Lab results, Admissions and transfers, and the EHR by name ("Meditech"). Each shows what it carries, its state (**Up to date**, **Delayed**, **Unavailable**, **Off**), when it last updated, and an on/off switch (CA-01).

- **Turning one off** asks first and says what clinicians lose: "Turn off Lab results?" / "Clinicians covering Sidney Regional won't get new lab results in Intercept Live. Sepsis screening needs them and will stop here." It takes effect at once: the hospital can withdraw a connection at any time (Spec §4.2).
- **For the clinician**, a feed that's off says so, and never looks like a patient with no results. ⚠️ **Gap:** the patient's EMR tab has no Off state, only Up to date, Delayed and Unavailable ([patient-details-emr.md](patient-details-emr.md), "What the tab shows").
- **Turning it back on** resumes from now. What arrived in between isn't filled in, and the clinician sees the gap as a gap.
- **A feed the hospital never connected** reads **Not connected**, with no switch: "Contact Intercept to connect it." Connecting one is onboarding, deferred.

⚠️ **Decision needed (CLA-OD-09):** the spec has integrations go through a review with sign-off before data flows (§5.8). No CA- requirement asks for it. Recommended: leave it for the onboarding module, and keep the switch for connections already approved.

### CLA-041 — Write-back

What Intercept writes into the hospital's record, each with its own switch, since many hospitals take notes and not orders:

| Switch | On | Off | What the clinician sees |
|---|---|---|---|
| **Signed notes** | A signed note goes to the EHR | The note stays in Intercept, to be added to the record by the hospital | [patient-details-notes.md](patient-details-notes.md) ("NTE-072 — Write-back status") |
| **Signed orders** | A signed order goes to the EHR and its status comes back | The order goes to the hospital's team as a recommendation to enter | [order-entry.md](order-entry.md) ("ORE-040 — Per hospital") |

Turning orders off reads: "Turn off order write-back?" / "Signed orders at Sidney Regional won't go to Meditech. They'll go to the hospital team to enter. Orders already sent aren't affected." The buttons are **Turn off order write-back** and **Cancel**.

- **Nothing signed is ever lost:** every signed order or note goes one way or the other, and says which.
- **While the EHR is off or unavailable**, both switches keep their setting and say that nothing is being written.

⚠️ **Assumption:** two switches, notes and orders. Whether anything else writes back (a plan-of-care evaluation, a family contact) is open in those PRDs (CLA-OD-10).

## 8. Protocols & alerts

Three parts on one page: **Alert thresholds**, **Sepsis protocol** and **Recording consent**.

### CLA-050 — Alert thresholds

When Intercept alerts its clinicians about this hospital's patients (CA-03). One row per rule, with its reference value and the hospital's:

| Rule | Reference value | Can change |
|---|---|---|
| **Low SpO₂** | Below 90%; Critical below 85% | Both values |
| **Low MAP** | Below 65 mmHg | The value |
| **High heart rate** | Above 130 bpm | The value |
| **Low heart rate** | Below 40 bpm, Critical | The value |
| **High respiratory rate** | Above 30/min | The value |
| **Low urine output** | Below 0.5 mL/kg/h | The value |
| **How long it lasts first** | 2 min | The time |
| **Apnea, ventilator disconnect, serious arrhythmia** | Always Critical | Nothing: shown, locked, with why |

ℹ️ The reference values are the Requirements' (§7.1), illustrative until Intercept's clinical team validates them. The page calls them the **reference protocol**, and labels the set as configurable (CA-03).

- **A patient's own target wins.** A COPD patient with a target of 88 to 92% keeps it, whatever the hospital's threshold.
- **These are Intercept's alerts, not the bedside's alarms.** Nothing here changes a monitor in the room, and the page says so: the bedside team stays the first to respond (BR-14).

⚠️ **Decision needed (CLA-OD-11):** whether this page also sets the alarm limits Intercept's monitor shows. The simulator's specification says a hospital can override them here (SD-12, CA-03). Recommended: not in this phase. Two sets of limits for the same vital on one page are easy to confuse, and changing what the screen shows without changing the bedside monitor would make them disagree.

### CLA-051 — Changing a threshold safely

Edits are a draft until **Publish changes**. The review lists each change, old and new ("Low SpO₂: 90% → 88%"), asks who authorized it (CLA-003), and applies from then on (CLA-002). **Discard changes** drops the draft. Leaving with a draft asks first.

- **A value outside the allowed range** can't be published. The field says the range: "Enter a value between 80% and 95%."
- **Critical stays the more severe of the two:** Critical SpO₂ can't be above the first threshold.
- **Back to reference** returns one rule, or all, to the reference value, through the same review.
- **An alert keeps the rule that raised it.** It isn't closed or re-graded when a threshold changes.

⚠️ **Assumption:** Intercept sets the range a hospital can move within (the spec gives it "the configuration boundaries within which Client Administrators operate", §3.7), and no rule can be turned off. The range in the example is made up; the real ones are the clinical team's (CLA-OD-12).

### CLA-060 — The hospital's sepsis protocol

Two lists that never merge (CA-04, Spec §5.9):

1. **SEP-1 bundle**, read only, with a lock and why: "The CMS baseline. It's the same at every hospital."
2. **The hospital's protocol**, by its name ("Sidney sepsis protocol"): the steps it adds. Each has a name and a time limit from time zero: "Procalcitonin, within 90 min", "ID consult, within 4 h".

The administrator can **Add step**, edit, reorder and remove steps in the second list. The same draft, review, authorization and publish as thresholds (CLA-051).

- **Adding never loosens SEP-1.** A step can't remove, replace or extend a SEP-1 element.
- **A step needs a name and a time limit.** Two steps can't have the same name.
- **For the clinician**, the steps are the second group in a case's Sepsis tab ([patient-details-sepsis.md](patient-details-sepsis.md)), and the second result in the compliance summary ([virtual-sepsis.md](virtual-sepsis.md), "VSP-004 — Compliance summary per hospital").
- **Each case keeps its version** (CLA-002), so a case is never judged by a step added after it started.
- **No steps yet:** "No hospital steps" / "Your cases follow the SEP-1 bundle. Add the steps your hospital also requires."

🙋 **Open question:** whether a hospital starts from variations Intercept curates, or only writes its own. The spec allows both (§5.9) (CLA-OD-13).

### CLA-070 — Recording consent

Who has to agree before Intercept records at this hospital (CA-05):

| Profile | What happens when a clinician starts a recording |
|---|---|
| **One-party** | Recording starts at once, with the clinician's own consent |
| **All-party** | It waits until everyone in the room or on the call has agreed, and that's recorded |

What the clinician sees is in [bedside-camera.md](bedside-camera.md) (CAM-008) and [video-consult.md](video-consult.md) (VID-011). Whatever the profile, the recording is always visible, and a patient's opt-out ends it (BR-10). A change applies to the next recording, never to one under way.

⚠️ **Constraint:** recording law depends on the state, and this page gives no legal advice. Moving to the less strict profile asks the administrator to confirm that the hospital's legal or compliance team agreed.

⚠️ **Decision needed (CLA-OD-14):** whether the state sets a minimum: a hospital in an all-party state can't choose one-party, while one in a one-party state may choose the stricter. Recommended: yes, with the list of states coming from Intercept's legal team.

⚠️ **Discrepancy:** the video consult asks whoever is on the call without a standing approval, not by the hospital's profile ([video-consult.md](video-consult.md), "8. Open decisions"). This setting has no effect there until that's settled.

## 9. Compliance: the audit trail

### CLA-080 — Who did what

The **Compliance** page shows the audit trail (CA-06), newest first, grouped by day. Each line: the time, who, what they did and, for a setting, the old and new value.

| Kind | Example |
|---|---|
| **Settings** | "Rebecca Stone turned off order write-back · On → Off" |
| **Access** | "Rebecca Stone removed James Turner's access" |
| **Patient records** | "Joanna Smith, MD opened a patient's chart" |
| **Clinical actions** | "Joanna Smith, MD signed an order" |
| **AI** | "Sepsis Sniffer flagged a patient · Confirmed by Joanna Smith, MD" |

- **Filters:** kind, person and dates. Search by person.
- **A setting's line opens** to show everything that changed in that publish, and who authorized it.
- **Nobody can edit or delete a line**, the Client Administrator included.
- **Only this hospital's lines** (CLA-001).
- ℹ️ In the prototype the trail is synthetic and a design element, not a compliance system (Requirements §12).

⚠️ **Assumption:** all five kinds. CA-06 says only "audit trail viewer"; the spec logs every clinical action, configuration change, AI decision and access (§6.8). Whether the Client Manager sees the lines that name a patient is open (CLA-OD-15).

⚠️ **Decision needed (CLA-OD-16):** exporting it. Recommended: not in this phase. Exports belong to Compliance & Reporting.

## 10. Settings other PRDs expect here

### CLA-090 — One home for the hospital's settings

Other PRDs call these "configurable per hospital". None has a CA- requirement, so none is designed here in this phase. They're listed so each one gets an owner instead of being forgotten:

| Setting | Asked for by |
|---|---|
| Note types and templates | [clinical-documentation.md](clinical-documentation.md); NTE-002; Spec §5.8 |
| The hospital's order sets | [order-entry.md](order-entry.md) |
| Who may view, contribute to and authorize a care plan | [care-plan.md](care-plan.md) ("CPL-070 — Who can do what") |
| Who an alert or a patient escalates to | [escalation.md](escalation.md) (ESC-010; whether a hospital can change the list is still to confirm) |
| When escalating a patient is expected, and how long an escalation waits for an answer | [escalation.md](escalation.md) (ESC-OD-11, ESC-OD-13) |
| A concern's categories, how soon one is reviewed, and the events it can be confirmed as | [clinician-concerns.md](clinician-concerns.md) (CNC-OD-01, CNC-OD-03, CNC-OD-04) |
| How long an urgent message waits before it escalates | [clinical-communication.md](clinical-communication.md) (COM-OD-07) |
| Preferred specialists and agreements | [specialty-care-access.md](specialty-care-access.md) (SCA-028) |
| Extra limits on an AI agent at this hospital | Spec §8.13 |

🙋 **Open question:** which of these this phase needs. Recommended: none. Note types first when it grows, since the spec names it as one of this module's core capabilities (CLA-OD-17).

## 11. Who can do what, states and accessibility

### 11.1 Who can do what

| Capability | Client Administrator | Client Manager | System Administrator |
|---|---|---|---|
| See the hospital's settings | ✓ | ✓ | ✓, read only, in System Administration |
| Turn a feed or write-back on or off | ✓ | — | — |
| Give or remove access | ✓ | — | — |
| Change thresholds, the sepsis protocol or the consent profile | ✓ | — | — |
| See the audit trail | ✓ | ✓ (CLA-OD-15) | — |
| Edit the audit trail | — | — | — |
| See another hospital | — | — | ✓ |

The Client Manager sees each setting as text, not a disabled control, and one line at the top of the page: "You can view these settings. A Client Administrator can change them."

### 11.2 States

| State | What shows | What they can do |
|---|---|---|
| Loading | The page's outline, its headings in place | Wait |
| Unpublished changes | "3 unpublished changes", with **Publish changes** and **Discard changes**, always in view | Publish or discard |
| Published | "Alert thresholds published" / "They apply to new alerts at Sidney Regional." | Continue |
| Couldn't save | "Your changes weren't published" / "Nothing changed for clinicians. Try again." The draft stays | Try again |
| Someone else published first | "Rebecca Stone published changes while you were editing", with both values for each rule in conflict | Review and publish, or discard |
| A feed is behind | Its state in words, with since when | Nothing here: "Intercept can see this too." |
| Nothing on the trail for a filter | "No activity matches" / "Try other dates or clear the filters." with **Clear filters** | Clear them |

🙋 **Open question:** whether a feed that falls behind also alerts Intercept's team. Today's rule is only that System Administration shows the same state (CLA-OD-18).

⚠️ **Copy needed:** the copy in this PRD is a draft. DESIGN.md "Brand voice" isn't defined, so it's plain by default.

### 11.3 Accessibility

- A switch's name says what it controls and where: "Order write-back to Meditech".
- A switch that asks first doesn't move until it's confirmed, and the focus returns to it either way.
- An error is read with its field, and publishing with errors moves the focus to the first one.
- Steps can be reordered with the keyboard, and each move is announced.
- States and changes are words, never a color alone.

## 12. Acceptance criteria

| ID | Criterion |
|---|---|
| CLA-AC-01 | Given order write-back is on at Sidney Regional, when the administrator turns it off and confirms, then the next order signed for a Sidney patient reads **Send to the hospital team**, and orders at every other hospital are unchanged (CLA-041, WF-10). |
| CLA-AC-02 | Given a published new step in the Sidney sepsis protocol, when a new sepsis case starts at Sidney, then its Sepsis tab lists the step under the hospital's protocol, apart from SEP-1, and cases already open don't have it (CLA-060, WF-10). |
| CLA-AC-03 | No SEP-1 element can be changed, removed or extended (CLA-060). |
| CLA-AC-04 | A threshold or sepsis change can't be published without the name and role of who authorized it (CLA-003). |
| CLA-AC-05 | A value outside the allowed range can't be published, and the field says the range (CLA-051). |
| CLA-AC-06 | Given a patient with their own SpO₂ target, when the hospital's threshold changes, then that patient's alerts still follow their target (CLA-050). |
| CLA-AC-07 | Removing a clinician's access asks first, says when they're on shift and how many patients they cover here, and takes effect at once (CLA-032). |
| CLA-AC-08 | The administrator can't remove their own access (CLA-032). |
| CLA-AC-09 | Turning off a feed says what clinicians lose before it happens, and the clinician then sees it's off, not an empty result (CLA-040). |
| CLA-AC-10 | Every change appears on the audit trail with who, when, the old value and the new one (CLA-004, CLA-080). |
| CLA-AC-11 | Nobody can edit or delete a line of the audit trail (CLA-080). |
| CLA-AC-12 | A Client Manager sees every page and no control that changes anything (§11.1). |
| CLA-AC-13 | No page names another hospital (CLA-001). |
| CLA-AC-14 | No page says how a system is connected, or names a device's brand (CLA-005). |
| CLA-AC-15 | Leaving with unpublished changes asks first, and a failed publish keeps the draft (CLA-051, §11.2). |
| CLA-AC-16 | Given an all-party hospital, when a clinician starts a huddle, then nothing is recorded until consent is recorded for everyone (CLA-070, CAM-008). |

## 13. Open decisions

| ID | Question | Owner | Affects |
|---|---|---|---|
| CLA-OD-03 | ⚠️ **Assumption:** a change applies to new work only; what's under way keeps the setting it started with. | Clinical | CLA-002 |
| CLA-OD-04 | ⚠️ **Assumption:** thresholds need a named authorizer too, stated by the administrator. Whether the leader has to approve in the app. | Clinical, Intercept | CLA-003 |
| CLA-OD-05 | ⚠️ **Decision needed:** Analytics stays as "Not shown in this phase", or is hidden. Recommended: stays. | Product | CLA-011 |
| CLA-OD-06 | ⚠️ **Decision needed:** a light Overview, or land on Integrations. Recommended: the light Overview. | Product, Intercept | CLA-020, NAV-OD-03 |
| CLA-OD-07 | ⚠️ **Assumption:** access is for the whole hospital, for people already on the platform. | Intercept | CLA-031 |
| CLA-OD-08 | ⚠️ **Decision needed:** who is told when a clinician on shift loses access. Recommended: Intercept's operations team. | Operations | CLA-032 |
| CLA-OD-09 | ⚠️ **Decision needed:** the sign-off before an integration starts. Recommended: in the onboarding module. | Product, Intercept | CLA-040 |
| CLA-OD-10 | ⚠️ **Assumption:** only notes and orders have a write-back switch. | Product | CLA-041 |
| CLA-OD-11 | ⚠️ **Decision needed:** whether the page also sets the monitor's alarm limits (SD-12). Recommended: not in this phase. | Carlos, Clinical | CLA-050 |
| CLA-OD-12 | ⚠️ **Assumption:** Intercept sets a range per rule and no rule can be turned off. The ranges themselves. | Clinical | CLA-051 |
| CLA-OD-13 | 🙋 Whether hospitals pick from protocol variations Intercept curates. | Clinical, Intercept | CLA-060 |
| CLA-OD-14 | ⚠️ **Decision needed:** whether the state sets the minimum consent. Recommended: yes. | Intercept's legal team | CLA-070 |
| CLA-OD-15 | 🙋 Whether the Client Manager sees audit lines that name a patient. | Intercept | CLA-080 |
| CLA-OD-16 | ⚠️ **Decision needed:** exporting the audit trail. Recommended: not in this phase. | Product | CLA-080 |
| CLA-OD-17 | 🙋 Which of CLA-090's settings this phase needs. Recommended: none. | Albert, Carlos | CLA-090 |
| CLA-OD-18 | 🙋 Whether a feed that falls behind alerts Intercept's team, or only shows in System Administration. | Operations | §11.2 |

### Settled

Their rules are in the sections named here; the IDs stay so they're never reused.

- **CLA-OD-01** → 1. Overview
- **CLA-OD-02** → CLA-010

## 14. Dependencies

| Depends on | For |
|---|---|
| [order-entry.md](order-entry.md), [patient-details-notes.md](patient-details-notes.md) | What write-back changes for the clinician (CLA-041) |
| [patient-details-sepsis.md](patient-details-sepsis.md), [virtual-sepsis.md](virtual-sepsis.md) | Where the hospital's steps show (CLA-060) |
| [bedside-camera.md](bedside-camera.md), [video-consult.md](video-consult.md) | Where the consent profile applies (CLA-070) |
| Audit and Compliance Logging (Spec §6.8) | The trail (CLA-080) |
| Authorization and Role Management (Spec §6.3), Tenancy and Data Isolation (§6.4) | Access and one hospital only (CLA-001, CLA-030) |
| Template and Lexicon Management (Spec §6.19) | The sepsis protocol's versions (CLA-060) |
