import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircleIcon } from "lucide-react";

import { cn } from "@/lib/utils";

// Solid fills darken on hover: the neutral fill to `neutral-hover` (Figma's gray-950; white in dark mode, where the fill
// is light), the others under a 20% black layer, the same blend as Figma's overlay. Disabled, every label is `foreground-subtle`, with no opacity, and every fill
// `disabled`, except a neutral text button's, `neutral-muted` (intercept.ds binds it so; see compoundVariants).

// The brand fill, shared with its deprecated alias (`default`).
const brandVariant =
	"bg-primary text-primary-foreground hover:bg-[color-mix(in_srgb,var(--primary)_80%,black)] disabled:bg-disabled";

// The md sizes, shared with their deprecated aliases (`default`, `icon`) so the two never drift apart: 14px to the
// label's side and 10px to an icon's, leading or trailing, 6px between them (the outline variant's 1px border is inside
// those, see compoundVariants).
const mdSize = "h-9 gap-1.5 rounded-button-md px-3.5 font-semibold has-[>svg]:pl-2.5 has-[>[data-icon=inline-end]]:pr-2.5 has-[>[data-icon=inline-end]:first-child]:pl-3.5";
const iconMdSize = "size-9 rounded-button-md [&_svg:not([class*='size-'])]:size-4.5";

