import type { Easing, Variants } from "motion/react";

import { motionBlur, motionDistance, motionDuration, motionScale, motionStagger } from "./tokens";
import {
  enterTransition,
  exitTransition,
  overshootSpring,
  settleSpring,
  standardTransition,
  swapEnterTransition,
} from "./transitions";
import { reducedMotionTransition } from "./reduced-motion";

/**
 * Reusable `Variants` for `initial`/`animate`/`exit`. Named after the
 * motion vocabulary — use these before inventing a new variant.
 * Each expects the component to also pass the matching transition (or
 * relies on the one embedded below where the pattern is direction-neutral).
 */

/** Plain opacity fade — no movement. Crossfades, simple mount/unmount. */
const fadeVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: standardTransition },
  exit: { opacity: 0, transition: exitTransition },
};

/**
 * A quick opacity fade in on `motionDuration.normal` (300ms) and out on `exitTransition` (160ms), no movement: small
 * surfaces that open on a click, e.g. Popover (Nov 10, 2026, user's calls: a fast fade in and out, then 300ms, then on
 * opening only; Dec 1, 2026, user's call: on closing too). The exit only plays inside `AnimatePresence`. The same under
 * reduced motion, which keeps fades.
 */
const quickFadeVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { ...enterTransition, duration: motionDuration.normal } },
  exit: { opacity: 0, transition: exitTransition },
};

/** Which side of its trigger a floating surface opens on, as Radix names it. */
type PopoverSide = "top" | "right" | "bottom" | "left";

/** The Popover pattern's offset: `motionDistance.hover` (3px) back toward the trigger. */
const popoverOffset = (side: PopoverSide = "bottom") => {
  const distance = motionDistance.hover;
  if (side === "top") return { x: 0, y: distance };
  if (side === "left") return { x: distance, y: 0 };
  if (side === "right") return { x: -distance, y: 0 };
  return { x: 0, y: -distance };
};

/**
 * The Popover pattern (Dec 3, 2026, user's call: "something subtle, slide down and up"): a small surface that opens on
 * a click fades in while sliding 3px away from its trigger (down, under it) on `motionDuration.normal` (300ms), and
 * fades out sliding back toward it (up) on `exitTransition` (160ms). Pass the side it opens on as `custom` (the
 * motion element's and `AnimatePresence`'s). Under reduced motion use `quickFadeVariants` (the fade alone).
 */
const popoverVariants: Variants = {
  initial: (side?: PopoverSide) => ({ opacity: 0, ...popoverOffset(side) }),
  animate: { opacity: 1, x: 0, y: 0, transition: { ...enterTransition, duration: motionDuration.normal } },
  exit: (side?: PopoverSide) => ({ opacity: 0, ...popoverOffset(side), transition: exitTransition }),
};

/** Content appearing in context: fade + small upward move (Reveal). */
const revealVariants: Variants = {
  initial: { opacity: 0, y: motionDistance.subtle },
  animate: { opacity: 1, y: 0, transition: enterTransition },
  exit: { opacity: 0, y: motionDistance.subtle, transition: exitTransition },
};

/**
 * An existing region opening/closing in place, from its top edge like an accordion (Expand):
 * height 0 → auto with a fade. The caller clips the element only while it animates
 * (`overflow: hidden` from `onAnimationStart` to `onAnimationComplete`), so focus rings and
 * shadows aren't cut once open: spread `useExpandClip()` onto it.
 */
const expandVariants: Variants = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1, transition: standardTransition },
  // Documented exception to "exit shorter than enter": an ease-in height collapse ends at full
  // speed and reads as a hard stop, so the height closes on the same decelerating curve as the
  // open, while the content fades out on the (quicker) exit timing and is gone before it settles.
  exit: {
    height: 0,
    opacity: 0,
    transition: { ...standardTransition, opacity: exitTransition },
  },
};

/** Content being removed/closed: shorter than its entrance (Dismiss). */
const dismissVariants: Variants = {
  initial: { opacity: 1, y: 0 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: motionDistance.hover, transition: exitTransition },
};

