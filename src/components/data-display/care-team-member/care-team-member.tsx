import * as React from "react";
import { MessageCirclePlusIcon, VideoIcon, WebcamIcon } from "lucide-react";

import { Avatar, AvatarBadge, AvatarFallback, AvatarImage, type AvatarFallbackProps } from "@/components/data-display/avatar";
import { Badge } from "@/components/data-display/badge";
import { Button } from "@/components/buttons/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/overlays/tooltip";
import { cn } from "@/lib/utils";

/** Whether the person can be reached now. */
type CareTeamMemberPresence = "online" | "away" | "offline";

/**
 * What the call button starts: a **video consult** with someone on the hospital's team (the bedside, lucide `video`), or a
 * **huddle**, an internal call between Intercept colleagues (lucide `webcam`).
 */
type CareTeamMemberCall = "video-consult" | "huddle";

/** Each call's icon, the words read before the name on its button, and its tooltip. */
const careTeamMemberCalls: Record<CareTeamMemberCall, { icon: typeof VideoIcon; label: string; tooltip: string }> = {
	"video-consult": { icon: VideoIcon, label: "Video consult with", tooltip: "Video consult" },
	huddle: { icon: WebcamIcon, label: "Start huddle with", tooltip: "Start huddle" },
};

/** The word for each presence: after the role while online, on the badge while away or offline. */
const careTeamMemberPresenceLabels: Record<CareTeamMemberPresence, string> = {
	online: "Online",
	away: "Away",
	offline: "Offline",
};

type CareTeamMemberProps = Omit<React.ComponentProps<"div">, "role"> & {
	/** As shown: "Kayla Brandt". */
	name: string;
	/** What they do on this patient's team: "Bedside nurse". " · Online" follows it while they're online. */
	role?: string;
	initials: string;
	photo?: string;
	tone?: AvatarFallbackProps["tone"];
	/**
	 * Whether they can be reached now: `online` (the green dot, " · Online" after the role, the call button), `away`
	 * (the amber dot and an "Away" badge in place of the call button) or `offline` (the pale dot and an "Offline" badge).
	 * @default "online"
	 */
	presence?: CareTeamMemberPresence;
	/** What the call button starts (default `video-consult`): its icon and the words before the name. */
	call?: CareTeamMemberCall;
	/** Starts the call (`call`) with them. The button shows only with it, and only while they're online. */
	onVideoCall?: () => void;
	/** Opens a conversation with them. The button shows only with it, offline included. */
	onMessage?: () => void;
	/**
	 * Read before the name on the call button, in place of the call's: "Video consult with Kayla Brandt", "Start huddle
	 * with James Turner".
	 * @default the call's words, "Video consult with" or "Start huddle with" (`careTeamMemberCalls`)
	 */
	videoCallLabel?: string;
	/**
	 * Read before the name on the message button: "Message Kayla Brandt". Also its tooltip.
	 * @default "Message"
	 */
	messageLabel?: string;
	/**
	 * The call button's tooltip, in place of the call's ("Video consult", "Start huddle").
	 * @default the call's tooltip, "Video consult" or "Start huddle" (`careTeamMemberCalls`)
	 */
	videoCallTooltip?: string;
	/**
	 * The word for each presence, after the role while online and on the badge while away or offline.
	 * @default `careTeamMemberPresenceLabels`: "Online", "Away", "Offline"
	 */
	presenceLabels?: Record<CareTeamMemberPresence, string>;
};

/**
 * For reaching one person on a patient's care team: a row in a list of the team, e.g. CareTeamPanel's. It shows their
 * avatar, name, role and presence, with buttons to call or message them: a video consult with the hospital's team
 * (video icon), a huddle with Intercept's (webcam). Online shows the green dot and " · Online"; away and offline show a
 * badge in place of the video button: away an amber dot and an amber "Away", offline the pale dot and a gray "Offline".
 * Message shows in every presence. Each button has a tooltip saying what it does ("Video consult", "Start huddle",
 * "Message"), its name adding who. The row itself isn't clickable: a person in a messages list, where the row opens
 * your conversation with them, is ConversationRow.
 *
 * Figma: [intercept.ds › care-team-member](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1784-8383)
 */
