// Brands Hatch trackside props within 20 m of the measured track boundary — items that
// existed in the imagery but were not modelled (tyre walls, Armco, debris fencing,
// advertising hoardings, chequered marker boards, apex cones, marshal posts,
// floodlights). Trees and vehicles are deliberately excluded. No overhead gantry
// is modelled: none is visible in the Brands Hatch photo evidence.
// (Adapted 2026-12-24 from the Oulton Park version for the Make 3D application;
// Oulton original preserved as fetch-trackside-backup-oulton-final.js. Curvature
// clusters are derived from the bundle; Brands specials are identified by apex s:
// Paddock Hill Bend (first tight right, s~255) and Clark Curve (s~3409, onto the
// pit straight). Pit-straight side convention at Brands: heading ENE at s=0,
// garages/office on the right (-n, inside), grandstands on the left (+n).)
// Run via execute_js eval wrapper:
//   const txt = await fs.readTextFile("src/tools/track-pipeline/fetch-trackside.js");
//   const runner = eval("(async () => {" + txt + "})"); return await runner();
// Output: src/data/oulton-park-trackside.json — { meta, props:[{poly,h,kind}], gantries:[{a,b,h,bot}] }
// Deterministic from the bundle centreline/widths (curvature clusters) + photo-confirmed
// placements (see meta.evidence). Renderer consumes {poly,h,kind} like buildings.
const TRACK_ID = "brands-hatch";
const bundle = JSON.parse(await fs.readTextFile("src/data/" + TRACK_ID + "-simulation.json"));
const C = bundle.centreline.sigma5Centreline, Wp = bundle.section6.widthProfileClampedM, N = C.length;
const cum = [0];
for (let i = 1; i <= N; i++) { const a = C[i - 1], c = C[i % N]; cum.push(cum[i - 1] + Math.hypot(c.x - a.x, c.y - a.y)); }
const TOTAL = cum[N];
const wrapS = (s) => ((s % TOTAL) + TOTAL) % TOTAL;
function sampleAt(s) {
  s = wrapS(s);
  let lo = 0, hi = N;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid - 1; }
  const j = Math.min(lo, N - 1), segLen = cum[j + 1] - cum[j] || 1, f = (s - cum[j]) / segLen;
  const a = C[j], b = C[(j + 1) % N];
  const pA = sampleAtRaw(j), pB = sampleAtRaw((j + 1) % N);
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, hw: (pA + (pB - pA) * f) / 2, s };
}
function sampleAtRaw(i) { return Wp[((i % N) + N) % N] || 12; }
function headingAt(s) {
  const a = sampleAt(s - 5), b = sampleAt(s + 5);
  const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
  return { tx: dx / l, ty: dy / l, nx: -dy / l, ny: dx / l }; // n = left of heading
}
function kappaAtI(i) {
  const a = C[(((i - 12) % N) + N) % N], p = C[i], c = C[(i + 12) % N];
  const ux = p.x - a.x, uy = p.y - a.y, vx = c.x - p.x, vy = c.y - p.y;
  const la = Math.hypot(ux, uy), lb = Math.hypot(vx, vy), lc = Math.hypot(c.x - a.x, c.y - a.y);
  if (la < 1e-6 || lb < 1e-6 || lc < 1e-6) return 0;
  return 2 * (ux * vy - uy * vx) / (la * lb * lc);
}
// curvature clusters (R<220), merged across <60 m gaps — same analysis as the survey
const samples = [];
for (let i = 0; i < N; i += 5) { const k = kappaAtI(i); samples.push({ i, s: cum[i], R: Math.abs(k) > 1e-9 ? 1 / Math.abs(k) : 9999, k }); }
const clusters = [];
{
  let cur = null;
  const close = () => {
    if (cur && cur.rows.length >= 4) {
      let apex = cur.rows[0];
      for (const r of cur.rows) if (Math.abs(r.k) > Math.abs(apex.k)) apex = r;
      clusters.push({ s0: cur.rows[0].s, s1: cur.rows[cur.rows.length - 1].s, apexS: apex.s, R: Math.round(1 / Math.abs(apex.k)), dir: apex.k > 0 ? "L" : "R" });
    }
    cur = null;
  };
  for (const r of samples) { if (r.R < 220) { if (!cur) cur = { rows: [r] }; else cur.rows.push(r); } else close(); }
  close();
  const merged = [];
  for (const c of clusters) {
    const last = merged[merged.length - 1];
    if (last && c.s0 - last.s1 < 60) { last.s1 = c.s1; if (c.R < last.R) { last.apexS = c.apexS; last.R = c.R; last.dir = c.dir; } }
    else merged.push({ ...c });
  }
  clusters.length = 0; clusters.push(...merged);
}
const paddockHill = clusters.find(c => c.apexS > 150 && c.apexS < 350);  // Paddock Hill Bend (gravel trap + tyre wall outside in aerial; Armco inside descent)
const clarkCurve = clusters.find(c => c.apexS > 3300 && c.apexS < 3500); // Clark Curve onto Brabham (pit) Straight
const outsideSign = (dir) => dir === "L" ? -1 : 1; // x left-normal: outside of a left turn is -n, of a right turn +n

