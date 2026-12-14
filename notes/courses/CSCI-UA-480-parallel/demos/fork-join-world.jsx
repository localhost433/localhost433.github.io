import React from "react";
import { useColors, Figure, FigureSvg, Sym, Predict, btn, labelStyle, useWidth, threadColor, MONO, FS } from "@course";
import { FORK_JOIN_ORDERS, forkJoinRun } from "@course/logic";

/* The fork-join example (note 11): printf("Hello..."), a parallel region in which
   every thread prints "World", then printf("!"). The thread orders are recorded from
   real runs of a copy that printed "World%d" with omp_get_thread_num() (see
   FORK_JOIN_ORDERS in _logic.mjs); the untagged program printed the same text in 500
   of 500 runs with 8 threads. Positions in the region are print order, not time.
   Thread 0 runs the serial parts alone; the hatching is waiting at the implicit
   barrier until the last thread has printed, then the children end and thread 0
   prints the "!". */

const TEAMS = [2, 4, 8];

const CHOICES = [
  { text: "One: the threads can print in any order, but every one of them prints the same word.", correct: true },
  { text: "Eight: the text depends only on which thread prints its word last, just before the join." },
  { text: "40320, which is 8!: each order in which the eight threads print gives a different text." },
  { text: "More than 8!: the letters of two words printed at the same moment can be mixed together." },
];

const WHY = "Every thread prints the same five letters, and one `printf` call writes its whole word before another call on the same stream can start, so all 8! orders produce one text. The order of the threads still changes from run to run, which the figure shows by colour. The `!` is last in every run because of the join: thread 0 runs the final `printf` only after every thread has reached the barrier at the end of the region.";

