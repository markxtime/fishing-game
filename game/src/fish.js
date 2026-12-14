// The fish themselves: a cruising entity with simple wants (wander,
// investigate a lure, flee a splash) and a painter that draws each of
// the nine species so it reads as itself — whiskers, spots, patches,
// moss and all. Fish are drawn facing +x; callers flip as needed.

import { SPECIES, SURFACE_Y, LAKE_BED_Y } from './config.js';
import { clamp, lerp } from './random.js';

let nextFishId = 1;

export class Fish {
  constructor(rng, speciesId, x, depthT) {
    this.id = nextFishId++;
    this.speciesId = speciesId;
    this.sp = SPECIES[speciesId];
    this.x = x;
    this.depthT = depthT;
    this.y = depthToY(depthT);
    this.dir = rng.chance(0.5) ? 1 : -1;
    this.speed = rng.range(14, 30) * (1.15 - this.sp.fight * 0.18);
    this.phase = rng.range(0, Math.PI * 2);
    this.size = 0.55 + rng.next() * 0.75;      // visual scale only
    this.mood = 'cruise';                       // cruise | curious | flee | hooked
    this.turnTimer = rng.range(2, 7);
    this.homeDepth = depthT;
    this.alpha = 1;
  }

  get lengthPx() {
    return (34 + this.sp.len[1] * 0.55) * this.size;
  }

  update(dt, rng, lure, bounds) {
    this.phase += dt * (this.mood === 'hooked' ? 14 : 5 + this.speed * 0.12);
    if (this.mood === 'hooked') return; // game.js drives a hooked fish

    this.turnTimer -= dt;
    if (this.turnTimer <= 0) {
      this.turnTimer = rng.range(2.5, 8);
      if (rng.chance(0.45)) this.dir *= -1;
      this.homeDepth = clamp(this.homeDepth + rng.range(-0.12, 0.12), 0.05, 0.96);
    }

    let targetSpeed = this.speed;
    if (lure && lure.inWater) {
      const dx = lure.x - this.x;
      const dy = lure.y - this.y;
      const d = Math.hypot(dx, dy);
      const smell = lure.attraction * (this.sp.favourite === lure.baitId ? 1.7 : 1);
      if (d < 190 * smell && Math.abs(dy) < 120) {
        this.mood = 'curious';
        this.dir = dx >= 0 ? 1 : -1;
        targetSpeed = this.speed * (d > 46 ? 1.9 : 0.45);
        this.y = lerp(this.y, lure.y + Math.sin(this.phase * 0.7) * 10, dt * 1.6);
      } else if (this.mood === 'curious') {
        this.mood = 'cruise';
      }
    } else if (this.mood === 'curious') {
      this.mood = 'cruise';
    }

    if (this.mood === 'flee') {
      targetSpeed = this.speed * 4.2;
      this.fleeTimer -= dt;
      if (this.fleeTimer <= 0) this.mood = 'cruise';
    }

    this.x += this.dir * targetSpeed * dt;
    if (this.mood !== 'curious') {
      this.y = lerp(this.y, depthToY(this.homeDepth) + Math.sin(this.phase * 0.55) * 7, dt * 0.8);
    }
    if (this.x < bounds.min) { this.x = bounds.min; this.dir = 1; }
    if (this.x > bounds.max) { this.x = bounds.max; this.dir = -1; }
    this.y = clamp(this.y, SURFACE_Y + 26, LAKE_BED_Y - 16);
    this.depthT = (this.y - SURFACE_Y) / (LAKE_BED_Y - SURFACE_Y);
  }

  startle(fromX) {
    if (this.mood === 'hooked') return;
    this.mood = 'flee';
    this.fleeTimer = 0.9;
    this.dir = this.x >= fromX ? 1 : -1;
  }
}

export function depthToY(t) {
  return SURFACE_Y + 30 + t * (LAKE_BED_Y - SURFACE_Y - 56);
}

// ---- painting ----------------------------------------------------------

