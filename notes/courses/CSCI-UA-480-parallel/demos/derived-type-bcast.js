/* AUTO-GENERATED from derived-type-bcast.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, btn, labelStyle, useWidth, useSteps, StepNav, SharedListing, StepCaption, Reserve, MONO, FS, threadColor } from "@course";
import { DTYPE_LAYOUTS, DTYPE_INPUT, structType } from "@course/logic";

/* Note 09's Build_mpi_type and Get_input on two processes, drawn as memory: the bytes
   from the lowest to the highest byte of a, b and n on each process, the displacements
   above, the addresses below, and the one message MPI_Bcast sends. Two layouts
   (DTYPE_LAYOUTS in _logic.mjs): the note's table, used for both processes, and one run
   of the trapezoid program's main built with clang -O0 on an Intel Mac under Open MPI
   4.1.6, which printed displacements 0 -8 12, MPI_Type_size 20 and different addresses
   on the two processes. A broadcast with the table's layout left the receiver's bytes
   between a and b as they were (checked by filling them with a marker before the call).
   The listing trims Build_mpi_type, whose full code is right above in the note, to "..."
   lines. */

const LISTING = [{
  t: "Build_mpi_type(a_p, b_p, n_p, &input_mpi_t);"
}, {
  t: "MPI_Get_address of a_p, b_p and n_p",
  elided: true,
  key: "addr"
}, {
  t: "array_of_displacements[1] = b_addr - a_addr, [2] = n_addr - a_addr",
  elided: true,
  key: "disp"
}, {
  t: "MPI_Type_create_struct(...); MPI_Type_commit(input_mpi_t_p);",
  elided: true,
  key: "type"
}, {
  t: "if (my_rank == 0) {"
}, {
  t: '   printf("Enter a, b, and n\\n");'
}, {
  t: '   scanf("%lf %lf %d", a_p, b_p, n_p);',
  key: "scanf"
}, {
  t: "}"
}, {
  t: "MPI_Bcast(a_p, 1, input_mpi_t, 0, MPI_COMM_WORLD);",
  key: "bcast"
}, {
  t: "MPI_Type_free(&input_mpi_t);",
  key: "free"
}];
const STEPS = ["MPI_Get_address", "displacements", "create_struct and commit", "scanf on process 0", "MPI_Bcast", "MPI_Type_free"];
// where each process's marker is at each step; process 1 skips scanf and waits in the broadcast
const AT = [["addr", "addr"], ["disp", "disp"], ["type", "type"], ["scanf", "bcast"], ["bcast", "bcast"], ["free", "free"]];
const MODES = [{
  key: "table",
  label: "the table's addresses"
}, {
  key: "run",
  label: "a run with clang -O0"
}];
const hex = v => "0x" + v.toString(16);
const addrText = (mode, v) => mode === "table" ? String(v) : hex(v);
const addrShort = (mode, v) => mode === "table" ? String(v) : "…" + v.toString(16).slice(-4);
const valText = {
  a: "0.0",
  b: "3.0",
  n: "1024"
};
export default function DerivedTypeBcast() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [mode, setMode] = React.useState("table");
  const s = useSteps(STEPS.length);
  const st = s.i;
  const L = DTYPE_LAYOUTS[mode];
  const types = L.map(structType);
  const T = types[0];
  const choose = m => {
    setMode(m);
    s.set(0);
  };

  // geometry
  const W = narrow ? 312 : 680,
    x0 = narrow ? 8 : 88; // narrow: about the box's own width, so text keeps its size
  const span = T.ub - T.lb,
    bw = (W - x0 - 10) / span;
  const bx = disp => x0 + (disp - T.lb) * bw;
  const boxH = 40;
  // Wide: the process names sit in the left column beside their strips, so the
  // message row needs only the room for its arrows. Narrow: names above the strips.
  const lab = narrow ? 24 : 0;
  const rowY = [20 + lab];
  const msgY = rowY[0] + boxH + 34,
    msgH = 24;
  rowY.push(msgY + msgH + 36 + lab);
  const H = rowY[1] + boxH + 22;
  // narrow: the message sits at the right, leaving room for its label on the left
  const msgW = T.size * bw,
    msgX = narrow ? W - msgW - 4 : (W - msgW) / 2 + x0 / 2 - 5;
  const msgOff = i => T.items.slice(0, i).reduce((a, it) => a + it.bytes, 0) * bw;
  const showValue = (q, name) => st >= 4 || st === 3 && q === 0 ? valText[name] : "?";
  const hue = q => threadColor(C, q);
  const strip = q => {
    const y = rowY[q];
    return /*#__PURE__*/React.createElement("g", {
      key: q
    }, /*#__PURE__*/React.createElement("text", {
      x: narrow ? x0 : 10,
      y: narrow ? y - 22 : y + boxH / 2 + 5,
      fontSize: FS.text,
      fill: C.fg,
      fontWeight: "600"
    }, `process ${q}`), T.gaps.length ? (() => {
      const g0 = T.gaps[0],
        g1 = T.gaps[T.gaps.length - 1] + 1;
      return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
        x: bx(g0),
        y: y,
        width: (g1 - g0) * bw,
        height: boxH,
        fill: "none",
        stroke: C.border,
        strokeDasharray: "3 3"
      }), st >= 2 ? /*#__PURE__*/React.createElement("text", {
        x: bx(g0) + (g1 - g0) * bw / 2,
        y: y + boxH / 2 + 4,
        textAnchor: "middle",
        fontSize: FS.meta,
        fill: C.muted
      }, (g1 - g0) * bw > 90 ? "not in the type" : "gap") : null);
    })() : null, T.items.map(it => {
      const x = bx(it.disp),
        w = it.bytes * bw;
      return /*#__PURE__*/React.createElement("g", {
        key: it.name
      }, /*#__PURE__*/React.createElement("rect", {
        x: x + 1,
        y: y,
        width: w - 2,
        height: boxH,
        rx: 3,
        fill: hue(q),
        fillOpacity: 0.22,
        stroke: hue(q),
        strokeWidth: "1.3"
      }), /*#__PURE__*/React.createElement("text", {
        x: x + w / 2,
        y: y + 16,
        textAnchor: "middle",
        fontFamily: MONO,
        fontSize: FS.small,
        fill: C.muted
      }, it.name), /*#__PURE__*/React.createElement("text", {
        x: x + w / 2,
        y: y + 32,
        textAnchor: "middle",
        fontFamily: MONO,
        fontSize: FS.code,
        fontWeight: "700",
        fill: C.fg
      }, showValue(q, it.name)), /*#__PURE__*/React.createElement("text", {
        x: x + w / 2,
        y: y + boxH + 14,
        textAnchor: "middle",
        fontFamily: MONO,
        fontSize: FS.meta,
        fill: C.muted
      }, addrShort(mode, L[q][it.name])), st >= 1 ? /*#__PURE__*/React.createElement("text", {
        x: x + w / 2,
        y: y - 6,
        textAnchor: "middle",
        fontFamily: MONO,
        fontSize: FS.meta,
        fill: C.fg
      }, (narrow ? "" : "disp ") + it.disp) : null);
    }));
  };
  const message = st === 4 ? /*#__PURE__*/React.createElement("g", null, !narrow ? /*#__PURE__*/React.createElement("text", {
    x: 10,
    y: msgY + msgH / 2 + 4,
    fontSize: FS.small,
    fill: C.muted
  }, "message") : null, /*#__PURE__*/React.createElement("text", {
    x: narrow ? msgX - 6 : msgX + msgW + 8,
    y: msgY + msgH / 2 + 4,
    textAnchor: narrow ? "end" : "start",
    fontSize: FS.meta,
    fill: C.fg
  }, "20 bytes"), T.items.map((it, i) => {
    const x = msgX + msgOff(i),
      w = it.bytes * bw,
      src = bx(it.disp) + it.bytes * bw / 2;
    return /*#__PURE__*/React.createElement("g", {
      key: it.name
    }, /*#__PURE__*/React.createElement("rect", {
      x: x,
      y: msgY,
      width: w,
      height: msgH,
      fill: hue(0),
      fillOpacity: 0.22,
      stroke: hue(0),
      strokeWidth: "1.3"
    }), /*#__PURE__*/React.createElement("text", {
      x: x + w / 2,
      y: msgY + 16,
      textAnchor: "middle",
      fontFamily: MONO,
      fontSize: FS.small,
      fill: C.fg
    }, it.name), /*#__PURE__*/React.createElement("line", {
      x1: src,
      y1: rowY[0] + boxH + 18,
      x2: x + w / 2,
      y2: msgY - 2,
      stroke: hue(0),
      strokeWidth: "1.6",
      markerEnd: "url(#dtb-head)"
    }), /*#__PURE__*/React.createElement("line", {
      x1: x + w / 2,
      y1: msgY + msgH + 2,
      x2: src,
      y2: rowY[1] - 18,
      stroke: hue(0),
      strokeWidth: "1.6",
      markerEnd: "url(#dtb-head)"
    }));
  })) : null;
  const t = T.items.map(it => it.disp);
  const typeMap = `{(MPI_DOUBLE, ${t[0]}), (MPI_DOUBLE, ${t[1]}), (MPI_INT, ${t[2]})}`;
  const gapBytes = T.gaps.length;
  const notes = [mode === "table" ? "Each process calls `MPI_Get_address` on its own `a`, `b` and `n`. The table gives one set of addresses, `24`, `40` and `48`, and the figure uses it for both processes; they are still two separate memories." : `Each process calls \`MPI_Get_address\` on its own \`a\`, \`b\` and \`n\`. Process 0 gets \`a_addr = ${hex(L[0].a)}\` and process 1 \`${hex(L[1].a)}\`: in this run the two stacks start at different addresses.`, `\`array_of_displacements\` is \`{${t.join(", ")}}\` on both processes, each an address minus \`a_addr\`.` + (mode === "run" ? " `b` sits below `a` here, so its displacement is negative. The addresses differ between the processes, the differences do not." : ""), `\`MPI_Type_create_struct\` records the type map \`${typeMap}\` and \`MPI_Type_commit\` makes it usable. The ${gapBytes} bytes of the gap are not part of it: \`MPI_Type_size\` is 20 bytes, while the items span ${span}.`, "Process 0 reads `a = 0.0`, `b = 3.0` and `n = 1024`. Process 1 skips the `if` and is already in `MPI_Bcast`, waiting.", `\`MPI_Bcast(a_p, 1, input_mpi_t, ...)\` starts at each process's own \`a\` and follows the type map: process 0's three items leave as one 20-byte message, and process 1 writes them at its own \`a\`${t.slice(1).map(d => `, \`a ${d < 0 ? "-" : "+"} ${Math.abs(d)}\``).join("")}. The gap is not sent, and process 1's bytes there stay as they were.`, "`MPI_Type_free` releases the type on both processes. `a`, `b` and `n` keep their values."];
  return /*#__PURE__*/React.createElement(Figure, {
    title: `Build_mpi_type and one MPI_Bcast of a, b and n, drawn as the bytes of two processes; ${MODES.find(m => m.key === mode).label}.`,
    caption: "Each box is a variable, coloured by the process whose memory holds it: its displacement from `a` above, its address below (the last four hex digits for the clang run). The message holds the items in the order of the type map, not of the addresses."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Derived type and one broadcast"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "addresses"), MODES.map(m => /*#__PURE__*/React.createElement("button", _extends({
    key: m.key,
    type: "button"
  }, btn(mode === m.key), {
    onClick: () => choose(m.key)
  }), m.label))), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": `Step ${st + 1} of ${STEPS.length}: ${STEPS[st]}.`,
    style: {
      width: "100%",
      maxWidth: W,
      height: "auto",
      display: "block",
      fontFamily: "var(--font-prose)"
    }
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("marker", {
    id: "dtb-head",
    markerWidth: "10",
    markerHeight: "10",
    refX: "8",
    refY: "5",
    orient: "auto",
    markerUnits: "userSpaceOnUse"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M1.5,1.5 L9,5 L1.5,8.5 Z",
    fill: hue(0)
  }))), strip(0), message, strip(1))), /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: MONO,
      fontSize: FS.small,
      color: C.fg,
      display: "flex",
      flexDirection: "column",
      gap: 2,
      overflowX: "auto"
    }
  }, mode === "table" ? null : [0, 1].map(q => /*#__PURE__*/React.createElement("div", {
    key: q,
    style: {
      whiteSpace: "pre-wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      color: hue(q)
    }
  }, "\u25A0 "), `process ${q}: a_addr = ${addrText(mode, L[q].a)}, b_addr = ${addrText(mode, L[q].b)}, n_addr = ${addrText(mode, L[q].n)}`)), /*#__PURE__*/React.createElement(Reserve, {
    at: st < 2 ? "no" : st < 5 ? "yes" : "freed",
    items: [{
      key: "no",
      node: /*#__PURE__*/React.createElement("div", {
        style: {
          color: C.muted
        }
      }, "input_mpi_t: not built yet")
    }, {
      key: "yes",
      node: /*#__PURE__*/React.createElement("div", null, `input_mpi_t = ${typeMap}, size 20`)
    }, {
      key: "freed",
      node: /*#__PURE__*/React.createElement("div", {
        style: {
          color: C.muted
        }
      }, "input_mpi_t: freed")
    }]
  })), /*#__PURE__*/React.createElement(SharedListing, {
    C: C,
    lines: LISTING,
    lang: "cpp",
    marks: [0, 1].map(q => ({
      at: AT[st][q],
      hue: hue(q),
      active: true,
      waiting: st === 3 && q === 1
    }))
  }), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: [[null, notes[st]]],
    reserve: notes.map(t => ({
      lines: [[null, t]]
    }))
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: STEPS.map((l, k) => narrow ? `${k + 1} of ${STEPS.length}` : `${k + 1} of ${STEPS.length}: ${l}`)
  }));
}