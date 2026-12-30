import * as React from "react";
import {
	BookOpenTextIcon,
	BriefcaseBusinessIcon,
	ChartColumnIcon,
	FileTextIcon,
	InfoIcon,
	LayoutGridIcon,
	LifeBuoyIcon,
	MenuIcon,
	PlugIcon,
	PlusIcon,
	ShieldCheckIcon,
	SlidersHorizontalIcon,
	UserCheckIcon,
	UsersIcon,
} from "lucide-react";

import { BookOpenTextSolidIcon } from "@/components/icons/book-open-text-solid-icon";
import { BriefcaseBusinessSolidIcon } from "@/components/icons/briefcase-business-solid-icon";
import { ChartColumnSolidIcon } from "@/components/icons/chart-column-solid-icon";
import { FileTextSolidIcon } from "@/components/icons/file-text-solid-icon";
import { LayoutGridSolidIcon } from "@/components/icons/layout-grid-solid-icon";
import { LifeBuoySolidIcon } from "@/components/icons/life-buoy-solid-icon";
import { PlugSolidIcon } from "@/components/icons/plug-solid-icon";
import { ShieldCheckSolidIcon } from "@/components/icons/shield-check-solid-icon";
import { SlidersHorizontalSolidIcon } from "@/components/icons/sliders-horizontal-solid-icon";
import { UserCheckSolidIcon } from "@/components/icons/user-check-solid-icon";
import { UsersSolidIcon } from "@/components/icons/users-solid-icon";
import { EmptyState } from "@/components/feedback/empty-state";
import { AppHeader, type AppHeaderUser } from "@/components/navigation/app-header";
import { Sidebar, type SidebarNavItem } from "@/components/navigation/sidebar";
import { Typography } from "@/components/typography/typography";
import { cn } from "@/lib/utils";

import { CurrentUserProvider } from "../current-user";
import { LocationStateProvider } from "../location-state";
import { ClinicianNetworkPanel, type NetworkClinician } from "../marketplace/clinician-network/clinician-network-panel";
import { ContractsPanel, type ServiceAgreement } from "../marketplace/contracts/contracts-panel";
import { isToApprove, postCoverageRequest, useMarketplaceRequests } from "../marketplace/marketplace-requests";
import { NewCoverageRequestDialog } from "../marketplace/requests/new-coverage-request-dialog";
import { requestDiscipline, type MarketplaceRequest, type RequestsHospital } from "../marketplace/requests/requests-parts";
import { RequestsPanel } from "../marketplace/requests/requests-panel";
import { useOwnAppPage, type OwnAppLocation } from "../own-app-location";
import { WorkspaceNotice, type WorkspaceNoticeContent } from "../shared/workspace-notice";
import { useLayoutSidebar } from "../use-layout-sidebar";

// The hospital's own side of Intercept Live, for its Client Administrator (PRD Roles ROL-020; PRD Sidebar NAV-021 and
// NAV-022): the Marketplace as a hospital requesting coverage (PRD Marketplace §6), and Administration for that hospital,
// whose pages are empty states while Client Administration is deferred. It's an app of its own, apart from the clinician's
// shell, so nothing of a patient or of another hospital can reach it (ROL-030): the Marketplace's pages are Intercept
// oversight's, given this hospital (`ownHospital`), which keep its own data alone.

type HospitalWorkspaceId = "Administration" | "Marketplace";

type HospitalPage = { title: string; description: string };

const pagesOf = (hospital: string) =>
	({
		Overview: {
			title: "Nothing to show yet",
			description: `Coverage, clinician activity and open issues at ${hospital} will appear here.`,
		},
		"Clinician access": {
			title: "No clinicians yet",
			description: "Clinicians who can see your patients, Intercept's and your own, will appear here.",
		},
		Integrations: {
			title: "No integrations yet",
			description: "The systems your hospital connects, and what each one shares, will appear here.",
		},
		"Protocols & alerts": {
			title: "No protocols yet",
			description: "The protocols your hospital runs, and its alert thresholds, will appear here.",
		},
		Compliance: {
			title: "Nothing to review",
			description: "Your hospital's audit trail and compliance reports will appear here.",
		},
		Analytics: { title: "Not shown in this phase", description: "Your hospital's analytics will appear here in a later phase." },
		Requests: {
			title: "No coverage requests",
			description: "Your hospital's requests for shift coverage and specialists will appear here.",
		},
		"Clinician network": {
			title: "No clinicians yet",
			description: "Clinicians who can work at your hospital will appear here, with their credentials.",
		},
		"Contracts & billing": {
			title: "Not shown in this phase",
			description: "Contracts and billing will appear here once the Marketplace launches.",
		},
	}) satisfies Record<string, HospitalPage>;

type HospitalPageName = keyof ReturnType<typeof pagesOf>;

