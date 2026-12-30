import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	BadgeCheckIcon,
	BookOpenTextIcon,
	BoxIcon,
	BriefcaseBusinessIcon,
	BuildingIcon,
	CalendarCheckIcon,
	CalendarClockIcon,
	CalendarIcon,
	ChartColumnIcon,
	CircleUserIcon,
	ContactIcon,
	EyeIcon,
	FileTextIcon,
	HeartCrackIcon,
	HouseIcon,
	InboxIcon,
	LayoutGridIcon,
	LifeBuoyIcon,
	ListCheckIcon,
	MessageCircleIcon,
	MessageCircleMoreIcon,
	MessageCircleTextIcon,
	PlugIcon,
	RadarIcon,
	SettingsIcon,
	ShieldCheckIcon,
	ShieldIcon,
	SlidersHorizontalIcon,
	SparklesIcon,
	SquareActivityIcon,
	StethoscopeIcon,
	TriangleAlertIcon,
	UserCheckIcon,
	UsersIcon,
	WalletIcon,
} from "lucide-react";

import { BadgeCheckSolidIcon } from "./badge-check-solid-icon";
import { BookOpenTextSolidIcon } from "./book-open-text-solid-icon";
import { BoxSolidIcon } from "./box-solid-icon";
import { CalendarCheckSolidIcon } from "./calendar-check-solid-icon";
import { CalendarClockSolidIcon } from "./calendar-clock-solid-icon";
import { CalendarSolidIcon } from "./calendar-solid-icon";
import { ChartColumnSolidIcon } from "./chart-column-solid-icon";
import { CircleAlertFilledIcon } from "./circle-alert-filled-icon";
import { CircleUserSolidIcon } from "./circle-user-solid-icon";
import { ContactSolidIcon } from "./contact-solid-icon";
import { BriefcaseBusinessSolidIcon } from "./briefcase-business-solid-icon";
import { BuildingSolidIcon } from "./building-solid-icon";
import { ColumnsLeftAlignedIcon } from "./columns-left-aligned-icon";
import { ColumnsRightAlignedIcon } from "./columns-right-aligned-icon";
import { AiSparkleIcon } from "./ai-sparkle-icon";
import { EyeSolidIcon } from "./eye-solid-icon";
import { FileTextSolidIcon } from "./file-text-solid-icon";
import { GermIcon } from "./germ-icon";
import { HeartCrackSolidIcon } from "./heart-crack-solid-icon";
import { HomeSolidIcon } from "./home-solid-icon";
import { InboxSolidIcon } from "./inbox-solid-icon";
import { LayoutGridSolidIcon } from "./layout-grid-solid-icon";
import { LifeBuoySolidIcon } from "./life-buoy-solid-icon";
import { ListCheckSolidIcon } from "./list-check-solid-icon";
import { MessageCircleMoreSolidIcon } from "./message-circle-more-solid-icon";
import { MessageCircleSolidIcon } from "./message-circle-solid-icon";
import { MessageCircleTextSolidIcon } from "./message-circle-text-solid-icon";
import { PlugSolidIcon } from "./plug-solid-icon";
import { RadarSolidIcon } from "./radar-solid-icon";
import { SettingsSolidIcon } from "./settings-solid-icon";
import { ShieldCheckSolidIcon } from "./shield-check-solid-icon";
import { MonitorViewExpandedIcon } from "./monitor-view-expanded-icon";
import { MonitorViewMinimalIcon } from "./monitor-view-minimal-icon";
import { MonitorViewMinimizedIcon } from "./monitor-view-minimized-icon";
import { ShieldSolidIcon } from "./shield-solid-icon";
import { SlidersHorizontalSolidIcon } from "./sliders-horizontal-solid-icon";
import { SparklesSolidIcon } from "./sparkles-solid-icon";
import { SquareActivitySolidIcon } from "./square-activity-solid-icon";
import { SlashCommandIcon } from "./slash-command-icon";
import { SquareFilledIcon } from "./square-filled-icon";
import { StethoscopeSolidIcon } from "./stethoscope-solid-icon";
import { TriangleAlertSolidIcon } from "./triangle-alert-solid-icon";
import { UserCheckSolidIcon } from "./user-check-solid-icon";
import { PanelRightAltIcon } from "./panel-right-alt-icon";
import { UnreadIcon } from "./unread-icon";
import { UsersSolidIcon } from "./users-solid-icon";
import { WalletSolidIcon } from "./wallet-solid-icon";
import { MessageFamilyIcon } from "./message-family-icon";

