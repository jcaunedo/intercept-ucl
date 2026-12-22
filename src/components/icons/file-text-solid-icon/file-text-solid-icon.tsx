import * as React from "react";

/**
 * Solid document icon: the Active-state counterpart of lucide's `file-text` in a SidebarMenuButton, the Marketplace's
 * Contracts & billing item. The page, its folded corner apart from it, and the text lines cut out. Fills with
 * `currentColor`, so it takes the item's color.
 *
 * Figma: [intercept.ds › file-text-solid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1915-3)
 */
function FileTextSolidIcon(props: React.SVGProps<SVGSVGElement>) {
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
				d="M13 6C13 7.6569 14.3431 9 16 9H21V20C21 21.6569 19.6569 23 18 23H6C4.3431 23 3 21.6569 3 20V4C3 2.3431 4.3431 1 6 1H13V6ZM8 16C7.4477 16 7 16.4477 7 17C7 17.5523 7.4477 18 8 18H16C16.5523 18 17 17.5523 17 17C17 16.4477 16.5523 16 16 16H8ZM8 12C7.4477 12 7 12.4477 7 13C7 13.5523 7.4477 14 8 14H16C16.5523 14 17 13.5523 17 13C17 12.4477 16.5523 12 16 12H8ZM8 8C7.4477 8 7 8.4477 7 9C7 9.5523 7.4477 10 8 10H10C10.5523 10 11 9.5523 11 9C11 8.4477 10.5523 8 10 8H8Z"
			/>
			<path d="M15 1C15.2652 1 15.5196 1.1054 15.7071 1.2929L20.7071 6.2929C20.8946 6.4804 21 6.7348 21 7H17C15.8954 7 15 6.1046 15 5V1Z" />
		</svg>
	);
}

export { FileTextSolidIcon };
