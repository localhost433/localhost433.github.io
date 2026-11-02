---
title: "12 - OpenMP II"
date: "2026-11-03"
---

*Reading: book §5.3-5.5 (scope of variables, the reduction clause, the `parallel for`
directive, data dependences, estimating $\pi$, the `default` clause). The posted code,
`omp_pi.c`, is the book's program for the $\pi$ example at the end.*

## Who can see a variable?

In serial C, the **scope** of a variable is the part of the program where it can be used:
a variable declared at the top of a function can be used only in that function, one
declared outside every function can be used by the whole file. OpenMP gives the word a
second meaning. In OpenMP, the scope of a variable is **the set of threads that can access
it in a parallel block**. There are two kinds:

- a variable that every thread in the team can access has **shared** scope;
- a variable that only one thread can access has **private** scope.

The default for a variable declared **before** a parallel block is shared. In the hello
program of [note 11](note.html?course=CSCI-UA-480-parallel&note=11-openmp-1),
`thread_count` is declared in `main` before the directive, so it is shared; `my_rank` is
declared inside `Hello`, which each thread runs on its own stack, so each thread has its own
private `my_rank`.

The trapezoid program of note 11 relied on both kinds. `a`, `b`, `n` and `global_result`
are declared in `main` before the directive, so every thread can read them, and every
thread adds into the one `global_result`. `h`, `local_a`, `my_result` and the rest are
declared inside `Trap`, so each thread has its own. *§5.3 adds* that the pointer
`global_result_p` is itself private (a parameter of `Trap`), but what it points to is the
shared `global_result`; if that were private, there would be nothing to protect with
`critical`, and no way for `main` to read the total afterwards.

## Can we get rid of the pointer?

The pointer version exists only so each thread can add into the total. A more natural
function returns its piece:

```c
double Local_trap(double a, double b, int n);
```

with the same body as `Trap` minus the critical section, returning `my_result`. A first
attempt at using it:

```c
global_result = 0.0;
#  pragma omp parallel num_threads(thread_count)
{
#  pragma omp critical
   global_result += Local_trap(a, b, n);
}
```

It gives the right answer, but the critical section now covers the whole call to
`Local_trap`, not just the addition. Only one thread at a time can be computing its
trapezoids, so the threads run one after another, and with the overhead of starting them
the program is slower than a single thread.

The fix is to compute into a private variable first, then enter the critical section
only for the addition:

```c
global_result = 0.0;
#  pragma omp parallel num_threads(thread_count)
{
   double my_result = 0.0;   /* private */
   my_result += Local_trap(a, b, n);
#  pragma omp critical
   global_result += my_result;
}
```

`my_result` is declared inside the block, so each thread has its own; the expensive calls
run at the same time, and only the cheap addition is serialized. Can we do better?

## The reduction clause

The pattern above, where every thread has a private partial result and they are combined
into one at the end, is a **reduction**: a computation that repeatedly applies the same
**reduction operator** to a sequence of operands to get a single result, stored in a
**reduction variable**. `MPI_Reduce` (note 8) is the message-passing version. In OpenMP it
is a clause on the directive:

```c
reduction(<operator>: <variable list>)
```

The operator can be `+`, `*`, `-`, `&`, `|`, `^`, `&&` or `||`, and one directive may carry
several reduction clauses. The trapezoid code becomes:

```c
global_result = 0.0;
#  pragma omp parallel num_threads(thread_count) \
      reduction(+: global_result)
global_result += Local_trap(a, b, n);
```

The backslash continues the directive on the next line, since a pragma is one line long.

*§5.4 explains* what the clause does, and it is exactly the hand-written version above.
`global_result` itself stays shared, but OpenMP creates a private copy of it for each
thread; inside the block every use of `global_result` refers to the thread's copy; and at
the end of the block the private copies are combined into the shared variable, safely. The
private copies start at the operator's **identity value**, not at the shared variable's
value. For `+`, `-`, `|`, `^` and `||` that is 0; for `*` and `&&` it is 1; for `&` it is
`~0`, the value with every bit set. So the 0.0 that `global_result` held before the block is kept and added to once; it is not
counted once per thread.

