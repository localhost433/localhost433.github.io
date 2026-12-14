import React from "react";
import { useColors, useSteps, StepNav, TimeStrip, StepCaption, Reserve, SharedListing, btn, labelStyle, renderCaption, MONO, FS } from "@course";
import { listTaskRun } from "@course/logic";

/* Note 14's linked-list traversal with tasks, on two threads and four nodes, one
   statement per thread per step; a call to process takes four steps. The code is the
   note's, with num_threads(2) added. Thread 0 is the thread that got the single block.
   Which thread takes which task follows listTaskRun in _logic.mjs (LLVM's runtime
   order), one legal schedule. Checked with clang + libomp, two threads, four nodes:
   as written, each node is processed once (the split between the threads varies from
   run to run); without single, each node twice; with shared(p), the run almost always
   called process(NULL) four times, because the walk finished before any task began.
   A task goes into the queue of the thread that created it; a thread with nothing to do
   takes the newest task in its own queue, otherwise the oldest in the other's. The tasks
   are shown once: queued ones in their thread's card, a running one in its runner's
   card, finished ones as tags under the node they processed. */

const VARIANTS = [
  { key: "asis", label: "as written" },
  { key: "nosingle", label: "without single" },
  { key: "shared", label: "shared(p) in place of firstprivate(p)" },
];
const NODES = 4;

function listing(v) {
  const single = v !== "nosingle";
  return [
    { t: "#  pragma omp parallel num_threads(2)" },
    { t: "   {" },
    ...(single ? [{ t: "#     pragma omp single" }] : []),
    { t: "      {" },
    { t: "         node *p = head_of_list;", key: "init" },
    { t: "         while (p) {", key: "test" },
    { t: v === "shared" ? "#           pragma omp task shared(p)" : "#           pragma omp task firstprivate(p)", key: "task" },
    { t: "            process(p);", key: "process" },
    { t: "            p = p->next;", key: "next" },
    { t: "         }" },
    { t: single ? "      }  /* implicit barrier */" : "      }", key: single ? "barrier" : undefined },
    { t: single ? "   }  /* implicit barrier */" : "   }  /* implicit barrier */", key: single ? undefined : "barrier" },
  ];
}

const and = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const nodeName = (p) => (p == null ? "NULL" : `node ${p}`);
const STRIP = { init: "p=head", test: "while", task: "task", next: "next" };

