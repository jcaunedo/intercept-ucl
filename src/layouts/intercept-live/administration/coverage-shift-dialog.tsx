import * as React from "react";
import { StoreIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { Badge } from "@/components/data-display/badge";
import { Detail } from "@/components/data-display/detail";
import { NoData } from "@/components/feedback/no-data";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/overlays/dialog";
import { Typography } from "@/components/typography/typography";
import { cn } from "@/lib/utils";

import { useCurrentUser } from "../current-user";
import type { NetworkClinician } from "../marketplace/clinician-network/clinician-network-panel";
import { disciplineName } from "../marketplace/discipline";
import { postCoverageRequest } from "../marketplace/marketplace-requests";
import { CoverageRequestForm } from "../marketplace/requests/new-coverage-request-dialog";
import { Assignee, Posted, RequestStatus, type MarketplaceRequest } from "../marketplace/requests/requests-parts";
import { zoneName } from "../marketplace/shift-time";
import { usePatientNavigation } from "../patient-navigation";
import { uncoveredShiftBadgeClassName } from "../shared/uncovered-shift";
import { coverageGapPoster, eligibilityAt, requestForSlot, type SlotCoverage } from "./administration-data";
import { coverageWords, EligibilityBadge, plural } from "./administration-parts";

/** "Thursday, Dec 31 · 7:00 PM – 7:00 AM, Mountain Time". */
function when({ start, end, timeZone }: SlotCoverage["slot"]) {
	const day = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric", timeZone });
	const clock = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone });
	return `${day.format(new Date(start))} · ${clock.format(new Date(start))} – ${clock.format(new Date(end))}, ${zoneName(start, timeZone)}`;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
	const id = React.useId();
	return (
		<section aria-labelledby={id} className='flex flex-col gap-3'>
			<Typography as='h3' id={id} size='sm' weight='semibold'>
				{title}
			</Typography>
			{children}
		</section>
	);
}

type CoverageShiftDialogProps = {
	/** The shift open; the last one stays while the modal closes. */
	shift?: SlotCoverage;
	clinicians: NetworkClinician[];
	requests: MarketplaceRequest[];
	now: number;
	onClose: () => void;
};

/**
 * One shift from Coverage (PRD System Administration SYA-042): who's on it and whether they can work it. On a gap, an
 * Operations Lead or a super admin posts it to the Marketplace from here, with Marketplace's own request form in the same modal, its shift
 * filled in; from then on it says View request, so a shift never has two. Everyone else reads it.
 */
function CoverageShiftDialog({ shift: given, clinicians, requests, now, onClose }: CoverageShiftDialogProps) {
	const user = useCurrentUser();
	const openPage = usePatientNavigation()?.openPage;
	const [posting, setPosting] = React.useState(false);
	const [last, setLast] = React.useState(given);
	if (given && given !== last) setLast(given);
	const shift = given ?? last;
	const close = () => {
		setPosting(false);
		onClose();
	};
	if (!shift) return null;

	const { slot, hospital, status, providers, booked, request } = shift;
	const words = coverageWords[status];
	const postsAs = coverageGapPoster(user);
	const canPost = status === "gap" && Boolean(postsAs);
	return (
		<Dialog open={Boolean(given)} onOpenChange={(open) => (open ? undefined : close())}>
			<DialogContent
				className='w-[560px]'
				closeLabel='Close shift'
				// The modal itself takes focus: its first tab stop can be a status badge, whose tooltip would open.
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					(event.target as HTMLElement | null)?.focus({ preventScroll: true });
				}}
			>
				{posting && canPost ? (
					<CoverageRequestForm
						hospital={hospital}
						gap={slot}
						clinicians={clinicians}
						requests={requests}
						onCancel={() => setPosting(false)}
						onPost={(next) => {
							setPosting(false);
							// The hospital may have posted it while the form was open: its request is the one.
							const already = requestForSlot(slot, requests);
							if (already && already.status === "open") return;
							postCoverageRequest(
								{ ...next, slotId: slot.id, postedBy: user ? { name: user.name, role: postsAs } : undefined },
								hospital.name,
							);
						}}
					/>
				) : (
					<>
						<DialogHeader className='pr-16'>
							<DialogTitle>
								{disciplineName(slot.role)}, {slot.kind === "day" ? "day shift" : "night shift"}
							</DialogTitle>
							<DialogDescription>
								{hospital.name} · {when(slot)}
							</DialogDescription>
						</DialogHeader>
						<div className='flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 pt-1 pb-6'>
							<dl className='grid grid-cols-2 gap-x-4 gap-y-3'>
								<Detail label='Coverage'>
									{/* Its meaning is written under it, so no tooltip. */}
									<Badge variant={words.variant} size='xs' className={cn(words.dashed && uncoveredShiftBadgeClassName, words.className)}>
										{words.label}
									</Badge>
								</Detail>
								<Detail label='Unit'>{slot.unit}</Detail>
							</dl>
							{/* Said out loud after posting: the badge changes in place. */}
							<p role='status' className='-mt-3 text-sm text-muted-foreground'>
								{words.meaning}
							</p>

							<Section title='Covered by'>
								{providers.length || booked ? (
									<ul className='flex flex-col gap-3'>
										{booked ? (
											<li className='flex items-center justify-between gap-4 text-sm'>
												<Assignee assignee={booked} />
												<span className='shrink-0 text-muted-foreground'>Booked on the Marketplace</span>
											</li>
										) : null}
										{providers.map((provider) => (
											<li key={provider.id} className='flex flex-col gap-1.5 text-sm'>
												<div className='flex items-center justify-between gap-4'>
													<Assignee assignee={provider} />
													<EligibilityBadge eligibility={eligibilityAt(provider, hospital, Date.parse(slot.start), now)} />
												</div>
												{shift.problems
													.filter((problem) => problem.provider === provider)
													.map(({ reason }) => (
														<p key={reason} className='text-muted-foreground'>
															{reason}
														</p>
													))}
											</li>
										))}
									</ul>
								) : (
									<NoData>Nobody yet</NoData>
								)}
							</Section>

							{request ? (
								<Section title='Marketplace request'>
									<dl className='grid grid-cols-2 gap-x-4 gap-y-3'>
										<Detail label='Status'>
											<RequestStatus request={request} />
										</Detail>
										<Detail label='Posted'>
											<Posted at={request.postedAt} />
										</Detail>
										<Detail label='Posted by'>
											{request.postedBy ? `${request.postedBy.name}, for ${hospital.name}` : hospital.name}
										</Detail>
										{request.status === "open" ? (
											<Detail label='Reaches'>{request.eligible?.length ? plural(request.eligible.length, "eligible clinician") : "Nobody eligible yet"}</Detail>
										) : null}
									</dl>
								</Section>
							) : null}

							{slot.note ? (
								<Section title='Note for Intercept'>
									<p className='text-sm'>{slot.note}</p>
								</Section>
							) : null}
						</div>
						{(request && openPage) || canPost ? (
							<DialogFooter>
								{request && openPage ? (
									<Button
										variant={canPost ? "outline" : "neutral"}
										onClick={() => {
											close();
											openPage("Requests", { request: request.id });
										}}
									>
										View request
									</Button>
								) : null}
								{canPost ? (
									<Button onClick={() => setPosting(true)}>
										<StoreIcon />
										Post to Marketplace
									</Button>
								) : null}
							</DialogFooter>
						) : null}
					</>
				)}
			</DialogContent>
		</Dialog>
	);
}

export { CoverageShiftDialog };
