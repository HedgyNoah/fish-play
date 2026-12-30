import { useEffect, useState, type ComponentType } from "react";
import type { LazyPart } from "../lib/lazyPart.ts";
import { BigButton } from "./ui.tsx";

/** Shows a screen as soon as its file is here, which after the first seconds is at once. */
export function LazyScreen<P extends object>({ part, props }: { part: LazyPart<P>; props: P }) {
  const [View, setView] = useState<ComponentType<P> | undefined>(() => part.current);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (View || failed) return;
    part.load().then(
      () => setView(() => part.current),
      () => setFailed(true)
    );
  }, [View, failed]);

  if (View) return <View {...props} />;
  if (!failed) return <div className="fp-screen" />;
  return (
    <div className="fp-screen mx-auto flex w-full max-w-md flex-col items-center justify-center px-4 text-center">
      <h2 className="text-[26px] leading-tight text-ink">Mạng yếu quá</h2>
      <p className="mb-6 mt-3 text-[15px] leading-relaxed text-muted">Trò này chưa tải xong. Thử lại nhé.</p>
      <BigButton onClick={() => setFailed(false)}>Thử lại</BigButton>
    </div>
  );
}
