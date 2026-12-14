/* AUTO-GENERATED from geyser-one-vs-two.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, Figure, PlotFigure } from "@course";
import { geyserData, mvnFit, gmmFitEM, gmmLogLik, mvnContour, GEYSER_START } from "@course/logic";

/* One Gaussian against a mixture of two on geyser-like eruptions (note 21), after the lecture's
   Old Faithful pair of plots.

   272 eruptions drawn to look like the Old Faithful data (geyserData). Left: the maximum-likelihood
   Gaussian, mean (3.45, 70.6), whose contours spread across the empty gap between the short and
   the long eruptions; ln p = -1290.5. Right: a two-component mixture fitted by maximum likelihood,
   weights 0.36 and 0.64, one tight Gaussian per clump; ln p = -1128.8. Contours at 1, 2, 3 in the
   units each covariance sets. Static. */

const X = geyserData();
const ONE = mvnFit(X);
const TWO = gmmFitEM(X, GEYSER_START);
const LL1 = gmmLogLik(X, {
  pi: [1],
  comps: [ONE]
});
const XD = [1.2, 5.8],
  YD = [36, 102];
const fmt = v => v.toFixed(1);
function draw(p, C, comps) {
  p.grid({
    yTicks: 3,
    xTicks: 0,
    edges: false
  }).axes();
  X.forEach(([a, b]) => p.dot(a, b, {
    color: C.muted,
    r: 2.4,
    halo: false
  }));
  p.g.save();
  p.g.beginPath();
  p.g.rect(p.left, p.top, p.right - p.left, p.bottom - p.top);
  p.g.clip();
  comps.forEach(c => [3, 2, 1].forEach(r => p.polyline(mvnContour(c.mu, c.cov, r), {
    color: C.acc,
    width: r === 1 ? 2.25 : 1.5
  })));
  p.g.restore();
  comps.forEach(c => p.dot(c.mu[0], c.mu[1], {
    color: C.acc,
    r: 4
  }));
  for (const t of [2, 3, 4, 5]) p.labelAt(String(t), t, YD[0], {
    dy: 15,
    align: "center",
    size: 10.5
  });
  for (const t of [40, 60, 80, 100]) p.label(String(t), p.left - 5, p.y(t) + 4, {
    align: "right",
    size: 10.5
  });
  p.label("eruption (min)", (p.left + p.right) / 2, p.h - 3, {
    align: "center",
    size: 11
  });
  p.g.save();
  p.g.translate(10, (p.top + p.bottom) / 2);
  p.g.rotate(-Math.PI / 2);
  p.label("waiting (min)", 0, 0, {
    align: "center",
    size: 11
  });
  p.g.restore();
}
function Panel({
  C,
  w,
  comps,
  title,
  ll
}) {
  const labels = [{
    tex: `\\ln p = ${fmt(ll)}`,
    at: [XD[0], YD[1]],
    dx: 6,
    dy: 4,
    anchor: "start",
    baseline: "top",
    size: 12,
    color: C.fg
  }];
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: w,
      display: "flex",
      flexDirection: "column",
      gap: "4px"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      textAlign: "center",
      fontSize: "13px",
      color: C.fg
    }
  }, title), /*#__PURE__*/React.createElement(PlotFigure, {
    width: w,
    height: Math.round(w * 0.86),
    draw: p => draw(p, C, comps),
    labels: labels,
    ariaLabel: `${title}: eruptions as dots with Gaussian contours drawn over them.`,
    plotOpts: {
      xDomain: XD,
      yDomain: YD,
      pad: 40,
      padTop: 6,
      padRight: 8
    }
  }));
}
export default function GeyserOneVsTwo() {
  const C = useClassColors();
  const ref = React.useRef(null);
  const W = useWidth(ref, 720);
  const row = W >= 560;
  const pw = row ? Math.min(340, Math.floor((W - 16) / 2)) : Math.min(W, 340);
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Geyser eruptions fitted by one Gaussian and by a mixture of two: the single Gaussian spreads across the gap between short and long eruptions, while the mixture puts one tight Gaussian on each clump and gives the data a much higher likelihood.",
    caption: "Each dot is an eruption: its length across, the wait before it up the side, both in minutes. Data drawn to look like the Old Faithful records. Contours at 1, 2 and 3 as in the previous figure; `ln p` is the log-likelihood of all 272 eruptions."
  }, /*#__PURE__*/React.createElement("div", {
    ref: ref,
    style: {
      width: "100%",
      display: "flex",
      gap: "16px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(Panel, {
    key: `a${pw}`,
    C: C,
    w: pw,
    comps: [ONE],
    title: "one Gaussian",
    ll: LL1
  }), /*#__PURE__*/React.createElement(Panel, {
    key: `b${pw}`,
    C: C,
    w: pw,
    comps: TWO.comps,
    title: "mixture of two Gaussians",
    ll: TWO.ll
  })));
}