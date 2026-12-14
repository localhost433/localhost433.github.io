---
title: "15 - OpenMP: Last Touch"
date: "2026-11-17"
---

## Why is a correct OpenMP program often slow?

[Notes 11](note.html?course=CSCI-UA-480-parallel&note=11-openmp-1) and
[12](note.html?course=CSCI-UA-480-parallel&note=12-openmp-2) showed how little it takes to
parallelize a loop: one `parallel for` and the right scope for each variable. That is the easy
half. A program that gives the right answer can still run barely faster than the serial one,
or slower, and the directives give no hint why. The gap between OpenMP code that is easy to
write and code that is efficient has a short list of usual causes:

- sequential code,
- communication,
- coherence and false sharing,
- load imbalance,
- synchronisation,
- compiler (non-)optimisation.

Sections below cover each of the six.

### Sequential code

Amdahl's law from [note 6](note.html?course=CSCI-UA-480-parallel&note=06-performance-analysis)
sets the limit: if a fraction $r$ of the serial run-time cannot be parallelized, the speedup
can never exceed $1/r$, however many threads run the rest. The only remedy is to find ways of
parallelizing that part too.

OpenMP makes it easy to say which code counts as sequential. Everything outside a
parallel region is run by the master thread alone. Code inside a parallel region is
sequential as well when it sits inside a `master`, `single` or `critical` directive, since one
thread at a time runs it. All of that code should be kept as small as possible, which is what
note 12 did when it shrank a critical section from the whole call to `Local_trap` down to one
addition.

### Communication

An OpenMP program sends no messages, but it still communicates. On a shared-memory machine,
communication shows up as a higher cost of memory access: reading data from main memory, or
from another processor's cache, takes far longer than reading it from the core's own cache.
In MPI every transfer is a visible call, so it can be counted and timed. OpenMP's
transfers happen inside ordinary loads and stores, spread through the whole program, which
makes them much harder to analyse and monitor.

### Coherence and false sharing

Shared-memory programming assumes that a shared variable has one value at any moment. Caches
break that assumption in hardware, since several copies of one memory location can exist in
different cores' caches, so the caches must be kept **coherent**: no two cores may see
different values for the same location. [Note 3](note.html?course=CSCI-UA-480-parallel&note=03-hardware-advanced)
covered how, with snooping and directories, and the MESI states.

Coherence works on whole cache lines, which hold several bytes each. When two processors
keep writing *different* bytes of the same line, each write invalidates the other processor's
copy of the line, and the next write by the other processor has to fetch it back. The result
is a stream of remote memory accesses for data that neither thread ever reads from the other.
This is **false sharing**, also from note 3, and its symptoms in a real program are:

- poor speedup;
- a high number of cache misses, which changes from run to run;
- a mild load imbalance that changes from run to run and that the division of work does not
  explain.

## Same arithmetic, three run-times: matrix-vector multiplication

For an $m \times n$ matrix $A$ and a vector $x$ with $n$ components, the product $y = Ax$ has
$m$ components, and

$$y_i = a_{i0}x_0 + a_{i1}x_1 + \cdots + a_{i,n-1}x_{n-1},$$

the dot product of row $i$ of $A$ with $x$. Stored as a two-dimensional array `A` and
one-dimensional arrays `x` and `y`, the serial program is two loops:

```c
for (i = 0; i < m; i++) {
   y[i] = 0.0;
   for (j = 0; j < n; j++)
      y[i] += A[i][j]*x[j];
}
```

The outer loop has no loop-carried dependence: `A` and `x` are only read, and iteration `i`
writes only `y[i]`. So by the test of note 12, it can be parallelized by dividing its
iterations among the threads:

```c
#  pragma omp parallel for num_threads(thread_count) \
      default(none) private(i, j) shared(A, x, y, m, n)
for (i = 0; i < m; i++) {
   y[i] = 0.0;
   for (j = 0; j < n; j++)
      y[i] += A[i][j]*x[j];
}
```

With the usual block partition, thread $q$ of $p$ gets about $m/p$ consecutive rows and
computes those entries of `y`. It is the same block-row split as the MPI version in
[note 9](note.html?course=CSCI-UA-480-parallel&note=09-mpi-3), but nothing has to be
gathered, because every thread can read all of `x`.