// Each solid icon beside its lucide outline. Most replace the outline while a SidebarMenuButton is active;
// message-circle is the "message" PatientCardAlert's icon.
const pairs = [
	["square-activity", SquareActivityIcon, SquareActivitySolidIcon],
	["layout-grid", LayoutGridIcon, LayoutGridSolidIcon],
	["box", BoxIcon, BoxSolidIcon],
	["circle-user", CircleUserIcon, CircleUserSolidIcon],
	["eye", EyeIcon, EyeSolidIcon],
	["triangle-alert", TriangleAlertIcon, TriangleAlertSolidIcon],
	["message-circle-more", MessageCircleMoreIcon, MessageCircleMoreSolidIcon],
	["message-circle", MessageCircleIcon, MessageCircleSolidIcon],
	["heart-crack", HeartCrackIcon, HeartCrackSolidIcon],
	["shield", ShieldIcon, ShieldSolidIcon],
	["chart-column", ChartColumnIcon, ChartColumnSolidIcon],
	["house (home-line)", HouseIcon, HomeSolidIcon],
	["inbox", InboxIcon, InboxSolidIcon],
	["sparkles", SparklesIcon, SparklesSolidIcon],
	["calendar", CalendarIcon, CalendarSolidIcon],
	["briefcase-business", BriefcaseBusinessIcon, BriefcaseBusinessSolidIcon],
	["users", UsersIcon, UsersSolidIcon],
	["file-text", FileTextIcon, FileTextSolidIcon],
	["stethoscope", StethoscopeIcon, StethoscopeSolidIcon],
	["calendar-clock", CalendarClockIcon, CalendarClockSolidIcon],
	["calendar-check", CalendarCheckIcon, CalendarCheckSolidIcon],
	["badge-check", BadgeCheckIcon, BadgeCheckSolidIcon],
	["wallet", WalletIcon, WalletSolidIcon],
	["message-circle-text", MessageCircleTextIcon, MessageCircleTextSolidIcon],
	["list-check", ListCheckIcon, ListCheckSolidIcon],
	["radar", RadarIcon, RadarSolidIcon],
	["contact", ContactIcon, ContactSolidIcon],
	["building", BuildingIcon, BuildingSolidIcon],
	["shield-check", ShieldCheckIcon, ShieldCheckSolidIcon],
	["settings", SettingsIcon, SettingsSolidIcon],
	["user-check", UserCheckIcon, UserCheckSolidIcon],
	["plug", PlugIcon, PlugSolidIcon],
	["sliders-horizontal", SlidersHorizontalIcon, SlidersHorizontalSolidIcon],
	["book-open-text", BookOpenTextIcon, BookOpenTextSolidIcon],
	["life-buoy", LifeBuoyIcon, LifeBuoySolidIcon],
] as const;

const meta = {
	title: "Icons/Solid Icons",
	component: SquareActivitySolidIcon,
	parameters: {
		layout: "centered",
	},
	tags: ["autodocs"],
} satisfies Meta<typeof SquareActivitySolidIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One icon, at the Sidebar's 18px. */
export const Default: Story = {
	args: { className: "size-[18px] text-icon" },
};

/** Every solid icon (archielabs.ds) beside its outline, at 18px (Sidebar) and 24px. */
export const AllVariants: Story = {
	render: () => (
		<div className='grid grid-cols-[auto_repeat(4,2rem)] items-center gap-x-4 gap-y-3 text-sm text-foreground'>
			<span />
			<span className='col-span-2 text-xs text-muted-foreground'>18px</span>
			<span className='col-span-2 text-xs text-muted-foreground'>24px</span>
			{pairs.map(([name, Outline, Solid]) => (
				<div key={name} className='contents'>
					<span>{name}</span>
					<Outline className='size-[18px] text-icon-muted' />
					<Solid className='size-[18px] text-icon' />
					<Outline className='size-6 text-icon-muted' />
					<Solid className='size-6 text-icon' />
				</div>
			))}
		</div>
	),
};

/** Intercept's AI mark (intercept.ds, custom): its own gradient, not `currentColor`, at 16px (in buttons) and 24px. */
export const AiSparkle: Story = {
	render: () => (
		<div className='flex items-center gap-4 text-sm text-foreground'>
			<span>ai-sparkle</span>
			<AiSparkleIcon className='size-4' />
			<AiSparkleIcon className='size-6' />
		</div>
	),
};

