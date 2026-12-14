"use strict";
const { test, before } = require("node:test");
const assert = require("node:assert");
const { pathToFileURL } = require("node:url");
const path = require("node:path");

// The logic is ESM so the browser can import it as @course/logic; a CJS test
// reaches it with a dynamic import in a `before` hook. Same shape as
// notes/js/seq-order-logic.test.js.
const MOD = pathToFileURL(path.join(__dirname, "_logic.mjs")).href;
let L;
before(async () => { L = await import(MOD); });

test("dot applies the bias as the x0 = 1 coordinate", () => {
  assert.strictEqual(L.dot([1, 2, 3], { a: 10, b: 100 }), 1 + 20 + 300);
});

test("misclassified uses the y*w.x <= 0 convention, so w = 0 misses everything", () => {
  const pts = [{ a: 1, b: 1, y: 1 }, { a: -1, b: -1, y: -1 }];
  assert.deepStrictEqual(L.misclassified(pts, [0, 0, 0]), [0, 1]);
});

test("a perceptron update increases y*w.x by exactly ||x||^2", () => {
  const pts = [{ a: 2, b: 3, y: 1 }];
  const r = L.perceptronStep(pts, [0, 0, 0], () => 0);
  assert.notStrictEqual(r, null);
  assert.strictEqual(r.last.n2, 1 + 4 + 9);
  assert.ok(Math.abs((r.last.after - r.last.before) - r.last.n2) < 1e-12);
});

test("perceptronStep returns null once every point is correct", () => {
  const pts = [{ a: 1, b: 1, y: 1 }];
  assert.strictEqual(L.perceptronStep(pts, [0, 1, 1], () => 0), null);
});

test("perceptronStep does not mutate the weight vector it is given", () => {
  const w = [0, 0, 0];
  L.perceptronStep([{ a: 1, b: 1, y: 1 }], w, () => 0);
  assert.deepStrictEqual(w, [0, 0, 0], "caller's w must be untouched");
});

test("a separable run converges", () => {
  let w = [0, 0, 0];
  const pts = L.generate("sep", mulberry(7));
  for (let i = 0; i < 5000 && L.misclassified(pts, w).length; i++) {
    const r = L.perceptronStep(pts, w, () => 0);
    if (r) w = r.w;
  }
  assert.strictEqual(L.misclassified(pts, w).length, 0);
});

test("the planted contradiction makes the data non-separable", () => {
  const pts = L.generate("non", mulberry(11));
  assert.ok(pts.some((p) => p.planted), "must plant a contradicting point");
  let w = [0, 0, 0];
  for (let i = 0; i < 3000; i++) {
    const r = L.perceptronStep(pts, w, () => 0);
    if (r) w = r.w;
  }
  assert.ok(L.misclassified(pts, w).length > 0, "must never converge");
});

// A tiny deterministic PRNG so generate() is reproducible in tests.
function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("there are exactly 104 linear threshold functions on the Boolean cube", () => {
  assert.strictEqual(L.thresholdFns().size, 104);
});

test("thresholdFns agrees with a brute-force search over weights", () => {
  const R = []; for (let i = -6; i <= 6; i++) R.push(i / 2);
  const brute = new Set();
  for (const w0 of R) for (const w1 of R) for (const w2 of R) for (const th of R) {
    let mask = 0, ok = true;
    for (let i = 0; i < 8; i++) {
      const v = L.VERTICES[i], s = w0 * v[0] + w1 * v[1] + w2 * v[2] - th;
      if (s === 0) { ok = false; break; }
      if (s > 0) mask |= 1 << i;
    }
    if (ok) brute.add(mask);
  }
  assert.deepStrictEqual([...L.thresholdFns()].sort((x, y) => x - y),
                         [...brute].sort((x, y) => x - y));
});

test("with no data every hypothesis is consistent and every vertex ties", () => {
  const { H, C, vote } = L.analyzeNFL({}, false);
  assert.strictEqual(H.length, 256);
  assert.strictEqual(C.length, 256);
  // Exactly half of all 256 functions label any given vertex +1.
  for (let i = 0; i < 8; i++) assert.strictEqual(vote[i], 0.5);
});

test("this is the no-free-lunch result: labelling 7 vertices still ties the 8th", () => {
  const D = {}; for (let i = 0; i < 7; i++) D[i] = 1;
  const { C, vote } = L.analyzeNFL(D, false);
  assert.strictEqual(C.length, 2, "only the two completions survive");
  assert.strictEqual(vote[7], 0.5, "the unseen vertex is still a coin flip");
});

// The labelling matters. With all seven seen vertices +1 the tie SURVIVES the
// restriction, because masks 127 and 255 are both threshold functions. This
// labelling (only vertex 000 positive, vertex 011 hidden) is one where the two
// completions split: "is x = 000" is linearly realisable, "x in {000, 011}" is
// not. Found by exhaustive search over all 256 masks x 8 hidden vertices.
test("restricting H to threshold functions breaks the tie, which is inductive bias", () => {
  const D = { 0: 1, 1: -1, 2: -1, 4: -1, 5: -1, 6: -1, 7: -1 };  // vertex 3 hidden
  const free = L.analyzeNFL(D, false);
  assert.strictEqual(free.C.length, 2, "unrestricted, both completions survive");
  assert.strictEqual(free.vote[3], 0.5, "unrestricted, the unseen vertex ties");

  const biased = L.analyzeNFL(D, true);
  assert.strictEqual(biased.C.length, 1, "only one completion is a threshold function");
  assert.strictEqual(biased.vote[3], 0, "a restricted H commits, and commits to -1");
});

test("parity is not a threshold function, so a linear H cannot fit it", () => {
  const D = {};
  L.VERTICES.forEach((v, i) => { D[i] = (v[0] + v[1] + v[2]) % 2 ? 1 : -1; });
  assert.strictEqual(L.analyzeNFL(D, true).C.length, 0);
  assert.strictEqual(L.analyzeNFL(D, false).C.length, 1);
});