Pacheco and Malensek time the program on three matrices with the same number of entries:
$8{,}000{,}000 \times 8$, $8000 \times 8000$ and $8 \times 8{,}000{,}000$. Each of them has
$64{,}000{,}000$ entries, and the program does one multiply and one add for each, so all
three do the same arithmetic. A count of operations alone predicts the same run-time for all
three, and the same efficiency $E = T_{serial}/(p \cdot T_{parallel})$ at each thread count.
The figure shows how far each one falls short of that.

```artifact src=demos/matvec-shapes.jsx
```

The run-times (in seconds) and efficiencies, from Pacheco and Malensek:

| Threads | $8{,}000{,}000 \times 8$: time | $E$ | $8000 \times 8000$: time | $E$ | $8 \times 8{,}000{,}000$: time | $E$ |
|---|---|---|---|---|---|---|
| 1 | 0.322 | 1.000 | 0.264 | 1.000 | 0.333 | 1.000 |
| 2 | 0.219 | 0.735 | 0.189 | 0.698 | 0.300 | 0.555 |
| 4 | 0.141 | 0.571 | 0.119 | 0.555 | 0.303 | 0.275 |

Two things in this table do not follow from counting operations. With one thread, the tall
matrix takes $0.322/0.264 = 1.22$ times as long as the square one, and the wide matrix $0.333/0.264 = 1.26$
times as long. And with four threads, the wide matrix runs no faster than with two, while
the other two shapes keep gaining.

### What slows a single thread on the long thin shapes?

The difference is in the caches. A **write miss** is a write to a variable that is not in the
cache, so its line has to come from main memory first; a **read miss** is the same for a
read. Pacheco and Malensek's cache profile (from a tool such as Valgrind) shows:

- far more write misses for $8{,}000{,}000 \times 8$ than for the other two inputs, almost all
  of them in the line `y[i] = 0.0;`;
- far more read misses for $8 \times 8{,}000{,}000$, almost all in
  `y[i] += A[i][j]*x[j];`, and mainly in the reads of `x`.

Counting cache lines shows why. A double is 8 bytes and a line is 64 bytes, so a line holds
eight doubles. All three inputs stream through the same $64{,}000{,}000 / 8 = 8{,}000{,}000$
lines of `A`. Where they differ is in `y` and `x`:

| Shape | `y` | lines of `y` written | `x` | lines of `x` read from memory |
|---|---|---|---|---|
| $8{,}000{,}000 \times 8$ | 64 MB | 1,000,000 | 64 bytes | 1 |
| $8000 \times 8000$ | 64 KB | 1000 | 64 KB | 1000 |
| $8 \times 8{,}000{,}000$ | 64 bytes | 1 | 64 MB | 8,000,000 |

Every entry of `y` is initialized once, so the tall matrix writes a million lines of `y` that
are not yet in the cache, against a thousand for the square matrix and one for the wide one. With `x`, the
question is whether it stays in the cache from one row to the next. A 64 KB vector does, so the
square matrix reads each line of `x` from memory once. A 64 MB vector does not fit in any
core's cache, so each of the wide matrix's 8 rows fetches all 1,000,000 lines of `x` again,
8,000,000 fetches in all.

These line counts give the direction of the differences, not their size, and other effects may
contribute too, such as how often each input needs the page table of virtual
memory (note 2).

### Why does $8 \times 8{,}000{,}000$ stop scaling?

The single-thread times differ by a quarter at most. The efficiencies differ far more:
with two threads, the wide matrix's efficiency is more than 20% below the other two, and
with four it is less than half of theirs. Pacheco and Malensek's explanation is false sharing on `y`.

With four threads, each thread of the tall matrix gets 2,000,000 entries of `y`, each thread
of the square matrix gets 2000, and each thread of the wide matrix gets 2. On their
machine a cache line is 64 bytes, so all eight entries of the wide matrix's `y` can sit in
one line. That machine had two dual-core processors, each with its own cache. Say threads 0
and 1 run on one processor and threads 2 and 3 on the other. Every time thread 0 updates
`y[0]` in

```c
y[i] += A[i][j]*x[j];
```

