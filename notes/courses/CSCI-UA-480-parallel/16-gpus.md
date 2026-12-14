---
title: "16 - GPUs"
date: "2026-11-19"
---

Parts of this note are adapted from Pacheco and Malensek's book and from NVIDIA's CUDA
documentation and GPU teaching kit; the numbers that come from them say so.

## Why put a second kind of processor in the machine?

A computer today should keep old sequential programs running at least as fast as before,
raise the throughput of parallel programs, and cut the run-time of parallel programs that suit
a GPU only moderately or not at all. A single fast core serves the first goal, a GPU the
second and a multicore CPU the third. No single chip is best at all three, so most machines
carry a multicore CPU and a GPU, and the programs that run best use both. The CPU takes the
sequential parts, and the parts with little or no data parallelism (the same operation on many
data items), where **latency** matters: how long one piece of work takes from start to
finish. The GPU takes the parallel parts, where **throughput** wins: how much work finishes
per second. NVIDIA's GPU teaching kit puts the gap at ten times or more each way: a CPU can be
over 10 times faster than a GPU on sequential code, and a GPU over 10 times faster than a CPU
on parallel code that suits it.

Single-thread speed has also stopped growing. Pacheco and Malensek report that the
single-thread performance of CPUs grew by more than 50% a year from about 1986 to 2003, and by
less than 4% a year from 2015 to 2017. Programmers looking for speed now turn to other kinds
of processor, which makes the machine **heterogeneous**: its processors do not share one
architecture. GPUs are the common choice; FPGAs (chips of programmable logic blocks, wired up
before the program runs) and DSPs (circuits for filtering and compressing signals) are others.

### Peak arithmetic and memory bandwidth

NVIDIA's CUDA programming guide charts the theoretical peak of its GPUs against Intel's CPUs
from 2003 to 2016. Read off those charts, the values for 2016 are about:

| Peak, 2016 | NVIDIA GPU | Intel CPU |
|---|---|---|
| single-precision GFLOP/s at base clock | 10,000 | 1,300 |
| double-precision GFLOP/s at base clock | 5,300 | 650 |
| memory bandwidth, GB/s | 720 (Tesla), 480 (GeForce) | 77 |

The two kinds of chip were close in 2003; the gap opened after 2006, and in bandwidth the
GPUs ended up at about ten times the CPU. These are peaks, which neither chip reaches on a
real program, but they say how much arithmetic and how much memory traffic each chip was
built for.

## Where does a GPU spend its chip?

The figure redraws NVIDIA's comparison of how the two designs spend their chip area.

```artifact src=demos/cpu-gpu-area.jsx static
```

A CPU spends a large share of its chip on control logic and caches. The control logic is the
branch prediction, out-of-order execution and speculation of
[note 2](note.html?course=CSCI-UA-480-parallel&note=02-hardware-basics), which find
parallelism in one instruction stream; the caches are large, in three levels, so that most
loads hit and few have to wait for DRAM. Both make one thread fast, so the CPU is **optimized
for latency**, for sequential code.

A GPU spends the same area on arithmetic units: hundreds or thousands of small cores, with a
thin strip of control logic and a small L1 cache shared by each group of them, one L2 cache,
and DRAM with about ten times the bandwidth. It gives up the CPU's ways of making one
thread's loads return quickly, and hides each wait behind the work of other threads instead.

Chips can also be placed on a curve of **programmability** against **efficiency** (useful
work per transistor and per watt). General-purpose processors run anything and sit at the
programmable end, ASICs (chips built for one job) at the efficient end. SIMD units, GPUs and
FPGAs lie between them in that order, so a GPU is less general than a CPU and far more
efficient on the programs that suit it.

## GPU-friendly programs

A GPU does not suit every program. It gives its best performance when the application is:

- **computation intensive**, with many arithmetic operations for each byte it reads, since the
  data has to reach the GPU before any of it can be used;
- made of **many independent** computations, so threads seldom wait for each other or
  communicate;
- made of **many similar** computations, so many threads run the same instructions;
- **big enough** to keep thousands of execution units busy.

