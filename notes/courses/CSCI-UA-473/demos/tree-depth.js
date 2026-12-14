/* AUTO-GENERATED from tree-depth.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, noisySample, TREE_TRUTHS, growTree, treeError, treeLeaves, treeSplits } from "@course/logic";

/* A greedy decision tree grown one level deeper at a time (note 16).

   300 training points on the unit square, labelled by one of three rules and then one label in
   twelve flipped. Each split is a threshold on x1 or x2, chosen by information gain; each leaf is
   a rectangle, shaded with its majority class. Earlier splits are drawn heavier. The chart is
   the error against the depth limit, on the training points and on 2,000 fresh points.

   The presets: boxes is two rectangles, a shape a tree draws exactly; xor is a 2 × 2
   checkerboard, where no single first split tells the classes apart, so the greedy choice of a
   first split is nearly arbitrary; diagonal is the line x2 = x1, which axis-parallel splits can
   only approximate with a staircase. */

const NTRAIN = 300,
  NTEST = 2000,
  FLIP = 0.08,
  DMAX = 12,
  WMAX = 700;
const PRESETS = {
  boxes: "boxes",
  xor: "xor",
  diagonal: "diagonal"
};
const pct = v => `${(100 * v).toFixed(1)}%`;
function PartitionPlot({
  C,
  width,
  tree,
  train
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = new Plot(cv, {
      width,
      height: width,
      pad: 24,
      padTop: 8,
      padRight: 8,
      xDomain: [0, 1],
      yDomain: [0, 1],
      colors: C
    });
    cv.style.height = `${width}px`;
    const g = p.g;
    g.globalAlpha = 0.15;
    for (const l of treeLeaves(tree)) {
      g.fillStyle = l.y ? C.pos : C.neg;
      g.fillRect(p.x(l.box[0][0]), p.y(l.box[1][1]), p.x(l.box[0][1]) - p.x(l.box[0][0]), p.y(l.box[1][0]) - p.y(l.box[1][1]));
    }
    g.globalAlpha = 1;
    for (const pt of train) {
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
    for (const s of treeSplits(tree)) {
      g.strokeStyle = C.fg;
      g.lineWidth = Math.max(0.75, 3 - 0.5 * s.depth);
      g.globalAlpha = Math.max(0.45, 1 - 0.1 * s.depth);
      g.beginPath();
      if (s.f === 0) {
        g.moveTo(p.x(s.t), p.y(s.from));
        g.lineTo(p.x(s.t), p.y(s.to));
      } else {
        g.moveTo(p.x(s.from), p.y(s.t));
        g.lineTo(p.x(s.to), p.y(s.t));
      }
      g.stroke();
    }
    g.globalAlpha = 1;
    g.strokeStyle = C.muted;
    g.lineWidth = 1;
    g.strokeRect(p.left, p.top, p.right - p.left, p.bottom - p.top);
    p.label("x1", p.right, p.bottom + 16, {
      align: "right",
      size: 11
    });
    p.label("x2", p.left - 6, p.top + 10, {
      align: "right",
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
    "aria-label": `Partition of the unit square drawn by a tree with ${treeLeaves(tree).length} leaves`
  });
}
function DepthChart({
  C,
  width,
  height,
  curves,
  depth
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
      padRight: 10,
      xDomain: [0, DMAX],
      yDomain: [0, 0.6],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: 3,
      edges: false
    }).axes();
    const xs = curves.train.map((_, d) => d);
    p.polyline(xs.map(d => [d, curves.train[d]]), {
      color: C.muted,
      width: 2,
      dash: [5, 4]
    });
    p.polyline(xs.map(d => [d, curves.test[d]]), {
      color: C.acc,
      width: 2
    });
    p.vline(depth, {
      color: C.fg,
      width: 1,
      dash: [2, 3]
    });
    p.dot(depth, curves.test[depth], {
      color: C.acc,
      r: 4
    });
    p.dot(depth, curves.train[depth], {
      color: C.muted,
      r: 3.5
    });
    for (const v of [0, 0.2, 0.4, 0.6]) p.label(`${Math.round(v * 100)}%`, p.left - 4, p.y(v) + 4, {
      align: "right",
      size: 10
    });
    for (let d = 0; d <= DMAX; d += 2) p.label(String(d), p.x(d), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("depth limit", (p.left + p.right) / 2, p.bottom + 29, {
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
    "aria-label": `Training and test error against the depth limit; at depth ${depth}, training ${pct(curves.train[depth])}, test ${pct(curves.test[depth])}`
  });
}
export default function TreeDepth() {
  const C = useClassColors();
  const [preset, setPreset] = React.useState("boxes");
  const [depth, setDepth] = React.useState(2);
  const [seed, setSeed] = React.useState(1);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 560;
  const plotW = narrow ? Math.min(w, 400) : Math.round(w * 0.52);
  const chartW = narrow ? Math.min(w, 400) : w - plotW - 16;
  const sim = React.useMemo(() => {
    const r = rng(seed * 31 + 7),
      truth = TREE_TRUTHS[preset];
    const train = noisySample(truth, NTRAIN, FLIP, r),
      test = noisySample(truth, NTEST, FLIP, r);
    const trees = Array.from({
      length: DMAX + 1
    }, (_, d) => growTree(train, {
      maxDepth: d
    }));
    return {
      train,
      trees,
      curves: {
        train: trees.map(t => treeError(t, train)),
        test: trees.map(t => treeError(t, test))
      }
    };
  }, [preset, seed]);
  const tree = sim.trees[depth];
  const root = sim.trees[DMAX];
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
  }, "A greedy decision tree with a depth limit: the partition of the plane it draws, and the training and test error at every depth from 0 to 12."), /*#__PURE__*/React.createElement(Predict, {
    stem: "On the boxes data, raise the depth limit from 1 to 12. What does the error on fresh points do?",
    choices: [{
      text: "It keeps falling all the way to 12"
    }, {
      text: "It falls for a while, then rises again",
      correct: true
    }, {
      text: "It stays close to its value at depth 1"
    }],
    why: "It falls, then rises. On the default sample the test error drops from 38.0% at depth 1 to 9.7% at depth 4 and climbs back to 18.0% by depth 12, while the training error falls to 0.7%: the deep tree carves out a small rectangle around each flipped label. Eight samples all showed the same shape, with the lowest test error at depth 4 or 5.",
    onReveal: () => {
      setPreset("boxes");
      setDepth(DMAX);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "3.2em"
    }
  }, "data"), Object.keys(PRESETS).map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(preset === k), {
    onClick: () => setPreset(k)
  }), PRESETS[k])), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setSeed(v => v + 1)
  }), "new sample")), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "3.2em"
    }
  }, "depth"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: "0",
    max: DMAX,
    step: "1",
    value: depth,
    onChange: e => setDepth(+e.target.value),
    "aria-label": "Maximum depth of the tree",
    style: {
      flex: "1 1 160px",
      minWidth: "120px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "2em"
    }
  }, depth)), /*#__PURE__*/React.createElement("div", {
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
  }, /*#__PURE__*/React.createElement(PartitionPlot, {
    C: C,
    width: plotW,
    tree: tree,
    train: sim.train
  }), /*#__PURE__*/React.createElement(DepthChart, {
    C: C,
    width: chartW,
    height: narrow ? 170 : Math.round(plotW * 0.7),
    curves: sim.curves,
    depth: depth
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
  }, "\u25A0"), " class 1"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.acc
    }
  }, "\u2015"), " test error"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, "- -"), " training error")), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, "depth ", depth, ": ", treeLeaves(tree).length, " leaves, training error ", pct(sim.curves.train[depth]), ", test error ", pct(sim.curves.test[depth]), /*#__PURE__*/React.createElement("br", null), root.leaf ? "no split" : `first split: x${root.f + 1} < ${root.t.toFixed(2)}, gain ${root.gain.toFixed(3)} bits`));
}