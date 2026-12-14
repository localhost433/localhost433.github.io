/* AUTO-GENERATED from adaboost-stumps.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, useSteps, StepNav, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, adaboost, stumpPredict, boostScore } from "@course/logic";

/* AdaBoost with decision stumps, one round per click (note 18).

   Thirty points on the unit square, class +1 inside a circle of radius 0.3, no label noise. Left:
   round r's weights as point sizes, the stump fitted to them (dashed, each side shaded by the
   class it predicts), and the points that stump gets wrong ringed. Right: the weighted vote of
   stumps 1..r, shaded by its sign and darker where the vote is lopsided, with the points it gets
   wrong ringed. Below: each stump's weighted error and the vote's training error, drawn up to the
   current round.
   The previous stump's error under the new weights is shown only after the reader guesses it. */

const N = 30,
  R = 20,
  WMAX = 700,
  CELL = 6;
const disc = x => (x[0] - 0.5) ** 2 + (x[1] - 0.5) ** 2 < 0.3 ** 2 ? 1 : -1;
const pct = v => `${(100 * v).toFixed(1)}%`;
function frame(C, cv, width) {
  const p = new Plot(cv, {
    width,
    height: width,
    pad: 10,
    padTop: 10,
    padRight: 10,
    xDomain: [0, 1],
    yDomain: [0, 1],
    colors: C
  });
  cv.style.height = `${width}px`;
  return p;
}
function drawPoint(p, C, pt, r, ring) {
  const g = p.g,
    px = p.x(pt.x[0]),
    py = p.y(pt.x[1]);
  g.fillStyle = pt.y > 0 ? C.pos : C.neg;
  g.strokeStyle = C.bg;
  g.lineWidth = 1;
  g.beginPath();
  if (pt.y > 0) g.rect(px - r * 0.9, py - r * 0.9, 1.8 * r, 1.8 * r);else g.arc(px, py, r, 0, 2 * Math.PI);
  g.fill();
  g.stroke();
  if (ring) {
    g.strokeStyle = C.fg;
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(px, py, r + 3.5, 0, 2 * Math.PI);
    g.stroke();
  }
}
function circle(p, C) {
  const g = p.g;
  g.strokeStyle = C.fg;
  g.lineWidth = 1.1;
  g.setLineDash([5, 4]);
  g.globalAlpha = 0.6;
  g.beginPath();
  g.arc(p.x(0.5), p.y(0.5), (p.right - p.left) * 0.3, 0, 2 * Math.PI);
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 1;
}
function RoundPanel({
  C,
  width,
  pts,
  q
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = frame(C, cv, width),
      g = p.g,
      st = q.stump;
    const box = (lo, hi, s) => {
      g.fillStyle = s > 0 ? C.pos : C.neg;
      g.globalAlpha = 0.12;
      if (st.f === 0) g.fillRect(p.x(lo), p.top, p.x(hi) - p.x(lo), p.bottom - p.top);else g.fillRect(p.left, p.y(hi), p.right - p.left, p.y(lo) - p.y(hi));
      g.globalAlpha = 1;
    };
    const t = Math.min(1, Math.max(0, st.t));
    box(0, t, -st.s);
    box(t, 1, st.s);
    if (Number.isFinite(st.t)) {
      g.strokeStyle = C.acc;
      g.lineWidth = 2;
      g.setLineDash([6, 4]);
      g.beginPath();
      if (st.f === 0) {
        g.moveTo(p.x(t), p.top);
        g.lineTo(p.x(t), p.bottom);
      } else {
        g.moveTo(p.left, p.y(t));
        g.lineTo(p.right, p.y(t));
      }
      g.stroke();
      g.setLineDash([]);
    }
    circle(p, C);
    const order = pts.map((_, i) => i).sort((a, b) => q.w[b] - q.w[a]);
    for (const i of order) drawPoint(p, C, pts[i], Math.min(15, Math.max(1.8, 4.5 * Math.sqrt(q.w[i] * N))), q.miss[i]);
    g.strokeStyle = C.muted;
    g.lineWidth = 1;
    g.strokeRect(p.left, p.top, p.right - p.left, p.bottom - p.top);
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": `Round weights as point sizes and the stump fitted to them; ${q.miss.filter(Boolean).length} points on its wrong side`
  });
}
function VotePanel({
  C,
  width,
  pts,
  rounds,
  r,
  cells
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = frame(C, cv, width),
      g = p.g;
    const sumA = rounds.slice(0, r).reduce((a, q) => a + q.alpha, 0);
    cells.list.forEach((c, i) => {
      let s = 0;
      for (let k = 0; k < r; k++) s += rounds[k].alpha * cells.h[k][i];
      const m = Math.abs(s) / sumA;
      g.fillStyle = s > 0 ? C.pos : s < 0 ? C.neg : C.mid;
      g.globalAlpha = 0.08 + 0.32 * Math.min(1, 2.5 * m);
      g.fillRect(c.px, c.py, c.w, c.h);
    });
    g.globalAlpha = 1;
    circle(p, C);
    for (const pt of pts) drawPoint(p, C, pt, 3.4, Math.sign(boostScore(rounds, r, pt.x)) !== pt.y);
    g.strokeStyle = C.muted;
    g.lineWidth = 1;
    g.strokeRect(p.left, p.top, p.right - p.left, p.bottom - p.top);
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": `Weighted vote of the first ${r} stumps; training error ${pct(rounds[r - 1].trainErr)}`
  });
}
function StripPanel({
  C,
  width,
  rounds,
  r
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const height = 150;
    const p = new Plot(cv, {
      width,
      height,
      pad: 40,
      padTop: 12,
      padRight: 12,
      xDomain: [0.5, R + 0.5],
      yDomain: [0, 0.55],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: 2,
      edges: false
    }).axes();
    p.band(r - 0.5, r + 0.5, {
      color: C.acc,
      alpha: 0.1
    });
    const g = p.g;
    rounds.slice(0, r).forEach((q, k) => {
      g.fillStyle = C.muted;
      g.globalAlpha = 0.5;
      const x0 = p.x(k + 1 - 0.3),
        x1 = p.x(k + 1 + 0.3);
      g.fillRect(x0, p.y(q.eps), x1 - x0, p.y(0) - p.y(q.eps));
    });
    g.globalAlpha = 1;
    p.polyline([[0.5, 0.5], [R + 0.5, 0.5]], {
      color: C.muted,
      width: 1.25,
      dash: [5, 4]
    });
    p.label("coin flip", p.right - 2, p.y(0.5) - 5, {
      align: "right",
      size: 10,
      color: C.muted
    });
    p.polyline(rounds.slice(0, r).map((q, k) => [k + 1, q.trainErr]), {
      color: C.acc,
      width: 2
    });
    p.dot(r, rounds[r - 1].trainErr, {
      color: C.acc,
      r: 4
    });
    for (const v of [0, 0.25, 0.5]) p.label(`${Math.round(v * 100)}%`, p.left - 4, p.y(v) + 4, {
      align: "right",
      size: 10
    });
    for (const k of [1, 5, 10, 15, 20]) p.label(String(k), p.x(k), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("round r", (p.left + p.right) / 2, p.bottom + 29, {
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
    "aria-label": "Each stump's weighted error as bars and the vote's training error as a line, round by round"
  });
}
export default function AdaboostStumps() {
  const C = useClassColors();
  const [seed, setSeed] = React.useState(1);
  const [answered, setAnswered] = React.useState(false);
  const s = useSteps(R);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 560;
  const sq = narrow ? Math.min(w, 360) : Math.min(340, Math.floor((w - 16) / 2));
  const {
    pts,
    rounds
  } = React.useMemo(() => {
    const r = rng(seed * 97 + 5);
    const pts = Array.from({
      length: N
    }, () => {
      const x = [0.05 + 0.9 * r(), 0.05 + 0.9 * r()];
      return {
        x,
        y: disc(x)
      };
    });
    return {
      pts,
      rounds: adaboost(pts, R)
    };
  }, [seed]);
  const cells = React.useMemo(() => {
    const inner = sq - 20,
      list = [];
    for (let py = 10; py < 10 + inner; py += CELL) {
      for (let px = 10; px < 10 + inner; px += CELL) {
        const cw = Math.min(CELL, 10 + inner - px),
          ch = Math.min(CELL, 10 + inner - py);
        list.push({
          px,
          py,
          w: cw,
          h: ch,
          x: [(px + cw / 2 - 10) / inner, 1 - (py + ch / 2 - 10) / inner]
        });
      }
    }
    return {
      list,
      h: rounds.map(q => list.map(c => stumpPredict(q.stump, c.x)))
    };
  }, [rounds, sq]);
  const rr = Math.min(s.i + 1, rounds.length),
    q = rounds[rr - 1];
  const prevOnNew = rr > 1 ? q.w.reduce((a, wi, i) => a + (rounds[rr - 2].miss[i] ? wi : 0), 0) : null;
  const wrong = Math.round(q.trainErr * N);
  const feat = q.stump.f === 0 ? /*#__PURE__*/React.createElement(React.Fragment, null, "x", /*#__PURE__*/React.createElement("sub", null, "1")) : /*#__PURE__*/React.createElement(React.Fragment, null, "x", /*#__PURE__*/React.createElement("sub", null, "2"));
  const rule = Number.isFinite(q.stump.t) ? /*#__PURE__*/React.createElement(React.Fragment, null, "+1 where ", feat, " ", q.stump.s > 0 ? "≥" : "<", " ", q.stump.t.toFixed(2)) : /*#__PURE__*/React.createElement(React.Fragment, null, q.stump.s > 0 ? "+1" : "−1", " everywhere");
  const row = {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap"
  };
  const head = {
    ...labelStyle(C),
    textAlign: "center",
    margin: "0 0 4px"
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
  }, "AdaBoost with decision stumps on thirty points inside and outside a circle, one round per click: the weights each stump is fitted to, the stump and its mistakes, the weighted vote of the stumps so far, and each stump's weighted error beside the vote's training error."), /*#__PURE__*/React.createElement(Predict, {
    stem: "A stump has weighted error $\\epsilon_r$ on its round's weights. AdaBoost then reweights the points. Under the new weights, what is that same stump's weighted error?",
    choices: [{
      text: "Still $\\epsilon_r$, since the stump has not changed"
    }, {
      text: "Exactly 1/2, whatever the value of $\\epsilon_r$",
      correct: true
    }, {
      text: "Above 1/2, since its mistakes now weigh most"
    }],
    why: "Exactly 1/2. The update multiplies the weight on its mistakes by $e^{\\alpha_r} = \\sqrt{(1-\\epsilon_r)/\\epsilon_r}$ and the weight on the rest by $e^{-\\alpha_r}$, so both groups end up holding $\\sqrt{\\epsilon_r(1-\\epsilon_r)}$ before normalizing. From round 2 on, the readout gives the previous stump's error under the current weights.",
    onReveal: () => {
      setAnswered(true);
      s.set(1);
    }
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: Array.from({
      length: R
    }, (_, k) => `Round ${k + 1} of ${R}`)
  }), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setSeed(v => v + 1)
  }), "new sample")), /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      width: "100%",
      maxWidth: WMAX,
      alignSelf: "center",
      display: "flex",
      flexDirection: narrow ? "column" : "row",
      gap: "16px",
      alignItems: "center",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: head
  }, "round ", rr, ": its weights and stump ", rr), /*#__PURE__*/React.createElement(RoundPanel, {
    C: C,
    width: sq,
    pts: pts,
    q: q
  })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("p", {
    style: head
  }, "weighted vote of stumps 1 to ", rr), /*#__PURE__*/React.createElement(VotePanel, {
    C: C,
    width: sq,
    pts: pts,
    rounds: rounds,
    r: rr,
    cells: cells
  }))), /*#__PURE__*/React.createElement("div", {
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
  }, "\u25A0"), " class +1 (inside)"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.neg
    }
  }, "\u25CF"), " class \u22121"), /*#__PURE__*/React.createElement("span", null, "\u25CB ring: wrong side"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.acc
    }
  }, "- -"), " stump"), /*#__PURE__*/React.createElement("span", null, "point size: weight")), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, "stump ", rr, ": ", rule, /*#__PURE__*/React.createElement("br", null), "\u03B5 = ", pct(q.eps), ", say \u03B1 = ", q.alpha.toFixed(2), /*#__PURE__*/React.createElement("br", null), "vote: ", wrong, " of ", N, " points wrong", answered && prevOnNew != null ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("br", null), "stump ", rr - 1, " on these weights: ", pct(prevOnNew)) : null), /*#__PURE__*/React.createElement("div", {
    style: {
      width: "100%",
      maxWidth: WMAX,
      alignSelf: "center"
    }
  }, /*#__PURE__*/React.createElement(StripPanel, {
    C: C,
    width: Math.min(w, WMAX),
    rounds: rounds,
    r: rr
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
  }, "\u25A0"), " stump's weighted error \u03B5"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.acc
    }
  }, "\u2015"), " vote's training error")));
}