import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, waitFor, within } from "storybook/test";

import monitoringMeta, { Default as MonitoringDefault } from "../monitoring/monitoring.stories";
import { clearPrototypeLocation } from "../sample-data/prototype-links";
import { sampleAccounts } from "../sample-data/sample-accounts";
import { resetSpecialistRequests } from "../specialist-request/specialist-request-store";
import { SignIn } from "./sign-in";

// Signing in (PRD Sign in). The Prototype stories are Monitoring's live app, started on this page: whoever signs in sees
// only their own role's workspaces (PRD Roles ROL-020). The others show the page alone.
const meta = {
	title: "Layouts/Intercept Live/Sign in",
	component: SignIn,
	parameters: {
		layout: "fullscreen",
		docs: { source: { type: "code" } },
	},
	args: { onContinue: fn(async () => false) },
} satisfies Meta<typeof SignIn>;

export default meta;
type Story = StoryObj<typeof meta>;
type Play = Parameters<NonNullable<Story["play"]>>[0];

/** The whole app, starting signed out. Always from this page, whatever place an earlier story left in the address. */
const prototype = {
	render: (_args, context) =>
		MonitoringDefault.render!({ ...monitoringMeta.args, defaultSignedOut: true } as never, context as never),
	beforeEach: () => clearPrototypeLocation(),
} satisfies Partial<Story>;

const signInAs = async ({ canvas, userEvent }: Pick<Play, "canvas" | "userEvent">, name: string) =>
	userEvent.click(await canvas.findByRole("button", { name: new RegExp(`^${name}`) }));
const openAccountMenu = async ({ canvas, userEvent }: Pick<Play, "canvas" | "userEvent">, name: string) => {
	await userEvent.click(await canvas.findByRole("button", { name: new RegExp(`^${name}`) }));
	return within(await screen.findByRole("menu"));
};

/** The prototype from the start: sign in with an email, or as anyone in the list. */
export const Default: Story = {
	...prototype,
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
		await expect(canvas.getByRole("textbox", { name: "Work email" })).toHaveFocus();
		await expect(canvas.queryByText("You're signed out.")).not.toBeInTheDocument();
		await expect(within(canvas.getByRole("region", { name: "Prototype: sign in as" })).getAllByRole("button")).toHaveLength(6);
		await expect(canvas.getByText("Synthetic data. No real patients.")).toBeVisible();
		await expect(document.title).toBe("Sign in");
	},
};

/** The page as the product has it, without the prototype's list. */
export const ProductPage: Story = {};

/** After signing out. */
export const SignedOut: Story = { args: { signedOut: true, accounts: sampleAccounts, onSelectAccount: fn() } };

