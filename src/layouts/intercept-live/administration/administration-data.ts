import type { NetworkClinician } from "../marketplace/clinician-network/clinician-network-panel";
import { disciplineName } from "../marketplace/discipline";
import { daysLeft, expiresSoonDays } from "../marketplace/expiry";
import type { CoverageRequest, MarketplaceRequest, RequestAssignee, RequestsHospital } from "../marketplace/requests/requests-parts";
import type { HospitalSepsisCompliance } from "../monitoring/sepsis-compliance";

// Administration as Intercept's staff see it (PRD System Administration): the data its six pages share and the rules they
// read it by, so a gap, a credential or a hospital's connection says the same thing on every one of them. Operational data
// only: nothing here names a patient (SYA-001).

const DAY = 24 * 60 * 60_000;
const HOUR = 60 * 60_000;

/* -------------------------------------------------------------------------- */
/* Providers                                                                  */
/* -------------------------------------------------------------------------- */

/** What a clinician can be scheduled as. */
type Discipline = "Intensivist" | "APP" | "Critical Care RN";

const disciplines: Discipline[] = ["Intensivist", "APP", "Critical Care RN"];

/** One credential, as the credentialing partner reports it (SYA-051). */
type ProviderCredential = {
	id: string;
	kind: "license" | "privileges" | "board" | "dea" | "training";
	/** "Nebraska", "Sidney Regional", "Critical care medicine". */
	name: string;
	/** For privileges, the hospital they're at. */
	hospitalId?: string;
	/** ISO 8601. */
	expiresOn: string;
	/** When the partner last verified it (ISO 8601). */
	verifiedAt: string;
};

const credentialKinds: Record<ProviderCredential["kind"], { title: string; name: (name: string) => string }> = {
	license: { title: "State licenses", name: (name) => `${name} license` },
	privileges: { title: "Hospital privileges", name: (name) => `Privileges at ${name}` },
	board: { title: "Board certification", name: (name) => `${name} certification` },
	dea: { title: "DEA registration", name: () => "DEA registration" },
	training: { title: "Training", name: (name) => name },
};

const credentialName = (credential: ProviderCredential) => credentialKinds[credential.kind].name(credential.name);

/** The steps from candidate to working clinician, in order (Spec §5.13, §5.14). */
const onboardingStages = [
	"Screening and interview",
	"Contract",
	"Primary source verification",
	"State licensing",
	"Hospital privileging",
	"Activation",
] as const;

type OnboardingStage = (typeof onboardingStages)[number];

/** One of Intercept's own clinicians. The Marketplace's independent ones are its Clinician network's. */
type Provider = RequestAssignee & {
	id: string;
	discipline: Discipline;
	credentials: ProviderCredential[];
	/** Not working yet: the step they're on, since when, and when they started. */
	onboarding?: { stage: OnboardingStage; since: string; startedAt: string };
};

type EligibilityState = "eligible" | "expiring" | "not-eligible" | "onboarding";

/** Whether a provider can work at a hospital, and why (SYA-052). */
type Eligibility = { state: EligibilityState; label: string; reason: string };

/**
 * The one eligibility rule (Spec §6.7; PRD System Administration SYA-052): licensed in the hospital's state, privileged
 * there, and nothing they need expired at that time. Coverage reads it for each shift, Providers for today.
 */
