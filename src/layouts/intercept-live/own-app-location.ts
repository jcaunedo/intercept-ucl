import * as React from "react";

import { useLocationStateStore, type LocationState } from "./location-state";

// The page on screen in an app of its own (a specialist's, a hospital's), kept in the address as the shell's pages are
// (PRD Sign in SGN-032), so a copied link opens the same page and view.

type OwnAppLocation = {
	/** The page a link opens on, by its Sidebar name in any case; unknown or missing, where the role lands. */
	page?: string;
	/** What the page opens with (`location-state.tsx`). */
	state?: LocationState;
	onChange?: (location: { page: string; state: LocationState }) => void;
	/** A page's address, on the views given: the Sidebar's items are links with it, and so is a shift. */
	href?: (page: string, state?: LocationState) => string | undefined;
};

/**
 * The app's page and its views. `openPage` goes to a page afresh, on the views given (a new request just posted shows
 * whatever filter was on before); the Sidebar's own clicks use it too. `visit` is the page's React key.
 */
function useOwnAppPage<Page extends string>(pages: readonly Page[], landing: Page, location: OwnAppLocation = {}) {
	const [current, setCurrent] = React.useState(() => ({
		page: pages.find((name) => name.toLowerCase() === location.page?.toLowerCase()) ?? landing,
		visit: 0,
	}));
	const { store, state, seed } = useLocationStateStore(location.state);
	const onChangeRef = React.useRef(location.onChange);
	onChangeRef.current = location.onChange;
	React.useEffect(() => {
		onChangeRef.current?.({ page: current.page, state });
	}, [current.page, state]);
	const openPage = React.useCallback(
		(page: Page, next: LocationState = {}) => {
			seed(next);
			setCurrent(({ visit }) => ({ page, visit: visit + 1 }));
		},
		[seed],
	);
	React.useEffect(() => {
		document.title = current.page;
	}, [current.page]);
	return { page: current.page, visit: `${current.page}-${current.visit}`, openPage, store, href: location.href };
}

export { useOwnAppPage, type OwnAppLocation };
