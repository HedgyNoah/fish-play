import quizJson from "../content/compatibility-quiz.json" with { type: "json" };
import type { QuizPack, QuizQuestion } from "../types/play.ts";

export const QUIZ_PACKS: QuizPack[] = quizJson.packs as QuizPack[];

export const QUIZ_QUESTIONS: QuizQuestion[] =
  quizJson.questions as QuizQuestion[];
