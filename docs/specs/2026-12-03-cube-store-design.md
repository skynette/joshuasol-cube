# joshuasol cube store · design

Status: design approved in conversation on 2026-12-03, not built yet. Picks up when we start the build.

## Why

Two reasons, both the user's:

1. **Proof of what I can build.** A page I can show people. It has to look and feel like a real product launch plus a real shop.
2. **Practice to master this.** It's a training run for the Blender → web pipeline: making assets in Blender, then moving a 3D object with scroll.

## What it is

A one-page product site for **joshuasol**, an invented cube brand, in the style of an Apple product launch page that also sells. In the user's words, "like a page where we sell cubes". The hero product is the cube 3×3; the page also sells the rest of the range.

**The core idea (the user's):** one cube carries you through the whole page. As you scroll, it animates into the next section and turns into that section's subject. It never cuts or jumps; it travels, shrinks, turns and transforms. Same spirit as the ad, where the camera dove through the logo between sets.

## Page, top to bottom

```
[1 hero]      the white joshuasol box on a plinth → scroll: lid lifts, the 3×3 rises out
[2 pieces]    the same cube comes apart into 26 pieces, then snaps back. "Twenty-six pieces. One cube."
[3 solve]     it scrambles and solves as you scroll, with a move counter. "Twenty moves or fewer."
   ↓ the cube travels and shrinks into…
[4 range]     the lineup: 2×2, 3×3, 4×4, 5×5, Pyraminx, Skewb, Megaminx, Mirror cube
              tap one: it moves to centre, turns, and shows its name, price and specs, plus "Add to bag"
[5 finishes]  the 3×3 in classic / stickerless / black / white. Drag to spin; tap a swatch to swap the finish live
[6 desk]      the warm oak-desk scene from the ad (mug, notebook, pencil, plant). "Made for your desk."
[7 buy]       pick a cube and finish → bag
[footer]      small print, "Powered by SynQuanta AI"
```

The section order and copy are a starting point. The rule that matters is the continuous cube.

## The cube range

All are modelled in Blender from the same code as the 3×3 in `../blender-ad/blender/scene.py`, so they share one look, one plastic material and one light. *My call:* I'm not downloading models. Free puzzle-cube models online vary in quality, and many have non-commercial or must-credit licences.

| Cube | Notes | Price (my call, editable) |
|---|---|---|
| 2×2 | same cubie code, N=2 | 14 USD |
| 3×3 | the hero; four finishes | 24 USD |
| 4×4 | N=4 | 34 USD |
| 5×5 | N=5 | 44 USD |
| Pyraminx | tetrahedron; new geometry | 18 USD |
| Skewb | corner-turning cube; new geometry | 18 USD |
| Megaminx | dodecahedron; new geometry, the hardest | 34 USD |
| Mirror cube | 3×3 with pieces of different sizes, all silver | 22 USD |

The NxN cubes are easy. The Pyraminx, Skewb and Megaminx are the modelling work. If time runs short, they can ship as Blender-rendered stills before they get live 3D.

## Buying: real feel, no real purchase

The user wants every step present, with no actual purchase:

- **Bag:** a drawer or page with line items (cube + finish), quantity steppers, remove, subtotal, delivery and total. It survives a reload (localStorage).
- **Checkout, step 1:** contact and shipping address, with real validation and error messages.
- **Step 2:** delivery options (standard / express) that change the total.
- **Step 3:** payment. *My call:* a demo card form, already filled with a dummy test number and **locked**, with a clear "Demo store · nothing is charged" label. There is no real payment provider and no card field anyone can type a real number into.
- **Step 4:** order confirmation with a generated order number, a summary, and a render of what you "bought".
- Nothing typed anywhere is sent to any server. Everything stays in the browser.

## How it's built (approach C, chosen)

Three options were considered:

- **A. A live 3D cube the whole way.** One real-time WebGL cube on a fixed canvas, driven by scroll. It's the most continuous and interactive and is light (about 3 MB), but a notch less photoreal.
- **B. Pre-rendered Blender frame sequences scrubbed by scroll** (the AirPods-page method). It's photoreal but heavy (30 MB+), can't be clicked or dragged, and breaks continuity between sequences.
- **C. Hybrid (chosen).** The live 3D cube does the continuous journey and every interaction. Blender supplies what makes it premium: lighting baked into textures, the studio environment, and photoreal renders where nothing needs clicking (the desk scene, bag and confirmation thumbnails, share images). A alone undersells the Blender practice; B can't do "one cube the whole way" or drag-to-spin.

**Stack (my call, stated to the user):** Next.js, React Three Fiber (three.js), GSAP ScrollTrigger, smooth scroll (Lenis). Runs locally first; deploy only when the user asks.

**Blender's role:**
- Export every cube as GLB (meshopt or Draco compressed, textures as KTX2/WebP).
- Bake ambient occlusion and soft light into the cubie and sticker textures, so the live cube looks rendered without heavy lighting in the browser.
- Make the environment map from the studio HDRI already in `../blender-ad/assets/hdri/`.
- Render stills with EEVEE (seconds per frame, never the multi-hour Cycles path): the desk scene, product thumbnails, and OG/share images.
- Reuse `scene.py`'s cube builder, explode/solve logic and the scramble `R2 D' F L2 U B' R D2 L' F2 U' R' B D L2 F' D2 B2 R D'`.

## Constraints

- **Brand:** an Apple-launch look, but no Apple logo, names or SF Pro. Type is Inter / Inter Tight. Wordmark "joshuasol", product "cube 3×3". No real cube brand names; Rubik's is a trademark, so "cube" only.
- **Free only:** CC0/OFL assets, no paid services, no paid generation (warn above 1 USD, never run above it without an explicit yes).
- **Renders:** EEVEE only, no multi-hour renders.
- **Performance targets (my call):** first load under about 3 MB before scroll; LCP under 2.5 s on a throttled phone; 60 fps scroll on an M-series Mac and smooth on a mid-range phone. Load later sections' models lazily.
- **Phones:** the cube journey must work in portrait, not just a shrunk desktop.
- **Reduced motion:** with it on, there's no scroll-driven animation. Static renders per section and every feature still works (the range, finishes and checkout).
- **Accessibility:** keyboard reachable throughout (including the finish swatches and checkout), visible focus, labelled form fields, readable contrast.

## Goals

- A visitor scrolls top to bottom and the cube never "cuts".
- Every cube in the range can be viewed, its price seen, and added to the bag.
- Checkout feels like a real shop end to end and ends on a confirmation.
- It passes `/jury` well enough to show people (aim: Site of the Day level on design and creativity, clean on developer checks).

## Non-goals

- Real payments, accounts, inventory, emails, or a backend.
- A CMS. Products are a local data file.
- Multiple pages beyond the store page and the checkout steps.

## Anti-goals: failure even if it works

- It reads like a template or a slide deck: sections that are just "object on a background with a caption".
- The cube jumps or swaps between sections instead of travelling.
- It's heavy and janky on a phone.
- It looks like it could be pretending to be a real shop: no clear demo label at checkout, or card fields that accept real numbers.

## Left to the builder

- Exact copy per section, beyond the lines carried from the ad.
- The transform path between sections (what the cube does on the way from solve to range, and so on).
- Section 6: a still, a short loop, or the live cube on a baked desk.
- Delivery prices, the order-number format, and the confirmation design.
- Whether Pyraminx, Skewb and Megaminx are live 3D or stills in v1.

## Where things are

- Blender scene and cube code: `../blender-ad/blender/scene.py`
- Assets (CC0 HDRIs, oak texture, plant, stationery): `../blender-ad/assets/`, credits in `CREDITS.md`
- Logo PNGs: `../blender-ad/blender/logo_dark.png`, `logo_light.png`
- Fonts: Inter Tight in `../blender-ad/film/assets/fonts/`
- The ad, for reference: `../blender-ad/film/out/film-v3.mp4`

## Next steps when we pick it up

1. A fresh reviewer reads this doc as the builder (skipped today to save tokens) and comes back with at most one round of questions.
2. Write the implementation plan (tasks, tests, order: cube GLB pipeline → scroll journey → range → finishes → bag and checkout → polish and jury).
3. Build with the awwwards skill, then score with /jury.
