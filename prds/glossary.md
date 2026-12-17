<!--
Created: Oct 22, 2026
Created by: Julio Caunedo
Last updated: Dec 17, 2026
Latest update: **SBAR** was added (PRD ESC-OD-14). **Clinician Intuition Alert** says what clinicians see it called, a concern, and it and **Evidence snapshot** cite the new PRDs Clinician concerns (CNC-010) and Escalation (ESC-012). **Escalation** was added (ESC-005 to ESC-007). Why: the word was used for a clinician's action, for unanswered work and for a patient getting worse.
Recent updates: On Dec 16, 2026, **Sepsis bundle compliance** was added (PRD VSP-004), **Start handoff** and **Handoff acknowledgment** followed the built shift handoff, and **Illness severity** was added (PRD HND-021). **Acceptance rate (AI agent)**, **Audit trail**, **Recording consent profile** and **Reference protocol** came with PRDs System Administration and Client Administration. On Dec 15, **Co-signature (supervising)** was added and **Family contact** became several people on the hospital's record.
Scope: Every term used across the Intercept Live design phase: the System Specification, the Design Phase Team Brief, PRDs in prds/, and the UCL docs (CLAUDE.md, DESIGN.md, MOTION.md, SIZE-SCALE.md).
Purpose: One shared vocabulary for design, product, engineering and clinical reviewers, so a term means the same thing in every spec, screen and component.
-->

# Glossary

The terms used in the Intercept Live project, grouped by domain. Inside each group, terms are alphabetical.

Design system and UCL terms (tokens, components, Figma files, Storybook) are in Storybook's Glossary page (`src/docs/glossary.mdx`).

Each table has three columns: the term, its definition, and the document it comes from.

