(function () {
  'use strict';

  var audio = document.getElementById('bgm');
  var btn   = document.getElementById('music-btn');
  var hint  = document.getElementById('tap-hint');

  var API = {
    playing: false,
    level: 0,
    hasAnalyser: false
  };
  window.PartyAudio = API;

  if (!audio) return;

  audio.volume = 0.0;
  var targetVolume = 0.85;

  var ctxAudio = null, analyser = null, bins = null;

  function setupAnalyser() {
    if (analyser) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctxAudio = new AC();
      var src = ctxAudio.createMediaElementSource(audio);
      analyser = ctxAudio.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      src.connect(analyser);
      analyser.connect(ctxAudio.destination);
      bins = new Uint8Array(analyser.frequencyBinCount);
      API.hasAnalyser = true;
    } catch (e) {

      analyser = null;
      API.hasAnalyser = false;
    }
  }

  function readLevel() {
    if (!analyser || !API.playing) {
      API.level += (0 - API.level) * 0.08;
      return;
    }
    analyser.getByteFrequencyData(bins);
    var sum = 0, n = 10;
    for (var i = 1; i <= n; i++) sum += bins[i];
    var v = (sum / n) / 255;
    API.level += (v - API.level) * 0.35;
  }
  setInterval(readLevel, 1000 / 30);

  setInterval(function () {
    var t = API.playing ? targetVolume : 0;
    audio.volume = Math.max(0, Math.min(1, audio.volume + (t - audio.volume) * 0.08));
  }, 60);

  function paint() {
    btn.classList.toggle('is-paused', !API.playing);
  }

  function showHint(show) {
    if (hint) hint.hidden = !show;
    btn.classList.toggle('needs-tap', !!show);
  }

  function play() {
    setupAnalyser();
    if (ctxAudio && ctxAudio.state === 'suspended') ctxAudio.resume();
    var p = audio.play();
    if (p && p.catch) {
      return p.then(function () {
        API.playing = true;
        showHint(false);
        paint();
      }).catch(function () {
        API.playing = false;
        paint();
        return Promise.reject();
      });
    }
    API.playing = !audio.paused;
    paint();
    return Promise.resolve();
  }

  function pause() {
    audio.pause();
    API.playing = false;
    paint();
  }

  function toggle() {
    if (API.playing) pause();
    else play().then(function () { showHint(false); }, function () {});
  }

  audio.addEventListener('play',  function () { API.playing = true;  paint(); });
  audio.addEventListener('pause', function () { API.playing = false; paint(); });
  audio.addEventListener('error', function () {

    API.playing = false;
    showHint(false);
    paint();
    btn.title = 'Music file not found in assets/audio/';
  });

  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    toggle();
  });

  function armFirstGesture() {
    var events = ['pointerdown', 'touchstart', 'keydown'];
    function once() {
      events.forEach(function (ev) { window.removeEventListener(ev, once); });
      play().then(function () {}, function () {});
    }
    events.forEach(function (ev) { window.addEventListener(ev, once, { passive: true }); });
  }

  function boot() {
    play().then(function () {
      showHint(false);
    }, function () {
      showHint(true);
      armFirstGesture();

      setTimeout(function () { if (hint) hint.hidden = true; }, 8000);
    });
  }

  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', boot);

  paint();
})();
