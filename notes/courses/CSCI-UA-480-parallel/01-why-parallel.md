---
title: "1 - Why Parallel Computing?"
date: "2026-09-03"
---

*Reading: Pacheco & Malensek §1.1-1.4.*

## How to study, per the instructor

The instructor states this as a ranking of study methods rather than advice:

1. Slides only: "will most probably get you a bad grade. Because slides do not contain
   everything."
2. Slides plus reading material: better than the above.
3. Slides, reading, and attending the lectures (or listening to the recordings): "much
   better than the above two."

This affects how to use these notes. The Brightspace schedule says the slides may hold
more than the assigned reading but never less, so the slides cover the reading. Zahran's
own claim, though, is that the *spoken lecture* carries material the slides do not. Every
lecture is recorded, so the recording is the authoritative source. A note built from
slides alone, like this one, is a scaffold to hang the recording on and does not replace
it.

## Moore's law and what broke in 2002

The implicit assumption was that more transistors per chip means more performance. Measured
single-processor performance growth:

| Period | Performance increase per year |
|---|---|
| ~1986-2002 | 50% |
| 2002 onward | ~20% |

What broke was Dennard scaling. Moore's law kept delivering transistors, but Dennard
scaling was the reason those transistors turned into speed. Named for Robert Dennard
(1932-2024), it says that scaling transistor dimensions down:

- reduces circuit delay
- increases operating frequency
- reduces operating voltage, and therefore reduces power

The last clause is the one that matters. It stopped holding around 2002, and the
consequence is the power-density plot (credited to Patrick Gelsinger at Intel)
that tracks 4004 → 8008 → 8080 → 8086 → 8085 → 286 → 386 → 486 → Pentium → P6 climbing
toward the reference lines for a hot plate, a nuclear reactor, a rocket nozzle and the
sun's surface. The plot's summary: **Moore's law is giving us more transistors than
we can afford**, and scaling clock speed as usual will not work.

## Why power became the constraint

Power per chip is consumed (doing the calculations your program needs) and dissipated (as
heat). More power means an exponential increase in packaging cost, a large electricity bill at scale,
and shorter battery life on portable machines. It rises with two factors: more transistors
per chip (once Dennard scaling stopped paying for them) and higher frequency.

### The multicore power argument

The derivation below is the analytical core of the lecture:

$$
\text{Power} = C V^2 F, \qquad \text{Performance} = \text{Cores} \times F.
$$

Take two cores instead of one:

$$
\text{Power} = 2C V^2 F, \qquad \text{Performance} = 2\,\text{Cores} \times F.
$$

Now halve the frequency, noting $V \propto F$ so $V \to V/2$ and $V^2 \to V^2/4$:

$$
\text{Power} = 2C \cdot \frac{V^2}{4} \cdot \frac{F}{2} = C\,\frac{V^2}{4}\,F,
\qquad
\text{Performance} = 2\,\text{Cores} \times \frac{F}{2} = \text{Cores} \times F.
$$

Compared with the one-core baseline, that is **identical performance at one quarter the
power.** The asymmetry comes from the exponent: performance is linear in $F$, but power is
cubic in it once you account for $V \propto F$. Halving the frequency costs a factor of two
in speed per core and saves a factor of eight in power per core, so you can spend some of
that saving on more cores.

So several cores at a slower clock beat one big fat core at a high clock, if we can make good
use of them. That condition is the rest of the course.

## The case for multiple processors

- exploits several kinds of parallelism at once: among instructions, among
  tasks/threads/processes, and across data
- reduces power (above)
- a way to hide memory latency (while one thread waits on memory, another runs)
- simpler cores are easier to design and test, which means higher yield, which means lower
  cost

Multicore comes in homogeneous and heterogeneous forms. Terminology used throughout the course: a
core is a CPU, a chip sits in a socket, and multicore means several cores per chip.

## Why it is now the programmer's problem

Adding cores does not help if programmers are unaware of them or do not know how to use
them, and serial programs mostly do not benefit. Here are three attempts to avoid that
conclusion, with the verdict on each:

| Idea | Result so far |
|---|---|
| The right language would make parallel programming straightforward | some languages made it easier, but none as fast, efficient and flexible as sequential programming |
| Design the hardware properly and parallel programming becomes easy | no one has yet succeeded |
| Write software that automatically parallelizes existing sequential programs | "success here is inversely proportional to the number of cores" |

The third verdict is the sharpest. Auto-parallelization gets *worse* as the hardware gets
better, which is exactly the regime that matters.

You only need to parallelize the steps of a sequential program that take most of the time,
not every step. Sometimes a completely new algorithm is needed, and the strategy depends on
the software being parallelized.

## The global sum example

Compute $n$ values and add them. With $p$ cores, $p \ll n$, each core takes a partial sum
over roughly $n/p$ values using its own private variables, independently.

In naive collection, every core sends its `my_sum` to a designated master, which adds them
all.

In tree collection, the cores are paired: core 0 adds core 1's result, core 2 adds core 3's,
and so on. The step then repeats with only the even-numbered cores, and again until one
core holds the total.

| Cores | Naive: master receives + adds | Tree: master receives + adds |
|---|---|---|
| 8 | 7 + 7 | 3 + 3 |
| 1000 | 999 + 999 | 10 + 10 |

The lecture's own numbers, both ways (switch between them and watch the height):

```artifact src=demos/global-sum-tree.jsx math
```

That is better than a factor of 2 at eight cores and almost a factor of 100 at a thousand.
The master's work is $O(p)$ in the naive version and $O(\log_2 p)$ in the tree, so the gap
keeps widening as $p$ grows. The *total* number of additions is unchanged. What shrinks is
the critical path, which sets the running time.

## Two ways of thinking, one strategy

The strategy is partitioning. It can be approached as task parallelism or as data
parallelism. What you actually get is bounded by communication, memory access, load
balancing, and synchronization.
