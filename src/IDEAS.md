# Apex Racing — Ideas & Future Features Register

Compiled 2026-12-20 from `scratch/CURRENT_TASK.md` (UPDATES 126–137 plus
earlier records) and `src/README.md`. This file is the durable home for
features/ideas not yet built, so they survive context loss. Detailed
working state (resume points, counts, scripts) stays in
`scratch/CURRENT_TASK.md` (tail is authoritative) and `src/track-progress.md`.

> **Priority (user, 2026-12-20): complete assets before anything else.**
> No new feature building (menu, roster, PP, gearing, ECU, used market,
> saves) until car + track asset programmes are complete. The master
> to-do list is explicitly not a current concern.

Status legend: **[DECIDED]** user has settled this · **[AGREED]** spec
agreed in discussion, not yet built · **[PROPOSED]** suggestion awaiting
user verdict · **[DEFERRED]** recorded earlier, parked.

---

## 1. Saves & persistence

- **[AGREED] Downloadable save file is the canonical save.** JSON export
  (timestamped filename) + import with full parse/validate before applying,
  confirm overwrite, version-migration chain (fill-only-missing defaults,
  the existing garage-backfill philosophy), future-version files refused.
  Rationale: localStorage is partitioned per generator subdomain (renames/
  forks orphan it) and plugin persistence is distrusted ("loses data
  randomly" — in fact no plugin persistence is used today).
- **[AGREED] Centralise state first.** `collectGameState()` /
  `applyGameState()` covering: GARAGE_CARS, current car ref, `cash`,
  tuning purchased/fitted sets (currently **in-memory only — tuning is
  lost on reload today, and cash resets to 100,000**; fix the autosave
  too, demoted to a cache), plus future slices below. Standing rule: any
  new persistent feature must register a slice or it won't survive export.
- **[AGREED] Save code (paste-able) as a second channel.** A hash alone
  cannot reload anything (one-way) — the code is an *encoding*:
  state → JSON → gzip → base64url. Same envelope/version underneath as
  the file. UI warns when a code exceeds ~4,000 chars ("use the file").
- **[AGREED] Encrypt on export, decrypt on import, both channels.**
  WebCrypto AES-GCM preferred (native, no plugin dependency): key derived
  by SHA-256 from an embedded passphrase string, random IV per export,
  `keyId`-versioned (append-only old keys if ever rotated). GCM auth tag
  doubles as the integrity check — tampered saves fail decryption.
  Threat model (user-confirmed): the embedded key is obfuscation-grade,
  NOT a security boundary — anyone viewing the Perchance source can
  extract it and re-encrypt, and that is explicitly accepted/ignored
  because source/console access already grants unlimited credits and
  cars, and the game is not multiplayer in any way. Encryption's real
  jobs: casual-edit resistance + corruption detection.
- Fallback if an iframe blocks downloads: modal textarea with the
  payload + copy button. Test when built.

## 2. Main menu

- **[PROPOSED] Landing menu as the boot screen** (currently boots into
  Race Test): profile strip (driver identity, cash, current car, next
  series event) + cards for Roster, Garage, Tuning, Dealer, Tracks,
  Stats, Drivers. Race Tests 1/2/3/Extended demoted to a "Testing"
  section but kept accessible. Cheap: one new view + SCREENS entry +
  change the boot default.

## 3. Race roster (seasons & enterable events)

- **[AGREED in principle] Structure now, content later.** Building it
  amendment-proof so growing asset counts need no roster edits:
  - Separate versioned data file (`src/race-roster-data.js`): seasons →
    events referencing **stable IDs only** (`trackId`, car `ref`) —
    never indexes or duplicated names; look names/layouts up from
    `TRACKS_DATA` at render.
  - **Entry by rules, not car lists** (PP range, drive type, era, hp/t,
    vehicleType): newly harvested cars become eligible automatically.
  - **Availability computed, not authored:** generated bundle-id
    manifest (replacing the hand-amended `RACE3_TRACKS` pattern) joined
    with `TRACKS_DATA`; missing bundle = locked card, map still shown.
  - **Maps** reuse the Tracks page pattern (`src/tracks/<id>.svg` with
    onerror-hide). Map present ≠ sim-ready (separate badges).
  - **Entry = preset into Race Test 3** (`race3Simulate(bundle, seed,
    gridCars)` is already parameterised). Prerequisites when built:
    laps are currently fixed (`R3_LAPS`) — thread event lap counts
    through; AI grid currently GARAGE_CARS-only — sample rivals from
    the eligible dealer pool.
  - **Progress/rewards** keyed by event id in localStorage (GARAGE_CARS
    pattern); rewards pay into existing `cash` (currently only sinks).
  - Parked decisions: completion = finish vs win/place; reward-once vs
    farming; season unlock chains (optional `unlockAfter`, default none).
- Phasing: schema agreed → skeleton season on current assets at next
  natural break (proves plumbing) → full season content + PP-tier
  balancing only after asset harvests complete.

## 4. Race-result recorder, own-stats page, standings, time trials

- **[PROPOSED] Result recorder is the keystone** (Test 3 results are
  currently ephemeral). On race finish, record: finishing order, player
  position, solo laps (`carLapS`), passes/blocks. Feeds roster
  completion, stats, standings, rivalries.
- **[PROPOSED] Own-stats page** ("record book"): career
  starts/finishes/wins/podiums, best lap per track (trackId → lap + car),
  collection count/value, economy ledger (earned vs car/tuning spend).
  Build recorder first, page second.
- **[PROPOSED] Championship standings** per roster series (by-product of
  recorder + named drivers), and **time-trial records** per track vs the
  stored NSX reference laps.

## 5. AI driver roster & rivalries

- **[PROPOSED] Driver entities** in their own data file: name, nickname,
  colours, pace skill (~0.985–1.01), aggression, consistency. Test 3's
  per-car `skill` (currently ±0.05% seeded noise, index.html:2871)
  becomes driver skill × seed jitter; aggression scales bounded existing
  constants (blocking trigger/cooldown, commit behaviour).
- **Familiarity by authorship:** roster seasons define recurring casts
  (6–12 drivers per series); quick races sample the pool. HUD/legend
  show driver names; v1 avatars = coloured initials discs (no image
  assets; portraits only if ever generated).
- **Rivalries emerge from recorded history:** per-driver head-to-head
  vs player (encounters, W–L, close finishes <2 s, passes/blocks
  exchanged) → labels Acquaintance → Rival → Nemesis on a Drivers page,
  flagged pre-race. Player identity shared across menu/stats/drivers.

## 6. PP restoration (simulated PP)

- **[PROPOSED] Problem:** stock PP is a legacy GT-dataset value
  (`H·(hp/kg)·35`, old sector model); the tuning scaler
  (`(P)^0.35·(EH)^0.5·drive·brake`) no longer matches the sim
  (aLat = clamp(4.5+0.16·EH, 6, 20)·tyreGrip, brakeA ceiling, tractionCap
  drive shares, dragC, vTop, width-bounded lines). Exhibits: racing
  tyres (×1.14 grip) change lap times but not PP at all; brake kit adds
  PP but usually no sim braking; FWD traction penalty invisible to PP.
- **[PROPOSED] Fix — Simulated PP:** run each car solo through the
  existing `race3LineSpeed(pts, veh)` integrator on a fixed 3-track
  benchmark suite (technical / mixed / power archetypes), normalise to
  the NSX anchor (468), geometric-mean index. Lines cached by width-bin
  per track (line depends only on car width) → 2,285-car offline
  precompute is minutes in a worker; store as `ppSim` in
  `car-physics-data.js` during harvest merges; legacy `pp` left
  untouched in dealer data. Tuned PP: run the solo suite (or a 1-track
  ratio delta) with the tuned veh in-browser. Version-tagged to the
  veh-formula version so it recalcs when the handling model changes.
  Validate by rank-correlation vs Test 3 solo laps (49-car sample,
  holdout tracks) before switching displays/roster limits to it.
  Cheaper interim alternative: refit a closed form in the six derived
  vars by regression — fallback only (can drift again).
- Sequencing: implement gearing (below) BEFORE precomputing ppSim.

## 7. Gearing — final drive via differential purchase

- **[DECIDED] Final-drive adjustment gated by buying/fitting a new
  differential** (the existing Mechanical LSD item). Real-world logic:
  the final-drive gearset lives in the diff casing. Gives the currently
  near-effectless LSD (+1 EH only) a second purpose; no catalogue churn.
  Slider active only while LSD fitted; unfitting reverts to stock.
- **[DECIDED] Rationale:** final drive is the adjustment most players
  actually want from fully adjustable ratios (per-circuit top-speed vs
  acceleration tradeoff) *without* harvested data mattering.
- **Modelling:** replace the ideal-CVT accel
  (`min(tractionCap, powerEff/v − dragC·v² − 0.2)`, duplicated in
  race3LineSpeed + controller) with a geared wheel-power model. Under a
  shift-at-redline strategy accel is still a pure function of v, so the
  lap integrator structure survives. Gear ladder: geometric spacing,
  `gears` count speeds anchored at stock vTop, final-drive multiplier
  scales the ladder; effective top = min(gear top, power-limited top).
  The `gearFactor` stub in `vTopTunedKmh` (index.html:4201) is the entry
  point — currently never passed.
- **Data roughness (measured):** the dataset's torque/rpm figures are ONE
  generic template (2,195/2,322 cars: peak @6000 rpm, torque @4000 rpm,
  torqueNm ≈ 1.49×hp) — no information beyond hp; wild for race/rotary/
  diesel/EV cars. Gear counts likewise estimated for 2,186/2,322
  (5-speed default). **[DECIDED] Do not assume a torque harvest** (user
  caution: flagship models fine, trim-name variations get muddy fast and
  estimates creep back). Default: generic normalised curve shape
  (aspiration variants) + gear-count heuristic; precise per-car torque/
  rpm only opportunistically, if ever.
- **Later tier:** per-gear ratio sliders gated by the existing Fully
  Customisable Transmission item — optional, demoted.
- Recalibrate so stock NSX solo laps ≈ current Test 3 anchors
  (one-time re-baseline); sawtooth accel may need more integrator reps.
- **Built 2026-12-21:** Tuning page is now a menu (Gearing button) → Gearing
  page with the final-drive slider. Stock + modified ratios stored per
  selected car (`finalDriveByRef[ref] = {stock: 1.00, modified}`, in-memory
  pending §1 saves; Reset to stock button). LSD-gated, EVs disabled. The
  geared sawtooth accel replaced RT3's ideal-CVT accel (shared
  `gearedAccelFor`; RT2 untouched): geometric ladder anchored at the gear
  ceiling (tuned vTop × FD, capped by guarded power/drag equilibrium),
  pull-mean-normalised curve by aspiration (`GEAR_POWER_CAL = 1.02`).
  Calibration: NSX-R/R34/FTO solo laps within −0.2…0.0% of pre-gearing
  anchors (Oulton/Brands/Donington/RBR). **Finding:** FD lap effect on
  current short tracks is ≤0.1–0.3% — RT3 profile max speeds (NSX
  213–223 km/h) rarely reach the gear ceiling, and pull-mean physics makes
  average power FD-invariant; FD visibly moves top-speed/gear-top readouts
  and low-speed accel bands. Amplifying it would require arcade faking —
  open decision for the user. Raised-rev-limit item would additionally
  need per-car redline data (not shipped).