/**
 * A table/list row removed from its data: the
 * row fades out on the exit timing (Dismiss), then the rows below glide up into its space. Opacity
 * only — no `y` nudge, which would push a `<tr>` over the next row's border. `initial` equals
 * `animate`, so rows added by a routine data update just appear (no replayed entrance).
 *
 * Wiring (each piece is load-bearing):
 * - `<AnimatePresence initial={false}>` around the rows, in the default `"sync"` mode — never
 *   `"popLayout"`, which pulls the exiting element out with `position: absolute`; a `<tr>` loses
 *   its table layout that way and its cells collapse.
 * - Each row: `layout="position"` + `transition={{ layout: resolve(layoutSpring) }}`
 *   (`useMotionPreference`), so under reduced motion the gap closes at once and only the fade
 *   remains as feedback. Stable unique `key`s (the record id, never the index).
 */
const rowRemoveVariants: Variants = {
  initial: { opacity: 1 },
  animate: { opacity: 1 },
  exit: { opacity: 0, transition: exitTransition },
};

/**
 * Overlay/scrim backdrop for dialogs and overlays (fade only — the dialog
 * surface itself should use `panelVariants` or a Motion `layout` animation).
 */
const overlayVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: standardTransition },
  exit: { opacity: 0, transition: exitTransition },
};

/**
 * Drawer/panel surface sliding in from an edge. Callers should set the
 * appropriate axis before spreading — this default assumes a right-edge
 * panel (matching most drawer usage); pass a custom `initial`/`exit` `x`/`y`
 * for other edges rather than forking this variant.
 */
const panelVariants: Variants = {
  initial: { opacity: 0, x: motionDistance.medium },
  animate: { opacity: 1, x: 0, transition: standardTransition },
  exit: { opacity: 0, x: motionDistance.medium, transition: exitTransition },
};

/**
 * Directional screen/section transition (Glide) — match the
 * direction of navigation: pass `custom={1}` to slide in from the right
 * (the "forward"/push case, e.g. navigating into a sub-page) or
 * `custom={-1}` to slide in from the left ("back"/pop, e.g. returning to a
 * parent screen). The outgoing screen continues in the *same* direction
 * the incoming screen is heading, so the pair reads as one continuous
 * strip sliding through rather than converging on the same side.
 *
 * Unlike `glidePattern` (a gesture-prop bundle with no transition of its
 * own), this is `Variants`-shaped for `AnimatePresence` mount/unmount and
 * uses `enterTransition`/`exitTransition` like the rest of this file. Each
 * key is a function of Motion's `custom` prop (not a `direction` argument
 * called ahead of time) — this matters for `AnimatePresence`: an exiting
 * element's `custom` is snapshotted at the moment it's removed, so its
 * `exit` animation stays correct even if the direction state driving new
 * renders has already changed by the time the exit plays out. Usage:
 * `<motion.div custom={direction} variants={slideVariants} ... />`.
 */
const slideVariants: Variants = {
  initial: (direction: 1 | -1 = 1) => ({
    opacity: 0,
    x: direction * motionDistance.medium,
  }),
  animate: { opacity: 1, x: 0, transition: enterTransition },
  exit: (direction: 1 | -1 = 1) => ({
    opacity: 0,
    x: -direction * motionDistance.medium,
    transition: exitTransition,
  }),
};

/**
 * Stagger container for the Flow pattern — small groups of related items
 * entering together. Apply to the parent; children should use
 * `revealVariants` (or similar) and inherit timing via variant propagation.
 */
const staggerContainerVariants: Variants = {
  initial: {},
  animate: {
    transition: {
      staggerChildren: motionStagger.fast,
      delayChildren: 0,
    },
  },
};

/**
 * Swap: two small elements stacked in place, one handing off to the other (e.g. a logo mark and
 * an expand icon on hover). Animate the one leaving to `hidden` and the one
 * arriving to `shown`: the leaving one dissolves quickly (`exitTransition`) while the arriving one
 * fades in and grows from `motionScale.swapIn` (`swapEnterTransition`).
 * - `iconSwapReducedVariants` — the same states under reduced motion: an instant switch, no fade or
 *   scale. The variants carry their own transitions (which win over a component's `transition`
 *   prop), so reduced motion needs its own variants rather than a `resolve()` override.
 */
