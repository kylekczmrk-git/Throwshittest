# Track pipeline — README & centreline registration method

Persistent home for the reconstructed T1–T9 track pipeline (Stages A–E over OSM + satellite
imagery) and for hard-won registration know-how. **Scratch loses files between sessions; anything
important lives here under `src/tools/track-pipeline/`, never only in scratch.**

- Pipeline: `pipeline.js` (single async-body script). Run it through the eval wrapper in its
  header: read the file text, `eval("(async () => {" + txt + "})")`, await the runner. Per-track
  constants at the top (`TRACK_ID`, `CENTRE`, `WORK_DIR`, `TILE_Z`, `CLASSIFIER`,
  `REG_OFFSET_OVERRIDE`) are edited/regex-replaced per run.
- Physics lib: `ppsim-lib.js` (persistent copy; pipeline prefers this path, falls back to scratch).
- Per-track work dir: `work/<track-id>/` (`acc.json` OSM raw, `centreline-plan-stageA.json`,
  `registration.json`, `width-measurements.json`, QA crops).
- Before editing `pipeline.js` for a new registration experiment, copy it to
  `pipeline-backup-<label>.js` (existing: preaffine, affine1, dp1, chamfer1, anchor1…anchor6).
- Bundle contract: RT3 reads only the σ5 centreline + clamped width profile
  (`src/race-test-3-readme.md` §5). Full bundle schema is written for every new bundle (Q2);
  RT3/UI wiring is deferred until the tracks programme ends (Q7).

## Status note — Sandown parked (2026-12-23)

User instruction: *"record how to do this, we are putting this aside for a moment however it is
important later."* Sandown Raceway is **parked, BLOCKED at T5**, bundle
`src/data/sandown-raceway-simulation.json` retained on disk but **not counted complete (82 stands)
and not wired into RT3**. This README is the record of how the fix was done, so Sandown (and the
same displacement problem on other tracks) can be resumed later from the checklist at the end.
Do not resume Sandown fixing until the user reopens it.

---

## The registration problem (why this method exists)

The OSM `highway=raceway` way is **not always on the asphalt ribbon**. At Sandown it is displaced
by a smoothly varying field along the lap: about −20…−28 m on the pit straight, +24…+29 m on the
south straight, +44…+84 m on the eastern side, −17…−25 m at the NE/NW corners (signed along the
left-of-travel normal). A single global translation/affine cannot fix a field that changes sign
around the lap. Worse, parallel false bands (the tan horse gallop, service roads, pond, pit
aprons) pass a naive "dark pixel" test, so blind band-centring and chamfer scoring lock onto the
wrong band.

## Recipe — in order

### 0. Full-precision metre frame (never round the centroid)

Project OSM lat/lon to local metres with `KX = R·cos(lat0)`, `KY = R` (R = 6371008.8 m), and store
`frameRT3` with lat0/lon0 rounded only to 1e7. **Rounding lon0 to 3 decimals caused a ~40 m
east–west shift at Sandown** (145.1674531 → 145.167 is 0.00045° ≈ 39.7 m; 0.001° of longitude is
≈88 m at the equator, ≈70 m at 38°). Original-programme bundles (e.g. Sebring) store full
precision too. Symptom of this bug: every overlay/tick is off by a constant ~40 m in one axis
while track *shape* looks right.

### 1. Stage A — verify the cycle is on the main ways

Build the closed cycle from OSM raceway ways, then verify it follows the main track ways exactly
(point-to-segment distance ≈ 0 to the main ways at all nodes) — do not assume a DFS wrong-branch
error. Direction/start evidence hierarchy (Q3): OSM pit-lane/oneway + satellite first; then
overlay vs known track maps with start/finish marked; automated best-guess UNVERIFIED only as a
genuine last resort. Sandown: anticlockwise (unanimous main-way oneway vote), start s=0 by
pit-lane midpoint projection.

### 2. Control test — decide whether imagery or the OSM way is wrong

Before shifting anything, test public roads near the track: perpendicular scans across OSM road
midpoints, band centre vs OSM line (Sandown control: 10 roads, 2,018 ways fetched, median offset
≈3 m). If public roads align to the imagery, **the imagery/frame is true and the raceway way is
the displaced one** — fix the centreline, never warp the imagery. This test is what killed the
"imagery is shifted" hypothesis at Sandown. (Tile order in Esri URLs is
`/tile/{z}/{ty}/{tx}` — row before column. Pipeline uses z17; z18 tiles near Sandown return
"Map data not yet available" placeholders. RT3 fetches z18 at runtime; that is not our QA imagery.)