- **Rev-counter gauge (2026-12-21):** RT3 stage overlay at right (below zoom
  buttons) following the camera/tapped car: analogue needle = rpm fraction
  in current gear (red arc ≥85% of redline), digital gear number, name+speed.
  `carParams` now carries `gearCurve` for the gauge.
- **Per-gear ratios built (2026-12-21):** Individual Gears card on the same
  Gearing page, gated by the Fully Customisable Transmission part. Per-gear
  multipliers 0.80–1.20× stored per car (`gearRatiosByRef[ref] =
  {stock:[1…], modified:[…]}`) with stock-reset button; clamped so gear tops
  stay strictly ordered (≥3% gap from neighbours). Effective only while the
  transmission part is fitted; FD and per-gear multipliers compose
  multiplicatively in the ladder, top-gear multiplier also moves the gear
  ceiling (still power-capped). Lap effect on Oulton again small
  (95.04 stock-ratio vs 95.12 all-1.15/all-0.85) — same pull-mean/profile-speed
  finding as FD.

## 8. ECU tuning — target A/F + timing advance, paid test runs

- **[AGREED] Graft onto the existing ECU Tuning item** (Engine Tuning
  stage 1, currently flat +2.5% power). Manual tuning should unlock
  ~5% more power through user input, not just parts purchases.
