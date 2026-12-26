// Car-model generator: roster entry (name + length/width/height) -> loft spec file.
//
// One output file per car: models/auto<ref>.js, registering into
// window.R3_LOFT_SPECS in exactly the same shape as the hand-built specs in
// src/car-models/ of the Perchance generator (bmw120.js, r92cp.js, serena.js),
// so generated files drop into src/car-models/ unchanged once synced.
//
// Body style is classified from the car name (keyword rules) with dimension-
// ratio fallbacks, then a parametric station template per style is scaled to
// the car's real L/W/H. Wheelbase is not in the roster data, so it is
// estimated per style (wbFrac * L) — the main known approximation.
// Hand-modelled cars are skipped by default (see R3_AUTO_SKIP_REFS).
//
// Usage: node generator/generate.mjs [--data path] [--out dir] [--refs 1001,1002]
//        [--styles coupe,van] [--limit N] [--offset N] [--include-hand]
// Env equivalents: R3GEN_DATA R3GEN_OUT R3GEN_LIMIT R3GEN_OFFSET R3GEN_REFS
//                  R3GEN_STYLES R3GEN_INCLUDE_HAND=1

// ==== CORE BEGIN (pure JS, no Node APIs — kept extractable for tests) ====
const R3_AUTO_SKIP_REFS = new Set([2395, 239501, 1093, 1928, 2060, 2918]);

function r3AutoRound3(n) { return Number(Number(n).toFixed(3)); }

function r3AutoClassify(name, d) {
  const n = " " + String(name || "").toLowerCase() + " ";
  const has = (...ws) => ws.some((w) => n.includes(w));
  const L = d.lengthM, H = d.heightM;
  if (has("race car", "prototype", "group c", "groupc", "lmp1", "lmp2", "le mans", "lemans", "gtp", "silhouette")) return "race";
  if (has("pickup", "hilux", "triton", "d-max", "d-maxx", "navara", "tacoma", "tundra", "f-150", "silverado", "sierra", "colorado", "canyon", "gladiator", "strada", "pika")) return "pickup";
  if (has(" van ", "minivan", "panel van", "cargo van", "vanette", "serena", "step wgn", "stepwgn", "odyssey", "alphard", "vellfire", "hiace", "delica", "noah", "voxy", "townace", "liteace", "spacia", "freed", "sienta", "bongo", "nv200", "nv350", "urvan", "caravan", "estima", "every wagon", "sambar")) return "van";
  if (has("roadster", "convertible", "cabriolet", "spider", "spyder", "mx-5", "mx5", "miata", "s2000", "boxster", "elise", "exige", "barchetta", "speedster", "z4 ", "z3 ", "slk ", "open top")) return "roadster";
  if (has("suv", "land cruiser", "landcruiser", "range rover", "defender", "discovery", "freelander", "evoque", "pajero", "jimny", "bronco", "wrangler", "x-trail", "cr-v", "rav4", "rav-4", "forester", "outback", "crosstrek", "qashqai", "juke", "tiguan", "touareg", "tucson", "santa fe", "sportage", "sorento", "cx-5", "cx-9", "cx-3", "cayenne", "macan", "vitara", "s-cross", "kicks", "hr-v", "vezel", "tahoe", "suburban", "escalade", "navigator", "expedition", "yukon", "terios")) return "suv";
  if (has("hatch", "golf gti", "gti ", "polo gti", "fiesta st", "focus st", "focus rs", "megane", "clio", "leon cupra", "astra vxr", "civic type r", "mazdaspeed3", "yaris gr", "gr yaris", "corolla hatch")) return "hatch";
  if (has("coupe", " coupe", "supra", "silvia", "180sx", "200sx", "240sx", "rx-7", "rx7", "celica", "prelude", "integra", "nsx", "fto", "mustang", "camaro", "corvette", "firebird", "trans am", "viper", "fairlady", "350z", "370z", "brz", "ae86", "mr2", "countach", "diablo", "murcielago", "huracan", "aventador", "911", "carrera", "audi tt", "rcz", "tiburon", "sc430", "lfa", "gt-r", "gtr")) return "coupe";
  // Dimension-ratio fallbacks (name gave nothing away).
  const hl = H / L;
  if (H >= 1.68 && hl >= 0.34) return "van";
  if (H >= 1.56 && hl >= 0.325) return "suv";
  if (L >= 4.0 && hl <= 0.29) return "coupe";
  return "sedan";
}

