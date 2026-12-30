---
requirements: [WF-01, PD-10, DU-05]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 29, 2026
Created by: Julio Caunedo
Last updated: Dec 29, 2026
Latest update: The Operations Lead signs in to Administration › Operations instead of the Marketplace's Requests (SGN-030). Why: Intercept's Administration pages are built.
Recent updates: Created earlier on Dec 29, 2026. The same day, Joanna Smith came to sign in with all three workspaces, as an Intensivist and super admin (SGN-020, SGN-030), and a link came to open a page of the specialist's or the hospital administrator's own app too (SGN-032).
Scope: Signing in to Intercept Live: the Sign in page (`SignIn`, src/layouts/intercept-live/sign-in/), the organization's own sign-in after it, where each role lands, signing out, and how the prototype signs in as someone. What each role has is PRD Roles; the check before signing out on shift is PRD Account menu and PRD Shift handoff. Sources: the System Specification §6.1 to §6.3, the Requirements Specification §4 and WF-01.
Purpose: Gives signing in one home, so every role enters by the same page and sees only what its role has.
-->

# PRD — Sign in

**Product:** Intercept Live — Virtual Care OS  
**Module:** Identity and Authentication (Spec §6.1), with Authorization and Role Management (§6.3)  
**Location:** the first page for anyone not signed in, and where Sign out leads  
**Audience:** everyone with an account: Intensivists, APPs, Critical Care RNs, specialists and Independent Clinicians, Operations Leads, System Administrators, Client Administrators and Client Managers  
**Description:** One page where everyone signs in with their work email; their role decides what opens.  
**Source:** `src/layouts/intercept-live/sign-in/sign-in.tsx` (`SignIn`), shown by `src/layouts/intercept-live/intercept-live.tsx`; `src/layouts/intercept-live/hospital-workspace/hospital-workspace.tsx` (`HospitalWorkspace`: the Client Administrator's side); `src/layouts/intercept-live/sample-data/sample-accounts.ts` (the prototype's people)  
**Status:** Draft. Not drawn in Figma. Sign-in is simulated in the prototype (Requirements §4)  
**Last updated:** December 29, 2026

---

## 1. Overview

Intercept Live is one product with one sign-in. An intensivist at Intercept, a cardiologist who takes consults and a hospital's administrator all start on the same page, and each one opens a different Intercept Live: their own role's workspaces and nothing else.

The person never picks a role or a workspace to sign in. The role comes with the account, given by whoever manages it ([roles.md](roles.md), "ROL-014 — Who gives someone a role"), so nobody can choose their way into something they don't have.

ℹ️ Related specs: which workspaces each role has and where it lands is in [roles.md](roles.md) ("ROL-020 — Which workspaces each role has"); switching between them in [account-menu.md](account-menu.md) ("ACM-010 — Workspace switcher"); signing out on shift in [account-menu.md](account-menu.md) ("ACM-060 — Sign out") and [shift-handoff.md](shift-handoff.md).

### 1.1 Out of scope

| Experience | Where it belongs |
|---|---|
| The organization's own sign-in page, its password and its second step | The hospital's or Intercept's identity provider (Spec §6.1) |
| Giving, changing or removing someone's role | Administration ([roles.md](roles.md), ROL-014) |
| An Independent Clinician registering themselves | The 2027 Marketplace build (§3.10) |

## 2. The page

### SGN-010 — What it shows

The Intercept Live logo, then:

| Part | Shows |
|---|---|
| **Heading** | "Sign in" |
| **Signed-out line** | "You're signed out.", only after signing out |
| **Work email** | One field, focused when the page opens, with "You'll finish signing in with your organization." under it |
| **Continue** | Goes to the organization's sign-in |

There is **no password field**: the password and the second step belong to the organization's own sign-in (Spec §6.1), so Intercept Live never handles them.

### SGN-011 — Continue

1. The person enters their work email and presses **Continue** or Enter.
2. The email says which organization they belong to. The button shows it's working, and the field can't be changed meanwhile.
3. The organization's sign-in takes over, with its own second step.
4. Intercept Live opens where their role lands (SGN-020).

