---
title: "13 - OpenMP III"
date: "2026-11-10"
---

## Why can't bubble sort use `parallel for`?

The serial bubble sort of `n` ints in `a`:

```c
for (list_length = n; list_length >= 2; list_length--)
   for (i = 0; i < list_length-1; i++)
      if (a[i] > a[i+1]) {
         tmp = a[i];
         a[i] = a[i+1];
         a[i+1] = tmp;
      }
```

The outer loop moves the largest element to `a[n-1]`, then the next largest to `a[n-2]`,
and so on, so each pass works on a list one element shorter than the last. Both loops
carry a dependence, in the sense of
[note 12](note.html?course=CSCI-UA-480-parallel&note=12-openmp-2): a value computed in one
iteration is used by a later one.

- **Outer loop.** The list each pass works on is what the earlier passes left. Take
  $a = \{3, 4, 1, 2\}$: the second pass should see $\{3, 1, 2\}$, since
  the first pass moves the 4 to the end, but if the two passes run at once the second one
  may still find the 4 in its list.
- **Inner loop.** Iteration `i` compares whatever iteration `i-1` left in `a[i]`. For the
  current list $\{3, 1, 2\}$, the `i = 0` step swaps 3 and 1, so the `i = 1` step should
  compare 3 with 2; run both steps at once and the `i = 1` step may compare 1 with 2.

Neither dependence goes away by rearranging the loops. [Note 10](note.html?course=CSCI-UA-480-parallel&note=10-mpi-4)
met the same chain of compare-swaps in the MPI setting, and the fix there was a different
algorithm. A loop-carried dependence can always be
found, but it may be hard or impossible to remove, so `parallel for` does not fit
every `for` loop.

## Odd-even transposition sort

The algorithm from note 10 runs in phases. An **even phase** compares each odd-subscripted
element `a[i]` with its left neighbour `a[i-1]`, and an **odd phase** compares it with its
right neighbour `a[i+1]`, swapping when they are out of order. By a theorem, the list is
sorted after `n` phases.

```c
for (phase = 0; phase < n; phase++)
   if (phase % 2 == 0)
      for (i = 1; i < n; i += 2)
         if (a[i-1] > a[i]) Swap(&a[i-1], &a[i]);
   else
      for (i = 1; i < n-1; i += 2)
         if (a[i] > a[i+1]) Swap(&a[i], &a[i+1]);
```

For $a = \{9, 7, 8, 6\}$:

| Phase | Compare-swaps | List afterwards |
|---|---|---|
| start | | 9, 7, 8, 6 |
| 0 (even) | (9, 7) and (8, 6), both swapped | 7, 9, 6, 8 |
| 1 (odd) | (9, 6), swapped | 7, 6, 9, 8 |
| 2 (even) | (7, 6) and (9, 8), both swapped | 6, 7, 8, 9 |
| 3 (odd) | (7, 8), in order | 6, 7, 8, 9 |

The last phase changes nothing, but the loop does not check whether the list is already
sorted.

Only the **outer** loop still carries a dependence: phase 1 must compare
(9, 6), the pair phase 0 produced, and if phases 0 and 1 ran at the same time, phase 1
might compare the original (7, 8) instead, which is in order. The **inner** loops carry
none. During an even phase `i` is odd, so for two different values `j` and `k` the pairs
$\{j-1, j\}$ and $\{k-1, k\}$ share no element, and the compare-swaps can all run at once.
The same holds in an odd phase. The plan, then, is to keep the phases in order and
parallelize inside each one.

## A first OpenMP version

Put a `parallel for` on each inner loop:

```c
for (phase = 0; phase < n; phase++) {
   if (phase % 2 == 0)
#     pragma omp parallel for num_threads(thread_count) \
         default(none) shared(a, n) private(i, tmp)
      for (i = 1; i < n; i += 2) {
         if (a[i-1] > a[i]) {
            tmp = a[i-1];
            a[i-1] = a[i];
            a[i] = tmp;
         }
      }
   else
#     pragma omp parallel for num_threads(thread_count) \
         default(none) shared(a, n) private(i, tmp)
      for (i = 1; i < n-1; i += 2) {
         if (a[i] > a[i+1]) {
            tmp = a[i+1];
            a[i+1] = a[i];
            a[i] = tmp;
         }
      }
}
```

