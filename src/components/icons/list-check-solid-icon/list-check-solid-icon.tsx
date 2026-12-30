import * as React from "react";

/**
 * Solid checklist icon: the Active-state counterpart of lucide's `list-check` in a SidebarMenuButton. The Protocols
 * item. The outline's lines and check at 3px in place of 2, since a list has no body to fill. Fills with
 * `currentColor`, so it takes the item's color.
 *
 * Figma: [intercept.ds › list-check-solid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1934-82)
 */
function ListCheckSolidIcon(props: React.SVGProps<SVGSVGElement>) {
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
			<path d="M19.9395 14.9395C20.5252 14.3537 21.4748 14.3537 22.0605 14.9395C22.6462 15.5252 22.6463 16.4748 22.0605 17.0605L18.0605 21.0605C17.4748 21.6463 16.5252 21.6462 15.9395 21.0605L13.9395 19.0605C13.3537 18.4748 13.3537 17.5252 13.9395 16.9395C14.5252 16.3537 15.4748 16.3537 16.0605 16.9395L17 17.8789L19.9395 14.9395Z" />
			<path d="M10 17.5C10.8284 17.5 11.5 18.1716 11.5 19C11.5 19.8284 10.8284 20.5 10 20.5H3C2.17157 20.5 1.5 19.8284 1.5 19C1.5 18.1716 2.17157 17.5 3 17.5H10Z" />
			<path d="M16 10.5C16.8284 10.5 17.5 11.1716 17.5 12C17.5 12.8284 16.8284 13.5 16 13.5H3C2.17157 13.5 1.5 12.8284 1.5 12C1.5 11.1716 2.17157 10.5 3 10.5H16Z" />
			<path d="M16 3.5C16.8284 3.5 17.5 4.17157 17.5 5C17.5 5.82843 16.8284 6.5 16 6.5H3C2.17157 6.5 1.5 5.82843 1.5 5C1.5 4.17157 2.17157 3.5 3 3.5H16Z" />
		</svg>
	);
}

export { ListCheckSolidIcon };
