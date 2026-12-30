import { sampleShiftEndsAt } from "../../sample-data/sample-workspace";
import type { CallQueue, ShiftPresence } from "../administration-data";

// Who's on shift now and next, and the hub's call queues (PRD System Administration SYA-060, SYA-062), synthetic. The
// people on now are the app header's team on shift, with the same presence; the shift ends when theirs does.

const HOUR = 60 * 60_000;
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();
const later = (iso: string, hours: number) => new Date(Date.parse(iso) + hours * HOUR).toISOString();

const now = { shift: "now", startsAt: later(sampleShiftEndsAt, -12), endsAt: sampleShiftEndsAt } as const;
const next = { shift: "next", startsAt: sampleShiftEndsAt, endsAt: later(sampleShiftEndsAt, 12), presence: "offline", signedIn: false } as const;

const samplePresence: ShiftPresence[] = [
	{ providerId: "joanna-smith", ...now, presence: "online", queueIds: ["tele-icu", "rapid-response"], signedIn: true },
	{ providerId: "james-turner", ...now, presence: "online", queueIds: ["tele-icu", "rapid-response"], signedIn: true },
	{ providerId: "maria-ruiz", ...now, presence: "away", since: minutesAgo(14), queueIds: ["bedside-support"], signedIn: false },
	{ providerId: "ava-brooks", ...now, presence: "online", queueIds: ["bedside-support"], signedIn: true },
	{ providerId: "mark-sullivan", ...next, queueIds: ["tele-icu", "rapid-response"] },
	{ providerId: "nathan-cooper", ...next, queueIds: ["tele-icu", "rapid-response"] },
	{ providerId: "erin-sutton", ...next, queueIds: ["bedside-support"] },
];

const sampleQueues: CallQueue[] = [
	{ id: "tele-icu", name: "Tele-ICU", description: "Consults from the ICUs and floors", waiting: 2, oldestAt: minutesAgo(3) },
	{ id: "rapid-response", name: "Rapid response", description: "A patient getting worse at the bedside", waiting: 0 },
	{ id: "bedside-support", name: "Bedside support", description: "Questions from bedside nurses", waiting: 1, oldestAt: minutesAgo(6) },
];

export { samplePresence, sampleQueues };
