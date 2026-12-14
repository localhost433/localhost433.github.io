/* AUTO-GENERATED from prior-boundary.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { mixturePdf, priorBoundary, sigmoid } from "@course/logic";

/* The lecture's two-class figure, with the prior it leaves out (note 10).

   The lecture draws P(x | y = 0) and P(x | y = 1) and puts the boundary where they
   cross. The Bayes rule compares P(x | y) P(y), so that crossing is the boundary
   only at P(y = 1) = 1/2. The top panel draws the two weighted curves, with the
   area each class loses to the other shaded heavily: their sum is the error rate.
   The bottom panel is the posterior P(y = 1 | x), which crosses 1/2 exactly where
   the weighted curves cross.

   "The lecture's curves" are two-bump mixtures shaped like the hand drawing: one
   crossing at equal priors, three once class 1 is common enough for its small left
   bump to beat class 0 there. "Equal-width bells" are N(-1, 1) and N(1, 1), where
   the boundary is the single point (1/2) log(P(y=0) / P(y=1)) and the posterior is
   a logistic curve in x, the linear-classifier case from the note. */

const WMAX = 560,
  WMIN = 290,
  LO = -5,
  HI = 5;
const SHAPES = {
  drawn: {
    label: "the lecture's curves",
    p0: mixturePdf([[0.7, -2, 0.9], [0.3, 0.9, 0.55]]),
    p1: mixturePdf([[0.12, -0.9, 0.45], [0.88, 2.3, 0.85]]),
    ymax: 0.42
  },
  bells: {
    label: "equal-width bells",
    p0: mixturePdf([[1, -1, 1]]),
    p1: mixturePdf([[1, 1, 1]]),
    ymax: 0.4
  }
};
const PAD = {
  pad: 30,
  padRight: 14
};
class DensityPlot extends Plot {
  constructor(canvas, colors, width, top, ymax) {
    super(canvas, {
      width,
      height: Math.round(120 + width * 0.16) + top,
      ...PAD,
      padTop: top,
      xDomain: [LO, HI],
      yDomain: [0, ymax],
      colors
    });
  }

  // Area under f between a and b, in the given colour.
  fillUnder(f, a, b, color, alpha) {
    if (b <= a) return;
    const g = this.g;
    g.fillStyle = color;
    g.globalAlpha = alpha;
    g.beginPath();
    g.moveTo(this.x(a), this.y(0));
    const n = Math.max(2, Math.ceil((b - a) / (HI - LO) * 240));
    for (let i = 0; i <= n; i++) {
      const x = a + (b - a) * i / n;
      g.lineTo(this.x(x), this.y(f(x)));
    }
    g.lineTo(this.x(b), this.y(0));
    g.closePath();
    g.fill();
    g.globalAlpha = 1;
  }
  render({
    w0,
    w1,
    cuts,
    wins1,
    bare,
    legend
  }) {
    const C = this.C;
    this.axes({
      y: false
    });
    // Between consecutive cuts one class wins the whole interval. Under the winner's
    // curve the shading is light (labelled correctly); under the loser's it is heavy.
    const edges = [LO, ...cuts, HI];
    for (let k = 0; k + 1 < edges.length; k++) {
      const a = edges[k],
        b = edges[k + 1],
        one = wins1((a + b) / 2);
      this.fillUnder(w1, a, b, C.pos, one ? 0.12 : 0.55);
      this.fillUnder(w0, a, b, C.neg, one ? 0.55 : 0.12);
    }
    this.curve(w0, {
      color: C.neg,
      width: 2,
      samples: 400
    });
    this.curve(w1, {
      color: C.pos,
      width: 2,
      samples: 400
    });
    for (const x of bare) this.vline(x, {
      color: C.muted,
      width: 1.25,
      dash: [4, 4]
    });
    for (const x of cuts) this.vline(x, {
      color: C.fg,
      width: 1.5
    });
    for (let t = -4; t <= 4; t += 2) this.labelAt(String(t), t, 0, {
      dy: 14,
      align: "center",
      size: 10.5
    });
    this.legend(legend);
    return this;
  }

