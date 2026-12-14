---
title: "14 - OpenMP IV"
date: "2026-11-12"
---

## What if the work is not a loop?

Notes [11](note.html?course=CSCI-UA-480-parallel&note=11-openmp-1) and
[12](note.html?course=CSCI-UA-480-parallel&note=12-openmp-2) built everything around `for`
loops whose iteration count is known before they start. Plenty of shared-memory programs
have no such loop. A common shape is **producers and consumers**: some threads produce
requests for data (say, current stock prices) and other threads consume them by finding or
computing the data asked for.

The data structure that connects them is a **queue**, a list with two operations:

- **enqueue** adds an element at the **tail** (the rear) of the queue;
- **dequeue** removes the element at the **head** (the front).

Producers enqueue requests, consumers dequeue them, and requests are served in the order
they arrived, like a line of customers at a checkout.

## Message passing through shared queues

The main example is message passing on a shared-memory system: the MPI style of
notes 7 to 10, built out of OpenMP. The threads each have their own message queue, and all
the queues are shared. To "send a message" to thread X, thread Y enqueues it in X's queue; X
receives by dequeuing the message at the head of its own queue.

In the full program each thread sends `send_max` messages, each a random integer to a
random destination (possibly itself), and after every send it checks its own queue for one
message. Once it has finished sending, it keeps receiving until every thread is done.
Every thread executes:

```c
for (sent_msgs = 0; sent_msgs < send_max; sent_msgs++) {
   Send_msg();
   Try_receive();
}

while (!Done())
   Try_receive();
```

### Sending a message

```c
mesg = random();
dest = random() % thread_count;
#  pragma omp critical
Enqueue(queue, dest, my_rank, mesg);
```

Enqueuing is a critical section. If the queue is a singly linked list with a pointer to
its tail, an enqueue reads the tail pointer, links the new node after it and moves the
pointer. Two threads enqueuing into the same queue at once can both link their node after
the same old tail, and one of the two messages is lost: the update race of
[note 4](note.html?course=CSCI-UA-480-parallel&note=04-software-basics), on a pointer
instead of a number.

### When does receiving need protection?

Only the owner of a queue dequeues from it, so receiving is different. A dequeue works at
the head and an enqueue at the tail; as long as the queue holds **at least two** messages,
those are different nodes and the two operations cannot interfere. The owner can then
dequeue without any critical section.

The owner then needs the size of the queue, and a shared size variable would itself be
updated by senders and by the owner. Pacheco and Malensek solve this with two counters,
`enqueued` (updated by senders) and `dequeued` (updated only by the owner):

```c
queue_size = enqueued - dequeued;
```

The owner may read `enqueued` while a sender is incrementing it and get the old value, so
it can compute 0 when the size is really 1, or 1 when it is really 2, and neither error
does harm: in the first case the thread tries again later, and in the second it enters a
critical section it did not need. `Try_receive` becomes:

```c
queue_size = enqueued - dequeued;
if (queue_size == 0) return;
else if (queue_size == 1)
#  pragma omp critical
   Dequeue(queue, &src, &mesg);
else
   Dequeue(queue, &src, &mesg);
Print_message(src, mesg);
```

A single message is the dangerous case. In a one-node list the head **is** the tail,
and dequeuing it must set the tail pointer to NULL as well as the head pointer, so
the dequeue writes the very pointer a concurrent enqueue is reading. The figure runs one
enqueue by thread Y against one dequeue by X on this linked list, one C statement
at a time.

```artifact src=demos/msg-queue-race.jsx
```

The lost-message orders all have the same shape. X tests `front_p == tail_p` while both
point at `m1`, and before X sets them to NULL, Y has already read the old tail pointer and
linked `m2` after `m1`. X then clears both pointers and frees `m1`, taking `m2` with it,
although the counters still say a message is waiting. The crashing orders run the other
way: Y decides the queue is not empty, X empties it, and Y follows a NULL `tail_p`. Given
two messages, X touches only `front_p` and the first node and Y touches only `tail_p` and
the last node, so every order is correct without protection.

### When is a thread done?

The obvious `Done` returns true when the thread's queue is empty:

```c
queue_size = enqueued - dequeued;
if (queue_size == 0)
   return TRUE;
else
   return FALSE;
```

