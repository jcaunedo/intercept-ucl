import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { TooltipProvider } from "@/components/overlays/tooltip";

import { sampleMonitoringAlerts, sampleMonitoringPatients } from "../monitoring/sample-data/sample-monitoring";
import { samplePatients } from "../sample-data/sample-census";
import { sampleHospitals } from "../sample-data/sample-workspace";
import { sampleMessageConversations, sampleNewConversationReplies } from "../messages/sample-data/sample-messages";
import { hayesTransition } from "../sample-data/sample-scenario-6";
import { PatientDetailsTab, type PatientDetailsTabProps } from "./patient-details";
import { samplePatientRecords } from "./sample-data/sample-patient-details";

// Each Patient details tab on its own (Nov 25, 2026, user's call): the tab's content as the page shows it under its tab,
// without the Sidebar, the app header, the Patient Header or the other tabs, so each can be reviewed and handed off
// alone. The full page is in "Patient details". Sarah Miller (`p1`), the reference patient, except Discharge, which
// only Margaret Hayes (`p15`, Scenario 6) has.

/** A patient as the page gets them: their card's identity, their record, their monitor and their alerts. */
function patientTab(id: string): Pick<PatientDetailsTabProps, "patient" | "record" | "monitor" | "alerts"> {
	const patient = samplePatients.find((item) => item.id === id)!;
	const live = sampleMonitoringPatients.find((item) => item.id === id);
	return {
		patient,
		record: samplePatientRecords.find((item) => item.id === id),
		monitor: live
			? { vitals: live.vitals, limits: live.limits, alarmPriorities: live.alarmPriorities, acknowledgedAlarms: live.acknowledgedAlarms, trends: live.trends }
			: undefined,
		alerts: sampleMonitoringAlerts.filter((alert) => alert.patientId === id),
	};
}

const meta = {
	title: "Layouts/Intercept Live/Patient details/Tabs",
	component: PatientDetailsTab,
	parameters: {
		layout: "fullscreen",
		// The layouts' sample data is large: Storybook's generated code snippet serialized it on every load (megabytes, a
		// freeze of a few seconds while the page was in use), so the snippet is the story's source instead.
		docs: { source: { type: "code" } },
	},
	// The page's canvas: its background, and the tooltips the app shell provides.
	decorators: [
		(Story) => (
			<TooltipProvider>
				<div className='min-h-screen bg-background text-foreground'>
					<Story />
				</div>
			</TooltipProvider>
		),
	],
	args: {
		...patientTab("p1"),
		section: "overview",
		onAction: fn(),
		onShowSection: fn(),
		onDischargeDecision: fn(),
		onTransitionDecision: fn(),
	},
} satisfies Meta<typeof PatientDetailsTab>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Overview: the AI clinical summary, the clinical findings (key labs, then what matters for her situation), then cards. */
export const Overview: Story = {
	play: async ({ canvasElement }) => {
		await expect(await within(canvasElement).findByText("Lactate")).toBeVisible();
	},
};

/** Timeline: every value on one time axis, each lane ending in its Previous and Now values. */
export const Timeline: Story = {
	args: { section: "timeline" },
	play: async ({ canvasElement }) => {
		await expect(await within(canvasElement).findByRole("group", { name: /^Timeline chart/ }, { timeout: 5000 })).toBeVisible();
	},
};

/**
 * Labs: the labs' AI summary and the key labs across the top, then Lab trends (the chart and the tests that drive it), then
 * the results by panel, newest first, with Abnormal only, then microbiology.
 */
