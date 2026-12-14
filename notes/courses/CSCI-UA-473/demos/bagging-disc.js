/* AUTO-GENERATED from bagging-disc.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, noisySample, growTree, treeError, growForest, forestTable, forestErrCurve, oobErrCurve, treeLeaves } from "@course/logic";

/* Bagged decision trees on a disc (note 17).

   200 training points on the unit square, class 1 inside a circle of radius 0.35, one label in
   ten flipped, so no rule can beat 10% error. 200 trees are grown to full depth, each on its own
   bootstrap sample. The left panel shades each spot by the share of the first B trees that vote
   class 1 there; "one tree" swaps in a single tree grown on the whole training set. The right
   panel is the error against B on 2,000 fresh points, with the single tree's error and the 10%
   floor as reference lines, and optionally the out-of-bag estimate. The curves are drawn only up
   to the current B, so the shape is not given away before the reader drags or guesses. */

const N = 200,
  NTEST = 2000,
  FLIP = 0.1,
  BMAX = 200,
  WMAX = 700,
  CELL = 5;
const disc = x => (x[0] - 0.5) ** 2 + (x[1] - 0.5) ** 2 < 0.35 ** 2 ? 1 : 0;
const pct = v => `${(100 * v).toFixed(1)}%`;
function MapPanel({
  C,
  width,
  sim,
  B,
  single
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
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
    const g = p.g;
    if (single) {
      g.globalAlpha = 0.28;
      for (const l of treeLeaves(sim.full)) {
        g.fillStyle = l.y ? C.pos : C.neg;
        g.fillRect(p.x(l.box[0][0]), p.y(l.box[1][1]), p.x(l.box[0][1]) - p.x(l.box[0][0]), p.y(l.box[1][0]) - p.y(l.box[1][1]));
      }
    } else {
      const {
        cells,
        table
      } = sim.grid;
      cells.forEach((c, i) => {
        let ones = 0;
        for (let b = 0; b < B; b++) ones += table.vote[b][i];
        const s = ones / B;
        g.globalAlpha = 0.06 + 0.5 * Math.abs(s - 0.5);
        g.fillStyle = s > 0.5 ? C.pos : s < 0.5 ? C.neg : C.mid;
        g.fillRect(c.px, c.py, c.w, c.h);
      });
    }
    g.globalAlpha = 1;
    g.strokeStyle = C.fg;
    g.lineWidth = 1.25;
    g.setLineDash([5, 4]);
    g.beginPath();
    g.arc(p.x(0.5), p.y(0.5), (p.right - p.left) * 0.35, 0, 2 * Math.PI);
    g.stroke();
    g.setLineDash([]);
    for (const pt of sim.train) {
      const px = p.x(pt.x[0]),
        py = p.y(pt.x[1]);
      g.fillStyle = pt.y ? C.pos : C.neg;
      g.strokeStyle = C.bg;
      g.lineWidth = 1;
      g.beginPath();
      if (pt.y) g.rect(px - 2.6, py - 2.6, 5.2, 5.2);else g.arc(px, py, 2.9, 0, 2 * Math.PI);
      g.fill();
      g.stroke();
    }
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
    "aria-label": single ? "Regions of one tree grown on the whole training set" : `Share of the first ${B} bagged trees voting class 1 at each spot`
  });
}
function ErrPanel({
  C,
  width,
  height,
  sim,
  B,
  oob
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = new Plot(cv, {
      width,
      height,
      pad: 40,
      padTop: 12,
      padRight: 12,
      xDomain: [0, BMAX],
      yDomain: [0, 0.4],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: 4,
      edges: false
    }).axes();
    const flat = (v, color, label) => {
      p.polyline([[0, v], [BMAX, v]], {
        color,
        width: 1.25,
        dash: [5, 4]
      });
      p.label(label, p.right - 2, p.y(v) - 5, {
        align: "right",
        size: 10,
        color
      });
    };
    flat(sim.singleErr, C.muted, "one tree");
    flat(FLIP, C.muted, "best possible");
    const line = (ys, color, w) => p.polyline(ys.slice(0, B).map((v, b) => [b + 1, v]).filter(([, v]) => !Number.isNaN(v)), {
      color,
      width: w
    });
    if (oob) line(sim.oob, C.fg, 1.25);
    line(sim.test, C.acc, 2);
    p.vline(B, {
      color: C.fg,
      width: 1,
      dash: [2, 3]
    });
    p.dot(B, sim.test[B - 1], {
      color: C.acc,
      r: 4
    });
    for (const v of [0, 0.1, 0.2, 0.3, 0.4]) p.label(`${Math.round(v * 100)}%`, p.left - 4, p.y(v) + 4, {
      align: "right",
      size: 10
    });
    for (const v of [1, 50, 100, 150, 200]) p.label(String(v), p.x(v), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("number of trees B", (p.left + p.right) / 2, p.bottom + 29, {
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
    "aria-label": `Test error against the number of bagged trees; at B = ${B}, ${pct(sim.test[B - 1])}`
  });
}
export default function BaggingDisc() {
  const C = useClassColors();
  const [B, setB] = React.useState(1);
  const [seed, setSeed] = React.useState(2);
  const [single, setSingle] = React.useState(false);
  const [oob, setOob] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 560;
  const mapW = narrow ? Math.min(w, 380) : Math.round(w * 0.48);
  const errW = narrow ? Math.min(w, 400) : w - mapW - 16;
  const sim = React.useMemo(() => {
    const r = rng(seed * 101 + 3);
    const train = noisySample(disc, N, FLIP, r),
      test = noisySample(disc, NTEST, FLIP, r);
    const forest = growForest(train, BMAX, {}, r);
    const full = growTree(train, {
      maxDepth: 30
    });
    const t = forestTable(forest.trees, test.map(q => q.x));
    const tt = forestTable(forest.trees, train.map(q => q.x));
    return {
      train,
      full,
      forest,
      singleErr: treeError(full, test),
      test: forestErrCurve(t, test.map(q => q.y)),
      oob: oobErrCurve(tt, forest.inBag, train.map(q => q.y))
    };
  }, [seed]);
  const grid = React.useMemo(() => {
    const inner = mapW - 20,
      cells = [],
      xs = [];
    for (let py = 10; py < 10 + inner; py += CELL) {
      for (let px = 10; px < 10 + inner; px += CELL) {
        const cw = Math.min(CELL, 10 + inner - px),
          ch = Math.min(CELL, 10 + inner - py);
        cells.push({
          px,
          py,
          w: cw,
          h: ch
        });
        xs.push([(px + cw / 2 - 10) / inner, 1 - (py + ch / 2 - 10) / inner]);
      }
    }
    return {
      cells,
      table: forestTable(sim.forest.trees, xs)
    };
  }, [sim, mapW]);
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
  }, "Bagged decision trees on a disc with one label in ten flipped: the share of trees voting class 1 at each spot, and the test error against the number of trees, with one tree's error, the best possible error and the out-of-bag estimate."), /*#__PURE__*/React.createElement(Predict, {
    stem: "One deep tree misses about 21% of fresh points here, and no rule can do better than 10%. Bag more and more trees, from 1 up to 200. What does the test error do?",
    choices: [{
      text: "It keeps falling toward the best possible 10%"
    }, {
      text: "It falls at first, then levels off well above 10%",
      correct: true
    }, {
      text: "It falls at first, then climbs as the forest overfits"
    }],
    why: `It falls, then levels off: ${pct(sim.test[0])} with one bagged tree, ${pct(sim.test[24])} at 25 and ${pct(sim.test[BMAX - 1])} at 200. Adding trees only averages away the part of the error that differs from tree to tree. What the trees share, because they all come from the same 200 points, stays, so the curve flattens above 10%, and it does not climb back up either.`,
    onReveal: () => setB(BMAX)
  }), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "1.4em"
    }
  }, "B"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: "1",
    max: BMAX,
    step: "1",
    value: B,
    onChange: e => setB(+e.target.value),
    "aria-label": "Number of bagged trees",
    style: {
      flex: "1 1 160px",
      minWidth: "120px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "2.2em"
    }
  }, B)), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(single), {
    onClick: () => setSingle(v => !v)
  }), "one tree"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(oob), {
    onClick: () => setOob(v => !v)
  }), "out-of-bag error"), /*#__PURE__*/React.createElement("button", _extends({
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
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement(MapPanel, {
    C: C,
    width: mapW,
    sim: {
      ...sim,
      grid
    },
    B: B,
    single: single
  }), /*#__PURE__*/React.createElement(ErrPanel, {
    C: C,
    width: errW,
    height: narrow ? 200 : Math.round(mapW * 0.8),
    sim: sim,
    B: B,
    oob: oob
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
      color: C.neg
    }
  }, "\u25CF"), " class 0"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.pos
    }
  }, "\u25A0"), " class 1"), /*#__PURE__*/React.createElement("span", null, "- - true circle"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.acc
    }
  }, "\u2015"), " bagged test error"), oob && /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.fg
    }
  }, "\u2015"), " out-of-bag error")), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, B, " bagged ", B === 1 ? "tree" : "trees", ": test error ", pct(sim.test[B - 1]), oob ? `, out-of-bag ${Number.isNaN(sim.oob[B - 1]) ? "n/a" : pct(sim.oob[B - 1])}` : "", /*#__PURE__*/React.createElement("br", null), "one tree on all 200 points: ", pct(sim.singleErr)), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.5
    }
  }, "Darker shading means the trees agree more; a pale spot is one where they split close to evenly. Test error is measured on 2,000 fresh points drawn and flipped the same way."));
}