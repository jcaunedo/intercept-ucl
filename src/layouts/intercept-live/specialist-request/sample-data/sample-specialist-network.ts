import type { SentSpecialistRequest, SpecialistRequestDraft } from "../specialist-request";
import type { SpecialistNetwork } from "../specialist-ranking";
import { sampleEhrConsultOrder } from "./sample-ehr-consult-orders";
import { sampleDraftRecommendation } from "./sample-specialist-recommendations";
import { sampleRespondToSpecialistRequest } from "./use-sample-specialist-responses";

// Intercept's specialist network for the prototype (PRD Specialty Care Access §4.2): the six starting specialties
// (SCA-011), the five hospitals, all in Nebraska, and the specialists who take consults there. Linda Shaw's stroke code
// at Sidney Regional (Scenario 5) is the case it's built around: three neurologists available now (the three her
// Emergent request reaches, as her consult card says), one in a consult, one off until morning, one outside Sidney's
// agreements, and three who aren't eligible, one for each rule (SCA-020). Endocrinology and Infectious disease have no
// specialist privileged at Sidney, so its form doesn't offer them. Allison Nolan matches her consult card
// (`alert-panel/sample-data/sample-specialist-consult.ts`). Names, rates and counts are sample data.

const allHospitals = ["Sidney Regional", "Alliance Community", "Bridgeport Valley", "Chadron Memorial", "Regional West"];

const sampleSpecialistNetwork: SpecialistNetwork = {
	specialties: ["Neurology", "Cardiology", "Psychiatry", "Infectious disease", "Endocrinology", "Nephrology"],
	hospitals: [
		{ name: "Sidney Regional", state: "Nebraska", agreements: ["nolan", "sutton", "holt", "dunn", "garrison", "fleming", "porter"], preferred: ["holt"] },
		{ name: "Alliance Community", state: "Nebraska", agreements: ["nolan", "dunn", "moss", "fleming"] },
		{ name: "Bridgeport Valley", state: "Nebraska", agreements: ["sutton", "garrison", "fleming"] },
		{ name: "Chadron Memorial", state: "Nebraska", agreements: ["sutton", "holt", "garrison", "moss"], preferred: ["garrison"] },
		{ name: "Regional West", state: "Nebraska", agreements: ["nolan", "barrett", "moss", "porter", "lowell"] },
	],
	specialists: [
		// Neurology: Linda Shaw's request.
		{
			id: "nolan",
			name: "Allison Nolan, MD",
			initials: "AN",
			tone: 8,
			specialty: "Neurology",
			subspecialty: "Vascular neurology",
			boardCertified: true,
			licensedIn: ["Nebraska"],
			privilegedAt: ["Sidney Regional", "Alliance Community", "Regional West"],
			availability: { kind: "now" },
			responseMinutes: 3,
			activeConsults: 0,
			consultsAt: { "Sidney Regional": 4, "Regional West": 9 },
		},
		{
			id: "sutton",
			name: "Brian Sutton, MD",
			initials: "BS",
			tone: 1,
			specialty: "Neurology",
			subspecialty: "Vascular neurology",
			boardCertified: true,
			licensedIn: ["Nebraska", "Colorado"],
			privilegedAt: ["Sidney Regional", "Bridgeport Valley", "Chadron Memorial"],
			availability: { kind: "now" },
			responseMinutes: 6,
			activeConsults: 1,
			consultsAt: { "Sidney Regional": 1, "Bridgeport Valley": 5 },
		},
		{
			id: "barrett",
			name: "Megan Barrett, DO",
			initials: "MB",
			tone: 3,
			specialty: "Neurology",
			boardCertified: true,
			licensedIn: ["Nebraska"],
			privilegedAt: ["Sidney Regional", "Regional West"],
			availability: { kind: "now" },
			responseMinutes: 5,
			activeConsults: 0,
		},
		{
			id: "holt",
			name: "Steven Holt, MD",
			initials: "SH",
			tone: 4,
			specialty: "Neurology",
			boardCertified: true,
			licensedIn: ["Nebraska"],
			privilegedAt: ["Sidney Regional", "Chadron Memorial"],
			availability: { kind: "busy", freeInMinutes: 20 },
			responseMinutes: 9,
			activeConsults: 2,
			consultsAt: { "Sidney Regional": 12, "Chadron Memorial": 3 },
		},
		{
			id: "dunn",
			name: "Rachel Dunn, MD",
			initials: "RD",
			tone: 6,
			specialty: "Neurology",
			subspecialty: "Vascular neurology",
			boardCertified: true,
			licensedIn: ["Nebraska"],
			privilegedAt: ["Sidney Regional", "Alliance Community"],
			availability: { kind: "off", until: "7:00 AM" },
			responseMinutes: 4,
			activeConsults: 0,
			consultsAt: { "Sidney Regional": 7 },
		},
		{
			id: "brennan",
			name: "Gregory Brennan, MD",
			initials: "GB",
			tone: 5,
			specialty: "Neurology",
			subspecialty: "Vascular neurology",
			boardCertified: true,
			licensedIn: ["Colorado", "Wyoming"],
			privilegedAt: [],
			availability: { kind: "now" },
			responseMinutes: 4,
			activeConsults: 0,
		},
		{
			id: "wolfe",
			name: "Karen Wolfe, MD",
			initials: "KW",
			tone: 7,
			specialty: "Neurology",
			boardCertified: true,
			licensedIn: ["Nebraska"],
			privilegedAt: ["Regional West"],
			availability: { kind: "now" },
			responseMinutes: 7,
			activeConsults: 1,
		},
		{
			id: "vaughn",
			name: "Eric Vaughn, MD",
			initials: "EV",
			tone: 2,
			specialty: "Neurology",
			boardCertified: false,
			licensedIn: ["Nebraska"],
			privilegedAt: ["Sidney Regional"],
			availability: { kind: "now" },
			responseMinutes: 8,
			activeConsults: 0,
		},
		// The other specialties, so the form has more than neurology to offer.
		{
			id: "garrison",
			name: "Thomas Garrison, MD",
			initials: "TG",
			tone: 9,
			specialty: "Cardiology",
			boardCertified: true,
			licensedIn: ["Nebraska"],
			privilegedAt: allHospitals,
			availability: { kind: "now" },
			responseMinutes: 7,
			activeConsults: 1,
			consultsAt: { "Chadron Memorial": 6, "Sidney Regional": 2, "Alliance Community": 1 },
		},
		{
			id: "moss",
			name: "Julia Moss, MD",
			initials: "JM",
			tone: 10,
			specialty: "Cardiology",
			boardCertified: true,
			licensedIn: ["Nebraska"],
			privilegedAt: ["Alliance Community", "Chadron Memorial", "Regional West"],
			availability: { kind: "busy", freeInMinutes: 35 },
			responseMinutes: 5,
			activeConsults: 2,
		},
		{
			id: "fleming",
			name: "Laura Fleming, MD",
			initials: "LF",
			tone: 2,
			specialty: "Psychiatry",
			boardCertified: true,
			licensedIn: ["Nebraska"],
			privilegedAt: allHospitals,
			availability: { kind: "off", until: "8:00 AM" },
			responseMinutes: 15,
			activeConsults: 0,
			consultsAt: { "Chadron Memorial": 1 },
		},
		{
			id: "porter",
			name: "Diane Porter, MD",
			initials: "DP",
			tone: 5,
			specialty: "Nephrology",
			boardCertified: true,
			licensedIn: ["Nebraska"],
			privilegedAt: ["Sidney Regional", "Regional West"],
			availability: { kind: "now" },
			responseMinutes: 12,
			activeConsults: 1,
		},
		{
			id: "lowell",
			name: "Paul Lowell, MD",
			initials: "PL",
			tone: 3,
			specialty: "Endocrinology",
			boardCertified: true,
			licensedIn: ["Nebraska"],
			privilegedAt: ["Regional West"],
			availability: { kind: "now" },
			responseMinutes: 20,
			activeConsults: 0,
		},
	],
};

