---
title: "15 - Deep Learning 3: Recurrent Neural Networks & Backpropagation Through Time"
date: "2026-10-29"
---

## What does a network do with an input of no fixed size?

Every network so far maps one fixed-size input to one fixed-size output. The multi-layer
perceptron of [note 13](note.html?course=CSCI-UA-473&note=13-neural-networks) takes $D = 784$
pixels and returns $K = 10$ class probabilities, and the convolutional network of
[note 14](note.html?course=CSCI-UA-473&note=14-convolutional-networks) does the same with an image
of a fixed shape. The size of the input is built into the first weight matrix.

Many problems do not come in that shape. The lecture lists four:

- Given a movie review written in English, a sentence of any length, decide whether its
  sentiment is positive or negative.
- Given an image, generate a caption, a sentence of any length.
- Given a sentence in French, translate it into English, where the two sentences need not have
  the same length.
- Given a video of any number of frames, classify every frame.

The input, the output or both is a **sequence**, its length changes from one example to the
next, and the order of its elements carries meaning. This note builds the model designed for
that case, the **recurrent neural network** (RNN), shows that it is a feed-forward network in
disguise, and derives how to train it, a version of backpropagation called **backpropagation
through time**. That training algorithm has a weakness, and the note ends on it.

### Five shapes of sequence problem

The lecture sorts sequence problems by how many inputs and outputs they have. Picture each as a
row of steps: a step may read one input, updates a hidden state, and may emit one output.

| Shape | Input | Output | Example |
|---|---|---|---|
| one to one | one item | one item | image classification: the MLP and CNN of notes 13 and 14 |
| one to many | one item | a sequence | image captioning |
| many to one | a sequence | one item | sentiment of a review |
| many to many, delayed | a sequence | a sequence, after the input ends | translation |
| many to many, aligned | a sequence | one output per input | per-frame video classification |

One to one is the only shape the earlier networks handle.

### Why not pad every input to the longest one?

The obvious workaround is to fix a maximum length, say 200 words, pad shorter reviews with blanks
and feed the result to an MLP. Three things go wrong. Any review longer than 200 words has to be
cut. The first layer has a separate block of weights for each position, so what the network
learns about the word "terrible" in position 3 tells it nothing about "terrible" in position 70;
every pattern must be learned again at every position, from correspondingly more data. And
nothing in the architecture says that position 4 follows position 3, which is the information a
sequence carries.

The RNN answers all three at once. It reads the sequence one element at a time and keeps an
internal **state**, a vector that summarizes what it has seen so far. At each step the same
function, with the same weights, combines the old state with the new input to produce the new
state. The lecture's summary of what this buys: variable-size inputs, variable-size outputs,
and sequential data, all handled by one set of weights.

## Language modeling: what comes next?

The running example is **language modeling**: given a sequence of words, predict the next one.
Complete "The cat drank the ___":

| Completion | How likely |
|---|---|
| The cat drank the cow | unlikely |
| The cat drank the milk | likely |
| The cat drank the whiskey | kind of unlikely |

A language model assigns these probabilities. It is trained on a large corpus of text so that,
given any window of text, it predicts the word that follows. No one labels the data: every
position in every sentence of the corpus is a training example whose target is the next word.

> **Beyond the lecture.** Predicting one word at a time is enough to model whole sentences. By
> the chain rule of probability
> ([note 2](note.html?course=CSCI-UA-473&note=02-math-primer)),
> $$
> P(w_1, w_2, \dots, w_T) = \prod_{t=1}^{T} P(w_t \mid w_1, \dots, w_{t-1}),
> $$
> so a model of each next-word distribution is a model of the probability of the sentence.
> Generating text is sampling from those distributions one word after another. This is the
> objective behind large language models, which use the transformer architecture instead of
> an RNN to compute each factor.

## The recurrent unit

An RNN has two functions with weights. At step $t$ it reads the input $x_t$ and the previous
state $h_{t-1}$ and computes

$$
h_t = f_{W_1}(h_{t-1}, x_t), \qquad y_t = h_{W_2}(h_t).
$$

The first function produces the **new state** from the **old state** and the **current input**.
The second reads the current output off the new state. The state feeds back into $f$ at the
next step, which is the loop that gives the network its name. The same $f_{W_1}$ and
$h_{W_2}$ are applied at every step, so the weights $W_1$ and $W_2$ are **shared across time
steps**. That sharing is the answer to the padding problem: a pattern learned at one position
is, by construction, applied at every position.

The sequence has to start somewhere. The initial state $h_0$ is usually the zero vector.

### The Elman network

The simplest concrete choice of $f$ and $h$ is the **Elman network**:

$$
h_t = \tanh\big(W_{hh}\,h_{t-1} + W_{xh}\,x_t\big),
\qquad
y_t = \sigma\big(W_{hy}\,h_t\big).
$$

