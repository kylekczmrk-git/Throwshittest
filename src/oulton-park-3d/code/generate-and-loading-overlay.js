// Snapshot extracted 2026-12-24 from index.html (generate-and-loading-overlay.js).
// index.html is the live original; this copy is for reference/replication.
let race3LoadLastPct = 0;
  function r3LoadShow(token, pct, label, sub) {
    if (token !== race3LoadToken) return;
    const ov = r3El("race3LoadOverlayEl"); if (!ov) return;
    ov.hidden = false;
    const p = Math.max(race3LoadLastPct, Math.max(0, Math.min(100, Math.round(pct))));
    race3LoadLastPct = p;
    const pctEl = r3El("race3LoadPctEl"); if (pctEl) pctEl.textContent = p + "%";
    const bar = r3El("race3LoadBarEl"); if (bar) bar.style.width = p + "%";
    const lab = r3El("race3LoadLabelEl"); if (lab && label) lab.textContent = label;
    const subEl = r3El("race3LoadSubEl"); if (subEl) subEl.textContent = sub || "";
    const stEl = r3El("race3StatusEl"); if (stEl && label) stEl.textContent = label + (sub ? " " + sub : "");
  }
  function r3LoadHide(token) {
    if (token !== undefined && token !== race3LoadToken) return;
    const ov = r3El("race3LoadOverlayEl"); if (ov) ov.hidden = true;
  }
  async function race3Generate() {
    if (race3Computing) return;
    const token = ++race3LoadToken;
    race3Computing = true; race3Data = null;
    const id = race3TrackId;
    r3El("race3TitleEl").textContent = `Race Test 3 — ${race3TrackLabel(id)}, ${race3CarCount}-Car Racing Lines`;
    const statusEl = r3El("race3StatusEl");
    r3SetPlaying(false);
    r3ShowStartOverlay(false);
    race3LoadLastPct = 0;
    r3LoadShow(token, 2, "Rendering — loading track data…");
    statusEl.textContent = "Loading mapped track data…";
    let bundle;
    try {
      if (!race3BundleCache[id]) race3BundleCache[id] = await fetch(`src/data/${id}-simulation.json`).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
      bundle = race3BundleCache[id];
    } catch (err) {
      race3Computing = false;
      r3LoadHide(token);
      r3UpdateCarCountEnabled();
      if (token === race3LoadToken) statusEl.textContent = "Track data failed to load (" + err.message + ").";
      return;
    }
    if (token !== race3LoadToken) return;
    r3LoadShow(token, 12, "Rendering — loading terrain…");
    await r3LoadTerrain(id);
    if (token !== race3LoadToken) { race3Computing = false; return; }
    r3LoadShow(token, 22, "Rendering — loading buildings & trackside props…");
    await Promise.all([r3LoadBuildings(id, bundle), r3LoadTrackside(id)]);
    r3InitCarModels();
    if (token !== race3LoadToken) { race3Computing = false; return; }
    r3LoadShow(token, 32, "Rendering — computing racing lines…");
    statusEl.textContent = "Computing racing lines (per selected car) from mapped centreline + widths…";
    await new Promise(r => setTimeout(r, 0));
    if (token !== race3LoadToken) { race3Computing = false; return; }
    statusEl.textContent = `Generating race — stepping the ${race3CarCount}-car controller (4 laps)…`;
    await new Promise(r => setTimeout(r, 0));
    const seed = makeSeed();
    const pool = GARAGE_CARS.filter(c => !c.name.startsWith("#"));
    const gridCars = [];
    for (let i = 0; i < race3CarCount; i++) {
      const car = pool.find(c => c.ref === race3GridRefs[i]) || pool[i] || pool[0];
      gridCars.push({ car, veh: simVehicleFor(car) });
    }
    const D = race3Simulate(bundle, seed, gridCars);
    D.trackZ = (race3Terrain && race3Terrain.trackId === id && race3Terrain.trackProfileM.length === D.N) ? race3Terrain.trackProfileM : null;
    if (token !== race3LoadToken) { race3Computing = false; return; }
    race3Data = D;
    race3Computing = false;
    race3T = 0; race3Cam = null; race3SelectedCar = null; race3HudCache = "";
    const scrub = r3El("race3ScrubInput");
    scrub.max = D.duration; scrub.value = 0;
    {
      const followSel = r3El("race3FollowSel"), prevFollow = followSel.value;
      followSel.innerHTML = D.carStyles.map(c => `<option value="${c.id}">${c.shortName}</option>`).join("");
      followSel.value = D.carStyles.some(c => c.id === prevFollow) ? prevFollow : "car1";
      r3RenderLegend();
    }
    r3El("race3NoteEl").textContent =
      `Generated in your browser at race start (seed #${seed.toString(16).toUpperCase().padStart(8, "0")}): minimum-curvature line from the mapped centreline + measured widths for ${race3TrackLabel(id)}, per-car physics derived in-browser from each selected garage car's data + tuning, then a ${D.carCount}-car follow / offset / pass controller with slipstream tow, defensive blocking and attack aborts over ${R3_LAPS} laps. ` +
      `Solo laps on their own lines: ${D.carParams.map((p, pi) => p.name + ' (brakes ' + p.brakeA.toFixed(1) + ' m/s², power ' + p.powerEff.toFixed(0) + ', top speed ' + Math.round(p.vTop * 3.6) + ' km/h) ' + D.carLapS[pi].toFixed(2) + ' s').join('; ')}. Passes completed: ${D.passes}. Defensive blocks made: ${D.blocks || 0}; attacks backed out of: ${D.aborts || 0} (the defender covers the attacker's lane once per attack, within its lateral grip; the attacker abandons a pass that gets boxed in, stalls, runs out of road before the braking zone, or exceeds its available speed; cars are also held to the steady speed of the lane they're actually driving on, so defending offline into a corner costs entry/apex/exit speed). Minimum bodywork gap: ${D.minGapM.toFixed(2)} m. Restart generates a fresh race with a new seed (the line is unchanged). Vector rendering from the bundle, with an optional Esri satellite-imagery underlay (Satellite imagery toggle; tiles fetched from Esri at runtime; imagery © Esri, Maxar, Earthstar Geographics); widths are the measured profile (clamped 11–18 m, interpolated where imagery was obscured — see bundle notes).`;
    // Remaining asset pass (satellite stitch tiles + 3D models): the overlay stays
    // up with a real percentage until these are ready, so the first frame the user
    // sees is complete instead of popping in over a few seconds. Both are skippable
    // (satellite off / no frame data; models already ready or failed) and the models
    // wait is capped so a slow CDN can never strand the overlay.
    if (token === race3LoadToken) {
      r3LoadShow(token, 48, "Rendering — loading satellite imagery…");
      const fr2 = R3_SAT_FRAMES[id];
      if (race3SatOn && fr2) {
        if (!r3SatStitch || r3SatStitch.trackId !== id) r3SatStitchBuild(D);
        const st2 = r3SatStitch;
        if (st2 && st2.trackId === id) {
          while (token === race3LoadToken && st2.building) {
            const tf = st2.tilesTotal ? Math.min(1, st2.tilesDone / st2.tilesTotal) : 0;
            r3LoadShow(token, 48 + 37 * tf, tf < 1 ? "Rendering — loading satellite imagery…" : "Rendering — assembling satellite imagery…", st2.tilesTotal ? "(" + st2.tilesDone + " of " + st2.tilesTotal + " tiles)" : "");
            await new Promise(r => setTimeout(r, 200));
          }
          if (st2.donePromise) { try { await st2.donePromise; } catch (e) {} }
        }
      }
      r3LoadShow(token, 85, "Rendering — loading 3D car models…");
      if (token === race3LoadToken && !race3CarModelsReady && !race3CarModelsFailed && r3ModelInitPromise) {
        await Promise.race([r3ModelInitPromise, new Promise(r => setTimeout(r, 12000))]);
      }
      r3LoadShow(token, 100, "Rendering complete");
    }
    r3LoadHide(token);
    if (token !== race3LoadToken) return; // superseded mid-load: the newer generate owns the stage now
    r3SetPlaying(false);
    r3ShowStartOverlay(true);
    r3Render(0.016);
    if (!race3LoopOn) { race3LoopOn = true; requestAnimationFrame(r3Frame); }
  }
  