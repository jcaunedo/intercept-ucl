import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const keyboardKeyVariants = cva(
	"inline-flex items-center justify-center border border-border bg-background-subtle font-sans text-xs font-medium text-foreground",
	{
		variants: {
			size: {
				// A key on its own, e.g. the Keyboard shortcuts dialog's list.
				md: "h-6 min-w-6 rounded-md px-1.5",
				// Inside a 12/18 line of text (a hint): as tall as the line, so it doesn't push the lines apart.
				sm: "h-[18px] min-w-[18px] rounded px-1 leading-none",
			},
		},
		defaultVariants: { size: "md" },
	},
);

/**
 * A key on the keyboard, as text: "Shift", "Tab", "Esc". Light fill, a rule around it, 12px medium. The Keyboard
 * shortcuts dialog and the hints that name a key (Lab trends' "Hold Shift…", `size='sm'`) share it, so a key looks the
 * same wherever the app names one.
 */
function KeyboardKey({ className, size = "md", ...props }: React.ComponentProps<"kbd"> & VariantProps<typeof keyboardKeyVariants>) {
	return <kbd data-size={size} className={cn(keyboardKeyVariants({ size, className }))} {...props} />;
}

export { KeyboardKey, keyboardKeyVariants };