// Parametric templates. lower: [xFrac*L, halfWFrac*(W/2), yFrac*beltY] with
// beltY = belt*H. cabin: [xFrac*L, halfWFrac*(W/2), botFrac*H, topFrac*H].
const R3_AUTO_STYLES = {
  coupe: { wbFrac: 0.58, belt: 0.67, yBot: 0.13, wheelRFac: 0.235, tyreWFac: 0.12, spokes: 5, doors: 2, lampRz: -0.32,
    lowerYMul: [0.80, 0.92, 1, 1, 1, 1.05, 1.10],
    lower: [[0.50, 0.80, 0.80], [0.46, 0.97, 0.90], [0.30, 1, 0.98], [0.05, 1, 1], [-0.25, 1, 1.01], [-0.42, 0.99, 1.05], [-0.50, 0.90, 1.12]],
    cabin: [[0.20, 0.64, 0.60, 0.94], [0.02, 0.80, 0.62, 1.0], [-0.16, 0.82, 0.62, 1.0], [-0.34, 0.80, 0.62, 0.82], [-0.46, 0.74, 0.60, 0.68]] },
  hatch: { wbFrac: 0.60, belt: 0.64, yBot: 0.14, wheelRFac: 0.225, tyreWFac: 0.11, spokes: 5, doors: 4, lampRz: -0.18,
    lowerYMul: [0.90, 0.98, 1, 1, 1, 1.08, 1.20],
    lower: [[0.50, 0.82, 0.82], [0.45, 0.98, 0.92], [0.28, 1, 0.99], [0.0, 1, 1], [-0.30, 0.99, 1.03], [-0.44, 0.97, 1.10], [-0.50, 0.88, 1.22]],
    cabin: [[0.24, 0.66, 0.58, 0.92], [0.06, 0.82, 0.60, 1.0], [-0.28, 0.84, 0.60, 1.0], [-0.44, 0.80, 0.60, 0.84], [-0.495, 0.72, 0.58, 0.66]] },
  sedan: { wbFrac: 0.61, belt: 0.65, yBot: 0.14, wheelRFac: 0.225, tyreWFac: 0.11, spokes: 5, doors: 4, lampRz: -0.22,
    lowerYMul: [0.88, 0.97, 1, 1, 1, 1.03, 1.08],
    lower: [[0.50, 0.82, 0.82], [0.45, 0.98, 0.92], [0.28, 1, 0.99], [0.0, 1, 1], [-0.30, 1, 1.02], [-0.44, 0.98, 1.04], [-0.50, 0.90, 1.10]],
    cabin: [[0.22, 0.66, 0.60, 0.90], [0.04, 0.82, 0.62, 1.0], [-0.20, 0.84, 0.62, 1.0], [-0.34, 0.80, 0.62, 0.85], [-0.44, 0.76, 0.62, 0.72]] },
  van: { wbFrac: 0.62, belt: 0.59, yBot: 0.17, wheelRFac: 0.19, tyreWFac: 0.115, spokes: 6, doors: 4, lampRz: -0.12, rimColor: 0x777d84,
    lowerYMul: [0.98, 1, 1, 1, 1, 1, 1.02],
    lower: [[0.50, 0.82, 0.92], [0.45, 0.98, 0.99], [0.28, 1, 1], [0.0, 1, 1], [-0.30, 1, 1], [-0.44, 0.99, 1.01], [-0.50, 0.90, 1.03]],
    cabin: [[0.32, 0.66, 0.52, 0.94], [0.24, 0.84, 0.54, 1.0], [-0.40, 0.86, 0.54, 1.0], [-0.485, 0.78, 0.54, 0.80]] },
  suv: { wbFrac: 0.62, belt: 0.62, yBot: 0.18, wheelRFac: 0.205, tyreWFac: 0.12, spokes: 5, doors: 4, lampRz: -0.15,
    lowerYMul: [0.92, 1, 1, 1, 1, 1.06, 1.16],
    lower: [[0.50, 0.84, 0.84], [0.45, 0.99, 0.94], [0.28, 1, 1], [0.0, 1, 1], [-0.30, 0.99, 1.03], [-0.44, 0.97, 1.08], [-0.50, 0.88, 1.18]],
    cabin: [[0.26, 0.68, 0.56, 0.90], [0.08, 0.84, 0.58, 1.0], [-0.34, 0.84, 0.58, 1.0], [-0.47, 0.78, 0.58, 0.76]] },
  roadster: { wbFrac: 0.56, belt: 0.68, yBot: 0.12, wheelRFac: 0.23, tyreWFac: 0.115, spokes: 5, doors: 2, lampRz: -0.30, noRoof: true,
    lowerYMul: [0.82, 0.94, 1, 1, 1, 1.04, 1.10],
    lower: [[0.50, 0.80, 0.82], [0.46, 0.97, 0.92], [0.30, 1, 0.99], [0.05, 1, 1], [-0.25, 1, 1.01], [-0.42, 0.99, 1.04], [-0.50, 0.90, 1.12]],
    cabin: [[0.14, 0.58, 0.58, 0.80], [-0.02, 0.76, 0.60, 0.84], [-0.24, 0.78, 0.60, 0.78]] },
  pickup: { wbFrac: 0.60, belt: 0.63, yBot: 0.18, wheelRFac: 0.205, tyreWFac: 0.12, spokes: 6, doors: 4, lampRz: -0.18,
    lowerYMul: [0.92, 1, 1, 1, 1, 1.02, 1.04],
    lower: [[0.50, 0.84, 0.86], [0.45, 0.99, 0.95], [0.28, 1, 1], [0.0, 1, 1], [-0.30, 1, 1.01], [-0.44, 0.99, 1.02], [-0.50, 0.90, 1.05]],
    cabin: [[0.24, 0.68, 0.56, 0.90], [0.04, 0.82, 0.58, 1.0], [-0.18, 0.84, 0.58, 1.0], [-0.24, 0.80, 0.58, 0.72]] },
  race: { wbFrac: 0.58, belt: 0.66, yBot: 0.06, wheelRFac: 0.30, tyreWFac: 0.185, spokes: 5, doors: 0, lampRz: -0.08, rimColor: 0x22252a, barrelColor: 0x9aa0a6,
    lowerYMul: [0.62, 0.82, 0.96, 1, 1, 1.02, 1.05],
    lower: [[0.50, 0.86, 0.72], [0.45, 0.99, 0.82], [0.30, 1, 0.95], [0.05, 1, 1], [-0.25, 1, 1.01], [-0.42, 0.99, 1.03], [-0.50, 0.92, 1.06]],
    cabin: [[0.30, 0.42, 0.55, 0.80], [0.06, 0.66, 0.56, 0.97], [-0.16, 0.70, 0.56, 1.0], [-0.44, 0.62, 0.54, 0.86], [-0.50, 0.50, 0.52, 0.72]],
    roofPts: [[0.10, 0.50, 0.97, 1.04], [-0.30, 0.44, 0.80, 0.98], [-0.50, 0.30, 0.68, 0.86]] },
};

