// Track outline extraction pipeline v3 (async-function body; run via execute_js eval wrapper).
// Input: track map image in any common style (thin centreline, filled ribbon, ribbon outline,
// coloured line over photo/map; labels allowed).
// Method: downscale to <=MAX_DIM -> ink masks (dark/teal, red, saturated, light) -> largest
// component -> optional dilation (bridge small gaps) -> Zhang-Suen thinning -> leaf-prune ->
// pixel DFS main-loop walk (straightest-first + backtracking). If no mask mode closes that way,
// fall back to a graph face-traversal loop finder on the compressed skeleton.
// Constants INPUT_IMAGE / OUTPUT_SVG / MAX_DIM / DILATE / FORCE_MODE may be regex-replaced per run.
const INPUT_IMAGE = "scratch/sample-snetterton-map.png";
const OUTPUT_SVG = "src/tracks/snetterton-circuit.svg";
const MAX_DIM = 900;
const DILATE = 0;
const ERODE = 0;
const FORCE_MODE = null;
const FORCE_METHOD = null;
// (per-run variants replace the constants above via regex)
const DP_TOLERANCE = 1.2;
const STROKE_WIDTH = 7;
const STROKE_COLOR = "#e8eef7";

const bytes = await fs.readFile(INPUT_IMAGE);
const srcBmp = await createImageBitmap(new Blob([bytes], {type: INPUT_IMAGE.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg"}));
let W = srcBmp.width, H = srcBmp.height;
const scale0 = Math.min(1, MAX_DIM / Math.max(W, H));
W = Math.round(W * scale0); H = Math.round(H * scale0);
const cv = new OffscreenCanvas(W, H); const ctx = cv.getContext("2d");
ctx.drawImage(srcBmp, 0, 0, W, H);
const img = ctx.getImageData(0, 0, W, H).data; const N = W * H;
const S = W / 512;
const NB = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

function buildMask(mode) {
  const m = new Uint8Array(N);
  for (let p = 0; p < N; p++) { const i = p * 4, r = img[i], g = img[i + 1], b = img[i + 2], a = img[i + 3];
    if (a < 128) continue;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    const teal = g >= 90 && g > r + 35 && b > r + 20 && lum < 210;
    let ink = false;
    if (mode === "dark") ink = lum < 110 || teal;
    else if (mode === "red") ink = r > 110 && r > g + 50 && r > b + 50;
    else if (mode === "saturated") ink = (mx - mn) > 70 && lum < 215;
    else ink = lum < 205;
    if (ink) m[p] = 1; }
  return m;
}
function largestComponent(m) {
  const seen = new Uint8Array(N); let best = null; const stack = [];
  for (let s = 0; s < N; s++) { if (!m[s] || seen[s]) continue; const comp = []; stack.length = 0; stack.push(s); seen[s] = 1;
    while (stack.length) { const p = stack.pop(); comp.push(p); const x = p % W, y = (p / W) | 0;
      for (const [dx, dy] of NB) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const q = ny * W + nx; if (m[q] && !seen[q]) { seen[q] = 1; stack.push(q); } } }
    if (!best || comp.length > best.length) best = comp; }
  return best || [];
}
function dilateBin(bin, iters) {
  let cur = bin;
  for (let it = 0; it < iters; it++) {
    const nxt = new Uint8Array(cur);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x; if (!cur[p]) continue;
      if (x > 0) nxt[p - 1] = 1; if (x < W - 1) nxt[p + 1] = 1; if (y > 0) nxt[p - W] = 1; if (y < H - 1) nxt[p + W] = 1; }
    cur = nxt;
  }
  return cur;
}
function erodeBin(bin, iters) {
  let cur = bin;
  for (let it = 0; it < iters; it++) {
    const nxt = new Uint8Array(N);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x;
      if (cur[p] && cur[p - 1] && cur[p + 1] && cur[p - W] && cur[p + W]) nxt[p] = 1; }
    cur = nxt;
  }
  return cur;
}
function skeletonOf(compBin) {
  const skel = new Uint8Array(compBin);
  const P = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : skel[y * W + x];
  let changed = true, iter = 0;
  while (changed && iter < 300) { changed = false; iter++;
    for (let step = 0; step < 2; step++) { const del = [];
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { if (!skel[y * W + x]) continue;
        const p2 = P(x, y - 1), p3 = P(x + 1, y - 1), p4 = P(x + 1, y), p5 = P(x + 1, y + 1), p6 = P(x, y + 1), p7 = P(x - 1, y + 1), p8 = P(x - 1, y), p9 = P(x - 1, y - 1);
        const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9; if (B < 2 || B > 6) continue;
        let A = 0; const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2]; for (let k = 0; k < 8; k++) if (seq[k] === 0 && seq[k + 1] === 1) A++;
        if (A !== 1) continue;
        if (step === 0) { if (p2 * p4 * p6 !== 0) continue; if (p4 * p6 * p8 !== 0) continue; } else { if (p2 * p4 * p8 !== 0) continue; if (p2 * p6 * p8 !== 0) continue; }
        del.push(y * W + x); }
      if (del.length) { changed = true; for (const p of del) skel[p] = 0; } } }
  return skel;
}
function pruneLeaves(skel) {
  const deg = new Int32Array(N); const queue = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x; if (!skel[p]) continue;
    let d = 0; for (const [dx, dy] of NB) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H && skel[ny * W + nx]) d++; }
    deg[p] = d; if (d <= 1) queue.push(p); }
  let removed = 0, qi = 0;
  while (qi < queue.length) { const p = queue[qi++]; if (!skel[p]) continue;
    skel[p] = 0; removed++;
    const x = p % W, y = (p / W) | 0;
    for (const [dx, dy] of NB) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const q = ny * W + nx;
      if (skel[q]) { if (--deg[q] <= 1) queue.push(q); } } }
  return removed;
}
function neighOf(skel, p) { const x = p % W, y = (p / W) | 0, out = [];
  for (const [dx, dy] of NB) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const q = ny * W + nx; if (skel[q]) out.push(q); } return out; }
