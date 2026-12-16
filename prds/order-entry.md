---
requirements: [OE-01, OE-02, OE-03, OE-04, OE-05, OE-06, OE-07, OE-08, BR-06, BR-07, BR-11]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 11, 2026
Created by: Julio Caunedo
Last updated: Dec 16, 2026
Latest update: The order write-back setting and the hospital's order-set library link to PRD Client Administration, which owns a hospital's settings (ORE-040).
Recent updates: On Dec 15, the APP's co-signature route was built on both sides (ORE-030), an accepted recommendation became an active order once signed (ORE-014) and an alert's order set showed in the Orders tab before it's decided (ORE-012). Created on Dec 11, 2026.
Scope: The Order Entry module (Spec §5.5, with §8.5) in Intercept Live's Clinical workspace: which PRD owns each order requirement (OE-01 to OE-08), and the parts no PRD owns: placing an order (New order, the catalog, order sets, the basket, signing), the allergy and duplicate checks, the two co-signature routes and the order's lifecycle.
Purpose: Defines placing an order before it's designed, so the Orders tab, recommendations, pathways and the Inbox share one flow and one set of order statuses.
-->

# PRD — Order entry

**Product:** Intercept Live — Virtual Care OS  
**Module:** Order Entry (Spec §5.5), with AI order suggestions (Spec §8.5)  
**Location:** a patient's page: + › **New order** ([patient-details.md](patient-details.md), PDP-014) and the Orders tab; order recommendations wherever they show (the Orders tab, the alert's pathway, the Care plan, the Inbox)  
**Audience:** Intensivists and APPs place and sign orders; Critical Care RNs read them  
**Description:** How an Intercept clinician orders for a patient at a hospital they cover: finding the order, checking it, signing it, and seeing it reach the hospital's record.  
**Source:** built: `src/layouts/intercept-live/patient-details/sections/orders-section.tsx` (active orders, recommendations, suggested order sets, co-signature), `src/layouts/intercept-live/patient-details/order-decisions.ts` (what was decided on each recommendation, and the order it became), `src/layouts/intercept-live/inbox/order-inbox-items.ts` (suggested orders and orders to co-sign in the Inbox), `src/layouts/intercept-live/alert-panel/care-pathway.tsx` (pathway order sets), `src/layouts/intercept-live/sample-data/use-sample-live-feed.ts` (accepted pathway orders joining the active list). Not built: New order, the basket, signing outside a pathway, the allergy check, the lifecycle  
**Figma:** none for New order  
**Status:** Partly built: viewing orders, deciding recommendations and co-signing an APP's are built (PRD Orders); placing an order is not designed  
**Last updated:** December 16, 2026

---

## 1. Overview

Today the Intercept clinician recommends; the hospital orders. The spec moves part of that into Intercept Live: where a hospital allows it, the clinician places the order here and it's written to the hospital's EHR (Spec §5.5, OE-04, OE-06). Where it doesn't, the order goes as a recommendation for the hospital's team to enter.

What's built covers the order's life after it exists: the active list, AI and protocol recommendations with Accept, Modify and Decline, pathway order sets from an alert, and co-signature by the hospital. What's missing is the start: a clinician deciding to order something and finding it.

ℹ️ Related specs: the active list and recommendations are in [patient-details-orders.md](patient-details-orders.md) ("PDR-060 — Active orders", "PDR-061 — Order recommendations"); pathway order sets in [alert-maximized-modal.md](alert-maximized-modal.md) (AMM-014, AMM-015, AMM-020); drips in [patient-details-medications.md](patient-details-medications.md); a specialist's recommended orders in [specialty-care-access.md](specialty-care-access.md) (SCA-052); suggested orders in the Inbox in [inbox.md](inbox.md) (INB-023).

### 1.1 Source documents

1. System Specification §5.5 Order Entry (order placement and tracking; order-set library; formulary and pharmacy postures; order audit trail; Integrated and Overlay modes) and §8.5 (AI order suggestions; hospital protocols take precedence).
2. Requirements specification snapshot: OE-01 to OE-08; BR-06 (nothing ordered without a clinician), BR-07 (suggestion outcomes), BR-11 (APP orders co-signed); §4 roles; §8.1 the order's statuses; §9 write-back per EHR.
3. Design update spec: DU-23 (suggested order sets with source and evidence; accept, modify, decline; the co-sign route; write-back per hospital), DU-33.
4. Demo Use Cases Scenario 1 step 4 ("the order set is sent for local co-signature"), Scenario 4 step 3 (rate changes signed from a phone, a mock).

## 2. Where each requirement lives

