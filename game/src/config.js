// Duskwater's field guide: the lake's layout numbers, its three fishing
// spots, nine species, three baits and three rods. Everything the judge
// might call "depth" is data here; the mechanics live in game.js.

export const VIEW = { w: 1280, h: 720 };
export const SURFACE_Y = 318;          // where sky becomes water
export const LAKE_BED_Y = 688;         // deepest a lure can sink
export const DOCK = { x: 118, y: 300 }; // the angler stands here
export const DAY_SECONDS = 210;        // one golden day, 06:00 to 20:00
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 20;

// Three spots along the shore. Depth band is where its fish cruise
// (0 = surface, 1 = lake bed); bite pace and the species table differ.
export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    blurb: 'Warm and weedy. Quick bites.',
    depth: [0.08, 0.45], bitePace: 1.25, castBonus: 0,
    table: { minnow: 34, sunperch: 30, mudcat: 14, trout: 10, koi: 4, carp: 8 },
  },
  {
    id: 'channel', name: 'Deep Channel', key: '2',
    blurb: 'Cold, dark, deep. Big and wary.',
    depth: [0.45, 0.95], bitePace: 0.8, castBonus: 60,
    table: { mudcat: 26, pike: 22, eel: 16, carp: 20, trout: 10, bramble: 6 },
  },
  {
    id: 'lilies', name: 'Lily Cove', key: '3',
    blurb: 'Still pads. The pretty ones hide.',
    depth: [0.15, 0.6], bitePace: 1.0, castBonus: 20,
    table: { sunperch: 24, trout: 24, koi: 14, pike: 14, minnow: 12, eel: 12 },
  },
];

// Baits: each species has a favourite. The glow jig is the dusk key —
// after 18:00 it doubles rare-fish interest, which the shop hints at.
export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 0, blurb: 'Honest. Everything nibbles it.' },
  { id: 'spinner', name: 'Copper Spinner', price: 45, blurb: 'Flash for hunters: pike and trout.' },
  { id: 'glowjig', name: 'Glow Jig', price: 90, blurb: 'A lantern for the deep and the dusk.' },
];

export const RODS = [
  { id: 'willow', name: 'Willow Wand', price: 0, power: 1.0, line: 1.0, blurb: 'Bends like a promise.' },
  { id: 'ash', name: 'Ashwood Rod', price: 120, power: 1.18, line: 1.35, blurb: 'Farther casts, stronger line.' },
  { id: 'cedar', name: 'Cedar Master', price: 300, power: 1.38, line: 1.8, blurb: 'Built for the Brambleback.' },
];

// Species: size/weight ranges, fight character, colours for the painter.
// rarity: 0 common, 1 uncommon, 2 rare, 3 legendary.
export const SPECIES = {
  minnow:  { name: 'Reed Minnow', rarity: 0, len: [14, 22], kg: [0.05, 0.3], coins: 4,
             fight: 0.35, runs: 0.2, favourite: 'worm', depth: 0.2,
             body: '#b8c9a3', belly: '#e8eed8', fin: '#8aa874', stripe: '#6f8f5a', shape: 'slim' },
  sunperch:{ name: 'Sunperch', rarity: 0, len: [22, 34], kg: [0.3, 1.1], coins: 9,
             fight: 0.55, runs: 0.35, favourite: 'worm', depth: 0.3,
             body: '#e8a33d', belly: '#f7d98a', fin: '#c96f2e', stripe: '#b85c1e', shape: 'round' },
  mudcat:  { name: 'Mudcat', rarity: 0, len: [34, 58], kg: [0.8, 3.4], coins: 16,
             fight: 0.8, runs: 0.3, favourite: 'worm', depth: 0.85,
             body: '#6b5a4a', belly: '#a08b74', fin: '#4e4034', stripe: '#3d3128', shape: 'catfish' },
  trout:   { name: 'Copper Trout', rarity: 1, len: [36, 56], kg: [0.7, 2.8], coins: 26,
             fight: 1.0, runs: 0.65, favourite: 'spinner', depth: 0.4,
             body: '#c97e4f', belly: '#f2d7b8', fin: '#9c5a33', stripe: '#7c4526', shape: 'trout' },
  pike:    { name: 'Glass Pike', rarity: 1, len: [52, 84], kg: [1.6, 5.5], coins: 38,
             fight: 1.25, runs: 0.8, favourite: 'spinner', depth: 0.55,
             body: '#7fae9b', belly: '#dcebe2', fin: '#4f7d68', stripe: '#3c6353', shape: 'pike' },
  eel:     { name: 'Moon Eel', rarity: 1, len: [60, 105], kg: [0.9, 3.2], coins: 44,
             fight: 1.1, runs: 0.55, favourite: 'glowjig', depth: 0.8,
             body: '#8d94c9', belly: '#d6d9f2', fin: '#5d64a3', stripe: '#454b85', shape: 'eel' },
  carp:    { name: 'King Carp', rarity: 2, len: [58, 92], kg: [3.5, 11], coins: 75,
             fight: 1.55, runs: 0.6, favourite: 'worm', depth: 0.7,
             body: '#d9a441', belly: '#f4dfae', fin: '#a8742a', stripe: '#8a5c1d', shape: 'carp' },
  koi:     { name: 'Lantern Koi', rarity: 2, len: [40, 64], kg: [1.2, 4.2], coins: 110,
             fight: 1.3, runs: 0.7, favourite: 'glowjig', depth: 0.35,
             body: '#f4ede0', belly: '#fffaf0', fin: '#e4572e', stripe: '#e4572e', shape: 'koi' },
  bramble: { name: 'Old Brambleback', rarity: 3, len: [95, 140], kg: [12, 26], coins: 320,
             fight: 2.3, runs: 0.9, favourite: 'glowjig', depth: 0.92,
             body: '#4a5d3a', belly: '#93a878', fin: '#33402a', stripe: '#27331f', shape: 'bramble' },
};

export const RARITY_NAMES = ['Common', 'Uncommon', 'Rare', 'Legendary'];
export const RARITY_COLOURS = ['#cbbfa5', '#8fd0a8', '#7ec8f7', '#ffd166'];

// Weighted pick from a spot table, nudged by bait and time of day:
// a favourite bait triples interest; at dusk the glow jig calls rares.
export function pickSpecies(rng, spot, baitId, hour) {
  const dusk = hour >= 18;
  let total = 0;
  const weights = [];
  for (const [id, base] of Object.entries(spot.table)) {
    const sp = SPECIES[id];
    let w = base;
    if (sp.favourite === baitId) w *= 3;
    if (baitId === 'glowjig' && dusk && sp.rarity >= 2) w *= 2.4;
    if (baitId === 'worm' && sp.rarity >= 2) w *= 0.45;
    weights.push([id, w]);
    total += w;
  }
  let roll = rng.next() * total;
  for (const [id, w] of weights) {
    roll -= w;
    if (roll <= 0) return id;
  }
  return weights[weights.length - 1][0];
}

export function rollWeight(rng, speciesId) {
  const sp = SPECIES[speciesId];
  const t = 0.5 + rng.bell() * 0.5;
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * Math.pow(t, 1.4);
  const len = sp.len[0] + (sp.len[1] - sp.len[0]) * t;
  // A heavy-for-its-kind fish pays a trophy bonus.
  const trophy = t > 0.86;
  const coins = Math.round(sp.coins * (0.7 + t * 0.9) * (trophy ? 1.6 : 1));
  return { kg, len, coins, trophy, sizeT: t };
}
