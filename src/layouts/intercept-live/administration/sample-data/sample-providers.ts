import type { RequestAssignee } from "../../marketplace/requests/requests-parts";
import { zonedDate, zonedIso } from "../../marketplace/shift-time";
import { sampleAppUser, sampleHospitals, sampleTeam, sampleUser } from "../../sample-data/sample-workspace";
import type { Discipline, Provider, ProviderCredential } from "../administration-data";

// Intercept's own clinicians (PRD System Administration SYA-050), synthetic: the ones the clinical pages already name
// (Joanna Smith, James Turner, Maria Ruiz, Ava Brooks) and the rest of the hub's roster, with the four people still being
// onboarded. The Marketplace's independent clinicians aren't here: they're the Clinician network's. All five hospitals are
// in Nebraska, so one license reaches them all, and privileges are what differs.

const mountain = "America/Denver";
const DAY = 24 * 60 * 60_000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY).toISOString();

/** The end of the hospital's day before `days` from today, so what expires then is still good for that evening's shift. */
const midnightIn = (days: number) => zonedIso(zonedDate(Date.now(), mountain), "00:00", mountain, days);

const teammate = (name: string) => sampleTeam.find((person) => person.name === name);

const people: { id: string; discipline: Discipline; person: RequestAssignee }[] = [
	{
		id: "joanna-smith",
		discipline: "Intensivist",
		person: { name: "Joanna Smith, MD", role: "Critical Care Physician", initials: "JS", photo: sampleUser.src, tone: 1 },
	},
	{ id: "mark-sullivan", discipline: "Intensivist", person: { name: "Mark Sullivan, MD", role: "Critical Care Physician", initials: "MS", tone: 4 } },
	{ id: "laura-hensley", discipline: "Intensivist", person: { name: "Laura Hensley, MD", role: "Critical Care Physician", initials: "LH", tone: 9 } },
	{ id: "patrick-doyle", discipline: "Intensivist", person: { name: "Patrick Doyle, DO", role: "Critical Care Physician", initials: "PD", tone: 7 } },
	{
		id: "james-turner",
		discipline: "APP",
		person: { name: "James Turner, APP", role: "Advanced Practice Provider", initials: "JT", photo: sampleAppUser.src, tone: 6 },
	},
	{ id: "nathan-cooper", discipline: "APP", person: { name: "Nathan Cooper, APP", role: "Advanced Practice Provider", initials: "NC", tone: 8 } },
	{ id: "monica-fuentes", discipline: "APP", person: { name: "Monica Fuentes, APP", role: "Advanced Practice Provider", initials: "MF", tone: 10 } },
	{ id: "todd-barrett", discipline: "APP", person: { name: "Todd Barrett, APP", role: "Advanced Practice Provider", initials: "TB", tone: 2 } },
	{
		id: "maria-ruiz",
		discipline: "Critical Care RN",
		person: { name: "Maria Ruiz, RN", role: "Critical Care Nurse", initials: "MR", photo: teammate("Maria Ruiz")?.src, tone: 3 },
	},
	{ id: "ava-brooks", discipline: "Critical Care RN", person: { name: "Ava Brooks, RN", role: "Critical Care Nurse", initials: "AB", tone: 2 } },
	{ id: "erin-sutton", discipline: "Critical Care RN", person: { name: "Erin Sutton, RN", role: "Critical Care Nurse", initials: "ES", tone: 5 } },
	{ id: "paul-bishop", discipline: "Critical Care RN", person: { name: "Paul Bishop, RN", role: "Critical Care Nurse", initials: "PB", tone: 7 } },
];

const boards: Record<Discipline, string> = {
	Intensivist: "Critical care medicine",
	APP: "Acute care",
	"Critical Care RN": "Critical care nursing",
};

/** The hospitals a clinician isn't privileged at; everyone else is privileged at all five. */
const withoutPrivileges: Record<string, string[]> = {
	"nathan-cooper": ["alliance"],
	"patrick-doyle": ["chadron"],
	"ava-brooks": ["regional-west"],
};