/** An empty, a mistyped and an unknown email each say what to do; typing clears the message. */
export const Errors: Story = {
	play: async ({ canvas, userEvent, args }) => {
		const email = canvas.getByRole("textbox", { name: "Work email" });
		const next = canvas.getByRole("button", { name: "Continue" });
		await userEvent.click(next);
		await expect(await canvas.findByRole("alert")).toHaveTextContent("Enter your work email.");
		await expect(email).toHaveFocus();
		await userEvent.type(email, "joanna");
		await waitFor(() => expect(canvas.queryByRole("alert")).not.toBeInTheDocument());
		await userEvent.click(next);
		await expect(await canvas.findByRole("alert")).toHaveTextContent("Enter a complete email, like name@hospital.org.");
		await expect(args.onContinue).not.toHaveBeenCalled();
		await userEvent.type(email, "@hospital.org{Enter}");
		await expect(await canvas.findByText(/^We couldn't sign you in with this email/)).toBeInTheDocument();
		await expect(args.onContinue).toHaveBeenCalledWith("joanna@hospital.org");
		await expect(email).toHaveAttribute("aria-invalid", "true");
	},
};

/** A clinician, by email: Clinical alone, on Monitoring, with no workspace to switch to. */
export const Clinician: Story = {
	...prototype,
	play: async ({ canvas, userEvent }) => {
		await userEvent.type(await canvas.findByRole("textbox", { name: "Work email" }), "james.turner@intercept.example{Enter}");
		await expect(await canvas.findByRole("link", { name: /^Monitoring/ }, { timeout: 5000 })).toBeInTheDocument();
		await expect(canvas.queryByRole("link", { name: /^Requests/ })).not.toBeInTheDocument();
		const menu = await openAccountMenu({ canvas, userEvent }, "James Turner");
		await expect(menu.queryByText("Workspace")).not.toBeInTheDocument();
		await expect(menu.getByRole("menuitem", { name: "Start handoff" })).toBeInTheDocument();
	},
};

/**
 * Joanna Smith, an Intensivist and super admin (PRD Roles ROL-040): Monitoring first, and every workspace in the account
 * menu, the Marketplace and Administration on Intercept's side. Her shift stays hers in all three.
 */
export const SuperAdmin: Story = {
	...prototype,
	play: async ({ canvas, userEvent }) => {
		await signInAs({ canvas, userEvent }, "Joanna Smith");
		await expect(await canvas.findByRole("link", { name: /^Monitoring/ })).toBeInTheDocument();
		let menu = await openAccountMenu({ canvas, userEvent }, "Joanna Smith");
		await expect(menu.getAllByRole("menuitemradio")).toHaveLength(3);
		await userEvent.click(menu.getByRole("menuitemradio", { name: /^Marketplace/ }));
		await expect(await canvas.findByRole("heading", { level: 1, name: /requests across 5 hospitals/ })).toBeVisible();
		await waitFor(() => expect(new URL(window.location.href).searchParams.get("workspace")).toBe("marketplace"));
		await expect(new URL(window.location.href).searchParams.get("user")).toBeNull();
		menu = await openAccountMenu({ canvas, userEvent }, "Joanna Smith");
		await userEvent.click(menu.getByRole("menuitemradio", { name: /^Marketplace/ }));
		await expect(await canvas.findByRole("heading", { level: 1, name: /requests across 5 hospitals/ })).toBeVisible();
		menu = await openAccountMenu({ canvas, userEvent }, "Joanna Smith");
		await userEvent.click(menu.getByRole("menuitemradio", { name: /^Clinical/ }));
		await expect(await canvas.findByRole("link", { name: /^Monitoring/ })).toBeInTheDocument();
	},
};

/** A specialist: their Consults, one workspace. Signing out comes back here and says so. */
export const Specialist: Story = {
	...prototype,
	beforeEach: () => {
		prototype.beforeEach();
		resetSpecialistRequests();
	},
	play: async ({ canvas, userEvent }) => {
		await signInAs({ canvas, userEvent }, "Thomas Garrison");
		await expect(await canvas.findByRole("heading", { level: 1, name: "Consults" })).toBeVisible();
		await waitFor(() => expect(document.title).toBe("Consults"));
		await expect(new URL(window.location.href).searchParams.get("user")).toBe("thomas-garrison");
		await expect(new URL(window.location.href).searchParams.get("page")).toBe("consults");
		const menu = await openAccountMenu({ canvas, userEvent }, "Thomas Garrison");
		await expect(menu.queryByText("Workspace")).not.toBeInTheDocument();
		await userEvent.click(menu.getByRole("menuitem", { name: "Sign out" }));
		await expect(await canvas.findByText("You're signed out.")).toBeVisible();
	},
};

/**
 * The Operations Lead: Administration, landing on Operations, and Intercept oversight's Marketplace. No Clinical, and
 * nothing of a patient: no team on shift, handoff or patients in Ask Intercept Live.
 */
export const OperationsLead: Story = {
	...prototype,
	play: async ({ canvas, userEvent }) => {
		await signInAs({ canvas, userEvent }, "Ryan Cooper");
		await expect(await canvas.findByRole("heading", { level: 1, name: /^4 clinicians on shift/ })).toBeVisible();
		await expect(canvas.queryByRole("link", { name: /^Monitoring/ })).not.toBeInTheDocument();
		await expect(canvas.queryByRole("button", { name: "Start handoff" })).not.toBeInTheDocument();
		await expect(new URL(window.location.href).searchParams.get("user")).toBe("ryan-cooper");
		const menu = await openAccountMenu({ canvas, userEvent }, "Ryan Cooper");
		await expect(menu.queryByRole("menuitemradio", { name: /^Clinical/ })).not.toBeInTheDocument();
		await expect(menu.queryByText("My shift")).not.toBeInTheDocument();
		await userEvent.click(menu.getByRole("menuitemradio", { name: /^Marketplace/ }));
		await expect(await canvas.findByRole("heading", { level: 1, name: /requests across 5 hospitals/ })).toBeVisible();
	},
};

/** A hospital's administrator: that hospital alone, on Administration › Overview, and its side of the Marketplace. */
export const ClientAdministrator: Story = {
	...prototype,
	play: async ({ canvas, userEvent }) => {
		await signInAs({ canvas, userEvent }, "Nancy Hollis");
		await expect(await canvas.findByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
		await expect(canvas.getByText("Sidney Regional")).toBeVisible();
		const menu = await openAccountMenu({ canvas, userEvent }, "Nancy Hollis");
		await expect(menu.getAllByRole("menuitemradio")).toHaveLength(2);
		await userEvent.click(menu.getByRole("menuitemradio", { name: /^Marketplace/ }));
		await expect(await canvas.findByRole("heading", { level: 1, name: /requests at Sidney Regional/ })).toBeVisible();
		await expect(new URL(window.location.href).searchParams.get("page")).toBe("requests");
		await expect(canvas.queryByText("Alliance Community")).not.toBeInTheDocument();
	},
};

/** From the Prototype menu, without signing out: a scenario is a clinician's, so it goes back to theirs. */
export const SwitchFromPrototypeMenu: Story = {
	...prototype,
	play: async ({ canvas, userEvent }) => {
		const pick = async (name: string) => {
			await userEvent.click(await canvas.findByRole("button", { name: "Prototype" }));
			await userEvent.click(await screen.findByRole("menuitem", { name }));
		};
		await signInAs({ canvas, userEvent }, "Joanna Smith");
		await pick("View as Ryan Cooper, Operations Lead");
		await expect(await canvas.findByRole("heading", { level: 1, name: /^4 clinicians on shift/ })).toBeVisible();
		await pick("View as Thomas Garrison, MD");
		await expect(await canvas.findByRole("heading", { level: 1, name: "Consults" })).toBeVisible();
		await pick("View as Nancy Hollis, Client Administrator");
		await expect(await canvas.findByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
		await pick("Scenario 1: Heart failure");
		await expect(await canvas.findByRole("link", { name: /^Monitoring/ })).toBeInTheDocument();
		await expect(await canvas.findByRole("button", { name: /^Joanna Smith/ })).toBeVisible();
	},
};
