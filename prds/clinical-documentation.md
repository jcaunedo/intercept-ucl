---
requirements: [CD-01, CD-02, CD-03, CD-04, CD-05, CD-06, CD-07, CD-08, CD-09, CD-10, CD-11, BR-10]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 11, 2026
Created by: Julio Caunedo
Last updated: Dec 16, 2026
Latest update: The hospital's note types and templates point to PRD Client Administration, which now exists and lists them as a setting not designed in this phase (CDO-011).
Recent updates: On Dec 14, the Attending attestation and the addendum were built (CD-07, CD-11), so the client's five note types are all in the prototype. Created on Dec 11, 2026.
Scope: The Clinical Documentation module (Spec §5.4, with the AI Scribe, §8.6) in Intercept Live's Clinical workspace, as a whole: which PRD owns each documentation requirement (CD-01 to CD-11), what's built, and the parts no PRD owns yet. The note itself, its types, signing and write-back are in PRD Patient details — Notes.
Purpose: One place to see where documentation stands and what's missing, pointing to PRD Patient details — Notes for every rule it already holds, so nothing is written twice.
-->

# PRD — Clinical documentation

**Product:** Intercept Live — Virtual Care OS  
**Module:** Clinical Documentation (Spec §5.4), with the AI Scribe (Spec §8.6)  
**Location:** a patient's Notes tab and the note editor; the AI Notetaker in a video consult; the AI Scribe in a bedside huddle  
**Audience:** Intensivists and APPs; whether Critical Care RNs write notes is open (NTE-OD-11)  
**Description:** How an Intercept clinician documents care once, in one format, whichever hospital the patient is at, with AI drafting and the clinician signing.  
**Source:** see [patient-details-notes.md](patient-details-notes.md) ("10. Design and code"), [video-consult.md](video-consult.md) and [bedside-camera.md](bedside-camera.md)  
**Figma:** in those PRDs  
**Status:** A module PRD. [patient-details-notes.md](patient-details-notes.md) owns the module's rules; this one maps them and holds what no PRD covers (§4)  
**Last updated:** December 16, 2026

---

## 1. Overview

The module's promise (Spec §5.4): an Intercept clinician writes a note the same way for an Epic, a Cerner or a Meditech hospital, and the platform converts it to each hospital's format on write-back. AI drafts from the session and the chart; nothing reaches the record until a clinician reviews and signs it.

**[patient-details-notes.md](patient-details-notes.md) is where the rules are.** It owns what a note is, the note types and templates, the ways to write a section, AI drafts, signing, addenda, co-signature and attestation, write-back and the statuses. The video consult's AI Notetaker is in [video-consult.md](video-consult.md), the huddle's AI Scribe in [bedside-camera.md](bedside-camera.md). This PRD doesn't repeat them.

### 1.1 Source documents

