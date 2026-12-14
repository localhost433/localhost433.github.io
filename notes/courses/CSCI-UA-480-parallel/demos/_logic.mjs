/* CSCI-UA-480 figure logic. Plain ESM, no DOM, no React: the browser imports it
   as @course/logic and _logic.test.js imports it under node. Each figure's
   component owns state and drawing; the rules it animates live here, so the
   numbers the note quotes are the numbers the tests check. */

/* ---- issue slots: pipelining, superscalar and hardware multithreading ----
   Note 02. A thread's program is a loop of tokens:
     n (a number)   a group of n independent instructions, which can issue in
                    the same cycle if there are free slots; the next group
                    depends on this one, so it starts the cycle after
     { wait: k }    a short stall (a dependency): the next group waits k cycles
     { miss: k }    a long stall (a load from main memory), also k cycles
   Coarse-grained multithreading treats the two stalls differently, which is the
   only reason they are separate. */

// Four threads with similar parallelism and a 6-cycle memory miss each. With one
// thread far richer than the rest, "superscalar" (which only ever runs thread A)
// outscored coarse-grained multithreading for reasons that had nothing to do with
// the technique; the test on the default workload pins the expected ordering.
export const ISSUE_PROGRAMS = [
  [3, { wait: 1 }, 2, 4, { miss: 6 }, 2, 3, 1],
  [2, 3, { miss: 6 }, 2, { wait: 1 }, 3, 1],
  [3, 1, { wait: 1 }, 2, { miss: 6 }, 3, 2],
  [2, { wait: 1 }, 3, 2, { miss: 6 }, 1, 3],
];

/* A hardware thread: its program, where it is in it, and when it can next issue.
   It knows nothing about scheduling policy; policies only ask whether it is ready
   and tell it how many instructions they took from it. */
class HwThread {
  constructor(prog) {
    this.prog = prog; this.pc = 0; this.left = prog[0]; this.readyAt = 0; this.stall = null;
  }
  ready(c) { return this.readyAt <= c; }
  // Take k instructions from the current group in cycle c.
  take(k, c) {
    this.left -= k;
    if (this.left === 0) this.finishGroup(c);
  }
  // The group is done: move to the next one, honouring a stall token if there is one.
  finishGroup(c) {
    let pc = (this.pc + 1) % this.prog.length;
    let readyAt = c + 1, stall = null;
    const tok = this.prog[pc];
    if (typeof tok === "object") {
      const k = tok.miss != null ? tok.miss : tok.wait;
      readyAt = c + 1 + k;
      stall = tok.miss != null ? "miss" : "wait";
      pc = (pc + 1) % this.prog.length;
    }
    this.pc = pc; this.left = this.prog[pc]; this.readyAt = readyAt; this.stall = stall;
  }
}

/* An issue policy decides, cycle by cycle, which threads fill the core's slots.
   The four schemes differ only in `fill`; everything else (the grid, the waste
   counts) is shared, so a fifth scheme is one more subclass and one table entry. */
class IssuePolicy {
  static usesOneThread = false;
  constructor(threads, width) { this.threads = threads; this.width = width; this.switchCycles = []; }
  issue(i, k, col, c) {
    for (let j = 0; j < k; j++) col.push(i);
    this.threads[i].take(k, c);
  }
  // Fill `col` with the ids of the threads that issue in cycle c.
  fill(c, col) { throw new Error("IssuePolicy.fill is abstract"); }
}

// One thread, as wide as its ready group allows.
class Superscalar extends IssuePolicy {
  static usesOneThread = true;
  fill(c, col) {
    const th = this.threads[0];
    if (th.ready(c)) this.issue(0, Math.min(this.width, th.left), col, c);
  }
}

// Switch after every cycle, round robin, skipping stalled threads.
class FineGrained extends IssuePolicy {
  last = -1;
  fill(c, col) {
    const T = this.threads.length;
    for (let off = 0; off < T; off++) {
      const i = (this.last + 1 + off) % T;
      if (this.threads[i].ready(c)) { this.issue(i, Math.min(this.width, this.threads[i].left), col, c); this.last = i; return; }
    }
  }
}

// Stay on one thread; switch only when it waits on a miss, and pay for the switch.
class CoarseGrained extends IssuePolicy {
  cur = 0; switchUntil = -1;
  constructor(threads, width, { switchPenalty = 1 } = {}) { super(threads, width); this.switchPenalty = switchPenalty; }
  fill(c, col) {
    if (c < this.switchUntil) { this.switchCycles.push(c); return; }
    const th = this.threads[this.cur];
    if (th.ready(c)) { this.issue(this.cur, Math.min(this.width, th.left), col, c); return; }
    if (th.stall !== "miss") return;   // short stalls are not worth a switch
    const T = this.threads.length;
    for (let off = 1; off < T; off++) {
      const j = (this.cur + off) % T;
      if (!this.threads[j].ready(c)) continue;
      this.cur = j;
      this.switchUntil = c + this.switchPenalty;
      if (this.switchPenalty === 0) this.issue(j, Math.min(this.width, this.threads[j].left), col, c);
      else this.switchCycles.push(c);
      return;
    }
  }
}

// Fill the cycle's slots from every ready thread, priority rotating.
class Smt extends IssuePolicy {
  fill(c, col) {
    const T = this.threads.length;
    let free = this.width;
    for (let off = 0; off < T && free > 0; off++) {
      const i = (c + off) % T;
      if (!this.threads[i].ready(c)) continue;
      const k = Math.min(free, this.threads[i].left);
      this.issue(i, k, col, c);
      free -= k;
    }
  }
}

const ISSUE_POLICIES = { superscalar: Superscalar, fine: FineGrained, coarse: CoarseGrained, smt: Smt };
export const ISSUE_TECHNIQUES = Object.keys(ISSUE_POLICIES);

export function issueSchedule(technique, {
  programs = ISSUE_PROGRAMS, threads = 4, width = 4, cycles = 16, switchPenalty = 1,
} = {}) {
  const Policy = ISSUE_POLICIES[technique];
  if (!Policy) throw new Error("unknown technique: " + technique);
  const T = Policy.usesOneThread ? 1 : Math.min(threads, programs.length);
  const policy = new Policy(programs.slice(0, T).map((prog) => new HwThread(prog)), width, { switchPenalty });

  const grid = [];
  for (let c = 0; c < cycles; c++) {
    const col = [];
    policy.fill(c, col);
    while (col.length < width) col.push(null);
    grid.push(col);
  }
  return { grid, switchCycles: policy.switchCycles, ...slotStats(grid, width, programs.length) };
}

/* Two kinds of unused slot: every slot of a cycle in which nothing issued, and the
   slots left over in a cycle that issued something. Multithreading attacks the
   first kind; only issuing from several threads in one cycle attacks the second. */
function slotStats(grid, width, nThreads) {
  const cycles = grid.length;
  let filled = 0, wasteEmptyCycles = 0, wasteLeftover = 0, maxThreadsPerCycle = 0;
  const perThread = Array.from({ length: nThreads }, () => 0);
  for (const col of grid) {
    const used = col.filter((v) => v !== null);
    filled += used.length;
    if (used.length === 0) wasteEmptyCycles += width; else wasteLeftover += width - used.length;
    maxThreadsPerCycle = Math.max(maxThreadsPerCycle, new Set(used).size);
    for (const v of used) perThread[v] += 1;
  }
  return { filled, utilization: filled / (width * cycles), ipc: filled / cycles, maxThreadsPerCycle, perThread,
           wasteEmptyCycles, wasteLeftover };
}

/* ---- the race on x += my_val (note 04) ----
   Each thread runs compute, load, add, store; with the lock, lock and unlock
   bracket the three memory steps. Pacheco and Malensek's example: x starts at 0, thread 0
   computes 7 and thread 1 computes 19, so the right answer is 26. */

export const RACE_OPS = ["compute", "load", "add", "store"];
export const RACE_OPS_LOCKED = ["compute", "lock", "load", "add", "store", "unlock"];

export function raceInit({ x0 = 0, vals = [7, 19], useLock = false } = {}) {
  return {
    x: x0, x0, lock: null, useLock,
    threads: vals.map((val) => ({ val, pc: 0, reg: null, myVal: null, done: false })),
    log: [],
  };
}

export const raceOps = (s) => (s.useLock ? RACE_OPS_LOCKED : RACE_OPS);

export function raceNextOp(s, tid) {
  const th = s.threads[tid];
  return th.done ? null : raceOps(s)[th.pc];
}

export function raceCanStep(s, tid) {
  const op = raceNextOp(s, tid);
  if (op === null) return false;
  return !(op === "lock" && s.lock !== null && s.lock !== tid);
}

export function raceStep(s, tid) {
  if (!raceCanStep(s, tid)) return s;
  const threads = s.threads.map((t) => ({ ...t }));
  const th = threads[tid];
  const op = raceOps(s)[th.pc];
  let { x, lock } = s;
  if (op === "compute") th.myVal = th.val;
  else if (op === "lock") lock = tid;
  else if (op === "load") th.reg = x;
  else if (op === "add") th.reg = th.reg + th.myVal;
  else if (op === "store") x = th.reg;
  else if (op === "unlock") lock = null;
  th.pc += 1;
  th.done = th.pc === raceOps(s).length;
  const entry = { tid, op, x, reg: th.reg, myVal: th.myVal };
  return { ...s, x, lock, threads, log: [...s.log, entry] };
}

export function raceRun(s, order) {
  return order.reduce((acc, tid) => raceStep(acc, tid), s);
}

/* The update is lost exactly when the two load..store windows overlap: each thread
   loads x before the other has stored it. That is decided at the second load, long
   before the final store makes it visible, so the stepper can say so at that moment. */
export function raceDoomed(s) {
  const at = (tid, op) => { const i = s.log.findIndex((e) => e.tid === tid && e.op === op); return i < 0 ? Infinity : i; };
  const l0 = at(0, "load"), l1 = at(1, "load"), s0 = at(0, "store"), s1 = at(1, "store");
  return l0 !== Infinity && l1 !== Infinity && l0 < s1 && l1 < s0;
}

// Small seeded PRNG so a "random order" run is reproducible in tests.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A fair random scheduler: at every step, each thread that can move is equally likely.
export function raceRandomRun(opts = {}, rng = Math.random) {
  let s = raceInit(opts);
  for (;;) {
    const movable = s.threads.map((_, i) => i).filter((i) => raceCanStep(s, i));
    if (!movable.length) return s;
    s = raceStep(s, movable[Math.floor(rng() * movable.length)]);
  }
}

/* The exact probability that the fair random scheduler loses an update. It is not
   60/70: that fraction counts interleavings as equally likely, and a coin-flip
   scheduler does not produce them equally often (it reaches the serial orders, for
   instance, with probability 1/16 each rather than 1/70). */
export function raceFailureProbability(opts = {}) {
  const start = raceInit(opts);
  const expected = start.x0 + start.threads.reduce((a, t) => a + t.val, 0);
  return (function P(s) {
    const movable = s.threads.map((_, i) => i).filter((i) => raceCanStep(s, i));
    if (!movable.length) return s.x !== expected ? 1 : 0;
    return movable.reduce((a, i) => a + P(raceStep(s, i)), 0) / movable.length;
  })(start);
}

export function raceEnumerate(opts = {}) {
  const outcomes = {};
  let total = 0;
  (function walk(s) {
    const movable = s.threads.map((_, i) => i).filter((i) => raceCanStep(s, i));
    if (movable.length === 0) {
      if (s.threads.every((t) => t.done)) { total += 1; outcomes[s.x] = (outcomes[s.x] || 0) + 1; }
      return;
    }
    for (const i of movable) walk(raceStep(s, i));
  })(raceInit(opts));
  return { total, outcomes };
}

/* ---- LaneMachine: lanes running small programs over shared memory ----
   One engine for the figures that step code a line or an instruction at a time across
   threads or processes (note 11's global sum, and the busy-waiting, lock, semaphore and
   message-passing figures built on it). A lane is a thread or a process with its own
   registers, its own locals and a pc into its program. A program is a list of Op
   objects; each Op subclass is one kind of step and knows whether it can run now
   (ready), what it does (exec), and whether its write lands at the end of the tick
   (late), which is how the notes' timing tables read: a load and a store in the same
   tick see the old value. The view (LaneWalk in _kit.jsx) only reads snapshots, so a
   new figure is a program and a schedule, not a new simulator. */

export class Op {
  // `key` names the listing line this step highlights; `say` is its caption.
  constructor(key, say) { this.key = key; this.say = say || null; this.late = false; }
  ready(_m, _lane) { return true; }
  exec(_m, _lane) { return null; }      // returns an event for the view, or null
}

// reg <- mem[addr]. Remembers the value as this lane's unstored copy of addr.
export class Load extends Op {
  constructor(key, reg, addr, say) { super(key, say); this.reg = reg; this.addr = addr; }
  exec(m, lane) {
    if (m.lostAt[this.addr] == null && m.lanes.some((o) => o !== lane && this.addr in o.holding)) m.lostAt[this.addr] = m.t;
    lane.regs[this.reg] = m.mem[this.addr];
    lane.holding[this.addr] = m.mem[this.addr];
    return { kind: "load", lane: lane.id, addr: this.addr, reg: this.reg, value: lane.regs[this.reg] };
  }
}

// reg <- a local of this lane (its stack), no shared memory involved.
export class LoadLocal extends Op {
  constructor(key, reg, local, say) { super(key, say); this.reg = reg; this.local = local; }
  exec(m, lane) { lane.regs[this.reg] = lane.locals[this.local]; return { kind: "local", lane: lane.id, reg: this.reg, value: lane.regs[this.reg] }; }
}

// mem[addr] <- reg, at the end of the tick.
export class Store extends Op {
  constructor(key, reg, addr, say) { super(key, say); this.reg = reg; this.addr = addr; this.late = true; }
  exec(m, lane) {
    m.mem[this.addr] = lane.regs[this.reg];
    delete lane.holding[this.addr];
    return { kind: "store", lane: lane.id, addr: this.addr, reg: this.reg, value: m.mem[this.addr] };
  }
}

// Private work: fn(lane, machine) changes the lane's registers or locals.
export class Compute extends Op {
  constructor(key, fn, say) { super(key, say); this.fn = fn; }
  exec(m, lane) { this.fn(lane, m); return null; }
}

// Take a lock (a mutex, or an omp critical section); waits while another lane holds it.
export class Acquire extends Op {
  constructor(key, lock, say) { super(key, say); this.lock = lock; }
  ready(m, lane) { return m.locks[this.lock] == null || m.locks[this.lock] === lane.id; }
  exec(m, lane) { m.locks[this.lock] = lane.id; return { kind: "acquire", lane: lane.id, lock: this.lock }; }
}

export class Release extends Op {
  constructor(key, lock, say) { super(key, say); this.lock = lock; this.late = true; }
  exec(m, lane) { m.locks[this.lock] = null; return { kind: "release", lane: lane.id, lock: this.lock }; }
}

// Message passing: Send appends to the (from, to) channel; Recv waits until it is non-empty.
// `from` names the local the message comes out of, for the view's arrow.
export class Send extends Op {
  constructor(key, to, fn, from) { super(key); this.to = to; this.fn = fn; this.from = from || null; this.late = true; }
  exec(m, lane) {
    const ch = `${lane.id}>${this.to}`, value = this.fn(lane);
    (m.chans[ch] = m.chans[ch] || []).push(value);
    return { kind: "send", lane: lane.id, to: this.to, from: this.from, value };
  }
}

export class Recv extends Op {
  constructor(key, from, into, say) { super(key, say); this.from = from; this.into = into; }
  ready(m, lane) { return (m.chans[`${this.from}>${lane.id}`] || []).length > 0; }
  exec(m, lane) {
    const value = m.chans[`${this.from}>${lane.id}`].shift();
    lane.locals[this.into] = value;
    return { kind: "recv", lane: lane.id, from: this.from, into: this.into, value };
  }
}

// Wait until `count` lanes have arrived (a barrier, or the join at the end of a
// parallel region). tick() calls arrive() for every moving lane before checking any,
// so lanes that arrive in the same tick all pass in that tick, whatever their order.
export class Barrier extends Op {
  constructor(key, name, count, say) { super(key, say); this.name = name; this.count = count; }
  arrive(m, lane) { (m.barriers[this.name] = m.barriers[this.name] || new Set()).add(lane.id); }
  ready(m, lane) { this.arrive(m, lane); return m.barriers[this.name].size >= this.count; }
  exec(m, lane) { return { kind: "barrier", lane: lane.id, name: this.name }; }
}

export class LaneMachine {
  // lanes: [{ name, program: [Op], regs?, locals? }]; mem: the shared variables.
  constructor({ mem = {}, lanes }) {
    this.mem = { ...mem }; this.locks = {}; this.chans = {}; this.lostAt = {}; this.barriers = {}; this.t = -1;
    this.lanes = lanes.map((l, id) => ({ id, name: l.name ?? `Thread ${id}`, program: l.program,
      regs: { ...(l.regs || {}) }, locals: { ...(l.locals || {}) }, pc: 0, holding: {}, waiting: false }));
  }

  snapshot(ran = [], events = []) {
    const copy = (o) => JSON.parse(JSON.stringify(o));
    return {
      t: this.t, mem: { ...this.mem }, locks: { ...this.locks }, chans: copy(this.chans), lostAt: { ...this.lostAt }, events,
      lanes: this.lanes.map((l, i) => ({ id: l.id, name: l.name, pc: l.pc, done: l.pc >= l.program.length, waiting: l.waiting,
        regs: { ...l.regs }, locals: { ...l.locals }, holding: { ...l.holding }, ran: ran[i] || null })),
    };
  }

  // One tick: every lane in `who` tries its next op. Early ops run in lane order, then
  // the late ones (stores, releases, sends), so reads in a tick see the old values.
  tick(who) {
    this.t += 1;
    const ran = [], events = [], late = [];
    // arrivals first (barriers), so no lane is refused for coming earlier in lane order
    for (const id of who) { const lane = this.lanes[id], op = lane.program[lane.pc]; if (op && op.arrive) op.arrive(this, lane); }
    for (const id of who) {
      const lane = this.lanes[id], op = lane.program[lane.pc];
      if (!op) continue;
      if (!op.ready(this, lane)) { lane.waiting = true; ran[id] = { key: op.key, op, waiting: true }; continue; }
      lane.waiting = false; ran[id] = { key: op.key, op, waiting: false };
      if (op.late) late.push([op, lane]); else { const e = op.exec(this, lane); if (e) events.push(e); }
      lane.pc += 1;
    }
    for (const [op, lane] of late) { const e = op.exec(this, lane); if (e) events.push(e); }
    return this.snapshot(ran, events);
  }

  // schedule: one array of lane ids per tick. Returns [before, after tick 0, ...].
  run(schedule) { const out = [this.snapshot()]; for (const who of schedule) out.push(this.tick(who)); return out; }

  // Every lane tries every tick until all are done (or nothing can move).
  runAll(max = 64) {
    const out = [this.snapshot()];
    for (let i = 0; i < max && this.lanes.some((l) => l.pc < l.program.length); i++) {
      const who = this.lanes.filter((l) => l.pc < l.program.length).map((l) => l.id);
      out.push(this.tick(who));
      if (this.lanes.every((l) => l.pc >= l.program.length || l.waiting)) {
        if (this.lanes.every((l) => l.pc >= l.program.length)) break;
        if (out.length > 3 && out.slice(-3).every((s) => s.events.length === 0 && s.lanes.every((x) => !x.ran || x.ran.waiting))) break;  // deadlock
      }
    }
    return out;
  }
}

/* ---- global_result += my_result, on a clock (note 11) ----
   The trapezoid rule's final sum, as the note's timing table: global_result starts at
   0, thread 0 has my_result = 1 and thread 1 is still computing its 2. The update is
   split the way the table splits it: load global_result, load my_result, add, store.
   Under "critical" it is bracketed by enter and exit (GOMP_critical_start / _end in
   GCC's output); thread 1 reaches enter at time 1 and waits until thread 0 has left. */

