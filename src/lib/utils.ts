import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge only knows Tailwind's default radius and text sizes. Without the project's own (theme.css `--radius-*`,
// `--text-*`), it would keep `rounded-md` and `rounded-button-md` side by side and let CSS order decide, and it would read
// `text-xxs` as a color and drop it next to `text-foreground`. Add each new radius or text size token here.
const twMerge = extendTailwindMerge({
	extend: {
		theme: {
			radius: [
				"input",
				"menu",
				"menu-item",
				"card",
				"modal",
				"button-xs",
				"button-28",
				"button-sm",
				"button-md",
				"button-lg",
				"avatar-lg",
				"avatar-square",
				"badge",
				"pill",
				"pill-xs",
				"pill-sm",
				"pill-md",
				"pill-lg",
				"chip-xs",
				"chip-sm",
				"chip-md",
				"chip-lg",
			],
			text: ["xxs"],
		},
	},
});

export function cn(...inputs: ClassValue[]): string {
	return twMerge(clsx(inputs));
}