### SGN-012 — When it doesn't work

The message shows under the field, the field keeps what was typed and gets the focus, and typing clears the message.

| Problem | Message |
|---|---|
| Nothing entered | "Enter your work email." |
| Not a complete email | "Enter a complete email, like name@hospital.org." |
| No sign-in for this email | "We couldn't sign you in with this email. Check it, or ask your administrator for access." |

The last one doesn't say whether the account exists, so the page can't be used to find out who works where.

⚠️ **Gap:** the organization's sign-in failing or being cancelled, and a person with an account and no role, have no message yet (SGN-OD-03).

## 3. What opens

### SGN-020 — Each role sees only its own

After signing in, the app opens on the role's landing page, with only that role's workspaces, pages and data ([roles.md](roles.md), ROL-020). Signing in always starts there, never on what the last person had open. Someone with one workspace sees no switcher.

✅ **Resolved:** each role shows only its own workspaces, in the prototype too. An intensivist has Clinical alone, because showing every workspace to a clinician made workspaces read as user types. Someone with several roles has every workspace those roles give: Joanna Smith, a super admin, has all three ([roles.md](roles.md), "ROL-040 — One person, several roles").

### SGN-021 — Without Clinical, nothing of a patient

Someone whose role has no Clinical workspace has no team on shift, no Start handoff, no shift, no alert toasts or calls, and no patient in Ask Intercept Live. A link to a patient or an alert doesn't open it for them.

A Client Administrator's app holds their hospital alone: no other hospital's name, count or record is on any page ([roles.md](roles.md), "ROL-030 — Operational scope"), and the hospital's name is under every page's title.

⚠️ **Gap:** for a role without Clinical, Ask Intercept Live answers "I can't answer questions here yet.": the operational data agent isn't built ([marketplace.md](marketplace.md), "MKT-006 — Workspace-wide tools").

### SGN-022 — Signing out

**Sign out** is in everyone's account menu. It leads to this page, which says "You're signed out." On shift, it asks to hand off first ([account-menu.md](account-menu.md), ACM-060); a role with no shift is never asked.

## 4. In the prototype

### SGN-030 — Sign in as

Under the form, **Prototype: sign in as** lists the sample people, each with their role and organization. One click signs in as them. It isn't part of the product.

