// Four-Season Acres: mouse and keyboard, and which tool is in hand.
// The canvas is scaled to fit the window, so every pointer position is mapped
// back into the game's own 1280x800 coordinates before anything reads it.
import { GRID, TOOL_ORDER, TOOLS } from './config.js';

export function createInput(canvas) {
  const input = {
    mouseX: -1,
    mouseY: -1,
    mouseDown: false,
    clicked: null, // { x, y } consumed once per frame by the game
    tool: 'seed_radish',
    cursor: { col: 0, row: 0 }, // keyboard cursor over the beds
    keys: new Set(),
  };

  function toGame(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toGame(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toGame(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.clicked = { x: p.x, y: p.y };
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  canvas.addEventListener('mouseleave', () => {
    input.mouseX = -1;
    input.mouseY = -1;
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.key.toLowerCase());
    for (const id of TOOL_ORDER) {
      if (TOOLS[id].key === event.key) input.tool = id;
    }
    if (event.key.toLowerCase() === 'w') input.tool = 'can';
    if (event.key.toLowerCase() === 'x') input.tool = 'shovel';
    if (event.key === 'ArrowLeft') input.cursor.col = Math.max(0, input.cursor.col - 1);
    if (event.key === 'ArrowRight') input.cursor.col = Math.min(GRID.cols - 1, input.cursor.col + 1);
    if (event.key === 'ArrowUp') input.cursor.row = Math.max(0, input.cursor.row - 1);
    if (event.key === 'ArrowDown') input.cursor.row = Math.min(GRID.rows - 1, input.cursor.row + 1);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });
  return input;
}

/** Which bed cell a game-space point is over, or null when it is not a bed. */
export function plotAt(x, y) {
  const cellW = GRID.w / GRID.cols;
  const cellH = GRID.h / GRID.rows;
  if (x < GRID.x || x >= GRID.x + GRID.w || y < GRID.y || y >= GRID.y + GRID.h) return null;
  return {
    col: Math.floor((x - GRID.x) / cellW),
    row: Math.floor((y - GRID.y) / cellH),
  };
}

export function plotRect(col, row) {
  const cellW = GRID.w / GRID.cols;
  const cellH = GRID.h / GRID.rows;
  const pad = 7;
  return {
    x: GRID.x + col * cellW + pad,
    y: GRID.y + row * cellH + pad,
    w: cellW - pad * 2,
    h: cellH - pad * 2,
  };
}
