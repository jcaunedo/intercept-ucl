import type { AdministrationData } from "../administration-data";
import { sampleAiAgents } from "./sample-ai-agents";
import { sampleAuditEvents } from "./sample-audit-events";
import { sampleCoverageSlots } from "./sample-coverage-slots";
import { samplePresence, sampleQueues } from "./sample-operations";
import { samplePlatformHospitals } from "./sample-platform-hospitals";
import { sampleProviders } from "./sample-providers";

// Everything Intercept's Administration shows in the prototype (PRD PC-180: synthetic); the hospitals, the Marketplace's
// requests and its clinicians come from the app's other samples.
const sampleAdministration: AdministrationData = {
	providers: sampleProviders,
	slots: sampleCoverageSlots,
	presence: samplePresence,
	queues: sampleQueues,
	platformHospitals: samplePlatformHospitals,
	auditEvents: sampleAuditEvents,
	agents: sampleAiAgents,
};

export { sampleAdministration };
