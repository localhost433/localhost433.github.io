/* AUTO-GENERATED from ring-deadlock.jsx by `npm run build:artifacts`. Do not edit. */
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, readoutStyle, Predict, useWidth, MONO, FS, renderCaption, threadColor } from "@course";

/* A ring pass under MPI's send rules (note 10). Every process sends to rank + 1 (mod p) and receives from rank - 1.
   ringRun plays the programs in lock-step rounds. Rules, in the order they are applied:
     - MPI_Send below the buffering cutoff copies into a buffer and completes at once;
     - a receive completes when a message for it is in an MPI buffer (including one
       buffered earlier in the same round), or when its source is blocked in a send
       aimed at it (rendezvous);
     - MPI_Send above the cutoff, and MPI_Ssend at any size, complete only by rendezvous;
     - MPI_Sendrecv posts its send and its receive together, so both can match.
   A round in which nothing completes while some process is unfinished is a deadlock.
   Verified under node: MPI_Send above the cutoff deadlocks at p = 4 and 5; below it
   needs 2 rounds; MPI_Ssend deadlocks at any size; even/odd ordering needs 2 rounds at
   p = 4 and 3 rounds at p = 5; MPI_Sendrecv needs 1 round at both. */

// LOGIC-START
function ringOps(variant, rank) {
  if (variant === "sendrecv") return [{
    t: "sr"
  }];
  if (variant === "evenodd") return rank % 2 === 0 ? [{
    t: "send"
  }, {
    t: "recv"
  }] : [{
    t: "recv"
  }, {
    t: "send"
  }];
  return [{
    t: "send"
  }, {
    t: "recv"
  }];
}
function ringRun(variant, big, p) {
  const sync = variant === "ssend" || big; // sends complete only by rendezvous
  const dest = r => (r + 1) % p,
    src = r => (r + p - 1) % p;
  const progs = Array.from({
    length: p
  }, (_, r) => ringOps(variant, r));
  const st = Array.from({
    length: p
  }, () => ({
    pc: 0,
    sent: false,
    got: false
  }));
  const buf = Array(p).fill(0); // buf[r]: buffered messages waiting for rank r
  const rounds = [];
  for (let guard = 0; guard < 20; guard++) {
    const live = st.map((x, r) => x.pc < progs[r].length ? progs[r][x.pc] : null);
    if (live.every(o => o === null)) return {
      rounds,
      deadlock: false
    };
    const wantsSend = r => live[r] && (live[r].t === "send" || live[r].t === "sr") && !st[r].sent;
    const wantsRecv = r => live[r] && (live[r].t === "recv" || live[r].t === "sr") && !st[r].got;
    const nxt = st.map(x => ({
      ...x
    }));
    const nbuf = [...buf];
    for (let r = 0; r < p; r++) {
      if (wantsSend(r) && live[r].t === "send" && !sync) {
        nxt[r].sent = true;
        nbuf[dest(r)]++;
      }
    }
    for (let r = 0; r < p; r++) if (wantsRecv(r) && nbuf[r] > 0) {
      nxt[r].got = true;
      nbuf[r]--;
    }
    for (let r = 0; r < p; r++) {
      if (!wantsSend(r) || nxt[r].sent) continue;
      const d = dest(r);
      if (wantsRecv(d) && !nxt[d].got) {
        nxt[r].sent = true;
        nxt[d].got = true;
      }
    }
    const cells = [];
    let progressed = false;
    for (let r = 0; r < p; r++) {
      const o = live[r];
      if (!o) {
        cells.push(null);
        continue;
      }
      const need = o.t === "send" ? nxt[r].sent : o.t === "recv" ? nxt[r].got : nxt[r].sent && nxt[r].got;
      if (need) {
        cells.push({
          op: o.t,
          state: "done"
        });
        progressed = true;
        nxt[r] = {
          pc: st[r].pc + 1,
          sent: false,
          got: false
        };
      } else cells.push({
        op: o.t,
        state: "blocked"
      });
    }
    rounds.push(cells);
    for (let r = 0; r < p; r++) {
      st[r] = nxt[r];
      buf[r] = nbuf[r];
    }
    if (!progressed) return {
      rounds,
      deadlock: true
    };
  }
  return {
    rounds,
    deadlock: true
  };
}
// LOGIC-END

