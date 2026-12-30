# Conventions — `@jcaunedo/intercept-ucl`

How we branch, commit, version and trace work in this repository, and how component descriptions, token comments and PRDs are written. These conventions are additive to the build rules in [CLAUDE.md](CLAUDE.md); where this file and CLAUDE.md overlap, CLAUDE.md wins.

## Branches

One branch per unit of work, named by type:

| Prefix | For |
|---|---|
| `feat/` | a new component, layout, token or capability |
| `fix/` | a bug or a visual correction |
| `chore/` | tooling, hygiene, config, repo housekeeping |
| `design/` | a design-system change driven by Figma (tokens, component visuals) |
| `docs/` | documentation, PRDs, conventions |

## Commits

Format: `type(scope): summary [REQ-ID…] [DEC-ID]`

- `type` is one of the branch prefixes above (`feat`, `fix`, `chore`, `design`, `docs`), plus `ci` for CI config.
- `scope` is the area touched (`census`, `patient-census-card`, `theme`, `prds`, `repo`, …).
- `[REQ-ID…]` cites the Cowork requirement IDs the change serves; `[DEC-ID]` cites the decision it came from. The PR body lists every ID touched.

Examples, with the file each one touches:

- `feat(census): group patient counts by hospital [PD-01][CL-06]` — `src/layouts/intercept-live/census/census-panel.tsx`
- `fix(patient-census-card): colour acuity levels for clarity [PD-04]` — `src/components/cards/patient-census-card/patient-census-card.tsx`
- `docs(prds): renamespace PRD IDs off SV- [I-18]` — `prds/monitoring.md`

## IDs

The chain and the home of every prefix are defined in the Operating Model (§6) and mapped in [`trace/`](trace/README.md).

**Who creates them.** Carlos creates every Cowork ID, in Cowork. Julio creates the repo's: each PRD's prefix and the IDs in it. Cowork takes the repo's IDs as they are, so both sides use one set of IDs, kept the same by the sync below.

**Referenced here, never minted here** (the source of record is the Cowork Requirements Spec / Workbook / RAID):

`PD-`, `SV-`, `CC-`, `CD-`, `OE-`, `AL-`, `SA-`, `CA-`, `VS-`, `SC-`, `CH-`, `HO-`, `UX-`, `NFR-`, `BR-`, `SIM-`, `DEC-`, `CL-`, `R-`, `I-`, `A-`, `D-`, `CI-`.

**Minted here** (repo-local PRD IDs, so they never collide with a Cowork prefix):

Each PRD has its own prefix. The same prefix with a suffix numbers the PRD's other lists: `-AC-` acceptance criteria, `-OD-` open decisions, `-UC-` use cases (e.g. `MON-AC-01`, `CEN-OD-09`).

