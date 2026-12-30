import * as React from "react";

import { Button } from "@/components/buttons/button";
import { Detail } from "@/components/data-display/detail";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/forms/field";
import { Input } from "@/components/forms/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/forms/select";
import { Textarea } from "@/components/forms/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/overlays/dialog";

import type { NetworkClinician } from "../clinician-network/clinician-network-panel";
import { bookedAtThatTime, eligibleClinicians } from "../marketplace-requests";
import { disciplineName } from "../discipline";
import { shiftLength, zonedDate, zonedIso, zoneName } from "../shift-time";
import type { CoverageRequest, MarketplaceRequest, RequestsHospital } from "./requests-parts";

// New coverage request (PRD Marketplace MKT-030): a hospital posts one shift to cover, on its own clock, and sees how
// many clinicians it would reach before posting it. Administration › Coverage posts a gap with the same form, its shift
// filled in (PRD System Administration SYA-042).

// The clinical roles every hospital can ask for; the disciplines its network's clinicians cover join them.
const clinicalRoles = ["Intensivist", "APP", "Critical Care RN"];
const units = ["ICU", "Step-down", "ED", "Med-Surg", "NICU", "PICU", "Telemetry", "Oncology"];
const defaultTimeZone = "America/New_York";

type NewCoverageRequest = Omit<CoverageRequest, "id" | "kind" | "status" | "postedAt" | "activity">;

type NewCoverageRequestDialogProps = {
	hospital: RequestsHospital;
	/** The network's clinicians, to count who's eligible. */
	clinicians: NetworkClinician[];
	/** Every request, to count who's free at that time. */
	requests: MarketplaceRequest[];
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onPost: (request: NewCoverageRequest) => void;
};

type Form = { role: string; unit: string; date: string; from: string; to: string; note: string };
type FormError = Partial<Record<"role" | "unit" | "date" | "from" | "to", string>>;

/** The shift as written, on the hospital's clock: an end at or before the start is the next day's. */
function shiftOf({ date, from, to }: Form, timeZone: string) {
	if (!date || !from || !to || from === to) return undefined;
	return { start: zonedIso(date, from, timeZone), end: zonedIso(date, to, timeZone, to < from ? 1 : 0) };
}

function errorsOf(form: Form, timeZone: string): FormError {
	const errors: FormError = {};
	if (!form.role) errors.role = "Choose a discipline.";
	if (!form.unit) errors.unit = "Choose a unit.";
	if (!form.from) errors.from = "Enter when it starts.";
	if (!form.to) errors.to = "Enter when it ends.";
	else if (form.from === form.to) errors.to = "Choose an end after the start.";
	const shift = shiftOf(form, timeZone);
	if (!form.date) errors.date = "Choose a date.";
	else if (shift && new Date(shift.start).getTime() <= Date.now()) errors.date = "This shift already started. Choose a later date or time.";
	return errors;
}

const plural = (count: number, one: string) => `${count} ${count === 1 ? one : `${one}s`}`;

/** The shift a gap already has: the form shows it, and asks only for the note. */
type CoverageGap = Pick<CoverageRequest, "role" | "unit" | "start" | "end">;

const clockIn = (at: string, timeZone: string) =>
	new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }).format(new Date(at));

/** The form in its modal. It starts empty each time it opens, on tomorrow's day shift. */
function NewCoverageRequestDialog({ open, onOpenChange, ...props }: NewCoverageRequestDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className='w-[560px]' closeLabel='Close new coverage request'>
				<CoverageRequestForm onCancel={() => onOpenChange(false)} {...props} />
			</DialogContent>
		</Dialog>
	);
}

/**
 * The form itself, inside a DialogContent. With `gap`, the shift is Intercept's schedule's: its discipline, unit, date and
 * hours show as they are, not as fields, so the request can't come out for a different shift than the gap it covers.
 */