const VARIANTS = {
  send: {
    label: "MPI_Send, then MPI_Recv"
  },
  ssend: {
    label: "MPI_Ssend, then MPI_Recv"
  },
  evenodd: {
    label: "Even ranks send first, odd ranks receive first"
  },
  sendrecv: {
    label: "MPI_Sendrecv"
  }
};
const CODE = {
  send: ["MPI_Send(msg, size, MPI_INT, (rank+1) % p, 0, comm);", "MPI_Recv(new_msg, size, MPI_INT, (rank+p-1) % p, 0, comm, MPI_STATUS_IGNORE);"],
  ssend: ["MPI_Ssend(msg, size, MPI_INT, (rank+1) % p, 0, comm);", "MPI_Recv(new_msg, size, MPI_INT, (rank+p-1) % p, 0, comm, MPI_STATUS_IGNORE);"],
  evenodd: ["if (rank % 2 == 0) { MPI_Send(...); MPI_Recv(...); }", "else                { MPI_Recv(...); MPI_Send(...); }"],
  sendrecv: ["MPI_Sendrecv(msg, size, MPI_INT, (rank+1) % p, 0,", "             new_msg, size, MPI_INT, (rank+p-1) % p, 0, comm, MPI_STATUS_IGNORE);"]
};
const CALL = {
  send: "Send",
  recv: "Recv",
  sr: "Sendrecv"
};
export default function RingDeadlock() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [shown, setShown] = React.useState(false);
  const [variant, setVariant] = React.useState("send");
  const [big, setBig] = React.useState(true);
  const [p, setP] = React.useState(4);
  const run = React.useMemo(() => ringRun(variant, big, p), [variant, big, p]);
  const R = run.rounds.length;
  const LABEL = narrow ? 46 : 62,
    CELL = narrow ? 88 : 112,
    ROW = 36,
    TOP = 26;
  const W = LABEL + R * CELL + 8,
    H = TOP + p * ROW + 2;
  const blockedNow = run.deadlock ? run.rounds[R - 1].filter(c => c && c.state === "blocked").length : 0;
  const outcome = run.deadlock ? `Deadlock: ${blockedNow} of ${p} processes are blocked in a call that can never complete${R > 1 ? `, after ${R - 1} round${R === 2 ? "" : "s"} in which the others finished` : ""}.` : `Every process finishes in ${R} round${R === 1 ? "" : "s"}.`;
  const sizeWord = big ? "above the cutoff" : "below the cutoff";
  const stem = "Four processes in a ring each call MPI_Send to rank + 1 (rank 3 sends to rank 0) and then MPI_Recv from rank - 1, with a message larger than the implementation's buffering cutoff. What happens?";
  const choices = [{
    text: "Every message is delivered, since each process reaches its MPI_Recv as soon as its own MPI_Send returns."
  }, {
    text: "The program hangs, since each process waits inside MPI_Send for a receive that nobody has started.",
    correct: true
  }, {
    text: "Only process 0 hangs, since its MPI_Recv names rank 3, the one rank whose send wraps around the ring."
  }, {
    text: "The program is rejected with an error, since MPI refuses a message that does not fit in its buffer."
  }];
  const why = "MPI_Send may only return once the message is buffered or the matching receive has started. Above the cutoff nothing is buffered, so each process waits inside MPI_Send for a receive that its neighbour can only reach after its own send returns. All four wait on one another in a cycle, and the cycle never breaks.";
  return /*#__PURE__*/React.createElement(Figure, {
    title: "A four-process ring pass with MPI_Send and then MPI_Recv, first asked as a prediction and then replayed for each way of writing the exchange.",
    caption: shown ? "Columns are rounds in which every runnable process makes one step: a filled cell is a call that completed, a hatched one a call still waiting, and a hatched last column means no process can move. Below its cutoff `MPI_Send` copies the message into a buffer and returns, which is why the unsafe program often runs on small inputs." : undefined
  }, /*#__PURE__*/React.createElement("span", {
    "data-artifact-title": true,
    hidden: true
  }, "Ring pass and deadlock"), /*#__PURE__*/React.createElement("div", {
    ref: box
  }, /*#__PURE__*/React.createElement(Predict, {
    stem: stem,
    choices: choices,
    why: why,
    onReveal: () => setShown(true)
  })), shown ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "exchange"), Object.entries(VARIANTS).map(([k, v]) => /*#__PURE__*/React.createElement("button", _extends({
    key: k,
    type: "button"
  }, btn(variant === k), {
    "aria-pressed": variant === k,
    onClick: () => setVariant(k)
  }), narrow && k === "evenodd" ? "Even ranks send first" : v.label))), /*#__PURE__*/React.createElement("div", {
    style: {
      display: "flex",
      flexWrap: "wrap",
      gap: "6px",
      alignItems: "center"
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: labelStyle(C)
  }, "message size"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(big), {
    "aria-pressed": big,
    onClick: () => setBig(true)
  }), "above the cutoff"), /*#__PURE__*/React.createElement("button", _extends({
    type: "button"
  }, btn(!big), {
    "aria-pressed": !big,
    onClick: () => setBig(false)
  }), "below the cutoff"), /*#__PURE__*/React.createElement("span", {
    style: {
      ...labelStyle(C),
      marginLeft: 8
    }
  }, "processes"), [4, 5].map(n => /*#__PURE__*/React.createElement("button", _extends({
    key: n,
    type: "button"
  }, btn(p === n), {
    "aria-pressed": p === n,
    onClick: () => setP(n)
  }), n))), /*#__PURE__*/React.createElement("pre", {
    style: {
      ...readoutStyle(C),
      margin: 0,
      fontFamily: MONO,
      fontSize: FS.small,
      overflowX: "auto",
      whiteSpace: "pre"
    }
  }, CODE[variant].join("\n")), /*#__PURE__*/React.createElement(FigureSvg, {
    viewBox: `0 0 ${Math.max(W, 340)} ${H}`,
    maxWidth: Math.max(W, 340) + 40,
    align: "left",
    ariaLabel: `${VARIANTS[variant].label}, ${p} processes, message ${sizeWord}. ${outcome}`
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("pattern", {
    id: "rd-stuck",
    width: "6",
    height: "6",
    patternUnits: "userSpaceOnUse",
    patternTransform: "rotate(45)"
  }, /*#__PURE__*/React.createElement("rect", {
    width: "6",
    height: "6",
    fill: C.bg
  }), /*#__PURE__*/React.createElement("line", {
    x1: "0",
    y1: "0",
    x2: "0",
    y2: "6",
    stroke: C.neg,
    strokeWidth: "1.2",
    strokeOpacity: "0.55"
  }))), run.rounds.map((_, k) => /*#__PURE__*/React.createElement(Sym, {
    key: k,
    x: LABEL + k * CELL + CELL / 2,
    y: 14,
    text: `round ${k + 1}`,
    size: FS.small,
    fill: C.muted,
    anchor: "middle"
  })), Array.from({
    length: p
  }, (_, r) => /*#__PURE__*/React.createElement("g", {
    key: r
  }, /*#__PURE__*/React.createElement(Sym, {
    x: 4,
    y: TOP + r * ROW + 20,
    text: `rank ${r}`,
    size: FS.small,
    fill: C.fg
  }), run.rounds.map((cells, k) => {
    const c = cells[r];
    if (!c) return null;
    const x = LABEL + k * CELL + 3,
      y = TOP + r * ROW + 3,
      w = CELL - 6,
      h = ROW - 6;
    const label = c.op === "send" ? `${CALL.send} to ${(r + 1) % p}` : c.op === "recv" ? `${CALL.recv} from ${(r + p - 1) % p}` : "Sendrecv";
    return /*#__PURE__*/React.createElement("g", {
      key: k
    }, c.state === "done" ? /*#__PURE__*/React.createElement("rect", {
      x: x,
      y: y,
      width: w,
      height: h,
      rx: 4,
      fill: threadColor(C, r),
      opacity: 0.88
    }) : /*#__PURE__*/React.createElement("rect", {
      x: x + 0.5,
      y: y + 0.5,
      width: w - 1,
      height: h - 1,
      rx: 4,
      fill: "url(#rd-stuck)",
      stroke: C.neg,
      strokeWidth: "1"
    }), /*#__PURE__*/React.createElement(Sym, {
      x: x + w / 2,
      y: y + h / 2 + 4,
      text: label,
      size: FS.small,
      fill: c.state === "done" ? C.ink : C.fg,
      anchor: "middle",
      mono: true
    }));
  })))), /*#__PURE__*/React.createElement("div", {
    style: {
      borderLeft: `3px solid ${run.deadlock ? C.neg : C.border}`,
      padding: "2px 0 2px 12px",
      fontSize: FS.text,
      lineHeight: 1.5
    }
  }, renderCaption(outcome))) : null);
}