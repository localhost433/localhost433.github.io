/* AUTO-GENERATED from backprop-steps.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, Figure, FigureSvg, useSteps, StepNav, useWidth } from "@course";

/* Backpropagation on a network small enough to do by hand (note 13).

   Two inputs, two sigmoid hidden units, one linear output, squared loss
   E = (y - t)^2 / 2, biases left out so the picture stays readable. The numbers:

     x = (1, 0.5), t = 1
     W1 = [[0.4, -0.2], [-0.5, 0.6]]   (row j = weights into hidden unit j)
     W2 = [1.2, -0.7]                  (weights from hidden unit j to the output)

   Forward:  a = (0.300, -0.200), z = (0.574, 0.450), y = 0.374, E = 0.196.
   Backward: delta_out = y - t = -0.626,
             delta_j = sigma'(a_j) W2_j delta_out = (-0.184, 0.108),
             dE/dW1[j][i] = delta_j x_i, dE/dW2[j] = delta_out z_j.
   The last step checks every gradient against a central finite difference
   (E(w + h) - E(w - h)) / 2h with h = 1e-5, computed here from forward() alone;
   they agree to about 1e-11 (verified in node before the figure was trusted).

   Six clicks, forward then backward. The step that shows delta_out leaves the
   hidden deltas blank, so the note's question (which hidden unit gets the larger
   delta, and with which sign) stays open for a click. */

const sig = s => 1 / (1 + Math.exp(-s));
const NET = {
  x: [1, 0.5],
  t: 1,
  W1: [[0.4, -0.2], [-0.5, 0.6]],
  W2: [1.2, -0.7]
};
function forward(n) {
  const a = n.W1.map(r => r[0] * n.x[0] + r[1] * n.x[1]);
  const z = a.map(sig);
  const y = n.W2[0] * z[0] + n.W2[1] * z[1];
  return {
    a,
    z,
    y,
    E: 0.5 * (y - n.t) ** 2
  };
}
function backward(n) {
  const f = forward(n);
  const dk = f.y - n.t;
  const gp = f.z.map(z => z * (1 - z));
  const dj = gp.map((g, j) => g * n.W2[j] * dk);
  return {
    ...f,
    dk,
    gp,
    dj,
    gW1: n.W1.map((r, j) => r.map((_, i) => dj[j] * n.x[i])),
    gW2: f.z.map(z => dk * z)
  };
}
function finiteDiff(n, h = 1e-5) {
  const at = edit => {
    const m = JSON.parse(JSON.stringify(n));
    edit(m);
    return forward(m).E;
  };
  return {
    gW1: n.W1.map((r, j) => r.map((_, i) => (at(m => {
      m.W1[j][i] += h;
    }) - at(m => {
      m.W1[j][i] -= h;
    })) / (2 * h))),
    gW2: n.W2.map((_, j) => (at(m => {
      m.W2[j] += h;
    }) - at(m => {
      m.W2[j] -= h;
    })) / (2 * h))
  };
}
const B = backward(NET),
  FD = finiteDiff(NET);
const ETA = 0.5;
const AFTER = (() => {
  const m = JSON.parse(JSON.stringify(NET));
  m.W1 = m.W1.map((r, j) => r.map((w, i) => w - ETA * B.gW1[j][i]));
  m.W2 = m.W2.map((w, j) => w - ETA * B.gW2[j]);
  return forward(m);
})();
const f3 = v => (v < 0 ? "−" : "") + Math.abs(v).toFixed(3);
const f2 = v => (v < 0 ? "−" : "") + Math.abs(v).toFixed(2);

