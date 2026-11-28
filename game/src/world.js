// The world: a turkey running right across a farm at dawn, a farmer closing in
// from the left, and everything between the turkey and the forest gate.
// Pure simulation — no canvas, no input — so the screenshot autopilot can play
// the real rules forward and the game loop can step it at a fixed rate.

import {
  ESCAPE_DISTANCE_M,
  FIELD,
  GAP_DUCK_LOSS_PER_S,
  GAP_HIT_LOSS,
  GAP_MAX,
  GAP_MUD_LOSS,
  GAP_RECOVER_PER_S,
  GAP_START,
  GROUND_Y,
  LIVES,
  PX_PER_M,
  SCORE,
  SPAWN,
  STEP,
  TURKEY,
} from './config.js';
import { randomInt, randomPick } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WIN = 4;
export const EVENT_PICKUP = 8;
export const EVENT_MUD = 16;

export const KIND_HAY = 'hay';
export const KIND_FENCE = 'fence';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE = 'knife';
export const KIND_MUD = 'mud';
export const KIND_CORN = 'corn';
export const KIND_FEATHER = 'feather';

/** Obstacle sizes, px: width, height above the ground, and the speed they fly at (knives only). */
const SHAPES = {
  [KIND_HAY]: { width: 62, height: 46 },
  [KIND_FENCE]: { width: 46, height: 58 },
  [KIND_OVEN]: { width: 92, height: 96 },
  [KIND_KNIFE]: { width: 58, height: 16, flySpeed: 420 },
  [KIND_MUD]: { width: 110, height: 10 },
};

/** Which obstacle kinds the farm throws at each stretch of the run. */
const EARLY_KINDS = [KIND_HAY, KIND_FENCE, KIND_MUD];
const MID_KINDS = [KIND_HAY, KIND_FENCE, KIND_MUD, KIND_KNIFE];
const LATE_KINDS = [KIND_HAY, KIND_FENCE, KIND_MUD, KIND_KNIFE, KIND_OVEN];

