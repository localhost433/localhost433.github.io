/* AUTO-GENERATED from split-gain.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { thresholdScan, entropy, condEntropy, h2 } from "@course/logic";

/* Choosing a threshold on one continuous feature by information gain (note 16).

   Twelve cars, weight in thousands of pounds, six with good mileage and six with bad. A
   threshold t splits them into weight < t and weight ≥ t. The strip under the cars is the gain
   at every t: it is flat between neighbouring weights, because moving t inside a gap moves no
   car, so only the 11 gaps matter.

   The right-hand panel is the binary entropy curve H(p), p the share of good cars. The parent
   sits at p = 1/2. Each child is a point on the curve at its own share, and H(Y | X ⋚ t) is the
   point on the chord between them at the parent's p, weighted by the children's sizes. The
   gain is the drop from the curve to the chord; the curve bends down, so the chord is never
   above it and the gain is never negative. */

const XS = [1.8, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0, 3.2, 3.5, 3.8, 4.1, 4.4];
const YS = [1, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0];
const DOM = [1.6, 4.6],
  WMAX = 640;
const SCAN = thresholdScan(XS, YS);
const BEST = SCAN.reduce((b, c) => c.gain > b.gain ? c : b);
const H0 = entropy([6, 6]);
function split(t) {
  const lo = [0, 0],
    hi = [0, 0];
  XS.forEach((x, i) => (x < t ? lo : hi)[YS[i]]++);
  return {
    lo,
    hi,
    gain: H0 - condEntropy([lo, hi].filter(c => c[0] + c[1] > 0))
  };
}
function LinePanel({
  C,
  width,
  t,
  answered
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const H = 200;
    const p = new Plot(cv, {
      width,
      height: H,
      pad: 34,
      padTop: 8,
      padRight: 10,
      xDomain: DOM,
      yDomain: [0, 1],
      colors: C
    });
    cv.style.height = `${H}px`;
    const g = p.g,
      base = 52,
      gTop = 94,
      gBot = p.bottom;
    const gy = v => gBot - v / 0.5 * (gBot - gTop);
    // cars on a line
    g.strokeStyle = C.muted;
    g.lineWidth = 1.25;
    g.beginPath();
    g.moveTo(p.left, base);
    g.lineTo(p.right, base);
    g.stroke();
    XS.forEach((x, i) => {
      const px = p.x(x),
        py = base - 14;
      g.fillStyle = YS[i] ? C.pos : C.neg;
      g.strokeStyle = C.bg;
      g.lineWidth = 1.25;
      g.beginPath();
      if (YS[i]) g.rect(px - 5, py - 5, 10, 10);else g.arc(px, py, 5.5, 0, 2 * Math.PI);
      g.fill();
      g.stroke();
      p.label(x.toFixed(1), px, base + 13, {
        align: "center",
        size: width < 420 ? 9 : 10
      });
    });
    for (const c of SCAN) {
      const strong = answered && c.boundary;
      g.strokeStyle = strong ? C.fg : C.muted;
      g.lineWidth = strong ? 1.75 : 1;
      g.beginPath();
      g.moveTo(p.x(c.t), base - 4);
      g.lineTo(p.x(c.t), base + 3);
      g.stroke();
    }
    // gain against t, a step function
    g.strokeStyle = C.border;
    g.lineWidth = 1;
    g.globalAlpha = 0.6;
    for (const v of [0.25, 0.5]) {
      g.beginPath();
      g.moveTo(p.left, gy(v));
      g.lineTo(p.right, gy(v));
      g.stroke();
    }
    g.globalAlpha = 1;
    g.strokeStyle = C.muted;
    g.lineWidth = 1.25;
    g.beginPath();
    g.moveTo(p.left, gBot);
    g.lineTo(p.right, gBot);
    g.stroke();
    const edges = [DOM[0], ...XS, DOM[1]];
    g.strokeStyle = C.acc;
    g.lineWidth = 2;
    g.beginPath();
    for (let j = 0; j + 1 < edges.length; j++) {
      const v = split((edges[j] + edges[j + 1]) / 2).gain;
      g.moveTo(p.x(edges[j]), gy(v));
      g.lineTo(p.x(edges[j + 1]), gy(v));
    }
    g.stroke();
    if (answered) p.label(`best: t = ${BEST.t.toFixed(2)}, ${BEST.gain.toFixed(3)} bits`, p.x(BEST.t) + 8, gy(BEST.gain) + 4, {
      size: 10,
      color: C.fg
    });
    p.label("gain (bits)", p.left + 4, gTop - 5, {
      size: 10
    });
    p.label("0.5", p.left - 4, gy(0.5) + 4, {
      align: "right",
      size: 10
    });
    p.label("0", p.left - 4, gBot + 4, {
      align: "right",
      size: 10
    });
    p.label("weight (1000 lb)", p.right, p.bottom + 16, {
      align: "right",
      size: 10
    });
    // the threshold
    g.strokeStyle = C.acc;
    g.lineWidth = 1.5;
    g.setLineDash([4, 3]);
    g.beginPath();
    g.moveTo(p.x(t), 8);
    g.lineTo(p.x(t), gBot);
    g.stroke();
    g.setLineDash([]);
    p.label("t", p.x(t) + 5, 18, {
      size: 11,
      color: C.acc
    });
    g.fillStyle = C.acc;
    g.beginPath();
    g.arc(p.x(t), gy(split(t).gain), 4, 0, 2 * Math.PI);
    g.fill();
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": `Twelve cars on a weight axis with the threshold at ${t.toFixed(2)} and the information gain at every threshold`
  });
}
function EntropyPanel({
  C,
  width,
  s
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = new Plot(cv, {
      width,
      height: width * 0.78,
      pad: 30,
      padTop: 12,
      padRight: 12,
      xDomain: [0, 1],
      yDomain: [0, 1.08],
      colors: C
    });
    cv.style.height = `${p.h}px`;
    p.grid({
      yTicks: 2,
      edges: false
    }).axes();
    p.curve(h2, {
      color: C.muted,
      width: 1.75
    });
    const n = c => c[0] + c[1],
      share = c => n(c) ? c[1] / n(c) : 0.5;
    const kids = [s.lo, s.hi].filter(c => n(c));
    const pts = kids.map(c => [share(c), h2(share(c))]);
    if (pts.length === 2) p.polyline(pts, {
      color: C.fg,
      width: 1.25,
      dash: [4, 3]
    });
    const cond = H0 - s.gain;
    p.polyline([[0.5, cond], [0.5, H0]], {
      color: C.acc,
      width: 3
    });
    kids.forEach((c, i) => p.dot(pts[i][0], pts[i][1], {
      color: C.fg,
      r: 4 + 0.35 * n(c)
    }));
    p.dot(0.5, H0, {
      color: C.muted,
      r: 4.5
    });
    p.dot(0.5, cond, {
      color: C.acc,
      r: 4.5
    });
    p.label("H(p)", p.x(0.02), p.y(1.02), {
      size: 11
    });
    p.label("gain", p.x(0.5) + 8, p.y((cond + H0) / 2) + 4, {
      size: 11,
      color: C.acc
    });
    for (const v of [0, 0.5, 1]) p.label(String(v), p.x(v), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("1", p.left - 4, p.y(1) + 4, {
      align: "right",
      size: 10
    });
    p.label("p = share good", p.right, p.bottom - 5, {
      align: "right",
      size: 10
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%",
      alignSelf: "center"
    },
    "aria-label": "The binary entropy curve with the parent, the two children and their weighted average"
  });
}
export default function SplitGain() {
  const C = useClassColors();
  const [t, setT] = React.useState(2.5);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 560;
  const lineW = narrow ? w : Math.round(w * 0.6),
    entW = narrow ? Math.min(w, 320) : w - lineW - 16;
  const s = split(t);
  const f = c => `${c[1]} good, ${c[0]} bad`;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Information gain of a threshold split on twelve cars by weight: the cars, the gain at every threshold, and the entropy curve with the parent, both children and the conditional entropy."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Twelve cars sorted by weight, six with good mileage. A threshold can go in any of the 11 gaps between neighbouring weights. Which gaps can hold the best split?",
    choices: [{
      text: "Any of the 11 gaps"
    }, {
      text: "The 5 gaps where the class changes",
      correct: true
    }, {
      text: "The 5 gaps nearest the middle weight"
    }],
    why: `The 5 gaps where the class changes. Inside a run of cars of one class, moving t one car along raises the gain toward one end of the run, so the best cut of the run is at an end, where the class changes. Here the best is t = ${BEST.t.toFixed(2)}, between the good 3.2 and the bad 3.5, with ${BEST.gain.toFixed(3)} bits; the class-change gaps are now drawn heavier.`,
    onReveal: () => {
      setAnswered(true);
      setT(BEST.t);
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
      minWidth: "1.2em"
    }
  }, "t"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: DOM[0] + 0.05,
    max: DOM[1] - 0.05,
    step: "0.01",
    value: t,
    onChange: e => setT(+e.target.value),
    "aria-label": "Threshold t on weight",
    style: {
      flex: "1 1 160px",
      minWidth: "120px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "3em"
    }
  }, t.toFixed(2))), /*#__PURE__*/React.createElement("div", {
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
  }, /*#__PURE__*/React.createElement(LinePanel, {
    C: C,
    width: lineW,
    t: t,
    answered: answered
  }), /*#__PURE__*/React.createElement(EntropyPanel, {
    C: C,
    width: entW,
    s: s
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
      color: C.pos
    }
  }, "\u25A0"), " good mileage"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.neg
    }
  }, "\u25CF"), " bad mileage"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.fg
    }
  }, "\u25CF"), " a child, sized by its count"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.acc
    }
  }, "\u25CF"), " H(Y | X \u22DA t)")), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, "weight < ", t.toFixed(2), ": ", f(s.lo), " \xA0|\xA0 weight \u2265 ", t.toFixed(2), ": ", f(s.hi), /*#__PURE__*/React.createElement("br", null), "H(Y) = ", H0.toFixed(3), ", H(Y | X \u22DA t) = ", (H0 - s.gain).toFixed(3), ", gain = ", s.gain.toFixed(3), " bits"));
}