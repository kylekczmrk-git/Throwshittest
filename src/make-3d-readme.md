# Make 3D — Oulton Park upgrade playbook

How Oulton Park was upgraded in Race Test 3 (RT3) from a plain, Silverstone-level
track to a track with extruded textured buildings, real hills/terrain, and
trackside furniture — exactly what was done, how each stage works, and how to
repeat it on a track that has not been done yet.

- **Engine/rendering reference:** `src/race-test-3-readme.md` (§7 Rendering is the
  summary; this file is the per-track recipe + Oulton record).
- **Working log:** `scratch/CURRENT_TASK.md` (entries dated 2026-12-24:
  "OULTON PARK RT3 TREATMENT…", "RT3 TERRAIN / HILLS…",
  "RT3 OULTON BUILDING TEXTURES…", "RT3 OULTON TRACKSIDE PROPS…",
  "RT3 CAR FLOAT FIX…", "RENDERING % LOADING OVERLAY…"). Scratch is per-session —
  the durable facts are in this file and in the generators'/data files' `meta`.
- **Code:** everything lives in `index.html` (RT3 module). Search by the function
  names given below; line numbers drift as the file grows.

---

## 0. Scope and exclusions

Done for **Oulton Park only** (user instruction, repeatedly confirmed):

- 3D buildings **with photo-informed facade textures and pitched roofs** —
  Long Beach deliberately kept its earlier flat-shaded buildings.
- **Terrain/hills** — only Oulton has a terrain file.
- **Trackside props within 20 m** of the track boundary — only Oulton;
  **trees and vehicles are excluded by instruction** (not modelled anywhere).
- Oulton Park is RT3's **default track** again.

Not done / deliberately deferred:

- Cesium OSM Buildings (source option 3): the loaders/renderer are abstracted
  (`R3_BUILDING_SOURCES`, `{poly, h, kind}` contract) so it can replace the OSM
  extrusion later without format changes. Not wired.
- No separate "race control tower" building was invented: OSM does not have a
  distinct polygon for it (it is part of the paddock footprints).
- Minimap stays a flat schematic. RT2 is untouched by all of this.
- Reference photos and screenshots used during the work live in `scratch/`
  (session-only, not shipped). The shipped record of *why* textures look the way
  they do is each data file's `meta` (`texturePass`, `evidence`).

---

## 1. The baseline — "matched Silverstone"

Every completed track in the dataset shipped in this state (Silverstone still
does — `src/data/` has only `silverstone-simulation.json` for it):

| Piece | What it is |
|---|---|
| `src/data/<id>-simulation.json` | The track bundle: `centreline.sigma5Centreline` (array of `{x, y}` points in local metres, ~1 m spacing), `section6.widthProfileClampedM` (measured width per point, clamped 11–18 m, same length), `meta.datasetLengthM`, traced lengths, model params. Oulton: 4,305 points, dataset 4,330 m, cumulated centreline 4,296 m. |
| `src/tools/track-pipeline/work/<id>/registration.json` | `frameRT3 = {lat0, lon0, kx, ky}` — the lat/lon origin and metres-per-degree used to convert bundle metres ↔ lat/lon. For Oulton this is the bundle centroid: lat0 53.1766087, lon0 −2.6160672, kx 66719.713, ky 110540.05. **Every generated file uses this one frame**; verify `frameRT3.lat0/lon0` equals the bundle centroid before trusting a track. |
| `R3_SAT_FRAMES[<id>]` in `index.html` | The same frame, copied into the RT3 module so the satellite stitch/warp can place Esri tiles. No entry → satellite underlay is vector-only. |
| RT3 rendering | Vector ribbon/kerbs/lines from the bundle + optional Esri satellite underlay (flat tile painter overhead; stitched inverse warp in perspective), unified camera (`r3CamParams`/`r3Proj`, Camera slider blend 0–100). Ground is the plane **z = 0 everywhere**. |
| Toggles | **3D buildings** and **Terrain** checkboxes exist but are **disabled** (their loaders return `null` when no data file exists). |

What Oulton had *before* the upgrade, beyond the baseline: nothing
track-specific in 3D. The buildings prototype existed only for Long Beach
(132 records). Oulton sat flat, with its pit complex, houses and hills visible
only as satellite texture.

What it has *after* (the three extra files this playbook produces):

| File | Contents | Generator |
|---|---|---|
| `src/data/oulton-park-buildings.json` | 26 extruded buildings, textured | `src/tools/track-pipeline/fetch-buildings.js` |
| `src/data/oulton-park-terrain.json` | DEM heightfield + track elevation profile | `src/tools/track-pipeline/fetch-terrain.js` |
| `src/data/oulton-park-trackside.json` | 490 trackside props + 1 gantry | `src/tools/track-pipeline/fetch-trackside.js` |

Copies/snapshots of all of the above — plus the exported facade texture tiles,
the reference imagery, the verification renders and renderer code extracts —
are consolidated in **`src/oulton-park-3d/`** (see §11). The runtime originals
above stay at their load paths; nothing was moved.

---

## 2. Shared machinery the upgrade relies on (already in `index.html`)

These are track-independent RT3 systems the Oulton work plugs into. They are
documented in full in `src/race-test-3-readme.md` §7; the essentials for
replication:

- **Unified true camera** (`r3CamParams`, `r3Proj`, `r3ToScreenZ`): one
  projection for ribbon, satellite warp, buildings, cars. Blend `t` (Camera
  slider) goes height 700 m → 2.6 m, pitch (90° − tilt) → 18°; at `t < 0.02`
  and no terrain, a legacy affine path is used (pixel-identical to the old
  overhead view). **Anything new that draws in 3D must project through
  `r3ToScreenZ(D, x, y, z, W, H)`** — that is what keeps it glued to the track
  at every blend.
- **Satellite stitch + warp** (`r3SatStitchBuild`, `r3DrawSatWarp`): Esri tiles
  around the track (260 m margin) stitched once per track, zoom ladder
  **z19 → z18 → z17** (z19 only if it fits ≤ 8192 px/axis and ≤ 42 Mpx and the
  device is not low-memory/mobile; the preview browser is a mobile UA, so
  preview proves z18 — desktop proves z19). Mip chain (2×2 box, ≤7 levels;
  per-row level by texel footprint), edge clamp + distance haze, saturation/
  contrast grade, screen-space unsharp, adaptive warp resolution
  (`race3SatWarpScale`, floor 0.34). The terrain mesh and the ray-marched warp
  (§5) both sample this same stitch.
- **Loading overlay** (`r3LoadShow`/`r3LoadHide`, `#race3LoadOverlayEl`): shown
  for the whole `race3Generate` asset pass with a real percentage (bundle 12% →
  terrain 22% → buildings/trackside 32% → simulation 48% → satellite tiles
  48–85% → car models 85–100%). Tokened by `race3LoadToken` (monotonic per
  generate, always hidden on exit). The stitch exposes `tilesDone/tilesTotal` +
  `donePromise` for its slice.
- **3D car models** (`r3BuildCarModel`, `r3RenderCarModels`): procedural
  Three.js models for the two default cars on a WebGL overlay canvas through
  the same projection; with terrain on, cars take `trackZ(s)` and pitch to the
  local gradient. A 2D contact shadow is drawn under every car in the 2D pass
  (the "floating car" fix: at steep tilt the WebGL sun shadow separates from
  the tyres). See readme §7 "3D car models" — not Oulton-specific.

---

## 3. Stage A — Buildings data (footprints, heights, boundary rule)

**Generator:** `src/tools/track-pipeline/fetch-buildings.js`
**Output:** `src/data/<trackId>-buildings.json` = `{meta, buildings: [{poly: [[x,y],…], h, kind, src}]}` in bundle-local metres.

### 3.1 How it works

1. **Config (top of file):** `TRACK_ID`, `CENTRE` (the circuit's centre lat/lon
   — *verify it; a wrong centre silently fetches the wrong place*),
   `BBOX = [south, west, north, east]` around the track + ~300 m margin,
   `NEAR_TRACK_M = 260` (keep buildings within 260 m of the centreline).
   Oulton: CENTRE {53.17661, −2.61607}, BBOX [53.1605, −2.6320, 53.1927, −2.6002].
2. **Frame:** reads `work/<TRACK_ID>/registration.json` → `frameRT3`;
   `toXY(lat, lon)` converts OSM nodes into bundle metres (rounded to 0.1 m).
3. **Fetch:** one Overpass query for `way["building"]` + `relation["building"]`
   in the bbox (three mirror endpoints tried in order). Relation outer rings
   are assembled from member ways (`assembleRings`).
4. **Per building (`addPoly`):**
   - Douglas–Peucker simplify at 1.5 m (`simplifyDP`); drop if area < 18 m²
     (`skippedSmall`) or centroid > 260 m from the centreline (`skippedFar`;
     distance to every 8th centreline point).
   - **Height/kind (`parseH`):** `height` tag → use it (cap 150 m,
     `src:"height-tag"`); else `building:levels` → `levels × 3.1 + 1.5`
     (cap 150, `src:"levels"`); else per-kind estimate from `DEFAULT_H`
     (hotel 18, apartments 12, residential 6, house 5, commercial 8, retail 7,
     office 12, industrial 7, warehouse 7, civic/public 10, hospital 14,
     school 8, church 12, sports_centre 10, train_station 10, parking 5,
     garages 3, fallback 7; `src:"estimated"`).
   - **Boundary rule (the hard rule — nothing may sit on the track):**
     clearance is measured to the *measured track boundary* = centreline
     ± `widthProfileClampedM`/2. `clearancePt(x,y)` finds the nearest
     centreline segment (25 m spatial grid, distance to segment) minus that
     segment's half-width. `minTrackClearance(poly)` samples every polygon
     edge every ≤2 m plus the centroid.
     - ≥ **2 m** (`TRACK_MARGIN_M`): keep as-is.
     - < 2 m: **clip** the footprint against the ribbon buffered by
       **4 m** (`CLIP_MARGIN_M`; `polygon-clipping@0.15.7` difference vs
       buffered-ribbon chunks around the building). Each resulting piece is
       simplified (0.8 m), must be ≥ 18 m² and must re-pass the ≥2 m check —
       otherwise dropped. If clipping is unavailable/fails: drop the building
       (`droppedTrackOverlap`).
   - Stats for every outcome land in `meta.heightStats`.
5. Writes the JSON; the returned object includes count + stats for the log.

### 3.2 Oulton result

- 26 buildings kept (147 skipped far, 2 skipped small), 0 clipped, 0 dropped —
  nothing at Oulton crosses the boundary. **Independent audit: minimum
  boundary clearance 10.2 m.** All 26 heights were *estimated* (no OSM
  height/levels tags in rural Cheshire); the texture pass (§4) later replaced
  kind+height for all 26 by shape classification.
- Loader side repeats the guarantee: `r3LoadBuildings(trackId, bundle)` in
  `index.html` re-checks every footprint with `r3BuildingClearOfTrack`
  (same 2 m / 3 m boundary sampling) against the loaded bundle and skips
  offenders. Generator **and** runtime guards both exist on purpose — foreign
  or future data cannot draw over the track.

### 3.3 Replicating on a new track

1. Confirm the bundle + `registration.json` frame (see §8 step 1).
2. Set `TRACK_ID`, verified `CENTRE`, and `BBOX` = bundle bounds converted
   through `kx/ky` plus ~300 m, snapped outward.
3. Backup first: `fetch-buildings.js` → `fetch-buildings-backup-<label>.js`
   (the file is currently configured for Oulton; backups
   `…-backup-longbeach-final.js`, `…-backup-oulton-final.js`,
   `…-backup-pretexture.js` show the convention).
4. Run it (runner in §8), then **audit independently**: recompute every kept
   footprint's minimum clearance to the boundary with a separate dense
   segment-distance pass; require ≥ 2 m (Long Beach audit: min 2.1 m).
5. Check counts plausibility against the satellite view (pit complex present?
   villages? big sheds?) before going further.

---

## 4. Stage B — Facade archetypes, textures and pitched roofs

Oulton buildings in OSM are almost all `building=yes` with no height tags, so
kind/height — and therefore which facade texture a building gets — is derived
from **footprint shape + position**, informed by photographs. Renderer support
for textures is generic; the *classification* is the Oulton-specific part.

### 4.1 Evidence gathered first

Wikimedia Commons photos (saved to `scratch/refs/` during the work) + Esri
z19 tiles over the actual footprints:

- Race-control/pit building (Geograph 1720133): white cladding, dark glass
  bands, brick ground floor.
- Pit straight (4945005): long pale pit garages, debris fence, hoardings.
- 2003 aerial (4571222): light-grey flat roofs, skylights, long garage/paddock
  roofs.
- Gate and Lodge (6124274) and a Cheshire brick cottage (Burland): steep
  **slate pitched roof**, brick walls, white-framed windows.
- Esri z19: paddock block = grey flat roof; pit-garage strip = long pale roof;
  village house = dark pitched slate roof.

