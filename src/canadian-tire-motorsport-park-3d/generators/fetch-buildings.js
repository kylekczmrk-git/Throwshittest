// Fetch OSM buildings around a track and store extrudable footprints for RT3 3D-buildings prototype.
// Run via execute_js eval wrapper:
//   const txt = await fs.readTextFile("src/tools/track-pipeline/fetch-buildings.js");
//   const runner = eval("(async () => {" + txt + "})"); return await runner();
// Output: src/data/<TRACK_ID>-buildings.json — { meta, buildings:[{poly:[[x,y]..] local bundle metres, h, kind, src}] }
// Renderer consumes only {poly,h,kind} (local metres): option 3 (Cesium OSM Buildings) can later
// feed the same shape (or its ion tileset) into a Cesium scene without changing this file format.
const TRACK_ID = "canadian-tire-motorsport-park";
const CENTRE = { lat: 44.0490, lon: -78.6742 };
const BBOX = [44.0389, -78.6850, 44.0579, -78.6646]; // [s,w,n,e] around track + ~350m margin
const NEAR_TRACK_M = 260; // keep buildings within this distance of the centreline
const DEFAULT_H = { hotel: 18, apartments: 12, residential: 6, house: 5, commercial: 8, retail: 7, office: 12, industrial: 7, warehouse: 7, civic: 10, public: 10, hospital: 14, school: 8, church: 12, sports_centre: 10, train_station: 10, parking: 5, garages: 3, "train shed": 10, pitgarage: 4.4, paddock: 7, barn: 5.6 };
// Oulton Park: OSM buildings there carry no height/levels tags and almost all are
// kind "yes", so kind+height are classified from footprint shape/position instead
// (2026-12-24 texture pass, photo-informed; see src/data/oulton-park-buildings.json
// meta.texturePass). Renderer kinds: pitgarage (long low garage sheds), paddock
// (large circuit buildings), house (brick, pitched slate roof), barn (farm/village).
// Brands Hatch (same date, Make 3D application): OSM kinds/tags are mostly present
// (garages/grandstand/hotel/industrial + 4 levels heights), so brandsClassify below
// preserves OSM kind+height where tagged and only reclassifies untagged "yes"
// buildings (pit-window long sheds -> pitgarage, big pit-complex block -> paddock,
// west farm belt -> barn, else house). Evidence: Commons photos brands-* in
// src/brands-hatch-3d/references/ (meta.texturePass in the output JSON).
const SHAPE_CLASSIFY = (TRACK_ID === "oulton-park" || TRACK_ID === "brands-hatch" || TRACK_ID === "canadian-tire-motorsport-park");
// Track-boundary rule: no kept footprint may come within TRACK_MARGIN_M of the measured
// track boundary (centreline ± widthProfileClampedM/2). Footprints that cross it are
// clipped back to outside a CLIP_MARGIN_M buffer when the clipping library is available;
// otherwise (or if clipping fails) they are dropped. Every kept piece is re-checked.
const TRACK_MARGIN_M = 2;
const CLIP_MARGIN_M = 4;
let polyClipping = null;
try { const m = await import("https://esm.sh/polygon-clipping@0.15.7"); polyClipping = m.default || m; } catch (e) { polyClipping = null; }

const reg = JSON.parse(await fs.readTextFile("src/tools/track-pipeline/work/" + TRACK_ID + "/registration.json"));
const fr = reg.frameRT3;
const bundle = JSON.parse(await fs.readTextFile("src/data/" + TRACK_ID + "-simulation.json"));
const C = bundle.centreline.sigma5Centreline;
const toXY = (lat, lon) => [Math.round(((lon - fr.lon0) * fr.kx) * 10) / 10, Math.round(((lat - fr.lat0) * fr.ky) * 10) / 10];

