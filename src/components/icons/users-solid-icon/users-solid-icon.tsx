import * as React from "react";

/**
 * Solid users icon: the Active-state counterpart of lucide's `users` in a SidebarMenuButton, the Marketplace's
 * Clinician network item. Two people, the one behind cut 2px clear of the one in front. Fills with `currentColor`,
 * so it takes the item's color.
 *
 * Figma: [intercept.ds › users-solid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1913-3)
 */
function UsersSolidIcon(props: React.SVGProps<SVGSVGElement>) {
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
			<path d="M14 7C14 9.7614 11.7614 12 9 12C6.2386 12 4 9.7614 4 7C4 4.2386 6.2386 2 9 2C11.7614 2 14 4.2386 14 7Z" />
			<path d="M1 19C1 16.2386 3.2386 14 6 14H12C14.7614 14 17 16.2386 17 19V21C17 21.5523 16.5523 22 16 22H2C1.4477 22 1 21.5523 1 21V19Z" />
			<path d="M15 2C17.7614 2 20 4.2386 20 7C20 9.7614 17.7614 12 15 12C14.6568 12 14.3218 11.9653 13.998 11.8994C15.2359 10.6368 16 8.9079 16 7C16 5.0918 15.2362 3.3623 13.998 2.0996C14.3217 2.0338 14.6569 2 15 2Z" />
			<path d="M18 14C20.7614 14 23 16.2386 23 19V21C23 21.5523 22.5523 22 22 22H18.8262C18.9369 21.6869 19 21.351 19 21V19C19 17.0918 18.2362 15.3623 16.998 14.0996C17.3217 14.0338 17.6569 14 18 14Z" />
		</svg>
	);
}

export { UsersSolidIcon };
