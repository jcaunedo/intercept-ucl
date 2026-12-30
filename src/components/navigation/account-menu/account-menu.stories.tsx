import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ChevronDownIcon } from "lucide-react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { Button } from "@/components/buttons/button";
import samplePhoto3 from "@/components/data-display/avatar/images/sample-photo-3.png";

import { AccountMenu, type AccountMenuStatus, type AccountMenuWorkspace } from "./account-menu";

// The three workspaces (Left Nav Spec), each with its one line.
const workspaces: AccountMenuWorkspace[] = [
	{ id: "clinical", label: "Clinical", description: "Patients, alerts and messages" },
	{ id: "marketplace", label: "Marketplace", description: "Open shifts and coverage requests" },
	{ id: "administration", label: "Administration", description: "Operations, coverage and providers" },
];

const meta = {
	title: "Navigation/AccountMenu",
	component: AccountMenu,
	tags: ["autodocs"],
	parameters: { layout: "centered" },
	args: {
		children: (
			<Button variant='outline'>
				Joanna Smith
				<ChevronDownIcon aria-hidden='true' data-icon='inline-end' />
			</Button>
		),
		user: { name: "Joanna Smith", initials: "JS", src: samplePhoto3, tone: 1, role: "Intensivist" },
		status: "available",
		onStatusChange: fn(),
		workspaces,
		workspace: "clinical",
		onWorkspaceChange: fn(),
		shift: {
			hospitals: [
				{ label: "Alliance Community", count: 27, onSelect: fn() },
				{ label: "Bridgeport Valley", count: 31, onSelect: fn() },
				{ label: "Chadron Memorial", count: 27, onSelect: fn() },
				{ label: "Sidney Regional", count: 19, onSelect: fn() },
			],
			callQueues: [
				{ label: "Tele-ICU", count: 27, onSelect: fn() },
				{ label: "Rapid response", count: 19, onSelect: fn() },
			],
			callQueuesDescription:
				"Shared phone lines for calls from hospitals. Each call rings whoever is on shift and assigned to its queue.",
			ends: "Ends in 7h 58m",
		},
		onStartHandoff: fn(),
		preferences: {
			theme: "light",
			onThemeChange: fn(),
			monitoringView: "full",
			onMonitoringViewChange: fn(),
			alertSounds: true,
			onAlertSoundsChange: fn(),
		},
		onOpenProfile: fn(),
		onOpenShortcuts: fn(),
		shortcutsKey: "?",
		onSignOut: fn(),
		align: "center",
	},
	decorators: [
		(Story) => (
			<div className='flex h-[560px] items-start'>
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof AccountMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Everything in it: the user and their status, the three workspaces, Status, My shift, Start handoff, Preferences, Profile & credentials, Keyboard shortcuts and Sign out. */
export const Default: Story = {
	args: { defaultOpen: true },
};

/** A workspace can carry a tag after its name, for its scope or status. Intercept Live's three have none. */
export const WorkspaceTag: Story = {
	args: {
		defaultOpen: true,
		workspaces: workspaces.map((item) => (item.id === "administration" ? { ...item, tag: "Intercept only" } : item)),
	},
};

/** Picking a workspace switches to it and closes the menu. */
export const SwitchWorkspace: Story = {
	play: async ({ args, canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole("button", { name: /Joanna Smith/ }));
		await userEvent.click(await screen.findByRole("menuitemradio", { name: /Administration/ }));
		await expect(args.onWorkspaceChange).toHaveBeenCalledWith("administration");
		await expect(screen.queryByRole("menu")).toBeNull();
	},
};

/** Status is a submenu: Available, Busy or Away. The header's line follows it. */
export const ChangeStatus: Story = {
	render: function Render(args) {
		const [status, setStatus] = React.useState<AccountMenuStatus>("available");
		return <AccountMenu {...args} status={status} onStatusChange={setStatus} />;
	},
	play: async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole("button", { name: /Joanna Smith/ }));
		await userEvent.click(await screen.findByRole("menuitem", { name: /Status/ }));
		await userEvent.click(await screen.findByRole("menuitemradio", { name: "Away" }));
		await userEvent.click(within(canvasElement).getByRole("button", { name: /Joanna Smith/ }));
		await expect(await screen.findByRole("menuitem", { name: /Status\s*Away/ })).toBeInTheDocument();
	},
};

/** In a camera session the platform sets the status: it says so, and none of the three is picked. */
export const AutomaticStatus: Story = {
	args: { status: "in-camera", defaultOpen: true },
};

/** One workspace: no Workspace group (Left Nav Spec: people with one workspace never see the switcher). */
export const SingleWorkspace: Story = {
	args: { workspaces: [workspaces[0]], defaultOpen: true },
};

/**
 * My shift's hospitals and call queues open the user's shifts there: each counts their upcoming ones, and picking one
 * closes the menu.
 */
export const MyShift: Story = {
	play: async ({ args, canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole("button", { name: /Joanna Smith/ }));
		await userEvent.click(await screen.findByRole("menuitem", { name: /My shift/ }));
		await userEvent.click(await screen.findByRole("menuitem", { name: /^Chadron Memorial\s*, 27 upcoming shifts$/ }));
		const chadron = args.shift!.hospitals.find((item) => typeof item !== "string" && item.label === "Chadron Memorial");
		await expect(typeof chadron === "object" && chadron.onSelect).toHaveBeenCalled();
		await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
	},
};

/** Call queues says what it means in a tooltip, and screen readers read it with the group. */
export const CallQueuesMeaning: Story = {
	play: async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole("button", { name: /Joanna Smith/ }));
		await userEvent.click(await screen.findByRole("menuitem", { name: /My shift/ }));
		await expect(await screen.findByRole("group", { name: "Call queues" })).toHaveAccessibleDescription(/^Shared phone lines/);
		await userEvent.hover(screen.getByText("Call queues"));
		await expect(await screen.findByRole("tooltip")).toHaveTextContent(/^Shared phone lines for calls from hospitals/);
		await expect(screen.getByRole("menuitem", { name: /^Tele-ICU/ })).toBeVisible();
	},
};

/** Names alone, with nothing to open: My shift's hospitals and call queues are text. */
export const MyShiftAsText: Story = {
	args: { shift: { hospitals: ["Alliance Community", "Chadron Memorial"], callQueues: ["Tele-ICU"], ends: "Ends in 7h 58m" } },
	play: async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole("button", { name: /Joanna Smith/ }));
		await userEvent.click(await screen.findByRole("menuitem", { name: /My shift/ }));
		await waitFor(() => expect(screen.getByText("Chadron Memorial")).toBeVisible());
		await expect(screen.queryByRole("menuitem", { name: /Chadron Memorial/ })).toBeNull();
	},
};

/** Off shift: no My shift and no Start handoff. */
export const OffShift: Story = {
	args: { shift: undefined, defaultOpen: true },
};
