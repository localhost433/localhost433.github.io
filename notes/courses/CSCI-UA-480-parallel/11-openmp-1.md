---
title: "11 - OpenMP I"
date: "2026-10-29"
---

*Reading: book §5.1-5.2 (getting started with OpenMP, the trapezoidal rule with a critical
section). The lecture adds a histogram example from the futurechips.org article "Writing and
optimizing parallel programs", timed on a quad-core machine, and closes with OpenMP's
fork-join model.*

## From messages to shared memory

The MPI block (notes 7 to 10) assumed distributed memory: each process owns its memory and
the only way to share data is to send it. OpenMP is the other side of that line. It is an
API for **shared-memory** programming, designed for systems in which every thread can read
and write all of the memory. The machine is pictured as a set of cores, all connected
through an interconnect to the same main memory. OpenMP does not work on a distributed-memory
system; a cluster of nodes still needs MPI between the nodes.

The lecture opens with what that buys. Here is a serial hello world, with a comment marking
the part to run in parallel:

```c
#include <stdio.h>
#include <stdlib.h>
#include <omp.h>

int main() {
   omp_set_num_threads(16);

   // Do this part in parallel
   #pragma omp parallel
   {
      printf("Hello, World!\n");
   }

   return 0;
}
```

Three lines were added: the header, a call that asks for 16 threads, and a `#pragma` in
front of the block. The program prints the line 16 times. The second example is a loop
whose iterations are independent, `for (int i = 0; i < 1000; i++) do_huge_comp(Res[i]);`,
and the whole parallel version is one extra line in front of it:

```c
#pragma omp parallel for
for (int i = 0; i < 1000; i++)
   do_huge_comp(Res[i]);
```

That is the pitch: OpenMP can parallelize many serial programs with a few annotations that
state where the parallelism is and what is independent, and it hides the threading calls
(create, assign work, join) behind short **directives**. Compare the greetings program of
note 7, which needed a send loop, a receive loop and an explicit rank test.

## What is a pragma?

Most of OpenMP is written as **pragmas**: preprocessor lines that start with `#pragma`. The
C standard provides them as a way to give the compiler information beyond what the
language itself says. OpenMP's all start with `#pragma omp`.

*§5.1 adds* two practical points. A compiler that does not support a pragma is free to
ignore it, so a carefully written OpenMP program still compiles and runs serially
elsewhere. (The calls into `omp.h` will not, which is why the book guards them with
`#ifdef _OPENMP`.) And a pragma is one line long, so a long directive continues on the next
line with a backslash before the newline, as several directives in note 12 do.

## The hello program, properly

The book's version takes the thread count from the command line and has each thread
report who it is:

```c
#include <stdio.h>
#include <stdlib.h>
#include <omp.h>

void Hello(void);  /* Thread function */

int main(int argc, char* argv[]) {
   /* Get number of threads from command line */
   int thread_count = strtol(argv[1], NULL, 10);

#  pragma omp parallel num_threads(thread_count)
   Hello();

   return 0;
}  /* main */

void Hello(void) {
   int my_rank = omp_get_thread_num();
   int thread_count = omp_get_num_threads();

   printf("Hello from thread %d of %d\n", my_rank, thread_count);
}  /* Hello */
```

`omp_get_thread_num` returns the calling thread's rank, from 0 to `thread_count - 1`, and
`omp_get_num_threads` returns the number of threads in the team. These play the parts of
`MPI_Comm_rank` and `MPI_Comm_size`. The `#` sits in column 1 with the rest of the
directive indented to match the code, which is the book's style.

### How is it compiled and run?

Under gcc, OpenMP support is one flag:

```bash
gcc -Wall -fopenmp -o omp_hello omp_hello.c
./omp_hello 4
```

There is no `mpiexec`: the program starts as one ordinary process, and the threads are
created inside it when it reaches the directive. Running with 4 threads can print

```
Hello from thread 0 of 4
Hello from thread 1 of 4
Hello from thread 2 of 4
Hello from thread 3 of 4
```