const item = (label: HospitalPageName, icon: SidebarNavItem["icon"], activeIcon?: SidebarNavItem["activeIcon"]): SidebarNavItem => ({
	icon,
	activeIcon,
	label,
	navigateTo: label,
});

const workspaceNav: Record<HospitalWorkspaceId, { description: string; landing: HospitalPageName; groups: SidebarNavItem[][] }> = {
	Administration: {
		description: "Your hospital's settings and access",
		landing: "Overview",
		groups: [
			[
				item("Overview", LayoutGridIcon, LayoutGridSolidIcon),
				item("Clinician access", UserCheckIcon, UserCheckSolidIcon),
				item("Integrations", PlugIcon, PlugSolidIcon),
				item("Protocols & alerts", SlidersHorizontalIcon, SlidersHorizontalSolidIcon),
			],
			[item("Compliance", ShieldCheckIcon, ShieldCheckSolidIcon), item("Analytics", ChartColumnIcon, ChartColumnSolidIcon)],
		],
	},
	Marketplace: {
		description: "Your hospital's coverage requests",
		landing: "Requests",
		groups: [
			[
				item("Requests", BriefcaseBusinessIcon, BriefcaseBusinessSolidIcon),
				item("Clinician network", UsersIcon, UsersSolidIcon),
			],
			[item("Contracts & billing", FileTextIcon, FileTextSolidIcon)],
		],
	},
};

const allPages = Object.values(workspaceNav).flatMap(({ groups }) => groups.flat().map((entry) => entry.label as HospitalPageName));

const workspaceOf = (page: HospitalPageName) =>
	(Object.keys(workspaceNav) as HospitalWorkspaceId[]).find((id) =>
		workspaceNav[id].groups.flat().some((entry) => entry.label === page),
	) ?? "Administration";

/** The Marketplace's data, as Intercept oversight's pages have it: each page keeps this hospital's. */
type HospitalMarketplace = {
	hospitals: RequestsHospital[];
	requests?: MarketplaceRequest[];
	clinicians?: NetworkClinician[];
	agreements?: ServiceAgreement[];
};

type HospitalWorkspaceProps = {
	/** The administrator signed in. */
	user: AppHeaderUser;
	/** Their hospital's name, on every page. */
	hospital: string;
	/** Without it, the Marketplace's pages are empty states and there's no New coverage request. */
	marketplace?: HospitalMarketplace;
	/** Preformatted, e.g. "Wed Oct 21 · 4:54 PM". */
	clock: string;
	theme?: "light" | "dark";
	onToggleTheme?: () => void;
	onSignOut?: () => void;
	/** The Sidebar's Prototype menu, the same as the clinician's (prototype only). */
	prototypeMenu?: React.ReactNode;
	/** The page the address opens on, and where it's kept. */
	location?: OwnAppLocation;
};

const noRequests: MarketplaceRequest[] = [];

/**
 * A hospital administrator's Intercept Live: lands on Administration › Overview; the account menu switches to the
 * Marketplace, where the Sidebar's New coverage request posts a shift to cover, and Requests, Clinician network and
 * Contracts & billing show this hospital's alone.
 */