// Node boxes. Wide: inputs left, hidden middle, output right. Narrow: bottom to top.
const WIDE = {
  vb: "0 0 660 330",
  x: [{
    x: 20,
    y: 60,
    w: 92,
    h: 46
  }, {
    x: 20,
    y: 224,
    w: 92,
    h: 46
  }],
  h: [{
    x: 262,
    y: 38,
    w: 128,
    h: 90
  }, {
    x: 262,
    y: 202,
    w: 128,
    h: 90
  }],
  o: {
    x: 520,
    y: 112,
    w: 128,
    h: 106
  },
  inPort: "right",
  hInL: "left",
  hOutR: "right",
  oIn: "left"
};
const NARROW = {
  vb: "0 0 360 600",
  x: [{
    x: 30,
    y: 528,
    w: 110,
    h: 46
  }, {
    x: 220,
    y: 528,
    w: 110,
    h: 46
  }],
  h: [{
    x: 18,
    y: 290,
    w: 134,
    h: 92
  }, {
    x: 208,
    y: 290,
    w: 134,
    h: 92
  }],
  o: {
    x: 113,
    y: 28,
    w: 134,
    h: 108
  },
  inPort: "top",
  hInL: "bottom",
  hOutR: "top",
  oIn: "bottom"
};
const port = (n, side) => ({
  top: [n.x + n.w / 2, n.y],
  bottom: [n.x + n.w / 2, n.y + n.h],
  left: [n.x, n.y + n.h / 2],
  right: [n.x + n.w, n.y + n.h / 2]
})[side];
function Node({
  b,
  rows,
  C,
  tone
}) {
  const col = tone ? C[tone] : C.muted;
  const lh = 17,
    top = b.y + b.h / 2 - rows.length * lh / 2 + 12;
  return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    x: b.x,
    y: b.y,
    width: b.w,
    height: b.h,
    rx: "7",
    fill: tone ? col : C.bg,
    fillOpacity: tone ? 0.12 : 1,
    stroke: col,
    strokeWidth: "1.5"
  }), rows.map((r, k) => /*#__PURE__*/React.createElement("text", {
    key: k,
    x: b.x + b.w / 2,
    y: top + k * lh,
    textAnchor: "middle",
    fontSize: r.size || 12.5,
    fontWeight: r.bold ? 600 : 400,
    fill: r.color || C.fg,
    style: {
      fontVariantNumeric: "tabular-nums"
    }
  }, r.t)));
}
function Edge({
  p,
  q,
  C,
  back,
  label,
  lt,
  grad,
  lo = [0, 0]
}) {
  const col = back ? C.acc : C.muted;
  const [a, b] = back ? [q, p] : [p, q];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const end = [b[0] - (b[0] - a[0]) / L * 3, b[1] - (b[1] - a[1]) / L * 3];
  const lx = p[0] + lt * (q[0] - p[0]) + lo[0],
    ly = p[1] + lt * (q[1] - p[1]) + lo[1];
  return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("line", {
    x1: a[0],
    y1: a[1],
    x2: end[0],
    y2: end[1],
    stroke: col,
    strokeWidth: back ? 1.8 : 1.4,
    markerEnd: `url(#fig-arrow-${back ? "acc" : "muted"})`
  }), /*#__PURE__*/React.createElement("text", {
    x: lx,
    y: ly - (grad ? 4 : -4),
    textAnchor: "middle",
    fontSize: "12.5",
    fontWeight: "600",
    fill: C.fg,
    stroke: C.bg,
    strokeWidth: "4",
    paintOrder: "stroke"
  }, label), grad ? /*#__PURE__*/React.createElement("text", {
    x: lx,
    y: ly + 12,
    textAnchor: "middle",
    fontSize: "11.5",
    fill: C.fg,
    stroke: C.bg,
    strokeWidth: "4",
    paintOrder: "stroke"
  }, grad) : null);
}
const LABELS = ["The network and one example", "Forward: the hidden units", "Forward: the output and the loss", "Backward: the output delta", "Backward: the hidden deltas", "Gradients, checked numerically"];
export default function BackpropSteps() {
  const C = useClassColors();
  const s = useSteps(6);
  const ref = React.useRef(null);
  const narrow = useWidth(ref) < 560;
  const G = narrow ? NARROW : WIDE;
  const i = s.i;
  const back = i >= 3;
  const xRows = k => [{
    t: `x${k + 1} = ${NET.x[k]}`,
    bold: true
  }];
  const hRows = j => {
    const r = [{
      t: `hidden ${j + 1}`,
      color: C.muted,
      size: 11.5
    }];
    if (i >= 1) {
      r.push({
        t: `a = ${f3(B.a[j])}`
      });
      r.push({
        t: `z = σ(a) = ${f3(B.z[j])}`
      });
    }
    if (i >= 4) r.push({
      t: `δ = ${f3(B.dj[j])}`,
      bold: true
    });
    return r;
  };
  const oRows = () => {
    const r = [{
      t: "output (linear)",
      color: C.muted,
      size: 11.5
    }, {
      t: `t = ${NET.t}`
    }];
    if (i >= 2) {
      r.push({
        t: `y = ${f3(B.y)}`
      });
      r.push({
        t: `E = ${f3(B.E)}`
      });
    }
    if (i >= 3) r.push({
      t: `δ = ${f3(B.dk)}`,
      bold: true
    });
    return r;
  };

  // Labels sit 30% of the way along crossing edges and halfway along straight ones,
  // so the two crossing labels never meet at the crossing point.
  const edges1 = [];
  for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) {
    const p = port(G.x[k], G.inPort),
      q = port(G.h[j], G.hInL);
    edges1.push({
      key: `w${j}${k}`,
      p,
      q,
      lt: j === k ? 0.5 : 0.3,
      label: `${f2(NET.W1[j][k])}`,
      grad: i >= 5 ? `g ${f3(B.gW1[j][k])}` : null
    });
  }
  const edges2 = [0, 1].map(j => ({
    key: `v${j}`,
    p: port(G.h[j], G.hOutR),
    q: port(G.o, G.oIn),
    lt: 0.5,
    lo: narrow ? [0, 0] : j === 0 ? [12, -14] : [12, 10],
    label: `${f2(NET.W2[j])}`,
    grad: i >= 5 ? `g ${f3(B.gW2[j])}` : null
  }));
  const CAPTIONS = [`One training example, \`x = (1, 0.5)\` with target \`t = 1\`. Each hidden unit computes \`z = σ(a)\` of its weighted sum \`a\`; the output is the plain weighted sum \`y\` of the two \`z\`s, scored by \`E = ½(y − t)²\`. The numbers on the edges are the weights. Biases are left out to keep the drawing small.`, `Hidden unit 1: \`a = 0.4·1 + (−0.2)·0.5 = 0.300\` and \`z = σ(0.3) = ${f3(B.z[0])}\`. Hidden unit 2: \`a = −0.5·1 + 0.6·0.5 = −0.200\` and \`z = ${f3(B.z[1])}\`. Keep every \`a\` and \`z\`: the backward pass reuses them.`, `\`y = 1.2·${f3(B.z[0])} + (−0.7)·${f3(B.z[1])} = ${f3(B.y)}\`, well short of \`t = 1\`, so \`E = ${f3(B.E)}\`. That ends the forward pass.`, `The backward pass starts at the output. For a linear output and \`E = ½(y − t)²\`, \`δ = ∂E/⁠∂a = y − t = ${f3(B.dk)}\`: negative, because raising \`y\` would lower the loss. Before the next click: which hidden unit gets the larger δ in size, and do the two share a sign?`, `Each hidden unit's δ is its own slope \`σ′(a) = z(1 − z)\` times the weight it sends forward times the output's δ. Unit 1: \`${f3(B.gp[0])} · 1.2 · (${f3(B.dk)}) = ${f3(B.dj[0])}\`. Unit 2: \`${f3(B.gp[1])} · (−0.7) · (${f3(B.dk)}) = ${f3(B.dj[1])}\`. The slopes are nearly equal, so the outgoing weights decide: unit 1's δ is larger in size, and unit 2's negative weight flips its sign.`, `Every weight's gradient (g on the edges) is the δ at the unit it feeds times the value at the unit it comes from: \`∂E/⁠∂w = δ·z\`. The table checks all six against a finite difference. One step \`w ← w − ${ETA}·g\` lowers E from ${f3(B.E)} to ${f3(AFTER.E)}.`];
  const td = {
    padding: "4px 9px",
    borderTop: `1px solid ${C.border}`,
    textAlign: "right",
    fontVariantNumeric: "tabular-nums"
  };
  const th = {
    ...td,
    color: C.muted,
    fontWeight: 400,
    borderTop: "none"
  };
  const rows = [];
  for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) rows.push({
    w: `x${k + 1} → hidden ${j + 1}`,
    rule: `δ${j + 1}·x${k + 1}`,
    bp: B.gW1[j][k],
    fd: FD.gW1[j][k]
  });
  for (let j = 0; j < 2; j++) rows.push({
    w: `hidden ${j + 1} → output`,
    rule: `δ·z${j + 1}`,
    bp: B.gW2[j],
    fd: FD.gW2[j]
  });
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Backpropagation on a two-input, two-hidden-unit network with real numbers, in six steps: the forward pass computes each unit's sum and activation and the loss, the backward pass computes the output's delta and then each hidden unit's delta, and each weight's gradient is a delta times an activation, checked against finite differences.",
    caption: CAPTIONS[i]
  }, /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: LABELS
  }), /*#__PURE__*/React.createElement("div", {
    ref: ref
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: G.vb,
    maxWidth: narrow ? 380 : 680,
    ariaLabel: "A network with inputs x1 and x2, two hidden units and one output, annotated with forward values and backward deltas"
  }, edges1.map(e => /*#__PURE__*/React.createElement(Edge, _extends({
    key: e.key
  }, e, {
    C: C,
    back: false
  }))), edges2.map(e => /*#__PURE__*/React.createElement(Edge, _extends({
    key: e.key
  }, e, {
    C: C,
    back: back
  }))), G.x.map((b, k) => /*#__PURE__*/React.createElement(Node, {
    key: "x" + k,
    b: b,
    rows: xRows(k),
    C: C
  })), G.h.map((b, j) => /*#__PURE__*/React.createElement(Node, {
    key: "h" + j,
    b: b,
    rows: hRows(j),
    C: C,
    tone: i >= 4 ? "acc" : i >= 1 ? "mid" : undefined
  })), /*#__PURE__*/React.createElement(Node, {
    b: G.o,
    rows: oRows(),
    C: C,
    tone: i >= 3 ? "acc" : i >= 2 ? "mid" : undefined
  }))), i >= 5 ? /*#__PURE__*/React.createElement("div", {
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
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", null, /*#__PURE__*/React.createElement("th", {
    style: {
      ...th,
      textAlign: "left"
    }
  }, "weight"), /*#__PURE__*/React.createElement("th", {
    style: th
  }, "rule"), /*#__PURE__*/React.createElement("th", {
    style: th
  }, "backprop"), /*#__PURE__*/React.createElement("th", {
    style: th
  }, "finite difference"))), /*#__PURE__*/React.createElement("tbody", null, rows.map(r => /*#__PURE__*/React.createElement("tr", {
    key: r.w
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      ...td,
      textAlign: "left"
    }
  }, r.w), /*#__PURE__*/React.createElement("td", {
    style: td
  }, r.rule), /*#__PURE__*/React.createElement("td", {
    style: td
  }, r.bp.toFixed(6).replace("-", "−")), /*#__PURE__*/React.createElement("td", {
    style: td
  }, r.fd.toFixed(6).replace("-", "−"))))))) : null);
}