- **[DECIDED] Simplified controls (v1): two sliders** — target A/F
  (11.5–15.5) and ignition advance offset (−10°…+15° vs stock map).
  A full per-band table was considered and rejected as UI-heavy for
  marginal benefit; store as 1-element arrays so a future 3-band
  expansion migrates cleanly.
- **[AGREED] Optimum shifts with parts:** hidden optimum per car/build,
  seeded deterministically, nudged ±0.1–0.4 by each fitted engine part.
  Fitting parts leaves the player's settings untouched, so power dips
  ~0.5–2% until retuned.
- **[AGREED] A/F × timing ridge (multiple correct answers):** optimum
  advance rises as the mixture richens (knock-margin coupling);
  penalty is measured from that diagonal ridge/plateau, asymmetrically
  (lean side and over-advanced side punished harder; FI harsher).
  Rich+advanced and leaner+conservative are both legitimate peaks.
- **[AGREED] Paid Test Run button:** dyno pull costing credits scaled
  like upgrades (anchor ~300 base × carPrice/50000), reporting measured
  hp (total, v1) with ±0.3% measurement noise so the optimum stays
  fuzzy; exact optima never shown (else trivially solved). Optional
  operator hints (e.g. knock warning) under consideration.
- Caps: +5% was the AFR-only figure; combined A/F+timing cap suggested
  +8% total — **decision parked**. Power factor lands in
  `tunedStatsFor` multiplier → hp display, PP and `powerEff` inherit it.
