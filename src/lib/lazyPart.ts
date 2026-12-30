import type { ComponentType } from "react";

/** A screen that lives in its own file and is fetched when somebody is about to need it. */
export interface LazyPart<P> {
  /** Undefined until the file is here. */
  current: ComponentType<P> | undefined;
  /** Safe to call again, also after a failure. */
  load: () => Promise<void>;
}

export function lazyPart<P>(fetchPart: () => Promise<ComponentType<P>>): LazyPart<P> {
  const part: LazyPart<P> = {
    current: undefined,
    async load() {
      part.current ??= await fetchPart();
    },
  };
  return part;
}
