// Star Shepherd's rules and state, with no drawing and no browser in it: the
// shepherd's skiff, pools of falling stars, comets and moon pearls, the
// sparks they burst into, spawning, collisions, the combo chain, score,
// lives and waves. step() advances one fixed step and returns what happened
// as bit flags, so the caller can react (sound, announcements) without the
// world knowing about screens. Nothing here allocates after createWorld.
import { COMBO, COMET, FIELD, GRAZE, LIVES, PEARL, POOL_SIZE, SKIFF, SPARK_POOL, STAR, WARD, WAVE } from './config.js';

export const KIND_STAR = 0;
export const KIND_COMET = 1;
export const KIND_PEARL = 2;
export const KIND_WARD = 3;

export const EVENT_STAR = 1;
export const EVENT_PEARL = 2;
export const EVENT_HIT = 4;
export const EVENT_WAVE = 8;
export const EVENT_OVER = 16;
export const EVENT_GRAZE = 32;
export const EVENT_SHIELD = 64;
export const EVENT_WARD = 128;

/** Circle against rectangle: does the falling thing touch the skiff's lantern glow? */
function touches(item, rect) {
  const nearX = Math.min(rect.x + rect.width, Math.max(rect.x, item.x));
  const nearY = Math.min(rect.y + rect.height, Math.max(rect.y, item.y));
  const dx = item.x - nearX;
  const dy = item.y - nearY;
  return dx * dx + dy * dy <= item.radius * item.radius;
}

