"use client";

import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cva, type VariantProps } from "class-variance-authority";
import { motion } from "motion/react";

import { enterTransition, motionDistance, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

// Inverted colors (`foreground` surface, `background` text); an arrow only with `arrow`. `text-pretty`, not shadcn's
// `text-balance`: balanced lines leave the box as wide as the unwrapped text, an empty band on the right.
const tooltipContentVariants = cva("z-(--z-floating) w-fit rounded-menu bg-foreground text-pretty text-background", {
	variants: {
		size: {
			default: "px-3.5 py-1.5 text-sm",
			sm: "px-2 py-1 text-xs",
		},
	},
	defaultVariants: {
		size: "default",
	},
});

/** Shares the open delay between tooltips. Wrap the app (or a region) once. */
function TooltipProvider({ delayDuration = 0, ...props }: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
	return <TooltipPrimitive.Provider data-slot='tooltip-provider' delayDuration={delayDuration} {...props} />;
}

/**
 * A short label shown on hover or keyboard focus of its trigger. Text only: for content the user reads at length, copies
 * or clicks into, use Popover, which opens on click. A collapsed Sidebar's items use SidebarTooltip.
 *
 * Keyboard: it shows when its trigger takes focus (Tab), and Escape hides it.
 */
function Tooltip(props: React.ComponentProps<typeof TooltipPrimitive.Root>) {
	return <TooltipPrimitive.Root data-slot='tooltip' {...props} />;
}

/** The element the tooltip describes. Use `asChild` to keep your own button or link. */
function TooltipTrigger(props: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
	return <TooltipPrimitive.Trigger data-slot='tooltip-trigger' {...props} />;
}

type TooltipSide = "top" | "right" | "bottom" | "left";

// The surface Radix positions. It fades in and moves `motionDistance.subtle` away from the trigger (MOTION.md:
// "short fade plus a small movement from the trigger"); reduced motion keeps the fade only. Radix unmounts it on close,
// so the exit is instant.
function TooltipSurface(props: React.ComponentProps<typeof motion.div> & { "data-side"?: TooltipSide }) {
	const { prefersReducedMotion, resolve } = useMotionPreference();
	const side = props["data-side"] ?? "top";
	const distance = motionDistance.subtle;
	const from = { top: { y: distance }, bottom: { y: -distance }, left: { x: distance }, right: { x: -distance } }[side];

	return (
		<motion.div
			initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, ...from }}
			animate={{ opacity: 1, x: 0, y: 0, transition: resolve(enterTransition) }}
			{...props}
		/>
	);
}

type TooltipContentProps = React.ComponentProps<typeof TooltipPrimitive.Content> &
	{
		/**
		 * `default` 14px text, `sm` 12px text with tighter padding.
		 * @default "default"
		 */
		size?: VariantProps<typeof tooltipContentVariants>["size"];
		/** A small triangle pointing at the trigger, in the tooltip's fill (shadcn's). Off by default. */
		arrow?: boolean;
	};

/**
 * The tooltip itself. `size`: `default` or `sm`; `arrow` adds the triangle toward the trigger.
 *
 * Figma: [archielabs.ds › Tooltip](https://www.figma.com/design/w8YHn6HqwgvKEyFOYkDFmW/archielabs.ds?node-id=1172-2290)
 */
function TooltipContent({ className, size = "default", sideOffset = 4, arrow = false, children, ...props }: TooltipContentProps) {
	return (
		<TooltipPrimitive.Portal>
			<TooltipPrimitive.Content
				asChild
				data-slot='tooltip-content'
				data-size={size}
				sideOffset={sideOffset}
				className={cn(tooltipContentVariants({ size }), className)}
				{...props}
			>
				<TooltipSurface>
					{children}
					{arrow ? (
						// shadcn's arrow: a rotated square in the tooltip's fill, half tucked under its edge.
						<TooltipPrimitive.Arrow className='z-(--z-floating) size-2.5 translate-y-[calc(-50%_-_2px)] rotate-45 rounded-[2px] bg-foreground fill-foreground' />
					) : null}
				</TooltipSurface>
			</TooltipPrimitive.Content>
		</TooltipPrimitive.Portal>
	);
}

export {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
	tooltipContentVariants,
	type TooltipContentProps,
};