It is note 13's single hidden layer with one extra input. The hidden pre-activation is a
weighted sum of the current input, through $W_{xh}$, and of the previous hidden state, through
$W_{hh}$; tanh is the hidden activation and $\sigma$ the output activation. The subscripts read
"from, to": $W_{xh}$ maps input to hidden, $W_{hh}$ hidden to hidden, $W_{hy}$ hidden to output.
In the general notation, $W_1 = (W_{hh}, W_{xh})$ and $W_2 = W_{hy}$.

If the input has dimension $D$, the state $M$ and the output $K$, the three matrices are
$M \times D$, $M \times M$ and $K \times M$. The sequence length appears nowhere. How many weights
does an Elman language model need for a vocabulary of $10{,}000$ words, each input and each
output a vector of length $10{,}000$, with a state of $M = 100$ units? Leave out the biases.

<details>
<summary><b>Answer</b></summary>

$W_{xh}$ is $100 \times 10{,}000$, $W_{hh}$ is $100 \times 100$ and $W_{hy}$ is
$10{,}000 \times 100$, so the count is

$$
1{,}000{,}000 + 10{,}000 + 1{,}000{,}000 = 2{,}010{,}000,
$$

and it is the same for a sentence of 5 words or 500. Almost all of it sits in the two matrices
that touch the vocabulary; the recurrence itself, $W_{hh}$, is half a percent of the model.

</details>

> **Beyond the lecture.** The equations leave out three details. Each pre-activation normally
> carries a bias, $W_{hh}h_{t-1} + W_{xh}x_t + b_h$ and $W_{hy}h_t + b_y$, which the course's
> $x_0 = 1$ convention can absorb as before. For a language model the output is a distribution
> over the vocabulary, so the output activation is a softmax, with note 13's cross-entropy loss,
> rather than the element-wise sigmoid. And a word enters as a vector: either a one-hot vector of
> vocabulary length, as in the count above, or a short learned **embedding**, which is what
> multiplying the one-hot vector by $W_{xh}$ amounts to. The network is named for Jeffrey
> Elman's 1990 paper *Finding Structure in Time*.

## An unrolled RNN is a deep feed-forward network

The loop in the recurrent unit seems to break note 13's rule that a feed-forward network's
connections form a directed acyclic graph. It does not, once the steps are drawn out. Copy the
unit once per time step and connect copy $t$'s state to copy $t + 1$: the loop becomes a chain,
and the chain has no cycle. This is **unrolling** the network. Click through the language model
reading "The cat drank the milk":

```artifact src=demos/rnn-unroll.jsx
```

Step 1 receives a special `<start>` token as $x_1$ and the initial state $h_0$, and its output
$y_1$ should predict "The". Step 2 receives "The" as $x_2$ along with $h_1$ and should predict
"cat", and so on until step 5 predicts "milk". Every copy of $f$ uses the same $W_1$ and every
copy of $h$ the same $W_2$.

Unrolled over $T$ steps, an RNN is a feed-forward network with $T$ hidden layers, one per step,
in which every hidden layer has the *same* weights. The depth of that network grows with the
length of the sequence, so a 50-word sentence makes a 50-layer network. Both facts matter
below: shared weights change how gradients are collected, and depth is where the trouble
starts.

> **Beyond the lecture.** During training each step's input is the *true* previous word from the
> corpus, whatever the network predicted at the step before; this is called **teacher
> forcing**. When the trained model generates text there is no true word to feed, so its own
> prediction (or a word sampled from its output distribution) becomes the next input. The gap
> between the two regimes, sometimes called exposure bias, is why a generated sentence can drift
> once an early word goes wrong.

## Backpropagation through time

Every step of the language model makes a prediction and has a target, so every step has a loss.
The loss of the sequence is their sum,

$$
E = \sum_{t=1}^{T} L(\hat y_t, y_t),
$$

where $\hat y_t$ is the network's output at step $t$ and $y_t$ the true next word. (The lecture
switches here to $\hat y_t$ for the prediction and $y_t$ for the target; note 13 called them $y$
and $t$.)

Because the unrolled network is a feed-forward network, note 13's backpropagation applies to it
unchanged. Run on an unrolled RNN it is called **backpropagation through time** (BPTT), and it
has the usual two passes:

- **Forward pass**, left to right: compute $h_1, h_2, \dots, h_T$ in order, each step's output
  $\hat y_t$, and each step's loss.
- **Backward pass**, right to left: starting from the last step, send derivatives back down
  through each output and along the chain of states to the first step.

The backward pass has to go right to left because $h_t$ influences the loss through two routes:
its own output $\hat y_t$, and every later state, through $h_{t+1}$. The derivative at step $t$
needs the derivative at step $t + 1$ first.

### The deltas

Write the Elman network with its pre-activations, as in note 13:

