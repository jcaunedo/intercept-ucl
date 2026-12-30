import type { AuditEvent } from "../administration-data";
import { samplePlatformHospitals } from "./sample-platform-hospitals";

// The audit trail for the prototype (PRD System Administration SYA-071), synthetic, and never a patient's name: a chart
// opened is recorded by its hospital alone. The changes to a hospital's settings come from the settings themselves, so
// the trail and the hospital's page can't disagree.

const HOUR = 60;
const DAY = 24 * HOUR;
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const settingChanges: AuditEvent[] = samplePlatformHospitals.flatMap((hospital) =>
	hospital.settings
		.filter((setting) => setting.changedAt && Date.now() - Date.parse(setting.changedAt) < 30 * DAY * 60_000)
		.map((setting): AuditEvent => ({
			id: `setting-${hospital.id}-${setting.id}`,
			at: setting.changedAt!,
			who: setting.changedBy ?? "Hospital staff",
			role: "Client Administrator",
			action: `Changed ${setting.name.charAt(0).toLowerCase()}${setting.name.slice(1)}`,
			detail: `Now: ${setting.value}`,
			category: "configuration",
			hospitalId: hospital.id,
		})),
);

const sampleAuditEvents: AuditEvent[] = [
	{ id: "a1", at: minutesAgo(18), who: "Joanna Smith", role: "Intensivist", action: "Opened a chart in the hospital’s EHR", category: "access", hospitalId: "sidney" },
	{ id: "a2", at: minutesAgo(36), who: "James Turner", role: "APP", action: "Exported a shift handoff report", detail: "PDF", category: "access" },
	{ id: "a3", at: minutesAgo(52), who: "Sepsis Sniffer", action: "Flagged a patient for sepsis screening", detail: "Waiting for a clinician to confirm or exclude", category: "ai", hospitalId: "regional-west" },
	{ id: "a4", at: minutesAgo(3 * HOUR), who: "Ryan Cooper", role: "Operations Lead", action: "Signed in", category: "access" },
	{ id: "a5", at: minutesAgo(5 * HOUR + 12), who: "Order-Entry Suggestion Agent", action: "A suggested order was declined", detail: "By an intensivist, with a reason", category: "ai", hospitalId: "sidney" },
	{ id: "a6", at: minutesAgo(28 * HOUR), who: "Regional West", role: "Hospital", action: "Cancelled a coverage request", detail: "Covered by the hospital’s own staff", category: "coverage", hospitalId: "regional-west" },
	{ id: "a7", at: minutesAgo(2 * DAY), who: "Ryan Cooper", role: "Operations Lead", action: "Offered an open shift to Margaret Simmons, MD", detail: "Intensivist · ICU", category: "coverage", hospitalId: "bridgeport" },
	{ id: "a8", at: minutesAgo(2 * DAY + 4 * HOUR), who: "Credentialing partner", action: "Verified Joanna Smith’s credentials", detail: "No changes", category: "credentials" },
	{ id: "a9", at: minutesAgo(3 * DAY), who: "Credentialing partner", action: "Reported Todd Barrett’s privileges as expired", detail: "Alliance Community", category: "credentials", hospitalId: "alliance" },
	{ id: "a10", at: minutesAgo(6 * DAY + 2 * HOUR), who: "Credentialing partner", action: "Reported Paul Bishop’s Nebraska license as expiring", category: "credentials" },
	{ id: "a11", at: minutesAgo(8 * DAY), who: "Nancy Hollis", role: "Client Administrator", action: "Removed a user’s access", detail: "Bedside RN who left the hospital", category: "access", hospitalId: "sidney" },
	...settingChanges,
];

export { sampleAuditEvents };
