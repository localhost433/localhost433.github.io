/* AUTO-GENERATED from race-car-tasks.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, Predict, btn, labelStyle, MONO, FS } from "@course";
import { highlight } from "@kit";
import { CAR_VERSIONS, carInit, carActions, carStep, carDone, carText, carRandomRun, carOutputs } from "@course/logic";

/* "A race car" or "A car race" (note 14), after Ruud van der Pas's OpenMP tasking
   example at SC'13, rewritten. The reader is the scheduler: each button is one thing a
   thread may do next, and a task's printf is one step. In the single versions thread 0
   is the thread that got the single block and thread 1 waits at the barrier at its end,
   running any task in the pool. Thread 0 may run a pool task only at a task scheduling
   point (just after creating a task, at taskwait, at the barrier). The lines each version
   can print come from carOutputs, pinned in _logic.test.js (1, 5, 1, 2, 6, 2). The question
   is about version 5, which the note does not answer above the figure. Running a task
   prints its word; the output line tints each word in the hue of the thread that
   printed it. */

const ASK = 4;
const NAMES = ["1 serial", "2 parallel", "3 single", "4 tasks", "5 tasks + text", "6 taskwait"];
const PRINTF = w => `printf("${w} ");`;
// The notes' pragma style: "#" in column 0 and "pragma" in the column of the code it governs.
const PRAGMA = (ind, text) => "#" + " ".repeat(Math.max(2, ind.length - 1)) + "pragma omp " + text;

