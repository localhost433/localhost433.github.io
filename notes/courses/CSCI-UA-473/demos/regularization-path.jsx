import React from "react";
import { useClassColors, btn, readoutStyle, labelStyle, Plot, Predict } from "@course";
import { rng, regressionSample, regPath, logSpace, argmin } from "@course/logic";

/* Coefficient paths under ridge and lasso (note 05, after the closing slide of FML05).

   The ridge-vs-lasso figure shows WHY the lasso zeroes a coefficient - the corner - in
   two parameters. This one shows WHAT that does to a real coefficient vector as lambda
   grows: six slopes on sixty rows, the same data for both penalties, one lambda slider.
   Ridge shrinks every coefficient toward zero and never reaches it; the lasso reaches
   it, one coefficient at a time, in an order that tracks how much each feature earns.

   Two of the six features are deliberately correlated (rho = 0.9) with the signal in
   only one of them. Ridge shares the weight between the pair as lambda grows; the
   lasso hands it to one and drops the other. Neither is "right" - the data cannot tell
   the pair apart - but they fail differently, and the difference is the thing to see. */

const PW = 300, PH = 190, BH = 150;
const LO = -1, HI = 3, NL = 61;
const LAMS = logSpace(LO, HI, NL);
const NAMES = ["x₁", "x₂", "x₃", "x₄", "x₅", "x₆"];

class PathPlot extends Plot {
  constructor(canvas, colors, yr) {
    super(canvas, { width: PW, height: PH, pad: 30, padTop: 14, padRight: 12,
      xDomain: [LO, HI], yDomain: [-yr, yr], colors });
  }

  render({ path, trueW, li, colorOf }) {
    const C = this.C;
    this.grid({ yTicks: 4 }).axes({ atY: 0 });
    // a light line at each true value, so "shrinks toward zero" can be read as
    // "shrinks past the truth" where that is what happens
    trueW.forEach((v) => v !== 0 && this.polyline([[LO, v], [HI, v]], { color: C.border, width: 1 }));
    trueW.forEach((_, j) => {
      const pts = path.map((w, i) => [LO + ((HI - LO) * i) / (NL - 1), w[j]]);
      this.polyline(pts, { color: colorOf(j), width: trueW[j] === 0 ? 1.5 : 2.25,
        dash: j === 1 ? [4, 3] : null });
    });
    this.vline(LO + ((HI - LO) * li) / (NL - 1), { color: C.fg, width: 1.25, dash: [3, 3] });
    for (let e = LO; e <= HI; e++) {
      this.label(e === 0 ? "1" : e === 1 ? "10" : e === 2 ? "100" : e === 3 ? "1000" : "0.1",
        this.x(e), this.bottom + 14, { align: "center" });
    }
    this.label("λ", (this.left + this.right) / 2, this.bottom + 27, { align: "center" });
    this.label("w", this.left - 6, this.top + 6, { align: "right" });
    return this;
  }
}

class BarPlot extends Plot {
  constructor(canvas, colors, yr) {
    super(canvas, { width: PW, height: BH, pad: 30, padTop: 12, padRight: 12,
      xDomain: [0, 6], yDomain: [-yr, yr], colors });
  }

  render({ w, ols, colorOf }) {
    const C = this.C, g = this.g;
    this.grid({ yTicks: 4 }).axes({ atY: 0, y: false });
    w.forEach((v, j) => {
      const x0 = this.x(j + 0.2), x1 = this.x(j + 0.8);
      // the unregularized value as an outline, the current one filled
      g.strokeStyle = C.muted; g.lineWidth = 1; g.globalAlpha = 0.6;
      g.strokeRect(x0, Math.min(this.y(0), this.y(ols[j])), x1 - x0, Math.abs(this.y(ols[j]) - this.y(0)));
      g.globalAlpha = 1;
      g.fillStyle = colorOf(j); g.globalAlpha = 0.85;
      g.fillRect(x0, Math.min(this.y(0), this.y(v)), x1 - x0, Math.abs(this.y(v) - this.y(0)));
      g.globalAlpha = 1;
      if (Math.abs(v) < 1e-9) {
        this.label("0", this.x(j + 0.5), this.y(0) - 5, { align: "center", color: C.fg, size: 11 });
      }
      this.label(NAMES[j], this.x(j + 0.5), this.bottom + 14, { align: "center" });
    });
    return this;
  }
}

