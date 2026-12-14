---
title: "17 - CUDA I"
date: "2026-11-24"
---

## How does a C program run code on the GPU?

[Note 16](note.html?course=CSCI-UA-480-parallel&note=16-gpus) described the hardware: a GPU
is a set of streaming multiprocessors (SMs), each with many simple cores (SPs), and it is
fast on work with lots of independent, similar computations. This note is about programming
it with **CUDA** (Compute Unified Device Architecture), NVIDIA's extension of C and C++ for
its GPUs. Wrappers make CUDA usable from other languages too, such as Python and Java.

In CUDA's vocabulary the CPU is the **host** and the GPU is the **device**. A CUDA program is
one C program containing code for both:

- the serial or modestly parallel parts are ordinary C, run by the host;
- the highly parallel parts are **kernels**, functions run on the device by many threads at
  once.

Execution alternates between the two. The host runs serial code, then **launches** a
kernel, and the device runs it with a whole array of threads; then the host continues, and
may launch another kernel later:

```c
/* serial code (host) */
KernelA<<< nBlk, nTid >>>(args);   /* parallel kernel (device) */
/* serial code (host) */
KernelB<<< nBlk, nTid >>>(args);   /* parallel kernel (device) */
```

The two numbers between `<<<` and `>>>` say how many threads run the kernel: `nBlk` blocks
of `nTid` threads each. Every thread runs the same kernel code on its own data, so the model
is **SPMD** (single program, multiple data), the style of the MPI programs of notes 7 to 10.
It rests on **data parallelism**: the same operation applied to many data items at once,
which is where a parallel program's scalability mostly comes from.

### Kernel, grid, block, thread

A launch organizes its threads in two levels, a grid of blocks and blocks of threads.

- A **kernel** is launched by the host and looks very much like a C function; it is
  executed on the device, and all its threads execute the same code.
- A **grid** is all the threads of one launch, arranged as a 1D, 2D or 3D array of blocks.
  `gridDim.x`, `gridDim.y` and `gridDim.z` are its size, counted in blocks.
- A **block** is a 1D, 2D or 3D array of threads, and each block is assigned to one SM.
  `blockDim.x`, `blockDim.y` and `blockDim.z` are its size, counted in threads, and
  `blockIdx.x`, `blockIdx.y` and `blockIdx.z` are the block's index within the grid.
- A **thread** knows its index within its block from `threadIdx.x`, `threadIdx.y` and
  `threadIdx.z`.

These four built-in variables, `gridDim`, `blockDim`, `blockIdx` and `threadIdx`, exist in
every kernel, and a thread uses its indices to decide what data to work on. Each launch
makes its own grid: a host that launches two kernels creates two grids, which may have
different shapes. A 2D grid of 2 × 2 blocks has blocks named (0, 0), (1, 0), (0, 1) and
(1, 1), x (the column) first, the reverse of the row-then-column labels in note 16's grid
figure; a block of 4 × 2 × 2 threads has threads (0, 0, 0) up to (3, 1, 1).

Blocks matter for more than numbering. Threads within a block can cooperate through the
SM's **shared memory**. Threads in different blocks cannot cooperate, except through the
device's **global memory**.

Before writing a kernel, the programmer decides:

1. which parts of the program run on the GPU;
2. how many threads to start in total;
3. how many blocks, which is the same as choosing how many threads per block;
4. the geometry of a block: 1D, 2D or 3D;
5. the geometry of the grid: 1D, 2D or 3D.

## What does the smallest CUDA program look like?

Pacheco and Malensek start with a program in which every GPU thread prints a greeting:

```c
#include <stdio.h>
#include <cuda.h>

__global__ void Hello(void) {
   printf("Hello from thread %d!\n", threadIdx.x);
}

int main(int argc, char* argv[]) {
   int thread_count = strtol(argv[1], NULL, 10);

   Hello <<<1, thread_count>>>();
   cudaDeviceSynchronize();
   return 0;
}
```

