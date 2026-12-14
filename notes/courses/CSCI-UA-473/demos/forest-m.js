/* AUTO-GENERATED from forest-m.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, copiesSample, growForest, forestTable, forestErrCurve, meanTreeError, treeDisagreement } from "@course/logic";

/* Random forests against bagging as the number of features tried per node, m, changes (note 17).

   Ten features: five that decide the class (it is 1 when they sum to more than 2.5) and a noisy
   copy of each, with one label in twenty flipped. For every m from 1 to 10 a forest of 100 trees
   is grown on the same 200 training points; m = 10 tries every feature at every node, which is
   plain bagging. Forests are grown one m per tick so the page stays responsive, the chosen m
   first, then bagging, then the rest.

   Left: the forest's test error against the number of trees for the chosen m, with bagging
   dashed for reference. Right: for every m grown so far, the forest's error at 100 trees, the
   average error of its trees taken one at a time, and how often two of its trees disagree. The
   comparison with bagging and the forest-error series stay hidden until the reader guesses. */

const N = 200,
  NTEST = 1500,
  FLIP = 0.05,
  B = 100,
  P = 10,
  WMAX = 700;
const MS = Array.from({
  length: P
}, (_, i) => i + 1);
const pct = v => `${(100 * v).toFixed(1)}%`;
function CurvePanel({
  C,
  width,
  height,
  res,
  m,
  answered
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
      xDomain: [0, B],
      yDomain: [0, 0.45],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: 3,
      edges: false
    }).axes();
    const line = (ys, color, w, dash) => p.polyline(ys.map((v, b) => [b + 1, v]), {
      color,
      width: w,
      dash
    });
    if (answered && res[P] && m !== P) line(res[P].curve, C.muted, 1.75, [5, 4]);
    if (res[m]) line(res[m].curve, C.acc, 2);
    for (const v of [0, 0.15, 0.3, 0.45]) p.label(`${Math.round(v * 100)}%`, p.left - 4, p.y(v) + 4, {
      align: "right",
      size: 10
    });
    for (const v of [1, 25, 50, 75, 100]) p.label(String(v), p.x(v), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("number of trees", (p.left + p.right) / 2, p.bottom + 29, {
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
    "aria-label": `Test error against the number of trees for m = ${m}${res[m] ? `, ${pct(res[m].curve[B - 1])} at 100 trees` : ""}`
  });
}
function ByMPanel({
  C,
  width,
  height,
  res,
  m,
  setM,
  answered
}) {
  const ref = React.useRef(null);
  const geo = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = new Plot(cv, {
      width,
      height,
      pad: 40,
      padTop: 12,
      padRight: 12,
      xDomain: [0.5, P + 0.5],
      yDomain: [0, 0.45],
      colors: C
    });
    cv.style.height = `${height}px`;
    geo.current = {
      left: p.left,
      right: p.right
    };
    p.grid({
      yTicks: 3,
      edges: false
    }).axes();
    p.g.fillStyle = C.acc;
    p.g.globalAlpha = 0.1;
    p.g.fillRect(p.x(m - 0.5), p.top, p.x(m + 0.5) - p.x(m - 0.5), p.bottom - p.top);
    p.g.globalAlpha = 1;
    const done = MS.filter(k => res[k]);
    const series = (key, color, dash) => {
      if (done.length > 1) p.polyline(done.map(k => [k, res[k][key]]), {
        color,
        width: 1.75,
        dash
      });
      for (const k of done) p.dot(k, res[k][key], {
        color,
        r: 3.5
      });
    };
    series("tree", C.muted, [5, 4]);
    series("dis", C.fg, [2, 3]);
    if (answered) series("forest", C.acc);
    for (const v of [0, 0.15, 0.3, 0.45]) p.label(`${Math.round(v * 100)}%`, p.left - 4, p.y(v) + 4, {
      align: "right",
      size: 10
    });
    for (const k of MS) p.label(String(k), p.x(k), p.bottom + 13, {
      align: "center",
      size: 10,
      color: k === m ? C.acc : C.muted
    });
    p.label("features tried per node, m", (p.left + p.right) / 2, p.bottom + 29, {
      align: "center",
      size: 11
    });
  });
  const click = e => {
    const g = geo.current;
    if (!g) return;
    const r = e.currentTarget.getBoundingClientRect(),
      x = (e.clientX - r.left) * (width / r.width);
    const k = Math.round(0.5 + (x - g.left) / (g.right - g.left) * P);
    if (k >= 1 && k <= P) setM(k);
  };
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    onClick: click,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%",
      cursor: "pointer"
    },
    "aria-label": "Forest error, average single-tree error and tree disagreement for each m grown so far"
  });
}
export default function ForestM() {
  const C = useClassColors();
  const [m, setM] = React.useState(3);
  const [seed, setSeed] = React.useState(1);
  const [res, setRes] = React.useState({});
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 560;
  const half = narrow ? Math.min(w, 420) : Math.floor((w - 16) / 2);
  const data = React.useMemo(() => {
    const r = rng(seed * 7717 + 11);
    return {
      train: copiesSample(N, FLIP, r),
      test: copiesSample(NTEST, FLIP, r)
    };
  }, [seed]);
  React.useEffect(() => {
    let stop = false;
    setRes({});
    const order = [m, P, ...MS.filter(k => k !== m && k !== P)];
    const ys = data.test.map(q => q.y),
      xs = data.test.map(q => q.x);
    const step = j => {
      if (stop || j >= order.length) return;
      const k = order[j];
      const f = growForest(data.train, B, {
        mtry: k
      }, rng(seed * 131 + k));
      const t = forestTable(f.trees, xs);
      const curve = forestErrCurve(t, ys);
      setRes(prev => ({
        ...prev,
        [k]: {
          curve,
          forest: curve[B - 1],
          tree: meanTreeError(t, ys),
          dis: treeDisagreement(t)
        }
      }));
      setTimeout(() => step(j + 1), 30);
    };
    const id = setTimeout(() => step(0), 30);
    return () => {
      stop = true;
      clearTimeout(id);
    };
  }, [data]);
  const grown = MS.filter(k => res[k]).length;
  const cur = res[m],
    bag = res[P];
  const row = {
    display: "flex",
    alignItems: "center",
    gap: "6px",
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
  }, "Random forests against bagging on ten features, five of them noisy copies of the other five: test error against the number of trees, and for each number of features tried per node the forest's error, the error of its trees one at a time, and how often two trees disagree."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Trying only m = 1 feature per node makes each tree worse than a bagged tree, which tries all 10. How does a forest of 100 such trees compare with 100 bagged trees?",
    choices: [{
      text: "Worse, since every one of its trees is worse"
    }, {
      text: "Better, since its trees disagree more often",
      correct: true
    }, {
      text: "The same, since both average 100 trees"
    }],
    why: res[1] && bag ? `Better here: ${pct(res[1].forest)} against ${pct(bag.forest)} for bagging, although its trees average ${pct(res[1].tree)} error against ${pct(bag.tree)}. Two of its trees disagree on ${pct(res[1].dis)} of points against ${pct(bag.dis)}, and errors that differ between trees are what a vote cancels.` : "Better here. The trees are worse one at a time but disagree more often, and errors that differ between trees are what a vote cancels.",
    onReveal: () => {
      setAnswered(true);
      setM(1);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: row
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "1.6em"
    }
  }, "m"), MS.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(m === k), {
    onClick: () => setM(k),
    "aria-label": `m = ${k}`
  }), k)), /*#__PURE__*/React.createElement("button", _extends({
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
  }, /*#__PURE__*/React.createElement(CurvePanel, {
    C: C,
    width: half,
    height: 220,
    res: res,
    m: m,
    answered: answered
  }), /*#__PURE__*/React.createElement(ByMPanel, {
    C: C,
    width: half,
    height: 220,
    res: res,
    m: m,
    setM: setM,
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
      color: C.acc
    }
  }, "\u2015"), " forest test error"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, "- -"), " left: bagging; right: one tree on its own"), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.fg
    }
  }, "\xB7\xB7\xB7"), " two trees disagree")), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, cur ? `m = ${m}${m === P ? " (bagging)" : ""}: ${answered ? `forest ${pct(cur.forest)}, ` : ""}one tree ${pct(cur.tree)}, two trees disagree on ${pct(cur.dis)}` : `growing the forest for m = ${m}…`, /*#__PURE__*/React.createElement("br", null), grown < P ? `forests grown: ${grown} of ${P}` : answered && bag && cur && m !== P ? `bagging: forest ${pct(bag.forest)}, one tree ${pct(bag.tree)}` : "all ten forests grown"));
}