import * as React from "react";
import { LoaderCircleIcon, VideoOffIcon } from "lucide-react";
import { motion } from "motion/react";

import { fadeVariants, liveDotVariants, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

// The parts every call in Intercept Live shares: the bedside's video consult (`alert-panel/alert-panel.tsx`) and the
// team's huddle (`huddle/huddle-call.tsx`), so both look and behave the same.

/** A call's time on, "4:07". */
function formatElapsed(seconds: number) {
	const minutes = Math.floor(seconds / 60);
	return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

/** The call's Live dot (MOTION.md Live): it breathes while the call is on, still under reduced motion. */
function LiveDot() {
	const { prefersReducedMotion } = useMotionPreference();
	return (
		<motion.span
			aria-hidden='true'
			variants={liveDotVariants}
			animate={prefersReducedMotion ? undefined : "live"}
			className='size-2 rounded-full bg-(--destructive-400)'
		/>
	);
}

/**
 * The clinician's own camera, as the bedside sees them (Nov 5, 2026, user's call: "Active computer's camera"): the
 * computer's camera, mirrored, in a small picture in the call's top right, 12px from its edges, fading in. It turns the
 * camera on as it mounts and off again (the device's light too) as it leaves: the clinician turns their camera off (the
 * box goes), the call goes audio only or ends. With no camera or no permission the box says so; the call goes on. A
 * huddle places it with `className`.
 */
function SelfView({ className }: { className?: string }) {
	const video = React.useRef<HTMLVideoElement>(null);
	const [status, setStatus] = React.useState<"starting" | "on" | "unavailable">("starting");
	React.useEffect(() => {
		if (!navigator.mediaDevices?.getUserMedia) {
			setStatus("unavailable");
			return;
		}
		const element = video.current;
		let stream: MediaStream | null = null;
		let cancelled = false;
		navigator.mediaDevices
			.getUserMedia({ video: { width: { ideal: 320 }, height: { ideal: 240 }, facingMode: "user" }, audio: false })
			.then((started) => {
				if (cancelled) {
					started.getTracks().forEach((track) => track.stop());
					return;
				}
				stream = started;
				if (element) element.srcObject = started;
				setStatus("on");
			})
			.catch(() => {
				if (!cancelled) setStatus("unavailable");
			});
		return () => {
			cancelled = true;
			stream?.getTracks().forEach((track) => track.stop());
			if (element) element.srcObject = null;
		};
	}, []);
	const showing = status === "on";
	return (
		<motion.div
			variants={fadeVariants}
			initial='initial'
			animate='animate'
			exit='exit'
			role='img'
			aria-label={status === "unavailable" ? "Your camera isn't available" : "Your camera"}
			// A quarter of the call's width, 3:2, on the call's dark overlay until the picture comes.
			className={cn(
				"absolute top-3 right-3 aspect-[3/2] w-1/4 overflow-hidden rounded-lg border-2 border-(--white) bg-(--gray-950)/70",
				className,
			)}
		>
			<video
				ref={video}
				autoPlay
				muted
				playsInline
				className={cn("size-full -scale-x-100 object-cover", !showing && "invisible")}
			/>
			{showing ? null : (
				<span className='absolute inset-0 flex items-center justify-center text-(--gray-200)'>
					{status === "unavailable" ? (
						<VideoOffIcon aria-hidden='true' className='size-4' />
					) : (
						<LoaderCircleIcon aria-hidden='true' className='size-4 animate-spin motion-reduce:animate-none' />
					)}
				</span>
			)}
		</motion.div>
	);
}

export { LiveDot, SelfView, formatElapsed };
