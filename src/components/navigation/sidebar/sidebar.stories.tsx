import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, within } from "storybook/test";
import {
	BookOpenTextIcon,
	BriefcaseBusinessIcon,
	BuildingIcon,
	CalendarCheckIcon,
	CalendarIcon,
	ChartColumnIcon,
	CircleUserIcon,
	ContactIcon,
	FileTextIcon,
	HomeIcon,
	InboxIcon,
	LifeBuoyIcon,
	ListCheckIcon,
	MenuIcon,
	MessageCircleTextIcon,
	PlusIcon,
	RadarIcon,
	SettingsIcon,
	ShieldCheckIcon,
	SparklesIcon,
	SquareActivityIcon,
	Undo2Icon,
	UsersIcon,
} from "lucide-react";

import { BookOpenTextSolidIcon } from "@/components/icons/book-open-text-solid-icon";
import { BriefcaseBusinessSolidIcon } from "@/components/icons/briefcase-business-solid-icon";
import { BuildingSolidIcon } from "@/components/icons/building-solid-icon";
import { FileTextSolidIcon } from "@/components/icons/file-text-solid-icon";
import { UsersSolidIcon } from "@/components/icons/users-solid-icon";
import { CalendarCheckSolidIcon } from "@/components/icons/calendar-check-solid-icon";
import { CalendarSolidIcon } from "@/components/icons/calendar-solid-icon";
import { ChartColumnSolidIcon } from "@/components/icons/chart-column-solid-icon";
import { CircleUserSolidIcon } from "@/components/icons/circle-user-solid-icon";
import { ContactSolidIcon } from "@/components/icons/contact-solid-icon";
import { HomeSolidIcon } from "@/components/icons/home-solid-icon";
import { InboxSolidIcon } from "@/components/icons/inbox-solid-icon";
import { LifeBuoySolidIcon } from "@/components/icons/life-buoy-solid-icon";
import { ListCheckSolidIcon } from "@/components/icons/list-check-solid-icon";
import { MessageCircleTextSolidIcon } from "@/components/icons/message-circle-text-solid-icon";
import { RadarSolidIcon } from "@/components/icons/radar-solid-icon";
import { SettingsSolidIcon } from "@/components/icons/settings-solid-icon";
import { ShieldCheckSolidIcon } from "@/components/icons/shield-check-solid-icon";
import { SparklesSolidIcon } from "@/components/icons/sparkles-solid-icon";
import { SquareActivitySolidIcon } from "@/components/icons/square-activity-solid-icon";
import {
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
} from "@/components/overlays/dropdown-menu";
import { Sidebar, SidebarMenuButton, type SidebarNavItem } from "./sidebar";

// Each workspace passes its own items (intercept.ds `sidebar` Role=Clinical, Marketplace, Administration; Left Nav Spec,
// PRD Sidebar). Solid icons show while an item is active. lucide has no AI
// icon for Ask Intercept; Sparkles stands in.
const ask: SidebarNavItem = { icon: SparklesIcon, activeIcon: SparklesSolidIcon, label: "Ask Intercept" };

const clinicalGroups: SidebarNavItem[][] = [
	[ask],
	[
		{ icon: SquareActivityIcon, activeIcon: SquareActivitySolidIcon, label: "Monitoring" },
		{ icon: InboxIcon, activeIcon: InboxSolidIcon, label: "Inbox" },
		{ icon: MessageCircleTextIcon, activeIcon: MessageCircleTextSolidIcon, label: "Messages" },
		{ icon: ListCheckIcon, activeIcon: ListCheckSolidIcon, label: "Protocols" },
	],
	[
		{ icon: CircleUserIcon, activeIcon: CircleUserSolidIcon, label: "Patients" },
		{ icon: CalendarIcon, activeIcon: CalendarSolidIcon, label: "Schedule" },
		{ icon: ChartColumnIcon, activeIcon: ChartColumnSolidIcon, label: "Analytics" },
	],
];

// The hospital side's Marketplace sidebar: Requests is where it lands. No Open shifts: a hospital's open shifts are its
// Requests' Open shifts filter (PRD Marketplace MKT-031). intercept.ds doesn't draw this side yet.
const marketplaceGroups: SidebarNavItem[][] = [
	[ask],
	[
		{ icon: BriefcaseBusinessIcon, activeIcon: BriefcaseBusinessSolidIcon, label: "Requests" },
		{ icon: UsersIcon, activeIcon: UsersSolidIcon, label: "Clinician network" },
	],
	[{ icon: FileTextIcon, activeIcon: FileTextSolidIcon, label: "Contracts & billing" }],
];

