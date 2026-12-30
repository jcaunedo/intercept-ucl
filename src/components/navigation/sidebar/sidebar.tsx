"use client";

import * as React from "react";
import { motion } from "motion/react";
import { PanelLeftIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { Logo, LogoSymbol } from "@/components/data-display/logo";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/overlays/dropdown-menu";
import { SidebarTooltip } from "@/components/overlays/sidebar-tooltip";
import {
	enterTransition,
	iconSwapReducedVariants,
	iconSwapVariants,
	unreadFlashVariants,
	urgencyRingVariants,
	useMotionPreference,
	useUrgencyPhase,
} from "@/lib/motion";
import { handleLinkClick } from "@/lib/new-tab-click";
import { cn } from "@/lib/utils";

type SidebarIcon = React.ComponentType<{ className?: string }>;

/** Panel-left with a short divider: the expanded Sidebar's collapse button. Not in lucide. */
function PanelLeftAltIcon(props: React.SVGProps<SVGSVGElement>) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={24}
			height={24}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			{...props}
		>
			<path d="M8 7V17M5 3H19C20.1046 3 21 3.89543 21 5V19C21 20.1046 20.1046 21 19 21H5C3.89543 21 3 20.1046 3 19V5C3 3.89543 3.89543 3 5 3Z" />
		</svg>
	);
}

/**
 * An item's alert, by severity (PatientCardAlert's names), or `unread` for something unread, e.g. messages, or `urgent`
 * when something unread is urgent (Dec 14, 2026: an urgent message; red, on the Urgency clock). `resolved` shows
 * nothing, like no alert.
 */
type SidebarAlert = "critical" | "high" | "medium" | "low" | "urgent" | "unread" | "resolved";

type ActiveSidebarAlert = Exclude<SidebarAlert, "resolved">;

const sidebarAlertDot: Record<ActiveSidebarAlert, { className: string; label: string }> = {
	critical: { className: "bg-severity-critical", label: "Critical alert" },
	high: { className: "bg-severity-high", label: "High alert" },
	medium: { className: "bg-severity-medium", label: "Medium alert" },
	low: { className: "bg-severity-low", label: "Low alert" },
	// The brand color, as the unread Counters elsewhere (AppHeader's patient Messages), so it reads as news, not an alert.
	unread: { className: "bg-primary", label: "Unread" },
	// Something unread and urgent: the critical red, as ConversationRow's urgent mark, flashing with the alert dots.
	urgent: { className: "bg-severity-critical", label: "Urgent unread" },
};

type SidebarMenuButtonProps = React.ComponentProps<"button"> & {
	/** Leading icon, e.g. a lucide-react icon component. */
	icon: SidebarIcon;
	/** Solid icon for the active state, e.g. `SquareActivitySolidIcon`. Optional: without it the outline `icon` stays. */
	activeIcon?: SidebarIcon;
	label: string;
	/** Trailing text after the label, e.g. a count. */
	suffix?: React.ReactNode;
	/** Marks the item as the current page. */
	active?: boolean;
	/**
	 * Marks a panel the item opens as open (`aria-pressed`), e.g. Ask Intercept Live's column: the solid icon in the
	 * active icon color, but no semibold label, so it never reads as the current page.
	 */
	pressed?: boolean;
	/**
	 * Icon-only layout for the collapsed Sidebar. The label stays for screen readers (`aria-label`) and shows in a
	 * SidebarTooltip on hover and focus.
	 */
	collapsed?: boolean;
	/** A menu the row opens above itself instead of acting: DropdownMenu items (DropdownMenuItem, DropdownMenuLabel…). */
	menu?: React.ReactNode;
	/**
	 * An active alert's severity: a dot on the icon's top-right corner in that severity's color, in both rail modes.
	 * `unread` is a brand-colored dot that flashes on the Unread pattern. `resolved` or none shows no dot.
	 */
	alert?: SidebarAlert;
	/**
	 * The page's address: the row renders as a link, so Cmd/Ctrl+click, a middle-click or "Open in new tab" open the page
	 * in a new tab. Ignored with `menu`.
	 */
	href?: string;
};

