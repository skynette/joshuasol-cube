# joshuasol cube store Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A one-page Apple-launch-style store for the joshuasol cube range where one live 3D cube travels through every section without cutting, with a full demo checkout that sends nothing anywhere.

**Architecture:** Next.js static export (`output: 'export'`, no server at all). One fixed full-screen R3F `<Canvas>` (the Stage) sits behind normal DOM sections. GSAP ScrollTrigger turns scroll into a single number, `g` (section index + progress inside it), and a pure function `poseAt(g, layout, resolve)` turns `g` into the hero cube's pose. Because the pose is a pure function of `g`, reloading mid-page or jumping to an anchor gives the same picture as scrolling there. Positions can name a DOM anchor (`data-anchor="desk-spot"`), so the cube lands on HTML-laid-out spots in any aspect ratio. Blender builds every model and still; the hero 3×3 is assembled in code from Blender-exported cubie parts so it can turn, explode and solve.

**Tech Stack:** Next.js 16 (App Router, TypeScript), three 0.18x, @react-three/fiber 9, @react-three/drei, gsap 3.15 (ScrollTrigger), lenis 1.3, zod, Vitest, Playwright, @gltf-transform/cli, Blender 5.3 (`/Applications/Blender.app/Contents/MacOS/Blender`, EEVEE for renders).

**Spec:** `store/docs/specs/2026-12-03-cube-store-design.md`

## Global Constraints

- App root is `joshuasol-cube/store/` (git repo initialised in Task 1). Commit author and committer: `skynette <cutejosh2@gmail.com>`. No AI attribution trailers or lines in commits; branch names never start with `claude/`.
- Brand: wordmark "joshuasol", product "cube 3×3". No Apple logo, Apple names or SF Pro. No real cube brand names; never write "Rubik's", only "cube".
- Type: Inter Tight (display) and Inter (text), self-hosted via `next/font`.
- Free only: CC0/OFL assets, no paid services, no paid generation (warn above 1 USD, never run above it without an explicit yes).
- Renders: EEVEE only. Cycles is allowed only for texture bakes at ≤64 samples, never for stills.
- Performance: first load under about 3 MB before scroll; LCP under 2.5 s on a throttled phone; 60 fps scroll on an M-series Mac; later sections' models load lazily.
- Phones: the cube journey works in portrait with its own keyframes, not a shrunk desktop.
- Reduced motion (and no WebGL): no scroll-driven animation, static Blender stills per section, and the range, finishes, bag and checkout all still work.
- Accessibility: everything keyboard reachable (swatches, range, checkout), visible focus, labelled fields, readable contrast.
- Nothing the visitor types leaves the browser. No `fetch`/XHR/form POST anywhere in the app. Checkout shows "Demo store · nothing is charged"; the card fields are filled with `4242 4242 4242 4242` and are read-only.
- Copy lines fixed by the spec: "Twenty-six pieces. One cube.", "Twenty moves or fewer.", "Made for your desk.", footer "Powered by SynQuanta AI".
- Scramble: `R2 D' F L2 U B' R D2 L' F2 U' R' B D L2 F' D2 B2 R D'`.
- Runs locally. Deploy only when the user asks.

## Review Focus

1. **Bag in localStorage is corrupt, from an older version, or edited by hand** (bad JSON, unknown product id, qty -3 or "abc"). Expect: the page loads, bad lines are dropped, quantities clamp to 1–9. Test in Task 6.
2. **Checkout opened with an empty bag, or reloaded on step 3.** Expect: empty bag shows "Your bag is empty" with a link back; reload keeps the step and the entered details (sessionStorage). Test in Task 7.
3. **No WebGL** (old device, blocked GPU). Expect: the same fallback as reduced motion, not a blank page. Test in Task 9.
4. **Resize or phone rotation mid-scroll.** Expect: the cube jumps to the correct pose for the new layout at the same `g`, with no stuck pin spacing. Test in Task 4 (layout switch) and Task 9 (e2e rotate).
5. **Arriving mid-page** (reload at the range, or the `#buy` link). Expect: the cube is where scrolling there would have put it. Covered by `poseAt` purity in Task 4 plus an e2e check in Task 9.

