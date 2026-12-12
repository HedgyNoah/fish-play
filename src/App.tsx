import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Share2, WifiOff } from "lucide-react";
import { BombPassGame } from "./components/BombPassGame.tsx";
import { CaroGame } from "./components/CaroGame.tsx";
import { ChessGame } from "./components/ChessGame.tsx";
import { CompatibilityQuizGame } from "./components/CompatibilityQuizGame.tsx";
import { DeepTalkGame } from "./components/DeepTalkGame.tsx";
import { GuestHubView } from "./components/GuestHubView.tsx";
import { LobbyView } from "./components/LobbyView.tsx";
import { PirateBarrelGame } from "./components/PirateBarrelGame.tsx";
import { TruthOrDareGame } from "./components/TruthOrDareGame.tsx";
import { TugOfWarGame } from "./components/TugOfWarGame.tsx";
import { preloadGameArt } from "./lib/playAssets.ts";
import { parseQrGuestContext } from "./lib/qrContext.ts";
import { shareFishPlayLink } from "./lib/share.ts";
import type { AppView } from "./types/play.ts";

const VIEW_TITLES: Record<Exclude<AppView, "lobby">, string> = {
  "deep-talk": "Deep Talk",
  "truth-or-dare": "Thật hay Thách",
  "compatibility-quiz": "Ai hiểu nhau hơn?",
  "pirate-barrel": "Thùng Hải Tặc",
  caro: "Cờ Caro",
  chess: "Cờ Vua",
  "tug-of-war": "Kéo Co 2 Người",
  "bomb-pass": "Truyền Bom Ngôn Từ",
  "guest-hub": "Góc khách lưu trú",
};

// Pastel section colours from the pack overview sheet, one per game.
const VIEW_TINTS: Record<AppView, string> = {
  lobby: "#FFE9CF",
  "deep-talk": "#FFDDE2",
  "truth-or-dare": "#D8EFFF",
  "compatibility-quiz": "#FFE3C2",
  "pirate-barrel": "#E5F3DC",
  caro: "#FFEDCC",
  chess: "#E0E5FF",
  "tug-of-war": "#FFE2D1",
  "bomb-pass": "#D9F0EB",
  "guest-hub": "#EDE6DA",
};

export function App() {
  const [view, setView] = useState<AppView>("lobby");
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const qrContext = useMemo(
    () =>
      parseQrGuestContext(
        typeof window !== "undefined" ? window.location.search : ""
      ),
    []
  );

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const handleSelectView = (next: AppView) => {
    preloadGameArt(next);
    setView(next);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  const handleQuickShare = async () => {
    const outcome = await shareFishPlayLink(
      `${qrContext.brandName} · Fish Play`,
      "Vào chơi Deep Talk, Thật hay Thách & mini-game tối nay cùng tớ nè!"
    );
    if (outcome === "copied") {
      setShareFeedback("Đã chép link!");
      setTimeout(() => setShareFeedback(null), 2200);
    } else if (outcome === "shared") {
      setShareFeedback("Đã chia sẻ!");
      setTimeout(() => setShareFeedback(null), 2000);
    }
  };

  return (
    <div
      className="min-h-dvh lounge-bg text-[#34283E] flex flex-col"
      style={{ "--fp-tint": VIEW_TINTS[view] } as React.CSSProperties}
    >
      {view !== "lobby" ? (
        <header
          className="sticky top-0 z-30 border-b-[2.5px] border-[#4A2A1E] backdrop-blur-md"
          style={{ backgroundColor: `${VIEW_TINTS[view]}EE` }}
        >
          <div className="mx-auto w-full max-w-md h-14 px-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleSelectView("lobby")}
              className="fp-pressable inline-flex items-center gap-1.5 rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] px-2.5 py-1.5 text-xs font-medium text-[#34283E] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Sảnh</span>
            </button>

            <h1 className="text-base font-extrabold tracking-tight text-[#34283E] truncate">
              {VIEW_TITLES[view]}
            </h1>

            <div className="flex items-center justify-end gap-1.5">
              {isOffline ? (
                <span
                  title="Đang chơi offline"
                  className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#4BAA84]/15 text-[#2F7D5D]"
                >
                  <WifiOff className="w-3.5 h-3.5" />
                </span>
              ) : null}

              <button
                type="button"
                onClick={() => void handleQuickShare()}
                title="Chia sẻ link cho người ấy"
                className="fp-pressable inline-flex items-center gap-1 rounded-xl border border-[#4A2A1E]/24 bg-[#FFF1DC] px-2.5 py-1.5 text-xs font-medium text-[#34283E] cursor-pointer"
              >
                {shareFeedback ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#2F7D5D]" strokeWidth={2.2} />
                    <span className="text-[11px] text-[#2F7D5D]">Đã chép</span>
                  </>
                ) : (
                  <Share2 className="w-3.5 h-3.5 text-[#C4581F]" strokeWidth={1.8} />
                )}
              </button>
            </div>
          </div>
        </header>
      ) : null}

      <main className="flex-1">
        {view === "lobby" ? (
          <LobbyView
            qrContext={qrContext}
            isOffline={isOffline}
            shareFeedback={shareFeedback}
            onQuickShare={() => void handleQuickShare()}
            onSelectView={handleSelectView}
          />
        ) : null}
        {view === "deep-talk" ? <DeepTalkGame /> : null}
        {view === "truth-or-dare" ? <TruthOrDareGame /> : null}
        {view === "compatibility-quiz" ? <CompatibilityQuizGame /> : null}
        {view === "pirate-barrel" ? <PirateBarrelGame /> : null}
        {view === "caro" ? <CaroGame /> : null}
        {view === "chess" ? <ChessGame /> : null}
        {view === "tug-of-war" ? <TugOfWarGame /> : null}
        {view === "bomb-pass" ? <BombPassGame /> : null}
        {view === "guest-hub" ? <GuestHubView qrContext={qrContext} /> : null}
      </main>
    </div>
  );
}

export default App;