$$
a_t = W_{hh}\,h_{t-1} + W_{xh}\,x_t, \qquad h_t = \tanh(a_t), \qquad
o_t = W_{hy}\,h_t, \qquad \hat y_t = \sigma(o_t).
$$

Note 13 showed that a sigmoid output trained with binary cross-entropy has output delta
"prediction minus target", so $\delta^{o}_t = \partial E / \partial o_t = \hat y_t - y_t$. A hidden unit
at step $t$ sends its value to two places, the output at step $t$ and the pre-activation at step
$t + 1$, and note 13's backpropagation formula sums over everything a unit sends to:

$$
\frac{\partial E}{\partial h_t} = W_{hy}^{\mathsf T}\,\delta^{o}_t + W_{hh}^{\mathsf T}\,\delta_{t+1},
\qquad
\delta_t = \frac{\partial E}{\partial a_t} = (1 - h_t^2) \odot \frac{\partial E}{\partial h_t},
$$

with $\delta_{T+1} = 0$ because nothing follows the last step. Here $1 - h_t^2$ is tanh's slope
$\tanh'(a_t)$ and $\odot$ multiplies element by element. The recursion runs from $t = T$ down to
$t = 1$.

### Shared weights collect a sum

In an ordinary network each weight appears once, and its gradient is one product $\delta_j z_i$.
In the unrolled RNN, $W_{hh}$ appears $T$ times, once per copy. Treat each appearance as its own
weight for a moment: each copy gets note 13's gradient, and since the copies are tied to one
value, a small change $\Delta$ to $W_{hh}$ changes every copy by $\Delta$ at once. The changes to
$E$ add, so

$$
\frac{\partial E}{\partial W_{hh}} = \sum_{t=1}^{T} \delta_t\, h_{t-1}^{\mathsf T},
\qquad
\frac{\partial E}{\partial W_{xh}} = \sum_{t=1}^{T} \delta_t\, x_t^{\mathsf T},
\qquad
\frac{\partial E}{\partial W_{hy}} = \sum_{t=1}^{T} \delta^{o}_t\, h_t^{\mathsf T}.
$$

Each term is note 13's "delta at the receiving end times the value at the sending end", and a
shared weight's gradient is the sum of the gradients of its copies. Gradient descent then makes
one update to each shared matrix.

### A three-step example

Take a scalar Elman network with $W_{hh} = 0.8$, $W_{xh} = 1$, $W_{hy} = 1.5$ and $h_0 = 0$, fed
the inputs $x = (1,\ 0.5,\ -1)$ with targets $y = (1,\ 0,\ 1)$ and the binary cross-entropy loss.
The forward pass:

| $t$ | $a_t$ | $h_t$ | $\hat y_t = \sigma(1.5\,h_t)$ | $\delta^{o}_t = \hat y_t - y_t$ |
|---|---|---|---|---|
| 1 | $1.000$ | $0.762$ | $0.758$ | $-0.242$ |
| 2 | $1.109$ | $0.804$ | $0.770$ | $0.770$ |
| 3 | $-0.357$ | $-0.343$ | $0.374$ | $-0.626$ |

The total loss is $E = 2.727$. The backward pass starts at $t = 3$, where nothing comes from the
right:

| $t$ | $\partial E/\partial h_t = 1.5\,\delta^{o}_t + 0.8\,\delta_{t+1}$ | $\delta_t = (1 - h_t^2)\,\partial E/\partial h_t$ | $\delta_t\,h_{t-1}$ |
|---|---|---|---|
| 3 | $1.5(-0.626) + 0 = -0.938$ | $-0.828$ | $-0.666$ |
| 2 | $1.5(0.770) + 0.8(-0.828) = 0.492$ | $0.174$ | $0.133$ |
| 1 | $1.5(-0.242) + 0.8(0.174) = -0.224$ | $-0.094$ | $0$ |

Summing the last column, $\partial E/\partial W_{hh} = -0.533$. Step 1 contributes nothing to
it because $h_0 = 0$. A central finite difference on $E$ gives the same value to nine decimal
places, as it does for $\partial E/\partial W_{xh} = 0.821$ and $\partial E/\partial W_{hy} = 0.649$.

## Why do long-range gradients vanish or explode?

The loss at a late step depends on an early state through every state in between. Hold
everything else fixed and follow the chain rule from $h_t$ to $h_T$:

$$
\frac{\partial h_T}{\partial h_t}
= \prod_{k=t+1}^{T} \frac{\partial h_k}{\partial h_{k-1}}
= \prod_{k=t+1}^{T} \operatorname{diag}\big(1 - h_k^2\big)\, W_{hh}.
$$

That is a product of $T - t$ factors, and every factor contains the same matrix $W_{hh}$. In the
scalar network the product is $\prod_k w_{hh}\,(1 - h_k^2)$, and since tanh's slope $1 - h_k^2$
lies between 0 and 1, each factor is at most $\lvert w_{hh}\rvert$ in size.

