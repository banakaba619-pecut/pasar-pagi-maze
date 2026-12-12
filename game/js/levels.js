// levels.js — Pasar Pagi level recipes, ingredient catalogue and scoring pars.
// One job: describe WHAT each morning asks for; generation lives elsewhere.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};

  // Ingredient catalogue: English name for the judge, Indonesian flavour beside it.
  PP.INGREDIENTS = {
    chili:   { name: 'Chili',   local: 'Cabai',   color: '#e63946', dark: '#9d1b28' },
    coconut: { name: 'Coconut', local: 'Kelapa',  color: '#8a5a33', dark: '#5d3a1e' },
    banana:  { name: 'Banana',  local: 'Pisang',  color: '#ffd23f', dark: '#d9a400' },
    egg:     { name: 'Eggs',    local: 'Telur',   color: '#fff6e5', dark: '#e0a458' },
    tomato:  { name: 'Tomato',  local: 'Tomat',   color: '#ff5964', dark: '#c22f3d' },
    mango:   { name: 'Mango',   local: 'Mangga',  color: '#ffb703', dark: '#e07b00' },
    fish:    { name: 'Fish',    local: 'Ikan',    color: '#4cc9f0', dark: '#2277aa' },
    rice:    { name: 'Rice',    local: 'Beras',   color: '#fefae0', dark: '#c9a86a' },
    lime:    { name: 'Lime',    local: 'Jeruk',   color: '#80ed99', dark: '#2d9d4e' },
    coffee:  { name: 'Coffee',  local: 'Kopi',    color: '#6f4518', dark: '#40260a' }
  };

  // Four mornings: bigger market, longer list, then tools; wrong turns
  // cost from level 1 (two chili spills). braid opens loops, stalls walls
  // corridor cells back in (densifyStalls) for a dense maze; pars set the
  // 3-star bar at ~1.9x the optimal tour. Seeds = reproducible.
  PP.LEVELS = [
    {
      title: 'First Light', local: 'Pagi Pertama', seed: 12071,
      cols: 19, rows: 15, braid: 20, stalls: 26,
      items: ['chili', 'coconut', 'banana'],
      key: false, lever: false, carts: 0, spills: 2,
      parTime: 100, parMoves: 150, sky: ['#bfeaff', '#fff3c4'], sun: 0.16
    },
    {
      title: 'Alley Key', local: 'Kunci Gang', seed: 27183,
      cols: 23, rows: 17, braid: 28, stalls: 36,
      items: ['egg', 'tomato', 'banana', 'lime'],
      key: true, lever: false, carts: 0, spills: 3,
      parTime: 165, parMoves: 240, sky: ['#a8e6ff', '#ffeec2'], sun: 0.34
    },
    {
      title: 'Cart Jam', local: 'Gerobak Macet', seed: 31415,
      cols: 27, rows: 19, braid: 38, stalls: 48,
      items: ['fish', 'rice', 'chili', 'mango', 'coconut'],
      key: true, lever: true, carts: 2, spills: 5,
      parTime: 220, parMoves: 320, sky: ['#9fdcff', '#fff0bd'], sun: 0.55
    },
    {
      title: 'Market Rush', local: 'Pasar Ramai', seed: 42424,
      cols: 31, rows: 21, braid: 50, stalls: 64,
      items: ['coffee', 'egg', 'fish', 'tomato', 'banana', 'lime'],
      key: true, lever: true, carts: 3, spills: 7,
      parTime: 270, parMoves: 400, sky: ['#8fd4ff', '#ffe9ae'], sun: 0.78
    }
  ];

  // Three ways to shop (title screen): Santai easy stroll (loose par),
  // Pasar Pagi standard, Morning Rush tight par + more spills + no hint
  // arrow (Mimi's nose only) for double score.
  PP.MODES = [
    { id: 'santai', name: 'SANTAI', sub: 'EASY', parMul: 1.5, extraSpills: 0,
      hint: true, scoreMul: 1, blurb: ['Loose par · hint arrow on', 'A relaxed first shop'] },
    { id: 'pasar', name: 'PASAR PAGI', sub: 'NORMAL', parMul: 1, extraSpills: 0,
      hint: true, scoreMul: 1, blurb: ['Standard par · hint arrow on', 'The classic morning run'] },
    { id: 'rush', name: 'MORNING RUSH', sub: 'HARD · SCORE ×2', parMul: 0.65,
      extraSpills: 2, hint: false, scoreMul: 2,
      blurb: ['Tight par · more chili spills', 'No hint arrow — trust Mimi!'] }
  ];
  PP.modeById = function (id) {
    return PP.MODES.filter(function (m) { return m.id === id; })[0] || PP.MODES[1];
  };
  // The par a mode actually races against, shown in the HUD bars and panel.
  PP.parFor = function (level, mode) {
    var mul = mode ? mode.parMul : 1;
    return { parTime: Math.round(level.parTime * mul),
             parMoves: Math.round(level.parMoves * mul) };
  };

  // Star bar: beat both pars for 3, stay within 160% for 2, finishing earns 1.
  PP.starsFor = function (level, seconds, moves, mode) {
    var par = PP.parFor(level, mode);
    if (seconds <= par.parTime && moves <= par.parMoves) return 3;
    if (seconds <= par.parTime * 1.6 && moves <= par.parMoves * 1.6) return 2;
    return 1;
  };

  // Score rewards a full basket, a charted map and a run under par; combo
  // and quest bonuses ride on top, then the mode multiplier applies.
  PP.scoreFor = function (level, seconds, moves, chartedPct, mode, bonus) {
    var par = PP.parFor(level, mode);
    var base = level.items.length * 250 + 500;
    var speed = Math.max(0, Math.round((par.parTime - seconds) * 4));
    var tidy = Math.max(0, Math.round((par.parMoves - moves) * 2));
    var total = base + speed + tidy + Math.round(chartedPct * 2) + (bonus || 0);
    return Math.round(total * (mode ? mode.scoreMul : 1));
  };
})();