function r3AutoNumericSpec(ref, entry) {
  const L = entry.lengthM, W = entry.widthM, H = entry.heightM;
  const style = r3AutoClassify(entry.name, entry);
  const T = R3_AUTO_STYLES[style];
  const wb = r3AutoRound3(Math.min(L - 1.15, Math.max(1.9, L * T.wbFrac)));
  const beltY = H * T.belt;
  const lower = T.lower.map((p, i) => [
    r3AutoRound3(p[0] * L), r3AutoRound3(p[1] * W / 2), r3AutoRound3(p[2] * beltY * (T.lowerYMul ? T.lowerYMul[i] : 1)),
  ]);
  const cabin = T.cabin.map((p) => [
    r3AutoRound3(p[0] * L), r3AutoRound3(p[1] * W / 2), r3AutoRound3(p[2] * H), r3AutoRound3(p[3] * H),
  ]);
  let roof = null;
  if (!T.noRoof) {
    const pts = T.roofPts || cabin.slice(1, -1).map((p) => [p[0], r3AutoRound3(p[1] * 0.82), r3AutoRound3(p[3] - 0.045 * H), r3AutoRound3(p[3] + 0.032 * H)]);
    roof = pts.map((p) => [r3AutoRound3(p[0]), r3AutoRound3(p[1]), r3AutoRound3(p[2]), r3AutoRound3(p[3])]);
    if (T.roofPts) roof = T.roofPts.map((p) => [r3AutoRound3(p[0] * L), r3AutoRound3(p[1] * W / 2), r3AutoRound3(p[2] * H), r3AutoRound3(p[3] * H)]);
  }
  const wheelRF = r3AutoRound3(Math.min(0.37, L * 0.085, Math.max(0.22, H * T.wheelRFac)));
  const wheelRR = r3AutoRound3(style === "race" ? Math.min(0.40, wheelRF * 1.08) : wheelRF);
  const spec = {
    kind: "auto" + ref, style, name: entry.name, ref: Number(ref),
    L, W, H, wb, beltY: r3AutoRound3(beltY), yBot: T.yBot, spokes: T.spokes,
    wheelRF, wheelRR, wheelWF: r3AutoRound3(W * T.tyreWFac), wheelWR: r3AutoRound3(W * T.tyreWFac * (style === "race" ? 1.1 : 1)),
    lower, cabin, roof,
  };
  if (T.rimColor != null) spec.rimColor = T.rimColor;
  if (T.barrelColor != null) spec.barrelColor = T.barrelColor;
  return spec;
}

