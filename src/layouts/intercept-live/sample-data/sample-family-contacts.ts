import type { FamilyContact } from "../shared/family-contact";

/**
 * Each patient's family contacts on the hospital's record, by patient id, the designated one first (PRD Family update
 * FAM-010, FAM-OD-03; DU-08). Most have one; James Anderson has four and Margaret Hayes three, all their children, since
 * their drafts say "your father" and "your mother". The names follow what each scenario and each chart's social history
 * already say about the family. Three patients have none on record, for the "No family contact on record" state: Michael
 * Wilson (p8) and Keith Norman (p18), who live alone, and Thomas Walker (p13), whose record names nobody. Numbers are in
 * the 555-01xx range kept for fiction.
 */
const sampleFamilyContacts: Record<string, FamilyContact[]> = {
	// Margaret Hayes (Scenarios 1 and 6): her daughter in Omaha asked to be called if anything changed, and checks in daily.
	// Her two sons are on the record too; she's widowed and lives alone.
	p15: [
		{ name: "Karen Hayes", relationship: "daughter", phone: "(402) 555-0137", language: "English" },
		{ name: "Scott Hayes", relationship: "son", phone: "(402) 555-0138", language: "English" },
		{ name: "Greg Hayes", relationship: "son", phone: "(308) 555-0139", language: "English" },
	],
	// Dale Reynolds (Scenario 2): his wife drove him in and is at the bedside during the video consult.
	p21: [{ name: "Carol Reynolds", relationship: "wife", phone: "(308) 555-0142", language: "English" }],
	// Rosa Medina (Scenario 3): she speaks Spanish; her daughter, who lives with her, speaks English.
	p23: [{ name: "Elena Medina", relationship: "daughter", phone: "(308) 555-0168", language: "English" }],
	// Tyler Kessler (Scenario 4).
	p24: [{ name: "Lisa Kessler", relationship: "sister", phone: "(308) 555-0119", language: "English" }],
	// Walter Pierce (Scenario 5): lives with his wife in Scottsbluff.
	p30: [{ name: "Nancy Pierce", relationship: "wife", phone: "(308) 555-0183", language: "English" }],
	// Linda Shaw (Scenario 5): the emergency contact on her face sheet, who consents to the transfer by phone.
	p31: [{ name: "Heather Shaw", relationship: "daughter", phone: "(308) 555-0154", language: "English" }],

	// The rest of the census, from each chart's social history.
	// Sidney Regional.
	p1: [{ name: "David Miller", relationship: "husband", phone: "(308) 555-0101", language: "English" }],
	p2: [{ name: "Michelle Johnson", relationship: "wife", phone: "(308) 555-0102", language: "English" }],
	// Her healthcare proxy.
	p3: [{ name: "Amy Collins", relationship: "daughter", phone: "(308) 555-0103", language: "English" }],
	p4: [{ name: "Barbara Thompson", relationship: "wife", phone: "(308) 555-0104", language: "English" }],
	p5: [{ name: "Julie Carter", relationship: "sister", phone: "(308) 555-0105", language: "English" }],
	// He lives with his son Mark, who helps him with his care; his other children are on the record too.
	p6: [
		{ name: "Mark Anderson", relationship: "son", phone: "(308) 555-0106", language: "English" },
		{ name: "Laura Anderson", relationship: "daughter", phone: "(308) 555-0125", language: "English" },
		{ name: "Peter Anderson", relationship: "son", phone: "(402) 555-0126", language: "English" },
		{ name: "Beth Anderson", relationship: "daughter", phone: "(308) 555-0127", language: "English" },
	],
	p7: [{ name: "Richard Taylor", relationship: "husband", phone: "(308) 555-0107", language: "English" }],
	// Lives in a nursing facility; his wife visits daily.
	p9: [{ name: "Joan Harris", relationship: "wife", phone: "(308) 555-0108", language: "English" }],
	p10: [{ name: "Steven Moore", relationship: "husband", phone: "(308) 555-0109", language: "English" }],
	p11: [{ name: "Dennis Clark", relationship: "husband", phone: "(308) 555-0110", language: "English" }],
	p12: [{ name: "Diane Whitfield", relationship: "daughter", phone: "(308) 555-0111", language: "English" }],
	p14: [{ name: "Paul Reed", relationship: "partner", phone: "(308) 555-0112", language: "English" }],
	// Chadron Memorial.
	p16: [{ name: "Joyce Erickson", relationship: "wife", phone: "(308) 555-0113", language: "English" }],
	p19: [{ name: "Gene Carlson", relationship: "husband", phone: "(308) 555-0115", language: "English" }],
	p20: [{ name: "Sharon Hansen", relationship: "wife", phone: "(308) 555-0116", language: "English" }],
	// Alliance Community. Lucía Ortega's husband reads Spanish best.
	p17: [{ name: "Carlos Ortega", relationship: "husband", phone: "(308) 555-0114", language: "Spanish" }],
	p22: [{ name: "Eric Jensen", relationship: "son", phone: "(308) 555-0117", language: "English" }],
	// Bridgeport Valley.
	p25: [{ name: "Debra Peterson", relationship: "wife", phone: "(308) 555-0118", language: "English" }],
	// She checks on her mother daily.
	p26: [{ name: "Kathy Moss", relationship: "daughter", phone: "(308) 555-0120", language: "English" }],
	p27: [{ name: "Shirley Jacobs", relationship: "wife", phone: "(308) 555-0121", language: "English" }],
	p28: [{ name: "Kevin Hughes", relationship: "husband", phone: "(308) 555-0122", language: "English" }],
	p29: [{ name: "Miguel Ramirez", relationship: "husband", phone: "(308) 555-0123", language: "English" }],
};

export { sampleFamilyContacts };
