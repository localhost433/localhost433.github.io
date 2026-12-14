/* AUTO-GENERATED from matvec-efficiency.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useColors, Figure, FigureSvg, Sym, Predict, useWidth, FS } from "@course";

/* Efficiency of the block-row matrix-vector program against matrix order (note 09). The efficiencies are the lecture's printed table, not
   recomputed. The only figure is one point per process count (n = 1024) until the reader
   commits to a prediction about p = 16, then all five orders are drawn. The overhead
   readout is T_parallel - T_serial/p from the run-times table (milliseconds):
   p = 16: 1.7 - 4.1/16 = 1.44, 2.6 - 16.0/16 = 1.6, 5.9 - 64.0/16 = 1.9; the compute
   share T_serial/p is 0.26, 1.0, 4.0. Only n up to 4096 is quoted, because the run-times
   carry two significant digits and the serial times for larger n are too coarse for a
   difference to mean anything.
   On-screen caption kept to one sentence; the rest of what it used to say: along each
   row the efficiency climbs as the matrix grows, with one small dip at 2 processes (0.97
   to 0.96). Each process's multiplication shrinks like 1/p, but the Allgather it must
   finish first does not, so a small matrix leaves the processes mostly waiting. Overhead
   per process at 16 processes is 1.4, 1.6 and 1.9 ms for n = 1024, 2048 and 4096, while
   the multiplication each process does grows from 0.26 to 1.0 to 4.0 ms (the note's next
   section makes the same argument with T_allgather). */

