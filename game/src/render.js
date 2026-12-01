// Four-Season Acres: everything the player sees, drawn on one canvas.
// Beds and crops are the hero; the panels frame them, never cover them.
import {
  CANVAS, CROPS, CROP_ORDER, DAYS_PER_SEASON, GRID, SEASONS, TOTAL_DAYS,
  TOOLS, TOOL_ORDER, cropForTool, dayInSeason, seasonOf,
} from './config.js';
import { growthFraction, isRipe, neighbourCount, plotIndex, sellPrice } from './world.js';
import { plotAt, plotRect } from './input.js';

const INK = '#2d2118';
const PANEL = '#fff6e0';
const PANEL_EDGE = '#d9b380';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function soilColor(water) {
  if (water >= 60) return '#5d3a1e';
  if (water >= 25) return '#7a4e28';
  return '#a9743f';
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One crop at its growth fraction, centred at (x, y) with size s. */
export function drawCrop(ctx, cropId, frac, ripe, cx, y, s) {
  const crop = CROPS[cropId];
  const base = y;
  if (frac < 0.15) {
    // Just sown: two seed dots and the first green shoot.
    ctx.fillStyle = crop.seed;
    ctx.beginPath(); ctx.arc(cx - 6, base - 4, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 6, base - 3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.lineTo(cx, base - 8); ctx.stroke();
    return;
  }
  const h = s * (0.35 + 0.65 * frac);
  if (cropId === 'radish') {
    leaf(ctx, cx - 6, base - h * 0.5, h * 0.55, -0.5, crop.leaf);
    leaf(ctx, cx + 6, base - h * 0.5, h * 0.55, 0.5, crop.leaf);
    leaf(ctx, cx, base - h * 0.6, h * 0.6, 0, '#57c465');
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.arc(cx, base - 6, s * 0.22 + frac * 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(cx - 4, base - 10, 3, 0, Math.PI * 2); ctx.fill();
  } else if (cropId === 'tomato') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, base); ctx.quadraticCurveTo(cx - 8, base - h * 0.6, cx, base - h); ctx.stroke();
    leaf(ctx, cx - 10, base - h * 0.45, h * 0.4, -0.7, crop.leaf);
    leaf(ctx, cx + 10, base - h * 0.6, h * 0.4, 0.7, crop.leaf);
    const n = 1 + Math.floor(frac * 2.99);
    for (let i = 0; i < n; i += 1) {
      const fx = cx + (i % 2 === 0 ? -12 : 12);
      const fy = base - h * (0.35 + i * 0.22);
      ctx.fillStyle = frac > 0.6 ? crop.fruit : '#7fb069';
      ctx.beginPath(); ctx.arc(fx, fy, 7 + frac * 3, 0, Math.PI * 2); ctx.fill();
    }
  } else if (cropId === 'pumpkin') {
    leaf(ctx, cx - 14, base - h * 0.3, h * 0.5, -0.6, crop.leaf);
    leaf(ctx, cx + 14, base - h * 0.35, h * 0.5, 0.6, crop.leaf);
    const r = s * (0.2 + 0.28 * frac);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath(); ctx.ellipse(cx, base - r * 0.7, r, r * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d9480f';
    ctx.lineWidth = 2;
    for (const off of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.ellipse(cx, base - r * 0.7, r * Math.abs(off + 0.55) * 0.7, r * 0.8, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
  } else {
    // Moonberry: a purple bush with star berries.
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.arc(cx - 10, base - h * 0.35, h * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 10, base - h * 0.35, h * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, base - h * 0.55, h * 0.32, 0, Math.PI * 2); ctx.fill();
    const n = 2 + Math.floor(frac * 3.99);
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2;
      const bx = cx + Math.cos(a) * 14;
      const by = base - h * 0.45 + Math.sin(a) * 10;
      drawStar(ctx, bx, by, 5 + frac * 2, crop.fruit);
    }
  }
  if (ripe) {
    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, base - h * 0.4, s * 0.52, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function drawDroplet(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - 8);
  ctx.quadraticCurveTo(x + 6, y + 2, x, y + 7);
  ctx.quadraticCurveTo(x - 6, y + 2, x, y - 8);
  ctx.fill();
}

function drawCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || 0);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4dabf7';
  roundRect(ctx, -14, -10, 28, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#1971c2';
  ctx.fillRect(-14, -4, 28, 4);
  ctx.strokeStyle = '#1971c2';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(26, -14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, -8); ctx.quadraticCurveTo(-26, -8, -24, 4); ctx.stroke();
  ctx.fillStyle = '#74c0fc';
  ctx.beginPath(); ctx.arc(27, -15, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawAphid(ctx, x, y) {
  ctx.fillStyle = '#343a40';
  ctx.beginPath(); ctx.ellipse(x, y, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#343a40';
  ctx.lineWidth = 1.5;
  for (const dx of [-3, 0, 3]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y + 2); ctx.lineTo(x + dx - 2, y + 6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + dx, y - 2); ctx.lineTo(x + dx - 2, y - 6); ctx.stroke();
  }
}

function drawBee(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath(); ctx.ellipse(-2, -8, 7, 4, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(4, -8, 7, 4, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#343a40';
  ctx.fillRect(-3, -6, 3, 12);
  ctx.fillRect(3, -6, 3, 12);
  ctx.restore();
}

function drawPlot(ctx, world, col, row) {
  const rect = plotRect(col, row);
  const plot = world.plots[plotIndex(col, row)];
  const ripe = isRipe(plot);
  ctx.fillStyle = soilColor(plot.water);
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(rect.x + 8, rect.y + (rect.h / 3) * i);
    ctx.lineTo(rect.x + rect.w - 8, rect.y + (rect.h / 3) * i);
    ctx.stroke();
  }
  if (plot.crop !== null) {
    drawCrop(ctx, plot.crop, growthFraction(plot), ripe, rect.x + rect.w / 2, rect.y + rect.h - 14, 62);
    if (plot.water < 25) {
      drawDroplet(ctx, rect.x + rect.w - 16, rect.y + 16, '#74c0fc');
      ctx.strokeStyle = '#e03131';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(rect.x + rect.w - 22, rect.y + 8); ctx.lineTo(rect.x + rect.w - 10, rect.y + 22); ctx.stroke();
    }
    if (plot.pest) {
      drawAphid(ctx, rect.x + 22, rect.y + rect.h * 0.4);
      drawAphid(ctx, rect.x + rect.w - 24, rect.y + rect.h * 0.55);
      text(ctx, '!', rect.x + rect.w / 2, rect.y + 14, 18, '#ff6b6b', 'center');
    }
    if (plot.beeBoost) drawStar(ctx, rect.x + 18, rect.y + 16, 7, '#ffd43b');
    // Moisture bar along the bottom of the bed.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(rect.x + 10, rect.y + rect.h - 8, rect.w - 20, 4);
    ctx.fillStyle = plot.water < 25 ? '#ff8787' : '#74c0fc';
    ctx.fillRect(rect.x + 10, rect.y + rect.h - 8, (rect.w - 20) * (plot.water / 100), 4);
    if (ripe) {
      const price = sellPrice(world, col, row);
      text(ctx, `${price}c`, rect.x + rect.w / 2, rect.y + rect.h - 22, 15, '#ffd43b', 'center');
    }
  }
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#3d6b35';
  ctx.fillRect(0, 0, CANVAS.width, 56);
  text(ctx, 'FOUR-SEASON ACRES', 16, 29, 24, '#fff8d6');
  const season = seasonOf(Math.min(world.day, TOTAL_DAYS));
  text(ctx, `COINS  ${world.coins}`, CANVAS.width / 2, 29, 26, '#ffd43b', 'center');
  const dayText = world.day > TOTAL_DAYS
    ? 'Year done!'
    : `Day ${world.day} / ${TOTAL_DAYS}  ·  ${season.name} ${dayInSeason(world.day)}  ·  ${world.weather === 'sunny' ? 'Sunny' : world.weather === 'rain' ? 'Rain' : 'Heatwave'}`;
  text(ctx, dayText, CANVAS.width - 16, 29, 18, '#e9f5e3', 'right');
}

function drawCalendar(ctx, world) {
  const x0 = 8;
  const y0 = 64;
  const w = CANVAS.width - 16;
  const cellW = w / TOTAL_DAYS;
  const cellH = 30;
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const season = seasonOf(d);
    const x = x0 + (d - 1) * cellW;
    const past = d < world.day;
    const today = d === world.day && world.day <= TOTAL_DAYS;
    ctx.fillStyle = season.color;
    ctx.globalAlpha = past ? 0.35 : 1;
    ctx.fillRect(x + 1, y0, cellW - 2, cellH);
    ctx.globalAlpha = 1;
    if (today) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y0, cellW - 2, cellH);
    }
    if (d % DAYS_PER_SEASON === 1) {
      // Season name inside the block's first cell, never above the strip.
      text(ctx, season.name, x + cellW / 2, y0 + cellH / 2, 11, '#2d2118', 'center');
      drawStar(ctx, x + cellW - 8, y0 + cellH - 8, 5, '#e8590c');
    }
  }
  text(ctx, 'SEASON CALENDAR — ★ marks the season whose star crop pays double', 8, y0 + cellH + 12, 12, '#7a6a55');
}

function drawSeedPanel(ctx, world, input) {
  const x = 8;
  const y = 116;
  const w = 188;
  const h = 300;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'SEED POUCH', x + 12, y + 20, 16, INK);
  text(ctx, 'click a row to buy 1', x + 12, y + 40, 11, '#7a6a55');
  CROP_ORDER.forEach((cropId, i) => {
    const crop = CROPS[cropId];
    const ry = y + 58 + i * 56;
    const hover = input.mouseX >= x + 6 && input.mouseX <= x + w - 6 && input.mouseY >= ry - 4 && input.mouseY <= ry + 48;
    if (hover) {
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      roundRect(ctx, x + 6, ry - 4, w - 12, 52, 8);
      ctx.fill();
    }
    drawCrop(ctx, cropId, 1, false, x + 30, ry + 38, 34);
    text(ctx, crop.short, x + 52, ry + 10, 15, INK);
    text(ctx, `${crop.days}d · sells ${crop.sell}c`, x + 52, ry + 27, 12, '#7a6a55');
    text(ctx, `x${world.seeds[cropId]}  ·  buy ${crop.seedCost}c  [${i + 1}]`, x + 52, ry + 43, 12, '#2b8a3e');
  });
  // Tool strip under the seeds.
  text(ctx, 'TOOLS  (keys 1-6)', x + 12, y + h + 22, 12, '#7a6a55');
  TOOL_ORDER.forEach((toolId, i) => {
    const ty = y + h + 40 + i * 34;
    const selected = input.tool === toolId;
    ctx.fillStyle = selected ? '#ffd43b' : PANEL;
    roundRect(ctx, x, ty, w, 30, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? '#e8590c' : PANEL_EDGE;
    ctx.lineWidth = 2;
    ctx.stroke();
    const cropId = cropForTool(toolId);
    if (cropId) drawCrop(ctx, cropId, 1, false, x + 22, ty + 24, 24);
    else if (toolId === 'can') drawCan(ctx, x + 22, ty + 15, 0.7, 0);
    else text(ctx, '⛏', x + 22, ty + 16, 16, INK, 'center');
    text(ctx, TOOLS[toolId].label, x + 44, ty + 16, 14, INK);
  });
}

function drawBasketPanel(ctx, world) {
  const x = 1084;
  const y = 116;
  const w = 188;
  const h = 300;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'HARVEST BASKET', x + 12, y + 20, 16, INK);
  text(ctx, 'sold at market each night', x + 12, y + 40, 11, '#7a6a55');
  let total = 0;
  CROP_ORDER.forEach((cropId, i) => {
    const crop = CROPS[cropId];
    const ry = y + 58 + i * 56;
    drawCrop(ctx, cropId, 1, true, x + 30, ry + 38, 34);
    text(ctx, crop.short, x + 52, ry + 12, 15, INK);
    text(ctx, `x${world.basket[cropId]}`, x + w - 14, ry + 12, 15, INK, 'right');
    text(ctx, `${crop.sell}c each`, x + 52, ry + 30, 12, '#7a6a55');
    total += world.basket[cropId];
  });
  text(ctx, `Basket: ${world.basketValue}c · ${total} crops`, x + 12, y + h - 16, 14, '#2b8a3e');
  // Watering can gauge.
  const cy = y + h + 16;
  text(ctx, 'WATERING CAN', x + 12, cy + 8, 14, INK);
  drawCan(ctx, x + 30, cy + 34, 1.1, -0.15);
  for (let i = 0; i < 5; i += 1) {
    ctx.fillStyle = i < world.can ? '#4dabf7' : 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.arc(x + 66 + i * 20, cy + 34, 7, 0, Math.PI * 2); ctx.fill();
  }
  text(ctx, `${world.can} / 5 pours — refills at dawn`, x + 12, cy + 62, 12, '#7a6a55');
  // End Day button.
  const by = cy + 84;
  ctx.fillStyle = '#2b8a3e';
  roundRect(ctx, x, by, w, 52, 10);
  ctx.fill();
  text(ctx, 'END DAY  ⏎', x + w / 2, by + 27, 20, '#ffffff', 'center');
  text(ctx, 'sell basket · grow crops', x + w / 2, by + 66, 12, '#7a6a55', 'center');
}

function drawBeds(ctx, world, input) {
  ctx.fillStyle = '#8a6b45';
  roundRect(ctx, GRID.x - 14, GRID.y - 14, GRID.w + 28, GRID.h + 28, 16);
  ctx.fill();
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      drawPlot(ctx, world, col, row);
    }
  }
  // Hover + keyboard cursor.
  const hover = input.mouseX >= 0 ? plotAt(input.mouseX, input.mouseY) : null;
  const cursor = hover || input.cursor;
  if (cursor) {
    const rect = plotRect(cursor.col, cursor.row);
    ctx.strokeStyle = hover ? 'rgba(255,255,255,0.9)' : '#ffd43b';
    ctx.lineWidth = hover ? 2 : 3;
    ctx.setLineDash(hover ? [] : [6, 4]);
    roundRect(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 12);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBottomBar(ctx, world, input) {
  const y = 712;
  ctx.fillStyle = '#f3e3c2';
  ctx.fillRect(0, y, CANVAS.width, CANVAS.height - y);
  const tool = TOOLS[input.tool];
  text(ctx, `In hand: ${tool.label}`, 16, y + 22, 16, INK);
  text(ctx, 'Click a bed to use it · 1-6 tools · Space uses the tool · Enter ends the day · P pause · M mute', 16, y + 48, 13, '#7a6a55');
  const season = seasonOf(Math.min(world.day, TOTAL_DAYS));
  text(ctx, `${season.name} star crop: ${CROPS[season.star].name} pays ${CROPS[season.star].sell * 2}c`, CANVAS.width - 16, y + 22, 14, '#e8590c', 'right');
  if (world.message && world.time - world.messageAt < 4) {
    text(ctx, world.message, CANVAS.width - 16, y + 48, 13, '#2b8a3e', 'right');
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const age = (world.time - p.born) / p.life;
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  for (const p of world.popups) {
    const age = (world.time - p.born) / 1.4;
    ctx.globalAlpha = Math.max(0, 1 - age);
    text(ctx, p.text, p.x, p.y, 20, p.color, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawBackground(ctx, world) {
  const season = seasonOf(Math.min(world.day, TOTAL_DAYS));
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
  grad.addColorStop(0, '#fdf6e3');
  grad.addColorStop(1, '#e8f3d8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  // Gentle sun and drifting clouds in the season's tint.
  ctx.fillStyle = season.color;
  ctx.globalAlpha = 0.25;
  ctx.beginPath(); ctx.arc(1180, 40, 26, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (const [cx, cy, s] of [[220, 26, 1], [700, 18, 0.7], [980, 30, 0.85]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, 34 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(77,171,247,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const x = ((i * 53 + world.time * 120) % 1300) - 10;
      const y = (i * 37) % 120;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
    }
  }
}

function drawDaySummary(ctx, world) {
  const s = world.daySummary;
  if (!s) return;
  ctx.fillStyle = 'rgba(45,33,24,0.55)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  const w = 520;
  const h = 300;
  const x = (CANVAS.width - w) / 2;
  const y = (CANVAS.height - h) / 2;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, `Night falls — Day ${world.day - 1} done`, x + w / 2, y + 36, 24, INK, 'center');
  text(ctx, `Weather tomorrow: ${s.weather}`, x + w / 2, y + 70, 16, '#7a6a55', 'center');
  text(ctx, `Market sold ${s.sold} crops for ${s.earned} coins`, x + w / 2, y + 112, 18, '#2b8a3e', 'center');
  text(ctx, `${s.grown} crops grew overnight · ${s.thirsty} beds went thirsty`, x + w / 2, y + 148, 16, INK, 'center');
  text(ctx, s.pests > 0 ? `${s.pests} aphid${s.pests > 1 ? 's' : ''} moved in — click them to squash!` : 'No aphids tonight.', x + w / 2, y + 180, 16, s.pests > 0 ? '#e03131' : INK, 'center');
  text(ctx, 'Click or press Space to start the new day', x + w / 2, y + 238, 16, '#7a6a55', 'center');
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(45,33,24,0.45)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  const w = 640;
  const h = 360;
  const x = (CANVAS.width - w) / 2;
  const y = 170;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'FOUR-SEASON ACRES', x + w / 2, y + 56, 44, '#2b8a3e', 'center');
  text(ctx, 'Plant it. Water it. Sell it before the snow.', x + w / 2, y + 104, 18, '#7a6a55', 'center');
  text(ctx, '28 days. 4 seasons. 4 crops on different clocks.', x + w / 2, y + 140, 16, INK, 'center');
  text(ctx, 'Each season crowns a star crop that pays DOUBLE.', x + w / 2, y + 168, 16, '#e8590c', 'center');
  text(ctx, 'Rain waters for free. Heatwaves dry the soil.', x + w / 2, y + 196, 16, INK, 'center');
  text(ctx, 'Aphids nibble. Bees bless. Neighbours pay +25%.', x + w / 2, y + 224, 16, INK, 'center');
  ctx.fillStyle = '#2b8a3e';
  roundRect(ctx, x + w / 2 - 170, y + 258, 340, 52, 10);
  ctx.fill();
  text(ctx, 'CLICK OR PRESS SPACE TO START', x + w / 2, y + 285, 18, '#ffffff', 'center');
  text(ctx, 'Mouse to plant, water and harvest · keys 1-6 pick tools · Space uses the tool · Enter ends the day', x + w / 2, y + 344, 13, '#7a6a55', 'center');
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(45,33,24,0.6)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  const w = 620;
  const h = 420;
  const x = (CANVAS.width - w) / 2;
  const y = 160;
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, 'THE YEAR IS DONE', x + w / 2, y + 52, 36, '#2b8a3e', 'center');
  text(ctx, `FINAL COINS  ${world.coins}`, x + w / 2, y + 116, 30, '#e8590c', 'center');
  text(ctx, `Grade  ${world.finalGrade}`, x + w / 2, y + 168, 24, INK, 'center');
  text(ctx, `${world.harvests} crops harvested  ·  best market day ${world.bestDay} coins`, x + w / 2, y + 212, 17, INK, 'center');
  text(ctx, 'The beds rest under snow. Next spring, plant bolder.', x + w / 2, y + 252, 16, '#7a6a55', 'center');
  ctx.fillStyle = '#2b8a3e';
  roundRect(ctx, x + w / 2 - 150, y + 290, 300, 52, 10);
  ctx.fill();
  text(ctx, 'PRESS R TO PLANT AGAIN', x + w / 2, y + 317, 18, '#ffffff', 'center');
  text(ctx, 'S 600+ · A 420+ · B 280+ · C 160+', x + w / 2, y + 372, 13, '#7a6a55', 'center');
}

function drawCursor(ctx, world, input) {
  if (input.mouseX < 0 || world.screen !== 'play') return;
  const tool = input.tool;
  if (tool === 'can') {
    drawCan(ctx, input.mouseX, input.mouseY - 8, 1, input.mouseDown ? -0.5 : -0.15);
    if (input.mouseDown) {
      for (let i = 0; i < 3; i += 1) {
        drawDroplet(ctx, input.mouseX + 18 + i * 7, input.mouseY + 8 + (i % 2) * 8, '#4dabf7');
      }
    }
  } else {
    const cropId = cropForTool(tool);
    if (cropId) {
      ctx.globalAlpha = 0.85;
      drawCrop(ctx, cropId, 0.6, false, input.mouseX, input.mouseY, 30);
      ctx.globalAlpha = 1;
    } else {
      text(ctx, '⛏', input.mouseX, input.mouseY, 22, INK, 'center');
    }
  }
}

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Paint one frame of `world` for the given input state. */
export function render(ctx, world, input, paused) {
  drawBackground(ctx, world);
  drawTopBar(ctx, world);
  drawCalendar(ctx, world);
  drawSeedPanel(ctx, world, input);
  drawBasketPanel(ctx, world);
  drawBeds(ctx, world, input);
  drawBottomBar(ctx, world, input);
  if (world.bee) drawBee(ctx, world.bee.x, world.bee.y);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.daySummary) drawDaySummary(ctx, world);
  if (world.screen === 'over') drawGameOver(ctx, world);
  if (paused) {
    ctx.fillStyle = 'rgba(45,33,24,0.5)';
    ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
    text(ctx, 'PAUSED — press P to carry on', CANVAS.width / 2, CANVAS.height / 2, 28, '#fff8d6', 'center');
  }
  drawCursor(ctx, world, input);
}