const gsumUpdate = () => [
  new Load("loadG", "d0", "global_result"),
  new LoadLocal("loadMine", "d1", "my_result"),
  new Compute("add", (l) => { l.regs.d0 = l.regs.d0 + l.regs.d1; }),
  new Store("store", "d0", "global_result"),
];

export function globalSumMachine(mode = "race", { g0 = 0, mine = [1, 2] } = {}) {
  const crit = mode === "critical";
  const wrap = (ops) => (crit ? [new Acquire("enter", "critical"), ...ops, new Release("exit", "critical")] : ops);
  return new LaneMachine({
    mem: { global_result: g0 },
    lanes: [
      { program: wrap(gsumUpdate()), locals: { my_result: mine[0] }, regs: { d0: null, d1: null } },
      { program: [new Compute("compute", (l) => { l.locals.my_result = mine[1]; }), ...wrap(gsumUpdate())],
        locals: { my_result: null }, regs: { d0: null, d1: null } },
    ],
  });
}

export const GSUM_SCHEDULES = {
  race: [[0, 1], [0, 1], [0, 1], [0, 1], [1]],
  critical: [[0, 1], [0, 1], [0, 1], [0, 1], [0, 1], [0, 1], [1], [1], [1], [1], [1], [1]],
};

/* The note 11 figure's view of a LaneMachine trace: [0] is before time 0, [k] is after
   time k - 1. Kept as its own shape so the tests read like the note's table. */
export function globalSumTrace(mode = "race", opts = {}) {
  return globalSumMachine(mode, opts).run(GSUM_SCHEDULES[mode]).map((s) => ({
    t: s.t, g: s.mem.global_result, owner: s.locks.critical ?? null, lostAt: s.lostAt.global_result ?? null, events: s.events,
    ops: s.lanes.map((l) => (l.ran ? (l.ran.waiting && l.ran.key === "enter" && s.t > 1 ? "wait" : l.ran.key) : null)),
    threads: s.lanes.map((l) => ({ mine: l.locals.my_result, d0: l.regs.d0, d1: l.regs.d1,
      holding: "global_result" in l.holding, waiting: l.waiting && !l.done })),
  }));
}

/* ---- cache coherence walkthrough (note 03) ----
   x = 2 is shared; y0 is core 0's, y1 and z1 are core 1's. Caches are
   write-back, and the protocols are write-invalidate. A line is I (no valid
   copy), S (a clean copy) or M (a dirty copy, newer than memory). Four cores,
   although only two touch x: with two, a broadcast and a targeted message look
   the same. */

export const COHERENCE_PROGRAM = [
  [{ core: 0, op: "read", dst: "y0", mul: 1, text: "y0 = x;" },
   { core: 1, op: "read", dst: "y1", mul: 3, text: "y1 = 3*x;" }],
  [{ core: 0, op: "write", value: 7, text: "x = 7;" },
   { core: 1, op: "other", text: "(not involving x)" }],
  [{ core: 0, op: "other", text: "(not involving x)" },
   { core: 1, op: "read", dst: "z1", mul: 4, text: "z1 = 4*x;" }],
];

/* A set of private write-back caches over one memory. Reads that hit and writes to
   the writer's own line work the same under every protocol; the protocols differ
   in exactly two decisions, which subclasses override (template method):
     missFetch(core)         where a read miss gets its value, and who hears about it
     invalidateOthers(core)  whom a write tells, and whose copies it invalidates
   The defaults are "no protocol": misses read memory, which may be stale, and a
   write tells nobody. */
class CacheSystem {
  constructor(cores, x0) {
    this.memory = x0;
    this.caches = Array.from({ length: cores }, () => ({ state: "I", value: null }));
  }
  others(core) { return this.caches.map((_, i) => i).filter((i) => i !== core); }
  read(core) {
    const line = this.caches[core];
    if (line.state !== "I") return { hit: true, value: line.value, from: "cache", seenBy: [] };
    const { value, from, seenBy } = this.missFetch(core);
    this.caches[core] = { state: "S", value };
    return { hit: false, value, from, seenBy };
  }
  write(core, value) {
    const seenBy = this.invalidateOthers(core);
    this.caches[core] = { state: "M", value };
    return { value, seenBy };
  }
  missFetch(core) { return { value: this.memory, from: "memory", seenBy: [] }; }
  invalidateOthers(core) { return []; }
  directorySnapshot() { return { sharers: [], owner: null }; }
  // A core holding the line modified supplies it; memory is updated on the way.
  supplyFrom(owner) {
    const value = this.caches[owner].value;
    this.memory = value;
    this.caches[owner].state = "S";
    return value;
  }
  invalidate(i) { if (this.caches[i].state !== "I") this.caches[i] = { state: "I", value: this.caches[i].value }; }
}

class NoProtocol extends CacheSystem {}

// Every miss and every write is broadcast; every other core snoops it.
class Snooping extends CacheSystem {
  missFetch(core) {
    const seenBy = this.others(core);
    const owner = this.caches.findIndex((l) => l.state === "M");
    if (owner >= 0) return { value: this.supplyFrom(owner), from: "core " + owner, seenBy };
    return { value: this.memory, from: "memory", seenBy };
  }
  invalidateOthers(core) {
    const seenBy = this.others(core);
    seenBy.forEach((i) => this.invalidate(i));
    return seenBy;
  }
}

// A directory entry records the sharers and the owner; messages go only to them.
class Directory extends CacheSystem {
  sharers = []; owner = null;
  missFetch(core) {
    let result = { value: this.memory, from: "memory", seenBy: [] };
    if (this.owner !== null && this.owner !== core) {
      const o = this.owner;
      result = { value: this.supplyFrom(o), from: "core " + o, seenBy: [o] };
      this.owner = null;
    }
    this.sharers = [...new Set([...this.sharers, core])].sort((a, b) => a - b);
    return result;
  }
  invalidateOthers(core) {
    const seenBy = this.sharers.filter((i) => i !== core);
    seenBy.forEach((i) => this.invalidate(i));
    this.sharers = [core]; this.owner = core;
    return seenBy;
  }
  directorySnapshot() { return { sharers: [...this.sharers], owner: this.owner }; }
}

const PROTOCOLS = { none: NoProtocol, snoop: Snooping, directory: Directory };
export const COHERENCE_MODES = Object.keys(PROTOCOLS);

export function coherenceWalk(mode, { cores = 4, x0 = 2 } = {}) {
  const Protocol = PROTOCOLS[mode];
  if (!Protocol) throw new Error("unknown protocol: " + mode);
  const sys = new Protocol(cores, x0);
  const vars = {};
  return COHERENCE_PROGRAM.map((row, t) => {
    const events = row.map((ins) => {
      const ev = { core: ins.core, op: ins.op, text: ins.text, hit: null, value: null, seenBy: [], from: null };
      if (ins.op === "read") {
        const r = sys.read(ins.core);
        vars[ins.dst] = ins.mul * r.value;
        return { ...ev, ...r };
      }
      if (ins.op === "write") return { ...ev, ...sys.write(ins.core, ins.value) };
      return ev;
    });
    return {
      t, events, memory: sys.memory,
      caches: sys.caches.map((l) => ({ ...l })),
      directory: sys.directorySnapshot(),
      vars: { ...vars },
    };
  });
}

/* ---- tree-structured sums (note 01's global sum, note 04's local arrays) ----
   Round r pairs thread i with thread i + 2^(r-1) for every i divisible by 2^r; the
   higher-numbered one sends and the lower one adds. Works for any p, not only
   powers of two (a thread with no partner that round just waits). */
export function treeSum(values) {
  const v = values.slice();
  const rounds = [];
  for (let step = 1; step < v.length; step *= 2) {
    const round = [];
    for (let i = 0; i + step < v.length; i += 2 * step) {
      v[i] += v[i + step];
      round.push({ from: i + step, to: i, sum: v[i] });
    }
    rounds.push(round);
  }
  return { rounds, total: v[0] };
}

// Receives (= additions) done by core 0: every other core's value naively, one per round in the tree.
export function masterWork(p) {
  let r = 0;
  while ((1 << r) < p) r++;
  return { naive: p - 1, tree: r };
}

// The naive collection from L1: core 0 receives and adds every other core's value, one after another.
export function naiveSum(values) {
  let acc = values[0];
  const steps = values.slice(1).map((v, j) => { acc += v; return { from: j + 1, to: 0, sum: acc }; });
  return { steps, total: acc };
}

/* ---- performance (note 06) ---- */

/* The four-processor scenarios. Each core does `work[i]` units of the original
   problem and then `sync` units of overhead; the run ends when the last core does, so
   every other core idles until then. Returns the standard quantities: S = Tserial/Tpar,
   E = S/p, and the split of each core's Tpar into useful work, overhead and idle.
   E * Tpar is the average useful time per core, which is exactly Tserial/p when the
   work adds up to Tserial. */
export const OVERHEAD_SCENARIOS = {
  perfect:   { label: "Perfect", work: [25, 25, 25, 25], sync: 0 },
  sync:      { label: "Sync cost", work: [25, 25, 25, 25], sync: 10 },
  imbalance: { label: "Load imbalance", work: [30, 20, 40, 10], sync: 0 },
  both:      { label: "Imbalance + sync", work: [30, 20, 40, 10], sync: 10 },
};

export function overheadRun({ serial = 100, work, sync = 0 }) {
  const p = work.length;
  const busy = work.map((w) => w + sync);
  const tpar = Math.max(...busy);
  const S = serial / tpar, E = S / p;
  const cores = work.map((w, i) => ({ useful: w, overhead: sync, idle: tpar - busy[i] }));
  const usefulAvg = work.reduce((a, b) => a + b, 0) / p;
  return { p, serial, tpar, S, E, cores, usefulAvg, lostAvg: tpar - usefulAvg };
}

/* Stopwatch vs CPU clock for a threaded region. Each thread runs `user` seconds of its
   own code and `sys` seconds in the kernel on its own core; thread i may also block
   (sleep, e.g. waiting for a message) for `wait[i]` seconds, which costs wall-clock time
   but no CPU time. `time prog` reports real = the wall clock, and user/sys summed over
   threads; clock() reports user + sys summed over threads. */
export function timingRun({ threads = 4, user = 2, sys = 0.25, wait = [] }) {
  const t = Array.from({ length: threads }, (_, i) => ({ user, sys, wait: wait[i] || 0 }));
  const finish = t.map((x) => x.user + x.sys + x.wait);
  const real = Math.max(...finish);
  const userSum = threads * user, sysSum = threads * sys;
  return { threads: t, finish, real, user: userSum, sys: sysSum, clock: userSum + sysSum };
}

/* ---- MESI (note 03) ----
   One cache line, private caches, a snooping bus. Each core's copy is in one of
   M (modified: only copy, dirty), E (exclusive: only copy, clean), S (shared: clean,
   others may hold it) or I (invalid). The lecture's diagram labels edges PR/PW for the
   core's own read/write and BR/BW for a read/write it observes on the bus.

   The two variants differ only in a processor write from S or I. In the lecture's diagram both
   edges go to E (PW from S or I): the write goes through to memory,
   so the line is still clean, and a second write (E -> M) makes it dirty. Most
   textbook statements of MESI send both edges straight to M, and memory is not
   written. Everything else is the same in both. */
export const MESI_VARIANTS = ["lecture", "textbook"];

export function mesiStep(states, core, op, { variant = "lecture" } = {}) {
  if (!MESI_VARIANTS.includes(variant)) throw new Error("unknown MESI variant: " + variant);
  const before = states.slice();
  const next = states.slice();
  const others = states.map((_, i) => i).filter((i) => i !== core);
  let bus = null, supplier = null, writeBack = false, memWrite = false, hit = false;

  if (op === "read") {
    if (before[core] !== "I") hit = true;
    else {
      bus = "BR";
      const owner = others.find((i) => before[i] === "M");
      if (owner !== undefined) { supplier = owner; writeBack = true; }
      const shared = others.some((i) => before[i] !== "I");
      others.forEach((i) => { if (before[i] === "M" || before[i] === "E") next[i] = "S"; });
      next[core] = shared ? "S" : "E";
    }
  } else if (op === "write") {
    if (before[core] === "M") hit = true;
    else if (before[core] === "E") { hit = true; next[core] = "M"; }
    else {
      bus = "BW";
      const owner = others.find((i) => before[i] === "M");
      if (owner !== undefined) { supplier = owner; writeBack = true; }
      others.forEach((i) => { next[i] = "I"; });
      if (variant === "lecture") { next[core] = "E"; memWrite = true; }
      else next[core] = "M";
    }
  } else throw new Error("unknown op: " + op);

  const moves = states.map((s, i) => ({
    core: i, from: before[i], to: next[i],
    label: i === core ? (op === "read" ? "PR" : "PW") : bus,
  })).filter((m) => m.core === core || (bus && m.from !== "I"));
  return { states: next, bus, hit, supplier, writeBack, memWrite, moves };
}

export function mesiRun(ops, { cores = 3, variant = "lecture" } = {}) {
  let states = Array(cores).fill("I");
  return ops.map(([core, op]) => {
    const r = mesiStep(states, core, op, { variant });
    states = r.states;
    return { core, op, ...r };
  });
}

/* ---- false sharing (note 03) ----
   A cache works on lines, not variables: the address `a` lives in line floor(a / B)
   for block size B, whatever the cache's total size or associativity. Two threads on
   two cores alternately write their own variable. A write needs the line in the
   writer's cache in M; if the other core holds it, the line moves over and the other
   copy is invalidated. Different lines: two cold misses, then every write hits.
   Same line: every write after the first misses, though no variable is shared. */
export const lineOf = (addr, block) => Math.floor(addr / block);

export function falseSharingRun({ addrX, addrY, block, writes = 8 }) {
  const lines = [lineOf(addrX, block), lineOf(addrY, block)];
  const held = [new Map(), new Map()];   // per core: line -> "M"
  const steps = [];
  for (let k = 0; k < writes; k++) {
    const core = k % 2, other = 1 - core, line = lines[core];
    let kind = "hit", invalidated = null;
    if (!held[core].has(line)) {
      if (held[other].has(line)) { kind = "coherence"; held[other].delete(line); invalidated = other; }
      else kind = "cold";
      held[core].set(line, "M");
    }
    steps.push({ core, variable: core === 0 ? "x" : "y", line, kind, invalidated });
  }
  const count = (k) => steps.filter((s) => s.kind === k).length;
  return { lines, sameLine: lines[0] === lines[1], steps, hits: count("hit"), cold: count("cold"), coherence: count("coherence") };
}

/* ---- MPI receive order (note 07) ----
   Processes 1..p-1 each finish their work at finish[q] and send one message, which
   is available to process 0 from then on (transfer time is folded into finish).
   Process 0 first prints its own greeting, then receives p-1 messages; that printf
   and each receive-and-handle take `cost`. With source = q it takes them in rank order and waits
   for the next rank even when other messages are already waiting; with
   MPI_ANY_SOURCE it takes whichever pending message arrived first. Ties go to the
   lower rank, which is one legal choice; MPI does not promise any order between
   different senders. */
export function greetingsRun({ finish, mode = "rank", cost = 2 }) {
  const p = finish.length + 1;
  const arrive = [0, ...finish];
  const pending = new Set(Array.from({ length: p - 1 }, (_, i) => i + 1));
  let now = cost;
  const recvs = [];
  for (let k = 1; k < p; k++) {
    let q;
    if (mode === "rank") q = k;
    else {
      const ready = [...pending].filter((r) => arrive[r] <= now);
      const pool = ready.length ? ready : [...pending];
      q = pool.reduce((a, b) => (arrive[b] < arrive[a] || (arrive[b] === arrive[a] && b < a) ? b : a));
    }
    pending.delete(q);
    const start = Math.max(now, arrive[q]);
    // time spent blocked in MPI_Recv while some other message was already available
    const queued = [...pending].filter((r) => arrive[r] < start).map((r) => Math.max(arrive[r], now));
    const stuckFrom = queued.length ? Math.min(...queued) : null;
    const idleWithWork = stuckFrom === null ? 0 : start - stuckFrom;
    recvs.push({ q, arrive: arrive[q], start, end: start + cost, waited: start - now, stuckFrom, idleWithWork });
    now = start + cost;
  }
  return {
    p, recvs, order: recvs.map((r) => r.q), done: now,
    waited: recvs.reduce((a, r) => a + r.waited, 0),
    idleWithWork: recvs.reduce((a, r) => a + r.idleWithWork, 0),
  };
}

/* ---- parallel Fibonacci (note 12) ----
   fibo[0] = fibo[1] = 1, the rest 0, then iterations i = 2..n-1 split in two blocks:
   thread 0 gets the first half, thread 1 the second. Thread 1 runs its whole block at
   the moment thread 0 has finished `head` of its iterations, then thread 0 finishes.
   head = 0 is the bad run; head = all of thread 0's block is the serial order.
   Each write records what it read, so the figure can show which zeros were picked up. */
export function fiboRun(head, n = 10) {
  const fibo = Array.from({ length: n }, (_, i) => (i < 2 ? 1 : 0));
  const iters = Array.from({ length: n - 2 }, (_, k) => k + 2);
  const half = Math.ceil(iters.length / 2);
  const block = [iters.slice(0, half), iters.slice(half)];
  const owner = fibo.map((_, i) => (i < 2 ? null : block[0].includes(i) ? 0 : 1));
  const reads = fibo.map(() => null);
  const step = (i) => {
    reads[i] = [fibo[i - 1], fibo[i - 2]];
    fibo[i] = fibo[i - 1] + fibo[i - 2];
  };
  const h = Math.max(0, Math.min(head, block[0].length));
  block[0].slice(0, h).forEach(step);
  block[1].forEach(step);
  block[0].slice(h).forEach(step);
  const serial = Array.from({ length: n }, () => 1);
  for (let i = 2; i < n; i++) serial[i] = serial[i - 1] + serial[i - 2];
  return { fibo, owner, reads, serial, block, head: h, correct: fibo.every((v, i) => v === serial[i]) };
}

/* ---- note 15: matrix-vector cache lines ----
   The parallel for over i gives thread q the rows floor(q m / t) .. floor((q+1) m / t) - 1,
   so thread q writes those entries of y. A cache line holds `perLine` doubles (64-byte
   lines), and y[0] sits `offset` doubles into its line, so y[i] is in line
   floor((i + offset) / perLine). A line of y written by two threads is falsely shared.
   x and A are only read. x is fetched from memory once per thread if it fits in the
   cache (n doubles <= cacheBytes), otherwise once per row, since a row of A plus all of x
   pushes the start of x out before the next row needs it. A is streamed once. Counts are
   lines, computed from the row ranges, so 8,000,000-row shapes cost nothing. */
export const MATVEC_SHAPES = [
  { m: 8000000, n: 8 },
  { m: 8000, n: 8000 },
  { m: 8, n: 8000000 },
];

export function matvecCacheRun({ m, n, threads = 1, offset = 0, perLine = 8, cacheBytes = 1 << 20 }) {
  const lineOfY = (i) => Math.floor((i + offset) / perLine);
  const xFits = n * 8 <= cacheBytes;
  const xLines = Math.ceil(n / perLine);
  const per = Array.from({ length: threads }, (_, q) => {
    const lo = Math.floor((q * m) / threads), hi = Math.floor(((q + 1) * m) / threads);
    const rows = hi - lo;
    return { q, lo, hi, rows, first: rows ? lineOfY(lo) : null, last: rows ? lineOfY(hi - 1) : null };
  });
  const owners = (L) => per.filter((o) => o.rows && o.first <= L && L <= o.last).map((o) => o.q);
  const rowsOnLine = (o, L) => {
    const a = Math.max(o.lo, L * perLine - offset), b = Math.min(o.hi, (L + 1) * perLine - offset);
    return Math.max(0, b - a);
  };
  const sharedSet = new Map();
  for (const o of per) {
    if (!o.rows) { Object.assign(o, { yLines: 0, sharedLines: [], sharedRows: 0, yUpdates: 0, sharedUpdates: 0, xFetch: 0, aLines: 0 }); continue; }
    const ends = o.first === o.last ? [o.first] : [o.first, o.last];
    const shared = ends.filter((L) => owners(L).length > 1);
    shared.forEach((L) => sharedSet.set(L, owners(L)));
    const sharedRows = shared.reduce((s, L) => s + rowsOnLine(o, L), 0);
    Object.assign(o, {
      yLines: o.last - o.first + 1,
      sharedLines: shared,
      sharedRows,
      yUpdates: o.rows * n,
      sharedUpdates: sharedRows * n,
      xFetch: xFits ? xLines : o.rows * xLines,
      aLines: (o.rows * n) / perLine,
    });
  }
  const sum = (k) => per.reduce((s, o) => s + o[k], 0);
  const yLinesTotal = lineOfY(m - 1) - lineOfY(0) + 1;
  return {
    m, n, threads, offset, perLine, xFits, per,
    shared: [...sharedSet.entries()].sort((a, b) => a[0] - b[0]).map(([line, qs]) => ({ line, threads: qs })),
    lineOfY,
    yWriteMisses: yLinesTotal,
    xFetch: sum("xFetch"),
    aLines: sum("aLines"),
    sharedUpdates: sum("sharedUpdates"),
    misses: sum("aLines") + sum("xFetch") + yLinesTotal,
  };
}

