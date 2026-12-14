/* AUTO-GENERATED from fisher-vs-pca.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, gaussCloud2, cov2, eig2, fisherStats2, fisherDirection2 } from "@course/logic";

// readout phrases never break inside, only at the separators between them
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* Which line keeps two labelled classes apart (note 19).

   Two classes of forty points, each a long cloud tilted at 45 degrees, with means two units apart
   along the horizontal. Left: the points and the line through the chosen direction w. Right: the
   projections w^T x, one row per class, and the threshold that gets the fewest of them wrong.
   Three buttons turn w to the PCA direction (largest total variance, labels ignored), the line
   through the two class means, and Fisher's direction S_W^{-1}(m_1 - m_2). The projections and
   the readouts stay hidden until the reader guesses how the mean-difference line does. */

const R = 5,
  WMAX = 720;
const r0 = rng(12);
const A = gaussCloud2(40, {
  sx: 2,
  sy: 0.4,
  angle: Math.PI / 4,
  m: [-1, 0]
}, r0);
const B = gaussCloud2(40, {
  sx: 2,
  sy: 0.4,
  angle: Math.PI / 4,
  m: [1, 0]
}, r0);
const toDeg = t => Math.round(t * 180 / Math.PI) % 180;
const PCA = toDeg(eig2(cov2([...A, ...B])).theta);
const FD = fisherDirection2(A, B);
const FISHER = toDeg(FD.theta),
  MEAN = toDeg(FD.meanTheta);
