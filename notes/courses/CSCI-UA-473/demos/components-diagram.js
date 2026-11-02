/* AUTO-GENERATED from components-diagram.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, Figure, FigureSvg, Box, Lines, Arrow, TeX, port, useSteps, StepNav, useTypeset, useWidth } from "@course";

/* The components-of-a-learning-system diagram (note 03, L3 slides 7-13).

   The deck draws this figure six times, adding one box per click: target, data,
   i.i.d. annotation, hypothesis set, algorithm, final hypothesis. That build order
   IS the lesson — it is why the note calls the figure "built up incrementally" —
   so this replays it rather than showing the end state. The note asks what the
   bank's only window onto the target is before the figure answers, so the build is
   a click stepper (useSteps) rather than a timer: the reader gets the pause the
   lecturer's click gives, and Show all jumps to the finished chart.

   One addition the slide does not make, and the note's prose does: a dashed
   boundary around what 𝒜 actually sees. The lecturer says it out loud; nothing in
   the picture shows that f sits outside the algorithm's world.

   Each node's symbol line is real TeX rather than Unicode: 𝕏, 𝕐, ℍ and 𝒜 come from
   three different Unicode blocks and a sans-serif stack resolves them from three
   different fallback fonts, which drew ℍ as a narrow "IH". */

const N = {
  f: {
    x: 150,
    y: 14,
    w: 270,
    h: 58
  },
  D: {
    x: 96,
    y: 124,
    w: 378,
    h: 62
  },
  A: {
    x: 80,
    y: 238,
    w: 400,
    h: 76
  },
  H: {
    x: 170,
    y: 376,
    w: 220,
    h: 58
  },
  g: {
    x: 530,
    y: 248,
    w: 176,
    h: 62
  }
};

