# Saltlight

A one-page concept site for an invented ocean aquarium. Scrolling is the descent: bright surface water at the top, a black jellyfish hall near the bottom, then one very large window.

Saltlight does not exist. The visit form checks what you type, but it sends nothing and books nothing.

## Run it

Needs Node 20.19 or later (22.12 or later on the 22 line).

```sh
npm ci
npm run dev       # local development
npm run build     # static site in dist/
npm run preview   # serve dist/ on port 4173
```

`dist/` is plain static files and works on any static host.

## How it works

- **Vite** builds the page. A small plugin in `vite.config.js` turns `{{pic name | sizes | alt}}` in `index.html` into responsive AVIF and WebP sources.
- **GSAP ScrollTrigger** and **Lenis** handle the motion. With reduced motion turned on, neither runs and the page is laid out as a normal static page.
- **Type** is Anybody, self-hosted. Its width axis narrows the headings as you go deeper and opens them again at the end.
- **Pictures** are real photographs, optimised in `public/img`. The turtle in front of the name is cut from the hero photograph itself. Sources are in [CREDITS.md](CREDITS.md).

## Scripts

- `node scripts/images.mjs <originals folder> scripts/turtle.png` rebuilds `public/img`. The originals are not in this repository.
- `node scripts/check.cjs <folder>` tests the form, keyboard focus, reduced motion and page width against the preview server. Needs Playwright.
- `node scripts/shot.cjs 1440 900 <folder>` takes a screenshot of each section. Needs Playwright.
