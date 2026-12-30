import * as React from "react";

import type { ScheduleShift, ScheduleShiftStatus } from "./schedule-calendar";

// The clinician's own shifts as they stand, in one place (PRD Schedule SCH-041): Schedule shows them and the account
// menu's My shift counts them, so what the clinician did on Schedule (booked an open shift, asked for a swap) is in both,
// and stays when they leave the page. Mock: the app's API holds the schedule; this lasts until a reload.

/** What the clinician did on Schedule, over the data, until the app sends the updated schedule back. By shift id. */
type ScheduleChanges = {
	/** A swap asked for, or a shift given away. */
	statuses: Record<string, ScheduleShiftStatus>;
	/** Time-off requests cancelled. */
	cancelled: ReadonlySet<string>;
	/** Open shifts asked for, waiting for approval. */
	requested: ReadonlySet<string>;
	/** Open shifts booked: theirs at once. */
	booked: ReadonlySet<string>;
};

const none: ScheduleChanges = { statuses: {}, cancelled: new Set(), requested: new Set(), booked: new Set() };
let current = none;
const listeners = new Set<() => void>();

function commit(next: ScheduleChanges) {
	current = next;
	listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

const useScheduleChanges = () => React.useSyncExternalStore(subscribe, () => current, () => none);

const setShiftStatus = (id: string, status: ScheduleShiftStatus) =>
	commit({ ...current, statuses: { ...current.statuses, [id]: status } });
const cancelTimeOff = (id: string) => commit({ ...current, cancelled: new Set(current.cancelled).add(id) });
const requestOpenShift = (id: string) => commit({ ...current, requested: new Set(current.requested).add(id) });
const bookOpenShift = (id: string) => commit({ ...current, booked: new Set(current.booked).add(id) });

/** Forgets everything done: between stories run as tests. */
const resetScheduleChanges = () => commit(none);

/** The clinician's own shifts and time off: the schedule's, plus the open shifts they booked, less what they cancelled. */
function ownShifts(shifts: ScheduleShift[], openShifts: ScheduleShift[], changes: ScheduleChanges): ScheduleShift[] {
	return [
		...shifts,
		...openShifts.filter((shift) => changes.booked.has(shift.id)).map((shift) => ({ ...shift, status: "published" as const })),
	]
		.filter((shift) => !changes.cancelled.has(shift.id))
		.map((shift) => ({ ...shift, status: changes.statuses[shift.id] ?? shift.status }));
}

/** A shift that isn't over yet, the one under way included. Time off isn't a shift. */
const isUpcomingShift = (shift: ScheduleShift, now: number) => shift.kind !== "time-off" && Date.parse(shift.end) > now;

export {
	bookOpenShift,
	cancelTimeOff,
	isUpcomingShift,
	ownShifts,
	requestOpenShift,
	resetScheduleChanges,
	setShiftStatus,
	useScheduleChanges,
};
