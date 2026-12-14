// Duskwater's rules: one golden day from 06:00 to 20:00. Aim and charge
// a cast, work the lure at the depth your quarry cruises, read the
// nibbles and strike on the true bite, then play the fish — reel when
// it rests, give line when it runs — until it is in the net or gone.
// Coins buy baits and rods in the shop; the log keeps the day's worth.

import {
  VIEW, SURFACE_Y, LAKE_BED_Y, DAY_SECONDS, DAY_START_HOUR, DAY_END_HOUR,
  SPOTS, BAITS, RODS, SPECIES, pickSpecies, rollWeight,
} from './config.js';
import { Fish, depthToY } from './fish.js';
import { World } from './world.js';
import { LakeAudio } from './audio.js';
import { clamp, lerp, makeRng } from './random.js';
import { rodTip } from './angler.js';

export const PLAY_STATES = ['aim', 'charging', 'casting', 'waiting', 'fight', 'caught'];

export class Game {
  constructor(seed = 20261214) {
    this.rng = makeRng(seed);
    this.world = new World(makeRng(seed ^ 0x9e3779b9));
    this.audio = new LakeAudio();
    this.time = 0;
    this.day = 1;
    this.coins = 30;
    this.ownedBaits = new Set(['worm']);
    this.ownedRods = new Set(['willow']);
    this.baitId = 'worm';
    this.rodIdx = 0;
    this.collection = {};       // speciesId -> {count, bestKg}
    this.resetDay();
    this.state = 'title';
    this.overlayReturn = 'aim';
    this.toast = null;
    this.shopCursor = 0;
  }

  resetDay() {
    this.hour = DAY_START_HOUR;
    this.spotIdx = 0;
    this.catches = [];
    this.escaped = 0;
    this.snapped = 0;
    this.casts = 0;
    this.score = 0;
    this.state = 'aim';
    this.power = 0;
    this.powerDir = 1;
    this.aimAngle = -0.72;      // radians above horizontal
    this.castSwing = 0;
    this.lure = null;
    this.hooked = null;
    this.bite = null;
    this.caughtCard = null;
    this.fish = [];
    this.spawnSchool();
    this.say('A new day on Duskwater. Hold to charge your cast.', 4);
  }

  get spot() { return SPOTS[this.spotIdx]; }
  get rod() { return RODS[this.rodIdx]; }
  get bait() { return BAITS.find((b) => b.id === this.baitId); }
  get dayT() { return clamp((this.hour - DAY_START_HOUR) / (DAY_END_HOUR - DAY_START_HOUR), 0, 1); }

  say(text, seconds = 2.6) {
    this.toast = { text, until: this.time + seconds };
  }

  spawnSchool() {
    this.fish = [];
    const [lo, hi] = this.spot.depth;
    for (let i = 0; i < 8; i++) {
      const speciesId = pickSpecies(this.rng, this.spot, this.baitId, this.hour);
      const depth = clamp(SPECIES[speciesId].depth + this.rng.range(-0.14, 0.14), lo, hi);
      this.fish.push(new Fish(this.rng, speciesId, this.rng.range(330, 980), depth));
    }
  }

  // ---- input routing ---------------------------------------------------
  update(dt, input) {
    this.time += dt;
    this.world.update(dt, this.hour);
    this.audio.updatePad(dt, this.hour);
    if (input.anyPressed) this.audio.ensure();
    if (input.pressed.has('KeyM')) {
      const muted = this.audio.toggleMute();
      this.say(muted ? 'Sound off.' : 'Sound on.', 1.4);
    }

    switch (this.state) {
      case 'title': this.updateTitle(dt, input); break;
      case 'shop': this.updateShop(input); break;
      case 'log': case 'help': case 'pause': this.updateOverlay(input); break;
      case 'dayend': this.updateDayEnd(input); break;
      default: this.updatePlay(dt, input);
    }
    if (this.castSwing > 0) this.castSwing = Math.max(0, this.castSwing - dt * 2.4);
  }

  updateTitle(dt, input) {
    if (input.pressed.has('Enter') || input.pressed.has('Space') || input.mousePressed) {
      this.audio.ensure();
      this.state = 'aim';
      this.say('Hold mouse or Space to charge — release to cast.', 3.6);
    }
    this.swimFish(dt, null);
  }

