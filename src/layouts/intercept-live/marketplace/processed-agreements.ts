import * as React from "react";

import type { SpecialistNetwork } from "../specialist-request/specialist-ranking";
import type { ConsultAgreement, MarketplaceRequest, RequestActivity, RequestsHospital } from "./requests/requests-parts";

// The agreements the Curator processed, in one place (PRD Marketplace MKT-005, MKT-042): Requests records each one, and
// Contracts & billing and Request specialist read it too, so a specialist added from a consult is within the hospital's
// agreement on all three, and stays so when the user leaves the page. Mock: the app's API holds the agreements; this lasts until a reload.

type ProcessedAgreement = { agreement: ConsultAgreement; activity: RequestActivity };

/** By consult request id. */
type ProcessedAgreements = Record<string, ProcessedAgreement>;

const none: ProcessedAgreements = {};
let processed: ProcessedAgreements = none;
const listeners = new Set<() => void>();

function commit(next: ProcessedAgreements) {
	processed = next;
	listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

const recordProcessedAgreement = (requestId: string, value: ProcessedAgreement) => commit({ ...processed, [requestId]: value });

/** Forgets them all: between stories run as tests. */
const resetProcessedAgreements = () => commit(none);

/** The requests with what was processed on them: the consult's agreement, and its line in the history. */
function useRequestsWithAgreements(requests: MarketplaceRequest[]) {
	const current = React.useSyncExternalStore(subscribe, () => processed, () => none);
	return React.useMemo(
		() =>
			requests.map((request): MarketplaceRequest => {
				const done = request.kind === "consult" ? current[request.id] : undefined;
				if (request.kind !== "consult" || !done) return request;
				return { ...request, agreement: done.agreement, activity: [...(request.activity ?? []), done.activity] };
			}),
		[requests, current],
	);
}

const noRequests: MarketplaceRequest[] = [];

/**
 * A layout's specialist requests with the network's agreements up to date: a specialist the Curator added is within the
 * hospital's, so Request specialist ranks them there and no longer marks them outside (PRD Specialty Care Access SCA-029).
 */
function useNetworkWithAgreements<T extends { specialistNetwork?: SpecialistNetwork }>(
	source: T | undefined,
	hospitals: RequestsHospital[],
	givenRequests: MarketplaceRequest[] = noRequests,
): T | undefined {
	const requests = useRequestsWithAgreements(givenRequests);
	return React.useMemo(() => {
		const network = source?.specialistNetwork;
		if (!source || !network) return source;
		const added = requests.filter((request) => request.kind === "consult" && request.agreement?.outcome === "added");
		if (!added.length) return source;
		return {
			...source,
			specialistNetwork: {
				...network,
				hospitals: network.hospitals.map((hospital) => {
					const id = hospitals.find((item) => item.name === hospital.name)?.id;
					const names = added.filter((request) => request.hospitalId === id).map((request) => request.assignee?.name);
					const ids = network.specialists.filter((specialist) => names.includes(specialist.name)).map((specialist) => specialist.id);
					return { ...hospital, agreements: [...new Set([...hospital.agreements, ...ids])] };
				}),
			},
		};
	}, [source, hospitals, requests]);
}

export { recordProcessedAgreement, resetProcessedAgreements, useNetworkWithAgreements, useRequestsWithAgreements };
