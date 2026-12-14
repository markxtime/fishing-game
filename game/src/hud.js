// Everything the player reads: the top bar with the day's clock and
// purse, the side panel that keeps the catch log and the day's worth in
// view at all times, cast and fight meters, the caught card, and the
// title / shop / log / help / pause / day-end screens.

import { VIEW, SURFACE_Y, SPOTS, BAITS, SPECIES, RARITY_NAMES, RARITY_COLOURS } from './config.js';
import { drawFish } from './fish.js';
import { clamp, ease } from './random.js';

export const PANEL = { x: 1036, y: 66, w: 228, h: 600 };
const INK = '#f7ecd4';
const DIM = 'rgba(247,236,212,0.72)';
const GOLD = '#ffd166';

function panel(ctx, x, y, w, h, radius = 14, alpha = 0.78) {
  ctx.fillStyle = `rgba(16,22,38,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.35)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour = INK, align = 'left', weight = '600', font = 'Georgia, serif') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawTopBar(ctx, game) {
  const totals = game.dayTotals();
  ctx.fillStyle = 'rgba(13,18,34,0.72)';
  ctx.fillRect(0, 0, VIEW.w, 54);
  ctx.fillStyle = 'rgba(255,205,140,0.4)';
  ctx.fillRect(0, 54, VIEW.w, 1.6);
  text(ctx, 'DUSKWATER', 22, 27, 21, GOLD, 'left', '700');
  text(ctx, `Day ${game.day} · ${game.spot.name}`, 168, 28, 15, DIM);

  // Clock with a little sun travelling its arc.
  const cx = 520;
  text(ctx, game.clockText(), cx, 20, 20, INK, 'center', '700', 'Verdana, sans-serif');
  ctx.strokeStyle = 'rgba(247,236,212,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, 52, 52, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  const a = Math.PI * (1.08 + game.dayT * 0.84);
  ctx.fillStyle = game.hour >= 18 ? '#ff9d5c' : GOLD;
  ctx.beginPath();
  ctx.arc(cx + Math.cos(a) * 52, 52 + Math.sin(a) * 52, 5.5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, game.hour >= 18 ? 'dusk — the glow jig calls' : game.hour >= 16.5 ? 'golden hour soon' : 'one golden day', cx, 42, 11.5, DIM, 'center', '400', 'Verdana, sans-serif');

  // Purse, creel, score.
  const stats = [
    [`${game.coins}`, 'coins'],
    [`${totals.count} fish · ${totals.kg.toFixed(1)} kg`, 'in the creel'],
    [`${totals.score}`, 'score'],
  ];
  let sx = 664;
  const widths = [86, 178, 84];
  stats.forEach(([value, label], i) => {
    text(ctx, value, sx, 20, 19, INK, 'left', '700', 'Verdana, sans-serif');
    text(ctx, label, sx, 41, 11, DIM, 'left', '400', 'Verdana, sans-serif');
    sx += widths[i];
  });
  text(ctx, 'B shop · L log · H help · P pause · M mute', 1258, 28, 12.5, DIM, 'right', '400', 'Verdana, sans-serif');
}

export function drawSidePanel(ctx, game) {
  const { x, y, w, h } = PANEL;
  panel(ctx, x, y, w, h);
  const totals = game.dayTotals();

  text(ctx, 'FISHING SPOT', x + 16, 172, 12, GOLD, 'left', '700', 'Verdana, sans-serif');
  text(ctx, 'DUSKWATER LAKE', x + 16, y + 26, 15, INK, 'left', '700');
  text(ctx, game.spot.blurb, x + 16, y + 52, 11.5, DIM, 'left', '400', 'Verdana, sans-serif');
  text(ctx, `Bait on the hook: ${game.bait.name}`, x + 16, y + 76, 12.5, '#8fd0a8', 'left', '600', 'Verdana, sans-serif');
  SPOTS.forEach((spot, i) => {
    const ry = 196 + i * 28;
    const active = i === game.spotIdx;
    if (active) {
      ctx.fillStyle = 'rgba(255,209,102,0.18)';
      ctx.beginPath();
      ctx.roundRect(x + 10, ry - 13, w - 20, 26, 8);
      ctx.fill();
    }
    text(ctx, `${spot.key}`, x + 22, ry, 12, DIM, 'center', '700', 'Verdana, sans-serif');
    text(ctx, spot.name, x + 40, ry, 15.5, active ? INK : DIM, 'left', active ? '700' : '500');
    if (active) text(ctx, '●', x + w - 22, ry, 10, GOLD, 'center');
  });

  text(ctx, 'BAIT  (Q / E)', x + 16, 306, 12, GOLD, 'left', '700', 'Verdana, sans-serif');
  BAITS.forEach((bait, i) => {
    const ry = 330 + i * 28;
    const owned = game.ownedBaits.has(bait.id);
    const active = game.baitId === bait.id;
    if (active) {
      ctx.fillStyle = 'rgba(140,220,160,0.16)';
      ctx.beginPath();
      ctx.roundRect(x + 10, ry - 13, w - 20, 26, 8);
      ctx.fill();
    }
    text(ctx, bait.name, x + 22, ry, 15, owned ? (active ? INK : DIM) : 'rgba(247,236,212,0.4)', 'left', active ? '700' : '500');
    text(ctx, owned ? (active ? 'on the hook' : '') : `${bait.price}c`, x + w - 18, ry, 12, owned ? '#8fd0a8' : GOLD, 'right', '600', 'Verdana, sans-serif');
  });
  text(ctx, `Rod: ${game.rod.name}`, x + 16, 412, 13.5, DIM);

  // The day log: what the day was worth, always in view.
  ctx.fillStyle = 'rgba(255,205,140,0.3)';
  ctx.fillRect(x + 14, 430, w - 28, 1.2);
  text(ctx, "TODAY'S CATCH LOG", x + 16, 448, 12, GOLD, 'left', '700', 'Verdana, sans-serif');
  const recent = game.catches.slice(-4).reverse();
  if (recent.length === 0) {
    text(ctx, 'No fish yet — the lake', x + 16, 478, 13.5, DIM);
    text(ctx, 'is keeping its secrets.', x + 16, 498, 13.5, DIM);
  }
  recent.forEach((c, i) => {
    const ry = 476 + i * 34;
    ctx.save();
    ctx.translate(x + 34, ry);
    drawFish(ctx, c.speciesId, 44, game.time * 4 + i, {});
    ctx.restore();
    text(ctx, SPECIES[c.speciesId].name, x + 66, ry - 7, 13.5, INK, 'left', '600');
    text(ctx, `${c.kg.toFixed(2)} kg · +${c.coins}c${c.trophy ? ' · trophy' : ''}`,
      x + 66, ry + 9, 11.5, RARITY_COLOURS[SPECIES[c.speciesId].rarity], 'left', '400', 'Verdana, sans-serif');
  });
  const found = Object.keys(game.collection).length;
  text(ctx, `Day's worth: ${totals.coins} coins · ${totals.kg.toFixed(1)} kg`, x + 16, 606, 13, INK, 'left', '600', 'Verdana, sans-serif');
  text(ctx, `Field guide: ${found} of 9 species found`, x + 16, 624, 12, DIM, 'left', '400', 'Verdana, sans-serif');

  // Shop / log buttons (clickable; geometry mirrored in game.panelClick).
  for (const [label, bx] of [['SHOP  B', x + 12], ['LOG  L', x + 118]]) {
    ctx.fillStyle = 'rgba(255,209,102,0.16)';
    ctx.beginPath();
    ctx.roundRect(bx, 648 - 15, 98, 30, 9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, label, bx + 49, 649, 13, GOLD, 'center', '700', 'Verdana, sans-serif');
  }
}

