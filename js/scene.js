(function () {
  'use strict';

  var BG_W = 1920, BG_H = 1080;
  var W = 1920;
  var H = 1080;
  var BG_SCALE = 1, BG_X = 0, BG_Y = 0;
  var EXTRA = 0;
  var ROAD_EXTRA = 0;
  var SKY  = '#200955';
  var ROAD = '#251050';

  var FW = 16, FH = 24;
  var SCALE = 14;
  var BPM = 128;
  var GROUND_Y = 886;
  var SPRITE_TOP = 550;

  var isNarrow = false;
  var S = 1;
  var SPR = 14;

  function bx(u) { return BG_X + u * BG_SCALE; }
  function by(v) { return BG_Y + v * BG_SCALE; }

  var ROADIES = [
    { id: '01', name: 'Sri Omai',    xWide: 398,  from: 'left',  delay: 0.10, hue: '#ff6a13' },
    { id: '02', name: 'Martha Bhaq', xWide: 712,  from: 'left',  delay: 0.55, hue: '#ffc24a' },
    { id: '03', name: 'Miko Reng',   xWide: 998,  from: 'right', delay: 0.35, hue: '#7b5cff' },
    { id: '04', name: 'Lala Phan',   xWide: 1298, from: 'right', delay: 0.80, hue: '#ff3d9a' }
  ];

  var WALK_SPEED = 430;
  var SPEAKERS = [{ x: 120, y: 645 }, { x: 120, y: 737 },
                  { x: 1800, y: 645 }, { x: 1800, y: 737 }];

  var CONFETTI_COLORS = ['#ff6a13', '#ffc24a', '#7b5cff', '#ff3d9a', '#fdf6e3', '#49e0c0'];

  var LOGO_ART = { x: 40, y: 125, w: 320, h: 155 };

  var TAGLINE = [
    { text: 'One Way Ticket',      color: '#ffb349' },
    { text: 'to the Midnight Set (ft. Leo)', color: '#ffeed4' }
  ];
  var TAG_OUTLINE = '#1c0844';
  var TAG_FAMILY  = '"Baloo 2", "Helvetica Neue", Helvetica, Arial, sans-serif';
  var TAG_SIZE = 52, TAG_TOP = 300, TAG_LINE = 64;

  var reduceMotion = window.matchMedia &&
                     window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var cv  = document.getElementById('scene');
  var ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  function load(src) {
    return new Promise(function (res) {
      var img = new Image();
      img.onload  = function () { res(img); };
      img.onerror = function () { res(null); };
      img.src = src;
    });
  }

  var IMG = { bg: null, logo: null, sprite: {} };

  function loadAll() {
    var jobs = [
      load('assets/layer/Jalan.png').then(function (i)    { IMG.bg = i; }),
      load('assets/layer/BlastRem.png').then(function (i) { IMG.logo = i; })
    ];
    ROADIES.forEach(function (r) {
      IMG.sprite[r.id] = { jalan: [], tari: [] };
      ['Jalan', 'Tari'].forEach(function (anim) {
        for (var n = 1; n <= 4; n++) {
          (function (anim, n) {
            jobs.push(load('assets/sprite/' + r.id + '/' + anim + '-0' + n + '.png')
              .then(function (i) { IMG.sprite[r.id][anim.toLowerCase()][n - 1] = i; }));
          })(anim, n);
        }
      });
    });
    return Promise.all(jobs);
  }

  var stars = [];
  var crt = null;
  var LOGO_W = 392, LOGO_CY = 152;
  var ALL_IN = 0;

  function layout() {

    var box = cv.getBoundingClientRect();
    var vw = Math.max(1, Math.round(box.width  || window.innerWidth));
    var vh = Math.max(1, Math.round(box.height || window.innerHeight));
    var aspect = Math.max(0.3, vw / vh);

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (vw * dpr > 2400) dpr = 2400 / vw;

    if (aspect >= BG_W / BG_H) {

      H = BG_H;
      W = Math.round(BG_H * aspect);
      BG_SCALE = W / BG_W;
      BG_X = 0;
      BG_Y = H - BG_H * BG_SCALE;
      EXTRA = 0;
      ROAD_EXTRA = 0;
    } else {

      W = BG_W;
      H = Math.round(Math.min(4800, BG_W / aspect));
      BG_SCALE = 1;
      BG_X = 0;
      var spare = H - BG_H;
      ROAD_EXTRA = Math.round(Math.min(spare * 0.38, 900));
      EXTRA = spare - ROAD_EXTRA;
      BG_Y = EXTRA;
    }

    isNarrow = aspect < 1.25;

    cv.width  = Math.round(vw * dpr);
    cv.height = Math.round(vh * dpr);
    S = cv.width / W;
    ctx.imageSmoothingEnabled = false;

    if (isNarrow) {
      SCALE = 19;
      SPR = SCALE * BG_SCALE;
      var cw = FW * SPR;
      var gap = 42;
      var total = cw * 4 + gap * 3;
      var x0 = Math.round((W - total) / 2);
      ROADIES.forEach(function (r, i) { r.x = x0 + i * (cw + gap); });
    } else {
      SCALE = 14;
      SPR = SCALE * BG_SCALE;
      ROADIES.forEach(function (r) { r.x = bx(r.xWide); });
    }
    SPRITE_TOP = by(GROUND_Y) - FH * SPR;

    ROADIES.forEach(function (r) {
      r.startX  = (r.from === 'left') ? -(FW * SPR + 120) : W + 120;
      r.flip    = (r.from === 'right');
      r.arriveT = r.delay + Math.abs(r.x - r.startX) / (WALK_SPEED * BG_SCALE);
      if (r.phase === undefined) r.phase = Math.random() * Math.PI * 2;
    });
    ALL_IN = ROADIES.reduce(function (m, r) { return Math.max(m, r.arriveT); }, 0);

    var maxTagW = W * (isNarrow ? 0.90 : 0.76);
    TAG_SIZE = isNarrow ? W * 0.070 : 54 * BG_SCALE;
    var widest = 0;
    ctx.font = '800 ' + TAG_SIZE + 'px ' + TAG_FAMILY;
    for (var li = 0; li < TAGLINE.length; li++) {
      widest = Math.max(widest, ctx.measureText(TAGLINE[li].text).width);
    }
    if (widest > maxTagW) TAG_SIZE *= maxTagW / widest;

    TAG_LINE = TAG_SIZE * 1.18;
    var tagH = TAG_LINE * TAGLINE.length;
    var headGap = (isNarrow ? 86 : 44) * BG_SCALE;
    TAG_TOP = SPRITE_TOP - headGap - tagH;

    var room = TAG_TOP - 16;
    var maxLogoH = isNarrow ? LOGO_ART.h * (W * 0.74 / LOGO_ART.w)
                            : LOGO_ART.h * BG_SCALE * 1.225;
    var lh = Math.max(60, Math.min(maxLogoH, room * 0.85));
    LOGO_W = lh / LOGO_ART.h * LOGO_ART.w;
    LOGO_CY = Math.max(lh / 2 + 12, TAG_TOP - lh / 2 - (isNarrow ? 70 : 24) * BG_SCALE);

    stars = [];
    if (EXTRA > 40) {
      var n = Math.round(EXTRA / 14);
      for (var i = 0; i < n; i++) {
        stars.push({
          x: Math.random() * W,
          y: Math.random() * (EXTRA + 120 * BG_SCALE),
          s: Math.random() < 0.75 ? 4 : 7,
          a: 0.25 + Math.random() * 0.5,
          tw: Math.random() * 6.28
        });
      }
    }

    roadMarks = [];
    if (ROAD_EXTRA > 20) {
      var mn = Math.round(ROAD_EXTRA / 10);
      for (var k = 0; k < mn; k++) {
        roadMarks.push({
          x: Math.random() * W,
          y: Math.random() * (ROAD_EXTRA - 6),
          w: 20 + Math.random() * 90,
          a: 0.05 + Math.random() * 0.12,
          c: Math.random() < 0.3 ? '#ff6a13' : '#4a2a8c'
        });
      }
    }

    buildCRT();
  }

  function buildCRT() {
    var cw = cv.width, chh = cv.height;
    crt = document.createElement('canvas');
    crt.width = cw; crt.height = chh;
    var c = crt.getContext('2d');

    var tile = document.createElement('canvas');
    tile.width = 4; tile.height = 4;
    var tc = tile.getContext('2d');
    tc.fillStyle = 'rgba(0,0,0,0.22)';
    tc.fillRect(0, 2, 4, 2);

    c.globalAlpha = 0.22;
    c.fillStyle = c.createPattern(tile, 'repeat');
    c.fillRect(0, 0, cw, chh);
    c.globalAlpha = 1;

    var r1 = Math.min(cw, chh) * 0.42;
    var r2 = Math.max(cw, chh) * 0.78;
    var g = c.createRadialGradient(cw / 2, chh / 2, r1, cw / 2, chh / 2, r2);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(8,3,22,0.62)');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, chh);
  }

  var pointer = { x: -9999, y: -9999, active: false, holdUntil: 0 };

  function toScene(clientX, clientY) {
    var b = cv.getBoundingClientRect();
    var k = W / Math.max(1, b.width);
    return { x: (clientX - b.left) * k, y: (clientY - b.top) * k };
  }

  cv.addEventListener('mousemove', function (e) {
    var p = toScene(e.clientX, e.clientY);
    pointer.x = p.x; pointer.y = p.y; pointer.active = true; pointer.holdUntil = 0;
  });
  cv.addEventListener('mouseleave', function () { pointer.active = false; });

  cv.addEventListener('touchstart', function (e) {
    var t = e.touches[0];
    if (!t) return;
    var p = toScene(t.clientX, t.clientY);
    pointer.x = p.x; pointer.y = p.y; pointer.active = true;
    pointer.holdUntil = performance.now() + 2800;
  }, { passive: true });

  var confetti = [];

  function newConfetto(initial) {
    return {
      x: Math.random() * W,
      y: initial ? Math.random() * H : -30 - Math.random() * 220,
      vy: 55 + Math.random() * 115,
      vx: (Math.random() - 0.5) * 55,
      w: 8 + Math.floor(Math.random() * 3) * 5,
      h: 8 + Math.floor(Math.random() * 3) * 5,
      c: CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0],
      spin: 1.5 + Math.random() * 3.5,
      ph: Math.random() * 6.28
    };
  }

  function setConfettiCount(n) {
    while (confetti.length < n) confetti.push(newConfetto(true));
    if (confetti.length > n) confetti.length = n;
  }

  var notes = [], bursts = [], nextBurst = 2.2;

  function spawnNote() {
    var s = SPEAKERS[(Math.random() * SPEAKERS.length) | 0];
    notes.push({
      x: bx(s.x) + (Math.random() - 0.5) * 60,
      y: by(s.y) - 20,
      vy: -60 - Math.random() * 50,
      life: 0, max: 2.6 + Math.random(),
      sway: 18 + Math.random() * 26, ph: Math.random() * 6.28,
      c: Math.random() < 0.5 ? '#ffc24a' : '#fdf6e3'
    });
  }

  function spawnBurst() {
    var cx = 220 + Math.random() * (W - 440);
    var cy = 90 + Math.random() * (EXTRA + 280 * BG_SCALE);
    var col = CONFETTI_COLORS[(Math.random() * CONFETTI_COLORS.length) | 0];
    for (var k = 0; k < 24; k++) {
      var a = (k / 24) * 6.2832, sp = 150 + Math.random() * 170;
      bursts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                    life: 0, max: 1.1 + Math.random() * 0.6, c: col });
    }
  }

  function px(v) { return Math.round(v); }

  function glow(x, y, r, color, alpha) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 6.2832);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  var roadMarks = [];

  function drawRoad() {
    if (ROAD_EXTRA <= 0) return;
    var y0 = by(BG_H);
    ctx.fillStyle = ROAD;
    ctx.fillRect(0, y0 - 2, W, ROAD_EXTRA + 2);

    for (var i = 0; i < roadMarks.length; i++) {
      var m = roadMarks[i];
      ctx.globalAlpha = m.a;
      ctx.fillStyle = m.c;
      ctx.fillRect(px(m.x), px(y0 + m.y), m.w, 6);
    }
    ctx.globalAlpha = 1;
  }

  function drawSky(t) {
    if (EXTRA <= 0) return;
    ctx.fillStyle = SKY;
    ctx.fillRect(0, 0, W, EXTRA + 2);

    ctx.fillStyle = '#fdf6e3';
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      ctx.globalAlpha = s.a * (0.55 + 0.45 * Math.sin(t * 1.6 + s.tw));
      ctx.fillRect(px(s.x), px(s.y), s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  function drawBeams(t, punch) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var colors = ['#ff6a13', '#7b5cff', '#ffc24a'];
    [0, 1].forEach(function (side) {
      var ox = bx(side === 0 ? 120 : 1800);
      var oy = by(600);
      for (var b = 0; b < 3; b++) {
        var swing = Math.sin(t * (0.45 + b * 0.17) + b * 2.1 + side * 1.3);
        var base  = side === 0 ? -0.55 : Math.PI + 0.55;
        var ang   = base + swing * 0.55 * (side === 0 ? 1 : -1);
        var len   = (1750 * BG_SCALE) + EXTRA;
        var halfW = (70 + 40 * Math.abs(swing)) * BG_SCALE;
        var ex = ox + Math.cos(ang) * len, ey = oy + Math.sin(ang) * len;
        var nx = -Math.sin(ang), ny = Math.cos(ang);
        var g = ctx.createLinearGradient(ox, oy, ex, ey);
        g.addColorStop(0, colors[b]);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.055 + 0.05 * punch;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ex + nx * halfW, ey + ny * halfW);
        ctx.lineTo(ex - nx * halfW, ey - ny * halfW);
        ctx.closePath();
        ctx.fill();
      }
    });
    ctx.restore();
  }

  function drawSpeakers(punch) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    SPEAKERS.forEach(function (s) {
      glow(bx(s.x), by(s.y), (70 + 55 * punch) * BG_SCALE, '#ff6a13', 0.30 + 0.45 * punch);
    });
    ctx.restore();
  }

  function drawFloorLights(t, punch) {
    var gy = by(GROUND_Y + 10);
    var rad = 210 * BG_SCALE;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ROADIES.forEach(function (r, idx) {
      var cx = r.x + FW * SPR / 2;
      var pulse = 0.5 + 0.5 * Math.sin(t * 3.2 + idx * 1.6);
      ctx.globalAlpha = 0.16 + 0.16 * pulse + 0.10 * punch;
      var g = ctx.createRadialGradient(cx, gy, 0, cx, gy, rad);
      g.addColorStop(0, r.hue);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.save();
      ctx.translate(cx, gy);
      ctx.scale(1, 0.32);
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, 6.2832);
      ctx.fill();
      ctx.restore();
    });
    ctx.restore();
  }

  function drawRoadies(t) {
    var cw = FW * SPR, ch = FH * SPR;

    ROADIES.forEach(function (r, idx) {
      if (t < r.delay) return;
      var set = IMG.sprite[r.id];
      if (!set) return;

      var x, y = SPRITE_TOP, frames, f, flip = false;

      if (t < r.arriveT) {
        var p = (t - r.delay) / (r.arriveT - r.delay);
        x = r.startX + (r.x - r.startX) * p;
        frames = set.jalan;
        f = Math.floor((t - r.delay) * 7) % 4;
        flip = r.flip;
      } else {
        var ph = (t - r.arriveT) * (BPM / 60) + r.phase;
        frames = set.tari;
        f = Math.floor(ph * 2) % 4;
        x = r.x + Math.sin(ph * Math.PI * 0.5 + idx) * 7 * BG_SCALE;
        y = SPRITE_TOP - Math.abs(Math.sin(ph * Math.PI)) * 16 * BG_SCALE;
        flip = Math.sin(ph * Math.PI * 0.5 + idx * 1.7) < 0;
      }

      var img = frames && frames[f];
      if (!img) return;
      r._dx = x; r._dy = y;

      ctx.save();
      ctx.globalAlpha = 0.33;
      ctx.fillStyle = '#0d0520';
      ctx.beginPath();
      ctx.ellipse(x + cw / 2, by(GROUND_Y + 8), cw * 0.32, cw * 0.072, 0, 0, 6.2832);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (flip) {
        ctx.translate(px(x) + cw, px(y));
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0, FW, FH, 0, 0, cw, ch);
      } else {
        ctx.drawImage(img, 0, 0, FW, FH, px(x), px(y), cw, ch);
      }
      ctx.restore();
    });
  }

  function drawConfetti(dt, t) {
    confetti.forEach(function (c) {
      c.y += c.vy * dt;
      c.x += (c.vx + Math.sin(t * c.spin + c.ph) * 35) * dt;
      if (c.y > H + 40) {
        var n = newConfetto(false);
        for (var k in n) c[k] = n[k];
      }
      var squash = Math.abs(Math.cos(t * c.spin + c.ph));
      ctx.fillStyle = c.c;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(px(c.x), px(c.y), Math.max(2, px(c.w * squash)), c.h);
    });
    ctx.globalAlpha = 1;
  }

  function drawNotes(dt) {
    for (var i = notes.length - 1; i >= 0; i--) {
      var n = notes[i];
      n.life += dt;
      n.y += n.vy * dt;
      if (n.life > n.max) { notes.splice(i, 1); continue; }
      var x = px(n.x + Math.sin(n.life * 2.4 + n.ph) * n.sway), y = px(n.y);
      ctx.globalAlpha = Math.max(0, 1 - n.life / n.max);
      ctx.fillStyle = n.c;
      ctx.fillRect(x, y + 18, 18, 14);
      ctx.fillRect(x + 14, y - 4, 5, 24);
      ctx.fillRect(x + 19, y - 4, 10, 5);
    }
    ctx.globalAlpha = 1;
  }

  function drawBursts(dt) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = bursts.length - 1; i >= 0; i--) {
      var p = bursts[i];
      p.life += dt;
      if (p.life > p.max) { bursts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 150 * dt;
      ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
      ctx.fillStyle = p.c;
      ctx.fillRect(px(p.x), px(p.y), 8, 8);
    }
    ctx.restore();
  }

  function drawLogo(t, punch) {
    if (!IMG.logo) return;
    var fade = Math.min(1, Math.max(0, (t - 0.3) / 1.2));
    if (fade <= 0) return;

    var scale = (LOGO_W / LOGO_ART.w) * (1 + 0.045 * punch);
    var cy = LOGO_CY + Math.sin(t * 1.7) * 10;

    ctx.save();
    ctx.globalAlpha = fade;
    glow(W / 2, cy, LOGO_W * 0.8, '#ff6a13', 0.18 + 0.22 * punch);
    ctx.translate(W / 2, cy);
    ctx.scale(scale, scale);
    ctx.drawImage(IMG.logo, -(LOGO_ART.x + LOGO_ART.w / 2), -(LOGO_ART.y + LOGO_ART.h / 2));
    ctx.restore();
  }

  function drawTagline(t) {
    var fade = Math.min(1, Math.max(0, (t - (ALL_IN + 0.35)) / 1.4));
    if (fade <= 0) return;

    var drift = Math.sin(t * 1.25) * 7 + (1 - fade) * 26;

    ctx.save();
    ctx.globalAlpha = fade;
    ctx.font = '800 ' + TAG_SIZE + 'px ' + TAG_FAMILY;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = TAG_SIZE * 0.26;
    ctx.strokeStyle = TAG_OUTLINE;

    var i, y;
    for (i = 0; i < TAGLINE.length; i++) {
      y = TAG_TOP + TAG_LINE * (i + 0.5) + drift;
      ctx.strokeText(TAGLINE[i].text, W / 2, y);
    }
    for (i = 0; i < TAGLINE.length; i++) {
      y = TAG_TOP + TAG_LINE * (i + 0.5) + drift;
      ctx.fillStyle = TAGLINE[i].color;
      ctx.fillText(TAGLINE[i].text, W / 2, y);
    }
    ctx.restore();
  }

  var NAME_FONT = '"Press Start 2P", "Helvetica Neue", Helvetica, Arial, sans-serif';

  function updateHover(dt, now) {
    if (pointer.holdUntil && now > pointer.holdUntil) {
      pointer.active = false;
      pointer.holdUntil = 0;
    }
    var top = null;
    ROADIES.forEach(function (r) {
      var inside = false;
      if (pointer.active && r._dx !== undefined) {
        var pad = 26;
        inside = pointer.x >= r._dx - pad && pointer.x <= r._dx + FW * SPR + pad &&
                 pointer.y >= r._dy - pad && pointer.y <= r._dy + FH * SPR + pad;
      }
      if (inside) top = r;
      r._hoverT = Math.max(0, Math.min(1, (r._hoverT || 0) + (inside ? dt * 6 : -dt * 5)));
    });
    cv.style.cursor = top ? 'pointer' : 'default';
  }

  function drawNameplate(r) {
    var a = r._hoverT;
    if (!a || a <= 0.01 || r._dx === undefined) return;

    var label = r.name.toUpperCase();
    var size = Math.round((isNarrow ? 42 : 30) * (isNarrow ? 1 : BG_SCALE));
    ctx.save();
    ctx.font = size + 'px ' + NAME_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    var padX = size * 0.85, padY = size * 0.6;
    var bw = Math.round(ctx.measureText(label).width + padX * 2);
    var bh = Math.round(size + padY * 2);
    var cx = Math.round(Math.min(W - bw / 2 - 12, Math.max(bw / 2 + 12, r._dx + FW * SPR / 2)));
    var cy = Math.round(r._dy - bh * 0.75 - 14 * a);

    ctx.globalAlpha = a;
    glow(cx, cy, bw * 0.9, r.hue, 0.22 * a);

    ctx.fillStyle = '#1b0e3d';
    ctx.fillRect(cx - bw / 2, cy - bh / 2, bw, bh);
    ctx.lineWidth = 6;
    ctx.strokeStyle = r.hue;
    ctx.strokeRect(cx - bw / 2 + 3, cy - bh / 2 + 3, bw - 6, bh - 6);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#0d0520';
    ctx.strokeRect(cx - bw / 2 - 2, cy - bh / 2 - 2, bw + 4, bh + 4);

    ctx.fillStyle = '#1b0e3d';
    ctx.fillRect(cx - 10, cy + bh / 2 - 3, 20, 12);
    ctx.fillStyle = r.hue;
    ctx.fillRect(cx - 10, cy + bh / 2 + 9, 20, 5);

    ctx.fillStyle = '#0d0520';
    ctx.fillText(label, cx + 3, cy + 4);
    ctx.fillStyle = '#fdf6e3';
    ctx.fillText(label, cx, cy + 1);
    ctx.restore();
  }

  var t0 = 0, last = 0, hidden = false;

  document.addEventListener('visibilitychange', function () {
    hidden = document.hidden;
    last = performance.now();
  });

  function frame(now) {
    requestAnimationFrame(frame);
    if (hidden) return;

    if (!t0) { t0 = now; last = now; }
    var t  = (now - t0) / 1000;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    var audio = window.PartyAudio || { level: 0, playing: false };
    var beat  = t * (BPM / 60);
    var metro = Math.pow(1 - (beat % 1), 2.2);
    var punch = Math.min(1, metro * (audio.playing ? 0.45 : 0.75) + audio.level * 1.1);

    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);

    drawSky(t);
    drawRoad();
    if (IMG.bg) ctx.drawImage(IMG.bg, BG_X, BG_Y, BG_W * BG_SCALE, BG_H * BG_SCALE);
    else { ctx.fillStyle = '#2a1458'; ctx.fillRect(0, BG_Y, W, BG_H * BG_SCALE); }

    if (!reduceMotion) drawBeams(t, punch);
    drawSpeakers(punch);
    drawFloorLights(t, punch);

    drawRoadies(t);
    updateHover(dt, now);

    drawConfetti(dt, t);
    if (!reduceMotion) {
      if (Math.random() < dt * 7) spawnNote();
      drawNotes(dt);
      nextBurst -= dt;
      if (nextBurst <= 0) { spawnBurst(); nextBurst = 2.6 + Math.random() * 2.6; }
      drawBursts(dt);
    }

    drawLogo(t, punch);
    drawTagline(t);

    if (crt) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(crt, 0, 0);
      ctx.setTransform(S, 0, 0, S, 0, 0);
    }
    ROADIES.forEach(drawNameplate);
  }

  function resize() {
    layout();
    var small = Math.min(window.innerWidth, window.innerHeight) < 720;
    setConfettiCount(reduceMotion ? 26 : (small ? 60 : 110));
  }

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });
  window.addEventListener('orientationchange', function () {
    setTimeout(resize, 220);
  });

  function fontReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('30px "Press Start 2P"'),
      document.fonts.load('800 54px "Baloo 2"')
    ]).catch(function () {});
  }

  resize();
  Promise.all([loadAll(), fontReady()]).then(function () {
    resize();
    requestAnimationFrame(frame);
  });
})();
