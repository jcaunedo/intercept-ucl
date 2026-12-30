import * as React from "react";

import { useMarketplaceRequests } from "../marketplace/marketplace-requests";
import { zonedDate } from "../marketplace/shift-time";
import { coverageOf, type AdministrationContext, type SlotCoverage } from "./administration-data";

/** `days` after a hospital's day: "2026-12-31" and 1 → "2027-01-01". */
function addDays(date: string, days: number) {
	const [year, month, day] = date.split("-").map(Number);
	return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** Seven days in a row, from `first`. */
const weekFrom = (first: string) => Array.from({ length: 7 }, (_, index) => addDays(first, index));

/**
 * What every Administration page reads: the data it was given with the Marketplace's requests as they stand now, and each
 * shift's coverage worked out from both. One place, so a request posted, booked or cancelled anywhere changes Coverage's
 * status, Operations' counts and the audit trail at once (PRD System Administration SYA-042).
 */
function useAdministration({ requests: given, ...data }: AdministrationContext) {
	const requests = useMarketplaceRequests(given);
	// When the page opened: what's started, due or expired is counted from it.
	const [now] = React.useState(() => Date.now());
	const { slots, hospitals, providers } = data;
	const coverage = React.useMemo(
		() =>
			slots.flatMap((slot): SlotCoverage[] => {
				const hospital = hospitals.find((item) => item.id === slot.hospitalId);
				return hospital ? [coverageOf(slot, hospital, providers, requests, now)] : [];
			}),
		[slots, hospitals, providers, requests, now],
	);
	const today = zonedDate(now, slots[0]?.timeZone ?? hospitals[0]?.timeZone ?? "America/New_York");
	return { ...data, requests, coverage, now, today };
}

type Administration = ReturnType<typeof useAdministration>;

export { addDays, useAdministration, weekFrom, type Administration };