---

## File structure

```
store/
  blender/kit.py              mesh + material helpers copied from ../blender-ad/blender/scene.py (scene.py runs on import, so it can't be imported)
  blender/pieces.py           builders: cubie parts, NxN, mirror, pyraminx, skewb, megaminx, box+lid, plinth, desk set
  blender/export_assets.py    GLB export + AO bakes + env map + cameras.json
  blender/render_stills.py    EEVEE stills (posters, thumbnails, finishes, desk, OG)
  scripts/optimize-models.mjs gltf-transform: meshopt + webp, writes public/models/*.glb
  scripts/check-assets.mjs    asserts files exist and sizes are within budget
  src/data/products.ts        the range, prices, specs, finishes
  src/lib/money.ts            cents formatting
  src/cube/moves.ts           pure 3×3 move maths (scramble, solve, explode)
  src/cube/HeroCube.tsx       code-assembled 3×3 driven by the journey
  src/cube/RangeModels.tsx    lazy-loaded range GLBs on DOM slots
  src/journey/tracks.ts       pure keyframes + poseAt
  src/journey/state.ts        shared mutable journey state (g, layout, selection, spin)
  src/journey/useJourney.ts   Lenis + ScrollTrigger → state.g
  src/journey/anchors.ts      DOM anchor → world position
  src/journey/Stage.tsx       the fixed Canvas
  src/journey/useCan3D.ts     reduced motion + WebGL check
  src/sections/*.tsx          Hero, Pieces, Solve, Range, Finishes, Desk, Buy, Footer
  src/bag/bag.ts              reducer, totals, persistence
  src/bag/BagProvider.tsx, BagDrawer.tsx
  src/checkout/schema.ts, delivery.ts, order.ts, CheckoutFlow.tsx, steps/*.tsx
  src/app/layout.tsx, page.tsx, checkout/page.tsx, globals.css
  tests/unit/*.test.ts        Vitest
  tests/e2e/*.spec.ts         Playwright against `next build` output served by `npx serve out`
```

---

### Task 1: Scaffold the app

