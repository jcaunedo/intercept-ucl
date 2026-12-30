import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { sampleHospitals, sampleShift, sampleShiftEndsAt, sampleTeam, sampleUser } from "../sample-data/sample-workspace";
import { sampleShiftHandoff } from "../shift-handoff/sample-data/sample-shift-handoff";
import { samplePatients } from "../sample-data/sample-census";
import { sampleMonitoringAlerts, sampleMonitoringPatients } from "../monitoring/sample-data/sample-monitoring";
import { Schedule } from "./schedule";
import { clearPrototypeLocation } from "../sample-data/prototype-links";
import { sampleOpenShifts, sampleScheduleShifts } from "./sample-data/sample-schedule";

// The Schedule layout (`schedule.tsx`): Intercept Live's shell opened on Schedule, so the Sidebar, the header and the
// account menu are the app's. Its content is `SchedulePanel`.
const meta = {
	title: "Layouts/Intercept Live/Schedule",
	component: Schedule,
	parameters: {
		layout: "fullscreen",
		// The layouts' sample data is large: Storybook's generated code snippet serialized it on every load (megabytes, a
		// freeze of a few seconds while the page was in use), so the snippet is the story's source instead.
		docs: { source: { type: "code" } },
	},
	beforeEach: () => clearPrototypeLocation({ onlyInTests: true }),
	args: {
		hospitals: sampleHospitals,
		patients: sampleMonitoringPatients,
		alerts: sampleMonitoringAlerts,
		censusPatients: samplePatients,
		user: sampleUser,
		unreadMessages: 3,
		shiftEndsAt: sampleShiftEndsAt,
		shift: sampleShift,
		shiftHandoff: sampleShiftHandoff,
		team: sampleTeam,
		onTeamAction: fn(),
		schedule: {
			shifts: sampleScheduleShifts,
			openShifts: sampleOpenShifts,
			onShiftAction: fn(),
			onNewRequest: fn(),
		},
	},
} satisfies Meta<typeof Schedule>;

export default meta;
type Story = StoryObj<typeof meta>;

const todayLabel = () =>
	new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

/**
 * The month on screen, today marked. Each day shows its shifts as chips in their type's color (Day, Night, On call,
 * Time off), dashed while still a draft; a chip opens the shift's details. The rail (from lg up) jumps to a day and
 * filters by shift type and hospital.
 */
export const Default: Story = {
	play: async ({ canvas, userEvent }) => {
		const month = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
		await expect(await canvas.findByRole("heading", { level: 1, name: month })).toBeVisible();
		// Today is a day shift: its details name the hospitals it covers and offer a swap.
		const today = canvas.getByRole("button", { name: new RegExp(`^${todayLabel()}, today`) });
		await expect(today).toHaveAttribute("aria-current", "date");
		const chip = canvas.getAllByRole("button", { name: /^Day shift, / })
			.find((button) => button.closest("li")?.contains(today));
		await userEvent.click(chip!);
		const details = within(await screen.findByRole("dialog"));
		// The popover fades in, so wait for it.
		await waitFor(() => expect(details.getByRole("button", { name: "Request swap" })).toBeVisible());
		await expect(details.getByText("Chadron Memorial")).toBeVisible();
		// Call queues says what it means, once it's reached and not as the details open.
		await expect(screen.queryByRole("tooltip")).toBeNull();
		await userEvent.tab();
		await expect(details.getByText("Call queues")).toHaveFocus();
		await expect(await screen.findByRole("tooltip")).toHaveTextContent(/^Shared phone lines/);
	},
};

/** A week on a 24-hour grid, scrolled to 6 AM: each shift a block from start to end, nights running into the next day. */
export const Week: Story = {
	args: { schedule: { ...meta.args.schedule, defaultView: "week" } },
	play: async ({ canvas, userEvent }) => {
		await expect(await canvas.findByRole("tab", { name: "Week", selected: true })).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Next week" }));
		await userEvent.click(canvas.getByRole("button", { name: "Today" }));
		await expect(canvas.getAllByRole("button", { name: /^Day shift, / }).length).toBeGreaterThan(0);
	},
};

/** One day on the 24-hour grid. A day in the month view opens here. */
export const Day: Story = {
	args: { schedule: { ...meta.args.schedule, defaultView: "day" } },
};

/** Picks a hospital or call queue in the account menu's My shift, and returns the upcoming shifts it counts there. */
async function pickInMyShift(name: string) {
	await userEvent.click(await screen.findByRole("button", { name: /^Joanna Smith/ }));
	await userEvent.click(await screen.findByRole("menuitem", { name: /^My shift/ }));
	const item = await screen.findByRole("menuitem", { name: new RegExp(`^${name}`) });
	const count = Number(item.textContent?.match(/, (\d+) upcoming/)?.[1]);
	await userEvent.click(item);
	await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
	return count;
}

/**
 * The account menu's My shift: a hospital opens My shifts on that hospital alone, a call queue on the shifts that answer
 * it, from any page and also with Schedule already open. A line under the toolbar says what's shown and how many upcoming
 * shifts, the number the menu counts; Show all shifts clears it.
 */