### 3. Measure anchor offsets with tick crops

At sites around the lap, render crops with metre ticks (10 m ticks, ±90–110 m scanline) showing
the base OSM line vs the actual ribbon. Read the signed offset of the ribbon centre from the base
line along **+normal = left of travel**; s = arc-length metres along the base σ5. User annotations
(e.g. a yellow line drawn on the ribbon) are gold-standard measurements — use them first. Place
anchors densely where the field changes (straights, corner entries/exits), sparsely elsewhere.
Sandown work crops: `qa-ticks-s*.png`, `qa-site-s*.png` in the work dir.

### 4. Apply anchor field + snap, radius-limited at every stage

Implemented in `pipeline.js` Stage B (`REG_ANCHORS` at line ~399). Steps:

1. **Anchor field:** piecewise-linear in s through the anchors, gaussian-smoothed (σ60 m, kernel
   ±180 m) on the 1 m σ5.
2. **Radius limit (the hairpin safeguard):** inward shifts are capped at **0.6 × local radius**,
   radius min-filtered over ±20 samples (curvature from ±15-sample headings). Applied to the
   anchor field, to the snap field, to their sum, and again at the raw nodes. Without this,
   unlimited inward shifts fold hairpins (Sandown SE corner folded to a −218° turn window).
3. **Local snap-to-asphalt (estimation only):** on the anchor-shifted σ5, scan ±20 px across the
   line for classifier bands (min run 5 px); keep bands 6–26 m wide with mean brightness ≤118;
   take the nearest band centre. Fill nulls by interpolation, median-filter ±20 m, gaussian smooth
   σ30 m (kernel ±90 m), clamp ±18 m, radius-limit, then clamp the **combined** anchor+snap
   inward total to the step-2 limit.
4. **Apply to raw OSM nodes:** combined offset (anchor+snap, node-radius-limited) shifted onto
   `metresRaw`; re-derive **σ20** from the shifted nodes (resample 1 m, smooth σ20).
5. **σ5:** shifted σ5A + snap field, resampled and smoothed **σ10** (not the original σ2 — the
   snap-field residue needs the extra smoothing or length inflates with wiggles).

Registration stats land in `registration.json` (`affineM.mode = "anchor-field+snap"`, `anchors`,
`snap.medianAbsM/maxAbsM/nullFrac`).

### 5. Stage C — width measurement (standard classifier first, Q4)

Classifier (per pixel): `greenness = (2g − r − b)/(2g + r + b)·100 ≤ 13` and mean brightness
30–150 (`warmMax/satMax` unused = 9999). Sites every 20 m along σ5F: centre must classify as
asphalt; scan both sides ±28 m in 0.5 m steps for a *sustained* exit (4 consecutive non-asphalt
samples = 2 m, edge recorded at t−1.5). Exclusions: centre-not-asphalt, no sustained edge,
width >32 m, width <6 m — always disclosed, never silently dropped. Headline width = median of
valid **straight** sites (straight = σ20 radius ≥300 m; fall back to all valid if <10 straights).
1 m width profile interpolates valid sites and clamps to [11,18] m (RT3 contract).

### 6. QA gates before a bundle counts as complete

- Turn total **+360°** (or −360°) on *every* centreline array (metresRaw, σ20, σ5) — catches folds.
- σ5 length within ~2% of σ20 length (wiggle inflation check).
- Headline straight-median **≤18 m**, ideally 12–17 m (18 is the profile clamp — above it the
  headline is being invented by the clamp).
- The straight-median width tick, drawn on its crop, lies **on the ribbon** (`qa-width-*.png`).
- Full-lap overlay (`qa-overlay.png`) tracks the ribbon everywhere, including corner exits.
- Lap-time sanity: NSX-R σ20/σ5/racing-line and Reference GT σ20 are sane and ordered
  (racing ≤ σ20 ≤ σ5 typically); physics model validated vs Sebring stored laps at 98.4%.

### 7. Classifier trials (Q4 allowance — use sparingly, document results)

Q4 rule: standard classifier first; if QA ticks are wrong, **one trial + one recalibration**, else
the track blocks at T5. Sandown history (headline straight-median):

| Classifier | Headline | QA verdict |
|---|---|---|
| Standard (green≤13, bright 30–150) | 16.75 m | Tick overshoots ribbon ~2–3 m/side (geometry still off at NE at that time) |
| Trial v1 (green≤18, bright 18–140) | 24.75 m | Edges roll out into bright aprons/verges — much worse |
| Recal v2 (brightMax 115) | 18.0 m | Bright cap rejects sunlit ribbon; median tick on grass at NE |
| Standard restored (final run) | 18.75 m | Median tick ~12 m west of strip at NW exit; >18 clamp → blocked |

