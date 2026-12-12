import bombJson from "../content/bomb-categories.json" with { type: "json" };
import type { BombCategory } from "../types/play.ts";

export const BOMB_CATEGORIES: BombCategory[] =
  bombJson.categories as BombCategory[];

export const BOMB_MINI_PENALTIES: string[] = bombJson.penalties as string[];
