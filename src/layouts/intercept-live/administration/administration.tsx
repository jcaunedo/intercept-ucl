import type { InterceptLivePage } from "../intercept-live";
import { Monitoring, type MonitoringProps } from "../monitoring/monitoring";
import type { AdministrationData } from "./administration-data";

type AdministrationProps = Omit<MonitoringProps, "administration" | "defaultPage"> & {
	/** The providers, schedule, presence, hospitals, audit trail and agents its six pages show. */
	administration: AdministrationData;
	/** The page shown first: Operations by default, in the Administration workspace. */
	defaultPage?: InterceptLivePage;
};

/**
 * Intercept's Administration in Intercept Live (PRD System Administration): Operations, Coverage, Providers, Hospitals,
 * Compliance and System, opened on Operations in the app's shell. It's the Monitoring layout with Operations first, so
 * the Sidebar is the Administration workspace's. A hospital's own Administration is its workspace's
 * (`hospital-workspace/`).
 */
function Administration({ defaultPage = "Operations", ...props }: AdministrationProps) {
	return <Monitoring {...props} defaultPage={defaultPage} />;
}

export { Administration, type AdministrationProps };