const props = [];
function pathPts(s0, s1, step, sign, off) {
  const pts = [];
  const len = s1 - s0;
  for (let s = s0; s <= s1 + 0.01; s += step) {
    const p = sampleAt(s), hd = headingAt(s);
    pts.push([p.x + sign * hd.nx * (p.hw + off), p.y + sign * hd.ny * (p.hw + off)]);
  }
  if (pts.length < 2) return pts;
  return pts;
}
function prismPath(pts, thick, h, kind) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    if (l < 0.5) continue;
    const nx = -dy / l, ny = dx / l, t = thick / 2;
    props.push({ poly: [[a[0] - nx * t, a[1] - ny * t], [b[0] - nx * t, b[1] - ny * t], [b[0] + nx * t, b[1] + ny * t], [a[0] + nx * t, a[1] + ny * t]].map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]), h, kind });
  }
}
function rectProp(cx, cy, hd, alongT, alongN, h, kind) {
  const ht = alongT / 2, hn = alongN / 2;
  const corners = [[-ht, -hn], [ht, -hn], [ht, hn], [-ht, hn]].map(([u, v]) => [Math.round((cx + hd.tx * u + hd.nx * v) * 10) / 10, Math.round((cy + hd.ty * u + hd.ny * v) * 10) / 10]);
  props.push({ poly: corners, h, kind });
}
function propAt(s, sign, off, alongT, alongN, h, kind) {
  const p = sampleAt(s), hd = headingAt(s);
  rectProp(p.x + sign * hd.nx * (p.hw + off), p.y + sign * hd.ny * (p.hw + off), hd, alongT, alongN, h, kind);
}
function inArc(s, a0, a1) { s = wrapS(s); a0 = wrapS(a0); a1 = wrapS(a1); return a0 <= a1 ? (s >= a0 && s <= a1) : (s >= a0 || s <= a1); }

