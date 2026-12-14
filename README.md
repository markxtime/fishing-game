[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/markxtime/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/markxtime/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Duskwater — One Golden Day

A fishing game about a single day on a mountain lake, from first light
at 06:00 to the fireflies at 20:00. You stand on a wooden dock with a
willow wand, thirty coins, and a field guide with nine empty pages.
Cast into three spots — the Reed Shallows, the Deep Channel, Lily Cove —
work your lure at the depth your quarry cruises, read the nibbles on
the bobber, and strike only when it goes under. Then play the fish:
reel while it rests, give line when it runs, and mind the tension
meter, because a line can sing and snap and too much slack shakes the
hook free. Every catch is weighed, priced and written into the day
log; coins buy copper spinners, glow jigs and stronger rods at
Mabel's tackle shop. At dusk the glow jig calls the rare ones — the
Lantern Koi, the Moon Eel, and somewhere in the deep water, Old
Brambleback. Built for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

No build step, no network requests, no libraries, no audio files:
serve `game/` with any static server (or run `node serve.ts`) and open
it in desktop Chrome. All art is drawn on canvas and all sound —
lapping water, splashes, the reel's ratchet, a dusk chord pad — is
synthesised with WebAudio.

## How to play

- **Aim** — move the mouse (or W/S); the dotted arc previews the cast
- **Cast** — hold mouse or Space to charge power, release to cast
- **Work the lure** — W/S or ↑/↓ for depth, A/D to jiggle, R to reel in
- **Strike** — click or Space the instant the bobber dives (nibbles are lies)
- **Fight** — hold to reel, release when the fish runs; watch line tension
- **Spots** — 1 Reed Shallows · 2 Deep Channel · 3 Lily Cove (or click the panel)
- **Bait** — Q/E to swap worm, copper spinner and glow jig
- **Shop / Log / Help** — B · L · H — **Pause** P/Esc — **Mute** M

## The lake

Nine species, each with its own shape, colours, favourite bait, depth
and temper: Reed Minnow, Sunperch and Mudcat for the morning; Copper
Trout and Glass Pike for the spinner; Moon Eel and Lantern Koi for the
glow jig; the heavy King Carp; and the legendary Old Brambleback,
moss-backed and ancient, who only rises for a glow jig in deep water
at dusk — bring the Cedar Master rod. The sky, sun, water and light
shafts all travel with the clock, so the last hour fishes differently
from the first. Gear, coins and the field guide carry into the next
day; the creel starts empty and the lake keeps its secrets.

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/` modules:
  `config` field guide, `game` rules, `fish`, `world`, `angler`, `hud`,
  `audio`, `input`, `shots`, `main`)
- `main.ts` — hands `game/` and `screenshots/` to `/output` with the
  kit's `vendor/makefun-game.ts` dossier builder
- `serve.ts` — tiny local static server for `game/`
- `screenshots/` — four real renders; the first is the cover