the line holding all of `y` is invalidated in the other processor's cache, and when thread 2
or 3 next updates its own entry it must reload the line. Each thread updates each of its two
entries 8,000,000 times, 16,000,000 updates per thread, and many of them, perhaps most, force
an access to main memory. No thread ever touches another thread's entries; only the cache line
is shared.

The other two inputs escape because the boundary between two threads' blocks is the only
place where they can share a line. For the square matrix, thread 2 computes `y[4000]` to
`y[5999]` and thread 3 computes `y[6000]` to `y[7999]`. If one line held `y[5996]` to
`y[6003]`, both threads would write it. But thread 2 reaches `y[5996]` to `y[5999]` at the
end of its loop, and thread 3 writes `y[6000]` to `y[6003]` at the start of its own, so by
the time one of them touches the line the other is long finished with it. False sharing on
`y` is unlikely to matter for the square or the tall input, and `A` and `x` cannot be falsely
shared, since the loop never writes them.

Two ways to remove false sharing:

1. **Pad** `y` with dummy elements so that no two threads' entries share a line.
2. Have each thread **accumulate in private storage** during the multiplication, and write to
   the shared `y` only when it is done. For this loop that is one private variable per row:

```c
#  pragma omp parallel for num_threads(thread_count) \
      default(none) private(i, j) shared(A, x, y, m, n)
for (i = 0; i < m; i++) {
   double tmp = 0.0;
   for (j = 0; j < n; j++)
      tmp += A[i][j]*x[j];
   y[i] = tmp;
}
```

The figure runs both inner loops on two threads for the $8 \times 8{,}000{,}000$ matrix, whose `y` fits in one cache line.

```artifact src=demos/matvec-tmp-line.jsx
```

> **Beyond the lecture.** Whether false sharing shows in a timing depends on the compiler
> settings as well as on the code. Without optimization, every iteration loads `y[i]` and
> stores it again, so the shared line is hit constantly and the original loop shows the
> table's pattern; the version with a private `tmp` does not. An optimizing compiler
> keeps the running sum in a register and stores `y[i]` without reading it back,
> which can remove most of the false sharing with no change to the source.

## Load imbalance and synchronisation

### Load imbalance

Load imbalance can come from the computation, when some iterations do more work than others,
and from communication, when some threads wait longer for memory. It is worth experimenting
with different scheduling options for a loop, and the `runtime` schedule is convenient for
this, because it lets the schedule be changed between runs without recompiling.
[Note 13](note.html?course=CSCI-UA-480-parallel&note=13-openmp-3) covers the `schedule`
clause and its types. If none of the schedules suits the loop, it may be best to divide the
work yourself.

### Synchronisation

Barriers can be very expensive, since every thread waits for the slowest one. Three ways
to have fewer of them:

- **Use `nowait` carefully.** A `for` directive inside a parallel region ends with an implicit
  barrier. When the next piece of work does not use the loop's results, `nowait` removes the
  barrier, as in the histogram of note 11:

  ```c
  #pragma omp parallel
  {
  #  pragma omp for nowait
     for (i = 0; i < n; i++)
        a[i] = f(i);
  #  pragma omp for
     for (i = 0; i < n; i++)
        b[i] = g(i);
  }
  ```

  The second loop reads neither `a` nor anything the first loop wrote, so a thread can start
  it while others are still finishing the first.

- **Parallelise at the outermost level possible.** This may mean reordering loops or
  indices. Summing each row of $A$ with the loops in column order,

  ```c
  for (j = 0; j < n; j++) {
  #  pragma omp parallel for
     for (i = 0; i < m; i++)
        s[i] += A[i][j];
  }
  ```

  is correct, but it forks a team and waits at a barrier $n$ times. Swapping the loops makes
  the parallel loop the outer one, with one fork and one barrier in all:

  ```c
  #  pragma omp parallel for private(j)
  for (i = 0; i < m; i++)
     for (j = 0; j < n; j++)
        s[i] += A[i][j];
  ```

- **Choose between `critical`, `atomic` and locks.** They protect updates at different costs.
  In note 11's histogram, the futurechips.org article measured 114.89 seconds for the version with an
  atomic update for every character and 3.8 for the version with private histograms and
  atomic merges.