| Person | Role | Opens on |
|---|---|---|
| **Joanna Smith** | Intensivist and super admin, Intercept; has Clinical, Marketplace (Intercept oversight) and Administration (Intercept's) | Clinical › Monitoring |
| **James Turner** | APP, Intercept | Clinical › Monitoring |
| **Mark Sullivan** | Intensivist, Intercept, on the next shift | Clinical › Monitoring |
| **Thomas Garrison, MD** | Cardiology specialist, Marketplace | Marketplace › Consults |
| **Ryan Cooper** | Operations Lead, Intercept; has Administration (Intercept's) and Marketplace (Intercept oversight) | Administration › Operations |
| **Nancy Hollis** | Client Administrator, Sidney Regional | Administration › Overview |

- Their emails work in the form too, e.g. `ryan.cooper@intercept.example`.
- ⚠️ **Not built:** the Client Administrator's Administration pages are empty states ([client-administration.md](client-administration.md)).

### SGN-031 — Where the page shows

The prototype has its own **Sign in** story that starts here, and signing out leads here from anywhere. The other stories, Reset prototype, the storyboards and shared links open straight in the app, so a scenario has no extra step.

**Prototype › Signed in as** still switches people without signing out. Between clinicians the app stays where it is; for anyone else it opens where their role lands. Playing a scenario goes back to Joanna Smith, since scenarios are clinical.

### SGN-032 — Links

The address names who's signed in when it isn't Joanna Smith (`?user=thomas-garrison`), so a reload or a shared link opens as the same person, on the same page with the same filters and view (`?user=thomas-garrison&page=my+bookings`). A page that person doesn't have opens their landing page. With no person named, it opens as Joanna Smith, Marketplace › Requests included (`?page=requests`). A page only a specialist or a hospital's administrator has needs the person in the link, which a copied one always has; without it, Monitoring opens.

### SGN-033 — Synthetic data

"Synthetic data. No real patients." is at the bottom of the page while it lists the sample people. It's the one place the prototype says so on screen ([app-header.md](app-header.md), "HDR-010 — Synthetic data on screen").

## 5. States

| State | What shows | What the person can do |
|---|---|---|
| **First visit** | The form, the email focused | Enter their email |
| **Signed out** | The same, with "You're signed out." | Sign in again |
| **Working** | Continue shows it's working; the field and the prototype's list wait | Wait |
| **Something's wrong** | The message under the field (SGN-012) | Correct it and press Continue |

On phones, the page is one column, the same parts in the same order.

## 6. Accessibility

- The email field has a visible label, and is read with its help, its error and "You're signed out.", since focus starts there.
- An error is announced when it shows, and focus returns to the field.
- The field accepts the browser's and a password manager's saved email.
- In the prototype's list, each person is a button read as their name, role and organization, without the avatar's initials.
- Under reduced motion the error fades in without moving the page's parts.

## 7. Acceptance criteria

| ID | Criterion |
|---|---|
| SGN-AC-01 | The page opens with the email focused, no password field, and no choice of role or workspace (SGN-010). |
| SGN-AC-02 | Continue with no email, an incomplete one or an unknown one shows its message, keeps what was typed and focuses the field; typing clears it (SGN-012). |
| SGN-AC-03 | An Intensivist with no other role signs in to Monitoring, with no Marketplace or Administration page in the Sidebar and no Workspace group in the account menu (SGN-020). |
| SGN-AC-04 | A specialist signs in to Consults, with no Workspace group (SGN-020). |
| SGN-AC-05 | An Operations Lead lands on Administration › Operations and has Administration and the Marketplace, no Clinical, no Start handoff and no team on shift (SGN-020, SGN-021). |
| SGN-AC-06 | A Client Administrator signs in to Administration › Overview, switches to the Marketplace's hospital side, and no other hospital's name is on any page (SGN-021). |
| SGN-AC-07 | Sign out leads to the page, which says "You're signed out."; the next person starts on their own landing page (SGN-020, SGN-022). |
| SGN-AC-08 | In the prototype, playing a scenario while signed in as anyone but a clinician goes back to Joanna Smith (SGN-031). |
| SGN-AC-09 | A copied link to a specialist's or a hospital administrator's page opens as that person, on that page and view (SGN-032). |
| SGN-AC-10 | Joanna Smith signs in to Monitoring, and the account menu's Workspace group lists Clinical, Marketplace and Administration (SGN-020, SGN-030). |

## 8. Open decisions

| ID | Question | Owner | Affects |
|---|---|---|---|
| SGN-OD-01 | 🙋 Which role a specialist has when they work for the same health system as the hospital that asks (the Marketplace's first stage, [marketplace.md](marketplace.md), §1.4). They may need Clinical for their own patients and Consults for the system's others; ROL-020 gives a specialist only the Marketplace. Recommended: both roles on one account, as ROL-040 combines them. | Intercept | SGN-020, ROL-020 |
| SGN-OD-02 | 🙋 How long someone stays signed in, and what happens at the limit during a shift. The Spec asks for sessions that don't cut clinicians off (§6.1). | Intercept, Security | SGN-011 |
| SGN-OD-03 | 🙋 What shows when the organization's sign-in fails or is cancelled, and when an account has no role yet. | Product, Intercept | SGN-012 |
| SGN-OD-04 | 🙋 How an Independent Clinician, who belongs to no hospital, signs in: with Intercept's own sign-in, or their practice's. | Intercept, Security | SGN-011 |
| SGN-OD-05 | ⚠️ **Assumption:** the email alone tells which organization's sign-in to open. | Engineering, Security | SGN-011 |

## 9. Dependencies

| Service | What it provides here |
|---|---|
| Identity and Authentication (Spec §6.1) | Each organization's sign-in, the second step, the session |
| User Management (§6.2) | The account and its organization |
| Authorization and Role Management (§6.3) | The role, and what opens with it |