**Files:**
- Create: `store/` Next app (move `docs/` back in after scaffolding into a temp dir), `next.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `tests/e2e/smoke.spec.ts`, `.gitignore`

**Interfaces:**
- Produces: `npm run dev`, `npm run build` (static export to `out/`), `npm test` (vitest), `npm run e2e` (builds, serves `out/` on port 4173, runs Playwright).

- [ ] **Step 1:** `npx create-next-app@latest` (TypeScript, App Router, `src/`, ESLint, no Tailwind: plain CSS modules keep the art direction hand-made) in the scratchpad, then move into `store/`. `git init`, `git config user.name skynette`, `git config user.email cutejosh2@gmail.com`.
- [ ] **Step 2:** Install `three @react-three/fiber @react-three/drei gsap lenis zod` and dev `vitest @playwright/test serve @gltf-transform/cli @types/three`. Set `output: 'export'`, `images: { unoptimized: true }` in `next.config.ts`. Load Inter Tight and Inter via `next/font/google` in `layout.tsx`.
- [ ] **Step 3: Write the failing smoke test** `tests/e2e/smoke.spec.ts`: visiting `/` shows a heading containing "joshuasol" and the page `<title>` contains "joshuasol cube".
- [ ] **Step 4:** Run `npm run e2e`. Expected: FAIL (default Next page).
- [ ] **Step 5:** Replace `page.tsx` with a bare hero heading; set metadata title "joshuasol cube 3×3". Run `npm run e2e`. Expected: PASS.
- [ ] **Step 6: Commit** `chore: scaffold joshuasol cube store`.

### Task 2: Product data and money

**Files:**
- Create: `src/data/products.ts`, `src/lib/money.ts`
- Test: `tests/unit/products.test.ts`

**Interfaces:**
- Produces:
  - `type ProductId = 'c2' | 'c3' | 'c4' | 'c5' | 'pyraminx' | 'skewb' | 'megaminx' | 'mirror'`
  - `type FinishId = 'classic' | 'stickerless' | 'black' | 'white' | 'standard'`
  - `type Product = { id: ProductId; name: string; priceCents: number; pieces: number; sizeMm: number; weightG: number; blurb: string; finishes: FinishId[]; model: string /* /models/<id>.glb */; thumb: string /* /stills/thumb-<id>.webp */ }`
  - `PRODUCTS: Product[]` in lineup order, `getProduct(id: string): Product | undefined`, `FINISHES: Record<FinishId, { label: string; swatch: string }>`
  - `formatCents(c: number): string` → `"$24.00"` (the spec's "24 USD" is just how prices were written in the doc)

- [ ] **Step 1: Write the failing tests:** prices in cents are exactly c2 1400, c3 2400, c4 3400, c5 4400, pyraminx 1800, skewb 1800, megaminx 3400, mirror 2200; order is `['c2','c3','c4','c5','pyraminx','skewb','megaminx','mirror']`; only `c3` has `['classic','stickerless','black','white']`, every other product has `['standard']`; pieces: c2 8, c3 26, c4 56, c5 98, pyraminx 14, skewb 14, megaminx 62, mirror 26; no product name or blurb matches `/rubik/i`; `formatCents(2400) === '$24.00'`, `formatCents(0) === '$0.00'`; `getProduct('nope') === undefined`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/products.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement both files. Names: "cube 2×2", "cube 3×3", "cube 4×4", "cube 5×5", "pyraminx", "skewb", "megaminx", "mirror cube". Size, weight and blurb copy are the builder's call.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5: Commit** `feat: product range data`.

### Task 3: Cube move maths

**Files:**
- Create: `src/cube/moves.ts`
- Test: `tests/unit/moves.test.ts`

**Interfaces:**
- Produces:
  - `SP = 1.018` (cubie spacing, from scene.py), `HOMES: Vector3[]`, the 26 non-core cubie home positions (`i,j,k ∈ {-1,0,1}`, not all zero) × `SP`
  - `parse(s: string): Move[]` where `type Move = { face: 'U'|'D'|'F'|'B'|'R'|'L'; turns: 1 | -1 | 2 }`
  - `invert(ms: Move[]): Move[]`, `SCRAMBLE: Move[]`, `SOLVE: Move[]` (= `invert(SCRAMBLE)`, 20 moves)
  - `cubieMatrices(s: number): Matrix4[]`, 26 matrices for solve-section progress `s ∈ [0,1]`: `[0, 0.4]` plays SCRAMBLE from solved, `[0.4, 0.5]` holds scrambled, `[0.5, 1]` plays SOLVE. Each move eases with `p2io` (quadratic in-out) inside its slot.
  - `movesDone(s: number): number`: 0 until 0.5, then 0→20 counting completed SOLVE moves
  - `explodeOffset(home: Vector3, amount: number, index: number): Vector3`: `home.normalize() * amount * 0.85 * SP` plus a deterministic per-index tilt, ported from scene.py's `tilt`

- [ ] **Step 1: Write the failing tests:** `parse("R2 D' F")` → `[{R,2},{D,-1},{F,1}]`; `SOLVE.length === 20`; `cubieMatrices(0)` and `cubieMatrices(1)` both put every cubie back at its home within 1e-6 (position and identity rotation); `cubieMatrices(0.45)` is not solved; `movesDone(0.49) === 0`, `movesDone(1) === 20`, `movesDone(0.75)` is between 9 and 11; `explodeOffset(h, 0, i)` is zero; the function is pure (two calls with the same `s` give equal matrices).
- [ ] **Step 2:** Run `npx vitest run tests/unit/moves.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Port `apply_move` (layer = cubies whose position dotted with the face normal is > 0.5·SP; rotate by `-turns·π/2·p` about that normal) and the snap-to-grid after each completed move to remove drift.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5: Commit** `feat: 3x3 move maths`.

### Task 4: Journey tracks (the no-cut rule)