/** Make a fresh world bound to one seeded random. */
export function createWorld(random) {
  const state = freshState();
  const world = { state, random };

  function freshState() {
    return {
      time: 0,
      distanceM: 0,
      score: 0,
      lives: LIVES,
      gap: GAP_START,
      speed: TURKEY.baseSpeed,
      stumble: 0,
      escaped: false,
      caught: false,
      turkey: {
        x: 150,
        y: GROUND_Y - TURKEY.height,
        vy: 0,
        onGround: true,
        ducking: false,
        runCycle: 0,
      },
      obstacles: [],
      pickups: [],
      particles: [],
      nextSpawnM: SPAWN.firstAtM,
      spawned: 0,
    };
  }

  world.reset = function reset() {
    const next = freshState();
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, next);
  };

  /** Cruise speed grows with distance: the farm gets faster as the turkey nears the forest. */
  function cruiseSpeed() {
    const progress = Math.min(1, state.distanceM / ESCAPE_DISTANCE_M);
    return TURKEY.baseSpeed + TURKEY.maxBonusSpeed * progress;
  }

  /** Spawn one obstacle group at the right edge, plus corn when the farm allows it. */
  function spawnGroup() {
    const kinds = state.distanceM < 250 ? EARLY_KINDS : state.distanceM < 550 ? MID_KINDS : LATE_KINDS;
    let kind = randomPick(random, kinds);
    // A knife must not arrive on top of the group ahead of it: the turkey
    // cannot jump that group and duck the knife at the same time. Give the
    // knife its own stretch of farm.
    if (kind === KIND_KNIFE) {
      for (const o of state.obstacles) {
        if (o.active && o.x > FIELD.width - 500) {
          kind = KIND_HAY;
          break;
        }
      }
    }
    const shape = SHAPES[kind];
    const x = FIELD.width + 40;
    if (kind === KIND_KNIFE) {
      // A carving knife sails in at head height: duck under it, never jump into it.
      state.obstacles.push({
        kind,
        x,
        y: GROUND_Y - TURKEY.height - 6,
        width: shape.width,
        height: shape.height,
        active: true,
        passed: false,
      });
    } else if (kind === KIND_MUD) {
      state.obstacles.push({ kind, x, y: GROUND_Y - shape.height, width: shape.width, height: shape.height, active: true, passed: false });
    } else {
      state.obstacles.push({ kind, x, y: GROUND_Y - shape.height, width: shape.width, height: shape.height, active: true, passed: false });
    }
    state.spawned += 1;
    // Corn arcs over a jumpable obstacle, or a line of corn on open ground.
    if (random() < SPAWN.cornChance) {
      const count = randomInt(random, 3, 5);
      for (let i = 0; i < count; i += 1) {
        const cornX = x + 20 + i * 34;
        const cornY = kind === KIND_KNIFE || kind === KIND_MUD
          ? GROUND_Y - 30
          : GROUND_Y - shape.height - 74 + Math.abs(i - (count - 1) / 2) * 22;
        state.pickups.push({ kind: KIND_CORN, x: cornX, y: cornY, width: 22, height: 26, active: true, bob: random() * Math.PI * 2 });
      }
    } else if (random() < SPAWN.featherChance) {
      state.pickups.push({ kind: KIND_FEATHER, x: x + 60, y: GROUND_Y - 150, width: 26, height: 30, active: true, bob: 0 });
    }
    const progress = Math.min(1, state.distanceM / ESCAPE_DISTANCE_M);
    const interval = SPAWN.baseIntervalS - (SPAWN.baseIntervalS - SPAWN.minIntervalS) * progress;
    // Seconds between groups, turned into metres at cruise speed.
    state.nextSpawnM = state.distanceM + (interval * cruiseSpeed()) / PX_PER_M;
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      state.particles.push({
        x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 60,
        life: 0.5 + random() * 0.4, age: 0, color, size: 3 + random() * 4,
      });
    }
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  /**
   * Advance the world one fixed step.
   * `move` is -1, 0 or 1 (left, none, right — the turkey leans into its run),
   * `jump` and `duck` are the player's held controls, `attract` keeps the
   * title screen's background farm drifting while nobody plays.
   * Returns the events that happened this step.
   */
  world.step = function step(dt, move, jump, duck, attract) {
    const s = state;
    let events = EVENT_NONE;
    if (s.caught || s.escaped) return events;
    s.time += dt;
    const turkey = s.turkey;

    if (attract) {
      // Title screen: the farm scrolls by and the turkey trots in place.
      s.distanceM += (TURKEY.baseSpeed * 0.4 * dt) / PX_PER_M;
      turkey.runCycle += dt * 9;
      for (let i = s.particles.length - 1; i >= 0; i -= 1) {
        const p = s.particles[i];
        p.age += dt;
        if (p.age >= p.life) s.particles.splice(i, 1);
      }
      return events;
    }

    if (s.stumble > 0) s.stumble -= dt;
    const speed = s.stumble > 0 ? cruiseSpeed() * 0.25 : cruiseSpeed();
    s.speed = speed;
    const dx = speed * dt;
    s.distanceM += dx / PX_PER_M;
    s.score += (dx / PX_PER_M) * SCORE.metre;
    turkey.runCycle += dt * (8 + speed / 60);
    turkey.x = Math.max(40, Math.min(FIELD.width - 320, turkey.x + move * 130 * dt));

    // Jump and duck.
    turkey.ducking = duck && turkey.onGround;
    if (jump && turkey.onGround && s.stumble <= 0) {
      turkey.vy = -TURKEY.jumpVelocity;
      turkey.onGround = false;
    }
    if (!turkey.onGround) {
      turkey.vy += TURKEY.gravity * dt;
      turkey.y += turkey.vy * dt;
      if (turkey.y >= GROUND_Y - TURKEY.height) {
        turkey.y = GROUND_Y - TURKEY.height;
        turkey.vy = 0;
        turkey.onGround = true;
      }
    }

    // The farmer gains on a stumble and on mud, and loses ground on a clean run.
    s.gap = Math.min(GAP_MAX, s.gap + GAP_RECOVER_PER_S * dt);
    if (turkey.ducking) s.gap = Math.max(0, s.gap - GAP_DUCK_LOSS_PER_S * dt);

    // Spawn the next group once the turkey has run far enough.
    if (s.distanceM >= s.nextSpawnM) spawnGroup();

    const height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
    const body = { x: turkey.x + 4, y: turkey.y + (TURKEY.height - height), width: TURKEY.width - 8, height };

    // Obstacles drift left at run speed (knives fly faster), and collide.
    for (let i = s.obstacles.length - 1; i >= 0; i -= 1) {
      const o = s.obstacles[i];
      if (!o.active) continue;
      o.x -= (o.kind === KIND_KNIFE ? o.flySpeed || SHAPES[KIND_KNIFE].flySpeed : speed) * dt;
      if (o.kind === KIND_OVEN) {
        if (random() < 0.35) {
          state.particles.push({
            x: o.x + 10 + random() * (o.width - 20), y: o.y + 8, vx: (random() - 0.5) * 20, vy: -70 - random() * 60,
            life: 0.4 + random() * 0.3, age: 0, color: random() < 0.5 ? '#ff9a3c' : '#ffd23c', size: 3 + random() * 4,
          });
        }
      }
      if (o.x + o.width < -20) {
        o.active = false;
        s.obstacles.splice(i, 1);
        continue;
      }
      if (o.kind === KIND_MUD) {
        if (overlaps(body, o)) {
          s.gap = Math.max(0, s.gap - GAP_MUD_LOSS * dt * 2);
          events |= EVENT_MUD;
        }
        continue;
      }
      if (overlaps(body, o)) {
        o.active = false;
        s.obstacles.splice(i, 1);
        s.lives -= 1;
        s.stumble = TURKEY.stumbleSeconds;
        s.gap = Math.max(0, s.gap - GAP_HIT_LOSS);
        burst(turkey.x + TURKEY.width / 2, turkey.y + 20, '#ffffff', 14, 220);
        burst(turkey.x + TURKEY.width / 2, turkey.y + 20, '#e8a33d', 10, 160);
        events |= EVENT_HIT;
        if (s.lives <= 0 || s.gap <= 0) {
          s.caught = true;
          events |= EVENT_OVER;
          return events;
        }
      }
    }

    // Pickups drift left and are collected on touch.
    for (let i = s.pickups.length - 1; i >= 0; i -= 1) {
      const p = s.pickups[i];
      if (!p.active) continue;
      p.x -= speed * dt;
      p.bob += dt * 4;
      if (p.x + p.width < -20) {
        s.pickups.splice(i, 1);
        continue;
      }
      const box = { x: p.x - 4, y: p.y - 4 + Math.sin(p.bob) * 3, width: p.width + 8, height: p.height + 8 };
      if (overlaps(body, box)) {
        s.pickups.splice(i, 1);
        const points = p.kind === KIND_FEATHER ? SCORE.feather : SCORE.corn;
        s.score += points;
        burst(p.x + p.width / 2, p.y, p.kind === KIND_FEATHER ? '#ffd23c' : '#ffcf4d', 8, 140);
        events |= EVENT_PICKUP;
      }
    }

    // Particles age out.
    for (let i = s.particles.length - 1; i >= 0; i -= 1) {
      const p = s.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      if (p.age >= p.life) s.particles.splice(i, 1);
    }

    // The farmer catches the turkey when the gap is gone.
    if (s.gap <= 0) {
      s.caught = true;
      events |= EVENT_OVER;
      return events;
    }

    // The forest gate: run the full distance and the turkey is free.
    if (s.distanceM >= ESCAPE_DISTANCE_M) {
      s.escaped = true;
      s.score += SCORE.escapeBonus;
      burst(turkey.x + TURKEY.width / 2, turkey.y, '#7ddc5f', 26, 260);
      events |= EVENT_WIN;
    }
    return events;
  };

  return world;
}

/** Re-export the step so the loop and the autopilot share one constant. */
export { STEP };