function eligibilityAt(provider: Provider, hospital: RequestsHospital, at: number, now = at): Eligibility {
	if (provider.onboarding) return { state: "onboarding", label: "Onboarding", reason: `Onboarding: ${provider.onboarding.stage}` };
	const license = provider.credentials.find((item) => item.kind === "license" && item.name === hospital.state);
	const privileges = provider.credentials.find((item) => item.kind === "privileges" && item.hospitalId === hospital.id);
	if (hospital.state && !license) return { state: "not-eligible", label: "Not licensed", reason: `Not licensed in ${hospital.state}` };
	if (!privileges) return { state: "not-eligible", label: "Not privileged", reason: `Not privileged at ${hospital.name}` };
	const needed = [license, privileges, ...provider.credentials.filter((item) => !["license", "privileges"].includes(item.kind))]
		.filter((item): item is ProviderCredential => Boolean(item))
		.sort((a, b) => Date.parse(a.expiresOn) - Date.parse(b.expiresOn));
	const first = needed[0];
	if (first && Date.parse(first.expiresOn) <= at)
		return {
			state: "not-eligible",
			label: "Credential expired",
			reason: `${credentialName(first)} ${Date.parse(first.expiresOn) <= now ? "has expired" : "expires before the shift"}`,
		};
	if (first && daysLeft(first.expiresOn, now) <= expiresSoonDays) {
		const days = daysLeft(first.expiresOn, now);
		return { state: "expiring", label: "Expiring soon", reason: `${credentialName(first)} expires in ${days} ${days === 1 ? "day" : "days"}` };
	}
	return { state: "eligible", label: "Eligible", reason: `Licensed in ${hospital.state} and privileged at ${hospital.name}` };
}

/** The credentials expired or due in the next 30 days, soonest first. */
const flaggedCredentials = (provider: Provider, now: number) =>
	provider.credentials
		.filter((credential) => daysLeft(credential.expiresOn, now) <= expiresSoonDays)
		.sort((a, b) => Date.parse(a.expiresOn) - Date.parse(b.expiresOn));

/* -------------------------------------------------------------------------- */
/* Coverage                                                                   */
/* -------------------------------------------------------------------------- */

/** One shift a hospital needs covered, for one discipline. One clinician often covers several hospitals at once. */
type CoverageSlot = {
	id: string;
	hospitalId: string;
	role: Discipline;
	unit: string;
	kind: "day" | "night";
	/** The hospital's day it starts on: "2026-12-31". */
	date: string;
	/** ISO 8601. */
	start: string;
	end: string;
	/** The hospital's time zone (IANA). */
	timeZone: string;
	/** Intercept's clinicians on it, by id. None: a gap, unless the Marketplace covers it. */
	providerIds: string[];
	/** For Intercept only, never sent with a request: "The scheduled intensivist is out sick". */
	note?: string;
};

/**
 * Where a shift's coverage stands (SYA-041): `covered` (Intercept's or the Marketplace's clinician), `not-eligible` (someone
 * is scheduled who can't work it), `posted` (on the Marketplace, nobody booked yet: still not covered), `gap` (nobody, not
 * posted), `uncovered` (it started with nobody).
 */
type CoverageStatus = "covered" | "not-eligible" | "posted" | "gap" | "uncovered";

const time = (iso: string) => Date.parse(iso);

const isActive = (request: CoverageRequest) => ["open", "awaiting", "booked", "completed"].includes(request.status);

/**
 * The Marketplace request for a shift: the one posted from it, or one the hospital posted itself for the same discipline,
 * unit and hours. An active one wins; a cancelled one doesn't count, so the gap can be posted again.
 */
function requestForSlot(slot: CoverageSlot, requests: MarketplaceRequest[]): CoverageRequest | undefined {
	const matches = requests.filter(
		(request): request is CoverageRequest =>
			request.kind === "coverage" &&
			request.status !== "cancelled" &&
			(request.slotId === slot.id ||
				(request.hospitalId === slot.hospitalId &&
					request.role === slot.role &&
					request.unit === slot.unit &&
					time(request.start) < time(slot.end) &&
					time(slot.start) < time(request.end))),
	);
	return matches.find(isActive) ?? matches[0];
}

/** A shift as every page reads it: who's on it, its Marketplace request and where it stands. */
type SlotCoverage = {
	slot: CoverageSlot;
	hospital: RequestsHospital;
	status: CoverageStatus;
	providers: Provider[];
	/** Why a scheduled clinician can't work it. */
	problems: { provider: Provider; reason: string }[];
	request?: CoverageRequest;
	/** The Marketplace's clinician, once one booked it. */
	booked?: RequestAssignee;
};

