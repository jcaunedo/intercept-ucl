import * as React from "react";
import { BadgeCheckIcon } from "lucide-react";

import { GridSection } from "@/components/data-display/grid-section";
import { Table, TableBody, TableCell, TableHeader, TableRow, TableSortHead } from "@/components/data-display/table";
import { EmptyState } from "@/components/feedback/empty-state";
import { Typography } from "@/components/typography/typography";
import { useTableSort } from "@/lib/hooks/use-table-sort";

import type { ClinicianCredential } from "../marketplace/clinician-network/clinician-network-panel";
import { expiryOrder, expirySortKey, expiryStatus, formatFullDate } from "../marketplace/expiry";
import { ExpiryBadge } from "../marketplace/expiry-badge";

// The clinician's own credentials (PRD Marketplace MKT-024): what decides the shifts and consults that reach them
// (MKT-002). Read only: Credentialing keeps them (§5.14).

const kinds: { id: ClinicianCredential["kind"]; label: string; neededFor: (name: string) => string }[] = [
	{ id: "license", label: "State licenses", neededFor: (name) => `Work at hospitals in ${name}` },
	{ id: "privileges", label: "Hospital privileges", neededFor: (name) => `Shifts and consults at ${name}` },
	{ id: "board", label: "Board certifications", neededFor: (name) => `${name} consults` },
];

const columns = [
	{ id: "name", heading: "Credential" },
	{ id: "status", heading: "Status" },
	{ id: "needed", heading: "Needed for" },
	{ id: "expires", heading: "Expires" },
] as const;

const columnClassNames = ["w-[28%]", "w-[22%]", "w-[32%]", "w-[18%]"];

function CredentialsPage({ credentials = [] }: { credentials?: ClinicianCredential[] }) {
	// When the page opened: "Expires in 23 days" counts from it.
	const [now] = React.useState(() => Date.now());
	const { sortHead, sortRows } = useTableSort<(typeof columns)[number]["id"]>();
	const count = (status: "expiring" | "expired") => credentials.filter((item) => expiryStatus(item.expiresOn, now) === status).length;
	const expired = count("expired");

	if (!credentials.length)
		return (
			<main className='flex flex-1 flex-col p-6'>
				<Typography as='h1' size='2xl' weight='bold'>
					Credentials
				</Typography>
				<div className='flex flex-1 items-center justify-center'>
					<EmptyState
						icon={<BadgeCheckIcon />}
						title='No credentials on file'
						description='Your licenses, privileges and board certifications will appear here.'
					/>
				</div>
			</main>
		);
	return (
		<main className='flex flex-1 flex-col gap-6 p-6'>
			<div className='flex flex-col gap-1'>
				<Typography as='h1' size='2xl' weight='regular'>
					<span className='font-bold'>
						{credentials.length} {credentials.length === 1 ? "credential" : "credentials"}
					</span>{" "}
					· {count("expiring")} expiring
					{expired ? ` · ${expired} expired` : null}
				</Typography>
				<p className='text-sm text-muted-foreground'>They decide which shifts and consults reach you.</p>
			</div>
			<Table size='md' aria-label='Credentials' className='min-w-[44rem]'>
				<TableHeader variant='flat'>
					<TableRow className='hover:bg-transparent'>
						{columns.map(({ id, heading }, index) => (
							<TableSortHead key={id} scope='col' className={columnClassNames[index]} {...sortHead(id)}>
								{heading}
							</TableSortHead>
						))}
					</TableRow>
				</TableHeader>
				{kinds.map(({ id, label, neededFor }) => {
					// What needs a renewal first, then by name; a column sorts them inside each kind.
					const items = sortRows(
						credentials
							.filter((item) => item.kind === id)
							.sort(
								(a, b) =>
									expiryOrder[expiryStatus(a.expiresOn, now)] - expiryOrder[expiryStatus(b.expiresOn, now)] || a.name.localeCompare(b.name),
							),
						{
							name: (item) => item.name,
							status: (item) => expirySortKey(item.expiresOn, now),
							needed: (item) => neededFor(item.name),
							expires: (item) => new Date(item.expiresOn).getTime(),
						},
					);
					if (!items.length) return null;
					return (
						<TableBody key={id}>
							<TableRow className='hover:bg-transparent'>
								<GridSection asChild>
									<th scope='rowgroup' colSpan={columnClassNames.length}>
										{label}
									</th>
								</GridSection>
							</TableRow>
							{items.map((item) => (
								// Read only: the row doesn't open anything, so it keeps no hover fill.
								<TableRow key={item.id} className='hover:bg-transparent'>
									<TableCell>{item.name}</TableCell>
									<TableCell>
										<ExpiryBadge
											endsOn={item.expiresOn}
											now={now}
											expiring='Renew it to keep getting the work it’s needed for.'
											expired='The work it’s needed for doesn’t reach you until it’s renewed.'
										/>
									</TableCell>
									<TableCell className='whitespace-normal'>{neededFor(item.name)}</TableCell>
									<TableCell className='whitespace-nowrap'>{formatFullDate(item.expiresOn)}</TableCell>
								</TableRow>
							))}
						</TableBody>
					);
				})}
			</Table>
		</main>
	);
}

export { CredentialsPage };
