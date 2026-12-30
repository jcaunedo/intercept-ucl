import * as React from "react";
import {
	BadgeCheckIcon,
	BookOpenTextIcon,
	CalendarCheckIcon,
	CalendarClockIcon,
	CalendarIcon,
	CheckIcon,
	InfoIcon,
	LifeBuoyIcon,
	LockIcon,
	MenuIcon,
	PhoneOffIcon,
	PlusIcon,
	RotateCcwIcon,
	SendIcon,
	StethoscopeIcon,
	Trash2Icon,
	VideoIcon,
	WalletIcon,
	XIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Button } from "@/components/buttons/button";
import { Badge, type BadgeProps } from "@/components/data-display/badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { Input } from "@/components/forms/input";
import { Label } from "@/components/forms/label";
import { RadioGroup, RadioGroupItem } from "@/components/forms/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/forms/select";
import { Textarea } from "@/components/forms/textarea";
import { AiSparkleIcon } from "@/components/icons/ai-sparkle-icon";
import { BadgeCheckSolidIcon } from "@/components/icons/badge-check-solid-icon";
import { BookOpenTextSolidIcon } from "@/components/icons/book-open-text-solid-icon";
import { CalendarCheckSolidIcon } from "@/components/icons/calendar-check-solid-icon";
import { CalendarClockSolidIcon } from "@/components/icons/calendar-clock-solid-icon";
import { CalendarSolidIcon } from "@/components/icons/calendar-solid-icon";
import { LifeBuoySolidIcon } from "@/components/icons/life-buoy-solid-icon";
import { StethoscopeSolidIcon } from "@/components/icons/stethoscope-solid-icon";
import { WalletSolidIcon } from "@/components/icons/wallet-solid-icon";
import { AppHeader } from "@/components/navigation/app-header";
import { Sidebar, type SidebarNavItem } from "@/components/navigation/sidebar";
import { Typography } from "@/components/typography/typography";
import { useCurrentSecond } from "@/lib/hooks/use-current-second";
import { useRingtone } from "@/lib/hooks/use-ringtone";
import { fadeVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

import {
	ConsultQuestion,
	consultStatusWords,
	consultUrgencyWords,
	SpecialistConsultCard,
	type SpecialistConsultUrgency,
} from "../alert-panel/specialist-consult";
import { LocationStateProvider, type LocationState } from "../location-state";
import type { NetworkClinician } from "../marketplace/clinician-network/clinician-network-panel";
import { unreadShiftNews, useMarketplaceRequests, type ShiftNews } from "../marketplace/marketplace-requests";
import type { MarketplaceRequest, RequestsHospital } from "../marketplace/requests/requests-parts";
import { useOwnAppPage, type OwnAppLocation } from "../own-app-location";
import { LiveDot } from "../shared/call-parts";
import { StatusBadgeTooltip } from "../shared/status-badge-tooltip";
import { WorkspaceNotice, type WorkspaceNoticeContent } from "../shared/workspace-notice";
import { pageConsultStatus, pageSpecialistConsult } from "../specialist-request/page-consult";
import { emergentHeadStart, type NetworkSpecialist, type SpecialistNetwork } from "../specialist-request/specialist-ranking";
import {
	answerSpecialistOffer,
	deliverSpecialistRecommendation,
	draftSpecialistRecommendation,
	endSpecialistSession,
	offerSpecialistReassessment,
	specialistCalls,
	useAllSpecialistRequests,
	useSpecialistSession,
	useSpecialistSessionSteps,
	withSpecialistSession,
	type PageSpecialistRequest,
	type RecommendationDraft,
} from "../specialist-request/specialist-request-store";
import { useLayoutSidebar } from "../use-layout-sidebar";
import { BookingsSchedulePage } from "./bookings-schedule-page";
import { CredentialsPage } from "./credentials-page";
import { MyBookingsPage, OpenShiftsPage } from "./shift-pages";

// The specialist's side of a consult (PRD Specialty Care Access §4.3, SCA-030 to SCA-033, and §4.5): the independent
// clinician's Marketplace workspace, landing on **Consults** (PRD Sidebar NAV-022). Offers first, an Emergent one
// ringing; then the consults under way, those delivered, and the past ones. An offer shows only what the specialist
// needs to decide (SCA-031); once accepted, the patient and the consult packet (SCA-030), the video consult with the
// bedside (SCA-041), and the recommendation to write and deliver (SCA-050, SCA-051), starting from the AI Notetaker's
// draft (SCA-043). A closed consult leaves the specialist their recommendations and nothing of the patient's record
// (SCA-032). The prototype reaches it by signing in as one, or from Prototype › View as; the consults are the same ones the
// requesting clinician's page shows (`specialist-request-store.ts`), so each side sees the other's changes at once.

/* -------------------------------------------------------------------------- */
/* Where each consult is, for the specialist                                  */
/* -------------------------------------------------------------------------- */

/**
 * `offer`: waiting for their answer. `under-way`: theirs, before a recommendation. `delivered`: a recommendation is in.
 * `past`: closed, cancelled, declined, taken by someone else, or nobody's anymore.
 */
type SpecialistConsultPlace = "offer" | "under-way" | "delivered" | "past";

type SpecialistConsultEntry = {
	patientId: string;
	item: PageSpecialistRequest;
	place: SpecialistConsultPlace;
	/** For a past one: why it's there, in the specialist's words. */
	ended?: string;
};

function placeOf(item: PageSpecialistRequest, specialistId: string, now: number): Omit<SpecialistConsultEntry, "patientId" | "item"> | null {
	const { request, progress } = item;
	if (!request.recipients.includes(specialistId)) return null;
	// An Emergent consult prioritized to someone else reaches the rest after the head start (SCA-023).
	if (
		request.urgency === "emergent" &&
		request.prioritized &&
		request.prioritized !== specialistId &&
		now - request.sentAt < emergentHeadStart * 1000 &&
		!progress.offers[specialistId]
	)
		return null;
	const offer = progress.offers[specialistId]?.status;
	if (offer === "accepted") {
		if (progress.cancelled)
			return {
				place: "past",
				// An EHR order's reason already says who cancelled it ("Order cancelled in Meditech by …").
				ended: item.ehrOrder ? progress.cancelled.reason : `Cancelled by the requesting clinician: ${progress.cancelled.reason}`,
			};
		if (item.closed) return { place: "past", ended: "Closed by the requesting clinician" };
		return { place: item.recommendations.length ? "delivered" : "under-way" };
	}
	if (offer === "declined") return { place: "past", ended: `You declined: ${progress.offers[specialistId]?.reason ?? ""}`.trim() };
	if (offer === "withdrawn") return { place: "past", ended: "Taken by another specialist" };
	if (progress.cancelled)
		return { place: "past", ended: item.ehrOrder ? progress.cancelled.reason : "Cancelled by the requesting clinician" };
	if (progress.noneAvailable) return { place: "past", ended: "The offer expired" };
	return { place: "offer" };
}

/** The consults that reach `specialistId`, newest first. */
function useSpecialistConsultEntries(specialistId: string) {
	const all = useAllSpecialistRequests();
	const second = useCurrentSecond();
	// Once a second only while a prioritized Emergent head start is running, so the offer arrives on time.
	const now = second ?? Date.now();
	return React.useMemo(
		() =>
			Object.entries(all)
				.flatMap(([patientId, items]) =>
					items.flatMap((item) => {
						const place = placeOf(item, specialistId, now);
						return place ? [{ patientId, item, ...place }] : [];
					}),
				)
				.sort((a, b) => b.item.request.sentAt - a.item.request.sentAt),
		[all, specialistId, now],
	);
}

const placeHeadings: Record<SpecialistConsultPlace, string> = {
	offer: "Offers",
	"under-way": "Under way",
	delivered: "Delivered",
	past: "Past",
};

const urgencyVariants: Record<SpecialistConsultUrgency, BadgeProps["variant"]> = {
	emergent: "red",
	urgent: "amber",
	routine: "secondary",
};

const declineReasons = ["In another consult", "Outside my scope", "Not available now"];

const formatTime = (ms: number | string) =>
	new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(ms));

