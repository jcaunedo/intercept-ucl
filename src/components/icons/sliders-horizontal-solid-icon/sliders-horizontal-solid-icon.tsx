import * as React from "react";

/**
 * Solid sliders icon: the Active-state counterpart of lucide's `sliders-horizontal` in a SidebarMenuButton. A
 * hospital's Protocols & alerts item. The outline's sliders at 3px in place of 2, since they have no body to fill.
 * Fills with `currentColor`, so it takes the item's color.
 *
 * Figma: [intercept.ds › sliders-horizontal-solid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1934-219)
 */
function SlidersHorizontalSolidIcon(props: React.SVGProps<SVGSVGElement>) {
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
			<path d="M16 15.5C16.8284 15.5 17.5 16.1716 17.5 17V17.5H21C21.8284 17.5 22.5 18.1716 22.5 19C22.5 19.8284 21.8284 20.5 21 20.5H17.5V21C17.5 21.8284 16.8284 22.5 16 22.5C15.1716 22.5 14.5 21.8284 14.5 21V17C14.5 16.1716 15.1716 15.5 16 15.5Z" />
			<path d="M11 17.5C11.8284 17.5 12.5 18.1716 12.5 19C12.5 19.8284 11.8284 20.5 11 20.5H3C2.17157 20.5 1.5 19.8284 1.5 19C1.5 18.1716 2.17157 17.5 3 17.5H11Z" />
			<path d="M8 8.5C8.82843 8.5 9.5 9.17157 9.5 10V14C9.5 14.8284 8.82843 15.5 8 15.5C7.17157 15.5 6.5 14.8284 6.5 14V13.5H3C2.17157 13.5 1.5 12.8284 1.5 12C1.5 11.1716 2.17157 10.5 3 10.5H6.5V10C6.5 9.17157 7.17157 8.5 8 8.5Z" />
			<path d="M21 10.5C21.8284 10.5 22.5 11.1716 22.5 12C22.5 12.8284 21.8284 13.5 21 13.5H13C12.1716 13.5 11.5 12.8284 11.5 12C11.5 11.1716 12.1716 10.5 13 10.5H21Z" />
			<path d="M14 1.5C14.8284 1.5 15.5 2.17157 15.5 3V3.5H21C21.8284 3.5 22.5 4.17157 22.5 5C22.5 5.82843 21.8284 6.5 21 6.5H15.5V7C15.5 7.82843 14.8284 8.5 14 8.5C13.1716 8.5 12.5 7.82843 12.5 7V3C12.5 2.17157 13.1716 1.5 14 1.5Z" />
			<path d="M9 3.5C9.82843 3.5 10.5 4.17157 10.5 5C10.5 5.82843 9.82843 6.5 9 6.5H3C2.17157 6.5 1.5 5.82843 1.5 5C1.5 4.17157 2.17157 3.5 3 3.5H9Z" />
		</svg>
	);
}

export { SlidersHorizontalSolidIcon };
