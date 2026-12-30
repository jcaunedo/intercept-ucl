import * as React from "react";

/**
 * Solid plug icon: the Active-state counterpart of lucide's `plug` in a SidebarMenuButton. A hospital's Integrations
 * item. The plug's body filled, its pins and cord at the outline's weight. Fills with `currentColor`, so it takes the
 * item's color.
 *
 * Figma: [intercept.ds › plug-solid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1934-201)
 */
function PlugSolidIcon(props: React.SVGProps<SVGSVGElement>) {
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
			<path d="M15 1C15.5523 1 16 1.44772 16 2V7H17C17.5304 7 18.039 7.21087 18.4141 7.58594C18.7891 7.96101 19 8.46957 19 9V13C19 14.3261 18.4728 15.5975 17.5352 16.5352C16.5975 17.4728 15.3261 18 14 18H13V22C13 22.5523 12.5523 23 12 23C11.4477 23 11 22.5523 11 22V18H10C8.67392 18 7.40253 17.4728 6.46484 16.5352C5.52716 15.5975 5 14.3261 5 13V9C5 8.46957 5.21087 7.96101 5.58594 7.58594C5.96101 7.21087 6.46957 7 7 7H8V2C8 1.44772 8.44772 1 9 1C9.55228 1 10 1.44772 10 2V7H14V2C14 1.44772 14.4477 1 15 1Z" />
		</svg>
	);
}

export { PlugSolidIcon };