Warmth/saturation caps were **rejected on measured evidence**: valid ribbon-centre pixels
themselves measure warm (r−b) 24–38 and saturation 24–43, overlapping the tan gallop — warm/sat
cannot separate ribbon from gallop at Sandown. Do not re-try warm/sat caps there without new
pixel evidence. Classifier outcome is recorded in `registration.json` and every run's
`width-measurements.json`.

## Failed approaches — do not retry naively

- **Translation-only search (±10 m):** the displacement field changes sign around the lap; no
  single shift works. (Original reconstruction's failure mode.)
- **Global affine/chamfer to a dark mask:** the mask includes dry tan grass and pond water, so the
  score is ~flat everywhere (0.24 m) and the fit is meaningless.
- **Per-point band-centring:** centres on whatever band is nearest — at several sites the gallop /
  service road merges with the ribbon band; the line jumps between parallel bands.
- **DP ribbon tracking with weak transition penalty:** oscillates between parallel bands; length
  ballooned to 3501 m, turn total 1080°.
- **Unlimited inward shifts:** fold hairpins (SE corner −218° window). Always radius-limit.

## Sandown worked example (numbers to resume from)

- Track: `sandown-raceway`, dataset 3104 m, OSM cycle 3154 m, anticlockwise, start = pit-lane
  midpoint projection (median of 14 pit-way nodes within 60 m), s=0 at lat −37.948, lon 145.164.
- Frame: lat0 −37.9500387, lon0 145.1674531, KX 87683, KY 111195 (full precision — see step 0).
- Measured displacement field (m along +normal, left of travel): pit straight −20…−28,
  south straight +24…+29, east side +44…+84, NE corner ≈+30, NW corner −17…−25.
- Current anchors `[s, offset]` (arc-length m on base σ5 → m along +normal):
  `[0,-20],[200,-28],[400,-22],[600,-16],[700,-10],[900,12],[1000,24],[1200,26],[1400,44],[1800,82],[2000,62],[2200,68],[2400,30],[2600,-17],[3000,-25],[3154,-20]`
  (also `REG_ANCHORS` in `pipeline.js` and `registration.json`).
- Final-run results: headline 18.75 m, valid 75/160 sites (no sustained edge 30, centre not
  asphalt 33, width>32 16, width<6 6); snap median |offset| 5.45 m, max 14.03 m, nullFrac 0.238;
  σ20 length 3127 m, σ5 3190 m; NSX laps σ20 68.7 s / σ5 74.1 s / racing 66.4 s, Reference GT
  σ20 58.1 s; turns +360° on all arrays.
- **Known remaining misses (start here when resumed):**
  1. **NW hairpin exit, s≈3100:** centreline ~12 m west of the strip (median-width tick on
     grass/apron, strip to its east). Try anchor ≈−10 in the s3000–3154 leg instead of −25/−20.
  2. **SE apex, s≈1200:** centreline cuts ~20 m inside the ribbon corner across grass
     (widest-site crop). Try a smaller apex anchor (≈14 instead of 26) and/or restrain the snap
     field at the apex.
  3. **East side s1600–1900:** line is on/near the ribbon, but under trees the ribbon pixels fail
     the standard classifier (greenness >13 / brightness <30 fragments) → centre-not-asphalt
     exclusions. This is a classifier/imagery issue, not a geometry miss.
- Resume checklist: (1) get user yellow-line-style annotations of the NW-exit and SE-apex sections
  (cf. their earlier NE annotation); (2) back up `pipeline.js` (`pipeline-backup-anchor7.js`);
  (3) adjust only the s≈1200 and s≈3000–3154 anchors (and snap restraint at SE apex if needed);
  (4) rerun via the eval wrapper; (5) re-QA: overlay, straight-median + widest tick crops,
  tick crops at s1200/s3000+, turn totals, headline ≤18 with median tick on ribbon;
  (6) update `src/track-progress.md` and this file; count complete / wire RT3 only when QA passes.

## Generalising to other tracks

Check the full-lap overlay against imagery **first** for every track. Many OSM ways sit on the
ribbon and need no anchors at all — only measure and apply anchors where the way is actually
displaced, per section. The control test (step 2) is cheap and settles "imagery vs way" before
any shifting. Keep only reusable artefacts per track (scripts, JSONs, frame numbers, small QA
crops); delete bulky stitches/tiles after completion (Q6 — RT3 fetches its own underlay tiles).