or the same four lines in any other order, such as 1, 2, 0, 3 or 3, 1, 2, 0. The threads
compete for `stdout` and nothing schedules them, which is the nondeterminism of
[note 4](note.html?course=CSCI-UA-480-parallel&note=04-software-basics) and the same
effect as the MPI output order in note 8. Nothing is wrong; the order is simply not fixed
by the program.

## What does `#pragma omp parallel` do?

It is the most basic parallel directive. The **structured block** that follows it is run by
a team of threads. *§5.1.2 defines the term:* a structured block is one C statement, or a
compound statement in braces, with one way in and one way out, so code may not jump into or
out of its middle (a call to `exit` is allowed). In the hello program the block is the call
`Hello();`.

If the programmer does not say how many threads to use, the run-time system decides;
the book says a system with nothing else running will typically start one thread per core.
To choose the number, add a **clause**, text that modifies a directive:

```c
#  pragma omp parallel num_threads(thread_count)
```

`omp_set_num_threads(x)`, called before the region as in the first example, sets the same
thing for every parallel region that follows. Neither is a guarantee. A system may limit how
many threads a program can start, and the standard does not promise that `num_threads`
actually delivers `thread_count` threads. Unless the request is very large, it almost always
does; a careful program can compare `omp_get_num_threads()` inside the region with what it
asked for.

### Who is in the team?

The threads that execute the parallel block, the original one and the new ones, form a
**team**. The original thread is called the **master** and the added threads **slaves**.
*§5.1.2 uses* a slightly different set: the **master** is thread 0, the **parent** is the
thread that met the directive and started the team (often the master), and each thread it
started is a **child**.

> **Beyond the lecture.** Current OpenMP specifications (5.1 and later) call thread 0 the
> **primary thread**, and the `master` construct was replaced by `masked`. Older code,
> the book and these slides all say master.

*§5.1.2 also says* what happens at the end of the block: there is an **implicit barrier**.
A thread that finishes the block waits there until every thread in the team has finished;
then the children end and the parent continues alone with the code after the block. So in
the hello program `return 0` runs only after all four lines are printed.

## The trapezoidal rule again

The integration problem from note 8 comes back. With $h = (b-a)/n$ and $x_i = a + ih$, the
area under $f$ from $a$ to $b$ is approximated by $n$ trapezoids:

$$h\left[\frac{f(x_0)}{2} + f(x_1) + \cdots + f(x_{n-1}) + \frac{f(x_n)}{2}\right]$$

The serial code:

```c
/* Input: a, b, n */
h = (b-a)/n;
approx = (f(a) + f(b))/2.0;
for (i = 1; i <= n-1; i++) {
   x_i = a + i*h;
   approx += f(x_i);
}
approx = h*approx;
```

The parallel plan is the one from MPI. Split $[a, b]$ into `thread_count` consecutive
pieces of `local_n = n/thread_count` trapezoids each; thread 0 takes the first piece,
thread 1 the next, and so on. Each thread applies the serial rule to its own piece, and
the partial results are added at the end.

### What goes wrong when the threads add up their results?

Threads have no message to send. The obvious code has every thread add its result
into one shared variable:

```c
global_result += my_result;
```

That statement is not one step. Suppose `global_result` starts at 0, thread 0 has
`my_result = 1` and thread 1 has `my_result = 2`, and the two run in this order:

| Time | Thread 0 | Thread 1 |
|---|---|---|
| 0 | load `global_result = 0` into a register | finish computing `my_result` |
| 1 | load `my_result = 1` into a register | load `global_result = 0` into a register |
| 2 | add `my_result` to `global_result` | load `my_result = 2` into a register |
| 3 | store `global_result = 1` | add `my_result` to `global_result` |
| 4 | | store `global_result = 2` |

The answer should be 3. Thread 1 loaded the old 0 before thread 0 stored its 1, so thread
0's contribution is overwritten and the result is 2. This is the race condition of
[note 4](note.html?course=CSCI-UA-480-parallel&note=04-software-basics), whose stepper lets
you try every interleaving of the same three-step update; unless one thread finishes the
whole statement before the other starts, an update is lost.

