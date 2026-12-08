// Synthesised sound, no audio files: every effect is built from oscillators
// and filtered noise, so the game loads nothing over the network. The context
// is created on the first user gesture; until then the game is silent.

export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context !== null) return context;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.32;
    master.connect(context.destination);
    return context;
  }

  function tone(frequency, seconds, type, gainValue, slideTo) {
    const ctx = ensure();
    if (ctx === null) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo !== undefined) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start();
    oscillator.stop(ctx.currentTime + seconds);
  }

  function noise(seconds, gainValue, frequency) {
    const ctx = ensure();
    if (ctx === null) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  return {
    // Call from a user gesture so the context is allowed to start.
    unlock() {
      ensure();
    },
    kick(power) {
      tone(150 + power * 60, 0.09, 'sine', 0.5, 60);
      noise(0.05, 0.25, 900);
    },
    whistle(long) {
      const seconds = long ? 0.9 : 0.28;
      tone(2350, seconds, 'square', 0.12);
      tone(2480, seconds, 'square', 0.08);
    },
    goal() {
      // A rising cheer: noise swell plus a little major arpeggio.
      noise(1.4, 0.5, 1200);
      tone(523, 0.5, 'triangle', 0.16);
      window.setTimeout(() => tone(659, 0.5, 'triangle', 0.16), 120);
      window.setTimeout(() => tone(784, 0.7, 'triangle', 0.18), 240);
    },
    bounce() {
      tone(220, 0.05, 'sine', 0.2, 140);
    },
  };
}
