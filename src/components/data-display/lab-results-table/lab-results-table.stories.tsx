import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChartLineIcon } from "lucide-react";
import { expect, fn, userEvent, within } from "storybook/test";

import { LabResultsTable, type LabResultGroup } from "./lab-results-table";

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const hoursAgo = (hours: number) => minutesAgo(hours * 60);

const groups: LabResultGroup[] = [
	{
		name: "Chemistry",
		results: [
			{
				name: "Lactate",
				value: "4.1",
				unit: "mmol/L",
				range: "0.5–2.0",
				flag: "high",
				collectedAt: minutesAgo(48),
				previous: { value: "2.2", at: hoursAgo(6), flag: "high" },
			},
			{
				name: "Procalcitonin",
				value: "0.4",
				unit: "ng/mL",
				range: "Under 0.25",
				flag: "high",
				collectedAt: hoursAgo(2),
				previous: { value: "1.8", at: hoursAgo(26), flag: "high" },
			},
			{
				name: "Creatinine",
				value: "1.1",
				unit: "mg/dL",
				range: "0.7–1.1",
				collectedAt: hoursAgo(3),
				previous: { value: "1.3", at: hoursAgo(27), flag: "high" },
			},
			{
				name: "Sodium",
				value: "136",
				unit: "mmol/L",
				range: "135–145",
				status: "corrected",
				original: "131",
				collectedAt: hoursAgo(5),
				previous: { value: "133", at: hoursAgo(50), flag: "low" },
			},
			{
				name: "Potassium",
				value: "4.0",
				unit: "mmol/L",
				range: "3.5–5.1",
				collectedAt: hoursAgo(5),
				previous: { value: "4.1", at: hoursAgo(29) },
			},
			{
				name: "Magnesium",
				unit: "mg/dL",
				range: "1.7–2.2",
				status: "pending",
				collectedAt: minutesAgo(25),
			},
		],
	},
	{
		name: "Hematology",
		results: [
			{
				name: "WBC",
				value: "17.2",
				unit: "K/µL",
				range: "4.5–11.0",
				flag: "critical",
				collectedAt: hoursAgo(3),
				previous: { value: "13.9", at: hoursAgo(27), flag: "high" },
			},
			{
				name: "Hemoglobin",
				value: "12.8",
				unit: "g/dL",
				range: "12.0–16.0",
				resultedAt: hoursAgo(2),
			},
			{
				name: "Platelets",
				value: "188",
				unit: "K/µL",
				range: "150–400",
				status: "preliminary",
				collectedAt: hoursAgo(3),
			},
			{
				name: "Phosphorus",
				unit: "mg/dL",
				range: "2.5–4.5",
				status: "cancelled",
				reason: "Specimen hemolyzed. Redraw requested.",
				collectedAt: hoursAgo(3),
			},
			{
				name: "Blood culture",
				value: "Negative",
				range: "Negative",
				collectedAt: hoursAgo(8),
				previous: { value: "Negative", at: hoursAgo(40) },
			},
			{ name: "Fibrinogen", unit: "mg/dL", range: "200–400", status: "none" },
		],
	},
];

