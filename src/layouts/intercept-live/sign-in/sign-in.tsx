import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRightIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/data-display/avatar";
import { Logo } from "@/components/data-display/logo";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/forms/field";
import { Input } from "@/components/forms/input";
import type { AppHeaderUser } from "@/components/navigation/app-header";
import { Typography } from "@/components/typography/typography";
import { expandVariants, fadeVariants, useMotionPreference } from "@/lib/motion";

import type { InterceptLiveWorkspace } from "../intercept-live";
import type { ShiftHandoffSource } from "../shift-handoff/shift-handoff-data";

// Signing in (PRD Sign in). A person has one account, and its role decides what opens (PRD Roles ROL-020): the page never
// asks which role or workspace. There's no password field: the organization's own sign-in handles it (Spec §6.1).

/** Someone who can sign in, and what opens for them. Mock: in the app, the account's role gives all of it. */
type SignInAccount = {
	/** In the prototype's address (`?user=ryan-cooper`). */
	id: string;
	user: AppHeaderUser;
	/** After "View as" in the Prototype menu: "James Turner, APP". */
	label: string;
	email: string;
	/** Who they work for: "Intercept", "Sidney Regional". */
	organization: string;
	/** Their workspaces (PRD Roles ROL-020), landing on the first. Clinical alone by default. */
	workspaces?: InterceptLiveWorkspace[];
	/** A super admin (PRD Roles ROL-040): beyond the workspaces, they can post a coverage gap for a hospital. */
	superAdmin?: boolean;
	/** Their own shift's end and handoff, when it isn't the signed-in clinician's shift. */
	shiftEndsAt?: string;
	shiftHandoff?: ShiftHandoffSource;
	/** A specialist who takes consults, by id in the network: the independent clinician's Marketplace opens, on Consults. */
	specialistId?: string;
	/** A hospital's administrator, by the hospital's name: that hospital's own Administration and Marketplace open. */
	hospital?: string;
};

type SignInProps = {
	/** They came here by signing out: the page says so. */
	signedOut?: boolean;
	/** The organization's sign-in for this email. Resolves to `false` when there's none; otherwise the app opens. */
	onContinue: (email: string) => Promise<boolean>;
	/** Prototype only: the people to sign in as, one click each. Without them, there's no list. */
	accounts?: SignInAccount[];
	onSelectAccount?: (account: SignInAccount) => void;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Sign in to Intercept Live: the work email, then the organization's own sign-in. */
function SignIn({ signedOut = false, onContinue, accounts = [], onSelectAccount }: SignInProps) {
	const { prefersReducedMotion } = useMotionPreference();
	const id = React.useId();
	const [email, setEmail] = React.useState("");
	const [error, setError] = React.useState<string>();
	const [loading, setLoading] = React.useState(false);
	const inputRef = React.useRef<HTMLInputElement>(null);

	const fail = (message: string) => {
		setError(message);
		inputRef.current?.focus();
	};
	const submit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (loading) return;
		const entered = email.trim();
		if (!entered) return fail("Enter your work email.");
		if (!emailPattern.test(entered)) return fail("Enter a complete email, like name@hospital.org.");
		setError(undefined);
		setLoading(true);
		const found = await onContinue(entered);
		// Found: the app opens in this page's place.
		if (found) return;
		setLoading(false);
		fail("We couldn't sign you in with this email. Check it, or ask your administrator for access.");
	};

	const describedBy = [signedOut && `${id}-signed-out`, `${id}-help`, error && `${id}-error`].filter(Boolean).join(" ");

	return (
		<div className='flex min-h-screen flex-col items-center bg-background-subtle px-6 py-12'>
			<main className='my-auto flex w-full max-w-[420px] flex-col gap-8'>
				<Logo className='self-center' />
				<div className='flex flex-col gap-6 rounded-card border border-border bg-card p-6'>
					<div className='flex flex-col gap-1'>
						<Typography as='h1' size='2xl' weight='semibold'>
							Sign in
						</Typography>
						{signedOut ? (
							<p id={`${id}-signed-out`} className='text-sm text-muted-foreground'>
								You're signed out.
							</p>
						) : null}
					</div>
					<form noValidate onSubmit={submit} className='flex flex-col gap-4'>
						<Field data-invalid={error ? "true" : undefined}>
							<FieldLabel htmlFor={`${id}-email`}>Work email</FieldLabel>
							<Input
								ref={inputRef}
								id={`${id}-email`}
								type='email'
								name='email'
								size='lg'
								autoComplete='username'
								autoFocus
								placeholder='name@hospital.org'
								value={email}
								onChange={(event) => {
									setEmail(event.target.value);
									setError(undefined);
								}}
								readOnly={loading}
								aria-invalid={error ? "true" : undefined}
								aria-describedby={describedBy}
							/>
							<AnimatePresence initial={false}>
								{error ? (
									<motion.div
										key='error'
										variants={prefersReducedMotion ? fadeVariants : expandVariants}
										initial='initial'
										animate='animate'
										exit='exit'
										className='overflow-hidden'
									>
										<FieldError id={`${id}-error`}>{error}</FieldError>
									</motion.div>
								) : null}
							</AnimatePresence>
							<FieldDescription id={`${id}-help`}>You'll finish signing in with your organization.</FieldDescription>
						</Field>
						<Button type='submit' size='lg' className='w-full' loading={loading}>
							Continue
						</Button>
					</form>
				</div>

				{accounts.length && onSelectAccount ? (
					<section aria-labelledby={`${id}-accounts`} className='flex flex-col gap-2'>
						<h2 id={`${id}-accounts`} className='px-3 text-sm font-medium text-muted-foreground'>
							Prototype: sign in as
						</h2>
						<ul className='flex flex-col'>
							{accounts.map((account) => (
								<li key={account.id}>
									<button
										type='button'
										disabled={loading}
										onClick={() => onSelectAccount(account)}
										className='group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed'
									>
										<Avatar size='md' aria-hidden='true'>
											{account.user.src ? <AvatarImage src={account.user.src} alt='' /> : null}
											<AvatarFallback tone={account.user.tone}>{account.user.initials}</AvatarFallback>
										</Avatar>
										<span className='flex min-w-0 flex-1 flex-col'>
											<span className='truncate text-sm font-semibold'>{account.user.name}</span>
											<span className='truncate text-sm text-muted-foreground'>
												{[account.user.role, account.organization].filter(Boolean).join(" · ")}
											</span>
										</span>
										<ChevronRightIcon
											aria-hidden='true'
											className='size-4 shrink-0 text-icon-subtle transition-colors group-hover:text-icon'
										/>
									</button>
								</li>
							))}
						</ul>
					</section>
				) : null}
				{accounts.length ? (
					// The one place the prototype says so on screen (PRD App header HDR-010).
					<p className='text-center text-sm text-muted-foreground'>Synthetic data. No real patients.</p>
				) : null}
			</main>
		</div>
	);
}

export { SignIn, type SignInAccount, type SignInProps };
