import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	ArrowRightLeftIcon,
	ClipboardPlusIcon,
	ClockPlusIcon,
	FilePenLineIcon,
	GitForkIcon,
	LinkIcon,
	ListTodoIcon,
	SendIcon,
	StethoscopeIcon,
} from "lucide-react";
import { expect, fn, userEvent, within } from "storybook/test";

import samplePhoto1 from "@/components/data-display/avatar/images/sample-photo-1.png";
import samplePhoto2 from "@/components/data-display/avatar/images/sample-photo-2.png";
import samplePhoto3 from "@/components/data-display/avatar/images/sample-photo-3.png";

import { AppHeader, type AppHeaderDefaultProps, type AppHeaderPatientProps } from "./app-header";

// Typed by the default variant's props: AppHeader's props are a union of its two variants, which Storybook's args
// can't narrow. The patient stories render their own AppHeader from `patientArgs`.
const meta: Meta<AppHeaderDefaultProps> = {
	title: "Navigation/AppHeader",
	component: AppHeader,
	parameters: {
		layout: "fullscreen",
	},
	tags: ["autodocs"],
	args: {
		clock: "Wed Oct 21 · 4:54 PM",
		team: [
			{ name: "Maria Ruiz", initials: "MR", src: samplePhoto2, tone: 3 },
			{ name: "James Turner", initials: "JT", src: samplePhoto1, tone: 6 },
			{ name: "Ava Brooks", initials: "AB", tone: 2 },
		],
		user: { name: "Joanna Smith", initials: "JS", src: samplePhoto3, tone: 1, shiftEnds: "Shift ends on 3:45" },
		onToggleTheme: fn(),
		onOpenTeam: fn(),
		onOpenUserMenu: fn(),
		onStartHandoff: fn(),
	},
};

export default meta;
type Story = StoryObj<AppHeaderDefaultProps>;

/** As in Figma: the team, Theme and Start handoff, then the user. */
export const Default: Story = {
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		const buttons = canvas.getAllByRole("button").map((button) => button.getAttribute("aria-label") ?? button.textContent);
		await expect(buttons).toEqual([
			"Team on shift: Maria Ruiz, James Turner, Ava Brooks",
			"Switch to dark mode",
			"Start handoff",
			expect.stringContaining("Joanna Smith"),
		]);
		await userEvent.click(canvas.getByRole("button", { name: "Start handoff" }));
		await expect(args.onStartHandoff).toHaveBeenCalledOnce();
	},
};

/** Off shift (no `onStartHandoff`): no Start handoff. */
export const OffShift: Story = {
	args: { onStartHandoff: undefined },
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).queryByRole("button", { name: "Start handoff" })).toBeNull();
	},
};

/** Narrower than 60rem, Start handoff shows its icon alone; screen readers keep its name. */
export const Narrow: Story = {
	decorators: [
		(Story) => (
			<div className='w-[760px]'>
				<Story />
			</div>
		),
	],
	play: async ({ canvasElement }) => {
		const button = within(canvasElement).getByRole("button", { name: "Start handoff" });
		await expect(button.offsetWidth).toBe(36);
	},
};

/** The user's name opens the account menu (AccountMenu): status, workspaces, shift, preferences and sign out. */
export const WithAccountMenu: Story = {
	args: {
		user: {
			name: "Joanna Smith",
			initials: "JS",
			src: samplePhoto3,
			tone: 1,
			shiftEnds: "Shift ends on 3:45",
			role: "Intensivist",
		},
		accountMenu: {
			status: "available",
			onStatusChange: fn(),
			workspaces: [
				{ id: "clinical", label: "Clinical", description: "Patients, alerts and messages" },
				{ id: "marketplace", label: "Marketplace", description: "Open shifts and coverage requests", tag: "Preview" },
				{ id: "administration", label: "Administration", description: "Operations, coverage and providers" },
			],
			workspace: "clinical",
			onWorkspaceChange: fn(),
			shift: { hospitals: ["Alliance Community", "Sidney Regional"], ends: "Ends in 3h 45m" },
			onStartHandoff: fn(),
			onSignOut: fn(),
		},
	},
	play: async ({ canvasElement }) => {
		await userEvent.click(within(canvasElement).getByRole("button", { name: /Joanna Smith/ }));
		await expect(await within(document.body).findByRole("menuitem", { name: "Sign out" })).toBeInTheDocument();
	},
};

