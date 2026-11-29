// The sound of Lullock: one soft pad that plays from the first touch and only ever
// gets quieter as the session dims, plus a short low chime when a mote settles and a
// slow swell that follows the breathing cue. Everything is synthesised in the page
// with WebAudio — no sound files, no network — and every call is guarded, so a
// browser that cannot make sound simply plays silent.
export function createAudio() {
  let ctx = null;
  let master = null;
  let padGain = null;
  let breathGain = null;
  let started = false;

  /** Build the audio graph on the first user gesture (browsers forbid sound before one). */
  function ensure() {
    if (started) return true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      // The pad: two low sines a fifth apart through a dark low-pass filter, with a
      // very slow tremolo so it breathes instead of sitting flat.
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.connect(master);
      padGain = ctx.createGain();
      padGain.gain.value = 1;
      padGain.connect(filter);
      for (const [freq, level] of [[110, 0.5], [164.81, 0.3], [220, 0.16]]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const g = ctx.createGain();
        g.gain.value = level;
        osc.connect(g);
        g.connect(padGain);
        osc.start();
      }
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.25;
      lfo.connect(lfoGain);
      lfoGain.connect(padGain.gain);
      lfo.start();
      // The breathing swell: a single very low sine whose gain follows the breath.
      breathGain = ctx.createGain();
      breathGain.gain.value = 0;
      breathGain.connect(master);
      const breathOsc = ctx.createOscillator();
      breathOsc.type = 'sine';
      breathOsc.frequency.value = 55;
      breathOsc.connect(breathGain);
      breathOsc.start();
      started = true;
      return true;
    } catch {
      return false;
    }
  }

  return {
    /** Call from any gesture handler; harmless when sound is unavailable. */
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    /** The pad's loudness follows the light: full at the start, a whisper by the end. */
    setDim(dim) {
      if (!started) return;
      try {
        const level = 0.085 * (1 - 0.78 * (1 - dim));
        master.gain.setTargetAtTime(level, ctx.currentTime, 1.2);
      } catch {
        // A closed context after tab changes: stay silent rather than throw.
      }
    },
    /** One soft chime when a mote settles: two notes, low and lower, fading slowly. */
    chime() {
      if (!started) return;
      try {
        const now = ctx.currentTime;
        for (const [freq, when, level] of [[659.25, 0, 0.05], [523.25, 0.12, 0.035]]) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0, now + when);
          g.gain.linearRampToValueAtTime(level, now + when + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, now + when + 1.8);
          osc.connect(g);
          g.connect(master);
          osc.start(now + when);
          osc.stop(now + when + 2);
        }
      } catch {
        // Sound is decoration: never let it break the game.
      }
    },
    /** The breathing swell follows the breath: in while the circle grows, out as it shrinks. */
    setBreath(phase) {
      if (!started) return;
      try {
        breathGain.gain.setTargetAtTime(0.05 * phase, ctx.currentTime, 0.8);
      } catch {
        // Stay silent rather than throw.
      }
    },
    /** Fade everything out at good night. */
    sleep() {
      if (!started) return;
      try {
        master.gain.setTargetAtTime(0, ctx.currentTime, 2.5);
        breathGain.gain.setTargetAtTime(0, ctx.currentTime, 1.5);
      } catch {
        // Stay silent rather than throw.
      }
    },
  };
}
