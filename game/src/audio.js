// Sproutwick — a four-season gardening game.
// Tiny synthesized sounds (WebAudio, no assets): a pop for planting, a splash for
// watering, a chime for harvest, a ding for coins, a low thud for a denied action.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type, gain, when = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }
  function noise(dur, gain, freq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const amp = ac.createGain();
    amp.gain.value = gain;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(ac.destination);
    src.start(t0);
  }
  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    plant() { tone(520, 0.09, 'sine', 0.12); tone(780, 0.08, 'sine', 0.08, 0.05); },
    water() { noise(0.35, 0.1, 900); },
    harvest() { tone(660, 0.1, 'triangle', 0.12); tone(880, 0.12, 'triangle', 0.12, 0.07); tone(1320, 0.16, 'sine', 0.08, 0.14); },
    buy() { tone(990, 0.08, 'square', 0.05); tone(1320, 0.1, 'square', 0.05, 0.06); },
    weed() { noise(0.12, 0.12, 500); tone(220, 0.1, 'sine', 0.1); },
    deny() { tone(160, 0.16, 'sawtooth', 0.07); },
    day() { tone(523, 0.12, 'sine', 0.1); tone(784, 0.18, 'sine', 0.1, 0.1); },
    over() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.13)); },
  };
}