/**
 * What Intercept Live drafts for a patient's request from their chart (SCA-080), by patient id: the specialty and
 * urgency it suggests, the question and the packet's parts. Linda Shaw's matches her stroke code at 03:12 (NIHSS 9,
 * last known well 02:30, CT no bleed with ASPECTS 9, INR 1.0, platelets 214, BP 192/104); a patient without a draft
 * gets the form empty, with the packet's usual parts.
 */
const sampleSpecialistRequestDrafts: Record<string, SpecialistRequestDraft> = {
	p31: {
		specialty: "Neurology",
		urgency: "emergent",
		question:
			"Stroke code: NIHSS 9, last known well 02:30, CT no bleed (ASPECTS 9). Thrombolysis going ahead per protocol: anything against it? CTA being read: thrombectomy candidate?",
		drafted: true,
		packet: [
			{ id: "stroke", label: "Last known well and NIHSS", detail: "02:30 · NIHSS 9" },
			{ id: "imaging", label: "Imaging", detail: "CT head: no bleed, ASPECTS 9 · CTA being read" },
			{ id: "vitals", label: "Latest vitals and their trend", detail: "BP 192/104" },
			{ id: "labs", label: "Labs", detail: "INR 1.0, platelets 214" },
			{ id: "medications", label: "Medications and allergies", detail: "Off apixaban for 4 months" },
			{ id: "notes", label: "Notes from tonight", detail: "ED notes" },
		],
	},
};

/**
 * All of it for a layout's `specialistRequests`, with the specialists answering in seconds and delivering the AI
 * Notetaker's draft a few seconds after each video consult.
 */
const sampleSpecialistRequests = {
	specialistNetwork: sampleSpecialistNetwork,
	specialistRequestDrafts: sampleSpecialistRequestDrafts,
	draftSpecialistRecommendation: sampleDraftRecommendation,
	ehrConsultOrder: sampleEhrConsultOrder,
	respondToSpecialistRequest: (request: SentSpecialistRequest, update: Parameters<typeof sampleRespondToSpecialistRequest>[1]) =>
		sampleRespondToSpecialistRequest(request, update),
};

export { sampleSpecialistNetwork, sampleSpecialistRequestDrafts, sampleSpecialistRequests };
