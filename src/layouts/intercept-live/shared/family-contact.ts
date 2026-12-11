/**
 * A patient's designated family contact, from the hospital's record (PRD Family update FAM-010): the one person a family
 * update goes to. Intercept Live reads it and never edits it; a patient without one has no contact on record.
 */
type FamilyContact = {
	/** As the hospital's record has it, e.g. "Karen Hayes". */
	name: string;
	/** How they're related to the patient, lowercase, e.g. "daughter". */
	relationship: string;
	/** The mobile number the update's text message goes to, formatted, e.g. "(402) 555-0137". */
	phone: string;
	/** The language updates should be written in, e.g. "English" (FAM-OD-04). */
	language: string;
};

/** The family update's "To:" line without the label (FAM-010): "Karen Hayes, daughter · (402) 555-0137". */
function formatFamilyContact(contact: FamilyContact) {
	return `${contact.name}, ${contact.relationship} · ${contact.phone}`;
}

export { formatFamilyContact, type FamilyContact };
