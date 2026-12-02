// Tiny WebAudio synth: every sound is generated, no audio files ship with the game.

export function makeAudio() {
  let context = null;

  function ensure() {
    if (context === null) {
      const Factory = window.AudioContext || window.webkitAudioContext;
      if (Factory) context = new Factory();
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function blip(frequency, seconds, type, gain, slideTo) {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + seconds);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  }

  return {
    shoot() { blip(880, 0.07, 'square', 0.05, 440); },
    hit() { blip(220, 0.09, 'sawtooth', 0.08, 110); },
    pop() { blip(520, 0.12, 'triangle', 0.12, 90); },
    pickup() { blip(660, 0.14, 'sine', 0.12, 1320); },
    dash() { blip(300, 0.16, 'sine', 0.08, 900); },
    hurt() { blip(160, 0.3, 'sawtooth', 0.16, 50); },
    wave() { blip(440, 0.35, 'triangle', 0.12, 880); },
    over() { blip(392, 0.8, 'triangle', 0.14, 98); },
    unlock() { ensure(); },
  };
}
