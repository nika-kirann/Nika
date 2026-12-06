// Tiny synthesized sound effects (Web Audio API) — no audio files or paid assets.
let ctx = null;
let muted = false;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone({ freq, start = 0, duration = 0.15, type = 'sine', volume = 0.18, slideTo }) {
  const ac = audio();
  if (!ac || muted) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

export const sound = {
  setMuted(value) {
    muted = value;
  },
  /** Call from a user gesture once so mobile browsers allow audio. */
  unlock() {
    audio();
  },
  tick() {
    tone({ freq: 880, duration: 0.07, type: 'square', volume: 0.06 });
  },
  finalTick() {
    tone({ freq: 1320, duration: 0.12, type: 'square', volume: 0.08 });
  },
  go() {
    tone({ freq: 523, duration: 0.12, type: 'triangle' });
    tone({ freq: 784, start: 0.1, duration: 0.2, type: 'triangle' });
  },
  submit() {
    tone({ freq: 660, duration: 0.1, type: 'sine', volume: 0.2 });
    tone({ freq: 990, start: 0.08, duration: 0.18, type: 'sine', volume: 0.2 });
  },
  pop() {
    tone({ freq: 400, duration: 0.08, type: 'sine', volume: 0.12, slideTo: 900 });
  },
  error() {
    tone({ freq: 220, duration: 0.18, type: 'sawtooth', volume: 0.07, slideTo: 140 });
  },
  victory() {
    [523, 659, 784, 1047].forEach((f, i) =>
      tone({ freq: f, start: i * 0.12, duration: 0.3, type: 'triangle', volume: 0.18 }),
    );
    tone({ freq: 1568, start: 0.55, duration: 0.5, type: 'sine', volume: 0.12 });
  },
  roundEnd() {
    tone({ freq: 784, duration: 0.15, type: 'triangle' });
    tone({ freq: 587, start: 0.14, duration: 0.25, type: 'triangle' });
  },
};