function parseH(tags) {
  const kind = tags.building || "yes";
  if (tags.height) { const v = parseFloat(String(tags.height).replace(",", ".")); if (isFinite(v) && v > 0) return { h: Math.min(v, 150), src: "height-tag", kind }; }
  if (tags["building:levels"]) { const lv = parseFloat(tags["building:levels"]); if (isFinite(lv) && lv > 0) return { h: Math.min(lv * 3.1 + 1.5, 150), src: "levels", kind }; }
  return { h: DEFAULT_H[kind] || 7, src: "estimated", kind };
}
function simplifyDP(pts, eps) {
  if (pts.length <= 4) return pts;
  const keep = new Array(pts.length).fill(false); keep[0] = keep[pts.length - 1] = true;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); const A = pts[a], B = pts[b];
    const dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy) || 1e-9;
    let maxD = 0, maxI = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - A[0]) * dy - (pts[i][1] - A[1]) * dx) / len; if (d > maxD) { maxD = d; maxI = i; } }
    if (maxD > eps && maxI > 0) { keep[maxI] = true; stack.push([a, maxI], [maxI, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function assembleRings(ways) { // ways: arrays of node ids -> rings (arrays of node ids)
  const segs = ways.map(w => w.slice());
  const rings = [];
  const same = (a, b) => a === b;
  while (segs.length) {
    let ring = segs.shift();
    let guard = 0;
    while (ring.length > 1 && ring[0] !== ring[ring.length - 1] && guard++ < 500) {
      let joined = false;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (same(s[0], ring[ring.length - 1])) { ring = ring.concat(s.slice(1)); segs.splice(i, 1); joined = true; break; }
        if (same(s[s.length - 1], ring[ring.length - 1])) { ring = ring.concat(s.slice(0, -1).reverse()); segs.splice(i, 1); joined = true; break; }
        if (same(s[s.length - 1], ring[0])) { ring = s.slice(0, -1).concat(ring); segs.splice(i, 1); joined = true; break; }
        if (same(s[0], ring[0])) { ring = s.slice().reverse().concat(ring.slice(1)); segs.splice(i, 1); joined = true; break; }
      }
      if (!joined) break;
    }
    if (ring.length > 2) rings.push(ring);
  }
  return rings;
}
const q = '[out:json][timeout:120];(way["building"](' + BBOX.join(",") + ');relation["building"](' + BBOX.join(",") + '););out body;>;out skel qt;';
const eps = ["https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass-api.de/api/interpreter"];
let data = null, lastErr = "";
for (const ep of eps) {
  try {
    const r = await fetch(ep, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q) });
    if (r.ok) { data = await r.json(); break; }
    lastErr = ep + " HTTP " + r.status;
  } catch (e) { lastErr = ep + " " + e; }
}
if (!data) throw new Error("Overpass fetch failed: " + lastErr);
const nodes = new Map(), ways = new Map();
for (const e of data.elements) {
  if (e.type === "node") nodes.set(e.id, [e.lat, e.lon]);
  else if (e.type === "way") ways.set(e.id, e);
}
const ringToPoly = (ids) => {
  const pts = [];
  for (const id of ids) { const n = nodes.get(id); if (!n) return null; pts.push(toXY(n[0], n[1])); }
  if (pts.length > 3 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop();
  return simplifyDP(pts, 1.5);
};
function polyAreaCentroid(p) {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < p.length; i++) { const j = (i + 1) % p.length, cr = p[i][0] * p[j][1] - p[j][0] * p[i][1]; a += cr; cx += (p[i][0] + p[j][0]) * cr; cy += (p[i][1] + p[j][1]) * cr; }
  a /= 2; if (Math.abs(a) < 1e-6) return { area: 0, c: p[0] };
  return { area: Math.abs(a), c: [cx / (6 * a), cy / (6 * a)] };
}
function shapeClassify(poly, kind, h, src) {
  const { area, c } = polyAreaCentroid(poly);
  let bl = null;
  for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!bl || l > bl.l) bl = { l, ux: (q[0] - p[0]) / (l || 1), uy: (q[1] - p[1]) / (l || 1) }; }
  let umn = 1e18, umx = -1e18, vmn = 1e18, vmx = -1e18;
  for (const p of poly) { const u = p[0] * bl.ux + p[1] * bl.uy, v = -p[0] * bl.uy + p[1] * bl.ux; umn = Math.min(umn, u); umx = Math.max(umx, u); vmn = Math.min(vmn, v); vmx = Math.max(vmx, v); }
  const L = umx - umn, D = vmx - vmn;
  if (TRACK_ID === "canadian-tire-motorsport-park") {
    // All OSM buildings untagged ("yes", no heights) at Mosport (2026-12-24 Make 3D, raw pass:
    // 20 kept, 1 far skipped). Pit complex is north (cy>380): 147x10m pit-garage strip +
    // 80x18m and 48x15m paddock blocks behind (photos: long low pit building, scoreboard tower,
    // scratch/refs/canadian-*.jpg). Use bounding-box centre (polyAreaCentroid above is biased).
    let mnx2 = 1e18, mxx2 = -1e18, mny2 = 1e18, mxy2 = -1e18;
    for (const p of poly) { mnx2 = Math.min(mnx2, p[0]); mxx2 = Math.max(mxx2, p[0]); mny2 = Math.min(mny2, p[1]); mxy2 = Math.max(mxy2, p[1]); }
    const bcx = (mnx2 + mxx2) / 2, bcy = (mny2 + mxy2) / 2;
    const pitWin = bcy > 380 && bcx > -350 && bcx < 250;
    if (pitWin && area >= 500 && D >= 14) return { kind: "paddock", h: 7 };
    if (L >= 17 && L >= 2.4 * D) {
      if (pitWin) return { kind: "pitgarage", h: 4.4 };
      if (area >= 180) return { kind: "barn", h: 5.6 };
      return { kind: "house", h: 5 };
    }
    return { kind: kind === "yes" ? "house" : kind, h: kind === "yes" ? 5 : h };
  }
  if (TRACK_ID === "brands-hatch") {
    const est = (src === "estimated");
    const pitWin = c[0] > -280 && c[0] < 80 && c[1] > 290 && c[1] < 570; // pit complex north of start/finish
    if (kind === "grandstand") return { kind: "grandstand", h };
    if (kind === "detached") return { kind: "house", h: est ? 5 : h };
    if (kind === "garages" && pitWin) return { kind: "pitgarage", h: est ? 4.4 : h };
    if (L >= 17 && L >= 2.6 * D) {
      if (pitWin) return { kind: "pitgarage", h: est ? 4.4 : h };
      if (area >= 180) return { kind: "barn", h: est ? 5.6 : h };
      return { kind: "house", h: est ? 5 : h };
    }
    if (kind === "yes" && area >= 500 && pitWin) return { kind: "paddock", h: est ? 7 : h };
    if (kind === "yes" && area >= 200 && c[0] < -250) return { kind: "barn", h: est ? 5.6 : h };
    if (kind === "yes") return { kind: "house", h: est ? 5 : h };
    return { kind, h };
  }
  if (c[1] < -650) return area >= 550 ? { kind: "barn", h: 5.6 } : { kind: "house", h: 5 }; // village south of the circuit
  if (L >= 17 && L >= 2.6 * D) return { kind: "pitgarage", h: 4.4 }; // long low garage/pit sheds
  if (c[0] < -350 && c[1] > 550 && area >= 140) return { kind: "barn", h: 5.6 }; // farm NW
  if (area >= 550) return { kind: "paddock", h: 7 };
  return { kind: "house", h: 5 };
}
const cSample = C.filter((_, i) => i % 8 === 0);
function distToTrack(x, y) { let m = 1e18; for (const p of cSample) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < m) m = d; } return Math.sqrt(m); }
// --- clearance to the track boundary + footprint clipping (dense centreline segments) ---
const NC = C.length, CW = (bundle.section6 && bundle.section6.widthProfileClampedM) || [];
const CNOR = C.map((p, i) => { const a = C[(i - 1 + NC) % NC], b = C[(i + 1) % NC]; const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1e-9; return { x: -dy / l, y: dx / l }; });
const segGrid = new Map(), trackSegs = [];
for (let i = 0; i < NC; i++) {
  const a = C[i], b = C[(i + 1) % NC], ia = trackSegs.length;
  trackSegs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, w: CW[i] || 12 });
  const mnx = Math.min(a.x, b.x), mxx = Math.max(a.x, b.x), mny = Math.min(a.y, b.y), mxy = Math.max(a.y, b.y);
  for (let gx = Math.floor((mnx - 30) / 25); gx <= Math.floor((mxx + 30) / 25); gx++) for (let gy = Math.floor((mny - 30) / 25); gy <= Math.floor((mxy + 30) / 25); gy++) {
    const k = gx + "," + gy; if (!segGrid.has(k)) segGrid.set(k, []); segGrid.get(k).push(ia);
  }
}
function clearancePt(px, py) {
  const gx = Math.floor(px / 25), gy = Math.floor(py / 25), cand = new Set();
  for (let ix = gx - 2; ix <= gx + 2; ix++) for (let iy = gy - 2; iy <= gy + 2; iy++) { const a = segGrid.get(ix + "," + iy); if (a) for (const v of a) cand.add(v); }
  let best = 1e18, bw = 12;
  for (const si of cand) {
    const s = trackSegs[si], dx = s.bx - s.ax, dy = s.by - s.ay, L2 = dx * dx + dy * dy || 1e-9;
    let t = ((px - s.ax) * dx + (py - s.ay) * dy) / L2; t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(px - (s.ax + dx * t), py - (s.ay + dy * t));
    if (d < best) { best = d; bw = s.w; }
  }
  return best >= 1e17 ? 999 : best - bw / 2;
}
function minTrackClearance(poly) {
  let mn = 1e18;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], c = poly[(i + 1) % poly.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.ceil(L / 2));
    for (let k = 0; k < n; k++) { const cl = clearancePt(a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n); if (cl < mn) mn = cl; }
  }
  let cx = 0, cy = 0; for (const p of poly) { cx += p[0]; cy += p[1]; }
  return Math.min(mn, clearancePt(cx / poly.length, cy / poly.length));
}
function clipBuilding(poly, cx, cy) {
  if (!polyClipping) return null;
  let Rb = 0; for (const p of poly) Rb = Math.max(Rb, Math.hypot(p[0] - cx, p[1] - cy));
  const near = new Array(NC).fill(false);
  for (let i = 0; i < NC; i++) if (Math.hypot(C[i].x - cx, C[i].y - cy) < Rb + (CW[i] || 12) / 2 + CLIP_MARGIN_M + 10) near[i] = true;
  let ranges = [], start = -1;
  for (let i = 0; i < NC; i++) { if (near[i] && start < 0) start = i; if (!near[i] && start >= 0) { ranges.push([start, i - 1]); start = -1; } }
  if (start >= 0) ranges.push([start, NC - 1]);
  if (ranges.length > 1 && ranges[0][0] === 0 && ranges[ranges.length - 1][1] === NC - 1) { const r0 = ranges.shift(), r1 = ranges.pop(); ranges.push([r1[0] - NC, r0[1]]); }
  ranges = ranges.map(([a, c]) => [a - 15, c + 15]);
  let polys = [[poly.map(p => [p[0], p[1]])]];
  for (const [a, c] of ranges) {
    const left = [], right = [];
    for (let i = a; i <= c; i++) {
      const j = ((i % NC) + NC) % NC, hw = (CW[j] || 12) / 2 + CLIP_MARGIN_M, n = CNOR[j];
      left.push([C[j].x + n.x * hw, C[j].y + n.y * hw]); right.push([C[j].x - n.x * hw, C[j].y - n.y * hw]);
    }
    try { polys = polyClipping.difference(polys, [left.concat(right.reverse())]); } catch (e) { return null; }
    if (!polys.length) break;
  }
  const pieces = [];
  for (const pol of polys) {
    let ring = pol[0].slice();
    if (ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]) ring.pop();
    ring = simplifyDP(ring, 0.8).map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]);
    if (ring.length < 3) { stats.droppedClipPieces++; continue; }
    if (polyAreaCentroid(ring).area < 18) { stats.droppedClipPieces++; continue; }
    if (minTrackClearance(ring) < TRACK_MARGIN_M) { stats.droppedClipPieces++; continue; }
    pieces.push(ring);
  }
  return pieces;
}

