// Nissan R92CP '92 (Group C closed cockpit) — Race Test 3 loft spec (dealer ref 2060).
// Very low/wide flat nose, corner lamp pods, teardrop canopy + dorsal spine,
// full-width rear wing. Loaded by index.html (classic script, before the main script);
// registers into window.R3_LOFT_SPECS, merged by the R3_LOFT_SPECS const in index.html.
// Builder: r3BuildLoftCarModel / r3LoftMesh in index.html. Stations: [x, halfWidth, yTop]
// for lower; [x, halfWidth, yBot, yTop] for cabin/roof. Front is +x.
(window.R3_LOFT_SPECS = window.R3_LOFT_SPECS || {}).r92cp = {

      kind: "r92cp", L: 4.8, W: 1.99, H: 1.1, wb: 2.80, yBot: 0.07, spokes: 5, rimColor: 0x22252a, barrelColor: 0x9aa0a6,
      wheelRF: 0.33, wheelRR: 0.355, wheelWF: 0.37, wheelWR: 0.41,
      lower: [[2.40, .86, .50], [2.24, .985, .57], [1.80, .995, .65], [1.15, .99, .70], [.35, .985, .72], [-.6, .99, .74], [-1.4, .995, .76], [-2.0, .98, .78], [-2.40, .90, .80]],
      cabin: [[1.18, .38, .60, .76], [.82, .57, .62, .97], [.38, .64, .63, 1.075], [-.15, .66, .63, 1.10], [-.55, .60, .62, 1.04], [-.85, .50, .62, .90]],
      roof: [[.40, .48, 1.10, 1.155], [-.15, .50, 1.11, 1.16], [-.8, .42, .70, 1.06], [-1.5, .32, .68, .94], [-2.2, .24, .68, .86]],
      detail(H) {
        const { box, cyl, paint, glass, darkTrim, tailMat, headMat, amberMat, redMat } = H;
        for (const sgn of [1, -1]) {
          box(0.36, 0.16, 0.34, 2.22, 0.46, sgn * 0.77, darkTrim, -0.10, -sgn * 0.15); // lamp pod housing
          cyl(0.085, 0.06, 2.41, 0.48, sgn * 0.78, headMat, "x"); // round headlamp
          cyl(0.028, 0.05, 2.42, 0.36, sgn * 0.78, amberMat, "x");
          box(0.05, 0.13, 0.36, 2.41, 0.25, sgn * 0.74, darkTrim); // corner mesh intake
          box(0.34, 0.18, 0.03, -0.92, 0.50, sgn * 0.98, darkTrim); // side radiator intake
          box(0.05, 0.09, 0.30, -2.41, 0.70, sgn * 0.74, tailMat); // tail lamp
          box(0.05, 0.07, 0.13, .98, .76, sgn * 0.82, darkTrim); // fender mirror
          box(0.08, 0.02, 0.02, .98, .71, sgn * 0.80, darkTrim);
        }
        box(0.06, 0.15, 0.88, 2.42, 0.27, 0, darkTrim); // centre intake
        box(0.55, 0.035, 1.72, 2.22, 0.10, 0, darkTrim, 0.04); // front splitter
        const tow = new H.three.Mesh(new H.three.TorusGeometry(0.05, 0.013, 8, 18), redMat);
        tow.position.set(2.46, 0.31, 0.34); tow.rotation.y = Math.PI / 2; tow.castShadow = true; H.add(tow); // red tow ring
        box(0.46, 0.045, 1.86, -2.32, 1.03, 0, paint, 0.10); // rear wing blade
        box(0.52, 0.24, 0.035, -2.34, 1.04, 0.93, paint, 0.10); box(0.52, 0.24, 0.035, -2.34, 1.04, -0.93, paint, 0.10); // endplates
        box(0.20, 0.30, 0.06, -2.22, 0.89, 0.36, paint); box(0.20, 0.30, 0.06, -2.22, 0.89, -0.36, paint); // pylons
        box(0.05, 0.24, 1.55, -2.42, 0.44, 0, darkTrim); // rear panel
        cyl(0.04, 0.14, -2.48, 0.30, 0.13, darkTrim, "x"); cyl(0.04, 0.14, -2.48, 0.30, -0.13, darkTrim, "x"); // exhausts
      }
};