### How does OpenMP make it safe?

It uses the `critical` directive:

```c
#  pragma omp critical
   global_result += my_result;
```

Only one thread at a time can execute the structured block after it. That gives the critical
section and mutual exclusion of note 4, written as a directive instead of the explicit
lock calls that note 4 wraps around the update. The whole program:

```c
#include <stdio.h>
#include <stdlib.h>
#include <omp.h>

void Trap(double a, double b, int n, double* global_result_p);

int main(int argc, char* argv[]) {
   double global_result = 0.0;  /* Store result in global_result */
   double a, b;                 /* Left and right endpoints      */
   int    n;                    /* Total number of trapezoids    */
   int    thread_count;

   thread_count = strtol(argv[1], NULL, 10);
   printf("Enter a, b, and n\n");
   scanf("%lf %lf %d", &a, &b, &n);
#  pragma omp parallel num_threads(thread_count)
   Trap(a, b, n, &global_result);

   printf("With n = %d trapezoids, our estimate\n", n);
   printf("of the integral from %f to %f = %.14e\n", a, b, global_result);
   return 0;
}  /* main */

void Trap(double a, double b, int n, double* global_result_p) {
   double h, x, my_result;
   double local_a, local_b;
   int i, local_n;
   int my_rank = omp_get_thread_num();
   int thread_count = omp_get_num_threads();

   h = (b-a)/n;
   local_n = n/thread_count;
   local_a = a + my_rank*local_n*h;
   local_b = local_a + local_n*h;
   my_result = (f(local_a) + f(local_b))/2.0;
   for (i = 1; i <= local_n-1; i++) {
      x = local_a + i*h;
      my_result += f(x);
   }
   my_result = my_result*h;

#  pragma omp critical
   *global_result_p += my_result;
}  /* Trap */
```

Only `main` reads input and prints. The variables declared in `main` before the directive
(`a`, `b`, `n`, `global_result`) are visible to every thread, while everything declared
inside `Trap` lives on each thread's own stack. Note 12 names these two kinds, shared and
private, and gives the rules.

*§5.2.1 points out* the same divisibility catch as the MPI version: `local_n = n/thread_count`
truncates, so with $n = 14$ and 4 threads each thread uses 3 trapezoids and only 12 are
counted. The book's error check rejects an `n` not divisible by `thread_count`.

## Histogram: correct is not the same as fast

The second example counts how many times each ASCII character occurs in a page of text.
The input is the text as an array of characters, and the output is a histogram with 128
buckets, one per ASCII code. The serial version, which takes 10.36 seconds on the
article's quad-core machine:

```c
void compute_histogram_st(char *page, int page_size, int *histogram) {
   for (int i = 0; i < page_size; i++) {
      char read_character = page[i];
      histogram[read_character]++;
   }
}
```

The plan is the one from note 4's histogram: split the page among the threads, count each
part, and combine the counts. The first attempt adds one line:

```c
#pragma omp parallel for
for (int i = 0; i < page_size; i++) {
   char read_character = page[i];
   histogram[read_character]++;
}
```

It does not work. `parallel for` splits the iterations among the threads, but `histogram`
is shared, and `histogram[read_character]++` is a load, an add and a store, the same race
as `global_result += my_result`. Two threads that read the same character at about the same
time lose one of the counts.

> **Beyond the lecture.** A run of this version with 4 threads on 200 million random
> printable characters counted only about 90 to 96 million of them: more than half the
> increments were lost.

### Can `atomic` fix it?

```c
#pragma omp parallel for
for (int i = 0; i < page_size; i++) {
   char read_character = page[i];
   #pragma omp atomic
   histogram[read_character]++;
}
```

`#pragma omp atomic` makes the single update after it indivisible, so the counts come out
right. Before looking at the figure, decide how this version compares with the serial
10.36 seconds.

```artifact src=demos/histogram-versions.jsx
```

