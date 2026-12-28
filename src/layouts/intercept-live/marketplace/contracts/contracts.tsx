import type { InterceptLivePage } from "../../intercept-live";
import { Monitoring, type MonitoringProps } from "../../monitoring/monitoring";
import type { ContractsPanelProps } from "./contracts-panel";

type ContractsProps = Omit<MonitoringProps, "serviceAgreements" | "defaultPage"> & {
	/** Each hospital's service agreement (the layout's `hospitals` name them; its `marketplaceRequests` say what's to process). */
	serviceAgreements: Omit<ContractsPanelProps, "hospitals" | "requests">;
	/** The page shown first: Contracts & billing by default, in the Marketplace workspace. */
	defaultPage?: InterceptLivePage;
};

/**
 * Marketplace › Contracts & billing in Intercept Live (PRD Marketplace MKT-045), Intercept oversight's side: every
 * hospital's service agreement, read only and with no amounts, opened on the Contracts & billing page of the app's
 * shell. It's the Monitoring layout with Contracts & billing first, so the Sidebar is the Marketplace workspace's.
 */
function Contracts({ defaultPage = "Contracts & billing", ...props }: ContractsProps) {
	return <Monitoring {...props} defaultPage={defaultPage} />;
}

export { Contracts, type ContractsProps };
