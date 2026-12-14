/* AUTO-GENERATED from dnc-tasks.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, useWidth, useSteps, StepNav, StepCaption, btn, labelStyle, renderCaption, threadColor, SharedListing, MONO, FS } from "@course";
import { dncRun } from "@course/logic";

/* Note 05's parallel divide and conquer on an array of 8, as tasks on a few cores.
   A split takes one step and queues both halves without waiting (newTask); the parent
   then waits in getTaskResult and its core goes back to the pool; a piece at or below
   the cutoff is solved sequentially in `size` steps; a merge takes one step and runs on
   the core that split it (OpenMP tasks are tied). A compiled OpenMP version (sum of 8
   numbers, cutoff 2, 4 threads) made the same 7 tasks, 4 leaves and 3 merges, with each
   merge on its splitting thread. Rules: dncRun in _logic.mjs, pinned by
   _logic.note05.test.js. Step costs are units, not measured times. */

const N = 8;
// The note prints the whole parallel DnD just above the figure, so the listing keeps
// only the branch the cores run: the base-case test is one "..." line.
const LISTING = [{
  t: "DnD(A) {"
}, {
  t: "base case: return solution(A)",
  elided: true
}, {
  t: "    if (bigEnoughForSplit(A)) {"
}, {
  t: "        split A into N subproblems B[N];",
  key: "split"
}, {
  t: "        for (int i = 0; i < N; i++)"
}, {
  t: "            task[i] = newTask(DnD(B[i]));    // non-blocking"
}, {
  t: "        for (int i = 0; i < N; i++)"
}, {
  t: "            sol[i] = getTaskResult(task[i]); // blocking",
  key: "wait"
}, {
  t: "        return mergeSolution(sol);",
  key: "merge"
}, {
  t: "    }"
}, {
  t: "    else"
}, {
  t: "        return solution(A);              // sequential",
  key: "solve"
}, {
  t: "}"
}];