function r3AutoFmtArr(a) { return "[" + a.map((n) => String(n)).join(", ") + "]"; }
function r3AutoFmtStations(list) { return "[" + list.map(r3AutoFmtArr).join(", ") + "]"; }

function r3AutoDetailSource(spec) {
  const { style, L, W, H, beltY } = spec;
  const T = R3_AUTO_STYLES[style];
  const f = r3AutoRound3;
  const lines = [];
  lines.push("        const { box, cyl, paint, darkTrim, tailMat, headMat, clearMat, amberMat, chromeMat, whiteMat } = H;");
  lines.push("        for (const sgn of [1, -1]) {");
  const blunt = style === "van" || style === "suv" || style === "pickup";
  const lampX = blunt ? L * 0.485 : L * 0.445;
  const lampY = blunt ? beltY * 0.82 : beltY * 0.88;
  // Headlamps + projectors (+ fogs / race pods). (Generator-side block runs
  // once; the emitted for([1,-1]) loop above handles both sides.)
  {
    if (style === "race") {
      lines.push(`          box(${f(L * 0.075)}, ${f(H * 0.13)}, ${f(W * 0.18)}, ${f(L / 2 - L * 0.02)}, ${f(beltY * 0.80)}, sgn * ${f(W * 0.37)}, darkTrim, -0.10, -sgn * 0.18); // lamp pod`);
      lines.push(`          cyl(${f(Math.min(0.09, H * 0.075))}, 0.06, ${f(L / 2 + 0.01)}, ${f(beltY * 0.82)}, sgn * ${f(W * 0.38)}, headMat, "x"); // round headlamp`);
      lines.push(`          box(0.05, ${f(H * 0.11)}, ${f(W * 0.16)}, ${f(L / 2)}, ${f(beltY * 0.55)}, sgn * ${f(W * 0.38)}, darkTrim); // corner intake`);
      lines.push(`          box(${f(L * 0.07)}, ${f(H * 0.16)}, 0.035, ${f(-L * 0.19)}, ${f(beltY * 0.72)}, sgn * ${f(W * 0.495)}, darkTrim); // side radiator intake`);
    } else {
      lines.push(`          box(${f(L * 0.055)}, ${f(H * 0.075)}, ${f(W * 0.20)}, ${f(lampX)}, ${f(lampY)}, sgn * ${f(W * 0.30)}, clearMat, ${T.lampRz}, -sgn * 0.15); // headlamp`);
      lines.push(`          cyl(${f(Math.min(0.052, W * 0.028))}, 0.05, ${f(lampX + L * 0.022)}, ${f(lampY)}, sgn * ${f(W * 0.24)}, headMat, "x"); cyl(${f(Math.min(0.052, W * 0.028))}, 0.05, ${f(lampX + L * 0.034)}, ${f(lampY - H * 0.012)}, sgn * ${f(W * 0.36)}, headMat, "x"); // projectors`);
      lines.push(`          box(0.05, ${f(H * 0.05)}, ${f(W * 0.11)}, ${f(L / 2)}, ${f(beltY * 0.42)}, sgn * ${f(W * 0.34)}, clearMat); // fog lamp`);
    }
    // Tail lamps.
    const tall = style === "van" || style === "suv" || style === "hatch";
    lines.push(`          box(0.05, ${f(H * (tall ? 0.17 : 0.085))}, ${f(W * (tall ? 0.11 : 0.19))}, ${f(-L / 2 - 0.01)}, ${f(tall ? beltY + (H - beltY) * 0.30 : beltY + (H - beltY) * 0.10)}, sgn * ${f(W * (tall ? 0.38 : 0.33))}, tailMat, ${tall ? "-0.06" : "0.04"}); // tail lamp`);
    // Mirrors (except race cars: mirrors sit on the front fenders instead).
    if (style === "race") {
      lines.push(`          box(0.05, ${f(H * 0.07)}, ${f(W * 0.10)}, ${f(L * 0.20)}, ${f(beltY + H * 0.16)}, sgn * ${f(W * 0.40)}, darkTrim); // fender mirror`);
    } else {
      lines.push(`          box(0.06, ${f(H * 0.09)}, ${f(W * 0.075)}, ${f(spec.cabin[0][0])}, ${f(beltY * 0.96)}, sgn * ${f(W * 0.478)}, paint); box(0.04, 0.03, ${f(W * 0.10)}, ${f(spec.cabin[0][0])}, ${f(beltY * 0.93)}, sgn * ${f(W * 0.45)}, paint); // mirror + stalk`);
    }
    // Door handles.
    if (T.doors === 4) lines.push(`          box(0.16, 0.03, 0.02, ${f(L * 0.08)}, ${f(beltY * 0.94)}, sgn * ${f(W / 2 + 0.004)}, darkTrim); box(0.16, 0.03, 0.02, ${f(-L * 0.18)}, ${f(beltY * 0.94)}, sgn * ${f(W / 2 + 0.004)}, darkTrim); // handles`);
    else if (T.doors === 2) lines.push(`          box(0.16, 0.03, 0.02, ${f(L * 0.02)}, ${f(beltY * 0.94)}, sgn * ${f(W / 2 + 0.004)}, darkTrim); // handle`);
    // Side repeater.
    if (style !== "race") lines.push(`          box(0.07, 0.03, 0.02, ${f(L * (style === "van" ? 0.30 : 0.22))}, ${f(beltY * 0.92)}, sgn * ${f(W / 2 + 0.002)}, amberMat); // side repeater`);
  }
  lines.push("        }");
  // Grille + front plate (race cars get a centre intake instead of a grille).
  if (style === "race") {
    lines.push(`          box(0.06, ${f(H * 0.15)}, ${f(W * 0.42)}, ${f(L / 2)}, ${f(beltY * 0.42)}, 0, darkTrim); // centre intake`);
    lines.push(`          box(${f(L * 0.12)}, 0.035, ${f(W * 0.84)}, ${f(L / 2 - L * 0.05)}, 0.09, 0, darkTrim, 0.04); // front splitter`);
  } else {
    lines.push(`          box(0.05, ${f(H * 0.09)}, ${f(W * 0.36)}, ${f(L / 2)}, ${f(beltY * 0.74)}, 0, darkTrim, ${-T.lampRz * 0.8}); // grille`);
    if (style === "van" || style === "suv") lines.push(`          box(0.02, 0.035, ${f(W * 0.34)}, ${f(L / 2 + 0.03)}, ${f(beltY * 0.74)}, 0, chromeMat, ${-T.lampRz * 0.8}); // grille bar`);
    lines.push(`          box(0.03, ${f(H * 0.09)}, ${f(W * 0.30)}, ${f(L / 2 + 0.03)}, ${f(beltY * 0.46)}, 0, whiteMat); // front plate`);
  }
  // Rear plate + exhausts.
  lines.push(`        box(0.03, ${f(H * 0.09)}, ${f(W * 0.32)}, ${f(-L / 2 - 0.03)}, ${f(beltY * 0.55)}, 0, whiteMat); // rear plate`);
  if (style === "race" || style === "coupe" || style === "roadster") {
    lines.push(`        cyl(0.04, 0.16, ${f(-L / 2 - 0.04)}, ${f(beltY * 0.38)}, ${f(W * 0.07)}, chromeMat, "x"); cyl(0.04, 0.16, ${f(-L / 2 - 0.04)}, ${f(beltY * 0.38)}, ${f(-W * 0.07)}, chromeMat, "x"); // twin centre exhausts`);
  } else {
    lines.push(`        cyl(0.04, 0.16, ${f(-L / 2 - 0.04)}, 0.22, ${f(W * 0.30)}, chromeMat, "x"); cyl(0.04, 0.16, ${f(-L / 2 - 0.04)}, 0.22, ${f(W * 0.38)}, chromeMat, "x"); // twin exhausts, right`);
  }
  // Style-specific rear ends + extras.
  if (style === "race") {
    lines.push(`        box(${f(L * 0.10)}, ${f(H * 0.045)}, ${f(W * 0.94)}, ${f(-L / 2 + L * 0.05)}, ${f(H * 0.96)}, 0, paint, 0.10); // rear wing blade`);
    lines.push(`        box(${f(L * 0.11)}, ${f(H * 0.20)}, 0.035, ${f(-L / 2 + L * 0.05)}, ${f(H * 0.97)}, ${f(W * 0.47)}, paint, 0.10); box(${f(L * 0.11)}, ${f(H * 0.20)}, 0.035, ${f(-L / 2 + L * 0.05)}, ${f(H * 0.97)}, ${f(-W * 0.47)}, paint, 0.10); // endplates`);
    lines.push(`        box(${f(L * 0.05)}, ${f(H * 0.24)}, 0.06, ${f(-L * 0.47)}, ${f(H * 0.82)}, ${f(W * 0.18)}, paint); box(${f(L * 0.05)}, ${f(H * 0.24)}, 0.06, ${f(-L * 0.47)}, ${f(H * 0.82)}, ${f(-W * 0.18)}, paint); // pylons`);
    lines.push(`        box(0.05, ${f(H * 0.22)}, ${f(W * 0.78)}, ${f(-L / 2 - 0.01)}, ${f(beltY * 0.72)}, 0, darkTrim); // rear panel`);
  } else if (style === "pickup") {
    lines.push(`        box(${f(L * 0.26)}, ${f(H * 0.10)}, 0.05, ${f(-L * 0.37)}, ${f(beltY + H * 0.05)}, ${f(W / 2 - 0.05)}, paint); box(${f(L * 0.26)}, ${f(H * 0.10)}, 0.05, ${f(-L * 0.37)}, ${f(beltY + H * 0.05)}, ${f(-(W / 2 - 0.05))}, paint); // bed walls`);
    lines.push(`        box(0.05, ${f(H * 0.10)}, ${f(W * 0.92)}, ${f(-L / 2 + 0.03)}, ${f(beltY + H * 0.05)}, 0, paint); // tailgate`);
  } else if (style === "van") {
    lines.push(`        box(${f(L * 0.42)}, 0.028, 0.018, ${f(-L * 0.16)}, ${f(beltY * 1.02)}, ${f(W / 2 + 0.004)}, darkTrim); box(${f(L * 0.42)}, 0.028, 0.018, ${f(-L * 0.16)}, ${f(beltY * 1.02)}, ${f(-(W / 2 + 0.004))}, darkTrim); // sliding-door tracks`);
    lines.push(`        box(0.02, 0.035, ${f(W * 0.5)}, ${f(-L / 2 - 0.03)}, ${f(H * 0.96)}, 0, darkTrim); // high brake light`);
  } else if (style === "roadster") {
    lines.push(`        box(${f(L * 0.20)}, ${f(H * 0.05)}, ${f(W * 0.62)}, ${f(-L * 0.20)}, ${f(H * 0.80)}, 0, darkTrim); // tonneau cover`);
  } else if (style === "coupe" || style === "hatch") {
    lines.push(`        box(${f(L * 0.07)}, ${f(H * 0.035)}, ${f(W * 0.68)}, ${f(-L / 2 + L * 0.045)}, ${f(beltY + H * 0.07)}, 0, paint, -0.20); // rear spoiler lip`);
  } else if (style === "suv") {
    lines.push(`        box(${f(L * 0.05)}, ${f(H * 0.03)}, ${f(W * 0.60)}, ${f(-L / 2 + L * 0.03)}, ${f(H * 0.99)}, 0, paint, -0.15); // roof spoiler`);
    lines.push(`        box(0.03, 0.05, ${f(W * 0.16)}, ${f(-L / 2 - 0.03)}, ${f(beltY * 0.30)}, ${f(W * 0.36)}, darkTrim); box(0.03, 0.05, ${f(W * 0.16)}, ${f(-L / 2 - 0.03)}, ${f(beltY * 0.30)}, ${f(-W * 0.36)}, darkTrim); // rear reflectors`);
  }
  return lines.join("\n");
}

