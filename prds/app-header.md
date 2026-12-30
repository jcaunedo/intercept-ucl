---
requirements: [DU-05]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 9, 2026
Created by: Julio Caunedo
Last updated: Dec 29, 2026
Latest update: The Sign in page says once that the data is synthetic (HDR-010), and the header has no team or Start handoff for a role without Clinical (HDR-001). Why: DU-05 asks for a label, and a page before the app gives it a place without cluttering the screens.
Recent updates: On Dec 23, 2026: Under the user's name, the shift countdown ("Shift ends in 4h 23m") shows in Clinical only; in Marketplace and Administration the line names the workspace (HDR-001). On Dec 16, 2026, the app pages' header got a **Start handoff** button between Theme and the user, as intercept.ds draws it (HDR-002), opening the handoff page as the account menu's does.
Scope: Intercept Live's app header (UCL AppHeader, rendered by the shell in src/layouts/intercept-live/intercept-live.tsx): what it holds on every page and on a patient's page, and whether it labels the data as synthetic (DU-05). The menus and panels it opens have their own PRDs: Account menu, Care team, Census list, Messages, Video consult, Patient details. Sources: documents/specs/design-update-spec.md (DU-05, the demo rules), the Demo Use Cases' demo rules, the Requirements' synthetic-only rule (BR).
Purpose: Gives the app header one place for its own rules, starting with the answer to DU-05.
-->

# PRD — App header

**Product:** Intercept Live — Virtual Care OS  
**Module:** Provider Desktop (Single Pane of Glass), the app shell  
**Surface:** a component, not a page: the **app header** (UCL `AppHeader`), the bar at the top of every page, right of the Sidebar  
**Audience:** Intensivists, APPs and Critical Care RNs  
**Version:** 0.1  
**Status:** Draft — pending product validation with Intercept  
**Last updated:** December 29, 2026

---

## 1. Overview

The app header is the bar at the top of every page. It has two forms: one for the app's pages (Monitoring, Patients, Inbox…) and one for a patient's page.

### Objectives

| Objective | What it means here |
| --- | --- |
| **Know where you are** | On a patient's page, the header says which page you came from and whose page this is. |
| **Act on the patient from the top** | On a patient's page, the patient's actions (Video consult, Care team chat, Family updates, Create, more) are in one row on the right. **Messages** is named **Care team chat**, with a speech bubble and heart icon ([clinical-communication.md](clinical-communication.md), COM-016; intercept.ds `app-header` `1169:318`). ⚠️ **Figma update:** Figma reads "Care Team Chat"; the app's labels are sentence case. **Family updates** follows Care team chat (intercept.ds `app-header` `1169:318`, the `message-family` icon): it opens the patient's family update panel, pressed ("Close family updates") while it's open ([family-update.md](family-update.md), FAM-020). ⚠️ **Figma update:** Figma reads "Family Updates"; the app's labels are sentence case. |

### Sources

| Source | What it gives this PRD |
| --- | --- |
| `documents/specs/design-update-spec.md` | DU-05: a persistent "Synthetic data" label in the app shell; the demo rules: every screen carries one |
| `documents/specs/requirements-specification.md` | Synthetic only: no real patient data in any data set, file, screenshot or video (BR) |
| Demo Use Cases | The demo rules: label the screens "synthetic data" during the demo |
| intercept.ds `app-header` (`1169:318`) | The header's two variants |

---

## 2. Users and use cases

| User | Use case |
| --- | --- |
| Clinician using the prototype | Works across pages and patients; the header frames each page the same way |
| Presenter in a demo | Moves between pages and patients from the header; says the data is made up (HDR-010) |

---

## 3. Requirements

### HDR-001 — Two forms

| Form | Left | Right |
| --- | --- | --- |
| **App pages** (`default`) | The Online badge and the clock | The team on shift, Theme, Start handoff (HDR-002), the signed-in user (PRD Account menu) |
| **A patient's page** (`patient`) | Back, the census list and Ask Intercept Live buttons, then the breadcrumb (source page › patient's name) | The patient's care team (PRD Care team), Video consult, Care team chat, Family updates (PRD Family update), Create (+) and more (…) (PRD Patient details) |

- **Without Clinical** (an Operations Lead, a specialist, a Client Administrator), the header has no team on shift and no Start handoff: there's no shift ([sign-in.md](sign-in.md), "SGN-021 — Without Clinical, nothing of a patient").

The header is 60px tall and compacts to 52px while the page scrolls. It holds no state: the shell passes the data and handles each button.

- **The line under the user's name:** in Clinical, the shift countdown ("Shift ends in 4h 23m"); in Marketplace and Administration, the workspace's name ("Marketplace", "Administration"). The role stays in the account menu, under the name. On a page outside the sidebars (Profile) it names the workspace on screen.
- ✅ **Resolved:** outside Clinical the line names the workspace, not the shift (a shift is Clinical's) and not the role (the account menu shows it, and a workspace comes with its own role, [roles.md](roles.md), ROL-021).

### HDR-002 — Start handoff

On the app's pages, **Start handoff** sits right of Theme, before the user: an outlined button with the handshake icon, shown while the clinician is on shift. It opens the **handoff page** in a new tab ([shift-handoff.md](shift-handoff.md), HND-012, HND-013), never Ask Intercept Live.

- ✅ **Resolved:** the button does what the account menu's Start handoff does ([account-menu.md](account-menu.md), "ACM-031 — Start handoff"), and the menu keeps its item. Off shift, neither shows.
- A patient's page doesn't have it: its header holds the patient's actions, and **Prepare handoff**, in Create, is about that patient alone.
- When the header is narrower than 960px, the button shows its icon alone and keeps its name for screen readers.
- ⚠️ **Figma update:** Figma reads "Start Handoff"; the app's labels are sentence case.
- ⚠️ **Decision needed:** what the button says once the handoff is sent. Today it still reads Start handoff, and opens on who has it and whether they acknowledged it.

### HDR-010 — Synthetic data on screen

No Synthetic data label on the app's screens, so they aren't cluttered with labels. The header carries none, on any page; the prototype's data is still all synthetic (BR), and the presenter says so. ✅ **Resolved:** the Sign in page says it once, "Synthetic data. No real patients." ([sign-in.md](sign-in.md), "SGN-033 — Synthetic data"). The Analytics export keeps its line, "Built from synthetic data: not real outcomes" (PRD Outcomes dashboard OUT-020).

⚠️ **Risk:** DU-05 and the demo rules ask for the label on every screen; Intercept should confirm that the Sign in page and a spoken mention are enough, for screenshots and recordings too.

---

## 4. Open decisions

| ID | Decision | Owner | Notes |
|---|---|---|---|
| HDR-OD-01 | 🙋 Does Intercept accept the label on the Sign in page alone, not on every screen (DU-05)? | Product, Intercept | A demo that opens straight in the app doesn't show it. The header badge was built and taken out on Dec 9, 2026 |

---

## 5. Traceability

| Item | Where |
| --- | --- |
| Component | `src/components/navigation/app-header/app-header.tsx` |
| Shell | `src/layouts/intercept-live/intercept-live.tsx` |
| Decisions | DESIGN.md "AppHeader" |