export default function ListTaskPool() {
  const C = useColors();
  const [v, setV] = React.useState("asis");
  const trace = React.useMemo(() => listTaskRun({ variant: v, nodes: NODES }), [v]);
  const s = useSteps(trace.length);
  const k = Math.min(s.i, trace.length - 1);
  const choose = (x) => { setV(x); s.set(0); };
  const hue = (tid) => C.T[tid];
  const tag = (tid, key) => (
    <span key={key} aria-label={`thread ${tid}`} style={{ display: "inline-block", minWidth: 16, height: 16, lineHeight: "16px", textAlign: "center",
      borderRadius: 3, background: hue(tid), color: C.ink, fontSize: FS.meta, fontWeight: 700, fontFamily: MONO }}>{tid}</span>
  );
  const frame = (k) => {
    const snap = trace[k];
    const ranTid = (pred) => [0, 1].filter((tid) => { const r = snap.lanes[tid].ran; return r && pred(r); });

    /* ---- the list: who points where, who processed what ---- */
    const cell = (p) => {
      const idx = p == null ? 0 : p;
      const ptrs = [0, 1].filter((tid) => { const x = snap.threads[tid]; return k > 0 && x.scope && (x.walking || v === "nosingle") && x.p === p; });
      const done = snap.processed[idx];
      const isNull = p == null;
      const bad = snap.finished && (isNull ? done.length > 0 : done.length !== 1);
      const now = ranTid((r) => r.key === "process" && r.p === p);
      return (
        <div key={idx} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 3, minHeight: 18 }}>
            {ptrs.map((tid) => (
              <span key={tid} style={{ display: "inline-flex", alignItems: "center", gap: 3, fontFamily: MONO, fontSize: FS.small, fontWeight: 700 }}>
                <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: 4, background: hue(tid) }} />p</span>
            ))}
          </div>
          <div style={{ fontFamily: MONO, fontSize: FS.code, padding: "6px 10px", borderRadius: 5, whiteSpace: "nowrap",
            border: `1px ${isNull ? "dashed" : "solid"} ${now.length ? hue(now[0]) : isNull ? C.muted : C.border}`,
            background: now.length ? `color-mix(in srgb, ${hue(now[0])} 16%, ${C.bg})` : C.bg }}>{nodeName(p)}</div>
          <div style={{ display: "flex", gap: 3, alignItems: "center", minHeight: 18, minWidth: isNull ? 80 : 0, justifyContent: "center" }}>
            {done.map((tid, j) => tag(tid, j))}
            {bad ? <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 4, background: C.neg }} /> : null}
          </div>
        </div>
      );
    };
    const arrow = (key) => <span key={key} aria-hidden="true" style={{ color: C.muted, fontFamily: MONO, fontSize: FS.code, alignSelf: "center" }}>→</span>;
    const list = (
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 6, flexWrap: "wrap" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 4 }}>
            <span style={{ minHeight: 18 }} />
            <span style={{ fontFamily: MONO, fontSize: FS.small, color: C.muted, padding: "8px 0" }}>head_of_list</span>
          </div>
          {[1, 2, 3, 4, null].flatMap((p, j) => [arrow(`a${j}`), cell(p)])}
        </div>
      </div>
    );

    const queued = (id) => {
      const t = snap.tasks[id];
      return v === "shared" ? `process(p), made at ${nodeName(t.made)}` : `process(${nodeName(t.reads)})`;
    };

    /* ---- threads ---- */
    const whereText = (tid) => {
      const x = snap.threads[tid];
      if (snap.finished) return "past the barrier";
      if (x.task != null) return `running \`process(${nodeName(snap.tasks[x.task].reads)})\``;
      if (x.walking) return k === 0 ? "about to walk the list" : `walking the list, \`p\` = ${nodeName(x.p)}`;
      return v === "nosingle" ? "at the barrier at the end of the parallel region" : "at the barrier at the end of single";
    };
    const threadCard = (tid) => (
      <div key={tid} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span style={{ fontSize: FS.small }}>{renderCaption(whereText(tid))}</span>
        <span style={{ display: "flex", gap: 5, alignItems: "center", flexWrap: "wrap", fontSize: FS.small, color: C.muted }}>
          its queue:
          {snap.queues[tid].length ? snap.queues[tid].map((id) => (
            <span key={id} style={{ fontFamily: MONO, color: C.fg, border: `1px solid ${C.border}`, borderRadius: 4, padding: "1px 6px", background: C.bg }}>
              {queued(id)}</span>
          )) : <span>empty</span>}
        </span>
      </div>
    );

    /* ---- captions ---- */
    const say = (tid) => {
      const r = snap.lanes[tid].ran;
      if (!r) return null;
      switch (r.key) {
        case "init": return "sets `p = head_of_list`, node 1.";
        case "test":
          if (r.exit) return v === "nosingle" ? "finds `p` is NULL and leaves the loop; it reaches the barrier at the end of the parallel region." : "finds `p` is NULL, leaves the loop and the single block, and reaches the barrier at its end.";
          return `tests \`while (p)\`: \`p\` is ${nodeName(snap.threads[tid].p)}, not NULL.`;
        case "task": return v === "shared"
          ? `creates a task that will call \`process(p)\` on the shared \`p\`, whatever it holds when the task runs, and queues it.`
          : `creates a task that carries its own copy of \`p\`, ${nodeName(r.p)}, and queues it. The task does not run yet.`;
        case "next": return `moves \`p\` to ${nodeName(r.p)}.`;
        case "process": {
          const t = snap.tasks[r.task];
          const call = `\`process(${nodeName(r.p)})\``;
          if (!r.took) return r.finishing ? `finishes ${call}.` : `is still in ${call}.`;
          const from = t.creator === tid ? "from its own queue (the newest task there)" : `from thread ${t.creator}'s queue (the oldest task there)`;
          if (v !== "shared") return `takes the task for ${nodeName(r.p)} ${from} and starts ${call}.`;
          const gone = !snap.threads[t.creator].scope;
          if (gone) return `takes a task ${from} and reads \`p\`, but the single block has ended, so \`p\` no longer exists; the compiled program read the NULL it last held, and calls ${call}.`;
          return `takes the task made when \`p\` was ${nodeName(t.made)} ${from}. It reads the shared \`p\` now, which is ${nodeName(r.p)}, and calls ${call}.`;
        }
        case "barrier": return snap.finished ? null : k === 1 && tid === 1 && v !== "nosingle" ? "skips the single block and waits at the barrier at its end: no task exists yet." : "waits at the barrier: no task is queued.";
        default: return null;
      }
    };
    const lines = k === 0
      ? [[null, v === "nosingle" ? "Before the first step: both threads are in the parallel region, and each will run the whole block." : "Before the first step: thread 0 has the single block; thread 1 skips it and waits at the barrier at its end."]]
      : [0, 1].map((tid) => { const t = say(tid); return t ? [tid, t, `Thread ${tid}`] : null; }).filter(Boolean);
    let note = null;
    if (snap.finished) {
      const by = (p) => snap.processed[p];
      if (v === "asis") {
        const t1 = [1, 2, 3, 4].filter((p) => by(p).includes(1)), t0 = [1, 2, 3, 4].filter((p) => by(p).includes(0));
        note = { tone: "pos", text: `Each node was processed once: thread 1 took ${t1.length === 1 ? "node" : "nodes"} ${and(t1)} while thread 0 was still walking, and thread 0 took ${t0.length === 1 ? "node" : "nodes"} ${and(t0)} at the barrier. Compiled and run, the split changes from run to run; once per node does not.` };
      } else if (v === "nosingle") {
        note = { tone: "neg", text: "Each node was processed twice: both threads walked the whole list and each made its own four tasks, as the compiled program does." };
      } else {
        const skipped = [1, 2, 3, 4].filter((p) => by(p).length === 0);
        note = { tone: "neg", text: `${skipped.length ? `${cap(and(skipped.map(nodeName)))} ${skipped.length === 1 ? "was" : "were"} never processed, and ` : ""}\`process(NULL)\` was called ${by(0).length === 1 ? "once" : by(0).length + " times"}: each task used \`p\` as it was when the task started, not when it was made. The compiled program almost always called \`process(NULL)\` four times, because its walk ended before any task began.` };
      }
    }

    const marks = [0, 1].map((tid) => {
      const r = snap.lanes[tid].ran;
      let at = r ? r.key : null;
      if (k === 0) at = tid === 0 || v === "nosingle" ? "init" : "barrier";
      if (snap.finished) at = null;
      return { at, hue: hue(tid), active: !!r && !snap.finished, waiting: !!(r && r.waiting) };
    });
    return { list, cards: [0, 1].map(threadCard), lines, note, marks };
  };
  const cur = frame(k);
  const all = trace.map((_, kk) => frame(kk));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, color: C.fg }}>
      <span data-artifact-title hidden>A linked list traversed with tasks on two threads</span>
      <h2 className="sr-only">Two OpenMP threads traverse a four-node linked list, one creating a task per node and the other running tasks, as written, without single, and with shared(p).</h2>
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <span style={labelStyle(C)}>the code</span>
        {VARIANTS.map((x) => <button key={x.key} type="button" {...btn(v === x.key)} onClick={() => choose(x.key)}>{x.label}</button>)}
      </div>
      {cur.list}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {[0, 1].map((tid) => (
          <div key={tid} style={{ flex: "1 1 240px", minWidth: 0, borderTop: `3px solid ${hue(tid)}`, borderRadius: "2px 2px 6px 6px", padding: "8px 10px",
            display: "flex", flexDirection: "column", gap: 6, background: `color-mix(in srgb, ${hue(tid)} 6%, ${C.bg})` }}>
            <strong style={{ fontSize: FS.text }}>Thread {tid}</strong>
            <Reserve at={k} items={all.map((x, kk) => ({ key: kk, node: x.cards[tid] }))} />
          </div>
        ))}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: FS.small, color: C.muted }}>
          <span>where each thread is</span>
          {[0, 1].map((tid) => <span key={tid} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><span aria-hidden="true" style={{ color: hue(tid) }}>▶</span>Thread {tid}</span>)}
        </div>
        <SharedListing C={C} lines={listing(v)} marks={cur.marks} lang="cpp" />
      </div>
      <StepCaption C={C} lines={cur.lines} note={cur.note} reserve={all.map((x) => ({ lines: x.lines, note: x.note }))} />
      <StepNav s={s} labels={trace.map((x) => (x.t < 0 ? "before the first step" : `time ${x.t}`))} />
      <TimeStrip C={C} trace={trace} k={k} onPick={s.set} names={["Thread 0", "Thread 1"]}
        label={(r) => (r.key === "process" ? (r.p == null ? "NULL" : `node ${r.p}`) : STRIP[r.key] || "")} />
      <p style={{ ...labelStyle(C), margin: 0, lineHeight: 1.55 }}>
        {renderCaption("Above a node, a dot for each thread whose `p` points there; below it, a tag for each call of `process` on it. A call of `process` takes four steps here, so the walk gets ahead of the tasks.")}
      </p>
    </div>
  );
}