This can lose messages. Thread u computes `queue_size = 0` and quits, and a moment later
thread v, still in its sending loop, enqueues a message for u that nobody will ever
receive. A thread that has finished its `for` loop sends nothing more. The fix is a shared counter `done_sending`, which each thread increments after
completing its `for` loop; `Done` becomes:

```c
queue_size = enqueued - dequeued;
if (queue_size == 0 && done_sending == thread_count)
   return TRUE;
else
   return FALSE;
```

### Startup: why an explicit barrier?

As the program begins, a single thread, the master, reads the command line and allocates
an array of message queues, one per thread. The array must
be shared, since any thread may enqueue into any queue. A queue needs at least a list of
messages, a pointer to the tail, a pointer to the head, a count of messages enqueued and a
count dequeued, so it is a struct, and the array holds pointers to these structs. Once the
parallel block starts, every thread allocates its own queue.

Some threads finish allocating before others. A fast thread that starts sending at once
may enqueue into a queue that does not exist yet and crash the program. An implicit
barrier cannot help here, because the threads are in the middle of a parallel block, so the
program needs an **explicit barrier**:

```c
#  pragma omp barrier
```

A thread that reaches the barrier blocks until every thread in the team has reached it;
then all of them continue.

## The `atomic` directive

Incrementing `done_sending` is a critical section, and `critical` would protect it. OpenMP
has a cheaper directive for this case:

```c
#  pragma omp atomic
```

It is usually faster than `critical`, but it can protect only a critical section that
is a **single C assignment statement** of one of these forms:

```c
x <op>= <expression>;
x++;
++x;
x--;
--x;
```

where `<op>` is one of `+`, `*`, `-`, `/`, `&`, `^`, `|`, `<<` or `>>`, and
**`<expression>` must not reference `x`**. The speed comes from hardware: many processors
have a load-modify-store instruction, and a critical section that is only a
load-modify-store can be protected with it instead of the general machinery behind
`critical`.

There is a limit to the protection: only the load and the store of `x` are atomic.
In

```c
#  pragma omp atomic
x += y++;
```

no other thread can start updating `x` until this thread's update is finished, but the
update of `y` is unprotected.

### Which of these can `atomic` protect?

```c
done_sending++;            /* (a) */
x += f(y);                 /* (b) */
x = g(x);                  /* (c) */
x += x*y;                  /* (d) */
```

<details><summary><b>Answer</b></summary>

(a) and (b) have allowed forms; for (b) only the update of `x` is protected, and `f(y)`
is computed outside it. (c) is not of any of the forms, so it needs `critical`. (d) has
the right shape, but its expression references `x`, which the rule forbids.

</details>

> **Beyond the lecture.** clang accepts (d) under `#pragma omp atomic`, and `x *= x`
> too, without a warning, but rejects (c) with an error listing the allowed forms. The
> "must not reference `x`" rule, like the loop dependences of note 12, is therefore the
> programmer's to keep. Since OpenMP 3.1 the forms also include `x = x <op> <expression>`
> and `x = <expression> <op> x`, and clauses `read`, `write`, `update` and `capture` cover
> plain reads, plain writes and read-then-update; a bare `atomic` means `atomic update`.

## Can critical sections run at the same time?

The message-passing program now has three protected blocks: `done_sending++` under
`atomic`, and `Enqueue` and `Dequeue` under `critical`. The program needs much less
exclusion than that. Thread 0 enqueuing into thread 1's queue at the same time as thread 1
enqueues into thread 2's queue is perfectly safe. But OpenMP treats **all unnamed
`critical` blocks as one composite critical section**, so only one thread at a time can
send or receive anything, whichever queue it uses.

A `critical` directive can take a name:

```c
#  pragma omp critical(name)
```

Two blocks protected by critical directives with **different names** can then run at the
same time. Names do not solve this problem either. Names are fixed when the program is
compiled, and the program wants one critical section per queue, a number known only when
it runs (`thread_count` comes from the command line).

## Locks

A **lock** is a data structure plus functions that let the programmer enforce mutual
exclusion explicitly. In outline:

