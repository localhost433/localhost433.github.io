---
title: "5 - Parallel Software: Advanced"
date: "2026-09-24"
---

*The pipeline example is credited to a futurechips.org post.*

## Concurrency is not parallelism

[Note 04](note.html?course=CSCI-UA-480-parallel&note=04-software-basics) ended on how to design
a parallel program. Two words that are often used as synonyms need separating first:

| | Definition | Needs |
|----|----|----|
| **Concurrency** | at least two tasks make progress in the same time frame, not necessarily at the same instant | one processing unit is enough; time-slicing counts |
| **Parallelism** | at least two tasks execute literally at the same time | hardware with multiple processing units |

Concurrency is the more general concept. As nested sets: all programs contain the
concurrent programs, which contain the parallel programs. Every parallel program is
concurrent, but a concurrent program on one core is not parallel.

### Concurrency alone can help

Take one server and two requests arriving at $t = 0$. Request 1 needs 6 time units,
request 2 needs 2.

| Schedule | Order | r1 done | r2 done | Average completion |
|----|----|----|----|----|
| Serial | r1 six times, then r2 twice | 6 | 8 | 7 |
| Concurrent | r1, r2, r1, r2, then r1 four times | 8 | 4 | 6 |

Same single unit, same 8 units of total work, and the average drops from 7 to 6. Nothing ran
in parallel; the short request stopped waiting behind the long one. The table also shows the
price: r1 now finishes at 8 instead of 6. Concurrency moved latency from r2 to r1, and the
average improved because r2 gained more than r1 lost.

The two combine: **concurrency + parallelism = high performance.**

## Do 2 cores give 2x? Amdahl's law

Two questions: does unlimited hardware give unlimited parallelism, and do 2 cores
give a 2x speedup? Neither holds, and Amdahl's law (1967) is the first reason.

The derivation, with $T_{seq}$ the sequential time, $p$ the number of cores and
$F$ the fraction of the program that is sequential:

$$T_{par} = F \cdot T_{seq} + (1-F)\frac{T_{seq}}{p}$$

$$\text{Speedup} = \frac{T_{seq}}{T_{par}} = \frac{1}{F + \frac{1-F}{p}}$$

Drawn as blocks: the sequential block keeps its full length at 1, 2, 3 and 4 CPUs, and
only the parallelizable block gets sliced.

It follows in one line that as $p \to \infty$ the second term
vanishes and the speedup approaches $1/F$. With $F = 0.1$:

| $p$ | 2 | 4 | 8 | 16 | $\infty$ |
|----|----|----|----|----|----|
| Speedup | 1.82 | 3.08 | 4.71 | 6.40 | 10 |

Going from 8 to 16 cores buys 1.36x, not 2x. And $F$ is a fraction of *execution time* on
the sequential machine, not of lines of code, which is part of why it is not
easy to find.

Amdahl's advice: **don't invest blindly in a large number of processors**; in
some cases a faster core makes more sense than many. In 1967 many programs had long
sequential parts. That is not necessarily true now.

### What the law leaves out

Picture execution alternating between sequential and parallel regions. Two costs appear
that the formula has no term for:

- **Sequential-to-parallel synchronization**, paid at every fork and every join.
- **Inter-core communication** inside the parallel regions.

These turn into advice:

- These costs become more significant as parallelism grows.
- With a high degree of data sharing, and so intense inter-core communication, run the
  workload on a **smaller number of larger cores**.
- Tasks with high inter-core communication belong on a small number of cores **even if the
  parallel fraction is close to 1**.
- Tasks with low arithmetic intensity may be better off on **one core**, again even if the
  parallel fraction is close to 1.

Arithmetic intensity is computation per byte of data moved. A low-intensity task is mostly
moving data, and that is [note 03](note.html?course=CSCI-UA-480-parallel&note=03-hardware-advanced)'s
closing line again: communication and memory access are what cost. When there is little
computation to divide, dividing it mostly adds communication.

Taken together:

- Decreasing the serialized portion matters more than adding cores blindly.
- Only when a program is mostly parallelized does adding processors help more than
  parallelizing the rest.
- Amdahl ignores the overhead of synchronization, communication, the OS, and so on, and
  assumes the load is balanced.
- So use it as a **guideline and theoretical bound only**. A real program usually does
  worse than the law predicts.

## Analyzing without running: the DAG model

How do you judge a parallel algorithm without executing it? The DAG model
is the tool: it models, analyzes and optimizes a parallel algorithm or workflow.

- A **vertex** is a unit of execution: an instruction, a basic block, a function, any
  granularity you decide on. The examples below take it to be an instruction.
- An **edge** from A to B is a dependency: A must execute first, then B.

Two quantities, and a law for each, with $T_P$ the fastest possible execution
time on $P$ processors:

| | Definition | Law |
|----|----|----|
| **Work** $T_1$ | total time spent on all instructions | $T_P \ge T_1 / P$ |
| **Span** $T_\infty$ | the longest path of dependence in the DAG | $T_P \ge T_\infty$ |

