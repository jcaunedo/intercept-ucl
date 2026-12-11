import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { TimelineGrid, type TimelineEvent, type TimelineLane, type TimelinePoint } from "./timeline-grid";

const MINUTE = 60_000;
const now = Math.floor(Date.now() / MINUTE) * MINUTE;
const at = (minutesAgo: number) => new Date(now - minutesAgo * MINUTE).toISOString();

/** A reading every `step` minutes over the last `span` minutes, from `value(minutesAgo)`. */
const series = (span: number, step: number, value: (minutesAgo: number) => number | null): TimelinePoint[] =>
	Array.from({ length: span / step + 1 }, (_, index) => {
		const ago = span - index * step;
		return { at: at(ago), value: value(ago) };
	});

// One septic patient's last 13 hours: a climbing heart rate, a falling MAP with its range, a rising pressor, two
// lactates and a run of fingerstick glucoses.
const lanes: TimelineLane[] = [
	{
		id: "hr",
		group: "monitor",
		label: "HR",
		unit: "bpm",
		kind: "line",
		color: "heart",
		source: "Monitor",
		limits: { low: 50, high: 120 },
		points: series(780, 10, (ago) => Math.round(128 - ago / 25 + Math.sin(ago / 40) * 3)),
	},
	{
		id: "map",
		group: "monitor",
		label: "MAP",
		unit: "mmHg",
		kind: "band",
		color: "pressure",
		source: "Monitor",
		limits: { low: 65 },
		points: series(780, 10, (ago) => {
			const value = Math.round(58 + ago / 60);
			return value;
		}).map((point) => ({ ...point, high: (point.value ?? 0) + 24, low: (point.value ?? 0) - 12 })),
	},
	{
		id: "spo2",
		group: "monitor",
		label: "SpO₂",
		unit: "%",
		kind: "line",
		color: "oxygen",
		source: "Monitor",
		limits: { low: 90 },
		// A gap: the probe was off for 40 minutes.
		points: series(780, 10, (ago) => (ago > 100 && ago < 140 ? null : Math.round(89 + Math.min(ago, 300) / 60))),
	},
	{
		id: "norepinephrine",
		group: "pump",
		label: "Norepinephrine",
		unit: "mcg/kg/min",
		kind: "step",
		color: "infusion",
		source: "Pump",
		decimals: 2,
		points: [
			{ at: at(900), value: 0.05 },
			{ at: at(480), value: 0.08 },
			{ at: at(240), value: 0.15 },
			{ at: at(60), value: 0.22 },
		],
	},
	{
		id: "fio2",
		group: "ventilator",
		label: "FiO₂",
		unit: "%",
		kind: "step",
		color: "fio2",
		source: "Ventilator",
		points: [
			{ at: at(900), value: 40 },
			{ at: at(90), value: 60 },
		],
	},
	{
		id: "lactate",
		group: "labs",
		label: "Lactate",
		unit: "mmol/L",
		kind: "dots",
		color: "lab",
		source: "Lab",
		limits: { high: 2 },
		showValues: true,
		decimals: 1,
		points: [
			{ at: at(420), value: 2.2 },
			{ at: at(75), value: 4.1 },
		],
	},
	{
		id: "fingerstick",
		group: "labs",
		label: "Fingerstick glucose",
		unit: "mg/dL",
		kind: "dots",
		color: "lab-2",
		source: "Point of care",
		limits: { high: 180 },
		showValues: true,
		points: series(720, 60, (ago) => 165 + Math.round(Math.cos(ago / 90) * 18)),
	},
];

const events: TimelineEvent[] = [
	{ id: "c1", at: at(690), kind: "care", label: "Blood cultures drawn" },
	{ id: "d1", at: at(480), kind: "drip", label: "Norepinephrine up to 0.08 mcg/kg/min" },
	{ id: "l1", at: at(420), kind: "lab", label: "Lactate 2.2 mmol/L" },
	{ id: "v1", at: at(90), kind: "ventilator", label: "FiO₂ 40 → 60%" },
	{ id: "l2", at: at(75), kind: "lab", label: "Lactate 4.1 mmol/L" },
	{ id: "d2", at: at(60), kind: "drip", label: "Norepinephrine up to 0.22 mcg/kg/min" },
	{ id: "n1", at: at(58), kind: "note", label: "Progress note signed" },
	{ id: "c2", at: at(56), kind: "care", label: "Repositioned" },
	{ id: "a1", at: at(8), kind: "alert", label: "Sepsis candidate", severity: "critical", alertId: "alert-1" },
];

