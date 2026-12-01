---
requirements: [PD-05, PD-06]
status: proposed — confirm with Carlos (not yet in Trace Matrix v0.1)
---

<!--
Created: Nov 25, 2026
Created by: Julio Caunedo
Last updated: Nov 30, 2026
Latest update: Lab trends lost Show test, the Actual values / Relative change switch, Expand, Back to the suggested tests and the "Selected, on another scale" line: the time range (now with 30d) is the card's only control, Shift+click in the legend compares in Relative change (a 14px hint under the legend says so, Shift drawn as a key), and Back to actual values returns. Microbiology now lines up with the results' columns (the Report where Result is) and its status is plain words. Why: a simpler card, every test already in the legend (Intercept-Live `359:12541`), and the two tables read as one.
Recent updates: earlier on Nov 30 the legend started listing every test (the suggested ones on), Shift+click started comparing, abnormal results turned semibold on their flag's tint, and Abnormal tests only started keeping the scroll position; before that, the results took `359:12541`'s layout (Abnormal tests only alone, every panel under a grid section).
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
**Last updated:** November 30, 2026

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

~~Each card on the Labs tab names its source **EMR** ("EMR · 12 min ago"), as the tab does, whatever the hospital's system, so every site's page reads the same.~~ Lab trends and the results carry no source label: the Labs summary names its sources and their age ("17 sources · 32 min ago"), each key lab tile and result its own time, and the page's banner says when the hospital's data is delayed. The system is named in the EMR tab ([patient-details-emr.md](patient-details-emr.md)).

✅ **Resolved:** no "EMR · n min ago" labels on Lab trends or the results.

Ranges come from the hospital's lab (Spec §7.11), never hard-coded. Everything on the tab is read only: the hospital's record is the source of truth.

The Timeline's Labs lanes are these results ([patient-details-timeline.md](patient-details-timeline.md), "PD-030 — One time axis"): a lane for every test with a numeric result, each result where Lab trends plots it, so the two tabs always show the same results with the same values and times.

✅ **Resolved:** the Labs tab and the Timeline read the same results; the Timeline no longer keeps lab values of its own.

## Labs summary

An AI summary of the labs alone: the Overview brief's banner ([patient-details-overview.md](patient-details-overview.md), "PD-024 — AI summary"), headed **Labs summary**, with how many sources it read and how fresh it is ("17 sources · 33 min ago").

- A click asks Ask Intercept Live what's behind it, about this patient. Clicked again while Ask Intercept Live is open about this patient, it closes the chat.
- **×** hides it until a newer summary or another patient.
- It follows PD-024's rules: marked as AI, cites its sources, retrieves and summarizes only, and says so where data is thin. It never diagnoses.
- With no labs, there's no summary.

The Labs summary restates where the labs stand and how they moved, never what they mean (no diagnosis, PD-024); Sarah Miller's sample ends on her values, with no "Overall…" reading.

## Key labs

The Overview's lab tiles ([patient-details-overview.md](patient-details-overview.md), "PD-025 — Key labs snapshot") first, the same tiles in the same order, then the patient's other results: flagged ones first (critical, then high or low), then the rest in panel order. The key labs always show, and the other results fill the last row, at least one row of **six**; the Overview shows the same grid, with its findings after the key labs. A result with nothing in the window isn't a tile. Past six, **Show more (n)**, a link at the bottom left, opens the rest under the first row; **Show less** closes them. Each tile shows each lab's latest value, unit, flag, when it resulted, and how much it changed from the previous result ("▲ +0.5 · Was 2.2 at 2:43 AM"); a pending lab reads "Collected 7:23 AM".

On the Labs tab, each tile is a toggle that puts its lab on Lab trends, and several can be on at once. The first tile on charts its lab alone, over the shortest range that holds two of its results; each tile turned on after it joins the chart. A tile that's on keeps its ring. The chart is in Actual values while the labs on share a unit, in Relative change once they don't. Turning a tile off takes its lab off; turning the last one off puts back what Lab trends showed before the first. Changing the tests or the mode by hand lets go of the tiles: they turn off and the chart stays as it is. The page doesn't scroll: Lab trends sits right under the tiles. On the Overview, a tile opens the Labs tab with that lab alone, its tile on.

✅ **Resolved:** the key lab tiles are toggles, several at once, and turning the last one off restores the earlier chart. A lab Lab trends can't chart (no numeric result) stays a plain tile.

The tiles are shared with the Overview so the two never drift apart: a change to a tile is a change to PD-025.

