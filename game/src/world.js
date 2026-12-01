// Four-Season Acres: the garden itself — plots, days, weather, pests, bees,
// the basket and the market. No drawing here; render.js reads this state.
import {
  BEE_CHANCE, CAN_CHARGES, CROPS, CROP_ORDER, GRID, NEIGHBOUR_BONUS,
  NIGHT_DRY, PEST_CHANCE, SEASONS, STAR_MULTIPLIER, START_COINS, START_SEEDS,
  THIRSTY_BELOW, TOTAL_DAYS, WATER_PER_POUR, WEATHER, seasonOf,
} from './config.js';
import { mulberry32, pickWeighted } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function newPlot() {
  return { crop: null, stage: 0, water: 40, pest: false, beeBoost: false, born: 0 };
}

export function newWorld(seed) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) plots.push(newPlot());
  return {
    seed,
    rng,
    screen: SCREEN_TITLE,
    day: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    basket: { radish: 0, tomato: 0, pumpkin: 0, moonberry: 0 },
    basketValue: 0, // coins the basket will fetch at market, priced at harvest
    plots,
    weather: 'sunny',
    can: CAN_CHARGES,
    harvests: 0,
    bestDay: 0,
    soldToday: 0,
    message: '',
    messageAt: 0,
    popups: [], // { x, y, text, color, born }
    particles: [], // { x, y, vx, vy, color, born, life }
    bee: null, // { x, y, tx, ty, born }
    time: 0,
    daySummary: null, // { sold, earned, rained } shown after End Day
    finalGrade: '',
  };
}

export function plotIndex(col, row) {
  return row * GRID.cols + col;
}

export function isRipe(plot) {
  return plot.crop !== null && plot.stage >= CROPS[plot.crop].days;
}

export function growthFraction(plot) {
  if (plot.crop === null) return 0;
  return Math.min(1, plot.stage / CROPS[plot.crop].days);
}

/** Same-crop orthogonal neighbours, for the companion-planting bonus. */
export function neighbourCount(world, col, row) {
  const plot = world.plots[plotIndex(col, row)];
  if (plot.crop === null) return 0;
  let count = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dc, dr] of dirs) {
    const c = col + dc;
    const r = row + dr;
    if (c < 0 || c >= GRID.cols || r < 0 || r >= GRID.rows) continue;
    if (world.plots[plotIndex(c, r)].crop === plot.crop) count += 1;
  }
  return count;
}

export function sellPrice(world, col, row) {
  const plot = world.plots[plotIndex(col, row)];
  const crop = CROPS[plot.crop];
  let price = crop.sell;
  if (plot.pest) price = Math.max(1, Math.floor(price / 2));
  const bonus = Math.min(2, neighbourCount(world, col, row));
  price = Math.round(price * (1 + NEIGHBOUR_BONUS * bonus));
  if (seasonOf(world.day).star === plot.crop) price *= STAR_MULTIPLIER;
  return price;
}

export function setMessage(world, text) {
  world.message = text;
  world.messageAt = world.time;
}

export function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color: color || '#fff8d6', born: world.time });
}

export function burst(world, x, y, color, n) {
  for (let i = 0; i < n; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const speed = 30 + world.rng() * 70;
    world.particles.push({
      x, y,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 30,
      color, born: world.time, life: 0.7 + world.rng() * 0.4,
    });
  }
}

export function plantSeed(world, col, row, cropId) {
  const plot = world.plots[plotIndex(col, row)];
  if (plot.crop !== null) { setMessage(world, 'That bed is already planted.'); return 'error'; }
  if (world.seeds[cropId] <= 0) { setMessage(world, `No ${CROPS[cropId].name} seeds left — buy more.`); return 'error'; }
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.stage = 0;
  plot.water = Math.max(plot.water, 30);
  plot.pest = false;
  plot.born = world.day;
  setMessage(world, `Planted ${CROPS[cropId].name}. Water it tonight!`);
  return 'plant';
}

export function waterPlot(world, col, row) {
  const plot = world.plots[plotIndex(col, row)];
  if (plot.crop === null) { setMessage(world, 'Nothing planted in that bed.'); return 'error'; }
  if (world.can <= 0) { setMessage(world, 'The can is empty — it refills tomorrow.'); return 'error'; }
  if (plot.water >= 95) { setMessage(world, 'That soil is already soaked.'); return 'error'; }
  world.can -= 1;
  plot.water = Math.min(100, plot.water + WATER_PER_POUR);
  return 'water';
}

export function harvestPlot(world, col, row) {
  const plot = world.plots[plotIndex(col, row)];
  if (plot.crop === null) return 'error';
  if (!isRipe(plot)) { setMessage(world, `${CROPS[plot.crop].name} is not ripe yet.`); return 'error'; }
  const cropId = plot.crop;
  // Price it now, while the plot still knows its neighbours and season:
  // star crops and companion-planted beds pay more, aphid-nibbled ones less.
  const price = sellPrice(world, col, row);
  world.basket[cropId] += 1;
  world.basketValue += price;
  world.harvests += 1;
  const px = GRID.x + ((col + 0.5) * GRID.w) / GRID.cols;
  const py = GRID.y + ((row + 0.5) * GRID.h) / GRID.rows;
  addPopup(world, px, py - 40, `+${price}`, '#ffd43b');
  world.plots[plotIndex(col, row)] = newPlot();
  setMessage(world, `Harvested ${CROPS[cropId].name} — worth ${price} coins at market.`);
  return 'harvest';
}

