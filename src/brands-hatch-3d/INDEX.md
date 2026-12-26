# Brands Hatch 3D — consolidated source folder

Everything made to apply the Make 3D upgrade (`src/make-3d-readme.md`) to
Brands Hatch, gathered in one place. Created 2026-12-24 as the final step of
the timed application run (§12 of the playbook).

**Runtime originals stay where the code loads them** — `src/data/brands-hatch-*.json`
and `src/tools/track-pipeline/fetch-*.js` (currently configured for Brands
Hatch). These are consolidated copies/snapshots; resync after regeneration.

## Results (verified live in RT3)

- **84 buildings** — pitgarage ×3 (222 m pit-garage strip h4.6 + garages block),
  paddock ×1 (main pit/race-control building, h13.9 from OSM levels),
  grandstand ×5 (flat, palette colour), industrial ×6 (flat), hotel ×1 (flat;
  glass conference building in photos), office/kiosk ×1, house ×60 + barn ×6
  (textured, pitched slate roofs). Independent boundary audit: **min clearance
  8.4 m** (≥2 m rule), 0 clipped/dropped.
- **Terrain** — datum 135 m, profile −18.85…+13.85 m (32.7 m relief), grid
  265×275 @ 10 m. Fusion spot-check: ground at start −6.05 m vs profile −6.10 m.
- **504 trackside props, no gantry** (none visible in photo evidence) —
  Armco 244, tyre_stack 90, fence 82, hoarding 41, marker_board 24,
  cone/marshal_post 9 each, floodlight 5. Audit 0.6–16.2 m (0.5–20 m band).
- **1,633 trees (2026-12-24 roll-out)** — same method as the Canadian Tire
  pilot (`src/make-3d-readme.md` §14): z17 canopy mask, 18 m jittered grid,
  ≥7 m from the track boundary, ×0.78–1.30 random heights (10.3–33.8 m);
  Brands has less woodland so the 2,500 cap was not reached (no truncation).
  Fade in with camera tilt; invisible overhead.

## Layout

| Folder | Contents | Origin |
|---|---|---|
| `data/` | `brands-hatch-buildings.json`, `brands-hatch-terrain.json`, `brands-hatch-trackside.json`, `brands-hatch-trees.json`, `brands-hatch-simulation.json`, `registration.json` | Copies of `src/data/brands-hatch-*.json` + `src/tools/track-pipeline/work/brands-hatch/registration.json` (created for this run from the bundle centroid/RT3 frame, s=0 verified) |
| `generators/` | `fetch-buildings.js` (Brands classification branch), `fetch-terrain.js`, `fetch-trackside.js` (Brands-adapted), `fetch-trees.js` (Brands-configured) | Copies of `src/tools/track-pipeline/fetch-*.js`; Oulton originals backed up as `fetch-*-backup-oulton-*.js` alongside |
| `textures/` | 15 PNG exports of the shared `r3BldgTex` canvases (Brands uses pitgarage/paddock/house/barn + trackside kinds; all 15 exported for completeness, as in the Oulton folder) | Live-page `toDataURL()` exports |
| `references/` | 9 files: Commons photos (Brabham Straight, paddocks ×2, glass building ×2, aerial `brands-hatch-main.jpg`, Stirlings, the stand) + `commons-brands.json` search dump | Copies of `scratch/refs/brands-*` + `scratch/commons-brands.json` |
| `renders/` | 5 verification captures: pit-straight cam100 t2/t4, Paddock Hill blend55 t6, harness pit straight + Paddock apex | Copies of `scratch/shots/brands-*.png` |
| `code/` | 5 dated `index.html` extracts (same anchors as the Oulton folder; includes the generalised `R3_TEXTURE_TRACKS` gate) | Sliced from live `index.html` 2026-12-24 |

## Resyncing

Same procedure as `src/oulton-park-3d/INDEX.md`: re-copy regenerated data and
generators, re-export changed textures from the live page, re-slice code
extracts, and note the change in `src/make-3d-readme.md` §12.
