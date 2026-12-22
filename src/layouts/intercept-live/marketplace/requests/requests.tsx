import type { InterceptLivePage } from "../../intercept-live";
import { Monitoring, type MonitoringProps } from "../../monitoring/monitoring";
import type { RequestsPanelProps } from "./requests-panel";

type RequestsProps = Omit<MonitoringProps, "marketplaceRequests" | "defaultPage"> & {
	/** Every hospital's coverage requests and specialist consults (the layout's `hospitals` name them). */
	marketplaceRequests: Omit<RequestsPanelProps, "hospitals">;
	/** The page shown first: Requests by default, in the Marketplace workspace. The account menu switches workspaces. */
	defaultPage?: InterceptLivePage;
};

/**
 * Marketplace › Requests in Intercept Live (PRD Marketplace MKT-040), Intercept oversight's side: every hospital's
 * requests in one table, opened on the Requests page of the app's shell. It's the Monitoring layout with Requests first,
 * so the Sidebar is the Marketplace workspace's and the header and account menu are the app's.
 */
function Requests({ defaultPage = "Requests", ...props }: RequestsProps) {
	return <Monitoring {...props} defaultPage={defaultPage} />;
}

export { Requests, type RequestsProps };