function bodyPath(ctx, len, h, shape) {
  const nose = len * 0.5;
  const tail = -len * 0.38;
  ctx.beginPath();
  if (shape === 'pike') {
    ctx.moveTo(nose, 0);
    ctx.quadraticCurveTo(len * 0.22, -h * 0.42, tail, -h * 0.16);
    ctx.quadraticCurveTo(len * 0.1, h * 0.34, nose - len * 0.1, h * 0.14);
    ctx.quadraticCurveTo(nose - len * 0.04, h * 0.05, nose, 0);
  } else if (shape === 'round' || shape === 'carp' || shape === 'bramble') {
    ctx.moveTo(nose, 0);
    ctx.bezierCurveTo(len * 0.3, -h * 0.72, -len * 0.18, -h * 0.66, tail, -h * 0.1);
    ctx.bezierCurveTo(-len * 0.1, h * 0.62, len * 0.32, h * 0.6, nose, 0);
  } else {
    ctx.moveTo(nose, 0);
    ctx.bezierCurveTo(len * 0.28, -h * 0.52, -len * 0.16, -h * 0.46, tail, -h * 0.08);
    ctx.bezierCurveTo(-len * 0.08, h * 0.46, len * 0.3, h * 0.44, nose, 0);
  }
  ctx.closePath();
}

function tailFin(ctx, len, h, sp, wag) {
  const x = -len * 0.36;
  const sway = Math.sin(wag) * h * 0.34;
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.quadraticCurveTo(x - len * 0.2, -h * 0.62 + sway, x - len * 0.3, -h * 0.72 + sway);
  ctx.quadraticCurveTo(x - len * 0.17, sway * 0.6, x - len * 0.3, h * 0.72 + sway);
  ctx.quadraticCurveTo(x - len * 0.2, h * 0.62 + sway, x, 0);
  ctx.fill();
}

