import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

import { sampleFamilyContacts } from "../sample-data/sample-family-contacts";
import { FamilyPhone, FamilyUpdate } from "./family-update";
import type { FamilyUpdateHistoryEntry, SentFamilyUpdate } from "./family-update-store";
import { sampleDraftFamilyUpdate } from "./sample-data/sample-family-updates";

// Margaret Hayes's family update (PRD Family update), each state of the panel's body at the panel's width, and the
// family's phone. The patient's page wires it to the store (`PatientFamilyUpdatePanel`); these show the states alone.

const [karen] = sampleFamilyContacts.p15;
/** A contact added in Intercept (FAM-011). */
const michael = { name: "Michael Hayes", relationship: "son", phone: "(402) 555-0182", language: "English", added: true };
const susan = { name: "Susan Hayes", relationship: "daughter", phone: "(402) 555-0183", language: "English", added: true };
const brian = { name: "Brian Hayes", relationship: "brother", phone: "(308) 555-0184", language: "English", added: true };
const draft = sampleDraftFamilyUpdate("p15", { clinicalStatus: { status: "improving" } } as Parameters<typeof sampleDraftFamilyUpdate>[1])!;
const sixTwelve = new Date(2026, 11, 14, 6, 12).getTime();

const meta = {
	title: "Layouts/Intercept Live/Family update",
	component: FamilyUpdate,
	parameters: {
		layout: "centered",
		// The layouts' sample data is large: Storybook's generated code snippet serialized it on every load (megabytes, a
		// freeze of a few seconds while the page was in use), so the snippet is the story's source instead.
		docs: { source: { type: "code" } },
	},
	// At the panel's width and height, except the phone (`panelFrame: false`).
	decorators: [
		(Story, context) =>
			context.parameters.panelFrame === false ? (
				<Story />
			) : (
				<div className='flex h-[760px] w-[416px] flex-col border border-border bg-background'>
					<Story />
				</div>
			),
	],
	args: {
		patientFirstName: "Margaret",
		hospital: "Chadron Memorial",
		contacts: [karen],
		draft,
		onEdit: fn(),
		onSend: fn(),
		onDecline: fn(),
		onStop: fn(),
	},
} satisfies Meta<typeof FamilyUpdate>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Drafting: Intercept Live reads the record; Stop lets the clinician write it instead. */
export const Drafting: Story = {
	args: { state: { status: "drafting" } },
};

/** The draft, as Intercept Live wrote it, with its sources, Send update and Don't send (FAM-030). */
export const Draft: Story = {
	args: { state: { status: "draft", text: draft.text, drafted: draft.text } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByText("Karen Hayes · Daughter")).toBeVisible();
		await expect(canvas.getByRole("textbox", { name: "Update to Karen Hayes" })).toHaveValue(draft.text);
		await expect(canvas.getByText(/Drafted by Intercept from the chart\. Edit it before sending\./)).toBeVisible();
		await expect(canvas.getByRole("region", { name: "Sources" })).toBeVisible();
	},
};

/** Edited: the note under the field says so, and the update is recorded as Sent edited (FAM-004). */
export const Edited: Story = {
	args: { state: { status: "draft", text: `${draft.text} Thank you for checking in.`, drafted: draft.text } },
};

/** Don't send asks why first; Other needs a note (FAM-040). Nothing goes out. */
export const DontSend: Story = {
	args: { state: { status: "draft", text: draft.text, drafted: draft.text } },
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Don't send" }));
		const confirm = canvas.getByRole("button", { name: "Don't send" });
		await expect(confirm).toBeDisabled();
		await userEvent.click(canvas.getByRole("radio", { name: "Family already updated" }));
		await userEvent.click(confirm);
		await expect(args.onDecline).toHaveBeenCalledWith("already-updated", undefined);
	},
};

/** Sent: to whom and when, how it was sent, and whether the family has opened it (FAM-040, FAM-041). */
export const Sent: Story = {
	args: { state: { status: "sent", text: draft.text, edited: true, at: sixTwelve, openedAt: sixTwelve + 8 * 60_000, to: [karen] } },
};

/**
 * Several family members (FAM-011, FAM-030): To opens the list, all picked to start. All 4 family members picks everyone
 * or clears everyone, each person goes on or off, and the list stays open meanwhile. The update goes to those picked, and
 * Send update needs one. Add family member is last.
 */
export const SeveralContacts: Story = {
	args: {
		contacts: [karen, michael, susan, brian],
		onAddContact: fn(),
		state: { status: "draft", text: draft.text, drafted: draft.text },
	},
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		const body = within(document.body);
		const to = canvas.getByRole("button", { name: "To All 4 family members" });
		await expect(canvas.getByRole("textbox", { name: "Update to all 4 family members" })).toBeVisible();

		await userEvent.click(to);
		const all = await body.findByRole("menuitemcheckbox", { name: "All 4 family members" });
		const person = (name: RegExp) => body.getByRole("menuitemcheckbox", { name });
		await expect(all).toBeChecked();
		await expect(person(/^Karen Hayes/)).toBeChecked();
		await expect(person(/^Michael Hayes.*Added in Intercept/)).toBeChecked();

		// Clearing All clears everyone: nobody to send to.
		await userEvent.click(all);
		await expect(person(/^Karen Hayes/)).not.toBeChecked();
		await expect(canvas.getByRole("button", { name: "Send update" })).toBeDisabled();
		await waitFor(() => expect(canvas.getByText("Pick at least one person to send it to.")).toBeVisible());

		// Two of the four, by name.
		await userEvent.click(person(/^Karen Hayes/));
		await userEvent.click(person(/^Michael Hayes/));
		await expect(all).not.toBeChecked();
		await expect(to).toHaveTextContent("Karen Hayes and Michael Hayes");

		// Add family member is last: it closes the list and opens the form.
		const items = body.getByRole("menu").querySelectorAll("[role^=menuitem]");
		await expect(items[items.length - 1]).toHaveTextContent("Add family member");
		await userEvent.click(body.getByRole("menuitem", { name: "Add family member" }));
		await waitFor(() => expect(args.onAddContact).toHaveBeenCalledOnce());
		await waitFor(() => expect(body.queryByRole("menu")).toBeNull());

		await userEvent.click(canvas.getByRole("button", { name: "Send update" }));
		await expect(args.onSend).toHaveBeenCalledWith([karen, michael]);
	},
};