const buildings = [];
let stats = { heightTag: 0, levels: 0, estimated: 0, skippedFar: 0, skippedSmall: 0, relations: 0, clippedBuildings: 0, droppedTrackOverlap: 0, droppedClipPieces: 0 };
function addPoly(poly, tags) {
  if (!poly || poly.length < 3) return;
  const { area, c } = polyAreaCentroid(poly);
  if (area < 18) { stats.skippedSmall++; return; }
  if (distToTrack(c[0], c[1]) > NEAR_TRACK_M) { stats.skippedFar++; return; }
  const { h, src, kind } = parseH(tags);
  const key = src === "height-tag" ? "heightTag" : src === "levels" ? "levels" : "estimated";
  const push = (p) => { stats[key]++; if (SHAPE_CLASSIFY) { const sc = shapeClassify(p, kind, h, src); buildings.push({ poly: p, h: sc.h, kind: sc.kind, src: "shape-classified" }); } else buildings.push({ poly: p, h: Math.round(h * 10) / 10, kind, src }); };
  if (minTrackClearance(poly) >= TRACK_MARGIN_M) { push(poly); return; }
  const pieces = clipBuilding(poly, c[0], c[1]);
  if (!pieces) { stats.droppedTrackOverlap++; return; }
  for (const p of pieces) push(p);
  if (pieces.length) stats.clippedBuildings++;
}
for (const e of data.elements) {
  if (e.type === "way" && e.tags && e.tags.building) addPoly(ringToPoly(e.nodes || []), e.tags);
  else if (e.type === "relation" && e.tags && e.tags.building) {
    stats.relations++;
    const outer = (e.members || []).filter(m => m.type === "way" && (!m.role || m.role === "outer"));
    const rings = assembleRings(outer.map(m => (ways.get(m.ref) || {}).nodes || []).filter(w => w.length));
    for (const r of rings) addPoly(ringToPoly(r), e.tags);
  }
}
const out = {
  meta: {
    trackId: TRACK_ID,
    source: "osm-extruded (option 2 prototype) — footprints+heights from OpenStreetMap, extruded client-side in RT3",
    generated: new Date().toISOString().slice(0, 10),
    attribution: "© OpenStreetMap contributors",
    frame: fr, nearTrackM: NEAR_TRACK_M,
    buildingCount: buildings.length, heightStats: stats,
    trackBoundaryRule: "every footprint kept >= " + TRACK_MARGIN_M + " m clear of the measured track boundary (centreline ± widthProfileClampedM/2); footprints crossing it are clipped to a " + CLIP_MARGIN_M + " m buffer (polygon-clipping difference vs the buffered ribbon) or dropped if clipping is unavailable/failed; every kept piece is re-checked against the margin",
    trackMarginM: TRACK_MARGIN_M, clipMarginM: CLIP_MARGIN_M,
    altSourceOption3: "Cesium OSM Buildings (Cesium ion asset 96188) can replace this source; renderer consumes {poly,h,kind} in bundle local metres either way"
  },
  buildings
};
const path = "src/data/" + TRACK_ID + "-buildings.json";
await fs.writeTextFile(path, JSON.stringify(out));
return { path, count: buildings.length, stats, sample: buildings.slice(0, 3), bytes: JSON.stringify(out).length };
