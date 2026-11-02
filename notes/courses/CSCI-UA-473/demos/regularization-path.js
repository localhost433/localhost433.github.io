/* AUTO-GENERATED from regularization-path.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, regressionSample, regPath, logSpace, argmin } from "@course/logic";

/* Coefficient paths under ridge and lasso (note 05, after the closing slide of FML05).

   The ridge-vs-lasso figure shows WHY the lasso zeroes a coefficient - the corner - in
   two parameters. This one shows WHAT that does to a real coefficient vector as lambda
   grows: six slopes on sixty rows, the same data for both penalties, one lambda slider.
   Ridge shrinks every coefficient toward zero and never reaches it; the lasso reaches
   it, one coefficient at a time, in an order that tracks how much each feature earns.

   Two of the six features are deliberately correlated (rho = 0.9) with the signal in
   only one of them. Ridge shares the weight between the pair as lambda grows; the
   lasso hands it to one and drops the other. Neither is "right" - the data cannot tell
   the pair apart - but they fail differently, and the difference is the thing to see. */

const PW = 300,
  PH = 190,
  BH = 150;
const LO = -1,
  HI = 3,
  NL = 61;
const LAMS = logSpace(LO, HI, NL);
const NAMES = ["x₁", "x₂", "x₃", "x₄", "x₅", "x₆"];
class PathPlot extends Plot {
  constructor(canvas, colors, yr) {
    super(canvas, {
      width: PW,
      height: PH,
      pad: 30,
      padTop: 14,
      padRight: 12,
      xDomain: [LO, HI],
      yDomain: [-yr, yr],
      colors
    });
  }
  render({
    path,
    trueW,
    li,
    colorOf
  }) {
    const C = this.C;
    this.grid({
      yTicks: 4
    }).axes({
      atY: 0
    });
    // a light line at each true value, so "shrinks toward zero" can be read as
    // "shrinks past the truth" where that is what happens
    trueW.forEach(v => v !== 0 && this.polyline([[LO, v], [HI, v]], {
      color: C.border,
      width: 1
    }));
    trueW.forEach((_, j) => {
      const pts = path.map((w, i) => [LO + (HI - LO) * i / (NL - 1), w[j]]);
      this.polyline(pts, {
        color: colorOf(j),
        width: trueW[j] === 0 ? 1.5 : 2.25,
        dash: j === 1 ? [4, 3] : null
      });
    });
    this.vline(LO + (HI - LO) * li / (NL - 1), {
      color: C.fg,
      width: 1.25,
      dash: [3, 3]
    });
    for (let e = LO; e <= HI; e++) {
      this.label(e === 0 ? "1" : e === 1 ? "10" : e === 2 ? "100" : e === 3 ? "1000" : "0.1", this.x(e), this.bottom + 14, {
        align: "center"
      });
    }
    this.label("λ", (this.left + this.right) / 2, this.bottom + 27, {
      align: "center"
    });
    this.label("w", this.left - 6, this.top + 6, {
      align: "right"
    });
    return this;
  }
}
class BarPlot extends Plot {
  constructor(canvas, colors, yr) {
    super(canvas, {
      width: PW,
      height: BH,
      pad: 30,
      padTop: 12,
      padRight: 12,
      xDomain: [0, 6],
      yDomain: [-yr, yr],
      colors
    });
  }
  render({
    w,
    ols,
    colorOf
  }) {
    const C = this.C,
      g = this.g;
    this.grid({
      yTicks: 4
    }).axes({
      atY: 0,
      y: false
    });
    w.forEach((v, j) => {
      const x0 = this.x(j + 0.2),
        x1 = this.x(j + 0.8);
      // the unregularized value as an outline, the current one filled
      g.strokeStyle = C.muted;
      g.lineWidth = 1;
      g.globalAlpha = 0.6;
      g.strokeRect(x0, Math.min(this.y(0), this.y(ols[j])), x1 - x0, Math.abs(this.y(ols[j]) - this.y(0)));
      g.globalAlpha = 1;
      g.fillStyle = colorOf(j);
      g.globalAlpha = 0.85;
      g.fillRect(x0, Math.min(this.y(0), this.y(v)), x1 - x0, Math.abs(this.y(v) - this.y(0)));
      g.globalAlpha = 1;
      if (Math.abs(v) < 1e-9) {
        this.label("0", this.x(j + 0.5), this.y(0) - 5, {
          align: "center",
          color: C.fg,
          size: 11
        });
      }
      this.label(NAMES[j], this.x(j + 0.5), this.bottom + 14, {
        align: "center"
      });
    });
    return this;
  }
}
function Panel({
  title,
  path,
  ols,
  trueW,
  li,
  yr,
  C,
  colorOf,
  locked
}) {
  const pathRef = React.useRef(null),
    barRef = React.useRef(null);
  const w = path[li];
  // until the guess is in, each path is drawn only as far as the cursor, so the
  // curves do not give the answer away
  const shownPath = locked ? path.slice(0, li + 1) : path;
  React.useEffect(() => {
    if (barRef.current) new BarPlot(barRef.current, C, yr).render({
      w,
      ols,
      colorOf
    });
    if (pathRef.current) new PathPlot(pathRef.current, C, yr).render({
      path: shownPath,
      trueW,
      li,
      colorOf
    });
  });
  const nz = w.filter(v => Math.abs(v) > 1e-9).length;
  const l2 = Math.sqrt(w.reduce((s, v) => s + v * v, 0));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "4px",
      flex: "1 1 300px",
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      ...labelStyle(C),
      fontWeight: 600,
      color: C.fg
    }
  }, title), /*#__PURE__*/React.createElement("canvas", {
    ref: barRef,
    style: {
      width: "100%",
      maxWidth: PW,
      aspectRatio: `${PW} / ${BH}`
    },
    "aria-label": `${title}: the six coefficients at the current lambda, ${nz} of them nonzero`
  }), /*#__PURE__*/React.createElement("canvas", {
    ref: pathRef,
    style: {
      width: "100%",
      maxWidth: PW,
      aspectRatio: `${PW} / ${PH}`
    },
    "aria-label": `${title}: each coefficient's path as lambda grows from 0.1 to 1000`
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0
    }
  }, "nonzero ", nz, " / 6    \u2016w\u2016\u2082 = ", l2.toFixed(2)), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      fontSize: "12px"
    }
  }, "w = [", w.map(v => Math.abs(v) < 1e-9 ? "0" : v.toFixed(2)).join(", "), "]"));
}
export default function App() {
  const C = useClassColors();
  const [li, setLi] = React.useState(0);
  const [seed, setSeed] = React.useState(11);
  const [locked, setLocked] = React.useState(true);
  const {
    ridge,
    lasso,
    ols,
    trueW
  } = React.useMemo(() => {
    const {
      X,
      y,
      trueW: tw
    } = regressionSample({}, rng(seed));
    const r = regPath(X, y, LAMS, "ridge"),
      l = regPath(X, y, LAMS, "lasso");
    return {
      ridge: r,
      lasso: l,
      ols: regPath(X, y, [0], "ridge")[0],
      trueW: tw
    };
  }, [seed]);

  // signal features in the positive colour, the truly-zero ones muted; the correlated
  // twin of x1 is dashed in the path plot and neutral here so the pair reads as a pair
  const colorOf = j => j === 1 ? C.mid : trueW[j] !== 0 ? C.pos : C.muted;
  const yr = Math.max(4.5, ...ols.map(Math.abs)) * 1.1;
  const lam = LAMS[li];
  const preset = target => () => setLi(argmin(LAMS.map(v => Math.abs(Math.log10(v) - Math.log10(target)))));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "12px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Coefficient paths under ridge and lasso penalties on the same six-feature regression as the penalty strength lambda grows, with the coefficients at the current lambda drawn as bars."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Truth is [4, 0, \u22123, 0, 2, 0] and x\u2082 is a near-copy of x\u2081 with no signal of its own. On this data at \u03BB = 100, how do the two penalties treat the pair x\u2081, x\u2082?",
    choices: [{
      text: "Both keep x₁ large and shrink x₂ to exactly zero"
    }, {
      text: "Ridge splits the weight between them; lasso keeps only x₁",
      correct: true
    }, {
      text: "Lasso splits the weight between them; ridge keeps only x₁"
    }, {
      text: "Both split the weight about evenly between them"
    }],
    why: "At \u03BB = 100 ridge gives x\u2081 = 1.17 and x\u2082 = 0.92: it shares the signal across the copies and neither reaches zero. The lasso gives x\u2081 = 2.96 and x\u2082 = 0, so it keeps one copy and drops the other. On redrawn data (New data) the lasso x\u2082 stays between 0 and 0.08 and ridge x\u2082 between 0.83 and 1.00 at this \u03BB.",
    onReveal: () => {
      setLocked(false);
      preset(100)();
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
  }, "penalty \u03BB"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: "0",
    max: NL - 1,
    step: "1",
    value: li,
    onChange: e => setLi(+e.target.value),
    disabled: locked,
    "aria-label": "Regularization strength lambda, on a log scale",
    style: {
      flex: "1 1 160px",
      minWidth: "140px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "6em"
    }
  }, "\u03BB = ", lam < 1 ? lam.toFixed(2) : lam < 10 ? lam.toFixed(1) : Math.round(lam)), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, locked), {
    onClick: preset(0.1)
  }), "\u2248 OLS"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, locked), {
    onClick: preset(10)
  }), "\u03BB = 10"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, locked), {
    onClick: preset(100)
  }), "\u03BB = 100"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, locked), {
    onClick: () => setSeed(s => s + 1)
  }), "New data")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "16px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement(Panel, {
    title: "Ridge: RSS + \u03BB\u2016w\u2016\u2082\xB2",
    path: ridge,
    ols: ols,
    trueW: trueW,
    li: li,
    yr: yr,
    C: C,
    colorOf: colorOf,
    locked: locked
  }), /*#__PURE__*/React.createElement(Panel, {
    title: "Lasso: RSS + \u03BB\u2016w\u2016\u2081",
    path: lasso,
    ols: ols,
    trueW: trueW,
    li: li,
    yr: yr,
    C: C,
    colorOf: colorOf,
    locked: locked
  })), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, "Bars: the fit at this \u03BB (outline: unregularized). Lower plots: every coefficient against \u03BB. Green are the true signals x\u2081, x\u2083, x\u2085; grey are true zeros; the dashed grey path is x\u2082, a near-copy of x\u2081 (correlation 0.9).", locked ? " The controls unlock after your guess." : " On the starting data at λ = 100, ridge keeps all six nonzero and shares weight between x₁ and x₂, while the lasso has dropped everything but three coefficients."));
}