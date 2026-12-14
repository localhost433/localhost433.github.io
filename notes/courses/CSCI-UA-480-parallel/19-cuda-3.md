---
title: "19 - CUDA III"
date: "2026-12-03"
---

## Three questions on blocks, warps and barriers

[Note 18](note.html?course=CSCI-UA-480-parallel&note=18-cuda-2) mapped a launch onto the
hardware: blocks onto SMs, threads onto warps of 32, and `__syncthreads()` as a barrier inside a
block. Three short questions check that picture before this note turns to memory.

### Which block size fills the SM?

An SM can hold up to 1,536 threads in up to 4 blocks. Which of 128, 256, 512 or 1,024 threads per
block puts the most threads on it?

<details><summary><b>Answer</b></summary>

512. The SM takes whole blocks while both limits hold, so it holds the smaller of 4 and
$\lfloor 1536 / T \rfloor$ blocks of $T$ threads:

| Threads per block | Blocks | Threads on the SM |
|---|---|---|
| 128 | 4 | 512 |
| 256 | 4 | 1,024 |
| 512 | 3 | 1,536 |
| 1,024 | 1 | 1,024 |

Small blocks run out of block slots first; 1,024-thread blocks leave 512 thread slots that no
second block can use.

</details>

### How many warps diverge at the end of a vector?

A vector of 2,000 elements is added with one thread per element in blocks of 512 threads, and the
kernel tests `if (i < n)` as `vecAddKernel` in
[note 17](note.html?course=CSCI-UA-480-parallel&note=17-cuda-1) does. What is the number of
threads in the grid, and the number of warps that diverge on that test?

<details><summary><b>Answer</b></summary>

The grid needs $\lceil 2000 / 512 \rceil = 4$ blocks, so it has 2,048 threads, 48 of them with no
element. Only one warp diverges: the one holding threads 1,984 to 2,015, where threads up to 1,999
pass the test and the other 16 fail it. The last warp, threads 2,016 to 2,047, fails the test in
every thread, so all its threads take the same path.

</details>

### Can a 32-thread block skip `__syncthreads()`?

A programmer reasons that a block of 32 threads is a single warp, a warp executes one instruction
for all its threads at a time, and so the threads are always in step: wherever the algorithm needs
a barrier, `__syncthreads()` can be left out. Is that a good idea?

<details><summary><b>Answer</b></summary>

No. The argument rests on facts that CUDA does not promise:

- The warp size is a property of the implementation. Every NVIDIA GPU so far has used 32, but a
  program that relies on it is relying on hardware, not on the programming model.
- Since Volta, each thread of a warp has its own program counter, and the threads of a warp are
  not guaranteed to run in lockstep, so one thread can be ahead of another in the same warp.
- `__syncthreads()` also orders memory. It guarantees that shared-memory writes made before the
  barrier are visible to every thread of the block after it. Without it, the compiler may keep a
  value in a register or reorder the accesses, and another thread reads a stale one.

Such code can work on one GPU and one compiler version and fail on the next. For threads of one
warp, CUDA 9 added `__syncwarp()`, a barrier for the threads of a warp named in a mask, cheaper
than `__syncthreads()` and with the same memory-ordering guarantee.

</details>

## Why can a G80 not reach its peak?

The G80, NVIDIA's first CUDA GPU, can read global memory at 86.4 GB/s. A single-precision float is
4 bytes, so global memory delivers at most $86.4 / 4 = 21.6$ billion floats per second. The chip's
theoretical peak is 367 GFLOPS. A kernel that performs one floating-point operation for every value
it loads from global memory can therefore run at 21.6 GFLOPS at best, under 6% of the peak; the
arithmetic units spend the rest of the time waiting for operands.

The measure behind this is the **compute to global memory access (CGMA) ratio**: the number of
floating-point calculations performed for each access to global memory, within a region of a CUDA
program. The inner loop of the matrix multiplication in notes 17 and 18,

