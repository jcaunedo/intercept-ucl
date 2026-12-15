---
requirements: [SV-01, SV-02, SV-03, SV-04, SV-05, SV-06, SV-07, SV-08, SV-09, SV-10, SV-11, SV-12, SV-13, SV-14, SV-15, SV-16, SV-17, SV-18, SV-19, SV-20, AL-12, UX-06]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 11, 2026
Created by: Julio Caunedo
Last updated: Dec 11, 2026
Latest update: The post-thrombolysis checks gain the rest of DU-21, built: each check's three findings (neuro change, headache or vomiting, bleeding) and the 24 h CT head antithrombotics wait for (CSU-040); a blood pressure over target, or a finding, now alerts the nurse and the hub, and the nurse's recheck after treatment shows under the check (CSU-041, CSU-042). In Scenario 5, Linda's 03:47 check reads 184/100, alerts, and is rechecked at 172/94 after labetalol. Why: SV-19 and DU-21 ask for the assessment, the imaging and the alert, which kept the schedule from being done.
Recent updates: Earlier on Dec 11, 2026, CSU-041 began linking to the new PRD Shared bedside tasks (BTK-020, BTK-023), and the post-thrombolysis checks were built (CSU-040, CSU-041): Linda Shaw's neuro and blood pressure checks under her stroke pathway, on her alert and her page. The PRD was created the same day, as a module PRD mapping each surveillance requirement (SV-01 to SV-20) to the PRD that owns it.
Scope: The Tele-Critical Care Clinical Surveillance module (Spec §5.2) in Intercept Live's Clinical workspace, as a whole: which PRD owns each surveillance requirement (SV-01 to SV-20), what's built, and the parts no screen PRD owns: a hospital's connection state, the possible-artifact marker, a value's status against its target, the post-thrombolysis check schedule and the view by diagnosis.
Purpose: One place to see where surveillance stands and what's missing, so its open parts get an owner and its rules aren't written twice.
-->

# PRD — Clinical surveillance

