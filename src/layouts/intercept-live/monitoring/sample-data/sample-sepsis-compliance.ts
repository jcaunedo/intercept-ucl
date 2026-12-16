import type { HospitalSepsisCompliance } from "../sepsis-compliance";

// Synthetic data (PRD Virtual Sepsis VSP-004): each hospital's finished sepsis cases in the last 30 days. Across the five
// hospitals, 34 of 42 cases met SEP-1, 81%, as Analytics' "Sepsis bundle compliance" says for the program
// (`sample-analytics.ts`): change one and the other has to follow. Each case is in one count only, and an element can't be
// missed in more cases than were missed. Alliance has no protocol of its own, Bridgeport no finished case.

const updatedAt = new Date(Date.now() - 12 * 60_000).toISOString();

const sampleSepsisCompliance: HospitalSepsisCompliance[] = [
	{
		hospitalId: "sidney",
		sep1: { onTime: 18, declined: 1, missed: 3, missedMost: { element: "Repeat lactate", cases: 3 } },
		protocol: {
			name: "Sidney sepsis protocol",
			onTime: 15,
			declined: 1,
			missed: 6,
			missedMost: { element: "Sepsis huddle with the bedside RN", cases: 4 },
		},
		updatedAt,
	},
	{
		hospitalId: "regional-west",
		sep1: { onTime: 11, declined: 1, missed: 2, missedMost: { element: "30 mL/kg crystalloid", cases: 2 } },
		protocol: {
			name: "Regional West sepsis protocol",
			onTime: 12,
			declined: 0,
			missed: 2,
			missedMost: { element: "ID consult within 4 h", cases: 2 },
		},
		leftOut: 1,
		updatedAt,
	},
	{
		hospitalId: "alliance",
		sep1: { onTime: 3, declined: 0, missed: 1, missedMost: { element: "Repeat lactate", cases: 1 } },
		updatedAt,
	},
	{
		hospitalId: "chadron",
		sep1: { onTime: 2, declined: 0, missed: 0 },
		protocol: {
			name: "Chadron sepsis protocol",
			onTime: 1,
			declined: 0,
			missed: 1,
			missedMost: { element: "Procalcitonin within 90 min", cases: 1 },
		},
		updatedAt,
	},
	{ hospitalId: "bridgeport", sep1: { onTime: 0, declined: 0, missed: 0 }, updatedAt },
];

export { sampleSepsisCompliance };