Every tile has the same bottom line: the change from the result before it, in the flag's color when the lab is out of range, green on a green-tinted tile when it's back in range after a flagged result, grey when it was in range both times (PD-025) ("▼ −2 · Was 114 at 4:49 AM"), taken from the earlier results Lab trends holds when the result doesn't carry it; a lab with no earlier result says "No earlier result", and a pending one "Collected 7:23 AM".

✅ **Resolved:** every lab tile shows the change line, so the tiles read the same; the extra tiles had none.

✅ **Resolved:** the Labs tab fills its first row with six tiles (the key labs, then the other results, flagged first), with Show more / Show less for the rest. The key labs alone were a hand-picked list per patient (four for some), which left the row half empty.

ℹ️ The key labs themselves are the record's list (`PatientRecord.labs`, set per patient in the sample data; the API's later). The Overview still shows only them.

## Lab trends

~~The Actual values / Relative change switch, the time range and **Expand** above the card, as the Timeline's time window sits above its chart, with the same distance from the key labs above it and from the card below it as every filter bar on Intercept Live's pages has from what it filters. Then one card: the heading **Lab trends** and its source, the chart across its width, a low plot so the results below stay close, and under it the legend of tests that drives it.~~ ~~One card, 16px under the key labs: the title **Lab trends** (18px bold) with its controls on the right, in this order: **Show test**, the Actual values / Relative change switch, then the time range and **Expand**; then the chart across its width, a low plot so the results below stay close, and under it the legend of tests that drives it, 16px apart. On a narrow tab the controls wrap under the title.~~ One card, 16px under the key labs: the title **Lab trends** (18px bold) with the time range on the right; then the chart across its width, a low plot so the results below stay close, the legend of every test 16px under it, and 8px lower the way to compare: **Hold Shift and click tests to compare their trends** (12px, Shift drawn as a key) while the chart shows actual values, **Back to actual values** (a 14px link) while it compares in relative change. No Show test, mode switch or Expand.

~~✅ **Resolved:** the switch between Actual values and Relative change sits above the card, and the heading inside it.~~
~~✅ **Resolved:** Lab trends' controls are inside its card, on the title's row, Show test first.~~
✅ **Resolved:** Show test, the Actual values / Relative change switch and Expand are gone: every test is in the legend, Shift+click compares, and Back to actual values returns.

✅ **Resolved:** the tests are a legend under the chart, as in shadcn's charts, not a list beside it (Figma `320:9153` drew a column on the right), and the plot is lower.

### The chart

The chart shows the picked tests in one of two modes:

| Mode | When | What it draws |
| --- | --- | --- |
| **Actual values** | The picked tests share a unit and scale | The unit's axis, the reference range as a shaded band, the patient's documented baseline as a dashed line |
| **Relative change** | Any mix of tests | The change from each test's first result in the range, ((value − first) / first) × 100, around a 0% line |

