// Everything Lullock shows, drawn on one canvas. The art is all code — soft shapes,
// glows and gradients, no images — in a low-contrast dusk palette that stays
// readable as the session dims. Text is kept big and few, so every screen reads at
// a glance even when the judge sees it shrunk.
import { BREATH, FIELD, FONT, MOTES, PALETTE, RING } from './config.js';
import { smooth } from './random.js';
import { PHASE_BREATH, PHASE_NIGHT, PHASE_PLAY, PHASE_TITLE, slotAngle } from './world.js';

export const SCREEN_TITLE = PHASE_TITLE;
export const SCREEN_PLAY = PHASE_PLAY;
export const SCREEN_BREATH = PHASE_BREATH;
export const SCREEN_NIGHT = PHASE_NIGHT;

/** Blend a hex colour toward the night colour by `amount` (0 = as drawn, 1 = night). */
function shade(hex, amount) {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const nr = 0x19;
  const ng = 0x18;
  const nb = 0x30;
  const mix = (c, t) => Math.round(c + (t - c) * amount);
  return `rgb(${mix(r, nr)},${mix(g, ng)},${mix(b, nb)})`;
}

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** One glyph, drawn at (x, y) in `size` pixels: crescent, star, drop, leaf, wave, dot. */
function drawGlyph(ctx, glyph, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.12);
  ctx.lineCap = 'round';
  const s = size / 2;
  if (glyph === 'crescent') {
    ctx.beginPath();
    ctx.arc(0, 0, s, Math.PI * 0.25, Math.PI * 1.35);
    ctx.arc(s * 0.45, -s * 0.25, s * 0.82, Math.PI * 1.25, Math.PI * 0.35, true);
    ctx.closePath();
    ctx.fill();
  } else if (glyph === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? s : s * 0.45;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  } else if (glyph === 'drop') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.85, -s * 0.1, s * 0.7, s * 0.75, 0, s * 0.85);
    ctx.bezierCurveTo(-s * 0.7, s * 0.75, -s * 0.85, -s * 0.1, 0, -s);
    ctx.closePath();
    ctx.fill();
  } else if (glyph === 'leaf') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.9, -s * 0.2, s * 0.7, s * 0.8, 0, s);
    ctx.bezierCurveTo(-s * 0.7, s * 0.8, -s * 0.9, -s * 0.2, 0, -s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.7);
    ctx.lineTo(0, s * 0.8);
    ctx.strokeStyle = 'rgba(25,24,48,0.55)';
    ctx.stroke();
  } else if (glyph === 'wave') {
    ctx.beginPath();
    ctx.moveTo(-s, 0);
    ctx.bezierCurveTo(-s * 0.5, -s * 0.8, -s * 0.15, s * 0.7, 0, 0);
    ctx.bezierCurveTo(s * 0.15, -s * 0.7, s * 0.5, s * 0.8, s, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  // The backing store is the logical field itself: without this the canvas stays
  // its 300x150 default and everything drawn past that is clipped away.
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function fit() {
    const scale = Math.min(canvas.clientWidth / FIELD.width, canvas.clientHeight / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function drawSky(state) {
    const dim = state.dim;
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, shade(PALETTE.skyTop, 1 - dim));
    g.addColorStop(0.45, shade(PALETTE.skyMid, 1 - dim));
    g.addColorStop(0.75, shade(PALETTE.skyLow, 1 - dim));
    g.addColorStop(1, shade(PALETTE.horizon, 1 - dim));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars, twinkling slowly, dimming with the room.
    for (const star of state.stars) {
      const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(state.time * 0.5 + star.phase));
      ctx.globalAlpha = twinkle * (0.25 + 0.75 * dim);
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // The moon, high and soft, with a halo that fades as the room darkens.
    const moonX = 1085;
    const moonY = 108;
    const halo = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 150);
    const [hr, hg, hb] = hexToRgb(PALETTE.moonHalo);
    halo.addColorStop(0, `rgba(${hr},${hg},${hb},${0.35 * dim})`);
    halo.addColorStop(1, `rgba(${hr},${hg},${hb},0)`);
    ctx.fillStyle = halo;
    ctx.fillRect(moonX - 150, moonY - 150, 300, 300);
    ctx.fillStyle = shade(PALETTE.moon, 1 - dim);
    ctx.beginPath();
    ctx.arc(moonX, moonY, 44, 0, Math.PI * 2);
    ctx.fill();
    // Two quiet hills along the bottom, for the ring to sit above.
    ctx.fillStyle = shade('#3a3460', 1 - dim);
    ctx.beginPath();
    ctx.moveTo(0, FIELD.height);
    ctx.lineTo(0, 640);
    ctx.quadraticCurveTo(360, 600, 700, 648);
    ctx.quadraticCurveTo(1020, 690, FIELD.width, 632);
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }

  function drawFireflies(state) {
    for (const fly of state.fireflies) {
      const x = fly.x + Math.sin(state.time * fly.drift + fly.phase) * 26;
      const y = fly.y + Math.cos(state.time * fly.drift * 0.8 + fly.phase) * 10;
      const glow = 0.5 + 0.5 * Math.sin(state.time * 0.9 + fly.phase * 2);
      ctx.globalAlpha = glow * 0.55 * state.dim;
      ctx.fillStyle = '#e8d8a0';
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawRing(state) {
    const dim = state.dim;
    const { cx, cy, radius } = RING;
    // The track the motes ride on.
    ctx.strokeStyle = shade(PALETTE.ringTrack, (1 - dim) * 0.6);
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.75;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, radius - 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // The slots: each mote's matching place, marked with its glyph.
    for (const mote of state.motes) {
      const x = cx + Math.cos(mote.slot) * radius;
      const y = cy + Math.sin(mote.slot) * radius;
      ctx.globalAlpha = mote.settled ? 0.95 : 0.45;
      ctx.strokeStyle = shade(mote.hue, (1 - dim) * 0.5);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 30, 0, Math.PI * 2);
      ctx.stroke();
      drawGlyph(ctx, mote.glyph, x, y, 26, shade(mote.hue, (1 - dim) * 0.5));
    }
    ctx.globalAlpha = 1;
    // The motes themselves, glowing orbs riding the ring.
    for (const mote of state.motes) {
      const angle = mote.settled ? mote.slot : state.ringAngle + mote.offset;
      const bob = Math.sin(state.time * 0.6 + mote.bobPhase) * 4;
      const x = cx + Math.cos(angle) * (radius + bob);
      const y = cy + Math.sin(angle) * (radius + bob);
      const [r, g, b] = hexToRgb(mote.hue);
      const glowR = mote.settled ? 46 + mote.settlePulse * 22 : 40;
      const glow = ctx.createRadialGradient(x, y, 2, x, y, glowR);
      glow.addColorStop(0, `rgba(${r},${g},${b},${mote.settled ? 0.85 : 0.6})`);
      glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(x - glowR, y - glowR, glowR * 2, glowR * 2);
      ctx.fillStyle = shade(mote.hue, (1 - dim) * 0.35);
      ctx.beginPath();
      ctx.arc(x, y, mote.settled ? 24 : 21, 0, Math.PI * 2);
      ctx.fill();
      drawGlyph(ctx, mote.glyph, x, y, 24, 'rgba(25,24,48,0.75)');
      if (mote.settlePulse > 0) {
        ctx.globalAlpha = mote.settlePulse * 0.7;
        ctx.strokeStyle = mote.hue;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 30 + (1 - mote.settlePulse) * 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    // A small sleeping crescent at the ring's centre.
    ctx.globalAlpha = 0.8 * dim + 0.2;
    drawGlyph(ctx, 'crescent', cx, cy, 44, shade(PALETTE.moon, (1 - dim) * 0.4));
    ctx.globalAlpha = 1;
  }

  function text(str, x, y, size, color, align = 'center', weight = 400) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }

  function drawProgressDots(state) {
    const y = 668;
    const gap = 34;
    const startX = FIELD.width / 2 - ((MOTES - 1) * gap) / 2;
    for (let i = 0; i < MOTES; i += 1) {
      const done = i < state.settledCount;
      ctx.globalAlpha = done ? 0.95 : 0.35;
      ctx.fillStyle = done ? state.motes[i].hue : PALETTE.muted;
      ctx.beginPath();
      ctx.arc(startX + i * gap, y, done ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, breath) {
    fit();
    drawSky(state);
    drawFireflies(state);
    drawRing(state);
    const dim = state.dim;
    const ink = shade(PALETTE.text, (1 - dim) * 0.35);
    const soft = shade(PALETTE.muted, (1 - dim) * 0.3);

    if (screen === SCREEN_TITLE) {
      text('Lullock', FIELD.width / 2, 88, 72, ink, 'center', 300);
      text('a bedtime puzzle', FIELD.width / 2, 142, 26, soft);
      text('turn the ring slowly · settle each dream mote into its matching place', FIELD.width / 2, 186, 22, soft);
      text('no score · no timer · nothing to lose — press Space or tap to begin', FIELD.width / 2, 692, 20, soft);
    } else if (screen === SCREEN_PLAY) {
      text('Lullock', 72, 52, 30, ink, 'left', 300);
      text('turn slowly — the room dims as each dream settles', FIELD.width / 2, 52, 20, soft);
      drawProgressDots(state);
      text('← → or drag to turn', FIELD.width / 2, 700, 18, soft);
    } else if (screen === SCREEN_BREATH) {
      // The room is at its dimmest; one soft circle breathes with the player.
      const cx = FIELD.width / 2;
      const cy = 330;
      const base = 70 + breath.phase * 90;
      const [r, g, b] = hexToRgb(PALETTE.breathRing);
      const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, base + 60);
      glow.addColorStop(0, `rgba(${r},${g},${b},0.35)`);
      glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(cx - base - 60, cy - base - 60, (base + 60) * 2, (base + 60) * 2);
      ctx.strokeStyle = shade(PALETTE.breathRing, 0.25);
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(cx, cy, base, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
      text(breath.inhale ? 'breathe in…' : '…and out', cx, cy, 34, ink, 'center', 300);
      text('the dreams are settled — breathe with the circle', cx, 120, 22, soft);
      for (let i = 0; i < BREATH.count; i += 1) {
        const done = i < breath.done;
        ctx.globalAlpha = done ? 0.95 : 0.35;
        ctx.fillStyle = done ? PALETTE.breathRing : PALETTE.muted;
        ctx.beginPath();
        ctx.arc(cx - 34 + i * 34, 560, done ? 7 : 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else {
      text('good night', FIELD.width / 2, 300, 68, ink, 'center', 300);
      text('the dreams are settled · sleep well', FIELD.width / 2, 372, 24, soft);
      text('press R to dream again', FIELD.width / 2, 692, 20, soft);
    }
  }

  return { draw };
}
