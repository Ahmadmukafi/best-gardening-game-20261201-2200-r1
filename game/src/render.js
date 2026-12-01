// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Warm morning colours, flat shapes and canvas text: the garden beds are the hero,
// so every plot shows its soil, its crop at its true stage and its moisture at a glance.

import { BOTTOM, END_DAY, FIELD, FONT, GRID, MOISTURE, PALETTE, SLOTS, TOP_BAR, plotRect, seedSlotRect } from './config.js';
import { CROP_IDS, CROPS } from './crops.js';
import { beePosition } from './bees.js';
import { forecastFor, seasonOf, weatherOn } from './calendar.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const SLOT_TOOLS = [...CROP_IDS, 'water'];

function roundRect(context, x, y, w, h, r) {
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + w, y, x + w, y + h, r);
  context.arcTo(x + w, y + h, x, y + h, r);
  context.arcTo(x, y + h, x, y, r);
  context.arcTo(x, y, x + w, y, r);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function font(size, bold) {
    const key = size + (bold ? 'b' : '');
    if (!fonts.has(key)) fonts.set(key, (bold ? '700 ' : '') + size + 'px ' + FONT);
    return fonts.get(key);
  }

  function text(value, x, y, size, color, align, bold) {
    context.font = font(size, bold);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function soilColor(moisture) {
    if (moisture >= MOISTURE.WET) return PALETTE.soilWet;
    if (moisture === MOISTURE.MOIST) return PALETTE.soilMoist;
    return PALETTE.soilDry;
  }

  /** One crop at its stage, drawn around (x, y) = plot centre, swaying gently. */
  function drawCrop(crop, stage, x, y, time, index) {
    const sway = Math.sin(time * 1.8 + index * 1.3) * (stage === 3 ? 2.5 : 1);
    const cx = x + sway;
    if (stage === 0) {
      context.fillStyle = '#5a3a22';
      for (const dx of [-14, 0, 14]) {
        context.beginPath();
        context.arc(cx + dx, y + 14, 4, 0, Math.PI * 2);
        context.fill();
      }
      return;
    }
    // Leaves first, then the fruit or flower on top.
    context.strokeStyle = PALETTE.stem;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(cx, y + 26);
    context.lineTo(cx, y - (stage === 1 ? 6 : stage === 2 ? 18 : 26));
    context.stroke();
    context.fillStyle = crop.leaf;
    const leafSize = stage === 1 ? 9 : stage === 2 ? 13 : 16;
    for (const dir of [-1, 1]) {
      context.beginPath();
      context.ellipse(cx + dir * 10, y - (stage === 1 ? 2 : 10), leafSize, leafSize * 0.55, dir * 0.6, 0, Math.PI * 2);
      context.fill();
    }
    if (stage === 1) return;
    if (crop.id === 'bunga') {
      // Sunflower: a tall head of yellow petals around a brown heart.
      const hy = y - 34;
      context.fillStyle = crop.root;
      for (let p = 0; p < 8; p += 1) {
        const a = (p / 8) * Math.PI * 2;
        context.beginPath();
        context.ellipse(cx + Math.cos(a) * 14, hy + Math.sin(a) * 14, 9, 5, a, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = crop.rootTip;
      context.beginPath();
      context.arc(cx, hy, 10, 0, Math.PI * 2);
      context.fill();
      return;
    }
    if (stage === 2) {
      context.fillStyle = crop.root;
      context.beginPath();
      context.arc(cx, y + 6, 7, 0, Math.PI * 2);
      context.fill();
      return;
    }
    // Stage 3: the ripe harvest, drawn big and unmistakable.
    if (crop.id === 'labu') {
      context.fillStyle = crop.root;
      context.beginPath();
      context.ellipse(cx, y + 12, 24, 18, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = crop.rootTip;
      context.lineWidth = 2;
      context.beginPath();
      context.ellipse(cx, y + 12, 14, 18, 0, -Math.PI / 2, Math.PI / 2);
      context.stroke();
      context.beginPath();
      context.ellipse(cx, y + 12, 14, 18, 0, Math.PI / 2, Math.PI * 1.5);
      context.stroke();
    } else if (crop.id === 'tomat') {
      context.fillStyle = PALETTE.leafDark;
      for (const [dx, dy, r] of [[-14, 2, 13], [12, 0, 14], [0, -10, 12]]) {
        context.beginPath();
        context.arc(cx + dx, y + dy, r, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = crop.root;
      for (const [dx, dy] of [[-12, 4], [12, 2], [0, 12]]) {
        context.beginPath();
        context.arc(cx + dx, y + dy, 7, 0, Math.PI * 2);
        context.fill();
      }
    } else if (crop.id === 'wortel') {
      context.fillStyle = crop.root;
      context.beginPath();
      context.moveTo(cx - 11, y + 2);
      context.lineTo(cx + 11, y + 2);
      context.lineTo(cx, y + 26);
      context.closePath();
      context.fill();
      context.strokeStyle = crop.rootTip;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(cx - 6, y + 12);
      context.lineTo(cx + 6, y + 12);
      context.moveTo(cx - 4, y + 19);
      context.lineTo(cx + 4, y + 19);
      context.stroke();
    } else {
      // Lobak: a white root with a red tip, half out of the soil.
      context.fillStyle = crop.root;
      context.beginPath();
      context.arc(cx, y + 10, 13, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = crop.rootTip;
      context.beginPath();
      context.arc(cx, y + 18, 7, 0, Math.PI);
      context.fill();
    }
    // Ripe crops glitter so the player spots them at a glance.
    const twinkle = 0.45 + 0.4 * Math.sin(time * 3 + index * 2.1);
    context.fillStyle = 'rgba(255, 255, 255, ' + twinkle.toFixed(2) + ')';
    for (const [dx, dy] of [[-22, -18], [22, -24]]) {
      context.beginPath();
      context.moveTo(cx + dx, dy + y - 6);
      context.lineTo(cx + dx + 3, y + dy);
      context.lineTo(cx + dx + 9, y + dy);
      context.lineTo(cx + dx + 3, y + dy + 3);
      context.lineTo(cx + dx, y + dy + 9);
      context.lineTo(cx + dx - 3, y + dy + 3);
      context.lineTo(cx + dx - 9, y + dy);
      context.lineTo(cx + dx - 3, y + dy);
      context.closePath();
      context.fill();
    }
  }

  function drawSun(x, y, r) {
    context.fillStyle = '#f2b705';
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#f2b705';
    context.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      context.beginPath();
      context.moveTo(x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4));
      context.lineTo(x + Math.cos(a) * (r + 11), y + Math.sin(a) * (r + 11));
      context.stroke();
    }
  }

  function drawRainCloud(x, y) {
    context.fillStyle = '#8fa8bf';
    for (const [dx, dy, r] of [[0, 0, 12], [12, -6, 10], [-12, -4, 9]]) {
      context.beginPath();
      context.arc(x + dx, y + dy, r, 0, Math.PI * 2);
      context.fill();
    }
    context.strokeStyle = PALETTE.water;
    context.lineWidth = 3;
    for (const dx of [-10, 0, 10]) {
      context.beginPath();
      context.moveTo(x + dx, y + 12);
      context.lineTo(x + dx - 2, y + 20);
      context.stroke();
    }
  }

  function drawCoin(x, y, r) {
    context.fillStyle = PALETTE.coin;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#b57d10';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y, r - 3, 0, Math.PI * 2);
    context.stroke();
  }

  function drawCan(x, y, s) {
    // A small watering can: body, spout and handle.
    context.fillStyle = '#5b7d8c';
    roundRect(context, x - 13 * s, y - 9 * s, 26 * s, 18 * s, 4 * s);
    context.fill();
    context.strokeStyle = '#5b7d8c';
    context.lineWidth = 4 * s;
    context.beginPath();
    context.moveTo(x + 12 * s, y - 2 * s);
    context.lineTo(x + 24 * s, y - 12 * s);
    context.stroke();
    context.fillStyle = PALETTE.water;
    context.beginPath();
    context.arc(x + 25 * s, y - 13 * s, 4 * s, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#46606d';
    context.lineWidth = 3 * s;
    context.beginPath();
    context.arc(x - 13 * s, y, 8 * s, Math.PI / 2, Math.PI * 1.5);
    context.stroke();
  }

  function drawTopBar(state) {
    context.fillStyle = PALETTE.topbar;
    context.fillRect(TOP_BAR.x, TOP_BAR.y, TOP_BAR.width, TOP_BAR.height);
    context.fillStyle = PALETTE.topbarLine;
    context.fillRect(0, TOP_BAR.height - 2, FIELD.width, 2);
    const season = seasonOf(state.day);
    const today = weatherOn(state.weather, state.day);
    const tomorrow = forecastFor(state.weather, state.day);
    text('Hari ' + Math.min(state.day, 28) + ' / 28', 24, 34, 28, PALETTE.text, 'left', true);
    text(season.name + ' · Bonus musim: ' + (season.id === 'panas' ? 'Tomat' : 'Lobak'), 24, 62, 16, PALETTE.muted, 'left');
    const cx = FIELD.width / 2;
    if (today === 'rain') drawRainCloud(cx - 120, 34);
    else drawSun(cx - 120, 32, 12);
    text('Hari ini: ' + (today === 'rain' ? 'Hujan' : 'Cerah'), cx - 100, 40, 22, PALETTE.text, 'left', true);
    text('Besok: ' + (tomorrow === 'rain' ? 'Hujan' : tomorrow === 'sun' ? 'Cerah' : '—'), cx - 100, 64, 16, PALETTE.muted, 'left');
    drawCoin(FIELD.width - 268, 30, 12);
    text(String(state.coins), FIELD.width - 248, 38, 26, PALETTE.text, 'left', true);
    text('Panen ' + state.harvested.total, FIELD.width - 150, 38, 22, PALETTE.text, 'left', true);
    text('Lebah ' + state.bees.length, FIELD.width - 150, 62, 16, PALETTE.muted, 'left');
  }

  function drawGarden(state) {
    const time = state.time;
    for (let index = 0; index < state.plots.length; index += 1) {
      const plot = state.plots[index];
      const r = plotRect(index);
      context.fillStyle = soilColor(plot.moisture);
      roundRect(context, r.x, r.y, r.width, r.height, 10);
      context.fill();
      context.strokeStyle = PALETTE.soilEdge;
      context.lineWidth = 2;
      context.stroke();
      if (plot.moisture >= MOISTURE.WET) {
        context.fillStyle = 'rgba(120, 190, 235, 0.85)';
        for (const [dx, dy] of [[-24, -18], [18, 14]]) {
          context.beginPath();
          context.ellipse(plot.cx + dx, plot.cy + dy, 5, 8, 0, 0, Math.PI * 2);
          context.fill();
        }
      }
      if (plot.crop) {
        const crop = CROPS[plot.crop.id];
        drawCrop(crop, plot.stage, plot.cx, plot.cy, time, index);
      }
      if (plot.crop && plot.stage === 3) {
        context.strokeStyle = PALETTE.plotReady;
        context.lineWidth = 3;
        roundRect(context, r.x - 2, r.y - 2, r.width + 4, r.height + 4, 12);
        context.stroke();
      }
      if (state.hover === index) {
        context.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        context.lineWidth = 2;
        roundRect(context, r.x - 2, r.y - 2, r.width + 4, r.height + 4, 12);
        context.stroke();
      }
    }
    for (const bee of state.bees) {
      const p = beePosition(bee, time);
      context.fillStyle = 'rgba(255, 255, 255, 0.75)';
      context.beginPath();
      context.ellipse(p.x - 2, p.y - 6, 5, 3, -0.5, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.bee;
      context.beginPath();
      context.ellipse(p.x, p.y, 7, 5, 0, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.beeStripe;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(p.x - 2, p.y - 4);
      context.lineTo(p.x - 2, p.y + 4);
      context.moveTo(p.x + 2, p.y - 4);
      context.lineTo(p.x + 2, p.y + 4);
      context.stroke();
    }
    // The watering can rides the cursor; a seed shows its colour instead.
    if (state.cursor.inside) {
      if (state.selected === 'water') {
        drawCan(state.cursor.x, state.cursor.y - 6, 1);
      } else {
        const crop = CROPS[state.selected];
        context.fillStyle = crop.root;
        context.beginPath();
        context.arc(state.cursor.x, state.cursor.y - 8, 8, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#ffffff';
        context.lineWidth = 2;
        context.beginPath();
        context.arc(state.cursor.x, state.cursor.y - 8, 11, 0, Math.PI * 2);
        context.stroke();
      }
    }
    if (state.messageT > 0 && state.message) {
      context.font = font(18, true);
      const w = context.measureText(state.message).width + 36;
      context.fillStyle = 'rgba(74, 50, 32, 0.88)';
      roundRect(context, (FIELD.width - w) / 2, GRID.y - 12, w, 32, 16);
      context.fill();
      text(state.message, FIELD.width / 2, GRID.y + 10, 18, '#fff8e7', 'center', true);
    }
  }

  function drawBottom(state, muted) {
    context.fillStyle = PALETTE.panel;
    context.fillRect(BOTTOM.x, BOTTOM.y, BOTTOM.width, BOTTOM.height);
    context.fillStyle = PALETTE.panelLine;
    context.fillRect(0, BOTTOM.y, FIELD.width, 2);
    for (let i = 0; i < SLOT_TOOLS.length; i += 1) {
      const tool = SLOT_TOOLS[i];
      const r = seedSlotRect(i);
      const selected = state.selected === tool;
      context.fillStyle = selected ? '#ffe9c2' : '#fdf6e9';
      roundRect(context, r.x, r.y + (selected ? -3 : 0), r.width, r.height, 12);
      context.fill();
      context.strokeStyle = selected ? PALETTE.accent : '#d9c3a0';
      context.lineWidth = selected ? 3 : 2;
      context.stroke();
      if (tool === 'water') {
        drawCan(r.x + 30, r.y + 34, 1.1);
        text('Siram', r.x + 52, r.y + 40, 18, PALETTE.text, 'left', true);
        text('tombol 6 / W', r.x + 52, r.y + 64, 14, PALETTE.muted, 'left');
        text('Gratis', r.x + 52, r.y + 88, 14, PALETTE.muted, 'left');
      } else {
        const crop = CROPS[tool];
        const shortName = crop.name.split(' ')[0];
        drawCrop(crop, 2, r.x + 30, r.y + 44, 0, i);
        text(shortName, r.x + 52, r.y + 34, 17, PALETTE.text, 'left', true);
        text('×' + state.seeds[tool], r.x + r.width - 12, r.y + 34, 17, PALETTE.text, 'right', true);
        text(crop.seedPrice + ' koin · ' + crop.days + ' hari', r.x + 52, r.y + 60, 13, PALETTE.muted, 'left');
        text(crop.sellPrice > 0 ? 'Jual ' + crop.sellPrice + ' koin' : 'Panggil lebah', r.x + 52, r.y + 84, 13, PALETTE.muted, 'left');
      }
      text(String(i + 1), r.x + 10, r.y + 22, 13, PALETTE.muted, 'left');
    }
    context.fillStyle = '#4d9b3a';
    roundRect(context, END_DAY.x, END_DAY.y, END_DAY.width, END_DAY.height, 12);
    context.fill();
    text('AKHIRI', END_DAY.x + END_DAY.width / 2, END_DAY.y + 40, 22, '#ffffff', 'center', true);
    text('HARI', END_DAY.x + END_DAY.width / 2, END_DAY.y + 66, 22, '#ffffff', 'center', true);
    text('Spasi', END_DAY.x + END_DAY.width / 2, END_DAY.y + 88, 13, '#dff0d8', 'center');
    text(
      'Klik petak: tanam / siram / panen   ·   1–5 benih · 6 kaleng · Spasi akhiri hari · P jeda · M suara: ' + (muted ? 'mati' : 'nyala'),
      FIELD.width / 2,
      BOTTOM.y + BOTTOM.height - 16,
      15,
      PALETTE.muted,
      'center',
    );
  }

  function drawPanel(title, lines, prompt, best) {
    const width = 660;
    const height = 150 + lines.length * 36 + 70;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(74, 50, 32, 0.35)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, width, height, 18);
    context.fill();
    context.strokeStyle = PALETTE.panelLine;
    context.lineWidth = 2;
    context.stroke();
    text(title, FIELD.width / 2, y + 66, 46, PALETTE.text, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 116 + i * 36, 20, PALETTE.muted, 'center');
    }
    if (best !== null && best !== undefined) text('Panen terbaikmu: ' + best + ' koin', FIELD.width / 2, y + 116 + lines.length * 36, 20, PALETTE.text, 'center');
    text(prompt, FIELD.width / 2, y + height - 30, 22, PALETTE.accent, 'center', true);
  }

  function bestCropName(harvested) {
    let bestId = null;
    let bestCount = 0;
    for (const id of Object.keys(harvested.byCrop)) {
      if (harvested.byCrop[id] > bestCount) {
        bestCount = harvested.byCrop[id];
        bestId = id;
      }
    }
    return bestId === null ? '—' : CROPS[bestId].name + ' ×' + bestCount;
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, muted) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.fillStyle = PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    drawTopBar(state);
    drawGarden(state);
    drawBottom(state, muted);
    if (screen === SCREEN_TITLE) {
      drawPanel(
        'KEBUN EMBUN',
        [
          'Tanam, siram, panen — 28 hari satu musim.',
          'Bunga Matahari memanggil lebah ke bedengan tetangga.',
          'Tomat berjaya di Panas. Cek ramalan hujan di kalender.',
        ],
        'Klik atau tekan Spasi untuk mulai',
        best,
      );
      return;
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Jeda', ['Bedenganmu menunggu dengan sabar.'], 'Tekan P untuk lanjut', null);
    } else if (screen === SCREEN_OVER) {
      drawPanel(
        'Musim Selesai!',
        [
          'Koin akhir: ' + state.coins,
          'Panen: ' + state.harvested.total + '  ·  Tanaman terbaik: ' + bestCropName(state.harvested),
          'Lebah datang: ' + state.beesVisited + ' kali',
        ],
        'Tekan R atau klik untuk main lagi',
        best,
      );
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