/**
 * Outside Clinical the shift isn't what the page is about: `caption` replaces "Shift ends…" under the name with the
 * workspace, here Marketplace. The button keeps the shift line's width, so it doesn't resize between workspaces.
 */
export const WorkspaceCaption: Story = {
	args: {
		user: { name: "Joanna Smith", initials: "JS", src: samplePhoto3, tone: 1, shiftEnds: "Shift ends on 3:45", caption: "Marketplace" },
	},
	play: async ({ canvasElement }) => {
		const button = within(canvasElement).getByRole("button", { name: /Joanna Smith/ });
		// The shift line stays, hidden, so the button keeps its width; screen readers hear the caption alone.
		await expect(button).toHaveTextContent("Marketplace");
		await expect(within(button).getByText("Shift ends on 3:45")).not.toBeVisible();
	},
};

/** Tighter vertical padding (8px), e.g. while the page scrolls under a sticky header. Toggle `compact` to see it animate. */
export const Compact: Story = {
	args: { compact: true },
};

/** Dark mode: the theme button shows the sun (switch to light). Set the Theme toolbar to Dark to see the colors too. */
export const DarkTheme: Story = {
	args: { theme: "dark" },
};

/** No photos: every avatar falls back to initials on its tone. */
export const InitialsOnly: Story = {
	args: {
		team: [
			{ name: "Maria Ruiz", initials: "MR", tone: 3 },
			{ name: "James Turner", initials: "JT", tone: 6 },
			{ name: "Ava Brooks", initials: "AB", tone: 2 },
		],
		user: { name: "Joanna Smith", initials: "JS", tone: 1, shiftEnds: "Shift ends on 3:45" },
	},
};

/**
 * A team bigger than three (intercept.ds `team-menu` `1151:4843`): the first three, then one "+n" avatar for the rest;
 * the button's name lists everyone.
 */
export const LargeTeam: Story = {
	args: {
		team: [
			{ name: "Maria Ruiz", initials: "MR", src: samplePhoto2, tone: 3 },
			{ name: "James Turner", initials: "JT", src: samplePhoto1, tone: 6 },
			{ name: "Ava Brooks", initials: "AB", tone: 2 },
			{ name: "Emily Carter", initials: "EC", tone: 5 },
			{ name: "Ryan Cole", initials: "RC", tone: 8 },
			{ name: "Lauren Price", initials: "LP", tone: 9 },
		],
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const team = canvas.getByRole("button", { name: /^Team on shift: Maria Ruiz, .*Lauren Price$/ });
		await expect(team.querySelectorAll("[data-slot='avatar']")).toHaveLength(4);
		await expect(team).toHaveTextContent("+3");
	},
};

/**
 * Outside a patient, the team opens the care team panel's `intercept` variant (PRD Care team CTM-040): "Team on shift",
 * the Intercept team alone, each person with Start huddle (while online) and Message.
 */
export const TeamOnShiftPanel: Story = {
	args: {
		careTeamPanel: {
			groups: [
				{
					id: "intercept",
					label: "Intercept team",
					kind: "intercept",
					members: [
						{ id: "mr", name: "Maria Ruiz", role: "Intercept RN", initials: "MR", photo: samplePhoto2, tone: 3, presence: "away" },
						{ id: "jt", name: "James Turner", role: "Intercept APP", initials: "JT", photo: samplePhoto1, tone: 6, presence: "online", videoCallLabel: "Start huddle with" },
						{ id: "ab", name: "Ava Brooks", role: "Intercept RN", initials: "AB", tone: 2, presence: "online", videoCallLabel: "Start huddle with" },
					],
				},
			],
			onVideoCall: fn(),
			onMessage: fn(),
		},
	},
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: /^Team on shift: / }));
		const panel = await within(canvasElement.ownerDocument.body).findByRole("dialog", { name: "Team on shift" });
		await expect(panel).toHaveAttribute("data-variant", "intercept");
		await expect(args.onOpenTeam).toHaveBeenCalled();
		await expect(within(panel).getByRole("button", { name: "Start huddle with James Turner" })).toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
	},
};

/** A long name. */
export const LongContent: Story = {
	args: {
		user: {
			name: "Alexandra Montgomery-Whitfield",
			initials: "AM",
			tone: 7,
			shiftEnds: "Shift ends on 11:30",
		},
	},
};