function r3AutoSpecFileSource(ref, entry) {
  const spec = r3AutoNumericSpec(ref, entry);
  const head = [
    `// AUTO-GENERATED by generator/generate.mjs — do not hand-edit (regenerate instead).`,
    `// ${spec.name} (ref ${spec.ref}) — auto loft spec, style=${spec.style}, wb≈${spec.wb} m (estimated).`,
    `// Registers into window.R3_LOFT_SPECS like the hand-built specs in src/car-models/.`,
    `(window.R3_LOFT_SPECS = window.R3_LOFT_SPECS || {}).${spec.kind} = {`,
  ].join("\n");
  const props = [
    `  kind: "${spec.kind}", L: ${spec.L}, W: ${spec.W}, H: ${spec.H}, wb: ${spec.wb}, yBot: ${spec.yBot}, spokes: ${spec.spokes},`,
  ];
  if (spec.rimColor != null) props.push(`  rimColor: ${spec.rimColor},`);
  if (spec.barrelColor != null) props.push(`  barrelColor: ${spec.barrelColor},`);
  props.push(`  wheelRF: ${spec.wheelRF}, wheelRR: ${spec.wheelRR}, wheelWF: ${spec.wheelWF}, wheelWR: ${spec.wheelWR},`);
  props.push(`  lower: ${r3AutoFmtStations(spec.lower)},`);
  props.push(`  cabin: ${r3AutoFmtStations(spec.cabin)},`);
  props.push(`  roof: ${spec.roof ? r3AutoFmtStations(spec.roof) : "null"},`);
  const detail = "  detail(H) {\n" + r3AutoDetailSource(spec) + "\n  }";
  return head + "\n" + props.join("\n") + "\n" + detail + "\n};\n";
}
// ==== CORE END ====

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

