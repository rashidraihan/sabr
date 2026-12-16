// A calm, soft bell made with the Web Audio API (no sound file to download).
let ctx: AudioContext | null = null;
let loop: number | null = null;

function bell() {
  ctx ??= new AudioContext();
  const c = ctx;
  void c.resume();
  [523.25, 659.25, 783.99].forEach((f, i) => {
    const t = c.currentTime + i * 0.35;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "sine";
    o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 1.7);
  });
}

/** Rings softly every 20 seconds, up to 5 times, until stopped. */
export function startAlarm() {
  stopAlarm();
  let n = 0;
  const ring = () => {
    try {
      bell();
    } catch {
      /* audio unavailable */
    }
    if (++n >= 5) stopAlarm();
  };
  ring();
  loop = window.setInterval(ring, 20000);
}

export function stopAlarm() {
  if (loop !== null) window.clearInterval(loop);
  loop = null;
}