**Product:** Intercept Live — Virtual Care OS  
**Module:** Tele-Critical Care Clinical Surveillance ★ (Spec §5.2)  
**Location:** Monitoring (the panel of live bedside monitors), Patients, and a patient's page (Overview, Live monitoring, Timeline, Labs, Medications), with the alert panel and the bedside camera  
**Audience:** Intensivists, APPs and Critical Care RNs  
**Description:** How the hub watches every patient it covers, at every hospital, and knows how far to trust what it sees.  
**Source:** the screens' own PRDs list their files (§2). §7: `alert-panel/stroke-checks.tsx`, its sample `alert-panel/sample-data/sample-stroke-checks.ts`. Not built: the parts in §4 to §6 and §8  
**Figma:** Intercept-Live (the screens' frames, in their PRDs); none for §4 to §8  
**Status:** A module PRD: most of the module is built and owned by screen PRDs (§2); §7 is built in the prototype, ahead of Figma; §4 to §6 and §8 are not designed  
**Last updated:** December 11, 2026

---

## 1. Overview

Surveillance is the module the product is built around: one clinician watching many patients across hospitals that use different EHRs and devices, seeing who needs them first, and acting from where they look. Its rules live in the screens that show it. This PRD maps each requirement to the PRD that owns it (§2), and defines the parts that belong to no single screen (§4 to §8).

The module's rule, which every screen follows: **a value is never shown as more certain than it is.** A value says where it came from and how old it is; a stale value is marked; a missing one is "--", never zero; a hospital whose data stopped says so (SV-08, UX-06; Spec §9.1 Principle 12, "Degradation is part of the product, not an edge case").

ℹ️ Related specs: alerts and their lifecycle are in [alert-maximized-modal.md](alert-maximized-modal.md) and [patient-card.md](patient-card.md); sepsis screening in [virtual-sepsis.md](virtual-sepsis.md); the bedside camera in [bedside-camera.md](bedside-camera.md); the shared task list a check schedule feeds in [care-coordination.md](care-coordination.md).

### 1.1 Source documents

1. System Specification §5.2 Tele-Critical Care Clinical Surveillance; §9.1 Principle 12.
2. Requirements specification snapshot (`documents/specs/requirements-specification.md`): SV-01 to SV-20; AL-12 (likely-artifact alarms flagged, not suppressed); UX-06 (degraded states); BR-08 (stale is older than 3 × the expected interval); the protocol profile (post-thrombolysis checks; overdue 10 min after due).
3. Design update spec: DU-03, DU-06, DU-09 to DU-19, DU-21, DU-32.
4. Simulator specification: the hospital network state (normal, degraded, offline), "hospital feed down", artifact injection with a signal-quality flag (SIM-13, SIM-14).
5. Demo Use Cases: Scenario 2 (the blizzard, the Alliance link degraded), Scenario 5 (Linda Shaw's stroke).

## 2. Where each requirement lives

| ID | Requirement, in short | Owned by | Today |
|---|---|---|---|
| SV-01 | Live vitals and waveforms; the watch list by diagnosis | [patient-monitor.md](patient-monitor.md) PMN-010, PMN-011, PMN-020; [monitoring.md](monitoring.md) MON-014; [monitoring-card.md](monitoring-card.md) PMC-030, PMC-031; [patient-details-overview.md](patient-details-overview.md) PDO-021 | ⚠️ Partly: no Temp, rhythm or EtCO₂ (PDO-021); the watch list by diagnosis is §8 |
| SV-02 | Ventilator: mode, set vs measured, alarms | [patient-card.md](patient-card.md) PC-050, PC-051; PDO-022; [patient-details-timeline.md](patient-details-timeline.md) PDT-030 | ⚠️ Partly: two settings, no set vs measured, no vent alarms |
| SV-03 | Pumps: drug, dose, rate, titration | [patient-details-medications.md](patient-details-medications.md) PDM-050; PC-060; PDO-022 | ✅ Built |
| SV-04 | Trends over 12 h or more, with event markers | [patient-details-timeline.md](patient-details-timeline.md) PDT-030 | ✅ Built; no 4 h window (PDT-OD-02) |
| SV-05 | Many patients at once, in densities, opening the patient | [monitoring.md](monitoring.md) MON-011, MON-012, MON-015; PMC-022, PMC-060 | ✅ Built |
| SV-06 | Monitor and ventilator detail, closed with Escape | [monitoring.md](monitoring.md) MON-030; [alert-maximized-modal.md](alert-maximized-modal.md) AMM-010 | ⚠️ Partly: the monitor in the alert panel and Live monitoring; no focus view (MON-OD-06), no ventilator detail |
| SV-07 | Camera with telemetry over it | [bedside-camera.md](bedside-camera.md) CAM-003; MON-031 | ✅ Built |
| SV-08 | Source and age on every value; stale marked; missing never zero | [patient-card.md](patient-card.md) PC-090, PC-091, PC-092, PC-126, PC-143; MON-050; [patient-details.md](patient-details.md) PDP-120; PMN-021; PDT-031, PDT-032 | ⚠️ Partly: not on the Monitoring card (PMC-OD-01) or the monitor (PMN-021); a hospital's state is §4 |
| SV-09 | A named score, its 24 h change and what drives it | PC-030, PC-031, PC-032; PDP-012; PMC-012 | ⚠️ Partly: what drives it shows only in a deterioration alert (PDP-012) |
| SV-10 | From what they see to acting: open, alert, call the bedside | MON-040, MON-041; AMM-004, AMM-006, AMM-013; CAM-007 | ✅ Built |
| SV-11 | Census changes (admit, move, discharge) to reconcile | [patients.md](patients.md) CEN-030, CEN-031; PDP-122 | ⚠️ Partly: the status shows; confirming it isn't built |
| SV-12 | Camera presets | CAM-004 | ✅ Built |
| SV-13 | One template per device class, the vendor's words from the device profile | MON-072 to MON-074, MON-062; PMN-030 | ⚠️ Partly: one monitor template; no vendor labels, no ventilator or pump template; palette open (MON-OD-10) |
| SV-14 | Cards don't reorder under the clinician's hand | MON-013 | ✅ Built differently: the order holds while the pointer or focus is on the panel; no "Update" offer (MON-OD-05) |
| SV-15 | The respiratory view follows the support (invasive, BiPAP, high-flow, oxygen) | PC-050; PDO-022; PMC-OD-04 | ⚠️ Partly: the support is a word; BiPAP shows as a charted tile |
| SV-16 | Charted intake and output | PDO-022 | ⚠️ Partly: net balance and weight; no hourly urine output |
| SV-17 | Each infusion beside the response it targets | PDM-050 (⚠️ Gap, PDM-OD-04) | ⚠️ Not built |
| SV-18 | The same four panels for every diagnosis, ordered by it | This PRD, §8 | ⚠️ Not built; the Overview took another layout |
| SV-19 | Post-thrombolysis neuro and BP checks | This PRD, §7 | Built in the prototype (Scenario 5); over-target alert and the shared task list still missing |
| SV-20 | Every value's status against its target | This PRD, §6 | ⚠️ Partly: pieces in each screen, no shared set |

Design updates: DU-12, DU-13 and DU-15 are done; DU-09, DU-10, DU-14, DU-16 and DU-18 partly; DU-03, DU-06, DU-11, DU-17 and DU-21 not started; DU-19 done differently; DU-32 only inside a video consult.

## 3. Rules every surveillance screen follows

### CSU-001 — Honest values

Every value shows its source and age, or makes them one step away; a stale value says Stale (older than 3 × its expected interval, BR-08); a missing value is "--"; a value never looks live when it isn't. The rule is written once, in [patient-card.md](patient-card.md) (PC-090 to PC-092); each screen applies it. ⚠️ **Discrepancy:** the sample marks monitor numbers stale after 10 min; BR-08's rule gives 3 min (PC-OD-06 in [patient-card.md](patient-card.md)).

### CSU-002 — The same meaning looks the same everywhere

A limit, a high or low value, a severity and a stale value look the same on the Monitoring card, the monitor, the Timeline and Labs: a high limit orange, a low limit blue, from one shared source. The bedside device's alarm colors stay apart from Intercept's severities (MON-073).

## 4. A hospital's connection state (DU-06, DU-32, UX-06)

### CSU-010 — Three states per hospital

Each hospital's feed is **Live**, **Delayed** (data arrives slower than expected, or some streams stopped) or **Offline** (nothing arrives). The state is per hospital: when Alliance Community's link drops, its patients change and every other hospital's stay live (the simulator's "hospital feed down").

⚠️ **Assumption:** three states are enough, worded as the EMR tab already words a feed per hospital (Connected, "Some data is delayed", "Not available right now"; [patient-details-emr.md](patient-details-emr.md), "States"), so one hospital reads the same everywhere. [monitoring.md](monitoring.md) MON-051 has Hospital feed down and Offline, with no Delayed between them (CSU-OD-02).

### CSU-011 — Where it shows

- **Monitoring and Patients:** on the hospital's group heading, beside its name, only when it isn't Live: "Delayed · last update 2:14 AM" or "Offline since 2:06 AM". Its patients' values are marked Stale as they age (CSU-001).
- **A patient's page:** a line under the header, "Alliance Community's data is delayed · last update 2:14 AM".
- **The app header:** offline for Intercept itself (the user's own connection), per MON-051. ⚠️ **Gap:** its Online badge is fixed today.

### CSU-012 — Reduced cadence

When a hospital's link can carry only some data, vitals arrive less often and say so: "Vitals every 30 s · updated 12 s ago", as the video consult's low-bandwidth mode does today ([bedside-camera.md](bedside-camera.md), CAM-014). The same line shows on the patient's monitor and the Monitoring card, not only during a call. Example: Dale Reynolds at Alliance Community in Scenario 2's blizzard.

## 5. The possible-artifact marker (AL-12, DU-11)

### CSU-020 — Flagged, never hidden

A reading or an alarm the device marks as poor signal (motion on SpO₂, an ECG lead off, a poor pleth, a BP cuff error, a BiPAP mask leak) shows as usual with **Possible artifact** beside it and why: "Possible artifact · poor pleth signal". It's never dropped or silenced. An alert from it says so in its reason, and the clinician can still resolve it as "Artifact or false alarm" ([alert-maximized-modal.md](alert-maximized-modal.md), AMM-007).

⚠️ **Decision needed:** whether a possible-artifact reading counts toward the score and alerts while flagged (CSU-OD-03). Recommended: it counts, flagged, because suppressing it is what AL-12 rules out.

## 6. A value's status against its target (SV-20, DU-03)

### CSU-030 — One set of words

Every current value can carry one status, worked out by the backend from the patient's target or the protocol: **Within target**, **Below target**, **Above target**, **High**, **Low**, **Rising**, **Falling**, **Criterion met**. Each screen shows it the same way: the word in text beside the value (never color alone), and the limit colors of CSU-002.

Today each screen has its own: H, L and C on labs and the Timeline, ▲ and ▼ on the monitor, Met and Not met on sepsis criteria. They become this one set. ⚠️ **Decision needed:** whether the short marks (H, L, ▲) stay where space is tight, with the word for screen readers (CSU-OD-04).

## 7. Post-thrombolysis checks (SV-19, DU-21)

### CSU-040 — The schedule

After thrombolysis, the stroke protocol sets neuro checks and blood pressure every 15 min for 2 h, every 30 min for 6 h, then hourly to 24 h, with the blood pressure target (generally below 180/105, per the hospital's protocol). At each check the nurse also looks for the three signs of bleeding after thrombolysis: a new neuro change, headache or vomiting, and bleeding. Antithrombotics wait for the imaging at 24 h. The patient's page shows the schedule: each check **Due**, **Done** (with the values, the findings and who charted them) or **Overdue** (10 min past due), the next one first, the target beside the blood pressure, and the imaging still pending.

Example: Linda Shaw, Sidney Regional ED, tenecteplase at 3:31 AM, blood pressure 172/94 against "< 180/105".

The schedule shows under the pathway that started it, in the Pathway column of the patient's alert and of their page, and opens with it:

- **Its heading,** "Post-thrombolysis checks", with a badge, the first that applies: **Transferred**, **Check overdue**, **New finding**, **BP over target** or **Running**, and the source of its values.
- **Where it stands:** the latest blood pressure, large, with "Target < 180/105" under it, or "Over target · < 180/105" in red, and when it was taken ("Blood pressure · rechecked 3:57 AM" when a recheck is the latest); the NIHSS with its change from before thrombolysis ("▼ 3 from 9 before thrombolysis"); the heart rate; **Before antithrombotics:** "24 h CT head · Pending, due 3:31 AM. No antithrombotics until it's read", or "Done" with its result; the next check ("Next check · 4:31 AM", "Check 4"), or "Overdue · 4:31 AM" in red; what started it ("Tenecteplase 18 mg IV · 3:31 AM"), the intervals ("Every 15 min to 5:31 AM · every 30 min to 11:31 AM · hourly to 3:31 AM") and "Same checks on Sidney Regional's screen".
- **The checks, newest first:** the next one ahead (**Upcoming**) while none is open, then the open one (**Due** or **Overdue**), the latest done in full and the earlier ones on one line ("BP 184/100, over target → 172/94 · HR 108 · NIHSS 8", a finding's name added in red). A check in full shows the blood pressure against target, heart rate, NIHSS, the neuro note, the three findings (**Neuro change**, **Headache or vomiting**, **Bleeding**, each "None" or what was found, in red), its alert or nudge, its rechecks and "Charted by Ashley Brooks, RN". A check charted more than 10 min after its time says so: "Done 4:13 AM, 12 min late".

ℹ️ The intervals and the target live in the schedule's data, so the hospital's protocol replaces the typical values. Status glyphs, words and the nudge line are the DKA checklist's own (`dka-protocol.tsx`, `checkLook`, `CheckNudge`), so a check reads the same in every protocol.

ℹ️ The 24 h imaging comes from the schedule's data (the scan, when it's due, its result), so the hospital's protocol names its own scan.

⚠️ **Assumption:** the schedule stops listing checks when the patient leaves the hospital, and says "Left for Front Range Comprehensive Stroke Center at 4:38 AM", until CSU-OD-05 says who watches them after.

### CSU-041 — Where checks go

Each check is a bedside task ([bedside-tasks.md](bedside-tasks.md), BTK-020): the bedside nurse does it, the hub sees it. An overdue check nudges the nurse and alerts the hub ([bedside-tasks.md](bedside-tasks.md), BTK-023): the check reads "10 min overdue at 4:11 AM: nudged Ashley Brooks, RN and Mark Sullivan, MD", the hub gets a notice ("Neuro and BP check 10 min overdue", **Open checks**), and the activity log records it. The Care plan's Up next lists the open or next check ("Neuro and BP check 4").

A blood pressure at or over target is an alert, built. When a check is charted over target, the bedside nurse and the clinician responsible for the patient are alerted at once, the nurse first, as the one at the bedside (BR-14): the check reads "BP over target at 3:47 AM: alerted Ashley Brooks, RN and Mark Sullivan, MD", the hub gets a notice ("BP over target after thrombolysis", "Shaw's 03:47 check: 184/100, target under 180/105. Ashley Brooks, RN and Mark Sullivan, MD were alerted.", **Open checks**), and the activity log records it. The nurse treats it under the patient's orders (labetalol as needed) and rechecks (CSU-042).

⚠️ **Assumption:** a finding (a new neuro change, headache or vomiting, bleeding) alerts the same way, with the badge **New finding**, since any of them can mean bleeding in the brain. The panel shows it; no scenario charts one, so no notice is scripted. To confirm with the clinical lead (CSU-OD-08).

⚠️ **Gap:** the checks live in their own list, not in the shared bedside task list, which isn't built ([bedside-tasks.md](bedside-tasks.md), "BTK-020 — From an order or protocol").

ℹ️ The DKA protocol's hourly checks already work this way (done, due, overdue after 10 min, a nudge); the stroke schedule follows that pattern.

⚠️ **Decision needed:** who watches the checks once Linda is transferred, and whether the schedule moves with her (CSU-OD-05; [specialty-care-access.md](specialty-care-access.md), the post-thrombolysis assumption).

### CSU-042 — Rechecks after an over-target blood pressure

After treating a blood pressure over target, the nurse takes it again; each recheck shows under its check: "Rechecked 3:57 AM after labetalol 10 mg IV: 172/94, within target · Ashley Brooks, RN". The latest recheck is the patient's blood pressure now: the summary shows it ("Blood pressure · rechecked 3:57 AM") and the badge leaves **BP over target** once it's under. A recheck isn't a scheduled check: the schedule's times don't move.

Example: Linda Shaw, 3:47 AM check 184/100, alerted; labetalol 10 mg IV at 3:49 AM; rechecked 172/94 at 3:57 AM.

⚠️ **Assumption:** how often to recheck and when to escalate (a second dose, then nicardipine, per her orders) follow the hospital's protocol; the panel shows each recheck, and doesn't schedule them (CSU-OD-09).

## 8. The view by diagnosis (SV-18, SV-01, DU-19)

### CSU-050 — What's built instead

SV-18 asks for the same four panels for every diagnosis (vital signs, ventilator or BiPAP, actionable alarms, infusions), each ordering its values by diagnosis as first, next and conditional, a panel with nothing active saying so ("No active infusion"). The Overview took another layout: an AI summary, then clinical findings and cards ([patient-details-overview.md](patient-details-overview.md)). The Design Status counts DU-19 "Done differently".

⚠️ **Decision needed:** keep the Overview as built, or add the four panels (CSU-OD-01). Recommended: keep the Overview, and order its clinical findings by the patient's diagnosis (first, next, conditional), which gives SV-18's ordering without a second layout.

## 9. States

| State | What shows |
|---|---|
| Hospital Delayed | The group heading's "Delayed · last update …"; values turn Stale as they age |
| Hospital Offline | "Offline since …"; every value Stale; actions that need the hospital (call the bedside) say they can't reach it |
| Reduced cadence | "Vitals every 30 s · updated 12 s ago" on the monitor and the card |
| Parameter not reporting | "--" and an alert ([monitoring.md](monitoring.md) MON-051); e.g. Emily Carter's SpO₂ |
| Possible artifact | The value with "Possible artifact · {why}" |
| Check overdue | "Overdue" in words, with the time it was due |
| Blood pressure over target | "Over target · < 180/105" in red, in words too, the **BP over target** badge, and the check's alert line until a recheck or the next check is under |
| Finding at a check | The finding in red under its name ("Bleeding: Oozing at the IV site"), the **New finding** badge |
| Imaging pending | "24 h CT head · Pending, due 3:31 AM. No antithrombotics until it's read" |

## 10. Accessibility

- A hospital going Delayed or Offline is announced once, not on every update.
- Statuses are words, read with the value: "Blood pressure 172 over 94, within target".
- A check going overdue, a finding, or a blood pressure going over target is announced once ("Blood pressure 184 over 100, over target").
- Possible artifact is read after the value: "SpO₂ 82, possible artifact, poor pleth signal".

## 11. Acceptance criteria

| ID | Criterion | Today |
|---|---|---|
| CSU-AC-01 | When one hospital's feed stops, its group heading on Monitoring reads "Offline since {time}", its patients' values turn Stale, and every other hospital stays live (CSU-010, CSU-011) | ⚠️ Not built |
| CSU-AC-02 | A delayed hospital's patient page shows "{Hospital}'s data is delayed · last update {time}" (CSU-011) | ⚠️ Not built |
| CSU-AC-03 | At reduced cadence, the monitor and the Monitoring card show "Vitals every 30 s · updated n s ago", outside a video consult too (CSU-012) | ⚠️ Partly: during a video consult only |
| CSU-AC-04 | A poor-signal SpO₂ shows with "Possible artifact · poor pleth signal" and is never hidden (CSU-020) | ⚠️ Not built |
| CSU-AC-05 | A value with a target shows its status in words, the same on the card, the monitor, the Timeline and Labs (CSU-030) | ⚠️ Partly: different marks per screen |
| CSU-AC-06 | After tenecteplase, Linda Shaw's page lists her neuro and BP checks every 15 min, each Due, Done or Overdue 10 min past due, with "< 180/105" beside the blood pressure (CSU-040) | Built (story Alert panel › Stroke Checks; Scenario 5) |
| CSU-AC-07 | An overdue check nudges the bedside nurse and alerts the hub (CSU-041) | Built in the prototype: the nudge line, the hub's notice and the log (Scenario 5) |
| CSU-AC-09 | A check charted at 184/100 shows "Over target · < 180/105" in red and the **BP over target** badge, alerts the bedside nurse and the hub (the check's alert line, the hub's notice with **Open checks**, the log), and the badge clears once a recheck reads under target (CSU-041, CSU-042) | Built in the prototype (story Alert panel › Stroke Checks Over Target; Scenario 5, 03:47) |
| CSU-AC-10 | Each check in full shows Neuro change, Headache or vomiting and Bleeding, each "None" or the finding in red; a finding shows the **New finding** badge (CSU-040, CSU-041) | Built in the prototype: findings and badge; no scenario charts a finding |
| CSU-AC-11 | The schedule shows the 24 h imaging antithrombotics wait for, Pending with its due time, then Done with its result (CSU-040) | Built in the prototype: Pending (Linda leaves before 24 h) |
| CSU-AC-08 | No value ever shows 0 for missing, and a stale value always says Stale (CSU-001) | ⚠️ Partly: not on the Monitoring card or the monitor |

## 12. Open decisions

| ID | Question | Who | Recommendation |
|---|---|---|---|
| CSU-OD-01 | 🙋 The four panels by diagnosis (SV-18), or the Overview as built (DU-19 "Done differently") | Intercept clinical lead | Keep the Overview; order its findings by diagnosis (CSU-050) |
| CSU-OD-02 | 🙋 Whether Live / Delayed / Offline is enough, and how long without data makes a hospital Delayed or Offline | Clinical, Product | Delayed past 3 × the expected interval (BR-08's stale rule); Offline's threshold to set with the clinical lead |
| CSU-OD-03 | 🙋 Whether a possible-artifact reading counts toward the score and alerts | Clinical | It counts, flagged (CSU-020) |
| CSU-OD-04 | 🙋 Whether short marks (H, L, ▲) stay where space is tight | Design | Keep them, with the word for screen readers and in a tooltip |
| CSU-OD-05 | 🙋 Who watches post-thrombolysis checks after a transfer | Clinical | — |
| CSU-OD-06 | ⚠️ **Discrepancy:** stale after 10 min in the sample vs 3 min by BR-08 for monitor numbers | Clinical | Follows PC-OD-06 in [patient-card.md](patient-card.md) |
| CSU-OD-07 | 🙋 The `CSU-` prefix (`SV-` is Cowork's) | Team | Keep `CSU-` |
| CSU-OD-08 | 🙋 Whether a finding at a check (neuro change, headache or vomiting, bleeding) alerts the nurse and the hub as a blood pressure over target does | Intercept clinical lead | Yes, with **New finding** (CSU-041) |
| CSU-OD-09 | 🙋 Whether Intercept schedules the rechecks after an over-target blood pressure (every 10 min until under?) and escalates when they stay over | Clinical | Show rechecks as charted; the hospital's protocol sets their rhythm (CSU-042) |

ℹ️ Module-wide decisions already open elsewhere, not repeated here: the score and its name, severities, freshness intervals and trends ([patient-card.md](patient-card.md), PC-OD-02 to PC-OD-18); the panel's definition, reordering, the focus view and the parameter palette ([monitoring.md](monitoring.md), MON-OD-01 to MON-OD-13); the waveform set and device alarms (PMN-OD-02 to PMN-OD-04, PMC-OD-01 to PMC-OD-04).

## 13. Out of scope

| Experience | Where it belongs |
|---|---|
| Alerts, their lifecycle and the overflow | [alert-maximized-modal.md](alert-maximized-modal.md) |
| Sepsis screening and the bundle | [virtual-sepsis.md](virtual-sepsis.md), [patient-details-sepsis.md](patient-details-sepsis.md) |
| Bedside tasks and nudges | [care-coordination.md](care-coordination.md) |
| Which patients a clinician may see across hospitals | [monitoring.md](monitoring.md) MON-061, MON-OD-02 |