The scopes follow note 12: the array and its length are shared, and the loop index and
the swap temporary are private.

The figure runs this code on the keys of the table above, 9 7 8 6, with two threads.

```artifact src=demos/odd-even-fork-per-phase.jsx
```

### What if a thread starts phase $p + 1$ early?

Within one phase the iterations are independent, but phase $p + 1$ depends on phase $p$.
Suppose one thread finishes its share of phase $p$ and goes straight on to its share of
phase $p + 1$ while another thread is still working on phase $p$. The figure shows
that happening on eight keys in reverse order, with two threads that each take
a block of every phase, and lets you put the wait back in.

```artifact src=demos/odd-even-barrier.jsx
```

Without the wait, the threads drift apart even at the same speed. An even phase gives each
thread two compare-swaps, but an odd phase gives thread 0 two and thread 1 only one, so
thread 1 gains a step every odd phase and starts comparing pairs that thread 0 has not
finished with. After eight phases the keys read 1 2 3 5 7 4 8 6. Slowing thread 1 to half
speed reverses the roles and still leaves the keys unsorted.

The real program cannot do this. Like `parallel`, the `parallel for` directive has an
**implicit barrier** at the end of the loop: no thread leaves it until every thread in the
team has finished its iterations. No thread therefore starts phase $p + 1$ until phase $p$ is
complete, and the result is the same as the serial sort's.

> **Beyond the lecture.** OpenMP has a `nowait` clause that removes the barrier at the end
> of a `for` loop. On these loops it would allow exactly the drift in the figure, so it
> is only safe when the next piece of code does not read what the loop wrote.

### How many teams does it fork?

The barrier fixes correctness, but there is a cost. Every `parallel for` forks a team and
joins it at the end, and this one sits inside the phase loop, so the program may fork and
join `thread_count` threads `n` times, once per phase. That overhead is paid on
every pass of the outer loop, and the timing table further down shows its size.

## Can the threads be forked once?

Every phase uses the same number of threads, so it would be better to fork one team before
the phase loop and reuse it for every inner loop. OpenMP has a directive for that:

```c
#  pragma omp parallel num_threads(thread_count) \
      default(none) shared(a, n) private(i, tmp, phase)
for (phase = 0; phase < n; phase++) {
   if (phase % 2 == 0)
#     pragma omp for
      for (i = 1; i < n; i += 2) {
         if (a[i-1] > a[i]) {
            tmp = a[i-1];
            a[i-1] = a[i];
            a[i] = tmp;
         }
      }
   else
#     pragma omp for
      for (i = 1; i < n-1; i += 2) {
         if (a[i] > a[i+1]) {
            tmp = a[i+1];
            a[i+1] = a[i];
            a[i] = tmp;
         }
      }
}
```

The **`for` directive**, unlike `parallel for`, **does not fork any threads**. Instead it divides
the iterations of the loop after it among the threads that already exist, those of the
enclosing `parallel` block. Here every thread of the team runs the whole phase loop by
itself, which is why `phase` is now in the `private` list. At each inner loop the `for`
directive splits that phase's compare-swaps among the team. Like `parallel for`, a `for` ends with an
implicit barrier, so the threads stay in step from phase to phase as before, and
the sorted list is the same as the first version's.

The figure runs this version on the same keys and threads as the first one.

```artifact src=demos/odd-even-one-team.jsx
```

Times for a list of 20,000 elements, in seconds:

| `thread_count` | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Two `parallel for` directives | 0.770 | 0.453 | 0.358 | 0.305 |
| Two `for` directives | 0.732 | 0.376 | 0.294 | 0.239 |

These times are Pacheco and Malensek's. With two or more threads the version with two `for`
directives is at least 17% faster, which is well worth the small change.

