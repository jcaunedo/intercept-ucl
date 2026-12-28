// How the Marketplace says something expires: a clinician's credential (Clinician network) and a hospital's service
// agreement (Contracts & billing) read the same, "Expires in 23 days" in amber, then "Expired" in red.

const DAY = 24 * 60 * 60_000;

/** How close to its date something counts as expiring (⚠️ PRD Marketplace MKT-OD-25, an assumption). */
const expiresSoonDays = 30;

/** Whole days left until `on` (ISO 8601), rounded up; 0 on the day and after it. */
const daysLeft = (on: string, now: number) => Math.max(0, Math.ceil((new Date(on).getTime() - now) / DAY));

/** "Expires today", "Expires in 1 day", "Expires in 23 days". */
function expiresLabel(on: string, now: number) {
	const days = daysLeft(on, now);
	return days === 0 ? "Expires today" : `Expires in ${days} ${days === 1 ? "day" : "days"}`;
}

/** "Mar 07, 2027", as the date columns' own full date (`formatRelativeDate`), so the two read alike side by side. */
const formatFullDate = (on: string) =>
	new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit", year: "numeric" }).format(new Date(on));

export { daysLeft, expiresLabel, expiresSoonDays, formatFullDate };