// Intercept's Administration sidebar: Operations is where it lands.
const administrationGroups: SidebarNavItem[][] = [
	[ask],
	[
		{ icon: RadarIcon, activeIcon: RadarSolidIcon, label: "Operations" },
		{ icon: CalendarCheckIcon, activeIcon: CalendarCheckSolidIcon, label: "Coverage" },
		{ icon: ContactIcon, activeIcon: ContactSolidIcon, label: "Providers" },
		{ icon: BuildingIcon, activeIcon: BuildingSolidIcon, label: "Hospitals" },
	],
	[
		{ icon: ShieldCheckIcon, activeIcon: ShieldCheckSolidIcon, label: "Compliance" },
		{ icon: SettingsIcon, activeIcon: SettingsSolidIcon, label: "System" },
	],
];

const onSelectScenario = fn();
const onResetPrototype = fn();

// Prototype opens a menu above itself: the prototype's scenarios, then "Reset prototype" after a divider.
const footerItems: SidebarNavItem[] = [
	{ icon: BookOpenTextIcon, activeIcon: BookOpenTextSolidIcon, label: "Documentation" },
	{ icon: LifeBuoyIcon, activeIcon: LifeBuoySolidIcon, label: "Support" },
	{
		icon: MenuIcon,
		label: "Prototype",
		menu: (
			<>
				<DropdownMenuGroup>
					<DropdownMenuLabel>Scenarios</DropdownMenuLabel>
					<DropdownMenuItem onSelect={onSelectScenario}>Scenario 1 · Heart failure at 2 a.m.</DropdownMenuItem>
				</DropdownMenuGroup>
				<DropdownMenuSeparator />
				<DropdownMenuItem onSelect={onResetPrototype}>
					<Undo2Icon aria-hidden='true' />
					Reset prototype
				</DropdownMenuItem>
			</>
		),
	},
];