| ID | Requirement, in short | Owned by | Today |
|---|---|---|---|
| OE-01 | Active orders from the EHR | [patient-details-orders.md](patient-details-orders.md) "PDR-060 — Active orders"; [patient-details-overview.md](patient-details-overview.md) | ✅ Built |
| OE-02 | Search a catalog; order sets in the patient's context | This PRD, ORE-011, ORE-012; pathways AMM-014, AMM-020 | ⚠️ Order sets only through an alert's pathway, listed in the Orders tab while undecided; no search |
| OE-03 | AI suggestions with evidence and source; accept, modify, decline with a reason | [patient-details-orders.md](patient-details-orders.md) "PDR-061 — Order recommendations"; AMM-014, AMM-015; CPL-028; SCA-052; INB-023 | ✅ Built in the Orders tab and the Inbox, one record in both; ⚠️ the Inbox has no Modify (INB-023), the Care plan's aren't built (CPL-028) |
| OE-04 | A basket with dose, route, frequency; sign; written to the EHR; the active list updates | This PRD, ORE-013, ORE-014 | ⚠️ No basket; an accepted recommendation's or pathway's orders join the active list once signed |
| OE-05 | Allergy check on sign | This PRD, ORE-020 | ⚠️ Not built |
| OE-06 | Write-back per hospital; where it's off, the order goes another way | PDR-061 (its Constraint); PDR-OD-03; this PRD, ORE-040 | ⚠️ Partly: every sample hospital takes orders back |
| OE-07 | An APP's supervised orders go to the intensivist to co-sign | [patient-details-orders.md](patient-details-orders.md) "PDR-062 — Scope of practice"; this PRD, ORE-030 | ✅ Built for recommendations, both sides |
| OE-08 | The order's lifecycle: new, modified, discontinued, PRN to scheduled, past due, not given | This PRD, ORE-050; PDR-171 (acting on an active order) | ⚠️ Not built |

## 3. The rule every order follows

### ORE-001 — A clinician orders; nothing orders itself

No order is placed without a clinician signing it (BR-06). An AI suggestion, a protocol, a pathway or a specialist's recommendation proposes; a clinician accepts, modifies or declines it ([patient-details-orders.md](patient-details-orders.md), "PDR-061 — Order recommendations"). The hospital's protocols take precedence over Intercept's (Spec §8.5).

## 4. Placing an order (OE-02, OE-04)

### ORE-010 — Starting

**New order** in the patient page's + menu opens the order panel beside the page, with the patient in context ([patient-details.md](patient-details.md), PDP-014). ⚠️ **Assumption:** a panel beside the page, like Request specialist, so the clinician keeps the patient's values in view while ordering.

### ORE-011 — Finding an order

A search over the hospital's orderable catalog (synthetic in the prototype): medications, labs, imaging, nursing orders, respiratory settings. Typing "furo" finds "Furosemide injection". Results say what they are ("Medication · IV"), and orders the patient already has show it ("Active: 80 mg IV every 12 h").

### ORE-012 — Order sets in the patient's context

Above the search, the order sets that fit the patient: the hospital's protocols first, then Intercept's reference protocols, each naming its source ("Sidney electrolyte replacement protocol", "Reference protocol, CHF exacerbation (configurable per hospital)"). Picking one adds its orders to the basket, each editable or removable. A pathway started from an alert is the same order set ([alert-maximized-modal.md](alert-maximized-modal.md), AMM-014); while it's undecided it's listed in the Orders tab, with **Review pathway** ([patient-details-orders.md](patient-details-orders.md), "Care pathways from an alert").

### ORE-013 — The basket

Each order in the basket shows what the order needs, by kind: a medication its dose, route and frequency (and rate for an infusion, with its titration goal); a lab its timing; a nursing order its instructions. A required field left empty says so before signing. The clinician can remove any order, and the basket stays until signed or discarded (Discard asks first: "Discard 3 orders?").

### ORE-014 — Signing

**Sign orders** runs the checks (ORE-020, ORE-021), then sends each order the way the hospital takes it (ORE-040) and its co-signature route (ORE-030). The panel closes and says what happened: "3 orders sent to Meditech". Each order joins the Orders tab's active list once the hospital's record shows it, with its status (ORE-050).

✅ **Resolved:** an accepted recommendation follows the same end: sent to the hospital's physician by name, signed, then in the active list ([patient-details-orders.md](patient-details-orders.md), "Accepting, modifying and declining").

## 5. Checks before signing

### ORE-020 — Allergy (OE-05)

An order that matches an allergy on record stops at signing: "Allergy: penicillin (on record). Piperacillin-tazobactam is a penicillin." with **Remove order** and **Sign anyway**, which asks for a reason. Example: Sarah Miller's record lists a penicillin allergy, which is why her antibiotic is aztreonam.

