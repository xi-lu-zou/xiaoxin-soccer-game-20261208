// Sunset Strikers — all sound is synthesised with WebAudio, no audio files.
// A kick thump, a referee whistle, a crowd cheer and a UI click.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let cheerNodes = [];

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  // Call from the first user gesture so the browser unlocks audio.
  function unlock() {
    if (ensure() && ctx.state === 'suspended') ctx.resume();
  }

  function tone(freqStart, freqEnd, seconds, type, volume, when = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, volume, filterFreq, when = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + seconds);
    return { src, gain };
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    kick(power = 0.5) {
      tone(150 + power * 60, 55, 0.12, 'sine', 0.5 + power * 0.4);
      noise(0.06, 0.25, 900);
    },
    save() {
      // Glove thump plus the crowd's "oooh".
      tone(180, 70, 0.14, 'sine', 0.5);
      noise(0.5, 0.18, 600);
      tone(420, 300, 0.5, 'sine', 0.05, 0.05);
    },
    pass() {
      tone(320, 210, 0.07, 'triangle', 0.25);
    },
    whistle(kind = 'short') {
      // A pea whistle is roughly a loud 2.2 kHz tone with a fast warble.
      const blows = kind === 'fulltime' ? [0, 0.35, 0.7] : kind === 'goal' ? [0, 0.3] : [0];
      const len = kind === 'fulltime' ? 0.3 : 0.22;
      for (const start of blows) {
        tone(2350, 2150, len, 'square', 0.12, start);
        tone(2470, 2280, len, 'square', 0.08, start);
      }
    },
    cheer() {
      // Crowd roar: a long band of noise plus a few rising voices.
      noise(2.4, 0.5, 1100);
      noise(1.6, 0.3, 700, 0.15);
      tone(520, 880, 0.5, 'sine', 0.06, 0.1);
      tone(660, 990, 0.5, 'sine', 0.05, 0.25);
    },
    groan() {
      noise(1.1, 0.22, 500);
      tone(300, 180, 0.7, 'sawtooth', 0.04);
    },
    click() {
      tone(700, 500, 0.05, 'triangle', 0.2);
    },
  };
}
