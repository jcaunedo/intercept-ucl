---
requirements: [PD-05, PD-06]
status: proposed — confirm with Carlos (not yet in Trace Matrix v0.1)
---

<!--
Created: Nov 25, 2026
Created by: Julio Caunedo
Last updated: Dec 3, 2026
Latest update: Lab trends' last time range is now "Since admission" (was "Encounter"), and it's the range the chart opens on: the clinician's pick holds across patients and reloads until the day ends, then it's Since admission again (24h before a pick until now, kept with no reset). Why: plain words for the whole stay ("Encounter" also names a single clinical contact, glossary conflict #10); with 24h most tests had one result in range and read 0% in Relative change.
Recent updates: earlier on Dec 3, Lab trends lost its ten-test limit (it opens on every suggested test, the chart growing to fit the labels) and gained Reset to default view; the key lab tiles began to behave like the legend, Actual values draws one test, and the suggested tests combine the problems' tests with every test out of range.
Scope: The Labs tab of Patient details in Intercept Live (`LabsSection`, `LabTrends`): the Labs summary, the key labs, Lab trends, the results by panel (PD-040) and microbiology (PD-041). Moved out of PRD Patient details §7.
Purpose: One place for what the Labs tab shows and does, so its order, Lab trends and the results' rules aren't reopened, and the page PRD keeps only the page.
-->

# Patient details — Labs

**Location:** Patient details › **Labs**, the third tab (after Overview and Timeline; `?tab=labs` in a shared link). A key lab tile on the Overview opens it on that lab's trend.
**Audience:** Intensivists, APPs and Critical Care RNs
**Description:** The patient's laboratory picture: an AI summary of the labs, the key labs, how the picked tests moved over time, then every result by panel and the cultures, from the hospital's record, read only.
**Source:** `src/layouts/intercept-live/patient-details/sections/labs-section.tsx` (`LabsSection`), `sections/lab-trends.tsx` (`LabTrends`); the Labs summary and key lab tiles are the Overview's `PatientBriefBanner` and `KeyLabTile` (`patient-overview.tsx`); the data shapes (`PatientChart`, `ChartResult`, `ChartCulture`) are in `sections/chart-section.tsx`; rendered by `patient-details.tsx` (`sectionContent`, case `labs`); samples in `patient-details/sample-data/` (`sample-chart.ts`, `sample-labs-brief.ts`, `sample-lab-trends.ts`)
**Figma:** Intercept-Live "Labs" (`320:9153`)
**Status:** Draft — built in the prototype, pending clinical and product validation
**Last updated:** December 3, 2026

---

## Purpose

When a clinician opens a patient's labs, they want to know where the labs stand, how they moved and why, before reading the full table: is the lactate still climbing, did the creatinine turn, what's still pending, has the culture grown anything. The tab answers in that order, top to bottom: a short AI summary, the key labs, their trends against the reference range and the clinical events, then every result and culture.

ℹ️ Related specs: the page, its header, its tabs and their order are in [patient-details.md](patient-details.md) ("3.2 Regions"); the key lab tiles are the Overview's ([patient-details-overview.md](patient-details-overview.md), "PD-025 — Key labs snapshot"); the AI summary's rules are the Overview brief's ([patient-details-overview.md](patient-details-overview.md), "PD-024 — AI summary"); how times, freshness and missing data read is [patient-details.md](patient-details.md), "PD-120 — Freshness"; problems, history, allergies, home medications and imaging reports are the Chart tab's ([patient-details-chart.md](patient-details-chart.md)); the hospital's record itself is the EMR tab's ([patient-details-emr.md](patient-details-emr.md)).

## What the tab holds

Labs holds results and microbiology only; problems, history, allergies, home medications and imaging reports moved to their own **Chart** tab, after Labs ([patient-details-chart.md](patient-details-chart.md); the tab order is in [patient-details.md](patient-details.md), "3.2 Regions").


The Labs tab opens, top to bottom, on:

1. **Labs summary** (see "Labs summary").
2. **Key labs** (see "Key labs").
3. **Lab trends** (see "Lab trends").
4. **Results** (PD-040) and **Microbiology** (PD-041).

The order goes from the conclusion to the evidence: the summary says where the labs stand, the key labs and their trends show it, and the results and cultures are the full record to check it against.

## Where the results come from

Lab trends and the results carry no source label: the Labs summary names its sources and their age ("17 sources · 32 min ago"), each key lab tile and result its own time, and the page's banner says when the hospital's data is delayed. The system is named in the EMR tab ([patient-details-emr.md](patient-details-emr.md)).

No "EMR · n min ago" labels on Lab trends or the results.

Ranges come from the hospital's lab (Spec §7.11), never hard-coded. Everything on the tab is read only: the hospital's record is the source of truth.

The Timeline's Labs lanes are these results ([patient-details-timeline.md](patient-details-timeline.md), "PD-030 — One time axis"): a lane for every test with a numeric result, each result where Lab trends plots it, so the two tabs always show the same results with the same values and times.

The Labs tab and the Timeline read the same results; the Timeline no longer keeps lab values of its own.

## Labs summary

An AI summary of the labs alone: the Overview brief's banner ([patient-details-overview.md](patient-details-overview.md), "PD-024 — AI summary"), headed **Labs summary**, with how many sources it read and how fresh it is ("17 sources · 33 min ago").

- A click asks Ask Intercept Live what's behind it, about this patient ("Summarize what's behind the labs summary"). Clicked again while Ask Intercept Live is open about this patient, it closes the chat.
- **The answer is a conversation, not the tables again.** In short paragraphs, it says how the labs are behaving: the overall picture in one sentence (mostly steady, a mixed picture, moving the wrong way across the board, or moving in the right direction); what's moving away from its range, the biggest move first with its values, since when ("since yesterday morning") and whether it's a run ("its third fall in a row"), the next two in a phrase each and the rest by name only; what's coming back toward its range; what's out of range but holding, or has nothing to compare; what's in range, named when there are few; and what isn't final (pending, preliminary, corrected, cancelled with the lab's reason). Better and worse come only from each lab's own range, as the Change column; it never says what the labs mean. The same answer comes for "How are the labs doing?" and similar; a question that names a test still lists that test's values.
  ✅ **Resolved:** the labs summary's question gets a conversational summary of how the labs are behaving, not a list of the key labs' values.
- **×** hides it until a newer summary or another patient.
- It follows PD-024's rules: marked as AI, cites its sources, retrieves and summarizes only, and says so where data is thin. It never diagnoses.
- With no labs, there's no summary.

The Labs summary restates where the labs stand and how they moved, never what they mean (no diagnosis, PD-024); Sarah Miller's sample ends on her values, with no "Overall…" reading.

## Key labs

The Overview's lab tiles ([patient-details-overview.md](patient-details-overview.md), "PD-025 — Key labs snapshot") first, the same tiles in the same order, then the patient's other results: flagged ones first (critical, then high or low), then the rest in panel order. The key labs always show, and the other results fill the last row, at least one row of **six**; the Overview shows the same grid, with its findings after the key labs. A result with nothing in the window isn't a tile. Past six, **Show more (n)**, a link at the bottom left, opens the rest under the first row; **Show less** closes them. Each tile shows each lab's latest value, unit, flag, when it resulted, and how much it changed from the previous result ("▲ +0.5 · Was 2.2 at 2:43 AM"); a pending lab reads "Collected 7:23 AM".

On the Labs tab, ~~each tile is a toggle that puts its lab on Lab trends, and several can be on at once. The first tile on charts its lab alone, over the shortest range that holds two of its results; each tile turned on after it joins the chart. A tile that's on keeps its ring. The chart is in Actual values while the labs on share a unit, in Relative change once they don't. Turning a tile off takes its lab off; turning the last one off puts back what Lab trends showed before the first. Changing the tests or the mode by hand lets go of the tiles: they turn off and the chart stays as it is.~~ ✅ **Resolved:** each tile behaves like its lab in Lab trends' legend. A tile is on (`aria-pressed`; ~~its ring~~ no outline, only the legend and the chart show it) while its lab is on the chart. A click puts the lab on the chart or takes it off, as a click in the legend does: in Actual values, a lab in another unit charts in place of the others, which stay picked and muted in the legend. **Shift+click** compares: the lab joins the chart and the chart switches to Relative change. **Hold Shift and click tests to compare their trends** sits under the tiles, on the right of Show more's row. The page doesn't scroll: Lab trends sits right under the tiles. On the Overview, a tile opens the Labs tab with that lab alone, its tile on.

~~The key lab tiles are toggles, several at once, and turning the last one off restores the earlier chart.~~ The key lab tiles and the legend behave the same, Shift+click included, so a clinician learns one way to pick and compare tests. A lab Lab trends can't chart (no numeric result) stays a plain tile.

The tiles are shared with the Overview so the two never drift apart: a change to a tile is a change to PD-025.

Every tile has the same bottom line: the change from the result before it, in the flag's color when the lab is out of range, green on a green-tinted tile when it's back in range after a flagged result, grey when it was in range both times (PD-025) ("▼ −2 · Was 114 at 4:49 AM"), taken from the earlier results Lab trends holds when the result doesn't carry it; a lab with no earlier result says "No earlier result", and a pending one "Collected 7:23 AM".

Every lab tile shows the change line, so the tiles read the same; the extra tiles had none.

The Labs tab fills its first row with six tiles (the key labs, then the other results, flagged first), with Show more / Show less for the rest. The key labs alone were a hand-picked list per patient (four for some), which left the row half empty.

ℹ️ The key labs themselves are the record's list (`PatientRecord.labs`, set per patient in the sample data; the API's later). The Overview still shows only them.

## Lab trends

One card, 12px under the key labs' Show more row (12px under the tiles): the title **Lab trends** (18px bold) with the time range on the right; then the chart across its width, a low plot so the results below stay close, and the legend of every test 12px under it. ~~8px lower, the way to compare: **Hold Shift and click tests to compare their trends** (12px, Shift drawn as a key) while the chart shows actual values, **Back to actual values** (a 14px link) while it compares in relative change.~~ While it compares in relative change, **Reset to single test scale view** (a 14px medium link) follows the Shift hint under the key lab tiles, 8px after it; nothing is under the legend and the range is the card's only control. ✅ **Resolved:** the way back sits with the way to compare, under the tiles, not in the card. ✅ **Resolved:** it takes Figma's words, **Reset to single test scale view**: it takes the chart out of relative change, back to the tests' own units on one scale. ✅ **Resolved:** the hint **Hold Shift and click tests to compare their trends** (14px, Shift drawn as a key) moved under the key lab tiles, on the right of Show more's row, and shows in both modes, since Shift+click compares from a tile as from the legend. No Show test, mode switch or Expand.

Show test, the Actual values / Relative change switch and Expand are gone: every test is in the legend, Shift+click compares, and Reset to single test scale view returns.

The tests are a legend under the chart, as in shadcn's charts, not a list beside it (Figma `320:9153` drew a column on the right), and the plot is lower.

### The chart

The chart shows the picked tests in one of two modes:

| Mode | When | What it draws |
| --- | --- | --- |
| **Actual values** | One test: the latest picked | The unit's axis, the reference range as a shaded band, the patient's documented baseline as a dashed line |
| **Relative change** | Any mix of tests | The change from each test's first result in the range, ((value − first) / first) × 100, around a 0% line |

- The mode is the clinician's. ~~The chart opens in Actual values when the first pick shares a unit, in Relative change otherwise;~~ The chart opens on the suggested tests: in Relative change when there are two or more, whatever their units, so the default view shows them all; in Actual values when there's one. ✅ **Resolved:** the suggestion stays the default view now that Actual values draws one test. after that, a plain click on a test never switches it. **Shift+click** switches to Relative change; **Reset to single test scale view**, left of the time range, switches back.
- The legend's toggles are the selection. **Actual values** draws one test, and that test is the whole selection: the one the clinician picked last, by a click or a Shift+click. Clicking another test charts it in place of the one shown; clicking the one shown turns it off. So **Reset to single test scale view** keeps the last test they selected, and the others turn off. ~~It drew the picked tests that share its unit too.~~ ~~The other picked tests stay picked, muted in the legend, and are drawn in Relative change.~~ ✅ **Resolved:** one test, even beside a test in the same unit, and no test stays picked out of sight: one key lab tile is on in Actual values, and Shift+click compares the test on screen with the one clicked, never tests charted earlier. **Relative change** draws every picked test; turning one on there never turns another off.
- No "Selected, on another scale: …" line under the legend.
- **Reset to default view**, after Reset to single test scale view (a rule between the two when both show), puts back the suggested tests in their opening mode; the time range stays. It shows only when the chart is off its default view (other tests, or the other mode). ✅ **Resolved:** one click back to how the chart opened.
- The chart grows taller when its lines' end labels need it (20px each), so every label fits beside the plot; with few lines it keeps its usual height.
- The legend shows what's drawn: a drawn test's click unselects it, an unselected one's selects and charts it. **At least one test is always on:** clicking the only one switches the chart between its values and its change in percent (Actual values ↔ Relative change) instead of turning it off; a key lab tile does the same. With nothing suggested, the chart opens on the first test with a trend. ✅ **Resolved:** no empty chart, no "Select laboratory tests" state; the last test's click is the values / percent switch.
- ~~Up to ten picked at once, in Relative change.~~ Any number picked at once, in Relative change. ✅ **Resolved:** no limit; the chart grows taller so every line's end label fits.
- Clinical events always show on the chart, with no control to hide them.
- In Actual values, the reference range and the baseline always show too, with no control to hide them.
- Time range: **24h · 48h · 7d · 30d · Since admission** (from the hospital admission to now, the whole stay; ~~Encounter~~). ✅ **Resolved:** "Since admission", plain words for the stay, where "Encounter" could read as one contact with the patient. The range is the clinician's preference for the day: it opens on **Since admission**; the last one they pick holds for every patient, also after a reload, until the day ends, then it's Since admission again. ~~It opens on the last one they picked, for every patient, also after a reload; **24h** until they pick one, whatever the length of the stay.~~ ✅ **Resolved:** Since admission by default, the pick remembered and reset daily; with 24h most tests had one result in range and read 0% in Relative change. A range a key lab tile sets for its test is temporary and doesn't change the preference.

✅ **Resolved:** the range opens on 24h for every patient, ~~always~~ until the clinician picks another; their pick then holds as they move between patients and across sessions.
- Only resulted numeric values are points; pending, cancelled and qualitative results never are. A point's flag is the lab's own, never worked out by Intercept. Relative change never starts from zero (or a negative value): a test whose first result can't be measured from is left off and named under the chart ("Not shown: …").
- Hovering a point, or stepping through the results with the arrow keys, shows its value, unit and flag, when it was collected, its change from the previous result, its change from the start in Relative change, the reference range, and a correction's note.

The Reference range and Baseline chips are gone; the band and the dashed line are always drawn.

Actual values is always available: Reset to single test scale view charts the test picked last, and the legend never switches the mode; any other test clicked replaces what Actual values shows.

The notice "Relative change: these tests have different units or scales." and the caption "Relative change from the first available measurement… not clinical severity, treatment effectiveness, or clinical improvement." are gone.

### The tests

- A legend under the chart lists every test with a numeric result: first the ones the patient's problems suggest (septic shock: lactate, WBC, procalcitonin…), which the chart opens on, then the others in panel order, muted until picked. Each is a toggle: clicking it shows or hides its line. A shown test carries its line's color and dash; a hidden one is muted.
- The legend lists every test by default, the suggested ones first and on, the others muted.
- **Shift+click** on a test in the legend picks it and switches the chart to Relative change, so it's compared with tests in other units at once; on a test already picked, it just switches. A plain click works as before (in Actual values, a test in another unit is picked but not drawn). A key lab tile does the same on Shift+click and on a click. The hint under the key lab tiles says so, and each muted test's tooltip ("Shift+click to compare with the tests shown").
- A test opened from a key lab tile turns on in its place in the legend. No Back to the suggested tests: the key lab tiles and the legend's toggles set the chart.
- Back to the suggested tests is gone.
- Shift+click in the legend compares in Relative change.
- ~~Up to ten at once~~ Any number at once, each keeping its color and dash while shown, so color is never the only way to tell them apart. ~~At ten, the hidden tests can't be turned on ("Up to 10 tests at once").~~ Lines seven to ten reuse the chart's five colors with a dash they don't have in the first six; lines eleven to eighteen take the color and dash pairs left, so eighteen lines all differ, and past eighteen the styles start over. ⚠️ **Risk:** past eighteen tests two lines share a style; the legend's hover still picks one out.
- Hovering a shown test in the legend, or its line, highlights it.

The tests are toggles in a legend, every one of them, so the chart takes the card's full width.

### Expand

No Expand.

Expand is gone, with its separate charts and its table of results.

⚠️ **Discrepancy:** built in the prototype and not yet decided (PDL-OD-05):

- ~~The first pick is the three suggested tests, those with more than one result first; with no problem that suggests tests, the tests flagged now, furthest out of range first, under "Flagged now".~~ **The suggested tests combine two criteria:** the tests the patient's active problems call for (sepsis: lactate, WBC, procalcitonin…) and the tests out of range now. The chart opens on every suggested test, in this order: critical results, the problems' tests, then the other flagged results, furthest out of range first; ~~up to the chart's ten, the rest first in the legend,~~ then the other tests in the legend. ✅ **Resolved:** an out-of-range result is part of the suggested view whatever the problem list says, not only when no problem matches. ✅ **Resolved:** no cap, every suggested test opens. ⚠️ **Assumption:** the problem → tests table is proposed, for clinical review.
- ~~The range opens on **Encounter** for a stay of up to seven days, on **7d** for a longer one.~~ It opens on the clinician's last pick, **24h** before one (see "Time range" above).
- ~~Nothing picked: "Select laboratory tests to compare their trends over time."~~ (at least one test is always on) No numeric result at all: "No numeric results to chart yet."


A Results row puts its test on Lab trends and takes it off, in sync with the legend (see "PD-040 — Results", "Rows and Lab trends").

## Results

### PD-040 — Results

Every result from the hospital's record, grouped by panel (Chemistry, Hematology, Blood gases, Coagulation, Cardiac, Other), in one table so the columns line up across panels. Each panel sits under a compact band with its name (Chemistry, Hematology…), across the table. No "Results" heading over the table.

Each panel is named by a grid section, a compact band in the table; the larger panel titles stay gone.

#### Columns

| Column | What it shows |
|---|---|
| **Test** | The test's name, semibold, and on the right the hospital lab's reference range with its unit, muted ("0.5–2.0 mmol/L"; "Under 0.25 ng/mL"; "Negative") |
| **Result** | The latest value with its unit, and its flag in words on the right (High, Low, Critical), both in the flag's color; "Pending" or "No result in 24 h" without one |
| **Previous** | The result before it, and on the right when it was taken, muted ("45 min ago", "Yesterday, 6:28 AM", "Nov 22, 9:21 AM"); "--" without one |
| **Change** | A trend icon and the signed difference from the previous result ("+3", "−1.4", "0"); "—" with no previous result or a value that isn't a number |
| **Collected** | When the specimen was collected ("45 min ago", "Today, 7:12 AM", "Yesterday, 6:28 AM", "Nov 22, 9:21 AM") |
| **Status** | Final, Preliminary, Pending, Corrected (what was first reported in its details, on hover or focus) or Cancelled (why, the same way); "--" for no result in the window |

- A grid across the table's full width, with a rule between columns: Test 300px on a wide tab (30% of the table under 1024px, 40% under 768px), the other columns sharing the rest equally, the menu 44px. A 34px header row on a grey fill; rows 40px, 14px text.
- A value in range is medium weight; an abnormal one is semibold, and its Result cell takes the flag's tint, its value and flag word the flag's color, as the Overview lab tiles (High and Low apart). The flag is always a word, never color alone (PC-160).
- An abnormal result stands out: semibold, on its flag's tint.
- Each cell reads from the left; its second item (the range, the flag, the previous result's time) sits at its right edge. A corrected result says **Corrected** under Status, with "First reported 1.4" in its details.
- On a narrow tab, Previous hides first (under 960px), then Status (768px), Change (576px) and Collected (480px); the test, its range, the result and its flag never do. The range gives way (cut short) before the test's name.
- Ranges come from the hospital's lab (Spec §7.11), never hard-coded.
- Each row has its own time, in **Collected**; the panel heading is the panel's name alone.
- A result whose record carries no collection time shows when it resulted instead, in so many words ("Resulted 9:03 AM", smaller and muted, read "collection time not recorded"), never passed off as the collection time; with neither, "--". Nothing is made up: no value, collection time or range the record doesn't carry.
- The table is intercept.ds's lab results grid: Test (with its range), Result, Previous, Change, Collected and Status; the Range and Trend columns are gone. Figma's "…" column isn't shown (the table is read only).

#### Change

- A trend icon (up, down, or level for no change) and the signed amount, in the values' precision: "+1.9", "−1.4", "0"; "—" when there's no previous result, or when either value isn't a number (a qualitative result). Screen readers hear "Up 1.9, further out of range".
- The previous result and its time are their own column, **Previous**, so the amount has no details on hover.
- **The icon explains its color.** On hover or focus, a tooltip names what it means and gives the test's range: **Further out of range** ("Moved further from the reference range (135–145 mmol/L) since the previous result."), **Back in range**, **Toward range** (still out, but closer), **Within range** ("Inside the reference range (3.5–5.0 mmol/L) both times, so the change isn't flagged."), **No change**, or **Not rated** (no numeric range to compare with). Screen readers hear its name on the icon, and the full change in the cell.
  ✅ **Resolved:** each trend icon has a tooltip defining its color, so a reader never has to learn the colors.
- A rise or a fall alone is never called better or worse: only the icon takes a color, from the lab's own reference range, the clinical context the table has. **Green** when the value moved into or toward the range from outside it; the result's **flag color** when it moved further out; **muted** when it stayed in range or the range is in words ("Negative"). The amount stays in the text color.
- The change is a trend icon and the signed amount, green toward the range, the flag's color further out, muted otherwise; the previous result is its own column.
- ~~The trend shows only the arrow and the amount; the previous result, its time and the difference are in its details, on hover or focus.~~

#### Filters

**Abnormal tests only**, a small switch on the left, 24px under Lab trends and 16px over the tables, is the only filter. No search and no group chips: every panel is in the grid under its grid section, then the cultures. Turning it on or off keeps the page where it is, so the switch stays under the pointer even when the results get much shorter.

- **Abnormal tests only**, a switch, off when the tab opens: it keeps the results the lab flagged (H, L, Critical) and the cultures that grew an organism. Pending results and tests with no result in the window aren't abnormal. A panel left with nothing drops out. No count.
- Nothing left to show: "No abnormal results: everything resulted is within range." with **Show all results**, which turns the switch off.
- Abnormal tests only is the one filter, on the left; search and the group chips are gone, and every panel is named by its grid section.

#### Rows

- Results and Microbiology are **read only**: a row is never a button, never selected, and has no menu; nothing in the tables changes Lab trends. Tests reach Lab trends from its legend, Show test and the key lab tiles. Status's "Corrected" still shows what was first reported on hover or focus.
- The tables are read only; the row toggle, its swatch and selected fill, and the "…" menu are gone.

#### States

- States: Ordered, Collected, Pending, Preliminary, Resulted, Corrected (with the original kept), Cancelled.
- **Preliminary:** the lab reported a value it may still change (e.g. before a smear review). It shows like a final result (value, flag, previous, change; it counts for Abnormal tests only and Lab trends), with **Preliminary** under Status.
- **Cancelled:** the lab didn't run the test. Result and Status say **Cancelled**, Status gives the lab's reason on hover or focus ("Specimen hemolyzed. Redraw requested."), Change is "—", and Collected keeps the collection time. It isn't abnormal, isn't a lab tile and isn't counted as pending.
  ✅ **Resolved:** Preliminary and Cancelled join Final, Pending and Corrected in the Results' Status.
- A critical result is visually distinct and shows whether it was acknowledged in the hospital's system, when that is known.


⚠️ **Discrepancy:** the prototype has Pending ("Pending", its collection time under Collected), Resulted and Corrected ("Corrected · first reported 4.8"), plus a state the list above doesn't name: **No result in 24 h**, for a test with nothing in the window. Ordered and Collected aren't built (~~Ordered, Collected and Cancelled~~), and a critical result doesn't show whether the hospital acknowledged it (the record doesn't carry it yet).

ℹ️ Every sample result carries a collection time: blood gases and pending labs their own, the others 40 minutes before they resulted, the turnaround Lab trends' history uses. "Resulted …" under Collected is for a real record that lacks one.

## Microbiology

### PD-041 — Microbiology

Cultures with source, collection time and status (No growth to date, Preliminary, Final), organism and susceptibilities when final. Positive cultures in the last 72 hours are also listed in the Overview's key labs.

- In the prototype, each culture is a row: the specimen, its status, the latest report (the organism, the summary in words, and once final, each antibiotic's S, I or R, Resistant marked), and when it was collected and last updated. A culture can also be **Pending**.
- Microbiology stays its own table (its data and reporting differ from Results), right after the results, under the same Abnormal tests only switch, on the results' columns so the two read as one grid: **Specimen** under Test, the **Report** across Result, Previous and Change, **Collected** and **Status** under theirs; at a narrower width it drops the same columns the results do. The status is words (Pending, No growth to date, Preliminary, Final), as the results' Status, not a tag. The report is one plain paragraph: the organism, the summary, then the susceptibilities in words by result ("Susceptible to Vancomycin and Linezolid. Resistant to Oxacillin."). Rows aren't interactive.
- A culture's report reads as one paragraph, without tags or bold.
- Microbiology lines up with the results' columns, the Report where Result is, and its status is plain words.
- ⚠️ **Discrepancy:** positive cultures aren't added to the Overview's key labs in the prototype; the key labs come from the record's list.

## Acting on what's here

| ID | Tab | Today | Made actionable (proposed) | Status |
|---|---|---|---|---|
| PD-165 | **Labs** | Read-only tables | A Critical result has **Acknowledge** (who and when). A test opens its trend (its Timeline lane). A resistant organism offers **Review antibiotics** (Medications filtered to antibiotics, or an order recommendation) | ⚠️ Partly built: a test's trend |

A key lab tile and a Results row open their test's trend in Lab trends (see "Key labs" and "PD-040 — Results"); a test's own trend opens there, not on its Timeline lane. Acknowledge and Review antibiotics are still to build.

ℹ️ The rules every tab action follows (act where you read, every action reaches the app, by role) are in [patient-details.md](patient-details.md), "3.2.1 Tab review: what each tab lets the clinician do"; who may acknowledge a critical result is PD-OD-18 there.

## States

| State | What shows | What the clinician can do |
|---|---|---|
| No lab data in the record | The tab's empty state: "No labs yet", "Results and microbiology from the hospital's record will appear here." | Nothing |
| No results in the window | Results: "No results in the last 72 hours." | Read the cultures |
| No cultures | Microbiology: "No cultures in the last 72 hours." | Read the results |
| Everything in range | Abnormal tests only shows "No abnormal results: everything resulted is within range." | Read the table |
| Filters leave nothing | "No abnormal results: everything resulted is within range." with Show all results | Turn the switch off |
| Results feed delayed | Each result and tile shows its own time; the page's banner says the hospital's data is delayed ([patient-details.md](patient-details.md), "PD-122 — Page states") | Check pending labs before acting on a trend |
| No numeric result to chart | Lab trends: "No numeric results to chart yet." | Read the results |

## Accessibility

- Flags carry a letter or word and a screen-reader word ("H", read "High"); a susceptibility's letter reads as its word ("Resistant"). Color is never the only signal.
- The change reads in words: "Up 1.9, further out of range"; "No earlier result" for "—".
- Results rows are read only, never buttons. A collected time the record doesn't carry reads "Resulted 9:03 AM, collection time not recorded".
- Abnormal tests only is a switch named by its label.
- A key lab tile that opens its trend is a button named "{lab}, view trend".
- The Labs summary is named "AI labs summary"; while Ask Intercept Live is open about the patient, it reads "Close Ask Intercept Live".
- Lab trends: each test has a color and a dash; the chart is named by its tests and mode ("Lactate, WBC over time, relative change"); the left and right arrow keys step through its results (Home and End jump to the first and last) and Escape clears; each clinical event is a button named with its time; the count of tests on the chart is announced as it changes.
- ⚠️ **Gap (accessibility):** the page's rule is a table alternative for every chart, one keystroke away ([patient-details.md](patient-details.md), "18. Accessibility"); with Expand gone, Lab trends has none. The Results table below holds each test's latest and previous results, not the series. Decide where the series' table goes.
- The Shift hint is text with Shift marked as a key (`kbd`); Shift+click is also offered in each muted test's tooltip.
- The rest of the page's accessibility is in [patient-details.md](patient-details.md), "18. Accessibility".

## Acceptance Criteria

| ID | Criterion |
|---|---|
| PDL-AC-01 | The Labs tab shows, top to bottom: the Labs summary, the key labs, Lab trends, then Abnormal tests only over Results (each panel under its grid section) and Microbiology. |
| PDL-AC-02 | The key labs are the Overview's tiles, in the same order with the same values. |
| PDL-AC-03 | On the Labs tab, a key lab tile behaves like its test in Lab trends' legend: it's pressed while its lab is drawn, a click charts or removes it (in Actual values it replaces the test drawn), Shift+click compares in Relative change. On the Overview, a tile opens the Labs tab with that lab alone. The page doesn't scroll. A lab with no numeric result isn't clickable. |
| PDL-AC-04 | Clicking the Labs summary opens Ask Intercept Live about the patient; clicking it again while that chat is open closes it. Its × hides it until a newer summary. |
| PDL-AC-15 | The answer to "Summarize what's behind the labs summary" is paragraphs, not a list of values: the overall picture, the biggest moves away from range (at most three with values), what's improving, what's holding, what's in range and what isn't final; better or worse only by each lab's range, never a diagnosis. |
| PDL-AC-05 | Lab trends opens on its suggested tests (every one: critical results, the problems' tests, then the other flagged results), in Relative change with two or more and in Actual values with one; picking or hiding a test never changes the mode. Actual values draws one test, the whole selection: clicking another test charts it in its place. Relative change draws every picked test. Actual values shows the reference range and the baseline. Shift+click on a test in the legend picks it and switches to Relative change, beside the test shown. |
| PDL-AC-06 | Lab trends holds any number of tests, the chart tall enough for every line's end label; each keeps its color and dash while picked; clinical events always show; every test with a numeric result is a toggle in the legend under the chart, the suggested ones first and on, the others muted; |
| PDL-AC-07 | A pending or qualitative result is never a point on the chart; a test whose first result in the range is zero is named under the chart instead of drawn in Relative change. |
| PDL-AC-08 | No Expand, Show test or mode switch: the time range is the card's only control; Shift+click in the legend or on a key lab tile compares in Relative change, and Reset to single test scale view, after the Shift hint and shown only then, returns. |
| PDL-AC-09 | Abnormal tests only keeps flagged results and cultures with growth; a panel left empty drops out; when nothing's left, the table's place says so with Show all results. |
| PDL-AC-10 | Change shows a trend icon and "+1.9" / "−1.4" / "0" / "—"; its icon is green when the value moved into or toward its range, the flag's color when it moved further out, muted otherwise; a word range ("Negative") never colors it. Hovering or focusing the icon shows a tooltip naming what its color means (Further out of range, Back in range, Toward range, Within range, No change, Not rated) with the test's range. Previous shows the earlier result and when it was taken. |
| PDL-AC-11 | Lab trends and the results carry no source label; the Labs summary names its sources and their age. |
| PDL-AC-12 | The Results table's columns are Test (with its range), Result, Previous, Change, Collected and Status; a result without a recorded collection time shows "Resulted …", never a made-up collection time. |
| PDL-AC-13 | Results and Microbiology are read only: no row is a button or a menu, and nothing in them changes Lab trends. |
| PDL-AC-14 | Status reads Final, Preliminary, Pending, Corrected or Cancelled; a preliminary result shows its value like a final one; a cancelled test shows "Cancelled" in Result and Status, with the lab's reason on hover or focus, and is never counted as abnormal or pending. |
| PDL-AC-16 | In Actual values the chart draws one test, the latest picked, and it's the only one selected: only its key lab tile is on, even when another test shares its unit, and Shift+click compares it with the test clicked, never with tests charted earlier. |
| PDL-AC-17 | Lab trends always has at least one test on: clicking the only one, in the legend or on its key lab tile, keeps it on and switches the chart between Actual values and Relative change; the chart never shows an empty "Select laboratory tests" state while the patient has results. |
| PDL-AC-18 | "Reset to default view" shows only off the default view and puts back the suggested tests in their opening mode, keeping the range; with many tests on, the chart is tall enough that no end label is cut off or overlaps another. |
| PDL-AC-19 | Lab trends opens on Since admission (from the hospital admission to now); a range the clinician picks holds for every patient and after a reload the same day, and the next day it opens on Since admission again; a key lab tile's range never changes the pick. |

## Open Questions

| ID | Question |
|---|---|
| PDL-OD-01 | 🙋 Which tests each kind of problem suggests for Lab trends' first pick (proposed, for clinical review). |
| PDL-OD-02 | Ten at most. |
| PDL-OD-03 | 🙋 Where a test's baseline comes from (the patient's documented baseline, an outpatient value, the admission value). |
| PDL-OD-04 | 🙋 Which clinical events belong on a lab chart. |
| PDL-OD-05 | 🙋 Whether the prototype's Lab trends details become rules: three tests at first (or the flagged ones) and the picker's counts. The range (24h, then the clinician's last pick) is decided. |
| PDL-OD-06 | 🙋 Whether positive cultures join the key labs automatically (PD-041). A result row doesn't offer its trend: the tables are read only. |

## Out of scope

- The page's header, tabs, panels, page states and audit: [patient-details.md](patient-details.md).
- Lab values on the shared time axis (the Labs lane group, glucose): the Timeline ([patient-details.md](patient-details.md), "6. Timeline").
- Problems, history, allergies, home medications and imaging reports: [patient-details-chart.md](patient-details-chart.md).
- What Intercept receives from the hospital's record and how fresh each feed is: [patient-details-emr.md](patient-details-emr.md).
- Ordering labs: Order Entry, through the header's Create menu ([patient-details.md](patient-details.md), "PD-014 — Header actions").
