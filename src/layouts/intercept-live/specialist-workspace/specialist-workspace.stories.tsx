import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { sampleSpecialistNetwork, sampleSpecialistRequestDrafts } from "../specialist-request/sample-data/sample-specialist-network";
import { sampleDraftRecommendation } from "../specialist-request/sample-data/sample-specialist-recommendations";
import {
	answerSpecialistOffer,
	resetSpecialistRequests,
	sendSpecialistRequest,
} from "../specialist-request/specialist-request-store";
import { SpecialistWorkspace } from "./specialist-workspace";

// Views fade in (Motion), so a check right after one opens waits until it's visible instead of reading it mid-fade.
const visible = (element: HTMLElement) => waitFor(() => expect(element).toBeVisible(), { timeout: 3000 });

// The specialist's side of a consult (PRD Specialty Care Access §4.3, §4.5): the independent clinician's Marketplace
// workspace, on Consults. In the prototype it opens from Prototype › View as specialist, over the clinician's app, with
// the consults the clinician sent; here each story sends its own first. Story-only seeding: the requests are Scenario
// 5's (Linda Shaw's stroke code) and Scenario 1's patient (Margaret Hayes's heart failure).

const specialist = (id: string) => sampleSpecialistNetwork.specialists.find((entry) => entry.id === id)!;

const linda = { id: "p31", name: "Linda Shaw", hospital: "Sidney Regional", location: "ED · Bay 4", age: 66, sex: "F", mrn: "01262093" };
const margaret = { id: "p15", name: "Margaret Hayes", hospital: "Chadron Memorial", location: "Med-Surg · Bed 4", age: 81, sex: "F" };

/** Linda Shaw's Emergent neurology request, sent to the three neurologists available now. */
function sendLindaNeurology() {
	const draft = sampleSpecialistRequestDrafts.p31;
	return sendSpecialistRequest(
		"p31",
		{
			specialty: "Neurology",
			urgency: "emergent",
			question: draft.question ?? "",
			packet: draft.packet ?? [],
			recipients: ["nolan", "sutton", "barrett"],
			sentAt: Date.now() - 40_000,
		},
		{ patient: linda, requester: "Joanna Smith", draftRecommendation: sampleDraftRecommendation },
	);
}

/** Margaret Hayes's Urgent cardiology request, accepted by Thomas Garrison, MD. */
function sendMargaretCardiology() {
	const id = sendSpecialistRequest(
		"p15",
		{
			specialty: "Cardiology",
			urgency: "urgent",
			question: "Diuretic plan overnight? Oxygen up from 2 to 4 L, creatinine 1.9 from 1.6.",
			packet: [
				{ id: "vitals", label: "Latest vitals and their trend", detail: "SpO₂ 92% on 4 L, RR 20, HR 106" },
				{ id: "labs", label: "Labs", detail: "BNP 2,400 from 1,850 · creatinine 1.9 from 1.6 · potassium 4.6" },
				{ id: "medications", label: "Medications and allergies", detail: "Furosemide 80 mg IV every 12 h · spironolactone held · allergic to codeine" },
			],
			recipients: ["garrison"],
			sentAt: Date.now() - 6 * 60_000,
		},
		{ patient: margaret, requester: "Joanna Smith", draftRecommendation: sampleDraftRecommendation },
	);
	answerSpecialistOffer("p15", id, "garrison", { accept: true });
	return id;
}

const meta = {
	title: "Layouts/Intercept Live/Specialist workspace",
	component: SpecialistWorkspace,
	parameters: {
		layout: "fullscreen",
		// The layouts' sample data is large: Storybook's generated code snippet serialized it on every load (megabytes, a
		// freeze of a few seconds while the page was in use), so the snippet is the story's source instead.
		docs: { source: { type: "code" } },
	},
	args: {
		specialist: specialist("nolan"),
		network: sampleSpecialistNetwork,
		clock: "Fri Dec 11 · 3:13 AM",
	},
} satisfies Meta<typeof SpecialistWorkspace>;

export default meta;
type Story = StoryObj<typeof meta>;

/** No offers yet: Consults is empty. */
export const Empty: Story = {
	beforeEach: () => resetSpecialistRequests(),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await visible(await canvas.findByRole("heading", { level: 1, name: "Consults" }));
		await visible(canvas.getByText("No consult offers"));
	},
};

/**
 * An Emergent offer (SCA-031): only what the specialist needs to decide, the patient's age and sex but not her name, and
 * Accept or Decline. Accepted, the consult opens on the patient and the consult packet (SCA-030).
 */
export const EmergentOffer: Story = {
	beforeEach: () => {
		resetSpecialistRequests();
		sendLindaNeurology();
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const offer = await canvas.findByRole("region", { name: "Neurology consult" });
		await visible(within(offer).getByText("Female, 66"));
		await expect(canvas.queryByText("Linda Shaw")).toBeNull();
		await visible(within(offer).getByText(/also offered to 2 other specialists/));

		await userEvent.click(within(offer).getByRole("button", { name: "Accept" }));
		await visible(await canvas.findByRole("heading", { level: 2, name: "Linda Shaw" }));
		await visible(canvas.getByRole("region", { name: "Consult packet" }));
		await visible(canvas.getByText("02:30 · NIHSS 9"));
	},
};

/** Declining asks why (SCA-031); the offer moves to Past. */
export const DeclineOffer: Story = {
	beforeEach: () => {
		resetSpecialistRequests();
		sendLindaNeurology();
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const offer = await canvas.findByRole("region", { name: "Neurology consult" });
		await userEvent.click(within(offer).getByRole("button", { name: "Decline" }));
		await userEvent.click(await within(offer).findByRole("radio", { name: "Outside my scope" }));
		await userEvent.click(within(offer).getByRole("button", { name: "Decline offer" }));
		await expect((await canvas.findAllByText("You declined: Outside my scope", { exact: false })).length).toBeGreaterThan(0);
	},
};

/**
 * Writing the recommendation (SCA-050, SCA-051): Write recommendation 1 opens the AI Notetaker's draft to edit (SCA-043);
 * Deliver recommendation sends it, signed, and the consult is Delivered, with Offer to reassess.
 */
export const WriteRecommendation: Story = {
	args: { specialist: specialist("garrison") },
	beforeEach: () => {
		resetSpecialistRequests();
		sendMargaretCardiology();
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await visible(await canvas.findByRole("heading", { level: 2, name: "Margaret Hayes" }));
		await userEvent.click(canvas.getByRole("button", { name: "Write recommendation 1" }));
		const form = await canvas.findByRole("form", { name: "Recommendation 1" });
		await visible(within(form).getByText(/Drafted by AI Notetaker/));
		await expect((within(form).getByRole("textbox", { name: "Impression" }) as HTMLTextAreaElement).value).toContain("EF 25%");
		await userEvent.click(within(form).getByRole("button", { name: "Deliver recommendation" }));

		await waitFor(() => expect(canvas.queryByRole("form", { name: "Recommendation 1" })).toBeNull());
		await visible(canvas.getByRole("heading", { name: /^Recommendation 1/ }));
		await expect(canvas.getAllByText("Delivered").length).toBeGreaterThan(0);
		await userEvent.click(canvas.getByRole("button", { name: "Offer to reassess" }));
		const offered = await canvas.findByText("Thomas Garrison, MD offered to reassess");
		await visible(offered);
	},
};
