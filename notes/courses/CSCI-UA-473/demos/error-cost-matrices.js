/* AUTO-GENERATED from error-cost-matrices.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React, { useRef } from "react";
import { useClassColors, Figure, FigureSvg, TableGrid, Lines, Arrow, useTypeset, useWidth } from "@course";

/* The fingerprint error measure, costed two ways (note 04, L4 slide 34).

   The deck builds this in three clicks: the confusion structure, then the
   supermarket's costs, then the bank's. The note reproduces all three as markdown
   tables, which renders the numbers accurately and the point invisibly — that the
   two matrices are the same classifier with opposite fears. Shading each cell by
   its cost puts the asymmetry where it belongs: in the picture, not in the reader's
   arithmetic.

   The bottom row is the note's own addition and the thing the last two practice
   questions ask about: which way the decision threshold moves relative to symmetric costs. */

const CW = 104,
  CH = 42,
  CW2 = 86,
  CH2 = 40;

// Cost -> tint. Linear in the cost would make the bank's 10 invisible next to its
// 1000, so this is a rank tint: what matters is which cell you are afraid of.
const shade = (c, max) => c === 0 ? 0 : 0.14 + 0.44 * (c / max);
function costCells(C, m, max) {
  return m.map(row => row.map(c => ({
    t: String(c),
    tone: c === 0 ? null : "neg",
    alpha: shade(c, max),
    bold: c === max
  })));
}
export default function ErrorCostMatrices() {
  const C = useClassColors();
  const ref = useRef(null);
  const narrow = useWidth(ref) < 560;
  // Switching layouts mounts a fresh set of TeX nodes, so typeset again on every flip
  // (a hidden frame measures 0 wide, which flips it to narrow and back).
  useTypeset([C, narrow]);
  const structure = [[{
    t: "no error",
    tone: "pos",
    alpha: 0.12
  }, {
    t: "false accept",
    tone: "neg",
    alpha: 0.12
  }], [{
    t: "false reject",
    tone: "neg",
    alpha: 0.12
  }, {
    t: "no error",
    tone: "pos",
    alpha: 0.12
  }]];
  const heads = {
    colHead: ["f\\text{: accept}", "f\\text{: reject}"],
    rowHead: ["h\\text{: accept}", "h\\text{: reject}"]
  };
  const title = "The fingerprint verifier's error measure: the two-by-two confusion structure, then the same structure costed for a supermarket and for a bank, showing opposite asymmetries.";
  const caption = "Same classifier, same data, opposite operating points. The error measure is **not something the data tells you**: it encodes what a mistake costs where the model is deployed, which puts it in the same category as the choice of `ℍ`: an assumption imported from outside by the designer.";
  const alt = "Top: a two by two table of no error, false accept, false reject, no error. Bottom: the supermarket cost matrix with 0, 1, 10, 0 and the bank cost matrix with 0, 1000, 10, 0, each cell shaded by its cost.";
  if (narrow) {
    return /*#__PURE__*/React.createElement(Figure, {
      title: title,
      caption: caption
    }, /*#__PURE__*/React.createElement("div", {
      ref: ref
    }, /*#__PURE__*/React.createElement(FigureSvg, {
      viewBox: "0 0 360 770",
      maxWidth: 420,
      ariaLabel: alt
    }, /*#__PURE__*/React.createElement("text", {
      x: 20,
      y: 20,
      fontSize: "12",
      fill: C.muted
    }, "the verifier outputs +1 if it is you,"), /*#__PURE__*/React.createElement("text", {
      x: 20,
      y: 37,
      fontSize: "12",
      fill: C.muted
    }, "\u22121 if it is not"), /*#__PURE__*/React.createElement(TableGrid, _extends({
      x: 20,
      y: 50,
      cw: CW,
      ch: CH,
      cells: structure,
      C: C,
      size: 12,
      mono: false,
      texHead: true
    }, heads)), /*#__PURE__*/React.createElement(Lines, {
      x: 20,
      y: 206,
      size: 12,
      fill: C.fg,
      lines: ["Two of the four cells are mistakes,", "and nothing so far says what either", "one costs."]
    }), /*#__PURE__*/React.createElement(Lines, {
      x: 20,
      y: 262,
      size: 12,
      fill: C.muted,
      italic: true,
      lines: ["The error measure is defined by the user", "and is problem-dependent. Different error", "measures on the same task lead to", "different hypotheses."]
    }), /*#__PURE__*/React.createElement("line", {
      x1: 20,
      y1: 334,
      x2: 340,
      y2: 334,
      stroke: C.border,
      strokeWidth: "1"
    }), /*#__PURE__*/React.createElement("text", {
      x: 20,
      y: 362,
      fontSize: "12.5",
      fill: C.fg,
      fontWeight: "600"
    }, "Supermarket: discounts for loyal customers"), /*#__PURE__*/React.createElement(TableGrid, _extends({
      x: 20,
      y: 374,
      cw: CW2,
      ch: CH2,
      cells: costCells(C, [[0, 1], [10, 0]], 10),
      C: C,
      texHead: true
    }, heads)), /*#__PURE__*/React.createElement(Arrow, {
      from: [24, 514],
      to: [56, 514],
      C: C,
      tone: "neg",
      width: 1.4
    }), /*#__PURE__*/React.createElement(Lines, {
      x: 64,
      y: 510,
      size: 12,
      fill: C.neg,
      lines: ["fears the false reject:", "lean toward accepting"]
    }), /*#__PURE__*/React.createElement("text", {
      x: 20,
      y: 578,
      fontSize: "12.5",
      fill: C.fg,
      fontWeight: "600"
    }, "Bank: security access"), /*#__PURE__*/React.createElement(TableGrid, _extends({
      x: 20,
      y: 590,
      cw: CW2,
      ch: CH2,
      cells: costCells(C, [[0, 1000], [10, 0]], 1000),
      C: C,
      texHead: true
    }, heads)), /*#__PURE__*/React.createElement(Arrow, {
      from: [56, 730],
      to: [24, 730],
      C: C,
      tone: "neg",
      width: 1.4
    }), /*#__PURE__*/React.createElement(Lines, {
      x: 64,
      y: 726,
      size: 12,
      fill: C.neg,
      lines: ["fears the false accept:", "lean toward rejecting"]
    }))));
  }
  return /*#__PURE__*/React.createElement(Figure, {
    title: title,
    caption: caption
  }, /*#__PURE__*/React.createElement("div", {
    ref: ref
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: "0 0 760 428",
    maxWidth: 760,
    ariaLabel: alt
  }, /*#__PURE__*/React.createElement("text", {
    x: 20,
    y: 20,
    fontSize: "12.5",
    fill: C.muted
  }, "the verifier outputs +1 if it is you, \u22121 if it is not"), /*#__PURE__*/React.createElement(TableGrid, {
    x: 20,
    y: 34,
    cw: CW,
    ch: CH,
    cells: structure,
    C: C,
    size: 12,
    mono: false,
    texHead: true,
    colHead: ["f\\text{: accept}", "f\\text{: reject}"],
    rowHead: ["h\\text{: accept}", "h\\text{: reject}"]
  }), /*#__PURE__*/React.createElement(Lines, {
    x: 368,
    y: 52,
    size: 12.5,
    fill: C.fg,
    lines: ["Two of the four cells are mistakes,", "and nothing so far says what either", "one costs."]
  }), /*#__PURE__*/React.createElement(Lines, {
    x: 368,
    y: 116,
    size: 12.5,
    fill: C.muted,
    italic: true,
    lines: ["The error measure is defined by the user", "and is problem-dependent. Different error", "measures on the same task lead to", "different hypotheses."]
  }), /*#__PURE__*/React.createElement("line", {
    x1: 20,
    y1: 206,
    x2: 740,
    y2: 206,
    stroke: C.border,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement("text", {
    x: 20,
    y: 236,
    fontSize: "12.5",
    fill: C.fg,
    fontWeight: "600"
  }, "Supermarket: discounts for loyal customers"), /*#__PURE__*/React.createElement(TableGrid, {
    x: 20,
    y: 248,
    cw: CW2,
    ch: CH2,
    cells: costCells(C, [[0, 1], [10, 0]], 10),
    C: C,
    texHead: true,
    colHead: ["f\\text{: accept}", "f\\text{: reject}"],
    rowHead: ["h\\text{: accept}", "h\\text{: reject}"]
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: [40, 400],
    to: [104, 400],
    C: C,
    tone: "neg",
    width: 1.4
  }), /*#__PURE__*/React.createElement(Lines, {
    x: 112,
    y: 404,
    size: 11.5,
    fill: C.neg,
    lines: ["fears the false reject: lean toward accepting"]
  }), /*#__PURE__*/React.createElement("text", {
    x: 400,
    y: 236,
    fontSize: "12.5",
    fill: C.fg,
    fontWeight: "600"
  }, "Bank: security access"), /*#__PURE__*/React.createElement(TableGrid, {
    x: 400,
    y: 248,
    cw: CW2,
    ch: CH2,
    cells: costCells(C, [[0, 1000], [10, 0]], 1000),
    C: C,
    texHead: true,
    colHead: ["f\\text{: accept}", "f\\text{: reject}"],
    rowHead: ["h\\text{: accept}", "h\\text{: reject}"]
  }), /*#__PURE__*/React.createElement(Arrow, {
    from: [484, 400],
    to: [420, 400],
    C: C,
    tone: "neg",
    width: 1.4
  }), /*#__PURE__*/React.createElement(Lines, {
    x: 492,
    y: 404,
    size: 11.5,
    fill: C.neg,
    lines: ["fears the false accept: lean toward rejecting"]
  }))));
}