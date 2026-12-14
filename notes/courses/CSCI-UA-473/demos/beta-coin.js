/* AUTO-GENERATED from beta-coin.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { betaShape, betaCoin } from "@course/logic";

/* The lecture's coin, carried past where the lecture stops (note 09).

   A Beta(a, b) prior on theta = P(heads), N_H heads and N_T tails. The posterior is
   Beta(N_H + a, N_T + b): conjugacy, the property the lecture names. All three curves
   are scaled to peak 1, because only their shapes are comparable: the likelihood is
   a function of theta, not a density over it.

   Three numbers come off the posterior, and the lecture reports none of them: the MLE
   (where the likelihood peaks; ignores the prior), the MAP (where the posterior
   peaks), and the posterior mean, which is also P(next flip is heads | D), the
   answer to the question the lecture asks. The "three heads" preset is the case where
   they disagree most: the MLE says tails is impossible.

   It opens on a question the note has not answered above it: keep 3 H, 0 T and swap
   Beta(2, 2) for Beta(20, 20); where does the MAP go? betaCoin gives MAP 22/41 = 0.537,
   mean 23/43 = 0.535, MLE 1, against MAP 0.8 and mean 5/7 = 0.714 under Beta(2, 2).

   The canvas is drawn at its displayed width rather than scaled from a fixed 560,
   so the 11px labels stay 11px on a phone. */

const WMAX = 560,
  WMIN = 280;
class CoinPlot extends Plot {
  constructor(canvas, colors, width, top) {
    super(canvas, {
      width,
      height: Math.round(150 + width * 0.2) + top,
      pad: 30,
      padTop: top,
      padRight: 16,
      xDomain: [0, 1],
      yDomain: [0, 1.08],
      colors
    });
  }

