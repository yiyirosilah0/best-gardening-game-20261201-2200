// Sproutwick — a four-season gardening game.
// The world: pure game logic, no DOM, so Node can import it for tests. One step is 1/60 s.
// A plot holds a crop (or nothing), its growth 0..1, soil wetness 0..1 and maybe a weed.
import {
  BED_GAP_X, BED_GAP_Y, BED_H, BED_W, COLS, CROP_KEYS, CROPS, DAY_LEN,
  DAYS_PER_SEASON, DAY_SCORE_BONUS, GARDEN, HARVEST_SCORE_BONUS, ROWS,
  SEASONS, SEASON_GROWTH, START_COINS, WATER_COST, WATER_MAX, WATER_REGEN,
  WEED_EVERY, WELL,
} from './config.js';
import { randomInt } from './random.js';

export const EVENT_PLANT = 'plant';
export const EVENT_WATER = 'water';
export const EVENT_HARVEST = 'harvest';
export const EVENT_WEED = 'weed';
export const EVENT_BUY = 'buy';
export const EVENT_DENY = 'deny';
export const EVENT_DAY = 'day';
export const EVENT_SEASON = 'season';
export const EVENT_OVER = 'over';

const GARDENER_SPEED = 260;
const REACH = 170;

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function bedRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  const totalW = COLS * BED_W + (COLS - 1) * BED_GAP_X;
  const totalH = ROWS * BED_H + (ROWS - 1) * BED_GAP_Y;
  const x0 = GARDEN.x + (GARDEN.w - totalW) / 2;
  const y0 = GARDEN.y + (GARDEN.h - totalH) / 2;
  return { x: x0 + col * (BED_W + BED_GAP_X), y: y0 + row * (BED_H + BED_GAP_Y), w: BED_W, h: BED_H };
}

export function createWorld(rng) {
  const seeds = {};
  const harvest = {};
  for (const key of CROP_KEYS) {
    seeds[key] = CROPS[key].seedStart;
    harvest[key] = 0;
  }
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i += 1) {
    plots.push({ crop: null, growth: 0, wet: 0, weed: false });
  }
  const world = {
    rng,
    time: 0,
    day: 1,
    dayTime: 0,
    coins: START_COINS,
    score: 0,
    coinsEarned: 0,
    harvests: 0,
    seeds,
    harvest,
    water: WATER_MAX,
    plots,
    gardener: { x: GARDEN.x + GARDEN.w / 2, y: GARDEN.y + GARDEN.h - 16, tool: 'carrot', watering: 0, facing: 1 },
    toasts: [],
    weedTimer: WEED_EVERY * 0.6,
    over: false,
    events: [],
    best: 0,
  };
  return world;
}

