"use client";

import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDownIcon, MapPinIcon, XIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { CareTeamMember, type CareTeamMemberProps } from "@/components/data-display/care-team-member";
import { LogoSymbol } from "@/components/data-display/logo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/overlays/popover";
import { expandVariants, fadeVariants, standardTransition, useExpandClip, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** One person in a group: CareTeamMember's data, with an id. */
type CareTeamPanelMember = Pick<
	CareTeamMemberProps,
	"name" | "role" | "initials" | "photo" | "tone" | "presence" | "call" | "videoCallLabel" | "messageLabel"
> & {
	id: string;
	/** This person's own video call, in place of the panel's `onVideoCall` (e.g. only the bedside nurse can be called). */
	onVideoCall?: () => void;
	/** This person's own message, in place of the panel's `onMessage`. */
	onMessage?: () => void;
};

/** A team on the patient: the hospital's staff or Intercept's clinicians. */
type CareTeamPanelGroup = {
	id: string;
	/** As shown: "Hospital team · Sidney Regional", "Intercept team". */
	label: string;
	/** The mark before the label: a map pin for a hospital, Intercept's logo for Intercept's team. */
	kind?: "hospital" | "intercept";
	members: CareTeamPanelMember[];
	/** The shift the members are on: a link under them opens who comes on next, under this shift's end. */
	shift?: {
		/** "Current shift ending at 7 PM": shown with the upcoming team, once the link opens it. */
		label: string;
		/** Who comes on next: the link (and the shift line) appear only with someone in it. */
		upcoming?: CareTeamPanelMember[];
	};
};

/** The button at the bottom of the panel: what to do when the team lacks someone, e.g. "Request specialist". */
type CareTeamPanelAction = {
	label: string;
	/** A 16px icon before the label, e.g. lucide `stethoscope`. */
	icon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
	onSelect: () => void;
};

/** Where the panel opens: on a patient (their whole care team) or anywhere else (the Intercept team alone). */
type CareTeamPanelVariant = "patient" | "intercept";

/** Each variant's title and description, when the panel isn't given its own. */
const careTeamPanelCopy: Record<CareTeamPanelVariant, { title: string; description: string }> = {
	patient: { title: "Care team", description: "Connect with hospital and Intercept clinicians." },
	intercept: { title: "Team on shift", description: "Connect with the Intercept clinicians on shift." },
};

type CareTeamPanelProps = {
	/** The element that opens the panel (AppHeader's care team button), rendered as is. */
	children: React.ReactNode;
	groups: CareTeamPanelGroup[];
	/**
	 * `patient` (default): a patient's care team, every group. `intercept`: outside a patient (the default app header's
	 * team), only the Intercept team's groups (`kind: "intercept"`), with its own title and description.
	 */
	variant?: CareTeamPanelVariant;
	/** Whether the panel is open, controlled (with `onOpenChange`). */
	open?: boolean;
	/** Whether it starts open, when the panel keeps its own state. Ignored with `open`. */
	defaultOpen?: boolean;
	/** Called when the panel opens or closes. */
	onOpenChange?: (open: boolean) => void;
	/**
	 * The panel's title, in place of its variant's (`careTeamPanelCopy`).
	 * @default "Care team" (`patient`), "Team on shift" (`intercept`)
	 */
	title?: string;
	/**
	 * The line under the title, in place of its variant's.
	 * @default "Connect with hospital and Intercept clinicians." (`patient`), "Connect with the Intercept clinicians on
	 * shift." (`intercept`)
	 */
	description?: string;
	/** Each member's video button shows with it (or the member's own), not while they're offline. Closes the panel. */
	onVideoCall?: (member: CareTeamPanelMember, group: CareTeamPanelGroup) => void;
	/** Each member's message button shows with it (or the member's own). Closes the panel. */
	onMessage?: (member: CareTeamPanelMember, group: CareTeamPanelGroup) => void;
	/**
	 * A full-width outline button pinned at the bottom, under a rule, for someone the team doesn't have yet (Intercept
	 * Live: Request specialist, on a patient's page). Selecting it closes the panel, then runs `onSelect`. None without it.
	 */
	action?: CareTeamPanelAction;
	/**
	 * The ×'s accessible name.
	 * @default "Close"
	 */
	closeLabel?: string;
	/**
	 * The link that shows a group's upcoming shift team. Only for a group with `shift.upcoming`.
	 * @default "View upcoming shift team"
	 */
	upcomingLabel?: string;
	/**
	 * The same link while that team shows. Only for a group with `shift.upcoming`.
	 * @default "Hide upcoming shift team"
	 */
	hideUpcomingLabel?: string;
	/**
	 * The upcoming team's list name, for screen readers.
	 * @default "Upcoming shift team"
	 */
	upcomingTeamLabel?: string;
	/**
	 * Which edge of the trigger the panel lines up with, as Popover's.
	 * @default "end"
	 */
	align?: React.ComponentProps<typeof PopoverContent>["align"];
	/**
	 * Which side of the trigger the panel opens on, as Popover's.
	 * @default "bottom"
	 */
	side?: React.ComponentProps<typeof PopoverContent>["side"];
	/** Distance from the trigger, px (Popover's 4 by default). */
	sideOffset?: number;
	/** Shift along the aligned edge, px: negative past it, e.g. to line up with a trigger's hover ring. */
	alignOffset?: number;
	className?: string;
};

/**
 * The patient's care team in a popover from its trigger: one group per team (the hospital's, Intercept's), a rule
 * between them, each person a CareTeamMember with video call and message. A group's shift line can show who comes on
 * next, in place. `action` adds a button pinned at the bottom (TagsPopover's action button), e.g. Request specialist. Outside a patient (`variant="intercept"`) it shows the Intercept team alone. For any other small panel
 * next to its trigger, use Popover, which this is built on.
 *
 * Keyboard: Enter or Space on the trigger opens it, and focus moves to the panel. Tab goes through its buttons. Escape
 * closes it and returns focus to the trigger.
 *
 * Figma: [intercept.ds › care-team-panel](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1784-11143)
 */
function CareTeamPanel({
	children,
	groups: allGroups,
	variant = "patient",
	open,
	defaultOpen,
	onOpenChange,
	title = careTeamPanelCopy[variant].title,
	description = careTeamPanelCopy[variant].description,
	onVideoCall,
	onMessage,
	action,
	closeLabel = "Close",
	upcomingLabel = "View upcoming shift team",
	hideUpcomingLabel = "Hide upcoming shift team",
	upcomingTeamLabel = "Upcoming shift team",
	align = "end",
	side = "bottom",
	sideOffset,
	alignOffset,
	className,
}: CareTeamPanelProps) {
	const titleId = React.useId();
	// No patient, no hospital team: only Intercept's clinicians.
	const groups = variant === "intercept" ? allGroups.filter((group) => group.kind === "intercept") : allGroups;
	// Kept here, controlled or not, so a call or a message can close the panel: each opens something else on the page.
	const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen ?? false);
	const isOpen = open ?? uncontrolledOpen;
	const setOpen = (next: boolean) => {
		if (open === undefined) setUncontrolledOpen(next);
		onOpenChange?.(next);
	};
	const closingAfter = (action?: () => void) =>
		action
			? () => {
					setOpen(false);
					action();
				}
			: undefined;

	return (
		<Popover open={isOpen} onOpenChange={setOpen}>
			<PopoverTrigger asChild>{children}</PopoverTrigger>
			<PopoverContent
				data-slot='care-team-panel'
				data-variant={variant}
				align={align}
				side={side}
				sideOffset={sideOffset}
				alignOffset={alignOffset}
				aria-labelledby={titleId}
				// Focus goes to the panel, not its first button: the × would light up its ring on every open. Tab reaches it next.
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					(event.currentTarget as HTMLElement | null)?.focus();
				}}
				className={cn(
					// Taller than the space left, the body scrolls under the header.
					"max-h-(--radix-popover-content-available-height) w-[420px] gap-0 rounded-card border-border bg-card p-0 text-card-foreground",
					className,
				)}
			>
				<div className='flex shrink-0 items-center justify-between pt-3 pr-3.5 pb-0.5 pl-5'>
					<h2 id={titleId} className='text-xl font-semibold text-foreground'>
						{title}
					</h2>
					<PopoverPrimitive.Close asChild>
						<Button variant='ghost' size='icon-md' aria-label={closeLabel} className='text-icon'>
							<XIcon aria-hidden='true' />
						</Button>
					</PopoverPrimitive.Close>
				</div>
				<div className='flex min-h-0 flex-col gap-4 overflow-y-auto px-5 pb-6'>
					{description ? <p className='text-sm text-muted-foreground'>{description}</p> : null}
					{groups.map((group, index) => (
						<React.Fragment key={group.id}>
							{index > 0 ? <hr className='shrink-0 border-border' /> : null}
							<CareTeamPanelSection
								group={group}
								onVideoCall={onVideoCall}
								onMessage={onMessage}
								closingAfter={closingAfter}
								upcomingLabel={upcomingLabel}
								hideUpcomingLabel={hideUpcomingLabel}
								upcomingTeamLabel={upcomingTeamLabel}
							/>
						</React.Fragment>
					))}
				</div>
				{/* Pinned under the groups, so it stays in reach when the list scrolls; full width, as TagsPopover's action. */}
				{action ? (
					<div className='shrink-0 border-t border-border px-5 py-4'>
						<Button variant='outline' size='sm' className='w-full' onClick={closingAfter(action.onSelect)}>
							{action.icon ? <action.icon aria-hidden='true' /> : null}
							{action.label}
						</Button>
					</div>
				) : null}
			</PopoverContent>
		</Popover>
	);
}

