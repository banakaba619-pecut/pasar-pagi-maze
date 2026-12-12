// maze-generator.js — seeded market layout: stall walls, aisles, placement, paths.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};

  // Small deterministic RNG so a level is identical on every machine.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  PP.mulberry32 = mulberry32;

  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  PP.DIRS = DIRS;
  function key(x, y) { return x + ',' + y; }
  PP.cellKey = key;

  // Recursive-backtracker aisles, then braid loops so a wrong turn is a
  function carveAisles(cols, rows, braid, rand) {
    var wall = [];
    for (var y = 0; y < rows; y++) { wall.push(new Array(cols).fill(true)); }
    var stack = [[1, 1]];
    wall[1][1] = false;
    while (stack.length) {
      var cur = stack[stack.length - 1];
      var options = [];
      for (var i = 0; i < DIRS.length; i++) {
        var nx = cur[0] + DIRS[i][0] * 2, ny = cur[1] + DIRS[i][1] * 2;
        if (nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && wall[ny][nx]) {
          options.push([nx, ny, cur[0] + DIRS[i][0], cur[1] + DIRS[i][1]]);
        }
      }
      if (!options.length) { stack.pop(); continue; }
      var pick = options[Math.floor(rand() * options.length)];
      wall[pick[3]][pick[2]] = false;
      wall[pick[1]][pick[0]] = false;
      stack.push([pick[0], pick[1]]);
    }
    var opened = 0, guard = 0;
    while (opened < braid && guard++ < 400) {
      var bx = 1 + Math.floor(rand() * (cols - 2));
      var by = 1 + Math.floor(rand() * (rows - 2));
      if (!wall[by][bx]) continue;
      var horiz = !wall[by][bx - 1] && !wall[by][bx + 1];
      var vert = !wall[by - 1][bx] && !wall[by + 1][bx];
      if (horiz !== vert) { wall[by][bx] = false; opened++; }
    }
    return wall;
  }

  // Fast connectivity probe for densifyStalls: can start still reach every
  function allConnected(wall, cols, rows, sx, sy, floorTotal) {
    var seen = new Uint8Array(cols * rows);
    var stack = [sy * cols + sx];
    seen[sy * cols + sx] = 1;
    var reached = 0;
    while (stack.length) {
      var at = stack.pop(), x = at % cols, y = (at / cols) | 0;
      reached++;
      for (var i = 0; i < DIRS.length; i++) {
        var nx = x + DIRS[i][0], ny = y + DIRS[i][1];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        var n = ny * cols + nx;
        if (wall[ny][nx] || seen[n]) continue;
        seen[n] = 1;
        stack.push(n);
      }
    }
    return reached === floorTotal;
  }

  // Densify: drop extra stalls into the aisles. Candidates score for
  function densifyStalls(wall, cols, rows, count, rand, start, gate) {
    function protectedCell(x, y) {
      return Math.abs(x - start[0]) + Math.abs(y - start[1]) <= 1 ||
             Math.abs(x - gate[0]) + Math.abs(y - gate[1]) <= 1;
    }
    var floorTotal = 0, x, y;
    for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) {
      if (!wall[y][x]) floorTotal++;
    }
    var added = {};
    for (var n = 0; n < count; n++) {
      var candidates = [];
      for (y = 1; y < rows - 1; y++) for (x = 1; x < cols - 1; x++) {
        if (wall[y][x] || protectedCell(x, y)) continue;
        var deg = degree(wall, cols, rows, x, y);
        if (deg === 0) continue;
        var horiz = !wall[y][x - 1] && !wall[y][x + 1];
        var vert = !wall[y - 1][x] && !wall[y + 1][x];
        // length of the straight aisle run through this cell, both ways
        var run = 1, rx;
        for (rx = x - 1; rx >= 0 && !wall[y][rx]; rx--) run++;
        for (rx = x + 1; rx < cols && !wall[y][rx]; rx++) run++;
        var runV = 1, ry;
        for (ry = y - 1; ry >= 0 && !wall[ry][x]; ry--) runV++;
        for (ry = y + 1; ry < rows && !wall[ry][x]; ry++) runV++;
        var extraNeighbours = 0;
        for (var d = 0; d < DIRS.length; d++) {
          if (added[key(x + DIRS[d][0], y + DIRS[d][1])]) extraNeighbours++;
        }
        var score = rand() * 2.4 +
          (horiz && !vert ? 3 : 0) + (vert && !horiz ? 2.2 : 0) +
          (deg >= 3 ? 1.4 : 0) +
          Math.min(7, Math.max(run, runV)) * 0.42 +
          (extraNeighbours === 1 ? 0.5 : extraNeighbours > 1 ? -1.2 : 0) +
          (deg === 1 ? -6 : 0);
        candidates.push({ x: x, y: y, deg: deg, score: score });
      }
      candidates.sort(function (a, b) { return b.score - a.score; });
      var placed = false;
      // corridor cells first; dead-end tips only as a last resort
      for (var pass = 0; pass < 2 && !placed; pass++) {
        for (var i = 0; i < candidates.length; i++) {
          var c = candidates[i];
          if (pass === 0 && c.deg < 2) continue;
          if (pass === 1 && c.deg !== 1) continue;
          wall[c.y][c.x] = true;
          if (allConnected(wall, cols, rows, start[0], start[1], floorTotal - 1)) {
            floorTotal--;
            added[key(c.x, c.y)] = true;
            placed = true;
            break;
          }
          wall[c.y][c.x] = false;
        }
      }
      if (!placed) break;
    }
    return wall;
  }

  // Breadth-first distances over walkable cells; blocked holds extra "x,y" cells.
  function distances(wall, cols, rows, sx, sy, blocked) {
    var dist = {}, queue = [[sx, sy]];
    dist[key(sx, sy)] = 0;
    for (var head = 0; head < queue.length; head++) {
      var c = queue[head], d = dist[key(c[0], c[1])];
      for (var i = 0; i < DIRS.length; i++) {
        var nx = c[0] + DIRS[i][0], ny = c[1] + DIRS[i][1];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        if (wall[ny][nx] || dist[key(nx, ny)] !== undefined) continue;
        if (blocked && blocked[key(nx, ny)]) continue;
        dist[key(nx, ny)] = d + 1;
        queue.push([nx, ny]);
      }
    }
    return dist;
  }
  PP.distances = distances;

  // Shortest path as a list of cells (excluding start), or null when cut off.
  PP.findPath = function (wall, cols, rows, sx, sy, tx, ty, blocked) {
    var prev = {}, queue = [[sx, sy]];
    prev[key(sx, sy)] = null;
    for (var head = 0; head < queue.length; head++) {
      var c = queue[head];
      if (c[0] === tx && c[1] === ty) break;
      for (var i = 0; i < DIRS.length; i++) {
        var nx = c[0] + DIRS[i][0], ny = c[1] + DIRS[i][1];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        if (wall[ny][nx] || prev[key(nx, ny)] !== undefined) continue;
        if (blocked && blocked[key(nx, ny)] && !(nx === tx && ny === ty)) continue;
        prev[key(nx, ny)] = c;
        queue.push([nx, ny]);
      }
    }
    if (prev[key(tx, ty)] === undefined) return null;
    var path = [], at = [tx, ty];
    while (at && !(at[0] === sx && at[1] === sy)) { path.push(at); at = prev[key(at[0], at[1])]; }
    return path.reverse();
  };

  function floorCells(wall, cols, rows) {
    var cells = [];
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      if (!wall[y][x]) cells.push([x, y]);
    }
    return cells;
  }

  function degree(wall, cols, rows, x, y) {
    var n = 0;
    for (var i = 0; i < DIRS.length; i++) {
      var nx = x + DIRS[i][0], ny = y + DIRS[i][1];
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !wall[ny][nx]) n++;
    }
    return n;
  }

  // Spread picks far apart; nothing within 4 tiles of anything placed
  function spreadPicks(cells, distFromStart, count, taken, rand) {
    var picks = [];
    var avoid = Object.keys(taken).map(function (k) {
      var parts = k.split(',');
      return [Number(parts[0]), Number(parts[1])];
    });
    var pool = cells.filter(function (c) {
      if (taken[key(c[0], c[1])] || distFromStart[key(c[0], c[1])] < 6) return false;
      return avoid.every(function (a) {
        return Math.abs(c[0] - a[0]) + Math.abs(c[1] - a[1]) >= 4;
      });
    });
    while (picks.length < count && pool.length) {
      var best = null, bestScore = -1;
      for (var i = 0; i < pool.length; i++) {
        var c = pool[i];
        var tooClose = picks.some(function (p) {
          return Math.abs(c[0] - p[0]) + Math.abs(c[1] - p[1]) < 4;
        });
        if (tooClose) continue;
        var score = distFromStart[key(c[0], c[1])] + rand() * 4;
        for (var j = 0; j < picks.length; j++) {
          score += Math.min(24, Math.abs(c[0] - picks[j][0]) + Math.abs(c[1] - picks[j][1])) * 1.6;
        }
        if (score > bestScore) { bestScore = score; best = c; }
      }
      if (!best) break;
      picks.push(best);
      taken[key(best[0], best[1])] = true;
      pool = pool.filter(function (c) { return c !== best; });
    }
    return picks;
  }

  // Build one level layout, retrying seeds until the solvability proof passes.
  PP.buildLevel = function (level, levelIndex, mode) {
    for (var attempt = 0; attempt < 60; attempt++) {
      var layout = tryBuild(level, levelIndex, attempt, mode);
      if (layout && PP.validateLayout(layout)) return layout;
    }
    throw new Error('No solvable layout for level ' + (levelIndex + 1));
  };

  function tryBuild(level, levelIndex, attempt, mode) {
    var rand = mulberry32(level.seed + attempt * 7919);
    var cols = level.cols, rows = level.rows;
    var wall = carveAisles(cols, rows, level.braid, rand);
    var start = [1, 1];
    var gate = [cols - 2, rows - 2];
    wall[gate[1]][gate[0]] = false;
    densifyStalls(wall, cols, rows, level.stalls || 0, rand, start, gate);
    var dist = distances(wall, cols, rows, start[0], start[1], null);
    var cells = floorCells(wall, cols, rows);
    var taken = {};
    taken[key(start[0], start[1])] = true;
    taken[key(gate[0], gate[1])] = true;

    var spots = spreadPicks(cells, dist, level.items.length, taken, rand);
    if (spots.length < level.items.length) return null;
    var items = level.items.map(function (id, i) {
      return { id: id, x: spots[i][0], y: spots[i][1], got: false };
    });

    // Alley key + shortcut door (a stall wall between two aisles, so it
    var keyCell = null, door = null;
    if (level.key) {
      var keySpots = spreadPicks(cells, dist, 1, taken, rand);
      if (!keySpots.length) return null;
      keyCell = { x: keySpots[0][0], y: keySpots[0][1], got: false };
      var doorOptions = [];
      for (var y = 1; y < rows - 1; y++) for (var x = 1; x < cols - 1; x++) {
        if (!wall[y][x]) continue;
        var h = !wall[y][x - 1] && !wall[y][x + 1] && wall[y - 1][x] && wall[y + 1][x];
        var v = !wall[y - 1][x] && !wall[y + 1][x] && wall[y][x - 1] && wall[y][x + 1];
        if (h || v) {
          var saving = Math.abs((dist[key(x - 1, y)] || 0) - (dist[key(x + 1, y)] || 0)) +
                       Math.abs((dist[key(x, y - 1)] || 0) - (dist[key(x, y + 1)] || 0));
          doorOptions.push({ x: x, y: y, saving: saving });
        }
      }
      doorOptions.sort(function (a, b) { return b.saving - a.saving; });
      if (!doorOptions.length) return null;
      var chosen = doorOptions[Math.floor(rand() * Math.min(4, doorOptions.length))];
      door = { x: chosen.x, y: chosen.y, open: false };
    }

    // Cart lever + two arrangements on junctions; validateLayout proves
    var lever = null, cartSets = [[], []];
    if (level.lever) {
      var leverSpots = spreadPicks(cells, dist, 1, taken, rand);
      if (!leverSpots.length) return null;
      lever = { x: leverSpots[0][0], y: leverSpots[0][1] };
      var junctions = cells.filter(function (c) {
        return !taken[key(c[0], c[1])] && degree(wall, cols, rows, c[0], c[1]) >= 3 &&
               dist[key(c[0], c[1])] >= 8;
      });
      // A cart on the wrong junction can seal a branch, so each is only
      var targets = items.map(function (it) { return [it.x, it.y]; });
      if (keyCell) targets.push([keyCell.x, keyCell.y]);
      targets.push([lever.x, lever.y], gate);
      function cartsKeepReachable(set) {
        var blocked = {};
        set.forEach(function (c) { blocked[key(c.x, c.y)] = true; });
        var reach = distances(wall, cols, rows, start[0], start[1], blocked);
        return targets.every(function (t) {
          return reach[key(t[0], t[1])] !== undefined;
        });
      }
      for (var s = 0; s < 2; s++) {
        // shuffled junction order, greedy accept with the reachability proof
        var order = junctions.slice();
        for (var i = order.length - 1; i > 0; i--) {
          var j = Math.floor(rand() * (i + 1));
          var tmp = order[i]; order[i] = order[j]; order[j] = tmp;
        }
        for (var n = 0; n < order.length && cartSets[s].length < level.carts; n++) {
          var cell = order[n];
          if (taken[key(cell[0], cell[1])]) continue;
          var trial = cartSets[s].concat([{ x: cell[0], y: cell[1] }]);
          if (!cartsKeepReachable(trial)) continue;
          cartSets[s].push({ x: cell[0], y: cell[1] });
          taken[key(cell[0], cell[1])] = true;
        }
      }
      if (cartSets[0].length < level.carts || cartSets[1].length < level.carts) return null;
    }

    // Spilled-chili puddles (+3s). Morning Rush spills two more; placed
    var spills = [];
    var spillCount = level.spills + (mode ? mode.extraSpills : 0);
    if (spillCount) {
      var spillPool = cells.filter(function (c) {
        return !taken[key(c[0], c[1])] && dist[key(c[0], c[1])] >= 5;
      });
      for (var p = 0; p < spillCount && spillPool.length; p++) {
        var at = spillPool.splice(Math.floor(rand() * spillPool.length), 1)[0];
        spills.push({ x: at[0], y: at[1], hit: false });
        taken[key(at[0], at[1])] = true;
      }
    }

    // Vendor bonus quest: one extra treat (mango unless listed) off the
    var questPool = ['mango', 'coffee', 'lime', 'egg', 'tomato', 'fish',
      'rice', 'banana', 'coconut', 'chili'];
    var questId = questPool.filter(function (id) {
      return level.items.indexOf(id) < 0;
    })[0];
    var reachBoth = [0, 1].map(function (s) {
      var blocked = {};
      cartSets[s].forEach(function (c) { blocked[key(c.x, c.y)] = true; });
      return distances(wall, cols, rows, start[0], start[1], blocked);
    });
    var questCells = cells.filter(function (c) {
      return !taken[key(c[0], c[1])] && dist[key(c[0], c[1])] >= 6 &&
        reachBoth[0][key(c[0], c[1])] !== undefined &&
        reachBoth[1][key(c[0], c[1])] !== undefined;
    });
    if (!questCells.length) return null;
    var questBest = null, questScore = -1;
    questCells.forEach(function (c) {
      var nearest = Infinity;
      items.forEach(function (it) {
        nearest = Math.min(nearest, Math.abs(it.x - c[0]) + Math.abs(it.y - c[1]));
      });
      nearest = Math.min(nearest,
        Math.abs(gate[0] - c[0]) + Math.abs(gate[1] - c[1]),
        Math.abs(start[0] - c[0]) + Math.abs(start[1] - c[1]));
      // keep the treat clear of the tools, so its label never sits on theirs
      [keyCell, lever, door].forEach(function (tool) {
        if (tool) nearest = Math.min(nearest,
          Math.abs(tool.x - c[0]) + Math.abs(tool.y - c[1]));
      });
      var score = Math.min(nearest, 9) * 2 + dist[key(c[0], c[1])] * 0.35 + rand() * 5;
      if (score > questScore) { questScore = score; questBest = c; }
    });
    var quest = { id: questId, x: questBest[0], y: questBest[1], got: false, bonus: 500 };

    // Patrol cart: a gerobak loops a fixed route between two far aisles,
    var patrol = null;
    if (level.patrol) {
      var pBlocked = {};
      pBlocked[key(start[0], start[1])] = true;
      pBlocked[key(gate[0], gate[1])] = true;
      cartSets.forEach(function (set) {
        set.forEach(function (c) { pBlocked[key(c.x, c.y)] = true; });
      });
      if (door) pBlocked[key(door.x, door.y)] = true;
      function farthest(from, distMap) {
        var best = null, bestD = -1;
        cells.forEach(function (c) {
          if (pBlocked[key(c[0], c[1])] || taken[key(c[0], c[1])]) return;
          var d = distMap[key(c[0], c[1])];
          if (d !== undefined && d > bestD) { bestD = d; best = c; }
        });
        return best;
      }
      var pA = farthest(start, dist);
      if (!pA) return null;
      var distA = distances(wall, cols, rows, pA[0], pA[1], pBlocked);
      // far endpoint ~22 aisles away: a readable loop, not the whole map
      var pB = null, pBest = -Infinity;
      cells.forEach(function (c) {
        if (pBlocked[key(c[0], c[1])] || taken[key(c[0], c[1])]) return;
        var d = distA[key(c[0], c[1])];
        if (d === undefined || d < 14) return;
        var score = -Math.abs(d - 22) * 2 + Math.min(20, dist[key(c[0], c[1])] || 0) * 0.3;
        if (score > pBest) { pBest = score; pB = c; }
      });
      if (!pB) return null;
      var route = PP.findPath(wall, cols, rows, pA[0], pA[1], pB[0], pB[1], pBlocked);
      if (!route || route.length < 13) return null;
      patrol = { route: [[pA[0], pA[1]]].concat(route), speed: 1.5 };
    }

    return {
      level: level, index: levelIndex, cols: cols, rows: rows, wall: wall,
      start: start, gate: gate, items: items, keyCell: keyCell, door: door,
      lever: lever, cartSets: cartSets, spills: spills, quest: quest, patrol: patrol,
      floorCount: cells.length + (door ? 1 : 0)
    };
  }

  // Solvability proof: with the shortcut shut and carts in either arrangement,
  PP.validateLayout = function (layout) {
    var targets = layout.items.map(function (it) { return [it.x, it.y]; });
    if (layout.quest) targets.push([layout.quest.x, layout.quest.y]);
    if (layout.keyCell) targets.push([layout.keyCell.x, layout.keyCell.y]);
    if (layout.lever) targets.push([layout.lever.x, layout.lever.y]);
    targets.push(layout.gate);
    // patrol route proof: long enough to read, every cell a real aisle,
    if (layout.level.patrol) {
      if (!layout.patrol || layout.patrol.route.length < 14) return false;
      for (var pi = 0; pi < layout.patrol.route.length; pi++) {
        var pc = layout.patrol.route[pi];
        if (layout.wall[pc[1]][pc[0]]) return false;
        if ((pc[0] === layout.start[0] && pc[1] === layout.start[1]) ||
            (pc[0] === layout.gate[0] && pc[1] === layout.gate[1])) return false;
        if (pi && Math.abs(pc[0] - layout.patrol.route[pi - 1][0]) +
                Math.abs(pc[1] - layout.patrol.route[pi - 1][1]) !== 1) return false;
      }
    } else if (layout.patrol) return false;
    for (var s = 0; s < 2; s++) {
      var blocked = {};
      layout.cartSets[s].forEach(function (c) { blocked[key(c.x, c.y)] = true; });
      var dist = distances(layout.wall, layout.cols, layout.rows,
        layout.start[0], layout.start[1], blocked);
      for (var i = 0; i < targets.length; i++) {
        if (dist[key(targets[i][0], targets[i][1])] === undefined) return false;
      }
    }
    return true;
  };
})();
