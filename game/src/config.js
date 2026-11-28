// Turkey Run: Escape Thanksgiving — tuning constants, one place for every number
// the world, the renderer and the screenshot autopilot share.

/** The logical playfield the renderer scales to the canvas. */
export const FIELD = { width: 960, height: 540 };

/** Ground line: the turkey's feet stand here when it runs. */
export const GROUND_Y = 452;

/** Fixed simulation step, seconds. */
export const STEP = 1 / 60;

/** How far the turkey must run to reach the forest gate and escape. */
export const ESCAPE_DISTANCE_M = 1000;

/** Lives: three hits and the farmer catches the turkey. */
export const LIVES = 3;

/** The farmer's gap: 100 is a safe lead, 0 is caught. Starts here. */
export const GAP_START = 62;
export const GAP_MAX = 100;
/** Lead the turkey rebuilds each second of clean running. */
export const GAP_RECOVER_PER_S = 1.6;
/** Lead lost on a stumble, on mud, and while ducking under a knife. */
export const GAP_HIT_LOSS = 16;
export const GAP_MUD_LOSS = 7;
export const GAP_DUCK_LOSS_PER_S = 2.5;

/** Turkey physics. */
export const TURKEY = {
  width: 64,
  height: 58,
  duckHeight: 38,
  /** Horizontal cruise speed, px/s, at the start of a run. */
  baseSpeed: 250,
  /** Extra cruise speed once the turkey is deep into the run. */
  maxBonusSpeed: 130,
  jumpVelocity: 1200,
  gravity: 2600,
  /** Seconds the turkey is stunned and cannot jump after a hit. */
  stumbleSeconds: 0.55,
};

/** Pixels of run per metre of distance shown on the HUD: a full escape takes about a minute. */
export const PX_PER_M = 16;

/** Spawn pacing: seconds between obstacle groups, shrinking with distance. */
export const SPAWN = {
  firstAtM: 18,
  baseIntervalS: 1.55,
  minIntervalS: 0.85,
  /** Corn appears in arcs over gaps and in lines on the ground. */
  cornChance: 0.55,
  featherChance: 0.12,
};

/** Points. */
export const SCORE = {
  corn: 10,
  feather: 50,
  metre: 1,
  escapeBonus: 500,
};

/** Best-score key in localStorage. */
export const BEST_KEY = 'turkey-run-best';
