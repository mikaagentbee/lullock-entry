// Lullock's world: one slow ring, six dream motes, and the light that dims as they
// settle. There is no score, no timer and no fail state — the only progress is the
// room getting darker and quieter, and the session ends on a breathing cue.
import { BREATH, DIM, FIELD, GLYPHS, HUES, MOTES, RING, SETTLE_PAUSE, STEP, TURN } from './config.js';
import { arcTo, smooth } from './random.js';

export const EVENT_SETTLE = 1;
export const EVENT_BREATH = 2;
export const EVENT_NIGHT = 4;

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATH = 'breath';
export const PHASE_NIGHT = 'night';

/** Slot angles: evenly spaced around the ring, the first at the top. */
export function slotAngle(index) {
  return -Math.PI / 2 + (index * Math.PI * 2) / MOTES;
}

export function createWorld(random) {
  const state = {
    phase: PHASE_TITLE,
    time: 0,
    ringAngle: 0,
    ringVel: 0,
    dim: DIM.start,
    settledCount: 0,
    motes: [],
    stars: [],
    fireflies: [],
    breathTime: 0,
    pauseTime: 0,
  };

  function reset() {
    state.phase = PHASE_TITLE;
    state.time = 0;
    state.ringAngle = 0;
    state.ringVel = 0;
    state.dim = DIM.start;
    state.settledCount = 0;
    state.breathTime = 0;
    state.pauseTime = 0;
    state.motes = [];
    for (let index = 0; index < MOTES; index += 1) {
      // Each mote starts well away from its slot, so the first turns are long and slow.
      let offset = (random() * 2 - 1) * 2.4;
      if (Math.abs(offset) < 0.7) offset = offset < 0 ? -0.9 - random() * 0.8 : 0.9 + random() * 0.8;
      state.motes.push({
        index,
        glyph: GLYPHS[index],
        hue: HUES[index],
        slot: slotAngle(index),
        offset,
        settled: false,
        bobPhase: random() * Math.PI * 2,
        settlePulse: 0,
      });
    }
    state.stars = [];
    for (let index = 0; index < 90; index += 1) {
      state.stars.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height * 0.62,
        r: 0.6 + random() * 1.5,
        phase: random() * Math.PI * 2,
      });
    }
    state.fireflies = [];
    for (let index = 0; index < 12; index += 1) {
      state.fireflies.push({
        x: 120 + random() * (FIELD.width - 240),
        y: 480 + random() * 180,
        phase: random() * Math.PI * 2,
        drift: 0.12 + random() * 0.2,
      });
    }
  }

  /** Where a mote sits right now: on the ring, carried by its turn, until it settles. */
  function moteAngle(mote) {
    return mote.settled ? mote.slot : state.ringAngle + mote.offset;
  }

  /**
   * Advance the world one fixed step. `targetVel` is the ring speed the player asks
   * for (radians per second, 0 when still); the ring eases toward it, never jumps.
   * Returns a bitmask of EVENT_* moments for the main loop to sound or announce.
   */
  function step(dt, targetVel) {
    let events = 0;
    state.time += dt;
    const clamped = Math.max(-TURN.maxSpeed, Math.min(TURN.maxSpeed, targetVel));
    const diff = clamped - state.ringVel;
    const accelStep = TURN.accel * dt;
    state.ringVel += Math.max(-accelStep, Math.min(accelStep, diff));
    state.ringAngle += state.ringVel * dt;

    if (state.phase === PHASE_PLAY) {
      // A mote settles when it drifts onto its slot while the ring is nearly still.
      for (const mote of state.motes) {
        if (mote.settled) continue;
        const gap = arcTo(moteAngle(mote), mote.slot);
        if (Math.abs(gap) < TURN.snapAngle && Math.abs(state.ringVel) < TURN.settleSpeed) {
          mote.settled = true;
          mote.settlePulse = 1;
          state.settledCount += 1;
          events |= EVENT_SETTLE;
        }
      }
      for (const mote of state.motes) {
        if (mote.settlePulse > 0) mote.settlePulse = Math.max(0, mote.settlePulse - dt * 0.5);
      }
      if (state.settledCount >= MOTES) {
        state.pauseTime += dt;
        if (state.pauseTime >= SETTLE_PAUSE) {
          state.phase = PHASE_BREATH;
          state.breathTime = 0;
          events |= EVENT_BREATH;
        }
      }
    }

    if (state.phase === PHASE_BREATH) {
      state.breathTime += dt;
      if (state.breathTime >= BREATH.count * (BREATH.secondsIn + BREATH.secondsOut)) {
        state.phase = PHASE_NIGHT;
        events |= EVENT_NIGHT;
      }
    }

    // The light eases toward its target — one notch darker per settled mote — at a
    // slow fixed rate, so the dimming is always a glide, never a step.
    const dimTarget = DIM.start - (state.settledCount / MOTES) * (DIM.start - DIM.end);
    const dimStep = DIM.easePerSecond * dt;
    state.dim += Math.max(-dimStep, Math.min(dimStep, dimTarget - state.dim));
    return events;
  }

  /** 0..1 through the current breath, and whether it is an in-breath. */
  function breath() {
    const cycle = BREATH.secondsIn + BREATH.secondsOut;
    const t = state.breathTime % cycle;
    if (t < BREATH.secondsIn) return { inhale: true, phase: smooth(t / BREATH.secondsIn) };
    return { inhale: false, phase: smooth((t - BREATH.secondsIn) / BREATH.secondsOut) };
  }

  function breathsDone() {
    const cycle = BREATH.secondsIn + BREATH.secondsOut;
    return Math.min(BREATH.count, Math.floor(state.breathTime / cycle));
  }

  reset();
  return { state, reset, step, moteAngle, breath, breathsDone };
}
