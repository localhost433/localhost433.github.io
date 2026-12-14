/* AUTO-GENERATED from linkage-dendrogram.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { useTheme } from "@kit";
import { rng, gauss, gaussCloud2, agglomerate, cutTree, dendrogramLayout } from "@course/logic";

// readout phrases never break inside, only at the separators between them
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* Agglomerative clustering and its dendrogram (note 21).

   Two data sets: the eight points of the note's example (pairs 1 apart, rows 2 apart, the two
   column pairs 1.5 apart), and two blobs of 10 joined by a bridge of five points. Single,
   complete or average linkage; a slider sets the number of clusters k, which draws the cut line
   between the (N - k)-th and (N - k + 1)-th merge heights and colours points and branches below
   the cut by cluster. On the eight points, single linkage ends with the rows and complete with the
   columns; on the bridge, single linkage chains and at k = 2 splits off one point. Colours and the
   dendrogram stay hidden until the reader has guessed which grouping each linkage ends with. */

const EIGHT = [[0, 2], [1, 2], [0, 0], [1, 0], [2.5, 2], [3.5, 2], [2.5, 0], [3.5, 0]];
const r0 = rng(5);
const BRIDGE = [...gaussCloud2(10, {
  sx: 0.45,
  sy: 0.45,
  m: [-2.6, 0]
}, r0), ...gaussCloud2(10, {
  sx: 0.45,
  sy: 0.45,
  m: [2.6, 0]
}, r0)];
for (let k = 0; k < 5; k++) BRIDGE.push([-1.6 + k * 0.8, 0.12 * gauss(r0)]);
const SETS = {
  eight: {
    X: EIGHT,
    dom: {
      x: [-0.7, 4.2],
      y: [-0.9, 2.9]
    },
    kMax: 8,
    labels: true
  },
  bridge: {
    X: BRIDGE,
    dom: {
      x: [-4.1, 4.1],
      y: [-1.9, 1.9]
    },
    kMax: 8,
    labels: false
  }
};
const LINKS = [["single", "single (closest pair)"], ["complete", "complete (farthest pair)"], ["average", "average of all pairs"]];
const PAL = {
  light: ["#0072b2", "#d55e00", "#009e73", "#cc79a7", "#a07000", "#5a5a5a", "#56b4e9", "#e69f00"],
  dark: ["#56b4e9", "#ff8f4d", "#3ccf9f", "#e8a0cc", "#f0c040", "#bbbbbb", "#9ad0f5", "#ffc04d"]
};
const WMAX = 760;
function Scatter({
  C,
  pal,
  w,
  h,
  set,
  lab,
  hidden
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const p = new Plot(cv, {
      width: w,
      height: h,
      pad: 6,
      padTop: 22,
      padRight: 6,
      xDomain: set.dom.x,
      yDomain: set.dom.y,
      colors: C
    });
    cv.style.height = `${h}px`;
    p.label("the points", w / 2, 15, {
      align: "center",
      size: 12,
      color: C.fg
    });
    const g = p.g;
    g.strokeStyle = C.border;
    g.lineWidth = 1;
    g.strokeRect(p.left + 0.5, p.top + 0.5, p.right - p.left - 1, p.bottom - p.top - 1);
    set.X.forEach((x, n) => {
      p.dot(x[0], x[1], {
        color: hidden ? C.muted : pal[lab[n]],
        r: set.labels ? 6 : 4.2,
        halo: true
      });
      if (set.labels) p.label(String(n + 1), p.x(x[0]) + 9, p.y(x[1]) - 7, {
        size: 12,
        color: C.fg
      });
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${w}px`,
      maxWidth: "100%"
    },
    "aria-label": hidden ? "The points, uncoloured until you answer" : "The points, coloured by cluster at the current cut"
  });
}
function Dendrogram({
  C,
  pal,
  w,
  h,
  N,
  merges,
  k,
  lab,
  set,
  hidden
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const top = merges[merges.length - 1].h;
    const p = new Plot(cv, {
      width: w,
      height: h,
      pad: set.labels ? 26 : 12,
      padTop: 22,
      padRight: 10,
      xDomain: [-0.7, N - 0.3],
      yDomain: [0, top * 1.08],
      colors: C
    });
    Object.defineProperty(p, "left", {
      get: () => 40
    });
    cv.style.height = `${h}px`;
    const g = p.g;
    p.label("dendrogram", (p.left + p.right) / 2, 15, {
      align: "center",
      size: 12,
      color: C.fg
    });
    p.axes({
      x: false
    });
    const step = [0.1, 0.2, 0.25, 0.5, 1, 2, 5].find(v => top * 1.08 / v <= 5);
    for (let v = 0; v <= top * 1.08 + 1e-9; v += step) {
      p.label(step < 1 ? v.toFixed(step === 0.25 ? 2 : 1) : String(Math.round(v)), p.left - 6, p.y(v) + 4, {
        align: "right",
        size: 10
      });
    }
    g.save();
    g.translate(11, (p.top + p.bottom) / 2);
    g.rotate(-Math.PI / 2);
    p.label("merge distance", 0, 0, {
      align: "center",
      size: 11
    });
    g.restore();
    if (hidden) {
      p.label("appears once you answer above", (p.left + p.right) / 2, (p.top + p.bottom) / 2, {
        align: "center",
        size: 11
      });
      return;
    }
    const {
      order,
      x,
      h: ht
    } = dendrogramLayout(merges, N);
    const below = N - k;
    merges.forEach((m, t) => {
      const col = t < below ? pal[lab[m.members[0]]] : C.muted;
      g.strokeStyle = col;
      g.lineWidth = t < below ? 2 : 1.5;
      g.beginPath();
      g.moveTo(p.x(x[m.a]), p.y(ht[m.a]));
      g.lineTo(p.x(x[m.a]), p.y(m.h));
      g.lineTo(p.x(x[m.b]), p.y(m.h));
      g.lineTo(p.x(x[m.b]), p.y(ht[m.b]));
      g.stroke();
    });
    // a leaf dot in its cluster's colour, so single-point clusters show in the tree too
    order.forEach((leaf, s) => p.dot(s, 0, {
      color: pal[lab[leaf]],
      r: set.labels ? 3.5 : 2.5,
      halo: true
    }));
    if (set.labels) order.forEach((leaf, s) => p.label(String(leaf + 1), p.x(s), p.bottom + 16, {
      align: "center",
      size: 12,
      color: C.fg
    }));
    if (k > 1) {
      const cut = (merges[below - 1] ? merges[below - 1].h : 0) / 2 + merges[below].h / 2;
      g.strokeStyle = C.acc;
      g.lineWidth = 1.5;
      g.setLineDash([6, 4]);
      g.beginPath();
      g.moveTo(p.left, p.y(cut));
      g.lineTo(p.right, p.y(cut));
      g.stroke();
      g.setLineDash([]);
      p.label(`cut: ${k} clusters`, p.right - 4, p.y(cut) - 6, {
        align: "right",
        size: 11,
        color: C.acc
      });
    }
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${w}px`,
      maxWidth: "100%"
    },
    "aria-label": hidden ? "Dendrogram, hidden until you answer" : `Dendrogram with merge distances on the vertical axis, cut into ${k} clusters`
  });
}
export default function LinkageDendrogram() {
  const C = useClassColors();
  const pal = PAL[useTheme() === "dark" ? "dark" : "light"];
  const [data, setData] = React.useState("eight");
  const [link, setLink] = React.useState("single");
  const [k, setK] = React.useState(2);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const set = SETS[data];
  const N = set.X.length;
  const merges = React.useMemo(() => agglomerate(set.X, link), [data, link]);
  const lab = cutTree(merges, N, k);
  const hidden = !answered;
  const narrow = w < 600;
  const pw = narrow ? Math.min(w, 460) : Math.floor((w - 12) / 2);
  const ph = Math.round(pw * 0.8);
  const sizes = lab.reduce((a, v) => {
    a[v] = (a[v] || 0) + 1;
    return a;
  }, []).join(" + ");
  let gapK = 2,
    gap = -1;
  // k = N has no gap below it: the first merge height is measured from zero, not from a merge
  for (let kk = 2; kk <= Math.min(set.kMax, N - 1); kk++) {
    const d = merges[N - kk].h - merges[N - kk - 1].h;
    if (d > gap + 1e-9) {
      gap = d;
      gapK = kk;
    }
  }
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Agglomerative clustering under single, complete and average linkage, with the dendrogram of merge distances and a cut that sets the number of clusters."), /*#__PURE__*/React.createElement(Predict, {
    stem: "On the eight points, single and complete linkage both end with two groups of four. Which groups?",
    choices: [{
      text: "Both take the rows: 1, 2, 5, 6 and 3, 4, 7, 8"
    }, {
      text: "Both take the columns: 1, 2, 3, 4 and 5, 6, 7, 8"
    }, {
      text: "Single takes the rows, complete takes the columns",
      correct: true
    }, {
      text: "Single takes the columns, complete takes the rows"
    }],
    why: "Single link joins {1, 2} to {5, 6} at $1.5$, the gap between points 2 and 5, before anything spans the vertical distance $2$, so it ends with the rows. Complete link measures {1, 2} to {5, 6} by points 1 and 6, $3.5$ apart, but {1, 2} to {3, 4} by the diagonal from 1 to 4, $\\sqrt{5} \\approx 2.24$, so it ends with the columns.",
    onReveal: () => {
      setAnswered(true);
      setData("eight");
      setK(2);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "8px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(data === "eight"), {
    onClick: () => {
      setData("eight");
      setK(2);
    }
  }), "eight points"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(data === "bridge"), {
    onClick: () => {
      setData("bridge");
      setK(2);
    }
  }), "two blobs and a bridge")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "8px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, LINKS.map(([id, label]) => /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    key: id
  }, btn(link === id), {
    onClick: () => setLink(id)
  }), label))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "6em"
    }
  }, "clusters k"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: 1,
    max: set.kMax,
    step: 1,
    value: k,
    disabled: hidden,
    onChange: ev => setK(+ev.target.value),
    "aria-label": "Number of clusters",
    style: {
      flex: "1 1 140px",
      minWidth: "90px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "2em",
      textAlign: "right"
    }
  }, k)), /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      width: "100%",
      maxWidth: WMAX,
      alignSelf: "center",
      display: "flex",
      gap: "12px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(Scatter, {
    C: C,
    pal: pal,
    w: pw,
    h: ph,
    set: set,
    lab: lab,
    hidden: hidden
  }), /*#__PURE__*/React.createElement(Dendrogram, {
    C: C,
    pal: pal,
    w: pw,
    h: ph,
    N: N,
    merges: merges,
    k: k,
    lab: lab,
    set: set,
    hidden: hidden
  })), !hidden && /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement("span", null, "cluster sizes ", sizes), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "last merge at ", merges[N - 2].h.toFixed(2)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "widest gap in heights: k = ", gapK)));
}