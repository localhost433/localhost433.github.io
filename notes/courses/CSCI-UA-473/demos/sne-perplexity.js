/* AUTO-GENERATED from sne-perplexity.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, gaussCloud2, sqDists, condP, entropyBits, sigmaForPerplexity } from "@course/logic";

// readout phrases never break inside, only at the separators between them
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* SNE's neighbour distribution of one point (note 20).

   26 points: a tight group of 15, a loose group of 10 and one isolated point. For the chosen point
   x_i, the Gaussian width sigma_i is found by bisection so that P_{.|i} has the perplexity on the
   slider; each other point is drawn with area proportional to P_{j|i}, and a dashed circle of radius
   sigma_i marks the Gaussian's width. Readouts give sigma_i, the entropy in bits, the perplexity and
   the largest probability. The probabilities stay hidden until the reader guesses which point gets
   the widest Gaussian at a common perplexity. */

const r0 = rng(5);
const PTS = [...gaussCloud2(15, {
  sx: 0.4,
  sy: 0.4,
  m: [-1.5, 0]
}, r0), ...gaussCloud2(10, {
  sx: 1.2,
  sy: 1.2,
  m: [1.5, 0.5]
}, r0), [3.8, -2.6]];
const D2 = sqDists(PTS);
const CHOICES = [["a point in the tight group", 0], ["a point in the loose group", 20], ["the isolated point", 25]];
const WMAX = 520;
function Panel({
  C,
  size,
  i,
  sigma,
  p,
  answered
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const pl = new Plot(cv, {
      width: size,
      height: size,
      pad: 0,
      padTop: 0,
      padRight: 0,
      xDomain: [-3.3, 5.3],
      yDomain: [-4.6, 4.0],
      colors: C
    });
    cv.style.height = `${size}px`;
    pl.grid({
      xTicks: 4,
      yTicks: 4,
      edges: false
    });
    const g = pl.g;
    if (answered) {
      const px = pl.x(PTS[i][0]),
        py = pl.y(PTS[i][1]),
        rad = pl.x(sigma) - pl.x(0);
      g.strokeStyle = C.acc;
      g.lineWidth = 1.5;
      g.setLineDash([5, 4]);
      g.beginPath();
      g.arc(px, py, rad, 0, 2 * Math.PI);
      g.stroke();
      g.setLineDash([]);
    }
    PTS.forEach((x, j) => {
      if (j === i) return;
      const rr = answered ? 1.5 + 22 * Math.sqrt(p[j]) : 3.5;
      pl.dot(x[0], x[1], {
        color: answered ? C.pos : C.muted,
        r: rr,
        halo: true
      });
    });
    pl.dot(PTS[i][0], PTS[i][1], {
      color: C.neg,
      r: 5.5,
      ring: C.neg,
      ringWidth: 1.5
    });
    // the isolated point sits near the right edge, so its label goes on the left
    const left = PTS[i][0] > 3;
    pl.label("chosen point", pl.x(PTS[i][0]) + (left ? -10 : 10), pl.y(PTS[i][1]) - 9, {
      size: 11,
      color: C.fg,
      align: left ? "right" : "left"
    });
    if (answered) pl.label("dashed circle: radius σ of the chosen point", 8, 16, {
      size: 11
    });else pl.label("neighbour probabilities appear once you answer above", size / 2, 18, {
      align: "center",
      size: 11
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${size}px`,
      maxWidth: "100%"
    },
    "aria-label": answered ? `Neighbour probabilities of the marked point, drawn as dot areas, with its Gaussian width ${sigma.toFixed(2)}` : "Twenty-six points with one marked; probabilities hidden until you answer"
  });
}
export default function SnePerplexity() {
  const C = useClassColors();
  const [i, setI] = React.useState(0);
  const [perp, setPerp] = React.useState(10);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const size = Math.min(w, 420);
  const sigma = sigmaForPerplexity(D2[i], i, perp);
  const p = condP(D2[i], i, sigma);
  const H = entropyBits(p);
  const sig = CHOICES.map(([, k]) => sigmaForPerplexity(D2[k], k, 10));
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "How SNE turns distances into neighbour probabilities: the Gaussian width of each point is tuned until its distribution has the chosen perplexity."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Every point gets the same perplexity, 10. Which of the three marked kinds of point ends up with the widest Gaussian, the largest $\\sigma_i$?",
    choices: [{
      text: "A point in the tight group, which sits among many close points"
    }, {
      text: "The isolated point, far from every other point",
      correct: true
    }, {
      text: "None of them, since equal perplexity means equal $\\sigma_i$"
    }],
    why: `The isolated point: at perplexity 10, $\\sigma_i$ comes out ${sig[0].toFixed(2)} for the point in the tight group, ${sig[1].toFixed(2)} in the loose group and ${sig[2].toFixed(2)} for the isolated point. A fixed perplexity asks for about the same effective number of neighbours everywhere, so a point in a sparse region needs a wider Gaussian to reach them.`,
    onReveal: () => {
      setAnswered(true);
      setPerp(10);
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: "8px",
      flexWrap: "wrap",
      justifyContent: "center"
    }
  }, CHOICES.map(([label, k]) => /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    key: k
  }, btn(i === k), {
    onClick: () => setI(k)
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
  }, "perplexity"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: 2,
    max: 20,
    step: 1,
    value: perp,
    disabled: !answered,
    onChange: ev => setPerp(+ev.target.value),
    "aria-label": "Perplexity",
    style: {
      flex: "1 1 140px",
      minWidth: "90px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "2.5em",
      textAlign: "right"
    }
  }, perp)), /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      width: "100%",
      maxWidth: WMAX,
      alignSelf: "center",
      display: "flex",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(Panel, {
    C: C,
    size: size,
    i: i,
    sigma: sigma,
    p: p,
    answered: answered
  })), answered && /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(Seg, null, "\u03C3 = ", sigma.toFixed(2)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "entropy H = ", H.toFixed(2), " bits"), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "perplexity 2^H = ", (2 ** H).toFixed(1)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "largest neighbour probability ", Math.max(...p).toFixed(2))));
}