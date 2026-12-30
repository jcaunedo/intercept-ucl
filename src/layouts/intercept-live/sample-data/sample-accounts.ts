import type { SignInAccount } from "../sign-in/sign-in";
import { sampleClinicianViews, sampleShiftHandoff } from "../shift-handoff/sample-data/sample-shift-handoff";
import { sampleShiftEndsAt, sampleUser } from "./sample-workspace";

// Synthetic data (PRD PC-180): who the prototype can sign in as (PRD Sign in SGN-030), each with only their own role's
// workspaces (PRD Roles ROL-020). The emails use `.example`, which no one can own.

const sampleAccounts: SignInAccount[] = [
	{
		id: "joanna-smith",
		user: sampleUser,
		// A super admin too (Dec 29, 2026, user's call): an Intensivist who's also a System Administrator (PRD Roles ROL-040),
		// so the prototype's main user reaches every workspace. Marketplace is Intercept oversight's side, Administration
		// Intercept's; a hospital's and an independent clinician's own apps stay theirs.
		label: "Joanna Smith, Intensivist and super admin",
		workspaces: ["Clinical", "Marketplace", "Administration"],
		superAdmin: true,
		email: "joanna.smith@intercept.example",
		organization: "Intercept",
		shiftEndsAt: sampleShiftEndsAt,
		shiftHandoff: sampleShiftHandoff,
	},
	...sampleClinicianViews,
	{
		// In the network as `garrison` (`sample-specialist-network.ts`): privileged at the five hospitals.
		id: "thomas-garrison",
		user: { name: "Thomas Garrison, MD", initials: "TG", tone: 9, role: "Cardiology specialist", shiftEnds: "" },
		label: "Thomas Garrison, MD",
		email: "thomas.garrison@cardiology.example",
		organization: "Marketplace",
		specialistId: "garrison",
	},
	{
		// Lands on Administration › Operations; the one who posts a coverage gap to the Marketplace (PRD Roles ROL-020, ROL-050).
		id: "ryan-cooper",
		user: { name: "Ryan Cooper", initials: "RC", tone: 7, role: "Operations Lead", shiftEnds: "" },
		label: "Ryan Cooper, Operations Lead",
		email: "ryan.cooper@intercept.example",
		organization: "Intercept",
		workspaces: ["Administration", "Marketplace"],
	},
	{
		id: "nancy-hollis",
		user: { name: "Nancy Hollis", initials: "NH", tone: 5, role: "Client Administrator", shiftEnds: "" },
		label: "Nancy Hollis, Client Administrator",
		email: "nancy.hollis@sidneyregional.example",
		organization: "Sidney Regional",
		workspaces: ["Administration", "Marketplace"],
		hospital: "Sidney Regional",
	},
];

export { sampleAccounts };