const NS = [1024, 2048, 4096, 8192, 16384];
const PS = [2, 4, 8, 16];
const E = {
  2: [0.89, 0.94, 0.97, 0.96, 0.98],
  4: [0.51, 0.78, 0.89, 0.96, 0.98],
  8: [0.30, 0.61, 0.82, 0.94, 0.98],
  16: [0.15, 0.39, 0.68, 0.89, 0.97]
};
const MARK = ["circle", "square", "triangle", "diamond"];
function Marker({
  kind,
  x,
  y,
  fill,
  stroke
}) {
  const r = 5;
  if (kind === "square") return /*#__PURE__*/React.createElement("rect", {
    x: x - r,
    y: y - r,
    width: 2 * r,
    height: 2 * r,
    fill: fill,
    stroke: stroke,
    strokeWidth: "1.2"
  });
  if (kind === "triangle") return /*#__PURE__*/React.createElement("path", {
    d: `M${x},${y - r - 1} L${x + r + 1},${y + r} L${x - r - 1},${y + r} Z`,
    fill: fill,
    stroke: stroke,
    strokeWidth: "1.2"
  });
  if (kind === "diamond") return /*#__PURE__*/React.createElement("path", {
    d: `M${x},${y - r - 1} L${x + r + 1},${y} L${x},${y + r + 1} L${x - r - 1},${y} Z`,
    fill: fill,
    stroke: stroke,
    strokeWidth: "1.2"
  });
  return /*#__PURE__*/React.createElement("circle", {
    cx: x,
    cy: y,
    r: r,
    fill: fill,
    stroke: stroke,
    strokeWidth: "1.2"
  });
}
export default function MatvecEfficiency() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [answered, setAnswered] = React.useState(false);
  const W = narrow ? 312 : 640,
    H = narrow ? 316 : 306;
  const L = narrow ? 36 : 56,
    R = narrow ? 290 : 600,
    T = narrow ? 66 : 46,
    B = H - 46;
  const xAt = i => L + i / (NS.length - 1) * (R - L);
  const yAt = e => B - e * (B - T);
  const shownN = answered ? NS.length : 1;
  const choices = [{
    text: "It stays near 0.15, since every extra row of the matrix adds as much communication as computation.",
    correct: false
  }, {
    text: "It rises toward 1, since the multiplication grows as n squared while the Allgather grows far more slowly.",
    correct: true
  }, {
    text: "It falls further, since a longer vector makes each of the 16 processes wait longer for the Allgather.",
    correct: false
  }];
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Efficiency of the parallel matrix-vector multiplication against the order of the matrix, for 2, 4, 8 and 16 processes, drawn after a prediction about 16 processes.",
    caption: answered ? "At 16 processes the efficiency climbs from 0.15 to 0.97 as the matrix grows, while down any column it never rises as processes are added." : "Only the column for the 1024 x 1024 matrix is drawn. Pick an answer to see the other four matrix orders.",
    captionKey: answered ? "a" : "q"
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Efficiency against matrix order"), /*#__PURE__*/React.createElement(Predict, {
    stem: "Efficiency at n = 1024 is 0.89, 0.51, 0.30 and 0.15 for 2, 4, 8 and 16 processes. Now keep 16 processes and grow the matrix from 1024 x 1024 to 16,384 x 16,384. What happens to the efficiency?",
    choices: choices,
    why: "It rises to 0.97. The multiplication costs about n squared operations, so 16 times the matrix order means 256 times the work, while each process receives fewer than n numbers in the Allgather. The overhead grows far more slowly than the work it is measured against.",
    onReveal: () => setAnswered(true)
  }), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: narrow ? 420 : 680,
    align: "left",
    ariaLabel: answered ? `Efficiency by matrix order. Two processes: ${E[2].join(", ")}. Four: ${E[4].join(", ")}. Eight: ${E[8].join(", ")}. Sixteen: ${E[16].join(", ")}, for orders ${NS.join(", ")}.` : `Efficiency at matrix order 1024: ${PS.map(p => `${p} processes ${E[p][0]}`).join(", ")}.`
  }, [0, 0.25, 0.5, 0.75, 1].map(v => /*#__PURE__*/React.createElement("g", {
    key: v
  }, /*#__PURE__*/React.createElement("line", {
    x1: L,
    y1: yAt(v),
    x2: R,
    y2: yAt(v),
    stroke: C.border,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: L - 8,
    y: yAt(v) + 4,
    text: v.toFixed(2).replace(/0$/, ""),
    size: FS.meta,
    fill: C.muted,
    anchor: "end"
  }))), NS.map((n, i) => /*#__PURE__*/React.createElement(Sym, {
    key: n,
    x: xAt(i),
    y: B + 16,
    text: n.toLocaleString("en-US"),
    size: FS.meta,
    fill: C.muted,
    anchor: "middle"
  })), /*#__PURE__*/React.createElement(Sym, {
    x: (L + R) / 2,
    y: B + 34,
    text: "order of the matrix, n",
    size: FS.small,
    fill: C.muted,
    anchor: "middle"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: L,
    y: narrow ? T - 44 : T - 20,
    text: "efficiency E",
    size: FS.small,
    fill: C.muted
  }), PS.map((p, k) => {
    const pts = E[p].slice(0, shownN);
    return /*#__PURE__*/React.createElement("g", {
      key: p
    }, pts.length > 1 ? /*#__PURE__*/React.createElement("polyline", {
      fill: "none",
      stroke: C.T[k],
      strokeWidth: p === 16 ? 2.4 : 1.6,
      points: pts.map((e, i) => `${xAt(i)},${yAt(e)}`).join(" ")
    }) : null, pts.map((e, i) => /*#__PURE__*/React.createElement(Marker, {
      key: i,
      kind: MARK[k],
      x: xAt(i),
      y: yAt(e),
      fill: C.T[k],
      stroke: C.bg
    })));
  }), PS.map((p, k) => /*#__PURE__*/React.createElement("g", {
    key: "lg" + p
  }, /*#__PURE__*/React.createElement(Marker, {
    kind: MARK[k],
    x: narrow ? L + 5 + k * 62 : L + 130 + k * 84,
    y: narrow ? T - 24 : T - 24,
    fill: C.T[k],
    stroke: C.bg
  }), /*#__PURE__*/React.createElement(Sym, {
    x: narrow ? L + 15 + k * 62 : L + 140 + k * 84,
    y: narrow ? T - 20 : T - 20,
    text: `p = ${p}`,
    size: FS.small,
    fill: C.fg
  }))))));
}