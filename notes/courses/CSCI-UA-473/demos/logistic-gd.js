/* AUTO-GENERATED from logistic-gd.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, logisticSample, logisticEin, logisticNewton, descend, separable1D } from "@course/logic";

/* Batch, stochastic and mini-batch descent on one logistic-regression loss (note 07,
   L7 slides 12-20).

   One input plus the bias, so w = [w0, w1] and E_in is a surface over a plane: the
   left panel is its contours, the three paths are drawn on top. The right panel is
   E_in against epochs (gradient evaluations / N), the only fair x-axis, because a
   batch step costs N single-example gradients.

   The default data (40 points, labels drawn from sigma(0.5 + 1.5 x), seed 2) put the
   minimizer at w* = (0.45, 1.21), near the target that generated them. "Separable
   data" swaps in a set with no minimizer, where every path heads off the panel and
   the readout's |w| keeps growing: the note's point that separable data need a
   regularizer, made visible.

   The figure opens on a question: each method gets one epoch, which ends lower? The
   paths stay hidden (only w(0) is drawn) until the reader commits a guess or skips;
   then they run to one epoch, and a button runs them on to all twelve. */

const W = 330,
  H = 270,
  EPOCHS = 12,
  BATCH = 8;
const DOM = {
  x: [-2, 3],
  y: [-1.5, 4]
};
const START = [-1.5, -1];
const METHODS = [{
  key: "batch",
  label: "batch",
  short: "batch",
  dash: null
}, {
  key: "mini",
  label: "mini-batch (M = 8)",
  short: "mini",
  dash: [6, 3]
}, {
  key: "sgd",
  label: "SGD",
  short: "SGD",
  dash: null
}];
function separableSet() {
  const r = rng(4);
  return Array.from({
    length: 40
  }, () => {
    const x = 4 * r() - 2;
    return {
      x,
      y: x > -0.25 ? 1 : -1
    };
  });
}
class ContourPlot extends Plot {
  constructor(canvas, colors) {
    super(canvas, {
      width: W,
      height: H,
      pad: 34,
      padTop: 12,
      padRight: 10,
      xDomain: DOM.x,
      yDomain: DOM.y,
      colors
    });
  }
  render({
    pts,
    runs,
    wstar,
    colors
  }) {
    const C = this.C,
      g = this.g;
    // Shade E_in on a coarse grid, darker = lower, then draw level lines by marching
    // the same grid. Levels are spaced in log(E_in) so the valley floor gets lines too.
    const nx = 66,
      ny = 54,
      vals = [];
    for (let j = 0; j <= ny; j++) {
      const row = [];
      for (let i = 0; i <= nx; i++) {
        const w0 = DOM.x[0] + i / nx * (DOM.x[1] - DOM.x[0]);
        const w1 = DOM.y[0] + j / ny * (DOM.y[1] - DOM.y[0]);
        row.push(Math.log(logisticEin([w0, w1], pts)));
      }
      vals.push(row);
    }
    const lo = Math.min(...vals.flat()),
      hi = Math.max(...vals.flat());
    const cw = (this.right - this.left) / nx,
      ch = (this.bottom - this.top) / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const t = (vals[j][i] - lo) / (hi - lo);
      g.fillStyle = C.acc;
      g.globalAlpha = 0.22 * (1 - t);
      g.fillRect(this.left + i * cw, this.bottom - (j + 1) * ch, cw + 0.5, ch + 0.5);
    }
    g.globalAlpha = 0.55;
    g.strokeStyle = C.muted;
    g.lineWidth = 0.8;
    const levels = Array.from({
      length: 9
    }, (_, k) => lo + (k + 0.5) / 9 * (hi - lo) * 0.8);
    for (const L of levels) {
      g.beginPath();
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = vals[j][i],
          b = vals[j][i + 1],
          c = vals[j + 1][i + 1],
          d = vals[j + 1][i];
        const px = (ii, jj) => [this.left + ii * cw, this.bottom - jj * ch];
        const cross = [];
        const edge = (v1, v2, p1, p2) => {
          if ((v1 - L) * (v2 - L) < 0) {
            const t = (L - v1) / (v2 - v1);
            cross.push([p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])]);
          }
        };
        edge(a, b, px(i, j), px(i + 1, j));
        edge(b, c, px(i + 1, j), px(i + 1, j + 1));
        edge(c, d, px(i + 1, j + 1), px(i, j + 1));
        edge(d, a, px(i, j + 1), px(i, j));
        if (cross.length >= 2) {
          g.moveTo(...cross[0]);
          g.lineTo(...cross[1]);
        }
        if (cross.length === 4) {
          g.moveTo(...cross[2]);
          g.lineTo(...cross[3]);
        }
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    this.axes({
      atY: 0,
      atX: 0
    });
    g.save();
    g.beginPath();
    g.rect(this.left, this.top, this.right - this.left, this.bottom - this.top);
    g.clip();
    // SGD takes 40 steps an epoch and would bury the other two paths, so it goes
    // underneath, thinner and translucent; batch, the reference path, goes on top.
    [2, 1, 0].forEach(k => {
      const r = runs[k];
      if (!r) return;
      g.globalAlpha = k === 2 ? 0.55 : 1;
      this.polyline(r.path, {
        color: colors[k],
        width: k === 0 ? 2.75 : k === 1 ? 1.8 : 1,
        dash: k === 2 ? null : METHODS[k].dash
      });
      g.globalAlpha = 1;
    });
    g.restore();
    this.dot(START[0], START[1], {
      color: C.fg,
      r: 4
    });
    this.labelAt("w(0)", START[0], START[1], {
      dx: 6,
      dy: 14,
      color: C.fg
    });
    if (wstar) {
      this.dot(wstar[0], wstar[1], {
        color: C.fg,
        r: 3.5,
        ring: C.fg,
        ringWidth: 1.5
      });
      this.labelAt("w*", wstar[0], wstar[1], {
        dx: 9,
        dy: -8,
        color: C.fg
      });
    }
    this.label("w0 (bias)", this.right, this.y(0) + 14, {
      align: "right"
    });
    this.label("w1", this.x(0) + 6, this.top + 10);
    for (const v of [-1, 1, 2]) this.labelAt(String(v), v, 0, {
      dy: 13,
      align: "center",
      size: 10
    });
    for (const v of [-1, 1, 2, 3]) this.labelAt(String(v), 0, v, {
      dx: -5,
      dy: 4,
      align: "right",
      size: 10
    });
    return this;
  }
}
class TracePlot extends Plot {
  constructor(canvas, colors, yMax) {
    super(canvas, {
      width: W,
      height: H,
      pad: 34,
      padTop: 12,
      padRight: 10,
      xDomain: [0, EPOCHS],
      yDomain: [0, yMax],
      colors
    });
  }
  render({
    runs,
    emin,
    colors
  }) {
    const C = this.C;
    this.grid({
      yTicks: 4,
      xTicks: 4,
      edges: false
    }).axes();
    if (emin != null) {
      this.polyline([[0, emin], [EPOCHS, emin]], {
        color: C.muted,
        width: 1,
        dash: [4, 4]
      });
      this.labelAt("min E_in", EPOCHS, emin, {
        dy: 13,
        align: "right"
      });
    }
    const g = this.g;
    g.save();
    g.beginPath();
    g.rect(this.left, this.top, this.right - this.left, this.bottom - this.top);
    g.clip();
    [2, 1, 0].forEach(k => {
      const r = runs[k];
      if (!r) return;
      g.globalAlpha = k === 2 ? 0.7 : 1;
      this.polyline(r.trace, {
        color: colors[k],
        width: k === 0 ? 2.75 : k === 1 ? 1.8 : 1.1,
        dash: k === 2 ? null : METHODS[k].dash
      });
      g.globalAlpha = 1;
    });
    g.restore();
    this.label("epochs (gradient evaluations / N)", this.right, this.bottom + 28, {
      align: "right"
    });
    this.label("E_in", this.left + 8, this.top + 10);
    for (let e = 0; e <= EPOCHS; e += 3) this.labelAt(String(e), e, 0, {
      dy: 13,
      align: "center",
      size: 10
    });
    for (let v = 0.5; v < this.yDomain[1]; v += 0.5) this.labelAt(v.toFixed(1), 0, v, {
      dx: -5,
      dy: 4,
      align: "right",
      size: 10
    });
    return this;
  }
}
const cellS = {
  padding: "2px 5px",
  whiteSpace: "nowrap"
};

