# AGENTS.md

How to work in this repository, for any coding agent. This file is a map: the rules live in the documents it points to. Where this file and a document disagree, the document wins, and the user's explicit instructions override both.

## What this repo is

A UCL (Unified Component Library): the shared React component library a project's apps install as a package, plus full-page reference layouts that show how those apps compose it.

Read `CLAUDE.md` first. Despite its name, it's the build manual for every agent: stack, project values, folder structure, component and story conventions, tokens, commands and release. If it has a "⚠️ Setup required" section, setup comes before any other task; project discovery is the one exception.

## Where the truth lives

Read only what the task needs. If this repo doesn't have a document named here yet, say so and work from what it has; don't create the document unasked.

- `BRIEF.md`: the project's foundations (why, for whom, scope). Once validated it's a fixed baseline. Only confirmed items are requirements; proposed, assumed and open items aren't.
- `prds/`: what the product does now (states, rules, copy, flows). Where a PRD and the brief differ, the PRD wins.
- `DESIGN.md`: design contracts: why components are built the way they are, rules a later edit or Figma resync could silently undo, and the brand voice.
- `ARCHITECTURE.md`: how each app's layouts are wired, and which files are sample data.
- `CONVENTIONS.md`: branches, commits, IDs, versioning, component and token descriptions, and how PRDs are written.
- `MOTION.md`: motion principles and patterns; the values live in `src/lib/motion/`.
- `SIZE-SCALE.md`: the one height scale every control shares.
- `explorations/index.md`: concepts kept outside the product.
- `README.md`: setup and package use, for people.

## What each part is

- `src/components/`: the distributed package. `src/index.ts` is its public API, and every consuming app depends on it.
- `src/styles/theme.css`: the design tokens, shipped with the package.
- `src/layouts/`: executable reference layouts, previewed in Storybook and never exported. Apps rebuild them with real data, so screens take data through props and mock data lives only in `sample-*` files.
- Explorations aren't product: they're kept apart from it, as `explorations/index.md` says.

## Routing

| Task | Read | Skill, if available |
| --- | --- | --- |
| Set up a repo from the template | `CLAUDE.md` | `ucl-setup` |
| Define the product, or review the brief | `BRIEF.md` | `project-discovery` |
| Write, update or review a PRD, including roles or scope that change after the brief | `CONVENTIONS.md` → "PRD writing", `BRIEF.md` | `ucl-generate-prd` |
| Sync tokens or components from Figma | `CLAUDE.md` → "Figma", "Theme & Tokens"; `DESIGN.md` | `ucl-ds-sync` |
| Build or change a component | `CLAUDE.md` → "Creating a Custom Component", "Updating an Existing Component"; `SIZE-SCALE.md`; `CONVENTIONS.md` → "Descriptions"; `DESIGN.md` | `ucl-generate-component` (from Figma) |
| Build or change a layout | `ARCHITECTURE.md`; `CLAUDE.md` → "Sample Data"; the screen's PRD | `ucl-generate-layout` (from Figma) |
| Add or change animation | `MOTION.md` | none |
| Write or review UX copy | `DESIGN.md` → "Brand voice" | `<project>-copywriter` (`project-copywriter` before setup) |
| Check that an agent can use the package | `CLAUDE.md` → "Current Component APIs" | `ucl-agent-readiness` (report only) |
| Check that layouts are ready for developer handoff | `ARCHITECTURE.md`; `CLAUDE.md` → "Sample Data"; `prds/` | `ucl-handoff-readiness` (report only) |
| Audit accessibility | `DESIGN.md` | `ucl-wcag-audit` (report only) |
| Version and release | `CLAUDE.md` → "Release & Publishing"; `CONVENTIONS.md` → "Versioning" | none |

## Skills

Skills are packaged workflows: a folder with a `SKILL.md`. They live in the maintainers' agent setup, not in git, so a fresh clone or another agent may not have them, and each repo may have a different set.

- Use a skill when the task matches it and it's available. Skills read the documents above before they start; where the two disagree, the documents win.
- When a skill isn't available, say so, and don't reconstruct its procedure from its name. A build task can still be done from the documents in its row. Setup, discovery and the audits can't: report the skill as missing and ask how to proceed, instead of improvising its output.

## How to work

- Don't invent product behavior. When the PRDs don't settle something, ask, or mark it open as `CONVENTIONS.md` → "Status labels" says.
- Reuse before you add: use the existing component, token or pattern for the same concept, never a lookalike or a raw value.
- Keep the docs current in the same change: the PRD for a product decision, `DESIGN.md` for a rule a resync could undo, `ARCHITECTURE.md` for layout wiring, and `CLAUDE.md` → "Current Component APIs" for a component's API.
- When the docs don't define something, ask, then record the answer in the document that owns it.
- `.claude/` is each maintainer's local setup and is gitignored. Don't commit it or copy its contents into committed files.

## Before you finish

- Code changed: `npm run lint` and `npm run build` pass (`CLAUDE.md` → "Quick Reference").
- A component added or changed: its stories cover every variant and state, and `src/index.ts` exports what it should.
- A doc changed: every file and section it names exists.
- Say what you couldn't check, and why.

## Ask first

- Changing a validated `BRIEF.md`.
- Creating a PRD (ask whether it's a new PRD or a section of an existing one).
- A breaking change: renaming or removing a component, prop, variant, token or export, or changing a default.
- Changing the stack, adding a dependency, or adding a component category `CLAUDE.md` doesn't list.
- Changing a real component for an exploration, or moving an exploration into `src/`.
- Pushing, releasing a version or publishing the package.

## This file

Every UCL repo has the same copy. Put project-specific values and rules in `CLAUDE.md` or the documents above, never here.
