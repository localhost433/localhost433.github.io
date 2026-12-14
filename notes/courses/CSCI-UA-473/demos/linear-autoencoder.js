/* AUTO-GENERATED from linear-autoencoder.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, gaussCloud2, center2, cov2, eig2, trainLinearAE } from "@course/logic";

// readout phrases never break inside, only at the separators between them
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* A linear autoencoder with a one-number bottleneck (note 20).

   The forty centred points of note 19's PCA figure. The encoder computes z = w1^T x, the decoder
   x_hat = w2 z, and gradient descent on the mean of ||x - x_hat||^2 runs for 300 steps from a fixed
   start beside the direction of least spread. Left: the points, their reconstructions on the line
   through w2, the residuals, and (after the guess) the top eigenvector of the covariance matrix. Right: the loss against the step,
   with PCA's smallest reconstruction error as a dashed line. A slider and a play button move through
   the training. The training controls and the eigenvector stay hidden until the reader guesses
   where w2 ends up. */

const R = 5,
  WMAX = 720,
  STEPS = 300;
const PTS = center2(gaussCloud2(40, {
  sx: 2,
  sy: 0.7,
  angle: 0.55
}, rng(19)));
const EIG = eig2(cov2(PTS));
// The start puts w2 at 124 degrees, next to the direction of least spread (123), so the training
// visibly swings across to the top eigenvector instead of drifting a few degrees.
const HIST = trainLinearAE(PTS, {
  steps: STEPS,
  lr: 0.03,
  w1: [0.1, 0.25],
  w2: [-0.5, 0.75]
});
const deg = v => {
  let a = Math.atan2(v[1], v[0]) * 180 / Math.PI;
  if (a < 0) a += 180;
  return Math.round(a) % 180;
};
const TOP = Math.round(EIG.theta * 180 / Math.PI);
function CloudPanel({
  C,
  size,
  h,
  answered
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
    const {
        w1,
        w2
      } = h,
      n2 = Math.hypot(w2[0], w2[1]) || 1,
      u = [w2[0] / n2, w2[1] / n2];
    if (answered) {
      const e = [Math.cos(EIG.theta), Math.sin(EIG.theta)];
      p.polyline([[-2 * R * e[0], -2 * R * e[1]], [2 * R * e[0], 2 * R * e[1]]], {
        color: C.fg,
        width: 1.25,
        dash: [6, 4]
      });
    }
    p.polyline([[-2 * R * u[0], -2 * R * u[1]], [2 * R * u[0], 2 * R * u[1]]], {
      color: C.acc,
      width: 1.75
    });
    const rec = PTS.map(x => {
      const z = w1[0] * x[0] + w1[1] * x[1];
      return [w2[0] * z, w2[1] * z];
    });
    PTS.forEach((x, i) => p.polyline([x, rec[i]], {
      color: C.neg,
      width: 1,
      dash: [3, 3]
    }));
    for (const x of PTS) p.dot(x[0], x[1], {
      color: C.fg,
      r: 3,
      halo: false
    });
    for (const x of rec) p.dot(x[0], x[1], {
      color: C.acc,
      r: 2.5,
      halo: false
    });
    p.label("line through w2", p.x(4.3 * u[0]) + (u[0] >= 0 ? -92 : 6), p.y(4.3 * u[1]) - 8, {
      color: C.acc,
      size: 11
    });
    if (answered) p.label("dashed: top eigenvector", 8, size - 10, {
      size: 11
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${size}px`,
      maxWidth: "100%"
    },
    "aria-label": `Forty points, their reconstructions on the line through w2 at ${deg(h.w2)} degrees${answered ? `, and the top eigenvector at ${TOP} degrees` : ""}`
  });
}
function LossPanel({
  C,
  width,
  height,
  step,
  answered
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const top = 5;
    const p = new Plot(cv, {
      width,
      height,
      pad: 40,
      padTop: 12,
      padRight: 14,
      xDomain: [0, STEPS],
      yDomain: [0, top],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: 5,
      edges: false
    }).axes();
    for (const v of [0, 1, 2, 3, 4, 5]) p.label(String(v), p.left - 4, p.y(v) + 4, {
      align: "right",
      size: 10
    });
    for (const s of [0, 100, 200, 300]) p.label(String(s), p.x(s), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("training step", (p.left + p.right) / 2, p.bottom + 29, {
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
    const g = p.g;
    g.strokeStyle = C.fg;
    g.lineWidth = 1.25;
    g.setLineDash([6, 4]);
    g.beginPath();
    g.moveTo(p.left, p.y(EIG.l2));
    g.lineTo(p.right, p.y(EIG.l2));
    g.stroke();
    g.setLineDash([]);
    p.label("PCA's smallest error", p.right - 4, p.y(EIG.l2) - 6, {
      align: "right",
      size: 10,
      color: C.fg
    });
    p.polyline(HIST.slice(0, step + 1).map((h, s) => [s, Math.min(h.loss, top)]), {
      color: C.acc,
      width: 2
    });
    p.dot(step, Math.min(HIST[step].loss, top), {
      color: C.acc,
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
    "aria-label": answered ? `Reconstruction loss against the training step, at step ${step} equal to ${HIST[step].loss.toFixed(3)}` : "Loss curve, hidden until you answer"
  });
}
export default function LinearAutoencoder() {
  const C = useClassColors();
  const [step, setStep] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 600;
  const size = narrow ? Math.min(w, 380) : Math.min(340, Math.floor((w - 16) / 2));
  const right = narrow ? Math.min(w, 420) : w - size - 16;
  React.useEffect(() => {
    if (!playing) return;
    if (step >= STEPS) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setStep(s => Math.min(STEPS, s + 3)), 30);
    return () => clearTimeout(t);
  }, [playing, step]);
  const h = HIST[step];
  const dotw = h.w1[0] * h.w2[0] + h.w1[1] * h.w2[1];
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "A linear autoencoder that squeezes two-dimensional points through one number, trained by gradient descent and compared with the first principal component."), /*#__PURE__*/React.createElement(Predict, {
    stem: "A linear autoencoder squeezes each point through one number, $z = w_1^T x$, and rebuilds it as $\\hat x = w_2 z$. Gradient descent starts with $w_2$ almost along the direction in which the points spread least. Where does $w_2$ end up pointing?",
    choices: [{
      text: "Along the direction in which the points spread most",
      correct: true
    }, {
      text: "Where it started, along the direction of least spread"
    }, {
      text: "Between the two, at an angle set by the step size"
    }],
    why: `Along the direction of largest spread, the first principal component. After ${STEPS} steps $w_2$ points at ${deg(HIST[STEPS].w2)}°, the angle of the top eigenvector, and the loss equals PCA's smallest reconstruction error, ${EIG.l2.toFixed(2)}. Without a non-linearity the autoencoder minimizes exactly PCA's objective.`,
    onReveal: () => {
      setAnswered(true);
      setStep(0);
      setPlaying(true);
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
  }, "training step"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: 0,
    max: STEPS,
    step: 1,
    value: step,
    disabled: !answered,
    onChange: ev => {
      setPlaying(false);
      setStep(+ev.target.value);
    },
    "aria-label": "Training step",
    style: {
      flex: "1 1 140px",
      minWidth: "90px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "2.5em",
      textAlign: "right"
    }
  }, step), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, !answered), {
    onClick: () => {
      setStep(0);
      setPlaying(true);
    }
  }), "Train from the start")), /*#__PURE__*/React.createElement("div", {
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
    h: h,
    answered: answered
  }), /*#__PURE__*/React.createElement(LossPanel, {
    C: C,
    width: right,
    height: narrow ? 180 : 220,
    step: step,
    answered: answered
  })), answered && /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(Seg, null, "loss ", h.loss.toFixed(3), " (PCA's best ", EIG.l2.toFixed(3), ")"), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "w2 at ", deg(h.w2), "\xB0,"), " ", /*#__PURE__*/React.createElement(Seg, null, "top eigenvector at ", TOP, "\xB0"), /*#__PURE__*/React.createElement("br", null), /*#__PURE__*/React.createElement(Seg, null, "length of w2 ", Math.hypot(h.w2[0], h.w2[1]).toFixed(2)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "w1 \xB7 w2 = ", dotw.toFixed(3))));
}