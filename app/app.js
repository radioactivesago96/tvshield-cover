/* TVShield Cover - DOM + LG webOS glue. Plain ES5 so it runs on older webOS TV browsers. */
(function () {
  var YT_ID = 'youtube.leanback.v4';
  var STORE_KEY = 'tvshieldcover.settings';
  var LONG_PRESS_MS = 700;
  var SPLASH_MS = 2000;
  var Core = window.Core;

  function $(id) { return document.getElementById(id); }

  var settings;
  try { settings = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (e) { settings = null; }
  var st = Core.create(settings);

  var okTimer = null, okLongFired = false, okFromSplash = false;
  var msg = '';

  /* ---------- LG webOS services (no library needed) ---------- */
  function luna(uri, params, cb) {
    try {
      var b = new window.PalmServiceBridge();
      b.onservicecallback = function (r) { if (cb) { try { cb(JSON.parse(r)); } catch (e) { cb({}); } } };
      b.call(uri, JSON.stringify(params || {}));
      return true;
    } catch (e) { return false; }
  }

  function launchYouTube() {
    msg = '';
    var started = luna('luna://com.webos.applicationManager/launch', { id: YT_ID }, function (r) {
      if (r && r.returnValue === false) { msg = 'Could not open YouTube. Is it installed?'; render(); }
    });
    if (!started) { msg = 'Preview mode: YouTube would open now'; render(); }
  }

  function quitApp() {
    try { if (window.PalmSystem && window.PalmSystem.platformBack) { window.PalmSystem.platformBack(); return; } } catch (e) {}
    try { window.close(); } catch (e2) {}
  }

  /* ---------- effects ---------- */
  function run(fx) {
    for (var i = 0; i < fx.length; i++) {
      switch (fx[i]) {
        case 'launch': launchYouTube(); break;
        case 'save': try { localStorage.setItem(STORE_KEY, JSON.stringify(st.s)); } catch (e) {} break;
        case 'quit': quitApp(); break;
      }
    }
  }

  function send(ev) { msg = ''; run(Core.handle(st, ev)); render(); }

  /* ---------- rendering ---------- */
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function tick() {
    var d = new Date(), h = d.getHours(), hour = h, suffix = '';
    if (!st.s.hour24) { suffix = h >= 12 ? ' PM' : ' AM'; hour = h % 12; if (hour === 0) hour = 12; }
    else hour = pad(h);
    $('time').textContent = hour + ':' + pad(d.getMinutes()) + suffix;
    $('date').textContent = DAYS[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate();
    $('greeting').textContent = h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }

  function render() {
    var wp = 'wp-' + Core.WALLPAPERS[st.s.wallpaper];
    $('app').className = wp;
    $('splash').className = wp + (st.screen === 'splash' ? '' : ' gone');
    tick();

    var onCover = st.screen === 'cover' || st.screen === 'quit';
    $('tile').hidden = !onCover;
    $('hint').hidden = st.screen !== 'cover';
    $('msg').textContent = msg;
    $('settings').hidden = st.screen !== 'settings';
    $('dialog').hidden = st.screen !== 'quit';

    if (st.screen === 'settings') {
      $('v0').textContent = '‹   ' + Core.LABELS[Core.WALLPAPERS[st.s.wallpaper]] + '   ›';
      $('v1').textContent = '‹   ' + (st.s.hour24 ? '24-hour' : '12-hour') + '   ›';
      for (var i = 0; i < 2; i++) $('row' + i).className = 'row' + (i === st.row ? ' focus' : '');
    }
    if (st.screen === 'quit') {
      $('btnStay').className = 'btn' + (st.quitSel === 0 ? ' focus' : '');
      $('btnQuit').className = 'btn' + (st.quitSel === 1 ? ' focus' : '');
    }
  }

  /* ---------- remote control ---------- */
  var KEYS = { 13: 'ok', 461: 'back', 27: 'back', 8: 'back', 37: 'left', 38: 'up', 39: 'right', 40: 'down' };

  document.addEventListener('keydown', function (e) {
    var k = KEYS[e.keyCode];
    if (!k) return;
    e.preventDefault();
    if (k === 'ok') {
      if (okTimer || okLongFired) return; // ignore auto-repeat while held
      okFromSplash = st.screen === 'splash';
      okTimer = setTimeout(function () { okTimer = null; okLongFired = true; send('okLong'); }, LONG_PRESS_MS);
      return;
    }
    send(k);
  });

  document.addEventListener('keyup', function (e) {
    if (KEYS[e.keyCode] !== 'ok') return;
    e.preventDefault();
    if (okTimer) {
      clearTimeout(okTimer); okTimer = null;
      // a press that began on the splash only skips it, even if the splash ended before the button was released
      if (!okFromSplash || st.screen === 'splash') send('ok');
    }
    okLongFired = false; okFromSplash = false;
  });

  /* ---------- coming back from YouTube / Home ---------- */
  var wasHidden = false;
  function onVisibility() {
    if (document.hidden || document.webkitHidden) { wasHidden = true; return; }
    if (wasHidden) { wasHidden = false; send('resume'); }
  }
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('webkitvisibilitychange', onVisibility);
  document.addEventListener('webOSRelaunch', function () { send('resume'); });

  setInterval(tick, 1000);
  send('start');
  setTimeout(function () { send('splashDone'); }, SPLASH_MS); // splash fades out on its own; it never opens YouTube
})();
