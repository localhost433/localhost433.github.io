import React from "react";
import { useColors, Figure, FigureSvg, Sym, btn, labelStyle, readoutStyle, useWidth, threadColor, MONO } from "@course";
import { mixhelloRun } from "@course/logic";

/* Hybrid MPI + OpenMP (note 15). Nodes hold MPI processes (ranks, placed in blocks:
   ranks 0..k-1 on node0), each process forks a team of OpenMP threads for every
   parallel region, and between regions only the master thread (thread 0) of each
   process makes MPI calls. Below, one run of mixhello.c: one line per thread per
   process, in an order no one promises; mixhelloRun in _logic.mjs shuffles with a seed.
   Inside a region the process forks a team of threads (the short bars) and joins them
   at the end; the thick line is the master thread, which runs the serial parts. */

const NODES = [1, 2], PER = [1, 2], THREADS = [2, 4];

export default function HybridHello() {
  const C = useColors();
  const box = React.useRef(null);
  const narrow = useWidth(box) < 560;
  const [nodes, setNodes] = React.useState(2);
  const [per, setPer] = React.useState(1);
  const [t, setT] = React.useState(4);
  const [seed, setSeed] = React.useState(1);
  const r = React.useMemo(() => mixhelloRun({ nodes, ranksPerNode: per, threads: t, seed }), [nodes, per, t, seed]);

  const VW = narrow ? 312 : 660;
  const LEFT = narrow ? 14 : 92, RIGHT = VW - 12;
  const span = RIGHT - LEFT;
  const F1 = LEFT + span * 0.1, J1 = LEFT + span * 0.38, F2 = LEFT + span * 0.62, J2 = LEFT + span * 0.9;
  const DY = 11, LABEL = narrow ? 16 : 0;
  const laneH = LABEL + (t - 1) * DY + 26;
  const NODEPAD = 22, TOP = 30;
  const laneTop = (rank) => {
    const node = Math.floor(rank / per), within = rank % per;
    return TOP + node * (per * laneH + NODEPAD + 8) + NODEPAD + within * laneH;
  };
  const masterY = (rank) => laneTop(rank) + LABEL + 8;
  const VH = TOP + nodes * (per * laneH + NODEPAD + 8) + 4;

  const region = (rank, a, b, label) => {
    const y0 = masterY(rank);
    return (
      <g>
        {Array.from({ length: t }, (_, k) => (
          <line key={k} x1={a + 5} y1={y0 + k * DY} x2={b - 5} y2={y0 + k * DY} stroke={threadColor(C, k)} strokeWidth={k ? 2.2 : 4} strokeLinecap="round" />
        ))}
        <rect x={a - 1.5} y={y0 - 5} width={3} height={(t - 1) * DY + 10} rx={1.5} fill={C.muted} />
        <rect x={b - 1.5} y={y0 - 5} width={3} height={(t - 1) * DY + 10} rx={1.5} fill={C.muted} />
        {label ? <Sym x={(a + b) / 2} y={TOP - 12} text={label} size={11} fill={C.muted} anchor="middle" /> : null}
      </g>
    );
  };

  return (
    <Figure
      title="A hybrid MPI and OpenMP program: MPI processes placed on nodes, each forking a team of OpenMP threads for its parallel regions, with only the master threads communicating, and one run of mixhello.c."
      caption="Each band is a node and each lane an MPI process; the thick line is the master thread (thread 0), the only one that makes MPI calls (the dashed arrows). Every thread prints one line, and neither MPI nor OpenMP fixes their order, so Run again gives another legal one."
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", alignItems: "center" }}>
        <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
          <span style={labelStyle(C)}>nodes</span>
          {NODES.map((k) => <button key={k} type="button" {...btn(nodes === k)} onClick={() => setNodes(k)}>{String(k)}</button>)}
        </span>
        <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
          <span style={labelStyle(C)}>processes per node</span>
          {PER.map((k) => <button key={k} type="button" {...btn(per === k)} onClick={() => setPer(k)}>{String(k)}</button>)}
        </span>
        <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
          <span style={labelStyle(C)}>threads per process</span>
          {THREADS.map((k) => <button key={k} type="button" {...btn(t === k)} onClick={() => setT(k)}>{String(k)}</button>)}
        </span>
      </div>
      <div ref={box}>
        <FigureSvg viewBox={`0 0 ${VW} ${VH}`} maxWidth={narrow ? 340 : 680} align="left"
          ariaLabel={`${nodes} node${nodes > 1 ? "s" : ""}, ${r.size} MPI process${r.size > 1 ? "es" : ""}, ${t} OpenMP threads each; only thread 0 of each process communicates.`}>
          {Array.from({ length: nodes }, (_, nd) => {
            const y = TOP + nd * (per * laneH + NODEPAD + 8);
            return (
              <g key={nd}>
                <rect x={2} y={y} width={VW - 4} height={per * laneH + NODEPAD} rx={6} fill={C.fg} opacity={0.04} />
                <Sym x={8} y={y + 15} text={`node${nd}`} size={11.5} fill={C.muted} mono />
              </g>
            );
          })}
          {r.ranks.map((R) => {
            const y0 = masterY(R.rank);
            return (
              <g key={R.rank}>
                <Sym x={narrow ? LEFT : 8} y={narrow ? y0 - 10 : y0 + 4} text={`rank ${R.rank}`} size={12} fill={C.fg} weight={600} />
                <line x1={LEFT} y1={y0} x2={F1} y2={y0} stroke={C.T[0]} strokeWidth="4" />
                <line x1={J1} y1={y0} x2={F2} y2={y0} stroke={C.T[0]} strokeWidth="4" />
                <line x1={J2} y1={y0} x2={RIGHT} y2={y0} stroke={C.T[0]} strokeWidth="4" />
                {region(R.rank, F1, J1, R.rank === 0 ? (narrow ? "parallel" : "parallel region") : null)}
                {region(R.rank, F2, J2, R.rank === 0 ? (narrow ? "parallel" : "parallel region") : null)}
              </g>
            );
          })}
          <Sym x={(J1 + F2) / 2} y={TOP - 12} text={narrow ? "MPI" : "MPI, master only"} size={11} fill={C.muted} anchor="middle" />
          {r.size > 1 ? r.ranks.slice(1).map((R) => {
            const xa = (J1 + F2) / 2 + (R.rank % 2 ? -6 : 6);
            const ya = masterY(R.rank - 1) + 4, yb = masterY(R.rank) - 4;
            return (
              <g key={"m" + R.rank}>
                <line x1={xa} y1={ya + 4} x2={xa} y2={yb - 4} stroke={C.muted} strokeWidth="1.3" strokeDasharray="4 3" />
                <path d={`M${xa - 4},${ya + 6} L${xa},${ya} L${xa + 4},${ya + 6}`} fill="none" stroke={C.muted} strokeWidth="1.3" />
                <path d={`M${xa - 4},${yb - 6} L${xa},${yb} L${xa + 4},${yb - 6}`} fill="none" stroke={C.muted} strokeWidth="1.3" />
              </g>
            );
          }) : null}
        </FigureSvg>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 12px", alignItems: "center" }}>
        <code style={{ fontFamily: MONO, fontSize: 13 }}>{`$ export OMP_NUM_THREADS=${t}; ${r.command}`}</code>
        <button type="button" {...btn()} onClick={() => setSeed((s) => s + 1)} style={{ marginLeft: "auto" }}>Run again</button>
      </div>
      <div style={{ ...readoutStyle(C), margin: 0, lineHeight: 1.45, overflowX: "auto" }}>
        {r.lines.map((L, k) => (
          <div key={k} style={{ display: "flex", alignItems: "baseline", gap: 6, whiteSpace: narrow ? "normal" : "nowrap", fontSize: 12 }}>
            <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 4, background: threadColor(C, L.thread), flex: "0 0 auto" }} />
            <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{r.text(L)}</span>
          </div>
        ))}
      </div>
    </Figure>
  );
}
