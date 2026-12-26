# Needed car data

Audit of 2026-12-19: variables that purchased/Garage cars are missing that
would prevent them being used faithfully in the Race Test 2 / Race Test 3
simulation model. Goal (eventual): **all cars and all tracks workable on
this simulation model.** No code was changed for this audit; this file is
the shopping list for when that work is picked up.

## What the simulator consumes per car

The Test 2/3 physics object (`R2_DEFAULT_VEH` / `R3_DEFAULT_VEH` in
`index.html`, overridden per track bundle from
`bundle.vehicles.nsxR05Stock.params`, then per-car brake/power multipliers
from `R2_CAR_SPECS` / `R3_CAR_SPECS`):

| Variable | NSX-R '05 value | Meaning | Used by |
|---|---|---|---|
| `aLat` | 13.52 m/s² | Lateral grip ceiling | Speed profile target speeds `sqrt(aLat·R)`; defender grip-reserve cap; `latUtil` in blocking |
| `brakeA` | 11.5 m/s² | Max braking deceleration | Backward braking passes in speed profile; step deceleration |
| `powerEff` | 158.88 | Effective power in `accel = min(tractionCap, powerEff/v − dragC·v² − 0.2)` | Acceleration passes; in-step acceleration |
| `tractionCap` | 11.5 m/s² | Low-speed acceleration cap (tyres/drivetrain) | Same acceleration equation |
| `vTop` | 72.8 m/s | Top speed | Profile cap; attacker "legs" abort check |
| `dragC` | 0.000372 | Aerodynamic drag coefficient in the accel equation | Acceleration passes |

Plus fixed global car dimensions (`R2_CAR_W`/`R3_CAR_W` = 1.81 m,
`R2_CAR_L`/`R3_CAR_L` = 4.54 m — currently the NSX for every car) used for:
track bounds (`W/2 − carW/2 − 0.5`), lateral separation guards, pass
clearance thresholds, and the rendering footprint. Car names, colours
(`R2_CAR_STYLES`/`R3_CAR_STYLES`) and specs are likewise hardcoded NSX
variants; `currentCarRef` is deliberately not wired into the race tests
yet (noted in the Garage code comment).

## What Garage / Dealer cars actually store today

Dealer variants (`DEALER_VEHICLES` in `index.html`) and Garage cars
(`GARAGE_CARS`, copies made by `garageCarFromDealer()`):

`ref, name, manufacturer, year, country, hp, kg, bh, pp, layout, driveType`
(`drive` at Dealer), `engineCode, engineType, displacementCc, cylinders,
aspiration, price` — plus `widthM, lengthM` **only on the nine hand-written
sample Garage cars**.

`tunedStatsFor(car)` additionally derives: tuned `hp`, tuned `kg`, `eh`
(= `bh` + weight modifier + tuning `ehBonus`), `driveFactor`,
`brakeFactor`, tuned `pp`, power-to-weight.

## Missing variables (the blockers)

### 1. Core physics params — absent on every Garage/Dealer car

- **`aLat`** — lateral grip capability (m/s²). No per-car value exists.
  Proxies available: `pp` and `bh`/EH, but no conversion to m/s² is defined.
  Without it every car inherits the NSX's 13.52.
- **`brakeA`** — max braking deceleration. Absent. Tuning produces
  `brakeFactor` only as a PP multiplier; there is no base braking value
  per car to multiply.
- **`vTop`** — top speed. Absent on all Garage and Dealer cars; nothing
  records it.
- **`dragC`** — aerodynamic drag. Absent: no Cd, and no frontal area,
  because **height is stored on no Garage/Dealer car** (width exists only
  on the nine sample cars).
- **`tractionCap`** — low-speed acceleration limit. Absent; depends on
  drivetrain (present as `driveType`) and weight distribution (absent,
  see below).
- **`powerEff`** — not stored, but *derivable approximately*: the NSX
  calibration (290 hp / 1225 kg ↔ 158.88) defines a power-to-weight
  conversion, and tuned hp/kg are available. Gearing and power-curve
  shape are not represented anywhere.

### 2. Dimensions — present on only 9 cars, dropped on purchase

- **`widthM` / `lengthM`** exist only on the nine sample Garage cars.
  Dealer variants don't carry them, and `garageCarFromDealer()` doesn't
  copy them — so **every purchased car currently has no dimensions**.
  In the simulator a purchased car would silently use the NSX footprint
  (1.81 × 4.54 m) for bounds, separation, pass thresholds and rendering.
- **`heightM`** — missing on all Garage/Dealer cars (needed for frontal
  area → drag / inferred top speed).

### 3. Supporting data a faithful multi-car model would want

- **Weight distribution (% front)** — missing on Garage/Dealer cars.
  Exists only on the six hardcoded cars of the original Race Test sector
  simulator (`weightDistFrontPct`). Affects traction and braking balance.
- **Tyre grip / aero downforce class** — no fields. Tyre upgrades exist in
  Tuning (sports, racing hard/medium/soft — single-fit group) but only
  feed PP-level `ehBonus`/`driveFactor`, not grip numbers.
- **Tuning-to-sim conversion** — `tunedStatsFor` yields tuned hp, kg, EH,
  `driveFactor`, `brakeFactor`, PP: multipliers/proxies, not sim units.
  Brake, tyre, drivetrain and aero upgrades would need effect values
  expressed as deltas to aLat / brakeA / tractionCap / dragC / vTop.
- **Wheelbase / track widths** — missing (only on the old sector-test
  cars: `frontTrackMm`, `rearTrackMm`). Only needed if the model moves
  beyond the current point-mass Frenet-frame approach.

### 4. Wiring (not data, but blocks use today)

- Sim cars are hardcoded: NSX styles × `R*_CAR_SPECS` brake/power
  multipliers. The Garage current car is not selectable into the race
  tests. Per-car width/length would also need to flow into bounds,
  separation guards, pass thresholds and rendering (currently one global
  width/length pair).

## What is already usable

- Tuned `hp` and `kg` → power-to-weight (→ approximate `powerEff`).
- `driveType`, `layout`, `aspiration`, `displacementCc`, `cylinders` —
  class/drivetrain proxies for traction and power-curve assumptions.
- `pp` and `bh`/EH — performance/handling proxies a derived `aLat`
  mapping could be calibrated from.
- Sample-9 `widthM`/`lengthM`.
- Precedent for inference: the original Race Test sector simulator
  derives top speed as `250·(P/200)^0.28` scaled by a width×height
  frontal-area proxy, and grip from a `baseHandling` field — but that
  richer field set (`widthMm, heightMm, frontTrackMm, rearTrackMm,
  weightDistFrontPct, baseHandling, vehicleType`) exists only on its six
  hardcoded cars (`index.html` ~lines 1322–1327), not in Garage/Dealer data.

## Minimum needed per car for "all cars workable"

Either store directly, or store the raw ingredients plus agreed
derivations (calibrated against the NSX bundle values):

1. `aLat` — or tyre/aero class + class-to-aLat mapping (EH/PP-assisted).
2. `brakeA` — or brake class + mapping; tuned via `brakeFactor`.
3. `tractionCap` — from `driveType` + weight distribution (+ tyre class).
4. `vTop` — measured/declared top speed, or the inference formula above
   (needs height).
5. `dragC` — from Cd × frontal area, or a class default.
6. `powerEff` — derived from tuned hp/kg via the NSX calibration.
7. `widthM`, `lengthM` — added to Dealer variants and **preserved by
   `garageCarFromDealer()`** on purchase (backfill for existing purchases).
8. `heightM` and `weightDistFrontPct` — for drag/traction fidelity.
9. Tuning effect values in sim units for brake/tyre/drivetrain/aero
   upgrades (currently PP-level only).

## Related: tracks side of "all cars and all tracks"

- 44 tracks have complete T1–T9 bundles; 110 are not yet processed and
  11 are blocked (see `src/track-progress.md`). Race Test 2/3 dropdowns
  list the 43 with the current bundle format (Silverstone excluded: old
  bundle format without `section6`).

## Double-check 2026-12-19 (after line-optimiser + lateral-cap changes)

Re-audited against live code (index.html): R2_DEFAULT_VEH (line ~1732)
and R3_DEFAULT_VEH (line ~2604) are byte-identical:
{ aLat: 13.52, brakeA: 11.5, powerEff: 158.88, tractionCap: 11.5, vTop: 72.8, dragC: 0.000372 }
-- also the values stored in every track bundle
(vehicles.nsxR05Stock.params). Race Test 2 and Race Test 3 read exactly
these six per-car physics variables (plus dimensions below); nothing else
per-car. Extended replay reads no garage-car variables at all (stored bundle
traces + bundle meta dimensions).

### Required per-car variables (all currently missing from the car list)

| Variable | Unit | NSX-R 05 value | Read where |
|---|---|---|---|
| aLat | m/s2 | 13.52 | Corner speed sqrt(aLat*R) in line speed profile (race3LineSpeed); Test 3 latUtil + blocker grip-reserve cap |
| brakeA | m/s2 | 11.5 | Backward braking passes in speed profile; in-step decel c.v -= brakeA*dt |
| powerEff | m2/s3 (approx W/kg) | 158.88 | Accel min(tractionCap, powerEff/v - dragC*v2 - 0.2) in profile + in-step |
| tractionCap | m/s2 | 11.5 | Low-speed accel cap in same equation |
| vTop | m/s | 72.8 (= 262 km/h) | Profile speed cap; attacker legs abort check |
| dragC | 1/m | 0.000372 | Drag term dragC*v2 in accel equation |

powerEff calibration from the NSX: 290 hp / 1225 kg ->
158.88 = 0.90 x (290 x 745.7 / 1225), i.e. powerEff approx 0.90 x hp x 745.7 / kg
using tuned hp/kg once a conversion is wired in. Do not derive vTop
from power/drag equilibrium ((158.88/0.000372)^(1/3) = 75.3, not 72.8, gearing).

### Dimensions (currently one global pair: R2/R3_CAR_W = 1.81, R2/R3_CAR_L = 4.54)

Per-car widthM and lengthM are required for faithful multi-car races.
Width is used for: line bounds (W/2 - carW/2 - 0.5 -- note this means each
car width needs its own bounds, and arguably its own line/speed profile),
pass-lane offsets (carW + 0.35), separation guards (carW + 0.22),
alongside thresholds (carL + 2/+3/+6/+7), rendering footprint.

### Presence in the car list (verified 2026-12-19)

- Dealer (2,322 cars, 113 manufacturers): fields present are only
  core, cat, name, year, hp, kg, pp, layout, drive, price, ref, country, bh, engineCode, engineType, displacementCc, cylinders, aspiration.
  Count of cars carrying any of aLat, brakeA, powerEff, tractionCap, vTop, dragC, widthM, lengthM, heightM, weightDistFrontPct, Cd: 0 for every variable.
- Garage (9 sample cars): same fields (with driveType spelled out)
  plus widthM and lengthM on all 9. Still no physics params, no
  heightM, no weight distribution. garageCarFromDealer() copies only the
  base fields, so purchased cars lose even dimensions (verified in code).
- bh on Garage/Dealer cars is the equivalent of the sector test baseHandling
  (NSX: 57 in both); tunedStatsFor derives tuned hp/kg, EH,
  driveFactor, brakeFactor, PP -- none in sim units.

### Raw inputs to add if deriving instead of storing directly

- heightM (frontal area width x height -> drag / sector-model top speed)
- Cd (or store dragC directly)
- weightDistFrontPct (traction/braking balance; exists only on the six sector-test cars)
- Tyre/aero class -> aLat mapping (or store aLat directly)
- For the original sector Race Test model specifically, per car:
  baseHandling (= bh, present), widthMm, heightMm, frontTrackMm, rearTrackMm, weightDistFrontPct, vehicleType (race/production/tuner) -- only the 6 hardcoded sector cars have these.

### Minimum to add per car (practical shopping list)

Store directly: aLat, brakeA, tractionCap, vTop, dragC, widthM, lengthM.
Derive: powerEff from tuned hp/kg (calibration above).
Add for fidelity: heightM, weightDistFrontPct.
Also: preserve widthM/lengthM (and any new fields) in
garageCarFromDealer(), backfill existing purchases, and decide the
per-car-width line/bounds design before wiring mixed grids.

## 50-car sourcing feasibility attempt (2026-12-19, no estimation)

Sample: 50 cars evenly spaced across the 872 distinct manufacturer+core
models in the Dealer list (includes concepts, tuners and an F1 car, which
drag coverage down). Source attempted: English Wikipedia (article search +
automobile infobox + article text) for length/width/height/wheelbase, top
speed, Cd and weight distribution. Nothing estimated; full per-car table
was produced in the session (scratch/car50-sourcing.md/.json).

Results (of 50): automobile-infobox article found 45; length 38; width 39;
height 37; wheelbase 38; all three dims 35; top-speed mention in text 25
(needs per-car verification - a few are wrong-context matches); Cd 3
(Ford Sierra 0.34, Infiniti Q45 0.30, Opel Tigra 0.31); weight
distribution 0.

Feasibility verdict per required variable:
- widthM/lengthM/heightM: HIGH for production cars via Wikipedia infoboxes
  (about 85%+ of production models in sample); tuner/concept/one-off cars
  often absent or only via base model.
- vTop: MEDIUM via Wikipedia text (25/50 mentions, model-level more often
  than variant-level); manufacturer spec sheets would raise coverage.
- dragC: LOW direct (needs Cd; only 3/50 published on Wikipedia).
- weightDistFrontPct: near-zero on Wikipedia; spec databases/manufacturer
  data needed, patchy for classics.
- aLat/brakeA/tractionCap: not published as standalone values anywhere
  standard; these require agreed derivation/estimation rules (deferred).
- powerEff: derivable for all cars from stored hp/kg (calibration above).

## Second source for top speed (2026-12-19, follow-up to the 50-car attempt)

Same 50-car sample. Second source found: **Auto-data.net** (auto-data.net),
used via its published sitemap (`sitemap/c.php?a=1..22`, 57,730 English
variant pages) — no search engine needed. Each car matched by
manufacturer+model slug, variants ranked by hp (present in the slug) and
production-year range, maximum speed read from the variant page.
Fallbacks: Automobile-catalog factory claims (only reachable via the
Google Translate proxy; direct fetch is Cloudflare-blocked), FastestLaps
model pages, Conceptcarz. Nothing estimated: Automobile-catalog
"theoretical (without governor)" figures are site calculations and were
not used. Full per-car table with URLs: session file
car50-topspeed-second-source.md (scratch/topspeed2/).

