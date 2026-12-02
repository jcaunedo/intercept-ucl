import * as React from "react";

/**
 * A rounded square with two bars on its right side: columns aligned to the right (ColumnsLeftAlignedIcon is its
 * mirror). Fills with `currentColor`.
 *
 * Figma: [intercept.ds › columns-right-aligned](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1779-17506)
 */
function ColumnsRightAlignedIcon(props: React.SVGProps<SVGSVGElement>) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width={24}
			height={24}
			viewBox="0 0 24 24"
			fill="currentColor"
			aria-hidden="true"
			{...props}
		>
			<path d="M20 5C20 4.44771 19.5523 4 19 4H5C4.44772 4 4 4.44772 4 5V19C4 19.5523 4.44771 20 5 20H19C19.5523 20 20 19.5523 20 19V5ZM12 17V7C12 6.44772 12.4477 6 13 6C13.5523 6 14 6.44772 14 7V17C14 17.5523 13.5523 18 13 18C12.4477 18 12 17.5523 12 17ZM16 17V7C16 6.44772 16.4477 6 17 6C17.5523 6 18 6.44772 18 7V17C18 17.5523 17.5523 18 17 18C16.4477 18 16 17.5523 16 17ZM22 19C22 20.6569 20.6569 22 19 22H5C3.34315 22 2 20.6569 2 19V5C2 3.34315 3.34315 2 5 2H19C20.6569 2 22 3.34315 22 5V19Z" />
		</svg>
	);
}

export { ColumnsRightAlignedIcon };