export const Labs: Story = {
	args: { section: "labs" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByRole("region", { name: "AI labs summary" })).toBeVisible();
		await expect(within(canvas.getByRole("region", { name: "Key labs" })).getByText("Lactate")).toBeVisible();
		// Six tiles fill the first row; Show more opens the rest, Show less closes them.
		const keyLabs = within(canvas.getByRole("region", { name: "Key labs" }));
		await userEvent.click(keyLabs.getByRole("button", { name: /^Show more/ }));
		// It opens from nothing (the Expand motion pattern), so wait for it to be shown.
		const more = await keyLabs.findByRole("list", { name: "More labs" });
		await waitFor(() => expect(more).toBeVisible());
		await userEvent.click(keyLabs.getByRole("button", { name: "Show less" }));
		await waitFor(() => expect(keyLabs.queryByRole("list", { name: "More labs" })).toBeNull());
		await expect(canvas.getByRole("heading", { name: "Lab trends" })).toBeVisible();
		// The tests are a legend under the chart, each a toggle. No Show test, mode switch or Expand. The Shift hint is under the
		// key lab tiles, on Show more's row, and "Reset to single test scale view" after it while comparing in relative change,
		// nothing in actual values.
		const legend = within(canvas.getByRole("list", { name: "Tests on the chart" }));
		await expect(keyLabs.getByText(/and click tests to compare their trends/)).toBeVisible();
		const actual = () => waitFor(() => expect(canvas.queryByRole("button", { name: "Reset to single test scale view" })).toBeNull());
		const relative = () => waitFor(() => expect(keyLabs.getByRole("button", { name: "Reset to single test scale view" })).toBeVisible());
		await expect(canvas.queryByRole("button", { name: "Show test" })).toBeNull();
		await expect(canvas.queryByRole("button", { name: "Expand lab trends" })).toBeNull();
		await expect(canvas.getByRole("button", { name: "30d" })).toBeVisible();
		// The range opens on the whole stay (PDL-AC-19).
		await expect(canvas.getByRole("button", { name: "Since admission" })).toHaveAttribute("aria-pressed", "true");
		await expect(legend.getByRole("button", { name: "Lactate", pressed: true })).toBeVisible();
		// The key lab tiles behave like the legend: pressed while their test is on the chart, a click adds or takes it off.
		const creatinine = canvas.getByRole("button", { name: "Creatinine, view trend" });
		const lactate = canvas.getByRole("button", { name: "Lactate, view trend" });
		// A tile follows the chart, a render after the click.
		const tilePressed = (tile: HTMLElement, on: boolean) =>
			waitFor(() => expect(tile).toHaveAttribute("aria-pressed", String(on)));
		// Every suggested test opens, with no limit: sepsis's and breathing's tests, then the ones out of range now.
		const suggested = ["Lactate", "WBC", "Procalcitonin", "Creatinine", "Platelets", "pH", "PaCO₂", "PaO₂", "HCO₃", "BUN"]
			.concat(["Potassium", "Bicarbonate", "Glucose", "Hemoglobin", "Neutrophils", "Fibrinogen", "INR"]);
		await tilePressed(lactate, true);
		await tilePressed(creatinine, true);
		for (const name of suggested)
			await expect(legend.getByRole("button", { name, pressed: true })).toBeVisible();
		// On the default view, no "Reset to default view".
		const resetDefault = () => keyLabs.queryByRole("button", { name: "Reset to default view" });
		await expect(resetDefault()).toBeNull();
		await userEvent.click(creatinine);
		await tilePressed(creatinine, false);
		await expect(legend.getByRole("button", { name: "Creatinine", pressed: false })).toBeVisible();
		await expect(legend.getByRole("button", { name: "Lactate", pressed: true })).toBeVisible();
		await userEvent.click(creatinine);
		await tilePressed(creatinine, true);
		await expect(legend.getByRole("button", { name: "Creatinine", pressed: true })).toBeVisible();
		await userEvent.click(lactate);
		await tilePressed(lactate, false);
		await expect(legend.getByRole("button", { name: "Lactate", pressed: false })).toBeVisible();
		await userEvent.click(lactate);
		await tilePressed(lactate, true);
		await expect(legend.getByRole("button", { name: "WBC", pressed: true })).toBeVisible();
		await expect(legend.getByRole("button", { name: "Procalcitonin", pressed: true })).toBeVisible();
		// Lactate, WBC and procalcitonin have different units, so the chart opens in relative change. Reset to single test scale view
		// draws the test picked last alone, and it's the whole selection: the others turn off.
		await relative();
		await userEvent.click(keyLabs.getByRole("button", { name: "Reset to single test scale view" }));
		await actual();
		await expect(legend.getByRole("button", { name: "Lactate", pressed: true })).toBeVisible();
		await expect(legend.getByRole("button", { name: "WBC", pressed: false })).toBeVisible();
		// In actual values a click on another test charts it in place of the one shown.
		await userEvent.click(legend.getByRole("button", { name: "WBC" }));
		await expect(legend.getByRole("button", { name: "WBC", pressed: true })).toBeVisible();
		await expect(legend.getByRole("button", { name: "Lactate", pressed: false })).toBeVisible();
		// A plain click on another test charts it; the chart stays in actual values.
		await userEvent.click(legend.getByRole("button", { name: "Creatinine" }));
		await expect(legend.getByRole("button", { name: "Creatinine", pressed: true })).toBeVisible();
		await actual();
		// Actual values charts one test: Potassium shares Lactate's unit (mmol/L), yet its tile alone is on.
		const potassium = canvas.getByRole("button", { name: "Potassium, view trend" });
		await userEvent.click(potassium);
		await tilePressed(potassium, true);
		await tilePressed(lactate, false);
		await tilePressed(creatinine, false);
		await expect(legend.getByRole("button", { name: "Lactate", pressed: false })).toBeVisible();
		// Shift+click compares the test on screen with the one clicked, nothing charted earlier (no hidden picks). One
		// user-event session, so the held Shift reaches the click.
		const user = userEvent.setup();
		await user.keyboard("{Shift>}");
		await user.click(legend.getByRole("button", { name: "Hemoglobin" }));
		await user.keyboard("{/Shift}");
		await relative();
		for (const name of ["Potassium", "Hemoglobin"]) await expect(legend.getByRole("button", { name, pressed: true })).toBeVisible();
		for (const name of ["Lactate", "WBC", "Procalcitonin", "Creatinine"])
			await expect(legend.getByRole("button", { name, pressed: false })).toBeVisible();
		// Shift+click on a key lab tile compares too: back in actual values Hemoglobin alone, then Shift+click on Lactate's
		// tile compares the two.
		await userEvent.click(keyLabs.getByRole("button", { name: "Reset to single test scale view" }));
		await actual();
		await tilePressed(lactate, false);
		await user.keyboard("{Shift>}");
		await user.click(lactate);
		await user.keyboard("{/Shift}");
		await relative();
		await tilePressed(lactate, true);
		await expect(legend.getByRole("button", { name: "Lactate", pressed: true })).toBeVisible();
		await expect(legend.getByRole("button", { name: "Potassium", pressed: false })).toBeVisible();
		// Reset to single test scale view keeps the test picked last, Lactate, alone on the chart.
		await userEvent.click(keyLabs.getByRole("button", { name: "Reset to single test scale view" }));
		await actual();
		await tilePressed(lactate, true);
		await tilePressed(potassium, false);
		await expect(legend.getByRole("button", { name: "Hemoglobin", pressed: false })).toBeVisible();
		// Never no test: clicking the only one on switches it between its values and percent, and it stays on.
		await userEvent.click(lactate);
		await relative();
		await tilePressed(lactate, true);
		await userEvent.click(legend.getByRole("button", { name: "Lactate" }));
		await actual();
		await expect(legend.getByRole("button", { name: "Lactate", pressed: true })).toBeVisible();
		await expect(canvas.queryByText("Select laboratory tests to compare their trends over time.")).toBeNull();
		// Off the default view, "Reset to default view" puts back the suggested tests in relative change, then hides.
		await waitFor(() => expect(resetDefault()).toBeVisible());
		await userEvent.click(resetDefault()!);
		await waitFor(() => expect(resetDefault()).toBeNull());
		await relative();
		for (const name of suggested)
			await expect(legend.getByRole("button", { name, pressed: true })).toBeVisible();
		await expect(legend.getByRole("button", { name: "Sodium", pressed: false })).toBeVisible();
		// No "Back to the suggested tests" in the legend and no "Selected, on another scale" line (user's call).
		await expect(legend.queryByRole("button", { name: "Back to the suggested tests" })).toBeNull();
		await expect(canvas.queryByText(/^Selected, on another scale/)).toBeNull();
		// Results: Abnormal tests only over read-only tables (no row is a button, no row menu).
		const results = within(canvas.getByRole("region", { name: "Results" }));
		const grid = () => within(results.getAllByRole("table")[0]);
		await expect(grid().getByRole("cell", { name: /Lactate/ })).toBeVisible();
		await expect(canvasElement.querySelectorAll("[aria-label='Results'] tbody button")).toHaveLength(0);
		// Each panel under its grid section (a 24px band); the cultures are their own region.
		await expect(results.queryByRole("heading")).toBeNull();
		await expect(within(results.getAllByRole("table")[0]).getByRole("rowheader", { name: "Chemistry" })).toBeVisible();
		await expect(results.getByRole("region", { name: "Microbiology" })).toBeVisible();
		const rows = () => grid().getAllByRole("row").filter((row) => row.querySelector("td"));
		const allRows = rows().length;
		// Abnormal tests only keeps the flagged results.
		await userEvent.click(results.getByRole("switch", { name: "Abnormal tests only" }));
		await waitFor(() => expect(rows().length).toBeLessThan(allRows));
		for (const row of rows()) await expect(row.textContent).toMatch(/High|Low|Critical/);
		await userEvent.click(results.getByRole("switch", { name: "Abnormal tests only" }));
		// No search or group chips: every panel is in the grid, each under its grid section.
		await expect(results.queryByRole("searchbox")).toBeNull();
		await expect(within(results.getAllByRole("table")[0]).getByRole("rowheader", { name: "Hematology" })).toBeVisible();
	},
};