const iconSwapVariants: Variants = {
  shown: { opacity: 1, scale: 1, transition: swapEnterTransition },
  hidden: { opacity: 0, scale: motionScale.swapIn, transition: exitTransition },
};

const iconSwapReducedVariants: Variants = {
  shown: { opacity: 1, scale: 1, transition: reducedMotionTransition },
  hidden: { opacity: 0, scale: 1, transition: reducedMotionTransition },
};

/**
 * Pending: something is working on the element's behalf (e.g. AI generating text). A looping
 * pulse — `animate="pending"` while busy, `"idle"` otherwise; returning to idle eases back to rest.
 * An opacity pulse, like a loading skeleton. Three variants:
 * - `pendingIconVariants` — the small control that started the work: scale + fade.
 * - `pendingIconReducedVariants` — the same control under reduced motion: fade only, no scale.
 * - `pendingSurfaceVariants` — the content being worked on (a field, a card): fade only.
 */
const pendingLoop = { duration: motionDuration.pendingLoop, repeat: Infinity, ease: "easeInOut" } as const;

const pendingIconVariants: Variants = {
  idle: { scale: 1, opacity: 1, transition: standardTransition },
  pending: { scale: [1, motionScale.pendingIcon, 1], opacity: [1, 0.35, 1], transition: pendingLoop },
};

const pendingIconReducedVariants: Variants = {
  idle: { opacity: 1, transition: standardTransition },
  pending: { opacity: [1, 0.35, 1], transition: pendingLoop },
};

const pendingSurfaceVariants: Variants = {
  idle: { opacity: 1, transition: standardTransition },
  pending: { opacity: [1, 0.5, 1], transition: pendingLoop },
};

/**
 * Live: a status that is ongoing right now (e.g. a connection that's up). A slow loop on a small dot, for as long as
 * the status holds. Put both on `animate="live"`:
 * - `liveDotVariants` — the dot grows from `motionScale.liveDotMin` to full size, holds there a moment, and shrinks
 *   back, easing in and out of each turn like a breath (`liveBeatTimes`).
 * - `liveHaloVariants` — a blurred copy of the dot's ring fades in as the dot grows, holds with it, then spreads out from
 *   it, softening and fading, as the dot shrinks. It leaves fast and slows as it spreads, like a ripple. The two read as
 *   one beat.
 * Under reduced motion, render the dot still and leave the halo out: a continuous loop is nonessential motion.
 */
const liveLoop = { duration: motionDuration.liveLoop, repeat: Infinity } as const;

// Growing over 30% of the beat, held at full size for 40%, shrinking over 30% (300 / 400 / 300ms at 1s; Oct 31, 2026,
// user's call: a pause at full size, then twice as long). It turns at its smallest without stopping, so the loop keeps
// breathing.
const liveBeatTimes = [0, 0.3, 0.7, 1];
const liveBeatEase: Easing[] = ["easeInOut", "linear", "easeInOut"];


const liveDotVariants: Variants = {
  live: {
    scale: [motionScale.liveDotMin, 1, 1, motionScale.liveDotMin],
    // Each move eases in and out: the dot slows into full size and into its smallest, never turning at full speed.
    transition: { ...liveLoop, times: liveBeatTimes, ease: liveBeatEase },
  },
};

/**
 * The dot's glow color: a copy of the dot in the halo's color, over it, that breathes with it and fades in as the dot
 * reaches full size, when the halo glows, and out as it shrinks, so the dot itself lights up with the glow (Oct 31, 2026,
 * user's call; the dot had a fixed ring in that color before). Under reduced motion, leave it out.
 */
const liveGlowVariants: Variants = {
  live: {
    scale: [motionScale.liveDotMin, 1, 1, motionScale.liveDotMin],
    opacity: [0, 1, 1, 0],
    transition: { ...liveLoop, times: liveBeatTimes, ease: liveBeatEase },
  },
};

