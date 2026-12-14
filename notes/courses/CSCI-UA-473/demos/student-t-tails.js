/* AUTO-GENERATED from student-t-tails.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, Figure, PlotFigure } from "@course";
import { studentT } from "@course/logic";

/* The Student-t family against the Gaussian (note 20), after the lecture's two-panel comparison.

   All curves have location 0 and scale 1. Left: the densities on x in [-6, 6]; the Student-t is
   lower at the centre (1/pi = 0.318 for nu = 1 against 0.399 for the Gaussian) and approaches the
   Gaussian as nu grows. Right: the same densities for x in [0, 8] on a log axis from 1 down to
   1e-6, where the tails separate: at x = 6 the Gaussian is 6e-9, below the axis, while nu = 1 is
   still 0.0086. Static. */

const gaussPdf = x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);
const LOGMIN = -6.3;
function series(C) {
  return [{
    f: gaussPdf,
    color: C.fg,
    dash: [5, 4],
    tex: "\\text{Gaussian}"
  }, {
    f: x => studentT(x, 1),
    color: C.acc,
    tex: "\\nu = 1"
  }, {
    f: x => studentT(x, 3),
    color: C.neg,
    tex: "\\nu = 3"
  }, {
    f: x => studentT(x, 10),
    color: C.pos,
    tex: "\\nu = 10"
  }, {
    f: x => studentT(x, 30),
    color: C.muted,
    tex: "\\nu = 30"
  }];
}
function drawLin(p, C) {
  p.grid({
    yTicks: 4,
    edges: false
  }).axes();
  series(C).slice(1).reverse().forEach(s => p.curve(s.f, {
    color: s.color,
    width: 2
  }));
  p.curve(gaussPdf, {
    color: C.fg,
    width: 2,
    dash: [5, 4]
  });
  for (const t of [-6, -3, 0, 3, 6]) p.labelAt(String(t), t, 0, {
    dy: 15,
    align: "center",
    size: 10.5
  });
  for (const t of [0.1, 0.2, 0.3, 0.4]) p.label(String(t), p.left - 5, p.y(t) + 4, {
    align: "right",
    size: 10.5
  });
}
function drawLog(p, C) {
  p.grid({
    yTicks: 3,
    edges: false
  }).axes();
  const lg = f => x => Math.max(LOGMIN - 1, Math.log10(f(x)));
  series(C).slice(1).reverse().forEach(s => p.curve(lg(s.f), {
    color: s.color,
    width: 2
  }));
  p.curve(lg(gaussPdf), {
    color: C.fg,
    width: 2,
    dash: [5, 4]
  });
  for (const t of [0, 2, 4, 6, 8]) p.labelAt(String(t), t, LOGMIN, {
    dy: 15,
    align: "center",
    size: 10.5
  });
}
export default function StudentTTails() {
  const C = useClassColors();
  const ref = React.useRef(null);
  const W = useWidth(ref, 720);
  const row = W >= 560;
  const pw = row ? Math.min(340, Math.floor((W - 16) / 2)) : Math.min(W, 340);
  const ph = Math.round(pw * 0.75);
  const lt = (nu, x) => Math.log10(studentT(x, nu));
  const linLabels = [{
    tex: "\\text{Gaussian}",
    at: [0, 0.4],
    dx: 8,
    dy: -2,
    anchor: "start",
    baseline: "top",
    size: 11.5,
    color: C.fg
  }, {
    tex: "\\nu = 1",
    at: [2.6, studentT(2.6, 1)],
    dy: -5,
    anchor: "start",
    size: 11.5,
    color: C.acc
  }];
  const logLabels = [{
    tex: "\\nu = 1",
    at: [6.2, lt(1, 6.2)],
    dy: -5,
    anchor: "start",
    size: 11.5,
    color: C.acc
  }, {
    tex: "\\nu = 3",
    at: [7.1, lt(3, 7.1)],
    dy: 5,
    anchor: "start",
    baseline: "top",
    size: 11.5,
    color: C.neg
  }, {
    tex: "\\nu = 10",
    at: [5.6, lt(10, 5.6)],
    dx: 6,
    dy: -4,
    anchor: "start",
    baseline: "bottom",
    size: 11.5,
    color: C.pos
  }, {
    tex: "\\nu = 30",
    at: [5.0, lt(30, 5.0)],
    dx: 8,
    anchor: "start",
    baseline: "middle",
    size: 11.5,
    color: C.muted
  }, ...[0, -2, -4, -6].map(k => ({
    tex: k === 0 ? "1" : `10^{${k}}`,
    at: [0, k],
    dx: k === 0 ? -11 : -30,
    anchor: "start",
    baseline: "middle",
    size: 10.5,
    color: C.muted
  }))];
  const panel = (key, title, draw, labels, opts) => /*#__PURE__*/React.createElement("div", {
    key: `${key}${pw}`,
    style: {
      width: pw,
      display: "flex",
      flexDirection: "column",
      gap: "4px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      fontSize: "13px",
      color: C.fg
    }
  }, title), /*#__PURE__*/React.createElement(PlotFigure, {
    width: pw,
    height: ph,
    draw: p => draw(p, C),
    labels: labels,
    ariaLabel: `${title}: the Gaussian density dashed and Student-t densities for 1, 3, 10 and 30 degrees of freedom.`,
    plotOpts: opts
  }));
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The Gaussian against Student-t densities with 1, 3, 10 and 30 degrees of freedom: near the centre they look alike, but on a log scale the Student-t tails fall far more slowly, most of all for one degree of freedom.",
    caption: "Every curve has location 0 and scale 1, and the dashed one is the Gaussian. The first panel shows the densities near the centre, the second the right-hand tails on a log scale, where the Gaussian drops below `10^-6` near `x = 5` while the Student-t with `\u03BD = 1`, the kernel of t-SNE, is still near 0.005 at `x = 8`."
  }, /*#__PURE__*/React.createElement("div", {
    ref: ref,
    style: {
      width: "100%",
      display: "flex",
      gap: "16px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, panel("a", "density near the centre", drawLin, linLabels, {
    xDomain: [-6, 6],
    yDomain: [0, 0.42],
    pad: 30,
    padTop: 6,
    padRight: 8
  }), panel("b", "the tails, on a log scale", drawLog, logLabels, {
    xDomain: [0, 8],
    yDomain: [LOGMIN, 0.2],
    pad: 36,
    padTop: 6,
    padRight: 8
  })));
}