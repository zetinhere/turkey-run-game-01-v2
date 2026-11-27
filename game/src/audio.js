// Synthesised sound: no audio files, everything is WebAudio oscillators and
// filtered noise, so the game stays offline and self-contained.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let cricketTimer = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, gain = 0.15, filterFreq = 1200) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  const audio = {
    unlock() { ensure(); audio.startCrickets(); },
    toggleMute() {
      muted = !muted;
      if (muted) audio.stopCrickets();
      else audio.startCrickets();
      return muted;
    },
    get muted() { return muted; },

    pickup() { tone(740, 0.09, 'sine', 0.1); tone(1108, 0.12, 'sine', 0.08, 0.06); },
    key() {
      tone(523, 0.1, 'triangle', 0.12);
      tone(659, 0.1, 'triangle', 0.12, 0.09);
      tone(784, 0.16, 'triangle', 0.12, 0.18);
      tone(1046, 0.22, 'sine', 0.1, 0.27);
    },
    gobble() {
      // A turkey gobble: three fast falling blips.
      for (let i = 0; i < 3; i++) tone(420 - i * 60, 0.09, 'square', 0.06, i * 0.09, 180);
    },
    alert() { tone(196, 0.16, 'sawtooth', 0.1); tone(262, 0.2, 'sawtooth', 0.1, 0.12); },
    bark() { noiseBurst(0.09, 0.2, 900); noiseBurst(0.09, 0.18, 800); },
    caught() {
      tone(330, 0.2, 'sawtooth', 0.12, 0, 110);
      tone(220, 0.35, 'sawtooth', 0.12, 0.18, 55);
    },
    burn() { noiseBurst(0.25, 0.16, 2400); tone(180, 0.2, 'sawtooth', 0.08, 0, 90); },
    win() {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.11));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, i * 0.16));
    },
    startCrickets() {
      if (cricketTimer || muted) return;
      const chirp = () => {
        if (muted) return;
        const ac = ensure();
        if (!ac) return;
        // A faint high cricket chirp every couple of seconds.
        tone(4200 + Math.random() * 600, 0.05, 'sine', 0.012);
        tone(4200 + Math.random() * 600, 0.05, 'sine', 0.01, 0.08);
        cricketTimer = window.setTimeout(chirp, 1400 + Math.random() * 1800);
      };
      chirp();
    },
    stopCrickets() {
      if (cricketTimer) window.clearTimeout(cricketTimer);
      cricketTimer = null;
    },
  };
  return audio;
}
