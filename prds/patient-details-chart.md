---
requirements: [PD-05, PD-06]
status: proposed — confirm with Carlos (not yet in Trace Matrix v0.1)
---

<!--
Created: Nov 25, 2026
Created by: Julio Caunedo
Last updated: Dec 30, 2026
Latest update: every column of every table on the tab sorts from its heading, each table on its own, and a third click goes back to the default order ("What the tab holds"). Why: a long problem list or history can be read by date or by status in one click.
Recent updates: On Dec 28, 2026, every table that has a status came to show it second, **Clinical status** in the problem list and **Status** in the medical history and the imaging reports, so what's active, resolved or preliminary is read next to its name. On Dec 15, the feature IDs this tab defines took its prefix, `PDC-`. On Dec 14, the Family contact card got an initials avatar for each contact, and a contact added with its "+" can receive family updates (PRD Family update FAM-011).
Scope: The Chart tab of Patient details in Intercept Live (`ChartSection`): the rest of the hospital's record beside the labs, namely the reason for admission, problem list, medical, surgical, family and social history, condition-specific information, imaging and diagnostic reports, allergies, code status, family contact, precautions, home medications, functional baseline, immunizations and implanted devices (PDC-042). Moved out of PRD Patient details §7.
Purpose: One place for what the Chart tab shows and does, and what's still undecided about it, so the page PRD keeps only the page.
-->

# Patient details — Chart

