// Steps through the jellyfish section and reports how much of each view is lit.
// node scripts/dark.cjs <width> <height> <existing folder>
const { chromium } = require('playwright');
const [, , w, h, out] = process.argv;
(async () => {
  const sharp = (await import('sharp')).default;
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.goto(process.env.URL || 'http://localhost:4173/');
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  const [a, z] = await p.evaluate(() => ['.dark', '.window'].map((s) => document.querySelector(s).getBoundingClientRect().top + scrollY));
  console.log(w, 'section', ((z - a) / h).toFixed(2), 'screens');
  let i = 0;
  for (let y = a + h * 0.6; y <= z + 1; y += h * 0.25) {
    await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y);
    await p.waitForTimeout(200);
    await p.evaluate(() => Promise.all([...document.querySelectorAll('.jelly img,.pane img')].map((m) => { m.loading = 'eager'; return m.decode().catch(() => {}); })));
    await p.waitForTimeout(100);
    const f = `${out}/s${String(i++).padStart(2, '0')}.png`;
    await p.screenshot({ path: f });
    const { data, info } = await sharp(f).greyscale().resize(90, 90, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
    const lit = (r0, r1) => {
      let n = 0;
      for (let r = r0; r < r1; r++) for (let c = 0; c < 85; c++) n += data[(r * 90 + c) * info.channels] > 28;
      return Math.round((100 * n) / ((r1 - r0) * 85));
    };
    console.log(f.slice(-7, -4), 'lit', lit(0, 90) + '%', 'top/mid/bottom', lit(0, 30), lit(30, 60), lit(60, 90));
  }
  await b.close();
})();