- Prerequisite: tuning-state persistence (see §1) — ECU settings must
  survive reload and export.
- **Built 2026-12-21 (sliders + Apply; no dyno yet — user has a better dyno idea pending):**
  ECU page with Target A/F (11.5–15.5 : 1) and ignition-advance (18–43° BTDC, stock 28°)
  sliders, zone-gradient bars with plain-language descriptors, brief in-world explanation.
  Sliders edit a draft; **Apply** flashes settings onto the car (applied per-car state
  `ecuByRef`, in-memory pending §1); Reset to stock applies defaults (AFR 13.5 NA / 12.8 FI,
  28°). The factor replaces the flat +2.5%: bonus-only ridge model capped +8% at a seeded
  per-car optimum (aspiration-based base + per-part nudges; asymmetric penalty, FI/rotary
  harsher). Sample check: default-map factors +1.0…+4.8% (NSX/R34/FTO/Supra/Z06/RX-7/M3 CSL),
  optimum +8%, worst corner ~+0%. Phone fit verified at 390×844 / 360×740 / 390×667,
  fitted and unfitted (intro hidden ≤700px tall). **Timing curve (2026-12-21):** the single
advance slider is replaced by a 5-point draggable curve editor (draft gold vs applied
dashed, point steppers + fine slider; Apply flashes curve + AFR together, Reset restores
stock template). A simulated per-car redline (seeded by engine type/cylinders/year/
aspiration) labels the rpm axis; the sim stays in rpm fractions. The scalar factor becomes
a per-rpm factor table (33 samples, normalised at the power-peak fraction) multiplying
geared accel; displayed hp uses the peak factor. Stock templates and seeded optimum curves
by aspiration class (NA/FI/rotary/diesel); knock ridge shifts with the single AFR setting.
Verified: NSX stock-curve 294 bhp, joint AFR+curve optimum ~1.08×, flat-45° corner ~1.00×;
phone fit re-verified at 390×844 / 360×740 / 390×667 fitted+unfitted with the graph
(descriptors/status hidden ≤780px tall, intro ≤700px). **Page split + AF Graph
(2026-12-21, user direction):** the ECU page is renamed **Engine timing** and its Tuning
menu button now reads **Timing Curve**; a new **AF Graph** button below it opens a
mixture-by-rpm page (the old single A/F slider is removed from the timing page). Each
page has its own Apply and Reset to stock, scoped to its own half (timing curve /
mixture curve); draft edits never touch the car until Apply. The AF graph has one
draggable point every 500 rpm up to the car's simulated redline (last point exactly on
redline; count varies by car), range 11.5–15.5 : 1, stock = flat default line. The sim
judges each rpm slice by that slice's A/F against a seeded optimum curve (mostly flat,
slight richening at high rpm) — the knock ridge and the along/lean AFR penalty are now
per-rpm. Caps and peak normalisation unchanged (joint optimum still ~1.08×). Verified:
scoped apply/reset both ways, draft isolation, drag, NSX 16 points (redline 7,400),
stock +1.5%, optimum 1.080, corner 1.000; phone fit 0 overflow at 390×844 and 390×667
fitted+unfitted on both pages.

## 9. Race chassis conversion (weight item, extreme tier, 'race' flag)

- **[DECIDED] User's idea:** a chassis conversion unlocks even more
  extreme suspension/brakes/tyres/aero, at the cost of the car being
  flagged **'race'** — barred from road-car roster events.
