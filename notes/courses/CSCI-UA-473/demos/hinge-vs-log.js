/* AUTO-GENERATED from hinge-vs-log.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, Figure, PlotFigure } from "@course";

/* The lecture's loss figure (0-1 and hinge), extended with the log loss (note 11).

   All three as functions of the functional margin m = y (w.x + b): the 0-1 step, the
   hinge max(0, 1 - m), and logistic regression's log(1 + e^-m) in natural log, the
   same units as the note's table. The hinge reaches 0 at m = 1 and stays there; the
   log loss only approaches it. Natural-log log loss dips below the 0-1 loss just left
   of m = 0 (0.693 at m = 0), which is why the note says "base 2" for the bound.

   Drawn at the measured width (280-420 px) rather than scaled by CSS, so the tick text
   keeps its size on a phone; labels sit where they clear the curves at either width. */

const XD = [-2, 3],
  YD = [0, 3];
const WMAX = 420,
  WMIN = 280,
  PAD = 30;
const heightFor = w => Math.round(w * 250 / 420);
function draw(p, C) {
  p.grid({
    yTicks: 3,
    xTicks: 5,
    edges: false
  }).axes();
  p.vline(1, {
    color: C.muted,
    width: 1,
    dash: [3, 4]
  });
  p.polyline([[XD[0], 1], [0, 1]], {
    color: C.muted,
    width: 2.5
  });
  p.polyline([[0, 0], [XD[1], 0]], {
    color: C.muted,
    width: 2.5
  });
  p.curve(m => Math.log1p(Math.exp(-m)), {
    color: C.pos,
    width: 2.25
  });
  p.polyline([[XD[0], 1 - XD[0]], [1, 0], [XD[1], 0]], {
    color: C.acc,
    width: 2.5
  });
  for (const t of [-2, -1, 0, 1, 2, 3]) p.labelAt(String(t), t, 0, {
    dy: 15,
    align: "center",
    size: 10.5
  });
  for (const t of [1, 2, 3]) p.label(String(t), p.left - 6, p.y(t) + 4, {
    align: "right",
    size: 10.5
  });
  p.labelAt("m", 2.5, 0, {
    dy: 15,
    align: "center",
    color: C.fg
  });
}
export default function HingeVsLog() {
  const C = useClassColors();
  const ref = React.useRef(null);
  const W = Math.max(WMIN, Math.min(WMAX, useWidth(ref, WMAX)));
  const labels = [{
    tex: "\\max(0,\\, 1 - m)",
    at: [-1.25, 2.8],
    anchor: "start",
    baseline: "middle",
    size: 12.5,
    color: C.acc
  }, {
    tex: "\\log(1 + e^{-m})",
    at: [1.15, 0.62],
    anchor: "start",
    baseline: "middle",
    size: 12.5,
    color: C.pos
  }, {
    tex: "\\ell_{0,1}",
    at: [-1.2, 1],
    dy: -4,
    anchor: "middle",
    size: 12.5,
    color: C.muted
  }, {
    tex: "m = 1",
    at: [1, 2.8],
    dx: 6,
    anchor: "start",
    baseline: "middle",
    size: 11.5,
    color: C.muted
  }];
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The 0-1 loss, the hinge loss and the log loss as functions of the margin m: the hinge reaches zero at m equals 1 and stays there, while the log loss only approaches zero.",
    caption: "All three as functions of the margin `m = y(w\xB7x + b)`: the **hinge** is purple, the **log loss** is green (natural log), and the grey step is the 0-1 loss both of them stand in for."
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
    height: heightFor(W),
    draw: p => draw(p, C),
    labels: labels,
    ariaLabel: "Three losses against the margin m from -2 to 3: a step from 1 to 0 at m = 0, a hinge falling linearly to 0 at m = 1, and a smooth log loss curve that approaches 0.",
    plotOpts: {
      xDomain: XD,
      yDomain: YD,
      pad: PAD,
      padTop: 10,
      padRight: 10
    }
  })));
}