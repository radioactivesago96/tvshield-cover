const assert = require('assert');
const C = require('../app/core.js');

let n = 0;
function t(name, fn) { fn(); n++; console.log('ok  ' + name); }
const fresh = (s) => C.create(s);
const onCover = (s) => { const st = fresh(s); C.handle(st, 'start'); C.handle(st, 'splashDone'); return st; };

t('app starts on the splash and does NOT auto-launch YouTube', () => {
  const st = fresh(); assert.deepStrictEqual(C.handle(st, 'start'), []); assert.strictEqual(st.screen, 'splash');
});
t('splash ends on its own and shows the cover', () => {
  const st = onCover(); assert.strictEqual(st.screen, 'cover');
});
t('a late splashDone never disturbs another screen', () => {
  const st = onCover(); C.handle(st, 'back'); assert.strictEqual(st.screen, 'quit');
  C.handle(st, 'splashDone'); assert.strictEqual(st.screen, 'quit');
});
t('any button on the splash only skips it (no YouTube, no quit dialog)', () => {
  for (const ev of ['ok', 'back', 'okLong', 'left', 'right', 'up', 'down']) {
    const st = fresh(); C.handle(st, 'start');
    assert.deepStrictEqual(C.handle(st, ev), [], ev); assert.strictEqual(st.screen, 'cover', ev);
  }
});
t('OK on the cover launches YouTube', () => {
  assert.deepStrictEqual(C.handle(onCover(), 'ok'), ['launch']);
});
t('Back on the cover opens the quit dialog, never quits directly', () => {
  const st = onCover();
  assert.deepStrictEqual(C.handle(st, 'back'), []); assert.strictEqual(st.screen, 'quit'); assert.strictEqual(st.quitSel, 0);
});
t('quit dialog: OK on Stay returns to cover', () => {
  const st = onCover(); C.handle(st, 'back');
  assert.deepStrictEqual(C.handle(st, 'ok'), []); assert.strictEqual(st.screen, 'cover');
});
t('quit dialog: Right then OK quits', () => {
  const st = onCover(); C.handle(st, 'back'); C.handle(st, 'right');
  assert.deepStrictEqual(C.handle(st, 'ok'), ['quit']);
});
t('quit dialog: Back stays in the app', () => {
  const st = onCover(); C.handle(st, 'back'); C.handle(st, 'back'); assert.strictEqual(st.screen, 'cover');
});
t('resume (back from YouTube / Home) shows the cover and does not launch', () => {
  const st = onCover(); C.handle(st, 'back');
  assert.deepStrictEqual(C.handle(st, 'resume'), []); assert.strictEqual(st.screen, 'cover');
});
t('long OK opens settings; wallpaper and clock cycle and persist', () => {
  const st = onCover(); C.handle(st, 'okLong');
  assert.strictEqual(st.screen, 'settings');
  assert.deepStrictEqual(C.handle(st, 'right'), ['save']); assert.strictEqual(st.s.wallpaper, 1);
  C.handle(st, 'left'); C.handle(st, 'left'); assert.strictEqual(st.s.wallpaper, C.WALLPAPERS.length - 1);
  C.handle(st, 'down'); C.handle(st, 'right'); assert.strictEqual(st.s.hour24, true);
  C.handle(st, 'down'); assert.strictEqual(st.row, 0);
  assert.deepStrictEqual(C.handle(st, 'back'), ['save']); assert.strictEqual(st.screen, 'cover');
});
t('Back in settings never quits the app', () => {
  const st = onCover(); C.handle(st, 'okLong');
  assert.ok(!C.handle(st, 'back').includes('quit'));
});
t('Left/Right on the cover do nothing', () => {
  const st = onCover(); assert.deepStrictEqual(C.handle(st, 'left'), []); assert.strictEqual(st.screen, 'cover');
});
t('nature wallpapers come first and every wallpaper has a label', () => {
  assert.deepStrictEqual(C.WALLPAPERS.slice(0, 4), ['mountains', 'forest', 'lake', 'hills']);
  C.WALLPAPERS.forEach((w) => assert.ok(C.LABELS[w], w));
});
t('bad or old saved settings fall back to defaults', () => {
  assert.deepStrictEqual(C.sanitize({ wallpaper: 99, hour24: 'x' }), C.defaults());
  assert.deepStrictEqual(C.sanitize(null), C.defaults());
  assert.deepStrictEqual(C.sanitize({ wallpaper: 2, delay: 1, hour24: true }), { wallpaper: 2, hour24: true });
});

console.log('\n' + n + ' checks passed');
