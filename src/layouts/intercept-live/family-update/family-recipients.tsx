import * as React from "react";
import { ChevronDownIcon, UserPlusIcon, UsersIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Avatar, AvatarFallback, AvatarGroup } from "@/components/data-display/avatar";
import { selectTriggerVariants } from "@/components/forms/select";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/overlays/dropdown-menu";
import { expandVariants, fadeVariants, useExpandClip, useMotionPreference } from "@/lib/motion";
import { cn } from "@/lib/utils";

import { AddedBadge, FamilyContactAvatar } from "../patient-details/sections/chart-section";
import { familyRelationship, formatFamilyContact, type FamilyContact } from "../shared/family-contact";

/** A contact the update can go to: the record's, or one added in Intercept (`added`, FAM-011). */
type FamilyRecipient = FamilyContact & { added?: boolean };

const recipientKey = (contact: FamilyContact) => `${contact.name}|${contact.phone}`;

/** "Karen Hayes", "Karen Hayes and Michael Hayes", "A, B and C". */
const joinNames = (contacts: FamilyContact[]) => {
	const names = contacts.map((contact) => contact.name);
	return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};

/** How many avatars the closed field shows. */
const AVATARS_SHOWN = 3;

type FamilyRecipientsProps = {
	contacts: FamilyRecipient[];
	/** The keys (`recipientKey`) of those left out: a contact added later is picked without being asked for. */
	unpicked: ReadonlySet<string>;
	onUnpickedChange: (unpicked: ReadonlySet<string>) => void;
	/** Adds **Add family member**, last in the list. It's called once the list has closed and focus is back on the field. */
	onAddContact?: () => void;
	disabled?: boolean;
};

/**
 * The family update's **To** (FAM-030): a field that opens a list of the patient's family, to pick several at once. With two or more, **All n family members** leads the list: it picks everyone, or clears everyone when all
 * are picked. Then each person (avatar, name, how they're related and their number), then **Add family member**. The
 * list stays open while picking. Closed, the field shows who's picked, one person with how they're
 * related ("Karen Hayes · Daughter"; the number is in the list). Nobody picked: the line under it asks for one.
 *
 * Select holds one value, so this is a DropdownMenu of checkbox items under a trigger with Select's look.
 */
function FamilyRecipients({ contacts, unpicked, onUnpickedChange, onAddContact, disabled }: FamilyRecipientsProps) {
	const ids = React.useId();
	const adding = React.useRef(false);
	const clip = useExpandClip();
	const { prefersReducedMotion } = useMotionPreference();
	const picked = contacts.filter((contact) => !unpicked.has(recipientKey(contact)));
	const several = contacts.length > 1;
	const all = picked.length === contacts.length;
	const everyone = `All ${contacts.length} family members`;
	const summary = !picked.length
		? "Choose who to send it to"
		: several && all
			? everyone
			: picked.length === 1
				? formatFamilyContact(picked[0])
				: joinNames(picked);
	const keepOpen = (event: Event) => event.preventDefault();

	return (
		<div className='flex flex-col'>
			<span id={`${ids}-label`} className='mb-2 text-xs text-muted-foreground'>
				To
			</span>
			{/* Not modal: the draft stays readable and scrollable while picking. */}
			<DropdownMenu modal={false}>
				<DropdownMenuTrigger asChild disabled={disabled}>
					<button
						type='button'
						id={`${ids}-trigger`}
						aria-labelledby={`${ids}-label ${ids}-trigger`}
						aria-describedby={picked.length ? undefined : `${ids}-none`}
						className={cn(selectTriggerVariants({ size: "lg" }), "w-full")}
					>
						<span className='flex min-w-0 items-center gap-2'>
							{picked.length ? (
								<AvatarGroup aria-hidden='true' className='shrink-0'>
									{picked.slice(0, AVATARS_SHOWN).map((contact) => (
										<FamilyContactAvatar key={recipientKey(contact)} contact={contact} size='xs' />
									))}
								</AvatarGroup>
							) : null}
							<span className={cn("truncate", !picked.length && "text-muted-foreground")}>{summary}</span>
						</span>
						<ChevronDownIcon aria-hidden='true' />
					</button>
				</DropdownMenuTrigger>
				<DropdownMenuContent
					align='start'
					className='w-(--radix-dropdown-menu-trigger-width)'
					onCloseAutoFocus={() => {
						// The dialog opens only now, so it returns focus to the field, not to an item that's gone.
						if (!adding.current) return;
						adding.current = false;
						onAddContact?.();
					}}
				>
					{several ? (
						<>
							<DropdownMenuCheckboxItem
								checked={all}
								onCheckedChange={() => onUnpickedChange(new Set(all ? contacts.map(recipientKey) : []))}
								onSelect={keepOpen}
							>
								<Avatar aria-hidden='true'>
									<AvatarFallback>
										<UsersIcon />
									</AvatarFallback>
								</Avatar>
								{everyone}
							</DropdownMenuCheckboxItem>
							<DropdownMenuSeparator />
						</>
					) : null}
					{contacts.map((contact) => {
						const key = recipientKey(contact);
						return (
							<DropdownMenuCheckboxItem
								key={key}
								textValue={contact.name}
								checked={!unpicked.has(key)}
								onCheckedChange={(checked) => {
									const next = new Set(unpicked);
									if (checked) next.delete(key);
									else next.add(key);
									onUnpickedChange(next);
								}}
								onSelect={keepOpen}
							>
								<FamilyContactAvatar contact={contact} />
								<span className='flex min-w-0 flex-col'>
									<span className='flex flex-wrap items-center gap-x-2 gap-y-1'>
										{contact.name}
										{contact.added ? <AddedBadge /> : null}
									</span>
									<span className='text-xs font-normal text-muted-foreground'>
										{familyRelationship(contact)} · {contact.phone}
									</span>
								</span>
							</DropdownMenuCheckboxItem>
						);
					})}
					{onAddContact ? (
						<>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								onSelect={() => {
									adding.current = true;
								}}
							>
								<Avatar aria-hidden='true'>
									<AvatarFallback>
										<UserPlusIcon />
									</AvatarFallback>
								</Avatar>
								Add family member
							</DropdownMenuItem>
						</>
					) : null}
				</DropdownMenuContent>
			</DropdownMenu>
			<AnimatePresence initial={false}>
				{picked.length ? null : (
					<motion.div
						key='none'
						{...clip}
						variants={prefersReducedMotion ? fadeVariants : expandVariants}
						initial='initial'
						animate='animate'
						exit='exit'
					>
						<p id={`${ids}-none`} className='pt-2 text-xs text-muted-foreground'>
							Pick at least one person to send it to.
						</p>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
}

export { FamilyRecipients, joinNames, recipientKey, type FamilyRecipient, type FamilyRecipientsProps };
