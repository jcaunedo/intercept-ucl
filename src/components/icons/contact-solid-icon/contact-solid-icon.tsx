import * as React from "react";

/**
 * Solid contact card icon: the Active-state counterpart of lucide's `contact` in a SidebarMenuButton.
 * Administration's Providers item. The card filled, the person cut out. Fills with `currentColor`, so it takes the
 * item's color.
 *
 * Figma: [intercept.ds › contact-solid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1934-115)
 */
function ContactSolidIcon(props: React.SVGProps<SVGSVGElement>) {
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
			<path
				fillRule="evenodd"
				clipRule="evenodd"
				d="M16 1C16.5523 1 17 1.44772 17 2H19C19.7957 2 20.5585 2.3163 21.1211 2.87891C21.6837 3.44151 22 4.20435 22 5V19C22 19.7957 21.6837 20.5585 21.1211 21.1211C20.5585 21.6837 19.7957 22 19 22H5C4.20435 22 3.44152 21.6837 2.87891 21.1211C2.3163 20.5585 2 19.7957 2 19V5C2 4.20435 2.3163 3.44152 2.87891 2.87891C3.44152 2.3163 4.20435 2 5 2H7C7 1.44772 7.44772 1 8 1C8.55228 1 9 1.44772 9 2H15C15 1.44772 15.4477 1 16 1ZM10 16C9.20435 16 8.44152 16.3163 7.87891 16.8789C7.3163 17.4415 7 18.2044 7 19V20H17V19C17 18.2044 16.6837 17.4415 16.1211 16.8789C15.5585 16.3163 14.7956 16 14 16H10ZM12 7C11.2044 7 10.4415 7.3163 9.87891 7.87891C9.3163 8.44152 9 9.20435 9 10C9 10.7956 9.3163 11.5585 9.87891 12.1211C10.4415 12.6837 11.2044 13 12 13C12.7956 13 13.5585 12.6837 14.1211 12.1211C14.6837 11.5585 15 10.7956 15 10C15 9.20435 14.6837 8.44152 14.1211 7.87891C13.5585 7.3163 12.7956 7 12 7Z"
			/>
		</svg>
	);
}

export { ContactSolidIcon };