// A run cut off after `upto` epochs. path[i] and trace[i] are the same step, so both
// are cut at the last step whose epoch count is within the limit.
function upTo(r, upto) {
  let n = 0;
  while (n + 1 < r.trace.length && r.trace[n + 1][0] <= upto + 1e-9) n += 1;
  return {
    ...r,
    path: r.path.slice(0, n + 1),
    trace: r.trace.slice(0, n + 1),
    w: r.path[n]
  };
}
const ETAS = [0.1, 0.2, 0.5, 1, 2, 4, 8, 12, 16];
export default function App() {
  const C = useClassColors();
  const [ei, setEi] = React.useState(2);
  const [sep, setSep] = React.useState(false);
  const [seed, setSeed] = React.useState(1);
  const [show, setShow] = React.useState([true, true, true]);
  const [upto, setUpto] = React.useState(0);
  const rc = React.useRef(null),
    rt = React.useRef(null);
  const eta = ETAS[ei];
  const colors = [C.acc, C.pos, C.neg];
  const pts = React.useMemo(() => sep ? separableSet() : logisticSample(40, [0.5, 1.5], rng(2)), [sep]);
  const wstar = React.useMemo(() => separable1D(pts) ? null : logisticNewton(pts), [pts]);
  const emin = wstar ? logisticEin(wstar, pts) : null;
  const runs = React.useMemo(() => METHODS.map((m, k) => descend(pts, {
    method: m.key === "mini" ? "mini" : m.key,
    eta,
    epochs: EPOCHS,
    batch: BATCH,
    w0: START
  }, rng(seed * 31 + k))), [pts, eta, seed]);
  const cut = runs.map(r => upTo(r, upto));
  const shown = cut.map((r, k) => show[k] ? r : null);
  const e0 = logisticEin(START, pts);
  React.useEffect(() => {
    if (rc.current) new ContourPlot(rc.current, C).render({
      pts,
      runs: shown,
      wstar,
      colors
    });
    if (rt.current) new TracePlot(rt.current, C, Math.max(1.2, e0 * 1.05)).render({
      runs: shown,
      emin,
      colors
    });
  });
  const fmt = v => Number.isFinite(v) ? v.toFixed(3) : "diverged";
  const norm = w => Math.hypot(w[0], w[1]);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Batch, mini-batch and stochastic gradient descent on the logistic regression loss for one input and a bias: their paths over the loss contours, and the loss against epochs, with the learning rate on a slider."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Each method gets one epoch at \u03B7 = 0.5: forty gradient evaluations. Batch spends them on one exact step, mini-batch on five steps of eight examples, SGD on forty one-example steps. Starting from a loss of 1.48, which ends lower?",
    choices: [{
      text: "Batch, because its one step uses the exact gradient"
    }, {
      text: "SGD and mini-batch, because they take more steps",
      correct: true
    }, {
      text: "All about the same, because the work is the same"
    }],
    why: "The noisy methods, by a wide margin. Batch's single step only reaches 1.28. Mini-batch and SGD land between 0.5 and 0.85 depending on which examples they draw (press Redraw SGD samples to see the spread). Early in training a rough direction is good enough, and forty rough steps cover more ground than one careful one. Run all twelve epochs to see the other half: raise \u03B7 and SGD stalls above the minimum while batch settles on it.",
    onReveal: () => setUpto(1)
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "learning rate \u03B7"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: "0",
    max: ETAS.length - 1,
    step: "1",
    value: ei,
    onChange: e => setEi(+e.target.value),
    "aria-label": "Learning rate eta",
    style: {
      flex: "1 1 150px",
      minWidth: "130px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "4.5em"
    }
  }, "\u03B7 = ", eta), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(!sep && ei === 7), {
    onClick: () => {
      setSep(false);
      setEi(7);
    }
  }), "Overshoot (\u03B7 = 12)"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setSeed(s => s + 1)
  }), "Redraw SGD samples"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(sep), {
    onClick: () => setSep(s => !s)
  }), "Separable data"), upto > 0 && upto < EPOCHS ? /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setUpto(EPOCHS)
  }), "Run all ", EPOCHS, " epochs") : null), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "14px",
      flexWrap: "wrap"
    }
  }, METHODS.map((m, k) => /*#__PURE__*/React.createElement("label", {
    key: m.key,
    style: {
      ...labelStyle(C),
      display: "flex",
      alignItems: "center",
      gap: "6px",
      cursor: "pointer"
    }
  }, /*#__PURE__*/React.createElement("input", {
    type: "checkbox",
    checked: show[k],
    onChange: () => setShow(s => s.map((v, i) => i === k ? !v : v)),
    style: {
      accentColor: colors[k]
    }
  }), /*#__PURE__*/React.createElement("svg", {
    width: "26",
    height: "8",
    "aria-hidden": "true"
  }, /*#__PURE__*/React.createElement("line", {
    x1: "0",
    y1: "4",
    x2: "26",
    y2: "4",
    stroke: colors[k],
    strokeWidth: "2.5",
    strokeDasharray: m.dash ? m.dash.join(" ") : undefined
  })), m.label))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "12px",
      alignItems: "flex-start",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement("canvas", {
    ref: rc,
    style: {
      flex: `1 1 ${W}px`,
      minWidth: 0,
      maxWidth: W,
      aspectRatio: `${W} / ${H}`
    },
    "aria-label": `Contours of E_in over w0 and w1 with the three descent paths at eta ${eta}`
  }), /*#__PURE__*/React.createElement("canvas", {
    ref: rt,
    style: {
      flex: `1 1 ${W}px`,
      minWidth: 0,
      maxWidth: W,
      aspectRatio: `${W} / ${H}`
    },
    "aria-label": `E_in against epochs for the three methods at eta ${eta}`
  })), /*#__PURE__*/React.createElement("table", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      borderCollapse: "collapse",
      fontSize: "12px"
    },
    "aria-label": `State after ${upto} epochs`
  }, /*#__PURE__*/React.createElement("thead", null, /*#__PURE__*/React.createElement("tr", {
    style: {
      color: C.muted,
      textAlign: "right"
    }
  }, /*#__PURE__*/React.createElement("th", {
    style: {
      ...cellS,
      textAlign: "left",
      fontWeight: 400
    }
  }, upto, " ", upto === 1 ? "epoch" : "epochs"), /*#__PURE__*/React.createElement("th", {
    style: {
      ...cellS,
      fontWeight: 400
    }
  }, "E_in"), /*#__PURE__*/React.createElement("th", {
    style: {
      ...cellS,
      fontWeight: 400
    }
  }, "w0"), /*#__PURE__*/React.createElement("th", {
    style: {
      ...cellS,
      fontWeight: 400
    }
  }, "w1"), /*#__PURE__*/React.createElement("th", {
    style: {
      ...cellS,
      fontWeight: 400
    }
  }, "|w|"))), /*#__PURE__*/React.createElement("tbody", null, METHODS.map((m, k) => {
    const w = cut[k].w;
    return /*#__PURE__*/React.createElement("tr", {
      key: m.key,
      style: {
        textAlign: "right"
      }
    }, /*#__PURE__*/React.createElement("td", {
      style: {
        ...cellS,
        textAlign: "left",
        color: colors[k]
      }
    }, m.short), /*#__PURE__*/React.createElement("td", {
      style: cellS
    }, fmt(logisticEin(w, pts))), /*#__PURE__*/React.createElement("td", {
      style: cellS
    }, fmt(w[0])), /*#__PURE__*/React.createElement("td", {
      style: cellS
    }, fmt(w[1])), /*#__PURE__*/React.createElement("td", {
      style: cellS
    }, fmt(norm(w))));
  }), wstar && /*#__PURE__*/React.createElement("tr", {
    style: {
      textAlign: "right",
      color: C.muted
    }
  }, /*#__PURE__*/React.createElement("td", {
    style: {
      ...cellS,
      textAlign: "left"
    }
  }, "w*"), [emin, wstar[0], wstar[1], norm(wstar)].map((v, i) => /*#__PURE__*/React.createElement("td", {
    key: i,
    style: cellS
  }, v.toFixed(3)))))), !wstar && /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      fontSize: "12px"
    }
  }, "no minimizer: E_in only approaches 0 as |w| grows"), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, /*#__PURE__*/React.createElement("b", {
    style: {
      color: C.acc
    }
  }, "Blue"), " is batch, ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: C.pos
    }
  }, "green dashed"), " mini-batch,", " ", /*#__PURE__*/React.createElement("b", {
    style: {
      color: C.neg
    }
  }, "orange"), " SGD. One epoch is 1 batch step, 5 mini-batch steps or 40 SGD steps.", " ", wstar ? "Raise η until the blue path bounces across the valley. At any η, orange keeps wandering near w* instead of stopping on it." : "Separable data: no valley floor, every path heads toward larger |w|, and a larger η only gets there sooner."));
}