function CoverageRequestForm({
	hospital,
	gap,
	clinicians,
	requests,
	onPost,
	onCancel,
}: Omit<NewCoverageRequestDialogProps, "open" | "onOpenChange"> & { gap?: CoverageGap; onCancel: () => void }) {
	const id = React.useId();
	const formRef = React.useRef<HTMLFormElement>(null);
	const timeZone = hospital.timeZone ?? defaultTimeZone;
	const [today] = React.useState(() => zonedDate(Date.now(), timeZone));
	const [form, setForm] = React.useState<Form>(() => ({
		role: gap?.role ?? "",
		unit: gap?.unit ?? "",
		date: gap ? zonedDate(new Date(gap.start).getTime(), timeZone) : zonedDate(Date.now(), timeZone, 1),
		from: gap ? clockIn(gap.start, timeZone) : "07:00",
		to: gap ? clockIn(gap.end, timeZone) : "19:00",
		note: "",
	}));
	// Errors wait for the first try, then follow the form.
	const [tried, setTried] = React.useState(false);
	const errors = tried ? errorsOf(form, timeZone) : {};
	const set = (next: Partial<Form>) => setForm((current) => ({ ...current, ...next }));

	const disciplines = [
		...clinicalRoles,
		...[...new Set(clinicians.flatMap((clinician) => clinician.covers ?? []))]
			.filter((role) => !clinicalRoles.includes(role))
			.sort((a, b) => a.localeCompare(b)),
	];
	const shift = shiftOf(form, timeZone);
	const eligible = form.role ? eligibleClinicians({ role: form.role, hospitalId: hospital.id }, clinicians, hospital) : [];
	const available = shift ? eligible.filter((clinician) => !bookedAtThatTime(clinician.name, shift, requests)).length : undefined;

	const submit = (event: React.FormEvent) => {
		event.preventDefault();
		setTried(true);
		const found = errorsOf(form, timeZone);
		const first = (["role", "unit", "date", "from", "to"] as const).find((key) => found[key]);
		if (first || !shift) {
			formRef.current?.querySelector<HTMLElement>(`[data-field='${first}']`)?.focus();
			return;
		}
		onPost({
			hospitalId: hospital.id,
			role: form.role,
			unit: form.unit,
			...shift,
			timeZone,
			note: form.note.trim() || undefined,
			eligible,
		});
	};

	/** The field's props: its id, its error, and how the first one wrong is found. */
	const control = (key: keyof FormError) => ({
		id: `${id}-${key}`,
		"data-field": key,
		"aria-invalid": Boolean(errors[key]) || undefined,
		"aria-describedby": errors[key] ? `${id}-${key}-error` : undefined,
	});
	const error = (key: keyof FormError) => (errors[key] ? <FieldError id={`${id}-${key}-error`}>{errors[key]}</FieldError> : null);

	return (
		<form ref={formRef} noValidate onSubmit={submit} className='flex min-h-0 flex-1 flex-col'>
			<DialogHeader className='pr-16'>
				<DialogTitle>{gap ? "Post to Marketplace" : "New coverage request"}</DialogTitle>
				<DialogDescription>
					{gap
						? `On behalf of ${hospital.name}. Eligible clinicians can book it as soon as you post it. The shift stays uncovered until one does.`
						: `${hospital.name} · Eligible clinicians can book it as soon as you post it.`}
				</DialogDescription>
			</DialogHeader>
			<div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 pt-1 pb-6'>
				{gap ? (
					<dl className='grid grid-cols-2 gap-x-4 gap-y-3'>
						<Detail label='Discipline'>{disciplineName(gap.role)}</Detail>
						<Detail label='Unit'>{gap.unit}</Detail>
						<Detail label='Date'>{weekday(gap.start, timeZone)}</Detail>
						<Detail label='Hours'>
							{hours(gap, timeZone)}
							{form.to < form.from ? `, ending ${weekday(gap.end, timeZone)}` : ""}
						</Detail>
					</dl>
				) : (
					<>
						{/* Discipline is the wider: "Advanced Practice Provider (APP)" has to fit. */}
						<div className='grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]'>
							<Field>
								<FieldLabel htmlFor={`${id}-role`}>Discipline</FieldLabel>
								<Select value={form.role} onValueChange={(role) => set({ role })}>
									<SelectTrigger {...control("role")} className='w-full'>
										<SelectValue placeholder='Choose a discipline' />
									</SelectTrigger>
									<SelectContent position='popper'>
										{disciplines.map((role) => (
											<SelectItem key={role} value={role}>
												{disciplineName(role)}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								{error("role")}
							</Field>
							<Field>
								<FieldLabel htmlFor={`${id}-unit`}>Unit</FieldLabel>
								<Select value={form.unit} onValueChange={(unit) => set({ unit })}>
									<SelectTrigger {...control("unit")} className='w-full'>
										<SelectValue placeholder='Choose a unit' />
									</SelectTrigger>
									<SelectContent position='popper'>
										{units.map((unit) => (
											<SelectItem key={unit} value={unit}>
												{unit}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								{error("unit")}
							</Field>
						</div>
						<div className='flex flex-col gap-2'>
							<div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
								<Field>
									<FieldLabel htmlFor={`${id}-date`}>Date</FieldLabel>
									<Input type='date' min={today} value={form.date} onChange={(event) => set({ date: event.target.value })} {...control("date")} />
									{error("date")}
								</Field>
								<Field>
									<FieldLabel htmlFor={`${id}-from`}>Starts</FieldLabel>
									<Input type='time' value={form.from} onChange={(event) => set({ from: event.target.value })} {...control("from")} />
									{error("from")}
								</Field>
								<Field>
									<FieldLabel htmlFor={`${id}-to`}>Ends</FieldLabel>
									<Input type='time' value={form.to} onChange={(event) => set({ to: event.target.value })} {...control("to")} />
									{error("to")}
								</Field>
							</div>
							{shift ? (
								<FieldDescription>
									{shiftLength(shift.start, shift.end)}, in {zoneName(shift.start, timeZone)}
									{form.to < form.from ? `. It ends on ${weekday(shift.end, timeZone)}.` : "."}
								</FieldDescription>
							) : null}
						</div>
					</>
				)}
				{gap && errors.date ? <FieldError>This shift already started, so it can’t be posted.</FieldError> : null}
				<Field>
					<FieldLabel htmlFor={`${id}-note`}>Note for the clinician (optional)</FieldLabel>
					<Textarea
						id={`${id}-note`}
						rows={3}
						placeholder='What to expect on the shift'
						value={form.note}
						onChange={(event) => set({ note: event.target.value })}
						aria-describedby={`${id}-note-hint`}
					/>
					<FieldDescription id={`${id}-note-hint`}>Don’t include patient information.</FieldDescription>
				</Field>
				<p role='status' className='rounded-lg bg-background-subtle p-4 text-sm text-muted-foreground'>
					{!form.role ? (
						"Choose a discipline to see how many clinicians are eligible."
					) : eligible.length ? (
						<>
							<span className='font-semibold text-foreground'>{plural(eligible.length, "eligible clinician")}</span>
							{available === undefined ? "" : ` · ${available} available at that time`}
						</>
					) : (
						"Nobody in the network is eligible for this shift yet. You can still post it, and it stays open."
					)}
				</p>
			</div>
			<DialogFooter>
				<Button type='button' variant='outline' onClick={onCancel}>
					Cancel
				</Button>
				<Button type='submit'>Post request</Button>
			</DialogFooter>
		</form>
	);
}

/** "7:00 PM – 7:00 AM, Mountain Time". */
function hours(shift: { start: string; end: string }, timeZone: string) {
	const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone });
	return `${clock.format(new Date(shift.start))} – ${clock.format(new Date(shift.end))}, ${zoneName(shift.start, timeZone)}`;
}

/** "Saturday, Jan 2", on the hospital's clock. */
const weekday = (at: string, timeZone: string) =>
	new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric", timeZone }).format(new Date(at));

export { CoverageRequestForm, NewCoverageRequestDialog, type CoverageGap, type NewCoverageRequest, type NewCoverageRequestDialogProps };