function walkLoopFaces(skel) {
  // Clean pixel graph: 8-neighbour skeleton adjacency, dropping diagonal edges
  // that shortcut a corner already connected via an orthogonal neighbour.
  const inS = p => skel[p] === 1;
  const adj = new Map();
  const skelPx = [];
  for (let p = 0; p < N; p++) if (skel[p]) skelPx.push(p);
  for (const p of skelPx) {
    const x = p % W, y = (p / W) | 0; const ns = [];
    for (const [dx, dy] of NB) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const q = ny * W + nx; if (!inS(q)) continue;
      if (dx && dy && (inS(y * W + nx) || inS(ny * W + x))) continue;
      ns.push(q);
    }
    adj.set(p, ns);
  }
  // leaf-prune on the cleaned graph
  const alive = new Set(skelPx);
  const deg = new Map();
  const queue = [];
  for (const p of skelPx) { const d = adj.get(p).length; deg.set(p, d); if (d <= 1) queue.push(p); }
  let qi = 0;
  while (qi < queue.length) {
    const p = queue[qi++]; if (!alive.has(p)) continue;
    alive.delete(p);
    for (const q of adj.get(p)) if (alive.has(q)) { const d = deg.get(q) - 1; deg.set(q, d); if (d <= 1) queue.push(q); }
  }
  if (alive.size < 150) return { closed: false, path: [], note: "pruned away (" + alive.size + ")" };
  // largest alive component
  let bestComp = null; const seenC = new Set();
  for (const s of alive) {
    if (seenC.has(s)) continue;
    const comp = []; const stack = [s]; seenC.add(s);
    while (stack.length) { const p = stack.pop(); comp.push(p);
      for (const q of adj.get(p)) if (alive.has(q) && !seenC.has(q)) { seenC.add(q); stack.push(q); } }
    if (!bestComp || comp.length > bestComp.length) bestComp = comp;
  }
  if (!bestComp || bestComp.length < 150) return { closed: false, path: [], note: "no big component" };
  const inC = new Set(bestComp);
  const PXY = p => [p % W, (p / W) | 0];
  // directed-edge face traversal (right-hand rule), pick max-|area| face
  const visited = new Set();
  let bestFace = null;
  for (const u0 of bestComp) {
    for (const v0 of adj.get(u0)) {
      if (!inC.has(v0)) continue;
      if (visited.has(u0 * N + v0)) continue;
      const face = [u0]; let u = u0, v = v0, steps = 0, ok = true;
      while (steps++ < bestComp.length * 2 + 100) {
        visited.add(u * N + v);
        face.push(v);
        if (v === u0) break;
        const [vx, vy] = PXY(v), [ux, uy] = PXY(u);
        const revAng = Math.atan2(uy - vy, ux - vx);
        let bestW = -1, bestDelta = Infinity;
        for (const w of adj.get(v)) {
          if (!inC.has(w)) continue;
          let delta;
          if (w === u) delta = 2 * Math.PI;
          else { const [wx, wy] = PXY(w); delta = Math.atan2(wy - vy, wx - vx) - revAng; while (delta <= 0) delta += 2 * Math.PI; while (delta > 2 * Math.PI) delta -= 2 * Math.PI; }
          if (delta < bestDelta) { bestDelta = delta; bestW = w; }
        }
        if (bestW < 0) { ok = false; break; }
        u = v; v = bestW;
        if (steps > bestComp.length * 2 + 5) { ok = false; break; }
      }
      if (!ok || v !== u0 || face.length < 100) continue;
      face.pop(); // drop duplicate closing vertex
      let area2 = 0;
      for (let i = 0; i < face.length; i++) { const [x1, y1] = PXY(face[i]); const [x2, y2] = PXY(face[(i + 1) % face.length]); area2 += x1 * y2 - x2 * y1; }
      const absA = Math.abs(area2);
      if (!bestFace || absA > bestFace.absA) bestFace = { path: face.slice(), absA, len: face.length };
    }
  }
  if (!bestFace) return { closed: false, path: [], note: "no face" };
  return { closed: true, path: bestFace.path, expansions: 0, faceLen: bestFace.len, faceArea: Math.round(bestFace.absA / 2) };
}
function walkLoopPixel(skel) {
  let start = -1, bestY = 1e9, bestX = 1e9;
  for (let p = 0; p < N; p++) { if (!skel[p]) continue; const x = p % W, y = (p / W) | 0; if (y < bestY || (y === bestY && x < bestX)) { bestY = y; bestX = x; start = p; } }
  if (start < 0) return { closed: false, path: [], expansions: 0 };
  const path = [start]; const visited = new Set([start]);
  const frames = [{ cands: null, idx: 0 }];
  function orderedCands(cur, prev) {
    const cs = neighOf(skel, cur).filter(q => q !== prev && !visited.has(q));
    if (cs.length <= 1) return cs;
    const fromP = path[Math.max(0, path.length - 6)];
    const vx = (cur % W) - (fromP % W), vy = ((cur / W) | 0) - ((fromP / W) | 0);
    return cs.map(q => { const dx = (q % W) - (cur % W), dy = ((q / W) | 0) - ((cur / W) | 0);
      const dot = (dx * vx + dy * vy) / ((Math.hypot(dx, dy) * Math.hypot(vx, vy)) || 1); return { q, s: 1 - dot }; })
      .sort((a, b) => a.s - b.s).map(o => o.q);
  }
  let closed = false, expansions = 0;
  frames[0].cands = orderedCands(start, -1);
  while (frames.length && expansions < 200000) {
    const fr = frames[frames.length - 1];
    const cur = path[path.length - 1];
    if (path.length > 150 && neighOf(skel, cur).includes(start)) { closed = true; break; }
    if (fr.idx < (fr.cands ? fr.cands.length : 0)) {
      const nxt = fr.cands[fr.idx++]; expansions++;
      if (visited.has(nxt)) continue;
      path.push(nxt); visited.add(nxt);
      const prev = path.length > 1 ? path[path.length - 2] : -1;
      frames.push({ cands: orderedCands(nxt, prev), idx: 0 });
    } else { frames.pop(); const done = path.pop(); visited.delete(done); }
  }
  return { closed, path, expansions };
}
function walkLoopGraph(skel) {
  const deg = new Int16Array(N);
  for (let p = 0; p < N; p++) if (skel[p]) deg[p] = neighOf(skel, p).length;
  const PXY = p => [p % W, (p / W) | 0];
  let hasJunction = false;
  for (let p = 0; p < N; p++) if (skel[p] && deg[p] !== 2) { hasJunction = true; break; }
  if (!hasJunction) {
    let start = -1; for (let p = 0; p < N; p++) if (skel[p]) { start = p; break; }
    if (start < 0) return { closed: false, path: [] };
    const path = [start]; let prev = -1, cur = start, guard = 0;
    while (guard++ < N) { const nxts = neighOf(skel, cur).filter(q => q !== prev); if (!nxts.length) break;
      let nxt = nxts[0]; if (nxts.length > 1) { const [px, py] = PXY(prev < 0 ? cur : prev); let bd = -1; for (const q of nxts) { const [qx, qy] = PXY(q); const d = (qx - px) ** 2 + (qy - py) ** 2; if (d > bd) { bd = d; nxt = q; } } }
      if (nxt === start) return { closed: path.length > 100, path, expansions: 0 };
      path.push(nxt); prev = cur; cur = nxt; }
    return { closed: false, path: [] };
  }
  const nodeId = new Int32Array(N).fill(-1);
  const nodes = [];
  for (let p = 0; p < N; p++) { if (!skel[p] || deg[p] < 3 || nodeId[p] >= 0) continue;
    const id = nodes.length; const pixels = []; const stack = [p]; nodeId[p] = id;
    while (stack.length) { const q = stack.pop(); pixels.push(q);
      for (const t of neighOf(skel, q)) if (deg[t] >= 3 && nodeId[t] < 0) { nodeId[t] = id; stack.push(t); } }
    nodes.push({ pixels }); }
  for (let p = 0; p < N; p++) if (skel[p] && deg[p] <= 1 && nodeId[p] < 0) { nodeId[p] = nodes.length; nodes.push({ pixels: [p] }); }
  const edges = []; const seenChain = new Set();
  for (let si = 0; si < nodes.length; si++) {
    for (const p of nodes[si].pixels) {
      for (const q0 of neighOf(skel, p)) {
        if (nodeId[q0] === si) continue;
        const chain = [p, q0]; let prev = p, cur = q0, ok = true, guard = 0;
        while (nodeId[cur] < 0 && guard++ < N) {
          const nxts = neighOf(skel, cur).filter(t => t !== prev);
          if (!nxts.length) { ok = false; break; }
          let nxt = nxts[0];
          if (nxts.length > 1) { const [px, py] = PXY(prev); let bd = -1; for (const t of nxts) { const [tx, ty] = PXY(t); const d = (tx - px) ** 2 + (ty - py) ** 2; if (d > bd) { bd = d; nxt = t; } } }
          prev = cur; cur = nxt; chain.push(cur);
        }
        if (!ok || nodeId[cur] < 0) continue;
        const a1 = chain[1], a2 = chain[chain.length - 2];
        const key = a1 < a2 ? a1 + "_" + a2 : a2 + "_" + a1;
        if (seenChain.has(key)) continue;
        seenChain.add(key);
        edges.push({ a: si, b: nodeId[cur], pts: chain });
      }
    }
  }
  if (!edges.length) return { closed: false, path: [] };
  const adj = nodes.map(() => []);
  edges.forEach((e, ei) => { adj[e.a].push({ e: ei, dir: 1 }); adj[e.b].push({ e: ei, dir: -1 }); });
  function faceCycles(rule) {
    const visited = new Set(); const cycles = [];
    const keyOf = (ei, dir) => ei + ":" + dir;
    for (let ei0 = 0; ei0 < edges.length; ei0++) for (const dir0 of [1, -1]) {
      if (visited.has(keyOf(ei0, dir0))) continue;
      const cyc = []; let ei = ei0, dir = dir0, steps = 0;
      while (!visited.has(keyOf(ei, dir)) && steps++ < edges.length * 2 + 10) {
        visited.add(keyOf(ei, dir)); cyc.push([ei, dir]);
        const e = edges[ei]; const node = dir > 0 ? e.b : e.a;
        const seq = dir > 0 ? e.pts : [...e.pts].reverse();
        const endPt = PXY(seq[seq.length - 1]); const nearPt = PXY(seq[Math.max(0, seq.length - 5)]);
        const inAng = Math.atan2(endPt[1] - nearPt[1], endPt[0] - nearPt[0]);
        const revAng = Math.atan2(-Math.sin(inAng), -Math.cos(inAng));
        let best = null, bestDelta = rule > 0 ? 1e9 : -1e9;
        for (const cand of adj[node]) {
          const ce = edges[cand.e];
          const seqC = cand.dir > 0 ? ce.pts : [...ce.pts].reverse();
          const fromPt = PXY(seqC[Math.min(4, seqC.length - 1)]);
          const nodePt = PXY(seqC[0]);
          const outAng = Math.atan2(fromPt[1] - nodePt[1], fromPt[0] - nodePt[0]);
          let delta = outAng - revAng; while (delta <= 0) delta += 2 * Math.PI; while (delta >= 2 * Math.PI) delta -= 2 * Math.PI;
          if (rule > 0) { if (delta < bestDelta) { bestDelta = delta; best = cand; } }
          else { if (delta > bestDelta) { bestDelta = delta; best = cand; } }
        }
        if (!best) break;
        ei = best.e; dir = best.dir;
      }
      if (cyc.length >= 3) {
        const poly = []; let len = 0;
        for (const [fei, fdir] of cyc) { const fe = edges[fei]; const seq = fdir > 0 ? fe.pts : [...fe.pts].reverse();
          for (let k = poly.length ? 1 : 0; k < seq.length; k++) poly.push(seq[k]); }
        for (let i = 0; i < poly.length; i++) { const [x1, y1] = PXY(poly[i]); const [x2, y2] = PXY(poly[(i + 1) % poly.length]); len += Math.hypot(x2 - x1, y2 - y1); }
        cycles.push({ poly, len });
      }
    }
    return cycles;
  }
  let bestC = null;
  for (const rule of [1, -1]) for (const c of faceCycles(rule)) {
    if (c.poly.length > 100 && (!bestC || c.len > bestC.len)) bestC = c;
  }
  if (!bestC) return { closed: false, path: [] };
  return { closed: true, path: bestC.poly, expansions: 0 };
}
function chaikin(poly) { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length];
  out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]]); out.push([0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]); } return out; }
