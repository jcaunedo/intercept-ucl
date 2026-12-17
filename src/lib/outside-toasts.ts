/** What Radix passes a dialog's `onInteractOutside`: a click, or focus, that landed outside it. */
type InteractOutsideEvent = CustomEvent<{ originalEvent: Event }>;

/**
 * Wraps a modal's `onInteractOutside` so a click on a toast doesn't close the modal. A toast that must be answered (an
 * incoming call, an escalation) shows over an open modal, and answering it isn't leaving what's under it.
 */
const outsideToasts =
	<E extends InteractOutsideEvent>(handler?: (event: E) => void) =>
	(event: E) => {
		const target = event.detail.originalEvent.target;
		if (target instanceof Element && target.closest("[data-slot='toaster-region']")) event.preventDefault();
		handler?.(event);
	};

export { outsideToasts };
