import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Predict } from "@course";
import { rng, bootstrap } from "@course/logic";

/* One bootstrap sample at a time (note 17).

   N training examples are drawn N times with replacement. Each square is one example and the
   number in it is how often this draw picked it; hollow squares were never picked, so they are
   out of bag for a tree grown on this sample. The tally keeps the share left out over every
   draw since the size was last changed, next to the exact expectation (1 - 1/N)^N. */

const SIZES = [10, 30, 100];
const pct = (v) => `${(100 * v).toFixed(1)}%`;

export default function BootstrapDraw() {
  const C = useClassColors();
  const [n, setN] = React.useState(30);
  const [seed, setSeed] = React.useState(1);
  const [tally, setTally] = React.useState({ draws: 0, out: 0 });
  const [answered, setAnswered] = React.useState(false);
  const r = React.useRef(rng(1));

  const sample = React.useMemo(() => {
    const counts = new Array(n).fill(0);
    for (const i of bootstrap(n, r.current)) counts[i]++;
    return counts;
  }, [n, seed]);
  const left = sample.filter((c) => c === 0).length;

  React.useEffect(() => { setTally((t) => ({ draws: t.draws + 1, out: t.out + left })); }, [sample]);

  const pickN = (v) => { if (v === n) return; setTally({ draws: 0, out: 0 }); setN(v); };
  const many = () => {
    let out = 0;
    for (let k = 0; k < 1000; k++) {
      const seen = new Uint8Array(n);
      for (const i of bootstrap(n, r.current)) seen[i] = 1;
      out += n - seen.reduce((a, b) => a + b, 0);
    }
    setTally((t) => ({ draws: t.draws + 1000, out: t.out + out }));
  };

  const cell = n > 50 ? 30 : 38;
  const row = { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px", color: C.fg }}>
      <h2 className="sr-only">A bootstrap sample drawn from N examples: how many times each example was picked, the examples left out, and the share left out over many draws.</h2>
      <Predict
        stem="A bootstrap sample draws N examples, with replacement, from a training set of N. As N grows, what share of the training set does a sample leave out?"
        choices={[
          { text: "A share that shrinks toward 0" },
          { text: "A share that settles near 37%", correct: true },
          { text: "A share that settles near 50%" },
        ]}
        why="It settles near 37%. One draw misses a given example with probability $1 - 1/N$, and the N draws are independent, so the example is never picked with probability $(1 - 1/N)^N$: $0.349$ at $N = 10$, $0.362$ at $N = 30$, $0.366$ at $N = 100$, and $1/e \approx 0.368$ in the limit."
        onReveal={() => setAnswered(true)}
      />
      <div style={row}>
        <span style={{ ...labelStyle(C), minWidth: "2em" }}>N</span>
        {SIZES.map((v) => (
          <button key={v} type="button" {...btn(n === v)} onClick={() => pickN(v)}>{v}</button>
        ))}
        <button type="button" {...btn()} onClick={() => setSeed((s) => s + 1)}>draw again</button>
        <button type="button" {...btn()} onClick={many}>draw 1,000 more</button>
      </div>
      <div role="img" aria-label={`Bootstrap sample of size ${n}: ${left} examples never picked`}
        style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: "4px", width: "100%", maxWidth: `${10 * (cell + 4)}px`, alignSelf: "center" }}>
        {sample.map((c, i) => (
          <div key={i} style={{
            aspectRatio: "1 / 1", boxSizing: "border-box", borderRadius: "4px",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: n > 50 ? "11px" : "13px",
            border: `1.5px ${c ? "solid" : "dashed"} ${c ? C.acc : C.muted}`,
            background: c ? C.acc : "transparent", color: c ? C.bg : C.muted,
            opacity: c ? Math.min(1, 0.45 + 0.2 * c) : 1,
          }}>{c || ""}</div>
        ))}
      </div>
      <div style={{ ...labelStyle(C), display: "flex", flexWrap: "wrap", gap: "4px 16px", justifyContent: "center" }}>
        <span><span style={{ color: C.acc }}>■</span> picked, with its count</span>
        <span><span style={{ color: C.muted }}>□</span> never picked: out of bag</span>
      </div>
      <div style={{ ...readoutStyle(C), margin: 0, textAlign: "center" }}>
        {answered ? (
          <>
            this sample: {left} of {n} left out ({pct(left / n)}), {n - left} distinct examples picked
            <br />
            over {tally.draws.toLocaleString("en-US")} {tally.draws === 1 ? "draw" : "draws"} at N = {n}: {pct(tally.draws ? tally.out / (tally.draws * n) : 0)} left out,
            against (1 − 1/N)^N = {pct(Math.pow(1 - 1 / n, n))}
          </>
        ) : "the tally appears once you answer above"}
      </div>
    </div>
  );
}