```c
/* Executed by one thread */
Initialize the lock data structure;
. . .
/* Executed by multiple threads */
Attempt to lock or set the lock data structure;
Critical section;
Release (unset) the lock data structure;
. . .
/* Executed by one thread */
Destroy the lock data structure;
```

The lock is shared. A thread that tries to set it while another thread owns it blocks
until it is unset; when several threads are blocked on the same lock and it is released,
one of them acquires it and the rest stay blocked. OpenMP's simple lock has type
`omp_lock_t`, and its four functions are declared in `omp.h`:

```c
void omp_init_lock(omp_lock_t*    lock_p);
void omp_set_lock(omp_lock_t*     lock_p);
void omp_unset_lock(omp_lock_t*   lock_p);
void omp_destroy_lock(omp_lock_t* lock_p);
```

`omp_init_lock` makes the lock unlocked, `omp_set_lock` acquires it (blocking if
necessary), `omp_unset_lock` releases it, and `omp_destroy_lock` makes it uninitialized
again. OpenMP also has **nested locks**, which the owning thread may set
several times before unsetting; a simple lock can be set only once before it is unset.

### A lock for each queue

What the program needs is mutual exclusion on each **queue**, not on a block of code, and
a lock is data, so it can live in the queue. If the queue struct has an `omp_lock_t`
member,

```c
#  pragma omp critical
/* q_p = msg_queues[dest] */
Enqueue(q_p, my_rank, mesg);
```

becomes

```c
/* q_p = msg_queues[dest] */
omp_set_lock(&q_p->lock);
Enqueue(q_p, my_rank, mesg);
omp_unset_lock(&q_p->lock);
```

and the size-1 dequeue in `Try_receive` changes the same way:

```c
/* q_p = msg_queues[my_rank] */
omp_set_lock(&q_p->lock);
Dequeue(q_p, &src, &mesg);
omp_unset_lock(&q_p->lock);
```

A thread sending or receiving can now be blocked only by a thread using the same queue.
Before, only one thread in the whole program could send at a time. In the figure above,
"lock per queue" is this version: Y always takes the lock, and X takes it only when it
computed `queue_size == 1`.

The lock calls could also go inside `Enqueue` and `Dequeue`, but then the size check would
have to move into `Dequeue` too, or every receive would lock the queue. The lock is
initialized by the function that creates an empty queue, and the owning thread destroys it
before freeing its queue.

### Critical, atomic or lock?

Of the three, `atomic` has the potential to be the fastest, so a critical
section of the right form should use it. The specification, though, allows an
implementation to make all `atomic` directives in a program exclude one another, as unnamed
`critical` blocks do: one thread's `x++` may hold up another's `y++` even when `x` and `y`
are unrelated, although some implementations treat them separately. Statements that update
the **same** variable are always treated as one critical section. Between `critical` and
locks Pacheco and Malensek found little difference in speed, and `critical` is easier to
use, so they reserve locks for mutual exclusion on a data structure rather than a block of
code.

### Three ways mutual exclusion goes wrong

1. **Mixing kinds on one variable.** `#pragma omp atomic` on `x += f(y)` and
   `#pragma omp critical` on `x = g(x)` do not exclude each other, so the two updates of
   `x` can still race. Protect both the same way.
2. **Expecting fairness.** Nothing guarantees a waiting thread ever gets in; in an
   endless loop that repeatedly enters a critical section, one thread can be locked out
   forever.
3. **Nesting.** A function called inside a `critical` block that itself has an unnamed
   `critical` block deadlocks, because both are the same critical section. Different names
   fix that case, but two named sections entered in opposite orders by two threads
   deadlock again: each holds one and waits for the other. Named sections must always be
   entered in the same order.

## Dividing work among threads

Until now, work has been divided in one way: `parallel for` splits a loop's **iterations**
among the team (note 12). OpenMP has two more ways to hand out work inside a parallel
region. `sections` gives **different blocks of code** to different threads, and `single`
gives a block to **one thread**.

```c
#  pragma omp parallel
#  pragma omp sections
   {
#     pragma omp section
      structured_block
#     pragma omp section
      structured_block
   }
```

A `section` is a structured block run once, by one thread of the team. Given four
sections,