**Files:**
- Create: `src/journey/tracks.ts`, `src/journey/state.ts`
- Test: `tests/unit/tracks.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces:
  - `SECTIONS = ['hero','pieces','solve','range','finishes','desk','buy'] as const`, `type SectionId`
  - `type Layout = 'landscape' | 'portrait'` (portrait when `innerHeight > innerWidth`)
  - `type Target = [number, number, number] | { anchor: string }`
  - `type Pose = { pos: [number, number, number]; scale: number; rot: [number, number, number]; explode: number; solve: number; lid: number; boxOpacity: number }`
  - `type Key = { g: number; at: Target; scale: number; rot: [number,number,number]; explode?: number; solve?: number; lid?: number; boxOpacity?: number }`
  - `TRACKS: Record<Layout, Key[]>` sorted by `g`
  - `poseAt(g: number, layout: Layout, resolve: (anchor: string) => [number,number,number]): Pose`: finds the neighbouring keys, resolves anchors, eases between them with `p2io`; clamps outside the range. Missing optional fields carry the previous key's value.
  - `state` (in `state.ts`): `{ g: number; layout: Layout; selected: ProductId | null; finish: FinishId; spin: [number, number]; reduced: boolean }`, a plain mutable object read inside `useFrame`, no React re-render per frame.

  Keyframe content (builder tunes numbers; the sequence is fixed): hero: cube inside box, lid 0 → lid 1, cube rises to centre, boxOpacity → 0 by the end of hero. pieces: explode 0 → 1 → 0. solve: solve 0 → 1. range: cube shrinks and moves to `{anchor:'slot-c3'}`. finishes: back to `{anchor:'finish-stage'}`, full size. desk: `{anchor:'desk-spot'}`. buy: `{anchor:'buy-stage'}`, small.

- [ ] **Step 1: Write the failing tests:**
  - **No cuts:** for both layouts and every `g` in `0..7` step `0.001`, the distance between `poseAt(g)` and `poseAt(g + 0.001)` positions is < 0.2 units, the scale change is < 0.02 and every rotation component change is < 0.05 rad (use a fixed stub resolver).
  - **Purity:** `poseAt(3.4, …)` called twice returns deep-equal poses.
  - **Anchors:** with a resolver mapping `slot-c3` → `[5, -2, 0]`, the pose at the range key's `g` has `pos` `[5,-2,0]`.
  - **Layouts differ:** `poseAt(3.5,'portrait',r).pos` ≠ `poseAt(3.5,'landscape',r).pos`.
  - **Ends:** `poseAt(-1)` equals `poseAt(0)`; `poseAt(99)` equals `poseAt(7)`; `poseAt(0).lid === 0`; at the end of hero `boxOpacity === 0`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/tracks.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement. Rotation interpolates per component (all keyed rotations stay within ±π of their neighbour, so no wrap logic is needed; the no-cut test enforces that).
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5: Commit** `feat: journey tracks with continuity tests`.

### Task 5: Blender assets

**Files:**
- Create: `blender/kit.py`, `blender/pieces.py`, `blender/export_assets.py`, `blender/render_stills.py`, `scripts/optimize-models.mjs`, `scripts/check-assets.mjs`, `public/CREDITS.md`
- Output: `public/models/{cubie,hero,c2,c4,c5,mirror,pyraminx,skewb,megaminx}.glb`, `public/env/studio.hdr`, `public/scene/cameras.json`, `public/stills/*.webp`, `public/og.png`

**Interfaces:**
- Produces:
  - `cubie.glb` nodes: `body` (bevelled cubie, size 0.985), `sticker` (0.82, r 0.11), `tile` (0.93, r 0.16, stickerless), `logo` (plane with the logo texture). One shared AO-baked texture on `body`. HeroCube places stickers itself, using scene.py's `FACE_N` and `COL`.
  - `hero.glb` nodes: `plinth`, `box_base`, `lid` (the lid shell plus both logo decals as children). Box dimensions from scene.py (`BW 3.5, BH 3.2, WALL 0.07`).
  - Range GLBs: one merged mesh per material, AO baked (Cycles bake, 32 samples), each normalised so its bounding box fits a 2-unit cube and centred at the origin.
  - `cameras.json`: `{ hero: { fov, position, target }, deskSpot: { x, y } /* 0..1 within desk still */, deskCubeRot: [x,y,z] }`
  - Stills (EEVEE, webp): `poster-hero` (matches `cameras.json.hero`), `still-pieces`, `still-solve`, `finish-{classic,stickerless,black,white}`, `thumb-{c2,c3,c4,c5,pyraminx,skewb,megaminx,mirror}`, `desk-empty` (no cube, for the live cube to land on), `desk-full` (with cube, for reduced motion), `og.png` 1200×630.
- Commands: `npm run assets` = `Blender -b -P blender/export_assets.py && Blender -b -P blender/render_stills.py && node scripts/optimize-models.mjs && node scripts/check-assets.mjs`.

- [ ] **Step 1: Write the failing check** `scripts/check-assets.mjs`: every file above exists; `cubie.glb + hero.glb + studio.hdr + poster-hero.webp` total ≤ 900 KB; each range GLB ≤ 400 KB; each thumbnail ≤ 80 KB; `cameras.json` parses and has `hero.fov`. Exits non-zero with the missing or oversize list.
- [ ] **Step 2:** Run `node scripts/check-assets.mjs`. Expected: FAIL listing every file.
- [ ] **Step 3:** Copy `lin, mat, decal_mat, baked, smooth, rounded_rect, rbox, open_box, plinth, cubie_mesh, sticker_mesh, FINISH, COL, FACE_N` from `../blender-ad/blender/scene.py` into `kit.py` (no scene building at import).
- [ ] **Step 4:** `pieces.py` builders: NxN (`build_nxn(n)`, the same cubie scaled so the cube stays 57 mm-proportional), mirror cube (3×3 with cut planes at uneven offsets per axis, e.g. x `[-1.6,-0.35,0.55,1.6]`, all silver: metal 1.0, roughness 0.18), pyraminx (tetrahedron body, 9 triangular stickers per face from a 3-way face subdivision, colours red/green/blue/yellow), skewb (cube body; each face a 45°-rotated centre square plus 4 corner triangles), megaminx (dodecahedron body; each face split by its pentagram into 1 centre pentagon, 5 edge and 5 corner stickers, 12 colours). Stickers: polygon inset by 0.04, solidify 0.018, small bevel, the same sticker material recipe as the 3×3.
- [ ] **Step 5:** `export_assets.py`: build, bake AO, export GLBs (Y-up, apply modifiers), scale `studio_kontrast_04_2k.hdr` (from `../blender-ad/assets/hdri/`) to 512×256 and save as `public/env/studio.hdr`, write `cameras.json`.
- [ ] **Step 6:** `render_stills.py`: EEVEE, 64 samples, studio HDRI + the scene.py key/fill area lights; the desk set rebuilt from scene.py's desk code with the oak, plant and stationery assets. Check render time on one still first; abort if any still takes > 60 s.
- [ ] **Step 7:** `optimize-models.mjs`: `gltf-transform optimize --compress meshopt --texture-compress webp` per GLB into `public/models/`. Copy CC0 credits from `../blender-ad/assets/CREDITS.md` into `public/CREDITS.md`.
- [ ] **Step 8:** Run `npm run assets`. Expected: check passes. Open 3 stills and 2 GLBs (three.js editor or a quick `/dev/models` page) and look at them.
- [ ] **Step 9: Commit** `feat: blender asset pipeline` (commit the scripts and `public/` outputs; not `.blend` files).

### Task 6: Bag

**Files:**
- Create: `src/bag/bag.ts`, `src/bag/BagProvider.tsx`, `src/bag/BagDrawer.tsx`
- Test: `tests/unit/bag.test.ts`

**Interfaces:**
- Consumes: `getProduct`, `PRODUCTS`, `formatCents` (Task 2).
- Produces:
  - `type Line = { productId: ProductId; finish: FinishId; qty: number }` (line key `${productId}:${finish}`)
  - `type BagAction = { type: 'add'; productId; finish } | { type: 'setQty'; key: string; qty: number } | { type: 'remove'; key: string } | { type: 'clear' }`
  - `bagReducer(lines: Line[], a: BagAction): Line[]`; qty clamps to 1–9 and `add` on an existing key increments
  - `subtotalCents(lines): number`, `countItems(lines): number`
  - `BAG_KEY = 'joshuasol.bag.v1'`, `loadBag(raw: string | null): Line[]` (never throws), `saveBag(lines): string`
  - `useBag(): { lines; dispatch; open: boolean; setOpen }`

- [ ] **Step 1: Write the failing tests:** add c3 classic twice → one line qty 2; add c3 black → two lines; setQty 0 → qty 1, setQty 40 → 9, setQty NaN → unchanged; remove; subtotal of c3×2 + c2×1 === 6200; `loadBag(null)`, `loadBag('{{')`, `loadBag('"x"')` → `[]`; `loadBag` drops lines with unknown product ids, a finish the product doesn't offer, or non-numeric qty, and clamps qty -3 → 1; `loadBag(saveBag(x))` deep-equals `x`.
- [ ] **Step 2:** Run `npx vitest run tests/unit/bag.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the reducer and persistence. Validate with a zod schema in `loadBag`. `BagProvider` reads localStorage in an effect (static export, so no SSR access) and writes on change. `BagDrawer`: a dialog with a focus trap, Escape closes, focus returns to the bag button; quantity steppers are buttons with `aria-label`s; shows subtotal and a "Check out" link to `/checkout`.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5: Commit** `feat: bag with safe persistence`.

