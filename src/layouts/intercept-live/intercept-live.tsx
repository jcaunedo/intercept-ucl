import * as React from "react";
import {
	BookOpenTextIcon,
	BriefcaseBusinessIcon,
	BuildingIcon,
	CalendarCheckIcon,
	CalendarIcon,
	ChartColumnIcon,
	CircleUserIcon,
	ContactIcon,
	ExternalLinkIcon,
	FileTextIcon,
	InboxIcon,
	LifeBuoyIcon,
	ListCheckIcon,
	MenuIcon,
	MessageCircleTextIcon,
	RadarIcon,
	SettingsIcon,
	ShieldCheckIcon,
	SparklesIcon,
	SquareActivityIcon,
	StethoscopeIcon,
	type LucideIcon,
	Undo2Icon,
	UsersIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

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
import { InboxSolidIcon } from "@/components/icons/inbox-solid-icon";
import { LifeBuoySolidIcon } from "@/components/icons/life-buoy-solid-icon";
import { ListCheckSolidIcon } from "@/components/icons/list-check-solid-icon";
import { MessageCircleTextSolidIcon } from "@/components/icons/message-circle-text-solid-icon";
import { RadarSolidIcon } from "@/components/icons/radar-solid-icon";
import { SettingsSolidIcon } from "@/components/icons/settings-solid-icon";
import { ShieldCheckSolidIcon } from "@/components/icons/shield-check-solid-icon";
import { SparklesSolidIcon } from "@/components/icons/sparkles-solid-icon";
import { SquareActivitySolidIcon } from "@/components/icons/square-activity-solid-icon";
import { EmptyState } from "@/components/feedback/empty-state";
import { muteToasts, setToastKept, toast, Toaster } from "@/components/feedback/sonner";
import {
	AppHeader,
	type AppHeaderPatientProps,
	type AppHeaderPerson,
	type AppHeaderUser,
} from "@/components/navigation/app-header";
import type { AccountMenuProps, AccountMenuShift, AccountMenuShiftItem, AccountMenuStatus } from "@/components/navigation/account-menu";
import { Sidebar, type SidebarAlert, type SidebarNavItem } from "@/components/navigation/sidebar";
import type { CareTeamPanelGroup } from "@/components/overlays/care-team-panel";
import { TagsPopoverActionsProvider } from "@/components/overlays/tags-popover";
import {
	DropdownMenuCheckboxItem,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
} from "@/components/overlays/dropdown-menu";
import { Typography } from "@/components/typography/typography";
import { useCurrentMinute } from "@/lib/hooks/use-current-minute";
import {
	enterTransition,
	exitTransition,
	fadeVariants,
	motionDistance,
	motionDuration,
	revealVariants,
	useMotionPreference,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

import { KeyboardShortcutsDialog, SignOutDialog, shortcutsKey, useShortcutsKey } from "./account-dialogs";
import { canCompletePathways, PathwayCompletionProvider } from "./alert-panel/care-pathway";
import { ConsultSessionProvider } from "./alert-panel/consult-session";
import type { MonitorView } from "./monitoring/view-controls";
import type { TriageAlert } from "./monitoring/triage-queue";
import { withCareTeamActions, type PatientCareTeamGroup } from "./shared/care-team";
import { HospitalWorkspace, type HospitalMarketplace } from "./hospital-workspace/hospital-workspace";
import { HuddleCall, type HuddleInvite, type HuddlePatient, type HuddlePerson } from "./huddle/huddle-call";
import { fallPathwayActions } from "./shared/flag-details";
import {
	AskInterceptPanel,
	type AskInterceptNotice,
	type AskInterceptPatientAvatar,
	type AskInterceptResponder,
} from "./ask-intercept-panel";
import { avatarTone, patientInitials } from "./shared/patient-avatar";
import { usePatientTone } from "./shared/patient-tones";
import { CensusListPanel, type CensusListEntry } from "./census-list-panel";
import { CurrentUserProvider } from "./current-user";
import { callQueuesMeaning } from "./shared/call-queues-term";
import { QuickRequestsProvider, type QuickRequest, type QuickRequestDrafter } from "./shared/quick-requests";
import { LocationStateProvider, useLocationStateStore, type LocationState } from "./location-state";
import type { OwnAppLocation } from "./own-app-location";
import { PagePreferencesProvider, type PagePreferences } from "./page-preferences";
import {
	PatientNavigationProvider,
	type ActiveAlertsRequest,
	type NewMessageRecipient,
	type NewMessageRequest,
	type PatientNavigation,
	type ScheduleRequest,
} from "./patient-navigation";
import { isUpcomingShift, ownShifts, useScheduleChanges } from "./schedule/schedule-shifts";
import type { ScheduleShift } from "./schedule/schedule-calendar";
import {
	PageHidesToastsProvider,
	PagePanelSlotProvider,
	PatientHeaderActionsProvider,
	sidePanelWidth,
	type PatientHeaderActions,
} from "./side-panel";
import { useLayoutSidebar } from "./use-layout-sidebar";
import type { SpecialistNetwork } from "./specialist-request/specialist-ranking";
import {
	askForEhrConsultOrder,
	cancelEhrConsultOrder,
	changeEhrConsultOrder,
	setSpecialistsAnswerOnTheirOwn,
	setSpecialistViewOn,
	useAllSpecialistRequests,
	useSpecialistDeliveries,
	useSpecialistsAnswerOnTheirOwn,
} from "./specialist-request/specialist-request-store";
import { HandoffNotices } from "./shift-handoff/handoff-notices";
import { answerEscalation, useWaitingEscalations } from "./escalation/escalation-store";
import { useHandoffWindow } from "./shift-handoff/handoff-window";
import { handoffPlan, sendHandoffAsItStands, ShiftHandoffPage } from "./shift-handoff/shift-handoff";
import type { ShiftHandoffData, ShiftHandoffSource } from "./shift-handoff/shift-handoff-data";
import {
	acknowledgeHandoff,
	joinNames,
	openHandoffPatient,
	useIncomingHandoffs,
	useShiftHandoff,
} from "./shift-handoff/shift-handoff-store";
import { SignIn, type SignInAccount } from "./sign-in/sign-in";
import { SpecialistWorkspace } from "./specialist-workspace/specialist-workspace";

// A patient's details reveal at twice Reveal's duration (1 s; Oct 31, 2026, user's call), so the page change reads. On
// Back they leave sliding right as they fade (Glide), while the page comes in from the left.
const detailsRevealVariants = {
	...revealVariants,
	animate: { opacity: 1, x: 0, y: 0, transition: { ...enterTransition, duration: motionDuration.slow * 2 } },
	exit: { opacity: 0, x: motionDistance.medium, transition: exitTransition },
};

/* -------------------------------------------------------------------------- */
/* Product content                                                            */
/* -------------------------------------------------------------------------- */

// The chat's Sidebar item: an action, matched by its label (Oct 27, 2026: "Ask Intercept Live", was "Ask Intercept").
const askInterceptLabel = "Ask Intercept Live";
// What Ask in an alert toast asks for the clinician (Scenario 1, step 3: the patient at a glance).
const patientOverviewQuestion = "Quick overview";

// The Clinical workspace's items (intercept.ds `sidebar` Role=Clinical, Nov 16, 2026; PRD Sidebar NAV-020). No Search
// item (Oct 31, 2026, user's call): search happens in Ask Intercept Live. The Census page is **Patients**, the full list
// of everyone treated, in hospital or not (Nov 16, 2026, user's call); Alert Queue became Inbox. Virtual Sepsis is no
// longer a row (Nov 20, 2026 resync, user's call): Protocols lists it and opens it (`subPages`, PRD Sidebar NAV-044).
const askGroup: SidebarNavItem[] = [{ icon: SparklesIcon, activeIcon: SparklesSolidIcon, label: askInterceptLabel }];

const clinicalGroups: SidebarNavItem[][] = [
	askGroup,
	[
		{ icon: SquareActivityIcon, activeIcon: SquareActivitySolidIcon, label: "Monitoring", navigateTo: "Monitoring" },
		{ icon: InboxIcon, activeIcon: InboxSolidIcon, label: "Inbox", navigateTo: "Inbox" },
		{ icon: MessageCircleTextIcon, activeIcon: MessageCircleTextSolidIcon, label: "Messages", navigateTo: "Messages" },
		{ icon: ListCheckIcon, activeIcon: ListCheckSolidIcon, label: "Protocols", navigateTo: "Protocols" },
	],
	[
		{ icon: CircleUserIcon, activeIcon: CircleUserSolidIcon, label: "Patients", navigateTo: "Patients" },
		{ icon: CalendarIcon, activeIcon: CalendarSolidIcon, label: "Schedule", navigateTo: "Schedule" },
		{ icon: ChartColumnIcon, activeIcon: ChartColumnSolidIcon, label: "Analytics", navigateTo: "Analytics" },
	],
];

// Intercept's Marketplace sidebar, the oversight side (intercept.ds `sidebar` Role=Marketplace oversight; PRD Sidebar NAV-022). No
// Open shifts: on this side they're Requests' Open shifts quick view, the same records (PRD Marketplace MKT-041).
const marketplaceGroups: SidebarNavItem[][] = [
	askGroup,
	[
		{ icon: BriefcaseBusinessIcon, activeIcon: BriefcaseBusinessSolidIcon, label: "Requests", navigateTo: "Requests" },
		{ icon: UsersIcon, activeIcon: UsersSolidIcon, label: "Clinician network", navigateTo: "Clinician network" },
	],
	[{ icon: FileTextIcon, activeIcon: FileTextSolidIcon, label: "Contracts & billing", navigateTo: "Contracts & billing" }],
];

// Intercept's Administration sidebar (intercept.ds `sidebar` Role=Administration; PRD Sidebar NAV-021).
const administrationGroups: SidebarNavItem[][] = [
	askGroup,
	[
		{ icon: RadarIcon, activeIcon: RadarSolidIcon, label: "Operations", navigateTo: "Operations" },
		{ icon: CalendarCheckIcon, activeIcon: CalendarCheckSolidIcon, label: "Coverage", navigateTo: "Coverage" },
		{ icon: ContactIcon, activeIcon: ContactSolidIcon, label: "Providers", navigateTo: "Providers" },
		{ icon: BuildingIcon, activeIcon: BuildingSolidIcon, label: "Hospitals", navigateTo: "Hospitals" },
	],
	[
		{ icon: ShieldCheckIcon, activeIcon: ShieldCheckSolidIcon, label: "Compliance", navigateTo: "Compliance" },
		{ icon: SettingsIcon, activeIcon: SettingsSolidIcon, label: "System", navigateTo: "System" },
	],
];

/** The account menu's props, as the app header takes them. */
type AppHeaderAccountMenu = Omit<AccountMenuProps, "children" | "user">;

/** The three workspaces (Left Nav Spec), switched from the account menu (PRD Account menu ACM-010). */
type InterceptLiveWorkspace = "Clinical" | "Marketplace" | "Administration";

// Each workspace's sidebar and its line in the account menu. Each lands on its first page (Monitoring, Requests,
// Operations). None has a tag: the Left Nav Spec's "Preview" on Marketplace isn't followed (PRD Account menu ACM-010).
const workspaceNav: Record<InterceptLiveWorkspace, { description: string; groups: SidebarNavItem[][] }> = {
	Clinical: { description: "Patients, alerts and messages", groups: clinicalGroups },
	Marketplace: { description: "Open shifts and coverage requests", groups: marketplaceGroups },
	Administration: { description: "Operations, coverage and providers", groups: administrationGroups },
};

const allWorkspaces = Object.keys(workspaceNav) as InterceptLiveWorkspace[];

/**
 * Pages opened from another page rather than from the Sidebar, by the page that opens them: Protocols lists the protocols
 * and opens each one (PRD Sidebar NAV-044). The Sidebar shows the parent as current while one is open.
 */
const subPages: Partial<Record<string, string>> = { "Virtual Sepsis": "Protocols" };

/** The Sidebar item a page belongs to: its own, or its parent's. */
const navItemOf = (page: string) => subPages[page] ?? page;

/** The workspace a page belongs to; none for a page outside the sidebars (Profile). */
function workspaceOf(page: string) {
	return allWorkspaces.find((workspace) =>
		workspaceNav[workspace].groups.some((group) => group.some((item) => item.navigateTo === navItemOf(page))),
	);
}

/** Where a workspace lands: its first page. */
function landingPage(workspace: InterceptLiveWorkspace) {
	return workspaceNav[workspace].groups.flat().find((item) => item.navigateTo)?.navigateTo as InterceptLivePage;
}

const clinicalOnly: InterceptLiveWorkspace[] = ["Clinical"];

/** An account's workspaces, its landing one first. */
const workspacesOf = (account: SignInAccount) => account.workspaces ?? clinicalOnly;

/** Whether an account opens an app of its own (the specialist's, a hospital's) instead of this shell's workspaces. */
const hasOwnApp = (account: SignInAccount) => Boolean(account.specialistId || account.hospital);

/** Whether someone with these workspaces has the page; one outside the sidebars (Profile) is everyone's. */
function canOpenPage(workspaces: InterceptLiveWorkspace[], page: string) {
	const workspace = workspaceOf(page);
	return !workspace || workspaces.includes(workspace);
}

/** Takes every toast away, the kept ones too (a ringing call): they were for whoever was signed in. */
function dropToasts() {
	for (const { id } of toast.getToasts()) {
		setToastKept(id, false);
		toast.dismiss(id);
	}
}

const navFooter: SidebarNavItem[] = [
	{ icon: BookOpenTextIcon, activeIcon: BookOpenTextSolidIcon, label: "Documentation" },
	{ icon: LifeBuoyIcon, activeIcon: LifeBuoySolidIcon, label: "Support" },
];

// Every page (each workspace's Sidebar pages, then Profile), with the empty state it shows when a layout doesn't render it. Ask Intercept isn't a page (it
// opens over the current one), so it has no entry.
const emptyPages = {
	// The Monitoring page is the Specification's Tele-Critical Care Clinical Surveillance module: the patients in
	// hospital now.
	Monitoring: {
		title: "No patients being monitored",
		description: "Patients you're monitoring will appear here, with their live vitals and trends.",
	},
	Inbox: {
		title: "Nothing in your inbox",
		description: "Alerts, notes and orders waiting on you will appear here.",
	},
	Messages: {
		title: "No messages yet",
		description: "Messages with your patients' bedside nurses, from every hospital you cover, will appear here.",
	},
	Protocols: {
		title: "No protocols running",
		description: "Protocols tracking your patients, like Virtual Sepsis, will appear here.",
	},
	"Virtual Sepsis": {
		title: "No patients on sepsis watch",
		description: "Patients flagged by sepsis screening will appear here.",
	},
	// Everyone the program has treated, in hospital or not (the Census page until Nov 16, 2026).
	Patients: {
		title: "No patients yet",
		description: "Every patient you've cared for will appear here, whether they're in hospital or not.",
	},
	Schedule: {
		title: "No shifts scheduled",
		description: "Your shifts across your hospitals will appear here.",
	},
	Analytics: {
		title: "No analytics yet",
		description: "Once your patients have activity, you'll see trends and outcomes here.",
	},
	// Marketplace (Intercept oversight).
	Requests: {
		title: "No coverage requests",
		description: "Hospitals' requests for specialists and shift coverage will appear here.",
	},
	"Clinician network": {
		title: "No clinicians yet",
		description: "Clinicians who take Marketplace shifts will appear here, with their credentials.",
	},
	// No rates, invoices or settlement in this phase (SC-09; PRD Marketplace MKT-003), as the specialist's Earnings.
	"Contracts & billing": {
		title: "Not shown in this phase",
		description: "Contracts and billing will appear here once the Marketplace launches.",
	},
	// Administration (Intercept).
	Operations: {
		title: "Nothing to show yet",
		description: "Shifts, call queues and who's online will appear here.",
	},
	Coverage: { title: "No coverage scheduled", description: "Shift coverage across your hospitals will appear here." },
	Providers: { title: "No providers yet", description: "Clinicians, their licenses and privileges will appear here." },
	Hospitals: {
		title: "No hospitals yet",
		description: "Hospitals, their setup and integration status will appear here.",
	},
	Compliance: {
		title: "Nothing to review",
		description: "Audit logs, credential expiries and access reviews will appear here.",
	},
	System: { title: "No system settings yet", description: "Platform settings, integrations and roles will appear here." },
	// The account menu's Profile & credentials, outside the sidebars.
	Profile: {
		title: "No credentials on file",
		description: "Your licenses, hospital privileges and when each one expires will appear here.",
	},
} satisfies Record<string, { title: string; description: string }>;

type InterceptLivePage = keyof typeof emptyPages;

/** Every page, in the Sidebars' order (Clinical, Marketplace, Administration), then Profile. */
const interceptLivePages = Object.keys(emptyPages) as InterceptLivePage[];

/** "Wed Oct 21 · 4:54 PM" in the user's locale: weekday, month and day (without the locale's commas), then the time. */
function formatClock(date: Date) {
	const day = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" })
		.formatToParts(date)
		.filter((part) => part.type !== "literal")
		.map((part) => part.value)
		.join(" ");
	const time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(date);
	return `${day} · ${time}`;
}

/** "Day shift, Wed, Dec 16 · ends 8:00 PM", over a handoff. */
function shiftLine(shiftName: string, endsAt: string | undefined, now: number) {
	const day = new Date(now).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
	if (!endsAt) return `${shiftName}, ${day}`;
	const time = new Date(endsAt).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
	return `${shiftName}, ${day} · ${Date.parse(endsAt) < now ? "ended" : "ends"} ${time}`;
}

/** Time left in the shift, "Shift ends in 3h 45m" ("in 45m" under an hour), or "Shift ended" once it's past. */
function formatShiftRemaining(endsAt: string, now: number) {
	const minutes = Math.ceil((Date.parse(endsAt) - now) / 60_000);
	if (minutes <= 0) return "Shift ended";
	const hours = Math.floor(minutes / 60);
	return `Shift ends in ${hours ? `${hours}h ` : ""}${minutes % 60}m`;
}

/**
 * The page's color mode, kept as the `.dark` class on <html> (so portaled menus and tooltips follow it too). It also
 * watches the class, so anything else that changes it (e.g. Storybook's toolbar) stays in sync. An app would usually
 * own this in its theme provider instead.
 */
function useDocumentTheme() {
	const read = () =>
		typeof document !== "undefined" && document.documentElement.classList.contains("dark") ? "dark" : "light";
	const [theme, setTheme] = React.useState<"light" | "dark">(read);

	React.useEffect(() => {
		const observer = new MutationObserver(() => setTheme(read()));
		observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
		return () => observer.disconnect();
	}, []);

	const toggleTheme = React.useCallback(() => {
		document.documentElement.classList.toggle("dark", read() === "light");
	}, []);

	return { theme, toggleTheme };
}

/**
 * The sticky header, with a subtle shadow while the page scrolls under it, fading with the padding (same 300ms and
 * curve as standardTransition; instant under reduced motion).
 */
const headerClassName = (compact: boolean) =>
	cn(
		"sticky top-0 z-20 bg-background transition-[box-shadow] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none",
		compact ? "shadow-sm" : "shadow-none",
	);

/**
 * A patient's page's app header (PRD Patient details PDP-016, Dec 22, 2026, user's call): not sticky, so it scrolls
 * away with the page and back in with it, moving exactly with the scroll, and the Patient Header row sticks at the very
 * top. `relative z-20` keeps it over the page's raised layers where they meet.
 */
const patientHeaderClassName = "relative z-20 bg-background";

/* -------------------------------------------------------------------------- */
/* Intercept Live shell                                                       */
/* -------------------------------------------------------------------------- */

/** A patient's details, as the shell shows them: the name for the header's breadcrumb, the page, and the header's actions. */
type PatientDetailsView = {
	name: string;
	content: React.ReactNode;
	headerActions?: Pick<
		AppHeaderPatientProps,
		| "onVideoConsult"
		| "onOpenMessages"
		| "unreadMessages"
		| "onRaiseConcern"
		| "onEscalate"
		| "moreActions"
		| "createActions"
		| "team"
		| "onOpenTeam"
	>;
	/** The care team panel's groups, opened from the header's care team avatars (PRD Care team). */
	careTeam?: PatientCareTeamGroup[];
	/**
	 * The care team panel's Request specialist, at its bottom (PRD Specialty Care Access §3): the same as + › Request
	 * specialist. None without it.
	 */
	onRequestSpecialist?: () => void;
	/** The patients of the list the patient was opened from, in its order, for the census list (only those in hospital show; PRD PDP-015). */
	patientList?: CensusListEntry[];
	/** The patient's tags ("Ventilated"…), for Ask Intercept Live's questions about them. */
	tags?: string[];
	/** Their avatar (photo, else initials in their tone), for Ask Intercept Live's patient chip. */
	avatar?: AskInterceptPatientAvatar;
};

/** Where the open patient sits in the list it was opened from, to step to the previous or next one (PRD PDP-015). */
type PatientStepper = {
	previousId?: string;
	nextId?: string;
	/** 1-based, e.g. 3 of 14. Missing when the patient wasn't opened from a list. */
	position?: { index: number; count: number };
	/** The ids of the list the patient was opened from, in its order; the page's own list when opened from elsewhere. */
	list?: string[];
	onSelectPatient: (patientId: string) => void;
	/** Opened answering a consult request (`openPatient`'s `consult`): the page opens with the video consult on. */
	consult?: "answered";
	/** Opened at an alert's pathway (`openPatient`'s `pathway`): the page opens with its Pathway panel out. */
	pathway?: PatientPathwayTarget;
	/** Opened on a tab (`openPatient`'s `section`): the page opens there instead of the Overview. */
	section?: string;
};

/**
 * Where the patient's page opens its Pathway panel: an alert's pathway, and a part of it to scroll to, e.g. the
 * discharge referrals a notice is about. The alert panel shows the same pathway (Pathway, on its score line).
 */
type PatientPathwayTarget = { alertId?: string; focus?: "discharge" };

/** The patient whose details are open, and the list they were opened from. */
type OpenPatient = {
	id: string;
	list?: string[];
	consult?: "answered";
	pathway?: PatientPathwayTarget;
	/** The tab the page opens on (`openPatient`'s `section`), e.g. a notice's Review handoff opens Discharge (Scenario 6). */
	section?: string;
};

/**
 * A clinician on shift with the user: the header's team, and the Intercept team its panel lists outside a patient (PRD
 * Care team CTM-040).
 */
type TeamOnShiftPerson = AppHeaderPerson & {
	/** What they do at the hub: "Intercept APP", "Intercept RN". */
	role?: string;
	presence?: "online" | "away" | "offline";
};

/** The handoff on screen: the clinician's own, or the one they received, by its sender's name. */
type HandoffView = { from?: string };

/** A huddle or a message started from the team on shift's panel, and who it's for. */
type TeamOnShiftAction = "huddle" | "message";

type InterceptLiveProps = {
	/**
	 * Preformatted date and time, e.g. "Wed Oct 21 · 4:54 PM". Defaults to the user's current date and time, in their
	 * locale, updating every minute; pass one to pin the clock (e.g. for a screenshot).
	 */
	clock?: string;
	user: AppHeaderUser;
	/**
	 * When the user's shift ends, ISO 8601. The header counts down to it, updating each minute ("Shift ends in 3h 45m").
	 * Without it, or before the first client render, `user.shiftEnds` shows as given.
	 */
	shiftEndsAt?: string;
	/**
	 * The clinicians on shift with the user: overlapping in the header, and the panel they open off a patient's page, the
	 * care team panel's Intercept team alone (PRD Care team CTM-040).
	 */
	team: TeamOnShiftPerson[];
	/**
	 * Start huddle (while online) or Message on someone in the team on shift's panel, and Add people in a huddle, with who
	 * it's for. Reported only: the huddle call opens on its own (CTM-041) and Message opens Messages (MSG-025).
	 */
	onTeamAction?: (action: TeamOnShiftAction, person: { name: string; role?: string }) => void;
	/**
	 * The workspaces `user`'s role gives them (PRD Roles ROL-020), switched from the account menu (PRD Account menu
	 * ACM-010). By default their account's (`accounts`), else Clinical alone, a clinician's; with one, there's no switcher.
	 */
	workspaces?: InterceptLiveWorkspace[];
	/**
	 * The workspace on screen from the start when `defaultPage` is outside the sidebars (Profile), e.g. from a shared
	 * link; a Sidebar page always opens in its own workspace. Clinical by default.
	 */
	defaultWorkspace?: InterceptLiveWorkspace;
	/**
	 * The shift the user is on (hospitals, call queues), for the account menu's My shift and the header's and menu's Start handoff; its end is
	 * `shiftEndsAt`'s countdown. Without it, the user is off shift: no My shift, and Sign out doesn't ask to hand off.
	 */
	shift?: Omit<AccountMenuShift, "ends">;
	/**
	 * The Schedule page's shifts and hospitals. With them, each of `shift`'s hospitals and call queues counts the user's
	 * upcoming shifts there and opens Schedule › My shifts on them (PRD Account menu ACM-030). Without them, they're text.
	 */
	shiftSchedule?: { shifts: ScheduleShift[]; openShifts?: ScheduleShift[]; hospitals: { id: string; name: string }[] };
	/** Unread messages. From 1, the Sidebar's Messages item shows a flashing brand dot (`navAlerts.Messages` wins). */
	unreadMessages: number;
	/**
	 * One of the unread messages is urgent (Dec 14, 2026, user's call; PRD Messages MSG-012): the Sidebar's Messages dot
	 * turns red and flashes with the alert dots, read "Messages, Urgent unread". Only with `unreadMessages` from 1.
	 */
	urgentMessages?: boolean;
	/**
	 * The content of each page the layout builds. The Sidebar's other pages show their title and an empty state. A page
	 * can open its own side panel right of the canvas with PagePanel (e.g. Monitoring's live feed).
	 */
	pages: Partial<Record<InterceptLivePage, React.ReactNode>>;
	/** The page shown first. Monitoring by default, the Sidebar's first page. */
	defaultPage?: InterceptLivePage;
	/**
	 * A patient's details page (PRD Patient details), shown over the current page when the page opens one of its
	 * patients: the header turns to its patient variant, with a breadcrumb back. Gets the patient's id and where they sit
	 * in the list they were opened from; returns their name and page, or null for a patient it can't show. Without it,
	 * opening a patient leaves the page as it is.
	 */
	renderPatientDetails?: (patientId: string, stepper: PatientStepper) => PatientDetailsView | null;
	/**
	 * An alert, opened (the alert modal), when a page opens one: a monitoring card's alert bar or an alert toast's maximize
	 * button. Gets the patient and the alert (none from a card: the layout picks the one its bar shows), and `open` /
	 * `onOpenChange` for the modal, kept after it closes so it can animate out. Without it, opening an alert opens the
	 * patient's details.
	 */
	renderAlert?: (target: OpenAlert, controls: AlertControls) => React.ReactNode;
	/**
	 * The app's alerts, for the flags whose popover leads to an alert's pathway: Fall risk's "View fall prevention
	 * pathway", wherever the flag shows (cards, the patient's page, the alert modal), when the patient has a bed sensor
	 * alert. It opens the patient's page with that pathway out. Without them, no flag has the button.
	 */
	alerts?: TriageAlert[];
	/** A patient whose details show first, over `defaultPage`, with the list to step through. */
	defaultPatient?: OpenPatient;
	/**
	 * An alert open from the start, over the page (and `defaultPatient`, if set), as if the user had opened it: the
	 * patient's alert modal (their top alert without an `alertId`, as a card's alert bar opens it), with `consult: true`
	 * its video consult already calling, as its Video consult button does. Needs `renderAlert`.
	 */
	defaultAlert?: OpenAlert;
	/**
	 * The clinician's shift handoff open from the start, over `defaultPage` (and under `defaultPatient`, if set), as Start
	 * handoff opens it; with `from`, the handoff they received from that clinician, as Review handoff does. Needs
	 * `shiftHandoff`.
	 */
	defaultHandoff?: boolean | { from: string };
	/**
	 * The tab, panels and modals open from the start (`location-state.tsx`: `tab`, `panels`, `alertPanels`, `side`,
	 * `feed`, `filters`), e.g. from a shared link. Each applies to the first part that opens with it: the patient's tab to
	 * `defaultPatient`'s page, `alertPanels` to `defaultAlert`.
	 */
	defaultLocationState?: LocationState;
	/**
	 * Where the user is, each time it changes (and once at the start): the Sidebar's page, and the patient whose details
	 * are open over it, if any. E.g. to keep the address in step, so a shared link opens the same place.
	 */
	/**
	 * The address of a place in the app: a Sidebar page, or a patient's page over it. With it, the Sidebar's pages and the
	 * pages' patient cards and rows (and the census list, and the live feed's patient lines) are links, so Cmd/Ctrl+click,
	 * a middle-click or "Open in new tab" open them in a new tab while a plain click still moves in place. The prototype
	 * builds it from the story's address (`usePrototypeLocation`). With `handoff`, the shift handoff's page over `page`
	 * (`handoffFrom`: the one received from that clinician): Start handoff and Review handoff open it in a new
	 * tab, and in place without an address.
	 */
	locationHref?: (location: {
		/** Who's signed in, when it isn't `user` (their account's id), so the new tab opens as them. */
		accountId?: string;
		/** A Sidebar page, or with `accountId` a page of a specialist's or a hospital's own app ("My bookings"). */
		page: string;
		/**
		 * The workspace the page opens in: its own, or the one on screen for a page outside the sidebars (Profile). None
		 * for a page of an app of its own.
		 */
		workspace?: InterceptLiveWorkspace;
		patientId?: string;
		handoff?: boolean;
		handoffFrom?: string;
		/** What the page opens with, in a specialist's or a hospital's own app. */
		state?: LocationState;
	}) => string | undefined;
	onLocationChange?: (location: {
		/** Who's signed in, when it isn't `user`: their account's id. */
		accountId?: string;
		/** The workspace on screen (the account menu's), whose Sidebar shows. None in a specialist's or a hospital's own app. */
		workspace?: InterceptLiveWorkspace;
		/** The page on screen; in a specialist's or a hospital's own app, one of its own ("My bookings"). */
		page?: string;
		patientId?: string;
		/** The alert open over it (the alert modal), if any, and whether it was opened with its video consult calling. */
		alert?: { patientId: string; consult?: boolean };
		/** The shift handoff's page is open over `page`, with `patientId`'s over it if there's one. */
		handoff?: boolean;
		/** Whose handoff it is, when it's one the clinician received. */
		handoffFrom?: string;
		/** The tab, panels and modals open now, each missing at its default (`location-state.tsx`). */
		state: LocationState;
	}) => void;
	/**
	 * Answers questions in Ask Intercept Live, with the page and the patient on screen. Without it, the chat greets the
	 * user and says it can't answer yet.
	 */
	askIntercept?: AskInterceptResponder;
	/**
	 * Drafts a thread's quick request from its instructions, reading the conversation and the patient's chart (PRD
	 * Messages MSG-005). Without it, a command writes its message with the placeholders filled.
	 */
	draftQuickRequest?: QuickRequestDrafter;
	/**
	 * The clinician's own quick requests, saved from earlier, offered in every thread after the built-in ones (PRD
	 * Messages MSG-005). Read when the shell mounts.
	 */
	savedQuickRequests?: QuickRequest[];
	/**
	 * What Ask Intercept Live tells the user unasked, e.g. that patients' alerts changed. Each new `id` is posted once in
	 * the conversation, whether the chat is open or not.
	 */
	askInterceptNotice?: AskInterceptNotice;
	/**
	 * The Sidebar's Prototype menu (prototype only, not the product): scenarios, views and shortcuts that jump to a
	 * specific moment of the prototype, grouped by `group`. With `onResetPrototype`, "Reset prototype" closes the menu
	 * after a divider. Without either, there's no Prototype item.
	 */
	prototype?: PrototypeShortcut[];
	/** "Reset prototype": starts the prototype over, in its initial state. */
	onResetPrototype?: () => void;
	/**
	 * Intercept's specialist network (PRD Specialty Care Access §4.3). With it and a Prototype menu, the menu's **Specialist
	 * consult** group switches to the specialist's side of a consult: **View as** the specialist of the latest consult
	 * (their Marketplace › Consults, `SpecialistWorkspace`), **Back to** the signed-in clinician, and **Specialists answer
	 * on their own** (on: the consult service answers offers and delivers a recommendation after each video consult; off:
	 * the specialist does, from their Consults). A delivered recommendation toasts here either way (SCA-051).
	 */
	specialistWorkspace?: { network: SpecialistNetwork };
	/**
	 * The Marketplace's hospitals, requests, clinicians and agreements, for the apps of their own: a specialist's Open
	 * shifts, My bookings, Schedule and Credentials, and a hospital's Marketplace (PRD Marketplace §5, §6). The same
	 * requests Intercept oversight's pages show. Without it, those pages are empty states.
	 */
	marketplace?: HospitalMarketplace;
	/**
	 * Everyone the prototype can sign in as (PRD Sign in SGN-030), `user` among them or not: the Sign in page lists them,
	 * and the Prototype menu's **Signed in as** group has **View as** each one, and **Back to** `user`. Each sees only
	 * their own role's workspaces (PRD Roles ROL-020). Between clinicians the app stays where it is, with their role: an
	 * APP's supervised orders wait for the intensivist's co-signature (PRD Patient details — Orders PDR-062), and the next
	 * shift's clinician gets the handoff sent to them (PRD Shift handoff).
	 */
	accounts?: SignInAccount[];
	/**
	 * Who's signed in from the start, by account id, e.g. from a shared link; `user` by default. A page `user` doesn't
	 * have (Marketplace › Requests) opens as the first account that does.
	 */
	defaultAccountId?: string;
	/** The page a link opens on in `defaultAccountId`'s own app (a specialist's, a hospital's), in any case: "my bookings". */
	defaultOwnAppPage?: string;
	/** Starts on the Sign in page. */
	defaultSignedOut?: boolean;
	/**
	 * The shift handoff (PRD Shift handoff): the clinician's patients as they stand and who comes on next
	 * (`useShiftHandoffData`). With it, Start handoff, in the header, the account menu and when signing out, opens the
	 * handoff's own page. Without it, there's no Start handoff.
	 */
	shiftHandoff?: ShiftHandoffData;
	/**
	 * An alert dot on Sidebar items, by page: the severity to show, e.g. Monitoring's worst open alert. It flashes while
	 * shown; none, or `resolved`, shows no dot.
	 */
	navAlerts?: Partial<Record<InterceptLivePage, SidebarAlert>>;
	/** Parts the layout adds inside the shell, where they can open patients, e.g. its alert toasts (`AlertToasts`). */
	children?: React.ReactNode;
};

/**
 * The alert a page opened: the patient's, and which one when the page knows (a toast does, a card's bar doesn't).
 * `consult`: opened to start the video consult, so the call is already ringing.
 */
type OpenAlert = {
	patientId: string;
	alertId?: string;
	consult?: boolean | "answered";
	focus?: "discharge";
	/** Opened to answer an escalation, by its request; with no `alertId`, one sent with no alert. `declining` asks why. */
	escalation?: string;
	declining?: boolean;
};

/** What the alert modal needs from the shell. */
type AlertControls = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Closes the modal and opens the patient's details. */
	openPatient: () => void;
};

/** One entry in the Sidebar's Prototype menu. */
type PrototypeShortcut = {
	/** The menu group it sits in, e.g. "Scenarios", "Views", "Shortcuts". */
	group: string;
	label: string;
	/** The page it opens. */
	page?: InterceptLivePage;
	/** A patient whose details it opens, over `page`. */
	patientId?: string;
	/** An alert it opens (the alert modal) over `page`, with `consult: true` its video consult calling. */
	alert?: OpenAlert;
	/** Anything else it does, e.g. restart the scripted live feed. */
	onSelect?: () => void;
	/** A view that stays on until chosen again (e.g. the Kanban board): shown with a check while it's on. */
	checked?: boolean;
	/** A page outside the prototype it opens in a new tab instead (e.g. a demo storyboard), with an external-link icon. */
	href?: string;
	/** An icon at the item's end, where a storyboard's external-link icon sits, e.g. play for a scenario. */
	icon?: LucideIcon;
	/** Keeps the specialist's side on screen (Prototype › View as specialist); any other shortcut goes back to the clinician's. */
	keepsSpecialistView?: boolean;
};

const noAlerts: TriageAlert[] = [];

/** A teammate on shift as a huddle's person. */
const huddlePerson = (person: TeamOnShiftPerson): HuddlePerson => ({
	name: person.name,
	role: person.role,
	initials: person.initials,
	photo: person.src,
	tone: person.tone,
	presence: person.presence,
});

/** The care team without the signed-in clinician, who doesn't call or message themselves (Prototype › View as). */
const withoutMember = (groups: PatientCareTeamGroup[], name: string) =>
	groups.map((group) => ({ ...group, members: group.members.filter((member) => member.name !== name) }));

/** A care team panel's person as a new message's recipient. */
const newMessageRecipient = (
	person: { name: string; role?: string; initials: string; photo?: string; tone?: NewMessageRecipient["tone"]; presence?: NewMessageRecipient["presence"] },
	organization?: string,
): NewMessageRecipient => ({
	name: person.name,
	role: person.role,
	organization,
	initials: person.initials,
	photo: person.photo,
	tone: person.tone,
	presence: person.presence,
});

/**
 * The team on shift as the care team panel's Intercept team (its `intercept` variant, PRD Care team CTM-040): Start
 * huddle while online (the huddle call, CTM-041) and Message, each reported with who it's for.
 */
function teamOnShiftGroups(
	team: TeamOnShiftPerson[],
	onTeamAction?: (action: TeamOnShiftAction, person: { name: string; role?: string }) => void,
	newMessage?: PatientNavigation["newMessage"],
	onHuddle?: (person: TeamOnShiftPerson) => void,
): CareTeamPanelGroup[] {
	return [
		{
			id: "intercept",
			label: "Intercept team",
			kind: "intercept",
			members: team.map((person) => ({
				id: person.name,
				name: person.name,
				role: person.role,
				initials: person.initials,
				photo: person.src,
				tone: person.tone,
				presence: person.presence,
				videoCallLabel: "Start huddle with",
				// Reported, then the huddle call opens (`huddle/huddle-call.tsx`, CTM-041).
				onVideoCall:
					onTeamAction || onHuddle
						? () => {
								onTeamAction?.("huddle", { name: person.name, role: person.role });
								onHuddle?.(person);
							}
						: undefined,
				// Reported, then a new message to them about no patient (MSG-025) when the layout has Messages.
				onMessage:
					onTeamAction || newMessage
						? () => {
								onTeamAction?.("message", { name: person.name, role: person.role });
								newMessage?.({ to: newMessageRecipient({ ...person, photo: person.src }) });
							}
						: undefined,
			})),
		},
	];
}

/**
 * Intercept Live's Provider Desktop: the Sidebar (collapsed to its rail by default, and on its own at lg and below;
 * DESIGN.md "Sidebar auto-collapses at lg and below") beside the canvas, with the sticky
 * AppHeader over the current page. Figma origin: Intercept-Live › Census (1:350).
 */
function InterceptLive({
	clock,
	user: signedInUser,
	shiftEndsAt: signedInShiftEndsAt,
	team: teamOnShift,
	onTeamAction,
	workspaces: givenWorkspaces,
	defaultWorkspace,
	shift: signedInShift,
	shiftSchedule,
	unreadMessages,
	urgentMessages = false,
	pages,
	defaultPage: requestedPage = "Monitoring",
	renderPatientDetails,
	renderAlert,
	alerts,
	defaultPatient: requestedPatient,
	defaultAlert: requestedAlert,
	defaultHandoff = false,
	defaultLocationState: requestedState,
	onLocationChange,
	locationHref: locationHrefIn,
	askIntercept,
	draftQuickRequest,
	savedQuickRequests,
	askInterceptNotice,
	prototype: prototypeShortcuts = [],
	onResetPrototype,
	specialistWorkspace,
	marketplace,
	accounts,
	defaultAccountId,
	defaultOwnAppPage,
	defaultSignedOut = false,
	shiftHandoff: signedInShiftHandoff,
	navAlerts,
	children,
}: InterceptLiveProps) {
	// `user`'s own, from their account when it isn't said.
	const signedInAccount = accounts?.find((item) => item.user.name === signedInUser.name);
	const signedInWorkspaces = givenWorkspaces ?? signedInAccount?.workspaces ?? clinicalOnly;
	// Signed in as someone else (the Sign in page, or Prototype › View as), by name: the app as theirs, with `user` on the
	// team when it's another clinician (in their place, when they were on it).
	const [viewingAs, setViewingAs] = React.useState<string | null>(() => {
		const requested =
			accounts?.find((item) => item.id === defaultAccountId) ??
			// A link to a page `user`'s role doesn't have opens as someone whose role does.
			(canOpenPage(signedInWorkspaces, requestedPage)
				? undefined
				: accounts?.find((item) => !hasOwnApp(item) && canOpenPage(workspacesOf(item), requestedPage)));
		return requested && requested.user.name !== signedInUser.name ? requested.user.name : null;
	});
	const account =
		viewingAs === null || viewingAs === signedInUser.name
			? undefined
			: accounts?.find((item) => item.user.name === viewingAs);
	// A specialist or a hospital's administrator has an app of their own, over this one, which stays `user`'s underneath.
	const accountInShell = account && !hasOwnApp(account) ? account : undefined;
	// A link to a page of that app: its page and view are the app's, not this one's underneath. Used once.
	const [ownAppLink, setOwnAppLink] = React.useState(() =>
		account && hasOwnApp(account) ? { accountId: account.id, page: defaultOwnAppPage, state: requestedState } : undefined,
	);
	const [opensOwnApp] = React.useState(Boolean(ownAppLink));
	const defaultLocationState = opensOwnApp ? undefined : requestedState;
	const user = accountInShell?.user ?? signedInUser;
	const workspaces = accountInShell ? workspacesOf(accountInShell) : signedInWorkspaces;
	const { superAdmin } = accountInShell ?? signedInAccount ?? {};
	const currentUser = React.useMemo(() => ({ ...user, superAdmin }), [user, superAdmin]);
	// Without Clinical there's no shift, and nothing of a patient: no team, handoff, clinical chat, alerts or toasts
	// (PRD Sign in SGN-021).
	const isClinical = workspaces.includes("Clinical");
	const shift = isClinical ? signedInShift : undefined;
	const shiftEndsAt = isClinical ? (accountInShell?.shiftEndsAt ?? signedInShiftEndsAt) : undefined;
	const viewedShift = accountInShell?.shiftHandoff;
	const ownShiftHandoff = React.useMemo(
		() => (isClinical && signedInShiftHandoff ? { ...signedInShiftHandoff, ...viewedShift } : undefined),
		[isClinical, signedInShiftHandoff, viewedShift],
	);
	// Where the app opens: the page asked for when the role has it, else where the role lands.
	const defaultPage = canOpenPage(workspaces, requestedPage) || (!accountInShell && !opensOwnApp) ? requestedPage : landingPage(workspaces[0]);
	const defaultPatient = isClinical && !opensOwnApp ? requestedPatient : undefined;
	const defaultAlert = isClinical && !opensOwnApp ? requestedAlert : undefined;
	const { theme, toggleTheme } = useDocumentTheme();
	// The Sign in page: from the start, or after signing out (which it then says).
	const [signedOut, setSignedOut] = React.useState<false | "start" | "signed-out">(defaultSignedOut ? "start" : false);
	// Start handoff and Review handoff open the page in a new tab (PRD Shift handoff HND-013). This may be that tab: it then hands off the app's patients as they stand there, as the clinician and in the theme the app shows.
	const handoffWindow = useHandoffWindow({
		opensHandoff: Boolean(defaultHandoff),
		shift: { clinician: user.name, theme, data: ownShiftHandoff },
		onSignedOut: () => {
			if (handoffWindow.isHandoffWindow) handoffWindow.close();
			else setHandoffView(null);
			setSignedOut("signed-out");
		},
		onAcknowledged: (from, count) => toastTakenOver(from, count),
		onAsk: (from, patientId) => askWhoHandedOff(from, patientId),
	});
	const sentShift = handoffWindow.shift;
	const shiftHandoff = sentShift?.data ?? ownShiftHandoff;
	const sentClinician = sentShift?.clinician;
	const sentTheme = sentShift?.theme;
	React.useEffect(() => {
		if (sentClinician) setViewingAs(sentClinician);
	}, [sentClinician]);
	const themeRef = React.useRef(theme);
	themeRef.current = theme;
	React.useEffect(() => {
		if (sentTheme && sentTheme !== themeRef.current) toggleTheme();
	}, [sentTheme, toggleTheme]);
	const team = React.useMemo(() => {
		if (!isClinical) return [];
		if (user === signedInUser) return teamOnShift;
		const signedInPerson: TeamOnShiftPerson = {
			name: signedInUser.name,
			initials: signedInUser.initials,
			src: signedInUser.src,
			tone: signedInUser.tone,
			role: `Intercept ${signedInUser.role?.toLowerCase() ?? "clinician"}`,
			presence: "online",
		};
		return teamOnShift.some((person) => person.name === user.name)
			? teamOnShift.map((person) => (person.name === user.name ? signedInPerson : person))
			: [signedInPerson, ...teamOnShift];
	}, [teamOnShift, user, signedInUser, isClinical]);
	// Collapsed to the rail by default, and always at lg (1024) and below.
	const { sidebarCollapsed, handleSidebarCollapsedChange } = useLayoutSidebar(true);
	// The app's avatar colors (`shared/patient-tones.tsx`), for the chat's patient chip.
	const toneOf = usePatientTone();
	const [page, setPage] = React.useState<InterceptLivePage>(defaultPage);
	// The workspace on screen: the one the page belongs to, kept on a page outside the sidebars (Profile). Switching it
	// in the account menu lands on its first page (PRD Account menu ACM-010).
	const [workspace, setWorkspace] = React.useState<InterceptLiveWorkspace>(
		() =>
			workspaceOf(defaultPage) ??
			(defaultWorkspace && workspaces.includes(defaultWorkspace) ? defaultWorkspace : workspaces[0]),
	);
	React.useEffect(() => {
		const pageWorkspace = workspaceOf(page);
		if (pageWorkspace) setWorkspace(pageWorkspace);
	}, [page]);
	// A place's address, with the workspace it opens in: the page's own, else (Profile) the one on screen.
	const locationHref = React.useMemo(
		() =>
			locationHrefIn &&
			((location: Omit<Parameters<typeof locationHrefIn>[0], "workspace" | "accountId">) =>
				locationHrefIn({
					...location,
					accountId: accountInShell?.id,
					workspace: workspaceOf(location.page) ?? workspace,
				})),
		[locationHrefIn, workspace, accountInShell?.id],
	);
	// The account menu's settings (PRD Account menu): the user's status, how Monitoring opens, and whether alerts ping.
	const [status, setStatus] = React.useState<AccountMenuStatus>("available");
	const [monitorView, setMonitorView] = React.useState<MonitorView>("full");
	const [alertSounds, setAlertSounds] = React.useState(true);
	const [shortcutsOpen, setShortcutsOpen] = React.useState(false);
	// The huddle with the team on shift (PRD Care team CTM-041): the latest Start huddle, and whether it's shrunk.
	const [huddle, setHuddle] = React.useState<{ invite: HuddleInvite; minimized: boolean } | null>(null);
	const startHuddle = React.useCallback(
		(person: TeamOnShiftPerson, patient?: HuddlePatient) =>
			setHuddle({ invite: { person: huddlePerson(person), patient, key: Date.now() }, minimized: false }),
		[],
	);
	const openShortcuts = React.useCallback(() => setShortcutsOpen(true), []);
	useShortcutsKey(openShortcuts);
	const [signOutOpen, setSignOutOpen] = React.useState(false);
	// The shift handoff, a page of its own over the app (PRD Shift handoff HND-012): the clinician's, or one they got.
	// Going anywhere else closes it; a patient opened from it shows over it, and Back returns to it.
	const [handoffView, setHandoffView] = React.useState<HandoffView | null>(() =>
		defaultHandoff ? (defaultHandoff === true ? {} : { from: defaultHandoff.from }) : null,
	);
	// The received handoff last opened in its own tab: its notice has nothing left to say here.
	const [reviewedInWindow, setReviewedInWindow] = React.useState<string>();
	const ownHandoff = useShiftHandoff(user.name);
	const incomingHandoffs = useIncomingHandoffs(user.name);
	// Patient details open over the page, which stays mounted underneath (PRD PDP-001); the Sidebar shows no item active meanwhile.
	const [openPatient, setOpenPatient] = React.useState<OpenPatient | null>(defaultPatient ?? null);
	// The alert modal over everything. The last alert stays after it closes, so the modal can animate out.
	// `key` counts the openings, so each one starts the modal afresh (its consult, its scroll).
	const [openAlert, setOpenAlert] = React.useState<(OpenAlert & { open: boolean; key: number }) | null>(() =>
		defaultAlert ? { ...defaultAlert, open: true, key: 1 } : null,
	);
	// The left side panel: Ask Intercept Live (an action, not a page: it leaves the current page as it is) or, on a
	// patient's page, the patient list. They share the place, so opening one closes the other.
	// A shared link's `side` opens one of them (the patient list only with a patient's page).
	const [leftPanel, setLeftPanel] = React.useState<"chat" | "patients" | null>(() =>
		defaultLocationState?.side === "chat" || (defaultLocationState?.side === "patients" && defaultPatient)
			? (defaultLocationState.side as "chat" | "patients")
			: null,
	);
	// The tab, panels and modals the parts report for the address (`location-state.tsx`).
	const { store: locationStore, state: reportedLocation, seed: seedLocation } = useLocationStateStore(defaultLocationState);
	const chatOpen = leftPanel === "chat";
	const setChatOpen = React.useCallback((open: boolean) => setLeftPanel(open ? "chat" : null), []);
	const toggleLeftPanel = React.useCallback(
		(panel: "chat" | "patients") => setLeftPanel((current) => (current === panel ? null : panel)),
		[],
	);
	const [patientListWidth, setPatientListWidth] = React.useState<number>(sidePanelWidth.min);
	// View choices that hold across pages (Group by hospital, each page's sort and My patients), so switching pages, or
	// opening a patient and coming back, keeps them.
	const [groupByHospital, setGroupByHospital] = React.useState(false);
	const [sortBy, setSortBy] = React.useState<PagePreferences["sortBy"]>({});
	const [sortReversed, setSortReversed] = React.useState<PagePreferences["sortReversed"]>({});
	const [scope, setScope] = React.useState<PagePreferences["scope"]>({});
	// Monitoring's Active alerts chip, for the alert toasts' ping.
	const [activeAlerts, setActiveAlerts] = React.useState(false);
	// Closed alert toasts stay closed across pages, until a reload.
	const [closedAlertToasts, setClosedAlertToasts] = React.useState<PagePreferences["closedAlertToasts"]>({});
	const currentPage = page === "Patients" ? "patients" : page === "Monitoring" ? "monitoring" : undefined;
	const pagePreferences = React.useMemo<PagePreferences>(
		() => ({
			groupByHospital,
			onGroupByHospitalChange: setGroupByHospital,
			sortBy,
			onSortByChange: (page, next) => setSortBy((current) => ({ ...current, [page]: next })),
			sortReversed,
			onSortReversedChange: (page, next) => setSortReversed((current) => ({ ...current, [page]: next })),
			scope,
			onScopeChange: (page, next) => setScope((current) => ({ ...current, [page]: next })),
			activeAlerts,
			onActiveAlertsChange: setActiveAlerts,
			currentPage,
			closedAlertToasts,
			onCloseAlertToast: (alertId, severity) =>
				setClosedAlertToasts((current) => ({ ...current, [alertId]: severity })),
			monitorView,
			alertSounds,
		}),
		[groupByHospital, sortBy, sortReversed, scope, activeAlerts, currentPage, closedAlertToasts, monitorView, alertSounds],
	);
	// Where the current page's side panel renders (PagePanel).
	const [panelSlot, setPanelSlot] = React.useState<HTMLDivElement | null>(null);
	// A patient page's own header actions (its video consult and messages panels; usePatientHeaderActions), over the
	// view's `headerActions`.
	const [patientHeaderActions, setPatientHeaderActions] = React.useState<PatientHeaderActions | null>(null);
	// The header's own buttons: the video consult with someone named is the care team panel's, not a header button.
	const { onVideoConsultWith: _videoConsultWith, ...appHeaderActions } = patientHeaderActions ?? {};
	// How many of a page's panels hide the toasts (the live feed, Filters; useHideToasts): both can be open, so closing one
	// keeps them hidden while the other stays.
	const [panelsHidingToasts, setPanelsHidingToasts] = React.useState(0);
	const setPanelHidesToasts = React.useCallback(
		(hidden: boolean) => setPanelsHidingToasts((count) => Math.max(0, count + (hidden ? 1 : -1))),
		[],
	);
	// Kept here, so the chat reopens at the width it was left at.
	const [chatWidth, setChatWidth] = React.useState<number>(sidePanelWidth.default);
	// Unread messages flash a brand dot on Messages (Nov 6, 2026, user's call: it replaced the header's Messages button),
	// red when one is urgent (Dec 14, 2026, as a patient's Messages tab), unless the page sets Messages' dot itself.
	const shownNavAlerts = React.useMemo<Partial<Record<InterceptLivePage, SidebarAlert>>>(
		() => ({
			...(unreadMessages > 0 ? { Messages: urgentMessages ? ("urgent" as const) : ("unread" as const) } : {}),
			...navAlerts,
		}),
		[navAlerts, unreadMessages, urgentMessages],
	);
	// The Sidebar's Ask Intercept Live: set below, once the chat's patient is known (it opens about the patient on screen).
	const sidebarChatRef = React.useRef(() => toggleLeftPanel("chat"));
	const groups = React.useMemo(
		() =>
			workspaceNav[workspace].groups.map((group) =>
				group.map((item) =>
					item.label === askInterceptLabel
						? // Pressed while its column is open: the solid sparkles, never the current page's look (PRD Sidebar NAV-030).
							{ ...item, pressed: chatOpen, onClick: () => sidebarChatRef.current() }
						: item.navigateTo
							? {
									...item,
									alert: shownNavAlerts[item.navigateTo as InterceptLivePage] ?? item.alert,
									// A link to the page, so Cmd/Ctrl+click opens it in a new tab.
									href: locationHref?.({ page: item.navigateTo as InterceptLivePage }),
								}
							: item,
				),
			),
		[toggleLeftPanel, shownNavAlerts, workspace, chatOpen, locationHref],
	);
	// The specialist's side of a consult (Prototype › Specialist consult): who's viewed, by id, or none for the clinician.
	// A specialist who signed in shows theirs the same way.
	const [specialistView, setSpecialistView] = React.useState<string | null>(null);
	const allSpecialistRequests = useAllSpecialistRequests();
	const specialistsAnswer = useSpecialistsAnswerOnTheirOwn();
	// The specialist of the latest consult: the one who accepted, else the one it went to first.
	const latestConsultSpecialist = React.useMemo(() => {
		if (!specialistWorkspace) return undefined;
		const latest = Object.values(allSpecialistRequests)
			.flat()
			.filter((item) => !item.progress.cancelled)
			.sort((a, b) => b.request.sentAt - a.request.sentAt)[0];
		const id = latest
			? (latest.request.recipients.find((other) => latest.progress.offers[other]?.status === "accepted") ??
				latest.request.prioritized ??
				latest.request.recipients[0])
			: undefined;
		const { specialists } = specialistWorkspace.network;
		return specialists.find((specialist) => specialist.id === id) ?? specialists[0];
	}, [specialistWorkspace, allSpecialistRequests]);
	const shownSpecialistId = specialistView ?? account?.specialistId;
	const viewedSpecialist = shownSpecialistId
		? specialistWorkspace?.network.specialists.find((specialist) => specialist.id === shownSpecialistId)
		: undefined;
	const viewedHospital = specialistView ? undefined : account?.hospital;
	// Someone else's app is on screen, over this one.
	const otherApp = Boolean(viewedSpecialist || viewedHospital);
	React.useEffect(() => {
		setSpecialistViewOn(Boolean(viewedSpecialist));
		return () => setSpecialistViewOn(false);
	}, [viewedSpecialist]);
	// The open patient's latest EHR-ordered consult still under way: Prototype › Change / Cancel the EHR order act on it
	// as the hospital's EHR would (SCA-015, SCA-063).
	const openPatientIdForOrders = openPatient?.id;
	const openEhrOrder = React.useMemo(() => {
		if (!openPatientIdForOrders) return undefined;
		return (allSpecialistRequests[openPatientIdForOrders] ?? [])
			.filter((item) => item.ehrOrder && !item.progress.cancelled && !item.closed && !item.recommendations.length)
			.at(-1);
	}, [allSpecialistRequests, openPatientIdForOrders]);
	// Placing an order needs the patient's page, which has the order to place (the hospital's EHR, in the prototype).
	const ehrOrderShortcuts: PrototypeShortcut[] =
		openPatientIdForOrders && !otherApp
			? [
					{
						group: "Specialist consult",
						label: "EHR consult order for this patient",
						onSelect: () => askForEhrConsultOrder(openPatientIdForOrders),
					},
					...(openEhrOrder?.ehrOrder?.revisedReason
						? [
								{
									group: "Specialist consult",
									label: `Change the ${openEhrOrder.ehrOrder.system} order`,
									onSelect: () => changeEhrConsultOrder(openPatientIdForOrders, openEhrOrder.id),
								},
							]
						: []),
					...(openEhrOrder?.ehrOrder
						? [
								{
									group: "Specialist consult",
									label: `Cancel the ${openEhrOrder.ehrOrder.system} order`,
									onSelect: () => cancelEhrConsultOrder(openPatientIdForOrders, openEhrOrder.id),
								},
							]
						: []),
				]
			: [];
	// Goes on as someone else; none: back to `user`. Between clinicians the app stays where it is. It lands on the role's
	// first page when they've just signed in (`fresh`), or when the role doesn't have the page on screen.
	const goAs = (next: SignInAccount | undefined, { fresh = false } = {}) => {
		const other = next && next.user.name !== signedInUser.name ? next : undefined;
		const nextWorkspaces = other && !hasOwnApp(other) ? workspacesOf(other) : signedInWorkspaces;
		setSpecialistView(null);
		setViewingAs(other?.user.name ?? null);
		setHandoffView(null);
		if (fresh || !nextWorkspaces.includes(workspace)) {
			setOpenPatient(null);
			setOpenAlert(null);
			setLeftPanel(null);
			setHuddle(null);
			setWorkspace(nextWorkspaces[0]);
			setPage(landingPage(nextWorkspaces[0]));
		}
		// The last person's patients leave the screen with them.
		if (other?.hospital) {
			setOpenAlert(null);
			setHuddle(null);
		}
		if (fresh || other?.hospital || !nextWorkspaces.includes("Clinical")) dropToasts();
	};
	// Everyone the Sign in page lists: `user` too, when the accounts don't have them.
	const signInAccounts: SignInAccount[] = accounts?.some((item) => item.user.name === signedInUser.name)
		? accounts
		: [
				{
					id: "user",
					user: signedInUser,
					label: signedInUser.name,
					email: "",
					organization: "Intercept",
					workspaces: signedInWorkspaces,
				},
				...(accounts ?? []),
			];
	const signInAs = (next: SignInAccount) => {
		goAs(next, { fresh: true });
		setStatus("available");
		setSignedOut(false);
	};
	// Mock of the organization's sign-in: a moment, then the account with that email, if there's one.
	const continueWithEmail = async (email: string) => {
		await new Promise((resolve) => window.setTimeout(resolve, 900));
		const found = signInAccounts.find((item) => item.email && item.email === email.toLowerCase());
		if (found) signInAs(found);
		return Boolean(found);
	};
	const waitingEscalations = useWaitingEscalations(alerts ?? noAlerts);
	const clinicianShortcuts: PrototypeShortcut[] =
		accounts?.length && (prototypeShortcuts.length || onResetPrototype)
			? [
					...accounts
						.filter((item) => item !== account && item.user.name !== signedInUser.name)
						.map((item) => ({
							group: "Signed in as",
							label: `View as ${item.label}`,
							onSelect: () => goAs(item),
						})),
					...(account
						? [{ group: "Signed in as", label: `Back to ${signedInUser.name}`, onSelect: () => goAs(undefined) }]
						: []),
					// The other side of a sent handoff, without switching to it.
					...(ownHandoff?.deliveries ?? [])
						.filter((delivery) => !delivery.acknowledgedAt)
						.map(({ recipient, patientIds }) => ({
							group: "Shift handoff",
							label: `${recipient.name} acknowledges`,
							onSelect: () => {
								for (const id of patientIds) openHandoffPatient(user.name, recipient.name, id);
								acknowledgeHandoff(user.name, recipient.name);
							},
						})),
					// The same for an escalation they sent (PRD Escalation ESC-014): the latest, so each label is one request.
					...waitingEscalations
						.filter((request) => request.by.name === user.name)
						.slice(-1)
						.flatMap((request) => [
							{
								group: "Escalation",
								label: `${request.person.name} accepts`,
								onSelect: () => answerEscalation(request.id, { accepted: true }),
							},
							{
								group: "Escalation",
								label: `${request.person.name} declines`,
								onSelect: () => answerEscalation(request.id, { accepted: false, reason: "With another patient" }),
							},
						]),
				]
			: [];
	const specialistShortcuts = React.useMemo<PrototypeShortcut[]>(
		() =>
			specialistWorkspace && latestConsultSpecialist && (prototypeShortcuts.length || onResetPrototype)
				? [
						...prototypeShortcuts,
						...ehrOrderShortcuts,
						...(specialistView
							? [
									{
										group: "Specialist consult",
										label: `Back to ${user.name}`,
										onSelect: () => setSpecialistView(null),
									},
								]
							: // A specialist with an account is under Signed in as.
								accounts?.some((item) => item.specialistId === latestConsultSpecialist.id)
								? []
								: [
										{
											group: "Specialist consult",
											label: `View as ${latestConsultSpecialist.name}`,
											onSelect: () => setSpecialistView(latestConsultSpecialist.id),
											keepsSpecialistView: true,
										},
									]),
						{
							group: "Specialist consult",
							label: "Specialists answer on their own",
							checked: specialistsAnswer,
							onSelect: () => setSpecialistsAnswerOnTheirOwn(!specialistsAnswer),
							keepsSpecialistView: true,
						},
					]
				: prototypeShortcuts,
		// eslint-disable-next-line react-hooks/exhaustive-deps -- ehrOrderShortcuts follows openEhrOrder and the open patient.
		[prototypeShortcuts, onResetPrototype, specialistWorkspace, latestConsultSpecialist, specialistView, otherApp, accounts, specialistsAnswer, user.name, openEhrOrder, openPatientIdForOrders],
	);
	const prototype = [...specialistShortcuts, ...clinicianShortcuts];
	// A recommendation delivered toasts the requesting clinician (SCA-051); Review opens the patient's Orders, where its
	// suggestions are decided. Held back with the other toasts while the specialist's side is on screen.
	const deliveries = useSpecialistDeliveries();
	const toastedDeliveries = React.useRef(deliveries.length);
	React.useEffect(() => {
		const fresh = deliveries.slice(toastedDeliveries.current);
		toastedDeliveries.current = deliveries.length;
		for (const delivery of fresh) {
			const item = allSpecialistRequests[delivery.patientId]?.find((entry) => entry.id === delivery.consultId);
			// An EHR order's recommendation goes to its clinician of record there (SCA-015), not to a toast here.
			if (!item || item.ehrOrder) continue;
			toast(`${item.request.specialty} recommendation ${delivery.number} delivered`, {
				id: `delivered-${delivery.recommendationId}`,
				description: `${delivery.by} · ${item.patient?.name ?? "your patient"}`,
				action: renderPatientDetails
					? {
							label: "Review",
							onClick: () => navigation.openPatient(delivery.patientId, undefined, { section: "orders" }),
						}
					: undefined,
			});
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- once per delivery.
	}, [deliveries]);

	// The Prototype menu: its shortcuts by group, a divider between groups, then "Reset prototype" after a divider (as in
	// bethere-ucl).
	const prototypeGroups = [...new Set(prototype.map((shortcut) => shortcut.group))];
	const openShortcut = (shortcut: PrototypeShortcut) => {
		if (!shortcut.keepsSpecialistView) setSpecialistView(null);
		// A scenario or a view is a clinician's: anyone without the page goes back to `user`.
		const opensPlace = shortcut.page || shortcut.patientId || shortcut.alert;
		if (opensPlace && account && (hasOwnApp(account) || !canOpenPage(workspaces, shortcut.page ?? "Monitoring")))
			goAs(undefined);
		if (shortcut.page) {
			setPage(shortcut.page);
			setHandoffView(null);
		}
		// A view switch that opens nothing leaves the patient's page open, to see it change.
		if (shortcut.page || shortcut.patientId) setOpenPatient(shortcut.patientId ? { id: shortcut.patientId } : null);
		const { alert } = shortcut;
		if (alert) setOpenAlert((current) => ({ ...alert, open: true, key: (current?.key ?? 0) + 1 }));
		shortcut.onSelect?.();
	};
	const prototypeMenu =
		prototype.length || onResetPrototype ? (
			<>
				{prototypeGroups.map((group, index) => (
					<DropdownMenuGroup key={group}>
						{index > 0 ? <DropdownMenuSeparator /> : null}
						<DropdownMenuLabel>{group}</DropdownMenuLabel>
						{prototype
							.filter((shortcut) => shortcut.group === group)
							.map((shortcut) =>
								shortcut.href ? (
									<DropdownMenuItem key={shortcut.label} asChild>
										<a href={shortcut.href} target='_blank' rel='noopener noreferrer'>
											{shortcut.label}
											<ExternalLinkIcon aria-hidden='true' className='ml-auto size-3.5 text-muted-foreground' />
											<span className='sr-only'>(opens in a new tab)</span>
										</a>
									</DropdownMenuItem>
								) : shortcut.checked === undefined ? (
									<DropdownMenuItem key={shortcut.label} onSelect={() => openShortcut(shortcut)}>
										{shortcut.label}
										{shortcut.icon ? (
											<shortcut.icon aria-hidden='true' className='ml-auto size-3.5 text-muted-foreground' />
										) : null}
									</DropdownMenuItem>
								) : (
									<DropdownMenuCheckboxItem
										key={shortcut.label}
										checked={shortcut.checked}
										onSelect={() => openShortcut(shortcut)}
									>
										{shortcut.label}
									</DropdownMenuCheckboxItem>
								),
							)}
					</DropdownMenuGroup>
				))}
				{prototype.length && onResetPrototype ? <DropdownMenuSeparator /> : null}
				{onResetPrototype ? (
					<DropdownMenuItem
						onSelect={() => {
							// Starting over shows toasts again, whatever Close all or Don't show held back (Nov 6, 2026, user's call).
							muteToasts(null);
							onResetPrototype();
						}}
					>
						<Undo2Icon aria-hidden='true' />
						Reset prototype
					</DropdownMenuItem>
				) : null}
			</>
		) : null;
	const footerItems = prototypeMenu
		? [...navFooter, { icon: MenuIcon, label: "Prototype", menu: prototypeMenu }]
		: navFooter;
	// The header sticks to the top of the canvas and tightens once the canvas scrolls; back at the top it relaxes.
	const canvasRef = React.useRef<HTMLDivElement>(null);
	const [headerCompact, setHeaderCompact] = React.useState(false);
	// The page's scroll position, restored on Back from a patient's details (PRD PDP-AC-04). It's kept from the scroll
	// events while the page shows, not read when a patient opens: by then React's focus restore may have moved it. The
	// details start at the top, and so does each patient stepped to.
	const pageScroll = React.useRef(0);
	const openPatientId = openPatient?.id ?? null;
	const patientWasOpen = React.useRef(openPatientId !== null);
	// On a patient's page the app header scrolls with the page (`patientHeaderClassName`; PRD Patient details PDP-016,
	// Dec 22, 2026, user's call): it moves out as the page scrolls down and back in as it reaches the top, exactly with
	// the scroll, with nothing of its own to animate.
	// The canvas's own scroll event, not Motion's `useScroll`: the canvas isn't there while signed out or on a hospital's
	// side, and `useScroll` throws on a container missing at first and never follows a new one.
	const handleCanvasScroll = (event: React.UIEvent<HTMLDivElement>) => {
		const y = event.currentTarget.scrollTop;
		setHeaderCompact(y > 0);
		if (!patientWasOpen.current) pageScroll.current = y;
	};
	// A canvas that comes back starts at its top.
	const canvasMounted = !signedOut && !viewedHospital;
	React.useEffect(() => {
		if (canvasMounted) setHeaderCompact((canvasRef.current?.scrollTop ?? 0) > 0);
	}, [canvasMounted]);
	React.useLayoutEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		// Each patient's page, and the page on Back, start at their top or where the page was left.
		if (openPatientId !== null) canvas.scrollTop = 0;
		else if (patientWasOpen.current) canvas.scrollTop = pageScroll.current;
		patientWasOpen.current = openPatientId !== null;
	}, [openPatientId]);
	// Who the chat is about. From the app header's Ask Intercept button (Oct 31, 2026, user's call) it's the patient on
	// screen, with no name of its own: it holds while their details are open, and it asks for their Quick overview. From Ask in an alert toast (Nov 2, 2026,
	// user's call) it carries the name, so it holds on any page. Removing the patient (the chip over the message box),
	// closing the chat or opening another patient's details ends it. From the Sidebar, it's the patient on screen too, when
	// there is one (Nov 6, 2026, user's call; it was always general), without asking anything; elsewhere it's general.
	const [chatPatient, setChatPatient] = React.useState<{ id: string; name?: string; tags?: string[] } | null>(null);
	// The patient a page is about without their details open (Messages' open conversation; `setScreenPatient`). Read only
	// when the Sidebar opens the chat, so a ref: reporting it doesn't re-render the shell.
	const screenPatientRef = React.useRef<{ id: string; name: string; tags?: string[] } | null>(null);
	sidebarChatRef.current = () => {
		if (leftPanel !== "chat") {
			// The patient's page first; else the page's patient (Nov 23, 2026, user's call: Messages' conversation).
			if (openPatientId !== null) setChatPatient({ id: openPatientId });
			else if (screenPatientRef.current) setChatPatient(screenPatientRef.current);
		}
		toggleLeftPanel("chat");
	};
	// The question asked for the user when Ask in a toast opens the chat (AskInterceptPanel's `opener`).
	const [chatOpener, setChatOpener] = React.useState<{ id: string; question: string } | undefined>(undefined);
	const openerCount = React.useRef(0);
	// Reported after each navigation, not on every render: the latest callback is read when it fires.
	const onLocationChangeRef = React.useRef(onLocationChange);
	onLocationChangeRef.current = onLocationChange;
	const alertPatientId = openAlert?.open ? openAlert.patientId : undefined;
	const alertConsult = Boolean(openAlert?.open && openAlert.consult);
	// The left panel, as it shows: the patient list only on a patient's page.
	const shownSide = leftPanel === "chat" || (leftPanel === "patients" && openPatientId !== null) ? leftPanel : undefined;
	const handoffOpen = Boolean(handoffView && shiftHandoff);
	const handoffFrom = handoffOpen ? handoffView?.from : undefined;
	const locationState = JSON.stringify({ ...reportedLocation, side: shownSide });
	const accountId = account?.id;
	const inOwnApp = account ? hasOwnApp(account) : false;
	// Where the app of its own is, which it reports; none until it has.
	const [ownAppPlace, setOwnAppPlace] = React.useState<{ accountId: string; page: string; state: LocationState }>();
	const ownAppLocation: OwnAppLocation | undefined = account && {
		page: ownAppLink?.accountId === account.id ? ownAppLink.page : undefined,
		state: ownAppLink?.accountId === account.id ? ownAppLink.state : undefined,
		onChange: (place) => {
			setOwnAppLink(undefined);
			setOwnAppPlace({ accountId: account.id, ...place });
		},
		href: (target, state) => locationHrefIn?.({ accountId: account.id, page: target, state }),
	};
	const ownPlace = ownAppPlace?.accountId === accountId ? ownAppPlace : undefined;
	React.useEffect(() => {
		if (signedOut) return;
		if (inOwnApp) {
			if (ownPlace) onLocationChangeRef.current?.(ownPlace);
			return;
		}
		onLocationChangeRef.current?.({
			accountId,
			workspace,
			page,
			patientId: openPatientId ?? undefined,
			alert: alertPatientId ? { patientId: alertPatientId, consult: alertConsult || undefined } : undefined,
			handoff: handoffOpen || undefined,
			handoffFrom,
			state: JSON.parse(locationState) as LocationState,
		});
	}, [signedOut, accountId, inOwnApp, ownPlace, workspace, page, openPatientId, alertPatientId, alertConsult, handoffOpen, handoffFrom, locationState]);
	// Each patient whose details open, from a page or stepped to, for the pages' Recently viewed sort.
	const [viewedAt, setViewedAt] = React.useState<Record<string, string>>({});
	React.useEffect(() => {
		if (openPatientId !== null) setViewedAt((current) => ({ ...current, [openPatientId]: new Date().toISOString() }));
	}, [openPatientId]);
	// The patients the current page shows, as it last reported them (`setPageList`), tagged with the page.
	const [pageList, setPageList] = React.useState<{ page: InterceptLivePage; ids: string[] }>({ page, ids: [] });
	const reportPageList = React.useCallback(
		(ids: string[]) =>
			setPageList((current) =>
				current.page === page && current.ids.join() === ids.join() ? current : { page, ids },
			),
		[page],
	);
	// A patient opened without a list (an alert, a toast, the live feed, the chat, a shortcut) takes the page's list as it
	// shows now, so the header's patient list is always there (Nov 3, 2026, user's call; it was only for a patient opened
	// from a card or a row). A patient the page filters out comes first. Taken once, so the list doesn't reorder under
	// the clinician; before paint, so the header doesn't jump.
	React.useLayoutEffect(() => {
		if (!openPatient || openPatient.list) return;
		const ids = pageList.page === page ? pageList.ids : [];
		setOpenPatient({ id: openPatient.id, list: ids.includes(openPatient.id) ? ids : [openPatient.id, ...ids] });
	}, [openPatient, pageList, page]);
	// A hospital tab's alert count, clicked on any page: Monitoring, on that tab, with Active alerts on.
	const [activeAlertsRequest, setActiveAlertsRequest] = React.useState<ActiveAlertsRequest | null>(null);
	const hasMonitoring = Boolean(pages.Monitoring);
	// A hospital or call queue in the account menu's My shift, clicked: Schedule, on the user's shifts there (ACM-030).
	const [scheduleRequest, setScheduleRequest] = React.useState<ScheduleRequest | null>(null);
	const scheduleChanges = useScheduleChanges();
	// A new message to start (the care team panels' Message): Messages, with the person and patient picked (MSG-025).
	const [newMessageRequest, setNewMessageRequest] = React.useState<NewMessageRequest | null>(null);
	const hasMessages = Boolean(pages.Messages);
	const navigation = React.useMemo<PatientNavigation>(
		() => ({
			newMessage: hasMessages
				? (request) => {
						setOpenAlert((current) => (current ? { ...current, open: false } : current));
						setOpenPatient(null);
						setHandoffView(null);
						setPage("Messages");
						setNewMessageRequest((current) => ({ ...request, key: (current?.key ?? 0) + 1 }));
					}
				: undefined,
			newMessageRequest,
			clearNewMessageRequest: () => setNewMessageRequest(null),
			showActiveAlerts: hasMonitoring
				? (hospitalId, patientScope) => {
						setOpenPatient(null);
						setHandoffView(null);
						setPage("Monitoring");
						if (patientScope) setScope((current) => ({ ...current, monitoring: patientScope }));
						setActiveAlertsRequest((current) => ({ hospitalId, key: (current?.key ?? 0) + 1 }));
					}
				: undefined,
			activeAlertsRequest,
			clearActiveAlertsRequest: () => setActiveAlertsRequest(null),
			scheduleRequest,
			clearScheduleRequest: () => setScheduleRequest(null),
			openPatient: (patientId, list, options) => {
				if (!renderPatientDetails) return;
				setOpenPatient({ id: patientId, list, consult: options?.consult, pathway: options?.pathway, section: options?.section });
			},
			// A page of the Sidebar, over whatever is open (a notice's Open Inbox or Open outcomes, Scenario 6), or one a page
			// opens (Protocols' Virtual Sepsis). A page the layout doesn't build shows its empty state, as from the Sidebar.
			openPage: (target, state) => {
				if (!(target in emptyPages)) return;
				if (state) seedLocation(state);
				setOpenAlert((current) => (current ? { ...current, open: false } : current));
				setOpenPatient(null);
				setHandoffView(null);
				setPage(target as InterceptLivePage);
			},
			// The alert modal (`renderAlert`), opened at a part of its pathway when asked (a notice's Review referrals: its
			// Pathway panel at the referrals; the alert's pathway is back since Nov 11, 2026, user's call). Without a modal,
			// the patient's details, with their Pathway panel there.
			openAlert: (patientId, alertId, options) => {
				if (renderAlert)
					setOpenAlert((current) => ({
						patientId,
						alertId,
						consult: options?.consult,
						focus: options?.focus,
						escalation: options?.escalation,
						declining: options?.declining,
						open: true,
						key: (current?.key ?? 0) + 1,
					}));
				else if (renderPatientDetails)
					setOpenPatient({
						id: patientId,
						pathway: options?.focus ? { alertId, focus: options.focus } : undefined,
					});
			},
			askAboutPatient: (patientId, patientName, tags, question = patientOverviewQuestion) => {
				setChatPatient({ id: patientId, name: patientName, tags });
				setChatOpener({ id: String(openerCount.current++), question });
				setChatOpen(true);
			},
			askPatientId: chatOpen ? (chatPatient?.id ?? null) : null,
			closeAsk: () => setChatOpen(false),
			setScreenPatient: (patient) => {
				screenPatientRef.current = patient;
			},
			setPageList: reportPageList,
			// Declared below; called only on a click, by then defined. Its setters are stable.
			startHandoff: shiftHandoff ? () => openHandoffPage() : undefined,
			openHandoff: shiftHandoff ? (from) => openHandoffPage(from) : undefined,
			alertPatientId,
			compact: headerCompact,
			patientOpen: openPatientId !== null,
			viewedAt,
			patientHref: locationHref ? (patientId) => locationHref({ page, patientId }) : undefined,
		}),
		[
			locationHref,
			page,
			renderPatientDetails,
			renderAlert,
			reportPageList,
			headerCompact,
			openPatientId,
			viewedAt,
			setChatOpen,
			chatOpen,
			chatPatient,
			hasMonitoring,
			hasMessages,
			newMessageRequest,
			pages,
			activeAlertsRequest,
			scheduleRequest,
			alertPatientId,
			shiftHandoff,
			seedLocation,
		],
	);
	// Fall risk's button (Nov 11, 2026, user's call: the popover's, wherever it shows): the patient's page with the fall
	// prevention pathway out, from a card or the alert modal (which closes). The patient's page and the alert modal open
	// it in place instead when they can (`fallPathwayActions` providers of their own).
	const tagActions = React.useMemo(
		() =>
			alerts && renderPatientDetails
				? fallPathwayActions(alerts, (patientId, alertId) => {
						setOpenAlert((current) => (current ? { ...current, open: false } : current));
						setOpenPatient({ id: patientId, pathway: { alertId } });
					})
				: () => undefined,
		[alerts, renderPatientDetails],
	);
	const openAlertPatient = (patientId: string) => {
		setOpenAlert((current) => (current ? { ...current, open: false } : current));
		if (renderPatientDetails) setOpenPatient({ id: patientId });
	};
	const alertView =
		openAlert && renderAlert
			? renderAlert(openAlert, {
					open: openAlert.open,
					onOpenChange: (open) => setOpenAlert((current) => (current ? { ...current, open } : current)),
					openPatient: () => openAlertPatient(openAlert.patientId),
				})
			: null;
	// An alert the layout can't show (no detail for it): its patient's details instead, as without `renderAlert`.
	const alertMissing = Boolean(openAlert?.open && renderAlert && alertView == null);
	React.useEffect(() => {
		if (!alertMissing || !openAlert) return;
		setOpenAlert(null);
		if (renderPatientDetails) setOpenPatient({ id: openAlert.patientId });
	}, [alertMissing, openAlert, renderPatientDetails]);
	const patientView = (() => {
		if (!openPatient || !renderPatientDetails) return null;
		const { id, list, consult, pathway, section } = openPatient;
		const index = list ? list.indexOf(id) : -1;
		return renderPatientDetails(id, {
			consult,
			pathway,
			section,
			previousId: index > 0 ? list?.[index - 1] : undefined,
			nextId: index >= 0 ? list?.[index + 1] : undefined,
			position: list && index >= 0 ? { index: index + 1, count: list.length } : undefined,
			list,
			onSelectPatient: (patientId) => setOpenPatient({ id: patientId, list }),
		});
	})();
	// The browser tab says where it is (Nov 24, 2026, user's call): the patient's name on their page ("Carlson, Linda"),
	// else the page's ("Monitoring"), with no product name after it, so tabs opened with Cmd+click tell apart at their
	// narrowest. The title before comes back on unmount.
	// The handoff page is on screen: opened, and no patient over it.
	const handoffOnScreen = handoffOpen && !patientView;
	// Signed in with an app of their own, it names its own page (`SpecialistWorkspace`, `HospitalWorkspace`).
	const documentTitle = signedOut
		? "Sign in"
		: otherApp
			? undefined
			: patientView
				? patientView.name
				: handoffOnScreen
					? "Handoff"
					: page;
	// First, so it keeps the title from before the prototype set its own.
	React.useEffect(() => {
		const previous = document.title;
		return () => {
			document.title = previous;
		};
	}, []);
	React.useEffect(() => {
		if (documentTitle) document.title = documentTitle;
	}, [documentTitle]);
	// Opening a patient reveals the details (MOTION.md Reveal: a fade and an 8px rise, over 1 s; Oct 31, 2026, user's
	// call, it was a Glide from the right). Back slides right (Glide): the details leave to the right and the page comes
	// in from the left. Once per navigation, not on stepping between patients; opacity only under reduced motion.
	const { prefersReducedMotion } = useMotionPreference();
	const glideDistance = prefersReducedMotion ? 0 : motionDistance.medium;
	// Not when the app opens on a patient: only a navigation glides.
	const mounted = React.useRef(false);
	React.useEffect(() => {
		mounted.current = true;
	}, []);
	// The name the chat's context shows: the open patient's, or the one Ask in a toast gave while no details are open.
	const chatPatientName = !chatOpen || !chatPatient
		? undefined
		: chatPatient.id === openPatientId
			? patientView?.name
			: openPatientId === null
				? chatPatient.name
				: undefined;
	// Their avatar: the open patient's page has it; one from a toast gets their initials in their own tone.
	const chatPatientAvatar =
		chatPatientName === undefined || !chatPatient
			? undefined
			: chatPatient.id === openPatientId && patientView?.avatar
				? patientView.avatar
				: (() => {
						const [lastName = "", firstName] = chatPatientName.split(", ");
						return { initials: patientInitials({ lastName, firstName }), tone: toneOf(chatPatient.id, avatarTone(chatPatient.id)) };
					})();
	// Their tags, from the same place as the name.
	const chatPatientTags =
		chatPatientName === undefined ? undefined : chatPatient?.id === openPatientId ? patientView?.tags : chatPatient?.tags;
	// The app header's button is filled while the chat is about someone.
	const chatInPatientContext = chatPatientName !== undefined;
	React.useEffect(() => {
		if (!chatOpen) setChatPatient(null);
	}, [chatOpen]);
	React.useEffect(() => {
		if (openPatientId !== null) setChatPatient((current) => (current && current.id !== openPatientId ? null : current));
	}, [openPatientId]);
	// The patient list shows only on a patient's page with a list; leaving it closes the list.
	const patientListOpen = leftPanel === "patients" && Boolean(patientView?.patientList);
	// The user's real date and time unless the app pins one. Empty for the first server render (see useCurrentMinute).
	const currentMinute = useCurrentMinute();
	const shownClock = clock ?? (currentMinute === null ? "" : formatClock(new Date(currentMinute)));
	// The shift countdown ticks on the same minute as the clock.
	const shownUser =
		shiftEndsAt && currentMinute !== null
			? { ...user, shiftEnds: formatShiftRemaining(shiftEndsAt, currentMinute) }
			: user;
	// Start handoff (PRD Account menu ACM-031): the handoff's own page, the clinician's or (`from`) one they received, over
	// whatever was open. Never Ask Intercept Live (user's call): a handoff ends the shift, it isn't a question.
	const showHandoff = (from?: string) => {
		setOpenAlert((current) => (current ? { ...current, open: false } : current));
		setOpenPatient(null);
		setHandoffView({ from });
	};
	// In a new tab, so the app stays as it was (HND-013); in place when it's already here, when the app has no addresses, or
	// when the browser blocks the tab.
	const openHandoffPage = (from?: string) => {
		const href =
			handoffView || handoffWindow.isHandoffWindow ? undefined : locationHref?.({ page, handoff: true, handoffFrom: from });
		if (!href || !handoffWindow.open(href, from)) showHandoff(from);
		else if (from) setReviewedInWindow(from);
	};
	const startHandoff = () => openHandoffPage();
	// The app's part once a received handoff is acknowledged, and Ask {first name}: here, whichever tab they were
	// pressed in, so the handoff's own tab never turns into a second app.
	const toastTakenOver = (from: string, count: number) =>
		toast.success(`You have ${from}'s ${count === 1 ? "patient" : "patients"}`, {
			description: "What's still open is in your Inbox.",
		});
	const askWhoHandedOff = (from: string, patientId: string) => {
		const sender = incomingHandoffs.find((item) => item.handoff.from.name === from)?.handoff.from;
		if (sender) navigation.newMessage?.({ to: newMessageRecipient({ ...sender, photo: sender.src, presence: "online" }), patientId });
	};
	const signOut = () => {
		handoffWindow.signedOut();
		if (handoffWindow.isHandoffWindow) handoffWindow.close();
		setHandoffView(null);
		dropToasts();
		setSignedOut("signed-out");
	};
	const shiftText = shiftHandoff && shiftLine(shiftHandoff.shiftName, shiftEndsAt, currentMinute ?? Date.now());
	const incomingHandoff = handoffView?.from
		? incomingHandoffs.find((item) => item.handoff.from.name === handoffView.from)
		: undefined;
	const waitingOn = (ownHandoff?.deliveries ?? []).filter((delivery) => !delivery.acknowledgedAt);
	// On shift, signing out asks to hand off first, or says who hasn't acknowledged it yet (ACM-060). Nothing to ask with
	// nobody to hand off, or once every recipient has it.
	const askToSignOut = () => {
		const handedOff = ownHandoff?.status === "sent" ? !waitingOn.length : !shiftHandoff?.patients.length;
		if (shift && shiftHandoff && !handedOff) setSignOutOpen(true);
		else signOut();
	};
	// My shift's hospitals and call queues, each with the user's upcoming shifts there, opening Schedule on them.
	const ownUpcomingShifts =
		shiftSchedule && currentMinute !== null
			? ownShifts(shiftSchedule.shifts, shiftSchedule.openShifts ?? [], scheduleChanges).filter((item) =>
					isUpcomingShift(item, currentMinute),
				)
			: undefined;
	const openMyShifts = (request: Omit<ScheduleRequest, "key">) => {
		navigation.openPage?.("Schedule");
		setScheduleRequest((current) => ({ ...request, key: (current?.key ?? 0) + 1 }));
	};
	const shiftCoverage = (item: string | AccountMenuShiftItem, kind: "hospital" | "queue"): string | AccountMenuShiftItem => {
		const label = typeof item === "string" ? item : item.label;
		if (!shiftSchedule || !pages.Schedule) return item;
		if (kind === "queue")
			return {
				label,
				count: ownUpcomingShifts?.filter((own) => own.callQueues?.includes(label)).length,
				onSelect: () => openMyShifts({ callQueue: label }),
			};
		const hospitalId = shiftSchedule.hospitals.find((hospital) => hospital.name === label)?.id;
		if (!hospitalId) return item;
		return {
			label,
			count: ownUpcomingShifts?.filter((own) => own.hospitalIds.includes(hospitalId)).length,
			onSelect: () => openMyShifts({ hospitalId }),
		};
	};
	// The account menu the user's name opens (PRD Account menu).
	const accountMenu: AppHeaderAccountMenu = {
		status,
		onStatusChange: setStatus,
		workspaces: workspaces.map((id) => ({
			id,
			label: id,
			description: workspaceNav[id].description,
		})),
		workspace,
		onWorkspaceChange: (id) => {
			const next = id as InterceptLiveWorkspace;
			setOpenPatient(null);
			setHandoffView(null);
			setWorkspace(next);
			setPage(landingPage(next));
		},
		shift: shift
			? {
					hospitals: shift.hospitals.map((item) => shiftCoverage(item, "hospital")),
					callQueues: shift.callQueues?.map((item) => shiftCoverage(item, "queue")),
					callQueuesDescription: callQueuesMeaning.join(" "),
					ends: shownUser.shiftEnds,
				}
			: undefined,
		onStartHandoff: shiftHandoff ? startHandoff : undefined,
		preferences: {
			theme,
			onThemeChange: (next) => {
				if (next !== theme) toggleTheme();
			},
			// Monitoring's view and the alerts' ping are a clinician's.
			...(isClinical
				? {
						monitoringView: monitorView,
						onMonitoringViewChange: setMonitorView,
						alertSounds,
						onAlertSoundsChange: setAlertSounds,
					}
				: {}),
		},
		onOpenProfile: () => {
			setOpenPatient(null);
			setHandoffView(null);
			setPage("Profile");
		},
		onOpenShortcuts: openShortcuts,
		shortcutsKey,
		onSignOut: askToSignOut,
	};

	if (signedOut)
		return (
			<SignIn
				signedOut={signedOut === "signed-out"}
				onContinue={continueWithEmail}
				accounts={signInAccounts}
				onSelectAccount={signInAs}
			/>
		);

	return (
		<LocationStateProvider value={locationStore}>
		{/* Who's signed in: their avatar on the messages they send in every thread, and what they may do. */}
		<CurrentUserProvider value={currentUser}>
		{/* The clinician's own quick requests (saved, and a thread's Add command), offered in every thread for the session. */}
		<QuickRequestsProvider saved={savedQuickRequests} draft={draftQuickRequest}>
		<PatientNavigationProvider value={navigation}>
			{/* Flags' popover buttons, for every TagsPopover in the app: Fall risk's fall prevention pathway. */}
			<TagsPopoverActionsProvider resolve={tagActions}>
			{/* A patient's consult (the call, its notetaker, the thread) goes with them between the alert and their page. */}
			<ConsultSessionProvider>
			{/* Who may mark a pathway completed or reopen it: the intensivist and the APP (PRD Care plan CPL-022). */}
			<PathwayCompletionProvider value={canCompletePathways(user.role)}>
			<PagePreferencesProvider value={pagePreferences}>
				<PagePanelSlotProvider value={panelSlot}>
					<PageHidesToastsProvider value={setPanelHidesToasts}>
						<PatientHeaderActionsProvider value={setPatientHeaderActions}>
							{/* The specialist's side (signed in as one, or Prototype › View as): over the clinician's, which stays mounted, as it was. */}
							{viewedSpecialist && specialistWorkspace ? (
								<SpecialistWorkspace
									key={viewedSpecialist.id}
									specialist={viewedSpecialist}
									network={specialistWorkspace.network}
									marketplace={marketplace}
									location={specialistView ? undefined : ownAppLocation}
									clock={shownClock}
									theme={theme}
									onToggleTheme={toggleTheme}
									onSignOut={signOut}
									prototypeMenu={prototypeMenu}
								/>
							) : null}
							{/* The hospital's side, for its administrator: in the clinician's place, not over it, so nothing of a patient or of
							    another hospital is on the page (PRD Roles ROL-030). */}
							{viewedHospital && account ? (
								<HospitalWorkspace
									key={account.id}
									user={account.user}
									hospital={viewedHospital}
									marketplace={marketplace}
									location={ownAppLocation}
									clock={shownClock}
									theme={theme}
									onToggleTheme={toggleTheme}
									onSignOut={signOut}
									prototypeMenu={prototypeMenu}
								/>
							) : null}
							{/* Under the handoff the app stays as it was, its scroll included; `invisible` takes it from the keyboard and
							    screen readers too. */}
							{viewedHospital ? null : (
							<div
								className={cn(
									"flex h-screen bg-background-subtle",
									otherApp && "hidden",
									handoffOnScreen && "invisible",
								)}
							>
								<Sidebar
									groups={groups}
									footerItems={footerItems}
									// On a patient's page no item is active: the page underneath isn't what's on screen (Nov 11, 2026, user's
									// call). An empty string, not undefined, which would fall back to the Sidebar's own last item.
									// A page opened from another (Virtual Sepsis from Protocols) keeps its parent current.
									activeItem={patientView ? "" : navItemOf(page)}
									onNavigate={(navigateTo) => {
										setOpenPatient(null);
										setHandoffView(null);
										setPage(navigateTo as InterceptLivePage);
									}}
									collapsed={sidebarCollapsed}
									onCollapsedChange={handleSidebarCollapsedChange}
									className='h-full'
								/>
	
								{/* Global: opens on every page, between the Sidebar and the page. */}
								<AskInterceptPanel
									// Its own conversation for a role with no patients, which never has the clinicians' (MKT-006).
									key={isClinical ? "clinical" : "operational"}
									open={chatOpen}
									onOpenChange={setChatOpen}
									carded={sidebarCollapsed}
									width={chatWidth}
									onWidthChange={setChatWidth}
									context={{
										page,
										patientName: chatPatientName,
										patientAvatar: chatPatientAvatar,
										patientTags: chatPatientTags,
										openPatientId: openPatientId ?? undefined,
										shiftEndsAt,
									}}
									respond={isClinical ? askIntercept : undefined}
									notice={isClinical ? askInterceptNotice : undefined}
									onRemovePatientContext={chatInPatientContext ? () => setChatPatient(null) : undefined}
									opener={chatOpener}
									onOpenPatient={renderPatientDetails && isClinical ? (patientId) => navigation.openPatient(patientId) : undefined}
									onOpenAlert={renderAlert && isClinical ? (patientId, alertId) => navigation.openAlert(patientId, alertId) : undefined}
								/>
	
								{/* On a patient's page: the list they were opened from, else the page's, to switch patient (PRD PDP-015). */}
								{patientView?.patientList && openPatient ? (
									<CensusListPanel
										open={patientListOpen}
										onOpenChange={(open) => setLeftPanel(open ? "patients" : null)}
										carded={sidebarCollapsed}
										width={patientListWidth}
										onWidthChange={setPatientListWidth}
										patients={patientView.patientList}
										currentId={openPatient.id}
										onSelectPatient={(patientId) => setOpenPatient({ id: patientId, list: openPatient.list })}
										patientHref={locationHref ? (patientId) => locationHref({ page, patientId }) : undefined}
									/>
								) : null}
	
								{/* With the rail collapsed, the canvas sits on the page as a card: 16px left radius and Figma's raw canvas shadow
								    (0 0 26px; 16% since Nov 4, 2026, user's call, Figma 8%; no effect style yet). Expanded, it meets the white rail flush. Both change with the rail's
								    width. `relative` puts the canvas above the Sidebar (itself `relative`), so the shadow falls over the rail
								    instead of under it. layoutScroll: the cards' layout animations measure against this scroll container, so they
								    stay right when it's scrolled. */}
								<motion.div
									ref={canvasRef}
									onScroll={handleCanvasScroll}
									layoutScroll
									className={cn(
										"relative flex min-w-0 flex-1 flex-col overflow-y-auto bg-background transition-[border-radius,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
										// With a left panel open the panel takes the card edge, and the canvas keeps its shadow plus a 1px `border` on its
										// left, a divider that still shows in dark mode, where the shadow doesn't (Intercept-Live "Chat open").
										chatOpen || patientListOpen
											? "rounded-none border-l border-border shadow-[0_0_26px_0_oklch(0_0_0/16%)]"
											: sidebarCollapsed
												? "rounded-l-2xl shadow-[0_0_26px_0_oklch(0_0_0/16%)]"
												: "rounded-none shadow-none",
									)}
								>
									{/* A direct child of the canvas, so it can stay stuck for the whole scroll (sticky can't leave its parent). On
									    a patient's details, the patient variant: a breadcrumb back to the page, and the patient's actions. */}
									{patientView ? (
										<AppHeader
											variant='patient'
											sourcePage={handoffView ? "Handoff" : page}
											patientName={patientView.name}
											onBack={() => setOpenPatient(null)}
											// Opens the chat about this patient (or makes an open chat about them) with their Quick overview, as Ask in a
											// toast does: a conversation about anyone else is cleared first (Nov 4, 2026, user's call: it kept the last
											// patient's overview under this one's chip). Pressed again, closes it.
											onToggleAskIntercept={() => {
												if (chatInPatientContext) setChatOpen(false);
												else {
													if (openPatientId !== null) {
														setChatPatient({ id: openPatientId });
														setChatOpener({ id: String(openerCount.current++), question: patientOverviewQuestion });
													}
													setChatOpen(true);
												}
											}}
											askInterceptOpen={chatOpen}
											// Always: a patient opened from an alert gets the page's list (Nov 3, 2026, user's call).
											onTogglePatientList={patientView.patientList ? () => toggleLeftPanel("patients") : undefined}
											patientListOpen={patientListOpen}
											{...patientView.headerActions}
											{...appHeaderActions}
											careTeamPanel={
												patientView.careTeam?.length
													? {
															action: patientView.onRequestSpecialist
																? { label: "Request specialist", icon: StethoscopeIcon, onSelect: patientView.onRequestSpecialist }
																: undefined,
															groups: withCareTeamActions(withoutMember(patientView.careTeam, user.name), {
																...patientView.headerActions,
																...patientHeaderActions,
																// Intercept's team: the huddle call, about this patient (CTM-041).
																onHuddleMember: (member) =>
																	startHuddle(
																		{
																			name: member.name,
																			role: member.role,
																			initials: member.initials,
																			src: member.photo,
																			tone: member.tone,
																			presence: member.presence,
																		},
																		openPatientId
																			? {
																					id: openPatientId,
																					name: patientView.name,
																					location: patientView.patientList?.find(
																						(entry) => entry.id === openPatientId,
																					)?.location,
																					...patientView.avatar,
																				}
																			: undefined,
																	),
																// Everyone but the bedside nurse: a new message to them about this patient (MSG-025).
																onMessageMember: navigation.newMessage
																	? (member, organization) =>
																			navigation.newMessage?.({
																				to: newMessageRecipient(member, organization),
																				patientId: openPatientId ?? undefined,
																			})
																	: undefined,
															}),
														}
													: undefined
											}
											// Never compact here: it scrolls with the page, and a height change would move the page under it.
											theme={theme}
											onToggleTheme={toggleTheme}
											className={patientHeaderClassName}
										/>
									) : (
										<AppHeader
											clock={shownClock}
											// The shift countdown belongs to Clinical; elsewhere the line names the workspace on screen
											// (PRD App header HDR-001).
											user={workspace === "Clinical" ? shownUser : { ...shownUser, caption: workspace }}
											accountMenu={accountMenu}
											// On shift, the account menu's Start handoff, one click away (PRD App header HDR-002).
											onStartHandoff={shift ? accountMenu.onStartHandoff : undefined}
											team={team}
											careTeamPanel={
												team.length
													? { groups: teamOnShiftGroups(team, onTeamAction, navigation.newMessage, startHuddle) }
													: undefined
											}
											compact={headerCompact}
											theme={theme}
											onToggleTheme={toggleTheme}
											className={headerClassName(headerCompact)}
										/>
									)}
	
									{/* Under an open patient the page stays mounted, hidden, so its filters, sort and scroll are as they were on
									    Back (PRD PDP-AC-04). Its side panel hides with it (no slot) and comes back open if it was. It leaves at once
									    and glides back in on Back. */}
									<motion.div
										initial={false}
										animate={
											patientView
												? { opacity: 0, x: -glideDistance, transition: { duration: 0 } }
												: { opacity: 1, x: 0, transition: enterTransition }
										}
										className={cn("flex min-w-0 flex-1 flex-col", patientView && "hidden")}
									>
										<PagePanelSlotProvider value={patientView ? null : panelSlot}>
											{pages[page] ?? (
												// A page this layout doesn't build: its title, and an empty state centered, both ways, in the page area
												// below the header.
												<main className='relative flex flex-1 flex-col p-6'>
													<Typography as='h1' size='2xl' weight='bold'>
														{page}
													</Typography>
													<EmptyState
														className='absolute inset-0 px-6'
														title={emptyPages[page].title}
														description={emptyPages[page].description}
													/>
												</main>
											)}
										</PagePanelSlotProvider>
									</motion.div>
									{/* popLayout: on Back the leaving details are taken out of the flow (over the page) while they slide out, so
									    the page takes its place at once and comes in beside them. */}
									<AnimatePresence mode='popLayout' initial={false}>
										{patientView ? (
											<motion.div
												key='details'
												variants={prefersReducedMotion ? fadeVariants : detailsRevealVariants}
												initial={mounted.current ? "initial" : false}
												animate='animate'
												exit='exit'
												className='flex min-w-0 flex-1 flex-col'
											>
												{patientView.content}
											</motion.div>
										) : null}
									</AnimatePresence>
								</motion.div>
	
								{/* The current page's side panel (PagePanel) lands here, between the canvas and the screen's right edge.
								    `contents`, so the panel is a flex item of this row. */}
								<div ref={setPanelSlot} className='contents' />
							</div>
							)}
							{/* The shift handoff: full page, no Sidebar (PRD Shift handoff HND-012). It stays mounted under a patient opened
							    from it, so Back finds it as it was. */}
							{handoffView?.from && handoffWindow.isHandoffWindow && !handoffWindow.synced ? (
								// Its own tab, before the app has sent the handoff: never the clinician's own in its place.
								<div aria-busy='true' className='fixed inset-0 z-30 bg-background' />
							) : handoffView && shiftHandoff ? (
								<div className={cn("fixed inset-0 z-30", (!handoffOnScreen || otherApp) && "invisible")}>
									<ShiftHandoffPage
										key={`${user.name}:${handoffView.from ?? ""}`}
										clinician={user}
										incoming={incomingHandoff}
										patients={shiftHandoff.patients}
										departures={shiftHandoff.departures}
										nextShift={shiftHandoff.nextShift}
										shift={shiftText}
										backTo={handoffWindow.isHandoffWindow ? undefined : page}
										onBack={handoffWindow.isHandoffWindow ? handoffWindow.close : () => setHandoffView(null)}
										onOpenPatient={
											renderPatientDetails
												? (patientId) =>
														setOpenPatient({
															id: patientId,
															list: (
																incomingHandoff?.handoff.patients.filter((patient) =>
																	incomingHandoff.delivery.patientIds.includes(patient.id),
																) ?? shiftHandoff.patients
															).map((patient) => patient.id),
														})
												: undefined
										}
										// Someone who signed out can't answer.
										onAsk={
											navigation.newMessage && incomingHandoff && !incomingHandoff.handoff.unsent
												? (patientId) =>
														(handoffWindow.isHandoffWindow ? handoffWindow.ask : askWhoHandedOff)(
															incomingHandoff.handoff.from.name,
															patientId,
														)
												: undefined
										}
										onSignOut={askToSignOut}
										onAcknowledged={({ from, patients }) => {
											const count = incomingHandoff?.delivery.patientIds.length ?? patients.length;
											if (handoffWindow.isHandoffWindow) {
												handoffWindow.acknowledged(from.name, count);
												return;
											}
											setHandoffView(null);
											setPage("Monitoring");
											toastTakenOver(from.name, count);
										}}
										active={handoffOnScreen}
									/>
								</div>
							) : null}
							{shiftHandoff && !viewedHospital ? (
								<HandoffNotices
									clinician={user.name}
									onReview={(from) => openHandoffPage(from)}
									reviewing={handoffView?.from ?? reviewedInWindow}
								/>
							) : null}
							{/* The alerts' toasts and the clinical forms: a clinician's only. */}
							{isClinical && !viewedHospital ? children : null}
							{alertView && !viewedHospital ? (
								<React.Fragment key={openAlert?.key}>{alertView}</React.Fragment>
							) : null}
							{/* The app's one toast region: alert toasts and any other message. Hidden while the alert modal, a patient's
							    page or the handoff is open, so a toast never covers them, and while the live feed is open, which already lists every
							    alert; they come back, with any that arrived meanwhile, when it closes. */}
							<KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
							<SignOutDialog
								open={signOutOpen}
								onOpenChange={setSignOutOpen}
								// Sent, and not everyone has acknowledged it.
								waitingOn={ownHandoff?.status === "sent" ? joinNames(waitingOn.map(({ recipient }) => recipient.name)) : undefined}
								recipient={
									shiftHandoff &&
									joinNames(
										handoffPlan(ownHandoff, user, shiftHandoff.patients, shiftHandoff.nextShift).recipients.map((person) => person.name),
									)
								}
								onStartHandoff={handoffOnScreen && waitingOn.length ? undefined : startHandoff}
								onSignOut={() => {
									// Signing out without sending it sends it as it stands, marked so (HND-023).
									if (shiftHandoff && ownHandoff?.status !== "sent")
										sendHandoffAsItStands(ownHandoff, user, shiftHandoff.patients, shiftHandoff.nextShift, {
											shift: shiftText,
											unsent: true,
										});
									signOut();
								}}
							/>
							{huddle ? (
								<HuddleCall
									invite={huddle.invite}
									team={team.map(huddlePerson)}
									minimized={huddle.minimized}
									onMinimizedChange={(minimized) => setHuddle((current) => current && { ...current, minimized })}
									onEnd={() => setHuddle(null)}
									onAdd={(person) => onTeamAction?.("huddle", { name: person.name, role: person.role })}
									onChat={
										navigation.newMessage
											? (person, patient) =>
													navigation.newMessage?.({ to: newMessageRecipient(person), patientId: patient?.id })
											: undefined
									}
									// Past the sidebar: its rail (64px) or the open sidebar (280px), and 16px.
									miniLeft={sidebarCollapsed ? 80 : 296}
								/>
							) : null}
							<Toaster
								hidden={Boolean(
									(openAlert?.open && alertView) ||
										patientView ||
										// Nothing interrupts the handoff (PRD Shift handoff HND-012); they come back on leaving it.
										handoffOnScreen ||
										// The Marketplace isn't clinical work: patients' alert toasts wait, and come back in Clinical
										// (PRD Marketplace MKT-007).
										workspace === "Marketplace" ||
										panelsHidingToasts > 0 ||
										(huddle && !huddle.minimized) ||
										!isClinical ||
										otherApp,
								)}
								// A dragged paused notice goes back to its place on another page or patient (Nov 25, 2026, user's call).
								noticeResetKey={`${page}:${openPatient?.id ?? ""}`}
							/>
						</PatientHeaderActionsProvider>
					</PageHidesToastsProvider>
				</PagePanelSlotProvider>
			</PagePreferencesProvider>
			</PathwayCompletionProvider>
			</ConsultSessionProvider>
			</TagsPopoverActionsProvider>
		</PatientNavigationProvider>
		</QuickRequestsProvider>
		</CurrentUserProvider>
		</LocationStateProvider>
	);
}

export {
	InterceptLive,
	interceptLivePages,
	allWorkspaces as interceptLiveWorkspaces,
	type AlertControls,
	type InterceptLivePage,
	type InterceptLiveProps,
	type InterceptLiveWorkspace,
	type OpenAlert,
	type OpenPatient,
	type PatientDetailsView,
	type PatientPathwayTarget,
	type PatientStepper,
	type PrototypeShortcut,
	type TeamOnShiftAction,
	type TeamOnShiftPerson,
};