```c
#  pragma omp parallel
   {
#     pragma omp sections
      {
#        pragma omp section
         { a = ...; b = ...; }
#        pragma omp section
         { c = ...; d = ...; }
#        pragma omp section
         { e = ...; f = ...; }
#        pragma omp section
         { g = ...; h = ...; }
      }  /* end of sections */
   }  /* end of parallel */
```

and four threads, the four pairs of variables can be computed at the same time, typically one
pair per thread; which thread runs which section is up to the implementation. The sections
must be independent, since nothing says which runs first.

> **Beyond the lecture.** Like `for`, `sections` ends with an implicit barrier unless it
> carries a `nowait` clause. If there are fewer threads than sections, some threads run
> several; if there are more, the extra threads have nothing to do. The number of sections
> is fixed in the source code, which is the limitation tasks remove.

## Tasks

`parallel for` needs a loop whose iteration count is known before it starts, and
`sections` needs the pieces of work written out one by one. Neither fits a `while` loop
over a linked list, a recursive algorithm, or a server handling requests as they arrive.
**Tasks**, added in OpenMP 3.0, are the answer.

A **task** is an independent unit of work. One thread creates tasks, which go into a pool,
and the threads of the team take tasks from the pool and execute them. Traversing a linked
list:

```c
#  pragma omp parallel
   {
#     pragma omp single
      {
         node *p = head_of_list;
         while (p) {
#           pragma omp task firstprivate(p)
            process(p);
            p = p->next;
         }
      }  /* implicit barrier: threads execute tasks here */
   }  /* implicit barrier */
```

The figure walks a four-node list this way on two threads, as written, without `single`, and with `shared(p)` in place of `firstprivate(p)`.

```artifact src=demos/list-task-pool.jsx
```

`parallel` creates the team; `single` lets one thread walk the list, so each node becomes
one task (without `single`, every thread would walk the list and create a task per
node, processing each node `thread_count` times). The `task` directive packages one call
`process(p)` with the current value of `p`, once per node. The other threads reach the
implicit barrier at the end of `single` at once, and while they wait there they execute
tasks from the pool. No thread leaves that barrier until every task created before it has
finished.

> **Beyond the lecture.** Writing `private(p)` on the task would be a bug. A
> `private` copy is uninitialized (note 12), so each task would call `process` on a garbage
> pointer. The task needs the value `p` had when the task was created, which is
> `firstprivate(p)`. It is also the default here: a variable that is private where the
> task is created (as `p` is, declared inside `single`) is firstprivate in the task.

### Waiting for tasks: `barrier` and `taskwait`

Two directives wait for tasks:

```c
#  pragma omp barrier
#  pragma omp taskwait
```

At a `barrier` (explicit, or the implicit one at the end of `single` or `parallel`), every
task the team has created must be finished before any thread continues. `taskwait`
waits only for the **child tasks** of the current task, the ones it created itself, and
then the current task continues.

Here is `taskwait` in a recursive Fibonacci where each call creates a task for each
recursive call:

```c
int fib(int n) {
   int i = 0;
   int j = 0;
   if (n <= 1) {
      fibs[n] = n;
      return n;
   }
#  pragma omp task shared(i)
   i = fib(n - 1);
#  pragma omp task shared(j)
   j = fib(n - 2);
#  pragma omp taskwait
   fibs[n] = i + j;
   return fibs[n];
}
```

The figure runs `fib(4)` on two threads, one statement per thread at a time, as written and with the `shared` clauses or the `taskwait` removed.

```artifact src=demos/fib-task-tree.jsx
```

Without `shared(i)` and `shared(j)`, each task would assign its result to its own copy of
`i` or `j`, and `fibs[n]` would be computed from the zeros. Without `taskwait`, the parent
could add `i + j` before its two children had finished. The program can even be slower
than the serial one, because each task costs time to create. A remedy is to create tasks
only when `n` is large, with an `if(n > 20)` clause, and to have the parent make one of
the two calls itself.

## Can a program print either "A race car" or "A car race"?

The example is Ruud van der Pas's, from his OpenMP tutorial at SC'13, with code rewritten
for this note. Built up one step at a time, each step shows one rule about who runs
what. The first version is serial:

```c
int main(int argc, char *argv[]) {
   printf("A ");
   printf("race ");
   printf("car ");
   printf("\n");
   return 0;
}
```

