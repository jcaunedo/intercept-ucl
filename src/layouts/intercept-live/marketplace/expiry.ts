// How the Marketplace says something expires: a clinician's credential (Clinician network) and a hospital's service
// agreement (Contracts & billing) read the same, there and on the clinician's own Credentials, "Expires in 23 days" in amber, then "Expired" in red.

const DAY = 24 * 60 * 60_000;

/** How close to its date something counts as expiring (⚠️ PRD Marketplace MKT-OD-25, an assumption). */
const expiresSoonDays = 30;

/** Whole days left until `on` (ISO 8601), rounded up; 0 on the day and after it. */
const daysLeft = (on: string, now: number) => Math.max(0, Math.ceil((new Date(on).getTime() - now) / DAY));

type ExpiryStatus = "active" | "expiring" | "expired";

/** Where something with a term stands (⚠️ PRD Marketplace MKT-OD-25, MKT-OD-28, assumptions). */
function expiryStatus(on: string, now: number): ExpiryStatus {
	if (new Date(on).getTime() < now) return "expired";
	return daysLeft(on, now) <= expiresSoonDays ? "expiring" : "active";
}

/** What's due or past due first. */
const expiryOrder: Record<ExpiryStatus, number> = { expired: 0, expiring: 1, active: 2 };

/** What a table sorts a status by: expired, then expiring, the soonest first, then active ones, which tie. */
const expirySortKey = (on: string, now: number) => {
	const status = expiryStatus(on, now);
	return status === "active" ? [expiryOrder.active] : [expiryOrder[status], new Date(on).getTime()];
};

/** "Expires today", "Expires in 1 day", "Expires in 23 days". */
function expiresLabel(on: string, now: number) {
	const days = daysLeft(on, now);
	return days === 0 ? "Expires today" : `Expires in ${days} ${days === 1 ? "day" : "days"}`;
}

/** "Mar 07, 2027", as the date columns' own full date (`formatRelativeDate`), so the two read alike side by side. */
const formatFullDate = (on: string) =>
	new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric" }).format(new Date(on));

export { daysLeft, expiresLabel, expiresSoonDays, expiryOrder, expirySortKey, expiryStatus, formatFullDate, type ExpiryStatus };
