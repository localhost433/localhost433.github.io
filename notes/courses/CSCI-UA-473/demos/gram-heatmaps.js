/* AUTO-GENERATED from gram-heatmaps.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, Figure } from "@course";
import { kernels, kernelData, rng } from "@course/logic";

/* The Gaussian Gram matrix at three widths (note 12).

   Forty points of the rings data, the 20 inner (+1) points first and then the 20 outer
   (-1) points, each group sorted by angle so neighbours on the ring are neighbours in
   the matrix. Cell (i, j) is k(x_i, x_j), from 0 (background) to 1 (full accent), and
   the class blocks are outlined. sigma = 0.1: only the diagonal survives, K is close to
   the identity, every point is similar only to itself. sigma = 1: the inner block is
   bright, the outer block is a band along the diagonal, the cross blocks are dim, which
   is the structure a classifier can use. sigma = 5: everything is close to 1 and the
   classes stop being distinguishable. */

const N = 40,
  CELL = 3.4,
  GAP = 18;
const PTS = (() => {
  const all = kernelData("rings", N, rng(7));
  const ang = p => Math.atan2(p.x[1], p.x[0]);
  const by = y => all.filter(p => p.y === y).sort((a, b) => ang(a) - ang(b));
  return [...by(1), ...by(-1)];
})();
const NPOS = PTS.filter(p => p.y > 0).length;
const SIGMAS = [0.1, 1, 5];
function Panel({
  sigma,
  x0,
  C,
  fs
}) {
  const k = kernels.gauss(sigma),
    size = N * CELL,
    cells = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const v = k(PTS[i].x, PTS[j].x);
    if (v > 0.01) cells.push(/*#__PURE__*/React.createElement("rect", {
      key: `${i}-${j}`,
      x: x0 + j * CELL,
      y: 22 + i * CELL,
      width: CELL + 0.2,
      height: CELL + 0.2,
      fill: C.acc,
      fillOpacity: v
    }));
  }
  const b = NPOS * CELL;
  return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("text", {
    x: x0 + size / 2,
    y: 16,
    textAnchor: "middle",
    fontSize: fs,
    fill: C.fg
  }, "\u03C3 = ", sigma), /*#__PURE__*/React.createElement("rect", {
    x: x0,
    y: 22,
    width: size,
    height: size,
    fill: "none",
    stroke: C.border
  }), cells, /*#__PURE__*/React.createElement("path", {
    d: `M${x0 + b} 22 V${22 + size} M${x0} ${22 + b} H${x0 + size}`,
    stroke: C.muted,
    strokeWidth: "1",
    strokeDasharray: "3 3"
  }));
}
export default function GramHeatmaps() {
  const C = useClassColors();
  const ref = React.useRef(null);
  // The SVG scales with its box, so on a phone the panel titles would shrink to ~8px;
  // bump them in viewBox units so they stay about 12px on screen.
  const narrow = useWidth(ref, 760) < 480;
  const size = N * CELL,
    W = 3 * size + 2 * GAP + 8,
    H = size + 28;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The Gaussian Gram matrix of forty rings points at three widths: close to the identity at sigma 0.1, a block structure by class at sigma 1, and nearly all ones at sigma 5.",
    caption: "Each panel is the 40 \xD7 40 matrix `K[i][j] = k(x_i, x_j)`, with stronger colour for values near 1. The first 20 rows are the inner class and the last 20 the outer ring, each sorted by angle; dashed lines split the classes. At **\u03C3 = 0.1** little but the diagonal is lit: `K \u2248 I`, and the SVM can only memorize. At **\u03C3 = 1** the inner block is mostly lit, the ring shows as a band of near neighbours along the diagonal, and the cross blocks are dimmer. At **\u03C3 = 5** nearly every entry is close to 1 and the classes blur together."
  }, /*#__PURE__*/React.createElement("div", {
    ref: ref
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": "Three heatmaps of the Gram matrix at sigma 0.1, 1 and 5",
    style: {
      width: "100%",
      maxWidth: `${W * 1.25}px`,
      height: "auto",
      display: "block",
      margin: "0 auto"
    }
  }, SIGMAS.map((s, t) => /*#__PURE__*/React.createElement(Panel, {
    key: s,
    sigma: s,
    x0: 4 + t * (size + GAP),
    C: C,
    fs: narrow ? 17 : 12.5
  })))));
}