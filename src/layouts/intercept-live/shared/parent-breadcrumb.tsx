import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/navigation/breadcrumb";

import { usePatientNavigation } from "../patient-navigation";

/** The page's place, for a page opened from another one (Virtual Sepsis under Protocols, PRD Sidebar NAV-044). */
type ParentPage = {
	/** The parent's name, the breadcrumb's first link. */
	label: string;
	/** The page the link opens. */
	page: string;
	/** This page's name. */
	current: string;
};

/** "Protocols › Virtual Sepsis" over a page's heading, 8px from it in the page's 24px column. */
function ParentBreadcrumb({ label, page, current }: ParentPage) {
	const navigation = usePatientNavigation();
	return (
		<Breadcrumb className='-mb-4'>
			<BreadcrumbList>
				<BreadcrumbItem>
					<BreadcrumbLink asChild>
						<button type='button' onClick={() => navigation?.openPage?.(page)}>
							{label}
						</button>
					</BreadcrumbLink>
				</BreadcrumbItem>
				<BreadcrumbSeparator />
				<BreadcrumbItem>
					<BreadcrumbPage>{current}</BreadcrumbPage>
				</BreadcrumbItem>
			</BreadcrumbList>
		</Breadcrumb>
	);
}

export { ParentBreadcrumb, type ParentPage };