/**
 * Whether a Sidebar item shows a severity dot (critical, high, medium or low), which flashes on the Urgency clock. While
 * one does, an `unread` dot flashes on that clock too, in step with it (Nov 18, 2026, user's call).
 */
const SidebarUrgencyContext = React.createContext(false);

/** An alert that flashes on the Urgency clock: any severity, not `unread` or `resolved`. */
const isUrgentAlert = (alert?: SidebarAlert) => Boolean(alert) && alert !== "unread" && alert !== "resolved";

/**
 * The alert dot on a row's icon. Always mounted, so it fades and scales in and out (`iconSwapVariants`) instead of
 * popping, and keeps its last color while it fades out after the alert resolves. A new severity fades the color. While
 * shown it flashes (MOTION.md Urgency), on the clock the alert cards' rings share, so they flash together; an `unread` dot
 * flashes on the calmer Unread pattern instead (every 2 s), unless another item's severity dot is flashing: then it
 * joins the Urgency clock, so every dot in the Sidebar flashes together. Steady under reduced motion.
 */
function SidebarAlertDot({ alert }: { alert?: SidebarAlert }) {
	const { prefersReducedMotion } = useMotionPreference();
	const sidebarUrgent = React.useContext(SidebarUrgencyContext);
	const active = alert && alert !== "resolved" ? alert : undefined;
	const [shown, setShown] = React.useState(active);
	if (active && active !== shown) setShown(active);
	const unread = shown === "unread";
	const onUrgencyClock = !unread || sidebarUrgent;
	const phase = useUrgencyPhase(Boolean(active) && onUrgencyClock && !prefersReducedMotion);

	return (
		<motion.span
			data-slot='sidebar-menu-button-alert'
			data-severity={active}
			data-clock={onUrgencyClock ? "urgency" : "unread"}
			aria-hidden='true'
			variants={prefersReducedMotion ? iconSwapReducedVariants : iconSwapVariants}
			initial={false}
			animate={active ? "shown" : "hidden"}
			className='pointer-events-none absolute -top-1.25 -right-1 flex size-1.5'
		>
			<motion.span
				// A new key when the dot changes clocks, so it starts the new one at rest rather than mid-swell.
				key={onUrgencyClock ? "urgency" : "unread"}
				variants={onUrgencyClock ? urgencyRingVariants : unreadFlashVariants}
				initial={false}
				animate={onUrgencyClock ? phase : active && !prefersReducedMotion ? "flash" : "rest"}
				className={cn(
					"size-full rounded-full transition-colors duration-160 ease-in-out",
					shown && sidebarAlertDot[shown].className,
				)}
			/>
		</motion.span>
	);
}

/**
 * One row in the sidebar's nav.
 *
 * Figma: [intercept.ds › sidebar-menu-button](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1001-501)
 */
