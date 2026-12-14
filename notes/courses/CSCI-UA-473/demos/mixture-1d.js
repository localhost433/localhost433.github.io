/* AUTO-GENERATED from mixture-1d.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, Figure, PlotFigure } from "@course";

/* A one-dimensional mixture of K = 3 Gaussians (note 21), after the lecture's sketch.

   Weights pi = (0.3, 0.35, 0.35), means (-2.2, 0.3, 2.3), standard deviations (0.45, 0.9, 0.35).
   The thin curves are the weighted components pi_k N(x | mu_k, sigma_k^2); the thick curve is their
   sum p(x). Where the components barely overlap, p(x) follows each one; between the middle and the
   right component the two add up. Static. */

const PI = [0.3, 0.35, 0.35],
  MU = [-2.2, 0.3, 2.3],
  SD = [0.45, 0.9, 0.35];
const N = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
const comp = k => x => PI[k] * N(x, MU[k], SD[k]);
const mix = x => PI.reduce((t, _, k) => t + comp(k)(x), 0);
const XD = [-4, 4],
  YD = [0, 0.43];
const WMAX = 520;
function draw(p, C) {
  p.grid({
    yTicks: 4,
    edges: false
  }).axes({
    y: false
  });
  [0, 1, 2].forEach(k => p.curve(comp(k), {
    color: C.pos,
    width: 1.5,
    dash: [5, 4]
  }));
  p.curve(mix, {
    color: C.acc,
    width: 2.75
  });
  for (const t of [-4, -2, 0, 2, 4]) p.labelAt(String(t), t, 0, {
    dy: 15,
    align: "center",
    size: 10.5
  });
}
export default function Mixture1d() {
  const C = useClassColors();
  const ref = React.useRef(null);
  const W = Math.max(280, Math.min(WMAX, useWidth(ref, WMAX)));
  const H = Math.round(W * 0.5);
  const labels = [{
    tex: "p(x)",
    at: [2.3, mix(2.3)],
    dx: 10,
    dy: 2,
    anchor: "start",
    baseline: "middle",
    size: 13,
    color: C.acc
  }, {
    tex: "\\pi_2\\, \\mathcal{N}(x \\mid \\mu_2, \\sigma_2^2)",
    at: [W < 420 ? -1.6 : -0.45, 0.2],
    anchor: "start",
    size: 12,
    color: C.pos
  }, {
    tex: "x",
    at: [3.7, 0],
    dy: 15,
    anchor: "middle",
    baseline: "middle",
    size: 12,
    color: C.muted
  }];
  return /*#__PURE__*/React.createElement(Figure, {
    title: "A mixture of three Gaussians in one dimension: three weighted bell curves and their sum, which has two sharp peaks and a low hump between them.",
    caption: "The dashed curves are the three components, each scaled by its weight `\u03C0_k`; the solid curve is their sum, the density `p(x)` of the mixture. Weights 0.3, 0.35 and 0.35."
  }, /*#__PURE__*/React.createElement("div", {
    ref: ref,
    style: {
      width: "100%",
      maxWidth: WMAX,
      margin: "0 auto"
    }
  }, /*#__PURE__*/React.createElement(PlotFigure, {
    key: W,
    width: W,
    height: H,
    draw: p => draw(p, C),
    labels: labels,
    ariaLabel: "Three dashed bell curves of different widths and their solid sum, which is the mixture density.",
    plotOpts: {
      xDomain: XD,
      yDomain: YD,
      pad: 24,
      padTop: 8,
      padRight: 8
    }
  })));
}