### Task 7: Checkout

**Files:**
- Create: `src/checkout/schema.ts`, `src/checkout/delivery.ts`, `src/checkout/order.ts`, `src/checkout/CheckoutFlow.tsx`, `src/checkout/steps/{Contact,Delivery,Payment,Confirmation}.tsx`, `src/app/checkout/page.tsx`
- Test: `tests/unit/checkout.test.ts`, `tests/e2e/checkout.spec.ts`

**Interfaces:**
- Consumes: `useBag`, `subtotalCents`, `bagReducer` `clear` (Task 6).
- Produces:
  - `contactSchema` (zod): email, fullName (≥2 chars), address1, city, postcode (3–10 chars, letters, digits, spaces), country (from a fixed list); messages written in plain English per field
  - `DELIVERY = { standard: { label: 'Standard · 3–5 days', cents: 500 }, express: { label: 'Express · next day', cents: 1500 } }`; standard is free when subtotal ≥ 5000
  - `deliveryCents(option, subtotal): number`, `totalCents(subtotal, option): number`
  - `orderNumber(rand: () => number = Math.random): string`: `JSC-` + 6 chars from Crockford base32 (`0-9A-HJKMNP-TV-Z`); the app passes a `crypto.getRandomValues`-backed rand
  - Checkout state persists in sessionStorage key `joshuasol.checkout.v1` (step, contact, delivery). Confirmation clears the bag and the checkout state, and stores the last order in memory only.

