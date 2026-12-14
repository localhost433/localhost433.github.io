/* AUTO-GENERATED from majority-vote.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { voteShareBars, majorityWrong } from "@course/logic";

/* How often a majority vote of N models is wrong (note 18).

   Each model is wrong on a share eps of inputs. Left: the distribution of the share of models that
   are wrong on one input, k / N, binomial when the models err independently; the bars past one half
   are the inputs on which the vote is wrong. Up to 150 models every k has its own bar, above that
   the bars group whole k into 1% of the share each. Right: the vote's error against N on a log
   axis from 1 to ten million, with one model's error as a dashed line. N moves on a log slider
   (odd N only); eps has a 0.1% slider and presets around one half (49%, 49.9%, 50%, 50.1%, 51%),
   where the vote needs hundreds of thousands of models to improve, stays at one half, or gets
   worse. The "errors shared" slider makes all N models answer alike on that share of inputs,
   which correlates their errors without changing any one model's error rate. The coloured tail,
   the right panel and the vote's error stay hidden until the reader guesses. */

const LOGMAX = 7,
  WMAX = 700;
const toOdd = n => n % 2 ? n : n + 1;
const nOf = s => toOdd(Math.round(10 ** (s / 100)));
const sOf = N => Math.round(100 * Math.log10(N));
const fmtN = N => N.toLocaleString("en-US");
const pct = v => v > 0 && v < 1e-6 ? "less than 0.0001%" : v > 0 && v < 0.001 ? `${(100 * v).toPrecision(2)}%` : v < 1 && v > 0.9995 ? "more than 99.9%" : `${(100 * v).toFixed(1)}%`;
const PRESETS = [0.3, 0.49, 0.499, 0.5, 0.501, 0.51];
// odd N spread evenly in log N, for the curve
const CURVE_N = [...new Set(Array.from({
  length: 141
}, (_, i) => nOf(5 * i)))];
// A round tick step near v: 1, 2, 2.5 or 5 times a power of ten.
const niceStep = v => {
  const e = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].find(m => m * e >= v) * e;
};
function BarsPanel({
  C,
  width,
  height,
  N,
  eps,
  shared,
  answered
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const {
      bars,
      lo,
      hi
    } = voteShareBars(N, eps, shared);
    const zoomed = hi - lo < 0.9;
    const peak = Math.max(...bars.map(b => b.mass));
    const step = niceStep(peak / 3),
      ticks = Math.ceil(peak * 1.05 / step),
      top = ticks * step;
    const x0 = zoomed ? lo : Math.min(-0.02, lo),
      x1 = zoomed ? hi : Math.max(1.02, hi);
    const p = new Plot(cv, {
      width,
      height,
      pad: 40,
      padTop: 12,
      padRight: 12,
      xDomain: [x0, x1],
      yDomain: [0, top],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: ticks,
      edges: false
    }).axes();
    const g = p.g;
    bars.forEach(b => {
      if (b.mass <= 0) return;
      g.fillStyle = answered && b.wrong ? C.neg : C.muted;
      g.globalAlpha = answered && b.wrong ? 0.95 : 0.55;
      const xa = p.x(b.lo),
        w = Math.max(1, p.x(b.hi) - xa - (N > 150 ? 1 : 0));
      // a bar too short to see still gets one pixel, so a thin tail is not mistaken for none
      const y = Math.min(p.y(b.mass), p.y(0) - 1);
      g.fillRect(xa, y, w, p.y(0) - y);
    });
    g.globalAlpha = 1;
    p.vline(0.5, {
      color: C.fg,
      width: 1,
      dash: [3, 3]
    });
    // near the right edge the label goes on the left of the line
    const flip = p.x(0.5) > p.right - 60;
    p.label("half wrong", p.x(0.5) + (flip ? -4 : 4), p.top + 10, {
      size: 10,
      color: C.fg,
      align: flip ? "right" : "left"
    });
    for (let k = 0; k <= ticks; k++) p.label(String(+(k * step).toFixed(4)), p.left - 4, p.y(k * step) + 4, {
      align: "right",
      size: 10
    });
    if (zoomed) {
      // round ticks inside the window, with as many decimals as the step needs
      const st = niceStep((x1 - x0) / 4),
        dec = Math.max(0, -Math.floor(Math.log10(st) + 1e-9));
      for (let v = Math.ceil(x0 / st) * st; v <= x1 + 1e-12; v += st) p.label(v.toFixed(dec), p.x(v), p.bottom + 13, {
        align: "center",
        size: 10
      });
    } else {
      for (const v of [0, 0.5, 1]) p.label(String(v), p.x(v), p.bottom + 13, {
        align: "center",
        size: 10
      });
    }
    p.label(zoomed ? "share wrong on one input, k / N (zoomed in)" : "share of models wrong on one input, k / N", (p.left + p.right) / 2, p.bottom + 29, {
      align: "center",
      size: 11
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": `Distribution of the share of ${fmtN(N)} models that are wrong on one input, each wrong ${pct(eps)} of the time`
  });
}
function CurvePanel({
  C,
  width,
  height,
  N,
  eps,
  shared,
  answered
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ns = CURVE_N.map(n => [Math.log10(n), majorityWrong(n, eps, shared)]);
    const top = Math.min(1, Math.ceil(Math.max(eps, ...ns.map(q => q[1])) * 12) / 10);
    const p = new Plot(cv, {
      width,
      height,
      pad: 40,
      padTop: 12,
      padRight: 14,
      xDomain: [0, LOGMAX],
      yDomain: [0, top],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: 4,
      edges: false
    }).axes();
    for (const k of [0, 0.5, 1]) p.label(`${Math.round(100 * top * k)}%`, p.left - 4, p.y(top * k) + 4, {
      align: "right",
      size: 10
    });
    const narrow = width < 330;
    ["1", "10", "100", "1k", "10k", "100k", "1M", "10M"].forEach((t, e) => {
      if (!narrow || e % 2 === 0 || e === LOGMAX) p.label(t, p.x(e), p.bottom + 13, {
        align: "center",
        size: 10
      });
    });
    p.label("number of models N (log scale)", (p.left + p.right) / 2, p.bottom + 29, {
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
    p.polyline([[0, eps], [LOGMAX, eps]], {
      color: C.muted,
      width: 1.25,
      dash: [5, 4]
    });
    // the vote curve stays under the line up to eps = 0.5 and above it past that, so the label sits on the free side
    p.label("one model", p.x(LOGMAX / 2), p.y(eps) + (eps > 0.5 ? 14 : -5), {
      align: "center",
      size: 10,
      color: C.muted
    });
    p.polyline(ns, {
      color: C.acc,
      width: 2
    });
    p.vline(Math.log10(N), {
      color: C.fg,
      width: 1,
      dash: [2, 3]
    });
    p.dot(Math.log10(N), majorityWrong(N, eps, shared), {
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
    "aria-label": answered ? `Error of the majority vote against the number of models on a log scale; at N = ${fmtN(N)}, ${pct(majorityWrong(N, eps, shared))}` : "Error of the majority vote against the number of models, hidden until you answer"
  });
}
function Slider({
  C,
  label,
  value,
  min,
  max,
  step,
  onChange,
  aria,
  show
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "7.5em"
    }
  }, label), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: min,
    max: max,
    step: step,
    value: value,
    onChange: e => onChange(+e.target.value),
    "aria-label": aria,
    style: {
      flex: "1 1 120px",
      minWidth: "80px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "5.5em",
      textAlign: "right"
    }
  }, show));
}
export default function MajorityVote() {
  const C = useClassColors();
  const [eps, setEps] = React.useState(0.3);
  const [N, setN] = React.useState(21);
  const [shared, setShared] = React.useState(0);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 560;
  const half = narrow ? Math.min(w, 420) : Math.floor((w - 16) / 2);
  const vote = majorityWrong(N, eps, shared);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "A majority vote of N models, each wrong on a given share of inputs: the distribution of the share that is wrong on one input, and how often the vote is wrong as N grows to ten million, with a slider for errors the models share."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Each of 21 models is wrong on 30% of inputs, and their errors are independent. How often is their majority vote wrong?",
    choices: [{
      text: "About 30%, the same as any one model"
    }, {
      text: "About 15%, half of one model's rate"
    }, {
      text: "About 3%, a tenth of one model's rate",
      correct: true
    }],
    why: `About 3%: the vote is wrong only when 11 or more of the 21 are wrong at once, and that tail holds ${pct(majorityWrong(21, 0.3))} of the distribution. The number of wrong models averages $21 \\times 0.3 = 6.3$, far below 11.`,
    onReveal: () => {
      setAnswered(true);
      setN(21);
      setEps(0.3);
      setShared(0);
    }
  }), /*#__PURE__*/React.createElement(Slider, {
    C: C,
    label: "each model wrong",
    value: eps,
    min: 0.02,
    max: 0.7,
    step: 0.001,
    onChange: v => setEps(Math.round(v * 1000) / 1000),
    aria: "Error rate of each model",
    show: pct(eps)
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "6px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, PRESETS.map(v => /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    key: v
  }, btn(Math.abs(eps - v) < 1e-9), {
    onClick: () => setEps(v)
  }), `${+(100 * v).toFixed(1)}%`))), /*#__PURE__*/React.createElement(Slider, {
    C: C,
    label: "models N",
    value: sOf(N),
    min: 0,
    max: 100 * LOGMAX,
    step: 1,
    onChange: s => setN(nOf(s)),
    aria: "Number of models, odd, on a log scale",
    show: fmtN(N)
  }), /*#__PURE__*/React.createElement(Slider, {
    C: C,
    label: "errors shared",
    value: shared,
    min: 0,
    max: 1,
    step: 0.05,
    onChange: setShared,
    aria: "Share of inputs on which all models answer alike",
    show: pct(shared)
  }), /*#__PURE__*/React.createElement("div", {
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
  }, /*#__PURE__*/React.createElement(BarsPanel, {
    C: C,
    width: half,
    height: 210,
    N: N,
    eps: eps,
    shared: shared,
    answered: answered
  }), /*#__PURE__*/React.createElement(CurvePanel, {
    C: C,
    width: half,
    height: 210,
    N: N,
    eps: eps,
    shared: shared,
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
      color: C.muted
    }
  }, "\u25A0"), " ", answered ? "vote right" : "chance of each share wrong"), answered && /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.neg
    }
  }, "\u25A0"), " vote wrong (k > N/2)"), answered && /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.acc
    }
  }, "\u2015"), " majority vote"), answered && /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, "- -"), " one model")), answered && /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, "one model wrong on ", pct(eps), " of inputs", /*#__PURE__*/React.createElement("br", null), "vote of ", fmtN(N), " wrong on ", vote === 0 && eps > 0 ? "less than 0.0001%" : pct(vote)));
}