// stacked layout for phones: captions shrink to one line under each node
const NN = {
  f: {
    x: 30,
    y: 8,
    w: 300,
    h: 56
  },
  D: {
    x: 14,
    y: 112,
    w: 332,
    h: 56
  },
  H: {
    x: 70,
    y: 214,
    w: 260,
    h: 56
  },
  A: {
    x: 10,
    y: 314,
    w: 340,
    h: 70
  },
  g: {
    x: 190,
    y: 436,
    w: 160,
    h: 56
  }
};
const STEPS = 7;
const LABELS = ["The target", "The data", "The i.i.d. assumption", "The hypothesis set", "The algorithm", "The final hypothesis", "What the algorithm sees"];
const CAPTIONS = ["The bank wants the ideal credit approval formula, the true relationship `f` between a customer's characteristics and what the bank can make from them. Nobody has it. What is the only thing the bank does have to go on? Take a guess before clicking.", "The historical records of current customers, `D`, one pair `(x, y)` per customer. This is the only window onto `f`.", "The records are assumed independent and identically distributed. That assumption is what lets a finite `D` say anything about customers the bank has not seen.", "The family of candidate functions the bank is willing to consider, `H`. Nothing yet says where `f` sits relative to it.", "The learning algorithm `A` takes `D` and `H` and picks one function out of `H`. It is never handed `f`.", "The pick is the final hypothesis `g`, the learned approval function, and the hope is `g ≈ f`.", "Everything the algorithm can see lies inside the dashed boundary: `D`, `H` and `A`. The target `f` is outside it, so everything `A` can know about `f` arrives through the `N` samples in `D`."];
export default function ComponentsDiagram() {
  const C = useClassColors();
  const box = React.useRef(null);
  const s = useSteps(STEPS);
  const step = s.i;
  const narrow = useWidth(box) < 560;
  // Switching layouts mounts a fresh set of TeX nodes, so typeset again on every flip.
  useTypeset([C, step, narrow]);
  const cap = {
    size: 11.5,
    fill: C.acc
  };
  const fade = at => ({
    transition: "opacity .45s ease",
    opacity: step >= at ? 1 : 0
  });
  const Node = ({
    n,
    label,
    tex,
    at,
    tone,
    texSize = 16,
    shape
  }) => {
    const fg = tone === "solid" ? C.bg : C.fg;
    return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Box, {
      x: n.x,
      y: n.y,
      w: n.w,
      h: n.h,
      shape: shape,
      C: C,
      tone: tone,
      step: step,
      at: at
    }), /*#__PURE__*/React.createElement("text", {
      x: n.x + n.w / 2,
      y: n.y + 22,
      textAnchor: "middle",
      fontSize: "13",
      fill: fg,
      style: fade(at)
    }, label), /*#__PURE__*/React.createElement(TeX, {
      x: n.x + n.w / 2,
      y: n.y + n.h - 12,
      w: n.w,
      anchor: "middle",
      size: texSize,
      fill: fg,
      tex: tex,
      step: step,
      at: at
    }));
  };
  const ell = (n, x) => {
    // top and bottom y of the ellipse A at abscissa x
    const cx = n.x + n.w / 2,
      cy = n.y + n.h / 2,
      k = Math.sqrt(Math.max(0, 1 - ((x - cx) / (n.w / 2)) ** 2));
    return [cy - n.h / 2 * k, cy + n.h / 2 * k];
  };
  const narrowSvg = () => {
    const c = {
      size: 11.5,
      fill: C.acc,
      anchor: "middle"
    };
    return /*#__PURE__*/React.createElement(FigureSvg, {
      viewBox: "0 0 360 522",
      maxWidth: 420,
      ariaLabel: "Block diagram, stacked: unknown target function f; training data D drawn from it; hypothesis set H; the learning algorithm A takes D and H and outputs the final hypothesis g, which approximates f. A dashed boundary marks D, H and A as the only things the algorithm can see."
    }, /*#__PURE__*/React.createElement("g", {
      style: fade(6)
    }, /*#__PURE__*/React.createElement("rect", {
      x: 4,
      y: 100,
      width: 352,
      height: 322,
      rx: 12,
      fill: C.acc,
      fillOpacity: 0.05,
      stroke: C.acc,
      strokeWidth: "1.2",
      strokeDasharray: "7 5"
    }), /*#__PURE__*/React.createElement(Lines, {
      x: 14,
      y: 404,
      size: 11.5,
      fill: C.acc,
      lines: ["everything the algorithm can see", "(the target f is outside it)"]
    })), /*#__PURE__*/React.createElement(Node, {
      n: NN.f,
      at: 0,
      label: "Unknown Target Function",
      tex: "f : \\mathcal X \\to \\mathcal Y"
    }), /*#__PURE__*/React.createElement(Lines, _extends({
      x: 180,
      y: 80,
      step: step,
      at: 0
    }, c, {
      lines: ["the ideal credit approval formula"]
    })), /*#__PURE__*/React.createElement(Arrow, {
      from: [180, 86],
      to: [180, 112],
      C: C,
      step: step,
      at: 1
    }), /*#__PURE__*/React.createElement(Node, {
      n: NN.D,
      at: 1,
      label: "Training Data",
      texSize: 12.5,
      tex: "D = \\{(x^1, y^1),\\, (x^2, y^2),\\, \\dots,\\, (x^N, y^N)\\}"
    }), /*#__PURE__*/React.createElement(Lines, _extends({
      x: 180,
      y: 185,
      step: step,
      at: 1
    }, c, {
      lines: ["historical records: the only window onto f"]
    })), /*#__PURE__*/React.createElement(Lines, {
      x: 180,
      y: 201,
      step: step,
      at: 2,
      size: 11.5,
      fill: C.neg,
      anchor: "middle",
      lines: ["assumed i.i.d.: independent, identically distributed"]
    }), /*#__PURE__*/React.createElement(Node, {
      n: NN.H,
      at: 3,
      label: "Hypothesis Set",
      tex: "\\mathbb H",
      texSize: 18
    }), /*#__PURE__*/React.createElement(Lines, _extends({
      x: 200,
      y: 287,
      step: step,
      at: 3
    }, c, {
      lines: ["candidate predictive functions"]
    })), /*#__PURE__*/React.createElement(Arrow, {
      from: [30, port(NN.D, "bottom")[1]],
      to: [30, ell(NN.A, 30)[0]],
      C: C,
      step: step,
      at: 4
    }), /*#__PURE__*/React.createElement(Arrow, {
      from: [200, 293],
      to: [200, ell(NN.A, 200)[0]],
      C: C,
      step: step,
      at: 4
    }), /*#__PURE__*/React.createElement(Node, {
      n: NN.A,
      at: 4,
      label: "Learning Algorithm",
      shape: "ellipse",
      tone: "solid",
      tex: "\\mathcal A",
      texSize: 18
    }), /*#__PURE__*/React.createElement(Arrow, {
      from: [300, ell(NN.A, 300)[1]],
      to: [300, NN.g.y],
      C: C,
      step: step,
      at: 5
    }), /*#__PURE__*/React.createElement(Node, {
      n: NN.g,
      at: 5,
      label: "Final Hypothesis",
      tex: "g \\approx f"
    }), /*#__PURE__*/React.createElement(Lines, _extends({
      x: 270,
      y: 510,
      step: step,
      at: 5
    }, c, {
      lines: ["the learned approval function"]
    })));
  };
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The components of a learning system: the unknown target f, the training data D drawn from it, the hypothesis set H, the learning algorithm A that sees only D and H, and the final hypothesis g that approximates f.",
    caption: CAPTIONS[step]
  }, /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: LABELS
  }), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, narrow ? narrowSvg() : /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: "0 0 790 476",
    maxWidth: 760,
    ariaLabel: "Block diagram: unknown target function f maps X to Y; training data D is drawn from it; the learning algorithm A takes D and the hypothesis set H and outputs the final hypothesis g, which approximates f. A dashed boundary marks D, H and A as the only things the algorithm can see."
  }, /*#__PURE__*/React.createElement("g", {
    style: fade(6)
  }, /*#__PURE__*/React.createElement("rect", {
    x: 62,
    y: 110,
    width: 424,
    height: 334,
    rx: 12,
    fill: C.acc,
    fillOpacity: 0.05,
    stroke: C.acc,
    strokeWidth: "1.2",
    strokeDasharray: "7 5"
  }), /*#__PURE__*/React.createElement("text", {
    x: 66,
    y: 460,
    fontSize: "11.5",
    fill: C.acc
  }, "everything the algorithm can see (the target f is outside it)")), /*#__PURE__*/React.createElement(Node, {
    n: N.f,
    at: 0,
    label: "Unknown Target Function",
    tex: "f : \\mathcal X \\to \\mathcal Y"
  }), /*#__PURE__*/React.createElement(Lines, _extends({
    x: 436,
    y: 30,
    step: step,
    at: 0
  }, cap, {
    lines: ["(true relationship between a customer's", "characteristics and what the bank can make", "from them: the ideal credit approval formula)"]
  })), /*#__PURE__*/React.createElement(Arrow, {
    from: port(N.f, "bottom"),
    to: port(N.D, "top"),
    C: C,
    step: step,
    at: 1
  }), /*#__PURE__*/React.createElement(Node, {
    n: N.D,
    at: 1,
    label: "Training Data",
    texSize: 15,
    tex: "D = \\{(x^1, y^1),\\, (x^2, y^2),\\, \\dots,\\, (x^N, y^N)\\}"
  }), /*#__PURE__*/React.createElement(Lines, _extends({
    x: 500,
    y: 138,
    step: step,
    at: 1
  }, cap, {
    lines: ["(historical records of current", "customers: the only window", "onto the ideal formula)"]
  })), /*#__PURE__*/React.createElement(Lines, {
    x: 6,
    y: 24,
    step: step,
    at: 2,
    size: 11,
    fill: C.neg,
    lines: ["Data points are", "typically assumed", "to be Independent", "and Identically", "Distributed (i.i.d.)"]
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: [70, 96],
    to: [118, 120],
    C: C,
    tone: "neg",
    step: step,
    at: 2,
    width: 1.3
  }), /*#__PURE__*/React.createElement(Node, {
    n: N.H,
    at: 3,
    label: "Hypothesis Set",
    tex: "\\mathbb H",
    texSize: 18
  }), /*#__PURE__*/React.createElement(Lines, _extends({
    x: 500,
    y: 386,
    step: step,
    at: 3
  }, cap, {
    lines: ["(the family of functions believed to", "best approximate f: the set of", "candidate predictive functions)"]
  })), /*#__PURE__*/React.createElement(Arrow, {
    from: port(N.D, "bottom"),
    to: port(N.A, "top"),
    C: C,
    step: step,
    at: 4
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: port(N.H, "top"),
    to: port(N.A, "bottom"),
    C: C,
    step: step,
    at: 4
  }), /*#__PURE__*/React.createElement(Node, {
    n: N.A,
    at: 4,
    label: "Learning Algorithm",
    shape: "ellipse",
    tone: "solid",
    tex: "\\mathcal A",
    texSize: 18
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: port(N.A, "right"),
    to: port(N.g, "left"),
    C: C,
    step: step,
    at: 5
  }), /*#__PURE__*/React.createElement(Node, {
    n: N.g,
    at: 5,
    label: "Final Hypothesis",
    tex: "g \\approx f"
  }), /*#__PURE__*/React.createElement(Lines, _extends({
    x: 618,
    y: 330,
    step: step,
    at: 5
  }, cap, {
    anchor: "middle",
    lines: ["(the learned credit", "approval function)"]
  })))));
}