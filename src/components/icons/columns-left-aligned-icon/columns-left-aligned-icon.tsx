import * as React from "react";

/**
 * A rounded square with two bars on its left side: columns aligned to the left (ColumnsRightAlignedIcon is its
 * mirror). Fills with `currentColor`.
 *
 * Figma: [intercept.ds › columns-left-aligned](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1779-17505)
 */
function ColumnsLeftAlignedIcon(props: React.SVGProps<SVGSVGElement>) {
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
			<path d="M20 5C20 4.44771 19.5523 4 19 4H5C4.44772 4 4 4.44772 4 5V19C4 19.5523 4.44771 20 5 20H19C19.5523 20 20 19.5523 20 19V5ZM6 17V7C6 6.44772 6.44772 6 7 6C7.55228 6 8 6.44772 8 7V17C8 17.5523 7.55228 18 7 18C6.44772 18 6 17.5523 6 17ZM10 17V7C10 6.44772 10.4477 6 11 6C11.5523 6 12 6.44772 12 7V17C12 17.5523 11.5523 18 11 18C10.4477 18 10 17.5523 10 17ZM22 19C22 20.6569 20.6569 22 19 22H5C3.34315 22 2 20.6569 2 19V5C2 3.34315 3.34315 2 5 2H19C20.6569 2 22 3.34315 22 5V19Z" />
		</svg>
	);
}

export { ColumnsLeftAlignedIcon };