/* ---- note 15: hybrid MPI + OpenMP hello (mixhello.c) ----
   `nodes` hosts, `ranksPerNode` MPI processes on each (block placement: ranks 0..k-1 on
   the first host), `threads` OpenMP threads per process. Every thread prints one line;
   the order across threads and processes is not defined, so a run is a seeded shuffle. */
export function mixhelloRun({ nodes = 1, ranksPerNode = 2, threads = 4, seed = 1 }) {
  const size = nodes * ranksPerNode;
  const ranks = Array.from({ length: size }, (_, r) => ({ rank: r, node: Math.floor(r / ranksPerNode), host: `node${Math.floor(r / ranksPerNode)}` }));
  const lines = [];
  for (const R of ranks) for (let t = 0; t < threads; t++) lines.push({ thread: t, np: threads, rank: R.rank, size, host: R.host });
  const rng = mulberry32(seed);
  for (let i = lines.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [lines[i], lines[j]] = [lines[j], lines[i]];
  }
  const text = (L) => `Hello from thread ${L.thread} out of ${L.np} from process ${L.rank} out of ${L.size} on ${L.host}`;
  return { size, ranks, lines, text, command: `mpiexec -n ${size} ./a.out`, total: lines.length };
}

/* ---- loop scheduling (note 13) ----
   Iteration i costs cost[i] time units. A schedule is one of
     "block"    the default: contiguous blocks, the first n % T threads one iteration longer
                (libgomp's split: 0-5000 / 5001-10000 for 10,001 iterations on two threads);
     "static"   chunks of `chunk` iterations dealt round-robin before the loop runs;
     "dynamic"  chunks of `chunk` handed to whichever thread asks first;
     "guided"   like dynamic, but each chunk is ceil(remaining / T), never below `chunk`
                (the last one may be smaller); for 1-9999 on two threads: 5000, 2500, 1250, ...
   dynamic and guided pay `grab` time units for every chunk they hand out, a stand-in for
   the run-time system's bookkeeping; static and block pay nothing. A free thread takes the
   next chunk; when two are free at once the lower rank goes first. */
export function guidedSizes(n, threads, chunk = 1) {
  const sizes = [];
  let rem = n;
  while (rem > 0) {
    const q = Math.min(rem, Math.max(chunk, Math.ceil(rem / threads)));
    sizes.push(q);
    rem -= q;
  }
  return sizes;
}

export function scheduleChunks(n, threads, kind, chunk = 1) {
  // ranges [start, end] in iteration order; `thread` is set only for the static kinds
  if (kind === "block") {
    const q = Math.floor(n / threads), r = n % threads;
    const out = [];
    let s = 0;
    for (let t = 0; t < threads; t++) {
      const len = q + (t < r ? 1 : 0);
      if (len > 0) out.push({ thread: t, start: s, end: s + len - 1 });
      s += len;
    }
    return out;
  }
  const sizes = kind === "guided"
    ? guidedSizes(n, threads, chunk)
    : Array.from({ length: Math.ceil(n / chunk) }, (_, k) => Math.min(chunk, n - k * chunk));
  const out = [];
  let s = 0;
  sizes.forEach((len, k) => {
    out.push({ thread: kind === "static" ? k % threads : null, start: s, end: s + len - 1 });
    s += len;
  });
  return out;
}

export function scheduleRun({ cost, threads, kind, chunk = 1, grab = 0 }) {
  const n = cost.length;
  const work = (c) => { let w = 0; for (let i = c.start; i <= c.end; i++) w += cost[i]; return w; };
  const chunks = scheduleChunks(n, threads, kind, chunk);
  const free = Array(threads).fill(0);
  const placed = [];
  const fixed = kind === "block" || kind === "static";
  for (const c of chunks) {
    let t = c.thread;
    if (!fixed) t = free.reduce((best, v, k) => (v < free[best] ? k : best), 0);
    const over = fixed ? 0 : grab;
    const t0 = free[t];
    const w = work(c);
    placed.push({ ...c, thread: t, t0, t1: t0 + over + w, over, work: w });
    free[t] = t0 + over + w;
  }
  const serial = cost.reduce((a, b) => a + b, 0);
  const makespan = Math.max(...free);
  const busy = free.map((_, t) => placed.filter((c) => c.thread === t).reduce((a, c) => a + c.work, 0));
  return { chunks: placed, finish: free, busy, serial, makespan, speedup: serial / makespan, grabs: fixed ? 0 : chunks.length };
}

export const COST_PROFILES = {
  uniform: (n) => Array.from({ length: n }, () => 1),
  increasing: (n) => Array.from({ length: n }, (_, i) => i + 1),
  decreasing: (n) => Array.from({ length: n }, (_, i) => n - i),
  irregular: (n, seed = 5) => {
    const rng = mulberry32(seed);
    return Array.from({ length: n }, () => (rng() < 0.15 ? 8 + Math.floor(rng() * 8) : 1 + Math.floor(rng() * 3)));
  },
};

/* ---- odd-even sort with and without the phase barrier (note 13) ----
   Threads run odd-even transposition sort on one shared array, each phase's
   iterations split in blocks as by the default schedule. A compare-swap by thread t takes
   speed[t] time units and is applied, indivisibly, when it ends (kinder than real hardware,
   where two threads touching one element at once is a data race). With `barrier` every
   thread waits at the end of each phase for the slowest, as the implicit barrier of `for`
   makes it; without it, each thread goes straight on to its share of the next phase.
   Events are applied in order of end time, lower rank first on a tie. An event is `early`
   when some compare-swap of the previous phase has not happened yet. */
export function oddEvenThreads({ keys, threads = 2, speed = [1, 1], barrier = true }) {
  const n = keys.length;
  const a = [...keys];
  const phaseIters = (ph) => {
    const out = [];
    for (let i = 1; ph % 2 === 0 ? i < n : i < n - 1; i += 2) out.push(i);
    return out;
  };
  const split = (iters) => {
    const q = Math.floor(iters.length / threads), r = iters.length % threads;
    const parts = [];
    let s = 0;
    for (let t = 0; t < threads; t++) { const len = q + (t < r ? 1 : 0); parts.push(iters.slice(s, s + len)); s += len; }
    return parts;
  };
  const plan = [];
  const clock = Array(threads).fill(0);
  const waits = [];
  for (let ph = 0; ph < n; ph++) {
    const parts = split(phaseIters(ph));
    for (let t = 0; t < threads; t++) {
      for (const i of parts[t]) {
        const lo = ph % 2 === 0 ? i - 1 : i;
        plan.push({ thread: t, phase: ph, lo, hi: lo + 1, t0: clock[t], t1: clock[t] + speed[t] });
        clock[t] += speed[t];
      }
    }
    if (barrier) {
      const m = Math.max(...clock);
      clock.forEach((c, t) => { if (c < m) waits.push({ thread: t, phase: ph, t0: c, t1: m }); });
      clock.fill(m);
    }
  }
  const order = [...plan].sort((x, y) => x.t1 - y.t1 || x.thread - y.thread || x.phase - y.phase);
  const done = {}, total = {};
  plan.forEach((e) => { total[e.phase] = (total[e.phase] || 0) + 1; });
  const events = order.map((e) => {
    const early = e.phase > 0 && (done[e.phase - 1] || 0) < total[e.phase - 1];
    const pair = [a[e.lo], a[e.hi]];
    const swapped = a[e.lo] > a[e.hi];
    if (swapped) [a[e.lo], a[e.hi]] = [a[e.hi], a[e.lo]];
    done[e.phase] = (done[e.phase] || 0) + 1;
    return { ...e, pair, swapped, early, after: [...a] };
  });
  const sorted = a.every((v, i) => i === 0 || a[i - 1] <= v);
  return { events, waits, final: a, sorted, finish: Math.max(...events.map((e) => e.t1)), firstEarly: events.findIndex((e) => e.early) };
}

/* ---- message queue: an enqueue racing a dequeue (note 14) ----
   Thread Y sends one message to thread X: it enqueues at the tail of X's queue while X
   dequeues the head. The queue is a singly linked list with front_p, tail_p and the
   enqueued/dequeued counters. One step is one C statement of Enqueue or of X's
   receive. mode "none": no protection at all. mode "lock": Y always takes the queue's
   lock; X computes queue_size = enqueued - dequeued first and takes the lock only when it
   is 1, the queue_size == 1 rule of note 14 (a dequeue from a queue of two or more never
   touches what an enqueue touches). Like the race above, functional: queueStep returns a new state. */
export const QUEUE_MODES = ["none", "lock"];

export function queueInit({ size = 1, mode = "none" } = {}) {
  const nodes = [];
  for (let i = 0; i < size; i++) nodes.push({ msg: `m${i + 1}`, next: i + 1 < size ? i + 1 : null, freed: false });
  nodes.push({ msg: `m${size + 1}`, next: null, freed: false }); // Y's new node n_p, not yet linked
  return {
    mode, size0: size, nodes, newNode: size,
    front: size > 0 ? 0 : null, tail: size > 0 ? size - 1 : null,
    enq: size, deq: 0, lock: null, crash: null, wroteFreed: false,
    Y: { pc: "start", empty: null, done: false },
    X: { pc: "start", size: null, t: null, last: null, locked: false, got: null, done: false },
    log: [],
  };
}

// The statement each thread runs next, or null when it is done.
export function queueNextOp(s, who) {
  const th = s[who];
  if (th.done || s.crash) return null;
  if (who === "Y") {
    const seq = { start: s.mode === "lock" ? "lock" : "check", lock: "check", linkEmpty: "setTail",
      link: "setTail", setTail: "count", count: s.mode === "lock" ? "unlock" : null, unlock: null };
    if (th.pc === "check") return th.empty ? "linkEmpty" : "link";
    return seq[th.pc];
  }
  switch (th.pc) {
    case "start": return "size";
    case "size": return th.size === 0 ? null : (s.mode === "lock" && th.size === 1 ? "lock" : "take");
    case "lock": return "take";
    case "take": return "test";
    case "test": return th.last ? "clear" : "advance";
    case "clear": case "advance": return "free";
    case "free": return th.locked ? "unlock" : null;
    default: return null;
  }
}

export function queueCanStep(s, who) {
  const op = queueNextOp(s, who);
  if (op == null) return false;
  if (op === "lock") return s.lock === null;
  return true;
}

export function queueStep(s, who) {
  if (!queueCanStep(s, who)) return s;
  const op = queueNextOp(s, who);
  const n = { ...s, nodes: s.nodes.map((x) => ({ ...x })), Y: { ...s.Y }, X: { ...s.X } };
  const th = n[who];
  const entry = { who, op };
  if (who === "Y") {
    if (op === "lock") n.lock = "Y";
    else if (op === "check") { th.empty = n.tail === null; entry.tail = n.tail; }
    else if (op === "linkEmpty") n.front = n.newNode;
    else if (op === "link") {
      if (n.tail === null) n.crash = "Y follows a NULL tail_p";
      else { if (n.nodes[n.tail].freed) n.wroteFreed = true; n.nodes[n.tail].next = n.newNode; entry.into = n.tail; }
    } else if (op === "setTail") n.tail = n.newNode;
    else if (op === "count") n.enq += 1;
    else if (op === "unlock") n.lock = null;
  } else {
    if (op === "size") { th.size = n.enq - n.deq; entry.size = th.size; }
    else if (op === "lock") { n.lock = "X"; th.locked = true; }
    else if (op === "take") { if (n.front === null) n.crash = "X follows a NULL front_p"; else th.t = n.front; }
    else if (op === "test") { th.last = n.front === n.tail; entry.last = th.last; }
    else if (op === "clear") { n.front = null; n.tail = null; }
    else if (op === "advance") n.front = n.nodes[th.t].next;
    else if (op === "free") { n.nodes[th.t].freed = true; th.got = n.nodes[th.t].msg; n.deq += 1; }
    else if (op === "unlock") { n.lock = null; th.locked = false; }
  }
  th.pc = op;
  if (queueNextOp(n, who) === null) th.done = true;
  n.log = [...s.log, entry];
  return n;
}

export const queueRun = (s, order) => order.reduce((t, w) => queueStep(t, w), s);

export function queueDone(s) { return Boolean(s.crash) || (s.X.done && s.Y.done); }

// The messages reachable from front_p, in order (stops at a freed node or a cycle).
export function queueList(s) {
  const out = []; const seen = new Set();
  for (let i = s.front; i !== null && !seen.has(i); i = s.nodes[i].next) {
    seen.add(i); out.push(s.nodes[i].freed ? `${s.nodes[i].msg} (freed)` : s.nodes[i].msg);
  }
  return out;
}

/* What a finished run left behind. "ok": X received m1 and the queue holds exactly the
   other messages, with tail_p on the last one. "lost": a message is not reachable from
   front_p (or tail_p points somewhere wrong). "crash": a NULL pointer was followed. */
export function queueOutcome(s) {
  if (s.crash) return { kind: "crash", why: s.crash };
  const want = s.nodes.slice(1).map((x) => x.msg);
  const have = queueList(s);
  const lastIdx = have.length ? s.nodes.findIndex((x) => x.msg === have[have.length - 1]) : null;
  const ok = s.X.got === "m1" && have.join() === want.join() && s.tail === lastIdx && !s.wroteFreed;
  const missing = want.filter((m) => !have.includes(m));
  return { kind: ok ? "ok" : "lost", have, want, missing, count: s.enq - s.deq };
}

// Every order of single steps, and how many end in each outcome.
export function queueEnumerate(opts = {}) {
  const counts = { ok: 0, lost: 0, crash: 0 };
  let total = 0;
  const walk = (s) => {
    if (queueDone(s)) { counts[queueOutcome(s).kind] += 1; total += 1; return; }
    for (const w of ["Y", "X"]) if (queueCanStep(s, w)) walk(queueStep(s, w));
  };
  walk(queueInit(opts));
  return { total, ...counts };
}

/* ---- tasks: "A race car" or "A car race" (note 14; Ruud van der Pas's SC'13 example) ----
   Two threads. In the single versions thread 0 is the one that got the single block and
   thread 1 waits at the barrier at its end, where it runs any task in the pool. Thread 0
   may also run a pool task at a task scheduling point: just after creating a task, at a
   taskwait, and at the barrier. Running a task (one printf) is one step. */
const P = (w) => ({ k: "print", w });
const TASK = (w) => ({ k: "task", w });
export const CAR_VERSIONS = [
  { key: "serial", threads: 1, single: false, body: [P("A"), P("race"), P("car")] },
  { key: "parallel", threads: 2, single: false, body: [P("A"), P("race"), P("car")] },
  { key: "single", threads: 2, single: true, body: [P("A"), P("race"), P("car")] },
  { key: "tasks", threads: 2, single: true, body: [P("A"), TASK("race"), TASK("car")] },
  { key: "text", threads: 2, single: true, body: [P("A"), TASK("race"), TASK("car"), P("is fun to watch")] },
  { key: "taskwait", threads: 2, single: true, body: [P("A"), TASK("race"), TASK("car"), { k: "taskwait" }, P("is fun to watch")] },
];

export function carInit(v) {
  const V = CAR_VERSIONS[v];
  return { v, pc: Array(V.threads).fill(0), pool: [], out: [] };
}

// Which thread runs the body: everyone without single, thread 0 with it.
const carRunsBody = (V, tid) => !V.single || tid === 0;

export function carActions(s) {
  const V = CAR_VERSIONS[s.v];
  const acts = [];
  for (let tid = 0; tid < V.threads; tid++) {
    const body = carRunsBody(V, tid) ? V.body : [];
    const pc = s.pc[tid];
    const stmt = body[pc];
    if (stmt && (stmt.k !== "taskwait" || s.pool.length === 0)) acts.push({ tid, kind: "stmt", stmt });
    const atBarrier = pc >= body.length;
    const sched = atBarrier || (stmt && stmt.k === "taskwait") || (pc > 0 && body[pc - 1].k === "task");
    if (sched) for (const w of s.pool) acts.push({ tid, kind: "run", w });
  }
  return acts;
}

export function carStep(s, a) {
  const n = { ...s, pc: [...s.pc], pool: [...s.pool], out: [...s.out] };
  if (a.kind === "stmt") {
    const st = a.stmt;
    if (st.k === "print") n.out.push({ w: st.w, tid: a.tid });
    else if (st.k === "task") n.pool.push(st.w);
    n.pc[a.tid] += 1;
  } else {
    n.pool.splice(n.pool.indexOf(a.w), 1);
    n.out.push({ w: a.w, tid: a.tid, task: true });
  }
  return n;
}

export const carDone = (s) => carActions(s).length === 0;
export const carText = (s) => s.out.map((o) => o.w).join(" ");

export function carRandomRun(v, rng = Math.random) {
  let s = carInit(v);
  for (let acts = carActions(s); acts.length; acts = carActions(s)) s = carStep(s, acts[Math.floor(rng() * acts.length)]);
  return s;
}

// Every distinct line the version can print, in first-found order (depth first, thread 0 first).
export function carOutputs(v) {
  const seen = new Map();
  const walk = (s) => {
    const acts = carActions(s);
    if (!acts.length) { const t = carText(s); seen.set(t, (seen.get(t) || 0) + 1); return; }
    for (const a of acts) walk(carStep(s, a));
  };
  walk(carInit(v));
  return [...seen.keys()];
}

/* ==== Per-note sections. Each note's figures keep their rules between their own
   markers, so several notes can be worked on at once without touching each other. ==== */

/* ==== note 05 ==== */

/* ---- the artificial dependency (note 05) ----
   The loop calls modify_result(i), which writes the global `result`, then breaks once
   result > threshold. Serially, with these values, iterations 0..2 run and the loop
   breaks with result = 9. Two threads take alternate iterations (0, 2, 4 and 1, 3, 5)
   and each step of an iteration is one tick: compute, write `result`, read it back,
   check. "local" gives each iteration its own result, keeps every thread's first
   crossing, and lets thread 0 pick the smallest i after the join. */
export const DEP_VALUES = [3, 5, 9, 4, 12, 7];
export const DEP_THRESHOLD = 8;

export class BreakIf extends Op {
  constructor(key, test, say) { super(key, say); this.test = test; }
  exec(m, lane) {
    if (!this.test(lane)) return null;
    lane.locals.broke = true;
    lane.pc = lane.program.length - 1;   // tick() adds one: the lane is done
    return { kind: "break", lane: lane.id };
  }
}

export function depSerial(values = DEP_VALUES, threshold = DEP_THRESHOLD) {
  const ran = [];
  let result = null;
  for (let i = 0; i < values.length; i++) { ran.push(i); result = values[i]; if (result > threshold) break; }
  return { ran, result };
}

