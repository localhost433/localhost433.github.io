/* AUTO-GENERATED from matvec-block-rows.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, useWidth, useSteps, StepNav, StepCaption, FS, threadColor } from "@course";

/* Block-row matrix-vector multiply on p processes (note 09; lecture code
   mpi_mat_vect_mult.c). A 6 x 6 matrix and a 6-vector are read on process 0,
   Scattered (A by block rows, x by blocks), x is Allgathered so every process holds all of it,
   and each process multiplies its own rows. The logic below is pure; the product it gives,
   y = 31 31 26 36 26 31, is checked against a serial multiply for p = 1, 2, 3 and 6 in a node
   script before the figure is trusted. */

/*LOGIC*/
const N = 6;
const aAt = (i, j) => (3 * i + 2 * j) % 5 + 1;
const X = [2, 1, 3, 1, 2, 1];
const serialY = () => Array.from({
  length: N
}, (_, i) => X.reduce((s, xj, j) => s + aAt(i, j) * xj, 0));
function layout(p) {
  const localM = N / p,
    localN = N / p;
  const rowOwner = i => Math.floor(i / localM);
  const xOwner = j => Math.floor(j / localN);
  // each process q multiplies its own rows by the full gathered x
  const localY = q => Array.from({
    length: localM
  }, (_, k) => {
    const i = q * localM + k;
    return X.reduce((s, xj, j) => s + aAt(i, j) * xj, 0);
  });
  const y = Array.from({
    length: p
  }, (_, q) => localY(q)).flat();
  return {
    p,
    localM,
    localN,
    rowOwner,
    xOwner,
    localY,
    y
  };
}
/*END*/

