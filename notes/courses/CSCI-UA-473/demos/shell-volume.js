/* AUTO-GENERATED from shell-volume.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, useWidth, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { shellFraction } from "@course/logic";

/* Where the volume of a d-dimensional ball sits (note 19).

   Left: the share of the volume in the outer shell of thickness e (a fraction of the radius),
   1 - (1 - e)^d, against d for e = 0.02, 0.05, 0.10 and 0.20, with the chosen e drawn in the
   accent and a dot at the chosen d. Right: the share of the volume inside radius rho, (rho / r)^d,
   with the shell shaded; as d grows the curve hugs zero until the last few percent of the radius.
   Both panels stay hidden until the reader guesses the share at d = 100, e = 0.05. */

const WMAX = 700,
  DMAX = 100,
  FIXED = [0.02, 0.05, 0.1, 0.2];
const pct = v => v > 0.9995 && v < 1 ? "more than 99.9%" : `${(100 * v).toFixed(1)}%`;
function hidden(p) {
  p.label("appears once you answer above", (p.left + p.right) / 2, (p.top + p.bottom) / 2, {
    align: "center",
    size: 11
  });
}
function ShellPanel({
  C,
  width,
  height,
  d,
  e,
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
      padRight: 14,
      xDomain: [0, DMAX],
      yDomain: [0, 1],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: 4,
      edges: false
    }).axes();
    for (const k of [0, 0.5, 1]) p.label(`${Math.round(100 * k)}%`, p.left - 4, p.y(k) + 4, {
      align: "right",
      size: 10
    });
    for (const n of [1, 25, 50, 75, 100]) p.label(String(n), p.x(n), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("dimensions d", (p.left + p.right) / 2, p.bottom + 29, {
      align: "center",
      size: 11
    });
    if (!answered) return hidden(p);
    const line = eps => Array.from({
      length: DMAX
    }, (_, i) => [i + 1, shellFraction(i + 1, eps)]);
    for (const eps of FIXED) {
      if (Math.abs(eps - e) < 1e-9) continue;
      p.polyline(line(eps), {
        color: C.muted,
        width: 1.25
      });
    }
    p.polyline(line(e), {
      color: C.acc,
      width: 2.25
    });
    p.vline(d, {
      color: C.fg,
      width: 1,
      dash: [2, 3]
    });
    p.dot(d, shellFraction(d, e), {
      color: C.acc,
      r: 4.5
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": answered ? `Share of volume in the outer shell against dimension; at d = ${d} and shell ${e.toFixed(2)} of the radius, ${pct(shellFraction(d, e))}` : "Share of volume in the outer shell against dimension, hidden until you answer"
  });
}
function RadiusPanel({
  C,
  width,
  height,
  d,
  e,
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
      padRight: 14,
      xDomain: [0, 1],
      yDomain: [0, 1],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: 4,
      edges: false
    }).axes();
    for (const k of [0, 0.5, 1]) p.label(`${Math.round(100 * k)}%`, p.left - 4, p.y(k) + 4, {
      align: "right",
      size: 10
    });
    for (const [v, t] of [[0, "0"], [0.5, "r/2"], [1, "r"]]) p.label(t, p.x(v), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("radius ρ", (p.left + p.right) / 2, p.bottom + 29, {
      align: "center",
      size: 11
    });
    if (!answered) return hidden(p);
    p.band(1 - e, 1, {
      color: C.acc,
      alpha: 0.16
    });
    p.curve(x => Math.pow(x, d), {
      color: C.acc,
      width: 2.25
    });
    p.label("volume inside ρ", p.x(0.04), p.y(0.86), {
      size: 10,
      color: C.fg
    });
    // a thin band has no room for its label, so put it just left of the band
    if (e < 0.15) p.label("shell", p.x(1 - e) - 4, p.top + 10, {
      align: "right",
      size: 10,
      color: C.acc
    });else p.label("shell", p.x(1 - e / 2), p.top + 10, {
      align: "center",
      size: 10,
      color: C.acc
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": answered ? `Share of the volume inside radius rho for d = ${d}, with the outer shell shaded` : "Share of the volume inside each radius, hidden until you answer"
  });
}
function Slider({
  C,
  label,
  value,
  min,
  max,
  step,
  onChange,
  aria,
  show
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      minWidth: "8.5em"
    }
  }, label), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: min,
    max: max,
    step: step,
    value: value,
    onChange: ev => onChange(+ev.target.value),
    "aria-label": aria,
    style: {
      flex: "1 1 120px",
      minWidth: "80px",
      accentColor: C.acc
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      minWidth: "3.5em",
      textAlign: "right"
    }
  }, show));
}
export default function ShellVolume() {
  const C = useClassColors();
  const [d, setD] = React.useState(100);
  const [e, setE] = React.useState(0.05);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 560;
  const half = narrow ? Math.min(w, 420) : Math.floor((w - 16) / 2);
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "The share of a ball's volume that lies in a thin outer shell, against the number of dimensions, and how the volume is spread over the radius."), /*#__PURE__*/React.createElement(Predict, {
    stem: "A ball in 100 dimensions has radius $r$. What share of its volume lies within $0.05r$ of its surface?",
    choices: [{
      text: "About 5%, the shell's share of the radius"
    }, {
      text: "About 40%, a little under half of it"
    }, {
      text: "Over 99%, nearly all of the volume",
      correct: true
    }],
    why: `Over 99%: the share is $1 - 0.95^{100} \\approx 0.994$. The core of radius $0.95r$ holds $0.95^{100}$ of the volume, and a number below 1 raised to the 100th power is tiny. The same shell holds ${pct(shellFraction(2, 0.05))} of a disc, ${pct(shellFraction(10, 0.05))} of a 10-dimensional ball, and more than half from 14 dimensions on.`,
    onReveal: () => {
      setAnswered(true);
      setD(100);
      setE(0.05);
    }
  }), /*#__PURE__*/React.createElement(Slider, {
    C: C,
    label: "dimensions d",
    value: d,
    min: 1,
    max: DMAX,
    step: 1,
    onChange: setD,
    aria: "Number of dimensions",
    show: d
  }), /*#__PURE__*/React.createElement(Slider, {
    C: C,
    label: "shell thickness \u03B5 / r",
    value: e,
    min: 0.01,
    max: 0.3,
    step: 0.01,
    onChange: setE,
    aria: "Shell thickness as a fraction of the radius",
    show: e.toFixed(2)
  }), /*#__PURE__*/React.createElement("div", {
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
  }, /*#__PURE__*/React.createElement(ShellPanel, {
    C: C,
    width: half,
    height: 220,
    d: d,
    e: e,
    answered: answered
  }), /*#__PURE__*/React.createElement(RadiusPanel, {
    C: C,
    width: half,
    height: 220,
    d: d,
    e: e,
    answered: answered
  })), answered && /*#__PURE__*/React.createElement("div", {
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
  }, "\u2015"), " your \u03B5 / r = ", e.toFixed(2)), /*#__PURE__*/React.createElement("span", null, /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, "\u2015"), " \u03B5 / r = ", FIXED.filter(x => Math.abs(x - e) > 1e-9).map(x => x.toFixed(2)).reverse().join(", "), ", top to bottom")), answered && /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, "d = ", d, ": the outer ", Math.round(100 * e), "% of the radius holds ", pct(shellFraction(d, e)), " of the volume"));
}