export function depMachine(mode, values = DEP_VALUES, threshold = DEP_THRESHOLD) {
  const local = mode === "local";
  const iters = (tid) => values.map((_, i) => i).filter((i) => i % 2 === tid);
  // r is the one register: f(i) goes into it, is stored, and the check loads result back
  // into it, so after the read it may hold the other thread's value (locals.mine keeps f(i)).
  const call = (i) => new Compute("call", (l) => { l.locals.i = i; l.locals.mine = values[i]; l.regs.r = values[i]; l.locals.ran = [...(l.locals.ran || []), i]; });
  const program = (tid) => {
    const ops = [];
    for (const i of iters(tid)) {
      if (local) ops.push(call(i), new Compute("keep", (l) => { if (l.regs.r > threshold && l.locals.found == null) l.locals.found = i; }));
      else ops.push(call(i), new Store("write", "r", "result"), new Load("read", "r", "result"), new BreakIf("check", (l) => l.regs.r > threshold));
    }
    if (local) {
      ops.push(new Barrier("join", "join", 2));
      if (tid === 0) ops.push(
        new Compute("pick", (l, m) => {
          const f = m.lanes.map((x) => x.locals.found).filter((x) => x != null);
          l.regs.first = f.length ? Math.min(...f) : null;
          l.regs.value = l.regs.first == null ? null : values[l.regs.first];
        }),
        new Store("publish", "value", "result"));
    }
    return ops;
  };
  return new LaneMachine({
    mem: { result: null },
    lanes: [0, 1].map((tid) => ({ program: program(tid), regs: { r: null }, locals: { i: null, mine: null, ran: [], found: null } })),
  });
}

// Run with lane `id` starting delays[id] ticks late; every started lane moves every tick.
export function runDelayed(m, delays, max = 80) {
  const out = [m.snapshot()];
  for (let t = 0; t < max && m.lanes.some((l) => l.pc < l.program.length); t++) {
    out.push(m.tick(m.lanes.filter((l) => t >= (delays[l.id] || 0) && l.pc < l.program.length).map((l) => l.id)));
  }
  return out;
}

export const DEP_DELAYS = { inStep: [0, 0], behind: [0, 1], local: [0, 0] };
export const depTrace = (mode) => runDelayed(depMachine(mode), DEP_DELAYS[mode]);

/* ---- divide and conquer as tasks (note 05) ----
   A problem of size n splits in two while it is bigger than the cutoff; below it, it is
   solved sequentially in `size` steps. A split takes one step and creates both child
   tasks without waiting (newTask); the parent then waits for them (getTaskResult) and
   gives its core back, as a thread does at an OpenMP taskwait; once both children are
   done it merges, which takes one step. OpenMP tasks are tied by default, so the merge
   resumes on the core that did the split (a compiled run with 4 threads showed each
   merge on its splitting thread): a free core takes its own pending merge first, then
   queued work first come, first served. Each snapshot is the state after one step. */
export function dncRun({ n = 8, cutoff = 2, cores = 4 } = {}) {
  const nodes = [], queue = [], snaps = [];
  const add = (size, parent, depth) => {
    const id = nodes.length;
    const kind = size > cutoff ? "split" : "solve";
    nodes.push({ id, size, parent, depth, kids: [], state: "queued", kind, left: kind === "split" ? 1 : size, core: null, home: null });
    if (parent != null) nodes[parent].kids.push(id);
    queue.push(id);
    return id;
  };
  add(n, null, 0);
  const coreTask = Array(cores).fill(null);
  const pending = Array.from({ length: cores }, () => []);   // tied merges waiting for their core
  let busy = 0;
  // `cores`: what each core worked on during this step (null when idle)
  const snap = (step, events, ran = Array(cores).fill(null)) => snaps.push({
    step, events, busy, cores: ran,
    nodes: nodes.map((x) => ({ id: x.id, size: x.size, parent: x.parent, depth: x.depth, state: x.state, kind: x.kind, core: x.core, home: x.home })),
  });
  snap(-1, []);
  for (let step = 0; step < 200 && nodes[0].state !== "done"; step++) {
    const events = [], ran = Array(cores).fill(null);
    for (let c = 0; c < cores; c++) {
      if (coreTask[c] == null && (pending[c].length || queue.length)) {
        const id = pending[c].length ? pending[c].shift() : queue.shift(); coreTask[c] = id; nodes[id].core = c;
        nodes[id].state = nodes[id].kind === "merge" ? "merging" : nodes[id].kind === "split" ? "splitting" : "solving";
      }
    }
    for (let c = 0; c < cores; c++) {
      const id = coreTask[c]; if (id == null) continue;
      busy += 1;
      const x = nodes[id]; x.left -= 1;
      ran[c] = { id, kind: x.kind, size: x.size };
      if (x.left > 0) continue;
      coreTask[c] = null; x.core = null;
      if (x.kind === "split") {
        x.state = "waiting"; x.home = c;
        add(Math.ceil(x.size / 2), id, x.depth + 1); add(Math.floor(x.size / 2), id, x.depth + 1);
        events.push({ kind: "split", id });
      } else {
        x.state = "done";
        events.push({ kind: x.kind === "merge" ? "merge" : "solve", id });
        const p = x.parent == null ? null : nodes[x.parent];
        if (p && p.kids.every((k) => nodes[k].state === "done")) {
          p.kind = "merge"; p.left = 1; p.state = "queued"; pending[p.home].push(p.id);
          events.push({ kind: "ready", id: p.id });
        }
      }
    }
    snap(step, events, ran);
  }
  return snaps;
}

/* ==== end note 05 ==== */

/* ==== note 06 ==== */

/* ---- clock() around an empty loop (note 06) ----
   What the course's example computes from end - start ticks, for the two ways of
   declaring total. The division is done in double either way (the cast); with
   clock_t total the quotient is then truncated toward zero (fcvtzs on AArch64). The
   printf passes total in x1 when it is an integer, but %f takes a double from d0,
   which in clang's AArch64 output still holds the quotient: what prints is the
   leftover d0, by accident. CLOCKS_PER_SEC is 1,000,000 on POSIX. */
export const CLOCKS_PER_SEC = 1000000;

export function clockReport({ ticks, total = "double" }) {
  const quotient = ticks / CLOCKS_PER_SEC;
  if (total === "double") return { quotient, total: quotient, x1: null, d0: quotient, printed: quotient.toFixed(6) };
  const t = Math.trunc(quotient);
  return { quotient, total: t, x1: t, d0: quotient, printed: quotient.toFixed(6) };
}

/* ---- timing a parallel region (note 06) ----
   Four processes reach the timed region at different times (arrive), each does its
   own work, then sends its result to process 0, which receives all of them (sends
   are small, so they return at once). With the barrier everyone starts when the last
   one arrives; without it each starts on arrival. Each process times from its own
   my_start to its own finish, and the reported time is the maximum. Checked against
   an MPI version with usleep (units of 0.1 s): delay 3 on process 2 gives 6 without
   the barrier and 5 with it. */
export const PTIME_BASE = { arrive: [0, 0, 3, 1], work: [4, 5, 3, 4] };

export function parallelTimingRun({ arrive = PTIME_BASE.arrive, work = PTIME_BASE.work, barrier = true } = {}) {
  const release = Math.max(...arrive);
  const start = arrive.map((a) => (barrier ? release : a));
  const workEnd = start.map((s, q) => s + work[q]);
  const lastIn = Math.max(...workEnd.slice(1));
  const finish = workEnd.map((w, q) => (q === 0 ? Math.max(w, lastIn) : w));
  const elapsed = finish.map((f, q) => f - start[q]);
  const global = Math.max(...elapsed);
  const mean = elapsed.reduce((a, b) => a + b, 0) / elapsed.length;
  return {
    start, workEnd, finish, elapsed, global, mean, release: barrier ? release : null,
    barrierWait: arrive.map((a) => (barrier ? release - a : 0)),
    recvWait: finish[0] - workEnd[0],
    slowest: elapsed.indexOf(global),
    // the timed code's own length when everyone starts together
    codeTime: Math.max(work[0], ...work.slice(1)),
  };
}
/* ==== end note 06 ==== */

/* ==== note 07 ==== */

/* ---- the greetings program, mpihello_comm.c (note 07) ----
   One program per lane, branching on my_rank: processes 1..p-1 sprintf and MPI_Send
   to 0; process 0 prints its own line, then for q = 1..p-1 receives from q into its
   one greeting buffer and prints it. MPI_Send is a late Send into the q>0 channel
   (a 31-char message is buffered, so the send returns before the receive: checked
   with Open MPI, where ranks 2 and 3's sends return while rank 1 sleeps). The loop's
   `for` step sets q; the final test (q = p) is folded into the MPI_Finalize step. */
export const greetingText = (rank, p) => `Greetings from process ${rank} of ${p}!`;

// A receive whose event names no target cell, so LaneWalk draws its arrow to the
// lane's card: with four lanes the shared cells sit above the cards, and an arrow
// down to a cell inside the card would cross the card's header. The value still
// lands in locals[into]. (Sends get the same effect by passing no `from`.)
class RecvToCard extends Recv {
  exec(m, lane) { return { ...super.exec(m, lane), into: null, local: this.into }; }
}

export function greetingsMachine(p = 4) {
  const rank = (r) => new Compute("rank", (l) => { l.locals.my_rank = r; l.locals.comm_sz = p; });
  const zero = [
    rank(0),
    new Compute("print0", (l) => { l.locals.out = [...l.locals.out, greetingText(0, p)]; }),
  ];
  for (let q = 1; q < p; q++) {
    zero.push(
      new Compute("for", (l) => { l.locals.q = q; }),
      new RecvToCard("recv", q, "greeting"),
      new Compute("print", (l) => { l.locals.out = [...l.locals.out, l.locals.greeting]; }),
    );
  }
  zero.push(new Compute("fin", (l) => { l.locals.q = p; }));
  const sender = (r) => [
    rank(r),
    new Compute("sprintf", (l) => { l.locals.greeting = greetingText(r, p); }),
    new Send("send", 0, (l) => l.locals.greeting),
    new Compute("fin", () => {}),
  ];
  return new LaneMachine({
    lanes: Array.from({ length: p }, (_, r) => ({
      name: `Process ${r}`,
      locals: r === 0 ? { my_rank: null, comm_sz: null, greeting: null, q: null, out: [] } : { my_rank: null, comm_sz: null, greeting: null },
      program: r === 0 ? zero : sender(r),
    })),
  });
}

// "together": every process runs every tick. "late1": process 1 starts four ticks
// late (a slow node, say), so process 0 waits in MPI_Recv for it while the messages
// of 2 and 3 already sit in MPI.
export const GREETINGS_SCHEDULES = {
  together: null,
  late1: [[0, 2, 3], [0, 2, 3], [0, 2, 3], [0, 2, 3], [0, 1], [0, 1], [0, 1], [0, 1], [0], [0], [0], [0], [0], [0], [0], [0]],
};

export function greetingsTrace(mode = "together", p = 4) {
  const m = greetingsMachine(p);
  const s = GREETINGS_SCHEDULES[mode];
  return s ? m.run(s) : m.runAll();
}
/* ==== end note 07 ==== */

/* ==== note 08 ==== */

/* ---- Get_input, by a send loop and by MPI_Bcast (note 08) ----
   Process 0 reads 0 3 1024 into *a_p, *b_p, *n_p; every other process needs them.
   A message carries { x, d } (the value, and whether it is a double, for display);
   the receiving process's *a_p gets whatever arrives first on its channel from that
   sender, which is MPI's non-overtaking rule for one tag. Sends are late ops that
   never wait, as Open MPI's sends of these 8-byte messages return before the receive
   is posted (checked: with process 2 a second late, process 0 left the loop at once). */
export const GI_VARS = ["*a_p", "*b_p", "*n_p"];
export const GI_INPUT = { "*a_p": { x: 0, d: true }, "*b_p": { x: 3, d: true }, "*n_p": { x: 1024, d: false } };
const giShort = (v) => v[1];

const giSend = (key, dest, v, tag) => {
  const s = new Send(key, dest, (l) => l.locals[v], v);
  s.tag = tag; s.v = v; s.dest = dest;
  return s;
};
const giRecv = (key, from, v, tag) => {
  const r = new Recv(key, from, v);
  r.tag = tag; r.v = v; r.src = from;
  return r;
};
const giEmpty = () => Object.fromEntries(GI_VARS.map((v) => [v, null]));
const giScanf = () => new Compute("scanf", (l) => { for (const v of GI_VARS) l.locals[v] = { ...GI_INPUT[v] }; });

// The first Get_input: process 0 loops over dest, three MPI_Send each. `late` names a
// process that is still busy for `busy` ticks before it calls Get_input.
export function getInputLoopMachine({ p = 4, late = null, busy = 7 } = {}) {
  const root = [giScanf()];
  for (let dest = 1; dest < p; dest++)
    for (const v of GI_VARS) root.push(giSend(`send${giShort(v)}`, dest, v, `${giShort(v)}→${dest}`));
  const lanes = [{ name: "Process 0", locals: giEmpty(), program: root }];
  for (let q = 1; q < p; q++) {
    const pre = q === late ? Array.from({ length: busy }, () => new Compute("busy", () => {})) : [];
    lanes.push({ name: `Process ${q}`, locals: giEmpty(),
      program: [...pre, ...GI_VARS.map((v) => giRecv(`recv${giShort(v)}`, 0, v, `${giShort(v)}←0`))] });
  }
  return new LaneMachine({ lanes });
}

/* Broadcast trees rooted at 0, as children lists (in send order).
   "note": the reduction tree run backwards, as the note describes it (p = 8: 0 sends to
   4; 0 and 4 to 2 and 6; then 0, 2, 4, 6 to 1, 3, 5, 7).
   "ompi": Open MPI's binomial tree (ompi_coll_base_topo_build_bmtree): v's children are
   v + m for each power of two m above v's highest bit. Open MPI 4.1.6 picks it for
   MPI_Bcast of one double on four processes: delaying each process in turn, only a late
   process 1 held up another (process 3), and forcing the binomial algorithm
   (coll_tuned_bcast_algorithm 6) gives the same pattern, which on eight processes is
   exactly this tree (1 holds up 3, 5, 7; 2 holds up 6; 3 holds up 7). */
export function bcastChildren(p, tree = "note") {
  const kids = Array.from({ length: p }, () => []);
  if (tree === "note") {
    let s = 1; while (s * 2 < p) s *= 2;
    for (; s >= 1; s >>= 1) for (let i = 0; i + s < p; i += 2 * s) kids[i].push(i + s);
  } else {
    for (let v = 0; v < p; v++) { let m = 1; while (m <= v) m <<= 1; for (; v + m < p; m <<= 1) kids[v].push(v + m); }
  }
  return kids;
}

export function bcastParents(kids) {
  const par = kids.map(() => null);
  kids.forEach((cs, v) => cs.forEach((c) => { par[c] = v; }));
  return par;
}

// The second Get_input: three MPI_Bcast calls. Inside each, a process receives from its
// parent (the root does not) and then sends to its children, one message per tick.
export function bcastMachine({ p = 4, tree = "note" } = {}) {
  const kids = bcastChildren(p, tree), par = bcastParents(kids);
  const lanes = [];
  for (let q = 0; q < p; q++) {
    const prog = q === 0 ? [giScanf()] : [];
    for (const v of GI_VARS) {
      const key = `bcast${giShort(v)}`;
      if (q !== 0) prog.push(giRecv(key, par[q], v, `${giShort(v)}←${par[q]}`));
      for (const c of kids[q]) prog.push(giSend(key, c, v, `${giShort(v)}→${c}`));
    }
    lanes.push({ name: `Process ${q}`, locals: giEmpty(), program: prog });
  }
  return new LaneMachine({ lanes });
}

// Counts the figures quote: sends made by process 0, all sends, and the first tick after
// which every process holds all three values.
export function getInputStats(trace) {
  let rootSends = 0, sends = 0, doneAt = null;
  for (const s of trace) {
    for (const e of s.events) if (e.kind === "send") { sends += 1; if (e.lane === 0) rootSends += 1; }
    if (doneAt == null && s.t >= 0 && s.lanes.every((l) => GI_VARS.every((v) => l.locals[v] != null))) doneAt = s.t;
  }
  return { rootSends, sends, doneAt };
}

/* ---- the trapezoidal rule split by rank (note 08) ----
   The first MPI version, line for line: h, local_n = n / comm_sz (integer division),
   local_a, local_b, Trap on the piece, then process 0's receive loop in rank order.
   Same double operations in the same order as the C, so the values are the ones
   mpirun prints (the tests pin them against a run of that code). */
export function trapSerial(f, left, right, count, base) {
  let estimate = (f(left) + f(right)) / 2.0;
  for (let i = 1; i <= count - 1; i++) { const x = left + i * base; estimate += f(x); }
  return estimate * base;
}

export function trapSplit({ a = 0, b = 3, n = 1024, p = 4, f = (x) => x * x } = {}) {
  const h = (b - a) / n;
  const local_n = Math.trunc(n / p);
  const ranks = Array.from({ length: p }, (_, q) => {
    const local_a = a + q * local_n * h;
    const local_b = local_a + local_n * h;
    return { rank: q, local_n, local_a, local_b, local_int: trapSerial(f, local_a, local_b, local_n, h) };
  });
  let total = ranks[0].local_int;
  const totals = [total];
  for (let s = 1; s < p; s++) { total += ranks[s].local_int; totals.push(total); }
  const covered = p * local_n;
  return { h, local_n, ranks, totals, total, covered, missing: n - covered, end: ranks[p - 1].local_b };
}

/* ==== end note 08 ==== */

/* ==== note 09 ==== */

/* ---- collectives on a LaneMachine (note 09) ----
   Read_vector's MPI_Scatter, Print_vector's MPI_Gather, Mat_vect_mult's MPI_Allgather,
   and the timing block's MPI_Barrier and MPI_Reduce(MPI_MAX), for the LaneWalk figures
   scatter-read-vector, gather-print-vector, allgather-wait and barrier-timing.
   One op of a collective touches several channels, so CollectiveMachine accepts a list
   of events from an op. `Collect` takes each message as it arrives and stays on its line
   until it has all of them, so a trace shows a block landing at its rank's offset in
   whatever order the blocks came. Checked against Open MPI 4.1.6 runs of the note's
   code on 3 processes: processes 1 and 2 sit in MPI_Scatter until process 0 has read its
   input; the root of MPI_Gather leaves after the last block and prints the blocks in
   rank order for either arrival order; no process leaves MPI_Allgather before the last
   one has entered; and without the barrier the largest local_elapsed includes a wait
   for another process's earlier work. */

export class CollectiveMachine extends LaneMachine {
  tick(who) { const s = super.tick(who); s.events = s.events.flat(); return s; }
}

const n09range = (k) => Array.from({ length: k }, (_, i) => i);
const n09unset = (k) => n09range(k).map(() => null);
const n09work = () => new Compute("work", () => {});

// A copy of arr with blk written over block q (blocks of blk.length elements).
export const placeBlock = (arr, q, blk) =>
  arr.map((v, i) => (i >= q * blk.length && i < (q + 1) * blk.length ? blk[i - q * blk.length] : v));

// The source's side of MPI_Scatter: block q of `buf` goes to process q, its own block
// is copied into `into`. Late, like Send. `from` names the view's cell the arrows
// leave from ("card" for the lane's card), `buf` by default.
export class ScatterRoot extends Op {
  constructor(key, buf, into, count, from = buf) { super(key); Object.assign(this, { buf, into, count, from }); this.late = true; }
  exec(m, lane) {
    const a = lane.locals[this.buf], k = this.count, events = [];
    for (const o of m.lanes) {
      const blk = a.slice(o.id * k, (o.id + 1) * k);
      if (o.id === lane.id) { lane.locals[this.into] = blk; continue; }
      const ch = `${lane.id}>${o.id}`;
      (m.chans[ch] = m.chans[ch] || []).push(blk);
      events.push({ kind: "send", lane: lane.id, to: o.id, from: this.from, value: blk });
    }
    return events;
  }
}