"Similar" is Flynn's SIMD from
[note 3](note.html?course=CSCI-UA-480-parallel&note=03-hardware-advanced): one instruction
stream applied to many data items, **data parallelism**.

GPUs run into four problems:

1. not enough parallelism to occupy the hardware;
2. under-utilization, with execution units sitting idle even when there is work;
3. memory access, which is slow and has to be hidden;
4. bandwidth to the CPU's memory: the GPU must get its data from the multicore's memory and put
   it in GPU memory before it can process it.

## Host and device: PCIe and NVLink

A GPU is usually a separate card with its own **high-bandwidth graphics memory**, while the
CPU has **large system memory of medium bandwidth**. In NVIDIA's documentation the CPU with
its memory is the **host**, and the GPU with its memory the **device**. The two are connected
by PCIe; with several GPUs, a PCIe switch connects the GPUs and the CPU. NVIDIA's **NVLink**
adds faster direct links, about 80 GB/s each, between GPUs and, on CPUs that support it,
between a GPU and the CPU, with several links per pair.

PCIe has roughly doubled its bandwidth with each version:

| Version | Transfer rate | Bandwidth per lane (x1) |
|---|---|---|
| 1.0 | 2.5 GT/s | 250 MB/s |
| 2.0 | 5 GT/s | 500 MB/s |
| 3.0 | 8 GT/s | 984.6 MB/s |
| 4.0 | 16 GT/s | 1969 MB/s |
| 5.0 | 32 GT/s | 3938 MB/s |
| 6.0 | 64 GT/s | 7877 MB/s |
| 7.0 | 128 GT/s | 15100 MB/s |

GT/s is billions of transfers per second; a slot with $k$ lanes has $k$ times the per-lane
bandwidth, and a GPU slot usually has 16. Even so, the link is far slower than the GPU's own
memory, and this is where "computation intensive" comes from. Take `A[i][j]++` over a 1 GB
array on PCIe 4.0 x16, about $16 \times 1969 \approx 31{,}500$ MB/s. By the message time
$l + n/b$ of note 3, copying the array to the GPU takes at least $10^9 / (31.5 \times 10^9)$
seconds, about 32 ms, and copying it back another 32 ms. On the GPU, at about 720 GB/s,
reading and writing the array once takes under 3 ms, so the copies take about twenty times as
long as the work. Moving work to the GPU pays off when it does far more arithmetic per byte,
or when the data stays on the GPU for many steps of the computation.

A graphics card such as NVIDIA's RTX 2080 Ti shows the arrangement physically: the GPU chip in
the middle of the board, the memory chips around it, and the edge connector that plugs into
the motherboard's PCIe slot. NVIDIA names each generation of its GPU architecture after a
scientist: Tesla, Fermi, Kepler, Maxwell, Pascal, Volta, Turing (the RTX 2080 Ti), Ampere,
Hopper, Lovelace and Blackwell, with Rubin and Feynman as the next two.

> **Beyond the lecture.** The latency $l$ matters too. Each copy, and each start of work on the
> GPU, has a fixed cost of microseconds, so a program that copies many small arrays, or hands
> the GPU a few thousand elements at a time, can spend most of its time in those costs.

## Inside the GPU: SMs and SPs

A GPU is a set of **streaming multiprocessors** (SMs). The host sends work through an input
assembler to a thread execution manager, which hands it to the SMs. Each SM contains:

- several **streaming processors** (SPs), which NVIDIA also calls **CUDA cores**;
- control logic and an instruction cache, which all the SPs of the SM share;
- a small, fast memory, the SM's **shared memory**, and an L1 cache.

Because the SPs share the control logic, an SP does not fetch or decode instructions of its
own; SPs are only execution units. That makes an SM one or more SIMD processors in the sense
of note 3, a control unit broadcasting each instruction to many datapaths. The SMs themselves
work independently of each other. Behind them, load/store units connect all the SMs to an L2
cache and to the card's **global memory**, which every SM can reach and which is much larger
and slower than an SM's own memory.

For scale, Pacheco and Malensek cite one of the most powerful NVIDIA GPUs of spring 2021: 82
SMs with 128 SPs each, 10,496 SPs in all.