const meta = {
	title: "Data Display/Lab Results Table",
	component: LabResultsTable,
	parameters: {
		layout: "padded",
	},
	tags: ["autodocs"],
	args: {
		groups,
		onCopyResult: fn(),
	},
} satisfies Meta<typeof LabResultsTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Every column: the test and its range, the result and its flag, the previous result and when, the change (green toward
 * the range, the flag's color further out, muted otherwise), when it was collected, and its status.
 */
export const Default: Story = {};

/** Read only, as the Labs tab shows it: no `rowOf` and no `onCopyResult`, so no row menu and no "…" column. */
export const ReadOnly: Story = {
	args: { onCopyResult: undefined },
	play: async ({ canvasElement }) => {
		const table = within(within(canvasElement).getByRole("table"));
		await expect(table.queryAllByRole("button")).toHaveLength(0);
		await expect(table.queryByRole("columnheader", { name: "Actions" })).toBeNull();
	},
};

/** No group titles (`groupHeadings={false}`), as the Labs tab shows it under its group chips. */
export const WithoutGroupHeadings: Story = { args: { groupHeadings: false, onCopyResult: undefined } };

/**
 * Sortable headings (`sortable`), as the Labs tab: each panel sorts inside itself. Result sorts by its flag, critical
 * first and in range last, since tests in different units don't compare; a test with no result is last both ways. The
 * third click goes back to the order given.
 */
export const Sortable: Story = {
	args: { sortable: true, onCopyResult: undefined },
	play: async ({ canvasElement }) => {
		const table = within(within(canvasElement).getByRole("table"));
		const names = () => table.getAllByRole("row").slice(1).map((row) => row.firstElementChild?.textContent ?? "");
		const given = names();
		const result = table.getByRole("columnheader", { name: "Result" });
		const click = () => userEvent.click(within(result).getByRole("button"));
		await click();
		await expect(result).toHaveAttribute("aria-sort", "ascending");
		await expect(names()[0]).toBe("Chemistry");
		await click();
		await expect(result).toHaveAttribute("aria-sort", "descending");
		await expect(names().at(-1)).toMatch(/^Fibrinogen/);
		await click();
		await expect(result).toHaveAttribute("aria-sort", "none");
		await expect(names()).toEqual(given);
	},
};

/** One panel: its heading still names it. */
export const OneGroup: Story = { args: { groups: [groups[0]] } };

/**
 * Rows as toggles, for a page that ties the rows to something else on it (e.g. a chart): a mark before the name, the
 * selected fill while on, and the toggle in the "…" menu too. Click a row to toggle it. The Labs tab doesn't: its table
 * is read only (see ReadOnly).
 */
export const Toggles: Story = {
	render: (args) => {
		const [picked, setPicked] = React.useState<string[]>(["Lactate"]);
		const toggle = (name: string) => setPicked((current) => (current.includes(name) ? current.filter((item) => item !== name) : [...current, name]));
		return (
			<LabResultsTable
				{...args}
				rowOf={(result) => {
					if (result.value === undefined || Number.isNaN(Number.parseFloat(result.value))) return undefined;
					const on = picked.includes(result.name);
					return {
						onToggle: () => toggle(result.name),
						pressed: on,
						toggleLabel: "on the chart",
						toggleHint: on ? "Hide from the chart" : "Show on the chart",
						marker: (
							<span
								aria-hidden='true'
								className={
									on ? "h-0.5 w-4 rounded-full bg-chart-1" : "h-0.5 w-4 rounded-full bg-border-defined opacity-0 group-hover/row:opacity-100"
								}
							/>
						),
						actions: [
							{
								label: on ? "Hide from the chart" : "Show on the chart",
								icon: <ChartLineIcon />,
								onSelect: () => toggle(result.name),
							},
						],
					};
				}}
			/>
		);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const lactate = canvas.getByRole("button", {
			name: "Lactate, on the chart",
		});
		await expect(lactate).toHaveAttribute("aria-pressed", "true");
		await userEvent.click(canvas.getByRole("button", { name: "WBC, on the chart" }));
		await expect(canvas.getByRole("button", { name: "WBC, on the chart" })).toHaveAttribute("aria-pressed", "true");
	},
};

/** The "…" menu: Copy result puts the result on the clipboard as one line, then `onCopyResult`. */
export const RowMenu: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "More actions, Lactate" }));
		const body = within(canvasElement.ownerDocument.body);
		await expect(await body.findByRole("menuitem", { name: "Copy result" })).toBeInTheDocument();
	},
};

/** On a narrow container, Previous goes first, then Status, Change and Collected; the test and its result stay. */
export const Narrow: Story = {
	decorators: [
		(Story) => (
			<div className='w-[34rem]'>
				<Story />
			</div>
		),
	],
};

/** Every state together: flags, a change toward and away from range, pending, no result, corrected, a word result. */
export const AllVariants: Story = {
	render: (args) => (
		<div className='flex flex-col gap-8'>
			<LabResultsTable {...args} />
			<div className='w-[40rem]'>
				<LabResultsTable {...args} groups={[groups[1]]} />
			</div>
		</div>
	),
};