const meta = {
	title: "Navigation/Sidebar",
	component: Sidebar,
	parameters: {
		layout: "fullscreen",
		// On the docs page each story renders in its own 720px iframe, so the full-height rail doesn't stretch the page.
		docs: { story: { inline: false, height: "720px" } },
	},
	tags: ["autodocs"],
	args: {
		groups: clinicalGroups,
		footerItems,
		// The first item (Ask Intercept) is an action, not a page. Monitoring is the first page and the default one.
		defaultActiveItem: "Monitoring",
	},
	decorators: [
		// The rail fills the viewport height (Sidebar is `h-screen`).
		(Story) => (
			<div className='flex h-screen bg-background-subtle'>
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The Clinical workspace. Click the collapse button, or anywhere on the rail's empty space, to collapse it. */
export const Default: Story = {
	args: { className: "h-full" },
};

/** Hover the rail to swap the mark for the expand icon; hover an item for its label. */
export const Collapsed: Story = {
	args: { className: "h-full", defaultCollapsed: true },
};

/** The Marketplace workspace, hospital side: it lands on Requests. */
export const Marketplace: Story = {
	args: { className: "h-full", groups: marketplaceGroups, defaultActiveItem: "Requests" },
};

/**
 * `action`, one button over the nav for the thing a workspace starts from the Sidebar: the hospital's New coverage
 * request. Collapsed, its icon alone, the label in a tooltip.
 */
export const WithAction: Story = {
	args: {
		className: "h-full",
		groups: marketplaceGroups,
		defaultActiveItem: "Requests",
		action: { icon: PlusIcon, label: "New coverage request", onClick: fn() },
	},
	render: (args) => (
		<div className='flex gap-6'>
			<Sidebar {...args} />
			<Sidebar {...args} defaultCollapsed />
		</div>
	),
	play: async ({ args, canvas, userEvent }) => {
		const [open, rail] = await canvas.findAllByRole("button", { name: "New coverage request" });
		await userEvent.click(open);
		await userEvent.click(rail);
		await expect(args.action?.onClick).toHaveBeenCalledTimes(2);
		// The button does something: it doesn't change the page or collapse the rail.
		await expect(canvas.getAllByRole("button", { name: /^Requests/ })[0]).toHaveAttribute("aria-current", "page");
	},
};

/** The Administration workspace, Intercept's side: it lands on Operations. */
export const Administration: Story = {
	args: { className: "h-full", groups: administrationGroups, defaultActiveItem: "Operations" },
};

/** An active item other than the first, with a trailing suffix. */
export const ActiveItemAndSuffix: Story = {
	args: {
		className: "h-full",
		defaultActiveItem: "Inbox",
		groups: clinicalGroups.map((group) =>
			group.map((item) => (item.label === "Inbox" ? { ...item, suffix: 8 } : item)),
		),
	},
};

/** The page shell owns the state: `collapsed` + `onCollapsedChange`, and `activeItem` + `onNavigate`. */
export const Controlled: Story = {
	render: (args) => {
		const [collapsed, setCollapsed] = React.useState(false);
		const [active, setActive] = React.useState("Monitoring");
		const routed = args.groups.map((group) => group.map((item) => ({ ...item, navigateTo: item.label })));

		return (
			<>
				<Sidebar
					{...args}
					className='h-full'
					groups={routed}
					collapsed={collapsed}
					onCollapsedChange={setCollapsed}
					activeItem={active}
					onNavigate={setActive}
				/>
				<p className='p-6 text-sm text-foreground'>
					{collapsed ? "Collapsed" : "Expanded"} · {active}
				</p>
			</>
		);
	},
};

/** SidebarMenuButton: default, hover (the hover fill, held on) and active, plus collapsed, and each alert severity. */
export const MenuButtonStates: Story = {
	render: () => (
		<div className='flex flex-col gap-4 bg-sidebar p-4'>
			<div className='w-[232px]'>
				<SidebarMenuButton icon={HomeIcon} label='Default' />
			</div>
			<div className='w-[232px]'>
				<SidebarMenuButton icon={HomeIcon} label='Hover' className='bg-active text-foreground [&_svg]:text-icon' />
			</div>
			<div className='w-[232px]'>
				<SidebarMenuButton icon={HomeIcon} activeIcon={HomeSolidIcon} label='Active' active />
			</div>
			<div className='w-[232px]'>
				<SidebarMenuButton icon={SparklesIcon} activeIcon={SparklesSolidIcon} label='Pressed (panel open)' pressed />
			</div>
			<div className='w-[232px]'>
				<SidebarMenuButton icon={HomeIcon} label='With suffix' suffix='Suffix' />
			</div>
			<SidebarMenuButton icon={HomeIcon} label='Collapsed' collapsed />
			{(["critical", "high", "medium", "low", "resolved"] as const).map((alert) => (
				<div key={alert} className='flex items-center gap-4'>
					<div className='w-[232px]'>
						<SidebarMenuButton icon={HomeIcon} label={`Alert · ${alert}`} alert={alert} />
					</div>
					<SidebarMenuButton icon={HomeIcon} label={`Alert · ${alert}`} alert={alert} collapsed />
				</div>
			))}
		</div>
	),
};

/**
 * Ask Intercept opens a column, never a page: while it's open its row is pressed (`aria-pressed`), with the solid
 * sparkles but no semibold label, and Monitoring stays the current page.
 */
export const AskOpen: Story = {
	args: {
		className: "h-full",
		groups: clinicalGroups.map((group) => group.map((item) => (item === ask ? { ...item, pressed: true } : item))),
	},
	play: async ({ canvas }) => {
		await expect(canvas.getByRole("button", { name: "Ask Intercept", pressed: true })).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Monitoring" })).toHaveAttribute("aria-current", "page");
	},
};

/**
 * An item with an active alert shows a dot on its icon in the severity's color; a resolved alert, or none, shows no dot.
 * Here Monitoring has a critical alert and Inbox a medium one. The page shell passes the most severe open alert.
 * Messages has unread messages: `unread`, a brand-colored dot. While a severity dot flashes, as here, it flashes with it
 * on the Urgency clock; on its own it flashes every 2 s (MOTION.md Unread; story UnreadAlone).
 */
export const ItemAlerts: Story = {
	args: {
		className: "h-full",
		groups: clinicalGroups.map((group) =>
			group.map((item) => {
				if (item.label === "Monitoring") return { ...item, alert: "critical" as const };
				if (item.label === "Inbox") return { ...item, alert: "medium" as const };
				if (item.label === "Protocols") return { ...item, alert: "resolved" as const };
				if (item.label === "Messages") return { ...item, alert: "unread" as const };
				return item;
			}),
		),
	},
	play: async ({ canvas, canvasElement }) => {
		await expect(canvas.getByRole("button", { name: "Monitoring, Critical alert" })).toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: "Inbox, Medium alert" })).toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: "Protocols" })).toBeInTheDocument();
		await expect(canvas.getByRole("button", { name: "Messages, Unread" })).toBeInTheDocument();
		const dots = canvasElement.querySelectorAll("[data-slot=sidebar-menu-button-alert][data-severity]");
		await expect(dots).toHaveLength(3);
		// Figma puts the 6px dot 24px from the row's left edge and 2px from its top (2px over the 18px icon's corner).
		const dot = dots[0].getBoundingClientRect();
		const row = canvas.getByRole("button", { name: "Monitoring, Critical alert" }).getBoundingClientRect();
		await expect([dot.width, dot.left - row.left, dot.top - row.top]).toEqual([6, 24, 2]);
		// Every dot flashes together: the unread one joins the severity dots' Urgency clock.
		for (const each of dots) await expect(each).toHaveAttribute("data-clock", "urgency");
	},
};