  // Swatches above the plot area, wrapping to a second row on a narrow canvas.
  static place(g, items, left, right) {
    g.font = "11px Georgia, serif";
    let x = left,
      row = 0;
    return items.map(it => {
      const sw = it.kind === "vline" ? 12 : 24;
      const w = sw + g.measureText(it.text).width;
      if (x > left && x + w > right) {
        x = left;
        row += 1;
      }
      const at = {
        ...it,
        x,
        row,
        sw
      };
      x += w + 16;
      return at;
    });
  }
  legend(placed) {
    const g = this.g;
    for (const it of placed) {
      const x = it.x,
        y = 12 + it.row * 17;
      g.strokeStyle = it.color;
      g.lineWidth = it.width || 2;
      g.setLineDash(it.dash || []);
      g.beginPath();
      if (it.kind === "vline") {
        g.moveTo(x + 5, y - 7);
        g.lineTo(x + 5, y + 7);
      } else {
        g.moveTo(x, y);
        g.lineTo(x + 18, y);
      }
      g.stroke();
      g.setLineDash([]);
      this.label(it.text, x + it.sw, y + 4, {
        color: it.color
      });
    }
  }
}
class PosteriorPlot extends Plot {
  constructor(canvas, colors, width) {
    super(canvas, {
      width,
      height: Math.round(78 + width * 0.08),
      ...PAD,
      padTop: 10,
      xDomain: [LO, HI],
      yDomain: [0, 1],
      colors
    });
  }

