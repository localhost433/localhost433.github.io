/* AUTO-GENERATED from hoeffding-bin.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, HistogramPlot, Predict } from "@course";
import { rng, sampleNus, missRate, hoeffding } from "@course/logic";

/* The bin experiment with the bound drawn on top of it. Two claims from note 04 are
   checkable here rather than takeable on faith: the bound never moves when you drag
   mu, and the exponent is eps^2 N, so halving eps costs four times the data. */

const TRIALS = 500;
const W = 620,
  H = 240;
class BinPlot extends HistogramPlot {
  constructor(canvas, colors) {
    super(canvas, {
      width: W,
      height: H,
      pad: 30,
      padTop: 26,
      padRight: 12,
      xDomain: [0, 1],
      yDomain: [0, 1],
      colors
    });
  }
  render({
    nus,
    mu,
    eps
  }) {
    const C = this.C;
    // everything inside the band is a sample that did not miss
    this.band(Math.max(0, mu - eps), Math.min(1, mu + eps), {
      color: C.acc,
      alpha: 0.14
    });
    this.bins(nus, {
      bins: 40,
      inside: v => Math.abs(v - mu) <= eps
    });
    this.axes({
      y: false
    });
    // mu is fixed and unknown; the randomness lives in the sample, so mu gets a hard rule
    this.vline(mu, {
      color: C.fg,
      width: 2
    });
    // the label sits in the top pad, clear of the tallest bar
    this.label("μ", this.x(mu), this.top - 7, {
      color: C.fg,
      align: "center"
    });
    this.label("ν = 0", this.left, this.bottom + 15);
    this.label("ν = 1", this.right, this.bottom + 15, {
      align: "right"
    });
    return this;
  }
}
export default function App() {
  const C = useClassColors();
  const [mu, setMu] = React.useState(0.35);
  const [N, setN] = React.useState(100);
  const [eps, setEps] = React.useState(0.1);
  const [seed, setSeed] = React.useState(4);
  const [shown, setShown] = React.useState(false);
  const ref = React.useRef(null);
  const nus = React.useMemo(() => sampleNus(mu, N, TRIALS, rng(seed)), [mu, N, seed]);
  const bound = hoeffding(eps, N);
  const miss = missRate(nus, mu, eps);
  React.useEffect(() => {
    if (ref.current) new BinPlot(ref.current, C).render({
      nus,
      mu,
      eps
    });
  });
  const slider = props => /*#__PURE__*/React.createElement("input", _extends({
    type: "range"
  }, props, {
    style: {
      flex: "1 1 140px",
      minWidth: "120px",
      accentColor: C.acc
    }
  }));
  const row = (label, node, read) => /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "10px"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "2.5em"
    }
  }, label), node, /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "5em"
    }
  }, read));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Bin experiment: the distribution of the sample fraction nu around the true fraction mu, with the Hoeffding bound."), /*#__PURE__*/React.createElement(Predict, {
    stem: "The bin has \u03BC = 0.35 red, and each sample is N = 100 balls. Of 500 such samples, roughly how many land more than \u03B5 = 0.10 away from \u03BC?",
    choices: [{
      text: "About half of them"
    }, {
      text: "About a quarter of them"
    }, {
      text: "A few percent of them",
      correct: true
    }, {
      text: "Essentially none of them"
    }],
    why: "A few percent. The first draw has 11 of 500 (2.2%), and across redraws it stays between 4 and 24 of 500 (0.8% to 4.8%); the exact probability is 2.7%. The bound you are about to meet, 2e^(\u22122\u03B5\xB2N) = 0.27, allows up to 27%, so it holds with a lot of room. Drag N, \u03B5 and \u03BC now and watch the orange bars.",
    onReveal: () => setShown(true)
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "6px"
    }
  }, row("μ", slider({
    min: 0.05,
    max: 0.95,
    step: 0.01,
    value: mu,
    "aria-label": "True fraction mu",
    onChange: e => setMu(+e.target.value)
  }), "μ = " + mu.toFixed(2)), row("N", slider({
    min: 10,
    max: 1000,
    step: 10,
    value: N,
    "aria-label": "Sample size N",
    onChange: e => setN(+e.target.value)
  }), "N = " + N), row("ε", slider({
    min: 0.02,
    max: 0.3,
    step: 0.01,
    value: eps,
    "aria-label": "Tolerance epsilon",
    onChange: e => setEps(+e.target.value)
  }), "ε = " + eps.toFixed(2))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "8px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setSeed(s => s + 1)
  }), "Resample"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => {
      setEps(0.1);
      setN(250);
    }
  }), "\u03B5 = 0.10, N = 250"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => {
      setEps(0.05);
      setN(1000);
    }
  }), "half \u03B5, 4\xD7 N")), !shown ? /*#__PURE__*/React.createElement("div", {
    style: {
      ...labelStyle(C),
      width: "100%",
      maxWidth: W,
      aspectRatio: `${W} / ${H}`,
      alignSelf: "center",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      padding: "0 16px",
      border: `1px dashed ${C.border}`,
      borderRadius: "4px",
      boxSizing: "border-box"
    }
  }, "The 500 samples appear once you have made a guess.") : null, /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      width: "100%",
      maxWidth: W,
      aspectRatio: `${W} / ${H}`,
      alignSelf: "center",
      display: shown ? "block" : "none"
    },
    "aria-label": `Histogram of nu over ${TRIALS} samples; ${(miss * 100).toFixed(1)} percent missed by more than epsilon, against a bound of ${(bound * 100).toFixed(1)} percent`
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      display: shown ? "block" : "none"
    }
  }, "bound 2e^(\u22122\u03B5\xB2N) = ", bound < 1e-4 ? bound.toExponential(1) : bound.toFixed(4), "  |  observed miss rate = ", miss.toFixed(4)), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5,
      display: shown ? "block" : "none"
    }
  }, "Blue bars are samples within \u03B5 of \u03BC (the shaded band); orange bars missed it. Drag \u03BC: the histogram slides but the bound stays put. Then try the two presets in turn: halving \u03B5 and quadrupling N gives the same bound."));
}