import * as React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { EllipsisIcon } from "lucide-react";
import { expect, userEvent, within } from "storybook/test";

import { Avatar, AvatarFallback } from "@/components/data-display/avatar";
import { Badge } from "@/components/data-display/badge";
import { Button } from "@/components/buttons/button";
import { Checkbox } from "@/components/forms/checkbox";

import {
	Table,
	TableBody,
	TableCaption,
	TableCell,
	TableFooter,
	TableHead,
	TableHeader,
	TableRow,
	TableSortHead,
	type TableSortDirection,
} from "./table";

type Patient = {
	name: string;
	initials: string;
	tone: 1 | 2 | 3 | 4 | 5 | 6;
	mrn: string;
	unit: string;
	room: string;
	news2: number;
};

const patients: Patient[] = [
	{ name: "Miller, Sarah", initials: "SM", tone: 1, mrn: "MRN 4471920", unit: "ICU", room: "12 - A", news2: 7 },
	{ name: "Hayes, Margaret", initials: "MH", tone: 2, mrn: "MRN 3092217", unit: "Step-down", room: "4 - B", news2: 5 },
	{ name: "Reynolds, Dale", initials: "DR", tone: 3, mrn: "MRN 5518304", unit: "ED", room: "Bay 3", news2: 6 },
	{ name: "Ruiz, Maria", initials: "MR", tone: 4, mrn: "MRN 6620148", unit: "Med-surg", room: "18 - A", news2: 2 },
	{ name: "Walker, Thomas", initials: "TW", tone: 5, mrn: "MRN 7731025", unit: "ICU", room: "9 - B", news2: 4 },
	{ name: "Brandt, Kayla", initials: "KB", tone: 6, mrn: "MRN 8842316", unit: "Step-down", room: "2 - A", news2: 1 },
];

/** The row's options, last in the row. The header keeps an empty column for it. */
function RowActions({ name }: { name: string }) {
	return (
		<Button variant='ghost' size='icon-xs' aria-label={`More actions for ${name}`} className='text-icon-subtle'>
			<EllipsisIcon />
		</Button>
	);
}

type Sort<K extends string> = { column: K; direction: TableSortDirection } | null;

/**
 * A table's sort, as a page keeps it: a first click on a heading sorts by its column in that column's own direction
 * (names A–Z, numbers and dates highest or newest first), the second reverses it, the third goes back to `initial`, the
 * table's default order. `order` sorts the rows.
 */
function useColumnSort<K extends string>(initial: Sort<K> = null) {
	const [sort, setSort] = React.useState<Sort<K>>(initial);
	const sortedBy = (column: K) => (sort?.column === column ? sort.direction : undefined);
	const sortBy = (column: K, first: TableSortDirection) => () =>
		setSort((current) =>
			current?.column !== column
				? { column, direction: first }
				: current.direction === first
					? { column, direction: first === "ascending" ? "descending" : "ascending" }
					: initial,
		);
	const order = <T,>(items: T[], value: (item: T, column: K) => string | number) => {
		if (!sort) return items;
		return [...items].sort((a, b) => {
			const x = value(a, sort.column);
			const y = value(b, sort.column);
			const by =
				typeof x === "number" && typeof y === "number"
					? x - y
					: String(x).localeCompare(String(y), undefined, { numeric: true });
			return sort.direction === "ascending" ? by : -by;
		});
	};
	return { sortedBy, sortBy, order };
}

type PatientColumn = "name" | "unit" | "room" | "news2";
type PatientSort = ReturnType<typeof useColumnSort<PatientColumn>>;

function Heading({ variant = "flat", sort }: { variant?: "default" | "flat"; sort: PatientSort }) {
	return (
		<TableHeader variant={variant}>
			<TableRow className='hover:bg-transparent'>
				<TableSortHead scope='col' sorted={sort.sortedBy("name")} onSort={sort.sortBy("name", "ascending")}>
					Patient
				</TableSortHead>
				<TableSortHead scope='col' sorted={sort.sortedBy("unit")} onSort={sort.sortBy("unit", "ascending")}>
					Unit
				</TableSortHead>
				<TableSortHead scope='col' sorted={sort.sortedBy("room")} onSort={sort.sortBy("room", "ascending")}>
					Room
				</TableSortHead>
				<TableSortHead
					scope='col'
					align='right'
					sorted={sort.sortedBy("news2")}
					onSort={sort.sortBy("news2", "descending")}
				>
					NEWS2
				</TableSortHead>
				<TableHead className='w-px'>
					<span className='sr-only'>Actions</span>
				</TableHead>
			</TableRow>
		</TableHeader>
	);
}