function coverageOf(slot: CoverageSlot, hospital: RequestsHospital, providers: Provider[], requests: MarketplaceRequest[], now: number): SlotCoverage {
	const on = slot.providerIds.map((id) => providers.find((provider) => provider.id === id)).filter((item): item is Provider => Boolean(item));
	const request = requestForSlot(slot, requests);
	const booked = request && (request.status === "booked" || request.status === "completed") ? request.assignee : undefined;
	const problems = on.flatMap((provider) => {
		const eligibility = eligibilityAt(provider, hospital, time(slot.start), now);
		return eligibility.state === "not-eligible" || eligibility.state === "onboarding" ? [{ provider, reason: eligibility.reason }] : [];
	});
	const status: CoverageStatus =
		booked || on.length > problems.length
			? "covered"
			: problems.length
				? "not-eligible"
				: time(slot.start) <= now
					? "uncovered"
					: request && isActive(request)
						? "posted"
						: "gap";
	return { slot, hospital, status, providers: on, problems, request, booked };
}

/** Nobody can work it as things stand, posted or not: posting a request doesn't cover the shift. */
const isUncovered = ({ status }: SlotCoverage) => status !== "covered";

/**
 * As what someone may post a gap to the Marketplace for a hospital (PRD Roles ROL-050): an Operations Lead or a super
 * admin; `undefined` for everyone else, a System Administrator included. The request and the audit trail record it, so a
 * super admin's doesn't read as their clinical role's. In the app this is a permission the account has; here the
 * Operations Lead's is read from the role's name, as `clinicianRole` does.
 */
function coverageGapPoster(user?: { role?: string; superAdmin?: boolean } | null) {
	if (/operations lead/i.test(user?.role ?? "")) return user?.role;
	return user?.superAdmin ? "Super admin" : undefined;
}

/* -------------------------------------------------------------------------- */
/* Operations                                                                 */
/* -------------------------------------------------------------------------- */

/** A clinician on this shift or the next, as the presence and call routing systems report them (PRD System Administration SYA-060). */
type ShiftPresence = {
	providerId: string;
	shift: "now" | "next";
	presence: "online" | "away" | "offline";
	/** Since when they've been away or offline (ISO 8601). */
	since?: string;
	/** The shift's start and end (ISO 8601). */
	startsAt: string;
	endsAt: string;
	/** The call queues they answer, by id, and whether they're signed in to them now. */
	queueIds: string[];
	signedIn: boolean;
};

/** A call queue: how many calls wait, never who they're about. */
type CallQueue = {
	id: string;
	name: string;
	/** What reaches it. */
	description: string;
	waiting: number;
	/** The oldest waiting call (ISO 8601). */
	oldestAt?: string;
};

/* -------------------------------------------------------------------------- */
/* Hospitals                                                                  */
/* -------------------------------------------------------------------------- */

/** `off`: the hospital turned it off. `not-connected`: it never had it. Neither is a fault. */
type FeedState = "current" | "delayed" | "unavailable" | "off" | "not-connected";

type HospitalFeed = {
	id: string;
	name: string;
	/** "Vitals, waveforms, device alarms". */
	carries: string;
	/** The product behind it, named only in Administration (SYA-003). */
	platform?: string;
	state: FeedState;
	lastMessageAt?: string;
	/** What's wrong, in one sentence. */
	note?: string;
};

/** A setting the hospital made, read only here (its own Administration changes it). */
type HospitalSetting = { id: string; name: string; value: string; changedAt?: string; changedBy?: string };

/** A step in taking a new hospital live. */
type SetupStep = { name: string; state: "done" | "in-progress" | "not-started"; detail?: string };

type PlatformHospital = {
	id: string;
	name: string;
	city: string;
	timeZoneName: string;
	role: "Hub" | "Spoke";
	status: "active" | "setting-up" | "suspended";
	ehr: string;
	feeds: HospitalFeed[];
	settings: HospitalSetting[];
	/** While it's setting up. */
	setup?: { goLiveOn: string; steps: SetupStep[] };
};

type Connection = "live" | "delayed" | "offline";

const isConnected = (feed: HospitalFeed) => feed.state !== "off" && feed.state !== "not-connected";

/** A hospital's connection, from its feeds (SYA-021). Undefined before it goes live. */
function connectionOf(hospital: PlatformHospital): Connection | undefined {
	if (hospital.status === "setting-up") return undefined;
	const connected = hospital.feeds.filter(isConnected);
	if (connected.every((feed) => feed.state === "unavailable")) return "offline";
	return connected.every((feed) => feed.state === "current") ? "live" : "delayed";
}

