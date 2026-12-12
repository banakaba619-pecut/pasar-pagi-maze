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

  // Four mornings: bigger market, longer list, then tools — and wrong turns
  // cost from the very first morning (two chili spills in level 1).
  // braid opens loops, stalls walls corridor cells back in as extra market
  // stalls (see densifyStalls) so every board reads as a dense maze, and
  // parTime/parMoves set the 3-star bar at roughly 1.9x the optimal tour.
  // Seeds make every run reproducible.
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

  // Star bar: beat both pars for 3, stay within 160% for 2, finishing earns 1.
  PP.starsFor = function (level, seconds, moves) {
    if (seconds <= level.parTime && moves <= level.parMoves) return 3;
    if (seconds <= level.parTime * 1.6 && moves <= level.parMoves * 1.6) return 2;
    return 1;
  };

  // Score rewards a full basket, a charted map and a run under par.
  PP.scoreFor = function (level, seconds, moves, chartedPct) {
    var base = level.items.length * 250 + 500;
    var speed = Math.max(0, Math.round((level.parTime - seconds) * 4));
    var tidy = Math.max(0, Math.round((level.parMoves - moves) * 2));
    return base + speed + tidy + Math.round(chartedPct * 2);
  };
})();
