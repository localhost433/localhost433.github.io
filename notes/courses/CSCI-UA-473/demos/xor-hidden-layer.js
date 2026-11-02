/* AUTO-GENERATED from xor-hidden-layer.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, Figure, FigureSvg, useSteps, StepNav } from "@course";

/* XOR and the hidden layer that solves it (note 13, the lecture's XOR network).

   Left panel: the four inputs of XOR in the unit square, green crosses for output 1
   at (1,0) and (0,1), orange rings for output 0 at (0,0) and (1,1). Right panel: the
   network, built one unit per click with the lecture's weights. Every unit is a
   threshold unit that outputs 1 when its weighted sum is >= 1:

     OR  unit: s = x1 + x2           fires on (1,0), (0,1), (1,1)
     AND unit: s = 0.5 x1 + 0.5 x2   fires on (1,1) only
     output:   s = -2 AND + OR       fires on (1,0), (0,1): XOR

   Step 3 swaps the left panel to hidden space (AND, OR): the two green points land on
   the same spot (0, 1), and the output unit's line separates them from the orange
   ones. Step 4 goes back to x-space and shades the region the whole network says 1
   for, the strip between the two hidden lines.

   With the lecture's ">= 1" test each boundary passes exactly through points: (1,0)
   and (0,1) lie on the OR line, (1,1) on the AND line, (0,1) of hidden space on the
   output line. Points on a line count as firing; the note says so. The truth table
   below the panels gains one column per step. */

const STEP = s => s >= 1 ? 1 : 0;
const PTS = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([x1, x2]) => {
  const and = STEP(0.5 * x1 + 0.5 * x2),
    or = STEP(x1 + x2),
    s = -2 * and + or;
  return {
    x1,
    x2,
    and,
    or,
    s,
    y: STEP(s),
    xor: x1 ^ x2
  };
});

// Plane geometry: both panels map [LO, HI] onto a 300-unit square with a 34-unit pad.
const LO = -0.3,
  HI = 1.4,
  SZ = 300,
  PAD = 34;
const sx = u => PAD + (u - LO) / (HI - LO) * (SZ - 2 * PAD);
const sy = v => SZ - PAD - (v - LO) / (HI - LO) * (SZ - 2 * PAD);

// Clip the domain square to the half-plane a*u + b*v >= c (Sutherland-Hodgman, one edge).
function halfPlane(a, b, c) {
  const sq = [[LO, LO], [HI, LO], [HI, HI], [LO, HI]];
  const f = ([u, v]) => a * u + b * v - c;
  const out = [];
  for (let i = 0; i < 4; i++) {
    const P = sq[i],
      Q = sq[(i + 1) % 4],
      fp = f(P),
      fq = f(Q);
    if (fp >= 0) out.push(P);
    if (fp * fq < 0) {
      const t = fp / (fp - fq);
      out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]);
    }
  }
  return out;
}
const polyPts = poly => poly.map(([u, v]) => `${sx(u).toFixed(1)},${sy(v).toFixed(1)}`).join(" ");

