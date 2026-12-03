import type { CareTeamMember, PatientRecord } from "../patient-details";

// The hospitals' shift change (PRD Care team CTM-030): 7 AM and 7 PM, the next one after now, so the line always reads
// ahead ("Current shift ending at 7 PM").
function nextShiftChange(now = new Date()): string {
	const next = new Date(now);
	next.setMinutes(0, 0, 0);
	next.setHours(now.getHours() < 7 ? 7 : now.getHours() < 19 ? 19 : 31);
	return next.toISOString();
}

// Who comes on at the next shift change, by hospital: the next bedside nurse and attending, offline until they start.
const upcomingByHospital: Record<string, CareTeamMember[]> = {
	"Sidney Regional": [
		{ role: "Bedside nurse", name: "Jenna Walsh", initials: "JW", tone: 6, organization: "Sidney Regional", presence: "offline" },
		{ role: "Attending of record", name: "Mark Ellison", initials: "ME", tone: 2, organization: "Sidney Regional", presence: "offline" },
	],
	"Chadron Memorial": [
		{ role: "Bedside nurse", name: "Carrie Lund", initials: "CL", tone: 10, organization: "Chadron Memorial", presence: "offline" },
		{ role: "Attending of record", name: "Greg Novak", initials: "GN", tone: 7, organization: "Chadron Memorial", presence: "offline" },
	],
	"Alliance Community": [
		{ role: "Bedside nurse", name: "Erin Doyle", initials: "ED", tone: 9, organization: "Alliance Community", presence: "offline" },
		{ role: "Attending of record", name: "Kevin Price", initials: "KP", tone: 5, organization: "Alliance Community", presence: "offline" },
	],
	"Bridgeport Valley": [
		{ role: "Bedside nurse", name: "Molly Benson", initials: "MB", tone: 3, organization: "Bridgeport Valley", presence: "offline" },
		{ role: "Attending of record", name: "Scott Larson", initials: "SL", tone: 8, organization: "Bridgeport Valley", presence: "offline" },
	],
	"Regional West": [
		{ role: "Bedside nurse", name: "Dana Wright", initials: "DW", tone: 1, organization: "Regional West", presence: "offline" },
		{ role: "Attending of record", name: "Eric Lawson", initials: "EL", tone: 4, organization: "Regional West", presence: "offline" },
	],
};

/** The patient's hospital shift: when it ends and who comes on, from the hospital of their care team's staff. */
function sampleCareTeamShift(careTeam?: CareTeamMember[]): PatientRecord["careTeamShift"] {
	const hospital = careTeam?.find((member) => member.organization)?.organization;
	const upcoming = hospital ? upcomingByHospital[hospital] : undefined;
	return upcoming ? { endsAt: nextShiftChange(), upcoming } : undefined;
}

export { sampleCareTeamShift };
