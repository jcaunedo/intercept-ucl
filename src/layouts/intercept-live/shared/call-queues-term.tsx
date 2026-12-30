import { TermTooltip } from "./term-tooltip";

/**
 * What a call queue is, the same words everywhere the term heads something (PRD Glossary, "Call queue"). They don't say
 * how Intercept splits its queues, by hospital or by type of call, because that's still open (PRD Account menu ACM-OD-08).
 */
const callQueuesMeaning = [
	"Shared phone lines for calls from hospitals.",
	"Each call rings whoever is on shift and assigned to its queue.",
] as const;

/** "Call queues" as a label or heading, with its meaning in a tooltip. */
function CallQueuesTerm() {
	return <TermTooltip lines={callQueuesMeaning}>Call queues</TermTooltip>;
}

export { CallQueuesTerm, callQueuesMeaning };
