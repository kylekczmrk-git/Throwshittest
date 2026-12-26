// Snapshot extracted 2026-12-24 from index.html (textures-and-palette.js).
// index.html is the live original; this copy is for reference/replication.
function r3BuildingColour(kind) {
    const pal = { hotel: "#c9a86a", apartments: "#b7bec7", residential: "#c3c9d1", house: "#a4684e", commercial: "#9fb3c8", retail: "#b6c4d4", office: "#a7b8c9", industrial: "#a8a29e", warehouse: "#aaa49c", civic: "#c4b299", public: "#bfb49a", hospital: "#c9c2b8", school: "#cbb99e", church: "#b8ab90", sports_centre: "#a9bfa5", parking: "#9aa0a6", garages: "#a5a5a0", grandstand: "#9fb6c9", kiosk: "#c9b8a3", yes: "#b5bdc6", pitgarage: "#c3cbc4", paddock: "#dde1e4", barn: "#77604c", tyre_stack: "#232527", redbarrier: "#b03a30", armco: "#b9bfc4", hoarding: "#e8e9e7", marker_board: "#e8e6e0", marshal_post: "#d9742c", floodlight: "#8d9399", fence: "#aeb8bc", cone: "#d96a26", gantry_post: "#3c4147" };
    return pal[kind] || "#b5bdc6";
  }
  // Photo-informed facade textures for the Oulton archetypes (pitgarage/paddock/house/barn;
  // other tracks/kinds return null and keep the flat-shaded bands). Each tile is painted once
  // to an offscreen canvas representing worldW metres wide x building height; faces map it via
  // an affine transform (u along wall, v up wall, both in metres) so doors/windows stay
  // world-sized on any face. References: Oulton race-control building photo (white cladding,
  // dark glass bands, brick base), pit-straight/aerial photos (pale garage cladding, roller
  // doors, grey flat roofs), Cheshire brick cottage (steep slate pitched roof).
  const R3_TEXTURE_TRACKS = new Set(["oulton-park", "brands-hatch"]); // tracks with photo-informed facade textures + pitched roofs (see src/make-3d-readme.md)
  const R3_BLDG_TEX = {};
  function r3BldgTex(kind) {
    if (R3_BLDG_TEX[kind] !== undefined) return R3_BLDG_TEX[kind];
    let def = null;
    const W = 512, H = 256;
    const mk = (worldW, roofCol, paint) => { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; paint(cv.getContext("2d")); return { cv, worldW, roofCol }; };
    const rect = (x, xf, yf, fw, fh, col) => { x.fillStyle = col; x.fillRect(xf * W, (1 - yf - fh) * H, fw * W, fh * H); };
    const win = (x, xf, yf, fw, fh, frame, glass) => { rect(x, xf - 0.004, yf - 0.012, fw + 0.008, fh + 0.024, frame || "#e8e4da"); rect(x, xf, yf, fw, fh, glass || "#2e3d4b"); x.fillStyle = "rgba(255,255,255,0.35)"; x.fillRect((xf + fw / 2 - 0.0015) * W, (1 - yf - fh) * H, 0.003 * W, fh * H); x.fillRect(xf * W, (1 - yf - fh / 2) * H, fw * W, 0.006 * H); };
    if (kind === "pitgarage") def = mk(24, "#878d89", x => {
      rect(x, 0, 0, 1, 1, "#c3cbc4");
      for (let b = 0; b < 6; b++) { // 6 bays: roller door + window strip each
        rect(x, b / 6 + 0.035, 0.04, 0.097, 0.58, "#596066");
        x.strokeStyle = "rgba(20,24,28,0.45)"; x.lineWidth = 1.2;
        for (let sLine = 1; sLine < 7; sLine++) { const yy = (1 - 0.04 - sLine * 0.082) * H; x.beginPath(); x.moveTo((b / 6 + 0.035) * W, yy); x.lineTo((b / 6 + 0.132) * W, yy); x.stroke(); }
        rect(x, b / 6 + 0.03, 0.72, 0.107, 0.1, "#2c3844");
        x.strokeStyle = "rgba(10,12,16,0.5)"; x.beginPath(); x.moveTo((b / 6 + 0.035) * W, 0.5 * H); x.lineTo((b / 6 + 0.035) * W, 0.82 * H); x.stroke();
      }
      rect(x, 0, 0, 1, 0.045, "#7d847e");
    });
    else if (kind === "paddock") def = mk(28, "#969ca0", x => {
      rect(x, 0, 0, 1, 1, "#dde1e4");
      x.strokeStyle = "rgba(40,48,56,0.28)"; x.lineWidth = 1.2;
      for (const fy of [0.22, 0.44, 0.72, 0.9]) { x.beginPath(); x.moveTo(0, (1 - fy) * H); x.lineTo(W, (1 - fy) * H); x.stroke(); }
      rect(x, 0, 0, 1, 0.16, "#9a5f4c"); // brick base (race-control photo)
      x.strokeStyle = "rgba(50,26,18,0.35)";
      for (let rLine = 1; rLine < 5; rLine++) { x.beginPath(); x.moveTo(0, (1 - rLine * 0.032) * H); x.lineTo(W, (1 - rLine * 0.032) * H); x.stroke(); }
      rect(x, 0.015, 0.56, 0.97, 0.14, "#25303c"); // dark glass band
      x.fillStyle = "rgba(255,255,255,0.16)";
      for (let mull = 1; mull < 14; mull++) x.fillRect((0.015 + mull * 0.97 / 14) * W, 0.3 * H, 1.5, 0.14 * H);
      for (let iw = 0; iw < 7; iw++) win(x, 0.06 + iw * 0.13, 0.8, 0.055, 0.1, "#cfd6db", "#31404e");
      rect(x, 0.46, 0, 0.08, 0.34, "#3a4550"); // entrance
    });
    else if (kind === "house") def = mk(16, "#4a4f55", x => {
      rect(x, 0, 0, 1, 1, "#a4684e");
      x.lineWidth = 1;
      for (let row = 0; row < 22; row++) { // brick courses
        const yy = (row + 0.5) * H / 22; x.strokeStyle = "rgba(60,30,20,0.28)"; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy); x.stroke();
        x.strokeStyle = "rgba(60,30,20,0.16)"; const off = (row % 2) * 14;
        for (let jx = off; jx < W; jx += 28) { x.beginPath(); x.moveTo(jx, yy - H / 44); x.lineTo(jx, yy + H / 44); x.stroke(); }
      }
      win(x, 0.08, 0.56, 0.15, 0.24); win(x, 0.36, 0.56, 0.15, 0.24); win(x, 0.72, 0.56, 0.15, 0.24);
      win(x, 0.08, 0.2, 0.15, 0.24); win(x, 0.72, 0.2, 0.15, 0.24);
      rect(x, 0.455, 0, 0.09, 0.44, "#6e2f26"); // door
      rect(x, 0.445, 0.44, 0.11, 0.025, "#d8cfc2");
    });
    else if (kind === "barn") def = mk(20, "#3f444a", x => {
      rect(x, 0, 0, 1, 1, "#77604c");
      x.strokeStyle = "rgba(30,20,12,0.32)"; x.lineWidth = 1.4;
      for (let vx = 0; vx <= W; vx += 18) { x.beginPath(); x.moveTo(vx, 0); x.lineTo(vx, H); x.stroke(); }
      x.fillStyle = "rgba(30,20,12,0.28)"; x.fillRect(0, (1 - 0.62) * H, W, 5);
      rect(x, 0.39, 0, 0.22, 0.55, "#3d3630"); // big barn door
      x.strokeStyle = "rgba(200,190,170,0.35)"; x.lineWidth = 3;
      x.beginPath(); x.moveTo(0.39 * W, (1 - 0.55) * H); x.lineTo(0.61 * W, H); x.stroke();
      win(x, 0.12, 0.68, 0.09, 0.14, "#8d99a6"); win(x, 0.8, 0.68, 0.09, 0.14, "#8d99a6");
    });
    else if (kind === "tyre_stack") def = mk(10, "#232527", x => {
      rect(x, 0, 0, 1, 1, "#232527");
      for (let band = 0; band < 4; band++) {
        const y0 = (1 - (band + 1) * 0.25) * H;
        x.fillStyle = "rgba(0,0,0,0.55)"; x.fillRect(0, y0, W, 4);
        x.fillStyle = "rgba(255,255,255,0.10)"; x.fillRect(0, y0 + 4, W, 3);
        x.fillStyle = "rgba(0,0,0,0.35)";
        for (let seg = 0; seg < 16; seg++) x.fillRect(seg * W / 16, y0, 2, H * 0.25);
      }
    });
    else if (kind === "redbarrier") def = mk(8, "#b03a30", x => {
      rect(x, 0, 0, 1, 1, "#b03a30");
      rect(x, 0, 0.82, 1, 0.18, "#e8e4da");
      x.fillStyle = "rgba(60,10,8,0.5)";
      for (let seg = 1; seg < 4; seg++) x.fillRect(seg * W / 4, 0, 3, H);
      x.fillStyle = "rgba(255,255,255,0.14)"; x.fillRect(0, 0.3 * H, W, 6);
    });
    else if (kind === "armco") def = mk(12, "#a9b0b5", x => {
      rect(x, 0, 0, 1, 1, "#c3c9cd");
      for (const fy of [0.28, 0.5, 0.72]) { const yy = (1 - fy) * H; x.fillStyle = "rgba(70,78,84,0.85)"; x.fillRect(0, yy - 3, W, 6); x.fillStyle = "rgba(255,255,255,0.5)"; x.fillRect(0, yy - 6, W, 3); }
      x.fillStyle = "rgba(60,66,72,0.55)";
      for (let px = 0; px < W; px += 64) x.fillRect(px, 0.62 * H, 7, 0.38 * H);
      rect(x, 0, 0, 1, 0.06, "#8d959a");
    });
    else if (kind === "hoarding") def = mk(12, "#d8d9d6", x => {
      rect(x, 0, 0, 1, 1, "#eef0ec");
      const cols = ["#c22f2f", "#2456a8", "#e8b81c", "#2e2e2e", "#3f7d4e"];
      for (let bI = 0; bI < 5; bI++) rect(x, 0.04 + bI * 0.192, 0.3, 0.16, 0.42, cols[bI]);
      x.fillStyle = "rgba(20,24,28,0.75)";
      for (let bI = 0; bI < 5; bI++) x.fillRect((0.06 + bI * 0.192) * W, 0.38 * H, 0.12 * W, 0.05 * H);
      rect(x, 0, 0, 1, 0.07, "#9aa0a2");
      rect(x, 0, 0.93, 1, 0.07, "#9aa0a2");
    });
    else if (kind === "marker_board") def = mk(4, "#dcd8d0", x => {
      rect(x, 0, 0.18, 1, 0.82, "#f0eee8");
      const cw = W / 4, chH = H * 0.82 / 3;
      x.fillStyle = "#c22f2f";
      for (let ry = 0; ry < 3; ry++) for (let rx = 0; rx < 4; rx++) if ((rx + ry) % 2 === 0) x.fillRect(rx * cw, (1 - 0.18 - 0.82) * H + ry * chH, cw, chH);
      rect(x, 0, 0, 1, 0.18, "#5a5e60");
    });
    else if (kind === "marshal_post") def = mk(6, "#8d9399", x => {
      rect(x, 0, 0, 1, 1, "#e8e2d4");
      rect(x, 0, 0, 1, 0.45, "#d9742c");
      rect(x, 0.08, 0.55, 0.84, 0.18, "#232b33");
      rect(x, 0, 0.88, 1, 0.12, "#6e4a2f");
    });
    else if (kind === "floodlight") def = mk(6, "#8d9399", x => {
      rect(x, 0, 0, 1, 1, "#9aa1a6");
      x.fillStyle = "rgba(40,46,52,0.6)"; x.fillRect(0.44 * W, 0, 0.12 * W, H);
      rect(x, 0, 0.86, 1, 0.14, "#2c333a");
      x.fillStyle = "#d8e2e8";
      for (let lamp = 0; lamp < 4; lamp++) x.fillRect((0.08 + lamp * 0.24) * W, 0.1 * H, 0.16 * W, 0.06 * H);
    });
    else if (kind === "fence") def = mk(10, "#aeb8bc", x => {
      x.fillStyle = "rgba(175,188,194,0.16)"; x.fillRect(0, 0, W, H);
      x.strokeStyle = "rgba(185,198,204,0.55)"; x.lineWidth = 1.4;
      for (let dx = -H; dx < W; dx += 22) { x.beginPath(); x.moveTo(dx, 0); x.lineTo(dx + H, H); x.stroke(); x.beginPath(); x.moveTo(dx + H, 0); x.lineTo(dx, H); x.stroke(); }
      x.fillStyle = "rgba(105,115,122,0.85)";
      for (let px = 0; px <= W; px += 86) x.fillRect(px - 3, 0, 6, H);
      x.fillStyle = "rgba(105,115,122,0.9)"; x.fillRect(0, 0, W, 5); x.fillRect(0, H - 5, W, 5);
    });
    else if (kind === "cone") def = mk(4, "#d96a26", x => {
      rect(x, 0, 0, 1, 1, "#d96a26");
      rect(x, 0, 0.42, 1, 0.2, "#f2ede2");
      rect(x, 0, 0, 1, 0.1, "#b34d18");
    });
    else if (kind === "gantry_post") def = mk(8, "#3c4147", x => {
      rect(x, 0, 0, 1, 1, "#454b52");
      x.strokeStyle = "rgba(16,18,22,0.7)"; x.lineWidth = 4;
      for (let dx = -H; dx < W; dx += 42) { x.beginPath(); x.moveTo(dx, 0); x.lineTo(dx + H * 0.4, H); x.stroke(); x.beginPath(); x.moveTo(dx + H * 0.4, 0); x.lineTo(dx, H); x.stroke(); }
    });
    else if (kind === "banner") def = mk(24, "#23262a", x => {
      rect(x, 0, 0, 1, 1, "#1d2024");
      const cols = ["#e8b81c", "#c22f2f", "#e8b81c", "#2456a8", "#e8b81c"];
      for (let bI2 = 0; bI2 < 5; bI2++) rect(x, 0.05 + bI2 * 0.19, 0.28, 0.15, 0.44, cols[bI2]);
      x.fillStyle = "rgba(255,255,255,0.85)";
      for (let bI2 = 0; bI2 < 5; bI2++) x.fillRect((0.07 + bI2 * 0.19) * W, 0.55 * H, 0.11 * W, 0.08 * H);
    });
    R3_BLDG_TEX[kind] = def;
    return def;
  }
  // Boundary guard: a building is only ever drawn if its whole footprint stays at least
  // R3_BUILDING_TRACK_MARGIN metres outside the measured track boundary (centreline ±
  // widthProfileClampedM/2). The shipped Long Beach data is already clipped to this rule
  // at generation time (fetch-buildings.js); this runtime check is defence in depth so
  // any future/foreign building data still cannot overlap the track.
  const R3_BUILDING_TRACK_MARGIN = 2;