const PRESETS = [["PCA direction", PCA], ["line of the means", MEAN], ["Fisher direction", FISHER]];
function ScatterPanel({
  C,
  size,
  theta
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = new Plot(cv, {
      width: size,
      height: size,
      pad: 0,
      padTop: 0,
      padRight: 0,
      xDomain: [-R, R],
      yDomain: [-R, R],
      colors: C
    });
    cv.style.height = `${size}px`;
    p.grid({
      xTicks: 5,
      yTicks: 5,
      edges: false
    }).axes({
      atX: 0,
      atY: 0
    });
    const u = [Math.cos(theta), Math.sin(theta)];
    p.polyline([[-2 * R * u[0], -2 * R * u[1]], [2 * R * u[0], 2 * R * u[1]]], {
      color: C.acc,
      width: 2
    });
    for (const x of A) p.dot(x[0], x[1], {
      color: C.pos,
      r: 3.5,
      halo: false
    });
    for (const x of B) p.dot(x[0], x[1], {
      color: C.neg,
      r: 3.5,
      halo: false
    });
    p.label("w", p.x(4.2 * u[0]) + 6, p.y(4.2 * u[1]) - 6, {
      color: C.acc,
      size: 13
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${size}px`,
      maxWidth: "100%"
    },
    "aria-label": `Two classes of forty points, each tilted at 45 degrees, and the line along w at ${Math.round(theta * 180 / Math.PI)} degrees`
  });
}
function StripPanel({
  C,
  width,
  height,
  theta,
  answered
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = new Plot(cv, {
      width,
      height,
      pad: 36,
      padTop: 10,
      padRight: 14,
      xDomain: [-5, 5],
      yDomain: [0, 1],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.label("projection onto w", (p.left + p.right) / 2, p.bottom + 30, {
      align: "center",
      size: 11
    });
    if (!answered) {
      p.label("appears once you answer above", (p.left + p.right) / 2, (p.top + p.bottom) / 2, {
        align: "center",
        size: 11
      });
      return;
    }
    const u = [Math.cos(theta), Math.sin(theta)];
    const proj = x => u[0] * x[0] + u[1] * x[1];
    const g = p.g;
    g.strokeStyle = C.border;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(p.left, p.y(0.5));
    g.lineTo(p.right, p.y(0.5));
    g.stroke();
    // best threshold, recomputed here to place it
    const pa = A.map(proj),
      pb = B.map(proj);
    const all = [...pa.map(v => [v, 0]), ...pb.map(v => [v, 1])].sort((a, b) => a[0] - b[0]);
    let la = 0,
      lb = 0,
      best = {
        e: Infinity,
        t: 0
      };
    for (let i = 0; i <= all.length; i++) {
      const e = Math.min(lb + (A.length - la), la + (B.length - lb));
      const t = i === 0 ? all[0][0] - 0.1 : i === all.length ? all[i - 1][0] + 0.1 : (all[i - 1][0] + all[i][0]) / 2;
      if (e < best.e) best = {
        e,
        t
      };
      if (i < all.length) {
        if (all[i][1] === 0) la++;else lb++;
      }
    }
    p.vline(best.t, {
      color: C.fg,
      width: 1.25,
      dash: [4, 3]
    });
    const jit = i => i * 37 % 11 / 11 - 0.5;
    pa.forEach((v, i) => p.dot(v, 0.74 + 0.16 * jit(i), {
      color: C.pos,
      r: 3,
      halo: false
    }));
    pb.forEach((v, i) => p.dot(v, 0.26 + 0.16 * jit(i), {
      color: C.neg,
      r: 3,
      halo: false
    }));
    const ma = pa.reduce((s, v) => s + v, 0) / pa.length,
      mb = pb.reduce((s, v) => s + v, 0) / pb.length;
    for (const [m, c, y] of [[ma, C.pos, 0.95], [mb, C.neg, 0.05]]) {
      g.strokeStyle = c;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(p.x(m), p.y(y - 0.06));
      g.lineTo(p.x(m), p.y(y + 0.06));
      g.stroke();
    }
    for (const v of [-4, -2, 0, 2, 4]) p.label(String(v), p.x(v), p.bottom + 14, {
      align: "center",
      size: 10
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": answered ? "The projections of both classes onto w, one row per class, with the best threshold" : "Projections onto w, hidden until you answer"
  });
}
export default function FisherVsPca() {
  const C = useClassColors();
  const [deg, setDeg] = React.useState(MEAN);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 600;
  const size = narrow ? Math.min(w, 380) : Math.min(340, Math.floor((w - 16) / 2));
  const right = narrow ? Math.min(w, 420) : w - size - 16;
  const theta = deg * Math.PI / 180;
  const s = fisherStats2(A, B, theta);
  const m = fisherStats2(A, B, MEAN * Math.PI / 180);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Two labelled classes projected onto a line: the PCA direction, the line through the class means and Fisher's direction compared by how well the projections keep the classes apart."), /*#__PURE__*/React.createElement(Predict, {
    stem: "The line through the two class means looks like the natural one to project onto. Projected onto it, how do these two classes come out?",
    choices: [{
      text: "Well apart, because that line runs from one mean to the other"
    }, {
      text: "Largely mixed, because each class leans across that line",
      correct: true
    }, {
      text: "Fully mixed, because the means land in the same place"
    }],
    why: `Largely mixed: each class is a long cloud tilted at 45°, so along the line of the means its own spread is wide, and the best threshold on the projections still gets ${m.errors} of 80 points wrong. The means do not coincide, they stay ${m.gap.toFixed(2)} apart.`,
    onReveal: () => {
      setAnswered(true);
      setDeg(MEAN);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "6em"
    }
  }, "angle of w"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: 0,
    max: 179,
    step: 1,
    value: deg,
    onChange: ev => setDeg(+ev.target.value),
    "aria-label": "Angle of w in degrees",
    style: {
      flex: "1 1 140px",
      minWidth: "90px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "3em",
      textAlign: "right"
    }
  }, deg, "\xB0")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "8px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, PRESETS.map(([label, a]) => /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    key: label
  }, btn(answered && deg === a, !answered), {
    onClick: () => setDeg(a)
  }), label))), /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      width: "100%",
      maxWidth: WMAX,
      alignSelf: "center",
      display: "flex",
      flexDirection: narrow ? "column" : "row",
      gap: "16px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement(ScatterPanel, {
    C: C,
    size: size,
    theta: theta
  }), /*#__PURE__*/React.createElement(StripPanel, {
    C: C,
    width: right,
    height: narrow ? 150 : 170,
    theta: theta,
    answered: answered
  })), answered && /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(Seg, null, "gap between projected means ", s.gap.toFixed(2)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "within-class scatter ", (s.scatterA + s.scatterB).toFixed(1)), /*#__PURE__*/React.createElement("br", null), /*#__PURE__*/React.createElement(Seg, null, "Fisher's J ", s.J.toFixed(3)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "variance of all points ", s.variance.toFixed(2)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "best threshold misses ", s.errors, " of 80")));
}