prints `A race car`, every time.

### Second version: a parallel region around it

```c
#  pragma omp parallel num_threads(2)
   {
      printf("A ");
      printf("race ");
      printf("car ");
   }
   printf("\n");
```

Every thread runs the whole block, so with two threads each word is printed twice, and the
two threads' words can interleave: `A race car A race car`, `A A race car race car`,
`A A race race car car`, and so on. Within one thread the three words stay in order, which
leaves five possible lines.

### Third version: one thread prints

```c
#  pragma omp parallel num_threads(2)
   {
#     pragma omp single
      {
         printf("A ");
         printf("race ");
         printf("car ");
      }
   }
   printf("\n");
```

`single` gives the block to one thread, so the line is `A race car` again, with a team of
threads doing nothing useful.

### Fourth version: two tasks

```c
#  pragma omp parallel num_threads(2)
   {
#     pragma omp single
      {
         printf("A ");
#        pragma omp task
         printf("race ");
#        pragma omp task
         printf("car ");
      }
   }
   printf("\n");
```

One thread prints `A` and creates two tasks. The tasks are independent, so either may run
first, on either thread: the output is `A race car` or `A car race`, which answers the
question in the heading. `A` always comes first, since it is printed before either task
exists, and the line always ends with the newline, since the barrier at the end of `single`
waits for both tasks.

### Fifth version: text after the tasks

Now the thread that creates the tasks prints more text inside `single`:

```c
#  pragma omp parallel num_threads(2)
   {
#     pragma omp single
      {
         printf("A ");
#        pragma omp task
         printf("race ");
#        pragma omp task
         printf("car ");
         printf("is fun to watch ");
      }
   }
   printf("\n");
```

The figure lets you schedule the two threads yourself, in this version and the others, to
see where `is fun to watch` can land; each button is one thing a thread may do next.

```artifact src=demos/race-car-tasks.jsx
```

Creating a task does not run it, and nothing makes the creating thread wait for it. The
other thread is already waiting at the barrier and may take `race` the moment it is
created, and the creating thread may itself run a task right after creating one. After
`A`, then, the three remaining words can come in any of their six orders, and `is fun to
watch` can be first, in the middle or last.

### Sixth version: `taskwait` before the text

```c
#  pragma omp parallel num_threads(2)
   {
#     pragma omp single
      {
         printf("A ");
#        pragma omp task
         printf("race ");
#        pragma omp task
         printf("car ");
#        pragma omp taskwait
         printf("is fun to watch ");
      }
   }
   printf("\n");
```

`taskwait` holds the creating thread until both of its child tasks are done, so the line
is `A race car is fun to watch` or `A car race is fun to watch`. The order of the two
tasks is still free; only the text is pinned after them.

> **Beyond the lecture.** Which of the possible lines appear, and how often, depends on
> the runtime and the machine; only the sets of possible lines are guaranteed. Some of the
> six orders in the fifth version may rarely or never appear in practice.

## `single` versus `master`

Both give a block to one thread, and they differ in which thread and in what happens
after:

```c
#  pragma omp single [clause ...]
   structured_block
```

```c
#  pragma omp master [clause ...]
   structured_block
```

- `single`: the block is executed by **one thread of the team**, not necessarily thread 0,
  and there is an implicit barrier at its end (removable with `nowait`). The tasking
  examples rely on that barrier to wait for their tasks.
- `master`: the block is executed by **thread 0**, the master, and there is **no**
  implicit barrier; the other threads skip the block and carry on.

[Note 11](note.html?course=CSCI-UA-480-parallel&note=11-openmp-1) covers the newer names:
current OpenMP calls the master the primary thread and replaces `master` with `masked`.

## Choosing a mechanism

For mutual exclusion:

- `atomic` when the critical section is a single update statement of the allowed forms,
  since it can be the fastest;
- `critical` for anything else, which is easy to use but cannot give each queue its own
  section, because names are fixed at compile time;
- a lock when each element of a data structure (here, each queue) needs its own critical
  section. Locks are in general the slowest of the three, though often close to `critical`,
  and sometimes they are the only option.

For dividing work beyond a loop: `sections` for a fixed set of different blocks, `single`
or `master` for one thread, and tasks for work whose amount is known only at run time.
