// Snapshot extracted 2026-12-24 from index.html (props-painter-roofs-gantry.js).
// index.html is the live original; this copy is for reference/replication.
function r3PitchedRoof(g, D, rec, W, H, gzOf) {
    const poly = rec.poly, n = poly.length;
    let area = 0, bl = null;
    for (let i = 0; i < n; i++) { const p = poly[i], q = poly[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!bl || l > bl.l) bl = { l, ux: (q[0] - p[0]) / (l || 1), uy: (q[1] - p[1]) / (l || 1) }; }
    area = Math.abs(area / 2);
    let umn = 1e18, umx = -1e18, vmn = 1e18, vmx = -1e18;
    for (const p of poly) { const u = p[0] * bl.ux + p[1] * bl.uy, v = -p[0] * bl.uy + p[1] * bl.ux; if (u < umn) umn = u; if (u > umx) umx = u; if (v < vmn) vmn = v; if (v > vmx) vmx = v; }
    const L = umx - umn, Dp = vmx - vmn, rectA = L * Dp;
    if (!(L >= 5 && Dp >= 4 && rectA >= 0.6 * area && rectA <= 1.5 * area)) return false;
    const wpt = (u, v, zAdd) => { const x = u * bl.ux - v * bl.uy, y = u * bl.uy + v * bl.ux; return { x, y, z: gzOf(x, y) + rec.h + zAdd }; };
    const rise = Math.max(1.1, Math.min(3.0, Dp * 0.31)), vmid = (vmn + vmx) / 2, inset = Math.min(1.2, L * 0.06);
    const wA = wpt(umn, vmn, 0), wB = wpt(umx, vmn, 0), wC = wpt(umx, vmx, 0), wE = wpt(umn, vmx, 0);
    const wR1 = wpt(umn + inset, vmid, rise), wR2 = wpt(umx - inset, vmid, rise);
    const sA = r3ToScreenZ(D, wA.x, wA.y, wA.z, W, H), sB = r3ToScreenZ(D, wB.x, wB.y, wB.z, W, H), sC = r3ToScreenZ(D, wC.x, wC.y, wC.z, W, H), sE = r3ToScreenZ(D, wE.x, wE.y, wE.z, W, H);
    const sR1 = r3ToScreenZ(D, wR1.x, wR1.y, wR1.z, W, H), sR2 = r3ToScreenZ(D, wR2.x, wR2.y, wR2.z, W, H);
    if ([sA, sB, sC, sE, sR1, sR2].some(p => p.valid === false)) return false;
    const slopeShade = (P, Q, R) => { // world-space normal vs sun, flipped to face up
      const ux = Q.x - P.x, uy = Q.y - P.y, uz = Q.z - P.z, vx = R.x - P.x, vy = R.y - P.y, vz = R.z - P.z;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const il = 1 / (Math.hypot(nx, ny, nz) || 1);
      nx *= il; ny *= il; nz *= il; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
      return 0.42 + 0.58 * Math.max(0, nx * -0.45 + ny * 0.89 + nz * 0.75);
    };
    const slate = rec.kind === "barn" ? "#3f444a" : "#4a4f55", col = r3BuildingColour(rec.kind);
    const quad = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach((p, k) => k === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)); g.closePath(); g.fill(); };
    quad([sA, sE, sR1], r3BuildingShade(col, 0.62)); // gables (brick)
    quad([sB, sC, sR2], r3BuildingShade(col, 0.62));
    quad([sA, sB, sR2, sR1], r3BuildingShade(slate, slopeShade(wA, wB, wR1)));
    quad([sE, sC, sR2, sR1], r3BuildingShade(slate, slopeShade(wE, wC, wR1)));
    g.strokeStyle = "rgba(10,12,16,0.5)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(sR1.x, sR1.y); g.lineTo(sR2.x, sR2.y); g.stroke();
    return true;
  }
  function r3DrawProps(g, D, W, H, B) {
    if (!B || race3TiltCur < 0.02 || !race3Cam) return;
    const cell = B.cell;
    const fx = Math.cos(race3Cam.head), fy = Math.sin(race3Cam.head);
    const scale = race3Cam.scale, sinT = Math.sin(race3TiltCur);
    const R = ((Math.hypot(W, H) / 2 / scale) / Math.max(0.45, Math.cos(race3TiltCur)) + 160) * (1 + (race3CamBlendCur || 0) * 1.6);
    const seen = new Set(), cands = [];
    for (let gx = Math.floor((race3Cam.x - R) / cell); gx <= Math.floor((race3Cam.x + R) / cell); gx++)
      for (let gy = Math.floor((race3Cam.y - R) / cell); gy <= Math.floor((race3Cam.y + R) / cell); gy++) {
        const arr = B.grid.get(gx + "," + gy); if (!arr) continue;
        for (const bi of arr) if (!seen.has(bi)) { seen.add(bi); const rec = B.list[bi]; cands.push({ rec, a: (rec.cx - race3Cam.x) * fx + (rec.cy - race3Cam.y) * fy }); }
      }
    cands.sort((p, q) => q.a - p.a); // far (ahead) first, near last — painter's algorithm for the tilted view
    const sun = { x: -0.45, y: 0.89 };
    for (const { rec } of cands) {
      const gzOf = (x, y) => r3TerrainActive() ? r3GroundH(x, y) : 0;
      const base = rec.poly.map(p => r3ToScreenZ(D, p[0], p[1], gzOf(p[0], p[1]), W, H));
      const top = rec.poly.map(p => r3ToScreenZ(D, p[0], p[1], gzOf(p[0], p[1]) + rec.h, W, H));
      if (race3CamBlendCur > 0.55 && (base.some(p => p.valid === false) || top.some(p => p.valid === false))) continue;
      let bMnX = 1e18, bMxX = -1e18, bMnY = 1e18, bMxY = -1e18;
      for (const p of base) { if (p.x < bMnX) bMnX = p.x; if (p.x > bMxX) bMxX = p.x; if (p.y < bMnY) bMnY = p.y; if (p.y > bMxY) bMxY = p.y; }
      for (const p of top) { if (p.x < bMnX) bMnX = p.x; if (p.x > bMxX) bMxX = p.x; if (p.y < bMnY) bMnY = p.y; if (p.y > bMxY) bMxY = p.y; }
      if (bMxX < -60 || bMnX > W + 60 || bMxY < -60 || bMnY > H + 60) continue;
      const bDetail = (bMxX - bMnX > 46 || bMxY - bMnY > 46);
      const col = r3BuildingColour(rec.kind);
      const np = rec.poly.length;
      for (let i = 0; i < np; i++) {
        const j = (i + 1) % np;
        const dx = rec.poly[j][0] - rec.poly[i][0], dy = rec.poly[j][1] - rec.poly[i][1];
        const len = Math.hypot(dx, dy); if (len < 1e-6) continue;
        if (base[i].valid === false || base[j].valid === false || top[i].valid === false || top[j].valid === false) continue;
        const nx = dy / len, ny = -dx / len; // outward normal (CCW winding)
        if (nx * fx + ny * fy >= 0) continue; // back-facing (away from viewer looking along heading)
        const shade = 0.42 + 0.58 * Math.max(0, nx * sun.x + ny * sun.y);
        g.fillStyle = rec.kind === "fence" ? "rgba(0,0,0,0)" : r3BuildingShade(col, shade); // fence mesh is alpha-textured, no solid base
        g.beginPath();
        g.moveTo(base[i].x, base[i].y); g.lineTo(base[j].x, base[j].y); g.lineTo(top[j].x, top[j].y); g.lineTo(top[i].x, top[i].y);
        g.closePath(); g.fill();
        // photo-informed facade texture (Oulton archetypes): affine-mapped tile, u along the
        // wall + v up the wall in metres (CTM = affine x dpr, matching the frame setTransform)
        const tex = (bDetail && R3_TEXTURE_TRACKS.has(race3TrackId)) ? r3BldgTex(rec.kind) : null;
        if (tex) {
          const dprS = window.devicePixelRatio || 1;
          g.save(); g.clip();
          g.setTransform(((base[j].x - base[i].x) / len) * dprS, ((base[j].y - base[i].y) / len) * dprS, ((top[i].x - base[i].x) / rec.h) * dprS, ((top[i].y - base[i].y) / rec.h) * dprS, base[i].x * dprS, base[i].y * dprS);
          const reps = Math.ceil(len / tex.worldW);
          for (let k = 0; k < reps; k++) g.drawImage(tex.cv, k * tex.worldW, 0, tex.worldW, rec.h);
          if (shade < 0.99) { g.fillStyle = "rgba(8,10,14," + ((1 - shade) * (rec.kind === "fence" ? 0.4 : 0.72)).toFixed(3) + ")"; g.fillRect(0, 0, len, rec.h); }
          g.restore();
          continue;
        }
        // facade detail: floor bands + vertical seams (clipped to this face; skipped for small-on-screen buildings)
        if (!bDetail) continue;
        g.save(); g.clip();
        g.strokeStyle = "rgba(10,12,16,0.22)"; g.lineWidth = 1;
        for (const fBand of [0.34, 0.67]) {
          g.beginPath();
          g.moveTo(base[i].x + (top[i].x - base[i].x) * fBand, base[i].y + (top[i].y - base[i].y) * fBand);
          g.lineTo(base[j].x + (top[j].x - base[j].x) * fBand, base[j].y + (top[j].y - base[j].y) * fBand);
          g.stroke();
        }
        g.strokeStyle = "rgba(10,12,16,0.13)";
        const nSeam = Math.max(0, Math.floor(len / 12));
        for (let ks = 1; ks < nSeam; ks++) {
          const t = ks / nSeam;
          g.beginPath();
          g.moveTo(base[i].x + (base[j].x - base[i].x) * t, base[i].y + (base[j].y - base[i].y) * t);
          g.lineTo(top[i].x + (top[j].x - top[i].x) * t, top[i].y + (top[j].y - top[i].y) * t);
          g.stroke();
        }
        g.restore();
      }
      const pitched = (R3_TEXTURE_TRACKS.has(race3TrackId) && (rec.kind === "house" || rec.kind === "barn")) && r3PitchedRoof(g, D, rec, W, H, gzOf);
      if (!pitched) {
      g.fillStyle = r3BuildingShade(col, 0.8);
      g.beginPath();
      top.forEach((p, k) => k === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y));
      g.closePath(); g.fill();
      // roof seams: world-axis grid every 18 m, clipped to the roof face
      if (bDetail) {
        let mnx = 1e18, mxx = -1e18, mny = 1e18, mxy = -1e18;
        for (const p of rec.poly) { mnx = Math.min(mnx, p[0]); mxx = Math.max(mxx, p[0]); mny = Math.min(mny, p[1]); mxy = Math.max(mxy, p[1]); }
        const dz = rec.h * scale * sinT;
        g.save();
        g.beginPath(); top.forEach((p, k) => k === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)); g.closePath(); g.clip();
        g.strokeStyle = "rgba(10,12,16,0.13)"; g.lineWidth = 1;
        for (let gx = Math.ceil(mnx / 18) * 18; gx < mxx; gx += 18) {
          const aP = r3ToScreenZ(D, gx, mny, gzOf(gx, (mny + mxy) / 2) + rec.h, W, H), bP = r3ToScreenZ(D, gx, mxy, gzOf(gx, (mny + mxy) / 2) + rec.h, W, H);
          g.beginPath(); g.moveTo(aP.x, aP.y); g.lineTo(bP.x, bP.y); g.stroke();
        }
        for (let gy = Math.ceil(mny / 18) * 18; gy < mxy; gy += 18) {
          const aP = r3ToScreenZ(D, mnx, gy, gzOf((mnx + mxx) / 2, gy) + rec.h, W, H), bP = r3ToScreenZ(D, mxx, gy, gzOf((mnx + mxx) / 2, gy) + rec.h, W, H);
          g.beginPath(); g.moveTo(aP.x, aP.y); g.lineTo(bP.x, bP.y); g.stroke();
        }
        g.restore();
      }
      g.strokeStyle = "rgba(15,18,22,0.5)"; g.lineWidth = 1; g.stroke();
      } // flat roof (non-house/barn kinds, or irregular footprint)
    }
  }
  function r3DrawBuildings(g, D, W, H) {
    r3DrawProps(g, D, W, H, race3Buildings);
    r3DrawProps(g, D, W, H, race3Trackside);
    r3DrawGantries(g, D, W, H);
  }
  // Gantry beams spanning the track (posts are ordinary gantry_post props; the beam is a
  // textured quad between the post tops, banner face culled like building faces).
  function r3DrawGantries(g, D, W, H) {
    if (!race3BuildingsOn || race3TiltCur < 0.02 || !race3Cam || !race3Trackside || !race3Trackside.gantries || !race3Trackside.gantries.length) return;
    const tex = r3BldgTex("banner"); if (!tex) return;
    const gzOf = (x, y) => r3TerrainActive() ? r3GroundH(x, y) : 0;
    const fx = Math.cos(race3Cam.head), fy = Math.sin(race3Cam.head);
    const sun = { x: -0.45, y: 0.89 }, dprS = window.devicePixelRatio || 1;
    for (const gn of race3Trackside.gantries) {
      const gA = gzOf(gn.a[0], gn.a[1]), gB = gzOf(gn.b[0], gn.b[1]);
      const pAT = r3ToScreenZ(D, gn.a[0], gn.a[1], gA + gn.h, W, H), pBT = r3ToScreenZ(D, gn.b[0], gn.b[1], gB + gn.h, W, H);
      const pAB = r3ToScreenZ(D, gn.a[0], gn.a[1], gA + gn.bot, W, H), pBB = r3ToScreenZ(D, gn.b[0], gn.b[1], gB + gn.bot, W, H);
      if ([pAT, pBT, pAB, pBB].some(p => p.valid === false)) continue;
      const dx = gn.b[0] - gn.a[0], dy = gn.b[1] - gn.a[1], len = Math.hypot(dx, dy) || 1, beamH = gn.h - gn.bot;
      const nx = -dy / len, ny = dx / len; // left of A->B
      // face for normal +n: bottom A->B; face for normal -n: bottom B->A. Drawn when normal . heading < 0.
      const faces = [
        { n: [nx, ny], base: pAB, along: pBB, topL: pAT },
        { n: [-nx, -ny], base: pBB, along: pAB, topL: pBT }
      ];
      for (const f of faces) {
        if (f.n[0] * fx + f.n[1] * fy >= 0) continue;
        const shade = 0.42 + 0.58 * Math.max(0, f.n[0] * sun.x + f.n[1] * sun.y);
        const topR = f.topL === pAT ? pBT : pAT;
        g.save();
        g.beginPath(); g.moveTo(f.base.x, f.base.y); g.lineTo(f.along.x, f.along.y); g.lineTo(topR.x, topR.y); g.lineTo(f.topL.x, f.topL.y); g.closePath(); g.clip();
        g.setTransform(((f.along.x - f.base.x) / len) * dprS, ((f.along.y - f.base.y) / len) * dprS, ((f.topL.x - f.base.x) / beamH) * dprS, ((f.topL.y - f.base.y) / beamH) * dprS, f.base.x * dprS, f.base.y * dprS);
        g.drawImage(tex.cv, 0, 0, len, beamH);
        if (shade < 0.99) { g.fillStyle = "rgba(8,10,14," + ((1 - shade) * 0.72).toFixed(3) + ")"; g.fillRect(0, 0, len, beamH); }
        g.restore();
        g.strokeStyle = "rgba(15,18,22,0.5)"; g.lineWidth = 1;
        g.beginPath(); g.moveTo(f.base.x, f.base.y); g.lineTo(f.along.x, f.along.y); g.lineTo(topR.x, topR.y); g.lineTo(f.topL.x, f.topL.y); g.closePath(); g.stroke();
      }
    }
  }