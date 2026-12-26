# Oulton Park 3D — consolidated source folder

Everything that was made to upgrade Oulton Park in Race Test 3, gathered in one
place (`src/oulton-park-3d/`). The narrative playbook — what was done, how each
stage works, and how to replicate on another track — is
[`src/make-3d-readme.md`](../make-3d-readme.md). This file is just the map of
what is here and where it came from.

Consolidated 2026-12-24 at the user's request ("store all of Oulton's files —
model files, any texture imagery, everything — in one obvious source").

## Important: runtime originals stay where the code loads them

The game loads data from `src/data/oulton-park-*.json` and the generators live
in `src/tools/track-pipeline/`. **Nothing was moved** — the files below are
consolidated copies/snapshots so the whole Oulton effort can be found, audited
and rebuilt from one folder. If you regenerate a data file, re-copy it here
(resync steps at the bottom). `index.html` likewise remains the live original
for all renderer code; `code/` holds dated extracts.

- **2,500 trees (2026-12-24 roll-out)** — same method as the Canadian Tire
  pilot (`src/make-3d-readme.md` §14): z17 canopy mask, 18 m jittered grid,
  ≥7 m from the track boundary, ×0.78–1.30 random heights (10.2–33.8 m),
  thinned to the 2,500 cap (1,186 truncated). Fade in with camera tilt;
  invisible overhead.

## Layout

| Folder | Contents | Origin |
|---|---|---|
| `data/` | `oulton-park-buildings.json` (26 buildings), `oulton-park-terrain.json` (heightfield + profile), `oulton-park-trackside.json` (490 props + gantry), `oulton-park-trees.json` (2,500 trees), `oulton-park-simulation.json` (the baseline bundle), `oulton-park-two-car.json` (legacy bundle), `registration.json` (frameRT3) | Copies of `src/data/oulton-park-*.json` + `src/tools/track-pipeline/work/oulton-park/registration.json` |
| `generators/` | `fetch-buildings.js`, `fetch-terrain.js`, `fetch-trackside.js`, `fetch-trees.js` — the exact generators that produced `data/`, configured for Oulton Park | Copies of `src/tools/track-pipeline/fetch-*.js` |
| `textures/` | One PNG per facade kind (15): `pitgarage`, `paddock`, `house`, `barn`, `tyre_stack`, `redbarrier`, `armco`, `hoarding`, `marker_board`, `marshal_post`, `floodlight`, `fence`, `cone`, `gantry_post`, `banner` | Exported from the live page: each is the 512×256 canvas painted by `r3BldgTex(kind)` in `index.html`, saved via `cv.toDataURL()`. The **code is the source of truth** (textures are procedural); these PNGs are snapshots of exactly what renders |
| `references/` | 21 evidence files: Wikimedia Commons photos per corner (`oulton-clayhill.jpg`, `oulton-islandbend.jpg`, `oulton-pitstraight.jpg`, `oulton-1720133.jpg` race control, `oulton-aerial2003.jpg`, …), Esri z19 tile crops (`tile-idx0/3/9.png`), the Cheshire cottage roof reference (`cheshire-burland.jpg`), and the Commons search dumps (`commons-oulton*.json`, `commons-cheshire.json`) | Copies of `scratch/refs/` (session files, now persisted here) |
| `renders/` | 58 verification screenshots (~27 MB): building-texture harness close-ups (`bldgtex-harness-*`), in-situ shots (`trackside-insitu-*`, `oulton-terrain-*`, `float-fix-*`), gantry/marker framing shots | Copies of `scratch/shots/` (Long Beach regression shots excluded — not Oulton) |
| `code/` | Dated extracts from `index.html`: `textures-and-palette.js` (`r3BuildingColour` + `r3BldgTex`), `props-painter-roofs-gantry.js` (`r3PitchedRoof`, `r3DrawProps`, `r3DrawGantries`), `terrain-module.js` (loaders/volumetrics + `r3SyncTerrainMesh`), `loaders-buildings-trackside.js`, `generate-and-loading-overlay.js` | Sliced from the live file at consolidation time; headers say so |

## Resyncing after a regeneration

1. Data: copy the regenerated `src/data/oulton-park-*.json` over `data/`.
2. Generators: copy `src/tools/track-pipeline/fetch-*.js` over `generators/`
   (only if the generator itself changed).
3. Textures: in the live page run, per kind,
   `r3BldgTex("<kind>").cv.toDataURL()` and save to `textures/<kind>.png`
   (e.g. via a `page_eval` with `resultPath`).
4. Code extracts: re-slice `index.html` between the same anchors
   (`r3BuildingColour`, `r3PitchedRoof`…`r3DrawGantries`, the terrain module
   comment, `r3LoadBuildings`, `race3LoadLastPct`…`startRace3`) and update the
   date in the header comments.
5. Note the change in `src/make-3d-readme.md` (§11) and `scratch/CURRENT_TASK.md`.
