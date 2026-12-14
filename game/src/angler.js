// The angler on the dock, the rod that bends under a fish, and the line
// that tells the story: slack curve when waiting, straight and singing
// when the tension is on. Also paints the three lures at the line's end.

import { DOCK, SURFACE_Y } from './config.js';
import { clamp, lerp } from './random.js';

// Rod geometry: butt in the hands, tip up and out over the water.
// bend 0..1 pulls the tip toward the fish; castSwing animates a cast.
export function rodTip(bend, castSwing = 0) {
  const hand = { x: DOCK.x + 34, y: DOCK.y - 58 };
  const rest = { x: DOCK.x + 196, y: DOCK.y - 168 };
  const swing = Math.sin(castSwing * Math.PI) * -46;
  return {
    hand,
    tip: {
      x: rest.x - bend * 58 + swing * 0.4,
      y: rest.y + bend * 74 + swing,
    },
  };
}

export function drawAngler(ctx, state) {
  const { bend, castSwing, reeling, time, hour } = state;
  const x = DOCK.x;
  const feetY = SURFACE_Y - 22;
  const bob = Math.sin(time * 1.7) * 1.6;
  const lean = bend * 9 + (reeling ? Math.sin(time * 9) * 1.6 : 0);
  const hip = { x: x + lean * 0.4, y: feetY - 52 + bob };
  const shoulder = { x: x + 6 + lean, y: feetY - 96 + bob };
  const head = { x: shoulder.x + 3, y: shoulder.y - 24 };

  ctx.lineCap = 'round';
  // Legs in waders, boots on the planks.
  ctx.strokeStyle = '#3d4a3a';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(x - 12, feetY - 24);
  ctx.lineTo(x - 14, feetY - 3);
  ctx.moveTo(hip.x + 4, hip.y);
  ctx.lineTo(x + 22, feetY - 26);
  ctx.lineTo(x + 30, feetY - 3);
  ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(x - 24, feetY - 7, 24, 7);
  ctx.fillRect(x + 20, feetY - 7, 26, 7);

  // Coat: a warm rust jacket with a cream scarf.
  ctx.fillStyle = '#b3542e';
  ctx.beginPath();
  ctx.moveTo(hip.x - 17, hip.y + 8);
  ctx.quadraticCurveTo(shoulder.x - 19, shoulder.y + 8, shoulder.x - 12, shoulder.y - 8);
  ctx.quadraticCurveTo(shoulder.x + 16, shoulder.y - 12, shoulder.x + 18, shoulder.y + 6);
  ctx.quadraticCurveTo(hip.x + 20, hip.y + 4, hip.x + 16, hip.y + 10);
  ctx.quadraticCurveTo(hip.x, hip.y + 16, hip.x - 17, hip.y + 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,225,190,0.25)';
  ctx.beginPath();
  ctx.ellipse(shoulder.x + 6, shoulder.y + 16, 9, 26, 0.12, 0, Math.PI * 2);
  ctx.fill();
  // Scarf tails fluttering.
  ctx.strokeStyle = '#e8d9b0';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(shoulder.x - 4, shoulder.y - 4);
  ctx.quadraticCurveTo(shoulder.x - 26, shoulder.y + 6 + Math.sin(time * 3.1) * 3,
    shoulder.x - 34, shoulder.y + 22 + Math.sin(time * 3.1 + 1) * 4);
  ctx.stroke();

  // Head, hair bun, and the wide hat that is this angler's silhouette.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(head.x, head.y, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.arc(head.x - 11, head.y - 9, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(head.x + 2, head.y - 10, 27, 7.5, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(head.x, head.y - 15, 15, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a5c1d';
  ctx.fillRect(head.x - 15, head.y - 15, 30, 4.5);
  // Eye toward the water.
  ctx.fillStyle = '#2c2118';
  ctx.beginPath();
  ctx.arc(head.x + 9, head.y + 1, 2, 0, Math.PI * 2);
  ctx.fill();

  // Arms to the rod handle; the reel hand cranks when reeling.
  const { hand, tip } = rodTip(bend, castSwing);
  ctx.strokeStyle = '#a34a28';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulder.x + 8, shoulder.y + 4);
  ctx.quadraticCurveTo(shoulder.x + 30, shoulder.y + 22, hand.x, hand.y);
  ctx.stroke();
  const crank = reeling ? time * 11 : 0.6;
  const reelHand = { x: hand.x - 12 + Math.cos(crank) * 8, y: hand.y + 13 + Math.sin(crank) * 8 };
  ctx.beginPath();
  ctx.moveTo(shoulder.x + 2, shoulder.y + 10);
  ctx.quadraticCurveTo(shoulder.x + 16, shoulder.y + 36, reelHand.x, reelHand.y);
  ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(hand.x, hand.y, 6.5, 0, Math.PI * 2);
  ctx.arc(reelHand.x, reelHand.y, 6, 0, Math.PI * 2);
  ctx.fill();

  // The rod: two tapering segments through a bend control point.
  const mid = {
    x: lerp(hand.x, tip.x, 0.55) + bend * 16,
    y: lerp(hand.y, tip.y, 0.55) - 12 + bend * 26,
  };
  ctx.strokeStyle = '#5d422a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hand.x - 26, hand.y + 16);
  ctx.lineTo(hand.x, hand.y);
  ctx.stroke();
  ctx.strokeStyle = '#7a5a38';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(hand.x, hand.y);
  ctx.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(lerp(hand.x, tip.x, 0.62), lerp(hand.y, tip.y, 0.62) + bend * 8);
  ctx.quadraticCurveTo(mid.x + 30, mid.y + 14, tip.x, tip.y);
  ctx.stroke();
  // Reel: a little brass drum under the handle.
  ctx.fillStyle = '#c9a441';
  ctx.beginPath();
  ctx.arc(hand.x - 12, hand.y + 13, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6a24';
  ctx.beginPath();
  ctx.arc(hand.x - 12, hand.y + 13, 4.5, 0, Math.PI * 2);
  ctx.fill();
  if (hour >= 18.4) {
    // Lantern light kisses the angler's shoulder after dark.
    const g = ctx.createRadialGradient(head.x, head.y, 4, head.x, head.y, 90);
    g.addColorStop(0, 'rgba(255,205,120,0.22)');
    g.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(head.x - 95, head.y - 95, 190, 190);
  }
  return tip;
}

