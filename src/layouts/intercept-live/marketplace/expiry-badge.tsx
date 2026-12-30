import { Badge } from "@/components/data-display/badge";

import { StatusBadgeTooltip } from "../shared/status-badge-tooltip";
import { expiresLabel, expiryStatus, formatFullDate } from "./expiry";

/**
 * Where something with a term stands, its meaning in a tooltip: Active, "Expires in 23 days" or Expired. A hospital's
 * service agreement (Contracts & billing) and a clinician's own credential (Credentials) read the same. `expiring` adds
 * a line while it's due.
 */
function ExpiryBadge({ endsOn, now, expiring, expired }: { /** ISO 8601. */ endsOn: string; now: number; expiring: string; expired?: string }) {
	const on = formatFullDate(endsOn);
	const { label, variant, lines } = {
		active: { label: "Active", variant: "green" as const, lines: [`In effect until ${on}.`] },
		expiring: { label: expiresLabel(endsOn, now), variant: "amber" as const, lines: [`In effect until ${on}. ${expiring}`] },
		expired: { label: "Expired", variant: "red" as const, lines: [`Its term ended ${on}.`, ...(expired ? [expired] : [])] },
	}[expiryStatus(endsOn, now)];
	return (
		<StatusBadgeTooltip lines={lines}>
			<Badge variant={variant} size='xs'>
				{label}
			</Badge>
		</StatusBadgeTooltip>
	);
}

export { ExpiryBadge };