const buttonVariants = cva(
	"inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:text-foreground-subtle [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
	{
		variants: {
			variant: {
				// Solid · Neutral, the default (Nov 2, 2026): a dark fill, darker on hover (`neutral-hover`, Dec 3, 2026). The
				// label is `neutral-foreground`, which turns dark with the fill in dark mode.
				neutral: "bg-neutral text-neutral-foreground hover:bg-neutral-hover disabled:bg-disabled",
				// The brand fill, for the rare action that should carry the brand.
				brand: brandVariant,
				/** @deprecated Use `brand`; the default is now `neutral`. */
				default: brandVariant,
				destructive:
					"bg-destructive text-destructive-foreground hover:bg-[color-mix(in_srgb,var(--destructive)_80%,black)] disabled:bg-disabled",
				// Solid · Success (Nov 4, 2026): accepting something that's waiting, e.g. Answer on an incoming consult call. The
				// label is bound to `neutral-foreground` in intercept.ds (alert-toast Consult request).
				success:
					"bg-success text-neutral-foreground hover:bg-[color-mix(in_srgb,var(--success)_80%,black)] disabled:bg-disabled",
				// The resting border is `border-defined`, a step darker than an input's, on every outline button, icon-only ones
				// included (DESIGN.md "Outline border"). On hover a text button's turns `border-prominent`; icon buttons keep
				// theirs (see compoundVariants).
				outline:
					"border border-border-defined bg-background shadow-xs hover:border-border-prominent hover:bg-accent hover:text-accent-foreground disabled:border-input-disabled disabled:shadow-none",
				// The flat fills: a pale tone, a step darker on hover. A `secondary` text button is a step darker again (see
				// compoundVariants).
				secondary: "bg-neutral-subtle text-neutral hover:bg-neutral-muted disabled:bg-disabled",
				"destructive-secondary":
					"bg-destructive-subtle text-destructive hover:bg-destructive-muted disabled:bg-disabled",
				ghost: "hover:bg-accent hover:text-accent-foreground",
				// The brand color, `foreground` and underlined on hover, with no fill (Dec 16, 2026). It has no padding, so it's
				// flush with its edges (see compoundVariants).
				link: "text-brand underline-offset-4 hover:text-foreground hover:underline",
				// A white, fully round button for floating over a dark surface (e.g. a monitor), so it keeps the same light
				// look in both modes. Usually icon only; round at every size (see compoundVariants).
				circle: "rounded-full bg-(--white) text-(--gray-700) hover:bg-(--gray-100)",
			},
			// The control size scale (SIZE-SCALE.md): xs 24, sm 32, md 36, lg 40, and an icon-only square at each height.
			// UCL names its 36px step `md` where shadcn says `default`. A button with an icon child gets less padding on
			// the icon's side. An icon leads unless it's marked `data-icon='inline-end'` (shadcn's convention; Nov 30, 2026),
			// e.g. a dropdown's chevron after the label: that side gets the icon's inset, and with no leading icon the left
			// keeps the label's padding. CSS can't tell a bare label's text node apart, so the mark is what says "trailing".
			size: {
				// Radii follow archielabs.ds `radius/button/*`: 8px at 24px, 12px from 32px up (`radius/3`).
				xs: "h-6 gap-1 rounded-lg px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
				sm: "h-8 gap-[5px] rounded-button-md px-3 font-semibold has-[>svg]:pl-2 has-[>[data-icon=inline-end]]:pr-2 has-[>[data-icon=inline-end]:first-child]:pl-3",
				md: mdSize,
				// A 16px label at 40px, with more room around a leading icon.
				lg: "h-10 gap-2 rounded-button-md px-4.5 text-base font-semibold has-[>svg]:pl-4 has-[>[data-icon=inline-end]]:pr-4 has-[>[data-icon=inline-end]:first-child]:pl-4.5",
				"icon-xs": "size-6 rounded-lg [&_svg:not([class*='size-'])]:size-3",
				"icon-sm": "size-8 rounded-button-md",
				"icon-md": iconMdSize,
				"icon-lg": "size-10 rounded-button-md [&_svg:not([class*='size-'])]:size-5",
				/** @deprecated Use `md`. */
				default: mdSize,
				/** @deprecated Use `icon-md`. */
				icon: iconMdSize,
			},
			// A spinner in place of the label, with more room around it (see compoundVariants). Not disabled-looking:
			// `Button` swallows the click instead.
			loading: {
				true: "pointer-events-none",
				false: "",
			},
		},
		compoundVariants: [
			// The outline border takes 1px of the padding, so its label and icon land where the other variants' do.
			{ variant: "outline", size: "xs", className: "px-[7px]" },
			{ variant: "outline", size: "sm", className: "px-[11px] has-[>svg]:pl-[7px] has-[>[data-icon=inline-end]]:pr-[7px] has-[>[data-icon=inline-end]:first-child]:pl-[11px]" },
			{ variant: "outline", size: ["md", "default"], className: "px-[13px] has-[>svg]:pl-[9px] has-[>[data-icon=inline-end]]:pr-[9px] has-[>[data-icon=inline-end]:first-child]:pl-[13px]" },
			{ variant: "outline", size: "lg", className: "px-[17px] has-[>svg]:pl-[15px] has-[>[data-icon=inline-end]]:pr-[15px] has-[>[data-icon=inline-end]:first-child]:pl-[17px]" },
			{ variant: "outline", size: ["icon-xs", "icon-sm", "icon-md", "icon-lg", "icon"], className: "hover:border-border-defined" },
			// A link has no padding at any size, so its label or icon lines up with the text around it.
			{ variant: "link", size: ["xs", "sm", "md", "lg", "default"], className: "px-0 has-[>svg]:pl-0 has-[>[data-icon=inline-end]]:pr-0 has-[>[data-icon=inline-end]:first-child]:pl-0" },
			// Loading: the spinner 16px from each side at 24px, 19px at 32px and 28px from 36px up.
			{ loading: true, size: "xs", className: "px-4 has-[>svg]:px-4" },
			{ loading: true, size: "sm", className: "px-[19px] has-[>svg]:px-[19px]" },
			{ loading: true, size: ["md", "default", "lg"], className: "px-7 has-[>svg]:px-7" },
			{ loading: true, variant: "outline", size: "xs", className: "px-[15px] has-[>svg]:px-[15px]" },
			{ loading: true, variant: "outline", size: "sm", className: "px-[18px] has-[>svg]:px-[18px]" },
			{ loading: true, variant: "outline", size: ["md", "default", "lg"], className: "px-[27px] has-[>svg]:px-[27px]" },
			// Disabled, a neutral text button takes `neutral-muted`, a step darker than `disabled` in light mode (the same in
			// dark); its icon-only sizes keep `disabled`, as intercept.ds binds them (Dec 14, 2026).
			{ variant: "neutral", size: ["xs", "sm", "md", "lg", "default"], className: "disabled:bg-neutral-muted" },
			// Flat · Brand text buttons fill with `neutral-muted`, `neutral-defined` on hover; its icon-only sizes keep the paler
			// `neutral-subtle` → `neutral-muted`, as intercept.ds binds them (Dec 14, 2026).
			{ variant: "secondary", size: ["xs", "sm", "md", "lg", "default"], className: "bg-neutral-muted hover:bg-neutral-defined" },
			// The sizes set their own radius; the circle stays round at all of them.
			{ variant: "circle", className: "rounded-full" },
		],
		defaultVariants: {
			variant: "neutral",
			size: "md",
			loading: false,
		},
	},
);

