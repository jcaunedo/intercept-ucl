import * as React from "react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";

/**
 * A status badge whose meaning shows in a tooltip on hover or keyboard focus (Patients' status, Nov 17, 2026; Requests'
 * statuses, Dec 22, 2026). Screen readers hear the lines with the badge, so they're never only in the tooltip. A click
 * still reaches the row around it (a table row that opens its record). Without lines it's the badge alone; inside a
 * button (a card whose whole surface opens it), pass no lines: a tab stop can't sit inside a button.
 */
// One sentence a line: a wrapped line leaves the box at its full max width, an empty band on the right, while short
// sentences each on their own line let it fit the longest one.
const sentences = (line: string) => line.split(/(?<=\.)\s+/);

function StatusBadgeTooltip({ children, lines }: { children: React.ReactElement; lines?: readonly string[] }) {
	if (!lines?.length) return <span className='inline-flex'>{children}</span>;
	return (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger asChild>
					<span
						tabIndex={0}
						className='inline-flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring'
					>
						{children}
						<span className='sr-only'>. {lines.join(". ")}</span>
					</span>
				</TooltipTrigger>
				<TooltipContent side='top' arrow aria-hidden='true' className='flex max-w-md flex-col gap-0.5'>
					{lines.flatMap(sentences).map((line) => (
						<span key={line}>{line}</span>
					))}
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
}

export { StatusBadgeTooltip };