function r3AutoMain() {
  const here = dirname(fileURLToPath(import.meta.url));
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
  const env = (k) => (process.env[k] ? process.env[k] : null);
  const dataPath = opt("--data") || env("R3GEN_DATA") || join(here, "..", "data", "car-physics-data.js");
  const outDir = opt("--out") || env("R3GEN_OUT") || join(here, "..", "models");
  const refsArg = opt("--refs") || env("R3GEN_REFS");
  const stylesArg = opt("--styles") || env("R3GEN_STYLES");
  const limit = parseInt(opt("--limit") || env("R3GEN_LIMIT") || "", 10);
  const offset = parseInt(opt("--offset") || env("R3GEN_OFFSET") || "0", 10) || 0;
  const includeHand = args.includes("--include-hand") || env("R3GEN_INCLUDE_HAND") === "1";

  const raw = readFileSync(dataPath, "utf8");
  const m = raw.match(/const\s+CAR_PHYSICS_DATA\s*=\s*/);
  if (!m) throw new Error("CAR_PHYSICS_DATA assignment not found in " + dataPath);
  const body = raw.slice(m.index + m[0].length).replace(/;\s*$/, "");
  const data = new Function('"use strict"; return (' + body + ");")();

  let refs = Object.keys(data).sort((a, b) => Number(a) - Number(b));
  if (refsArg) {
    const wanted = new Set(refsArg.split(",").map((s) => s.trim()).filter(Boolean));
    refs = refs.filter((r) => wanted.has(r));
  }
  if (!includeHand) refs = refs.filter((r) => !R3_AUTO_SKIP_REFS.has(Number(r)));
  if (offset > 0) refs = refs.slice(offset);
  if (limit > 0) refs = refs.slice(0, limit);

  const styleSet = stylesArg ? new Set(stylesArg.split(",").map((s) => s.trim()).filter(Boolean)) : null;
  mkdirSync(outDir, { recursive: true });
  const kinds = {}, byStyle = {};
  let written = 0, skippedStyle = 0;
  for (const ref of refs) {
    const entry = data[ref];
    const spec = r3AutoNumericSpec(ref, entry);
    if (styleSet && !styleSet.has(spec.style)) { skippedStyle++; continue; }
    writeFileSync(join(outDir, spec.kind + ".js"), r3AutoSpecFileSource(ref, entry));
    kinds[ref] = spec.kind;
    byStyle[spec.style] = (byStyle[spec.style] || 0) + 1;
    written++;
  }
  writeFileSync(join(outDir, "_kinds.json"), JSON.stringify(kinds, null, 1) + "\n");
  console.log(JSON.stringify({ written, skippedStyle, byStyle, outDir }));
}

const r3AutoIsMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (r3AutoIsMain) r3AutoMain();
