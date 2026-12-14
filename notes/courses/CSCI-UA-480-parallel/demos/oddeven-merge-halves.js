/* AUTO-GENERATED from oddeven-merge-halves.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, Sym, btn, labelStyle, useSteps, StepNav, useWidth, LaneListing, Reserve, renderCaption, threadColor, MONO, FS } from "@course";
import { mergeWalk } from "@course/logic";

/* Merge_low and Merge_high side by side (note 10): the two partners of one phase,
   after MPI_Sendrecv, each holding its own four keys and the other's. One step is
   one iteration of both while loops; the last step is the copy loop. The rules are
   mergeWalk in _logic.mjs, checked index for index against the note's C compiled
   with clang and traced per iteration. The listings are the note's code with the
   parameter list cut to "..." and the longer lines broken in two to fit. Key sets: processes 1 and 2 in phase 3 and in
   phase 1 of the odd-even-sort figure's first key set, and processes 2 and 3 in
   phase 0 of its "one key out of place" set. */

const SETS = {
  mixed: {
    label: "keys interleave",
    lo: 1,
    hi: 2,
    my: [5, 7, 8, 9],
    their: [6, 10, 11, 12],
    from: "Processes 1 and 2 in phase 3 of the first key set in the odd-even figure."
  },
  swap: {
    label: "every key moves",
    lo: 1,
    hi: 2,
    my: [11, 14, 15, 16],
    their: [1, 2, 4, 5],
    from: "Processes 1 and 2 in phase 1 of the first key set in the odd-even figure."
  },
  still: {
    label: "nothing moves",
    lo: 2,
    hi: 3,
    my: [4, 10, 11, 12],
    their: [13, 14, 15, 16],
    from: "Processes 2 and 3 in phase 0 of the \"one key out of place\" set in the odd-even figure."
  }
};
const LOW = [{
  t: "void Merge_low(...) {",
  key: "start"
}, {
  t: "   int m_i = 0, r_i = 0, t_i = 0;",
  key: "start"
}, {
  t: "   while (t_i < local_n) {"
}, {
  t: "      if (my_keys[m_i] <= recv_keys[r_i]) {",
  key: "my"
}, {
  t: "         temp_keys[t_i] = my_keys[m_i];",
  key: "my"
}, {
  t: "         t_i++; m_i++;",
  key: "my"
}, {
  t: "      } else {",
  key: "recv"
}, {
  t: "         temp_keys[t_i] = recv_keys[r_i];",
  key: "recv"
}, {
  t: "         t_i++; r_i++;",
  key: "recv"
}, {
  t: "      }"
}, {
  t: "   }"
}, {
  t: "   for (m_i = 0; m_i < local_n; m_i++)",
  key: "copy"
}, {
  t: "      my_keys[m_i] = temp_keys[m_i];",
  key: "copy"
}, {
  t: "}"
}];
const HIGH = [{
  t: "void Merge_high(...) {",
  key: "start"
}, {
  t: "   int m_i = local_n - 1, r_i = local_n - 1,",
  key: "start"
}, {
  t: "       t_i = local_n - 1;",
  key: "start"
}, {
  t: "   while (t_i >= 0) {"
}, {
  t: "      if (my_keys[m_i] >= recv_keys[r_i]) {",
  key: "my"
}, {
  t: "         temp_keys[t_i] = my_keys[m_i];",
  key: "my"
}, {
  t: "         t_i--; m_i--;",
  key: "my"
}, {
  t: "      } else {",
  key: "recv"
}, {
  t: "         temp_keys[t_i] = recv_keys[r_i];",
  key: "recv"
}, {
  t: "         t_i--; r_i--;",
  key: "recv"
}, {
  t: "      }"
}, {
  t: "   }"
}, {
  t: "   for (m_i = 0; m_i < local_n; m_i++)",
  key: "copy"
}, {
  t: "      my_keys[m_i] = temp_keys[m_i];",
  key: "copy"
}, {
  t: "}"
}];
const SLOT = 38,
  TILE = 34,
  X0 = 46,
  ROW = 70,
  W = 244;
const sx = i => X0 + i * SLOT;

/* One process's three arrays as tiles, coloured by the process that held each key
   before the exchange. Copied keys fade; the two keys just compared get a thin muted
   outline; the temp slot just written, the one thing the step changed, the accent. A pointer that has run one
   past either end is drawn under an empty dashed slot. */
