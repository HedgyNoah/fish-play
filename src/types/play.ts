export type BrandKey = "fish" | "nymstay";

export interface QrGuestContext {
  brandKey: BrandKey;
  brandName: string;
  branchSlug: string | null;
  branchLabel: string | null;
  roomLabel: string | null;
  hasQrContext: boolean;
}

export type AppView =
  | "lobby"
  | "deep-talk"
  | "truth-or-dare"
  | "compatibility-quiz"
  | "pirate-barrel"
  | "caro"
  | "chess"
  | "tug-of-war"
  | "tap-duel"
  | "bomb-pass"
  | "guest-hub"
  | "pair";

export type DeepTalkDeckId = "couple" | "besties" | "late-night" | "flirty";
export type CardIntensity = "light" | "deep" | "bold";

export interface DeepTalkDeck {
  id: DeepTalkDeckId;
  title: string;
  subtitle: string;
  audience: string;
  accentHex: string;
  isSpicy?: boolean;
}

export interface DeepTalkCard {
  id: string;
  deckId: DeepTalkDeckId;
  intensity: CardIntensity;
  prompt: string;
  followUp?: string;
}

export type TodMode = "chill" | "party" | "spicy";
export type TodType = "truth" | "dare";

export interface TodPrompt {
  id: string;
  mode: TodMode;
  type: TodType;
  text: string;
  liteAlternative: string;
}

export type QuizPackId = "daily" | "romance" | "travel";

export interface QuizQuestion {
  id: string;
  packId: QuizPackId;
  question: string;
  options: [string, string, string, string];
}

export interface QuizPack {
  id: QuizPackId;
  title: string;
  subtitle: string;
}

export interface BombCategory {
  id: string;
  topic: string;
  example: string;
}