It takes 114.89 seconds, more than ten times slower than one thread. Every character now
pays for an atomic read-modify-write, and all four threads hammer the same 128 counters.
The 128 four-byte counters fill only eight 64-byte cache lines, so with the coherence protocols of
[note 3](note.html?course=CSCI-UA-480-parallel&note=03-hardware-advanced) each increment
has to pull its line into the writing core's cache in exclusive state, taking it away
from whichever core had it. The threads spend their time passing cache lines around
instead of counting.

### Private counts first, then combine

The fix is the second partition of note 4: give each thread its own counts, so the hot loop
touches nothing shared, and combine once at the end. The lecture's next version:

```c
void compute_histogram_mt3(char *page, int page_size,
                           int *histogram, int num_buckets) {
   #pragma omp parallel
   {
      int local_histogram[NUM_THREADS][num_buckets];
      int tid = omp_get_thread_num();
      #pragma omp for nowait
      for (int i = 0; i < page_size; i++) {
         char read_character = page[i];
         local_histogram[tid][read_character]++;
      }
      for (int i = 0; i < num_buckets; i++) {
         #pragma omp atomic
         histogram[i] += local_histogram[tid][i];
      }
   }
}
```

Two new directives appear. `#pragma omp for` sits *inside* a parallel region and splits the
loop that follows among the threads already running (`parallel for` is the two combined).
Its `nowait` clause removes the barrier that would otherwise come at the end of the loop,
so a thread that finishes its share goes straight on to add its counts into `histogram`,
128 atomic additions per thread instead of one per character. This version runs in 3.8
seconds, a speedup of $10.36 / 3.8 \approx 2.7$ on four cores.

The lecture asks why the speedup is not yet 4 and does not answer. The figure has the next
two attempts, both of which merge without atomics:

```c
int num_threads = omp_get_max_threads();
#pragma omp parallel
{
   int local_histogram[num_threads][num_buckets];
   int tid = omp_get_thread_num();
   #pragma omp for
   for (int i = 0; i < page_size; i++) {
      char read_character = page[i];
      local_histogram[tid][read_character]++;
   }

   #pragma omp single
   for (int t = 0; t < num_threads; t++) {
      for (int i = 0; i < num_buckets; i++)
         histogram[i] += local_histogram[t][i];
   }
}
```

`omp_get_max_threads()` is called before the region, where `omp_get_num_threads()` would
return 1; it gives the most threads a region without a `num_threads` clause would get. The counting loop now ends
with its barrier, so every thread's counts are finished before anyone merges. `#pragma omp
single` has exactly one thread of the team (any one, not necessarily the master) run the
merge loop, and the others wait at a barrier after it. This takes 4.42 seconds, slower than 3.8: one thread does all
`num_threads * num_buckets` additions while the others wait.

The last version keeps everything and changes `single` to `for` on the merge:

```c
   #pragma omp for
   for (int i = 0; i < num_buckets; i++) {
      for (int t = 0; t < num_threads; t++)
         histogram[i] += local_histogram[t][i];
   }
