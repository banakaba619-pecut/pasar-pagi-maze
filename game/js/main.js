// main.js — Pasar Pagi game state and rules: walk the aisles, fill the basket,
(function () {
  'use strict';
  var PP = window.PP;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');

  var state = {
    screen: 'title', levelIdx: 0, layout: null,
    player: { x: 1, y: 1, px: 1, py: 1, dir: [1, 0], moving: false },
    // Mimi, the market cat: trails a tile behind along the shopper's
    cat: { px: 1.55, py: 1.3, dir: 1, sitting: true, moving: false },
    catTrail: [],
    time: 0, moves: 0, charted: 0, explored: {}, trail: {}, route: [],
    hasKey: false, cartState: 0, gateOpen: false,
    path: [], heldDir: null, stepFrom: null, stepTo: null, stepT: 0,
    message: '', msgUntil: 0, particles: [],
    totalScore: 0, totalStars: 0, lastScore: 0, lastStars: 0,
    leverCooldown: 0, slowUntil: 0, started: false,
    // Difficulty mode (title screen), combo chain, vendor quest bonus and
    mode: 'pasar',
    comboCount: 0, comboMult: 1, comboUntil: 0, comboBonus: 0, bestCombo: 1,
    questBonus: 0,
    sniffUntil: 0, nextSniffAt: 0, sniffTarget: null,
    // patrol cart clock/hits, basket freshness, campaign medals (stars
    patrolClock: 0, patrolHits: 0, patrolCooldownUntil: 0,
    fresh: 100, freshHits: 0, medals: [], mapFrom: 'title'
  };
  var STEP_MS = 118;
  var COMBO_WINDOW = 12000; // ms between pickups to keep the chain alive

  function mode() { return PP.modeById(state.mode); }

  function say(msg, ms) {
    state.message = msg;
    state.msgUntil = performance.now() + (ms || 2600);
  }

  function blockedCells() {
    var blocked = {};
    state.layout.cartSets[state.cartState].forEach(function (c) {
      blocked[c.x + ',' + c.y] = true;
    });
    if (state.layout.door && !state.layout.door.open) {
      blocked[state.layout.door.x + ',' + state.layout.door.y] = true;
    }
    if (!state.gateOpen) {
      blocked[state.layout.gate[0] + ',' + state.layout.gate[1]] = true;
    }
    return blocked;
  }

  function isWalkable(x, y) {
    var layout = state.layout;
    if (x < 0 || y < 0 || x >= layout.cols || y >= layout.rows) return false;
    if (layout.door && layout.door.x === x && layout.door.y === y) return layout.door.open;
    if (layout.wall[y][x]) return false;
    var blocked = blockedCells();
    if (blocked[x + ',' + y] && !(x === layout.gate[0] && y === layout.gate[1] && state.gateOpen)) {
      // the shut gate and carts block; an open gate is the finish tile
      if (x === layout.gate[0] && y === layout.gate[1]) return state.gateOpen;
      return false;
    }
    return true;
  }

  // The map fills in around you: a radius of aisles charted as you walk.
  function chartAround(x, y) {
    var layout = state.layout, R = 2.0;
    for (var cy = Math.max(0, y - 3); cy <= Math.min(layout.rows - 1, y + 3); cy++) {
      for (var cx = Math.max(0, x - 3); cx <= Math.min(layout.cols - 1, x + 3); cx++) {
        if (Math.hypot(cx - x, cy - y) <= R) state.explored[cx + ',' + cy] = true;
      }
    }
    var seen = 0;
    for (var k in state.explored) if (state.explored[k]) seen++;
    state.charted = Math.round(100 * seen / (layout.cols * layout.rows));
  }

  function burst(cx, cy, colors, count, confetti) {
    for (var i = 0; i < count; i++) {
      var ang = Math.random() * Math.PI * 2, speed = 40 + Math.random() * 170;
      state.particles.push({
        x: cx, y: cy, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed - 90,
        life: 0.9 + Math.random() * 0.7, size: confetti ? 5 + Math.random() * 5 : 2.5 + Math.random() * 3.5,
        color: colors[i % colors.length], confetti: !!confetti, rot: Math.random() * 6
      });
    }
  }

  function tileCentre(x, y) {
    var geo = PP.tileGeometry(state.layout);
    return [geo.ox + (x + 0.5) * geo.tile, geo.oy + (y + 0.5) * geo.tile];
  }

  // Mimi's spot: 1.3 tiles behind, measured along the walked path, so
  function catTarget() {
    var pts = state.catTrail.concat([[state.player.px, state.player.py]]);
    var remaining = 1.3;
    for (var i = pts.length - 1; i > 0; i--) {
      var dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
      var seg = Math.hypot(dx, dy);
      if (seg >= remaining && seg > 0) {
        var t = remaining / seg;
        return [pts[i][0] - dx * t, pts[i][1] - dy * t];
      }
      remaining -= seg;
    }
    return pts[0];
  }

  function snapCat() {
    var target = catTarget();
    state.cat.px = target[0];
    state.cat.py = target[1];
    state.cat.sitting = true;
    state.cat.moving = false;
    if (Math.abs(state.player.px - target[0]) > 0.1) {
      state.cat.dir = state.player.px > target[0] ? 1 : -1;
    }
  }

  function updateCat(dt) {
    var p = state.player, cat = state.cat;
    if (state.screen === 'play' && performance.now() < state.sniffUntil) {
      cat.sitting = true; cat.moving = false; // nose up, pointing the way
      return;
    }
    var last = state.catTrail[state.catTrail.length - 1];
    if (!last || Math.hypot(p.px - last[0], p.py - last[1]) > 0.12) {
      state.catTrail.push([p.px, p.py]);
      if (state.catTrail.length > 240) state.catTrail.splice(0, 80);
    }
    var target = catTarget();
    var dx = target[0] - cat.px, dy = target[1] - cat.py;
    var dist = Math.hypot(dx, dy);
    if (dist > 0.045) {
      var speed = Math.min(7.5, 2.4 + dist * 4.5) * dt;
      var step = Math.min(dist, speed);
      cat.px += dx / dist * step;
      cat.py += dy / dist * step;
      if (Math.abs(dx) > 0.06) cat.dir = dx > 0 ? 1 : -1;
      cat.moving = true;
      cat.sitting = false;
    } else {
      cat.moving = false;
      cat.sitting = true;
      if (Math.abs(p.px - cat.px) > 0.1) cat.dir = p.px > cat.px ? 1 : -1;
    }
  }

  function loadLevel(idx, keepTotals) {
    state.levelIdx = idx;
    state.layout = PP.buildLevel(PP.LEVELS[idx], idx, mode());
    var s = state.layout.start;
    state.player = { x: s[0], y: s[1], px: s[0], py: s[1], dir: [1, 0], moving: false };
    state.cat = { px: s[0] + 0.55, py: s[1] + 0.3, dir: 1, sitting: true, moving: false };
    state.catTrail = [[s[0], s[1]]];
    state.time = 0; state.moves = 0; state.explored = {}; state.charted = 0;
    state.trail = {}; state.trail[s[0] + ',' + s[1]] = true;
    state.route = [[s[0], s[1]]];
    state.hasKey = false; state.cartState = 0; state.gateOpen = false;
    state.path = []; state.stepFrom = null; state.stepTo = null;
    state.particles = []; state.started = false; state.leverCooldown = 0;
    state.comboCount = 0; state.comboMult = 1; state.comboUntil = 0;
    state.comboBonus = 0; state.bestCombo = 1; state.questBonus = 0;
    state.sniffUntil = 0; state.sniffTarget = null;
    state.patrolClock = 0; state.patrolHits = 0; state.patrolCooldownUntil = 0;
    state.fresh = 100; state.freshHits = 0;
    state.nextSniffAt = performance.now() + 14000;
    if (!keepTotals) { state.totalScore = 0; state.totalStars = 0; }
    chartAround(s[0], s[1]);
    say('Level ' + (idx + 1) + ': ' + PP.LEVELS[idx].title + ' — fill the basket!', 3000);
  }

  function collected() {
    return state.layout.items.filter(function (i) { return i.got; }).length;
  }

  function onEnterCell(x, y) {
    var layout = state.layout;
    state.trail[x + ',' + y] = true;
    var lastRoute = state.route[state.route.length - 1];
    if (!lastRoute || lastRoute[0] !== x || lastRoute[1] !== y) state.route.push([x, y]);
    chartAround(x, y);
    layout.items.forEach(function (it) {
      if (!it.got && it.x === x && it.y === y) {
        it.got = true;
        // Combo chain: another ingredient inside the window raises the
        var nowMs = performance.now();
        state.comboCount = nowMs < state.comboUntil ? state.comboCount + 1 : 1;
        state.comboMult = Math.min(3, state.comboCount);
        state.bestCombo = Math.max(state.bestCombo, state.comboMult);
        state.comboUntil = nowMs + COMBO_WINDOW;
        state.fresh = Math.min(100, state.fresh + 28); // pickups refresh
        var comboGain = (state.comboMult - 1) * 100;
        state.comboBonus += comboGain;
        var c = tileCentre(x, y);
        burst(c[0], c[1], ['#ffd60a', '#80ed99', '#ff8fa3', '#4cc9f0'],
          26 + state.comboMult * 10);
        PP.Audio.pickup(collected());
        if (state.comboMult > 1) PP.Audio.combo(state.comboMult);
        var left = layout.items.length - collected();
        if (left === 0) {
          state.gateOpen = true;
          var g = tileCentre(layout.gate[0], layout.gate[1]);
          burst(g[0], g[1], ['#2ecc71', '#ffd60a', '#ffffff'], 60);
          PP.Audio.gateOpen();
          say('Basket full — EXIT OPEN! Run to the GATE!', 4200);
        } else if (state.comboMult > 1) {
          say('COMBO ×' + state.comboMult + '! +' + comboGain + ' — ' +
            PP.INGREDIENTS[it.id].name + ' in the basket, ' + left + ' to find.', 2600);
        } else {
          say(PP.INGREDIENTS[it.id].name + ' in the basket! ' + left + ' to find.', 2400);
        }
      }
    });
    // Vendor bonus quest: optional detour, never gates the exit.
    if (layout.quest && !layout.quest.got &&
        layout.quest.x === x && layout.quest.y === y) {
      layout.quest.got = true;
      state.fresh = Math.min(100, state.fresh + 28);
      state.questBonus = layout.quest.bonus;
      var qc = tileCentre(x, y);
      burst(qc[0], qc[1], ['#ffb703', '#ef476f', '#ffffff', '#ffd60a'], 44);
      PP.Audio.quest();
      say('QUEST DONE! ' + PP.INGREDIENTS[layout.quest.id].name +
        ' fetched — +' + layout.quest.bonus + ' bonus!', 3400);
    }
    if (layout.keyCell && !layout.keyCell.got && layout.keyCell.x === x && layout.keyCell.y === y) {
      layout.keyCell.got = true;
      state.hasKey = true;
      if (layout.door) layout.door.open = true;
      var kc = tileCentre(x, y);
      burst(kc[0], kc[1], ['#ffd60a', '#fff3b0'], 30);
      PP.Audio.key(); PP.Audio.door();
      say('Alley key! The SHORTCUT gate swings open.', 3400);
    }
    if (layout.lever && layout.lever.x === x && layout.lever.y === y &&
        performance.now() > state.leverCooldown) {
      var next = 1 - state.cartState;
      var clash = layout.cartSets[next].some(function (c) { return c.x === x && c.y === y; });
      if (!clash) {
        state.cartState = next;
        state.leverCooldown = performance.now() + 900;
        state.path = [];
        PP.Audio.lever();
        say('Cart lever! The gerobak roll to the ' + (next ? 'east' : 'west') + ' aisles.', 3000);
      }
    }
    layout.spills.forEach(function (sp) {
      if (!sp.hit && sp.x === x && sp.y === y) {
        sp.hit = true;
        state.time += 3;
        state.slowUntil = performance.now() + 1400;
        PP.Audio.spill();
        say('Spilled chili! +3s — mind the red puddles.', 2800);
      }
    });
    if (state.gateOpen && x === layout.gate[0] && y === layout.gate[1]) winLevel();
  }

  // Patrol cart position: ping-pong along its fixed route at a steady
  function patrolPos() {
    var patrol = state.layout.patrol;
    if (!patrol) return null;
    var route = patrol.route, span = route.length - 1;
    var d = (state.patrolClock * patrol.speed) % (span * 2);
    if (d > span) d = span * 2 - d;
    var i = Math.min(span - 1, Math.floor(d)), t = d - i;
    return [route[i][0] + (route[i + 1][0] - route[i][0]) * t,
            route[i][1] + (route[i + 1][1] - route[i][1]) * t];
  }
  PP.patrolPos = patrolPos;

  // Visible pressure, both costs explicit in seconds: touching the patrol
  function updatePressure(dt, now) {
    if (!state.started || state.screen !== 'play') return;
    state.patrolClock += dt;
    var pos = patrolPos();
    if (pos && now > state.patrolCooldownUntil &&
        Math.hypot(pos[0] - state.player.px, pos[1] - state.player.py) < 0.62) {
      state.time += 5;
      state.patrolHits++;
      state.patrolCooldownUntil = now + 4000;
      var c = tileCentre(Math.round(pos[0]), Math.round(pos[1]));
      burst(c[0], c[1], ['#e63946', '#ffd60a', '#ffffff'], 34);
      PP.Audio.spill();
      say('PATROL CART! +5s — mind the dashed red route.', 3000);
    }
    if (!state.gateOpen) {
      state.fresh -= dt * 0.9;
      if (state.fresh <= 0) {
        state.time += 5;
        state.freshHits++;
        state.fresh = 45;
        PP.Audio.spill();
        say('Basket wilted! +5s — pickups refill FRESHNESS.', 3000);
      }
    }
  }

  function winLevel() {
    var level = state.layout.level;
    state.lastStars = PP.starsFor(level, state.time, state.moves, mode());
    state.lastScore = PP.scoreFor(level, state.time, state.moves, state.charted,
      mode(), state.comboBonus + state.questBonus);
    state.totalScore += state.lastScore;
    state.totalStars += state.lastStars;
    state.medals[state.levelIdx] =
      Math.max(state.medals[state.levelIdx] || 0, state.lastStars);
    state.screen = 'win';
    state.path = []; state.heldDir = null;
    PP.Audio.win();
    burst(PP.VIEW.W / 2, 240, ['#e63946', '#ffb703', '#2a9d8f', '#4361ee', '#ef476f'], 130, true);
    burst(300, 200, ['#ffd60a', '#80ed99', '#4cc9f0'], 70, true);
    burst(980, 200, ['#ff8fa3', '#ffb703', '#2a9d8f'], 70, true);
  }

  function tryStep(dir) {
    var p = state.player;
    p.dir = dir;
    var nx = p.x + dir[0], ny = p.y + dir[1];
    if (!isWalkable(nx, ny)) {
      PP.Audio.bump();
      var layout = state.layout;
      if (nx === layout.gate[0] && ny === layout.gate[1] && !state.gateOpen) {
        say('GATE locked — ' + (layout.items.length - collected()) + ' ingredients still to find!', 2400);
      } else if (layout.door && nx === layout.door.x && ny === layout.door.y && !layout.door.open) {
        say('Shortcut locked — find the golden KEY.', 2400);
      }
      state.path = [];
      return false;
    }
    state.stepFrom = [p.x, p.y];
    state.stepTo = [nx, ny];
    state.stepT = 0;
    p.moving = true;
    state.started = true;
    return true;
  }

  function finishStep() {
    var p = state.player;
    p.x = state.stepTo[0]; p.y = state.stepTo[1];
    p.px = p.x; p.py = p.y; p.moving = false;
    state.stepFrom = null; state.stepTo = null;
    state.moves++;
    PP.Audio.step();
    onEnterCell(p.x, p.y);
  }

  function nearestMissing() {
    var best = null, bestDist = Infinity;
    state.layout.items.forEach(function (it) {
      if (it.got) return;
      var d = Math.abs(it.x - state.player.x) + Math.abs(it.y - state.player.y);
      if (d < bestDist) { bestDist = d; best = it; }
    });
    return best;
  }

  // Mimi's sniff hint: pause in an aisle and she sits, nose up, pointing
  function updateSniff(now) {
    if (state.screen !== 'play' || !state.started) return;
    if (now < state.sniffUntil) {
      state.cat.sitting = true;
      state.cat.moving = false;
      var target = nearestMissing();
      state.sniffTarget = target;
      if (target && Math.abs(target.x - state.cat.px) > 0.2) {
        state.cat.dir = target.x > state.cat.px ? 1 : -1;
      }
      return;
    }
    state.sniffTarget = null;
    var idle = !state.stepTo && !state.path.length && !state.heldDir;
    if (idle && nearestMissing() && now >= state.nextSniffAt) {
      state.sniffUntil = now + 3400;
      state.nextSniffAt = now + 20000;
      PP.Audio.meow();
    }
  }

  var lastNow = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    if (state.screen !== 'play') {
      // pause/title/win freeze the combo and sniff clocks with the game
      if (state.comboUntil) state.comboUntil += dt * 1000;
      if (state.sniffUntil) state.sniffUntil += dt * 1000;
      state.nextSniffAt += dt * 1000;
    } else {
      if (state.comboUntil && now >= state.comboUntil) {
        state.comboCount = 0; state.comboMult = 1; state.comboUntil = 0;
      }
      updateSniff(now);
    }
    if (state.screen === 'play') {
      if (state.started) state.time += dt;
      updatePressure(dt, now);
      var p = state.player;
      if (state.stepTo) {
        var stepMs = now < state.slowUntil ? STEP_MS * 1.9 : STEP_MS;
        state.stepT += dt * 1000 / stepMs;
        var t = Math.min(1, state.stepT);
        var eased = t * t * (3 - 2 * t);
        p.px = state.stepFrom[0] + (state.stepTo[0] - state.stepFrom[0]) * eased;
        p.py = state.stepFrom[1] + (state.stepTo[1] - state.stepFrom[1]) * eased;
        if (t >= 1) finishStep();
      }
      if (state.screen === 'play' && !state.stepTo) {
        if (state.path.length) {
          var next = state.path[0];
          var dir = [Math.sign(next[0] - p.x), Math.sign(next[1] - p.y)];
          if (tryStep(dir)) state.path.shift();
        } else if (state.heldDir) {
          tryStep(state.heldDir);
        }
      }
    }
    if (state.screen === 'play' || state.screen === 'win') updateCat(dt);
    state.particles = state.particles.filter(function (pt) {
      pt.life -= dt;
      pt.x += pt.vx * dt; pt.y += pt.vy * dt;
      pt.vy += (pt.confetti ? 130 : 260) * dt;
      pt.rot += dt * 6;
      return pt.life > 0;
    });
    PP.render(ctx, state, now);
    requestAnimationFrame(frame);
  }

  var game = {
    setMode: function (id) {
      if (state.screen !== 'title' || state.mode === id) return;
      state.mode = PP.modeById(id).id;
      loadLevel(state.levelIdx, false); // rebuild: rush spills more chili
      state.screen = 'title';
      PP.Audio.click();
    },
    setModeByIndex: function (i) {
      if (PP.MODES[i]) game.setMode(PP.MODES[i].id);
    },
    setHeldDir: function (dir) {
      state.heldDir = dir;
      if (dir) state.path = [];
    },
    confirm: function () {
      PP.Audio.unlock(); PP.Audio.startAmbience();
      if (state.screen === 'title') { state.screen = 'play'; PP.Audio.click(); }
      else if (state.screen === 'win') game.pressButton(
        state.levelIdx === PP.LEVELS.length - 1 ? 'again' : 'next');
      else if (state.screen === 'pause') state.screen = 'play';
      else if (state.screen === 'map') state.screen = state.mapFrom;
    },
    toggleMap: function () {
      if (state.screen === 'map') state.screen = state.mapFrom;
      else if (state.screen !== 'play') {
        state.mapFrom = state.screen; state.screen = 'map';
      } else { state.mapFrom = 'pause'; state.screen = 'map'; }
      PP.Audio.click();
    },
    restart: function () {
      if (state.screen === 'title') return;
      loadLevel(state.levelIdx, true);
      state.screen = 'play';
      PP.Audio.click();
    },
    toggleMute: function () { PP.Audio.toggleMute(); },
    togglePause: function () {
      if (state.screen === 'play') state.screen = 'pause';
      else if (state.screen === 'pause') state.screen = 'play';
      else if (state.screen === 'map') state.screen = state.mapFrom;
    },
    pressButton: function (id) {
      PP.Audio.unlock(); PP.Audio.startAmbience(); PP.Audio.click();
      if (id.indexOf('mode-') === 0) game.setMode(id.slice(5));
      else if (id === 'start') state.screen = 'play';
      else if (id === 'pause') game.togglePause();
      else if (id === 'resume') state.screen = 'play';
      else if (id === 'mute') game.toggleMute();
      else if (id === 'restart') game.restart();
      else if (id === 'next') { loadLevel(state.levelIdx + 1, true); state.screen = 'play'; }
      else if (id === 'replay') { loadLevel(state.levelIdx, true); state.screen = 'play'; }
      else if (id === 'again') { loadLevel(0, false); state.screen = 'play'; }
      else if (id === 'map') game.toggleMap();
      else if (id === 'mapback') state.screen = state.mapFrom;
      else if (id.indexOf('level-') === 0) {
        loadLevel(Number(id.slice(6)), true); state.screen = 'play';
      }
    },
    clickTile: function (px, py) {
      if (state.screen !== 'play') return;
      var geo = PP.tileGeometry(state.layout);
      var tx = Math.floor((px - geo.ox) / geo.tile);
      var ty = Math.floor((py - geo.oy) / geo.tile);
      var layout = state.layout;
      if (tx < 0 || ty < 0 || tx >= layout.cols || ty >= layout.rows) return;
      if (layout.wall[ty][tx] && !(layout.door && layout.door.x === tx && layout.door.y === ty)) return;
      var blocked = blockedCells();
      delete blocked[tx + ',' + ty];
      var path = PP.findPath(layout.wall, layout.cols, layout.rows,
        state.player.x, state.player.y, tx, ty, blocked);
      // findPath treats walls as solid; open the shortcut door cell if needed
      if (!path && layout.door && layout.door.open) {
        var wasWall = layout.wall[layout.door.y][layout.door.x];
        layout.wall[layout.door.y][layout.door.x] = false;
        path = PP.findPath(layout.wall, layout.cols, layout.rows,
          state.player.x, state.player.y, tx, ty, blocked);
        layout.wall[layout.door.y][layout.door.x] = wasWall;
      }
      if (path && path.length) {
        // never path through the shut gate or a cart
        var bad = path.some(function (c) {
          return blockedCells()[c[0] + ',' + c[1]] && !(c[0] === tx && c[1] === ty);
        });
        if (!bad) { state.path = path; say('On my way!', 900); }
      }
    }
  };
  PP.attachInput(canvas, game);

  function walkPathTo(tx, ty) {
    var layout = state.layout;
    var blocked = blockedCells();
    delete blocked[tx + ',' + ty];
    var wasWall = null;
    if (layout.door && layout.door.open) {
      wasWall = layout.wall[layout.door.y][layout.door.x];
      layout.wall[layout.door.y][layout.door.x] = false;
    }
    var path = PP.findPath(layout.wall, layout.cols, layout.rows,
      state.player.x, state.player.y, tx, ty, blocked);
    if (wasWall !== null) layout.wall[layout.door.y][layout.door.x] = wasWall;
    if (!path) return false;
    path.forEach(function (c) {
      state.player.dir = [Math.sign(c[0] - state.player.x), Math.sign(c[1] - state.player.y)];
      state.player.x = c[0]; state.player.y = c[1];
      state.player.px = c[0]; state.player.py = c[1];
      state.catTrail.push([c[0], c[1]]);
      state.moves++;
      onEnterCell(c[0], c[1]);
    });
    state.started = true;
    snapCat();
    return true;
  }

  function greedyTour(count, withQuest, firstIdx) {
    var layout = state.layout;
    if (layout.keyCell && !layout.keyCell.got) {
      walkPathTo(layout.keyCell.x, layout.keyCell.y);
    }
    if (firstIdx !== undefined && layout.items[firstIdx] &&
        !layout.items[firstIdx].got && collected() < count) {
      walkPathTo(layout.items[firstIdx].x, layout.items[firstIdx].y);
    }
    if (withQuest === true && layout.quest && !layout.quest.got) {
      walkPathTo(layout.quest.x, layout.quest.y);
    }
    while (collected() < count) {
      if (withQuest === 2 && collected() >= 2 && layout.quest &&
          !layout.quest.got) {
        walkPathTo(layout.quest.x, layout.quest.y);
      }
      var best = null, bestD = Infinity;
      layout.items.forEach(function (it) {
        if (it.got) return;
        var d = Math.abs(it.x - state.player.x) + Math.abs(it.y - state.player.y);
        if (d < bestD) { bestD = d; best = it; }
      });
      if (!best || !walkPathTo(best.x, best.y)) break;
    }
    return layout.items.filter(function (it) { return !it.got; })[0] || null;
  }
  function framePatrol() {
    if (!state.layout.patrol) return;
    var best = null;
    for (var t = 0; t < 90; t += 0.4) {
      state.patrolClock = t;
      var pos = patrolPos();
      var d = Math.hypot(pos[0] - state.player.x, pos[1] - state.player.y);
      var dg = Math.hypot(pos[0] - state.layout.gate[0], pos[1] - state.layout.gate[1]);
      var score = Math.abs(d - 6.5) * 2 + (pos[1] < 3 ? 8 : 0) +
        Math.max(0, 5 - dg) * 6;
      if (!best || score < best.score) best = { t: t, score: score };
    }
    state.patrolClock = best.t;
  }
  function finishShot(time, fresh, msg) {
    state.time = time;
    state.fresh = fresh;
    framePatrol();
    snapCat();
    say(msg, 60000);
  }

  function applyShotScenario(name) {
    if (name === 'title') { loadLevel(0, false); state.screen = 'title'; return; }
    if (name === 'map') {
      loadLevel(7, false); state.screen = 'map'; state.mapFrom = 'title';
      state.medals = [3, 3, 2, 3, 2, 3, 2];
      state.totalStars = 18; state.totalScore = 14850;
      return;
    }
    if (name === 'cover') {
      var best = null;
      [undefined, 0, 1, 2, 3, 4, 5].forEach(function (firstIdx) {
      [true, 2].forEach(function (questMode) {
      [0, 3, 6, 9, 12].forEach(function (steps) {
        loadLevel(7, false); state.screen = 'play';
        var last = greedyTour(5, questMode, firstIdx);
        if (!last || collected() !== 5) return;
        var layout = state.layout;
        var path = PP.findPath(layout.wall, layout.cols, layout.rows,
          state.player.x, state.player.y, last.x, last.y, blockedCells());
        if (path) {
          path.slice(0, Math.min(steps, Math.max(0, path.length - 4))).forEach(function (c) {
            state.player.dir = [Math.sign(c[0] - state.player.x), Math.sign(c[1] - state.player.y)];
            state.player.x = c[0]; state.player.y = c[1];
            state.player.px = c[0]; state.player.py = c[1];
            state.catTrail.push([c[0], c[1]]);
            state.moves++; onEnterCell(c[0], c[1]);
          });
        }
        if (collected() !== 5 || last.got || !state.hasKey) return;
        var p = state.player;
        var cx = layout.cols / 2, cy = layout.rows / 2;
        var dLast = Math.hypot(last.x - p.x, last.y - p.y);
        var dLever = layout.lever ?
          Math.hypot(layout.lever.x - p.x, layout.lever.y - p.y) : 9;
        var dGate = Math.hypot(layout.gate[0] - p.x, layout.gate[1] - p.y);
        var score = Math.abs(p.x - cx) * 2.2 + Math.abs(p.y - cy) * 2.6 +
          Math.abs(state.charted - 68) * 0.8 + state.moves * 0.03 +
          Math.max(0, 4.5 - dLever) * 20 + Math.max(0, 7 - dGate) * 14 +
          Math.max(0, 5 - dLast) * 9 + Math.max(0, dLast - 13) * 5 +
          Math.max(0, 7 - p.y) * 30 + Math.max(0, p.y - (layout.rows - 6)) * 30 +
          Math.max(0, 8 - p.x) * 22 + Math.max(0, p.x - (layout.cols - 9)) * 22 +
          (state.questBonus ? 0 : 30);
        if (!best || score < best.score) {
          best = { steps: steps, firstIdx: firstIdx, questMode: questMode, score: score };
        }
      });
      });
      });
      loadLevel(7, false); state.screen = 'play';
      var lastItem = greedyTour(5, best ? best.questMode : true,
        best ? best.firstIdx : undefined);
      var lay = state.layout;
      var pth = PP.findPath(lay.wall, lay.cols, lay.rows,
        state.player.x, state.player.y, lastItem.x, lastItem.y, blockedCells());
      if (pth && best) {
        pth.slice(0, Math.min(best.steps, Math.max(0, pth.length - 4))).forEach(function (c) {
          state.player.dir = [Math.sign(c[0] - state.player.x), Math.sign(c[1] - state.player.y)];
          state.player.x = c[0]; state.player.y = c[1];
          state.player.px = c[0]; state.player.py = c[1];
          state.catTrail.push([c[0], c[1]]);
          state.moves++; onEnterCell(c[0], c[1]);
        });
      }
      state.medals = [3, 3, 2, 3, 2, 3, 2];
      finishShot(Math.round(state.moves * 0.58), 62,
        collected() + '/' + lay.items.length + ' — ONE MORE OPENS THE GATE');
      return;
    }
    if (name === 'tool') {
      loadLevel(11, false); state.screen = 'play';
      var nextItem = greedyTour(6, true);
      if (nextItem) {
        var tpath = PP.findPath(state.layout.wall, state.layout.cols,
          state.layout.rows, state.player.x, state.player.y,
          nextItem.x, nextItem.y, blockedCells());
        if (tpath) {
          tpath.slice(0, Math.min(7, Math.max(0, tpath.length - 5))).forEach(function (c) {
            state.player.dir = [Math.sign(c[0] - state.player.x), Math.sign(c[1] - state.player.y)];
            state.player.x = c[0]; state.player.y = c[1];
            state.player.px = c[0]; state.player.py = c[1];
            state.catTrail.push([c[0], c[1]]);
            state.moves++; onEnterCell(c[0], c[1]);
          });
        }
      }
      state.medals = [3, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2];
      finishShot(Math.round(state.moves * 0.58), 61,
        collected() + '/' + state.layout.items.length +
        ' — ONE MORE OPENS THE GATE • PATROL +5s');
      return;
    }
    if (name === 'gate') {
      loadLevel(5, false); state.screen = 'play';
      state.medals = [3, 3, 2, 3, 2];
      greedyTour(6, true);
      var gpath = PP.findPath(state.layout.wall, state.layout.cols,
        state.layout.rows, state.player.x, state.player.y,
        state.layout.gate[0], state.layout.gate[1], blockedCells());
      if (gpath) gpath.slice(0, Math.max(0, gpath.length - 9)).forEach(function (c) {
        state.player.dir = [Math.sign(c[0] - state.player.x), Math.sign(c[1] - state.player.y)];
        state.player.x = c[0]; state.player.y = c[1];
        state.player.px = c[0]; state.player.py = c[1];
        state.catTrail.push([c[0], c[1]]); state.moves++; onEnterCell(c[0], c[1]);
      });
      finishShot(Math.round(state.moves * 0.58), 74, 'EXIT OPEN — RUN TO THE GATE!');
      return;
    }
    if (name === 'win') {
      loadLevel(11, false); state.screen = 'play';
      state.medals = [3, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2];
      state.totalStars = 29; state.totalScore = 26100;
      greedyTour(7, true);
      state.time = 318;
      state.fresh = 71;
      walkPathTo(state.layout.gate[0], state.layout.gate[1]);
      if (state.screen !== 'win') { state.time = 318; winLevel(); }
      framePatrol();
      return;
    }
    loadLevel(0, false);
    state.screen = 'title';
  }

  var params = new URLSearchParams(window.location.search);
  applyShotScenario(params.get('shot') || '');
  if (params.get('shot')) {
    state.msgUntil = performance.now() + 60000;
    requestAnimationFrame(function () { window.__shotReady = true; });
  }

  window.PasarPagi = {
    state: state, game: game, loadLevel: loadLevel, walkPathTo: walkPathTo,
    validateAll: function (modeId) {
      var m = PP.modeById(modeId || state.mode);
      return PP.LEVELS.map(function (level, i) {
        var layout = PP.buildLevel(level, i, m);
        return { level: i + 1, mode: m.id, solvable: PP.validateLayout(layout),
                 items: layout.items.length, floor: layout.floorCount,
                 spills: layout.spills.length,
                 quest: layout.quest ? layout.quest.id : null,
                 patrol: layout.patrol ? layout.patrol.route.length : 0 };
      });
    }
  };

  requestAnimationFrame(frame);
})();
