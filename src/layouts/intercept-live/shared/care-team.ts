import type { CareTeamPanelGroup, CareTeamPanelMember } from "@/components/overlays/care-team-panel";

import type { AlertDetailBedside } from "../alert-panel/alert-panel";

/** A care team panel group with the hospital its people work at (none: Intercept's team), to address a message. */
type PatientCareTeamGroup = CareTeamPanelGroup & { organization?: string };

/**
 * The care team panel's calls and messages (PRD Care team CTM-021). Two calls, by team: the hospital's team gets a
 * **video consult** (the video icon), a call to the bedside; Intercept's team a **huddle** (the webcam), an internal call
 * between colleagues (CTM-041).
 * - The bedside nurse's Video consult and Message are the page's own Video consult and Messages; opening one that's
 *   already open leaves it open.
 * - Anyone else on the hospital's team: the page's Video consult, ringing them (`onVideoConsultWith`).
 * - Intercept's team: the huddle call (`onHuddleMember`).
 * - Everyone else's Message opens Messages' new message to them about the patient (`onMessageMember`, MSG-025).
 * The page still hears of each (`care-team-video-consult`, `care-team-huddle`, `care-team-message`).
 */
function withCareTeamActions(
	groups: PatientCareTeamGroup[],
	actions: {
		onVideoConsult?: () => void;
		videoConsultOpen?: boolean;
		onVideoConsultWith?: (person: AlertDetailBedside) => void;
		onOpenMessages?: () => void;
		messagesOpen?: boolean;
		onMessageMember?: (member: CareTeamPanelMember, organization?: string) => void;
		onHuddleMember?: (member: CareTeamPanelMember) => void;
	},
): CareTeamPanelGroup[] {
	const { onVideoConsult, videoConsultOpen, onVideoConsultWith, onOpenMessages, messagesOpen, onMessageMember, onHuddleMember } =
		actions;
	return groups.map(({ organization, ...group }) => {
		const intercept = group.kind === "intercept";
		const withActions = (member: CareTeamPanelMember): CareTeamPanelMember => {
			if (!intercept && member.role === "Bedside nurse" && (onVideoConsult || onOpenMessages))
				return {
					...member,
					onVideoCall: onVideoConsult ? () => (videoConsultOpen ? undefined : onVideoConsult()) : member.onVideoCall,
					onMessage: onOpenMessages ? () => (messagesOpen ? undefined : onOpenMessages()) : member.onMessage,
				};
			// The call: a huddle with a colleague, a video consult with the hospital's staff. Reported, then opened.
			const opensCall = intercept ? onHuddleMember : onVideoConsultWith;
			const onVideoCall = opensCall
				? () => {
						member.onVideoCall?.();
						if (intercept) onHuddleMember?.(member);
						else onVideoConsultWith?.(consultCallee(member, organization));
					}
				: member.onVideoCall;
			const onMessage = onMessageMember
				? () => {
						// The page still hears of it (`care-team-message`), then Messages opens.
						member.onMessage?.();
						onMessageMember(member, organization);
					}
				: member.onMessage;
			return { ...member, onVideoCall, onMessage };
		};
		return {
			...group,
			members: group.members.map(withActions),
			shift: group.shift
				? { ...group.shift, upcoming: group.shift.upcoming?.map(withActions) }
				: undefined,
		};
	});
}

/** Someone on the hospital's team as the video consult shows who it calls: where they are is their hospital. */
const consultCallee = (member: CareTeamPanelMember, organization?: string): AlertDetailBedside => ({
	name: member.name,
	role: member.role ?? "",
	initials: member.initials,
	src: member.photo,
	tone: member.tone,
	presence: member.presence ?? "online",
	activity: organization ?? "",
});

export { withCareTeamActions, type PatientCareTeamGroup };
