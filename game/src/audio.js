// Tiny WebAudio voice for Wheelwright's Tide: the chapel bell, parcel
// thunks, lamp clicks and a soft tide wash. No files, no network.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  bell() { // the great chapel bell that turns the town
    tone(196, 2.4, 'sine', 0.22); tone(294, 1.8, 'sine', 0.12); tone(392, 1.2, 'triangle', 0.08);
  },
  collect() { tone(523, 0.16, 'triangle', 0.14); tone(784, 0.22, 'triangle', 0.12, 0.09); },
  deliver() { tone(659, 0.18, 'triangle', 0.14); tone(880, 0.3, 'triangle', 0.14, 0.1); this.bell(); },
  lamp() { tone(1175, 0.12, 'sine', 0.1); },
  cat() { tone(880, 0.14, 'sine', 0.1); tone(1047, 0.2, 'sine', 0.09, 0.1); },
  splash() { tone(220, 0.25, 'sine', 0.06); tone(174, 0.3, 'sine', 0.05, 0.08); },
  front() { // a weather front rolling over the harbour: low wash, then wind
    tone(146, 1.6, 'sine', 0.07); tone(220, 1.2, 'triangle', 0.045, 0.18);
    tone(330, 0.9, 'sine', 0.03, 0.42);
  },
  festival() { // lanterns up: the bell, answered by the whole town
    this.bell();
    [523, 659, 784, 1047].forEach((freq, i) => tone(freq, 0.7, 'triangle', 0.09, 0.22 + i * 0.16));
  },
  denied() { tone(165, 0.22, 'square', 0.05); },
  toggleMute() { muted = !muted; return muted; },
};