Results of 50: **exact documented top speed 32**; base-model value only
for tuner/race cars (5: HKS Silvia, Mugen Integra, Spoon Integra, Zexel
GT-R, Tom's Supra); related-variant only 1 (Cavalier 2.2 vs dealer 2.4);
**not documented anywhere tried 12** (concepts/F1 with unpublished top
speeds: removed car, Kusabi, Concept-S2, F2007; JDM domestic models
whose database pages omit the field: Trueno BZ-G, Isis, Esse, Freed I,
eK Wagon, Ridgeline I, Leopard Y33; Bel Air '57 factory claim blank).

Versus Wikipedia alone (25 mentions, several wrong-context): the second
source corrected Supra RZ (88 mph -> 256 km/h), McLaren F1 (168 -> 386),
Veyron (343 -> 407), C5 and Millenia (wrong-context hits), and documented
18+ cars Wikipedia missed. Agreed where Wikipedia was right: M5/S4 250,
XJR ~250, Tigra 203.

Feasibility verdict update for **vTop**: HIGH-MEDIUM at scale. The
sitemap method is deterministic and cheap (22 sitemap fetches once, then
1-4 variant-page fetches per car). Expect ~2/3 of production cars to
have an exact documented value; most of the rest get a base-model value
or nothing (tuners, concepts, JDM-only models with blank fields,
pre-1960s cars). dragC/Cd and weightDistFrontPct remain LOW/near-zero
from these databases (Auto-data does not publish Cd either); aLat /
brakeA / tractionCap still need agreed derivation rules.


## Dimensions for the 50-car sample (2026-12-19)

Harvested (see table in `scratch/dims/car50-dimensions.md`, data in `scratch/dims/car50-dimensions.json`): exact all-three 38/50 (Wikipedia infoboxes 35, + Supra RZ & Peugeot 407 via Auto-data.net, + Datsun 240Z via direct S30 article); base-model only 3 (HKS Silvia→S15, Zexel GT-R→R34, Tom's Supra→MkIV, all via Auto-data.net); partial 3 (A110 1600S length/width-range only, Bel Air '57 length/height in inches only, Freed width only); not documented 6 (removed concept car, Ferrari F2007, Ridgeline MkI in extraction, Kusabi, RUF Turbo-R, Concept-S2). FastestLaps model pages carry no dimensions. Nothing estimated.

## Decision (2026-12-19)

Derivation rules for the unpublished variables (aLat, brakeA, tractionCap, dragC-from-Cd, weight distribution) are DEFERRED until the user pivots back to the simulator/tuning options, so the rules can be set from how these values need to vary in tuning. Until then: harvest documented values only (top speed done for the 50 — see above; dimensions done for the 50 — this section); do not estimate. The 50-car vertical slice (Dealer/Garage storage, purchase field-preservation, per-car width sim design) follows the same deferral where it depends on those rules.


## Track-width search for cars missing body width (2026-12-19)

Searched specifically for front/rear track width where body width was missing/undocumented. Results (track width is tyre-centreline distance, NOT body width — recorded in separate fields in scratch/dims/car50-dimensions.json): Bel Air '57 front 1473/rear 1486 mm (Conceptcarz; body width still missing); Ridgeline '05 — Honda News official specs fill all body dims 5254×1938×1786 mm + track 1704/1699 mm; Ferrari F2007 — Crash.net/Ferrari launch specs 4545×1796×959 mm + track 1470/1405 mm; Mazda Kusabi '03 — Carfolio 3800×1750×1290 mm + track 1545/1545 mm; Suzuki Concept-S2 '03 — Global Suzuki press release body dims 3695×1730×1490 mm, no tread published. Still not documented: RUF Turbo-R (Conceptcarz BTR2 page is a different model, rejected; no Auto-data page) and removed concept car (no spec table found). Updated 50-car counts: exact all-three body dims 42/50, base-model only 3, partial 3, not documented 2. Using track width AS body width would understate widthM and needs an explicit decision at the simulator/tuning pivot.


## Rule: track width as body width (2026-12-19)

User decision: if body width is truly unfindable (after Wikipedia/Auto-data/official-spec searches), documented track width may be used as body width — it is close enough. Applied value: the widest documented track (front/rear), labelled track-derived, with both track values retained in trackFront/trackRear. Currently applied to 1 car: Chevrolet Bel Air '57 (body width unfindable; front track 1473 mm, rear 1486 mm → width 1486 mm). Cars with documented body width keep body width; their track values stay as separate data. Updated counts: exact 42/50, exact via track width 1, base-model only 3, partial 2 (A110 length/width-range, Freed width-only), not documented 2 (removed car, RUF Turbo-R).


## RUF Turbo-R base-car dimensions (2026-12-19)

RUF publishes no Turbo-R dimensions in sources tried (Conceptcarz '1997 Ruf BTR2' page is a different model, rejected; Auto-data sitemap has no Ruf Turbo-R page). Per user suggestion, standard Porsche 911 (993) Turbo dimensions used as base-model values (Turbo-R built on 993 Turbo shell, dimensions will be similar): Auto-data.net 993 Turbo 3.6 page gives 4245×1795×1285 mm, wheelbase 2272 mm, front track 1411 mm, rear track 1504 mm (Excellence-mag 1997 993 Turbo specs corroborate width/tracks/wheelbase; length 4260/height 1315 there). Labelled 'base model only'. Updated counts: exact 42/50, exact via track width 1, base-model only 4, partial 2, not documented 1 (removed concept car only). Track width now documented for 5 cars.


## Height estimation allowance + last height gaps found (2026-12-19)

User decision: the original sector Race Test (the only place heightMm is used, as a damped frontal-area drag proxy, exponent 0.05) is a previous version that won't be used — so estimating height is acceptable where height cannot be found, accuracy preferred. Race Test 2/3 do not use height at all. No estimates ended up needed for the 50: Alpine A110 1600S height 1130 mm (width 1520 no-mirrors, wheelbase 2100) from Automobile-catalog's 1600 S page; Honda Freed length 4215 / height 1715 / track 1480-1465 from Carfolio + Japanese GB3 spec listing. Updated counts: exact 44/50, exact via track width 1, base-model only 4, partial 0, not documented 1 (removed concept car — all dims unknown; height may be estimated for it under this allowance if ever needed).


## Drag coefficient (Cd) hunt for the 50 (2026-12-19)

Manual search across Wikipedia (infobox/body/drag-coefficient list), Automobile-catalog factory-claimed Cd, Carfolio, UltimateSpecs Cx, Conceptcarz, and Excellence-mag (Porsche). Documented Cd for 25/50 cars (21 exact-model incl. C5 facelift-page caveat, 4 base-model: Integras, Tom's Supra, RUF via 993 Turbo). Full table: scratch/dims/car50-drag.md (+ .json). Automobile-catalog 'Cd estimated by a-c' values were found for 14 further cars but are the site's estimates, not factory claims, so they do not count as documented. Wrong-generation hits rejected (Cougar 1983, M5 E34, 300ZX Z31, Leopard F31, Trueno AE86/AE92, Morris Isis, Bentley-for-W12, Outlander-for-Ridgeline). Remaining 25 undocumented will need the deferred dragC derivation decision at the simulator/tuning pivot. Methodology: DDG Lite + AC-via-Translate-proxy batches (DDG bot-challenges in bursts); UltimateSpecs make-index navigation as fallback.


## Drag: remaining-sources sweep (2026-12-19)

Checked Edmunds, Cars.com, autoevolution, LamboCARS, Supercars.net press reproductions, Suzuki JP press, Japanese Wikipedia/spec databases, UltimateSpecs W12 page, and re-scanned all saved pages locally. No new documented Cd for the 25 undocumented cars. Honda Ridgeline Cd confirmed unpublished (Honda engineer statement on owners' forum). Documented Cd remains 25/50.


## Drag method decision (2026-12-19)

User chose Option B: pure physics for dragC (dragC = 0.5·ρ·Cd·A/m), NOT calibrated to force the NSX-R bundle value 0.000372. Rationale: car choice should make a real difference to how it runs on track, rather than cars looking like faster/slower Scalextric versions of one another. Implications accepted: the NSX baseline drag will come out lower than the bundle value (roughly 0.00028 vs 0.000372 on published Cd/area figures), existing lap-time/pass-count regression anchors will shift and need re-verification when dragC is implemented, and no compensating recalibration is assumed. Still to decide at implementation: frontal-area fill factor (W×H×fill) and air density standard. Not yet implemented — discussion stage.


## Drag decisions

- **Decision 1 (frontal area) — DECIDED 2026-12-19: Option A.** One fixed fill factor 0.85 for all cars (A = width × height × 0.85), air density 1.225 kg/m³. Body-type-specific fill factors rejected for now; revisit at tuning pivot if aero-heavy cars feel off. Aero upgrades later will modify effective Cd (ΔCd) and aLat (downforce) on top of the fixed-fill baseline — Option A leaves room for that.
- **Decision 2 (Tier 2) — DECIDED 2026-12-19: Option A.** Automobile-catalog 'Cd estimated by a-c' figures accepted for cars with no factory-claimed Cd (14 of the 50), labelled as AC-estimated. Labelling principle (user instruction): provenance goes in its OWN SEPARATE FIELD (e.g. a cdSource/dragSource field), never embedded in the value — the numeric Cd (and derived dragC) fields must have identical shape/meaning for every car whether documented, base-model, AC-estimated or class-derived, so the data still matches across cars. Remaining undocumented cars after Tier 2 fall to Tier 3 class/era medians (still to confirm).
- **Decision 3 (labelling visibility) — DECIDED 2026-12-19.** The Cd VALUE may be shown to the user (e.g. in Garage/Tuning displays), but its SOURCE/provenance must NEVER be shown — the source field is internal/audit data only, as it shouldn't matter to the user. (Storage in a separate field per Decision 2 remains required internally.) Whether Cd is user-editable in tuning was not specified by this decision.
- **Decision 4 (Tier 3) — DECIDED 2026-12-19: Option A.** For cars with neither factory Cd nor AC estimate (11 of the 50), derive Cd from era × body-style medians computed from Wikipedia's drag-coefficient dataset (~469 cars), classified by year + name/body keywords, falling back to era-only medians when body style is unclear. Chosen for accuracy over era-only or nearest-neighbour.

Editability addendum (2026-12-19): Cd is NOT directly user-editable (display only) — direct editing would just be turned down to gain speed. (Upgrade-driven ΔCd via aero upgrades remains possible at the tuning pivot; that's equipment, not a free slider.) With Cd not editable and source never shown, provenance is internal bookkeeping only.


## Drag implemented for the 50 (2026-12-19)

Applied decisions D1-D4: dragC = 0.5x1.225xCd x(WxHx0.85)/dealer-kg for all 50 sample cars (scratch/dims/car50-dragc.md/.json). Cd tiers: T1 claimed/base 25, T2 AC-estimated 14 (cdSource internal separate field, never shown to users; Cd display-only, not editable), T3 era x body medians 11. dragC null only for removed concept car (no documented dimensions, so no frontal area; Cd class-derived but dragC pending dimensions). NSX sanity: formula gives ~0.000278 vs bundle 0.000372 (accepted under Option B; regression anchors will shift when wired into the sim at the tuning pivot - not yet wired into shipped code).


## Drag implemented for the 50 (correction, 2026-12-19)

First computation pass had two bugs, both fixed: (1) six cars' dimensions are recorded in inches in the Wikipedia extraction (Cavalier, Bel Air, Nitro, Countach, SC430, Vibe) — parser is now unit-aware (mm/cm/in) and all 49 dimensioned cars yield dragC; (2) three Tier-3 era medians used unrepresentative samples (1950s median 0.28 skewed by concept cars; removed car EV-concept filter 0.195; Ridgeline sedan-dominated era median) — replaced with curated neighbour sets from the same Wikipedia drag list: Bel Air 0.36 (1950s production median), Ridgeline 0.395 (pickup rows), Raptor 0.31 (Diablo), W12 0.33 (Murcielago), removed car 0.32 (era median; dragC still null, no dimensions). Final: T1 25 / T2 14 / T3 11; dragC null only for removed car.

## aLat derivation discussion (2026-12-19, OPEN — user principle stated, sub-decisions pending)

User direction: aLat must be **modifiable** — suspension changes, tyre changes and downforce/weight all feed its calculation; it is essentially **the main handling stat**; **bh is the starting point** and the final number is derived from it. Key finding: `the-plan.md` §1.2 already specifies exactly such a derivation, triple-anchored on the NSX bundle values:

- `EH = bh + weightModifier(tuned kg) + ehBonus(fitted parts)` — already computed by `tunedStatsFor()` (weightModifier = clamp((1200−kg)/40, −12, +10), −6 more over 2000 kg; ehBonus today: tyres +1/+2/+3/+4, suspension +1.5/+3.0, front aero +0.7, rear wing +1.2, LSD +1, roll cage +2).
- `aLat = clamp(4.5 + 0.16 × EH, 6, 20) × tyreGripFactor` (plan proposes ×1.03 Sports / ×1.06 Hard / ×1.10 Medium / ×1.14 Soft, "to be added alongside the current EH bonus").
- Cross-checks vs NSX bundle (stock EH 56.4): aLat 13.52 ✓; brakeA = min(11.5 ceiling, 0.92×aLat) = 11.5 ✓; tractionCap = aLat × driveShare (RWD 0.85) = 11.49 ≈ 11.5 ✓. So brakeA/tractionCap inherit every aLat change automatically — aLat really is the main handling stat.

How each user-named input currently maps: **weight** → weightModifier inside EH (already; weight-reduction parts move kg and therefore EH automatically); **suspension** → ehBonus (+1.5/+3.0 EH = +0.24/+0.48 m/s²); **tyres** → ehBonus (+1..+4 EH) *and* the plan's separate multiplier — double-count flagged, see A2; **downforce** → aero ehBonus (+0.7/+1.2 EH = +0.30 m/s² flat total) — speed-dependent downforce is plan §1.4 optional, see A4.

Illustrative only (NOT stored/implemented; arithmetic check in scratch/dims/alat-illustrative.json): plan formula on stock 50-car sample (bh+kg from Dealer, no parts) gives aLat range 7.06 (Bel Air '57) – 17.94 (Ferrari F2007), median 10.78 — sane spread. Anomalies to decide on: very light cars get up to +10 EH from weightModifier (Concept-S2 816 kg → EH 80.6 → 17.40, above McLaren F1's 16.58; F2007 600 kg → 17.94) — the weight term may need softening/capping for aLat (A5). Dealer-wide bh range is 1–74.

Open sub-decisions put to user (recommendations in brackets): **A1** base transform keep linear 4.5+0.16·EH clamp 6–20 [keep — triple-anchored]; **A2** tyres: multiplier instead of EH bonus (cleaner) vs both (stronger, ~+23% soft) [multiplier instead]; **A3** suspension stays additive EH bonus as-is [keep]; **A4** downforce flat via aero EH bonus now, speed-dependent aLat(v) deferred [flat now]; **A5** weightModifier as-is vs softened cap for aLat [decide — see Concept-S2/F2007 inflation]; **A6** display: show aLat (in g) in Garage, derivation internal, **not directly editable — modifiable through fitted parts** (tyres/suspension/aero/weight), mirroring the Cd decisions [proposed]. Nothing implemented or stored until user settles A1–A6.

**Provenance correction (2026-12-19, user asked where 4.5 and 0.16 came from):** No derivation is recorded anywhere. The formula first appears in the 2026-12-18 Silverstone NSX-R rerun note (`scratch/CURRENT_TASK.md` line 279 / `scratch/silverstone-nsxr-lap.md`), presented without rationale, and was then carried into `the-plan.md` §1.2. Arithmetically it is a line fitted through the **single** NSX anchor point (EH 56.375 → 13.52: 4.5 + 0.16×56.375 = 13.52 exactly) with an assumed slope/intercept — infinitely many lines pass through one point, so 4.5/0.16 encode a judgement then (plausible endpoints: EH 0→4.5 m/s², EH 25→8.5 ≈0.87g, EH 50→12.5 ≈1.27g, EH 75→16.5 ≈1.68g), NOT a fit to measured lateral-g data for multiple cars. The brakeA/traction "cross-checks" do not independently validate the slope — they reuse the same 13.52. Only the NSX point is anchored; everything else is extrapolation of an undocumented slope choice. A1 therefore needs a real decision: keep the assumed slope knowingly, re-derive from several anchor cars with known lateral grip (skidpad/magazine g), or set the slope from a desired spread (top/bottom ratio).

**Assistant recommendation on A1 (2026-12-19, pending user pick): Option 3** — set the slope from deliberately chosen endpoints, keeping the NSX anchor fixed (EH 56.375 → 13.52, the one validated point; moving it via skidpad data would break bundle lap anchors and collide with the standing no-recalibration rule, and skidpad g is a different measurement definition from sim aLat). Proposed endpoints: NSX anchor + EH 75 → 16.5 m/s² (≈1.68g, top road-going cars). Solving gives slope 0.160, intercept 4.50 — i.e. the existing coefficients, but now as a documented design choice rather than an accident. Low end then reads EH 20→7.7 (≈0.79g), EH 25→8.5 (≈0.87g); clamp 20 catches only EH ≳97. Full Option 2 (harvest measured lateral-g for many cars) rejected as primary method: data sparse/method-noisy (mainly US instrumented tests), and it would move the NSX anchor; spot reality figures can sanity-check the endpoints instead. Pure Option 1 (keep unexplained) rejected: same numbers, no provenance.

## aLat implemented for the 50 (stock) + storage decision (2026-12-19)

**Decision A1 — SETTLED: Option 3.** User approved: endpoints NSX anchor (EH 56.375 → 13.52 m/s²) + EH 75 → 16.5 m/s², giving `aLat = clamp(4.5 + 0.16 × EH, 6, 20)`. **Decision A5 — settled as-is by the same rollout:** the weight term inside EH remains the existing `weightModifier` unchanged (rollout used it directly; revisit only if user asks). 

**Storage decision:** aLat is **computed on demand from the central formula**, not stored per car. Canonical implementation now in `index.html` (immediately after `tunedStatsFor()`): `ALAT_FORMULA = { intercept: 4.5, slope: 0.16, min: 6, max: 20 }` and `aLatFromEH(eh)` — verified live after refresh (56.375→13.52, 75→16.5, 20→7.7, clamps 6/20). Rationale: tuned aLat depends on tuned kg + fitted ehBonus (tyres/suspension/aero), so a stored stock value would go stale under tuning, and a future formula change is one constant edit instead of regenerating 2,322 stored values; compute cost is O(1) per car at sim/tuning-stat build time.

**Rollout dataset (audit cache, regenerable):** `scratch/dims/car50-alat.{md,json}` — stock aLat (no parts) for all 50 sample cars from Dealer bh/kg: EH(stock) = bh + weightModifier(kg), then formula. Stats: min 7.06 (Bel Air '57), median 10.78, max 17.94 (Ferrari F2007). JSON includes the formula + anchor checks. **Not wired into Race Test 2/3 yet** (still bundle NSX params; per-car sim wiring remains at the sim/tuning pivot, where tuned EH feeds `aLatFromEH`). Still open for that pivot: **A2** tyre grip factor vs ehBonus double-count, **A3** suspension magnitude (currently EH bonus only), **A4** downforce flat (current aero ehBonus) vs speed-dependent, **A6** Garage display/editability (proposed: show g, modifiable via parts only). Next after those: brakeA and tractionCap derivations (plan formulas already drafted: brakeA = min(ceiling, 0.92·aLat)×brakeFactor; tractionCap = aLat×driveShare×driveFactor).

**Decision A2 — SETTLED 2026-12-19: Option 2, multiplier only.** Fitted tyre compound multiplies aLat (Sports ×1.03 / Hard ×1.06 / Medium ×1.10 / Soft ×1.14, no upgrade ×1.0) and the tyre `ehBonus` (+1/+2/+3/+4) is **removed** from EH — no double-count. So at wiring: `aLat = aLatFromEH(tunedEH_excl_tyre_bonus) × tyreGripFactor`. Example NSX Soft: 13.52 × 1.14 = 15.41 (+14%). Code changes (drop tyre ehBonus from TUNING_EFFECTS, add tyreGripFactor via tunedStatsFor) deferred to the wiring pivot so live PP/EH displays don't shift mid-discussion; noted side effect: tyre contribution to PP drops slightly once the bonus is removed.

**Decision A3 — SETTLED 2026-12-19: Option 1, keep flat EH bonus as-is.** Sports Suspension +1.5 EH, Fully Customisable +3.0 EH (single-fit), worth +0.24/+0.48 m/s² aLat flat on any car. **Acknowledgement recorded (user):** suspension/ride-height adjustment may have further effects later — notably **weight transfer under acceleration/deceleration changing per-axle grip** (would feed tractionCap/brakeA, and ride height could interact with aero) — explicitly deferred: the current point-mass model has no load-transfer modelling (cf. plan §1.4 weight-distribution optional), and this decision does not preclude layering such effects on later.

**Decision A4 — SETTLED 2026-12-19: Option 1, downforce flat and as-is.** Front Aero Kit +0.7 EH, Rear Wing +1.2 EH → +0.30 m/s² aLat flat on any car (+2.2% on NSX). Speed-dependent downforce (aLat(v) = aLat₀ + k·v², per-car downforce class) deferred as plan §1.4 later-stage upgrade; aero grip/drag magnitudes (ΔaLat here vs ΔCd) to be tuned as a pair at the tuning pivot. Downforce does feed the aLat calculation via EH, per user's requirement.

**Decision A6 — SETTLED 2026-12-19: Option 1, show value, hide derivation, parts-only modifiable.** Garage shows aLat in g next to EH; formula internal; aLat not directly editable — modifiable only via fitted tyres/suspension/aero/weight (mirrors Cd decisions). User note: a breakdown display (Option 2) may be implemented in some version later, but users don't need every mechanism exposed now. **aLat decisions A1–A6 are now all settled.** Final spec: `EH = bh + weightModifier(tuned kg) + ehBonus(fitted, excl. tyres)`; `aLat = clamp(4.5 + 0.16×EH, 6, 20) × tyreGripFactor` (×1.0 stock / 1.03 Sports / 1.06 Hard / 1.10 Medium / 1.14 Soft). Remaining implementation (TUNING_EFFECTS tyre-bonus removal, tyreGripFactor in tunedStatsFor, Garage display, Race2/3 wiring) at the sim/tuning pivot.

## brakeA derivation discussion (2026-12-19)

Plan draft: `brakeA = min(brake-system ceiling, 0.92 × aLat) × brakeFactor` — braking is grip-limited (so tyres/aLat feed it), capped by what the brake system can do.

**Decision B1 — SETTLED 2026-12-19: Option 1, plan formula with universal stock ceiling 11.5 m/s².** NSX: min(11.5, 0.92×13.52=12.44) = 11.5 ✓ bundle anchor. Low-grip cars are tyre-limited (Bel Air '57: 0.92×7.06 ≈ 6.5), high-grip cars brake-system-limited. Per-car class ceilings (Option 3) rejected for now; pure grip-proportional (Option 2) rejected (breaks NSX anchor, F2007 would brake at 16.5).

**Decision B2 — SETTLED 2026-12-19: Option 1, Racing Brake Kit raises the ceiling only (+12%: 11.5 → 12.88 m/s²), no multiplier on brakeA.** User rationale: stronger brakes on bad-grip tyres just lock them — the kit does nothing until tyres/aLat rise (Bel Air stays ≈6.5; NSX 11.5 → min(12.88, 12.44) = 12.44, +8.2%). Consequences: the plan formula's `× brakeFactor` term does **not** apply to brakeA (the existing brakeGain 0.010 remains a PP-only factor in tunedStatsFor, untouched). Final brakeA spec: `brakeA = min(ceiling, 0.92 × aLat)` with ceiling 11.5 stock / 12.88 with Racing Brake Kit — computed on demand from aLat, never stored.

**Decision B3 — SETTLED 2026-12-19: Option 1, show brakeA in g in the Garage next to aLat, parts-only modifiable** (brake kit ceiling, tyres via aLat). User note: more brake options may be added later (better pads, booster, etc.) — such parts would layer onto the ceiling/factor at the wiring pivot; decision does not preclude them. **brakeA decisions B1–B3 complete.** Implemented alongside aLat: `BRAKE_FORMULA` + `brakeAFromALat(aLat, hasBrakeKit)` in index.html after `aLatFromEH()`; stock rollout for the 50 (audit cache) in `scratch/dims/car50-brakea.{md,json}` (ceiling 11.5; with-kit column at 12.88). Not wired into Race2/3 yet (pivot).

## tractionCap derivation discussion (2026-12-19)

Plan draft: `tractionCap = aLat × driveShare × driveFactor`, driveShare AWD 1.0 / RWD 0.85 / FWD 0.70 (NSX RWD: 13.52 × 0.85 = 11.49 ≈ bundle 11.5 ✓). The A3 acknowledgement applies here later: acceleration weight transfer onto the driven axle is what would refine driveShare — deferred, no load-transfer modelling yet.

**Decision T1 — SETTLED 2026-12-19: Option 1, plan as written — share × existing driveFactor.** Fitted drivetrain parts scale tractionCap by the same driveFactor already computed in tunedStatsFor (clutch +0.5%, flywheel +0.7%, driveshaft +0.3%, transmission +1.0% → max ×1.025; LSD currently acts via its +1 EH into aLat). NSX example: stock 11.49, fully fitted ≈11.74. One source of truth for part gains (cf. B2 where brakeGain stayed PP-only — here driveFactor does double duty in sim + PP).

**Decision T2 — SETTLED 2026-12-19: Option 1, plan table as-is — AWD 1.0 / RWD 0.85 / FWD 0.70.** RWD 0.85 is fixed by the NSX anchor; AWD 1.0 = all grip usable longitudinally. Softer (0.75) and harsher (0.65) FWD options rejected for now; the deferred weight-transfer modelling (A3 acknowledgement) is the route to revisiting these.

**Decision T3 — SETTLED 2026-12-19: Option 2, do NOT display tractionCap.** User rationale: engine position / driven layout isn't editable, so the headline determinant (driveShare) is something the user can do nothing to change — showing it would be noise. (Tyres via aLat and drivetrain parts via driveFactor still change the underlying value internally.) **tractionCap decisions T1–T3 complete.** Implemented alongside brakeA: `TRACTION_FORMULA` + `tractionCapFromALat(aLat, driveType, driveFactor)` in index.html after `brakeAFromALat()` (verified live: RWD 11.49, AWD 13.52, FWD 9.46 at NSX aLat); stock rollout for the 50 (audit cache, internal-only per T3) in `scratch/dims/car50-tractioncap.{md,json}` — sample split RWD 21 / FWD 20 / AWD 9, range 5.45–16.42 m/s², median 8.45. Not wired into Race2/3 yet (pivot). **All three derived grip variables (aLat, brakeA, tractionCap) are now fully decided with central on-demand functions in index.html.**

**Decision P1 — SETTLED 2026-12-19: powerEff calibration ratified as-is, flat 0.90 for all layouts.** `powerEff = 0.90 × tunedhp × 745.7 / tunedkg` (W/kg after drivetrain loss; plan §1.3 global constant, NSX: 176.5 × 0.900 = 158.88 ✓ bundle). Layout-dependent efficiency table (e.g. AWD 0.87/FWD 0.92) considered and rejected: unanchored for AWD/FWD (single RWD anchor), ~2–3% second-order effect, and layout already enters via tractionCap driveShare. (The layout-dependent `driveLaunch` factors in the old sector test are a launch-penalty mechanism, unrelated.)

**Decision V1 — SETTLED 2026-12-19: Option 1, sector formula as the vTop fallback.** Cars with no documented top speed (12 of the 50) derive `vTop = 250 × (stock hp-per-tonne / 200)^0.28` km/h (NSX check: 236.7 hp/t → 262.0 ✓). Documented/base-model values always take precedence (harvested tiers from the top-speed rollout); fallback values labelled derived in a separate internal field, same pattern as Cd tiers. Era×class median and power/drag equilibrium rejected (equilibrium ignores gearing — NSX 75.3 vs 72.8 m/s).

**Decision V2 — SETTLED 2026-12-19: Option 1, formula-ratio scaling for tuning.** `vTop_tuned = vTop_stock × (P_tuned/P_stock)^0.28` where P = hp-per-tonne (stock base applies whether vTop_stock was harvested or is the V1 formula fallback — fallback cars then land exactly on formula(P_tuned)). NSX turbo example: 262 × 1.038 ≈ 271.9 km/h. Pure recompute (Option 2) rejected (discards harvest), ∛ scaling (3) and fixed-stock (4) rejected. **Condition recorded (user):** this must allow potential gear tuning later — many tuning changes raise max rpm and would affect vTop anyway. Satisfied by construction: vTop is computed on demand as stock × power-ratio factor, so a future gearing/rev-limit factor (e.g. from the Fully Customisable Transmission or camshaft parts) layers on as an additional multiplier without restructuring; no such effect exists in current TUNING_EFFECTS.

**Decision V3 — SETTLED 2026-12-19: Option 2 for now — vTop NOT displayed in Garage.** User plan: a dyno page much later (with gear tuning etc.) will display vTop there. **vTop decisions V1–V3 complete.** Implemented alongside tractionCap: `powerEffFromHpKg(hp, kg)` (P1) and `VTOP_FORMULA` + `vTopFallbackKmh()` / `vTopTunedKmh(..., gearFactor)` in index.html (gearFactor parameter reserved for the future dyno/gear-tuning layer; verified live: powerEff NSX 158.88, fallback NSX 262.1, tuned example 271.8). Merged stock rollout for the 50 (audit cache): `scratch/dims/car50-vtop.{md,json}` — documented-exact 32, documented-base 5, documented-related 1 (Cavalier caveat), formula-fallback 12 (incl. F2007: 418 km/h — formula overestimates very light race cars, gearing/drag-capped in reality; known quirk of the fallback). Not wired into Race2/3 yet (pivot). **All six sim variables (aLat, brakeA, tractionCap, powerEff, vTop, dragC) now have settled derivations + central functions/datasets.**

## Wiring pivot decisions (2026-12-19)

**Decision W1 — SETTLED: Option 1, fully per-car lines/profiles.** Each car gets its own racing line optimised within its own width bounds (`W(s)/2 − carW/2 − 0.5`) and its own speed profile from that line's curvature + its vehicle params. Identical widths collapse to one line, so current all-NSX races/regression anchors are unaffected. **Caveat (user, part of the decision): compute when the race Start button is pressed, not before** — with all datasets complete there are thousands of possible combinations (tracks × cars × tuning states), so lines/profiles are computed on demand at generation time and held only in a session cache keyed by (track, car, width, vehicle params/tuning signature); nothing precomputed or stored. Longer generation with several distinct cars is acceptable (existing "Computing racing line…" indicator covers it).

**Decision W2 — SETTLED: Option 1, half-width sum for pairwise lateral separation.** Separation threshold between two cars = `(w₁ + w₂)/2 + 0.22` m (guard) and pass-lane offset from the defender's position = `(w₁ + w₂)/2 + 0.35` m, clamped to the attacker's own bounds. Physically exact (body edge to body edge) and reduces to today's constants (2.03 / 2.16 m) when widths are equal, preserving anchors. Widest-governs rejected (compounds in mixed grids).

**Decision W3 — SETTLED: Option 1, pairwise average length.** Pairwise longitudinal thresholds (alongside/commit/abort gaps, separation-pass longitudinal term) use `(len₁ + len₂)/2` in place of the global L; rendering footprint uses each car's own length. Reduces exactly to current behaviour for equal lengths. (Missing-length fallback to the 4.54 m reference remains as a general rule for any future car lacking a documented length.)

**Removal (user instruction, 2026-12-19):** the undocumented Toyota concept car that was the sole source of nulls across the sample datasets has been **removed entirely** — its dealer roster entry deleted from `index.html` (roster 2,322 → 2,321 cars, ref 2286 gone, verified live), its row removed from all 50-car sample datasets (sample is now 49 cars; dataset stats recomputed), mentions scrubbed from this file and CURRENT_TASK, single-topic search-cache downloads deleted and batch caches scrubbed. Verified: zero references remain in `index.html`, `src/`, `scratch/dims/`, `scratch/topspeed2/`, `scratch/wiki/`. The car50 filenames are retained as the sample identifier.

**Decision W4 — SETTLED: Option 1, separate generated data file in `src/` keyed by dealer `ref`.** Implemented: `src/car-physics-data.js` (`CAR_PHYSICS_DATA`, 49 sample entries: widthM/lengthM/heightM from the dragC dataset, cd + cdSource, vTopKmh + vTopTier from the vTop dataset), loaded via `<script src="src/car-physics-data.js">` alongside tracks-data.js in index.html (verified live: 49 entries, Supra/FTO spot-checks exact). Inline dealer entries unchanged. cdSource/vTopTier are internal audit fields — UI must never display them. At scale-up the file is regenerated for all 2,321 cars from the harvest pipeline.

**Decision W5 — SETTLED: Option 2, snapshot-copy at purchase.** User rationale: copying ingredients onto the owned car makes it easier to log tuning upgrades purchased for that car (its record carries its own physics). Implemented: `garageCarFromDealer()` now snapshot-copies widthM/lengthM/heightM/cd/cdSource/vTopKmh/vTopTier from `CAR_PHYSICS_DATA[ref]` when an entry exists (verified live with the Supra RZ: 1.81/4.52/1.275 m, Cd 0.33, vTop 256), plus a fill-only-missing backfill pass over already-owned cars after `loadPurchasedGarageCars()` (persisted via the existing save). Accepted trade-off: later data corrections reach owned cars only via that backfill (fill-only-missing), which is the deliberate price of the snapshot model.

**Decision W6 — SETTLED + IMPLEMENTED: TUNING_EFFECTS structural changes applied now.** Tyre entries now carry `tyreGripFactor` (1.03/1.06/1.10/1.14) instead of `ehBonus`; `tunedStatsFor()` accumulates and returns `tyreGripFactor` and `brakeCeiling` (12.88 if Racing Brake Kit fitted else 11.5, Decision B2; brakeFactor remains PP-only). Verified live on the NSX sample car: Soft tyres leave EH unchanged (56.4 → 56.4) with tyreGripFactor 1.14; brake ceiling 11.5 → 12.88 with the kit. Known consequences, accepted: tyre upgrades no longer move PP (PP flows through EH; their effect now lives in aLat, displayed once Garage wiring lands), and tyre rows in Tuning still render an EH-delta line (now +0.0) — cosmetic follow-up at the wiring pivot.

**Decision W7 — SETTLED + IMPLEMENTED: mild aero ΔCd.** Front Aero Kit `deltaCd: 0.01`, Rear Wing `deltaCd: 0.02` in TUNING_EFFECTS (total +0.03 ≈ +9% drag on a Cd 0.33 car), accumulated by `tunedStatsFor()` and returned as `deltaCd` (verified live). Pairs with the A4 grip bonuses (+0.7/+1.2 EH) as the aero trade-off; stock vTop cap itself does not fall with added drag (only the acceleration curve shapes). Also implemented now: canonical `DRAG_FORMULA` + `dragCFromCd(cd, widthM, heightM, kg)` in index.html (Decision D1: ρ 1.225, fill 0.85; CD is effective Cd = stock + ΔCd; mass = current tuned kg) — verified to reproduce the 49-car dataset exactly (Supra RZ: 0.000264).

**Decision W8 — SETTLED + IMPLEMENTED: Garage display live now.** Shared `gripGFor(tuned)` helper (after `dragCFromCd()`); Garage detail metas + spec grid and the Tuning header now show "Lat grip" and "Brake" in g (tractionCap omitted per T3; vTop omitted per V3). Verified live: NSX-R shows Lat grip 1.38g / Brake 1.17g in all three places; values computable for every car from bh/kg/tuning (no data-file dependency). Tyre upgrades are now visible to users via Lat grip (they no longer move EH/PP).

**Decision W10 — SETTLED: Option 2 (Garage-owned grid), modified per user instruction.** (a) The 49 data-complete sample cars are added to `GARAGE_CARS` in index.html as purchased, with physics ingredients snapshot-copied from `CAR_PHYSICS_DATA` (Decision W5 mechanism). (b) The original 9 sample garage cars get a `#` prefix on their **garage-data names only** (dealer entries unchanged), marking them excluded from Test 3 grid selection so they can't be picked accidentally. (c) Test 3 grid selection: per-slot dropdowns on the Test 3 page populated from garage cars whose names do **not** start with `#`. Race Test 2 untouched.

**W10 IMPLEMENTED (2026-12-19, with W9) — wired Test 3 simulator live.** Garage: original 9 sample cars `#`-prefixed in their garage literals only (verified: first 9 names hashed, dealer entries unchanged); 49 sample cars appended to `GARAGE_CARS` as purchased with snapshot physics (58 total, 49 selectable). Test 3: per-slot dropdowns (`race3GridSelEl`, populated from non-`#` garage cars, defaults = first N selectable by ref order: FTO GR '94 [1093], Supra RZ '97 [1137], …); changing a slot regenerates. `race3Simulate(bundle, seed, gridCars)` now builds per-car lines/profiles/bounds (W1, computed at generation, session caches keyed by track|width and track|width|aLat|vTop for lanes), pairwise half-width-sum separation/pass offsets (W2) and average-length thresholds (W3), per-car kappa/lane ratios; rendering uses per-car lineYs and car sizes; HUD/legend/note use selected car names. `simVehicleFor(car)` in index.html builds all six variables from snapshot/data-file ingredients with derived fallbacks. Verified: Supra veh exact vs datasets (aLat 11.30, brake 10.40, powerEff 125.3, traction 9.61, vTop 256 km/h, dragC 0.000264); 2-car Oulton (FTO+Supra) overlap scan 0 overlaps, minGap 0.90 m, max jump 0.51 m; 6-car generation ~6.5 s, 8 passes, minGap +0.22 m. **New Test 3 fixed-seed anchors (seed 0x1234ABCD, Oulton, grid [1093 FTO, 1137 Supra]): solo laps [109.43, 103.64], passes 1, blocks 2, aborts 2 (stalled 1, legs 1), minGapM 0.88.** Old NSX-variant Test 3 anchors are superseded (different grid by design); Test 2 anchors unchanged (module untouched).

**Decision W9 — SETTLED: wire the race sims now (Option 1), on the Race Test 3 page only.** User instruction: "make the simulator on a 'test 3' page". Race Test 2 remains the untouched reference (standing rule). Test 3 gets: `simVehicleFor()` built from all settled functions, per-car lines/profiles computed at Start/generation time (W1 caveat), pairwise width/length rules (W2/W3), selectable mixed grids (W10 next). Regression anchors on Test 3 will shift where pure-physics dragC replaces bundle values — to be re-baselined explicitly and recorded, not silently.

## Batch 2 harvest (2026-12-19): +50 cars harvested (99 entries), then 2 undocumented concepts removed → 97

Second 50-car batch, same guide rails as batch 1, selected as the next evenly-spaced manufacturer+core pairs disjoint from batch 1 (representative = median-year variant, tie highest hp; `scratch/dims/batch2-selection.json`). Assembly: `scratch/batch2-assemble.js`; audit datasets `scratch/dims/batch2-{dimensions-final,cd-final,vtop-final,dragc,derived}.{json,md}`. Merged into `src/car-physics-data.js` (49 → 99 entries, batch-1 entries byte-unchanged; script tag now `src/car-physics-data.js?v=4` — the platform serves the unversioned URL cached, found live: fetch returned 99 while the tag still loaded 49; bump the version on every regeneration).

Coverage of the 50:
- **Dimensions:** exact 39, base-model 9, undocumented 0. (The 2 undocumented cars — F094/S and Range Rover Stormer Concept, no published dims in any source tried — were removed entirely on user instruction; see removal note below. No nulls remain anywhere in batch 2.)
- **Cd:** Wikipedia claimed 4 (Durango 0.39, F50 0.372, Probe 0.304, MR-S via MR-2 0.35), Wikipedia base-model 1 (McLaren F1 0.32, preferred over AC's F1 GTR estimate), AC-claimed 9, AC-estimated 6, class-derived (era×body medians) 28.
- **vTop:** documented-exact 15, documented-base 12, formula-fallback 21 (`250×(hp-per-tonne/200)^0.28` on dealer hp/kg).

Adjudications worth recording:
- **Rejected:** Automobile-catalog claimed Cd 0.36 for Mercury Cougar XR-7 — that page is the 1991 XR7, the rep is the 1967 car; fell to class-derived 0.33.
- **Generation traps caught and corrected at assembly:** Gloria (Wiki first value = old gen → Auto-data Y34 1999–2004: 4865×1770×1440); Delica (Wiki values = L400-era → Auto-data D5 2007: 4730×1795×1825); New Beetle RSi (Wiki article = Ragster concept → Auto-data RSi page, widebody 1810: 4100×1810×1470); C-West Silvia (fallback article parse grabbed 1st-gen Silvia 3985×1508×1275 → Auto-data S15: 4445×1695×1285, base); Corsa Comfort '01 (fallback ranges were Corsa B → Corsa C infobox in the same article: 3817×1645×1440); Mobil 1 NSX (generation-correct picks from the NSX article's own year-tagged values: 4425×1810×1160, base); TVR V8S (M-series article, roadster height 1118, base).
- **Spec-page fills:** El Camino SS '70 and Duster '70 from Carfolio year pages (5245×1915×1382 / 4785×1806×1336 — Conceptcarz El Camino page rejected as wrong year); Roox from PakWheels (3395×1475×1675; note Wiki ML21S lists 1735 height, PakWheels table+prose both say 1675); Aurion from Auto-data XV40 (4825×1820×1470); e-tron Spyder from Audi press figures via search snippet (4060×1810×1110 — Wikipedia article and Conceptcarz page carry no spec table).
- **vTop base mismatches flagged (documented-base tier kept per batch-1 convention, values are the base model's):** C-West Silvia JGTC gets the road S15's 235 km/h (dealer 500 hp); Cougar XR-7 '67 gets 225 from a 173 hp 1998 variant; RVR gets 185 from a 120 hp variant; Delica '07 (D5 page omits top speed) gets the previous-gen L400's 165.

**Not done for batch 2 (deferred, awaiting user direction):** GARAGE_CARS additions (batch 1 added its 50 as purchased under W10; batch-2 cars have physics data but are not in the Garage/Test 3 grid yet) and sprites (user: ignore sprites for now). Scale-up to the full roster remains the eventual regenerate-at-scale step (W4). Roster is now 2,319 cars (was 2,321).

**Removal (2026-12-19, user instruction "just remove the concepts"):** F094/S '94 (ref 1898) and Land Rover Range Rover Stormer Concept '04 (ref 1984) — the two cars with undocumented dimensions/dragC — removed entirely: dealer roster entries and the F094/S manufacturer-index line deleted from `index.html`, entries removed from `src/car-physics-data.js` (99 → 97) and from all batch-2 datasets/selection (`scratch/dims/batch2-*`). Batch-2 retained counts: dims exact 39 / base 9 / undocumented 0; Cd class-derived 28; vTop base 12 / formula 21. Note: other concepts in batch 2 (e-tron Spyder, OFC-1, Le Mans quattro) were retained — their data is complete.

## Batch 3 harvest (2026-12-19): +50 cars, CAR_PHYSICS_DATA now 147 entries

Selection method reconstructed and verified exactly against batch 2 (48/48 pair positions and representatives reproduced): pairs = distinct manufacturer|core from the current dealer roster (878 pairs), sorted codepoint-wise; batch-3 pool = pairs minus batch-1 (49) and batch-2 (48 retained; the 2 removed concepts' pairs are gone from the roster) = 781; indices `round(k×(781−1)/49)`; representative = sort variants by (year asc, hp desc), take upper median. Roster still 2,319 cars. Assembly: `scratch/batch3-select.js` + `scratch/batch3-assemble.js`; audit datasets `scratch/dims/batch3-{dimensions-final,cd-final,vtop-final,dragc,derived}.{json,md}`. Script tag bumped to `?v=4` on merge (see batch-2 cache note).

Coverage of the 50:
- **Dimensions:** exact 34, base-model 15, undocumented 1 (F686/M '86 fantasy F1 car — no published dims anywhere tried, same situation as batch-2's F094/S; entry retained with null dims/dragC pending user decision).
- **Cd:** Wikipedia claimed 3 (Puma 0.34, Grand Marquis 0.37, Tesla Roadster 0.35), Wikipedia base-model 5 (S2000→AEM 0.33, Mustang→Saleen SR 0.36, BRZ→BRZ Concept 0.27, Mazda3 hatch→'07 0.31, RAV4→'05 0.31), AC-claimed 3, AC-estimated 9, class-derived 30.
- **vTop:** documented-exact 18, documented-base 17, formula-fallback 15. Needle overrides added for tuner/race reps (AEM S2000→Honda S2000 240, XJ220S→XJ220 342, Calsonic→R34 GT-R 250, Nismo S-tune→350Z 250, RX300 exact 180, Mazda3 exact-by-rule downgraded to base — BL variant for BK rep). Ultraflo Supra: Auto-data needle initially picked the A90 GR Supra (wrong car); corrected to MkIV Turbo 330hp → 250 km/h.

Adjudications worth recording:
- **Rejected wiki Cd matches:** Dodge Intrepid ES production car matched to the ESX *Concept's* 0.19 (→ class-derived); Honda Accord Euro R matched to a 2002 US Accord sedan (→ AC-estimated 0.32 for the Euro R itself).
- **Generation/variant traps caught in dimensions:** Fiat 500 Abarth (Wiki first values were the classic 500 → Auto-data Abarth hatch 3667×1627×1519); Honda Grace (first-pass article values were City hatchback → City GM6 sedan infobox 4420×1695×1470, Grace is its alias); Plymouth 'Cuda '71 (fallback grabbed 2nd-gen Barracuda values → 1970–71 infobox 4740×1902×1293); RUF BTR2 (fallback gave base Carrera 993 values → Auto-data 993 Turbo 4245×1795×1285, batch-1 documented); Saxo VTS (VTS-tagged L/W values 3737×1620); Peugeot 106 Rallye '98 (Phase II length 3678); Ford Explorer '08 (Wiki first values were the 3-door → Auto-data 5-door 4813×1832×1814, base); AEM S2000 (fallback Length text was garbage from an artillery article → S2000 infobox 4120, base); Mitsubishi Sigma (no Wiki dims → Auto-data Sigma 205hp 4750×1775×1435); BMW V12 LMR (no Wiki dims → Conceptcarz 4650×2000×1020); Saleen Mustang SR (no spec page found → 1999–2004 Cobra infobox values 4661×1857×1349, base).
- **vTop base mismatches flagged (race/tuner cars on base-model values, per convention):** AEM S2000 240 (500 hp dealer), XJ220S 342 (700 hp), Calsonic Skyline 250 (500 hp), Ultraflo Supra 250 (686 hp), Calibra Touring Car 245 (555 hp).
- **Outlier retained per rules:** Mazda Bongo AC-estimated Cd 0.65 — AC's estimate, accepted under the Tier-2 rule as in prior batches; flagged here as implausibly high for a van if Tier-2 policy is ever revisited.

**Not done for batch 3 (same deferrals as batch 2):** GARAGE_CARS additions and sprites, awaiting user direction. Remaining pool after batch 3: 731 pairs.

## Batch 4 harvest (2026-12-20): +50 cars, CAR_PHYSICS_DATA now 197 entries

Selection: same verified method as batch 3 over the 731-pair pool (indices `round(k×730/49)`), reps = (year asc, hp desc) upper median; `scratch/batch4-select.js`, selection audit `scratch/dims/batch4-selection.json`. Same size note as batches 1–3: **batch size 50, selection size 50** (selection size is a consequence of the 50 evenly-spaced picks, not an independent parameter). Roster still 2,319. Assembly: `scratch/batch4-assemble.js` (adapted from batch 3, with probe passes `batch4-vtop-pass3.js`, `batch4-dims-probe.js`, `batch4-dims-probe2.js`); audit datasets `scratch/dims/batch4-{dimensions-final,cd-final,vtop-final,dragc,derived}.{json,md}`. Script tag bumped to `?v=5` on merge.

Coverage of the 50:
- **Dimensions:** exact 29, base-model 17, undocumented 4 tier-labelled (5 cars fully null + 2 partial — see flagged list). Null/partial entries retained with nulls pending the resolution pass (autonomous-completion instruction, UPDATE 140): F687/S '87 (fantasy F1, same situation as batch-3 F686/M — retained pending user decision), Hommell Berlinette R/S '99, Hyundai Clix '01, Nissan Z Concept '01, Toyota Dyna '98 (all dims null), Autobianchi A112 Abarth '79 and Marcos Mini Marcos GT '66 (L/W documented, height null — infoboxes carry no height).
- **Cd:** Wikipedia claimed 4 (DB9 0.34, Vision EfficientDynamics 0.22, 206 0.33, Mazda6 0.27), Wikipedia base-model 1 (Escalade hybrid row 0.36, same body), AC-claimed 7, AC-estimated 6, class-derived 32. Eight AC searches (Garaiya, Dyna, MR2 GT-S, Progres, Tundra, Astra SRi, Karmann Ghia, S60 R) were search-challenged/failed — fell to class-derived; retry queued in the resolution pass.
- **vTop:** documented-exact 15, documented-base 10, formula-fallback 25 (batch 4 skews old/concept/race/kei — pooled formula share rises). New pass-3 token-widened sitemap search added to the cloned batch-3 pipeline (pass 2 alone left zero-candidate cars untouched).

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** Fiat 500F '65 (harvest grabbed 2007 Fiat 500 → classic 500 values 2970×1320×1320, base); Mercedes A160 '98 (grabbed W124 → W168 short values 3575×1719×1575, base); Nismo 270R (grabbed S13 Silvia values → Auto-data S14 4500×1730×1295, base); MR2 GT-S '94 (grabbed W30 Spyder values → SW20 4175×1695×1235, base); Nissan Bluebird '01 (parse was wheelbase-corrupt 2710×1175×1540 → Auto-data Bluebird Sylphy I 4470×1695×1445, exact); Nissan Safari '98 (wiki values rejected → Auto-data Safari Y61 4.5i 200hp 4910×1930×1865, exact — same page as the vTop match); Toyota Aristo V300 (fallback 4950mm rejected → Auto-data Aristo S16 turbo 4865×1800×1435, exact); Citroën Xsara Rally Car (garbage partial parse W1705/H4188 → Auto-data Xsara Phase II 2.0 16v 4188×1705×1405, base); Mitsubishi Colt '05, Honda Partner '06, VW Karmann Ghia '68 filled from Auto-data pages (3870×1695×1550 exact / 4570×1695×1465 base / 4140×1633×1331 base); Ford F-150 '04 from Wiki 11th-gen infobox regular-cab 6.5ft box (5380×2004; height 1930 = top of documented 73.5–76.1in range for the 4WD rep, base).
- **Rejected wrong matches:** Cd wiki needles matched Honda FR-V → Seat Leon FR and Mercedes A160 → G-Class (both → class-derived); vTop matched Ford F-150 '04 to a **Ford Focus RS** page on hp alone (305 hp, 263 km/h) → rejected to formula-fallback 225.
- **vTop base mismatches flagged (values kept, per convention):** Xsara Rally Car 220 from the 163 hp road VTS (dealer 300 hp rally car — closer than the formula's ~264); Ford RS200 215 from the 200 hp road car (dealer 300 hp); BMW Vision EfficientDynamics 180 from Auto-data (concept's claimed limit is 250 — flagged for the resolution pass).

**Not done for batch 4 (same deferrals):** GARAGE_CARS additions and sprites. Flagged items (null/partial dims ×7, Vision ED vTop, 8 challenged AC Cd searches, F687/S + F686/M removal decisions) carried into the post-completion resolution pass per UPDATE 140. Remaining pool after batch 4: 681 pairs.

## Batch 5 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 247 entries

Selection: same verified method over the 681-pair pool (`round(k×680/49)`); `scratch/batch5-select.js` (cloned from batch 4, pool excludes batches 1–4), `scratch/dims/batch5-selection.json`. Pipeline cloned batch4→batch5 via scripted transforms + per-batch adjudication edits (`batch5-{harvest-dims,dims-fallback,harvest-vtop,vtop-pass2,vtop-pass3,dims-probe,cd-t1t3,cd-ac,assemble}.js`); audit datasets `scratch/dims/batch5-{dimensions-final,cd-final,vtop-final,dragc,derived}.{json,md}`. Script tag bumped to `?v=6` on merge. **Batch size 50, selection size 50** (same note as batches 3–4).

Coverage of the 50:
- **Dimensions:** exact 34, base-model 15, undocumented 1 tier-labelled. Null/partial retained flagged: F688/S '88 (fantasy F1, third in the F686/F687/F688 series — retained pending user decision), Toyota Toyoace '98 (no Auto-data/wiki dims found), Pescarolo C60 (height null; L/W 4650×2000 from wiki).
- **Cd:** Wikipedia claimed 2 (Mustang Cobra R→Mustang 0.36, Spitfire MkIV 0.42), Wikipedia base-model 3 (Abt TT-R→TT MK1 0.34, Escort RS2000→Escort Mk6 0.36, Mazda2→2010 hatchback row 0.31), AC-claimed 3 (Neon R/T 0.35, Tiburon GT 0.342, Starion 0.35), AC-estimated 2 (Cizeta 0.35, Prelude 0.33), class-derived 40. Eight AC searches challenged/failed (DBS, Aqua, Crown Majesta, Levin, Probox, Toyoace, Jetta, S40) → class-derived, retry queued.
- **vTop:** documented-exact 15, documented-base 10, formula-fallback 25.

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** BMW 135i (harvest grabbed E46 330i Coupe 4643mm → Auto-data E82 135i 4360×1748×1408, exact); Mitsubishi Eclipse GSX '98 (grabbed Sportback H1530 → Auto-data Eclipse II facelift turbo 4385×1745×1295, exact); Lexus GS300 '98 (wiki 4950mm rejected → Auto-data Aristo S14 4865×1795×1420, base); Daihatsu Rocky (wiki article dim-less → Auto-data hard top 3840×1690×1850, exact); VW Jetta '05 (fallback parse garbage L381/W53 → A5 standard dims 4541×1781×1453, base); Fiat 500L '69 (harvest article was the modern 500L MPV 4140×1780×1660 → classic 500 family 2970×1320×1320, base; caught on review and corrected in data + audit files). GT-R LM road car keeps Skyline-article values flagged base (widebody dims unverified).
- **Rejected wrong matches:** Cd wiki needles BMW 135i → BMW 7 Series, Subaru Alcyone SVX → Alcyone/XT coupe 0.29, Eclipse GSX → 3rd-gen Eclipse row flagged "[citation needed]" in the drag list; AC-claimed Lexus GS300 (2006 XE30 page for a '98 XS10 rep). vTop matched Fiat 500L '69 to the modern 500L's page (80 hp, 167 km/h) → rejected to formula.
- **Flagged values kept per convention:** Mitsubishi Eclipse GSX vTop 170 km/h from a 218 hp Auto-data page (implausibly low for a GSX — documented-base kept, flagged for resolution pass); tiny-car formula overshoot (500L '69 formula 158 km/h on 22 hp — formula-fallback behaviour, recorded not recalibrated).

**Not done for batch 5 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 5: 631 pairs.

## Batch 6 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 297 entries

Selection: same verified method over the 631-pair pool (`round(k×630/49)`); `scratch/batch6-select.js`, `scratch/dims/batch6-selection.json`. Pipeline cloned batch5→batch6 (`scratch/batch6-*.js`) with generated fallback queries and generated probe targets from the still-null lists. Script tag bumped to `?v=7`. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 25, base-model 19, undocumented 6 tier-labelled. Null/partial retained flagged: F094/H '94 (fantasy F1), Nike One '22 (fantasy; garbage L102 parse corrected to null post-merge), Caterham Seven Fire Blade '02, Honda HSC '03, Marcos LM600 '97, Nissan R89C '89, RUF 3400S '99 (all null), Pescarolo Courage C60/Peugeot '03 (height null).
- **Cd:** Wikipedia claimed 1 (Volvo C70 0.29), Wikipedia base-model 2 (S2000 LM→S2000 0.33, Trial Celica→Celica T230 0.32), AC-claimed 3 (BMW M6 0.32, SC300 0.31, Altezza 0.28), AC-estimated 4 (DeLorean 0.34, Falcon XR8 0.35, LM600 0.45, MP4-12C 0.36), class-derived 40. Six AC searches challenged → class-derived, retry queued.
- **vTop:** documented-exact 9, documented-base 16, formula-fallback 25. Base mismatches flagged (race reps on road values, kept per convention): Impala SS NASCAR 195 (road SS page), S2000 LM 240, XJ220 Race 342, Delta Rally 220, Speed 12 LM 335, Altezza Race 230, Trial Celica 240, Kluger 180. Pescarolo C60 vTop 204 from a 551 hp Auto-data page is implausibly low for an LMP1 car — kept documented-base, flagged for resolution pass.

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** BMW M6 '05 (harvest grabbed E24 M6 4755×1725 → E63 standard dims 4863×1855×1364, base); Saleen S331 '07 (grabbed S281 Mustang coupe values → F-150 SuperCrew-based truck dims 5817×2012×1905, base); Mazda Mazdaspeed Atenza '05 (fallback grabbed Mazdaspeed3 BK hatch → Atenza GG sedan 4635×1780×1445, base); Ford Falcon XR8 '00 (probe returned FG-X 2014 pages → AU sedan 4903×1868×1494, base); VW Golf IV GTI (probe returned Golf VI pages → Mk4 GTI 4149×1735×1445, base); Daihatsu Sirion (Auto-data M2 3600×1655×1550, exact); Trial Celica (Auto-data Celica T23 4335×1735×1320, base); Ford Ranger '04 (Auto-data Ranger II double-cab 3.0 TDci 5075×1805×1745, base); Woodone GT-R and Cusco Impreza GT300 race reps on base-model dims (R35 / Impreza GD, base).
- **Rejected wrong matches:** Cd wiki needle Impala SS NASCAR → 2013 Impala (I4) row 0.296 (wrong generation), AC-claimed Nissan Caravan → Opel Omega Caravan (needle collision).

**Not done for batch 6 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 6: 581 pairs.

## Batch 7 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 347 entries

Selection: same verified method over the 581-pair pool (`round(k×580/49)`); `scratch/batch7-select.js`, `scratch/dims/batch7-selection.json`. Pipeline cloned batch6→batch7 (`scratch/batch7-*.js`) with generated fallback queries and generated probe targets. Script tag bumped to `?v=8`. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 28, base-model 22, undocumented 0 — every car filled (probe + generation overrides), no nulls in this batch.
- **Cd:** Wikipedia claimed 0, Wikipedia base-model 2 (Mugen S2000→S2000 0.33; Prius→2001 Prius row 0.29, NHW11 row for an NHW20 rep — flagged), AC-claimed 1 (Audi R8 5.2 0.362), AC-estimated 3 (FPV F6 0.35, Beat 0.38, Odyssey 0.32), class-derived 44. **AC search was heavily rate-limited this batch: 39 of 42 searches challenged/failed** (vs ~8 in prior batches) — retry queued for the resolution pass with spacing.
- **vTop:** documented-exact 14, documented-base 21, formula-fallback 15. Mismatch bases flagged: Chaparral 2D 215 (210 hp page for the 420 hp race car — kept documented-base, implausibly low, flagged), Panoz Esperante GTR-1 249, Alphard 160, e-NV200 123. Mitsubishi Stealth's Auto-data best (140 km/h on a 367 hp page) rejected as a page error → formula 243.

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** Fiat 500R '75 (modern 500 values again → classic 2970×1320×1320, base); Lexus GS400 '98 (GS430 article values → Aristo S14 4865×1795×1420, base); Acura CL Type-S (fallback width 1605 was the wheelbase → CL standard 4880×1791×1410, base); Nissan Sentra '07 (B15 values → B16 4511×1763×1506, base); Toyota Corona '98 (early-Corona values → Premio T210 4485×1695×1435, base); Toyota Prius '04 (values matched no Prius generation → NHW20 4450×1725×1490, base); Chevrolet Malibu '10 (implausible W1816/H1354 → EPII standard 4869×1855×1450, base); Suzuki Jimny '05 (SJ-generation values → JB23 3395×1475×1655, base); BMW 330i '03 (probe E90 pages → E46 4471×1739×1415, base); Dodge Viper GTS-R (probe ZB/VX pages → SR II GTS 4470×1925×1190, base); FPV F6 Typhoon (BA Falcon 4882×1868×1494, base); Mine's Lancer Evo VI (CP9A 4485×1695×1405, base); RUF 3400 S (Boxster 986 4310×1780×1260, base — same fix queued for batch-6's RUF 3400S). Probe-confirmed exact: V12 Vantage, Audi R8 5.2, Stealth R/T, Mugen S2000 (base), Sirion-class fills via fallback.
- **Rejected wrong matches:** Cd wiki needles Viper GTS-R → RT/10 roadster row 0.45, Ford S-Max → Focus C-Max row 0.29 (sister model), AC-claimed BMW 330i → 2023 330i page.

**Not done for batch 7 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 7: 531 pairs.

## Batch 8 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 397 entries

Selection: same verified method over the 531-pair pool (`round(k×530/49)`); `scratch/batch8-select.js`, `scratch/dims/batch8-selection.json`. Pipeline cloned batch7→batch8 (`scratch/batch8-*.js`) with generated fallback queries and generated probe targets. Script tag bumped to `?v=9`. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 27, base-model 22, undocumented 1. Null/partial retained flagged: Plymouth Muscle Car '71 (generic dealer name, no identifiable model — all null), Chaparral 2J Race Car '70 and Honda HSV-010 GT '10 (height null), Marcos Mini Marcos '66 (height null, L/W as batch-4 GT).
- **Cd:** Wikipedia claimed 3 (LS430 0.25, Skyline R34 0.34, 207 0.30), Wikipedia base-model 2 (Z3→Z3 M coupe row 0.37 variant-flagged, Spoon S2000→S2000 0.33), AC-claimed 0, AC-estimated 3 (Audi V8 0.33, FPV GT 0.35, Monaro 0.32), class-derived 42. AC search again mostly challenged (31/39) — retry queue grows.
- **vTop:** documented-exact 14, documented-base 14, formula-fallback 22. Mismatch bases flagged: 037 Rally 220 (road page), Mini Marcos 220 (180 hp variant page for the 90 hp rep — formula would give a similar overshoot, kept documented-base), Nismo R34 250 (road GT-R page), SX4 WRC 180 (road page).

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** Peugeot 207 GTI (harvest 206 GTI values 3835×1652 → 207 standard 4031×1748×1471, base); Acura DN-X (harvest grabbed Acura CL article → DN-X concept dims 4410×1875×1180, base, verify in resolution pass); Mazda Capella '97 (early-Capella values → GF/GW 4485×1695×1440, base); Nissan Cedric '01 (earlier-gen values → Y33 4865×1775×1435, base); Renault Laguna V6 '02 (Coupe values → Laguna II sedan 4608×1780×1440, base); Ford Mondeo '99 (probe Mk3 pages → Mk2 sedan 4471×1708×1419, base); FPV GT '04 (BA Falcon 4882×1868×1494, base); Nissan Frontier '98 (Auto-data D22 king-cab page, base); Lancia/Miata/R391/R8C/CZ-3/RX-7/Corolla E110 standard-dims overrides for race/concept reps (all base tier).
- **Rejected wrong matches:** Cd wiki needles Grand Cherokee SRT8 → Mercury Grand Marquis, Corolla Rally → Corolla wagon row, Bora → drag-list row the list itself marks "[citation needed]"; AC-claimed Mondeo '99 → 2000 Mk3 Mondeo page (wrong generation).

**Not done for batch 8 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 8: 481 pairs.

## Batch 9 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 447 entries

Selection: same verified method over the 481-pair pool (`round(k×480/49)`); `scratch/batch9-select.js`, `scratch/dims/batch9-selection.json`. Pipeline cloned batch8→batch9 (`scratch/batch9-*.js`) with generated fallback queries and generated probe targets. Script tag bumped to `?v=10`. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 31, base-model 19, undocumented 0 — no nulls (fallback wrong-article traps all caught and overridden, see below).
- **Cd:** Wikipedia claimed 6 (Vanquish 0.35, Z4 M Coupe 0.35, SM 0.339, Insight 0.28, MX-6 0.31, Huayra 0.31), Wikipedia base-model 2 (Escape→Escape Hybrid row 0.4, Mine's R34→R34 row 0.34), AC-claimed 1 (GS430 0.29, same-year page), AC-estimated 2 (Storia 0.39, Barchetta 0.38), class-derived 39. AC challenged on the last 16 searches — retry queue.
- **vTop:** documented-exact 13, documented-base 12, formula-fallback 25. Rejected to formula: Peugeot 908 (141 hp page giving 184 km/h) and VW Beetle '49 (modern Beetle page). Mismatch bases flagged: GTO LM 220, CERUMO Supra 210, Mine's R34 250, Vanquish 295 (573 hp page), Huayra 350 (864 hp page), SRT4 245 (295 hp page).

Adjudications worth recording:
- **Fallback wrong-article traps caught in dimensions:** Nissan Kure R33 GT (fallback matched the Juke article → R33 GT-R 4400×1695×1370, base); Toyota Lexus IS '99 (grabbed Toyota Ist values → XE10 IS200 4485×1725×1440, base); Toyota au CERUMO Supra (grabbed Auris values → Supra A80 4498×1811×1275, base); Lexus GS430 '01 (the recurring phantom 4950mm GS length → XS10 4865×1795×1420, base, consistent with batches 5/7 GS fixes); Chevrolet 150 '55 (length-only harvest → tri-five standard 4966×1854×1575, base).
- **Probe/standard overrides:** BMW 530i '03 (E39 4794×1800×1435, base — probe returned E60); Z4 M Coupe (E85 facelift page values, base); Maserati Ghibli '67 (AM115 4490×1745×1180, base — probe returned Ghibli II/III); Tickford Falcon (AU 4903×1868×1494, base); Motul Autech GT-R (R35 base values); Mugen NSX (NA2 4405×1810×1170, base); Peugeot 908 / Audi R8R (LMP1 standard 4610/4650×2000×1030, base); Spoon Fit (GD1 3830×1675×1520, base); Acura HSC and Honda Zest JE1 concept/kei standard dims (base); Mine's R34 probe-exact via GT-R X page.
- **Rejected wrong matches:** Cd wiki needle Mugen NSX → NSX drag-list row the list itself marks "[citation needed]"; AC-claimed BMW 530i '03 → 1993 E34 page (wrong generation), Dodge SRT4 → 2008 Caliber SRT4 page (wrong car).

**Not done for batch 9 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 9: 431 pairs.

## Batch 10 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 497 entries

Selection: same verified method over the 431-pair pool (`round(k×430/49)`); `scratch/batch10-select.js`, `scratch/dims/batch10-selection.json`. Pipeline cloned batch9→batch10 (`scratch/batch10-*.js`) with generated fallback queries and generated probe targets. Script tag bumped to `?v=11`. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 33, base-model 17, undocumented 0 — no nulls.
- **Cd:** Wikipedia claimed 5 (Integra 0.33, Astro 0.4, Concorde 0.288, Focus 0.36, Avalon 0.291), Wikipedia base-model 0, AC-claimed 3 (Z8 0.43, GS450h 0.27, Premacy 0.29), AC-estimated 6 (RS2 0.34, Tanto 0.36, del Sol 0.36, Elise 0.37, COLT 0.31, R1 0.35), class-derived 36. No AC challenges this batch.
- **vTop:** documented-exact 18, documented-base 15, formula-fallback 17. Rejected to formula: Lotus Motor Sport Elise (160 km/h page), Proto Spirra (140 km/h page), Peugeot 905 (107 hp page). Mismatch bases flagged: 330 P4 242 (road page), Astra V8 Coupe 250 (road V8 page vs 450 hp dealer), Avalon 215, Castrol Mugen NSX 308 (NC1 NSX page vs 600 hp race rep), Spoon Civic 235.

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** Lexus GS450h '06 (phantom 4950mm GS length again → XE30 4855×1825×1455, base); Toyota Super Autobacs MR-S (fallback wrong-article values → MR-S W30 3885×1695×1240, base); Toyota Celica SS-II '94 (early-Celica fallback values → ST202 4420×1695×1305, base); Toyota Hilux '05 (short single-cab values → N70 double-cab 5130×1760×1815, base, variant-flagged); Audi 100 Coupe S (sedan-article length → Coupe S 4435×1750×1420, base). Probe fills: RS2 Avant and Taurus V exact; Castrol Mugen NSX on NA1 page values (base); Spoon Civic EK9, Lotus Elise S1, Ferrari F10 2010-spec, STP Viper SRII GTS, P-Ride R33, YellowHat Supra A80, COLT Z30 pre-facelift — all base tier.
- **Rejected wrong matches:** Cd wiki needles Castrol Mugen NSX → "[citation needed]" NSX row, Spoon Civic → EP3-generation Civic row, Grand Vitara → Mercury Grand Marquis (needle collision), Celica SS-II → Celica Convertible row (wrong body); AC-claimed Charade '98 → 1986 Charade diesel page, STP Viper GT → 2015 Viper SRT page (both wrong generation).

**Not done for batch 10 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 10: 381 pairs.

## Batch 11 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 547 entries

Selection: same verified method over the 381-pair pool (`round(k×380/49)`); `scratch/batch11-select.js`, `scratch/dims/batch11-selection.json`. Pipeline cloned batch10→batch11 (`scratch/batch11-*.js`) with generated fallback queries and generated probe targets. Script tag bumped to `?v=12`. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 28, base-model 21, undocumented 1 (F090/S '90 fantasy F1 — harvest matched the FN P90 firearm article; entry retained null pending user decision, fourth in the F-series).
- **Cd:** Wikipedia claimed 3 (Thunderbird 0.31, Versa/Tiida 0.31, Yaris 0.29), Wikipedia base-model 2 (Fusion NASCAR→Fusion row 0.33, Spoon Integra→Integra row 0.33), AC-claimed 7 (NSX '97 0.32, Audi 80 0.38, Stealth R/T 0.33, XFR 0.29, GranTurismo S 0.33, Galant Super VR4 0.29 same-year page, 807 0.33), AC-estimated 9, class-derived 29. No AC challenges this batch.
- **vTop:** documented-exact 14, documented-base 22, formula-fallback 14. Stealth's bad 140 km/h page rejected again → formula. Mismatch bases flagged: Fusion NASCAR 266 (road Fusion page), Nomad Diablo GT-1 201 (Diablo road page), C-Metisse 240, Avalanche 229 (367 hp page).

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** Peugeot 306 Rallye (harvest 205 Rallye dims → 306 standard 4170×1670×1380, base); TVR Cerbera Speed 6 (Speed 12 article values → Cerbera 4280×1865×1145, base); Fiat Bravo '07 (Brava Mk1 values → Bravo Mk2 4338×1789×1498, base); Chevrolet Suburban '04 (Tahoe-short length → GMT800 long 5643×2027×1862, base); Renault Espace '03 (earlier-gen values → Espace IV 4650×1850×1760, base); Mazda Atenza '02 (4690mm length rejected → GG 4635×1780×1445, base, consistent with batch-6 fix); Mitsubishi Galant Super VR4 (earlier-gen fallback → EA/EC 4760×1780×1425, base); Nissan March '02 (K11 fallback values → K12 3820×1660×1425, base). Probe fills: Thunderbird MN12, Acura NSX-I, Versa sedan exact; 760i E65, Commodore VZ, Yaris II, XFR X250, Nomad Diablo, Speed 8, Fusion NASCAR Cup-car, Mugen Ferio EK, Toyota 7, C-Metisse width-supplied — base tier.
- **Rejected wrong matches:** Cd wiki needles Bentley Speed 8 → JCB Dieselmax record-holder row (0.147), MX-5 → MX-3 row, Mini → Focus 3-door row; AC-claimed RS4 '07 → B5 RS4 page, 760i '03 → 2026 760i page, Town Car '04 → 1986 Town Car page (all wrong generation).

**Not done for batch 11 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 11: 331 pairs.

## Batch 12 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 597 entries

Selection: same verified method over the 331-pair pool (`round(k×330/49)`); `scratch/batch12-select.js`, `scratch/dims/batch12-selection.json`. Pipeline cloned batch11→batch12 (`scratch/batch12-*.js`) with generated fallback queries and generated probe targets. Script tag bumped to `?v=13`. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 31, base-model 19, undocumented 0 — no nulls.
- **Cd:** Wikipedia claimed 5 (RSX 0.33, A2 0.28, IS F→IS row 0.28, LFA 0.31 wing-retracted, 200SX 0.33), Wikipedia base-model 0, AC-claimed 4 (840Ci 0.29, Exige Cup 260 0.434, Protege MP3 0.32, Fairlady Z Version S 0.31 same-year page), AC-estimated 4 (Trevis 0.36, Coupe 0.33, Z Turbo 0.42, Interceptor 0.48), class-derived 37. AC challenged on the last 16 searches — retry queue.
- **vTop:** documented-exact 20, documented-base 14, formula-fallback 16. Ford Model T's match (209 km/h from a 204 hp page) rejected → formula. Only Solstice GXP trips the >60hp mismatch flag (198 from a 179 hp page).

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** Nissan S14 Silvia K's (fallback S13 values again → Auto-data S14 4500×1730×1295, base); Nissan Fairlady Z '96 (240Z-generation fallback values → Z32 4305×1790×1250, base); Nissan Patrol '98 (Y60-short phantom 3650×1740×1720, same as batch-4 Safari wiki values → Y61 4910×1930×1865, base); Mazda Protege '02 (earlier-323 values → BJ sedan 4430×1705×1410, base); Chevrolet Corvette '96 (probe C6 pages → C4 4543×1803×1193, base). Probe-exact: RSX Type-S, Allroad C5, 840Ci E31, Blazer II 5-dr, Feroza hard top, Jazz II, Airtrek, Echo. Race/concept reps on base dims: Blitz/Unisia R34s, Opera S2000, DeZir, Shinari, TRD 3000GT, 200SX S14.
- **Rejected wrong matches:** Cd wiki needles Dodge Concept → Intrepid ESX Concept row 0.19, Ford Model T → Tesla Model X row 0.24, Shelby Series 1 → BMW E39 row 0.27 (all single-word needle collisions); AC-claimed Ford GT '05 → 2020 Ford GT page (wrong generation).

**Not done for batch 12 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 12: 281 pairs.

## Batch 13 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 647 entries

Selection: same verified method over the 281-pair pool (`round(k×280/49)`); `scratch/batch13-select.js`, `scratch/dims/batch13-selection.json`. Pipeline cloned batch12→batch13 (`scratch/batch13-*.js`) with generated fallback queries and generated probe targets. Script tag bumped to `?v=14`. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 28, base-model 22, undocumented 0 — no nulls.
- **Cd:** Wikipedia claimed 8 (Alfa 156 0.31, A3 0.33, C4 0.28, Croma Nuova 0.28, MX-3 0.31, Clio Mk2 0.35, Camry XV40 0.28, Tiguan 0.37), Wikipedia base-model 2 (Tahoe→2006 Tahoe row 0.39 generation-flagged, Agera→Agera R row 0.33 same body), AC-claimed 0, AC-estimated 2 (GNX 0.45, Move 0.36), class-derived 38. AC challenged on the last 25 searches — retry queue.
- **vTop:** documented-exact 15, documented-base 24, formula-fallback 11. Only Calibra Touring Car trips the mismatch flag (245 from the road page, per convention). Shelby GT350R's 180 km/h (351 hp page) is low but kept documented-base, flagged.

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** MINI Cooper '02 (classic-Mini values 3054×1410 → R50 3625×1680×1410, base); Nissan M35 (Micra article values → Stagea M35 4765×1765×1510, base); Toyota Camry '06 (earlier-gen values → XV40 4817×1829×1471, base); Honda City '08 (City Turbo II values → GE sedan 4420×1695×1470, base); Toyota TRD 3000GT '97 (2000GT article values → Supra A80 4498×1811×1275, base); Fiat Croma '05 (Croma Mk1 values → Mk2 4778×1830×1605, base). Probe fills: Mazda 121 III exact; Alfa 156, Alpina B7 (E65-based), Camaro Concept (Camaro IV values), Mugen Civic EK9, Spoon S2000 AP1, Gillet Vertigo, Toyota 88C-V Group C — base tier.
- **Rejected wrong matches:** Cd wiki needle Mugen Civic → 2001–05 Civic EP row (wrong generation); AC-claimed RS6 Avant '08 → 2023 RS6 page (wrong generation).

**Not done for batch 13 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 13: 231 pairs.

## Batch 14 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 697 entries

Selection: same verified method over the 231-pair pool (`round(k×230/49)`); `scratch/batch14-select.js`, `scratch/dims/batch14-selection.json`. Pipeline cloned batch13→batch14 (`scratch/batch14-*.js`) with generated fallback queries and generated probe targets. Stage runs were split after two tool aborts (fallback and both vTop passes checkpointed cleanly; no data lost). Script tag bumped to `?v=15`. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 35, base-model 15, undocumented 0 — no nulls.
- **Cd:** Wikipedia claimed 3 (CTS 0.31, Tiida/Versa 0.31, 307 0.31), Wikipedia base-model 0, AC-claimed 5 (A4 B6 0.31 same-gen page, Viper SRT10 0.38 ZB ACR page, 458 Italia 0.33, IS200 0.28, Evora 0.337), AC-estimated 6 (A310 0.36, GT40 0.39, G4 0.45, Lagreat 0.37, Demio 0.38, RX-3 0.48), class-derived 36. AC challenged on the last 16 searches — retry queue.
- **vTop:** documented-exact 19, documented-base 12, formula-fallback 19. Toyota Sports 800's match (198 km/h from an 87 hp page for a 45 hp car) rejected → formula. No >60 hp mismatch bases this batch.

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** Audi A4 '03 (harvest A3 3.2 values → B6 sedan 4573×1766×1429, base); Mitsubishi AIRTREK Turbo-R (China-market article values → CU Airtrek 4410×1750×1550, base, consistent with batch-12); Nissan Laurel '01 (smaller-generation values → C35 4820×1765×1445, base); VW Sharan '10 (Sharan I values → Sharan II 4854×1904×1762, base); Toyota Caldina '97 (T190 values → T21x 4495×1695×1400, base). Probe fills: Audi S3 8L facelift and TrailBlazer I exact; Viper SRT10 on ZB roadster page values (base — probe VX pages rejected as later generation), HPA R32 on Mk4 R32 dims, Mugen CR-X del Sol dims, Pennzoil GT-R on R34 dims, Saleen SR on Mustang dims, Venturi 400GT on 600 LM family dims, Concept 1 Series tii on E82 dims — all base tier.
- **Rejected wrong matches:** five Cd wiki needle collisions in one batch — Concept 1 Series tii → Vision EfficientDynamics row, Grand National → Mercury Grand Marquis row, Citroën C6 → Corvette C6 Z06 row, Daihatsu MAX → Focus C-Max row, Wagon R → Saab 9-5 Wagon row; AC-claimed Audi S3 '02 → 2025 S3 page (wrong generation).

**Not done for batch 14 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 14: 181 pairs.

## Batch 15 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 747 entries

Selection: same verified method over the 181-pair pool; `scratch/batch15-select.js`, `scratch/dims/batch15-selection.json`. Pipeline cloned batch14→batch15 (`scratch/batch15-*.js`) with generated fallback queries and generated probe targets. Script tag bumped to `?v=16`, live-verified at 747 entries. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 26, base-model 23, undocumented 1 (Tom's T020 — no source found, left null for the resolution pass).
- **Cd:** Wikipedia claimed 5 (Volt 0.281, CCX 0.32, Tigra 0.31, Matrix 0.321, 240SX 0.32), Wikipedia base-model 0, AC-claimed 4 (A5 B8 0.296, Talon ESi 0.29, Marea 0.32, Piazza 0.36), AC-estimated 1 (323 GT-R 0.42), class-derived 40. AC challenged on the last 21 searches — retry queue.
- **vTop:** documented-exact 10, documented-base 16, formula-fallback 24. LF-Ch's match (544 hp LF-Z Electrified page, 200 km/h) and Ford Lightning's match (Ronart Lightning page, 290 km/h — wrong car entirely) both rejected → formula. Only Mazda 323 GT-R trips the >60 hp mismatch flag (213 from a 142 hp 323F page, kept per convention).

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** Audi A5 '07 (harvest A3 3.2 values → B8 4625×1854×1372, base); Nissan R33 GT-R (width 1675 → 4380×1775×1360, base); Mitsubishi Legnum Super VR4 (early-Galant values → EC5W 4760×1780×1425, base); MINI Cooper-S '02 (classic-Mini values → R53 3625×1680×1410, base); VW Scirocco R '09 (Mk1 values → Mk3 4256×1810×1404, base); Amuse 380RS on 350Z dims (base); Viper GTS-R on SR II GTS dims (probe VX pages rejected as later generation, base); Civic (Racer) '97 on EK hatch dims (probe Civic VIII/X pages rejected, base); Mazda 787B and HSR II (garbage harvests → standard dims, base — HSR II knowledge-based, flagged); Nissan 240SX Type X (fallback S13 values → S14 4500×1730×1295, base); Buick Regal GS '97 (5400 mm first-values → W-body 4996×1847×1407, base — knowledge-based, flagged); Ford Lightning '03 (5911 mm SuperCrew length → 5281×2032×1943, base — flagged); Honda Legend '05 (KB1 4830×1847×1453, base — flagged); Mazda MPV '03 (earlier-gen length → LW 4661×1836×1798, base — flagged); Mazda 323 GT-R (width 1465 → 3635×1695×1375, base — flagged); Plymouth Superbird (height 1560 → 5613×1941×1320, base — flagged); Lexus LF-Ch (fallback H=W garbage → concept 4310×1790×1400, base). Probe-exact: BMW Isetta 300, Chevrolet Volt I, Nissan Terrano II/R20 5-door. Subaru Legacy GT-B on BH wagon dims (fallback garbage and probe Legacy IV rejected, base).
- **Rejected wrong matches:** Cd wiki T1 wrong-generation rows — Civic (Racer) → 1992–95 Coupe row, R33 GT-R → R34 GT-R row, Legacy Wagon GT-B → 1993–99 wagon row; AC-claimed Audi S5 '08 → 2025 S5 page (wrong generation).

**Not done for batch 15 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 15: 131 pairs.

## Batch 16 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 797 entries

Selection: same verified method over the 131-pair pool; `scratch/batch16-select.js`, `scratch/dims/batch16-selection.json`. Pipeline cloned batch15→batch16 (`scratch/batch16-*.js`) with generated fallback queries and generated probe targets. Script tag bumped to `?v=17`, live-verified at 797 entries. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 31, base-model 18, undocumented 1 (Gran Turismo Red Bull X2010 — fictional car, no source found, left null for the resolution pass).
- **Cd:** Wikipedia claimed 5 (Cobalt SS 0.324, RX-7 FD 0.31, i-MiEV 0.35, Leaf 0.29, Peugeot 406 0.32), Wikipedia base-model 0, AC-claimed 8 (A6 C5 0.34, M Coupe 0.37, DS 21 0.38, Caliber SRT4 0.407, Punto HGT 0.32, S-Type R 0.32, IS300 0.29, Corsa Comfort 0.32), AC-estimated 4 (512 BB 0.35, EK9 0.32, President 0.48, GT500 0.38), class-derived 33. No AC challenges this batch.
- **vTop:** documented-exact 13, documented-base 19, formula-fallback 18. X2010's match (250 km/h from a 952 hp page for the 1500 hp car) rejected → formula (post-merge patch; assemble-script forceFormula splice had missed, corrected in data + audit files). Base mismatches kept per convention: RX-7 A spec LM (255 from 280 hp road page vs 570 hp dealer), Buick Special (234 from 220 hp page), Europa (230 from 203 hp page), Cobalt SS (225 from 147 hp page).

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** Audi A6 '03 (harvest A3 values → C5 4796×1796×1440, base); Nissan Nismo 400R (fallback Skyline width 1675 → R33 GT-R 4380×1775×1360, base); Loctite Zexel GT-R JGTC '00 (fallback 4400×1665 → R34 GT-R 4600×1785×1360, base); Eunos Cosmo (fallback 4140 mm values → JC 4780×1775×1335, base); Toyota Mark II '98 (harvest 4320×1610 → X100 4430×1695×1405, base — knowledge-based, flagged); VW Polo GTI '01 (probe Polo V pages and fallback 4384 mm rejected → Mk4 3897×1640×1425, base). Probe-exact: Audi S8 D2 (5034×1880×1418), Chevrolet Cobalt Coupe SS (4580×1725×1415). Knowledge-based base dims: RUF RGT 4430×1770×1300 (996-based), Chrysler 300C 5023×1880×1476, Buick Special height completion 1341 — all flagged for resolution-pass spot-check. Amuse CarbonR on fallback 350Z dims (base); Lotus Europa '99 kept on Europa S article dims, flagged.
- **Rejected wrong matches:** Cd wiki needles Roadster RS → Tesla Roadster row, Speedster → Eco-Speedster concept row (0.20), Renault 5 Turbo → Ford Escort row, Sienna → citation-needed row; AC-claimed Audi S8 '98 → 2014 S8 page and Honda Crossroad '07 → 1995 Crossroad page (different vehicle, same name).

**Not done for batch 16 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 16: 81 pairs.

## Batch 17 harvest (2026-12-20, autonomous run): +50 cars, CAR_PHYSICS_DATA now 847 entries

Selection: same verified method over the 81-pair pool; `scratch/batch17-select.js`, `scratch/dims/batch17-selection.json`. Pipeline cloned batch16→batch17 (`scratch/batch17-*.js`) with generated fallback queries and generated probe targets. Script tag bumped to `?v=18`, live-verified at 847 entries. **Batch size 50, selection size 50.**

Coverage of the 50:
- **Dimensions:** exact 31, base-model 17, undocumented 2 (Chrysler Atlantic concept and Red Bull X2011 — no source found, left null for the resolution pass).
- **Cd:** Wikipedia claimed 3 (S2000 0.33, 370Z 0.30, Sequoia 0.35), Wikipedia base-model 0, AC-claimed 2 (A8 D3 0.27, Vectra C 0.28), AC-estimated 3 (Sport quattro 0.42, M1 0.37, 599 GTB 0.35), class-derived 42. AC challenged on the last 28 searches — retry queue.
- **vTop:** documented-exact 12, documented-base 20, formula-fallback 18. Ford Indigo's match (160 km/h from an 85 hp page for a 435 hp car) and Mini Cooper '98's match (195 km/h from a 110 hp page for a 63 hp classic Mini) rejected → formula. Base mismatches kept per convention: Amuse S2000 (240 from 242 hp page), Challenger '72 (190 from 245 hp page), HKS Silvia RS2 (235 from 250 hp S15 page vs 450 hp dealer), Mark X Zio (190).

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** Mazda 323F '93 and Familia '98 (both harvested 3635×1465×1340, width rejected → BA 3635×1695×1375 and BJ 4430×1705×1410, base — 323F knowledge-based, flagged); Shelby GT350 '66 (harvest S197 values → 4689×1882×1313, base — knowledge-based, flagged); HKS/Nissan R33 Drag GT-Rs (fallback width 1675 → R33 GT-R 4380×1775×1360, base); HKS Silvia RS2 (fallback S13 values → S15 4495×1735×1275, base). Probe-exact: Dodge Challenger 7.0 Hemi E-body (4859×1933×1293), Nissan Pixo (3565×1600×1470). Knowledge-based base dims: Dodge Charger '71 B-body 5164×1956×1369 (probe hits were modern generation), Cadillac Cien 4473×1979×1092 — flagged. Mini Cooper '98 kept on Rover Mini classic dims via fallback (base).
- **Rejected wrong matches:** Cd wiki T1 citation-needed row for 350Z → class-derived.

**Not done for batch 17 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 17: 31 pairs.

## Batch 18 harvest (2026-12-20, autonomous run): +31 cars (FINAL partial batch), CAR_PHYSICS_DATA now 878 entries — ROSTER COMPLETE

Selection: generalised scheme over the final 31-pair pool (idx = round(k×30/30), selection size 31); `scratch/batch18-select.js`, `scratch/dims/batch18-selection.json`. Pipeline cloned batch17→batch18 (`scratch/batch18-*.js`) with generated fallback queries and generated probe targets. Script tag bumped to `?v=19`, live-verified at 878 entries = all 878 dealer pairs (49 batch-1 + 48 batch-2 after 2 concept removals + 50×15 batches 3–17 + 31 batch 18). **The car physics harvest programme is complete:** every dealer pair now has dimensions (except flagged nulls below), Cd, and vTop in `src/car-physics-data.js`.

Coverage of the 31:
- **Dimensions:** exact 20, base-model 10, undocumented 1 (Polyphony Digital Formula Gran Turismo — fictional, left null for the resolution pass).
- **Cd:** Wikipedia claimed 3 (TT MK1 0.34, California 0.32, RX-8 0.31), Wikipedia base-model 0, AC-claimed 1 (Esprit Sport 350 0.35, same-car page), AC-estimated 4 (DB5 0.45, Mira TX 0.38, Dome Zero 0.35, Gallardo LP560-4 0.36), class-derived 23. AC challenged on the last 20 searches — retry queue.
- **vTop:** documented-exact 6, documented-base 13, formula-fallback 12. Shelby Cobra 427's base match (280 km/h from a 390 hp page vs 485 hp dealer) kept per convention, flagged. No wrong-car matches forced this batch.

Adjudications worth recording:
- **Generation/variant traps caught in dimensions:** Mazda RX-8 (harvest RX-7 FD values → SE3P 4430×1770×1340, base); Chevrolet Corvair Monza '64 (harvest Monza GT concept values → EM 4572×1712×1300, base — knowledge-based, flagged); Mazda 626 '97 (earlier-generation values → GF 4610×1770×1405, base — knowledge-based, flagged); Subaru Forester XT '04 (SJ-generation height → SG 4450×1735×1600, base — flagged); Nissan Daisin Silvia GT (fallback S13 values → S15 4495×1735×1275, base); Mugen Accord Wagon '98 (fallback CD sedan values → CF wagon 4755×1775×1460, base — flagged); Tom's X540 Chaser (fallback earlier-Chaser values → X100 4715×1760×1405, base — flagged). Probe-exact: Aston Martin DB5 (4572×1680×1346). Knowledge-based base dims: Honda Dualnote concept 4490×1830×1300 — flagged.
- **Rejected wrong matches:** Cd wiki T1 wrong-generation/body rows — M3 GTR → M3 Convertible row, Forester XT → 1997–2002 SF row, Passat R36 → Passat CC row (all → class-derived).

**Not done for batch 18 (same deferrals):** GARAGE_CARS additions and sprites. Remaining pool after batch 18: 0 pairs — car harvest complete. Next: tracks programme (Cadwell resume), then the resolution pass over all flagged items.

## Full-roster completion (2026-12-20): remaining 1,441 cars, CAR_PHYSICS_DATA now 2,319/2,319

Batches 1–18 covered 878 cars (the evenly-spaced pair representatives). This pass completed the remaining 1,441 dealer variants so every one of the 2,319 roster cars carries ingredients (widthM/lengthM/heightM, cd + cdSource, vTopKmh + vTopTier); script tag bumped to `src/car-physics-data.js?v=20`. The original 878 entries are byte-value-identical (verified field-by-field live).

Assignment tiers for the 1,441 (all under the settled fallback rules above):
- **Dimensions:** strong-sibling base-model 1,210 (same model family, closest year/hp among already-harvested cars); Wikipedia generation-infobox 163 (year-matched infobox only, plausibility-gated); targeted/propagated overrides 68 (same-chassis harvested siblings, targeted fetches for W210/E65/206/C1/C3/C208/W202/W211/E46/E60 etc., and corrected mis-parses — e.g. CLK road cars initially matched to CLK-GTR dims, 206 RC to the 908 RC concept, ML63 to CLK dims); null 5 (Dodge Charger Concept '99, Nike One '22, Red Bull X2010 + Prototype, Mercedes Biome — no reliable published dims, same precedent as the earlier nulls; sim falls back to reference footprint).
- **Cd:** sibling value 1,274, Wikipedia claimed 13, era×body class-derived medians 154 (medians computed from the done class-derived set; values rounded to 2–3 dp). Final roster tiers: class-derived 1,637, ac-claimed 180, ac-estimated 204, wikipedia 238, base-model 60.
- **vTop:** documented-base 1,095 (83 Wikipedia top-speed mentions within ±25% of the formula value, 1,012 same-model sibling values with hp within 15%), formula-fallback 346. Final roster tiers: documented-base 1,367, documented-exact 272, formula-fallback 679, documented-related 1. Known formula quirks retained per precedent (Escudo/X2010/F1 cars 416–530 km/h, all labelled formula-fallback).
- **Whole-roster null dims:** 27 (22 pre-existing + the 5 above).

Caveats, honestly stated: sibling base-model dims are model-level values (trim/generation neighbours), and Wikipedia infobox dims are generation-level (a sedan-biased cell can stand in for a coupe variant by 2–5 cm). This is the same base-model tier the batches used, applied at roster scale; per-variant exact dims would need the batch-style Auto-data adjudication for each of the 1,441. The tier labels that are stored (cdSource/vTopTier) remain truthful; dimension provenance is not stored per car (existing schema), so base-model vs exact dims are indistinguishable in the file — the counts above are the audit record.

Verified live after merge: CAR_PHYSICS_DATA 2,319 entries, 0 dealer refs missing, `simVehicleFor()` finite for all 2,319 cars, purchase snapshot (`garageCarFromDealer`) copies ingredients for newly completed cars (Supra RZ '97 ref 1001 spot-checked), Garage selectable count unchanged (50 — GARAGE_CARS/sprite wiring remains deferred per IDEAS §12; newly completed cars enter the Garage only via Dealer purchase, which now snapshots their ingredients).

**Not done (unchanged deferrals):** GARAGE_CARS additions for batches 2+ and sprite generation. Next: tracks programme resume, then the resolution pass over flagged items from all batches.

## Removal of incomplete-dataset cars (2026-12-20, user instruction)

34 cars whose datasets were incomplete (27 with null width/length, 7 more with null height only) were **removed entirely** at the user's instruction ("delete the cars that dont have complete data sets, remove all record of them so they don't cause issues later"): dealer roster entries deleted from `DEALER_VEHICLES` in `index.html`, entries deleted from `src/car-physics-data.js` (script tag bumped to `?v=21`), manufacturer blocks/index entries deleted where a manufacturer was left empty (10 makes) and index counts decremented elsewhere; two pre-existing manufacturer-index drifts fixed at the same time (one make's count corrected, one orphaned index entry deleted). Roster is now **2,285 cars / 101 manufacturers**, `CAR_PHYSICS_DATA` 2,285 entries, **zero incomplete entries remain** (every remaining car has width/length/height, Cd and vTop; verified live: dealer/physics parity 0 missing both ways, `simVehicleFor()` finite for all 2,285, manufacturer index fully consistent). None of the removed cars was in `GARAGE_CARS` or had a sprite, so Garage/Test 3 selection is unaffected. Per the user's instruction no per-car record of the removed cars is kept in shipped files; the tier counts above describe the roster as completed, before this removal.

## vmax (vTopKmh) per-variant re-check (2026-12-20, user instruction)

User request: manually re-check vmax per model spec, because the completion pass assigned many values at family level (the example given: a base Civic and a Type R shared one figure). Triage confirmed the problem at scale before any changes: 132 manufacturer|core groups shared a single vTop across a ≥25% hp spread (878 cars), worst being every Civic — 80 hp 1500 CX through 225 hp Type R — at 220 km/h.

**Method.** All 22 Auto-data sitemaps (57,730 variant URLs) were indexed; per car, candidates were matched by make + model slug, hp (slug hp within 30% for listing), displacement and trim tokens, then the candidate pages were fetched and parsed (production years, page hp, "Maximum speed"). A value was accepted as **documented-exact** only when the page's production years contain the dealer year, page hp is within 12% of dealer hp, and there is no diesel/petrol, body-style or formula-outlier (>38% vs the V1 formula) mismatch. Candidates were tried in score order (fallthrough over each car's top-8, then a widened rescue match for matcher blind spots such as Miata=MX-5 and Alcyone=SVX), plus a second family-pool pass (every Skyline/Silvia/Lancer/Impreza/RX-7/Celica/Corvette/MX-5/Alfa page) and manual slug-verified overrides. Same-value accepts left the entry untouched. Race/tuner/concept reps keep the **documented-base** tier even when their value was updated from the underlying road car (precedent from batches 1–18). Script tag now `?v=23`. Audit datasets are in `scratch/vmax-*.json` (roster export, candidates, per-round adjudications, changes lists).

**Result.** 963 road cars were matched to an exact-variant Auto-data page (910 kept after audit + 53 in the final fallthrough, of which a further audited subset was applied); across the two merges **561 car-values changed**. Roster tiers: documented-exact **272 → 720**, documented-base 1,363 → 1,007, formula-fallback 649 → 557, documented-related 1 (unchanged). Biggest corrections include: Nissan GT-R (R35) cars 211 → 310/315 (the 211 was inherited from an unrelated sibling), Lamborghini Nomad Diablo GT-1 201 → 338 (Diablo GT page, base tier), Alfa 8C Competizione 210 → 290, Corvette C6/Z06/ZR1 cars 254 → 306/330, Mazda MX-5/Miata/Eunos cars 140 → 197–213 (and Eunos Roadsters 230 → 185/205), Ford Mustang GT '99 280 → 220, Honda Z '02 187 → 130 (formula → documented), Toyota Soarer 2.5GT-T 210 → 260. The Civic family now reads per variant: 1500 CX '79 → formula-fallback (no documented figure exists on any source tried; the Auto-data Civic I pages are spec-less stubs), base Si/Sedan trims 207–220, EK9 Type R 225, EP3/FD2-era Type R 235, Spoon/Mugen EK9 reps harmonised to the EK9 base value.

**Audit rejects (wrong-car/trim matches caught and reverted to the previous value).** Discordance checks (model-number tokens, series numbers, displacement, core-token presence) flagged and removed ~55 provisional accepts before merge, including: RX-7s matched to a Mazda 929 page, Peugeot 406 → 306 page, Alfa 156/166 → 164/145/Spider pages, BMW 1 Series Concept → 535i page, FJ Cruiser → Land Cruiser/Prado pages, RX-8 → RX-7 page, Mercedes SL/CL/S/C-class cars → ML-Class pages (make-token collisions), Toyota Supra Turbo → Soarer page, Nissan 300ZX → Skyline R34 page, Mercedes SLR neighbours → CL65 page, and the Evolution IV Auto-data page (180 km/h — inconsistent with every other Evolution page; left at the sibling value and flagged unresolved). Borderline year±1 candidates were **not** auto-accepted (generation-boundary traps dominated: R33s matching R31 pages, etc.); a few were applied manually as documented-base where the slug was variant-correct (MX-5 1.8 '93, DB9 '03, 147 GTA '02, Civic '05).

**Residuals, honestly stated.** 557 cars remain formula-fallback and 1,007 documented-base. The documented-base remainder is mostly (a) race/tuner reps on road-car values (settled convention), and (b) families whose Auto-data variant pages are spec-less stubs or absent: S13 Silvia (all S13 pages stub), R32/R33 Skyline NA GTS trims (pages stub; GT-Rs confirmed at 250, 25GT Turbo corrected 250 → 230, 350GT 250 → 230), pre-1990 classics (Stratos, early Beetles, GNX), kei cars whose JDM pages carry no top speed (Wagon R/MR Wagon turbo pages stub — 160–195 km/h formula/sibling values retained and flagged), FJ Cruiser (all pages stub), Pajero Evolution (page stub). A handful of individual values are knowingly still estimates under their existing tier labels pending a sourced figure: Altima '07 (180 vs Auto-data's implausible 235), MX-3 (197 kept over Auto-data's 230), Impreza WRX '08 (240 formula kept over Auto-data's governed-looking 209). Dimension/Cd fields were not touched by this pass (verified: only `vTopKmh`/`vTopTier` changed).

**Snapshot caveat (Decision W5, unchanged).** Owned Garage cars keep the vTop snapshot taken at purchase; this re-check updates `CAR_PHYSICS_DATA` only, so already-purchased cars will not pick up corrected values (the fill-only-missing backfill does not overwrite). The 50 selectable sample Garage cars are unaffected in practice (batch-1 values).

Verified live after the final merge: 2,285/2,285 dealer/physics parity, 0 missing vTop, `simVehicleFor()` finite and positive for all 2,285 cars, Garage 58 total / 50 selectable unchanged, no page errors.

## Evening cross-check (2026-12-20, user instruction): all evening values vs independent sources

User requests: sanity-check **all** values updated that evening (not just vmax — the whole completion pass plus the vmax re-check) against separate sources; Wikipedia banned as a check source; on disagreement, find a third source as decider; if none matches, defer the value unchanged to a manual-confirmation list for the user.

**Scope.** 1,491 cars (union of the surviving completion-pass cars and the 561 vmax-changed cars: sibling provenance 1,210 / Wikipedia 163 / override 63 / pre-existing+vmax 55), all five fields each (width, length, height, Cd, vTop).

**Method.** Source 2 = Auto-data variant page matched by model tokens + production years + hp (802 exact / 232 base matches; 457 unmatched), except for the 561 Auto-data-sourced vTop values where Source 2 = Carfolio. Automobile-catalogue was tried as an alternative source/decider throughout but returns Cloudflare 403 via the fetch proxy, so it could not be used. Agreement tolerances: width ≤15 mm, length ≤20 mm, height ≤20 mm, Cd ≤0.02, vTop ≤5 km/h (borderline ×2 tolerance keeps the current value without a decider). Beyond tolerance, Carfolio spec pages (1,273 fetched/parsed) acted as decider: 2-of-3 consensus decides, changes apply only on consensus. Race-rep dimensions/Cd and race/tuner vTop disagreements, and body-variant mismatches against the decider page, defer rather than change. Two further decider rounds followed for unresolved multi-car clusters: "supp3" (independent third sources for 24 clusters of ≥3 cars — Nissan official heritage specs, carfromjapan, ultimatespecs, conceptcarz, autoevolution, encycarpedia, fastestlaps; Gran Turismo fandom wiki excluded as circular) and "supp4" (ultimatespecs/encyclopedia/etc. deciders for 66 no-Carfolio-decider vehicle groups, 39 pages fetched; search-engine rate limits blocked the Mercedes-Benz, Pajero, Prelude, Honda Civic and RX-7 groups). Script tag now `?v=25`.

**Result — 448 field corrections on 276 cars applied** (width 174, length 146, height 110, Cd 10, vTop 8), each on 2-of-3 consensus; vTop-tier after: documented-exact 722, documented-base 1,005, formula-fallback 557, documented-related 1; Cd `cdSource:"carfolio"` now on 10 cars. Biggest genuine sibling-assignment errors fixed include: Opel Corsa OPC length 4.83 → 4.04 m (was Insignia-sized), Honda CR-X '83 length 4.228 → 3.675 m, Citroën Xsara VTS length 3.737 → 4.167 m, Mitsubishi Pajero Evolution height 1.395 → 1.915 m, Nissan S13 Silvia width 1.73 → 1.69 m, Mazda MX-5 '89 vTop 140 → 188 km/h, Mazda RX-7 '78 vTop 255 → 185 km/h, Nissan GT-R Cd 0.31 → 0.27. Per-field outcomes over the 1,491-car scope (confirmed / borderline-keep / decider-kept-current / **changed** / deferred / no-second-source):

| Field | Confirmed | Borderline | Decided (kept) | Changed | Deferred | Unchecked |
|---|---|---|---|---|---|---|
| Width | 704 | 93 | 39 | **174** | 264 | 217 |
| Length | 540 | 164 | 34 | **146** | 391 | 216 |
| Height | 685 | 228 | 40 | **110** | 202 | 226 |
| Cd | 165 | 126 | 0 | **10** | 66 | 1,124 |
| vTop | 362 | 49 | 2 | **8** | 147 | 923 |

**Deferred — 1,070 field values on 806 value-clusters, left unchanged** for manual confirmation (full grouped list presented to the user with this change; machine-readable `scratch/deferred-manual-list.json`). Reasons: Carfolio is the second source and no third source decided (413 at first adjudication), no Carfolio decider page found (600, partially retried in supp4), decider matched neither (119), race/tuner guards. Two egregious known-wrong values sit here because no decider page was obtainable: Mitsubishi Pajero '04/'08 (refs 3023, 3259) still carry Pajero Mini dims 1.395×3.295×1.630 vs Auto-data's exact-match 1.875×4.280×1.845, and Mercedes-Benz SLS AMG / Stealth (refs 2522, 2525) still carry Ford Model T-era dims 1.676×3.404×1.860 (+ Cd 0.286) vs Auto-data's 1.939×4.638×1.262 (Cd 0.36). **Lancer Evolution vTop special case:** Auto-data + Carfolio both list the JDM-limited 180 km/h for 14 Evo IV–VII cars (refs 1101, 1313, 1314, 1435, 1436, 1546, 1547, 1789–1792, 1795, 2131, 2132) while the rest of the roster sits at 250/253; third sources read ~241 km/h (150 mph). All 14 are held in the deferred list rather than auto-applied, pending the user's convention choice.

**Residuals, honestly stated.** Cd has no second source at all for 1,124 of 1,491 cars and vTop for 923 — those class-derived/formula values stand as labelled estimates (unchanged, not deferred, since nothing disagreed). Supp4's search rate-limiting left the worst single-car groups (Pajero, SLS) without a decider attempt outcome; their Auto-data values are recorded in the deferred list ready for one-click confirmation.

**Snapshot caveat (Decision W5, unchanged).** Corrections update `CAR_PHYSICS_DATA` only; already-purchased Garage cars keep purchase-time snapshots.

Verified live after regenerating: 2,285/2,285 dealer/physics parity, 0 missing/invalid values, `simVehicleFor()` finite for all 2,285 cars, Garage 58 cars unchanged, no page errors. Audit datasets: `scratch/evening-scope.json`, `scratch/evening-ad-match.json`, `scratch/autodata-parsed.json`, `scratch/carfolio-parsed.json`, `scratch/crosscheck-evening.json`, `scratch/evening-corrections.json`, `scratch/deferred-manual-list.json`, `scratch/supp3-*.json`, `scratch/supp4-*.json`, `scratch/crosscheck-final-stats.json`.

## Deferred cluster review (2026-12-20, user-confirmed): all 806 clusters decided, 1,002 fields applied

The 1,070 deferred values (806 clusters) were reviewed cluster-by-cluster with the user, then in bulk at the user's direction ("run through the list and ask me all the questions at the end", then "resolve via AI where possible first"). Outcome: **1,002 fields changed on the roster (68 keep-decisions needed no change)**, bringing total corrections in `scratch/evening-corrections.json` to 1,450 fields on 780 cars. By field: width 258, length 351, height 188, Cd 61, vTop 144.

Method, in order: (1) 37 clusters decided individually with the user, one at a time (incl. the Lancer Evolution vTop special case: Evo IV 240, V 230, VI/VII 240, rally cars 210/220/230 — user-confirmed against Gemini; Viper GTS-R Cd 0.45 user-confirmed). (2) Bulk documentary pass over the remaining 769 clusters: Auto-data preferred, then Carfolio, with guards keeping the current value where a sole documentary source differed implausibly (wrong-generation page match) — 484 clusters. (3) The 285 clusters where no pair of sources agreed within tolerance were flagged, then resolved with AI assistance (Perchance `generateText`, temporarily imported then removed): AI corroborating a documentary value → documentary value; AI landing between candidates → AI value; a small number of generation overrides where AI had flattened to a different generation's specs and the documentary value matched the known correct generation (e.g. MR2 AW11/ZZW30 lengths, '60 Corvette length). AI-decided Cd values are labelled `cdSource:"llm-decider"` and AI-decided top speeds `vTopTier:"llm-decider"` (both internal audit fields, never displayed); documentary-decided values keep `carfolio`/`ac-estimated`/`documented-base` provenance as appropriate.

**Field-importance rulings recorded during the review (user):** length is low-importance (it only sets the overtaking footprint in the sim; ~10 cm tolerance acceptable) — length clusters were decided on documentary/AI calls without extended deliberation. Cd/drag is likewise marginal in effect (feeds Race Test 3 acceleration only, for selected grid cars, with top speed separately capped by vTop data) — roughly-right is sufficient, wild outliers are not.

**Known-wrong values from the cross-check are now fixed** by this pass, including Pajero '04/'08 dims (refs 3023/3259: now 1.79×4.28×1.845 and 1.815×4.695×1.9 respectively, split per year) and SLS AMG Stealth (ref 2525: 1.939×4.638×1.262).

**Tiers after this pass:** documented-exact 709, documented-base 1,030, formula-fallback 512, llm-decider 33, documented-related 1. Cd sources now include `carfolio` on 38 cars and `llm-decider` on 14.

Verified live after regenerating (`?v=26`): 2,285/2,285 dealer/physics parity, 0 missing/invalid values, `simVehicleFor()` finite for all 2,285 cars, Garage 58 cars unchanged, spot-checks pass (Evo VI vTop 240, Viper GTS-R Cd 0.45/H 1.15, Silvia Spec R width 1.745, RX-8 vTop 235, Celica T230 length 4.335, Integra DC2 length 4.38, MR2 AW11 length 3.925, R33 length 4.72). Audit: `scratch/deferred-decisions.json` (all 806 decisions with rationale), `scratch/deferred-manual-list-preapply-backup.json` (the 1,070-entry deferred list as reviewed), `scratch/bulk-flags.json`, `scratch/ai-plain-raw.json`. The deferred list itself is now empty. Snapshot caveat (W5) unchanged: owned cars keep purchase-time values.
