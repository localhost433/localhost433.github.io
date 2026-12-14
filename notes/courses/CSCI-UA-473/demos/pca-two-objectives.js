/* AUTO-GENERATED from pca-two-objectives.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, gaussCloud2, center2, cov2, eig2, projStats2 } from "@course/logic";

// readout phrases never break inside, only at the separators between them
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* PCA's two objectives on one 2-D cloud (note 19).

   Forty centred points. Turning the unit vector u changes how much of each point its projection
   keeps (the variance along u) and how much is left in the residual (the reconstruction error).
   Left: the cloud, the line through u, each point's projection and its residual. Right, after the
   guess: both quantities against the angle of u, which mirror each other because their sum is the
   mean squared norm of the points, the same for every u. The top eigenvector of the covariance
   matrix sits where the variance peaks and the error bottoms out. The numeric readouts also wait
   for the guess: two numbers on screen are enough to add up. */

const R = 5,
  WMAX = 720,
  N = 40;
const PTS = center2(gaussCloud2(N, {
  sx: 2,
  sy: 0.7,
  angle: 0.55
}, rng(19)));
const EIG = eig2(cov2(PTS));
const TOP = Math.round(EIG.theta * 180 / Math.PI);
const f2 = v => v.toFixed(2);
function CloudPanel({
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
      width: 1.5
    });
    for (const x of PTS) {
      const z = u[0] * x[0] + u[1] * x[1];
      p.polyline([x, [z * u[0], z * u[1]]], {
        color: C.neg,
        width: 1,
        dash: [3, 3]
      });
    }
    for (const x of PTS) p.dot(x[0], x[1], {
      color: C.fg,
      r: 3,
      halo: false
    });
    for (const x of PTS) {
      const z = u[0] * x[0] + u[1] * x[1];
      p.dot(z * u[0], z * u[1], {
        color: C.acc,
        r: 2.5,
        halo: false
      });
    }
    // the arrow for u itself
    const g = p.g,
      x0 = p.x(0),
      y0 = p.y(0),
      x1 = p.x(1.6 * u[0]),
      y1 = p.y(1.6 * u[1]);
    g.strokeStyle = C.acc;
    g.fillStyle = C.acc;
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(x1, y1);
    g.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x1 - 10 * Math.cos(a - 0.4), y1 - 10 * Math.sin(a - 0.4));
    g.lineTo(x1 - 10 * Math.cos(a + 0.4), y1 - 10 * Math.sin(a + 0.4));
    g.fill();
    p.label("u", x1 + 10 * Math.cos(a) - 3, y1 + 10 * Math.sin(a) + 4, {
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
    "aria-label": `Forty points, the line along u at ${Math.round(theta * 180 / Math.PI)} degrees, each point's projection onto it and its residual`
  });
}
function AnglePanel({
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
    const tot = projStats2(PTS, 0).total,
      top = Math.ceil(tot);
    const p = new Plot(cv, {
      width,
      height,
      pad: 40,
      padTop: 12,
      padRight: 14,
      xDomain: [0, 180],
      yDomain: [0, top],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: top,
      edges: false
    }).axes();
    for (let k = 0; k <= top; k++) p.label(String(k), p.left - 4, p.y(k) + 4, {
      align: "right",
      size: 10
    });
    for (const a of [0, 45, 90, 135, 180]) p.label(`${a}°`, p.x(a), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("angle of u", (p.left + p.right) / 2, p.bottom + 29, {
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
    const xs = Array.from({
      length: 181
    }, (_, i) => i);
    const st = xs.map(a => projStats2(PTS, a * Math.PI / 180));
    p.polyline(xs.map(a => [a, tot]), {
      color: C.muted,
      width: 1.25,
      dash: [5, 4]
    });
    p.label("sum", p.x(4), p.y(tot) - 5, {
      size: 10,
      color: C.muted
    });
    p.polyline(xs.map((a, i) => [a, st[i].variance]), {
      color: C.acc,
      width: 2.25
    });
    p.polyline(xs.map((a, i) => [a, st[i].error]), {
      color: C.neg,
      width: 2.25
    });
    p.vline(TOP, {
      color: C.muted,
      width: 1,
      dash: [2, 3]
    });
    p.label("top eigenvector", p.x(TOP) + 4, p.y(top) + 12, {
      size: 10,
      color: C.muted
    });
    const deg = theta * 180 / Math.PI,
      s = projStats2(PTS, theta);
    p.vline(deg, {
      color: C.fg,
      width: 1,
      dash: [2, 3]
    });
    p.dot(deg, s.variance, {
      color: C.acc,
      r: 4
    });
    p.dot(deg, s.error, {
      color: C.neg,
      r: 4
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": answered ? "Variance along u and reconstruction error against the angle of u; they add up to the same constant at every angle" : "Variance and reconstruction error against the angle of u, hidden until you answer"
  });
}
export default function PcaTwoObjectives() {
  const C = useClassColors();
  const [deg, setDeg] = React.useState(0);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 600;
  const size = narrow ? Math.min(w, 380) : Math.min(340, Math.floor((w - 16) / 2));
  const right = narrow ? Math.min(w, 420) : w - size - 16;
  const theta = deg * Math.PI / 180;
  const s = projStats2(PTS, theta);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Forty points projected onto a direction u: the variance kept by the projections and the squared reconstruction error left in the residuals, as u turns."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Turning $u$ changes both the variance of the projections and the reconstruction error. What does their sum do as $u$ turns?",
    choices: [{
      text: "It stays the same for every direction of $u$",
      correct: true
    }, {
      text: "It is largest when $u$ runs along the cloud"
    }, {
      text: "It is smallest when $u$ runs along the cloud"
    }],
    why: `It stays at ${f2(s.total)}, the mean squared length of the points. Each point splits at a right angle into its projection and its residual, so $\\lVert x\\rVert^2 = (u^T x)^2 + \\lVert x - uu^T x\\rVert^2$ for every $u$, and averaging over the points gives variance plus error equals that constant.`,
    onReveal: () => setAnswered(true)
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
  }, "angle of u"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: 0,
    max: 179,
    step: 1,
    value: deg,
    onChange: ev => setDeg(+ev.target.value),
    "aria-label": "Angle of u in degrees",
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
  }, deg, "\xB0"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(answered && deg === TOP, !answered), {
    onClick: () => setDeg(TOP)
  }), "top eigenvector")), /*#__PURE__*/React.createElement("div", {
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
  }, /*#__PURE__*/React.createElement(CloudPanel, {
    C: C,
    size: size,
    theta: theta
  }), /*#__PURE__*/React.createElement(AnglePanel, {
    C: C,
    width: right,
    height: narrow ? 220 : size,
    theta: theta,
    answered: answered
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
      color: C.acc
    }
  }, "\u25CF"), " projection, variance along u"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.neg
    }
  }, "- -"), " residual, reconstruction error")), answered && /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(Seg, null, "variance along u ", f2(s.variance)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "reconstruction error ", f2(s.error)), /*#__PURE__*/React.createElement("br", null), /*#__PURE__*/React.createElement(Seg, null, "sum ", f2(s.total)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "top eigenvalue of C ", f2(EIG.l1), " at ", TOP, "\xB0")));
}