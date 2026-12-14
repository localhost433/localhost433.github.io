/* AUTO-GENERATED from odd-even-fork-per-phase.jsx by `npm run build:artifacts`. Do not edit. */
import { LaneWalk } from "@course";
import { oddEvenTeamTrace, oddEvenTeamStats } from "@course/logic";

/* Note 13's first OpenMP odd-even sort (a `parallel for` on each inner loop), as a
   LaneWalk on the keys of the note's table, 9 7 8 6, with two threads. The listing is
   the note's code; the two comment lines marking the implicit barrier and join are
   added, since that step has no line of its own. The trace is oddEvenTeamTrace
   ("perPhase") in _logic.mjs, checked against the C under clang and libomp (scratch
   oe.c, oe2.c, thr.c): four parallel regions, the same thread 1 in each, and in odd
   phases thread 1 joins the team with no iteration and waits at the barrier. The
   iterations are split as libomp's default schedule split them. */

const LISTING = [{
  t: "for (phase = 0; phase < n; phase++) {",
  key: "exit"
}, {
  t: "   if (phase % 2 == 0)",
  key: "even"
}, {
  t: "#     pragma omp parallel for num_threads(thread_count) \\",
  key: "forkE"
}, {
  t: "         default(none) shared(a, n) private(i, tmp)"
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
  t: "      }  /* implicit barrier, then the team joins */",
  key: "joinE"
}, {
  t: "   else",
  key: "odd"
}, {
  t: "#     pragma omp parallel for num_threads(thread_count) \\",
  key: "forkO"
}, {
  t: "         default(none) shared(a, n) private(i, tmp)"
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
  t: "      }  /* implicit barrier, then the team joins */",
  key: "joinO"
}, {
  t: "}"
}];
const STRIP = {
  even: "if",
  odd: "else",
  forkE: "fork",
  forkO: "fork",
  cmpE: "swap",
  cmpO: "swap",
  joinE: "join",
  joinO: "join",
  exit: "exit"
};
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
const shareText = share => share && share.length ? `its share is \`i = ${share.join(", ")}\`` : "this phase has no iteration for it";
function say(ran, l, snap) {
  const loc = l.locals;
  switch (ran.key) {
    case "even":
    case "odd":
      return `\`phase = ${loc.phase}\`: \`phase < n\` holds and \`phase\` is ${ran.key}, so it takes the \`${ran.key === "even" ? "if" : "else"}\` branch.`;
    case "forkE":
    case "forkO":
      if (l.id === 0) return `reaches the \`parallel for\` and forks team ${loc.team}, of two threads; ${shareText(loc.share)}.`;
      return `${loc.team === 1 ? "is created by the run-time system" : "leaves the pool"} and becomes thread 1 of team ${loc.team}; ${shareText(loc.share)}.`;
    case "cmpE":
    case "cmpO":
      {
        const c = loc.last;
        return `\`i = ${c.i}\`: \`a[${c.lo}] = ${c.x}\` and \`a[${c.hi}] = ${c.y}\` ${c.swapped ? "are out of order, so it swaps them" : "are in order, so it leaves them"}.`;
      }
    case "joinE":
    case "joinO":
      if (ran.waiting) return loc.share && loc.share.length ? "waits at the implicit barrier." : "has nothing to do and waits at the implicit barrier.";
      return l.id === 0 ? "passes the barrier; the team joins, and thread 0 goes on alone." : "passes the barrier and goes back to the pool.";
    case "exit":
      return `\`phase = ${loc.phase}\`, so \`phase < n\` fails and the sort is over.`;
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
export default function OddEvenForkPerPhase() {
  return LaneWalk({
    title: "A parallel for in every phase: fork, compare-swap, join",
    srTitle: "Two threads run the first OpenMP odd-even sort on the keys 9 7 8 6: thread 0 runs the phase loop alone and forks a team at every parallel for; thread 1 joins each team, does its share of the compare-swaps, waits at the implicit barrier and goes back to the pool when the team joins.",
    trace: () => oddEvenTeamTrace("perPhase"),
    shared: () => [{
      addr: "a",
      get: snap => snap.mem.a.join(" "),
      note: "shared: `a[0]` to `a[3]`"
    }],
    cells: (_m, l) => [...(l.id === 0 ? [{
      name: "phase",
      get: x => x.locals.phase
    }] : []), {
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
    listingLabel: "the code, with the barrier and join marked",
    say,
    strip: ran => STRIP[ran.key] || ran.key,
    note: (snap, k, trace) => {
      if (k !== trace.length - 1) return null;
      const st = oddEvenTeamStats(trace);
      return {
        tone: null,
        text: `\`a = ${st.final.join(" ")}\`. The four phases forked and joined ${WORDS[st.teams]} teams, and in both odd phases thread 1 was woken only to wait at the barrier, since the single compare-swap went to thread 0.`
      };
    },
    intro: () => "Before time 0. Only thread 0 exists; it runs the phase loop by itself. `phase` is its own variable, and `i` and `tmp` get a private copy in every team.",
    footer: () => "One step is one line of code, not a measurement: a fork or a join costs far more than a compare-swap. Thread 1 is the same thread in every team; between regions it waits in the run-time system's pool."
  });
}