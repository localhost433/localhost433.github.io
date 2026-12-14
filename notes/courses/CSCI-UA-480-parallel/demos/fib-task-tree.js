/* AUTO-GENERATED from fib-task-tree.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, useSteps, StepNav, TimeStrip, StepCaption, Reserve, SharedListing, btn, labelStyle, useWidth, renderCaption, MONO, FS } from "@course";
import { fibTaskRun } from "@course/logic";

/* fib(4) with tasks (note 14), on two threads, one statement per thread per step.
   The code is the note's fib; the lines under it (parallel, single, fib(4)) are how
   Pacheco's main calls it, with n fixed at 4. Thread 0 is the thread that got the
   single block; thread 1 waits at the barrier at its end and runs tasks. Which thread
   takes which task follows fibTaskRun in _logic.mjs (LLVM's runtime order: newest
   task of one's own queue first, else steal the oldest of the other's), one legal
   schedule among many. The three versions' final fibs arrays match what clang +
   libomp printed for each (0 1 1 2 3, 0 1 0 0 0, 0 1 0 0 0). Only calls that exist
   are drawn: the tree keeps its full layout, so boxes appear in place as tasks are
   created. The number on a box is the thread that ran the call; the edge to a parent
   carries the store into its i or j, with a red dot when that parent has returned. */

const VARIANTS = [{
  key: "asis",
  label: "as written"
}, {
  key: "noshared",
  label: "without shared(i), shared(j)"
}, {
  key: "nowait",
  label: "without taskwait"
}];
function listing(v) {
  const sh = v !== "noshared";
  return [{
    t: "int fib(int n) {"
  }, {
    t: "   int i = 0;"
  }, {
    t: "   int j = 0;"
  }, {
    t: "   if (n <= 1) {",
    key: "test"
  }, {
    t: "      fibs[n] = n;",
    key: "leaf"
  }, {
    t: "      return n;",
    key: "retLeaf"
  }, {
    t: "   }"
  }, {
    t: sh ? "#  pragma omp task shared(i)" : "#  pragma omp task",
    key: "taskI"
  }, {
    t: "   i = fib(n - 1);"
  }, {
    t: sh ? "#  pragma omp task shared(j)" : "#  pragma omp task",
    key: "taskJ"
  }, {
    t: "   j = fib(n - 2);"
  }, ...(v === "nowait" ? [] : [{
    t: "#  pragma omp taskwait",
    key: "wait"
  }]), {
    t: "   fibs[n] = i + j;",
    key: "sum"
  }, {
    t: "   return fibs[n];",
    key: "ret"
  }, {
    t: "}"
  }, {
    t: "in main",
    elided: true
  }, {
    t: "#  pragma omp parallel num_threads(2)"
  }, {
    t: "#  pragma omp single"
  }, {
    t: "   fib(4);"
  }, {
    t: "   /* implicit barrier */",
    key: "barrier"
  }];
}
const STRIP = {
  test: "if",
  taskI: "task",
  taskJ: "task",
  wait: "wait",
  sum: "sum",
  leaf: "fibs",
  retLeaf: "ret",
  ret: "ret",
  barrier: ""
};
const name = f => `fib(${f.n})`;

