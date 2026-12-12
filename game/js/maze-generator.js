// maze-generator.js — seeded market layout: stall walls, aisles, placement, paths.
// Guarantees a solvable morning: every ingredient, key, lever and the gate is
// reachable in both cart states before a layout is accepted.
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

  // Recursive-backtracker aisles between stall blocks, then braid a few loops
  // so a wrong turn is a detour, not always a dead end.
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

  // Spread picks far apart: each next spot maximises its distance to the rest.
  function spreadPicks(cells, distFromStart, count, taken, rand) {
    var picks = [];
    var pool = cells.filter(function (c) {
      return !taken[key(c[0], c[1])] && distFromStart[key(c[0], c[1])] >= 6;
    });
    while (picks.length < count && pool.length) {
      var best = null, bestScore = -1;
      for (var i = 0; i < pool.length; i++) {
        var c = pool[i];
        var score = distFromStart[key(c[0], c[1])] + rand() * 4;
        for (var j = 0; j < picks.length; j++) {
          score += Math.min(24, Math.abs(c[0] - picks[j][0]) + Math.abs(c[1] - picks[j][1])) * 1.6;
        }
        if (score > bestScore) { bestScore = score; best = c; }
      }
      picks.push(best);
      taken[key(best[0], best[1])] = true;
      pool = pool.filter(function (c) { return c !== best; });
    }
    return picks;
  }

  // Build one level layout, retrying seeds until the solvability proof passes.
  PP.buildLevel = function (level, levelIndex) {
    for (var attempt = 0; attempt < 60; attempt++) {
      var layout = tryBuild(level, levelIndex, attempt);
      if (layout && PP.validateLayout(layout)) return layout;
    }
    throw new Error('No solvable layout for level ' + (levelIndex + 1));
  };

  function tryBuild(level, levelIndex, attempt) {
    var rand = mulberry32(level.seed + attempt * 7919);
    var cols = level.cols, rows = level.rows;
    var wall = carveAisles(cols, rows, level.braid, rand);
    var start = [1, 1];
    var gate = [cols - 2, rows - 2];
    wall[gate[1]][gate[0]] = false;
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

    // Alley key + shortcut door: the door is a stall wall between two aisles,
    // so it only ever shortens a route; the key waits somewhere worth visiting.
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

    // Cart lever + two cart arrangements. Carts sit on junctions (loops), and
    // validateLayout proves both arrangements keep every target reachable.
    var lever = null, cartSets = [[], []];
    if (level.lever) {
      var leverSpots = spreadPicks(cells, dist, 1, taken, rand);
      if (!leverSpots.length) return null;
      lever = { x: leverSpots[0][0], y: leverSpots[0][1] };
      var junctions = cells.filter(function (c) {
        return !taken[key(c[0], c[1])] && degree(wall, cols, rows, c[0], c[1]) >= 3 &&
               dist[key(c[0], c[1])] >= 8;
      });
      for (var s = 0; s < 2; s++) {
        for (var n = 0; n < level.carts && junctions.length; n++) {
          var idx = Math.floor(rand() * junctions.length);
          var cell = junctions.splice(idx, 1)[0];
          cartSets[s].push({ x: cell[0], y: cell[1] });
          taken[key(cell[0], cell[1])] = true;
        }
      }
      if (cartSets[0].length < level.carts || cartSets[1].length < level.carts) return null;
    }

    // Spilled-chili puddles: a wrong turn you can see, costing +3 seconds.
    var spills = [];
    if (level.spills) {
      var spillPool = cells.filter(function (c) {
        return !taken[key(c[0], c[1])] && dist[key(c[0], c[1])] >= 5;
      });
      for (var p = 0; p < level.spills && spillPool.length; p++) {
        var at = spillPool.splice(Math.floor(rand() * spillPool.length), 1)[0];
        spills.push({ x: at[0], y: at[1], hit: false });
        taken[key(at[0], at[1])] = true;
      }
    }

    return {
      level: level, index: levelIndex, cols: cols, rows: rows, wall: wall,
      start: start, gate: gate, items: items, keyCell: keyCell, door: door,
      lever: lever, cartSets: cartSets, spills: spills,
      floorCount: cells.length + (door ? 1 : 0)
    };
  }

  // Solvability proof: with the shortcut shut and carts in either arrangement,
  // start can still reach every ingredient, the key, the lever and the gate.
  PP.validateLayout = function (layout) {
    var targets = layout.items.map(function (it) { return [it.x, it.y]; });
    if (layout.keyCell) targets.push([layout.keyCell.x, layout.keyCell.y]);
    if (layout.lever) targets.push([layout.lever.x, layout.lever.y]);
    targets.push(layout.gate);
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
