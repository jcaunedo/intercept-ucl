"use client";

import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { AnimatePresence, motion } from "motion/react";

import { popoverVariants, quickFadeVariants, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * shadcn's Popover on Radix: a trigger that opens a small panel of information or controls next to it. Unlike Tooltip
 * it opens on click, takes focus and can hold interactive content; Escape or a click outside closes it and focus
 * returns to the trigger. Two are ready-made, built on it: TagsPopover for a patient's flag with its details, and
 * CareTeamPanel for a care team.
 *
 * This root holds the open state, controlled (`open` / `onOpenChange`) or not (`defaultOpen`); `defaultOpen` is ignored
 * when `open` is set. The content reads it, so it can animate out before it unmounts.
 *
 * Figma: [intercept.ds › Popover](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1352-13395)
 */
function Popover({ open: openProp, defaultOpen = false, onOpenChange, ...props }: React.ComponentProps<typeof PopoverPrimitive.Root>) {
	// The open state is kept here (controlled or not) so PopoverContent can stay mounted while it animates out.
	const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
	const open = openProp ?? uncontrolledOpen;
	const handleOpenChange = React.useCallback(
		(next: boolean) => {
			if (openProp === undefined) setUncontrolledOpen(next);
			onOpenChange?.(next);
		},
		[openProp, onOpenChange],
	);
	return (
		<PopoverOpenContext.Provider value={open}>
			<PopoverPrimitive.Root data-slot='popover' open={open} onOpenChange={handleOpenChange} {...props} />
		</PopoverOpenContext.Provider>
	);
}

const PopoverOpenContext = React.createContext(false);

/** The element that opens the popover. Use `asChild` with a Button or a Badge. */
function PopoverTrigger(props: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
	return <PopoverPrimitive.Trigger data-slot='popover-trigger' {...props} />;
}

/** Positions the popover against something other than its trigger. */
function PopoverAnchor(props: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
	return <PopoverPrimitive.Anchor data-slot='popover-anchor' {...props} />;
}

/**
 * The panel: 300px wide by default (a width in `className`), 24px in, above everything in a portal. MOTION.md's Popover
 * pattern (`popoverVariants`; Dec 3, 2026, user's call): it fades in sliding 3px away from its trigger (300ms) and out
 * sliding back (160ms); a fade alone under reduced motion. The slide follows `side`, not a side Radix flips to for
 * room. It stays mounted (`forceMount`) until its exit ends, as Radix's docs show for JavaScript animation.
 */
function PopoverContent({
	className,
	align = "center",
	side = "bottom",
	sideOffset = 4,
	children,
	...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
	const open = React.useContext(PopoverOpenContext);
	const { prefersReducedMotion } = useMotionPreference();
	return (
		<AnimatePresence custom={side}>
			{open ? (
				<PopoverPrimitive.Portal forceMount>
					<PopoverPrimitive.Content
						asChild
						forceMount
						data-slot='popover-content'
						align={align}
						side={side}
						sideOffset={sideOffset}
						className={cn(
							"z-(--z-floating) flex w-75 flex-col gap-3 rounded-menu border border-border-defined bg-popover p-6 text-sm text-popover-foreground shadow-2xl outline-hidden",
							className,
						)}
						{...props}
					>
						<motion.div
							variants={prefersReducedMotion ? quickFadeVariants : popoverVariants}
							custom={side}
							initial='initial'
							animate='animate'
							exit='exit'
						>
							{children}
						</motion.div>
					</PopoverPrimitive.Content>
				</PopoverPrimitive.Portal>
			) : null}
		</AnimatePresence>
	);
}

function PopoverHeader({ className, ...props }: React.ComponentProps<"div">) {
	return <div data-slot='popover-header' className={cn("flex flex-col gap-1", className)} {...props} />;
}

function PopoverTitle({ className, ...props }: React.ComponentProps<"h2">) {
	return <h2 data-slot='popover-title' className={cn("text-lg font-semibold text-foreground", className)} {...props} />;
}

function PopoverDescription({ className, ...props }: React.ComponentProps<"p">) {
	return <p data-slot='popover-description' className={cn("text-muted-foreground", className)} {...props} />;
}

export { Popover, PopoverAnchor, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger };
