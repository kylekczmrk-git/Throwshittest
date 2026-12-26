# Race Test 3 — how the screen works

This document describes the Race Test 3 screen exactly as implemented: the
generation pipeline, every variable the simulation consumes, what each variable
means, where it is stored, and what a track bundle must contain. It is the
reference for anyone adding cars, tracks, or physics to this screen.

Companion documents: `src/README.md` (tracks database programme method),
`src/track-progress.md` (per-track status), `src/needed-car-data.md` (car-data
audit and derivation decisions).

---

## 1. Where the code lives

| Piece | Location |
|---|---|
| Screen HTML | the `race3ViewEl` section in `index.html` |
| Screen JS (source of truth) | RT3 section of `index.html` between the `Race Test 2` and `Info pop-out` markers (the old `scratch/race3-module.js` splice workflow is retired — edit `index.html` directly) |
| Car catalogue | `DEALER_VEHICLES` in `index.html`: 101 manufacturers, 2,285 cars |
| Owned cars | `GARAGE_CARS` in `index.html` (line ~3670) + `localStorage` (`garage.purchasedCars.v1`) |
| Physics ingredients | `src/car-physics-data.js` (`CAR_PHYSICS_DATA`, keyed by `ref`, all 2,285 current dealer cars — completion pass + incomplete-car removal 2026-12-20, see `src/needed-car-data.md`) |
| Tuning definitions/effects | `TUNING_UPGRADES` / `TUNING_EFFECTS` in `index.html` (~line 4000/4050); fitted state in memory (`tuningFittedByRef`) |
| Derived-variable formulas | `index.html` lines ~4163–4240 (`ALAT_FORMULA` … `simVehicleFor`) |
| Track bundles | `src/data/<id>-simulation.json` |
| Track list for this screen | `RACE3_TRACKS` in `index.html` (44 entries) |
| Car rendering | 2D rectangles in code, plus procedural 3D models for the two defaults (NSX-R '05 ref 2395 / FTO GR '94 ref 1093) — see §7 "3D car models". AI-generated sprites previously in `src/cars/` were removed 2026-12-20 at user instruction ("terrible, but worth a go") — do not re-add without direction |

Race Test 3 is a **self-contained experiment**: it does not read the stored
per-car traces or NSX parameters inside the bundles (those belong to the
original Race Test / Extended replay), and Race Test 2 is a separate, frozen
reference implementation that shares only the bundle files.

## 2. Generation pipeline (what happens on Start/Restart)

`startRace3()` → `race3Generate()`:

1. **Load bundle** (cached per session in `race3BundleCache`):
   `fetch("src/data/<id>-simulation.json")`.
2. **Build the grid**: for each slot, take the selected garage car
   (`race3GridRefs`, populated from `GARAGE_CARS` entries whose name does not
   start with `#` — 50 cars) and call `simVehicleFor(car)` to derive its six
   simulation variables (Section 4). Slot defaults are the first N selectable
   cars in garage order.
3. **Per-car racing line** (`race3ComputeLineY`, Section 5) within that car's
   own width bounds; cached per session by `trackId|widthM`.
4. **Per-car speed profile** (`race3LineSpeed`, Section 5) on its own line.
5. **Offline lane profiles** (Section 5.3), cached by
   `trackId|widthM|round(aLat*2)|round(vTop)|round(gearTopKmh)|gearCurve.kind`.
6. **Simulate** (`race3Simulate`, Section 6) with a fresh `makeSeed()`:
   stepped at `dt = 0.05 s`, recorded every 2 steps (10 Hz), until every car
   has covered 4 laps (`R3_LAPS = 4`, tracked in centreline-index units where
   1 index ≈ 1 m) or 2400 s elapse.
7. **Playback**: the recorded history (`D.hist`: per car `S, Y, V, Lat,
   Brake` arrays + a frame `mode`) is scrubbed/played by the render loop.
   Two separate stage widgets overlay the stage (no panel background):
   the rev-counter dial (bottom-right by default; filled dial face,
   tapered needle, gear digit inside the dial with pedal
   lights either side of the speed number — brake left, accelerator right)
   and the derived steering wheel (left of the dial by default when
   enabled). Each is toggled by its own checkbox in the controls
   (Rev gauge — on by default; Steering wheel — off by default) and each
   can be dragged anywhere within the stage (pointer drag, clamped to
   the stage bounds; positions session-only). The dial's
   needle = rpm fraction within the camera car's current gear
   (`u = v / gear top`; ticks rest inside the dial face, no
   track/red arcs), tick labels are the simulated redline
   scale in rpm ÷100 (7400 → "74"; 1000 rpm steps, 2000 above
   6500, redline labelled last; rebuilt on focus change; EVs keep % labels),
   small digital gear number below the hub with the current speed
   (km/h, number only) underneath it, flanked by the pedal lights.
   `carParams`
   therefore also carries each car's `gearCurve` and `redline`.
   A derived steering wheel (display-only, toggleable, off by default):
   road-wheel angle from recorded path curvature (`κ = latG·g/v²`,
   `δ = atan(L·κ)`) plus a per-layout understeer term, wheel ×15;
   wheelbase estimated from length × layout factor (no wheelbase field
   in the physics data). Full bicycle-model steering is deferred in
   IDEAS §13.
   Nothing about the race is stored; Restart regenerates with a new seed
   (lines/profiles are cached and reused).

Grid start: car *i* starts at `s = −10·i` index units (≈10 m behind the
previous car), `y` = its line offset there, `v = vy = 0`. Each car also gets a
skilled factor `skill = 1 + (rng() − 0.5)·0.001` (±0.05 %, from the seeded
RNG) applied to its target speeds.

## 3. Screen inventory

- **Canvas** `#race3CanvasEl` (magnifier follow-cam) + minimap `#race3MiniEl`
  (whole lap), HUD (time, Car 1/2 speed km/h, Car 1/2 lateral g, gap,
  progress %), zoom +/−, fullscreen ⛶ (Fullscreen API with CSS fallback),
  start overlay (`▶ Start Race`, shown paused at t=0 after generation).
- **Controls**: Cars count (2–6; locked only while the race is *playing*),
  per-slot car dropdowns + paint colour inputs, Track dropdown, Play/Pause,
  Restart (fresh seed), Speed selector, Follow dropdown, scrubber.
- **Toggles**: `Lines: Off/On` master button (default Off) gating three
  checkboxes — Planned line ahead, Driven trails, Width bounds — plus
  Satellite imagery (default on) and **Car outline boxes** (default on;
  unchecking removes the white outline stroke from every car).
- **Legend + note**: per-car paint swatches ("paint & lines"), width-bounds
  swatch, and a generated results paragraph (seed, solo laps with
  brake/power/top-speed per car, passes, blocks, aborts by reason, minimum
  gap, attribution).
- **Interaction**: clicking a car selects it (camera follows it, floating
  label shows speed · lat g); clicking empty canvas clears back to the
  Follow dropdown. Paint colour inputs update body tint and planned/driven
  line colours live, with no regeneration.

## 4. Car variables: what the simulation needs and where they come from

### 4.1 The direct simulation inputs

`race3Simulate` receives, per car, a `veh` object built by `simVehicleFor()`
in `index.html`. These are the **only** car variables the simulation consumes:

| Variable | Meaning | Units | Used for |
|---|---|---|---|
| `aLat` | Lateral grip limit (steady cornering) | m/s² | Speed profile `sqrt(aLat·R)`; latUtil; blocking speed cap |
| `brakeA` | Maximum braking deceleration | m/s² | Braking limits in profiles and controller |
| `powerEff` | Effective power-to-weight forcing | m/s² (at 1 m/s basis: `0.9·hp·745.7/kg`) | Geared acceleration `powerEff·curveP(v)/v − dragC·v² − 0.2`, capped by `tractionCap` (see gearing below) |
| `tractionCap` | Maximum acceleration the tyres/drivetrain can transmit | m/s² | Acceleration cap in profiles and controller |
| `vTop` | Top speed | m/s | Speed caps everywhere |
| `dragC` | Aerodynamic drag coefficient (per unit mass) | 1/m factor in `dragC·v²` | Acceleration fall-off at speed |
| `widthM` | Car width | m | Racing-line bounds, separation distances, car draw size |
| `lengthM` | Car length | m | Longitudinal thresholds, car draw size |
| `gearCurve` | Gear ladder (top speeds) + normalised engine curve | — | Geared (sawtooth) acceleration; built in `simVehicleFor` from the car + final-drive state |

### 4.2 How each is derived (`simVehicleFor`, never stored per car)

All six are **computed on demand** from the car's stored ingredients plus its
fitted tuning, so a tuning change or formula change applies everywhere
immediately:

- **Tuned figures** come from `tunedStatsFor(car)`: tuned `hp`, tuned `kg`,
  `ehRaw` (tuned handling points), `driveFactor`, `brakeCeiling`,
  `tyreGripFactor`, `deltaCd`. Power/weight gains come from
  `TUNING_UPGRADES` via `upgradePowerGain()`/`upgradeWeightChange()`
  (in `index.html`); the effects below come from `TUNING_EFFECTS`.
- **`aLat = clamp(4.5 + 0.16·EH, 6, 20) × tyreGripFactor`**, where
  `EH = bh + weightModifier(tunedKg) + ehBonus` and
  `weightModifier(kg) = clamp((1200−kg)/40, −12, +10)`, minus a further 6 if
  `kg > 2000`. The 4.5/0.16 line is the deliberate A1 endpoints choice
  (NSX anchor EH 56.375 → 13.52 m/s²; EH 75 → 16.5). Tyres do **not** add EH;
  they multiply (Sports ×1.03, Hard ×1.06, Medium ×1.10, Soft ×1.14).
- **`brakeA = min(ceiling, 0.92 × aLat)`**; ceiling = 11.5 stock, **12.88**
  with the Racing Brake Kit (kit raises the ceiling only — on low-grip tyres
  brakes simply lock, so no multiplier).
- **`tractionCap = aLat × driveShare × driveFactor`**; driveShare: AWD/4WD
  1.0, RWD 0.85, FWD 0.70 (unknown → 0.85). `driveFactor` is the product of
  fitted drivetrain parts (clutch ×1.005, flywheel ×1.007, driveshaft
  ×1.003, transmission ×1.010; max ×1.025). Deliberately not displayed in
  the Garage.
- **`powerEff = 0.90 × tunedHp × 745.7 / tunedKg`** (flat 0.90 drivetrain
  efficiency for all layouts).
- **`vTop`**: stock top speed in km/h is the documented `vTopKmh` if present,
  otherwise the fallback `250 × (hpPerTonne/200)^0.28`. Tuned:
  `vTopStock × (pTuned/pStock)^0.28`, then the §7 three-limit gearing model
  (2026-12-21): gear ceiling = tuned vTop × final-drive multiplier (only with
  Mechanical LSD fitted; stored per car as `{stock, modified}`, resettable),
  power/drag ceiling = `max(powerLimitedTopKmh(powerEff, dragC), tuned vTop)`
  (guard preserves stock tops exactly), `vTop = min(gear, power)` in km/h,
  converted to m/s. The gear ceiling also anchors the gear ladder (below).
  Not displayed in the Garage (planned for a future dyno page).
- **Gearing (sawtooth accel, §7)**: `buildGearCurve(car, gearTopMs)` builds a
  geometric ladder of gear-top speeds (count/spread by year heuristic — no
  gear-count/redline data is shipped, absolute rpm cancels) and a normalised
  engine curve by aspiration/engine type (NA/turbo/supercharged/diesel/rotary;
  EV = single-speed flat). The curve is pull-mean normalised (average power
  over a shift-to-shift pull = 1, × global `GEAR_POWER_CAL = 1.02` from
  2026-12-21 anchor calibration: NSX-R/R34/FTO geared solo laps within
  −0.2…0.0% of pre-gearing anchors on 4 tracks). Accel in `race3LineSpeed`
  and the controller is the shared `gearedAccelFor(v, veh)`; Race Test 2
  keeps its frozen ideal-CVT formula. Measured FD lap effect on current
  short tracks is small (≤0.1–0.3%): profile max speeds (NSX 213–223 km/h)
  rarely reach the gear ceiling, so FD mainly moves top-speed/gear-top
  readouts and low-speed accel bands. `gearCurvePower` floors the rpm
  fraction at 0.15 (clutch-slip launch): power ∝ u made accel exactly 0 at
  standstill, so the grid leader — the only car with no tow/commit bonus —
  stayed stationary for ~3s while followers crept around it at the tow
  bonus; the floor only affects 1st gear below ~2.4 m/s, and solo laps are
  unchanged (NSX-R Oulton 95.0405 s before and after).
- **Per-gear multipliers (§7 later tier, 2026-12-21):** with the Fully
  Customisable Transmission fitted, each gear's top speed scales by a stored
  per-car multiplier (0.80–1.20, clamped to keep tops strictly ordered);
  FD and per-gear multipliers compose, and the top-gear multiplier also
  scales the gear ceiling. Stored in-memory per ref pending §1 saves.
- **`dragC = 0.5 × 1.225 × (Cd + deltaCd) × (widthM × heightM × 0.85) / tunedKg`**,
  where `deltaCd` accumulates fitted aero (Front Aero +0.01, Rear Wing +0.02).

Tuning effects that feed the above (`TUNING_EFFECTS`): suspension
`ehBonus` (Sports +1.5, Custom +3.0), LSD +1.0 EH, Roll Cage +2.0 EH/+20 kg,
Front Aero (+0.7 EH, ΔCd 0.01), Rear Wing (+1.2 EH, ΔCd 0.02), Racing Brake
Kit (ceiling 12.88; its `brakeGain` affects PP only), tyres (grip factors
above, no EH change).

### 4.3 Stored ingredients and where they live

| Ingredient | Meaning | Stored where | Fallback in `simVehicleFor` |
|---|---|---|---|
| `ref` | Unique car id joining all records | everywhere | — (identity) |
| `name`, `manufacturer` | Display name/make | Dealer + garage snapshot | — |
| `hp`, `kg`, `bh` (base handling), `pp` | Stock power, weight, handling points, performance points | Dealer entry; copied to garage snapshot at purchase | — (required) |
| `driveType` (`RWD/FWD/AWD/4WD…`) | Driven layout | Dealer (`drive`) → garage (`driveType`) | `RWD` |
| `widthM`, `lengthM`, `heightM` | Body dimensions (m) | Snapshot on garage car; source `CAR_PHYSICS_DATA[ref]` | 1.81 / 4.54 / 1.24 |
| `cd` | Drag coefficient (dimensionless) | Snapshot; source `CAR_PHYSICS_DATA[ref]` | 0.33 |
| `vTopKmh` | Documented stock top speed | Snapshot; source `CAR_PHYSICS_DATA[ref]` | formula from hp/tonne |
| `cdSource`, `vTopTier` | Internal audit provenance (documented / AC-estimated / era×body-derived; vTop: documented-exact/base/related/formula-fallback) | Snapshot + data file | **never displayed in any UI** |
| fitted upgrade ids | Which tuning parts are fitted | In-memory `tuningFittedByRef[ref]` (Set) — **not persisted** | stock car |
| purchased upgrade ids | Owned tuning parts | In-memory `tuningPurchasedByRef[ref]` — **not persisted** | none |

`CAR_PHYSICS_DATA` covers the full current roster of 2,285 cars (batches 1–18
plus the 2026-12-20 completion pass for the remaining variants, followed by
removal of 34 incomplete-dataset cars the same day, then a per-variant vmax
re-check the same day — 561 top-speed values corrected from Auto-data variant
pages, then an evening cross-check (448 fields corrected against independent
sources), then a deferred cluster review the same day (1,002 further fields
applied; vTop tiers now: documented-exact 709, documented-base 1,030,
formula-fallback 512, llm-decider 33 (AI-assisted decisions, internal only),
documented-related 1; method and counts in `src/needed-car-data.md`). Every remaining entry is complete (width/length/
height, Cd, vTop all present); the fallbacks in the table below remain as
defensive defaults only. Garage persistence: the whole `GARAGE_CARS`
array is saved to `localStorage` on purchase and reloaded at startup, with a
fill-only-missing backfill of physics fields from `CAR_PHYSICS_DATA` by ref.

## 5. Track variables: what the simulation needs and where they come from

### 5.1 Bundle fields Race Test 3 actually reads

Only two fields of `src/data/<id>-simulation.json` are consumed:

| Field | Meaning | Requirements |
|---|---|---|
| `centreline.sigma5Centreline` | Array of `{x, y}` points in local metres, ~1 m spacing (Oulton: 4,305 points) | Closed loop (last point connects back to first — all indexing wraps); ordered in the **true racing direction**; `s = 0` at the start/finish line abreast the pit lane; smoothed (σ5) and verified on the asphalt in satellite imagery |
| `section6.widthProfileClampedM` | Measured track width (m) at each centreline index, clamped to **[11, 18] m** | Same length as the centreline; measured from satellite imagery, interpolated where imagery was obscured (disclosed in `meta.dataCollectionNote`) |

Everything else in the bundle (`meta`, other centreline arrays, radius
profile, sectors, stored NSX laps/params, standing start, `quickUse`) is
used by other screens or documentation, **not** by Race Test 3. In
particular Race Test 3 does **not** use the bundle's stored racing line or
its NSX vehicle parameters — it computes its own line per selected car.

The 44 tracks offered are `RACE3_TRACKS` in `index.html`.
Silverstone is excluded (its bundle predates the `section6` format). Car
bounds on track are derived per car from the width profile:
`bound = max(0, W/2 − carWidth/2 − 0.5)` metres each side of the centreline.

### 5.2 How the bundle is produced (T1–T9 standard)

Full method in `src/README.md`; status per track in `src/track-progress.md`.
In short: **T1–T3** closed centreline from OSM raceway ways in the correct
racing direction (verified against pit-lane oneway evidence and named
raceway ways projected onto the cycle — net turn must be ±360° with the
correct sign); **T4** satellite registration (σ5 centreline verified on
asphalt in Esri imagery); **T5–T6** measured widths (standard classifier:
asphalt = greenness ≤13 and 30 ≤ brightness ≤ 150; headline = straight
median; profile clamped [11, 18] m); **T7–T8** derived geometry and stored
NSX-R reference laps (other screens); **T9** reload verification (turn sign
and total, s=0 location, no leftover template tokens). **T10** (Extended
replay) is a separate later phase. Blocked tracks (drag-strip layouts at T1;
width measurement failures at T5) are logged in `track-progress.md` and
offer **no** simulated racing anywhere. Boundary polylines are deliberately
never generated — bounds here are computed from the width profile at runtime.

**To offer a new track in Race Test 3:** complete T1–T9, then add
`["<id>", "<label>"]` to `RACE3_TRACKS` in `index.html`. Optionally add a satellite frame (below).

### 5.3 Derived track quantities (computed at generation, never stored)

- **Racing line** (`race3ComputeLineY`, per car width): minimum-curvature
  optimisation at 5 m steps. Cost over a ±80 m window: Σκ² (Menger curvature
  of the offset points, ±20 m triplets) + 0.0001·(second difference of y)².
  Cosine bumps (±35 m) at decreasing deltas [2.5 … 0.075] × 4 sweeps are
  accepted only if they lower the cost; then one σ1 smoothing pass, clamp to
  bounds, and a slope cap of 2 m per 5 m step; finally interpolated to 1 m.
- **Speed profile** (`race3LineSpeed`, per car): Gaussian σ20 m heading
  smoothing; curvature over a ±30 m half-base; target speed
  `min(sqrt(aLat·min(R, 10⁹)), vTop)`; ±10 m min-filter; then 5 repetitions
  of backward braking limits (`sqrt(v² + 2·brakeA·seg)`) and forward
  acceleration limits (`sqrt(v² + 2·accel·seg)`, capped at `vTop`), where
  `accel(v) = gearedAccelFor(v, veh)` — the geared sawtooth model above
  (falls back to the ideal-CVT form when a veh has no `gearCurve`).
  Its integral gives the car's solo lap time.
- **Offline lane profiles**: steady profiles for lanes offset
  `[−3, −1.8, −0.9, 0, +0.9, +1.8, +3] m` from the car's line (clamped to
  bounds), expressed as speed ratios vs the on-line profile, smoothed
  (σ12 m) and clamped to **[0.6, 1.0]**. A car physically on an offset lane
  is held to that lane's speed — this is what makes defending offline slow.

## 6. The race controller (stepped at 20 Hz, recorded at 10 Hz)

Point-mass cars in track coordinates `(s, y)` — no load transfer, no
speed-dependent downforce. Each step, every car decides longitudinal
`effV` (target speed) and lateral `yTarget`, then integrates:

- **Longitudinal**: accelerate toward `effV` at `accelFor(v)` (+1.3 m/s²
  tow bonus when slipstreaming); brake at `brakeA` when above it.
- **Follow (default)**: target speed is its line profile × skill, capped by
  cars ahead, `vTop`, and `vLine·skill + 6`. Lateral target is a
  **lookahead point** on its line, `laM = clamp(4 + 0.6·v, 6, 42)` m ahead,
  pursued with pure-pursuit gain `(yTarget − y)·v/laM`. The lateral speed
  cap scales with the line's demanded lateral speed
  (`|slope|·v` at the lookahead point, ×1.35 + 0.8, clamped 3.5–9.5 m/s;
  lateral accel cap 6–11 m/s²) — a fixed low cap could not achieve the
  outside→apex crossing at racing speeds and left cars running wide.
- **Offset/passing**: with a car ahead within 45 m, the attacker locks a
  passing side (from the sign of average curvature ahead, locked per
  approach) and targets `lineY ± (avgWidth + 0.35)` m. *Commit* (boost to
  `target.v + 1.8` while within −(L+4)…50 m) starts when 8–40 m behind on a
  straight (|κ ahead| < 0.008) and clears when passed by >L+2 (25 s
  cooldown) or dropped >60 m. Lateral caps here are gentler (2.2 m/s,
  3.0 m/s²). Tow applies when 0.5–38 m behind with lateral separation <3.6 m.
- **Defensive blocking**: a non-committed defender with a committed attacker
  30 m behind on a straight (|κ ahead| < 0.008, lateral grip utilisation
  < 0.6) covers the attacker's lane **once per attack** (goal = attacker
  offset from line clamped ±1.6 m, held; 18 s per-attacker cooldown). Block
  lateral speed is grip-scaled (≤1.3 m/s, accel 1.8 m/s²) and its speed is
  capped so cornering demand + 1.8 m/s² reserve stays within 95 % of aLat.
  **The block is abandoned at turn-in** — when the braking zone is within
  150 m ahead (`vLine` ahead < 0.8 × current) — and the defender resumes
  following its line; holding a block into the bend left defenders running
  wide on the outside through the apex.
- **Attack aborts** (committed attacker, >0.5 s in, not yet past): *covered*
  (defender within 1.0 m of intended lane, closing <0.8 m/s, sustained 1 s),
  *stalled* (>4.5 s, closing <0.6), *alongside-stall* (>4 s, closing <0.4),
  *corner* (braking zone <60 m ahead while >10 m behind), *legs*
  (`defender.v + 1.8` unattainable). On abort the attacker drops back
  (freeze lateral if alongside, else tuck in behind the defender) with a
  12 s re-commit cooldown.
- **Offline cap**: if the car is more than 0.05 m off its line, `effV` is
  hard-capped at its current lane's profile speed (Section 5.3).
- **Separation safety nets**: a lateral guard while alongside (centre
  separation ≥ pairwise average width + 0.22 m) plus an 8-pass post-step
  overlap resolver, both syncing the `vy` state to applied corrections.
  Pairwise thresholds use average width/length of the two cars involved;
  passing offset = avgWidth + 0.35 m clamped to the attacker's bounds.
  Passes are counted on pairwise order sign changes; minimum bodywork gap
  is tracked from rectangle gaps.

## 7. Rendering

> Per-track 3D construction (buildings/textures/terrain/trackside data generation,
> boundary rule, and how to replicate on a new track): see `src/make-3d-readme.md`.
> This section is the runtime/rendering summary.

- **Camera**: centred on the followed/selected car each frame; heading from
  a look-ahead point (`clamp(1.8·v, 25, 150)` m, ≤32 % of view height);
  view width `clamp(80 + 1.5·v, 100, 230) / zoom` metres (`zoom` 60–220 % via
  +/− buttons). Tap a car to follow it; tap elsewhere to clear.
- **Cars**: drawn topmost-first (car 1 last) as a rounded rectangle in the
  car's paint colour (stretched to the car's true `lengthM × widthM` box)
  with a windscreen block. The white outline stroke is gated by the **Car outline
  boxes** checkbox. Rear brake lamps are overlaid in code (bright + glow
  when braking, dim otherwise). Paint comes from the per-slot colour inputs
  (`race3SlotPaints`, session-only); **planned and driven line colours
  follow the paint**. Default paints are the slot palette colours.
- **Sprites**: none. The AI-generated sprite system (PNGs in `src/cars/`,
  loader/tinter in the Race Test 3 module) was removed 2026-12-20 at user
  instruction after review ("terrible, but worth a go"). All cars render as
  code-drawn rectangles (see Cars above); there is no sprite fallback path
  any more because there are no sprites.
- **Lines/bounds/trails** (master toggle + per-layer checkboxes): planned
  line ahead per car (paint colour), driven trails from history (paint),
  width bounds in red (narrowest car's bounds). HUD lat g is `v²κ/9.81`
  from the *line* curvature at the car's index.
- **Satellite underlay** (default on): Esri World Imagery tiles fetched
  at runtime under the vector ribbon, using per-track frames
  `R3_SAT_FRAMES[trackId] = {lat0, lon0, kx, ky}` in the module (from StageB
  registrations); tiles are cached per session. Without a frame entry the
  vector rendering shows alone. Resolution (2026-12-24): the perspective warp
  stitch now tries **z19 first** (Esri serves finer source detail at LOD 19 in
  many areas — 0.3 m Vantor in select metros, fine community aerial elsewhere;
  measured 2-3x the strong-edge density of upscaled z18 at Long Beach/Oulton)
  within canvas/memory limits (<=8192 px/axis, <=42 Mpx, skipped on
  mobile/low-memory), falling back down a z19 -> z18 -> z17 ladder on any
  failure; the warp itself renders at up to 1024 px wide (was 640). The
  overhead tile painter picks its zoom from the current screen scale
  (~2 tile px per screen px, z14-z19) instead of fixed z18, so zooming in
  switches to finer tiles rather than upscaling. No better free global
  CORS-usable source exists: USGS National Map imagery is mostly 1 m NAIP
  (US only), and Google/Bing aerial tiles need API keys / restrict
  hotlinking and canvas pixel reads. Warp look (2026-12-24): the stitch carries
  a mip chain (2x2 box downsamples) and the warp picks a level per row from its
  texel footprint (distant ground is area-averaged instead of point-sampled:
  cleaner horizon, less sparkle/shimmer); samples clamp to the stitch edge
  instead of leaving transparent holes (which showed the flat green base fill
  as a hard horizon line), with a distance haze toward the sky horizon colour
  beyond ~1.1 km; a mild saturation/contrast grade in the sampler plus a
  screen-space unsharp pass counter the washed-out double-bilinear look.
  Warp resolution is adaptive (race3SatWarpScale, starts 0.55 on mobile UAs):
  each frame's warp time nudges it down (floor 0.34) or up (cap 1.0 = 1024 px),
  and the unsharp pass auto-skips if the last warp took >=20 ms.

- **3D buildings (option 2 prototype, Long Beach + Oulton Park)**: ticking **3D buildings** tilts the ground plane 35 degrees (oblique projection in r3ToScreen; satellite tiles are affine-drawn so they foreshorten along) and extrudes OSM building footprints stored in src/data/<id>-buildings.json ({poly, h, kind} in bundle-local metres, heights from OSM height/building:levels tags, else per-kind estimates; generator src/tools/track-pipeline/fetch-buildings.js). Faces are flat-shaded with facade bands/seams and a roof seam grid, painter-sorted far-to-near; cars always draw on top. The loader is source-abstracted (R3_BUILDING_SOURCES): option 3 (Cesium OSM Buildings / photoreal 3D Tiles) can later replace the 2.5D painter with a Cesium scene fed by the same {poly, h, kind} shape or its ion tileset. Prototype limits: no shadows, grandstands/tents absent from OSM building data. Oulton Park data (2026-12-24): 26 buildings within 260 m (pit complex + rural), all heights estimated (no OSM height tags), minimum boundary clearance 10.2 m (no clipping needed). RT3's default track is Oulton Park again; Long Beach buildings data remains for track selection. Brands Hatch data added 2026-12-24 (84 buildings; Make 3D application timed at ~7 min — see src/make-3d-readme.md §12): OSM kinds/heights mostly preserved (pitgarage x3 incl. the 222 m pit-garage strip, paddock x1 race-control/pit building h13.9, grandstand x5 flat blue-grey, hotel/industrial flat), untagged houses/barns textured with pitched roofs; independent boundary audit min 8.4 m. Canadian Tire Motorsport Park data added 2026-12-24 (20 buildings — pitgarage x1 147 m strip, paddock x2 behind the pit lane, barn x1, house x16; all OSM buildings untagged so classified by shape/position from 2002 Grand Prix of Mosport photos; audit min 4.8 m; Make 3D timed ~31 min — see make-3d §13).
- **Oulton facade textures + pitched roofs (2026-12-24, Oulton; Brands Hatch added same day reusing the archetype textures, photo-checked — see make-3d §12; Canadian Tire added same day, untagged "yes" buildings classified by shape/position — see make-3d §13; Long Beach unchanged)**: reference photos found on Wikimedia Commons (race-control/pit building: white cladding, dark glass bands, brick base; pit straight + 2003 aerial: pale long pit garages, grey flat roofs with skylights; Cheshire brick cottage: steep slate pitched roof) plus Esri z19 tiles over the paddock/pit-garage/house footprints. Oulton buildings were reclassified by footprint shape/position (`shapeClassify` in fetch-buildings.js, applied offline to the shipped JSON, meta.texturePass): pitgarage x5 (long low sheds, h 4.4m — incl. the 144m pit-garage strip, was 7m), paddock x4 (area>=550m2 circuit blocks, h7), house x12 (h5m eaves), barn x5 (village/farm, h5.6m eaves). Footprints unchanged (boundary audit still min 10.2m). Renderer (r3BldgTex): each archetype gets a canvas-painted facade tile (pitgarage: cladding + roller doors; paddock: white cladding, brick base, glass band, window row; house: brick courses, white windows, door; barn: vertical boards, big door) affine-mapped onto each wall (u along wall, v up wall, both in metres; sun shade reapplied as a translucent overlay), drawn only when the building is >46px on screen. House/barn rectangular footprints get a pitched slate roof prism (oriented-rect fit, ridge along the long axis, sun-shaded slopes, brick gables); irregular footprints fall back to the flat roof. Verified with isolated close-up harness renders per archetype (scratch/shots/bldgtex-harness-*) and LB regression (flat facades unchanged).
- **Oulton trackside props within 20 m (2026-12-24, Oulton only)**: items near the track that weren't modelled — tyre barrier walls at tight-corner apexes (red plastic barrier at Island Bend), Armco guardrail (corner outsides, Clay Hill inside, pit-straight east), debris fencing above the pit-straight Armco + spectator fence at Clay Hill, advertising hoardings (pit straight both sides, Clay Hill infield), red/white chequered marker boards on corner approaches, apex cones, marshal posts, pit-straight floodlight poles, and the Clay Hill overhead gantry (posts + banner beam, drawn by r3DrawGantries). 490 props in src/data/oulton-park-trackside.json (generator src/tools/track-pipeline/fetch-trackside.js; placements derived from bundle curvature clusters + Wikimedia Commons corner photos — OSM has almost no trackside furniture mapped within the band). Every footprint audited 0.6–16.2 m outside the measured boundary (≤20 m band; trees/vehicles excluded per user). Each kind gets a canvas facade texture in r3BldgTex (tyre treads, Armco rails/posts, alpha diamond-mesh fence, sponsor-block hoardings, checker marker boards…); drawn via the shared r3DrawProps painter tied to the 3D-buildings toggle. Long Beach has no trackside file and is unchanged. Brands Hatch (2026-12-24): 504 props from the same generator adapted (inside Armco at Paddock Hill, Brabham Straight debris fencing both sides + outside hoardings, Clark Curve infield boards; no gantry — none in photo evidence), audit 0.6–16.2 m. Canadian Tire (2026-12-24): 468 props (Armco 299, fence 64, tyre_stack 40, pit-wall hoardings 37, marker_board 16, cone/marshal_post 4 each, floodlight 4; pit-straight spectator-side Armco+fence, garage-side hoardings — garages on +n by building-side check; no gantry), audit 0.6–16.3 m.
- **GitHub-first data wiring (2026-12-24)**: RT3 loads bundle/buildings/terrain/trackside/trees via `r3FetchTrackJson` — GitHub batch repo `data/<id>-<kind>.json` (raw.githubusercontent) first, local `src/data/` fallback. `manifest.json` (batch repo root) registers headless-built tracks beyond the static list and supplies `satFrame` (satellite underlay) + `make3d` (texture set) per track. Mont-Tremblant is the first manifest track. See `src/make-3d-readme.md` §15.
- **Trees (2026-12-24; pilot Canadian Tire, rolled out same day to Oulton Park + Brands Hatch)**: low-poly trees drawn in the renderer from `src/data/<trackId>-trees.json` (generator `src/tools/track-pipeline/fetch-trees.js`, `TRACK_ID` edited per track; Canadian 2,500 capped, Oulton 2,500 capped, Brands 1,633 uncapped). Placements come from the satellite itself — a z17 canopy mask (greenness ≥17, saturation ≥32, brightness 8–125) sampled on an 18 m jittered grid, kept ≥7 m clear of the measured track boundary and out of building footprints (+6 m), then thinned to a 2,500 cap by seeded shuffle: deliberately sparser than reality (the satellite already shows the real canopy from above; the 3D trees exist to give the ground-level/tilted camera something to read against at the treeline). Ten archetypes (`r3DrawTrees`/`R3_TREE_ARCHS`, mirrored in the generator) with best-guess southern-Ontario heights — broadleaf: oak 15 m, maple 17, birch 16, poplar 20, old-oak 13, sparse 14; conifer: pine 26, fir 24, spruce 22, cedar 20 — each tree scaled ×0.78–1.30 (realised 10.2–33.8 m) with a seeded rotation. Rendering is gated by the Trees checkbox (`#race3TreesInput`, default on when data exists) and by camera tilt: alpha ramps with blend 0.10→0.40, so in the flat overhead view (blend 0) no tree blobs draw at all and the satellite canopy shows untouched. Trunks, a soft ground shadow and per-archetype canopy colour are drawn; base height follows the terrain surface when terrain is active. Preview fps cost ≈11% relative (6.4 vs 7.2 fps trees on/off — preview/software-render numbers, expect a smaller share on desktop GPUs). Backup: `scratch/index-before-trees.html`; captures in `scratch/shots/canadian-trees-*.png`.
- **Building/track boundary rule (2026-12-24)**: no footprint may overlap the measured track boundary (centreline ± widthProfileClampedM/2). The generator keeps every footprint at least 2 m clear of the boundary; a footprint that crosses it is clipped back to a 4 m buffer along the ribbon (polygon-clipping difference vs buffered ribbon chunks) and every resulting piece is re-checked (pieces that still fail, or all pieces if clipping is unavailable, are dropped). Long Beach: 4 footprints crossed the boundary (clearances -3.8 to -7.7 m; convention centre, two parking structures, annex) and became 6 pieces (130 -> 132 records); independent audit of the shipped file: minimum clearance 2.1 m, zero below 2 m. r3LoadBuildings re-checks the same 2 m rule at runtime against the loaded bundle (R3_BUILDING_TRACK_MARGIN) and skips any offender, so foreign/future building data cannot draw over the track either.
- **3D car models (defaults only, 2026-12-24)**: ticking **3D car models** (checked by default, #race3CarModelsInput) replaces the default cars — Honda NSX-R '05 (ref 2395, and its ref 239501 clone) and Mitsubishi FTO GR '94 (ref 1093) — with small procedural Three.js models (r3BuildCarModel in index.html; R3_MODEL_KINDS maps refs to "nsx"/"fto") rendered on a WebGL overlay canvas through the exact unified-camera projection, so they sit on the ribbon at true scale/heading. NSX: NA2 fixed twin-projector lamps (2002+ facelift — no pop-ups), hood vent channel, big central intake + brake ducts, side intake, black carbon roof/mirrors and GT rear wing. FTO: smoked oval twin lamps + oval fogs, wide mesh grille, body-coloured mirrors and low integrated hatch spoiler, twin exhaust tips. Both: painted (FTO) / carbon-black (NSX-R) roof panel, spinning wheels with front steering into corners, brake-light tail bar, exhausts, real sun shadows (r3RenderCarModels) plus a screen-space contact shadow under each car (drawn in the 2D pass; added 2026-12-24 after the models read as floating at high camera tilt, when the WebGL sun shadow separates from the tyres). Models appear only at camera blend >= 0.02 (the 2D rectangle is suppressed only while a model is active); overhead view and all non-default cars keep the 2D rectangles, and unticking restores them at any blend. Models are built in code (no external files): usable downloadable files were not retrievable — the good Sketchfab NSX-R (Lexyc16, CC-BY) is login/proprietary-stream gated (401/streamed blob only) and the Sketchfab FTO is 697k faces with no preview; Poly Pizza and GitHub have no NSX/FTO models. Three.js loads lazily from esm.sh (r3InitCarModels) on first race generation; failure leaves the toggle disabled and rectangles in place.
- **3D car models +3 random cars (2026-12-26)**: three cars picked at random from the full roster (2,283 with dims, excluding the existing modelled refs) and modelled from photographic references (Wikimedia Commons/Wikipedia, 4 photos each): BMW 120i '04 (ref 1928, E87 pre-facelift 5-door hatch — twin kidneys, swept lamps, hatch glass; wb 2660 mm), Nissan R92CP '92 (ref 2060, Group C — flat nose with corner lamp pods, teardrop canopy flowing into a dorsal spine, full-width rear wing; wb 2800 mm), Nissan Serena '05 (ref 2918, C25 one-box van — short hood, steep screen/tailgate, sliding-door track, window visors, tall tail lamps; wb 2860 mm). New builder `r3BuildLoftCarModel`/`R3_LOFT_SPECS` lofts the body from cross-section stations (tapering nose/tail, crowned top) instead of the NSX/FTO flat extrusion, with spoked wheels (dark barrel); R3_MODEL_KINDS now also maps 1928/2060/2918. Dims use the game roster L/W (Serena L4.38/W1.695 game values) with real wheelbases. As with NSX/FTO they appear only for owned Garage cars in RT3 slots (buy via Dealer first) at camera blend >= 0.02, painted with the slot paint. Verified with isolated front/rear/side harness renders and a live 4-car RT3 race (BMW/R92CP/Serena/NSX all instanced and rendering); NSX/FTO paths unchanged (49/36 meshes). Backup: scratch/index-before-random3-models.html. Loft specs split into per-car files 2026-12-26: each car's spec lives in its own file `src/car-models/<kind>.js` (`bmw120.js`, `r92cp.js`, `serena.js`), loaded as classic scripts alongside `car-physics-data.js` and merged via `window.R3_LOFT_SPECS` (`const R3_LOFT_SPECS = window.R3_LOFT_SPECS || {}` in index.html); to model another car, add a `src/car-models/<kind>.js` registering `(window.R3_LOFT_SPECS = window.R3_LOFT_SPECS || {}).<kind> = { ... }` plus an `R3_MODEL_KINDS` entry (bump the `?v=` on changes). NSX/FTO have no loft spec (shared extrusion builder in index.html). Split backup: scratch/index-before-split-loft-specs.html; verified post-split by identical harness mesh counts (72/67/106/49/36) and live RT3 NSX/FTO instances.
- **Terrain (hills, Oulton Park data)**: ticking **Terrain** (checked by default, #race3TerrainInput; disabled when a track has no elevation file) raises the whole scene onto a real heightfield: src/data/<id>-terrain.json (generator src/tools/track-pipeline/fetch-terrain.js — AWS Terrain Tiles/SRTM DEM sampled to a 10 m grid, gaussian-smoothed; heights relative to the median track elevation as datum). The grid is corridor-blended at generation time: inside the ribbon + 4 m shoulder the ground IS the smoothed centreline profile, blending to the raw DEM over the next ~36 m and tapering to datum at the grid edges, so there are no steps. Renderer consequences when active: the unified camera gains a smoothed height (race3Cam.z, following the followed car) and projects true z at every blend including overhead (legacy affine is bypassed); the satellite warp ray-marches the heightfield per pixel (plane-refinement iterations with a bracketed-march fallback) so imagery lies on the hills; a Three.js terrain mesh textured from the same satellite stitch (DataTexture, anisotropic) sits under the 3D cars and receives their shadows (flat shadow plane hidden); 3D car models are positioned at trackZ(s) and pitched to the local gradient; 2D car sprites pitch to the slope; building bases take ground height per corner. Tracks without terrain data (e.g. Long Beach) are completely unaffected. Oulton figures: datum 61.7 m, track relief −8.3…+8.6 m, max sustained grade ~7.5% over 20 m. Brands Hatch (2026-12-24): datum 135 m, profile −18.9…+13.9 m (32.7 m relief), grid 265×275 @10 m. Canadian Tire (2026-12-24): datum 320.1 m, profile −32.9…+19.8 m (52.6 m relief), grid 275×324 @10 m; live fusion check ground-vs-profile ≤0.05 m at five sites. Minimap stays a flat schematic.
- **Camera slider (Overhead to Over car)**: range input in a pill overlay at the bottom centre of the stage drives a unified true camera (r3CamParams): height 700 m to 2.6 m (geometric), back-off 0 to 20 m, pitch (90 degrees minus building tilt) to 18 degrees, focal length matched so the followed car stays centred at the current zoom (H/2 to 0.4H). All layers (track, kerbs, lines, trails, buildings at true height, cars depth-scaled) project through r3Proj with depth clipping; sky gradient fills above the horizon. Satellite imagery stays visible at every blend: at blend >= 0.02 the Esri tiles around the track are stitched once into a canvas texture and inverse-warped per pixel (ray vs ground plane, bilinear) under r3DrawSatWarp; below that (and while a stitch builds) the legacy affine tile painter is used. Constants: R3_PERSP_BACK/H/PITCH.
- **Loading/rendering overlay (2026-12-24)**: generating a race covers the stage with a "Rendering — …" overlay (#race3LoadOverlayEl) showing a large percentage + progress bar + current stage + detail (e.g. satellite tile count), because the wait is dominated by asset assembly, not the race data fetches. The percentage is driven by real completed stages, monotonic within one generate (r3LoadShow/r3LoadHide, tokened by race3LoadToken): track bundle 12%, terrain file 22%, buildings+trackside files 32%, racing-line/race simulation (single synchronous step — the % holds while its label pulses) 48%, satellite stitch tiles 48–85% (live tilesDone/tilesTotal from the stitch build, then "assembling" while mips build), Three.js car-model init 85–100% (wait capped at 12 s so a slow CDN cannot strand it; models may still pop in afterwards as before). Measured in preview (2026-12-24): bundle/terrain/buildings/trackside fetches ≤60 ms, 2-car simulate ~240 ms, Oulton stitch 308 tiles ~1.7 s (desktop z19 stitches are larger), so the tile slice carries the long wait honestly. Skips cleanly: satellite toggle off or no R3_SAT_FRAMES entry (slice instant), tracks without terrain/trackside files, already-cached assets/models. Hidden on every exit path including bundle-fetch failure; a generate superseded by a track switch never touches the newer overlay or its start button. Note the overlay covers load-time waiting only — steady-state frame cost (satellite warp) is handled separately by adaptive warp resolution. Backup: scratch/index-before-loading-overlay.html.
- **Minimap**: full centreline loop with per-car dots.

## 8. Regression anchors (fixed seed `0x1234ABCD`, Oulton, FTO GR '94 + Supra RZ '97)

Solo laps **[109.43, 103.64]** s; passes **1**, blocks **2**, aborts **1**;
race minimum gap **1.20 m**. (Solo laps come from the line speed profiles;
race counts from the controller. Any change to formulas, line computation,
or controller rules must re-baseline these explicitly.) Race Test 2 has its
own separate anchors and is untouched by Race Test 3 changes.

## 9. Adding things

**A track:** complete T1–T9 (Section 5.2) → bundle at
`src/data/<id>-simulation.json` with `sigma5Centreline` + `section6.
widthProfileClampedM` of matching length → add to `RACE3_TRACKS` → splice →
optionally add an `R3_SAT_FRAMES` entry → verify generation + anchors sanity.

**A car with full physics:** ensure its dealer entry exists → add its
ingredients to `CAR_PHYSICS_DATA` by `ref` in `src/car-physics-data.js`
(dimensions, Cd with provenance tier, documented top speed or leave absent
for the formula fallback) → owned copies pick values up at purchase, or via
the fill-only-missing backfill. No code change needed.

**Sprites:** none — removed 2026-12-20 (see §9 Cars). Do not re-add
AI-generated car sprites without explicit user direction.

## 10. Known limitations (current, deliberate or accepted)

- Point-mass model: no weight transfer under accel/braking (suspension
  settings may later feed per-axle grip), no speed-dependent downforce
  (aero enters as flat EH bonuses + ΔCd). Gearing is heuristic (gear count,
  spread and curve shape estimated — no shipped redline/gear data); the
  final-drive slider's lap effect is small on current short tracks because
  profile speeds rarely reach the gear ceiling.
- The offline speed cap is a hard ceiling with no committed-attacker
  momentum allowance above it (analysed, deliberately not implemented).
- Fastest corners at high car speeds: the line's spatial slope cap (2 m/5 m)
  is speed-blind, so a few dives (e.g. Oulton s≈2043 and s≈3925 at NSX pace)
  still fall ~2–4 m short of the line apex. A speed-aware slope-limited
  line was tried and reverted (cost ~2.5 s/lap and flattened one dive);
  most apexes track within ~1.5 m.
- Lap 1, first corner, in close multi-car grids can be compromised when a
  pass is committed from the grid slots (both cars offset/blocking); it
  resolves from lap 2.
- Tuning purchases/fits and paint choices are session-only (not persisted);
  `tractionCap` and `vTop` are intentionally not shown in the Garage;
  `cdSource`/`vTopTier` are internal-only and must never be displayed.
