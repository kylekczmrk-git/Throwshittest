// Headless preview contact sheets for generated car models.
// Loads models/*.js specs in a page, builds each with a minimal copy of the
// loft builder (same station/detail/H-helper contract as index.html), renders
// a front-3/4 thumbnail per car, and screenshots sheets of 12 to previews/.
// Best-effort by design: the workflow runs this with continue-on-error.
//
// Env: PREVIEW_LIMIT (default 24), PREVIEW_MODELS, PREVIEW_OUT.
import puppeteer from "puppeteer";
import { readFileSync, readdirSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const modelsDir = process.env.PREVIEW_MODELS || join(here, "..", "models");
const outDir = process.env.PREVIEW_OUT || join(here, "..", "previews");
const limit = parseInt(process.env.PREVIEW_LIMIT || "24", 10) || 24;

const files = readdirSync(modelsDir).filter((f) => f.endsWith(".js")).sort().slice(0, limit);
if (!files.length) { console.log("preview: no model files, skipping"); process.exit(0); }
mkdirSync(outDir, { recursive: true });
const specsJs = files.map((f) => readFileSync(join(modelsDir, f), "utf8")).join("\n").replaceAll("</script", "<\\/script");

const pageJs = `
import * as THREE from "https://esm.sh/three@0.160.0";
function loftMesh(stations, mat, yBotFixed) {
  const ringOf = (st) => {
    const x = st[0], w = st[1], yb = st.length > 3 ? st[2] : yBotFixed, yt = st[st.length > 3 ? 3 : 2];
    const ym = yb + (yt - yb) * 0.35, ys = yb + (yt - yb) * 0.78, yc = yt + (yt - yb) * 0.04;
    return [[x, yb, -w * 0.80], [x, ym, -w], [x, ys, -w * 0.97], [x, yt, -w * 0.82], [x, yc, -w * 0.40], [x, yc, 0], [x, yc, w * 0.40], [x, yt, w * 0.82], [x, ys, w * 0.97], [x, ym, w], [x, yb, w * 0.80]];
  };
  const rings = stations.map(ringOf), P = rings[0].length, pos = [], idx = [];
  for (const ring of rings) for (const p of ring) pos.push(p[0], p[1], p[2]);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < P; j++) {
    const a = i * P + j, b = i * P + (j + 1) % P, c = (i + 1) * P + j, d = (i + 1) * P + (j + 1) % P;
    idx.push(a, c, b, b, c, d);
  }
  for (const end of [0, rings.length - 1]) {
    const ring = rings[end]; let cx = 0, cy = 0, cz = 0;
    for (const p of ring) { cx += p[0]; cy += p[1]; cz += p[2]; }
    const ci = pos.length / 3; pos.push(cx / P, cy / P, cz / P);
    for (let j = 0; j < P; j++) { const a = end * P + j, b = end * P + (j + 1) % P; if (end === 0) idx.push(ci, a, b); else idx.push(ci, b, a); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m;
}
function buildModel(spec, paintHex) {
  const { L, W, wb } = spec;
  const paint = new THREE.MeshPhongMaterial({ color: new THREE.Color(paintHex), shininess: 70, specular: 0x666666 });
  const glass = new THREE.MeshPhongMaterial({ color: 0x16222e, shininess: 80, specular: 0x44586e });
  const darkTrim = new THREE.MeshPhongMaterial({ color: 0x1c1e22, shininess: 25 });
  const tyreM = new THREE.MeshPhongMaterial({ color: 0x141518, shininess: 8 });
  const rimM = new THREE.MeshPhongMaterial({ color: spec.rimColor != null ? spec.rimColor : 0xc7ccd4, shininess: 90, specular: 0x888888 });
  const barrelM = new THREE.MeshPhongMaterial({ color: spec.barrelColor != null ? spec.barrelColor : 0x2c2f33, shininess: 30 });
  const hubM = new THREE.MeshPhongMaterial({ color: 0x8f959e, shininess: 60 });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0x8f1d20 });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfff2cf });
  const clearMat = new THREE.MeshPhongMaterial({ color: 0xafc3d4, shininess: 90, specular: 0x99aabb });
  const amberMat = new THREE.MeshBasicMaterial({ color: 0xd9821e });
  const chromeMat = new THREE.MeshPhongMaterial({ color: 0xd8dde3, shininess: 110, specular: 0xaaaaaa });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf2f2ee });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xb02020 });
  const G = new THREE.Group();
  function box(sx, sy, sz, x, y, z, mat, rz, ry) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z); if (rz) m.rotation.z = rz; if (ry) m.rotation.y = ry;
    m.castShadow = true; G.add(m); return m;
  }
  function cyl(r, len, x, y, z, mat, axis) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), mat);
    m.position.set(x, y, z);
    if (axis === "x") m.rotation.z = Math.PI / 2; else if (axis === "z") m.rotation.x = Math.PI / 2;
    m.castShadow = true; G.add(m); return m;
  }
  G.add(loftMesh(spec.lower, paint, spec.yBot));
  if (spec.cabin) G.add(loftMesh(spec.cabin, glass));
  if (spec.roof) G.add(loftMesh(spec.roof, spec.roofMat === "glass" ? glass : paint));
  if (spec.spine) G.add(loftMesh(spec.spine, paint));
  box(L * 0.86, 0.18, W * 0.76, 0, spec.yBot + 0.06, 0, darkTrim);
  function wheel(x, z, r, tyreW) {
    const sgn = z > 0 ? 1 : -1;
    const g = new THREE.Group(); g.position.set(x, r, z); G.add(g);
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(r, r, tyreW, 22), tyreM);
    tyre.rotation.x = Math.PI / 2; tyre.castShadow = true; g.add(tyre);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.60, r * 0.60, tyreW * 0.92, 16), barrelM);
    barrel.rotation.x = Math.PI / 2; g.add(barrel);
    for (let k = 0; k < (spec.spokes || 5); k++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(r * 1.14, r * 0.13, 0.025), rimM);
      sp.position.set(0, 0, sgn * (tyreW / 2 + 0.008)); sp.rotation.z = k * Math.PI / (spec.spokes || 5);
      sp.castShadow = true; g.add(sp);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.20, r * 0.20, tyreW + 0.03, 10), hubM);
    hub.rotation.x = Math.PI / 2; g.add(hub);
  }
  const wzF = W * 0.48 - spec.wheelWF / 2 + 0.03, wzR = W * 0.48 - spec.wheelWR / 2 + 0.03;
  wheel(wb / 2, wzF, spec.wheelRF, spec.wheelWF); wheel(wb / 2, -wzF, spec.wheelRF, spec.wheelWF);
  wheel(-wb / 2, wzR, spec.wheelRR, spec.wheelWR); wheel(-wb / 2, -wzR, spec.wheelRR, spec.wheelWR);
  if (spec.detail) spec.detail({ box, cyl, paint, glass, darkTrim, tailMat, headMat, clearMat, amberMat, chromeMat, whiteMat, redMat, three: THREE, add: (m) => { G.add(m); return m; } });
  return G;
}
const specs = window.R3_LOFT_SPECS || {};
const kinds = Object.keys(specs).sort();
const palette = ["#b8bcc0", "#c23b2e", "#2e5fc2", "#3aa655", "#e0a02c", "#7a4fd0"];
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(460, 300); renderer.shadowMap.enabled = true;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9db4c8);
scene.add(new THREE.HemisphereLight(0xcfe4ff, 0x8a7f70, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(5, 10, 4); sun.castShadow = true; scene.add(sun);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshPhongMaterial({ color: 0x555b52 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const cam = new THREE.PerspectiveCamera(38, 460 / 300, 0.1, 200);
const sheets = [];
let errors = 0;
kinds.forEach((kind, idx) => {
  if (idx % 12 === 0) {
    const sheet = document.createElement("div"); sheet.className = "sheet"; sheet.hidden = true;
    document.body.appendChild(sheet); sheets.push(sheet);
  }
  const sheet = sheets[sheets.length - 1];
  const cell = document.createElement("div"); cell.className = "cell";
  const label = document.createElement("div"); label.className = "label";
  const spec = specs[kind];
  label.textContent = kind + " — " + (spec.name || "");
  cell.appendChild(label); sheet.appendChild(cell);
  try {
    const group = buildModel(spec, palette[idx % palette.length]);
    scene.add(group);
    const dist = spec.L * 1.55;
    cam.position.set(dist * 0.78, spec.H * 1.7 + 0.7, dist * 0.66);
    cam.lookAt(0, spec.H * 0.38, 0);
    renderer.render(scene, cam);
    const img = document.createElement("img"); img.src = renderer.domElement.toDataURL();
    cell.insertBefore(img, label);
    scene.remove(group);
    group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  } catch (e) {
    errors++;
    const err = document.createElement("div"); err.className = "err"; err.textContent = "ERROR: " + e.message;
    cell.appendChild(err);
  }
});
window.__sheetCount = sheets.length;
window.__showSheet = (i) => { sheets.forEach((s, j) => { s.hidden = j !== i; }); };
if (sheets.length) window.__showSheet(0);
document.title = "DONE:" + kinds.length + ":" + errors;
`;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#233;font-family:sans-serif}
.sheet{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px;background:#9db4c8}
.cell{background:#33424f;color:#fff;padding:4px}
.cell img{width:100%;display:block}
.label{font-size:13px;padding:3px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.err{color:#ff9d9d;font-size:13px;padding:8px}
</style></head><body>
<script>${specsJs}</script>
<script type="module">${pageJs}</script>
</body></html>`;

const browser = await puppeteer.launch({
  headless: "new",
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-angle=swiftshader"],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1520, height: 1040 });
  page.on("console", (m) => console.log("[page]", m.text()));
  page.on("pageerror", (e) => console.log("[pageerror]", e.message));
  await page.setContent(html, { waitUntil: "networkidle0", timeout: 180000 });
  await page.waitForFunction(() => document.title.startsWith("DONE"), { timeout: 240000 });
  const info = await page.evaluate(() => ({ title: document.title, sheets: window.__sheetCount || 0 }));
  console.log("preview:", info.title, "sheets:", info.sheets);
  for (let i = 0; i < info.sheets; i++) {
    await page.evaluate((j) => window.__showSheet(j), i);
    await new Promise((r) => setTimeout(r, 150));
    const out = join(outDir, "sheet-" + String(i + 1).padStart(3, "0") + ".png");
    await page.screenshot({ path: out });
    console.log("wrote", out);
  }
} finally {
  await browser.close();
}
