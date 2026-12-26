# Apex Racing — project notes

> **Race Test 3 screen:** see **`src/race-test-3-readme.md`** for the exact
> generation pipeline, every simulation variable/formula and where it is
> stored, the track-bundle contract, controller rules, rendering, and
> regression anchors.

## Tracks database programme (paused 2026-12-19, resumable)

Status, per-track results, blocked reasons and the exact resume point live in
**`src/track-progress.md`** (read its "Status summary (paused 2026-12-19)"
section first). This file records **the method** so the programme can be
continued cold. Working notes from the last session are appended at the tail
of `scratch/CURRENT_TASK.md` (the head of that file is an older record — read
the tail / the 2026-12-19 pause note).

### Goal and standard

For every one of the 165 tracks in `src/tracks/tracks-data.js`, produce a
simulation bundle `src/data/<id>-simulation.json` at standard **T1–T9**:

- T1–T3: verified closed centreline from OSM raceway ways, in the correct
  **racing direction**, length close to the dataset length (dataset lengths
  are sometimes overstated/understated — identity is confirmed by the
  satellite overlay, not by length alone).
- T4: satellite registration — σ5 (5 m resampled, smoothed) centreline
  verified on the asphalt in Esri satellite imagery.
- T5–T6: measured track width from the imagery (headline = straight median,
  clamped to [11, 18] m for bounds) and a width profile W(s) interpolated
  along the lap.
- T7–T8: derived geometry (radius/curvature profile) and stored reference
  laps for one car only: **Honda NSX-R '05** (σ20 centreline lap, σ5 lap,
  racing-line lap) using the fixed physics in the StageE template.
- T9: bundle reload-verified (see checklist below).
- T10 (two-car Extended replay) is a **later, separate phase** — not required
  for a track to count as done. Only Silverstone and Oulton Park have it.

