import { GitForkIcon, PlusIcon } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { Button } from "@/components/buttons/button";

import {
	CarePlanItem,
	CarePlanPathway,
	CarePlanProblemCard,
	CarePlanProblemSection,
	CarePlanSuggestion,
	carePlanGoalStatuses,
	carePlanInterventionStatuses,
} from "./care-plan-problem-card";

// Synthetic patient (PRD PC-180): new atrial fibrillation with a fast rate, rate controlled on diltiazem, as the Care
// Plan tab shows it (Intercept-Live Care Plan `440:22439`).

const latest = (label: string, value: string) => (
	<>
		{label}: <span className='text-foreground'>{value}</span>
	</>
);

const history = (
	<div className='flex flex-col gap-1'>
		<h4 className='text-sm font-semibold text-foreground'>History</h4>
		<ul className='flex flex-col'>
			<li className='flex items-start gap-4 border-y border-border py-2.5 text-sm'>
				<span className='w-28 shrink-0 text-muted-foreground tabular-nums'>8:10 AM</span>
				<span className='flex flex-col'>
					<span className='font-medium text-foreground'>Evaluated</span>
					<span className='text-muted-foreground'>Bedside nurse</span>
				</span>
			</li>
		</ul>
	</div>
);

const addButton = (label: string) => (
	<Button variant='neutral' size='sm'>
		<PlusIcon aria-hidden='true' />
		{label}
	</Button>
);

const goals = (
	<CarePlanProblemSection title='Goals' count={3} defaultOpen action={addButton("Add goal")}>
		<CarePlanItem
			title='Resting heart rate under 110 bpm'
			badges={[carePlanGoalStatuses.progressing, { label: "Needs review", variant: "yellow" }]}
			detail={latest("Latest HR", "88 bpm · 10:42 AM")}
		>
			<CarePlanSuggestion onDismiss={fn()} onRevise={fn()} onConfirm={fn()}>
				Resting heart rate has stayed under the 110 bpm target for the last 2 hours, most recently 96, 91 and 88 bpm.
				Consider marking this goal as met.
			</CarePlanSuggestion>
		</CarePlanItem>
		<CarePlanItem title='MAP 65 mmHg or more' badges={[carePlanGoalStatuses.met]} detail={latest("Latest MAP", "77 mmHg")} />
		<CarePlanItem title='Rate or rhythm control decided' badges={[carePlanGoalStatuses["not-assessed"]]} detail='Waiting on the echo' />
	</CarePlanProblemSection>
);

const interventions = (
	<CarePlanProblemSection title='Interventions' count={2} defaultOpen action={addButton("Add intervention")}>
		<CarePlanItem
			title='Diltiazem infusion'
			badges={[carePlanInterventionStatuses.active]}
			detail='Treatment · 10 mg/h · Supports the heart rate goal'
		/>
		<CarePlanItem
			title='Continuous telemetry'
			badges={[carePlanInterventionStatuses.active]}
			detail='Monitoring · Alarm over 130 · Supports the heart rate and MAP goals'
		/>
	</CarePlanProblemSection>
);

const investigations = (
	<CarePlanProblemSection title='Investigations' count={2}>
		<CarePlanItem title='TSH' badges={[{ label: "Collected", variant: "blue" }]} detail='Lab · Collected 4 h ago, result pending' />
		<CarePlanItem title='Transthoracic echo' badges={[{ label: "Scheduled", variant: "secondary" }]} detail='Imaging' />
	</CarePlanProblemSection>
);

const pathways = (
	<CarePlanProblemSection title='Pathways' count={1}>
		<CarePlanItem
			title='Rate control pathway'
			badges={[{ label: "Recommended", variant: "yellow" }]}
			detail='2 orders waiting for your review · Reference protocol, atrial fibrillation rate control (configurable per hospital)'
		>
			<Button variant='outline' size='sm' className='self-start'>
				<GitForkIcon aria-hidden='true' />
				Review pathway
			</Button>
		</CarePlanItem>
	</CarePlanProblemSection>
);

