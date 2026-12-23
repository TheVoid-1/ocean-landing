// Behaviour checks: form, keyboard, reduced motion, overflow. URL=... node scripts/check.cjs <shots folder>
const { chromium } = require('playwright');
const out = process.argv[2], URL_ = process.env.URL || 'http://localhost:4173/';
let bad = 0;
const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'PASS' : 'FAIL', n, x); };
const open = async (b, w, h, reducedMotion = 'no-preference') => {
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion }); p.errs = [];
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && p.errs.push(m.text())); p.on('pageerror', (e) => p.errs.push('' + e));
  p.on('request', (r) => { if (r.method() !== 'GET' || !r.url().startsWith(URL_)) p.errs.push('request ' + r.method() + r.url()); });
  await p.goto(URL_); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); return p; };
const active = (p) => p.evaluate(() => { const e = document.activeElement; return e.id || e.name || e.textContent.trim(); });
const errors = (p) => p.$$eval('.err', (l) => l.map((e) => e.textContent).filter(Boolean));
const calKeys = async (b) => {
  const p = await open(b, 1440, 900), on = () => p.evaluate(() => document.activeElement.dataset.d || document.activeElement.id), k = async (x) => { await p.keyboard.press(x); return on(); };
  const plus = (s, n) => new Date(Date.parse(s + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);
  await p.focus('#day'); const now = await k('Enter');
  ok('calendar opens on today', /^\d{4}-/.test(now), now); ok('calendar left stops at today', await k('ArrowLeft') === now);
  ok('calendar arrows', await k('ArrowRight') === plus(now, 1) && await k('ArrowDown') === plus(now, 8) && await k('ArrowUp') === plus(now, 1));
  await k('PageDown'); const m = await on(); ok('calendar page down is next month', m.slice(8) === plus(now, 1).slice(8) && m.slice(0, 7) !== plus(now, 1).slice(0, 7), m);
  ok('calendar escape closes, nothing chosen', await k('Escape') === 'day' && !(await p.isVisible('.cal')) && /Choose/.test(await p.textContent('#day')));
  await k('Enter'); await k('ArrowRight'); ok('calendar enter chooses, focus returns', await k('Enter') === 'day' && await p.inputValue('[name=date]') === plus(now, 1));
  await k('Enter'); await k('Tab'); ok('calendar closes when tabbing away', !(await p.isVisible('.cal'))); await p.close(); };
const longEmail = async (b, w, h) => { const p = await open(b, w, h); await p.fill('#email', 'aleksandra.montgomery@brightmail.com');
  const r = await p.evaluate(() => { const e = document.querySelector('#email'), c = document.createElement('canvas').getContext('2d'), s = getComputedStyle(e); c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; return [Math.ceil(c.measureText(e.value).width), e.clientWidth, e.value.length]; });
  ok(`width ${w}: long email fits`, r[0] <= r[1], r.join()); await p.close(); };
const form = async (b, w, h) => {
  const p = await open(b, w, h), t = 'form ' + w + ':';
  await p.click('form .go'); const e = await errors(p);
  ok(t + ' empty submit shows 4 errors', e.length === 4, JSON.stringify(e)); ok(t + ' focus goes to first error', await active(p) === 'day');
  await p.waitForTimeout(900); await p.screenshot({ path: `${out}/form-errors-${w}.png` });
  await p.click('#day'); await p.waitForTimeout(150); const box = await p.evaluate(() => { const r = document.querySelector('.cal').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; });
  ok(t + ' calendar fully on screen', box); await p.screenshot({ path: `${out}/form-cal-${w}.png` });
  ok(t + ' past days disabled', await p.evaluate(() => { const n = document.querySelector('[aria-current]').dataset.d; return [...document.querySelectorAll('.cal [data-d]')].every((b) => b.disabled === (b.dataset.d < n)); }));
  await p.click('[aria-label="Next month"]'); await p.click('.cal [data-d$="-15"]'); ok(t + ' day chosen, focus returns', await active(p) === 'day' && /15/.test(await p.textContent('#day')), await p.textContent('#day'));
  await p.fill('#adults', '0'); ok(t + ' needs an adult', (await errors(p)).some((x) => /one adult/.test(x)));
  await p.fill('#adults', 'x'); ok(t + ' non-number refused', (await errors(p)).some((x) => /whole/.test(x)));
  await p.fill('#adults', '12'); await p.click('[aria-label="One child more"]'); ok(t + ' group limit', (await errors(p)).some((x) => /Twelve/.test(x)));
  await p.fill('#adults', '2'); await p.check('input[value="14:00"]', { force: true }); await p.fill('#fullname', 'Ada Reed'); await p.fill('#email', 'ada@');
  ok(t + ' bad email refused', (await errors(p)).some((x) => /email/.test(x))); await p.fill('#email', 'ada@example.com');
  ok(t + ' errors clear', (await errors(p)).length === 0); await p.click('form .go');
  ok(t + ' summary', await p.isVisible('.done') && !(await p.isVisible('form')), await p.textContent('[data-summary]'));
  await p.waitForTimeout(900); await p.screenshot({ path: `${out}/form-done-${w}.png` });
  await p.click('[data-again]'); ok(t + ' change keeps values', await p.inputValue('#fullname') === 'Ada Reed' && await active(p) === 'day');
  ok(t + ' sends nothing, no console errors', !p.errs.length, p.errs.join()); await p.close(); };
const keys = async (b) => {
  const p = await open(b, 1440, 900), seen = []; let hid = [];
  await p.keyboard.press('Tab'); const rest = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('form input[id],.day')].map((e) => [e.id, getComputedStyle(e).boxShadow])));
  ok('skip link first and visible', await p.evaluate(() => document.activeElement.className === 'skip' && document.activeElement.getBoundingClientRect().top >= 0));
  await p.keyboard.press('Enter'); await p.waitForTimeout(2500); await p.keyboard.press('Tab'); ok('skip link lands on the form', await active(p) === 'day', await active(p));
  await p.reload(); await p.waitForTimeout(500);
  for (let i = 0; i < 24; i++) { await p.keyboard.press('Tab'); await p.waitForTimeout(450);
    const r = await p.evaluate((rest) => { const e = document.activeElement; if (e === document.body) return null; const t = e.type === 'radio' ? e.nextElementSibling : e, c = getComputedStyle(t), q = t.getBoundingClientRect();
      const hit = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2);
      return { n: e.id || e.getAttribute('aria-label') || e.value || e.textContent.trim(), ring: rest[e.id] ? c.boxShadow !== rest[e.id] : c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2, on: q.top >= 0 && q.bottom <= innerHeight, hit: !!hit && (hit === e || t.contains(hit) || hit.contains(t)) }; }, rest);
    if (!r) break; seen.push(r.n); if (!r.ring || !r.on || !r.hit) hid.push(r);
    if (i === 5 || i === 10 || r.n === 'email') await p.screenshot({ path: `${out}/focus-${i}.png` }); }
  ok('every tab stop has a visible ring on screen', !hid.length, JSON.stringify(hid)); console.log('  order:', seen.join(' > ')); await p.close(); };
