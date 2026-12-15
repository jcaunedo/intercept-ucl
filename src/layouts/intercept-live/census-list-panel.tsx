import * as React from "react";
import { SearchIcon } from "lucide-react";

import { Button } from "@/components/buttons/button";
import { CensusList, type CensusListPatient } from "@/components/data-display/census-list";
import { SearchInput } from "@/components/forms/search-input";
import { cn } from "@/lib/utils";

import { SidePanel } from "./side-panel";

// The census list (PRD Census list; the patient switcher, PRD Patient details PDP-015): on a patient's page, the census, the patients in
// hospital now (Nov 16, 2026, user's call: it only shows the census), all of them whatever page the user came from
// (Nov 30, 2026, user's call), that page's patients first in its order, opened from the app header's list button.
// Picking a patient switches the page to them and keeps the list open, so the user can work down it. Ahead of Figma:
// intercept.ds draws the button, not the panel.

/** One patient in the list, as the source page shows them (UCL CensusList's patient). */
type CensusListEntry = CensusListPatient;

/**
 * The list beside the canvas, between the Sidebar and the page (the same place as Ask Intercept Live, which it takes
 * turns with). The open patient is marked and scrolled into view.
 */
function CensusListPanel({
	open,
	onOpenChange,
	carded,
	width,
	onWidthChange,
	patients,
	currentId,
	onSelectPatient,
	patientHref,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** The canvas's card edge, for when the Sidebar is collapsed. */
	carded: boolean;
	width: number;
	onWidthChange: (width: number) => void;
	/** The census, the source page's patients first in its order; only those in hospital show. */
	patients: CensusListEntry[];
	currentId: string;
	onSelectPatient: (patientId: string) => void;
	/** Each patient's page as an address: the rows become links (Cmd/Ctrl+click opens a new tab). */
	patientHref?: (patientId: string) => string | undefined;
}) {
	// Search (Dec 1, 2026, user's call): a ghost search button left of ×, as the header's other controls, opening a field
	// under the header that narrows the list by name or location. Pressed again, or Escape on an empty field, closes it.
	const [searchOpen, setSearchOpen] = React.useState(false);
	const [query, setQuery] = React.useState("");
	const searchButtonRef = React.useRef<HTMLButtonElement>(null);
	const closeSearch = () => {
		setSearchOpen(false);
		setQuery("");
		searchButtonRef.current?.focus();
	};
	const needle = query.trim().toLowerCase();
	const shown = needle
		? patients.filter((patient) => `${patient.name} ${patient.location ?? ""}`.toLowerCase().includes(needle))
		: patients;

	return (
		<SidePanel
			id='patient-list'
			side='left'
			// The census, from any page (Nov 16, 2026, user's call; PRD Patient details PDP-015).
			title='Census'
			header='bar'
			action={
				<Button
					ref={searchButtonRef}
					variant='ghost'
					size='icon-md'
					aria-label={searchOpen ? "Close search" : "Search census"}
					aria-expanded={searchOpen}
					aria-controls='census-search'
					onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
					className={cn(searchOpen && "bg-accent")}
				>
					<SearchIcon aria-hidden='true' />
				</Button>
			}
			open={open}
			onOpenChange={onOpenChange}
			width={width}
			onWidthChange={onWidthChange}
			className={cn(
				"transition-[border-radius,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
				carded && "rounded-l-2xl shadow-[0_0_26px_0_oklch(0_0_0/16%)]",
			)}
		>
			{/* No line under the title (Nov 16, 2026, user's call; PRD Census list CNL-011), so the list starts 12px under the
			    rule. It scrolls the open patient into view itself; it mounts each time the panel opens. */}
			{searchOpen ? (
				<div className='shrink-0 px-3 pt-3'>
					<SearchInput
						id='census-search'
						collapsible={false}
						autoFocus
						value={query}
						onValueChange={setQuery}
						placeholder='Search census'
						className='w-full'
						// Escape clears the field, then closes the search; it never closes the panel.
						onKeyDown={(event) => {
							if (event.key !== "Escape") return;
							event.stopPropagation();
							if (!query) {
								event.preventDefault();
								closeSearch();
							}
						}}
					/>
				</div>
			) : null}
			<CensusList
				patients={shown}
				emptyText={needle ? `No patients match "${query.trim()}"` : undefined}
				currentId={currentId}
				onSelectPatient={onSelectPatient}
				patientHref={patientHref}
				className='pt-3'
			/>
		</SidePanel>
	);
}

export { CensusListPanel, type CensusListEntry };