// The listing for a version, laid out as in note 14: each line knows the body statement
// or task body it shows.
function listing(v) {
  const V = CAR_VERSIONS[v];
  const out = [];
  const ind = V.single ? "         " : V.threads > 1 ? "      " : "   ";
  const body = () => V.body.forEach((st, i) => {
    if (st.k === "print") out.push({
      text: ind + PRINTF(st.w),
      stmt: i
    });else if (st.k === "task") {
      out.push({
        text: PRAGMA(ind, "task"),
        stmt: i
      });
      out.push({
        text: ind + PRINTF(st.w),
        task: st.w
      });
    } else out.push({
      text: PRAGMA(ind, "taskwait"),
      stmt: i
    });
  });
  if (V.threads === 1) body();else if (!V.single) {
    out.push({
      text: PRAGMA("   ", "parallel num_threads(2)")
    }, {
      text: "   {"
    });
    body();
    out.push({
      text: "   }"
    });
  } else {
    out.push({
      text: PRAGMA("   ", "parallel num_threads(2)")
    }, {
      text: "   {"
    }, {
      text: PRAGMA("      ", "single")
    }, {
      text: "      {"
    });
    body();
    out.push({
      text: "      }   /* implicit barrier */",
      barrier: true
    }, {
      text: "   }"
    });
  }
  out.push({
    text: '   printf("\\n");'
  });
  return out;
}
function actionLabel(a) {
  if (a.kind === "run") return `run task: ${a.w}`;
  if (a.stmt.k === "print") return PRINTF(a.stmt.w);
  if (a.stmt.k === "task") return `create task: ${a.stmt.w}`;
  return "taskwait (pool is empty)";
}
export default function RaceCarTasks() {
  const C = useColors();
  const [answered, setAnswered] = React.useState(false);
  const [v, setV] = React.useState(ASK);
  const [s, setS] = React.useState(() => carInit(ASK));
  const [seen, setSeen] = React.useState(() => CAR_VERSIONS.map(() => new Set()));
  const V = CAR_VERSIONS[v];
  const lines = React.useMemo(() => listing(v), [v]);
  const all = React.useMemo(() => carOutputs(v), [v]);
  const acts = carActions(s);
  const done = carDone(s);
  const record = t => {
    if (!carDone(t)) return;
    setSeen(old => old.map((set, k) => k === v ? new Set([...set, carText(t)]) : set));
  };
  const act = a => {
    const t = carStep(s, a);
    setS(t);
    record(t);
  };
  const pick = k => {
    setV(k);
    setS(carInit(k));
  };
  const random = () => {
    const t = carRandomRun(v);
    setS(t);
    record(t);
  };
  const runsBody = tid => !V.single || tid === 0;
  const atBarrier = tid => V.single && (!runsBody(tid) || s.pc[tid] >= V.body.length);
  const ranBy = w => s.out.find(o => o.task && o.w === w);
  const mark = tid => /*#__PURE__*/React.createElement("span", {
    key: tid,
    title: `thread ${tid}`,
    style: {
      display: "inline-block",
      width: 16,
      height: 16,
      lineHeight: "16px",
      textAlign: "center",
      borderRadius: 3,
      background: C.T[tid],
      color: C.ink,
      fontSize: 11,
      fontWeight: 700,
      fontFamily: MONO
    }
  }, tid);
  const code = /*#__PURE__*/React.createElement("ol", {
    "aria-label": "Program",
    className: "mm-code",
    style: {
      listStyle: "none",
      margin: 0,
      padding: "6px 10px",
      overflowX: "auto"
    }
  }, lines.map((l, i) => {
    const here = [];
    if (answered && !done) {
      for (let tid = 0; tid < V.threads; tid++) {
        if (l.stmt != null && runsBody(tid) && s.pc[tid] === l.stmt) here.push(tid);
        if (l.barrier && atBarrier(tid)) here.push(tid);
      }
    }
    const passed = answered && l.stmt != null && [...Array(V.threads).keys()].filter(runsBody).every(tid => s.pc[tid] > l.stmt);
    let note = null;
    if (answered && l.task) {
      const r = ranBy(l.task);
      note = r ? /*#__PURE__*/React.createElement("span", {
        style: {
          display: "inline-flex",
          gap: 4,
          alignItems: "center",
          color: C.muted
        }
      }, "ran on ", mark(r.tid)) : s.pool.includes(l.task) ? /*#__PURE__*/React.createElement("span", {
        style: {
          color: C.muted
        }
      }, "in the pool") : null;
    }
    return /*#__PURE__*/React.createElement("li", {
      key: i,
      style: {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "0 8px",
        whiteSpace: "pre",
        opacity: passed ? 0.55 : 1
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        display: "inline-flex",
        gap: 2,
        width: 34,
        flex: "0 0 34px"
      }
    }, here.map(mark)), /*#__PURE__*/React.createElement("span", null, highlight(l.text, "cpp")), note ? /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: "var(--font-prose)",
        fontSize: FS.small,
        marginLeft: 6
      }
    }, note) : null);
  }));
  const threadCard = tid => {
    const mine = acts.filter(a => a.tid === tid);
    const status = done ? "finished" : mine.length ? atBarrier(tid) ? "at the barrier, can run a task" : V.body[s.pc[tid]] && V.body[s.pc[tid]].k === "taskwait" && s.pool.length ? "at the taskwait, can run a task" : runsBody(tid) && V.single ? "in the single block" : "in the parallel region" : atBarrier(tid) ? "waiting at the barrier for tasks" : "waiting";
    return /*#__PURE__*/React.createElement("div", {
      key: tid,
      style: {
        flex: "1 1 220px",
        minWidth: 0,
        borderTop: `3px solid ${C.T[tid]}`,
        borderRadius: "2px 2px 6px 6px",
        padding: "8px 10px",
        display: "flex",
        flexDirection: "column",
        gap: 6,
        background: `color-mix(in srgb, ${C.T[tid]} 6%, ${C.bg})`
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        gap: 8,
        alignItems: "baseline",
        justifyContent: "space-between",
        flexWrap: "wrap"
      }
    }, /*#__PURE__*/React.createElement("strong", {
      style: {
        fontSize: FS.text
      }
    }, "Thread ", tid), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: FS.small,
        color: C.muted
      }
    }, status)), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        gap: 6,
        flexWrap: "wrap"
      }
    }, mine.map((a, k) => /*#__PURE__*/React.createElement("button", _extends({
      key: k,
      type: "button"
    }, btn(), {
      onClick: () => act(a)
    }), actionLabel(a)))));
  };
  const found = seen[v];
  return /*#__PURE__*/React.createElement(Figure, {
    title: "You schedule two OpenMP threads through six versions of a program that prints A race car, and see which lines each version can print.",
    caption: answered ? "A numbered square marks where each thread is, and each button is one thing that thread may do next. With single, thread 1 waits at the barrier and runs tasks as soon as they exist; thread 0 can run one only just after creating it, at the taskwait, or at the barrier." : "Answer first; then you can schedule the threads yourself.",
    captionKey: answered ? "a" : "q"
  }, /*#__PURE__*/React.createElement(Predict, {
    stem: 'Version 5 creates the two tasks inside single and then, still inside single, prints "is fun to watch". With two threads, where can "is fun to watch" appear in the line?',
    choices: [{
      text: "Always straight after A: no task runs until the single block ends",
      correct: false
    }, {
      text: "Always at the end: thread 0 prints it only after both tasks run",
      correct: false
    }, {
      text: "Anywhere after A: before, between or after race and car",
      correct: true
    }],
    why: "Thread 1 reaches the barrier at the end of single at once and can run a task the moment thread 0 creates it, and thread 0 may run one itself just after creating it. Nothing orders thread 0's printf against the tasks, so all six orders of race, car and the text can follow A.",
    onReveal: () => setAnswered(true)
  }), answered ? /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "version"), NAMES.map((n, k) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(v === k), {
    "aria-pressed": v === k,
    onClick: () => pick(k)
  }), n))) : null, code, answered ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      flexWrap: "wrap"
    }
  }, [...Array(V.threads).keys()].map(threadCard)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: 6,
      alignItems: "center",
      minHeight: 34
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "output"), s.out.map((o, k) => /*#__PURE__*/React.createElement("span", {
    key: k,
    style: {
      fontFamily: MONO,
      fontSize: FS.code,
      background: `color-mix(in srgb, ${C.T[o.tid]} 20%, transparent)`,
      borderRadius: 3,
      padding: "1px 6px"
    }
  }, o.w)), done ? /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO,
      fontSize: FS.code,
      color: C.muted
    }
  }, "\\n") : null, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "flex",
      gap: 6,
      marginLeft: "auto"
    }
  }, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: random
  }), "Random schedule"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setS(carInit(v))
  }), "Reset"))), /*#__PURE__*/React.createElement("div", {
    style: {
      ...labelStyle(C),
      lineHeight: 1.55
    }
  }, /*#__PURE__*/React.createElement("div", null, "Lines version ", v + 1, " can print with two threads (", found.size, " of ", all.length, " reached so far):"), /*#__PURE__*/React.createElement("ul", {
    style: {
      margin: "4px 0 0",
      paddingLeft: 0,
      listStyle: "none",
      fontFamily: MONO,
      fontSize: FS.small,
      columns: all.length > 2 ? "2 230px" : 1
    }
  }, all.map(t => /*#__PURE__*/React.createElement("li", {
    key: t,
    style: {
      color: found.has(t) ? C.fg : C.muted
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      display: "inline-block",
      width: 16
    }
  }, found.has(t) ? "✓" : ""), t))))) : null);
}