- [ ] **Step 1: Write the failing unit tests:** schema rejects a bad email, an empty city and postcode `"!!"`, and accepts a full valid set; `deliveryCents('standard', 4999) === 500`, `deliveryCents('standard', 5000) === 0`, `deliveryCents('express', 9000) === 1500`; `orderNumber(() => 0) === 'JSC-000000'`; `orderNumber()` matches `/^JSC-[0-9A-HJKMNP-TV-Z]{6}$/`.
- [ ] **Step 2: Write the failing e2e tests** `tests/e2e/checkout.spec.ts`:
  - **Happy path:** add cube 3×3 (black) from the buy section, open the bag, check out, submitting empty shows field errors linked with `aria-describedby`; fill valid details; choose express and see the total change; the payment step shows "Demo store · nothing is charged" and the card number input has the `readonly` attribute with the value `4242 4242 4242 4242`; place order → an order number matching the regex and a summary with "cube 3×3" and "Black"; the bag count is 0.
  - **Nothing sent:** record every request during the run (`page.on('request')`); assert none is a non-GET method and none goes to another origin.
  - **Empty bag:** `/checkout` with an empty bag shows "Your bag is empty" and a link to `/#buy`.
  - **Reload mid-flow:** reload on the payment step keeps the step and the entered city.
  - **Keyboard only:** the whole flow completes with Tab/Enter/Space only.
