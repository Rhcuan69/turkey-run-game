// The screenshot scenes behind ?shot=start|play|win|end. Each one plays the
// real rules forward from a fresh world for a fixed stretch, steered by a
// simple autopilot (jump the next jumpable obstacle, duck under a knife, run
// clean otherwise), so the frame is what a real game looks like and the same
// seed always gives the same frame.

import { STEP, TURKEY } from './config.js';
import { EVENT_OVER, EVENT_WIN, KIND_KNIFE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;
const WIN_LIMIT_SECONDS = 900;

/** The autopilot's controls for one step: jump, duck, or run clean.
 * `late` shrinks the jump window: the end scene's pilot jumps too late, as a
 * hurried player does, so it is caught out once the farm speeds up. */
function autopilot(state, late) {
  const player = state.turkey;
  let jump = false;
  let duck = false;
  // A knife at head height first: ducking under it beats jumping into it,
  // so while one is overhead the pilot never jumps.
  let knifeNear = false;
  for (const o of state.obstacles) {
    if (!o.active || o.kind !== KIND_KNIFE) continue;
    if (o.x < player.x + TURKEY.width + 200 && o.x + o.width > player.x - 20) knifeNear = true;
  }
  if (knifeNear) duck = true;
  for (const o of state.obstacles) {
    if (!o.active) continue;
    if (o.kind === KIND_KNIFE || o.kind === 'mud') continue;
    // A jumpable obstacle close ahead: jump once, from the ground, timed so
    // the turkey is still rising when the obstacle reaches it — under a fifth
    // of a second of travel ahead — and lands after it has passed under.
    const ahead = o.x - (player.x + TURKEY.width);
    if (!knifeNear && !player.ducking && player.onGround && ahead < state.speed * 0.18 * late && ahead > -o.width) jump = true;
  }
  return { jump, duck };
}

/**
 * Set `world` to the named scene (start, play, win or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'win') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, 0, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'win' ? WIN_LIMIT_SECONDS : PLAY_SECONDS;
  const late = name === 'end' ? 0.4 : 1;
  let events = 0;
  for (let index = 0; index < limit / STEP; index += 1) {
    const controls = autopilot(world.state, late);
    events = world.step(STEP, 0, controls.jump, controls.duck, false);
    if (events & EVENT_OVER || events & EVENT_WIN) break;
  }
  if (world.state.escaped) return { screen: SCREEN_WIN, best: world.state.score };
  const over = world.state.caught || world.state.lives <= 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
