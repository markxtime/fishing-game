// Duskwater's boot and painter: wires input to the game, then draws
// each frame back to front — sky, hills, water, the cruising fish, the
// dock and angler, the line and lure, and finally the reading layer.

import { VIEW, SURFACE_Y } from './config.js';
import { Game } from './game.js';
import { Input } from './input.js';
import { drawAngler, drawLine, drawLure, drawBobber, rodTip } from './angler.js';
import { drawFish } from './fish.js';
import {
  drawTopBar, drawSidePanel, drawToast, drawAimGuide, drawBiteCue,
  drawFightMeters, drawCaughtCard, drawTitle, drawShop, drawLog,
  drawHelp, drawPause, drawDayEnd,
} from './hud.js';
import { applyShot } from './shots.js';
import { clamp } from './random.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261214;
const game = new Game(seed);
const input = new Input(canvas);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

// Exposed for local play-testing and screenshot staging.
window.duskwater = game;

function drawCruisingFish() {
  for (const f of game.fish) {
    if (f.mood === 'hooked') continue;
    // Deeper fish fade into the blue; curious ones brighten.
    const depthFade = clamp(1.06 - f.depthT * 0.42, 0.55, 1);
    ctx.save();
    ctx.translate(f.x, f.y);
    drawFish(ctx, f.speciesId, f.lengthPx, f.phase, {
      flip: f.dir < 0,
      alpha: depthFade,
      mouthOpen: f.mood === 'curious',
    });
    ctx.restore();
  }
}

function drawHookedFish() {
  const h = game.hooked;
  if (!h) return;
  const len = h.fish.lengthPx * 1.25;
  ctx.save();
  ctx.translate(h.x, h.y);
  const tilt = h.jumpT > 0 ? -0.5 : Math.sin(game.time * 6) * 0.16;
  drawFish(ctx, h.speciesId, len, h.fish.phase, {
    flip: h.mode === 'run',
    tilt: h.mode === 'run' ? -tilt : tilt,
    mouthOpen: true,
  });
  ctx.restore();
  return { x: h.x + (h.mode === 'run' ? len * 0.48 : -len * 0.48), y: h.y - 4 };
}

function render() {
  const world = game.world;
  world.drawSky(ctx, game.hour);
  world.drawWater(ctx, game.hour, game.spot.id);
  drawCruisingFish();
  world.drawBed(ctx, game.hour);
  const mouth = drawHookedFish();
  world.drawDock(ctx);

  const bend = game.state === 'fight' && game.hooked
    ? clamp(game.hooked.tension, 0, 1)
    : game.state === 'charging' ? game.power * 0.35 : 0.06;
  const reeling = game.state === 'fight' &&
    (input.held.has('Space') || input.mouseDown);
  const tip = drawAngler(ctx, {
    bend, castSwing: game.castSwing, reeling,
    time: game.time, hour: game.hour,
  });

  // Line and lure, in whichever state they are.
  if (game.state === 'fight' && mouth) {
    drawLine(ctx, tip, mouth, game.hooked.tension, game.time);
  } else if (game.lure && (game.state === 'casting' || game.state === 'waiting')) {
    const tension = game.state === 'waiting' && game.bite && game.bite.phase === 'strike' ? 0.8 : 0.18;
    drawLine(ctx, tip, game.lure, tension, game.time);
    if (game.state === 'waiting') {
      const dip = game.bite ? game.bite.dip : 0;
      const bobY = drawBobber(ctx, game.lure.x, dip, game.time);
      ctx.strokeStyle = 'rgba(248,244,230,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(game.lure.x, bobY + 6);
      ctx.lineTo(game.lure.x, game.lure.y - 8);
      ctx.stroke();
    }
    drawLure(ctx, game.lure, game.time);
  } else if (game.state === 'aim' || game.state === 'charging' || game.state === 'title') {
    // Lure dangling from the rod tip, ready.
    const dangle = { x: tip.x + Math.sin(game.time * 2.1) * 5, y: tip.y + 30, baitId: game.baitId };
    drawLine(ctx, tip, dangle, 0.05, game.time);
    drawLure(ctx, dangle, game.time);
  }

  world.drawEffects(ctx, game.hour);
  drawAimGuide(ctx, game, rodTip(bend, game.castSwing).tip);
  drawBiteCue(ctx, game);

  if (game.state !== 'title') {
    drawTopBar(ctx, game);
    drawSidePanel(ctx, game);
  }
  drawFightMeters(ctx, game);
  drawCaughtCard(ctx, game);
  drawToast(ctx, game);

  if (game.state === 'title') drawTitle(ctx, game);
  else if (game.state === 'shop') drawShop(ctx, game);
  else if (game.state === 'log') drawLog(ctx, game);
  else if (game.state === 'help') drawHelp(ctx, game);
  else if (game.state === 'pause') drawPause(ctx, game);
  else if (game.state === 'dayend') drawDayEnd(ctx, game);

  // A soft vignette to seat the scene.
  const vig = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vig.addColorStop(0, 'rgba(10,8,24,0)');
  vig.addColorStop(1, 'rgba(10,8,24,0.32)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  void SURFACE_Y;
}

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  game.update(dt, input.snapshot());
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}
if (shot) {
  // Screenshot preset: render the staged moment exactly as arranged.
  game.time = 12.5;
  game.world.time = 12.5;
  render();
} else {
  requestAnimationFrame(frame);
}
