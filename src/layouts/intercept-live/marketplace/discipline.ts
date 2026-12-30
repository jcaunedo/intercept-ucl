// A discipline's name where people read it. The records keep the short one ("APP"), which eligibility and the schedule
// match on (`covers`, a slot's `role`), so change the words here, never in the data.

const disciplineNames: Record<string, string> = {
	APP: "Advanced Practice Provider (APP)",
};

/**
 * "APP" → "Advanced Practice Provider (APP)"; any other discipline as it is (PRD Marketplace MKT-040). Used wherever one
 * is named, but on the calendars' chips and blocks, which only fit "APP" and say the whole name in their tooltip.
 */
const disciplineName = (discipline: string) => disciplineNames[discipline] ?? discipline;

export { disciplineName };