export const FromMyShift: Story = {
	args: { defaultPage: "Monitoring" },
	play: async ({ canvas }) => {
		const sidney = await pickInMyShift("Sidney Regional");
		await expect(sidney).toBeGreaterThan(0);
		await expect(await canvas.findByText(`${sidney} upcoming shifts at Sidney Regional`)).toBeInTheDocument();
		await expect(canvas.getByRole("tab", { name: "My shifts", selected: true })).toBeVisible();
		await expect(canvas.getByRole("checkbox", { name: "Sidney Regional" })).toBeChecked();
		await expect(canvas.getByRole("checkbox", { name: "Chadron Memorial" })).not.toBeChecked();

		// With Schedule open, a queue replaces the hospital.
		const queue = await pickInMyShift("Rapid response");
		await expect(await canvas.findByText(`${queue} upcoming shifts in the Rapid response queue`)).toBeInTheDocument();
		await expect(canvas.getByRole("checkbox", { name: "Chadron Memorial" })).toBeChecked();
		await expect(canvas.getByRole("checkbox", { name: "Tele-ICU" })).not.toBeChecked();

		await userEvent.click(canvas.getByRole("button", { name: "Show all shifts" }));
		await expect(canvas.getByRole("checkbox", { name: "Tele-ICU" })).toBeChecked();
		await waitFor(() => expect(canvas.queryByText(/in the Rapid response queue/)).toBeNull());
	},
};

/** Booking an open shift adds it to the account menu's count for its hospital. */
export const BookingCountsInMyShift: Story = {
	args: { schedule: { ...meta.args.schedule, defaultView: "week" } },
	play: async ({ canvas }) => {
		const before = await pickInMyShift("Sidney Regional");
		await userEvent.click(canvas.getByRole("tab", { name: /^Open shifts/ }));
		let block = canvas.queryAllByRole("button", { name: /Open shift$/ })[0];
		for (let week = 0; !block && week < 5; week++) {
			await userEvent.click(canvas.getByRole("button", { name: "Next week" }));
			block = canvas.queryAllByRole("button", { name: /Open shift$/ })[0];
		}
		await userEvent.click(block!);
		await userEvent.click(await screen.findByRole("button", { name: "Book this shift" }));
		await expect(await pickInMyShift("Sidney Regional")).toBe(before + 1);
		await expect(await canvas.findByText(`${before + 1} upcoming shifts at Sidney Regional`)).toBeInTheDocument();
	},
};

/**
 * Open shifts: only those the clinician is eligible for, dashed. Book this shift books it at once: it leaves Open shifts
 * (one fewer in the tab's count) and is in My shifts.
 */
export const OpenShifts: Story = {
	args: { schedule: { ...meta.args.schedule, defaultTab: "open", defaultView: "week" } },
	play: async ({ canvas, userEvent, args }) => {
		const tab = await canvas.findByRole("tab", { name: /^Open shifts/, selected: true });
		await expect(tab).toBeVisible();
		const before = Number(tab.getAttribute("aria-label")?.match(/(\d+) you can take/)?.[1]);
		// Week by week until an open shift is on screen.
		let block = canvas.queryAllByRole("button", { name: /Open shift$/ })[0];
		for (let week = 0; !block && week < 5; week++) {
			await userEvent.click(canvas.getByRole("button", { name: "Next week" }));
			block = canvas.queryAllByRole("button", { name: /Open shift$/ })[0];
		}
		await userEvent.click(block!);
		await userEvent.click(await screen.findByRole("button", { name: "Book this shift" }));
		await waitFor(() => expect(args.schedule?.onShiftAction).toHaveBeenCalledWith(expect.any(String), "pick-up"));
		await expect(tab).toHaveAttribute("aria-label", `Open shifts, ${before - 1} you can take`);
	},
};

/**
 * Where policy requires the coordinator to approve each open shift taken (`bookingApproval`): Request this shift, then
 * the shift reads "Requested, waiting for approval" and leaves the tab's count.
 */
export const OpenShiftsWithApproval: Story = {
	args: { schedule: { ...meta.args.schedule, defaultTab: "open", defaultView: "week", bookingApproval: true } },
	play: async ({ canvas, userEvent, args }) => {
		await expect(await canvas.findByRole("tab", { name: /^Open shifts/, selected: true })).toBeVisible();
		let block = canvas.queryAllByRole("button", { name: /Open shift$/ })[0];
		for (let week = 0; !block && week < 5; week++) {
			await userEvent.click(canvas.getByRole("button", { name: "Next week" }));
			block = canvas.queryAllByRole("button", { name: /Open shift$/ })[0];
		}
		await userEvent.click(block!);
		await userEvent.click(await screen.findByRole("button", { name: "Request this shift" }));
		await waitFor(() => expect(args.schedule?.onShiftAction).toHaveBeenCalledWith(expect.any(String), "pick-up"));
	},
};

/** New request asks the coordinator for time off, a swap or availability. */
export const NewRequest: Story = {
	play: async ({ canvas, userEvent, args }) => {
		await userEvent.click(await canvas.findByRole("button", { name: "New request" }));
		await userEvent.click(await screen.findByRole("menuitem", { name: "Time off" }));
		await expect(args.schedule?.onNewRequest).toHaveBeenCalledWith("time-off");
	},
};

/** No open shifts the clinician can take. */
export const NoOpenShifts: Story = {
	args: { schedule: { ...meta.args.schedule, openShifts: [], defaultTab: "open" } },
	play: async ({ canvas }) => {
		await expect(await canvas.findByText("No open shifts you can take right now.")).toBeVisible();
	},
};