- The mode is the clinician's. The chart opens in Actual values when the first pick shares a unit, in Relative change otherwise; after that, a plain click on a test never switches it. **Shift+click** switches to Relative change; **Back to actual values**, under the legend, switches back. ~~No caption sits under the chart.~~
- ~~Choosing **Actual values** while the chart holds tests with different units keeps the first one, and any that share its unit; the others are hidden.~~
- The checkboxes (and the legend's toggles) are the selection, whatever the mode: checking a test never unchecks another. **Actual values** draws one unit: the latest test picked (the first, if the latest was turned off) and the checked tests that share its unit. The other checked tests stay checked, ~~are named under the chart, centered under the legend ("Selected, on another scale: Procalcitonin (ng/mL), Creatinine (mg/dL). Relative change shows them all."; a test in the same unit can be on another scale, as creatinine beside glucose),~~ muted in the legend (its tooltip: "On another scale: click to chart it, Shift+click to compare"; a test in the same unit can be on another scale, as creatinine beside glucose), and are drawn in **Relative change**, which draws every checked test.
- ✅ **Resolved:** no "Selected, on another scale: …" line under the legend.
- The legend shows what's drawn: in Actual values, a selected test that isn't drawn is muted like an unselected one, and clicking it charts it in place of the others (it becomes the latest pick) instead of unselecting it. A drawn test's click unselects it, an unselected one's selects and charts it.
- ✅ **Resolved:** in Actual values the legend mutes the selected tests it doesn't draw, and clicking one charts it.
- ~~In Actual values, clicking a hidden test that shares the unit adds it; one with another unit takes the chart alone.~~ Up to ten checked at once, any mix.
- ✅ **Resolved:** checkboxes behave as checkboxes in Actual values too; the chart draws the latest pick's unit, the rest stay checked.
- ~~The tests Actual values hides for their unit (when it's chosen, or when a test with another unit takes the chart) stay picked. Choosing **Relative change** shows every picked test at once again, each in the color it had (a color another test took meanwhile gives way to a free one), up to ten. Turning a test off in the legend unpicks it; a key lab tile's view, and Back to the suggested tests, start from their own picks.~~
- ~~✅ **Resolved:** Relative change shows all the picked tests at the same time, the ones Actual values hid included; before, switching back showed only the tests left in Actual values.~~
- Clinical events always show on the chart, with no control to hide them.
- In Actual values, the reference range and the baseline always show too, with no control to hide them.
- Time range: **24h · 48h · 7d · 30d · Encounter**.
- Only resulted numeric values are points; pending, cancelled and qualitative results never are. A point's flag is the lab's own, never worked out by Intercept. Relative change never starts from zero (or a negative value): a test whose first result can't be measured from is left off and named under the chart ("Not shown: …").
- Hovering a point, or stepping through the results with the arrow keys, shows its value, unit and flag, when it was collected, its change from the previous result, its change from the start in Relative change, the reference range, and a correction's note.

✅ **Resolved:** the Reference range and Baseline chips are gone; the band and the dashed line are always drawn.

✅ **Resolved:** Actual values is always available: choosing it keeps the first test, and the legend never switches the mode; a test with another unit replaces what Actual values shows.

✅ **Resolved:** the notice "Relative change: these tests have different units or scales." and the caption "Relative change from the first available measurement… not clinical severity, treatment effectiveness, or clinical improvement." are gone.

### The tests

- ~~A legend under the chart lists the tests the patient's problems suggest (septic shock: lactate, WBC, procalcitonin…).~~ A legend under the chart lists every test with a numeric result: first the ones the patient's problems suggest (septic shock: lactate, WBC, procalcitonin…), which the chart opens on, then the others in panel order, muted until picked. Each is a toggle: clicking it shows or hides its line. A shown test carries its line's color and dash; a hidden one is muted.
- ~~~~**Add test**, at the end of the legend, opens every test by panel, with search, in a popover.~~ **Show test** is a dropdown button on the card's title row, before the Actual values / Relative change switch (an outline button with lucide `flask-conical` and a chevron); it opens every test by group, with search, under it. ~~A test picked there, or opened from a key lab tile, joins the legend after the suggested ones.~~ A test picked there, or opened from a key lab tile, turns on in its place in the legend. **Back to the suggested tests**, at the end of the legend, shows the first pick again ~~and takes the added tests out of the legend~~ and turns the others off; every test stays listed.~~
- ✅ **Resolved:** the legend lists every test by default, the suggested ones first and on, the others muted.
- **Shift+click** on a test in the legend picks it and switches the chart to Relative change, so it's compared with tests in other units at once; on a test already picked, it just switches. A plain click works as before (in Actual values, a test in another unit is picked but not drawn). The hint under the legend says so in Actual values, and each muted test's tooltip ("Shift+click to compare with the tests shown").
- A test opened from a key lab tile turns on in its place in the legend. No Back to the suggested tests: the key lab tiles and the legend's toggles set the chart.
- ✅ **Resolved:** Back to the suggested tests is gone.
- ✅ **Resolved:** Shift+click in the legend compares in Relative change.
- ~~✅ **Resolved:** Show test left the legend for a dropdown button beside the mode switch, with the chart's other controls.~~
- ~~✅ **Resolved:** the button reads **Show test**, not "Add test": it shows a test's line on the chart, which is what the action does.~~
- ~~Up to six at once,~~ Up to ten at once, each keeping its color and dash while shown, so color is never the only way to tell them apart. At ten, the hidden tests can't be turned on ("Up to 10 tests at once"). Lines seven to ten reuse the chart's five colors with a dash they don't have in the first six.
- Hovering a shown test in the legend, or its line, highlights it.

✅ **Resolved:** the tests are toggles in a legend, ~~with Show test for the rest,~~ every one of them, so the chart takes the card's full width.

### Expand

~~**Expand** opens a larger view with the same tests, range, mode and legend, and adds separate aligned charts (one per test, in Actual values) and every result in a table (Collected, Test, Result, Change, Resulted), newest first.~~ No Expand.

✅ **Resolved:** Expand is gone, with its separate charts and its table of results.

⚠️ **Discrepancy:** built in the prototype and not yet decided (PDL-OD-05):

- The first pick is the three suggested tests, those with more than one result first; with no problem that suggests tests, the tests flagged now, furthest out of range first, under "Flagged now".
- The range opens on **Encounter** for a stay of up to seven days, on **7d** for a longer one.
- ~~Show test's list says how many are on the chart ("3 of 8 selected": of the tests in the list; past ten tests, "3 of 14 selected · 10 max"); at ten selected, the rest are disabled.~~
- ~~✅ **Resolved:** the count is out of the tests in the list, not the limit; "3 of 10" read as ten tests. Each row says how many results it has in the range ("2 in range", "None in range") or that it's pending.~~
- ~~Show test's list is in groups: the suggested tests first, then one per panel (Chemistry, Hematology…), each with its title in line with the rows' checkboxes and a rule above it. Each group has **Show all**, which puts its tests on the chart at once, in order, up to ten; in Actual values, those with another unit stay picked for Relative change instead of being drawn. The list's count line then says what happened ("2 shown · 1 with another unit in Relative change · 10 at most"). Show all is off once the group's tests are all on the chart, or the chart is full.~~
- ~~✅ **Resolved:** each group in Show test has Show all, a rule between groups, and its title aligned with the checkboxes.~~
- ~~✅ **Resolved:** the groups' button reads **Show all**, matching Show test.~~
- Nothing picked: "Select laboratory tests to compare their trends over time." No numeric result at all: "No numeric results to chart yet."

~~⚠️ **Gap:** a result row can't open its trend yet. Lab trends can take a test from the Results table ("View trend", adding it to the chart and saying "Lactate added", or "10 at most: remove one to add Lactate"), but no row offers it (PD-165).~~

✅ **Resolved:** a Results row puts its test on Lab trends and takes it off, in sync with the legend (see "PD-040 — Results", "Rows and Lab trends").

## Results

### PD-040 — Results

Every result from the hospital's record, grouped by panel (Chemistry, Hematology, Blood gases, Coagulation, Cardiac, Other), in one table so the columns line up across panels. ~~Each panel is a row group headed by its name.~~ ~~The panels follow one another with no group titles: the group chips over the table name them.~~ Each panel sits under a compact band with its name (Chemistry, Hematology…), across the table. No "Results" heading over the table.

✅ **Resolved:** each panel is named by a grid section, a compact band in the table; the larger panel titles stay gone.

#### Columns

| Column | What it shows |
|---|---|
| **Test** | The test's name, semibold, and on the right the hospital lab's reference range with its unit, muted ("0.5–2.0 mmol/L"; "Under 0.25 ng/mL"; "Negative") |
| **Result** | The latest value with its unit, and its flag in words on the right (High, Low, Critical), both in the flag's color; "Pending" or "No result in 24 h" without one |
| **Previous** | The result before it, and on the right when it was taken, muted ("45 min ago", "Yesterday, 6:28 AM", "Nov 22, 9:21 AM"); "--" without one |
| **Change** | A trend icon and the signed difference from the previous result ("+3", "−1.4", "0"); "—" with no previous result or a value that isn't a number |
| **Collected** | When the specimen was collected ("45 min ago", "Today, 7:12 AM", "Yesterday, 6:28 AM", "Nov 22, 9:21 AM") |
| **Status** | Final, Pending or Corrected (what was first reported in its details, on hover or focus); "--" for no result in the window |

- ~~The columns spread across the table's full width; the result is the visual anchor: its value 16px, right-aligned in its own slot so values line up down the column, then the unit and the flag, each in a slot of its own.~~ A grid across the table's full width, with a rule between columns: Test 300px on a wide tab (30% of the table under 1024px, 40% under 768px), the other columns sharing the rest equally, the menu 44px. A 34px header row on a grey fill; rows 40px, 14px text.
- ~~An abnormal value is semibold in its flag's color, and its flag sits on the flag's tint, in the Overview lab tiles' colors (High and Low apart). A normal value is medium weight, neutral. Flags use words and glyphs ("H", "L", "Critical"), not color alone (PC-160).~~ ~~A value is medium weight; an abnormal one and its flag word take the flag's color, the Overview lab tiles' colors (High and Low apart).~~ A value in range is medium weight; an abnormal one is semibold, and its Result cell takes the flag's tint, its value and flag word the flag's color, as the Overview lab tiles (High and Low apart). The flag is always a word, never color alone (PC-160).
- ✅ **Resolved:** an abnormal result stands out: semibold, on its flag's tint.
- ~~Numeric columns are right-aligned where they compare (Result's value, Trend, Collected); Test and Range read left-aligned. Rows are 40px; a corrected result adds a line ("Corrected · first reported 1.4").~~ Each cell reads from the left; its second item (the range, the flag, the previous result's time) sits at its right edge. A corrected result says **Corrected** under Status, with "First reported 1.4" in its details.
- ~~On a narrow tab, Range hides first, then Collected, then Trend; the result and its flag never do.~~ On a narrow tab, Previous hides first (under 960px), then Status (768px), Change (576px) and Collected (480px); the test, its range, the result and its flag never do. The range gives way (cut short) before the test's name.
- Ranges come from the hospital's lab (Spec §7.11), never hard-coded.
- ~~The result time is the panel's: its heading says when most of its results came back ("Chemistry · Resulted 10:06 AM"), and a result names its own time under its value only when it differs (a repeat lactate, a corrected value). No per-row Resulted column.~~ Each row has its own time, in **Collected**; the panel heading is the panel's name alone.
- A result whose record carries no collection time shows when it resulted instead, in so many words ("Resulted 9:03 AM", smaller and muted, read "collection time not recorded"), never passed off as the collection time; with neither, "--". Nothing is made up: no value, collection time or range the record doesn't carry.
- ~~✅ **Resolved:** the table's columns are Test, Result, Range, Trend and Collected, across the full width, the result the anchor; Change is now **Trend**.~~
- ✅ **Resolved:** the table is intercept.ds's lab results grid: Test (with its range), Result, Previous, Change, Collected and Status; the Range and Trend columns are gone. Figma's "…" column isn't shown (the table is read only).

#### Change

- ~~The default is the arrow and the amount, in the values' precision: "↑ 1.9", "↓ 1.4", "→ 0"; "—" when there's no previous result, or when either value isn't a number (a qualitative result).~~ A trend icon (up, down, or level for no change) and the signed amount, in the values' precision: "+1.9", "−1.4", "0"; "—" when there's no previous result, or when either value isn't a number (a qualitative result). Screen readers hear "Up 1.9, further out of range".
- ~~On hover or keyboard focus (each trend is a tab stop), its details: the previous result with its unit and flag ("Previous: 13.9 K/µL (H)"), its time, and the difference with its unit ("Change: +3.3 K/µL").~~ The previous result and its time are their own column, **Previous**, so there are no details on hover.
- ~~A rise or a fall is never called better or worse. The trend takes the flag's color, semibold, only when the value moved further outside the lab's own reference range, the clinical context the table has; otherwise it's muted, back toward the range included. A range in words ("Negative") never colors it.~~ A rise or a fall alone is never called better or worse: only the icon takes a color, from the lab's own reference range, the clinical context the table has. **Green** when the value moved into or toward the range from outside it; the result's **flag color** when it moved further out; **muted** when it stayed in range or the range is in words ("Negative"). The amount stays in the text color.
- ✅ **Resolved:** the change is a trend icon and the signed amount, green toward the range, the flag's color further out, muted otherwise; the previous result is its own column.
- ~~The previous value is shown as the **change**: its direction, the difference and what it was, "▲ +1.9 from 2.2 · Yesterday 10:21 AM" (a time today, "Yesterday" and a time, else the date). The arrow and difference take the flag's color only when the value moved further out of its range (worse); back toward the range, or within it, they stay muted. Screen readers hear "Up 1.9, further out of range". A range in words ("Negative") never marks a change as worse.~~
- ✅ **Resolved:** the trend shows only the arrow and the amount; the previous result, its time and the difference are in its details, on hover or focus.

#### Filters

~~One filter bar over Results and Microbiology, 32px under Lab trends and 16px over the tables:~~ **Abnormal tests only**, a small switch on the left, 24px under Lab trends and 16px over the tables, is the only filter. No search and no group chips: every panel is in the grid under its grid section, then the cultures. Turning it on or off keeps the page where it is, so the switch stays under the pointer even when the results get much shorter.

- ~~**Search** first, a magnifier that opens as it's focused: it narrows the results by test name and the cultures by specimen or organism, within the chip and switch picked. A panel with no match drops out.~~
- ~~Then a chip per group, one at a time: **All** (when the tab opens), each panel the patient has (Chemistry, Hematology, Blood gases, Coagulation…), then **Microbiology** when there are cultures. All shows every panel, then the cultures; a panel shows its results only; Microbiology the cultures only. Picking the chip that's on goes back to All.~~
- ~~On the right,~~ **Abnormal tests only**, a switch, off when the tab opens: it keeps the results the lab flagged (H, L, Critical) and the cultures that grew an organism. Pending results and tests with no result in the window aren't abnormal. A panel left with nothing drops out. No count.
- ~~Nothing left to show: "No abnormal results in Hematology." (or "No abnormal results: everything resulted is within range.", or "No cultures have grown an organism.") with **Show all results**, which turns the switch off; with a search, "Nothing matches “sodi” in Chemistry." with **Clear search**.~~ Nothing left to show: "No abnormal results: everything resulted is within range." with **Show all results**, which turns the switch off.
- ~~✅ **Resolved:** search, group chips (Microbiology among them) and an Abnormal tests only switch replace All / Abnormal (n), the group select and the critical / pending line.~~
- ✅ **Resolved:** Abnormal tests only is the one filter, on the left; search and the group chips are gone, and every panel is named by its grid section.
- ~~Over the table: **All** / **Abnormal (n)**, a segmented control, All when the tab opens; then a **test group** select (**All groups**, then each panel the patient has), shown when there's more than one panel; on the right, how many results are critical and pending ("1 critical · 1 pending"), or "All results in range".~~
- ~~**Abnormal** shows the results the lab flagged (H, L, Critical), and its count is exactly those rows, in the group picked. Pending results and tests with no result in the window aren't abnormal: they're under All, and the pending count says how many are waiting. A panel left with nothing drops out.~~
- ~~Nothing left to show: "No abnormal results in Hematology." (or "No abnormal results: everything resulted is within range."), with **Show all results**, which goes back to All.~~
- ~~Over the table, how many results are abnormal, critical and pending ("15 abnormal · 1 critical · 1 pending"; "All results in range" when none is flagged), and an **Abnormal only** toggle that leaves out the results within range. Pending results and those with no result in the window stay, since they aren't known to be normal; a panel left with nothing drops out. Off when the tab opens.~~
- ~~✅ **Resolved:** All / Abnormal (n) replaces the Abnormal only toggle, Abnormal keeps flagged results only so its count matches its rows, and a test group filter narrows the table to one panel.~~

#### Rows

- Results and Microbiology are **read only**: a row is never a button, never selected, and has no menu; nothing in the tables changes Lab trends. Tests reach Lab trends from its legend, Show test and the key lab tiles. Status's "Corrected" still shows what was first reported on hover or focus.
- ✅ **Resolved:** the tables are read only; the row toggle, its swatch and selected fill, and the "…" menu are gone.
- ~~A row whose test has a numeric result is a toggle for that test on Lab trends, and does what clicking the test in Lab trends' legend does (one element, one behavior): a test the chart draws comes off; a test selected on another scale (Actual values) is charted in place of the others; any other test joins the chart. Lab trends' rules hold: up to ten tests, the mode never changes on its own, and a change by hand lets go of the key lab tiles.~~
- ~~The table and the chart stay in sync both ways: a row is selected (Table's selected fill, its line's color and dash before the name) while Lab trends draws its test, whether it got there from the row, the legend, Show test or a key lab tile; a test selected on another scale shows a muted swatch. On hover, an addable row shows a faint swatch and the row's fill.~~
- ~~A row never leaves the Labs tab, and nothing scrolls. With ten tests on the chart, a row not on it can't be added ("Up to 10 tests at once").~~
- ~~Rows with no numeric result (pending with no earlier result, qualitative results) are plain rows.~~
- ~~Each row ends with a **…** menu: **Show on Lab trends** (or **Hide from Lab trends**, or **Chart on Lab trends** for a test selected on another scale), the row's toggle reachable from the menu, unavailable when the row can't be added; then **Copy result**, which copies the result as one line ("Lactate 4.1 mmol/L (High), range 0.5–2.0 mmol/L, collected Today, 7:12 AM") and says so ("Lactate result copied"). Rows with no numeric result have Copy result only.~~
- ~~✅ **Resolved:** every Results row has a "…" menu with the Lab trends toggle and Copy result.~~
- ~~✅ **Resolved:** a Results row toggles its test on Lab trends and the rows show the chart's selection; this closes the "result row opens its trend" part of PD-165 and PDL-OD-06.~~

#### States

- States: Ordered, Collected, Pending, Resulted, Corrected (with the original kept), Cancelled.
- A critical result is visually distinct and shows whether it was acknowledged in the hospital's system, when that is known.

~~⚠️ **Discrepancy:** on a narrow tab, the prototype hides the Range column, then the Change column; the rule above keeps the range beside the value at any width.~~

⚠️ **Discrepancy:** the prototype has Pending ("Pending", its collection time under Collected), Resulted and Corrected ("Corrected · first reported 4.8"), plus a state the list above doesn't name: **No result in 24 h**, for a test with nothing in the window. Ordered, Collected and Cancelled aren't built, and a critical result doesn't show whether the hospital acknowledged it (the record doesn't carry it yet).

ℹ️ Every sample result carries a collection time: blood gases and pending labs their own, the others 40 minutes before they resulted, the turnaround Lab trends' history uses. "Resulted …" under Collected is for a real record that lacks one.

## Microbiology

### PD-041 — Microbiology

Cultures with source, collection time and status (No growth to date, Preliminary, Final), organism and susceptibilities when final. Positive cultures in the last 72 hours are also listed in the Overview's key labs.

- In the prototype, each culture is a row: the specimen, its status, the latest report (the organism, the summary in words, and once final, each antibiotic's S, I or R, Resistant marked), and when it was collected and last updated. A culture can also be **Pending**.
- ~~Microbiology stays its own table (its data and reporting differ from Results), ~~under the same filter bar (the **Microbiology** chip, search and Abnormal tests only), after the results under All,~~ right after the results, under the same Abnormal tests only switch (which keeps the cultures that grew an organism), with no title above it (its own header row sets it apart), with the same columns (Specimen, Status, Report, Collected), in the Results table's row size, header, rules between columns and type; Specimen is as wide as Test, so the two tables start alike; its times read as Results' ("Today, 9:58 AM", "Nov 28, 8:38 AM", "Updated Yesterday, 4:38 AM"). Rows aren't interactive.~~
- Microbiology stays its own table (its data and reporting differ from Results), right after the results, under the same Abnormal tests only switch, on the results' columns so the two read as one grid: **Specimen** under Test, the **Report** across Result, Previous and Change, **Collected** and **Status** under theirs; at a narrower width it drops the same columns the results do. The status is words (Pending, No growth to date, Preliminary, Final), as the results' Status, not a tag. ~~the susceptibilities stay tags (Resistant in red).~~ The report is one plain paragraph: the organism, the summary, then the susceptibilities in words by result ("Susceptible to Vancomycin and Linezolid. Resistant to Oxacillin."). Rows aren't interactive.
- ✅ **Resolved:** a culture's report reads as one paragraph, without tags or bold.
- ✅ **Resolved:** Microbiology lines up with the results' columns, the Report where Result is, and its status is plain words.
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
- The trend reads in words: "Up 1.9, further out of range"; "No earlier result" for "—". Its details open on keyboard focus as on hover.
- A Results row with numeric results is a toggle button named "{test}, on Lab trends" (", selected on another scale" while Actual values doesn't draw it), pressed while the chart draws it; its hit area is the whole row. A collected time the record doesn't carry reads "Resulted 9:03 AM, collection time not recorded".
- All / Abnormal (n) is a group of toggle buttons named "Show results"; the group select is named "Test group".
- A key lab tile that opens its trend is a button named "{lab}, view trend".
- The Labs summary is named "AI labs summary"; while Ask Intercept Live is open about the patient, it reads "Close Ask Intercept Live".
- Lab trends: each test has a color and a dash; the chart is named by its tests and mode ("Lactate, WBC over time, relative change"); the left and right arrow keys step through its results (Home and End jump to the first and last) and Escape clears; each clinical event is a button named with its time; the count of tests on the chart is announced as it changes.
- ~~⚠️ **Accessibility:** the page's rule is a table alternative for every chart, one keystroke away ([patient-details.md](patient-details.md), "18. Accessibility"); Lab trends' table is only in Expand.~~ ⚠️ **Gap (accessibility):** the page's rule is a table alternative for every chart, one keystroke away ([patient-details.md](patient-details.md), "18. Accessibility"); with Expand gone, Lab trends has none. The Results table below holds each test's latest and previous results, not the series. Decide where the series' table goes.
- The Shift hint is text with Shift marked as a key (`kbd`); Shift+click is also offered in each muted test's tooltip.
- The rest of the page's accessibility is in [patient-details.md](patient-details.md), "18. Accessibility".

## Acceptance Criteria

| ID | Criterion |
|---|---|
| PDL-AC-01 | The Labs tab shows, top to bottom: the Labs summary, the key labs, Lab trends, then Abnormal tests only over Results (each panel under its grid section) and Microbiology. |
| PDL-AC-02 | The key labs are the Overview's tiles, in the same order with the same values. |
| PDL-AC-03 | On the Labs tab, a key lab tile toggles its lab on Lab trends, several at once: the first charts its lab alone over the shortest range that holds two of its results, the next ones join it, in Actual values while they share a unit, Relative change otherwise; a tile that's on is pressed; turning the last one off restores the chart from before. On the Overview, a tile opens the Labs tab with that lab alone. The page doesn't scroll. A lab with no numeric result isn't clickable. |
| PDL-AC-04 | Clicking the Labs summary opens Ask Intercept Live about the patient; clicking it again while that chat is open closes it. Its × hides it until a newer summary. |
| PDL-AC-05 | Lab trends opens in Actual values when its first pick shares a unit, in Relative change otherwise; picking or hiding a test never changes the mode. The checkboxes are the selection in both modes: Actual values draws the latest pick and the checked tests sharing its unit ~~and names the others under the chart~~ and mutes the others in the legend; Relative change draws every checked test. Actual values shows the reference range and the baseline. Shift+click on a test in the legend picks it and switches to Relative change. |
| PDL-AC-06 | Lab trends never holds more than ten tests; each keeps its color and dash while picked; clinical events always show; ~~the tests are a legend of toggles under the chart, and Show test reaches any other test.~~ every test with a numeric result is a toggle in the legend under the chart, the suggested ones first and on, the others muted; ~~Show test reaches the same tests by group, with search.~~ |
| PDL-AC-07 | A pending or qualitative result is never a point on the chart; a test whose first result in the range is zero is named under the chart instead of drawn in Relative change. |
| PDL-AC-08 | ~~Expand shows the same tests, range and mode, with separate charts on request and every result in a table.~~ No Expand, Show test or mode switch: the time range is the card's only control; Shift+click in the legend compares in Relative change, Back to actual values returns. |
| PDL-AC-09 | ~~Abnormal only keeps flagged, pending and missing results and drops a panel left empty; the summary line counts abnormal, critical and pending results.~~ ~~All / Abnormal (n) opens on All; Abnormal shows the flagged results only and its count equals its rows, in the group picked; a panel left empty drops out; when nothing's left, the table's place says so with Show all results.~~ ~~Search, the group chips (one at a time; Microbiology among them) and Abnormal tests only narrow Results and Microbiology together; the switch keeps flagged results and cultures with growth; a panel left empty drops out; when nothing's left, the table's place says so with Show all results or Clear search.~~ Abnormal tests only keeps flagged results and cultures with growth; a panel left empty drops out; when nothing's left, the table's place says so with Show all results. |
| PDL-AC-10 | ~~A value that moved further out of range shows its trend in the flag's color; one that moved back toward range shows it muted; a word range ("Negative") never colors it. The trend shows "↑ 1.9" / "↓ 1.4" / "→ 0" / "—", and its previous result, time and difference on hover or keyboard focus.~~ Change shows a trend icon and "+1.9" / "−1.4" / "0" / "—"; its icon is green when the value moved into or toward its range, the flag's color when it moved further out, muted otherwise; a word range ("Negative") never colors it. Previous shows the earlier result and when it was taken. |
| PDL-AC-11 | ~~Every card on the tab names its source "EMR" with its age, whatever the hospital's system.~~ Lab trends and the results carry no source label; the Labs summary names its sources and their age. |
| PDL-AC-12 | ~~The Results table's columns are Test, Result, Range, Trend and Collected;~~ The Results table's columns are Test (with its range), Result, Previous, Change, Collected and Status; a result without a recorded collection time shows "Resulted …", never a made-up collection time. |
| PDL-AC-13 | ~~Clicking (or pressing) a Results row with numeric results does what clicking its test in Lab trends' legend does, without leaving the tab; a row is selected exactly while Lab trends draws its test, whatever put it there.~~ Results and Microbiology are read only: no row is a button or a menu, and nothing in them changes Lab trends. |

## Open Questions

| ID | Question |
|---|---|
| PDL-OD-01 | 🙋 Which tests each kind of problem suggests for Lab trends' first pick (proposed, for clinical review). |
| PDL-OD-02 | ~~🙋 Whether six tests at most is right for Lab trends.~~ ✅ **Resolved:** ten at most. |
| PDL-OD-03 | 🙋 Where a test's baseline comes from (the patient's documented baseline, an outpatient value, the admission value). |
| PDL-OD-04 | 🙋 Which clinical events belong on a lab chart. |
| PDL-OD-05 | 🙋 Whether the prototype's Lab trends details become rules: three tests at first (or the flagged ones), the range opening on Encounter or 7d, and the picker's counts. |
| PDL-OD-06 | 🙋 ~~Whether a result row offers its trend (View trend in Lab trends), and~~ Whether positive cultures join the key labs automatically (PD-041). ~~✅ **Resolved:** a result row toggles its test on Lab trends.~~ ✅ **Resolved:** a result row doesn't offer its trend: the tables are read only. |

## Out of scope

- The page's header, tabs, panels, page states and audit: [patient-details.md](patient-details.md).
- Lab values on the shared time axis (the Labs lane group, glucose): the Timeline ([patient-details.md](patient-details.md), "6. Timeline").
- Problems, history, allergies, home medications and imaging reports: [patient-details-chart.md](patient-details-chart.md).
- What Intercept receives from the hospital's record and how fresh each feed is: [patient-details-emr.md](patient-details-emr.md).
- Ordering labs: Order Entry, through the header's Create menu ([patient-details.md](patient-details.md), "PD-014 — Header actions").
