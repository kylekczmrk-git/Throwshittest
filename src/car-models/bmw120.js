// BMW 120i '04 (E87 pre-facelift 5-door hatch) — Race Test 3 loft spec (dealer ref 1928).
// Long hood, tall kidneys, swept lamps, Hofmeister-kink C-pillar, big hatch glass,
// single left exhaust. Loaded by index.html (classic script, before the main script);
// registers into window.R3_LOFT_SPECS, merged by the R3_LOFT_SPECS const in index.html.
// Builder: r3BuildLoftCarModel / r3LoftMesh in index.html. Stations: [x, halfWidth, yTop]
// for lower; [x, halfWidth, yBot, yTop] for cabin/roof. Front is +x.
(window.R3_LOFT_SPECS = window.R3_LOFT_SPECS || {}).bmw120 = {

      kind: "bmw120", L: 4.227, W: 1.776, H: 1.425, wb: 2.66, yBot: 0.16, spokes: 5,
      wheelRF: 0.315, wheelRR: 0.315, wheelWF: 0.205, wheelWR: 0.225,
      lower: [[2.11, .78, .60], [2.03, .872, .72], [1.55, .888, .81], [1.02, .89, .865], [.45, .89, .885], [-.6, .89, .90], [-1.5, .885, .925], [-1.95, .868, .99], [-2.11, .815, 1.03]],
      cabin: [[.98, .60, .80, .94], [.60, .72, .82, 1.26], [.28, .76, .84, 1.40], [-.45, .78, .84, 1.425], [-1.10, .77, .84, 1.41], [-1.60, .74, .82, 1.24], [-1.96, .69, .80, 1.04]],
      roof: [[.22, .63, 1.44, 1.475], [-.45, .65, 1.445, 1.48], [-1.08, .64, 1.43, 1.465]],
      detail(H) {
        const { box, cyl, paint, darkTrim, tailMat, headMat, clearMat, amberMat, chromeMat, whiteMat } = H;
        for (const sgn of [1, -1]) { // twin kidneys with chrome surround
          box(0.035, 0.29, 0.33, 2.10, 0.70, sgn * 0.185, chromeMat, -0.32);
          box(0.045, 0.25, 0.29, 2.115, 0.70, sgn * 0.185, darkTrim, -0.32);
          box(0.30, 0.10, 0.34, 2.04, 0.70, sgn * 0.58, clearMat, -0.18, -sgn * 0.38); // swept lamp lens
          cyl(0.05, 0.05, 2.13, 0.72, sgn * 0.54, headMat, "x"); cyl(0.05, 0.05, 2.18, 0.72, sgn * 0.66, headMat, "x");
          box(0.06, 0.05, 0.18, 2.13, 0.44, sgn * 0.66, clearMat); // fog lamp
          box(0.05, 0.34, 0.26, -2.08, 0.85, sgn * 0.68, tailMat, 0.06, -sgn * 0.12); // tail lamp cluster
          box(0.035, 0.11, 0.22, -2.10, 0.76, sgn * 0.70, whiteMat, 0.06, sgn * 0.12); // clear tail segment
          box(0.16, 0.035, 0.025, .48, .80, sgn * 0.815, darkTrim); box(0.16, 0.035, 0.025, -.52, .80, sgn * 0.815, darkTrim); // handles
          box(0.07, 0.03, 0.02, .98, .78, sgn * 0.845, amberMat); // side repeater
          box(0.05, 0.22, 0.03, -.22, 1.12, sgn * 0.775, darkTrim); // B-pillar
          box(0.06, 0.11, 0.16, .74, .98, sgn * 0.82, paint); box(0.04, 0.03, 0.20, .74, .94, sgn * 0.76, paint); // mirror + stalk
        }
        box(0.05, 0.20, 1.30, 2.12, 0.40, 0, darkTrim); // lower intake
        box(0.03, 0.13, 0.52, 2.16, 0.47, 0, whiteMat); // front plate
        box(0.03, 0.15, 0.58, -2.14, 0.60, 0, whiteMat); // rear plate
        cyl(0.042, 0.16, -2.16, 0.30, 0.55, chromeMat, "x"); // single exhaust, left
      }
};