import * as React from "react";
import { ArrowLeftIcon, MessageCirclePlusIcon, XIcon } from "lucide-react";

import { Avatar, AvatarBadge, AvatarFallback, AvatarImage, type AvatarFallbackProps } from "@/components/data-display/avatar";
import { Button } from "@/components/buttons/button";
import { ChatComposer } from "@/components/forms/chat-composer";
import { cn } from "@/lib/utils";

/** Someone the clinician can write to (PRD Messages MSG-025), as the To field lists them. */
type NewMessagePerson = {
	id: string;
	/** "Kelly Ortiz, RN". */
	label: string;
	/** "Bedside nurse · Sidney Regional". */
	detail: string;
	initials: string;
	photo?: string;
	tone?: AvatarFallbackProps["tone"];
	presence?: "online" | "away" | "offline";
	/** The patients whose care team they're on, or whom a conversation with them is about: listed first under About. */
	patientIds: string[];
};

/** A patient a new message can be about, as the About field lists them. */
type NewMessagePatient = {
	id: string;
	/** "Miller, Sarah". */
	name: string;
	/** "Sarah Miller", for sentences. */
	sentenceName: string;
	/** "MICU · Bed 11". */
	place: string;
	initials: string;
	photo?: string;
	tone?: AvatarFallbackProps["tone"];
};

/** Who and what the new message is about so far: either can be missing. */
type NewMessageDraft = { toId?: string; patientId?: string };

type NewMessageProps = {
	draft: NewMessageDraft;
	onDraftChange: (draft: NewMessageDraft) => void;
	/** Everyone the clinician can write to; with a patient picked, their care team comes first. */
	people: NewMessagePerson[];
	/** Every patient a message can be about; with a person picked, theirs come first. */
	patients: NewMessagePatient[];
	/** A conversation with the picked person about the picked patient exists: the message goes there. */
	existing: boolean;
	/** Sends the first message (trimmed, never empty). */
	onSend: (text: string) => void;
	/** Discards the new message (the ×). */
	onDiscard: () => void;
	/** Back to the list, below md. */
	onBack: () => void;
	/** Where focus goes when it opens: the To field, or the message box when the person is already picked. */
	autoFocus?: "to" | "message";
	/** The picked patient can't be removed: a patient's own Messages tab, where every message is about them. */
	patientLocked?: boolean;
	className?: string;
};

/**
 * A new message (PRD Messages MSG-025), in the conversation's column: To (who, required), About (the patient, optional:
 * none for a message about no patient), then the message box. Each field is a combobox over its list, filtered as the
 * clinician types; a pick shows as a chip with ×, and Backspace in the empty field removes it. Sending starts the
 * conversation, or goes to the one that already exists for that person and patient.
 */
