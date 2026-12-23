import { defineConfig } from 'vite';
import { readdirSync } from 'node:fs';
import sharp from 'sharp';

// {{pic name | sizes | alt | extra attrs}} and {{src name | sizes | media}} expand to responsive sources.
const files = readdirSync('public/img');
const set = (n, f) => files.filter((x) => x.startsWith(n + '-') && x.endsWith('.' + f) && /^\d+$/.test(x.slice(n.length + 1, -5)))
  .map((x) => +x.slice(n.length + 1, -5)).sort((a, b) => a - b);
const size = {};
for (const n of new Set(files.map((f) => f.replace(/-\d+\.\w+$/, '')))) {
  const m = await sharp(`public/img/${n}-${set(n, 'webp').at(-1)}.webp`).metadata(); size[n] = ` width="${m.width}" height="${m.height}"`;
}
const srcset = (n, f) => set(n, f).map((w) => `/img/${n}-${w}.${f} ${w}w`).join(', ');
const sources = (n, sizes, media) => ['avif', 'webp'].map((f) =>
  `<source type="image/${f}"${media ? ` media="${media}"` : ''} sizes="${sizes}" srcset="${srcset(n, f)}">`).join('');
const args = (s) => s.split('|').map((x) => x.trim());
const pics = {
  name: 'pics',
  transformIndexHtml: { order: 'pre', handler: (html) => html
    .replace(/\{\{src ([^}]+)\}\}/g, (_, s) => sources(...args(s)))
    .replace(/\{\{pic ([^}]+)\}\}/g, (_, s) => { const [n, sizes, alt, extra = 'loading="lazy"'] = args(s);
      const w = set(n, 'webp'); return `${sources(n, sizes)}<img src="/img/${n}-${w[1] ?? w[0]}.webp" alt="${alt}" decoding="async"${size[n]} ${extra}>`; }) },
};
export default defineConfig({ plugins: [pics], build: { assetsInlineLimit: 0 } });
