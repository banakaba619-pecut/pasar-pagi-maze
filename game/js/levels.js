// levels.js — Pasar Pagi level recipes, ingredient catalogue and scoring pars.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};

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

  // Twelve mornings, dawn to noon: sky/sun progress, morning 6 drizzles.
  PP.LEVELS = [
    { title: 'First Light', local: 'Pagi Pertama', seed: 12071, cols: 19, rows: 15, braid: 20, stalls: 26, items: ['chili', 'coconut', 'banana'], key: false, lever: false, carts: 0, spills: 2, patrol: false, parTime: 100, parMoves: 150, sky: ['#ffb4a2', '#ffe5b4'], sun: 0.08 },
    { title: 'Chili Lane', local: 'Gang Cabai', seed: 13579, cols: 21, rows: 15, braid: 24, stalls: 32, items: ['egg', 'tomato', 'banana', 'lime'], key: false, lever: false, carts: 0, spills: 3, patrol: false, parTime: 135, parMoves: 200, sky: ['#ffc8a2', '#fff0c0'], sun: 0.18 },
    { title: 'Alley Key', local: 'Kunci Gang', seed: 27183, cols: 23, rows: 17, braid: 28, stalls: 38, items: ['mango', 'rice', 'chili', 'egg'], key: true, lever: false, carts: 0, spills: 3, patrol: false, parTime: 170, parMoves: 250, sky: ['#ffd6a5', '#fff3c4'], sun: 0.28 },
    { title: 'Shortcut Row', local: 'Deret Pintas', seed: 24680, cols: 25, rows: 17, braid: 32, stalls: 44, items: ['fish', 'banana', 'coconut', 'tomato', 'lime'], key: true, lever: false, carts: 0, spills: 4, patrol: false, parTime: 200, parMoves: 300, sky: ['#bfe3ff', '#ffeec2'], sun: 0.38 },
    { title: 'Cart Jam', local: 'Gerobak Macet', seed: 31415, cols: 27, rows: 19, braid: 38, stalls: 48, items: ['fish', 'rice', 'chili', 'mango', 'coconut'], key: true, lever: true, carts: 2, spills: 5, patrol: false, parTime: 225, parMoves: 330, sky: ['#a8dcff', '#fff0bd'], sun: 0.48 },
    { title: 'Lever Alley', local: 'Gang Tuas', seed: 16180, cols: 29, rows: 19, braid: 42, stalls: 56, items: ['coffee', 'egg', 'fish', 'tomato', 'banana', 'lime'], key: true, lever: true, carts: 2, spills: 6, patrol: false, parTime: 260, parMoves: 380, sky: ['#9fb4c8', '#e9eff4'], sun: 0.55, rain: true },
    { title: 'Patrol Morning', local: 'Pagi Patroli', seed: 11235, cols: 29, rows: 19, braid: 44, stalls: 58, items: ['chili', 'mango', 'rice', 'egg', 'coconut', 'lime'], key: true, lever: true, carts: 2, spills: 6, patrol: true, parTime: 275, parMoves: 400, sky: ['#94d5ff', '#ffecb4'], sun: 0.62 },
    { title: 'Basket Rush', local: 'Buru Keranjang', seed: 42424, cols: 29, rows: 21, braid: 48, stalls: 64, items: ['fish', 'rice', 'chili', 'mango', 'coconut', 'banana'], key: true, lever: true, carts: 3, spills: 7, patrol: true, parTime: 305, parMoves: 440, sky: ['#8fd4ff', '#ffe9ae'], sun: 0.68 },
    { title: 'Quest Market', local: 'Pasar Pesanan', seed: 31416, cols: 31, rows: 21, braid: 52, stalls: 70, items: ['coffee', 'tomato', 'fish', 'lime', 'egg', 'mango', 'rice'], key: true, lever: true, carts: 3, spills: 7, patrol: true, parTime: 340, parMoves: 490, sky: ['#85ccff', '#ffe6a2'], sun: 0.76 },
    { title: 'Combo Corner', local: 'Sudut Kombo', seed: 27182, cols: 31, rows: 21, braid: 56, stalls: 76, items: ['banana', 'chili', 'coconut', 'fish', 'tomato', 'coffee', 'lime'], key: true, lever: true, carts: 3, spills: 8, patrol: true, parTime: 360, parMoves: 520, sky: ['#7ec8ff', '#ffe29c'], sun: 0.83 },
    { title: 'Dawn Deadline', local: 'Tenggat Fajar', seed: 14142, cols: 33, rows: 21, braid: 60, stalls: 82, items: ['egg', 'mango', 'rice', 'chili', 'fish', 'banana', 'coconut'], key: true, lever: true, carts: 3, spills: 9, patrol: true, parTime: 390, parMoves: 560, sky: ['#74c0fc', '#ffdf96'], sun: 0.9 },
    { title: 'Grand Pasar', local: 'Pasar Raya', seed: 99991, cols: 33, rows: 23, braid: 64, stalls: 88, items: ['coffee', 'fish', 'tomato', 'lime', 'mango', 'egg', 'chili'], key: true, lever: true, carts: 3, spills: 10, patrol: true, parTime: 420, parMoves: 600, sky: ['#69b7ff', '#fff3bf'], sun: 0.97 }
  ];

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
  PP.parFor = function (level, mode) {
    var mul = mode ? mode.parMul : 1;
    return { parTime: Math.round(level.parTime * mul),
             parMoves: Math.round(level.parMoves * mul) };
  };

  PP.starsFor = function (level, seconds, moves, mode) {
    var par = PP.parFor(level, mode);
    if (seconds <= par.parTime && moves <= par.parMoves) return 3;
    if (seconds <= par.parTime * 1.6 && moves <= par.parMoves * 1.6) return 2;
    return 1;
  };

  PP.scoreFor = function (level, seconds, moves, chartedPct, mode, bonus) {
    var par = PP.parFor(level, mode);
    var base = level.items.length * 250 + 500;
    var speed = Math.max(0, Math.round((par.parTime - seconds) * 4));
    var tidy = Math.max(0, Math.round((par.parMoves - moves) * 2));
    var total = base + speed + tidy + Math.round(chartedPct * 2) + (bonus || 0);
    return Math.round(total * (mode ? mode.scoreMul : 1));
  };
  // Live HUD score; at a full basket it equals scoreFor (win modal).
  PP.liveScore = function (level, sec, moves, charted, mode, bonus, got) {
    var par = PP.parFor(level, mode), f = got / level.items.length;
    var pace = Math.max(0, (par.parTime - sec) * 4) +
      Math.max(0, (par.parMoves - moves) * 2);
    var base = got * 250 + (got === level.items.length ? 500 : 0);
    return Math.round((base + (pace + charted * 2) * f + (bonus || 0)) *
      (mode ? mode.scoreMul : 1));
  };
  // 3-star target beside the live score: par pace, 70% map, quest.
  PP.scoreTarget = function (level, mode) {
    var par = PP.parFor(level, mode);
    return PP.scoreFor(level, par.parTime, par.parMoves, 70, mode, 500);
  };
})();
