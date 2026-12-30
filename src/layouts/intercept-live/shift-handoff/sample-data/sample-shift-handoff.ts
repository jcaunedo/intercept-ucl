import type { AppHeaderUser } from "@/components/navigation/app-header";

import { sampleAppUser, sampleHospitals, sampleShiftEndsAt, sampleUser } from "../../sample-data/sample-workspace";
import type { SignInAccount } from "../../sign-in/sign-in";
import type { ShiftHandoffSource } from "../shift-handoff-data";
import type { HandoffRecipient } from "../shift-handoff-store";

// Synthetic data (PRD PC-180): who comes on after the hub's day shift, and the clinicians the prototype can be seen as.
// Mark Sullivan is Intercept's backup intensivist in Scenario 5 too.

const nightEndsAt = new Date(Date.parse(sampleShiftEndsAt) + 12 * 60 * 60_000).toISOString();

const sampleNextShift: HandoffRecipient[] = [
	{ id: "mark-sullivan", name: "Mark Sullivan", initials: "MS", tone: 4, role: "Intensivist", startsAt: sampleShiftEndsAt },
	{
		id: "nathan-cooper",
		name: "Nathan Cooper",
		initials: "NC",
		tone: 8,
		role: "Advanced Practice Provider (APP)",
		startsAt: sampleShiftEndsAt,
		// No access to Alliance's records yet, so its patients can't go to this clinician (HND-011).
		hospitalIds: sampleHospitals.filter((hospital) => hospital.id !== "alliance").map((hospital) => hospital.id),
	},
	{ id: "erin-sutton", name: "Erin Sutton", initials: "ES", tone: 5, role: "Critical Care RN", startsAt: sampleShiftEndsAt },
];

const sampleShiftHandoff: ShiftHandoffSource = { shiftName: "Day shift", nextShift: sampleNextShift };

/** The night intensivist, who takes over from Joanna Smith. */
const sampleNightUser: AppHeaderUser = {
	name: "Mark Sullivan",
	initials: "MS",
	tone: 4,
	role: "Intensivist",
	shiftEnds: "Shift ends at 8:00 AM",
};

/** The other clinicians the prototype can sign in as: the hub's APP on the same shift, and the night intensivist who takes over. */
const sampleClinicianViews: SignInAccount[] = [
	{
		id: "james-turner",
		user: sampleAppUser,
		label: "James Turner, APP",
		email: "james.turner@intercept.example",
		organization: "Intercept",
	},
	{
		id: "mark-sullivan",
		email: "mark.sullivan@intercept.example",
		organization: "Intercept",
		user: sampleNightUser,
		label: "Mark Sullivan, next shift",
		shiftEndsAt: nightEndsAt,
		// Their own handoff, in the morning, goes back to the day shift.
		shiftHandoff: {
			shiftName: "Night shift",
			nextShift: [
				{
					id: "joanna-smith",
					name: sampleUser.name,
					initials: sampleUser.initials,
					src: sampleUser.src,
					tone: sampleUser.tone,
					role: sampleUser.role ?? "Intensivist",
					startsAt: nightEndsAt,
				},
			],
		},
	},
];

export { sampleClinicianViews, sampleNextShift, sampleNightUser, sampleShiftHandoff };
