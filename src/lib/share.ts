export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

export async function shareFishPlayLink(
  title = "Fish Play — Trò chơi tại phòng | Fish Homestay",
  text = "Vào chơi Deep Talk, Thật hay Thách & mini-game tối nay cùng tớ nè!"
): Promise<ShareOutcome> {
  if (typeof window === "undefined") return "failed";
  const url = window.location.href;

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text, url });
      return "shared";
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return "cancelled";
      }
      // Fall through to clipboard copy if Web Share fails
    }
  }

  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(url);
      return "copied";
    } catch {
      return "failed";
    }
  }

  return "failed";
}