/** ChatComposer's icons (intercept.ds, custom): slash (commands) and square-filled (Stop), at 16px (in buttons) and 24px. */
export const ChatComposerIcons: Story = {
	render: () => (
		<div className='grid grid-cols-[auto_repeat(2,2rem)] items-center gap-x-4 gap-y-3 text-sm text-foreground'>
			{(
				[
					["slash", SlashCommandIcon],
					["square-filled", SquareFilledIcon],
				] as const
			).map(([name, Icon]) => (
				<div key={name} className='contents'>
					<span>{name}</span>
					<Icon className='size-4 text-icon' />
					<Icon className='size-6 text-icon' />
				</div>
			))}
		</div>
	),
};

/** circle-alert-filled (intercept.ds, custom): an urgent conversation in the Messages list, at 16px and 24px. */
export const CircleAlertFilled: Story = {
	render: () => (
		<div className='flex items-center gap-4 text-sm text-foreground'>
			<span>circle-alert-filled</span>
			<CircleAlertFilledIcon className='size-4 text-severity-critical' />
			<CircleAlertFilledIcon className='size-6 text-severity-critical' />
		</div>
	),
};

/** germ (intercept.ds, custom): sepsis, in place of lucide `heart-crack`, at 16px and 24px. */
export const Germ: Story = {
	render: () => (
		<div className='flex items-center gap-4 text-sm text-foreground'>
			<span>germ</span>
			<GermIcon className='size-4 text-icon' />
			<GermIcon className='size-6 text-icon' />
		</div>
	),
};

/** unread (intercept.ds, custom): a message that came in, in the brand blue (`text-brand`), at 16px and 24px. */
export const Unread: Story = {
	render: () => (
		<div className='flex items-center gap-4 text-sm text-foreground'>
			<span>unread</span>
			<UnreadIcon className='size-4 text-brand' />
			<UnreadIcon className='size-6 text-brand' />
		</div>
	),
};

/** message-family (intercept.ds, custom): a message with a patient's family, in the icon color, at 16px and 24px. */
export const MessageFamily: Story = {
	render: () => (
		<div className='flex items-center gap-4 text-sm text-foreground'>
			<span>message-family</span>
			<MessageFamilyIcon className='size-4 text-icon' />
			<MessageFamilyIcon className='size-6 text-icon' />
		</div>
	),
};

/**
 * panel-right-alt (intercept.ds, custom): a right panel that's open, beside lucide `panel-right` (closed), at 16px and
 * 24px. MessageHeader's patient bar while the details are open.
 */
export const PanelRightAlt: Story = {
	render: () => (
		<div className='flex items-center gap-4 text-sm text-foreground'>
			<span>panel-right-alt</span>
			<PanelRightAltIcon className='size-4 text-icon' />
			<PanelRightAltIcon className='size-6 text-icon' />
		</div>
	),
};

/** columns-left-aligned and columns-right-aligned (intercept.ds, custom): two bars on either side, at 16px and 24px. */
export const ColumnsAligned: Story = {
	render: () => (
		<div className='grid grid-cols-[auto_repeat(2,2rem)] items-center gap-x-4 gap-y-3 text-sm text-foreground'>
			{(
				[
					["columns-left-aligned", ColumnsLeftAlignedIcon],
					["columns-right-aligned", ColumnsRightAlignedIcon],
				] as const
			).map(([name, Icon]) => (
				<div key={name} className='contents'>
					<span>{name}</span>
					<Icon className='size-4 text-icon' />
					<Icon className='size-6 text-icon' />
				</div>
			))}
		</div>
	),
};

/** The monitor-view icons (archielabs.ds, custom): full, condensed and minimal view, at 16px (in buttons) and 24px. */
export const MonitorView: Story = {
	render: () => (
		<div className='grid grid-cols-[auto_repeat(2,2rem)] items-center gap-x-4 gap-y-3 text-sm text-foreground'>
			{(
				[
					["full-view", MonitorViewExpandedIcon],
					["condensed-view", MonitorViewMinimizedIcon],
					["minimal-view", MonitorViewMinimalIcon],
				] as const
			).map(([name, Icon]) => (
				<div key={name} className='contents'>
					<span>{name}</span>
					<Icon className='size-4 text-icon' />
					<Icon className='size-6 text-icon' />
				</div>
			))}
		</div>
	),
};