export function clearPlot(world, col, row) {
  const plot = world.plots[plotIndex(col, row)];
  if (plot.crop === null && !plot.pest) { setMessage(world, 'That bed is already empty.'); return 'error'; }
  world.plots[plotIndex(col, row)] = newPlot();
  setMessage(world, 'Bed cleared.');
  return 'plant';
}

export function squashPest(world, col, row) {
  const plot = world.plots[plotIndex(col, row)];
  if (!plot.pest) return null;
  plot.pest = false;
  setMessage(world, 'Squashed the aphids!');
  return 'squash';
}

export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.coins < crop.seedCost) { setMessage(world, `Not enough coins for ${crop.name} seeds.`); return 'error'; }
  world.coins -= crop.seedCost;
  world.seeds[cropId] += 1;
  setMessage(world, `Bought 1 ${crop.name} seed.`);
  return 'coin';
}

function rollWeather(world) {
  const entries = Object.entries(WEATHER).map(([id, w]) => ({ id, weight: w.weight }));
  return pickWeighted(world.rng, entries).id;
}

function sellBasket(world) {
  let sold = 0;
  for (const cropId of CROP_ORDER) sold += world.basket[cropId];
  return { earned: world.basketValue, sold };
}

/** The night's work: growth, drying, rain, pests and one visiting bee. */
export function endDay(world) {
  const summary = { sold: 0, earned: 0, grown: 0, thirsty: 0, pests: 0, weather: '' };
  const sold = sellBasket(world);
  summary.sold = sold.sold;
  summary.earned = sold.earned;
  world.coins += sold.earned;
  world.soldToday = sold.earned;
  if (sold.earned > world.bestDay) world.bestDay = sold.earned;
  world.basket = { radish: 0, tomato: 0, pumpkin: 0, moonberry: 0 };
  world.basketValue = 0;

  // Weather for the new day.
  world.weather = rollWeather(world);
  summary.weather = WEATHER[world.weather].name;
  if (world.weather === 'rain') {
    for (const plot of world.plots) plot.water = Math.min(100, plot.water + WEATHER.rain.rain);
  }

  for (const plot of world.plots) {
    if (plot.crop === null) continue;
    const dry = world.weather === 'heat' ? NIGHT_DRY + WEATHER.heat.dry : NIGHT_DRY;
    plot.water = Math.max(0, plot.water - dry);
    if (plot.water >= THIRSTY_BELOW && !plot.pest) {
      if (!isRipe(plot)) {
        plot.stage += 1;
        if (plot.beeBoost) { plot.stage += 1; plot.beeBoost = false; }
        summary.grown += 1;
      }
    } else if (plot.water < THIRSTY_BELOW) {
      summary.thirsty += 1;
    }
  }

  // Aphids move in overnight.
  for (const plot of world.plots) {
    if (plot.crop !== null && !plot.pest && !isRipe(plot) && world.rng() < PEST_CHANCE) {
      plot.pest = true;
      summary.pests += 1;
    }
  }

  // A bee may visit and bless one growing crop with a bonus night of growth.
  if (world.rng() < BEE_CHANCE) {
    const growing = world.plots.filter((p) => p.crop !== null && !isRipe(p));
    if (growing.length > 0) {
      const lucky = growing[Math.floor(world.rng() * growing.length)];
      lucky.beeBoost = true;
      world.bee = { x: -40, y: 90, tx: 640, ty: 300, born: world.time };
    }
  }

  world.can = CAN_CHARGES;
  world.day += 1;
  if (world.day > TOTAL_DAYS) {
    world.screen = SCREEN_OVER;
    world.finalGrade = gradeFor(world.coins);
  } else if (seasonOf(world.day).name !== seasonOf(world.day - 1).name) {
    setMessage(world, `${seasonOf(world.day).name} has arrived — ${seasonOf(world.day).blurb}.`);
  }
  world.daySummary = summary;
  return summary;
}

export function gradeFor(coins) {
  if (coins >= 600) return 'S';
  if (coins >= 420) return 'A';
  if (coins >= 280) return 'B';
  if (coins >= 160) return 'C';
  return 'D';
}

/** Advance particles, popups and the bee; called every frame with dt seconds. */
export function tick(world, dt) {
  world.time += dt;
  world.popups = world.popups.filter((p) => world.time - p.born < 1.4);
  for (const p of world.popups) p.y -= 28 * dt;
  world.particles = world.particles.filter((p) => world.time - p.born < p.life);
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 120 * dt;
  }
  if (world.bee) {
    const bee = world.bee;
    const t = Math.min(1, (world.time - bee.born) / 2.5);
    bee.x = -40 + (bee.tx + 40) * t;
    bee.y = bee.ty + Math.sin(world.time * 6) * 8;
    if (t >= 1) world.bee = null;
  }
}
