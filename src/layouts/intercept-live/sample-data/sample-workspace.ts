import samplePhoto1 from "@/components/data-display/avatar/images/sample-photo-1.png";
import samplePhoto2 from "@/components/data-display/avatar/images/sample-photo-2.png";
import samplePhoto3 from "@/components/data-display/avatar/images/sample-photo-3.png";
import type { AccountMenuShift } from "@/components/navigation/account-menu";
import type { AppHeaderUser } from "@/components/navigation/app-header";

import type { TeamOnShiftPerson } from "../intercept-live";
import type { PanelHospital } from "../shared/patient-panel";

// Synthetic data (PRD PC-180) shared by every Intercept Live screen: the user's hospitals, the user and their team.

// Each hospital's record system (`ehr`) is the Demo Use Cases' site table, so the census reads from four systems at once
// (Scenario 5, step 1): a badge on every card says which.
// All five are in western Nebraska, on Mountain Time.
const nebraska = { state: "Nebraska", timeZone: "America/Denver" };

// Each one's contact for its Marketplace shifts (PRD Marketplace MKT-034), in fiction's 555-01xx range.
const sampleHospitals: PanelHospital[] = [
	// The hub (Demo Use Cases: "Regional West, Scottsbluff: hub; tele-critical-care command center", on Epic): its own ICU
	// is on the console too. Added Nov 17, 2026 (user's call) for Scenario 5, so the census has five sites and four EHRs.
	{
		id: "regional-west",
		name: "Regional West",
		ehr: "Epic",
		...nebraska,
		contact: { name: "Staffing office", phone: "(308) 555-0154", email: "staffing@regionalwest.example" },
	},
	// A critical access hospital about 40 miles from the hub, with no ICU: one RN on the inpatient side at night, an APP
	// on call from home, the hub's tele-RN and intensivist covering remotely (Demo Use Cases, Scenario 4). Five patients
	// on Med-Surg, a swing bed, observation and the ED (Nov 6, 2026, user's call). Was Harbor Point General until Nov 6,
	// 2026 (user's call); its ICU patients moved to Sidney.
	{
		id: "bridgeport",
		name: "Bridgeport Valley",
		ehr: "TruBridge",
		...nebraska,
		contact: { name: "Staffing office", phone: "(308) 555-0153", email: "staffing@bridgeportvalley.example" },
	},
	// A critical access hospital: an ED with an ED physician and two nurses at night, a small med-surg floor under
	// tele-ICU coverage (Demo Use Cases, Scenario 2). Was Mercy West Hospital until Nov 4, 2026 (user's call).
	{
		id: "alliance",
		name: "Alliance Community",
		ehr: "Cerner",
		...nebraska,
		contact: { name: "Staffing office", phone: "(308) 555-0152", email: "staffing@alliancecommunity.example" },
	},
	// A spoke hospital: an ED that boards patients when the inpatient unit is full, two nurses and a hospitalist APP
	// (Demo Use Cases, Scenario 3). Was CVMC until Nov 6, 2026 (user's call).
	{
		id: "sidney",
		name: "Sidney Regional",
		ehr: "Meditech",
		...nebraska,
		contact: { name: "Nancy Hollis", role: "Client Administrator", phone: "(308) 555-0150", email: "nancy.hollis@sidneyregional.example" },
		// The one whose policy approves each booking (PRD Marketplace MKT-035): at the others a clinician books at once.
		approvesBookings: true,
	},
	// A 25-bed critical access hospital: one RN on the floor at night, the family physician on call from home (Demo Use
	// Cases, Scenario 1).
	{
		id: "chadron",
		name: "Chadron Memorial",
		ehr: "Meditech",
		...nebraska,
		contact: { name: "Staffing office", phone: "(308) 555-0151", email: "staffing@chadronmemorial.example" },
	},
];

const sampleUser: AppHeaderUser = {
	name: "Joanna Smith",
	initials: "JS",
	src: samplePhoto3,
	tone: 1,
	role: "Intensivist",
	// Shown until the countdown (sampleShiftEndsAt) takes over on the first client render.
	shiftEnds: "Shift ends at 8:00 PM",
};

// The hub's APP, for Prototype › View as James Turner: an order that needs supervision waits for Joanna Smith's
// co-signature (PRD Patient details — Orders PDR-062).
const sampleAppUser: AppHeaderUser = {
	name: "James Turner",
	initials: "JT",
	src: samplePhoto1,
	tone: 6,
	role: "Advanced Practice Provider (APP)",
	shiftEnds: "Shift ends at 8:00 PM",
};

// The user's day shift ends at 8:00 PM: today's, or tomorrow's once today's has passed, so the countdown always runs.
const sampleShiftEndsAt = (() => {
	const end = new Date();
	end.setHours(20, 0, 0, 0);
	if (end.getTime() <= Date.now()) end.setDate(end.getDate() + 1);
	return end.toISOString();
})();

// What the user covers this shift, for the account menu's My shift: every hospital, and the hub's call queues.
const sampleShift: Omit<AccountMenuShift, "ends"> = {
	hospitals: sampleHospitals.map((hospital) => hospital.name),
	callQueues: ["Tele-ICU", "Rapid response"],
};

// The hub's clinicians on shift with the user, as the patients' care teams name them (Maria Ruiz on break).
const sampleTeam: TeamOnShiftPerson[] = [
	{ name: "Maria Ruiz", initials: "MR", src: samplePhoto2, tone: 3, role: "Intercept RN", presence: "away" },
	{ name: "James Turner", initials: "JT", src: samplePhoto1, tone: 6, role: "Intercept APP", presence: "online" },
	{ name: "Ava Brooks", initials: "AB", tone: 2, role: "Intercept RN", presence: "online" },
];

export { sampleAppUser, sampleHospitals, sampleShift, sampleShiftEndsAt, sampleTeam, sampleUser };