```c
for (int k = 0; k < Width; ++k)
   Pvalue += Md[Row*Width+k] * Nd[k*Width+Col];
```

makes two global memory accesses per trip, one element of `Md` and one of `Nd`, and two
floating-point operations, a multiplication and an addition. Its CGMA is 1, and on the G80 it is
limited to 21.6 GFLOPS. Reaching the peak would take a CGMA of about $367 / 21.6 \approx 17$.

Making better use of the GPU's memory system, and living with its limits, comes down to raising
the CGMA.

## Where can a CUDA variable live?

A CUDA device has several kinds of memory, and each one trades speed against size and against who
can see it.

```artifact src=demos/cuda-memory-spaces.jsx static
```

- **Registers** are the fastest storage and use no off-chip bandwidth. A register belongs to one
  thread and lives as long as the thread.
- **Shared memory** is on the SM, extremely fast and highly parallel: Fermi's combined shared
  memory and L1 delivers over 1 TB/s in aggregate. It belongs to one block; the threads of the block
  share it, and threads of other blocks cannot see it.
- **Global memory** is usually DRAM. Its latency is high, 400 to 800 cycles, and its bandwidth is
  finite: 936.2 GB/s on a GeForce RTX 3090, for example. When many threads compete for it, the traffic
  congests, and only a few threads make progress.
- **Constant memory** is read-only for kernels. Its latency is short and its bandwidth high when
  all threads access the same location; it is small, about 64 KB.

### Declaring a variable in each memory

Where a variable lives is decided by how it is declared:

| Variable declaration | Memory | Scope | Lifetime |
|---|---|---|---|
| `int LocalVar;` | register | thread | thread |
| `int LocalArr[8];` | local | thread | thread |
| `__device__ __shared__ int SharedVar;` | shared | block | block |
| `__device__ int GlobalVar;` | global | grid | application |
| `__device__ __constant__ int ConstantVar;` | constant | grid | application |

**Scope** is the range of threads that can access a variable, and **lifetime** is the portion of
the program's execution during which the variable is available for use. The rules behind the
table:

- `__device__` is optional when used with `__shared__` or `__constant__`.
- Automatic variables, declared in a kernel without a qualifier, reside in registers. Automatic
  **arrays** reside in **local memory**, which does not physically exist: it is an abstraction of
  a thread's local scope, and the compiler puts it in global memory, with global memory's latency.
- A `__shared__` variable is declared in the kernel function body and is available only within
  the kernel. Each block gets its own copy.
- A `__device__` variable is declared outside of any function.
- A `__constant__` variable is declared outside of any function body too, and the constant
  variables of an application can total at most 64 KB.

> **Beyond the lecture.** The host sets a `__constant__` variable before a launch with
> `cudaMemcpyToSymbol`. A `__shared__` array whose size is only known at launch is declared
> `extern __shared__ float buf[];` and sized by a third launch parameter,
> `kernel<<<grid, block, bytes>>>`. Shared memory has grown since the G80's 16 KB per SM: an H100
> has up to 228 KB per SM, though a block gets more than 48 KB only if the program asks for it.

## Tiling the matrix multiplication

Global memory accesses are the bottleneck, and the lower the CGMA, the lower the performance. A
common strategy for reducing global memory traffic is **tiling**: partition the data into subsets
called tiles, each small enough to fit in shared memory, and let the threads of a block work from
the copy there.

### Which loads do threads of one block share?

Take note 18's tiled kernel with `Width` = 4 and `TILE_WIDTH` = 2, and the block computing the
top-left tile of `Pd`. Writing `Md[r][c]` for the element in row `r` and column `c`, its four
threads read, in order:

| | `Pd[0][0]` | `Pd[0][1]` | `Pd[1][0]` | `Pd[1][1]` |
|---|---|---|---|---|
| $k = 0$ | `Md[0][0]` `Nd[0][0]` | `Md[0][0]` `Nd[0][1]` | `Md[1][0]` `Nd[0][0]` | `Md[1][0]` `Nd[0][1]` |
| $k = 1$ | `Md[0][1]` `Nd[1][0]` | `Md[0][1]` `Nd[1][1]` | `Md[1][1]` `Nd[1][0]` | `Md[1][1]` `Nd[1][1]` |
| $k = 2$ | `Md[0][2]` `Nd[2][0]` | `Md[0][2]` `Nd[2][1]` | `Md[1][2]` `Nd[2][0]` | `Md[1][2]` `Nd[2][1]` |
| $k = 3$ | `Md[0][3]` `Nd[3][0]` | `Md[0][3]` `Nd[3][1]` | `Md[1][3]` `Nd[3][0]` | `Md[1][3]` `Nd[3][1]` |

Every element of `Md` in this table is read by two threads, the two computing the same row of
`Pd`, and every element of `Nd` by the two computing the same column. The untiled kernel fetches
each of them from global memory twice.

The idea is to make the threads that use common elements collaborate. Before computing, each
thread loads a different element into shared memory; the elements are then used by the thread
that loaded them and by the other threads that need them. The dot product is split into
**phases**. In phase $m$ the block loads one tile of `Md`, columns $m \cdot$ `TILE_WIDTH` onward
of its rows, and one tile of `Nd`, the matching rows of its columns, each thread copying one
element of each into the shared arrays `Mds` and `Nds`. The threads then compute the
`TILE_WIDTH` terms of their dot products that those tiles contain, all from shared memory. For a
matrix of dimension `Width`, the dot product takes `Width / TILE_WIDTH` phases.

```artifact src=demos/tiled-matmul-phases.jsx
```

### The tiled kernel

```c
__global__ void MatrixMulKernel(float* Md, float* Nd, float* Pd, int Width)
{
   __shared__ float Mds[TILE_WIDTH][TILE_WIDTH];
   __shared__ float Nds[TILE_WIDTH][TILE_WIDTH];

   int bx = blockIdx.x;  int by = blockIdx.y;
   int tx = threadIdx.x; int ty = threadIdx.y;

   // Identify the row and column of the Pd element to work on
   int Row = by * TILE_WIDTH + ty;
   int Col = bx * TILE_WIDTH + tx;

   float Pvalue = 0;
   // Loop over the Md and Nd tiles required to compute the Pd element
   for (int m = 0; m < Width/TILE_WIDTH; ++m) {
      // Collaborative loading of Md and Nd tiles into shared memory
      Mds[ty][tx] = Md[Row*Width + (m*TILE_WIDTH + tx)];
      Nds[ty][tx] = Nd[(m*TILE_WIDTH + ty)*Width + Col];
      __syncthreads();

      for (int k = 0; k < TILE_WIDTH; ++k)
         Pvalue += Mds[ty][k] * Nds[k][tx];
      __syncthreads();
   }
   Pd[Row*Width + Col] = Pvalue;
}
```

`Row` and `Col` are computed as in note 18. In phase `m`, thread `(tx, ty)` copies the element of
`Md` in its own row and in column `m*TILE_WIDTH + tx`, and the element of `Nd` in row
`m*TILE_WIDTH + ty` and its own column. The inner loop then reads `Mds[ty][k]`, an element another
thread of the same row loaded, and `Nds[k][tx]`, one another thread of the same column loaded.

### What do the two barriers guard?

The two `__syncthreads()` calls protect `Mds` and `Nds` in opposite directions. The first, after
the loads, makes sure the needed elements are loaded: no thread reads the tiles until every thread
has written its element. The second, after the inner loop, makes sure the calculations are
complete: no thread starts the next phase, and overwrites `Mds` and `Nds`, until every thread has
finished reading the current tiles. Without the first, a fast thread multiplies an element that is
still last phase's value; without the second, a fast thread replaces an element a slow one has not
read yet.

> **Beyond the lecture.** Like note 18's version, this kernel needs `Width` to be a multiple of
> `TILE_WIDTH`. The usual fix keeps the barriers where they are, so that every thread reaches
> them: a thread whose element of `Md` or `Nd` lies outside the matrix loads 0 into the shared
> array instead, and only threads with `Row < Width` and `Col < Width` store a result.