function dpOpen(points, tol) { const keep = new Uint8Array(points.length); keep[0] = keep[points.length - 1] = 1; const st = [[0, points.length - 1]];
  while (st.length) { const [a, b] = st.pop(); const [x1, y1] = points[a], [x2, y2] = points[b]; const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1e-9; let maxd = 0, maxi = -1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((points[i][0] - x1) * dy - (points[i][1] - y1) * dx) / len; if (d > maxd) { maxd = d; maxi = i; } }
    if (maxd > tol && maxi > 0) { keep[maxi] = 1; st.push([a, maxi], [maxi, b]); } }
  return points.filter((_, i) => keep[i]); }

const MODES = FORCE_MODE ? [FORCE_MODE] : ["dark", "red", "saturated", "light"];
const attempts = [];
const prepared = []; // per-mode skeleton bins, reused by graph phase
for (const mode of MODES) {
  const mask = buildMask(mode);
  const comp = largestComponent(mask);
  if (comp.length < N * 0.003) { attempts.push({ mode, comp: comp.length, note: "too small" }); prepared.push(null); continue; }
  let bin = new Uint8Array(N); for (const p of comp) bin[p] = 1;
  if (DILATE > 0) bin = dilateBin(bin, DILATE);
  if (ERODE > 0) bin = erodeBin(bin, ERODE);
  let skel = skeletonOf(bin);
  const skelCount = skel.reduce((s, v) => s + v, 0);
  const pruned = new Uint8Array(skel);
  const removed = pruneLeaves(pruned);
  let useSkel = pruned, prunedFlag = true;
  if (skelCount - removed < skelCount * 0.3) { useSkel = skel; prunedFlag = false; }
  const comp2 = largestComponent(useSkel);
  const bin2 = new Uint8Array(N); for (const p of comp2) bin2[p] = 1;
  prepared.push(bin2);
  let fres = (FORCE_METHOD === "pixel") ? { closed: false, path: [] } : walkLoopFaces(bin2);
  let method = (FORCE_METHOD === "pixel") ? "pixel" : "faces";
  if (!fres.closed) { fres = walkLoopPixel(bin2); method = "pixel"; }
  const { closed, path, expansions } = fres;
  attempts.push({ mode, comp: comp.length, skel: skelCount, pruned: prunedFlag ? removed : 0, loopPts: path.length, closed, expansions, method, faceArea: fres.faceArea || null });
  if (closed) {
    const pts = path.map(p => [p % W, (p / W) | 0]);
    return await finishLoop(pts, mode, method, expansions, attempts);
  }
}
for (let mi = 0; mi < MODES.length; mi++) {
  const bin2 = prepared[mi]; if (!bin2) continue;
  const g = walkLoopGraph(bin2);
  attempts.push({ mode: MODES[mi], closed: g.closed, loopPts: g.path.length, method: "graph" });
  if (g.closed) {
    const pts = g.path.map(p => [p % W, (p / W) | 0]);
    return await finishLoop(pts, MODES[mi], "graph", 0, attempts);
  }
}
return { W, H, closed: false, error: "no mask mode produced a closed loop", attempts };

