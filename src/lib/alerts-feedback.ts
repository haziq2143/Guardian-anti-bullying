"use client";

/**
 * Plays a gentle two-note sine alert chime via Web Audio API when enabled in user settings.
 */
export function playSubtleAlertChime(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(0.09, now + startOffset + 0.03);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + startOffset + duration
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.02);
    };

    playTone(587.33, 0, 0.18); // D5
    playTone(880, 0.16, 0.24); // A5
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 800);
    return true;
  } catch {
    return false;
  }
}

/**
 * Fires a real OS/browser Notification when browser notifications are enabled and permitted.
 */
export function sendBrowserNotification(title: string, body: string): boolean {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return false;
  }
  if (Notification.permission !== "granted") return false;
  try {
    new Notification(title, {
      body,
      tag: "guardian-sos-update",
    });
    return true;
  } catch {
    return false;
  }
}
