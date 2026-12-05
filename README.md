# joshuasol cube

The store for the joshuasol speedcube range, live at [cube.joshuasol.com](https://cube.joshuasol.com).

One page, one cube. As you scroll, the 3×3 lifts out of its box, breaks into its 26 pieces, solves itself, joins the rest of the range, swaps finishes, lands on a desk and ends at the picker. With reduced motion or no WebGL, the page shows rendered stills instead.

Orders aren't open yet. The bag and checkout work, but no payment provider is connected and nothing is charged.

## Stack

- Next.js 16 (App Router, static export), React 19
- three.js through React Three Fiber and drei
- Lenis smooth scroll on the GSAP ticker
- Blender for every model and still (`blender/`)
- Vitest and Playwright (axe, throttled-phone budgets)
- Cloudflare Workers static assets for hosting

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests
npm run e2e        # production build + Playwright
```

To check the production build locally: `npm run build && npx serve out`.

## Deploy

```bash
npm run deploy     # next build, then wrangler deploy of out/ to cube.joshuasol.com
```

Pushes to `main` also build and deploy through Workers Builds.

## Where things live

- `src/journey/`: the scroll loop. `useJourney.ts` turns scroll into one number, `g`, and `tracks.ts` maps `g` to every pose of the cube.
- `src/cube/`: the live 3×3, the box and the range models.
- `src/sections/`: the page copy and layout, one file per section.
- `src/bag/`, `src/checkout/`: the bag (saved in localStorage) and the three-step checkout.
- `src/data/products.ts`: the range, prices and finishes.
- `blender/`: scripts that build the models and stills. `npm run assets` rebuilds them (needs Blender and the asset folder next to this repo).

Credits for the CC0 assets used in the desk scene are in `public/CREDITS.md`.