function Arrays({
  C,
  snap,
  me,
  partner,
  side
}) {
  const step = snap.kind === "step" ? snap : null;
  const takenFrom = from => new Set(snap.temp.filter(x => x && x.from === from).map(x => x.i));
  const copied = snap.kind === "copy";
  const rows = [{
    name: "my_keys",
    vals: copied ? snap.temp.map(x => x.v) : snap.my,
    hue: i => copied ? snap.temp[i].from === "my" ? me : partner : me,
    taken: copied ? new Set() : takenFrom("my"),
    ptr: copied ? null : ["m_i", snap.m_i],
    cmp: step ? step.cmp.m_i : null
  }, {
    name: "recv_keys",
    vals: snap.recv,
    hue: () => partner,
    taken: takenFrom("recv"),
    ptr: copied ? null : ["r_i", snap.r_i],
    cmp: step ? step.cmp.r_i : null
  }, {
    name: "temp_keys",
    vals: snap.temp.map(x => x ? x.v : null),
    hue: i => snap.temp[i] && snap.temp[i].from === "my" ? me : partner,
    taken: new Set(),
    ptr: copied ? null : ["t_i", snap.t_i],
    wrote: step ? step.cmp.t_i : null
  }];
  const H = rows.length * ROW - 4;
  return /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    style: {
      width: "100%",
      maxWidth: 300,
      height: "auto",
      display: "block"
    },
    "aria-label": rows.map(r => `${r.name}: ${r.vals.map(v => v == null ? "empty" : v).join(", ")}`).join("; ")
  }, rows.map((r, k) => {
    const y = k * ROW + 18;
    const ptrIn = r.ptr && r.ptr[1] >= 0 && r.ptr[1] < r.vals.length;
    return /*#__PURE__*/React.createElement("g", {
      key: r.name
    }, /*#__PURE__*/React.createElement(Sym, {
      x: X0,
      y: y - 6,
      text: r.name,
      size: FS.small,
      fill: C.muted,
      mono: true
    }), r.vals.map((v, i) => {
      const hue = threadColor(C, r.hue(i));
      const faded = r.taken.has(i);
      const outline = i === r.cmp ? C.muted : i === r.wrote ? C.acc : null;
      if (v == null) return /*#__PURE__*/React.createElement("rect", {
        key: i,
        x: sx(i),
        y: y,
        width: TILE,
        height: 28,
        rx: 4,
        fill: "none",
        stroke: C.border,
        strokeDasharray: "3 3"
      });
      return /*#__PURE__*/React.createElement("g", {
        key: i
      }, /*#__PURE__*/React.createElement("rect", {
        x: sx(i),
        y: y,
        width: TILE,
        height: 28,
        rx: 4,
        fill: hue,
        opacity: faded ? 0.2 : 0.88
      }), outline ? /*#__PURE__*/React.createElement("rect", {
        x: sx(i) - 2,
        y: y - 2,
        width: TILE + 4,
        height: 32,
        rx: 5,
        fill: "none",
        stroke: outline,
        strokeWidth: outline === C.acc ? 2 : 1.5
      }) : null, /*#__PURE__*/React.createElement("text", {
        x: sx(i) + TILE / 2,
        y: y + 19,
        textAnchor: "middle",
        fontFamily: MONO,
        fontSize: FS.code,
        fontWeight: 600,
        fill: faded ? C.muted : C.ink
      }, v));
    }), r.ptr ? /*#__PURE__*/React.createElement("g", null, !ptrIn ? /*#__PURE__*/React.createElement("rect", {
      x: sx(r.ptr[1]),
      y: y,
      width: TILE,
      height: 28,
      rx: 4,
      fill: "none",
      stroke: C.muted,
      strokeDasharray: "2 3"
    }) : null, /*#__PURE__*/React.createElement("path", {
      d: `M${sx(r.ptr[1]) + TILE / 2},${y + 31} l-4,6 h8 z`,
      fill: C.fg
    }), /*#__PURE__*/React.createElement("text", {
      x: Math.max(2, sx(r.ptr[1]) + TILE / 2),
      y: y + 47,
      textAnchor: r.ptr[1] < 0 ? "start" : "middle",
      fontFamily: MONO,
      fontSize: FS.meta,
      fill: C.fg
    }, `${r.ptr[0]} = ${r.ptr[1]}`)) : null);
  }));
}
const list = a => a.join(" ");
function stepText(snap, side) {
  const low = side === "low";
  if (snap.kind === "start") return low ? "Starts all three indices at `0`: it compares the two lists from the front." : "Starts all three indices at `local_n - 1 = 3`: it compares the two lists from the back.";
  if (snap.kind === "copy") return `The copy loop: \`my_keys = ${list(snap.my)}\`.`;
  const {
    m_i,
    r_i,
    t_i,
    a,
    b,
    mine
  } = snap.cmp;
  const op = low ? "<=" : ">=";
  return `\`my_keys[${m_i}] = ${a} ${op} recv_keys[${r_i}] = ${b}\` is ${mine ? "true" : "false"}, so \`temp_keys[${t_i}] = ${mine ? a : b}\` and \`${mine ? "m_i" : "r_i"}\` moves ${low ? "up" : "down"}.`;
}
export default function OddEvenMergeHalves() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 600;
  const [set, setSet] = React.useState("mixed");
  const S = SETS[set];
  const low = React.useMemo(() => mergeWalk("low", S.my, S.their), [set]);
  const high = React.useMemo(() => mergeWalk("high", S.their, S.my), [set]);
  const s = useSteps(low.length);
  const labels = low.map((x, i) => x.kind === "start" ? "after MPI_Sendrecv" : x.kind === "copy" ? "copy loop" : `iteration ${i}`);
  const at = snap => snap.kind === "step" ? snap.took.from : snap.kind;
  const panel = (side, walk, me, partner) => {
    const snap = walk[s.i];
    const hue = threadColor(C, me);
    return /*#__PURE__*/React.createElement("div", {
      style: {
        borderTop: `3px solid ${hue}`,
        borderRadius: "2px 2px 6px 6px",
        padding: "8px 10px",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        minWidth: 0,
        background: `color-mix(in srgb, ${hue} 6%, ${C.bg})`
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        gap: 8,
        alignItems: "baseline",
        flexWrap: "wrap"
      }
    }, /*#__PURE__*/React.createElement("strong", {
      style: {
        fontSize: FS.text
      }
    }, "Process ", me), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: FS.small,
        color: C.muted
      }
    }, side === "low" ? "lower rank: " : "higher rank: ", /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: MONO
      }
    }, side === "low" ? "Merge_low" : "Merge_high"))), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "grid",
        gap: 10,
        gridTemplateColumns: narrow ? "1fr" : "minmax(200px, 250px) minmax(0, 1fr)",
        alignItems: "start"
      }
    }, /*#__PURE__*/React.createElement(Arrays, {
      C: C,
      snap: snap,
      me: me,
      partner: partner,
      side: side
    }), /*#__PURE__*/React.createElement(LaneListing, {
      C: C,
      hue: hue,
      lines: side === "low" ? LOW : HIGH,
      at: at(snap),
      active: true,
      lang: "cpp"
    })), /*#__PURE__*/React.createElement("div", {
      style: {
        fontSize: FS.text,
        lineHeight: 1.5,
        borderLeft: `3px solid ${C.border}`,
        paddingLeft: 12
      }
    }, /*#__PURE__*/React.createElement(Reserve, {
      at: s.i,
      items: walk.map((w, j) => ({
        key: j,
        node: /*#__PURE__*/React.createElement("div", null, renderCaption(stepText(w, side)))
      }))
    })));
  };
  const end = low[low.length - 1],
    endStep = low[low.length - 2],
    hiStep = high[high.length - 2];
  const outside = [endStep.m_i, endStep.r_i].some(v => v === 4) || [hiStep.m_i, hiStep.r_i].some(v => v === -1);
  const summaryText = last => last ? `Process ${S.lo} kept \`${list(end.my)}\` and process ${S.hi} kept \`${list(high[high.length - 1].my)}\`. The keys process ${S.lo} never took are exactly the ones process ${S.hi} took, so each of the eight keys ends on exactly one of the two processes.` + (outside ? " An index that ends past the end of its array, at `4` or `-1`, was changed by the last iteration and never read." : "") + (set === "still" ? " Nothing changed, but both processes still exchanged four keys and ran four iterations and the copy." : "") : S.from;
  const summary = summaryText(s.last);
  return /*#__PURE__*/React.createElement(Figure, {
    title: "Merge_low and Merge_high run on the two partners of one phase, one loop iteration per step, with the indices m_i, r_i and t_i shown under the arrays.",
    caption: "Each tile is one key, coloured by the process that held it before the exchange. A faded tile is already in `temp_keys`; the two thinly outlined tiles were just compared, and the slot with the heavier outline was just written."
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Merge_low and Merge_high on two partners"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "keys"), Object.entries(SETS).map(([k, v]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(set === k), {
    onClick: () => {
      setSet(k);
      s.set(0);
    }
  }), v.label))), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: labels
  }), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10
    }
  }, panel("low", low, S.lo, S.hi), panel("high", high, S.hi, S.lo)), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, /*#__PURE__*/React.createElement(Reserve, {
    at: s.last ? "end" : "from",
    items: [{
      key: "from",
      node: /*#__PURE__*/React.createElement("div", null, renderCaption(summaryText(false)))
    }, {
      key: "end",
      node: /*#__PURE__*/React.createElement("div", null, renderCaption(summaryText(true)))
    }]
  })));
}