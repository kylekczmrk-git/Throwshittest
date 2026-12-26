# Canadian Tire Motorsport Park (Mosport) 3D — consolidated source folder

Everything made to apply the Make 3D upgrade (`src/make-3d-readme.md`) to
Canadian Tire Motorsport Park, gathered in one place. Created 2026-12-24 as
the final step of the timed application run (full start-to-finish track:
T1–T9 bundle + Make 3D; timed record in `src/make-3d-readme.md` §13).

**Runtime originals stay where the code loads them** — `src/data/canadian-tire-motorsport-park-*.json`
and `src/tools/track-pipeline/fetch-*.js` (currently configured for Canadian
Tire). These are consolidated copies/snapshots; resync after regeneration.

## Results (verified live in RT3)

- **20 buildings** — pitgarage ×1 (147×10 m pit-garage strip h4.4),
  paddock ×2 (80×18 m + 48×15 m blocks behind the pit lane, h7),
  barn ×1 (28×11 m west shed, h5.6), house ×16 (h5, textured + pitched roofs).
  All OSM buildings untagged ("yes", no heights) within 260 m; classification
  by the `canadianClassify` branch in `fetch-buildings.js` (pit window by
  bounding-box centre) from 2002 Grand Prix of Mosport photos. Independent
  boundary audit: **min clearance 4.8 m** (≥2 m rule), 0 clipped/dropped.
- **Terrain** — datum 320.1 m, profile −32.85…+19.80 m (52.6 m relief), grid
  275×324 @ 10 m. Fusion verified live: ground vs profile at s0/500/1500/2500/3500
  within 0.05 m.
- **468 trackside props, no gantry** (none visible over start/finish in photo
  evidence; the satellite structure is a road bridge) — Armco 299, fence 64,
  tyre_stack 40, hoarding 37 (pit-wall boards), marker_board 16, cone 4,
  marshal_post 4, floodlight 4. Eight curvature clusters from the bundle
  (tightest R29 at s2095). Audit 0.6–16.3 m (0.5–20 m band).
- **2,500 trees (pilot, 2026-12-24)** — a thinned representation, not a full
  forest simulation: the z17 satellite is masked for tree canopy (greenness ≥17,
  saturation ≥32, brightness 8–125), candidates are drawn on an 18 m jittered
  grid with ≥7 m clearance from the measured track boundary and exclusion
  zones around buildings, then thinned to the 2,500 cap by seeded shuffle.
  Ten archetypes with best-guess heights for southern-Ontario mixed forest
  (oak 15 m, maple 17, birch 16, poplar 20, pine 26, spruce 22, cedar 20,
  fir 24, old-oak 13, sparse 14; per-tree scale ×0.78–1.30 → realised
  10.2–33.8 m). Runtime: trees fade in with camera tilt (alpha scales with
  blend 0.10→0.40) so the overhead satellite view is untouched; in preview
  they cost ~11% relative fps (6.4 vs 7.2 fps trees on/off — preview
  numbers, not desktop). Generator: `fetch-trees.js`; renderer: `r3DrawTrees`
  + `#race3TreesInput` checkbox.

## Layout

| Folder | Contents | Origin |
|---|---|---|
| `data/` | `canadian-tire-motorsport-park-buildings.json`, `…-terrain.json`, `…-trackside.json`, `…-trees.json`, `…-simulation.json`, `registration.json` | Copies of `src/data/canadian-tire-*.json` + `src/tools/track-pipeline/work/canadian-tire-motorsport-park/registration.json` |
| `generators/` | `fetch-buildings.js` (Canadian classification branch), `fetch-terrain.js`, `fetch-trackside.js` (Canadian-adapted), `fetch-trees.js` | Copies of `src/tools/track-pipeline/fetch-*.js`; Brands Hatch configs backed up as `fetch-*-backup-brands-final.js` alongside |
| `textures/` | 15 PNG exports of the shared `r3BldgTex` canvases (Canadian uses pitgarage/paddock/house/barn + trackside kinds; all 15 exported for completeness, as in the Oulton/Brands folders) | Live-page `toDataURL()` exports |
| `references/` | 6 files: Commons photos (`canadian-grid`, `canadian-audis-grid` pit straight, `canadian-corner-1` ×2, `canadian-race-action`) + `commons-canadian.json` search dump | Copies of `scratch/refs/canadian-*` + `scratch/commons-canadian.json` |
| `renders/` | 6 verification captures: pit-straight cam100 + tilt35, and the tree pilot set (`canadian-trees-cam100`, `…-tilt35`, `…-forest60`, `…-overhead` — the last confirming trees fade out fully in the overhead satellite view) | Copies of `scratch/shots/canadian-{pitstraight,trees}-*.png` |
| `code/` | 5 dated `index.html` extracts (R3_TEXTURE_TRACKS gate, RACE3_TRACKS entry, R3_SAT_FRAMES entry, checkbox title, data loaders) | Sliced from live `index.html` 2026-12-24 |

## Resyncing

Same procedure as `src/brands-hatch-3d/INDEX.md`: re-copy regenerated data and
generators, re-export changed textures from the live page, re-slice code
extracts, and note the change in `src/make-3d-readme.md` §13.
