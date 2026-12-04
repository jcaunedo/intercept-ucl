"use client";

import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { CheckIcon, MinusIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type CheckboxProps = React.ComponentProps<typeof CheckboxPrimitive.Root>;

/**
 * A checkbox, for picking one or several items in a list or a form. `checked="indeterminate"` shows the partial state.
 * It must have a name: a Label right after it (the checkbox first, so the label follows its disabled state), or an
 * `aria-label` when no label shows (a table row's checkbox). Focus uses Button's ring and error (`aria-invalid`) uses
 * Input's `destructive` border. For a single setting that turns on or off, use Switch.
 *
 * Keyboard: Space checks and unchecks it. Enter does nothing.
 *
 * Figma: [intercept.ds › Checkbox](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1018-9305)
 */
function Checkbox({ className, ...props }: CheckboxProps) {
	return (
		<CheckboxPrimitive.Root
			data-slot='checkbox'
			className={cn(
				"peer size-4 shrink-0 rounded-sm border border-foreground bg-background shadow-xs transition-[color,background-color,border-color,box-shadow] outline-none",
				"focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
				"aria-invalid:border-destructive",
				"data-[state=checked]:border-neutral data-[state=checked]:bg-neutral data-[state=checked]:text-neutral-foreground",
				"data-[state=indeterminate]:border-neutral data-[state=indeterminate]:bg-neutral data-[state=indeterminate]:text-neutral-foreground",
				// Checked and disabled has no design of its own, so it fades.
				"disabled:cursor-not-allowed disabled:border-muted-foreground disabled:shadow-sm disabled:data-[state=checked]:opacity-50 disabled:data-[state=indeterminate]:opacity-50",
				className,
			)}
			{...props}
		>
			{/* The indicator's own data-state picks the icon, so it works controlled and uncontrolled. */}
			<CheckboxPrimitive.Indicator
				data-slot='checkbox-indicator'
				className='group/indicator grid place-content-center text-current transition-none'
			>
				<CheckIcon className='size-3.5 group-data-[state=indeterminate]/indicator:hidden' />
				<MinusIcon className='hidden size-3.5 group-data-[state=indeterminate]/indicator:block' />
			</CheckboxPrimitive.Indicator>
		</CheckboxPrimitive.Root>
	);
}

export { Checkbox, type CheckboxProps };
