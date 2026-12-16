/**
 * Someone in a patient's family who can get updates, from the hospital's record (PRD Family update FAM-010): the
 * designated contact, or another family member on the record. Intercept Live reads them and never edits them; a patient
 * with none has no contact on record.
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
	/** Their photo, when the record has one; most don't, so their initials show. */
	photo?: string;
};

type AvatarTone = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/**
 * A contact's avatar (FAM-011): their initials ("KH") and a color from their name, so the same person keeps the same
 * color wherever they show and a family's contacts don't all share one.
 */
function familyContactAvatar(contact: FamilyContact): { initials: string; tone: AvatarTone } {
	const words = contact.name.trim().split(/\s+/);
	const initials = `${words[0]?.[0] ?? ""}${words.length > 1 ? (words[words.length - 1][0] ?? "") : ""}`.toUpperCase();
	let hash = 0;
	for (const char of contact.name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
	return { initials, tone: ((hash % 10) + 1) as AvatarTone };
}

/** "Daughter", from the record's lowercase relationship. */
const familyRelationship = (contact: FamilyContact) => contact.relationship.charAt(0).toUpperCase() + contact.relationship.slice(1);

/** A contact in the family update's To (FAM-030): "Karen Hayes · Daughter". Their number shows in its list. */
function formatFamilyContact(contact: FamilyContact) {
	return `${contact.name} · ${familyRelationship(contact)}`;
}

export { familyContactAvatar, familyRelationship, formatFamilyContact, type FamilyContact };