*§5.4 also handles* the odd one out. Subtraction is neither associative nor commutative:
the serial loop `result -= i` for $i = 1, \ldots, 4$ gives $-10$, but if thread 0
subtracts 1 and 2 (giving $-3$) and thread 1 subtracts 3 and 4 (giving $-7$), then
subtracting one partial result from the other gives $-3 - (-7) = 4$. The standard
avoids this by **adding** the partial results of a `-` reduction, which gives $-10$. And
with `float` or `double`, a reduction may give slightly different answers for different
thread counts, because floating-point addition is not associative: $(a+b)+c$ need not equal
$a+(b+c)$ exactly.

> **Beyond the lecture.** Since a `-` reduction is just a `+` reduction whose private
> copies happen to be subtracted from, OpenMP 5.2 deprecated the `-` operator in
> reduction clauses. Write `reduction(+: x)` and subtract inside the loop instead.

## `#pragma omp parallel for`

Writing the split by hand (`local_n`, `local_a`, `local_b`) was the bulk of `Trap`.
`parallel for` does it for us. Like `parallel`, it forks a team of threads to execute the
structured block that follows, but that block **must be a `for` loop**, and the system
parallelizes it by **dividing the loop's iterations among the threads**. The serial
trapezoid loop

```c
h = (b-a)/n;
approx = (f(a) + f(b))/2.0;
for (i = 1; i <= n-1; i++)
   approx += f(a + i*h);
approx = h*approx;
```

becomes, with one directive,

```c
h = (b-a)/n;
approx = (f(a) + f(b))/2.0;
#  pragma omp parallel for num_threads(thread_count) \
      reduction(+: approx)
for (i = 1; i <= n-1; i++)
   approx += f(a + i*h);
approx = h*approx;
```