1. System Specification §5.4 Clinical Documentation (one format converted per hospital; consent profiles; opt-out; template governance; documentation analytics) and §8.6 AI Scribe.
2. Requirements specification snapshot: CD-01 to CD-11, BR-10, CA-01 and CA-05 (Client Administration's write-back and consent settings).
3. Design update spec: DU-24 (note types, statuses, provenance, addendum), DU-28 (capture states), DU-33 (data contracts).
4. Demo Use Cases Scenario 5 step 6 (AI drafts per encounter; minutes of documentation saved).

## 2. Where each requirement lives

| ID | Requirement, in short | Owned by | Today |
|---|---|---|---|
| CD-01 | AI Scribe from a camera session; recording always visible; consent by the hospital's profile | [patient-details-notes.md](patient-details-notes.md) NTE-015, NTE-073; [bedside-camera.md](bedside-camera.md) CAM-008, CAM-008a, CAM-009; [video-consult.md](video-consult.md) VID-011, VID-017 | ⚠️ Partly: the video consult asks whoever is on the call, not by profile (VID-011); no indicator on the room's side (VID-017, CAM-009) |
| CD-02 | The draft from the transcript and the chart | NTE-007; VID-015 | ⚠️ Partly: the draft isn't built from the transcript (NTE-OD-09) |
| CD-03 | Edits kept; unverified until reviewed | NTE-007, NTE-016; [patient-details-notes.md](patient-details-notes.md) "6. Statuses" | ✅ Built in the editor; ⚠️ Unverified isn't a list status |
| CD-04 | Pause or stop in one action; opt-out ends capture | NTE-015; VID-013; CAM-008 | ⚠️ Partly: Stop and Resume; no opt-out apart from Stop |
| CD-05 | Sign, write back, provenance "AI-drafted, clinician-signed" | NTE-007, NTE-011, NTE-014, NTE-072; VID-016 | ✅ Built from the editor; ⚠️ the video consult's approved note doesn't reach Notes on the patient's page (VID-016) |
| CD-06 | Save draft | NTE-010 | ✅ Built |
| CD-07 | Templates, smart phrases; the client's note types | NTE-002, NTE-003, NTE-006; [patient-details-notes.md](patient-details-notes.md) "4.4 The client's templates and the specs" | ✅ The client's five note types, the Attending attestation included; ⚠️ no smart phrases. The spec-only items (overnight events, ICU recommendations by system, H&P) are set aside until the Cowork specs are updated (NTE-OD-01) |
| CD-08 | Dictation | NTE-006 | ✅ Built |
| CD-09 | One format, converted per hospital, shown on confirmation | [patient-details-notes.md](patient-details-notes.md) "1.2 One format, converted per hospital", NTE-014, NTE-072 | ⚠️ Partly: "Written to {EHR}" only; no conversion detail |
| CD-10 | Proposes the critical-care template | NTE-009 | ⚠️ Not built |
| CD-11 | Addendum; Signed or Addendum; co-sign shown per note | NTE-012, NTE-013 | ✅ Co-sign: an APP's note assigned to an attending, Awaiting attestation, then attested and linked (NTE-013); ✅ Addendum: a signed note's dated entries under it, the note reading Addendum (NTE-012) |
| BR-10 | Consent and opt-out per encounter | NTE-015; NTE-OD-03 | ⚠️ Partly |

Design updates: DU-24 partly (the client's five types; statuses draft, signed, written back, failed, Awaiting attestation and Addendum, no Unverified); DU-28 partly (off, consent, listening, paused; no Opted out).

## 3. The rule every documentation surface follows

### CDO-001 — Nothing unreviewed reaches the record

An AI draft, from any surface (the note editor, a video consult, a huddle, a specialist consult), stays a draft until a clinician reviews and signs it; nothing is written to the hospital's record before (Spec §8.6). [patient-details-notes.md](patient-details-notes.md) holds the rule (NTE-007, NTE-011); every surface that drafts follows it. ⚠️ **Discrepancy:** the video consult says "Added to the chart" where Notes says nothing is saved until signed ([video-consult.md](video-consult.md), "8. Open decisions").

## 4. What no PRD owns yet

### CDO-010 — The AI Scribe in an Intercept team huddle

A huddle with a bedside nurse captures and drafts a Huddle note (CAM-008). A huddle between Intercept colleagues about a patient ([care-team.md](care-team.md), CTM-041) has no capture. ⚠️ **Decision needed:** whether it offers the AI Scribe, under the same consent rules (CDO-OD-01).

### CDO-011 — Note types and templates the hospital governs

The spec lets each client manage its note types and templates (Spec §5.4, Template and Lexicon Management §6.19). It would be a setting in Client Administration, which lists it but doesn't design it in this phase ([client-administration.md](client-administration.md), "CLA-090 — One home for the hospital's settings"). ⚠️ **Gap:** until it does, the note types are the product's (NTE-002) and the same at every hospital.

### CDO-012 — Delivery where the hospital takes no write-back

Where a hospital doesn't accept notes back, the spec has the note delivered another way (an import, a PDF). ⚠️ **Constraint:** material shown outside the team doesn't depict screen-operated or overlay fallback paths (Team Brief), so the prototype shows only "Written to {EHR}" or a failure with Retry. What a non-write-back hospital shows is open with the EMR tab (PDE-OD-02) and Patient details (PDP-OD-17).

### CDO-013 — Minutes saved

Scenario 5 counts the documentation minutes AI saved per shift. It's built in the shift handoff's Documentation line ([account-menu.md](account-menu.md), "ACM-031 — Start handoff"); how the minutes are estimated is open (NTE-007). A per-shift or per-clinician view belongs to the Outcomes dashboard ([outcomes-dashboard.md](outcomes-dashboard.md)), a deferred module.

### CDO-014 — Documentation analytics and AI quality

The spec's documentation analytics (note volume, time to sign, template adherence) and the AI Scribe's edit and rejection rates (§8.6) are measured by the platform, not shown on a clinical screen in this phase. ℹ️ Out of scope here; listed so they aren't lost.

## 5. Acceptance criteria

The module's acceptance criteria are its PRDs': [patient-details-notes.md](patient-details-notes.md) "8. Acceptance criteria" (NTE-AC-), [video-consult.md](video-consult.md) and [bedside-camera.md](bedside-camera.md). This PRD adds:

| ID | Criterion | Today |
|---|---|---|
| CDO-AC-01 | An AI draft from any surface (editor, video consult, huddle, specialist consult) is in Notes as a draft and isn't written to the hospital's record until signed (CDO-001) | ⚠️ Partly: the video consult's approved draft doesn't reach Notes on the patient's page |
| CDO-AC-02 | Every requirement CD-01 to CD-11 has its owner listed in §2, and each owner's section exists | ✅ |

## 6. Open decisions

| ID | Question | Who | Recommendation |
|---|---|---|---|
| CDO-OD-01 | 🙋 Whether a huddle between Intercept colleagues offers the AI Scribe | Product, Clinical | Yes, under the hospital's consent profile, as a bedside huddle |
| CDO-OD-02 | 🙋 The `CDO-` prefix (`CD-` is Cowork's) | Team | Keep `CDO-` |

ℹ️ The module's main open decisions are in [patient-details-notes.md](patient-details-notes.md) ("9. Open decisions"): the note types (NTE-OD-01), the workflow (NTE-OD-02), what "encounter" means for consent (NTE-OD-03), AI Scribe or AI Notetaker (NTE-OD-04), routing an APP's note to the attending (NTE-OD-05), which encounter a note files under (NTE-OD-06), critical-care time (NTE-OD-07) and RN notes (NTE-OD-11); and in [video-consult.md](video-consult.md) ("8. Open decisions"): consent by profile, opt-out vs Stop, what the draft is built from.

## 7. Out of scope

| Experience | Where it belongs |
|---|---|
| The note, its types, signing, write-back | [patient-details-notes.md](patient-details-notes.md) |
| The AI Notetaker in a video consult | [video-consult.md](video-consult.md) |
| The specialist's consult note | [specialty-care-access.md](specialty-care-access.md) |
| The shift handoff | [care-coordination.md](care-coordination.md) |
| The discharge handoff to the patient's clinic | [transitions-of-care.md](transitions-of-care.md) |
