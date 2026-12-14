/* AUTO-GENERATED from contrastive-collapse.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, useWidth, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { sslViews, sslEncode, trainSiamese } from "@course/logic";

// readout phrases never break inside, only at the separators between them
const Seg = ({
  children
}) => /*#__PURE__*/React.createElement("span", {
  style: {
    whiteSpace: "nowrap"
  }
}, children);

/* Collapse in contrastive learning (note 23).

   Four X-rays, each seen as three augmented views. A view is three numbers: two describe what is
   in the picture and the third is its exposure, which the augmentation sets at random. A linear
   encoder z = W x maps each view to the plane. Full-batch gradient descent runs for 300 steps from
   the same start, either on L_sim alone (the squared distance between two views of one X-ray) or on
   L_sim + L_dsim (L_dsim = max(0, 1 - D)^2 between views of different X-rays). Left: the twelve
   embeddings, the views of one X-ray joined by lines. Right: the spread of the embeddings (mean
   distance from their centroid) and both losses against the step. The reader guesses where pull
   alone leads before the controls unlock. */

const R = 1.6,
  WMAX = 720,
  STEPS = 300;
const VIEWS = sslViews(3);
const RUNS = {
  pull: trainSiamese(VIEWS, {
    push: false
  }),
  both: trainSiamese(VIEWS, {
    push: true
  })
};
function PlanePanel({
  C,
  size,
  W
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const cols = [C.pos, C.neg, C.acc, C.fg];
    const p = new Plot(cv, {
      width: size,
      height: size,
      pad: 0,
      padTop: 0,
      padRight: 0,
      xDomain: [-R, R],
      yDomain: [-R, R],
      colors: C
    });
    cv.style.height = `${size}px`;
    p.grid({
      xTicks: 4,
      yTicks: 4,
      edges: false
    }).axes({
      atX: 0,
      atY: 0
    });
    const Z = VIEWS.map(v => sslEncode(W, v.x));
    for (let img = 0; img < 4; img++) {
      const idx = VIEWS.map((v, i) => v.img === img ? i : -1).filter(i => i >= 0);
      p.polyline([...idx, idx[0]].map(i => Z[i]), {
        color: cols[img],
        width: 1.25
      });
    }
    Z.forEach((z, i) => p.dot(z[0], z[1], {
      color: cols[VIEWS[i].img],
      r: 4.5
    }));
    p.label("embedding plane", 8, 16, {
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
    "aria-label": "Twelve embeddings in the plane, three views of each of four X-rays, the views of one X-ray joined by lines"
  });
}
function CurvePanel({
  C,
  width,
  height,
  run,
  step,
  push
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const top = 1.3;
    const p = new Plot(cv, {
      width,
      height,
      pad: 40,
      padTop: 12,
      padRight: 14,
      xDomain: [0, STEPS],
      yDomain: [0, top],
      colors: C
    });
    cv.style.height = `${height}px`;
    p.grid({
      yTicks: 4,
      edges: false
    }).axes();
    for (const v of [0, 0.5, 1]) p.label(String(v), p.left - 4, p.y(v) + 4, {
      align: "right",
      size: 10
    });
    for (const s of [0, 100, 200, 300]) p.label(String(s), p.x(s), p.bottom + 13, {
      align: "center",
      size: 10
    });
    p.label("training step", (p.left + p.right) / 2, p.bottom + 29, {
      align: "center",
      size: 11
    });
    const H = run.slice(0, step + 1);
    p.polyline(H.map((h, s) => [s, h.spread]), {
      color: C.fg,
      width: 2
    });
    p.polyline(H.map((h, s) => [s, Math.min(top, h.sim)]), {
      color: C.acc,
      width: 2
    });
    p.polyline(H.map((h, s) => [s, Math.min(top, h.dsim)]), {
      color: C.neg,
      width: 1.5,
      dash: [5, 4]
    });
    const end = run[step];
    p.dot(step, end.spread, {
      color: C.fg,
      r: 3.5
    });
    p.label("spread", p.right - 4, p.y(end.spread) - 6, {
      align: "right",
      size: 10,
      color: C.fg
    });
    p.label("L_sim", p.left + 6, p.y(Math.min(top, run[0].sim)) + 14, {
      size: 10,
      color: C.acc
    });
    p.label(push ? "L_dsim (trained)" : "L_dsim (not trained)", p.right - 4, p.y(Math.min(top, end.dsim)) + (end.dsim > 0.5 ? 26 : -16), {
      align: "right",
      size: 10,
      color: C.neg
    });
  });
  return /*#__PURE__*/React.createElement("canvas", {
    ref: ref,
    style: {
      display: "block",
      width: `${width}px`,
      maxWidth: "100%"
    },
    "aria-label": `Spread of the embeddings and both losses against the training step, at step ${step}: spread ${run[step].spread.toFixed(2)}`
  });
}
export default function ContrastiveCollapse() {
  const C = useClassColors();
  const [mode, setMode] = React.useState("pull");
  const [step, setStep] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [answered, setAnswered] = React.useState(false);
  const wrap = React.useRef(null);
  const w = useWidth(wrap, WMAX);
  const narrow = w < 600;
  const size = narrow ? Math.min(w, 360) : Math.min(330, Math.floor((w - 16) / 2));
  const right = narrow ? Math.min(w, 420) : w - size - 16;
  React.useEffect(() => {
    if (!playing) return;
    if (step >= STEPS) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setStep(s => Math.min(STEPS, s + 3)), 30);
    return () => clearTimeout(t);
  }, [playing, step]);
  const run = RUNS[mode],
    h = run[step];
  const pick = m => {
    setMode(m);
    setStep(0);
    setPlaying(true);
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
  }, "Twelve views of four X-rays embedded by a linear encoder, trained either to pull the views of each X-ray together or to pull them together and push different X-rays apart."), /*#__PURE__*/React.createElement(Predict, {
    stem: "Train the encoder on $L_{sim} = D(z_1, z_2)^2$ alone, so that every step pulls the views of each X-ray closer together and nothing else. Where do the twelve views end up?",
    choices: [{
      text: "All twelve on a single point",
      correct: true
    }, {
      text: "In four tight groups, one per X-ray"
    }, {
      text: "Spread as before, each view where it began"
    }],
    why: `On a single point. The cheapest way to make two views close is to make every embedding small: after ${STEPS} steps $W$ is almost zero, the spread has fallen from ${RUNS.pull[0].spread.toFixed(2)} to ${RUNS.pull[STEPS].spread.toFixed(2)} and $L_{sim}$ is essentially 0, a perfect loss from an encoder that tells no two X-rays apart. Switch to pull and push to see the fix.`,
    onReveal: () => {
      setAnswered(true);
      pick("pull");
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(mode === "pull", !answered), {
    onClick: () => pick("pull")
  }), "Pull only"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(mode === "both", !answered), {
    onClick: () => pick("both")
  }), "Pull and push"), /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      marginLeft: "4px"
    }
  }, "step"), /*#__PURE__*/React.createElement("input", {
    type: "range",
    min: 0,
    max: STEPS,
    step: 1,
    value: step,
    disabled: !answered,
    onChange: ev => {
      setPlaying(false);
      setStep(+ev.target.value);
    },
    "aria-label": "Training step",
    style: {
      flex: "1 1 120px",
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
  }, step)), /*#__PURE__*/React.createElement("div", {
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
  }, /*#__PURE__*/React.createElement(PlanePanel, {
    C: C,
    size: size,
    W: h.W
  }), /*#__PURE__*/React.createElement(CurvePanel, {
    C: C,
    width: right,
    height: narrow ? 190 : 230,
    run: run,
    step: step,
    push: mode === "both"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center"
    }
  }, /*#__PURE__*/React.createElement(Seg, null, "spread ", h.spread.toFixed(2)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "L_sim ", h.sim.toFixed(3)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "L_dsim ", h.dsim.toFixed(3)), " \xB7 ", /*#__PURE__*/React.createElement(Seg, null, "weight on exposure ", h.expo.toFixed(2))));
}