let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

export function playTone(
  frequency: number,
  durationMs: number,
  type: OscillatorType = "sine",
  volume = 0.08
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + durationMs / 1000
    );

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch {
    // Gracefully ignore audio errors on restricted mobile browsers
  }
}

export function playTickSound(urgent = false): void {
  playTone(urgent ? 880 : 560, urgent ? 70 : 55, "triangle", urgent ? 0.1 : 0.06);
}

export function playBoomSound(): void {
  playTone(130, 380, "sawtooth", 0.14);
  setTimeout(() => playTone(82, 420, "triangle", 0.12), 70);
}

export function playMatchChime(): void {
  playTone(587.33, 120, "sine", 0.07);
  setTimeout(() => playTone(880, 180, "sine", 0.07), 90);
}

/** Short vibration on phones that support it. iPhones ignore it. */
export function buzz(pattern: number | number[]): void {
  if (typeof navigator.vibrate === "function") navigator.vibrate(pattern);
}