### ORE-021 — Duplicates

An order for a drug or test the patient already has active says so before signing: "Already active: Furosemide 80 mg IV every 12 h", with **Replace the active order**, **Keep both** and **Remove**. Replacing discontinues the active one in the same signing (PDR-OD-04).

✅ **Resolved:** the sample data no longer suggests what's already active. The Inbox's two duplicates (vasopressin for Sarah Miller, furosemide for Margaret Hayes) are now recommendations those patients' Orders tabs hold: Sarah Miller's repeat lactate and Karen Bennett's magnesium. Sarah Miller's sepsis pathway lists what's left of the bundle, not the cultures and antibiotics she already had.

ℹ️ Drug interactions, renal dosing and pharmacy review are the hospital pharmacy's (Spec §5.5 formulary and pharmacy postures). The renal dose review in the sepsis bundle is a protocol check, not this one.

## 6. Co-signature (OE-07, BR-11)

### ORE-030 — Two routes

An order may need a second signature, for one of two reasons, and the order says which and who:

| Route | When | Says |
|---|---|---|
| **Supervising intensivist** | An Intercept APP's order outside their scope (OE-07, BR-11) | "Needs co-signature by Joanna Smith"; **Accept and route** ([patient-details-orders.md](patient-details-orders.md), "PDR-062 — Scope of practice") |
| **The hospital's signer** | A hospital where Intercept's orders need local sign-off (Scenario 1) | "Sent to Tom Weller for signature", then "Signed in Meditech by Tom Weller" |

Until it's co-signed, an order is **Awaiting co-signature**, not active.

✅ **Resolved:** the supervising intensivist co-signs from two places: the order waits first in the patient's Orders tab, with its evidence, and it's an item of its own in their Inbox, **To co-sign**, whose **Review** opens it there. They **Co-sign** it or **Decline** it with a reason. It's never co-signed from the Inbox row, or with Mark done, because it's read first. An APP's order takes both routes, in order: the supervising intensivist, then the hospital's signer. The intensivist's co-signature doesn't replace the hospital's.

⚠️ **Risk:** in the sample data, several hospital signers are APPs (Jenna Collins, NP; Derek Lawson, PA-C) co-signing the Intercept intensivist's orders, the opposite of the usual supervision direction. Who may sign locally needs the clinical lead (ORE-OD-04).

## 7. Write-back (OE-06)

### ORE-040 — Per hospital

Each hospital's setting ([client-administration.md](client-administration.md), "CLA-041 — Write-back") decides whether Intercept's signed orders are written to its EHR. Where they are, the order goes to the EHR and its status comes back. Where they aren't, the order goes to the hospital's team as a recommendation to enter, and the panel's sign button says so: **Send to the hospital team**.

⚠️ **Constraint:** material shown outside the team doesn't depict screen-operated or overlay fallback paths (Team Brief; PDR-061's Constraint). What a non-write-back hospital's order says is open (PDR-OD-03, DU-23's "Complete in hospital EHR").

⚠️ **Gap:** every sample hospital takes orders back, so the non-write-back path has no example yet.

## 8. The order's lifecycle (OE-08)

### ORE-050 — Statuses

One set of words for an order, wherever it shows: **Proposed** (a recommendation not yet decided), **Awaiting co-signature**, **Active**, **Modified**, **Discontinued**, **Completed**, **Past due** (a scheduled dose not given on time), **Not given** (with the reason the hospital charted). A PRN order made scheduled reads as Modified. The status comes from the hospital's record (Requirements §8.1).

Today the active list shows the EHR's own words (Active, Collected, Scheduled, Pending), and recommendations use taken, declined and elapsed where the data contract says accepted, modified, declined and elapsed (DU-33). ⚠️ **Decision needed:** whether the active list maps each EHR's words to this set, or shows them as the EHR does (ORE-OD-03).

Acting on an active order (Discontinue, Modify) is [patient-details-orders.md](patient-details-orders.md)'s "PDR-171 — Acting on an active order".

## 9. Who can do what

| Capability | Intensivist | APP | Critical Care RN |
|---|---|---|---|
| See orders and recommendations | ✓ | ✓ | ✓ (recommendations: PDR-OD-01) |
| Place and sign an order | ✓ | ✓, supervised orders routed (ORE-030) | — |
| Co-sign an APP's order | ✓ | — | — |
| Accept, modify or decline a recommendation | ✓ | ✓, routed when supervised | — |

## 10. States

