import type { CSSProperties } from "react";
import type { PlayAsset } from "../lib/playAssets.ts";

interface GameArtProps {
  art: PlayAsset;
  className?: string;
  style?: CSSProperties;
  /** Leave empty for decorative art; set when the image carries meaning. */
  alt?: string;
  eager?: boolean;
  fetchPriority?: "low";
}

/** Decorative pack illustration: sized by CSS, aspect reserved by w/h. */
export function GameArt({ art, className, style, alt = "", eager, fetchPriority }: GameArtProps) {
  return (
    <img
      src={art.src}
      width={art.w}
      height={art.h}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={fetchPriority}
      draggable={false}
      className={`select-none pointer-events-none ${className ?? ""}`}
      style={style}
    />
  );
}

interface AnimatedArtProps extends GameArtProps {
  /** Static fallback shown when the guest prefers reduced motion. */
  still: PlayAsset;
}

/** A pack GIF that falls back to a still image under prefers-reduced-motion. */
export function AnimatedArt({ art, still, className, style, alt = "" }: AnimatedArtProps) {
  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={still.src} />
      <GameArt art={art} className={className} style={style} alt={alt} eager />
    </picture>
  );
}