/**
 * The results and the cultures sort by their headings, each table on its own: a click sorts by the column, the second
 * reverses it, the third goes back to the default. The panels stay in place, each sorting inside itself: Result puts the
 * critical and flagged tests first, Status what can still change.
 */
export const LabsSorting: Story = {
	args: { section: "labs" },
	play: async ({ canvasElement }) => {
		const results = within(await within(canvasElement).findByRole("region", { name: "Results" }));
		const [grid, cultures] = results.getAllByRole("table").map((table) => within(table));
		const rows = (table: typeof grid) => table.getAllByRole("row").slice(1).map((row) => row.textContent ?? "");
		const panels = () => grid.getAllByRole("rowheader").map((head) => head.textContent);
		const byDefault = { grid: rows(grid), cultures: rows(cultures), panels: panels() };

		const result = grid.getByRole("columnheader", { name: "Result" });
		await userEvent.click(within(result).getByRole("button"));
		await expect(result).toHaveAttribute("aria-sort", "ascending");
		await expect(rows(grid)[1]).toMatch(/Critical|High|Low/);
		await expect(panels()).toEqual(byDefault.panels);
		await expect(rows(cultures)).toEqual(byDefault.cultures);
		await userEvent.click(within(result).getByRole("button"));
		await expect(result).toHaveAttribute("aria-sort", "descending");
		await userEvent.click(within(result).getByRole("button"));
		await expect(result).toHaveAttribute("aria-sort", "none");
		await expect(rows(grid)).toEqual(byDefault.grid);

		await userEvent.click(cultures.getByRole("button", { name: "Status" }));
		await expect(rows(cultures)[0]).toMatch(/Pending$/);
		await expect(rows(cultures).at(-1)).toMatch(/Final$/);
	},
};

/**
 * Chart: the hospital's record beyond the labs (Intercept-Live `368:20876`), James Anderson's (`p6`), the layout's
 * patient: the reason for admission, the problem list as a table with each problem's history, a card per part of the
 * history, and safety and background beside them. Each card's "+" adds an entry for the session, marked as added in
 * Intercept.
 */