const calm = async (b, w, h) => {
  const p = await open(b, w, h, 'reduce');
  const r = await p.evaluate(() => { const g = () => [...document.querySelectorAll('h1 span,figure,.jelly,.dark-text,.pane,.full')].map((e) => getComputedStyle(e).transform + getComputedStyle(e).clipPath).join(); const a = g(); scrollTo(0, 4000);
    return new Promise((f) => setTimeout(() => f({ same: a === g(), motion: document.documentElement.classList.contains('motion'), y: scrollY, sw: document.documentElement.scrollWidth }), 500)); });
  ok(`reduced motion ${w}: nothing moves`, r.same && !r.motion && r.y === 4000 && r.sw === w, JSON.stringify(r)); ok(`reduced motion ${w}: no errors`, !p.errs.length, p.errs.join()); await p.close(); };
const width = async (b, w, h) => { const p = await open(b, w, h); const o = [];
  const n = await p.evaluate(() => document.body.scrollHeight); for (let y = 0; y < n; y += h * 1.5) { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(60); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) o.push(y); }
  const d = await p.evaluate(async () => { const r = []; for (const s of ['.reef', '.kelp', '.open', '.window']) { scrollTo({ top: document.querySelector(s).getBoundingClientRect().top + scrollY + 2, behavior: 'instant' }); const want = { '.reef': '6', '.kelp': '14', '.open': '22', '.window': '30' }[s], out = document.querySelector('[data-depth]'), t0 = performance.now(); while (out.textContent !== want && performance.now() - t0 < 3000) await new Promise((f) => setTimeout(f, 50)); r.push(out.textContent); } return r.join(); });
  ok(`width ${w}: no overflow, no errors`, !o.length && !p.errs.length, o + p.errs.join()); ok(`width ${w}: depths match the copy`, d === '6,14,22,30', d); await p.close(); };
(async () => { const b = await chromium.launch();
  await Promise.all([calKeys(b), ...[320, 390, 768, 1024, 1360, 1361, 1440, 3840].map((w) => longEmail(b, w, 900)), form(b, 3840, 2160), form(b, 1440, 900), form(b, 390, 844), keys(b), calm(b, 1440, 900), calm(b, 390, 844), width(b, 1440, 900), width(b, 390, 844), width(b, 768, 1024), width(b, 3840, 2160)].map((x) => x.catch((e) => ok('crashed', false, e.message))));
  await b.close(); process.exit(bad ? 1 : 0); })();