// leaf-order layout of the call tree: x in leaf slots, y in levels
function layout(frames) {
  const kids = id => frames[id].kids;
  const pos = {};
  let slot = 0;
  const place = id => {
    const k = kids(id);
    if (!k.length) {
      pos[id] = slot++;
      return pos[id];
    }
    const xs = k.map(place);
    pos[id] = (xs[0] + xs[xs.length - 1]) / 2;
    return pos[id];
  };
  place(0);
  return {
    pos,
    slots: slot
  };
}
function statusOf(f, v, snap) {
  if (f.parent == null && f.state !== "done") return f.state === "wait" ? "at the taskwait" : "called in single";
  if (f.state === "pool") return `queued by thread ${f.creator}`;
  if (f.state === "run") return "running";
  if (f.state === "wait") return "at the taskwait";
  if (f.state === "done") {
    if (f.parent == null) return `returned ${f.ret}`;
    if (v === "noshared") return `own ${f.slot} = ${f.own}`;
    return `returned ${f.ret}`;
  }
  return "";
}
export default function FibTaskTree() {
  const C = useColors();
  const wrap = React.useRef(null);
  const narrow = useWidth(wrap) < 600;
  const [v, setV] = React.useState("asis");
  // the full tree's shape comes from the as-written run, so every version draws the same nine boxes
  const full = React.useMemo(() => fibTaskRun({
    variant: "asis"
  }).at(-1).frames, []);
  const trace = React.useMemo(() => fibTaskRun({
    variant: v
  }), [v]);
  const s = useSteps(trace.length);
  const k = Math.min(s.i, trace.length - 1);
  const choose = x => {
    setV(x);
    s.set(0);
  };
  const {
    pos,
    slots
  } = React.useMemo(() => layout(full), [full]);
  // frames in the run are created in a variant-dependent order: match them to the
  // full tree by their path of i/j slots from the root
  const pathOf = (frames, id) => {
    const p = [];
    for (let x = id; frames[x].parent != null; x = frames[x].parent) p.unshift(frames[x].slot);
    return p.join("");
  };
  const fullByPath = React.useMemo(() => Object.fromEntries(full.map(f => [pathOf(full, f.id), f.id])), [full]);
  const hue = tid => C.T[tid];
  const frame = k => {
    const snap = trace[k],
      prev = k > 0 ? trace[k - 1] : null;
    const live = {};
    snap.frames.forEach(f => {
      live[fullByPath[pathOf(snap.frames, f.id)]] = f;
    });
    const ranOn = fid => [0, 1].filter(tid => {
      const r = snap.lanes[tid].ran;
      return r && r.frame === fid && !r.waiting;
    });
    const assigns = snap.events.filter(e => e.kind === "assign");
    const tag = (tid, key) => /*#__PURE__*/React.createElement("span", {
      key: key ?? tid,
      "aria-label": `thread ${tid}`,
      style: {
        display: "inline-block",
        minWidth: 16,
        height: 16,
        lineHeight: "16px",
        textAlign: "center",
        borderRadius: 3,
        background: hue(tid),
        color: C.ink,
        fontSize: FS.meta,
        fontWeight: 700,
        fontFamily: MONO
      }
    }, tid);

    /* ---- the call tree ---- */
    const NW = 124,
      NH = 50,
      SX = 134,
      LY = 74,
      PAD = 6;
    const VW = slots * SX + PAD,
      VH = 3 * LY + NH + 2 * PAD;
    const cx = id => PAD / 2 + SX / 2 + pos[id] * SX;
    const ty = id => PAD + full[id].depth * LY;
    const tree = /*#__PURE__*/React.createElement("svg", {
      viewBox: `0 0 ${VW} ${VH}`,
      role: "img",
      "aria-label": "The calls of fib(4) as a tree; each box shows the call's i and j and its state.",
      style: {
        width: "100%",
        maxWidth: VW,
        height: "auto",
        display: "block",
        margin: "0 auto",
        fontFamily: "var(--font-prose)"
      }
    }, full.filter(f => f.parent != null && live[f.id]).map(f => {
      const L = live[f.id];
      const x1 = cx(f.parent),
        y1 = ty(f.parent) + NH,
        x2 = cx(f.id),
        y2 = ty(f.id);
      const a = L && assigns.find(e => e.frame === L.id);
      return /*#__PURE__*/React.createElement("g", {
        key: f.id
      }, /*#__PURE__*/React.createElement("line", {
        x1: x1,
        y1: y1,
        x2: x2,
        y2: y2,
        stroke: a ? hue(a.tid) : C.border,
        strokeWidth: a ? 1.8 : 1,
        strokeDasharray: a && a.dead ? "5 4" : "none"
      }), a ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("text", {
        x: (x1 + x2) / 2 + (x2 < x1 ? -8 : 8),
        y: (y1 + y2) / 2 + 5,
        textAnchor: x2 < x1 ? "end" : "start",
        fontFamily: MONO,
        fontSize: FS.small,
        fontWeight: "700",
        fill: C.fg,
        stroke: C.bg,
        strokeWidth: "4",
        paintOrder: "stroke"
      }, `${a.slot} = ${a.value}`), a.dead ? /*#__PURE__*/React.createElement("circle", {
        cx: (x1 + x2) / 2 + (x2 < x1 ? 4 : -4),
        cy: (y1 + y2) / 2,
        r: "4",
        fill: C.neg
      }) : null) : null);
    }), full.filter(f => !live[f.id]).map(f => /*#__PURE__*/React.createElement("rect", {
      key: "slot" + f.id,
      x: cx(f.id) - NW / 2 + 0.5,
      y: ty(f.id) + 0.5,
      width: NW - 1,
      height: NH - 1,
      rx: "5",
      fill: C.border,
      fillOpacity: "0.35"
    })), full.filter(f => live[f.id]).map(f => {
      const L = live[f.id];
      const x = cx(f.id) - NW / 2,
        y = ty(f.id);
      const leaf = f.n <= 1;
      const runner = L && L.thread != null ? L.thread : null;
      const on = L ? ranOn(L.id) : [];
      const stroke = on.length ? hue(on[0]) : C.border;
      const changedIJ = L && prev && (() => {
        const P = prev.frames[L.id];
        return P && (P.i !== L.i || P.j !== L.j);
      })();
      return /*#__PURE__*/React.createElement("g", {
        key: f.id
      }, /*#__PURE__*/React.createElement("rect", {
        x: x + 0.5,
        y: y + 0.5,
        width: NW - 1,
        height: NH - 1,
        rx: "5",
        fill: on.length ? `color-mix(in srgb, ${hue(on[0])} 14%, ${C.bg})` : C.bg,
        stroke: stroke,
        strokeWidth: on.length ? 1.5 : 1,
        strokeDasharray: L.state === "pool" ? "4 3" : "none"
      }), /*#__PURE__*/React.createElement("text", {
        x: x + 8,
        y: y + 16,
        fontFamily: MONO,
        fontSize: FS.code,
        fontWeight: "700",
        fill: C.fg
      }, name(f)), runner != null ? /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement("rect", {
        x: x + NW - 22,
        y: y + 5,
        width: "16",
        height: "16",
        rx: "3",
        fill: hue(runner)
      }), /*#__PURE__*/React.createElement("text", {
        x: x + NW - 14,
        y: y + 17,
        textAnchor: "middle",
        fontFamily: MONO,
        fontSize: FS.meta,
        fontWeight: "700",
        fill: C.ink
      }, runner)) : null, /*#__PURE__*/React.createElement("text", {
        x: x + 8,
        y: y + 31,
        fontFamily: MONO,
        fontSize: FS.small,
        fill: C.fg,
        fontWeight: changedIJ ? 700 : 400
      }, leaf ? L.state === "done" ? `return ${L.ret}` : "" : `i = ${L.i}   j = ${L.j}`), /*#__PURE__*/React.createElement("text", {
        x: x + 8,
        y: y + 44,
        fontSize: FS.meta,
        fill: C.muted
      }, statusOf(L, v, snap)));
    }));

    /* ---- the same tree as an indented list, for phones ---- */
    const order = [];
    const walk = id => {
      order.push(id);
      full[id].kids.forEach(walk);
    };
    walk(0);
    const treeList = /*#__PURE__*/React.createElement("div", {
      role: "list",
      "aria-label": "The calls of fib(4)",
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 3
      }
    }, order.map(id => {
      const f = full[id],
        L = live[id];
      if (!L) return /*#__PURE__*/React.createElement("div", {
        key: id,
        "aria-hidden": "true",
        style: {
          marginLeft: f.depth * 14,
          height: 22,
          borderRadius: 4,
          background: `color-mix(in srgb, ${C.border} 35%, transparent)`
        }
      });
      const on = L ? ranOn(L.id) : [];
      const a = L && assigns.find(e => e.frame === L.id);
      return /*#__PURE__*/React.createElement("div", {
        role: "listitem",
        key: id,
        style: {
          marginLeft: f.depth * 14,
          display: "flex",
          alignItems: "center",
          gap: 6,
          flexWrap: "wrap",
          border: `1px ${L.state === "pool" ? "dashed" : "solid"} ${on.length ? hue(on[0]) : C.border}`,
          borderRadius: 4,
          padding: "2px 6px",
          background: on.length ? `color-mix(in srgb, ${hue(on[0])} 14%, ${C.bg})` : C.bg
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          fontFamily: MONO,
          fontSize: FS.code,
          fontWeight: 700
        }
      }, name(f)), L && L.thread != null ? tag(L.thread) : null, f.n > 1 ? /*#__PURE__*/React.createElement("span", {
        style: {
          fontFamily: MONO,
          fontSize: FS.small
        }
      }, `i = ${L.i}  j = ${L.j}`) : null, /*#__PURE__*/React.createElement("span", {
        style: {
          fontSize: FS.small,
          color: C.muted
        }
      }, statusOf(L, v, snap)), a ? /*#__PURE__*/React.createElement("span", {
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          fontFamily: MONO,
          fontSize: FS.small,
          fontWeight: 700
        }
      }, a.dead ? /*#__PURE__*/React.createElement("span", {
        "aria-hidden": "true",
        style: {
          width: 8,
          height: 8,
          borderRadius: 4,
          background: C.neg
        }
      }) : null, `stores ${a.slot} = ${a.value} in its parent`) : null);
    }));

    /* ---- fibs[] and the two threads ---- */
    const fibsRow = /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        alignItems: "flex-end",
        gap: 4,
        flexWrap: "wrap"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: MONO,
        fontSize: FS.small,
        color: C.muted,
        marginRight: 4,
        paddingBottom: 6
      }
    }, "fibs"), snap.fibs.map((x, i) => {
      const hot = prev && snap.events.some(e => e.kind === "fibs" && e.n === i);
      const by = snap.fibsBy[i];
      return /*#__PURE__*/React.createElement("span", {
        key: i,
        style: {
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          minWidth: 40
        }
      }, /*#__PURE__*/React.createElement("span", {
        style: {
          fontFamily: MONO,
          fontSize: FS.meta,
          color: C.muted
        }
      }, "[", i, "]"), /*#__PURE__*/React.createElement("span", {
        style: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          alignSelf: "stretch",
          fontFamily: MONO,
          fontSize: FS.code,
          padding: "2px 6px",
          borderRadius: 4,
          background: C.bg,
          border: `1px solid ${hot ? C.acc : C.border}`,
          boxShadow: hot ? `inset 0 0 0 1px ${C.acc}` : "none",
          fontWeight: hot ? 700 : 400
        }
      }, by != null ? /*#__PURE__*/React.createElement("span", {
        "aria-label": `written by thread ${by}`,
        style: {
          width: 6,
          height: 6,
          borderRadius: 3,
          background: hue(by)
        }
      }) : null, x));
    }), /*#__PURE__*/React.createElement("span", {
      "aria-hidden": snap.result == null ? true : undefined,
      style: {
        fontFamily: MONO,
        fontSize: FS.small,
        marginLeft: 6,
        paddingBottom: 6,
        visibility: snap.result == null ? "hidden" : "visible"
      }
    }, `fib(4) returned ${snap.result ?? 3}`));
    const whereText = tid => {
      const st = snap.stacks[tid].map(id => snap.frames[id]);
      if (snap.finished) return "past the barrier";
      if (!st.length) return "at the barrier at the end of single";
      const top = st[st.length - 1];
      const below = st.slice(0, -1).filter(f => f.state === "wait");
      const now = top.state === "wait" ? `waiting at the taskwait in \`${name(top)}\`` : `running \`${name(top)}\``;
      if (!below.length) return now;
      const names = below.map(f => `\`${name(f)}\``);
      return `${now}, while ${names.length === 1 ? names[0] + " waits at its taskwait" : names.slice(0, -1).join(", ") + " and " + names.at(-1) + " wait at their taskwaits"}`;
    };
    const threadCard = tid => /*#__PURE__*/React.createElement("div", {
      key: tid,
      style: {
        display: "flex",
        flexDirection: "column",
        gap: 4
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: FS.small
      }
    }, renderCaption(whereText(tid))), /*#__PURE__*/React.createElement("span", {
      style: {
        display: "flex",
        gap: 5,
        alignItems: "center",
        flexWrap: "wrap",
        fontSize: FS.small,
        color: C.muted
      }
    }, "its queue:", snap.queues[tid].length ? snap.queues[tid].map(id => /*#__PURE__*/React.createElement("span", {
      key: id,
      style: {
        fontFamily: MONO,
        color: C.fg,
        border: `1px solid ${C.border}`,
        borderRadius: 4,
        padding: "0 5px",
        background: C.bg
      }
    }, name(snap.frames[id]))) : /*#__PURE__*/React.createElement("span", null, "empty")));

    /* ---- captions ---- */
    const say = tid => {
      const r = snap.lanes[tid].ran;
      if (!r) return null;
      const f = r.frame != null ? snap.frames[r.frame] : null;
      const F = f ? `\`${name(f)}\`` : "";
      let pre = "";
      if (r.took) {
        const from = r.stolen ? `from thread ${1 - tid}'s queue (the oldest task there)` : "from its own queue (the newest task there)";
        pre = r.via === "barrier" ? `takes ${F} ${from}` : `is at the taskwait in \`${name(snap.frames[r.via])}\`, and meanwhile takes ${F} ${from}`;
      }
      switch (r.key) {
        case "test":
          return `${pre ? pre + " and tests" : `tests`} \`n <= 1\`${pre ? "" : ` in ${F}`}: ${f.n <= 1 ? "true" : "false"}.`;
        case "taskI":
        case "taskJ":
          {
            const c = snap.frames[r.child];
            return `creates a task for \`${c.slot} = fib(${c.n})\` and puts it in its own queue. The task does not run yet.`;
          }
        case "wait":
          if (r.passed) return `passes the taskwait in ${F}: both of its child tasks have finished.`;
          return snap.queues[0].length || snap.queues[1].length ? `waits at the taskwait in ${F}: its children are not done, and it may start only tasks created under ${F}.` : `waits at the taskwait in ${F}: a child is still running on the other thread, and no task is queued.`;
        case "sum":
          return `computes \`fibs[${f.n}] = i + j = ${r.i} + ${r.j} = ${r.value}\`.`;
        case "leaf":
          return `sets \`fibs[${f.n}] = ${f.n}\`.`;
        case "retLeaf":
        case "ret":
          {
            if (f.parent == null) return `returns ${r.value} from ${F}, the end of the single block; it now waits at the barrier like thread 1.`;
            const p = snap.frames[f.parent];
            if (v === "noshared") return `returns ${r.value}, and the task stores it in its own copy of \`${f.slot}\`. \`${name(p)}\`'s \`${f.slot}\` stays 0.`;
            if (r.dead) return `returns ${r.value} and stores it in the \`${f.slot}\` of \`${name(p)}\`, but that call has already returned: the store goes into a stack frame that no longer exists.`;
            return `returns ${r.value}, and the task stores it in \`${name(p)}\`'s \`${f.slot}\`, which is shared.`;
          }
        case "barrier":
          return snap.finished ? null : "waits at the barrier: no task is queued.";
        default:
          return null;
      }
    };
    const lines = k === 0 ? [[null, "Before the first step: thread 0 has entered the single block and called `fib(4)`; thread 1 skipped the block and waits at its barrier."]] : [0, 1].map(tid => {
      const t = say(tid);
      return t ? [tid, t, `Thread ${tid}`] : null;
    }).filter(Boolean);
    let note = null;
    if (snap.finished) {
      const arr = snap.fibs.join(" ");
      note = v === "asis" ? {
        tone: "pos",
        text: `Both threads leave the barrier with \`fibs\` = ${arr}. Every taskwait held its call until both children had stored their results.`
      } : v === "noshared" ? {
        tone: "neg",
        text: `\`fibs\` = ${arr}, the line the compiled program prints. Every result went into a task's own copy, so each call added 0 + 0.`
      } : {
        tone: "neg",
        text: `\`fibs\` = ${arr}, the line the compiled program prints, when it does not crash: each call added \`i + j\` before its children had stored anything, and their stores landed in stack memory that may already belong to other calls.`
      };
    } else if (k > 0 && snap.lanes.some(l => l.ran && l.ran.dead)) {
      note = {
        tone: "neg",
        text: "A store into a frame that has returned: the memory is free stack space, which the thread may already be reusing for another call."
      };
    }
    const marks = [0, 1].map(tid => {
      const r = snap.lanes[tid].ran;
      let at = null;
      if (r) at = r.key;else if (k === 0) at = tid === 0 ? "test" : "barrier";
      if (snap.finished) at = null;
      return {
        at,
        hue: hue(tid),
        active: !!r && !snap.finished,
        waiting: !!(r && r.waiting)
      };
    });
    return {
      tree,
      treeList,
      fibsRow,
      cards: [0, 1].map(threadCard),
      lines,
      note,
      marks
    };
  };
  const cur = frame(k);
  const all = trace.map((_, kk) => frame(kk));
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
  }, "fib(4) with tasks and taskwait on two threads"), /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Two OpenMP threads run fib(4) with a task per recursive call, one statement each per step, as written, without the shared clauses, and without taskwait."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "the code"), VARIANTS.map(x => /*#__PURE__*/React.createElement("button", _extends({
    key: x.key,
    type: "button"
  }, btn(v === x.key), {
    onClick: () => choose(x.key)
  }), x.label))), narrow ? /*#__PURE__*/React.createElement(Reserve, {
    at: k,
    items: all.map((x, kk) => ({
      key: kk,
      node: x.treeList
    }))
  }) : cur.tree, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gap: 12,
      gridTemplateColumns: narrow ? "minmax(0, 1fr)" : "minmax(0, 1.25fr) minmax(0, 1fr)",
      alignItems: "start"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 10,
      order: narrow ? 0 : 2
    }
  }, cur.fibsRow, [0, 1].map(tid => /*#__PURE__*/React.createElement("div", {
    key: tid,
    style: {
      minWidth: 0,
      borderTop: `3px solid ${hue(tid)}`,
      borderRadius: "2px 2px 6px 6px",
      padding: "8px 10px",
      display: "flex",
      flexDirection: "column",
      gap: 4,
      background: `color-mix(in srgb, ${hue(tid)} 6%, ${C.bg})`
    }
  }, /*#__PURE__*/React.createElement("strong", {
    style: {
      fontSize: FS.text
    }
  }, "Thread ", tid), /*#__PURE__*/React.createElement(Reserve, {
    at: k,
    items: all.map((x, kk) => ({
      key: kk,
      node: x.cards[tid]
    }))
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 4,
      order: 1
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 12,
      flexWrap: "wrap",
      fontSize: FS.small,
      color: C.muted
    }
  }, /*#__PURE__*/React.createElement("span", null, "where each thread is"), [0, 1].map(tid => /*#__PURE__*/React.createElement("span", {
    key: tid,
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      color: hue(tid)
    }
  }, "\u25B6"), "Thread ", tid))), /*#__PURE__*/React.createElement(SharedListing, {
    C: C,
    lines: listing(v),
    marks: cur.marks,
    lang: "cpp"
  }))), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: cur.lines,
    note: cur.note,
    reserve: all.map(x => ({
      lines: x.lines,
      note: x.note
    }))
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: trace.map(x => x.t < 0 ? "before the first step" : `time ${x.t}`)
  }), /*#__PURE__*/React.createElement(TimeStrip, {
    C: C,
    trace: trace,
    k: k,
    onPick: s.set,
    names: ["Thread 0", "Thread 1"],
    label: r => r.key === "barrier" ? "" : `${STRIP[r.key]} ${r.n}`,
    mark: x => x.lanes.some(l => l.ran && l.ran.dead)
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.55
    }
  }, renderCaption("The number on a box is the thread that ran the call. This is one legal schedule; OpenMP fixes only the waits at the taskwait and the barrier, which is enough for the version as written to end with the same `fibs` every time.")));
}