**Location:** Patient details › **Chart**, the fourth tab (after Labs; `?tab=chart` in a shared link).
**Audience:** Intensivists, APPs and Critical Care RNs
**Description:** The slice of the hospital's record that isn't labs: why the patient is here, their problems and history, what keeps them safe (allergies, code status, precautions) and their background (home medications, functional baseline, immunizations, implanted devices), so the clinician knows the patient without leaving Intercept.
**Source:** `src/layouts/intercept-live/patient-details/sections/chart-section.tsx` (`ChartSection`, `chartWithRecord`; also the record's data shapes, `PatientChart`, which the Labs tab reads too); rendered by `patient-details.tsx` (`sectionContent`, case `chart`); samples in `patient-details/sample-data/sample-chart.ts` and `sample-chart-background.ts`
**Figma:** [Intercept-Live › Chart](https://www.figma.com/design/EKg9ovtsHlQoK3DAS0F5IM/Intercept-Live?node-id=368-20876) (`368:20876`); its new cards hold placeholder text, so their content is proposed here.
**Status:** Draft — built in the prototype from its first layout; the parts' content is proposed (PDC-OD-01).
**Last updated:** December 30, 2026

---

## Purpose

A clinician taking over a patient, or writing an initial note, needs the background the labs and vitals don't give: what the patient is being treated for, what they had before, what they're allergic to, what they took at home and what imaging found. The Chart tab shows it from the hospital's record, each part with its source, so it's never mistaken for Intercept's own data.

ℹ️ Related specs: the page, its header, its tabs and their order are in [patient-details.md](patient-details.md) ("3.2 Regions"); allergies and code status in the header are [patient-details.md](patient-details.md), "PDP-011 — Safety badges"; results and microbiology are the Labs tab's ([patient-details-labs.md](patient-details-labs.md)); the hospital's record itself, how fresh each feed is and what was written back, is the EMR tab's ([patient-details-emr.md](patient-details-emr.md)); the plan of care's problems are the Care Plan tab's ([care-plan.md](care-plan.md)).

ℹ️ The tab's name: "Chart" is reserved for the hospital's record (PDP-OD-01, [patient-details.md](patient-details.md), "22. Open decisions"); this tab shows a slice of that record, so it keeps the word. Whether Chart merges into EMR is the page's open question ([patient-details.md](patient-details.md), "3.2 Regions").

## What the tab holds

Labs and Chart are separate tabs: Labs holds results and microbiology; Chart holds the rest of the hospital's record: problems, history, allergies, home medications and imaging reports ([patient-details-labs.md](patient-details-labs.md), "What the tab holds").

⚠️ **Discrepancy:** apart from that list and PDC-042, no PRD decided what each part shows. The layout (`368:20876`) decided the parts, their order and their columns; what the new parts hold is proposed (PDC-OD-01).

**Main column**, in this order:

| Part | Shows | When it's empty |
| --- | --- | --- |
| **Reason for admission** | The stay's line ("Admitted Nov 28 · Postoperative day 2", "Admitted today · Hospital day 1", or "Arrived 9:40 AM · Emergency department"), a one-line headline ("Left hip fracture following a fall at home."), then one paragraph from the record: age and sex, when and how the patient came in, what was found and done, and what keeps them in hospital, with the conditions that complicate it ("81-year-old male admitted on Nov 28 following a mechanical fall at home resulting in a displaced left femoral neck fracture. Underwent left hip hemiarthroplasty and remains hospitalized for postoperative management, complicated by delirium and hyponatremia in the setting of Parkinson's disease and baseline mild cognitive impairment."). **View admission note** opens the note the patient was admitted with | "No reason for admission recorded." |
| **Problem list** | "4 active problems · 3 with care plans", then a table: **Problem**, **Clinical status** (Active, Recurrence, Relapse, Inactive, Remission, Resolved), **Onset**, **Type** (Acute, Chronic) and **Care plan** (the plan of care's Progressing, Not progressing or Met; "--" when the plan doesn't have it). Active problems first. Each problem's history button opens when it was noted and by whom, then each change of its status | "No problems recorded." |
| **Medical history** | Past and current conditions for context, unlike the problem list including what no longer needs managing, as a table: **Condition**, **Status** (Active, Resolved, Remission) only when a condition isn't active, **Diagnosed** (a year, "Childhood") and **Clinical details** (severity, baseline, complications: "Mild · No home oxygen"). "—" where the record has nothing. Resolved problems join it. **View full history ↗** opens the EMR tab | "No medical history recorded." |
| **Surgical history** | The same table as the medical history: **Procedure**, **Date** (a year, or the day for this stay's: "Nov 29") and **Details** ("Left thigh · This admission", "Post-op day 2", "Sidney Regional"). **View full history ↗** opens the EMR tab | "No surgical history recorded." |
| **Imaging & diagnostic reports** | A table of reports (**ImagingRow**, intercept.ds `imaging-row`): **Study** (with the report's history), **Status** (Final or Preliminary) and **Date**, on the problem list's grid, and under each a bar with the impression and who read it that opens the report; PDC-042 (below). **View all reports ↗** opens the EMR tab | "No imaging or diagnostic reports this stay." |
| **Family medical history** | The same table: **Relative**, **Age at onset** ("84", or "—") and **Condition**, one row per condition ("Mother · Osteoporosis", "Mother · 84 · Hip fracture"). **View full history ↗** opens the EMR tab | "No family history recorded." |
| **Social history** | The same table: **Topic** (Tobacco, Alcohol, Living situation, Support, Mobility, Occupation, Language, Coverage, Advance directive) and **Details**, the record's lines on that topic. **View full history ↗** opens the EMR tab | "No social history recorded." |
| **Condition-specific information** | The main condition as a flag under the title ("Hip fracture"), opening the problem it's about: its full name, type, onset, clinical status and care plan, from the problem list (the stay's main problem when no name matches). A flag, as in the patient header and the monitoring cards, so the condition behaves the same everywhere. Then the same table: **Item** and **Value**, its key facts for whoever takes over (a hip fracture: weight bearing, hip precautions, delirium screen; dialysis: schedule, access) | "No condition-specific information recorded." |

**Side column:**

| Part | Shows | When it's empty |
| --- | --- | --- |
| **Allergies** | How many ("1 allergy"), then each substance with its reaction under it, and its severity beside it (Mild, Moderate, Severe; Severe marked; "Severity not recorded" when missing) | "No known allergies." when the record says so; "Allergies unknown. None recorded yet." when it has no list |
| **Code status** | When it was ordered ("Ordered Nov 30", or "No code status order on file"), then the status with "Current" under it and who it was discussed with beside it ("Discussed with patient and wife"), and the status before it with "Until Nov 28". **View orders ↗** opens the Orders tab | "Code status unknown. Not documented yet." |
| **Family contact** | The record's designated contact, then any added in Intercept (marked; they receive updates too), each with an initials avatar and how they're related and, beside them, the mobile number and preferred language; then "Last update: …" and **Update family**, which opens the family update panel ([family-update.md](family-update.md), "FAM-011 — On the patient's Overview and Chart"). Only where the app sends family updates | "No family contact on record. Add one to send updates." |
| **Precautions** | How many, then each precaution or isolation in place with its detail beside it: fall precautions with the fall risk score under the name and the measures beside it, then the active orders that name a precaution or isolation (contact, droplet, seizure, aspiration, latex, hip precautions). **View orders ↗** opens the Orders tab | "No precautions ordered." |
| **Home medications** | How many ("2 medications"), then each medication with its dose and its route and frequency ("0.4 mg · Oral at bedtime"), and the hospital team's reconciliation decision, named as theirs: "In hospital: **Continued**", "**Held**" (paused for now), "**Changed**" (another dose or drug) or "**Stopped**" (for good); "**Not reconciled**" while there's no decision. **View all medications ↗** opens the Medications tab | "No home medications recorded." |
| **Functional baseline** | When and by whom it was assessed ("Assessed on admission, Nov 28 · Lucy Hart, RN"; "Assessed in the emergency department, 9:52 AM" for a patient not admitted), then how the patient managed before this illness: **Mobility**, **Daily activities**, **Medication management** and **Cognition**. **View functional assessment** opens the Notes tab on the nursing assessment it comes from | "No functional baseline recorded." |
| **Immunizations** | How many ("4 vaccines"), then each vaccine and when ("Oct 2026"), or "Not this season" | "No immunizations recorded." |
| **Implanted devices** | How many, then each device and since when ("Left hip prosthesis, cemented hemiarthroplasty": "This admission"; "Intraocular lens implant": "2018") | "No implanted devices recorded." |

- Two columns on a wide screen, the side column a third of the width (the side column after the main one on a narrow screen). One line at the bottom of the tab names the record and how fresh it is ("From the EMR (Meditech) · updated 3 hr ago").
- One source line for the whole tab, in place of one per card: every card is from the same record, and the layout has none. A part added in Intercept says so on the entry itself ("Acting on what's here").
- "No known allergies" shows only when the record says so, never inferred from an empty list ([patient-details.md](patient-details.md), "PDP-011 — Safety badges"); a record without an allergy list reads "Allergies unknown", as the Patient Header's flag does.
- The tab shows family history (PDC-OD-02), which the Initial note's template needs ([patient-details-notes.md](patient-details-notes.md), "4.2 Sections").
- The new parts hold the record's data for every patient, proposed until reviewed: what each shows is the table above.
- The family and social history, imaging reports and condition-specific information take the same table, so the main column reads as one grid; social history's lines are grouped by topic.
- The surgical history takes the medical history's table, and both line up with the problem list's columns, so the three tables read as one grid.
- The source line sits at the bottom of the tab, under the cards, so the tab opens on the patient's story.
- The medical history is a compact table (condition, status when it tells something, diagnosed, clinical details), so it reads as structured context rather than a list; its diagnosis year and status come from the problem list when the condition is on it, so the two never disagree.
- ✅ **Resolved:** status is the second column on every table here that has one, right after what names the row ([marketplace.md](marketplace.md), "MKT-008 — Status is the second column on every table", which has the full rationale):
  - **Problem list:** Clinical status, before Onset, Type and Care plan. Whether a problem is active or resolved says more about the patient now than whether it's acute or chronic.
  - **Medical history:** Status, when it shows. A condition's details read differently once it's known to be resolved.
  - **Imaging & diagnostic reports:** Status, before the date. A preliminary read can still change, so the reader knows it before the impression.
  - The date is third in all of them (Onset, Diagnosed, Date), in line with the surgical history's Date and the family history's Age at onset.
- ✅ **Resolved:** every column of the main column's tables sorts, each table on its own: a click on the heading sorts by it, a second reverses it and a third goes back to the default (the active problems first; the record's order elsewhere), as on every table of the app ([marketplace.md](marketplace.md), "MKT-009 — Every column sorts").
  - **Onset, Diagnosed, Date:** the latest first, whether the record has a day ("Oct 26") or a year ("2019"); "Childhood" counts as before any year. **Age at onset:** the youngest first.
  - **Clinical status, Status:** what's being treated now first (Active, Recurrence, Relapse), then Inactive, Remission, Resolved. A report: Preliminary, which can still change, then Final.
  - The rest is A–Z. A row with nothing in the column is last both ways.
- Every card in the side column has the same shape: its title with a short line under it (how many, or when it was ordered or assessed), its entries in two columns, the name on the left and its detail or state on the right, and a link where the rest lives (the Medications tab, the Orders tab, the assessment's note).
- The functional baseline says when and by whom it was assessed, and links to that assessment in the Notes tab, so the clinician can read it whole; the note holds the same baseline.
- The tab agrees with the rest of the record: the code status is the Patient Header's, the precautions are the active orders' and the fall risk assessment's, and a problem's care plan status is the Care Plan tab's.
- A home medication's decision reads "In hospital: …", so it's never taken for what the patient does at home; **Stopped** joins Continued, Held and Changed, and a medication without a decision reads **Not reconciled** rather than nothing (PDP-121: missing data says so).
- The stay's day is counted from the record, never typed: the admission day is hospital day 1; the day of the operation is day 0, and the surgical history's "post-op day" uses the same count.
- ⚠️ **Gap:** the problem list isn't in the Patient card's data model ([patient-details.md](patient-details.md), "PDP-010 — Identity").

The tab opens with **Reason for admission**, the record's summary of the stay in one paragraph, before the problem list, so the story comes before the lists. It agrees with the rest of the record: the age and sex are the Patient Header's, the day is the admission's ("admitted on Nov 28", or "today"), and what it names matches the problems, history and procedures below. A patient seen in the emergency department and not admitted reads "seen in … emergency department today" (PDC-OD-04).

The problem list is a table with each problem's type, onset, clinical status and care plan status; its history button opens a popover with when it was noted and each change of status, so "Recurrence" can be read without leaving the tab.

Times follow the page's rule: a time within the last 12 hours reads as a time, anything older carries its date ([patient-details.md](patient-details.md), "PDP-120 — Freshness").

## Imaging reports

### PDC-042 — Imaging and other reports

Report text with study, time and status. ℹ️ Viewing images is out of scope here (Specialty Care Access owns imaging review, Brief; [specialty-care-access.md](specialty-care-access.md)).

- In the prototype each report is a row (intercept.ds `imaging-row`): the study, its status (**Preliminary** or **Final**) and when it was done, then a bar across the table: "Impression:" and the impression on one line, "Read by …" on the right. The bar opens the report in place as a card: the impression whole (a numbered one keeps its numbers), then the report's parts as the record holds them (Indication, Comparison, Technique, Measurements, Findings); a one-line part reads "Findings: …", a longer one lists a line per organ or measurement ("Liver: Normal size."). A click on it closes it. A report with no text beyond its impression doesn't open.
- The history icon beside the study opens the report's history: **Preliminary report** and **Final report**, each with when and who (later, any addendum).
- The report opens across the table's width, under its study, because real reports run long (a CT abdomen and pelvis is 15–30 lines of findings, an echo a list of measurements); in the Impression cell they made rows over 1000px tall. The table's columns sit on the problem list's grid, as every other table on the tab.
- ⚠️ **Open:** very long or structured reports (cardiac catheterization, a full echo with tables) may belong in the EMR tab's own report view rather than written out here; the EMR tab has no report view yet.

## Acting on what's here

| ID | Tab | Today | Made actionable (proposed) |
|---|---|---|---|
| PDC-166 | **Chart** | Show or hide an imaging report; open the admission note; open a problem's history; **+** on every card | Home medications get **Reconcile** (continue, hold, change or stop, with a reason) where the record allows; the Continued / Held / Changed / Stopped decision is its result, and Not reconciled what it clears. A problem's care plan status links to the Care Plan problem that names it ([care-plan.md](care-plan.md), "3.3 Clinical problems and what surrounds them"), or **Add to care plan** as a proposal ([care-plan.md](care-plan.md) CPL-014) |

**+ on every card** (all but Reason for admission) opens a short form named for the part ("Add allergy": substance, reaction, severity; "Add problem": problem, type, onset, clinical status; "Add code status": the status and who it was discussed with). **Add** puts the entry in the card with an **Added in Intercept** badge; a field the form needs says so ("Add the substance."). The entry stays with the patient while the app is open, across tabs and patients; it's never sent to the EMR.

"+" adds in place for the session only, marked as added in Intercept, so the team can see what adding to the chart would be like before deciding which actions write back (PDP-OD-17).

ℹ️ The rules every tab action follows are in [patient-details.md](patient-details.md), "3.2.1 Tab review: what each tab lets the clinician do"; who may reconcile home medications is PDP-OD-18, and which actions write back to the record PDP-OD-17, both there. Whether the hub may add a problem to the plan of care is CPL-OD-09 ([care-plan.md](care-plan.md), "8. Open decisions").

## States

| State | What shows | What the clinician can do |
|---|---|---|
| No record data | The tab's empty state: "Nothing in the chart yet", "The reason for admission, problems, history, allergies, home medications and imaging reports from the hospital's record will appear here." | Nothing |
| An entry was added in Intercept | The entry in its card, with **Added in Intercept** | Read it; it's gone when the app reloads |
| A part is empty | That card's empty line (see "What the tab holds") | Read the rest |
| An imaging report is preliminary | **Preliminary** beside the study | Read the impression; wait for Final |
| Record delayed | Each card's source says how old it is; the page's banner says the hospital's data is delayed ([patient-details.md](patient-details.md), "PDP-122 — Page states") | Read with care |

## Accessibility

- Show full report says whether it's open (`aria-expanded`) and points at the findings.
- Each "+" is named for its part ("Add allergy"), and each history button for its problem ("History of Postoperative delirium").
- Added entries say so in words ("Added in Intercept"), never color alone.
- Severity and the inpatient decision are words, never color alone.
- The rest of the page's accessibility is in [patient-details.md](patient-details.md), "18. Accessibility".

## Acceptance Criteria

| ID | Criterion |
|---|---|
| PDC-AC-01 | The Chart tab follows Labs and shows the reason for admission, problem list, medical, surgical, family and social history, imaging and diagnostic reports and condition-specific information, beside allergies, code status, family contact (where the app sends family updates), precautions, home medications, functional baseline, immunizations and implanted devices; no results or cultures. |
| PDC-AC-02 | Each imaging report shows its study, time and status; Show full report opens its findings in place, and no image viewer is offered. |
| PDC-AC-03 | Each part with nothing in it says so in words; an unknown allergy status never reads "No known allergies". |
| PDC-AC-04 | A time older than 12 hours carries its date. |
| PDC-AC-05 | The tab opens with the reason for admission in one paragraph; its age, sex, admission day, diagnosis and procedures match the Patient Header and the rest of the record. With none, it says "No reason for admission recorded." |
| PDC-AC-06 | The problem list shows each problem's type, onset, clinical status and care plan status, active problems first; the care plan status is the Care Plan tab's, and a problem the plan doesn't have reads "--". Its history button shows when it was noted and each change of status. |
| PDC-AC-07 | The code status matches the Patient Header's flag, and the precautions match the active orders and the fall risk assessment. |
| PDC-AC-08 | Each card's "+" adds an entry that shows in the card marked "Added in Intercept", stays while the app is open, and is never sent to the EMR. |
| PDC-AC-09 | The stay's day ("Postoperative day 2", "Hospital day 3") and the surgical history's post-op day agree. |
| PDC-AC-10 | Each home medication shows "In hospital: Continued / Held / Changed / Stopped", or "Not reconciled" without a decision. |
| PDC-AC-11 | The functional baseline names when and by whom it was assessed, and View functional assessment opens that note on the Notes tab, which shows the same baseline. |
| PDC-AC-12 | The medical history shows each condition's diagnosis, clinical details and, when any condition isn't active, its status, right after its name; a condition on the problem list has the same onset and status there. |
| PDC-AC-13 | Given any table in the main column, when a column's heading is clicked, then its rows sort by it, a second click reverses them and a third goes back to the default order; the other tables don't move. |

## Open Questions

| ID | Question |
|---|---|
| PDC-OD-01 | 🙋 Whether what the new parts hold becomes the rule: the stay's line and headline, code status with its order, precautions from the orders and fall risk, functional baseline's three areas, immunizations, implanted devices and condition-specific information (the layout drew them with placeholder text). |
| PDC-OD-03 | 🙋 Whether the tab's source line names the record "EMR", as the Labs tab does, or the hospital's system; it reads "From the EMR (Meditech)" for now. One line for the whole tab, not one per card. |
| PDC-OD-06 | 🙋 Which "+" entries would write back to the record once write-back is decided (PDP-OD-17), and who may add each (a code status change needs the attending). |
| PDC-OD-07 | 🙋 What **+** on a problem offers: add to the problem list, or **Add to care plan** too (PDC-166). |
| PDC-OD-08 | 🙋 Whether the problem list's care plan column also shows Not assessed and Resolved, the care plan's progress and lifecycle ([care-plan.md](care-plan.md), "3.4 Statuses"). Split from PDC-OD-07. |
| PDC-OD-04 | 🙋 What the card is called for a patient who isn't admitted (seen in the emergency department, or in observation): "Reason for admission", "Reason for visit", or the record's own label. |
| PDC-OD-05 | 🙋 Where the reason for admission comes from and how it stays current: the H&P's one-liner (written once at admission), a hospital course summary the team updates, or one Intercept drafts from the record for a clinician to confirm. The prototype's reads like an updated hospital course ("remains hospitalized for…"). |

### Settled

Their rules are in the sections named here; the IDs stay so they're never reused.

- **PDC-OD-02** → What the tab holds

## Out of scope

- Results and microbiology: [patient-details-labs.md](patient-details-labs.md).
- Current inpatient medications and infusions: the Medications tab ([patient-details-medications.md](patient-details-medications.md), "PDM-050 — Active medications").
- The plan of care's problems, goals and status: [care-plan.md](care-plan.md).
- Viewing images: [specialty-care-access.md](specialty-care-access.md).
- The hospital's record itself, its feeds and write-backs: [patient-details-emr.md](patient-details-emr.md).
