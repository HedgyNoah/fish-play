import deepTalkJson from "../content/deep-talk.json" with { type: "json" };
import type { DeepTalkCard, DeepTalkDeck } from "../types/play.ts";

export const DEEP_TALK_DECKS: DeepTalkDeck[] =
  deepTalkJson.decks as DeepTalkDeck[];

export const DEEP_TALK_CARDS: DeepTalkCard[] =
  deepTalkJson.cards as DeepTalkCard[];