const patientArgs = {
	variant: "patient",
	sourcePage: "Census",
	patientName: "Carter, Ellen",
	onBack: fn(),
	onToggleAskIntercept: fn(),
	onTogglePatientList: fn(),
	onVideoConsult: fn(),
	onOpenMessages: fn(),
	unreadMessages: 3,
	onOpenFamilyUpdates: fn(),
	onOpenPathway: fn(),
	onRaiseConcern: fn(),
	onHuddleTeam: fn(),
	onEscalate: fn(),
	moreActions: [{ label: "Copy link", icon: LinkIcon, onSelect: fn() }],
	// The Create menu, the dark "+" before "…".
	createActions: [
		{ label: "New note", icon: FilePenLineIcon, onSelect: fn() },
		{ label: "New order", icon: ClipboardPlusIcon, onSelect: fn() },
		{ label: "New task", icon: ListTodoIcon, onSelect: fn() },
		{ label: "Request specialist", icon: StethoscopeIcon, onSelect: fn() },
		{ label: "New referral", icon: SendIcon, onSelect: fn() },
		{ label: "Start pathway", icon: GitForkIcon, onSelect: fn() },
		{ label: "Log critical care time", icon: ClockPlusIcon, onSelect: fn() },
		{ label: "Prepare handoff", icon: ArrowRightLeftIcon, onSelect: fn() },
	],
	// The patient's care team, before the buttons; the first three show, then "+1".
	team: [
		{ name: "Kayla Brandt", initials: "KB", src: samplePhoto3, tone: 1 },
		{ name: "Daniel Reyes", initials: "DR", src: samplePhoto1, tone: 6 },
		{ name: "Megan Hart", initials: "MH", tone: 2 },
		{ name: "Ryan Cole", initials: "RC", tone: 8 },
	],
	onOpenTeam: fn(),
} satisfies AppHeaderPatientProps;

/**
 * On a patient's page: Back, the patient list and Ask Intercept (shown when the app handles them), then a breadcrumb
 * back to where the user came from; the patient's care team (its first three), then 16px to Video consult, Care team
 * chat (with its unread count), Family updates and Pathway, Flat until their panel opens, then "+" and "…", all dark. "…" holds Raise concern, Huddle team and Escalate, then a rule, then
 * Copy link; "+" (Create) holds New note, New order, New task, Request specialist, New referral, Start pathway, Log critical care time and Prepare handoff.
 */
export const PatientContext: Story = {
	render: (args) => (
		<AppHeader
			{...patientArgs}
			onToggleTheme={args.onToggleTheme}
			theme={args.theme}
			compact={args.compact}
		/>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.queryByRole("button", { name: "Escalate" })).toBeNull();
		// Video consult, Care team chat, Family updates, Pathway, Create, then "…" (no Theme on a patient's page).
		const buttons = within(canvas.getByRole("group", { name: "Patient actions" })).getAllByRole("button");
		await expect(buttons.map((button) => button.getAttribute("aria-label") ?? button.textContent)).toEqual([
			"Video consult",
			"Care team chat, 3 unread",
			"Family updates",
			"Pathway",
			"Create",
			"More actions",
		]);
		await expect(canvas.getByRole("button", { name: "Video consult" })).toHaveAttribute("data-variant", "secondary");
		await userEvent.click(canvas.getByRole("button", { name: "More actions" }));
		const menu = within(await within(document.body).findByRole("menu"));
		const items = menu.getAllByRole("menuitem").map((item) => item.textContent);
		await expect(items).toEqual(["Raise concern", "Huddle team", "Escalate", "Copy link"]);
		await expect(menu.getByRole("separator")).toBeInTheDocument();
		await userEvent.keyboard("{Escape}");
		await userEvent.click(canvas.getByRole("button", { name: "Create" }));
		const create = within(await within(document.body).findByRole("menu"));
		await expect(create.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
			"New note",
			"New order",
			"New task",
			"Request specialist",
			"New referral",
			"Start pathway",
			"Log critical care time",
			"Prepare handoff",
		]);
		await userEvent.keyboard("{Escape}");
		// The care team: three avatars and "+1", everyone in its name, before the buttons.
		const careTeam = canvas.getByRole("button", { name: "Care team: Kayla Brandt, Daniel Reyes, Megan Hart, Ryan Cole" });
		await expect(careTeam).toBeVisible();
		await expect(careTeam.querySelectorAll("[data-slot='avatar']")).toHaveLength(4);
		await expect(careTeam).toHaveTextContent("+1");
		await expect(
			careTeam.compareDocumentPosition(canvas.getByRole("group", { name: "Patient actions" })) &
				Node.DOCUMENT_POSITION_FOLLOWING,
		).toBeTruthy();
		await expect(canvas.getByRole("button", { name: "More actions" })).toHaveAttribute("data-variant", "neutral");
	},
};

