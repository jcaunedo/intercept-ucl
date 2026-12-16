import type { AvatarTone } from "./patient-avatar";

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

/** Tells a patient's contacts apart: the record gives them no id. */
const familyContactKey = (contact: FamilyContact) => `${contact.name}|${contact.phone}`;

// By the first contact's tone, the order a family's tones are dealt in: each next one is the tone farthest from all those
// before it (distance in OKLab between theme.css's `--avatar-*` fills, so hue and lightness both count). Any four in a
// row are at least 0.21 apart; look-alikes (two greens, two blues) are 0.11. Work them out again when a fill changes.
const toneSpread: Record<AvatarTone, AvatarTone[]> = {
	1: [1, 8, 9, 7, 10, 3, 5, 4, 2, 6],
	2: [2, 7, 10, 5, 1, 3, 9, 4, 8, 6],
	3: [3, 8, 10, 5, 1, 7, 9, 4, 2, 6],
	4: [4, 3, 10, 9, 1, 7, 2, 5, 8, 6],
	5: [5, 1, 2, 7, 10, 3, 9, 4, 8, 6],
	6: [6, 9, 3, 8, 7, 5, 4, 2, 10, 1],
	7: [7, 8, 1, 5, 10, 3, 9, 4, 2, 6],
	8: [8, 3, 10, 5, 1, 7, 9, 4, 2, 6],
	9: [9, 10, 8, 3, 1, 7, 5, 4, 2, 6],
	10: [10, 9, 8, 3, 1, 7, 5, 4, 2, 6],
};

/** A tone from a name alone: where a family's dealing starts, so one-contact families don't all get the same color. */
function nameTone(name: string): AvatarTone {
	let hash = 0;
	for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
	return ((hash % 10) + 1) as AvatarTone;
}

/**
 * A contact's avatar (FAM-011): their initials ("KH") and their color within `family`, all the patient's contacts in
 * order (the record's, then those added). No two share a color, up to ten, and they differ as much as the ten tones
 * allow. Always pass the whole family, even where only some show, so a person keeps their color everywhere; someone added
 * goes last, so nobody else's changes.
 */
function familyContactAvatar(contact: FamilyContact, family: FamilyContact[]): { initials: string; tone: AvatarTone } {
	const words = contact.name.trim().split(/\s+/);
	const initials = `${words[0]?.[0] ?? ""}${words.length > 1 ? (words[words.length - 1][0] ?? "") : ""}`.toUpperCase();
	const index = family.findIndex((other) => familyContactKey(other) === familyContactKey(contact));
	if (index < 0) return { initials, tone: nameTone(contact.name) };
	const order = toneSpread[nameTone(family[0].name)];
	return { initials, tone: order[index % order.length] };
}

/** "Daughter", from the record's lowercase relationship. */
const familyRelationship = (contact: FamilyContact) => contact.relationship.charAt(0).toUpperCase() + contact.relationship.slice(1);

/** A contact in the family update's To (FAM-030): "Karen Hayes · Daughter". Their number shows in its list. */
function formatFamilyContact(contact: FamilyContact) {
	return `${contact.name} · ${familyRelationship(contact)}`;
}

export { familyContactAvatar, familyContactKey, familyRelationship, formatFamilyContact, type FamilyContact };