There is a small gain even at one thread (0.770 to 0.732), since a team of one is still
created and joined 20,000 times in the first version.

## Does it matter which thread gets which iterations?

Take a loop that adds up a function of the index:

```c
sum = 0.0;
for (i = 0; i <= n; i++)
   sum += f(i);
```

The exact split of iterations among threads is up to the implementation, but most use
roughly a **block partition**: of $n$ iterations, about the first $n$/`thread_count` go to
thread 0, the next block to thread 1, and so on. That is fine when every call to `f` costs
the same. When the cost of `f(i)` grows with `i`, though, the last thread gets the most
expensive block and everyone else waits for it.

Under a **cyclic partition** the iterations are dealt out one at a time, round-robin. Writing
$t$ for `thread_count`:

| Thread | Iterations |
|---|---|
| 0 | $0, t, 2t, \ldots$ |
| 1 | $1, t+1, 2t+1, \ldots$ |
| $\vdots$ | $\vdots$ |
| $t-1$ | $t-1, 2t-1, 3t-1, \ldots$ |

That gives every thread a mix of cheap and expensive iterations.

### How big is the difference?

Pacheco and Malensek timed this function:

```c
double f(int i) {
   int j, start = i*(i+1)/2, finish = start + i;
   double return_val = 0.0;

   for (j = start; j <= finish; j++) {
      return_val += sin(j);
   }
   return return_val;
}  /* f */
```

`f(i)` calls `sin` $i + 1$ times, so `f(2i)` takes about twice as long as `f(i)`. With
$n$ = 10,000:

| Run | Run-time (s) | Speedup $S$ |
|---|---|---|
| one thread | 3.67 | |
| two threads, default (block) assignment | 2.76 | 1.33 |
| two threads, cyclic assignment | 1.84 | 1.99 |

The block split gave iterations 0-5000 to thread 0 and 5001-10,000 to thread 1. The
cost model explains the 1.33. Let iteration `i` cost $i + 1$ units. Then the whole loop costs
$\sum_{i=0}^{10000} (i+1) = 50{,}015{,}001$ units and thread 1's block costs 37,507,500,
three quarters of the total. The run cannot finish before thread 1 does, so
$S \le 50{,}015{,}001 / 37{,}507{,}500 = 1.33$. The cyclic split gives the two threads
25,010,001 and 25,005,000 units, and $S \le 2.00$. The cyclic run is also a speedup of 1.5
over the two-thread block run.

## The `schedule` clause

Assigning iterations to threads is called **scheduling**, and the `schedule` clause sets it
on a `parallel for` or a `for` directive. The default schedule needs nothing extra:

```c
sum = 0.0;
#  pragma omp parallel for num_threads(thread_count) \
      reduction(+: sum)
for (i = 0; i <= n; i++)
   sum += f(i);
```

and the cyclic schedule adds one clause:

```c
sum = 0.0;
#  pragma omp parallel for num_threads(thread_count) \
      reduction(+: sum) schedule(static,1)
for (i = 0; i <= n; i++)
   sum += f(i);
```

The general form of the clause is

```c
schedule(<type> [, <chunksize>])
```

where the type is one of

- `static`: the iterations can be assigned to the threads **before** the loop runs;
- `dynamic` or `guided`: the iterations are assigned **while** the loop runs, so a thread
  that finishes its current share asks the run-time system for more;
- `runtime`: the schedule is chosen at run-time, from an environment variable.

There is also a fifth type, `auto`, which leaves the choice to the compiler and run-time
system. The chunksize is a positive integer. A **chunk** here means a block of iterations that would
run one after another in the serial loop, and the chunksize is how many iterations it
holds. Only `static`, `dynamic` and `guided` take one, and what it means depends on the
type.

### The `static` type

The system deals chunks of `chunksize` iterations to the threads round-robin. Take twelve
iterations, $0, 1, \ldots, 11$, and three threads, under `schedule(static,1)`, `schedule(static,2)`
and `schedule(static,4)`:

