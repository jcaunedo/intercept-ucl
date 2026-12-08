import * as React from "react";

/**
 * A germ: Intercept's mark for sepsis, wherever the app shows it (Monitoring's Sepsis chip, Patient details' Sepsis tab and
 * its Open in Virtual Sepsis). lucide has no germ; this replaced its `heart-crack` for sepsis. Strokes with `currentColor`
 * at lucide's weight, so it sits among lucide icons and follows its button's color.
 *
 * Figma: [intercept.ds › germ](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1643-300)
 */
function GermIcon(props: React.SVGProps<SVGSVGElement>) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={24}
			height={24}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={2}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			{...props}
		>
			<path d="M11 2L11.925 3.848M13 15H13.01M16 21L15 18.528M19 2L18 3.804M2 19L4.746 17.627M22 16L19.526 13.87M22 5L20.196 6M3 10L5 12M9 16H9.01M9 20V22M9 20C7.92499 20.0006 6.87841 19.6547 6.01548 19.0136C5.15255 18.3725 4.51923 17.4703 4.20943 16.4409C3.89963 15.4115 3.92986 14.3097 4.29562 13.2988C4.66139 12.2879 5.34322 11.4218 6.24 10.829C7.544 9.965 8.82 8.513 9.33 7.035C9.82337 5.60338 10.8398 4.41124 12.1754 3.69773C13.511 2.98422 15.067 2.8021 16.5313 3.18791C17.9956 3.57372 19.2598 4.49892 20.0705 5.77793C20.8811 7.05693 21.1781 8.59514 20.902 10.084C20.3911 12.8679 18.9205 15.3846 16.7459 17.1964C14.5713 19.0081 11.8304 20.0002 9 20ZM17 9C17 10.1046 16.1046 11 15 11C13.8954 11 13 10.1046 13 9C13 7.89543 13.8954 7 15 7C16.1046 7 17 7.89543 17 9Z" />
		</svg>
	);
}

export { GermIcon };
