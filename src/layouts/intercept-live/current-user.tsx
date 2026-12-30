import * as React from "react";

import type { AvatarFallbackProps } from "@/components/data-display/avatar";

/** The signed-in clinician, as the shell has them: their avatar for the messages they send. */
type CurrentUser = {
	name: string;
	initials: string;
	src?: string;
	tone?: AvatarFallbackProps["tone"];
	/** "Intensivist", "Advanced Practice Provider (APP)", "Critical Care RN". */
	role?: string;
	/** Has every workspace, and what each role in them can do (PRD Roles ROL-040): posting a coverage gap for a hospital too. */
	superAdmin?: boolean;
};

/**
 * What the signed-in clinician may do with orders, from their role's name (PRD Patient details — Orders PDR-062): an APP's
 * supervised orders need co-signature, and an RN only reads. Anyone else is an intensivist.
 */
function clinicianRole(role?: string): "intensivist" | "app" | "rn" {
	if (/advanced practice|\bapp\b/i.test(role ?? "")) return "app";
	if (/\brn\b|nurse/i.test(role ?? "")) return "rn";
	return "intensivist";
}

const CurrentUserContext = React.createContext<CurrentUser | null>(null);

/** Intercept Live's shell provides its `user` here, so every thread can show the clinician's avatar on what they send. */
function CurrentUserProvider({ value, children }: { value: CurrentUser; children: React.ReactNode }) {
	return <CurrentUserContext.Provider value={value}>{children}</CurrentUserContext.Provider>;
}

/** The signed-in clinician; `null` outside the shell (a thread rendered on its own). */
function useCurrentUser() {
	return React.useContext(CurrentUserContext);
}

export { clinicianRole, CurrentUserProvider, useCurrentUser, type CurrentUser };