function CareTeamMember({
	name,
	role,
	initials,
	photo,
	tone,
	presence = "online",
	call = "video-consult",
	onVideoCall,
	onMessage,
	videoCallLabel = careTeamMemberCalls[call].label,
	messageLabel = "Message",
	videoCallTooltip = careTeamMemberCalls[call].tooltip,
	presenceLabels = careTeamMemberPresenceLabels,
	className,
	...props
}: CareTeamMemberProps) {
	const offline = presence === "offline";
	// Away or offline says so once, on the badge; the role line keeps the role alone, and there's no call to make.
	const unavailable = presence !== "online";
	const roleLine = unavailable ? role : [role, presenceLabels.online].filter(Boolean).join(" · ");
	// The icons darken while the pointer or focus is anywhere on the row, as Figma's Hover draws them.
	const CallIcon = careTeamMemberCalls[call].icon;
	const iconButtonClassName = "text-icon-subtle group-hover/care-team-member:text-icon group-focus-within/care-team-member:text-icon";

	return (
		<div
			data-slot='care-team-member'
			data-presence={presence}
			data-call={call}
			className={cn(
				// 41px tall, Figma's fixed height, the 38px of name and role centered in it. The hover fill reaches 6px past
				// the row (Figma's outside stroke), as a spread shadow so nothing moves.
				"group/care-team-member flex h-[41px] w-full items-center gap-3 rounded-lg transition-[background-color,box-shadow] hover:bg-accent hover:shadow-[0_0_0_6px_var(--color-accent)]",
				className,
			)}
			{...props}
		>
			<div className='flex min-w-0 flex-1 items-center gap-2'>
				<Avatar size='sm'>
					{photo ? <AvatarImage src={photo} alt='' /> : null}
					<AvatarFallback tone={tone}>{initials}</AvatarFallback>
					<AvatarBadge presence={presence} />
				</Avatar>
				<div className='flex min-w-0 flex-1 flex-col'>
					<span className='truncate text-sm font-semibold text-foreground'>{name}</span>
					{roleLine ? <span className='truncate text-xs text-muted-foreground'>{roleLine}</span> : null}
				</div>
			</div>
			{unavailable || onVideoCall || onMessage ? (
				<div className='flex shrink-0 items-center gap-1'>
					{unavailable ? (
						<Badge variant={presence === "away" ? "amber" : "secondary"} size='xxs'>
							{presenceLabels[presence]}
						</Badge>
					) : onVideoCall ? (
						<ActionTooltip label={videoCallTooltip}>
							<Button
								variant='ghost'
								size='icon-md'
								aria-label={`${videoCallLabel} ${name}`}
								onClick={onVideoCall}
								className={iconButtonClassName}
							>
								<CallIcon aria-hidden='true' />
							</Button>
						</ActionTooltip>
					) : null}
					{onMessage ? (
						<ActionTooltip label={messageLabel}>
							<Button
								variant='ghost'
								size='icon-md'
								aria-label={`${messageLabel} ${name}`}
								onClick={onMessage}
								className={iconButtonClassName}
							>
								<MessageCirclePlusIcon aria-hidden='true' />
							</Button>
						</ActionTooltip>
					) : null}
				</div>
			) : null}
		</div>
	);
}

/**
 * An icon button's tooltip: what it does, above it. The button's name already says it with who, so the tooltip is only
 * for sighted users (Radix's `aria-describedby` repeats it, which is harmless).
 */
function ActionTooltip({ label, children }: { label: string; children: React.ReactElement }) {
	return (
		<TooltipProvider>
			<Tooltip>
				<TooltipTrigger asChild>{children}</TooltipTrigger>
				<TooltipContent side='top'>{label}</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
}

export {
	CareTeamMember,
	careTeamMemberCalls,
	careTeamMemberPresenceLabels,
	type CareTeamMemberCall,
	type CareTeamMemberPresence,
	type CareTeamMemberProps,
};
