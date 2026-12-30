/**
 * A shift nobody is on, drawn dashed in every view (DESIGN.md "Open and Unfilled are dashed wherever they show"): an
 * open shift (nobody has it yet) and an unfilled one (it started with nobody booked). Its tone's color moves to a
 * dashed border, with no fill; `border-current` takes the tone's text color, so one class serves every tone.
 *
 * `uncoveredShiftBadgeClassName` goes on a Badge of the status's tone (Marketplace › Requests' table and a request's
 * details, Schedule's shift details); `uncoveredShiftClassName` on a calendar's chip or block, which has no border of its
 * own, over its tone's text color.
 */
const uncoveredShiftBadgeClassName = "border-dashed border-current bg-transparent";

const uncoveredShiftClassName = "border border-dashed border-current bg-transparent";

/** Open's color, brand blue, wherever a shift's status is Open; the dashed border takes it too. */
const openShiftToneClassName = "text-brand";

export { openShiftToneClassName, uncoveredShiftBadgeClassName, uncoveredShiftClassName };