Suppose each factor were exactly $0.9$. How much of a loss signal at step 50 reaches step 0?
And if each factor were $1.1$?

<details>
<summary><b>Answer</b></summary>

$0.9^{50} \approx 0.005$: half a percent of the signal survives fifty steps. $1.1^{50} \approx
117$: the signal grows more than a hundredfold. A per-step factor only 10% away from 1, in either
direction, changes the size of the long-range gradient by two orders of magnitude over a
50-word sentence.

</details>

Those are the two failure modes named at the end of the lecture:

- **Vanishing gradients.** When the factors are below 1, the contribution of distant steps to
  $\partial E / \partial W_{hh}$ shrinks geometrically, and the sum over $t$ is dominated by the
  last few steps. The network still trains, but only on short-range patterns. In "The cats that
  the dog chased across the yard *were* tired", choosing "were" over "was" depends on a word
  eight steps back, and the gradient that would teach that dependency has mostly vanished by
  the time it gets there.
- **Exploding gradients.** When the factors exceed 1, the same sum is dominated by the most
  distant steps and can be astronomically large. One gradient step then throws the weights far
  away, and training diverges or produces `NaN`.

Move the recurrent weight and watch how much of the gradient from the last step reaches each
earlier one. The bars are on a log scale; the strip under them holds each step's factor, and the
factors lit for the selected step are the ones its product multiplies.

```artifact src=demos/bptt-gradient.jsx
```

With the identity activation the factor is exactly $w_{hh}$ at every step, and the bars fall or
rise in a straight line on the log scale: geometric decay or growth. With tanh, each factor is
$w_{hh}(1 - h_k^2)$, so the slope term can only shrink it further. A tanh network with
$\lvert w_{hh}\rvert < 1$ is guaranteed to vanish; a larger $w_{hh}$ can push the state into
tanh's flat tails, where $1 - h_k^2$ is small, and the gradient vanishes anyway. In the matrix
case the role of $\lvert w_{hh}\rvert$ is played by the largest singular value of $W_{hh}$: below 1
(for tanh units) the long-range gradient is guaranteed to vanish, and above 1 it can explode.

This is a property of depth, and note 13 met a milder form of it: a sigmoid's slope is at most
$\tfrac14$, so a gradient passing back through many sigmoid layers shrinks. An unrolled RNN is
as deep as its sequence is long, and it multiplies by the *same* matrix at every layer, so
whatever $W_{hh}$ does to a vector, the backward pass does it fifty times in a row.

> **Beyond the lecture.** The standard remedies, none of which the lecture covers:
>
> - **Gradient clipping** handles exploding gradients. If the gradient's norm exceeds a
>   threshold $c$, rescale it to norm $c$ before the update; the direction is kept and the step
>   is bounded (Pascanu, Mikolov and Bengio 2013, who also prove the singular-value conditions
>   above).
> - **Truncated BPTT** runs the backward pass only a fixed number of steps back, which bounds the
>   cost and the product length at the price of ignoring longer dependencies.
> - **Gated units** attack vanishing gradients. The **LSTM** (Hochreiter and Schmidhuber 1997)
>   and the **GRU** (Cho et al. 2014) carry a cell state that is updated by *adding* a gated
>   change rather than by multiplying through $W_{hh}$ and a squashing function, so the
>   gradient along it is not forced through the same shrinking product at every step.
> - **Transformers** (Vaswani et al. 2017) drop the recurrence: every position looks at every
>   other position directly through attention, so the path between two words has length one
>   whatever their distance. The lecture's title names transformers, and the 10/30 recitation trains one
>   on a sentiment data set, but the lecture itself stops at the gradient problem.

## Practice

```artifact src=demos/practice-15.jsx math
```

---

> **About this note.** The lecture has three parts: sequence problems and the RNN's internal
> state, the recurrent unit (the general form and the Elman network) with language modeling as
> the example, and training by backpropagation through time, ending on exploding and vanishing
> gradients. The sequence-shape picture is from Justin Johnson's EECS 498 lecture 12 (Michigan,
> 2019). The delta recursion, the shared-weight sum, the three-step example, the Jacobian
> product and the demo are worked out here from note 13's backpropagation; every number was
> computed in Python and the gradients were checked against finite differences. The material
> was posted on 10/29 together with note 14's; the syllabus gives it no slot of its own (10/29
> is convolutional networks, 11/3 non-parametric methods), so its date here is the posting date.
>
> Next up: the 10/30 recitation trains a CNN on MNIST, then a bag-of-words model and a transformer
> on a sentiment data set. The syllabus then turns to non-parametric methods on 11/3:
> nearest-neighbour classifiers and regressors, and decision trees.