| Chunksize | 1 | 2 | 4 |
|---|---|---|---|
| Thread 0 | 0, 3, 6, 9 | 0, 1, 6, 7 | 0, 1, 2, 3 |
| Thread 1 | 1, 4, 7, 10 | 2, 3, 8, 9 | 4, 5, 6, 7 |
| Thread 2 | 2, 5, 8, 11 | 4, 5, 10, 11 | 8, 9, 10, 11 |

How would you write the default block schedule with `static`?

<details><summary><b>Answer</b></summary>

Make each chunk a whole block:

```c
schedule(static, total_iterations/thread_count)
```

The default schedule is implementation-defined but in most cases is
equivalent to this, and leaving out the chunksize, `schedule(static)`, gives chunks
of about `total_iterations/thread_count` too. `schedule(static,4)` in the table above is
the twelve-iteration case.

</details>

`static` is the right choice when every iteration costs about the
same. There is a second advantage: in later loops with the same number of iterations, each
thread gets the same ranges again, which can speed up memory accesses, especially on NUMA
systems ([note 3](note.html?course=CSCI-UA-480-parallel&note=03-hardware-advanced)).

### The `dynamic` type

The iterations are again broken into chunks of `chunksize` consecutive iterations. Every
thread runs a chunk, and when it finishes, it **requests another one from the run-time
system**, until all the iterations are done. Leaving out the chunksize gives a chunksize
of 1. Chunks go first come, first served, which helps when iterations take different
times, but handing them out while the loop runs costs time that `static` does not pay.
A larger chunksize trades between the two: fewer requests, coarser
balancing.

### The `guided` type

Each thread again runs a chunk and asks for another when it is done, but the chunks shrink
as the loop goes on. A new chunk is about

$$\text{chunk} = \frac{\text{remaining iterations}}{\text{number of threads}}$$

Given no chunksize, the chunks shrink down to 1; given one, they shrink down
to the chunksize, except that the very last chunk can be smaller. Pacheco and Malensek record a run of
the trapezoidal rule with iterations 1-9999 under `schedule(guided)` and two threads:

| Thread | Chunk | Size of chunk | Remaining iterations |
|---|---|---|---|
| 0 | 1-5000 | 5000 | 4999 |
| 1 | 5001-7500 | 2500 | 2499 |
| 1 | 7501-8750 | 1250 | 1249 |
| 1 | 8751-9375 | 625 | 624 |
| 0 | 9376-9687 | 312 | 312 |
| 1 | 9688-9843 | 156 | 156 |
| 0 | 9844-9921 | 78 | 78 |
| 1 | 9922-9960 | 39 | 39 |
| 1 | 9961-9980 | 20 | 19 |
| 1 | 9981-9990 | 10 | 9 |
| 1 | 9991-9995 | 5 | 4 |
| 0 | 9996-9997 | 2 | 2 |
| 1 | 9998-9998 | 1 | 1 |
| 0 | 9999-9999 | 1 | 0 |

The first chunk is $9999/2 \approx 5000$, the second $4999/2 \approx 2500$, and so on;
every size in the table is the remaining count divided by 2 and rounded up. Which thread
gets each chunk depends on which one asks first, so that column changes from run to run.
Used this way, `guided` can improve the balance when the later iterations are the
expensive ones.

> **Beyond the lecture.** The table's sizes come from dividing the remaining count by the
> number of threads, which is also gcc's rule. LLVM's runtime (clang) follows a
> different rule for the same clause: its chunks start at 2499 and shrink by a quarter
> each time, about the remaining count divided by twice the number of threads. The
> standard asks only that each chunk be proportional to the remaining count divided by the
> number of threads; the constant belongs to the implementation.

The figure runs 48 iterations under six schedules, with the costs, the number of threads
and the schedule adjustable.

```artifact src=demos/loop-schedule.jsx
```

### The `runtime` type

```c
#  pragma omp parallel for schedule(runtime)
```

