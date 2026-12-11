import * as React from "react";
import { GitBranchIcon } from "lucide-react";

import { cn } from "@/lib/utils";

// One icon for every source reference (DESIGN.md "Every source reference carries the source icon"). The icon is
// decorative: the words name the source.

type SourceLabelProps = React.ComponentProps<"span">;

/**
 * Where data comes from ("Epic · 5 min ago", "From 12 sources", "Sources: Monitor · Lab"): the source icon, then the
 * words. Every line that names a source should use it, so the icon is the same everywhere. It takes its size and color
 * from the line it sits in, so put it inside a `<p>` or a `<span>` that sets them. When the words wrap, the icon stays
 * centered on the first line. OverviewCardSource is a card's source line built on it.
 *
 * Figma: none yet; intercept.ds draws the icon (`git-branch`) inside each source line, not as a component.
 */
function SourceLabel({ className, children, ...props }: SourceLabelProps) {
	return (
		<span data-slot='source-label' className={cn("inline-flex items-start gap-1", className)} {...props}>
			<span className='flex h-[1lh] shrink-0 items-center'>
				<GitBranchIcon aria-hidden='true' className='size-3' />
			</span>
			<span>{children}</span>
		</span>
	);
}

export { SourceLabel, type SourceLabelProps };