- **[DECIDED] It is a weight item** (user envisioned it so): sits in
  Weight Reduction stage 3 (currently empty slot) despite adding weight
  (~+25 kg cage/structure, ~+2 EH stiffness). **Credit cost to be
  decided by the user.**
- **Extreme parts it gates** (effects are placeholders to tune):
  Racing Slicks (tyreGrip ~1.20, joins single-fit tyre group), Race
  Suspension solid mounts (ehBonus ~+5, joins suspension group),
  Carbon-Ceramic Brakes (brake ceiling ~13.8 — requires generalising
  the boolean brake-kit check to a ceiling value), Full Aero Package
  (ehBonus ~+2.5 with deltaCd drag cost).
- **Flag is derived, not stored:** conversion fitted → vehicleType
  'race', else the car's normal type (garage literals currently carry no
  vehicleType — backfill by ref from the corrected dataset, W4 pattern).
  Garage shows a "Race conversion" badge + pre-purchase warning.
  Reversible by unfitting (extreme parts ignored/unfitted, flag
  reverts; purchase cost sunk). Already-race cars gain only the parts.
- Gating reuses existing precedents (forced-induction branch lock,
  stage-unlock logic) — extend with a `requires` check in the tuning UI
  plus a defensive ignore in `tunedStatsFor`.

## 10. Used car market (+ selling cars)