const meta = {
	title: "Cards/CarePlanProblemCard",
	component: CarePlanProblemCard,
	parameters: { layout: "padded" },
	tags: ["autodocs"],
	args: {
		problem: "New atrial fibrillation with rapid ventricular response",
		status: "progressing",
		goals: { met: 1, total: 3 },
		toReview: 2,
		details: history,
	},
} satisfies Meta<typeof CarePlanProblemCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Figma's card: Goals and Interventions open, a suggested progress to confirm, Investigations and Pathways closed. */
export const Default: Story = {
	args: {
		children: (
			<>
				{goals}
				{interventions}
				{investigations}
				{pathways}
			</>
		),
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const history = canvas.getByRole("button", { name: "View history" });
		await expect(history).toHaveAttribute("aria-haspopup", "dialog");
		await userEvent.click(history);
		const body = within(canvasElement.ownerDocument.body);
		const dialog = await body.findByRole("dialog");
		await waitFor(() => expect(within(dialog).getByText("Evaluated")).toBeVisible());
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
		const investigationsRow = canvas.getByRole("button", { name: /Investigations/ });
		await expect(investigationsRow).toHaveAttribute("aria-expanded", "false");
		await userEvent.click(investigationsRow);
		await waitFor(() => expect(canvas.getByText("TSH")).toBeVisible());
	},
};

/** Every section closed: the card's rows to scan, as Figma's second card. */
export const SectionsClosed: Story = {
	args: {
		problem: "Stroke prevention",
		goals: { met: 1, total: 2 },
		toReview: 0,
		children: (
			<>
				<CarePlanProblemSection title='Goals' count={2}>
					<CarePlanItem title='Anticoagulation started' badges={[carePlanGoalStatuses.met]} detail='Apixaban, CHA₂DS₂-VASc 2' />
					<CarePlanItem title='No bleeding' badges={[carePlanGoalStatuses.progressing]} detail={latest("Latest hemoglobin", "13.1 g/dL")} />
				</CarePlanProblemSection>
				<CarePlanProblemSection title='Interventions' count={1}>
					<CarePlanItem title='Apixaban' badges={[carePlanInterventionStatuses.active]} detail='Treatment · 5 mg by mouth twice a day' />
				</CarePlanProblemSection>
			</>
		),
	},
};

/** Collapsed to its header: the problem, its goals in short, what waits for review and its progress. */
export const Collapsed: Story = {
	args: { ...Default.args, defaultOpen: false },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const toggle = canvas.getByRole("button", { name: "Expand" });
		await expect(toggle).toHaveAttribute("aria-expanded", "false");
		await userEvent.click(toggle);
		await expect(canvas.getByRole("button", { name: "Collapse" })).toHaveAttribute("aria-expanded", "true");
		// A click anywhere on the header does the same: on the heading, then on the goal count.
		await userEvent.click(canvas.getByRole("heading", { level: 3 }));
		await expect(canvas.getByRole("button", { name: "Expand" })).toHaveAttribute("aria-expanded", "false");
		await userEvent.click(canvas.getByText(/goals met/));
		await expect(canvas.getByRole("button", { name: "Collapse" })).toHaveAttribute("aria-expanded", "true");
		// View history opens its modal and leaves the card open.
		await userEvent.click(canvas.getByRole("button", { name: "View history" }));
		const body = within(canvasElement.ownerDocument.body);
		await body.findByRole("dialog");
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
		await expect(canvas.getByRole("button", { name: "Collapse" })).toHaveAttribute("aria-expanded", "true");
	},
};

/** Each progress: Not progressing red, Progressing teal, Met green. */
export const Statuses: Story = {
	render: () => (
		<div className='flex flex-col gap-4'>
			<CarePlanProblemCard problem='Septic shock from community-acquired pneumonia' status='not-progressing' goals={{ met: 0, total: 2 }} />
			<CarePlanProblemCard problem='New atrial fibrillation with rapid ventricular response' status='progressing' goals={{ met: 1, total: 3 }} toReview={1} />
			<CarePlanProblemCard problem='Obstructive sleep apnea' status='met' goals={{ met: 1, total: 1 }} />
		</div>
	),
};

/** A pathway on its own, outside a problem's card: suggested (dashed, Review pathway), and sent (solid, Open pathway, what it runs under it). */
export const Pathways: Story = {
	render: () => (
		<div className='flex max-w-lg flex-col gap-4 rounded-avatar-square border border-border-muted bg-background-soft p-4'>
			<CarePlanPathway
				title='Hypotension pathway'
				status={{ label: "Recommended", variant: "yellow" }}
				suggested
				line='3 orders waiting for your review'
				extra='Reference protocol, hypotension (configurable per hospital)'
				action={{ label: "Review pathway", onSelect: fn() }}
			/>
			<CarePlanPathway
				title='Sepsis bundle, hour 1'
				status={{ label: "In progress", variant: "green" }}
				line='Co-signed by Dr. Tom Weller · 1:31 PM. Orders active.'
				extra='4 orders · 1 edited'
				action={{ label: "Open pathway", onSelect: fn() }}
			>
				<p className='text-sm font-medium text-info'>Hour-1 sepsis bundle · 3 of 5 done · 22 min left</p>
			</CarePlanPathway>
		</div>
	),
};
