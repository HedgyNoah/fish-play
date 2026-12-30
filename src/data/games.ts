import { PASTEL } from "../lib/pastels.ts";
import { ART, type PlayAsset } from "../lib/playAssets.ts";
import type { AppView } from "../types/play.ts";

export type GameId = Exclude<AppView, "lobby" | "guest-hub" | "pair">;

export interface GameMeta {
  id: GameId;
  title: string;
  tagline: string;
  section: "talk" | "versus";
  /** Pastel card fill. */
  tint: string;
  /** Text colour that reads at 4.5:1 or better on `tint`. */
  deep: string;
  art: PlayAsset;
}

export const GAMES: GameMeta[] = [
  {
    id: "compatibility-quiz",
    title: "Ai hiểu nhau hơn?",
    tagline: "Trả lời riêng, mở ra cùng lúc",
    section: "talk",
    ...PASTEL.rose,
    art: ART.lobby["compatibility-quiz"],
  },
  {
    id: "deep-talk",
    title: "Deep Talk",
    tagline: "Rút một lá, kể một chuyện",
    section: "talk",
    ...PASTEL.lilac,
    art: ART.lobby["deep-talk"],
  },
  {
    id: "truth-or-dare",
    title: "Thật hay Thách",
    tagline: "Nói thật hay liều một phen",
    section: "talk",
    ...PASTEL.peach,
    art: ART.lobby["truth-or-dare"],
  },
  {
    id: "pirate-barrel",
    title: "Thùng Hải Tặc",
    tagline: "Cắm kiếm, né khe bí mật",
    section: "versus",
    ...PASTEL.mint,
    art: ART.lobby["pirate-barrel"],
  },
  {
    id: "tug-of-war",
    title: "Kéo Co",
    tagline: "Chạm nhanh hơn thì thắng",
    section: "versus",
    ...PASTEL.rose,
    art: ART.lobby["tug-of-war"],
  },
  {
    id: "bomb-pass",
    title: "Truyền Bom",
    tagline: "Nói nhanh rồi chuyền máy",
    section: "versus",
    ...PASTEL.sky,
    art: ART.lobby["bomb-pass"],
  },
  {
    id: "tap-duel",
    title: "Đấu Chạm",
    tagline: "Phủ màu hết sân bên kia",
    section: "versus",
    ...PASTEL.mint,
    art: ART.lobby["tap-duel"],
  },
  {
    id: "caro",
    title: "Cờ Caro",
    tagline: "Năm ô liền nhau là thắng",
    section: "versus",
    ...PASTEL.sand,
    art: ART.lobby.caro,
  },
  {
    id: "chess",
    title: "Cờ Vua",
    tagline: "Một ván chậm cho hai người",
    section: "versus",
    ...PASTEL.lilac,
    art: ART.lobby.chess,
  },
];