// `variant` and `size` are redeclared to carry their descriptions: a comment on a value inside `buttonVariants` never
// reaches the prop's type, so the deprecated values would read as current ones.
type ButtonVariantProps = VariantProps<typeof buttonVariants>;

type ButtonProps = React.ComponentProps<"button"> &
	Omit<ButtonVariantProps, "variant" | "size"> & {
		/**
		 * The look. Defaults to `neutral`, the dark fill. `default` is deprecated: use `brand`, the brand fill it names.
		 * @default "neutral"
		 */
		variant?: ButtonVariantProps["variant"];
		/**
		 * The height: `xs` 24px, `sm` 32px, `md` 36px (default), `lg` 40px; `icon-xs` … `icon-lg` are the same heights,
		 * square, for an icon alone. `default` and `icon` are deprecated: use `md` and `icon-md`.
		 * @default "md"
		 */
		size?: ButtonVariantProps["size"];
		asChild?: boolean;
	};

/**
 * Triggers an action or event, such as submitting a form or moving to the next step. Neutral (dark) by default.
 * `loading` shows a spinner in place of the label (still read by screen readers) and ignores clicks until it's done.
 *
 * What doesn't combine: an `icon-*` size is for an icon alone, and the button must then have an `aria-label`. With
 * `asChild`, `loading` shows no spinner (the child keeps its content; clicks are still ignored), and `disabled` does
 * nothing on a link, since an `<a>` can't be disabled. `circle` is usually an `icon-*` size. The `default` variant and
 * the `default` and `icon` sizes are deprecated: use `brand`, `md` and `icon-md`.
 *
 * Figma: [intercept.ds › Button](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1018-4405)
 */
function Button({
	className,
	variant = "neutral",
	size = "md",
	asChild = false,
	loading = false,
	children,
	onClick,
	...props
}: ButtonProps) {
	const Component = asChild ? Slot : "button";

	return (
		<Component
			data-slot='button'
			// Deprecated aliases report their current name, so styling hooks only need `brand`, `md` and `icon-md`.
			data-variant={variant === "default" ? "brand" : variant}
			data-size={size === "default" ? "md" : size === "icon" ? "icon-md" : size}
			data-loading={loading || undefined}
			className={cn(buttonVariants({ variant, size, loading, className }))}
			{...props}
			aria-busy={loading || props["aria-busy"]}
			aria-disabled={loading || props["aria-disabled"]}
			// While loading the button keeps its look, so a click or Enter is dropped here rather than by `disabled`.
			onClick={loading ? (event: React.MouseEvent<HTMLButtonElement>) => event.preventDefault() : onClick}
		>
			{loading && !asChild ? (
				<>
					<LoaderCircleIcon aria-hidden='true' className='animate-spin motion-reduce:animate-none' />
					<span className='sr-only'>{children}</span>
				</>
			) : (
				children
			)}
		</Component>
	);
}

export { Button, buttonVariants, type ButtonProps };
