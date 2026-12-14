/* AUTO-GENERATED from kmeans-steps.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, Plot, Predict } from "@course";
import { useTheme } from "@kit";
import { rng, gauss, gaussCloud2, runKmeans, pickCentres, toPolar } from "@course/logic";

// readout phrases never break inside, only at the separators between them
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* k-means one half-step at a time (note 21).

   Two data sets. Three blobs of 25 points with K = 3, opening on a start that puts two centres in
   the left blob and the third between the two right blobs; from there k-means stops after four
   rounds at L = 262.3, against 65.5 with one centre per blob. Random starts pick K data points.
   Rings: 20 points in a disc inside a ring of 40, K = 2, clustered either on (x, y) or on
   (radius, angle / pi); the polar view adds a panel that maps the clusters back to (x, y).
   The shaded regions are the current centres' nearest-centre cells, so after an update they show
   where the next assignment will put each point. The stepping controls stay locked until the
   reader has guessed where the stuck start ends. */

const r0 = rng(21);
const BLOBS = [...gaussCloud2(25, {
  sx: 0.7,
  sy: 0.7,
  m: [-3, 0]
}, r0), ...gaussCloud2(25, {
  sx: 0.6,
  sy: 0.6,
  m: [2.5, 2]
}, r0), ...gaussCloud2(25, {
  sx: 0.6,
  sy: 0.6,
  m: [2.5, -2]
}, r0)];
const STUCK = [[-3.5, 0.3], [-2.5, -0.3], [2.5, 0]];
const r1 = rng(4);
const RINGS = [];
for (let i = 0; i < 20; i++) {
  const a = r1() * 2 * Math.PI,
    rad = 0.6 * Math.sqrt(r1());
  RINGS.push([rad * Math.cos(a), rad * Math.sin(a)]);
}
for (let i = 0; i < 40; i++) {
  const a = r1() * 2 * Math.PI,
    rad = 3 + 0.25 * gauss(r1);
  RINGS.push([rad * Math.cos(a), rad * Math.sin(a)]);
}
const RINGS_P = toPolar(RINGS);
const SETS = {
  blobs: {
    X: BLOBS,
    K: 3,
    dom: {
      x: [-5.4, 4.8],
      y: [-4.2, 4.2]
    }
  },
  xy: {
    X: RINGS,
    K: 2,
    dom: {
      x: [-4, 4],
      y: [-4, 4]
    }
  },
  polar: {
    X: RINGS_P,
    K: 2,
    dom: {
      x: [-0.2, 4],
      y: [-1.25, 1.25]
    }
  }
};
const PAL = {
  light: ["#0072b2", "#d55e00", "#009e73"],
  dark: ["#56b4e9", "#ff8f4d", "#3ccf9f"]
};
const WMAX = 760;
const ringStart = X => pickCentres(X, 2, rng(11));
function Panel({
  C,
  pal,
  w,
  h,
  set,
  st,
  title,
  polarAxes,
  colorsFrom,
  locked
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const top = 22,
      bottom = polarAxes ? 36 : 6,
      left = polarAxes ? 34 : 6;
    const p = new Plot(cv, {
      width: w,
      height: h,
      pad: bottom,
      padTop: top,
      padRight: 6,
      xDomain: set.dom.x,
      yDomain: set.dom.y,
      colors: C
    });
    p.pad = bottom;
    // Plot uses one `pad` for left and bottom; shift the left edge by hand when the axes need room
    Object.defineProperty(p, "left", {
      get: () => left
    });
    cv.style.height = `${h}px`;
    const g = p.g;
    p.label(title, w / 2, 15, {
      align: "center",
      size: 12,
      color: C.fg
    });
    const M = st.M;
    if (!colorsFrom && M && !locked) {
      // nearest-centre cells of the current centres, drawn as a coarse raster
      const cell = 6;
      for (let px = p.left; px < p.right; px += cell) {
        for (let py = p.top; py < p.bottom; py += cell) {
          const xv = set.dom.x[0] + (px + cell / 2 - p.left) / (p.right - p.left) * (set.dom.x[1] - set.dom.x[0]);
          const yv = set.dom.y[1] - (py + cell / 2 - p.top) / (p.bottom - p.top) * (set.dom.y[1] - set.dom.y[0]);
          let best = 0,
            bd = Infinity;
          M.forEach((m, k) => {
            const d = (m[0] - xv) ** 2 + (m[1] - yv) ** 2;
            if (d < bd) {
              bd = d;
              best = k;
            }
          });
          g.fillStyle = pal[best];
          g.globalAlpha = 0.09;
          g.fillRect(px, py, cell, cell);
        }
      }
      g.globalAlpha = 1;
    }
    g.strokeStyle = C.border;
    g.lineWidth = 1;
    g.strokeRect(p.left + 0.5, p.top + 0.5, p.right - p.left - 1, p.bottom - p.top - 1);
    if (polarAxes) {
      p.label("radius", (p.left + p.right) / 2, h - 3, {
        align: "center",
        size: 11
      });
      [0, 1, 2, 3, 4].forEach(v => p.label(String(v), p.x(v), p.bottom + 13, {
        align: "center",
        size: 10
      }));
      [-1, 0, 1].forEach(v => p.label(String(v), p.left - 5, p.y(v) + 4, {
        align: "right",
        size: 10
      }));
      g.save();
      g.translate(10, (p.top + p.bottom) / 2);
      g.rotate(-Math.PI / 2);
      p.label("angle / π", 0, 0, {
        align: "center",
        size: 11
      });
      g.restore();
    }
    const lab = colorsFrom || st.r;
    set.X.forEach((x, n) => p.dot(x[0], x[1], {
      color: lab && !locked ? pal[lab[n]] : C.muted,
      r: 3.6,
      halo: true
    }));
    if (!colorsFrom && M) {
      // trail of each centre over the run so far
      (st.trail || []).forEach((tr, k) => {
        if (tr.length > 1) p.polyline(tr, {
          color: pal[k],
          width: 1.5,
          dash: [3, 3]
        });
      });
      M.forEach((m, k) => {
        const px = p.x(m[0]),
          py = p.y(m[1]);
        g.fillStyle = C.bg;
        g.strokeStyle = pal[k];
        g.lineWidth = 3;
        g.beginPath();
        g.rect(px - 7, py - 7, 14, 14);
        g.fill();
        g.stroke();
        g.strokeStyle = C.fg;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(px - 4, py - 4);
        g.lineTo(px + 4, py + 4);
        g.moveTo(px + 4, py - 4);
        g.lineTo(px - 4, py + 4);
        g.stroke();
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
    "aria-label": `${title}: data points coloured by cluster, centres drawn as crossed squares`
  });
}
export default function KmeansSteps() {
  const C = useClassColors();
  const pal = PAL[useTheme() === "dark" ? "dark" : "light"];
  const [data, setData] = React.useState("blobs");
  const [feat, setFeat] = React.useState("xy");
  const [answered, setAnswered] = React.useState(false);
  const [run, setRun] = React.useState(() => ({
    key: "blobs",
    M0: STUCK,
    i: 0
  }));
  // one entry per random start on the blobs; a start is counted only once its run has finished
  const [tally, setTally] = React.useState([]);
  const seed = React.useRef(rng(31));
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const key = data === "blobs" ? "blobs" : feat;
  const set = SETS[key];
  const hist = React.useMemo(() => runKmeans(set.X, run.M0), [run.M0, key]);
  const i = Math.min(run.i, hist.length - 1);
  const st = hist[i];
  const trail = st.M.map((_, k) => hist.slice(0, i + 1).filter(s => s.phase !== "assign").map(s => s.M[k]));
  const done = i === hist.length - 1;
  const rounds = Math.ceil(i / 2);
  const best = React.useMemo(() => {
    const g = runKmeans(set.X, key === "blobs" ? [[-3, 0], [2.5, 2], [2.5, -2]] : ringStart(set.X));
    return g[g.length - 1].loss;
  }, [key]);
  const reset = (k, M0) => setRun({
    key: k,
    M0,
    i: 0
  });
  const chooseData = d => {
    setData(d);
    const k = d === "blobs" ? "blobs" : feat;
    reset(k, d === "blobs" ? STUCK : ringStart(SETS[k].X));
  };
  const chooseFeat = f => {
    setFeat(f);
    reset(f, ringStart(SETS[f].X));
  };
  const randomStart = () => {
    const M0 = pickCentres(set.X, set.K, seed.current);
    if (key === "blobs") {
      const h = runKmeans(set.X, M0),
        end = h[h.length - 1].loss;
      setTally(t => [...t, {
        M0,
        stuck: end > best + 1e-6
      }]);
    }
    reset(key, M0);
  };
  const locked = data === "blobs" && !answered;
  const counted = tally.filter(e => e.M0 !== run.M0 || done);
  const twoPanels = key === "polar";
  const narrow = w < 600;
  const pw = twoPanels && !narrow ? Math.floor((w - 12) / 2) : Math.min(w, 520);
  const ph = Math.round(pw * (twoPanels ? 0.9 : 0.78));
  const phase = st.phase === "start" ? "start: centres placed" : st.phase === "assign" ? `round ${rounds}, step 1: points assigned` : `round ${rounds}, step 2: centres moved to means`;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "k-means run one step at a time: points are assigned to the nearest centre, then each centre moves to the mean of its points, until no assignment changes."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Two starting centres sit in the left blob and the third sits between the two blobs on the right. Where does k-means stop?",
    choices: [{
      text: "Each of the three blobs ends with its own centre"
    }, {
      text: "Two centres stay in the left blob, one serves the rest",
      correct: true
    }, {
      text: "The centres keep trading points and never settle"
    }],
    why: `It stops after ${Math.ceil((runKmeans(BLOBS, STUCK).length - 1) / 2)} rounds with $L = 262.3$, four times the $L = 65.5$ of one centre per blob. The left blob's points are always nearer one of its own two centres than the centre on the right, so neither of those centres ever gains a point from the other side, and the right-hand centre sits at the mean of both right blobs. No single step improves this: a local minimum.`,
    onReveal: () => {
      setAnswered(true);
      if (data === "blobs") setRun(r => ({
        ...r,
        i: 99
      }));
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
  }, btn(data === "blobs"), {
    onClick: () => chooseData("blobs")
  }), "three blobs, K = 3"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(data === "rings"), {
    onClick: () => chooseData("rings")
  }), "disc and ring, K = 2"), data === "rings" && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(feat === "xy"), {
    onClick: () => chooseFeat("xy")
  }), "features x, y"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(feat === "polar"), {
    onClick: () => chooseFeat("polar")
  }), "features radius, angle"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "8px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, locked || done), {
    onClick: () => setRun(r => ({
      ...r,
      i: i + 1
    }))
  }), "Step"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, locked || done), {
    onClick: () => setRun(r => ({
      ...r,
      i: hist.length - 1
    }))
  }), "Run to the end"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, locked), {
    onClick: randomStart
  }), "New random start"), data === "blobs" && /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, locked), {
    onClick: () => reset("blobs", STUCK)
  }), "The stuck start")), /*#__PURE__*/React.createElement("div", {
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
  }, /*#__PURE__*/React.createElement(Panel, {
    C: C,
    pal: pal,
    w: pw,
    h: ph,
    set: set,
    st: {
      ...st,
      trail
    },
    locked: locked,
    title: key === "polar" ? "k-means on (radius, angle / π)" : "k-means on (x, y)",
    polarAxes: key === "polar"
  }), twoPanels && /*#__PURE__*/React.createElement(Panel, {
    C: C,
    pal: pal,
    w: pw,
    h: ph,
    set: SETS.xy,
    st: st,
    colorsFrom: st.r,
    title: "the same clusters in (x, y)"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(Seg, null, phase), st.loss != null && !locked && /*#__PURE__*/React.createElement(React.Fragment, null, " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "L = ", st.loss.toFixed(1))), done && !locked && /*#__PURE__*/React.createElement(React.Fragment, null, " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "no assignment changes: stopped")), data === "blobs" && answered && counted.length > 0 && /*#__PURE__*/React.createElement(React.Fragment, null, " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "random starts stuck: ", counted.filter(e => e.stuck).length, " of ", counted.length))));
}