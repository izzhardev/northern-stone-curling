export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) ctx = new Ctx();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function beep({ freq = 440, dur = 0.08, type = 'sine', gain = 0.04, slide = 0 }) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.linearRampToValueAtTime(freq + slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); },
    throwStone() { beep({ freq: 180, dur: 0.12, type: 'triangle', gain: 0.05, slide: 60 }); },
    hit() { beep({ freq: 220, dur: 0.07, type: 'square', gain: 0.035, slide: -80 }); },
    score() { beep({ freq: 660, dur: 0.16, type: 'sine', gain: 0.05, slide: 120 }); },
    sweep() { beep({ freq: 320, dur: 0.03, type: 'sawtooth', gain: 0.01, slide: 30 }); },
  };
}