// The line from rod tip to lure (or to the hooked fish's mouth).
// tension 0..1 straightens the catenary and whitens the line.
export function drawLine(ctx, tip, end, tension, time) {
  const sag = lerp(64, 4, clamp(tension, 0, 1));
  const midX = (tip.x + end.x) / 2;
  const midY = Math.max(tip.y, end.y) + sag * 0.4 + Math.abs(end.x - tip.x) * 0.04;
  const strain = clamp((tension - 0.72) / 0.28, 0, 1);
  ctx.strokeStyle = strain > 0
    ? `rgba(255,${Math.round(lerp(246, 120, strain))},${Math.round(lerp(230, 90, strain))},0.95)`
    : 'rgba(248,244,230,0.88)';
  ctx.lineWidth = 1.6 + strain * 0.7;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (tension > 0.55) {
    // A taut line vibrates.
    const vib = Math.sin(time * 46) * strain * 2.2;
    ctx.quadraticCurveTo(midX, midY + vib, end.x, end.y);
  } else {
    ctx.quadraticCurveTo(midX, midY, end.x, end.y);
  }
  ctx.stroke();
}

// The business end: worm on a hook, copper spinner, or glow jig.
export function drawLure(ctx, lure, time) {
  const { x, y, baitId } = lure;
  ctx.save();
  ctx.translate(x, y);
  if (baitId === 'worm') {
    ctx.strokeStyle = '#d9d9d9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(0, 3);
    ctx.arc(3.5, 3, 3.5, Math.PI, Math.PI * 0.15, true);
    ctx.stroke();
    ctx.strokeStyle = '#c97e8a';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const wx = Math.sin(t * 5 + time * 4) * 3.4;
      const wy = -4 + t * 15;
      if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
    }
    ctx.stroke();
  } else if (baitId === 'spinner') {
    const spin = Math.sin(time * 16) * 0.9;
    ctx.fillStyle = '#e8a33d';
    ctx.save();
    ctx.rotate(spin);
    ctx.beginPath();
    ctx.ellipse(0, 2, 5.5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    ctx.beginPath();
    ctx.ellipse(-1.6, -2, 2, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(0, -9, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d9d9d9';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(-4, 19);
    ctx.moveTo(0, 12);
    ctx.lineTo(4, 19);
    ctx.stroke();
  } else {
    // Glow jig: a chartreuse head with a halo that grows at dusk.
    const halo = ctx.createRadialGradient(0, 2, 1, 0, 2, 30);
    halo.addColorStop(0, 'rgba(190,255,140,0.75)');
    halo.addColorStop(1, 'rgba(140,255,120,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-32, -30, 64, 64);
    ctx.fillStyle = '#b7e356';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 8.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(215,255,170,0.9)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 2.4, 7);
      ctx.quadraticCurveTo(i * 3.4 + Math.sin(time * 5 + i) * 2, 15, i * 4.2, 22);
      ctx.stroke();
    }
    ctx.fillStyle = '#20301c';
    ctx.beginPath();
    ctx.arc(2.6, -3.4, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// The red-and-white bobber that rides the surface above a waiting lure.
export function drawBobber(ctx, x, dip, time) {
  const y = SURFACE_Y + Math.sin(time * 2.2 + x * 0.01) * 2 + dip * 9;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 1.8) * 0.14 + dip * 0.5);
  ctx.fillStyle = '#f4ede0';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#d64533';
  ctx.beginPath();
  ctx.arc(0, 0, 8, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-1.4, -17, 2.8, 10);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, -18, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return y;
}