/**
 * Listening: a control taking input right now (ChatComposer's microphone while it dictates), on the Live beat. A darker
 * fill over the control's own breathes in and out (`listening`), so it reads as active at a glance; `idle` takes it away.
 * Under reduced motion, leave it at `idle`: the control's color already says it.
 */
const listeningFillVariants: Variants = {
  idle: { opacity: 0, transition: standardTransition },
  listening: {
    opacity: [0, 1, 1, 0],
    transition: { ...liveLoop, times: liveBeatTimes, ease: liveBeatEase },
  },
};

const liveHaloVariants: Variants = {
  live: {
    scale: [1, 1, 1, motionScale.liveHalo],
    opacity: [0, 0.9, 0.9, 0],
    filter: [
      `blur(${motionBlur.liveHaloStart}px)`,
      `blur(${motionBlur.liveHaloStart}px)`,
      `blur(${motionBlur.liveHaloStart}px)`,
      `blur(${motionBlur.liveHaloEnd}px)`,
    ],
    // Fades in with the dot, glows while it holds, then spreads fast and slows as it fades.
    transition: { ...liveLoop, times: liveBeatTimes, ease: ["easeInOut", "linear", "easeOut"] },
  },
};

/**
 * Urgency: draws the eye to something that needs attention until it's addressed, e.g. a card with an active alert.
 * A 2px colored ring over the element's 1px border fades in on a spring that settles without overshooting
 * (`settleSpring`), so the border reads as going from 1px to 2px in its color. Only opacity moves: animating the
 * width would step a whole pixel at a time and jump. After `motionDuration.urgencyRest` it fades back to `calm`
 * (`standardTransition`) and pulses again. Drive `animate` with
 * `useUrgencyPhase(active)`: one shared clock, so every element pulses at the same time. It stops at `urgent` once the
 * cause is addressed (e.g. the alert is acknowledged). Use `initial={false}`; under reduced motion pass
 * `active: false`, so the ring sits at `urgent` and never pulses.
 */
const urgencyRingVariants: Variants = {
  calm: { opacity: 0, transition: standardTransition },
  urgent: { opacity: 1, transition: settleSpring },
};

/**
 * Arrive: something that has to be noticed coming in, e.g. an incoming alert toast. It rises from `medium` below and a
 * touch small, overshoots its place on `overshootSpring` and settles; the opacity simply fades in. Arrivals only, never a
 * change in place. Under reduced motion use `fadeVariants`.
 */
const arriveVariants: Variants = {
  initial: { opacity: 0, y: motionDistance.medium, scale: motionScale.popIn },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { ...overshootSpring, opacity: { duration: motionDuration.fast } },
  },
};

/**
 * Unread pattern (Nov 5, 2026, user's call: the Messages count "flash every 2 seconds"): an unread count flashes once
 * every `motionDuration.unreadLoop` — it dims to half and swells to `motionScale.unreadFlash` over the first 10% of the
 * cycle (200ms), comes back over the next 10%, and rests for the remaining 1.6s, so it reads as a blink, not a pulse.
 * Opacity and scale only. Animate `flash` while there's something unread; `rest` (or nothing) under reduced motion:
 * the count shows still.
 */
const unreadFlashVariants: Variants = {
  rest: { opacity: 1, scale: 1 },
  flash: {
    opacity: [1, 0.5, 1, 1],
    scale: [1, motionScale.unreadFlash, 1, 1],
    transition: {
      duration: motionDuration.unreadLoop,
      repeat: Infinity,
      times: [0, 0.1, 0.2, 1],
      ease: "easeInOut",
    },
  },
};

export {
  unreadFlashVariants,
  fadeVariants,
  quickFadeVariants,
  popoverVariants,
  type PopoverSide,
  rowRemoveVariants,
  revealVariants,
  expandVariants,
  dismissVariants,
  overlayVariants,
  panelVariants,
  slideVariants,
  staggerContainerVariants,
  iconSwapVariants,
  iconSwapReducedVariants,
  pendingIconVariants,
  pendingIconReducedVariants,
  pendingSurfaceVariants,
  liveDotVariants,
  liveHaloVariants,
  liveGlowVariants,
  listeningFillVariants,
  urgencyRingVariants,
  arriveVariants,
};
