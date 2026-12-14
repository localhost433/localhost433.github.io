---
title: "18 - CUDA II"
date: "2026-12-01"
---

## How do blocks and threads meet the hardware?

[Note 17](note.html?course=CSCI-UA-480-parallel&note=17-cuda-1) described a CUDA program
from the programmer's side: a **kernel** is launched as a **grid** of **blocks** of
**threads**. The hardware of [note 16](note.html?course=CSCI-UA-480-parallel&note=16-gpus)
has a different vocabulary: **SMs**, the **SPs** inside each SM, and **warps**. Connecting
the two explains both what a launch may ask for and why some kernels run slower than others.

The model comes with restrictions:

- all threads in a grid execute the same kernel code;
- a grid is a 1D, 2D or 3D array of blocks, and each block a 1D, 2D or 3D array of threads;
- once a kernel is launched, its dimensions cannot change;
- all blocks in a grid have the same dimensions;
- the number of threads in a block has an upper bound;
- once a block is assigned to an SM, it executes there in its entirety.

## What does a program know about its GPU?

The limits differ from one GPU to the next. NVIDIA exposes a device's hardware resources to
programs through its **compute capability**, a number of the form x.y. It started at 1.0;
the newest GPUs are at 12.x. Some rows of NVIDIA's table, for the full chips of five
generations (products built on a chip often enable fewer SMs):

| | Fermi GF100 | Kepler GK110 | Pascal GP100 | Volta GV100 | Ampere GA100 |
|---|---|---|---|---|---|
| Compute capability | 2.0 | 3.5 | 6.0 | 7.0 | 8.0 |
| SMs | 16 | 15 | 56 | 84 | 128 |
| FP32 cores per SM | 32 | 192 | 64 | 64 | 64 |
| Threads per warp | 32 | 32 | 32 | 32 | 32 |
| Max warps per SM | 48 | 64 | 64 | 64 | 64 |
| Max threads per SM | 1536 | 2048 | 2048 | 2048 | 2048 |
| Max blocks per SM | 8 | 16 | 32 | 32 | 32 |
| 32-bit registers per SM | 32,768 | 65,536 | 65,536 | 65,536 | 65,536 |
| Max threads per block | 1024 | 1024 | 1024 | 1024 | 1024 |

A program asks the runtime rather than a table. Two functions do it:

```c
cudaError_t cudaGetDeviceCount(int* count);
cudaError_t cudaGetDeviceProperties(struct cudaDeviceProp* prop, int device);
```

The first stores how many CUDA devices the machine has; the second fills a
`cudaDeviceProp` for device number `device` (0, 1, ...). The struct has many fields, among
them:

```c
struct cudaDeviceProp {
   char   name[256];
   size_t totalGlobalMem;      /* in bytes */
   size_t sharedMemPerBlock;   /* in bytes */
   int    regsPerBlock;
   int    warpSize;
   int    maxThreadsPerBlock;
   int    maxThreadsDim[3];
   int    maxGridSize[3];
   int    clockRate;           /* in kHz */
   size_t totalConstMem;
   int    major; int minor;
   int    multiProcessorCount;
   int    concurrentKernels;
   int    unifiedAddressing;
   int    memoryClockRate;
   int    memoryBusWidth;
   int    l2CacheSize;
   int    maxThreadsPerMultiProcessor;
   ...
};
```

### The course's `settings.cu`

`settings.cu` counts the devices and prints the properties of each:

```c
#include <cuda.h>
#include <stdlib.h>
#include <stdio.h>

int main()
{
  cudaError_t error;
  cudaDeviceProp dev;
  int dev_cnt = 0;

  // return device numbers with compute capability >= 1.0
  error = cudaGetDeviceCount (&dev_cnt);
  if(error != cudaSuccess)
  {
    printf("Error: %s\n", cudaGetErrorString(error));
    exit(-1);
  }
  printf("Number of devices: %d\n",dev_cnt);

  // Get properties of each device
  for(int i = 0; i < dev_cnt; i++)
  {
     error = cudaGetDeviceProperties(&dev, i);
     if(error != cudaSuccess)
     {
        printf("Error: %s\n", cudaGetErrorString(error));
        exit(-1);
     }
     printf("\nDevice %d:\n", i);
     printf("name: %s\n",dev.name);
     printf("Compute capability %d.%d\n",dev.major, dev.minor);
     printf("total global memory(KB): %ld\n", dev.totalGlobalMem/1024);
     printf("shared mem per block: %d\n",dev.sharedMemPerBlock);
     printf("regs per block: %d\n", dev.regsPerBlock);
     printf("warp size: %d\n", dev.warpSize);
     printf("max threads per block: %d\n",dev.maxThreadsPerBlock);
     printf("max thread dim x:%d y:%d z:%d\n", dev.maxThreadsDim[0], dev.maxThreadsDim[1], dev.maxThreadsDim[2]);
     printf("max grid size x:%d y:%d z:%d\n", dev.maxGridSize[0],dev.maxGridSize[1], dev.maxGridSize[2]);
     printf("clock rate(KHz): %d\n",dev.clockRate);
     printf("total constant memory (bytes): %ld\n",dev.totalConstMem);
     printf("multiprocessor count %d\n",dev.multiProcessorCount);
     printf("integrated: %d\n",dev.integrated);
     printf("async engine count: %d\n",dev.asyncEngineCount);
     printf("memory bus width: %d\n",dev.memoryBusWidth);
     printf("memory clock rate (KHz): %d\n",dev.memoryClockRate);
     printf("L2 cache size (bytes): %d\n", dev.l2CacheSize);
     printf("max threads per SM: %d\n", dev.maxThreadsPerMultiProcessor);
  }

  return 0;
}
```

Most CUDA runtime functions return a `cudaError_t`, which is `cudaSuccess` when the call
worked, and `cudaGetErrorString` turns any other value into a message. `settings.cu` checks
both calls this way; `vector.cu` in note 17 checks nothing.

The lines that matter for a launch are `max threads per block`, `max thread dim` (the
largest `blockDim` in x, y and z), `max grid size` (the largest `gridDim`), `warp size`,
`max threads per SM` and `multiprocessor count`, the number of SMs. Beside them it prints the
device's memory sizes, its clock rates, whether it is `integrated` (on the same chip as the
CPU, sharing its memory) and its `async engine count`, the number of copy engines that can
move data between host and device while a kernel runs.

> **Beyond the lecture.** `sharedMemPerBlock` is a `size_t`, so printing it with `%d` is a
> format mismatch; the conversion for `size_t` is `%zu`. The `%ld` used for the other two
> `size_t` fields happens to work on 64-bit Linux, where `size_t` is `unsigned long`.

## Why does the one-block kernel stop at 16 × 16?

Note 17's `MatrixMulKernel` computes all of `Pd` with **one** block of `Width` × `Width`
threads, so the matrix can be no larger than a block. A block may have at most 512 threads
on older GPUs and 1024 on newer ones. On a 512-thread GPU the largest power-of-two matrix is
therefore 16 × 16 (256 threads), since 32 × 32 needs 1024.

The fix is to break `Pd` into **tiles** of `TILE_WIDTH` × `TILE_WIDTH` elements and give each
tile its own block:

- each block calculates one tile;
- each thread still calculates one element;
- the block size equals the tile size.

For `Width` = 4 and `TILE_WIDTH` = 2 there are four blocks. Block (0, 0) computes the
top-left 2 × 2 tile of `Pd` (rows 0 and 1, columns 0 and 1), block (1, 0) the top-right
tile, block (0, 1) the bottom-left and block (1, 1) the bottom-right; recall from note 17
that the first index is x, the column.

```c
// set up the execution configuration
dim3 dimGrid(Width/TILE_WIDTH, Width/TILE_WIDTH);
dim3 dimBlock(TILE_WIDTH, TILE_WIDTH);

// launch the device computation threads
MatrixMulKernel<<<dimGrid, dimBlock>>>(Md, Nd, Pd, Width);
```

```c
__global__ void MatrixMulKernel(float* Md, float* Nd, float* Pd, int Width)
{
   // row index of the Pd element, and of Md
   int Row = blockIdx.y*TILE_WIDTH + threadIdx.y;
   // column index of Pd, and of Nd
   int Col = blockIdx.x*TILE_WIDTH + threadIdx.x;

   float Pvalue = 0;
   // each thread computes one element of the block sub-matrix
   for (int k = 0; k < Width; ++k)
      Pvalue += Md[Row*Width+k] * Nd[k*Width+Col];

   Pd[Row*Width+Col] = Pvalue;
}
```

