// Snapshot extracted 2026-12-24 from index.html (terrain-module.js).
// index.html is the live original; this copy is for reference/replication.
// ---- Terrain heightfield (RT3, per-track data files) ----
  // src/data/<id>-terrain.json: corridor-blended DEM grid (heights relative to the median
  // track elevation) + smoothed centreline profile. When active, track/cars/buildings project
  // with real z, the satellite warp ray-marches the heightfield, and a textured terrain mesh
  // (sampled from the same satellite stitch) receives the car models' shadows. Tracks without
  // terrain data keep the flat behaviour exactly.
  let race3Terrain = null, race3TerrainOn = true;
  const race3TerrainCache = {};
  let r3TerrainMesh = null, r3TerrainMeshKey = null;
  function r3TerrainActive() { return race3TerrainOn && !!race3Terrain && race3Terrain.trackId === race3TrackId && !!race3Data?.trackZ; }
  function r3ZAt(D, s) { return (r3TerrainActive() && D && D.trackZ) ? r3Sample(D, D.trackZ, s) : 0; }
  function r3GroundH(x, y) {
    const T = race3Terrain; if (!T) return 0;
    const g = T.meta, cell = g.cellM;
    const fx = (x - g.minX) / cell, fy = (y - g.minY) / cell;
    if (fx < 0 || fy < 0 || fx > g.nx - 1 || fy > g.ny - 1) return 0;
    const x0 = Math.min(g.nx - 2, Math.floor(fx)), y0 = Math.min(g.ny - 2, Math.floor(fy));
    const ax = fx - x0, ay = fy - y0, i = y0 * g.nx + x0, h = T.hF;
    return (h[i] * (1 - ax) + h[i + 1] * ax) * (1 - ay) + (h[i + g.nx] * (1 - ax) + h[i + g.nx + 1] * ax) * ay;
  }
  async function r3LoadTerrain(trackId) {
    if (race3TerrainCache[trackId] !== undefined) race3Terrain = race3TerrainCache[trackId];
    else {
      let data = null;
      try { const r = await fetch(`src/data/${trackId}-terrain.json`); if (r.ok) data = await r.json(); } catch (e) { data = null; }
      if (data && data.meta && data.heights && data.trackProfileM) { data.trackId = trackId; data.hF = new Float32Array(data.heights); }
      else data = null;
      race3TerrainCache[trackId] = data; race3Terrain = data;
    }
    const el = r3El("race3TerrainInput");
    if (el) {
      el.disabled = !race3Terrain;
      if (race3Terrain) {
        el.checked = race3TerrainOn;
        const m = race3Terrain.meta;
        el.title = "Terrain — hills from " + (m.source || "DEM") + " (datum " + m.datumM + " m; track relief " + (m.profileRangeM ? (m.profileRangeM[1] - m.profileRangeM[0]).toFixed(1) + " m" : "?") + "; ribbon corridor fused to the profile so track and cars sit on the surface)";
      } else el.title = "Terrain — no elevation data for this track yet";
    }
    return race3Terrain;
  }
  function r3SyncTerrainMesh() {
    if (!r3Models) return false;
    const st = r3SatStitch;
    const ok = r3TerrainActive() && st && st.ready && st.trackId === race3TrackId;
    const key = ok ? [race3TrackId, st.z, st.w, st.h].join("|") : null;
    if (r3TerrainMeshKey === key) return !!r3TerrainMesh;
    if (r3TerrainMesh) {
      r3Models.scene.remove(r3TerrainMesh);
      r3TerrainMesh.geometry.dispose();
      if (r3TerrainMesh.material.map) r3TerrainMesh.material.map.dispose();
      r3TerrainMesh.material.dispose();
      r3TerrainMesh = null;
    }
    r3TerrainMeshKey = key;
    if (!ok) return false;
    const THREE = r3Models.THREE, T = race3Terrain, g = T.meta, cell = g.cellM;
    const sx0 = st.minX, sx1 = st.minX + st.w / st.pxPerMX, sy1 = st.maxY, sy0 = st.maxY - st.h / st.pxPerMY;
    const c0 = Math.max(0, Math.floor((sx0 - g.minX) / cell)), c1 = Math.min(g.nx - 1, Math.ceil((sx1 - g.minX) / cell));
    const r0 = Math.max(0, Math.floor((sy0 - g.minY) / cell)), r1 = Math.min(g.ny - 1, Math.ceil((sy1 - g.minY) / cell));
    const cols = c1 - c0 + 1, rows = r1 - r0 + 1;
    if (cols < 2 || rows < 2) return false;
    const pos = new Float32Array(cols * rows * 3), uv = new Float32Array(cols * rows * 2), idx = [];
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const vi = ((r - r0) * cols + (c - c0));
      const x = g.minX + c * cell, y = g.minY + r * cell;
      pos[vi * 3] = x; pos[vi * 3 + 1] = T.hF[r * g.nx + c]; pos[vi * 3 + 2] = -y;
      uv[vi * 2] = (x - st.minX) * st.pxPerMX / st.w;
      uv[vi * 2 + 1] = (st.maxY - y) * st.pxPerMY / st.h;
    }
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const a = r * cols + c, b = a + 1, d = a + cols, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const tex = new THREE.DataTexture(st.data, st.w, st.h, THREE.RGBAFormat);
    tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = Math.min(8, r3Models.renderer.capabilities.getMaxAnisotropy() || 1);
    tex.needsUpdate = true;
    const mat = new THREE.MeshPhongMaterial({ map: tex, shininess: 0 });
    r3TerrainMesh = new THREE.Mesh(geo, mat);
    r3TerrainMesh.receiveShadow = true;
    r3TerrainMesh.frustumCulled = false;
    r3Models.scene.add(r3TerrainMesh);
    return true;
  }