function Rows({
	rows,
	avatar = false,
	detail = false,
	checkbox = false,
}: {
	rows: Patient[];
	avatar?: boolean;
	detail?: boolean;
	checkbox?: boolean;
}) {
	return (
		<TableBody>
			{rows.map((patient) => (
				<TableRow key={patient.mrn}>
					<TableCell>
						<div className='flex items-center gap-4'>
							{checkbox ? <Checkbox aria-label={`Select ${patient.name}`} /> : null}
							{avatar ? (
								<div className='flex min-w-0 items-center gap-3'>
									<Avatar size='sm'>
										<AvatarFallback tone={patient.tone}>{patient.initials}</AvatarFallback>
									</Avatar>
									<div className='flex min-w-0 flex-col gap-0.5'>
										<span className='truncate'>{patient.name}</span>
										{detail ? <span className='truncate text-xs font-normal text-muted-foreground'>{patient.mrn}</span> : null}
									</div>
								</div>
							) : (
								<span className='truncate'>{patient.name}</span>
							)}
						</div>
					</TableCell>
					<TableCell>{patient.unit}</TableCell>
					<TableCell>{patient.room}</TableCell>
					<TableCell className='text-right tabular-nums'>{patient.news2}</TableCell>
					<TableCell className='w-px'>
						<RowActions name={patient.name} />
					</TableCell>
				</TableRow>
			))}
		</TableBody>
	);
}

type PatientTableProps = Omit<React.ComponentProps<typeof Table>, "children"> & {
	heading?: "default" | "flat";
	count?: number;
	avatar?: boolean;
	detail?: boolean;
	checkbox?: boolean;
	initialSort?: Sort<PatientColumn>;
};

/** The patients example: every column sorts from its heading. */
function PatientTable({
	heading,
	count = patients.length,
	avatar,
	detail,
	checkbox,
	initialSort = null,
	...props
}: PatientTableProps) {
	const sort = useColumnSort<PatientColumn>(initialSort);
	const rows = sort.order(patients.slice(0, count), (patient, column) => patient[column]);
	return (
		<Table aria-label='Patients' {...props}>
			<Heading variant={heading} sort={sort} />
			<Rows rows={rows} avatar={avatar} detail={detail} checkbox={checkbox} />
		</Table>
	);
}

const infusions = [
	{ name: "Norepinephrine", volume: 412 },
	{ name: "Propofol", volume: 288 },
	{ name: "Fentanyl", volume: 120 },
];

/** Infusion volumes with their total, which stays last whatever the order. */
function TotalTable(props: React.ComponentProps<typeof Table>) {
	const sort = useColumnSort<"name" | "volume">();
	const rows = sort.order(infusions, (infusion, column) => infusion[column]);
	return (
		<Table {...props} aria-label='Infusions'>
			<TableHeader>
				<TableRow className='hover:bg-transparent'>
					<TableSortHead scope='col' sorted={sort.sortedBy("name")} onSort={sort.sortBy("name", "ascending")}>
						Infusion
					</TableSortHead>
					<TableSortHead
						scope='col'
						align='right'
						sorted={sort.sortedBy("volume")}
						onSort={sort.sortBy("volume", "descending")}
					>
						Volume in last 24 h
					</TableSortHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{rows.map((infusion) => (
					<TableRow key={infusion.name}>
						<TableCell>{infusion.name}</TableCell>
						<TableCell className='text-right tabular-nums'>{infusion.volume} mL</TableCell>
					</TableRow>
				))}
			</TableBody>
			<TableFooter>
				<TableRow className='hover:bg-transparent'>
					<TableCell>Total</TableCell>
					<TableCell>820 mL</TableCell>
				</TableRow>
			</TableFooter>
			<TableCaption>Charted by the bedside nurse.</TableCaption>
		</Table>
	);
}

type Message = {
	id: string;
	from: string;
	initials: string;
	tone: 5 | 6 | 7 | 8 | 9;
	role: string;
	subject: string;
	preview: string;
	kind: "Request" | "Update" | "System";
	at: string;
	/** How long ago it came in, in minutes, to sort by Date. */
	minutesAgo: number;
	/** A second line under the date: when it's due, or how long it's overdue. */
	due?: { text: string; overdue?: boolean };
	/** The row's action, before "…". */
	action: string;
	unread: boolean;
};