`Row` and `Col` are the 2D form of `blockIdx.x * blockDim.x + threadIdx.x` from note 17: all
the tiles above this one, `blockIdx.y * TILE_WIDTH` rows, plus the thread's row in its own
tile. The loop is unchanged; only the thread's position in `Pd` is computed differently.

```artifact src=demos/tiled-matmul-map.jsx
```

Every tile has a thread (0, 0), a thread (1, 0) and so on; the block index is what tells them
apart. Setting `TILE_WIDTH` equal to `Width` leaves a single block and the kernel is note 17's
again. Both launches can be checked against the limits `settings.cu` prints:

```artifact src=demos/matmul-launch-limits.jsx
```

Tiles of 16 × 16 give every block 256 threads whatever `Width` is, and a larger matrix
only means a larger grid, which has far higher limits.

> **Beyond the lecture.** 512 threads allow up to 22 × 22 = 484, so the bound for a square
> block is 22, and 16 is the largest power of two. The tiled kernel has no bounds test, so
> `Width` must be a multiple of `TILE_WIDTH`; otherwise the last tiles are missing from the
> grid. A test on `Row` and `Col`, as in `vecAddKernel`, together with a block count rounded
> up, removes that restriction.

## Can threads wait for each other?

Threads of one block can. `__syncthreads()`, called inside a kernel, is a barrier for the
block: the thread that calls it is held at that point until every thread **in its block**
has reached it, and then all of them go on.

A call inside one branch of an `if` can hang the block: threads that take the other branch
never arrive, and the threads waiting for them may wait forever.

Threads in different blocks cannot synchronize, because the CUDA runtime may execute the
blocks of a grid in any order. A device with two SMs might run a grid of 8 blocks two at a
time, in four rounds; a device with four SMs might run the same grid in two rounds; and which
blocks go together is not fixed. Because no block may depend on another, the same code runs
on GPUs with very different numbers of SMs, and the bigger GPU simply finishes sooner. This
ability to run the same application code on hardware with different amounts of execution
resources is called **transparent scalability**. The grid figure in
[note 16](note.html?course=CSCI-UA-480-parallel&note=16-gpus) shows blocks waiting for a
free SM.

The only safe way to synchronize threads in different blocks is to end the kernel and launch
a new one for the work after the synchronization point.

> **Beyond the lecture.** NVIDIA's rule is that `__syncthreads()` is allowed in conditional
> code only if the condition evaluates the same way in every thread of the block; otherwise
> the program may hang or misbehave. Since CUDA 9, cooperative groups can synchronize a
> whole grid on supported GPUs, for a kernel launched with `cudaLaunchCooperativeKernel`
> and small enough that all its blocks are resident at once.

## How are blocks scheduled on SMs?

A block is assigned to an SM only when **all** the resources it needs can be assigned to it
beforehand: its registers, its shared memory, its slots for threads. The CUDA runtime keeps
a list of blocks still to run and assigns new blocks to SMs as earlier ones finish; if a
block's needs are large, it automatically puts fewer blocks on each SM, until the total fits.

A **resource**, in this sense, is something that is inside the SM and is determined before
the kernel launches. Examples:

- the number of threads the SM can track and schedule at once;
- registers;
- shared memory.

Suppose an SM can hold 8 blocks and 1024 threads. The runtime adds blocks while both limits
hold, so whichever limit is reached first decides how full the SM gets: 8 blocks of 128 threads use
every block slot and every thread slot, while 8 blocks of 32 threads stop at 256 threads and
leave three quarters of the thread slots empty. Which warp of the resident blocks runs at a
given moment is decided by the hardware: thread scheduling is an implementation concept,
outside the programmer's control.

### Which tile size suits the GT200?

The GT200 allows at most 512 threads per block, 1024 threads per SM and 8 blocks per SM, with
32 threads per warp. Is 8 × 8, 16 × 16 or 32 × 32 the best tile for matrix multiplication?

```artifact src=demos/block-config-sm.jsx
```

