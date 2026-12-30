import { useEffect } from "react";

/** Keeps the screen on while people read a card or think about a move. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let over = false;

    // The browser drops the lock whenever the page is hidden, so ask again on return.
    const hold = async () => {
      if (document.hidden) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (over) void next.release();
        else lock = next;
      } catch {
        // Low battery mode refuses. The screen then dims as usual.
      }
    };

    void hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      over = true;
      document.removeEventListener("visibilitychange", hold);
      void lock?.release();
    };
  }, [active]);
}
