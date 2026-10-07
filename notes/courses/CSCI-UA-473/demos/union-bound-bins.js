/* AUTO-GENERATED from union-bound-bins.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Plot } from "@course";
import { rng, sampleNus, hoeffding, unionBound, vacuousAt } from "@course/logic";

/* Why one bin is verification and many bins is learning. Each bin is a hypothesis
   fixed before the data; its nu is an honest estimate of its own mu. Pick the bin
   that looks best after seeing the data and you are no longer estimating anything,
   because the selection used the sample. The bound pays for that by a factor of M. */

const W = 620,
  H = 170,
  MU = 0.5,
  N = 40;
class BinsPlot extends Plot {
  constructor(canvas, colors, M) {
    super(canvas, {
      width: W,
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
      const off = Math.abs(v - MU) > eps;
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
      g.beginPath();
      g.arc(cx, this.y(v), i === best ? 6.5 : 4.5, 0, 2 * Math.PI);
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
    this.label("μ = " + MU, this.left + 4, this.y(MU) - 6, {
      color: C.fg
    });
    this.label("best-looking bin", this.left + (best + 0.5) * slot, this.y(nus[best]) - 12, {
      color: C.acc,
      align: "center"
    });
    this.label("ν", this.left - 6, this.top + 6, {
      align: "right"
    });
    return this;
  }
}
export default function App() {
  const C = useClassColors();
  const [M, setM] = React.useState(8);
  const [eps, setEps] = React.useState(0.15);
  const [seed, setSeed] = React.useState(9);
  const ref = React.useRef(null);
  const nus = React.useMemo(() => sampleNus(MU, N, M, rng(seed)), [M, seed]);
  const single = hoeffding(eps, N);
  const many = unionBound(eps, N, M);
  const dead = vacuousAt(eps, N);
  const best = Math.min(...nus);
  React.useEffect(() => {
    if (ref.current) new BinsPlot(ref.current, C, M).render({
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
  }, "Many bins with the same true fraction: the best-looking sample fraction drifts from mu as the number of hypotheses grows, and the bound loosens by a factor of M."), /*#__PURE__*/React.createElement("div", {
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
  }), "Resample")), /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      width: "100%",
      maxWidth: W,
      aspectRatio: `${W} / ${H}`,
      alignSelf: "center"
    },
    "aria-label": `${M} bins each with true fraction ${MU}; the best-looking bin reports ${best.toFixed(3)}`
  }), /*#__PURE__*/React.createElement("p", {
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
  }, "Every bin here has the same \u03BC, so every difference you see is sampling noise. Drag M up and watch the best-looking bin drift further below \u03BC: with more hypotheses to choose from, some bin looks good by luck alone, and picking it is what breaks the single-hypothesis guarantee. That is the difference between verification and learning. The bound pays the price as a factor of M, and at M = ", dead, " it reaches 1 and stops saying anything at all."));
}