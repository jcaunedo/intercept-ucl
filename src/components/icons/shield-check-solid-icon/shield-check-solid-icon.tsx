import * as React from "react";

/**
 * Solid shield with a check icon: the Active-state counterpart of lucide's `shield-check` in a SidebarMenuButton. The
 * Compliance item, in Intercept's Administration and a hospital's. The shield filled, the check cut out. Fills with
 * `currentColor`, so it takes the item's color.
 *
 * Figma: [intercept.ds › shield-check-solid](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1934-165)
 */
function ShieldCheckSolidIcon(props: React.SVGProps<SVGSVGElement>) {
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
				d="M12 0.999542C12.5168 0.999542 13.0163 1.18437 13.4092 1.52005L13.418 1.52689C15.0575 2.96029 17.3229 3.99954 19 3.99954C19.5303 3.99954 20.039 4.21055 20.4141 4.58548C20.789 4.96045 20.9999 5.46927 21 5.99954V12.9995C21 15.7637 20.021 17.8888 18.4463 19.5044C16.8988 21.0921 14.8204 22.1442 12.6689 22.8941L12.6611 22.897C12.233 23.0421 11.7688 23.0369 11.3438 22.8843C11.3379 22.8823 11.3321 22.8805 11.3262 22.8784C11.3246 22.8779 11.3228 22.878 11.3213 22.8775C9.17204 22.133 7.09956 21.0847 5.55566 19.5034C3.97919 17.8888 3 15.7635 3 12.9995V5.99954C3.00012 5.46927 3.21097 4.96045 3.58594 4.58548C3.96099 4.21055 4.46967 3.99954 5 3.99954C6.67637 3.99954 8.95154 2.95121 10.582 1.52689L10.5908 1.52005C10.9837 1.18437 11.4832 0.999542 12 0.999542ZM15.707 9.29251C15.3166 8.90222 14.6835 8.90227 14.293 9.29251L11 12.5855L9.70703 11.2925C9.31657 10.9022 8.68346 10.9023 8.29297 11.2925C7.9025 11.683 7.9026 12.316 8.29297 12.7066L10.293 14.7066C10.6835 15.0971 11.3165 15.0971 11.707 14.7066L15.707 10.7066C16.0973 10.316 16.0975 9.68296 15.707 9.29251Z"
			/>
		</svg>
	);
}

export { ShieldCheckSolidIcon };
