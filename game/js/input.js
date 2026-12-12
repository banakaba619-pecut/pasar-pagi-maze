// input.js — keyboard, mouse and touch for Pasar Pagi.
// Arrows/WASD walk, clicking a tile pathfinds there, buttons are canvas regions
// registered by the renderer each frame.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};
  PP.buttons = [];

  var KEY_DIRS = {
    ArrowUp: [0, -1], KeyW: [0, -1],
    ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0],
    ArrowRight: [1, 0], KeyD: [1, 0]
  };

  PP.attachInput = function (canvas, game) {
    var held = [];
    function heldDir() { return held.length ? KEY_DIRS[held[held.length - 1]] : null; }

    window.addEventListener('keydown', function (ev) {
      PP.Audio.unlock();
      if (KEY_DIRS[ev.code]) {
        ev.preventDefault();
        if (held.indexOf(ev.code) < 0) held.push(ev.code);
        game.setHeldDir(heldDir());
        return;
      }
      if (ev.code === 'Digit1' || ev.code === 'Digit2' || ev.code === 'Digit3') {
        game.setModeByIndex(Number(ev.code.slice(-1)) - 1);
      }
      else if (ev.code === 'Enter' || ev.code === 'Space') { ev.preventDefault(); game.confirm(); }
      else if (ev.code === 'KeyR') game.restart();
      else if (ev.code === 'KeyM') game.toggleMute();
      else if (ev.code === 'KeyP' || ev.code === 'Escape') game.togglePause();
    });
    window.addEventListener('keyup', function (ev) {
      var i = held.indexOf(ev.code);
      if (i >= 0) held.splice(i, 1);
      game.setHeldDir(heldDir());
    });
    window.addEventListener('blur', function () { held = []; game.setHeldDir(null); });

    function canvasPoint(ev) {
      var rect = canvas.getBoundingClientRect();
      var src = ev.touches && ev.touches[0] ? ev.touches[0] : ev;
      return {
        x: (src.clientX - rect.left) * (canvas.width / rect.width),
        y: (src.clientY - rect.top) * (canvas.height / rect.height)
      };
    }

    function press(ev) {
      PP.Audio.unlock();
      var p = canvasPoint(ev);
      for (var i = PP.buttons.length - 1; i >= 0; i--) {
        var b = PP.buttons[i];
        if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
          game.pressButton(b.id);
          return;
        }
      }
      game.clickTile(p.x, p.y);
    }
    canvas.addEventListener('mousedown', press);
    canvas.addEventListener('touchstart', function (ev) { ev.preventDefault(); press(ev); },
      { passive: false });
  };
})();
