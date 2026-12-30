import { sampleRequests } from "../../marketplace/requests/sample-data/sample-requests";
import type { CoverageRequest } from "../../marketplace/requests/requests-parts";
import { zonedDate, zonedIso } from "../../marketplace/shift-time";
import { sampleHospitals } from "../../sample-data/sample-workspace";
import { sampleOpenShifts, sampleScheduleShifts } from "../../schedule/sample-data/sample-schedule";
import type { CoverageSlot, Discipline } from "../administration-data";

// The published coverage schedule for the prototype (PRD System Administration SYA-040): two 12-hour shifts a day per
// hospital and discipline, from two weeks back to about five weeks ahead. It follows what the other pages already say:
// - Joanna Smith is on it exactly on the days and nights their own Schedule has.
// - An open shift on Schedule is a gap here.
// - A shift a hospital put on the Marketplace has no Intercept clinician, so it's covered only once someone books it.

const mountain = "America/Denver";

const joannaDays = new Set(sampleScheduleShifts.filter((shift) => shift.kind === "day").map((shift) => shift.id));
const joannaNights = new Map(sampleScheduleShifts.filter((shift) => shift.kind === "night").map((shift) => [shift.id, shift.hospitalIds]));

// A 14-day rotation from yesterday, as Schedule's own.
const J = "joanna-smith";
const S = "mark-sullivan";
const H = "laura-hensley";
const D = "patrick-doyle";
const intensivistDays = [J, J, J, H, H, H, H, D, D, D, D, D, S, S];
const intensivistNights = [S, S, S, S, D, D, J, J, J, H, H, H, D, D];

const T = "james-turner";
const N = "nathan-cooper";
const M = "monica-fuentes";
const B = "todd-barrett";
const appDays = [T, T, T, T, M, M, M, M, M, B, B, B, B, B];
const appNights = [N, N, N, N, T, T, T, T, T, N, N, M, M, M];

const R = "maria-ruiz";
const A = "ava-brooks";
const E = "erin-sutton";
const P = "paul-bishop";
const nurseDays = [[R, A], [R, A], [R, A], [A], [A], [A], [R], [R], [R], [R], [A], [A], [A], [A]];
const nurseNights = [E, E, E, E, R, R, P, P, P, E, E, E, E, E];

const at = <Value>(rotation: Value[], offset: number) => rotation[(((offset + 1) % 14) + 14) % 14];

/** Who takes a shift where the usual clinician isn't privileged. */
const standIns: Record<string, Record<string, string>> = {
	[D]: { chadron: S },
	[A]: { "regional-west": R },
	[N]: { alliance: T },
};

function scheduled(role: Discipline, kind: CoverageSlot["kind"], offset: number, hospitalId: string): string[] {
	const stand = (id: string) => standIns[id]?.[hospitalId] ?? id;
	if (role === "Intensivist") {
		if (kind === "day") {
			const usual = at(intensivistDays, offset);
			return [usual === J && !joannaDays.has(`shift-${offset}`) ? H : stand(usual)];
		}
		const usual = at(intensivistNights, offset);
		if (usual !== J) return [stand(usual)];
		return [joannaNights.get(`shift-${offset}`)?.includes(hospitalId) ? J : S];
	}
	if (role === "APP") return [stand(at(kind === "day" ? appDays : appNights, offset))];
	return kind === "day" ? [...new Set(at(nurseDays, offset).map(stand))] : [stand(at(nurseNights, offset))];
}

/** The hospital's usual unit; a hospital without an ICU has its patients on its med-surg floor. */
const usualUnit: Record<string, string> = { bridgeport: "Med-Surg", chadron: "Med-Surg" };

/** The shifts nobody is on, by "hospital/role/kind/offset", with Intercept's own note on why. */
const gaps = new Map<string, string | undefined>([
	["alliance/Critical Care RN/night/2", "Erin Sutton already covers the other four hospitals that night"],
	["bridgeport/APP/day/3", "Monica Fuentes already covers the other four hospitals that day"],
	["sidney/Critical Care RN/day/3", "Two boarders expected in the ED, so one nurse can’t cover it with the rest"],
	// Schedule's open shifts, day by day.
	...sampleOpenShifts.flatMap((shift): [string, string | undefined][] => {
		if (shift.kind !== "day" && shift.kind !== "night") return [];
		const start = new Date(shift.start);
		const today = new Date();
		const offset = Math.round(
			(Date.UTC(start.getFullYear(), start.getMonth(), start.getDate()) -
				Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
				(24 * 60 * 60_000),
		);
		const why = shift.note?.replace("Coverage gap: the", "The");
		return shift.hospitalIds.map((id) => [`${id}/Intensivist/${shift.kind}/${offset}`, why]);
	}),
]);

const requests = sampleRequests.filter((request): request is CoverageRequest => request.kind === "coverage" && request.status !== "cancelled");

const clocks = { day: { from: "07:00", to: "19:00", later: 0 }, night: { from: "19:00", to: "07:00", later: 1 } };

const sampleCoverageSlots: CoverageSlot[] = [];
for (let offset = -14; offset <= 34; offset++) {
	const today = zonedDate(Date.now(), mountain);
	const date = zonedIso(today, "12:00", mountain, offset).slice(0, 10);
	for (const hospital of sampleHospitals) {
		for (const role of ["Intensivist", "APP", "Critical Care RN"] as const) {
			for (const kind of ["day", "night"] as const) {
				// Alliance's emergency physician covers its nights, so it asks for no APP then.
				if (role === "APP" && kind === "night" && hospital.id === "alliance") continue;
				const { from, to, later } = clocks[kind];
				const start = zonedIso(date, from, mountain);
				const request = requests.find((item) => item.hospitalId === hospital.id && item.role === role && item.start === start);
				const key = `${hospital.id}/${role}/${kind}/${offset}`;
				const people = scheduled(role, kind, offset, hospital.id);
				sampleCoverageSlots.push({
					id: `${hospital.id}-${role.toLowerCase().replaceAll(" ", "-")}-${date}-${kind}`,
					hospitalId: hospital.id,
					role,
					unit: request?.unit ?? usualUnit[hospital.id] ?? "ICU",
					kind,
					date,
					start,
					end: zonedIso(date, to, mountain, later),
					timeZone: mountain,
					providerIds: gaps.has(key) || (request && !people.includes(J)) ? [] : people,
					note: gaps.get(key),
				});
			}
		}
	}
}

export { sampleCoverageSlots };
