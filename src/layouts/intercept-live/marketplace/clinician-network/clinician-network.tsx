import type { InterceptLivePage } from "../../intercept-live";
import { Monitoring, type MonitoringProps } from "../../monitoring/monitoring";
import type { ClinicianNetworkPanelProps } from "./clinician-network-panel";

type ClinicianNetworkProps = Omit<MonitoringProps, "clinicianNetwork" | "defaultPage"> & {
	/** Every independent clinician in the Marketplace (the layout's `hospitals` name where they're privileged). */
	clinicianNetwork: Omit<ClinicianNetworkPanelProps, "hospitals">;
	/** The page shown first: Clinician network by default, in the Marketplace workspace. */
	defaultPage?: InterceptLivePage;
};

/**
 * Marketplace › Clinician network in Intercept Live (PRD Marketplace MKT-041), Intercept oversight's side: every
 * independent clinician, as a table or cards, opened on the Clinician network page of the app's shell. It's the
 * Monitoring layout with Clinician network first, so the Sidebar is the Marketplace workspace's.
 */
function ClinicianNetwork({ defaultPage = "Clinician network", ...props }: ClinicianNetworkProps) {
	return <Monitoring {...props} defaultPage={defaultPage} />;
}

export { ClinicianNetwork, type ClinicianNetworkProps };
