// Builds responsive AVIF/WebP sets from the original photographs. Never enlarges.
// usage: node scripts/images.mjs <folder with originals named <pexels id>.jpg> [turtle.png]
import sharp from 'sharp'; import { mkdirSync } from 'node:fs'; import os from 'node:os';
const src = process.argv[2], turtle = process.argv[3], out = 'public/img';
mkdirSync(out, { recursive: true }); sharp.concurrency(1);
const W = [640, 1080, 1600, 2400, 3840];
const black = (lo) => (s) => s.linear(255 / (255 - lo), -lo * 255 / (255 - lo)); // sink studio-black to true black
const set = {
  hero: { id: 7970786, w: [1080, 1600, 2400, 4000], q: 62 },
  'hero-tall': { id: 7970786, crop: [1230, 0, 1500, 2672], w: [640, 1080, 1500], q: 60 },
  shoal: { id: 14267350, w: [640, 1080, 1600, 2400, 3840] },
  reef: { id: 4610202, w: W },
  kelp: { id: 12829684, crop: [2700, 0, 4100, 5464], w: [640, 1080, 1600, 2400, 3840] },
  open: { id: 6406224, w: W },
  'open-tall': { id: 6406224, crop: [2000, 0, 2700, 4000], w: [640, 1080, 1600] },
  nettles: { id: 41691379, w: W, fx: black(20) },
  crystal: { id: 2017089, crop: [900, 700, 2700, 1700], w: [640, 1080, 1600, 2700], fx: black(10) },
  drift: { id: 37279110, w: [640, 1080, 1600, 2400, 3840], fx: black(22) },
  window: { id: 19613766, w: W },
  'window-tall': { id: 19613766, crop: [2050, 0, 2250, 3392], w: [640, 1080, 1600] },
};
const only = process.argv[4]?.split(',');
const jobs = [];
for (const [name, o] of Object.entries(set).filter(([n]) => !only || only.includes(n))) for (const w of o.w) for (const f of ['avif', 'webp']) jobs.push(async () => {
  let s = sharp(`${src}/${o.id}.jpg`); if (o.crop) s = s.extract({ left: o.crop[0], top: o.crop[1], width: o.crop[2], height: o.crop[3] });
  s = s.resize({ width: w, withoutEnlargement: true }); if (o.fx) s = o.fx(s);
  const q = o.q ?? 58; s = f === 'avif' ? s.avif({ quality: q - (w > 3000 ? 6 : 0), effort: 3 }) : s.webp({ quality: 78, effort: 3 });
  await s.toFile(`${out}/${name}-${w}.${f}`);
});
if (turtle) for (const w of [360, 900]) for (const f of ['avif', 'webp']) jobs.push(() => sharp(turtle).resize({ width: w })[f]({ quality: f === 'avif' ? 70 : 88 }).toFile(`${out}/turtle-${w}.${f}`));
const n = os.cpus().length; await Promise.all(Array.from({ length: n }, async () => { while (jobs.length) await jobs.shift()(); }));