const messages: Message[] = [
	{
		id: "m1",
		from: "Kayla Brandt, RN",
		initials: "KB",
		tone: 5,
		role: "Bedside nurse",
		subject: "Family asking for an update on Sarah Miller",
		preview: "Her husband is here and asking whether the plan changed overnight. Could someone call him before rounds?",
		kind: "Request",
		at: "4 min ago",
		minutesAgo: 4,
		due: { text: "Overdue 5 min", overdue: true },
		action: "Reply",
		unread: true,
	},
	{
		id: "m2",
		from: "Laura Mitchell, MD",
		initials: "LM",
		tone: 6,
		role: "Attending",
		subject: "Co-signed the sepsis bundle orders",
		preview: "All four orders are active. Lactate is due again at 7:04 PM.",
		kind: "Update",
		at: "18 min ago",
		minutesAgo: 18,
		action: "Review",
		unread: true,
	},
	{
		id: "m3",
		from: "Intercept Live",
		initials: "IL",
		tone: 7,
		role: "System",
		subject: "SpO₂ not reporting for Dale Reynolds",
		preview: "The pulse oximeter at Alliance ED Bay 3 stopped sending values 6 minutes ago.",
		kind: "System",
		at: "1 h ago",
		minutesAgo: 60,
		action: "Acknowledge",
		unread: false,
	},
	{
		id: "m4",
		from: "Daniel Reyes",
		initials: "DR",
		tone: 8,
		role: "Pharmacist",
		subject: "Vancomycin trough is due",
		preview: "Draw it before the 11 PM dose so we can adjust for her kidney function.",
		kind: "Request",
		at: "Yesterday",
		minutesAgo: 1320,
		due: { text: "Due in 5 h" },
		action: "Review",
		unread: false,
	},
	{
		id: "m5",
		from: "Emily Carter, RN",
		initials: "EC",
		tone: 9,
		role: "Charge nurse",
		subject: "Bed 11 is ready for the transfer",
		preview: "Cleaned and set up with a ventilator. The family can wait in the lounge.",
		kind: "Update",
		at: "Nov 11",
		minutesAgo: 30240,
		action: "Review",
		unread: false,
	},
];

const kindVariants = { Request: "amber", Update: "secondary", System: "blue" } as const;

