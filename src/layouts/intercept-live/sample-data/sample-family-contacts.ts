import type { FamilyContact } from "../shared/family-contact";

/**
 * Each scenario patient's designated family contact, by patient id (PRD Family update FAM-010, FAM-OD-03; DU-08). The
 * names follow what each scenario already says about the family. The background patients have none, so they show the
 * "No family contact on record" state. Numbers are in the 555-01xx range kept for fiction.
 */
const sampleFamilyContacts: Record<string, FamilyContact> = {
	// Margaret Hayes (Scenarios 1 and 6): her daughter in Omaha asked to be called if anything changed, and checks in daily.
	p15: { name: "Karen Hayes", relationship: "daughter", phone: "(402) 555-0137", language: "English" },
	// Dale Reynolds (Scenario 2): his wife drove him in and is at the bedside during the video consult.
	p21: { name: "Carol Reynolds", relationship: "wife", phone: "(308) 555-0142", language: "English" },
	// Rosa Medina (Scenario 3): she speaks Spanish; her daughter, who lives with her, speaks English.
	p23: { name: "Elena Medina", relationship: "daughter", phone: "(308) 555-0168", language: "English" },
	// Tyler Kessler (Scenario 4).
	p24: { name: "Lisa Kessler", relationship: "sister", phone: "(308) 555-0119", language: "English" },
	// Walter Pierce (Scenario 5): lives with his wife in Scottsbluff.
	p30: { name: "Nancy Pierce", relationship: "wife", phone: "(308) 555-0183", language: "English" },
	// Linda Shaw (Scenario 5): the emergency contact on her face sheet, who consents to the transfer by phone.
	p31: { name: "Heather Shaw", relationship: "daughter", phone: "(308) 555-0154", language: "English" },
};

export { sampleFamilyContacts };
