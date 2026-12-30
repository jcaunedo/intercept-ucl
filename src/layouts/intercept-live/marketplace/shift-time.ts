// A shift's hours in its hospital's own time zone (PRD Marketplace MKT-021): a request is written in them, and each page
// reads it back in them, whatever the clock of whoever looks.

/** `timeZone`'s offset from UTC at an instant, in minutes (−420 for Mountain Time in winter). */
function offsetMinutes(at: number, timeZone: string) {
	const name = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
		.formatToParts(new Date(at))
		.find((part) => part.type === "timeZoneName")?.value;
	const match = name?.match(/GMT([+-])(\d{2}):(\d{2})/);
	return match ? (match[1] === "-" ? -1 : 1) * (Number(match[2]) * 60 + Number(match[3])) : 0;
}

/** "2026-12-31" at "19:00" on the hospital's clock, as an ISO string; `days` later when given. */
function zonedIso(date: string, clock: string, timeZone: string, days = 0) {
	const [year, month, day] = date.split("-").map(Number);
	const [hour, minute] = clock.split(":").map(Number);
	const asUtc = Date.UTC(year, month - 1, day + days, hour, minute);
	const guess = asUtc - offsetMinutes(asUtc, timeZone) * 60_000;
	return new Date(asUtc - offsetMinutes(guess, timeZone) * 60_000).toISOString();
}

/** Today on the hospital's clock, `days` from now: "2026-12-31". */
const zonedDate = (now: number, timeZone: string, days = 0) =>
	new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(now + days * 24 * 60 * 60_000));

/** "Mountain Time". */
const zoneName = (at: string, timeZone: string) =>
	new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longGeneric" })
		.formatToParts(new Date(at))
		.find((part) => part.type === "timeZoneName")?.value ?? "";

/** "12 hours", "7.5 hours". */
function shiftLength(start: string, end: string) {
	const hours = Math.round(((new Date(end).getTime() - new Date(start).getTime()) / 3_600_000) * 10) / 10;
	return `${hours} ${hours === 1 ? "hour" : "hours"}`;
}

export { shiftLength, zonedDate, zonedIso, zoneName };
