/* AUTO-GENERATED from bptt-gradient.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, Figure, FigureSvg, btn, readoutStyle, labelStyle, useWidth } from "@course";

/* How much of the gradient at the last step reaches each earlier step (note 15).

   A scalar recurrent network h_k = act(w h_{k-1} + x_k), h_0 = 0, run for T = 30
   steps on fixed inputs x_k = 0.6 sin(0.9k + 0.3). The bar at step t is

     |dh_T / dh_t| = prod_{k=t+1..T} |w act'(a_k)|,

   drawn on a log scale, with act' = 1 for the identity and 1 - h_k^2 for tanh.

   One step is selected (click a bar or use the step slider). Its bar and the
   factors it multiplies are highlighted: the factor strip under the plot shows each
   step's factor w act'(a_k), and the ones that enter the selected product are lit.
   The readout writes the product out. In tanh mode a dashed line shows what the
   identity would give at the same w, so the extra shrinkage from tanh's slope is
   the gap between bar and line. Bars outside [-8, 6] are clipped and marked. */

const T = 30;
const XS = Array.from({
  length: T + 1
}, (_, k) => 0.6 * Math.sin(0.9 * k + 0.3));
const Y_MIN = -8,
  Y_MAX = 6;
function run(w, tanh) {
  const h = [0];
  for (let k = 1; k <= T; k++) {
    const a = w * h[k - 1] + XS[k];
    h.push(tanh ? Math.tanh(a) : a);
  }
  // fac[k] = w act'(a_k), the factor dh_k/dh_{k-1}, for k = 1..T.
  const fac = h.map((hk, k) => k === 0 ? null : w * (tanh ? 1 - hk * hk : 1));
  const logs = new Array(T + 1).fill(0);
  for (let t = T - 1; t >= 0; t--) logs[t] = logs[t + 1] + Math.log10(Math.abs(fac[t + 1]) || 1e-300);
  return {
    h,
    fac,
    logs
  };
}
const SUP = n => (n < 0 ? "⁻" : "") + String(Math.abs(n)).split("").map(d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+d]).join("");
const sci = lg => {
  if (!isFinite(lg)) return "0";
  if (lg > -2 && lg < 3) return String(+(10 ** lg).toPrecision(3));
  const e = Math.floor(lg),
    m = 10 ** (lg - e);
  return `${m.toFixed(1)} × 10${SUP(e)}`;
};
export default function BpttGradient() {
  const C = useClassColors();
  const [w, setW] = React.useState(0.9);
  const [tanh, setTanh] = React.useState(false);
  const [sel, setSel] = React.useState(10);
  const ref = React.useRef(null);
  const narrow = useWidth(ref) < 560;
  const {
    fac,
    logs
  } = run(w, tanh);
  const W = narrow ? 360 : 680;
  const L = narrow ? 40 : 52,
    R = 10,
    TOP = 12;
  const PH = narrow ? 190 : 200; // bar plot height
  const STRIP_Y = TOP + PH + 22,
    STRIP_H = 26; // factor strip under the plot
  const H = STRIP_Y + STRIP_H + 40;
  const pw = W - L - R;
  const ys = v => TOP + (Y_MAX - v) / (Y_MAX - Y_MIN) * PH;
  const bw = pw / (T + 1);
  const xs = t => L + t * bw;
  const y0 = ys(0);
  const row = {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "8px 12px"
  };
  const ticks = narrow ? [-8, -4, 0, 4] : [-8, -6, -4, -2, 0, 2, 4, 6];
  const xticks = narrow ? [0, 10, 20, 30] : [0, 5, 10, 15, 20, 25, 30];
  const clamp = v => Math.max(Y_MIN, Math.min(Y_MAX, v));

  // The factors that enter the selected product, k = sel+1..T.
  const used = fac.slice(sel + 1);
  const n = used.length;
  const lo = Math.min(...used),
    hi = Math.max(...used);
  const idLine = t => (T - t) * Math.log10(w);

  // Factor strip colour: below 1 shrinks (muted), above 1 grows (acc).
  const facFill = f => Math.abs(f) >= 1 ? C.neg : C.pos;
  const phrase = {
    display: "inline-block",
    whiteSpace: "nowrap",
    marginRight: "0.6em"
  };
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The size of the gradient that reaches each earlier step of a 30-step recurrent network from the last step, on a log scale, as a product of one factor per step, with the recurrent weight on a slider, a choice of identity or tanh activation, and one selected step whose product is written out.",
    caption: tanh ? "With tanh each factor is *w* times tanh's slope, so it is never larger in size than *w*: every cell of the strip is at most *w*, and the bars sit on or below the dashed identity line. Above *w* = 1 the state saturates, the slope turns small, and the gradient vanishes anyway." : "With the identity every factor is exactly *w*, so the strip is one colour and the bars lie on a straight line: geometric decay below *w* = 1, geometric growth above it. Click a bar, or move the step slider, to write its product out."
  }, /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "4.5em"
    }
  }, "activation"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(!tanh), {
    onClick: () => setTanh(false)
  }), "identity"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(tanh), {
    onClick: () => setTanh(true)
  }), "tanh")), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "4.5em"
    }
  }, "weight w"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: "0.5",
    max: "1.5",
    step: "0.05",
    value: w,
    onChange: e => setW(+e.target.value),
    "aria-label": "The recurrent weight w, from 0.5 to 1.5",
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
  }, w.toFixed(2))), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "4.5em"
    }
  }, "step t"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: "0",
    max: T - 1,
    step: "1",
    value: sel,
    onChange: e => setSel(+e.target.value),
    "aria-label": `The selected step t, from 0 to ${T - 1}`,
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
  }, sel)), /*#__PURE__*/React.createElement("div", {
    ref: ref
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: narrow ? 380 : 680,
    ariaLabel: `Gradient size reaching step ${sel} from step ${T}: ${sci(logs[sel])}`
  }, ticks.map(v => /*#__PURE__*/React.createElement("g", {
    key: v
  }, /*#__PURE__*/React.createElement("line", {
    x1: L,
    x2: W - R,
    y1: ys(v),
    y2: ys(v),
    stroke: C.border,
    strokeOpacity: v === 0 ? 1 : 0.5
  }), /*#__PURE__*/React.createElement("text", {
    x: L - 6,
    y: ys(v) + 4,
    fontSize: "11",
    textAnchor: "end",
    fill: C.muted
  }, v === 0 ? "1" : `10${SUP(v)}`))), /*#__PURE__*/React.createElement("rect", {
    x: xs(sel + 1),
    y: TOP,
    width: xs(T + 1) - xs(sel + 1),
    height: STRIP_Y + STRIP_H - TOP,
    fill: C.acc,
    fillOpacity: 0.06
  }), logs.map((lg, t) => {
    const v = clamp(lg);
    const y1 = Math.min(ys(v), y0),
      y2 = Math.max(ys(v), y0);
    const cx = xs(t) + bw / 2;
    const on = t === sel;
    return /*#__PURE__*/React.createElement("g", {
      key: t,
      onClick: () => t < T && setSel(t),
      style: {
        cursor: t < T ? "pointer" : "default"
      }
    }, /*#__PURE__*/React.createElement("rect", {
      x: xs(t),
      y: TOP,
      width: bw,
      height: PH,
      fill: "transparent"
    }), /*#__PURE__*/React.createElement("rect", {
      x: xs(t) + bw * 0.15,
      y: y1,
      width: bw * 0.7,
      height: Math.max(1, y2 - y1),
      fill: on ? C.acc : t === T ? C.muted : C.acc,
      fillOpacity: on ? 1 : t === T ? 0.6 : 0.35
    }), lg < Y_MIN || lg > Y_MAX ? /*#__PURE__*/React.createElement("path", {
      d: lg > Y_MAX ? `M ${cx - 4} ${TOP + 7} L ${cx} ${TOP} L ${cx + 4} ${TOP + 7} Z` : `M ${cx - 4} ${TOP + PH - 7} L ${cx} ${TOP + PH} L ${cx + 4} ${TOP + PH - 7} Z`,
      fill: C.fg
    }) : null);
  }), tanh ? /*#__PURE__*/React.createElement("polyline", {
    fill: "none",
    stroke: C.fg,
    strokeWidth: "1.3",
    strokeDasharray: "5 4",
    points: logs.map((_, t) => `${xs(t) + bw / 2},${ys(clamp(idLine(t)))}`).join(" ")
  }) : null, /*#__PURE__*/React.createElement("text", {
    x: L - 6,
    y: STRIP_Y + STRIP_H / 2 + 4,
    fontSize: "11",
    textAnchor: "end",
    fill: C.muted
  }, "factor"), fac.map((f, k) => k === 0 ? null : /*#__PURE__*/React.createElement("rect", {
    key: k,
    x: xs(k) + 1,
    y: STRIP_Y,
    width: bw - 2,
    height: STRIP_H,
    rx: "2",
    fill: facFill(f),
    fillOpacity: k > sel ? Math.min(0.95, 0.25 + 0.7 * Math.min(1, Math.abs(Math.log10(Math.abs(f))) * 3)) : 0.08,
    stroke: k > sel ? C.acc : "none",
    strokeWidth: "1"
  })), xticks.map(t => /*#__PURE__*/React.createElement("text", {
    key: t,
    x: xs(t) + bw / 2,
    y: STRIP_Y + STRIP_H + 16,
    fontSize: "11",
    textAnchor: "middle",
    fill: C.muted
  }, t)), /*#__PURE__*/React.createElement("text", {
    x: L + pw / 2,
    y: H - 6,
    fontSize: "12",
    textAnchor: "middle",
    fill: C.muted
  }, "step"))), /*#__PURE__*/React.createElement("div", {
    style: {
      ...labelStyle(C),
      display: "flex",
      flexWrap: "wrap",
      gap: "4px 16px",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.pos
    }
  }, "\u25A0"), " factor below 1: shrinks"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.neg
    }
  }, "\u25A0"), " factor 1 or above: grows"), tanh ? /*#__PURE__*/React.createElement("span", null, "- - - identity at the same w") : null), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center",
      lineHeight: 1.6
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: phrase
  }, "|\u2202h", /*#__PURE__*/React.createElement("sub", null, T), "/\u2202h", /*#__PURE__*/React.createElement("sub", null, sel), "| ="), tanh ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
    style: phrase
  }, n, " factors w(1 \u2212 h\xB2)"), /*#__PURE__*/React.createElement("span", {
    style: phrase
  }, "from ", lo.toFixed(2), " to ", hi.toFixed(2)), /*#__PURE__*/React.createElement("span", {
    style: phrase
  }, "= ", sci(logs[sel])), /*#__PURE__*/React.createElement("span", {
    style: phrase
  }, "(identity: ", sci(idLine(sel)), ")")) : /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("span", {
    style: phrase
  }, w.toFixed(2), SUP(n)), /*#__PURE__*/React.createElement("span", {
    style: phrase
  }, "= ", sci(logs[sel])))));
}