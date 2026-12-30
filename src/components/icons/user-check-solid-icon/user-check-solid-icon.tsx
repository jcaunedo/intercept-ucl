import * as React from "react";

/**
 * Solid person with a check icon: the Active-state counterpart of lucide's `user-check` in a SidebarMenuButton. A
 * hospital's Clinician access item. The person filled, the check at the outline's weight. Fills with `currentColor`,
 * so it takes the item's color.
 *
 * Figma: [intercept.ds › user-check-solid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1934-190)
 */
function UserCheckSolidIcon(props: React.SVGProps<SVGSVGElement>) {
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
			<path d="M12 14C13.3261 14 14.5975 14.5272 15.5352 15.4648C16.4728 16.4025 17 17.6739 17 19V21C17 21.2652 16.8946 21.5195 16.707 21.707C16.5195 21.8946 16.2652 22 16 22H2C1.73478 22 1.48051 21.8946 1.29297 21.707C1.10543 21.5195 1 21.2652 1 21V19C1 17.6739 1.52716 16.4025 2.46484 15.4648C3.40253 14.5272 4.67392 14 6 14H12Z" />
			<path d="M21.293 8.29297C21.6835 7.90244 22.3165 7.90244 22.707 8.29297C23.0975 8.6835 23.0975 9.31653 22.707 9.70703L18.707 13.707C18.3165 14.0975 17.6835 14.0975 17.293 13.707L15.293 11.707C14.9024 11.3165 14.9024 10.6835 15.293 10.293C15.6835 9.90244 16.3165 9.90244 16.707 10.293L18 11.5859L21.293 8.29297Z" />
			<path d="M9 2C10.3261 2 11.5975 2.52716 12.5352 3.46484C13.4728 4.40253 14 5.67392 14 7C14 8.32608 13.4728 9.59747 12.5352 10.5352C11.5975 11.4728 10.3261 12 9 12C7.67392 12 6.40253 11.4728 5.46484 10.5352C4.52716 9.59747 4 8.32608 4 7C4 5.67392 4.52716 4.40253 5.46484 3.46484C6.40253 2.52716 7.67392 2 9 2Z" />
		</svg>
	);
}

export { UserCheckSolidIcon };
