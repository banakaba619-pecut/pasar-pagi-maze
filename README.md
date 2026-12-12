# Pasar Pagi: Basket Run

[![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/banakaba619-pecut/pasar-pagi-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/banakaba619-pecut/pasar-pagi-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A bright top-down maze set in an Indonesian morning market (*pasar pagi*).
The stalls are up, the sun is out, and breakfast is missing: walk the aisles
between colourful lapak awnings, tick every ingredient off your shopping
list — cabai, kelapa, pisang and friends — and only then does the red GATE
swing open. Reach it under par for three stars. Mimi, the orange market
cat, trots along behind you the whole way and sits down when you stop.

## How to play

- **Move:** Arrow keys / WASD, or click (or tap) a tile and you pathfind there.
- **Collect** every ingredient on the shopping list; your basket fills as you go.
- **Escape:** the GATE stays locked until the list is complete, then it turns
  green — EXIT OPEN, run!
- Your **map fills in** as you walk (MAP — FILLS AS YOU GO, with a big %),
  your walked route trails behind you in teal, and every run is
  **timed and counted** (TIME + MOVES, each with its PAR beside it).
- **Mind the red SPILL +3s puddles** — stepping in spilled chili costs
  3 seconds. A vendor will happily sell you fresh ones instead.
- **Choose your morning** on the title screen (click a card or press
  **1 / 2 / 3**): **SANTAI (EASY)** loosens par, **PASAR PAGI (NORMAL)**
  is the standard run, and **MORNING RUSH (HARD)** tightens par, spills
  more chili, hides the hint arrow and pays **score ×2**.
- **Combo chain:** grab ingredients in quick succession to build
  **COMBO ×2 / ×3** — watch the timer ring in the side panel; each chained
  pickup banks a bonus, dawdling resets the chain.
- **Bonus quest:** every morning a vendor wants one extra treat (fetch a
  mango, **+500**). It is always optional — a detour-versus-par decision,
  never a lock on the gate.
- **Mimi sniffs:** pause in an aisle and Mimi the market cat sits, lifts
  her nose and points at the nearest missing ingredient — in Morning Rush
  she is your only guide.
- **R** restart · **P** / Esc pause · **M** mute · **Enter** start / next.

## Four mornings

1. **First Light** — 3 ingredients, learn the aisles, dodge the chili spills.
2. **Alley Key** — find the golden key to open a shortcut gate; more spills.
3. **Cart Jam** — a cart lever rolls the gerobak blockers between aisles,
   changing your route.
4. **Market Rush** — the biggest market, longest list, most spills.

Every level is seeded and proven solvable before it is served, in every
difficulty mode: all ingredients, the quest treat, the key, the lever and
the gate stay reachable in both cart arrangements. All art and sound (WebAudio birdsong and plucked market music)
are procedural and original; the game runs fully offline with no network
requests.

## Run it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
python3 -m http.server --directory game 8080
# then visit http://localhost:8080
```

Built for the [make.fun best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).
MIT licensed — see [LICENSE](LICENSE).
