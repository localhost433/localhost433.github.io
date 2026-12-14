/* AUTO-GENERATED from erm-objective-anatomy.jsx by `npm run build:artifacts`. Do not edit. */
import React from "react";
import { useClassColors, Figure, FigureSvg, Lines, TeX, Arrow, useTypeset } from "@course";

/* The regularized ERM objective, part by part (note 00).

   Note 00 is the supplement written in Cho's notation — M, M⋆, Δ, C(M), ℋ — while
   every lecture note is in the lectures' — h, f, ℓ, ℍ, E_in. The note opens by saying
   to translate before mixing them, and then gives the objective as three display
   equations built up in sequence. This is that build as one labelled object, with
   the translation attached to each piece rather than left as a table the reader has
   to apply in their head.

   Typeset with MathJax (the fence carries `math`), so the objective here is set the
   same way as the display equations it summarises. Each term is its own TeX box at
   a known centre, because the leader lines have to point at specific terms and
   foreignObject gives no way to measure one. */

const TERMS = [{
  ax: 46,
  tone: "mid",
  label: ["choose the model from the hypothesis", "space, not from all functions"]
}, {
  ax: 207,
  tone: "acc",
  label: ["empirical risk: the average loss over", "the N samples you actually have"]
}, {
  ax: 352,
  tone: "neg",
  label: ["λ: how much the penalty counts against", "the fit (the one number you tune)"]
}, {
  ax: 410,
  tone: "pos",
  label: ["a penalty on the model itself, not on", "its fit (the extra constraint)"]
}];
const TRANSLATE = [["M", "h", "a hypothesis"], ["M^\\star", "f", "the unknown target"], ["\\mathcal H", "\\mathbb H", "the hypothesis space"], ["\\Delta(y, M, x)", "\\ell\\big(h(x), f(x)\\big)", "the point-wise loss"], ["\\tfrac{1}{N}\\sum_n \\Delta", "E_{\\text{in}}(h)", "the in-sample error"]];
export default function ErmObjectiveAnatomy() {
  const C = useClassColors();
  useTypeset([C]);
  const tone = {
    mid: C.mid,
    acc: C.acc,
    neg: C.neg,
    pos: C.pos
  };
  return /*#__PURE__*/React.createElement(Figure, {
    title: "The regularized empirical risk minimization objective broken into its four parts, with each part labelled and translated between the supplement's notation and the lecture's.",
    caption: "Term 2 (blue) rewards fitting the N samples, term 4 (green) charges for the model itself, and `\u03BB` (orange) sets the exchange rate between them. At `\u03BB = 0` the penalty vanishes and you are back to plain ERM."
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: "0 0 460 500",
    maxWidth: 560,
    ariaLabel: "The expression arg min over M in the hypothesis space of one over N times the sum over n of Delta of y-n, M, x-n, plus lambda times C of M, with four numbered terms explained below it and a table translating the notation."
  }, /*#__PURE__*/React.createElement(TeX, {
    x: 46,
    y: 40,
    w: 110,
    anchor: "middle",
    size: 17,
    fill: C.fg,
    tex: "\\arg\\min\\limits_{M\\,\\in\\,\\mathcal H}"
  }), /*#__PURE__*/React.createElement(TeX, {
    x: 207,
    y: 40,
    w: 230,
    anchor: "middle",
    size: 17,
    fill: C.fg,
    tex: "\\frac{1}{N}\\sum_{n=1}^{N}\\Delta\\big(y_n,\\,M,\\,x_n\\big)"
  }), /*#__PURE__*/React.createElement(TeX, {
    x: 322,
    y: 40,
    w: 30,
    anchor: "middle",
    size: 17,
    fill: C.muted,
    tex: "+"
  }), /*#__PURE__*/React.createElement(TeX, {
    x: 352,
    y: 40,
    w: 30,
    anchor: "middle",
    size: 17,
    fill: C.neg,
    tex: "\\lambda"
  }), /*#__PURE__*/React.createElement(TeX, {
    x: 410,
    y: 40,
    w: 80,
    anchor: "middle",
    size: 17,
    fill: C.fg,
    tex: "C(M)"
  }), TERMS.map((t, i) => /*#__PURE__*/React.createElement("g", {
    key: i
  }, /*#__PURE__*/React.createElement(Arrow, {
    from: [t.ax, 72],
    to: [t.ax, 92],
    C: C,
    tone: t.tone,
    width: 1.2
  }), /*#__PURE__*/React.createElement("circle", {
    cx: t.ax,
    cy: 104,
    r: 9,
    fill: "none",
    stroke: tone[t.tone],
    strokeWidth: "1.4"
  }), /*#__PURE__*/React.createElement("text", {
    x: t.ax,
    y: 108,
    fontSize: "12",
    fontWeight: "600",
    textAnchor: "middle",
    fill: tone[t.tone]
  }, i + 1), /*#__PURE__*/React.createElement("circle", {
    cx: 22,
    cy: 156 + i * 44,
    r: 9,
    fill: "none",
    stroke: tone[t.tone],
    strokeWidth: "1.4"
  }), /*#__PURE__*/React.createElement("text", {
    x: 22,
    y: 160 + i * 44,
    fontSize: "12",
    fontWeight: "600",
    textAnchor: "middle",
    fill: tone[t.tone]
  }, i + 1), /*#__PURE__*/React.createElement(Lines, {
    x: 44,
    y: 152 + i * 44,
    size: 13,
    fill: tone[t.tone],
    lines: t.label
  }))), /*#__PURE__*/React.createElement("line", {
    x1: 16,
    y1: 334,
    x2: 444,
    y2: 334,
    stroke: C.border,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement("text", {
    x: 16,
    y: 360,
    fontSize: "13",
    fill: C.muted,
    fontStyle: "italic"
  }, "note 00 (Cho)"), /*#__PURE__*/React.createElement("text", {
    x: 150,
    y: 360,
    fontSize: "13",
    fill: C.muted,
    fontStyle: "italic"
  }, "lecture decks"), /*#__PURE__*/React.createElement("text", {
    x: 300,
    y: 360,
    fontSize: "13",
    fill: C.muted,
    fontStyle: "italic"
  }, "what it is"), TRANSLATE.map(([a, b, c], i) => {
    const y = 392 + i * 24;
    return /*#__PURE__*/React.createElement("g", {
      key: i
    }, /*#__PURE__*/React.createElement(TeX, {
      x: 16,
      y: y,
      w: 125,
      size: 14,
      fill: C.fg,
      tex: a
    }), /*#__PURE__*/React.createElement(TeX, {
      x: 150,
      y: y,
      w: 140,
      size: 14,
      fill: C.acc,
      tex: b
    }), /*#__PURE__*/React.createElement("text", {
      x: 300,
      y: y + 1,
      fontSize: "13",
      fill: C.muted
    }, c));
  })));
}