// Takes one message from each of `sources` (chan(q, lane) names the channel) as it
// arrives, and stays on its line until it has them all. own(lane) runs on entry,
// take(lane, q, value) once per message; `keep` leaves the message in its channel (an
// Allgather block is read by every process).
export class Collect extends Op {
  constructor(key, { sources, chan, own, take, keep = false, into = null }) {
    super(key); Object.assign(this, { sources, chan, own, take, keep, into });
    this.entered = false; this.got = new Set();
  }
  arrived(m, lane) { return this.sources.filter((q) => !this.got.has(q) && (m.chans[this.chan(q, lane)] || []).length > 0); }
  ready(m, lane) { return !this.entered || this.arrived(m, lane).length > 0; }
  exec(m, lane) {
    const events = [];
    if (!this.entered) { this.entered = true; if (this.own) this.own(lane); events.push({ kind: "enter", lane: lane.id }); }
    for (const q of this.arrived(m, lane)) {
      const ch = m.chans[this.chan(q, lane)], value = this.keep ? ch[0] : ch.shift();
      this.got.add(q);
      this.take(lane, q, value);
      events.push({ kind: "recv", lane: lane.id, from: q, into: this.into, value });
    }
    if (this.got.size < this.sources.length) lane.pc -= 1;   // tick() adds 1 back: stay on this line
    return events;
  }
}

// One process's contribution to MPI_Allgather: its block goes into its own `into` and
// onto the `q>all` channel, where every other process's Collect reads it. `from` names
// the view's cell the arrow leaves from, `local` by default.
export class AllgatherPost extends Op {
  constructor(key, local, into, from = local) { super(key); Object.assign(this, { local, into, from }); this.late = true; }
  exec(m, lane) {
    const blk = lane.locals[this.local], ch = `${lane.id}>all`;
    lane.locals[this.into] = placeBlock(lane.locals[this.into], lane.id, blk);
    (m.chans[ch] = m.chans[ch] || []).push(blk);
    return { kind: "send", lane: lane.id, to: "all", from: this.from, value: blk };
  }
}

// MPI_Barrier in two steps: arrive (late), then leave once every lane has arrived.
export class BarrierEnter extends Op {
  constructor(key, id = "barrier") { super(key); this.id = id; this.late = true; }
  exec(m) { const k = `arrived:${this.id}`; m.mem[k] = (m.mem[k] || 0) + 1; return null; }
}
export class BarrierLeave extends Op {
  constructor(key, id = "barrier") { super(key); this.id = id; }
  ready(m) { return (m.mem[`arrived:${this.id}`] || 0) >= m.lanes.length; }
}

// Read_vector on p processes: process 0 mallocs a, reads n numbers (readTicks steps,
// the input is 0 1 ... n-1) and scatters; the others go straight to MPI_Scatter.
export function readVectorMachine({ p = 3, n = 9, readTicks = 3, from = "a" } = {}) {
  const k = n / p, per = Math.ceil(n / readTicks);
  const root = [
    new Compute("malloc", (l) => { l.locals.a = n09unset(n); }),
    new Compute("printf", () => {}),
    ...n09range(readTicks).map((r) => new Compute("scanf", (l) => {
      l.locals.a = l.locals.a.map((v, i) => (i < (r + 1) * per ? i : v));
    })),
    new ScatterRoot("scatter0", "a", "local_a", k, from),
    new Compute("free", (l) => { l.locals.a = "freed"; }),
  ];
  return new CollectiveMachine({
    lanes: n09range(p).map((q) => ({ name: `Process ${q}`, locals: { a: null, local_a: n09unset(k) },
      program: q === 0 ? root : [new Recv("scatterN", 0, "local_a")] })),
  });
}

// Print_vector after Parallel_vector_sum: local_z on process q is block q of
// z = 0 2 4 ... (x = y = 0 1 2 ...). `first` is the process that finishes its earlier
// work first, so its block reaches process 0 first.
export function printVectorMachine({ first = 1, p = 3, localN = 3 } = {}) {
  const n = p * localN;
  const work = n09range(p).map((q) => (q === 0 || q === first ? 1 : 3));
  const before = (q) => n09range(work[q]).map(n09work);
  const blockOf = (q) => n09range(localN).map((i) => 2 * (q * localN + i));
  const root = [...before(0),
    new Compute("malloc", (l) => { l.locals.b = n09unset(n); }),
    new Collect("gather0", { sources: n09range(p).slice(1), chan: (q) => `${q}>0`, into: "b",
      own: (l) => { l.locals.b = placeBlock(l.locals.b, 0, l.locals.local_b); },
      take: (l, q, blk) => { l.locals.b = placeBlock(l.locals.b, q, blk); } }),
    new Compute("title", (l) => { l.locals.out = ["z"]; }),
    new Compute("print", (l) => { l.locals.out = [...l.locals.out, l.locals.b.map((v) => v.toFixed(6)).join(" ")]; }),
    new Compute("free", (l) => { l.locals.b = "freed"; }),
  ];
  return new CollectiveMachine({
    lanes: n09range(p).map((q) => ({ name: `Process ${q}`, locals: { local_b: blockOf(q), b: null },
      program: q === 0 ? root : [...before(q), new Send("gatherN", 0, (l) => l.locals.local_b, "local_b")] })),
  });
}

// The matrix-vector product of matvec-block-rows: 6 x 6, y = 31 31 26 36 26 31.
export const MV_N = 6;
export const mvA = (i, j) => ((3 * i + 2 * j) % 5) + 1;
export const MV_X = [2, 1, 3, 1, 2, 1];

const mvAllgather = (q, p, from = "local_x") => [
  new AllgatherPost("allgather", "local_x", "x", from),
  new Collect("allgather", { sources: n09range(p).filter((r) => r !== q), chan: (r) => `${r}>all`, keep: true, into: "x",
    take: (l, r, blk) => { l.locals.x = placeBlock(l.locals.x, r, blk); } }),
];

// Mat_vect_mult's body on p processes: malloc x, MPI_Allgather, one step per local row,
// free. With `late`, the last process spends three steps on earlier work first.
export function allgatherMachine({ late = false, p = 3, from = "local_x" } = {}) {
  const n = MV_N, k = n / p;
  return new CollectiveMachine({
    lanes: n09range(p).map((q) => ({
      name: `Process ${q}`,
      locals: { local_x: MV_X.slice(q * k, (q + 1) * k), x: null, local_y: n09unset(k) },
      program: [
        ...(late && q === p - 1 ? n09range(3).map(n09work) : []),
        new Compute("malloc", (l) => { l.locals.x = n09unset(n); }),
        ...mvAllgather(q, p, from),
        ...n09range(k).map((li) => new Compute("row", (l) => {
          const i = q * k + li, yi = l.locals.x.reduce((s, xj, j) => s + mvA(i, j) * xj, 0);
          l.locals.local_y = l.locals.local_y.map((v, j) => (j === li ? yi : v));
        })),
        new Compute("free", (l) => { l.locals.x = "freed"; }),
      ],
    })),
  });
}

// The timing block around Mat_vect_mult. work[q]: steps of earlier work before the
// block; rows[q]: steps of the local loop. MPI_Wtime reads the step number.
export function timingMachine({ barrier = true, p = 3, work = [1, 1, 3], rows = [2, 3, 2] } = {}) {
  const k = MV_N / p;
  return new CollectiveMachine({
    lanes: n09range(p).map((q) => ({
      name: `Process ${q}`,
      locals: { local_x: MV_X.slice(q * k, (q + 1) * k), x: n09unset(MV_N), local_start: null, local_finish: null, local_elapsed: null, elapsed: null },
      program: [
        ...n09range(work[q]).map(n09work),
        ...(barrier ? [new BarrierEnter("barrier"), new BarrierLeave("barrier")] : []),
        new Compute("start", (l, m) => { l.locals.local_start = m.t; }),
        ...mvAllgather(q, p),
        ...n09range(rows[q]).map(() => new Compute("rows", () => {})),
        new Compute("finish", (l, m) => { l.locals.local_finish = m.t; }),
        new Compute("elapsed", (l) => { l.locals.local_elapsed = l.locals.local_finish - l.locals.local_start; }),
        q === 0
          ? new Collect("reduce", { sources: n09range(p).slice(1), chan: (r) => `${r}>0`, into: "elapsed",
              own: (l) => { l.locals.elapsed = l.locals.local_elapsed; },
              take: (l, _r, v) => { l.locals.elapsed = Math.max(l.locals.elapsed, v); } })
          : new Send("reduce", 0, (l) => l.locals.local_elapsed, "local_elapsed"),
        ...(q === 0 ? [new Compute("printf", () => {})] : []),
      ],
    })),
  });
}

/* ---- the derived type of Build_mpi_type (note 09) ----
   Two layouts of a, b and n: the note's table (24, 40, 48), and one run of the
   trapezoid program's main (`int my_rank, comm_sz, n, local_n; double a, b, ...`)
   built with clang -O0 on an Intel Mac under Open MPI 4.1.6, which printed these
   addresses for processes 0 and 1, displacements 0 -8 12, MPI_Type_size 20 and
   MPI_Type_get_extent lb -8, extent 24. For the table's layout Open MPI gives size 20,
   lb 0, extent 32, and a broadcast leaves the receiver's bytes 32..39 (the gap) as they
   were. */
export const DTYPE_LAYOUTS = {
  table: [{ a: 24, b: 40, n: 48 }, { a: 24, b: 40, n: 48 }],
  run: [{ a: 0x7ff7bc94aa78, b: 0x7ff7bc94aa70, n: 0x7ff7bc94aa84 }, { a: 0x7ff7b138ba78, b: 0x7ff7b138ba70, n: 0x7ff7b138ba84 }],
};
export const DTYPE_INPUT = { a: 0, b: 3, n: 1024 };

export function structType(addr) {
  const items = [
    { name: "a", type: "MPI_DOUBLE", bytes: 8, disp: 0 },
    { name: "b", type: "MPI_DOUBLE", bytes: 8, disp: addr.b - addr.a },
    { name: "n", type: "MPI_INT", bytes: 4, disp: addr.n - addr.a },
  ];
  const lb = Math.min(...items.map((it) => it.disp)), ub = Math.max(...items.map((it) => it.disp + it.bytes));
  const size = items.reduce((s, it) => s + it.bytes, 0);
  const extent = Math.ceil((ub - lb) / 8) * 8;   // padded to a double's alignment, as Open MPI reports it
  const written = items.flatMap((it) => n09range(it.bytes).map((j) => it.disp + j)).sort((x, y) => x - y);
  const gaps = n09range(ub - lb).map((j) => lb + j).filter((o) => !written.includes(o));
  return { items, lb, ub, size, extent, written, gaps };
}

/* ==== end note 09 ==== */

/* ==== note 10 ==== */
/* ---- Merge_low / Merge_high, one while-loop iteration per snapshot (note 10) ----
   The note's C, step for step: Merge_low starts all three indices at 0 and takes
   the smaller front key (my_keys on a tie, `<=`); Merge_high starts them at
   local_n - 1 and takes the larger back key (my_keys on a tie, `>=`). Each temp
   entry remembers where it came from ({ from: "my" | "recv", i, v }). The last
   snapshot is the copy loop, after which my_keys holds temp's values. Checked
   against the C compiled with clang and traced per iteration (scratch
   merge_trace.c): same m_i, r_i, t_i and branch at every step for the three key
   sets the figure offers. */
export function mergeWalk(side, my, recv) {
  const n = my.length, low = side === "low", d = low ? 1 : -1;
  let m = low ? 0 : n - 1, r = m, t = m;
  const temp = Array(n).fill(null);
  const snap = (kind, extra) => ({ kind, m_i: m, r_i: r, t_i: t, temp: [...temp], my: [...my], recv: [...recv], ...extra });
  const out = [snap("start", {})];
  while (low ? t < n : t >= 0) {
    const a = my[m], b = recv[r], mine = low ? a <= b : a >= b;
    const cmp = { m_i: m, r_i: r, t_i: t, a, b, mine };
    const took = mine ? { from: "my", i: m, v: a } : { from: "recv", i: r, v: b };
    temp[t] = took;
    if (mine) m += d; else r += d;
    t += d;
    out.push(snap("step", { cmp, took }));
  }
  const kept = temp.map((x) => x.v);
  out.push({ ...snap("copy", {}), my: kept });
  return out;
}
export const mergeLow = (my, recv) => mergeWalk("low", my, recv).at(-1).my;
export const mergeHigh = (my, recv) => mergeWalk("high", my, recv).at(-1).my;

/* ---- the sort loop with MPI_Sendrecv, one listing line per tick (note 10) ----
   Compute_partner as in the note (null stands for MPI_PROC_NULL). Each lane runs
   the final loop: qsort, then per phase Compute_partner, and either the idle test
   or MPI_Sendrecv followed by Merge_low / Merge_high. An Exchange completes only in
   a tick where the partner is also sitting at its MPI_Sendrecv for the same phase
   (the receive half needs the partner's keys, so neither call can return before
   both have been entered), and then both complete together. PairedMachine records
   every lane's pc at the start of the tick so the test does not depend on lane
   order. `slow` lanes spend that many ticks in qsort. Checked against the C under
   Open MPI 4.1.6 with 4 processes (scratch oes.c): same keys after every phase;
   with rank 2 sleeping after qsort, rank 3 waits in phase 0, rank 1 in phase 1 and
   rank 0 in phase 2; with a sleep in every merge, the idle ranks 0 and 3 enter
   phase 2's MPI_Sendrecv early and wait for their partners. */
export function oddEvenPartner(phase, rank, p) {
  let q;
  if (phase % 2 === 0) q = rank % 2 !== 0 ? rank - 1 : rank + 1;
  else q = rank % 2 !== 0 ? rank + 1 : rank - 1;
  return q === -1 || q === p ? null : q;
}

export class Exchange extends Op {
  constructor(phase) { super("sendrecv"); this.phase = phase; }
  ready(m, lane) {
    const q = lane.locals.partner, op = m.lanes[q].program[m.pcAtStart[q]];
    return op instanceof Exchange && op.phase === this.phase;
  }
  exec(m, lane) {
    const q = lane.locals.partner, got = [...m.lanes[q].locals.my_keys];
    lane.locals.recv_keys = got;
    return { kind: "exchange", lane: lane.id, with: q, sent: [...lane.locals.my_keys], got };
  }
}

class PairedMachine extends LaneMachine {
  tick(who) { this.pcAtStart = this.lanes.map((l) => l.pc); return super.tick(who); }
}

export function sortLoopMachine(blocks, { slow = {} } = {}) {
  const p = blocks.length;
  const program = (rank) => {
    const prog = [];
    const ticks = slow[rank] || 1;
    for (let i = 0; i < ticks; i++) {
      const op = new Compute("qsort", i === ticks - 1 ? (l) => { l.locals.my_keys = [...l.locals.my_keys].sort((a, b) => a - b); } : () => {});
      op.last = i === ticks - 1;
      prog.push(op);
    }
    for (let ph = 0; ph < p; ph++) {
      const q = oddEvenPartner(ph, rank, p);
      prog.push(new Compute("partner", (l) => { l.locals.phase = ph; l.locals.partner = q; }));
      if (q === null) { prog.push(new Compute("idle", () => {})); continue; }
      prog.push(new Exchange(ph));
      const lowSide = rank < q;
      prog.push(new Compute(lowSide ? "low" : "high", (l) => {
        l.locals.my_keys = (lowSide ? mergeLow : mergeHigh)(l.locals.my_keys, l.locals.recv_keys);
      }));
    }
    return prog;
  };
  return new PairedMachine({
    lanes: blocks.map((b, r) => ({ name: `Process ${r}`, program: program(r), locals: { my_keys: [...b], recv_keys: null } })),
  });
}

// For each lane, the phase of every tick in which it waited in MPI_Sendrecv.
export function sortLoopWaits(trace) {
  return trace[0].lanes.map((_, id) => trace.slice(1).filter((s) => s.lanes[id].ran && s.lanes[id].ran.waiting)
    .map((s) => ({ t: s.t, phase: s.lanes[id].ran.op.phase })));
}
/* ==== end note 10 ==== */

/* ==== note 11 ==== */
/* ---- omp_hello.c with four threads (note 11, omp-hello-team) ----
   Thread 0 runs main alone, forks a team at the directive, and every member runs
   Hello: its own my_rank and thread_count, then one printf into the process's one
   stdout. The implicit barrier at the end of the region (the kit's Barrier) holds
   each thread until all have printed; then the children end and thread 0 returns.
   The three print orders are ones real runs printed (Apple clang 16 + libomp, 300 runs of
   ./omp_hello 4: 0123 25 times, 1203 once, 3120 three times; 18 orders seen). */

// printf into the shared stdout: appends one line, tagged with the printing lane.
export class PrintLine extends Op {
  constructor(key, fn, say) { super(key, say); this.fn = fn; }
  exec(m, lane) {
    const text = this.fn(lane, m);
    m.mem.stdout = [...(m.mem.stdout || []), { lane: lane.id, text }];
    return { kind: "print", lane: lane.id, value: text };
  }
}

export const OMP_HELLO_ORDERS = [[0, 1, 2, 3], [1, 2, 0, 3], [3, 1, 2, 0]];

export function ompHelloMachine(threads = 4) {
  const hello = () => [
    new Compute("rank", (l) => { l.locals.my_rank = l.id; }),
    new Compute("count", (l, m) => { l.locals.thread_count = m.mem.team; }),
    new PrintLine("printf", (l) => `Hello from thread ${l.locals.my_rank} of ${l.locals.thread_count}`),
    new Barrier("barrier", "region", threads),
  ];
  return new LaneMachine({
    mem: { team: null, stdout: [] },
    lanes: Array.from({ length: threads }, (_, id) => ({
      locals: { my_rank: null, thread_count: null },
      program: id === 0
        ? [new Compute("strtol", (l) => { l.locals.main_count = threads; }),
           new Compute("fork", (_l, m) => { m.mem.team = threads; }),
           ...hello(),
           new Compute("ret", (l) => { l.locals.returned = true; })]
        : hello(),
    })),
  });
}

/* One tick per line: thread 0 alone through strtol and the fork, the whole team
   through the two calls, then one printf per tick in `order` while those that have
   printed wait at the barrier. The last to print is listed first in the release tick,
   because the kit's Barrier counts a lane as arrived when it first tries. */
export function ompHelloSchedule(order) {
  const all = order.slice().sort((x, y) => x - y);
  const s = [[0], [0], all, all];
  order.forEach((q, j) => s.push([q, ...order.slice(0, j)]));
  s.push([order[order.length - 1], ...order.slice(0, -1)]);
  s.push([0]);
  return s;
}

export const ompHelloRun = (order = OMP_HELLO_ORDERS[0]) => ompHelloMachine(order.length).run(ompHelloSchedule(order));

/* ---- the fork-join example (note 11, fork-join-world) ----
   printf("Hello..."); a parallel region in which every thread prints "World"; then
   printf("!"). The orders are thread orders recorded from real runs of a copy that
   printed "World%d" with omp_get_thread_num() (OMP_NUM_THREADS = 2, 4, 8; 400 runs
   each, 1500 more at 8 threads, which gave 669 different orders and, untagged, one
   text). Each printf is one locked call on stdout, so words never interleave. */
export const FORK_JOIN_ORDERS = {
  2: [[0, 1], [1, 0]],
  4: [[0, 3, 2, 1], [0, 1, 2, 3], [3, 0, 2, 1], [1, 2, 3, 0]],
  8: [[0, 3, 2, 1, 4, 7, 6, 5], [0, 4, 3, 2, 1, 7, 6, 5], [3, 2, 4, 1, 7, 6, 0, 5], [0, 2, 1, 3, 4, 7, 6, 5], [7, 4, 6, 0, 3, 5, 2, 1]],
};

export function forkJoinRun(order) {
  const pieces = [{ thread: 0, text: "Hello...", part: "serial" },
    ...order.map((q) => ({ thread: q, text: "World", part: "parallel" })),
    { thread: 0, text: "!", part: "serial" }];
  return { pieces, text: pieces.map((p) => p.text).join(""), slotOf: Object.fromEntries(order.map((q, k) => [q, k])) };
}

/* ---- Trap with omp parallel and omp critical (note 11, omp-trap-split) ----
   The note's Trap line for line, with f(x) = x * x: every thread computes the same h
   and local_n = n / thread_count (integer division), its own local_a and local_b, the
   serial rule on its piece, then adds my_result into the shared global_result in
   whatever order the threads enter the critical section. Same double operations in
   the same order as the C, so the values are the ones the compiled program printed
   (pinned in _logic.note11.test.js). */