function markings(ctx, len, h, sp, speciesId) {
  ctx.save();
  bodyPath(ctx, len, h, sp.shape);
  ctx.clip();
  // pale belly
  ctx.fillStyle = sp.belly;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.ellipse(len * 0.02, h * 0.42, len * 0.46, h * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (speciesId === 'sunperch' || speciesId === 'minnow') {
    ctx.fillStyle = sp.stripe;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 5; i++) {
      const x = len * 0.3 - i * len * 0.15;
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.035, h * 0.52, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (speciesId === 'trout' || speciesId === 'pike') {
    ctx.fillStyle = sp.stripe;
    ctx.globalAlpha = 0.7;
    const spots = [[0.3, -0.18], [0.14, 0.05], [0.0, -0.24], [-0.14, 0.02], [-0.26, -0.14], [0.22, 0.2], [-0.05, 0.22]];
    for (const [fx, fy] of spots) {
      ctx.beginPath();
      ctx.arc(len * fx, h * fy, Math.max(2, h * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (speciesId === 'koi') {
    ctx.fillStyle = sp.stripe;
    const patches = [[0.26, -0.2, 0.16], [0.02, 0.12, 0.2], [-0.24, -0.12, 0.14]];
    for (const [fx, fy, r] of patches) {
      ctx.beginPath();
      ctx.ellipse(len * fx, h * fy, len * r, h * r * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (speciesId === 'carp' || speciesId === 'bramble') {
    ctx.strokeStyle = sp.stripe;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1.4;
    for (let row = -2; row <= 2; row++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(len * (0.32 - i * 0.13), h * row * 0.2, h * 0.17, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }
  } else if (speciesId === 'mudcat') {
    ctx.fillStyle = sp.stripe;
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(len * (0.2 - i * 0.17), (i % 2 ? -1 : 1) * h * 0.14, len * 0.09, h * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawFish(ctx, speciesId, len, phase, opts = {}) {
  const sp = SPECIES[speciesId];
  const h = len * (sp.shape === 'round' ? 0.52 : sp.shape === 'eel' ? 0.17 : 0.34);
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.flip) ctx.scale(-1, 1);
  if (opts.tilt) ctx.rotate(opts.tilt);

  if (sp.shape === 'eel') {
    // A ribbon body: thick stroked sine curve, head at +x.
    ctx.strokeStyle = sp.body;
    ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.lineWidth = h * (pass === 0 ? 1.15 : 0.8);
      ctx.strokeStyle = pass === 0 ? sp.fin : sp.body;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const t = i / 24;
        const x = len * 0.5 - t * len;
        const y = Math.sin(phase - t * 5.2) * h * 0.85 * t;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.fillStyle = sp.belly;
    ctx.beginPath();
    ctx.arc(len * 0.44, -h * 0.12, h * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    tailFin(ctx, len, h, sp, phase);
    // dorsal fin
    ctx.fillStyle = sp.fin;
    ctx.beginPath();
    const dorsalH = sp.shape === 'round' ? h * 0.5 : h * 0.34;
    ctx.moveTo(len * 0.16, -h * 0.36);
    ctx.quadraticCurveTo(-len * 0.02, -h * 0.36 - dorsalH, -len * 0.24, -h * 0.3);
    ctx.quadraticCurveTo(-len * 0.04, -h * 0.22, len * 0.16, -h * 0.36);
    ctx.fill();
    // body
    const grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.6);
    grad.addColorStop(0, sp.body);
    grad.addColorStop(1, sp.belly);
    ctx.fillStyle = grad;
    bodyPath(ctx, len, h, sp.shape);
    ctx.fill();
    markings(ctx, len, h, sp, speciesId);
    // pectoral fin, paddling
    ctx.fillStyle = sp.fin;
    ctx.globalAlpha *= 0.9;
    ctx.save();
    ctx.translate(len * 0.14, h * 0.18);
    ctx.rotate(0.7 + Math.sin(phase * 1.4) * 0.35);
    ctx.beginPath();
    ctx.ellipse(0, h * 0.22, len * 0.05, h * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // gill curve
    ctx.strokeStyle = sp.stripe;
    ctx.globalAlpha *= 0.55;
    ctx.lineWidth = Math.max(1.2, h * 0.045);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, h * 0.34, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.globalAlpha = opts.alpha !== undefined ? opts.alpha : 1;
  }

  if (sp.shape === 'catfish') {
    ctx.strokeStyle = sp.belly;
    ctx.lineWidth = Math.max(1.2, h * 0.05);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, s * h * 0.08);
      ctx.quadraticCurveTo(len * 0.62, s * h * 0.3, len * 0.72, s * h * 0.16 + Math.sin(phase + s) * 2);
      ctx.stroke();
    }
  }
  if (sp.shape === 'bramble') {
    // Moss and twig spikes along the old one's back.
    ctx.fillStyle = '#5d7346';
    for (let i = 0; i < 7; i++) {
      const x = len * (0.3 - i * 0.1);
      const y = -h * (0.44 - Math.abs(i - 3) * 0.045);
      ctx.beginPath();
      ctx.moveTo(x - len * 0.035, y + h * 0.1);
      ctx.lineTo(x, y - h * (0.22 + (i % 3) * 0.07));
      ctx.lineTo(x + len * 0.035, y + h * 0.1);
      ctx.fill();
    }
  }
  // eye
  const eyeX = sp.shape === 'eel' ? len * 0.42 : len * 0.36;
  const eyeY = -h * 0.14;
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, Math.max(2.2, h * 0.1), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1712';
  ctx.beginPath();
  ctx.arc(eyeX + h * 0.03, eyeY, Math.max(1.3, h * 0.058), 0, Math.PI * 2);
  ctx.fill();
  // mouth: open when hooked or curious
  ctx.strokeStyle = 'rgba(28,20,14,0.75)';
  ctx.lineWidth = Math.max(1.2, h * 0.04);
  ctx.beginPath();
  if (opts.mouthOpen) {
    ctx.ellipse(len * 0.485, h * 0.05, len * 0.028, h * 0.13, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.arc(len * 0.44, h * 0.02, len * 0.045, -0.5, 0.9);
    ctx.stroke();
  }
  ctx.restore();
}
