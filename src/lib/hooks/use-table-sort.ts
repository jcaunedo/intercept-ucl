import * as React from "react";

import type { TableSortDirection } from "@/components/data-display/table";

// Sorting a table by its column headings (DESIGN.md "Tables sort by their column headers"): every table but Patients and
// Monitoring's List, which sort through their Sort menu's orders instead, in the same loop (`useSortBy`,
// Intercept Live's `patient-panel.tsx`).

type SortValue = string | number | undefined;

/**
 * What a row sorts by in a column: text (A–Z), a number, a date as a number, or several, each breaking the last one's
 * ties. `undefined`: the cell is empty, so the row stays last in both directions.
 */
type SortKey = SortValue | SortValue[];

function compareValues(a: SortValue, b: SortValue) {
	if (typeof a === "number" && typeof b === "number") return a - b;
	return String(a ?? "").localeCompare(String(b ?? ""), undefined, { numeric: true });
}

/**
 * A table's sort: the column and its direction, or none until a heading is clicked. `sortHead(column)` gives a
 * TableSortHead its props. `sortRows` takes the rows in the page's own order, which holds until a column sorts them and
 * between rows that tie on it, whichever way it sorts. Clicks on a heading loop: the first sorts ascending, or as `first`
 * says (a column of past dates or counts: the latest or the most first), the second reverses it, the third goes back to
 * the page's own order (or to `initial`). `clearSort` goes back at once, for a page with a Sort menu.
 */
function useTableSort<Column extends string>({
	first = {},
	initial = null,
}: {
	first?: { [column in Column]?: TableSortDirection };
	/** Sorted by a column from the start, and again after the loop's last click. That column's first direction is this one. */
	initial?: { column: Column; direction: TableSortDirection } | null;
} = {}) {
	const [sort, setSort] = React.useState(initial);
	const firstDirection = (column: Column): TableSortDirection =>
		initial?.column === column ? initial.direction : (first[column] ?? "ascending");

	const sortHead = (column: Column) => ({
		sorted: sort?.column === column ? sort.direction : undefined,
		onSort: () =>
			setSort((current) => {
				const direction = firstDirection(column);
				if (current?.column !== column) return { column, direction };
				if (current.direction !== direction) return initial;
				return { column, direction: direction === "ascending" ? "descending" : "ascending" };
			}),
	});

	function sortRows<Row>(rows: Row[], keys: Record<Column, (row: Row) => SortKey>): Row[] {
		if (!sort) return rows;
		const sign = sort.direction === "ascending" ? 1 : -1;
		return rows
			.map((row) => ({ row, key: [keys[sort.column](row)].flat() }))
			.sort((a, b) => {
				const emptyA = a.key[0] === undefined;
				if (emptyA !== (b.key[0] === undefined)) return emptyA ? 1 : -1;
				for (let index = 0; index < Math.max(a.key.length, b.key.length); index++) {
					const order = compareValues(a.key[index], b.key[index]);
					if (order) return sign * order;
				}
				return 0;
			})
			.map(({ row }) => row);
	}

	return { sort, sortHead, sortRows, setSort, clearSort: () => setSort(initial) };
}

export { useTableSort, type SortKey };