function Panel({ title, path, ols, trueW, li, yr, C, colorOf, locked }) {
  const pathRef = React.useRef(null), barRef = React.useRef(null);
  const w = path[li];
  // until the guess is in, each path is drawn only as far as the cursor, so the
  // curves do not give the answer away
  const shownPath = locked ? path.slice(0, li + 1) : path;
  React.useEffect(() => {
    if (barRef.current) new BarPlot(barRef.current, C, yr).render({ w, ols, colorOf });
    if (pathRef.current) new PathPlot(pathRef.current, C, yr).render({ path: shownPath, trueW, li, colorOf });
  });
  const nz = w.filter((v) => Math.abs(v) > 1e-9).length;
  const l2 = Math.sqrt(w.reduce((s, v) => s + v * v, 0));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "4px", flex: "1 1 300px", minWidth: 0 }}>
      <div style={{ ...labelStyle(C), fontWeight: 600, color: C.fg }}>{title}</div>
      <canvas ref={barRef} style={{ width: "100%", maxWidth: PW, aspectRatio: `${PW} / ${BH}` }}
        aria-label={`${title}: the six coefficients at the current lambda, ${nz} of them nonzero`} />
      <canvas ref={pathRef} style={{ width: "100%", maxWidth: PW, aspectRatio: `${PW} / ${PH}` }}
        aria-label={`${title}: each coefficient's path as lambda grows from 0.1 to 1000`} />
      <p style={{ ...readoutStyle(C), margin: 0 }}>
        nonzero {nz} / 6    ‖w‖₂ = {l2.toFixed(2)}
      </p>
      <p style={{ ...readoutStyle(C), margin: 0, fontSize: "12px" }}>
        w = [{w.map((v) => (Math.abs(v) < 1e-9 ? "0" : v.toFixed(2))).join(", ")}]
      </p>
    </div>
  );
}

export default function App() {
  const C = useClassColors();
  const [li, setLi] = React.useState(0);
  const [seed, setSeed] = React.useState(11);
  const [locked, setLocked] = React.useState(true);

  const { ridge, lasso, ols, trueW } = React.useMemo(() => {
    const { X, y, trueW: tw } = regressionSample({}, rng(seed));
    const r = regPath(X, y, LAMS, "ridge"), l = regPath(X, y, LAMS, "lasso");
    return { ridge: r, lasso: l, ols: regPath(X, y, [0], "ridge")[0], trueW: tw };
  }, [seed]);

  // signal features in the positive colour, the truly-zero ones muted; the correlated
  // twin of x1 is dashed in the path plot and neutral here so the pair reads as a pair
  const colorOf = (j) => (j === 1 ? C.mid : trueW[j] !== 0 ? C.pos : C.muted);
  const yr = Math.max(4.5, ...ols.map(Math.abs)) * 1.1;
  const lam = LAMS[li];
  const preset = (target) => () => setLi(argmin(LAMS.map((v) => Math.abs(Math.log10(v) - Math.log10(target)))));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px", color: C.fg }}>
      <h2 className="sr-only">Coefficient paths under ridge and lasso penalties on the same six-feature regression as the penalty strength lambda grows, with the coefficients at the current lambda drawn as bars.</h2>
      <Predict
        stem="Truth is [4, 0, −3, 0, 2, 0] and x₂ is a near-copy of x₁ with no signal of its own. On this data at λ = 100, how do the two penalties treat the pair x₁, x₂?"
        choices={[
          { text: "Both keep x₁ large and shrink x₂ to exactly zero" },
          { text: "Ridge splits the weight between them; lasso keeps only x₁", correct: true },
          { text: "Lasso splits the weight between them; ridge keeps only x₁" },
          { text: "Both split the weight about evenly between them" },
        ]}
        why="At λ = 100 ridge gives x₁ = 1.17 and x₂ = 0.92: it shares the signal across the copies and neither reaches zero. The lasso gives x₁ = 2.96 and x₂ = 0, so it keeps one copy and drops the other. On redrawn data (New data) the lasso x₂ stays between 0 and 0.08 and ridge x₂ between 0.83 and 1.00 at this λ."
        onReveal={() => { setLocked(false); preset(100)(); }}
      />
      <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
        <span style={labelStyle(C)}>penalty λ</span>
        <input type="range" min="0" max={NL - 1} step="1" value={li}
          onChange={(e) => setLi(+e.target.value)} disabled={locked} aria-label="Regularization strength lambda, on a log scale"
          style={{ flex: "1 1 160px", minWidth: "140px", accentColor: C.acc }} />
        <span style={{ ...readoutStyle(C), margin: 0, minWidth: "6em" }}>λ = {lam < 1 ? lam.toFixed(2) : lam < 10 ? lam.toFixed(1) : Math.round(lam)}</span>
        <button type="button" {...btn(undefined, locked)} onClick={preset(0.1)}>≈ OLS</button>
        <button type="button" {...btn(undefined, locked)} onClick={preset(10)}>λ = 10</button>
        <button type="button" {...btn(undefined, locked)} onClick={preset(100)}>λ = 100</button>
        <button type="button" {...btn(undefined, locked)} onClick={() => setSeed((s) => s + 1)}>New data</button>
      </div>
      <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
        <Panel title="Ridge: RSS + λ‖w‖₂²" path={ridge} ols={ols} trueW={trueW} li={li} yr={yr} C={C} colorOf={colorOf} locked={locked} />
        <Panel title="Lasso: RSS + λ‖w‖₁" path={lasso} ols={ols} trueW={trueW} li={li} yr={yr} C={C} colorOf={colorOf} locked={locked} />
      </div>
      <p style={{ ...labelStyle(C), margin: 0, lineHeight: 1.5 }}>
        Bars: the fit at this λ (outline: unregularized). Lower plots: every coefficient
        against λ. Green are the true signals x₁, x₃, x₅; grey are true zeros; the dashed
        grey path is x₂, a near-copy of x₁ (correlation 0.9).
        {locked ? " The controls unlock after your guess."
          : " On the starting data at λ = 100, ridge keeps all six nonzero and shares weight between x₁ and x₂, while the lasso has dropped everything but three coefficients."}
      </p>
    </div>
  );
}
