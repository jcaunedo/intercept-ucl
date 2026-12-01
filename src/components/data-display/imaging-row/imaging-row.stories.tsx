import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";

import { Badge } from "@/components/data-display/badge";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/data-display/table";

import { ImagingRow, type ImagingRowProps } from "./imaging-row";

const chestXray: ImagingRowProps = {
	study: "Chest X-ray, 2 views",
	date: "Nov 28, 10:56 PM",
	status: "Final",
	impression: "Right lower lobe pneumonia.",
	readBy: "Neil Carver, MD, Teleradiology",
	parts: [{ heading: "Findings", lines: ["Consolidation in the right lower lobe with air bronchograms. No effusion. Heart size normal."] }],
	history: [
		{ label: "Preliminary read", when: "Nov 28, 11:30 PM", by: "Neil Carver, MD, Teleradiology" },
		{ label: "Final read", when: "Nov 29, 7:10 AM", by: "Neil Carver, MD, Teleradiology" },
	],
};

const abdominalCt: ImagingRowProps = {
	study: "CT abdomen and pelvis, with contrast",
	date: "Nov 28, 3:26 AM",
	status: "Final",
	impression:
		"1. Perforated sigmoid diverticulitis with free air under the diaphragm.\n2. 4.1 × 3.2 cm rim-enhancing pelvic collection, likely an abscess.\n3. No bowel obstruction.",
	readBy: "Farah Hadley, MD, Radiology",
	parts: [
		{ heading: "Indication", lines: ["65-year-old woman with lower abdominal pain, fever and guarding."] },
		{ heading: "Comparison", lines: ["CT abdomen and pelvis, 2022."] },
		{
			heading: "Findings",
			lines: [
				"Liver: Normal size. No focal lesion.",
				"Kidneys and ureters: Normal enhancement. No hydronephrosis or stones.",
				"Bowel: Sigmoid wall thickening with surrounding fat stranding and a focal wall defect.",
				"Peritoneum: Free air under the diaphragm. 4.1 × 3.2 cm rim-enhancing collection beside the sigmoid.",
			],
		},
	],
};

/** The table the rows sit in: a flat header, the Chart's 12px edges and a rule between columns. */
function ReportsTable({ children }: { children: React.ReactNode }) {
	return (
		<Table size='sm' className='min-w-[40rem] table-fixed [--table-edge:0.75rem] [--table-head-h:2.125rem] [--table-head-py:0]'>
			<colgroup>
				<col className='w-75' />
				<col />
				<col />
			</colgroup>
			<TableHeader variant='flat'>
				<TableRow className='hover:bg-transparent'>
					<TableHead scope='col' className='font-medium'>
						Study
					</TableHead>
					<TableHead scope='col' className='border-l border-border font-medium'>
						Date
					</TableHead>
					<TableHead scope='col' className='border-l border-border font-medium'>
						Status
					</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>{children}</TableBody>
		</Table>
	);
}

const meta = {
	title: "Data Display/Imaging Row",
	component: ImagingRow,
	parameters: { layout: "padded" },
	tags: ["autodocs"],
	args: chestXray,
	decorators: [
		(Story) => (
			<ReportsTable>
				<Story />
			</ReportsTable>
		),
	],
} satisfies Meta<typeof ImagingRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Closed: the impression on one line in the bar, who read it on the right. The bar opens the report. */
export const Default: Story = {
	play: async ({ canvas }) => {
		const bar = canvas.getByRole("button", { name: /Impression: Right lower lobe pneumonia/ });
		await expect(bar).toHaveAttribute("aria-expanded", "false");
		await userEvent.click(bar);
		await expect(bar).toHaveAttribute("aria-expanded", "true");
		// The parts open with Expand (height and opacity), so wait for them.
		const findings = await canvas.findByText(/air bronchograms/);
		await waitFor(() => expect(findings).toBeVisible());
		await userEvent.click(bar);
		await waitFor(() => expect(canvas.queryByText(/air bronchograms/)).toBeNull());
		// The history icon opens the report's reads.
		await userEvent.click(canvas.getByRole("button", { name: "History of Chest X-ray, 2 views report" }));
		const history = within(await screen.findByRole("dialog"));
		await waitFor(() => expect(history.getByText("Final read")).toBeVisible());
	},
};

/** Open: the bar becomes a card with the report's parts under the impression. */
export const Expanded: Story = { args: { defaultOpen: true } };

/** A long report: a numbered impression (one line while closed) and organ-by-organ findings. */
export const LongReport: Story = { args: { ...abdominalCt, defaultOpen: true } };

/** Still being read: Preliminary, no findings yet, so the bar doesn't open; no history icon without a history. */
export const Preliminary: Story = {
	args: { study: "CT head, without contrast", status: "Preliminary", impression: "No acute intracranial hemorrhage.", parts: [], history: undefined, readBy: undefined },
};

/** Added in Intercept this session, with its badge after the study. */
export const Added: Story = {
	args: {
		marker: (
			<Badge variant='secondary' size='xs'>
				Added in Intercept
			</Badge>
		),
		history: undefined,
		readBy: undefined,
		parts: [],
		status: "Preliminary",
	},
};

/** Every state together: closed, open, a long report open, and one that can't open. */
export const AllVariants: Story = {
	render: () => (
		<>
			<ImagingRow {...chestXray} />
			<ImagingRow {...chestXray} defaultOpen />
			<ImagingRow {...abdominalCt} defaultOpen />
			<ImagingRow study='CT head, without contrast' date='Today, 6:25 AM' status='Preliminary' impression='No acute intracranial hemorrhage.' />
		</>
	),
};