- [ ] **Step 3:** Run `npx vitest run tests/unit/checkout.test.ts` and `npm run e2e -- checkout`. Expected: FAIL.
- [ ] **Step 4:** Implement. Forms use `noValidate` and `onSubmit` with `preventDefault`, no `action`. Step headings get focus on step change. The confirmation shows the bought product's thumbnail still.
- [ ] **Step 5:** Run both. Expected: PASS.
- [ ] **Step 6: Commit** `feat: demo checkout flow`.

### Task 8: Stage, hero cube and the scroll journey

**Files:**
- Create: `src/journey/useJourney.ts`, `src/journey/anchors.ts`, `src/journey/Stage.tsx`, `src/cube/HeroCube.tsx`, `src/sections/{Hero,Pieces,Solve,Range,Finishes,Desk,Buy,Footer}.tsx` (layout + copy, with the anchors), `src/app/page.tsx`

**Interfaces:**
- Consumes: `poseAt`, `TRACKS`, `state` (Task 4); `cubieMatrices`, `explodeOffset`, `movesDone`, `HOMES` (Task 3); `cubie.glb`, `hero.glb`, `cameras.json`, `studio.hdr` (Task 5).
- Produces:
  - `useJourney()`: starts Lenis (synced with `gsap.ticker`), creates one ScrollTrigger per `<section data-section="…">` writing `state.g = index + progress`; sets `state.layout` on resize and calls `ScrollTrigger.refresh()`; tears everything down on unmount
  - `resolveAnchor(id: string, camera: PerspectiveCamera): [x,y,z]`: centre of `[data-anchor=id]`'s bounding rect, unprojected onto the z = 0 plane; cached per frame
  - `<Stage />`: fixed full-viewport Canvas, `dpr={[1, 1.75]}`, camera from `cameras.json.hero`, `<Environment files="/env/studio.hdr" />`, drei `ContactShadows` (frames=1), `pointer-events: none` except where a section enables drag
  - `<HeroCube />`: 26 cubies built from `cubie.glb` parts with stickers per `FACE_N`/`COL`; each frame applies `poseAt(state.g, state.layout, resolveAnchor)` to the group, `cubieMatrices(pose.solve)` + `explodeOffset(…, pose.explode)` to the cubies, and `state.finish` to the materials
  - The solve section shows a live move counter from `movesDone`, updated by a `useFrame` → ref write, not React state

- [ ] **Step 1: Write the failing e2e** `tests/e2e/journey.spec.ts`: at load a canvas exists and the hero poster `img` is visible; after scrolling to the solve section's end, the counter reads "20"; `window.__journey.g` (exposed in dev and test builds only) increases monotonically while scrolling down; reloading with `#range` gives a `g` within 0.05 of what scrolling there gave.
- [ ] **Step 2:** Run `npm run e2e -- journey`. Expected: FAIL.
- [ ] **Step 3:** Implement the sections first as plain DOM with copy and pinned heights (hero 150vh, pieces 150vh, solve 250vh, others natural), then the Stage and HeroCube. The poster `img` (priority, `fetchpriority="high"`) is the LCP element; the canvas fades in over it once the first frame renders, using the same camera so the swap is invisible.
- [ ] **Step 4:** Run the e2e. Expected: PASS. Then look at it: run the dev server, scroll top to bottom at desktop and at 390×844, and screenshot each section. The cube must never jump. Fix keyframes, not tests.
- [ ] **Step 5: Commit** `feat: continuous cube journey`.

### Task 9: Range, finishes, desk, buy, fallbacks

**Files:**
- Create: `src/cube/RangeModels.tsx`, `src/journey/useCan3D.ts`
- Modify: `src/sections/{Range,Finishes,Desk,Buy}.tsx`, `src/journey/Stage.tsx`
- Test: `tests/e2e/sections.spec.ts`