- **[PROPOSED] Era lots** with rotating stock: Vintage (pre-'80), '80s,
  '90s, '00s, Modern ('10s+). Roster era pools (of 2,322): '90s 962,
  '00s 1,015, '80s 109, '70s 75, '60s 67, pre-'60 10, '10s 82, '20s 2 —
  small pools suit 4–6 listings per lot. Stock seeded by a refresh
  counter (stable while browsing; reroll on event completion or paid
  refresh). Dealer remains the guaranteed source for a specific car;
  used lots are bargain-hunting.
- **Pricing:** dealer price × age/condition discount (~35–65% off);
  mileage generated per listing (dataset mileage is ~0 throughout) —
  flavour/price only in v1, no stat effects.
- **[PROPOSED] Partially tuned listings:** show fitted parts; buying
  transfers them into purchased/fitted sets (stats work immediately).
  A dedicated Tuned lot filters listings with ≥2 fitted parts.
- **[PROPOSED] Second-hand race-car lot:** pool from audit-corrected
  categories (265 race) — NOT raw dataset vehicleType (481, includes
  mis-tagged road cars).
- Purchase reuses the dealer flow (cash, garage snapshot, physics
  backfill). Open decision: snapshot price = listing price (cheaper
  tuning-cost scaling) vs catalogue price.
- **[PROPOSED companion] Sell/trade-in owned cars** — closes the economy
  loop (credits currently only sink) and funds conversions/ECU testing.

## 11. Stored NSX racing line — keep for now, strip at end

- **[DECIDED] Keep StageD + stored NSX line in every bundle.**
  Finding (2026-12-19): no live consumer (Tests 2/3 compute their own
  lines from sigma5 + width profile; the block is ~27% of bundle size),
  but the StageD overlay/line-lap is a harvest-time QA/audit diagnostic.
  Consistency across bundles matters more than size now; stripping would
  force recalculation if an audit later needs it. Revisit stripping only
  at programme end, when it has no remaining reason to be useful.

## 12. Asset programmes still in flight (not ideas — pointers)

- **Cars:** physics harvest COMPLETE for the full roster (2026-12-20): `CAR_PHYSICS_DATA` covers all 2,285 current dealer cars with complete datasets (batches 1–18: 878; completion pass: remaining 1,441; then 34 incomplete-dataset cars removed the same day at user instruction; then a per-variant vmax re-check the same day correcting 561 top speeds from Auto-data variant pages — see `src/needed-car-data.md`). Batches 2+ wiring into GARAGE_CARS remains **[DEFERRED by user]**; AI-generated car sprites were tried and **removed 2026-12-20 at user instruction** ("terrible, but worth a go") — cars render as code-drawn rectangles, do not re-add sprites without direction. — newly completed cars become Garage/selectable only via Dealer purchase (snapshot copy supplies their ingredients).
- **Tracks:** 73/165 complete T1–T9, 3 deferred drag strips, 89
  unprocessed. Cadwell Park paused mid-diagnosis (resume plan in
  CURRENT_TASK UPDATE 122). Drag strips **[DECIDED deferred]** — no drag
  simulation exists and no tuning parameter meaningfully affects a
  straight-line run.

## 13. Model refinements & deferred technical backlog

- **[DEFERRED] Dyno page** (mentioned in the vTop decision V3): future
  page to display vTop and raised-rev-limit/gear-factor effects; the
  natural home for ECU test-run results (§8) too.
- **[DEFERRED] Speed-dependent downforce** (aLat decision A4 noted it;
  aero currently flat EH bonuses only).
- **[DEFERRED] Weight transfer** under acceleration/braking (per-axle
  grip → tractionCap/brakeA refinement; driveShare values may be
  revisited then — A3/T1/T2 acknowledgements).
- **[DEFERRED] Full bicycle-model steering** (user idea 2026-12-21;
  display-only version built same day — steering wheel in the Test 3
  HUD derived from recorded latG, per-layout understeer term,
  wheelbase estimated from length × layout factor). The deferred deep
  version: replace Test 3's prescribed racing line + `√(aLat·R)`
  profile with yaw/sideslip states driven by a steering controller
  (the lateral Y pursuit is already pure-pursuit-flavoured), so
  under/oversteer and per-driver steering skill emerge naturally —
  natural home for §5 AI-driver differences. Deferred because it
  replaces the calibrated lateral model and would shift lap times,
  conflicting with the standing no-recalibration instruction below
  unless lifted. (Lock-size and steering-rate constraints were
  assessed negligible on circuits — hairpins need ~16° road-wheel vs
  ~35° lock; chicanes demand ~6°/s vs ~20–30°/s hand speed.)
- **[DEFERRED] Speed-aware racing-line slope limiting** in Test 3 line
  construction (line dive at some corners is faster than any cap; the
  known corner-tracking shortfall — see CURRENT_TASK UPDATE 72).
- **[DEFERRED] Per-car brake ceilings** (universal 11.5 stock ceiling
  chosen for now, B1).
- **[DEFERRED] aLat breakdown display** in Garage (Option 2, "may come
  later in some version" — A6).
- **[DEFERRED] T10 Extended two-car replays for all tracks** — later
  separate phase; only Silverstone + Oulton have them. Not required for
  a track to count complete.
- **[DEFERRED] UI wiring of the tracks programme** into the original
  Race Test / Extended dropdowns (Test2/Test3 track lists are
  hand-maintained — superseded by the roster manifest idea in §3).
- **[DEFERRED indefinitely] Laptime-model recalibration** — standing
  user instruction: do not recalibrate (checkpoint lifted; deferred).
- **[REJECTED by user] Boundary polylines** for tracks — bounds are
  computed from the width profile at runtime; do not generate.

## 14. New Screens — redesigned parallel pages (BUILT 2026-12-21)

User direction: do not replace any current screen. Instead the Screens
dropdown gained a gold **New Screens** toggle section (below the original
links) leading to redesigned parallel pages that share the same underlying
state (ecuByRef, finalDriveByRef/gear ratios, dealerManufacturer, purchase
dialog), so changes made in either version apply to the car:

- **New Tuning** — hero stat tiles (BHP/PP/KG) + big menu cards with
  STOCK / MODIFIED / CUSTOM / ECU REQUIRED pills. Timing Curve card points
  to the original timing page (no new timing page built).
- **New Gearing** — per-gear ladder bars (gold modified over grey stock,
  live with sliders), big final-drive readout, effective/gear/power
  ceiling tiles, one combined reset.
- **New AF Graph** — gradient fill under the curve, big selected-point
  readout, solid gold Apply. Same draft/apply/reset semantics as §8.
- **New Dealer** — picture-free car cards (user: no car picture), region /
  manufacturer / category chips, live search, PP/Year/Name sort, OWNED
  ribbons, expandable model groups into the shared purchase dialog.

- **Dealer Select v2 world map — True full screen:** the map's fullscreen
  mode fills the entire screen edge-to-edge (no panel frame/border/radius/
  padding; map behind the transparent header text; the manufacturer
  results view keeps inset padding). Listed under this name 2026-12-22 at
  the user's request: the user liked this behaviour although it was not
  what they originally wanted by "include the entire screen", so it is
  kept as-is; the black top bar
  (header.apexHeader with the Screens/Garage/Tuning buttons) is included
  above the map in fullscreen (flush
  edge-to-edge like the user's screenshot). Build/verification detail in scratch/CURRENT_TASK.md
  (Dealer Select v2 entries).

Original screens remain the defaults and are unchanged by §14 work.