/**
 * The page's Video consult, Care team chat and Family updates panels open (Intercept-Live `219:16129`): each button is
 * pressed (the `accent` fill), "Close video consult", "Close care team chat" and "Close family updates", and closes its
 * panel. Pathway shares the Messages
 * panel's place on the page, so it's open in the next story instead.
 */
export const PatientPanelsOpen: Story = {
	render: (args) => (
		<AppHeader
			{...patientArgs}
			videoConsultOpen
			messagesOpen
			familyUpdatesOpen
			unreadMessages={0}
			onToggleTheme={args.onToggleTheme}
			theme={args.theme}
		/>
	),
	play: async ({ canvasElement }) => {
		const actions = within(within(canvasElement).getByRole("group", { name: "Patient actions" }));
		for (const name of ["Close video consult", "Close care team chat", "Close family updates"]) {
			await expect(actions.getByRole("button", { name })).toHaveAttribute("aria-expanded", "true");
		}
	},
};

/** The page's Pathway panel open (Nov 6, 2026): Pathway is pressed, "Close pathway", and closes it. */
export const PatientPathwayOpen: Story = {
	render: (args) => (
		<AppHeader {...patientArgs} pathwayOpen onToggleTheme={args.onToggleTheme} theme={args.theme} />
	),
	play: async ({ canvasElement }) => {
		const actions = within(within(canvasElement).getByRole("group", { name: "Patient actions" }));
		await expect(actions.getByRole("button", { name: "Close pathway" })).toHaveAttribute("aria-expanded", "true");
	},
};

/**
 * The care team avatars open the care team panel (`careTeamPanel`, PRD Care team): the hospital's team with its shift
 * line, then Intercept's. Here the bedside nurse alone has Video consult and Message (Intercept Live's patient page gives
 * the rest of the hospital's team a video consult and Intercept's team a huddle).
 */
export const PatientCareTeamPanel: Story = {
	render: (args) => (
		<div className='h-[600px]'>
			<AppHeader
				{...patientArgs}
				careTeamPanel={{
					groups: [
						{
							id: "hospital",
							label: "Hospital team · Chadron Memorial",
							kind: "hospital",
							members: [
								{ id: "kb", name: "Kayla Brandt", role: "Bedside nurse", initials: "KB", photo: samplePhoto3, tone: 1, presence: "online", onVideoCall: fn(), onMessage: fn() },
								{ id: "tw", name: "Tom Weller", role: "Family physician on call", initials: "TW", tone: 8, presence: "offline" },
							],
							shift: { label: "Current shift ending at 7 PM" },
						},
						{
							id: "intercept",
							label: "Intercept team",
							kind: "intercept",
							members: [{ id: "jt", name: "James Turner", role: "Intercept APP", initials: "JT", photo: samplePhoto1, tone: 6, presence: "online" }],
						},
					],
				}}
				onToggleTheme={args.onToggleTheme}
				theme={args.theme}
			/>
		</div>
	),
	play: async ({ canvasElement }) => {
		const careTeam = within(canvasElement).getByRole("button", { name: /^Care team:/ });
		await userEvent.click(careTeam);
		await expect(careTeam).toHaveAttribute("aria-expanded", "true");
		const panel = within(document.body).getByRole("dialog", { name: "Care team" });
		await expect(within(panel).getByRole("button", { name: "Message Kayla Brandt" })).toBeInTheDocument();
		await expect(within(panel).queryByRole("button", { name: "Video consult with Tom Weller" })).not.toBeInTheDocument();
		await expect(patientArgs.onOpenTeam).toHaveBeenCalled();
	},
};

/** Every state the header has: photo and initials avatars, short and long content, and the patient variant. */
export const AllVariants: Story = {
	render: (args) => (
		<div className='flex flex-col gap-6'>
			<AppHeader {...args} />
			<AppHeader {...args} {...InitialsOnly.args} />
			<AppHeader {...args} {...LongContent.args} />
			<AppHeader {...patientArgs} />
			<AppHeader {...patientArgs} videoConsultOpen messagesOpen unreadMessages={0} />
			<AppHeader {...patientArgs} videoConsultOpen pathwayOpen unreadMessages={0} />
		</div>
	),
};
