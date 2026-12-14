---
requirements: [CC-02, CC-05]
status: proposed — confirm with Intercept
---

<!--
Created: Dec 03, 2026
Created by: Julio Caunedo
Last updated: Dec 14, 2026
Latest update: CTM-020 links to the new PRD Clinical communication for what a person's presence changes in a conversation (a message to someone away or offline still goes, and says so). Why: the communication model has its own PRD.
Recent updates: On Dec 10, 2026, the panel on a patient's page gained a full-width "Request specialist" button (CTM-022). On Dec 3, each person's buttons got a tooltip (CTM-021), a huddle started on a patient's page became about that patient (CTM-041), and the calls split by team: a video consult with the hospital's team, a huddle with Intercept's.
Scope: The care team panel (UCL `CareTeamPanel`) a patient's care team opens, and each person in it (UCL `CareTeamMember`): the hospital's team and Intercept's team, presence, the call (a video consult with the hospital's team, a huddle with Intercept's) and message, the next shift. Intercept Live, Clinical workspace.
Purpose: Records who the panel lists and how, what each person's presence changes, and what's still open, so the panel can be built and wired without Figma.
-->

# PRD — Care team

**Product:** Intercept Live — Virtual Care OS  
**Module:** Care Coordination, Communication & Telepresence (Spec §5.3), with Presence and Status (§6.12)  
**Location:** a popover from the patient's care team in the app header on a patient's page (AppHeader `patient`, its care team avatars), and, on every other page, from the team on shift in the app header (AppHeader `default`; the Intercept team alone, CTM-040)  
**Audience:** Intensivists, APPs and Critical Care RNs  
**Description:** Who is looking after this patient right now, at the hospital and at Intercept, and a one-click way to reach each of them.  
**Source:** `src/components/overlays/care-team-panel/care-team-panel.tsx`, `src/components/data-display/care-team-member/care-team-member.tsx`, `src/components/navigation/app-header/app-header.tsx` (`careTeamPanel`, both variants), `src/layouts/intercept-live/patient-details/patient-details.tsx` (`careTeamGroups`), `src/layouts/intercept-live/shared/care-team.ts` (`withCareTeamActions`), `src/layouts/intercept-live/intercept-live.tsx` (`teamOnShiftGroups`)  
**Figma:** intercept.ds "care-team-panel" (1784:11143), "care-team-member" (1784:8383)  
**Status:** Designed in intercept.ds (the patient variant); built in UCL and opened from Intercept Live's patient page and its default header. ⚠️ **Gap:** a huddle with anyone but the bedside nurse is only reported to the app (CTM-021).  
**Last updated:** December 14, 2026

---

## 1. Overview

A patient is looked after by two teams at once: the hospital's (the bedside nurse, the family physician on call, the respiratory therapist) and Intercept's (the intensivist, the APP, the Critical Care RN). The clinician at the hub needs to know who those people are on this shift, whether they can be reached now, and to reach them without leaving the patient.

The care team panel answers that in one place: one group per team, each person with their role and presence, a call button (a video consult or a huddle, by team) and a message button, and who comes on at the next shift change.

ℹ️ The panel holds no state of its own beyond the next shift's open or closed. The app passes the teams and what each button does; a part with no data or handler doesn't show.

### 1.1 Source documents