With `schedule(runtime)` the system reads the **environment variable** `OMP_SCHEDULE` when
the program runs, and schedules the loop as that variable says. The variable takes any value a
`static`, `dynamic` or `guided` schedule can, for example

```bash
export OMP_SCHEDULE="static,1"
```

after which the loop runs as if it carried `schedule(static,1)`. Since nothing is
recompiled, a short shell loop that sets `OMP_SCHEDULE` to `static`, `dynamic` and
`guided` with several chunksizes, and runs the program once for each, is a convenient way
to try many schedules.

The schedule can also be set from inside the program, with

```c
void omp_set_schedule(omp_sched_t kind, int chunk_size);
```

where `kind` is one of `omp_sched_static`, `omp_sched_dynamic`, `omp_sched_guided` or
`omp_sched_auto`. The setting applies only to loops that say `schedule(runtime)`.

## Which schedule should we use?

Using a `schedule` clause has a cost. The overhead is higher for `dynamic` than for `static`,
and highest of the three for `guided`. A loop that already performs well without a
`schedule` clause is best left without one. The rules of thumb:

- If each iteration needs roughly the same amount of computation, the **default** is
  likely best.
- If the cost of the iterations increases or decreases **linearly** as the loop runs,
  **`static` with a small chunksize** is likely best.
- If the cost **cannot be determined** in advance, try several schedules:
  `schedule(runtime)` plus different values of `OMP_SCHEDULE`.

With other thread counts and other $n$ the best schedule can change, and only experiment
shows it. (The `f(i)` example already reached a speedup of 1.99 on two threads with
`static,1`, so there was nothing left to find there.)

## Can `a[i] = a[i-1] + i` be parallelized?

```c
a[0] = 0;
for (i = 1; i < n; i++)
   a[i] = a[i-1] + i;
```

As written, each iteration reads the value the previous one wrote: a loop-carried
dependence, so a `parallel for` on it would race like the Fibonacci loop of note 12. But
writing out the first few entries suggests a way around it:

$$a[1] = a[0] + 1, \quad a[2] = a[0] + 1 + 2, \quad a[3] = a[0] + 1 + 2 + 3, \quad \ldots$$

<details><summary><b>Answer</b></summary>

Yes, by removing the dependence instead of fighting it. Since $a[0] = 0$,

$$a[i] = 0 + 1 + 2 + \cdots + i = \frac{i(i+1)}{2}$$

so every entry can be computed from its own index, and no iteration reads another's
result:

```c
#  pragma omp parallel for num_threads(thread_count)
for (i = 0; i < n; i++)
   a[i] = i*(i+1)/2;
```

Any schedule works, since every iteration costs the same.

</details>

> **Beyond the lecture.** With `int` arithmetic the closed form fails sooner than the loop
> it replaces. The product `i*(i+1)` exceeds the largest `int`, $2^{31} - 1$, once
> $i \ge 46{,}341$, while the serial loop's values stay in range up to $i = 65{,}535$. The
> first wrong entry of `i*(i+1)/2` is therefore at 46,341, and computing the product in
> `long long` fixes it everywhere the serial loop itself is in range. For prefix sums with no closed form, OpenMP 5.0 added a `scan`
> directive used with an `inscan` reduction.

## Parallelizing a loop: the order of decisions

The first step is getting `for` loops whose iterations are independent, sometimes by
changing the algorithm (odd-even sort in place of bubble sort) or the formula
(`a[i] = i*(i+1)/2`). Two decisions follow:

1. If the independent loops sit inside a sequential outer loop, fork the team once with
   `parallel` and divide each inner loop with `for`; the implicit barrier after each `for`
   keeps the phases in order.
2. Choose how iterations are dealt out: the default when every iteration costs the same,
   `static` with a small chunksize when the cost rises or falls linearly, and
   `schedule(runtime)` with `OMP_SCHEDULE` to try several when the cost is unknown.

Both decisions use all three of OpenMP's controls: compiler directives (`parallel`, `for`,
`schedule`), the run-time library (`omp_set_schedule`) and environment variables
(`OMP_SCHEDULE`).