  // Tinted by the class each stretch of x is labelled, so the boundaries read as the
  // edges of the decision regions.
  render({
    post,
    cuts,
    wins1,
    bare
  }) {
    const C = this.C;
    const edges = [LO, ...cuts, HI];
    for (let k = 0; k + 1 < edges.length; k++) {
      const a = edges[k],
        b = edges[k + 1];
      this.band(a, b, {
        color: wins1((a + b) / 2) ? C.pos : C.neg,
        alpha: 0.09
      });
    }
    this.axes({
      y: false
    });
    const g = this.g;
    g.strokeStyle = C.muted;
    g.lineWidth = 1;
    g.setLineDash([2, 3]);
    g.beginPath();
    g.moveTo(this.left, this.y(0.5));
    g.lineTo(this.right, this.y(0.5));
    g.stroke();
    g.setLineDash([]);
    for (const x of bare) this.vline(x, {
      color: C.muted,
      width: 1.25,
      dash: [4, 4]
    });
    for (const x of cuts) this.vline(x, {
      color: C.fg,
      width: 1.5
    });
    this.curve(post, {
      color: C.acc,
      width: 2.25,
      samples: 500
    });
    for (const [v, s] of [[1, "1"], [0.5, "½"], [0, "0"]]) this.label(s, this.left - 6, this.y(v) + 4, {
      align: "right",
      size: 10.5
    });
    this.label("P(y = 1 | x)", this.left + 6, this.top + 11, {
      color: C.acc
    });
    this.label("x", this.right, this.bottom + 16, {
      align: "right"
    });
    for (let t = -4; t <= 4; t += 2) this.labelAt(String(t), t, 0, {
      dy: 14,
      align: "center",
      size: 10.5
    });
    return this;
  }
}
function useWidth(ref) {
  const [w, setW] = React.useState(WMAX);
  React.useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setW(Math.max(WMIN, Math.min(WMAX, Math.floor(el.clientWidth)))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return w;
}
const fx = v => (v < 0 ? "−" : "") + Math.abs(v).toFixed(2);
const pct = v => (100 * v).toFixed(1) + "%";
export default function App() {
  const C = useClassColors();
  const [shape, setShape] = React.useState("drawn");
  const [pi1, setPi1] = React.useState(0.5);
  const top = React.useRef(null),
    bot = React.useRef(null),
    wrap = React.useRef(null);
  const width = useWidth(wrap);
  const {
    p0,
    p1,
    ymax
  } = SHAPES[shape];
  const r = React.useMemo(() => priorBoundary(p0, p1, pi1, LO, HI), [shape, pi1]);
  const w0 = x => (1 - pi1) * p0(x),
    w1 = x => pi1 * p1(x);
  const wins1 = x => w1(x) > w0(x);
  // log-odds through sigmoid, so the curve stays finite far out in either tail
  const post = x => sigmoid(Math.log(w1(x) + 1e-300) - Math.log(w0(x) + 1e-300));
  const showBare = Math.abs(pi1 - 0.5) > 1e-9;
  React.useEffect(() => {
    const a = top.current,
      b = bot.current;
    if (!a || !b) return;
    const items = [{
      text: "P(x | y=0) P(y=0)",
      color: C.neg
    }, {
      text: "P(x | y=1) P(y=1)",
      color: C.pos
    }, {
      text: "boundary",
      color: C.fg,
      kind: "vline",
      width: 1.5
    }, ...(showBare ? [{
      text: "where the P(x | y) cross",
      color: C.muted,
      kind: "vline",
      dash: [4, 4],
      width: 1.25
    }] : [])];
    const placed = DensityPlot.place(a.getContext("2d"), items, PAD.pad, width - PAD.padRight);
    const rows = 1 + Math.max(...placed.map(p => p.row));
    const dp = new DensityPlot(a, C, width, 12 + rows * 17 + 8, ymax);
    a.style.height = `${dp.h}px`;
    dp.render({
      w0,
      w1,
      cuts: r.bayes,
      wins1,
      bare: showBare ? r.bare : [],
      legend: placed
    });
    const pp = new PosteriorPlot(b, C, width);
    b.style.height = `${pp.h}px`;
    pp.render({
      post,
      cuts: r.bayes,
      wins1,
      bare: showBare ? r.bare : []
    });
  });
  const cutText = r.bayes.length === 0 ? `no boundary: every x is labelled class ${wins1(0) ? 1 : 0}` : `boundary at x = ${r.bayes.map(fx).join(", ")}`;
  const row = {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Two class-conditional densities weighted by their priors, with the Bayes decision boundary where the weighted curves cross, the crossing of the unweighted densities for comparison, and the posterior probability of class 1 below."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Take the lecture's curves and make class 1 three times as common, P(y = 1) = 0.75. How many boundary points does the Bayes rule have?",
    choices: [{
      text: "One boundary point"
    }, {
      text: "Two boundary points"
    }, {
      text: "Three boundary points",
      correct: true
    }, {
      text: "No boundary point"
    }],
    why: "Three, at x = \u22121.28, \u22120.04 and 0.69. Class 1 wins between the first two, because its small left bump times 0.75 beats class 0's tail there, and wins again to the right of 0.69. The dashed line is the one crossing of the unweighted curves, at x = 1.22, and keeping it costs 17.8% error against 12.4% for the Bayes rule. The controls have moved to 3 : 1.",
    onReveal: () => {
      setShape("drawn");
      setPi1(0.75);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "4.2em"
    }
  }, "densities"), Object.entries(SHAPES).map(([k, s]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(shape === k), {
    onClick: () => setShape(k)
  }), s.label))), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "4.2em"
    }
  }, "P(y = 1)"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: "0.05",
    max: "0.95",
    step: "0.01",
    value: pi1,
    onChange: e => setPi1(+e.target.value),
    "aria-label": "Prior probability of class 1",
    style: {
      flex: "1 1 160px",
      minWidth: "120px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "2.6em"
    }
  }, pi1.toFixed(2)), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(pi1 === 0.5), {
    onClick: () => setPi1(0.5)
  }), "equal"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(pi1 === 0.75), {
    onClick: () => setPi1(0.75)
  }), "3 : 1 for class 1")), /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      width: "100%",
      maxWidth: WMAX,
      alignSelf: "center",
      display: "flex",
      flexDirection: "column",
      gap: "4px"
    }
  }, /*#__PURE__*/React.createElement("canvas", {
    ref: top,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": `Weighted class densities at P(y = 1) = ${pi1.toFixed(2)}; ${cutText}`
  }), /*#__PURE__*/React.createElement("canvas", {
    ref: bot,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": "Posterior probability of class 1 against x"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      display: "flex",
      flexWrap: "wrap",
      columnGap: "18px",
      rowGap: "2px"
    }
  }, /*#__PURE__*/React.createElement("span", null, cutText), /*#__PURE__*/React.createElement("span", null, "error ", pct(r.errBayes), showBare ? ` (${pct(r.errBare)} with the no-prior boundary)` : "")), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, "Heavy shading is probability mass labelled as the wrong class; the two heavy areas add up to the error. Below, the posterior crosses \xBD at the same points, and the tint is the class each stretch of x is labelled."));
}