UI wiring is mostly deferred ("that can wait") — with one exception added
2026-12-19 at the user's request: **Race Test 2** (original Race Test and
Race Test - Extended untouched) is an Extended-style magnifier page (canvas
follow-cam, minimap, HUD, scrubber, legend) whose two-car NSX-R race is
**generated in-browser at race start** for any of the 43 current-format
programme tracks: minimum-curvature line computed from the bundle
centreline/width profile, speed profile from the bundle NSX physics, then
a follow/offset/pass + slipstream-tow controller stepped and recorded at
10 Hz for playback. Restart generates a fresh race (new seed; line cached
per track). Car count is selectable **2–6** with the Cars selector, enabled only while the race is playing (changing it restarts the race with a fresh seed; extra cars get varied brake/power specs and their own colours, Follow options and legend entries; controller generalised to nearest-car-ahead — 2-car behaviour unchanged). Optional **Satellite imagery** toggle (added 2026-12-19) lays
Esri World Imagery z18 tiles under the vector ribbon: per-track world↔lat/lon
frames (`R2_SAT_FRAMES` in the module, source `scratch/race2-sat-frames.json`
— StageB registrations; Oulton derived from its bundle centroid) convert the
camera rect to tiles, fetched from Esri at runtime only while the toggle is
on (attribution in the page note, not overlaid on the image; green vector ground shows where tiles
haven't loaded). Silverstone is excluded there because its (pre-programme)
bundle lacks the width-profile/`section6` format. Source of truth for
edits: `scratch/race2-module.js` + `scratch/race2-html.txt`, spliced into
`index.html` between the `Race Test 2` markers (HTML section
`race2ViewEl`; JS block before `Info pop-out`). The app dropdowns on the
original pages still offer only Silverstone + Oulton.
Do not recalibrate the laptime/vehicle model — that checkpoint was lifted
by the user; calibration is deferred indefinitely.

### Pipeline (per track, in tracks-data.js file order)

Templates live in `scratch/gen-stageA.js`, `gen-stageB.js`, `gen-stageC.js`,
`gen-stageD.js`, `gen-stageE.js` and `scratch/pit-analysis.js` (tokenised
with `@@ID@@` etc.). For each track:

1. Create `scratch/<id>-track.json` {id, name, layout, query, targetKm,
   sectors, totalM} from the tracks-data entry.
2. **StageA** (`scratch/<id>-stageA.js`, a patched copy of the template):
   fetch OSM raceway ways/nodes around the venue ("acc" files), build the
   graph, find a closed cycle near target length, resample. View the
   satellite overlay (`scratch/track-sources/acc-<id>-sat.png`): the cycle
   must follow the correct-layout asphalt, excluding kart/variant/oval
   loops, MotoGP shortcuts and pit-entry detours. Check the way-name
   sequence and net total turn (±360° for a simple loop; 0° only for a
   genuine figure-eight lap such as Ahvenisto). Custom-lap precedents
   (Sarthe, Nordschleife, Sachsenring): when the template cannot close the
   lap, fetch OSM by recursive `/map` subdivision / latitude bands,
   enumerate graph cycles, draw candidates on the satellite stitch, zoom
   divergence zones and splice by hand.
3. **StageB**: register the cycle to satellite tiles (Esri
   `tile/{z}/{y}/{x}`, cached in `scratch/sat/`). The gate is the σ5-on-
   asphalt overlay. Chamfer vs the shipped SVG (`src/tracks/<id>.svg`) is
   diagnostic only — several shipped SVGs are wrong-config, oval or
   old-layout (Paul Ricard, Lédenon, Hockenheim pre-2002, Lausitz oval,
   Croft NE section). z16 is used for large laps (span > ~2 km); pre-fetch
   any missing tiles for the plan-frame centre tile ±4. Very large laps
   need the rectangular-stitch patch (halfX/halfY) — Sarthe/Nordschleife
   precedents.
4. **Pit / start / direction analysis** (`scratch/pit-analysis.js`, @@ID@@
   token; it returns an object only — write `scratch/<id>-start.json`
   yourself): pit evidence = raceway/pit-named ways within 40 m of the
   centreline; start = buildings median within the pit span, else pit-lane
   midpoint, else densest buildings cluster. **Then verify manually**
   (next section) and draw a start-check crop (σ5 yellow, pit ways cyan,
   start marker red) over the stitch.
5. **StageC**: standard width measurement (asphalt = greenness ≤13 and
   30 ≤ brightness ≤ 150 on the stitch). QA crops are drawn for the median,
   straight-median and widest sites.
6. **StageD**: NSX-R '05 racing-line lap. View the overlay.
7. **StageE**: assemble the bundle (centreline arrays, radius/κ profile,
   sectors, width profile + headline, NSX laps, standing start, slowest
   corners, `meta.dataCollectionNote` + DATA CHECK quickUse from the
   template). Replace tokens BEFORE inserting note fragments that contain
   literal lat/lon values (otherwise the token replace mangles them), and
   fix the direction wording in the notes for anticlockwise bundles.
   Writes `src/data/<id>-simulation.json`.
8. **Verify (T9)** by reloading the bundle: total turn ±360° on
   metresRaw (±2° tolerance), metres1mSmoothed and sigma5Centreline
   (±25°), with the **sign matching the racing direction** (0° only for
   figure-eight); s=0 lat/lon ≈ start; `dataCollectionNote` present;
   headline width and laps as logged. Check no leftover `@@TOKENS@@`.
9. **Log immediately**: one entry in `src/track-progress.md` and a line in
   `scratch/CURRENT_TASK.md`. Interruption must always be resumable from
   these two files.

Per-track artefacts (keep the scripts + JSONs — they are the rerun source of
truth): `scratch/<id>-track.json`, `<id>-stageA/B/C/D/E.js` (patched copies),
`<id>-pit.js`, `<id>-start.json`, `<id>-centreline-plan-stageA.json`,
`<id>-registration.json`, `<id>-width-measurements.json`
(+ `-standard.json` backup if a trial classifier was used),
`<id>-nsx-racing-line.json`, `scratch/acc-<id>-{ways,nodes}.json`.
**Imagery is disposable (Option A, user-approved 2026-12-20):** once a track
is logged complete, delete its PNGs (`<id>-stitch-clean.png`, satellite tiles
`scratch/sat/<id>-17-*.png`, overlays/QA crops in `scratch/track-sources/`,
start crops in `scratch/shots/`) — all regenerable from the kept scripts +
JSONs. The 2026-12-20 cleanup freed ~1.55 GB (workspace 2,465 MB → ~913 MB)
after writes began failing at quota. Keep imagery only for the track
currently in progress.
**Copy binary files (PNG) byte-wise** (`fs.readFile` → `fs.writeFile`) —
text-mode copies corrupt PNGs (two known casualties, see progress log).

Recurring per-track template patches: `slice(0,6)`→`slice(0,50)`,
`candStarts = candStarts.slice(0,8);`→`candStarts = candStarts;`,
`pathNodes.length>5`→`>2`; replace `@@ID@@` and `__PARAMS__` (add a
`lat`/`lon` override if the Nominatim centre is wrong — the query must
still return hits). StageA takes no argument (`await fn()`, uses global
fetch/fs); StageB/pit/StageC/D/E take `(fs)`. Template scripts end with
`};` — strip the trailing `;` before `eval("("+src+")")`. Use
`split(a).join(b)` for string replacement (`split` with a second numeric
arg is a limit, not a replacement). A script with a parse error runs
nothing — check parentheses in hand-written eval calls.

### Direction protocol (do not skip — learned the hard way)

Racing direction is **evidence**, never memory and never the DFS cycle
order (StageA cycle order is arbitrary; its net turn ±360° only tells you
the traversal handedness). Before StageE, project pit-lane and named
main-raceway **oneway=yes** ways onto the σ5 centreline and compare
increasing vs decreasing node order along the plan order:

- Pit-lane names are localised: "Pit Lane", **Boxengasse** (DE),
  **Bokszutca** (HU). Beware substring traps ("Spitzkehre" contains "pit"
  — Hockenheim precedent).
- Template auto-flip (`FLIP = totalTurnDegIn > 0`) only corrects
  clockwise-racing circuits whose DFS came out anticlockwise. Two forced
  cases: anticlockwise racing + anticlockwise input → force
  `const FLIP = false;` (Sachsenring); anticlockwise racing + clockwise
  input → force `const FLIP = true;` (Lausitz, Balaton, Imola). Clockwise
  cases: auto-flip on +360° input, no flip on −360° input — but still
  verify with the projections.
- If OSM evidence is absent/contradictory, Wikipedia (especially the
  German article — e.g. Balaton: "entgegen dem Uhrzeigersinn befahren")
  is an acceptable corroborating source. Fetch via fetch_url and grep.
- Pit-analysis' "clockwise prior" fallback is **not** evidence.
- If direction/start cannot be determined from maps, satellite, OSM or
  reference sources: use an automated best guess, flag it **UNVERIFIED**
  in the progress entry (and disclose in the bundle), and proceed — but
  never present a heuristic as verified. The shipped bundle always carries
  the DATA CHECK note telling users to verify start/finish and direction.

### Width rules

- Standard classifier first. The QA gate is the **median-site tick sitting
  on the asphalt edges** (zoom in if borderline). A headline whose median
  tick overshoots onto aprons/verges/taxiways is wrong even if many sites
  measured "valid".
- Diagnose before trialling: centreline greenness / brightness / warmth
  (R−B) percentiles plus ±10–20 m offset samples of the surrounding aprons
  from the stitch. Matched trials that have worked: greenness cap raise
  for green-cast imagery (≤18–19, Cadwell ≤26; cap ≈ centre p90 + 2);
  brightness cap raise for pale centres (Lydden ≤180); brightness cap
  **tighten** for dark centres with pale aprons (Most ≤115); warmth cap
  added for warm beige aprons (Dijon ≤27, Lédenon ≤15, Charade ≤22 after
  ≤15 truncated, Monza ≤14, Lausitz ≤22, Hockenheim combined).
- One trial + one recalibration are allowed. Back up the standard
  measurements and QA crops (byte-wise) before trialling, and restore the
  standard measurements if the trial fails QA.
- **Block at T5** when no clean separation exists and the standard median
  tick is wrong (Zolder, Brno, Hungaroring; Blyton, Kirkistown, Snetterton,
  Teesside and Three Sisters have since been unblocked via trial
  classifiers — see their entries). Exception: if the standard subset is decent
  (≥ ~29% valid) **and** its median tick already sits on the edges, accept
  the standard headline with disclosure (Red Bull Ring precedent).
- Cloud/shadow exclusions are interpolated across in W(s) — always
  disclose counts in the bundle note and progress entry (sometimes >50%
  of sites, e.g. Balaton 127/206).
- Headline narrower than 11 m or wider readings: bounds clamp to [11, 18]
  m is disclosed in the bundle; a tick-correct headline outside the
  ideal range is accepted with disclosure (Aintree 6.4 m, Most 10.0 m).
- **Block at T1** when the listed layout has no closed loop (drag strips:
  Santa Pod, Crail, Melbourne). Layout strings "Quarter-mile" /
  "Eighth-mile" are the tell.

**Boundary polylines — explicitly NOT generated (user decision 2026-12-19):**
Width + centreline would allow derived edge polylines (±W(s)/2), but the
user rejected adding this to the programme: it would slow gathering the
remaining tracks' data for no needed benefit. The stored racing lines
already run against the σ30-smoothed W(s) bounds in StageD, so nothing is
missing. Do not add boundary generation to the per-track pipeline.

Known bundle gaps (do not retrofit unless asked; StageE template now emits
the note for every new bundle): the Chunk-1 five (Brands Hatch, Cadwell
Park, Aintree, Anglesey, Bedford) and Silverstone lack
`meta.dataCollectionNote`. They predate the template fix.

### Wrong-cycle recovery and audit fixes

- If StageA's first DFS cycle takes a wrong branch (MotoGP shortcut,
  pit-entry road, parallel service road, figure-eight walk), enumerate
  simple graph cycles near target length, draw candidates over the
  satellite stitch, and zoom the divergence zones. Reject by way name +
  geometry. Notes from past cases: `scratch/*-cycle-note.txt`.
