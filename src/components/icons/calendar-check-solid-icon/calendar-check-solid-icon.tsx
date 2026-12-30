import * as React from "react";

/**
 * Solid calendar with a check icon: the Active-state counterpart of lucide's `calendar-check` in a SidebarMenuButton.
 * A clinician's My bookings and Administration's Coverage. The header filled, as `CalendarSolidIcon`, the check in
 * the open body. Fills with `currentColor`, so it takes the item's color.
 *
 * Figma: [intercept.ds › calendar-check-solid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1933-75)
 */
function CalendarCheckSolidIcon(props: React.SVGProps<SVGSVGElement>) {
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
			<path d="M14.293 12.293C14.6835 11.9024 15.3165 11.9024 15.707 12.293C16.0975 12.6835 16.0975 13.3165 15.707 13.707L11.707 17.707C11.3165 18.0975 10.6835 18.0975 10.293 17.707L8.29297 15.707C7.90244 15.3165 7.90244 14.6835 8.29297 14.293C8.68349 13.9024 9.31651 13.9024 9.70703 14.293L11 15.5859L14.293 12.293Z" />
			<path
				fillRule="evenodd"
				clipRule="evenodd"
				d="M16 1C16.5523 1 17 1.44772 17 2H19C19.7956 2 20.5585 2.3163 21.1211 2.87891C21.6837 3.44152 22 4.20435 22 5V19C22 19.7957 21.6837 20.5585 21.1211 21.1211C20.5585 21.6837 19.7957 22 19 22H5C4.20435 22 3.44152 21.6837 2.87891 21.1211C2.3163 20.5585 2 19.7957 2 19V5C2 4.20435 2.3163 3.44152 2.87891 2.87891C3.44152 2.3163 4.20435 2 5 2H7C7 1.44772 7.44772 1 8 1C8.55228 1 9 1.44772 9 2H15C15 1.44772 15.4477 1 16 1ZM4 19C4 19.2652 4.10543 19.5195 4.29297 19.707C4.48051 19.8946 4.73478 20 5 20H19C19.2652 20 19.5195 19.8946 19.707 19.707C19.8946 19.5195 20 19.2652 20 19V10H4V19Z"
			/>
		</svg>
	);
}

export { CalendarCheckSolidIcon };