### Compiler (non-)optimisation

Adding parallel directives can stop the compiler from making optimizations it makes in the
sequential code. The symptom is that the parallel program run with **one** thread takes
longer and executes more instructions than the sequential program. Making shared data private, or local to a routine, can sometimes cure it, because
the compiler can then assume no other thread is touching it. The private `tmp` above is that kind of change.

## How do you find what is slowing a program down?

A poor speedup with an unknown cause calls for a loop:

1. classify and localise the overheads: what kind of problem each one is (from the six
   causes above) and where in the code it happens;
2. fix the problems responsible for the largest overheads first;
3. measure again, and repeat.

### Timing with `time`

A standard first measurement is the operating system's `time` command:

```
$ time ./a.out
```

After the program finishes it prints three numbers, for example:

```
real 5.4
user 3.2
sys  1.0
```

`real` is the elapsed (wall-clock) time; `user` and `sys` are CPU time, the program's own code
and the operating system working for it, the split of
[note 6](note.html?course=CSCI-UA-480-parallel&note=06-performance-analysis). In this example the program
used $3.2 + 1.0 = 4.2$ seconds of CPU time but took 5.4 seconds of wall clock. A common cause
of elapsed time exceeding CPU time is a processor shared with too much other load, so the
program spends part of its run waiting for a core. On a machine
with enough free processors, a multithreaded program's elapsed time should be **less** than
its CPU time, because
`user` and `sys` add up the time of every thread, as the `clock()` figure in note 6 showed.

### Timing a block with `omp_get_wtime`

`time` covers the whole program. To time a block of code, OpenMP provides `omp_get_wtime()`,
which returns the wall-clock time in seconds as a `double`:

```c
double start = omp_get_wtime();
/* code to time */
double elapsed = omp_get_wtime() - start;
```

It plays the part `MPI_Wtime` played in [note 9](note.html?course=CSCI-UA-480-parallel&note=09-mpi-3),
and note 6's rules still apply: time only the part of interest, and report the minimum of
several runs.

### Move parallel regions out of inner loops

A parallel region inside the innermost loop pays the cost of starting a parallel construct
on every iteration of the loops around it. Moving the parallel construct outside the loop
nest pays it once. This is the loop-ordering advice of the synchronisation section seen from
the cost of the fork instead of the barrier: the row-sum example forked $n$ teams in its first
form and one in its second.

## Why combine MPI and OpenMP?

The two models have opposite strengths:

| | Pure MPI | Pure OpenMP |
|---|---|---|
| Pro | portable to distributed- and shared-memory machines | easy to implement parallelism |
| Pro | scales beyond one node | low latency, high bandwidth |
| Pro | no race conditions | implicit communication |
| Pro | | dynamic load balancing |
| Con | difficult to develop and debug | runs only on shared-memory machines |
| Con | high latency, low bandwidth | scales within one node only |
| Con | explicit communication | race conditions possible |
| Con | difficult load balancing | |

A cluster of multicore nodes, which describes most clusters and supercomputers (the largest
also add GPUs), has both kinds of memory: shared within a node, distributed between nodes.
The **hybrid** model uses MPI across nodes and OpenMP within each node, which matches that
structure and uses the shared memory of a node, with its lower latency and higher bandwidth,
where it exists. OpenMP adds finer-grained parallelism inside each MPI process and allows more
load balancing, including dynamic load balancing. Some problems have two levels of
parallelism to begin with. And a hybrid program can scale better than both a pure MPI and a
pure OpenMP version.

### A strategy for writing one

Starting from sequential code, decompose the problem with MPI first, then add OpenMP inside
each process. The simplest and least error-prone arrangement:

- make MPI calls only **outside** parallel regions;
- let only the **master thread** communicate between MPI processes.

Each MPI process then runs like an OpenMP program of note 11: its master thread forks a team
at each parallel region and joins it at the end, and between regions the master thread does
the process's communication. The figure draws that layout. You can pick how many nodes, processes per
node and threads per process; the printout is what the hybrid hello program from the
next section can print.

```artifact src=demos/hybrid-hello.jsx
```

### Three hello programs

