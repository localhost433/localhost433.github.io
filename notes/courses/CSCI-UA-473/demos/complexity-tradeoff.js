/* AUTO-GENERATED from complexity-tradeoff.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Plot } from "@course";

/* The lecture's tradeoff picture, with the second axis it keeps separate made
   movable (note 04).

   Three curves against the complexity of H: in-sample error falling, a model-complexity
   penalty rising, out-of-sample error the sum of the two, with the optimum where they
   balance. The lecture says only in words that a more complex f needs a more complex g
   and hence a more complex H. This figure moves the complexity of f while that of H
   stays put.

   The model (the note's claim, not a new one):

     E_in(M; c) = A·c/(c+M)    falls with the complexity of H; a more complex
                               target keeps it up longer (question 2)
     Ω(M)       = B·√M         the penalty from the bound: it depends on |H| and N
                               and not on f (question 1)
     E_out      = E_in + Ω

   Raising c lifts the falling curve and leaves the rising one where it was, so the
   minimum of their sum slides right and up. Right: more capacity is needed. Up: the
   best achievable error is worse, and no choice of H recovers it.

   Both axes are unnumbered, like the lecture's sketch. The measured version is the demo
   immediately below it in the note; numbers here would invite comparison with it. */

const W = 620,
  H = 320,
  MMAX = 20;
/* Constants tuned by eye. A flatter penalty moves the optimum further when c rises
   but flattens the U until it no longer resembles the sketch; a steeper one keeps a
   sharp U and barely moves. These keep the U sharp at every c while the optimum
   still shifts by about half again across the slider. */
const A = 0.5,
  B = 0.024,
  POW = 0.85;
const C_MIN = 1,
  C_MAX = 8,
  C_BASE = 2; // the complexity of f; base is the ghost

const ein = (M, c) => A * c / (c + M);
const omega = M => B * Math.pow(M, POW);
const eout = (M, c) => ein(M, c) + omega(M);

/* The optimum, found by scanning rather than solving. The stationarity condition has
   a closed form, but the figure scans anyway to draw the curves, so the scan matches
   what is on screen. */
function bestM(c) {
  let best = 0,
    bv = Infinity;
  for (let M = 0; M <= MMAX; M += 0.02) {
    const v = eout(M, c);
    if (v < bv) {
      bv = v;
      best = M;
    }
  }
  return best;
}
class TradeoffPlot extends Plot {
  constructor(canvas, colors) {
    super(canvas, {
      width: W,
      height: H,
      pad: 40,
      padTop: 18,
      padRight: 16,
      xDomain: [0, MMAX],
      yDomain: [0, 0.56],
      colors
    });
  }
  ghost(c) {
    const g = this.g;
    g.globalAlpha = 0.28;
    this.curve(M => ein(M, c), {
      color: this.C.pos,
      width: 1.5,
      dash: [3, 4]
    });
    this.curve(M => eout(M, c), {
      color: this.C.neg,
      width: 1.5,
      dash: [3, 4]
    });
    this.vline(bestM(c), {
      color: this.C.muted,
      width: 1,
      dash: [2, 4]
    });
    g.globalAlpha = 1;
    return this;
  }
  render({
    c
  }) {
    const C = this.C;
    this.grid({
      yTicks: 4,
      edges: false
    });
    this.axes();

    // where the curves sat at the baseline target, so the movement is visible
    if (Math.abs(c - C_BASE) > 0.01) this.ghost(C_BASE);
    this.curve(omega, {
      color: C.acc,
      width: 2.25
    });
    this.curve(M => ein(M, c), {
      color: C.pos,
      width: 2.5
    });
    this.curve(M => eout(M, c), {
      color: C.neg,
      width: 2.5
    });
    const star = bestM(c);
    this.vline(star, {
      color: C.muted,
      width: 1.75,
      dash: [5, 4]
    });
    this.dot(star, eout(star, c), {
      color: C.neg,
      r: 4.5,
      halo: true
    });

    // each label sits clear of its own curve, in the lecture's own arrangement
    this.label("out-of-sample error", this.x(MMAX) - 6, this.y(eout(MMAX, c)) - 12, {
      align: "right",
      color: C.neg,
      size: 12.5
    });
    this.label("model complexity", this.x(MMAX) - 6, this.y(omega(MMAX * 0.72)) + 4, {
      align: "right",
      color: C.acc,
      size: 12.5
    });
    this.label("in-sample error", this.x(MMAX) - 6, this.y(ein(MMAX, c)) - 12, {
      align: "right",
      color: C.pos,
      size: 12.5
    });
    this.label("d*", this.x(star) + 6, this.top + 12, {
      align: "left",
      color: C.muted
    });
    this.label("Error", this.left - 8, this.top + 6, {
      align: "right"
    });
    this.label("Complexity of H  →", this.x(MMAX), this.bottom + 22, {
      align: "right"
    });
    return this;
  }
}
const VERDICT = (c, star, base) => {
  if (Math.abs(c - C_BASE) < 0.01) return "The baseline target. Raise its complexity and watch which curve moves.";
  const dir = star > base ? "right" : "left";
  return `The falling curve has moved${star > base ? " up" : " down"}; the rising one has not moved at all. ` + `The optimum has gone ${dir}, from d* ≈ ${base.toFixed(1)} to ${star.toFixed(1)}.`;
};
export default function App() {
  const C = useClassColors();
  const [c, setC] = React.useState(C_BASE);
  const ref = React.useRef(null);
  const star = bestM(c),
    base = bestM(C_BASE);
  React.useEffect(() => {
    if (ref.current) new TradeoffPlot(ref.current, C).render({
      c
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
  }, "The error-against-complexity tradeoff, with a control for the complexity of the target function: raising it lifts the in-sample curve, leaves the model-complexity penalty unchanged, and slides the optimum to the right."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "10px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "complexity of f"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: C_MIN,
    max: C_MAX,
    step: "0.1",
    value: c,
    onChange: e => setC(+e.target.value),
    "aria-label": "Complexity of the target function f",
    style: {
      flex: "1 1 150px",
      minWidth: "130px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "8.5em"
    }
  }, c === C_BASE ? "baseline" : c < C_BASE ? "simpler f" : "more complex f"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(c === C_BASE), {
    onClick: () => setC(C_BASE)
  }), "reset"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(c === C_MAX), {
    onClick: () => setC(C_MAX)
  }), "a much harder f")), /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      width: "100%",
      maxWidth: W,
      aspectRatio: `${W} / ${H}`,
      alignSelf: "center"
    },
    "aria-label": `Tradeoff curves at target complexity ${c.toFixed(1)}; the optimal complexity of H is ${star.toFixed(1)}`
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0
    }
  }, "d* = ", star.toFixed(1), "    best achievable E_out = ", eout(star, c).toFixed(3)), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, VERDICT(c, star, base)), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, c !== C_BASE && "Faint dashed curves are the baseline. ", "A harder f keeps the green in-sample curve higher (question 2 gets harder). The blue model-complexity curve does not move: it comes from the bound, which depends on |H| and N, never on f. So the orange sum bottoms out further right (more capacity needed) and higher (the extra capacity does not buy back the cost). No numbers on the axes: this is a shape, and the measured version is the figure below."));
}