export function ompTrap({ a = 0, b = 3, n = 12, threads = 4, f = (x) => x * x } = {}) {
  const h = (b - a) / n;
  const local_n = Math.trunc(n / threads);
  const team = Array.from({ length: threads }, (_, my_rank) => {
    const local_a = a + my_rank * local_n * h;
    const local_b = local_a + local_n * h;
    let my_result = (f(local_a) + f(local_b)) / 2.0;
    for (let i = 1; i <= local_n - 1; i++) { const x = local_a + i * h; my_result += f(x); }
    my_result = my_result * h;
    return { my_rank, local_n, local_a, local_b, my_result, first: my_rank * local_n, last: my_rank * local_n + local_n - 1 };
  });
  const owner = Array.from({ length: n }, (_, i) => (local_n > 0 && i < threads * local_n ? Math.floor(i / local_n) : null));
  const missing = owner.map((o, i) => (o == null ? i : null)).filter((i) => i != null);
  return { a, b, n, threads, h, local_n, team, owner, missing };
}

// global_result after each thread's turn in the critical section, in `order`.
export function ompTrapCritical(run, order) {
  let g = 0.0;
  return order.map((q) => { g += run.team[q].my_result; return { thread: q, global_result: g }; });
}

// C's %.Ne: two-digit exponent at least, as printf writes it.
export function cFormatE(x, digits = 14) {
  const [m, e] = x.toExponential(digits).split("e");
  const sign = e[0] === "-" ? "-" : "+";
  const d = e.replace(/^[+-]/, "");
  return `${m}e${sign}${d.length < 2 ? "0" + d : d}`;
}
/* ==== end note 11 ==== */

/* ==== note 12 ==== */

/* ---- what a reduction combines (note 12, omp_trap.c and result -= i) ----
   The iterations are dealt in blocks, the first (count % threads) threads one longer,
   which is the split libomp printed for 9 iterations: 3/2/2/2 on four threads, 5/4 on
   two (scheduleChunks "block"). Every thread's copy of the reduction variable starts at
   the identity, 0 for + and -, and applies `op` with its own items. At the end the copies
   are ADDED to the shared variable, which still holds its value from before the block,
   so that value counts once. For `-` that is the standard's rule: the partial results
   are added, not subtracted. Snapshots: before, fork, one per round of iterations,
   combine, and (when `after` is given) the statement after the loop. */
export const N12_TRAP = { a: 0, b: 10, n: 10 };
export const n12TrapF = (x) => x * x;

export function n12ReductionSetup(kind) {
  if (kind === "minus") {
    return { kind, op: "-", name: "result", init: 0,
      items: [1, 2, 3, 4].map((i) => ({ i, v: i, label: String(i) })) };
  }
  const { a, b, n } = N12_TRAP, h = (b - a) / n;
  return { kind, op: "+", name: "approx", init: (n12TrapF(a) + n12TrapF(b)) / 2, h,
    items: Array.from({ length: n - 1 }, (_, j) => { const i = j + 1; return { i, v: n12TrapF(a + i * h), label: `f(${i})` }; }),
    after: (x) => h * x };
}

export function n12ReductionRun(kind, threads) {
  const S = n12ReductionSetup(kind);
  const apply = (c, v) => (S.op === "-" ? c - v : c + v);
  const chunks = scheduleChunks(S.items.length, threads, "block");
  const own = chunks.map((c) => S.items.slice(c.start, c.end + 1));
  while (own.length < threads) own.push([]);
  const owner = S.items.map((_, j) => chunks.find((c) => j >= c.start && j <= c.end).thread);
  const steps = [];
  const copies = own.map(() => null);
  const push = (phase, extra = {}) => steps.push({ phase, shared: extra.shared ?? sharedNow, copies: copies.slice(), did: own.map(() => null), done: [], ...extra });
  let sharedNow = S.init;
  push("before");
  own.forEach((_, t) => { copies[t] = 0; });
  push("fork");
  const rounds = Math.max(...own.map((o) => o.length));
  const doneItems = [];
  for (let r = 0; r < rounds; r++) {
    const did = own.map((o, t) => {
      if (r >= o.length) return null;
      copies[t] = apply(copies[t], o[r].v);
      doneItems.push(o[r].i);
      return o[r];
    });
    steps.push({ phase: "iter", round: r, shared: sharedNow, copies: copies.slice(), did, done: doneItems.slice() });
  }
  const before = sharedNow;
  sharedNow = copies.reduce((acc, c) => acc + c, sharedNow);
  steps.push({ phase: "combine", shared: sharedNow, from: before, copies: copies.slice(), did: own.map(() => null), done: doneItems.slice() });
  if (S.after) steps.push({ phase: "after", shared: S.after(sharedNow), from: sharedNow, copies: copies.slice(), did: own.map(() => null), done: doneItems.slice() });
  let serial = S.init;
  for (const it of S.items) serial = apply(serial, it.v);
  if (S.after) serial = S.after(serial);
  return { ...S, threads, own, owner, steps, serial, result: steps[steps.length - 1].shared };
}

/* ---- the pi loop's factor, instruction by instruction (note 12) ----
   Solutions 1, 2 and 3 of the pi loop as LaneMachine programs, one step per AArch64
   instruction that clang -O0 emits for the loop body (trimmed: the k % 2 test, the
   2*k+1 conversion, k++ and the loop test are elided lines, not steps). Two threads,
   n = 2, so thread 0 runs k = 0 and thread 1 runs k = 1, the block split libomp uses.
   "carried" (solution 1) loads the shared factor for the term, then loads it again,
   negates it and stores it back. "shared" (solution 2) stores +1 or -1 into the shared
   factor, reloads x8 = &factor, then loads factor for the term. "private" (solution 3)
   stores and loads its own [sp, #80]. Every version keeps its copy of sum at
   [sp, #72] (the reduction's private copy) and ends with one combine, sum += copy,
   which the run-time library does for one thread at a time. */

// Runs `op` with the lane's k set first, so the figure can show which iteration it is in.
export class N12AtK extends Op {
  constructor(k, op) { super(op.key, op.say); this.k = k; this.op = op; this.late = op.late; }
  ready(m, lane) { return this.op.ready(m, lane); }
  exec(m, lane) { lane.locals.k = this.k; return this.op.exec(m, lane); }
}

// shared[addr] += lane.locals[local], one lane per tick (the run-time's lock or atomic).
export class N12Combine extends Op {
  constructor(key, local, addr) { super(key); this.local = local; this.addr = addr; }
  ready(m) { return m.n12CombinedAt !== m.t; }
  exec(m, lane) {
    m.n12CombinedAt = m.t;
    m.mem[this.addr] = m.mem[this.addr] + lane.locals[this.local];
    // the event's value is only the arrow's label, so it is rounded to 4 places
    return { kind: "store", lane: lane.id, addr: this.addr, reg: this.local, value: Math.round(m.mem[this.addr] * 1e4) / 1e4 };
  }
}

function n12PiIteration(version, k) {
  const even = k % 2 === 0, sign = even ? 1 : -1;
  const term = [
    new Compute("div", (l) => { l.regs.d1 = l.regs.d0 / (2 * k + 1); }),
    new LoadLocal("loadS", "d0", "sum"),
    new Compute("add", (l) => { l.regs.d0 = l.regs.d0 + l.regs.d1; }),
    new Compute("storeS", (l) => { l.locals.sum = l.regs.d0; }),
  ];
  let ops;
  if (version === "carried") {
    ops = [
      new Compute("x8", () => {}),
      new Load("loadF", "d0", "factor"),
      ...term,
      new Load("loadF2", "d0", "factor"),
      new Compute("neg", (l) => { l.regs.d0 = -l.regs.d0; }),
      new Store("storeF", "d0", "factor"),
    ];
  } else if (version === "shared") {
    ops = [
      new Compute(even ? "x8a" : "x8b", () => {}),
      new Compute(even ? "one" : "minus", (l) => { l.regs.d0 = sign; }),
      new Store(even ? "storeOne" : "storeMinus", "d0", "factor"),
      new Compute("x8c", () => {}),
      new Load("loadF", "d0", "factor"),
      ...term,
    ];
  } else {
    ops = [
      new Compute(even ? "one" : "minus", (l) => { l.regs.d0 = sign; }),
      new Compute(even ? "storeOne" : "storeMinus", (l) => { l.locals.factor = l.regs.d0; }),
      new LoadLocal("loadF", "d0", "factor"),
      ...term,
    ];
  }
  return ops.map((op) => new N12AtK(k, op));
}

export function n12PiMachine(version, { n = 2, threads = 2 } = {}) {
  const chunks = scheduleChunks(n, threads, "block");
  return new LaneMachine({
    // solution 1 sets factor = 1.0 before the loop; solution 2 never does, so it holds
    // nothing useful until a thread stores into it
    mem: version === "private" ? { sum: 0 } : { factor: version === "carried" ? 1 : null, sum: 0 },
    lanes: chunks.map((c) => ({
      program: [
        ...Array.from({ length: c.end - c.start + 1 }, (_, j) => n12PiIteration(version, c.start + j)).flat(),
        new N12Combine("combine", "sum", "sum"),
      ],
      regs: { d0: null, d1: null },
      locals: version === "private" ? { k: null, sum: 0, factor: null } : { k: null, sum: 0 },
    })),
  });
}

// Lane q joins at tick starts[q]; then every unfinished lane tries every tick.
export function n12RunFrom(m, starts, max = 64) {
  const out = [m.snapshot()];
  for (let t = 0; t < max && m.lanes.some((l) => l.pc < l.program.length); t++) {
    out.push(m.tick(m.lanes.filter((l) => l.pc < l.program.length && t >= (starts[l.id] || 0)).map((l) => l.id)));
  }
  return out;
}

// When each thread starts, per figure mode. "together" and "after" are solution 1's;
// "behind" (thread 1 one instruction behind) is the schedule for solutions 2 and 3.
export const N12_PI_STARTS = { together: [0, 0], after: [0, 9], behind: [0, 1] };

export function n12PiTrace(version, startsKey, opts = {}) {
  return n12RunFrom(n12PiMachine(version, opts), N12_PI_STARTS[startsKey]);
}

export function n12PiSerialSum(n = 2) {
  let s = 0, factor = 1;
  for (let k = 0; k < n; k++) { s += factor / (2 * k + 1); factor = -factor; }
  return s;
}

/* ---- default(none) on the pi loop (note 12) ----
   What clang 16 (-fopenmp, libomp) does with the pi loop's directive for each choice of
   clause per variable, compiled and run for every combination: with default(none) each
   of sum, factor and n that no clause names is an error, "variable 'X' must have
   explicitly specified data sharing attributes"; the loop index k is predetermined
   private, so leaving it out is not an error. Of the programs that compile, only
   reduction(+: sum) with a private factor printed the same value on every run; a shared
   sum or a shared factor races, and private(sum) leaves the outer sum at 0.0 (each
   thread's copy is discarded at the end of the block). */
export const N12_SCOPE_CHOICES = {
  sum: ["reduction", "shared", "private", "none"],
  factor: ["private", "shared", "none"],
  k: ["private", "none"],
  n: ["shared", "none"],
};
export const N12_SCOPE_ORDER = ["n", "factor", "sum"];   // first use in the block

export function n12ScopeClauses(pick) {
  const priv = ["k", "factor", "sum"].filter((v) => pick[v] === "private");
  const shared = ["sum", "factor", "n"].filter((v) => pick[v] === "shared");
  const out = [];
  if (pick.sum === "reduction") out.push("reduction(+: sum)");
  if (priv.length) out.push(`private(${priv.join(", ")})`);
  if (shared.length) out.push(`shared(${shared.join(", ")})`);
  return out;
}

export function n12ScopeVerdict(pick) {
  const missing = N12_SCOPE_ORDER.filter((v) => pick[v] === "none");
  if (missing.length) {
    return { compiles: false, missing,
      errors: missing.map((v) => `error: variable '${v}' must have explicitly specified data sharing attributes`) };
  }
  const races = [];
  if (pick.sum === "shared") races.push("sum");
  if (pick.factor === "shared") races.push("factor");
  if (pick.sum === "private") return { compiles: true, outcome: "zero", races };
  return { compiles: true, outcome: races.length ? "race" : "right", races };
}
/* ==== end note 12 ==== */

/* ==== note 13 ==== */

/* ---- odd-even sort: a team per phase, or one team for the whole sort (note 13) ----
   The two OpenMP versions of the note, a line per tick. "perPhase" is the first one,
   with a `parallel for` on each inner loop: thread 0 runs the phase loop alone, forks
   a team at every `parallel for`, and the team joins at the loop's implicit barrier,
   after which thread 1 goes back to the runtime's pool. "oneTeam" is the second: one
   `parallel` forks the team before the phase loop, every thread runs the phase loop
   itself (phase is private), each `for` splits the phase's compare-swaps, and its
   implicit barrier keeps the phases in order. Iterations are split in blocks, as the
   default schedule does. One compare-swap (the whole if body) is one tick, and the
   loop test is folded into the branch.

   Checked with clang and libomp, keys 9 7 8 6 and two threads (scratch oe.c, oe2.c,
   thr.c): the same keys after every phase in both versions; in an even phase thread 0
   gets i = 1 and thread 1 gets i = 3, in an odd phase thread 0 gets the one iteration;
   OMPT counts four parallel_begin events for the first version and one for the
   second; in the first version thread 1 begins an implicit task and enters the
   region's barrier in every region, odd phases included; and the process has one OS
   thread before the first region and two after it, after any number of regions. */

// Thread 0 reaches a parallel construct: a team of `size` threads, number `team` of the run.
export class OmpFork extends Op {
  constructor(key, team, fn) { super(key); this.team = team; this.fn = fn || null; }
  exec(m, lane) {
    m.mem.teams = this.team;
    lane.locals.team = this.team;
    if (this.fn) this.fn(lane, m);
    return { kind: "fork", lane: lane.id, team: this.team };
  }
}

// A worker waits in the pool until thread 0 has forked team `team`, then runs as its member.
export class OmpJoinTeam extends Op {
  constructor(key, team, fn) { super(key); this.team = team; this.fn = fn || null; }
  ready(m) { return (m.mem.teams || 0) >= this.team; }
  exec(m, lane) {
    lane.locals.team = this.team;
    if (this.fn) this.fn(lane, m);
    return { kind: "wake", lane: lane.id, team: this.team };
  }
}

// An implicit barrier: passes in the tick in which the last of `count` threads reaches it
// (OmpTeamMachine records every arrival before the tick runs, so lane order does not matter).
// `fn` runs as the thread leaves.
export class OmpBarrier extends Op {
  constructor(key, name, count, fn) { super(key); this.name = name; this.count = count; this.fn = fn || null; }
  ready(m) { return (m.ompArrived[this.name] || []).length >= this.count; }
  exec(m, lane) {
    if (this.fn) this.fn(lane, m);
    return { kind: "barrier", lane: lane.id, name: this.name };
  }
}

export class OmpTeamMachine extends LaneMachine {
  constructor(cfg) { super(cfg); this.ompArrived = {}; }

  tick(who) {
    for (const id of who) {
      const lane = this.lanes[id], op = lane.program[lane.pc];
      if (op instanceof OmpBarrier) {
        const at = (this.ompArrived[op.name] = this.ompArrived[op.name] || []);
        if (!at.includes(id)) at.push(id);
      }
    }
    return super.tick(who);
  }

  // A lane whose next step is joining a team that has not been forked is parked: it is
  // left out of the tick (no step, nothing in the time strip), unless thread 0 forks that
  // team in this very tick. Runs until every lane is done or parked.
  runTeam(max = 200) {
    const out = [this.snapshot()];
    for (let i = 0; i < max; i++) {
      const forking = (() => { const op = this.lanes[0].program[this.lanes[0].pc]; return op instanceof OmpFork ? op.team : 0; })();
      const who = [];
      for (const l of this.lanes) {
        const op = l.program[l.pc];
        const parked = op instanceof OmpJoinTeam && !op.ready(this) && op.team > forking;
        l.locals.parked = !!op && parked;
        if (op && !parked) who.push(l.id);
      }
      if (!who.length) break;
      out.push(this.tick(who));
    }
    return out;
  }
}

// The default schedule's blocks: the first (iterations % threads) threads get one more.
export function ompBlockSplit(iters, threads) {
  const q = Math.floor(iters.length / threads), r = iters.length % threads;
  const parts = [];
  let s = 0;
  for (let t = 0; t < threads; t++) { const len = q + (t < r ? 1 : 0); parts.push(iters.slice(s, s + len)); s += len; }
  return parts;
}

// The odd-even phase's loop indices (i) and the pair each compares.
export function oddEvenPhaseIters(phase, n) {
  const out = [];
  for (let i = 1; phase % 2 === 0 ? i < n : i < n - 1; i += 2) out.push(i);
  return out;
}
const oePair = (phase, i) => (phase % 2 === 0 ? [i - 1, i] : [i, i + 1]);

export const ODD_EVEN_TEAM_KEYS = [9, 7, 8, 6];

export function oddEvenTeamMachine(version, { keys = ODD_EVEN_TEAM_KEYS, threads = 2 } = {}) {
  const n = keys.length, perPhase = version === "perPhase";
  const ev = (ph) => (ph % 2 === 0 ? "E" : "O");
  // One compare-swap, as the if body: tmp is set only when the pair is swapped.
  const cmp = (ph, i) => new Compute(`cmp${ev(ph)}`, (l, m) => {
    const [lo, hi] = oePair(ph, i), a = [...m.mem.a], x = a[lo], y = a[hi], swapped = x > y;
    l.locals.i = i;
    if (swapped) { l.locals.tmp = ph % 2 === 0 ? x : y; a[lo] = y; a[hi] = x; m.mem.a = a; }
    l.locals.last = { phase: ph, i, lo, hi, x, y, swapped };
  });
  const branch = (ph) => new Compute(ph % 2 === 0 ? "even" : "odd", (l) => { l.locals.phase = ph; l.locals.share = null; });
  const exit = () => new Compute("exit", (l) => { l.locals.phase = n; });
  const share = (ph, t) => ompBlockSplit(oddEvenPhaseIters(ph, n), threads)[t];
  // Private copies of i and tmp exist only inside a region: fresh at the fork, gone at the join.
  const fresh = (ph, t) => (l) => { l.locals.i = null; l.locals.tmp = null; l.locals.share = share(ph, t); l.locals.last = null; };
  const gone = (l) => { l.locals.i = null; l.locals.tmp = null; l.locals.share = null; l.locals.team = null; };

  const program = (t) => {
    const ops = [];
    if (perPhase) {
      for (let ph = 0; ph < n; ph++) {
        if (t === 0) ops.push(branch(ph), new OmpFork(`fork${ev(ph)}`, ph + 1, fresh(ph, 0)));
        else ops.push(new OmpJoinTeam(`fork${ev(ph)}`, ph + 1, fresh(ph, t)));
        for (const i of share(ph, t)) ops.push(cmp(ph, i));
        ops.push(new OmpBarrier(`join${ev(ph)}`, `join${ph}`, threads, gone));
      }
      if (t === 0) ops.push(exit());
      else ops.push(new OmpJoinTeam("forkE", n + 1));   // back in the pool for good
    } else {
      ops.push(t === 0 ? new OmpFork("par", 1) : new OmpJoinTeam("par", 1));
      for (let ph = 0; ph < n; ph++) {
        ops.push(new Compute(ph % 2 === 0 ? "even" : "odd", (l) => { l.locals.phase = ph; l.locals.share = share(ph, t); }));
        for (const i of share(ph, t)) ops.push(cmp(ph, i));
        ops.push(new OmpBarrier(`bar${ev(ph)}`, `bar${ph}`, threads));
      }
      // phase is private here too, so thread 0's own phase is untouched by the loop
      ops.push(exit(), new OmpBarrier("end", "end", threads, (l) => { gone(l); l.locals.phase = null; }));
      if (t !== 0) ops.push(new OmpJoinTeam("par", 2));
    }
    return ops;
  };
  return new OmpTeamMachine({
    mem: { a: [...keys], teams: 0 },
    lanes: Array.from({ length: threads }, (_, t) => ({
      program: program(t),
      locals: { phase: null, i: null, tmp: null, team: null, share: null, last: null, parked: t !== 0 },
    })),
  });
}

export const oddEvenTeamTrace = (version, opts) => oddEvenTeamMachine(version, opts).runTeam();

