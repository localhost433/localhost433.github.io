/* AUTO-GENERATED from union-bound-bins.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, sampleNus, hoeffding, unionBound, vacuousAt, FAR_TOL } from "@course/logic";

/* Why one bin is verification and many bins is learning. Each bin is a hypothesis
   fixed before the data; its nu is an honest estimate of its own mu. Pick the bin
   that looks best after seeing the data and you are no longer estimating anything,
   because the selection used the sample. The bound pays for that by a factor of M. */

const WMAX = 620,
  WMIN = 290,
  H = 170,
  MU = 0.5,
  N = 40;
class BinsPlot extends Plot {
  constructor(canvas, colors, M, width) {
    super(canvas, {
      width,
      height: H,
      pad: 26,
      padTop: 16,
      padRight: 12,
      xDomain: [0, M],
      yDomain: [0.26, 0.74],
      colors
    });
    this.M = M;
  }
  render({
    nus,
    eps
  }) {
    const C = this.C;
    const best = nus.indexOf(Math.min(...nus));
    const slot = (this.right - this.left) / this.M;

    // the tolerance, drawn where it actually lives: a band in nu around mu
    this.hband(MU - eps, MU + eps, {
      color: C.acc,
      alpha: 0.12
    });
    nus.forEach((v, i) => {
      const cx = this.left + (i + 0.5) * slot;
      const off = Math.abs(v - MU) > eps + FAR_TOL;
      const g = this.g;
      // a stem to the bin's own baseline reads as "one bin"; a full-height rule read
      // as a table cell and boxed the whole figure in
      g.strokeStyle = C.border;
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(cx, this.y(MU));
      g.lineTo(cx, this.y(v));
      g.stroke();
      g.fillStyle = i === best ? C.acc : off ? C.neg : C.pos;
      // dots shrink with the slot so 40 bins still separate on a phone-width canvas
      const r = Math.min(4.5, slot * 0.36);
      g.beginPath();
      g.arc(cx, this.y(v), i === best ? r + 2 : r, 0, 2 * Math.PI);
      g.fill();
      g.strokeStyle = C.bg;
      g.lineWidth = 1.5;
      g.stroke();
      if (i === best) {
        g.strokeStyle = C.acc;
        g.lineWidth = 2;
        g.beginPath();
        g.arc(cx, this.y(v), 11, 0, 2 * Math.PI);
        g.stroke();
      }
    });

    // mu is the same for every bin here, so the spread is sampling noise alone
    const g = this.g;
    g.strokeStyle = C.fg;
    g.lineWidth = 1.5;
    g.setLineDash([5, 4]);
    g.beginPath();
    g.moveTo(this.left, this.y(MU));
    g.lineTo(this.right, this.y(MU));
    g.stroke();
    g.setLineDash([]);
    this.label("μ", this.left - 6, this.y(MU) + 4, {
      color: C.fg,
      align: "right"
    });
    // The best bin has the lowest nu, so the space under its dot is always free; above it
    // the label ran into the neighbouring stems. Clamped so it never runs off either edge.
    const lx = Math.min(this.right - 46, Math.max(this.left + 46, this.left + (best + 0.5) * slot));
    this.label("best-looking bin", lx, Math.min(this.h - 3, this.y(nus[best]) + 21), {
      color: C.acc,
      align: "center"
    });
    this.label("ν", this.left - 6, this.top + 6, {
      align: "right"
    });
    return this;
  }
}

/* Drawn at the displayed width, not scaled down from a fixed 620, so the labels stay
   11px on a phone instead of shrinking to about 6. */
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
export default function App() {
  const C = useClassColors();
  const [M, setM] = React.useState(1);
  const [eps, setEps] = React.useState(0.15);
  const [seed, setSeed] = React.useState(9);
  // how far the best bin drifts is the Predict's answer, so the caption waits for the guess
  const [answered, setAnswered] = React.useState(false);
  const ref = React.useRef(null),
    wrap = React.useRef(null);
  const width = useWidth(wrap);
  const nus = React.useMemo(() => sampleNus(MU, N, M, rng(seed)), [M, seed]);
  const single = hoeffding(eps, N);
  const many = unionBound(eps, N, M);
  const dead = vacuousAt(eps, N);
  const best = Math.min(...nus);
  React.useEffect(() => {
    if (ref.current) new BinsPlot(ref.current, C, M, width).render({
      nus,
      eps
    });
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
  }, "Many bins with the same true fraction: the best-looking sample fraction drifts from mu as the number of hypotheses grows, and the bound loosens by a factor of M."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Every bin has the same \u03BC = 0.5 and each is sampled with N = 40 balls, so a single bin's \u03BD lands between 0.40 and 0.60 about 85% of the time. Now look at 40 bins and take the lowest \u03BD among them. Where does it land?",
    choices: [{
      text: "About 0.50, the same as one bin"
    }, {
      text: "About 0.45, slightly lower"
    }, {
      text: "About 0.33, well below μ",
      correct: true
    }, {
      text: "About 0.10, near zero"
    }],
    why: "About 0.33. Across 300 redraws the best-looking of 40 bins has \u03BD between 0.225 and 0.425, and the middle 80% fall between 0.275 and 0.375; this first draw gives 0.350. Nothing about any bin changed. Picking the lowest of many is a selection, and selection drags the winner away from \u03BC. That is the failure the factor of M pays for.",
    onReveal: () => {
      setM(40);
      setAnswered(true);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "hypotheses M"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: "1",
    max: "40",
    step: "1",
    value: M,
    onChange: e => setM(+e.target.value),
    "aria-label": "Number of hypotheses M",
    style: {
      flex: "1 1 130px",
      minWidth: "110px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "4.5em"
    }
  }, "M = ", M), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setSeed(s => s + 1)
  }), "Resample")), /*#__PURE__*/React.createElement("div", {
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
      height: `${H}px`,
      maxWidth: "100%"
    },
    "aria-label": `${M} bins each with true fraction ${MU}; the best-looking bin reports ${best.toFixed(3)}`
  })), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      lineHeight: 1.7
    }
  }, "every bin has \u03BC = ", MU, ", yet the best-looking one reports \u03BD = ", best.toFixed(3), /*#__PURE__*/React.createElement("br", null), "single fixed h:  2e^(\u22122\u03B5\xB2N) = ", single.toFixed(3), /*#__PURE__*/React.createElement("br", null), "after choosing among M:  2Me^(\u22122\u03B5\xB2N) = ", many >= 1 ? "1 (says nothing)" : many.toFixed(3)), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, "Every bin has the same \u03BC (dashed line), so all spread is luck. Green dots are within \u03B5 of \u03BC, orange outside it, and the blue ringed dot is the bin that looks best.", answered ? " Raise M: the best bin drifts further below μ, and the bound pays for it as a factor of M, reaching 1 at M = " : " Raising M multiplies the bound by M, reaching 1 at M = ", dead, "."));
}