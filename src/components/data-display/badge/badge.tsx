import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// shadcn's Badge. Every variant has a 1px border (transparent unless `outline`) so sizes match. Hover only applies
// when the badge is a link (`asChild` with an `<a>`).
// The xs size, shared with its deprecated alias (`xs-alt`) so the two never drift apart.
const xsSize = "gap-1 px-2 py-0.5 text-sm/4.5 data-[icon-start]:pl-1.5 [&>svg]:size-3 [&>[data-slot=badge-count]]:-ms-px";

const badgeVariants = cva(
	[
		"inline-flex w-fit shrink-0 items-center justify-center overflow-hidden rounded-full border border-transparent font-medium whitespace-nowrap transition-[color,background-color,box-shadow] outline-none",
		"focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
		"[&>svg]:pointer-events-none [&>svg]:shrink-0",
	],
	{
		variants: {
			// Each variant is one Figma Style × Tone pair, noted beside it.
			variant: {
				// Solid, Brand
				default: "bg-primary text-primary-foreground [a&]:hover:bg-primary/90",
				// Flat, Neutral
				secondary: "bg-neutral-muted text-foreground [a&]:hover:bg-neutral-muted/80",
				// Solid, Neutral
				neutral: "bg-neutral text-neutral-foreground [a&]:hover:bg-neutral/90",
				// Solid, Destructive
				destructive: "bg-destructive text-white [a&]:hover:bg-destructive/90",
				// Outline, Neutral
				outline: "border-border-defined bg-background text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
				// Ghost, Neutral
				ghost: "text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
				// Link, Brand. Always underlined (shadcn underlines on hover only).
				link: "text-primary underline",
				// Flat, Blue / Green / Sky / Purple / Red / Pink / Yellow / Amber. Category colors, not status: use `destructive` for errors.
				blue: "bg-badge-blue text-badge-blue-foreground [a&]:hover:bg-badge-blue/80",
				green: "bg-badge-green text-badge-green-foreground [a&]:hover:bg-badge-green/80",
				sky: "bg-badge-sky text-badge-sky-foreground [a&]:hover:bg-badge-sky/80",
				teal: "bg-badge-teal text-badge-teal-foreground [a&]:hover:bg-badge-teal/80",
				purple: "bg-badge-purple text-badge-purple-foreground [a&]:hover:bg-badge-purple/80",
				red: "bg-badge-red text-badge-red-foreground [a&]:hover:bg-badge-red/80",
				pink: "bg-badge-pink text-badge-pink-foreground [a&]:hover:bg-badge-pink/80",
				yellow: "bg-badge-yellow text-badge-yellow-foreground [a&]:hover:bg-badge-yellow/80",
				amber: "bg-badge-amber text-badge-amber-foreground [a&]:hover:bg-badge-amber/80",
			},
			// Heights come from the label's line + padding + 1px border; Figma's labels use an auto line height, 14px for
			// the 12px label and 18px above it. The line height rides on the text class (`text-sm/4.5`): a separate
			// `leading-*` is dropped by `cn()` when a `text-*` follows. sm–lg follow the control size scale (SIZE-SCALE.md).
			// With a leading icon (`data-icon-start`, set by Badge), xs–md pad its side 2px less (lg doesn't). The count sits 3px from the label, so it pulls
			// back by the size's gap minus 3px.
			size: {
				// 21px, a fixed height (Figma's): the 14px line sits centered between the borders. The only size with a
				// regular-weight label (DESIGN.md "Badge").
				xxs: "h-[21px] gap-1 px-1.5 py-0 text-xs/3.5 font-normal data-[icon-start]:pl-1 [&>svg]:size-3 [&>[data-slot=badge-count]]:-ms-px",
				// 24px
				xs: xsSize,
				/** @deprecated Use `xs`, which has been 24px with the 14px label since Oct 28, 2026. */
				"xs-alt": xsSize,
				// 32px
				sm: "gap-1 px-2.5 py-1.5 text-sm/4.5 data-[icon-start]:pl-2 [&>svg]:size-3.5 [&>[data-slot=badge-count]]:-ms-px",
				// 36px
				md: "gap-1.5 px-3 py-2 text-base/4.5 data-[icon-start]:pl-2.5 [&>svg]:size-4 [&>[data-slot=badge-count]]:-ms-[3px]",
				// 40px. Figma's lg icon is 14px, smaller than md's (DESIGN.md "Badge").
				lg: "gap-1.5 px-3.5 py-2.5 text-base/4.5 [&>svg]:size-3.5 [&>[data-slot=badge-count]]:-ms-[3px]",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "md",
		},
	},
);

// `size` is redeclared to carry its description: a comment on a value inside `badgeVariants` never reaches the prop's
// type, so `xs-alt` would read as a current size.
type BadgeVariantProps = VariantProps<typeof badgeVariants>;

type BadgeProps = React.ComponentProps<"span"> &
	Omit<BadgeVariantProps, "variant" | "size"> & {
		/**
		 * The look: `default` (the brand fill), `secondary`, `neutral`, `destructive`, `outline`, `ghost`, `link`, or a
		 * category color (`blue`, `green`, `sky`, `teal`, `purple`, `red`, `pink`, `yellow`, `amber`), which isn't a status.
		 * @default "default"
		 */
		variant?: BadgeVariantProps["variant"];
		/**
		 * The height: `xxs` 21px, `xs` 24px, `sm` 32px, `md` 36px (default), `lg` 40px. `xs-alt` is deprecated: use `xs`,
		 * the same size.
		 * @default "md"
		 */
		size?: BadgeVariantProps["size"];
		asChild?: boolean;
		/** A number after the label, as "Label · 6", in the label's style. Shown whenever it's set, 0 included. */
		count?: number;
	};

/**
 * The badge's content in order: a leading icon, the label, the count, then a trailing icon. An element (not text) at
 * either end of several children is an icon; CSS can't tell, since `:first-child` ignores the label's text node.
 */
function arrangeContent(content: React.ReactNode, count: number | undefined) {
	const items = React.Children.toArray(content);
	const leadingIcon = items.length > 1 && React.isValidElement(items[0]);
	const trailingIcon = items.length > 1 && React.isValidElement(items[items.length - 1]) ? items[items.length - 1] : null;
	const countElement =
		count !== undefined ? (
			<span key='badge-count' data-slot='badge-count' className='inline-flex items-center gap-[3px] tabular-nums'>
				<span aria-hidden='true'>·</span>
				{count}
			</span>
		) : null;
	return {
		leadingIcon,
		content: trailingIcon ? [...items.slice(0, -1), countElement, trailingIcon] : [...items, countElement],
	};
}

/**
 * A small label for a status, count or category. Use `asChild` with a link to make it clickable. An icon must be the
 * first child (leading) or the last (trailing), and the label plain text: with two or more children, Badge treats the
 * first and last elements as icons, giving a leading one its tighter padding and putting the count before a trailing
 * one. An icon anywhere else gets no icon spacing, and a label wrapped in an element first or last is laid out as an
 * icon. `count` adds "· n" after the label, before a trailing icon.
 *
 * For a bare number on a control (a tab, a nav item, a button), use Counter. For a patient's flag that opens its details,
 * use TagsPopover; for a filter that toggles, FilterBarChip.
 *
 * Figma: [intercept.ds › badge](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1014-50)
 */
function Badge({ className, variant = "default", size = "md", asChild = false, count, children, ...props }: BadgeProps) {
	// With `asChild` the content is the child's (e.g. a link's), so the count and icons are arranged inside it.
	const child = asChild && React.isValidElement<{ children?: React.ReactNode }>(children) ? children : null;
	const { leadingIcon, content } = arrangeContent(child ? child.props.children : children, count);

	return (
		<Slot
			data-slot='badge'
			data-variant={variant}
			data-size={size}
			data-icon-start={leadingIcon ? "" : undefined}
			className={cn(badgeVariants({ variant, size, className }))}
			{...props}
		>
			{child ? React.cloneElement(child, undefined, content) : <span>{content}</span>}
		</Slot>
	);
}

export { Badge, badgeVariants, type BadgeProps };