// Counts the figures quote: teams forked, barriers passed by the team, ticks.
export function oddEvenTeamStats(trace) {
  const end = trace[trace.length - 1];
  const barriers = new Set();
  for (const s of trace) for (const e of s.events) if (e.kind === "barrier") barriers.add(e.name);
  return { teams: end.mem.teams, barriers: barriers.size, ticks: trace.length - 1, final: end.mem.a };
}
/* ==== end note 13 ==== */

/* ==== note 14 ==== */

/* ---- tasks on two threads: the shared pool (note 14) ----
   Both figures below run tasks the way LLVM's OpenMP runtime hands them out: a task
   goes into the queue of the thread that created it, and becomes visible to the other
   thread one tick later; a thread looking for work takes the newest task in its own
   queue, otherwise the oldest task in the other thread's queue (it steals). A thread
   suspended in a tied task (at a taskwait) may only start a descendant of that task.
   This is one legal schedule, the one the runtime's queues make likely; OpenMP itself
   only promises the waits. */
function taskPool() {
  const q = [[], []];   // per thread: [{ id, at }] in creation order
  return {
    q,
    push(tid, id, t) { q[tid].push({ id, at: t }); },
    // allowed(id) filters by the tied-task rule; returns the id taken, or null
    take(tid, t, allowed = () => true) {
      const mine = q[tid];
      for (let k = mine.length - 1; k >= 0; k--) if (mine[k].at < t && allowed(mine[k].id)) return mine.splice(k, 1)[0].id;
      const other = q[1 - tid];
      for (let k = 0; k < other.length; k++) if (other[k].at < t && allowed(other[k].id)) return other.splice(k, 1)[0].id;
      return null;
    },
    view() { return q.map((x) => x.map((e) => e.id)); },
  };
}

/* ---- fib with tasks and taskwait (note 14) ----
   fib(n) from the note, run by `#pragma omp parallel num_threads(2)` + `single`:
   thread 0 calls fib(n) inside single, thread 1 waits at the barrier at its end and
   runs tasks. One tick is one statement per thread; a child's store into its parent's
   i or j lands at the end of the tick, and a taskwait sees a child as finished from
   the next tick. Variants:
     "asis"      the note's code: task shared(i), task shared(j), taskwait;
     "noshared"  no shared clauses: i and j are firstprivate in each task, so a child
                 stores its result in its own copy and the parent's i, j stay 0;
     "nowait"    no taskwait: the parent adds i + j at once and returns, and a child
                 later stores into the i or j of a frame that has already returned.
   Checked against clang + libomp with two threads: asis prints fibs 0 1 1 2 3, both
   other variants print 0 1 0 0 0 (nowait also crashes now and then, from the stores
   into dead frames). */
export const FIB_VARIANTS = ["asis", "noshared", "nowait"];

export function fibSteps(n, variant) {
  if (n <= 1) return ["test", "leaf", "retLeaf"];
  return variant === "nowait" ? ["test", "taskI", "taskJ", "sum", "ret"] : ["test", "taskI", "taskJ", "wait", "sum", "ret"];
}

export function fibTaskRun({ n = 4, variant = "asis", maxTicks = 120 } = {}) {
  if (!FIB_VARIANTS.includes(variant)) throw new Error("unknown fib variant: " + variant);
  const shared = variant !== "noshared";
  const frames = [];
  const fibs = Array(n + 1).fill(0), fibsBy = Array(n + 1).fill(null);
  const mk = (k, parent, slot, task) => {
    const id = frames.length;
    frames.push({ id, n: k, parent, slot, task, kids: [], i: 0, j: 0, own: null, state: task ? "pool" : "run",
      thread: null, creator: null, startedAt: null, pc: 0, depth: parent == null ? 0 : frames[parent].depth + 1, ret: null, createdAt: null, doneAt: null });
    if (parent != null) frames[parent].kids.push(id);
    return id;
  };
  const root = mk(n, null, null, false);
  frames[root].thread = 0;
  const stacks = [[root], []];
  const pool = taskPool();
  let result = null, finished = false;
  const ancestors = (id) => { const a = []; for (let p = frames[id].parent; p != null; p = frames[p].parent) a.push(p); return a; };
  const copy = () => frames.map((f) => ({ ...f, kids: f.kids.slice() }));
  const snaps = [];
  const snap = (t, ran, events) => snaps.push({ t, frames: copy(), fibs: fibs.slice(), fibsBy: fibsBy.slice(), result, finished,
    stacks: stacks.map((s) => s.slice()), queues: pool.view(), events,
    lanes: [0, 1].map((tid) => ({ id: tid, name: `Thread ${tid}`, ran: ran[tid] || null, done: finished })) });
  snap(-1, [], []);

  const start = (tid, id, t, via) => {
    const f = frames[id];
    f.state = "run"; f.thread = tid; f.startedAt = t; stacks[tid].push(id);
    const ran = step(tid, t, true);
    ran.via = via; ran.stolen = f.creator !== tid;
    return ran;
  };

  // one statement of the frame on top of tid's stack; returns the lane's `ran`
  const events = [], late = [];
  function step(tid, t, took = false) {
    const f = frames[stacks[tid][stacks[tid].length - 1]];
    const what = fibSteps(f.n, variant)[f.pc];
    const ran = { key: what, frame: f.id, n: f.n, waiting: false, took };
    if (what === "test") f.pc++;
    else if (what === "taskI" || what === "taskJ") {
      const c = mk(f.n - (what === "taskI" ? 1 : 2), f.id, what === "taskI" ? "i" : "j", true);
      frames[c].createdAt = t; frames[c].creator = tid;
      if (!shared) frames[c].own = 0;      // firstprivate: a copy of the parent's 0
      pool.push(tid, c, t);
      ran.child = c;
      events.push({ kind: "create", tid, frame: f.id, child: c });
      f.pc++;
    } else if (what === "wait") {
      if (f.kids.every((c) => frames[c].state === "done" && frames[c].doneAt < t)) { f.state = "run"; f.pc++; ran.passed = true; }
      else {
        f.state = "wait";
        // the innermost suspended tied task on this stack: f itself if it is a task
        const tied = f.task ? f.id : null;
        const id = pool.take(tid, t, (c) => tied == null || ancestors(c).includes(tied));
        if (id == null) { ran.waiting = true; }
        else return start(tid, id, t, f.id);
      }
    } else if (what === "sum" || what === "leaf") {
      if (what === "sum") { ran.i = f.i; ran.j = f.j; }
      fibs[f.n] = what === "sum" ? f.i + f.j : f.n; fibsBy[f.n] = tid;
      ran.value = fibs[f.n];
      events.push({ kind: "fibs", tid, frame: f.id, n: f.n, value: fibs[f.n] });
      f.pc++;
    } else if (what === "ret" || what === "retLeaf") {
      const v = what === "retLeaf" ? f.n : fibs[f.n];
      f.ret = v; f.state = "done"; f.doneAt = t; f.pc++;
      stacks[tid].pop();
      ran.value = v;
      if (f.parent == null) { result = v; events.push({ kind: "result", tid, value: v }); }
      else if (!shared) { f.own = v; events.push({ kind: "own", tid, frame: f.id, slot: f.slot, value: v }); }
      else {
        const p = frames[f.parent];
        const dead = p.state === "done";
        late.push(() => { p[f.slot] = v; });   // lands at the end of the tick, like a Store
        ran.dead = dead;
        events.push({ kind: "assign", tid, frame: f.id, to: p.id, slot: f.slot, value: v, dead });
      }
    }
    return ran;
  }

  for (let t = 0; t < maxTicks && !finished; t++) {
    const ran = [];
    events.length = 0;
    for (const tid of [0, 1]) {
      if (stacks[tid].length) { ran[tid] = step(tid, t); continue; }
      // at the barrier at the end of single: run any task, or wait
      const id = pool.take(tid, t);
      if (id != null) ran[tid] = start(tid, id, t, "barrier");
      else ran[tid] = { key: "barrier", waiting: true, frame: null };
    }
    late.splice(0).forEach((w) => w());
    const allDone = frames.every((f) => f.state === "done") && stacks.every((s) => s.length === 0);
    if (allDone) finished = true;
    snap(t, ran, events.slice());
  }
  return snaps;
}

/* ---- a linked list traversed with tasks (note 14) ----
   `nodes` list nodes, two threads, `work` ticks per process(p). The walker runs
   p = head; while (p) { task; p = p->next; }, one statement per tick. Variants:
     "asis"      single + task firstprivate(p): each task carries the p it was made with;
     "nosingle"  no single: both threads walk the list, so each node gets two tasks;
     "shared"    single + task shared(p): a task reads the walker's p when it starts,
                 by which time p has moved on (and after the single block ends, p no
                 longer exists; the run on libomp read the NULL it held last).
   Checked against clang + libomp with two threads and four nodes: asis processes each
   node once, nosingle each node twice (once per thread, or twice on one), and shared
   almost always calls process(NULL) four times. */
export const LIST_VARIANTS = ["asis", "nosingle", "shared"];

export function listTaskRun({ nodes = 4, variant = "asis", work = 4, maxTicks = 80 } = {}) {
  if (!LIST_VARIANTS.includes(variant)) throw new Error("unknown list variant: " + variant);
  const walkers = variant === "nosingle" ? [0, 1] : [0];
  const pool = taskPool();
  const tasks = [];
  // per thread: walker state (pc in WALK, p) and the task it is running
  const WALK = ["init", "test", "task", "next"];
  const th = [0, 1].map((tid) => ({ walking: walkers.includes(tid), wpc: 0, p: null, scope: walkers.includes(tid), task: null, left: 0 }));
  const processed = Array.from({ length: nodes + 1 }, () => []);   // index 0 = NULL
  const snaps = [];
  let finished = false;
  const snap = (t, ran, events) => snaps.push({ t, finished, events,
    threads: th.map((x) => ({ walking: x.walking, p: x.p, scope: x.scope, task: x.task, left: x.left })),
    tasks: tasks.map((k) => ({ ...k })), queues: pool.view(), processed: processed.map((x) => x.slice()),
    lanes: [0, 1].map((tid) => ({ id: tid, name: `Thread ${tid}`, ran: ran[tid] || null, done: finished })) });
  snap(-1, [], []);
  const next = (p) => (p == null || p >= nodes ? null : p + 1);   // nodes are 1..nodes, NULL is null

  for (let t = 0; t < maxTicks && !finished; t++) {
    const ran = [], events = [];
    const pAtStart = th.map((x) => x.p);
    for (const tid of [0, 1]) {
      const x = th[tid];
      if (x.task != null) {                       // still running a task
        x.left -= 1;
        const k = tasks[x.task];
        ran[tid] = { key: "process", task: k.id, p: k.reads, waiting: false };
        if (x.left === 0) { k.state = "done"; k.doneAt = t; x.task = null; ran[tid].finishing = true; }
        continue;
      }
      if (x.walking) {
        const what = WALK[x.wpc];
        ran[tid] = { key: what, waiting: false };
        if (what === "init") { x.p = 1; x.wpc = 1; }
        else if (what === "test") {
          if (x.p == null) { x.walking = false; if (variant !== "nosingle") x.scope = false; ran[tid].exit = true; }
          else x.wpc = 2;
        } else if (what === "task") {
          const id = tasks.length;
          tasks.push({ id, creator: tid, made: x.p, reads: variant === "shared" ? null : x.p, state: "pool", runner: null, createdAt: t });
          pool.push(tid, id, t);
          ran[tid].task = id; ran[tid].p = x.p;
          events.push({ kind: "create", tid, task: id, p: x.p });
          x.wpc = 3;
        } else { x.p = next(x.p); x.wpc = 1; ran[tid].p = x.p; }
        continue;
      }
      // at a barrier (end of single, or of the parallel region): run a task or wait
      const id = pool.take(tid, t);
      if (id == null) { ran[tid] = { key: "barrier", waiting: true }; continue; }
      const k = tasks[id];
      // shared(p): the task reads the walker's p now (its value at the start of this tick)
      if (variant === "shared") k.reads = pAtStart[k.creator];
      k.state = "run"; k.runner = tid; k.startedAt = t;
      processed[k.reads == null ? 0 : k.reads].push(tid);
      x.task = id; x.left = work - 1;
      ran[tid] = { key: "process", task: id, p: k.reads, took: true, waiting: false };
      events.push({ kind: "start", tid, task: id, p: k.reads });
      if (x.left === 0) { k.state = "done"; k.doneAt = t; x.task = null; ran[tid].finishing = true; }
    }
    if (th.every((x) => !x.walking && x.task == null) && tasks.every((k) => k.state === "done")) finished = true;
    snap(t, ran, events);
  }
  return snaps;
}
/* ==== end note 14 ==== */

/* ==== note 15 ==== */

/* ---- the matrix-vector loop on one line of y (note 15) ----
   The wide matrix (8 rows) on two threads on two processors: thread 0 has rows 0-3,
   thread 1 rows 4-7, and all of y is one 64-byte line. Each lane runs clang -O0's
   AArch64 for its first row, cut to `iters` iterations of j: in "y" (y[i] += ...) every
   iteration loads y[i] and stores it back; in "tmp" the running sum lives in tmp on
   the thread's own stack and y[i] is stored once. LineLoad / LineStore are Load / Store
   plus the line's MESI state in each processor's cache (mesiStep, textbook variant: a
   write from S or I goes straight to M); a lane's `misses` counts its accesses to the
   line that were not hits. Products A[i][j]*x[j] are made-up small integers. */
const setLine = (m, r) => { m.mem.line = r.states; m.lanes.forEach((o) => { o.locals.line = r.states[o.id]; }); };

export class LineLoad extends Load {
  exec(m, lane) {
    const r = mesiStep(m.mem.line, lane.id, "read", { variant: "textbook" });
    setLine(m, r);
    if (!r.hit) lane.locals.misses += 1;
    // the event names the line, so the figure draws one cell for all of y; `elem` is the entry
    return { ...super.exec(m, lane), addr: "line", elem: this.addr, hit: r.hit, state: r.states[lane.id], supplier: r.supplier };
  }
}

export class LineStore extends Store {
  exec(m, lane) {
    const before = m.mem.line[lane.id];
    const r = mesiStep(m.mem.line, lane.id, "write", { variant: "textbook" });
    setLine(m, r);
    if (!r.hit) lane.locals.misses += 1;
    return { ...super.exec(m, lane), addr: "line", elem: this.addr, hit: r.hit, before, invalidated: r.moves.filter((x) => x.core !== lane.id && x.to === "I" && x.from !== "I").map((x) => x.core) };
  }
}

export const MATVEC_TMP_ROWS = [
  { row: 0, a: [2, 1, 3] },
  { row: 4, a: [1, 3, 2] },
];
export const MATVEC_TMP_X = [1, 2, 1];

export function matvecTmpMachine(mode = "y", { iters = 3 } = {}) {
  const lane = ({ row, a }) => {
    const y = `y[${row}]`;
    const ax = (j) => new Compute("loadAx", (l) => { l.regs.d0 = a[j]; l.regs.d1 = MATVEC_TMP_X[j]; l.locals.j = j; });
    const fma = new Compute("fma", (l) => { l.regs.d0 = l.regs.d0 * l.regs.d1 + l.regs.d2; });
    const body = [];
    if (mode === "y") {
      body.push(new LineStore("init", "d0", y));
      for (let j = 0; j < iters; j++) body.push(ax(j), new LineLoad("loadY", "d2", y), fma, new LineStore("storeY", "d0", y));
    } else {
      body.push(new Compute("initT", (l) => { l.locals.tmp = l.regs.d0; }));
      for (let j = 0; j < iters; j++) body.push(ax(j), new LoadLocal("loadT", "d2", "tmp"), fma, new Compute("storeT", (l) => { l.locals.tmp = l.regs.d0; }));
      body.push(new LoadLocal("loadT2", "d0", "tmp"), new LineStore("final", "d0", y));
    }
    return { name: `Thread ${row === 0 ? 0 : 1}`, program: body, regs: { d0: 0, d1: null, d2: null },
      locals: { row, j: null, tmp: mode === "tmp" ? null : undefined, line: "I", misses: 0 } };
  };
  return new LaneMachine({ mem: { "y[0]": null, "y[4]": null, line: ["I", "I"] }, lanes: MATVEC_TMP_ROWS.map(lane) });
}

// thread 1 starts `lag` ticks after thread 0; then both run every tick
export function matvecTmpTrace(mode = "y", { iters = 3, lag = 2 } = {}) {
  const m = matvecTmpMachine(mode, { iters });
  const sched = [];
  const len = Math.max(...m.lanes.map((l) => l.program.length));
  for (let t = 0; t < len + lag; t++) sched.push([0, 1].filter((id) => (id === 0 ? t < m.lanes[0].program.length : t >= lag && t - lag < m.lanes[1].program.length)));
  return m.run(sched);
}
/* ==== end note 15 ==== */

/* ==== note 16 ==== */

/* ---- the loop over A[4][8] as a grid of thread blocks (note 16, gpu-grid-blocks) ----
   Sizes are written x by y (columns by rows), labels "row,column", the order the
   figures of the note use. Element A[i][j] is number 8i + j in memory order.
   "rows": a grid of (4x1) blocks of (8x1) threads; block (0,c) handles row c of A.
   "tiles": a grid of (2x2) blocks of (4x2) threads; block (r,c) handles the 2-row,
   4-column tile at rows 2r.., columns 4c... Blocks are handed to the SMs in order,
   block k to SM k mod S, so with 4 blocks on 3 SMs block 1,1 waits for SM 0. A
   block's threads, numbered row by row, fill warps of GPU_WARP lanes in order. */
export const GPU_WARP = 32;
export const GPU_GRID_LAYOUTS = {
  rows:  { grid: [4, 1], block: [8, 1] },
  tiles: { grid: [2, 2], block: [4, 2] },
};

export function gpuGridMap(layout, sms) {
  const { grid: [gx, gy], block: [bx, by] } = GPU_GRID_LAYOUTS[layout];
  const nBlocks = gx * gy, perBlock = bx * by;
  const blocks = [];
  for (let r = 0; r < gy; r++) for (let c = 0; c < gx; c++) {
    const k = r * gx + c;
    blocks.push({ k, label: `${r},${c}`, row: r, col: c, sm: k % sms, wave: Math.floor(k / sms) });
  }
  const cells = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) {
    let blk, tr, tc;
    if (layout === "rows") { blk = blocks[i]; tr = 0; tc = j; }
    else { blk = blocks[Math.floor(i / by) * gx + Math.floor(j / bx)]; tr = i % by; tc = j % bx; }
    const lin = tr * bx + tc;
    cells.push({ i, j, block: blk.k, thread: `${tr},${tc}`, lin, warp: Math.floor(lin / GPU_WARP), lane: lin % GPU_WARP });
  }
  const smList = Array.from({ length: sms }, (_, s) => blocks.filter((b) => b.sm === s));
  const warpsPerBlock = Math.ceil(perBlock / GPU_WARP);
  return { blocks, cells, sms: smList, nBlocks, perBlock, warpsPerBlock,
    lanesUsed: perBlock, lanesTotal: warpsPerBlock * GPU_WARP, waves: Math.ceil(nBlocks / sms) };
}

/* ---- one warp scheduler hiding memory latency (note 16, warp-latency) ----
   Every warp runs the same program `rounds` times: one load from global memory,
   then `work` instructions that need the loaded value. The scheduler issues one
   instruction per cycle. It keeps issuing from the warp it issued from last while
   that warp can go on, and when it stalls switches, at no cost, to the oldest
   ready warp (lowest number): greedy-then-oldest. An instruction that needs the
   load can issue `latency` cycles after the load did; the next load needs nothing
   and follows the last instruction at once. So one warp's round takes
   latency + work cycles and keeps the issue slot busy for work + 1 of them, and
   about (latency + work) / (work + 1) warps hide the wait: 4 at latency 12 and 8
   at latency 28 with work 3. Per cycle: `issued` (warp or null) and per warp a
   state, one of "ld" / "op" (issued this cycle), "mem" (waiting for its load),
   "ready" (could issue, another warp did) or "done". Every warp is resident from
   cycle 0, so the first round starts with all loads back to back. */