The OpenMP hello, `omphello.c`:

```c
#include <stdio.h>
#include <omp.h>

int main(int argc, char *argv[]) {
  int iam = 0, np = 1;

  #pragma omp parallel private(iam, np)
  {
    np = omp_get_num_threads();
    iam = omp_get_thread_num();
    printf("Hello from thread %d out of %d\n", iam, np);
  }
}
```

The MPI hello, `mpihello.c`. Its `numprocs` and `rank` are note 7's `comm_sz` and
`my_rank`, and `MPI_Get_processor_name` stores the name of the node the process runs on:

```c
#include <stdio.h>
#include <mpi.h>

int main(int argc, char *argv[]) {
  int numprocs, rank, namelen;
  char processor_name[MPI_MAX_PROCESSOR_NAME];

  MPI_Init(&argc, &argv);
  MPI_Comm_size(MPI_COMM_WORLD, &numprocs);
  MPI_Comm_rank(MPI_COMM_WORLD, &rank);
  MPI_Get_processor_name(processor_name, &namelen);

  printf("Process %d on %s out of %d\n", rank,
         processor_name, numprocs);

  MPI_Finalize();
}
```

The hybrid hello, `mixhello.c`, sets up MPI as `mpihello.c` does, then opens a parallel
region inside each process:

```c
#include <stdio.h>
#include <mpi.h>
#include <omp.h>

int main(int argc, char *argv[]) {
  int numprocs, rank, namelen;
  char processor_name[MPI_MAX_PROCESSOR_NAME];
  int iam = 0, np = 1;

  MPI_Init(&argc, &argv);
  MPI_Comm_size(MPI_COMM_WORLD, &numprocs);
  MPI_Comm_rank(MPI_COMM_WORLD, &rank);
  MPI_Get_processor_name(processor_name, &namelen);

  #pragma omp parallel default(shared) private(iam, np)
  {
    np = omp_get_num_threads();
    iam = omp_get_thread_num();
    printf("Hello from thread %d out of %d from process %d out of %d on %s\n",
           iam, np, rank, numprocs, processor_name);
  }

  MPI_Finalize();
}
```

All MPI calls come before or after the parallel region, so the program follows the strategy
above. `iam` and `np` are private because every thread sets its own; `rank`, `numprocs` and
`processor_name` are shared, and each thread only reads them.

### Compiling and running

```
mpicc -fopenmp mixhello.c
mpiexec -n x ./a.out
```

`mpicc` is the C compiler with the MPI headers and libraries added, and `-fopenmp` turns on
the OpenMP directives, as with `gcc` in note 11. `mpiexec -n x` starts `x` processes. The
number of threads in each is not on the command line; with no `num_threads` clause it comes
from the `OMP_NUM_THREADS` environment variable, or the system default.

> **Beyond the lecture.** With `OMP_NUM_THREADS=4 mpiexec -n 2 ./a.out`, the eight output
> lines from the two processes interleave and the threads of one process come in no fixed
> order, the combination of note 8's MPI output and note 11's hello. Apple's clang rejects
> `-fopenmp` ("unsupported option"); on macOS it needs `-Xpreprocessor -fopenmp -lomp` and an
> installed `libomp`, while gcc and LLVM's clang on Linux accept the command above. A
> hybrid program that keeps MPI calls on the master thread can also say so to the library by
> calling `MPI_Init_thread` with `MPI_THREAD_FUNNELED` in place of `MPI_Init`. That level
> tells the library the process may have several threads, but only the main thread calls
> MPI.

## Checking a program that does not speed up

Run it with one thread first and compare against the serial program: a slowdown there
points at the compiler. Compare wall-clock time with CPU time, and time the parallel block
with `omp_get_wtime`. Look for threads writing neighbouring elements of a shared array
(false sharing) and for forks or barriers inside inner loops. Try other schedules through
`OMP_SCHEDULE`. What remains is the sequential fraction, which Amdahl's law bounds. The
matrix-vector program shows how far the same arithmetic can diverge: its efficiency at four
threads ranges from 0.571 to 0.275 depending on the shape of the matrix. A problem with two levels of
parallelism, run on several nodes, may suit a hybrid MPI and OpenMP program.
