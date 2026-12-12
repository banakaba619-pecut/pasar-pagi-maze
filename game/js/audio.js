// audio.js — every Pasar Pagi sound is synthesised live with WebAudio:
// market birdsong ambience, a soft gamelan-ish pluck loop, and game feedback.
(function () {
  'use strict';
  var PP = window.PP = window.PP || {};

  var ctx = null, master = null, muted = false, musicTimer = null, birdTimer = null;
  var noteIndex = 0;
  // Pelog-flavoured pentatonic plucks, gentle enough to shop to.
  var SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99];
  var PATTERN = [0, 2, 4, 3, 5, 4, 2, 1, 0, 2, 3, 2, 4, 6, 5, 4];

  function ensureContext() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ensureContext()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(dur, vol, delay) {
    if (!ensureContext()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var len = Math.floor(ctx.sampleRate * dur);
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buffer;
    var filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
    var gain = ctx.createGain(); gain.gain.value = vol;
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t0);
  }

  PP.Audio = {
    unlock: function () { ensureContext(); },
    isMuted: function () { return muted; },
    toggleMute: function () {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    step: function () { noiseBurst(0.05, 0.05); },
    bump: function () { tone(140, 0.12, 'triangle', 0.16, 90); },
    pickup: function (count) {
      var base = 660 + count * 90;
      tone(base, 0.16, 'sine', 0.22);
      tone(base * 1.5, 0.22, 'sine', 0.18, null, 0.07);
    },
    key: function () {
      [880, 1174.66, 1567.98].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.2, null, i * 0.08); });
    },
    door: function () { noiseBurst(0.35, 0.16); tone(196, 0.35, 'triangle', 0.14, 262); },
    lever: function () { tone(330, 0.1, 'square', 0.07, 220); noiseBurst(0.25, 0.12, 0.05); },
    spill: function () { tone(520, 0.28, 'sawtooth', 0.08, 180); noiseBurst(0.2, 0.1); },
    gateOpen: function () {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone(f, 0.4, 'triangle', 0.2, null, i * 0.11);
      });
    },
    win: function () {
      [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.5].forEach(function (f, i) {
        tone(f, 0.45, 'triangle', 0.2, null, i * 0.13);
      });
      noiseBurst(0.6, 0.05, 0.2);
    },
    click: function () { tone(740, 0.07, 'sine', 0.12); },
    combo: function (mult) {
      var base = 880 + mult * 160;
      [0, 1, 2].forEach(function (i) {
        tone(base * (1 + i * 0.25), 0.14, 'triangle', 0.16, null, i * 0.06);
      });
    },
    quest: function () {
      [783.99, 1046.5, 1318.5, 1567.98].forEach(function (f, i) {
        tone(f, 0.22, 'triangle', 0.18, null, i * 0.09);
      });
    },
    meow: function () {
      tone(760, 0.16, 'sine', 0.1, 980);
      tone(980, 0.22, 'sine', 0.09, 620, 0.15);
    },
    startAmbience: function () {
      if (!ensureContext() || musicTimer) return;
      musicTimer = setInterval(function () {
        if (muted) return;
        var f = SCALE[PATTERN[noteIndex % PATTERN.length] % SCALE.length];
        tone(f, 0.9, 'sine', 0.045);
        tone(f * 2, 0.5, 'sine', 0.015);
        noteIndex++;
      }, 460);
      birdTimer = setInterval(function () {
        if (muted || Math.random() < 0.45) return;
        var f = 2200 + Math.random() * 1400;
        tone(f, 0.12, 'sine', 0.028, f * 1.25);
        tone(f * 1.1, 0.1, 'sine', 0.022, f * 0.9, 0.16);
      }, 2600);
    }
  };
})();