The qualifier `__global__` marks `Hello` as a kernel, and a kernel always has return type
`void`. `main` runs on the host, reads the number of threads from the command line and
launches `Hello` with one block of `thread_count` threads. Each thread prints its own
`threadIdx.x`, its index in the block, so `./cuda_hello 10` prints ten lines, from
`Hello from thread 0!` to `Hello from thread 9!`.

The call to `cudaDeviceSynchronize` matters because a kernel launch is **asynchronous**: the
host returns from the launch as soon as the device has been told to start, while the
threads may still be running. Without the call, `main` could return and end the program
before any thread had printed. `cudaDeviceSynchronize` makes the host wait until every
thread of the kernel has finished.

With `Hello <<<blk_ct, th_per_blk>>>()` the same program starts `blk_ct` blocks of
`th_per_blk` threads, and a thread can print `blockIdx.x` beside `threadIdx.x`. The values
in the angle brackets become `gridDim.x` and `blockDim.x`; the `y` and `z` fields are 1.

A CUDA source file has the suffix `.cu` and can mix host and device code freely. NVIDIA's
compiler builds it:

```
nvcc -o cuda_hello cuda_hello.cu
```

`nvcc` splits the file in two. The host code goes to the system's ordinary C++ compiler and
linker. The device code is compiled to **PTX**, an intermediate assembly language for NVIDIA
GPUs, which a just-in-time compiler in the device driver can turn into machine code for
whatever GPU the program runs on; `nvcc` usually also includes machine code for the GPUs it
was told to target. The result is one executable for a heterogeneous platform of CPUs and
GPUs.

## Vector addition on the GPU

The first real example adds two vectors, $C = A + B$, element by element. On the host it is
one loop:

```c
void vecAdd(float* A, float* B, float* C, int n) {
   for (int i = 0; i < n; i++)
      C[i] = A[i] + B[i];
}
```

This loop is GPU friendly: no iteration depends on another, so each of the $n$ additions
can be given to its own thread. The kernel is the loop body, with the loop index replaced
by a number each thread computes from its indices:

```c
__global__
void vecAddKernel(float* A_d, float* B_d, float* C_d, int n) {
   int i = threadIdx.x + blockDim.x * blockIdx.x;
   if (i < n) C_d[i] = A_d[i] + B_d[i];
}
```

The `_d` suffix is a naming habit for pointers to device memory. The host launches one
thread per element, in blocks of 256 threads:

```c
vecAddKernel<<<ceil(n/256), 256>>>(A_d, B_d, C_d, n);
```

### Which element does each thread add?

```c
i = blockIdx.x * blockDim.x + threadIdx.x;
```

Block `b` holds `blockDim.x` threads, and all blocks before it hold `b * blockDim.x`, so `i`
numbers the threads of the whole grid consecutively, block after block. With four blocks
of five threads:

| `blockIdx.x` | `threadIdx.x` = 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| 0 | 0 | 1 | 2 | 3 | 4 |
| 1 | 5 | 6 | 7 | 8 | 9 |
| 2 | 10 | 11 | 12 | 13 | 14 |
| 3 | 15 | 16 | 17 | 18 | 19 |

Each thread uses its `i` both to find its data (`A_d[i]`, `B_d[i]`, `C_d[i]`) and to make
control decisions (`if (i < n)`). The test is needed because a grid holds whole blocks, so
the number of threads is a multiple of the block size, and $n$ need not be. Take $n = 997$ in
blocks of 256: the block count rounded up is four, which makes 1024 threads, and the last 27
have `i` from 997 to 1023 and must not write, since `C_d` has only 997 elements.

```artifact src=demos/cuda-thread-index.jsx
```

> **Beyond the lecture.** With `n` an `int`, `ceil(n/256)` does not round up. `n/256` is
> integer division, which already drops the remainder, so `ceil` receives a whole number:
> for `n = 997` the launch gets 3 blocks, 768 threads, and elements 768 to 996 are never
> added. Rounding up needs `(n + 255) / 256` in integer arithmetic, or `ceil(n/256.0)`. The
> figure's `ceil(n / T)` button shows the missing elements.

### Host memory and device memory