async function finishLoop(pts, mode, method, expansions, attempts) {
  const smooth = chaikin(chaikin(pts));
  let far = 0, fd = -1; for (let i = 0; i < smooth.length; i++) { const d = (smooth[i][0] - smooth[0][0]) ** 2 + (smooth[i][1] - smooth[0][1]) ** 2; if (d > fd) { fd = d; far = i; } }
  const s1 = dpOpen(smooth.slice(0, far + 1), DP_TOLERANCE * S);
  const s2 = dpOpen(smooth.slice(far).concat([smooth[0]]), DP_TOLERANCE * S);
  const simple = s1.concat(s2.slice(1, -1));
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const [x, y] of smooth) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
  const pad = 14 * S;
  const vb = `${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${(maxX - minX + 2 * pad).toFixed(1)} ${(maxY - minY + 2 * pad).toFixed(1)}`;
  const d = simple.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ") + " Z";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" fill="none"><path d="${d}" stroke="${STROKE_COLOR}" stroke-width="${(STROKE_WIDTH * S).toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  await fs.writeTextFile(OUTPUT_SVG, svg);
  return { W, H, mode, method, closed: true, expansions, loopPts: pts.length, simplePts: simple.length, bbox: [minX, minY, maxX, maxY].map(v => Math.round(v)), svgBytes: svg.length, output: OUTPUT_SVG, attempts };
}