export const Chart: Story = {
	args: { ...patientTab("p6"), section: "chart" },
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		const body = within(canvasElement.ownerDocument.body);
		await expect(await canvas.findByText("Left hip fracture following a fall at home.")).toBeVisible();
		await expect(canvas.getByText(/^Admitted .+ · Postoperative day \d$/)).toBeVisible();
		// The problem table: clinical status from the record, care plan status from the plan of care.
		const delirium = canvas.getByRole("row", { name: /Postoperative delirium/ });
		await expect(within(delirium).getByText("Recurrence")).toBeVisible();
		await expect(within(delirium).getByText("Not progressing")).toBeVisible();
		// Its history: when it was noted, then each change of status.
		await userEvent.click(within(delirium).getByRole("button", { name: "History of Postoperative delirium" }));
		// The popover fades in, so wait for it.
		const history = within(await body.findByRole("dialog"));
		await waitFor(() => expect(history.getByText("Noted")).toBeVisible());
		await expect(history.getByText("Resolved")).toBeVisible();
		await userEvent.keyboard("{Escape}");
		// Medical history: each condition with when it was diagnosed and its details; Status only when one isn't active.
		const medical = within(canvas.getByRole("region", { name: "Medical history" }));
		await expect(medical.getByRole("columnheader", { name: "Diagnosed" })).toBeVisible();
		await expect(within(medical.getByRole("row", { name: /Parkinson's disease/ })).getByText("2017")).toBeVisible();
		await expect(medical.queryByRole("columnheader", { name: "Status" })).toBeNull();
		await userEvent.click(medical.getByRole("button", { name: "View full history" }));
		await expect(args.onShowSection).toHaveBeenCalledWith("emr");
		// Code status and precautions agree with the header and the orders.
		await expect(canvas.getByText("Full code")).toBeVisible();
		await expect(canvas.getByText(/^Fall precautions/)).toBeVisible();
		// Home medications name the hospital's decision, never a bare "Continued".
		const homeMedications = within(canvas.getByRole("region", { name: "Home medications" }));
		await expect(homeMedications.getByText("2 medications")).toBeVisible();
		await expect(homeMedications.getAllByText("In hospital: Continued")).toHaveLength(2);
		await expect(homeMedications.getByText("· Oral at bedtime")).toBeVisible();
		await userEvent.click(homeMedications.getByRole("button", { name: "View all medications" }));
		await expect(args.onShowSection).toHaveBeenCalledWith("medications");
		// The functional baseline says when and by whom it was assessed, and opens that assessment's note.
		const baseline = within(canvas.getByRole("region", { name: "Functional baseline" }));
		await expect(baseline.getByText(/^Assessed on admission, .+ · Lucy Hart, RN$/)).toBeVisible();
		await expect(baseline.getByText("Medication management")).toBeVisible();
		await expect(baseline.getByText("Assisted by his son")).toBeVisible();
		await userEvent.click(baseline.getByRole("button", { name: "View functional assessment" }));
		await expect(args.onShowSection).toHaveBeenCalledWith("notes");
		// "+" adds an entry for the session, never mistaken for the record's.
		await userEvent.click(canvas.getByRole("button", { name: "Add allergy" }));
		const dialog = within(await body.findByRole("dialog", { name: "Add allergy" }));
		await userEvent.click(dialog.getByRole("button", { name: "Add" }));
		// The dialog fades in, so wait for its message.
		await waitFor(() => expect(dialog.getByText("Add the substance.")).toBeVisible());
		await userEvent.type(dialog.getByLabelText("Substance"), "Adhesive tape");
		await userEvent.click(dialog.getByRole("button", { name: "Add" }));
		await waitFor(() => expect(body.queryByRole("dialog", { name: "Add allergy" })).toBeNull());
		const allergies = within(canvas.getByRole("region", { name: "Allergies" }));
		await expect(allergies.getByText("Adhesive tape")).toBeVisible();
		await expect(allergies.getByText("Added in Intercept")).toBeVisible();
		// The admission note opens as the "…" menu's Admission note does.
		await userEvent.click(canvas.getByRole("button", { name: "View admission note" }));
		await expect(args.onAction).toHaveBeenCalledWith("admission-note");
		// A report's bar opens its parts under the impression (ImagingRow), then closes again.
		const reports = within(canvas.getByRole("region", { name: "Imaging & diagnostic reports" }));
		const bar = reports.getByRole("button", { name: /Impression: No acute intracranial abnormality/ });
		await userEvent.click(bar);
		await expect(bar).toHaveAttribute("aria-expanded", "true");
		const findings = await reports.findByText(/Gray-white differentiation preserved/);
		await waitFor(() => expect(findings).toBeVisible());
		await userEvent.click(bar);
		await waitFor(() => expect(reports.queryByText(/Gray-white differentiation preserved/)).toBeNull());
		// The condition is a flag: it opens the problem behind it, with the problem list's columns.
		const condition = within(canvas.getByRole("region", { name: "Condition-specific information" }));
		await userEvent.click(condition.getByRole("button", { name: /Hip fracture/ }));
		const flag = within(await body.findByRole("dialog"));
		await waitFor(() => expect(flag.getByText("Left hip fracture, after hemiarthroplasty")).toBeVisible());
		await expect(flag.getByText("Progressing")).toBeVisible();
		await userEvent.keyboard("{Escape}");
	},
};

/**
 * A medical history with a condition that's over: Status shows, right after the condition, as in the problem list and
 * the imaging reports, and the date is third in all of them. Sarah Miller's (`p1`) gestational diabetes is resolved.
 */
export const ChartPastCondition: Story = {
	args: { ...patientTab("p1"), section: "chart" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const headings = (name: string) =>
			within(canvas.getByRole("region", { name })).getAllByRole("columnheader").map((head) => head.textContent);
		const medical = within(await canvas.findByRole("region", { name: "Medical history" }));
		await expect(headings("Problem list")).toEqual(["Problem", "Clinical status", "Onset", "Type", "Care plan"]);
		await expect(headings("Imaging & diagnostic reports")).toEqual(["Study", "Status", "Date"]);
		await expect(medical.getAllByRole("columnheader").map((head) => head.textContent)).toEqual([
			"Condition",
			"Status",
			"Diagnosed",
			"Clinical details",
		]);
		const cells = within(medical.getByRole("row", { name: /Gestational diabetes/ })).getAllByRole("cell");
		await expect(cells[1]).toHaveTextContent("Resolved");
		await expect(cells[2]).toHaveTextContent("1998");
	},
};

/**
 * The Chart's tables sort by their headings, each on its own. Onset reads the record's dates ("Dec 28", "2019"): the latest
 * first, then the earliest, then back to the default, the active problems first.
 */
export const ChartSorting: Story = {
	args: { ...patientTab("p1"), section: "chart" },
	play: async ({ canvasElement }) => {
		const table = within(await within(canvasElement).findByRole("region", { name: "Problem list" }));
		const column = (index: number) =>
			table
				.getAllByRole("row")
				.slice(1)
				.map((row) => within(row).getAllByRole("cell")[index].textContent ?? "");
		const byDefault = column(0);
		const onset = table.getByRole("columnheader", { name: "Onset" });
		const click = () => userEvent.click(within(onset).getByRole("button"));
		await click();
		await expect(onset).toHaveAttribute("aria-sort", "descending");
		await expect(column(2)[0]).toMatch(/^[A-Z][a-z]{2} \d+$/);
		await expect(column(2).at(-1)).toBe("1998");
		await click();
		await expect(onset).toHaveAttribute("aria-sort", "ascending");
		await expect(column(2)[0]).toBe("1998");
		await click();
		await expect(onset).toHaveAttribute("aria-sort", "none");
		await expect(column(0)).toEqual(byDefault);
	},
};

/**
 * Care Plan: the hospital's plan of care, the filter bar on top (the search, then the Summary's chips, which are the
 * filters), then each problem with its
 * goals, interventions, investigations, pathways and actions.
 */
export const CarePlan: Story = {
	args: { section: "care-plan" },
	play: async ({ canvasElement }) => {
		const summary = within(await within(canvasElement).findByRole("group", { name: "Care plan filters" }));
		const all = summary.getByRole("button", { name: /^All problems/ });
		const notProgressing = summary.getByRole("button", { name: /^Not progressing/ });
		await expect(summary.getByRole("button", { name: /^Met/ })).toBeVisible();
		// All problems is on until another chip is; pressing that one again returns to All.
		await expect(all).toHaveAttribute("aria-pressed", "true");
		await userEvent.click(notProgressing);
		await expect(notProgressing).toHaveAttribute("aria-pressed", "true");
		await expect(all).toHaveAttribute("aria-pressed", "false");
		await userEvent.click(notProgressing);
		await expect(all).toHaveAttribute("aria-pressed", "true");
		await userEvent.click(all);
		await expect(all).toHaveAttribute("aria-pressed", "true");
	},
};

/**
 * Care Plan as Intercept-Live draws it (Care Plan `440:22439`): Karen Bennett (`p14`), her goals one by one, and
 * Intercept suggesting her heart rate goal is met. Confirm goal met takes the goal to Met and adds it to the history.
 */
export const CarePlanGoals: Story = {
	args: { ...patientTab("p14"), section: "care-plan" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		// Every section starts closed: the first card's Goals opens to the suggestion.
		await expect(canvas.queryByRole("group", { name: "Intercept suggestion" })).toBeNull();
		await userEvent.click(canvas.getAllByRole("button", { name: /^Goals/ })[0]);
		const suggestion = await canvas.findByRole("group", { name: "Intercept suggestion" });
		await userEvent.click(within(suggestion).getByRole("button", { name: "Confirm goal met" }));
		await waitFor(() => expect(canvas.queryByRole("group", { name: "Intercept suggestion" })).toBeNull());
		await expect(canvas.getByText("2 of 3 goals met")).toBeVisible();
		// The suggestion was the one pending recommendation; her overdue code status talk still requires attention.
		const summary = within(canvas.getByRole("group", { name: "Care plan filters" }));
		await expect(summary.getByRole("button", { name: /^Pending recommendations\D*0$/ })).toBeVisible();
		await userEvent.click(summary.getByRole("button", { name: /^Requires attention/ }));
		await expect(canvas.getByRole("heading", { name: "1 clinical problem" })).toBeVisible();
		await expect(canvas.getByText(/^Overdue \d+ min$/)).toBeVisible();
	},
};

/**
 * Care Plan, Update progress (PRD Care plan CPL-014): Karen Bennett's code status, recorded Met in the modal. A
 * changed progress needs a note; saved, the badge, Last assessed and the problem's history show it.
 */
export const CarePlanUpdateProgress: Story = {
	args: { ...patientTab("p14"), section: "care-plan" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(canvasElement.ownerDocument.body);
		const card = within(await canvas.findByRole("region", { name: /^Code status/ }));
		await expect(card.getByText("Talk with her about code status")).toBeVisible();
		await userEvent.click(card.getByRole("button", { name: "Update progress" }));
		const modal = within(await body.findByRole("dialog", { name: "Update progress" }));
		await userEvent.click(modal.getByRole("radio", { name: "Met" }));
		await userEvent.click(modal.getByRole("button", { name: "Save" }));
		// A changed progress needs its reason.
		await waitFor(() => expect(modal.getByText("Add a note: why the progress changed.")).toBeVisible());
		await userEvent.type(modal.getByRole("textbox", { name: "Note" }), "Full code, confirmed with her and her son");
		await userEvent.click(modal.getByRole("button", { name: "Save" }));
		await waitFor(() => expect(body.queryByRole("dialog", { name: "Update progress" })).toBeNull());
		await expect(card.getAllByText("Met", { selector: "[data-slot=badge]" })[0]).toBeVisible();
		await expect(card.getByText(/Last assessed .* · You/)).toBeVisible();
		await userEvent.click(card.getByRole("button", { name: "View history" }));
		const history = within(await body.findByRole("dialog", { name: /^Code status/ }));
		// The modal fades in, so its lines are visible once it has.
		await waitFor(() => expect(history.getByText(/Full code, confirmed with her and her son/)).toBeVisible());
	},
};

/**
 * Care Plan, Add update (PRD Care plan CPL-061): Escape leaves the problem as it was and returns focus to the
 * link; saved, the update is in the problem's history.
 */
export const CarePlanAddUpdate: Story = {
	args: { ...patientTab("p14"), section: "care-plan" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(canvasElement.ownerDocument.body);
		const card = within(await canvas.findByRole("region", { name: /^Code status/ }));
		const addUpdate = card.getByRole("button", { name: "Add update" });
		await userEvent.click(addUpdate);
		await body.findByRole("dialog", { name: "Add update" });
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(body.queryByRole("dialog", { name: "Add update" })).toBeNull());
		await waitFor(() => expect(addUpdate).toHaveFocus());
		await userEvent.click(addUpdate);
		const modal = within(await body.findByRole("dialog", { name: "Add update" }));
		await userEvent.type(modal.getByRole("textbox", { name: "Update" }), "Her son can join a call after 5 PM");
		await userEvent.click(modal.getByRole("button", { name: "Save" }));
		await waitFor(() => expect(body.queryByRole("dialog", { name: "Add update" })).toBeNull());
		await userEvent.click(card.getByRole("button", { name: "View history" }));
		const history = within(await body.findByRole("dialog", { name: /^Code status/ }));
		await waitFor(() => expect(history.getByText(/Her son can join a call after 5 PM/)).toBeVisible());
	},
};

/** Sepsis: her screening and the bundle's elements against time zero. */
export const Sepsis: Story = { args: { section: "sepsis" } };

/** Discharge: Margaret Hayes's transition of care to her primary care clinic (Scenario 6), as a draft to send. */
export const Discharge: Story = {
	args: (() => {
		const margaret = patientTab("p15");
		return { ...margaret, section: "discharge" as const, record: margaret.record && { ...margaret.record, transition: hayesTransition("draft") } };
	})(),
};

/** Medications: infusions, scheduled and as-needed medications, read only from the hospital's record. */
export const Medications: Story = { args: { section: "medications" } };

/**
 * Each medication grid sorts on its own: a click sorts by the column, the second reverses it, the third goes back to the
 * record's order. Doses in g, mg and mcg compare as one unit; one in words ("Per scale") comes after them.
 */
export const MedicationsSorting: Story = {
	args: { section: "medications" },
	play: async ({ canvasElement }) => {
		const grid = within(await within(canvasElement).findByRole("region", { name: "Scheduled" }));
		const drugs = () => grid.getAllByRole("cell").filter((cell) => (cell as HTMLTableCellElement).cellIndex === 0).map((cell) => cell.textContent ?? "");
		const byDefault = drugs();
		const dose = grid.getByRole("columnheader", { name: "Dose · route" });
		await userEvent.click(within(dose).getByRole("button"));
		await expect(dose).toHaveAttribute("aria-sort", "ascending");
		const place = (drug: string) => drugs().findIndex((text) => text.startsWith(drug));
		await expect(place("Azithromycin")).toBeLessThan(place("Vancomycin"));
		await expect(place("Vancomycin")).toBeLessThan(place("Aztreonam"));
		await expect(drugs().at(-1)).toMatch(/^Insulin lispro/);
		await userEvent.click(within(dose).getByRole("button"));
		await expect(dose).toHaveAttribute("aria-sort", "descending");
		await userEvent.click(within(dose).getByRole("button"));
		await expect(dose).toHaveAttribute("aria-sort", "none");
		await expect(drugs()).toEqual(byDefault);
		// The soonest due first: the overdue heparin.
		await userEvent.click(grid.getByRole("button", { name: "Next due" }));
		await expect(drugs()[0]).toMatch(/^Heparin/);
	},
};

/** Orders: recommendations first, then active orders. */
export const Orders: Story = { args: { section: "orders" } };

/**
 * The active orders sort by their headings, inside each type: a click sorts by the column (Ordered: the latest first), the
 * second reverses it, the third goes back to the record's order.
 */
export const OrdersSorting: Story = {
	args: { section: "orders" },
	play: async ({ canvasElement }) => {
		const active = within(await within(canvasElement).findByRole("region", { name: "Active orders" }));
		const names = () => active.getAllByRole("row").slice(1).map((row) => row.firstElementChild?.textContent ?? "");
		// The rows of the first type, up to the next type's band.
		const firstType = () => within(active.getAllByRole("rowgroup")[1]).getAllByRole("row").slice(1).map((row) => row.firstElementChild?.textContent ?? "");
		const byDefault = names();
		const order = active.getByRole("columnheader", { name: "Order" });
		const click = () => userEvent.click(within(order).getByRole("button"));
		const alphabetical = [...firstType()].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
		await click();
		await expect(order).toHaveAttribute("aria-sort", "ascending");
		await expect(firstType()).toEqual(alphabetical);
		await click();
		await expect(order).toHaveAttribute("aria-sort", "descending");
		await expect(firstType()).toEqual([...alphabetical].reverse());
		await click();
		await expect(order).toHaveAttribute("aria-sort", "none");
		await expect(names()).toEqual(byDefault);
	},
};

/** Notes: the note list and the open note, edge to edge, with New note. */
export const Notes: Story = {
	args: { section: "notes" },
	play: async ({ canvasElement }) => {
		await expect(await within(canvasElement).findByRole("button", { name: /New note/ })).toBeVisible();
	},
};

/**
 * Notes, the attending's attestation (PRD Patient details — Notes NTE-013, NTE-AC-06): James Turner's (APP) progress note reads Awaiting
 * attestation, assigned to Joanna Smith, the signed-in intensivist. Write attestation opens the Tele-ICU attending
 * attestation linked to it, his HPI and plan carried over, the agreement and the time naming him. Test: she fills in her
 * exam, the pertinent labs, her changes, the minutes and the site, signs, and his note reads "Attested by Joanna Smith",
 * linked to her attestation.
 */
export const NotesAttendingAttestation: Story = {
	args: { section: "notes" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const list = within(await canvas.findByRole("list", { name: "Notes, newest first" }));
		await userEvent.click(list.getByRole("button", { name: /Tele-ICU progress note.*James Turner.*Awaiting attestation/ }));
		await expect(await canvas.findByText("Waiting for Joanna Smith's attestation.")).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Write attestation" }));

		await expect(await canvas.findByRole("heading", { level: 2, name: "Tele-ICU attending attestation" })).toBeVisible();
		await expect(canvas.getByText("Attests James Turner's progress note")).toBeVisible();
		await expect(canvas.getByText(/agree with APC James Turner's note and the assessment\/plan/)).toBeVisible();
		await expect(canvas.getByText(/separate from\/in addition to the time spent by APC James Turner/)).toBeVisible();
		// His HPI and plan come over for her to confirm or change.
		await expect((canvas.getByRole("textbox", { name: "HPI" }) as HTMLTextAreaElement).value).toMatch(/^MAP drifting/);
		await expect((canvas.getByRole("textbox", { name: "Assessment and plan" }) as HTMLTextAreaElement).value).toMatch(/^Potassium replacement/);

		await userEvent.type(canvas.getByRole("textbox", { name: "Camera / physical exam" }), "Sedated, synchronous on the ventilator.");
		await userEvent.type(canvas.getByRole("textbox", { name: "Pertinent labs" }), "Creatinine 1.9, potassium 3.3.");
		await userEvent.type(canvas.getByRole("textbox", { name: "Modifications or additions" }), "None");
		const minutes = canvas.getByRole("spinbutton", { name: "Minutes" });
		await userEvent.clear(minutes);
		await userEvent.type(minutes, "35");
		await userEvent.type(canvas.getByRole("textbox", { name: "Provider distant site (state abbreviation)" }), "NE");
		const persons = canvas.getByRole("textbox", { name: "Persons involved" });
		if (!(persons as HTMLInputElement).value) await userEvent.type(persons, "Kelly Ortiz, RN");
		await userEvent.click(canvas.getByRole("button", { name: "Sign" }));

		// Her attestation is signed, linked to his note; his note reads attested, linked back.
		await expect(await canvas.findByText("Attests James Turner's progress note")).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "View note" }));
		await expect(await canvas.findByText(/^Attested by Joanna Smith/)).toBeVisible();
		await expect(canvas.queryByText("Waiting for Joanna Smith's attestation.")).not.toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: "View attestation" })).toBeVisible();
	},
};