function HospitalWorkspace({
	user,
	hospital,
	marketplace,
	clock,
	theme,
	onToggleTheme,
	onSignOut,
	prototypeMenu,
	location,
}: HospitalWorkspaceProps) {
	const { sidebarCollapsed, handleSidebarCollapsedChange } = useLayoutSidebar(true);
	const { page, visit, openPage, store, href } = useOwnAppPage(allPages, workspaceNav.Administration.landing, location);
	const workspace = workspaceOf(page);
	const [notice, setNotice] = React.useState<WorkspaceNoticeContent>();
	const [posting, setPosting] = React.useState(false);
	const requests = useMarketplaceRequests(marketplace?.requests ?? noRequests);
	const own = marketplace?.hospitals.find((entry) => entry.name === hospital);
	const goTo = (next: HospitalPageName) => {
		setNotice(undefined);
		openPage(next);
	};
	const newRequest = () => setPosting(true);

	// The clinicians waiting for this hospital's answer (PRD Marketplace MKT-035): said on every page but Requests, which
	// has them first, and a dot on Requests in the Sidebar. Closing the line leaves the dot.
	const toApprove = requests.filter((request) => isToApprove(request)).filter((request) => request.hospitalId === own?.id);
	const [closed, setClosed] = React.useState<string[]>([]);
	const toSay = page === "Requests" ? [] : toApprove.filter(({ id, bookingRequest }) => !closed.includes(`${id} ${bookingRequest.at}`));
	const approvalNotice = ((): WorkspaceNoticeContent | undefined => {
		const [shift] = toSay;
		if (!shift) return undefined;
		if (toSay.length > 1)
			return {
				tone: "info",
				text: `${toSay.length} clinicians are waiting for you to approve their shifts.`,
				action: { label: "See them in Requests", onSelect: () => goTo("Requests") },
			};
		const day = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: shift.timeZone });
		return {
			tone: "info",
			text: `${shift.bookingRequest.clinician.name} requested your ${requestDiscipline(shift)} shift on ${day.format(new Date(shift.start))}.`,
			action: {
				label: "Approve or decline",
				onSelect: () => {
					setNotice(undefined);
					openPage("Requests", { request: shift.id });
				},
			},
		};
	})();

	/** The Marketplace's page, when its data is here; an empty state otherwise. */
	const marketplacePage = () => {
		if (!marketplace || !own) return undefined;
		const { hospitals, clinicians, agreements } = marketplace;
		if (page === "Requests")
			return <RequestsPanel hospitals={hospitals} requests={marketplace.requests ?? noRequests} ownHospital={own} onNewRequest={newRequest} />;
		if (page === "Clinician network" && clinicians)
			return <ClinicianNetworkPanel hospitals={hospitals} clinicians={clinicians} ownHospital={own} />;
		if (page === "Contracts & billing" && agreements)
			return <ContractsPanel hospitals={hospitals} agreements={agreements} requests={marketplace.requests} ownHospital={own} />;
		return undefined;
	};
	const { title, description } = pagesOf(hospital)[page];

	return (
		<LocationStateProvider value={store}>
			{/* What they do is theirs: "By Nancy Hollis" on an offer they send. */}
			<CurrentUserProvider value={user}>
				<div className='flex h-screen bg-background-subtle'>
					<Sidebar
						groups={workspaceNav[workspace].groups.map((group) =>
							group.map((entry) => ({
								...entry,
								href: entry.navigateTo && href?.(entry.navigateTo),
								alert: entry.label === "Requests" && toApprove.length ? "unread" : undefined,
							})),
						)}
						action={workspace === "Marketplace" && own ? { icon: PlusIcon, label: "New coverage request", onClick: newRequest } : undefined}
						footerItems={[
							{ icon: BookOpenTextIcon, activeIcon: BookOpenTextSolidIcon, label: "Documentation" },
							{ icon: LifeBuoyIcon, activeIcon: LifeBuoySolidIcon, label: "Support" },
							...(prototypeMenu ? [{ icon: MenuIcon, label: "Prototype", menu: prototypeMenu }] : []),
						]}
						activeItem={page}
						onNavigate={(navigateTo) => goTo(navigateTo as HospitalPageName)}
						collapsed={sidebarCollapsed}
						onCollapsedChange={handleSidebarCollapsedChange}
						className='h-full'
					/>
					<div
						className={cn(
							"relative flex min-w-0 flex-1 flex-col overflow-hidden bg-background",
							sidebarCollapsed && "rounded-l-2xl shadow-[0_0_26px_0_oklch(0_0_0/16%)]",
						)}
					>
						<AppHeader
							clock={clock}
							team={[]}
							user={{ ...user, caption: workspace }}
							accountMenu={{
								workspaces: (Object.keys(workspaceNav) as HospitalWorkspaceId[]).map((id) => ({
									id,
									label: id,
									description: workspaceNav[id].description,
								})),
								workspace,
								onWorkspaceChange: (id) => goTo(workspaceNav[id as HospitalWorkspaceId].landing),
								onSignOut,
							}}
							theme={theme}
							onToggleTheme={onToggleTheme}
						/>
						<WorkspaceNotice
							notice={approvalNotice}
							onClose={() => setClosed((keys) => [...keys, ...toSay.map(({ id, bookingRequest }) => `${id} ${bookingRequest.at}`)])}
						/>
						<WorkspaceNotice notice={notice} onClose={() => setNotice(undefined)} />
						<div key={visit} className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
							{marketplacePage() ?? (
								<main className='flex flex-1 flex-col p-6'>
									<Typography as='h1' size='2xl' weight='bold'>
										{page}
									</Typography>
									<p className='text-sm text-muted-foreground'>{hospital}</p>
									<div className='flex flex-1 items-center justify-center'>
										<EmptyState icon={<InfoIcon />} title={title} description={description} />
									</div>
								</main>
							)}
						</div>
					</div>
				</div>
				{own ? (
					<NewCoverageRequestDialog
						hospital={own}
						clinicians={marketplace?.clinicians ?? []}
						requests={requests}
						open={posting}
						onOpenChange={setPosting}
						onPost={(request) => {
							postCoverageRequest(request, own.name, user.name);
							setPosting(false);
							// Requests afresh, so the new one is at the top whatever was picked before.
							openPage("Requests");
							const count = request.eligible?.length ?? 0;
							setNotice({
								text: count
									? `Request posted. ${count} eligible ${count === 1 ? "clinician sees" : "clinicians see"} it in Open shifts.`
									: "Request posted. Nobody in the network is eligible for it yet.",
							});
						}}
					/>
				) : null}
			</CurrentUserProvider>
		</LocationStateProvider>
	);
}

export { HospitalWorkspace, type HospitalMarketplace, type HospitalWorkspaceProps };
