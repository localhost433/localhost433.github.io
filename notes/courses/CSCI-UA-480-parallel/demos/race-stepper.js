/* AUTO-GENERATED from race-stepper.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, useWidth, btn, labelStyle, renderCaption, threadColor, VarCell, SharedCell, SharedListing, FlowArrows, TimeStrip, StepCaption, MONO, FS } from "@course";
import { raceInit, raceStep, raceRun, raceCanStep, raceNextOp, raceOps, raceEnumerate, raceDoomed, raceRandomRun, raceFailureProbability } from "@course/logic";

/* The race on x += my_val (note 04), stepped one machine operation at a time. The
   textbook's numbers: x starts at 0, thread 0 computes 7, thread 1 computes 19, so the
   right answer is 26. `x += my_val` is shown as the three operations it breaks into
   (load, add, store), because the race lives in the gap between the load and the store
   and is invisible at statement level.

   Unlike the LaneWalk figures, the reader is the scheduler here: each lane has its own
   Step button, and the trace is whatever order the reader builds. It is drawn with
   LaneWalk's pieces so it reads like the others: lane cards with the registers, the
   shared x between them with an arrow for each load and store, one listing with a
   marker per thread on the line it ran, a caption for the step, and a time strip
   (click a column to rewind to it).
   - The moment the update becomes lost is flagged when it happens: at the second load,
     when both threads hold the same old x (raceDoomed), long before the final store
     makes the damage visible. The strip underlines that time.
   - "Random order" runs a fair coin-flip scheduler and keeps a tally beside the button; the
     footer gives the exact probability, computed over the whole tree of choices, and
     why it is not 60/70 (the coin does not produce the 70 orders equally often).

   The listing is clang's AArch64 output for Thread_work
   (clang --target=aarch64-linux-gnu -O1), cut to the lines that matter: "..." stands
   for the address set-up and register moves around them. Without the lock, my_val stays
   in w0, where Compute_val returned it (add w9, w9, w0); with the lock, clang moves it
   to the callee-saved w19 so it survives the call to Lock (add w9, w9, w19). Either way
   the update is exactly the three instructions the race needs. */

// the register that holds my_val: w0 straight from the call, w19 when Lock comes between
const MYVAL = lock => lock ? "w19" : "w0";
const LISTING = lock => [{
  t: `bl   Compute_val          // my_val, ${lock ? "kept in w19" : "returned in w0"}`,
  key: "compute"
}, ...(lock ? [{
  t: "x0 = address of the lock",
  elided: true
}, {
  t: "bl   Lock                 // take the lock",
  key: "lock"
}] : []), {
  t: "x8 = page of x",
  elided: true
}, {
  t: "ldr  w9, [x8, :lo12:x]    // load x",
  key: "load"
}, {
  t: `add  w9, w9, ${MYVAL(lock).padEnd(3)}          // add my_val`,
  key: "add"
}, {
  t: "str  w9, [x8, :lo12:x]    // store x",
  key: "store"
}, ...(lock ? [{
  t: "b    Unlock               // release (tail call)",
  key: "unlock"
}] : [])];
const BOOK_ORDER = [0, 1, 0, 1, 0, 0, 1, 1];
function say(e, lock) {
  switch (e.op) {
    case "compute":
      return `returns from \`Compute_val\` with \`my_val = ${e.myVal}\` in \`${MYVAL(lock)}\`.`;
    case "lock":
      return "takes the lock.";
    case "load":
      return `loads \`x = ${e.reg}\` into \`w9\`.`;
    case "add":
      return `adds \`my_val\` in its register: \`w9 = ${e.reg}\`. Memory is untouched.`;
    case "store":
      return `stores \`w9\`, so \`x = ${e.x}\`.`;
    case "unlock":
      return "releases the lock.";
    default:
      return "";
  }
}
const STRIP = e => ({
  compute: "bl",
  lock: "Lock",
  load: `ldr ${e.reg}`,
  add: `add ${e.reg}`,
  store: `str ${e.x}`,
  unlock: "Unlock"
})[e.op];

