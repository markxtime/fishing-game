// The lake at every hour: sky, sun, far hills, pine shore, the water
// itself with light falling through it, reeds and lily pads that change
// with the chosen spot, the dock, and the small living details —
// ripples, splash drops, rising bubbles, dusk fireflies, evening birds.

import { VIEW, SURFACE_Y, LAKE_BED_Y } from './config.js';
import { clamp, lerp, ease } from './random.js';

// Sky palettes keyed by hour; the day slides between them.
const SKY_STOPS = [
  { h: 6,  top: '#7d86b8', mid: '#e8a37c', low: '#ffd9a0', sun: '#fff0c8', water: '#3d6b8a', deep: '#17384f' },
  { h: 9,  top: '#5ea8d8', mid: '#a8d4ea', low: '#eaf3e2', sun: '#fff7d6', water: '#2f7d9b', deep: '#123c52' },
  { h: 13, top: '#4f9fd0', mid: '#9fd0e8', low: '#e8f2d8', sun: '#ffffff', water: '#2b7f96', deep: '#0f3a4e' },
  { h: 16.5, top: '#6d8fc4', mid: '#d9b48a', low: '#ffd9a0', sun: '#ffe9b0', water: '#35718c', deep: '#14344c' },
  { h: 18.5, top: '#4a4478', mid: '#c96f5e', low: '#ffb26b', sun: '#ffcf87', water: '#3a5a7d', deep: '#16283f' },
  { h: 20, top: '#25204a', mid: '#6d4a6e', low: '#e88a5e', sun: '#ffb26b', water: '#2c4468', deep: '#101e33' },
];

