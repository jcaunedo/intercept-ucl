---
requirements: [DU-05]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 9, 2026
Created by: Julio Caunedo
Last updated: Dec 14, 2026
Latest update: a patient's page has a **Family updates** button after Care team chat, with the family message icon, as intercept.ds draws it: it opens the family update panel, the update in hand and its History, and is pressed while it's open (PRD Family update FAM-020); built. Why: the family's updates now live only in that panel, so the page needs a way to open it to look, not only to start a new update from Create.
Recent updates: Earlier on Dec 14, 2026, the patient page's **Messages** button was named **Care team chat**, with a speech bubble and heart icon (PRD Clinical communication COM-016). On Dec 9, 2026 the PRD was created, recording the header's two forms and that no **Synthetic data** label shows on screen (HDR-010), after a label in the header was built and taken out the same day.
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
**Last updated:** December 14, 2026

---

## 1. Overview

The app header is the bar at the top of every page. It has two forms: one for the app's pages (Monitoring, Patients, Inbox…) and one for a patient's page.

### Objectives

| Objective | What it means here |
| --- | --- |
| **Know where you are** | On a patient's page, the header says which page you came from and whose page this is. |
| **Act on the patient from the top** | On a patient's page, the patient's actions (Video consult, Care team chat, Family updates, Create, more) are in one row on the right. ✅ **Resolved:** **Messages** is named **Care team chat**, with a speech bubble and heart icon ([clinical-communication.md](clinical-communication.md), COM-016; intercept.ds `app-header` `1169:318`). ⚠️ **Figma update:** Figma reads "Care Team Chat"; the app's labels are sentence case. ✅ **Resolved:** **Family updates** follows Care team chat (intercept.ds `app-header` `1169:318`, the `message-family` icon): it opens the patient's family update panel, pressed ("Close family updates") while it's open ([family-update.md](family-update.md), FAM-020). ⚠️ **Figma update:** Figma reads "Family Updates"; the app's labels are sentence case. |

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
| **App pages** (`default`) | The Online badge and the clock | The team on shift, Theme, the signed-in user (PRD Account menu) |
| **A patient's page** (`patient`) | Back, the census list and Ask Intercept Live buttons, then the breadcrumb (source page › patient's name) | The patient's care team (PRD Care team), Video consult, ~~Messages~~ Care team chat, Family updates (PRD Family update), Create (+) and more (…) (PRD Patient details) |

The header is 60px tall and compacts to 52px while the page scrolls. It holds no state: the shell passes the data and handles each button.

### HDR-010 — Synthetic data on screen

~~Every page shows a **Synthetic data** label in the app header: an outline badge with a flask, after the clock on app pages and after the breadcrumb on a patient's page.~~

✅ **Resolved:** no Synthetic data label on screen, so the screens aren't cluttered with labels. The header carries none, on any page; the prototype's data is still all synthetic (BR), and the presenter says so. The Analytics export keeps its line, "Built from synthetic data: not real outcomes" (PRD Outcomes dashboard OUT-020).

⚠️ **Risk:** DU-05 and the demo rules ask for the label on every screen; Intercept should confirm that a spoken mention is enough, for screenshots and recordings too.

---

## 4. Open decisions

| ID | Decision | Owner | Notes |
|---|---|---|---|
| HDR-OD-01 | 🙋 Does Intercept accept no on-screen label (DU-05)? | Product, Intercept | Proposed answer: say it once on a login screen, if one is designed, rather than on every screen. The header badge was built and taken out on Dec 9, 2026 |

---

## 5. Traceability

| Item | Where |
| --- | --- |
| Component | `src/components/navigation/app-header/app-header.tsx` |
| Shell | `src/layouts/intercept-live/intercept-live.tsx` |
| Decisions | DESIGN.md "AppHeader" |