  /* The legend sits in its own band above the plot area. Inside the plot it collided
     with whichever curve peaked near the top-left, and a uniform prior is flat at
     exactly the legend's height. Items wrap to a second row on narrow canvases. */
  static legendRows(g, items, left, right) {
    g.font = "11px Georgia, serif";
    let x = left,
      row = 0;
    return items.map(it => {
      const sw = it.kind === "dot" ? 16 : it.kind === "vline" ? 12 : 26;
      const w = sw + g.measureText(it.text).width;
      if (x > left && x + w > right) {
        x = left;
        row += 1;
      }
      const at = {
        ...it,
        x,
        row,
        sw
      };
      x += w + 14;
      return at;
    });
  }
  legend(placed) {
    const g = this.g;
    for (const it of placed) {
      const x = it.x,
        y = 12 + it.row * 17;
      g.strokeStyle = it.color;
      g.fillStyle = it.color;
      g.lineWidth = it.width || 2;
      g.setLineDash(it.dash || []);
      if (it.kind === "dot") {
        g.beginPath();
        g.arc(x + 7, y, 4, 0, 2 * Math.PI);
        g.fill();
      } else if (it.kind === "vline") {
        g.beginPath();
        g.moveTo(x + 5, y - 7);
        g.lineTo(x + 5, y + 7);
        g.stroke();
      } else {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 20, y);
        g.stroke();
      }
      g.setLineDash([]);
      this.label(it.text, x + it.sw, y + 4, {
        color: it.color
      });
    }
  }
  render({
    a,
    b,
    NH,
    NT,
    r,
    placed
  }) {
    const C = this.C;
    this.grid({
      yTicks: 4,
      edges: false
    }).axes({
      y: false
    });
    const N = NH + NT;
    // Posterior first, then the broken lines over it: with a flat prior the posterior
    // equals the rescaled likelihood, and with no flips it equals the prior, so a solid curve
    // drawn last would hide the curve it coincides with.
    this.curve(betaShape(r.pa, r.pb), {
      color: C.acc,
      width: 2.5,
      samples: 600
    });
    if (N > 0) this.curve(betaShape(NH + 1, NT + 1), {
      color: C.neg,
      width: 1.75,
      dash: [2, 3],
      samples: 400
    });
    this.curve(betaShape(a, b), {
      color: C.muted,
      width: 1.75,
      dash: [6, 4],
      samples: 400
    });
    if (N > 0) this.vline(r.mle, {
      color: C.neg,
      width: 1.25,
      dash: [3, 3]
    });
    this.vline(r.mean, {
      color: C.pos,
      width: 1.5
    });
    if (!Number.isNaN(r.map)) this.dot(r.map, 1, {
      color: C.acc,
      r: 4.5
    });
    const step = this.w < 400 ? 5 : 2;
    for (let k = 0; k <= 10; k += step) this.label((k / 10).toFixed(1), this.x(k / 10), this.bottom + 15, {
      align: "center"
    });
    this.label("θ = P(heads)", this.right, this.bottom + 28, {
      align: "right"
    });
    this.legend(placed);
    return this;
  }
}
const PRIORS = [{
  label: "uniform Beta(1, 1)",
  a: 1,
  b: 1
}, {
  label: "Beta(2, 2)",
  a: 2,
  b: 2
}, {
  label: "Beta(20, 20)",
  a: 20,
  b: 20
}];
const DATA = [{
  label: "lecture: 55 H, 45 T",
  NH: 55,
  NT: 45
}, {
  label: "3 H, 0 T",
  NH: 3,
  NT: 0
}, {
  label: "no flips",
  NH: 0,
  NT: 0
}];
function Slider({
  C,
  label,
  value,
  set,
  min,
  max
}) {
  return /*#__PURE__*/React.createElement("label", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flex: "1 1 200px",
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "3em"
    }
  }, label), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: min,
    max: max,
    step: "1",
    value: value,
    onChange: e => set(+e.target.value),
    "aria-label": label,
    style: {
      flex: 1,
      minWidth: "90px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "2.2em",
      textAlign: "right"
    }
  }, value));
}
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
  const [a, setA] = React.useState(2),
    [b, setB] = React.useState(2);
  const [NH, setNH] = React.useState(3),
    [NT, setNT] = React.useState(0);
  const ref = React.useRef(null),
    wrap = React.useRef(null);
  const width = useWidth(wrap);
  const r = betaCoin({
    a,
    b,
    NH,
    NT
  });
  const N = NH + NT;
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const items = [{
      text: "prior",
      color: C.muted,
      dash: [6, 4],
      width: 1.75
    }, ...(N > 0 ? [{
      text: "likelihood",
      color: C.neg,
      dash: [2, 3],
      width: 1.75
    }] : []), {
      text: "posterior",
      color: C.acc,
      width: 2.5
    }, ...(Number.isNaN(r.map) ? [] : [{
      text: "MAP",
      color: C.acc,
      kind: "dot"
    }]), ...(N > 0 ? [{
      text: "MLE",
      color: C.neg,
      kind: "vline",
      dash: [3, 3],
      width: 1.25
    }] : []), {
      text: "posterior mean",
      color: C.pos,
      kind: "vline",
      width: 1.5
    }];
    const placed = CoinPlot.legendRows(cv.getContext("2d"), items, 30, width - 16);
    const rows = 1 + Math.max(...placed.map(p => p.row));
    const plot = new CoinPlot(cv, C, width, 12 + rows * 17 + 6);
    cv.style.height = `${plot.h}px`;
    plot.render({
      a,
      b,
      NH,
      NT,
      r,
      placed
    });
  });
  const f = v => Number.isNaN(v) ? "undefined" : v.toFixed(3);
  const row = {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap"
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "A Beta prior on a coin's heads probability, the Bernoulli likelihood of the observed flips, and the Beta posterior they multiply into, with the MLE, MAP and posterior mean marked."), /*#__PURE__*/React.createElement(Predict, {
    stem: "The figure opens on 3 heads and 0 tails under Beta(2, 2), where the MAP reads 0.800. Keep the data and switch the prior to Beta(20, 20). Where does the MAP land?",
    choices: [{
      text: "Below 0.50"
    }, {
      text: "0.50 to 0.60",
      correct: true
    }, {
      text: "0.60 to 0.75"
    }, {
      text: "Above 0.75"
    }],
    why: "The MAP is 22/41 = 0.537, and the posterior mean 23/43 = 0.535. Beta(20, 20) carries 19 pseudo-heads and 19 pseudo-tails, so three real heads are a small push on 38 pseudo-flips. The prior is now Beta(20, 20): compare the readouts. The MLE is still 1.000, because it ignores the prior.",
    onReveal: () => {
      setA(20);
      setB(20);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "3em"
    }
  }, "prior"), PRIORS.map(p => /*#__PURE__*/React.createElement("button", _extends({
    key: p.label,
    type: "button"
  }, btn(a === p.a && b === p.b), {
    onClick: () => {
      setA(p.a);
      setB(p.b);
    }
  }), p.label))), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "3em"
    }
  }, "data"), DATA.map(d => /*#__PURE__*/React.createElement("button", _extends({
    key: d.label,
    type: "button"
  }, btn(NH === d.NH && NT === d.NT), {
    onClick: () => {
      setNH(d.NH);
      setNT(d.NT);
    }
  }), d.label))), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement(Slider, {
    C: C,
    label: "a",
    value: a,
    set: setA,
    min: 1,
    max: 40
  }), /*#__PURE__*/React.createElement(Slider, {
    C: C,
    label: "b",
    value: b,
    set: setB,
    min: 1,
    max: 40
  })), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement(Slider, {
    C: C,
    label: "heads",
    value: NH,
    set: setNH,
    min: 0,
    max: 100
  }), /*#__PURE__*/React.createElement(Slider, {
    C: C,
    label: "tails",
    value: NT,
    set: setNT,
    min: 0,
    max: 100
  })), /*#__PURE__*/React.createElement("div", {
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
      maxWidth: "100%"
    },
    "aria-label": `Prior Beta(${a}, ${b}), ${NH} heads and ${NT} tails, posterior Beta(${r.pa}, ${r.pb}) with mean ${r.mean.toFixed(3)}`
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      display: "flex",
      flexWrap: "wrap",
      columnGap: "18px",
      rowGap: "2px",
      whiteSpace: "nowrap"
    }
  }, /*#__PURE__*/React.createElement("span", null, "posterior Beta(", r.pa, ", ", r.pb, ")"), /*#__PURE__*/React.createElement("span", null, "MLE = ", f(r.mle)), /*#__PURE__*/React.createElement("span", null, "MAP = ", f(r.map)), /*#__PURE__*/React.createElement("span", null, "P(next heads) = ", f(r.mean))), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, "Curves are scaled to height 1; only their shapes compare. Orange dashed is the MLE, the blue dot the MAP, green the posterior mean (the chance the next flip is heads). Start at 3 H, 0 T, then raise heads and tails together and watch the prior stop mattering."));
}