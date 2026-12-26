// Snapshot extracted 2026-12-24 from index.html (loaders-buildings-trackside.js).
// index.html is the live original; this copy is for reference/replication.
async function r3LoadBuildings(trackId, bundle) {
    const el = r3El("race3BuildingsInput");
    if (race3BuildingsCache[trackId] !== undefined) {
      race3Buildings = race3BuildingsCache[trackId];
    } else {
      let data = null;
      try {
        const r = await fetch("src/data/" + trackId + "-buildings.json");
        if (r.ok) data = await r.json();
      } catch (e) { data = null; }
      let built = null;
      if (data && Array.isArray(data.buildings)) {
        const cell = 100, grid = new Map(), list = [];
        const trackSegs = r3BuildingTrackSegs(bundle);
        for (const b of data.buildings) {
          if (!b.poly || b.poly.length < 3 || !(b.h > 0)) continue;
          if (trackSegs && !r3BuildingClearOfTrack(b.poly, trackSegs)) continue; // never draw over the track boundary
          // normalise winding to CCW in world xy (y north) so outward normals are (dy,-dx)
          let a2 = 0; for (let i = 0; i < b.poly.length; i++) { const j = (i + 1) % b.poly.length; a2 += b.poly[i][0] * b.poly[j][1] - b.poly[j][0] * b.poly[i][1]; }
          const poly = a2 < 0 ? b.poly.slice().reverse() : b.poly;
          let cx = 0, cy = 0, mnx = 1e18, mxx = -1e18, mny = 1e18, mxy = -1e18;
          for (const p of poly) { cx += p[0]; cy += p[1]; mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mny = Math.min(mny, p[1]); mxy = Math.max(mxy, p[1]); }
          cx /= poly.length; cy /= poly.length;
          const rec = { poly, h: b.h, kind: b.kind || "yes", cx, cy };
          const idxB = list.length; list.push(rec);
          for (let gx = Math.floor(mnx / cell); gx <= Math.floor(mxx / cell); gx++) for (let gy = Math.floor(mny / cell); gy <= Math.floor(mxy / cell); gy++) {
            const k = gx + "," + gy; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(idxB);
          }
        }
        built = { list, grid, cell, meta: data.meta || null };
      }
      race3BuildingsCache[trackId] = built;
      if (trackId === race3TrackId) race3Buildings = built;
    }
    if (el) {
      el.disabled = !race3Buildings;
      if (!race3Buildings && race3BuildingsOn) { race3BuildingsOn = false; el.checked = false; }
      el.title = race3Buildings ? ("3D buildings (" + race3Buildings.list.length + " OSM footprints extruded, kept ≥" + R3_BUILDING_TRACK_MARGIN + " m clear of the track boundary; source: " + R3_BUILDING_SOURCES["osm-extruded"].label + "; Cesium option 3 not wired)") : "3D buildings — no building data for this track yet (prototype data: Long Beach, Oulton Park + Brands Hatch only)";
    }
    return race3Buildings;
  }
  // Trackside props (Oulton only so far): small extruded items within 20 m of the track
  // boundary — tyre walls, Armco, debris fencing, hoardings, marker boards, cones,
  // marshal posts, floodlights, gantry posts+beam (src/data/<id>-trackside.json,
  // generator src/tools/track-pipeline/fetch-trackside.js). Same {poly,h,kind} painter
  // shapes as buildings but a separate list (no >=2 m boundary guard: track furniture
  // legitimately sits closer; the generator audits every footprint to 0.5-20 m).
  let race3Trackside = null;
  const race3TracksideCache = {};
  async function r3LoadTrackside(trackId) {
    if (race3TracksideCache[trackId] !== undefined) { race3Trackside = race3TracksideCache[trackId]; return race3Trackside; }
    let data = null;
    try { const r = await fetch("src/data/" + trackId + "-trackside.json"); if (r.ok) data = await r.json(); } catch (e) { data = null; }
    let built = null;
    if (data && Array.isArray(data.props)) {
      const cell = 100, grid = new Map(), list = [];
      for (const b of data.props) {
        if (!b.poly || b.poly.length < 3 || !(b.h > 0)) continue;
        let a2 = 0; for (let i = 0; i < b.poly.length; i++) { const j = (i + 1) % b.poly.length; a2 += b.poly[i][0] * b.poly[j][1] - b.poly[j][0] * b.poly[i][1]; }
        const poly = a2 < 0 ? b.poly.slice().reverse() : b.poly;
        let cx = 0, cy = 0, mnx = 1e18, mxx = -1e18, mny = 1e18, mxy = -1e18;
        for (const p of poly) { cx += p[0]; cy += p[1]; mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mny = Math.min(mny, p[1]); mxy = Math.max(mxy, p[1]); }
        cx /= poly.length; cy /= poly.length;
        const rec = { poly, h: b.h, kind: b.kind || "prop", cx, cy };
        const idxB = list.length; list.push(rec);
        for (let gx = Math.floor(mnx / cell); gx <= Math.floor(mxx / cell); gx++) for (let gy = Math.floor(mny / cell); gy <= Math.floor(mxy / cell); gy++) { const k = gx + "," + gy; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(idxB); }
      }
      built = { list, grid, cell, gantries: Array.isArray(data.gantries) ? data.gantries : [], meta: data.meta || null };
    }
    race3TracksideCache[trackId] = built;
    if (trackId === race3TrackId) race3Trackside = built;
    const el = r3El("race3BuildingsInput");
    if (el && built && race3Buildings) el.title = el.title + " + " + built.list.length + " trackside props within 20 m of the boundary (tyre walls, Armco, debris fencing, hoardings, marker boards, cones, marshal posts, floodlights" + (built.gantries.length ? ", Clay Hill gantry" : "") + "; trees/vehicles excluded)";
    return built;
  }
  