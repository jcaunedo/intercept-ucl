import type { Meta, StoryObj } from "@storybook/react-vite";

import { GridSection } from "./grid-section";

const meta = {
	title: "Data Display/Grid Section",
	component: GridSection,
	parameters: {
		layout: "padded",
	},
	tags: ["autodocs"],
	args: { children: "Chemistry" },
} satisfies Meta<typeof GridSection>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A section's name across a grid. */
export const Default: Story = {};

/** Between rows, as LabResultsTable and TimelineGrid use it. */
export const BetweenRows: Story = {
	render: () => (
		<div className='flex flex-col'>
			<GridSection>Chemistry</GridSection>
			{["Lactate", "Creatinine"].map((name) => (
				<div key={name} className='flex h-10 items-center border-b border-border px-3 text-sm font-semibold'>
					{name}
				</div>
			))}
			<GridSection>Hematology</GridSection>
			<div className='flex h-10 items-center border-b border-border px-3 text-sm font-semibold'>WBC</div>
		</div>
	),
};

/** In a table: the band's styles on a `<th scope='rowgroup'>` (`asChild`). */
export const InTable: Story = {
	render: () => (
		<table className='w-full border-collapse text-sm'>
			<tbody>
				<tr>
					<GridSection asChild>
						<th scope='rowgroup' colSpan={2}>
							Chemistry
						</th>
					</GridSection>
				</tr>
				<tr className='border-b border-border'>
					<td className='h-10 px-3 font-semibold'>Lactate</td>
					<td className='px-3'>4.1 mmol/L</td>
				</tr>
			</tbody>
		</table>
	),
};

/** Every use together. */
export const AllVariants: Story = {
	render: () => (
		<div className='flex flex-col gap-6'>
			<GridSection>Monitoring</GridSection>
			<GridSection>Labs</GridSection>
		</div>
	),
};
