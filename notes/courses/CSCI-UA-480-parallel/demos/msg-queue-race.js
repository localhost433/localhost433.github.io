/* AUTO-GENERATED from msg-queue-race.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, Arrow, btn, labelStyle, readoutStyle, useWidth, MONO, FS, renderCaption } from "@course";
import { queueInit, queueStep, queueRun, queueCanStep, queueNextOp, queueDone, queueOutcome, queueEnumerate } from "@course/logic";

/* One enqueue racing one dequeue on thread X's message queue (note 14). Thread Y runs
   the Enqueue from note 14 into X's queue, thread X runs its receive with Dequeue
   inlined, one C statement per click. The queue is a linked list with front_p, tail_p
   and the enqueued/dequeued counters. With one message in the queue and no protection,
   some orders lose Y's message and some follow a NULL tail_p; with two messages, or with
   the per-queue lock and the queue_size == 1 rule, every order is correct. The counts
   come from queueEnumerate, pinned in _logic.test.js. In the picture front_p marks the
   head, where X dequeues, and tail_p the tail, where Y enqueues; X (thread 0, the owner)
   is drawn first. */

const Y_LINES = [{
  op: "lock",
  text: "omp_set_lock(&q_p->lock);",
  lock: true
}, {
  op: "check",
  text: "if (q_p->tail_p == NULL)"
}, {
  op: "linkEmpty",
  text: "   q_p->front_p = n_p;"
}, {
  op: null,
  text: "else"
}, {
  op: "link",
  text: "   q_p->tail_p->next_p = n_p;"
}, {
  op: "setTail",
  text: "q_p->tail_p = n_p;"
}, {
  op: "count",
  text: "q_p->enqueued++;"
}, {
  op: "unlock",
  text: "omp_unset_lock(&q_p->lock);",
  lock: true
}];
const X_LINES = [{
  op: "size",
  text: "queue_size = enqueued - dequeued;"
}, {
  op: null,
  text: "if (queue_size == 1)",
  lock: true
}, {
  op: "lock",
  text: "   omp_set_lock(&q_p->lock);",
  lock: true
}, {
  op: "take",
  text: "temp_p = q_p->front_p;"
}, {
  op: "test",
  text: "if (q_p->front_p == q_p->tail_p)"
}, {
  op: "clear",
  text: "   q_p->front_p = q_p->tail_p = NULL;"
}, {
  op: null,
  text: "else"
}, {
  op: "advance",
  text: "   q_p->front_p = temp_p->next_p;"
}, {
  op: "free",
  text: "free(temp_p); q_p->dequeued++;"
}, {
  op: null,
  text: "if (queue_size == 1)",
  lock: true
}, {
  op: "unlock",
  text: "   omp_unset_lock(&q_p->lock);",
  lock: true
}];
const LOSE = ["X", "X", "X", "Y", "Y", "Y", "X", "Y", "X"];
const NULLTAIL = ["Y", "X", "X", "X", "X", "X", "Y"];
const WHO = {
  Y: {
    tid: 1,
    name: "Thread Y",
    role: "sends to X: Enqueue"
  },
  X: {
    tid: 0,
    name: "Thread X",
    role: "owns the queue: receive"
  }
};
export default function MsgQueueRace() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [size, setSize] = React.useState(1);
  const [mode, setMode] = React.useState("none");
  const [s, setS] = React.useState(() => queueInit({
    size: 1,
    mode: "none"
  }));
  const counts = React.useMemo(() => queueEnumerate({
    size,
    mode
  }), [size, mode]);
  const restart = (sz = size, md = mode) => setS(queueInit({
    size: sz,
    mode: md
  }));
  const pickSize = k => {
    setSize(k);
    restart(k, mode);
  };
  const pickMode = m => {
    setMode(m);
    restart(size, m);
  };
  const random = () => {
    let t = queueInit({
      size,
      mode
    });
    while (!queueDone(t)) {
      const can = ["Y", "X"].filter(w => queueCanStep(t, w));
      t = queueStep(t, can[Math.floor(Math.random() * can.length)]);
    }
    setS(t);
  };
  const presetOk = size === 1 && mode === "none";
  const done = queueDone(s);
  const out = done ? queueOutcome(s) : null;

  /* ---- the queue picture ---- */
  const NW = 72,
    NH = 40,
    STEP = 112,
    X0 = 22,
    NY = 46;
  const W = X0 * 2 + 2 * STEP + NW; // room for three nodes in every state, so the figure keeps one size
  const H = NY + NH + 46;
  const nx = i => X0 + i * STEP;
  const linked = i => s.front === i || s.nodes.some(n => n.next === i);
  const pointer = (name, target, above) => {
    if (target === null) {
      return /*#__PURE__*/React.createElement(Sym, {
        x: X0,
        y: above ? 16 : H - 6,
        text: `${name} = NULL`,
        size: 12.5,
        fill: C.fg,
        mono: true
      });
    }
    const cx = nx(target) + NW / 2;
    return /*#__PURE__*/React.createElement("g", null, /*#__PURE__*/React.createElement(Sym, {
      x: cx,
      y: above ? 16 : H - 6,
      text: name,
      size: 12.5,
      fill: C.fg,
      anchor: "middle",
      mono: true
    }), /*#__PURE__*/React.createElement(Arrow, {
      C: C,
      tone: "muted",
      from: above ? [cx, 22] : [cx, H - 22],
      to: above ? [cx, NY - 3] : [cx, NY + NH + 3]
    }));
  };

  /* ---- a thread's code ---- */
  const card = who => {
    const meta = WHO[who];
    const hue = C.T[meta.tid];
    const th = s[who];
    const lines = (who === "Y" ? Y_LINES : X_LINES).filter(l => mode === "lock" || !l.lock);
    const ran = new Set(s.log.filter(e => e.who === who).map(e => e.op));
    const next = queueNextOp(s, who);
    const can = queueCanStep(s, who);
    const label = s.crash ? "Stopped by the crash" : th.done ? `${meta.name} is done` : next === "lock" && !can ? `${meta.name} waits for the lock` : `Step thread ${who}`;
    const local = who === "X" ? `queue_size: ${th.size ?? "–"} · received: ${th.got ?? "–"}` : `n_p holds ${s.nodes[s.newNode].msg}`;
    return /*#__PURE__*/React.createElement("div", {
      key: who,
      style: {
        flex: "1 1 280px",
        minWidth: 0,
        borderTop: `3px solid ${hue}`,
        borderRadius: "2px 2px 6px 6px",
        padding: "8px 10px",
        background: `color-mix(in srgb, ${hue} 6%, ${C.bg})`,
        display: "flex",
        flexDirection: "column",
        gap: 6
      }
    }, /*#__PURE__*/React.createElement("div", {
      style: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        gap: 8,
        flexWrap: "wrap"
      }
    }, /*#__PURE__*/React.createElement("strong", {
      style: {
        fontSize: FS.text
      }
    }, meta.name), /*#__PURE__*/React.createElement("span", {
      style: {
        fontSize: FS.small,
        color: C.muted
      }
    }, meta.role)), /*#__PURE__*/React.createElement("div", {
      style: {
        fontFamily: MONO,
        fontSize: FS.small,
        color: C.muted
      }
    }, local), /*#__PURE__*/React.createElement("ol", {
      style: {
        listStyle: "none",
        padding: 0,
        margin: 0,
        fontFamily: MONO,
        fontSize: narrow ? 12 : 12.5,
        lineHeight: 1.65
      }
    }, lines.map((l, i) => {
      const isNext = l.op && l.op === next && !s.crash;
      const past = l.op && ran.has(l.op);
      const ALT = {
        link: "linkEmpty",
        linkEmpty: "link",
        clear: "advance",
        advance: "clear"
      };
      const noLock = who === "X" && th.size != null && !(mode === "lock" && th.size === 1);
      const skipped = !past && (th.done || ALT[l.op] && (ran.has(ALT[l.op]) || next === ALT[l.op]) || l.lock && noLock);
      return /*#__PURE__*/React.createElement("li", {
        key: i,
        style: {
          display: "flex",
          gap: 6,
          color: l.op && !past && !skipped ? C.fg : C.muted,
          background: isNext ? `color-mix(in srgb, ${hue} 18%, transparent)` : "transparent",
          borderRadius: 3,
          padding: "0 4px"
        }
      }, /*#__PURE__*/React.createElement("span", {
        "aria-hidden": "true",
        style: {
          width: 12,
          flex: "0 0 12px",
          color: isNext ? hue : C.muted
        }
      }, past ? "✓" : isNext ? "▶" : ""), /*#__PURE__*/React.createElement("span", {
        style: {
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere"
        }
      }, l.text));
    })), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("button", _extends({
      type: "button",
      disabled: !can,
      onClick: () => setS(queueStep(s, who))
    }, btn(undefined, !can)), label)));
  };
  let verdict = null;
  if (out) {
    if (out.kind === "crash") verdict = [C.neg, "Thread Y follows `tail_p`, which X has just set to `NULL`: the program crashes with a segmentation fault."];else if (out.kind === "lost") {
      verdict = [C.neg, `X received m1, but following \`front_p\` gives ${out.have.length ? out.have.join(", ") : "nothing"} while the counters say ${out.count} message${out.count === 1 ? " is" : "s are"} waiting: ${out.missing.join(", ")} is lost.${s.wroteFreed ? " Y also wrote into the node X had freed." : ""}`];
    } else verdict = [C.pos, `X received m1, and the queue holds ${out.have.join(", ")} with \`tail_p\` on the last node.`];
  }
  const summary = mode === "none" ? size === 1 ? `With one message and no protection there are ${counts.total} orders of these statements: ${counts.ok} leave the queue right, ${counts.lost} lose Y's message and ${counts.crash} follow a NULL tail_p.` : `With two messages all ${counts.total} orders are correct even without protection: X touches only front_p and the first node, Y only tail_p and the last node.` : size === 1 ? `With the lock, the ${counts.total} orders the lock allows are all correct: X saw queue_size = 1, so it locks, and Y always locks.` : `X saw queue_size = 2, so it dequeues without the lock while Y holds it; all ${counts.total} orders are still correct.`;
  return /*#__PURE__*/React.createElement(Figure, {
    title: "An enqueue by thread Y and a dequeue by thread X on X's message queue, stepped one C statement at a time, with one or two messages already queued and with or without a per-queue lock.",
    caption: `${summary} A dashed node is Y's new node before it is linked in, or one X has freed.`,
    captionKey: `${size}${mode}`
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center",
      marginRight: 10
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "messages already queued"), [1, 2].map(k => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(size === k), {
    "aria-pressed": size === k,
    onClick: () => pickSize(k)
  }), String(k)))), /*#__PURE__*/React.createElement("span", {
    style: {
      display: "inline-flex",
      gap: 6,
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "protection"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(mode === "none"), {
    "aria-pressed": mode === "none",
    onClick: () => pickMode("none")
  }), "none"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(mode === "lock"), {
    "aria-pressed": mode === "lock",
    onClick: () => pickMode("lock")
  }), "lock per queue"))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, !presetOk), {
    disabled: !presetOk,
    onClick: () => setS(queueRun(queueInit({
      size,
      mode
    }), LOSE))
  }), "An order that loses m2"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(undefined, !presetOk), {
    disabled: !presetOk,
    onClick: () => setS(queueRun(queueInit({
      size,
      mode
    }), NULLTAIL))
  }), "An order that crashes"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: random
  }), "Random order"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(), {
    onClick: () => restart()
  }), "Reset")), /*#__PURE__*/React.createElement("div", {
    ref: box,
    style: {
      display: "flex",
      alignItems: "center",
      gap: "8px 28px",
      flexWrap: "wrap",
      justifyContent: "space-between"
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      flex: `1 1 ${Math.round(W * 0.9)}px`,
      minWidth: 0
    }
  }, /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${W} ${H}`,
    maxWidth: Math.round(W * 1.5),
    align: "left",
    ariaLabel: `X's queue: front_p ${s.front === null ? "NULL" : s.nodes[s.front].msg}, tail_p ${s.tail === null ? "NULL" : s.nodes[s.tail].msg}.`
  }, s.nodes.map((n, i) => {
    const isNew = i === s.newNode && !linked(i);
    const dashed = n.freed || isNew;
    const tid = i === s.newNode ? 1 : null;
    const sub = n.freed ? "freed" : i === s.newNode ? "n_p" : s.X.t === i ? "temp_p" : "";
    return /*#__PURE__*/React.createElement("g", {
      key: i
    }, /*#__PURE__*/React.createElement("rect", {
      x: nx(i) + 0.5,
      y: NY + 0.5,
      width: NW - 1,
      height: NH - 1,
      rx: 5,
      fill: tid != null && !n.freed ? C.T[tid] : "none",
      fillOpacity: tid != null && !n.freed ? 0.14 : 1,
      stroke: n.freed ? C.muted : tid != null ? C.T[tid] : C.border,
      strokeWidth: "1",
      strokeDasharray: dashed ? "4 3" : undefined
    }), /*#__PURE__*/React.createElement(Sym, {
      x: nx(i) + NW / 2,
      y: NY + (sub ? 17 : 25),
      text: n.msg,
      size: 14,
      fill: n.freed ? C.muted : C.fg,
      anchor: "middle",
      weight: n.freed ? 400 : 700,
      mono: true
    }), sub ? /*#__PURE__*/React.createElement(Sym, {
      x: nx(i) + NW / 2,
      y: NY + 33,
      text: sub,
      size: 12.5,
      fill: C.muted,
      anchor: "middle",
      mono: true
    }) : null, n.next !== null ? /*#__PURE__*/React.createElement(Arrow, {
      C: C,
      tone: "muted",
      from: [nx(i) + NW, NY + NH / 2],
      to: [nx(n.next) - 3, NY + NH / 2]
    }) : null);
  }), pointer("front_p", s.front, true), pointer("tail_p", s.tail, false))), /*#__PURE__*/React.createElement("div", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      display: "flex",
      flexDirection: "column",
      flex: "0 0 auto",
      minWidth: 150
    }
  }, /*#__PURE__*/React.createElement("span", null, "enqueued = ", s.enq), /*#__PURE__*/React.createElement("span", null, "dequeued = ", s.deq), mode === "lock" ? /*#__PURE__*/React.createElement("span", null, "lock: ", s.lock === null ? "free" : `held by ${s.lock}`) : null)), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      gap: 10,
      flexWrap: "wrap"
    }
  }, ["X", "Y"].map(card)), /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${verdict && verdict[0] === C.neg ? C.neg : C.border}`,
      padding: "2px 0 2px 12px",
      fontSize: FS.text,
      lineHeight: 1.5,
      minHeight: 24
    }
  }, verdict ? renderCaption(verdict[1]) : /*#__PURE__*/React.createElement("span", {
    style: {
      color: C.muted
    }
  }, "Step the two threads in any order, or use a preset order.")));
}