Why each holds: $P$ processors do at most $P$ units of work per step, so $T_1$ units of work
need at least $T_1/P$ steps. And no number of processors can start a vertex before its
predecessors finish, so the longest chain runs one vertex at a time.

**Parallelism** is defined as $T_1 / T_\infty$, the ratio of work to span. The worked
example (every vertex one cycle) is a fork vertex, eight independent chains of six, and a join vertex, each one cycle:

$$T_1 = 50, \quad T_\infty = 8, \quad T_1/T_\infty = 6.25$$

**Reading the ratio.** Speedup is
$T_1 / T_P$, and the span law gives $T_1/T_P \le T_1/T_\infty$. So parallelism is the ceiling
on speedup no matter how many processors you add. In that example, eight processors finish in 8
cycles, which is the span, for a speedup of 6.25; a ninth processor has nothing to do.

Amdahl's sequential time $F \cdot T_{seq}$ is span of this kind: no number of cores shortens
it. The DAG model finds that chain in the dependence structure instead of asking you to
estimate $F$.

## Programming model

A programming model is the languages and libraries that create an abstract view of the machine. A model
answers three sets of questions:

| Axis | Questions |
|----|----|
| **Control** | how is parallelism created? how are dependencies enforced? |
| **Data** | shared or private? how is shared data accessed, or private data communicated? |
| **Synchronization** | what operations coordinate parallelism? which operations are atomic (indivisible)? |

The hardware itself can also be **heterogeneous**. One sentence the
course keeps returning to:

> The whole challenge of parallel programming is to make the best use of the underlying
> hardware to exploit the different type of parallelisms, and hence, reach the highest
> performance.

## Where performance is lost

Performance is lost in five ways: extra overhead from synchronization and communication,
artificial dependencies, contention for hardware resources, coherence, and load imbalance.

### Artificial dependencies

Consider this loop:

```c
int result;                       // global variable
main() {
    ...
    for (...) {                   // the OUTER loop
        modify_result(...);
        if (result > threshold)
            break;
    }
    ...
}
void modify_result(...) {
    ...
    result = ...
}
```

> *What is wrong with that program when we try to parallelize the iterations?*

Two things chain each iteration to the one before it:

- Every iteration writes the same global `result`. Parallel iterations race on it (note 04's
  critical section), and a lock around it serializes them again.
- The `break` reads `result` after every call. Whether iteration $i+1$ should run at all is
  not known until iteration $i$ finishes, so starting iterations together means running some
  that the serial program never would.

A dependency is *artificial* when it comes from how the code is written and not from the
computation. If each iteration's value does not depend on the earlier ones, the shared
global is the only thing linking them. Give each iteration its own local result, run them in
parallel, then take the first one that crosses the threshold and discard the rest. If
`modify_result` really accumulates (`result = result + ...`), the dependency is real and no
rewrite removes it.

Two threads taking alternate iterations, with the shared global and with one result per
iteration:

```artifact src=demos/artificial-dependency.jsx
```

### Contention and coherence

**Contention** needs little separate treatment. Note 03 showed the basic case: a bus is
shared by every connected device, and contention rises as devices are added. Threads
competing for any shared hardware resource pay the same price.

**Coherence** costs performance in three ways:

- Extra bandwidth, which is a scarce resource.
- Latency due to the protocol.
- False sharing.

The protocols themselves (snooping, directory, write-invalidate, MESI) are in note 03. False sharing is the one a programmer causes without seeing it: two threads
write different variables that sit in the same cache line, and the line moves back and forth
between their caches on every write as if the data were shared. Note 03 has an
example and a figure that places two variables and counts the misses.

### Load imbalance

Picture four threads that start at a synchronization point, each do a
different amount of work, and all wait at the next synchronization point for the slowest.
The gap after each shorter bar is idle time. The rule of thumb:

> Load imbalance is more severe as the number of synchronization points increases.

**Why, in one inequality.** Let $w_{i,k}$ be thread $i$'s work in
phase $k$. With a synchronization point after every phase, each phase costs its slowest
thread, so the total is $\sum_k \max_i w_{i,k}$. With only one synchronization point at the
end, the total is $\max_i \sum_k w_{i,k}$. A sum of maxima is never smaller than the maximum
of the sums, and it is strictly larger unless one thread is the slowest in every phase.
Each extra synchronization point stops the imbalance from averaging out.

If imbalance cannot be eliminated, reduce it:

| | How | Cost |
|----|----|----|
| **Static assignment** | a fixed number of threads from the start, each given a predefined amount of work | nothing adjusts if the estimate was wrong |
| **Dynamic assignment** | number of threads and amount of work not known in advance; threads are created and given work as the program runs | has its overhead |

This is note 04's static and dynamic threads again, seen from the load side instead of the
resource side.

## Patterns

There are several ways to parallelize an algorithm, depending on the problem. The patterns:

- **Task-level** (for example, embarrassingly parallel)
- **Divide and conquer**
- **Pipeline**
- **Iterations** (loops)
- **Client-server** (repository model)
- **Geometric** (usually domain dependent)
- **Hybrid**: different program phases need different kinds of parallelization.

Iterations, geometric and hybrid are only listed here, not worked through.

### Task level

