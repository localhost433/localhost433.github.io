/* AUTO-GENERATED from svm-six-points.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, Figure, PlotFigure } from "@course";

/* The note's six-point example (note 11), drawn.

   Positives A, B, C (squares) and negatives D, E, F (rings). The hard-margin solution
   is w* = (1, 0), b* = -2: the boundary x1 = 2, margin lines x1 = 1 and x1 = 3, and the
   empty band between them. A, B and D sit on the margin lines and carry the only
   non-zero multipliers, 1/4, 1/4 and 1/2. G = (3, 0), drawn hollow, is the seventh point
   the note adds to show that a point on the margin can have alpha = 0.

   The canvas is drawn at the measured width (280-420 px), not scaled by CSS, so tick
   text stays legible on a phone; the height follows from the width so one unit is the
   same length on both axes and the margin reads as a perpendicular distance. The
   multipliers are bare fractions beside their points, short enough to fit a one-unit
   band at phone width. */

const XD = [-0.8, 5],
  YD = [-2, 2];
const WMAX = 420,
  WMIN = 280,
  PAD = 30,
  PT = 10,
  PR = 10;
const heightFor = w => Math.round((w - PAD - PR) * (YD[1] - YD[0]) / (XD[1] - XD[0])) + PAD + PT;
const PTS = [{
  n: "A",
  x: [3, 1],
  y: 1,
  sv: true
}, {
  n: "B",
  x: [3, -1],
  y: 1,
  sv: true
}, {
  n: "C",
  x: [4, 0],
  y: 1
}, {
  n: "D",
  x: [1, 0],
  y: -1,
  sv: true
}, {
  n: "E",
  x: [0, 1],
  y: -1
}, {
  n: "F",
  x: [0, -1],
  y: -1
}];
function draw(p, C) {
  const g = p.g;
  p.band(1, 3, {
    color: C.mid,
    alpha: 0.12
  });
  p.axes({
    atY: 0,
    atX: 0
  });
  p.vline(1, {
    color: C.neg,
    width: 1.5,
    dash: [5, 4]
  });
  p.vline(3, {
    color: C.pos,
    width: 1.5,
    dash: [5, 4]
  });
  p.vline(2, {
    color: C.fg,
    width: 2
  });
  // The margin, from the boundary to one margin line, low in the band.
  const yy = p.y(-1.65),
    x2 = p.x(2),
    x3 = p.x(3);
  g.strokeStyle = C.fg;
  g.lineWidth = 1.25;
  g.beginPath();
  g.moveTo(x2 + 2, yy);
  g.lineTo(x3 - 2, yy);
  for (const [tip, s] of [[x2 + 2, 1], [x3 - 2, -1]]) {
    g.moveTo(tip + 5 * s, yy - 3.5);
    g.lineTo(tip, yy);
    g.lineTo(tip + 5 * s, yy + 3.5);
  }
  g.stroke();
  for (const q of PTS) {
    const px = p.x(q.x[0]),
      py = p.y(q.x[1]);
    if (q.sv) {
      g.strokeStyle = C.fg;
      g.lineWidth = 1.25;
      g.setLineDash([2, 2]);
      g.beginPath();
      g.arc(px, py, 9, 0, 2 * Math.PI);
      g.stroke();
      g.setLineDash([]);
    }
    g.fillStyle = q.y > 0 ? C.pos : C.neg;
    g.strokeStyle = C.bg;
    g.lineWidth = 1.5;
    g.beginPath();
    if (q.y > 0) g.rect(px - 4.5, py - 4.5, 9, 9);else g.arc(px, py, 5, 0, 2 * Math.PI);
    g.fill();
    g.stroke();
    p.label(q.n, px + (q.n === "D" ? -13 : 12), py - 8, {
      color: C.fg,
      size: 12,
      align: q.n === "D" ? "right" : "left"
    });
  }
  // G: the added point, hollow, on the positive margin line between A and B.
  const gx = p.x(3),
    gy = p.y(0);
  g.strokeStyle = C.pos;
  g.lineWidth = 1.75;
  g.strokeRect(gx - 4.5, gy - 4.5, 9, 9);
  p.label("G", gx + 12, gy + 4, {
    color: C.muted,
    size: 12
  });
  for (const t of [0, 1, 2, 3, 4]) p.labelAt(String(t), t, YD[0], {
    dy: 15,
    align: "center",
    size: 10.5
  });
  p.label("x1", p.right - 4, p.y(0) + 15, {
    align: "right"
  });
  p.label("x2", p.x(0) + 6, p.top + 10);
}
export default function SvmSixPoints() {
  const C = useClassColors();
  const ref = React.useRef(null);
  const W = Math.max(WMIN, Math.min(WMAX, useWidth(ref, WMAX)));
  const labels = [{
    tex: "\\tfrac14",
    at: [3, 1],
    dx: 24,
    baseline: "middle",
    size: 13
  }, {
    tex: "\\tfrac14",
    at: [3, -1],
    dx: 24,
    baseline: "middle",
    size: 13
  }, {
    tex: "\\tfrac12",
    at: [1, 0],
    dx: 10,
    dy: 10,
    anchor: "start",
    baseline: "top",
    size: 13
  }, {
    tex: W < 360 ? "\\gamma" : "\\gamma = 1",
    at: [2.5, -1.65],
    dy: -4,
    anchor: "middle",
    size: 12
  }];
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The six-point example: the boundary x1 equals 2, the margin lines x1 equals 1 and 3, the three support vectors A, B and D with their multipliers, and the added point G on the margin.",
    caption: "Squares are +1 and rings \u22121. The solid line is the boundary `x1 = 2` and the dashed lines are the margin lines `x1 = 1` and `x1 = 3`. Ringed points are the support vectors, and the fraction beside each is its multiplier \u03B1; every other point has \u03B1 = 0. The hollow square G = (3, 0) is the seventh point added in the KKT section: it lies on the margin and can still have \u03B1 = 0."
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
    ariaLabel: "Six points: positives A (3,1), B (3,-1), C (4,0) and negatives D (1,0), E (0,1), F (0,-1), separated by the vertical line x1 = 2 with margin lines at x1 = 1 and x1 = 3. A, B and D are ringed as support vectors. A hollow point G sits at (3,0).",
    plotOpts: {
      xDomain: XD,
      yDomain: YD,
      pad: PAD,
      padTop: PT,
      padRight: PR
    }
  })));
}