/** Sent to several: To lists who it went to. */
export const SentToSeveral: Story = {
	args: { contacts: [karen, michael], state: { status: "sent", text: draft.text, edited: false, at: sixTwelve, to: [karen, michael] } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByText(/^Sent to Karen Hayes and Michael Hayes · /)).toBeVisible();
		await expect(canvas.queryByRole("checkbox")).toBeNull();
	},
};

/** Not sent, with its reason, who and when; the draft is kept on the record (FAM-040). */
export const NotSent: Story = {
	args: { state: { status: "not-sent", text: draft.text, reason: "already-updated", at: sixTwelve } },
};

/** Couldn't draft: an empty field the clinician fills and sends. */
export const CouldntDraft: Story = {
	args: { state: { status: "draft", text: "", drafted: "" }, draft: undefined },
};

/**
 * Couldn't send (FAM-041): the text message didn't go out. Nothing reached the family; the draft is kept, said above the
 * buttons, and Send update reads Try again.
 */
export const CouldntSend: Story = {
	args: { state: { status: "draft", text: draft.text, drafted: draft.text, failed: true } },
	play: async ({ canvas, args, userEvent }) => {
		await expect(canvas.getByRole("alert")).toHaveTextContent("Couldn't send the update. Try again.");
		await expect(canvas.getByRole("textbox", { name: "Update to Karen Hayes" })).toHaveValue(draft.text);
		await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
		await expect(args.onSend).toHaveBeenCalledWith([karen]);
	},
};

/** No contact on record: nothing to send, and Intercept Live doesn't edit the contact (FAM-010). */
export const NoContact: Story = {
	args: { contacts: [], state: undefined },
};

const sent: SentFamilyUpdate[] = [
	{
		id: "family-update-1",
		patientId: "p15",
		patientName: "Margaret Hayes",
		to: [karen],
		from: draft.from,
		sentBy: "Joanna Smith",
		hospital: draft.hospital,
		callNumber: draft.callNumber,
		text: draft.text,
		edited: false,
		at: sixTwelve,
	},
];

/** Earlier updates, newest first: one not sent, then three sent, as a morning and a night of Scenario 1 left them. */
const earlier: FamilyUpdateHistoryEntry[] = [
	{
		kind: "not-sent",
		id: "family-update-4",
		patientId: "p15",
		text: draft.text,
		reason: "already-updated",
		by: "Joanna Smith",
		at: new Date(2026, 11, 14, 4, 30).getTime(),
	},
	{ kind: "sent", ...sent[0], id: "family-update-3", at: new Date(2026, 11, 14, 2, 5).getTime(), openedAt: new Date(2026, 11, 14, 2, 9).getTime() },
	{ kind: "sent", ...sent[0], id: "family-update-2", sentBy: "James Turner", at: new Date(2026, 11, 13, 21, 0).getTime() },
	{ kind: "sent", ...sent[0], id: "family-update-1", at: new Date(2026, 11, 13, 14, 15).getTime(), openedAt: new Date(2026, 11, 13, 14, 40).getTime() },
];

/**
 * The panel's History (FAM-070) under the update just sent: the earlier ones, newest first, the latest three until Show
 * all, each with who and when, its text in two lines until Show more; New update starts the next.
 */
export const History: Story = {
	args: {
		state: { status: "sent", text: draft.text, edited: false, at: sixTwelve, to: [karen] },
		history: [{ kind: "sent", ...sent[0], id: "family-update-5" }, ...earlier],
		onNewUpdate: fn(),
	},
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		const history = within(canvas.getByRole("region", { name: "History" }));
		// The update in hand isn't repeated: four earlier ones, three shown.
		await expect(history.getAllByRole("listitem")).toHaveLength(3);
		await expect(history.getByText("Not sent · Family already updated")).toBeVisible();
		await userEvent.click(history.getByRole("button", { name: "Show all · 4" }));
		await expect(history.getAllByRole("listitem")).toHaveLength(4);
		await expect(history.getByText(/^James Turner · /)).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "New update" }));
		await expect(args.onNewUpdate).toHaveBeenCalled();
	},
};

/**
 * The family's phone (FAM-060): the text message with the secure link; opening it shows the update, who sent it and
 * when, and Call the nurses' station. Nothing else from the record.
 */
export const FamilysPhone: Story = {
	render: () => <FamilyPhone updates={sent} />,
	parameters: { panelFrame: false },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: /^intercept\.live\/u\// }));
		await expect(canvas.getByRole("heading", { name: "Update about Margaret Hayes" })).toBeVisible();
		await expect(canvas.getByRole("link", { name: "Call the nurses' station, (308) 555-0100" })).toBeVisible();
		await expect(canvas.getByText("Sent with Intercept Live")).toBeVisible();
	},
};
