/* AUTO-GENERATED from message-pass.jsx by `npm run build:artifacts`. Do not edit. */
import { LaneWalk } from "@course";
import { LaneMachine, Compute, Send, Recv } from "@course/logic";

/* Note 04's message-passing sketch: process 1 sends a greeting, process 0 receives
   and prints it. Each process has its own `message`; nothing is shared, so the only
   way the string reaches process 0 is through the channel drawn between them. Two
   orders: process 0 reaches Receive first and blocks until the message lands, or
   process 1 sends first and the message waits in the channel. Send/Recv are the
   note's generic calls, so the listing is the C itself, not assembly. */

const GREETING = '"Greetings from process 1"';
const LISTING = [{
  t: "char message[100];"
}, {
  t: "my_rank = Get_rank();",
  key: "rank"
}, {
  t: "if (my_rank == 1) {"
}, {
  t: '    sprintf(message, "Greetings from process 1");',
  key: "sprintf"
}, {
  t: "    Send(message, MSG_CHAR, 100, 0);",
  key: "send"
}, {
  t: "} else if (my_rank == 0) {"
}, {
  t: "    Receive(message, MSG_CHAR, 100, 1);",
  key: "recv"
}, {
  t: '    printf("Process 0 > Received: %s\\n", message);',
  key: "printf"
}, {
  t: "}"
}];
function machine() {
  return new LaneMachine({
    lanes: [{
      name: "Process 0",
      locals: {
        my_rank: null,
        message: null
      },
      program: [new Compute("rank", l => {
        l.locals.my_rank = 0;
      }), new Recv("recv", 1, "message"), new Compute("printf", l => {
        l.locals.out = `Process 0 > Received: ${l.locals.message.slice(1, -1)}`;
      })]
    }, {
      name: "Process 1",
      locals: {
        my_rank: null,
        message: null
      },
      program: [new Compute("rank", l => {
        l.locals.my_rank = 1;
      }), new Compute("sprintf", l => {
        l.locals.message = GREETING;
      }), new Send("send", 0, l => l.locals.message, "message")]
    }]
  });
}
const SCHEDULES = {
  // both start together, so process 0 is waiting in Receive before the message exists
  together: null,
  // process 1 runs to completion first; the message waits in the channel
  sender: [[1], [1], [1], [0], [0], [0]]
};
function say(ran, l) {
  switch (ran.key) {
    case "rank":
      return `learns \`my_rank = ${l.locals.my_rank}\`.`;
    case "sprintf":
      return "writes the greeting into its own `message`.";
    case "send":
      return "calls `Send`: 100 chars leave for process 0.";
    case "recv":
      return ran.waiting ? "is in `Receive`, but nothing has arrived from process 1, so it waits." : "returns from `Receive`: its own `message` now holds the greeting.";
    case "printf":
      return `prints \`${l.locals.out}\`.`;
    default:
      return null;
  }
}
export default function MessagePass() {
  return LaneWalk({
    title: "Process 1 sends, process 0 receives",
    srTitle: "Two processes with no shared memory: process 1 writes a greeting into its own message buffer and sends it; process 0 blocks in Receive until the message arrives through the channel, then prints it.",
    modeLabel: "who gets there first",
    modes: [{
      key: "together",
      label: "process 0 waits"
    }, {
      key: "sender",
      label: "process 1 sends first"
    }],
    trace: mode => SCHEDULES[mode] ? machine().run(SCHEDULES[mode]) : machine().runAll(),
    shared: () => [{
      addr: "net",
      label: "in flight, 1 → 0",
      chan: "1>0",
      small: true,
      get: snap => (snap.chans["1>0"] || []).length ? GREETING : "nothing",
      note: "the only path between the two: there is no shared memory"
    }],
    cells: () => [{
      name: "message",
      get: l => l.locals.message,
      small: true
    }],
    sub: (_m, l) => `my_rank = ${l.locals.my_rank ?? "?"}`,
    waitingText: () => "blocked in `Receive`",
    listing: () => LISTING,
    lang: "cpp",
    listingLabel: "the program both processes run",
    say,
    strip: ran => ({
      rank: "rank",
      sprintf: "sprintf",
      send: "Send",
      recv: "Receive",
      printf: "printf"
    })[ran.key],
    arrowLabel: e => e.kind === "send" ? "Send" : "Receive",
    note: (snap, k, trace) => k === trace.length - 1 ? {
      tone: "pos",
      text: "Process 0 printed process 1's string, and the only thing that crossed between them was the message. Either order gives the same output: `Receive` waits for the message, or the message waits for `Receive`."
    } : null,
    intro: mode => mode === "together" ? "Before time 0. Both processes start the same program; `my_rank` decides which branch each takes." : "Before time 0. This time process 1 runs ahead, so its message is sent before process 0 asks for it.",
    footer: () => "`Send` and `Receive` are the note's generic calls; MPI's versions (note 07) add a tag and a communicator. Each process's `message` is its own array: writing one never changes the other."
  });
}