/* TVShield Cover - pure logic (no DOM, no TV services), so it can be tested in Node.
   handle(state, event) mutates state and returns a list of effects for app.js to run. */
(function (root) {
  var WALLPAPERS = ['mountains', 'forest', 'lake', 'hills', 'aurora', 'midnight', 'sunset', 'ocean', 'ember', 'mono'];
  var LABELS = {
    mountains: 'Misty Mountains', forest: 'Pine Forest', lake: 'Moonlit Lake', hills: 'Golden Hills',
    aurora: 'Aurora', midnight: 'Midnight', sunset: 'Sunset', ocean: 'Ocean', ember: 'Ember', mono: 'Mono'
  };
  var SETTING_ROWS = 2; // wallpaper, clock

  function defaults() {
    return { wallpaper: 0, hour24: false };
  }

  function sanitize(s) {
    var d = defaults();
    s = s || {};
    return {
      wallpaper: (s.wallpaper >= 0 && s.wallpaper < WALLPAPERS.length) ? s.wallpaper | 0 : d.wallpaper,
      hour24: s.hour24 === true
    };
  }

  function create(settings) {
    return { screen: 'splash', row: 0, quitSel: 0, s: sanitize(settings) };
  }

  function wrap(i, n, step) { return (i + step + n) % n; }

  // events: start, resume, splashDone, ok, okLong, back, left, right, up, down
  function handle(st, ev) {
    var fx = [];

    if (ev === 'start') { st.screen = 'splash'; return fx; }
    if (ev === 'resume') { st.screen = 'cover'; return fx; }   // back from YouTube / relaunched: show the cover
    if (ev === 'splashDone') { if (st.screen === 'splash') st.screen = 'cover'; return fx; }

    // any button on the splash just skips it - it never opens YouTube or the quit dialog
    if (st.screen === 'splash') { st.screen = 'cover'; return fx; }

    switch (ev) {
      case 'ok':
        if (st.screen === 'cover') fx.push('launch');
        else if (st.screen === 'settings') { st.screen = 'cover'; fx.push('save'); }
        else if (st.screen === 'quit') {
          if (st.quitSel === 1) fx.push('quit');
          else st.screen = 'cover';
        }
        break;

      case 'okLong':
        if (st.screen === 'cover') { st.screen = 'settings'; st.row = 0; }
        break;

      case 'back': // Back/Home never leaves the app by itself
        if (st.screen === 'cover') { st.screen = 'quit'; st.quitSel = 0; }
        else if (st.screen === 'settings') { st.screen = 'cover'; fx.push('save'); }
        else if (st.screen === 'quit') { st.screen = 'cover'; }
        break;

      case 'up':
        if (st.screen === 'settings') st.row = wrap(st.row, SETTING_ROWS, -1);
        break;
      case 'down':
        if (st.screen === 'settings') st.row = wrap(st.row, SETTING_ROWS, 1);
        break;

      case 'left':
      case 'right': {
        var step = ev === 'left' ? -1 : 1;
        if (st.screen === 'settings') {
          if (st.row === 0) st.s.wallpaper = wrap(st.s.wallpaper, WALLPAPERS.length, step);
          else st.s.hour24 = !st.s.hour24;
          fx.push('save');
        } else if (st.screen === 'quit') {
          st.quitSel = st.quitSel ? 0 : 1;
        }
        break;
      }
    }
    return fx;
  }

  var api = { WALLPAPERS: WALLPAPERS, LABELS: LABELS, defaults: defaults, sanitize: sanitize, create: create, handle: handle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Core = api;
})(this);