For a new track, repeat this: ≥1 front photo per building archetype present +
one aerial/roof view. Record the sources in the new file's `meta.texturePass`
(the Oulton file's `texturePass` is the template).

### 4.2 Shape classification (`shapeClassify` in fetch-buildings.js)

Computes area/centroid and a longest-edge-oriented bounding box (length `L`,
depth `D`), then:

| Rule (first match wins) | → kind | h (eaves) |
|---|---|---|
| Centroid south of circuit (`cy < −650`) and area ≥ 550 m² | `barn` | 5.6 m |
| Centroid south (`cy < −650`), smaller | `house` | 5 m |
| Long shed: `L ≥ 17` and `L ≥ 2.6·D` | `pitgarage` | 4.4 m |
| Farm north-west (`cx < −350`, `cy > 550`), area ≥ 140 m² | `barn` | 5.6 m |
| Area ≥ 550 m² | `paddock` | 7 m |
| Everything else | `house` | 5 m |

Gated by `SHAPE_CLASSIFY = (TRACK_ID === "oulton-park")`; when on, `src` becomes
`"shape-classified"`. **Footprints are never moved** — boundary audit unchanged
(min 10.2 m). Oulton outcome: **pitgarage ×5** (incl. the 144 m pit-garage
strip), **paddock ×4**, **house ×12**, **barn ×5**; heights {4.4, 5, 5.6, 7} m.

> Replication warning: the `cy < −650` village and NW-farm windows are Oulton
> geography in bundle metres. On a new track, replace them with that track's
> own named clusters (identified on the satellite view), and re-derive the
> long-shed/area thresholds from its actual buildings. Do not copy the numbers
> blindly.

### 4.3 Facade textures (`r3BldgTex` in `index.html`)

Each kind is painted **once** to an offscreen canvas (512×256) representing
`worldW` metres wide × the building's height, then cached in `R3_BLDG_TEX`.
Palette in `r3BuildingColour(kind)` doubles as the flat-shade colour and should
match the texture base colour.

| kind | worldW | Painting (what the photo evidence showed) |
|---|---|---|
| `pitgarage` | 24 m | Pale cladding `#c3cbc4`, 6 bays: grey roller door (horizontal slats) + dark window strip each, plinth band |
| `paddock` | 28 m | White cladding, panel seams, **brick base** (bottom 16%, coursed), **dark glass band** with mullions, upper window row, entrance |
| `house` | 16 m | Brick courses with offset joints `#a4684e`, 5 white-framed windows, red door + lintel |
| `barn` | 20 m | Vertical weatherboards `#77604c`, large braced door (X brace), 2 small windows |
| `tyre_stack` | 10 m | Black, 4 stacked-tyre bands with tread-segment ticks |
| `redbarrier` | 8 m | Red panels, white top band, vertical joints |
| `armco` | 12 m | Silver, 3 horizontal rails with highlights, posts, bottom rail |
| `hoarding` | 12 m | White board, 5 coloured sponsor blocks with dark text bars (generic — no brand text) |
| `marker_board` | 4 m | White board, red chequer (4×3) over top 82%, grey leg band |
| `marshal_post` | 6 m | Cream hut, orange lower half, dark window slit, brown roof band |
| `floodlight` | 6 m | Grey pole, dark lamp head with 4 lamp cells |
| `fence` | 10 m | **Transparent** diamond-mesh (alpha wash + diagonal grid + posts/rails) |
| `cone` | 4 m | Orange with white band |
| `gantry_post` | 8 m | Dark truss X-bracing |
| `banner` | 24 m | Black beam, coloured sponsor blocks (gantry beam faces only) |

(Trackside kinds are §6; they share this texture function.)

### 4.4 How a texture lands on a wall (`r3DrawProps`)

One shared painter draws buildings **and** trackside props
(`r3DrawBuildings` calls it for each list, then `r3DrawGantries`):

- Only when the buildings toggle is on and tilt ≥ 0.02. Candidates from a
  100 m spatial grid within the view radius; screen-bbox culling (±60 px);
  **painter-sorted far-to-near** by centroid forward distance; cars always on
  top. Per-corner base z = terrain ground height when terrain is active
  (§5), top = base + `h`.
- Faces with outward normal · heading ≥ 0 are culled (back faces).
- Detail gate: `bDetail` = screen bbox > 46 px on either axis. Textures,
  floor bands/seams and roof seams only draw when `bDetail` — at the 700 m
  overhead camera a wall is 1–2 px tall anyway.
- **Texture mapping:** the face path is clipped, then the CTM is set to the
  affine that maps *(u along the wall in metres, v up the wall in metres)* to
  screen pixels × devicePixelRatio (must match the frame's `setTransform`).
  The tile repeats `ceil(wallLen / worldW)` times, each tile drawn
  `worldW × h` metres — so doors/windows stay world-sized on any face. The sun
  shade is reapplied as a translucent dark overlay
  `rgba(8,10,14, (1−shade)·0.72)` (fence ×0.4; fence also skips the solid base
  fill — its fill is fully transparent so the mesh alpha shows through).
- **No texture** (other kinds/tracks, or small on screen): flat shade
  `0.42 + 0.58·max(0, n·sun)`, sun = (−0.45, 0.89); floor bands at 0.34/0.67 of
  height + vertical seams every ~12 m when `bDetail`.
- **Roofs:** flat by default (shade 0.8, world-axis seam grid every 18 m when
  `bDetail`, gz sampled at the seam midpoint). **Pitched roofs** for
  `house`/`barn` only, and only on Oulton (`race3TrackId === "oulton-park"`
  gates — see §9): oriented-rectangle fit on the longest edge; accepted only
  if L ≥ 5, D ≥ 4 and rect area is 0.6–1.5× polygon area. Rise =
  `clamp(D·0.31, 1.1, 3.0)` m; ridge inset `min(1.2, L·0.06)`; gable triangles
  in shaded wall colour (0.62), two slate slopes (`#4a4f55` house, `#3f444a`
  barn) shaded by their true world normal against sun3 (−0.45, 0.89, 0.75);
  ridge stroke. Irregular footprints fall back to the flat roof.

### 4.5 Verification used

- Isolated close-up harness per archetype: fixed virtual camera (blend 0.55,
  tilt ~0.61), `r3DrawBuildings` into a test canvas, one building framed via a
  projected-centre search (place the virtual cam by trying distances and
  scoring `r3ToScreenZ` centre error — objects near a 700 m camera project
  off-frame). This caught a real bug (`umax` vs declared `umx` in
  `r3PitchedRoof` → ReferenceError). Judge textures at blend ≥ ~0.3, never
  from the overhead view.
- Long Beach regression after every Oulton change: flat facades, 132
  buildings, no errors.

---

## 5. Stage C — Terrain (hills the track, cars and imagery sit on)

**Generator:** `src/tools/track-pipeline/fetch-terrain.js`
**Output:** `src/data/<trackId>-terrain.json` = `{meta, heights[], trackProfileM[]}` —
`heights` is row-major (row 0 = minY/south), `trackProfileM` is per
centreline point. Oulton: 257×323 grid @ 10 m, 83,011 heights, 4,305 profile
values, 390 KB.

### 5.1 Data generation, step by step

Constants (top of generator): `MARGIN_M = 900` (grid extends 900 m beyond the
track bounds), `CELL_M = 10`, `TILE_Z = 15`, `PROFILE_SIGMA_M = 30`,
`SHOULDER_M = 4`, `BLEND_M = 36`, `EDGE_TAPER_M = 200`. Already parameterised
by `TRACK_ID` — for a new track you only change `TRACK_ID` (and it must have a
`registration.json` with `frameRT3`).

1. **Grid extent:** bundle centreline bounds ± 900 m, min corner floored and
   max ceiled to whole cells. Oulton: x −1280…1280, y −1610…1610 (bundle frame).
2. **DEM fetch:** AWS Terrain Tiles *terrarium* PNGs (SRTM-derived) at z15
   (~2.9 m/px at lat 53) covering the grid bbox, decoded in the worker via
   `createImageBitmap` + `OffscreenCanvas`, stitched into one raster.
   Terrarium encoding: `elevation = R·256 + G + B/256 − 32768`.
3. **Grid sample + smooth:** bilinear DEM sample at every 10 m node, then
   3 passes of separable `[1,2,1]/4` blur (~σ12 m — softens DEM/tree-edge steps).
4. **Track profile:** DEM sampled along the centreline, then circular
   gaussian smoothing σ30 **points**, then σ15 points (second pass tames
   tree-edge steps). *Points, not metres* — Oulton spacing is ~1 m so σ30
   points ≈ 30 m; on a bundle with different spacing, convert:
   `sigmaPoints = sigmaMetres / spacing`. **Datum** = median of the smoothed
   profile (Oulton 61.7 m absolute; stored heights are *relative to datum*).
   Profile stored rounded to 0.05 m. Oulton profile range −8.3…+8.55 m
   (start +7.0, dip −7…−8.3 through Cascades/Druids, rise +8.5 at s≈3600–3900;
   max 20 m-window grade ≈7.5 %, steepest point at s≈2921).
5. **Corridor bake (the "exactly on the surface" trick):** for every grid node,
   find the nearest centreline segment (25 m grid) and its distance `dist`:
   - `dist < halfW + 4` (shoulder): height = **profile[nearest point]** —
     inside the corridor the ground *is* the track profile, whatever the DEM said.
   - blend band 36 m beyond the shoulder: smoothstep-blend profile → DEM.
   - beyond: raw smoothed DEM.
   - final: multiply by `smoothstep(edgeDist / 200 m)` so heights taper to
     datum at the grid boundary (no cliff at the data edge).
   Stored rounded to 0.1 m. `meta` records gridRange ([−17.2, +15.8] m rel.
   datum), profileRange, maxGradePerM (per-point, quantisation-noisy — the
   usable figure is the 20 m-window grade), source + attribution
   ("Elevation data: AWS Terrain Tiles / SRTM (USGS/NASA)").

> Gotcha already fixed in the generator: never `Math.min(...heights)` (83k
> elements → stack overflow). Loop it.

### 5.2 Renderer integration (`index.html`)

- `r3LoadTerrain(trackId)`: fetch + cache (`race3TerrainCache`), builds
  `hF = Float32Array(heights)`, sets the **Terrain** checkbox (enabled,
  checked by default, title carries source/datum/relief). Called with
  `await` in `race3Generate` **before** buildings/trackside.
- After `race3Simulate`, **only in RT3's simulate return**:
  `D.trackZ = (terrain && terrain.trackId === id && terrain.trackProfileM.length === D.N) ? terrain.trackProfileM : null`.
  (RT2 builds its own `D` elsewhere — do not touch it. If the length check
  fails, terrain silently stays off: assert `D.trackZ` after a generate when
  replicating.)
- `r3TerrainActive()` = toggle on && terrain loaded for this track &&
  `race3Data.trackZ` present. `r3ZAt(D, s)` samples the profile;
  `r3GroundH(x, y)` bilinear-samples the grid, 0 outside.
- **Camera/projection:** `race3Cam.z` follows `trackZ` at the followed car
  (smoothed like x/y); the `r3CamParams` cache key includes `cam.z`;
  `r3Proj` subtracts it (`fz = wz − camH − camZ`) and the legacy affine path
  is bypassed whenever terrain is active — overhead stays geometrically true.
- **Satellite warp ray-marches the heightfield** (forced at *all* blends when
  terrain active, otherwise flat-plane warp/blend≥0.02 only): each warp pixel
  is a ray from the camera; parametrised by *t* to the row's flat-plane hit.
  Fast path: ≤4 plane-refinement iterations (`t = (camZ − h(t))/camH`,
  step clamped ±0.5, accept when |rayZ − ground| < 0.3 m). Fallback for
  grazing rays: bracketed march (×1.5 + 0.02 growth to t < 2.6) + 7× bisection
  to the first crossing. Hit point → stitch texcoords (with the usual mip
  level by footprint, edge clamp, haze, grade, unsharp). Note the terrain
  branch keeps **signed** forward distance (at pitch 90° the lower frame is
  legitimately behind the nadir; the flat path clamps instead — clamping in
  terrain mode streaks the overhead view).
- **Terrain mesh** (`r3SyncTerrainMesh`, Three.js): gated on models-ready +
  terrain active + stitch ready for this track; keyed by
  `trackId|z|w|h`, disposed/rebuilt on change. Geometry is only the
  grid∩stitch-bbox subset; positions `(x, h, −y)` (Three Y-up; −y because
  Three is right-handed looking down −z), UVs from stitch `pxPerM`, indices
  computed, normals computed. Texture = `DataTexture` over the stitch pixel
  data (flipY false; row 0 = north in v), `LinearMipmapLinear`/`Linear`,
  clamp-to-edge, anisotropy `min(8, max)`. `MeshPhongMaterial` shininess 0,
  `receiveShadow`, `frustumCulled = false`. It replaces the flat shadow plane
  (`shadowPlane.visible = !terrMesh`) so model shadows fall on the hills. The
  mesh only renders when the WebGL overlay is shown (blend ≥ 0.02 & models
  on); at overhead blend 0 the terrain is still correct via the warp + z on
  ribbon/cars.
- **Everything else takes z:** ribbon + kerbs (kerb quads were shortened
  10 m → 4 m so they don't chord across crests), bound lines, trails, 2D car
  sprites (position *and* slope-pitch from ahead/behind projections), 3D car
  models (position + pitch), building/trackside bases (per-corner `gzOf`),
  gantry post heights.

### 5.3 Verification used

- Fusion spot-check in-page: loader ground height at the start point 6.94 m vs
  profile 6.95 m ✓.
- Overhead: imagery crisp and aligned (warp at blend 0). Slope at s2921,
  t≈261 s, cam100: the crest hides the road ahead and the car sits on the
  surface with shadow on the mesh; terrain-off comparison shows the flat
  version (and proved a foreground kerb slab near the crest was pre-existing,
  not terrain-caused — a useful "compare before chasing" lesson).
- Long Beach regression: Terrain toggle disabled, `trackZ = null`, warp flat,
  no mesh.

### 5.4 Limits

- SRTM is ~30 m posting and only accurate to a few metres (tree canopy can
  bias it) — acceptable because the *corridor* is forced to the smoothed
  profile; off-corridor hills are scenery. The warp march is CPU per pixel:
  adaptive warp scale (floor 0.34) is the protection; preview-headless timings
  (~285 ms/frame at cam100 there) overstate desktop cost.

---

## 6. Stage D — Trackside props within 20 m (Oulton only)

**Generator:** `src/tools/track-pipeline/fetch-trackside.js`
**Output:** `src/data/oulton-park-trackside.json` = `{meta, props: [{poly, h, kind}], gantries: [{a, b, h, bot, s}]}`.
**Renderer:** `r3LoadTrackside` → drawn by the same `r3DrawProps` (after
buildings) + `r3DrawGantries`. Tied to the **3D buildings** toggle.
Counts at Oulton: **490 props + 1 gantry** — Armco 243, tyre_stack 74,
hoarding 71, fence 47, marker_board 28, marshal_post 8, cone 8, floodlight 5,
redbarrier 4, gantry_post 2.

### 6.1 Survey first (why placements are derived, not mapped)

OSM was queried over the whole bbox for barrier/man_made/amenity/leisure/
sport/lamp features: 123 elements, **0 within 20 m of the boundary** (stiles
and field gates). Oulton Park's furniture simply isn't in OSM. So placements
are derived deterministically from the bundle's curvature, with every
special feature confirmed against photographs (Wikimedia Commons, per
corner): Clay Hill (overhead gantry, inside Armco/fence, infield boards),
Lodge (hoarding + tyre wall), Island Bend (black tyre-wall arcs, red barrier
block), Knickerbrook (red/white chequer boards, grass only — no Armco),
Old Hall/pit straight (debris fence + Armco, low hoardings), Cascades (single
apex cone), Brittens (bare — nothing beyond generic rules). The evidence list
is recorded in the data file's `meta.evidence`.

### 6.2 Generator algorithm (`fetch-trackside.js`)

Deterministic; reads only the bundle (`sigma5Centreline` + `widthProfileClampedM`).

1. **Arc length:** cumulative `cum[]` over the closed centreline (wrap);
   `sampleAt(s)` binary-searches + interpolates position and half-width;
   `headingAt(s)` from ±5 m; left normal `n = (−ty, tx)`.
   `outsideSign`: left turn (κ>0) → outside = −n; right turn → +n.
2. **Curvature clusters:** κ at every 5th point via the circumcircle through
   points ±12 indices away (index-based — assumes ~1 m spacing, same caveat
   as terrain σ). R < 220 m runs with ≥4 samples become clusters, merged
   across <60 m gaps; apex = max |κ|. Oulton clusters (apexS, R, dir):
   235/R40/R (Old Hall), 534/R88/R, 754/R57/L (Cascades), 1324/R76/L,
   1603/R28/R (Druids), 1867/R98/R, 2031/R18/R (**Island**), 2545/R22/R,
   2708/R27/R (Brittens), 2873/R108/R, 2963/R107/L, 3183/R99/L
   (Knickerbrook), 3348/R53/R (**Clay Hill**), 3912/R31/R (Hislop's).
3. **Placement rules** (offsets are beyond the measured boundary unless
   stated; all coordinates rounded to 0.1 m):

   | Item | Rule | Size |
   |---|---|---|
   | Tyre walls | Clusters R<70: outside arc apex±25 m, every 5 m, offset +3.8 m. **Island exception:** red barrier apex±12 m instead (photo), tyre either side | 0.55 thick, h 1.0 (red 0.85) |
   | Apex cone | Same clusters: inside verge at apex, offset +0.9 m | 0.45², h 0.55 |
   | Marshal post | Same: outside at apex+10 m, +6 m | 1.3², h 2.2 |
   | Armco | Clusters R<110: outside arc [s0−40 … s1+40] **excluding** the tyre arc (apex±25), ~8 m segments, offset +2.2 m. Plus Clay Hill **inside** arc apex±80 m; plus pit-straight east arc (s TOTAL−96 … +300 wrap) | 0.18 thick, h 0.75 |
   | Debris fence | Pit-straight east (TOTAL−50 … +280) at +3.4 m; Clay Hill inside spectator fence (apex±70) at +3.2 m | 0.12 thick, h 3.0 / 2.2 |
   | Hoardings | 4.2×0.25 boards every 13 m: pit straight east s0–420 at +6.5, west s0–300 at +6.5, Clay Hill infield apex±90 at +6 | h 1.1 (infield 1.0) |
   | Marker boards | Clusters R<160: outside at apex−170 and apex−95, +2.5 m | 0.12×1.1, h 1.15 |
   | Floodlights | Pit-straight infield (west side) at s = 40/150/260/370 and TOTAL−20, +16 m | 0.35², h 12 |
   | Gantry | Clay Hill at apex−110 (s3238): posts at centre ± n·(halfW+3.2), beam item `{h: 6.4, bot: 4.7}` | posts 0.7² h 6.4; span ≈ 18 m |

   Path items (`prismPath`) are built by sampling the offset polyline then
   thickening each segment into a quad; point items (`propAt`) are rotated
   rectangles in the track frame.
4. **Audit (in-generator, recorded in `meta.audit`):** every footprint point
   must be **0.5–20 m outside** the boundary. Measured as distance to the
   nearest centreline point (every 5th) minus that point's half-width
   (point-to-point, not point-to-segment — slightly conservative vs the
   buildings audit). Oulton result: **min 0.6 m (cones), max 16.2 m
   (floodlights)** — every prop inside the 20 m band, none on the track.

### 6.3 Renderer side

- `r3LoadTrackside(trackId)`: separate cache/list (`race3TracksideCache`,
  100 m grid — same record shape as buildings). **No runtime ≥2 m guard** —
  track furniture legitimately sits closer; the generation audit is the
  control. On load it appends the count to the buildings checkbox title
  ("+ 490 trackside props within 20 m… trees/vehicles excluded").
- Called in `race3Generate` alongside buildings (now awaited together).
- `r3DrawGantries`: posts are ordinary props; the beam is drawn as a textured
  quad pair between post tops/bottoms (`bot`→`h`), face-culled like walls,
  `banner` texture affine-mapped (u along beam metres, v up beam height),
  sun-shaded, terrain gz per post.
- Tall foreground props/buildings can legitimately occlude already-passed
  track at the frame edge in tilt — correct projection, not a bug. No
  footprint crosses the boundary (audit), so nothing ever draws *on* the road.

### 6.4 Replicating on a new track

1. OSM survey the 20 m band first — if furniture *is* mapped (some circuits),
   use it and record that in `meta.evidence` instead of deriving.
2. Gather per-corner photos (Commons circuit galleries work well); note
   per corner: inside/outside protection type, boards, gantry existence.
3. Re-derive curvature clusters from the new bundle (generator does this
   automatically). **Replace the hardcoded windows**: `island` = cluster with
   apexS ∈ (1950, 2150), `clayHill` = apexS ∈ (3250, 3450), and the
   pit-straight arcs anchored at s≈0 with "+n = east" — all Oulton-specific.
   Identify special corners by name/photo and their apex s instead.
4. Keep the audit: fail the run (or fix placements) unless min ≥ 0.5 m and
   max ≤ 20 m. Confirm exclusions with the user (trees/vehicles were excluded
   for Oulton by instruction, not by technical necessity).

---

## 7. Stage E — Putting it together in `race3Generate`

Order inside `race3Generate` (current):

1. Show loading overlay (2%), fetch bundle JSON (cached per track) → 12%.
2. `await r3LoadTerrain(id)` → 22%. (Terrain must be loaded before the sim
   result is annotated; buildings/trackside can load any time.)
3. `await Promise.all([r3LoadBuildings(id, bundle), r3LoadTrackside(id)])` → 32%.
4. Kick off `r3InitCarModels()` (lazy Three.js import, fire-and-forget).
5. Compute label (32%, pulses during the synchronous `race3Simulate`) → 48%.
6. `D.trackZ` assigned (length-guarded). UI setup (follow select, scrub).
7. Satellite slice: if satellite on and the track has a frame, build/await the
   stitch (poll `tilesDone/tilesTotal` → 48–85%); then models slice
   (await `r3ModelInitPromise`, capped 12 s) → 100%, hide overlay.
8. Token guard, show Start overlay, first render, start the rAF loop.

Toggles (all in the RT3 controls):

| Checkbox | Loads | Default | When no data |
|---|---|---|---|
| `#race3BuildingsInput` "3D buildings" | buildings + trackside + gantry | on | disabled, title explains |
| `#race3TerrainInput` "Terrain" | terrain file | on | disabled |
| `#race3SatInput` "Satellite imagery" | stitch/warp | on | vector only |
| `#race3CarModelsInput` "3D car models" | WebGL overlay | on | disabled until Three.js ready (or on failure) |

---

## 8. Replication runbook — "make 3D" a new track

Prerequisites per track: accepted bundle (`<id>-simulation.json` with
`sigma5Centreline` {x,y}[] + `section6.widthProfileClampedM`, equal lengths),
`work/<id>/registration.json` with `frameRT3` matching the bundle centroid,
and an `R3_SAT_FRAMES[<id>]` entry in `index.html`. If any of these is missing,
that is tracks-programme work first (see `src/tools/track-pipeline/README.md`),
not this playbook.

All generators run the same way (top-level `await` + `fs` in the worker):

```js
const txt = await fs.readTextFile("src/tools/track-pipeline/fetch-<stage>.js");
const runner = eval("(async () => {" + txt + "})");
return await runner();
```

**Step 1 — Verify inputs.** Bundle fields/lengths; frameRT3 == bundle centroid;
centre lat/lon of the circuit looked up and verified (never from memory —
two tracks were caught with wrong remembered centres during the programme).

**Step 2 — Buildings data (§3).** Backup generator → set TRACK_ID/CENTRE/BBOX →
run → independent clearance audit (≥2 m everywhere) → sanity-count vs satellite.

**Step 3 — Archetypes + textures (§4).** Photo evidence per archetype →
classify kinds/heights in the JSON (footprints untouched) → add/adjust kinds in
`r3BuildingColour` + `r3BldgTex` (512×256, worldW per kind) → **remove the
`race3TrackId === "oulton-park"` gates** for texture drawing and pitched roofs
(now: "texture exists for this kind") → decide pitched-roof kinds for the local
vernacular → close-up harness check per archetype.

**Step 4 — Terrain (§5).** Set TRACK_ID → run → assert in-page:
`D.trackZ` non-null, `r3GroundH` at a centreline point ≈ profile there
(±0.1 m), overhead warp aligned, crest occlusion plausible, grade sane.
Watch the points-vs-metres σ caveat if spacing ≠ ~1 m.

**Step 5 — Trackside (§6).** OSM band survey → corner photos → replace
hardcoded corner/pit-straight windows with this track's identifications →
run → audit 0.5–20 m in `meta` → in-situ checks (pit straight, one tight
corner apex, gantry if any).

**Step 6 — Integration checks.** Toggle titles show counts; disabled states on
a no-data track still behave; loading overlay reaches 100% and hides (incl.
satellite-off and cached-asset paths); supersede test (switch track mid-load)
leaves the new race in charge; console clean (preview tailwind warn excepted).

**Step 7 — Regression.** Re-run one finished track (Oulton) and one baseline
track (any satellite-only track): finished track unchanged, baseline toggles
disabled, no errors. Then update: data `meta`, this file's §9 checklist for the
new track, `src/race-test-3-readme.md` §7 (one bullet per stage), and the
`scratch/CURRENT_TASK.md` log entry.

**Acceptance gates (all must hold before calling a track "3D-done"):**

- Buildings: independent audit min clearance ≥ 2 m; pit/paddock buildings present.
- Textures: every textured kind has photo evidence recorded; close-up harness
  renders read correctly at blend 0.55.
- Terrain: profile length == centreline length; ground/profile spot-checks
  agree; warp + mesh aligned; a known crest/hollow behaves (occludes/flattens
  correctly vs terrain-off).
- Trackside: audit within [0.5, 20] m; special photo features present
  (gantry/barrier types per corner); exclusions honoured.
- No console errors; overlay completes; baseline-track regression clean.

---

## 9. Hardcoded-Oulton items to generalise (checklist)

| Where | Oulton-specific value | Generalise to |
|---|---|---|
| `fetch-buildings.js` | TRACK_ID/CENTRE/BBOX; `SHAPE_CLASSIFY` gate; village `cy<−650`; farm `cx<−350, cy>550` | New track's config + its own named clusters |
| `fetch-trackside.js` | Island apexS∈(1950,2150); Clay Hill apexS∈(3250,3450); pit-straight arcs at s≈TOTAL−96…+300, `+n` = east at s0; floodlight s list | Corner identification by name/photo; pit side from pit-lane mapping/start heading |
| `index.html` `r3DrawProps` | texture gate `race3TrackId === "oulton-park"`; pitched-roof gate (same) | "texture defined for kind" (textures already return `null` for unknown kinds) — **done 2026-12-24**: generalised to `R3_TEXTURE_TRACKS = {oulton-park, brands-hatch}` for the Brands Hatch application (§12) |
| `index.html` checkbox title | "(Oulton Park + Long Beach data…)" text | Generated from loaded data |
| `fetch-terrain.js` | σ in points (30, 15); none otherwise (TRACK_ID only) | Convert σ to points from actual spacing if ≠ ~1 m |

## 10. Known limits (all tracks)

- 2.5D painter, not a 3D engine: painter order is per-list (buildings, then
  trackside, then gantry, then cars); exact occlusion between lists is
  approximate. Textures/details hide below 46 px screen bbox by design.
- DEM accuracy is a few metres off-corridor (SRTM); the corridor is exact by
  construction against the profile, the hills are scenery.
- Preview timings (headless mobile UA) overstate real-device load/frame cost;
  desktop z19 stitches are also larger than preview z18. Measure on the target
  class of device before optimising.
- Scratch evidence (photos, screenshots, backups like
  `index-before-loading-overlay.html`) is session-only (the Oulton evidence set
  is now persisted under `src/oulton-park-3d/` — see §11). Before any risky edit,
  copy the file being edited to `scratch/` with a dated `-before-<label>` name —
  that convention is what made every stage above reversible.

---

## 11. Consolidated source folder: `src/oulton-park-3d/` (added 2026-12-24)

At the user's request, everything made for Oulton's upgrade was gathered into
one obvious place: **`src/oulton-park-3d/`**, with a manifest at
`src/oulton-park-3d/INDEX.md`. **Nothing was moved** — the game loads
`src/data/oulton-park-*.json` and the generators live in
`src/tools/track-pipeline/`; the folder holds consolidated copies/snapshots so
the whole effort can be found and rebuilt from one source. How it was done:

| Subfolder | How it was populated |
|---|---|
| `data/` | Text copies of the five `src/data/oulton-park-*.json` files (buildings, terrain, trackside, simulation bundle, legacy two-car) + `registration.json` from `work/oulton-park/` |
| `generators/` | Text copies of `fetch-buildings.js`, `fetch-terrain.js`, `fetch-trackside.js` (still configured for Oulton) |
| `textures/` | **Exported from the live page:** for each of the 15 facade kinds, `r3BldgTex(kind).cv.toDataURL()` saved as `<kind>.png` (512×256, the exact canvases that render in-game). The code in `index.html` remains the source of truth — the PNGs are snapshots. Spot-checked visually after export (pitgarage roller doors, paddock glass band + brick base) |
| `references/` | Binary-exact copies of the 21 evidence files formerly only in `scratch/refs/` (Commons corner photos, Esri tile crops, cottage roof reference, search dumps) — this is what persists the texture/prop photo evidence |
| `renders/` | Binary copies of the 58 Oulton verification screenshots from `scratch/shots/` (~27 MB; Long Beach regression shots excluded as not Oulton) |
| `code/` | Slices of the live `index.html` between function anchors, each with a dated header: `textures-and-palette.js`, `props-painter-roofs-gantry.js`, `terrain-module.js`, `loaders-buildings-trackside.js`, `generate-and-loading-overlay.js` |

**Resync procedure** (after any regeneration): re-copy the data/generator
files, re-export changed textures the same way, re-slice the code extracts, and
update the date noted in `INDEX.md`. Details in `src/oulton-park-3d/INDEX.md`.
For a future track done by this playbook, create the equivalent
`src/<trackId>-3d/` folder the same way (data/generators/textures/references/
renders/code + INDEX) as the final step of §8.

---

## 12. Application record — Brands Hatch (2026-12-24, timed)

First application of this playbook to a new track, timed end-to-end at the
user's request. Start 11:34:35Z. Wall-clock stage times (include tool
round-trips and image inspection; pure generator compute is seconds):

| Stage | Wall time | Notes |
|---|---|---|
| Inputs: verify bundle/frame, create `registration.json` (was missing — built from bundle centroid + RT3 frame, s=0 mapping verified), backup generators | ~51 s | Bundle: 3,888 pts @ ~1 m, clockwise, s=0 abreast pit garages |
| Buildings fetch + independent clearance audit + photo evidence + classification + rerun | ~61 s | Raw runs 6.1 s / 7.5 s / 2.9 s compute; 84 buildings, audit min 8.4 m, 0 clipped. OSM kinds/levels mostly present → preserve where tagged; pitgarage ×3, paddock ×1 (h13.9 kept), grandstand ×5 flat, house ×60/barn ×6 textured, hotel/industrial flat. `detached`→house. `meta.texturePass` recorded |
| Terrain | ~12 s (incl. buildings rerun) | Run 2.2 s. Datum 135 m, profile −18.85…+13.85 m (32.7 m relief), grid 265×275 |
| Trackside survey + generator adaptation + run | ~29 s | Clusters auto-derived (13). Specials re-identified: Paddock Hill s255 (inside Armco), Clark Curve s3409 (infield hoardings), Brabham Straight arcs (wrap through s=0; garages right/−n, grandstands left/+n by building-side check). **No gantry** — none in photo evidence. 504 props, audit 0.6–16.2 m, run 0.2 s |
| Renderer integration | ~1 min | `R3_TEXTURE_TRACKS` gate generalised (Oulton+Brands); palette +grandstand/kiosk; checkbox titles updated. Backup `scratch/index-before-brands-3d.html` |
| Verification | ~2.5 min | Cold generate+stitch 5.5 s (preview); counts 84/504; `trackZ` 3888==N; ground/profile at start −6.05/−6.10 m; composite captures (pit straight cam100, Paddock blend55) + isolated harness (pit straight fence/hoardings/garages, Paddock tyre wall/Armco/marshal); Oulton + Long Beach regressions clean |
| Consolidated folder + docs | ~2 min | `src/brands-hatch-3d/` (data/generators/textures×15/references×9/renders×5/code×5 + INDEX); readme §7 bullets + this section; CURRENT_TASK entry |

**Total: ~7 minutes wall clock.** The long poles are evidence inspection and
live verification, not compute (all generator runs together: ~21 s). For
planning: a clean UK permanent with good OSM tags and an existing bundle/frame
should budget ~10–15 min including consolidation and docs; tracks needing new
registration work, heavy clipping, or scarce photo evidence will take longer
at the survey/classification steps.

Deviations from the Oulton run, worth reusing: (1) where OSM kinds/heights are
tagged, preserve them — classification only fills gaps; (2) decide pit-straight
sides from *building positions*, not assumed compass directions; (3) "no
gantry" is a valid evidence-based outcome — do not invent one.

---

## 13. Application record — Canadian Tire Motorsport Park (2026-12-24, full track T1–T9 + Make 3D, timed)

User request: "do a track from start to finish, one thats still pending steps T1-9 aswell".
Taken: Canadian Tire Motorsport Park, the pending standard-queue head (paused
at run 1 in the tracks programme). Two separately timed segments:

**Segment 1 — T1–T9 completion (~6 min wall):** run-1 bundle existed
(centreline/overlay good, headline 22.5 m, valid 51/197). Tick-crop + RGB
diagnostic (diag-canadian scripts, crops in work dir): dry tan
verges/forest-edge pixels pass the standard classifier (greenness ≤13,
brightness 30–150) so bands merged with aprons (widths 60–80 m); ribbon core
saturation ≤17 vs verge/forest-edge 21–43. Q4 trial satMax 20 → headline
**16.0 m**, valid 154/197, snap median 3.61 m; turns +360° all arrays; NSX
σ20/σ5/racing 73.10/75.18/70.53 s, RefGT σ20 62.75 s. Also fixed stale
REG_ANCHORS (Detroit 2736 → 3957) and the width-note template (now records
satMax). Backups: pipeline-backup-canadiantire-run1.js (standard),
pipeline-backup-canadiantire-final.js (accepted). Count **92/165 (55.8 %)**.

**Segment 2 — Make 3D (~31 min wall, start 11:50:48Z):**

| Stage | Wall time | Notes |
|---|---|---|
| Inputs + photo evidence | ~4 min | Bundle 3,936 pts @ ~1 m anticlockwise, registration existed; Commons 2002 Grand Prix of Mosport set (pit straight ×2, Corner 1 ×2, race action) downloaded to scratch/refs/canadian-*; generators backed up as fetch-*-backup-brands-final.js |
| Buildings | ~8 min (3 runs) | Raw pass first (20 kept, all kind "yes"/estimated h7): proper centroids showed 147×10 m pit strip + two paddock blocks (80×18, 48×15) behind the pit lane. canadianClassify branch: pit window by **bounding-box centre** (the shared polyAreaCentroid is biased — do not use it for window tests), paddock ≥500 m² & D≥14 in window, long sheds L≥17 & L≥2.4D → pitgarage/barn, else house. Final: pitgarage ×1, paddock ×2, barn ×1, house ×16; independent audit min clearance 4.8 m, 0 clipped. meta.texturePass recorded |
| Terrain | ~1 min | TRACK_ID edit only. Datum 320.1 m, profile −32.85…+19.80 m (52.6 m relief), grid 275×324 @10 m (455 KB) |
| Trackside | ~4 min | 8 curvature clusters auto-derived (tightest R29 s2095). Pit side from building positions: pit strip centroid +48 m left (+n) at s188 → garage side +n: pit-wall hoardings +n, spectator-side Armco+fence −n, floodlights +n. Generic tyre-wall/Armco/marker/cone/marshal rules; **no gantry** (none in photos; satellite bridge is a road overpass). 468 props (armco 299, fence 64, tyre_stack 40, hoarding 37, marker_board 16, cone 4, marshal_post 4, floodlight 4), audit 0.6–16.3 m |
| Renderer integration | ~3 min | Added to RACE3_TRACKS, R3_SAT_FRAMES (frame from registration: lat0 44.0489974, lon0 −78.6742234, kx 79921, ky 111195), R3_TEXTURE_TRACKS; checkbox title updated. Backup scratch/index-before-canadian-3d.html |
| Verification | ~7 min | Live counts 20 buildings / 468 props / 0 gantries; trackZ 3936==N; stitch ready z18 (preview UA); terrain fusion ground-vs-profile ≤0.05 m at s0/500/1500/2500/3500; composite captures pit-straight cam100 (fence/hoardings/buildings/floodlight drawing) + tilt35 overhead. Note: flat dark ribbon at cam100 is by design (ribbon fill #3b4046 over the satellite painter; verified identical on Oulton control). Long Beach regression clean (132 buildings, terrain inactive) |
| Consolidated folder + docs | ~4 min | src/canadian-tire-motorsport-park-3d/ (37 files, 2.4 MB: data/generators/textures×15/references×6/renders×2/code×5 + INDEX); race-test-3-readme §7 Canadian sentences; track-progress entry |

**Total start-to-finish (T1–T9 resume + Make 3D): ~37 min wall.** Planning
figure for a comparable permanent resumed mid-pipeline with a Q4 classifier
trial: budget ~30–45 min; a fresh-track T1–T9 (registration from scratch)
plus Make 3D will be longer (standard-track planning basis ~0.7 h for
T1–T9 alone). Deviations worth reusing: (1) run the buildings generator raw
first when OSM tags are absent, and classify from measured footprint
geometry + photos; (2) use bounding-box centres, not polyAreaCentroid, for
position-window tests; (3) a saturation cap can be the right Q4 trial where
dry verges pass brightness/greenness (measure ribbon-vs-verge percentiles
first — Sandown remains the counterexample where sat/warm do NOT separate).

## 14. Tree pilot — Canadian Tire Motorsport Park (2026-12-24)

A pilot on Canadian Tire, approved by the user as a prototype ("try it, make
sure to have a best guess at tree height also, and make them be random scales
that make some sense; reference imagery not essential"). **Adopted and rolled
out to Oulton Park + Brands Hatch the same day (see Roll-out below)** — trees
are now a standard Make 3D stage for any track with a completed bundle +
registration.

**Design.** Ten tree archetypes, randomly applied over the areas where trees
actually appear in the satellite imagery, but deliberately *not* as densely
as reality: the flat overhead view already shows the real canopy correctly,
so the 3D trees exist for the tilted/ground-level camera, where they give
the treeline parallax and depth. In the overhead view they are completely
invisible (see Renderer).

**Generator** (`src/tools/track-pipeline/fetch-trees.js`, persistent; edit
`TRACK_ID` per track; output `src/data/<trackId>-trees.json`):

- Base imagery: z17 Esri stitch over the track bounds + 220 m margin (same
  framing as the pipeline diagnostics).
- Forest mask: greenness ≥ 17, saturation ≥ 32, brightness 8–125, satisfied
  at ≥3 of 5 samples (centre + 2 m offsets).
- Candidates on an 18 m jittered grid (seeded mulberry32 from the track-id
  hash, so runs are reproducible). Exclusions: < 7 m from the measured track
  boundary, and inside/near building footprints (bbox + 6 m).
- Candidates are shuffled (same seed) and thinned to a 2,500 cap — the
  "thinned representation" the user asked for.
- Archetypes (order/type/relative frequency must mirror `R3_TREE_ARCHS` in
  `index.html`): oak (broad, 15 m, w3), maple (broad, 17, w3), birch (broad,
  16, w2), poplar (broad, 20, w1), pine (conifer, 26, w3), spruce (conifer,
  22, w2), cedar (conifer, 20, w1), fir (conifer, 24, w2), old-oak (broad,
  13, w1), sparse (broad, 14, w1). Heights are best guesses for
  southern-Ontario mixed forest (broadleaf 12–25 m, conifer 20–35 m); each
  tree's height = baseH × uniform(0.78–1.30), plus a seeded rotation.
- Output per tree: `{x, y, h, arch, rot, seed}` in bundle metres, with a
  `meta` block (method, thresholds, archetype counts, realised height range).

**Canadian Tire run:** 7,904 candidates from 4,533 forest cells; 15 excluded
by the track boundary, 4 by buildings; 2,500 kept (cap), heights
10.2–33.8 m, file 169 KB. Pilot wall time ≈25 min including verification
(no stamp taken — approximate).

**Renderer** (`index.html`): `r3LoadTrees` (fetches the trees file alongside
buildings/trackside in `race3Generate`, 100 m grid index, cached);
`#race3TreesInput` checkbox (default checked, disabled for tracks without
data); `r3DrawTrees` called from `r3DrawBuildings` after trackside props and
before gantries. Two gates: the checkbox, and camera tilt — alpha =
clamp((blend − 0.10) / 0.30, 0, 1), so overhead (blend ~0) draws nothing and
the satellite canopy is untouched, while chase/tilt views fade trees in.
Per tree: skipped below 4 px projected height or offscreen; soft ground
shadow ellipse; trunk line (to 0.45h broadleaf / 0.28h conifer); broadleaf
canopy = 3 overlapping ellipses tinted per archetype; conifer = a cone
triangle. Painter-sorted far→near, grid-culled by the same camera radius as
props; base height follows `r3GroundH` when terrain is active, so trees sit
on hills correctly.

**Verification (live, Canadian Tire):** loads 2,500 trees, checkbox
checked/enabled; captures `canadian-trees-cam100.png` (trees read clearly on
the horizon/treeline ahead and right, with fence/hoardings/floodlight
drawing), `canadian-trees-forest60.png` (back straight — canopy colours
merge with the satellite canopy at the edges; subtle, as intended), and
`canadian-trees-overhead.png` (fade-out confirmed: no tree blobs in the flat
view). Preview fps: 6.4 with trees on vs 7.2 off (~11% relative; absolute
numbers are preview/software-render artefacts — expect a smaller share on
desktop). Backup before the change: `scratch/index-before-trees.html`.

**Folder:** copies in `src/canadian-tire-motorsport-park-3d/` (`data/…-trees.json`,
`generators/fetch-trees.js`, four `renders/canadian-trees-*.png`); manifest
updated in that folder's `INDEX.md`.

**Roll-out (2026-12-24, timed per user request).** Same generator, `TRACK_ID`
edited per track (Canadian config backed up as `fetch-trees-backup-canadian-final.js`;
UK heights use the same archetype table — oak/beech-class broadleaf and
pine/spruce-class conifer heights are comparable). No renderer change was
needed: `r3LoadTrees`/`r3DrawTrees` are track-generic and enable whenever
`src/data/<trackId>-trees.json` exists.

- **Oulton Park** — generation ~10 s (12:41:33Z start after an interrupted
  first attempt); 2,500 trees (cap; 1,186 truncated), candidates 6,864,
  forest cells 3,739, excluded 38 (track) + 15 (buildings), heights
  10.2–33.8 m. Verified live: 2,500 loaded, checkbox enabled; captures
  `oulton-trees-cam100.png`, `oulton-trees-tilt55.png`. Elapsed to verified
  ≈1.5 min.
- **Brands Hatch** — generation ~13 s (12:41:46Z); 1,633 trees (no truncation
  — less woodland), candidates 5,396, forest cells 1,729, excluded 55 + 41,
  heights 10.3–33.8 m. Verified live: 1,633 loaded, checkbox enabled;
  capture `brands-trees-cam85.png`. Elapsed to verified ≈2 min.

Folder copies added to `src/oulton-park-3d/` and `src/brands-hatch-3d/`
(data + per-track `fetch-trees.js` + renders; manifests updated). Remaining
Make 3D tracks when they are built: apply this stage unchanged — per-track
cost after the first is roughly 15 s compute + ~1–2 min verification.

## 15. GitHub-first wiring (Phase 2, 2026-12-24)

RT3 now loads track data **GitHub-first**: `r3FetchTrackJson(trackId, suffix)`
tries `https://raw.githubusercontent.com/kylekczmrk-git/perchance-batch-runner/main/data/<id>-<suffix>.json`
first, then falls back to the local `src/data/<id>-<suffix>.json`. It backs the
bundle load in `race3Generate` and all four Make 3D loaders (buildings,
terrain, trackside, trees), so headlessly generated outputs appear in the
generator with no manual file copies (local copies remain as fallback).

**Manifest:** `manifest.json` at the batch repo's root registers tracks built
headlessly beyond the static `RACE3_TRACKS` list. At RT3 init the manifest is
fetched and merged: unknown ids are appended to the track select,
`satFrame` entries populate `R3_SAT_FRAMES` (satellite underlay), and
`make3d: true` entries join `R3_TEXTURE_TRACKS` (facade textures + pitched
roofs). Seed entry: Circuit Mont-Tremblant (first GitHub-built track).

**Headless chain (same date):** `.github/workflows/run-make3d.yml` runs a
single Chromium session per track — buildings (generic classifier) → terrain
→ trees → trackside (pit side auto-derived from the generated pitgarage
strip) — looping every track with a bundle in `data/` or inputs under
`make3d-inputs/<track>/`, with a live progress summary (done/total, % bar,
elapsed, ETA) in the job Summary tab. Mont-Tremblant proof outputs: 20
buildings, terrain datum 217.7 m (26.5 m relief), 520 trackside props
(audit 0.6–16.2 m), 2,500 trees.

Backup before the wiring edits: `scratch/index-before-gh-wiring.html`.
Verified live: Mont-Tremblant generates from GitHub data (20/520/2500 +
terrain), Long Beach still loads its 132 local buildings unchanged.