test("clipping a square to a half-plane through its middle halves it", () => {
  const sq = [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
  const out = L.clipHalfPlane(sq, (p) => p[0]);   // keep x >= 0
  assert.ok(out.every((p) => p[0] >= -1e-12), "no vertex may survive on the wrong side");
  assert.strictEqual(out.length, 4, "a straight cut across a square yields a quad");
});

test("clipping keeps a fully-inside polygon whole and drops a fully-outside one", () => {
  const sq = [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
  assert.strictEqual(L.clipHalfPlane(sq, () => 1).length, 4);
  assert.strictEqual(L.clipHalfPlane(sq, () => -1).length, 0);
});

test("the lift demo's fixed points are labelled by the plane that defines them", () => {
  assert.strictEqual(L.LIFT_POINTS.length, 12);
  for (const p of L.LIFT_POINTS)
    assert.strictEqual(p.y, 0.8 * p.a - p.b + 0.9 > 0 ? 1 : -1);
});

test("bias absorption: the generating plane separates the lifted cloud perfectly", () => {
  // w is the plane through the origin in lifted space whose trace on the x0 = 1
  // shelf is the 2D line 0.8a - b + 0.9 = 0 that defined the labels. If bias
  // absorption holds, that plane misclassifies nothing.
  const w = [0.9, 0.8, -1];   // [b, w1, w2]
  const wrong = L.LIFT_POINTS.filter((p) => p.y * (w[0] + w[1] * p.a + w[2] * p.b) <= 0);
  assert.deepStrictEqual(wrong, [], "the generating plane must separate its own labels");
});

/* ---- ridge vs. lasso constraint regions ---- */

// A tilted, elongated bowl: correlated features, which is when the two penalties
// actually differ. what sits well outside any small budget.
const A = [1, 0.85, 1.2];
const WHAT = [1.9, 1.35];

test("an unconstrained solution inside the region is returned untouched", () => {
  const big = 10;
  assert.deepStrictEqual(L.lassoFit(A, WHAT, big).w, WHAT);
  assert.strictEqual(L.lassoFit(A, WHAT, big).active, false);
  assert.deepStrictEqual(L.ridgeFit(A, WHAT, big).w, WHAT);
  assert.strictEqual(L.ridgeFit(A, WHAT, big).active, false);
});

test("a binding constraint puts the solution exactly on the boundary", () => {
  const t = 1;
  assert.ok(Math.abs(L.l1norm(L.lassoFit(A, WHAT, t).w) - t) < 1e-9);
  assert.ok(Math.abs(L.l2norm(L.ridgeFit(A, WHAT, t).w) - t) < 1e-6);
});

test("the lasso lands on a corner - an exactly zero coefficient - for a tight budget", () => {
  const hit = [];
  for (let t = 0.1; t <= 1.2; t += 0.1) if (L.lassoFit(A, WHAT, t).zeros > 0) hit.push(+t.toFixed(1));
  assert.ok(hit.length > 0, "expected some budget to zero a coefficient, got none");
  // and it is a *range* of budgets, not a single lucky value - that is the point
  assert.ok(hit.length >= 3, "expected a range of budgets to give sparsity, got " + hit.join(","));
});

test("ridge shrinks toward zero but never reaches it", () => {
  for (let t = 0.05; t <= 1.5; t += 0.05) {
    const r = L.ridgeFit(A, WHAT, t);
    assert.strictEqual(r.zeros, 0, "ridge produced an exact zero at t=" + t.toFixed(2));
    assert.ok(L.l2norm(r.w) > 0);
  }
});

test("both solutions shrink monotonically as the budget tightens", () => {
  let prevL = Infinity, prevR = Infinity;
  for (let t = 1.6; t >= 0.2; t -= 0.1) {
    const nl = L.l1norm(L.lassoFit(A, WHAT, t).w);
    const nr = L.l2norm(L.ridgeFit(A, WHAT, t).w);
    assert.ok(nl <= prevL + 1e-9, "lasso norm grew as t shrank");
    assert.ok(nr <= prevR + 1e-9, "ridge norm grew as t shrank");
    prevL = nl; prevR = nr;
  }
});

test("the constrained solution beats every other feasible point sampled", () => {
  const t = 0.8;
  const lw = L.lassoFit(A, WHAT, t).w, best = L.ellipseLoss(A, WHAT, lw);
  for (let i = 0; i < 400; i++) {
    const th = (i / 400) * 2 * Math.PI;
    // walk the diamond boundary: scale the unit-L1 direction to the budget
    const c = Math.cos(th), s = Math.sin(th);
    const n = Math.abs(c) + Math.abs(s);
    const p = [(t * c) / n, (t * s) / n];
    assert.ok(L.ellipseLoss(A, WHAT, p) >= best - 1e-9,
      "found a feasible point better than the reported lasso optimum");
  }
});

test("a circular bowl sends both penalties to the same radius", () => {
  // A = identity: contours are circles, so the ridge answer is just what scaled in.
  const I = [1, 0, 1], w0 = [3, 4], t = 1;
  const r = L.ridgeFit(I, w0, t);
  assert.ok(Math.abs(r.w[0] - 0.6) < 1e-6 && Math.abs(r.w[1] - 0.8) < 1e-6,
    "expected the radial projection (0.6, 0.8), got " + r.w.map((v) => v.toFixed(4)));
});

/* ---- seeded randomness ---- */

test("rng is deterministic per seed and differs across seeds", () => {
  const a = Array.from({ length: 5 }, L.rng(7));
  const b = Array.from({ length: 5 }, L.rng(7));
  const c = Array.from({ length: 5 }, L.rng(8));
  assert.deepStrictEqual(a, b);
  assert.notDeepStrictEqual(a, c);
  assert.ok(a.every((v) => v >= 0 && v < 1));
});

/* ---- Hoeffding ---- */

test("the Hoeffding bound does not depend on mu", () => {
  // The claim note 04 leans on hardest. It is a property of the formula, so it is
  // testable rather than assertable.
  const at = L.hoeffding(0.1, 500);
  for (const mu of [0.01, 0.2, 0.5, 0.8, 0.99]) {
    assert.strictEqual(L.hoeffding(0.1, 500), at, "bound moved with mu = " + mu);
  }
});

test("halving epsilon costs four times the data for the same bound", () => {
  const target = L.hoeffding(0.1, 1000);
  assert.ok(Math.abs(L.hoeffding(0.05, 4000) - target) < 1e-12);
});

test("the bound is capped at 1 and decreasing in N", () => {
  assert.strictEqual(L.hoeffding(0.01, 1), 1);
  let prev = Infinity;
  for (const N of [10, 100, 1000, 5000]) {
    const v = L.hoeffding(0.1, N);
    assert.ok(v < prev); prev = v;
  }
});

test("sampled deviation actually respects the bound", () => {
  const rand = L.rng(20260918);
  for (const mu of [0.15, 0.5, 0.75]) {
    const nus = L.sampleNus(mu, 200, 400, rand);
    const eps = 0.1;
    assert.ok(L.missRate(nus, mu, eps) <= L.hoeffding(eps, 200),
      "empirical miss rate exceeded the bound at mu=" + mu);
  }
});

test("the union bound loosens by exactly M and goes vacuous", () => {
  assert.ok(Math.abs(L.unionBound(0.1, 500, 4) - 4 * L.hoeffding(0.1, 500)) < 1e-12);
  assert.strictEqual(L.unionBound(0.1, 500, 10 ** 9), 1);
  const M = L.vacuousAt(0.1, 500);
  assert.ok(L.unionBound(0.1, 500, M) >= 1 - 1e-12);
  assert.ok(L.unionBound(0.1, 500, M - 1) < 1);
});

/* ---- polynomial least squares ---- */

test("polyFit recovers an exact polynomial", () => {
  const xs = [0, 0.25, 0.5, 0.75, 1];
  const truth = [1, -2, 3];                     // 1 - 2x + 3x^2
  const ys = xs.map((x) => L.polyEval(truth, x));
  const w = L.polyFit(xs, ys, 2);
  w.forEach((c, i) => assert.ok(Math.abs(c - truth[i]) < 1e-8, "coef " + i + " = " + c));
  assert.ok(L.rmse(w, xs, ys) < 1e-8);
});

test("degree N-1 interpolates N points exactly", () => {
  const rand = L.rng(3);
  const { xs, ys } = L.sineSample(10, 0.2, rand);
  const w = L.polyFit(xs, ys, 9);
  assert.ok(L.rmse(w, xs, ys) < 1e-4, "E_in should be ~0 at M = 9, got " + L.rmse(w, xs, ys));
});

test("the M=9 fit that nails E_in is far worse out of sample - the overfitting claim", () => {
  const rand = L.rng(3);
  const { xs, ys } = L.sineSample(10, 0.2, rand);
  const w3 = L.polyFit(xs, ys, 3);
  const w9 = L.polyFit(xs, ys, 9);
  assert.ok(L.rmse(w9, xs, ys) < L.rmse(w3, xs, ys), "M=9 must fit the sample better");
  assert.ok(L.outOfSample(w9) > L.outOfSample(w3), "M=9 must generalize worse");
});

test("ridge damping pulls the degree-9 fit back toward the target", () => {
  const rand = L.rng(3);
  const { xs, ys } = L.sineSample(10, 0.2, rand);
  const wild = L.polyFit(xs, ys, 9, 0);
  const tamed = L.polyFit(xs, ys, 9, 1e-3);
  assert.ok(L.outOfSample(tamed) < L.outOfSample(wild));
});

test("sineSample is reproducible from its seed", () => {
  const a = L.sineSample(10, 0.2, L.rng(11));
  const b = L.sineSample(10, 0.2, L.rng(11));
  assert.deepStrictEqual(a, b);
});

test("E_out includes the noise floor, so it never dips below it", () => {
  const rand = L.rng(3);
  const sigma = 0.2;
  const { xs, ys } = L.sineSample(10, sigma, rand);
  for (let M = 0; M <= 9; M++) {
    const w = L.polyFit(xs, ys, M);
    assert.ok(L.eoutNoisy(w, sigma) >= sigma - 1e-12,
      "E_out fell below the noise floor at M = " + M);
  }
});

test("the generalization gap stays non-negative where the fit is sane", () => {
  const rand = L.rng(3);
  const sigma = 0.2;
  const { xs, ys } = L.sineSample(10, sigma, rand);
  for (let M = 0; M <= 8; M++) {
    const w = L.polyFit(xs, ys, M);
    assert.ok(L.eoutNoisy(w, sigma) >= L.rmse(w, xs, ys) - 1e-9,
      "gap went negative at M = " + M);
  }
});

/* ---- perceptron: held-out split, scaling ---- */

test("generateSplit labels the test set by the same rule as the training set", () => {
  const { pts, test } = L.generateSplit("sep", L.rng(9), 30);
  assert.strictEqual(pts.length, 20);
  assert.strictEqual(test.length, 30);
  // a separator that fits the training set with margin exists; run PLA and check it
  // also classifies a large majority of the held-out points, which only happens if
  // both were labelled by one rule
  let w = [0, 0, 0];
  for (let t = 0; t < 5000; t++) { const r = L.perceptronStep(pts, w, () => 0); if (!r) break; w = r.w; }
  assert.strictEqual(L.misclassified(pts, w).length, 0);
  assert.ok(L.errorRate(test, w) < 0.35, "held-out error " + L.errorRate(test, w));
});

test("generate is unchanged by the split refactor: still 20 separable points, 21 with the plant", () => {
  assert.strictEqual(L.generate("sep", L.rng(3)).length, 20);
  const non = L.generate("non", L.rng(3));
  assert.strictEqual(non.length, 21);
  assert.ok(non[20].planted);
  assert.deepStrictEqual(L.generate("empty", L.rng(1)), []);
});

test("scalePoints scales inputs and keeps labels; errorRate is a fraction", () => {
  const pts = [{ a: 1, b: -2, y: 1 }, { a: 0.5, b: 0.5, y: -1 }];
  const s = L.scalePoints(pts, 2);
  assert.deepStrictEqual(s, [{ a: 2, b: -4, y: 1 }, { a: 1, b: 1, y: -1 }]);
  assert.deepStrictEqual(pts[0], { a: 1, b: -2, y: 1 }, "input untouched");
  assert.strictEqual(L.errorRate(pts, [0, 0, 0]), 1);
  assert.strictEqual(L.errorRate([], [0, 0, 0]), 0);
});

test("a perceptron through the origin makes the same number of updates on doubled inputs", () => {
  // no bias coordinate: w = [0, w1, w2] and the update leaves w[0] at 0
  const run = (pts) => {
    let w = [0, 0, 0], t = 0;
    for (;;) {
      const M = L.misclassified(pts, w); if (!M.length) return t;
      const p = pts[M[0]]; w = [0, w[1] + p.y * p.a, w[2] + p.y * p.b]; t++;
      if (t > 5000) return -1;
    }
  };
  for (let s = 1; s <= 20; s++) {
    // label through the origin so the no-bias perceptron can converge
    const th = L.rng(s)() * Math.PI * 2, ws = [0, Math.cos(th), Math.sin(th)];
    const r = L.rng(100 + s), pts = [];
    while (pts.length < 15) {
      const p = { a: (r() * 2 - 1) * 4, b: (r() * 2 - 1) * 4 }; const v = L.dot(ws, p);
      if (Math.abs(v) < 0.3) continue; p.y = v > 0 ? 1 : -1; pts.push(p);
    }
    const a = run(pts), b = run(L.scalePoints(pts, 2));
    assert.ok(a > 0 && a === b, `seed ${s}: ${a} vs ${b}`);
  }
});

/* ---- validation and bias-variance ---- */

test("sineSampleRandom draws x in [0,1) and argmin finds the first minimum", () => {
  const { xs, ys } = L.sineSampleRandom(50, 0.1, L.rng(2));
  assert.strictEqual(xs.length, 50);
  assert.ok(xs.every((x) => x >= 0 && x < 1));
  assert.ok(ys.every(Number.isFinite));
  assert.strictEqual(L.argmin([3, 1, 2, 1]), 1);
});

test("biasVariance: bias falls with degree, variance rises, both are averages over x", () => {
  const r = (M) => L.biasVariance(M, { K: 30, N: 10, sigma: 0.2, grid: 50 }, L.rng(5 + M));
  const b0 = r(0), b3 = r(3), b9 = r(9);
  assert.strictEqual(b0.fits.length, 30);
  assert.strictEqual(b0.gbar.length, 51);
  assert.ok(b0.bias2 > b3.bias2, "degree 0 has more bias than degree 3");
  assert.ok(b9.variance > b3.variance, "degree 9 has more variance than degree 3");
  assert.ok(b3.bias2 < 0.05 && b3.variance < 0.1);
});

/* ---- ridge and lasso paths ---- */

test("solve inverts a small system and leaves a singular coordinate at 0", () => {
  const x = L.solve([[2, 1], [1, 3]], [3, 5]);
  assert.ok(Math.abs(x[0] - 0.8) < 1e-12 && Math.abs(x[1] - 1.4) < 1e-12);
  assert.deepStrictEqual(L.solve([[1, 0], [0, 0]], [2, 3]), [2, 0]);
});

test("regressionSample standardizes columns, centres y and correlates the first pair", () => {
  const { X, y, trueW } = L.regressionSample({ N: 200 }, L.rng(3));
  const N = X.length, d = X[0].length;
  assert.strictEqual(d, trueW.length);
  for (let j = 0; j < d; j++) {
    const m = X.reduce((s, r) => s + r[j], 0) / N;
    const v = X.reduce((s, r) => s + (r[j] - m) ** 2, 0) / N;
    assert.ok(Math.abs(m) < 1e-9 && Math.abs(v - 1) < 1e-9, `column ${j}`);
  }
  assert.ok(Math.abs(y.reduce((s, v) => s + v, 0)) < 1e-9);
  const c01 = X.reduce((s, r) => s + r[0] * r[1], 0) / N;
  assert.ok(c01 > 0.8, "correlation of the pair " + c01);
});

test("ridge at lambda 0 is least squares, and lasso at lambda 0 agrees with it", () => {
  const { X, y } = L.regressionSample({}, L.rng(11));
  const ols = L.ridgeSolve(X, y, 0), lasso = L.lassoSolve(X, y, 0, { iters: 2000 });
  ols.forEach((v, j) => assert.ok(Math.abs(v - lasso[j]) < 1e-3, `coef ${j}: ${v} vs ${lasso[j]}`));
  // the normal equations hold: X'(y - Xw) = 0
  const resid = y.map((v, i) => v - X[i].reduce((s, x, j) => s + x * ols[j], 0));
  X[0].forEach((_, j) => assert.ok(Math.abs(X.reduce((s, r, i) => s + r[j] * resid[i], 0)) < 1e-8));
});

test("ridge shrinks without zeros; lasso reaches exact zeros and drops the null features first", () => {
  const { X, y, trueW } = L.regressionSample({}, L.rng(11));
  const lams = L.logSpace(-1, 3, 25);
  const ridge = L.regPath(X, y, lams, "ridge"), lasso = L.regPath(X, y, lams, "lasso");
  const n2 = (w) => Math.sqrt(w.reduce((s, v) => s + v * v, 0));
  for (let i = 1; i < lams.length; i++) {
    assert.ok(n2(ridge[i]) <= n2(ridge[i - 1]) + 1e-9, "ridge norm is non-increasing in lambda");
    assert.ok(ridge[i].every((v) => v !== 0), "ridge never produces an exact zero");
  }
  const last = lasso[lams.length - 1];
  assert.ok(last.every((v) => v === 0), "lasso at lambda 1000 is all zeros");
  // somewhere along the path the lasso keeps exactly the true support
  const support = (w) => w.map((v) => (v !== 0 ? 1 : 0)).join("");
  const truth = support(trueW);
  assert.ok(lasso.some((w) => support(w) === truth), "lasso path passes through the true support");
});

test("logSpace is log-spaced with the given endpoints", () => {
  const l = L.logSpace(-1, 2, 4);
  assert.deepStrictEqual(l.map((v) => +v.toFixed(9)), [0.1, 1, 10, 100]);
});

/* ---- note 06 ---- */

test("legendreTarget is normalized: E_x[f^2] = 1 at every complexity", () => {
  for (const Q of [2, 10, 50]) {
    for (const seed of [1, 2, 3]) {
      const f = L.legendreTarget(Q, L.rng(seed));
      const m = L.GRID_PM1.reduce((s, x) => s + f(x) * f(x), 0) / L.GRID_PM1.length;
      assert.ok(Math.abs(m - 1) < 0.02, `Q=${Q} seed=${seed}: ${m}`);
    }
  }
});

test("overfitting moves the way slide 5's table says", () => {
  const S = (o) => L.overfitSummary({ trials: 200, ...o }, L.rng(7));
  // more data: less overfitting
  assert.ok(S({ N: 15, sigma: 0.5, Q: 10 }).worse > S({ N: 80, sigma: 0.5, Q: 10 }).worse + 0.5);
  // more noise: more overfitting
  assert.ok(S({ N: 30, sigma: 1, Q: 10 }).worse > S({ N: 30, sigma: 0, Q: 10 }).worse + 0.5);
  // a target beyond degree 10, with no noise at all, still makes degree 10 lose
  assert.strictEqual(S({ N: 30, sigma: 0, Q: 10 }).worse, 0);
  assert.ok(S({ N: 30, sigma: 0, Q: 50 }).worse > 0.5);
});

test("eoutSineExact agrees with the grid integral", () => {
  const w = L.polyFit([0, 0.2, 0.4, 0.6, 0.8, 1], [0, 1, 0.3, -0.4, -1, 0.1], 3);
  assert.ok(Math.abs(L.eoutSineExact(w) - L.outOfSample(w, 4000) ** 2) < 1e-4);
  assert.ok(Math.abs(L.eoutSineExact([0], 0.3) - (0.5 + 0.09)) < 1e-6);
});

test("validation: unbiased for g-, noisy at small K, and g- degrades at large K", () => {
  const { rows, eoutFull } = L.validationCurve({ Ks: [1, 8, 12, 28], trials: 600 }, L.rng(3));
  const [k1, k8, k12, k28] = rows;
  assert.ok(Math.abs(k8.meanVal - k8.meanOut) < 0.01);
  assert.ok(k1.sdVal > 2 * k12.sdVal);
  assert.ok(k28.meanOut > 1.5 * k8.meanOut);
  assert.ok(eoutFull <= k8.meanOut + 1e-9);
});

test("the H0 / H1 example reproduces slide 34, and H1 wins from N = 4", () => {
  const e2 = L.linesExperiment(2, {}, L.rng(1));
  assert.ok(Math.abs(e2.h0.bias - 0.5) < 0.005 && Math.abs(e2.h0.variance - 0.25) < 0.01);
  // quadrature gives 0.207 and 1.676; the slide's 1.69 is a simulation estimate
  assert.ok(Math.abs(e2.h1.bias - 0.207) < 0.005 && Math.abs(e2.h1.variance - 1.676) < 0.02);
  // a chord's slope is f' somewhere between its ends, so never steeper than pi
  assert.ok(e2.h1.fits.every(([a]) => Math.abs(a) <= Math.PI + 1e-9));
  const t = (e, k) => e[k].bias + e[k].variance;
  const e3 = L.linesExperiment(3, {}, L.rng(1)), e4 = L.linesExperiment(4, {}, L.rng(1));
  assert.ok(t(e3, "h0") < t(e3, "h1"));
  assert.ok(t(e4, "h1") < t(e4, "h0"));
});

// ---- note 07 ----

test("sigmoid(-s) = 1 - sigmoid(s), the identity behind P(y|x) = sigma(y w.x)", () => {
  for (const s of [-30, -2.5, -0.1, 0, 0.7, 4, 30]) {
    assert.ok(Math.abs(L.sigmoid(-s) - (1 - L.sigmoid(s))) < 1e-12);
  }
});

test("logLoss is -log sigma(m), stable for large negative margins", () => {
  for (const m of [-5, -1, 0, 0.5, 3]) {
    assert.ok(Math.abs(L.logLoss(m) + Math.log(L.sigmoid(m))) < 1e-12);
  }
  assert.ok(Math.abs(L.logLoss(-800) - 800) < 1e-9);
});

test("binary cross-entropy with t = (1+y)/2 equals log(1 + e^{-y s})", () => {
  for (const s of [-2, 0.3, 1.7]) for (const y of [-1, 1]) {
    const t = (1 + y) / 2, p = L.sigmoid(s);
    const bce = -(t * Math.log(p) + (1 - t) * Math.log(1 - p));
    assert.ok(Math.abs(bce - L.logLoss(y * s)) < 1e-12);
  }
});

test("logisticGrad matches a central finite difference of logisticEin", () => {
  const pts = L.logisticSample(30, [0.5, 1.5], L.rng(7));
  const w = [0.3, -0.8], h = 1e-6, g = L.logisticGrad(w, pts);
  const d0 = (L.logisticEin([w[0] + h, w[1]], pts) - L.logisticEin([w[0] - h, w[1]], pts)) / (2 * h);
  const d1 = (L.logisticEin([w[0], w[1] + h], pts) - L.logisticEin([w[0], w[1] - h], pts)) / (2 * h);
  assert.ok(Math.abs(g[0] - d0) < 1e-7 && Math.abs(g[1] - d1) < 1e-7);
});

test("the average single-example gradient is the batch gradient (SGD is unbiased)", () => {
  const pts = L.logisticSample(25, [-0.4, 2], L.rng(3));
  const w = [0.1, 0.9], full = L.logisticGrad(w, pts);
  const avg = pts.map((_, i) => L.logisticGrad(w, pts, [i]))
    .reduce((s, g) => [s[0] + g[0] / pts.length, s[1] + g[1] / pts.length], [0, 0]);
  assert.ok(Math.abs(avg[0] - full[0]) < 1e-12 && Math.abs(avg[1] - full[1]) < 1e-12);
});

test("Newton's minimizer has zero gradient, and batch descent approaches it", () => {
  const pts = L.logisticSample(40, [0.5, 1.5], L.rng(2));
  assert.strictEqual(L.separable1D(pts), false);
  const ws = L.logisticNewton(pts), g = L.logisticGrad(ws, pts);
  assert.ok(Math.hypot(g[0], g[1]) < 1e-10);
  const r = L.descend(pts, { method: "batch", eta: 2, epochs: 200 }, L.rng(1));
  assert.ok(Math.hypot(r.w[0] - ws[0], r.w[1] - ws[1]) < 1e-3);
});

test("separable data have no minimizer: E_in keeps falling as w is scaled up", () => {
  const pts = [{ x: -1, y: -1 }, { x: -0.5, y: -1 }, { x: 0.4, y: 1 }, { x: 1.2, y: 1 }];
  assert.strictEqual(L.separable1D(pts), true);
  const e = [1, 10, 100].map((c) => L.logisticEin([0, c], pts));
  assert.ok(e[0] > e[1] && e[1] > e[2] && e[2] > 0);
});

test("confusion metrics: F1 is the harmonic mean of precision and recall", () => {
  const m = L.classMetrics({ TP: 30, FP: 10, FN: 20, TN: 40 });
  assert.ok(Math.abs(m.f1 - 2 / (1 / m.precision + 1 / m.recall)) < 1e-12);
  assert.strictEqual(L.classMetrics({ TP: 5, FP: 0, FN: 0, TN: 5 }).mcc, 1);
});

test("the slide 30 trap: all-negative at 0.1% prevalence is 99.9% accurate, recall 0", () => {
  const m = L.classMetrics(L.confusionCounts({ prev: 0.001, tpr: 0, fpr: 0, total: 100000 }));
  assert.ok(Math.abs(m.accuracy - 0.999) < 1e-12);
  assert.strictEqual(m.recall, 0);
  assert.ok(Number.isNaN(m.precision) && Number.isNaN(m.mcc));
});

test("slide 35's COVID example is precision: 0.9 sensitivity, 0.9 specificity, 1% prevalence", () => {
  const m = L.classMetrics(L.confusionCounts({ prev: 0.01, tpr: 0.9, fpr: 0.1 }));
  assert.ok(Math.abs(m.precision - 1 / 12) < 1e-12);
});

test("binormalAuc matches the pair-counting AUC of sampled scores", () => {
  const r = L.rng(5), d = 1.5;
  const pos = Array.from({ length: 1500 }, () => d / 2 + L.gauss(r));
  const neg = Array.from({ length: 1500 }, () => -d / 2 + L.gauss(r));
  assert.ok(Math.abs(L.aucFromScores(pos, neg) - L.binormalAuc(d)) < 0.02);
  assert.ok(Math.abs(L.binormalAuc(0) - 0.5) < 1e-7);
});

test("biasVariance: E_out is bias^2 + variance + sigma^2, and E_in hits 0 when M = N - 1", () => {
  const r9 = L.biasVariance(9, { K: 20, N: 10, sigma: 0.2 }, L.rng(4));
  assert.ok(Math.abs(r9.eout - (r9.bias2 + r9.variance + 0.04)) < 1e-12);
  assert.ok(r9.ein < 1e-6);
  const r0 = L.biasVariance(0, { K: 20, N: 10, sigma: 0.2 }, L.rng(4));
  assert.strictEqual(L.regimeOf(r0, 0.06), "bias");
});

test("biasVariance: the generalization gap E_out - E_in is positive for M >= 1", () => {
  for (let M = 1; M <= 9; M++) {
    const r = L.biasVariance(M, { K: 200, N: 10, sigma: 0.2 }, L.rng(17 + M));
    assert.ok(r.eout > r.ein, `M = ${M}: E_out ${r.eout} <= E_in ${r.ein}`);
  }
});

test("lgamma matches log((n-1)!) and log Gamma(1/2) = log sqrt(pi)", () => {
  for (const [x, v] of [[1, 0], [2, 0], [5, Math.log(24)], [11, Math.log(3628800)], [0.5, 0.5 * Math.log(Math.PI)]])
    assert.ok(Math.abs(L.lgamma(x) - v) < 1e-12, `lgamma(${x})`);
});

test("betaLogPdf integrates to 1, including the flat and boundary-heavy cases", () => {
  for (const [a, b] of [[1, 1], [1, 5], [2, 2], [56, 46]]) {
    let s = 0; const n = 20000;
    for (let i = 0; i < n; i++) s += Math.exp(L.betaLogPdf((i + 0.5) / n, a, b)) / n;
    assert.ok(Math.abs(s - 1) < 1e-4, `Beta(${a},${b}) integrates to ${s}`);
  }
});

test("betaShape peaks at exactly 1 at the mode", () => {
  const f = L.betaShape(56, 46), m = L.betaMode(56, 46);
  assert.ok(Math.abs(f(m) - 1) < 1e-12);
  assert.ok(f(m + 0.01) < 1 && f(m - 0.01) < 1);
  assert.strictEqual(L.betaShape(1, 1)(0.3), 1);
});

test("betaCoin: slide 13's 55/45 under a uniform prior, and three heads under Beta(2,2)", () => {
  const u = L.betaCoin({ a: 1, b: 1, NH: 55, NT: 45 });
  assert.strictEqual(u.pa, 56); assert.strictEqual(u.pb, 46);
  assert.ok(Math.abs(u.map - 0.55) < 1e-12 && Math.abs(u.mle - 0.55) < 1e-12);
  assert.ok(Math.abs(u.mean - 56 / 102) < 1e-12);
  const h = L.betaCoin({ a: 2, b: 2, NH: 3, NT: 0 });
  assert.strictEqual(h.mle, 1);
  assert.ok(Math.abs(h.map - 0.8) < 1e-12 && Math.abs(h.mean - 5 / 7) < 1e-12);
  assert.ok(Number.isNaN(L.betaCoin({ a: 1, b: 1, NH: 0, NT: 0 }).mle));
});

test("priorBoundary: equal-spread Gaussians put the boundary at (1/2) log(pi0 / pi1)", () => {
  const p0 = (x) => L.normalPdf(x, -1, 1), p1 = (x) => L.normalPdf(x, 1, 1);
  for (const pi1 of [0.1, 0.5, 0.75]) {
    const r = L.priorBoundary(p0, p1, pi1, -6, 6);
    assert.strictEqual(r.bayes.length, 1);
    assert.ok(Math.abs(r.bayes[0] - 0.5 * Math.log((1 - pi1) / pi1)) < 1e-9);
    assert.ok(Math.abs(r.bare[0]) < 1e-9);
  }
});

test("priorBoundary: the Bayes rule never loses to the bare crossing, and ties it at pi1 = 1/2", () => {
  const p0 = L.mixturePdf([[0.7, -2, 0.9], [0.3, 0.9, 0.55]]);
  const p1 = L.mixturePdf([[0.12, -0.9, 0.45], [0.88, 2.3, 0.85]]);
  for (let k = 5; k <= 95; k += 5) {
    const r = L.priorBoundary(p0, p1, k / 100, -5, 5.5);
    assert.ok(r.errBayes <= r.errBare + 1e-12, `pi1 = ${k / 100}`);
  }
  const h = L.priorBoundary(p0, p1, 0.5, -5, 5.5);
  assert.ok(Math.abs(h.errBayes - h.errBare) < 1e-12);
  assert.strictEqual(h.bayes.length, 1);
  assert.strictEqual(L.priorBoundary(p0, p1, 0.7, -5, 5.5).bayes.length, 3);
});

test("gaussNBFit: per-class means and MLE variances, and no covariance", () => {
  const pts = [[0, 0], [2, 4]].map((x) => ({ x, y: 0 })).concat([[1, 1], [1, 3], [3, 1], [3, 3]].map((x) => ({ x, y: 1 })));
  const m = L.gaussNBFit(pts);
  assert.deepStrictEqual(m.prior, [2 / 6, 4 / 6]);
  assert.deepStrictEqual(m.mu, [[1, 2], [2, 2]]);
  assert.deepStrictEqual(m.v, [[1, 4], [1, 1]]);
});

test("naive Bayes: optimal when features are independent, a coin flip when only the correlation differs", () => {
  const box = [-7, 7];
  const nbErr = (m0, c0, m1, c1) => {
    const p0 = L.gauss2Pdf(m0, c0), p1 = L.gauss2Pdf(m1, c1);
    const m = { prior: [0.5, 0.5], mu: [m0, m1], v: [[c0[0][0], c0[1][1]], [c1[0][0], c1[1][1]]] };
    const best = L.ruleError((a, b) => Math.log(p1(a, b)) - Math.log(p0(a, b)), p0, p1, 0.5, box, box);
    return { nb: L.ruleError((a, b) => L.gaussNBLogOdds(m, a, b), p0, p1, 0.5, box, box), best };
  };
  const ind = nbErr([-1.2, -0.8], [[0.64, 0], [0, 1]], [1.2, 0.9], [[1, 0], [0, 0.49]]);
  assert.ok(Math.abs(ind.nb - ind.best) < 1e-9);
  const tilt = nbErr([0, 0], [[1, 0.8], [0.8, 1]], [0, 0], [[1, -0.8], [-0.8, 1]]);
  assert.ok(Math.abs(tilt.best - (0.5 - Math.asin(0.8) / Math.PI)) < 2e-3);
});

test("zeroContour traces the unit circle", () => {
  const segs = L.zeroContour((x, y) => x * x + y * y - 1, [-2, 2], [-2, 2], 80);
  assert.ok(segs.length > 40);
  for (const [a, b, c, d] of segs) for (const r of [Math.hypot(a, b), Math.hypot(c, d)]) assert.ok(Math.abs(r - 1) < 0.01);
});

test("chainSegments: a circle's marching-squares pieces join into one closed polyline", () => {
  const segs = L.zeroContour((x, y) => x * x + y * y - 1, [-2, 2], [-2, 2], 80);
  const lines = L.chainSegments(segs);
  assert.strictEqual(lines.length, 1);
  assert.strictEqual(lines[0].length, segs.length + 1);
  const [f, l] = [lines[0][0], lines[0][lines[0].length - 1]];
  assert.ok(Math.hypot(f[0] - l[0], f[1] - l[1]) < 1e-6);
});

const SVM_TOY = [[3, 1, 1], [3, -1, 1], [4, 0, 1], [1, 0, -1], [0, 1, -1], [0, -1, -1]].map(([a, b, y]) => ({ x: [a, b], y }));

test("svmFit: the note's six-point example, w = (1, 0), b = -2, alpha = (1/4, 1/4, 0, 1/2, 0, 0)", () => {
  const f = L.svmFit(SVM_TOY, 1e3, { tol: 1e-10 });
  assert.ok(Math.abs(f.w[0] - 1) < 1e-6 && Math.abs(f.w[1]) < 1e-6, `w = ${f.w}`);
  assert.ok(Math.abs(f.b + 2) < 1e-6, `b = ${f.b}`);
  [0.25, 0.25, 0, 0.5, 0, 0].forEach((a, i) => assert.ok(Math.abs(f.alpha[i] - a) < 1e-6, `alpha_${i} = ${f.alpha[i]}`));
  const s = L.svmSummary(SVM_TOY, f, 1e3);
  assert.ok(Math.abs(s.primal - 0.5) < 1e-6 && Math.abs(s.dual - 0.5) < 1e-6);
  assert.strictEqual(s.nsv, 3);
});

// Overlapping Gaussian clouds, so some points must pay slack.
function svmCloud(seed, n = 25) {
  const r = L.rng(seed);
  return [-1, 1].flatMap((y) => L.sampleGauss2([y * 0.9, y * 0.6], [[1, 0.3], [0.3, 1]], n, r).map((x) => ({ x, y })));
}

test("svmFit: KKT conditions, w = sum a y x, sum a y = 0, and no duality gap", () => {
  for (const C of [0.05, 1, 20]) {
    const pts = svmCloud(11), f = L.svmFit(pts, C), s = L.svmSummary(pts, f, C);
    const ay = pts.reduce((t, p, i) => t + f.alpha[i] * p.y, 0);
    assert.ok(Math.abs(ay) < 1e-8, `sum a y = ${ay}`);
    for (const k of [0, 1]) {
      const wk = pts.reduce((t, p, i) => t + f.alpha[i] * p.y * p.x[k], 0);
      assert.ok(Math.abs(wk - f.w[k]) < 1e-8);
    }
    pts.forEach((p, i) => {
      const a = f.alpha[i], m = s.rows[i].m;
      assert.ok(a >= -1e-12 && a <= C + 1e-12);
      if (a < 1e-7) assert.ok(m >= 1 - 1e-3, `C=${C}: a=0 but m=${m}`);
      else if (a > C - 1e-7) assert.ok(m <= 1 + 1e-3, `C=${C}: a=C but m=${m}`);
      else assert.ok(Math.abs(m - 1) < 1e-3, `C=${C}: free a but m=${m}`);
    });
    assert.ok(Math.abs(s.primal - s.dual) < 1e-3 * Math.max(1, s.primal), `C=${C}: gap ${s.primal - s.dual}`);
  }
});

test("svm: as C grows the margin never widens and the total slack never grows", () => {
  const pts = svmCloud(5);
  let prev = null;
  for (const C of [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30]) {
    const s = L.svmSummary(pts, L.svmFit(pts, C), C);
    if (prev) {
      assert.ok(s.margin <= prev.margin + 1e-4, `margin rose at C=${C}`);
      assert.ok(s.slack <= prev.slack + 1e-3, `slack rose at C=${C}`);
    }
    prev = s;
  }
});

test("hinge upper-bounds the 0-1 loss and is zero from margin 1 on", () => {
  for (const m of [-2, -0.5, 0, 0.3, 0.999, 1, 4]) {
    assert.ok(L.hinge(m) >= (m <= 0 ? 1 : 0));
    if (m >= 1) assert.strictEqual(L.hinge(m), 0);
  }
});

test("svmFitKernel with the linear kernel reproduces svmFit on the six-point example", () => {
  const f = L.svmFitKernel(SVM_TOY, 1e3, L.kernels.linear(), { tol: 1e-10 });
  [0.25, 0.25, 0, 0.5, 0, 0].forEach((a, i) => assert.ok(Math.abs(f.alpha[i] - a) < 1e-6, `alpha_${i} = ${f.alpha[i]}`));
  assert.ok(Math.abs(f.b + 2) < 1e-6);
  const g = L.svmDecision(f, SVM_TOY, L.kernels.linear());
  assert.ok(Math.abs(g([2.5, 3]) - 0.5) < 1e-6);
});

test("svmFitKernel: KKT holds and matches svmFit's w on overlapping data", () => {
  const pts = svmCloud(11), C = 1;
  const f = L.svmFitKernel(pts, C, L.kernels.linear()), lin = L.svmFit(pts, C);
  const w = [0, 1].map((k) => pts.reduce((t, p, i) => t + f.alpha[i] * p.y * p.x[k], 0));
  assert.ok(Math.hypot(w[0] - lin.w[0], w[1] - lin.w[1]) < 1e-3, `w ${w} vs ${lin.w}`);
  const g = L.svmDecision(f, pts, L.kernels.linear());
  pts.forEach((p, i) => {
    const a = f.alpha[i], m = p.y * g(p.x);
    if (a < 1e-7) assert.ok(m >= 1 - 1e-3);
    else if (a > C - 1e-7) assert.ok(m <= 1 + 1e-3);
    else assert.ok(Math.abs(m - 1) < 1e-3);
  });
});

test("kernels: XOR is not linearly separable but the degree-2 polynomial kernel separates it", () => {
  const xor = [[1, 1, 1], [-1, -1, 1], [1, -1, -1], [-1, 1, -1]].map(([a, b, y]) => ({ x: [a, b], y }));
  const err = (k) => { const f = L.svmFitKernel(xor, 100, k); const g = L.svmDecision(f, xor, k); return xor.filter((p) => p.y * g(p.x) <= 0).length; };
  assert.ok(err(L.kernels.linear()) >= 2);
  assert.strictEqual(err(L.kernels.poly(2)), 0);
  assert.strictEqual(err(L.kernels.gauss(1)), 0);
});

test("the Gaussian kernel's Gram matrix is PSD, |x - z|^2 is not", () => {
  const pts = L.kernelData("moons", 12, L.rng(4));
  const quad = (k, c) => pts.reduce((t, p, i) => t + pts.reduce((u, q, j) => u + c[i] * c[j] * k(p.x, q.x), 0), 0);
  const r = L.rng(9);
  for (let t = 0; t < 50; t++) {
    const c = pts.map(() => r() * 2 - 1);
    assert.ok(quad(L.kernels.gauss(0.7), c) >= -1e-12);
  }
  // Two distinct points: K = [[0, d], [d, 0]] has eigenvalue -d, so c = (1, -1) goes negative.
  const sq = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const two = [[0, 0], [1, 0]];
  assert.ok(sq(two[0], two[0]) + sq(two[1], two[1]) - 2 * sq(two[0], two[1]) < 0);
});

test("a tiny Gaussian width memorizes: zero training error, every point a support vector", () => {
  const pts = L.kernelData("moons", 40, L.rng(2));
  const k = L.kernels.gauss(0.05), f = L.svmFitKernel(pts, 100, k), g = L.svmDecision(f, pts, k);
  assert.strictEqual(pts.filter((p) => p.y * g(p.x) <= 0).length, 0);
  assert.ok(f.alpha.filter((a) => a > 1e-9).length >= 0.9 * pts.length);
});

test("entropy and information gain reproduce the lecture's six-row example", () => {
  const r3 = (v) => Math.round(v * 1000) / 1000;
  assert.strictEqual(r3(L.entropy([5, 1])), 0.65);
  assert.strictEqual(r3(L.condEntropy([[4, 0], [1, 1]])), 0.333);
  assert.strictEqual(r3(L.infoGain([[4, 0], [1, 1]])), 0.317);
  assert.strictEqual(r3(L.infoGain([[3, 0], [2, 1]])), 0.191);
  assert.strictEqual(L.infoGain([[1, 1], [1, 1]]), 0);
  assert.strictEqual(L.h2(0.5), 1);
});

test("information gain is never negative", () => {
  const r = L.rng(11);
  for (let t = 0; t < 500; t++) {
    const g = Array.from({ length: 2 + Math.floor(r() * 3) }, () => [Math.floor(r() * 9), Math.floor(r() * 9)]);
    if (g.some((c) => c[0] + c[1] === 0)) continue;
    assert.ok(L.infoGain(g) >= -1e-12);
  }
});

test("the best threshold always sits where the class changes", () => {
  const r = L.rng(5);
  for (let t = 0; t < 300; t++) {
    const n = 4 + Math.floor(r() * 20);
    const xs = Array.from({ length: n }, () => Math.round(r() * 12)), ys = xs.map(() => (r() < 0.5 ? 1 : 0));
    const scan = L.thresholdScan(xs, ys);
    if (!scan.length || ys.every((y) => y === ys[0])) continue;
    const all = Math.max(...scan.map((c) => c.gain));
    const bnd = Math.max(...scan.filter((c) => c.boundary).map((c) => c.gain), -1);
    assert.ok(Math.abs(all - bnd) < 1e-12);
  }
});

test("1-NN has zero training error, n-NN predicts the majority class", () => {
  const pts = L.noisySample(L.wavyTruth, 41, 0.1, L.rng(3));
  assert.strictEqual(L.knnError(pts, pts, 1), 0);
  const maj = pts.filter((p) => p.y === 1).length * 2 > pts.length ? 1 : 0;
  assert.ok(pts.every((p) => L.knnPredict(pts, p.x, pts.length).y === maj));
});

test("an unlimited tree fits its training set, a depth limit and minLeaf hold", () => {
  const pts = L.noisySample(L.TREE_TRUTHS.boxes, 200, 0.1, L.rng(8));
  assert.strictEqual(L.treeError(L.growTree(pts, { maxDepth: 50 }), pts), 0);
  const t = L.growTree(pts, { maxDepth: 3, minLeaf: 10 });
  const leaves = L.treeLeaves(t);
  assert.ok(leaves.length <= 8);
  assert.ok(leaves.every((l) => l.counts[0] + l.counts[1] >= 10));
  assert.strictEqual(leaves.reduce((s, l) => s + l.counts[0] + l.counts[1], 0), pts.length);
});

test("the prefix-vote error curve matches recomputing kNN at each k", () => {
  const r = L.rng(21);
  const tr = L.noisySample(L.wavyTruth, 60, 0.1, r), te = L.noisySample(L.wavyTruth, 80, 0.1, r);
  const ks = [1, 3, 7, 15, 59];
  const curve = L.knnErrCurve(tr, L.knnOrders(tr, te.map((p) => p.x), [5, 1]), te.map((p) => p.y), ks);
  ks.forEach((k, j) => assert.ok(Math.abs(curve[j] - L.knnError(tr, te, k, [5, 1])) < 1e-12));
});

test("1-NN cells tile the unit square", () => {
  const tr = L.noisySample(L.wavyTruth, 40, 0, L.rng(2));
  const area = (P) => Math.abs(P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  for (const s of [[1, 1], [20, 1]]) {
    const total = L.voronoiCells(tr, s).reduce((t, P) => t + area(P), 0);
    assert.ok(Math.abs(total - 1) < 1e-9);
  }
});

test("growTree with mtry still fits its training set and only splits on real features", () => {
  const r = L.rng(4);
  const pts = L.sumSample(120, 0.1, r);
  const t = L.growTree(pts, { maxDepth: 40, mtry: 3, rand: r });
  assert.strictEqual(L.treeError(t, pts), 0);
  const feats = new Set();
  (function walk(n) { if (!n.leaf) { feats.add(n.f); walk(n.lo); walk(n.hi); } })(t);
  assert.ok([...feats].every((f) => f >= 0 && f < 10));
});

test("a bootstrap sample leaves out about 1/e of the data", () => {
  const r = L.rng(17), n = 1000;
  let out = 0;
  for (let t = 0; t < 200; t++) { const seen = new Uint8Array(n); for (const i of L.bootstrap(n, r)) seen[i] = 1; out += n - seen.reduce((a, b) => a + b, 0); }
  assert.ok(Math.abs(out / (200 * n) - Math.pow(1 - 1 / n, n)) < 0.005);
});

test("forest error curves agree with direct votes, and OOB only uses trees that left a point out", () => {
  const r = L.rng(9);
  const disc = (x) => ((x[0] - 0.5) ** 2 + (x[1] - 0.5) ** 2 < 0.1225 ? 1 : 0);
  const tr = L.noisySample(disc, 60, 0.1, r), te = L.noisySample(disc, 50, 0.1, r);
  const f = L.growForest(tr, 9, {}, r), tab = L.forestTable(f.trees, te.map((p) => p.x));
  const curve = L.forestErrCurve(tab, te.map((p) => p.y));
  const direct = te.filter((p) => (f.trees.reduce((a, t) => a + L.treePredict(t, p.x), 0) > 4.5 ? 1 : 0) !== p.y).length / te.length;
  assert.ok(Math.abs(curve[8] - direct) < 1e-12);
  const tt = L.forestTable(f.trees, tr.map((p) => p.x)), oob = L.oobErrCurve(tt, f.inBag, tr.map((p) => p.y));
  assert.ok(oob.every((v) => Number.isNaN(v) || (v >= 0 && v <= 1)));
  assert.ok(f.inBag.every((seen) => seen.some((v) => !v)));
});

test("the variance of an average of correlated variables floors at rho * sigma^2", () => {
  assert.strictEqual(L.avgVariance(1, 0, 4), 0.25);
  assert.ok(Math.abs(L.avgVariance(1, 0.5, 100) - 0.505) < 1e-12);
  assert.ok(Math.abs(L.avgVariance(2, 0.3, 1e9) - 0.6) < 1e-6);
});

test("majority vote of independent models: the binomial tails for 11, 21 and 121 models", () => {
  const near = (a, b, tol) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);
  near(L.majorityWrong(11, 0.3), 0.078225, 1e-6);
  near(L.majorityWrong(21, 0.3), 0.026390, 1e-6);
  near(L.majorityWrong(121, 0.3), 0.0000020847, 1e-9);
  near(L.majorityWrong(11, 0.49), 0.472948, 1e-6);
  near(L.majorityWrong(121, 0.49), 0.412750, 1e-6);
  near(L.majorityWrong(10001, 0.49), 0.022731, 1e-6);
  near(L.majorityWrong(3, 0.3), 0.216, 1e-12);
  near(L.majorityWrong(1, 0.3), 0.3, 1e-12);
  assert.ok(L.majorityWrong(21, 0.6) > 0.6);
});

test("shared errors: the pmf sums to 1, keeps each model's error rate, and shared = 1 is one model", () => {
  for (const [N, e, s] of [[21, 0.3, 0], [21, 0.3, 0.4], [7, 0.45, 1]]) {
    const p = L.voteErrorsPmf(N, e, s);
    assert.ok(Math.abs(p.reduce((a, b) => a + b, 0) - 1) < 1e-12);
    assert.ok(Math.abs(p.reduce((a, v, k) => a + v * k, 0) / N - e) < 1e-12);
  }
  assert.ok(Math.abs(L.majorityWrong(21, 0.3, 1) - 0.3) < 1e-12);
  assert.ok(Math.abs(L.majorityWrong(21, 0.3, 0.5) - (0.15 + 0.5 * L.majorityWrong(21, 0.3))) < 1e-12);
});

test("fitStump: zero error on a threshold rule, and never above 1/2", () => {
  const pts = [0.1, 0.2, 0.3, 0.6, 0.7].map((v, i) => ({ x: [v, 1 - v], y: i < 3 ? -1 : 1 }));
  const st = L.fitStump(pts, pts.map(() => 0.2));
  assert.ok(st.err < 1e-12);
  assert.ok(pts.every((p) => L.stumpPredict(st, p.x) === p.y));
  const r = L.rng(5);
  for (let k = 0; k < 20; k++) {
    const q = Array.from({ length: 15 }, () => ({ x: [r(), r()], y: r() < 0.5 ? 1 : -1 }));
    const w = q.map(() => r()), tot = w.reduce((a, b) => a + b, 0);
    assert.ok(L.fitStump(q, w.map((v) => v / tot)).err <= 0.5 + 1e-12);
  }
});

test("adaboost: alpha formula, the last stump scores exactly 1/2 on the new weights, and the training-error bound", () => {
  const r = L.rng(3);
  const pts = Array.from({ length: 30 }, () => {
    const x = [r(), r()];
    return { x, y: (x[0] - 0.5) ** 2 + (x[1] - 0.5) ** 2 < 0.09 ? 1 : -1 };
  });
  const rounds = L.adaboost(pts, 15);
  let bound = 1;
  rounds.forEach((q, k) => {
    assert.ok(Math.abs(q.w.reduce((a, b) => a + b, 0) - 1) < 1e-12);
    assert.ok(Math.abs(q.alpha - 0.5 * Math.log((1 - q.eps) / q.eps)) < 1e-12);
    if (k > 0) {
      const prev = rounds[k - 1];
      const e = q.w.reduce((a, w, i) => a + (prev.miss[i] ? w : 0), 0);
      assert.ok(Math.abs(e - 0.5) < 1e-9, `round ${k + 1}: ${e}`);
    }
    bound *= 2 * Math.sqrt(q.eps * (1 - q.eps));
    assert.ok(q.trainErr <= bound + 1e-12);
    const direct = pts.filter((p) => Math.sign(L.boostScore(rounds, k + 1, p.x)) !== p.y).length / pts.length;
    assert.strictEqual(direct, q.trainErr);
  });
});

test("1-D regression trees: at most 2^depth leaves, and deep enough fits distinct points exactly", () => {
  const xs = [0.1, 0.4, 0.2, 0.9, 0.7, 0.5, 0.3, 0.8], ys = [1, 3, 2, -1, 0, 5, 2, 4];
  for (const d of [0, 1, 2, 3]) assert.ok(L.fitRegTree1d(xs, ys, d).vals.length <= 2 ** d);
  const t = L.fitRegTree1d(xs, ys, xs.length);
  xs.forEach((x, i) => assert.ok(Math.abs(L.regTreePredict(t, x) - ys[i]) < 1e-12));
  const stump = L.fitRegTree1d([0, 1, 2, 3], [0, 0, 10, 10], 1);
  assert.deepStrictEqual(stump, { cuts: [1.5], vals: [0, 10] });
});

test("gradient boosting: starts at the mean, residuals are the negative gradient, training error never rises", () => {
  const r = L.rng(9);
  const xs = Array.from({ length: 40 }, () => r()), ys = xs.map((x) => Math.sin(6 * x) + 0.3 * (r() - 0.5));
  const mean = ys.reduce((a, b) => a + b, 0) / ys.length;
  const m = L.gradBoost1d(xs, ys, 25, { depth: 2, eta: 1 });
  assert.ok(Math.abs(m.f0 - mean) < 1e-12);
  assert.ok(Math.abs(m.resid[0].reduce((a, b) => a + b, 0)) < 1e-9);
  // -d/dF of (1/2)(y - F)^2 is y - F
  const F3 = xs.map((x) => L.boostPredict1d(m, 3, x));
  m.resid[3].forEach((v, i) => assert.ok(Math.abs(v - (ys[i] - F3[i])) < 1e-12));
  let last = Infinity;
  for (let t = 0; t <= 25; t++) {
    const e = xs.reduce((a, x, i) => a + (ys[i] - L.boostPredict1d(m, t, x)) ** 2, 0);
    assert.ok(e <= last + 1e-9);
    last = e;
  }
});

test("curse of dimensionality: shell fraction and unit-ball volume", () => {
  assert.ok(Math.abs(L.shellFraction(100, 0.05) - (1 - 0.95 ** 100)) < 1e-15);
  assert.ok(L.shellFraction(1, 0.1) - 0.1 < 1e-15);
  assert.ok(Math.abs(L.unitBallVolume(2) - Math.PI) < 1e-12);
  assert.ok(Math.abs(L.unitBallVolume(3) - (4 * Math.PI) / 3) < 1e-12);
  assert.ok(Math.abs(L.unitBallVolume(4) - Math.PI ** 2 / 2) < 1e-12);
  const v = Array.from({ length: 30 }, (_, d) => L.unitBallVolume(d + 1));
  assert.strictEqual(v.indexOf(Math.max(...v)) + 1, 5);
});

test("PCA in 2-D: variance plus reconstruction error is constant, extremes at the eigenvectors", () => {
  const r = L.rng(19);
  const pts = L.center2(L.gaussCloud2(60, { sx: 2, sy: 0.6, angle: 0.6 }, r));
  const { l1, l2, theta } = L.eig2(L.cov2(pts));
  for (let k = 0; k < 36; k++) {
    const s = L.projStats2(pts, (k * Math.PI) / 36);
    assert.ok(Math.abs(s.variance + s.error - s.total) < 1e-9);
    assert.ok(s.variance <= l1 + 1e-9 && s.variance >= l2 - 1e-9);
  }
  const top = L.projStats2(pts, theta);
  assert.ok(Math.abs(top.variance - l1) < 1e-9 && Math.abs(top.error - l2) < 1e-9);
});

test("Fisher direction maximizes J and beats the mean difference on tilted classes", () => {
  const r = L.rng(4);
  const A = L.gaussCloud2(40, { sx: 2, sy: 0.4, angle: Math.PI / 4, m: [-1, 0] }, r);
  const B = L.gaussCloud2(40, { sx: 2, sy: 0.4, angle: Math.PI / 4, m: [1, 0] }, r);
  const { theta, meanTheta } = L.fisherDirection2(A, B);
  const best = L.fisherStats2(A, B, theta).J;
  for (let k = 0; k < 180; k++) assert.ok(L.fisherStats2(A, B, (k * Math.PI) / 180).J <= best + 1e-9);
  assert.ok(L.fisherStats2(A, B, meanTheta).J < best);
});

test("SVD by the Gram matrix: full rank reproduces X, the error is the sum of dropped sigma^2", () => {
  const r = L.rng(7), h = 9, w = 5, X = Array.from({ length: h * w }, () => r());
  const s = L.svdByGram(X, h, w);
  const full = L.rankK(s, h, w, w);
  X.forEach((x, i) => assert.ok(Math.abs(full[i] - x) < 1e-8));
  for (let k = 0; k <= w; k++) {
    const Xk = L.rankK(s, h, w, k);
    const err = X.reduce((t, x, i) => t + (x - Xk[i]) ** 2, 0);
    const tail = s.sigma.slice(k).reduce((t, v) => t + v * v, 0);
    assert.ok(Math.abs(err - tail) < 1e-8);
  }
  assert.strictEqual(L.svdStorage(3224, 4867, 193) < 0.1 * 3224 * 4867, true);
  assert.strictEqual(L.svdStorage(3224, 4867, 194) < 0.1 * 3224 * 4867, false);
});

test("MDS by SMACOF: stress never rises, a city map is recovered, four equidistant points are not", () => {
  const C = [[40.71, -74.01], [34.05, -118.24], [41.88, -87.63], [29.76, -95.37], [47.61, -122.33], [25.76, -80.19]];
  const D = C.map((a) => C.map((b) => L.haversineKm(a, b) / 1000));
  const r = L.rng(3);
  let Z = C.map(() => [4 * (r() - 0.5), 4 * (r() - 0.5)]), last = Infinity;
  for (let t = 0; t < 100; t++) {
    const s = L.mdsStress(D, Z);
    assert.ok(s <= last + 1e-12);
    last = s;
    Z = L.mdsStep(D, Z);
  }
  assert.ok(L.mdsStress(D, Z) < 1e-3);
  // a mirror image and a shift fit the distances exactly as well
  const flipped = Z.map(([x, y]) => [-x + 7, y - 2]);
  assert.ok(Math.abs(L.mdsStress(D, flipped) - L.mdsStress(D, Z)) < 1e-12);
  const T = [[0, 1, 1, 1], [1, 0, 1, 1], [1, 1, 0, 1], [1, 1, 1, 0]];
  for (const seed of [1, 2, 3]) {
    const q = L.rng(seed);
    let W = T.map(() => [q() - 0.5, q() - 0.5]);
    for (let t = 0; t < 400; t++) W = L.mdsStep(T, W);
    assert.ok(L.mdsStress(T, W) > 0.028);
  }
});

test("SNE neighbour distributions: perplexity counts neighbours, sigma adapts to density", () => {
  const u = new Float64Array(9).fill(1 / 8);
  u[0] = 0;
  assert.ok(Math.abs(L.perplexity(u) - 8) < 1e-12);
  const r = L.rng(5);
  const pts = [...L.gaussCloud2(15, { sx: 0.4, sy: 0.4, m: [-1.5, 0] }, r), ...L.gaussCloud2(10, { sx: 1.2, sy: 1.2, m: [1.5, 0.5] }, r), [3.8, -2.6]];
  const D2 = L.sqDists(pts);
  for (const i of [0, 20, 25]) {
    const s = L.sigmaForPerplexity(D2[i], i, 5);
    assert.ok(Math.abs(L.perplexity(L.condP(D2[i], i, s)) - 5) < 1e-6);
    const p = L.condP(D2[i], i, s);
    assert.strictEqual(p[i], 0);
    assert.ok(Math.abs(p.reduce((a, b) => a + b, 0) - 1) < 1e-12);
  }
  assert.ok(L.sigmaForPerplexity(D2[25], 25, 5) > L.sigmaForPerplexity(D2[0], 0, 5));
});

test("t-SNE: P is symmetric and sums to 1, gradients match finite differences of KL(P || Q)", () => {
  const r = L.rng(8);
  const { X } = L.gaussClusters(3, 6, 5, 2, r);
  const { P } = L.jointP(X, 4);
  let tot = 0;
  P.forEach((row, i) => row.forEach((v, j) => { tot += v; assert.ok(Math.abs(v - P[j][i]) < 1e-15); }));
  assert.ok(Math.abs(tot - 1) < 1e-12);
  const Z = X.map(() => [r() - 0.5, r() - 0.5]);
  for (const k of ["g", "t"]) {
    const g = L.tsneGrad(P, Z, k), h = 1e-6;
    for (const [i, c] of [[0, 0], [5, 1], [11, 0]]) {
      const up = Z.map((z) => z.slice()), dn = Z.map((z) => z.slice());
      up[i][c] += h; dn[i][c] -= h;
      const fd = (L.klPQ(P, up, k) - L.klPQ(P, dn, k)) / (2 * h);
      assert.ok(Math.abs(fd - g[i][c]) < 1e-5 * Math.max(1, Math.abs(fd)));
    }
  }
});

test("a linear autoencoder with a one-number bottleneck learns the top principal direction", () => {
  const r = L.rng(19);
  const pts = L.center2(L.gaussCloud2(40, { sx: 2, sy: 0.7, angle: 0.55 }, r));
  const { l2, theta } = L.eig2(L.cov2(pts));
  const h = L.trainLinearAE(pts, { steps: 300, lr: 0.05 });
  const { w1, w2, loss } = h[h.length - 1];
  let a = Math.atan2(w2[1], w2[0]);
  if (a < 0) a += Math.PI;
  assert.ok(Math.abs(a - theta) < 1e-4);
  assert.ok(Math.abs(loss - l2) < 1e-6);
  assert.ok(Math.abs(w1[0] * w2[0] + w1[1] * w2[1] - 1) < 1e-4);
  // the figure's start, w2 beside the least-spread direction, also ends on the top eigenvector
  const g = L.trainLinearAE(pts, { steps: 300, lr: 0.03, w1: [0.1, 0.25], w2: [-0.5, 0.75] });
  const end = g[g.length - 1];
  let b = Math.atan2(end.w2[1], end.w2[0]);
  if (b < 0) b += Math.PI;
  assert.ok(Math.abs(b - theta) < 1e-3 && Math.abs(end.loss - l2) < 1e-5);
});

test("k-means: each half-step never raises L, the update puts centres at cluster means, and it stops", () => {
  const r = L.rng(21);
  const X = [...L.gaussCloud2(25, { sx: 0.7, sy: 0.7, m: [-3, 0] }, r), ...L.gaussCloud2(25, { sx: 0.6, sy: 0.6, m: [2.5, 2] }, r), ...L.gaussCloud2(25, { sx: 0.6, sy: 0.6, m: [2.5, -2] }, r)];
  const rr = L.rng(5);
  for (let t = 0; t < 50; t++) {
    const h = L.runKmeans(X, L.pickCentres(X, 3, rr));
    const ls = h.filter((s) => s.loss != null).map((s) => s.loss);
    for (let k = 1; k < ls.length; k++) assert.ok(ls[k] <= ls[k - 1] + 1e-9);
    const end = h[h.length - 1];
    assert.deepStrictEqual(L.kmeansAssign(X, end.M), end.r);
    end.M.forEach((m, k) => {
      const pts = X.filter((_, n) => end.r[n] === k);
      if (pts.length) assert.ok(Math.hypot(m[0] - L.mean2(pts)[0], m[1] - L.mean2(pts)[1]) < 1e-12);
    });
  }
  // the figure's bad start: two centres in one blob, one between the other two, stuck at L = 262.3
  const bad = L.runKmeans(X, [[-3.5, 0.3], [-2.5, -0.3], [2.5, 0]]);
  const good = L.runKmeans(X, [[-3, 0], [2.5, 2], [2.5, -2]]);
  assert.ok(Math.abs(bad[bad.length - 1].loss - 262.3) < 0.05);
  assert.ok(good[good.length - 1].loss < 66);
});

test("agglomerative: the eight-point example splits into rows by single link and columns by complete link", () => {
  const P = [[0, 2], [1, 2], [0, 0], [1, 0], [2.5, 2], [3.5, 2], [2.5, 0], [3.5, 0]];
  const single = L.agglomerate(P, "single"), complete = L.agglomerate(P, "complete");
  assert.deepStrictEqual(L.cutTree(single, 8, 2), [0, 0, 1, 1, 0, 0, 1, 1]);
  assert.deepStrictEqual(L.cutTree(complete, 8, 2), [0, 0, 0, 0, 1, 1, 1, 1]);
  for (const m of [single, complete, L.agglomerate(P, "average")]) {
    assert.strictEqual(m.length, 7);
    for (let k = 1; k < m.length; k++) assert.ok(m[k].h >= m[k - 1].h - 1e-12);
    assert.strictEqual(new Set(L.cutTree(m, 8, 8)).size, 8);
    assert.strictEqual(new Set(L.cutTree(m, 8, 1)).size, 1);
    const { order } = L.dendrogramLayout(m, 8);
    assert.deepStrictEqual([...order].sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
  }
  assert.ok(Math.abs(single[6].h - 2) < 1e-12 && Math.abs(complete[6].h - Math.hypot(3.5, 2)) < 1e-12);
});

test("Gaussian mixtures: the ML fit, contours, posteriors and EM on the note's figures", () => {
  // mvnFit on the practice example: mean (1, 1), covariance diag(2/3, 2)
  const f = L.mvnFit([[0, 0], [2, 0], [1, 3]]);
  assert.ok(Math.abs(f.mu[0] - 1) < 1e-12 && Math.abs(f.mu[1] - 1) < 1e-12);
  assert.ok(Math.abs(f.cov[0][0] - 2 / 3) < 1e-12 && Math.abs(f.cov[0][1]) < 1e-12 && Math.abs(f.cov[1][1] - 2) < 1e-12);
  // the log density matches gauss2Pdf, and every contour point has quadratic form r^2
  const cov = L.covFromEig(1, 0.25, 0.6), mu = [0.3, -0.2];
  const pdf = L.gauss2Pdf(mu, cov);
  for (const x of [[0, 0], [1, 2], [-1, 0.5]]) assert.ok(Math.abs(Math.exp(L.mvnLogPdf(x, mu, cov)) - pdf(x[0], x[1])) < 1e-12);
  const [[a, b], [, d]] = cov, det = a * d - b * b;
  for (const r of [1, 2, 3]) for (const [x, y] of L.mvnContour(mu, cov, r, 24)) {
    const u = x - mu[0], v = y - mu[1];
    assert.ok(Math.abs((d * u * u - 2 * b * u * v + a * v * v) / det - r * r) < 1e-9);
  }
  // the geyser fit: EM never lowers ln p, ends at -1128.8 against -1290.5 for one Gaussian
  const X = L.geyserData();
  assert.strictEqual(X.length, 272);
  let prev = -Infinity;
  for (const it of [1, 2, 5, 20, 200]) { const m = L.gmmFitEM(X, L.GEYSER_START, it); assert.ok(m.ll >= prev - 1e-9); prev = m.ll; }
  const two = L.gmmFitEM(X, L.GEYSER_START);
  assert.ok(Math.abs(two.ll + 1128.8) < 0.05);
  assert.ok(Math.abs(L.gmmLogLik(X, { pi: [1], comps: [L.mvnFit(X)] }) + 1290.5) < 0.05);
  // the marked eruption: nearest centre is the long one, posterior gives it to the short one
  const post = L.gmmPosterior([2.2, 75], two);
  assert.ok(Math.abs(post[0] + post[1] - 1) < 1e-12 && post[0] > 0.998);
  const dist = two.comps.map((c) => Math.hypot(2.2 - c.mu[0], 75 - c.mu[1]));
  assert.ok(Math.abs(dist[0] - 20.8) < 0.05 && Math.abs(dist[1] - 5.1) < 0.05);
  // three overlapping groups: 26 of 220 points have no component above 0.9
  const Y = L.threeGroups(), m3 = L.gmmFitEM(Y, L.THREE_START, 500);
  assert.strictEqual(Y.map((y) => L.gmmPosterior(y, m3)).filter((p) => Math.max(...p) < 0.9).length, 26);
  // Student-t: nu = 1 is the Cauchy, and large nu approaches the Gaussian
  assert.ok(Math.abs(L.studentT(0, 1) - 1 / Math.PI) < 1e-12 && Math.abs(L.studentT(2, 1) - 1 / (5 * Math.PI)) < 1e-12);
  assert.ok(Math.abs(L.studentT(1, 1e6) - Math.exp(-0.5) / Math.sqrt(2 * Math.PI)) < 1e-6);
});

test("binomial upper tail by the incomplete beta matches direct sums, and holds at ten million models", () => {
  const brute = (N, m, e) => { let p = 0; for (let k = m; k <= N; k++) p += L.binomPmf(N, k, e); return p; };
  for (const N of [1, 2, 7, 21, 120, 1001]) {
    for (const e of [0.05, 0.3, 0.49, 0.5, 0.51, 0.9]) {
      for (const m of [0, 1, Math.floor(N / 2) + 1, N, N + 1]) {
        const a = L.binomUpperTail(N, m, e), b = Math.min(1, brute(N, Math.max(0, m), e));
        assert.ok(Math.abs(a - b) <= 1e-10 * Math.max(b, 1e-300) + 1e-14, `N=${N} m=${m} e=${e}: ${a} vs ${b}`);
      }
    }
  }
  // exactly one half: an odd vote is wrong half the time at every N (log-gamma at 1e7 limits this to ~1e-8)
  for (const N of [1, 101, 100001, 10000001]) assert.ok(Math.abs(L.majorityWrong(N, 0.5) - 0.5) < 1e-7);
  // 49.9% and 50.1% around a million models (normal approximation: Phi(-2) = 0.02275)
  assert.ok(Math.abs(L.majorityWrong(1000001, 0.499) - 0.0227) < 2e-4);
  assert.ok(Math.abs(L.majorityWrong(1000001, 0.501) - 0.9773) < 2e-4);
  assert.ok(L.majorityWrong(10000001, 0.499) < 1e-9);
});

test("vote share bars: total mass 1, no bar straddles one half, and the wrong bars hold the vote's error", () => {
  for (const [N, e, s] of [[1, 0.3, 0], [21, 0.3, 0], [21, 0.3, 0.4], [151, 0.49, 0], [10001, 0.499, 0], [1000001, 0.499, 0], [1000001, 0.5, 0], [1000001, 0.3, 0], [10000001, 0.501, 0.2]]) {
    const { bars, lo, hi } = L.voteShareBars(N, e, s);
    assert.ok(lo <= 0.5 && hi >= 0.5, "the window always shows one half");
    const tot = bars.reduce((t, b) => t + b.mass, 0);
    assert.ok(Math.abs(tot - 1) < 1e-8, `N=${N} total ${tot}`);
    const wrong = bars.filter((b) => b.wrong).reduce((t, b) => t + b.mass, 0);
    assert.ok(Math.abs(wrong - L.majorityWrong(N, e, s)) < 1e-8);
    for (const b of bars) assert.ok(b.wrong ? b.lo >= 0.5 - 0.5 / N : b.hi <= 0.5 + 0.5 / N);
  }
});

test("siamese encoder: gradient matches finite differences, pull-only collapses, pull and push keeps images apart", () => {
  const V = L.sslViews(3);
  assert.strictEqual(V.length, 12);
  for (const push of [false, true]) {
    const W0 = [[0.55, 0.15, 0.6], [-0.1, 0.5, -0.55]], lr = 1e-4;
    const W1 = L.trainSiamese(V, { steps: 1, lr, push, W0 })[1].W;
    const f = (W) => { const l = L.sslLosses(W, V); return l.sim + (push ? l.dsim : 0); };
    for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) {
      const h = 1e-6, Wp = W0.map((x) => x.slice()), Wm = W0.map((x) => x.slice());
      Wp[r][k] += h; Wm[r][k] -= h;
      const num = (f(Wp) - f(Wm)) / (2 * h), ana = (W0[r][k] - W1[r][k]) / lr;
      assert.ok(Math.abs(num - ana) < 1e-5 * Math.max(1, Math.abs(num)), `push=${push} W[${r}][${k}]: ${num} vs ${ana}`);
    }
  }
  const pull = L.trainSiamese(V, { push: false }), both = L.trainSiamese(V, { push: true });
  // the figure's numbers: start, end of pull-only, end of pull and push
  assert.ok(Math.abs(pull[0].spread - 0.791) < 5e-4 && Math.abs(pull[0].expo - 0.814) < 5e-4);
  assert.ok(pull[300].spread < 0.02 && pull[300].sim < 1e-4 && pull[300].dsim > 0.95);
  assert.ok(Math.abs(both[300].spread - 0.672) < 5e-4 && Math.abs(both[300].expo - 0.101) < 5e-4);
  // with the push, the two views of an image end closer than any two different images
  const Z = V.map((v) => L.sslEncode(both[300].W, v.x));
  let maxSame = 0, minDiff = Infinity;
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
    const d = Math.hypot(Z[i][0] - Z[j][0], Z[i][1] - Z[j][1]);
    if (V[i].img === V[j].img) maxSame = Math.max(maxSame, d); else minDiff = Math.min(minDiff, d);
  }
  assert.ok(maxSame < minDiff, `${maxSame} vs ${minDiff}`);
});

test("InfoNCE: probabilities sum to 1, uniform similarities give log(2N - 1), low temperature favours the hardest negative", () => {
  const negs = [0.6, 0.3, 0.1, 0, -0.2, -0.5];
  for (const t of [0.05, 0.1, 0.5, 1, 2]) {
    const r = L.infonce(0.8, negs, t);
    assert.ok(Math.abs(r.p.reduce((a, b) => a + b, 0) - 1) < 1e-12);
    assert.ok(Math.abs(r.loss + Math.log(r.p[0])) < 1e-12);
  }
  // a collapsed encoder: every similarity 1, so the loss is log of the number of candidates
  assert.ok(Math.abs(L.infonce(1, Array(510).fill(1), 0.1).loss - Math.log(511)) < 1e-12);
  const t1 = L.infonce(0.8, negs, 1), t01 = L.infonce(0.8, negs, 0.1);
  assert.ok(Math.abs(t1.loss - 1.389) < 5e-4 && Math.abs(t01.loss - 0.134) < 5e-4);
  // share of the push on the hardest negative, among negatives only
  const share = (r) => r.p[1] / r.p.slice(1).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(share(t1) - 0.272) < 5e-3 && share(t01) > 0.94);
});
