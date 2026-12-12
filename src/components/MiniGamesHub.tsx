import { useState } from "react";
import { Flame, Hand } from "lucide-react";
import { BombPassGame } from "./BombPassGame.tsx";
import { TapDuelGame } from "./TapDuelGame.tsx";

type MiniGameTab = "tap-duel" | "bomb-pass";

export function MiniGamesHub() {
  const [activeGame, setActiveGame] = useState<MiniGameTab>("tap-duel");

  return (
    <div className="flex flex-col">
      <div className="mx-auto w-full max-w-md px-4 pt-2 pb-1">
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#4A2A1E]/24 bg-[#FFF1DC] p-1">
          <button
            type="button"
            onClick={() => setActiveGame("tap-duel")}
            className={`fp-pressable rounded-xl py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              activeGame === "tap-duel"
                ? "fp-btn-primary bg-[#F98B3E] text-[#34283E]"
                : "text-[#8A7682]"
            }`}
          >
            <Hand className="w-3.5 h-3.5" strokeWidth={2} />
            Đấu Chạm 2 Người
          </button>
          <button
            type="button"
            onClick={() => setActiveGame("bomb-pass")}
            className={`fp-pressable rounded-xl py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
              activeGame === "bomb-pass"
                ? "fp-btn-primary bg-[#F98B3E] text-[#34283E]"
                : "text-[#8A7682]"
            }`}
          >
            <Flame className="w-3.5 h-3.5" strokeWidth={2} />
            Truyền Bom
          </button>
        </div>
      </div>

      {activeGame === "tap-duel" ? <TapDuelGame /> : <BombPassGame />}
    </div>
  );
}