8 × 8 blocks have 64 threads, so the 8-block limit stops the SM at 512 threads, half its
capacity. 16 × 16 blocks have 256 threads, and 4 of them fill the 1024 thread slots with 4 of
the 8 block slots in use. 32 × 32 blocks have 1024 threads, over the GT200's limit of 512 per
block, so that launch does not run at all. The answer is 16 × 16 on the GT200; on the other
GPUs in the figure it moves with the limits, which is why a program should read them rather
than assume them.

## Warps

An SM splits each of its blocks into warps of 32 threads and issues each instruction for a
whole warp, as [note 16](note.html?course=CSCI-UA-480-parallel&note=16-gpus) described. CUDA
fixes which threads share a warp. Thread IDs within a warp are consecutive and
increasing: warp 0 holds threads 0 to 31, warp 1 threads 32 to 63, and so on. In a 2D or 3D
block, the thread ID that is split into warps is
`threadIdx.x + threadIdx.y * blockDim.x + threadIdx.z * blockDim.x * blockDim.y`, so x
varies fastest, as in note 17's numbering. A 16 × 16 block therefore has 8 warps, each
covering two rows of the tile, and a block whose size is not a multiple of 32 leaves part of
its last warp empty.

The partitioning is always the same, the same block always splitting into the same warps,
but nothing says which warp finishes first. The warp size is implementation specific; every
NVIDIA GPU so far has used 32, and `settings.cu` prints it as `warp size`.

### Branch divergence

A warp whose threads take different paths at a branch has a **divergent** branch: it runs
path A with the threads that took path B disabled, then path B with the others disabled, and
the threads come back together after the branch. The branch figure in note 16 steps two
warps through one such `if`. If the threads split evenly and the two paths take the same
time, each thread is idle for half of the branch: a 50% performance loss over that stretch of
code.

In a kernel, what matters is how a condition on the thread index lines up with warps. In a
block of 64 threads,

```c
if (threadIdx.x % 2 == 0) ... else ...
```

splits **both** warps in half, since every warp has even and odd threads, while

```c
if (threadIdx.x < 32) ... else ...
```

sends all of warp 0 one way and all of warp 1 the other, and no warp diverges. Branching is
allowed on a GPU; what costs time is threads of the **same** warp disagreeing. Since Volta
(compute capability 7.0), each thread has its own program counter, so the threads of a warp
can diverge and reconverge at a finer granularity than before; the divergent paths are still
executed one after the other, and the cost remains.

### Latency tolerance

When the next instruction of a warp needs the result of a long-latency operation, such as a
load from global memory, the warp is not selected for execution and the SM issues from
another warp whose operands are ready, which is the **latency hiding** of note 16; the
warp-scheduling figure there shows how many warps a load needs. The switch adds no idle time,
since every resident warp keeps its registers on the SM: **zero-overhead thread
scheduling**. Tolerating long latencies in this way is the main reason a GPU does not spend
as much chip area on cache memory and branch prediction as a CPU does.

How many warps are resident is decided by the launch: blocks per SM times warps per block.
With 8 × 8 tiles the GT200 holds 8 blocks of 2 warps, 16 of its 32 warp slots, so while one
warp waits on memory the scheduler has half as many others to switch to as with 16 × 16
tiles.

## Four myths about CUDA

- *GPUs are very wide SIMD machines, thousands of lanes wide.* A CUDA warp is only 32
  threads; the thousands of threads of a grid are many warps, scheduled independently.
- *Branching is not possible on GPUs.* It is; divergence within a warp is what costs.
- *GPUs are power-inefficient.* Their performance per watt is quite good.
- *CUDA is only for C or C++ programmers.* Third-party wrappers exist for Java, Python and
  other languages.

## Before choosing a launch configuration

Read the device's limits with `cudaGetDeviceProperties`, since they change between GPUs:
threads per block, blocks per SM, threads per SM and threads per warp. Make blocks a
multiple of the warp size and small enough that several fit on an SM, and use as many blocks
as the data needs, which is how the tiled kernel handles any `Width`. Keep the threads of a
warp on the same side of a branch where the algorithm allows it. Let threads of one block
cooperate through shared memory and `__syncthreads()`, called by every thread of the block;
threads of different blocks synchronize only at the end of a kernel.