/**
 * Notes, an addendum (PRD Patient details — Notes NTE-012, NTE-AC-05): her Tele-ICU initial note, signed and written to
 * the record, already has one, under the note, and reads Addendum. A signed note offers no editing, only Add addendum.
 * Test: Joanna Smith writes a second addendum and signs it; it joins the first, dated, written to the record with the
 * note, and the note's own text doesn't change.
 */
export const NotesAddendum: Story = {
	args: { section: "notes" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const list = within(await canvas.findByRole("list", { name: "Notes, newest first" }));
		await userEvent.click(list.getByRole("button", { name: /Tele-ICU initial note.*Addendum/ }));
		const note = within(await canvas.findByRole("region", { name: "Tele-ICU initial note" }));
		await expect(note.getByRole("heading", { level: 3, name: "Addenda" })).toBeVisible();
		await expect(note.getAllByRole("listitem")).toHaveLength(1);
		await expect(note.queryByRole("button", { name: /Continue writing/ })).not.toBeInTheDocument();

		await userEvent.click(note.getByRole("button", { name: "Add addendum" }));
		const field = note.getByRole("textbox", { name: "Addendum" });
		await expect(field).toHaveFocus();
		await expect(note.getByRole("button", { name: "Sign addendum" })).toBeDisabled();
		await userEvent.type(field, "Sputum culture: MRSA. Vancomycin continued.");
		await userEvent.click(note.getByRole("button", { name: "Sign addendum" }));

		const addenda = note.getAllByRole("listitem");
		await expect(addenda).toHaveLength(2);
		await expect(addenda[1]).toHaveTextContent(/Addendum by Joanna Smith, Intercept intensivist/);
		await expect(addenda[1]).toHaveTextContent(/Written to/);
		await expect(addenda[1]).toHaveTextContent("Sputum culture: MRSA. Vancomycin continued.");
		await expect(note.getByText(/^Tele-ICU admission\. Septic shock/)).toBeVisible();
		await expect(note.getByRole("button", { name: "Add addendum" })).toBeVisible();
	},
};

