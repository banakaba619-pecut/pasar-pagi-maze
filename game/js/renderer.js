// renderer.js — all Pasar Pagi drawing: daylight market, stall maze, HUD,
// filling minimap, banners and screens. Pure canvas, every shape procedural.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};

  PP.VIEW = { W: 1280, H: 800, mazeX: 22, mazeY: 94, mazeW: 876, mazeH: 650, panelX: 916, panelW: 342 };
  var AWNINGS = [
    ['#e63946', '#fff1d6'], ['#2a9d8f', '#e9fff8'], ['#f4a261', '#fff3e0'],
    ['#4361ee', '#e3ecff'], ['#ef476f', '#ffe5ec'], ['#06d6a0', '#eafff5'],
    ['#ffbe0b', '#fff6d8'], ['#8338ec', '#f0e6ff']
  ];
  var INK = '#3d2408';

  function hash(x, y, s) {
    var n = Math.sin(x * 127.1 + y * 311.7 + (s || 0) * 74.7) * 43758.5453;
    return n - Math.floor(n);
  }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function text(ctx, str, x, y, size, color, align, weight) {
    ctx.font = (weight || 800) + ' ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = color || INK;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }
  function pill(ctx, str, cx, cy, size, bg, fg) {
    ctx.font = '800 ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
    var w = ctx.measureText(str).width + 16;
    ctx.fillStyle = bg; rr(ctx, cx - w / 2, cy - size * 0.78, w, size * 1.56, size * 0.78); ctx.fill();
    text(ctx, str, cx, cy + 1, size, fg, 'center');
    return w;
  }
  PP.drawText = text; PP.roundRect = rr; PP.pill = pill;

  // A pill whose centre is clamped so the whole label stays inside the
  // board frame — edge labels (CART, KEY, SHORTCUT…) never protrude.
  function boardPill(ctx, str, cx, cy, size, bg, fg, geo, layout) {
    ctx.font = '800 ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
    var half = (ctx.measureText(str).width + 16) / 2;
    var left = geo.ox + 4, right = geo.ox + layout.cols * geo.tile - 4;
    var clamped = Math.min(Math.max(cx, left + half), right - half);
    return pill(ctx, str, clamped, cy, size, bg, fg);
  }

  PP.tileGeometry = function (layout) {
    var v = PP.VIEW;
    var tile = Math.floor(Math.min(v.mazeW / layout.cols, v.mazeH / layout.rows));
    return {
      tile: tile,
      ox: v.mazeX + Math.floor((v.mazeW - tile * layout.cols) / 2),
      oy: v.mazeY + Math.floor((v.mazeH - tile * layout.rows) / 2)
    };
  };

  // ---- ingredient icons, drawn the same in the maze and the checklist ----
  PP.drawIngredient = function (ctx, id, cx, cy, r) {
    var c = PP.INGREDIENTS[id];
    ctx.save(); ctx.translate(cx, cy);
    ctx.lineWidth = Math.max(2, r * 0.14); ctx.strokeStyle = c.dark; ctx.fillStyle = c.color;
    if (id === 'chili') {
      ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.5);
      ctx.quadraticCurveTo(r * 0.9, -r * 0.2, r * 0.55, r * 0.85);
      ctx.quadraticCurveTo(-r * 0.1, r * 0.35, -r * 0.7, -r * 0.5); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#2d9d4e'; ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.5); ctx.quadraticCurveTo(-r * 0.9, -r * 0.95, -r * 0.35, -r * 0.9); ctx.stroke();
    } else if (id === 'coconut' || id === 'coffee') {
      ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c.dark;
      [[-0.3, -0.25], [0.28, -0.3], [0, 0.25]].forEach(function (p) {
        ctx.beginPath(); ctx.arc(p[0] * r, p[1] * r, r * 0.13, 0, 7); ctx.fill();
      });
      if (id === 'coffee') {
        ctx.strokeStyle = '#e8c39e'; ctx.beginPath();
        ctx.moveTo(0, -r * 0.8); ctx.quadraticCurveTo(r * 0.45, 0, 0, r * 0.8); ctx.stroke();
      }
    } else if (id === 'banana') {
      ctx.beginPath(); ctx.moveTo(-r * 0.85, -r * 0.55);
      ctx.quadraticCurveTo(-r * 0.2, r * 0.95, r * 0.9, r * 0.25);
      ctx.quadraticCurveTo(r * 0.1, r * 0.55, -r * 0.55, -r * 0.75); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (id === 'egg') {
      ctx.beginPath(); ctx.ellipse(0, 0, r * 0.62, r * 0.85, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.arc(0, r * 0.15, r * 0.34, 0, 7); ctx.fill();
    } else if (id === 'tomato' || id === 'mango' || id === 'lime') {
      ctx.beginPath(); ctx.arc(0, r * 0.1, r * 0.8, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2d9d4e';
      ctx.beginPath(); ctx.ellipse(r * 0.25, -r * 0.75, r * 0.42, r * 0.2, -0.5, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.2, r * 0.2, 0, 7); ctx.fill();
    } else if (id === 'fish') {
      ctx.beginPath(); ctx.moveTo(-r * 0.95, 0);
      ctx.quadraticCurveTo(-r * 0.2, -r * 0.75, r * 0.55, 0);
      ctx.quadraticCurveTo(-r * 0.2, r * 0.75, -r * 0.95, 0); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.5, 0); ctx.lineTo(r * 0.95, -r * 0.55);
      ctx.lineTo(r * 0.95, r * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-r * 0.55, -r * 0.12, r * 0.11, 0, 7); ctx.fill();
    } else if (id === 'rice') {
      ctx.beginPath(); ctx.moveTo(-r * 0.7, r * 0.85); ctx.lineTo(-r * 0.5, -r * 0.55);
      ctx.quadraticCurveTo(0, -r * 0.95, r * 0.5, -r * 0.55); ctx.lineTo(r * 0.7, r * 0.85);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = c.dark; ctx.beginPath();
      ctx.moveTo(-r * 0.52, -r * 0.3); ctx.lineTo(r * 0.52, -r * 0.3); ctx.stroke();
      text(ctx, 'RICE', 0, r * 0.35, Math.max(8, r * 0.42), c.dark, 'center');
    }
    ctx.restore();
  };

  function drawSky(ctx, state, now) {
    var level = state.layout.level;
    var grad = ctx.createLinearGradient(0, 0, 0, 92);
    grad.addColorStop(0, level.sky[0]); grad.addColorStop(1, level.sky[1]);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, PP.VIEW.W, 92);
    var sunX = 90 + level.sun * 1060, sunY = 62 - level.sun * 34;
    ctx.fillStyle = 'rgba(255,214,64,0.35)';
    ctx.beginPath(); ctx.arc(sunX, sunY, 44, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f4a261'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    [[210, 30], [560, 22], [980, 34]].forEach(function (p, i) {
      var cx = p[0] + Math.sin(now / 4000 + i * 2) * 14;
      ctx.beginPath();
      ctx.ellipse(cx, p[1], 46, 14, 0, 0, 7);
      ctx.ellipse(cx + 30, p[1] + 4, 34, 11, 0, 0, 7);
      ctx.fill();
    });
    ctx.strokeStyle = 'rgba(61,36,8,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    for (var i = 0; i < 4; i++) {
      var bx = ((now / 55 + i * 330) % 1420) - 70;
      var by = 24 + i * 11 + Math.sin(now / 300 + i) * 3;
      var flap = Math.sin(now / 130 + i * 1.7) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap); ctx.stroke();
    }
  }

  function formatTime(seconds) {
    var s = Math.max(0, Math.floor(seconds));
    return (s < 600 ? '0' : '') + Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
  }
  PP.formatTime = formatTime;

  // A par-pace bar: how much of the 3-star budget this run has spent.
  // Teal while comfortable, amber as par approaches, solid red once over —
  // the right-hand end of the track IS par, so a full bar means over.
  function drawParBar(ctx, x, y, w, frac) {
    ctx.fillStyle = '#e8dcc0'; rr(ctx, x, y, w, 9, 4.5); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 1.4; ctx.stroke();
    var fill = Math.max(0, Math.min(1, frac));
    if (fill > 0.01) {
      ctx.fillStyle = frac > 1 ? '#c0392b' : frac > 0.72 ? '#e07b00' : '#2a9d8f';
      rr(ctx, x + 1, y + 1, Math.max(7, (w - 2) * fill), 7, 3.5); ctx.fill();
    }
    // par tick at the track's end
    ctx.fillStyle = '#7c4a21'; ctx.fillRect(x + w - 2.5, y - 1.5, 2.5, 12);
  }

  function drawTopBar(ctx, state, now) {
    drawSky(ctx, state, now);
    pill(ctx, 'PASAR PAGI · BASKET RUN', 196, 46, 21, 'rgba(61,36,8,0.88)', '#ffe9b8');
    var level = state.layout.level;
    var mode = PP.modeById(state.mode);
    var par = PP.parFor(level, mode);
    var boxes = [
      ['LEVEL', (state.levelIdx + 1) + ' / ' + PP.LEVELS.length, null],
      ['TIME / PAR', formatTime(state.time), state.time / par.parTime],
      ['MOVES / PAR', String(state.moves), state.moves / par.parMoves]
    ];
    boxes.forEach(function (b, i) {
      var x = 430 + i * 178;
      ctx.fillStyle = 'rgba(255,250,235,0.94)'; rr(ctx, x, 12, 164, 68, 14); ctx.fill();
      ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, b[0], x + 82, 27, 14.5, '#9a5b13', 'center');
      text(ctx, b[1], x + 82, 51, 30, INK, 'center');
      if (b[2] === null) {
        // current star pace if the run ended right now
        drawStars(ctx, x + 82, 70, PP.starsFor(level, state.time, state.moves, mode), 6.5);
      } else {
        drawParBar(ctx, x + 16, 66, 132, b[2]);
      }
    });
    text(ctx, state.layout.level.title + ' · ' + state.layout.level.local,
      1258, 30, 17, 'rgba(61,36,8,0.85)', 'right');
    // difficulty mode pill, always in the HUD
    var modeColors = { santai: '#1e9e57', pasar: '#7c4a21', rush: '#c0392b' };
    var modePills = { santai: 'MODE: SANTAI · EASY',
      pasar: 'MODE: PASAR PAGI · NORMAL', rush: 'MODE: MORNING RUSH · SCORE ×2' };
    pill(ctx, modePills[mode.id], 1146, 62, 15, modeColors[mode.id], '#ffffff');
  }

  // One wooden crate with a pyramid of fruit, sitting on the counter front.
  function drawCrate(ctx, x, y, tile, fruit, dark) {
    var w = tile * 0.4, h = tile * 0.3, top = y + tile * 0.56;
    var fr = Math.max(2.2, tile * 0.068);
    // fruit pyramid: rows of 3, 2, 1 peeking over the crate rim
    var rows = [[0.55, 3], [0.47, 2], [0.395, 1]];
    rows.forEach(function (row) {
      for (var i = 0; i < row[1]; i++) {
        var fx = x + w / 2 + (i - (row[1] - 1) / 2) * fr * 1.85;
        var fy = y + tile * row[0];
        ctx.fillStyle = fruit;
        ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.fill();
        ctx.strokeStyle = dark; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.beginPath(); ctx.arc(fx - fr * 0.32, fy - fr * 0.34, fr * 0.3, 0, 7); ctx.fill();
      }
    });
    // crate body with slats
    ctx.fillStyle = '#c98a4b'; rr(ctx, x, top, w, h, 3); ctx.fill();
    ctx.strokeStyle = '#7c4a21'; ctx.lineWidth = Math.max(1.4, tile * 0.03); ctx.stroke();
    ctx.strokeStyle = 'rgba(124,74,33,0.75)'; ctx.lineWidth = Math.max(1.2, tile * 0.026);
    ctx.beginPath();
    ctx.moveTo(x + 2, top + h * 0.38); ctx.lineTo(x + w - 2, top + h * 0.38);
    ctx.moveTo(x + 2, top + h * 0.72); ctx.lineTo(x + w - 2, top + h * 0.72);
    ctx.moveTo(x + w * 0.14, top + 2); ctx.lineTo(x + w * 0.14, top + h - 2);
    ctx.moveTo(x + w * 0.86, top + 2); ctx.lineTo(x + w * 0.86, top + h - 2);
    ctx.stroke();
    ctx.fillStyle = '#8a5527'; ctx.fillRect(x, top, w, Math.max(2.5, tile * 0.055));
  }

  // A tied grain sack for stalls without crates.
  function drawSack(ctx, x, y, tile, cx, cy) {
    var sx = x + tile * (0.3 + hash(cx, cy, 17) * 0.4);
    var bodyY = y + tile * 0.68;
    ctx.fillStyle = '#e3c98f';
    ctx.beginPath();
    ctx.moveTo(sx - tile * 0.09, y + tile * 0.44);
    ctx.quadraticCurveTo(sx - tile * 0.26, y + tile * 0.58, sx - tile * 0.24, bodyY);
    ctx.quadraticCurveTo(sx - tile * 0.22, y + tile * 0.9, sx, y + tile * 0.9);
    ctx.quadraticCurveTo(sx + tile * 0.22, y + tile * 0.9, sx + tile * 0.24, bodyY);
    ctx.quadraticCurveTo(sx + tile * 0.26, y + tile * 0.58, sx + tile * 0.09, y + tile * 0.44);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a97e3f'; ctx.lineWidth = Math.max(1.4, tile * 0.03); ctx.stroke();
    // tied neck + knot
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath(); ctx.ellipse(sx, y + tile * 0.43, tile * 0.11, tile * 0.07, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a6d3b'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx - tile * 0.05, y + tile * 0.4); ctx.lineTo(sx - tile * 0.14, y + tile * 0.32);
    ctx.moveTo(sx + tile * 0.05, y + tile * 0.4); ctx.lineTo(sx + tile * 0.15, y + tile * 0.33);
    ctx.stroke();
    // stitched patch
    ctx.fillStyle = 'rgba(255,248,231,0.85)';
    rr(ctx, sx - tile * 0.13, y + tile * 0.66, tile * 0.26, tile * 0.15, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(169,126,63,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = '#b5651d';
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(sx - tile * 0.07 + i * tile * 0.07, y + tile * 0.735, Math.max(1.3, tile * 0.028), 0, 7);
      ctx.fill();
    }
  }

  function drawStall(ctx, x, y, tile, cx, cy, now) {
    var pair = AWNINGS[Math.floor(hash(cx, cy, 3) * AWNINGS.length)];
    // soft contact shadow pooling at the stall foot (the cast shadow onto
    // the aisle below is laid down in drawMaze before any stall is drawn)
    ctx.fillStyle = 'rgba(90,45,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(x + tile / 2 + 3, y + tile * 0.97, tile * 0.52, tile * 0.13, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(90,45,0,0.22)';
    rr(ctx, x + 3, y + tile * 0.62, tile - 4, tile * 0.38, 5); ctx.fill();
    // wooden counter
    ctx.fillStyle = '#a9713d'; rr(ctx, x + 2, y + tile * 0.52, tile - 4, tile * 0.46, 4); ctx.fill();
    ctx.fillStyle = '#8a5527'; ctx.fillRect(x + 2, y + tile * 0.52, tile - 4, Math.max(3, tile * 0.09));
    // Roof variety: ~a third of stalls trade under a big market umbrella
    // (payung) instead of a striped awning; counter + goods stay in front,
    // so the tile still reads instantly as a solid stall wall.
    var lift = Math.sin(now / 650 + cx * 0.7 + cy * 1.3) * tile * 0.012;
    if (hash(cx, cy, 23) < 0.3) {
      var ucx = x + tile / 2, ucy = y + tile * 0.3 + lift;
      var urx = tile * 0.56, ury = tile * 0.29;
      // pole dropping from the canopy centre into the counter
      ctx.strokeStyle = '#7c4a21'; ctx.lineWidth = Math.max(2.4, tile * 0.055);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ucx, ucy);
      ctx.lineTo(ucx, y + tile * 0.8); ctx.stroke();
      // segmented canopy seen from above: alternating wedges of the
      // stall's two colours, scalloped all round the rim
      var wedges = 8;
      for (var wI = 0; wI < wedges; wI++) {
        var a0 = wI * Math.PI * 2 / wedges;
        var a1 = (wI + 1) * Math.PI * 2 / wedges;
        ctx.fillStyle = pair[wI % 2];
        ctx.beginPath();
        ctx.moveTo(ucx, ucy);
        ctx.ellipse(ucx, ucy, urx, ury, 0, a0, a1);
        ctx.closePath(); ctx.fill();
      }
      for (var sI = 0; sI < wedges; sI++) {
        var mid = (sI + 0.5) * Math.PI * 2 / wedges;
        ctx.fillStyle = pair[sI % 2];
        ctx.beginPath();
        ctx.arc(ucx + Math.cos(mid) * urx * 0.98, ucy + Math.sin(mid) * ury * 0.98,
          tile * 0.07, 0, 7);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(61,36,8,0.45)'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(ucx, ucy, urx, ury, 0, 0, 7); ctx.stroke();
      // hub + finial knob at the centre
      ctx.fillStyle = '#7c4a21';
      ctx.beginPath(); ctx.arc(ucx, ucy, tile * 0.055, 0, 7); ctx.fill();
      ctx.fillStyle = pair[0];
      ctx.beginPath(); ctx.arc(ucx, ucy - tile * 0.02, tile * 0.045, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(61,36,8,0.5)'; ctx.lineWidth = 1.3; ctx.stroke();
    } else {
      // striped awning, gently breathing in the morning breeze
      var stripes = 5, sw = tile / stripes;
      for (var s = 0; s < stripes; s++) {
        ctx.fillStyle = pair[s % 2];
        ctx.beginPath();
        ctx.moveTo(x + s * sw, y + 2 + lift);
        ctx.lineTo(x + (s + 1) * sw, y + 2 + lift);
        ctx.lineTo(x + (s + 1) * sw + tile * 0.05, y + tile * 0.42);
        ctx.arc(x + (s + 0.5) * sw + tile * 0.025, y + tile * 0.42, sw * 0.52, 0, Math.PI);
        ctx.lineTo(x + s * sw - tile * 0.02, y + tile * 0.42);
        ctx.closePath(); ctx.fill();
      }
    }
    // the awning's soft shadow falls across the top of the counter
    ctx.fillStyle = 'rgba(90,45,0,0.20)';
    ctx.beginPath();
    ctx.ellipse(x + tile / 2, y + tile * 0.52, tile * 0.5, tile * 0.09, 0, 0, 7);
    ctx.fill();
    // goods on the counter front: ~45% two fruit crates, most of the
    // rest a grain sack, a few keep produce dots.
    var roll = hash(cx, cy, 11);
    if (roll < 0.45) {
      var fruits = [
        ['#ff9f1c', '#c96a00'], ['#e63946', '#9d1b28'], ['#7bc950', '#2d7a3e'],
        ['#ffd23f', '#c79400'], ['#ff5964', '#c22f3d']
      ];
      var fruit = fruits[Math.floor(hash(cx, cy, 13) * fruits.length)];
      drawCrate(ctx, x + tile * 0.06, y, tile, fruit[0], fruit[1]);
      drawCrate(ctx, x + tile * 0.54, y, tile, fruit[0], fruit[1]);
    } else if (roll < 0.8) {
      drawSack(ctx, x, y, tile, cx, cy);
    } else {
      var produce = ['#e63946', '#ffb703', '#80ed99', '#ff8fa3', '#4cc9f0'];
      for (var i = 0; i < 4; i++) {
        ctx.fillStyle = produce[Math.floor(hash(cx * 4 + i, cy, 7) * produce.length)];
        ctx.beginPath();
        ctx.arc(x + tile * (0.2 + i * 0.2), y + tile * 0.47, Math.max(2.4, tile * 0.085), 0, 7);
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(61,36,8,0.35)'; ctx.lineWidth = 1.4;
    rr(ctx, x + 1, y + 1, tile - 2, tile - 2, 5); ctx.stroke();
  }

  // Three-step aisle read, mirroring the minimap: unexplored beige,
  // explored pale cream, walked warm gold with footprints. Every aisle is
  // 2x2 rounded paving stones over grout that deepens with the step.
  function drawFloor(ctx, x, y, tile, cx, cy, state) {
    var key = cx + ',' + cy;
    var walked = state && state.trail && state.trail[key];
    var explored = state && state.explored && state.explored[key];
    var grout = walked ? '#d99a2b' : explored ? '#ecd9a8' : '#dfb877';
    var stoneA = walked ? '#f6c453' : explored ? '#fff6dd' : '#f7dcab';
    var stoneB = walked ? '#eeb53e' : explored ? '#ffefc4' : '#f0cb8e';
    ctx.fillStyle = grout;
    ctx.fillRect(x, y, tile, tile);
    var half = tile / 2, inset = Math.max(1.6, tile * 0.045);
    for (var sy = 0; sy < 2; sy++) for (var sx = 0; sx < 2; sx++) {
      var checker = (cx * 2 + sx + cy * 2 + sy) % 2;
      // slight per-stone tint jitter so the paving is not a flat grid
      var jitter = hash(cx * 2 + sx, cy * 2 + sy, 5);
      ctx.fillStyle = checker ? stoneA : stoneB;
      rr(ctx, x + sx * half + inset, y + sy * half + inset,
        half - inset * 2, half - inset * 2, Math.max(3, tile * 0.09));
      ctx.fill();
      if (jitter > 0.72) {
        ctx.fillStyle = walked ? 'rgba(255,240,200,0.35)' : 'rgba(255,255,255,0.28)';
        rr(ctx, x + sx * half + inset + 2, y + sy * half + inset + 2,
          half - inset * 2 - 4, (half - inset * 2) * 0.42, Math.max(2, tile * 0.06));
        ctx.fill();
      } else if (jitter < 0.2) {
        ctx.fillStyle = 'rgba(160,105,45,0.16)';
        ctx.beginPath();
        ctx.arc(x + (sx + 0.5) * half, y + (sy + 0.55) * half,
          Math.max(1.4, tile * 0.045), 0, 7);
        ctx.fill();
      }
    }
    if (walked) {
      // a pair of small brown footprints, hash-rotated per tile
      var ang = hash(cx, cy, 21) * Math.PI;
      var dx = Math.cos(ang), dy = Math.sin(ang);
      var px = -dy, py = dx;
      ctx.fillStyle = 'rgba(122,72,20,0.55)';
      [-1, 1].forEach(function (side) {
        var fx = x + tile / 2 + dx * side * tile * 0.13 + px * side * tile * 0.11;
        var fy = y + tile / 2 + dy * side * tile * 0.13 + py * side * tile * 0.11;
        ctx.beginPath();
        ctx.ellipse(fx, fy, Math.max(2.4, tile * 0.105), Math.max(1.4, tile * 0.055), ang, 0, 7);
        ctx.fill();
      });
      ctx.strokeStyle = 'rgba(180,110,20,0.45)'; ctx.lineWidth = 1.4;
      ctx.strokeRect(x + 0.7, y + 0.7, tile - 1.4, tile - 1.4);
    } else {
      ctx.strokeStyle = 'rgba(170,115,50,0.16)'; ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);
    }
  }

  // The market gate: a chunky archway wider than its tile — posts, curved
  // red-tile roof, lanterns, bunting — the board's most prominent structure,
  // drawn after the stalls so it deliberately overlaps its neighbours.
  function drawGate(ctx, state, geo, now) {
    var g = state.layout.gate, tile = geo.tile;
    var x = geo.ox + g[0] * tile, y = geo.oy + g[1] * tile;
    var cx = x + tile / 2;
    var open = state.gateOpen;
    // broad soft shadow under the whole archway, offset with the sun
    ctx.fillStyle = 'rgba(90,45,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(cx + tile * 0.14, y + tile * 1.06, tile * 1.02, tile * 0.24, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(90,45,0,0.20)';
    ctx.beginPath();
    ctx.ellipse(cx + tile * 0.08, y + tile * 1.02, tile * 0.78, tile * 0.17, 0, 0, 7);
    ctx.fill();
    if (open) {
      var glow = 0.5 + Math.sin(now / 240) * 0.18;
      ctx.fillStyle = 'rgba(46,204,113,' + glow + ')';
      rr(ctx, x - tile * 0.34, y - tile * 0.3, tile * 1.68, tile * 1.42, 14); ctx.fill();
      // pool of green light spilling onto the floor in front
      ctx.fillStyle = 'rgba(46,204,113,0.4)';
      ctx.beginPath();
      ctx.ellipse(cx, y + tile * 1.08, tile * 0.88, tile * 0.3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(180,255,205,0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, y + tile * 1.04, tile * 0.55, tile * 0.19, 0, 0, 7); ctx.fill();
    }
    // opening behind the doors
    ctx.fillStyle = open ? '#eaffea' : '#ffe3e3';
    rr(ctx, x - tile * 0.04, y + tile * 0.04, tile * 1.08, tile * 0.98, 8); ctx.fill();
    if (open) {
      // sunlit path through the arch
      ctx.fillStyle = 'rgba(46,204,113,0.35)';
      ctx.beginPath();
      ctx.moveTo(cx - tile * 0.2, y + tile * 0.2); ctx.lineTo(cx + tile * 0.2, y + tile * 0.2);
      ctx.lineTo(cx + tile * 0.42, y + tile); ctx.lineTo(cx - tile * 0.42, y + tile);
      ctx.closePath(); ctx.fill();
    }
    // doors: shut and padlocked, or swung open flat against the posts
    if (!open) {
      [-0.02, 0.5].forEach(function (fx) {
        ctx.fillStyle = '#c0392b';
        rr(ctx, x + tile * fx, y + tile * 0.2, tile * 0.52, tile * 0.8, 4); ctx.fill();
        ctx.strokeStyle = '#7b1d12'; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.strokeStyle = 'rgba(123,29,18,0.8)'; ctx.lineWidth = Math.max(1.6, tile * 0.035);
        ctx.beginPath();
        [0.18, 0.34].forEach(function (off) {
          ctx.moveTo(x + tile * (fx + off), y + tile * 0.23);
          ctx.lineTo(x + tile * (fx + off), y + tile * 0.97);
        });
        ctx.moveTo(x + tile * fx + 2, y + tile * 0.42); ctx.lineTo(x + tile * (fx + 0.52) - 2, y + tile * 0.42);
        ctx.moveTo(x + tile * fx + 2, y + tile * 0.8); ctx.lineTo(x + tile * (fx + 0.52) - 2, y + tile * 0.8);
        ctx.stroke();
      });
      // padlock, big enough to read as "locked" at thumbnail size
      ctx.strokeStyle = '#8a6d00'; ctx.lineWidth = Math.max(3, tile * 0.075);
      ctx.beginPath(); ctx.arc(cx, y + tile * 0.56, tile * 0.13, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#ffd60a';
      rr(ctx, cx - tile * 0.15, y + tile * 0.56, tile * 0.3, tile * 0.27, 5); ctx.fill();
      ctx.strokeStyle = '#8a6d00'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = '#7c4a21';
      ctx.beginPath(); ctx.arc(cx, y + tile * 0.66, tile * 0.045, 0, 7); ctx.fill();
      ctx.fillRect(cx - tile * 0.022, y + tile * 0.66, tile * 0.044, tile * 0.09);
    } else {
      // swung-open door leaves, foreshortened against each post
      [[-0.02, 0.18], [1.02, -0.18]].forEach(function (d) {
        var hx = x + tile * d[0], tip = x + tile * (d[0] + d[1]);
        ctx.fillStyle = '#c0392b';
        ctx.beginPath();
        ctx.moveTo(hx, y + tile * 0.2); ctx.lineTo(tip, y + tile * 0.3);
        ctx.lineTo(tip, y + tile * 0.9); ctx.lineTo(hx, y + tile);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#7b1d12'; ctx.lineWidth = 2.2; ctx.stroke();
        ctx.strokeStyle = 'rgba(123,29,18,0.85)'; ctx.lineWidth = Math.max(1.6, tile * 0.035);
        ctx.beginPath();
        ctx.moveTo(hx, y + tile * 0.44); ctx.lineTo(tip, y + tile * 0.52);
        ctx.moveTo(hx, y + tile * 0.76); ctx.lineTo(tip, y + tile * 0.74);
        ctx.stroke();
      });
      // green arrow: out this way
      ctx.fillStyle = '#1e9e57';
      ctx.beginPath(); ctx.moveTo(cx, y + tile * 0.16);
      ctx.lineTo(cx + tile * 0.3, y + tile * 0.5); ctx.lineTo(cx + tile * 0.13, y + tile * 0.5);
      ctx.lineTo(cx + tile * 0.13, y + tile * 0.9); ctx.lineTo(cx - tile * 0.13, y + tile * 0.9);
      ctx.lineTo(cx - tile * 0.13, y + tile * 0.5); ctx.lineTo(cx - tile * 0.3, y + tile * 0.5);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    // chunky wooden posts, reaching ~0.25 tile beyond the gate tile
    [-0.25, 1.03].forEach(function (fx) {
      var px = x + tile * fx;
      ctx.fillStyle = '#7c4a21';
      rr(ctx, px, y - tile * 0.02, tile * 0.22, tile * 1.04, 5); ctx.fill();
      ctx.strokeStyle = '#5d3a1e'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = '#a9713d';
      ctx.fillRect(px + tile * 0.045, y + tile * 0.04, tile * 0.05, tile * 0.9);
      ctx.fillStyle = '#5d3a1e';
      rr(ctx, px - tile * 0.035, y + tile * 0.88, tile * 0.29, tile * 0.14, 4); ctx.fill();
      rr(ctx, px - tile * 0.035, y - tile * 0.05, tile * 0.29, tile * 0.11, 4); ctx.fill();
    });
    // curved crossbeam roof in red tiles, overhanging both posts
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.moveTo(x - tile * 0.42, y + tile * 0.14);
    ctx.quadraticCurveTo(cx, y - tile * 0.46, x + tile * 1.42, y + tile * 0.14);
    ctx.lineTo(x + tile * 1.34, y + tile * 0.27);
    ctx.quadraticCurveTo(cx, y - tile * 0.24, x - tile * 0.34, y + tile * 0.27);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7b1d12'; ctx.lineWidth = 2.6; ctx.stroke();
    // roof tile ribs + a gold ridge line
    ctx.strokeStyle = 'rgba(123,29,18,0.65)'; ctx.lineWidth = Math.max(1.6, tile * 0.035);
    ctx.beginPath();
    for (var i = 1; i < 6; i++) {
      var rx = x - tile * 0.42 + tile * 1.84 * i / 6;
      var liftY = Math.sin(i / 6 * Math.PI) * tile * 0.3;
      ctx.moveTo(rx, y + tile * 0.13 - liftY);
      ctx.quadraticCurveTo(rx, y + tile * 0.22 - liftY * 0.8, rx - tile * 0.03, y + tile * 0.27 - liftY * 0.62);
    }
    ctx.stroke();
    ctx.strokeStyle = '#ffd60a'; ctx.lineWidth = Math.max(2.4, tile * 0.055); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - tile * 0.4, y + tile * 0.15);
    ctx.quadraticCurveTo(cx, y - tile * 0.43, x + tile * 1.4, y + tile * 0.15);
    ctx.stroke();
    // bunting strung under the eaves
    ctx.strokeStyle = 'rgba(61,36,8,0.7)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - tile * 0.14, y + tile * 0.24);
    ctx.quadraticCurveTo(cx, y + tile * 0.4, x + tile * 1.14, y + tile * 0.24);
    ctx.stroke();
    for (var b = 0; b < 5; b++) {
      var t = (b + 0.5) / 5;
      var bx2 = x - tile * 0.14 + tile * 1.28 * t;
      var by2 = y + tile * (0.24 + Math.sin(t * Math.PI) * 0.075);
      ctx.fillStyle = AWNINGS[b % AWNINGS.length][0];
      ctx.beginPath();
      ctx.moveTo(bx2 - tile * 0.075, by2); ctx.lineTo(bx2 + tile * 0.075, by2);
      ctx.lineTo(bx2, by2 + tile * 0.15);
      ctx.closePath(); ctx.fill();
    }
    // two hanging lanterns, one on each post
    [-0.14, 1.14].forEach(function (fx, li) {
      var lx = x + tile * fx;
      var sway = Math.sin(now / 620 + li * 2.1) * tile * 0.02;
      ctx.strokeStyle = '#5d3a1e'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(lx, y + tile * 0.2); ctx.lineTo(lx + sway, y + tile * 0.34); ctx.stroke();
      ctx.fillStyle = 'rgba(255,190,60,0.4)';
      ctx.beginPath(); ctx.arc(lx + sway, y + tile * 0.47, tile * 0.19, 0, 7); ctx.fill();
      ctx.fillStyle = li ? '#e63946' : '#ffb703';
      ctx.beginPath();
      ctx.ellipse(lx + sway, y + tile * 0.47, tile * 0.115, tile * 0.145, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = li ? '#9d1b28' : '#c79400'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(lx + sway, y + tile * 0.47, tile * 0.05, tile * 0.145, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#5d3a1e';
      ctx.fillRect(lx + sway - tile * 0.055, y + tile * 0.315, tile * 0.11, tile * 0.035);
      ctx.fillRect(lx + sway - tile * 0.02, y + tile * 0.61, tile * 0.04, tile * 0.09);
    });
    // banner above the arch, clamped inside the maze frame
    var label = open ? 'EXIT OPEN!' : 'GATE';
    var bw = Math.max(tile * 2.1, open ? 128 : 92);
    var bx = Math.min(Math.max(cx - bw / 2, geo.ox + 2), geo.ox + state.layout.cols * tile - bw - 2);
    var by = Math.max(geo.oy + 2, y - tile * 0.78 - 30);
    ctx.fillStyle = open ? '#1e9e57' : '#c0392b';
    rr(ctx, bx, by, bw, 34, 9); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, label, bx + bw / 2, by + 18, open ? 21 : 24, '#ffffff', 'center');
  }

  // The shopper, drawn last and larger than one tile so she pops even in
  // the 768-wide cover: halo, woven hat, basket showing what she has found.
  function drawPlayer(ctx, state, geo, now) {
    var p = state.player, tile = geo.tile;
    var cx = geo.ox + (p.px + 0.5) * tile;
    var cy = geo.oy + (p.py + 0.5) * tile;
    var bob = p.moving ? Math.abs(Math.sin(now / 70)) * tile * 0.07 : Math.sin(now / 480) * tile * 0.02;
    var r = tile * 0.6;
    // soft white halo disc behind everything
    ctx.fillStyle = 'rgba(255,255,255,0.38)';
    ctx.beginPath(); ctx.arc(cx, cy - bob, r * 1.34, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.beginPath(); ctx.arc(cx, cy - bob, r * 1.16, 0, 7); ctx.fill();
    // layered soft shadow: wide faint pool, tighter darker core
    ctx.fillStyle = 'rgba(90,45,0,0.14)';
    ctx.beginPath(); ctx.ellipse(cx + r * 0.16, cy + r * 1.24, r * 1.18, r * 0.38, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(90,45,0,0.28)';
    ctx.beginPath(); ctx.ellipse(cx + r * 0.08, cy + r * 1.2, r * 0.92, r * 0.3, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy - bob, r * 1.16, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(cx, cy - bob, r * 1.3, now / 700, now / 700 + 4.4); ctx.stroke();
    // body: teal shirt with a cream collar
    ctx.fillStyle = '#0e9594';
    rr(ctx, cx - r * 0.66, cy - bob - r * 0.02, r * 1.32, r * 1.04, r * 0.42); ctx.fill();
    ctx.strokeStyle = '#0a6e6d'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.3, cy - bob + r * 0.02); ctx.lineTo(cx + r * 0.3, cy - bob + r * 0.02);
    ctx.lineTo(cx, cy - bob + r * 0.34); ctx.closePath(); ctx.fill();
    // head with rosy cheeks and a smile
    var hy = cy - bob - r * 0.52;
    ctx.fillStyle = '#f2c094';
    ctx.beginPath(); ctx.arc(cx, hy, r * 0.56, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c98a5a'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = 'rgba(244,114,182,0.8)';
    ctx.beginPath(); ctx.ellipse(cx - r * 0.35, hy + r * 0.18, r * 0.16, r * 0.11, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + r * 0.35, hy + r * 0.18, r * 0.16, r * 0.11, 0, 0, 7); ctx.fill();
    var look = p.dir[0] * r * 0.13;
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(cx - r * 0.2 + look, hy - r * 0.02, r * 0.09, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.2 + look, hy - r * 0.02, r * 0.09, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx - r * 0.17 + look, hy - r * 0.06, r * 0.032, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.23 + look, hy - r * 0.06, r * 0.032, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a4b2a'; ctx.lineWidth = Math.max(2, r * 0.075); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx + look * 0.6, hy + r * 0.16, r * 0.2, Math.PI * 0.18, Math.PI * 0.82); ctx.stroke();
    // big woven hat with a red band, brim clear of the eyes
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath(); ctx.ellipse(cx, hy - r * 0.58, r * 1.04, r * 0.3, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, hy - r * 0.66, r * 0.55, r * 0.42, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, hy - r * 0.58, r * 1.04, r * 0.3, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, hy - r * 0.66, r * 0.72, r * 0.22, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = Math.max(3, r * 0.13);
    ctx.beginPath(); ctx.ellipse(cx, hy - r * 0.62, r * 0.56, r * 0.19, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
    // wide basket in front, arms holding its rim
    var bx = cx + p.dir[0] * r * 0.34, by = cy - bob + r * 0.74;
    ctx.strokeStyle = '#0a6e6d'; ctx.lineWidth = r * 0.24; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.6, cy - bob + r * 0.3); ctx.lineTo(bx - r * 0.72, by - r * 0.24);
    ctx.moveTo(cx + r * 0.6, cy - bob + r * 0.3); ctx.lineTo(bx + r * 0.72, by - r * 0.24);
    ctx.stroke();
    ctx.fillStyle = '#f2c094';
    ctx.beginPath(); ctx.arc(bx - r * 0.74, by - r * 0.24, r * 0.14, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(bx + r * 0.74, by - r * 0.24, r * 0.14, 0, 7); ctx.fill();
    ctx.fillStyle = '#b07d3c';
    ctx.beginPath();
    ctx.moveTo(bx - r * 0.8, by - r * 0.3); ctx.lineTo(bx + r * 0.8, by - r * 0.3);
    ctx.lineTo(bx + r * 0.58, by + r * 0.5); ctx.lineTo(bx - r * 0.58, by + r * 0.5);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7c4a21'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(124,74,33,0.8)'; ctx.lineWidth = Math.max(1.8, r * 0.06);
    ctx.beginPath();
    ctx.moveTo(bx - r * 0.74, by - r * 0.02); ctx.lineTo(bx + r * 0.74, by - r * 0.02);
    ctx.moveTo(bx - r * 0.67, by + r * 0.24); ctx.lineTo(bx + r * 0.67, by + r * 0.24);
    [-0.4, 0, 0.4].forEach(function (fx) {
      ctx.moveTo(bx + r * fx, by - r * 0.28); ctx.lineTo(bx + r * fx * 0.78, by + r * 0.48);
    });
    ctx.stroke();
    ctx.fillStyle = '#8a5527';
    rr(ctx, bx - r * 0.84, by - r * 0.4, r * 1.68, r * 0.16, r * 0.08); ctx.fill();
    // collected ingredients, big and clear in the basket mouth
    var got = state.layout.items.filter(function (it) { return it.got; });
    got.forEach(function (it, i) {
      var row = got.length > 3 && i >= 3 ? 1 : 0;
      var inRow = row ? got.length - 3 : Math.min(got.length, 3);
      var col = row ? i - 3 : i;
      var ix = bx + (col - (inRow - 1) / 2) * r * 0.54;
      var iy = by - r * 0.5 - row * r * 0.42;
      ctx.fillStyle = 'rgba(255,248,231,0.92)';
      ctx.beginPath(); ctx.arc(ix, iy, r * 0.32, 0, 7); ctx.fill();
      ctx.strokeStyle = '#d9a400'; ctx.lineWidth = 2; ctx.stroke();
      PP.drawIngredient(ctx, it.id, ix, iy, r * 0.29);
    });
    boardPill(ctx, 'YOU', cx, cy - bob - r * 1.94, Math.max(13, tile * 0.36),
      '#e63946', '#ffffff', geo, state.layout);
  }

  // Mimi, the orange market cat. Fixed centre + radius so title/win modals
  // can pose her too; walking is side profile, sitting front-on. Teal
  // collar, gold bell and tabby stripes keep her unmistakable.
  function drawCatShape(ctx, cx, cy, r, dir, sitting, now) {
    var fur = '#f59e0b', furDark = '#d97706', cream = '#fff3d6';
    ctx.fillStyle = 'rgba(90,45,0,0.16)';
    ctx.beginPath(); ctx.ellipse(cx + r * 0.14, cy + r * 1.02, r * 1.05, r * 0.3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(90,45,0,0.26)';
    ctx.beginPath(); ctx.ellipse(cx + r * 0.06, cy + r * 0.98, r * 0.8, r * 0.22, 0, 0, 7); ctx.fill();
    ctx.lineCap = 'round';
    if (sitting) {
      var breathe = Math.sin(now / 520) * r * 0.03;
      // tail curled around her side, striped tip flicking
      var flick = Math.sin(now / 430) * r * 0.12;
      ctx.strokeStyle = fur; ctx.lineWidth = r * 0.34;
      ctx.beginPath();
      ctx.moveTo(cx - dir * r * 0.55, cy + r * 0.72);
      ctx.quadraticCurveTo(cx - dir * r * 1.25, cy + r * 0.95,
        cx - dir * r * 1.18, cy + r * 0.1 + flick);
      ctx.stroke();
      ctx.strokeStyle = furDark; ctx.lineWidth = r * 0.13;
      ctx.beginPath();
      ctx.moveTo(cx - dir * r * 1.24, cy + r * 0.42 + flick * 0.6);
      ctx.lineTo(cx - dir * r * 1.05, cy + r * 0.38 + flick * 0.6);
      ctx.stroke();
      // pear-shaped sitting body with a cream chest
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.42 + breathe, r * 0.72, r * 0.62, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = furDark; ctx.lineWidth = Math.max(1.6, r * 0.07); ctx.stroke();
      ctx.fillStyle = cream;
      ctx.beginPath();
      ctx.ellipse(cx, cy + r * 0.55 + breathe, r * 0.4, r * 0.46, 0, 0, 7); ctx.fill();
      // back stripes
      ctx.strokeStyle = furDark; ctx.lineWidth = Math.max(1.8, r * 0.1);
      [-0.52, 0.52].forEach(function (fx) {
        ctx.beginPath();
        ctx.moveTo(cx + fx * r, cy + r * 0.12 + breathe);
        ctx.quadraticCurveTo(cx + fx * r * 1.12, cy + r * 0.42 + breathe,
          cx + fx * r, cy + r * 0.68 + breathe);
        ctx.stroke();
      });
      // front paws side by side
      ctx.fillStyle = cream;
      [-0.24, 0.24].forEach(function (fx) {
        ctx.beginPath();
        ctx.ellipse(cx + fx * r, cy + r * 0.98, r * 0.2, r * 0.13, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = furDark; ctx.lineWidth = 1.4; ctx.stroke();
      });
      drawCatHead(ctx, cx, cy - r * 0.52 + breathe, r * 0.62, dir, true, now);
    } else {
      var trot = Math.sin(now / 85);
      var bobY = Math.abs(Math.sin(now / 85)) * r * 0.09;
      // tail up behind her, waving as she trots
      var wag = Math.sin(now / 210) * r * 0.22;
      ctx.strokeStyle = fur; ctx.lineWidth = r * 0.32;
      ctx.beginPath();
      ctx.moveTo(cx - dir * r * 0.82, cy - r * 0.18 - bobY);
      ctx.quadraticCurveTo(cx - dir * r * 1.3, cy - r * 0.75 - bobY,
        cx - dir * r * 1.05 + wag, cy - r * 1.35 - bobY);
      ctx.stroke();
      ctx.strokeStyle = furDark; ctx.lineWidth = r * 0.12;
      ctx.beginPath();
      ctx.moveTo(cx - dir * r * 1.22, cy - r * 0.95 - bobY);
      ctx.lineTo(cx - dir * r * 0.98, cy - r * 0.9 - bobY);
      ctx.stroke();
      // little legs, alternating
      ctx.strokeStyle = furDark; ctx.lineWidth = r * 0.24;
      [[-0.52, trot], [-0.28, -trot], [0.42, -trot], [0.66, trot]].forEach(function (leg) {
        ctx.beginPath();
        ctx.moveTo(cx + dir * leg[0] * r, cy + r * 0.42 - bobY);
        ctx.lineTo(cx + dir * (leg[0] + leg[1] * 0.18) * r, cy + r * 0.92);
        ctx.stroke();
      });
      // body with tabby stripes and a cream belly
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.ellipse(cx, cy - bobY, r * 0.95, r * 0.58, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = furDark; ctx.lineWidth = Math.max(1.6, r * 0.07); ctx.stroke();
      ctx.fillStyle = cream;
      ctx.beginPath();
      ctx.ellipse(cx + dir * r * 0.08, cy + r * 0.3 - bobY, r * 0.68, r * 0.3, 0, 0, Math.PI);
      ctx.fill();
      ctx.strokeStyle = furDark; ctx.lineWidth = Math.max(1.8, r * 0.11);
      [-0.45, -0.08, 0.3].forEach(function (fx) {
        ctx.beginPath();
        ctx.moveTo(cx + dir * fx * r, cy - r * 0.52 - bobY);
        ctx.quadraticCurveTo(cx + dir * (fx + 0.08) * r, cy - r * 0.2 - bobY,
          cx + dir * fx * r, cy + r * 0.08 - bobY);
        ctx.stroke();
      });
      drawCatHead(ctx, cx + dir * r * 0.95, cy - r * 0.42 - bobY, r * 0.56, dir, false, now);
    }
  }

  function drawCatHead(ctx, cx, cy, r, dir, front, now) {
    var fur = '#f59e0b', furDark = '#d97706', cream = '#fff3d6';
    // ears with pink inners
    [-1, 1].forEach(function (side) {
      var ex = front ? cx + side * r * 0.58 : cx + (side < 0 ? -r * 0.42 : r * 0.3);
      ctx.fillStyle = fur;
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.34, cy - r * 0.55);
      ctx.lineTo(ex + side * r * 0.06, cy - r * 1.28);
      ctx.lineTo(ex + r * 0.42, cy - r * 0.62);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = furDark; ctx.lineWidth = Math.max(1.4, r * 0.07); ctx.stroke();
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.16, cy - r * 0.62);
      ctx.lineTo(ex + side * r * 0.05, cy - r * 1.02);
      ctx.lineTo(ex + r * 0.24, cy - r * 0.66);
      ctx.closePath(); ctx.fill();
    });
    // head, forehead stripes, cream muzzle
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.strokeStyle = furDark; ctx.lineWidth = Math.max(1.6, r * 0.08); ctx.stroke();
    ctx.strokeStyle = furDark; ctx.lineWidth = Math.max(1.6, r * 0.11); ctx.lineCap = 'round';
    [-0.34, 0, 0.34].forEach(function (fx) {
      ctx.beginPath();
      ctx.moveTo(cx + fx * r, cy - r * 0.92);
      ctx.lineTo(cx + fx * r, cy - r * 0.58);
      ctx.stroke();
    });
    var mx = front ? cx : cx + dir * r * 0.42;
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.ellipse(mx, cy + r * 0.42, r * 0.52, r * 0.38, 0, 0, 7); ctx.fill();
    // eyes (happy arcs when sitting still), nose, mouth, whiskers
    ctx.strokeStyle = INK; ctx.fillStyle = INK;
    var blink = (now % 3400) > 3250;
    if (front) {
      [-0.36, 0.36].forEach(function (fx) {
        if (blink) {
          ctx.lineWidth = Math.max(1.8, r * 0.09);
          ctx.beginPath();
          ctx.arc(cx + fx * r, cy - r * 0.08, r * 0.16, Math.PI * 0.15, Math.PI * 0.85);
          ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(cx + fx * r, cy - r * 0.12, r * 0.13, 0, 7); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(cx + fx * r + r * 0.045, cy - r * 0.17, r * 0.045, 0, 7); ctx.fill();
          ctx.fillStyle = INK;
        }
      });
    } else {
      ctx.beginPath(); ctx.arc(cx + dir * r * 0.34, cy - r * 0.14, r * 0.13, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(cx + dir * r * 0.39, cy - r * 0.19, r * 0.045, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(mx - r * 0.13, cy + r * 0.26);
    ctx.lineTo(mx + r * 0.13, cy + r * 0.26);
    ctx.lineTo(mx, cy + r * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9a3412'; ctx.lineWidth = Math.max(1.5, r * 0.07);
    ctx.beginPath();
    ctx.arc(mx - r * 0.14, cy + r * 0.44, r * 0.15, Math.PI * 0.1, Math.PI * 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(mx + r * 0.14, cy + r * 0.44, r * 0.15, Math.PI * 0.25, Math.PI * 0.9);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(61,36,8,0.55)'; ctx.lineWidth = Math.max(1.1, r * 0.045);
    [-1, 1].forEach(function (side) {
      if (!front && side !== dir) return;
      for (var wi = 0; wi < 2; wi++) {
        ctx.beginPath();
        ctx.moveTo(mx + side * r * 0.34, cy + r * (0.34 + wi * 0.16));
        ctx.lineTo(mx + side * r * 1.02, cy + r * (0.22 + wi * 0.3));
        ctx.stroke();
      }
    });
    // teal collar with a gold bell, under the chin
    ctx.strokeStyle = '#0e9594'; ctx.lineWidth = Math.max(2.4, r * 0.2);
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.34, r * 0.78, Math.PI * 0.22, Math.PI * 0.78);
    ctx.stroke();
    ctx.fillStyle = '#ffd60a';
    ctx.beginPath(); ctx.arc(mx, cy + r * 1.06, r * 0.17, 0, 7); ctx.fill();
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#b45309';
    ctx.beginPath(); ctx.arc(mx, cy + r * 1.1, r * 0.05, 0, 7); ctx.fill();
  }

  function drawCat(ctx, state, geo, now) {
    var cat = state.cat, tile = geo.tile;
    var cx = geo.ox + (cat.px + 0.5) * tile;
    var cy = geo.oy + (cat.py + 0.62) * tile;
    // soft white halo, like the shopper's, so Mimi pops from the stalls
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath(); ctx.arc(cx, cy - tile * 0.08, tile * 0.56, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(cx, cy - tile * 0.08, tile * 0.56, 0, 7); ctx.stroke();
    drawCatShape(ctx, cx, cy, tile * 0.45, cat.dir, cat.sitting, now);
    // name tag at her feet, clamped inside the board frame
    var tagY = Math.min(cy + tile * 0.8, geo.oy + state.layout.rows * tile - 13);
    boardPill(ctx, 'MIMI', cx, tagY, Math.max(12.5, Math.min(16.5, tile * 0.38)),
      '#0f766e', '#ffffff', geo, state.layout);
  }

  // ---- ambient market life: shoppers, pigeons, pennants, pots ----------
  // Decorative, non-colliding: hash-picked floor cells away from gameplay
  // cells, cached per layout, slow deterministic ping-pong motion. Each
  // shopper gets her own colours/hat/skin/carry — not clones.
  var NPC_PALETTES = [
    ['#7a8b6f', '#4e6445', '#e8b48c'], ['#6d7ea8', '#46557c', '#c98a5a'],
    ['#a87a8a', '#7c5264', '#8a5a3b'], ['#96865f', '#6b5d3f', '#f2c094'],
    ['#5f8a8b', '#3d6163', '#a9713d'], ['#8d6e63', '#5d4037', '#e8b48c'],
    ['#7d6ba8', '#55477c', '#c98a5a'], ['#a8763e', '#7c5226', '#8a5a3b']
  ];
  function ambientCells(layout) {
    if (layout._ambient) return layout._ambient;
    var special = {}, specialList = [];
    function mark(x, y) { special[x + ',' + y] = true; specialList.push([x, y]); }
    layout.items.forEach(function (it) { mark(it.x, it.y); });
    if (layout.quest) mark(layout.quest.x, layout.quest.y);
    mark(layout.gate[0], layout.gate[1]);
    mark(layout.start[0], layout.start[1]);
    if (layout.keyCell) mark(layout.keyCell.x, layout.keyCell.y);
    if (layout.lever) mark(layout.lever.x, layout.lever.y);
    if (layout.door) mark(layout.door.x, layout.door.y);
    layout.spills.forEach(function (s) { mark(s.x, s.y); });
    layout.cartSets.forEach(function (set) {
      set.forEach(function (c) { mark(c.x, c.y); });
    });
    function free(x, y) {
      return x >= 0 && y >= 0 && x < layout.cols && y < layout.rows &&
        !layout.wall[y][x] && !special[x + ',' + y];
    }
    function spaced(list, x, y, gap) {
      return list.every(function (n) { return Math.hypot(n.x - x, n.y - y) > gap; });
    }
    // The chili vendor, stepped out in front of her stall. Hash-scored
    // like the other ambient life but kept clear of every gameplay cell,
    // so her bubble never sits on a gate/ingredient/spill/tool label.
    var vendor = null, vendorScore = -Infinity;
    for (var pass = 0; pass < 2 && !vendor; pass++) {
      for (var vy = 3; vy < layout.rows - 2; vy++) for (var vx = 2; vx < layout.cols - 2; vx++) {
        if (!free(vx, vy)) continue;
        var walls = 0;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          if (layout.wall[vy + d[1]][vx + d[0]]) walls++;
        });
        if (walls < (pass ? 1 : 2)) continue;
        var minDist = Infinity;
        specialList.forEach(function (c) {
          minDist = Math.min(minDist, Math.hypot(c[0] - vx, c[1] - vy));
        });
        if (minDist < (pass ? 2.3 : 3.1)) continue;
        var score = -Math.abs(vy - 3.6) * 1.15 - Math.abs(vx - layout.cols * 0.3) * 0.32 +
          walls * 0.8 + Math.min(minDist, 6) * 0.5 + hash(vx, vy, 41) * 1.6;
        if (score > vendorScore) { vendorScore = score; vendor = { x: vx, y: vy }; }
      }
    }
    if (vendor) mark(vendor.x, vendor.y);
    var npcs = [], pigeons = [];
    for (var y = 0; y < layout.rows; y++) for (var x = 0; x < layout.cols; x++) {
      if (!free(x, y)) continue;
      if (npcs.length < 5 && hash(x, y, 31) > 0.87 && spaced(npcs, x, y, 3.2) &&
          (!vendor || Math.hypot(vendor.x - x, vendor.y - y) > 2.6)) {
        var dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
        var start = Math.floor(hash(x, y, 33) * 4), dir = null;
        for (var d = 0; d < 4; d++) {
          var cand = dirs[(start + d) % 4];
          if (free(x + cand[0], y + cand[1])) { dir = cand; break; }
        }
        if (dir) npcs.push({ x: x, y: y, dx: dir[0], dy: dir[1],
          phase: hash(x, y, 35) * 6.28, pal: npcs.length % NPC_PALETTES.length,
          style: npcs.length % 4 });
      } else if (pigeons.length < 3 && hash(x, y, 37) > 0.93 &&
                 spaced(pigeons, x, y, 4) && spaced(npcs, x, y, 1.6) &&
                 (!vendor || Math.hypot(vendor.x - x, vendor.y - y) > 2.2)) {
        pigeons.push({ x: x, y: y, phase: hash(x, y, 39) * 6.28 });
      }
    }
    layout._ambient = { npcs: npcs, pigeons: pigeons, vendor: vendor };
    return layout._ambient;
  }

  PP.vendorFor = function (layout) { return ambientCells(layout).vendor; };

  // The chili vendor: red headscarf, magenta apron, crate of chilies,
  // waving arm. Her speech bubble is part of the scene, never a HUD overlay.
  function drawVendor(ctx, layout, geo, vendor, now) {
    var tile = geo.tile, r = tile * 0.42;
    var cx = geo.ox + (vendor.x + 0.5) * tile;
    var cy = geo.oy + (vendor.y + 0.58) * tile;
    var sway = Math.sin(now / 700) * r * 0.05;
    ctx.fillStyle = 'rgba(90,45,0,0.2)';
    ctx.beginPath(); ctx.ellipse(cx + r * 0.12, cy + r * 1.24, r * 1.02, r * 0.3, 0, 0, 7); ctx.fill();
    // waving arm, up beside her headscarf
    var wave = Math.sin(now / 260) * r * 0.22;
    ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = r * 0.3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.62, cy - r * 0.05);
    ctx.lineTo(cx + r * 1.08, cy - r * 0.78 + wave * 0.4);
    ctx.stroke();
    ctx.fillStyle = '#8a5a3b';
    ctx.beginPath(); ctx.arc(cx + r * 1.12, cy - r * 0.88 + wave, r * 0.2, 0, 7); ctx.fill();
    // cream blouse, magenta apron with a pocket
    ctx.fillStyle = '#fff3d6';
    rr(ctx, cx - r * 0.68 + sway, cy - r * 0.08, r * 1.36, r * 1.2, r * 0.42); ctx.fill();
    ctx.strokeStyle = 'rgba(124,74,33,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#c2255c';
    rr(ctx, cx - r * 0.5 + sway, cy + r * 0.16, r, r * 0.96, r * 0.3); ctx.fill();
    ctx.strokeStyle = '#8f1d46'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,243,214,0.85)';
    rr(ctx, cx - r * 0.24 + sway, cy + r * 0.62, r * 0.48, r * 0.34, r * 0.1); ctx.fill();
    // crate of chilies held out front
    ctx.fillStyle = '#b07d3c';
    rr(ctx, cx - r * 1.28, cy + r * 0.52, r * 0.86, r * 0.56, r * 0.1); ctx.fill();
    ctx.strokeStyle = '#7c4a21'; ctx.lineWidth = 1.8; ctx.stroke();
    [-0.28, 0, 0.28].forEach(function (fx, i) {
      PP.drawIngredient(ctx, 'chili', cx - r * 0.85 + fx * r,
        cy + r * (0.44 - (i % 2) * 0.1), r * 0.3);
    });
    // head: warm skin, rosy cheeks, red headscarf with a knot
    var hy = cy - r * 0.56;
    ctx.fillStyle = '#a9713d';
    ctx.beginPath(); ctx.arc(cx + sway, hy, r * 0.56, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(61,36,8,0.4)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = 'rgba(244,114,182,0.65)';
    ctx.beginPath(); ctx.ellipse(cx + sway - r * 0.34, hy + r * 0.2, r * 0.14, r * 0.1, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + sway + r * 0.34, hy + r * 0.2, r * 0.14, r * 0.1, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.ellipse(cx + sway, hy - r * 0.26, r * 0.62, r * 0.44, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + sway, hy - r * 0.24, r * 0.64, r * 0.17, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + sway - r * 0.6, hy - r * 0.22, r * 0.18, 0, 7); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(cx + sway - r * 0.19, hy + r * 0.06, r * 0.075, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + sway + r * 0.19, hy + r * 0.06, r * 0.075, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = Math.max(1.8, r * 0.08);
    ctx.beginPath(); ctx.arc(cx + sway, hy + r * 0.18, r * 0.22, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    // speech bubble: white, tail down to her scarf, gently bobbing
    var font = Math.max(16, Math.min(19, tile * 0.44));
    var bw = font * 7.6, bh = font * 3.15;
    var bob = Math.sin(now / 900) * 2.5;
    var bx = Math.min(Math.max(cx + tile * 0.35, geo.ox + bw / 2 + 6),
      geo.ox + layout.cols * tile - bw / 2 - 6);
    var by = hy - r * 0.75 - bh / 2 - 12 + bob;
    var below = by - bh / 2 < geo.oy + 8;
    if (below) by = cy + r * 1.45 + bh / 2 + bob;
    ctx.fillStyle = 'rgba(90,45,0,0.18)';
    rr(ctx, bx - bw / 2 + 3, by - bh / 2 + 4, bw, bh, 16); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    var tailY = below ? by - bh / 2 : by + bh / 2;
    ctx.moveTo(cx + sway - 9, tailY);
    ctx.lineTo(cx + sway + 11, tailY);
    ctx.lineTo(cx + sway + 2, below ? cy + r * 1.32 : hy - r * 0.72);
    ctx.closePath(); ctx.fill();
    rr(ctx, bx - bw / 2, by - bh / 2, bw, bh, 16); ctx.fill();
    ctx.strokeStyle = 'rgba(124,74,33,0.65)'; ctx.lineWidth = 2.2; ctx.stroke();
    text(ctx, 'Fresh chili,', bx, by - font * 0.58, font, INK, 'center');
    text(ctx, 'cheap!', bx, by + font * 0.58, font, '#c2255c', 'center');
  }

  // A fellow shopper: deliberately smaller and muted next to the player,
  // no halo, no YOU pill — background life, never a second hero. Four
  // characters rotate: headscarf + bag, cap + basket, conical hat + crate,
  // hair bun + tote, each in her own palette and skin tone.
  function drawNPC(ctx, cx, cy, tile, npc, now) {
    var r = tile * 0.34;
    var bob = Math.abs(Math.sin(now / 190 + npc.phase * 3)) * tile * 0.03;
    var pal = NPC_PALETTES[npc.pal];
    var swing = Math.sin(now / 380 + npc.phase * 3) * r * 0.12;
    ctx.fillStyle = 'rgba(90,45,0,0.13)';
    ctx.beginPath(); ctx.ellipse(cx + r * 0.14, cy + r * 1.22, r * 0.95, r * 0.3, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(90,45,0,0.24)';
    ctx.beginPath(); ctx.ellipse(cx + r * 0.06, cy + r * 1.18, r * 0.72, r * 0.23, 0, 0, 7); ctx.fill();
    // what she carries, swinging as she walks
    if (npc.style === 0) {
      // woven shopping bag at one side, greens poking out
      ctx.fillStyle = '#c9a86a';
      rr(ctx, cx + r * 0.62 + swing, cy + r * 0.28, r * 0.52, r * 0.62, r * 0.1); ctx.fill();
      ctx.strokeStyle = 'rgba(124,74,33,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#57b95e';
      ctx.beginPath(); ctx.ellipse(cx + r * 0.88 + swing, cy + r * 0.24, r * 0.22, r * 0.14, -0.4, 0, 7); ctx.fill();
    } else if (npc.style === 1) {
      // basket in front with fruit
      ctx.fillStyle = '#b07d3c';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.52 + swing * 0.4, cy + r * 0.52 - bob);
      ctx.lineTo(cx + r * 0.52 + swing * 0.4, cy + r * 0.52 - bob);
      ctx.lineTo(cx + r * 0.38 + swing * 0.4, cy + r * 1.02 - bob);
      ctx.lineTo(cx - r * 0.38 + swing * 0.4, cy + r * 1.02 - bob);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#7c4a21'; ctx.lineWidth = 1.5; ctx.stroke();
      ['#ff9f1c', '#e63946', '#7bc950'].forEach(function (fruit, i) {
        ctx.fillStyle = fruit;
        ctx.beginPath();
        ctx.arc(cx + (i - 1) * r * 0.3 + swing * 0.4, cy + r * 0.46 - bob, r * 0.17, 0, 7);
        ctx.fill();
      });
    } else if (npc.style === 2) {
      // wooden crate of eggs at one side
      ctx.fillStyle = '#c98a4b';
      rr(ctx, cx + r * 0.58 + swing, cy + r * 0.42, r * 0.62, r * 0.5, r * 0.08); ctx.fill();
      ctx.strokeStyle = '#7c4a21'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#fff6e5';
      [-0.16, 0.14].forEach(function (fx) {
        ctx.beginPath();
        ctx.ellipse(cx + r * (0.89 + fx) + swing, cy + r * 0.4, r * 0.13, r * 0.17, 0, 0, 7);
        ctx.fill();
      });
    } else {
      // cloth tote with a baguette-style loaf sticking out
      ctx.fillStyle = '#e9e2d0';
      rr(ctx, cx - r * 1.18 + swing, cy + r * 0.3, r * 0.5, r * 0.6, r * 0.12); ctx.fill();
      ctx.strokeStyle = 'rgba(124,74,33,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = pal[1];
      ctx.fillRect(cx - r * 1.18 + swing, cy + r * 0.52, r * 0.5, r * 0.14);
      ctx.fillStyle = '#e3a857';
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.95 + swing, cy + r * 0.14, r * 0.13, r * 0.34, 0.5, 0, 7);
      ctx.fill();
    }
    // body: her colour, with a stripe or dots so silhouettes differ
    ctx.fillStyle = pal[0];
    rr(ctx, cx - r * 0.62, cy - bob - r * 0.05, r * 1.24, r * 1.15, r * 0.4); ctx.fill();
    ctx.strokeStyle = pal[1]; ctx.lineWidth = 1.6; ctx.stroke();
    if (npc.style % 2 === 0) {
      ctx.fillStyle = 'rgba(255,248,231,0.5)';
      ctx.fillRect(cx - r * 0.62, cy - bob + r * 0.42, r * 1.24, r * 0.16);
    } else {
      ctx.fillStyle = 'rgba(255,248,231,0.55)';
      [[-0.32, 0.3], [0.05, 0.55], [0.36, 0.28], [-0.05, 0.85]].forEach(function (dot) {
        ctx.beginPath();
        ctx.arc(cx + dot[0] * r, cy - bob + dot[1] * r, r * 0.09, 0, 7);
        ctx.fill();
      });
    }
    // head in her skin tone, rosy cheek, then her hat
    var hy = cy - bob - r * 0.5;
    ctx.fillStyle = pal[2];
    ctx.beginPath(); ctx.arc(cx, hy, r * 0.52, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(61,36,8,0.35)'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = 'rgba(244,114,182,0.55)';
    ctx.beginPath(); ctx.ellipse(cx - r * 0.32, hy + r * 0.2, r * 0.13, r * 0.09, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + r * 0.32, hy + r * 0.2, r * 0.13, r * 0.09, 0, 0, 7); ctx.fill();
    if (npc.style === 0) {
      // headscarf with a knot at the side
      ctx.fillStyle = pal[1];
      ctx.beginPath(); ctx.ellipse(cx, hy - r * 0.22, r * 0.58, r * 0.42, 0, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx, hy - r * 0.2, r * 0.6, r * 0.16, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + r * 0.55, hy - r * 0.18, r * 0.16, 0, 7); ctx.fill();
    } else if (npc.style === 1) {
      // flat cap with a brim
      ctx.fillStyle = pal[1];
      ctx.beginPath(); ctx.ellipse(cx, hy - r * 0.3, r * 0.56, r * 0.34, 0, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + r * 0.18, hy - r * 0.28, r * 0.62, r * 0.13, 0, 0, 7); ctx.fill();
    } else if (npc.style === 2) {
      // woven conical hat (caping), wide enough to spot across the market
      ctx.fillStyle = '#e9c46a';
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.95, hy - r * 0.18);
      ctx.quadraticCurveTo(cx, hy - r * 1.05, cx + r * 0.95, hy - r * 0.18);
      ctx.quadraticCurveTo(cx, hy + r * 0.02, cx - r * 0.95, hy - r * 0.18);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.strokeStyle = 'rgba(181,101,29,0.6)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.ellipse(cx, hy - r * 0.2, r * 0.55, r * 0.12, 0, 0, 7); ctx.stroke();
    } else {
      // hair bun with a coloured band
      ctx.fillStyle = '#3d2408';
      ctx.beginPath(); ctx.ellipse(cx, hy - r * 0.3, r * 0.54, r * 0.36, 0, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, hy - r * 0.72, r * 0.26, 0, 7); ctx.fill();
      ctx.strokeStyle = pal[1]; ctx.lineWidth = r * 0.14;
      ctx.beginPath(); ctx.arc(cx, hy - r * 0.72, r * 0.27, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(61,36,8,0.85)';
    ctx.beginPath(); ctx.arc(cx - r * 0.18, hy + r * 0.08, r * 0.07, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.18, hy + r * 0.08, r * 0.07, 0, 7); ctx.fill();
  }

  function drawPigeon(ctx, cx, cy, tile, bird, now) {
    var r = tile * 0.2;
    var peck = Math.max(0, Math.sin(now / 420 + bird.phase * 4)) * r * 0.5;
    ctx.fillStyle = 'rgba(90,45,0,0.2)';
    ctx.beginPath(); ctx.ellipse(cx + r * 0.2, cy + r * 0.85, r * 1.05, r * 0.32, 0, 0, 7); ctx.fill();
    // tail, body, iridescent neck, pecking head
    ctx.fillStyle = '#8a93a6';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.7, cy); ctx.lineTo(cx - r * 1.7, cy - r * 0.55);
    ctx.lineTo(cx - r * 1.55, cy + r * 0.15); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#aab3c5';
    ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.15, r * 0.82, -0.25, 0, 7); ctx.fill();
    ctx.strokeStyle = '#7c869c'; ctx.lineWidth = 1.3; ctx.stroke();
    ctx.fillStyle = '#5fae8f';
    ctx.beginPath(); ctx.ellipse(cx + r * 0.85, cy - r * 0.42 + peck * 0.4, r * 0.42, r * 0.55, 0.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#7c869c';
    ctx.beginPath(); ctx.arc(cx + r * 1.18, cy - r * 0.78 + peck, r * 0.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8a13a';
    ctx.beginPath();
    ctx.moveTo(cx + r * 1.5, cy - r * 0.8 + peck);
    ctx.lineTo(cx + r * 1.95, cy - r * 0.62 + peck);
    ctx.lineTo(cx + r * 1.48, cy - r * 0.55 + peck);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(cx + r * 1.26, cy - r * 0.88 + peck, r * 0.09, 0, 7); ctx.fill();
  }

  // Terracotta pots with leafy greens tucked at stall corners.
  function drawPlants(ctx, layout, geo) {
    var tile = geo.tile;
    for (var y = 0; y < layout.rows; y++) for (var x = 0; x < layout.cols; x++) {
      if (!layout.wall[y][x] || hash(x, y, 41) < 0.85) continue;
      if (layout.door && layout.door.x === x && layout.door.y === y) continue;
      var left = hash(x, y, 43) > 0.5;
      var px = geo.ox + (x + (left ? 0.1 : 0.9)) * tile;
      var py = geo.oy + (y + 0.96) * tile;
      var r = tile * 0.2;
      ctx.fillStyle = 'rgba(90,45,0,0.18)';
      ctx.beginPath(); ctx.ellipse(px + r * 0.25, py + r * 0.28, r * 1.05, r * 0.34, 0, 0, 7); ctx.fill();
      // leaves fanning out of the pot
      for (var i = 0; i < 5; i++) {
        var ang = -Math.PI / 2 + (i - 2) * 0.55;
        ctx.fillStyle = i % 2 ? '#3f9e4d' : '#57b95e';
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(ang) * r * 0.85, py - r * 0.75 + Math.sin(ang) * r * 0.55,
          r * 0.62, r * 0.3, ang, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = '#c96f4a';
      ctx.beginPath();
      ctx.moveTo(px - r * 0.72, py - r * 0.55); ctx.lineTo(px + r * 0.72, py - r * 0.55);
      ctx.lineTo(px + r * 0.5, py + r * 0.3); ctx.lineTo(px - r * 0.5, py + r * 0.3);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#9a4f30'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#a85a38';
      rr(ctx, px - r * 0.8, py - r * 0.72, r * 1.6, r * 0.24, r * 0.1); ctx.fill();
    }
  }

  // Pennant strings sagging across the aisles. Drawn before items, gate and
  // player, so every label (GATE / ingredient / YOU) stays on top of them.
  function drawPennants(ctx, layout, geo, now) {
    var tile = geo.tile;
    var x0 = geo.ox + tile * 0.4, x1 = geo.ox + (layout.cols - 0.4) * tile;
    [0.2, 0.52, 0.84].forEach(function (frac, s) {
      var y0 = geo.oy + frac * layout.rows * tile;
      var sag = tile * 0.6, midX = (x0 + x1) / 2;
      ctx.strokeStyle = 'rgba(61,36,8,0.5)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(midX, y0 + sag * 2, x1, y0);
      ctx.stroke();
      var n = Math.max(10, layout.cols - 2);
      for (var i = 0; i < n; i++) {
        var t = (i + 0.5) / n, u = 1 - t;
        var bx = u * u * x0 + 2 * u * t * midX + t * t * x1;
        var by = u * u * y0 + 2 * u * t * (y0 + sag * 2) + t * t * y0;
        var sway = Math.sin(now / 560 + i * 0.9 + s * 2.2) * 2.2;
        var w = tile * 0.3, h = tile * 0.42;
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = AWNINGS[(i + s * 3) % AWNINGS.length][0];
        ctx.beginPath();
        ctx.moveTo(bx - w / 2, by); ctx.lineTo(bx + w / 2, by);
        ctx.lineTo(bx + sway, by + h);
        ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
      }
    });
  }

  // Four-point sparkle star, used around the ingredients still to find.
  function drawSparkle(ctx, cx, cy, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx, cy, cx + r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + r);
    ctx.quadraticCurveTo(cx, cy, cx - r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - r);
    ctx.closePath(); ctx.fill();
  }

  // Direction hint: pulsing arrow orbiting the shopper, pointing at the
  // nearest missing ingredient (or the gate once the list is complete).
  function drawHintArrow(ctx, state, geo, now) {
    var layout = state.layout, tile = geo.tile;
    var missing = layout.items.filter(function (it) { return !it.got; });
    var target = null, label = '', toGate = false;
    if (missing.length) {
      target = missing.reduce(function (best, it) {
        var d = Math.abs(it.x - state.player.x) + Math.abs(it.y - state.player.y);
        return !best || d < best.d ? { it: it, d: d } : best;
      }, null).it;
      label = PP.INGREDIENTS[target.id].name.toUpperCase();
    } else {
      target = { x: layout.gate[0], y: layout.gate[1] };
      label = 'EXIT';
      toGate = true;
    }
    var dx = target.x - state.player.px, dy = target.y - state.player.py;
    var len = Math.hypot(dx, dy);
    if (len < 0.6) return;
    var ux = dx / len, uy = dy / len;
    var pcx = geo.ox + (state.player.px + 0.5) * tile;
    var pcy = geo.oy + (state.player.py + 0.5) * tile;
    var px = -uy, py = ux;
    // Orbit clear of the halo, shifted a tile sideways, then pushed out
    // of the YOU pill's rectangle: arrow and label never cover YOU.
    var orbit = tile * (1.3 + Math.sin(now / 300) * 0.07);
    var side = tile * 1.02;
    var size = Math.max(15, tile * 0.44) * (1 + Math.sin(now / 220) * 0.1);
    var youCx = Math.min(Math.max(pcx, geo.ox + 34),
      geo.ox + layout.cols * tile - 34);
    var youCy = pcy - tile * 0.6 * 1.94;
    var youHalfW = tile * 0.66, youHalfH = tile * 0.36;
    function clearOfYou(x, y, clearance) {
      if (Math.abs(x - youCx) < youHalfW + clearance &&
          Math.abs(y - youCy) < youHalfH + clearance) {
        var dirSign = x >= youCx ? 1 : -1;
        x = youCx + dirSign * (youHalfW + clearance + 5);
      }
      return [Math.min(Math.max(x, geo.ox + 24), geo.ox + layout.cols * tile - 24),
              Math.min(Math.max(y, geo.oy + 24), geo.oy + layout.rows * tile - 24)];
    }
    var arrowAt = clearOfYou(pcx + ux * orbit + px * side,
      pcy + uy * orbit + py * side, size);
    var ax = arrowAt[0], ay = arrowAt[1];
    ctx.beginPath();
    ctx.moveTo(ax + ux * size, ay + uy * size);
    ctx.lineTo(ax - ux * size * 0.55 + px * size * 0.66, ay - uy * size * 0.55 + py * size * 0.66);
    ctx.lineTo(ax - ux * size * 0.22, ay - uy * size * 0.22);
    ctx.lineTo(ax - ux * size * 0.55 - px * size * 0.66, ay - uy * size * 0.55 - py * size * 0.66);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(61,36,8,0.6)'; ctx.lineWidth = 5.5; ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fillStyle = toGate ? '#1e9e57' : '#f59e0b';
    ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.stroke();
    // name pill beyond the arrowhead, away from the shopper, also kept
    // clear of the YOU pill and inside the board frame
    if (len < 3.2) return; // target's own name pill is already in view
    var labelSize = Math.max(11, tile * 0.3);
    ctx.font = '800 ' + labelSize + 'px "Trebuchet MS", Verdana, sans-serif';
    var labelHalf = (ctx.measureText(label).width + 16) / 2;
    var labelAt = clearOfYou(ax + ux * (size + 15), ay + uy * (size + 15),
      Math.max(labelHalf, labelSize));
    boardPill(ctx, label, labelAt[0], labelAt[1], labelSize,
      toGate ? '#1e9e57' : '#ffd60a', toGate ? '#ffffff' : INK, geo, layout);
  }

  // Vendor quest treat: magenta-gold starburst mat, unlike the gold
  // ingredient glow, so "optional +500" reads at a glance.
  function drawQuestItem(ctx, state, geo, now) {
    var quest = state.layout.quest;
    if (!quest || quest.got) return;
    var tile = geo.tile;
    var cx = geo.ox + (quest.x + 0.5) * tile;
    var cy = geo.oy + (quest.y + 0.5) * tile + Math.sin(now / 300 + quest.x) * 2.5;
    var pulse = 0.5 + 0.5 * Math.sin(now / 210);
    ctx.fillStyle = 'rgba(239,71,111,' + (0.2 + pulse * 0.18) + ')';
    ctx.beginPath(); ctx.arc(cx, cy, tile * (0.64 + pulse * 0.08), 0, 7); ctx.fill();
    // rotating starburst rays behind the treat
    ctx.fillStyle = 'rgba(255,183,3,0.75)';
    ctx.beginPath();
    for (var k = 0; k < 16; k++) {
      var ang = now / 1400 + k * Math.PI / 8;
      var rad = tile * (k % 2 ? 0.4 : 0.58);
      var px = cx + Math.cos(ang) * rad, py = cy + Math.sin(ang) * rad;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff0f6';
    ctx.beginPath(); ctx.arc(cx, cy, tile * 0.42, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c2255c'; ctx.lineWidth = 2.6; ctx.stroke();
    PP.drawIngredient(ctx, quest.id, cx, cy - tile * 0.04, tile * 0.32);
    drawSparkle(ctx, cx - tile * 0.52, cy - tile * 0.42, tile * 0.11, '#ef476f');
    drawSparkle(ctx, cx + tile * 0.54, cy - tile * 0.3, tile * 0.09, '#ffb703');
    boardPill(ctx, '★ ' + PP.INGREDIENTS[quest.id].name.toUpperCase() + ' +' + quest.bonus,
      cx, cy + tile * 0.56, Math.max(10.5, tile * 0.31), '#c2255c', '#ffffff',
      geo, state.layout);
  }

  // Mimi smells it: speech bubble over the sitting cat, ingredient icon,
  // dotted scent trail. Clamped inside the board, clear of the YOU pill.
  function drawSniffBubble(ctx, state, geo, now) {
    if (state.screen !== 'play' || now >= state.sniffUntil || !state.sniffTarget) return;
    var tile = geo.tile, layout = state.layout;
    var catCx = geo.ox + (state.cat.px + 0.5) * tile;
    var catCy = geo.oy + (state.cat.py + 0.62) * tile;
    var target = state.sniffTarget;
    var tx = geo.ox + (target.x + 0.5) * tile, ty = geo.oy + (target.y + 0.5) * tile;
    // dotted scent trail from Mimi's nose toward the ingredient
    ctx.fillStyle = 'rgba(15,118,110,0.65)';
    for (var i = 1; i <= 4; i++) {
      var t = i / 5, wob = Math.sin(now / 260 + i * 1.6) * tile * 0.09;
      ctx.beginPath();
      ctx.arc(catCx + (tx - catCx) * t + wob, catCy - tile * 0.55 + (ty - catCy) * t,
        Math.max(2.4, tile * 0.07), 0, 7);
      ctx.fill();
    }
    var label = 'Mimi smells it!';
    var size = Math.max(14, tile * 0.37);
    ctx.font = '800 ' + size + 'px "Trebuchet MS", Verdana, sans-serif';
    var w = ctx.measureText(label).width + tile * 0.95, h = size * 1.9;
    // prefer above Mimi; drop below her when she is near the top row, and
    // nudge sideways away from the shopper so YOU stays readable
    var bx = catCx - w / 2 + (state.player.px >= state.cat.px ? -tile * 0.85 : tile * 0.85);
    var by = catCy - tile * 2.15 - h;
    if (by < geo.oy + 40) by = catCy + tile * 0.95;
    bx = Math.min(Math.max(bx, geo.ox + 6), geo.ox + layout.cols * tile - w - 6);
    by = Math.min(Math.max(by, geo.oy + 40), geo.oy + layout.rows * tile - h - 6);
    ctx.fillStyle = 'rgba(90,45,0,0.18)';
    rr(ctx, bx + 3, by + 4, w, h, 13); ctx.fill();
    ctx.fillStyle = '#ffffff'; rr(ctx, bx, by, w, h, 13); ctx.fill();
    ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 2.8; ctx.stroke();
    // bubble tail down to Mimi (or up, when the bubble sits below her)
    var tailX = Math.min(Math.max(catCx, bx + 18), bx + w - 18);
    var tailDown = by < catCy;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(tailX - 9, tailDown ? by + h - 2 : by + 2);
    ctx.lineTo(tailX + 9, tailDown ? by + h - 2 : by + 2);
    ctx.lineTo(catCx, tailDown ? catCy - tile * 0.62 : catCy + tile * 0.8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#0f766e'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tailX - 9, tailDown ? by + h - 3 : by + 3);
    ctx.lineTo(catCx, tailDown ? catCy - tile * 0.62 : catCy + tile * 0.8);
    ctx.lineTo(tailX + 9, tailDown ? by + h - 3 : by + 3);
    ctx.stroke();
    PP.drawIngredient(ctx, target.id, bx + tile * 0.42, by + h / 2, tile * 0.3);
    text(ctx, label, bx + tile * 0.78, by + h / 2 + 1, size, '#0f766e', 'left');
  }

  function drawMaze(ctx, state, now) {
    var layout = state.layout, geo = PP.tileGeometry(layout), tile = geo.tile;
    ctx.fillStyle = '#fff8e7';
    rr(ctx, PP.VIEW.mazeX - 8, PP.VIEW.mazeY - 8, PP.VIEW.mazeW + 16, PP.VIEW.mazeH + 16, 16); ctx.fill();
    ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 3; ctx.stroke();
    var x, y;
    function isStall(x, y) {
      return layout.wall[y][x] &&
        !(layout.door && layout.door.x === x && layout.door.y === y);
    }
    // 1) paved aisle floors, 2) soft cast shadows spilling from the stalls
    // onto the paving below/right, 3) the stalls themselves.
    for (y = 0; y < layout.rows; y++) for (x = 0; x < layout.cols; x++) {
      if (!isStall(x, y)) drawFloor(ctx, geo.ox + x * tile, geo.oy + y * tile, tile, x, y, state);
    }
    for (y = 0; y < layout.rows; y++) for (x = 0; x < layout.cols; x++) {
      if (!isStall(x, y)) continue;
      var sx = geo.ox + x * tile, sy = geo.oy + y * tile;
      ctx.fillStyle = 'rgba(90,45,0,0.10)';
      rr(ctx, sx + tile * 0.1, sy + tile * 0.68, tile * 0.98, tile * 0.44, 8); ctx.fill();
      ctx.fillStyle = 'rgba(90,45,0,0.15)';
      rr(ctx, sx + tile * 0.05, sy + tile * 0.6, tile * 0.96, tile * 0.42, 7); ctx.fill();
    }
    for (y = 0; y < layout.rows; y++) for (x = 0; x < layout.cols; x++) {
      if (isStall(x, y)) drawStall(ctx, geo.ox + x * tile, geo.oy + y * tile, tile, x, y, now);
    }
    // market life over the stalls/aisles but under every gameplay label
    drawPlants(ctx, layout, geo);
    drawPennants(ctx, layout, geo, now);
    var ambient = ambientCells(layout);
    ambient.pigeons.forEach(function (bird) {
      var hop = Math.sin(now / 900 + bird.phase) * tile * 0.1;
      drawPigeon(ctx, geo.ox + (bird.x + 0.5) * tile + hop,
        geo.oy + (bird.y + 0.62) * tile, tile, bird, now);
    });
    ambient.npcs.forEach(function (npc) {
      var t = 0.5 + 0.5 * Math.sin(now / 1700 + npc.phase);
      drawNPC(ctx,
        geo.ox + (npc.x + 0.5 + npc.dx * t * 0.85) * tile,
        geo.oy + (npc.y + 0.55 + npc.dy * t * 0.85) * tile,
        tile, npc, now);
    });
    if (ambient.vendor) drawVendor(ctx, layout, geo, ambient.vendor, now);
    // clicked route, dotted so mouse play reads at a glance
    if (state.path && state.path.length) {
      ctx.fillStyle = 'rgba(67,97,238,0.75)';
      state.path.forEach(function (c) {
        ctx.beginPath();
        ctx.arc(geo.ox + (c[0] + 0.5) * tile, geo.oy + (c[1] + 0.5) * tile, Math.max(3, tile * 0.11), 0, 7);
        ctx.fill();
      });
    }
    // spilled chili: the visible price of a wrong turn, labelled in words
    // on the big-tile mornings so the cost reads from the first screenshot
    layout.spills.forEach(function (s) {
      var cx = geo.ox + (s.x + 0.5) * tile, cy = geo.oy + (s.y + 0.5) * tile;
      ctx.fillStyle = s.hit ? 'rgba(230,57,70,0.35)' : 'rgba(230,57,70,0.82)';
      ctx.beginPath(); ctx.ellipse(cx, cy + tile * 0.12, tile * 0.44, tile * 0.27, 0.3, 0, 7); ctx.fill();
      ctx.strokeStyle = s.hit ? 'rgba(157,27,40,0.3)' : 'rgba(157,27,40,0.65)';
      ctx.lineWidth = 2; ctx.stroke();
      // droplets flung clear of the puddle
      ctx.fillStyle = s.hit ? 'rgba(230,57,70,0.3)' : 'rgba(230,57,70,0.75)';
      [[-0.52, 0.3], [0.5, 0.34], [0.38, -0.18]].forEach(function (d) {
        ctx.beginPath();
        ctx.arc(cx + d[0] * tile, cy + d[1] * tile, Math.max(2, tile * 0.055), 0, 7);
        ctx.fill();
      });
      PP.drawIngredient(ctx, 'chili', cx, cy - tile * 0.08, tile * 0.3);
      if (!s.hit) {
        var big = tile >= 36;
        boardPill(ctx, big ? 'SPILL +3s' : '+3s', cx, cy - tile * 0.56,
          big ? 18 : Math.max(12.5, tile * 0.4), '#c0392b', '#fff', geo, layout);
      }
    });
    // shortcut door, shut or swung open by the alley key
    if (layout.door) {
      var d = layout.door, dx = geo.ox + d.x * tile, dy = geo.oy + d.y * tile;
      if (!d.open) {
        ctx.fillStyle = '#8a5527'; rr(ctx, dx + 2, dy + 2, tile - 4, tile - 4, 5); ctx.fill();
        ctx.strokeStyle = '#5d3a1e'; ctx.lineWidth = 2.5;
        for (var i = 1; i < 4; i++) {
          ctx.beginPath(); ctx.moveTo(dx + tile * i / 4, dy + 3); ctx.lineTo(dx + tile * i / 4, dy + tile - 3); ctx.stroke();
        }
        ctx.fillStyle = '#ffd60a';
        ctx.beginPath(); ctx.arc(dx + tile / 2, dy + tile / 2, tile * 0.16, 0, 7); ctx.fill();
        ctx.strokeStyle = '#8a6d00'; ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(46,204,113,0.35)';
        rr(ctx, dx + 2, dy + 2, tile - 4, tile - 4, 5); ctx.fill();
      }
      boardPill(ctx, d.open ? 'SHORTCUT OPEN' : 'SHORTCUT', dx + tile / 2, dy - tile * 0.34,
        Math.max(11, tile * 0.34), d.open ? '#1e9e57' : '#7c4a21', '#ffffff', geo, layout);
    }
    // alley key
    if (layout.keyCell && !layout.keyCell.got) {
      var kx = geo.ox + (layout.keyCell.x + 0.5) * tile;
      var ky = geo.oy + (layout.keyCell.y + 0.5) * tile + Math.sin(now / 300) * 3;
      ctx.fillStyle = 'rgba(255,214,10,0.45)';
      ctx.beginPath(); ctx.arc(kx, ky, tile * 0.48, 0, 7); ctx.fill();
      ctx.strokeStyle = '#d9a400'; ctx.lineWidth = Math.max(3, tile * 0.11); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(kx - tile * 0.16, ky - tile * 0.12, tile * 0.17, 0, 7); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(kx - tile * 0.04, ky); ctx.lineTo(kx + tile * 0.34, ky + tile * 0.34);
      ctx.moveTo(kx + tile * 0.2, ky + tile * 0.2); ctx.lineTo(kx + tile * 0.34, ky + tile * 0.08);
      ctx.moveTo(kx + tile * 0.3, ky + tile * 0.3); ctx.lineTo(kx + tile * 0.44, ky + tile * 0.18);
      ctx.stroke();
      boardPill(ctx, 'KEY', kx, ky - tile * 0.62, Math.max(12, tile * 0.36),
        '#d9a400', '#3d2408', geo, layout);
    }
    // cart lever
    if (layout.lever) {
      var lx = geo.ox + (layout.lever.x + 0.5) * tile;
      var ly = geo.oy + (layout.lever.y + 0.5) * tile;
      ctx.fillStyle = '#6c757d'; rr(ctx, lx - tile * 0.3, ly + tile * 0.18, tile * 0.6, tile * 0.22, 4); ctx.fill();
      var lean = state.cartState === 0 ? -0.55 : 0.55;
      ctx.strokeStyle = '#343a40'; ctx.lineWidth = Math.max(3, tile * 0.1); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(lx, ly + tile * 0.2);
      ctx.lineTo(lx + Math.sin(lean) * tile * 0.5, ly - tile * 0.34); ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.beginPath(); ctx.arc(lx + Math.sin(lean) * tile * 0.5, ly - tile * 0.38, tile * 0.15, 0, 7); ctx.fill();
      boardPill(ctx, 'CART LEVER', lx, ly - tile * 0.72, Math.max(11, tile * 0.34),
        '#343a40', '#ffffff', geo, layout);
    }
    // blocking carts (gerobak) in their current arrangement
    layout.cartSets[state.cartState].forEach(function (c) {
      var cx2 = geo.ox + c.x * tile, cy2 = geo.oy + c.y * tile;
      ctx.fillStyle = 'rgba(90,45,0,0.25)';
      ctx.beginPath(); ctx.ellipse(cx2 + tile / 2, cy2 + tile * 0.88, tile * 0.44, tile * 0.13, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#c77b3f'; rr(ctx, cx2 + tile * 0.06, cy2 + tile * 0.3, tile * 0.88, tile * 0.42, 5); ctx.fill();
      ctx.strokeStyle = '#7c4a21'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#2a9d8f';
      ctx.beginPath(); ctx.moveTo(cx2 + tile * 0.02, cy2 + tile * 0.32);
      ctx.lineTo(cx2 + tile * 0.5, cy2 + tile * 0.02); ctx.lineTo(cx2 + tile * 0.98, cy2 + tile * 0.32);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#343a40';
      [0.24, 0.76].forEach(function (f) {
        ctx.beginPath(); ctx.arc(cx2 + tile * f, cy2 + tile * 0.8, tile * 0.14, 0, 7); ctx.fill();
        ctx.fillStyle = '#ced4da';
        ctx.beginPath(); ctx.arc(cx2 + tile * f, cy2 + tile * 0.8, tile * 0.055, 0, 7); ctx.fill();
        ctx.fillStyle = '#343a40';
      });
      boardPill(ctx, 'CART', cx2 + tile / 2, cy2 - tile * 0.16, Math.max(10, tile * 0.3),
        '#7c4a21', '#fff', geo, layout);
    });
    // ingredients still to find: pulsing glow, expanding ring, orbiting
    // sparkles, named for the checklist; the nearest wears a gold pill.
    var missingItems = layout.items.filter(function (it) { return !it.got; });
    var nearest = null, nearestDist = Infinity;
    missingItems.forEach(function (it) {
      var d = Math.abs(it.x - state.player.x) + Math.abs(it.y - state.player.y);
      if (d < nearestDist) { nearestDist = d; nearest = it; }
    });
    missingItems.forEach(function (it) {
      var cx3 = geo.ox + (it.x + 0.5) * tile;
      var cy3 = geo.oy + (it.y + 0.5) * tile + Math.sin(now / 340 + it.x) * 2.5;
      var pulse = 0.5 + 0.5 * Math.sin(now / 240 + it.y * 1.7);
      // wide soft halo, breathing
      ctx.fillStyle = 'rgba(255,190,0,' + (0.16 + pulse * 0.16) + ')';
      ctx.beginPath(); ctx.arc(cx3, cy3, tile * (0.62 + pulse * 0.1), 0, 7); ctx.fill();
      // expanding sonar ring, fading as it grows
      var ringT = (now / 1100 + hash(it.x, it.y, 47)) % 1;
      ctx.strokeStyle = 'rgba(245,158,11,' + (0.75 * (1 - ringT)) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx3, cy3, tile * (0.5 + ringT * 0.34), 0, 7); ctx.stroke();
      // glowing mat
      ctx.fillStyle = 'rgba(255,214,10,' + (0.42 + pulse * 0.24) + ')';
      ctx.beginPath(); ctx.arc(cx3, cy3, tile * 0.5, 0, 7); ctx.fill();
      ctx.strokeStyle = '#d9a400'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx3, cy3, tile * 0.5, 0, 7); ctx.stroke();
      PP.drawIngredient(ctx, it.id, cx3, cy3 - tile * 0.06, tile * 0.34);
      // four sparkles orbiting the mat
      for (var k = 0; k < 4; k++) {
        var ang = now / 620 + k * Math.PI / 2 + it.x;
        var sr = tile * (0.56 + Math.sin(now / 300 + k * 1.9) * 0.05);
        drawSparkle(ctx, cx3 + Math.cos(ang) * sr, cy3 + Math.sin(ang) * sr * 0.82,
          tile * (0.09 + 0.035 * Math.sin(now / 200 + k * 2.4)),
          k % 2 ? '#ffffff' : '#ffb703');
      }
      boardPill(ctx, PP.INGREDIENTS[it.id].name.toUpperCase(), cx3, cy3 + tile * 0.52,
        Math.max(10, tile * 0.3),
        it === nearest && PP.modeById(state.mode).hint ? '#ffd60a' : '#ffffff',
        INK, geo, layout);
    });
    drawQuestItem(ctx, state, geo, now);
    drawGate(ctx, state, geo, now);
    drawPlayer(ctx, state, geo, now);
    // Mimi sits in front of the shopper's halo edge, never under it;
    // the hint arrow and YOU pill still draw clear of her. Morning Rush
    // hides the arrow entirely — Mimi's sniff bubble is the only guide.
    drawCat(ctx, state, geo, now);
    if (state.screen === 'play' && PP.modeById(state.mode).hint) {
      drawHintArrow(ctx, state, geo, now);
    }
    drawSniffBubble(ctx, state, geo, now);
    // bunting over the market entrance row
    for (var b = 0; b < 16; b++) {
      var fx = geo.ox + (b + 0.5) * (layout.cols * tile / 16);
      var fy = geo.oy - 4 + Math.sin(now / 500 + b) * 2;
      ctx.fillStyle = AWNINGS[b % AWNINGS.length][0];
      ctx.beginPath();
      ctx.moveTo(fx - 11, fy); ctx.lineTo(fx + 11, fy); ctx.lineTo(fx, fy + 17);
      ctx.closePath(); ctx.fill();
    }
    // particles: pickup sparkles, gate burst, win confetti
    state.particles.forEach(function (pt) {
      ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
      ctx.fillStyle = pt.color;
      if (pt.confetti) {
        ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.rot);
        ctx.fillRect(-pt.size, -pt.size / 2, pt.size * 2, pt.size);
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
    if (state.message && now < state.msgUntil) {
      // centred on the board itself (not the frame), shrunk to fit inside
      // it, so the banner never sits flush against or past an edge
      var boardW = layout.cols * tile;
      var bannerSize = 23;
      ctx.font = '800 ' + bannerSize + 'px "Trebuchet MS", Verdana, sans-serif';
      var bannerW = ctx.measureText(state.message).width + 16;
      if (bannerW > boardW - 28) {
        bannerSize = Math.max(15, Math.floor(bannerSize * (boardW - 28) / bannerW));
      }
      boardPill(ctx, state.message, geo.ox + boardW / 2, geo.oy + 30, bannerSize,
        'rgba(61,36,8,0.92)', '#ffe9b8', geo, layout);
    }
  }

  function drawMinimap(ctx, state, x, y, w, maxH) {
    var layout = state.layout;
    var cell = Math.min(w / layout.cols, (maxH || 176) / layout.rows);
    var mw = cell * layout.cols, mh = cell * layout.rows;
    var ox = x + (w - mw) / 2;
    ctx.fillStyle = '#e8dcc0'; rr(ctx, ox - 6, y - 6, mw + 12, mh + 12, 10); ctx.fill();
    ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 2.5; ctx.stroke();
    for (var cy = 0; cy < layout.rows; cy++) for (var cx = 0; cx < layout.cols; cx++) {
      var seen = state.explored[cx + ',' + cy];
      ctx.fillStyle = !seen ? '#cdbb96' : (layout.wall[cy][cx] ? '#d98e4a' : '#fff6dd');
      ctx.fillRect(ox + cx * cell, y + cy * cell, Math.ceil(cell), Math.ceil(cell));
    }
    layout.items.forEach(function (it) {
      if (it.got) return;
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(ox + (it.x + 0.5) * cell, y + (it.y + 0.5) * cell, Math.max(2.6, cell * 0.34), 0, 7);
      ctx.fill();
    });
    if (layout.quest && !layout.quest.got) {
      // magenta quest star on the map, matching its maze starburst
      var qx = ox + (layout.quest.x + 0.5) * cell, qy = y + (layout.quest.y + 0.5) * cell;
      ctx.fillStyle = '#ef476f';
      ctx.beginPath();
      for (var k = 0; k < 10; k++) {
        var ang = -Math.PI / 2 + k * Math.PI / 5;
        var rad = (k % 2 ? 0.45 : 1) * Math.max(4.5, cell * 0.55);
        var px = qx + Math.cos(ang) * rad, py = qy + Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    ctx.fillStyle = state.gateOpen ? '#1e9e57' : '#c0392b';
    ctx.fillRect(ox + layout.gate[0] * cell - 1, y + layout.gate[1] * cell - 1, cell + 2, cell + 2);
    // Mimi as a small orange dot trailing the blue player dot
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(ox + (state.cat.px + 0.5) * cell, y + (state.cat.py + 0.5) * cell,
      Math.max(2.4, cell * 0.3), 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#4361ee';
    ctx.beginPath();
    ctx.arc(ox + (state.player.x + 0.5) * cell, y + (state.player.y + 0.5) * cell,
      Math.max(3.4, cell * 0.44), 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    return mh + 12;
  }

  // Side panel: list, gate status, quest card, combo meter, minimap, par,
  // buttons. Rows/minimap shrink as lists grow so all systems fit.
  function drawPanel(ctx, state, now) {
    var v = PP.VIEW, x = v.panelX, w = v.panelW;
    ctx.fillStyle = 'rgba(255,248,231,0.97)';
    rr(ctx, x, v.mazeY - 8, w, v.mazeH + 16, 16); ctx.fill();
    ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 3; ctx.stroke();
    var got = state.layout.items.filter(function (i) { return i.got; }).length;
    var total = state.layout.items.length;
    text(ctx, 'SHOPPING LIST', x + 20, v.mazeY + 22, 24, INK);
    pill(ctx, got + ' / ' + total, x + w - 52, v.mazeY + 22, 22,
      got === total ? '#1e9e57' : '#e63946', '#ffffff');
    var y = v.mazeY + 50;
    var rowStep = total >= 5 ? 36 : total === 4 ? 40 : 42, rowH = rowStep - 6;
    state.layout.items.forEach(function (it) {
      var ing = PP.INGREDIENTS[it.id];
      ctx.fillStyle = it.got ? '#e2f7e6' : '#ffffff';
      rr(ctx, x + 16, y, w - 32, rowH, 10); ctx.fill();
      // rows still to find breathe with a gold border, matching the maze glow
      var rowPulse = 0.5 + 0.5 * Math.sin(now / 260);
      ctx.strokeStyle = it.got ? '#1e9e57'
        : 'rgba(245,158,11,' + (0.45 + rowPulse * 0.55) + ')';
      ctx.lineWidth = it.got ? 2 : 2 + rowPulse * 1.6; ctx.stroke();
      PP.drawIngredient(ctx, it.id, x + 42, y + rowH / 2, 13);
      text(ctx, ing.name, x + 66, y + rowH / 2, 19, it.got ? '#1e7a46' : INK);
      text(ctx, ing.local, x + w - 78, y + rowH / 2, 15, '#9a5b13', 'right', 700);
      ctx.strokeStyle = it.got ? '#1e9e57' : '#c9a86a'; ctx.lineWidth = 2.5;
      rr(ctx, x + w - 58, y + rowH / 2 - 11, 22, 22, 5); ctx.stroke();
      if (it.got) {
        ctx.strokeStyle = '#1e9e57'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x + w - 54, y + rowH / 2); ctx.lineTo(x + w - 48, y + rowH / 2 + 7); ctx.lineTo(x + w - 39, y + rowH / 2 - 7);
        ctx.stroke();
      }
      y += rowStep;
    });
    // gate status: the goal, always in words, tools on the second line
    y += 4;
    ctx.fillStyle = state.gateOpen ? '#1e9e57' : '#c0392b';
    rr(ctx, x + 16, y, w - 32, 50, 12); ctx.fill();
    text(ctx, state.gateOpen ? 'EXIT OPEN · RUN TO GATE!' :
      'GATE LOCKED · ' + (total - got) + ' TO FIND',
      x + w / 2, y + 19, 19, '#ffffff', 'center');
    var bits = [];
    if (state.layout.keyCell) bits.push(state.hasKey ? 'KEY: IN BASKET' : 'KEY: FIND IT');
    if (state.layout.lever) bits.push('CARTS: ' + (state.cartState === 0 ? 'WEST' : 'EAST'));
    text(ctx, bits.length ? bits.join('   ·   ') : 'fill the basket to open the gate',
      x + w / 2, y + 39, 14, 'rgba(255,255,255,0.88)', 'center', 700);
    y += 58;
    // vendor bonus quest card: optional detour, +500, never blocks the gate
    var quest = state.layout.quest;
    if (quest) {
      var qIng = PP.INGREDIENTS[quest.id];
      ctx.fillStyle = quest.got ? '#e2f7e6' : '#fff3c4';
      rr(ctx, x + 16, y, w - 32, 50, 12); ctx.fill();
      ctx.strokeStyle = quest.got ? '#1e9e57' : '#c2255c';
      ctx.lineWidth = 2.6;
      if (!quest.got) ctx.setLineDash([7, 5]);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x + 44, y + 25, 19, 0, 7); ctx.fill();
      ctx.strokeStyle = quest.got ? '#1e9e57' : '#ef476f'; ctx.lineWidth = 2.2; ctx.stroke();
      PP.drawIngredient(ctx, quest.id, x + 44, y + 25, 14);
      text(ctx, quest.got ? 'BONUS QUEST DONE!' : 'BONUS QUEST (OPTIONAL)',
        x + 72, y + 16, 14.5, quest.got ? '#1e7a46' : '#c2255c');
      text(ctx, quest.got ? qIng.name + ' fetched!'
        : 'Fetch a ' + qIng.name,
        x + 72, y + 37, 18, INK);
      pill(ctx, quest.got ? '✓ +500' : '★ +500', x + w - 52, y + 25, 16,
        quest.got ? '#1e9e57' : '#c2255c', '#ffffff');
      y += 58;
    }
    // combo meter: multiplier, draining timer ring and banked bonus
    var comboLive = state.comboUntil && now < state.comboUntil;
    var comboFrac = comboLive
      ? Math.max(0, Math.min(1, (state.comboUntil - now) / 12000)) : 0;
    ctx.fillStyle = comboLive ? '#3d2408' : '#f3e7cf';
    rr(ctx, x + 16, y, w - 32, 46, 12); ctx.fill();
    ctx.strokeStyle = comboLive ? '#f59e0b' : '#c9a86a';
    ctx.lineWidth = comboLive ? 3 : 2; ctx.stroke();
    text(ctx, 'COMBO', x + 32, y + 15, 14.5, comboLive ? '#ffd60a' : '#9a5b13');
    text(ctx, comboLive ? '×' + state.comboMult : '×1', x + 32, y + 35, 21,
      comboLive ? '#ffffff' : '#b09a72');
    // chain pips: two quick pickups light ×2, three light ×3
    for (var pip = 0; pip < 3; pip++) {
      ctx.fillStyle = comboLive && pip < state.comboMult ? '#ffb703' : 'rgba(160,130,80,0.35)';
      ctx.beginPath(); ctx.arc(x + 96 + pip * 22, y + 16, 7, 0, 7); ctx.fill();
    }
    text(ctx, comboLive ? 'next pickup fast!  +' + state.comboBonus
      : 'quick pickups build ×2 / ×3',
      x + 88, y + 36, 14.5, comboLive ? '#ffe9b8' : '#9a5b13', 'left', 700);
    // timer ring draining over the combo window
    var ringX = x + w - 44, ringY = y + 23;
    ctx.strokeStyle = comboLive ? 'rgba(255,255,255,0.3)' : 'rgba(160,130,80,0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(ringX, ringY, 14, 0, 7); ctx.stroke();
    if (comboLive) {
      ctx.strokeStyle = comboFrac > 0.35 ? '#ffb703' : '#e63946';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ringX, ringY, 14, -Math.PI / 2, -Math.PI / 2 + comboFrac * Math.PI * 2);
      ctx.stroke();
      text(ctx, String(Math.ceil((state.comboUntil - now) / 1000)), ringX, ringY + 1,
        15, '#ffffff', 'center');
    }
    y += 54;
    var level = state.layout.level;
    var par = PP.parFor(level, PP.modeById(state.mode));
    text(ctx, 'MAP ' + state.charted + '% CHARTED', x + 20, y + 13, 18, INK);
    text(ctx, 'PAR ' + formatTime(par.parTime) + ' · ' + par.parMoves,
      x + w - 20, y + 13, 15, '#7c4a21', 'right');
    y += 26;
    // minimap takes whatever panel height is left above the buttons
    var buttonsY = v.mazeY + v.mazeH - 38;
    drawMinimap(ctx, state, x + 16, y, w - 32, Math.max(70, buttonsY - y - 16));
    // clickable buttons, registered for input.js
    var buttons = [
      ['pause', state.screen === 'pause' ? 'RESUME' : 'PAUSE'],
      ['mute', PP.Audio.isMuted() ? 'SOUND OFF' : 'SOUND ON'],
      ['restart', 'RESTART']
    ];
    buttons.forEach(function (b, i) {
      var bw = (w - 32 - 16) / 3;
      var bx = x + 16 + i * (bw + 8);
      ctx.fillStyle = '#ffe9b8'; rr(ctx, bx, buttonsY, bw, 38, 10); ctx.fill();
      ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, b[1], bx + bw / 2, buttonsY + 20, 14.5, INK, 'center');
      PP.buttons.push({ id: b[0], x: bx, y: buttonsY, w: bw, h: 38 });
    });
  }

  function drawBottomBar(ctx, state) {
    ctx.fillStyle = 'rgba(61,36,8,0.92)';
    rr(ctx, 14, 756, 1252, 36, 12); ctx.fill();
    text(ctx, 'Move: Arrows / WASD or click a tile   ·   Collect the list, chase COMBO ×3 + the ★ quest, then reach the GATE   ·   R restart · P pause · M mute',
      640, 775, 16.5, '#ffe9b8', 'center', 700);
  }

  function overlayPanel(ctx, w, h) {
    ctx.fillStyle = 'rgba(61,36,8,0.45)';
    ctx.fillRect(0, 0, PP.VIEW.W, PP.VIEW.H);
    var x = (PP.VIEW.W - w) / 2, y = (PP.VIEW.H - h) / 2;
    ctx.fillStyle = '#fff8e7'; rr(ctx, x, y, w, h, 22); ctx.fill();
    ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 4; ctx.stroke();
    return { x: x, y: y, w: w, h: h };
  }

  function bigButton(ctx, id, cx, cy, w, label, color) {
    ctx.fillStyle = color || '#1e9e57';
    rr(ctx, cx - w / 2, cy - 27, w, 54, 16); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, label, cx, cy + 1, 24, '#ffffff', 'center');
    PP.buttons.push({ id: id, x: cx - w / 2, y: cy - 27, w: w, h: 54 });
  }

  function drawTitle(ctx, state, now) {
    var p = overlayPanel(ctx, 820, 600);
    var cx = PP.VIEW.W / 2;
    // awning stripes across the panel top
    for (var i = 0; i < 10; i++) {
      ctx.fillStyle = AWNINGS[i % AWNINGS.length][0];
      ctx.beginPath();
      var ax = p.x + 24 + i * ((p.w - 48) / 10);
      ctx.moveTo(ax, p.y + 18); ctx.lineTo(ax + (p.w - 48) / 10, p.y + 18);
      ctx.lineTo(ax + (p.w - 48) / 20, p.y + 52); ctx.closePath(); ctx.fill();
    }
    text(ctx, 'PASAR PAGI', cx, p.y + 100, 66, '#c0392b', 'center');
    text(ctx, 'BASKET RUN — a morning-market maze', cx, p.y + 140, 26, INK, 'center');
    text(ctx, 'The stalls are up, the sun is out, and breakfast is missing.', cx, p.y + 170, 19, '#7c4a21', 'center', 700);
    var steps = [
      ['1', 'EXPLORE', 'walk the aisles;\nyour map fills in'],
      ['2', 'COLLECT', 'tick off every\ningredient on the list'],
      ['3', 'ESCAPE', 'the GATE opens —\nrun out before par!']
    ];
    steps.forEach(function (s, i) {
      var sx = cx - 264 + i * 264;
      ctx.fillStyle = '#ffffff'; rr(ctx, sx - 118, p.y + 192, 236, 108, 16); ctx.fill();
      ctx.strokeStyle = '#d9b380'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = ['#4361ee', '#e63946', '#1e9e57'][i];
      ctx.beginPath(); ctx.arc(sx, p.y + 218, 19, 0, 7); ctx.fill();
      text(ctx, s[0], sx, p.y + 219, 22, '#ffffff', 'center');
      text(ctx, s[1], sx, p.y + 250, 22, INK, 'center');
      s[2].split('\n').forEach(function (line, j) {
        text(ctx, line, sx, p.y + 272 + j * 19, 16, '#7c4a21', 'center', 700);
      });
    });
    // difficulty picker: three tappable mode cards (or keys 1 / 2 / 3)
    text(ctx, 'CHOOSE YOUR MORNING', cx, p.y + 326, 19, '#9a5b13', 'center');
    var modeColors = ['#1e9e57', '#b5651d', '#c0392b'];
    PP.MODES.forEach(function (m, i) {
      var sx = cx - 264 + i * 264;
      var selected = state.mode === m.id;
      ctx.fillStyle = selected ? '#fff3c4' : '#ffffff';
      rr(ctx, sx - 118, p.y + 342, 236, 104, 16); ctx.fill();
      ctx.strokeStyle = selected ? modeColors[i] : '#d9b380';
      ctx.lineWidth = selected ? 4.5 : 2.5; ctx.stroke();
      text(ctx, m.name, sx, p.y + 364, m.name.length > 10 ? 21 : 24, modeColors[i], 'center');
      pill(ctx, m.sub, sx, p.y + 390, 14, modeColors[i], '#ffffff');
      m.blurb.forEach(function (line, j) {
        text(ctx, line, sx, p.y + 414 + j * 19, 14.5, '#7c4a21', 'center', 700);
      });
      if (selected) {
        pill(ctx, '✓ SELECTED', sx, p.y + 342, 14, modeColors[i], '#ffffff');
      }
      PP.buttons.push({ id: 'mode-' + m.id, x: sx - 118, y: p.y + 342, w: 236, h: 104 });
    });
    PP.drawIngredient(ctx, 'chili', cx - 368, p.y + 472, 15);
    PP.drawIngredient(ctx, 'coconut', cx - 330, p.y + 472, 15);
    PP.drawIngredient(ctx, 'banana', cx - 292, p.y + 472, 15);
    text(ctx, 'cabai · kelapa · pisang …  ·  COMBO ×2/×3 for quick pickups  ·  ★ quest treat +500',
      cx + 78, p.y + 472, 16.5, '#9a5b13', 'center', 700);
    drawCatShape(ctx, cx + 356, p.y + 508, 21, -1, true, now);
    text(ctx, 'Mimi the market cat follows you — pause and she sniffs out the next ingredient.',
      cx, p.y + 502, 16.5, '#b45309', 'center', 700);
    text(ctx, 'Arrows / WASD or click to walk · 1/2/3 mode · R restart · P pause · M mute',
      cx, p.y + 526, 16.5, INK, 'center', 700);
    bigButton(ctx, 'start', cx, p.y + 562, 330, 'START SHOPPING  ▶');
  }

  function drawStars(ctx, cx, cy, stars, size) {
    for (var i = 0; i < 3; i++) {
      var sx = cx + (i - 1) * size * 2.3;
      ctx.fillStyle = i < stars ? '#ffb703' : '#e5d9bd';
      ctx.strokeStyle = i < stars ? '#d97706' : '#c9b98f'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (var k = 0; k < 10; k++) {
        var ang = -Math.PI / 2 + k * Math.PI / 5;
        var rad = k % 2 ? size * 0.48 : size;
        var px = sx + Math.cos(ang) * rad, py = cy + Math.sin(ang) * rad;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  PP.drawStars = drawStars;

  function drawWin(ctx, state, now) {
    var final = state.levelIdx === PP.LEVELS.length - 1;
    var p = overlayPanel(ctx, 760, 560);
    var cx = PP.VIEW.W / 2;
    text(ctx, final ? 'MARKET OPEN!' : 'BASKET FULL!', cx, p.y + 74, 58, '#1e9e57', 'center');
    text(ctx, final ? 'Every list done — breakfast is saved. Selamat pagi!' :
      state.layout.level.title + ' complete — through the gate with time to spare.',
      cx, p.y + 122, 20, '#7c4a21', 'center', 700);
    drawStars(ctx, cx, p.y + 182, state.lastStars, 40);
    drawCatShape(ctx, cx + 268, p.y + 176, 30, -1, true, now);
    var stats = [
      ['TIME', formatTime(state.time)], ['MOVES', String(state.moves)],
      ['MAP', state.charted + '%'], ['SCORE', String(state.lastScore)]
    ];
    stats.forEach(function (s, i) {
      // symmetric columns: 300-wide boxes centred at cx ± 166, so all four
      // sit inside the modal with equal 64px margins and a 32px gutter
      var sx = cx + (i % 2 ? 166 : -166), sy = p.y + 238 + Math.floor(i / 2) * 96;
      ctx.fillStyle = '#ffffff'; rr(ctx, sx - 150, sy, 300, 82, 14); ctx.fill();
      ctx.strokeStyle = '#d9b380'; ctx.lineWidth = 2.5; ctx.stroke();
      text(ctx, s[0], sx, sy + 24, 16, '#9a5b13', 'center');
      text(ctx, s[1], sx, sy + 56, 34, INK, 'center');
    });
    // bonus breakdown: combo chain, vendor quest and the mode multiplier
    var winMode = PP.modeById(state.mode);
    var bonusBits = [];
    if (state.comboBonus) bonusBits.push('COMBO ×' + state.bestCombo + ' +' + state.comboBonus);
    if (state.questBonus) bonusBits.push('QUEST +' + state.questBonus);
    if (winMode.scoreMul > 1) bonusBits.push(winMode.name + ' SCORE ×' + winMode.scoreMul);
    if (bonusBits.length) {
      pill(ctx, '★ ' + bonusBits.join('   ·   ') + ' ★', cx, p.y + 442, 17,
        '#c2255c', '#ffffff');
    }
    if (final) {
      text(ctx, 'TOTAL SCORE  ' + state.totalScore + '   ·   STARS  ' + state.totalStars + ' / 12',
        cx, p.y + 472, 22, INK, 'center');
      bigButton(ctx, 'again', cx - 170, p.y + 502, 300, 'PLAY AGAIN');
      bigButton(ctx, 'replay', cx + 170, p.y + 502, 300, 'REPLAY LEVEL', '#4361ee');
    } else {
      bigButton(ctx, 'next', cx - 170, p.y + 492, 300, 'NEXT MORNING  ▶');
      bigButton(ctx, 'replay', cx + 170, p.y + 492, 300, 'REPLAY', '#4361ee');
    }
  }

  function drawPause(ctx, state) {
    var p = overlayPanel(ctx, 560, 380);
    var cx = PP.VIEW.W / 2;
    text(ctx, 'PAUSED', cx, p.y + 82, 52, INK, 'center');
    text(ctx, 'The market waits. TIME ' + formatTime(state.time) + ' · MOVES ' + state.moves,
      cx, p.y + 136, 20, '#7c4a21', 'center', 700);
    text(ctx, 'Collect the list, then run to the GATE.', cx, p.y + 172, 18, INK, 'center', 700);
    bigButton(ctx, 'resume', cx, p.y + 240, 300, 'RESUME');
    bigButton(ctx, 'restart', cx, p.y + 312, 300, 'RESTART LEVEL', '#e63946');
  }

  // Morning light: warm sun glow, soft rays, whisper of vignette.
  // Alphas stay tiny — the board must stay bright daylight.
  function drawMorningLight(ctx, state, now) {
    var level = state.layout.level;
    var sunX = 90 + level.sun * 1060, sunY = 62 - level.sun * 34;
    ctx.save();
    var glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 560);
    glow.addColorStop(0, 'rgba(255,224,130,0.20)');
    glow.addColorStop(1, 'rgba(255,224,130,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, PP.VIEW.W, PP.VIEW.H);
    // rays lean away from the sun's side of the sky, swaying almost still
    var lean = level.sun < 0.5 ? 0.42 : -0.42;
    for (var i = -2; i <= 2; i++) {
      var ang = Math.PI / 2 + lean + i * 0.21 + Math.sin(now / 4200 + i * 1.7) * 0.012;
      var len = 1180, half = 46 + Math.abs(i) * 16;
      var ex = sunX + Math.cos(ang) * len, ey = sunY + Math.sin(ang) * len;
      var px = -Math.sin(ang), py = Math.cos(ang);
      [[half * 1.9, 0.028], [half, 0.05]].forEach(function (layer) {
        ctx.fillStyle = 'rgba(255,240,180,' + layer[1] + ')';
        ctx.beginPath();
        ctx.moveTo(sunX, sunY);
        ctx.lineTo(ex + px * layer[0], ey + py * layer[0]);
        ctx.lineTo(ex - px * layer[0], ey - py * layer[0]);
        ctx.closePath(); ctx.fill();
      });
    }
    var vig = ctx.createRadialGradient(640, 400, 540, 640, 400, 1020);
    vig.addColorStop(0, 'rgba(101,52,0,0)');
    vig.addColorStop(1, 'rgba(101,52,0,0.11)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, PP.VIEW.W, PP.VIEW.H);
    ctx.restore();
  }

  // One frame: sky + HUD, maze, panel, then any screen overlay.
  PP.render = function (ctx, state, now) {
    PP.buttons = [];
    ctx.fillStyle = '#ffe9b8';
    ctx.fillRect(0, 0, PP.VIEW.W, PP.VIEW.H);
    drawTopBar(ctx, state, now);
    drawMaze(ctx, state, now);
    drawPanel(ctx, state, now);
    drawBottomBar(ctx, state);
    drawMorningLight(ctx, state, now);
    if (state.screen === 'title') drawTitle(ctx, state, now);
    else if (state.screen === 'win') drawWin(ctx, state, now);
    else if (state.screen === 'pause') drawPause(ctx, state);
  };
})();
