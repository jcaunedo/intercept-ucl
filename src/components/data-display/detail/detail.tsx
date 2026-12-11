import * as React from "react";

import { cn } from "@/lib/utils";

type DetailProps = Omit<React.ComponentProps<"div">, "children"> & {
	/** What the value is, "Admitted", "Attending". */
	label: React.ReactNode;
	/** The value. */
	children: React.ReactNode;
};

/**
 * A label over its value, for a record's particulars (an encounter's Admitted, Attending, Unit). It must sit inside a
 * `<dl>`, because it renders a `<dt>` and a `<dd>`; put several in a grid for a block of details.
 *
 * Figma: none yet.
 */
function Detail({ label, className, children, ...props }: DetailProps) {
	return (
		<div data-slot='detail' className={cn("flex flex-col", className)} {...props}>
			<dt className='text-xs text-muted-foreground'>{label}</dt>
			<dd className='text-sm text-foreground'>{children}</dd>
		</div>
	);
}

export { Detail, type DetailProps };