- The centreline audit (2026-12-19, all then-complete bundles vs the old
  shipped-SVG centrelines) is fully resolved (Q1–Q5: Croft and Aghadowey
  new lines correct; Pembrey, Llandow, Nordschleife Tiergarten, Red Bull
  Ring west kink fixed by splicing). Splice recipe: back up
  `*-PRE-AUDIT-FIX.*` files (bytes for PNGs); identify the wrong segment
  (audit bulge runs / way names); find the correct connecting path and
  **plot it over satellite before splicing** (beware shortest-path traps);
  splice plan latlon/metresRaw indices; recompute cycle length; rerun
  StageB–E with patched notes; verify; log in the audit section of
  `track-progress.md`. Audit code: `scratch/audit-centrelines.js` (set
  `globalThis.__AUDIT_ONLY__` to limit; writes `scratch/audit-report.json`
  and `scratch/track-sources/audit/<id>-audit.png`),
  `scratch/audit-zooms.js` for divergence crops.

### Resume checklist

1. Read the "Status summary" at the top of `src/track-progress.md`.
2. Continue in tracks-data.js file order, skipping completed and blocked
   ids listed there. **vallelunga-circuit completed 2026-12-19** (single-track
   resume authorised by the user; see its entry in track-progress.md). **blyton-park unblocked/completed 2026-12-19** (T5 width fixed via contrast/tint-assisted trial, forced anticlockwise flip; see its entry). **kirkistown-circuit unblocked/completed 2026-12-19** (first-edge T5 trial validated against user manual edge trace; see its entry). **snetterton-circuit unblocked/completed 2026-12-19** (joint greenness≤22 & warmth≤5 trial on green-cast imagery; see its entry). **teesside-autodrome unblocked/completed 2026-12-19** (saturation≤28 trial + parallel-radius 45→30 m relaxation; see its entry). **three-sisters-circuit unblocked/completed 2026-12-19** (saturation≤28 trial + parallel-radius 45→30 m relaxation; see its entry). Next in
   file order: autodromo-di-pergusa, circuit-zandvoort,
   tt-circuit-assen, … in file order.
3. Expect more of: wrong Nominatim centres (Wikipedia coords; Sachsenring
   precedent), variant-heavy sites, public-road circuits, drag strips
   (block T1), anticlockwise circuits (forced-flip check every time), and
   width-hostile imagery (pale/green-cast/z16-forest → diagnose, trial
   once, recalibrate once, else block T5).
4. When all 165 tracks are complete or blocked, report to the user. UI
   wiring and T10 remain deferred unless the user reopens them.