| Source tag | Document |
| --- | --- |
| Spec §x, Spec Introduction, Spec Appendix A | `documents/Intercept Live - Virtual Care OS - System Specifications.md` (Draft v0.1, May 2026) |
| Brief | `documents/Intercept Live Design Phase Team Brief.md` (Oct 20, 2026) |
| Left Nav Spec | `documents/Intercept Live — Left Nav Spec.md` (Nov 14, 2026) |
| Requirements §x, Requirements <ID>, or the ID alone (PD-, SV-, AL-, VS-, OE-, CD-, CC-, SC-, SA-, CA-, CH-, HO-, BR-, Q-) | `documents/specs/requirements-specification.md` (v0.7, Cowork snapshot Oct 29, 2026) |
| DU-xx | `documents/specs/design-update-spec.md` (v1.0, Cowork snapshot Oct 29, 2026) |
| Simulator SD-xx, SIM-xx | `documents/specs/simulator-specification.md` and `documents/specs/simulator-requirements.md` (v0.6, Cowork snapshot Oct 29, 2026) |
| Demo Use Cases (Scenario n or Sn, step n, site table, demo rules) | `documents/scenarios/InterceptLIVE_Demo_Use_Cases.pdf`, the demonstration scenarios |
| Client feedback (date) | Intercept's feedback in a review on that date, recorded in the PRD cited beside it |
| PRD Account menu, PRD ACM-xxx | `prds/account-menu.md` |
| PRD Alert maximized modal, PRD AMM-xxx | `prds/alert-maximized-modal.md` |
| PRD App header, PRD HDR-xxx | `prds/app-header.md` |
| PRD Bedside camera, PRD CAM-xxx | `prds/bedside-camera.md` |
| PRD Care plan, PRD CPL-xxx | `prds/care-plan.md` |
| PRD Care coordination, PRD CCO-xxx | `prds/care-coordination.md` |
| PRD Shift handoff, PRD HND-xxx | `prds/shift-handoff.md` |
| PRD Shared bedside tasks, PRD BTK-xxx | `prds/bedside-tasks.md` |
| PRD Clinical communication, PRD COM-xxx | `prds/clinical-communication.md` |
| PRD Clinical documentation, PRD CDO-xxx | `prds/clinical-documentation.md` |
| PRD Clinical surveillance, PRD CSU-xxx | `prds/clinical-surveillance.md` |
| PRD Clinician concerns, PRD CNC-xxx | `prds/clinician-concerns.md` |
| PRD Escalation, PRD ESC-xxx | `prds/escalation.md` |
| PRD Family update, PRD FAM-xxx | `prds/family-update.md` |
| PRD Marketplace, PRD MKT-xxx | `prds/marketplace.md` |
| PRD Care team, PRD CTM-xxx | `prds/care-team.md` |
| PRD Census list, PRD CNL-xxx | `prds/census-list.md` |
| PRD Chat composer, PRD CC-xxx | `prds/chat-composer.md` (not the Requirements' CC- IDs) |
| PRD Inbox, PRD INB-xxx | `prds/inbox.md` |
| PRD Messages, PRD MSG-xxx | `prds/messages.md` |
| PRD Monitoring, PRD MON-xxx | `prds/monitoring.md` |
| PRD Monitoring card, PRD PMC-xxx | `prds/monitoring-card.md` |
| PRD Order entry, PRD ORE-xxx | `prds/order-entry.md` |
| PRD Outcomes dashboard, PRD OUT-xxx | `prds/outcomes-dashboard.md` |
| PRD Patient card, PRD PC-xxx, and "PRD §x" in sections 9 and 14 | `prds/patient-card.md` |
| PRD Patient details, PRD PD-xxx | `prds/patient-details.md`, the page, and each tab's PRD below (a PD- ID is in the PRD of the tab it belongs to) |
| PRD Patient details — Overview, PRD PDO-xxx | `prds/patient-details-overview.md` |
| PRD Patient details — Timeline, PRD PDT-xxx | `prds/patient-details-timeline.md` |
| PRD Patient details — Labs, PRD PDL-xxx | `prds/patient-details-labs.md` |
| PRD Patient details — Chart, PRD PDC-xxx | `prds/patient-details-chart.md` |
| PRD Patient details — Sepsis, PRD PDS-xxx | `prds/patient-details-sepsis.md` |
| PRD Patient details — Medications, PRD PDM-xxx | `prds/patient-details-medications.md` |
| PRD Patient details — Orders, PRD PDR-xxx | `prds/patient-details-orders.md` |
| PRD Patient details — Notes, PRD NTE-xxx | `prds/patient-details-notes.md` (was `prds/notes.md` until Dec 14, 2026) |
| PRD Patient details — EMR, PRD PDE-xxx | `prds/patient-details-emr.md` |
| PRD Patient monitor, PRD PMN-xxx | `prds/patient-monitor.md` |
| PRD Patients, PRD CEN-xxx | `prds/patients.md` |
| PRD Schedule, PRD SCH-xxx | `prds/schedule.md` |
| PRD System Administration, PRD SYA-xxx | `prds/system-administration.md` |
| PRD Client Administration, PRD CLA-xxx | `prds/client-administration.md` |
| PRD Sidebar, PRD NAV-xxx | `prds/sidebar.md` |
| PRD Specialty Care Access, PRD SCA-xxx | `prds/specialty-care-access.md` |
| PRD Transitions of care, PRD TOC-xxx | `prds/transitions-of-care.md` |
| PRD Virtual Sepsis, PRD VSP-xxx | `prds/virtual-sepsis.md` |
| intercept.ds <component> | The intercept.ds Figma file, the design system's components |
| Intercept-Live <frame> | The Intercept-Live Figma file, the app's screens |
| CLAUDE.md, DESIGN.md, MOTION.md, SIZE-SCALE.md | UCL project docs |
| Vendor documentation (e.g. GE CARESCAPE Central Station manual) | The vendor's own manual, named in full |
| General | Standard industry or clinical meaning. Not defined in a project document |

**Rules for this file:**

- One meaning per term. If two documents use a term differently, the entry says so with ⚠️ and the conflict is listed in "Open naming conflicts" at the end.
- PRD vocabulary marked *proposed* is not approved by Intercept's clinical or product leadership. Don't present it as final in screens or external material.
- Every source tag a term cites has its row in the table above. A new tag gets its row in the same change.
- When a new spec or PRD introduces a term, add it here in the same change and update `Last updated:`. A new design system or UCL term goes in `src/docs/glossary.mdx` instead.

---

## 1. Organizations, products and the engagement

| Term | Definition | Source |
| --- | --- | --- |
| **Archie** | Archie's AI full-stack application builder. It writes a Blueprint first, then generates a production application from it. The Intercept Live prototype is built in Archie. | Brief |
| **Archie Labs** | Archie's professional-services arm. Ran the strategy engagement with Intercept and runs this design phase. | Brief |
| **Blueprint** | Archie's structured upfront specification (modules, user types, services, integrations, visual prototype) written before any application code. The System Specification plays the same role for this engagement. | Spec Appendix A |
| **Change request** | Any scope beyond what the SOW commits to, such as an extra demonstration scenario. Goes to Carlos. | Brief |
| **Demonstration scenario** | One of about six end-to-end stories the prototype must run, agreed with Intercept early in the engagement. None are fixed yet. | Brief |
| **Design phase** | The current engagement (Oct 20, 2026 to Jan 20, 2027). It turns the System Specification into detailed designs for ten modules, a design system and an interactive prototype. | Brief |
| **Design & Prototype Package** | The consolidated deliverable Intercept receives: prototype, screen designs, design system, module definitions, user stories and handoff files. Everything in it must be usable outside Archie. | Brief |
| **Five high-fidelity screens** | The vision screens delivered with the System Specification. They show intent. They are not a design specification or the design system. | Spec §9.4 |
| **Intercept / Intercept Telehealth** | The client. Provides 24/7 virtual critical care to hospitals and health systems, with board-certified intensivists covering ICU patients remotely across multiple facilities. | Brief |
| **Intercept Live** | Working name of the platform. ⚠️ **Gap:** final naming is still open for brand and marketing review. | Spec Appendix A |
| **Module definitions and user stories** | The written deliverable for each in-scope module: definition, user stories and screen-level specifications. Due Jan 20, 2027. | Brief |
| **Pitch deck** | Intercept's investor and customer deck. Source of the three-axis network-effects framing (hospitals, intensivists, real-time clinical data). | Spec Appendix A |
| **Prototype** | The interactive, full-stack demonstration application (React frontend, AWS-centric backend) built in Archie on synthetic data. A design and demonstration artifact, never for clinical use. Initial version due Nov 12, 2026; final version Dec 20, 2026. | Brief |
| **Real-time data simulator** | Internal Archie Labs tooling that streams synthetic data into the prototype the way live hospital sources would (bedside monitors, ventilators, infusion pumps, lab and ADT feeds, EHRs). Runs only during demos. Not delivered to Intercept. | Brief |
| **Sanctioned integration story** | What external demos may show. Screen-operated extraction and Overlay fallback paths must not appear in anything Intercept may show externally. | Brief |
| **Service-as-Software** | Intercept's target business model. Its own technology, AI and automation change the unit economics and reduce dependence on clinical staffing. | Brief |
| **Specialty Care Access** | In-scope area that adds on-demand specialist consults (tele-stroke, tele-cardiology, tele-psychiatry and adjacent specialties), specialist matching, the consult workflow, imaging review, structured recommendations back to the requesting hospital, and the marketplace behind it. The spec covers it only at concept depth, so this phase writes its specification. | Brief |
| **Synthetic data** | Made-up patient data. The only data allowed in the prototype, the simulator, working files, design files and screenshots. | Brief, PRD PC-180 |
| **System Specification** | *Intercept Live — Virtual Care OS System Specification*, Draft v0.1, May 2026. Defines the platform's what and why: 18 modules, Core Services, Integrations and 13 AI agents. Doesn't cover the how (tech stack, schemas, APIs, wireframes). | Spec Introduction |
| **Virtual Care OS** | The platform's descriptive name: the operating system for distributed acute care. ⚠️ **Gap:** subject to brand review, like Intercept Live. | Spec §1 |

---

## 2. Platform structure

| Term | Definition | Source |
| --- | --- | --- |
| **2027 Marketplace** | Capabilities that activate when the Marketplace module ships in 2027. One of the spec's three scope labels, with v1 and roadmap. | Spec Introduction |
| **Core Service** | A non-user-facing platform primitive that Intercept builds and every module consumes (e.g. Patient Data Aggregation, Telemetry Ingestion). The spec lists 25. Production Core Services are out of scope for this phase. | Spec §6, Brief |
| **Deep-dive module** | One of the three modules the spec covers in full depth: Provider Desktop, Tele-Critical Care Clinical Surveillance and Virtual Sepsis. Marked ★ in the spec. | Spec §5 |
| **Experience layer** | User-facing surfaces: Provider Desktop, Surveillance, Care Coordination, Documentation, Order Entry, Clinical Alerting, System Administration and Client Administration. | Spec §5 |
| **Infrastructure layer** | The fourth layer: Core Services and Integrations. Not user-facing. | Spec §5 |
| **Integration** | A connection to an external system that Intercept consumes (an EMR, device, messaging tool or identity provider). The spec lists 39. | Spec §7 |
| **Intelligence layer** | Protocol-driven and analytic modules: Virtual Sepsis, Protocol Framework, Clinical Analytics & Benchmarking, Compliance & Reporting. | Spec §5 |
| **Mobile companion** | The narrow v1 mobile experience: notifications, chat, shift schedule and acknowledging urgent escalations. Native mobile is a future enhancement. | Spec §9.3 |
| **Module** | A product unit that ships, prices and evolves independently on shared Core Services. The spec defines 18, across three layers. | Spec §5 |
| **Operations layer** | Workforce and back-office modules: Provider Onboarding, Credentialing, Scheduling & Coverage, Hospital Onboarding & Deployment, Care Orchestration and Marketplace. | Spec §5 |
| **Roadmap** | Architecturally provisioned, but not shipping in v1. | Spec Introduction |
| **v1** | In scope for the initial production build. | Spec Introduction |
| **Workspace** | One of the three shells the user sees: the **Provider Desktop** (clinicians), the **Administration workspace** (System Administrators, Client Administrators, Client Managers) and the **Marketplace workspace** (2027). "Three workspaces, not eighteen modules." In the Left Nav Spec they're named **Clinical**, **Administration** and **Marketplace**, each with its own Sidebar, landing page and search scope; a user with more than one switches between them with the **workspace switcher**. | Spec §9.2, Left Nav Spec, PRD NAV-010 |

---

## 3. Tenancy, roles and access

| Term | Definition | Source |
| --- | --- | --- |
| **Client tenant** | A hospital, health system or similar customer organization on the platform. Either an Intercept-services client or a SaaS-only client. | Spec Introduction |
| **Home tenant** | The organization that employs a user and manages their identity. Independent of operational scope. | Spec §3 |
| **Intercept-services client** | A client tenant that gets 24/7 clinical coverage from Intercept on top of the platform. | Spec §3 |
| **Intercept tenant** | The tenant for Intercept's own users and workflows. Home tenant of Intercept's service-deliverer clinicians. | Spec Introduction |
| **Offshore-resource exclusion** | A contractual rule that keeps offshore staff away from a tenant's data or work. Enforced by Tenancy and Data Isolation. | Spec §6.4 |
| **Operational scope (scope of operation)** | The set of client tenants whose data a user may access for their work. An Intercept clinician's home tenant is Intercept; their operational scope is the hospitals they cover. | Spec §3 |
| **Role composition** | Combining permissions instead of creating a new User Type, e.g. a CMO with Intensivist permissions plus elevated System Administrator permissions. | Spec §6.3 |
| **SaaS-only client / SaaS-only tenant** | A client that licenses the platform to run its own tele-critical care program, without Intercept's clinical services. | Spec §3 |
| **Service-deliverer** | A role whose work is delivering clinical services across one or more tenants: Intensivist, APP, Critical Care RN, Scheduling Coordinator, Support Coordinator and Operations Lead. Never combined with service-consumer roles (a hospital bedside nurse and an Intercept Critical Care RN are different User Types). | Spec §3 |
| **Tenant** | An organizational scope in the multi-tenant architecture: the Intercept tenant and one client tenant per customer. | Spec §6.4 |
| **Tenant isolation** | Patient data stays inside its originating hospital tenant. A multi-hospital view may compose cards from several authorized tenants at the presentation layer, but never merges their identifiable patient records. No design may show patient data aggregated across tenants. | Spec §6.4, Brief, PRD PC-150 |
| **User Type** | A defined role with its own home tenant, operational scope, needs and capabilities. See section 4. | Spec §3 |

---

## 4. User types and stakeholders

| Term | Definition | Source |
| --- | --- | --- |
| **Advanced Practice Provider (APP)** | A critical care Nurse Practitioner (NP) or Physician Assistant (PA), licensed and privileged to deliver tele-critical care under state scope-of-practice rules. Pairs with an intensivist, or covers independently where scope permits. Intercept's note templates call them **APC** (advanced practice clinician). | Spec §3.2, PRD Patient details — Notes |
| **Client Administrator** | Hospital-side or client-organization administrator with full authority over their tenant's configuration: integrations, protocols, note flows, clinician access, identity federation and alerts. | Spec §3.8 |
| **Client Manager** | Hospital-side operational leader (e.g. a tele-critical care program director) who can see the platform's activity at their facility but has no configuration, security or governance authority. | Spec §3.9 |
| **CMIO (Chief Medical Information Officer)** | Hospital physician executive who owns clinical-system integration decisions. Acts through the Client Administrator, with no own UI in v1. | Spec §3.11 |
| **CMO / CNO (service-deliverer tenant)** | Senior clinical leaders modeled through role composition, not as their own User Type. | Spec §3.11 |
| **Critical Care RN** | Registered nurse with critical care training doing remote surveillance and care coordination. Monitors telemetry, recognizes deterioration, escalates to intensivists and coordinates with bedside teams. Distinct from the Hospital Bedside Nurse. | Spec §3.3 |
| **Hospital Administrator** | Commercial sponsor at the hospital. Receives executive reporting. No direct platform use. | Spec §3.11 |
| **Hospital Bedside Nurse** | The on-shift Intercept clinician's main chat counterparty. Reaches the platform through the hospital's messaging tools and bedside camera, not their own UI (roadmap). | Spec §3.11 |
| **Hospital IT and Security** | Owns identity federation, network access and security review. Engages during deployment and audits. | Spec §3.11 |
| **Independent Clinician (Marketplace)** | A self-registered, credentialed clinician or specialist who finds and accepts shifts through the 2027 Marketplace as an independent network member. | Spec §3.10 |
| **Intensivist** | Board-certified critical care physician delivering 24/7 remote coverage across several hospitals at once. The platform's primary and most cognitively loaded clinical user. | Spec §3.1 |
| **NP / PA** | Nurse Practitioner / Physician Assistant. The two kinds of APP. | Spec Appendix A |
| **Operations Lead** | Operations executive who owns credentialing, licensing, privileging, hospital implementation logistics and cross-functional coordination. | Spec §3.6 |
| **Scheduling Coordinator** | Builds and publishes the provider shift schedule, checking requests against the Eligibility Rules Engine. | Spec §3.4 |
| **Support Coordinator** | Handles day-to-day reconciliation that keeps shifts running: call-queue logins, online/offline toggles, schedule-versus-coverage checks and call routing. | Spec §3.5 |
| **System Administrator** | Intercept-internal platform administrator. The only User Type with cross-tenant access. ⚠️ The spec calls that access unrestricted; the requirements limit it to operational, non-patient data (conflict 14). | Spec §3.7, SA-04 |

---

## 5. Operating modes and integration posture

| Term | Definition | Source |
| --- | --- | --- |
| **AI Visual Perception and Screen Operation** | A Core Service that reads data from, and operates, hospital systems through their user interfaces when no API exists (Citrix-delivered EMRs, vendor dashboards, portals). Disclosed to the hospital and consented to in the deployment agreement. ⚠️ **Constraint:** never shown in external demo material. | Spec §6.17, Brief |
| **Hybrid posture** | Integrated for some capabilities and Overlay for others, configured per feature per tenant. Most production deployments will be hybrid. | Spec §4.3 |
| **Integrated Mode** | Direct, native integration with the hospital's EMR, devices, identity and messaging, including approved write-back. The target state for every customer. | Spec §4.1 |
| **Intercept standard format** | The one way Intercept clinicians write a note, whatever the hospital. The platform converts it into each hospital's note structure (Epic, Cerner, Meditech) on write-back. Intercept's templates in a hospital's Epic are that hospital's converted form, not the standard format. | Spec §5.4, CD-09, PRD Patient details — Notes |
| **Operating Mode** | How the platform connects to a given hospital: Integrated, Overlay or hybrid. Set per hospital tenant. Decides how most modules behave. | Spec §4 |
| **Overlay Mode** | Working without deep EMR integration, through narrower channels: read-only exports, deep links into the EMR, AI Scribe output pasted or delivered as PDF, the hospital's own messaging. Not a degraded experience; only the data depth differs. | Spec §4.2 |
| **Piggyback integration** | An Integrated-mode deployment that gets data through the hospital's existing tele-critical care vendor (Ceiba, eCareManager) instead of building direct integrations. The usual first deployment at existing Intercept customers. | Spec §4.1 |
| **Screen-operated integration** | Getting data through AI Visual Perception and Screen Operation instead of APIs. Weeks of hospital IT effort instead of months. | Spec §4.2 |
| **Write-back** | The platform writing documentation, orders or alerts into the hospital EMR (the system of record). Gated by hospital permission. Most hospitals won't allow order write-back for now. | Spec §4.1, §5.5 |

---

## 6. Modules

| Term | Definition | Source |
| --- | --- | --- |
| **Care Coordination, Communication & Telepresence** | Unified messaging, calls and bedside camera across every covered hospital. Solves the problem that only one hospital's Epic Secure Chat can be active on a desktop at a time. | Spec §5.3 |
| **Care Orchestration** | The workflow engine that links the Operations modules: credentialing → scheduling → shift activation → care delivery → handoff → reporting. Deferred this phase. | Spec §5.17 |
| **Client Administration** | The client tenant's admin surface: integrations, protocols, note flows, clinician access, alerts and per-feature mode toggles. | Spec §5.8 |
| **Clinical Alerting & Events** | Manages the alert lifecycle (ingestion, evaluation, prioritization, presentation, acknowledgment, escalation, resolution, audit) for machine-generated and human-generated alerts. | Spec §5.6 |
| **Clinical Analytics & Benchmarking** | Outcomes, productivity and operational analytics across hospitals and the network. Deferred this phase. | Spec §5.11 |
| **Clinical Documentation** | The note authoring surface: structured templates, lexicon, AI Scribe, dictation and EMR sync. Intercept clinicians document one way whatever the hospital. | Spec §5.4 |
| **Compliance & Reporting** | Regulatory and contractual reporting: CMS SEP-1 abstraction, Leapfrog IPS support and future regimes. Deferred this phase. | Spec §5.12 |
| **Credentialing** | The credentialing-data substrate. Mirrors partner data (Modio Health) and maintains the credentialing matrix (the Green Sheet). Deferred this phase. | Spec §5.14 |
| **Hospital Onboarding & Deployment** | The go-live workflow for a new client tenant: integration setup, hardware, training, pilot and handoff to operations. Deferred this phase. | Spec §5.16 |
| **Marketplace** | The two-sided matching engine (hospital demand, credentialed clinician supply) for shift coverage and on-demand specialist consults, with take-rate accounting. Activates 2027. In this phase it is designed as part of Specialty Care Access. | Spec §5.18, Brief |
| **Order Entry** | Order visibility and tracking, AI-suggested order changes for one-click clinician action, and groundwork for write-back. | Spec §5.5 |
| **Protocol Framework** | The meta-module that protocol modules are built on: a screening engine, longitudinal patient-state tracker and compliance engine. Virtual Sepsis is the first instance. ⚠️ **Gap:** the spec glossary calls it a Core Service, but §5.10 lists it as an Intelligence-layer module. Deferred this phase. | Spec §5.10 |
| **Provider Desktop (Single Pane of Glass)** ★ | The unified clinician workspace: multi-hospital census, patient detail, telemetry, alerts, communication, documentation and the conversational clinical assistant in one place. | Spec §5.1 |
| **Provider Onboarding** | Recruitment, screening and pre-credentialing intake, through the CLP interview and contract. Deferred this phase. | Spec §5.13 |
| **Scheduling & Coverage** | Eligibility-aware shift construction and coverage publication. Replaces QGenda plus the Green Sheet. Deferred this phase. | Spec §5.15 |
| **System Administration** | Intercept-only platform administration: tenant lifecycle, global rules, AI agent governance, integration health and cross-tenant audit. | Spec §5.7 |
| **Tele-Critical Care Clinical Surveillance** ★ | The continuous monitoring surface where clinicians watch their patient panel, evaluate alerts, control bedside cameras and decide when to escalate. Shown to clinicians as **Monitoring** (Sidebar item and page name, Oct 26, 2026). | Spec §5.2 |
| **Virtual Sepsis** ★ | The first protocol-driven Intelligence-layer module. Screens for sepsis on the CMS SEP-1 baseline, tracks the 3- and 6-hour bundles, and reports compliance, with tenant-specific protocol additions. | Spec §5.9 |

---

## 7. Core Services

| Term | Definition | Source |
| --- | --- | --- |
| **Agentic AI Framework** | Runtime that hosts every AI agent: prompts, tools, model routing, decision-rationale capture and enforcement of each agent's declared autonomy posture. | Spec §6.15 |
| **AI Governance and Safety** | Enforces the recommendation-versus-autonomous boundary and FDA posture, and provides explainability, agent behavior audit and drift detection. | Spec §6.16 |
| **Analytics and Data Warehouse** | Analytics substrate for benchmarking and reporting, with strict tenant isolation. | Spec §6.23 |
| **Audit and Compliance Logging** | Tamper-resistant, HIPAA-grade log of every clinical action, configuration change, AI-agent decision and access event. | Spec §6.8 |
| **Authorization and Role Management** | Role-based access control, scoped per module, tenant and data-residency boundary, with role composition. | Spec §6.3 |
| **Billing, Payments, and Subscription** | SaaS subscriptions, services billing (per ADC), Marketplace take-rate accounting and settlement. | Spec §6.24 |
| **Conversational AI** | Substrate for "chat with the chart", admin configuration help and natural-language queries, with hallucination guardrails and citations. | Spec §6.14 |
| **Eligibility Rules Engine** | The Green Sheet replacement. Codifies provider × hospital × privilege × license × training × time zone × supervision rules. | Spec §6.7 |
| **Event Bus** | Typed, audited, tenant-scoped publish/subscribe for state changes across modules. | Spec §6.22 |
| **File and Document Storage** | Encrypted storage for notes, credentialing documents, implementation artifacts and contracts. | Spec §6.18 |
| **Identity and Authentication** | SSO, hospital identity federation, MFA, session continuity (no Citrix-style timeouts) and hospital-credential vaulting. | Spec §6.1 |
| **Messaging** | In-platform threaded messaging plus bridges to Epic Secure Chat, Cerner Secure Messaging and TigerConnect. | Spec §6.11 |
| **Multi-Language Support** | Localization and language-aware AI. Spanish is the v1 priority; the UI must allow about 25% text expansion. | Spec §6.25, §9.2 |
| **Notifications** | Multi-channel delivery (in-app, email, SMS, push, voice) with priority routing, deduplication and delivery confirmation. | Spec §6.10 |
| **Patient Data Aggregation** | The unified patient model, built within a single tenant, that the Provider Desktop renders and every clinical module consumes. | Spec §6.5 |
| **Presence and Status** | Real-time clinician availability: in-camera, on-shift, call-queue assignment and Teams status. | Spec §6.12 |
| **Search and Indexing** | Tenant-scoped search across patients, clinicians, hospitals, protocols and documents. | Spec §6.9 |
| **Telemetry Ingestion** | Continuous stream processing for bedside monitors, ventilators, smart pumps, lab feeds and ADT events. | Spec §6.6 |
| **Template and Lexicon Management** | Smart phrases, note, protocol and eligibility templates, with tenant overrides. | Spec §6.19 |
| **Tenancy and Data Isolation** | Enforces per-tenant data partitioning at the data, API and audit layers, plus mode, tier and resource-assignment configuration. | Spec §6.4 |
| **User Management** | Lifecycle for every User Type, with provisioning paths per tenant. | Spec §6.2 |
| **Voice and Telephony** | VOIP routing, queues and recording. Eventual replacement or absorption of TeleCloud. | Spec §6.13 |
| **Workflow Engine** | Generic state-machine and event-driven orchestration used by operations workflows and clinical protocols. | Spec §6.20 |
| **Work Management and Inbox** | One inbox for everything a user must act on, plus shift summaries and handoff artifacts. | Spec §6.21 |

---

## 8. AI agents and AI governance

| Term | Definition | Source |
| --- | --- | --- |
| **Acceptance rate (AI agent)** | *Proposed* how often clinicians take what an agent suggests: accepted plus modified, over the suggestions they decided, always with its count. Suggestions left to elapse show apart. | SA-03, BR-07, PRD SYA-031 |
| **AI agent** | A governed AI component hosted by the Agentic AI Framework, with a declared autonomy posture and regulatory posture. The spec defines 13. | Spec §8 |
| **AI Scribe** | Ambient-listening agent that drafts structured notes from the bedside camera session for the clinician to review, edit and sign. Semi-autonomous. The key feature in Overlay deployments. | Spec §8.6 |
| **Autonomy posture** | How much an agent may do on its own. **Recommendation-only:** suggests, and a human acts. **Semi-autonomous:** maintains state or drafts output by itself, but every clinical action is taken by a clinician. | Spec §8 |
| **Citation (AI)** | Every fact in an AI response traces back to a retrievable source (vitals, labs, notes, orders). | Spec §8.7 |
| **Clinical decision support (CDS)** | Regulatory category. The agent suggests and the clinician decides, with full authority. | Spec Appendix A |
| **Clinical decision-making** | Regulatory category. Output a clinician would reasonably rely on in place of their own judgment. Needs FDA SaMD clearance before it can ship. | Spec Appendix A |
| **Conversational Clinical Data Agent** | "Chat with the chart" in Provider Desktop. Retrieves and summarizes patient data with citations. Never diagnoses, recommends therapy or acts. | Spec §8.7 |
| **Conversational Operational Data Agent** | Natural-language queries over operational data for administrators. | Spec §8.8 |
| **Coverage Optimizer** | Suggests schedule constructions. The Scheduling Coordinator approves. | Spec §8.10 |
| **Credentialing Concierge** | Mirrors external credentialing state into the platform and flags exceptions for human review. | Spec §8.9 |
| **Deterioration Predictor** | Roadmap agent that would forecast deterioration ahead of threshold alarms. Gated behind FDA SaMD clearance. ⚠️ **Constraint:** must not appear as an operational prediction in v1 screens. | Spec §8.4, PRD PC-032 |
| **Drift detection** | Monitoring an agent's precision, recall and behavior over time. Drift triggers System Administrator review. | Spec §8.1, §8.13 |
| **Hallucination guardrails** | Controls in Conversational AI that stop responses from stating facts with no source. | Spec §6.14 |
| **Model provider** | The LLM vendor behind an agent (Anthropic, OpenAI, Google), configured per agent, tenant and task. | Spec §8.14 |
| **Operational/administrative (regulatory posture)** | Agents outside clinical decision support, such as scheduling, credentialing and billing. | Spec §8 |
| **Order-Entry Suggestion Agent** | Suggests narrowly scoped order changes (vent-order alignment, sepsis-bundle alignment, electrolyte replacement) for one-click clinician action. | Spec §8.5 |
| **Professional Fee Optimization Agent** | Surfaces coding-alignment opportunities for critical care professional fees (CPT 99291/99292). | Spec §8.12 |
| **Regulatory posture** | An agent's declared regulatory category: clinical decision support, clinical decision-making or operational/administrative. | Spec §8.13 |
| **Sepsis Sniffer** | Screens patients continuously for sepsis on CMS SEP-1 criteria (SIRS, organ dysfunction, suspected infection), with population exclusions. Surfaces candidates with an evidence trail. The clinician confirms or rejects. Recommendation-only. | Spec §8.1 |
| **Sepsis Tracker** | Tracks confirmed sepsis cases through the SEP-1 3- and 6-hour bundle windows, shows on-track and off-track state, and prompts before deadlines pass. Semi-autonomous. "Sniffer detects; Tracker manages." | Spec §8.2 |
| **Status Appropriateness Agent** | Flags inpatient-versus-observation status mismatches (Two-Midnight Rule) for clinician and utilization-management review. | Spec §8.11 |
| **Three-state action telemetry** | How every agent recommendation is recorded: **action taken**, **action explicitly declined with rationale**, or **action elapsed without review**. | Spec §8.2, Appendix A |
| **Vent-Order Mismatch Agent** | Compares active ventilator settings with the latest active ventilator order and surfaces mismatches as alerts with a structured comparison. Never changes orders or settings. v1 member of the roadmap **Ventilator Optimization** agent family (ARDS, VAE avoidance, ventilator liberation). | Spec §8.3 |

---

## 9. Clinical alerts, data quality and Patient card states

The terms in this section come from the Patient card PRD. Vocabulary marked *proposed* is not yet approved (PRD §23, open decisions).

| Term | Definition | Source |
| --- | --- | --- |
| **Ack, Ack'd** | Short labels for **Acknowledge** (the action) and **Acknowledged** (the status after it), used only where a button is too narrow for the full word, e.g. the patient page's Alerts panel. Screen readers hear the full word. | PRD AMM-005 |
| **Acuity score** | A number for patient severity or care needs from an approved scoring method, with its scoring system, timestamp and source. *Proposed* categories: Low, Moderate, High, Critical, Unknown. High acuity is not the same as an active critical alert. | PRD PC-030 |
| **Acuity change** | The difference between the current acuity score and the score 24 hours earlier (the default comparison window), shown as e.g. `▲ +3 in 24 h`. Shown instead of a status word like "Stable". | PRD PC-030 |
| **Acuity level** | The patient's measured severity at the last calculation, on one named score (e.g. `NEWS2 10 · High`), with the time it was calculated. A measurement, not an overall condition. Placeholder `{acuity-level}`. | PRD PC-030 |
| **Alert** | A clinical or operational event from Clinical Alerting & Events. Origins: physiological thresholds, derived acuity, protocols, sepsis screening, vent-order mismatch, Clinician Intuition Alerts and operational events (census change, handoff due). | Spec §5.6, PRD §10.1 |
| **Alert category** | *Proposed* grouping of alerts by kind: Clinical, Operational, Administrative. Separate from severity. ⚠️ **Decision needed:** PC-OD-15. | PRD §15.1 |
| **Alert flag** | *Proposed* the flag an open alert puts first in the alert panel's tag row and on the patient's Monitoring card, named in a word or two for what the alert is about ("PEEP", "CHF exacerbation"), not as a diagnosis. Clicking it shows the alert's title, its recommendation, its key clinical findings and its source (Flag details). Only while the alert is open. A sepsis alert's flag gives way to the **Sepsis flag**. | PRD Alert maximized modal AMM-011 |
| **Alert lifecycle** | *Proposed* UI states. **Active:** unresolved. **Acknowledged:** an authorized clinician has seen it. **Escalated:** routed for more clinical attention. **Resolved:** has a documented resolution. Acknowledging doesn't resolve an alert, escalating doesn't close it, and resolved alerts stay in history. | PRD PC-071 |
| **AI Notetaker** | *Proposed* the AI Scribe in a video consult: under the call (in the alert panel, the consult without an alert and the patient page's Video consult panel), it starts as the call connects and records the consultation once everyone on the call has approved (a request goes to each party without a standing approval), then drafts clinical notes for the clinician to review, edit and approve. States: AI Notetaker, Waiting for approval, Capturing consultation, Preparing notes, Notes ready for review. | PRD Alert maximized modal, Spec §8.6, NTE-073 |
| **Alert maximized modal** | *Proposed* one alert opened in full over the current page, "the alert modal": the patient and the alert with its lifecycle actions, Clinical info (key clinical findings, history and labs, the video consult) and Pathway (a suggested care pathway). Opened from a card's alert bar, an alert toast or a card's Video consult. Since Nov 3, 2026 it opens as the alert panel: the patient and the alert, the key findings in its Alert flag, and Video consult and View pathway opening panels beside it. | PRD Alert maximized modal |
| **Alert severity** | *Proposed* taxonomy: Critical, High, Medium, Low. ⚠️ **Decision needed:** final names, ordering and clinical behaviors (PC-OD-05). | PRD PC-070 |
| **Alert source** | *Proposed* origin shown on an alert: AI agent (agent chip), Device (e.g. "Bedside monitor"), Rule ("Protocol"), Manual ("Flagged by…", a Clinician Intuition Alert) or System. ⚠️ **Decision needed:** PC-OD-15. | PRD §15.1 |
| **Device alarm priority** | The bedside device's own alarm priority (IEC 60601-1-8): High (red, flashing fast), Medium (yellow, flashing slowly), Low (cyan, steady). GE calls them Crisis, Warning and Advisory. Separate from the platform's alert severity. | Requirements AL-02; GE CARESCAPE Central Station manual |
| **Alarm limits** | The low and high values a bedside monitor alarms outside of, per parameter, set in the bed's device profile and configurable per hospital. A limit can have one side only (e.g. RR above 30, MAP below 65); the side that's off reads **OFF**. | PRD PMN-030, Simulator SD-12 |
| **Avatar (patient)** | The initials avatar next to the patient's name on the Patient card (e.g. JS). A generic icon when the name is missing or restricted. Decorative colors only, never status tones. | PRD PC-010 |
| **Clinical trajectory** | The change in a patient's condition over a defined period. *Proposed* statuses: Improving, Relatively stable, Deteriorating, Insufficient data. Never inferred from a single observation. Observed trends must stay distinct from predictions. | PRD PC-031 |
| **Clinical status** | *Proposed* on the Patient details header: the patient's clinical trajectory as the bedside team last assessed it (Improving, Relatively stable, Deteriorating, Insufficient data) and when ("Last assessed 2 min ago"). A documented assessment, not the score: it can differ from NEWS2. | PRD Patient details, PDP-012; PRD PC-031 |
| **Clinician Intuition Alert** | A human-generated alert raised by an on-shift clinician whose judgment flags a concern no machine threshold has caught yet. Carries a rationale, watch-list category, monitoring focus and suggested timeline. Persists across shifts. Shown to clinicians as a **concern** (**Raise concern**, "Concern: Neuro"). ⚠️ **Gap:** the spec glossary says "Clinical Intuition Alert"; spec §5.6 and the PRD say "Clinician Intuition Alert". | Spec §5.6, PRD PC-073, PRD CNC-001, CNC-010 |
| **Compact / Expanded (Patient card)** | The two Patient card variants. **Compact:** high-density census views. **Expanded:** surveillance dashboards, adding acuity, trajectory, respiratory and sepsis context. Both read the same data model, and switching variants never changes clinical state. | PRD §3.1 |
| **Configured limits** | Thresholds from approved clinical configuration, never hard-coded in the UI or the design system. *Proposed* observation states: Within configured limits, Outside configured limits, Critical threshold triggered, Stale, Unavailable, Invalid / questionable. A value within limits is not proof the patient is stable. | PRD §7.2, PC-044 |
| **Direction indicators** | Two shapes with one meaning each. **▲ ▼ triangle:** change over time, before the change it describes (`▼ −1`), never alone next to a value; a negative value can still trend up (`RASS −1   ▲ +1 in 24 h`). **↑ ↓ arrow:** value out of its configured range, after the value (`SpO₂ 82 ↓`). Never swapped. | PRD PC-144 |
| **Escalation (Escalate)** | *Proposed* a clinician asking a specific person to act on a patient now, because they can't do it themselves or can't do it in time. They accept it, or decline it with a reason. It has worked when that person has the patient and acts; it never closes an alert. Not the same as urgent work left unanswered, which raises an alert on its own (PRD CCO-002, COM-032). A patient gets worse or deteriorates; they don't "escalate", as the Demo Use Cases put it. | PRD ESC-005, ESC-007, ESC-014 |
| **Freshness state** | How current a piece of data is. *Proposed*: **Current**, **Stale** (older than its freshness interval), **Unavailable**, **Reconnecting**, **Partial** (only part of the data set), **Invalid** (a known quality problem). Each observation keeps its own timestamp. ⚠️ **Decision needed:** freshness intervals (PC-OD-06). | PRD PC-090 |
| **Highest-priority unresolved alert** | The one alert a Patient card shows in its summary, with the rest behind an accessible count. ⚠️ **Decision needed:** ordering rules (PC-OD-05). | PRD PC-072 |
| **Machine-generated alert** | An alert from telemetry thresholds, derived scores, protocols, AI agents or operational events. Must always be distinguishable from clinician-created concerns. | Spec §5.6 |
| **Observation** | One physiological measurement (HR, BP, MAP, SpO₂, RR, temperature) with value, unit, timestamp, source, quality, freshness and alert status. Missing values show as unavailable, never zero. | PRD PC-040, PC-041 |
| **Overall condition** | A clinical judgment of how the patient is doing, e.g. Stable, Unstable, Guarded. Not shown on the Patient card; at most a clinician-set, attributed status. ⚠️ **Decision needed:** PC-OD-17, to discuss with the client. | PRD PC-031 |
| **Overdue (alert)** | An active alert past its response target, shown as "Active · 32 min · Overdue". A display modifier of Active, not a lifecycle state. ⚠️ **Gap:** response targets aren't defined. | PRD §15.1 S3 |
| **Partial data** | Some observations are available and others are missing. Available values stay visible and missing ones are clearly marked. | PRD PC-127 |
| **Patient location** | Where the patient is, read from broad to specific: hospital (PC-013), unit, room and bed (PC-014), e.g. Sidney · MICU · Bed 9. Room and bed show only when the hospital supplies them. | PRD PC-013, PC-014 |
| **Progressive disclosure** | Showing detail (provenance, extra alerts, measurement source) on demand instead of growing the card. | PRD PC-112 |
| **Provenance** | Where a data item came from: originating tenant, source system or device, observation and ingestion timestamps, quality metadata and supporting evidence. | PRD PC-092 |
| **Quick request** | A ready-made request to the bedside, picked from a thread's commands menu (/vitals, /labs, /callback…): it writes itself into the message box to finish and send. Clinicians add their own with **Add command**: a name, the message (with `{patient}`, `{first name}`, `{nurse}` filled in) and optional instructions, from which Intercept drafts the message from the conversation and the patient's chart, for review before sending. | PRD Messages MSG-005 |
| **Quick view** | The button on a Patient card's alert line, shown with two or more active alerts. Opens a popover listing them without leaving the census. | PRD PC-101 |
| **Respiratory support** | The type of breathing assistance. *Proposed*: Room air, Supplemental oxygen, Noninvasive ventilation, Invasive mechanical ventilation, Unknown/unavailable. | PRD PC-050 |
| **Scenario layers** | The Patient card scenarios, grouped into layers that combine on one card: alert slot (A), status modifier (S), multiple alerts (M), content edge cases (C), vitals (V), patient context (P), card-level state (K). | PRD §15.1 |
| **Sepsis bundle tracking states** | *Proposed* Patient card summary: On track, Off track, Awaiting required information, Tracking completed. | PRD PC-083 |
| **Sepsis flag** | *Proposed* the one flag a patient with a **Sepsis status** has, first in their flag row with the germ icon, named for the status. An open sepsis alert's flag merges into it. | PRD PC-086 |
| **Sepsis screening states** | *Proposed*: No candidate identified, Candidate identified, Awaiting validation, Insufficient data, Excluded. A negative screen does not mean sepsis is ruled out. | PRD PC-080 |
| **Sepsis status** | *Proposed* where a patient stands with sepsis, from their record: **Sepsis risk** (clinical indicators suggest potential sepsis; screening found them, nobody is evaluating them yet), **Sepsis suspected** (sepsis is being actively evaluated: an open case) or **Sepsis confirmed** (sepsis has been clinically established: a validated case, its bundle tracked). A rejected or excluded case has none. Working names, each starting with "Sepsis"; the team settles the final terms. | PRD PC-086 |
| **Sepsis urgency** | *Proposed* the order Monitoring's Sepsis chip (and Virtual Sepsis) puts patients in: who needs a sepsis action first, an overdue bundle element, then Sepsis suspected, Sepsis risk, Sepsis confirmed, the one flagged longest ago first. Shown in the Sort menu, disabled, while the chip is on; not a sort of its own. | PRD MON-013 |
| **Sepsis validation states** | *Proposed*: Pending review, Confirmed, Rejected, Excluded following adjudication. A screening candidate is never shown as a confirmed case. | PRD PC-081 |
| **Snoozed (alert)** | *Proposed* status that collapses an alert to a one-liner until a set time ("Snoozed until 14:30"). Not in the PC-071 lifecycle. ⚠️ **Decision needed:** whether it exists and whether Critical alerts can be snoozed (PC-OD-15). | PRD §15.1 S6 |
| **Stale** | Data older than its configured freshness interval. Last-known values stay visible with an explicit stale indicator and timestamp. | PRD PC-126 |
| **Vent-order mismatch states** | *Proposed*: No mismatch detected, Mismatch detected, Review required, Comparison unavailable. Unavailable ventilator data never means "no mismatch". | PRD PC-052 |

---

## 10. Clinical terms

| Term | Definition | Source |
| --- | --- | --- |
| **ABCDEF Bundle** | ICU care bundle: Assessment of pain, Both spontaneous awakening and breathing trials, Choice of analgesia and sedation, Delirium monitoring, Early mobility, Family engagement. | Spec Appendix A |
| **Admission / encounter** | A patient's hospital stay, admission to discharge, with admission time, encounter identifier (the account number, ACCT) and status. Many notes, orders and results file under one encounter; a note is never the encounter. ⚠️ **Naming conflict:** the specs also say "encounter" for one clinical contact (a consult, a camera session): Open naming conflicts #10. | PRD PC-015, PRD Patient details — Notes §1.1 |
| **ADT (Admission, Discharge, Transfer)** | The HL7v2 message family hospitals use for patient movement. Keeps the census aligned with the hospital. Real-time in Integrated mode, manually reconciled in Overlay. | Spec §7.12 |
| **Anion gap** | The difference between measured cations and anions (Na − Cl − HCO₃), in mEq/L. Raised in DKA by ketoacids; the gap **closing** (12 or under, with bicarbonate 15 or more) is when DKA has resolved and the insulin drip can move to subcutaneous insulin. Scenario 4. | Demo Use Cases, Scenario 4 |
| **APACHE II / IV (Acute Physiology and Chronic Health Evaluation)** | ICU severity score calculated once, in the first 24 hours of an ICU stay, to predict mortality and benchmark units. APACHE II runs 0–71; higher is sicker. Philips eICU uses APACHE IV. A candidate acuity score (PC-OD-02). | General, PRD PC-030 |
| **ARDS (Acute Respiratory Distress Syndrome)** | Acute hypoxemic respiratory failure with bilateral infiltrates not explained by cardiac failure or fluid overload, defined by the **Berlin criteria**. Roadmap protocol (Virtual ARDS). | Spec Appendix A |
| **Auto-PEEP (air trapping)** | Pressure left in the lungs at the end of a ventilator breath because they couldn't empty in time, common in severe COPD. It lowers oxygen, raises airway pressure and strains the heart; a slower rate and a longer time to breathe out (I:E 1:4) let it fall. Walter Pierce's desaturation, Scenario 5. | Demo Use Cases, Scenario 5 |
| **BP / MAP** | Blood pressure (systolic/diastolic, mmHg) / mean arterial pressure (mmHg). | PRD §7.1 |
| **Bundle** | A set of evidence-based interventions to complete within a time window (e.g. SEP-1's 3- and 6-hour bundles). | Spec §5.9 |
| **Burn ICU** | Intensive care unit for patients with severe burns. A unit code in the Census unit menu. | General |
| **CAM-ICU** | Confusion Assessment Method for the ICU. A bedside delirium screen. | Spec Appendix A |
| **CCU** | Coronary Care Unit, the ICU for acute heart conditions. Some hospitals use it for Critical Care Unit instead. | General, PRD §15.1 P5 |
| **Census** | The set of patients a clinician or unit is currently responsible for. *Proposed* census states: Admitted, Transferred, Discharged, Pending reconciliation, Unknown. A transfer is never read as a discharge. The census is the patients in hospital now, which Monitoring shows (PRD Monitoring "The census"); the former Census page is the Sidebar's **Patients**, the full historical list (see Patients (directory)). | PRD §5, PRD Monitoring, PRD Patients, PRD NAV-020 |
| **Code status (DNR / DNI)** | The patient's documented resuscitation wishes. DNR: Do Not Resuscitate (no CPR). DNI: Do Not Intubate. Shown as a badge on the Patient card. ⚠️ **Gap:** not in the data model yet (PC-OD-16). | General, PRD §15.1 P3 |
| **Condition-specific information** | *Proposed* A Chart tab card: the patient's main condition and its key facts for whoever takes over (a hip fracture: weight bearing, hip precautions; dialysis: schedule and access). | PRD PDC-AC-01 |
| **Critical care** | The specialty that manages life-threatening conditions needing organ support and invasive monitoring. Intercept's v1 clinical anchor. | Spec Appendix A |
| **CVICU** | Cardiovascular Intensive Care Unit. The ICU for patients with heart and major-vessel conditions, often after cardiac surgery. A unit code shown in the Patient card location. | General, PRD PC-014 |
| **DKA (Diabetic ketoacidosis)** | A life-threatening complication of diabetes, mostly type 1: without enough insulin the body makes ketoacids. High glucose, low pH and bicarbonate, a raised anion gap. Treated with fluids, an insulin infusion and potassium, checked every hour. Scenario 4 (caused by cost-related insulin rationing). | Demo Use Cases, Scenario 4 |
| **Door-in-door-out (DIDO)** | The time from a patient's arrival at a hospital to their leaving it on a transfer. For a stroke that needs a thrombectomy, the goal is under 2 h (often 90 to 120 min). Logged for the outcomes report. | Demo Use Cases, Scenario 5, step 4 |
| **Door-to-needle** | The time from a stroke patient's arrival to the clot-dissolving drug, goal under 60 min (45 at best). Linda Shaw's was 39 min, Scenario 5. | Demo Use Cases, Scenario 5 |
| **ECMO** | Extracorporeal Membrane Oxygenation. A machine that oxygenates the blood outside the body when the heart or lungs can't. | General, PRD §15.1 P1 |
| **ED / ICU** | Emergency Department / Intensive Care Unit. | General |
| **Epic Deterioration Index** | Epic's proprietary deterioration score, 0–100 (higher is sicker), recalculated about every 15 minutes. Only at Epic hospitals. A candidate acuity score (PC-OD-02). | General, PRD PC-030 |
| **FiO₂** | Fraction of inspired oxygen, a ventilator setting. | General, PRD PC-051 |
| **Fluid-tolerance check** | *Proposed* A reassessment before each further fluid bolus in a patient at risk of overload (CKD, heart failure): lung sounds, SpO₂, RR, neck veins and edema. Stop and call the hub for new crackles, falling SpO₂ or rising RR. Shown on the bundle's fluids element, e.g. Rosa Medina's 30 mL/kg in 500 mL boluses. | Demo Use Cases Scenario 3, step 4 |
| **Functional baseline** | *Proposed* How the patient managed before this illness: mobility, daily activities, medication management and cognition ("Walks with a cane at home"), from the nurse's admission assessment. A Chart tab card; the bar for recovery and discharge planning. | General, PRD PDC-AC-01, PDC-AC-11 |
| **Gender identity** | How the patient identifies. Used for respectful care (how staff address the patient), usually with pronouns and a name to use. A different data item from sex; not used for clinical calculations. | General, PRD PC-012 |
| **Handoff** | The structured transfer of patient-care responsibility at shift change. Unresolved alerts and Clinician Intuition Alerts carry over to the incoming clinician. | Spec Appendix A, PRD PC-132 |
| **Hard stop** | *Proposed* A protocol rule that blocks a step instead of warning about it, e.g. the DKA protocol holding insulin while potassium is under 3.3, until it is replaced. Shown red with a stop sign, apart from ordinary prompts. | Demo Use Cases, Scenario 4 |
| **Hospital day / Postoperative day** | The day of the stay, counted from the record: the admission day is hospital day 1; the day of the operation is postoperative day 0. Shown on the Chart tab's Reason for admission ("Admitted Nov 28 · Postoperative day 2"). | General, PRD PDC-AC-09 |
| **Hour-1 bundle** | The Surviving Sepsis Campaign's first-hour elements, counted from **time zero**: lactate (repeated if over 2 mmol/L), blood cultures before antibiotics, broad-spectrum antibiotics, 30 mL/kg crystalloid for hypotension or lactate ≥ 4, and vasopressors for MAP under 65 after fluids. The alert's bundle tracker shows its timer on the hub's and the hospital's screens; SEP-1's 3- and 6-hour deadlines stay on the patient's Sepsis section (which the demo leads with is open, Q-15). | Demo Use Cases Scenario 3; Requirements §7.1, Q-15 |
| **HR / RR / SpO₂** | Heart rate (bpm) / respiratory rate (breaths/min) / peripheral oxygen saturation (%). | PRD §7.1 |
| **I-PASS** | A structured handoff format: Illness severity, Patient summary, Action list, Situation awareness and contingency, Synthesis by receiver. *Proposed* for the Patient details handoff draft. ⚠️ **Decision needed:** handoff format (PDP-OD-10). | General, PRD PDP-110 |
| **ICU stay ID** | *Proposed* The number for one ICU stay, shown after the account number in the Patient Header ("ICU 00042851"). One per ICU admission within the hospital encounter, so a patient back in the ICU gets a new one; the MRN names the patient, the account number (ACCT) the hospital stay. | intercept.ds Patient Header |
| **Inpatient status / Observation status** | Admitted care expected to span two or more midnights / hospital-bed care billed as outpatient, typically under two midnights. See Two-Midnight Rule. | Spec Appendix A |
| **Isolation precautions** | Infection-control measures for a patient, e.g. contact or droplet isolation. Shown as a safety tag. | General, PRD §15.1 P2 |
| **Lactate** | A blood marker of tissue hypoperfusion. Measured and repeated as SEP-1 bundle elements. | Spec §8.2 |
| **LVO (Large-vessel occlusion)** | A stroke caused by a clot in one of the brain's large arteries (e.g. the M1 segment of the middle cerebral artery), seen on a CT angiogram (CTA). Needs a thrombectomy, which few hospitals can do, so it usually means a transfer. | Demo Use Cases, Scenario 5, step 4 |
| **Medication reconciliation** | Comparing the patient's home medications with what the hospital gives, and deciding each one: **Continued**, **Held** (paused for now), **Changed** (another dose or drug) or **Stopped** (for good). The Chart tab shows the decision as "In hospital: …", and **Not reconciled** before there is one. | General, PRD PDC-AC-10 |
| **MEOWS (Modified Early Obstetric Warning Score)** | Early-warning score from vitals, adapted for pregnant and postpartum patients, for whom NEWS2 isn't valid. A candidate score only if maternity units are in scope (PC-OD-18). | General, PRD PC-030 |
| **MICU** | Medical Intensive Care Unit. The ICU for critically ill adults with medical (non-surgical) problems such as respiratory failure, sepsis or organ failure. A unit code shown in the Patient card location. | General, PRD PC-014 |
| **ACCT (account number)** | The hospital's account number for one stay (encounter), shown after the MRN in the Patient Header ("ACCT 6325DF2"). The MRN names the patient; the account number names this admission. The ICU stay ID follows it. | intercept.ds Patient Header |
| **MRN (Medical Record Number)** | A hospital-specific patient identifier. Scoped to its tenant, never a global patient ID. | PRD PC-011 |
| **Neuro ICU** | Neurocritical care unit for patients with stroke, brain injury, seizures or after neurosurgery. A unit code in the Census unit menu. | General |
| **NEWS2 (National Early Warning Score 2)** | Early-warning score from routine vitals, 0–20 (higher is sicker), with official bands: 0–4 low, 5–6 medium, 7+ high. Built for hospital wards. Since Oct 30, 2026 the prototype's acuity score is NEWS2-style (scale 1), a current-state score shown with its band and 24 h change; it replaces the SOFA placeholder, pending clinical approval (PC-OD-02, D-04). **Scale 2** is NEWS2's oxygen-saturation scale for patients with hypercapnic respiratory failure (target SpO₂ 88–92%, e.g. COPD); the specs name it, and the prototype doesn't use it yet (PC-OD-18). | General, PRD PC-030, SV-09, DU-14 |
| **NICU** | Neonatal Intensive Care Unit. The ICU for premature or critically ill newborns. A unit code shown in the Patient card location. | General, PRD PC-014 |
| **Flag details** | *Proposed* the popover a patient's flag opens when clicked: what the bedside team changed behind it in the last 12 hours ("Epinephrine drip increased by 75% in the last 3 hours", "FiO₂ increased from 40% to 60% in the last 2 hours"), what's behind it now (the drips and their rates, the ventilator's settings, the lab watched with a drip) and where that comes from. It doesn't say what the flag means. | PRD Patient card PC-064, §15.1 |
| **NIHSS (NIH Stroke Scale)** | A bedside score of stroke severity, 0 (none) to 42: speech, vision, movement, sensation and attention, item by item. 9 is a moderate stroke. Repeated to see whether treatment worked. | Demo Use Cases, Scenario 5 |
| **NIV (Noninvasive ventilation)** | Breathing support through a mask (BiPAP or CPAP), with no tube in the windpipe. Shown as an "NIV" pill on the Patient card, never as "Ventilated". | General, PRD PC-050, §15.1 P1 |
| **Numerics** | The large numeric readings on a patient monitor (HR, SpO₂, BP, RR…), as opposed to waveforms and trends. On the Surveillance page, HR, SpO₂, BP and RR are the primary numerics. | General, PRD Monitoring MON-071 |
| **OB exclusion** | Pregnant patients are screened for sepsis under different criteria. | Spec Appendix A |
| **OB-ICU** | Obstetric intensive care: critically ill pregnant or postpartum patients. A unit code in the Census unit menu. | General |
| **PAD (Pain, Agitation, Delirium)** | ICU framework for sedation depth, agitation and delirium. | Spec Appendix A |
| **Parameter color** | The one color a physiological parameter keeps everywhere (number, waveform, label, trend). Kept apart from alarm severity colors and never the only signal. ⚠️ **Decision needed:** the palette (MON-OD-10). | General, PRD Monitoring MON-072 |
| **PCU (Progressive Care Unit)** | A step-down unit between the ICU and a general ward, for patients who need closer monitoring than a ward gives but no longer need intensive care. | General |
| **PEEP** | Positive end-expiratory pressure, a ventilator setting. | General, PRD PC-051 |
| **PEWS (Pediatric Early Warning Score)** | Early-warning score for children, with normal ranges by age; NEWS2 isn't valid under 16. A candidate score only if pediatric units are in scope (PC-OD-18). | General, PRD PC-030 |
| **Plateau pressure** | Ventilator measurement of alveolar pressure at the end-inspiratory pause. Kept under about 30 cmH₂O in ARDS. | Spec Appendix A |
| **Pressors (vasopressors)** | Drugs given by continuous infusion to raise blood pressure that is dangerously low (shock), titrated to a MAP target (usually 65 mmHg or more). The ones Intercept counts: epinephrine, phenylephrine, norepinephrine, vasopressin, dopamine, dobutamine and angiotensin II (Giapreza); dobutamine is strictly an inotrope, but clinicians count it with them; milrinone isn't one. The patient's flag says how many are running, "1 pressor", "2 pressors", since the count is how sick the shock is ("On pressors" until Nov 3, 2026); the filters still group them as On pressors. | Client feedback (Nov 3, 2026), PRD PC-060, §15.1 P1 |
| **3% NaCl (hypertonic saline)** | 3% sodium chloride by continuous infusion, a high-risk drip: to bring down brain swelling or treat severe low sodium, with sodium checked often so it doesn't rise too fast. Shown as a "3% NaCl" flag, as "Insulin infusion" is. | Client feedback (Nov 3, 2026), PRD §15.1 P1 |
| **Problem list (clinical status)** | The record's list of the patient's problems, each acute or chronic, with its onset and clinical status: Active, Recurrence (back after it resolved), Relapse (back after a remission), Inactive, Remission or Resolved (FHIR Condition). The Chart tab shows it as a table with each problem's care plan status. | General, PRD PDC-AC-06 |
| **Procalcitonin** | A bacterial-infection biomarker. An example of a hospital-specific bundle element added on top of SEP-1. | Spec Appendix A |
| **Prone positioning** | Placing a severe-ARDS patient face-down to improve oxygenation. | Spec Appendix A |
| **qSOFA (quick SOFA)** | A bedside sepsis screen of three signs, one point each: respiratory rate 22/min or more, altered mental state, systolic BP 100 mmHg or less. A screen, not a severity score: it belongs with sepsis, not on the card (PC-OD-18). | General, PRD PC-030 |
| **RASS** | Richmond Agitation-Sedation Scale. A bedside sedation-depth score. | Spec Appendix A |
| **Reason for admission** | *Proposed* The hospital record's one-paragraph summary of why the patient is in hospital: age and sex, when and how they came in, what was found and done, and what keeps them here, with the conditions that complicate it ("81-year-old male admitted on Nov 28 following a mechanical fall at home…"). The first card of the Chart tab. Broader than the admitting diagnosis, which names the condition alone. | PRD PDC-AC-05 |
| **Renal dose review** | *Proposed* A check on a renally cleared drug's dose when kidney function is low (e.g. eGFR 22): the first dose in full, the following ones adjusted for creatinine clearance. The intensivist confirms it on the bundle's antibiotic element. | Demo Use Cases Scenario 3, step 4 |
| **RN / RT** | Registered Nurse / Respiratory Therapist. | General |
| **Rothman Index** | Proprietary score of overall condition, up to 100, calculated continuously from EMR data. Runs in reverse: lower is sicker. A candidate acuity score (PC-OD-02). | General, PRD PC-030 |
| **SAT / SBT** | Spontaneous Awakening Trial / Spontaneous Breathing Trial. Daily ventilator-liberation steps in the ABCDEF bundle. | Spec Appendix A |
| **SBAR** | Situation, Background, Assessment, Recommendation or request. A standard order for telling another clinician about a patient who needs attention now. | General, PRD ESC-OD-14 |
| **SEP-1** | CMS's Severe Sepsis and Septic Shock Early Management Bundle, with 3-hour and 6-hour requirements. The regulatory baseline for Virtual Sepsis. Must stay logically separate from hospital-specific protocol compliance. | Spec Appendix A, PRD PC-084 |
| **Sepsis watch** | Retired: replaced by **Sepsis status**, which comes from the record alone. A patient with any status is on the Virtual Sepsis page; their page has the Sepsis tab once they have a case. | PRD Virtual Sepsis, PRD Patient details — Sepsis |
| **Sepsis candidate** | A patient whose screening criteria suggest possible sepsis and who is pending clinician review. Not a diagnosis. | PRD PC-123 |
| **Sex (sex for clinical use)** | Biological attributes relevant to care. Drives lab reference ranges, drug dosing, eGFR and ventilator settings (predicted body weight). The Patient card shows sex, not gender. Not the same as FHIR's `Patient.gender`, which is administrative gender. | General, PRD PC-012 |
| **Shift summary** | A structured digest of a clinician's shift, reviewed and signed at shift end and handed to the incoming clinician. | Spec §6.21 |
| **SICU** | Surgical Intensive Care Unit. The ICU for critically ill patients before or after surgery, or after trauma. A unit code shown in the Patient card location. | General, PRD PC-014 |
| **SIRS** | Systemic Inflammatory Response Syndrome. Criteria based on temperature, heart rate, respiratory rate and white blood cell count, used in sepsis screening. | Spec Appendix A |
| **SOFA (Sequential Organ Failure Assessment)** | ICU score of organ dysfunction, 0–24 (higher is sicker): six organ systems (lungs, blood clotting, liver, heart and circulation, brain, kidneys) scored 0–4 each. A rise of 2 or more is part of the sepsis definition. The leading candidate acuity score (PC-OD-02). | General, PRD PC-030 |
| **Subcutaneous overlap** | *Proposed* The move from an insulin drip to injected (subcutaneous) insulin once DKA resolves: basal insulin is given and the drip keeps running 1 to 2 h so there is no gap in insulin. The DKA protocol walks it step by step. | Demo Use Cases, Scenario 4 |
| **Tele-critical care** | Delivering critical care remotely: an intensivist or APP manages ICU patients through camera, monitor and EMR access. The model the platform is built around. | Spec Appendix A |
| **Tele-RN** | A nurse at the hub who monitors spoke patients remotely and supports their bedside nurses. In Scenario 4, an overdue DKA check nudges both the bedside RN and the tele-RN. | Demo Use Cases, site table and Scenario 4 |
| **Telemetry** | Continuous device data from bedside monitors, ventilators, infusion pumps and wearables. | Spec §6.6 |
| **Thrombectomy** | Removing a clot from a large brain artery with a catheter, by a neuro-interventional team at a thrombectomy-capable or comprehensive stroke center. | Demo Use Cases, Scenario 5, step 4 |
| **Thrombolysis (tenecteplase, alteplase)** | A clot-dissolving drug for an ischemic stroke, given within 4.5 h of the last time the patient was known well, once a CT shows no bleeding and BP is under 185/110. Tenecteplase is one IV bolus (0.25 mg/kg). | Demo Use Cases, Scenario 5, step 4 |
| **Time zero** | The moment a patient is recognized as having sepsis, from which the bundle's deadlines are counted (the hour-1 bundle, SEP-1's 3 h and 6 h). The platform proposes it from the record; a reviewer confirms it. | General, Requirements VS-04, DU-20, PRD Patient details — Sepsis |
| **Trauma ICU** | Intensive care unit for patients with severe injuries. A unit code in the Census unit menu. | General |
| **Two-Midnight Rule** | Medicare guidance that inpatient admission is generally appropriate when care is expected to span two midnights. | Spec Appendix A |
| **Unit (hospital)** | A department inside a hospital with its own care team, e.g. MICU, SICU, ED. Contains rooms and beds; not a room itself. Location reads hospital → unit → room → bed. Not the same as a unit of measurement (bpm, mmHg) on an observation. | General, PRD PC-014 |
| **VAE (Ventilator-Associated Event)** | CDC-NHSN surveillance category covering VAC, IVAC and VAP. Roadmap protocol. | Spec Appendix A |
| **Ventilated** | On invasive mechanical ventilation: a ventilator breathes for the patient through a tube in the windpipe or a tracheostomy. Shown as a "Ventilated" pill on the Patient card. Required for ventilator settings (PC-051) and vent-order mismatch alerts. | General, PRD PC-050, §15.1 P1 |
| **Ventilator liberation** | Weaning a patient off mechanical ventilation. Roadmap protocol. | Spec Appendix A |
| **Waveform** | A continuous trace of a physiological signal from a bedside device, e.g. ECG lead II, SpO₂ pleth, arterial pressure, respiration or capnography. | General, PRD Monitoring MON-070 |

---

## 11. Integrations, vendors and standards

| Term | Definition | Source |
| --- | --- | --- |
| **Ceiba (Telehealth Plus and eClinics)** | Tele-critical care vendor at several Intercept customers. The platform integrates with it rather than replacing it. The main piggyback path. | Spec §7.5 |
| **Citrix** | Application-virtualization platform hospitals use for remote EMR access. The source of 15-click sign-ons and hourly timeouts. | Spec Appendix A |
| **CVO (Credentials Verification Organization)** | A service that does primary-source verification of clinician credentials. The platform consumes partner data instead of acting as a CVO. | Spec Appendix A |
| **DEA / NPDB / ABMS, AANP, AAPA** | Credentialing sources: DEA registration lookup / National Practitioner Data Bank / specialty and certification boards. | Spec §7.25–7.28 |
| **DocuSign** | Document routing and signature for onboarding, credentialing and contracts. | Spec §7.24 |
| **eCareManager** | Tele-critical care vendor at several Intercept customers. Integrated with, not displaced. | Spec §7.6 |
| **EMR / EHR** | Electronic Medical Record / Electronic Health Record, the hospital's clinical system of record (Epic, Oracle Cerner, Meditech). ℹ️ The spec says EMR; the brief says EHR. Treat them as synonyms. | Spec §7.1–7.4, Brief |
| **Epic Secure Chat (Haiku)** | Epic's clinical messaging app. "Haiku" here never means the Claude model. | Spec Appendix A, §7.13 |
| **FHIR** | HL7's modern healthcare data-exchange standard. FHIR R4 is preferred where hospitals support it. | Spec Appendix A |
| **Glucommander** | Computerized inpatient insulin-dosing system the platform interfaces with rather than duplicates. | Spec Appendix A |
| **Green Sheet** | Intercept's credentialing matrix: who is credentialed and privileged where, under what conditions and supervision. Replaced by the Credentialing module and the Eligibility Rules Engine. | Spec Appendix A |
| **Hicuity Health** | Another tele-critical care vendor in the long tail. | Spec Appendix A |
| **HL7v2** | The legacy healthcare messaging standard most installed hospital systems use. | Spec Appendix A |
| **Imprivata / Microsoft Entra ID** | Hospital SSO and identity providers the platform federates with. | Spec §7.20–7.21 |
| **Mirror-not-operate** | The platform's posture toward credentialing, EMRs and vendors: consume partner data, don't redo their work. | Spec Appendix A |
| **Modio Health** | Intercept's primary credentialing-operations partner. | Spec §7.31 |
| **QGenda** | Current scheduling system. To be replaced by Scheduling & Coverage. | Spec §7.23 |
| **SendGrid / Twilio** | Email / SMS and voice providers, each with a BAA in place. | Spec §7.19, §7.32–7.33 |
| **Smart infusion pump** | Device that reports infusion rate and status. Optional in v1; a missing pump feed never means the infusion stopped. | Spec §7.10, PRD PC-062, PC-063 |
| **Stripe / Stripe Connect** | Payments / Marketplace payouts with KYC (2027). | Spec §7.34–7.35 |
| **TeleCloud** | Current VOIP and call-queue system: one number per hospital. | Spec §7.17 |
| **TigerConnect / Cerner Secure Messaging** | Hospital clinical messaging platforms bridged by Messaging. | Spec §7.14–7.15 |
| **USCDI** | United States Core Data for Interoperability, a standard core data set. | Spec Appendix A |

---

## 12. Business, compliance and regulatory

| Term | Definition | Source |
| --- | --- | --- |
| **ADC (Average Daily Census)** | Average occupied beds in a unit over a period. The pricing unit for Intercept's services. | Spec Appendix A |
| **Audit trail** | *Proposed* a hospital's record of who did what in Intercept Live: changes to settings, access, patient records opened, clinical actions and AI suggestions. Nobody can edit it. In the prototype it's synthetic, a design element and not a compliance system. | CA-06, Spec §6.8, PRD CLA-080 |
| **BAA (Business Associate Agreement)** | HIPAA contract required with any party that handles PHI. | Spec Appendix A |
| **CLP** | Credentialing-Licensing-Privileging. The interview and process at the end of provider onboarding. | Spec §5.13 |
| **CMS** | Centers for Medicare & Medicaid Services. Owner of SEP-1 and the Two-Midnight Rule. | General |
| **Condition Code 44** | CMS mechanism to reclassify an inpatient admission to observation before discharge. | Spec Appendix A |
| **CPT 99291 / 99292** | Billing codes for the first 30–74 minutes, and each additional 30 minutes, of critical care. | Spec Appendix A |
| **Critical-care attestation** | The closing lines of a tele-ICU note that the hospital bills on: the clinician's minutes, in a **critical care** version ("aggregate critical care time… high probability of sudden clinical deterioration…", for CPT 99291 / 99292) or a **standard** one, then the telehealth lines (consent in chart, distant site by state, persons involved, two-way interactive audiovisual). The **attending attestation** adds the attending's own exam and time, separate from the APP's. | Client note templates, PRD Patient details — Notes §4.3 |
| **Elite tier** | Intercept's premium service tier ($78K per year per ADC). | Spec Appendix A |
| **HIPAA / PHI** | The US health-privacy law / Protected Health Information it governs. | General |
| **KYC (Know Your Customer)** | Identity verification for Marketplace participants. | Spec Appendix A |
| **Leapfrog IPS** | Leapfrog Group's ICU Physician Staffing standard. Compliance & Reporting supports submissions. | Spec §5.12 |
| **NHSN** | CDC's National Healthcare Safety Network, the VAE reporting system. | Spec Appendix A |
| **Professional fees** | Physician billing (Medicare Part B), as opposed to hospital facility fees (Part A). | Spec Appendix A |
| **RAC (Recovery Audit Contractor)** | CMS auditor of Medicare claims. | Spec Appendix A |
| **RPO / RTO** | Recovery Point Objective (maximum data loss) / Recovery Time Objective (maximum downtime). | Spec Appendix A |
| **Recording consent profile** | A hospital's rule on who agrees before Intercept records: **one-party** (the clinician's consent is enough) or **all-party** (everyone in the room or on the call). | CA-05, Spec §5.4, PRD CLA-070 |
| **Reference protocol** | The set of thresholds, bundle steps and monitoring intervals the prototype starts from, shown as configurable. Each hospital's own protocol replaces it. Its values are illustrative until clinically validated. | BR-15, CA-03, Requirements §7.1 |
| **SaMD (Software as a Medical Device)** | FDA category for software that is a medical device. Clinical decision-making agents need clearance. | Spec Appendix A |
| **Sepsis bundle compliance** | *Proposed* how often confirmed sepsis cases had every bundle element that applies done on time, over a period. SEP-1 and the hospital's own protocol are counted apart, never as one number. Per hospital on Virtual Sepsis; SEP-1 for the whole program in Analytics. | Requirements VS-08, PRD VSP-004, PRD OUT-001 |
| **SOC 2 Type II** | The platform's target security assurance framework. | Spec Appendix A |
| **SOW (Statement of Work)** | The contract that defines each deliverable. Intercept can reject a deliverable only for specific nonconformance with it. | Brief |
| **Take rate** | The platform's share of a Marketplace transaction. | Spec Appendix A |
| **Value-based purchasing** | CMS payment adjustments tied to quality measures such as SEP-1 compliance. | Spec §5.9 |
| **WCAG** | Web Content Accessibility Guidelines. ⚠️ **Gap:** the spec commits to WCAG 2.1 AA; the Patient card PRD targets 2.2 AA. | Spec §10.4, PRD PC-165 |
| **DHHS quarterly report** | The quarterly report to the state's Department of Health and Human Services on the program's metrics, for the NETECH Rural Health Catalyst Fund. Exported from the outcomes dashboard. | Demo Use Cases S6 |
| **Milestone evidence pack** | The evidence the fund needs for the next milestone payment: the period's events from the outcomes layer and each hospital's share. Exported with the quarterly report. | Demo Use Cases S6 |
| **Payer tag** | The patient's payer (Medicare, dual-eligible, Medicaid, commercial, uninsured). Reporting only: never an input to a score or a ranking. | Demo Use Cases (demo rules), Requirements §8 |
| **RUCC (Rural-Urban Continuum Code)** | The USDA's county rurality code, 1 (metro) to 9 (most rural); the patient's county code is reporting only. The outcomes dashboard breaks metrics down by it. | Demo Use Cases (demo rules), PRD OUT-010 |

---

## 13. Product and design concepts

| Term | Definition | Source |
| --- | --- | --- |
| **Addendum** | A dated entry added to a signed note, linked to it; the signed note itself never changes. The note's status then reads Addendum. | CD-11, DU-24, PRD Patient details — Notes |
| **Activity (activity log)** | *Proposed* on Patient details, everything done and decided about the patient with who and when: alerts and their actions, video consults, consult notes, pathways sent and co-signed, keep or transfer, checkpoints, Transfer avoided. On the Timeline (the Overview's log was removed Nov 9, 2026). A synthetic audit trail, a design element, not a compliance system (CC-09). | PRD Patient details, Care plan and activity |
| **Ask Intercept Live** | *Proposed* name of the Provider Desktop's chat panel, where a clinician asks the Conversational Clinical Data Agent about their patients. Opened from the Sidebar or the patient-context app header. | PRD Chat composer §1, PRD PDP-100 |
| **Bedside tasks** | *Proposed* The bedside nurses' tasks an accepted order set generates (e.g. a peripheral norepinephrine's IV site check every hour), shared between the hub and the bedside: the nurses check them off, the hub sees the status. Open, done or cancelled; overdue 10 min past due. A bedside task is a care plan action assigned to the hospital's team. ⚠️ **Decision needed:** whether its statuses take the care plan's words (Pending, In progress, Completed, Cancelled; BTK-OD-01). | Demo Use Cases Scenario 3, step 5; Requirements CC-06; DU-25; PRD BTK-010 |
| **Bedside nurse phone view** | *Proposed* a mock phone screen beside the prototype showing what reaches the bedside nurse through the hospital's messaging: a **nudge** ("Time to check the lactate", an overdue task) and the task to mark done with what they found. Not an Intercept Live screen. | Requirements CC-07; DU-25; Demo Use Cases Scenario 4, step 3; PRD BTK-040 |
| **Clinical findings** | *Proposed* on the Patient details Overview, the row of tiles under the AI summary: the key labs, then the vitals or support settings that matter for this patient's situation, each with its context ("Nitro stops < 110", "Since 8:03 AM"); a charted value past its limit says how old it is. | PRD PDO-025 |
| **Lab trends** | *Proposed* the Patient details Labs tab's card under the key labs: one chart of the picked tests over time, in Actual values (one unit and scale, with the reference range and the patient's baseline) or Relative change (any mix), with clinical events always shown, over a legend of the tests that drive it (each a toggle, Add test for the rest), the first pick suggested by the patient's problems. | PRD Patient details — Labs |
| **Labs summary** | *Proposed* the AI summary across the top of the Patient details Labs tab: where the patient's labs stand and how they moved, written by the Conversational Clinical Data Agent like the Overview's brief. | PRD Patient details — Labs, PDO-024 |
| **Lab result status** | *Proposed* where a lab result stands, in the Labs tab's Results: **Final** (reported), **Preliminary** (a value the lab may still change, shown like a final one), **Pending** (collected, no value yet), **Corrected** (changed after it was reported; the first value kept), **Cancelled** (not run; the lab's reason kept), and "--" for no result in the window. The lab's own statuses (HL7 / FHIR) map to these. | PRD PDL-AC-14, General |
| **Chat composer** | The message box at the bottom of Ask Intercept Live: a field, attachments, slash commands, dictation, and Send or Stop. UCL `ChatComposer`. | PRD CMP-010 |
| **Wake phrase** | Not used since Nov 10, 2026 (dictation starts only from the microphone button). Was: "Hey Intercept", or just "Hey": said while Ask Intercept Live is open, it starts dictation without a click. Only the phrase is listened for; nothing else heard is shown or kept. UCL `ChatComposer` `wakePhrase`. | PRD CMP-031 |
| **Data-completeness signal** | The Provider Desktop tells the clinician explicitly how deep the data is (Integrated versus Overlay). | Spec §8.7 |
| **Data-depth notice** | *Proposed* plain-language note in a Patient details section saying what this hospital's data doesn't include ("Orders from this hospital are read-only"). Names what's available, never the integration mechanism. | Spec §9.1 Principle 1, PRD PDP-121 |
| **Density model** | How much information a surface shows per area. Part of the design system deliverable. Surveillance and Credentialing have very different density needs. | Brief, Spec §9.2 |
| **Design tensions** | Four to resolve up front: information density without clutter, honest data provenance, visible AI activity, and graceful degradation when hospital data is thin or stale. | Brief |
| **Evidence snapshot** | *Proposed* record attached to an escalation: the patient's primary numerics, drips and ventilator settings at the moment of escalating, so the receiver sees what the sender saw. | PRD ESC-012 |
| **Family contact** | *Proposed* someone in the patient's family on the hospital's record, with their name, relationship, mobile number and preferred language; the record can hold several, the designated one first. Family updates go to those the clinician picks, and to any contact a clinician adds in Intercept (the Family contact card's "+", or **Add family member** in the update's To). Intercept Live shows it (the Overview's and the Chart's Family contact cards, the update's To) and never edits the record's. The first is the *designated contact*. | PRD FAM-010, FAM-011 |
| **Family message** | *Proposed* a message from a patient's family, sent from the link in their family update. It comes in to the Inbox as a **Family message** item and shows above the draft in the patient page's family update panel; the next update sent answers it. Never a conversation in Messages. | PRD FAM-021, INB-023 |
| **Family thread** | Not used since Dec 14, 2026: family updates and messages stay in the patient page's family update panel, with its History, and the Inbox. Was: a patient's family updates, and the family's questions, as one thread on the Messages page. | PRD FAM-070, MSG-027 |
| **Family update** | *Proposed* a plain-language update to the patient's designated contact, drafted by Intercept Live from the record; a clinician sends it as drafted or edited, or doesn't send it. It reaches the family by a secure link on their phone (no account). A video call invite is out of this phase (PRD FAM-OD-09). | Requirements CC-08; DU-26; PRD FAM-030 |
| **Handoff acknowledgment** | *Proposed* the incoming clinician confirming they have the outgoing clinician's handoff: from then on they're responsible for its patients, and what was left open becomes Handoff items in their Inbox. Until then, the outgoing clinician is responsible. | Spec §6.21; Requirements HO-02; PRD HND-024, HND-031 |
| **Handoff page** | *Proposed* the full page where a shift handoff is reviewed, sent and acknowledged: the outgoing clinician's patients, sickest first, each with what's open and a note for the next shift, then Send handoff; the same page opens for the incoming clinician with Acknowledge handoff. Both open it in a new tab. | DU-31; PRD HND-013, HND-020 |
| **Illness severity** | *Proposed* how sick the outgoing clinician judges a patient at handoff: **Unstable** (needs someone now), **Watcher** (could get worse this shift) or **Stable** (nothing expected). I-PASS's first part; a clinician's judgment, not the acuity score. | General, PRD HND-021 |
| **Hospital connection state** | *Proposed* whether a hospital's data is reaching Intercept Live: **Live**, **Delayed** (slower than expected, or some streams stopped) or **Offline** (nothing arrives), per hospital, shown on its group heading and its patients' pages; its patients' values turn Stale as they age. | DU-06, DU-32; PRD CSU-010 |
| **New order** | *Proposed* the order panel the patient page's + menu opens: search the hospital's catalog or pick an order set, fill each order in the basket, then **Sign orders**, which checks allergies and duplicates and sends each order to the hospital's EHR or its team. | Requirements OE-02, OE-04; PRD ORE-010 |
| **Possible artifact** | *Proposed* the marker on a reading or alarm the device flags as poor signal (motion on SpO₂, a lead off, a poor pleth); shown with why, never hidden or silenced. | Requirements AL-12; DU-11; PRD CSU-020 |
| **Post-thrombolysis checks** | *Proposed* the neuro and blood pressure checks after thrombolysis, on a schedule (every 15 min for 2 h, every 30 min for 6 h, hourly to 24 h), the blood pressure against its target ("< 180/105"), with three findings at each check (neuro change, headache or vomiting, bleeding) and the 24 h imaging antithrombotics wait for; charted by the bedside nurse, read by the hub, each Due, Done or Overdue 10 min past its time, with a nudge; a blood pressure over target alerts, and its rechecks show under the check. | Requirements SV-19; DU-21; PRD CSU-040, CSU-041, CSU-042 |
| **Fighter-Jet HUD** | Shorthand for the multi-monitor, high-density, layered workspace the Provider Desktop should feel like. | Spec Appendix A |
| **Focus view** | *Proposed* side sheet on the Monitoring page with one patient's trends, respiratory and infusion context, alerts, bedside camera and actions, opened over the live panel. ⚠️ **Decision needed:** side sheet or full page (MON-OD-06). | PRD Monitoring MON-030 |
| **Graceful degradation** | The UI stays useful and honest when data is missing, delayed or stale, without passing off old values as live. | Brief, PRD §12 |
| **I-PASS** | Handoff format: Illness severity, Patient summary, Action list, Situation awareness, Synthesis by receiver. Used by /handoff drafts. ⚠️ **Decision needed:** the handoff format (PDP-OD-10). | General, PRD PDP-110, PRD CMP-022 |
| **Interpreter prompt** | *Proposed* The video consult's offer to add a qualified medical interpreter when the patient's preferred language isn't English, as soon as the call is on. Not family members. | Demo Use Cases Scenario 3, step 2 |
| **Intervention loop** | The discrete workflow that follows surveillance when a clinician decides to act: orders, notes, bedside coordination. Surveillance escalates into it. | Spec §5.2 |
| **Monitoring panel** | The patients an on-shift clinician watches continuously on the Monitoring page, shown as monitoring cards (PatientMonitoringCard) with live values. ⚠️ **Decision needed:** defined by shift assignment, a watch list or both (MON-OD-01). | Spec §5.2, PRD Monitoring MON-010 |
| **Monitoring card** | *Proposed* one patient on the Monitoring panel (UCL `PatientMonitoringCard`): the Patients card's identity, location, score line and flags, plus an alert bar ("Critical · 3 in the last 24 h", or "No active alerts") and the live bedside monitor, condensed or full. | PRD Monitoring card PMC-010 |
| **Overflow (backup coverage)** | *Proposed* An alert the hub's intensivist can't take now, offered with one click to the backup coverage (Intercept's backup intensivist), with the full panel, images and scores; sending it escalates the alert to them, and their steps (accepted, on video, what they did) come back on the alert. | Demo Use Cases, Scenario 5, step 3; PRD AMM-028 |
| **Patient monitor** | *Proposed* the remote view of a patient's bedside monitor: four lanes (II, Pleth, ABP, Resp), each a live waveform or its last hour beside its numbers and alarm limits, marking values outside them as the device does. One component (UCL `PatientMonitor`) on Patient details, the alert modal and the Monitoring card's full view. | PRD PMN-010 |
| **Note** | A signed clinical document filed under the patient's encounter, with its own type, author, time and status; one encounter has many notes. Signed notes change only by addendum. | Spec §5.4, PRD Patient details — Notes |
| **Note template** | A note type's structure: its sections in order, which are required, and which fill from the chart. Versioned, with tenant overrides (Template and Lexicon Management). In Epic, a SmartText whose `***` blanks must be filled before signing. | Spec §5.4, §6.19, PRD Patient details — Notes |
| **Note type** | The kind of note: in Intercept's templates, Initial note, Progress note, Event note, Brief event note and Attending attestation, each in a critical care and a standard version. These five are the product's (PRD Patient details — Notes NTE-OD-01); CD-07's other types wait for the Cowork specs. | CD-07, PRD Patient details — Notes §4.1 |
| **Attending attestation** | The note an attending writes to sign off on an APP's note: their own exam, their agreement with the APP's note and its assessment and plan with any changes, and their time, separate from the APP's. Linked to the APP's note both ways. | Client note templates, PRD Patient details — Notes §4.1, NTE-013 |
| **Awaiting attestation** | *Proposed* an APP's signed note that its assigned attending hasn't attested yet. | PRD Patient details — Notes §6, NTE-013 |
| **Record system badge** | *Proposed* The small badge at the end of a patient card's location line (shown on no card in Intercept Live for now) naming the record system the patient's data comes from (Epic, Cerner, Meditech, TruBridge), so one census drawn from several hospitals reads the same for everyone. | Demo Use Cases, Scenario 5, step 1; PRD PC-013 |
| **Transfer packet** | *Proposed* What goes with a transfer request, built from the record: images, scores, times, drugs given, labs, meds, consent and the face sheet, so the receiving team has it without a fax. | Demo Use Cases, Scenario 5, step 4; PRD AMM-029 |
| **Unverified (AI draft)** | A note section the AI drafted that the clinician hasn't edited or accepted yet. Marked in the note editor; a note can't be signed while any section is Unverified. | CD-03, PRD Patient details — Notes NTE-007 |
| **Order recommendation** | An order change an AI agent suggests (Order-Entry Suggestion or Vent-Order Mismatch Agent) with its evidence and protocol. The clinician accepts, modifies or declines; it never becomes an order on its own. | Spec §5.5, §8.5, PRD PDR-061 |
| **Bedside camera** | The camera, microphone and speaker in each covered room, which the remote clinician uses to see the patient and their devices and talk to the bedside team. One use of it is a **camera session**. | Spec §5.2, PRD Bedside camera |
| **Camera session** | *Proposed* one use of the bedside camera: off, connecting, live, ended, with the live values over the picture. Live Camera, Video consult and Huddle are all camera sessions. | PRD Bedside camera CAM-001 |
| **Care pathway (order set)** | A protocol's suggested set of orders for a condition, e.g. Scenario 1's CHF exacerbation pathway (BiPAP, escalated IV diuretic with a urine-output target, nitrate if blood pressure allows). The intensivist reviews it, may edit a dose, then accepts it (sent for co-signature) or declines it with a reason; once co-signed it's **In progress**, and Completed when the clinician marks it so, or by its completion criteria once defined; its problem being Met no longer completes it. Its statuses: **Recommended**, **In progress**, **Completed**, **Discontinued** (stopped before it did its job) and **Declined**; Awaiting co-signature is its orders' state, not the pathway's (conflict 13, settled). A recommendation until accepted; the protocol is the hospital's. It treats a **clinical problem** (the means; the problem's goals are the end), shown inside that problem's card; one with no established problem yet shows under **Pathways**. A problem can have none, one or several; accepting one doesn't authorize each of its orders. | Demo Use Cases Scenario 1, BR-15; PRD Care plan |
| **Care plan** | *Proposed* on Patient details, the patient's problem-centric clinical workspace for the ICU stay: the active **clinical problems**, the **goals** for each, the **interventions** and **pathways** working toward them, the **actions** to do, the **evidence** behind each assessment, and each goal's and problem's progress. It answers what are we treating, what are we doing about it, is it working, and what needs to happen next. The hospital's **plan of care** (the hospital owns it), plus what Intercept adds: recommendations, pathways and what they run, actions, clinical updates, and keep or transfer. Its own tab (Summary, Clinical problems, Pathways); the Overview's card summarizes it. | PRD Care plan |
| **Plan of care** | The hospital's care plan for an admitted patient, kept in its record system by the bedside team and reviewed on rounds: each problem with a measurable goal, the interventions toward it and its status (Progressing, Not progressing, Met). Every admitted patient has one (CMS Conditions of Participation, Joint Commission). The attending owns it; Intercept proposes changes to it (care pathways) without rewriting it. A card per problem in the Care Plan tab, and under Intercept's rows in the Overview's Care plan. | PRD Care plan |
| **Problem history** | *Proposed* a clinical problem's history in the Care Plan tab, newest first: the **Care Plan History** seen from one problem, not a separate record. Today: the bedside team's evaluations (each with its status), then the steps of the pathways that treat it (the alert that suggested it, sent, co-signed, declined, completed). Opens with the problem's details. | PRD Care plan, CPL-013, CPL-060 |
| **Clinical problem** | *Proposed* the care plan's primary object: a patient-specific condition, physiological disturbance, organ dysfunction, complication or clinical risk that needs active management, monitoring or prevention in the ICU stay, e.g. hemodynamic instability, risk of aspiration. Not limited to diagnoses, and not the same list as the record's **problem list**: its own list, where a problem that is also a diagnosis names it. A resolved one can be reopened, or come back as a new problem linked to it. An alert never becomes one without a clinical assessment. Lifecycle Active or Resolved, apart from its **overall progress**. | PRD Care plan §3.3, CPL-018 |
| **Clinical goal** | *Proposed* the outcome the team wants for a clinical problem: what to achieve, maintain or prevent, e.g. "Maintain the prescribed MAP target". A problem has one or several, each with its own progress; quantitative or qualitative; from an authorized clinical source (Intercept may recommend one). Meeting a goal doesn't resolve its problem. | PRD Care plan CPL-015 |
| **Overall problem progress** | *Proposed* a clinical problem's progress as a clinician judges it from its goals, the evidence and the response to treatment: Not assessed, Not progressing, Progressing or Met. Never calculated from the goals' statuses. Separate from the problem's lifecycle (Active, Resolved). | PRD Care plan CPL-016 |
| **Not assessed** | *Proposed* a goal's or problem's progress when there's no assessment, or not enough evidence for one. Never read as Not progressing. | PRD Care plan §3.4 |
| **Intervention (care plan)** | *Proposed* a clinical activity done to manage a clinical problem and support one or more of its goals, e.g. vasopressor support; ongoing, scheduled or one-time, with or without a pathway. Planned, Active, On hold, Completed or Discontinued, shown only when verified. Not the **intervention loop**. | PRD Care plan CPL-019 |
| **Investigation (care plan)** | *Proposed* a test ordered to work a clinical problem up, e.g. TSH, a transthoracic echo: its order (the same record the Orders tab lists), shown under the problem's **Investigations** with its order's status (Scheduled, Collected, Resulted) and its result once there is one. | PRD Care plan CPL-029 |
| **Action (care plan)** | *Proposed* a specific clinical or coordination task to be done, e.g. "Reassess vasopressor requirement", from an intervention, a pathway, an assessment or a follow-up; assigned to the Intercept team or the hospital team, and to a clinician when known. Pending, In progress, Completed or Cancelled; **Overdue** sits beside the status, it isn't one. Today's bedside tasks, bundle elements, protocol checks and checkpoints are actions (a proposed mapping); a checkpoint's Passed or Missed is its result. One assigned to a clinician is also in their Inbox's To do, as the same action. | PRD Care plan CPL-025 |
| **Clinical evidence** | *Proposed* the readings and facts that support a care plan assessment (vitals, labs, the chart, devices, assessments, events), shown beside the goal they support, each with its time and source; **View evidence** opens where it lives. Never overwrites a confirmed status. | PRD Care plan CPL-027 |
| **Recommendation (care plan)** | *Proposed* a proposed problem, goal, progress update, intervention, pathway or action, from Intercept or a clinician, waiting for clinical review: Pending review, Accepted, Accepted with changes, Declined or Elapsed (nobody decided in time). Shown where its decision is made, never looking like an established decision. A clinician who can't decide it can route it to one who can. An order recommendation is one kind: one record, on the problem and the Orders tab. | PRD Care plan CPL-028 |
| **Clinical update** | *Proposed* an observation, context, concern, discussion or decision a clinician adds to the care plan (**Add update**), on the plan or a problem, without changing the plan. Recorded with author, role, team and time. Not a note: it stays in Intercept, never written back to the record. Never the way to raise something urgent. | PRD Care plan CPL-061 |
| **Reason for change** | *Proposed* why a care plan decision, assessment, goal, intervention or pathway changed, given with the change and kept in the history. | PRD Care plan CPL-060, CPL-061 |
| **Care Plan History** | *Proposed* the care plan's record of meaningful changes and clinical updates, newest first, with who, role, team, when and why; a problem's history is the same record seen from one problem. Raw readings stay in their tabs. | PRD Care plan CPL-060 |
| **Clinical Problem Card** | *Proposed* one clinical problem on the Care Plan tab, collapsed (problem, overall progress, goals, interventions and pathways in short, Up next) or expanded (Goals, Interventions, Pathways, Actions, then Last assessed, Add update, View history). UCL `CarePlanProblemCard` builds it (Intercept-Live `428:9890`): its header collapses the card, and its Goals, Interventions, Investigations and Pathways sections each open on their own; Up next, Actions and the footer aren't built. | PRD Care plan CPL-012 |
| **Pathways (care plan section)** | *Proposed* the Care Plan tab's section for pathways not associated with a clinical problem: **Recommended** (waiting for review) and **In progress** (running). Was "Other pathways". Associating one with a problem moves it into that problem's card. | PRD Care plan CPL-023 |
| **Requires attention** | *Proposed* an indicator, beside a status, for a care plan item that needs clinical review or action; a recommendation pending review always does. The rest of its criteria aren't validated yet. A filter on the Care Plan tab. | PRD Care plan §3.4, CPL-010 |
| **Care plan Summary** | *Proposed* the Care Plan tab's filter chips, after its search: treatment progress, outstanding work and decisions waiting (**All problems**, **Requires attention**, **Not progressing**, **Actions due**, **Pending recommendations**, **Met**), each with its count and each the filter for its items. Not a repeat of the Overview. | PRD Care plan CPL-010 |
| **Intercept suggestion** | *Proposed* a progress Intercept suggests for a clinical goal, shown dashed under the goal with its reasons, for a clinician to confirm (Confirm goal met), revise (Revise assessment) or dismiss; it changes nothing until confirmed. A **recommendation** about a goal's progress. ⚠️ Figma's goal badge reads "Need review"; the product's indicator is **Needs review**. | PRD Care plan CPL-017 |
| **Validated Clinical Assessment Rules** | *Proposed* the clinically validated rules, not yet defined, by which Intercept may evaluate a measurable goal and suggest a progress update; a workstream of its own. Until they exist, Intercept evaluates no goal on its own. | PRD Care plan CPL-017, §9 |
| **Co-signature (supervising)** | *Proposed* The supervising intensivist's signature on an order an Intercept APP accepted outside their scope. Until it's given, the order is **Awaiting co-signature** and isn't active; then it goes to the hospital's physician, as the intensivist's own orders do. In the Inbox, the order is **To co-sign**. | Requirements OE-07, BR-11, PRD PDR-062, PRD ORE-030 |
| **Co-signature (local)** | The hospital physician's sign-off on orders the remote intensivist accepted, before the bedside team carries them out. In Scenario 1, the family physician on call. Distinct from an APP's orders co-signed by the supervising intensivist (BR-11). | Demo Use Cases Scenario 1, OE-07 |
| **Panel order prompt** | *Proposed* "Panel order changed · Update" bar on the Monitoring page. When alerts change priority, cards keep their place until the clinician accepts the new order, so nothing moves under the pointer. ⚠️ **Decision needed:** auto-reorder rules (MON-OD-05). | PRD Monitoring MON-013 |
| **Patient details** | The Provider Desktop page for one patient, opened from any Patient card, the focus view, an alert or Search: header with identity and safety badges, alerts, live monitor, timeline, labs, medications, orders, notes, sepsis, camera, messages and Ask. What clinicians call the patient chart; not the EMR of record. ⚠️ **Decision needed:** whether the UI also says "chart" (PDP-OD-01). | Spec §5.1, PRD PC-100, PRD PDP-001 |
| **Patient switcher** | *Proposed* previous / next control in the Patient details header that steps through the list the clinician came from, in its order and filters. | PRD PDP-015 |
| **Census list** | The list on a patient's page, opened from the header's list button (the Left Nav Spec's "Census column"): the census, the patients in hospital now, in the order of the page the clinician came from, to jump between patients without leaving the chart. Titled **Census** from any page; discharged and transferred-out patients never appear in it. | Left Nav Spec, PRD CNL-001 |
| **Patient timeline** | *Proposed* Patient details section with vitals, infusions, ventilator settings, labs and events on one time axis, read with one crosshair. | PRD PDT-030 |
| **Shift brief** | *Proposed* answer to "Brief me for the start of my shift": the census at a glance, who needs attention first, what's overdue, concerns carried over, pending results and data gaps. | PRD CMP-040 |
| **Live Camera (look in)** | *Proposed* a camera session to see the patient's room, with nobody called. ⚠️ **Decision needed:** one name (the PRDs say Look in). | PRD Patient details PDP-090, PRD Bedside camera |
| **Social needs (discharge)** | *Proposed* needs outside the patient's medical care that put the discharge at risk, which the discharge workflow flags from the chart, e.g. Scenario 2's "Uninsured" and "Can't afford home oxygen". Each becomes a flag on the patient's card and a drafted referral. | Demo Use Cases Scenario 2, step 6 |
| **Referral (discharge)** | *Proposed* a request to another service the patient needs after discharge, e.g. Medicaid eligibility screening or pulmonary rehab closer to home. The discharge workflow drafts it; a clinician sends it once someone says who agreed to it (the patient, family or consent on file), or skips it with a reason. | Demo Use Cases Scenario 2, step 6 |
| **Inbox** | *Proposed* the Clinical Sidebar item for the one work queue (Work Management and Inbox): alerts to acknowledge, AI Scribe drafts to sign, suggested orders and failed EMR write-backs. Replaces the **Alert Queue** page. Its count is red when it includes critical items. | Left Nav Spec, PRD NAV-020, NAV-042, PRD INB-001 |
| **Open shifts** | *Proposed* the shifts a clinician can pick up, listing only those they're eligible for (licensed in the state, privileged at the hospital, credentials current). The independent clinician's Marketplace landing page, and a tab of Schedule in Clinical. The same records a hospital sees as its **Requests**. | Left Nav Spec, PRD NAV-022 |
| **Patients (directory)** | *Proposed* the Clinical Sidebar item listing everyone the clinician is authorized to see, whether they're in hospital or not: a historical list, not only the active ones. It's the former Census page (PRD Patients, PRD Census until Nov 16, 2026). It answers *how do I find or return to a patient's record?* (Monitoring: *who needs my clinical attention right now?*): search first, a table by default, each patient's status, location and care relationship; no alerts or scores. Not the census: the patients in hospital now are Monitoring's. | Left Nav Spec, PRD NAV-020, PRD Patients |
| **Patient status** | A patient's census status on Patients, from ADT: **Admitted** (it was **Current**), with the level of care: **ICU**, **Step-down** or **Med-surg**; **Hospital at home** (admitted, cared for in a Hospital at home program); **Pending reconciliation**; out of hospital, **Home monitoring**, **Discharged** (from hospital) and **Transferred** (with where to); **Status unknown** (missing, never shown as Admitted). Always a word and an icon, never color alone. | Requirements Specification (Patient / Encounter), PRD Patients CEN-040 |
| **Level of care** | *Proposed* how intensive an admitted patient's care is, from the unit they're in: **ICU**, **Step-down** (a PCU or intermediate care unit) or **Med-surg** (a general medical-surgical ward). Part of the patient status on Patients ("Admitted · ICU"); each hospital maps its units to the three. A unit outside them (the ED, Observation, a swing bed) has none: "Admitted" alone. | PRD Patients CEN-040 |
| **Hospital at home** | *Proposed* a hospital's program of acute inpatient care in the patient's own home. The patient is admitted; on Patients their status reads **Hospital at home** and their location "{hospital} · Hospital at home", never the home address. | PRD Patients CEN-043 |
| **Home monitoring** | *Proposed* a patient status: discharged from hospital and followed at home by a remote monitoring program. Not Hospital at home, where the patient is still admitted. | PRD Patients CEN-040 |
| **Left the ICU** | *Proposed* on Patients, a patient whose ICU stay ended within a window (24 h, 7 days, 30 days), whatever their status now; a chip and a filter, so clinicians find ICU discharges and see whether each is still in hospital. | PRD Patients CEN-045 |
| **Last encounter** | *Proposed* On Patients, the patient's latest stay (an encounter, admission to discharge): "Admitted 3 days ago" while they're in hospital, "Ended 19 hr ago" once they've left. Not their latest chart activity. | PRD Patients CEN-010 |
| **Attending (attending of record)** | The doctor in charge of a patient's hospital stay: a fully trained physician at that hospital who has final say on the care plan and is the one to call about the patient. Intercept's clinicians support them from the hub; big decisions (a pathway, a transfer) often need their agreement or co-signature. Patients shows it in its **Attending** column. Not the Intercept intensivist. | Care team (`role` "Attending of record"), PRD Patients CEN-042 |
| **Protocols** | *Proposed* the Clinical Sidebar item for tracking at the level of the protocol, across all patients; Virtual Sepsis sits under it, the only protocol in v1. A page listing the protocols, each opening its own; Virtual Sepsis has no Sidebar row (PRD NAV-044). | Left Nav Spec, PRD NAV-020, NAV-044 |
| **Workspace switcher** | *Proposed* the control that changes the whole workspace (Clinical, Administration, Marketplace): its items, landing page, search scope and what Ask Intercept Live can see, but never the hospital in view. Hidden from people with one workspace. The **account menu**'s Workspace group, not a Sidebar row. | Left Nav Spec, PRD NAV-011, PRD ACM-010 |
| **Account menu** | *Proposed* the menu the user's name opens at the right of the app header: who's signed in and their status, the **workspace switcher**, Status, My shift, Start handoff, Preferences, Profile & credentials, Keyboard shortcuts and Sign out. Everything about the person, not the patients. | PRD ACM-001 |
| **Status (availability)** | *Proposed* whether a clinician can be reached, in the account menu: **Available**, **Busy** or **Away**, set by the user, or **In camera** and **On a call**, set by the platform while a session or call is on. Mirrored to the bedside, TeleCloud and Teams (**Presence and Status**). Not a patient's or an alert's status. | Spec §6.12, PRD ACM-020 |
| **My shift** | *Proposed* the account menu's view of the shift the user is on: when it ends, the hospitals they cover and the call queues routed to them. | Spec §6.12, PRD ACM-030 |
| **Care team** | *Proposed* the people looking after a patient on this shift, in two groups: the **hospital team** (the bedside nurse, the family physician on call, the respiratory therapist…) and the **Intercept team** (the intensivist, the APP, the Critical Care RN). The care team panel, from the patient's care team in the app header, lists them with their presence and a video call and message button each. | PRD CTM-001, PRD CTM-010 |
| **Team on shift** | *Proposed* the Intercept clinicians on shift with the user, shown in the app header on every page but a patient's; they open the care team panel with the Intercept team alone. Not a patient's care team. | PRD Care team CTM-040 |
| **Huddle (call)** | *Proposed* a video call between Intercept clinicians, internal communication between team members, started with Start huddle (the webcam icon) on an Intercept colleague, in the team on shift's panel or a patient's care team panel: it rings, the colleague picks up, more can be added, and it shrinks to a mini window while the clinician works. Not the **video consult**, which calls the bedside about a patient. | PRD Care team CTM-021, CTM-041 |
| **Presence (care team)** | *Proposed* whether a person on the care team can be reached now: **Online** (green dot), **Away** (amber dot, an amber Away badge) or **Offline** (pale dot, an Offline badge); away or offline, no call, a message waits. ⚠️ How it maps to the **Status (availability)** a clinician sets in the account menu (Available, Busy, Away, In camera, On a call) is open (conflict 12). | Spec §6.12, PRD CTM-020 |
| **Start handoff** | *Proposed* the action at the end of a shift, in the app header and the account menu: it opens the **Handoff page**, in a new tab, with the clinician's patients, sickest first, each drafted, to review and send. Signing out on shift offers it first. | Spec §5.1, PRD ACM-031, ACM-060, HDR-002, HND-020 |
| **Profile & credentials** | *Proposed* the user's own page, from the account menu: licenses, hospital privileges and when each expires; they decide which Marketplace shifts an independent clinician sees. | Spec §6.7, PRD ACM-050 |
| **Request (Marketplace)** | *Proposed* A hospital's open ask, posted through the Marketplace, for a credentialed clinician to cover a gap: **shift coverage** (e.g. a 12-hour intensivist shift, a weekend APP block, a Sunday-night critical care RN slot) or, per §5.18, an **on-demand specialist consult** for one patient. The matching engine shows it only to eligible clinicians (state license, hospital privileges, current credentials, time-zone fit, stated preferences); the first to accept books it, and it settles at the agreed take rate. **Where it's used, the sidebar:** **Requests** is an item of the Marketplace workspace and the landing page for two of its sides. A hospital requesting coverage sees its own requests and their status, and creates one with the **New coverage request** button at the top of its sidebar (a button, not an item, because creating a request is an action, not a place). Intercept oversight sees every request in the network, to review matches (the Marketplace Curator, §5.18). Independent clinicians have no Requests item: they see the same requests from the other side as **Open shifts**, filtered to the ones they're eligible for. Not the **Consult request** above (a hospital calling the hub for a video consult). 2027 scope; the Marketplace workspace carries a "Preview" tag. ⚠️ **Decision needed:** whether Requests also lists specialist consult requests or only shift coverage ("New coverage request" suggests shifts only), and a request's statuses (none defined yet). | Spec §5.18, Left Nav Spec, PRD NAV-022 |
| **Payer** | Who pays for the patient's care: an insurer, Medicaid or Medicare, or none ("Uninsured"). Scenario 2 writes "payer = uninsured" as a metric. | Demo Use Cases Scenario 2 |
| **Single Pane of Glass** | The Provider Desktop's promise: one workspace replacing 10–12 applications per shift. | Spec §5.1 |
| **Telemetry-and-camera fusion** | Live drips, vent settings and pump rates overlaid on the bedside camera feed (the spec's "fighter-jet HUD" for the camera). | Spec §5.2, PRD Monitoring MON-031 |
| **Three-cell-phone problem** | Clinicians carry up to three phones because desktop notifications (especially Epic Haiku) are unreliable. The reason the mobile companion exists. | Spec §6.10, §9.3 |
| **Triage queue** | The Monitoring page's rail of active alerts for the panel, highest priority first, with Open, Acknowledge, Escalate and Resolve. The Alert Queue page is the full alert surface. ⚠️ **Decision needed:** whether both exist in v1 (MON-OD-03). | Spec §5.2, PRD Monitoring MON-020 |
| **Consult request** | *Proposed* a hospital calling the hub for a video consult about a patient, e.g. Alliance's ED physician about Dale Reynolds. It rings until the intensivist answers or declines, with who's calling, the patient, the **Reason for consult** in the caller's words and the **Latest values** the platform has. Not a **Specialist consult**, which goes the other way: Intercept asking a specialist. | Demo Use Cases Scenario 2, step 1; PRD Bedside camera CAM-017 |
| **Specialist consult** | *Proposed* one on-demand consult with a specialist (a neurologist for a stroke, a cardiologist, a psychiatrist) for one patient, through Specialty Care Access: requested, matched with an eligible specialist, accepted, a session at the bedside, then structured recommendations back to the requesting clinician. It runs alongside the patient's care and never holds it up, and the same specialist can reassess as results arrive, so one consult can bring several recommendations. Its statuses: Requested, Matched, Accepted, In session, Delivered, Closed, plus Cancelled and No specialist available; a reassessment takes it from Delivered back to In session. | Spec §5.18; SC-01–SC-11; PRD Specialty Care Access |
| **Eligible specialist** | A specialist who may take a consult for a patient: licensed in the patient's state, privileged at the patient's hospital and board-certified in the specialty, all three. Only eligible specialists are ever offered a consult. | BR-12; PRD Specialty Care Access SCA-020 |
| **Specialist ranking** | *Proposed* how the eligible specialists are recommended for one consult: filtered by eligibility and clinical relevance, then ordered (those within the hospital's agreements first) by the consult's urgency (availability and response time first for Emergent, continuity of care first for Routine), each card saying why. A recommendation: the clinician can choose any eligible specialist. | PRD SCA-025 |
| **Consult routing** | *Proposed* how a specialist consult request is sent, who gets it and when it escalates. An Emergent consult is broadcast to every available eligible specialist and the first to accept takes it; Urgent and Routine go to the specialist the clinician picks. Kept apart from ranking. | PRD SCA-023 |
| **Marketplace Curator** | *Proposed* the person (Intercept's or the hospital's) who widens a hospital's access to specialists: processes the agreement after a specialist outside the hospital's service agreements took a consult. Never a step before a consult. | Spec §5.18, PRD SCA-029 |
| **Agreements to process** | *Proposed* the consults a specialist outside the hospital's service agreements took, waiting for the Marketplace Curator to process the agreement after the care was given. ⚠️ **Decision needed:** where they're listed and who sees them (MKT-OD-02). | PRD MKT-042, PRD SCA-029 |
| **Consult offer** | *Proposed* a specialist consult offered to one specialist, before anyone accepts it: the specialty, the urgency, the question, and only the patient's age and sex. The specialist accepts it (the others' offers are withdrawn) or declines it with a reason (In another consult, Outside my scope, Not available now); the record opens only once accepted. An Emergent offer rings. | PRD SCA-030, SCA-031 |
| **Consults (Marketplace)** | *Proposed* the first item of a specialist's Marketplace Sidebar: their consult offers, consults under way, delivered and past ones. Not part of My bookings: a consult lasts minutes, a booking a shift. | PRD SCA-033, PRD NAV-022 |
| **EHR consult order** | *Proposed* a consult order placed in the hospital's own EHR ("Inpatient Consult to Neurology"): it creates the consult on its own, ordered by the clinician of record, routed by the platform; a change to the order updates it and a cancellation cancels it. Its recommendations go back to the clinician of record in their EHR. An order to Intercept's intensivist is a **Consult request** instead. | PRD SCA-015, SCA-063; PRD CAM-017 |
| **Cart check** | *Proposed* outside the ICU, the nurses' station's confirmation that the camera cart and the patient are ready, which the platform asks for before a video consult connects. | PRD SCA-015, SCA-041; PRD CAM-017 |
| **Consult packet** | *Proposed* what a specialist sees once they accept a specialist consult: the patient, the question and urgency, the requesting clinician, and the parts of the chart the clinician chose to share (vitals, labs, medications, imaging, notes), each with its source and age. | PRD Specialty Care Access SCA-030 |
| **Structured recommendation** | The specialist's answer to a specialist consult: impression, recommendations, disposition and follow-up. Its orders reach the patient's Orders as proposed, for the requesting clinician to accept, edit or decline. | Spec §5.18; SC-04; PRD Specialty Care Access SCA-050 |
| **Up next** | *Proposed* on the Patient details Overview: what's due for the patient in the next 12 h, soonest first (scheduled medications, checkpoints, order recommendations, the care plan's actions), each with how soon. On the Care Plan tab, each clinical problem's most relevant upcoming action, from what's recorded, never made up; with none, "No next action documented". | PRD Patient details, Care plan and activity; PRD Care plan CPL-026 |
| **Video consult** | *Proposed* a camera session with the bedside nurse called in: the clinician reaches her through the hospital's messaging, and they talk through the room's camera, with the patient in view. Not a video conference: the bedside nurse has no Intercept screen (roadmap). Distinct from the specialist consult (SC-*). The care team panel's video icon starts one with anyone on the hospital's team (the bedside nurse, the attending, the respiratory therapist); Intercept's team gets a **huddle** instead. | Scenario 1 step 3, PRD Care team CTM-021, PRD Bedside camera CAM-007, PRD Alert maximized modal AMM-013 |
| **Voice memo** | A recorded audio message, played back as audio. Reserved for person-to-person messaging (Messages); everywhere else, Ask Intercept Live included, speech is dictated and becomes text. ⚠️ **Not built.** | PRD CMP-032, MSG-005 |
| **Consult session** | *Proposed* a patient's video consult kept as one state wherever the patient is shown (the alert panel, the consult without an alert, the patient page): the call, the AI Notetaker and its transcript, the thread with the bedside nurse, and the Pathway column. It ends when the last place showing the patient closes. | PRD Video consult VID-040; PRD Messages MSG-013; `consult-session.tsx` |
| **Live transcript** | *Proposed* the AI Notetaker's running transcript of a video consult: speaker turns with their time into the consult; the clinician shows as "You", from their microphone, each time they speak as an entry of its own; stretches not captured are marked. | PRD Video consult VID-020–VID-026 |
| **Low-bandwidth mode** | *Proposed* a video consult whose connection dropped: audio only, the monitor's numbers held and refreshed every 30 s, and the bedside sending still photos. | PRD Bedside camera CAM-014; PRD Video consult VID-007; Scenario 2 |
| **Conversation** | *Proposed* on the Messages page, the clinician's messages with one person at a client hospital, about one patient, or about none (staffing, a drug shortage); never two patients, so no message is read against the wrong one. A nurse writing about three patients is in three conversations. | PRD Messages MSG-001, MSG-018 |
| **Messages** | *Proposed* the clinician's conversations with the people at the client hospitals (a bedside nurse, a charge nurse, a pharmacist), one per person and patient, bridged through each hospital's own messaging: they have no Intercept screen. Each conversation is about one patient or none; a patient's **thread** is that patient's conversations, shown wherever the patient is (the alert panel, the patient page). Not Ask Intercept Live (the AI chat) and not family messaging. | PRD Messages MSG-001, MSG-013, MSG-018; Spec §5.3, §6.11 |
| **New message** | *Proposed* how the clinician starts a conversation on the Messages page: **To** (anyone in a conversation or on a patient's care team) and **About** (a patient in hospital, or none), then the message; a person and patient who already have a conversation get the message there. The care team panel's Message opens it with both filled in. | PRD Messages MSG-025; PRD Care team CTM-021 |
| **Clinical communication** | *Proposed* how Intercept's clinicians and the people at the client hospitals talk about patients: one set of conversations, used in the moment beside the patient (**Care team chat**) or as a workspace (**Messages**), with Ask Intercept Live, the AI, kept apart. Whether a conversation runs in real time depends on who's present, not on where it was opened. | PRD COM-001 to COM-003 |
| **Care team chat** | *Proposed* the panel beside a patient's page (the app header's button, a speech bubble with a heart) and the alert panel's column, holding the clinician's conversation with the patient's bedside nurse, for a quick exchange without leaving the patient. Not a separate chat: the same conversation the patient's Messages tab and the Messages page show. Not the **Care team** panel, which lists the people. | PRD COM-011, COM-016 |
| **Message states** | *Proposed* a message's life, each a different fact: **Sent** (it left Intercept), **Delivered** and **Read** (only when the hospital's messaging reports them), **Acknowledged** (the person confirmed they own it), **Answered** (they wrote back), **Follow-up done** (what it asked for is done). Read isn't acknowledged; answered isn't done. **Not sent** with Retry when it can't go. | PRD COM-020 to COM-022 |
| **Bridge-and-collate** | The platform connects to each hospital's messaging tool behind the scenes and shows every message in one place in the Provider Desktop, sending replies back through the same channel. | Spec §5.3; CC-01, CC-02 |
| **Pathway panel** | *Proposed* the alert's Pathway column on the patient page, opened from the Care plan's Review / Open pathway (no app header Pathway since Nov 9, 2026: it belongs to the alert), in Messages' place: the same pathway to review, accept or decline, and what it runs. | PRD Patient details, Care plan and activity; DESIGN.md "Pathway panel" |
| **What changed** | *Proposed* Patient details list of everything that changed since this clinician last viewed the patient. ⚠️ **Decision needed:** how "last viewed" is recorded (PDP-OD-06). | PRD PDO-023 |
| **Schedule** | *Proposed* the Clinical Sidebar page where a clinician sees their own shifts across every hospital they cover (Month, Week, Day) and the open shifts they can take, and asks for swaps, give-aways and time off. The clinician's side of Scheduling & Coverage; the coordinator builds the schedule in Administration's Coverage. | Left Nav Spec, PRD SCH-001 |
| **Shift swap** | *Proposed* a clinician's request to trade one of their shifts with a colleague; the shift reads "Swap requested" until it's taken and approved. | PRD SCH-051 |
| **Give away (shift)** | *Proposed* a clinician offering one of their shifts for anyone eligible to take; it reads "Given away" until someone does. ⚠️ **Decision needed:** whether it reaches Open shifts and the Marketplace at once or after approval (SCH-OD-02). | PRD SCH-051 |
| **Draft schedule** | *Proposed* shifts past the published horizon, which the Scheduling Coordinator can still change; dashed on Schedule. The published schedule is final unless a swap or give-away changes it. | Spec §5.15 (draft / approval / publish), PRD SCH-031 |
| **Work item** | *Proposed* one thing in the Inbox waiting on a clinician, whatever produced it: an alert to acknowledge, an AI Scribe draft to sign, a suggested order, a failed EMR write-back or an item handed over. It stays in To do until it's done; what's left goes to the next shift at handoff. | Spec §6.21, PRD INB-001 |
| **Write-back failed** | *Proposed* an Inbox item for a signed note or order that didn't reach the hospital's EHR, to retry. | Spec §6.21, OE-06, PRD INB-001 |
| **Transition of care** | *Proposed* what happens when a patient leaves the hospital and if they come back: the primary-care handoff, the readmission risk, the follow-up it schedules and a return matched to the stay. The Discharge section of the patient's page. | Demo Use Cases S6, PRD Transitions of care |
| **Primary-care handoff** | *Proposed* the one-page document the platform drafts at discharge for the patient's clinic: what happened, medication changes, daily weights, follow-up, who to call. A clinician sends it; the clinic reads it without a shared EHR. | Demo Use Cases S6, PRD TOC-001 |
| **Readmission risk** | *Proposed* the patient's risk of coming back after discharge (Low, Medium, High), with the factors found in the record. Payer and rurality are never inputs. High schedules a nurse phone check and a clinic visit. | Demo Use Cases S6, PRD TOC-010 |
| **Follow-up (Inbox)** | *Proposed* an Inbox kind: a follow-up after discharge, e.g. the hub tele-RN's 72-hour phone check, assigned to whoever does it. | PRD INB-001, TOC-021 |
| **Readmission watch** | *Proposed* the rule that alerts the hub when a recently discharged, high-risk patient comes back to a network hospital; the alert's source. | PRD TOC-031 |
| **Return match** | *Proposed* matching a patient who registers at a network hospital to their earlier stay (name, date of birth, address, insurance ID), across hospitals and EHRs. "Back in the network" on the patient's page. | Demo Use Cases S6 (cross-site patient matching), PRD TOC-030 |
| **Readmission avoided** | *Proposed* the outcome written when a returning patient is treated and sent home without admission. | Demo Use Cases S6, PRD TOC-032 |
| **Outcomes dashboard** | *Proposed* the Analytics page: the program's outcomes for a period against the baseline, in Access, Quality and Affordability, broken down by payer or rurality, with the quarterly export. | Demo Use Cases S6, PRD Outcomes dashboard |
| **Outcomes layer** | Where every scenario (and in production, every encounter) writes its events and outcomes, so the dashboard and the reports count them. | Demo Use Cases (demo rules), SIM-14 |
| **Baseline** | What the pilot's metrics are compared with: the same period before the pilot. ⚠️ **Decision needed:** which period (PRD OUT-002). | PRD OUT-002 |

---

## 14. Spec document conventions

| Term | Definition | Source |
| --- | --- | --- |
| **AC-xx** | An acceptance criterion in a PRD, written Given/then. | PRD §21 |
| **OD-xx** | An open decision, with its owner. | PRD §23 |
| **PC-xxx** | A numbered Patient card requirement. | PRD |
| **PD-xxx** | A numbered Patient details requirement. PD-AC-xx and PD-OD-xx are its acceptance criteria and open decisions. | PRD Patient details |
| **Scenario ID** | A Patient card scenario code: a layer letter plus a number (A4, S3, V2). Combined to describe one card state, e.g. A4 + S3 + V2. | PRD §15.1 |
| **Status labels** | In `prds/` docs, inline notes start with an emoji and a bold label: ⚠️ for unresolved (**Gap:**, **Decision needed:**, **Risk:**), 🙋 for a question nobody has answered yet (**Open question:**), ✅ for resolved, always just **Resolved:** (no date or who decided), ℹ️ for information, with no label. Each row of an open decisions table starts with its status too: 🙋 alone for a question, ⚠️ with its label for a known problem, once settled. | CONVENTIONS.md |
| **UC-xx** | A numbered use case. | PRD §2.2 |

---

## Open naming conflicts

Resolve each one with Intercept or the doc owner, then update the entry above.

| # | Conflict | Where | Suggested resolution |
| --- | --- | --- | --- |
| 1 | "Clinical Intuition Alert" vs "Clinician Intuition Alert" | Spec Appendix A vs Spec §5.6 and Patient card PRD | Use **Clinician Intuition Alert**: it names who raises it, and it's the form the spec body and PRD use |
| 2 | WCAG 2.1 AA vs WCAG 2.2 AA | Spec §9.1, §10.4 vs PRD PC-165 | Confirm the platform target with Intercept. 2.2 AA includes 2.1 AA |
| 3 | Protocol Framework: "Core Service" vs Intelligence-layer module | Spec Appendix A vs Spec §5.10 | Treat it as a module (§5.10 is the authoritative definition) |
| 4 | EMR vs EHR | Spec vs Brief | Synonyms. Pick one for UI copy (the spec mostly says EMR) |
| 5 | "Tele-critical care" vs "Tele-Critical Care" | Spec, inconsistently, in module names | Title case in module names (**Tele-Critical Care Clinical Surveillance**), lowercase in prose |
| 6 | "Intercept Live", "Virtual Care OS" and "Intercept Live – Virtual Care OS" | Spec, Brief | ⚠️ **Decision needed:** product naming is open for brand review. Record the answer in DESIGN.md "Brand names" |
| 7 | Vent-Order Mismatch Agent vs Ventilator Optimization agent family | Spec §8.3 | Use **Vent-Order Mismatch Agent** for the v1 capability, and Ventilator Optimization only for the roadmap family |
| 8 | "Consult": the nurse call (Video consult) vs the specialist consult | Scenario 1 step 3 vs Spec §5.11, SC-*, DU-27 | ⚠️ **Decision needed:** keep Video consult for the nurse call and call the other **Request specialist** (SC-01), or rename the nurse call. PRD Bedside camera §8 |
| 9 | Live Camera vs Look in | Patient details header vs PRD Patient details PDP-014, PDP-090 | ⚠️ **Decision needed:** one name, sentence case. PRD Bedside camera §8 |
| 10 | "Encounter": the hospital stay vs one clinical contact | PRD PC-015, Patient details (Encounter card, ACCT) vs CD-04, BR-10, Spec §5.4, §8.12 | Use **encounter** for the stay only, and **consult** or **session** for one contact. ⚠️ **Decision needed:** what "opt-out ends capture for the encounter" means (PRD Patient details — Notes NTE-OD-03) |
| 11 | "Request": a Marketplace request vs a Consult request vs Request specialist | Left Nav Spec (Marketplace › Requests, New coverage request), Spec §5.18 vs PRD Bedside camera CAM-017 (Consult request) and SC-01 (Request specialist) | ⚠️ **Decision needed:** keep **Consult request** for the hub's incoming video call, and say **coverage request** for a Marketplace shift request. Decide whether a specialist consult from Request specialist appears in Marketplace › Requests |
| 12 | Presence (Online, Away, Offline) vs Status (Available, Busy, Away, In camera, On a call) | PRD Care team CTM-020 vs PRD Account menu ACM-020, Spec §6.12 | ⚠️ **Decision needed:** one set of words, or a stated mapping (does Busy read Away? In camera Online?). PRD Care team CTM-OD-03 |
| 13 | A pathway's status | PRD Alert maximized modal, PRD Orders, the code vs PRD Care plan §3.4 | Recommended for Suggested and Needs review, In progress for Active, Discontinued added, Awaiting co-signature as the orders' state (PRD Care plan §3.4). The build says Recommended and In progress; ⚠️ it still shows Awaiting co-signature as the pathway's badge |
| 14 | The System Administrator's access: "unrestricted cross-tenant data access" vs operational, non-patient data only | Spec §3.7 vs SA-04, DEC-05 | Follow the requirements, which are confirmed: operational data only (PRD System Administration SYA-001) |