function Timeline({ C, t, order, narrow, width }) {
  const VW = narrow ? Math.max(280, width) : 660;
  const LAB = narrow ? 22 : 66, R = VW - 8;
  const span = R - LAB;
  const F = LAB + span * (narrow ? 0.16 : 0.17), J = LAB + span * (narrow ? 0.88 : 0.86);
  const ROW = t === 8 ? 21 : 26, TOP = 34;
  const VH = TOP + t * ROW + 22;
  const y = (q) => TOP + q * ROW + ROW / 2;
  const slotW = (J - F - 20) / t;
  const sx = (k) => F + 10 + (k + 0.5) * slotW;
  const slot = Object.fromEntries(order.map((q, k) => [q, k]));
  const chip = (x, yy, text, q) => {
    const w = text.length * 6.8 + 10;
    return (
      <g>
        <rect x={x - w / 2} y={yy - 9} width={w} height={18} rx={4} fill={C.bg} stroke={threadColor(C, q)} strokeWidth="1" />
        <Sym x={x} y={yy + 4} text={text} size={FS.meta} fill={C.fg} anchor="middle" mono />
      </g>
    );
  };
  return (
    <FigureSvg viewBox={`0 0 ${VW} ${VH}`} maxWidth={680} align="left"
      ariaLabel={`Fork-join timeline for ${t} threads: thread 0 prints Hello... alone, forks the team, each thread prints World in the order ${order.join(", ")}, all wait at the join, and thread 0 prints ! alone.`}>
      <defs>
        {Array.from({ length: t }, (_, q) => (
          <pattern key={q} id={`fjw-wait-${q}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke={threadColor(C, q)} strokeWidth="1.5" />
          </pattern>
        ))}
      </defs>
      <Sym x={(LAB + F) / 2} y={14} text="serial" size={FS.small} fill={C.muted} anchor="middle" />
      <Sym x={(F + J) / 2} y={14} text="parallel region" size={FS.small} fill={C.muted} anchor="middle" />
      <Sym x={(J + R) / 2} y={14} text="serial" size={FS.small} fill={C.muted} anchor="middle" />
      {narrow ? <Sym x={2} y={TOP - 6} text="thread" size={FS.meta} fill={C.muted} /> : null}
      {Array.from({ length: t }, (_, q) => {
        const yy = y(q), hue = threadColor(C, q), px = sx(slot[q]);
        return (
          <g key={q}>
            <Sym x={narrow ? 8 : 4} y={yy + 4} text={narrow ? String(q) : `thread ${q}`} size={FS.small} fill={C.fg} anchor={narrow ? "middle" : "start"} />
            {q === 0 ? <line x1={LAB} x2={F} y1={yy} y2={yy} stroke={hue} strokeWidth="3" strokeLinecap="round" /> : null}
            <line x1={F} x2={px} y1={yy} y2={yy} stroke={hue} strokeWidth={q === 0 ? 3 : 2} />
            <rect x={px} y={yy - 3} width={Math.max(0, J - px)} height={6} fill={`url(#fjw-wait-${q})`} opacity="0.45" />
            {q === 0 ? <line x1={J} x2={R} y1={yy} y2={yy} stroke={hue} strokeWidth="3" strokeLinecap="round" /> : null}
            {narrow
              ? <circle cx={px} cy={yy} r={6} fill={hue} stroke={C.bg} strokeWidth="1.5" />
              : chip(px, yy, "World", q)}
          </g>
        );
      })}
      {narrow ? null : chip((LAB + F) / 2 + 4, y(0), "Hello...", 0)}
      {narrow ? null : chip((J + R) / 2, y(0), "!", 0)}
      {narrow ? <circle cx={(LAB + F) / 2 + 2} cy={y(0)} r={6} fill={C.T[0]} stroke={C.bg} strokeWidth="1.5" /> : null}
      {narrow ? <circle cx={(J + R) / 2} cy={y(0)} r={6} fill={C.T[0]} stroke={C.bg} strokeWidth="1.5" /> : null}
      {[F, J].map((x, k) => (
        <g key={k}>
          <line x1={x} x2={x} y1={TOP + 2} y2={TOP + t * ROW - 2} stroke={C.muted} strokeWidth="2" />
          <Sym x={x} y={VH - 6} text={k ? "join" : "fork"} size={FS.small} fill={C.fg} anchor="middle" />
        </g>
      ))}
    </FigureSvg>
  );
}

export default function ForkJoinWorld() {
  const C = useColors();
  const box = React.useRef(null);
  const boxW = useWidth(box);
  const narrow = boxW < 560;
  const [answered, setAnswered] = React.useState(false);
  const [t, setT] = React.useState(8);
  const [k, setK] = React.useState(0);
  const orders = FORK_JOIN_ORDERS[t];
  const order = orders[k % orders.length];
  const r = forkJoinRun(order);
  const pick = (n) => { setT(n); setK(0); };

  return (
    <Figure
      title="The fork-join example with a team of threads: one serial printf, a parallel region in which every thread prints World, the join, and a final serial printf; the thread order changes between runs and the printed text does not."
      caption={answered ? "Lines are threads; in the region the marks are in print order, not to scale, and hatching is waiting at the implicit barrier. Run again steps through orders recorded from real runs, with each thread's number added to its word." : undefined}
    >
      <span data-artifact-title hidden>Fork-join World</span>
      <Predict
        stem="A team of 8 threads runs this program. Over all possible runs, how many different texts can it print?"
        choices={CHOICES}
        why={WHY}
        onReveal={() => setAnswered(true)}
      />
      <div ref={box} style={{ display: answered ? "flex" : "none", flexDirection: "column", gap: 10 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px", alignItems: "center" }}>
          <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
            <span style={labelStyle(C)}>threads</span>
            {TEAMS.map((n) => <button key={n} type="button" {...btn(t === n)} onClick={() => pick(n)}>{String(n)}</button>)}
          </span>
          <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
            <button type="button" {...btn()} onClick={() => setK((x) => (x + 1) % orders.length)}>Run again</button>
            <span style={labelStyle(C)}>{`recorded run ${(k % orders.length) + 1} of ${orders.length}`}</span>
          </span>
        </div>
        <Timeline C={C} t={t} order={order} narrow={narrow} width={boxW} />
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: FS.small, color: C.muted }}>what the run printed, each word over the number of the thread that printed it</span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 1px", alignItems: "flex-start" }}>
            {r.pieces.map((p, i) => (
              <span key={i} style={{ display: "inline-flex", flexDirection: "column", alignItems: "center" }}>
                <span style={{ fontFamily: MONO, fontSize: FS.code, borderBottom: `3px solid ${threadColor(C, p.thread)}` }}>{p.text}</span>
                <span style={{ fontFamily: MONO, fontSize: FS.meta, color: C.muted }}>{p.thread}</span>
              </span>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: FS.text, lineHeight: 1.5, marginTop: 2 }}>
            <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 5, marginTop: 6, flex: "0 0 auto", background: C.pos }} />
            <span>Without the colours and numbers, the text is the same for every order.</span>
          </div>
        </div>
      </div>
    </Figure>
  );
}
