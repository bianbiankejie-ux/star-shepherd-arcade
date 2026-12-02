// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin
// filled with the backdrop colour. Everything is drawn with canvas paths —
// a gradient night sky, two hill ridges, glowing stars, comets with trails,
// and the shepherd's little lantern skiff — so the game ships no images.
import { COMBO, FIELD, FONT, LIVES, PALETTE, WAVE } from './config.js';
import { KIND_COMET, KIND_PEARL, KIND_WARD } from './world.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 36, bottom: 76 };
const LANTERN_W = 22;
const LANTERN_H = 30;
const LANTERN_GAP = 10;

/** The decorative starfield and hill ridges are fixed scenery: rolled once, at boot, from their own seed. */
function buildScenery() {
  const random = createRandom(20261202);
  const stars = [];
  for (let index = 0; index < 130; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.groundY * 0.92,
      size: 0.8 + random() * 1.9,
      phase: random() * Math.PI * 2,
      pace: 0.6 + random() * 1.6,
    });
  }
  const ridge = (base, amp, step) => {
    const points = [];
    let y = base;
    for (let x = 0; x <= FIELD.width + step; x += step) {
      y = base + (random() * 2 - 1) * amp;
      points.push({ x, y });
    }
    return points;
  };
  // Soft nebula clouds: big, faint, and slow — depth behind the falling sky.
  const nebulas = [];
  const nebulaColours = ['rgba(96, 78, 178, 0.16)', 'rgba(46, 110, 150, 0.14)', 'rgba(150, 70, 130, 0.10)'];
  for (let index = 0; index < 5; index += 1) {
    nebulas.push({
      x: random() * FIELD.width,
      y: 60 + random() * 380,
      r: 130 + random() * 190,
      colour: nebulaColours[index % nebulaColours.length],
      drift: 2 + random() * 4,
    });
  }
  return { stars, nebulas, far: ridge(FIELD.groundY - 64, 20, 90), near: ridge(FIELD.groundY - 26, 12, 70) };
}

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scenery = buildScenery();
  const scoreLabel = cachedLabel('Score ');
  const waveLabel = cachedLabel('Wave ');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const gainLabel = cachedLabel('+');

  const sky = context.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.75, PALETTE.skyBottom);
  sky.addColorStop(1, PALETTE.ground);

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Field x for a client (CSS pixel) x: the input module steers by this. */
  function toFieldX(clientX) {
    const ratio = window.devicePixelRatio || 1;
    return (clientX * ratio - view.x) / view.scale;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = size + '|' + (weight || '');
    if (!fonts.has(key)) fonts.set(key, `${weight ? weight + ' ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function ridgePath(points) {
    context.beginPath();
    context.moveTo(0, FIELD.height);
    context.lineTo(0, points[0].y);
    for (let index = 1; index < points.length; index += 1) {
      const prev = points[index - 1];
      const point = points[index];
      context.quadraticCurveTo(prev.x, prev.y, (prev.x + point.x) / 2, (prev.y + point.y) / 2);
    }
    context.lineTo(FIELD.width, FIELD.height);
    context.closePath();
  }

  function drawSky(state) {
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of scenery.nebulas) {
      const x = nebula.x + Math.sin(state.elapsed * 0.05 + nebula.r) * nebula.drift * 4;
      const glow = context.createRadialGradient(x, nebula.y, 10, x, nebula.y, nebula.r);
      glow.addColorStop(0, nebula.colour);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = glow;
      context.fillRect(x - nebula.r, nebula.y - nebula.r, nebula.r * 2, nebula.r * 2);
    }
    // Now and then a far shooting star crosses the backdrop, on its own clock.
    const cycle = Math.floor(state.elapsed / 9);
    const phase = state.elapsed - cycle * 9;
    if (phase < 1) {
      const drift = createRandom(cycle * 7919 + 13);
      const startX = 200 + drift() * 800;
      const startY = 40 + drift() * 160;
      const headX = startX + phase * 340;
      const headY = startY + phase * 130;
      const streak = context.createLinearGradient(headX - 90, headY - 35, headX, headY);
      streak.addColorStop(0, 'rgba(230, 240, 255, 0)');
      streak.addColorStop(1, 'rgba(230, 240, 255, ' + (0.75 * (1 - phase)).toFixed(3) + ')');
      context.strokeStyle = streak;
      context.lineWidth = 2;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(headX - 90, headY - 35);
      context.lineTo(headX, headY);
      context.stroke();
    }
    for (const star of scenery.stars) {
      const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(state.elapsed * star.pace + star.phase));
      context.globalAlpha = twinkle;
      context.fillStyle = '#dfe9ff';
      context.beginPath();
      context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    // A low moon, top right, behind everything that falls.
    const moonX = FIELD.width - 150;
    const moonY = 104;
    const glow = context.createRadialGradient(moonX, moonY, 8, moonX, moonY, 74);
    glow.addColorStop(0, 'rgba(240, 246, 255, 0.5)');
    glow.addColorStop(1, 'rgba(240, 246, 255, 0)');
    context.fillStyle = glow;
    context.fillRect(moonX - 74, moonY - 74, 148, 148);
    context.fillStyle = '#eef3ff';
    context.beginPath();
    context.arc(moonX, moonY, 30, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.skyTop;
    context.globalAlpha = 0.35;
    context.beginPath();
    context.arc(moonX - 12, moonY - 6, 26, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.fillStyle = PALETTE.hillFar;
    ridgePath(scenery.far);
    context.fill();
    context.fillStyle = PALETTE.hillNear;
    ridgePath(scenery.near);
    context.fill();
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  }

  function drawStar(item, elapsed) {
    const pulse = 1 + 0.12 * Math.sin(elapsed * 5 + item.swayPhase * 3);
    const r = item.radius * pulse;
    const halo = context.createRadialGradient(item.x, item.y, 1, item.x, item.y, r * 2.6);
    halo.addColorStop(0, 'rgba(255, 217, 77, 0.5)');
    halo.addColorStop(1, 'rgba(255, 217, 77, 0)');
    context.fillStyle = halo;
    context.fillRect(item.x - r * 2.6, item.y - r * 2.6, r * 5.2, r * 5.2);
    // A four-point sparkle, the classic star glint.
    context.fillStyle = PALETTE.star;
    context.beginPath();
    context.moveTo(item.x, item.y - r * 1.5);
    context.quadraticCurveTo(item.x, item.y, item.x + r * 1.5, item.y);
    context.quadraticCurveTo(item.x, item.y, item.x, item.y + r * 1.5);
    context.quadraticCurveTo(item.x, item.y, item.x - r * 1.5, item.y);
    context.quadraticCurveTo(item.x, item.y, item.x, item.y - r * 1.5);
    context.fill();
    context.fillStyle = PALETTE.starCore;
    context.beginPath();
    context.arc(item.x, item.y, r * 0.42, 0, Math.PI * 2);
    context.fill();
  }

  function drawComet(item) {
    const tailX = item.x - item.vx * 0.16;
    const tailY = item.y - item.vy * 0.16;
    const trail = context.createLinearGradient(tailX, tailY, item.x, item.y);
    trail.addColorStop(0, 'rgba(255, 106, 85, 0)');
    trail.addColorStop(1, 'rgba(255, 106, 85, 0.75)');
    context.strokeStyle = trail;
    context.lineWidth = item.radius * 1.15;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(tailX, tailY);
    context.lineTo(item.x, item.y);
    context.stroke();
    context.fillStyle = PALETTE.comet;
    context.beginPath();
    context.arc(item.x, item.y, item.radius * 0.82, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.cometCore;
    context.beginPath();
    context.arc(item.x - item.radius * 0.2, item.y - item.radius * 0.2, item.radius * 0.34, 0, Math.PI * 2);
    context.fill();
  }

  function drawPearl(item, elapsed) {
    const r = item.radius;
    const halo = context.createRadialGradient(item.x, item.y, 2, item.x, item.y, r * 2.4);
    halo.addColorStop(0, 'rgba(207, 232, 255, 0.55)');
    halo.addColorStop(1, 'rgba(207, 232, 255, 0)');
    context.fillStyle = halo;
    context.fillRect(item.x - r * 2.4, item.y - r * 2.4, r * 4.8, r * 4.8);
    context.fillStyle = PALETTE.pearl;
    context.beginPath();
    context.arc(item.x, item.y, r * 0.8, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    context.lineWidth = 1.6;
    context.beginPath();
    context.arc(item.x, item.y, r * (0.95 + 0.06 * Math.sin(elapsed * 3 + item.swayPhase)), 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.pearlCore;
    context.beginPath();
    context.arc(item.x - r * 0.28, item.y - r * 0.3, r * 0.24, 0, Math.PI * 2);
    context.fill();
  }

  function drawWard(item, elapsed) {
    const r = item.radius;
    const halo = context.createRadialGradient(item.x, item.y, 1, item.x, item.y, r * 2.6);
    halo.addColorStop(0, 'rgba(168, 230, 255, 0.5)');
    halo.addColorStop(1, 'rgba(168, 230, 255, 0)');
    context.fillStyle = halo;
    context.fillRect(item.x - r * 2.6, item.y - r * 2.6, r * 5.2, r * 5.2);
    // A little bell: dome, skirt and clapper, swinging gently as it falls.
    const sway = Math.sin(elapsed * 3 + item.swayPhase) * 0.16;
    context.save();
    context.translate(item.x, item.y);
    context.rotate(sway);
    context.fillStyle = PALETTE.ward;
    context.beginPath();
    context.arc(0, -r * 0.15, r * 0.62, Math.PI, 0);
    context.quadraticCurveTo(r * 0.78, r * 0.42, r * 0.88, r * 0.55);
    context.lineTo(-r * 0.88, r * 0.55);
    context.quadraticCurveTo(-r * 0.78, r * 0.42, -r * 0.62, -r * 0.15);
    context.fill();
    context.fillStyle = PALETTE.wardCore;
    context.beginPath();
    context.arc(0, r * 0.78, r * 0.2, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawSkiff(state) {
    const skiff = state.skiff;
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (skiff.invulnerable !== 0 && Math.floor(skiff.invulnerable * 10) % 2 === 0) return;
    const bob = Math.sin(state.elapsed * 2.1) * 2.5;
    const cx = skiff.x + skiff.width / 2;
    const baseY = skiff.y + skiff.height + bob;
    // A held ward bell rings the skiff in a thin shield of light.
    if (state.shield) {
      context.strokeStyle = 'rgba(168, 230, 255, ' + (0.45 + 0.25 * Math.sin(state.elapsed * 4)).toFixed(3) + ')';
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(cx, baseY - 18, skiff.width * 0.72, 34, 0, 0, Math.PI * 2);
      context.stroke();
    }
    context.save();
    context.translate(cx, baseY - 8);
    context.rotate(state.skiffTilt * 0.16);
    context.translate(-cx, -(baseY - 8));
    // The lantern's glow pools on the skiff.
    const glow = context.createRadialGradient(cx, baseY - 26, 2, cx, baseY - 26, 66);
    glow.addColorStop(0, 'rgba(255, 243, 196, 0.55)');
    glow.addColorStop(1, 'rgba(255, 243, 196, 0)');
    context.fillStyle = glow;
    context.fillRect(cx - 66, baseY - 92, 132, 132);
    // Hull: a little crescent boat.
    context.fillStyle = PALETTE.skiffHull;
    context.beginPath();
    context.moveTo(skiff.x, baseY - 16);
    context.quadraticCurveTo(cx, baseY + 12, skiff.x + skiff.width, baseY - 16);
    context.quadraticCurveTo(cx, baseY - 4, skiff.x, baseY - 16);
    context.fill();
    context.fillStyle = PALETTE.skiff;
    context.fillRect(skiff.x + 4, baseY - 19, skiff.width - 8, 4);
    // Mast and lantern.
    context.strokeStyle = PALETTE.skiffHull;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(cx, baseY - 16);
    context.lineTo(cx, baseY - 40);
    context.stroke();
    context.fillStyle = PALETTE.lantern;
    context.beginPath();
    context.arc(cx, baseY - 46, 7.5, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.skiff;
    context.lineWidth = 1.6;
    context.beginPath();
    context.arc(cx, baseY - 46, 10, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  function drawItems(state) {
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_COMET) drawComet(item);
      else if (item.kind === KIND_PEARL) drawPearl(item, state.elapsed);
      else if (item.kind === KIND_WARD) drawWard(item, state.elapsed);
      else drawStar(item, state.elapsed);
    }
    for (const spark of state.sparks) {
      if (!spark.active) continue;
      context.globalAlpha = Math.max(0, spark.life / spark.span);
      context.fillStyle = spark.kind === KIND_COMET ? PALETTE.comet : spark.kind === KIND_PEARL ? PALETTE.pearl : spark.kind === KIND_WARD ? PALETTE.ward : PALETTE.spark;
      context.beginPath();
      context.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawGain(state) {
    if (state.gainTimer <= 0) return;
    const risen = (0.9 - state.gainTimer) * 44;
    context.globalAlpha = Math.min(1, state.gainTimer / 0.45);
    context.textBaseline = 'alphabetic';
    text(gainLabel(state.lastGain), state.gainX, state.gainY - risen, 24, PALETTE.accent, 'center', '700');
    context.globalAlpha = 1;
  }

  function drawLantern(x, y, lit) {
    context.globalAlpha = lit ? 1 : 0.22;
    context.fillStyle = lit ? PALETTE.lantern : PALETTE.muted;
    context.beginPath();
    context.roundRect(x, y, LANTERN_W, LANTERN_H, 7);
    context.fill();
    context.strokeStyle = PALETTE.skiffHull;
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(x, y, LANTERN_W, LANTERN_H, 7);
    context.stroke();
    context.beginPath();
    context.moveTo(x + 4, y - 4);
    context.lineTo(x + LANTERN_W - 4, y - 4);
    context.stroke();
    context.globalAlpha = 1;
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 28, PALETTE.text, 'left', '700');
    text(waveLabel(state.wave), FIELD.width / 2, 18, 28, PALETTE.text, 'center', '700');
    const firstLantern = FIELD.width - 24 - LIVES * (LANTERN_W + LANTERN_GAP) + LANTERN_GAP;
    text('Lives', firstLantern - 12, 20, 24, PALETTE.muted, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      drawLantern(firstLantern + life * (LANTERN_W + LANTERN_GAP), 18, life < state.lives);
    }
    if (state.shield) {
      // The ward bell, held in reserve under the lanterns.
      const bellX = FIELD.width - 24 - 12;
      const bellY = 66;
      context.fillStyle = PALETTE.ward;
      context.beginPath();
      context.arc(bellX, bellY - 2, 7, Math.PI, 0);
      context.quadraticCurveTo(bellX + 6, bellY + 5, bellX + 9, bellY + 6);
      context.lineTo(bellX - 9, bellY + 6);
      context.quadraticCurveTo(bellX - 9, bellY + 5, bellX - 7, bellY - 2);
      context.fill();
      text('Ward', bellX - 16, 56, 18, PALETTE.ward, 'right');
    }
    if (state.chain >= 2) {
      const mult = Math.min(state.chain, COMBO.cap);
      text('Combo x' + mult, 24, 54, 22, PALETTE.accent, 'left', '700');
      context.fillStyle = 'rgba(255, 217, 77, 0.3)';
      context.fillRect(24, 82, 110, 5);
      context.fillStyle = PALETTE.accent;
      context.fillRect(24, 82, 110 * Math.max(0, state.chainTimer / COMBO.window), 5);
    }
    // A new wave announces itself, briefly, in the middle of the sky.
    const intoWave = state.elapsed % WAVE.seconds;
    if (state.wave > 1 && intoWave < 1.6) {
      context.globalAlpha = Math.min(1, (1.6 - intoWave) / 0.5);
      context.textBaseline = 'alphabetic';
      text(waveLabel(state.wave), FIELD.width / 2, 190, 54, PALETTE.text, 'center', '700');
      context.globalAlpha = 1;
    }
  }

  function drawPanel(title, lines, prompt, elapsed) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.beginPath();
    context.roundRect(x, y, PANEL.width, height, 18);
    context.fill();
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 84, 52, PALETTE.text, 'center', '700');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    const blink = 0.55 + 0.45 * Math.sin(elapsed * 3.2);
    context.globalAlpha = blink;
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.accent, 'center', '700');
    context.globalAlpha = 1;
  }

  const TITLE_LINES = [
    'Catch the falling stars in your lantern light.',
    'Dodge the red comets — each one douses a lantern.',
    'Chain catches to raise the combo, up to x5.',
    'A moon pearl is worth 50; a ward bell shields one hit.',
    'Skim a comet for +2. Move: mouse or ← →. Pause: P.',
    '',
  ];
  const PAUSED_LINES = ['The sky will wait for you.'];
  const OVER_LINES = ['', ''];

  /** Paint one frame: the sky and field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    drawItems(state);
    drawSkiff(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best);
      drawPanel('Star Shepherd', TITLE_LINES, 'Press Space or click to begin', state.elapsed);
      return;
    }
    drawHud(state);
    drawGain(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume', state.elapsed);
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      drawPanel('The sky goes dark', OVER_LINES, 'Press Space or click to play again', state.elapsed);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toFieldX };
}
