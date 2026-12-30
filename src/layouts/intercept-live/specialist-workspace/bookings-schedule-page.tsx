import * as React from "react";

import { SectionCard } from "@/components/cards/section-card";
import { Input } from "@/components/forms/input";
import { Switch } from "@/components/forms/switch";
import { Typography } from "@/components/typography/typography";

import { useInitialLocation, useLocationReport } from "../location-state";
import type { ConsultHours } from "../marketplace/clinician-network/clinician-network-panel";
import { setConsultHours, useConsultHours } from "../marketplace/marketplace-requests";
import { RequestsCalendar, type RequestsCalendarView } from "../marketplace/requests/requests-calendar";
import { startOfDay } from "../schedule/schedule-calendar";
import { BookingDialog, useClinicianShifts, useShiftDialog, type ShiftPageProps } from "./shift-pages";

// The independent clinician's Schedule (PRD Marketplace MKT-023): their booked shifts on the Marketplace's calendar, each
// on its hospital's clock, over the hours they take consults, which they set beside it.

const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
/** What a day gets when it's turned on. */
const defaultHours = { from: "08:00", to: "17:00" };

const parseView = (value: string | undefined) =>
	value === "week" || value === "day" || value === "month" ? (value as RequestsCalendarView) : undefined;

/** Hours into the day: "18:30" → 18.5. */
const hourOf = (clock: string) => {
	const [hour, minute] = clock.split(":").map(Number);
	return hour + minute / 60;
};

/** The consult hours that fall on a day, a night's split at midnight. */
function hoursOn(day: Date, hours: ConsultHours[]) {
	const overnight = ({ from, to }: ConsultHours) => to <= from;
	const weekday = day.getDay();
	return hours.flatMap((entry) => [
		...(entry.day === weekday ? [{ from: hourOf(entry.from), to: overnight(entry) ? 24 : hourOf(entry.to) }] : []),
		...(overnight(entry) && (entry.day + 1) % 7 === weekday && hourOf(entry.to) > 0 ? [{ from: 0, to: hourOf(entry.to) }] : []),
	]);
}

function BookingsSchedulePage(props: ShiftPageProps) {
	const { clinician, hospitals, requests: given } = props;
	const { upcoming, waiting, past: everyPast } = useClinicianShifts(clinician, hospitals, given);
	const hours = useConsultHours(clinician);
	const takesConsults = clinician.works.includes("consult");
	// A shift the hospital cancelled isn't on their calendar: they weren't, or won't be, there. My bookings has it.
	const past = everyPast.filter((shift) => shift.status !== "cancelled");
	// One waiting for the hospital's approval is on it, in its status's color: that time is spoken for (MKT-035).
	const own = [...past, ...waiting, ...upcoming];
	const dialog = useShiftDialog(own);
	const initialView = useInitialLocation("period");
	const [view, setView] = React.useState<RequestsCalendarView>(() => parseView(initialView) ?? "month");
	useLocationReport("period", view === "month" ? undefined : view);
	const [today] = React.useState(() => startOfDay(new Date()));
	const [date, setDate] = React.useState(today);

	return (
		<main className='@container flex flex-1 flex-col gap-6 p-6'>
			<Typography as='h1' size='2xl' weight='bold'>
				Schedule
			</Typography>
			<div className='grid flex-1 grid-cols-1 gap-6 @min-[1100px]:grid-cols-[minmax(0,1fr)_19rem]'>
				<div className='flex min-w-0 flex-col'>
					<RequestsCalendar
						shifts={own}
						view={view}
						onViewChange={setView}
						date={date}
						onDateChange={setDate}
						today={today}
						hospitalName={(id) => hospitals.find((hospital) => hospital.id === id)?.name ?? ""}
						showHospital
						showAssignee={false}
						background={takesConsults ? { label: "Consult hours", hoursOn: (day) => hoursOn(day, hours) } : undefined}
						onOpenRequest={dialog.openShift}
					/>
				</div>
				{takesConsults ? <ConsultHoursCard hours={hours} onChange={(next) => setConsultHours(clinician.id, next)} /> : null}
			</div>
			<BookingDialog {...props} shift={own.find((shift) => shift.id === dialog.shownId)} dialog={dialog} />
		</main>
	);
}

/** The hours the clinician takes consults, a day at a time; a change applies at once (⚠️ MKT-OD-08, an assumption). */
function ConsultHoursCard({ hours, onChange }: { hours: ConsultHours[]; onChange: (hours: ConsultHours[]) => void }) {
	const set = (day: number, next: Omit<ConsultHours, "day"> | null) =>
		onChange([...hours.filter((entry) => entry.day !== day), ...(next ? [{ day, ...next }] : [])].sort((a, b) => a.day - b.day));
	return (
		<SectionCard title='Consult hours' className='self-start'>
			<p className='text-sm text-muted-foreground'>When you take consults each week. Changes apply right away.</p>
			<ul className='flex flex-col divide-y divide-border-muted'>
				{dayNames.map((name, day) => {
					const entry = hours.find((item) => item.day === day);
					return (
						<li key={name} className='flex flex-col gap-2 py-2.5 first:pt-0 last:pb-0'>
							<Switch label={name} checked={Boolean(entry)} onCheckedChange={(on) => set(day, on ? defaultHours : null)} />
							{entry ? (
								<div className='flex items-center gap-2 text-sm text-muted-foreground'>
									{(["from", "to"] as const).map((end) => (
										<React.Fragment key={end}>
											{end === "to" ? <span aria-hidden='true'>–</span> : null}
											<Input
												type='time'
												aria-label={`${name}, ${end}`}
												value={entry[end]}
												// Cleared, it keeps the last time: a day that's on always has both.
												onChange={(event) => event.target.value && set(day, { ...entry, [end]: event.target.value })}
												className='max-w-40 min-w-0 flex-1'
											/>
										</React.Fragment>
									))}
								</div>
							) : null}
							{entry && entry.to <= entry.from ? <p className='text-xs text-muted-foreground'>Ends the next day</p> : null}
						</li>
					);
				})}
			</ul>
		</SectionCard>
	);
}

export { BookingsSchedulePage };
