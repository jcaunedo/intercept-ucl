import * as React from "react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";

/**
 * A term on a label or a column heading whose meaning shows in a tooltip on hover or keyboard focus, on a dotted
 * underline, as LabResultsTable's Corrected. `lines` is a short sentence each. The meaning is the term's description, read
 * when it takes focus: inside a heading's name it would be read again with every cell of the column.
 */
function TermTooltip({ children, lines }: { children: React.ReactNode; lines: readonly string[] }) {
	return (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger asChild>
					<span
						tabIndex={0}
						className='rounded-sm underline decoration-border-defined decoration-dotted underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring'
					>
						{children}
					</span>
				</TooltipTrigger>
				<TooltipContent side='top' arrow className='flex max-w-md flex-col gap-0.5'>
					{lines.map((line) => (
						<span key={line}>{line}</span>
					))}
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
}

export { TermTooltip };
