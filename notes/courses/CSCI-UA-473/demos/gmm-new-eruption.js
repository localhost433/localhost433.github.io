/* AUTO-GENERATED from gmm-new-eruption.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, Plot, Predict } from "@course";
import { useTheme } from "@kit";
import { geyserData, gmmFitEM, gmmPosterior, mvnContour, GEYSER_START } from "@course/logic";

// readout phrases never break inside, only at the separators between them
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* Where does a new eruption belong? (note 21)

   The two-component mixture fitted to the geyser-like eruptions (geyserData), with a marked new
   eruption: 2.2 minutes long after a 75-minute wait. Measured in minutes it is 5.1 from the long
   eruptions' centre and 20.8 from the short ones', so a nearest-centre rule (k-means on these
   features) gives it to the long eruptions; the mixture gives it to the short ones with posterior
   0.999, because the short eruptions vary by about 6 minutes in waiting time but only by about
   15 seconds in length. After the guess the plane is shaded by the posterior, the points take
   their component's colour, and a click (or a preset button) moves the marked eruption. */

const X = geyserData();
const M = gmmFitEM(X, GEYSER_START);
const XD = [1.2, 5.8],
  YD = [36, 102];
const PAL = {
  light: ["#0072b2", "#d55e00"],
  dark: ["#56b4e9", "#ff8f4d"]
};
const PRESETS = [{
  label: "the marked eruption",
  at: [2.2, 75]
}, {
  label: "between the clumps",
  at: [3.0, 66]
}, {
  label: "a long one, early",
  at: [4.0, 60]
}];
const WMAX = 520;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function draw(cv, w, h, C, pal, probe, answered) {
  const p = new Plot(cv, {
    width: w,
    height: h,
    pad: 40,
    padTop: 8,
    padRight: 8,
    xDomain: XD,
    yDomain: YD,
    colors: C
  });
  const g = p.g;
  if (answered) {
    const cell = 6,
      a = hex(pal[0]),
      b = hex(pal[1]);
    for (let px = p.left; px < p.right; px += cell) {
      for (let py = p.top; py < p.bottom; py += cell) {
        const xv = XD[0] + (px + cell / 2 - p.left) / (p.right - p.left) * (XD[1] - XD[0]);
        const yv = YD[1] - (py + cell / 2 - p.top) / (p.bottom - p.top) * (YD[1] - YD[0]);
        const q = gmmPosterior([xv, yv], M)[0];
        g.fillStyle = `rgb(${[0, 1, 2].map(j => Math.round(q * a[j] + (1 - q) * b[j])).join(",")})`;
        g.globalAlpha = 0.13;
        g.fillRect(px, py, cell, cell);
      }
    }
    g.globalAlpha = 1;
  }
  p.grid({
    yTicks: 3,
    xTicks: 0,
    edges: false
  }).axes();
  X.forEach(x => {
    const q = gmmPosterior(x, M)[0];
    p.dot(x[0], x[1], {
      color: answered ? pal[q > 0.5 ? 0 : 1] : C.muted,
      r: 2.6,
      halo: false
    });
  });
  M.comps.forEach((c, k) => [2, 1].forEach(r => p.polyline(mvnContour(c.mu, c.cov, r), {
    color: pal[k],
    width: r === 1 ? 2 : 1.25
  })));
  M.comps.forEach((c, k) => {
    const px = p.x(c.mu[0]),
      py = p.y(c.mu[1]);
    g.fillStyle = C.bg;
    g.strokeStyle = pal[k];
    g.lineWidth = 3;
    g.beginPath();
    g.rect(px - 6, py - 6, 12, 12);
    g.fill();
    g.stroke();
  });
  // the marked eruption: a ring with a dot
  const qx = p.x(probe[0]),
    qy = p.y(probe[1]);
  g.strokeStyle = C.bg;
  g.lineWidth = 5;
  g.beginPath();
  g.arc(qx, qy, 8, 0, 2 * Math.PI);
  g.stroke();
  g.strokeStyle = C.fg;
  g.lineWidth = 2.25;
  g.beginPath();
  g.arc(qx, qy, 8, 0, 2 * Math.PI);
  g.stroke();
  g.fillStyle = C.fg;
  g.beginPath();
  g.arc(qx, qy, 2.5, 0, 2 * Math.PI);
  g.fill();
  for (const t of [2, 3, 4, 5]) p.labelAt(String(t), t, YD[0], {
    dy: 15,
    align: "center",
    size: 10.5
  });
  for (const t of [40, 60, 80, 100]) p.label(String(t), p.left - 5, p.y(t) + 4, {
    align: "right",
    size: 10.5
  });
  p.label("eruption (min)", (p.left + p.right) / 2, h - 3, {
    align: "center",
    size: 11
  });
  g.save();
  g.translate(10, (p.top + p.bottom) / 2);
  g.rotate(-Math.PI / 2);
  p.label("waiting (min)", 0, 0, {
    align: "center",
    size: 11
  });
  g.restore();
  return p;
}
export default function GmmNewEruption() {
  const C = useClassColors();
  const pal = PAL[useTheme() === "dark" ? "dark" : "light"];
  const [answered, setAnswered] = React.useState(false);
  const [probe, setProbe] = React.useState([2.2, 75]);
  const wrap = React.useRef(null);
  const cv = React.useRef(null);
  const plot = React.useRef(null);
  const w = Math.min(WMAX, useWidth(wrap, WMAX));
  const h = Math.round(w * 0.8);
  React.useEffect(() => {
    if (!cv.current) return;
    cv.current.style.height = `${h}px`;
    plot.current = draw(cv.current, w, h, C, pal, probe, answered);
  });
  const onClick = e => {
    const p = plot.current;
    if (!answered || !p) return;
    const rect = cv.current.getBoundingClientRect(),
      k = w / rect.width;
    const px = (e.clientX - rect.left) * k,
      py = (e.clientY - rect.top) * k;
    if (px < p.left || px > p.right || py < p.top || py > p.bottom) return;
    const xv = XD[0] + (px - p.left) / (p.right - p.left) * (XD[1] - XD[0]);
    const yv = YD[1] - (py - p.top) / (p.bottom - p.top) * (YD[1] - YD[0]);
    setProbe([Math.round(xv * 60) / 60, Math.round(yv)]);
  };
  const post = gmmPosterior(probe, M);
  const dist = M.comps.map(c => Math.hypot(probe[0] - c.mu[0], probe[1] - c.mu[1]));
  const names = ["short", "long"];
  const near = dist[0] < dist[1] ? 0 : 1;
  const mmss = v => `${Math.floor(v)}:${String(Math.round(v % 1 * 60)).padStart(2, "0")}`;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "A new eruption marked on the fitted two-Gaussian mixture of geyser eruptions: the nearest centre in minutes and the mixture's posterior can disagree."), /*#__PURE__*/React.createElement(Predict, {
    stem: "The ringed eruption lasted 2.2 minutes, after a 75-minute wait. In minutes it is 5.1 from the long eruptions' centre and 20.8 from the short ones'. Which component does the mixture give it to?",
    choices: [{
      text: "The short eruptions, with posterior above 0.99",
      correct: true
    }, {
      text: "The long eruptions, with posterior above 0.99"
    }, {
      text: "Both about equally, with posterior near 0.5"
    }],
    why: "$P(\\text{short} \\mid x) = 0.999$. Lengths vary far less than waits: the short eruptions' lengths spread by about 15 seconds and the long ones' by about 23, while waits spread by about 6 minutes in both. A 75-minute wait is 3.7 standard deviations above the short eruptions' mean wait, but a 2.2-minute eruption is 5.2 standard deviations below the long eruptions' mean length, which is much less likely. The covariance measures each direction in its own units; the nearest-centre rule of k-means counts a minute of waiting the same as a minute of eruption.",
    onReveal: () => setAnswered(true)
  }), answered && /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "8px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, PRESETS.map(pr => /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    key: pr.label
  }, btn(probe[0] === pr.at[0] && probe[1] === pr.at[1]), {
    onClick: () => setProbe(pr.at)
  }), pr.label))), /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      width: "100%",
      maxWidth: WMAX,
      alignSelf: "center",
      display: "flex",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement("canvas", {
    ref: cv,
    onClick: onClick,
    style: {
      display: "block",
      width: `${w}px`,
      maxWidth: "100%",
      cursor: answered ? "crosshair" : "default"
    },
    "aria-label": "Geyser eruptions with the contours of a fitted two-Gaussian mixture and one marked eruption."
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(Seg, null, "marked: ", mmss(probe[0]), " long, after ", probe[1], " min"), answered && /*#__PURE__*/React.createElement(React.Fragment, null, " · ", /*#__PURE__*/React.createElement(Seg, null, "nearest centre: ", names[near], " (", dist[near].toFixed(1), " vs ", dist[1 - near].toFixed(1), " min)"), " · ", /*#__PURE__*/React.createElement(Seg, null, "P(short | x) = ", post[0].toFixed(3)), " · ", /*#__PURE__*/React.createElement(Seg, null, "P(long | x) = ", post[1].toFixed(3)))), answered && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: "13px",
      color: C.muted,
      textAlign: "center"
    }
  }, "Click anywhere on the plot to move the marked eruption. The shading mixes the two colours by the posterior."));
}