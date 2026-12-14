/* AUTO-GENERATED from hard-vs-soft.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, Figure, PlotFigure } from "@course";
import { useTheme } from "@kit";
import { threeGroups, gmmFitEM, gmmPosterior, THREE_START } from "@course/logic";

/* Hard against soft assignment on three overlapping groups (note 21), after the lecture's pair.

   220 points in three tilted, overlapping groups (threeGroups), with a three-component mixture
   fitted by maximum likelihood. Left: each point in the colour of its most probable component.
   Right: each point's colour mixed from the three component colours in proportion to its
   posterior P(y = k | x), so points in an overlap come out in between. 26 of the 220 points have
   no component above 0.9. Static. */

const X = threeGroups();
const M = gmmFitEM(X, THREE_START, 500);
const POST = X.map(x => gmmPosterior(x, M));
const PAL = {
  light: ["#0072b2", "#d55e00", "#009e73"],
  dark: ["#56b4e9", "#ff8f4d", "#3ccf9f"]
};
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixColour = (pal, w) => {
  const rgb = [0, 1, 2].map(j => Math.round(w.reduce((t, wk, k) => t + wk * hex(pal[k])[j], 0)));
  return `rgb(${rgb.join(",")})`;
};
const D = {
  x: [-0.1, 1.08],
  y: [0.12, 0.92]
};
function draw(p, C, pal, soft) {
  X.forEach(([a, b], n) => {
    const w = POST[n],
      top = w.indexOf(Math.max(...w));
    p.dot(a, b, {
      color: soft ? mixColour(pal, w) : pal[top],
      r: 3.6
    });
  });
}
export default function HardVsSoft() {
  const C = useClassColors();
  const pal = PAL[useTheme() === "dark" ? "dark" : "light"];
  const ref = React.useRef(null);
  const W = useWidth(ref, 720);
  const row = W >= 560;
  const pw = row ? Math.min(340, Math.floor((W - 16) / 2)) : Math.min(W, 340);
  const ph = Math.round(pw * 0.72);
  const panel = soft => /*#__PURE__*/React.createElement("div", {
    key: `${soft}${pw}`,
    style: {
      width: pw,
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
  }, soft ? "soft assignment" : "hard assignment"), /*#__PURE__*/React.createElement(PlotFigure, {
    width: pw,
    height: ph,
    draw: p => {
      p.g.strokeStyle = C.border;
      p.g.lineWidth = 1;
      p.g.strokeRect(p.left + 0.5, p.top + 0.5, p.right - p.left - 1, p.bottom - p.top - 1);
      draw(p, C, pal, soft);
    },
    ariaLabel: soft ? "Points coloured by a mix of three colours in proportion to their posterior probabilities; points where groups overlap have in-between colours." : "Points coloured by their most probable group only.",
    plotOpts: {
      xDomain: D.x,
      yDomain: D.y,
      pad: 4,
      padTop: 4,
      padRight: 4
    }
  }));
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The same three overlapping groups coloured by hard and by soft assignment: hard assignment gives every point one of three colours, while soft assignment mixes the colours by the posterior probabilities, so points in the overlaps come out in between.",
    caption: "A mixture of three Gaussians fitted to 220 points. With hard assignment each point takes the colour of its most probable component; with soft assignment its colour is mixed from all three in proportion to its probability of coming from each. 26 points have no component above 0.9."
  }, /*#__PURE__*/React.createElement("div", {
    ref: ref,
    style: {
      width: "100%",
      display: "flex",
      gap: "16px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, panel(false), panel(true)));
}