// --- tyre walls at tight-corner apexes (photos/aerial: Paddock Hill black tyre wall; Clark Curve tyre stacks) ---
for (const c of clusters) {
  if (c.R >= 70) continue;
  const sg = outsideSign(c.dir);
  prismPath(pathPts(c.apexS - 25, c.apexS + 25, 5, sg, 3.8), 0.55, 1.0, "tyre_stack");
  // apex cone on the inside verge (photo: orange cone at Cascades apex)
  propAt(c.apexS, -sg, 0.9, 0.45, 0.45, 0.55, "cone");
  // marshal post hut outside the apex
  propAt(c.apexS + 10, sg, 6, 1.3, 1.3, 2.2, "marshal_post");
}
// --- Armco outside medium/tight corners (photos: Old Hall foreground, Lodge approach, Clay Hill inside) ---
for (const c of clusters) {
  if (c.R >= 110) continue;
  const sg = outsideSign(c.dir);
  const segs = [];
  for (let s = c.s0 - 40; s <= c.s1 + 40; s += 8) if (!inArc(s, c.apexS - 25, c.apexS + 25)) segs.push(s);
  // build runs of consecutive samples
  let run = [];
  const flush = (r) => { if (r.length >= 2) prismPath(pathPts(r[0], r[r.length - 1], 8, sg, 2.2), 0.18, 0.75, "armco"); run = []; };
  for (const s of segs) { if (run.length && s - run[run.length - 1] > 20) flush(run); run.push(s); }
  flush(run);
}
// Paddock Hill inside Armco (aerial: guardrail lining the inside of the descent) + pit-straight outside Armco (Brabham Straight photo)
if (paddockHill) prismPath(pathPts(paddockHill.apexS - 80, paddockHill.apexS + 80, 8, -outsideSign(paddockHill.dir), 2.2), 0.18, 0.75, "armco");
prismPath(pathPts(TOTAL - 260, TOTAL - 260 + 440, 8, 1, 2.2), 0.18, 0.75, "armco"); // outside (+n, grandstand side) of Brabham Straight, wraps through s=0
// --- debris fencing on Brabham Straight both sides (photo) ---
prismPath(pathPts(TOTAL - 260, TOTAL - 260 + 440, 10, 1, 3.4), 0.12, 3.0, "fence");   // outside debris fence above Armco
prismPath(pathPts(TOTAL - 200, TOTAL - 200 + 380, 10, -1, 3.2), 0.12, 3.0, "fence");  // pit-wall-side fencing (inside, -n)
// --- advertising hoardings: outside of Brabham Straight (photo boards) + Clark Curve infield ---
for (let s = TOTAL - 200; s <= TOTAL + 150; s += 13) propAt(s, 1, 6, 4.2, 0.25, 1.1, "hoarding");
if (clarkCurve) for (let s = clarkCurve.apexS - 90; s <= clarkCurve.apexS + 90; s += 13) propAt(s, -outsideSign(clarkCurve.dir), 6, 4.2, 0.25, 1.0, "hoarding");
// --- chequered marker boards on corner approaches (photos: board on the approach at Stirlings/Brabham) ---
for (const c of clusters) {
  if (c.R >= 160) continue;
  const sg = outsideSign(c.dir);
  propAt(c.apexS - 170, sg, 2.5, 0.12, 1.1, 1.15, "marker_board");
  propAt(c.apexS - 95, sg, 2.5, 0.12, 1.1, 1.15, "marker_board");
}
// --- floodlight poles, pit-straight infield (aerial/photo lamp posts) ---
for (const s of [40, 150, 260, 370]) propAt(s, -1, 16, 0.35, 0.35, 12, "floodlight");
propAt(TOTAL - 20, -1, 16, 0.35, 0.35, 12, "floodlight");
// --- overhead gantry: none at Brands Hatch (no gantry visible in the photo evidence: Brabham Straight + aerial frames) ---
const gantries = [];
const counts = {};
for (const p of props) counts[p.kind] = (counts[p.kind] || 0) + 1;
// hard audit: every prop footprint point must be >= 0.5 m outside the measured boundary, <= 20 m from it
let minClear = 1e9, maxClear = -1e9;
for (const p of props) for (const q of p.poly) {
  let best = 1e18;
  for (let i = 0; i < N; i += 5) { const d = Math.hypot(q[0] - C[i].x, q[1] - C[i].y) - (Wp[i] || 12) / 2; if (d < best) best = d; }
  minClear = Math.min(minClear, best); maxClear = Math.max(maxClear, best);
}
const out = {
  meta: {
    trackId: TRACK_ID, generated: new Date().toISOString().slice(0, 10),
    scope: "Brands Hatch only; props within 20 m of the measured track boundary; trees and vehicles excluded (user instruction)",
    evidence: "Wikimedia Commons photos in scratch/refs/brands-*.jpg (Brabham Straight pit straight with debris fencing + race-control tower, brands-hatch-main aerial: Paddock Hill gravel/tyre wall + Clark Curve, brands-stirlings-4016704 Armco/marshal post, brands-paddocks-* paddock buildings); placements derived deterministically from bundle centreline curvature clusters (generator fetch-trackside.js, adapted from the Oulton version). No overhead gantry modelled: none visible in the Brands photo evidence.",
    propCount: props.length, counts, gantryCount: gantries.length,
    audit: { minBoundaryClearanceM: Math.round(minClear * 10) / 10, maxBoundaryClearanceM: Math.round(maxClear * 10) / 10, rule: "every footprint point >=0.5 m outside and <=20 m from the measured boundary (centreline ± widthProfileClampedM/2)" },
    clusters: clusters.map(c => ({ apexS: Math.round(c.apexS), R: c.R, dir: c.dir }))
  },
  props, gantries
};
await fs.writeTextFile("src/data/" + TRACK_ID + "-trackside.json", JSON.stringify(out));
return { path: "src/data/" + TRACK_ID + "-trackside.json", counts, gantry: gantries, audit: out.meta.audit, clusters: out.meta.clusters };