export function plotAtPoint(world, x, y) {
  for (let i = 0; i < world.plots.length; i += 1) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function nearestPlot(world) {
  const g = world.gardener;
  let best = -1;
  let bestD = REACH;
  for (let i = 0; i < world.plots.length; i += 1) {
    const r = bedRect(i);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const d = Math.hypot(cx - g.x, cy - g.y);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

function toast(world, text) {
  world.toasts.push({ text, ttl: 2.6 });
  if (world.toasts.length > 4) world.toasts.shift();
}

function plant(world, index) {
  const plot = world.plots[index];
  const tool = world.gardener.tool;
  if (!CROPS[tool]) return false;
  if (plot.crop) { toast(world, 'That bed is already planted'); return false; }
  if (world.seeds[tool] <= 0) {
    toast(world, `No ${CROPS[tool].name} seeds — press B to buy more`);
    world.events.push(EVENT_DENY);
    return false;
  }
  world.seeds[tool] -= 1;
  plot.crop = tool;
  plot.growth = 0;
  plot.wet = 0;
  world.events.push(EVENT_PLANT);
  return true;
}

function waterPlot(world, index) {
  const plot = world.plots[index];
  if (world.water < WATER_COST) {
    toast(world, 'The can is empty — stand by the well to refill');
    world.events.push(EVENT_DENY);
    return false;
  }
  world.water -= WATER_COST;
  plot.wet = 1;
  world.gardener.watering = 0.45;
  world.events.push(EVENT_WATER);
  return true;
}

function harvestPlot(world, index) {
  const plot = world.plots[index];
  if (!plot.crop || plot.growth < 1) return false;
  const crop = CROPS[plot.crop];
  world.coins += crop.value;
  world.coinsEarned += crop.value;
  world.score += crop.value + HARVEST_SCORE_BONUS;
  world.harvests += 1;
  world.harvest[plot.crop] += 1;
  toast(world, `Harvested ${crop.name} +${crop.value} coins`);
  plot.crop = null;
  plot.growth = 0;
  plot.wet = 0;
  world.events.push(EVENT_HARVEST);
  return true;
}

function weedPlot(world, index) {
  const plot = world.plots[index];
  if (!plot.weed) return false;
  plot.weed = false;
  toast(world, 'Weed pulled out');
  world.events.push(EVENT_WEED);
  return true;
}

// Apply the gardener's current tool to one bed. Returns true when something happened.
export function useTool(world, index) {
  if (index < 0 || index >= world.plots.length) return false;
  const tool = world.gardener.tool;
  if (CROPS[tool]) return plant(world, index);
  if (tool === 'water') return waterPlot(world, index);
  if (tool === 'harvest') return harvestPlot(world, index);
  if (tool === 'trowel') return weedPlot(world, index);
  return false;
}

export function buySeeds(world) {
  const tool = world.gardener.tool;
  if (!CROPS[tool]) { toast(world, 'Select a seed first (keys 1–4)'); return false; }
  const crop = CROPS[tool];
  const price = crop.seedCost * 3;
  if (world.coins < price) {
    toast(world, `Need ${price} coins for 3 ${crop.name} seeds`);
    world.events.push(EVENT_DENY);
    return false;
  }
  world.coins -= price;
  world.seeds[tool] += 3;
  toast(world, `Bought 3 ${crop.name} seeds`);
  world.events.push(EVENT_BUY);
  return true;
}

function spawnWeed(world) {
  const candidates = [];
  for (let i = 0; i < world.plots.length; i += 1) {
    const p = world.plots[i];
    if (!p.weed) candidates.push(i);
  }
  if (candidates.length === 0) return;
  const index = candidates[randomInt(world.rng, 0, candidates.length)];
  world.plots[index].weed = true;
  toast(world, 'A weed sprouted somewhere!');
}

// Advance the world by dt seconds. input: {mx, my, use, buy} where use/buy are edge flags.
export function stepWorld(world, dt, input) {
  world.events = [];
  if (world.over) return;
  world.time += dt;

  // The gardener walks the paths between the beds.
  const g = world.gardener;
  const len = Math.hypot(input.mx, input.my);
  if (len > 0.01) {
    g.x += (input.mx / len) * GARDENER_SPEED * dt;
    g.y += (input.my / len) * GARDENER_SPEED * dt;
    g.facing = input.mx < -0.01 ? -1 : input.mx > 0.01 ? 1 : g.facing;
  }
  g.x = Math.max(GARDEN.x + 10, Math.min(GARDEN.x + GARDEN.w - 10, g.x));
  g.y = Math.max(GARDEN.y + 10, Math.min(GARDEN.y + GARDEN.h - 10, g.y));
  if (g.watering > 0) g.watering -= dt;

  // The well refills the can when the gardener stands beside it; it also trickles back.
  const wellD = Math.hypot(g.x - WELL.x, g.y - WELL.y);
  if (wellD < 70) world.water = Math.min(WATER_MAX, world.water + 45 * dt);
  else world.water = Math.min(WATER_MAX, world.water + WATER_REGEN * dt);

  if (input.buy) buySeeds(world);
  if (input.use) {
    const index = nearestPlot(world);
    if (index >= 0) useTool(world, index);
  }

  // Crops grow when their soil is wet; a weed chokes the bed entirely.
  const season = seasonOf(world.day);
  const rate = SEASON_GROWTH[season];
  for (const plot of world.plots) {
    if (!plot.crop || plot.weed) continue;
    if (plot.growth < 1) {
      const speed = (plot.wet > 0 ? 1 : 0.25) * rate;
      plot.growth = Math.min(1, plot.growth + (dt * speed) / CROPS[plot.crop].grow);
    }
    plot.wet = Math.max(0, plot.wet - dt / 8);
  }

  // Weeds arrive on their own schedule.
  world.weedTimer -= dt;
  if (world.weedTimer <= 0) {
    world.weedTimer = WEED_EVERY * (0.8 + world.rng() * 0.4);
    spawnWeed(world);
  }

  // Toasts fade.
  for (const t of world.toasts) t.ttl -= dt;
  world.toasts = world.toasts.filter((t) => t.ttl > 0);

  // The day turns; a new season starts every three days; day 12 ends the year.
  world.dayTime += dt / DAY_LEN;
  if (world.dayTime >= 1) {
    world.dayTime = 0;
    world.day += 1;
    world.score += DAY_SCORE_BONUS;
    world.events.push(EVENT_DAY);
    if (world.day > SEASONS.length * DAYS_PER_SEASON) {
      world.over = true;
      world.events.push(EVENT_OVER);
    } else if (dayInSeason(world.day) === 1) {
      toast(world, `A new season: ${seasonOf(world.day)}`);
      world.events.push(EVENT_SEASON);
    } else {
      toast(world, `Day ${world.day} — ${seasonOf(world.day)}`);
    }
  }
}

// Growth stage 0..3 for drawing: seed, sprout, growing, mature.
export function growthStage(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 3;
  if (plot.growth >= 0.55) return 2;
  if (plot.growth >= 0.18) return 1;
  return 0;
}
