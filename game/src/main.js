// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, the
// breathing cue and good night — no score, no timer, no fail state anywhere.
//
// ?seed=N fixes the mote pattern. ?shot=start|mid|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_BREATH, EVENT_NIGHT, EVENT_SETTLE, PHASE_BREATH, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { ACTION_AGAIN, ACTION_CONFIRM, createInput } from './input.js';
import { createRenderer, SCREEN_BREATH, SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.breath);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, () => audio.unlock());
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    accumulator += elapsed;
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) {
        screen = SCREEN_PLAY;
        world.state.phase = PHASE_PLAY;
        audio.unlock();
        audio.setDim(world.state.dim);
        announce('Lullock: turn the ring slowly and settle each dream mote into its place.');
      }
    }
    if (actions & ACTION_AGAIN) {
      if (screen === SCREEN_NIGHT) {
        world.reset();
        screen = SCREEN_TITLE;
        announce('Lullock: press Space or tap to begin.');
      }
    }
    // The ring only turns while playing; the breathing cue and good night are still.
    const targetVel = screen === SCREEN_PLAY ? input.targetVelocity() : 0;
    while (accumulator >= STEP) {
      const events = world.step(STEP, targetVel);
      if (events & EVENT_SETTLE) {
        audio.chime();
        audio.setDim(world.state.dim);
        announce(`A dream settled — ${world.state.settledCount} of 6. The room grows a little darker.`);
      }
      if (events & EVENT_BREATH) {
        screen = SCREEN_BREATH;
        announce('All six dreams settled. Breathe in… and out.');
      }
      if (events & EVENT_NIGHT) {
        screen = SCREEN_NIGHT;
        audio.sleep();
        announce('Good night. The dreams are settled.');
      }
      accumulator -= STEP;
    }
    if (screen === SCREEN_BREATH) {
      const breath = world.breath();
      audio.setBreath(breath.inhale ? breath.phase : 1 - breath.phase);
    }
    const breath = world.breath();
    renderer.draw(world.state, screen, { ...breath, done: world.breathsDone() });
    requestAnimationFrame(frame);
  }
  announce('Lullock: a bedtime puzzle. Press Space or tap to begin.');
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