/** What's due soon or past due, in place of the usual dates. */
const expiries: Record<string, string> = {
	// Paul Bishop's nights after this can't count as covered until the license is renewed.
	"paul-bishop/license": midnightIn(6),
	"laura-hensley/privileges-chadron": midnightIn(24),
	"todd-barrett/privileges-alliance": midnightIn(-3),
	"monica-fuentes/dea": midnightIn(19),
};

/** A working clinician's credentials; the dates are spread by where they are in the roster, so no two read alike. */
function credentialsOf(id: string, discipline: Discipline, index: number): ProviderCredential[] {
	const on = (key: string, days: number) => expiries[`${id}/${key}`] ?? midnightIn(days);
	const verifiedAt = daysAgo(2 + index);
	return [
		{ id: `${id}-license`, kind: "license", name: "Nebraska", expiresOn: on("license", 240 + index * 31), verifiedAt },
		...sampleHospitals
			.filter((hospital) => !withoutPrivileges[id]?.includes(hospital.id))
			.map(
				(hospital, order): ProviderCredential => ({
					id: `${id}-privileges-${hospital.id}`,
					kind: "privileges",
					name: hospital.name,
					hospitalId: hospital.id,
					expiresOn: on(`privileges-${hospital.id}`, 130 + index * 23 + order * 47),
					verifiedAt,
				}),
			),
		{ id: `${id}-board`, kind: "board", name: boards[discipline], expiresOn: on("board", 720 + index * 53), verifiedAt },
		// Nurses don't prescribe, so they have no DEA registration.
		...(discipline === "Critical Care RN"
			? []
			: [{ id: `${id}-dea`, kind: "dea" as const, name: "", expiresOn: on("dea", 410 + index * 29), verifiedAt }]),
		{ id: `${id}-acls`, kind: "training", name: "Advanced Cardiovascular Life Support (ACLS)", expiresOn: on("training", 310 + index * 17), verifiedAt },
	];
}

// Not working yet: what's verified so far depends on the step they're on.
const onboarding: Provider[] = [
	{
		id: "rachel-morgan",
		name: "Rachel Morgan, MD",
		role: "Critical Care Physician",
		initials: "RM",
		tone: 4,
		discipline: "Intensivist",
		onboarding: { stage: "State licensing", since: daysAgo(11), startedAt: daysAgo(63) },
		credentials: [
			{ id: "rachel-morgan-board", kind: "board", name: boards.Intensivist, expiresOn: midnightIn(1460), verifiedAt: daysAgo(12) },
			{ id: "rachel-morgan-dea", kind: "dea", name: "", expiresOn: midnightIn(540), verifiedAt: daysAgo(12) },
		],
	},
	{
		id: "grant-ellison",
		name: "Grant Ellison, RN",
		role: "Critical Care Nurse",
		initials: "GE",
		tone: 9,
		discipline: "Critical Care RN",
		onboarding: { stage: "Hospital privileging", since: daysAgo(6), startedAt: daysAgo(71) },
		credentials: [
			{ id: "grant-ellison-license", kind: "license", name: "Nebraska", expiresOn: midnightIn(610), verifiedAt: daysAgo(7) },
			{ id: "grant-ellison-board", kind: "board", name: boards["Critical Care RN"], expiresOn: midnightIn(880), verifiedAt: daysAgo(16) },
		],
	},
	{
		id: "dana-whitlock",
		name: "Dana Whitlock, APP",
		role: "Advanced Practice Provider",
		initials: "DW",
		tone: 1,
		discipline: "APP",
		onboarding: { stage: "Primary source verification", since: daysAgo(4), startedAt: daysAgo(29) },
		credentials: [],
	},
	{
		id: "kyle-jensen",
		name: "Kyle Jensen, DO",
		role: "Critical Care Physician",
		initials: "KJ",
		tone: 8,
		discipline: "Intensivist",
		onboarding: { stage: "Screening and interview", since: daysAgo(3), startedAt: daysAgo(3) },
		credentials: [],
	},
];

const sampleProviders: Provider[] = [
	...people.map(({ id, discipline, person }, index) => ({ ...person, id, discipline, credentials: credentialsOf(id, discipline, index) })),
	...onboarding,
];

export { sampleProviders };