// 0.625 -> "5/8": the exact probability reads better as a fraction.
function fraction(p) {
  for (let d = 1; d <= 256; d++) {
    const n = Math.round(p * d);
    if (Math.abs(n / d - p) < 1e-9) return `${n}/${d}`;
  }
  return p.toFixed(3);
}
export default function RaceStepper() {
  const C = useColors();
  const wrap = React.useRef(null);
  const narrow = useWidth(wrap) < 600;
  const [useLock, setUseLock] = React.useState(false);
  const [s, setS] = React.useState(() => raceInit());
  const [tally, setTally] = React.useState({
    runs: 0,
    lost: 0
  });
  const counts = React.useMemo(() => ({
    plain: raceEnumerate(),
    locked: raceEnumerate({
      useLock: true
    })
  }), []);
  const pFail = React.useMemo(() => ({
    plain: raceFailureProbability(),
    locked: raceFailureProbability({
      useLock: true
    })
  }), []);
  const reset = (lock = useLock) => setS(raceInit({
    useLock: lock
  }));
  const toggleLock = on => {
    setUseLock(on);
    reset(on);
    setTally({
      runs: 0,
      lost: 0
    });
  };
  const done = s.threads.every(t => t.done);
  const expected = s.x0 + s.threads.reduce((a, t) => a + t.val, 0);
  const ops = raceOps(s);
  const doomed = raceDoomed(s);

  // every state so far, replayed from the log: for "what changed", rewinding and the doom step
  const states = React.useMemo(() => {
    const out = [raceInit({
      useLock: s.useLock
    })];
    s.log.forEach(e => out.push(raceStep(out[out.length - 1], e.tid)));
    return out;
  }, [s]);
  const k = s.log.length;
  const prev = k > 0 ? states[k - 1] : null;
  const last = k > 0 ? s.log[k - 1] : null;
  const doomStep = states.findIndex(t => raceDoomed(t)) - 1; // log index of the step that sealed it

  const random = () => {
    const end = raceRandomRun({
      useLock
    });
    setS(end);
    setTally(t => ({
      runs: t.runs + 1,
      lost: t.lost + (end.x !== expected ? 1 : 0)
    }));
  };

  // refs for the load/store arrows
  const box = React.useRef(null);
  const xRef = React.useRef(null);
  const cellRefs = [React.useRef(null), React.useRef(null)];
  const cardRefs = [React.useRef(null), React.useRef(null)];
  const arrows = [];
  if (last && (last.op === "load" || last.op === "store")) {
    const hue = threadColor(C, last.tid);
    arrows.push(last.op === "load" ? {
      from: xRef,
      to: cellRefs[last.tid],
      toCard: cardRefs[last.tid],
      hue,
      label: `ldr ${last.reg}`
    } : {
      from: cellRefs[last.tid],
      fromCard: cardRefs[last.tid],
      to: xRef,
      hue,
      label: `str ${last.x}`
    });
  }
  const loadAt = ops.indexOf("load"),
    storeAt = ops.indexOf("store");
  const holds = t => t.pc > loadAt && t.pc <= storeAt; // loaded x, not yet stored it
  const bothHold = s.threads.every(holds);
  const card = tid => {
    const th = s.threads[tid],
      hue = threadColor(C, tid);
    const blocked = raceNextOp(s, tid) === "lock" && !raceCanStep(s, tid);
    const loaded = s.log.find(e => e.tid === tid && e.op === "load");
    const w9 = /*#__PURE__*/React.createElement(VarCell, {
      key: "w9",
      C: C,
      name: "w9",
      value: th.reg,
      refEl: cellRefs[tid],
      hot: prev !== null && prev.threads[tid].reg !== th.reg,
      foot: holds(th) ? /*#__PURE__*/React.createElement("span", {
        style: {
          display: "inline-flex",
          alignItems: "center",
          gap: 4
        }
      }, /*#__PURE__*/React.createElement("span", {
        "aria-hidden": "true",
        style: {
          width: 7,
          height: 7,
          borderRadius: 4,
          background: bothHold ? C.neg : C.mid
        }
      }), "built on ", /*#__PURE__*/React.createElement("span", {
        style: {
          fontFamily: MONO
        }
      }, loaded.reg)) : " "
    });
    const w19 = /*#__PURE__*/React.createElement(VarCell, {
      key: "w19",
      C: C,
      name: MYVAL(useLock),
      value: th.myVal,
      hot: prev !== null && prev.threads[tid].myVal !== th.myVal
    });
    return /*#__PURE__*/React.createElement("div", {
      ref: cardRefs[tid],
      style: {
        borderTop: `3px solid ${hue}`,
        borderRadius: "2px 2px 6px 6px",
        padding: "8px 10px",
        display: "flex",
        flexDirection: "column",
        gap: 6,
        background: `color-mix(in srgb, ${hue} 6%, ${C.bg})`,
        minWidth: 0
      }
    }, /*#__PURE__*/React.createElement("strong", {
      style: {
        fontSize: FS.text
      }
    }, "Thread ", tid), /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        flexDirection: narrow ? "column" : "row",
        gap: 6
      }
    }, tid === 0 && !narrow ? [w19, w9] : [w9, w19]), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("button", _extends({
      type: "button",
      disabled: !raceCanStep(s, tid),
      onClick: () => setS(raceStep(s, tid))
    }, btn(undefined, !raceCanStep(s, tid))), th.done ? `Thread ${tid} is done` : blocked ? `Thread ${tid} waits for the lock` : `Step thread ${tid}`)));
  };
  const shared = /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      justifyContent: "center",
      padding: narrow ? 0 : "0 40px",
      marginBottom: narrow ? 34 : 0
    }
  }, /*#__PURE__*/React.createElement(SharedCell, {
    C: C,
    label: "x",
    value: s.x,
    refEl: xRef,
    hot: prev !== null && prev.x !== s.x,
    noteFirst: narrow,
    note: useLock ? s.lock === null ? "lock: free" : `lock: held by thread ${s.lock}` : "shared: one copy for both threads"
  }));
  const lines = last ? [[last.tid, say(last, useLock), `Thread ${last.tid}`]] : [[null, `Before time 0: \`x = ${s.x0}\`. Thread 0 will compute \`my_val = ${s.threads[0].val}\`, thread 1 \`my_val = ${s.threads[1].val}\`. Step either thread, or pick a schedule.`]];
  const lost = done && s.x !== expected;
  const note = done ? lost ? {
    tone: "neg",
    text: `\`x = ${s.x}\`, but ${[s.x0, ...s.threads.map(t => t.val)].join(" + ")} = ${expected}: one thread's update was lost.`
  } : {
    tone: "pos",
    text: `\`x = ${expected}\`: both updates landed.`
  } : doomed ? {
    tone: "neg",
    text: `Both threads loaded \`x = ${s.x0}\` before either stored it. Whichever stores last wins: one update is already lost.`
  } : null;

  // every caption this mode can show (any op by either thread, with each of the notes), so the
  // caption keeps its tallest height from step 0 and the Step buttons above it never move
  const noteTexts = [{
    tone: "neg",
    text: `\`x = ${expected - 7}\`, but ${[s.x0, ...s.threads.map(t => t.val)].join(" + ")} = ${expected}: one thread's update was lost.`
  }, {
    tone: "neg",
    text: `Both threads loaded \`x = ${s.x0}\` before either stored it. Whichever stores last wins: one update is already lost.`
  }, {
    tone: "pos",
    text: `\`x = ${expected}\`: both updates landed.`
  }];
  const sayLines = [lines[0], ...[0, 1].flatMap(tid => ops.map(op => [tid, say({
    op,
    myVal: 19,
    reg: 19,
    x: 26
  }, useLock), `Thread ${tid}`]))];
  const reserve = sayLines.flatMap(l => [null, ...noteTexts].map(n => ({
    lines: [l],
    note: n
  })));

  // the time strip reads a LaneMachine-shaped trace: [0] before time 0, then one column per step
  const trace = [{
    t: -1,
    lanes: [{
      ran: null
    }, {
      ran: null
    }]
  }, ...Array.from({
    length: ops.length * 2
  }, (_, i) => ({
    t: i,
    lanes: [0, 1].map(tid => ({
      ran: s.log[i] && s.log[i].tid === tid ? s.log[i] : null
    }))
  }))];
  const lastRan = tid => {
    for (let i = k - 1; i >= 0; i--) if (s.log[i].tid === tid) return s.log[i].op;
    return null;
  };
  const c = useLock ? counts.locked : counts.plain;
  const p = useLock ? pFail.locked : pFail.plain;
  const bad = c.total - (c.outcomes[expected] || 0);
  const footer = useLock ? `With the lock, all ${c.total} orders the lock allows end at ${expected}. Computing \`my_val\` can still interleave; the three steps inside the lock cannot, which is what makes the update atomic.` : `There are ${c.total} orders of these eight steps: ${bad} lose an update (${c.outcomes[7]} end at 7, ${c.outcomes[19]} at 19), and only the ${c.outcomes[expected]} where one thread loads after the other stores give ${expected}. ` + `A fair coin at every step loses with probability ${fraction(p)} (${(100 * p).toFixed(1)}%), not ${bad}/${c.total}, because it does not reach the ${c.total} orders equally often: each fully serial order comes up 1 time in ${2 ** ops.length}.`;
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
  }, "The race on x += my_val, one operation at a time"), /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "Step two threads through x += my_val one machine operation at a time, with or without a lock, see the moment an update is lost, and run random orders."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 8
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "lock around ", /*#__PURE__*/React.createElement("span", {
    style: {
      fontFamily: MONO
    }
  }, "x += my_val")), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(!useLock), {
    onClick: () => toggleLock(false)
  }), "off"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(useLock), {
    onClick: () => toggleLock(true)
  }), "on")), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "schedule"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, useLock), {
    disabled: useLock,
    onClick: () => setS(raceRun(raceInit(), BOOK_ORDER))
  }), "The textbook's order"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => setS(raceRun(raceInit({
      useLock
    }), [...ops.map(() => 0), ...ops.map(() => 1)]))
  }), "One after the other"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: random
  }), "Random order"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => reset()
  }), "Reset"), tally.runs > 0 ? /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      marginLeft: 4
    }
  }, tally.runs, " random ", tally.runs === 1 ? "run" : "runs", ", ", tally.lost, " lost an update") : null)), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      position: "relative",
      display: "flex",
      flexDirection: "column",
      gap: 12
    }
  }, narrow ? /*#__PURE__*/React.createElement(React.Fragment, null, shared, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gap: 10,
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))"
    }
  }, card(0), card(1))) : /*#__PURE__*/React.createElement("div", {
    style: {
      display: "grid",
      gap: 14,
      gridTemplateColumns: "1fr auto 1fr"
    }
  }, card(0), shared, card(1)), /*#__PURE__*/React.createElement("div", {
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
  }, /*#__PURE__*/React.createElement("span", null, narrow ? "the instructions" : "the instructions both threads run"), [0, 1].map(tid => /*#__PURE__*/React.createElement("span", {
    key: tid,
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      color: threadColor(C, tid)
    }
  }, "\u25B6"), "Thread ", tid))), /*#__PURE__*/React.createElement(SharedListing, {
    C: C,
    lang: "a64",
    lines: LISTING(useLock).map(l => narrow ? {
      ...l,
      t: l.t.replace(/\s+\/\/.*$/, "")
    } : l),
    marks: [0, 1].map(tid => ({
      at: lastRan(tid),
      hue: threadColor(C, tid),
      active: !!last && last.tid === tid
    }))
  })), /*#__PURE__*/React.createElement(FlowArrows, {
    C: C,
    boxRef: box,
    arrows: arrows,
    deps: [k, s, narrow, useLock],
    obstacles: cellRefs
  })), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: lines,
    note: note,
    reserve: reserve
  }), /*#__PURE__*/React.createElement(TimeStrip, {
    C: C,
    trace: trace,
    k: k,
    onPick: j => {
      if (j <= k) setS(states[j]);
    },
    names: ["Thread 0", "Thread 1"],
    label: STRIP,
    mark: (_x, j) => j - 1 === doomStep
  }), /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.55
    }
  }, renderCaption(footer)));
}