export const GPU_LATENCIES = [12, 28];
export const GPU_WARP_COUNTS = [1, 2, 4, 8];
export function gpuWarpSchedule({ warps, latency, work = 3, rounds = 3 }) {
  const prog = [];
  for (let r = 0; r < rounds; r++) { prog.push("ld"); for (let k = 0; k < work; k++) prog.push("op"); }
  const W = Array.from({ length: warps }, () => ({ pc: 0, readyAt: 0, lastLd: -1, finish: null }));
  const cycles = [];
  let last = null;
  for (let t = 0; W.some((w) => w.pc < prog.length); t++) {
    const ok = (w) => w.pc < prog.length && w.readyAt <= t;
    let pick = last != null && ok(W[last]) ? last : W.findIndex(ok);
    if (pick < 0) pick = null;
    const states = W.map((w, q) => {
      if (w.pc >= prog.length) return "done";
      if (q === pick) return prog[w.pc];
      return w.readyAt > t ? "mem" : "ready";
    });
    if (pick != null) {
      const w = W[pick], kind = prog[w.pc];
      w.pc += 1;
      // the instruction after a load needs its value
      w.readyAt = kind === "ld" && w.pc < prog.length && prog[w.pc] === "op" ? t + latency : t + 1;
      if (w.pc >= prog.length) w.finish = t + 1;
      last = pick;
    }
    cycles.push({ t, issued: pick, states });
  }
  const total = cycles.length;
  const busy = cycles.filter((c) => c.issued != null).length;
  return { cycles, total, busy, idle: total - busy, util: busy / total,
    instructions: warps * prog.length, finish: W.map((w) => w.finish), progLen: prog.length };
}

// the longest run of cycles with an issue in every one, a steady-state check
export function gpuLongestBusyRun(sched) {
  let best = 0, cur = 0;
  for (const c of sched.cycles) { cur = c.issued != null ? cur + 1 : 0; best = Math.max(best, cur); }
  return best;
}

/* ---- if / else on the lanes of two warps (note 16, simt-branch) ----
   Pacheco and Malensek's branch: if (x[i] >= 0) x[i] += 1; else x[i] -= 2;
   Two warps of GPU_DEMO_LANES lanes each (32 on NVIDIA hardware). A warp first tests
   on every lane, then runs `x[i] += 1` with the lanes whose test failed masked
   off, then `x[i] -= 2` with the others masked off; a path no lane of the warp
   takes is skipped. Each warp has its own instruction stream, so the two warps
   step independently. Snapshots: per warp the line it ran ("test" / "then" /
   "else" / null when it has finished), the active-lane mask, x, and the test
   results seen so far. */
export const GPU_DEMO_LANES = 4;
export const GPU_BRANCH_SETS = {
  mixed:    [2, -3, 5, -1, 0, 4, -2, -6],
  grouped:  [2, 5, 0, 4, -3, -1, -2, -6],
  onemixed: [2, 5, 0, 4, -3, 1, -2, 6],
};

function warpPlan(xs) {
  const t = xs.some((v) => v >= 0), f = xs.some((v) => v < 0);
  return ["test", ...(t ? ["then"] : []), ...(f ? ["else"] : [])];
}

export function gpuBranchRun(set) {
  const x0 = GPU_BRANCH_SETS[set];
  const nW = x0.length / GPU_DEMO_LANES;
  const warps = Array.from({ length: nW }, (_, w) => x0.slice(w * GPU_DEMO_LANES, (w + 1) * GPU_DEMO_LANES));
  const plans = warps.map(warpPlan);
  const steps = Math.max(...plans.map((p) => p.length));
  const x = warps.map((xs) => xs.slice());
  const cond = warps.map((xs) => xs.map((v) => v >= 0));
  const snaps = [{ step: 0, warps: warps.map((_, w) => ({ line: null, mask: null, x: x[w].slice(), tested: false, changed: [] })) }];
  for (let s = 0; s < steps; s++) {
    snaps.push({ step: s + 1, warps: warps.map((_, w) => {
      const line = plans[w][s] ?? null;
      let mask = null; const changed = [];
      if (line === "test") mask = cond[w].map(() => true);
      if (line === "then" || line === "else") {
        mask = cond[w].map((c) => (line === "then" ? c : !c));
        mask.forEach((on, l) => { if (on) { x[w][l] += line === "then" ? 1 : -2; changed.push(l); } });
      }
      const prev = snaps[snaps.length - 1].warps[w];
      return { line, mask, x: x[w].slice(), tested: prev.tested || line === "test", changed };
    }) });
  }
  const laneSlots = plans.reduce((a, p) => a + p.length * GPU_DEMO_LANES, 0);
  const laneUsed = snaps.slice(1).reduce((a, sn) => a + sn.warps.reduce((b, w) => b + (w.mask ? w.mask.filter(Boolean).length : 0), 0), 0);
  return { snaps, plans, steps, cond, laneSlots, laneUsed };
}
/* ==== end note 16 ==== */

/* ==== notes 17-18 (CUDA) ==== */

/* ---- which element each thread of vecAddKernel adds (note 17, cuda-thread-index) ----
   i = blockIdx.x * blockDim.x + threadIdx.x for every thread of a 1D grid of 1D blocks of
   T threads. `blocks`: "round-up" launches (n + T - 1) / T blocks; "int-div" launches n / T,
   which is what ceil(n / T) gives when n and T are ints (the quotient is already truncated
   before ceil sees it). `guard`: whether the kernel tests i < n before it writes. */
export function cudaIndexRun({ n, T, blocks = "round-up", guard = true }) {
  const B = blocks === "round-up" ? Math.floor((n + T - 1) / T) : Math.floor(n / T);
  const threads = [];
  for (let b = 0; b < B; b++) {
    for (let t = 0; t < T; t++) {
      const i = b * T + t;
      threads.push({ b, t, i, status: i < n ? "writes" : guard ? "skips" : "out" });
    }
  }
  const covered = Math.min(n, B * T);
  return {
    n, T, B, total: B * T, threads,
    missing: n - covered,
    skips: threads.filter((x) => x.status === "skips").length,
    out: threads.filter((x) => x.status === "out").length,
  };
}

/* ---- the course's vector.cu, statement by statement (note 17, vector-cu-memory) ----
   main zeroes inhost[100], prints it, cudaMallocs 100 ints, launches vecinitKernel
   (device[i] = i, no bounds test), copies `bytes` back, frees, prints again. Variants:
   the file as written, a grid of 5 blocks, a 40-byte copy, and a launch with the file's
   unused BLKS and THREADSPBLKS (4 blocks of 256). Device memory fresh from cudaMalloc is
   uninitialized: null here, and null copied into inhost stays null ("whatever was there").
   `writer[i]` is the block that wrote device[i]. */
export const VECTOR_CU_VARIANTS = {
  asis:   { blocks: 10, threads: 10, bytes: 400 },
  half:   { blocks: 5,  threads: 10, bytes: 400 },
  bytes40:{ blocks: 10, threads: 10, bytes: 40 },
  macros: { blocks: 4,  threads: 256, bytes: 400 },
};
export const VECTOR_CU_STEPS = ["zero", "print0", "malloc", "launch", "copy", "free", "print1"];

export function vectorCuRun(variant = "asis") {
  const { blocks, threads, bytes } = VECTOR_CU_VARIANTS[variant];
  const N = 100;
  const snaps = [];
  let host = Array(N).fill(0);
  let device = null, writer = null, freed = false, oob = 0, copied = 0;
  const push = (key) => snaps.push({ key, host: host.slice(), device: device ? device.slice() : null,
    writer: writer ? writer.slice() : null, freed, oob, copied });
  push("zero");
  push("print0");
  device = Array(N).fill(null);
  writer = Array(N).fill(null);
  push("malloc");
  for (let b = 0; b < blocks; b++) {
    for (let t = 0; t < threads; t++) {
      const i = t + threads * b;
      if (i < N) { device[i] = i; writer[i] = b; } else oob++;
    }
  }
  push("launch");
  copied = Math.min(N, Math.floor(bytes / 4));
  for (let j = 0; j < copied; j++) host[j] = device[j];
  push("copy");
  freed = true;
  push("free");
  push("print1");
  return snaps;
}

/* ---- one thread of the one-block MatrixMulKernel (note 17, matmul-one-block) ----
   Width 4, Md and Nd row-major. Thread (tx, ty) computes Pd[ty * Width + tx] as the dot
   product of row ty of Md and column tx of Nd; one snapshot per statement: Pvalue = 0,
   the four trips of the k loop, the store. */
export const MATMUL_W = 4;
export const MATMUL_M = [1, 2, 0, 3, 2, 1, 1, 0, 0, 3, 2, 1, 1, 0, 1, 2];
export const MATMUL_N = [2, 0, 1, 1, 1, 3, 0, 2, 0, 1, 2, 1, 3, 1, 1, 0];

export function matmulProduct(M = MATMUL_M, N = MATMUL_N, W = MATMUL_W) {
  const P = [];
  for (let r = 0; r < W; r++) {
    for (let c = 0; c < W; c++) {
      let s = 0;
      for (let k = 0; k < W; k++) s += M[r * W + k] * N[k * W + c];
      P.push(s);
    }
  }
  return P;
}

export function matmulThreadRun({ tx, ty, M = MATMUL_M, N = MATMUL_N, W = MATMUL_W }) {
  const steps = [{ key: "init", k: null, Pvalue: 0 }];
  let p = 0;
  for (let k = 0; k < W; k++) {
    const mi = ty * W + k, ni = k * W + tx;
    p += M[mi] * N[ni];
    steps.push({ key: "k", k, mi, ni, a: M[mi], b: N[ni], Pvalue: p });
  }
  steps.push({ key: "store", k: null, pi: ty * W + tx, Pvalue: p });
  return steps;
}

/* ---- the tiled MatrixMulKernel: which block and thread own Pd[Row][Col] (note 18) ----
   dimGrid(Width / TILE_WIDTH, Width / TILE_WIDTH), dimBlock(TILE_WIDTH, TILE_WIDTH);
   Row = blockIdx.y * TILE_WIDTH + threadIdx.y, Col = blockIdx.x * TILE_WIDTH + threadIdx.x. */
export function tiledOwner({ W, tile, row, col }) {
  const bx = Math.floor(col / tile), by = Math.floor(row / tile);
  const tx = col % tile, ty = row % tile;
  return {
    bx, by, tx, ty,
    Row: by * tile + ty, Col: bx * tile + tx,
    grid: W / tile, blocks: (W / tile) ** 2, perBlock: tile * tile,
  };
}

/* ---- how many blocks of a tile size fit on one SM (note 18, block-config-sm) ----
   Only the three limits the exercise gives: threads per block, threads per SM, blocks per
   SM (registers and shared memory ignored). GT200 is the exercise's; the others are the
   compute capability table's full-chip rows. */
export const SM_DEVICES = [
  { key: "gt200", name: "GT200", cc: "1.3", perBlock: 512, perSM: 1024, blocksPerSM: 8 },
  { key: "fermi", name: "Fermi GF100", cc: "2.0", perBlock: 1024, perSM: 1536, blocksPerSM: 8 },
  { key: "kepler", name: "Kepler GK110", cc: "3.5", perBlock: 1024, perSM: 2048, blocksPerSM: 16 },
  { key: "volta", name: "Volta GV100", cc: "7.0", perBlock: 1024, perSM: 2048, blocksPerSM: 32 },
];

export function blockFit(dev, tileW, warp = 32) {
  const T = tileW * tileW;
  if (T > dev.perBlock) return { T, ok: false, blocks: 0, threads: 0, warps: 0, share: 0, limitedBy: "perBlock" };
  const byThreads = Math.floor(dev.perSM / T);
  const blocks = Math.min(dev.blocksPerSM, byThreads);
  const threads = blocks * T;
  const limitedBy = byThreads < dev.blocksPerSM ? "threads" : byThreads === dev.blocksPerSM ? "both" : "blocks";
  return { T, ok: true, blocks, threads, warps: blocks * Math.ceil(T / warp), share: threads / dev.perSM, limitedBy };
}

/* ---- launch limits that settings.cu reports (note 18, matmul-launch-limits) ----
   maxThreadsPerBlock, maxThreadsDim and maxGridSize for a compute capability 1.x device
   (GT200, compute capability 1.3) and for every compute capability from 3.0 on. The two
   matrix-multiplication launches: "one" is note 17's one-block kernel, dimGrid(1, 1) and
   dimBlock(Width, Width); "tiled" is dimGrid(Width / 16, Width / 16), dimBlock(16, 16).
   A launch that breaks a limit does not run, and cudaGetLastError reports it. */
export const LAUNCH_LIMITS = {
  cc13: { name: "compute capability 1.3 (GT200)", maxThreadsPerBlock: 512, maxThreadsDim: [512, 512, 64], maxGridSize: [65535, 65535, 1] },
  cc30: { name: "compute capability 3.0 and later", maxThreadsPerBlock: 1024, maxThreadsDim: [1024, 1024, 64], maxGridSize: [2147483647, 65535, 65535] },
};

export function matmulLaunch(version, W, tile = 16) {
  return version === "one"
    ? { grid: [1, 1, 1], block: [W, W, 1] }
    : { grid: [W / tile, W / tile, 1], block: [tile, tile, 1] };
}

export function launchCheck(lim, { grid, block }) {
  const threads = block[0] * block[1] * block[2];
  const broken = [];
  if (threads > lim.maxThreadsPerBlock) broken.push({ what: "maxThreadsPerBlock", got: threads, max: lim.maxThreadsPerBlock });
  block.forEach((v, d) => { if (v > lim.maxThreadsDim[d]) broken.push({ what: `maxThreadsDim[${d}]`, got: v, max: lim.maxThreadsDim[d] }); });
  grid.forEach((v, d) => { if (v > lim.maxGridSize[d]) broken.push({ what: `maxGridSize[${d}]`, got: v, max: lim.maxGridSize[d] }); });
  return { threads, blocks: grid[0] * grid[1] * grid[2], ok: broken.length === 0, broken };
}
/* ==== end notes 17-18 ==== */

/* ==== note 19 (CUDA III) ==== */

/* ---- the shared-memory MatrixMulKernel, one block at a time (tiled-matmul-phases) ----
   Width W, TILE_WIDTH T, block (bx, by). Every thread of the block runs the same steps, so
   one snapshot covers the whole block: Pvalue = 0, then for each phase m the collaborative
   load (thread (tx, ty) copies Md[Row][m*T + tx] to Mds[ty][tx] and Nd[m*T + ty][Col] to
   Nds[ty][tx]), the first __syncthreads, one step per k of the inner loop
   (Pvalue += Mds[ty][k] * Nds[k][tx]), the second __syncthreads; finally the store.
   `loads` counts this block's global loads so far; `untiled` is what the kernel without
   shared memory would load for the same block (2 * W per thread). */
export function tiledPhaseRun({ bx = 0, by = 0, W = MATMUL_W, T = 2, M = MATMUL_M, N = MATMUL_N } = {}) {
  const phases = W / T;
  const Pv = Array.from({ length: T }, () => Array(T).fill(0));
  let Mds = null, Nds = null, loads = 0;
  const snaps = [];
  const grid = (g) => (g ? g.map((r) => r.map((c) => (c ? { ...c } : null))) : null);
  const push = (s) => snaps.push({
    ...s, Mds: grid(Mds), Nds: grid(Nds), Pvalue: Pv.map((r) => r.slice()), loads,
    untiled: 2 * W * T * T, phases,
  });
  push({ key: "init", m: null, k: null });
  for (let m = 0; m < phases; m++) {
    Mds = Array.from({ length: T }, () => Array(T).fill(null));
    Nds = Array.from({ length: T }, () => Array(T).fill(null));
    for (let ty = 0; ty < T; ty++) {
      for (let tx = 0; tx < T; tx++) {
        const Row = by * T + ty, Col = bx * T + tx;
        const mr = Row, mc = m * T + tx, nr = m * T + ty, nc = Col;
        Mds[ty][tx] = { v: M[mr * W + mc], r: mr, c: mc, tx, ty };
        Nds[ty][tx] = { v: N[nr * W + nc], r: nr, c: nc, tx, ty };
        loads += 2;
      }
    }
    push({ key: "load", m, k: null });
    push({ key: "sync1", m, k: null });
    for (let k = 0; k < T; k++) {
      const terms = [];
      for (let ty = 0; ty < T; ty++) {
        const row = [];
        for (let tx = 0; tx < T; tx++) {
          const a = Mds[ty][k].v, b = Nds[k][tx].v;
          Pv[ty][tx] += a * b;
          row.push({ a, b });
        }
        terms.push(row);
      }
      push({ key: "k", m, k, terms });
    }
    push({ key: "sync2", m, k: null });
  }
  push({ key: "store", m: null, k: null });
  return snaps;
}

/* Global traffic of the two matrix-multiplication kernels for Width W and TILE_WIDTH T.
   Untiled: every thread loads a row of Md and a column of Nd, 2 * W loads for 2 * W
   flops (CGMA 1). Tiled: W / T phases, two loads per thread per phase, and T multiply-adds
   per phase, so CGMA T. */
export function tiledTraffic(W, T) {
  const phases = W / T;
  const perThreadTiled = 2 * phases, perThreadUntiled = 2 * W;
  return {
    phases, perThreadTiled, perThreadUntiled,
    tiled: W * W * perThreadTiled, untiled: W * W * perThreadUntiled,
    cgmaTiled: (2 * W) / perThreadTiled, cgmaUntiled: (2 * W) / perThreadUntiled,
    sharedBytesPerBlock: 2 * T * T * 4,
  };
}

/* The flop rate global memory can feed: bandwidth (GB/s) / bytes per operand * CGMA,
   capped by the peak. G80: 86.4 GB/s, 4-byte floats, 367 GFLOPS peak. */
export const G80_MEM = { bandwidth: 86.4, peak: 367 };
export function memoryBound({ bandwidth, peak }, cgma, bytes = 4) {
  const feed = (bandwidth / bytes) * cgma;
  return { operands: bandwidth / bytes, feed, gflops: Math.min(feed, peak), bound: feed < peak ? "memory" : "compute" };
}

/* ---- how many blocks one SM holds (occupancy-g80) ----
   Each SM limit gives a count of blocks: thread slots / threads per block, block slots,
   registers / (registers per thread * threads per block), shared memory / shared memory
   per block. The SM holds the smallest; the limits that reach it are the binding ones.
   Allocation granularity is ignored, as in the G80 examples. */
export const G80_SM = { name: "G80", threadsPerSM: 768, blocksPerSM: 8, regsPerSM: 8192, smemPerSM: 16384, threadsPerBlock: 512 };

export function smOccupancy(dev, { threads, regs = 0, smem = 0 }) {
  if (threads > dev.threadsPerBlock) return { ok: false, blocks: 0, threads: 0, limits: {}, binding: ["threadsPerBlock"] };
  const limits = {
    threads: Math.floor(dev.threadsPerSM / threads),
    blocks: dev.blocksPerSM,
    regs: regs > 0 && dev.regsPerSM != null ? Math.floor(dev.regsPerSM / (regs * threads)) : Infinity,
    smem: smem > 0 && dev.smemPerSM != null ? Math.floor(dev.smemPerSM / smem) : Infinity,
  };
  const blocks = Math.min(...Object.values(limits));
  const binding = Object.keys(limits).filter((k) => limits[k] === blocks);
  return { ok: true, blocks, threads: blocks * threads, limits, binding };
}

/* Divergent warps of a 1D launch over n elements with blocks of T threads and the usual
   `if (i < n)`: a warp diverges when some of its threads pass the test and some do not. */
export function boundaryWarps(n, T, warp = 32) {
  const B = Math.ceil(n / T), total = B * T;
  let divergent = 0, idle = 0;
  for (let b = 0; b < B; b++) {
    for (let w = 0; w * warp < T; w++) {
      const lo = b * T + w * warp, hi = Math.min(lo + warp, (b + 1) * T) - 1;
      if (lo >= n) idle++;
      else if (hi >= n) divergent++;
    }
  }
  return { blocks: B, threads: total, divergent, idle };
}
/* ==== end note 19 ==== */