// The segment of a*u + b*v = c inside the domain square.
function lineSeg(a, b, c) {
  const pts = [];
  for (const u of [LO, HI]) if (Math.abs(b) > 1e-9) {
    const v = (c - a * u) / b;
    if (v >= LO - 1e-9 && v <= HI + 1e-9) pts.push([u, v]);
  }
  for (const v of [LO, HI]) if (Math.abs(a) > 1e-9) {
    const u = (c - b * v) / a;
    if (u >= LO - 1e-9 && u <= HI + 1e-9) pts.push([u, v]);
  }
  return pts.slice(0, 2);
}
function Mark({
  u,
  v,
  one,
  C,
  dx = 0
}) {
  const x = sx(u) + dx,
    y = sy(v);
  return one ? /*#__PURE__*/React.createElement("path", {
    d: `M${x - 6},${y - 6} L${x + 6},${y + 6} M${x + 6},${y - 6} L${x - 6},${y + 6}`,
    stroke: C.pos,
    strokeWidth: "2.6"
  }) : /*#__PURE__*/React.createElement("circle", {
    cx: x,
    cy: y,
    r: "6.5",
    fill: "none",
    stroke: C.neg,
    strokeWidth: "2.4"
  });
}
function Axes({
  C,
  xl,
  yl
}) {
  return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("line", {
    x1: sx(LO),
    y1: sy(0),
    x2: sx(HI),
    y2: sy(0),
    stroke: C.muted,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement("line", {
    x1: sx(0),
    y1: sy(LO),
    x2: sx(0),
    y2: sy(HI),
    stroke: C.muted,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement("text", {
    x: sx(HI),
    y: sy(0) + 16,
    fontSize: "12",
    fill: C.muted,
    textAnchor: "end"
  }, xl), /*#__PURE__*/React.createElement("text", {
    x: sx(0) - 6,
    y: sy(HI) + 12,
    fontSize: "12",
    fill: C.muted,
    textAnchor: "end"
  }, yl), [0, 1].map(t => /*#__PURE__*/React.createElement("g", {
    key: t
  }, /*#__PURE__*/React.createElement("text", {
    x: sx(t),
    y: sy(LO) + 14,
    fontSize: "10.5",
    fill: C.muted,
    textAnchor: "middle"
  }, t), /*#__PURE__*/React.createElement("text", {
    x: sx(LO) - 6,
    y: sy(t) + 4,
    fontSize: "10.5",
    fill: C.muted,
    textAnchor: "end"
  }, t))));
}
function Seg({
  a,
  b,
  c,
  color,
  dash,
  width = 2.2
}) {
  const [P, Q] = lineSeg(a, b, c);
  if (!P || !Q) return null;
  return /*#__PURE__*/React.createElement("line", {
    x1: sx(P[0]),
    y1: sy(P[1]),
    x2: sx(Q[0]),
    y2: sy(Q[1]),
    stroke: color,
    strokeWidth: width,
    strokeDasharray: dash
  });
}
function InputPlane({
  C,
  step
}) {
  return /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${SZ} ${SZ}`,
    maxWidth: 330,
    ariaLabel: "The four XOR inputs in the unit square with the hidden units' boundary lines"
  }, step === 1 ? /*#__PURE__*/React.createElement("polygon", {
    points: polyPts(halfPlane(1, 1, 1)),
    fill: C.acc,
    fillOpacity: "0.12"
  }) : null, step === 2 ? /*#__PURE__*/React.createElement("polygon", {
    points: polyPts(halfPlane(0.5, 0.5, 1)),
    fill: C.acc,
    fillOpacity: "0.12"
  }) : null, step === 4 ? /*#__PURE__*/React.createElement("polygon", {
    points: polyPts(stripPoly()),
    fill: C.pos,
    fillOpacity: "0.13"
  }) : null, /*#__PURE__*/React.createElement(Axes, {
    C: C,
    xl: "x1",
    yl: "x2"
  }), step === 0 ? /*#__PURE__*/React.createElement(Seg, {
    a: 1,
    b: 1,
    c: 1.5,
    color: C.muted,
    dash: "6 4"
  }) : null, step >= 1 ? /*#__PURE__*/React.createElement(Seg, {
    a: 1,
    b: 1,
    c: 1,
    color: C.acc,
    width: step === 1 ? 2.4 : 1.6,
    dash: step === 1 || step === 4 ? undefined : "5 4"
  }) : null, step >= 2 ? /*#__PURE__*/React.createElement(Seg, {
    a: 0.5,
    b: 0.5,
    c: 1,
    color: C.acc,
    width: step === 2 ? 2.4 : 1.6,
    dash: step === 2 || step === 4 ? undefined : "5 4"
  }) : null, PTS.map((p, k) => /*#__PURE__*/React.createElement(Mark, {
    key: k,
    u: p.x1,
    v: p.x2,
    one: p.xor === 1,
    C: C
  })), PTS.map((p, k) => {
    // Up-right for the top row, down-left for the bottom row: clear of every line,
    // since all of them run from upper left to lower right.
    const up = p.x2 === 1;
    return /*#__PURE__*/React.createElement("text", {
      key: "l" + k,
      x: sx(p.x1) + (up ? 9 : -9),
      y: sy(p.x2) + (up ? -10 : 18),
      fontSize: "11",
      fill: C.muted,
      textAnchor: up ? "start" : "end"
    }, "(", p.x1, ",", p.x2, ")");
  }));
}

// The region 1 <= x1 + x2 < 2 inside the domain: OR's half-plane cut by AND's complement.
function stripPoly() {
  const or = halfPlane(1, 1, 1);
  // clip `or` against -x1 - x2 >= -2
  const out = [];
  const f = ([u, v]) => -u - v + 2;
  for (let i = 0; i < or.length; i++) {
    const P = or[i],
      Q = or[(i + 1) % or.length],
      fp = f(P),
      fq = f(Q);
    if (fp >= 0) out.push(P);
    if (fp * fq < 0) {
      const t = fp / (fp - fq);
      out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]);
    }
  }
  return out;
}
function HiddenPlane({
  C
}) {
  // Output unit: -2 AND + OR >= 1, i.e. the half-plane -2u + v >= 1.
  return /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${SZ} ${SZ}`,
    maxWidth: 330,
    ariaLabel: "Hidden space with axes AND and OR: the two output-1 inputs land on the same point, separated from the others by the output unit's line"
  }, /*#__PURE__*/React.createElement("polygon", {
    points: polyPts(halfPlane(-2, 1, 1)),
    fill: C.pos,
    fillOpacity: "0.13"
  }), /*#__PURE__*/React.createElement(Axes, {
    C: C,
    xl: "AND",
    yl: "OR"
  }), /*#__PURE__*/React.createElement(Seg, {
    a: -2,
    b: 1,
    c: 1,
    color: C.fg,
    width: 2.4
  }), /*#__PURE__*/React.createElement(Mark, {
    u: 0,
    v: 0,
    one: false,
    C: C
  }), /*#__PURE__*/React.createElement(Mark, {
    u: 1,
    v: 1,
    one: false,
    C: C
  }), /*#__PURE__*/React.createElement(Mark, {
    u: 0,
    v: 1,
    one: true,
    C: C
  }), /*#__PURE__*/React.createElement("text", {
    x: sx(0) + 10,
    y: sy(1) + 18,
    fontSize: "11",
    fill: C.muted
  }, "(1,0) and (0,1)"), /*#__PURE__*/React.createElement("text", {
    x: sx(0) - 9,
    y: sy(0) + 18,
    fontSize: "11",
    fill: C.muted,
    textAnchor: "end"
  }, "(0,0)"), /*#__PURE__*/React.createElement("text", {
    x: sx(1) + 9,
    y: sy(1) - 10,
    fontSize: "11",
    fill: C.muted
  }, "(1,1)"));
}

// Network panel: inputs at the bottom, hidden units in the middle, output on top,
// laid out like the lecture's drawing (AND on the left, OR on the right).
const N = {
  x1: [80, 255],
  x2: [220, 255],
  and: [80, 150],
  or: [220, 150],
  out: [150, 48]
};
const R = 23;
function Unit({
  at,
  label,
  sub,
  C,
  tone
}) {
  const [x, y] = N[at];
  const col = tone ? C[tone] : C.muted;
  return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("circle", {
    cx: x,
    cy: y,
    r: R,
    fill: tone ? col : C.bg,
    fillOpacity: tone ? 0.14 : 1,
    stroke: col,
    strokeWidth: "1.6"
  }), /*#__PURE__*/React.createElement("text", {
    x: x,
    y: y + (sub ? -1 : 4),
    fontSize: "12",
    fill: C.fg,
    textAnchor: "middle"
  }, label), sub ? /*#__PURE__*/React.createElement("text", {
    x: x,
    y: y + 13,
    fontSize: "10.5",
    fill: C.muted,
    textAnchor: "middle"
  }, sub) : null);
}
function Edge({
  from,
  to,
  w,
  C,
  t = 0.3,
  dx = 0,
  dy = 0,
  anchor = "middle"
}) {
  const [x0, y0] = N[from],
    [x1, y1] = N[to];
  const L = Math.hypot(x1 - x0, y1 - y0),
    ux = (x1 - x0) / L,
    uy = (y1 - y0) / L;
  const a = [x0 + ux * R, y0 + uy * R],
    b = [x1 - ux * (R + 2), y1 - uy * (R + 2)];
  const lx = x0 + t * (x1 - x0) + dx,
    ly = y0 + t * (y1 - y0) + dy;
  return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("line", {
    x1: a[0],
    y1: a[1],
    x2: b[0],
    y2: b[1],
    stroke: C.muted,
    strokeWidth: "1.4",
    markerEnd: "url(#fig-arrow-muted)"
  }), /*#__PURE__*/React.createElement("text", {
    x: lx,
    y: ly,
    fontSize: "12.5",
    fill: C.fg,
    textAnchor: anchor,
    fontWeight: "600",
    stroke: C.bg,
    strokeWidth: "4",
    paintOrder: "stroke"
  }, w));
}
function Network({
  C,
  step
}) {
  return /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: "0 0 300 300",
    maxWidth: 330,
    ariaLabel: "The network: inputs x1 and x2, hidden threshold units AND and OR, one output unit"
  }, step === 0 ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement(Edge, {
    from: "x1",
    to: "out",
    w: "w1 ?",
    C: C,
    t: 0.45,
    dx: -30
  }), /*#__PURE__*/React.createElement(Edge, {
    from: "x2",
    to: "out",
    w: "w2 ?",
    C: C,
    t: 0.45,
    dx: 30
  }), /*#__PURE__*/React.createElement(Unit, {
    at: "out",
    label: "\u2265 1",
    sub: "output",
    C: C
  })) : null, step >= 1 ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement(Edge, {
    from: "x1",
    to: "or",
    w: "1",
    C: C,
    t: 0.28,
    dx: 6,
    dy: -6
  }), /*#__PURE__*/React.createElement(Edge, {
    from: "x2",
    to: "or",
    w: "1",
    C: C,
    t: 0.5,
    dx: 12,
    anchor: "start"
  }), /*#__PURE__*/React.createElement(Unit, {
    at: "or",
    label: "\u2265 1",
    sub: "OR",
    C: C,
    tone: "acc"
  })) : null, step >= 2 ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement(Edge, {
    from: "x1",
    to: "and",
    w: "0.5",
    C: C,
    t: 0.5,
    dx: -12,
    anchor: "end"
  }), /*#__PURE__*/React.createElement(Edge, {
    from: "x2",
    to: "and",
    w: "0.5",
    C: C,
    t: 0.28,
    dx: -6,
    dy: -6
  }), /*#__PURE__*/React.createElement(Unit, {
    at: "and",
    label: "\u2265 1",
    sub: "AND",
    C: C,
    tone: "acc"
  })) : null, step >= 3 ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement(Edge, {
    from: "and",
    to: "out",
    w: "\u22122",
    C: C,
    t: 0.5,
    dx: -14,
    anchor: "end"
  }), /*#__PURE__*/React.createElement(Edge, {
    from: "or",
    to: "out",
    w: "1",
    C: C,
    t: 0.5,
    dx: 14,
    anchor: "start"
  }), /*#__PURE__*/React.createElement(Unit, {
    at: "out",
    label: "\u2265 1",
    sub: "output",
    C: C,
    tone: "pos"
  })) : null, /*#__PURE__*/React.createElement(Unit, {
    at: "x1",
    label: "x1",
    C: C
  }), /*#__PURE__*/React.createElement(Unit, {
    at: "x2",
    label: "x2",
    C: C
  }));
}
const PANEL = ["input space: one line gets three of four", "input space: OR fires on and above x1 + x2 = 1", "input space: AND fires on and above x1 + x2 = 2", "hidden space: output fires where −2·AND + OR ≥ 1", "input space: the network outputs 1 on the strip"];
const LABELS = ["XOR: no line separates it", "Hidden unit 1: OR", "Hidden unit 2: AND", "In hidden space, one line works", "The whole network"];
const CAPTIONS = ["**Green crosses** are output 1, **orange rings** output 0. The dashed line `x1 + x2 = 1.5` gets three of the four right, and no turn or shift of it does better. A single threshold unit draws one line, so what can a second layer of units add?", "A threshold unit with weights 1, 1 is **OR**: its sum reaches 1 everywhere except (0,0). Its line `x1 + x2 = 1` passes through (1,0) and (0,1), which fire because the test is `≥ 1`.", "With weights 0.5, 0.5 the same test gives **AND**: only (1,1) reaches a sum of 1. The two lines now cut the square into three regions, and the green points sit in the middle one.", "Plot each input at its hidden values (AND, OR). (1,0) and (0,1) both land on (0, 1), and the output unit `−2·AND + OR ≥ 1` keeps that point and nothing else. In hidden space XOR is linearly separable.", "Back in x-space, the network says 1 exactly on the strip `1 ≤ x1 + x2 < 2`: OR without AND. Two units in the middle turned one problem no line can solve into one a line can."];
export default function XorHiddenLayer() {
  const C = useClassColors();
  const s = useSteps(5);
  const td = {
    padding: "4px 9px",
    borderTop: `1px solid ${C.border}`,
    textAlign: "center",
    fontVariantNumeric: "tabular-nums"
  };
  const th = {
    ...td,
    color: C.muted,
    fontWeight: 400,
    borderTop: "none"
  };
  const cols = [{
    h: "x1",
    f: p => p.x1,
    at: 0
  }, {
    h: "x2",
    f: p => p.x2,
    at: 0
  }, {
    h: "XOR",
    f: p => p.xor,
    at: 0
  }, {
    h: "OR",
    f: p => p.or,
    at: 1
  }, {
    h: "AND",
    f: p => p.and,
    at: 2
  }, {
    h: "−2·AND + OR",
    f: p => String(p.s).replace("-", "−"),
    at: 3
  }, {
    h: "output",
    f: p => p.y,
    at: 3
  }].filter(c => s.i >= c.at);
  return /*#__PURE__*/React.createElement(Figure, {
    title: "XOR built in five steps: no single line separates its four points, a hidden OR unit and a hidden AND unit each draw one line, in the hidden units' coordinates one line does separate them, and the whole network outputs 1 on the strip between the two lines.",
    caption: CAPTIONS[s.i]
  }, /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: LABELS
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "14px",
      justifyContent: "center",
      alignItems: "flex-start"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: "1 1 280px",
      maxWidth: 330
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 4px",
      fontSize: "12.5px",
      color: C.muted
    }
  }, PANEL[s.i]), s.i === 3 ? /*#__PURE__*/React.createElement(HiddenPlane, {
    C: C
  }) : /*#__PURE__*/React.createElement(InputPlane, {
    C: C,
    step: s.i
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: "1 1 280px",
      maxWidth: 330
    }
  }, /*#__PURE__*/React.createElement("p", {
    style: {
      margin: "0 0 4px",
      fontSize: "12.5px",
      color: C.muted
    }
  }, "the network (every unit: 1 if its sum is \u2265 1, else 0)"), /*#__PURE__*/React.createElement(Network, {
    C: C,
    step: s.i
  }))), /*#__PURE__*/React.createElement("div", {
    style: {
      overflowX: "auto"
    }
  }, /*#__PURE__*/React.createElement("table", {
    style: {
      borderCollapse: "collapse",
      fontSize: "12.5px",
      lineHeight: 1.4,
      margin: "0 auto"
    }
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, cols.map(c => /*#__PURE__*/React.createElement("th", {
    key: c.h,
    style: th
  }, c.h)))), /*#__PURE__*/React.createElement("tbody", null, PTS.map((p, k) => /*#__PURE__*/React.createElement("tr", {
    key: k
  }, cols.map(c => /*#__PURE__*/React.createElement("td", {
    key: c.h,
    style: {
      ...td,
      color: c.h === "output" || c.h === "XOR" ? p.xor ? C.pos : C.neg : C.fg,
      fontWeight: c.h === "output" ? 600 : 400
    }
  }, c.f(p)))))))));
}