const meta = {
	title: "Data Display/TimelineGrid",
	component: TimelineGrid,
	parameters: {
		layout: "padded",
	},
	tags: ["autodocs"],
	args: {
		lanes,
		events,
		windowStart: now - 720 * MINUTE,
		windowEnd: now,
		tickMinutes: 120,
		keyStep: 10,
		label: "Last 12 h",
		now,
		lastViewedAt: at(150),
		liveVitals: { hr: 129, spo2: 89, map: 58, systolic: 81, diastolic: 46, rr: 24 },
		onOpenAlert: fn(),
	},
} satisfies Meta<typeof TimelineGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Values after the plot; the crosshair reads every lane with the arrow keys, and Previous follows it. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const grid = canvas.getByRole("group", { name: /Timeline chart/ });
		await waitFor(() => expect(canvas.getAllByText("Previous").length).toBeGreaterThan(0));
		grid.focus();
		await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
		// The crosshair's moment takes Previous's place in the head.
		await waitFor(() => expect(canvas.queryByText("Previous")).toBeNull());
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(canvas.getByText("Previous")).toBeInTheDocument());
	},
};

/** An open alert's bell is a button that opens it. */
export const OpenAlert: Story = {
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		const bell = await canvas.findByRole("button", { name: /Sepsis candidate\. Open alert/ });
		await userEvent.click(bell);
		await expect(args.onOpenAlert).toHaveBeenCalledWith("alert-1");
	},
};

const openConsult = fn();

/** An event with `onSelect` is a button too, named by `selectLabel`: e.g. a specialist consult's step opens its card. */
export const SelectEvent: Story = {
	args: {
		events: [
			...events,
			{
				id: "s1",
				at: at(300),
				kind: "care",
				label: "Neurology consult: Recommendation 1 delivered",
				onSelect: openConsult,
				selectLabel: "Open consult",
			},
		],
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(await canvas.findByRole("button", { name: /Recommendation 1 delivered\. Open consult/ }));
		await expect(openConsult).toHaveBeenCalled();
	},
};

/** Previous and Now between each lane's name and its plot (`valuesSide='left'`; Patient details' side toggle picks it). */
export const ValuesLeft: Story = {
	args: { valuesSide: "left" },
};

/** Scrolled back: the window's span names the head, and a sideways swipe or the arrow keys past an edge move it. */
export const ScrollThroughTime: Story = {
	render: function Render(args) {
		const [windowEnd, setWindowEnd] = React.useState(now - 120 * MINUTE);
		const format = (moment: number) =>
			new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(moment));
		const windowStart = windowEnd - 720 * MINUTE;
		return (
			<TimelineGrid
				{...args}
				windowStart={windowStart}
				windowEnd={windowEnd}
				label={windowEnd >= now ? "Last 12 h" : `${format(windowStart)} – ${format(windowEnd)}`}
				onWindowEndChange={setWindowEnd}
			/>
		);
	},
};

/** A shorter window: 1 h with a tick every 10 minutes. */
export const OneHour: Story = {
	args: { windowStart: now - 60 * MINUTE, tickMinutes: 10, keyStep: 1, label: "Last 1 h" },
};

/** Before the first client render there's no clock: Now reads the latest reading, without its time. */
export const NoClock: Story = {
	args: { now: null },
};

/** The page's filters left no lanes. */
export const Empty: Story = {
	args: { lanes: [], emptyText: "No values match these filters." },
};

/** Every layout together. */
export const AllVariants: Story = {
	render: (args) => (
		<div className='flex flex-col gap-10'>
			<TimelineGrid {...args} />
			<TimelineGrid {...args} valuesSide='left' />
			<TimelineGrid {...args} lanes={[]} emptyText='No values match these filters.' />
		</div>
	),
};
