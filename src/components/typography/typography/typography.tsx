import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Intercept's typography spec. This comment, the Storybook pages "Typography/Typography" (`typography.mdx`) and
 * "Foundations/Typography" are the full record; change all three with any type token (DESIGN.md "Typography specs
 * live in three places"). Values live in `theme.css`.
 *
 * Fonts: Figtree for all interface text, Roboto Mono (`font-mono`) for code. Sizes up to `xl` use `font-sans` and
 * `2xl` and up use `font-display`. Both are Figtree today. No letter spacing at any size.
 *
 * Sizes (`size`, the `--text-*` tokens). Font size / line height in px:
 *
 * | `size` | Font size / line height |
 * | ------ | ----------------------- |
 * | `xs`   | 12 / 18                 |
 * | `sm`   | 14 / 20                 |
 * | `base` | 16 / 24                 |
 * | `lg`   | 18 / 28                 |
 * | `xl`   | 20 / 30                 |
 * | `2xl`  | 24 / 32                 |
 * | `3xl`  | 30 / 36                 |
 * | `4xl`  | 36 / 54                 |
 * | `5xl`  | 48 / 64                 |
 * | `6xl`  | 64 / 96                 |
 * | `7xl`  | 80 / 120                |
 *
 * Weights (`weight`): Tailwind's defaults.
 *
 * | `weight`   | Utility         | Value |
 * | ---------- | --------------- | ----- |
 * | `regular`  | `font-normal`   | 400   |
 * | `medium`   | `font-medium`   | 500   |
 * | `semibold` | `font-semibold` | 600   |
 * | `bold`     | `font-bold`     | 700   |
 * | `black`    | `font-black`    | 900   |
 *
 * Headings (`typographyHeadings`, below): `h1` 2xl semibold, `h2` xl semibold, `h3` lg semibold, `h4` base semibold.
 * Page title: `as="h1" size="3xl"` (3xl semibold).
 *
 * Color is never part of Typography: pass a text token in `className` (`text-foreground-subtle`).
 *
 * Figma: [archielabs.ds › text styles](https://www.figma.com/design/w8YHn6HqwgvKEyFOYkDFmW/archielabs.ds)
 */
const typographyVariants = cva("", {
	variants: {
		size: {
			xs: "font-sans text-xs",
			sm: "font-sans text-sm",
			base: "font-sans text-base",
			lg: "font-sans text-lg",
			xl: "font-sans text-xl",
			"2xl": "font-display text-2xl",
			"3xl": "font-display text-3xl",
			"4xl": "font-display text-4xl",
			"5xl": "font-display text-5xl",
			"6xl": "font-display text-6xl",
			"7xl": "font-display text-7xl",
		},
		weight: {
			regular: "font-normal",
			medium: "font-medium",
			semibold: "font-semibold",
			bold: "font-bold",
			black: "font-black",
		},
	},
	defaultVariants: {
		size: "base",
		weight: "regular",
	},
});

type TypographySize = NonNullable<VariantProps<typeof typographyVariants>["size"]>;
type TypographyWeight = NonNullable<VariantProps<typeof typographyVariants>["weight"]>;

/**
 * Heading defaults for `as="h1"`–`"h4"`. Page titles are one size up: write `as="h1" size="3xl"`. See DESIGN.md
 * "Heading element → Typography pairing".
 */
const typographyHeadings = {
	h1: { size: "2xl", weight: "semibold" },
	h2: { size: "xl", weight: "semibold" },
	h3: { size: "lg", weight: "semibold" },
	h4: { size: "base", weight: "semibold" },
} as const satisfies Record<string, { size: TypographySize; weight: TypographyWeight }>;

type TypographyHeading = keyof typeof typographyHeadings;

type TypographyProps = React.HTMLAttributes<HTMLElement> &
	VariantProps<typeof typographyVariants> & {
		/** Element to render, `p` by default. `h1`–`h4` also default `size` and `weight` to `typographyHeadings`. */
		as?: React.ElementType;
		ref?: React.Ref<HTMLElement>;
	};

/**
 * For a page's own text, the headings, paragraphs and labels no component writes, in Intercept's type scale. `as` must
 * be the element the text means (a heading at its level in the page's outline, `p`, `span`), never one picked for its
 * look: `size` and `weight` set the look, and can differ from the element's defaults.
 */
function Typography({ className, size, weight, as, ...props }: TypographyProps) {
	const Component = as ?? "p";
	const heading =
		typeof Component === "string" && Component in typographyHeadings
			? typographyHeadings[Component as TypographyHeading]
			: undefined;
	const resolvedSize = size ?? heading?.size ?? "base";
	const resolvedWeight = weight ?? heading?.weight ?? "regular";

	return (
		<Component
			data-slot='typography'
			data-size={resolvedSize}
			data-weight={resolvedWeight}
			className={cn(typographyVariants({ size: resolvedSize, weight: resolvedWeight }), className)}
			{...props}
		/>
	);
}

export {
	Typography,
	typographyHeadings,
	typographyVariants,
	type TypographyHeading,
	type TypographyProps,
	type TypographySize,
	type TypographyWeight,
};
