/* AUTO-GENERATED from reduction-copies.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, threadColor, btn, labelStyle, MONO, FS, useWidth, useSteps, StepNav, SharedCell, VarCell, SharedListing, FlowArrows, StepCaption } from "@course";
import { n12ReductionRun } from "@course/logic";

/* Note 12: what reduction(+: approx) does in omp_trap.c, and what reduction(-: result)
   does with the note's result -= i. One step per round of iterations: every thread does
   its next iteration in the same step, which shows the split and the copies, not timing.

   omp_trap.c is run with f(x) = x*x, a = 0, b = 10, n = 10 (so h = 1 and the values are
   whole numbers). A version that printed each thread's copy, built with clang -fopenmp
   and libomp, printed the splits drawn here (3/2/2/2 on four threads, 5/4 on two), copies
   that start at 0, the copies 14 41 85 145 on four threads, and approx = 335 for every
   thread count; result -= i printed copies -3 and -7 on two threads and -10 for every
   thread count (n12ReductionRun, tested in _logic.note12.test.js).

   Lane cards follow the kit's look (a 6% tint of the hue, a 3px rule on top, no
   outline). Only the copy a step changed gets the accent; the iteration chip marks
   which i each thread ran, so the i cell is not accented too. */

const LISTINGS = {
  trap: [{
    t: "h = (b-a)/n;",
    key: "before0"
  }, {
    t: "approx = (f(a) + f(b))/2.0;",
    key: "before"
  }, {
    t: "#  pragma omp parallel for num_threads(thread_count) \\",
    key: "fork"
  }, {
    t: "      reduction(+: approx)",
    key: "fork"
  }, {
    t: "for (i = 1; i <= n-1; i++)"
  }, {
    t: "   approx += f(a + i*h);",
    key: "iter"
  }, {
    t: "end of the loop: the copies are added into approx",
    elided: true,
    key: "combine"
  }, {
    t: "approx = h*approx;",
    key: "after"
  }],
  minus: [{
    t: "result = 0;",
    key: "before"
  }, {
    t: "#  pragma omp parallel for num_threads(thread_count) \\",
    key: "fork"
  }, {
    t: "      reduction(-: result)",
    key: "fork"
  }, {
    t: "for (i = 1; i <= 4; i++)"
  }, {
    t: "   result -= i;",
    key: "iter"
  }, {
    t: "end of the loop: the copies are added into result",
    elided: true,
    key: "combine"
  }]
};
const HUE_BG = (hue, pct) => `color-mix(in srgb, ${hue} ${pct}%, transparent)`;
const signed = v => v < 0 ? `(${v})` : String(v);
function stepLabel(st) {
  switch (st.phase) {
    case "before":
      return "before the loop";
    case "fork":
      return "the copies are made";
    case "iter":
      return `iteration round ${st.round + 1}`;
    case "combine":
      return "end of the loop";
    default:
      return "after the loop";
  }
}
export default function ReductionCopies() {
  const C = useColors();
  const wrap = React.useRef(null);
  const narrow = useWidth(wrap) < 560;
  const [kind, setKind] = React.useState("trap");
  const [threads, setThreads] = React.useState(4);
  const r = React.useMemo(() => n12ReductionRun(kind, threads), [kind, threads]);
  const s = useSteps(r.steps.length);
  const k = Math.min(s.i, r.steps.length - 1);
  const st = r.steps[k];
  const name = r.name;
  const pick = f => {
    f();
    s.set(0);
  };
  const box = React.useRef(null);
  const sharedRef = React.useRef(null);
  const copyRefs = React.useRef([]);
  const copyRef = t => copyRefs.current[t] = copyRefs.current[t] || /*#__PURE__*/React.createRef();
  const started = st.phase !== "before";
  const done = new Set(st.done);
  const lastOf = t => r.own[t].length ? r.own[t][r.own[t].length - 1] : null;
  // the i a thread is on: its item this round, else the last one it did, else its first
  const curI = t => {
    if (!started) return null;
    if (st.did[t]) return st.did[t].i;
    const mine = r.own[t].filter(x => done.has(x.i));
    return mine.length ? mine[mine.length - 1].i : r.own[t][0] ? r.own[t][0].i : null;
  };
  const arrows = st.phase === "combine" ? r.own.map((_, t) => ({
    from: copyRef(t),
    to: sharedRef,
    hue: threadColor(C, t),
    label: narrow ? undefined : `+ ${signed(st.copies[t])}`
  })) : [];
  const opWord = r.op === "-" ? "subtracts" : "adds";
  const identity = "0";
  const caption = (k, st) => {
    let lines;
    if (st.phase === "before") {
      lines = [[null, kind === "trap" ? "Before the loop: `approx = (f(0) + f(10))/2 = 50`, in `main`'s frame. Here `f(x) = x*x`, `a = 0`, `b = 10` and `n = 10`, so `h = 1` and the loop runs `i = 1` to `9`." : "Before the loop: `result = 0`. The loop runs `i = 1` to `4`."]];
    } else if (st.phase === "fork") {
      lines = [[null, `The team starts. Each thread gets a block of iterations and its own copy of \`${name}\`, set to \`${identity}\`, the identity of \`${r.op}\`${kind === "trap" ? ", not to \`50\`" : ""}. The shared \`${name}\` still holds \`${r.init}\`.`]];
    } else if (st.phase === "iter") {
      lines = r.own.map((o, t) => {
        const it = st.did[t];
        if (it) return [t, kind === "trap" ? `\`i = ${it.i}\`: adds \`f(${it.i}) = ${it.v}\` to its copy, so its \`approx = ${st.copies[t]}\`.` : `\`i = ${it.i}\`: subtracts \`${it.v}\` from its copy, so its \`result = ${st.copies[t]}\`.`, `Thread ${t}`];
        const prevDid = k > 0 && r.steps[k - 1].phase === "iter" && r.steps[k - 1].did[t];
        if (prevDid || st.round === 0 && !o.length) return [t, o.length ? "has finished its block and waits at the end of the loop." : "has no iterations; its copy stays at `0`.", `Thread ${t}`];
        return null;
      }).filter(Boolean);
    } else if (st.phase === "combine") {
      const terms = [String(st.from), ...st.copies.map(signed)].join(" + ");
      lines = [[null, `End of the loop. The run-time library adds each copy into the shared \`${name}\`, one at a time: \`${terms} = ${st.shared}\`.`]];
    } else {
      lines = [[0, `runs \`approx = h*approx = ${r.h}*${st.from} = ${st.shared}\` after the team has finished.`, "Thread 0"]];
    }
    let note = null;
    if (st.phase === "combine") {
      note = kind === "trap" ? {
        tone: "pos",
        text: `The \`50\` from before the loop is counted once, because every copy started at \`0\`. The total is the same for every thread count.`
      } : {
        tone: "pos",
        text: `The copies are added, not subtracted, which gives the serial \`-10\`.${threads === 2 ? " Subtracting one copy from the other would give `-3 - (-7) = 4`." : ""}`
      };
    }
    return {
      lines,
      note
    };
  };
  const cur = caption(k, st);
  const reserve = r.steps.map((x, kk) => caption(kk, x));
  const at = t => {
    switch (st.phase) {
      case "before":
        return t === 0 ? "before" : null;
      case "fork":
        return "fork";
      case "iter":
        return "iter";
      case "combine":
        return "combine";
      default:
        return t === 0 ? "after" : null;
    }
  };
  const marks = r.own.map((o, t) => ({
    at: at(t),
    hue: threadColor(C, t),
    active: st.phase === "iter" ? !!st.did[t] : at(t) != null
  }));
  return /*#__PURE__*/React.createElement("div", {
    ref: wrap,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 12,
      color: C.fg
    }
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Reduction copies, combined at the end"), /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "A parallel for with a reduction clause, one round of iterations at a time: the iterations are split in blocks among the threads, each thread adds into its own copy of the reduction variable starting at 0, and at the end the copies are added into the shared variable, which still holds its value from before the loop."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "loop"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(kind === "trap"), {
    onClick: () => pick(() => setKind("trap"))
  }), "omp_trap.c"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(kind === "minus"), {
    onClick: () => pick(() => setKind("minus"))
  }), "result -= i"), /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      marginLeft: narrow ? 0 : 10
    }
  }, "threads"), [1, 2, 3, 4].map(t => /*#__PURE__*/React.createElement("button", _extends({
    key: t,
    type: "button"
  }, btn(threads === t), {
    onClick: () => pick(() => setThreads(t))
  }), String(t)))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      color: C.muted
    }
  }, kind === "trap" ? "the iterations, coloured by the thread that runs them, with f(i)" : "the iterations, coloured by the thread that runs them"), /*#__PURE__*/React.createElement("div", {
    role: "list",
    "aria-label": "iterations",
    style: {
      display: "grid",
      gridTemplateColumns: `repeat(${r.items.length}, minmax(0, 1fr))`,
      gap: 4
    }
  }, r.items.map((it, j) => {
    const t = r.owner[j],
      hue = threadColor(C, t),
      isDone = done.has(it.i),
      now = st.did[t] === it;
    return /*#__PURE__*/React.createElement("div", {
      role: "listitem",
      key: it.i,
      style: {
        minWidth: 0,
        textAlign: "center",
        borderRadius: "2px 2px 4px 4px",
        padding: "3px 0",
        borderTop: `3px solid ${started ? hue : C.border}`,
        background: isDone ? HUE_BG(hue, now ? 30 : 14) : "transparent",
        boxShadow: now ? `inset 0 0 0 1px ${hue}` : "none"
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        fontFamily: MONO,
        fontSize: FS.meta,
        color: C.muted
      }
    }, `i=${it.i}`), /*#__PURE__*/React.createElement("div", {
      style: {
        fontFamily: MONO,
        fontSize: FS.code,
        fontWeight: isDone ? 700 : 400
      }
    }, kind === "trap" ? it.v : it.i));
  }))), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      position: "relative",
      display: "flex",
      flexDirection: "column",
      gap: 40
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center"
    }
  }, /*#__PURE__*/React.createElement(SharedCell, {
    C: C,
    label: name,
    value: String(st.shared),
    refEl: sharedRef,
    noteFirst: true,
    hot: k > 0 && r.steps[k - 1].shared !== st.shared,
    note: kind === "trap" ? "shared, in `main`'s frame" : "shared"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gap: 10,
      gridTemplateColumns: `repeat(${threads}, minmax(0, 1fr))`
    }
  }, r.own.map((o, t) => {
    const hue = threadColor(C, t);
    const range = o.length ? o.length === 1 ? `i = ${o[0].i}` : `i = ${o[0].i}..${lastOf(t).i}` : "no iterations";
    return /*#__PURE__*/React.createElement("div", {
      key: t,
      ref: copyRef(t),
      style: {
        borderTop: `3px solid ${hue}`,
        borderRadius: "2px 2px 6px 6px",
        padding: "8px 10px",
        display: "flex",
        flexDirection: "column",
        gap: 6,
        background: `color-mix(in srgb, ${hue} 6%, ${C.bg})`,
        minWidth: 0,
        ...(narrow ? {
          padding: "6px 3px"
        } : {})
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        gap: 6,
        flexWrap: "wrap"
      }
    }, /*#__PURE__*/React.createElement("strong", {
      style: {
        fontSize: narrow ? FS.code : FS.text,
        whiteSpace: "nowrap"
      }
    }, `Thread ${t}`), narrow ? null : /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: MONO,
        fontSize: FS.small,
        color: C.muted
      }
    }, started ? range : "")), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        flexDirection: narrow ? "column" : "row"
      }
    }, /*#__PURE__*/React.createElement(VarCell, {
      C: C,
      name: "i",
      value: curI(t) == null ? null : String(curI(t))
    }), /*#__PURE__*/React.createElement(VarCell, {
      C: C,
      name: name,
      value: st.copies[t] == null ? null : String(st.copies[t]),
      hot: k > 0 && r.steps[k - 1].copies[t] !== st.copies[t]
    })));
  })), /*#__PURE__*/React.createElement(FlowArrows, {
    C: C,
    boxRef: box,
    arrows: arrows,
    deps: [k, kind, threads, narrow]
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      flexWrap: "wrap",
      fontSize: FS.small,
      color: C.muted
    }
  }, /*#__PURE__*/React.createElement("span", null, "the code"), r.own.map((_, t) => /*#__PURE__*/React.createElement("span", {
    key: t,
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      color: threadColor(C, t)
    }
  }, "\u25B6"), `Thread ${t}`))), /*#__PURE__*/React.createElement(SharedListing, {
    C: C,
    lines: LISTINGS[kind],
    lang: "cpp",
    marks: marks
  })), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: cur.lines,
    note: cur.note,
    reserve: reserve
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: r.steps.map(stepLabel)
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.55
    }
  }, "Each step is one round, one iteration per thread: it shows who gets which iterations and what each copy holds, not timing."));
}