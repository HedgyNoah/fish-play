import todJson from "../content/truth-or-dare.json" with { type: "json" };
import type { TodPrompt } from "../types/play.ts";

export const TRUTH_OR_DARE_PROMPTS: TodPrompt[] = todJson as TodPrompt[];