  updateOverlay(input) {
    if (input.pressed.has('Escape') || input.pressed.has('Enter') ||
        input.pressed.has('KeyP') || input.pressed.has('KeyL') || input.pressed.has('KeyH')) {
      this.state = this.overlayReturn;
    }
  }

  updateDayEnd(input) {
    if (input.pressed.has('Enter') || input.pressed.has('Space') || input.mousePressed) {
      this.day++;
      this.resetDay();
      this.say(`Day ${this.day}. The lake keeps your gear and your log.`, 3.6);
    }
  }

  openOverlay(name) {
    this.overlayReturn = PLAY_STATES.includes(this.state) ? this.state : 'aim';
    this.state = name;
  }

  // ---- the day ----------------------------------------------------------
  updatePlay(dt, input) {
    // Clock: one day in DAY_SECONDS, paused while a card is read.
    if (this.state !== 'caught') {
      this.hour += dt * (DAY_END_HOUR - DAY_START_HOUR) / DAY_SECONDS;
      if (this.hour >= DAY_END_HOUR) {
        this.hour = DAY_END_HOUR;
        this.state = 'dayend';
        this.audio.dayEnd();
        return;
      }
    }
    if (input.pressed.has('KeyP') || input.pressed.has('Escape')) return this.openOverlay('pause');
    if (input.pressed.has('KeyH')) return this.openOverlay('help');
    if (input.pressed.has('KeyL')) return this.openOverlay('log');
    if (input.pressed.has('KeyB') && (this.state === 'aim' || this.state === 'caught')) {
      this.shopCursor = 0;
      return this.openOverlay('shop');
    }

    if (this.state === 'aim') this.updateAim(dt, input);
    else if (this.state === 'charging') this.updateCharging(dt, input);
    else if (this.state === 'casting') this.updateCasting(dt);
    else if (this.state === 'waiting') this.updateWaiting(dt, input);
    else if (this.state === 'fight') this.updateFight(dt, input);
    else if (this.state === 'caught') this.updateCaught(dt, input);

    const lureForFish = this.lure && this.lure.inWater && this.state === 'waiting'
      ? { ...this.lure, attraction: this.lureAttraction() }
      : null;
    this.swimFish(dt, lureForFish);
  }

  swimFish(dt, lure) {
    for (const f of this.fish) f.update(dt, this.rng, lure, { min: 270, max: 1010 });
  }

  lureAttraction() {
    let a = 1;
    if (this.baitId === 'spinner') a = 1.25;
    if (this.baitId === 'glowjig') a = this.hour >= 17.5 ? 1.7 : 1.1;
    if (this.lure && this.lure.jiggle > 0) a *= 1.5;
    return a;
  }