/** Unread messages and no alert: the Messages dot flashes on its own, calmer Unread pattern, every 2 s. */
export const UnreadAlone: Story = {
	args: {
		className: "h-full",
		groups: clinicalGroups.map((group) =>
			group.map((item) => (item.label === "Messages" ? { ...item, alert: "unread" as const } : item)),
		),
	},
	play: async ({ canvas, canvasElement }) => {
		await expect(canvas.getByRole("button", { name: "Messages, Unread" })).toBeInTheDocument();
		const dot = canvasElement.querySelector("[data-slot=sidebar-menu-button-alert][data-severity=unread]");
		await expect(dot).toHaveAttribute("data-clock", "unread");
	},
};

/**
 * An urgent unread message (Dec 14, 2026): the Messages dot is red and flashes on the Urgency clock with the alert
 * dots, read "Messages, Urgent unread".
 */
export const UrgentUnread: Story = {
	args: {
		className: "h-full",
		groups: clinicalGroups.map((group) =>
			group.map((item) => (item.label === "Messages" ? { ...item, alert: "urgent" as const } : item)),
		),
	},
	play: async ({ canvas, canvasElement }) => {
		await expect(canvas.getByRole("button", { name: "Messages, Urgent unread" })).toBeInTheDocument();
		const dot = canvasElement.querySelector("[data-slot=sidebar-menu-button-alert][data-severity=urgent]");
		await expect(dot).toHaveAttribute("data-clock", "urgency");
	},
};

/**
 * A footer item with a `menu` opens it above itself instead of acting, and never becomes active: here Prototype, with
 * the prototype's scenarios and "Reset prototype".
 */
export const ItemWithMenu: Story = {
	args: { className: "h-full" },
	play: async ({ canvas }) => {
		const prototype = canvas.getByRole("button", { name: "Prototype" });
		await userEvent.click(prototype);
		const menu = within(await screen.findByRole("menu"));
		await expect(prototype).toHaveAttribute("aria-expanded", "true");
		await userEvent.click(menu.getByRole("menuitem", { name: "Scenario 1 · Heart failure at 2 a.m." }));
		await expect(onSelectScenario).toHaveBeenCalled();
		await expect(prototype).not.toHaveAttribute("aria-current");
		await userEvent.click(prototype);
		await userEvent.click(await screen.findByRole("menuitem", { name: "Reset prototype" }));
		await expect(onResetPrototype).toHaveBeenCalled();
	},
};

/** Figma's four: Clinical expanded and collapsed, then Marketplace and Administration expanded. */
export const AllVariants: Story = {
	render: (args) => (
		<div className='flex h-full gap-8'>
			<Sidebar {...args} className='h-full' />
			<Sidebar {...args} className='h-full' defaultCollapsed />
			<Sidebar {...args} className='h-full' groups={marketplaceGroups} defaultActiveItem='Requests' />
			<Sidebar {...args} className='h-full' groups={administrationGroups} defaultActiveItem='Operations' />
		</div>
	),
};
