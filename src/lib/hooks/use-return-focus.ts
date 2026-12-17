import * as React from "react";

type AutoFocusHandler = (event: Event) => void;

/**
 * Where focus goes back to from what had it. A menu's item is gone by the time the dialog closes, so it's the button that
 * opened the menu, which Radix names in the menu's `aria-labelledby`; from a submenu, the first menu's.
 */
function returnTarget(active: HTMLElement): HTMLElement {
	const menu = active.closest<HTMLElement>("[role='menu']");
	const trigger = document.getElementById(menu?.getAttribute("aria-labelledby") ?? "");
	return menu && trigger ? returnTarget(trigger) : active;
}

/**
 * Returns focus to whatever had it when a Radix Dialog (Dialog, Sheet) opened, once it closes. Radix alone returns focus
 * only to a DialogTrigger, so a dialog the page opens itself through `open` (a plain button, a menu item) left focus on
 * the page's body and keyboard users started again from the top. Opened from a menu, focus returns to the menu's button. Spread the handlers on the Radix Content; a handler of
 * the caller's still runs first, and preventing its close event keeps Radix's default.
 */
function useReturnFocus({ onOpenAutoFocus, onCloseAutoFocus }: { onOpenAutoFocus?: AutoFocusHandler; onCloseAutoFocus?: AutoFocusHandler }) {
	const returnTo = React.useRef<HTMLElement | null>(null);

	return {
		// Radix fires this as the content mounts, before it moves focus inside, so the element that opened it still has focus.
		onOpenAutoFocus: (event: Event) => {
			const active = document.activeElement;
			returnTo.current = active instanceof HTMLElement && active !== document.body ? returnTarget(active) : null;
			onOpenAutoFocus?.(event);
		},
		onCloseAutoFocus: (event: Event) => {
			onCloseAutoFocus?.(event);
			const target = returnTo.current;
			returnTo.current = null;
			if (event.defaultPrevented || !target?.isConnected) return;
			event.preventDefault();
			target.focus();
		},
	};
}

export { useReturnFocus };
