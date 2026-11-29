// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. Everything here is tuned for slowness: the ring never turns
// fast, the scene only ever gets darker and quieter, and nothing can fail.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many dream motes one session settles. */
export const MOTES = 6;

/** The dream ring: centre, radius, and the slot angles (evenly spaced, first at the top). */
export const RING = { cx: 640, cy: 430, radius: 200 };

/** Turning: a gentle top speed, soft acceleration, and the window in which a mote settles. */
export const TURN = {
  maxSpeed: 0.55, // radians per second: one slow turn takes about 11 seconds
  accel: 1.1,
  snapAngle: 0.075, // radians: how close a mote must be to its slot to settle
  settleSpeed: 0.14, // radians per second: the ring must be nearly still to settle
};

/** Light: brightness starts at 1 and eases down as motes settle, never jumping. */
export const DIM = { start: 1, end: 0.4, easePerSecond: 0.35 };

/** The closing breathing cue: slow breaths in and out, then good night. */
export const BREATH = { secondsIn: 4, secondsOut: 4, count: 3 };

/** Seconds of stillness after the last mote settles before the breathing cue begins. */
export const SETTLE_PAUSE = 1.6;

/** One glyph per mote and slot, drawn, never loaded: crescent, star, drop, leaf, wave, dot. */
export const GLYPHS = ['crescent', 'star', 'drop', 'leaf', 'wave', 'dot'];

/** Soft hues for the six motes, in the same order as GLYPHS. */
export const HUES = ['#f6c177', '#a8c8f0', '#9fd8c9', '#c9b8e8', '#f0a8b8', '#e8e0c8'];

/** Dusk palette, low contrast on purpose: readable at full light, still readable dimmed. */
export const PALETTE = {
  skyTop: '#2c2f55',
  skyMid: '#4a4470',
  skyLow: '#7a5f7e',
  horizon: '#c98a6e',
  star: '#f4ead8',
  moon: '#f6ead0',
  moonHalo: '#f6ead0',
  ringTrack: '#8f86b8',
  ringGlow: '#d8cfe8',
  text: '#f2ead9',
  muted: '#c9bdd4',
  breathRing: '#d8cfe8',
  night: '#191830',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
