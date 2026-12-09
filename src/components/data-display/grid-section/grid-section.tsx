import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";

import { cn } from "@/lib/utils";

// A 24px band across the grid, on the soft fill (`background-soft`, a step lighter than the header's subtle) with the
// grid's rule under it, its name 12/18 medium and muted, 8px from the edge, as every data grid's cells (Dec 3, 2026). The look only, so a table can put it on a
// `<th>` (no `flex` there, it would leave table-cell layout).
const gridSectionVariants = cva(
	"h-6 border-b border-border bg-background-soft px-2 text-left align-middle text-xs font-medium whitespace-nowrap text-muted-foreground",
);

type GridSectionProps = React.ComponentProps<"div"> & {
	/** Render the band's styles on the child instead (e.g. a table's `<th scope='rowgroup'>`). */
	asChild?: boolean;
};

/**
 * A section's name across a data grid (Chemistry, Hematology; the Timeline's Monitoring, Pump…): a 24px band between
 * the rows it heads. LabResultsTable and TimelineGrid draw it over their groups already; use it yourself only to name a
 * group of rows in a Table of your own. A column's name is a TableHead, never a GridSection, and a hospital's group of
 * patients, with its patient and alert counts, is a HospitalSectionHeader, in a table too. On its own GridSection is a
 * `div`, so in a table it must be used `asChild` on a `<th scope='rowgroup' colSpan>` inside a row.
 *
 * Figma: [intercept.ds › grid-section](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1758-1257)
 */
function GridSection({ className, asChild = false, ...props }: GridSectionProps) {
	const Component = asChild ? Slot : "div";
	return (
		<Component
			data-slot='grid-section'
			className={cn(gridSectionVariants(), !asChild && "flex items-center", className)}
			{...props}
		/>
	);
}

export { GridSection, gridSectionVariants, type GridSectionProps };
