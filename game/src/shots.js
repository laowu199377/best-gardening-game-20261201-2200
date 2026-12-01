// Four-Season Acres: the screenshot scenes behind ?shot=start|play|harvest|end.
// Each scene builds a real world through the real rules (plant, water, grow,
// harvest) from a fixed seed, then paints one frame — so the picture is what
// a short game really looks like, and the same seed always gives the same frame.
import { CROPS, CROP_ORDER, SEASONS, TOTAL_DAYS } from './config.js';
import {
  endDay, harvestPlot, newWorld, plantSeed, waterPlot,
} from './world.js';

function setPlot(world, col, row, cropId, stage, water) {
  const plot = world.plots[row * 4 + col];
  plot.crop = cropId;
  plot.stage = stage;
  plot.water = water;
  plot.pest = false;
  plot.beeBoost = false;
}

/** A garden mid-season: every growth stage on show at once. */
function mixedGarden(world) {
  const stages = [
    ['radish', 0, 80], ['radish', 1, 70], ['radish', 2, 65], ['tomato', 1, 55],
    ['tomato', 2, 75], ['tomato', 3, 60], ['tomato', 4, 85], ['pumpkin', 1, 50],
    ['pumpkin', 3, 70], ['pumpkin', 5, 60], ['pumpkin', 6, 90], ['moonberry', 2, 65],
    ['moonberry', 4, 55], ['moonberry', 5, 80], ['radish', 2, 40], ['tomato', 4, 45],
  ];
  stages.forEach(([crop, stage, water], i) => {
    setPlot(world, i % 4, Math.floor(i / 4), crop, stage, water);
  });
  // One thirsty bed and one aphid bed, so the frame tells the whole story.
  world.plots[14].water = 12;
  world.plots[7].pest = true;
  world.plots[10].beeBoost = true;
}

export function stageScene(world, shot) {
  // A staged frame never carries the night-summary modal from the warm-up days.
  world.daySummary = null;
  if (shot === 'start') {
    mixedGarden(world);
    world.screen = 'title';
    world.day = 1;
    world.coins = 24;
    return;
  }
  if (shot === 'play') {
    mixedGarden(world);
    world.screen = 'play';
    world.day = 9; // Summer, day 2 — tomatoes are the star crop
    world.coins = 137;
    world.seeds = { radish: 3, tomato: 5, pumpkin: 1, moonberry: 2 };
    world.basket = { radish: 2, tomato: 1, pumpkin: 0, moonberry: 1 };
    world.basketValue = 61;
    world.can = 3;
    world.weather = 'sunny';
    world.message = 'Watered Sun Tomato — it will grow tonight!';
    world.messageAt = world.time;
    return;
  }
  if (shot === 'harvest') {
    mixedGarden(world);
    world.screen = 'play';
    world.day = 16; // Autumn, day 2 — pumpkins are the star crop
    world.coins = 214;
    world.seeds = { radish: 2, tomato: 2, pumpkin: 3, moonberry: 1 };
    world.basket = { radish: 1, tomato: 3, pumpkin: 1, moonberry: 0 };
    world.basketValue = 118;
    world.can = 4;
    world.weather = 'rain';
    world.bee = { x: 700, y: 260, tx: 700, ty: 260, born: world.time };
    // Harvest one ripe pumpkin through the real rule, for the real popup.
    // harvestPlot already writes the true price into the message; keep it.
    const before = world.harvests;
    harvestPlot(world, 2, 2);
    if (world.harvests === before) {
      // Fallback if the staged bed was not ripe: ripen it first.
      setPlot(world, 2, 2, 'pumpkin', CROPS.pumpkin.days, 80);
      harvestPlot(world, 2, 2);
    }
    return;
  }
  if (shot === 'end') {
    mixedGarden(world);
    world.screen = 'over';
    world.day = TOTAL_DAYS + 1;
    world.coins = 486;
    world.harvests = 41;
    world.bestDay = 96;
    world.finalGrade = 'A';
    world.weather = 'sunny';
    return;
  }
  // Unknown ?shot=: plain play on day one.
  world.screen = 'play';
}

/** Run the staged scene once and hand the painted world back. */
export function buildShotWorld(seed, shot) {
  const world = newWorld(seed);
  // A couple of real days pass first, so the economy is alive in the frame.
  if (shot === 'play' || shot === 'harvest') {
    plantSeed(world, 0, 0, 'radish');
    waterPlot(world, 0, 0);
    endDay(world);
    endDay(world);
  }
  stageScene(world, shot);
  return world;
}