function NewMessage({
	draft,
	onDraftChange,
	people,
	patients,
	existing,
	onSend,
	onDiscard,
	onBack,
	autoFocus = "to",
	patientLocked = false,
	className,
}: NewMessageProps) {
	const to = people.find((person) => person.id === draft.toId);
	const about = patients.find((patient) => patient.id === draft.patientId);
	const composerRef = React.useRef<HTMLDivElement>(null);
	const aboutRef = React.useRef<HTMLInputElement>(null);
	const [message, setMessage] = React.useState("");
	const focusComposer = () => composerRef.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
	React.useEffect(() => {
		if (autoFocus === "message") focusComposer();
		// Only when it opens.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	// The picked patient's care team first, then everyone else; the picked person's patients first, then the rest.
	const peopleOptions: ComboOption[] = people.map((person) => ({
		id: person.id,
		search: `${person.label} ${person.detail}`,
		group: about ? (person.patientIds.includes(about.id) ? `${about.sentenceName}'s care team` : "Everyone else") : undefined,
		content: <PersonOption person={person} />,
	}));
	const patientOptions: ComboOption[] = patients.map((patient) => ({
		id: patient.id,
		search: `${patient.name} ${patient.sentenceName} ${patient.place}`,
		group: to ? (to.patientIds.includes(patient.id) ? `${to.label.split(",")[0]}'s patients` : "Other patients") : undefined,
		content: <PatientOption patient={patient} />,
	}));
	const byGroup = (options: ComboOption[], first?: (option: ComboOption) => boolean) =>
		first ? [...options.filter(first), ...options.filter((option) => !first(option))] : options;

	const send = (text: string) => {
		if (!to) return;
		onSend(text);
		setMessage("");
	};
	const hint = !to
		? patientLocked && about
			? `Pick who to write to about ${about.sentenceName}.`
			: "Pick who to write to. Add the patient it's about, or leave it blank for a message about no patient."
		: existing
			? `You already have a conversation with ${to.label}${about ? ` about ${about.sentenceName}` : " about no patient"}. Your message goes there.`
			: `New conversation with ${to.label}${about ? ` about ${about.sentenceName}` : " about no patient"}.`;

	return (
		<section aria-label='New message' className={cn("flex min-w-0 flex-1 flex-col", className)}>
			<div className='flex shrink-0 items-center gap-2 border-b border-border py-3 pr-4 pl-6'>
				<Button variant='ghost' size='icon-md' aria-label='Back to conversations' onClick={onBack} className='-ml-2 md:hidden'>
					<ArrowLeftIcon aria-hidden='true' />
				</Button>
				<h2 className='min-w-0 flex-1 truncate text-xl font-semibold text-foreground'>New message</h2>
				<Button variant='ghost' size='icon-md' aria-label='Discard new message' onClick={onDiscard} className='text-icon'>
					<XIcon aria-hidden='true' />
				</Button>
			</div>
			<ComboField
				label='To'
				placeholder='Name, role or hospital'
				options={byGroup(peopleOptions, about ? (option) => option.group !== "Everyone else" : undefined)}
				picked={to ? { label: to.label, avatar: <PersonAvatar person={to} size='xs' /> } : undefined}
				onPick={(id) => {
					onDraftChange({ ...draft, toId: id });
					// Next: the patient, unless one is picked already; then the message.
					window.requestAnimationFrame(() => (about ? focusComposer() : aboutRef.current?.focus()));
				}}
				onClear={() => onDraftChange({ ...draft, toId: undefined })}
				autoFocus={autoFocus === "to"}
				emptyText='No one matches'
			/>
			<ComboField
				label='About'
				placeholder='Patient (optional)'
				options={byGroup(patientOptions, to ? (option) => option.group !== "Other patients" : undefined)}
				picked={about ? { label: about.name, avatar: <PatientAvatar patient={about} /> } : undefined}
				onPick={(id) => {
					onDraftChange({ ...draft, patientId: id });
					window.requestAnimationFrame(focusComposer);
				}}
				onClear={patientLocked ? undefined : () => onDraftChange({ ...draft, patientId: undefined })}
				inputRef={aboutRef}
				emptyText='No patient matches'
			/>
			<div className='flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center'>
				<MessageCirclePlusIcon aria-hidden className='size-5 text-icon-subtle' />
				<p aria-live='polite' data-slot='new-message-hint' className='max-w-sm text-sm text-muted-foreground'>
					{hint}
				</p>
			</div>
			<div ref={composerRef} className='mx-auto flex w-full max-w-3xl shrink-0 flex-col px-6 pb-2'>
				<ChatComposer
					value={message}
					onValueChange={setMessage}
					onSubmit={send}
					disabled={!to}
					placeholder={!to ? "Pick who to write to first" : about ? `Message about ${about.sentenceName}…` : "Send a message…"}
					label={to ? `Message ${to.label}` : "Message"}
					dictation
				/>
				<p className='mt-4 text-center text-xs text-muted-foreground'>Replies go back through each hospital's messaging</p>
			</div>
		</section>
	);
}

/** One choice in a field's list: what it's found by, its group heading (with a pick in the other field) and its row. */
type ComboOption = { id: string; search: string; group?: string; content: React.ReactNode };

/**
 * A field's row: its label, then the pick as a chip with × or a text field that lists the matching choices under it
 * (a combobox: arrows move, Enter picks, Escape closes the list, then clears what was typed).
 */
function ComboField({
	label,
	placeholder,
	options,
	picked,
	onPick,
	onClear,
	autoFocus,
	inputRef,
	emptyText,
}: {
	label: string;
	placeholder: string;
	options: ComboOption[];
	picked?: { label: string; avatar: React.ReactNode };
	onPick: (id: string) => void;
	/** Removes the pick (its ×). Without it the pick stays: no ×, and Backspace leaves it. */
	onClear?: () => void;
	autoFocus?: boolean;
	inputRef?: React.RefObject<HTMLInputElement | null>;
	emptyText: string;
}) {
	const id = React.useId();
	const listId = `${id}-list`;
	const ownRef = React.useRef<HTMLInputElement>(null);
	const input = inputRef ?? ownRef;
	const [query, setQuery] = React.useState("");
	const [open, setOpen] = React.useState(false);
	const [active, setActive] = React.useState(0);
	const needle = query.trim().toLowerCase();
	const shown = (needle ? options.filter((option) => option.search.toLowerCase().includes(needle)) : options).slice(0, 50);
	const activeOption = shown[Math.min(active, shown.length - 1)];

	const pick = (optionId: string) => {
		onPick(optionId);
		setQuery("");
		setOpen(false);
	};
	const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			if (!open) return setOpen(true);
			const step = event.key === "ArrowDown" ? 1 : -1;
			setActive((index) => (shown.length ? (index + step + shown.length) % shown.length : 0));
		} else if (event.key === "Enter") {
			if (open && activeOption) {
				event.preventDefault();
				pick(activeOption.id);
			}
		} else if (event.key === "Escape") {
			if (open) {
				event.preventDefault();
				setOpen(false);
			} else if (query) {
				event.preventDefault();
				setQuery("");
			}
		}
	};

	return (
		<div className='relative flex min-h-12 shrink-0 items-center gap-3 border-b border-border px-6 py-2'>
			<label htmlFor={id} className='w-12 shrink-0 text-sm text-muted-foreground'>
				{label}
			</label>
			{picked ? (
				<span
					className={cn(
						"inline-flex h-7 min-w-0 items-center gap-1.5 rounded-full bg-muted pl-1 text-sm font-medium text-foreground",
						onClear ? "pr-0.5" : "pr-2.5",
					)}
				>
					{picked.avatar}
					<span id={id} className='truncate'>
						{picked.label}
					</span>
					{onClear ? (
						<Button
							variant='ghost'
							size='icon-xs'
							aria-label={`Remove ${picked.label}`}
							onClick={() => {
								onClear();
								window.requestAnimationFrame(() => input.current?.focus());
							}}
							className='rounded-full text-icon-subtle hover:text-icon'
						>
							<XIcon aria-hidden='true' />
						</Button>
					) : null}
				</span>
			) : (
				<input
					ref={input}
					id={id}
					role='combobox'
					aria-expanded={open}
					aria-controls={listId}
					aria-autocomplete='list'
					aria-activedescendant={open && activeOption ? `${listId}-${activeOption.id}` : undefined}
					autoComplete='off'
					// Opening a new message starts here (`autoFocus`), as a compose window does.
					// eslint-disable-next-line jsx-a11y/no-autofocus
					autoFocus={autoFocus}
					value={query}
					placeholder={placeholder}
					onChange={(event) => {
						setQuery(event.target.value);
						setActive(0);
						setOpen(true);
					}}
					onFocus={() => setOpen(true)}
					// Late, so a click on a choice lands before the list closes.
					onBlur={() => window.setTimeout(() => setOpen(false), 120)}
					onKeyDown={onKeyDown}
					className='min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground'
				/>
			)}
			{open && !picked ? (
				<ul
					id={listId}
					role='listbox'
					aria-label={label}
					className='absolute top-full right-4 left-4 z-(--z-floating) mt-1 max-h-80 overflow-y-auto rounded-menu border border-border-defined bg-popover p-1 text-popover-foreground shadow-2xl'
				>
					{shown.length ? (
						shown.map((option, index) => (
							<React.Fragment key={option.id}>
								{option.group && option.group !== shown[index - 1]?.group ? (
									<li role='presentation' className='px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground'>
										{option.group}
									</li>
								) : null}
								<li
									id={`${listId}-${option.id}`}
									role='option'
									aria-selected={option === activeOption}
									// Keeps focus in the field, so the list doesn't close before the pick.
									onMouseDown={(event) => event.preventDefault()}
									onMouseEnter={() => setActive(index)}
									onClick={() => pick(option.id)}
									className={cn("cursor-pointer rounded-lg px-2 py-1.5", option === activeOption && "bg-accent")}
								>
									{option.content}
								</li>
							</React.Fragment>
						))
					) : (
						<li role='presentation' className='px-2 py-3 text-sm text-muted-foreground'>
							{emptyText}
						</li>
					)}
				</ul>
			) : null}
		</div>
	);
}