This is the posted `omp_trap.c` (the book's `omp_trap3.c`), and unlike the version in note
11 it does not need $n$ to be divisible by the number of threads: the iterations are dealt
out by the run-time system, not by `n/thread_count` in our code.

Two scope questions decide whether it is correct. `approx` must be a reduction variable;
as an ordinary shared variable, `approx += ...` would be the unprotected update of note 11.
And the loop index `i` is declared before the loop, so by the general rule it would be
shared, and then every thread's `i++` would race on it. So OpenMP makes an exception:
**in a loop parallelized with `parallel for`, the loop index is private** by default.

*§5.5 notes* that how the iterations are divided is up to the system, but most systems use
roughly a block partition: with $m$ iterations, about the first $m$/`thread_count` go to
thread 0, the next block to thread 1, and so on. The Fibonacci example below depends on
exactly this split.

### The scope rules in one place

- Variables declared **before** a parallel block are **shared**.
- Variables declared **inside** a parallel block are **private**.
- The **loop index** of a `parallel for` is **private**.
- All of these can be overridden with the `default`, `shared` and `private` clauses,
  which come at the end of this note.

## Which loops can `parallel for` take?

Only loops whose number of iterations can be worked out **before the loop starts**, from
the `for` statement alone. OpenMP will not parallelize `while` or `do-while` loops. The
legal shapes, called canonical form, are:

```
for (index = start ;  index <  end ;  index++
                      index <= end    ++index
                      index >= end    index--
                      index >  end    --index
                                      index += incr
                                      index -= incr
                                      index = index + incr
                                      index = incr + index
                                      index = index - incr )
```

with these caveats:

- `index` must have integer or pointer type; it cannot be a `float`.
- `start`, `end` and `incr` must have compatible types (for a pointer `index`, `incr` is an
  integer).
- `start`, `end` and `incr` must not change while the loop runs.
- Inside the loop, `index` can be changed only by the increment expression in the `for`
  statement.

Together these let the run-time system count the iterations and hand them out before any
of them runs. *§5.5.1-5.5.2 give* the two common ways to break the rules. A `break`, or a
`return` from inside the loop, makes the count unknowable and also adds a second exit to
the structured block; gcc rejects a parallelized linear search that returns from the loop
with "invalid exit from OpenMP structured block". The one exception allowed is a call to
`exit`. Note 5's "artificial dependency" loop, which `break`s on a threshold, is of this
kind.

## Data dependences: when the compiler says nothing

Breaking the shape rules gets a compile error. The more dangerous problem compiles
cleanly. The serial loop fills an array with Fibonacci numbers:

```c
fibo[0] = fibo[1] = 1;
for (i = 2; i < n; i++)
   fibo[i] = fibo[i-1] + fibo[i-2];
```

Parallelized with two threads:

```c
fibo[0] = fibo[1] = 1;
#  pragma omp parallel for num_threads(2)
for (i = 2; i < n; i++)
   fibo[i] = fibo[i-1] + fibo[i-2];
```

With $n = 10$ this usually prints the correct `1 1 2 3 5 8 13 21 34 55`, but sometimes
`1 1 2 3 5 8 0 0 0 0`. *§5.5.2 explains* the second output. The eight iterations
$i = 2, \ldots, 9$ were split in blocks: one thread got `fibo[2]` to `fibo[5]`, the other
`fibo[6]` to `fibo[9]`. When the second thread started before the first had written
`fibo[4]` and `fibo[5]`, it read the zeros the array started with, computed
`fibo[6] = 0 + 0`, and every later entry it computed was built from zeros. The first
thread's four entries are right either way.

> **Beyond the lecture.** The loop was run 20,000 times with two threads on a laptop. 19,991
> runs printed the correct sequence and 9 printed exactly `1 1 2 3 5 8 0 0 0 0`. A bug that
> shows up once in two thousand runs is easy to miss in testing.

The figure asks about one schedule first, then lets you choose how far the first thread
has got when the second one runs.

```artifact src=demos/fibo-race.jsx
```

The lesson is in two parts:

1. OpenMP compilers **do not check** for dependences between iterations of a loop
   parallelized with `parallel for`. Finding them is the programmer's job.
2. A loop in which the results of one or more iterations depend on other iterations
   cannot, in general, be correctly parallelized by OpenMP. (*§5.5.2 adds:* not without
   heavier tools such as OpenMP tasks.)

The dependence of `fibo[6]` on `fibo[5]` is a **data dependence**, and since the value is
computed in one iteration and used in a later one it is a **loop-carried dependence**.

### Do we have to worry about this one?

```c
#pragma omp parallel for num_threads(2)
for (i = 0; i < n; i++) {
   x[i] = a + i*h;
   y[i] = exp(x[i]);
}
```

<details><summary><b>Answer</b></summary>

No. There is a dependence, since the second line reads the `x[i]` that the first line
wrote, but it is inside one iteration. Iteration `i` is run start to finish by one thread,
so `x[i]` is always written before the same thread reads it. Only **loop-carried**
dependences matter for `parallel for`. *§5.5.3 gives* the test: look only at variables that
the loop body **writes**, and ask whether one is read or written in one iteration and
written in another. Here iteration `i` touches only `x[i]` and `y[i]`, so no element is
shared between iterations.

</details>

## Estimating $\pi$: three tries

The series

$$\pi = 4\left[1 - \frac{1}{3} + \frac{1}{5} - \frac{1}{7} + \cdots\right] = 4\sum_{k=0}^{\infty} \frac{(-1)^k}{2k+1}$$

gives a serial loop that keeps the sign in a variable and flips it each time:

```c
double factor = 1.0;
double sum = 0.0;
for (k = 0; k < n; k++) {
   sum += factor/(2*k+1);
   factor = -factor;
}
pi_approx = 4.0*sum;
```

### Solution 1: is a reduction enough?

```c
double factor = 1.0;
double sum = 0.0;
#  pragma omp parallel for num_threads(thread_count) \
      reduction(+: sum)
for (k = 0; k < n; k++) {
   sum += factor/(2*k+1);
   factor = -factor;
}
pi_approx = 4.0*sum;
```

`sum` is now safe, but `factor` is not. Iteration $k$ sets the `factor` that iteration
$k+1$ uses: a loop-carried dependence, the same shape as Fibonacci. If iterations $k$ and
$k+1$ go to different threads, nothing guarantees iteration $k+1$ sees the right sign.

### Solution 2: compute the sign from $k$

The value of `factor` in iteration $k$ should be $(-1)^k$, which is $+1$ for even $k$ and
$-1$ for odd $k$. Computing it from $k$ removes the dependence:

```c
double sum = 0.0;
#  pragma omp parallel for num_threads(thread_count) \
      reduction(+: sum)
for (k = 0; k < n; k++) {
   if (k % 2 == 0)
      factor = 1.0;
   else
      factor = -1.0;
   sum += factor/(2*k+1);
}
```

It is still wrong. Decide why before opening the answer.

<details><summary><b>Answer</b></summary>

`factor` is declared before the loop, so it is **shared**. Thread 0 can set it to 1.0, and
before thread 0 uses it in `sum += ...`, thread 1 can set it to $-1.0$. Each iteration is
now independent of the others in what it *should* compute, but they all store their sign
in one shared place. The book reports that with two threads and $n = 1000$ this version is
consistently wrong, giving 2.97063289263385 on one run and 3.22392164798593 on another,
while one thread gives 3.14059265383979.

</details>

### Solution 3: make `factor` private

```c
double sum = 0.0;
#  pragma omp parallel for num_threads(thread_count) \
      reduction(+: sum) private(factor)
for (k = 0; k < n; k++) {
   if (k % 2 == 0)
      factor = 1.0;
   else
      factor = -1.0;
   sum += factor/(2*k+1);
}
```

The **`private` clause** gives each thread its own copy of every variable listed, so one
thread's assignments to `factor` cannot affect another's. This is the posted `omp_pi.c`,
which writes the same choice as `factor = (i % 2 == 0) ? 1.0 : -1.0;`.

*§5.5.4 warns* about what a private copy holds. Its value is **unspecified** at the start of
the block (it is not a copy of the variable outside) and the outside variable's value is
unspecified after the block. Here that is harmless, because every iteration assigns
`factor` before reading it.

> **Beyond the lecture.** Solutions 1 and 2 can look correct. Compiled with `-O2` and run
> with 4 threads and $n = 10^8$, both printed 3.14159264358982, the same digits as
> solution 3. The optimizer kept `factor` in a register, so each thread effectively had a
> private copy that started at 1.0, and since each thread's block of $2.5 \times 10^7$
> iterations began at an even $k$, the signs happened to be right. Compiled with `-O0`, the
> same code gave errors near $10^{-3}$ (3.14271 for solution 1; 3.14102, 3.13944 and
> 3.14064 on three runs of solution 2) against $10^{-8}$ for solution 3. A race is a
> property of the code, not of a test run, and a clean result on one compiler setting
> proves nothing.

## The `default` clause

The three tries show how easy it is to get scope wrong by leaving it to the defaults. The
clause

```c
default(none)
```

makes the compiler **require** an explicit scope for every variable the block uses that was
declared outside the block. The $\pi$ loop with every scope stated:

```c
double sum = 0.0;
#  pragma omp parallel for num_threads(thread_count) \
      default(none) reduction(+: sum) private(k, factor) \
      shared(n)
for (k = 0; k < n; k++) {
   if (k % 2 == 0)
      factor = 1.0;
   else
      factor = -1.0;
   sum += factor/(2*k+1);
}
```

*§5.5.5 walks through* the four variables. `sum` is a reduction variable, which has
features of both shared and private scope. `factor` and the loop index `k` are private.
`n` is only read, so it is safe to share; a shared variable has the same value inside the
block as before it, and keeps its last value from the block afterwards. Variables declared
inside the block need no clause, since they are always private. Had `factor` been
forgotten, the compiler would have reported it instead of the program quietly racing.

## Conclusions

To make the best use of OpenMP, write programs around `for` loops: that is where
`parallel for` gives speedup for one line of code. And scope is the error-prone part, so
be careful. The lecture recommends stating the scope of every variable in each `parallel`
or `parallel for` block explicitly, which is what `default(none)` enforces.

> **About this note.** Lecture outline: scope in OpenMP (shared and private), the
> trapezoid program revisited (a critical section around the whole call, then around the
> addition only), reduction operators and the `reduction` clause, `parallel for` and the
> private loop index, the scope rules, legal forms of a parallelizable loop and their
> caveats, data dependences (Fibonacci), a question on a loop with a dependence inside one
> iteration, three tries at estimating $\pi$, the `default` clause, and conclusions. Reading:
> book §5.3-5.5. The identity-value table, the subtraction and floating-point remarks, the
> linear-search compile error, the unspecified value of private copies and the walk through
> `default(none)` are from the reading and labelled where they appear. Beyond the lecture:
> the deprecation of the `-` reduction, the Fibonacci failure rate and the `-O2` versus
> `-O0` runs of the $\pi$ code, all measured on a laptop with clang and LLVM's OpenMP
> runtime. The lecture is on 3 November and this note was written ahead from its posted
> materials, so check it against what is said in class. Next up: lecture 19 (no note yet).
