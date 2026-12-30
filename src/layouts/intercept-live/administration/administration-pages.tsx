import type { AdministrationContext } from "./administration-data";
import { CompliancePanel } from "./compliance-panel";
import { CoveragePanel } from "./coverage-panel";
import { HospitalsPanel } from "./hospitals-panel";
import { OperationsPanel } from "./operations-panel";
import { ProvidersPanel } from "./providers-panel";
import { SystemPanel } from "./system-panel";

/** Intercept's Administration pages by their name in the Sidebar, over the same data. */
const administrationPages = (context: AdministrationContext) => ({
	Operations: <OperationsPanel {...context} />,
	Coverage: <CoveragePanel {...context} />,
	Providers: <ProvidersPanel {...context} />,
	Hospitals: <HospitalsPanel platformHospitals={context.platformHospitals} />,
	Compliance: <CompliancePanel {...context} />,
	System: <SystemPanel agents={context.agents} />,
});

export { administrationPages };