```

Now the buckets are split among the threads. Thread 0 might sum buckets 0 to 31 over all
the local histograms, thread 1 buckets 32 to 63, and so on, so no two threads ever write the
same `histogram[i]` and no atomic is needed. It runs in 3.60 seconds, the best of the five.

> **Beyond the lecture.** As printed, the three local-histogram versions are not correct C,
> for two reasons. First, `local_histogram` is never set to zero, so each count starts from
> whatever the stack held. Second, it is declared *inside* the parallel region, which
> makes it private: every thread gets its own whole `[num_threads][num_buckets]` array, and
> only row `tid` of each copy is ever filled. In the last two versions the merge reads rows
> `t != tid` from the merging thread's own copy, which no thread wrote. Compiled as printed and
> run on 200 million characters with 4 threads, the last version reported totals of about
> 13 billion and, on a second run, a negative number. The repair is to allocate the array
> once *before* the region, so that it is shared, with every entry zero (`calloc`), and
> let each thread write only its own row; then the totals match the serial count exactly.
> The futurechips.org site no longer resolves, so it is not possible to check whether the
> slips are the article's or were introduced when it was excerpted.
>
> The lecture's question, why 3.8 seconds and not $10.36/4 = 2.59$, has no single answer in the
> material. Reasonable suspects: the page is streamed from memory once, and four cores
> share one memory bus, so a loop that does almost no arithmetic per byte can be limited by
> memory bandwidth rather than by cores; starting the team and the barriers cost time that
> the serial program never pays; and if the per-thread rows are one shared array, the end of
> one thread's row and the start of the next can share a cache line (false sharing, note 3).

### What should we learn from it?

The lecture draws two lessons. **Atomic operations are expensive**, yet they are the
basic building blocks that locks and every other synchronization method are built from.
**Synchronization trades correctness against performance**: the unprotected version is fast
and wrong, the atomic one is right and slow, and the good versions come from restructuring
the work (private counts, a partitioned merge) so that little synchronization is needed at
all. Where the balance falls depends on hardware as much as on code: the cost of an atomic
is the cost of moving a cache line.

## How is an OpenMP program written?

The lecture's recipe has five steps:

- start with a parallelizable algorithm, since OpenMP needs loop-level parallelism;
- implement it serially;
- test and debug the serial version;
- annotate the code with parallelization (and synchronization) directives, and hope for
  linear speedup;
- test and debug the parallel version.

The fourth step is where the histogram's first version went wrong: the directive compiled, ran, and
produced a wrong answer with no error. The last step has to compare against the serial
results from the third.

## The fork-join model

Everything so far follows one execution model. Every OpenMP program starts as a single thread,
the master, with ID 0. At a parallel region the master **forks** a team of threads; inside
the region they all run. At the end of the region the team **joins**: the threads
synchronize at the implicit barrier and the extra ones end, leaving the master to continue
serially until the next region, which may use a different number of threads. A program is
an alternation of serial stretches and parallel regions.

```c
int main() {
   // serial region
   printf("Hello...");

   // parallel region
   #pragma omp parallel
   {
      printf("World");
   }

   // serial again
   printf("!");
}
```

A team of 8 prints `Hello...` once, `World` eight times, and `!` once, and the
`!` is guaranteed to come after every `World` because of the join.

## What we have so far, and what OpenMP is

The lecture's list of tools so far: `#include <omp.h>`; compile with `gcc -fopenmp`;
`omp_set_num_threads(x)`; `omp_get_thread_num()`; `omp_get_num_threads()`;
`#pragma omp parallel` with an optional `num_threads(x)`; and `#pragma omp critical`. The
histogram also used `atomic`, `for`, `nowait` and `single`, which come back later.

The conclusions are three. OpenMP is a standard for programming shared-memory systems. It
uses both API functions and preprocessor directives called pragmas. And OpenMP programs
start multiple **threads**, not multiple processes: one process, one address space, many
threads of execution inside it.

> **About this note.** Lecture outline: motivation (a parallel hello world, a one-line
> parallel loop), what OpenMP is and the shared-memory system it targets, pragmas, the hello
> program and how to compile and run it, the `parallel` directive and `num_threads`,
> teams, the trapezoidal rule with a race and the `critical` fix, the histogram example in
> five versions, a recipe for writing OpenMP programs, the fork-join model, and conclusions.
> Reading: book §5.1-5.2. The histogram code and run-times are the lecture's, taken from the
> futurechips.org article; the race table and trapezoid code are the book's. The code file
> posted with this lecture, `omp_trap.c`, is in fact the book's `omp_trap3.c`, the
> `parallel for` version that note 12 builds up to. Beyond the lecture, and labelled where
> they appear: the current primary-thread terminology, the measured loss in the
> unprotected histogram, the defects in the printed local-histogram code, and the candidate
> reasons for the 3.8-second result. The measurements were made on a 4-thread run on a laptop,
> not on the article's machine, so only their correctness, not their times, carries over.
> The lecture is on 29 October and this note was written ahead from its posted materials, so
> check it against what is said in class. Next up:
> [note 12](note.html?course=CSCI-UA-480-parallel&note=12-openmp-2).