The kernel reads `A_d` and `B_d`, but `A` and `B` were filled in by the host. In CUDA the host
and the device have **separate memory spaces**, so data has to be copied to the device
before the kernel runs and the result copied back after. Recent GPUs also offer unified
memory, in which one pointer is valid on both sides; and when the CPU and GPU sit on the
same chip they share one memory space, an arrangement called **fusion**. These notes use
explicit copies throughout.

On the device, a CUDA program sees three kinds of memory. **Global memory** is the GPU's
DRAM, at the bottom of the hierarchy in note 16: every thread can read and write it, it is
the main way data passes between host and device, and an access to it takes a long time.
A block's threads share their SM's **shared memory**, and each thread has its own
**registers**. The copies to and from the host all go through global memory.

Because the two memory spaces are separate, `vecAdd` on the host has three parts:

1. allocate device memory for `A`, `B` and `C`, and copy `A` and `B` to it;
2. launch the kernel, which does the actual additions;
3. copy `C` back from the device, and free the device memory.

Three functions do the work. `cudaMalloc` allocates an object in global memory and takes two
arguments, the **address of** a pointer, which it sets to the new object, and the size in
bytes. `cudaFree` takes the pointer and frees the object:

```c
int WIDTH = 64;
float* Md;
int size = WIDTH * WIDTH * sizeof(float);

cudaMalloc((void**)&Md, size);
...
cudaFree(Md);
```

`cudaMemcpy` transfers data and takes four arguments: the destination pointer, the source
pointer, the number of bytes, and the direction, one of `cudaMemcpyHostToHost`,
`cudaMemcpyHostToDevice`, `cudaMemcpyDeviceToHost` and `cudaMemcpyDeviceToDevice`:

```c
cudaMemcpy(Md, M, size, cudaMemcpyHostToDevice);
cudaMemcpy(M, Md, size, cudaMemcpyDeviceToHost);
```

`cudaMemcpy` cannot copy between two different GPUs of a multi-GPU system; `cudaMemcpyPeer`
does that. The complete host function:

```c
void vecAdd(float* A, float* B, float* C, int n) {
   int size = n * sizeof(float);
   float *A_d, *B_d, *C_d;

   /* 1. allocate A, B and C on the device; copy A and B there */
   cudaMalloc((void **) &A_d, size);
   cudaMemcpy(A_d, A, size, cudaMemcpyHostToDevice);
   cudaMalloc((void **) &B_d, size);
   cudaMemcpy(B_d, B, size, cudaMemcpyHostToDevice);
   cudaMalloc((void **) &C_d, size);

   /* 2. run ceil(n/256) blocks of 256 threads each */
   vecAddKernel<<<ceil(n/256), 256>>>(A_d, B_d, C_d, n);

   /* 3. copy C back to the host; free the device vectors */
   cudaMemcpy(C, C_d, size, cudaMemcpyDeviceToHost);
   cudaFree(A_d); cudaFree(B_d); cudaFree(C_d);
}
```

Every size is in **bytes**: `n * sizeof(float)`, not `n`. The declaration needs a `*` before
each name, since `float* A_d, B_d, C_d;` would make only `A_d` a pointer.

### Does the host wait for the kernel?

The launch returns at once, as in the hello program, but the `cudaMemcpy` after it waits: it
starts only after the kernel has finished and returns only when the copy is done. So
`vecAdd` needs no `cudaDeviceSynchronize`, and `C` holds the result when `vecAdd` returns.
A program that wants to overlap copies with computation uses the asynchronous transfer,
`cudaMemcpyAsync`, which returns at once.

## The course's `vector.cu`

The course's own example fills a device array with each element's index and copies it back:

```c
#include <stdio.h>
#include <stdlib.h>
#include <cuda.h>
#include <cuda_profiler_api.h>

#define SIZE 1000
#define BLKS 4
#define THREADSPBLKS 256

__global__
void vecinitKernel(int * device)
{
  int i = threadIdx.x + (blockDim.x * blockIdx.x);
  device[i] = i;
}

void main()
{
  int inhost[100];
  int j;
  int * device;

  for( j = 0; j < 100; j++)
    inhost[j] = 0;

  for( j = 0; j < 100; j++)
    printf("inhost[%d] = %d\n", j, inhost[j]);

  printf("---------\n");

  cudaMalloc(&device, 100*sizeof(int));

  // kernel invocation
  vecinitKernel<<<10,10>>>(device);

  //transfer C_d from device to host
  cudaMemcpy(inhost, device, 400, cudaMemcpyDeviceToHost);

  cudaFree(device);

  for( j = 0; j < 100; j++)
    printf("inhost[%d] = %d\n", j, inhost[j]);
}
```

The launch `<<<10,10>>>` starts exactly 100 threads for 100 ints, so the kernel needs no
bounds test. The copy's 400 is `100*sizeof(int)` written out for a 4-byte `int`. The program
prints 100 zeros, the dashed line, then `inhost[0] = 0` to `inhost[99] = 99`. `SIZE`, `BLKS`
and `THREADSPBLKS` are defined but never used. The figure steps through `main` and lets you
change the launch or the copy; the last button launches with `BLKS` and `THREADSPBLKS`.

```artifact src=demos/vector-cu-memory.jsx
```

The three changed runs are the three ways these sizes go wrong. Too few threads leave part
of the device array unwritten, and the copy brings back whatever bytes were there. Too few
bytes leave part of the host array as it was. Too many threads, with no bounds test, write
past the allocation, and since `vector.cu` checks no return value, nothing in the program
notices.

> **Beyond the lecture.** C++ requires `main` to return `int`, and the host part of a `.cu`
> file is compiled as C++, so `void main()` is an error for a standard C++ compiler. The
> portable form is `int main()` with a `return 0;`.

## Which functions run where?

Three qualifiers say where a function executes and where it may be called from:

| Function | Declared | Executed on the | Only callable from the |
|---|---|---|---|
| `DeviceFunc` | `__device__ float DeviceFunc()` | device | device |
| `KernelFunc` | `__global__ void KernelFunc()` | device | host |
| `HostFunc` | `__host__ float HostFunc()` | host | host |

`__device__` and `__host__` can be used together, which compiles the function for both
sides, and a function with no qualifier is a host function. Functions executed on the
device have two restrictions: no `static` variable declarations inside the function, and no
indirect function calls through pointers.

> **Beyond the lecture.** The function-pointer restriction dates from the first CUDA GPUs;
> devices of compute capability 2.0 and later support function pointers to `__device__`
> functions, and recursion, in device code.

## Matrix multiplication

Matrix multiplication is the *hello world* of parallel programming because it is data
parallel: many arithmetic operations on the same data structures can safely be done at the
same time. Take square matrices $M$, $N$ and $P = MN$ of size `Width` × `Width`:

$$P_{ij} = \sum_{k=0}^{\text{Width}-1} M_{ik} N_{kj},$$

the dot product of row $i$ of $M$ and column $j$ of $N$. Every element of $P$ can be computed
independently of the others.

C stores a 2D matrix in linear memory in **row-major** order: row 0 first, then row 1, and so
on. Laid out this way as a 1D array, $M$ has element $(i, k)$ at `M[i * Width + k]`. The
host version:

```c
void MatrixMulOnHost(float* M, float* N, float* P, int Width)
{
   for (int i = 0; i < Width; ++i)
      for (int j = 0; j < Width; ++j) {
         double sum = 0;
         for (int k = 0; k < Width; ++k) {
            double a = M[i * Width + k];
            double b = N[k * Width + j];
            sum += a * b;
         }
         P[i * Width + j] = sum;
      }
}
```

`main` allocates and reads `M` and `N`, calls `MatrixMultiplication(M, N, P, Width)` to
compute the product on the device, writes `P` and frees the matrices. `MatrixMultiplication`
has the same three parts as `vecAdd`:

