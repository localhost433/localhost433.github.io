/* AUTO-GENERATED from kernel-svm.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { svmFitKernel, svmDecision, kernels, kernelData, rng, zeroContour, chainSegments } from "@course/logic";

/* The kernel SVM of note 12: the soft-margin dual of note 11 with x_i . x_j replaced by
   K(x_i, x_j), on three 2D data sets that no line separates.

   The solid curve is g(x) = 0 and the dashed curves are g(x) = +1 and -1, where
   g(x) = sum_i a_i y_i K(x_i, x) + b. Ringed points are the support vectors. The test
   error is measured on 1,000 fresh points from the same distribution, so the Gaussian
   width's over- and underfitting shows up in the readout and not only in the picture.

   Training sets are fixed (seed 7, 80 points), so the note can quote what they do.
   On rings at C = 1: linear 35.4% test error, degree-2 polynomial 0.6%, Gaussian
   sigma = 1 0.5%, sigma = 0.1 15.8% with 72 of 80 points as support vectors, sigma = 5
   34.1%. On moons, degree 2 stays at 12.6% and degree 3 reaches 1.7%. */

const DOM = [-3.2, 3.2];
const WMAX = 440,
  WMIN = 280,
  N = 80,
  NTEST = 1000;
const DATA = {
  rings: "rings",
  xor: "XOR",
  moons: "moons"
};
const KERNELS = {
  linear: "linear",
  poly2: "polynomial, d = 2",
  poly3: "polynomial, d = 3",
  gauss: "Gaussian"
};
function makeKernel(name, sigma) {
  if (name === "linear") return kernels.linear();
  if (name === "poly2") return kernels.poly(2);
  if (name === "poly3") return kernels.poly(3);
  return kernels.gauss(sigma);
}
class KernelPlot extends Plot {
  constructor(canvas, colors, width) {
    super(canvas, {
      width,
      height: width,
      pad: 30,
      padTop: 10,
      padRight: 10,
      xDomain: DOM,
      yDomain: DOM,
      colors
    });
  }
  clip(fn) {
    const g = this.g;
    g.save();
    g.beginPath();
    g.rect(this.left, this.top, this.right - this.left, this.bottom - this.top);
    g.clip();
    fn(g);
    g.restore();
  }
  regions(score) {
    const C = this.C,
      cs = 5;
    this.clip(g => {
      g.globalAlpha = 0.11;
      for (let py = this.top; py < this.bottom; py += cs) {
        for (let px = this.left; px < this.right; px += cs) {
          const a = DOM[0] + (px + cs / 2 - this.left) / (this.right - this.left) * (DOM[1] - DOM[0]);
          const c = DOM[1] - (py + cs / 2 - this.top) / (this.bottom - this.top) * (DOM[1] - DOM[0]);
          g.fillStyle = score([a, c]) > 0 ? C.pos : C.neg;
          g.fillRect(px, py, cs, cs);
        }
      }
      g.globalAlpha = 1;
    });
  }
  contour(lines, {
    color,
    width,
    dash
  }) {
    this.clip(g => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.setLineDash(dash || []);
      g.lineJoin = "round";
      for (const line of lines) {
        g.beginPath();
        line.forEach(([a, b], k) => k ? g.lineTo(this.x(a), this.y(b)) : g.moveTo(this.x(a), this.y(b)));
        g.stroke();
      }
      g.setLineDash([]);
    });
  }
  points(pts, alpha) {
    const g = this.g,
      C = this.C;
    pts.forEach((p, i) => {
      const px = this.x(p.x[0]),
        py = this.y(p.x[1]);
      if (px < this.left || px > this.right || py < this.top || py > this.bottom) return;
      if (alpha[i] > 1e-9) {
        g.strokeStyle = C.fg;
        g.lineWidth = 1.25;
        g.setLineDash([2, 2]);
        g.beginPath();
        g.arc(px, py, 7.5, 0, 2 * Math.PI);
        g.stroke();
        g.setLineDash([]);
      }
      g.fillStyle = p.y > 0 ? C.pos : C.neg;
      g.strokeStyle = C.bg;
      g.lineWidth = 1.25;
      g.beginPath();
      if (p.y > 0) g.rect(px - 3.2, py - 3.2, 6.4, 6.4);else g.arc(px, py, 3.5, 0, 2 * Math.PI);
      g.fill();
      g.stroke();
    });
  }
  render({
    pts,
    fit,
    score,
    lines
  }) {
    const C = this.C;
    this.regions(score);
    this.axes();
    this.contour(lines.minus, {
      color: C.neg,
      width: 1.5,
      dash: [5, 4]
    });
    this.contour(lines.plus, {
      color: C.pos,
      width: 1.5,
      dash: [5, 4]
    });
    this.contour(lines.zero, {
      color: C.fg,
      width: 2
    });
    this.points(pts, fit.alpha);
    for (const t of [-3, -2, -1, 0, 1, 2, 3]) this.labelAt(String(t), t, DOM[0], {
      dy: 14,
      align: "center",
      size: 10.5
    });
    for (const t of [-2, 0, 2]) this.label(String(t), this.left - 6, this.y(t) + 4, {
      align: "right",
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
const fmt = v => v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toPrecision(2);
const pct = v => (100 * v).toFixed(1) + "%";
export default function App() {
  const C = useClassColors();
  const [data, setData] = React.useState("rings");
  const [kname, setKname] = React.useState("gauss");
  const [logS, setLogS] = React.useState(0);
  const [logC, setLogC] = React.useState(0);
  // the caption's last two sentences answer the Predict, so they wait for the guess
  const [answered, setAnswered] = React.useState(false);
  const ref = React.useRef(null),
    wrap = React.useRef(null);
  const width = useWidth(wrap);
  const sigma = Math.pow(10, logS),
    Cval = Math.pow(10, logC);
  const sets = React.useMemo(() => ({
    train: kernelData(data, N, rng(7)),
    test: kernelData(data, NTEST, rng(1007))
  }), [data]);
  const sim = React.useMemo(() => {
    const k = makeKernel(kname, sigma),
      fit = svmFitKernel(sets.train, Cval, k),
      g = svmDecision(fit, sets.train, k);
    const err = pts => pts.filter(p => p.y * g(p.x) <= 0).length / pts.length;
    const grid = level => chainSegments(zeroContour((a, b) => g([a, b]) - level, DOM, DOM, 90));
    return {
      fit,
      score: g,
      lines: {
        zero: grid(0),
        plus: grid(1),
        minus: grid(-1)
      },
      train: err(sets.train),
      test: err(sets.test),
      nsv: fit.alpha.filter(a => a > 1e-9).length
    };
  }, [sets, kname, sigma, Cval]);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const plot = new KernelPlot(cv, C, width);
    cv.style.height = `${plot.h}px`;
    plot.render({
      pts: sets.train,
      ...sim
    });
  });
  const row = {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap"
  };
  const readRow = {
    ...readoutStyle(C),
    margin: 0,
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "center",
    columnGap: "14px",
    rowGap: "2px",
    whiteSpace: "nowrap"
  };
  const swatch = (color, dash) => /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      display: "inline-block",
      width: "18px",
      borderTop: `2px ${dash || "solid"} ${color}`,
      verticalAlign: "middle",
      marginRight: "5px"
    }
  });
  const slider = (label, value, set, min, max, aria, shown) => /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "2.6em"
    }
  }, label), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: min,
    max: max,
    step: "0.1",
    value: value,
    onChange: e => set(+e.target.value),
    "aria-label": aria,
    style: {
      flex: "1 1 140px",
      minWidth: "110px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "3em"
    }
  }, shown));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "A kernel support vector machine on two features: the curved decision boundary and margin curves for a chosen kernel, the support vectors, and training and test error, with the kernel, the Gaussian width and C as controls."), /*#__PURE__*/React.createElement(Predict, {
    stem: "The figure opens on the rings data with a Gaussian kernel at \u03C3 = 1 and C = 1: 1.3% training error, 0.5% test error. Keep C and slide \u03C3 down to 0.1. What happens to the two errors?",
    choices: [{
      text: "Both fall, since a narrower kernel fits the data more closely"
    }, {
      text: "Training falls to 0 but test rises, since each point gets its own bump",
      correct: true
    }, {
      text: "Both stay about where they were, since σ only rescales distances"
    }, {
      text: "Both rise, since the boundary stops being smooth"
    }],
    why: "Training error reaches 0% while test error climbs from 0.5% to 15.8%, and 72 of the 80 points become support vectors. The same slide on XOR takes test error from 3.3% to 22.6%, and on moons from 3.1% to 16.0%. At the slider's lower end, \u03C3 = 0.05, rings test error is 26.9%. The training sets are fixed (seed 7, 80 points), so these numbers do not change between page loads.",
    onReveal: () => {
      setData("rings");
      setKname("gauss");
      setLogS(-1);
      setLogC(0);
      setAnswered(true);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "2.6em"
    }
  }, "data"), Object.entries(DATA).map(([k, l]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(data === k), {
    onClick: () => setData(k)
  }), l))), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "2.6em"
    }
  }, "kernel"), Object.entries(KERNELS).map(([k, l]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(kname === k), {
    onClick: () => setKname(k)
  }), l))), kname === "gauss" && slider("σ", logS, setLogS, -1.3, 0.7, "Gaussian width sigma, on a log scale from 0.05 to 5", fmt(sigma)), slider("C", logC, setLogC, -1, 2, "The constant C, on a log scale from 0.1 to 100", fmt(Cval)), /*#__PURE__*/React.createElement("div", {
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
    "aria-label": `Kernel SVM, ${KERNELS[kname]} kernel on the ${DATA[data]} data: training error ${pct(sim.train)}, test error ${pct(sim.test)}, ${sim.nsv} support vectors`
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
  }, "\u25CF"), " y = \u22121"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.pos
    }
  }, "\u25A0"), " y = +1"), /*#__PURE__*/React.createElement("span", null, swatch(C.fg), "g(x) = 0"), /*#__PURE__*/React.createElement("span", null, swatch(C.neg, "dashed"), "g(x) = \u22121"), /*#__PURE__*/React.createElement("span", null, swatch(C.pos, "dashed"), "g(x) = +1")), /*#__PURE__*/React.createElement("div", {
    style: readRow
  }, /*#__PURE__*/React.createElement("span", null, "training error ", pct(sim.train)), /*#__PURE__*/React.createElement("span", null, "test error ", pct(sim.test)), /*#__PURE__*/React.createElement("span", null, "support vectors ", sim.nsv, " of ", N)), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, "Ringed points are the support vectors. The test error is on 1,000 fresh points from the same distribution.", answered ? " Shrink σ and the boundary wraps each training point: training error goes to zero while test error climbs. Widen it and the Gaussian kernel behaves almost like a linear one." : null));
}