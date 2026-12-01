// Four-Season Acres: the game loop and the screen machine.
// Title -> play -> (night summary) -> play ... -> year-end. A ?shot= query
// stages one fixed frame instead of running the loop, for screenshots.
import { CANVAS, GRID, TOOLS, cropForTool } from './config.js';
import { createInput, plotAt } from './input.js';
import { render } from './render.js';
import { buildShotWorld } from './shots.js';
import {
  SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, buySeed, clearPlot, endDay,
  harvestPlot, isRipe, newWorld, plantSeed, squashPest, tick, waterPlot,
} from './world.js';
import { isMuted, sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1');

const input = createInput(canvas);
let world = shot ? buildShotWorld(seed, shot) : newWorld(seed);
let paused = false;
let last = performance.now();

// Test hook: the play-test probe reads the live world through this.
window.__game = { get world() { return world; }, input, get paused() { return paused; } };

function playSound(kind) {
  if (kind === 'plant') sfx.plant();
  else if (kind === 'water') sfx.water();
  else if (kind === 'harvest') sfx.harvest();
  else if (kind === 'coin') sfx.coin();
  else if (kind === 'squash') sfx.squash();
  else if (kind === 'error') sfx.error();
}

/** Use the tool in hand on one bed. Returns true when something happened. */
function useToolOn(col, row) {
  const plot = world.plots[row * GRID.cols + col];
  if (plot.pest) {
    const result = squashPest(world, col, row);
    if (result) {
      playSound('squash');
      return true;
    }
  }
  const cropId = cropForTool(input.tool);
  if (cropId) {
    const result = plantSeed(world, col, row, cropId);
    playSound(result === 'plant' ? 'plant' : 'error');
    return result === 'plant';
  }
  if (input.tool === 'can') {
    const result = waterPlot(world, col, row);
    playSound(result === 'water' ? 'water' : 'error');
    return result === 'water';
  }
  if (input.tool === 'shovel') {
    const result = clearPlot(world, col, row);
    playSound(result === 'plant' ? 'plant' : 'error');
    return result === 'plant';
  }
  return false;
}

/** A ripe crop is harvested by clicking it, whatever tool is in hand. */
function clickBed(col, row) {
  const plot = world.plots[row * GRID.cols + col];
  if (plot.crop !== null && isRipe(plot)) {
    const result = harvestPlot(world, col, row);
    if (result === 'harvest') {
      playSound('harvest');
      setTimeout(() => playSound('coin'), 120);
    }
    return true;
  }
  return useToolOn(col, row);
}

function countRipe() {
  return world.plots.filter((p) => p.crop !== null && isRipe(p)).length;
}

function endDayFlow() {
  const ripeBefore = countRipe();
  const summary = endDay(world);
  const ripeAfter = countRipe();
  if (world.screen === SCREEN_OVER) playSound('season');
  else if (ripeAfter > ripeBefore) {
    // Something ripened overnight: chime and say so, so the player looks.
    playSound('harvest');
    const n = ripeAfter - ripeBefore;
    world.message = `${n} crop${n > 1 ? 's' : ''} ripened overnight — click to harvest!`;
    world.messageAt = world.time;
  } else playSound('dayEnd');
  if (summary.weather === 'Rain') {
    // Rain already watered the beds inside endDay; say so plainly.
    world.message = 'Rain overnight — every bed drank for free.';
    world.messageAt = world.time;
  }
  return summary;
}

/** Where a click lands: seed rows, the End Day button, or a bed. */
function handleClick(x, y) {
  if (world.screen === SCREEN_TITLE) {
    world.screen = SCREEN_PLAY;
    playSound('season');
    return;
  }
  if (world.screen === SCREEN_OVER) return;
  if (world.daySummary) {
    world.daySummary = null;
    return;
  }
  // Seed pouch rows: click to buy one more seed.
  if (x >= 8 && x <= 196 && y >= 174 && y <= 398) {
    const idx = Math.floor((y - 174) / 56);
    const cropIds = ['radish', 'tomato', 'pumpkin', 'moonberry'];
    if (idx >= 0 && idx < 4) {
      playSound(buySeed(world, cropIds[idx]) === 'coin' ? 'coin' : 'error');
      return;
    }
  }
  // End Day button.
  if (x >= 1084 && x <= 1272 && y >= 516 && y <= 568) {
    endDayFlow();
    return;
  }
  const cell = plotAt(x, y);
  if (cell) clickBed(cell.col, cell.row);
}

function handleKey(key) {
  if (key === 'm') {
    toggleMute();
    return;
  }
  if (key === 'p' && world.screen === SCREEN_PLAY) {
    paused = !paused;
    return;
  }
  if (paused) return;
  if (world.screen === SCREEN_TITLE && (key === ' ' || key === 'enter')) {
    world.screen = SCREEN_PLAY;
    playSound('season');
    return;
  }
  if (world.screen === SCREEN_OVER) {
    if (key === 'r') world = newWorld(seed + 1);
    return;
  }
  if (world.screen !== SCREEN_PLAY) return;
  if (world.daySummary) {
    if (key === ' ' || key === 'enter') world.daySummary = null;
    return;
  }
  if (key === ' ') {
    // Space uses the tool in hand on the keyboard cursor's bed.
    clickBed(input.cursor.col, input.cursor.row);
    return;
  }
  if (key === 'enter') endDayFlow();
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  handleKey(key);
});

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tick(world, dt);
  if (input.clicked) {
    const click = input.clicked;
    input.clicked = null;
    if (!paused) handleClick(click.x, click.y);
  }
  render(ctx, world, input, paused);
  requestAnimationFrame(frame);
}

if (shot) {
  // The play and harvest frames show the watering can in hand, over a bed,
  // mid-pour — the tool the screenshots must show, as a real player holds it.
  if (shot === 'play' || shot === 'harvest') {
    input.tool = 'can';
    input.mouseX = 541;
    input.mouseY = 197;
    input.mouseDown = true;
  }
  // A staged frame: paint once (twice, so any first-frame state settles),
  // then tell the screenshot driver the frame is ready.
  render(ctx, world, input, false);
  render(ctx, world, input, false);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