```c
void MatrixMultiplication(float* M, float* N, float* P, int Width)
{
   int size = Width * Width * sizeof(float);
   float *Md, *Nd, *Pd;

   /* 1. transfer M and N to device memory; allocate P there */
   cudaMalloc((void**) &Md, size);
   cudaMemcpy(Md, M, size, cudaMemcpyHostToDevice);
   cudaMalloc((void**) &Nd, size);
   cudaMemcpy(Nd, N, size, cudaMemcpyHostToDevice);
   cudaMalloc((void**) &Pd, size);

   /* 2. kernel invocation, below */

   /* 3. transfer P from the device; free the device matrices */
   cudaMemcpy(P, Pd, size, cudaMemcpyDeviceToHost);
   cudaFree(Md); cudaFree(Nd); cudaFree(Pd);
}
```

### One thread per element of `Pd`

The kernel drops the two outer loops: each thread computes one element of `Pd`, and the
thread's 2D index in its block says which. `tx = threadIdx.x` is the column and
`ty = threadIdx.y` the row:

```c
__global__ void MatrixMulKernel(float* Md, float* Nd, float* Pd, int Width)
{
   int tx = threadIdx.x;
   int ty = threadIdx.y;

   float Pvalue = 0;   /* the element of Pd this thread computes */
   for (int k = 0; k < Width; ++k) {
      float Mdelement = Md[ty * Width + k];
      float Ndelement = Nd[k * Width + tx];
      Pvalue += Mdelement * Ndelement;
   }
   Pd[ty * Width + tx] = Pvalue;
}
```

The launch uses one 2D block of `Width` × `Width` threads. The configuration is given in
two variables of type `dim3`, which hold an x, a y and a z size; a size left out is 1:

```c
dim3 dimGrid(1, 1);
dim3 dimBlock(Width, Width);
MatrixMulKernel<<<dimGrid, dimBlock>>>(Md, Nd, Pd, Width);
```

`dimGrid` and `dimBlock` are ordinary host variables the programmer names and fills in;
inside the kernel the same numbers appear as the built-in `gridDim` and `blockDim`. The
figure follows one thread through its loop.

```artifact src=demos/matmul-one-block.jsx
```

With `Width` = 4, as in the figure, all sixteen threads run this loop at the same time, each
reading its own row of `Md` and its own column of `Nd`. Thread (2, 1) and thread (3, 1) read
the same row of `Md`, and thread (2, 1) and thread (2, 3) the same column of `Nd`; reads do
not conflict, and each thread writes only its own element of `Pd`, so the kernel needs no
synchronization.

### Numbering threads in a 2D block

When a kernel needs one number per thread in the whole grid, as `vecAddKernel` did, it can
be built from the indices for any shape of grid and block. A 1D grid of 1D blocks uses
`blockIdx.x * blockDim.x + threadIdx.x`. In a 1D grid of 2D blocks, each block holds
`blockDim.x * blockDim.y` threads, numbered row by row within the block:

```c
(blockIdx.x * blockDim.x * blockDim.y) + (threadIdx.y * blockDim.x) + threadIdx.x;
```

The same reasoning, all earlier blocks first, then the rows before this one, then the
position in the row, gives a unique number for 2D and 3D grids.

### What limits the launch?

A configuration has to respect four limits of the device: the maximum dimensions of a
block, the maximum number of threads per block, the maximum dimensions of a grid and the
maximum number of blocks per grid. The one-block kernel runs into the second of these as
soon as `Width` grows; [note 18](note.html?course=CSCI-UA-480-parallel&note=18-cuda-2)
shows how a program reads the limits and how the kernel is changed to use many blocks.

## Writing a first kernel

To turn a loop whose iterations are independent into a kernel, make the loop body a
`__global__` function, have each thread compute its element from `blockIdx`, `blockDim` and
`threadIdx`, test that element against the array length, and launch at least as many threads
as elements, rounding the block count up. Around the launch the host allocates device memory
with `cudaMalloc`, copies inputs in and results out with `cudaMemcpy`, counting in bytes,
and frees with `cudaFree`; the copy back also waits for the kernel. A 2D problem such as
matrix multiplication can use 2D blocks, with `threadIdx.x` and `threadIdx.y` as column and
row.