const LABELS = ["Process 0 reads A", "Scatter A", "Scatter x", "Allgather x", "Multiply"];
const PROCS = [2, 3, 6];
export default function MatvecBlockRows() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [p, setP] = React.useState(3);
  const s = useSteps(LABELS.length);
  const L = layout(p);
  const st = s.i;
  const cell = narrow ? 30 : 34;
  const mx = narrow ? 10 : 30,
    my = 26;
  const xcx = mx + N * cell + (narrow ? 14 : 28);
  const ycx = xcx + cell + (narrow ? 24 : 40);
  const lane = narrow ? 30 : Math.min(68, N * cell / p);
  const sc = narrow ? 24 : 26;
  const lanesX = narrow ? 84 : 496;
  const lanesY = narrow ? my + N * cell + 34 : my + 6;
  const lanesLabelX = narrow ? 10 : 410;
  const W = narrow ? 312 : 660;
  const H = narrow ? lanesY + p * lane + 8 : my + N * cell + 24;
  const colorOf = q => threadColor(C, q);
  const Cell = ({
    x,
    y,
    w,
    h,
    owner,
    text,
    empty
  }) => /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
    x: x + 0.5,
    y: y + 0.5,
    width: w - 1,
    height: h - 1,
    rx: 3,
    fill: empty ? "none" : colorOf(owner),
    fillOpacity: empty ? 0 : 0.32,
    stroke: empty ? C.border : "none",
    strokeWidth: "1"
  }), !empty && text != null ? /*#__PURE__*/React.createElement(Sym, {
    x: x + w / 2,
    y: y + h / 2 + 4,
    text: String(text),
    size: FS.small,
    fill: C.fg,
    anchor: "middle",
    mono: true
  }) : null);
  const q1 = Math.min(1, p - 1);
  const i1 = q1 * L.localM;
  const terms = Array.from({
    length: N
  }, (_, j) => `${aAt(i1, j)}·${X[j]}`).join(" + ");
  const notes = [`Process 0 reads the whole ${N} x ${N} matrix \`A\` from the input. Nothing has been sent yet, so every number sits on process 0.`, `\`MPI_Scatter\` with \`send_count = local_m*n = ${L.localM * N}\` sends the first ${L.localM * N} numbers (${L.localM} row${L.localM > 1 ? "s" : ""}) to process 0, the next ${L.localM * N} to process 1, and so on. Each process now stores ${L.localM * N} of the ${N * N} matrix entries.`, `\`x\` is read on process 0 and scattered with \`send_count = local_n = ${L.localN}\`. Process q holds ${L.localN === 1 ? "component q" : `components ${L.localN}q to ${L.localN}q+${L.localN - 1}`} and nothing else, but every row of \`A\` needs all ${N} components.`, `\`MPI_Allgather\` concatenates every process's block in rank order and stores the result on every process: each one now holds all ${N} components of \`x\`, ${N - L.localN} of them received from the others.`, `Each process multiplies its ${L.localM} row${L.localM > 1 ? "s" : ""} by \`x\` with no further communication. For example \`y[${i1}]\` on process ${q1} is \`${terms} = ${L.y[i1]}\`. The blocks of \`y\`, in rank order, are the product.`];
  const aLabel = st === 0 ? "A, all on process 0" : `A, ${L.localM} row${L.localM > 1 ? "s" : ""} per process`;
  return /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement(Figure, {
    title: `Matrix-vector multiplication on ${p} processes in five steps: read the matrix, scatter its rows, scatter x, allgather x, multiply locally.`,
    caption: "The colour of a cell is the process that stores it. `A` and `y` are split into the same blocks of rows, so each `y[i]` is computed where row `i` lives; only `x` has to be communicated, by the one call the program adds to the serial loops, `MPI_Allgather`."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Block rows of A on p processes"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "processes"), PROCS.map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(p === k), {
    "aria-pressed": p === k,
    onClick: () => setP(k)
  }), k))), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: narrow ? 420 : 680,
    align: "left",
    ariaLabel: `Step ${st + 1} of ${LABELS.length}: ${LABELS[st]}. ${notes[st].replace(/`/g, "")}`
  }, /*#__PURE__*/React.createElement(Sym, {
    x: mx,
    y: 16,
    text: aLabel,
    size: FS.small,
    fill: C.muted
  }), Array.from({
    length: N
  }, (_, i) => Array.from({
    length: N
  }, (_, j) => /*#__PURE__*/React.createElement(Cell, {
    key: `a${i}-${j}`,
    x: mx + j * cell,
    y: my + i * cell,
    w: cell - 2,
    h: cell - 2,
    owner: st === 0 ? 0 : L.rowOwner(i),
    text: aAt(i, j)
  }))), /*#__PURE__*/React.createElement(Sym, {
    x: xcx - (narrow ? 8 : 16),
    y: my + N * cell / 2 + 6,
    text: "×",
    size: 16,
    fill: C.muted,
    anchor: "middle"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: xcx,
    y: 16,
    text: "x",
    size: FS.small,
    fill: C.muted
  }), Array.from({
    length: N
  }, (_, j) => /*#__PURE__*/React.createElement(Cell, {
    key: `x${j}`,
    x: xcx,
    y: my + j * cell,
    w: cell - 2,
    h: cell - 2,
    owner: L.xOwner(j),
    text: X[j],
    empty: st < 2
  })), /*#__PURE__*/React.createElement(Sym, {
    x: ycx - (narrow ? 12 : 20),
    y: my + N * cell / 2 + 6,
    text: "=",
    size: 16,
    fill: C.muted,
    anchor: "middle"
  }), /*#__PURE__*/React.createElement(Sym, {
    x: ycx,
    y: 16,
    text: "y",
    size: FS.small,
    fill: C.muted
  }), Array.from({
    length: N
  }, (_, i) => /*#__PURE__*/React.createElement(Cell, {
    key: `y${i}`,
    x: ycx,
    y: my + i * cell,
    w: cell - 2,
    h: cell - 2,
    owner: L.rowOwner(i),
    text: L.y[i],
    empty: st < 4
  })), /*#__PURE__*/React.createElement(Sym, {
    x: lanesLabelX,
    y: narrow ? lanesY - 10 : 16,
    text: "x as stored on each process",
    size: FS.small,
    fill: C.muted
  }), Array.from({
    length: p
  }, (_, q) => {
    const ly = lanesY + q * lane + (lane - sc) / 2;
    return /*#__PURE__*/React.createElement("g", {
      key: `l${q}`
    }, /*#__PURE__*/React.createElement(Sym, {
      x: narrow ? 10 : lanesLabelX,
      y: ly + sc / 2 + 4,
      text: `process ${q}`,
      size: FS.small,
      fill: C.fg
    }), Array.from({
      length: N
    }, (_, j) => {
      const held = st >= 3 || st === 2 && L.xOwner(j) === q;
      return /*#__PURE__*/React.createElement(Cell, {
        key: j,
        x: lanesX + j * sc,
        y: ly,
        w: sc - 2,
        h: sc - 2,
        owner: L.xOwner(j),
        text: X[j],
        empty: !held
      });
    }));
  }))), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: [[null, notes[st]]],
    reserve: notes.map(t => ({
      lines: [[null, t]]
    }))
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: LABELS.map((l, k) => narrow ? `${k + 1} of ${LABELS.length}` : `${k + 1} of ${LABELS.length}: ${l}`)
  })));
}