| State | What shows |
|---|---|
| Empty basket | "Search orders or pick an order set" |
| No results | "No orders match "{text}"" |
| A check stops signing | The allergy or duplicate message, with its choices |
| Sent | "{n} orders sent to {EHR}" |
| Awaiting co-signature | "Waiting for {intensivist} to co-sign" on an APP's order; "Sent to {name} for signature" once it's with the hospital |
| Write-back failed | The order stays in the panel: "{EHR} didn't accept this order. Try again." with **Try again**; it's in the Inbox as Write-back failed ([inbox.md](inbox.md)) |

## 11. Accessibility

- The search is a combobox: arrows move through results, Enter adds one to the basket, and the basket's count is announced ("3 orders").
- A check that stops signing moves focus to its message; its choices are buttons with full names ("Remove piperacillin-tazobactam").
- A required field left empty is named in the message and gets focus first.

## 12. Acceptance criteria

| ID | Criterion | Today |
|---|---|---|
| ORE-AC-01 | + › New order opens the order panel beside the patient's page; typing "furo" lists Furosemide injection and shows the patient's active furosemide (ORE-010, ORE-011) | ⚠️ Not built |
| ORE-AC-02 | Picking an order set adds each of its orders to the basket, named with its source, each removable (ORE-012) | ⚠️ Partly: pathways from an alert |
| ORE-AC-03 | Sign orders with a required field empty names the field and doesn't sign (ORE-013) | ⚠️ Not built |
| ORE-AC-04 | An order matching an allergy on record stops at signing with Remove order and Sign anyway, which asks for a reason (ORE-020) | ⚠️ Not built |
| ORE-AC-05 | A duplicate of an active order offers Replace, Keep both or Remove; Replace discontinues the active one (ORE-021) | ⚠️ Not built |
| ORE-AC-06 | An APP's supervised order reads "Needs co-signature by Joanna Smith" and isn't active until co-signed (ORE-030) | ✅ Passes for a recommendation |
| ORE-AC-07 | At a hospital needing local sign-off, the order reads "Sent to {name} for signature", then "Signed in {EHR} by {name}", then joins the active list (ORE-030) | ✅ Passes for a pathway's orders and a recommendation |
| ORE-AC-08 | Signed orders show "{n} orders sent to {EHR}" and join the Orders tab's active list (ORE-014) | ⚠️ Accepted recommendations and pathways only, without the message |
| ORE-AC-09 | A Critical Care RN has no New order and no Sign (§9) | ⚠️ Not built |
| ORE-AC-10 | An APP's order is in the supervising intensivist's Inbox as To co-sign; Review opens it in Orders, and once co-signed or declined it's in Done (ORE-030) | ✅ Passes |

## 13. Open decisions

| ID | Question | Who | Recommendation |
|---|---|---|---|
| ORE-OD-01 | 🙋 Whether Intercept places orders at all in this phase, or only recommends (Spec §5.5 scopes Order Entry to "read-only order visibility, recommendation surfaces" in places) | Intercept | Design New order for hospitals that allow write-back; recommend elsewhere |
| ORE-OD-02 | 🙋 Where New order opens: a panel beside the page, or the Orders tab | Design | A panel (ORE-010) |
| ORE-OD-03 | 🙋 Map each EHR's order words to one set, or show them as the EHR does | Product, Clinical | Map them (ORE-050), the EHR's word in a tooltip |
| ORE-OD-04 | 🙋 Who may co-sign Intercept's orders locally (a hospital APP?) | Clinical lead | — |
| ORE-OD-05 | 🙋 Whether Sign anyway past an allergy needs the attending, or the clinician's reason is enough | Clinical | The reason, recorded on the order |
| ORE-OD-06 | 🙋 The `ORE-` prefix (`OE-` is Cowork's) | Team | Keep `ORE-` |

ℹ️ Open elsewhere, not repeated here: whether the RN sees recommendations (PDR-OD-01), when a recommendation elapses (PDR-OD-02), what a non-write-back hospital's order says (PDR-OD-03), whether a replaced order is discontinued (PDR-OD-04), which actions write back per tenant and mode (PDP-OD-17), the pathway's open decisions ([alert-maximized-modal.md](alert-maximized-modal.md), "9. Open decisions"), Modify and bulk in the Inbox (INB-023, INB-OD-06).

## 14. Out of scope

| Experience | Where it belongs |
|---|---|
| Verbal and telephone orders | No source asks for them; Scenario 4's phone sign-off is a mock (the DKA protocol) |
| The order-set library and its management per hospital | [client-administration.md](client-administration.md) ("CLA-090 — One home for the hospital's settings"), listed there and not designed in this phase |
| Formulary, pharmacy review, interactions | The hospital's pharmacy (Spec §5.5) |
| Nurse-run standing order sets (electrolytes) | Later (Spec §8.5) |
