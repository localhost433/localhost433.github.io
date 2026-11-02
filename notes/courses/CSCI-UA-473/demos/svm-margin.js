/* AUTO-GENERATED from svm-margin.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { svmFit, svmSummary, perceptronStep, rng, sampleGauss2 } from "@course/logic";

/* The soft-margin SVM of slides 18-19 on three small data sets (note 11).

   The solid line is w.x + b = 0, the dashed lines are w.x + b = +1 and -1, and the
   band between them is the margin, 1/|w| on each side. Ringed points are support
   vectors (alpha > 0). A point that pays slack gets a segment to its own class's
   margin line, the xi of slide 17's figure.

   The data are fixed so the note can quote what they do. "separable" reaches the
   hard margin (0.823) from about C = 0.8 on, with three support vectors; the
   perceptron's first separator has 0.619. "one outlier" adds a single positive point
   among the negatives and stays separable, so a large C (from about 32) tilts the
   whole boundary to fit it, margin 0.138, while C near 0.3 gives it up as a training
   error and keeps a margin of 1.07. "overlapping" is not separable at any C.

   It opens on a question the note has not answered above it: lower C from 1 to 0.01 on
   "separable" and count the support vectors (3 become 22 of 24; 22 of 25 and 28 of 30 on
   the other sets). Committing a guess or skipping moves the slider to C = 0.01. */

// Equal units on both axes, so the slack segments and margin offsets look perpendicular.
const DX = [-4, 4],
  DY = [-3, 3];
const WMAX = 470,
  WMIN = 300;
const SEP = [[-0.7, -0.7, -1], [-0.5, -0.4, -1], [-0.7, -0.9, -1], [-1.7, -1.4, -1], [-0.7, -0.4, -1], [-2.2, -1.7, -1], [-0.6, -1.1, -1], [-1.6, 0.3, -1], [-3.4, -1.4, -1], [-1.3, -1.3, -1], [-2.4, -0.2, -1], [-2.5, -1.6, -1], [1.9, 1.3, 1], [0.4, 1.4, 1], [1.2, 0.4, 1], [1.1, 1.3, 1], [1.6, 0.9, 1], [1.3, 0.7, 1], [2.3, 1.2, 1], [1.8, 0.5, 1], [2.8, 1.5, 1], [2.7, 0.5, 1], [1.1, 0.1, 1], [0.8, 1.5, 1]];
const PRESETS = {
  sep: {
    label: "separable",
    pts: SEP
  },
  outlier: {
    label: "one outlier",
    pts: [...SEP, [-1.4, 0.5, 1]]
  },
  overlap: {
    label: "overlapping",
    pts: null
  }
};

// Overlapping clouds, drawn once from a fixed seed (the note's numbers depend on it).
{
  const r1 = v => Math.round(v * 10) / 10,
    cov = [[0.8, 0.2], [0.2, 0.8]];
  const cloud = (seed, mean) => sampleGauss2(mean, cov, 15, rng(seed)).map(x => x.map(r1));
  PRESETS.overlap.pts = [...cloud(22, [-1.0, -0.6]).map(([a, b]) => [a, b, -1]), ...cloud(122, [1.0, 0.6]).map(([a, b]) => [a, b, 1])];
}

