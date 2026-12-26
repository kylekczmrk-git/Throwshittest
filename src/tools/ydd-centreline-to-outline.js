// Convert a YourDataDriven track-map.svg centreline path into our outline SVG format
// (async-function body; run via execute_js eval wrapper).
// YDD SVGs contain: path[0] = filled ribbon outline, path[1] = dense closed centreline
// polyline (fill:none, stroke:#111, single subpath ending in Z). We take that centreline,
// Douglas-Peucker simplify it, scale coordinates x2.5 and emit a transparent single-stroke SVG.
// Constants INPUT_SVG / OUTPUT_SVG may be regex-replaced per run.
const INPUT_SVG = "scratch/track-sources/croft-ydd-svg.svg";
const OUTPUT_SVG = "src/tracks/croft-circuit.svg";
const SCALE = 2.5;
const DP_TOL = 0.35; // in source units (viewBox ~209 wide)

const s = await fs.readTextFile(INPUT_SVG);
const pathTags = [...s.matchAll(/<path([^>]*)>/g)].map(m => m[1]);
function attr(tag, name) { const m = tag.match(new RegExp(name + '="([^"]*)"')); return m ? m[1] : null; }
let centre = null, centreInfo = null;
for (let i = 0; i < pathTags.length; i++) {
  const tag = pathTags[i];
  const d = attr(tag, "d") || "";
  const subs = d.split("M").filter(x => x.trim().length);
  if (subs.length !== 1) continue;
  const pts = [...d.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(m => [+m[1], +m[2]]);
  if (pts.length < 300) continue;
  const closedZ = /Z\s*$/.test(d.trim());
  const endDist = Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]);
  if (!closedZ && endDist > 2) continue; // open polyline whose ends don't meet: not a loop centreline
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const [x, y] of pts) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  const w = maxX - minX, h = maxY - minY;
  const cand = { idx: i, pts, fill: attr(tag, "fill"), stroke: attr(tag, "stroke"), w, h, area: w * h };
  // prefer the candidate with the largest bbox area among dense closed single-subpath paths
  if (!centre || cand.area > centre.area) { centre = cand; centreInfo = { idx: i, points: pts.length, fill: cand.fill, stroke: cand.stroke, bbox: [minX, minY, maxX, maxY].map(v => +v.toFixed(1)) }; }
}
if (!centre) return { error: "no centreline candidate path found", pathCount: pathTags.length };

function dpOpen(points, tol) {
  const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1;
  const st = [[0, points.length - 1]];
  while (st.length) { const [a, b] = st.pop(); const [x1, y1] = points[a], [x2, y2] = points[b];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1e-9; let maxd = 0, maxi = -1;
    for (let i = a + 1; i < b; i++) { const dd = Math.abs((points[i][0] - x1) * dy - (points[i][1] - y1) * dx) / len; if (dd > maxd) { maxd = dd; maxi = i; } }
    if (maxd > tol && maxi > 0) { keep[maxi] = 1; st.push([a, maxi], [maxi, b]); } }
  return points.filter((_, i) => keep[i]);
}
let pts = centre.pts;
// drop duplicated closing point if present
const first = pts[0], last = pts[pts.length - 1];
if (pts.length > 1 && Math.hypot(first[0] - last[0], first[1] - last[1]) < 0.05) pts = pts.slice(0, -1);
// split at farthest point from pts[0] for closed-loop DP (as in extract v3)
let far = 0, fd = -1;
for (let i = 0; i < pts.length; i++) { const dd = (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2; if (dd > fd) { fd = dd; far = i; } }
const s1 = dpOpen(pts.slice(0, far + 1), DP_TOL);
const s2 = dpOpen(pts.slice(far).concat([pts[0]]), DP_TOL);
const simple = s1.concat(s2.slice(1, -1)).map(([x, y]) => [x * SCALE, y * SCALE]);
let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
for (const [x, y] of centre.pts) { const X = x * SCALE, Y = y * SCALE; minX = Math.min(minX, X); minY = Math.min(minY, Y); maxX = Math.max(maxX, X); maxY = Math.max(maxY, Y); }
const pad = 14;
const vb = `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(maxX - minX + 2 * pad).toFixed(1)} ${(maxY - minY + 2 * pad).toFixed(1)}`;
const d = simple.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ") + " Z";
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="none"><path d="${d}" stroke="#e8eef7" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
await fs.writeTextFile(OUTPUT_SVG, svg);
return { output: OUTPUT_SVG, centre: centreInfo, simplePts: simple.length, svgBytes: svg.length };