| Document | What this PRD takes from it |
|---|---|
| Requirements Specification | CC-05 (presence: available, in camera, busy; visible to the bedside; simulated), CC-02 (a reply routes to the hospital's channel) |
| System Specification | §5.3 (messaging, calls and the bedside camera across hospitals), §6.12 (Presence and Status) |
| intercept.ds | "care-team-panel" and "care-team-member" (Default, Hover, Offline, Away) |
| PRD Patient details | PD-091 "Care team and messages": the patient's threads; this panel is how a thread with one person starts ([patient-details.md](patient-details.md), "PD-091 — Care team and messages") |

## 2. Users and use cases

| User | What they use it for |
|---|---|
| **Intensivist, APP** | Find who's at the bedside before calling or messaging about an alert; see whether the family physician on call is reachable; see who takes over at 7 PM before a handoff. |
| **Critical Care RN** | Message the bedside nurse; check which Intercept colleague is covering the patient. |

## 3. Anatomy

| Part | What it shows |
|---|---|
| Header | "Care team" and Close (×) |
| Description | "Connect with hospital and Intercept clinicians." |
| Hospital group | A map pin, "Hospital team · Sidney Regional", the people on shift, then "View upcoming shift team" (opened: "Current shift ending at 7 PM" and the next shift's people) |
| Rule | Between the groups |
| Intercept group | Intercept's mark, "Intercept team", the people covering the patient |
| Request specialist | On a patient's page, a full-width button under a rule at the bottom of the panel (CTM-022) |
| A person (`CareTeamMember`) | Avatar with a presence dot, name, role and presence word; on the right, the call (video icon for the hospital's team, webcam for Intercept's) and message (a speech bubble with +), or an "Away" or "Offline" badge and message |

## 4. Requirements

### CTM-001 — Opening and closing

- The patient's care team avatars in the app header open the panel below them, aligned to their right edge.
- The header shows the first three avatars, then one "+n" avatar for the rest; the button's name lists everyone.
- The panel sits 2px under the avatars' highlighted pill, its right edge on the pill's; the pill stays highlighted while the panel is open.
- Close (×), Escape or a click outside closes it; focus goes back to the care team avatars.
- Opening it moves focus into the panel (its title is its name); Tab reaches Close, then each person's buttons in order.
- Taller than the space below the header, the panel's body scrolls under its header.

### CTM-010 — Groups

- One group per team, in this order: the hospital's team, then Intercept's team, with a rule between them.
- The hospital's group reads "Hospital team · {hospital}" after a map pin: the hospital the patient is in. Intercept's reads "Intercept team" after Intercept's mark.
- Within a group, people keep the order the app gives (the care team's order on the record: the bedside nurse first).
- The signed-in clinician isn't listed: they don't call or message themselves. That's why the Intercept team can show two people while the header's avatars show three.
- A group with no one on shift doesn't show. ⚠️ **Assumption:** an empty group is left out rather than shown with an empty message, since every admitted patient has a bedside nurse. Cheap to change (CTM-OD-04).

### CTM-020 — A person

Each person shows their avatar (photo, else initials in their color), name and role, and their presence:

| Presence | Avatar dot | After the role | On the right |
|---|---|---|---|
| **Online** | Green | "· Online" | Video consult (the hospital's team) or Start huddle (Intercept's team), Message |
| **Away** | Amber | Nothing | An amber "Away" badge, Message |
| **Offline** | Pale gray | Nothing | An "Offline" badge, Message |

- **Away and offline say so once,** on the badge; the role line keeps the role alone ("Family physician on call"), so the word isn't read twice.
- **No call unless online:** a call to someone who's away or offline would only ring out. A message still goes: it waits for them, routed through the hospital's messaging (CC-02). ℹ️ What the message box says meanwhile, and what presence means when a hospital doesn't report it: [clinical-communication.md](clinical-communication.md) (COM-034, COM-040).
- ~~**Away keeps both buttons:** away people can still pick up; the word warns the caller not to expect it.~~ ~~✅ **Resolved:** away looks like offline, with an "Away" badge and Message only, and no dot: an away person shouldn't be called.~~ ✅ **Resolved:** away has an amber dot and an amber "Away" badge (intercept.ds "care-team-member" Away), and Message only: an away person shouldn't be called, but a message waits for them.
- ~~⚠️ **Figma update:** intercept.ds's Away has no Message button; add it back, as Offline has it (CTM-OD-02).~~ ✅ **Resolved:** intercept.ds's Away has the Message button, as Offline.

### CTM-021 — Video consult, huddle and message

- ~~**Video call** (webcam icon) starts a video call with that person; its name reads "Video call Kayla Brandt". For everyone but the bedside nurse it starts a **huddle** with them instead, read "Start huddle with James Turner": the same huddle as the app header's "…" › Huddle team, with that person.~~
- ✅ **Resolved:** the call button depends on the team, because the two calls are different things:
  - **The hospital's team: Video consult** (lucide `video`), read "Video consult with Kayla Brandt". A call to the bedside, about the patient: the page's Video consult panel opens and rings that person. The bedside nurse's is the page's own Video consult; anyone else's (the attending, the respiratory therapist) rings them in the same panel, and the thread stays the bedside nurse's. A call with someone else gives way to it; one with them that's already on stays as it is.
  - **Intercept's team: Huddle** (lucide `webcam`), read "Start huddle with James Turner". An internal call between Intercept colleagues, not a call to the bedside: it opens the huddle call (CTM-041), on a patient's page as off one.
- **Message** (a speech bubble with +) opens a conversation with that person; its name reads "Message Kayla Brandt".
- ✅ **Resolved:** each button has a tooltip saying what it does: "Video consult", "Start huddle" or "Message" (its name for screen readers adds who: "Start huddle with James Turner").
- Each button shows only when the app gives it something to do. With neither, the panel is read only, and an offline person still shows the "Offline" badge.
- A call or Message closes the panel: each opens something else on the page.
- ~~✅ **Resolved:** on Intercept Live's patient page, only the bedside nurse has Video call and Message: Video call opens the page's Video consult, which calls the bedside, and Message opens the page's Messages, the patient's thread with the bedside. One that's already open stays open. The other people have no call or thread in Intercept Live yet, so their rows have no buttons (no dead controls, UX-11).~~ ~~✅ **Resolved:** on Intercept Live's patient page, the bedside nurse's Video call opens the page's Video consult, which calls the bedside, and Message opens the page's Messages, the patient's thread with the bedside; one that's already open stays open. Everyone else (online) has Start huddle and Message, and Message while away or offline: the page tells the app which action and for whom (`care-team-huddle`, `care-team-message`).~~ ✅ **Resolved:** on Intercept Live's patient page, the bedside nurse's Video consult and Message open the page's Video consult and Messages (the patient's thread with the bedside); one that's already open stays open. Everyone else online has their team's call and Message, and Message alone while away or offline. The page tells the app which action and for whom (`care-team-video-consult`, `care-team-huddle`, `care-team-message`), then the call or Messages opens.
- Hovering or focusing a person highlights their row and darkens their buttons; the row itself isn't clickable.
- ✅ **Resolved:** Message on anyone but the bedside nurse opens the Messages page with a new message to them about this patient, ready to write, or their conversation about this patient if there is one (PRD Messages MSG-025); the app still hears of it (`care-team-message`).
- ~~⚠️ **Gap:** in the prototype nothing opens for a huddle with anyone but the bedside nurse; the app receives it.~~ ~~⚠️ **Gap:** on a patient's page, Start huddle with anyone but the bedside nurse still only tells the app (`care-team-huddle`); the huddle call opens from the team on shift's panel only (CTM-041, CTM-OD-08).~~ ✅ **Resolved:** every call opens something: a video consult for the hospital's team, the huddle call for Intercept's.

### CTM-022 — Request specialist

- ✅ **Resolved:** on a patient's page, the panel ends with **Request specialist** (a stethoscope icon), a full-width button pinned under a rule at the bottom, outside the scrolling list. Looking at who's on the case is when a clinician notices nobody covers the specialty they need, so the request starts from there.
- Clicking it closes the panel and opens the specialist request form for this patient, the same form as the app header's + › Request specialist ([specialty-care-access.md](specialty-care-access.md), "3. Where a consult starts").
- It shows only where the patient's hospital is in the specialist network; otherwise the panel has no button.
- The team on shift's panel (CTM-040) has none: there's no patient to request for.
- ℹ️ For developers: `CareTeamPanel`'s `action` (`label`, `icon`, `onSelect`); any page can give the panel one closing button this way.

### CTM-030 — The next shift

- ~~Under the hospital's team, the shift line says when the current shift ends: "Current shift ending at 7 PM".~~ ✅ **Resolved:** under the hospital's team, only "View upcoming shift team" shows. Opened, the shift line comes right under the link, "Current shift ending at 7 PM", then the next shift's people as the same rows (with their presence, usually Offline until they start). The shift end matters once the clinician looks at who takes over.
- The link reads "Hide upcoming shift team" while open. It's a toggle with an expanded state for screen readers.
- Without a next shift, neither the link nor the shift line shows.
- ℹ️ Intercept's team has no shift line in intercept.ds. Its shifts are the clinicians' own (PRD Account menu, ACM-030).

### CTM-040 — Outside a patient

- On every page but a patient's, the team on shift in the app header (the user's Intercept colleagues) opens the same panel with the **Intercept team alone**: no patient, so no hospital team and no shift line.
- Its title is "Team on shift" and its description "Connect with the Intercept clinicians on shift."; the group is "Intercept team" after Intercept's mark. ⚠️ **Assumption:** the title and description; intercept.ds draws only the patient's panel (CTM-OD-07).
- The people are the team on shift as the header shows them, with their role and presence; the signed-in clinician isn't listed.
- Online people have Start huddle and Message; away and offline people Message only (CTM-020). Message opens a new message to them about no patient (PRD Messages MSG-025); ~~Start huddle is reported to the app with who it's for~~ ✅ **Resolved:** Start huddle opens the huddle call with them (CTM-041); the app still hears of it, with who it's for.
- It opens, sits and closes as on a patient's page (CTM-001).
- ⚠️ **Figma update:** draw the team on shift variant of "care-team-panel".

### CTM-041 — Huddle call

A huddle is a video call between Intercept clinicians, as in Slack, Teams or Zoom: internal communication between team members, not a call with the care team at the bedside (that's the video consult, CTM-021). It starts from Start huddle (the webcam) on an Intercept colleague, in the team on shift's panel (CTM-040) or in a patient's care team panel, and lives over whatever page the clinician is on. ~~It starts from Start huddle in the team on shift's panel (CTM-040).~~

| Step | What happens |
|---|---|
| Ringing | The panel closes and a modal opens (from a patient's page too; the patient's page stays under it): "Huddle with James Turner", "Calling…", the colleague's avatar large with "Calling James…", the clinician's own camera small in the corner, and **Cancel**, which ends it. The ringback plays. |
| Live | A few seconds later the colleague picks up (the prototype answers on its own): a chime, "Live · 0:12" counting up, the colleague's tile (their photo blurred behind their avatar) with their name and role on the bottom left. |
| Controls | **Camera** (the clinician's camera on or off; off, the corner picture goes), **Mute**, **Add people**, **Chat**, then **End** (red). A control that's off reverses to a white icon on dark, as in the video consult. |
| Add people | A menu, "Add to huddle": the rest of the team on shift. Online people can be added; away and offline people show their presence and can't be. The one added rings in their own tile, with a Cancel, then joins; the title names everyone ("Huddle with James Turner and Ava Brooks"). With everyone in it: "Everyone on shift is in the huddle". |
| About the patient | ✅ **Resolved:** a huddle started on a patient's page is about that patient. Under the title, their avatar, "About Miller, Sarah" and where they are ("MICU · Bed 11 · Sidney Regional"), which is also the call's description for screen readers; in the mini window, "About Miller, Sarah" under the tile, and the window is named "Huddle with James Turner, about Miller, Sarah". A huddle started off a patient's page has no patient; colleagues added later don't change it, and the first patient sticks. |
| Chat | Opens the 1:1 conversation with that colleague: Messages' new message to them, or their thread if there is one (PRD Messages MSG-025), about the huddle's patient when it has one. With more than one person in the huddle, "Chat with" picks who. The call shrinks to the mini window and stays on. |
| Minimize | The minimize button, Escape or a click outside shrink the call to a **mini window** over the app, bottom left past the sidebar, above the toasts: the colleague's tile with the clinician's camera, "Live · 4:07", then Mute, **Open huddle** and **End huddle**. Open brings the modal back. |
| Start huddle again | With a huddle on, Start huddle on another colleague adds them (it rings) and opens the modal; on someone already in it, it just opens the modal. |
| End | The call closes, with a falling tone; the mini window goes too. |

- Dark in both themes, as the video consult. Only the ringback and the chimes play: no bedside room sound.
- While the modal is open, toasts wait, as under the alert modal; minimized, they show again.
- ⚠️ **Assumption:** the colleague's tile shows their photo blurred behind their avatar, as a call shows someone with their camera off: the prototype has no colleague's camera, and a profile photo stretched to the tile reads as a broken video.
- ⚠️ **Assumption:** the copy ("Huddle with …", "About Miller, Sarah", "Calling James…", "Add to huddle", "Chat with", "Everyone on shift is in the huddle", "Open huddle", "End huddle"). intercept.ds has no huddle call (CTM-OD-09).
- ⚠️ **Figma update:** draw the huddle call: ringing, live with one and two colleagues, Add people, the mini window.

## 5. States

| State | What shows |
|---|---|
| Default | Both groups, the hospital's shift line, every button with a handler |
| Next shift open | The next shift's people under the link; the panel grows, and scrolls past the space available |
| Offline person | Pale dot, role alone, "Offline" badge, Message only |
| Read only | No buttons; badges and presence words stay |
| One team | Only that group, no rule |
| Off a patient's page | "Team on shift", the Intercept team alone (CTM-040) |
| Away person | Amber dot, role alone, amber "Away" badge, Message only |
| Huddle on | The huddle call over the page, or its mini window (CTM-041) |

## 6. Accessibility

- The panel is a dialog named by its title, "Care team"; each group is a section named by its heading; each team is a list of people.
- Presence is never color alone: the dot is decorative, and the word ("Online", "Away") or the "Offline" badge says it.
- Icon buttons carry the action and the person's name ("Message Tom Weller").
- "View upcoming shift team" reports expanded or collapsed.

## 7. Motion

- The panel opens and closes as every popover does (MOTION.md, "Popover"): it fades in sliding slightly down from the avatars, and fades out sliding back up.
- The next shift opens and closes in place (Expand) and its chevron turns; a fade under reduced motion.
- A person's hover fill appears without moving anything.

## 8. Acceptance criteria

| ID | Criterion |
|---|---|
| CTM-AC-01 | Clicking the care team avatars on a patient's page opens "Care team" with "Hospital team · {hospital}", a rule and "Intercept team"; Escape closes it and focus returns to the avatars (CTM-001, CTM-010). |
| CTM-AC-02 | An online person shows a green dot, "{role} · Online", their team's call and Message (CTM-020). |
| CTM-AC-03 | An away person shows an amber dot, the role alone, an amber "Away" badge and Message, and no Video call (CTM-020). |
| CTM-AC-04 | An offline person shows a pale dot, the role alone, an "Offline" badge and Message, and no Video call (CTM-020). |
| CTM-AC-05 | On a patient's page, Message on the bedside nurse ("Message Kelly Ortiz") closes the panel and opens the page's Messages; an online Intercept colleague shows "Start huddle with James Turner" and "Message James Turner"; Message opens Messages with a new message to James about the patient (CTM-021). |
| CTM-AC-12 | On a patient's page, the hospital's team shows the video icon ("Video consult with Grace Holloway") and Intercept's the webcam ("Start huddle with James Turner"). On Robert Thompson's page, "Video consult with Daniel Reyes" (his attending) opens the Video consult panel ringing "Calling Daniel Reyes…"; "Start huddle with James Turner" opens "Huddle with James Turner", described "About Thompson, Robert · …"; minimized, the mini window reads "Huddle with James Turner, about Thompson, Robert". Each is reported first (`care-team-video-consult`, `care-team-huddle`) (CTM-021, CTM-041). |
| CTM-AC-13 | On Margaret Hayes's page, the care team panel ends with "Request specialist"; clicking it closes the panel and opens "Request specialist". The team on shift's panel on Monitoring has no such button (CTM-022). |
| CTM-AC-06 | Closed, the hospital's team ends with "View upcoming shift team" and no shift line; opened, "Current shift ending at 7 PM" and the next shift's people show under it and it reads "Hide upcoming shift team"; clicking it again hides them (CTM-030). |
| CTM-AC-07 | With no handlers, no buttons show and the offline badge stays (CTM-021). |
| CTM-AC-08 | The signed-in clinician (Joanna Smith) isn't in the Intercept team (CTM-010). |
| CTM-AC-09 | On Monitoring, the header's team on shift opens "Team on shift" with only "Intercept team" (CTM-040). |
| CTM-AC-10 | With four or more on the care team, the header shows three avatars and "+n"; the panel opens 2px under them, flush right (CTM-001). |
| CTM-AC-11 | On Monitoring, Start huddle with James Turner in "Team on shift" opens "Huddle with James Turner", ringing ("Calling James…", Cancel), then Live with the time and End. Add people offers Ava Brooks (Maria Ruiz, away, disabled); she rings and joins. Minimize shows the mini window, Open huddle brings the modal back, Chat › James Turner opens Messages' new message to him with the call minimized, and End huddle closes it (CTM-041). |

## 9. Dependencies

| Depends on | For |
|---|---|
| The patient record's care team (`careTeam`: role, name, initials, photo, color, hospital, presence) | The people and their groups |
| Presence and Status (Spec §6.12) | Each person's presence; simulated in the prototype (CC-05) |
| The hospital's schedule | The shift end and the next shift's people |
| Video consult and Messages | Where the bedside nurse's buttons lead (CTM-021); everyone else's, CTM-OD-06 |
| Video calling between clinicians | The huddle call (CTM-041); simulated in the prototype (the colleague answers on their own, no picture of them) |

## 10. Open decisions

| ID | Question | Owner | Notes |
|---|---|---|---|
| CTM-OD-01 | ~~⚠️ **Gap:** opening the panel from the patient page's app header, and where Video call and Message lead~~ ✅ **Resolved:** the care team avatars open it (AppHeader `careTeamPanel`); the bedside nurse's Video call and Message open the page's Video consult and Messages (CTM-021) | Product, Design | The rest is CTM-OD-06 |
| CTM-OD-02 | ~~⚠️ **Figma update:** an Away state in "care-team-member"~~ ✅ **Resolved:** intercept.ds draws Away (amber dot, amber badge, Message) | Design | Matches code (CTM-020) |
| CTM-OD-03 | 🙋 How a person's presence (Online, Away, Offline) relates to the Status a clinician sets for themselves (Available, Busy, Away, In camera, On a call; ACM-020): does Busy read Away? In camera Online? | Product | The prototype's records carry presence directly |
| CTM-OD-04 | 🙋 Whether a team with no one on shift shows as an empty group ("No one on shift") or is left out | Product | Left out (CTM-010) |
| CTM-OD-05 | 🙋 Whether Intercept's team shows its own shift line and next shift | Product | intercept.ds draws none |
| CTM-OD-06 | ~~⚠️ **Gap:** where Start huddle and Message lead for everyone but the bedside nurse~~ ✅ **Resolved:** Message opens New message (MSG-025). ~~⚠️ **Gap:** Start huddle~~ ✅ **Resolved:** the hospital's team's call is a video consult with them, Intercept's a huddle call (CTM-021, CTM-041) | Product | |
| CTM-OD-07 | 🙋 The team on shift panel's title and description ("Team on shift", "Connect with the Intercept clinicians on shift.") | Product, Design | Assumed (CTM-040) |
| CTM-OD-08 | ~~🙋 Whether Start huddle on a patient's care team (hospital clinicians and Intercept colleagues) opens the same huddle call, about the patient~~ ✅ **Resolved:** Intercept colleagues get the huddle call there too; the hospital's team gets a video consult instead (CTM-021) | Product | ~~🙋 Whether a huddle started on a patient's page should carry the patient (a "About Miller, Sarah" line in the call)~~ ✅ **Resolved:** it does (CTM-041, About the patient) |
| CTM-OD-09 | 🙋 The huddle call's copy and look; intercept.ds has none | Product, Design | Assumed (CTM-041) |
