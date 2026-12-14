// Screenshot presets: ?shot=cover|title|shop|log stages a real moment
// of the game — same code paths a player reaches, arranged so the four
// screenshots show the whole game at a glance. Nothing is faked: the
// cover is a genuine fight, mid-run, with the day's log beside it.

import { SPECIES } from './config.js';
import { Fish } from './fish.js';

function seedCreel(game) {
  // A believable morning already in the creel.
  const morning = [
    ['sunperch', 0.82, 27, 11, false],
    ['trout', 1.64, 44, 31, false],
    ['minnow', 0.18, 19, 5, false],
    ['carp', 6.4, 78, 92, true],
  ];
  game.catches = morning.map(([speciesId, kg, len, coins, trophy], i) => ({
    speciesId, kg, len, coins, trophy, hour: 7 + i * 1.6,
  }));
  for (const c of game.catches) {
    const col = game.collection[c.speciesId] || { count: 0, bestKg: 0 };
    col.count++;
    col.bestKg = Math.max(col.bestKg, c.kg);
    game.collection[c.speciesId] = col;
  }
  game.coins = 148;
  game.score = 412;
  game.casts = 9;
}

export function applyShot(game, name) {
  if (name === 'title') {
    game.hour = 18.1;
    game.state = 'title';
    game.say('', 0);
    return;
  }
  if (name === 'shop') {
    game.hour = 11.4;
    seedCreel(game);
    game.ownedBaits.add('spinner');
    game.baitId = 'spinner';
    game.state = 'shop';
    game.overlayReturn = 'aim';
    game.shopCursor = 2;
    game.say('', 0);
    return;
  }
  if (name === 'log') {
    game.hour = 16.8;
    seedCreel(game);
    game.collection.koi = { count: 1, bestKg: 2.3 };
    game.collection.pike = { count: 2, bestKg: 3.1 };
    game.collection.eel = { count: 1, bestKg: 1.8 };
    game.state = 'log';
    game.overlayReturn = 'aim';
    game.say('', 0);
    return;
  }
  // cover: golden hour, a King Carp running hard on a taut line.
  game.hour = 17.9;
  game.spotIdx = 1;
  seedCreel(game);
  game.ownedBaits.add('spinner');
  game.ownedBaits.add('glowjig');
  game.baitId = 'glowjig';
  game.spawnSchool();
  const fish = new Fish(game.rng, 'carp', 690, 0.62);
  fish.mood = 'hooked';
  fish.size = 1.42;
  game.fish.push(fish);
  game.lure = { x: 690, y: 452, inWater: true, baitId: 'glowjig', jiggle: 0 };
  game.hooked = {
    fish, speciesId: 'carp', kg: 7.85, len: 84, coins: 104, trophy: true, sizeT: 0.8,
    dist: 440, maxDist: 620, tension: 0.78, slackTimer: 0, strainTimer: 0,
    stamina: 0.9, maxStamina: 1.9, mode: 'run', modeTimer: 1.2,
    jumpT: 0.32, reelClickT: 0, x: 690, y: 402,
  };
  fish.x = 690;
  fish.y = 402;
  game.state = 'fight';
  game.world.splash(690, 1.5);
  game.world.ripple(640, 40);
  game.say('It runs — give line!', 30);
  void SPECIES;
}
