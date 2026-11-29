// The screenshot scenes behind ?shot=start|mid|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot that turns the ring toward the nearest unsettled mote and slows as it
// nears the slot, so the frame is what a short game really looks like and the same
// seed always gives the same frame. The three scenes are the session as it goes:
// bright at the start, dimmed halfway, and the closing breathing cue.
import { STEP } from './config.js';
import { arcTo } from './random.js';
import { PHASE_BREATH, PHASE_NIGHT, PHASE_PLAY } from './world.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
const START_SECONDS = 4;
const LIMIT_SECONDS = 600;

/** The ring speed the autopilot asks for to settle the nearest mote, gently. */
function autopilot(world) {
  const state = world.state;
  let best = null;
  let bestGap = Infinity;
  for (const mote of state.motes) {
    if (mote.settled) continue;
    const angle = world.moteAngle(mote);
    const gap = Math.abs(arcTo(angle, mote.slot));
    if (gap < bestGap) {
      bestGap = gap;
      best = mote;
    }
  }
  if (best === null) return 0;
  const gap = arcTo(world.moteAngle(best), best.slot);
  // Ease in: full gentle speed far away, a crawl as the slot nears, still when on it.
  const wanted = Math.max(-0.55, Math.min(0.55, gap * 1.6));
  return Math.abs(gap) < 0.05 ? 0 : wanted;
}

/**
 * Set `world` to the named scene (start, mid or end; any other name is start) and
 * return the screen to draw over it and the breathing cue to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'mid' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / SAMPLE; index += 1) world.step(SAMPLE, 0);
    return { screen: SCREEN_TITLE, breath: { inhale: true, phase: 0, done: 0 } };
  }
  const target = name === 'end' ? world.state.motes.length : 3;
  world.state.phase = PHASE_PLAY;
  let settled = 0;
  for (let index = 0; index < LIMIT_SECONDS / SAMPLE; index += 1) {
    const events = world.step(SAMPLE, autopilot(world));
    settled = world.state.settledCount;
    if (settled >= target) break;
    if (world.state.phase === PHASE_BREATH || world.state.phase === PHASE_NIGHT) break;
  }
  if (name === 'mid') {
    return { screen: SCREEN_PLAY, breath: { inhale: true, phase: 0, done: 0 } };
  }
  // End scene: let the breathing cue run into the second breath, near its widest,
  // so the circle is big, the words read, and the room is at its dimmest.
  const breathSeconds = 1.6 + 8 + 3;
  for (let index = 0; index < breathSeconds / SAMPLE; index += 1) {
    world.step(SAMPLE, 0);
    if (world.state.phase === PHASE_NIGHT) break;
  }
  const breath = world.breath();
  return {
    screen: world.state.phase === PHASE_NIGHT ? PHASE_NIGHT : SCREEN_BREATH,
    breath: { ...breath, done: world.breathsDone() },
  };
}
