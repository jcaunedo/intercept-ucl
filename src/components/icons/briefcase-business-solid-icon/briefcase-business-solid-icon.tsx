import * as React from "react";

/**
 * Solid briefcase icon: the Active-state counterpart of lucide's `briefcase-business` in a SidebarMenuButton, the
 * Marketplace's Requests item. Fills with `currentColor`, so it takes the item's color.
 *
 * Figma: [intercept.ds › briefcase-business-solid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1911-36)
 */
function BriefcaseBusinessSolidIcon(props: React.SVGProps<SVGSVGElement>) {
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
			<path d="M23 18C23 19.6569 21.6569 21 20 21H4C2.34315 21 1 19.6569 1 18V13.5264C4.19931 15.7718 8.03449 17.0039 12 17.0039C15.9655 17.0039 19.8007 15.7718 23 13.5264V18Z" />
			<path
				fillRule="evenodd"
				clipRule="evenodd"
				d="M14 1C15.6569 1 17 2.34312 17 4V5H20C21.6569 5 23 6.34315 23 8V11.0107C19.9292 13.5781 16.0393 15.0039 12 15.0039C7.96074 15.0039 4.07083 13.5781 1 11.0107V8C1 6.34315 2.34315 5 4 5H7V4C7 2.34312 8.34312 1 10 1H14ZM12 11C11.4477 11 11 11.4477 11 12C11 12.5523 11.4477 13 12 13C12.5523 13 13 12.5523 13 12C13 11.4477 12.5523 11 12 11ZM10 3C9.44769 3 9 3.44768 9 4V5H15V4C15 3.44768 14.5523 3 14 3H10Z"
			/>
		</svg>
	);
}

export { BriefcaseBusinessSolidIcon };