export function drawToast(ctx, game) {
  if (!game.toast || game.time > game.toast.until) return;
  const remain = game.toast.until - game.time;
  const alpha = clamp(Math.min(remain / 0.5, 1), 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '600 19px Georgia, serif';
  const w = ctx.measureText(game.toast.text).width + 44;
  panel(ctx, 512 - w / 2, 66, w, 42, 21, 0.82);
  text(ctx, game.toast.text, 512, 88, 19, INK, 'center');
  ctx.restore();
}

export function drawAimGuide(ctx, game, tip) {
  if (game.state !== 'aim' && game.state !== 'charging') return;
  const power = game.state === 'charging' ? game.power : 0.55;
  const speed = (300 + power * 505) * game.rod.power;
  let x = tip.x;
  let y = tip.y;
  let vx = Math.cos(game.aimAngle) * speed;
  let vy = -Math.sin(game.aimAngle) * speed;
  ctx.fillStyle = 'rgba(255,240,210,0.75)';
  for (let i = 0; i < 42; i++) {
    const dt = 0.055;
    vy += 640 * dt;
    x += vx * dt;
    y += vy * dt;
    if (y > SURFACE_Y) break;
    if (i % 2 === 0) {
      ctx.globalAlpha = 0.85 - i * 0.016;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // Landing ring where the lure will meet the water.
  ctx.strokeStyle = 'rgba(255,209,102,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(clamp(x, 280, 1010), SURFACE_Y + 3, 17, 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (game.state === 'charging') {
    const bx = 64;
    const by = 560;
    panel(ctx, bx - 14, by - 34, 210, 74, 12, 0.8);
    text(ctx, 'CAST POWER', bx, by - 16, 12, GOLD, 'left', '700', 'Verdana, sans-serif');
    ctx.fillStyle = 'rgba(247,236,212,0.18)';
    ctx.beginPath();
    ctx.roundRect(bx, by, 182, 16, 8);
    ctx.fill();
    const grad = ctx.createLinearGradient(bx, 0, bx + 182, 0);
    grad.addColorStop(0, '#8fd0a8');
    grad.addColorStop(0.65, GOLD);
    grad.addColorStop(1, '#ff7a59');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(bx, by, Math.max(14, 182 * game.power), 16, 8);
    ctx.fill();
    text(ctx, game.power > 0.86 ? 'full send!' : 'release to cast', bx, by + 30, 12.5, DIM, 'left', '400', 'Verdana, sans-serif');
  } else {
    text(ctx, 'Aim with the mouse · hold to charge · release to cast',
      512, 700, 14.5, 'rgba(247,236,212,0.85)', 'center', '500', 'Verdana, sans-serif');
  }
}

export function drawBiteCue(ctx, game) {
  if (game.state !== 'waiting' || !game.bite || !game.lure) return;
  const { phase } = game.bite;
  if (phase === 'wait') {
    text(ctx, 'W/S depth · A/D jiggle · R reel in', 512, 700, 13.5,
      'rgba(247,236,212,0.7)', 'center', '400', 'Verdana, sans-serif');
    return;
  }
  const x = game.lure.x;
  const bounce = Math.abs(Math.sin(game.time * (phase === 'strike' ? 16 : 8))) * 8;
  const label = phase === 'strike' ? 'STRIKE!' : 'tap… tap…';
  ctx.save();
  ctx.translate(x, SURFACE_Y - 58 - bounce);
  if (phase === 'strike') {
    ctx.fillStyle = '#d64533';
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(ctx, '!', 0, 1, 34, '#fff6e0', 'center', '800', 'Verdana, sans-serif');
    text(ctx, label, 0, 44, 17, '#ffd166', 'center', '800', 'Verdana, sans-serif');
  } else {
    panel(ctx, -52, -17, 104, 34, 17, 0.8);
    text(ctx, label, 0, 1, 16, INK, 'center', '600');
  }
  ctx.restore();
}

export function drawFightMeters(ctx, game) {
  if (game.state !== 'fight' || !game.hooked) return;
  const h = game.hooked;
  const sp = SPECIES[h.speciesId];
  const bx = 312;
  const by = 618;
  const bw = 400;
  panel(ctx, bx - 18, by - 46, bw + 36, 104, 14, 0.84);
  text(ctx, `${sp.name} on the line`, bx, by - 28, 17, INK, 'left', '700');
  text(ctx, h.mode === 'run' ? 'RUNNING — give line!' : h.mode === 'thrash' ? 'thrashing!' : 'hold to reel',
    bx + bw, by - 28, 14, h.mode === 'run' ? '#ff9d7a' : DIM, 'right', '700', 'Verdana, sans-serif');

  // Tension bar with a danger zone; the needle is the whole minigame.
  text(ctx, 'LINE TENSION', bx, by - 4, 11, DIM, 'left', '700', 'Verdana, sans-serif');
  ctx.fillStyle = 'rgba(247,236,212,0.16)';
  ctx.beginPath();
  ctx.roundRect(bx, by + 4, bw, 17, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,69,51,0.55)';
  ctx.beginPath();
  ctx.roundRect(bx + bw * 0.82, by + 4, bw * 0.18, 17, 8);
  ctx.fill();
  const t = clamp(h.tension, 0, 1);
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#7ec8f7');
  grad.addColorStop(0.55, '#8fd0a8');
  grad.addColorStop(0.82, GOLD);
  grad.addColorStop(1, '#ff5a3c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(bx, by + 4, Math.max(15, bw * t), 17, 8);
  ctx.fill();
  if (h.tension > 0.9) {
    text(ctx, 'THE LINE IS SINGING!', bx + bw / 2, by + 12.5, 12.5, '#fff2e0', 'center', '800', 'Verdana, sans-serif');
  }

  // Distance and stamina as two slim bars.
  const slim = (label, frac, yy, colour) => {
    text(ctx, label, bx, yy, 10.5, DIM, 'left', '700', 'Verdana, sans-serif');
    ctx.fillStyle = 'rgba(247,236,212,0.16)';
    ctx.beginPath();
    ctx.roundRect(bx + 86, yy - 5, bw - 86, 10, 5);
    ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.roundRect(bx + 86, yy - 5, Math.max(10, (bw - 86) * clamp(frac, 0, 1)), 10, 5);
    ctx.fill();
  };
  slim('DISTANCE', h.dist / h.maxDist, by + 38, '#7ec8f7');
  slim('FISH TIRED', 1 - h.stamina / h.maxStamina, by + 54, '#c9a0e8');
}

export function drawCaughtCard(ctx, game) {
  if (game.state !== 'caught' || !game.caughtCard) return;
  const c = game.caughtCard;
  const sp = SPECIES[c.speciesId];
  const appear = ease(clamp((4.2 - c.timer) / 0.45, 0, 1));
  const w = 470;
  const hgt = 252;
  const x = 512 - w / 2;
  const y = 196 + (1 - appear) * 26;
  ctx.save();
  ctx.globalAlpha = appear;
  panel(ctx, x, y, w, hgt, 18, 0.92);
  ctx.strokeStyle = RARITY_COLOURS[sp.rarity];
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, hgt, 18);
  ctx.stroke();
  text(ctx, c.newSpecies ? 'NEW SPECIES FOR THE FIELD GUIDE!' : 'CAUGHT!',
    512, y + 34, 15, RARITY_COLOURS[sp.rarity], 'center', '800', 'Verdana, sans-serif');
  ctx.save();
  ctx.translate(512, y + 104);
  drawFish(ctx, c.speciesId, 215, game.time * 6, { mouthOpen: true });
  ctx.restore();
  text(ctx, sp.name, 512, y + 168, 31, INK, 'center', '700');
  text(ctx, `${RARITY_NAMES[sp.rarity]} · ${c.kg.toFixed(2)} kg · ${Math.round(c.len)} cm${c.trophy ? ' · TROPHY' : ''}`,
    512, y + 198, 16, DIM, 'center', '500', 'Verdana, sans-serif');
  text(ctx, `+${c.coins} coins   ·   creel: ${game.catches.length} fish`,
    512, y + 226, 16, GOLD, 'center', '700', 'Verdana, sans-serif');
  ctx.restore();
}

function dim(ctx, alpha = 0.55) {
  ctx.fillStyle = `rgba(10,12,26,${alpha})`;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

export function drawTitle(ctx, game) {
  dim(ctx, 0.34);
  const cx = 512;
  text(ctx, 'D U S K W A T E R', cx, 150, 74, '#fff3da', 'center', '700');
  text(ctx, 'one golden day of fishing', cx, 204, 24, GOLD, 'center', '500');
  panel(ctx, cx - 330, 248, 660, 252, 18, 0.86);
  const lines = [
    'Cast into three spots, work the lure at the right depth,',
    'read the nibbles — strike only when the bobber goes under.',
    'Reel while the fish rests; give line when it runs,',
    'or the line will sing and snap.',
    '',
    'Sell the day at the shop: new baits, stronger rods.',
    'At dusk the glow jig calls the rare ones up from the deep.',
  ];
  lines.forEach((line, i) => text(ctx, line, cx, 286 + i * 30, 19, INK, 'center', '500'));
  const pulse = 0.72 + Math.sin(game.time * 3.2) * 0.28;
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'Click or press Enter to start the day', cx, 552, 23, GOLD, 'center', '700');
  ctx.restore();
  text(ctx, 'Mouse + keyboard · H for help once you are fishing', cx, 592, 14, DIM, 'center', '400', 'Verdana, sans-serif');
}

export function drawShop(ctx, game) {
  dim(ctx, 0.6);
  const x = 330;
  const w = 620;
  panel(ctx, x, 96, w, 540, 18, 0.94);
  text(ctx, "Mabel's Tackle Shop", 640, 140, 34, INK, 'center', '700');
  text(ctx, `You have ${game.coins} coins · the day waits while you browse`,
    640, 176, 15, DIM, 'center', '400', 'Verdana, sans-serif');
  const items = game.shopItems();
  items.forEach((item, i) => {
    const ry = 218 + i * 62;
    const selected = i === game.shopCursor;
    if (selected) {
      ctx.fillStyle = 'rgba(255,209,102,0.15)';
      ctx.beginPath();
      ctx.roundRect(x + 22, ry - 27, w - 44, 54, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,209,102,0.6)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    text(ctx, item.kind === 'bait' ? 'BAIT' : 'ROD', x + 44, ry - 11, 11, GOLD, 'left', '700', 'Verdana, sans-serif');
    text(ctx, item.name, x + 44, ry + 12, 20, INK, 'left', '700');
    text(ctx, item.blurb, x + 250, ry + 2, 14.5, DIM, 'left', '400');
    const label = item.equipped ? 'EQUIPPED' : item.owned ? 'equip' : `${item.price} coins`;
    text(ctx, label, x + w - 44, ry + 2, 16,
      item.equipped ? '#8fd0a8' : game.coins >= item.price || item.owned ? GOLD : '#ff9d7a',
      'right', '700', 'Verdana, sans-serif');
  });
  text(ctx, '↑↓ choose · Space or click to buy / equip · Esc back to the lake',
    640, 612, 14, DIM, 'center', '400', 'Verdana, sans-serif');
}

export function drawLog(ctx, game) {
  dim(ctx, 0.6);
  const x = 270;
  const w = 740;
  panel(ctx, x, 84, w, 564, 18, 0.94);
  text(ctx, 'The Field Guide & Day Log', 640, 126, 32, INK, 'center', '700');
  const totals = game.dayTotals();
  text(ctx, `Today: ${totals.count} fish · ${totals.kg.toFixed(1)} kg · ${totals.coins} coins earned · score ${totals.score}`,
    640, 160, 15.5, GOLD, 'center', '600', 'Verdana, sans-serif');
  const ids = Object.keys(SPECIES);
  ids.forEach((id, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx = x + 130 + col * 240;
    const cy = 232 + row * 128;
    const sp = SPECIES[id];
    const found = game.collection[id];
    ctx.save();
    ctx.translate(cx, cy);
    if (!found) ctx.globalAlpha = 0.22;
    drawFish(ctx, id, 118, game.time * 3 + i * 1.7, {});
    ctx.restore();
    text(ctx, found ? sp.name : '???', cx, cy + 40, 16.5, found ? INK : DIM, 'center', '700');
    text(ctx, found
      ? `${RARITY_NAMES[sp.rarity]} · caught ${found.count} · best ${found.bestKg.toFixed(2)} kg`
      : `${RARITY_NAMES[sp.rarity]} · not yet found`,
      cx, cy + 61, 12, RARITY_COLOURS[sp.rarity], 'center', '500', 'Verdana, sans-serif');
  });
  text(ctx, 'Esc or L to return to the water', 640, 622, 14, DIM, 'center', '400', 'Verdana, sans-serif');
}

export function drawHelp(ctx, game) {
  dim(ctx, 0.62);
  panel(ctx, 340, 104, 600, 512, 18, 0.94);
  text(ctx, 'How to fish Duskwater', 640, 150, 32, INK, 'center', '700');
  const rows = [
    ['Aim', 'move the mouse (or W/S)'],
    ['Cast', 'hold mouse / Space to charge, release'],
    ['Depth', 'W/S or ↑/↓ while the lure waits'],
    ['Jiggle', 'A/D — a twitch that draws eyes'],
    ['Strike', 'click / Space the instant the bobber dives'],
    ['Reel', 'hold mouse / Space; release when it runs'],
    ['Spots', '1 Reed Shallows · 2 Deep Channel · 3 Lily Cove'],
    ['Bait', 'Q/E to swap what is on the hook'],
    ['Shop / Log', 'B for Mabel’s shop · L for the field guide'],
    ['Pause / Mute', 'P or Esc · M'],
  ];
  rows.forEach(([k, v], i) => {
    const ry = 202 + i * 38;
    text(ctx, k, 420, ry, 17, GOLD, 'left', '700');
    text(ctx, v, 566, ry, 16.5, INK, 'left', '500');
  });
  text(ctx, 'Match bait and depth to the fish: hunters chase the spinner,',
    640, 592, 14.5, DIM, 'center', '400');
  text(ctx, 'deep fish want the glow jig — most of all at dusk. Esc to fish.',
    640, 614, 14.5, DIM, 'center', '400');
}

export function drawPause(ctx, game) {
  dim(ctx, 0.55);
  panel(ctx, 440, 252, 400, 216, 18, 0.92);
  text(ctx, 'Paused', 640, 316, 40, INK, 'center', '700');
  text(ctx, 'The lake holds its breath.', 640, 362, 17, DIM, 'center', '500');
  text(ctx, 'P or Esc to keep fishing', 640, 414, 15, GOLD, 'center', '600', 'Verdana, sans-serif');
}

export function drawDayEnd(ctx, game) {
  dim(ctx, 0.52);
  const totals = game.dayTotals();
  panel(ctx, 350, 118, 580, 484, 18, 0.94);
  text(ctx, 'Dusk settles on Duskwater', 640, 172, 34, INK, 'center', '700');
  text(ctx, `Day ${game.day} is done. Mabel counts the creel…`, 640, 208, 16, DIM, 'center', '500');
  const rows = [
    ['Fish caught', `${totals.count}`],
    ['Total weight', `${totals.kg.toFixed(1)} kg`],
    ['Coins earned', `${totals.coins}`],
    ['Best fish', totals.best ? `${SPECIES[totals.best.speciesId].name} · ${totals.best.kg.toFixed(2)} kg` : 'the one that got away'],
    ['Escaped / snapped', `${game.escaped} / ${game.snapped}`],
    ['Species in field guide', `${Object.keys(game.collection).length} of 9`],
    ['Score', `${totals.score}`],
  ];
  rows.forEach(([k, v], i) => {
    const ry = 258 + i * 42;
    text(ctx, k, 430, ry, 17, DIM, 'left', '500');
    text(ctx, v, 850, ry, 18, INK, 'right', '700', 'Verdana, sans-serif');
  });
  const verdict = totals.count >= 12 ? 'A legendary day. The lake bows to you.'
    : totals.count >= 8 ? 'A fine day’s fishing by any shore.'
    : totals.count >= 4 ? 'A respectable creel, and stories to match.'
    : 'The fish won today. Tomorrow, revenge.';
  text(ctx, verdict, 640, 566, 18, GOLD, 'center', '600');
  text(ctx, 'Enter for another golden day (gear and log carry over)',
    640, 640, 14, DIM, 'center', '400', 'Verdana, sans-serif');
}
