import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// Badge's variant names and tokens, with tighter padding, plus the alert severities (PatientCardAlert's names). A 20px
// minimum width keeps a narrow digit ("1") from looking pinched. Every variant has a 1px border (transparent unless
// `outline`) so sizes match.
const counterVariants = cva(
	"inline-flex min-w-5 shrink-0 items-center justify-center gap-1 rounded-full border border-transparent px-[5px] text-xs/4.5 font-medium whitespace-nowrap tabular-nums",
	{
		variants: {
			variant: {
				// Solid · Default
				default: "bg-primary text-primary-foreground",
				// Solid · Neutral (Badge's `neutral`), no longer in Figma's set (DESIGN.md "Counter")
				neutral: "bg-neutral text-neutral-foreground",
				// Flat · Default, and Flat · Message
				secondary: "bg-neutral-muted text-foreground",
				// Outlined · Default
				outline: "border-border text-foreground",
				// Solid · Critical / High / Medium / Low / Resolved
				critical: "bg-severity-critical text-severity-critical-foreground",
				high: "bg-severity-high text-severity-high-foreground",
				medium: "bg-severity-medium text-severity-medium-foreground",
				low: "bg-severity-low text-severity-low-foreground",
				resolved: "bg-severity-resolved text-severity-resolved-foreground",
				// Flat · Critical / High / Medium / Low: the severity at rest, e.g. an inactive tab's alert count. A
				// pale fill with a dark number in the severity's hue, at least 4.5:1, which white on High, Medium and Low
				// isn't.
				"critical-muted": "bg-severity-critical-muted text-severity-critical-prominent",
				"high-muted": "bg-severity-high-muted text-severity-high-prominent",
				"medium-muted": "bg-severity-medium-muted text-severity-medium-prominent",
				"low-muted": "bg-severity-low-muted text-severity-low-prominent",
			},
			size: {
				// 20px
				xxs: "",
				// 24px
				xs: "py-0.5",
			},
		},
		// Figma pads the xs Default tones 6px and everything else 5px (DESIGN.md "Counter").
		compoundVariants: [{ variant: ["default", "neutral", "secondary", "outline"], size: "xs", className: "px-1.5" }],
		defaultVariants: {
			variant: "default",
			size: "xxs",
		},
	},
);

type CounterProps = React.ComponentProps<"span"> & {
		/**
		 * The fill: `default` (the brand), `neutral`, `secondary`, `outline`; a severity (`critical`, `high`, `medium`,
		 * `low`, `resolved`) for alerts of that severity; or a severity's `-muted` form, at rest (an inactive tab's count).
		 * @default "default"
		 */
		variant?: VariantProps<typeof counterVariants>["variant"];
		/**
		 * The height: `xxs` 20px or `xs` 24px.
		 * @default "xxs"
		 */
		size?: VariantProps<typeof counterVariants>["size"];
		/** The number to show. Without it, `children` is shown as given. */
		count?: number;
		/** Caps `count`: above it the counter shows "{max}+". */
		max?: number;
	};

/**
 * A small count, e.g. unread items on a tab or nav item, or alerts of one severity. The surrounding control must have
 * an accessible name that includes what is counted ("Messages, 3 unread"): the number alone has no context. When the
 * count comes with a label ("Critical · 3"), use Badge and its `count` instead.
 *
 * Figma: [intercept.ds › counter](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1092-4013)
 */
function Counter({ className, variant = "default", size = "xxs", count, max, children, ...props }: CounterProps) {
	const content = count === undefined ? children : max !== undefined && count > max ? `${max}+` : count;

	return (
		<span
			data-slot='counter'
			data-variant={variant}
			data-size={size}
			className={cn(counterVariants({ variant, size, className }))}
			{...props}
		>
			{content}
		</span>
	);
}

export { Counter, counterVariants, type CounterProps };
