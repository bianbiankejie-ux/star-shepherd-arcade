// Star Shepherd — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 668 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The shepherd's skiff: a small lantern boat that glides along the bottom of the sky. */
export const SKIFF = {
  width: 84,
  height: 30,
  speed: 620,
  /** Seconds of mercy blinking after a comet hit. */
  invulnerable: 1.6,
  /** How fast the skiff eases toward the pointer when the mouse steers. */
  pointerEase: 14,
};

export const LIVES = 3;

/** Golden stars: the flock. Catch one in the lantern glow to score. */
export const STAR = {
  radius: 13,
  speed: 175,
  speedPerWave: 16,
  speedJitter: 70,
  interval: 0.85,
  intervalScale: 0.9,
  minInterval: 0.3,
  points: 10,
  /** Horizontal drift: stars sway as they fall, like slow sparks. */
  sway: 26,
};

/** Red comets: fast, angled, and they cost a lantern when they touch the skiff. */
export const COMET = {
  radius: 15,
  speed: 320,
  speedPerWave: 26,
  speedJitter: 110,
  interval: 1.9,
  intervalScale: 0.88,
  minInterval: 0.55,
  /** Horizontal velocity range: comets slant left or right as they dive. */
  slant: 130,
};

/** A moon pearl: rare, slow, fat with points. One falls every so often. */
export const PEARL = {
  radius: 19,
  speed: 120,
  points: 50,
  /** Average seconds between pearls. */
  every: 14,
  jitter: 6,
};

/** A ward bell: rarer than a pearl. Catch one and its ring shields the skiff from a single comet. */
export const WARD = {
  radius: 14,
  speed: 150,
  points: 25,
  /** Average seconds between ward bells. */
  every: 24,
  jitter: 8,
};

/** Skimming past a comet without touching it: a small reward for nerve. */
export const GRAZE = { points: 2, reach: 22 };

/** Catching stars back to back builds a combo; missing one lets it cool. */
export const COMBO = {
  /** Seconds a catch keeps the chain alive. */
  window: 2.6,
  /** Multiplier cap: a catch is worth points x min(chain, cap). */
  cap: 5,
};

/** Seconds per wave; each new wave the sky falls a little faster. No last wave. */
export const WAVE = { seconds: 15 };

/** How many falling things and sparks can exist at once; pools are allocated once, at boot. */
export const POOL_SIZE = 72;
export const SPARK_POOL = 240;

export const PALETTE = {
  backdrop: '#070a14',
  skyTop: '#0b1026',
  skyBottom: '#1c2a4a',
  hillFar: '#16223c',
  hillNear: '#0e1830',
  ground: '#0a1224',
  skiff: '#ffd98a',
  skiffHull: '#b5772e',
  lantern: '#fff3c4',
  star: '#ffd94d',
  starCore: '#fff6d8',
  comet: '#ff6a55',
  cometCore: '#ffd9a8',
  pearl: '#cfe8ff',
  pearlCore: '#ffffff',
  ward: '#a8e6ff',
  wardCore: '#ffffff',
  spark: '#ffe9a3',
  panel: 'rgba(13, 20, 40, 0.88)',
  panelEdge: '#3d5a8f',
  text: '#f2f5ff',
  muted: '#9fb2d8',
  accent: '#ffd94d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'star-shepherd.best';