function hexRgb(colour) {
  if (colour.startsWith('rgb')) {
    return colour.match(/\d+/g).slice(0, 3).map(Number);
  }
  return [parseInt(colour.slice(1, 3), 16), parseInt(colour.slice(3, 5), 16), parseInt(colour.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}

export function skyAt(hour) {
  let a = SKY_STOPS[0];
  let b = SKY_STOPS[SKY_STOPS.length - 1];
  for (let i = 0; i < SKY_STOPS.length - 1; i++) {
    if (hour >= SKY_STOPS[i].h && hour <= SKY_STOPS[i + 1].h) {
      a = SKY_STOPS[i];
      b = SKY_STOPS[i + 1];
      break;
    }
  }
  const t = clamp((hour - a.h) / Math.max(0.001, b.h - a.h), 0, 1);
  const out = {};
  for (const k of ['top', 'mid', 'low', 'sun', 'water', 'deep']) out[k] = mix(a[k], b[k], t);
  return out;
}

export class World {
  constructor(rng) {
    this.rng = rng;
    this.ripples = [];
    this.drops = [];
    this.bubbles = [];
    this.clouds = Array.from({ length: 7 }, () => ({
      x: rng.range(0, VIEW.w), y: rng.range(28, 150),
      s: rng.range(0.6, 1.6), v: rng.range(2, 6),
    }));
    this.reeds = Array.from({ length: 46 }, () => ({
      x: rng.range(240, 1010), h: rng.range(46, 110),
      lean: rng.range(-0.14, 0.14), phase: rng.range(0, 6.28), head: rng.chance(0.4),
    }));
    this.pads = Array.from({ length: 16 }, () => ({
      x: rng.range(300, 990), r: rng.range(16, 34),
      phase: rng.range(0, 6.28), flower: rng.chance(0.3),
    }));
    this.rocks = Array.from({ length: 22 }, () => ({
      x: rng.range(40, 1020), r: rng.range(10, 42), tone: rng.next(),
    }));
    this.weeds = Array.from({ length: 34 }, () => ({
      x: rng.range(60, 1010), h: rng.range(40, 130), phase: rng.range(0, 6.28),
    }));
    this.fireflies = Array.from({ length: 26 }, () => ({
      x: rng.range(60, 1000), y: rng.range(180, 330),
      phase: rng.range(0, 6.28), v: rng.range(4, 12),
    }));
    this.birds = [];
    this.birdTimer = 6;
    this.time = 0;
  }

  splash(x, strength = 1) {
    this.ripples.push({ x, r: 4, max: 46 * strength, a: 0.75 });
    this.ripples.push({ x, r: 2, max: 28 * strength, a: 0.6 });
    const n = Math.round(16 * strength);
    for (let i = 0; i < n; i++) {
      this.drops.push({
        x, y: SURFACE_Y,
        vx: this.rng.range(-70, 70) * strength,
        vy: this.rng.range(-190, -60) * strength,
        r: this.rng.range(1.2, 3),
      });
    }
  }

  ripple(x, max = 30) {
    this.ripples.push({ x, r: 3, max, a: 0.55 });
  }

  update(dt, hour) {
    this.time += dt;
    for (const c of this.clouds) {
      c.x += c.v * dt;
      if (c.x > VIEW.w + 160) c.x = -160;
    }
    this.ripples = this.ripples.filter((r) => {
      r.r += dt * 42;
      r.a *= Math.pow(0.25, dt);
      return r.r < r.max && r.a > 0.02;
    });
    this.drops = this.drops.filter((d) => {
      d.vy += 620 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      return d.y < SURFACE_Y + 4;
    });
    if (this.rng.chance(dt * 2.2)) {
      this.bubbles.push({
        x: this.rng.range(120, 1000), y: LAKE_BED_Y - this.rng.range(0, 60),
        r: this.rng.range(1.5, 4), v: this.rng.range(16, 34),
      });
    }
    this.bubbles = this.bubbles.filter((b) => {
      b.y -= b.v * dt;
      b.x += Math.sin(this.time * 3 + b.y * 0.05) * 8 * dt;
      return b.y > SURFACE_Y + 8;
    });
    for (const f of this.fireflies) {
      f.phase += dt;
      f.x += Math.sin(f.phase * 0.7) * f.v * dt;
      f.y += Math.cos(f.phase * 0.9) * f.v * 0.5 * dt;
    }
    this.birdTimer -= dt;
    if (this.birdTimer <= 0 && hour > 7 && hour < 19) {
      this.birdTimer = this.rng.range(9, 20);
      const y = this.rng.range(60, 150);
      for (let i = 0; i < 3; i++) {
        this.birds.push({ x: -40 - i * 34, y: y + (i % 2) * 16, phase: i * 1.3 });
      }
    }
    this.birds = this.birds.filter((b) => {
      b.x += 46 * dt;
      b.phase += dt * 7;
      return b.x < VIEW.w + 60;
    });
  }

  drawSky(ctx, hour) {
    const sky = skyAt(hour);
    const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
    grad.addColorStop(0, sky.top);
    grad.addColorStop(0.62, sky.mid);
    grad.addColorStop(1, sky.low);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.w, SURFACE_Y + 2);

    // Sun: crosses the sky and sinks toward the hills by 20:00.
    const dayT = clamp((hour - 6) / 14, 0, 1);
    const sunX = lerp(210, 900, dayT);
    const sunY = SURFACE_Y - 26 - Math.sin(dayT * Math.PI) * 205;
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
    glow.addColorStop(0, 'rgba(255,225,160,0.85)');
    glow.addColorStop(0.25, 'rgba(255,200,120,0.35)');
    glow.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
    ctx.fillStyle = sky.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 27, 0, Math.PI * 2);
    ctx.fill();

    // Clouds, warm-lit from below.
    for (const c of this.clouds) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.scale(c.s, c.s * 0.62);
      ctx.fillStyle = hour > 17.5 ? 'rgba(120,90,130,0.75)' : 'rgba(255,252,246,0.88)';
      for (const [cx, cy, r] of [[0, 0, 34], [30, 6, 26], [-32, 8, 24], [8, -14, 24]]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,190,130,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 16, 52, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    this.drawHills(ctx, hour);
    // Birds: two-stroke wings.
    ctx.strokeStyle = 'rgba(40,32,52,0.8)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (const b of this.birds) {
      const flap = Math.sin(b.phase) * 6;
      ctx.beginPath();
      ctx.moveTo(b.x - 11, b.y - flap);
      ctx.quadraticCurveTo(b.x - 4, b.y + 2, b.x, b.y);
      ctx.quadraticCurveTo(b.x + 4, b.y + 2, b.x + 11, b.y - flap);
      ctx.stroke();
    }
  }

  drawHills(ctx, hour) {
    const dusk = clamp((hour - 16.5) / 3.5, 0, 1);
    // Far ridge
    ctx.fillStyle = mix('#7d92b8', '#4a4470', dusk);
    ctx.beginPath();
    ctx.moveTo(0, SURFACE_Y);
    const ridge = [[0, 238], [150, 196], [300, 228], [470, 168], [640, 214], [800, 182], [960, 226], [1120, 196], [1280, 232]];
    for (const [x, y] of ridge) ctx.lineTo(x, y);
    ctx.lineTo(VIEW.w, SURFACE_Y);
    ctx.fill();
    // Snow-kissed caps on the two tall peaks
    ctx.fillStyle = 'rgba(255,246,230,0.85)';
    for (const [x, y] of [[470, 168], [800, 182]]) {
      ctx.beginPath();
      ctx.moveTo(x - 26, y + 20);
      ctx.lineTo(x, y);
      ctx.lineTo(x + 26, y + 20);
      ctx.lineTo(x + 9, y + 13);
      ctx.lineTo(x, y + 19);
      ctx.lineTo(x - 10, y + 12);
      ctx.fill();
    }
    // Near pine shore
    ctx.fillStyle = mix('#33523f', '#1e2c38', dusk);
    ctx.beginPath();
    ctx.moveTo(0, SURFACE_Y);
    ctx.quadraticCurveTo(320, SURFACE_Y - 44, 660, SURFACE_Y - 26);
    ctx.quadraticCurveTo(980, SURFACE_Y - 48, VIEW.w, SURFACE_Y - 20);
    ctx.lineTo(VIEW.w, SURFACE_Y);
    ctx.fill();
    ctx.fillStyle = mix('#274434', '#16242e', dusk);
    for (let i = 0; i < 42; i++) {
      const x = 14 + i * 31 + ((i * 37) % 13);
      const base = SURFACE_Y - 18 - Math.sin(i * 1.7) * 9;
      const h = 34 + ((i * 53) % 30);
      ctx.beginPath();
      ctx.moveTo(x - 10, base);
      ctx.lineTo(x, base - h);
      ctx.lineTo(x + 10, base);
      ctx.fill();
      ctx.fillRect(x - 1.6, base - 4, 3.2, 7);
    }
  }

  drawWater(ctx, hour, spotId) {
    const sky = skyAt(hour);
    const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, VIEW.h);
    grad.addColorStop(0, sky.water);
    grad.addColorStop(0.45, mix(sky.water, sky.deep, 0.55));
    grad.addColorStop(1, sky.deep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, SURFACE_Y, VIEW.w, VIEW.h - SURFACE_Y);

    // Sun glitter path on the surface.
    const dayT = clamp((hour - 6) / 14, 0, 1);
    const sunX = lerp(210, 900, dayT);
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 26; i++) {
      const y = SURFACE_Y + 6 + i * 7;
      const spread = 26 + i * 7;
      const w = 18 + ((i * 29) % 40);
      const x = sunX + Math.sin(this.time * 1.6 + i * 2.3) * spread * 0.55;
      ctx.fillStyle = i % 3 ? 'rgba(255,214,150,0.5)' : 'rgba(255,240,205,0.75)';
      ctx.fillRect(x - w / 2, y, w, 2.4);
    }
    ctx.restore();

    // Light shafts slanting into the deep.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const shaftAlpha = 0.1 * (1 - clamp((hour - 17.5) / 2.5, 0, 1) * 0.7);
    for (let i = 0; i < 5; i++) {
      const x = 260 + i * 170 + Math.sin(this.time * 0.24 + i) * 22;
      const g = ctx.createLinearGradient(x, SURFACE_Y, x + 90, LAKE_BED_Y);
      g.addColorStop(0, `rgba(255,230,180,${shaftAlpha})`);
      g.addColorStop(1, 'rgba(255,230,180,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - 34, SURFACE_Y);
      ctx.lineTo(x + 34, SURFACE_Y);
      ctx.lineTo(x + 150, LAKE_BED_Y);
      ctx.lineTo(x + 30, LAKE_BED_Y);
      ctx.fill();
    }
    ctx.restore();

    // Surface line with a travelling wave.
    ctx.strokeStyle = 'rgba(255,244,220,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 16) {
      const y = SURFACE_Y + Math.sin(x * 0.02 + this.time * 2.1) * 1.8;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    if (spotId === 'lilies') this.drawPads(ctx);
    if (spotId === 'reeds') this.drawReeds(ctx, true);
    else this.drawReeds(ctx, false);
  }

  drawReeds(ctx, dense) {
    const list = dense ? this.reeds : this.reeds.filter((_, i) => i % 4 === 0);
    ctx.lineCap = 'round';
    for (const r of list) {
      const sway = Math.sin(this.time * 1.1 + r.phase) * 5;
      ctx.strokeStyle = 'rgba(64,104,66,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(r.x, SURFACE_Y + 26);
      ctx.quadraticCurveTo(r.x + r.lean * 40, SURFACE_Y - r.h * 0.55, r.x + r.lean * 70 + sway, SURFACE_Y - r.h);
      ctx.stroke();
      if (r.head) {
        ctx.strokeStyle = '#6d4c2f';
        ctx.lineWidth = 6;
        ctx.beginPath();
        const hx = r.x + r.lean * 70 + sway;
        ctx.moveTo(hx, SURFACE_Y - r.h);
        ctx.lineTo(hx + sway * 0.2, SURFACE_Y - r.h + 20);
        ctx.stroke();
      }
    }
  }

  drawPads(ctx) {
    for (const p of this.pads) {
      const bob = Math.sin(this.time * 1.3 + p.phase) * 2;
      ctx.fillStyle = '#3f7d4e';
      ctx.beginPath();
      ctx.ellipse(p.x, SURFACE_Y + 3 + bob, p.r, p.r * 0.3, 0, 0.35, Math.PI * 2 - 0.35);
      ctx.lineTo(p.x, SURFACE_Y + 3 + bob);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,50,30,0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(p.x, SURFACE_Y + 3 + bob, p.r * 0.62, p.r * 0.18, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (p.flower) {
        const fx = p.x + p.r * 0.4;
        const fy = SURFACE_Y - 4 + bob;
        ctx.fillStyle = '#f7b8c9';
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          ctx.beginPath();
          ctx.ellipse(fx + Math.cos(a) * 6, fy + Math.sin(a) * 4, 6.5, 4, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(fx, fy, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Underwater dressing drawn over the fish: weeds, bed, rocks, bubbles.
  drawBed(ctx, hour) {
    const dusk = clamp((hour - 16.5) / 3.5, 0, 1);
    ctx.fillStyle = mix('#5d6b52', '#2c3648', dusk);
    ctx.beginPath();
    ctx.moveTo(0, VIEW.h);
    ctx.lineTo(0, LAKE_BED_Y + 14);
    for (let x = 0; x <= VIEW.w; x += 80) {
      ctx.quadraticCurveTo(x + 40, LAKE_BED_Y - 4 + Math.sin(x * 0.013) * 9, x + 80, LAKE_BED_Y + 12);
    }
    ctx.lineTo(VIEW.w, VIEW.h);
    ctx.fill();
    for (const rock of this.rocks) {
      ctx.fillStyle = mix('#6d7a72', '#39445a', clamp(dusk + rock.tone * 0.25, 0, 1));
      ctx.beginPath();
      ctx.ellipse(rock.x, LAKE_BED_Y + 16, rock.r, rock.r * 0.52, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,210,0.14)';
      ctx.beginPath();
      ctx.ellipse(rock.x - rock.r * 0.3, LAKE_BED_Y + 16 - rock.r * 0.3, rock.r * 0.42, rock.r * 0.16, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.lineCap = 'round';
    for (const w of this.weeds) {
      ctx.strokeStyle = 'rgba(58,120,84,0.75)';
      ctx.lineWidth = 3.4;
      const sway = Math.sin(this.time * 0.9 + w.phase) * 12;
      ctx.beginPath();
      ctx.moveTo(w.x, LAKE_BED_Y + 18);
      ctx.bezierCurveTo(w.x - 8, LAKE_BED_Y - w.h * 0.4, w.x + sway, LAKE_BED_Y - w.h * 0.7, w.x + sway * 1.5, LAKE_BED_Y - w.h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(230,246,255,0.55)';
    ctx.lineWidth = 1.2;
    for (const b of this.bubbles) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawDock(ctx) {
    // Piles
    ctx.fillStyle = '#4c3826';
    for (const x of [26, 96, 166, 226]) {
      ctx.fillRect(x, SURFACE_Y - 6, 13, 150);
      ctx.fillStyle = 'rgba(255,220,180,0.13)';
      ctx.fillRect(x, SURFACE_Y - 6, 4, 150);
      ctx.fillStyle = '#4c3826';
    }
    // Planks
    for (let i = 0; i < 9; i++) {
      const x = 6 + i * 29;
      ctx.fillStyle = i % 2 ? '#7a5a38' : '#86653f';
      ctx.fillRect(x, SURFACE_Y - 22, 27, 13);
      ctx.fillStyle = 'rgba(40,26,14,0.55)';
      ctx.fillRect(x, SURFACE_Y - 11, 27, 2);
      ctx.beginPath();
      ctx.arc(x + 5, SURFACE_Y - 16, 1.8, 0, Math.PI * 2);
      ctx.arc(x + 22, SURFACE_Y - 16, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5d422a';
    ctx.fillRect(2, SURFACE_Y - 9, 262, 7);
    // A bucket and a lantern waiting for dusk.
    ctx.fillStyle = '#8a4f35';
    ctx.beginPath();
    ctx.moveTo(38, SURFACE_Y - 22);
    ctx.lineTo(44, SURFACE_Y - 52);
    ctx.lineTo(74, SURFACE_Y - 52);
    ctx.lineTo(80, SURFACE_Y - 22);
    ctx.fill();
    ctx.strokeStyle = '#5d3423';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(59, SURFACE_Y - 52, 15, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#3c3f4a';
    ctx.fillRect(196, SURFACE_Y - 58, 22, 36);
    ctx.fillStyle = '#ffd98a';
    ctx.fillRect(200, SURFACE_Y - 52, 14, 24);
    const lanternGlow = ctx.createRadialGradient(207, SURFACE_Y - 40, 2, 207, SURFACE_Y - 40, 62);
    lanternGlow.addColorStop(0, 'rgba(255,205,120,0.5)');
    lanternGlow.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = lanternGlow;
    ctx.fillRect(140, SURFACE_Y - 108, 140, 140);
  }

  drawEffects(ctx, hour) {
    ctx.strokeStyle = 'rgba(240,250,255,0.8)';
    for (const r of this.ripples) {
      ctx.globalAlpha = r.a;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(r.x, SURFACE_Y + 3, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(235,248,255,0.9)';
    for (const d of this.drops) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (hour >= 17.6) {
      const a = ease((hour - 17.6) / 1.4);
      for (const f of this.fireflies) {
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(f.phase * 1.7));
        ctx.fillStyle = `rgba(255,230,150,${(a * tw * 0.9).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}