### How much traffic does tiling save?

Without tiling, each thread loads a row of `Md` and a column of `Nd`, $2 \cdot$ `Width` elements.
In the tiled kernel it loads two elements per phase in `Width / TILE_WIDTH` phases,
$2 \cdot$ `Width` $/$ `TILE_WIDTH` elements, and the multiplications are unchanged. Global memory
traffic drops by a factor of `TILE_WIDTH`, and the CGMA rises from 1 to `TILE_WIDTH`: each phase
does `TILE_WIDTH` multiply-adds, $2 \cdot$ `TILE_WIDTH` operations, for two loads. Blocks of
$N \times N$ threads therefore cut the traffic by up to a factor of $N$.

Back on the G80, 16 × 16 tiles cut global memory traffic by a factor of 16. Global memory can then
feed $(86.4 / 4) \times 16 = 345.6$ GFLOPS, very close to the 367 GFLOPS peak. The 16 × 16 tiles
cost little shared memory: two arrays of $16 \times 16$ floats are 2 KB per block.

### Does shared memory help matrix addition?

Consider $C = A + B$ with one thread per element. Thread $(i, j)$ reads $A_{ij}$ and $B_{ij}$,
adds them, and writes $C_{ij}$; no other thread needs either input. Tiling saves traffic only by
letting several threads use an element that was fetched once, so here there is nothing to share.
Copying tiles of $A$ and $B$ into shared memory would still cost one global load per element, plus
the copy and a barrier. Matrix addition stays at one addition per two loads, limited by
bandwidth whatever is done with shared memory.

## Memory as a limit on parallelism

Shared memory and registers are both inside the SM and both limited, so they limit how many
threads can execute at once on an SM. The more memory locations each thread requires, the fewer
the threads per SM. Since note 18, an SM takes a block only when all of its resources fit, so the
count drops by whole blocks.

### Registers

The G80 has 8K (8,192) registers per SM, 128K for the whole processor, and an SM can accommodate up
to 768 threads. To fill that capacity, each thread can use only $8192 / 768 \approx 10.7$, so 10,
registers.

```artifact src=demos/occupancy-g80.jsx math
```

Blocks of 256 threads at 10 registers per thread need 2,560 registers each, and three blocks fit,
768 threads. At 11 registers per thread a block needs 2,816, and three would need
8,448, more than the SM has. The SM drops a whole block, and the number of threads per SM goes from
768 to 512.

> **Beyond the lecture.** `nvcc -Xptxas -v` reports the registers each kernel uses. The count can
> be capped with `-maxrregcount` or with `__launch_bounds__` on a kernel; the compiler then
> keeps fewer values in registers and **spills** the rest to local memory, which trades the lost
> threads for global memory traffic. Real GPUs also allocate registers in fixed-size chunks per
> warp, so the counts above are the ideal case.

### Shared memory

The G80 has 16 KB of shared memory per SM, and an SM accommodates up to 8 blocks. To reach that
maximum, each block must use no more than $16 / 8 = 2$ KB. A block that uses 5 KB allows no more
than 3 blocks on each SM, since $3 \times 5 = 15$ KB fits and a fourth would need 20.

The 16 × 16 tiles of the matrix multiplication use exactly 2 KB per block, so on the G80 shared
memory is not what limits them: 256-thread blocks reach the 768-thread limit at 3 blocks.

## Before staging data in shared memory

Count the CGMA first: if it is low, the kernel is limited by global memory bandwidth however fast
the arithmetic units are. Shared memory raises it only when threads of a block reuse each other's
data, as rows and columns are reused in matrix multiplication, and doing so usually means
redesigning the algorithm into phases, with one barrier after the loads and one before the next
loads. Then check what the redesign costs per thread and per block in registers and shared memory
against the SM's limits, since a block that asks for slightly too much loses whole blocks of
threads.
