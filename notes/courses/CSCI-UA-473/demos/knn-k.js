/* AUTO-GENERATED from knn-k.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, wavyTruth, noisySample, knnOrders, knnErrCurve, kNearest, voronoiCells } from "@course/logic";

/* k nearest neighbours on two classes split by a wavy curve, with one label in ten flipped
   (note 16).

   The shading is the class the classifier would give a new point there; the dashed curve is
   the rule the labels came from. Click the panel to drop a query point: its k neighbours are
   joined to it and the ring passes through the farthest of them. The chart underneath is the
   error at every odd k, on the training points themselves and on 1,000 fresh points drawn the
   same way, flipped labels included.

   "x1 × 20" measures the first feature in units twenty times smaller, so its numbers are twenty
   times larger. The points do not move, but distance is now almost all x1, and the ring around
   a query point flattens into a tall, thin ellipse. */

const N = 120,
  NTEST = 1000,
  FLIP = 0.1,
  WMAX = 440,
  CELL = 6;
const KS = Array.from({
  length: N / 2
}, (_, i) => 2 * i + 1);
class KnnPlot extends Plot {
  constructor(canvas, colors, width) {
    super(canvas, {
      width,
      height: width,
      pad: 26,
      padTop: 10,
      padRight: 10,
      xDomain: [0, 1],
      yDomain: [0, 1],
      colors
    });
  }
  regions(cells, k, train) {
    const g = this.g,
      C = this.C;
    g.globalAlpha = 0.14;
    for (const c of cells) {
      let ones = 0;
      for (let m = 0; m < k; m++) ones += train[c.ord[m]].y;
      g.fillStyle = 2 * ones > k ? C.pos : C.neg;
      g.fillRect(c.px, c.py, c.w, c.h);
    }
    g.globalAlpha = 1;
  }
  polys(cells) {
    const g = this.g;
    g.save();
    g.strokeStyle = this.C.muted;
    g.lineWidth = 0.75;
    g.globalAlpha = 0.6;
    for (const P of cells) {
      if (P.length < 3) continue;
      g.beginPath();
      P.forEach(([a, b], i) => i ? g.lineTo(this.x(a), this.y(b)) : g.moveTo(this.x(a), this.y(b)));
      g.closePath();
      g.stroke();
    }
    g.restore();
  }
  truth(color) {
    this.curve(x => 0.5 + 0.22 * Math.sin(2 * Math.PI * x), {
      color,
      width: 1.25,
      dash: [5, 4]
    });
  }
  points(pts, {
    flipped,
    nbrs
  }) {
    const g = this.g,
      C = this.C;
    pts.forEach((p, i) => {
      const px = this.x(p.x[0]),
        py = this.y(p.x[1]),
        r = nbrs && nbrs.has(i) ? 4.4 : 3.3;
      g.fillStyle = p.y ? C.pos : C.neg;
      g.strokeStyle = C.bg;
      g.lineWidth = 1.25;
      g.beginPath();
      if (p.y) g.rect(px - r, py - r, 2 * r, 2 * r);else g.arc(px, py, r, 0, 2 * Math.PI);
      g.fill();
      g.stroke();
      if (flipped && p.flipped) {
        g.strokeStyle = C.fg;
        g.lineWidth = 1.25;
        g.beginPath();
        g.arc(px, py, r + 4, 0, 2 * Math.PI);
        g.stroke();
      }
    });
  }
  query(q, train, idx, scale) {
    const g = this.g,
      C = this.C,
      qx = this.x(q[0]),
      qy = this.y(q[1]);
    g.save();
    g.beginPath();
    g.rect(this.left, this.top, this.right - this.left, this.bottom - this.top);
    g.clip();
    g.strokeStyle = C.acc;
    g.lineWidth = 1;
    for (const i of idx) {
      g.beginPath();
      g.moveTo(qx, qy);
      g.lineTo(this.x(train[i].x[0]), this.y(train[i].x[1]));
      g.stroke();
    }
    const far = train[idx[idx.length - 1]].x;
    const r = Math.hypot((far[0] - q[0]) * scale[0], (far[1] - q[1]) * scale[1]);
    const sx = (this.right - this.left) * r / scale[0],
      sy = (this.bottom - this.top) * r / scale[1];
    g.lineWidth = 1.75;
    g.setLineDash([]);
    g.beginPath();
    g.ellipse(qx, qy, sx, sy, 0, 0, 2 * Math.PI);
    g.stroke();
    g.restore();
    g.fillStyle = C.acc;
    g.strokeStyle = C.bg;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(qx, qy - 7);
    g.lineTo(qx + 7, qy);
    g.lineTo(qx, qy + 7);
    g.lineTo(qx - 7, qy);
    g.closePath();
    g.fill();
    g.stroke();
  }
}
function ErrChart({
  C,
  width,
  curves,
  k
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = new Plot(cv, {
      width,
      height: 150,
      pad: 30,
      padTop: 12,
      padRight: 12,
      xDomain: [0, N],
      yDomain: [0, 0.6],
      colors: C
    });
    cv.style.height = "150px";
    p.grid({
      yTicks: 3,
      edges: false
    }).axes();
    const line = (ys, color, dash) => p.polyline(KS.map((kk, j) => [kk, ys[j]]), {
      color,
      width: 2,
      dash
    });
    line(curves.train, C.muted, [5, 4]);
    line(curves.test, C.acc);
    p.vline(k, {
      color: C.fg,
      width: 1,
      dash: [2, 3]
    });
    const j = (k - 1) / 2;
    p.dot(k, curves.test[j], {
      color: C.acc,
      r: 4
    });
    p.dot(k, curves.train[j], {
      color: C.muted,
      r: 3.5
    });
    for (const v of [0, 0.2, 0.4, 0.6]) p.label(`${Math.round(v * 100)}%`, p.left - 4, p.y(v) + 4, {
      align: "right",
      size: 10
    });
    for (const v of [1, 30, 60, 90, 119]) p.label(String(v), p.x(v), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("k", p.right, p.bottom - 5, {
      align: "right",
      size: 11
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%",
      alignSelf: "center"
    },
    "aria-label": `Training and test error against k; at k = ${k}, training ${pct(curves.train[(k - 1) / 2])}, test ${pct(curves.test[(k - 1) / 2])}`
  });
}
const pct = v => `${(100 * v).toFixed(1)}%`;
export default function KnnK() {
  const C = useClassColors();
  const [k, setK] = React.useState(9);
  const [seed, setSeed] = React.useState(1);
  const [scaled, setScaled] = React.useState(false);
  const [cellsOn, setCellsOn] = React.useState(false);
  const [flipOn, setFlipOn] = React.useState(false);
  const [q, setQ] = React.useState([0.3, 0.62]);
  const ref = React.useRef(null),
    wrap = React.useRef(null);
  const width = Math.min(WMAX, useWidth(wrap, WMAX));
  const scale = scaled ? [20, 1] : [1, 1];
  const data = React.useMemo(() => {
    const r = rng(seed * 7919 + 1);
    const train = noisySample(wavyTruth, N, FLIP, r),
      test = noisySample(wavyTruth, NTEST, FLIP, r);
    return {
      train,
      test
    };
  }, [seed]);
  const curves = React.useMemo(() => {
    const {
      train,
      test
    } = data;
    return {
      train: knnErrCurve(train, knnOrders(train, train.map(p => p.x), scale), train.map(p => p.y), KS),
      test: knnErrCurve(train, knnOrders(train, test.map(p => p.x), scale), test.map(p => p.y), KS)
    };
  }, [data, scaled]);
  const grid = React.useMemo(() => {
    const plot = {
      left: 26,
      top: 10,
      right: width - 10,
      bottom: width - 26
    };
    const out = [];
    for (let py = plot.top; py < plot.bottom; py += CELL) {
      for (let px = plot.left; px < plot.right; px += CELL) {
        const w = Math.min(CELL, plot.right - px),
          h = Math.min(CELL, plot.bottom - py);
        const x = [(px + w / 2 - plot.left) / (plot.right - plot.left), 1 - (py + h / 2 - plot.top) / (plot.bottom - plot.top)];
        out.push({
          px,
          py,
          w,
          h,
          ord: kNearest(data.train, x, N, scale)
        });
      }
    }
    return out;
  }, [data, scaled, width]);
  const cells = React.useMemo(() => cellsOn ? voronoiCells(data.train, scale) : null, [data, scaled, cellsOn]);
  const nb = kNearest(data.train, q, k, scale);
  const ones = nb.reduce((t, i) => t + data.train[i].y, 0);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const plot = new KnnPlot(cv, C, width);
    cv.style.height = `${plot.h}px`;
    plot.regions(grid, k, data.train);
    if (cells) plot.polys(cells);
    plot.truth(C.fg);
    plot.points(data.train, {
      flipped: flipOn,
      nbrs: new Set(nb)
    });
    plot.query(q, data.train, nb, scale);
  });
  const pick = e => {
    const r = e.currentTarget.getBoundingClientRect();
    const sx = width / r.width;
    const x = ((e.clientX - r.left) * sx - 26) / (width - 36),
      y = 1 - ((e.clientY - r.top) * sx - 10) / (width - 36);
    setQ([Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]);
  };
  const row = {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap"
  };
  const j = (k - 1) / 2;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "k nearest neighbours on 120 points with one label in ten flipped: the decision regions for the chosen k, a query point with its k neighbours, and the training and test error at every odd k."), /*#__PURE__*/React.createElement(Predict, {
    stem: "About one label in ten among the 120 training points has been flipped. Set k = 1 and classify the training points themselves. What fraction comes out wrong?",
    choices: [{
      text: "None of them",
      correct: true
    }, {
      text: "About one in ten"
    }, {
      text: "About one in five"
    }],
    why: "None. Each training point is its own nearest neighbour, at distance 0, so k = 1 hands it back its own label, flipped or not. The training error at k = 1 is 0% on every sample; the test error on the default sample is 20.9%, roughly twice the 10% of flipped labels, because a fresh point can land in a flipped point's cell and a flipped fresh point is still marked wrong.",
    onReveal: () => setK(1)
  }), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "1.2em"
    }
  }, "k"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: "1",
    max: N - 1,
    step: "2",
    value: k,
    onChange: e => setK(+e.target.value),
    "aria-label": "Number of neighbours k",
    style: {
      flex: "1 1 160px",
      minWidth: "120px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "2.2em"
    }
  }, k)), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(scaled), {
    onClick: () => setScaled(v => !v)
  }), "x1 \xD7 20"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(cellsOn), {
    onClick: () => setCellsOn(v => !v)
  }), "1-NN cells"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(flipOn), {
    onClick: () => setFlipOn(v => !v)
  }), "mark flipped"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setSeed(v => v + 1)
  }), "new sample")), /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      width: "100%",
      maxWidth: WMAX,
      alignSelf: "center",
      display: "flex",
      flexDirection: "column",
      gap: "6px"
    }
  }, /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    onClick: pick,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%",
      cursor: "crosshair"
    },
    "aria-label": `Decision regions of ${k}-nearest neighbours; the query point has ${ones} of ${k} neighbours in class 1`
  }), /*#__PURE__*/React.createElement(ErrChart, {
    C: C,
    width: width,
    curves: curves,
    k: k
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
  }, "\u25A0"), " class 1"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.acc
    }
  }, "\u25C6"), " query (click to move)"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.acc
    }
  }, "\u2015"), " test error"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, "- -"), " training error")), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, "query: ", ones, " of ", k, " neighbours in class 1, so class ", 2 * ones > k ? 1 : 0, /*#__PURE__*/React.createElement("br", null), "k = ", k, ": training error ", pct(curves.train[j]), ", test error ", pct(curves.test[j])), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, "Shading is the class a new point would get; the dashed curve is the rule the labels came from before one in ten was flipped. Test error is measured on 1,000 fresh points drawn and flipped the same way."));
}