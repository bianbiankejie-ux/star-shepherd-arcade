// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (keep clear of comets, drift toward the lowest star or
// pearl when that is safe), so the frame is what a short game really looks
// like and the same seed always gives the same frame.
import { FIELD, SKIFF, STEP } from './config.js';
import { EVENT_OVER, KIND_COMET } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const FRENZY_SECONDS = 47;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks the way it means to move:
 * the play scene's pilot looks well ahead and keeps all its lanterns; the
 * end scene's looks only a moment ahead, so it is caught out once the sky
 * speeds up, as a hurried player is.
 */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.22;
const SAMPLE = 1 / 30;
/** Extra room, each side, it keeps between the skiff and a comet. */
const MARGIN = 14;

/** Seconds until gliding to `targetX` runs the skiff into a comet; Infinity when it never does. */
function timeToHit(state, targetX, horizon) {
  const skiff = state.skiff;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const glide = 1 - Math.exp(-SKIFF.pointerEase * t);
    const centre = skiff.x + skiff.width / 2 + (targetX - (skiff.x + skiff.width / 2)) * glide;
    const left = centre - skiff.width / 2;
    for (let index = 0; index < state.items.length; index += 1) {
      const item = state.items[index];
      if (!item.active || item.kind !== KIND_COMET) continue;
      const y = item.y + item.vy * t;
      const x = item.x + item.vx * t;
      if (y + item.radius > skiff.y && y - item.radius < skiff.y + skiff.height && x + item.radius > left - MARGIN && x - item.radius < left + skiff.width + MARGIN) return t;
    }
  }
  return Infinity;
}

/**
 * The autopilot's control for one step: aim at the lowest catchable thing,
 * unless a comet is coming for that spot — then aim at the nearby spot that
 * survives longest.
 */
function autopilot(state, horizon) {
  const skiff = state.skiff;
  const centre = skiff.x + skiff.width / 2;
  let prize = null;
  for (let index = 0; index < state.items.length; index += 1) {
    const item = state.items[index];
    if (item.active && item.kind !== KIND_COMET && (prize === null || item.y > prize.y)) prize = item;
  }
  const wanted = prize === null ? FIELD.width / 2 : prize.x;
  if (timeToHit(state, wanted, horizon) === Infinity) return { direction: 0, pointerX: wanted };
  let best = wanted;
  let bestTime = -1;
  for (const offset of [-260, -170, -90, 0, 90, 170, 260]) {
    const candidate = Math.min(FIELD.width - 20, Math.max(20, centre + offset));
    const time = timeToHit(state, candidate, horizon);
    if (time > bestTime) {
      bestTime = time;
      best = candidate;
    }
  }
  return { direction: 0, pointerX: best };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'frenzy') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { direction: 0, pointerX: null }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'frenzy' ? FRENZY_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, horizon), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
