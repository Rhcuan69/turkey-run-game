// The renderer: every pixel of Turkey Run, drawn on one 2D canvas — the dawn
// farm scrolling past, the turkey and the farmer chasing it, the oven's fire,
// and the title, HUD, pause, escaped and caught screens.

import { ESCAPE_DISTANCE_M, FIELD, GROUND_Y, LIVES, TURKEY } from './config.js';
import { KIND_CORN, KIND_FENCE, KIND_FEATHER, KIND_HAY, KIND_KNIFE, KIND_MUD, KIND_OVEN } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** Make a renderer for a canvas; it paints the world at 960x540 and scales. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawSky(state) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, '#2b3a67');
    sky.addColorStop(0.45, '#e8734a');
    sky.addColorStop(0.62, '#f7b267');
    sky.addColorStop(1, '#f9d976');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low sun over the farm.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(760, 150, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(760, 150, 70, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds, slower than the ground.
    ctx.fillStyle = 'rgba(255, 244, 224, 0.85)';
    const scroll = state.distanceM * 2.4 * 0.25;
    for (let i = 0; i < 5; i += 1) {
      const cx = ((i * 260 - scroll) % (FIELD.width + 320) + FIELD.width + 320) % (FIELD.width + 320) - 160;
      const cy = 96 + (i % 3) * 44;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy + 6, 44, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(state) {
    const scroll = state.distanceM * 2.4 * 0.5;
    ctx.fillStyle = '#7a9a5b';
    ctx.beginPath();
    ctx.moveTo(0, 400);
    for (let x = 0; x <= FIELD.width; x += 20) {
      ctx.lineTo(x, 396 - Math.sin((x + scroll) * 0.006) * 26 - Math.sin((x + scroll) * 0.017) * 8);
    }
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.closePath();
    ctx.fill();
    // A barn and a farmhouse on the ridge, sliding past slowly.
    const bx = ((FIELD.width - ((scroll * 0.6) % (FIELD.width + 500))) % (FIELD.width + 500)) - 120;
    ctx.fillStyle = '#a63d2f';
    ctx.fillRect(bx, 330, 92, 66);
    ctx.fillStyle = '#7c2d22';
    ctx.beginPath();
    ctx.moveTo(bx - 8, 332);
    ctx.lineTo(bx + 46, 296);
    ctx.lineTo(bx + 100, 332);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f7ead2';
    ctx.fillRect(bx + 36, 356, 20, 40);
  }

  function drawGround(state) {
    const scroll = state.distanceM * 2.4;
    ctx.fillStyle = '#5d8a3c';
    ctx.fillRect(0, GROUND_Y, FIELD.width, FIELD.height - GROUND_Y);
    ctx.fillStyle = '#c98f4e';
    ctx.fillRect(0, GROUND_Y + 26, FIELD.width, FIELD.height - GROUND_Y - 26);
    // Dirt path dashes and grass tufts scrolling with the run.
    ctx.fillStyle = '#a9763d';
    for (let x = -((scroll % 90) + 90); x < FIELD.width; x += 90) {
      ctx.fillRect(x, GROUND_Y + 58, 46, 6);
    }
    ctx.strokeStyle = '#4c7a2e';
    ctx.lineWidth = 2;
    for (let x = -((scroll % 70) + 70); x < FIELD.width; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x, GROUND_Y + 12);
      ctx.lineTo(x + 5, GROUND_Y + 2);
      ctx.moveTo(x + 9, GROUND_Y + 12);
      ctx.lineTo(x + 13, GROUND_Y + 4);
      ctx.stroke();
    }
    // Fence posts of the farm's edge, scrolling with the ground.
    ctx.fillStyle = '#8a5a2b';
    for (let x = -((scroll % 140) + 140); x < FIELD.width; x += 140) {
      ctx.fillRect(x, GROUND_Y - 34, 8, 34);
    }
    ctx.fillStyle = '#a06a33';
    ctx.fillRect(0, GROUND_Y - 30, FIELD.width, 5);
    ctx.fillRect(0, GROUND_Y - 16, FIELD.width, 5);
  }

  /** The forest gate the turkey runs toward in the last stretch. */
  function drawForestGate(state, screen) {
    const remaining = ESCAPE_DISTANCE_M - state.distanceM;
    if (remaining > 140) return;
    const gateX = FIELD.width - 60 - (140 - remaining) * 4;
    ctx.fillStyle = '#2d5a27';
    for (let i = 0; i < 4; i += 1) {
      const tx = gateX + i * 34 - 40;
      ctx.beginPath();
      ctx.moveTo(tx, GROUND_Y);
      ctx.lineTo(tx + 17, GROUND_Y - 150 - (i % 2) * 26);
      ctx.lineTo(tx + 34, GROUND_Y);
      ctx.closePath();
      ctx.fill();
    }
    // The label lives only on the play screen: a panel would sit on top of it.
    if (screen === SCREEN_PLAY) {
      ctx.fillStyle = '#7ddc5f';
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FOREST — FREEDOM', gateX + 20, GROUND_Y - 168);
      ctx.textAlign = 'left';
    }
  }

  function drawHay(o) {
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a97a24';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2 - 8, o.height / 2 - 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 4, o.height / 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawFence(o) {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(o.x + 4, o.y + 6, 8, o.height - 6);
    ctx.fillRect(o.x + o.width - 12, o.y + 6, 8, o.height - 6);
    ctx.fillStyle = '#a06a33';
    ctx.fillRect(o.x, o.y + 10, o.width, 9);
    ctx.fillRect(o.x, o.y + 30, o.width, 9);
    ctx.fillStyle = '#c98f4e';
    ctx.beginPath();
    ctx.moveTo(o.x + 8, o.y + 6);
    ctx.lineTo(o.x + 8, o.y - 4);
    ctx.lineTo(o.x + 16, o.y - 4);
    ctx.lineTo(o.x + 16, o.y + 6);
    ctx.closePath();
    ctx.fill();
  }

  function drawMud(o) {
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2, o.y + o.height / 2, o.width / 2, o.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5f36';
    ctx.beginPath();
    ctx.ellipse(o.x + o.width / 2 - 14, o.y + o.height / 2, o.width / 5, o.height / 4, 0, 0, Math.PI * 2);
    ctx.ellipse(o.x + o.width / 2 + 22, o.y + o.height / 2, o.width / 6, o.height / 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawOven(o, state) {
    ctx.fillStyle = '#7c3f2a';
    roundRect(o.x, o.y + 18, o.width, o.height - 18, 8);
    ctx.fill();
    ctx.fillStyle = '#5d2d1d';
    ctx.fillRect(o.x + 8, o.y, o.width - 16, 22);
    // The oven mouth: fire inside.
    ctx.fillStyle = '#1c0f08';
    roundRect(o.x + 16, o.y + 34, o.width - 32, 40, 6);
    ctx.fill();
    const flick = Math.sin(state.time * 14) * 4;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.moveTo(o.x + 24, o.y + 70);
    ctx.quadraticCurveTo(o.x + 30, o.y + 40 + flick, o.x + o.width / 2, o.y + 36 + flick);
    ctx.quadraticCurveTo(o.x + o.width - 30, o.y + 40 - flick, o.x + o.width - 24, o.y + 70);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.moveTo(o.x + 34, o.y + 70);
    ctx.quadraticCurveTo(o.x + 40, o.y + 52 + flick, o.x + o.width / 2, o.y + 50 + flick);
    ctx.quadraticCurveTo(o.x + o.width - 40, o.y + 52 - flick, o.x + o.width - 34, o.y + 70);
    ctx.closePath();
    ctx.fill();
    // Brick lines.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let by = o.y + 84; by < o.y + o.height - 4; by += 12) {
      ctx.beginPath();
      ctx.moveTo(o.x + 4, by);
      ctx.lineTo(o.x + o.width - 4, by);
      ctx.stroke();
    }
    // The oven's own fire particles.
    for (const p of state.particles) {
      if (p.x < o.x - 10 || p.x > o.x + o.width + 10) continue;
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawKnife(o) {
    ctx.save();
    ctx.translate(o.x + o.width / 2, o.y + o.height / 2);
    ctx.rotate(-0.06);
    // Blade.
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.moveTo(-28, -6);
    ctx.lineTo(16, -7);
    ctx.lineTo(28, 0);
    ctx.lineTo(16, 7);
    ctx.lineTo(-28, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9aa7b5';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Handle.
    ctx.fillStyle = '#5d2d1d';
    roundRect(-28 - 16, -6, 18, 12, 4);
    ctx.fill();
    // Motion streaks.
    ctx.strokeStyle = 'rgba(223, 230, 238, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(34, -3);
    ctx.lineTo(52, -3);
    ctx.moveTo(34, 3);
    ctx.lineTo(48, 3);
    ctx.stroke();
    ctx.restore();
  }

  function drawCorn(p) {
    const bob = Math.sin(p.bob) * 3;
    const y = p.y + bob;
    ctx.fillStyle = '#3f7a2e';
    ctx.beginPath();
    ctx.moveTo(p.x + 2, y + 8);
    ctx.lineTo(p.x - 4, y + 24);
    ctx.lineTo(p.x + 8, y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffcf4d';
    roundRect(p.x, y, 20, 24, 9);
    ctx.fill();
    ctx.fillStyle = '#e8a33d';
    for (let ky = y + 5; ky < y + 22; ky += 5) {
      ctx.fillRect(p.x + 3, ky, 14, 2);
    }
  }

  function drawFeather(p) {
    const bob = Math.sin(p.bob) * 4;
    const y = p.y + bob;
    ctx.save();
    ctx.translate(p.x + 13, y + 15);
    ctx.rotate(-0.5);
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9930a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 16);
    ctx.stroke();
    ctx.restore();
  }

  /** The turkey itself: tail fan, body, head, beak, wattle, legs. */
  function drawTurkey(state) {
    const t = state.turkey;
    const legSwing = Math.sin(t.runCycle) * 10;
    const x = t.x;
    const y = t.y;
    const ducking = t.ducking;
    const bodyY = ducking ? y + 16 : y;
    const bodyH = ducking ? 40 : 52;
    ctx.save();
    ctx.translate(x, bodyY);
    // Tail fan.
    ctx.fillStyle = '#8a5a2b';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(6, 26);
      ctx.rotate(i * 0.38 - 0.2);
      ctx.beginPath();
      ctx.ellipse(-16, -14, 9, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#c98f4e';
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(6, 26);
      ctx.rotate(i * 0.38 - 0.2);
      ctx.beginPath();
      ctx.ellipse(-16, -14, 5, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs.
    ctx.strokeStyle = '#e8a33d';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const groundLine = GROUND_Y - bodyY;
    ctx.beginPath();
    ctx.moveTo(26, 44);
    ctx.lineTo(26 + legSwing, groundLine);
    ctx.moveTo(40, 44);
    ctx.lineTo(40 - legSwing, groundLine);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#a06a33';
    ctx.beginPath();
    ctx.ellipse(32, 28, 30, bodyH / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98f4e';
    ctx.beginPath();
    ctx.ellipse(32, 30, 22, bodyH / 2 - 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#7c4a1e';
    ctx.beginPath();
    ctx.ellipse(30, 28, 16, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
    if (!ducking) {
      // Neck and head.
      ctx.fillStyle = '#a06a33';
      ctx.fillRect(52, -6, 10, 22);
      ctx.fillStyle = '#e8b48a';
      ctx.beginPath();
      ctx.arc(58, -10, 11, 0, Math.PI * 2);
      ctx.fill();
      // Beak and wattle.
      ctx.fillStyle = '#e8a33d';
      ctx.beginPath();
      ctx.moveTo(66, -12);
      ctx.lineTo(78, -8);
      ctx.lineTo(66, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d94f3d';
      ctx.beginPath();
      ctx.ellipse(62, 2, 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Eye.
      ctx.fillStyle = '#1c1c1c';
      ctx.beginPath();
      ctx.arc(61, -13, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Ducking: head tucked low, beak forward.
      ctx.fillStyle = '#e8b48a';
      ctx.beginPath();
      ctx.arc(60, 12, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a33d';
      ctx.beginPath();
      ctx.moveTo(68, 10);
      ctx.lineTo(79, 14);
      ctx.lineTo(68, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#1c1c1c';
      ctx.beginPath();
      ctx.arc(62, 9, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** The farmer, chasing from the left: the gap decides how close he is. */
  function drawFarmer(state) {
    const gap = state.gap;
    // Gap 100: a glimpse at the left edge; gap 0: right on the turkey's tail.
    // Caught: he has the turkey, standing right behind it.
    const farmerX = state.caught
      ? state.turkey.x - 72
      : state.turkey.x - 60 - gap * 1.0;
    if (farmerX < -160) return;
    const runCycle = state.turkey.runCycle * 1.15;
    const legSwing = Math.sin(runCycle) * 12;
    const y = GROUND_Y - 78;
    ctx.save();
    ctx.translate(farmerX, y);
    // Legs: overalls.
    ctx.strokeStyle = '#3a5a8a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(16, 46);
    ctx.lineTo(16 + legSwing, 78);
    ctx.moveTo(30, 46);
    ctx.lineTo(30 - legSwing, 78);
    ctx.stroke();
    // Body: red shirt, overalls.
    ctx.fillStyle = '#b03a2e';
    roundRect(6, 18, 38, 32, 8);
    ctx.fill();
    ctx.fillStyle = '#3a5a8a';
    ctx.fillRect(10, 34, 30, 16);
    // Arms pumping.
    ctx.strokeStyle = '#b03a2e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(12, 26);
    ctx.lineTo(2, 36 - legSwing * 0.5);
    ctx.moveTo(38, 26);
    ctx.lineTo(48, 36 + legSwing * 0.5);
    ctx.stroke();
    // Head and straw hat.
    ctx.fillStyle = '#e8b48a';
    ctx.beginPath();
    ctx.arc(25, 10, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(25, 2, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(15, -10, 20, 12);
    // Angry eye and moustache.
    ctx.fillStyle = '#1c1c1c';
    ctx.beginPath();
    ctx.arc(30, 8, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5d2d1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 16);
    ctx.lineTo(36, 16);
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      // Oven flames are drawn with their oven; skip them here.
      if (p.color === '#ff9a3c' || p.color === '#ffd23c') continue;
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(state, best) {
    const progress = Math.min(1, state.distanceM / ESCAPE_DISTANCE_M);
    // Top bar.
    ctx.fillStyle = 'rgba(20, 24, 38, 0.88)';
    roundRect(12, 10, FIELD.width - 24, 54, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 26, 36);
    ctx.fillText(`${Math.floor(state.distanceM)} m`, 250, 36);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#ffd23c';
    ctx.fillText(`BEST ${Math.max(best, Math.floor(state.score))}`, 420, 35);
    // Lives: hearts.
    for (let i = 0; i < LIVES; i += 1) {
      const hx = 620 + i * 30;
      const hy = 34;
      ctx.fillStyle = i < state.lives ? '#e84a5f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(hx, hy + 6);
      ctx.bezierCurveTo(hx - 9, hy - 3, hx - 4, hy - 10, hx, hy - 4);
      ctx.bezierCurveTo(hx + 4, hy - 10, hx + 9, hy - 3, hx, hy + 6);
      ctx.fill();
    }
    // Distance to the forest: a progress bar with a tree at the end.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(700, 24, 200, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#7ddc5f';
    roundRect(700, 24, 200 * progress, 10, 5);
    ctx.fill();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#7ddc5f';
    ctx.fillText('🌲 FOREST', 700, 52);
    // Farmer proximity: how close the farmer is behind the turkey.
    ctx.fillStyle = 'rgba(20, 24, 38, 0.72)';
    roundRect(12, FIELD.height - 44, 300, 32, 8);
    ctx.fill();
    ctx.fillStyle = state.gap < 25 ? '#ff5a4d' : '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('FARMER', 24, FIELD.height - 22);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(100, FIELD.height - 34, 180, 12, 6);
    ctx.fill();
    ctx.fillStyle = state.gap < 25 ? '#ff5a4d' : '#ffb03c';
    roundRect(100, FIELD.height - 34, 180 * (state.gap / 100), 12, 6);
    ctx.fill();
  }

  function panel(title, lines, accent) {
    ctx.fillStyle = 'rgba(16, 20, 34, 0.78)';
    roundRect(FIELD.width / 2 - 330, 96, 660, 320, 16);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    roundRect(FIELD.width / 2 - 330, 96, 660, 320, 16);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText(title, FIELD.width / 2, 168);
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px system-ui, sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 214 + i * 34));
    ctx.textAlign = 'left';
  }

  function drawTitle(state, best) {
    panel('TURKEY RUN', [
      'Escape Thanksgiving — outrun the farmer,',
      'dodge the oven and the carving knives.',
      'SPACE / ↑ / click — jump      ↓ — duck under knives',
      '← → — lean back / push ahead      P — pause      M — mute',
      best > 0 ? `Best score: ${best}` : 'Reach the forest gate at 1000 m to escape!',
      'Press SPACE or click to run',
    ], '#ffd23c');
  }

  function drawPaused() {
    panel('PAUSED', ['Take a breath. The farmer waits for no turkey.', '', 'Press P or SPACE to keep running'], '#ffffff');
  }

  function drawOver(state, best) {
    const score = Math.floor(state.score);
    panel('CAUGHT!', [
      'The farmer got you — Thanksgiving dinner, after all.',
      `You ran ${Math.floor(state.distanceM)} m and scored ${score}.`,
      best > 0 ? `Best score: ${Math.max(best, score)}` : '',
      '',
      'Press SPACE or click to run again',
    ], '#ff5a4d');
  }

  function drawWin(state, best) {
    const score = Math.floor(state.score);
    panel('ESCAPED!', [
      'You reached the forest gate — no Thanksgiving dinner this year!',
      `1000 m run, score ${score}.`,
      best > 0 ? `Best score: ${Math.max(best, score)}` : '',
      '',
      'Press SPACE or click to run again',
    ], '#7ddc5f');
  }

  /** Paint one frame: the world, then the screen over it. */
  function draw(state, screen, best) {
    drawSky(state);
    drawHills(state);
    drawGround(state);
    drawForestGate(state, screen);
    for (const o of state.obstacles) {
      if (!o.active) continue;
      if (o.kind === KIND_HAY) drawHay(o);
      else if (o.kind === KIND_FENCE) drawFence(o);
      else if (o.kind === KIND_MUD) drawMud(o);
      else if (o.kind === KIND_OVEN) drawOven(o, state);
      else if (o.kind === KIND_KNIFE) drawKnife(o);
    }
    for (const p of state.pickups) {
      if (!p.active) continue;
      if (p.kind === KIND_CORN) drawCorn(p);
      else if (p.kind === KIND_FEATHER) drawFeather(p);
    }
    drawFarmer(state);
    drawTurkey(state);
    drawParticles(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_WIN) drawWin(state, best);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
  }

  return { draw };
}