function CareTeamPanelSection({
	group,
	onVideoCall,
	onMessage,
	upcomingLabel,
	hideUpcomingLabel,
	upcomingTeamLabel,
	closingAfter,
}: Pick<CareTeamPanelProps, "onVideoCall" | "onMessage"> & {
	group: CareTeamPanelGroup;
	closingAfter: (action?: () => void) => (() => void) | undefined;
	upcomingLabel: string;
	hideUpcomingLabel: string;
	upcomingTeamLabel: string;
}) {
	const [upcomingOpen, setUpcomingOpen] = React.useState(false);
	const { prefersReducedMotion, resolve } = useMotionPreference();
	const clip = useExpandClip();
	const headingId = React.useId();
	const upcomingId = React.useId();
	const upcoming = group.shift?.upcoming ?? [];

	const memberList = (members: CareTeamPanelMember[], label?: string) => (
		<ul aria-labelledby={label ? undefined : headingId} aria-label={label} className='flex flex-col gap-2'>
			{members.map((member) => {
				const videoCall = member.onVideoCall ?? (onVideoCall ? () => onVideoCall(member, group) : undefined);
				const message = member.onMessage ?? (onMessage ? () => onMessage(member, group) : undefined);
				return (
					<li key={member.id}>
						<CareTeamMember
							{...member}
							// The hospital's team gets a video consult (the bedside), Intercept's a huddle (an internal call).
							call={member.call ?? (group.kind === "intercept" ? "huddle" : "video-consult")}
							onVideoCall={closingAfter(videoCall)}
							onMessage={closingAfter(message)}
						/>
					</li>
				);
			})}
		</ul>
	);

	return (
		<section aria-labelledby={headingId} className='flex flex-col gap-3'>
			<h3 id={headingId} className='flex items-center gap-1.5 text-sm font-bold text-foreground'>
				{group.kind === "intercept" ? (
					<LogoSymbol aria-hidden='true' role={undefined} aria-label={undefined} className='h-4' />
				) : (
					<MapPinIcon aria-hidden='true' className='size-4 shrink-0 text-icon' />
				)}
				{group.label}
			</h3>
			{memberList(group.members)}
			{/* Only the link while closed (Dec 3, 2026, intercept.ds `1784:11143`); opened, when the current shift ends, then who
			    comes on. No upcoming team, no link and no shift line. */}
			{group.shift && upcoming.length ? (
				<div className='flex flex-col text-xs'>
					<button
						type='button'
						aria-expanded={upcomingOpen}
						aria-controls={upcomingOpen ? upcomingId : undefined}
						onClick={() => setUpcomingOpen(!upcomingOpen)}
						className='inline-flex w-fit items-center gap-0.5 rounded-sm font-medium text-link outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
					>
						{upcomingOpen ? hideUpcomingLabel : upcomingLabel}
						<motion.span
							aria-hidden='true'
							initial={false}
							animate={{ rotate: upcomingOpen ? 180 : 0, transition: resolve(standardTransition) }}
							className='inline-flex'
						>
							<ChevronDownIcon className='size-4' />
						</motion.span>
					</button>
					<AnimatePresence initial={false}>
						{upcomingOpen ? (
							<motion.div
								key='upcoming'
								id={upcomingId}
								{...clip}
								variants={prefersReducedMotion ? fadeVariants : expandVariants}
								initial='initial'
								animate='animate'
								exit='exit'
							>
								{/* Right under the link, no gap (Dec 3, 2026, user's call; 6px earlier the same day), then 12px from the shift
								    line to the team, the group's own spacing. */}
								<div className='flex flex-col gap-3'>
									<p className='text-muted-foreground'>{group.shift.label}</p>
									{memberList(upcoming, upcomingTeamLabel)}
								</div>
							</motion.div>
						) : null}
					</AnimatePresence>
				</div>
			) : null}
		</section>
	);
}

export {
	CareTeamPanel,
	careTeamPanelCopy,
	type CareTeamPanelAction,
	type CareTeamPanelGroup,
	type CareTeamPanelMember,
	type CareTeamPanelProps,
	type CareTeamPanelVariant,
};
