/* AUTO-GENERATED from naive-bayes-2d.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, sampleGauss2, gauss2Pdf, gaussNBFit, gaussNBLogOdds, zeroContour, chainSegments, ruleError } from "@course/logic";

/* Gaussian naive Bayes on two features: the lecture's figure, live (note 10).

   Each class's points are drawn from a 2D Gaussian. Naive Bayes fits, per class, one
   1D Gaussian to x1 and another to x2 (the strips above and to the right: the lecture's
   "estimation of first / second dimension"), and its model of the class is their
   product, an axis-aligned bell (the ellipses at 1 and 2 standard deviations). The
   shaded regions and solid line are its decisions; the dashed line is the best
   possible boundary, from the true 2D densities.

   The presets are chosen so the naive assumption is exactly true, mildly false and
   fatally false. In the last, both classes have the same marginals and differ only
   in the sign of their correlation, so every per-feature fit is the same for both
   classes and naive Bayes is a coin flip, while the true boundary gets 79.5%. */

const DOM = [-4, 4],
  BOX = [-7, 7];
const WMAX = 470,
  WMIN = 300,
  STRIP = 58;
const PRESETS = {
  indep: {
    label: "independent features",
    m: [[-1.2, -0.8], [1.2, 0.9]],
    c: [[[0.64, 0], [0, 1]], [[1, 0], [0, 0.49]]]
  },
  corr: {
    label: "correlated features",
    m: [[-0.9, 0.3], [0.9, -0.3]],
    c: [[[1.2, 0.95], [0.95, 1.2]], [[1.2, 0.95], [0.95, 1.2]]]
  },
  tilt: {
    label: "opposite tilts",
    m: [[0, 0], [0, 0]],
    c: [[[1, 0.8], [0.8, 1]], [[1, -0.8], [-0.8, 1]]]
  }
};
const npdf = (x, m, v) => Math.exp(-((x - m) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v);
class NBPlot extends Plot {
  constructor(canvas, colors, width) {
    super(canvas, {
      width,
      height: width,
      pad: 30,
      padTop: STRIP + 8,
      padRight: STRIP + 8,
      xDomain: DOM,
      yDomain: DOM,
      colors
    });
  }
  regions(score) {
    const g = this.g,
      C = this.C,
      cs = 5;
    g.globalAlpha = 0.13;
    for (let py = this.top; py < this.bottom; py += cs) {
      for (let px = this.left; px < this.right; px += cs) {
        const a = this.ix(px + cs / 2),
          b = this.iy(py + cs / 2);
        g.fillStyle = score(a, b) > 0 ? C.pos : C.neg;
        g.fillRect(px, py, Math.min(cs, this.right - px), Math.min(cs, this.bottom - py));
      }
    }
    g.globalAlpha = 1;
  }
  ix(px) {
    return DOM[0] + (px - this.left) / (this.right - this.left) * (DOM[1] - DOM[0]);
  }
  iy(py) {
    return DOM[0] + (this.bottom - py) / (this.bottom - this.top) * (DOM[1] - DOM[0]);
  }
  contour(lines, {
    color,
    width,
    dash
  }) {
    const g = this.g;
    g.save();
    g.beginPath();
    g.rect(this.left, this.top, this.right - this.left, this.bottom - this.top);
    g.clip();
    g.strokeStyle = color;
    g.lineWidth = width;
    g.setLineDash(dash || []);
    g.lineJoin = "round";
    for (const line of lines) {
      g.beginPath();
      line.forEach(([a, b], k) => k ? g.lineTo(this.x(a), this.y(b)) : g.moveTo(this.x(a), this.y(b)));
      g.stroke();
    }
    g.restore();
  }
  ellipses(mu, v, color) {
    const g = this.g,
      sx = (this.right - this.left) / (DOM[1] - DOM[0]),
      sy = (this.bottom - this.top) / (DOM[1] - DOM[0]);
    g.save();
    g.beginPath();
    g.rect(this.left, this.top, this.right - this.left, this.bottom - this.top);
    g.clip();
    g.strokeStyle = color;
    g.lineWidth = 1.5;
    for (const [k, dash] of [[1, []], [2, [4, 3]]]) {
      g.setLineDash(dash);
      g.beginPath();
      g.ellipse(this.x(mu[0]), this.y(mu[1]), k * Math.sqrt(v[0]) * sx, k * Math.sqrt(v[1]) * sy, 0, 0, 2 * Math.PI);
      g.stroke();
    }
    g.restore();
  }
  points(pts) {
    const g = this.g,
      C = this.C;
    for (const p of pts) {
      const px = this.x(p.x[0]),
        py = this.y(p.x[1]);
      if (px < this.left || px > this.right || py < this.top || py > this.bottom) continue;
      g.fillStyle = p.y ? C.pos : C.neg;
      g.strokeStyle = C.bg;
      g.lineWidth = 1.25;
      g.beginPath();
      if (p.y) g.rect(px - 3, py - 3, 6, 6);else g.arc(px, py, 3.3, 0, 2 * Math.PI);
      g.fill();
      g.stroke();
    }
  }

  /* The per-feature fits. Top strip: P(x1 | y) against x1, sharing the main panel's x
     scale. Right strip: P(x2 | y) against x2, on its side, sharing the y scale. A rug
     of the training points sits on each strip's baseline. */
  marginals(m, pts) {
    const g = this.g,
      C = this.C,
      cols = [C.neg, C.pos];
    const peak = Math.max(...[0, 1].flatMap(c => [0, 1].map(i => npdf(0, 0, m.v[c][i]))));
    const t0 = 6,
      t1 = this.top - 10,
      r0 = this.right + 10,
      r1 = this.w - 6;
    const n = 160;
    for (const c of [0, 1]) {
      g.strokeStyle = cols[c];
      g.fillStyle = cols[c];
      g.lineWidth = 1.75;
      // top: x1
      g.beginPath();
      g.moveTo(this.left, t1);
      for (let k = 0; k <= n; k++) {
        const x = DOM[0] + (DOM[1] - DOM[0]) * k / n;
        g.lineTo(this.x(x), t1 - npdf(x, m.mu[c][0], m.v[c][0]) / peak * (t1 - t0));
      }
      g.lineTo(this.right, t1);
      g.globalAlpha = 0.12;
      g.fill();
      g.globalAlpha = 1;
      g.stroke();
      // right: x2
      g.beginPath();
      g.moveTo(r0, this.bottom);
      for (let k = 0; k <= n; k++) {
        const y = DOM[0] + (DOM[1] - DOM[0]) * k / n;
        g.lineTo(r0 + npdf(y, m.mu[c][1], m.v[c][1]) / peak * (r1 - r0), this.y(y));
      }
      g.lineTo(r0, this.top);
      g.globalAlpha = 0.12;
      g.fill();
      g.globalAlpha = 1;
      g.stroke();
    }
    g.lineWidth = 1;
    g.globalAlpha = 0.7;
    for (const p of pts) {
      g.strokeStyle = cols[p.y];
      const px = this.x(p.x[0]),
        py = this.y(p.x[1]);
      if (px >= this.left && px <= this.right) {
        g.beginPath();
        g.moveTo(px, t1);
        g.lineTo(px, t1 + 5);
        g.stroke();
      }
      if (py >= this.top && py <= this.bottom) {
        g.beginPath();
        g.moveTo(r0, py);
        g.lineTo(r0 - 5, py);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
    g.strokeStyle = C.border;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(this.left, t1 + 0.5);
    g.lineTo(this.right, t1 + 0.5);
    g.moveTo(r0 - 0.5, this.top);
    g.lineTo(r0 - 0.5, this.bottom);
    g.stroke();
    this.label("P(x1 | y)", this.left + 2, t0 + 9);
    g.save();
    g.translate(r1 - 2, this.bottom - 2);
    g.rotate(-Math.PI / 2);
    this.label("P(x2 | y)", 0, 0);
    g.restore();
  }
  render({
    m,
    pts,
    nbLines,
    bestLines,
    score
  }) {
    const C = this.C;
    this.regions(score);
    this.axes();
    for (const c of [0, 1]) this.ellipses(m.mu[c], m.v[c], c ? C.pos : C.neg);
    if (bestLines) this.contour(bestLines, {
      color: C.fg,
      width: 1.5,
      dash: [6, 4]
    });
    this.contour(nbLines, {
      color: C.fg,
      width: 2
    });
    this.points(pts);
    this.marginals(m, pts);
    for (const t of [-4, -2, 0, 2, 4]) {
      this.labelAt(String(t), t, DOM[0], {
        dy: 14,
        align: "center",
        size: 10.5
      });
      this.label(String(t), this.left - 6, this.y(t) + 4, {
        align: "right",
        size: 10.5
      });
    }
    this.label("x1", this.right - 5, this.bottom - 6, {
      align: "right",
      color: this.C.fg
    });
    this.label("x2", this.left + 5, this.top + 13, {
      color: this.C.fg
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
const pct = v => (100 * v).toFixed(1) + "%";
export default function App() {
  const C = useClassColors();
  const [preset, setPreset] = React.useState("corr");
  const [n, setN] = React.useState(60);
  const [seed, setSeed] = React.useState(3);
  const [best, setBest] = React.useState(true);
  const ref = React.useRef(null),
    wrap = React.useRef(null);
  const width = useWidth(wrap);
  const s = PRESETS[preset];
  const sim = React.useMemo(() => {
    const r = rng(seed * 7919 + 1);
    const pts = [0, 1].flatMap(y => sampleGauss2(s.m[y], s.c[y], n, r).map(x => ({
      x,
      y
    })));
    const m = gaussNBFit(pts);
    const p0 = gauss2Pdf(s.m[0], s.c[0]),
      p1 = gauss2Pdf(s.m[1], s.c[1]);
    const score = (a, b) => gaussNBLogOdds(m, a, b);
    const trueScore = (a, b) => Math.log(p1(a, b) + 1e-300) - Math.log(p0(a, b) + 1e-300);
    return {
      pts,
      m,
      score,
      nbLines: chainSegments(zeroContour(score, DOM, DOM, 100)),
      bestLines: chainSegments(zeroContour(trueScore, DOM, DOM, 100)),
      errNB: ruleError(score, p0, p1, 0.5, BOX, BOX),
      errBest: ruleError(trueScore, p0, p1, 0.5, BOX, BOX)
    };
  }, [preset, n, seed]);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const plot = new NBPlot(cv, C, width);
    cv.style.height = `${plot.h}px`;
    plot.render({
      ...sim,
      bestLines: best ? sim.bestLines : null
    });
  });
  const row = {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap"
  };
  const swatch = (color, dash) => /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      display: "inline-block",
      width: "18px",
      borderTop: `${dash ? "1.5px dashed" : "2px solid"} ${color}`,
      verticalAlign: "middle",
      marginRight: "5px"
    }
  });
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Gaussian naive Bayes on two features: the per-feature fits for each class, the axis-aligned class models they multiply into, the decision regions and boundary, and the best possible boundary from the true densities."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Three data sets, each with 60 points per class. Which one leaves naive Bayes furthest above the best possible error?",
    choices: [{
      text: "Independent features"
    }, {
      text: "Correlated features"
    }, {
      text: "Opposite tilts",
      correct: true
    }],
    why: "Opposite tilts: 47.6% against 20.5% on the default sample, a gap of 27 points. Correlated features give 15.4% against 4.3%, and independent features 5.2% against 4.9%. Both classes have almost the same per-feature fits in the tilted set, so the product model can barely tell them apart. Across 40 new samples at 60 points per class the tilted gap stayed between 23 and 32 points, and the correlated gap between 1 and 13.",
    onReveal: () => setPreset("tilt")
  }), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "3.6em"
    }
  }, "data"), Object.entries(PRESETS).map(([k, p]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(preset === k), {
    onClick: () => setPreset(k)
  }), p.label))), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "3.6em"
    }
  }, "per class"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: "5",
    max: "200",
    step: "5",
    value: n,
    onChange: e => setN(+e.target.value),
    "aria-label": "Training points per class",
    style: {
      flex: "1 1 140px",
      minWidth: "110px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "2.2em"
    }
  }, n), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setSeed(v => v + 1)
  }), "new sample"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(best), {
    onClick: () => setBest(v => !v)
  }), "best boundary")), /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      width: "100%",
      maxWidth: WMAX,
      alignSelf: "center"
    }
  }, /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": `Naive Bayes fit to ${n} points per class, ${PRESETS[preset].label}; error ${pct(sim.errNB)} against a best possible ${pct(sim.errBest)}`
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      ...labelStyle(C),
      display: "flex",
      flexWrap: "wrap",
      gap: "4px 16px",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.neg
    }
  }, "\u25CF"), " class 0"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.pos
    }
  }, "\u25A0"), " class 1"), /*#__PURE__*/React.createElement("span", null, swatch(C.fg), "naive Bayes boundary"), best && /*#__PURE__*/React.createElement("span", null, swatch(C.fg, true), "best boundary")), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, "naive Bayes error ", pct(sim.errNB), ", best possible ", pct(sim.errBest)), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, "The strips are the per-feature fits, one 1D Gaussian per class and feature. Their product is each class's model, the axis-aligned ellipses at one and two standard deviations, and the shading is the class naive Bayes picks. Errors are on the true distribution, not the sample."));
}