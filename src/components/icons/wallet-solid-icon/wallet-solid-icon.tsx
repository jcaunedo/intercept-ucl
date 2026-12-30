import * as React from "react";

/**
 * Solid wallet icon: the Active-state counterpart of lucide's `wallet` in a SidebarMenuButton. A clinician's Earnings
 * item. The body filled, the clasp's opening and the flap's cut out. Fills with `currentColor`, so it takes the
 * item's color.
 *
 * Figma: [intercept.ds › wallet-solid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1933-111)
 */
function WalletSolidIcon(props: React.SVGProps<SVGSVGElement>) {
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
				d="M18 2C18.5304 2 19.039 2.21086 19.4141 2.58594C19.7891 2.96101 20 3.46957 20 4V6C20.5304 6 21.039 6.21087 21.4141 6.58594C21.7891 6.96101 22 7.46957 22 8V11.2695C22.1498 11.3561 22.2896 11.4615 22.4141 11.5859C22.7891 11.961 23 12.4696 23 13V15C23 15.5304 22.7891 16.039 22.4141 16.4141C22.2897 16.5384 22.1496 16.6429 22 16.7295V20C22 20.5304 21.7891 21.039 21.4141 21.4141C21.039 21.7891 20.5304 22 20 22H5C4.20435 22 3.44152 21.6837 2.87891 21.1211C2.3163 20.5585 2 19.7956 2 19V5C2 4.96473 2.00132 4.92984 2.00488 4.89551C2.03131 4.13786 2.341 3.41681 2.87891 2.87891C3.44152 2.3163 4.20435 2 5 2H18ZM18 13C17.7348 13 17.4805 13.1054 17.293 13.293C17.1054 13.4805 17 13.7348 17 14C17 14.2652 17.1054 14.5195 17.293 14.707C17.4805 14.8946 17.7348 15 18 15H20V13H18ZM5 4C4.73478 4 4.4805 4.10543 4.29297 4.29297C4.10543 4.4805 4 4.73478 4 5C4 5.26522 4.10543 5.5195 4.29297 5.70703C4.4805 5.89457 4.73478 6 5 6H18V4H5Z"
			/>
		</svg>
	);
}

export { WalletSolidIcon };