export function createWorld(random) {
  const skiff = {
    x: 0,
    y: FIELD.groundY - SKIFF.height,
    width: SKIFF.width,
    height: SKIFF.height,
    invulnerable: 0,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_STAR, x: 0, y: 0, vx: 0, vy: 0, radius: 0, swayPhase: 0, swaySpeed: 0, grazed: false });
  }
  const sparks = [];
  for (let index = 0; index < SPARK_POOL; index += 1) {
    sparks.push({ active: false, kind: KIND_STAR, x: 0, y: 0, vx: 0, vy: 0, life: 0, span: 1, size: 2 });
  }
  const state = {
    skiff,
    items,
    sparks,
    score: 0,
    lives: LIVES,
    wave: 1,
    elapsed: 0,
    chain: 0,
    chainTimer: 0,
    starTimer: 0,
    cometTimer: 0,
    pearlTimer: 0,
    wardTimer: 0,
    /** True while a caught ward bell's ring still guards the skiff. */
    shield: false,
    /** The skiff's lean, -1..1, from how hard it is steering; the renderer tilts by it. */
    skiffTilt: 0,
    /** The score the last catch added, and where: the renderer floats it up from the catch. */
    lastGain: 0,
    gainX: 0,
    gainY: 0,
    gainTimer: 0,
  };

  function reset() {
    skiff.x = (FIELD.width - skiff.width) / 2;
    skiff.invulnerable = 0;
    for (const item of items) item.active = false;
    for (const spark of sparks) spark.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.chain = 0;
    state.chainTimer = 0;
    state.starTimer = STAR.interval;
    state.cometTimer = COMET.interval;
    state.pearlTimer = PEARL.every;
    state.wardTimer = WARD.every;
    state.shield = false;
    state.skiffTilt = 0;
    state.lastGain = 0;
    state.gainTimer = 0;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function burst(x, y, kind, count, speed) {
    let made = 0;
    for (let index = 0; index < sparks.length && made < count; index += 1) {
      const spark = sparks[index];
      if (spark.active) continue;
      const angle = random() * Math.PI * 2;
      const pace = speed * (0.3 + random() * 0.7);
      spark.active = true;
      spark.kind = kind;
      spark.x = x;
      spark.y = y;
      spark.vx = Math.cos(angle) * pace;
      spark.vy = Math.sin(angle) * pace - 40;
      spark.span = 0.45 + random() * 0.5;
      spark.life = spark.span;
      spark.size = 1.6 + random() * 2.6;
      made += 1;
    }
  }

  function spawn(kind) {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = kind;
    item.grazed = false;
    item.swayPhase = random() * Math.PI * 2;
    item.swaySpeed = 1.2 + random() * 1.4;
    if (kind === KIND_STAR) {
      item.radius = STAR.radius;
      item.x = 30 + random() * (FIELD.width - 60);
      item.y = -item.radius;
      item.vx = 0;
      item.vy = STAR.speed + STAR.speedPerWave * (state.wave - 1) + random() * STAR.speedJitter;
    } else if (kind === KIND_COMET) {
      item.radius = COMET.radius;
      item.x = 30 + random() * (FIELD.width - 60);
      item.y = -item.radius;
      item.vx = (random() * 2 - 1) * COMET.slant;
      item.vy = COMET.speed + COMET.speedPerWave * (state.wave - 1) + random() * COMET.speedJitter;
    } else if (kind === KIND_PEARL) {
      item.radius = PEARL.radius;
      item.x = 60 + random() * (FIELD.width - 120);
      item.y = -item.radius;
      item.vx = 0;
      item.vy = PEARL.speed;
    } else {
      item.radius = WARD.radius;
      item.x = 60 + random() * (FIELD.width - 120);
      item.y = -item.radius;
      item.vx = 0;
      item.vy = WARD.speed;
    }
  }

  function starInterval() {
    return Math.max(STAR.minInterval, STAR.interval * STAR.intervalScale ** (state.wave - 1));
  }

  function cometInterval() {
    return Math.max(COMET.minInterval, COMET.interval * COMET.intervalScale ** (state.wave - 1));
  }

  function stepSparks(dt) {
    for (let index = 0; index < sparks.length; index += 1) {
      const spark = sparks[index];
      if (!spark.active) continue;
      spark.life -= dt;
      if (spark.life <= 0) {
        spark.active = false;
        continue;
      }
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.vy += 260 * dt;
    }
  }

  /**
   * One fixed step. `control` is { direction, pointerX }: a held key steers
   * outright; with no key held the skiff eases toward pointerX (its centre)
   * when the pointer has been seen. With `harmless` set (the title screen's
   * backdrop) things fall and sparkle but nothing touches the skiff and
   * nothing scores.
   */
  function step(dt, control, harmless) {
    let events = 0;
    state.elapsed += dt;
    const wave = 1 + Math.floor(state.elapsed / WAVE.seconds);
    if (wave !== state.wave) {
      state.wave = wave;
      events |= EVENT_WAVE;
    }

    const beforeX = skiff.x;
    if (control.direction !== 0) {
      skiff.x += control.direction * SKIFF.speed * dt;
    } else if (control.pointerX !== null && control.pointerX !== undefined) {
      const centre = skiff.x + skiff.width / 2;
      const glide = 1 - Math.exp(-SKIFF.pointerEase * dt);
      skiff.x += (control.pointerX - centre) * glide;
    }
    skiff.x = Math.min(FIELD.width - skiff.width, Math.max(0, skiff.x));
    // The lean follows the steering, eased so it settles instead of snapping.
    const lean = Math.max(-1, Math.min(1, (skiff.x - beforeX) / Math.max(1, SKIFF.speed * dt)));
    state.skiffTilt += (lean - state.skiffTilt) * Math.min(1, dt * 10);
    if (skiff.invulnerable > 0) skiff.invulnerable = Math.max(0, skiff.invulnerable - dt);

    if (state.chainTimer > 0) {
      state.chainTimer -= dt;
      if (state.chainTimer <= 0) state.chain = 0;
    }
    if (state.gainTimer > 0) state.gainTimer -= dt;

    state.starTimer -= dt;
    if (state.starTimer <= 0) {
      spawn(KIND_STAR);
      state.starTimer += starInterval() * (0.7 + random() * 0.6);
    }
    state.cometTimer -= dt;
    if (state.cometTimer <= 0) {
      spawn(KIND_COMET);
      state.cometTimer += cometInterval() * (0.7 + random() * 0.6);
    }
    state.pearlTimer -= dt;
    if (state.pearlTimer <= 0) {
      spawn(KIND_PEARL);
      state.pearlTimer += PEARL.every + (random() * 2 - 1) * PEARL.jitter;
    }
    state.wardTimer -= dt;
    if (state.wardTimer <= 0) {
      spawn(KIND_WARD);
      state.wardTimer += WARD.every + (random() * 2 - 1) * WARD.jitter;
    }

    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      if (!item.active) continue;
      item.swayPhase += item.swaySpeed * dt;
      item.x += (item.vx + (item.kind === KIND_STAR ? Math.sin(item.swayPhase) * STAR.sway : 0)) * dt;
      item.y += item.vy * dt;
      if (item.x < item.radius) item.x = item.radius;
      if (item.x > FIELD.width - item.radius) item.x = FIELD.width - item.radius;
      if (item.y - item.radius > FIELD.groundY) {
        item.active = false;
        // A star that reaches the ground unwatched is lost: the chain cools.
        if (item.kind === KIND_STAR && !harmless) {
          state.chain = 0;
          state.chainTimer = 0;
        }
        continue;
      }
      if (harmless) continue;
      // A comet that slips past the skiff's edge, close but untouched, pays a graze.
      if (item.kind === KIND_COMET && !item.grazed && skiff.invulnerable === 0
        && item.y - item.radius > skiff.y + skiff.height) {
        const centre = skiff.x + skiff.width / 2;
        if (Math.abs(item.x - centre) < skiff.width / 2 + item.radius + GRAZE.reach) {
          item.grazed = true;
          state.score += GRAZE.points;
          state.lastGain = GRAZE.points;
          state.gainX = item.x;
          state.gainY = skiff.y - 14;
          state.gainTimer = 0.9;
          events |= EVENT_GRAZE;
          burst(item.x, skiff.y, KIND_STAR, 4, 120);
        }
        continue;
      }
      if (!touches(item, skiff)) continue;
      if (item.kind === KIND_COMET) {
        if (skiff.invulnerable === 0) {
          item.active = false;
          if (state.shield) {
            // The ward bell's ring takes the hit: the comet bursts, no lantern is lost.
            state.shield = false;
            burst(item.x, item.y, KIND_WARD, 18, 230);
            skiff.invulnerable = 1;
            events |= EVENT_SHIELD;
          } else {
            burst(item.x, item.y, KIND_COMET, 16, 240);
            state.lives -= 1;
            state.chain = 0;
            state.chainTimer = 0;
            skiff.invulnerable = SKIFF.invulnerable;
            events |= EVENT_HIT;
            if (state.lives === 0) {
              events |= EVENT_OVER;
              break;
            }
          }
        }
        continue;
      }
      item.active = false;
      if (item.kind === KIND_WARD) {
        if (state.shield) state.score += WARD.points;
        state.shield = true;
        state.lastGain = WARD.points;
        state.gainX = item.x;
        state.gainY = item.y - 18;
        state.gainTimer = 0.9;
        events |= EVENT_WARD;
        burst(item.x, item.y, KIND_WARD, 14, 180);
        continue;
      }
      if (item.kind === KIND_STAR) {
        state.chain += 1;
        state.chainTimer = COMBO.window;
        const gain = STAR.points * Math.min(state.chain, COMBO.cap);
        state.score += gain;
        state.lastGain = gain;
        events |= EVENT_STAR;
        burst(item.x, item.y, KIND_STAR, 10, 170);
      } else {
        state.chainTimer = COMBO.window;
        state.score += PEARL.points;
        state.lastGain = PEARL.points;
        events |= EVENT_PEARL;
        burst(item.x, item.y, KIND_PEARL, 18, 200);
      }
      state.gainX = item.x;
      state.gainY = item.y - 18;
      state.gainTimer = 0.9;
    }

    stepSparks(dt);
    return events;
  }

  reset();
  return { state, reset, step };
}