/** "0:42", "12:05": how long an offer has waited. */
function formatWaited(ms: number) {
	const seconds = Math.max(0, Math.floor(ms / 1000));
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** "Female, 66": what the offer says about the patient, without their name (SCA-031). */
function ageAndSex(patient: PageSpecialistRequest["patient"]) {
	const sex = patient?.sex === "F" ? "Female" : patient?.sex === "M" ? "Male" : patient?.sex;
	return [sex, patient?.age].filter(Boolean).join(", ") || "Age and sex not given";
}

/* -------------------------------------------------------------------------- */
/* The list                                                                   */
/* -------------------------------------------------------------------------- */

function ConsultRow({
	entry,
	network,
	selected,
	onSelect,
}: {
	entry: SpecialistConsultEntry;
	network: SpecialistNetwork;
	selected: boolean;
	onSelect: () => void;
}) {
	const { item, place } = entry;
	const { request, patient } = item;
	const hospital = network.hospitals.find((entry) => entry.name === patient?.hospital);
	const status = pageConsultStatus(item);
	return (
		<li>
			<button
				type='button'
				aria-current={selected ? "true" : undefined}
				onClick={onSelect}
				className={cn(
					"flex w-full flex-col gap-1 rounded-lg px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
					selected && "bg-accent",
				)}
			>
				<span className='flex items-center gap-2'>
					<span className='font-semibold text-foreground'>{request.specialty}</span>
					<Badge variant={urgencyVariants[request.urgency]} size='xxs'>
						{consultUrgencyWords[request.urgency]}
					</Badge>
					<span className='ml-auto text-xs text-muted-foreground'>{formatTime(request.sentAt)}</span>
				</span>
				{/* No name before accepting (SCA-031). */}
				<span className='text-foreground'>
					{place === "offer" || !patient ? ageAndSex(patient) : patient.name}
					<span className='text-muted-foreground'>
						{" "}
						· {patient?.hospital}
						{hospital ? `, ${hospital.state}` : ""}
					</span>
				</span>
				<span className='text-xs text-muted-foreground'>
					{entry.ended ?? (place === "offer" ? "Waiting for your answer" : consultStatusWords[status].label)}
				</span>
			</button>
		</li>
	);
}

/* -------------------------------------------------------------------------- */
/* An offer (SCA-031)                                                         */
/* -------------------------------------------------------------------------- */

function OfferView({ entry, network, specialist }: { entry: SpecialistConsultEntry; network: SpecialistNetwork; specialist: NetworkSpecialist }) {
	const { item, patientId } = entry;
	const { request, patient } = item;
	const hospital = network.hospitals.find((other) => other.name === patient?.hospital);
	const second = useCurrentSecond();
	const [declining, setDeclining] = React.useState(false);
	const [reason, setReason] = React.useState(declineReasons[0]);
	const others = request.recipients.length - 1;
	const reasonId = React.useId();

	return (
		<section aria-labelledby={`${item.id}-offer`} className='flex flex-col gap-5'>
			<div className='flex flex-col gap-2'>
				<div className='flex flex-wrap items-center gap-2'>
					<Typography as='h2' id={`${item.id}-offer`} size='xl' weight='semibold'>
						{request.specialty} consult
					</Typography>
					<Badge variant={urgencyVariants[request.urgency]} size='sm'>
						{consultUrgencyWords[request.urgency]}
					</Badge>
				</div>
				<p className='text-sm text-muted-foreground'>
					Offered at {formatTime(request.sentAt)}
					{second !== null ? ` · waiting ${formatWaited(second - request.sentAt)}` : null}
					{request.urgency === "emergent" && others > 0
						? ` · also offered to ${others} other ${others === 1 ? "specialist" : "specialists"}: the first to accept takes it`
						: null}
				</p>
			</div>

			<dl className='grid grid-cols-[max-content_1fr] gap-x-6 gap-y-3 rounded-lg border border-border p-4 text-sm'>
				<dt className='text-muted-foreground'>Hospital</dt>
				<dd className='text-foreground'>
					{patient?.hospital}
					{hospital ? `, ${hospital.state}` : ""}
				</dd>
				<dt className='text-muted-foreground'>Patient</dt>
				<dd className='text-foreground'>{ageAndSex(patient)}</dd>
				<dt className='text-muted-foreground'>Question</dt>
				<dd>
					<ConsultQuestion question={request.question} />
				</dd>
				<dt className='text-muted-foreground'>{item.ehrOrder ? "Ordered by" : "Requested by"}</dt>
				<dd className='text-foreground'>{requesterWords(item)}</dd>
			</dl>

			<p className='flex items-start gap-1.5 text-sm text-muted-foreground'>
				<LockIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
				The patient's name and the consult packet open once you accept.
			</p>

			<AnimatePresence mode='wait' initial={false}>
				{declining ? (
					<motion.form
						key='decline'
						variants={fadeVariants}
						initial='initial'
						animate='animate'
						exit='exit'
						className='flex flex-col gap-3 rounded-lg bg-background-subtle p-4'
						onSubmit={(event) => {
							event.preventDefault();
							answerSpecialistOffer(patientId, item.id, specialist.id, { accept: false, reason });
						}}
					>
						<span id={reasonId} className='text-sm font-medium text-foreground'>
							Why are you declining?
						</span>
						<RadioGroup aria-labelledby={reasonId} value={reason} onValueChange={setReason}>
							{declineReasons.map((option) => (
								<span key={option} className='flex items-center gap-2'>
									<RadioGroupItem id={`${reasonId}-${option}`} value={option} />
									<Label htmlFor={`${reasonId}-${option}`}>{option}</Label>
								</span>
							))}
						</RadioGroup>
						<span className='flex gap-2'>
							<Button type='button' variant='ghost' size='sm' onClick={() => setDeclining(false)}>
								Back
							</Button>
							<Button type='submit' variant='destructive-secondary' size='sm'>
								Decline offer
							</Button>
						</span>
					</motion.form>
				) : (
					<motion.div key='answer' variants={fadeVariants} initial='initial' animate='animate' exit='exit' className='flex gap-2'>
						<Button variant='neutral' onClick={() => answerSpecialistOffer(patientId, item.id, specialist.id, { accept: true })}>
							<CheckIcon />
							Accept
						</Button>
						<Button variant='outline' onClick={() => setDeclining(true)}>
							<XIcon />
							Decline
						</Button>
					</motion.div>
				)}
			</AnimatePresence>
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* An accepted consult (SCA-030, SCA-041, SCA-050)                            */
/* -------------------------------------------------------------------------- */

/** The consult packet (SCA-030): the patient, who to reach, and the parts the clinician sent, each with its source and age. */
function Packet({ entry }: { entry: SpecialistConsultEntry }) {
	const { item } = entry;
	const { request, patient } = item;
	return (
		<section aria-labelledby={`${item.id}-packet`} className='flex flex-col gap-3 rounded-card border border-border bg-background p-4'>
			<h3 id={`${item.id}-packet`} className='text-sm font-semibold text-foreground'>
				Consult packet
			</h3>
			<dl className='grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm'>
				<dt className='text-muted-foreground'>Patient</dt>
				<dd className='text-foreground'>
					{patient?.name}
					<span className='text-muted-foreground'>
						{" "}
						· {ageAndSex(patient)}
						{patient?.mrn ? ` · MRN ${patient.mrn}` : ""}
					</span>
				</dd>
				<dt className='text-muted-foreground'>Where</dt>
				<dd className='text-foreground'>{[patient?.hospital, patient?.location].filter(Boolean).join(" · ")}</dd>
				<dt className='text-muted-foreground'>{item.ehrOrder ? "Ordered by" : "Requested by"}</dt>
				<dd className='text-foreground'>{requesterWords(item)}</dd>
			</dl>
			<ul aria-label='Sent with the request' className='flex flex-col divide-y divide-border-muted border-t border-border-muted'>
				{request.packet.map((part) => (
					<li key={part.id} className='flex flex-col gap-0.5 py-2 text-sm'>
						<span className='font-medium text-foreground'>{part.label}</span>
						{part.detail ? <span className='text-foreground'>{part.detail}</span> : null}
						<span className='text-xs text-muted-foreground'>From the chart · as of {formatTime(request.sentAt)}</span>
					</li>
				))}
			</ul>
		</section>
	);
}

type FormLine = { key: number; kind: RecommendationDraft["items"][number]["kind"]; text: string };

const lineKinds: { id: FormLine["kind"]; label: string }[] = [
	{ id: "order", label: "Order" },
	{ id: "monitoring", label: "Monitoring" },
	{ id: "follow-up", label: "Follow-up" },
];

/**
 * The recommendation (SCA-050): Impression, Recommendations (each an order, a monitoring step or a follow-up) and
 * Disposition, from the AI Notetaker's draft when there is one, for the specialist to edit. Deliver recommendation sends
 * it, signed by them (SCA-051).
 */
function RecommendationForm({
	number,
	draft,
	specialist,
	onDeliver,
	onCancel,
}: {
	number: number;
	draft?: RecommendationDraft;
	specialist: NetworkSpecialist;
	onDeliver: (draft: RecommendationDraft) => void;
	onCancel: () => void;
}) {
	const id = React.useId();
	const nextKey = React.useRef(0);
	const line = (kind: FormLine["kind"], text: string): FormLine => ({ key: nextKey.current++, kind, text });
	const [impression, setImpression] = React.useState(draft?.impression ?? "");
	const [lines, setLines] = React.useState<FormLine[]>(() =>
		draft?.items.length ? draft.items.map((item) => line(item.kind, item.text)) : [line("order", "")],
	);
	const [disposition, setDisposition] = React.useState(draft?.disposition ?? "");
	const filled = lines.filter((entry) => entry.text.trim());
	const ready = impression.trim() && filled.length > 0;

	return (
		<form
			aria-labelledby={`${id}-title`}
			className='flex flex-col gap-4 rounded-card border border-border bg-background p-4'
			onSubmit={(event) => {
				event.preventDefault();
				if (!ready) return;
				onDeliver({
					impression: impression.trim(),
					items: filled.map((entry) => ({ kind: entry.kind, text: entry.text.trim() })),
					disposition: disposition.trim() || undefined,
				});
			}}
		>
			<h3 id={`${id}-title`} className='text-base font-semibold text-foreground'>
				Recommendation {number}
			</h3>
			{draft ? (
				<p className='flex items-start gap-2 rounded-lg bg-tone-accent px-3 py-2 text-sm text-foreground'>
					<AiSparkleIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0' />
					Drafted by AI Notetaker from the video consult. Review and edit it before you deliver: it's signed by you.
				</p>
			) : null}

			<div className='flex flex-col gap-1.5'>
				<Label htmlFor={`${id}-impression`}>Impression</Label>
				<Textarea id={`${id}-impression`} rows={4} value={impression} onChange={(event) => setImpression(event.target.value)} />
			</div>

			<fieldset className='flex flex-col gap-2'>
				<legend className='mb-1.5 text-sm font-medium text-foreground'>Recommendations</legend>
				<ul className='flex flex-col gap-2'>
					{lines.map((entry, index) => (
						<li key={entry.key} className='flex items-start gap-2'>
							<Select
								value={entry.kind}
								onValueChange={(kind) =>
									setLines((current) => current.map((other) => (other.key === entry.key ? { ...other, kind: kind as FormLine["kind"] } : other)))
								}
							>
								<SelectTrigger aria-label={`Recommendation ${index + 1}, kind`} className='w-36 shrink-0'>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{lineKinds.map((kind) => (
										<SelectItem key={kind.id} value={kind.id}>
											{kind.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<Input
								aria-label={`Recommendation ${index + 1}`}
								value={entry.text}
								onChange={(event) =>
									setLines((current) => current.map((other) => (other.key === entry.key ? { ...other, text: event.target.value } : other)))
								}
								className='min-w-0 flex-1'
							/>
							<Button
								type='button'
								variant='ghost'
								size='icon-md'
								aria-label={`Remove recommendation ${index + 1}`}
								disabled={lines.length === 1}
								onClick={() => setLines((current) => current.filter((other) => other.key !== entry.key))}
							>
								<Trash2Icon />
							</Button>
						</li>
					))}
				</ul>
				<Button type='button' variant='ghost' size='sm' className='self-start' onClick={() => setLines((current) => [...current, line("order", "")])}>
					<PlusIcon />
					Add recommendation
				</Button>
			</fieldset>

			<div className='flex flex-col gap-1.5'>
				<Label htmlFor={`${id}-disposition`}>Disposition</Label>
				<Input
					id={`${id}-disposition`}
					placeholder='Keep at this hospital, transfer, or follow up as an outpatient'
					value={disposition}
					onChange={(event) => setDisposition(event.target.value)}
				/>
			</div>

			<div className='flex flex-wrap items-center gap-3 border-t border-border-muted pt-4'>
				<span className='text-sm text-muted-foreground'>Signed by {specialist.name}</span>
				<span className='ml-auto flex gap-2'>
					<Button type='button' variant='ghost' size='sm' onClick={onCancel}>
						Cancel
					</Button>
					<Button type='submit' variant='neutral' size='sm' disabled={!ready}>
						<SendIcon />
						Deliver recommendation
					</Button>
				</span>
			</div>
			{!ready ? <p className='text-sm text-muted-foreground'>Write the impression and at least one recommendation first.</p> : null}
		</form>
	);
}

/**
 * Who asked for the consult: the requesting clinician, through Intercept Live, or the clinician of record, through an
 * order in their EHR (SCA-015), whose recommendations go back there.
 */
function requesterWords(item: SpecialistConsultEntry["item"]) {
	const order = item.ehrOrder;
	if (order) return `${order.orderedBy}${order.role ? `, ${order.role}` : ""}, through an order in ${order.system} (${order.name})`;
	return `${item.requester ?? "The requesting clinician"}, through Intercept Live`;
}

/**
 * The video consult from the specialist's side (SCA-041): call the bedside, or the call that's on. Outside the ICU it
 * waits for the nurses' station's cart check (SCA-015).
 */
function SessionBar({ entry, specialist }: { entry: SpecialistConsultEntry; specialist: NetworkSpecialist }) {
	const { patientId, item } = entry;
	const session = useSpecialistSession(patientId);
	const here = session?.consultId === item.id ? session : undefined;
	const where = item.patient?.hospital ?? "the bedside";
	const call = () =>
		specialistCalls(
			patientId,
			item.id,
			{ name: specialist.name, specialty: specialist.subspecialty ?? specialist.specialty, initials: specialist.initials, tone: specialist.tone },
			true,
		);
	return (
		<AnimatePresence mode='wait' initial={false}>
			<motion.div key={here?.status ?? (session ? "busy" : item.cartCheck && !item.cartCheck.ready ? "cart" : "none")} variants={fadeVariants} initial='initial' animate='animate' exit='exit'>
				{here?.status === "incoming" ? (
					<div role='status' className='flex flex-wrap items-center gap-3 text-sm'>
						<span className='flex min-w-0 flex-1 items-center gap-2 font-medium text-foreground'>
							<LiveDot />
							Calling {item.requester ?? "the requesting clinician"} at {where}…
						</span>
						<Button variant='destructive-secondary' size='sm' onClick={() => endSpecialistSession(patientId)}>
							<PhoneOffIcon />
							Cancel call
						</Button>
					</div>
				) : here ? (
					<div role='status' className='flex flex-wrap items-center gap-3 text-sm'>
						<span className='flex min-w-0 flex-1 items-center gap-2 font-medium text-foreground'>
							<LiveDot />
							{here.status === "joining" ? `Joining the video consult with ${where}` : `In video consult with ${where}'s bedside`}
						</span>
						<Button variant='destructive-secondary' size='sm' onClick={() => endSpecialistSession(patientId)}>
							<PhoneOffIcon />
							Leave
						</Button>
					</div>
				) : session ? (
					<p className='text-sm text-muted-foreground'>{where} is on another video consult for this patient. Try again once it ends.</p>
				) : item.cartCheck && !item.cartCheck.ready ? (
					<p role='status' className='text-sm text-muted-foreground'>
						Waiting for the nurses' station to confirm the camera cart and the patient are ready
					</p>
				) : (
					<Button variant='outline' size='sm' onClick={call}>
						<VideoIcon />
						{item.recommendations.length ? "Reassess on video" : "Start video consult"}
					</Button>
				)}
			</motion.div>
		</AnimatePresence>
	);
}

function ConsultView({ entry, network, specialist }: { entry: SpecialistConsultEntry; network: SpecialistNetwork; specialist: NetworkSpecialist }) {
	const { item, patientId, place } = entry;
	const session = useSpecialistSession(patientId);
	const steps = useSpecialistSessionSteps();
	const consult = withSpecialistSession(pageSpecialistConsult(item, network, item.patient, { asSpecialist: true }), session, steps);
	const [writing, setWriting] = React.useState(false);
	const number = item.recommendations.length + 1;
	const inSession = consult.status === "in-session";
	// A recommendation is written after the first assessment, or during a reassessment (§5).
	const canWrite = place === "under-way" || (place === "delivered" && inSession);
	const offered = consult.steps.some((step) => step.label === `${specialist.name} offered to reassess`);
	const accepted = place === "under-way" || place === "delivered";
	const draft = React.useMemo(
		() => (writing ? draftSpecialistRecommendation(patientId, item.id) : undefined),
		// The draft as the form opens; later edits are the specialist's.
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[writing],
	);

	return (
		<section aria-labelledby={`${item.id}-title`} className='flex flex-col gap-5'>
			<div className='flex flex-col gap-1'>
				<div className='flex flex-wrap items-center gap-2'>
					<Typography as='h2' id={`${item.id}-title`} size='xl' weight='semibold'>
						{item.patient?.name ?? "Patient"}
					</Typography>
					<StatusBadgeTooltip lines={[consultStatusWords[consult.status].meaning]}>
						<Badge variant={consultStatusWords[consult.status].variant} size='sm'>
							{consultStatusWords[consult.status].label}
						</Badge>
					</StatusBadgeTooltip>
				</div>
				<p className='text-sm text-muted-foreground'>
					{item.request.specialty} consult · {consultUrgencyWords[item.request.urgency]} · {item.patient?.hospital}
				</p>
			</div>

			{place === "past" ? (
				// SCA-032: their own recommendations and note stay; the patient's record doesn't.
				<p className='flex items-start gap-1.5 rounded-lg bg-background-subtle px-3 py-2 text-sm text-foreground'>
					<LockIcon aria-hidden='true' className='mt-0.5 size-4 shrink-0 text-icon-muted' />
					{entry.ended}. You can read your recommendations; the patient's record is no longer open to you.
				</p>
			) : null}

			{accepted ? (
				<div className='flex flex-wrap items-center gap-3'>
					<div className='min-w-0 flex-1'>
						<SessionBar entry={entry} specialist={specialist} />
					</div>
					{canWrite && !writing ? (
						<Button variant='neutral' size='sm' onClick={() => setWriting(true)}>
							<PlusIcon />
							Write recommendation {number}
						</Button>
					) : place === "delivered" && !offered ? (
						<Button variant='outline' size='sm' onClick={() => offerSpecialistReassessment(item.id, specialist.name)}>
							<RotateCcwIcon />
							Offer to reassess
						</Button>
					) : null}
				</div>
			) : null}

			{writing ? (
				<RecommendationForm
					number={number}
					draft={draft}
					specialist={specialist}
					onCancel={() => setWriting(false)}
					onDeliver={(written) => {
						deliverSpecialistRecommendation(patientId, item.id, written, specialist.name);
						setWriting(false);
					}}
				/>
			) : null}

			<div className={cn("grid gap-4", accepted && "xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]")}>
				<div className='rounded-card border border-border bg-background p-4'>
					<SpecialistConsultCard consult={consult} layout='panel' />
				</div>
				{accepted ? <Packet entry={entry} /> : null}
			</div>
		</section>
	);
}

/* -------------------------------------------------------------------------- */
/* Consults                                                                   */
/* -------------------------------------------------------------------------- */

/** The Consults page: the list beside the one selected. */
function ConsultsPage({ specialist, network }: { specialist: NetworkSpecialist; network: SpecialistNetwork }) {
	const entries = useSpecialistConsultEntries(specialist.id);
	const [selectedId, setSelectedId] = React.useState<string>();
	const selected = entries.find((entry) => entry.item.id === selectedId) ?? entries[0];
	const offers = entries.filter((entry) => entry.place === "offer");
	// An Emergent offer rings, like an incoming call, until it's answered (SCA-031; §7).
	const ringing = offers.find((entry) => entry.item.request.urgency === "emergent");
	useRingtone(Boolean(ringing), "high");

	return (
		<main className='flex min-h-0 flex-1 flex-col gap-4 p-6'>
			<div className='flex flex-col gap-1'>
				<Typography as='h1' size='2xl' weight='bold'>
					Consults
				</Typography>
				<p className='text-sm text-muted-foreground'>
					Offers for your specialty, and the consults you accepted. You see a patient only once you accept, and only until the
					consult closes.
				</p>
			</div>
			{/* Announced where the specialist is (§7): "Emergent neurology consult, Sidney Regional". */}
			<p aria-live='assertive' className='sr-only'>
				{ringing ? `Emergent ${ringing.item.request.specialty.toLowerCase()} consult, ${ringing.item.patient?.hospital ?? ""}` : ""}
			</p>
			{entries.length ? (
				<div className='flex min-h-0 flex-1 gap-6'>
					<nav aria-label='Consults' className='flex w-80 shrink-0 flex-col gap-4 overflow-y-auto'>
						{(["offer", "under-way", "delivered", "past"] as const).map((place) => {
							const group = entries.filter((entry) => entry.place === place);
							if (!group.length) return null;
							return (
								<div key={place} className='flex flex-col gap-1'>
									<h2 className='px-3 text-xs font-semibold text-muted-foreground'>
										{placeHeadings[place]} · {group.length}
									</h2>
									<ul className='flex flex-col'>
										{group.map((entry) => (
											<ConsultRow
												key={entry.item.id}
												entry={entry}
												network={network}
												selected={entry === selected}
												onSelect={() => setSelectedId(entry.item.id)}
											/>
										))}
									</ul>
								</div>
							);
						})}
					</nav>
					<div className='min-w-0 flex-1 overflow-y-auto'>
						{selected ? (
							selected.place === "offer" ? (
								<OfferView key={selected.item.id} entry={selected} network={network} specialist={specialist} />
							) : (
								<ConsultView key={selected.item.id} entry={selected} network={network} specialist={specialist} />
							)
						) : null}
					</div>
				</div>
			) : (
				<div className='flex flex-1 items-center justify-center'>
					<EmptyState
						icon={<StethoscopeIcon />}
						title='No consult offers'
						description={`Consults for ${specialist.subspecialty ?? specialist.specialty} at the hospitals you're privileged at will appear here.`}
					/>
				</div>
			)}
		</main>
	);
}

/* -------------------------------------------------------------------------- */
/* SpecialistWorkspace                                                        */
/* -------------------------------------------------------------------------- */

type SpecialistWorkspacePage = "Consults" | "Open shifts" | "My bookings" | "Schedule" | "Credentials" | "Earnings";

// The independent clinician's other pages (NAV-022) as they are with nothing on them. Earnings stays this way: no rates or
// earnings are shown in this phase (SC-09).
const otherPages: Record<Exclude<SpecialistWorkspacePage, "Consults">, { title: string; description: string }> = {
	"Open shifts": { title: "No open shifts", description: "Shifts you're eligible for will appear here." },
	"My bookings": { title: "No bookings", description: "Shifts you've booked will appear here." },
	Schedule: { title: "Nothing scheduled", description: "Your shifts and consult hours will appear here." },
	Credentials: { title: "No credentials on file", description: "Your licenses, privileges and board certifications will appear here." },
	Earnings: { title: "Not shown in this phase", description: "Earnings will appear here once the Marketplace launches." },
};

const pageNames: SpecialistWorkspacePage[] = ["Consults", "Open shifts", "My bookings", "Schedule", "Credentials", "Earnings"];

type SpecialistWorkspaceProps = {
	/** The specialist signed in. */
	specialist: NetworkSpecialist;
	network: SpecialistNetwork;
	/**
	 * The Marketplace's hospitals, every request, and its clinicians, the specialist among them by id: with them, Open
	 * shifts, My bookings, Schedule and Credentials show the specialist's own. Without them, empty states.
	 */
	marketplace?: { hospitals: RequestsHospital[]; requests?: MarketplaceRequest[]; clinicians?: NetworkClinician[] };
	/** Preformatted, e.g. "Wed Oct 21 · 4:54 PM". */
	clock: string;
	theme?: "light" | "dark";
	onToggleTheme?: () => void;
	onSignOut?: () => void;
	/** The Sidebar's Prototype menu, the same as the clinician's (prototype only). */
	prototypeMenu?: React.ReactNode;
	/** The page the address opens on, and where it's kept. */
	location?: OwnAppLocation;
};

const noRequests: MarketplaceRequest[] = [];

/**
 * The independent clinician's Marketplace workspace for a specialist who takes consults (PRD Sidebar NAV-022; PRD
 * Marketplace §5): the Sidebar's Consults first, where it lands, then Open shifts, My bookings, Schedule, Credentials and
 * Earnings (not shown in this phase). The Consults item shows a dot while offers wait, red for an Emergent one.
 */
function SpecialistWorkspace({
	specialist,
	network,
	marketplace,
	clock,
	theme,
	onToggleTheme,
	onSignOut,
	prototypeMenu,
	location,
}: SpecialistWorkspaceProps) {
	const { sidebarCollapsed, handleSidebarCollapsedChange } = useLayoutSidebar(true);
	const { page, visit, openPage, store, href } = useOwnAppPage(pageNames, "Consults", location);
	const [notice, setNotice] = React.useState<WorkspaceNoticeContent>();
	const goTo = (next: SpecialistWorkspacePage, state?: LocationState) => {
		setNotice(undefined);
		openPage(next, state);
	};
	const clinician = marketplace?.clinicians?.find((person) => person.id === specialist.id);
	// What hospitals told them about their shifts and they haven't read: cancelled (PRD Marketplace MKT-034), approved or not
	// (MKT-035). Said on every page, until they open it. Closing the line leaves the Sidebar's dot.
	const requests = useMarketplaceRequests(marketplace?.requests ?? noRequests);
	const unread = clinician ? unreadShiftNews(requests, clinician.name) : [];
	// By what happened too, so a shift approved and later cancelled says both.
	const newsKey = ({ kind, shift }: ShiftNews) => `${kind} ${shift.id}`;
	const [closed, setClosed] = React.useState<string[]>([]);
	const toSay = unread.filter((news) => !closed.includes(newsKey(news)));
	const shiftNotice = ((): WorkspaceNoticeContent | undefined => {
		const [first] = toSay;
		if (!first) return undefined;
		if (toSay.length > 1)
			return {
				tone: toSay.every(({ kind }) => kind === "approved") ? "success" : "warning",
				text: toSay.every(({ kind }) => kind === "cancelled")
					? `${toSay.length} of your shifts were cancelled.`
					: `Hospitals answered or changed ${toSay.length} of your shifts.`,
				action: { label: "See them in My bookings", onSelect: () => goTo("My bookings") },
			};
		const { kind, shift } = first;
		const hospital = marketplace?.hospitals.find((entry) => entry.id === shift.hospitalId)?.name ?? "The hospital";
		const day = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: shift.timeZone });
		const verb = { cancelled: "cancelled", declined: "didn’t approve", approved: "approved" }[kind];
		return {
			tone: kind === "approved" ? "success" : "warning",
			text: `${hospital} ${verb} your shift on ${day.format(new Date(shift.start))}.${kind === "approved" ? " You’re booked." : ""}`,
			action: { label: kind === "approved" ? "View booking" : "See why and other shifts", onSelect: () => goTo("My bookings", { shift: shift.id }) },
		};
	})();
	const entries = useSpecialistConsultEntries(specialist.id);
	const offers = entries.filter((entry) => entry.place === "offer");
	const emergent = offers.some((entry) => entry.item.request.urgency === "emergent");

	const groups: SidebarNavItem[][] = [
		[
			{ icon: StethoscopeIcon, activeIcon: StethoscopeSolidIcon, label: "Consults", navigateTo: "Consults", alert: emergent ? "critical" : offers.length ? "unread" : undefined },
			{ icon: CalendarClockIcon, activeIcon: CalendarClockSolidIcon, label: "Open shifts", navigateTo: "Open shifts" },
			{ icon: CalendarCheckIcon, activeIcon: CalendarCheckSolidIcon, label: "My bookings", navigateTo: "My bookings", alert: unread.length ? "unread" : undefined },
			{ icon: CalendarIcon, activeIcon: CalendarSolidIcon, label: "Schedule", navigateTo: "Schedule" },
		],
		[
			{ icon: BadgeCheckIcon, activeIcon: BadgeCheckSolidIcon, label: "Credentials", navigateTo: "Credentials" },
			{ icon: WalletIcon, activeIcon: WalletSolidIcon, label: "Earnings", navigateTo: "Earnings" },
		],
	];
	const footerItems: SidebarNavItem[] = [
		{ icon: BookOpenTextIcon, activeIcon: BookOpenTextSolidIcon, label: "Documentation" },
		{ icon: LifeBuoyIcon, activeIcon: LifeBuoySolidIcon, label: "Support" },
		...(prototypeMenu ? [{ icon: MenuIcon, label: "Prototype", menu: prototypeMenu }] : []),
	];

	const shiftPage = () => {
		if (!marketplace || !clinician) return undefined;
		const props = { clinician, hospitals: marketplace.hospitals, requests: marketplace.requests ?? noRequests, onNotice: setNotice };
		const openShiftLink = (shift?: string) => ({
			href: href?.("Open shifts", { shift }),
			onSelect: () => goTo("Open shifts", { shift }),
		});
		if (page === "Open shifts") return <OpenShiftsPage {...props} onOpenBookings={() => goTo("My bookings")} />;
		if (page === "My bookings") return <MyBookingsPage {...props} openShiftLink={openShiftLink} />;
		if (page === "Schedule") return <BookingsSchedulePage {...props} openShiftLink={openShiftLink} />;
		if (page === "Credentials") return <CredentialsPage credentials={clinician.credentials} />;
		return undefined;
	};

	return (
		<LocationStateProvider value={store}>
			<div className='flex h-screen bg-background-subtle'>
				<Sidebar
					groups={groups.map((group) => group.map((item) => ({ ...item, href: item.navigateTo && href?.(item.navigateTo) })))}
					footerItems={footerItems}
					activeItem={page}
					onNavigate={(navigateTo) => goTo(navigateTo as SpecialistWorkspacePage)}
					collapsed={sidebarCollapsed}
					onCollapsedChange={handleSidebarCollapsedChange}
					className='h-full'
				/>
				<div
					className={cn(
						"relative flex min-w-0 flex-1 flex-col overflow-hidden bg-background",
						sidebarCollapsed ? "rounded-l-2xl shadow-[0_0_26px_0_oklch(0_0_0/16%)]" : "",
					)}
				>
					<AppHeader
						clock={clock}
						team={[]}
						user={{
							name: specialist.name,
							initials: specialist.initials,
							src: specialist.photo,
							tone: specialist.tone,
							shiftEnds: "Taking consults",
							role: specialist.subspecialty ?? specialist.specialty,
						}}
						// One workspace, so no switcher (PRD Roles ROL-020).
						accountMenu={onSignOut ? { onSignOut } : undefined}
						theme={theme}
						onToggleTheme={onToggleTheme}
					/>
					<WorkspaceNotice notice={shiftNotice} onClose={() => setClosed((keys) => [...keys, ...toSay.map(newsKey)])} />
					<WorkspaceNotice notice={notice} onClose={() => setNotice(undefined)} />
					{page === "Consults" ? (
						<ConsultsPage specialist={specialist} network={network} />
					) : (
						<div key={visit} className='flex min-h-0 flex-1 flex-col overflow-y-auto'>
							{shiftPage() ?? (
								<main className='relative flex flex-1 flex-col p-6'>
									<Typography as='h1' size='2xl' weight='bold'>
										{page}
									</Typography>
									<div className='flex flex-1 items-center justify-center'>
										<EmptyState icon={<InfoIcon />} title={otherPages[page].title} description={otherPages[page].description} />
									</div>
								</main>
							)}
						</div>
					)}
				</div>
			</div>
		</LocationStateProvider>
	);
}

export { SpecialistWorkspace, type SpecialistWorkspaceProps };
