// Nissan Serena '05 (C25 one-box van) — Race Test 3 loft spec (dealer ref 2918).
// Short hood, near-vertical screen and tailgate, sliding-door track + window visors,
// tall thin tail lamps. Loaded by index.html (classic script, before the main script);
// registers into window.R3_LOFT_SPECS, merged by the R3_LOFT_SPECS const in index.html.
// Builder: r3BuildLoftCarModel / r3LoftMesh in index.html. Stations: [x, halfWidth, yTop]
// for lower; [x, halfWidth, yBot, yTop] for cabin/roof. Front is +x.
(window.R3_LOFT_SPECS = window.R3_LOFT_SPECS || {}).serena = {

      kind: "serena", L: 4.38, W: 1.695, H: 1.915, wb: 2.86, yBot: 0.17, spokes: 10, rimColor: 0x777d84, barrelColor: 0xb9bec4,
      wheelRF: 0.31, wheelRR: 0.31, wheelWF: 0.20, wheelWR: 0.20,
      lower: [[2.19, .72, .74], [2.06, .828, .86], [1.62, .845, .99], [1.15, .848, 1.07], [0, .848, 1.10], [-1.3, .85, 1.12], [-2.0, .838, 1.14], [-2.19, .79, 1.15]],
      cabin: [[1.58, .60, 1.00, 1.16], [1.20, .74, 1.02, 1.60], [.88, .795, 1.03, 1.885], [.2, .812, 1.03, 1.915], [-1.35, .812, 1.03, 1.915], [-1.95, .795, 1.03, 1.89], [-2.17, .74, 1.02, 1.24]],
      roof: [[.88, .78, 1.88, 1.95], [.2, .795, 1.89, 1.958], [-1.35, .795, 1.89, 1.958], [-1.95, .78, 1.87, 1.93]],
      detail(H) {
        const { box, cyl, paint, glass, darkTrim, tailMat, headMat, clearMat, amberMat, chromeMat, whiteMat, redMat } = H;
        for (const sgn of [1, -1]) {
          box(0.34, 0.12, 0.36, 2.07, 0.90, sgn * 0.58, clearMat, -0.18, -sgn * 0.40); // swept headlamp
          cyl(0.045, 0.05, 2.26, 0.92, sgn * 0.56, headMat, "x"); cyl(0.045, 0.05, 2.16, 0.92, sgn * 0.68, headMat, "x");
          cyl(0.055, 0.05, 2.16, 0.42, sgn * 0.60, chromeMat, "x"); // fog lamp
          box(0.055, 0.50, 0.15, -2.12, 1.34, sgn * 0.66, tailMat, -0.33); // tall tail lamp
          box(0.055, 0.18, 0.15, -2.17, 1.18, sgn * 0.68, whiteMat, -0.20); // clear tail segment
          box(2.05, 0.028, 0.018, -0.85, 1.06, sgn * 0.852, darkTrim); // sliding-door track
          box(0.75, 0.13, 0.02, .45, 1.79, sgn * 0.775, darkTrim); box(0.95, 0.13, 0.02, -.42, 1.79, sgn * 0.79, darkTrim); box(0.75, 0.13, 0.02, -1.48, 1.79, sgn * 0.785, darkTrim); // window visors
          box(0.06, 0.72, 0.018, .38, 1.45, sgn * 0.80, darkTrim); box(0.06, 0.72, 0.018, -.92, 1.45, sgn * 0.80, darkTrim); // B/C pillars
          box(0.17, 0.035, 0.025, .42, 1.04, sgn * 0.852, darkTrim); box(0.17, 0.035, 0.025, -.58, 1.04, sgn * 0.852, darkTrim); // handles
          box(0.06, 0.03, 0.02, 1.72, .92, sgn * 0.838, amberMat); // side repeater
          box(0.08, 0.18, 0.12, 1.18, 1.28, sgn * 0.90, paint); box(0.04, 0.16, 0.04, 1.22, 1.18, sgn * 0.86, paint); // mirror on door-top stalk
          box(0.04, 0.07, 0.20, -2.20, 0.42, sgn * 0.68, redMat); // rear reflector
        }
        box(0.06, 0.24, 1.08, 2.15, 0.90, 0, darkTrim, -0.30); // grille
        box(0.02, 0.035, 1.00, 2.19, 0.96, 0, chromeMat, -0.30); box(0.02, 0.035, 1.00, 2.19, 0.86, 0, chromeMat, -0.30); // grille bars
        cyl(0.075, 0.03, 2.20, 0.91, 0, chromeMat, "x"); // grille badge
        box(0.05, 0.17, 1.28, 2.18, 0.46, 0, darkTrim); // lower intake
        box(0.03, 0.14, 0.54, 2.20, 0.50, 0, whiteMat); // front plate
        box(0.03, 0.16, 0.60, -2.21, 0.88, 0, whiteMat); // rear plate
        box(0.02, 0.05, 0.90, -2.20, 1.02, 0, chromeMat); // plate chrome strip
        box(0.04, 0.06, 0.52, -2.03, 1.79, 0, redMat, 0.33); // high brake light
        box(0.02, 0.035, 0.55, -2.18, 1.26, 0.18, darkTrim, 0, 0.25); // rear wiper
      }
};