Here the application is broken into tasks decided **offline**, before the program runs. The
figure has five independent tasks of different lengths, A to E, spread over four cores, with
C and E sharing one core. Generally, this scheme **does not have strong scalability**. The number of tasks is fixed when the program is written, so it does not grow
with the number of cores.

The example computes the minimum (T1), average (T2) and maximum (T3) of a large
array. The sequential version does all three in one loop; the parallel version splits them
into three loops, one per task:

```c
int i; int min = m[0];            // T1
for (i = 1; i < maxN; i++)
    if (m[i] < min) min = m[i];

int j; double avrg = m[0];        // T2
for (j = 1; j < maxN; j++)
    avrg = avrg + m[j];
avrg = avrg / maxN;

int k; int max = m[0];            // T3
for (k = 1; k < maxN; k++)
    if (m[k] > max) max = m[k];
```

With `maxN` at $10^9$, the sequential version reads the array once and the task version
reads it three times, once per core. By note 03's thesis, memory traffic is the expensive
part, and it just tripled. The split buys three cores' worth of arithmetic and pays for it
in memory bandwidth.

### Divide and conquer

The shape is a tree: split the problem into subproblems, split those, compute the
leaves, then merge back up to a solution. Sequentially:

```c
// Input: A
DnD(A) {
    if (A is a base case)
        return solution(A);
    else {
        split A into N subproblems B[N];
        for (int i = 0; i < N; i++)
            sol[i] = DnD(B[i]);
        return mergeSolution(sol);
    }
}
```

The parallel version:

```c
DnD(A) {
    if (isBaseCase(A))
        return solution(A);
    else {
        if (bigEnoughForSplit(A)) {           // if problem is big enough
            split A into N subproblems B[N];
            for (int i = 0; i < N; i++)
                task[i] = newTask(DnD(B[i])); // non-blocking
            for (int i = 0; i < N; i++)
                sol[i] = getTaskResult(task[i]); // blocking: wait for results
            return mergeSolution(sol);
        }
        else {                                // else solve sequentially
            return solution(A);
        }
    }
}
```

Three things differ from the sequential version:

- `newTask` does not wait, so all $N$ subproblems start before any result is collected.
- `getTaskResult` blocks. Every merge is a join, which is the
  sequential-to-parallel synchronization from Amdahl's law, at every level of the tree.
- `bigEnoughForSplit` is a cutoff. Below it, creating a task costs more than it saves
  (note 04: thread creation and termination is time consuming), so small problems run
  sequentially.

The parallel version on an array of 8, with 1, 2 or 4 cores and three cutoffs:

```artifact src=demos/dnc-tasks.jsx
```

### Pipeline

A pipeline applies a series of ordered but independent stages to data.
Iteration $i$'s stage C2 overlaps iteration $i+1$'s stage C1, and so on down the diagonal.

How:

1. Split each loop iteration into independent stages C1, C2, C3, ...
2. Assign each stage to a thread: T1 does C1, T2 does C2, ...
3. When a thread finishes its stage for one iteration, it starts the same stage for the next.

Useful for **streaming workloads** and for **loops that are hard to parallelize because of
dependences between iterations**. The advantages given: it exposes parallelism
*inside* an iteration, and locality increases for variables used across stages.

The example is a read-compress-write loop over 8 blocks, with read and write
taking 1 time unit each and compress taking 4:

```c
while (!done) {
    Read block;
    Compress the block;
    Write block;
}
```

| Cores | Allocation | Finish time | Speedup |
|----|----|----|----|
| 1 | one core does everything | 48 | 1 |
| 3 | one core per stage | 34 | 1.41 |
| 6 | two cores per stage | about 19 (from the figure) | about 2.5 |

**Why 3 cores give 1.41 and not 3.** Compress is 4 of every 6 units, so the compress
core runs flat out and the other two wait on it. The finish time is $34 = 1 + 8 \times 4 + 1$: the first read,
eight compressions back to back, then the last write. The read and write cores are each busy 8
units out of 34. That is load imbalance again, across stages instead of across threads, and
a pipeline's throughput is set by its slowest stage.

### Repository model

A central repository of tasks, with compute threads around it making asynchronous
function calls. Whenever a thread is done with its task, it takes another one from the
repository.

This is dynamic assignment built into the design: a thread that finishes early
takes more work, so the load balances itself. The cost is the repository, which every thread
touches. It is a shared structure and every take synchronizes on it, the same shape as note 04's
histogram, where many tasks converged on one bin.

## Six steps from problem to implementation

The pieces combine into six steps:

1. Define the problem: what is computed, and from which inputs.
2. Partition it into tasks.
3. Work out the communication between tasks, with DAG analysis and Amdahl's law.
4. Aggregate tasks, using DAG analysis again.
5. Map the aggregated tasks onto processes, threads, or a mix of the two.
6. Implement the result in a parallel language: pick the parallel pattern, and decide between
   static threads, dynamic threads and SPMD.

This is note 04's PCAM with a step before and a step after, and with this note's two analysis
tools placed where they apply: Amdahl and the DAG at communication, the DAG again at
aggregation.