const meta = {
	title: "Data Display/Table",
	component: Table,
	parameters: {
		layout: "padded",
	},
	tags: ["autodocs"],
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

// Row heights are measured within 1px: collapsed borders give each row half of the rule it shares with the next.
const near = (value: number, target: number) => expect(Math.abs(value - target)).toBeLessThanOrEqual(1);

/**
 * `sm`: 40px rows under the flat heading row. The first cell of a row is semibold. intercept.ds
 * [Table 40](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1531-7580).
 */
export const Default: Story = {
	render: (args) => (
		<PatientTable {...args} />
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const rows = canvas.getAllByRole("row");
		await expect(rows).toHaveLength(patients.length + 1);
		near(rows[0].getBoundingClientRect().height, 40);
		near(rows[1].getBoundingClientRect().height, 40);
		await expect(canvas.getByRole("columnheader", { name: "Actions" })).toBeInTheDocument();
	},
};

/** `md`: 48px rows. intercept.ds [Table 48](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1531-7581). */
export const Medium: Story = {
	args: { size: "md" },
	render: Default.render,
	play: async ({ canvasElement }) => {
		const rows = within(canvasElement).getAllByRole("row");
		near(rows[1].getBoundingClientRect().height, 48);
		// The heading row stays 40px.
		near(rows[0].getBoundingClientRect().height, 40);
	},
};

/**
 * `tooltip`: a heading that's a term people may not know explains itself on the sort button's hover and focus, on a
 * dotted underline. One button does both.
 */
export const SortableWithTooltip: Story = {
	render: function Render() {
		const [sorted, setSorted] = React.useState<TableSortDirection>();
		return (
			<Table size='md'>
				<TableHeader variant='flat'>
					<TableRow className='hover:bg-transparent'>
						<TableSortHead
							scope='col'
							sorted={sorted}
							onSort={() => setSorted(sorted === "ascending" ? "descending" : "ascending")}
							tooltip='The hospitals that have cleared this clinician to treat patients there.'
						>
							Privileged at
						</TableSortHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{(sorted === "descending" ? ["Sidney Regional", "Alliance Community"] : ["Alliance Community", "Sidney Regional"]).map((name) => (
						<TableRow key={name}>
							<TableCell>{name}</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const button = canvas.getByRole("button", { name: "Privileged at" });
		await userEvent.tab();
		await expect(button).toHaveFocus();
		await expect(await within(document.body).findByRole("tooltip")).toHaveTextContent("cleared this clinician");
		await userEvent.click(button);
		await expect(canvas.getByRole("columnheader")).toHaveAttribute("aria-sort", "ascending");
	},
};

/**
 * Sortable columns (TableSortHead), as shadcn's data table: the heading and the sort's state after it are the button (no
 * fill or padding), chevrons while another column sorts the table, an arrow for the direction while this one does; `aria-sort` on the cell. A
 * click sorts by the column, the second reverses it, the third goes back to the table's default order. A column of numbers takes `align='right'`. The standard for every
 * data table whose rows can be ordered (DESIGN.md "Tables sort by their column headers").
 */
export const Sortable: Story = {
	render: () => <PatientTable size='md' initialSort={{ column: "name", direction: "ascending" }} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const header = (name: string) => canvas.getByRole("columnheader", { name: new RegExp(`^${name}`) });
		await expect(header("Patient")).toHaveAttribute("aria-sort", "ascending");
		await expect(header("Unit")).toHaveAttribute("aria-sort", "none");
		await expect(header("Room")).toHaveAttribute("aria-sort", "none");
		await userEvent.click(canvas.getByRole("button", { name: "NEWS2" }));
		await expect(header("NEWS2")).toHaveAttribute("aria-sort", "descending");
		await expect(canvas.getAllByRole("row")[1]).toHaveTextContent("Miller, Sarah");
		await userEvent.click(canvas.getByRole("button", { name: "NEWS2" }));
		await expect(header("NEWS2")).toHaveAttribute("aria-sort", "ascending");
		await expect(canvas.getAllByRole("row")[1]).toHaveTextContent("Brandt, Kayla");
		await expect(header("Patient")).toHaveAttribute("aria-sort", "none");
		// The third click: back to the default order, here by name.
		await userEvent.click(canvas.getByRole("button", { name: "NEWS2" }));
		await expect(header("NEWS2")).toHaveAttribute("aria-sort", "none");
		await expect(header("Patient")).toHaveAttribute("aria-sort", "ascending");
	},
};

/** The heading row on the page's background instead of the grey fill. */
export const DefaultHeader: Story = {
	render: (args) => (
		<PatientTable {...args} heading='default' />
	),
};

/**
 * An avatar before the first cell's text, at `md`. intercept.ds
 * [Avatar 1](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1531-7582).
 */
export const WithAvatars: Story = {
	args: { size: "md" },
	render: (args) => (
		<PatientTable {...args} count={5} avatar />
	),
};

/**
 * A second line under the name grows each row to 56px. intercept.ds
 * [Avatar 2](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1531-7583).
 */
export const WithAvatarsAndDetail: Story = {
	args: { size: "md" },
	render: (args) => (
		<PatientTable {...args} count={5} avatar detail />
	),
	play: async ({ canvasElement }) => {
		const rows = within(canvasElement).getAllByRole("row");
		near(rows[1].getBoundingClientRect().height, 56);
	},
};

/** A checkbox first in each row, 16px before the text. */
export const WithCheckbox: Story = {
	render: (args) => (
		<PatientTable {...args} checkbox />
	),
};

/** The total row: a grey fill, the label medium, the total semibold at the right. */
export const WithTotal: Story = {
	render: (args) => <TotalTable {...args} />,
	play: async ({ canvasElement }) => {
		const rows = within(canvasElement).getAllByRole("row");
		near(rows[rows.length - 1].getBoundingClientRect().height, 40);
	},
};

type MessageColumn = "from" | "subject" | "kind" | "date";

/** The inbox example: From, Message and Type sort A–Z, Date newest first. */
function InboxTable(props: React.ComponentProps<typeof Table>) {
	const sort = useColumnSort<MessageColumn>();
	// Date sorts by recency: the newest has the highest value.
	const rows = sort.order(messages, (message, column) => (column === "date" ? -message.minutesAgo : message[column]));
	return (
		<Table {...props} aria-label='Inbox' className='table-fixed'>
			<colgroup>
				{/* Figma's column widths plus each cell's 24px of spacing (12px at the row's edges). */}
				<col className='w-[20.5rem]' />
				<col />
				<col className='w-[9.25rem]' />
				<col className='w-[11.25rem]' />
				<col className='w-[11.5rem]' />
			</colgroup>
			<TableHeader variant='flat'>
				<TableRow className='hover:bg-transparent'>
					<TableSortHead
						scope='col'
						leading={<Checkbox aria-label='Select every message' />}
						sorted={sort.sortedBy("from")}
						onSort={sort.sortBy("from", "ascending")}
					>
						From
					</TableSortHead>
					<TableSortHead scope='col' sorted={sort.sortedBy("subject")} onSort={sort.sortBy("subject", "ascending")}>
						Message
					</TableSortHead>
					<TableSortHead scope='col' sorted={sort.sortedBy("kind")} onSort={sort.sortBy("kind", "ascending")}>
						Type
					</TableSortHead>
					<TableSortHead scope='col' sorted={sort.sortedBy("date")} onSort={sort.sortBy("date", "descending")}>
						Date
					</TableSortHead>
					<TableHead>
						<span className='sr-only'>Actions</span>
					</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{rows.map((message) => (
					<TableRow key={message.id}>
						<TableCell>
							<div className='flex items-center gap-2'>
								<Checkbox aria-label={`Select the message from ${message.from}`} />
								<span
									aria-label={message.unread ? "Unread" : undefined}
									role={message.unread ? "img" : undefined}
									className={message.unread ? "size-2 shrink-0 rounded-full bg-inbox-unread" : "size-2 shrink-0"}
								/>
								<div className='flex min-w-0 items-center gap-2'>
									<Avatar size='md'>
										<AvatarFallback tone={message.tone}>{message.initials}</AvatarFallback>
									</Avatar>
									<div className='flex min-w-0 flex-col gap-0.5'>
										<span className={message.unread ? "truncate font-bold" : "truncate"}>{message.from}</span>
										<span className='truncate font-normal text-muted-foreground'>{message.role}</span>
									</div>
								</div>
							</div>
						</TableCell>
						<TableCell>
							<div className='flex min-w-0 flex-col gap-0.5'>
								<span className={message.unread ? "truncate font-bold" : "truncate font-semibold"}>
									{message.subject}
								</span>
								<span className='truncate'>{message.preview}</span>
							</div>
						</TableCell>
						<TableCell>
							<Badge variant={kindVariants[message.kind]} size='xs'>
								{message.kind}
							</Badge>
						</TableCell>
						<TableCell>
							<div className='flex flex-col gap-0.5'>
								<span>{message.at}</span>
								{message.due ? (
									<span className={message.due.overdue ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
										{message.due.text}
									</span>
								) : null}
							</div>
						</TableCell>
						<TableCell>
							<div className='flex items-center justify-end gap-4'>
								<Button variant='outline' size='sm'>
									{message.action}
								</Button>
								{/* The Inbox row's "…" is outlined and 32px, as its action (other rows' are ghost and 24px). */}
								<Button variant='outline' size='icon-sm' aria-label={`More actions for the message from ${message.from}`}>
									<EllipsisIcon />
								</Button>
							</div>
						</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}

/**
 * `lg`: an inbox. A 44px heading row with a checkbox that selects every message, then 68px rows, 12px from the edges:
 * a checkbox, the unread dot (`inbox-unread`), who it's from with their role, the subject over a one-line preview, its type,
 * its date with when it's due, the row's action and "…". An unread row shows the dot and bolds who and the subject.
 * intercept.ds Table Row, Variant=Inbox, State=Default and Unread
 * ([`1531:7617`, `1563:5209`](https://www.figma.com/design/dl8m89yfeRZ5uMXnEvdgpY/intercept.ds?node-id=1531-4265)).
 */
export const Inbox: Story = {
	args: { size: "lg" },
	render: (args) => <InboxTable {...args} />,
	play: async ({ canvasElement }) => {
		const rows = within(canvasElement).getAllByRole("row");
		near(rows[0].getBoundingClientRect().height, 44);
		near(rows[1].getBoundingClientRect().height, 70);
	},
};

/** Every row variant together: both headings, `sm` and `md` rows, avatars with and without a detail, the total. */
export const AllVariants: Story = {
	render: () => (
		<div className='flex flex-col gap-10'>
			<PatientTable aria-label='Flat heading, sm rows' count={3} />
			<PatientTable aria-label='Default heading, sm rows with checkboxes' heading='default' count={3} checkbox />
			<PatientTable size='md' aria-label='md rows' count={3} />
			<PatientTable size='md' aria-label='md rows with avatars' count={3} avatar />
			<PatientTable size='md' aria-label='md rows with avatars and a detail' count={3} avatar detail />
			<TotalTable />
		</div>
	),
};