> **Beyond the lecture.** The name of the multiprocessor has changed with the architecture:
> Kepler's are SMXs and Maxwell's SMMs, while Tesla, Fermi and the GPUs after Maxwell use SM.
> The notes say SM throughout.

## From a loop to a grid of threads

A scalar (sequential) program that adds 1 to every element of a 4 by 8 array runs two nested
loops:

```c
float A[4][8];

for (int i = 0; i < 4; i++) {
   for (int j = 0; j < 8; j++) {
      A[i][j]++;
   }
}
```

A GPU makes the body of the loops the work of one **thread**, and there is one thread
for each pair `i`, `j`: 32 threads, each adding 1 to one element. The threads are grouped
into **blocks** of the same size, and the blocks make up a **grid**. Both levels can be laid
out in one, two or three dimensions. The same 32 threads can be grouped in more than one way:
a grid of (4x1) blocks with (8x1) threads each, or a grid of (2x2) blocks with (4x2) threads
each. Sizes are written columns by rows, and a block or thread is labelled by its row, then
its column, so "thread 1,3" is in row 1, column 3 of its block.

```artifact src=demos/gpu-grid-blocks.jsx
```

All the threads of a block run on the same SM. The chip decides which SM runs which block,
and when there are more blocks than SMs, the extra ones wait until an SM has room: four
blocks on three SMs leave one block waiting. Since blocks do not depend on each other, the
same program runs on a GPU with three SMs or with eighty, and more SMs only mean that more
blocks run at once.

## Kernels, grids, blocks, threads and warps

A **kernel** is a function that runs on the GPU; the CUDA notes that follow write them. A
kernel runs as many threads, the threads are grouped into blocks, and the blocks form a grid:

- an application can include several kernels, and each grid executes one kernel;
- the threads of the same block run on the same SM, where they can cooperate and share
  memory (the SM's shared memory);
- on the SM, a block is divided into **warps** of 32 threads, and the warp is the fundamental
  unit of dispatch: an SM issues each instruction for a whole warp;
- blocks of the same grid can coordinate only through global memory.

Scheduling has two levels to match. At the **chip level**, a global work distribution
engine assigns thread blocks to SMs. At the **SM level**, each warp scheduler sends warps of
32 threads to its execution units. Modern GPUs can also run several kernels of the same
application at once, so two warps from different blocks, or even different kernels, can be
issued and executed at the same time. Newer GPUs can do more than this, but the rest of the
course needs only these two levels.

A warp has 32 **lanes**, one for each of its threads. A block of 8 threads, like those in the
grid figure, still occupies a whole warp, so every instruction it issues keeps only 8 of the
32 lanes busy. Block sizes are usually multiples of 32 for this reason.

## Latency hiding: why a GPU needs so many threads

A load from global memory takes hundreds of cycles. A CPU core avoids most of that wait with
its caches and works around the rest with out-of-order execution. A GPU has small caches and
simple control, so a warp that loads from global memory simply waits. The SM does not wait
with it: it issues instructions from another warp that has its data. NVIDIA calls the model
**SIMT**, single instruction, multiple threads, rather than SIMD, because threads executing
the same instruction need not execute it at the same time; some wait for memory while others,
which already have their data, go ahead.

This is the hardware multithreading of note 2, with a switch that costs nothing, because every
warp resident on an SM keeps its own registers there; that is why note 3 found GPUs keeping the
state of more than a hundred suspended threads for each one executing. The figure runs one
warp scheduler that issues one instruction per cycle and moves to another warp only when the
current one stalls, as coarse-grained multithreading does, but without paying for the switch.

```artifact src=demos/warp-latency.jsx
```

The warp count from the figure generalizes. If a warp issues a load, waits $L$ cycles, and
then has $w$ instructions that use the value, each round of its program lasts $L + w$ cycles
and uses the issue slot $w + 1$ times, so it takes about

$$\frac{L + w}{w + 1}$$

warps to keep the slot busy. Two of the conditions for a GPU-friendly program come out of
this formula. More work per load (computation intensive) lowers the number of warps needed,
and a bigger problem supplies more warps to choose from. No warp finishes sooner, since each
one still waits out every load. What improves is throughput: at a 28-cycle load, the SM
finishes eight warps' work in 122 cycles, against 93 cycles for one warp alone.

## SIMT and branch divergence

Note 3 showed a SIMD weakness: every datapath executes the same instruction or sits idle.
Pacheco and Malensek's example has datapath `i` run

```c
if (x[i] >= 0)
   x[i] += 1;
else
   x[i] -= 2;
```

on a SIMD processor. Every datapath tests its `x[i]`; then the ones whose test passed add 1
while the others are idle; then the roles swap:

| Time | Datapaths with `x[i] >= 0` | Datapaths with `x[i] < 0` |
|---|---|---|
| 1 | test `x[i] >= 0` | test `x[i] >= 0` |
| 2 | `x[i] += 1` | idle |
| 3 | idle | `x[i] -= 2` |

In a GPU, the threads that share an instruction stream are the lanes of a warp. When the
threads of a warp disagree at a branch, a **divergent** branch, the warp runs both paths one
after the other, with the lanes that did not take the current path **masked off**: they do
nothing for that instruction. A warp whose threads all agree runs only its own path. The
figure uses warps of four lanes instead of 32, so the values stay readable.

```artifact src=demos/simt-branch.jsx
```

Separate warps have separate instruction streams, and so do separate SMs, which run
asynchronously. Pacheco and Malensek place all the threads with `x[i] >= 0` on one SM and all
those with `x[i] < 0` on another, and the branch takes two steps:

| Time | `x[i] >= 0`, on SM A | `x[i] < 0`, on SM B |
|---|---|---|
| 1 | test `x[i] >= 0` | test `x[i] >= 0` |
| 2 | `x[i] += 1` | `x[i] -= 2` |

Grouping the signs by warp, as the figure's second set of values does, gives the same two
steps inside one SM. The lanes of a warp work in SIMD, while warps and SMs each follow their
own instruction stream, which is why note 3 called a GPU neither purely SIMD nor purely MIMD.
Divergent branches are one source of the under-utilization in the list of problems, since the
SPs are there but the lanes on the other path are masked off. Arranging the data so that the
threads of one warp take the same path removes it.

## GPU memory hierarchy

The hierarchy has the same shape in every NVIDIA GPU since Fermi (2010):

| Level | Where | Shared by |
|---|---|---|
| registers | in each SM | one thread |
| shared memory | in each SM | the threads of one block |
| L1 cache | in each SM | everything running on that SM |
| L2 cache | on the chip | all SMs |
| global memory (DRAM) | on the card | all SMs, and the host through PCIe |

A thread reaches shared memory and the L1 cache directly. A load that misses in L1 goes to
L2, and one that misses there goes to DRAM. Shared memory is not a cache: it is small and
fast, the program decides what goes in it, and it is how the threads of a block cooperate.
The L1 and L2 caches are managed by the hardware, like a CPU's. Compared with the CPU of the
first figure, the GPU has fewer levels and much less cache per thread, which is why it depends
on many warps to hide the wait.

The host's memory is separate from all of these. In older systems, data had to be copied
between host memory and device memory by explicit calls in the program: input that the CPU
read from a file went over to the GPU, and results came back the same way. On GPUs of
**compute capability** 3.0 or later (NVIDIA's version number for a GPU's features), Pacheco
and Malensek note, a program no longer needs those copies to be correct, though writing them
can still make it faster.

## Before moving a program to the GPU

Three limits decide how much a GPU can help. Amdahl's law from
[note 6](note.html?course=CSCI-UA-480-parallel&note=06-performance-analysis) holds on a GPU
as anywhere: the part of the code that cannot be parallelized stays on the CPU and bounds the
speedup. Communication between CPU and GPU costs time for every byte that crosses PCIe or
NVLink, and only enough computation per byte pays for it. And a kernel that does little work
per load saturates the memory bandwidth, so its warps all wait on global memory however many
of them there are. Within those limits, the program should be split into many independent,
similar threads, enough of them to give every SM many warps, in blocks whose size is a
multiple of 32, with data arranged so that the threads of a warp take the same branches.
