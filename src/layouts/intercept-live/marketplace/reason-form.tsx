import * as React from "react";

import { FieldError } from "@/components/forms/field";
import { Label } from "@/components/forms/label";
import { RadioGroup, RadioGroupItem } from "@/components/forms/radio-group";

import { NoteField, RowForm } from "../monitoring/triage-queue";

/** The last option of every list of reasons: their own words. */
const otherReason = "Something else";

type ReasonFormProps = {
	/** The question, "Why not?"; it says it's required. */
	question: string;
	reasons: string[];
	/** The action it records, "Don’t add". */
	submitLabel: string;
	/** What closes the form with nothing done, "Cancel" by default: "Keep booking" where the form itself cancels something. */
	cancelLabel?: string;
	onSubmit: (reason: string) => void;
	onCancel: () => void;
};

/**
 * Why something isn't going ahead: a list of reasons and Something else, in their own words. Nothing is recorded without
 * one, as an escalation's decline (PRD Escalation ESC-014). An agreement not added, a request or a booking cancelled
 * (PRD Marketplace MKT-042, MKT-031, MKT-022).
 */
function ReasonForm({ question, reasons, submitLabel, cancelLabel, onSubmit, onCancel }: ReasonFormProps) {
	const id = React.useId();
	const [reason, setReason] = React.useState<string>();
	const [words, setWords] = React.useState("");
	// The error waits for the first try, then clears once there's a reason.
	const [tried, setTried] = React.useState(false);
	const given = reason === otherReason ? words.trim() : reason;
	const missing = tried && !given;
	const groupRef = React.useRef<HTMLFieldSetElement>(null);
	return (
		<RowForm
			submitLabel={submitLabel}
			cancelLabel={cancelLabel}
			onCancel={onCancel}
			onSubmit={() => {
				setTried(true);
				if (given) onSubmit(given);
				else groupRef.current?.querySelector<HTMLElement>(reason ? "textarea" : "[role=radio]")?.focus();
			}}
		>
			<fieldset ref={groupRef} aria-describedby={missing ? `${id}-error` : undefined} className='flex flex-col gap-3'>
				<legend className='mb-2 text-xs font-semibold text-muted-foreground'>{question} (required)</legend>
				<RadioGroup value={reason} onValueChange={setReason} className='grid gap-2'>
					{[...reasons, otherReason].map((option, index) => (
						<div key={option} className='flex items-center gap-2'>
							<RadioGroupItem id={`${id}-${index}`} value={option} />
							<Label htmlFor={`${id}-${index}`} className='font-normal'>
								{option}
							</Label>
						</div>
					))}
				</RadioGroup>
				{reason === otherReason ? <NoteField id={`${id}-words`} label='Your reason' value={words} onChange={setWords} /> : null}
				{missing ? (
					<FieldError id={`${id}-error`}>{reason === otherReason ? "Write your reason." : "Choose a reason."}</FieldError>
				) : null}
			</fieldset>
		</RowForm>
	);
}

export { ReasonForm, type ReasonFormProps };
