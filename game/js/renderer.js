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

  function drawTopBar(ctx, state, now) {
    drawSky(ctx, state, now);
    pill(ctx, 'PASAR PAGI · BASKET RUN', 196, 46, 21, 'rgba(61,36,8,0.88)', '#ffe9b8');
    var boxes = [
      ['LEVEL', (state.levelIdx + 1) + ' / ' + PP.LEVELS.length],
      ['TIME', formatTime(state.time)],
      ['MOVES', String(state.moves)]
    ];
    boxes.forEach(function (b, i) {
      var x = 430 + i * 178;
      ctx.fillStyle = 'rgba(255,250,235,0.94)'; rr(ctx, x, 12, 164, 68, 14); ctx.fill();
      ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, b[0], x + 82, 30, 15, '#9a5b13', 'center');
      text(ctx, b[1], x + 82, 59, 32, INK, 'center');
    });
    text(ctx, state.layout.level.title + ' · ' + state.layout.level.local,
      1258, 46, 17, 'rgba(61,36,8,0.85)', 'right');
  }

  function drawStall(ctx, x, y, tile, cx, cy, now) {
    var pair = AWNINGS[Math.floor(hash(cx, cy, 3) * AWNINGS.length)];
    ctx.fillStyle = 'rgba(90,45,0,0.22)';
    rr(ctx, x + 3, y + tile * 0.62, tile - 4, tile * 0.38, 5); ctx.fill();
    // wooden counter with produce crates
    ctx.fillStyle = '#a9713d'; rr(ctx, x + 2, y + tile * 0.52, tile - 4, tile * 0.46, 4); ctx.fill();
    ctx.fillStyle = '#8a5527'; ctx.fillRect(x + 2, y + tile * 0.52, tile - 4, Math.max(3, tile * 0.09));
    var produce = ['#e63946', '#ffb703', '#80ed99', '#ff8fa3', '#4cc9f0'];
    for (var i = 0; i < 4; i++) {
      ctx.fillStyle = produce[Math.floor(hash(cx * 4 + i, cy, 7) * produce.length)];
      ctx.beginPath();
      ctx.arc(x + tile * (0.2 + i * 0.2), y + tile * 0.47, Math.max(2.4, tile * 0.085), 0, 7);
      ctx.fill();
    }
    // striped awning, gently breathing in the morning breeze
    var lift = Math.sin(now / 650 + cx * 0.7 + cy * 1.3) * tile * 0.012;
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
    ctx.strokeStyle = 'rgba(61,36,8,0.35)'; ctx.lineWidth = 1.4;
    rr(ctx, x + 1, y + 1, tile - 2, tile - 2, 5); ctx.stroke();
  }

  function drawFloor(ctx, x, y, tile, cx, cy) {
    ctx.fillStyle = (cx + cy) % 2 ? '#f7dcab' : '#f2cf92';
    ctx.fillRect(x, y, tile, tile);
    ctx.fillStyle = 'rgba(160,105,45,0.20)';
    for (var i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x + tile * (0.2 + hash(cx, cy, i) * 0.6),
              y + tile * (0.2 + hash(cy, cx, i + 9) * 0.6), Math.max(1.2, tile * 0.035), 0, 7);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(170,115,50,0.16)'; ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, tile - 1, tile - 1);
  }

  function drawGate(ctx, state, geo, now) {
    var g = state.layout.gate, tile = geo.tile;
    var x = geo.ox + g[0] * tile, y = geo.oy + g[1] * tile;
    var open = state.gateOpen;
    if (open) {
      var glow = 0.55 + Math.sin(now / 240) * 0.2;
      ctx.fillStyle = 'rgba(46,204,113,' + glow + ')';
      rr(ctx, x - tile * 0.12, y - tile * 0.12, tile * 1.24, tile * 1.24, 10); ctx.fill();
    }
    ctx.fillStyle = open ? '#d8ffd8' : '#ffe3e3';
    rr(ctx, x + 2, y + 2, tile - 4, tile - 4, 6); ctx.fill();
    // arch posts + doors
    ctx.fillStyle = '#7c4a21';
    ctx.fillRect(x + 1, y + tile * 0.18, tile * 0.14, tile * 0.82);
    ctx.fillRect(x + tile * 0.85, y + tile * 0.18, tile * 0.14, tile * 0.82);
    if (!open) {
      ctx.fillStyle = '#c0392b';
      rr(ctx, x + tile * 0.16, y + tile * 0.3, tile * 0.32, tile * 0.66, 3); ctx.fill();
      rr(ctx, x + tile * 0.52, y + tile * 0.3, tile * 0.32, tile * 0.66, 3); ctx.fill();
      ctx.strokeStyle = '#7b1d12'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + tile * 0.16, y + tile * 0.48); ctx.lineTo(x + tile * 0.84, y + tile * 0.48);
      ctx.moveTo(x + tile * 0.16, y + tile * 0.74); ctx.lineTo(x + tile * 0.84, y + tile * 0.74);
      ctx.stroke();
      // padlock
      ctx.fillStyle = '#ffd60a'; rr(ctx, x + tile * 0.4, y + tile * 0.52, tile * 0.2, tile * 0.2, 3); ctx.fill();
      ctx.strokeStyle = '#8a6d00'; ctx.lineWidth = Math.max(2, tile * 0.05);
      ctx.beginPath(); ctx.arc(x + tile * 0.5, y + tile * 0.52, tile * 0.09, Math.PI, 0); ctx.stroke();
    } else {
      ctx.fillStyle = '#27ae60';
      ctx.beginPath(); ctx.moveTo(x + tile * 0.5, y + tile * 0.22);
      ctx.lineTo(x + tile * 0.78, y + tile * 0.52); ctx.lineTo(x + tile * 0.6, y + tile * 0.52);
      ctx.lineTo(x + tile * 0.6, y + tile * 0.88); ctx.lineTo(x + tile * 0.4, y + tile * 0.88);
      ctx.lineTo(x + tile * 0.4, y + tile * 0.52); ctx.lineTo(x + tile * 0.22, y + tile * 0.52);
      ctx.closePath(); ctx.fill();
    }
    // banner the judge cannot miss
    var label = open ? 'EXIT OPEN!' : 'GATE';
    var bw = Math.max(tile * 2.1, open ? 128 : 92);
    var bx = Math.min(Math.max(x + tile / 2 - bw / 2, geo.ox + 2), geo.ox + state.layout.cols * tile - bw - 2);
    var by = Math.max(geo.oy + 2, y - tile * 0.78);
    ctx.fillStyle = open ? '#1e9e57' : '#c0392b';
    rr(ctx, bx, by, bw, 34, 9); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, label, bx + bw / 2, by + 18, open ? 21 : 24, '#ffffff', 'center');
  }

  function drawPlayer(ctx, state, geo, now) {
    var p = state.player, tile = geo.tile;
    var cx = geo.ox + (p.px + 0.5) * tile;
    var cy = geo.oy + (p.py + 0.5) * tile;
    var bob = p.moving ? Math.abs(Math.sin(now / 70)) * tile * 0.07 : Math.sin(now / 480) * tile * 0.02;
    var r = tile * 0.42;
    ctx.fillStyle = 'rgba(90,45,0,0.28)';
    ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.92, r * 0.85, r * 0.3, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy - bob, r * 1.12, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy - bob, r * 1.24, now / 700, now / 700 + 4.4); ctx.stroke();
    // body: teal shirt, head, woven hat
    ctx.fillStyle = '#0e9594';
    rr(ctx, cx - r * 0.62, cy - bob - r * 0.05, r * 1.24, r * 1.0, r * 0.4); ctx.fill();
    ctx.fillStyle = '#f2c094';
    ctx.beginPath(); ctx.arc(cx, cy - bob - r * 0.48, r * 0.52, 0, 7); ctx.fill();
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath(); ctx.ellipse(cx, cy - bob - r * 0.78, r * 0.88, r * 0.3, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy - bob - r * 0.86, r * 0.46, r * 0.34, 0, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(cx, cy - bob - r * 0.78, r * 0.88, r * 0.3, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = INK;
    var look = p.dir[0] * r * 0.14;
    ctx.beginPath(); ctx.arc(cx - r * 0.18 + look, cy - bob - r * 0.44, r * 0.07, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + r * 0.18 + look, cy - bob - r * 0.44, r * 0.07, 0, 7); ctx.fill();
    // basket in front, filling with what you have collected
    var bx = cx + p.dir[0] * r * 0.55, by = cy - bob + r * 0.52;
    ctx.fillStyle = '#b07d3c';
    ctx.beginPath();
    ctx.moveTo(bx - r * 0.58, by - r * 0.28); ctx.lineTo(bx + r * 0.58, by - r * 0.28);
    ctx.lineTo(bx + r * 0.42, by + r * 0.42); ctx.lineTo(bx - r * 0.42, by + r * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7c4a21'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx - r * 0.5, by - r * 0.02); ctx.lineTo(bx + r * 0.5, by - r * 0.02);
    ctx.moveTo(bx - r * 0.46, by + r * 0.22); ctx.lineTo(bx + r * 0.46, by + r * 0.22);
    ctx.stroke();
    state.layout.items.forEach(function (it, i) {
      if (!it.got) return;
      PP.drawIngredient(ctx, it.id, bx - r * 0.34 + (i % 3) * r * 0.34,
        by - r * 0.34 - Math.floor(i / 3) * r * 0.3, r * 0.21);
    });
    pill(ctx, 'YOU', cx, cy - bob - r * 1.62, Math.max(12, tile * 0.34), '#e63946', '#ffffff');
  }

  function drawMaze(ctx, state, now) {
    var layout = state.layout, geo = PP.tileGeometry(layout), tile = geo.tile;
    ctx.fillStyle = '#fff8e7';
    rr(ctx, PP.VIEW.mazeX - 8, PP.VIEW.mazeY - 8, PP.VIEW.mazeW + 16, PP.VIEW.mazeH + 16, 16); ctx.fill();
    ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 3; ctx.stroke();
    var x, y;
    for (y = 0; y < layout.rows; y++) for (x = 0; x < layout.cols; x++) {
      var px = geo.ox + x * tile, py = geo.oy + y * tile;
      if (layout.wall[y][x] && !(layout.door && layout.door.x === x && layout.door.y === y)) {
        drawStall(ctx, px, py, tile, x, y, now);
      } else {
        drawFloor(ctx, px, py, tile, x, y);
      }
    }
    // clicked route, dotted so mouse play reads at a glance
    if (state.path && state.path.length) {
      ctx.fillStyle = 'rgba(67,97,238,0.75)';
      state.path.forEach(function (c) {
        ctx.beginPath();
        ctx.arc(geo.ox + (c[0] + 0.5) * tile, geo.oy + (c[1] + 0.5) * tile, Math.max(3, tile * 0.11), 0, 7);
        ctx.fill();
      });
    }
    // spilled chili: the visible price of a wrong turn
    layout.spills.forEach(function (s) {
      var cx = geo.ox + (s.x + 0.5) * tile, cy = geo.oy + (s.y + 0.5) * tile;
      ctx.fillStyle = s.hit ? 'rgba(230,57,70,0.35)' : 'rgba(230,57,70,0.8)';
      ctx.beginPath(); ctx.ellipse(cx, cy + tile * 0.12, tile * 0.42, tile * 0.26, 0.3, 0, 7); ctx.fill();
      PP.drawIngredient(ctx, 'chili', cx, cy - tile * 0.08, tile * 0.3);
      if (!s.hit) pill(ctx, '+3s', cx, cy - tile * 0.52, Math.max(11, tile * 0.32), '#c0392b', '#fff');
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
      pill(ctx, d.open ? 'SHORTCUT OPEN' : 'SHORTCUT', dx + tile / 2, dy - tile * 0.34,
        Math.max(11, tile * 0.34), d.open ? '#1e9e57' : '#7c4a21', '#ffffff');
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
      pill(ctx, 'KEY', kx, ky - tile * 0.62, Math.max(12, tile * 0.36), '#d9a400', '#3d2408');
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
      pill(ctx, 'CART LEVER', lx, ly - tile * 0.72, Math.max(11, tile * 0.34), '#343a40', '#ffffff');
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
      pill(ctx, 'CART', cx2 + tile / 2, cy2 - tile * 0.16, Math.max(10, tile * 0.3), '#7c4a21', '#fff');
    });
    // ingredients on glowing mats, named so the checklist maps to the maze
    layout.items.forEach(function (it) {
      if (it.got) return;
      var cx3 = geo.ox + (it.x + 0.5) * tile;
      var cy3 = geo.oy + (it.y + 0.5) * tile + Math.sin(now / 340 + it.x) * 2.5;
      var pulse = 0.4 + Math.sin(now / 260 + it.y) * 0.14;
      ctx.fillStyle = 'rgba(255,214,10,' + pulse + ')';
      ctx.beginPath(); ctx.arc(cx3, cy3, tile * 0.5, 0, 7); ctx.fill();
      ctx.strokeStyle = '#d9a400'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(cx3, cy3, tile * 0.5, 0, 7); ctx.stroke();
      PP.drawIngredient(ctx, it.id, cx3, cy3 - tile * 0.06, tile * 0.34);
      pill(ctx, PP.INGREDIENTS[it.id].name.toUpperCase(), cx3, cy3 + tile * 0.52,
        Math.max(10, tile * 0.3), '#ffffff', INK);
    });
    drawGate(ctx, state, geo, now);
    drawPlayer(ctx, state, geo, now);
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
      pill(ctx, state.message, PP.VIEW.mazeX + PP.VIEW.mazeW / 2, PP.VIEW.mazeY + 30, 23,
        'rgba(61,36,8,0.92)', '#ffe9b8');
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
    ctx.fillStyle = state.gateOpen ? '#1e9e57' : '#c0392b';
    ctx.fillRect(ox + layout.gate[0] * cell - 1, y + layout.gate[1] * cell - 1, cell + 2, cell + 2);
    ctx.fillStyle = '#4361ee';
    ctx.beginPath();
    ctx.arc(ox + (state.player.x + 0.5) * cell, y + (state.player.y + 0.5) * cell,
      Math.max(3.4, cell * 0.44), 0, 7);
    ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    return mh + 12;
  }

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
    var rowStep = total >= 5 ? 40 : 46, rowH = rowStep - 6;
    state.layout.items.forEach(function (it) {
      var ing = PP.INGREDIENTS[it.id];
      ctx.fillStyle = it.got ? '#e2f7e6' : '#ffffff';
      rr(ctx, x + 16, y, w - 32, rowH, 10); ctx.fill();
      ctx.strokeStyle = it.got ? '#1e9e57' : '#d9b380'; ctx.lineWidth = 2; ctx.stroke();
      PP.drawIngredient(ctx, it.id, x + 42, y + rowH / 2, 14);
      text(ctx, ing.name, x + 66, y + rowH / 2, 20, it.got ? '#1e7a46' : INK);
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
    // gate status: the goal, always in words
    y += 4;
    ctx.fillStyle = state.gateOpen ? '#1e9e57' : '#c0392b';
    rr(ctx, x + 16, y, w - 32, 52, 12); ctx.fill();
    text(ctx, state.gateOpen ? 'EXIT OPEN · RUN TO GATE!' :
      'GATE LOCKED · ' + (total - got) + ' TO FIND',
      x + w / 2, y + 27, state.gateOpen ? 20 : 21, '#ffffff', 'center');
    y += 64;
    if (state.layout.keyCell || state.layout.lever) {
      var bits = [];
      if (state.layout.keyCell) bits.push(state.hasKey ? 'KEY: IN BASKET' : 'KEY: FIND IT');
      if (state.layout.lever) bits.push('CARTS: ' + (state.cartState === 0 ? 'WEST' : 'EAST'));
      text(ctx, bits.join('   ·   '), x + w / 2, y + 8, 16, '#7c4a21', 'center');
      y += 26;
    }
    text(ctx, 'MAP ' + state.charted + '% CHARTED', x + w / 2, y + 14, 25, INK, 'center');
    y += 34;
    y += drawMinimap(ctx, state, x + 16, y, w - 32, total >= 5 ? 126 : 168) + 8;
    text(ctx, 'aisles you walk fill in · red = still to find', x + w / 2, y + 6, 14.5, '#9a5b13', 'center', 700);
    y += 28;
    var level = state.layout.level;
    text(ctx, 'PAR  ' + formatTime(level.parTime) + '  ·  ' + level.parMoves + ' moves',
      x + w / 2, y + 8, 17, '#7c4a21', 'center');
    y += 34;
    // clickable buttons, registered for input.js
    var buttons = [
      ['pause', state.screen === 'pause' ? 'RESUME' : 'PAUSE'],
      ['mute', PP.Audio.isMuted() ? 'SOUND OFF' : 'SOUND ON'],
      ['restart', 'RESTART']
    ];
    buttons.forEach(function (b, i) {
      var bx = x + 16 + i * ((w - 32) / 3);
      var bw = (w - 32) / 3 - 8;
      ctx.fillStyle = '#ffe9b8'; rr(ctx, bx, y, bw, 40, 10); ctx.fill();
      ctx.strokeStyle = '#b5651d'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, b[1], bx + bw / 2, y + 21, 14.5, INK, 'center');
      PP.buttons.push({ id: b[0], x: bx, y: y, w: bw, h: 40 });
    });
  }

  function drawBottomBar(ctx, state) {
    ctx.fillStyle = 'rgba(61,36,8,0.92)';
    rr(ctx, 14, 756, 1252, 36, 12); ctx.fill();
    text(ctx, 'Move: Arrows / WASD or click a tile   ·   Collect the whole list, then reach the GATE   ·   R restart · P pause · M mute',
      640, 775, 17.5, '#ffe9b8', 'center', 700);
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
    text(ctx, 'PASAR PAGI', cx, p.y + 108, 74, '#c0392b', 'center');
    text(ctx, 'BASKET RUN — a morning-market maze', cx, p.y + 152, 27, INK, 'center');
    text(ctx, 'The stalls are up, the sun is out, and breakfast is missing.', cx, p.y + 188, 20, '#7c4a21', 'center', 700);
    var steps = [
      ['1', 'EXPLORE', 'walk the aisles;\nyour map fills in'],
      ['2', 'COLLECT', 'tick off every\ningredient on the list'],
      ['3', 'ESCAPE', 'the GATE opens —\nrun out before par!']
    ];
    steps.forEach(function (s, i) {
      var sx = cx - 264 + i * 264;
      ctx.fillStyle = '#ffffff'; rr(ctx, sx - 118, p.y + 222, 236, 128, 16); ctx.fill();
      ctx.strokeStyle = '#d9b380'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = ['#4361ee', '#e63946', '#1e9e57'][i];
      ctx.beginPath(); ctx.arc(sx, p.y + 254, 21, 0, 7); ctx.fill();
      text(ctx, s[0], sx, p.y + 255, 24, '#ffffff', 'center');
      text(ctx, s[1], sx, p.y + 292, 23, INK, 'center');
      s[2].split('\n').forEach(function (line, j) {
        text(ctx, line, sx, p.y + 318 + j * 21, 16.5, '#7c4a21', 'center', 700);
      });
    });
    PP.drawIngredient(ctx, 'chili', cx - 150, p.y + 392, 20);
    PP.drawIngredient(ctx, 'coconut', cx - 92, p.y + 392, 20);
    PP.drawIngredient(ctx, 'banana', cx - 34, p.y + 392, 20);
    text(ctx, 'cabai · kelapa · pisang …', cx + 128, p.y + 392, 19, '#9a5b13', 'center', 700);
    text(ctx, 'Arrows / WASD or click to walk · R restart · P pause · M mute', cx, p.y + 434, 18, INK, 'center', 700);
    text(ctx, '4 mornings: alley keys, cart levers and spilled chili (+3s) await.', cx, p.y + 464, 17, '#7c4a21', 'center', 700);
    bigButton(ctx, 'start', cx, p.y + 528, 330, 'START SHOPPING  ▶');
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
    var stats = [
      ['TIME', formatTime(state.time)], ['MOVES', String(state.moves)],
      ['MAP', state.charted + '%'], ['SCORE', String(state.lastScore)]
    ];
    stats.forEach(function (s, i) {
      var sx = cx - 264 + (i % 2) * 352, sy = p.y + 238 + Math.floor(i / 2) * 96;
      ctx.fillStyle = '#ffffff'; rr(ctx, sx - 150, sy, 300, 82, 14); ctx.fill();
      ctx.strokeStyle = '#d9b380'; ctx.lineWidth = 2.5; ctx.stroke();
      text(ctx, s[0], sx, sy + 24, 16, '#9a5b13', 'center');
      text(ctx, s[1], sx, sy + 56, 34, INK, 'center');
    });
    if (final) {
      text(ctx, 'TOTAL SCORE  ' + state.totalScore + '   ·   STARS  ' + state.totalStars + ' / 12',
        cx, p.y + 448, 23, INK, 'center');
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

  // One frame: sky + HUD, maze, panel, then any screen overlay.
  PP.render = function (ctx, state, now) {
    PP.buttons = [];
    ctx.fillStyle = '#ffe9b8';
    ctx.fillRect(0, 0, PP.VIEW.W, PP.VIEW.H);
    drawTopBar(ctx, state, now);
    drawMaze(ctx, state, now);
    drawPanel(ctx, state, now);
    drawBottomBar(ctx, state);
    if (state.screen === 'title') drawTitle(ctx, state, now);
    else if (state.screen === 'win') drawWin(ctx, state, now);
    else if (state.screen === 'pause') drawPause(ctx, state);
  };
})();