/** A person's avatar with their presence dot (none while away), as the conversation rows show it. */
function PersonAvatar({ person, size = "sm" }: { person: NewMessagePerson; size?: "xs" | "sm" }) {
	return (
		<Avatar size={size}>
			{person.photo ? <AvatarImage src={person.photo} alt='' /> : null}
			<AvatarFallback tone={person.tone}>{person.initials}</AvatarFallback>
			{person.presence && person.presence !== "away" ? <AvatarBadge presence={person.presence} /> : null}
		</Avatar>
	);
}

function PatientAvatar({ patient, size = "xs" }: { patient: NewMessagePatient; size?: "xs" | "sm" }) {
	return (
		<Avatar size={size}>
			{patient.photo ? <AvatarImage src={patient.photo} alt='' /> : null}
			<AvatarFallback tone={patient.tone}>{patient.initials}</AvatarFallback>
		</Avatar>
	);
}

function PersonOption({ person }: { person: NewMessagePerson }) {
	return (
		<span className='flex items-center gap-2'>
			<PersonAvatar person={person} />
			<span className='flex min-w-0 flex-col'>
				<span className='truncate text-sm font-semibold'>{person.label}</span>
				<span className='truncate text-xs text-muted-foreground'>
					{person.detail}
					{person.presence === "away" ? " · Away" : person.presence === "offline" ? " · Offline" : ""}
				</span>
			</span>
		</span>
	);
}

function PatientOption({ patient }: { patient: NewMessagePatient }) {
	return (
		<span className='flex items-center gap-2'>
			<PatientAvatar patient={patient} size='sm' />
			<span className='flex min-w-0 flex-col'>
				<span className='truncate text-sm font-semibold'>{patient.name}</span>
				{patient.place ? <span className='truncate text-xs text-muted-foreground'>{patient.place}</span> : null}
			</span>
		</span>
	);
}

export { NewMessage, type NewMessageDraft, type NewMessagePatient, type NewMessagePerson, type NewMessageProps };
