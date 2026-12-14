/* AUTO-GENERATED from tsne-crowding.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, Plot, Predict } from "@course";
import { useTheme } from "@kit";
import { rng, gaussClusters, jointP, pca2d, tsneGrad, klPQ, clusterSeparation } from "@course/logic";

// readout phrases never break inside, only at the separators between them
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* The crowding problem, run live (note 20).

   Six clusters of 25 points in 20 dimensions, unit spread around centres drawn with spread 1.6.
   The joint neighbour probabilities P are computed once at perplexity 15. Left: the PCA projection.
   Right: gradient descent on KL(P || Q) from the PCA layout shrunk to a dot, with Q built from a
   Gaussian (symmetric SNE) or a Student-t with one degree of freedom (t-SNE), 400 steps with early
   exaggeration for the first 60. Readouts: the step, KL(P || Q), and the ratio of the mean distance
   between cluster centroids to the mean distance of a point from its own centroid, for the embedding
   and for PCA. Cluster numbers are drawn at the centroids so that no reading depends on telling the
   hues apart. The embedding stays hidden until the reader guesses how the two kernels compare.

   Separation ratios after 400 steps with these settings: PCA 5.6, Gaussian 6.4, Student-t 17.3 in
   node and 18.0 in headless Chrome (the t run is sensitive to floating-point differences). */

const K = 6,
  PER = 25,
  ITERS = 400,
  EXAG_ITERS = 60,
  WMAX = 760;