// [lo, hi) of every node, from the split rule (first half gets the ceiling)
function ranges(nodes) {
  const out = [];
  nodes.forEach(x => {
    if (x.parent == null) {
      out[x.id] = [0, x.size];
      return;
    }
    const sibs = nodes.filter(y => y.parent === x.parent);
    const lo = sibs[0].id === x.id ? out[x.parent][0] : out[x.parent][0] + sibs[0].size;
    out[x.id] = [lo, lo + x.size];
  });
  return out;
}
const STATE_WORD = {
  queued: "queued",
  splitting: "splitting",
  waiting: "waiting",
  solving: "solving",
  merging: "merging",
  done: "done"
};
const HUE_BG = (hue, pct) => `color-mix(in srgb, ${hue} ${pct}%, transparent)`;
const list = xs => xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`;
const coresWord = cs => cs.length === 1 ? `Core ${cs[0]}` : `Cores ${list(cs)}`;
export default function DncTasks() {
  const C = useColors();
  const wrap = React.useRef(null);
  const narrow = useWidth(wrap) < 560;
  const [cores, setCores] = React.useState(4);
  const [cutoff, setCutoff] = React.useState(2);
  const snaps = React.useMemo(() => dncRun({
    n: N,
    cutoff,
    cores
  }), [cores, cutoff]);
  const one = React.useMemo(() => dncRun({
    n: N,
    cutoff,
    cores: 1
  }).at(-1).step + 1, [cutoff]);
  const s = useSteps(snaps.length);
  const k = Math.min(s.i, snaps.length - 1);
  const snap = snaps[k];
  const all = snaps.at(-1).nodes;
  const rg = ranges(all);
  const label = id => `[${rg[id][0]},${rg[id][1]})`;
  const pick = setter => v => {
    setter(v);
    s.set(0);
  };

  // tree layout from the finished tree, so nodes keep their place as they appear
  const leaves = all.filter(x => !all.some(y => y.parent === x.id));
  const W = 660,
    levelH = 54,
    top = 2;
  const depth = Math.max(...all.map(x => x.depth));
  const bw0 = 92,
    bh = 36;
  const H = top + depth * levelH + bh + 2;
  const slot = (W - 20) / leaves.length;
  const bw = Math.min(bw0, slot - 8);
  const xs = [];
  const place = id => {
    const kids = all.filter(y => y.parent === id);
    if (!kids.length) {
      xs[id] = 10 + slot * (leaves.findIndex(l => l.id === id) + 0.5);
      return xs[id];
    }
    const cx = kids.map(c => place(c.id));
    xs[id] = (Math.min(...cx) + Math.max(...cx)) / 2;
    return xs[id];
  };
  place(0);
  const ys = d => top + d * levelH;
  const shown = snap.nodes;
  const runningOn = {};
  snap.cores.forEach((r, c) => {
    if (r) runningOn[r.id] = c;
  });

  // Running: the core's hue. Queued or waiting: dashed, no fill. Done: a plain outline
  // with muted text. One weight of line throughout; no green for "done", since core 2
  // is drawn in a green-leaning aqua.
  const view = x => {
    const c = runningOn[x.id];
    const hue = c != null ? threadColor(C, c) : null;
    const st = c != null ? x.state === "done" || x.state === "waiting" ? snap.cores[c].kind === "merge" ? "merging" : snap.cores[c].kind === "split" ? "splitting" : "solving" : x.state : x.state;
    return {
      c,
      hue,
      st,
      dashed: st === "queued" || st === "waiting"
    };
  };
  const order = [];
  const walk = id => {
    order.push(id);
    all.filter(y => y.parent === id).forEach(y => walk(y.id));
  };
  walk(0);
  const rowList = /*#__PURE__*/React.createElement("div", {
    role: "img",
    "aria-label": `Task tree at step ${snap.step}`,
    style: {
      display: "flex",
      flexDirection: "column",
      gap: 3
    }
  }, order.map(id => {
    const x = shown.find(y => y.id === id);
    const v = x ? view(x) : null;
    return /*#__PURE__*/React.createElement("div", {
      key: id,
      style: {
        marginLeft: all[id].depth * 14,
        height: 26,
        visibility: x ? "visible" : "hidden",
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "0 8px",
        borderRadius: 5,
        background: v && v.hue ? HUE_BG(v.hue, 18) : C.bg,
        border: `${v && v.hue ? 1.5 : 1}px ${v && v.dashed ? "dashed" : "solid"} ${v ? v.hue || (v.st === "waiting" ? C.muted : C.border) : C.border}`,
        fontSize: FS.small,
        whiteSpace: "nowrap",
        overflow: "hidden"
      }
    }, /*#__PURE__*/React.createElement("span", {
      style: {
        fontFamily: MONO,
        fontWeight: v && v.st === "done" ? 400 : 700,
        color: v && v.st === "done" ? C.muted : C.fg
      }
    }, label(id)), /*#__PURE__*/React.createElement("span", {
      style: {
        color: C.muted
      }
    }, v ? v.c != null ? `${STATE_WORD[v.st]}, core ${v.c}` : STATE_WORD[v.st] : ""));
  }));
  const box = x => {
    const {
      c,
      hue,
      st,
      dashed
    } = view(x);
    const cx = xs[x.id],
      y = ys(x.depth);
    return /*#__PURE__*/React.createElement("g", {
      key: x.id
    }, /*#__PURE__*/React.createElement("rect", {
      x: cx - bw / 2,
      y: y,
      width: bw,
      height: bh,
      rx: 5,
      fill: hue ? HUE_BG(hue, 18) : C.bg,
      stroke: hue || (st === "waiting" ? C.muted : C.border),
      strokeWidth: hue ? 1.5 : 1,
      strokeDasharray: dashed ? "4 3" : undefined
    }), /*#__PURE__*/React.createElement("text", {
      x: cx,
      y: y + 15,
      textAnchor: "middle",
      fontFamily: MONO,
      fontSize: FS.small,
      fontWeight: st === "done" ? 400 : 700,
      fill: st === "done" ? C.muted : C.fg
    }, label(x.id)), /*#__PURE__*/React.createElement("text", {
      x: cx,
      y: y + 29,
      textAnchor: "middle",
      fontSize: FS.small,
      fill: C.muted
    }, c != null ? bw < 84 ? `${STATE_WORD[st]}, ${c}` : `${STATE_WORD[st]}, core ${c}` : STATE_WORD[st]));
  };

  // what happened at step j, in words: one sentence per kind of work, not one per core
  const captionAt = j => {
    const sn = snaps[j],
      sh = sn.nodes;
    const lines = [];
    if (j === 0) lines.push([null, `Before step 0: one task, the whole array \`[0,${N})\`, is queued. ${cores} ${cores === 1 ? "core" : "cores"}; pieces of size ${cutoff} or less are solved sequentially.`]);else {
      const by = kind => sn.cores.map((r, c) => r && r.kind === kind ? c : null).filter(c => c != null);
      const rs = cs => list(cs.map(c => `\`${label(sn.cores[c].id)}\``));
      const sp = by("split"),
        so = by("solve"),
        me = by("merge");
      if (sp.length) lines.push([null, sp.length === 1 ? `Core ${sp[0]} splits ${rs(sp)}: both halves are queued as tasks, and the parent waits in \`getTaskResult\`, which frees core ${sp[0]}.` : `${coresWord(sp)} split ${rs(sp)}: each queues both halves and waits in \`getTaskResult\`, which frees its core.`]);
      const fin = so.filter(c => sh[sn.cores[c].id].state === "done"),
        cont = so.filter(c => !fin.includes(c));
      if (cont.length) lines.push([null, `${coresWord(cont)} ${cont.length === 1 ? "solves" : "solve"} ${rs(cont)} sequentially (${list([...new Set(cont.map(c => sh[sn.cores[c].id].size))].map(String))} steps ${cont.length === 1 ? "in all" : "each"}).`]);
      if (fin.length) lines.push([null, `${coresWord(fin)} ${fin.length === 1 ? "finishes solving" : "finish solving"} ${rs(fin)}.`]);
      if (me.length) lines.push([null, me.length === 1 ? `Core ${me[0]} merges ${rs(me)}; it is the core that split it, because a task resumes where it started.` : `${coresWord(me)} merge ${rs(me)}, each on the core that split it: a task resumes where it started.`]);
      const idle = sn.cores.filter(r => !r).length;
      if (idle && j < snaps.length - 1) lines.push([null, `${idle} ${idle === 1 ? "core is" : "cores are"} idle: nothing is queued for ${idle === 1 ? "it" : "them"}.`]);
    }
    const isLast = j === snaps.length - 1;
    const steps = snaps.at(-1).step + 1,
      work = snaps.at(-1).busy;
    const note = isLast ? {
      tone: "pos",
      text: `Done in ${steps} steps on ${cores} ${cores === 1 ? "core" : "cores"} (${one} on one core), ${work} core-steps of work. ` + (cutoff === 1 ? "Splitting all the way down makes more tasks and more merges than cutoff 2, so more work in total." : cutoff >= 4 ? "Only two halves: at most two cores ever have work, however many there are." : "Every merge waits for both halves, at every level: that join is the sequential part that remains.")
    } : null;
    return {
      lines,
      note
    };
  };
  const cap = captionAt(k);
  const reserveCaps = snaps.map((_, j) => captionAt(j));

  // The time strip, drawn like the kit's TimeStrip (only what has happened is filled
  // in) but with wider columns, since a label names a range ("split 0-8").
  const nameW = 64,
    colMin = 62;
  const cols = snaps.slice(1);
  const stripBox = React.useRef(null);
  React.useEffect(() => {
    const el = stripBox.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const col = el.querySelector(`[data-tick="${k}"]`);
    if (!col) {
      el.scrollLeft = 0;
      return;
    }
    const left = col.offsetLeft - nameW - 8,
      right = col.offsetLeft + col.offsetWidth;
    if (left < el.scrollLeft) el.scrollLeft = Math.max(0, left);else if (right > el.scrollLeft + el.clientWidth) el.scrollLeft = right - el.clientWidth + 8;
  }, [k, snaps]);
  const strip = /*#__PURE__*/React.createElement("div", {
    ref: stripBox,
    style: {
      overflowX: "auto",
      position: "relative"
    }
  }, /*#__PURE__*/React.createElement("div", {
    role: "group",
    "aria-label": "Time strip: what each core ran at each step; click a step to jump there",
    style: {
      display: "grid",
      gridTemplateColumns: `${nameW}px repeat(${cols.length}, minmax(${colMin}px, 1fr))`,
      columnGap: 2,
      rowGap: 3,
      minWidth: nameW + cols.length * (colMin + 2)
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      position: "sticky",
      left: 0,
      background: C.bg,
      zIndex: 1
    }
  }), cols.map((x, j) => /*#__PURE__*/React.createElement("button", {
    key: j,
    type: "button",
    "data-tick": j + 1,
    onClick: () => s.set(j + 1),
    "aria-label": `step ${x.step}`,
    style: {
      all: "unset",
      cursor: "pointer",
      textAlign: "center",
      fontFamily: MONO,
      fontSize: FS.meta,
      lineHeight: "16px",
      color: j + 1 === k ? C.fg : C.muted,
      fontWeight: j + 1 === k ? 700 : 400,
      opacity: j + 1 <= k ? 1 : 0.5
    }
  }, x.step)), Array.from({
    length: cores
  }, (_, c) => /*#__PURE__*/React.createElement(React.Fragment, {
    key: c
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: FS.small,
      display: "flex",
      alignItems: "center",
      gap: 5,
      whiteSpace: "nowrap",
      position: "sticky",
      left: 0,
      background: C.bg,
      zIndex: 1
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      width: 8,
      height: 8,
      borderRadius: 4,
      background: threadColor(C, c)
    }
  }), "core ", c), cols.map((x, j) => {
    const r = x.cores[c],
      seen = j + 1 <= k,
      now = j + 1 === k,
      hue = threadColor(C, c);
    return /*#__PURE__*/React.createElement("button", {
      key: j,
      type: "button",
      onClick: () => s.set(j + 1),
      tabIndex: -1,
      "aria-hidden": "true",
      style: {
        all: "unset",
        cursor: "pointer",
        textAlign: "center",
        fontFamily: MONO,
        fontSize: FS.meta,
        height: 20,
        lineHeight: "20px",
        borderRadius: 3,
        whiteSpace: "nowrap",
        overflow: "hidden",
        color: now ? C.fg : C.muted,
        background: r && seen ? HUE_BG(hue, now ? 30 : 14) : "transparent",
        boxShadow: now && r ? `inset 0 0 0 1px ${hue}` : !seen ? `inset 0 -1px 0 ${C.border}` : "none"
      }
    }, r && seen ? `${r.kind} ${rg[r.id][0]}-${rg[r.id][1]}` : "");
  })))));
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
  }, "Divide and conquer as tasks"), /*#__PURE__*/React.createElement("h2", {
    className: "sr-only"
  }, "An array of 8 split into tasks while pieces are bigger than a cutoff, run on 1, 2 or 4 cores: splits queue both halves without waiting, a parent waits for its children and frees its core, and each merge runs on the core that split it."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      alignItems: "center",
      gap: 8,
      flexWrap: "wrap"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "cores"), [1, 2, 4].map(v => /*#__PURE__*/React.createElement("button", _extends({
    key: v,
    type: "button"
  }, btn(cores === v), {
    onClick: () => pick(setCores)(v)
  }), v)), /*#__PURE__*/React.createElement("span", {
    style: {
      width: 8
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "split while size >"), [1, 2, 4].map(v => /*#__PURE__*/React.createElement("button", _extends({
    key: v,
    type: "button"
  }, btn(cutoff === v), {
    onClick: () => pick(setCutoff)(v)
  }), v))), narrow ? rowList : /*#__PURE__*/React.createElement("svg", {
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-label": `Task tree at step ${snap.step}`,
    style: {
      width: "100%",
      maxWidth: W,
      height: "auto",
      display: "block",
      margin: "0 auto",
      fontFamily: "var(--font-prose)"
    }
  }, shown.filter(x => x.parent != null).map(x => /*#__PURE__*/React.createElement("line", {
    key: "e" + x.id,
    x1: xs[x.parent],
    y1: ys(shown[x.parent].depth) + bh,
    x2: xs[x.id],
    y2: ys(x.depth),
    stroke: C.border,
    strokeWidth: "1.2"
  })), shown.map(box)), /*#__PURE__*/React.createElement("div", {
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
  }, /*#__PURE__*/React.createElement("span", null, narrow ? "the code" : "the code each task runs"), Array.from({
    length: cores
  }, (_, c) => /*#__PURE__*/React.createElement("span", {
    key: c,
    style: {
      display: "inline-flex",
      alignItems: "center",
      gap: 4
    }
  }, /*#__PURE__*/React.createElement("span", {
    "aria-hidden": "true",
    style: {
      color: threadColor(C, c)
    }
  }, "\u25B6"), "core ", c))), /*#__PURE__*/React.createElement(SharedListing, {
    C: C,
    lines: narrow ? LISTING.map(l => ({
      ...l,
      t: l.t.replace(/\s+\/\/.*$/, "").replace(/^ +/, m => " ".repeat(m.length / 2))
    })) : LISTING,
    lang: "cpp",
    marks: Array.from({
      length: cores
    }, (_, c) => ({
      at: k > 0 && snap.cores[c] ? snap.cores[c].kind : null,
      hue: threadColor(C, c),
      active: true
    }))
  })), /*#__PURE__*/React.createElement(StepCaption, {
    C: C,
    lines: cap.lines,
    note: cap.note,
    reserve: reserveCaps
  }), /*#__PURE__*/React.createElement(StepNav, {
    s: s,
    labels: snaps.map(x => x.step < 0 ? "before step 0" : `step ${x.step}`)
  }), strip, /*#__PURE__*/React.createElement("p", {
    style: {
      ...labelStyle(C),
      margin: 0,
      lineHeight: 1.55
    }
  }, renderCaption("A step is one unit of work: a split or a merge takes one, solving a piece takes one per element. A waiting task holds no core, so its core can take other queued work.")));
}