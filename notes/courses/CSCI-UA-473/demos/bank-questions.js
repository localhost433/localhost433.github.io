/* AUTO-GENERATED from bank-questions.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, Figure, FigureSvg, Sym, Lines, useWidth, useSteps, StepNav } from "@course";

/* One signal, three questions (note 07, the opening of L7).

   The lecture builds this one line at a time: the bank's first question and its
   answer, the second and its answer, then "can we ask something in the middle?"
   alone on the slide before the third question appears. The figure keeps that
   order and lets the reader click through it. Each card draws what its model does
   to the signal s = w.x: sign(s) jumps between -1 and +1, s itself runs off both
   ends, and the logistic sigma(s) is a smooth climb from 0 to 1. The third card
   is a dashed blank for one step, so the question is open before it is answered.

   Narrow screens stack the cards (useWidth), since three 210-unit cards shrunk to
   a phone's width would put the text at about 6px. */

const CW = 210,
  CH = 236,
  GAP = 25;

// The mini plot of h against s inside a card: s runs over [-3, 3].
function curve(kind, x0, y0, w, h) {
  const sx = s => x0 + (s + 3) / 6 * w;
  if (kind === "sign") {
    const lo = y0 + h * 0.82,
      hi = y0 + h * 0.18;
    return `M${sx(-3)},${lo} L${sx(0)},${lo} M${sx(0)},${hi} L${sx(3)},${hi}`;
  }
  if (kind === "line") {
    // Two rays out from the middle, split into separate paths by the caller so each
    // gets an arrowhead at its far end (the markers are orient="auto", so a
    // markerStart would point inward).
    const cx = sx(0),
      cy = y0 + h / 2;
    return `M${cx},${cy} L${sx(3)},${y0} M${cx},${cy} L${sx(-3)},${y0 + h}`;
  }
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const s = -3 + 6 * i / 48,
      v = 1 / (1 + Math.exp(-1.6 * s));
    pts.push(`${i ? "L" : "M"}${sx(s).toFixed(1)},${(y0 + h * (0.85 - 0.7 * v)).toFixed(1)}`);
  }
  return pts.join(" ");
}
const CARDS = [{
  q: "Extend credit?",
  out: "output: +1 or −1",
  model: "h(x) = sign(s)",
  how: "classification, PLA (L3)",
  kind: "sign"
}, {
  q: "How much credit?",
  out: "output: any real number",
  model: "h(x) = s",
  how: "regression, closed form (L5)",
  kind: "line"
}, {
  q: "Probability of default?",
  out: "output: between 0 and 1",
  model: "h(x) = σ(s)",
  how: "logistic regression, this lecture",
  kind: "sigmoid"
}];
function Card({
  x,
  y,
  card,
  C,
  opacity,
  accent
}) {
  const px = x + 30,
    pw = CW - 60,
    py = y + 72,
    ph = 82;
  const sign = card.kind === "sign",
    sig = card.kind === "sigmoid";
  return /*#__PURE__*/React.createElement("g", {
    style: {
      opacity,
      transition: "opacity .45s ease"
    }
  }, /*#__PURE__*/React.createElement("rect", {
    x: x,
    y: y,
    width: CW,
    height: CH,
    rx: 8,
    fill: C.bg,
    stroke: accent ? C.acc : C.border,
    strokeWidth: accent ? 2 : 1.2
  }), /*#__PURE__*/React.createElement(Sym, {
    x: x + CW / 2,
    y: y + 28,
    text: card.q,
    size: 15,
    weight: 600,
    fill: C.fg,
    anchor: "middle"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: x + CW / 2,
    y: y + 50,
    text: card.out,
    size: 12,
    fill: C.muted,
    anchor: "middle"
  }), /*#__PURE__*/React.createElement("line", {
    x1: px,
    y1: py + ph / 2,
    x2: px + pw,
    y2: py + ph / 2,
    stroke: C.border,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement("line", {
    x1: px + pw / 2,
    y1: py,
    x2: px + pw / 2,
    y2: py + ph,
    stroke: C.border,
    strokeWidth: "1"
  }), sig ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("line", {
    x1: px,
    y1: py + ph * 0.15,
    x2: px + pw,
    y2: py + ph * 0.15,
    stroke: C.muted,
    strokeDasharray: "3 3",
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement("line", {
    x1: px,
    y1: py + ph * 0.85,
    x2: px + pw,
    y2: py + ph * 0.85,
    stroke: C.muted,
    strokeDasharray: "3 3",
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: px - 6,
    y: py + ph * 0.15 + 4,
    text: "1",
    size: 10,
    fill: C.muted,
    anchor: "end"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: px - 6,
    y: py + ph * 0.85 + 4,
    text: "0",
    size: 10,
    fill: C.muted,
    anchor: "end"
  })) : null, sign ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Sym, {
    x: px - 6,
    y: py + ph * 0.18 + 4,
    text: "+1",
    size: 10,
    fill: C.muted,
    anchor: "end"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: px - 6,
    y: py + ph * 0.82 + 4,
    text: "\u22121",
    size: 10,
    fill: C.muted,
    anchor: "end"
  })) : null, curve(card.kind, px, py, pw, ph).split(" M").map((d, k) => /*#__PURE__*/React.createElement("path", {
    key: k,
    d: k ? "M" + d : d,
    fill: "none",
    stroke: C.acc,
    strokeWidth: "2.4",
    markerEnd: card.kind === "line" ? "url(#fig-arrow-acc)" : undefined
  })), /*#__PURE__*/React.createElement(Sym, {
    x: px + pw + 4,
    y: py + ph / 2 + 14,
    text: "s",
    size: 11,
    fill: C.muted,
    italic: true
  }), /*#__PURE__*/React.createElement(Sym, {
    x: x + CW / 2,
    y: y + 186,
    text: card.model,
    size: 14,
    fill: C.fg,
    anchor: "middle"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: x + CW / 2,
    y: y + 208,
    text: card.how,
    size: 11.5,
    fill: C.muted,
    anchor: "middle"
  }));
}
function Blank({
  x,
  y,
  C,
  opacity
}) {
  return /*#__PURE__*/React.createElement("g", {
    style: {
      opacity,
      transition: "opacity .45s ease"
    }
  }, /*#__PURE__*/React.createElement("rect", {
    x: x,
    y: y,
    width: CW,
    height: CH,
    rx: 8,
    fill: "none",
    stroke: C.muted,
    strokeWidth: "1.4",
    strokeDasharray: "6 5"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: x + CW / 2,
    y: y + 112,
    text: "?",
    size: 44,
    fill: C.muted,
    anchor: "middle"
  }), /*#__PURE__*/React.createElement(Lines, {
    x: x + CW / 2,
    y: y + 160,
    anchor: "middle",
    size: 12.5,
    fill: C.muted,
    lines: ["Between a yes/no answer", "and any number at all?"]
  }));
}
const LABELS = ["Question 1", "Question 2", "Something in between?", "Question 3"];
const CAPTIONS = ["The bank's first question has a yes/no answer, so the model keeps only the sign of the linear signal `s`.", "The second has a real-number answer, so the model is the signal itself, unbounded in both directions.", "One answer is a hard yes/no, the other any real number. Is there a useful question whose answer lies in between? Think about it before the next step.", "The probability that this applicant defaults: a real number, like regression's, but squeezed between 0 and 1. The logistic function `σ` does the squeezing, and this lecture is about training it."];
export default function BankQuestions() {
  const C = useClassColors();
  const ref = React.useRef(null);
  const narrow = useWidth(ref) < 560;
  const s = useSteps(4);
  const pos = k => narrow ? [10, 10 + k * (CH + 18)] : [k * (CW + GAP), 4];
  const viewBox = narrow ? `0 0 ${CW + 20} ${3 * CH + 2 * 18 + 20}` : `0 0 ${3 * CW + 2 * GAP} ${CH + 8}`;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Three questions a bank can ask of one linear signal, built one at a time: extend credit (the sign of the signal), how much credit (the signal itself), and, after a pause, the probability of default (the logistic function of the signal).",
    caption: CAPTIONS[s.i]
  }, /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: LABELS
  }), /*#__PURE__*/React.createElement("div", {
    ref: ref
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: viewBox,
    maxWidth: narrow ? 300 : 700,
    ariaLabel: LABELS.slice(0, s.i + 1).join(", ")
  }, /*#__PURE__*/React.createElement(Card, {
    x: pos(0)[0],
    y: pos(0)[1],
    card: CARDS[0],
    C: C,
    opacity: 1
  }), /*#__PURE__*/React.createElement(Card, {
    x: pos(1)[0],
    y: pos(1)[1],
    card: CARDS[1],
    C: C,
    opacity: s.i >= 1 ? 1 : 0
  }), /*#__PURE__*/React.createElement(Blank, {
    x: pos(2)[0],
    y: pos(2)[1],
    C: C,
    opacity: s.i === 2 ? 1 : 0
  }), /*#__PURE__*/React.createElement(Card, {
    x: pos(2)[0],
    y: pos(2)[1],
    card: CARDS[2],
    C: C,
    opacity: s.i >= 3 ? 1 : 0,
    accent: true
  }))));
}