const DATA = gaussClusters(K, PER, 20, 1.6, rng(20));
const {
  P
} = jointP(DATA.X, 15);
const Y0 = pca2d(DATA.X);
const SD = Math.sqrt(Y0.reduce((t, z) => t + z[0] * z[0], 0) / Y0.length);
const INIT = Y0.map(z => [z[0] / SD * 1e-2, z[1] / SD * 1e-2]);
const LR = {
  g: 5,
  t: 150
};
const PAL = {
  light: ["#0072b2", "#d55e00", "#009e73", "#cc79a7", "#a07000", "#5a5a5a"],
  dark: ["#56b4e9", "#ff8f4d", "#3ccf9f", "#e8a0cc", "#f0c040", "#bbbbbb"]
};
function centroids(Z) {
  const c = Array.from({
    length: K
  }, () => [0, 0]);
  Z.forEach((z, i) => {
    c[DATA.y[i]][0] += z[0] / PER;
    c[DATA.y[i]][1] += z[1] / PER;
  });
  return c;
}
function Scatter({
  C,
  pal,
  size,
  Z,
  title,
  hidden
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let half = 1e-6;
    for (const z of Z) half = Math.max(half, Math.abs(z[0]), Math.abs(z[1]));
    half *= 1.12;
    const p = new Plot(cv, {
      width: size,
      height: size + 22,
      pad: 0,
      padTop: 22,
      padRight: 0,
      xDomain: [-half, half],
      yDomain: [-half, half],
      colors: C
    });
    cv.style.height = `${size + 22}px`;
    p.label(title, size / 2, 14, {
      align: "center",
      size: 12,
      color: C.fg
    });
    const g = p.g;
    g.strokeStyle = C.border;
    g.lineWidth = 1;
    g.strokeRect(0.5, 22.5, size - 1, size - 1);
    if (hidden) {
      p.label("appears once you answer above", size / 2, 22 + size / 2, {
        align: "center",
        size: 11
      });
      return;
    }
    Z.forEach((z, i) => p.dot(z[0], z[1], {
      color: pal[DATA.y[i]],
      r: 3.2,
      halo: false
    }));
    centroids(Z).forEach((c, k) => p.label(String(k + 1), p.x(c[0]), p.y(c[1]) + 4, {
      align: "center",
      size: 12,
      color: C.fg
    }));
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${size}px`,
      maxWidth: "100%"
    },
    "aria-label": hidden ? `${title}, hidden until you answer` : `${title}: six clusters of 25 points, numbered at their centres`
  });
}
export default function TsneCrowding() {
  const C = useClassColors();
  const pal = PAL[useTheme() === "dark" ? "dark" : "light"];
  const [kernel, setKernel] = React.useState("t");
  const [answered, setAnswered] = React.useState(false);
  const [run, setRun] = React.useState({
    Z: INIT,
    t: 0,
    id: 0
  });
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 600;
  const size = narrow ? Math.min(w, 380) : Math.floor((w - 16) / 2);
  const restart = k => {
    setKernel(k);
    setRun(r => ({
      Z: INIT,
      t: 0,
      id: r.id + 1
    }));
  };
  React.useEffect(() => {
    if (!answered) return;
    let Z = INIT.map(z => z.slice()),
      V = Z.map(() => [0, 0]),
      t = 0,
      raf = 0;
    const k = kernel,
      lr = LR[k];
    const frame = () => {
      for (let s = 0; s < 8 && t < ITERS; s++, t++) {
        const ex = t < EXAG_ITERS,
          gr = tsneGrad(P, Z, k, ex ? 4 : 1),
          mom = ex ? 0.5 : 0.8;
        V = V.map((v, i) => [mom * v[0] - lr * gr[i][0], mom * v[1] - lr * gr[i][1]]);
        Z = Z.map((z, i) => [z[0] + V[i][0], z[1] + V[i][1]]);
        let mx = 0,
          my = 0;
        for (const z of Z) {
          mx += z[0] / Z.length;
          my += z[1] / Z.length;
        }
        Z = Z.map(z => [z[0] - mx, z[1] - my]);
      }
      setRun(r => ({
        ...r,
        Z,
        t
      }));
      if (t < ITERS) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [answered, kernel, run.id]);
  const done = run.t >= ITERS;
  const name = kernel === "t" ? "Student-t (t-SNE)" : "Gaussian (SNE)";
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Six clusters in twenty dimensions embedded in a plane: the PCA projection beside SNE with a Gaussian or a Student-t in the low-dimensional space."), /*#__PURE__*/React.createElement(Predict, {
    stem: "The same neighbour probabilities $P$ are matched in the plane twice: once with a Gaussian $Q$, once with a Student-t $Q$. How do the six clusters come out?",
    choices: [{
      text: "Student-t: tight clusters with wide gaps between them",
      correct: true
    }, {
      text: "Gaussian: tight clusters, while the Student-t smears them"
    }, {
      text: "About the same, since both minimize $KL(P \\| Q)$"
    }],
    why: "Student-t: after 400 steps the cluster centres sit about 17 or 18 cluster radii apart, against about 6 with the Gaussian and 5.6 in the PCA projection. The Gaussian's light tails force moderately distant points close together, so the clusters stay loose and near one another; the heavy tails of the Student-t let them sit farther apart.",
    onReveal: () => {
      setAnswered(true);
      restart("g");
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
  }, btn(answered && kernel === "g", !answered), {
    onClick: () => restart("g")
  }), "Gaussian, as in SNE"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(answered && kernel === "t", !answered), {
    onClick: () => restart("t")
  }), "Student-t, as in t-SNE")), /*#__PURE__*/React.createElement("div", {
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
  }, /*#__PURE__*/React.createElement(Scatter, {
    C: C,
    pal: pal,
    size: size,
    Z: Y0,
    title: "PCA projection",
    hidden: false
  }), /*#__PURE__*/React.createElement(Scatter, {
    C: C,
    pal: pal,
    size: size,
    Z: run.Z,
    title: answered ? name : "SNE embedding",
    hidden: !answered
  })), answered && /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(Seg, null, name, ":"), " ", /*#__PURE__*/React.createElement(Seg, null, "step ", run.t, " of ", ITERS, run.t < EXAG_ITERS ? " (early exaggeration)" : ""), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "KL(P\u2016Q) ", done ? klPQ(P, run.Z, kernel).toFixed(3) : "…"), /*#__PURE__*/React.createElement("br", null), /*#__PURE__*/React.createElement(Seg, null, "centroid gap \xF7 cluster radius:"), " ", /*#__PURE__*/React.createElement(Seg, null, done ? clusterSeparation(run.Z, DATA.y).toFixed(1) : "…", " here,"), " ", /*#__PURE__*/React.createElement(Seg, null, clusterSeparation(Y0, DATA.y).toFixed(1), " for PCA")));
}