  updateAim(dt, input) {
    // Spot tabs and bait cycling only make sense with the lure in hand.
    for (let i = 0; i < SPOTS.length; i++) {
      if (input.pressed.has(`Digit${i + 1}`) && i !== this.spotIdx) this.changeSpot(i);
    }
    if (input.pressed.has('KeyQ')) this.cycleBait(-1);
    if (input.pressed.has('KeyE')) this.cycleBait(1);
    if (input.mouse.y < SURFACE_Y) {
      const tip = rodTip(0).tip;
      const ang = Math.atan2(tip.y - input.mouse.y, Math.max(60, input.mouse.x - tip.x));
      this.aimAngle = clamp(ang, 0.18, 1.25);
    }
    if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) this.aimAngle = clamp(this.aimAngle + 0.05, 0.18, 1.25);
    if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) this.aimAngle = clamp(this.aimAngle - 0.05, 0.18, 1.25);
    if (input.mousePressed || input.pressed.has('Space')) {
      // Clicks on the right-hand panel are buttons, not casts.
      if (input.mousePressed && input.mouse.x > 1032) {
        this.panelClick(input.mouse);
        return;
      }
      this.state = 'charging';
      this.power = 0.08;
      this.powerDir = 1;
    }
  }

  panelClick(mouse) {
    // Rows in the side panel: spot names, baits, shop/log buttons.
    // Geometry mirrors hud.js PANEL layout.
    const rows = [
      ['spot', 0, 196], ['spot', 1, 224], ['spot', 2, 252],
      ['bait', 'worm', 330], ['bait', 'spinner', 358], ['bait', 'glowjig', 386],
      ['shop', null, 648], ['log', null, 648],
    ];
    for (const [kind, value, y] of rows) {
      if (Math.abs(mouse.y - y) > 14) continue;
      if (kind === 'spot') this.changeSpot(value);
      else if (kind === 'bait') this.chooseBait(value);
      else if (kind === 'shop' && mouse.x < 1148) { this.shopCursor = 0; this.openOverlay('shop'); }
      else if (kind === 'log' && mouse.x >= 1148) this.openOverlay('log');
      return;
    }
  }

  changeSpot(i) {
    if (i === this.spotIdx) return;
    this.spotIdx = i;
    this.spawnSchool();
    this.say(`${this.spot.name} — ${this.spot.blurb}`, 3.4);
    this.audio.splash(false);
  }

  cycleBait(dir) {
    const owned = BAITS.filter((b) => this.ownedBaits.has(b.id));
    const idx = owned.findIndex((b) => b.id === this.baitId);
    const next = owned[(idx + dir + owned.length) % owned.length];
    this.baitId = next.id;
    this.say(`Bait: ${next.name}. ${next.blurb}`, 2.4);
  }

  chooseBait(id) {
    if (!this.ownedBaits.has(id)) {
      const bait = BAITS.find((b) => b.id === id);
      this.say(`${bait.name} is in the shop (B) for ${bait.price} coins.`, 2.6);
      this.audio.denied();
      return;
    }
    this.baitId = id;
    this.say(`Bait: ${this.bait.name}.`, 1.8);
  }

  updateCharging(dt, input) {
    this.power += this.powerDir * dt * 1.15;
    if (this.power >= 1) { this.power = 1; this.powerDir = -1; }
    if (this.power <= 0.05) { this.power = 0.05; this.powerDir = 1; }
    const released = input.mouseReleased || input.released.has('Space');
    if (released) this.cast();
    if (input.pressed.has('Escape')) this.state = 'aim';
  }

  cast() {
    const tip = rodTip(0).tip;
    const speed = (300 + this.power * 505) * this.rod.power;
    this.lure = {
      x: tip.x, y: tip.y,
      vx: Math.cos(this.aimAngle) * speed,
      vy: -Math.sin(this.aimAngle) * speed,
      inWater: false, baitId: this.baitId, jiggle: 0, sinkT: 0,
    };
    this.casts++;
    this.castSwing = 1;
    this.state = 'casting';
    this.audio.castWhoosh();
  }

  updateCasting(dt) {
    const lure = this.lure;
    lure.vy += 640 * dt;
    lure.x += lure.vx * dt;
    lure.y += lure.vy * dt;
    if (lure.y >= SURFACE_Y + 4 && lure.vy > 0) {
      lure.y = SURFACE_Y + 10;
      lure.inWater = true;
      lure.castX = clamp(lure.x, 300, 1005);
      lure.x = lure.castX;
      this.state = 'waiting';
      this.world.splash(lure.x, 0.8 + this.power * 0.7);
      this.audio.splash(false);
      for (const f of this.fish) {
        if (Math.abs(f.x - lure.x) < 90) f.startle(lure.x);
      }
      this.scheduleBite();
      const far = lure.x > 760;
      this.say(far ? 'A long cast, out over the deep water.' : 'The lure settles. Work it with W/S, jiggle with A/D.', 2.8);
    }
  }

  scheduleBite() {
    const pace = this.spot.bitePace * this.lureAttraction();
    const duskBonus = this.hour >= 17.5 ? 1.35 : 1;
    this.bite = {
      phase: 'wait',
      timer: this.rng.range(2.6, 6.4) / (pace * duskBonus),
      speciesId: null, nibbles: 0, dip: 0,
    };
  }

  updateWaiting(dt, input) {
    const lure = this.lure;
    // Depth control and jiggle: the reading part of the game.
    const sink = (input.held.has('KeyS') || input.held.has('ArrowDown')) ? 1 : 0;
    const rise = (input.held.has('KeyW') || input.held.has('ArrowUp')) ? 1 : 0;
    lure.y = clamp(lure.y + (sink - rise) * 95 * dt + 14 * dt, SURFACE_Y + 16, LAKE_BED_Y - 22);
    lure.jiggle = Math.max(0, lure.jiggle - dt);
    if (input.pressed.has('KeyA') || input.pressed.has('KeyD') ||
        input.pressed.has('ArrowLeft') || input.pressed.has('ArrowRight')) {
      lure.jiggle = 1.6;
      lure.y = clamp(lure.y - 16, SURFACE_Y + 16, LAKE_BED_Y - 22);
      this.world.ripple(lure.x, 22);
    }
    if (input.pressed.has('KeyR')) {
      this.lure = null;
      this.bite = null;
      this.state = 'aim';
      this.say('Reeled in. Cast again when ready.', 1.8);
      return;
    }

    const bite = this.bite;
    bite.dip = Math.max(0, bite.dip - dt * 2.2);
    const strikePressed = input.pressed.has('Space') || input.mousePressed;

    if (bite.phase === 'wait') {
      bite.timer -= dt;
      if (bite.timer <= 0) {
        bite.speciesId = pickSpecies(this.rng, this.spot, this.baitId, this.hour);
        bite.phase = 'nibble';
        bite.timer = this.rng.range(0.9, 1.7);
        bite.nibbles = 0;
        bite.nibbleAt = 0.25;
      }
      if (strikePressed) this.say('Nothing yet — wait for the bobber to go under.', 1.6);
    } else if (bite.phase === 'nibble') {
      bite.timer -= dt;
      bite.nibbleAt -= dt;
      if (bite.nibbleAt <= 0) {
        bite.nibbleAt = this.rng.range(0.32, 0.6);
        bite.nibbles++;
        bite.dip = 0.45;
        this.world.ripple(lure.x, 18);
        this.audio.nibble();
        this.summonFish(bite.speciesId, lure);
      }
      if (strikePressed) {
        // Struck at a nibble: the fish bolts, the spot goes quiet.
        this.say('Too soon! It felt the hook and bolted.', 2.4);
        this.audio.escape();
        this.world.splash(lure.x, 0.7);
        for (const f of this.fish) if (Math.abs(f.x - lure.x) < 160) f.startle(lure.x);
        this.scheduleBite();
        this.bite.timer += 2.2;
        return;
      }
      if (bite.timer <= 0) {
        bite.phase = 'strike';
        bite.timer = 0.62;
        bite.dip = 1;
        this.world.splash(lure.x, 0.9);
        this.audio.strike();
        this.say('NOW — strike!', 0.9);
      }
    } else if (bite.phase === 'strike') {
      bite.timer -= dt;
      bite.dip = 1;
      if (strikePressed) return this.hookFish(bite.speciesId);
      if (bite.timer <= 0) {
        this.say('It took the bait and left you the story.', 2.6);
        this.audio.escape();
        this.scheduleBite();
        this.bite.timer += 1.4;
      }
    }
  }

  // Bring a fish of the biting species to the lure so the player sees
  // what is mouthing the bait before the strike.
  summonFish(speciesId, lure) {
    let fish = this.fish.find((f) => f.speciesId === speciesId && f.mood !== 'hooked');
    if (!fish) {
      fish = new Fish(this.rng, speciesId, clamp(lure.x + this.rng.range(-160, 160), 300, 990), 0.4);
      this.fish.push(fish);
      if (this.fish.length > 11) this.fish.splice(0, this.fish.length - 11);
    }
    fish.mood = 'curious';
    this.bite.fish = fish;
  }

  hookFish(speciesId) {
    const sp = SPECIES[speciesId];
    const rolled = rollWeight(this.rng, speciesId);
    let fish = this.bite && this.bite.fish;
    if (!fish || fish.speciesId !== speciesId) {
      fish = new Fish(this.rng, speciesId, this.lure.x, 0.5);
      this.fish.push(fish);
    }
    fish.mood = 'hooked';
    fish.size = 0.75 + rolled.sizeT * 0.85;
    const dist = clamp(this.lure.x - 250, 90, 720);
    this.hooked = {
      fish, speciesId, ...rolled,
      dist, maxDist: dist + 130,
      tension: 0.45, slackTimer: 0, strainTimer: 0,
      stamina: 0.55 + sp.fight * 0.55 + rolled.sizeT * 0.5,
      maxStamina: 0.55 + sp.fight * 0.55 + rolled.sizeT * 0.5,
      mode: 'calm', modeTimer: this.rng.range(1.2, 2.4),
      jumpT: 0, reelClickT: 0, x: this.lure.x, y: this.lure.y,
    };
    this.bite = null;
    this.state = 'fight';
    this.world.splash(this.lure.x, 1.3);
    this.audio.splash(true);
    const hint = sp.fight >= 1.4 ? 'A heavy one — let it run, reel when it rests!'
      : sp.fight >= 0.9 ? 'Hold to reel. Ease off when it runs!'
      : 'Hold mouse or Space to reel it in.';
    this.say(`Hooked! ${hint}`, 3);
  }

  updateFight(dt, input) {
    const h = this.hooked;
    const sp = SPECIES[h.speciesId];
    const reeling = input.held.has('Space') || input.mouseDown;

    h.modeTimer -= dt;
    if (h.modeTimer <= 0) {
      if (h.mode === 'calm') {
        h.mode = this.rng.chance(sp.runs + 0.25) ? 'run' : 'thrash';
        h.modeTimer = h.mode === 'run' ? this.rng.range(0.9, 1.7) : this.rng.range(0.7, 1.2);
        if (h.mode === 'run') {
          this.say('It runs — give line!', 1.1);
          this.world.splash(h.x, 1);
          this.audio.splash(false);
        }
      } else {
        h.mode = 'calm';
        h.modeTimer = this.rng.range(1.1, 2.6) * (1.25 - sp.runs * 0.5);
      }
    }

    const rodLine = this.rod.line;
    if (reeling) {
      const gain = (h.mode === 'run' ? 18 : 108) * (1.18 - sp.fight * 0.17);
      h.dist -= gain * dt;
      h.tension += dt * (h.mode === 'run' ? 0.85 : h.mode === 'thrash' ? 0.5 : 0.3) * sp.fight / rodLine;
      h.stamina -= dt * (h.mode === 'calm' ? 0.23 : 0.07);
      h.reelClickT -= dt;
      if (h.reelClickT <= 0) { h.reelClickT = 0.09; this.audio.reelClick(); }
    } else {
      h.tension -= dt * 0.85;
      h.dist += dt * (h.mode === 'run' ? 66 * sp.fight : 9);
      h.stamina += dt * 0.02;
    }
    if (h.mode === 'run' && !reeling) h.tension += dt * 0.22 * sp.fight / rodLine;
    h.tension = clamp(h.tension, 0, 1.15);
    h.dist = clamp(h.dist, 0, h.maxDist);
    h.stamina = clamp(h.stamina, 0, h.maxStamina);

    // Line strain and slack: the two ways to lose a fish.
    if (h.tension > 0.97) {
      h.strainTimer += dt;
      if (Math.random() < dt * 6) this.audio.lineStrain();
      if (h.strainTimer > 0.75) return this.loseFish('snap');
    } else {
      h.strainTimer = Math.max(0, h.strainTimer - dt * 2);
    }
    if (h.tension < 0.07) {
      h.slackTimer += dt;
      if (h.slackTimer > 2.4) return this.loseFish('slack');
    } else {
      h.slackTimer = 0;
    }

    // Fish position: distance out, depth by species, thrash and jumps.
    const depthY = depthToY(clamp(sp.depth + Math.sin(this.time * 0.8) * 0.08, 0.06, 0.95));
    h.x = 250 + h.dist;
    h.jumpT = Math.max(0, h.jumpT - dt);
    if (h.mode === 'thrash' && h.jumpT <= 0 && this.rng.chance(dt * 1.6)) {
      h.jumpT = 0.55;
      this.world.splash(h.x, 1.1);
      this.audio.splash(false);
    }
    const jumpArc = h.jumpT > 0 ? Math.sin((0.55 - h.jumpT) / 0.55 * Math.PI) * 74 : 0;
    const surfacePull = clamp(1 - h.dist / 420, 0, 1) * 0.55;
    h.y = lerp(depthY, SURFACE_Y + 34, surfacePull) - jumpArc +
      Math.sin(this.time * 7) * (h.mode === 'calm' ? 3 : 8);
    h.fish.x = h.x;
    h.fish.y = h.y;
    h.fish.phase += dt * (h.mode === 'run' ? 20 : 12);
    if (this.rng.chance(dt * 3)) this.world.ripple(h.x, 26);

    if (h.dist <= 4 || (h.stamina <= 0 && h.dist < 150)) this.landFish();
  }

  loseFish(how) {
    const name = SPECIES[this.hooked.speciesId].name;
    this.hooked.fish.mood = 'flee';
    this.hooked.fish.fleeTimer = 1.4;
    this.hooked = null;
    this.lure = null;
    this.state = 'aim';
    if (how === 'snap') {
      this.snapped++;
      this.audio.snap();
      this.say(`The line sang, then snapped — the ${name} keeps your lure.`, 3.2);
    } else {
      this.escaped++;
      this.audio.escape();
      this.say(`Too much slack: the ${name} shook the hook free.`, 3.2);
    }
    this.spawnSchool();
  }

  landFish() {
    const h = this.hooked;
    const sp = SPECIES[h.speciesId];
    const record = {
      speciesId: h.speciesId, kg: h.kg, len: h.len,
      coins: h.coins, trophy: h.trophy, hour: this.hour,
    };
    this.catches.push(record);
    this.coins += h.coins;
    this.score += h.coins + Math.round(h.kg * 10) + sp.rarity * 25;
    const col = this.collection[h.speciesId] || { count: 0, bestKg: 0 };
    col.count++;
    col.bestKg = Math.max(col.bestKg, h.kg);
    this.collection[h.speciesId] = col;
    this.caughtCard = { ...record, timer: 4.2, newSpecies: col.count === 1 };
    this.fish = this.fish.filter((f) => f !== h.fish);
    this.hooked = null;
    this.lure = null;
    this.state = 'caught';
    this.world.splash(268, 1.5);
    this.audio.catchFanfare(sp.rarity);
    this.audio.coin();
    this.spawnSchool();
  }

  updateCaught(dt, input) {
    this.caughtCard.timer -= dt;
    if (this.caughtCard.timer <= 0 || input.pressed.has('Enter') ||
        input.pressed.has('Space') || input.mousePressed) {
      this.caughtCard = null;
      this.state = 'aim';
    }
  }

  // ---- shop -------------------------------------------------------------
  shopItems() {
    const items = [];
    for (const bait of BAITS) {
      items.push({
        kind: 'bait', id: bait.id, name: bait.name, price: bait.price,
        blurb: bait.blurb, owned: this.ownedBaits.has(bait.id),
        equipped: this.baitId === bait.id,
      });
    }
    RODS.forEach((rod, i) => {
      items.push({
        kind: 'rod', id: rod.id, index: i, name: rod.name, price: rod.price,
        blurb: rod.blurb, owned: this.ownedRods.has(rod.id),
        equipped: this.rodIdx === i,
      });
    });
    return items;
  }

  updateShop(input) {
    const items = this.shopItems();
    if (input.pressed.has('Escape') || input.pressed.has('KeyB') || input.pressed.has('Enter')) {
      this.state = this.overlayReturn === 'caught' ? 'aim' : this.overlayReturn;
      return;
    }
    if (input.pressed.has('ArrowDown') || input.pressed.has('KeyS')) {
      this.shopCursor = (this.shopCursor + 1) % items.length;
    }
    if (input.pressed.has('ArrowUp') || input.pressed.has('KeyW')) {
      this.shopCursor = (this.shopCursor + items.length - 1) % items.length;
    }
    let chosen = null;
    if (input.pressed.has('Space')) chosen = items[this.shopCursor];
    if (input.mousePressed) {
      // Row geometry mirrors hud.js drawShop.
      const row = Math.floor((input.mouse.y - 218) / 62);
      if (input.mouse.x > 330 && input.mouse.x < 950 && row >= 0 && row < items.length) {
        this.shopCursor = row;
        chosen = items[row];
      }
    }
    if (chosen) this.buyOrEquip(chosen);
  }

  buyOrEquip(item) {
    if (!item.owned) {
      if (this.coins < item.price) {
        this.say(`Not enough coins for the ${item.name} yet.`, 2.2);
        this.audio.denied();
        return;
      }
      this.coins -= item.price;
      if (item.kind === 'bait') this.ownedBaits.add(item.id);
      else this.ownedRods.add(item.id);
      this.audio.buy();
      this.say(`Bought the ${item.name}.`, 2.2);
    }
    if (item.kind === 'bait') this.baitId = item.id;
    else this.rodIdx = item.index;
  }

  // Totals the HUD and day-end screen read.
  dayTotals() {
    const kg = this.catches.reduce((s, c) => s + c.kg, 0);
    const coins = this.catches.reduce((s, c) => s + c.coins, 0);
    const best = this.catches.reduce((b, c) => (!b || c.kg > b.kg ? c : b), null);
    return { count: this.catches.length, kg, coins, best, score: this.score };
  }

  clockText() {
    const h = Math.floor(this.hour);
    const m = Math.floor((this.hour - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
}
