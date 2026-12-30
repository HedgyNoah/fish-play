import { useEffect, useMemo, useState } from "react";
import { Check, Send, WifiOff, X } from "lucide-react";
import { GameArt } from "./components/GameArt.tsx";
import { LazyScreen } from "./components/LazyScreen.tsx";
import { LobbyView } from "./components/LobbyView.tsx";
import { IconButton } from "./components/ui.tsx";
import { GAMES } from "./data/games.ts";
import type { PairGameId } from "./lib/pairGame.ts";
import type { PairInvite } from "./lib/pairing.ts";
import { preloadGameArt } from "./lib/playAssets.ts";
import { parseQrGuestContext } from "./lib/qrContext.ts";
import { shareLink } from "./lib/share.ts";
import { useView } from "./lib/useView.ts";
import { useWakeLock } from "./lib/useWakeLock.ts";
import { VIEWS } from "./lib/views.ts";
import type { AppView } from "./types/play.ts";

interface AppProps {
  search: string;
  first: AppView;
  invite: PairInvite | null;
}

export function App({ search, first, invite: firstInvite }: AppProps) {
  const [view, go] = useView(first);
  const [invite, setInvite] = useState(firstInvite);
  const [pairGame, setPairGame] = useState<PairGameId>("compatibility-quiz");
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const qrContext = useMemo(() => parseQrGuestContext(search), [search]);
  useWakeLock(view !== "lobby");

  useEffect(() => {
    const update = () => setIsOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => preloadGameArt(view), [view]);

  const pairUp = (gameId: PairGameId) => {
    setPairGame(gameId);
    go("pair");
  };

  const handleQuickShare = async () => {
    const outcome = await shareLink(
      window.location.href,
      `${qrContext.brandName} · Fish Play`,
      "Vào chơi Deep Talk, Thật hay Thách & mini-game tối nay cùng tớ nè!"
    );
    const said = outcome === "copied" ? "Đã chép link!" : outcome === "shared" ? "Đã chia sẻ!" : null;
    if (!said) return;
    setShareFeedback(said);
    setTimeout(() => setShareFeedback(null), 2200);
  };

  const game = GAMES.find((g) => g.id === view);

  return (
    <div className="lounge-bg relative isolate flex min-h-dvh flex-col text-ink">
      {view !== "lobby" ? (
        <header className="sticky top-0 z-30 bg-linear-to-b from-sand via-sand/90 to-sand/0">
          <div className="mx-auto flex h-16 w-full max-w-md items-center justify-between gap-2 px-4">
            <IconButton aria-label="Về sảnh" onClick={() => go("lobby")}>
              <X className="h-4.5 w-4.5" strokeWidth={2.2} />
            </IconButton>
            {view === "pair" ? (
              <div
                ref={setHeaderSlot}
                className="flex min-w-0 flex-1 items-center justify-between gap-2"
              />
            ) : (
              <>
                <div className="mr-auto flex h-11 min-w-0 items-center gap-2 rounded-full border border-hairline bg-paper pl-1 pr-4 shadow-row">
                  {game ? (
                    <span
                      style={{ backgroundColor: game.tint }}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full p-1"
                    >
                      <GameArt art={game.art} className="max-h-full max-w-full object-contain" eager />
                    </span>
                  ) : null}
                  <h1 className={`truncate font-sans text-[13px] font-bold ${game ? "" : "pl-3"}`}>
                    {game?.title ?? "Góc khách lưu trú"}
                  </h1>
                </div>
                {isOffline ? (
                  <WifiOff aria-label="Đang chơi offline" className="h-4 w-4 shrink-0 text-match" />
                ) : null}
                <IconButton
                  aria-label={shareFeedback ?? "Gửi link cho người ấy"}
                  onClick={() => void handleQuickShare()}
                >
                  {shareFeedback ? (
                    <Check className="fp-stamp h-4.5 w-4.5 text-match" strokeWidth={2.6} />
                  ) : (
                    <Send className="h-4.5 w-4.5 text-accent" strokeWidth={2.2} />
                  )}
                </IconButton>
              </>
            )}
          </div>
        </header>
      ) : null}

      <main key={view} className={`flex-1 overflow-x-clip ${view === "lobby" ? "" : "fp-fade"}`}>
        {view === "lobby" ? (
          <LobbyView
            qrContext={qrContext}
            isOffline={isOffline}
            shareFeedback={shareFeedback}
            onQuickShare={() => void handleQuickShare()}
            onSelectView={go}
            onPair={() => pairUp("compatibility-quiz")}
          />
        ) : (
          <LazyScreen
            part={VIEWS[view]}
            props={{
              qrContext,
              invite,
              gameId: pairGame,
              headerSlot,
              onPair: () => pairUp(view as PairGameId),
              onLeave: () => {
                setInvite(null);
                go("lobby");
              },
            }}
          />
        )}
      </main>
    </div>
  );
}
