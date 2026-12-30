import * as React from "react";
import { CheckIcon, ClockIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { cn } from "@/lib/utils";
import { expandVariants, fadeVariants, useExpandClip, useMotionPreference } from "@/lib/motion";

type WorkspaceNoticeContent = {
	/** "Shift booked at Sidney Regional." */
	text: string;
	/** Where to see it: "View in My bookings". */
	action?: { label: string; onSelect: () => void };
	/** `warning`: something happened to them, not something they did. `info`: something waits for them. */
	tone?: "success" | "warning" | "info";
};

/**
 * What the user just did, in a line under the header, until they close it or go to another page; as a `warning`, what
 * happened to something of theirs (a shift the hospital cancelled); as `info`, what waits for them (a booking to approve). For the specialist's
 * and the hospital's apps, where the Toaster stays hidden: it holds the clinical alerts waiting under them (PRD
 * Marketplace MKT-007).
 */
function WorkspaceNotice({ notice, onClose }: { notice?: WorkspaceNoticeContent; onClose: () => void }) {
	const { prefersReducedMotion } = useMotionPreference();
	const clip = useExpandClip();
	return (
		<div role='status' className='shrink-0'>
			<AnimatePresence initial={false}>
				{notice ? (
					<motion.div
						key='notice'
						{...clip}
						variants={prefersReducedMotion ? fadeVariants : expandVariants}
						initial='initial'
						animate='animate'
						exit='exit'
					>
						<div
							className={cn(
								"flex items-center gap-3 border-b border-border py-2 pr-4 pl-6 text-sm text-foreground",
								notice.tone === "warning" ? "bg-warning-subtle" : notice.tone === "info" ? "bg-info-subtle" : "bg-success-subtle",
							)}
						>
							{notice.tone === "warning" ? (
								<TriangleAlertIcon aria-hidden='true' className='size-4 shrink-0 text-warning' />
							) : notice.tone === "info" ? (
								<ClockIcon aria-hidden='true' className='size-4 shrink-0 text-info' />
							) : (
								<CheckIcon aria-hidden='true' className='size-4 shrink-0 text-success' />
							)}
							<span className='min-w-0'>{notice.text}</span>
							{notice.action ? (
								<Button variant='link' size='sm' className='shrink-0' onClick={notice.action.onSelect}>
									{notice.action.label}
								</Button>
							) : null}
							<Button variant='ghost' size='icon-sm' aria-label='Close message' className='ml-auto' onClick={onClose}>
								<XIcon />
							</Button>
						</div>
					</motion.div>
				) : null}
			</AnimatePresence>
		</div>
	);
}

export { WorkspaceNotice, type WorkspaceNoticeContent };
