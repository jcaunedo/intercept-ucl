import * as React from "react";

import { cn } from "@/lib/utils";

type NoDataProps = React.ComponentProps<"p">;

/**
 * What a section or card says when it has nothing to show ("No notes yet", "Not in the record"): plain words in place of
 * its content, never an empty box or a zero. Use EmptyState instead for a whole view or panel with nothing in it, where
 * a title, a description and a next step fit.
 *
 * Figma: none yet.
 */
function NoData({ className, ...props }: NoDataProps) {
	return <p data-slot='no-data' className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export { NoData, type NoDataProps };
