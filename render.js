// Sproutwick — a four-season gardening game.
// The renderer: Canvas 2D, every sprite drawn in code. Screens: title, play, paused, over.
import {
  BED_H, BED_W, COLS, CROP_KEYS, CROPS, DAYS_PER_SEASON, GARDEN, SEASONS,
  VIEW_H, VIEW_W, WELL,
} from './config.js';
import { bedRect, dayInSeason, growthStage, seasonOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SEASON_SKY = {
  Spring: ['#bfe8ff', '#dff5d8'],
  Summer: ['#8fd0ff', '#e8f7c8'],
  Autumn: ['#ffd9a0', '#f7e3c0'],
  Winter: ['#cfe0f0', '#eef2f7'],
};
const SEASON_GROUND = {
  Spring: '#7cb35a', Summer: '#69a84f', Autumn: '#a8894f', Winter: '#b9c4a8',
};
const SEASON_HILL = {
  Spring: '#5d9b4a', Summer: '#4f8f43', Autumn: '#8a6f3f', Winter: '#9aa78f',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(20, 40, 20, 0.72)') {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function outlineText(ctx, s, x, y, size, color, align = 'left') {
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function drawBackground(ctx, world) {
  const season = seasonOf(world.day);
  const sky = SEASON_SKY[season];
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, sky[0]);
  grad.addColorStop(1, sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Rolling hills and a fence behind the garden.
  ctx.fillStyle = SEASON_HILL[season];
  ctx.beginPath();
  ctx.moveTo(0, 180);
  ctx.quadraticCurveTo(320, 110, 640, 165);
  ctx.quadraticCurveTo(960, 210, VIEW_W, 150);
  ctx.lineTo(VIEW_W, 240);
  ctx.lineTo(0, 240);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = SEASON_GROUND[season];
  ctx.fillRect(0, 100, VIEW_W, VIEW_H - 100);

  // Picket fence along the back of the garden, below the calendar strip.
  ctx.fillStyle = '#e8dcc0';
  for (let x = 230; x < 1060; x += 34) {
    ctx.fillRect(x, 104, 10, 24);
    ctx.beginPath();
    ctx.moveTo(x, 104);
    ctx.lineTo(x + 5, 97);
    ctx.lineTo(x + 10, 104);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(216, 114, 848, 5);

  // A few drifting clouds and butterflies, seeded by world time.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  const t = world.time * 0.02;
  for (let i = 0; i < 3; i += 1) {
    const cx = ((i * 430 + t * (30 + i * 12)) % 1400) - 60;
    const cy = 34 + i * 22;
    ctx.beginPath();
    ctx.arc(cx, cy, 16, 0, Math.PI * 2);
    ctx.arc(cx + 18, cy + 3, 12, 0, Math.PI * 2);
    ctx.arc(cx + 36, cy, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  // Butterflies over the beds.
  for (let i = 0; i < 3; i += 1) {
    const bx = 300 + ((world.time * (14 + i * 6) + i * 300) % 700);
    const by = 150 + Math.sin(world.time * 1.3 + i * 2.1) * 14 + i * 130;
    const flap = Math.sin(world.time * 9 + i) * 0.5;
    ctx.fillStyle = ['#ff9ecf', '#ffd24d', '#9ecfff'][i];
    ctx.beginPath();
    ctx.ellipse(bx - 5, by, 5, 3 + flap, -0.4, 0, Math.PI * 2);
    ctx.ellipse(bx + 5, by, 5, 3 - flap, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCrop(ctx, cropKey, stage, cx, baseY, size) {
  const crop = CROPS[cropKey];
  const s = size / 40;
  if (stage === 0) {
    // Seeds: three dots pressed into the soil.
    ctx.fillStyle = '#5a3d22';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY - 4 * s, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stems and leaves.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  if (stage === 1) {
    // Sprout: two small leaves.
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.quadraticCurveTo(cx + dir * 8 * s, baseY - 12 * s, cx + dir * 14 * s, baseY - 16 * s);
      ctx.stroke();
    }
    ctx.fillStyle = crop.leaf;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * 13 * s, baseY - 17 * s, 6 * s, 3.5 * s, dir * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const height = stage === 2 ? 30 : 44;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, baseY - height * s);
  ctx.stroke();
  ctx.fillStyle = crop.leaf;
  for (let i = 0; i < (stage === 2 ? 3 : 5); i += 1) {
    const a = -0.9 + i * 0.45;
    const lx = cx + Math.sin(a) * 16 * s;
    const ly = baseY - (10 + i * 7) * s;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 9 * s, 4.5 * s, a, 0, Math.PI * 2);
    ctx.fill();
  }
  // The fruit itself.
  ctx.fillStyle = crop.fruit;
  if (cropKey === 'carrot') {
    ctx.beginPath();
    ctx.moveTo(cx - 6 * s, baseY - 2 * s);
    ctx.lineTo(cx + 6 * s, baseY - 2 * s);
    ctx.lineTo(cx, baseY - 16 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c96a1e';
    ctx.fillRect(cx - 6 * s, baseY - 5 * s, 12 * s, 3 * s);
  } else if (cropKey === 'tomato') {
    for (const [dx, dy] of [[-10, -26], [10, -30], [0, -38]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cropKey === 'sunflower') {
    ctx.beginPath();
    ctx.arc(cx, baseY - 48 * s, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a12';
    ctx.beginPath();
    ctx.arc(cx, baseY - 48 * s, 6 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropKey === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 8 * s, 16 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45f14';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 8 * s, 9 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBed(ctx, world, index) {
  const plot = world.plots[index];
  const r = bedRect(index);
  // Soil: darker and glossier when wet.
  ctx.fillStyle = plot.wet > 0 ? '#4a2f18' : '#6b4423';
  rr(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  for (let fy = r.y + 34; fy < r.y + r.h - 8; fy += 34) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, fy);
    ctx.lineTo(r.x + r.w - 10, fy);
    ctx.stroke();
  }
  if (plot.wet > 0) {
    ctx.fillStyle = 'rgba(120, 180, 255, 0.12)';
    rr(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 8);
    ctx.fill();
  }
  // Three plants per bed, at the crop's stage.
  if (plot.crop) {
    const stage = growthStage(plot);
    const spots = [
      { x: r.x + r.w * 0.24, y: r.y + r.h - 26 },
      { x: r.x + r.w * 0.5, y: r.y + r.h - 46 },
      { x: r.x + r.w * 0.76, y: r.y + r.h - 26 },
    ];
    for (const spot of spots) drawCrop(ctx, plot.crop, stage, spot.x, spot.y, 40);
    if (stage === 3) {
      // Mature beds shimmer: a soft gold halo so the player spots them at a glance.
      ctx.fillStyle = `rgba(255, 215, 80, ${0.10 + 0.06 * Math.sin(world.time * 3 + index)})`;
      rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
      ctx.fill();
    }
  }
  // A weed chokes the bed: spiky tuft with a purple flower.
  if (plot.weed) {
    const wx = r.x + r.w - 30;
    const wy = r.y + 30;
    ctx.strokeStyle = '#1e4d1e';
    ctx.lineWidth = 3;
    for (const a of [-0.7, -0.25, 0.2, 0.65]) {
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.sin(a) * 22, wy - 26 - Math.abs(a) * 8);
      ctx.stroke();
    }
    ctx.fillStyle = '#b678e8';
    ctx.beginPath();
    ctx.arc(wx, wy - 30, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWell(ctx, world) {
  const { x, y, r } = WELL;
  ctx.fillStyle = '#8a7a5a';
  ctx.beginPath();
  ctx.arc(x, y, r + 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c4a6b';
  ctx.beginPath();
  ctx.arc(x, y, r - 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(x - 7, y - 8, 8, 4, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(x - r - 8, y - r - 16, 6, 22);
  ctx.fillRect(x + r + 2, y - r - 16, 6, 22);
  ctx.beginPath();
  ctx.moveTo(x - r - 12, y - r - 14);
  ctx.lineTo(x, y - r - 30);
  ctx.lineTo(x + r + 12, y - r - 14);
  ctx.closePath();
  ctx.fillStyle = '#a33d2e';
  ctx.fill();
}

function drawGardener(ctx, world) {
  const g = world.gardener;
  const x = g.x;
  const y = g.y;
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, y + 26, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs and overalls.
  ctx.fillStyle = '#3a5f8a';
  ctx.fillRect(x - 11, y + 2, 9, 24);
  ctx.fillRect(x + 2, y + 2, 9, 24);
  ctx.fillStyle = '#2e4a6e';
  ctx.fillRect(x - 13, y - 8, 26, 12);
  // Arms.
  ctx.strokeStyle = '#e8b88a';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 4);
  ctx.lineTo(x - 18 * g.facing, y + 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 4);
  ctx.lineTo(x + 18 * g.facing, y + 6);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f0c49a';
  ctx.beginPath();
  ctx.arc(x, y - 20, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(x, y - 26, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y - 29, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c94f3d';
  ctx.fillRect(x - 10, y - 31, 20, 3);
  // The tool in hand.
  if (g.tool === 'water' || g.watering > 0) {
    // Watering can, tilted while watering.
    ctx.save();
    ctx.translate(x + 20 * g.facing, y + 2);
    ctx.rotate(g.watering > 0 ? -0.5 * g.facing : -0.15 * g.facing);
    ctx.fillStyle = '#7a8a99';
    rr(ctx, -12, -8, 24, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#5a6a78';
    ctx.fillRect(10 * g.facing, -6, 14 * g.facing, 4);
    ctx.restore();
    if (g.watering > 0) {
      // Droplets arcing from the spout.
      ctx.fillStyle = 'rgba(90, 160, 255, 0.85)';
      for (let i = 0; i < 6; i += 1) {
        const dx = x + (26 + i * 7) * g.facing;
        const dy = y + 12 + i * i * 1.2;
        ctx.beginPath();
        ctx.arc(dx, dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (g.tool === 'trowel') {
    ctx.strokeStyle = '#8a8a8a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 16 * g.facing, y + 4);
    ctx.lineTo(x + 26 * g.facing, y + 14);
    ctx.stroke();
    ctx.fillStyle = '#c0c0c0';
    ctx.beginPath();
    ctx.ellipse(x + 28 * g.facing, y + 16, 5, 8, 0.5 * g.facing, 0, Math.PI * 2);
    ctx.fill();
  } else if (g.tool === 'harvest') {
    // A little basket on the arm.
    ctx.strokeStyle = '#8a5a2a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + 20 * g.facing, y + 12, 9, 0, Math.PI);
    ctx.stroke();
    ctx.fillStyle = '#c98a3a';
    ctx.fillRect(x + 11 * g.facing, y + 10, 18, 8);
  } else {
    // A seed packet in hand.
    ctx.fillStyle = CROPS[g.tool].fruit;
    ctx.fillRect(x + 14 * g.facing - 5, y - 2, 12, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 14 * g.facing - 3, y + 2, 8, 4);
  }
}

function drawTopBar(ctx, world) {
  panel(ctx, 0, 0, VIEW_W, 56, 'rgba(18, 44, 20, 0.85)');
  outlineText(ctx, 'SPROUTWICK', 20, 29, 26, '#ffe9a8');
  text(ctx, 'a garden of four seasons', 218, 30, 14, '#cfe8c0');
  const season = seasonOf(world.day);
  outlineText(ctx, `SCORE ${world.score}`, 560, 29, 22, '#ffffff', 'center');
  outlineText(ctx, `🪙 ${world.coins}`, 730, 29, 22, '#ffd24d', 'center');
  outlineText(ctx, `Day ${world.day} · ${season}`, 900, 29, 22, '#ffffff', 'center');
  // Water meter on the right.
  text(ctx, 'WATER', 1060, 20, 12, '#bfe0ff');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 1060, 28, 180, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#5aa8ff';
  rr(ctx, 1060, 28, Math.max(14, 180 * (world.water / 100)), 14, 7);
  ctx.fill();
  text(ctx, `${Math.round(world.water)}%`, 1250, 36, 13, '#ffffff', 'right');
}

function drawCalendar(ctx, world) {
  // One strip, twelve days in four season groups; the current day glows.
  const x0 = GARDEN.x;
  const y0 = 62;
  const cellW = GARDEN.w / 12;
  for (let d = 1; d <= 12; d += 1) {
    const x = x0 + (d - 1) * cellW;
    const season = seasonOf(d);
    const group = Math.floor((d - 1) / DAYS_PER_SEASON);
    const colors = ['#bfe3a0', '#ffe08a', '#e8a06a', '#cfe0f0'];
    ctx.fillStyle = d === world.day ? '#ffd24d' : colors[group];
    ctx.globalAlpha = d < world.day ? 0.55 : 1;
    rr(ctx, x + 2, y0, cellW - 4, 30, 6);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = d === world.day ? '#8a5a00' : 'rgba(0,0,0,0.2)';
    ctx.lineWidth = d === world.day ? 2.5 : 1;
    rr(ctx, x + 2, y0, cellW - 4, 30, 6);
    ctx.stroke();
    text(ctx, String(d), x + cellW / 2, y0 + 11, 13, '#333333', 'center');
    if (d < world.day) {
      text(ctx, '✓', x + cellW - 12, y0 + 9, 11, '#2e7d32');
    }
    // The season's name sits under the number on the first day of each group.
    if (dayInSeason(d) === 1) {
      text(ctx, season.toUpperCase().slice(0, 3), x + cellW / 2, y0 + 24, 9, '#5a4a2a', 'center');
    }
  }
  // Day progress: a thin gold bar under the calendar.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(x0, 98, GARDEN.w, 4);
  ctx.fillStyle = '#ffd24d';
  ctx.fillRect(x0, 98, GARDEN.w * world.dayTime, 4);
}

function drawSeedRow(ctx, world, key, y, selected) {
  const crop = CROPS[key];
  const x = 16;
  if (selected) {
    ctx.fillStyle = 'rgba(255, 210, 77, 0.25)';
    rr(ctx, x - 4, y - 16, 184, 32, 6);
    ctx.fill();
  }
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(x + 10, y, 8, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, crop.name, x + 26, y, 15, '#ffffff');
  text(ctx, `×${world.seeds[key]}`, x + 108, y, 15, '#ffe9a8');
  text(ctx, `${crop.seedCost}c`, x + 150, y, 13, '#bfe0ff');
}

function drawLeftPanel(ctx, world) {
  panel(ctx, 8, 108, 200, 528);
  text(ctx, 'SEEDS  (B buys 3)', 18, 130, 14, '#ffe9a8');
  CROP_KEYS.forEach((key, i) => drawSeedRow(ctx, world, key, 162 + i * 36, world.gardener.tool === key));
  text(ctx, 'TOOLS', 18, 318, 14, '#ffe9a8');
  const tools = [
    ['1–4', 'Plant a seed'], ['5', 'Watering can'], ['6', 'Harvest hand'], ['7', 'Trowel (weeds)'],
  ];
  tools.forEach(([key, label], i) => {
    const y = 346 + i * 26;
    text(ctx, key, 20, y, 13, '#bfe0ff');
    text(ctx, label, 58, y, 13, '#ffffff');
  });
  text(ctx, 'Current tool:', 18, 462, 13, '#cfe8c0');
  const tool = world.gardener.tool;
  text(ctx, tool === 'water' ? 'Watering Can' : tool === 'harvest' ? 'Harvest Hand' : tool === 'trowel' ? 'Trowel' : `Plant ${CROPS[tool].name}`, 18, 486, 16, '#ffffff');
  text(ctx, 'Stand by the well', 18, 516, 12, '#bfe0ff');
  text(ctx, 'to refill the can.', 18, 534, 12, '#bfe0ff');
  text(ctx, 'Watered soil grows', 18, 566, 12, '#cfe8c0');
  text(ctx, 'crops 4× faster.', 18, 584, 12, '#cfe8c0');
  text(ctx, 'Weeds choke a bed —', 18, 612, 12, '#ffb0a0');
  text(ctx, 'dig them out (7).', 18, 628, 12, '#ffb0a0');
}

function drawRightPanel(ctx, world) {
  panel(ctx, 1072, 108, 200, 528);
  text(ctx, 'HARVEST', 1082, 130, 14, '#ffe9a8');
  CROP_KEYS.forEach((key, i) => {
    const y = 162 + i * 36;
    const crop = CROPS[key];
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(1092, y, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, 1108, y, 15, '#ffffff');
    text(ctx, `×${world.harvest[key]}`, 1188, y, 15, '#ffe9a8');
    text(ctx, `+${crop.value}c`, 1228, y, 13, '#bfe0ff');
  });
  text(ctx, 'TOTALS', 1082, 318, 14, '#ffe9a8');
  text(ctx, `Harvests: ${world.harvests}`, 1082, 346, 15, '#ffffff');
  text(ctx, `Coins earned: ${world.coinsEarned}`, 1082, 372, 15, '#ffffff');
  text(ctx, `Best score: ${world.best}`, 1082, 398, 15, '#ffffff');
  text(ctx, 'SEASON', 1082, 440, 14, '#ffe9a8');
  const season = seasonOf(world.day);
  const growth = { Spring: 'fast', Summer: 'normal', Autumn: 'slow', Winter: 'very slow' }[season];
  text(ctx, `${season} — Day ${dayInSeason(world.day)} of 3`, 1082, 466, 14, '#ffffff');
  text(ctx, `Crops grow ${growth}.`, 1082, 490, 13, '#cfe8c0');
  text(ctx, 'Winter is harsh —', 1082, 522, 12, '#bfe0ff');
  text(ctx, 'plant early, water', 1082, 540, 12, '#bfe0ff');
  text(ctx, 'often, harvest fast.', 1082, 558, 12, '#bfe0ff');
  text(ctx, 'Year ends after', 1082, 596, 12, '#ffe9a8');
  text(ctx, 'Day 12 (Winter).', 1082, 614, 12, '#ffe9a8');
}

function drawBottomBar(ctx, world) {
  panel(ctx, 8, 644, 1264, 68, 'rgba(18, 44, 20, 0.85)');
  text(ctx, 'WASD / arrows: walk    Space: use tool    Click a bed: use tool    1–7: tools    B: buy seeds    P: pause    M: mute', 24, 668, 14, '#ffffff');
  const tip = world.day <= 3 ? 'Tip: plant fast growers in Spring — they love the rain.' : world.day <= 6 ? 'Tip: tomatoes pay well in Summer; keep the soil wet.' : world.day <= 9 ? 'Tip: Autumn slows growth — harvest before the cold.' : 'Tip: Winter is the last push — harvest everything!';
  text(ctx, tip, 24, 694, 13, '#cfe8c0');
  // Toasts float above the bottom bar, newest last.
  world.toasts.forEach((t, i) => {
    const y = 636 - i * 26;
    ctx.globalAlpha = Math.min(1, t.ttl);
    outlineText(ctx, t.text, VIEW_W / 2, y, 15, '#ffffff', 'center');
    ctx.globalAlpha = 1;
  });
}

function drawTitle(ctx, world, best) {
  ctx.fillStyle = 'rgba(10, 30, 12, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  outlineText(ctx, 'SPROUTWICK', VIEW_W / 2, 190, 64, '#ffe9a8', 'center');
  outlineText(ctx, 'A garden of four seasons', VIEW_W / 2, 248, 24, '#ffffff', 'center');
  panel(ctx, VIEW_W / 2 - 330, 290, 660, 210, 'rgba(18, 44, 20, 0.8)');
  text(ctx, 'Plant seeds, water the soil, pull the weeds,', VIEW_W / 2, 322, 18, '#ffffff', 'center');
  text(ctx, 'and harvest before the year ends on Day 12.', VIEW_W / 2, 350, 18, '#ffffff', 'center');
  text(ctx, 'Spring grows fast, Winter grows slow.', VIEW_W / 2, 378, 18, '#cfe8c0', 'center');
  text(ctx, 'WASD walk · Space use tool · Click a bed · 1–7 tools · B buy seeds', VIEW_W / 2, 420, 15, '#bfe0ff', 'center');
  text(ctx, 'Harvests pay coins. The best garden wins.', VIEW_W / 2, 452, 15, '#ffe9a8', 'center');
  outlineText(ctx, 'Press Enter to start', VIEW_W / 2, 560, 26, '#ffffff', 'center');
  if (best > 0) outlineText(ctx, `Best score: ${best}`, VIEW_W / 2, 600, 18, '#ffd24d', 'center');
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 30, 12, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  outlineText(ctx, 'PAUSED', VIEW_W / 2, 330, 48, '#ffffff', 'center');
  outlineText(ctx, 'Press P to keep gardening', VIEW_W / 2, 390, 20, '#cfe8c0', 'center');
}

function drawOver(ctx, world, best) {
  ctx.fillStyle = 'rgba(10, 30, 12, 0.65)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(ctx, VIEW_W / 2 - 320, 130, 640, 440, 'rgba(18, 44, 20, 0.88)');
  outlineText(ctx, 'THE YEAR ENDS', VIEW_W / 2, 180, 44, '#ffe9a8', 'center');
  text(ctx, 'Winter has passed. The garden rests.', VIEW_W / 2, 224, 18, '#ffffff', 'center');
  outlineText(ctx, `FINAL SCORE  ${world.score}`, VIEW_W / 2, 282, 30, '#ffffff', 'center');
  text(ctx, `Coins earned: ${world.coinsEarned}    Harvests: ${world.harvests}`, VIEW_W / 2, 326, 18, '#cfe8c0', 'center');
  CROP_KEYS.forEach((key, i) => {
    text(ctx, `${CROPS[key].name}: ×${world.harvest[key]}`, VIEW_W / 2 - 220 + i * 150, 372, 16, '#ffffff', 'center');
  });
  if (world.score >= best && world.score > 0) {
    outlineText(ctx, 'NEW BEST SCORE!', VIEW_W / 2, 424, 24, '#ffd24d', 'center');
  } else if (best > 0) {
    text(ctx, `Best score: ${best}`, VIEW_W / 2, 424, 18, '#ffd24d', 'center');
  }
  outlineText(ctx, 'Press Enter to plant a new year', VIEW_W / 2, 500, 22, '#ffffff', 'center');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(world, screen, best) {
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);
      drawBackground(ctx, world);
      for (let i = 0; i < world.plots.length; i += 1) drawBed(ctx, world, i);
      drawWell(ctx, world);
      drawGardener(ctx, world);
      drawTopBar(ctx, world);
      drawCalendar(ctx, world);
      drawLeftPanel(ctx, world);
      drawRightPanel(ctx, world);
      drawBottomBar(ctx, world);
      if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
      else if (screen === SCREEN_PAUSED) drawPaused(ctx);
      else if (screen === SCREEN_OVER) drawOver(ctx, world, best);
    },
  };
}