/** The feeds behind, unavailable first. */
const feedsBehind = (hospital: PlatformHospital) =>
	hospital.feeds
		.filter((feed) => feed.state === "delayed" || feed.state === "unavailable")
		.sort((a, b) => Number(b.state === "unavailable") - Number(a.state === "unavailable"));

/* -------------------------------------------------------------------------- */
/* Compliance and System                                                      */
/* -------------------------------------------------------------------------- */

const auditCategories = {
	access: "Access",
	configuration: "Settings",
	coverage: "Coverage",
	credentials: "Credentials",
	ai: "AI",
} as const;

type AuditCategory = keyof typeof auditCategories;

/** One line of the audit trail: who did what, where and when. Never a patient's name (SYA-001). */
type AuditEvent = {
	id: string;
	at: string;
	who: string;
	/** "Intensivist", "Client Administrator"; none for the platform itself. */
	role?: string;
	action: string;
	detail?: string;
	category: AuditCategory;
	/** None: the whole platform. */
	hospitalId?: string;
};

/** Each request Intercept posted for a hospital is in the trail at once, from the request itself. */
const postedEvents = (requests: MarketplaceRequest[]): AuditEvent[] =>
	requests.flatMap((request) =>
		request.kind === "coverage" && request.postedBy
			? [
					{
						id: `audit-${request.id}`,
						at: request.postedAt,
						who: request.postedBy.name,
						role: request.postedBy.role,
						action: "Posted a coverage gap to the Marketplace",
						detail: `${disciplineName(request.role)} · ${request.unit}`,
						category: "coverage",
						hospitalId: request.hospitalId,
					},
				]
			: [],
	);

type Autonomy = "Recommendation only" | "Semi-autonomous" | "Autonomous with audit";
type Classification = "Clinical decision support" | "Clinical decision-making" | "Operational";

type AiAgent = {
	id: string;
	name: string;
	/** Its job in one line. */
	job: string;
	autonomy: Autonomy;
	classification: Classification;
	status: "running" | "not-in-phase" | "not-available";
	/** Why it isn't running. */
	statusReason?: string;
	/** How its suggestions ended in the last 30 days. None: it makes no suggestions. */
	outcomes?: { accepted: number; modified: number; declined: number; elapsed: number };
	reads: string;
	produces: string;
	never: string;
	appearsOn: string;
};

/** Everything Intercept's Administration shows; the hospitals, requests and network come from the app's other pages. */
type AdministrationData = {
	providers: Provider[];
	/** The published schedule, a slot per hospital, discipline and shift. */
	slots: CoverageSlot[];
	presence: ShiftPresence[];
	queues: CallQueue[];
	platformHospitals: PlatformHospital[];
	auditEvents: AuditEvent[];
	agents: AiAgent[];
};

/** With what the other pages hold, as each Administration page takes it. */
type AdministrationContext = AdministrationData & {
	hospitals: RequestsHospital[];
	requests: MarketplaceRequest[];
	/** The Marketplace's clinicians, to count who a request would reach. */
	clinicians: NetworkClinician[];
	sepsisCompliance?: HospitalSepsisCompliance[];
};

export {
	auditCategories,
	coverageGapPoster,
	connectionOf,
	coverageOf,
	credentialKinds,
	credentialName,
	DAY,
	disciplines,
	eligibilityAt,
	feedsBehind,
	flaggedCredentials,
	HOUR,
	isConnected,
	isUncovered,
	onboardingStages,
	postedEvents,
	requestForSlot,
	type AdministrationContext,
	type AdministrationData,
	type AiAgent,
	type AuditCategory,
	type AuditEvent,
	type CallQueue,
	type Connection,
	type CoverageSlot,
	type CoverageStatus,
	type Discipline,
	type Eligibility,
	type FeedState,
	type HospitalFeed,
	type HospitalSetting,
	type OnboardingStage,
	type PlatformHospital,
	type Provider,
	type ProviderCredential,
	type ShiftPresence,
	type SlotCoverage,
};