function SidebarMenuButton({
	icon: Icon,
	activeIcon: ActiveIcon,
	label,
	suffix,
	active = false,
	pressed,
	collapsed = false,
	menu,
	alert,
	href,
	className,
	...props
}: SidebarMenuButtonProps) {
	// Screen readers hear the alert after the label ("Monitoring, Critical alert"); the dot itself is hidden from them. An
	// `aria-label` rather than visually hidden text, which would be read with a stray space before the comma.
	const alertLabel = alert && alert !== "resolved" ? sidebarAlertDot[alert].label : undefined;
	const accessibleName = alertLabel ? `${label}, ${alertLabel}` : collapsed ? label : undefined;

	const rowClassName = cn(
		// The row hugs its content: 32px tall (6px vertical padding around the 20px label line). The label is 15px, a
		// literal Figma size with no token (DESIGN.md "Sidebar", Nov 16, 2026).
		"flex items-center gap-3 rounded-lg px-2 py-1.5 text-[15px]/5 font-medium outline-none",
		"[&_svg]:size-4.5 [&_svg]:shrink-0",
		// Fill, label and icon color fade over motionDuration.fast (160ms).
		"transition-[background-color,color] duration-160 ease-in-out [&_svg]:transition-colors [&_svg]:duration-160 [&_svg]:ease-in-out",
		"focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar",
		active
			? // Active has no fill; the weight and the solid icon mark it.
				"font-semibold text-foreground [&_svg]:text-icon"
			: // Hover darkens the label to the Active color, so the two states match.
				"text-muted-foreground hover:bg-active hover:text-foreground [&_svg]:text-icon-muted hover:[&_svg]:text-icon",
		// The collapsed rail is `background-subtle`, the same as `bg-active`, so its hover fill is `sidebar-hover`.
		collapsed ? "size-8 shrink-0 justify-center p-0 hover:bg-sidebar-hover" : "w-full",
		// While its menu is open, the row keeps its hover look. `aria-expanded`, not `data-state`: the tooltip sets its
		// own `data-state` on the same button.
		pressed && !active && "[&_svg]:text-icon",
		menu && "aria-expanded:text-foreground aria-expanded:[&_svg]:text-icon",
		menu && (collapsed ? "aria-expanded:bg-sidebar-hover" : "aria-expanded:bg-active"),
		className,
	);
	const content = (
		<>
			<span className='relative flex shrink-0'>
				{(active || pressed) && ActiveIcon ? <ActiveIcon /> : <Icon />}
				<SidebarAlertDot alert={alert} />
			</span>
			{collapsed ? null : (
				<>
					<span className='min-w-0 flex-1 truncate text-left'>{label}</span>
					{suffix !== undefined ? (
						<span data-slot='sidebar-menu-button-suffix' className='shrink-0 text-sm font-normal text-muted-foreground'>
							{suffix}
						</span>
					) : null}
				</>
			)}
		</>
	);
	// A page's row is a link (`href`), so the browser's own ways to open it elsewhere work; the app handles a plain click
	// (Sidebar's `onNavigate`). A row that acts or opens a menu stays a button.
	const button =
		href && !menu ? (
			<a
				href={href}
				data-slot='sidebar-menu-button'
				data-active={active || undefined}
				aria-current={active ? "page" : undefined}
				aria-label={accessibleName}
				className={rowClassName}
				{...(props as React.ComponentProps<"a">)}
			>
				{content}
			</a>
		) : (
			<button
				type='button'
				data-slot='sidebar-menu-button'
				data-active={active || undefined}
				aria-current={active ? "page" : undefined}
				aria-pressed={pressed}
				aria-label={accessibleName}
				className={rowClassName}
				{...props}
			>
				{content}
			</button>
		);

	if (!menu) {
		return (
			// Always mounted and only `disabled` while expanded, so collapsing the rail doesn't remount the button.
			<SidebarTooltip label={label} disabled={!collapsed}>
				{button}
			</SidebarTooltip>
		);
	}

	// The menu opens above the row, from its left edge, so it doesn't cover the rail's other footer items.
	return (
		<DropdownMenu>
			<SidebarTooltip label={label} disabled={!collapsed}>
				<DropdownMenuTrigger asChild>{button}</DropdownMenuTrigger>
			</SidebarTooltip>
			<DropdownMenuContent side='top' align='start' className='min-w-56'>
				{menu}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

/** Line between nav groups: an 8px row with a 1px line centered. */
function SidebarDivider({ className, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			data-slot='sidebar-divider'
			role='separator'
			className={cn("h-2 w-full shrink-0 bg-input bg-clip-content py-[3.5px]", className)}
			{...props}
		/>
	);
}

/** One nav row, as configured by the app. */
type SidebarNavItem = {
	icon: SidebarIcon;
	/** Solid icon shown while the item is active. */
	activeIcon?: SidebarIcon;
	label: string;
	/** Trailing text after the label, e.g. a count. */
	suffix?: React.ReactNode;
	/** Action for items that don't route. Wins over `navigateTo` when both are set. */
	onClick?: () => void;
	/** Route this item points at. Clicking passes it to `onNavigate`, so the app can run its router. */
	navigateTo?: string;
	/**
	 * The page's address, with `navigateTo`: the row becomes a link. A plain click still calls `onNavigate` (the link
	 * isn't followed); Cmd/Ctrl+click, a middle-click or "Open in new tab" open the address in a new tab, and this page
	 * stays where it is.
	 */
	href?: string;
	/**
	 * A menu the item opens above itself (DropdownMenu items), e.g. the prototype's scenarios. Wins over `onClick` and
	 * `navigateTo`, and the item never becomes active.
	 */
	menu?: React.ReactNode;
	/**
	 * An active alert's severity, or `unread`: a dot on the item's icon (`unread` in the brand color, flashing every 2 s).
	 * `resolved` or none shows no dot.
	 */
	alert?: SidebarAlert;
	/** The panel this item opens is open (SidebarMenuButton's `pressed`), e.g. Ask Intercept Live's column. */
	pressed?: boolean;
};

/** The Sidebar's main action, a button over the nav: it does something rather than going somewhere. */
type SidebarAction = {
	icon: SidebarIcon;
	label: string;
	onClick: () => void;
};

type SidebarProps = Omit<
	React.ComponentProps<"div">,
	"onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart" | "onAnimationEnd"
> & {
	/** Nav items in groups, with a divider between groups. */
	groups: SidebarNavItem[][];
	/** The main action, over the nav, e.g. New coverage request. Its icon alone on the collapsed rail, named in a tooltip. */
	action?: SidebarAction;
	/** Items pinned to the bottom of the rail, e.g. Documentation and Support. */
	footerItems?: SidebarNavItem[];
	/**
	 * Which item is active on first render (its label). Defaults to the first item. Ignored when `activeItem` is set;
	 * without it, the Sidebar owns the active state after the first render; use `onNavigate` to react to clicks.
	 */
	defaultActiveItem?: string;
	/**
	 * Controlled active item (its label). Pass it when the app changes page on its own. Clicks still call `onNavigate`,
	 * and the app updates it.
	 */
	activeItem?: string;
	/** Called with a clicked item's `navigateTo`. Items without one never fire it. */
	onNavigate?: (navigateTo: string) => void;
	/** Controlled collapsed state (the 64px icon rail). Pass it with `onCollapsedChange`. */
	collapsed?: boolean;
	/** Whether the Sidebar starts collapsed. Ignored when `collapsed` is set. Defaults to expanded. */
	defaultCollapsed?: boolean;
	/** Called with the new collapsed state whenever the user toggles it, controlled or not. */
	onCollapsedChange?: (collapsed: boolean) => void;
};

/**
 * The app's navigation rail, 280px expanded and 64px collapsed. The width animates on `enterTransition`, clicking
 * anywhere on the rail's empty space toggles it, and hovering the collapsed rail swaps the mark for an expand icon.
 * Each workspace (Clinical, Marketplace, Administration) passes its own `groups`; the rail itself is the same. `action`
 * puts one button over them, for the one thing a workspace starts from the Sidebar.
 *
 * Figma: [intercept.ds › sidebar](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1001-544)
 */
function Sidebar({
	groups,
	action,
	footerItems = [],
	defaultActiveItem,
	activeItem: activeItemProp,
	onNavigate,
	collapsed: collapsedProp,
	defaultCollapsed = false,
	onCollapsedChange,
	className,
	...props
}: SidebarProps) {
	const homeItem = groups[0]?.[0];
	const [uncontrolledActiveItem, setActiveItem] = React.useState(defaultActiveItem ?? homeItem?.label);
	const activeItem = activeItemProp ?? uncontrolledActiveItem;
	const [uncontrolledCollapsed, setUncontrolledCollapsed] = React.useState(defaultCollapsed);
	const collapsed = collapsedProp ?? uncontrolledCollapsed;
	const [isRailHovered, setIsRailHovered] = React.useState(false);
	const { resolve, prefersReducedMotion } = useMotionPreference();
	const iconSwapMotion = prefersReducedMotion ? iconSwapReducedVariants : iconSwapVariants;
	const urgent = [...groups.flat(), ...footerItems].some((item) => isUrgentAlert(item.alert));

	const handleItemClick = (item: SidebarNavItem, event: React.MouseEvent<HTMLElement>) => {
		// A page's link: Cmd/Ctrl+click opens it in a new tab (and moves there), leaving this page as it is.
		const link = linkOf(item);
		if (link) handleLinkClick(event, link, () => activateItem(item));
		else activateItem(item);
	};

	const activateItem = (item: SidebarNavItem) => {
		setActiveItem(item.label);
		if (item.onClick) {
			item.onClick();
		} else if (item.navigateTo) {
			onNavigate?.(item.navigateTo);
		}
	};

	// Only a row that goes to a page is a link: `onClick` wins over `navigateTo`, and a menu over both.
	function linkOf(item: SidebarNavItem) {
		return item.href && item.navigateTo && !item.onClick && !item.menu ? item.href : undefined;
	}

	const handleToggleCollapsed = () => {
		const next = !collapsed;
		setUncontrolledCollapsed(next);
		onCollapsedChange?.(next);
	};

	const renderItem = (item: SidebarNavItem) => (
		<SidebarMenuButton
			key={item.label}
			icon={item.icon}
			activeIcon={item.activeIcon}
			label={item.label}
			suffix={item.suffix}
			active={activeItem === item.label}
			pressed={item.pressed}
			collapsed={collapsed}
			menu={item.menu}
			alert={item.alert}
			href={linkOf(item)}
			onClick={item.menu ? undefined : (event) => handleItemClick(item, event)}
		/>
	);

	return (
		<SidebarUrgencyContext.Provider value={urgent}>
			<motion.div
				data-slot='sidebar'
				data-collapsed={collapsed}
				// `initial={false}`: mount at the target width. Without it Motion animates from the natural width on every
				// mount, so the rail would slide in on each page load.
				initial={false}
				animate={{ width: collapsed ? 64 : 280 }}
				transition={resolve(enterTransition)}
				className={cn(
					// Collapsed, the rail takes the page's subtle fill. The fill change runs with the width (motionDuration.slow).
					"relative flex h-screen shrink-0 flex-col justify-between overflow-hidden transition-[background-color] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
					collapsed ? "bg-background-subtle" : "bg-sidebar",
					// Expanded only: the 1px right stroke, drawn over the edge rather than as a border so it doesn't narrow the
					// rows to 247px. The collapsed rail has none; its subtle fill separates it from the page.
					!collapsed && "after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-input",
					// 8px over the logo, 16px under the footer (DESIGN.md "Sidebar", Nov 6, 2026).
					collapsed ? "items-center px-2 pt-2 pb-4" : "items-start px-4 pt-2 pb-4",
					className,
				)}
				{...props}
			>
				{/* The rail's empty space toggles it. Mouse only: the logo and collapse buttons are the keyboard path. */}
				<button
					type='button'
					data-slot='sidebar-rail-toggle'
					tabIndex={-1}
					aria-hidden='true'
					onClick={handleToggleCollapsed}
					onMouseEnter={() => setIsRailHovered(true)}
					onMouseLeave={() => setIsRailHovered(false)}
					className={cn("absolute inset-0 z-0 outline-none", collapsed ? "cursor-e-resize" : "cursor-w-resize")}
				/>

				<div
					data-slot='sidebar-header'
					// 10px from the logo row to the nav, the nav's own gap (DESIGN.md "Sidebar", Nov 6, 2026).
					className={cn("relative z-10 flex flex-col gap-2.5", collapsed ? "w-9 items-center" : "w-full items-start")}
				>
					{collapsed ? (
						<div className='flex h-12 items-center'>
							<button
								type='button'
								data-slot='sidebar-expand'
								aria-label='Expand sidebar'
								onClick={handleToggleCollapsed}
								onMouseEnter={() => setIsRailHovered(true)}
								onMouseLeave={() => setIsRailHovered(false)}
								className='relative flex size-8 shrink-0 items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar'
							>
								{/* Hovering the rail swaps the mark for the expand icon in place (iconSwapVariants: the leaving one
								    dissolves while the arriving one fades in and grows). Instant under reduced motion. */}
								<motion.span
									aria-hidden='true'
									variants={iconSwapMotion}
									initial={false}
									animate={isRailHovered ? "hidden" : "shown"}
									className='pointer-events-none absolute inset-0 flex items-center justify-center'
								>
									<LogoSymbol />
								</motion.span>
								<motion.span
									aria-hidden='true'
									variants={iconSwapMotion}
									initial={false}
									animate={isRailHovered ? "shown" : "hidden"}
									className='pointer-events-none absolute inset-0 flex items-center justify-center'
								>
									<PanelLeftIcon className='size-4 text-icon' />
								</motion.span>
							</button>
						</div>
					) : (
						<div className='flex h-12 w-full items-center justify-between py-2 pr-1 pl-0.5'>
							{/* Clicking the wordmark collapses the rail, as clicking the collapsed mark expands it. Mouse only, like the
							    rail's empty space: the collapse button beside it is the keyboard path. It used to go to the first
							    item, which is an action in Intercept Live (Ask Intercept Live) and opened the chat. */}
							<button
								type='button'
								data-slot='sidebar-logo-toggle'
								tabIndex={-1}
								aria-hidden='true'
								onClick={handleToggleCollapsed}
								className='peer/logo flex shrink-0 cursor-w-resize rounded-md outline-none'
							>
								<Logo />
							</button>

							{/* Hover matches Button's ghost variant. Hovering the wordmark darkens the icon (no fill), since a click
							    there does the same thing. */}
							<button
								type='button'
								data-slot='sidebar-collapse'
								aria-label='Collapse sidebar'
								onClick={handleToggleCollapsed}
								className='flex size-6 shrink-0 items-center justify-center rounded-md text-icon-subtle outline-none transition-colors duration-160 ease-in-out hover:bg-accent hover:text-accent-foreground peer-hover/logo:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-sidebar'
							>
								<PanelLeftAltIcon className='size-4' />
							</button>
						</div>
					)}

					{action ? (
						// Room around it, so it reads apart from the logo and the pages.
						<div className='w-full pb-1.5'>
							{collapsed ? (
								<SidebarTooltip label={action.label}>
									<Button size='icon-md' aria-label={action.label} onClick={action.onClick}>
										<action.icon />
									</Button>
								</SidebarTooltip>
							) : (
								<Button className='w-full' onClick={action.onClick}>
									<action.icon />
									{action.label}
								</Button>
							)}
						</div>
					) : null}

					<nav aria-label='Main' className={cn("flex w-full flex-col gap-2.5", collapsed ? "items-center" : "items-start")}>
						{groups.map((group, index) => (
							<React.Fragment key={group[0]?.label ?? index}>
								{index > 0 ? <SidebarDivider /> : null}
								{group.map(renderItem)}
							</React.Fragment>
						))}
					</nav>
				</div>

				{footerItems.length > 0 ? (
					<div
						data-slot='sidebar-footer'
						className={cn("relative z-10 flex w-full flex-col gap-3", collapsed ? "items-center" : "items-start")}
					>
						{footerItems.map(renderItem)}
					</div>
				) : null}
			</motion.div>
		</SidebarUrgencyContext.Provider>
	);
}

export {
	Sidebar,
	SidebarDivider,
	SidebarMenuButton,
	type SidebarAction,
	type SidebarAlert,
	type SidebarMenuButtonProps,
	type SidebarNavItem,
	type SidebarProps,
};