/**
 * Notes, written by an APP (PRD Patient details — Notes NTE-013, NTE-016): with James Turner signed in, a new progress note ends with
 * Attending attestation, Joanna Smith (the intensivist covering her) picked; once signed it waits for her attestation.
 */
export const NotesByApp: Story = {
	args: (() => {
		const sarah = patientTab("p1");
		return {
			...sarah,
			section: "notes" as const,
			record: sarah.record && {
				...sarah.record,
				careTeam: sarah.record.careTeam?.map((member) => ({ ...member, you: member.name === "James Turner" })),
			},
		};
	})(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const body = within(canvasElement.ownerDocument.body);
		await userEvent.click(await canvas.findByRole("button", { name: "New note" }));
		await userEvent.click(await body.findByRole("menuitem", { name: /Tele-ICU progress note/ }));
		await expect(await canvas.findByRole("heading", { level: 3, name: "Attending attestation" })).toBeVisible();
		await expect(canvas.getByRole("combobox", { name: "Assign to attending" })).toHaveTextContent("Joanna Smith");
		// Only the attending it's assigned to can write the attestation: James sees his own notes waiting, with no button.
		await expect(canvas.queryByRole("button", { name: "Write attestation" })).not.toBeInTheDocument();
	},
};

/**
 * Messages: the Messages page narrowed to her (PRD Messages MSG-026), every conversation about Sarah Miller and none
 * other, the newest open. No All / Unread / Urgent, no hospital filter, no patient line on the rows, no patient bar or details column: the page is
 * hers. New message is about her, and About can't change. Test: two conversations (Kelly Ortiz, Mark Ellison), both about
 * her; New message's About is her, with no ×.
 */