**Interfaces:**
- Consumes: `PRODUCTS`, `FINISHES` (Task 2); `useBag` (Task 6); `state`, `resolveAnchor` (Tasks 4, 8).
- Produces:
  - `<RangeModels />`: the 7 non-3×3 GLBs, each on `[data-anchor="slot-<id>"]`, loaded via `useGLTF.preload` when the range section comes within 1.5 viewports (IntersectionObserver). They rise and fade in as the hero cube arrives at `slot-c3`. The selected one eases to `range-focus` and turns slowly.
  - Range DOM: one `<button>` per product (name + price); selecting sets `state.selected` and opens a detail panel with specs and "Add to bag" (`dispatch({type:'add', productId, finish: product.finishes[0]})`)
  - Finishes: a radio group of 4 swatches setting `state.finish`; a drag surface over `finish-stage` writing `state.spin` (pointer drag; arrow keys rotate 15° when focused)
  - Desk: `desk-empty.webp` in a fixed-aspect frame with `[data-anchor="desk-spot"]` at `cameras.json.deskSpot`; the cube uses `deskCubeRot`
  - Buy: product select + finish select (finish disabled unless 3×3) + "Add to bag"; `buy-stage` anchor where the cube rests showing the current choice
  - `useCan3D(): boolean`: false when `prefers-reduced-motion: reduce` or a WebGL2 context can't be created. When false, no Stage, no Lenis, no pins; each section renders its still (`poster-hero`, `still-pieces`, `still-solve`, `finish-*`, `thumb-*`, `desk-full`)

- [ ] **Step 1: Write the failing e2e tests:** select pyraminx → the panel shows "pyraminx" and "$18.00"; Add to bag → the bag count shows 1; the finish radios work with arrow keys and change `state.finish`; with `reducedMotion: 'reduce'` there's no canvas, the finish-black still shows after choosing Black, and adding megaminx still works; with WebGL disabled (`--disable-gpu --disable-webgl` launch args project) the same fallback appears; rotating the viewport from 1280×800 to 390×844 at the range keeps the selected product visible and `state.layout === 'portrait'`; before any scroll no request for `/models/megaminx.glb` has been made.
- [ ] **Step 2:** Run `npm run e2e -- sections`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the e2e. Expected: PASS. Look at it on desktop and phone sizes again.
- [ ] **Step 5: Commit** `feat: range, finishes, desk, buy and fallbacks`.

### Task 10: Budget, accessibility and art-direction pass

**Files:**
- Create: `tests/e2e/budget.spec.ts`, `tests/e2e/a11y.spec.ts`
- Modify: whatever the pass finds

- [ ] **Step 1: Write the failing tests:** budget: on the production build, total transferred bytes before any scroll ≤ 3 MB (sum `response.body()` sizes or use CDP `Network.loadingFinished` encodedDataLength); LCP ≤ 2500 ms under Playwright CPU 4× throttle + Fast 3G emulation. a11y: `@axe-core/playwright` finds no serious/critical issues on `/` and each checkout step; every interactive element shows a visible focus outline (screenshot diff of focused vs unfocused is non-empty).
- [ ] **Step 2:** Run `npm run e2e -- budget a11y`. Fix until PASS.
- [ ] **Step 3:** Load the `awwwards` skill and do its art-direction and motion pass on the running site (type scale, spacing, section transitions, cursor/hover details). Anti-goal check: no section reads as "object on a background with a caption".
- [ ] **Step 4:** Run the full suite: `npm test && npm run e2e`. Expected: all PASS.
- [ ] **Step 5: Commit** `feat: performance, accessibility and polish pass`.

### Task 11: Jury and handoff

- [ ] **Step 1:** Run `/jury` on the local production build (`npx serve out`).
- [ ] **Step 2:** Fix the top items on its list that are in scope; rerun the full suite.
- [ ] **Step 3:** Fresh-context review of the whole repo (`/code-review` or a reviewer agent), focused on `src/checkout/`, `src/bag/bag.ts` and `src/journey/`.
- [ ] **Step 4:** Commit; worklog entry; work state updated; hand off with the jury scores, test output and where to look closely.
