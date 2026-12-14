/* AUTO-GENERATED from odd-even-one-team.jsx by `npm run build:artifacts`. Do not edit. */
import { LaneWalk } from "@course";
import { oddEvenTeamTrace, oddEvenTeamStats } from "@course/logic";

/* Note 13's second OpenMP odd-even sort (one `parallel` around the phase loop, a `for`
   on each inner loop), as a LaneWalk on the keys 9 7 8 6 with two threads, the same
   setting as odd-even-fork-per-phase so the two time strips compare. The listing is the
   note's code; the comments marking the implicit barriers and the join are added. The
   trace is oddEvenTeamTrace("oneTeam") in _logic.mjs, checked against the C under
   clang and libomp (scratch oe.c, oe2.c): one parallel region, the same keys after
   every phase as the first version, and a workshare barrier after every `for`. The
   iterations are split as libomp's default schedule split them; a fork or a join costs
   far more than a compare-swap, which the one-line-per-step clock does not show. */

const LISTING = [{
  t: "#  pragma omp parallel num_threads(thread_count) \\",
  key: "par"
}, {
  t: "      default(none) shared(a, n) private(i, tmp, phase)"
}, {
  t: "for (phase = 0; phase < n; phase++) {",
  key: "exit"
}, {
  t: "   if (phase % 2 == 0)",
  key: "even"
}, {
  t: "#     pragma omp for"
}, {
  t: "      for (i = 1; i < n; i += 2) {"
}, {
  t: "         if (a[i-1] > a[i]) {",
  key: "cmpE"
}, {
  t: "            tmp = a[i-1];"
}, {
  t: "            a[i-1] = a[i];"
}, {
  t: "            a[i] = tmp;"
}, {
  t: "         }"
}, {
  t: "      }  /* implicit barrier */",
  key: "barE"
}, {
  t: "   else",
  key: "odd"
}, {
  t: "#     pragma omp for"
}, {
  t: "      for (i = 1; i < n-1; i += 2) {"
}, {
  t: "         if (a[i] > a[i+1]) {",
  key: "cmpO"
}, {
  t: "            tmp = a[i+1];"
}, {
  t: "            a[i+1] = a[i];"
}, {
  t: "            a[i] = tmp;"
}, {
  t: "         }"
}, {
  t: "      }  /* implicit barrier */",
  key: "barO"
}, {
  t: "}  /* end of parallel: barrier, then the team joins */",
  key: "end"
}];
const STRIP = {
  par: "fork",
  even: "if",
  odd: "else",
  cmpE: "swap",
  cmpO: "swap",
  barE: "bar",
  barO: "bar",
  exit: "exit",
  end: "join"
};
const shareText = share => share && share.length ? `the \`for\` gives it \`i = ${share.join(", ")}\`` : "the `for` has no iteration for it";
function say(ran, l) {
  const loc = l.locals;
  switch (ran.key) {
    case "par":
      return l.id === 0 ? "reaches `parallel` and forks a team of two threads, the only one of the sort." : "is created by the run-time system and becomes thread 1 of the team.";
    case "even":
    case "odd":
      return `\`phase = ${loc.phase}\`, its own copy: it takes the \`${ran.key === "even" ? "if" : "else"}\` branch, and ${shareText(loc.share)}.`;
    case "cmpE":
    case "cmpO":
      {
        const c = loc.last;
        return `\`i = ${c.i}\`: \`a[${c.lo}] = ${c.x}\` and \`a[${c.hi}] = ${c.y}\` ${c.swapped ? "are out of order, so it swaps them" : "are in order, so it leaves them"}.`;
      }
    case "barE":
    case "barO":
      if (ran.waiting) return "has no iteration and waits at the implicit barrier of the `for`.";
      return l.id === 0 ? `passes the barrier: every compare-swap of phase ${loc.phase} is done.` : "passes the same barrier.";
    case "exit":
      return `\`phase = ${loc.phase}\`, so its own \`phase < n\` fails and it leaves the loop.`;
    case "end":
      return l.id === 0 ? "passes the barrier at the end of `parallel`; the team joins, and thread 0 goes on alone." : "passes it and goes back to the pool.";
    default:
      return null;
  }
}
const narrowView = () => typeof window !== "undefined" && window.innerWidth < 600;
function sub(_m, l, snap) {
  if (l.id === 0) return `forked ${snap.mem.teams} team${snap.mem.teams === 1 ? "" : "s"}`;
  if (snap.mem.teams === 0) return "not created yet";
  return l.locals.team ? `in team ${l.locals.team}` : "parked in the pool";
}
export default function OddEvenOneTeam() {
  return LaneWalk({
    title: "One parallel region for the whole sort: fork once, a barrier per phase",
    srTitle: "Two threads run the second OpenMP odd-even sort on the keys 9 7 8 6: thread 0 forks one team before the phase loop, both threads run the phase loop with their own phase, each for directive splits a phase's compare-swaps, and the implicit barrier at the end of each for keeps the phases in order.",
    trace: () => oddEvenTeamTrace("oneTeam"),
    shared: () => [{
      addr: "a",
      get: snap => snap.mem.a.join(" "),
      note: "shared: `a[0]` to `a[3]`"
    }],
    cells: () => [{
      name: "phase",
      get: x => x.locals.phase
    }, {
      name: "i",
      get: x => x.locals.i
    },
    // the cards are too narrow for three cells below 600 px (LaneWalk's narrow layout)
    ...(narrowView() ? [] : [{
      name: "tmp",
      get: x => x.locals.tmp
    }])],
    sub,
    waitingText: () => "waiting at the implicit barrier",
    listing: () => LISTING,
    lang: "cpp",
    listingLabel: "the code, with the barriers and join marked",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    note: (snap, k, trace) => {
      if (k !== trace.length - 1) return null;
      const st = oddEvenTeamStats(trace);
      return {
        tone: null,
        text: `\`a = ${st.final.join(" ")}\`, as in the first version, with one fork and one join where the first version had four of each. Both threads ran the phase loop with their own \`phase\`, and the barrier at the end of each \`for\` kept the phases in order.`
      };
    },
    intro: () => "Before time 0. Only thread 0 exists. This time it forks before the phase loop, and every thread of the team runs the whole loop with its own private `phase`, `i` and `tmp`.",
    footer: () => "One step is one line of code, not a measurement. Against the first version, thread 1 now has an entry at every time, because it runs the loop control too, and its only fork is at time 0."
  });
}