/* AUTO-GENERATED from rnn-unroll.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useClassColors, Figure, FigureSvg, Box, Arrow, Sym, port, useSteps, StepNav, useWidth, readoutStyle } from "@course";

/* Unrolling a recurrent network (note 15).

   Four clicks on the lecture's language-model example, "<start> The cat drank the"
   in, "The cat drank the milk" out:

     0  the folded unit: f reads x_t and the fed-back state, h reads the new state;
     1  the same unit copied once per word, the loop now a left-to-right chain;
     2  the forward pass, left to right, each step ending in its own loss;
     3  the backward pass, right to left, down from every loss and back along
        the chain of states.

   From the second click on, one column is selected (click any column; it starts
   on "cat", the step that should predict "drank"). Its boxes are highlighted, and
   the readout under the drawing writes that step's computation out: what it
   reads and writes, its forward equation, or its backward sum, whose two terms
   are the two bold arrows entering the column in the last step.

   Wide layout: time runs left to right, five columns. Narrow layout (below
   560px): time runs top to bottom, one row per step, so the labels keep a
   readable size on a phone instead of shrinking with a 700-wide viewBox. */

const IN = ["<start>", "The", "cat", "drank", "the"];
const OUT = ["The", "cat", "drank", "the", "milk"];
const T = IN.length;
function layout(narrow) {
  if (!narrow) {
    const col = k => 92 + k * 126;
    return {
      vb: "0 0 720 380",
      foldVb: "0 0 720 380",
      f: k => ({
        x: col(k) - 34,
        y: 222,
        w: 68,
        h: 46
      }),
      h: k => ({
        x: col(k) - 34,
        y: 122,
        w: 68,
        h: 46
      }),
      xAt: k => [col(k), 330],
      yAt: k => [col(k), 60],
      lAt: k => [col(k), 84],
      chainFrom: "right",
      chainTo: "left",
      up: true,
      hit: k => ({
        x: col(k) - 52,
        y: 36,
        width: 104,
        height: 320
      }),
      h0: [8, 245],
      fold: {
        f: {
          x: 326,
          y: 222,
          w: 68,
          h: 46
        },
        h: {
          x: 326,
          y: 122,
          w: 68,
          h: 46
        }
      }
    };
  }
  const row = k => 70 + k * 104;
  return {
    vb: "0 0 360 548",
    foldVb: "0 236 360 180",
    f: k => ({
      x: 92,
      y: row(k) - 23,
      w: 64,
      h: 46
    }),
    h: k => ({
      x: 196,
      y: row(k) - 23,
      w: 64,
      h: 46
    }),
    xAt: k => [44, row(k) + 4],
    yAt: k => [318, row(k) - 6],
    lAt: k => [318, row(k) + 14],
    chainFrom: "bottom",
    chainTo: "top",
    up: false,
    hit: k => ({
      x: 0,
      y: row(k) - 40,
      width: 360,
      height: 80
    }),
    h0: [124, 14],
    fold: {
      f: {
        x: 92,
        y: 277,
        w: 64,
        h: 46
      },
      h: {
        x: 196,
        y: 277,
        w: 64,
        h: 46
      }
    }
  };
}

// A parallel copy of a segment, shifted sideways by d, for the backward arrows.
const shift = (p, q, d) => {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
  const nx = -(q[1] - p[1]) / L,
    ny = (q[0] - p[0]) / L;
  return [[p[0] + nx * d, p[1] + ny * d], [q[0] + nx * d, q[1] + ny * d]];
};
const PHRASE = {
  display: "inline-block",
  whiteSpace: "nowrap",
  margin: "0 0.45em"
};
const q = w => `"${w}"`;
// One step's computation, phrase by phrase, so a narrow screen wraps between phrases.
// The selected column k is 0-based; the note's steps are 1-based.
function readout(i, k) {
  const t = k + 1,
    sub = x => /*#__PURE__*/React.createElement("sub", null, x);
  if (i === 0) return [/*#__PURE__*/React.createElement(React.Fragment, null, "h", sub("t"), " = f(h", sub("t−1"), ", x", sub("t"), ")"), /*#__PURE__*/React.createElement(React.Fragment, null, "y", sub("t"), " = h(h", sub("t"), ")"), /*#__PURE__*/React.createElement(React.Fragment, null, "Elman: f = tanh(W", sub("hh"), "h", sub("t−1"), " + W", sub("xh"), "x", sub("t"), "),"), /*#__PURE__*/React.createElement(React.Fragment, null, "h = \u03C3(W", sub("hy"), "h", sub("t"), ")")];
  if (i === 1) return [/*#__PURE__*/React.createElement(React.Fragment, null, "step ", t, " reads ", q(IN[k]), " and h", sub(t - 1), ","), /*#__PURE__*/React.createElement(React.Fragment, null, "writes h", sub(t), ","), /*#__PURE__*/React.createElement(React.Fragment, null, "predicts ", q(OUT[k]), ","), /*#__PURE__*/React.createElement(React.Fragment, null, "with the same W1, W2 as steps 1 to 5")];
  if (i === 2) return [/*#__PURE__*/React.createElement(React.Fragment, null, "h", sub(t), " = tanh(W", sub("hh"), "h", sub(t - 1), " + W", sub("xh"), "x", sub(t), ")"), /*#__PURE__*/React.createElement(React.Fragment, null, "needs h", sub(t - 1), " first, so steps run 1 \u2192 5;"), /*#__PURE__*/React.createElement(React.Fragment, null, "E = L", sub(1), " + \u2026 + L", sub(5))];
  return [/*#__PURE__*/React.createElement(React.Fragment, null, "\u2202E/\u2202h", sub(t), " = W", sub("hy"), "\u1D40\u03B4", sub(t), /*#__PURE__*/React.createElement("sup", null, "o"), " (from L", sub(t), ")"), t < T ? /*#__PURE__*/React.createElement(React.Fragment, null, "+ W", sub("hh"), "\u1D40\u03B4", sub(t + 1), " (from step ", t + 1, ")") : /*#__PURE__*/React.createElement(React.Fragment, null, "+ 0 (no later step)"), t < T ? /*#__PURE__*/React.createElement(React.Fragment, null, "needs \u03B4", sub(t + 1), " first, so steps run 5 \u2192 1") : /*#__PURE__*/React.createElement(React.Fragment, null, "the backward pass starts here")];
}
const LABELS = ["The recurrent unit", "Unrolled over five words", "Forward pass: left to right", "Backward pass: right to left"];
const CAPTIONS = ["One recurrent unit. The box *f* combines the current input with the previous state, fed back around the loop, into the new state; the box *g* reads the output off that state. *f* has weights W1 and *g* has weights W2.", "The same unit drawn once per word, every *f* box with the same weights W1 and every *g* box with W2. The loop has become a chain of states from h₀ to h₅, and the graph has no cycle: it is a feed-forward network five layers deep. Click a column to follow one step.", "The forward pass computes the states h₁ to h₅ in order. Each step reads the true previous word and predicts the next one, and its own loss scores that prediction; the sequence's loss is the sum of the five.", "The backward pass starts at the last step and runs right to left. The selected state receives two derivatives, drawn bold: one from its own loss and one from the state after it, which is why the steps are processed in reverse. The gradient for W1 or W2 is the sum over all five copies."];
export default function RnnUnroll() {
  const C = useClassColors();
  const s = useSteps(4);
  const [sel, setSel] = React.useState(2);
  const ref = React.useRef(null);
  const narrow = useWidth(ref) < 560;
  const G = layout(narrow);
  const i = s.i;
  const fwdTone = i >= 2 ? "fg" : "muted";
  const fs = narrow ? 13 : 13.5;
  let body;
  if (i === 0) {
    const F = G.fold.f,
      H = G.fold.h;
    const xb = narrow ? [44, F.y + F.h / 2 + 4] : [F.x + F.w / 2, 330];
    const yb = narrow ? [318, H.y + H.h / 2 + 4] : [H.x + H.w / 2, 60];
    // The loop leaves the new-state edge and re-enters f from below (wide) or the left (narrow).
    // The loop leaves the h_t edge between the boxes and re-enters f from the side.
    const mid = narrow ? [(F.x + F.w + H.x) / 2, F.y + F.h / 2] : [F.x + F.w / 2, (H.y + H.h + F.y) / 2];
    const loop = narrow ? `M ${mid[0]} ${mid[1]} C ${mid[0]} ${F.y + F.h + 70}, ${F.x + F.w / 2} ${F.y + F.h + 70}, ${F.x + F.w / 2} ${F.y + F.h + 4}` : `M ${mid[0]} ${mid[1]} C ${F.x - 70} ${mid[1]}, ${F.x - 70} ${F.y + F.h / 2}, ${F.x - 4} ${F.y + F.h / 2}`;
    body = /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement(Box, {
      x: F.x,
      y: F.y,
      w: F.w,
      h: F.h,
      C: C,
      lines: [{
        t: "f_{W1}",
        size: 15,
        math: true
      }]
    }), /*#__PURE__*/React.createElement(Box, {
      x: H.x,
      y: H.y,
      w: H.w,
      h: H.h,
      C: C,
      lines: [{
        t: "g_{W2}",
        size: 15,
        math: true
      }]
    }), /*#__PURE__*/React.createElement(Arrow, {
      from: narrow ? [xb[0] + 30, xb[1] - 4] : [xb[0], xb[1] - 16],
      to: port(F, narrow ? "left" : "bottom"),
      C: C,
      tone: "fg"
    }), /*#__PURE__*/React.createElement(Arrow, {
      from: port(F, narrow ? "right" : "top"),
      to: port(H, narrow ? "left" : "bottom"),
      C: C,
      tone: "fg"
    }), /*#__PURE__*/React.createElement(Arrow, {
      from: port(H, narrow ? "right" : "top"),
      to: narrow ? [yb[0] - 26, yb[1] - 4] : [yb[0], yb[1] + 10],
      C: C,
      tone: "fg"
    }), /*#__PURE__*/React.createElement("path", {
      d: loop,
      fill: "none",
      stroke: C.fg,
      strokeWidth: "1.5",
      markerEnd: "url(#fig-arrow-fg)"
    }), /*#__PURE__*/React.createElement(Sym, {
      x: xb[0],
      y: xb[1],
      text: "x_t",
      size: fs,
      fill: C.fg,
      anchor: "middle"
    }), /*#__PURE__*/React.createElement(Sym, {
      x: yb[0],
      y: yb[1],
      text: "y_t",
      size: fs,
      fill: C.fg,
      anchor: "middle"
    }), /*#__PURE__*/React.createElement(Sym, {
      x: narrow ? mid[0] : mid[0] + 12,
      y: narrow ? mid[1] - 10 : mid[1] + 5,
      text: "h_t",
      size: fs,
      fill: C.fg,
      anchor: narrow ? "middle" : "start"
    }), /*#__PURE__*/React.createElement(Sym, {
      x: narrow ? mid[0] + 8 : F.x - 58,
      y: narrow ? F.y + F.h + 52 : (mid[1] + F.y + F.h / 2) / 2 + 5,
      text: "h_{t\u22121}",
      size: fs,
      fill: C.muted,
      anchor: narrow ? "start" : "end"
    }));
  } else {
    const nodes = [];
    for (let k = 0; k < T; k++) {
      const F = G.f(k),
        H = G.h(k);
      const [xx, xy] = G.xAt(k),
        [yx, yy] = G.yAt(k),
        [lx, ly] = G.lAt(k);
      const xEnd = narrow ? [xx + 34, xy - 4] : [xx, xy - 18];
      const yEnd = narrow ? [yx - 34, yy + 4] : [yx, yy + 34];
      const fIn = port(F, narrow ? "left" : "bottom");
      const fOut = port(F, narrow ? "right" : "top"),
        hIn = port(H, narrow ? "left" : "bottom");
      const hOut = port(H, narrow ? "right" : "top");
      nodes.push(/*#__PURE__*/React.createElement("g", {
        key: k
      }, /*#__PURE__*/React.createElement(Box, {
        x: F.x,
        y: F.y,
        w: F.w,
        h: F.h,
        C: C,
        tone: k === sel ? "acc" : undefined,
        lines: [{
          t: "f_{W1}",
          size: 14,
          math: true
        }]
      }), /*#__PURE__*/React.createElement(Box, {
        x: H.x,
        y: H.y,
        w: H.w,
        h: H.h,
        C: C,
        tone: k === sel ? "acc" : undefined,
        lines: [{
          t: "g_{W2}",
          size: 14,
          math: true
        }]
      }), /*#__PURE__*/React.createElement(Arrow, {
        from: xEnd,
        to: fIn,
        C: C,
        tone: fwdTone
      }), /*#__PURE__*/React.createElement(Arrow, {
        from: fOut,
        to: hIn,
        C: C,
        tone: fwdTone
      }), /*#__PURE__*/React.createElement(Arrow, {
        from: hOut,
        to: yEnd,
        C: C,
        tone: fwdTone
      }), /*#__PURE__*/React.createElement(Sym, {
        x: xx,
        y: xy,
        text: `x_${k + 1}`,
        size: fs,
        fill: C.fg,
        anchor: "middle"
      }), /*#__PURE__*/React.createElement("text", {
        x: xx,
        y: xy + 17,
        fontSize: "12.5",
        textAnchor: "middle",
        fill: C.muted
      }, IN[k]), /*#__PURE__*/React.createElement("text", {
        x: yx,
        y: yy,
        fontSize: "13",
        textAnchor: "middle",
        fontWeight: k === sel ? 700 : 600,
        fill: k === sel ? C.acc : C.fg
      }, OUT[k]), i >= 2 ? /*#__PURE__*/React.createElement(Sym, {
        x: lx,
        y: ly,
        text: `L_${k + 1}`,
        size: 12.5,
        fill: C.muted,
        anchor: "middle"
      }) : null, i >= 3 ? (() => {
        const [a1, b1] = shift(fOut, hIn, narrow ? 9 : -9);
        const [a2, b2] = shift(hOut, yEnd, narrow ? 9 : -9);
        const [a3, b3] = shift(xEnd, fIn, narrow ? 9 : -9);
        return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("g", {
          opacity: k === sel ? 1 : 0.45
        }, /*#__PURE__*/React.createElement(Arrow, {
          from: b2,
          to: a2,
          C: C,
          tone: "acc",
          width: k === sel ? 1.8 : 1.3
        }), /*#__PURE__*/React.createElement(Arrow, {
          from: b1,
          to: a1,
          C: C,
          tone: "acc",
          width: k === sel ? 2.6 : 1.3
        }), /*#__PURE__*/React.createElement(Arrow, {
          from: b3,
          to: a3,
          C: C,
          tone: "acc",
          width: 1.3
        })));
      })() : null));
      nodes.push(/*#__PURE__*/React.createElement("rect", _extends({
        key: "hit" + k
      }, G.hit(k), {
        fill: "transparent",
        style: {
          cursor: "pointer"
        },
        onClick: () => setSel(k),
        "aria-label": `Select step ${k + 1}`
      })));
      if (k < T - 1) {
        const p = port(F, G.chainFrom),
          q = port(G.f(k + 1), G.chainTo);
        const [ba, bb] = shift(p, q, narrow ? 9 : 9);
        nodes.push(/*#__PURE__*/React.createElement("g", {
          key: "c" + k
        }, /*#__PURE__*/React.createElement(Arrow, {
          from: p,
          to: q,
          C: C,
          tone: fwdTone
        }), /*#__PURE__*/React.createElement(Sym, {
          x: (p[0] + q[0]) / 2 + (narrow ? -24 : 0),
          y: (p[1] + q[1]) / 2 + (narrow ? 4 : -8),
          text: `h_${k + 1}`,
          size: 12.5,
          fill: C.muted,
          anchor: "middle"
        }), i >= 3 ? /*#__PURE__*/React.createElement("g", {
          opacity: k === sel ? 1 : 0.45
        }, /*#__PURE__*/React.createElement(Arrow, {
          from: bb,
          to: ba,
          C: C,
          tone: "acc",
          width: k === sel ? 2.6 : 1.3
        })) : null));
      }
    }
    const F0 = G.f(0);
    const h0To = port(F0, narrow ? "top" : "left");
    body = /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement(Arrow, {
      from: narrow ? [h0To[0], G.h0[1] + 8] : [G.h0[0] + 22, h0To[1]],
      to: h0To,
      C: C,
      tone: fwdTone
    }), /*#__PURE__*/React.createElement(Sym, {
      x: narrow ? h0To[0] - 22 : G.h0[0],
      y: narrow ? G.h0[1] + 18 : h0To[1] - 8,
      text: "h_0",
      size: 12.5,
      fill: C.muted
    }), nodes);
  }
  return /*#__PURE__*/React.createElement(Figure, {
    title: "A recurrent unit and its unrolled form on the sentence 'The cat drank the milk': the loop becomes a chain of five copies with shared weights, the forward pass runs left to right with a loss at each step, and the backward pass runs right to left.",
    caption: CAPTIONS[i]
  }, /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: LABELS
  }), /*#__PURE__*/React.createElement("div", {
    ref: ref
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: i === 0 ? G.foldVb : G.vb,
    maxWidth: narrow ? 380 : 720,
    ariaLabel: i === 0 ? "A single recurrent unit with a feedback loop" : "Five copies of the recurrent unit chained left to right"
  }, body)), /*#__PURE__*/React.createElement("p", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      textAlign: "center",
      lineHeight: 1.7
    }
  }, readout(i, sel).map((ph, k) => /*#__PURE__*/React.createElement("span", {
    key: k,
    style: PHRASE
  }, ph))));
}