| Prefix | PRD | PRD created |
|---|---|---|
| `MON-` | Monitoring (`prds/monitoring.md`) | Oct 26, 2026 |
| `PC-` | Patient card (`prds/patient-card.md`) | Oct 22, 2026 |
| `PDP-` | Patient details (`prds/patient-details.md`; `PD-` until Dec 15, 2026, which is Cowork's) | Oct 28, 2026 |
| `CMP-` | Chat composer (`prds/chat-composer.md`; `CC-` until Dec 15, 2026, which is Cowork's) | Oct 28, 2026 |
| `CEN-` | Patients (`prds/patients.md`; PRD Census, `prds/census.md`, until Nov 16, 2026, IDs unchanged) | Nov 1, 2026 |
| `AMM-` | Alert maximized modal (`prds/alert-maximized-modal.md`) | Nov 2, 2026 |
| `CAM-` | Bedside camera (`prds/bedside-camera.md`) | Nov 3, 2026 |
| `VID-` | Video consult (`prds/video-consult.md`) | Nov 6, 2026 |
| `MSG-` | Messages (`prds/messages.md`) | Nov 6, 2026 |
| `PMN-` | Patient monitor (`prds/patient-monitor.md`) | Nov 11, 2026 |
| `NTE-` | Notes (`prds/patient-details-notes.md`) | Nov 13, 2026 |
| `VSP-` | Virtual Sepsis (`prds/virtual-sepsis.md`; `VS-` is Cowork's) | Nov 13, 2026 |
| `NAV-` | Sidebar (`prds/sidebar.md`) | Nov 16, 2026 |
| `ACM-` | Account menu (`prds/account-menu.md`) | Nov 16, 2026 |
| `CNL-` | Census list (`prds/census-list.md`; `CL-` is Cowork's) | Nov 16, 2026 |
| `SCH-` | Schedule (`prds/schedule.md`) | Nov 17, 2026 |
| `INB-` | Inbox (`prds/inbox.md`) | Nov 17, 2026 |
| `TOC-` | Transitions of care (`prds/transitions-of-care.md`) | Nov 18, 2026 |
| `OUT-` | Outcomes dashboard (`prds/outcomes-dashboard.md`) | Nov 18, 2026 |
| `PMC-` | Monitoring card (`prds/monitoring-card.md`) | Nov 18, 2026 |
| `SCA-` | Specialty Care Access (`prds/specialty-care-access.md`; `SC-` is Cowork's, confirmed Dec 10, 2026) | Nov 19, 2026 |
| `CPL-` | Care plan (`prds/care-plan.md`; `CP-` avoided, as `PC-` is the Patient card's) | Nov 20, 2026 |
| `PDO-` | Patient details — Overview (`prds/patient-details-overview.md`) | Nov 25, 2026 |
| `PDT-` | Patient details — Timeline (`prds/patient-details-timeline.md`) | Nov 25, 2026 |
| `PDL-` | Patient details — Labs (`prds/patient-details-labs.md`) | Nov 25, 2026 |
| `PDC-` | Patient details — Chart (`prds/patient-details-chart.md`) | Nov 25, 2026 |
| `PDS-` | Patient details — Sepsis (`prds/patient-details-sepsis.md`) | Nov 25, 2026 |
| `PDM-` | Patient details — Medications (`prds/patient-details-medications.md`) | Nov 25, 2026 |
| `PDR-` | Patient details — Orders (`prds/patient-details-orders.md`) | Nov 25, 2026 |
| `PDE-` | Patient details — EMR (`prds/patient-details-emr.md`) | Nov 25, 2026 |
| `CTM-` | Care team (`prds/care-team.md`) | Dec 3, 2026 |
| `HDR-` | App header (`prds/app-header.md`) | Dec 9, 2026 |
| `CCO-` | Care coordination (`prds/care-coordination.md`; `CC-` is Cowork's) | Dec 11, 2026 |
| `CSU-` | Clinical surveillance (`prds/clinical-surveillance.md`; `SV-` is Cowork's) | Dec 11, 2026 |
| `CDO-` | Clinical documentation (`prds/clinical-documentation.md`; `CD-` is Cowork's) | Dec 11, 2026 |
| `ORE-` | Order entry (`prds/order-entry.md`; `OE-` is Cowork's) | Dec 11, 2026 |
| `FAM-` | Family update (`prds/family-update.md`) | Dec 11, 2026 |
| `MKT-` | Marketplace (`prds/marketplace.md`) | Dec 11, 2026 |
| `HND-` | Shift handoff (`prds/shift-handoff.md`; `HO-` is Cowork's) | Dec 11, 2026 |
| `BTK-` | Shared bedside tasks (`prds/bedside-tasks.md`) | Dec 11, 2026 |
| `COM-` | Clinical communication (`prds/clinical-communication.md`; `CC-` is Cowork's and the Chat composer's, `CCO-` Care coordination's) | Dec 14, 2026 |
| `SYA-` | System Administration (`prds/system-administration.md`; `SA-` is Cowork's) | Dec 16, 2026 |
| `CLA-` | Client Administration (`prds/client-administration.md`; `CA-` and `CL-` are Cowork's) | Dec 16, 2026 |
| `ESC-` | Escalation (`prds/escalation.md`; the numbers it skips were concerns, `CNC-` since the same day, before any sync) | Dec 17, 2026 |
| `CNC-` | Clinician concerns (`prds/clinician-concerns.md`) | Dec 17, 2026 |
| `ROL-` | Roles (`prds/roles.md`) | Dec 22, 2026 |
| `SGN-` | Sign in (`prds/sign-in.md`) | Dec 29, 2026 |

This table is the only list of the repo's prefixes: other docs point here.

**Renamed before the first sync (Dec 15, 2026):** three PRDs used IDs that collided with Cowork's or had no prefix, so they changed while Cowork held none of them yet, numbers unchanged:

- Patient details: `PD-` → `PDP-` (Cowork's `PD-` is Provider Desktop). The feature IDs a tab's PRD defines took that tab's prefix (`PD-040` → `PDL-040`; the Notes tab's `PD-070` to `PD-073` → `NTE-070` to `NTE-073`).
- Chat composer: `CC-` → `CMP-` (Cowork's `CC-` is Care Coordination).
- Patient card: its bare `UC-` and `OD-` → `PC-UC-` and `PC-OD-`.

A note that gives an item's earlier ID ("was PD-AC-07") keeps the old one: it records what the item was called.

### Creating and keeping IDs

These rules keep Cowork's copy valid: an ID it already holds always means the same item.

1. **A new PRD reserves its prefix first:** one that isn't in either list above, with its row in the table, in the same change that creates the PRD.
2. **A new item takes the next free number** in its list (a PRD may leave gaps to group items: `ACM-010`, `ACM-020`).
3. **An ID is never renumbered or reused once it's been synced,** even for an item that comes back later. Before its first sync, Cowork doesn't hold it yet, so a prefix can still be renamed (see "Renamed before the first sync" above).
4. **A dropped item keeps its row:** its text becomes `**Retired:**` and the reason (`| MON-074 | **Retired:** merged into MON-073 |`). Never delete it, and never mark it only by striking it through: cleaning up superseded text removes struck passages, and the ID would go with them. A settled open decision isn't dropped: its ID moves to the **Settled** list ("Status labels", "Open decisions tables").
5. **An item that moves to another PRD** gets an ID there that notes the old one ("was PD-AC-07"), and its old row is retired, naming the new ID.

### Syncing with Cowork

1. **A change that adds a prefix, or adds or retires IDs, ends with a list for Carlos:** for each PRD, its new prefix, each new ID with its title, each retired ID with its reason, and the Cowork requirements the PRD covers (its `requirements:`). Julio sends it; Carlos adds the IDs to Cowork as they are.
2. **When a list is sent,** "Last sync" below takes that day's date. The next list covers every PRD change since the start of that day: it may repeat something already sent, but never misses one.
3. **Before a review with Carlos,** or when it isn't clear whether something was sent, the list since the last sync shows what Cowork may be missing.

**Last sync with Cowork:** none yet. The first sync sends every prefix in the table above and every ID the PRDs define.

## Versioning

SemVer, as the [README](README.md) defines it: patch = fix / visual tweak; minor = new component, prop, variant or token; major = removing or renaming a component, prop or token, or changing a default. Below 1.0.0, a minor bump is treated as breaking by package managers.

A version bump in `package.json` **publishes** the package to GitHub Packages. Bump only through the release scripts (`npm run release:patch|minor|major`), never by hand.

## Tags

- `vX.Y.Z` — a published package version (the release scripts create these).
- `ref-vN` — a locked reference set (a design/reference snapshot cited by a trace row; Operating Model D1 / G2).

## Descriptions

How a component's description and a token's comment are written. A component's description is the JSDoc above the exported component, and above a prop when the prop needs one; everything in it goes before its Figma line (CLAUDE.md → "Code style"). A token's comment sits in `src/styles/theme.css`.

**Why:** both ship with the package (the types file and the stylesheet), so they're what a developer's editor and a coding agent read in the app that installs it. CLAUDE.md, DESIGN.md, the PRDs and Storybook don't travel with the package.

These rules live here only: CLAUDE.md and the skills point to this section. `ucl-generate-component` and `ucl-ds-sync` apply them, and `ucl-agent-readiness` checks the result. What was decided for Intercept's own components when applying them (the look-alike groups, which rules are requirements, the combinations fixed in code) is in DESIGN.md, under each convention's entry.

**Every component:** the description starts with what the component is for or when to pick it, not what it looks like. A simple component keeps one line. Add a convention below only when its condition is true for the component, and never add a sentence only to raise a readiness score.

| Convention | Applies when | What to write |
| --- | --- | --- |
| Look-alikes name each other | Another exported component could be picked for the same job: the same shape, or one built on the other | A sentence that names the other by its export name and says what decides between them ("Use Badge instead when the count comes with a label"). Both components get their side in the same change. One built on another says when to use the generic one; the generic one names its ready-made versions, and doesn't list their job among its own uses |
| Keys are listed | The component handles keys, in its own code or through a primitive of the base library (CLAUDE.md → "Stack"). A native element's own keys, such as a `<button>`'s Enter and Space, don't count | A "Keyboard:" paragraph that names each key and what it does. One built on another UCL component names only the keys it adds |
| Rules show how firm they are | The description states a rule about how to use the component | "must", "never", "always" for a requirement: something breaks without it (accessibility, the HTML, the component). "should", "usually" for the expected way. "can", "optional" for an option. A component made of parts says which parts are required |
| Props that don't combine say so | A prop only works with another one, or does nothing beside one | On the prop or in the description, what happens: "Only with `details`", "does nothing on a link". A component with two modes says which props belong to each |
| Defaults are stated | A prop has a default the types don't show: one in the component's parameter list (`size = "md"`) or in `cva`'s `defaultVariants`. `false`, `undefined` and empty values don't count | `@default` and the value, last in the prop's description (`@default "md"`). A computed default in words: `@default the call's words, "Video consult with" or "Start huddle with"`. A prop from `VariantProps` is redeclared to carry it (see "Keep them") |
| Tokens say what they're for | Every token in `theme.css` | A comment that says what the token is for: beside it, right above it, or opening its group (a run of tokens with no blank line between them). A label ("Icons"), a color value or a Figma path isn't one. A token no component uses says so |

**Write them from the code:**

- **Keys:** read the component's own handlers and the primitive's installed source (`node_modules/@radix-ui/react-<primitive>/dist/index.mjs`, and `react-menu`, `react-roving-focus`, `react-dismissable-layer` and `react-focus-scope`, which the others build on), not the ARIA pattern from memory. Update the paragraph with the behavior, and check it after a Radix upgrade.
- **Rule strength:** check what the code does before writing "must". Don't raise a rule for emphasis, and give the reason after a requirement when it isn't obvious.
- **Props that don't combine:** look for a prop read only when another is set, a `compoundVariants` entry, an inline style that beats `className`, and a controlled prop that makes its `default…` twin ignored. When the combination should work, fix the code instead of describing it.
- **Tokens:** a new token gets its comment in the same change, and a comment that says "no component uses it yet" is updated when one does. The mappings in `@theme inline` (`--color-primary: var(--primary)`) and `.dark`'s overrides need none: the token is described once, where it's declared.

**Keep them:** a resync from Figma or from shadcn changes values and structure, never these descriptions and comments. shadcn's source has no description, so pasting it over a component drops ours. Nothing goes between a description and its component: a helper function or its own comment placed in between takes the description, and the component ships with none (PatientHeader lost its own this way on Dec 7, 2026). Put helpers above the description. The same goes for a `cva` prop: a comment inside the variants object (a deprecated value's `@deprecated`, a size's height) never reaches the types, so every variant prop with a default or a deprecated value is redeclared with its description (`Omit<VariantProps<…>, "size"> & { /** … @default "md" */ size?: VariantProps<…>["size"] }`; Button, Badge, Avatar, Counter, Table, Tabs and the form fields, among others). A plain `VariantProps` drops the description, and a deprecated value reads as a current one.

## PRD writing

Conventions for every doc under `prds/`. When a change settles a product decision, CLAUDE.md → "Keeping PRDs Current" says which PRD to update and how.

### This project

The project profile: what `ucl-generate-prd` reads before it writes or reviews a PRD. Where CLAUDE.md says more, CLAUDE.md wins.

| Item | Value |
| --- | --- |
| PRD folder | `prds/`, one file per screen, component or flow, no category folders. Terms in [prds/glossary.md](prds/glossary.md). Each PRD gets a Storybook page (CLAUDE.md → "PRDs and Documents in Storybook") |
| Product | Intercept Live, the Clinical workspace (CLAUDE.md → "Project"). The Marketplace workspace has [prds/marketplace.md](prds/marketplace.md); Administration has two, one per side: [prds/system-administration.md](prds/system-administration.md) (Intercept's) and [prds/client-administration.md](prds/client-administration.md) (the hospital's) |
| Requirement IDs | Cowork's, plus the repo-local PRD prefixes ("IDs" above) |
| Shared rules | [prds/clinical-communication.md](prds/clinical-communication.md): the communication model every surface that shows a conversation follows (Messages, the patient's tab and header panel, the alert panel, Ask Intercept Live's contract). [prds/care-coordination.md](prds/care-coordination.md): Intercept drafts, a clinician decides; urgent work never waits in a list; each step on the patient's record. [prds/client-administration.md](prds/client-administration.md): every setting a hospital makes for itself (write-back, access, alert thresholds, sepsis protocol, recording consent). [prds/roles.md](prds/roles.md): the roles, the workspaces and hospitals each one has, and who can do what |
| Copy | Load `intercept-copywriter` before writing UI copy |
| Screen sizes | The breakpoints in `src/lib/breakpoints.ts`. Clinicians work on multi-monitor desktops, so the desktop is the main case |

#### Users

Who uses Intercept Live, and what PRDs call them. Each role's workspaces, hospitals and permissions are in [prds/roles.md](prds/roles.md). Definitions are in [prds/glossary.md](prds/glossary.md) §3 "Tenancy, roles and access" and §4 "User types and stakeholders"; the sources are the System Specification §3 (User Types) and the Requirements Specification §3–4 (personas and prototype permissions, `documents/specs/requirements-specification.md`).

| User type | Where they meet Intercept Live | Can / can't (Requirements §4) | Called in PRDs |
| --- | --- | --- | --- |
| **Intensivist** | Clinical workspace. The primary and most loaded user; the prototype's signed-in user is one, and a super admin with every workspace (`sample-workspace.ts`, `sample-accounts.ts`; prds/roles.md ROL-040) | View patients; acknowledge, escalate and resolve alerts; raise concerns; chat; sign notes and orders; confirm or exclude sepsis; request consults; message. Can't see hospitals outside their scope | the intensivist |
| **Advanced Practice Provider (APP)** | Clinical workspace | As the intensivist, except orders that need supervising sign-off go to the intensivist | the APP |
| **Critical Care RN** | Clinical workspace | View; acknowledge; escalate to the intensivist or APP; message; raise concerns. Can't sign orders | the Critical Care RN |
| **Specialist (consult)** | One consult encounter | View the consult packet, join the session, return a recommendation. Can't browse the census | the specialist |
| **Operations Lead**, **Scheduling** and **Support Coordinators**, **System Administrator**, **Client Administrator**, **Client Manager** | Administration workspace: [prds/system-administration.md](prds/system-administration.md) for Intercept's (all but the last two), [prds/client-administration.md](prds/client-administration.md) for the other two | Requirements §4 | by their name |
| **Hospital Bedside Nurse** | No UI of their own: reached through the hospital's messaging and the bedside camera | Counterparty, not a user | the bedside nurse |
| **Family / patient representative** | No UI of their own; only in some scenarios | Counterparty, not a user | the family |
| **Demo Operator** | The simulator, internal | Start, stop and reset scenarios; inject events. Never shown externally or named in product copy | — |

Not prototype users: Scheduling Coordinator and Support Coordinator (deferred modules), and the Independent Clinician (Marketplace, 2027) except as a specialist. The Operations Lead is one for Intercept oversight's Marketplace. Who the prototype signs in as: [prds/sign-in.md](prds/sign-in.md), SGN-030.

**How PRDs use this:**

- **Audience:** names the users in this table's words. Most Clinical workspace PRDs read "Intensivists, APPs and Critical Care RNs".
- **"The clinician"** means any of the three clinical roles. Name the role only where behavior differs.
- **The Critical Care RN and the bedside nurse are never merged.** They sit on opposite sides of the service (glossary, "Service-deliverer"); never write "the nurse" alone.
- **Where behavior differs by role**, the PRD says what each role can do and what a role without the permission sees, with Requirements §4 as the baseline: a table of capabilities against roles when more than two roles differ. [prds/roles.md](prds/roles.md) owns what holds across surfaces: the roles, their workspaces and hospitals, combined roles, what a role without the permission sees, and the overview of who can do what (ROL-050). A rule that applies to one surface only goes in that surface's PRD, and ROL-050 links to it.
- **Open role questions** stay with their PRD's open decisions: the default Monitoring view by role (NAV-OD-04, ACM-OD-04), which work reaches an RN's Inbox (INB-OD-05), commands and suggestions by role (CMP-OD-01, CMP-OD-02).

**Model PRDs:** [prds/inbox.md](prds/inbox.md) §2 "Users and use cases" for users by role; [prds/account-menu.md](prds/account-menu.md) for what changes with the user's role and workspace. [prds/order-entry.md](prds/order-entry.md) "9. Who can do what" for a surface's capability × role table; [prds/roles.md](prds/roles.md) ROL-050 for the overview across surfaces.

### Status labels

Every inline prose note that flags a gap, risk, decision, confirmation or fix gets an emoji **plus a bold word label**, right after the emoji and before the explanation.

- ⚠️ for anything unresolved, misaligned or needing attention, with a bold label naming the kind of issue: `**Gap:**`, `**Constraint:**`, `**Risk:**`, `**Decision needed:**`, `**Accessibility:**`, or another word that fits. Don't default to "Gap" when a more specific word fits better.
- 🙋 for an open question: something nobody has answered yet. Each bullet in an "Open questions" list starts with it, and an open question written inline reads `🙋 **Open question:**`. It's a question for someone to answer, where ⚠️ flags a known problem.
- ✅ for anything resolved, decided or confirmed. The tag is always `✅ **Resolved:**`, and only that: no date, no who decided, no requirement ID, no other word (`Decision`, `Built`, `Confirmed in Figma`, `Copy fix`…). The note follows the tag as before; its design rationale, functionality and rules go in that text or in the PRD's sections, never in the tag.
- ℹ️ for purely informative or framing notes (context, scope, why a note exists), with **no bold label**. If it doesn't flag a problem, a question or a fix, it isn't ⚠️, 🙋 or ✅.

Lists where every line already starts with the same emoji don't need labels. Neither does a heading.

**A PRD isn't a progress report.** It says what the product does, so no table has a column for build status ("Today", "Status", "Built" with `✅ Built` or `⚠️ Not built` in each row), acceptance criteria included, and no section or list says what's built so far ("What's built today", "**Built:** …", "DU-12 done, DU-09 partly"): it goes out of date with every change, and what's built is read from the code.

- **Something the build doesn't do yet** is said once, where its rule is written: `⚠️ **Not built:**` or `⚠️ **Gap:**` and what's missing. What's built gets no mark.
- **Delivery status by requirement** lives in Cowork's Traceability Matrix; [trace/traceability.csv](trace/traceability.csv) copies its design status.
- **Columns that aren't build status stay:** a status the product shows, what a screen lets someone do today beside what's proposed, whether the data has a field, whether a rule is confirmed.

**Open decisions tables.** Every row of a PRD's open decisions or open questions table (the rows keyed `-OD-`) starts its text, in the cell after the ID, with its status:

- 🙋, with no label, for a question nobody has answered yet.
- ⚠️ with its label (`**Gap:**`, `**Risk:**`…) for a row that's a known problem, not a question, e.g. a state Figma doesn't draw yet.

**Once a decision is settled, its row leaves the table,** so the table lists only what someone still has to decide:

1. Write the rule, and the reason to keep it, in the section it belongs to, if it isn't there yet.
2. Delete the row, and its longer write-up if it has one.
3. Add its ID to a **Settled** list at the end of the section, with where the rule is now: `- **NAV-OD-12** → NAV-020`. The ID in bold, nothing else: the list holds no answers, so a rule is never written twice. It keeps the ID from being reused, and anything that cites it still leads to the rule.
4. Settled only in part: the row stays with its ID, reworded to what's still open. When two separate questions are left, the second gets its own row and ID.

A row with no ID, in a table keyed by topic, just leaves once its rule is written.

In a table keyed by topic, with or without an ID, the mark goes before the bold topic, and the topic stands in for ⚠️'s label: `🙋 **Who the consult calls**`, `⚠️ **Triage queue undo**`.

So the table reads at a glance, and a row that isn't a question doesn't pass for one.

Examples:

> ⚠️ **Gap:** in the prototype the typing line shows only for simulated replies; whether a hospital's messaging tool reports typing at all is unknown.
>
> 🙋 **Open question:** whether the note editor can stay open beside the video consult.
>
> ✅ **Resolved:** the page panel's header has × after the notetaker's button; like the app header's pressed Video consult, it closes the panel and ends the call.
>
> ℹ️ The Census has no Card monitor or Monitor view controls: those are Monitoring's (MON-015).

Rows of an open decisions table:

| ID | Question |
|---|---|
| PMC-OD-04 | 🙋 Whether the card shows respiratory support by type (DU-16) or leaves it to Patient details. |
| PMC-OD-07 | ⚠️ **Gap:** intercept.ds doesn't draw the condensed monitor or the small size yet. |

Its Settled list, under the table:

> - **PMC-OD-03** → PMC-050

Each of these tags becomes `✅ **Resolved:**`:

- `✅ **Decision (Nov 9, 2026, user's call):**`
- `✅ **Built in the prototype (Nov 4, 2026):**`
- `✅ **Resolved (Nov 4, 2026, user's call; CAM-012):**`
- `✅ **Opens only for a new incoming message (Nov 5, 2026, user's call: "…"):**`

Every PRD was brought to these labels on Nov 19, 2026. Where an older tag carried a date, who decided, a Figma node or another word, that now follows the tag as the start of the note, so nothing was lost: `✅ **Resolved:** (Nov 9, 2026, user's call) the row under the alert is gone`, `✅ **Resolved:** built in the prototype (Nov 4, 2026): …`. A new note keeps a date or who decided only when it's worth keeping, and always in its text, never in the tag.

**Why:** specs must be scannable for status at a glance. The word names the status, so a reader doesn't rely on the icon alone or mistake framing text for an open risk. A ✅ tag only has to say that the item is resolved.

### Superseded decisions

When a new decision replaces an earlier one, don't delete the earlier one: strike it through, whether it's a ✅ note (tag and all) or the rule's old text, and write the new decision right after it with `✅ **Resolved:**`. The struck text shows what changed; what follows it is what holds now.

> ~~✅ **Resolved:** no Close button in the page panel's header; the app header's button does it.~~ ✅ **Resolved:** the page panel's header has × after the notetaker's button; it closes the panel and ends the call.
>
> ~~It closes as soon as the pointer leaves the flag; on touch or with the keyboard, with Escape or a tap outside.~~ ✅ **Resolved:** it stays open until a click outside.

If that decision is replaced too, strike it as well and add the newest after it, so they read oldest to newest.

**Why:** the PRD keeps track of the decisions that were replaced, next to the rule they changed, so an old decision isn't brought back by mistake.

### Creation header

New docs open with this comment block. Update `Last updated:` whenever the content changes:

```html
<!--
Created: Oct 15, 2026
Created by: <name>
Last updated: Oct 15, 2026
Scope: one or two lines on which spec doc(s) this file governs.
Purpose: one or two lines on why the file exists.
-->
```

## What does not live here

The source of record for these is the Cowork project, never this repo:

- Cowork prose requirements, workflows and business rules (only their IDs are mirrored here).
- Decisions (DEC), the change log (CL) and the RAID register.
- Raw client material (Slack notes, transcripts, emails).
- Archie prompts (AP-###), Archie platform internals and the Method.