// The perceptron from w = 0, always taking the first misclassified point. null if it
// has not stopped after many updates, which on these sizes means "not separable".
function runPLA(pts) {
  const P = pts.map(p => ({
    a: p.x[0],
    b: p.x[1],
    y: p.y
  }));
  let w = [0, 0, 0];
  for (let k = 0; k < 20000; k++) {
    const r = perceptronStep(P, w, () => 0);
    if (!r) return {
      w: [w[1], w[2]],
      b: w[0],
      updates: k
    };
    w = r.w;
  }
  return null;
}
class SvmPlot extends Plot {
  constructor(canvas, colors, width) {
    const inner = width - 40;
    super(canvas, {
      width,
      height: Math.round(inner * (DY[1] - DY[0]) / (DX[1] - DX[0])) + 40,
      pad: 30,
      padTop: 10,
      padRight: 10,
      xDomain: DX,
      yDomain: DY,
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

  // The line w.x + b = level, clipped to the panel.
  line(w, b, level, {
    color,
    width,
    dash
  }) {
    const ends = [],
      e = 1e-9;
    if (Math.abs(w[1]) > 1e-12) for (const x of DX) ends.push([x, (level - b - w[0] * x) / w[1]]);
    if (Math.abs(w[0]) > 1e-12) for (const y of DY) ends.push([(level - b - w[1] * y) / w[0], y]);
    const inside = ends.filter(([x, y]) => x >= DX[0] - e && x <= DX[1] + e && y >= DY[0] - e && y <= DY[1] + e);
    if (inside.length < 2) return;
    const [p, q] = inside.reduce((best, a) => {
      for (const c of inside) {
        const d = Math.hypot(a[0] - c[0], a[1] - c[1]);
        if (d > best.d) best = {
          d,
          pair: [a, c]
        };
      }
      return best;
    }, {
      d: -1,
      pair: null
    }).pair;
    this.clip(g => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.setLineDash(dash || []);
      g.beginPath();
      g.moveTo(this.x(p[0]), this.y(p[1]));
      g.lineTo(this.x(q[0]), this.y(q[1]));
      g.stroke();
    });
  }
  regions(w, b) {
    const C = this.C,
      cs = 5;
    this.clip(g => {
      g.globalAlpha = 0.11;
      for (let py = this.top; py < this.bottom; py += cs) {
        for (let px = this.left; px < this.right; px += cs) {
          const a = DX[0] + (px + cs / 2 - this.left) / (this.right - this.left) * (DX[1] - DX[0]);
          const c = DY[1] - (py + cs / 2 - this.top) / (this.bottom - this.top) * (DY[1] - DY[0]);
          g.fillStyle = w[0] * a + w[1] * c + b > 0 ? C.pos : C.neg;
          g.fillRect(px, py, cs, cs);
        }
      }
      g.globalAlpha = 1;
    });
  }

  // Slack: from each point that pays it to its own class's margin line, w.x + b = y.
  slack(pts, w, b, rows) {
    const ww = w[0] * w[0] + w[1] * w[1];
    this.clip(g => {
      g.strokeStyle = this.C.acc;
      g.lineWidth = 1.5;
      g.setLineDash([]);
      pts.forEach((p, i) => {
        if (rows[i].xi < 1e-6) return;
        const t = (p.y - (w[0] * p.x[0] + w[1] * p.x[1] + b)) / ww;
        g.beginPath();
        g.moveTo(this.x(p.x[0]), this.y(p.x[1]));
        g.lineTo(this.x(p.x[0] + t * w[0]), this.y(p.x[1] + t * w[1]));
        g.stroke();
      });
    });
  }
  points(pts, rows) {
    const g = this.g,
      C = this.C;
    pts.forEach((p, i) => {
      const px = this.x(p.x[0]),
        py = this.y(p.x[1]);
      if (rows[i].sv) {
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
    rows,
    pla
  }) {
    const C = this.C,
      {
        w,
        b
      } = fit;
    this.regions(w, b);
    this.axes();
    this.line(w, b, 1, {
      color: C.pos,
      width: 1.5,
      dash: [5, 4]
    });
    this.line(w, b, -1, {
      color: C.neg,
      width: 1.5,
      dash: [5, 4]
    });
    if (pla) this.line(pla.w, pla.b, 0, {
      color: C.muted,
      width: 2,
      dash: [2, 3]
    });
    this.line(w, b, 0, {
      color: C.fg,
      width: 2
    });
    this.slack(pts, w, b, rows);
    this.points(pts, rows);
    for (const t of [-4, -2, 0, 2, 4]) this.labelAt(String(t), t, DY[0], {
      dy: 14,
      align: "center",
      size: 10.5
    });
    for (const t of [-2, 0, 2]) this.label(String(t), this.left - 6, this.y(t) + 4, {
      align: "right",
      size: 10.5
    });
    this.label("x1", this.right - 5, this.bottom - 6, {
      align: "right",
      color: C.fg
    });
    this.label("x2", this.left + 5, this.top + 13, {
      color: C.fg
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
const fmtC = c => c >= 10 ? c.toFixed(0) : c >= 1 ? c.toFixed(1) : c.toPrecision(2);
export default function App() {
  const C = useClassColors();
  const [preset, setPreset] = React.useState("sep");
  const [logC, setLogC] = React.useState(0);
  const [showPLA, setShowPLA] = React.useState(false);
  // the caption's last sentence answers the Predict, so it waits for the guess
  const [answered, setAnswered] = React.useState(false);
  const ref = React.useRef(null),
    wrap = React.useRef(null);
  const width = useWidth(wrap);
  const Cval = Math.pow(10, logC);
  const pts = React.useMemo(() => PRESETS[preset].pts.map(([a, b, y]) => ({
    x: [a, b],
    y
  })), [preset]);
  const pla = React.useMemo(() => runPLA(pts), [pts]);
  const sim = React.useMemo(() => {
    const fit = svmFit(pts, Cval);
    return {
      fit,
      sum: svmSummary(pts, fit, Cval)
    };
  }, [pts, Cval]);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const plot = new SvmPlot(cv, C, width);
    cv.style.height = `${plot.h}px`;
    plot.render({
      pts,
      fit: sim.fit,
      rows: sim.sum.rows,
      pla: showPLA ? pla : null
    });
  });
  const s = sim.sum;
  const plaMargin = pla ? Math.min(...pts.map(p => p.y * (pla.w[0] * p.x[0] + pla.w[1] * p.x[1] + pla.b))) / Math.hypot(pla.w[0], pla.w[1]) : null;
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
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "A soft-margin support vector machine on two features: the separating line, the two margin lines, the support vectors and each point's slack, with the trade-off constant C on a slider."), /*#__PURE__*/React.createElement(Predict, {
    stem: "On the separable data, C drops from 1 to 0.01 and the 24 points stay where they are. At C = 1 three points are support vectors. How many are there at C = 0.01?",
    choices: [{
      text: "12"
    }, {
      text: "22",
      correct: true
    }, {
      text: "3"
    }],
    why: "22 of the 24. At C = 0.01 the margin has grown from 0.823 to 2.778, so 22 of the points lie inside the band or on its edge, and each of those has \u03B1 > 0. The other two data sets do the same: 22 of 25 on the one-outlier set and 28 of 30 on the overlapping one. The slider has moved to C = 0.01 so the ringed points can be counted.",
    onReveal: () => {
      setPreset("sep");
      setLogC(-2);
      setAnswered(true);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "2.2em"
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
      minWidth: "2.2em"
    }
  }, "C"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: "-2",
    max: "2",
    step: "0.1",
    value: logC,
    onChange: e => setLogC(+e.target.value),
    "aria-label": "The constant C, on a log scale from 0.01 to 100",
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
  }, fmtC(Cval)), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(showPLA && !!pla, !pla), {
    onClick: () => setShowPLA(v => !v)
  }), "perceptron")), /*#__PURE__*/React.createElement("div", {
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
    "aria-label": `Soft-margin SVM on the ${PRESETS[preset].label} data at C = ${fmtC(Cval)}: margin ${s.margin.toFixed(2)}, ${s.nsv} support vectors, ${s.errors} training errors`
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
  }, "\u25A0"), " y = +1"), /*#__PURE__*/React.createElement("span", null, swatch(C.fg), "w\xB7x + b = 0"), /*#__PURE__*/React.createElement("span", null, swatch(C.neg, "dashed"), "w\xB7x + b = \u22121"), /*#__PURE__*/React.createElement("span", null, swatch(C.pos, "dashed"), "w\xB7x + b = +1"), s.slack > 1e-6 && /*#__PURE__*/React.createElement("span", null, swatch(C.acc), "slack \u03BE"), showPLA && pla && /*#__PURE__*/React.createElement("span", null, swatch(C.muted, "dotted"), "perceptron")), /*#__PURE__*/React.createElement("div", {
    style: readRow
  }, /*#__PURE__*/React.createElement("span", null, "margin 1/\u2016w\u2016 = ", s.margin.toFixed(3)), /*#__PURE__*/React.createElement("span", null, "support vectors ", s.nsv, " of ", pts.length), /*#__PURE__*/React.createElement("span", null, "\u03A3\u03BE = ", s.slack.toFixed(2)), /*#__PURE__*/React.createElement("span", null, "training errors ", s.errors)), showPLA && /*#__PURE__*/React.createElement("div", {
    style: readRow
  }, pla ? [/*#__PURE__*/React.createElement("span", {
    key: "a"
  }, "perceptron stopped after ", pla.updates, " updates"), /*#__PURE__*/React.createElement("span", {
    key: "b"
  }, "closest point ", plaMargin.toFixed(3), " from its line")] : /*#__PURE__*/React.createElement("span", null, "perceptron: never stops on this data")), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, "Ringed points are the support vectors, the only points with \u03B1 > 0. Move any other point anywhere on its own side of the band and the line does not change.", answered ? " Small C buys a wide band with many violations, large C pays almost any width to remove them." : null));
}