export const Messages: Story = {
	args: {
		section: "messages",
		messages: {
			conversations: sampleMessageConversations,
			hospitals: sampleHospitals,
			patients: samplePatients,
			patientRecords: samplePatientRecords,
			newConversationReplies: sampleNewConversationReplies,
			onSendMessage: fn(),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const conversations = within(await canvas.findByRole("region", { name: "Conversations" }));
		const rows = within(conversations.getByRole("list")).getAllByRole("button");
		await expect(rows).toHaveLength(2);
		await expect(rows[0]).toHaveAccessibleName(/^Kelly Ortiz, RN, Urgent, /);
		await expect(rows[1]).toHaveAccessibleName(/^Mark Ellison, PharmD, /);
		// On her page, the rows don't repeat her name, and there's no hospital filter or All / Unread / Urgent.
		await expect(rows[0]).not.toHaveAccessibleName(/About Miller, Sarah/);
		await expect(canvas.queryByRole("tablist", { name: "Messages" })).not.toBeInTheDocument();
		await expect(conversations.queryByRole("button", { name: /^Filters/ })).not.toBeInTheDocument();
		await expect(await canvas.findByRole("region", { name: "Conversation with Kelly Ortiz, RN about Sarah Miller" })).toBeVisible();
		await userEvent.click(conversations.getByRole("button", { name: "New message" }));
		const draft = within(await canvas.findByRole("region", { name: "New message" }));
		await expect(draft.getByText("Miller, Sarah")).toBeVisible();
		await expect(draft.queryByRole("button", { name: "Remove Miller, Sarah" })).not.toBeInTheDocument();
	},
};

/** Messages with nothing about her yet: the empty state, with New message. */
export const MessagesEmpty: Story = {
	args: {
		section: "messages",
		messages: { conversations: [], hospitals: sampleHospitals, patients: samplePatients },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByRole("heading", { level: 2, name: "No messages yet" })).toBeVisible();
		await expect(canvas.getByText("Conversations with the hospital's staff about Sarah Miller will appear here.")).toBeVisible();
	},
};

/** EMR: the hospital's record system, as its own tab. */
export const Emr: Story = { name: "EMR", args: { section: "emr" } };

/** Live Camera: the bedside camera with her vitals, infusions and ventilator beside it. */
export const LiveCamera: Story = { args: { section: "camera" } };
