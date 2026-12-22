import { TAG_KEYS } from "./types";
import type { TagKey } from "./types";

export const ALL_TAGS: TagKey[] = [...TAG_KEYS];
export const runtime = "nodejs";
/** Topics offered as quick suggestion chips on the kiosk comment step. */
export type KioskSuggestionTag =
  | "speed"
  | "staff"
  | "availability"
  | "cleanliness"
  | "waiting"
  | "pricing"
  | "consultation"
  | "digital";

export interface KioskSuggestion {
  tag: KioskSuggestionTag;
}

/**
 * Quick suggestion chips shown on the kiosk comment step.
 * The copy adapts to the chosen ratings: positive wording for good ratings and
 * constructive, issue-focused wording for low ratings (`kiosk.suggestions.pos/neg`).
 */
export const KIOSK_SUGGESTIONS: KioskSuggestion[] = [
  { tag: "speed" },
  { tag: "staff" },
  { tag: "availability" },
  { tag: "cleanliness" },
  { tag: "waiting" },
  { tag: "pricing" },
  { tag: "consultation" },
  { tag: "digital" },
];

export const RATING_COLORS: Record<
  number,
  { main: string; soft: string; deep: string }
> = {
  1: { main: "#e23b44", soft: "rgba(226, 59, 68, 0.16)", deep: "#ff8f96" },
  2: { main: "#e98a55", soft: "rgba(233, 138, 85, 0.16)", deep: "#ffb68c" },
  3: { main: "#d9b45a", soft: "rgba(217, 180, 90, 0.16)", deep: "#f6dd98" },
  4: { main: "#2fcf85", soft: "rgba(47, 207, 133, 0.16)", deep: "#a5f3cb" },
  5: { main: "#1fbf75", soft: "rgba(31, 191, 117, 0.18)", deep: "#8ff0c0" },
};

export function ratingColor(rating: number): {
  main: string;
  soft: string;
  deep: string;
} {
  const clamped = Math.min(5, Math.max(1, Math.round(rating)));
  return RATING_COLORS[clamped] ?? RATING_COLORS[3];
}

export function ratingBand(
  rating: number,
): "positive" | "neutral" | "negative" {
  if (rating >= 4) return "positive";
  if (rating === 3) return "neutral";
  return "negative";
}

/** Convert a decimal (1..5) into a 0..100 positive scale used across the product. */
export function scoreOutOf100(avg: number | null): number {
  if (avg == null) return 0;
  return Math.round(((avg - 1) / 4) * 100);
}
