---
title: "13 - Deep Learning 1: Neural Networks & Backpropagation"
date: "2026-10-22"
---

## Can the features themselves be learned?

Every model so far has been linear in its weights, and every curved boundary came from
changing the features first.
[Note 7](note.html?course=CSCI-UA-473&note=07-linear-classification) picked a transform
$\Phi(x) = (1, x_1^2, x_2^2)$ by hand to turn a circle into a line, and warned that picking it
after looking at the data is data snooping.
[Note 12](note.html?course=CSCI-UA-473&note=12-kernels)'s kernels made enormous feature
spaces affordable, but the kernel and its width are still chosen before training starts.

The lecture opens on a data set where neither approach looks promising: red and blue points in
the plane whose classes interleave along a zigzag running from the top left to the bottom
right. No line comes close. A polynomial transform would have to guess the zigzag's degree, and
a Gaussian kernel would have to guess its scale. The lecture's picture shows the boundary a
**neural network** draws instead, following every turn of the zigzag.

A neural network removes the guess. Its first layers compute features of the input, its last
layer is a linear model on those features, and gradient descent adjusts both at once, so the
features are learned from the same data as the classifier. This note builds that model from a
single unit, shows what one hidden layer adds, and then derives the algorithm that makes training it
affordable, **backpropagation**.

### Eight decades of neural networks

The ideas are old. The lecture's timeline:

| Year | Who | What |
|---|---|---|
| 1943 | McCulloch and Pitts | a circuit of artificial neurons |
| 1949 | Hebb | neural pathways strengthen each time they are used |
| 1958 | Rosenblatt | the perceptron algorithm (PLA, [note 3](note.html?course=CSCI-UA-473&note=03-components-of-learning)) |
| 1969 | Minsky and Papert | the XOR problem: what a single perceptron cannot do |
| 1975 | Fukushima | the first convolutional architecture |
| 1986 | Rumelhart, Hinton and Williams | the backpropagation algorithm |
| 1998 | LeCun et al. | gradient-based learning for document recognition |

Research then went quiet for long stretches. The lecture gives four reasons: a lack of
understanding of why the models worked, of large data sets, of hardware fast enough to train
them, and of software that made building one easy. All four have since been supplied, which is
why the rest of the course spends three lectures on deep learning.

> **Beyond the lecture.** Fukushima's 1975 network was the *cognitron*, a layered
> self-organizing network. His convolutional design, the *neocognitron*, came in 1979-80. The
> 1998 paper by LeCun, Bottou, Bengio and Haffner trained the LeNet-5 network on the MNIST
> digits that Lab 6 uses.

## The artificial neuron

A biological neuron receives electrical signals through its dendrites. If their sum exceeds
a threshold the neuron **fires**, and the resulting signal travels along its axon to other
neurons. How the neurons are connected, and where each one's threshold sits, governs what the
brain learns. The human brain has about 100 billion neurons, each with about 1000 synaptic
connections.

McCulloch and Pitts simplified this into a unit of computation. Their purpose was to
understand what *networks* of simple units could do, not to model a real cell. The lecture's
unit takes five inputs:

$$
z_1 = \gamma\Big(\sum_{i=1}^{5} w_i x_i + b\Big).
$$

The weights $w_i$ scale the inputs, the **bias** $b$ shifts the sum, and the **activation
function** $\gamma$ turns the sum into the unit's output $z_1$. With the course's convention
$x_0 = 1$ and $w_0 = b$, the sum is the signal $s = w^{\mathsf T}x$ of note 7, so a neuron is
$\gamma(w^{\mathsf T}x)$.

The activation is where the threshold lives. The lecture lists four:

| Name | $\gamma(s)$ | Range | Slope $\gamma'(s)$ |
|---|---|---|---|
| threshold | $1$ if $s \ge 0$, else $0$ | $\{0, 1\}$ | $0$ everywhere except a jump at $0$ |
| sigmoid | $\sigma(s) = \dfrac{1}{1 + e^{-s}}$ | $(0, 1)$ | $\sigma(s)\big(1 - \sigma(s)\big)$, at most $\tfrac14$ |
| tanh | $\dfrac{e^{s} - e^{-s}}{e^{s} + e^{-s}}$ | $(-1, 1)$ | $1 - \tanh^2(s)$, at most $1$ |
| rectified linear unit (ReLU) | $\max\{0, s\}$ | $[0, \infty)$ | $1$ for $s > 0$, $0$ for $s < 0$ |

Two of these are old friends. With the threshold (written as $\operatorname{sign}$ and
$\pm 1$ outputs) the unit is note 3's perceptron. With the sigmoid it is note 7's logistic
regression, a soft threshold. The lecture describes a sigmoid unit's output over the input
plane as a **cliff**: flat near 0 on one side of the line $w^{\mathsf T}x = 0$, flat near 1 on the
other. The weights and bias set where the cliff sits and how steep it is (a larger
$\lVert w\rVert$ makes it steeper), and learning means moving the cliff to the right place.

> **Beyond the lecture.** The slope column is added here because backpropagation, below,
> multiplies by $\gamma'$ at every unit. The threshold's slope is zero wherever it exists, so
> gradient descent gets no signal through it; that is why trainable networks use smooth or
> piecewise-linear activations. The sigmoid's slope never exceeds $\tfrac14$, which shrinks
> gradients that pass through many sigmoid layers, one reason ReLU became the default.
> tanh is a rescaled sigmoid, $\tanh(s) = 2\sigma(2s) - 1$.

## What can one unit compute?

Take two binary inputs and a threshold unit that fires when its weighted sum reaches 1:

$$
\gamma(s) = \begin{cases} 1 & s \ge 1, \\ 0 & \text{otherwise,} \end{cases}
\qquad s = w_1 x_1 + w_2 x_2 .
$$

With $w_1 = w_2 = 1$ the sum is the number of inputs that are on, and the unit computes
**OR**:

| $x_1$ | $x_2$ | $s$ | output |
|---|---|---|---|
| 0 | 0 | 0 | 0 |
| 1 | 0 | 1 | 1 |
| 0 | 1 | 1 | 1 |
| 1 | 1 | 2 | 1 |

On the unit square, OR's only 0 is at the origin, and the line $x_1 + x_2 = 1$ splits it off.
Every single unit is like this: it outputs 1 on one side of a line and 0 on the other.

Now **XOR** (exclusive or): output 1 when exactly one input is on. The 1s sit at $(1, 0)$ and
$(0, 1)$, the 0s at $(0, 0)$ and $(1, 1)$, on opposite corners of the square. Can any choice
of $w_1$, $w_2$ and a threshold produce it? Try to write down the four inequalities a
solution would have to satisfy.

<details>
<summary><b>Answer</b></summary>

No. Write the unit as "output 1 when $w_1x_1 + w_2x_2 + w_0 \ge 0$". XOR needs

$$
\begin{aligned}
(1, 0)\ \text{and}\ (0, 1) \text{ fire:} &\quad w_1 + w_0 \ge 0, \quad w_2 + w_0 \ge 0, \\
(0, 0)\ \text{and}\ (1, 1) \text{ stay off:} &\quad w_0 < 0, \quad w_1 + w_2 + w_0 < 0 .
\end{aligned}
$$

Adding the first two gives $w_1 + w_2 + 2w_0 \ge 0$, and adding the last two gives
$w_1 + w_2 + 2w_0 < 0$. No weights satisfy both, so no line separates XOR, and no single
perceptron or logistic unit computes it.

</details>

This is the limit Minsky and Papert made famous in 1969. It is the same failure as note 7's
circle, on four points.

## One hidden layer solves XOR

The fix is a second layer. Put two threshold units between the inputs and the output, a
**hidden layer** (hidden because the training data never says what those units should
output), and feed the output unit their results instead of the raw inputs. Step through the
lecture's network one unit at a time:

```artifact src=demos/xor-hidden-layer.jsx
```

The two hidden units are the lecture's:

- weights $1, 1$: the sum reaches 1 unless both inputs are off, so this unit is **OR**;
- weights $0.5, 0.5$: the sum reaches 1 only at $(1, 1)$, so this unit is **AND**.

The output unit has weight $-2$ on AND and $1$ on OR, so its sum is $-2\cdot\text{AND} + \text{OR}$:
$0$ at $(0, 0)$, $1$ at $(1, 0)$ and $(0, 1)$, and $-2 + 1 = -1$ at $(1, 1)$. It fires exactly
on XOR's two 1s. In words, XOR is "OR, but not AND".

The step that explains why it works is the change of coordinates. Each input is replaced by
its pair of hidden values (AND, OR): $(0,0) \mapsto (0, 0)$, $(1,0)$ and $(0,1)$ both map to
$(0, 1)$, and $(1,1) \mapsto (1, 1)$. In those coordinates one line separates the classes,
and the output unit is that line. The hidden layer computed a feature map $\Phi$, the same job
as note 7's $(1, x_1^2, x_2^2)$, except that $\Phi$ is now made of units with weights, and
weights can be learned.

> **Beyond the lecture.** With the "$\ge 1$" test every boundary in this network passes
> exactly through data points: $(1, 0)$ and $(0, 1)$ lie on OR's line $x_1 + x_2 = 1$, $(1, 1)$
> lies on AND's line $x_1 + x_2 = 2$, and the hidden point $(0, 1)$ lies on the output's line.
> They count as firing only because the test is $\ge$. The lecture's drawing puts the two
> lines strictly between the points, which corresponds to thresholds such as $0.5$ for OR
> and $1.5$ for the sum $x_1 + x_2$ in the AND unit: in
> [note 11](note.html?course=CSCI-UA-473&note=11-support-vector-machines)'s terms, the
> lecture's weights have zero margin, and any threshold strictly between the points would
> work.

## The multi-layer perceptron

Stacking units this way, with smooth activations so that the network can be trained, gives
the **multi-layer perceptron** (MLP). The lecture follows Bishop's *Pattern Recognition and
Machine Learning* (PRML) and its notation. A network with $D$ inputs, $M$ hidden units and $K$
outputs computes, for each hidden unit $j = 1, \dots, M$,

$$
a_j^{(1)} = \sum_{i=1}^{D} w_{ji}^{(1)} x_i + w_{j0}^{(1)},
\qquad
z_j = \gamma\big(a_j^{(1)}\big),
$$

and for each output $k = 1, \dots, K$,

$$
a_k^{(2)} = \sum_{j=1}^{M} w_{kj}^{(2)} z_j + w_{k0}^{(2)},
\qquad
y_k = \sigma\big(a_k^{(2)}\big).
$$

The superscript in parentheses numbers the layer of weights. $w_{ji}^{(1)}$ is the weight from
input $i$ to hidden unit $j$, so hidden unit $j$ owns a weight vector
$w_j = [w_{j0}, w_{j1}, \dots, w_{jD}]$ of size $D + 1$, and output unit $k$ owns one of size
$M + 1$. The $a$'s are the **pre-activations** (weighted sums), the $z$'s the hidden
**activations**. Folding the biases in with $x_0 = 1$ and $z_0 = 1$, as the course does for
$w_0$, the whole network is one formula:

$$
y_k(x, w) = \sigma\Big(\sum_{j=0}^{M} w_{kj}^{(2)}\ \gamma\Big(\sum_{i=0}^{D} w_{ji}^{(1)} x_i\Big)\Big).
$$

The output activation $\sigma$ depends on the task. For regression it is the identity, so
$y_k = a_k^{(2)}$. For binary classification it is the logistic sigmoid, so each output is a
probability. Both choices are settled in the section on what the network should minimize.

Counting the weights tells you what training will have to handle: $(D + 1)M$ in the first
layer and $(M + 1)K$ in the second. For Lab 6's MNIST digits, $D = 28 \times 28 = 784$ pixels and
$K = 10$ classes. With $M = 100$ hidden units that is
$785 \cdot 100 + 101 \cdot 10 = 79{,}510$ weights, against 7,850 for a linear model of the
same inputs and outputs.

### How many layers is that?

The same network goes by three names, depending on what is counted:

| Name | What is counted |
|---|---|
| single-hidden-layer network | hidden layers |
| two-layer network | layers of trainable weights, $w^{(1)}$ and $w^{(2)}$ |
| three-layer network | layers of units: input, hidden, output |

The lecture, and PRML, count layers of weights, so "two-layer network" means one hidden layer.

### Networks that are not layered

The network above is **fully connected**: every unit in a layer receives input from every
unit in the previous layer. That is a convenience. Connections can be sparse, and a
connection can skip a layer. PRML's example has inputs $x_1, x_2$, hidden units $z_1, z_2, z_3$
and outputs $y_1, y_2$, where $z_1$ feeds $z_2$ and $z_3$, and $x_1$ connects straight to
$y_1$. What every such network has in common is that its connections form a **directed acyclic
graph** (DAG): arrows run from inputs toward outputs, and following them never leads back to
a unit already visited. Such a network is called **feed-forward**. A network with a cycle,
where a unit's output eventually feeds back into its own input, is no longer feed-forward;
those are **recurrent** networks, outside this lecture.

### Why must $\gamma$ be non-linear?

Suppose the hidden units used the identity, $\gamma(a) = a$. Then the hidden layer computes
$z = W^{(1)}x$ for the $M \times (D+1)$ matrix of first-layer weights, and with a linear output
the network computes

$$
y = W^{(2)}z = W^{(2)}W^{(1)}x = Vx, \qquad V = W^{(2)}W^{(1)}.
$$

That is a single linear model with weight matrix $V$. However many layers you stack, a
composition of linear maps is linear, and the network can draw nothing a line cannot. XOR
needed the threshold's bend. The non-linearity of $\gamma$ is what makes depth add anything,
which is also why the syllabus files these lectures under "non-linear parametric methods".

## How much can such a network represent?

The lecture states the result that justifies the whole enterprise: a two-layer network can
approximate any function, which is why it is called a **universal approximator**. The
argument it sketches (from Russell and Norvig) builds any surface out of sigmoid cliffs:

1. Two cliffs facing opposite ways make a **ridge**. In one dimension,
   $\sigma\big(5(x + 1)\big) - \sigma\big(5(x - 1)\big)$ is $0.987$ at $x = 0$, $0.500$ at
   $x = \pm 1$ and $0.007$ at $x = \pm 2$: a bump of width about 2. Over the plane the same
   difference is a ridge running along the $x_2$ direction.
2. Two perpendicular ridges, added and passed through one more threshold, make a **bump**
   that is high only where they cross.
3. Bumps of various sizes and locations, added up, fit any surface.

The proof needs exponentially many hidden units, because covering a $D$-dimensional input with
bumps of a fixed width takes a number of bumps that grows exponentially in $D$.

> **Beyond the lecture.** "Any function" needs two qualifiers. The theorem (Cybenko 1989 for
> sigmoids, Hornik 1991 in general) covers **continuous** functions on a **closed, bounded**
> region of input space, approximated to any accuracy you name, given enough hidden units.
> Russell and Norvig's version of the same picture adds that with *two* hidden layers, even
> discontinuous functions can be approximated. In both cases the theorem is about what
> weights *exist*. It says nothing about whether gradient descent will find them, or about how
> well they will generalize: a network big enough to fit any surface is also big enough to fit
> the noise, which is [note 6](note.html?course=CSCI-UA-473&note=06-overfitting-validation)'s
> problem and the subject of the last section.

## What should the network minimize?

From here on the lecture switches notation to PRML's, so watch the letters. The training set
is $D = \{(x^1, t^1), \dots, (x^N, t^N)\}$: $t^i$ is the **target** (the label earlier
notes called $y^i$), and $y(x, w)$ is the network's output for input $x$ under all its weights
$w$. The loss is written $E(w)$, the in-sample error $E_{\text{in}}$ of earlier notes.

### Regression: Gaussian noise gives squared error

For a regression task there is one output ($K = 1$) with the identity as its activation.
As in [note 5](note.html?course=CSCI-UA-473&note=05-linear-regression) and
[note 9](note.html?course=CSCI-UA-473&note=09-probabilistic-interpretation), assume the target is
the network's output plus Gaussian noise:

$$
p(t \mid x, w) = \mathcal N\big(t \mid y(x, w),\ \beta^{-1}\big),
$$

where $\beta$ is the **precision**, the inverse of the noise variance. The examples are
independent, so the likelihood of the training targets factors,

$$
p(\mathbf t \mid X, w, \beta) = \prod_{i=1}^{N} p(t^i \mid x^i, w, \beta)
= \prod_{i=1}^{N} \mathcal N\big(t^i \mid y(x^i, w),\ \beta^{-1}\big),
$$

and its negative log is the loss:

$$
E(w) = \frac{\beta}{2}\sum_{i=1}^{N} \big[y(x^i, w) - t^i\big]^2 - \frac{N}{2}\log\beta + \frac{N}{2}\log(2\pi).
$$

Only the first term depends on $w$, and $\beta > 0$ only scales it, so the maximum-likelihood
weights $w_{\text{ML}}$ minimize the sum of squares

$$
E(w) = \frac12\sum_{i=1}^{N} \big[y(x^i, w) - t^i\big]^2 .
$$

Once $w_{\text{ML}}$ is found, setting the derivative of the full expression with respect to
$\beta$ to zero gives the noise estimate

$$
\frac{1}{\beta_{\text{ML}}} = \frac1N \sum_{i=1}^{N} \big[y(x^i, w_{\text{ML}}) - t^i\big]^2,
$$

the average squared residual. The lecture calls the sum of squares "the mean squared error"
although it has no $\frac1N$; as in note 7, the constant does not move the minimizer.

### Classification: Bernoulli and categorical targets

For **binary classification** there is one output with a logistic sigmoid, $y = \sigma(a)$,
read as $y(x, w) = p(C_1 \mid x)$, with $p(C_2 \mid x) = 1 - y(x, w)$ for the other class. Labels
are $t \in \{0, 1\}$ and the target is Bernoulli,

$$
p(t \mid x, w) = y(x, w)^{t}\,\big\{1 - y(x, w)\big\}^{1 - t},
$$

whose negative log likelihood is the **binary cross-entropy**

$$
E(w) = -\sum_{i=1}^{N} \Big\{t^i \log y(x^i, w) + (1 - t^i)\log\big(1 - y(x^i, w)\big)\Big\}.
$$

This is note 7's second form of the logistic loss, now with the $\{0, 1\}$ labels it needs.

For **$K$ separate binary tasks** (an image can be tagged "outdoor" and "contains a dog" at
once), the network has $K$ sigmoid outputs, each with its own label $t_k \in \{0, 1\}$.
Assuming the labels are independent given $x$,

$$
p(\mathbf t \mid x, w) = \prod_{k=1}^{K} y_k(x, w)^{t_k}\,\big\{1 - y_k(x, w)\big\}^{1 - t_k},
$$

and the loss is a sum of $K$ binary cross-entropies:

$$
E(w) = -\sum_{i=1}^{N}\sum_{k=1}^{K} \Big\{t_k^i \log y_k(x^i, w) + (1 - t_k^i)\log\big(1 - y_k(x^i, w)\big)\Big\}.
$$

For **multi-class classification**, each input belongs to exactly one of $K$ mutually exclusive
classes. The target is **1-of-$K$ coded**: $t_k = 1$ for the true class and $0$ for the others.
The outputs should be the probabilities $y_k(x, w) = p(t_k = 1 \mid x)$, positive and summing to 1,
which the **softmax** activation guarantees:

$$
y_k(x, w) = \frac{e^{a_k(x, w)}}{\sum_{j} e^{a_j(x, w)}},
\qquad
E(w) = -\sum_{i=1}^{N}\sum_{k=1}^{K} t_k^i \log y_k(x^i, w).
$$

Only the true class's term survives the inner sum, so the loss charges $-\log$ of the
probability given to the correct class, the same reading as note 7's loss.

| Task | Outputs | Output activation | Loss |
|---|---|---|---|
| regression | 1 | identity | sum of squares |
| binary classification | 1 | sigmoid | binary cross-entropy |
| $K$ independent yes/no labels | $K$ | $K$ sigmoids | sum of $K$ binary cross-entropies |
| one of $K$ classes (MNIST) | $K$ | softmax | cross-entropy |

## There is no closed form: where does the gradient come from?

None of these losses can be minimized by a formula. Even logistic regression had no closed form,
and the network buries $w$ inside nested non-linearities. The algorithm of choice is note 7's
gradient descent,

$$
w(t + 1) = w(t) - \eta\,\nabla E\big(w(t)\big),
$$

with its stochastic and mini-batch variants: every loss above is a sum over examples,
$E = \sum_n E_n$, so a mini-batch gradient is a sum of per-example gradients $\nabla E_n$.

The remaining problem is computing $\nabla E(w)$, the derivative of the loss with respect to
every one of the weights. The direct way is to
perturb one weight at a time and watch the loss change, a **finite difference**:

$$
\frac{\partial E_n}{\partial w} \approx \frac{E_n(w + h) - E_n(w - h)}{2h}
$$

for a small $h$. Each evaluation of $E_n$ is a forward pass through the network, which costs
about one multiplication per weight. With $W$ weights, the gradient takes $2W$ forward
passes, so its cost grows like $W^2$. For the 79,510-weight MNIST network that is 159,020
forward passes for every gradient step. Backpropagation gets all $W$ derivatives for the cost of
one forward and one backward pass.

> **Beyond the lecture.** Unlike logistic regression's, a network's loss is **not convex**.
> One reason is symmetry: swapping two hidden units, along with their incoming and outgoing
> weights, gives a different $w$ that computes the same function, so every minimum comes in
> $M!$ copies (PRML counts $M!\,2^M$ for tanh units, which can also flip sign). Gradient
> descent can also stall on plateaus and saddle points. In practice the weights start at small
> random values. They cannot all start at the same value: then every hidden unit computes the
> same output and receives the same gradient, and the units stay identical forever.

## Backpropagation: the chain rule, organized

Backpropagation is a message-passing algorithm with two passes over the network. The lecture
describes it for a general unit $j$ that receives values $z_i$ from the units (or inputs)
before it:

$$
a_j = \sum_i w_{ji} z_i, \qquad z_j = \gamma(a_j).
$$

For the first hidden layer the $z_i$ are the inputs $x_i$, and a bias is a weight on a
constant $z_0 = 1$.

**Forward pass.** Starting from the input vector $x = [x_1, x_2, \dots, x_D]$, compute $a_j$ and $z_j$ for every unit, layer by layer, until you reach the outputs.
Then evaluate the loss $E_n$ of this one example.

**Backward pass.** Starting from the derivatives of the loss with respect to the output
pre-activations, compute derivatives with respect to every pre-activation and weight upstream,
layer by layer in reverse.

### A weight's gradient is a product of two local numbers

The goal is $\partial E_n / \partial w_{ji}$. The weight $w_{ji}$ affects the loss only through
$a_j$, so by the chain rule

$$
\frac{\partial E_n}{\partial w_{ji}} = \frac{\partial E_n}{\partial a_j}\,\frac{\partial a_j}{\partial w_{ji}} .
$$

The second factor is immediate: $a_j = \sum_i w_{ji} z_i$ is linear in $w_{ji}$ with coefficient
$z_i$. Name the first factor

$$
\delta_j = \frac{\partial E_n}{\partial a_j},
$$

the unit's **error** (often just "delta"). Then

$$
\frac{\partial E_n}{\partial w_{ji}} = \delta_j\, z_i :
$$

the $\delta$ at the receiving end of the weight times the value at the sending end. The value
$z_i$ is already known from the forward pass, so all that remains is to find $\delta_j$ for
every unit.

### The output units

For a regression network with identity outputs and $E_n = \frac12\sum_k (y_k - t_k)^2$, the
output pre-activation is the output, $a_k = y_k$, and

$$
\delta_k = \frac{\partial E_n}{\partial a_k} = y_k - t_k .
$$

The output's delta is the prediction minus the target.

> **Beyond the lecture.** The lecture writes
> $\delta_k^2 = \partial\big(\lVert y_k - t_k\rVert^2\big)/\partial y_k = y_k - t_k$. Two
> steps are compressed there. Without the $\tfrac12$ in front of the square the derivative is
> $2(y_k - t_k)$; the sum-of-squares loss above carries the $\tfrac12$ exactly so that the 2
> cancels. And $\partial/\partial a_k$ equals $\partial/\partial y_k$ only because the output
> activation is the identity. (The superscript 2 on $\delta_k^2$ and $a_k^2$ is the layer
> number, not a square.)

### The hidden units

A hidden unit $j$ affects the loss only through the units $k$ it sends to. Its $a_j$ changes
$z_j$, which changes every $a_k = \sum_j w_{kj} z_j$ downstream, so the chain rule sums over
those paths:

$$
\delta_j = \frac{\partial E_n}{\partial a_j}
= \frac{\partial E_n}{\partial z_j}\,\frac{\partial z_j}{\partial a_j}
= \Big[\sum_k \frac{\partial E_n}{\partial a_k}\,\frac{\partial a_k}{\partial z_j}\Big]\,\gamma'(a_j).
$$

Both factors inside the bracket are known: $\partial E_n/\partial a_k = \delta_k$ by
definition, and $\partial a_k / \partial z_j = w_{kj}$ because $a_k$ is linear in $z_j$. This
gives the **backpropagation formula**:

$$
\delta_j = \gamma'(a_j) \sum_k w_{kj}\,\delta_k .
$$

The deltas flow backward along the same weights the activations flowed forward on: each
downstream $\delta_k$ is sent back through $w_{kj}$, the results are added, and the sum is scaled
by the unit's own slope. Once the output deltas are known, the hidden ones follow layer by layer
in reverse.

> **Beyond the lecture.** Three notation slips in this derivation:
>
> - The lecture justifies $\partial a_k / \partial z_j = w_{kj}$ with "since $a_k^2 = w_{kj}^2 z_j$".
>   The pre-activation is the sum $a_k = \sum_j w_{kj} z_j$; only one of its terms involves
>   $z_j$, which is why the derivative is $w_{kj}$.
> - The hidden activation was $\gamma$ in the network's definition, but the backpropagation
>   formulas write $\sigma'(a_j)$. They assume sigmoid hidden units; for any other activation,
>   use that activation's slope.
> - The weight-gradient formula is written $\delta_j x_i$ in one place and $\delta_j z_i$ in
>   another. They agree: for a first-layer weight, the sending value $z_i$ is the input $x_i$.

### The algorithm

For one training example:

1. **Forward.** Apply $x$ to the network and compute the pre-activations and activations of all
   units, hidden and output.
2. **Output deltas.** Evaluate $\delta_k$ for every output unit.
3. **Backward.** Backpropagate with $\delta_j = \gamma'(a_j) \sum_k w_{kj}\delta_k$ to get
   $\delta_j$ for every hidden unit.
4. **Gradients.** Evaluate $\partial E_n / \partial w_{ji} = \delta_j z_i$ for every weight.

For a batch, repeat for each example and add the gradients. Each pass touches every weight a fixed number of times, so the whole gradient costs a small constant multiple of one forward pass, against $2W$ forward passes for finite differences.

Here it is with numbers: a network with two inputs, two sigmoid hidden units and one linear
output, trained on one example with the squared loss. Before the fifth step, decide which
hidden unit will get the larger $\delta$ in size, and whether the two will share a sign.

```artifact src=demos/backprop-steps.jsx
```

The forward pass gives hidden activations $0.574$ and $0.450$ and an output $y = 0.374$
against a target of 1, so $E = \frac12(0.374 - 1)^2 = 0.196$ and the output's delta is
$y - t = -0.626$. The two hidden slopes $\sigma'(a_j)$ are almost equal ($0.244$ and $0.248$), so the
outgoing weights decide the hidden deltas: $1.2$ makes unit 1's $\delta$ the larger,
$-0.184$, and the negative weight $-0.7$ flips unit 2's to $+0.108$. Each weight's gradient is
then one multiplication, and all six match the finite differences to at least six decimal
places. One gradient step with $\eta = 0.5$ moves $y$ from $0.374$ to $0.589$ and lowers $E$ from $0.196$ to
$0.085$.

The output formula $\delta_k = y_k - t_k$ was derived for identity outputs and squared loss. What
is $\delta$ for a sigmoid output trained with binary cross-entropy?

<details>
<summary><b>Answer</b></summary>

Also $y - t$. With $E_n = -\{t\log y + (1 - t)\log(1 - y)\}$ and $y = \sigma(a)$,

$$
\frac{\partial E_n}{\partial y} = -\frac{t}{y} + \frac{1 - t}{1 - y} = \frac{y - t}{y(1 - y)},
\qquad
\frac{\partial y}{\partial a} = \sigma'(a) = y(1 - y),
$$

and the product is $\delta = y - t$. The same holds for softmax outputs with the multi-class
cross-entropy, $\delta_k = y_k - t_k$, which is why the table's output activations are paired with
those losses. For logistic regression, where the "network" is a single unit with
$z_i = x_i$, this gives $\partial E_n / \partial w_i = (y - t)\,x_i$: note 7's gradient
$-y_i x_i\,\sigma(-y_i\,w^{\mathsf T}x_i)$, rewritten for $\{0, 1\}$ labels.

</details>

Nothing in the derivation used the network's layered shape: any DAG of differentiable units
works, processed in reverse order of the forward pass. The lecture adds that the same technique
computes other derivatives, such as the **Jacobian** (the derivatives of the outputs with
respect to the inputs) and the **Hessian** (the second derivatives of the error with respect to
the weights). Lab 6 (10/23) uses PyTorch's **autograd**, which records the computation graph of
any expression during the forward pass and runs exactly this backward pass over it.

## A network with this many weights will overfit: regularization

A network with tens of thousands of weights can fit its training set far too well, the
overfitting of note 6. The lecture gives three remedies.

### Weight decay

The first is note 5's ridge penalty, under the name the neural-network literature uses:

$$
\tilde E(w) = E(w) + \frac{\lambda}{2}\, w^{\mathsf T}w .
$$

Its gradient is $\nabla E + \lambda w$, so a gradient step becomes

$$
w \leftarrow w - \eta\big(\nabla E(w) + \lambda w\big) = (1 - \eta\lambda)\,w - \eta\,\nabla E(w):
$$

before following the loss, every weight shrinks by the factor $1 - \eta\lambda$, which is where
the name comes from. [Note 9](note.html?course=CSCI-UA-473&note=09-probabilistic-interpretation)'s
reading also carries over: the penalty is a Gaussian prior on the weights, and the minimizer is a
MAP estimate.

> **Beyond the lecture.** The lecture writes the penalty as $w^{\mathsf T}w$, with no
> regularization strength. Without a $\lambda$ there is nothing to tune, and the penalty's weight
> relative to $E$ would depend on how $E$ happens to be scaled. PRML's form is the one above.

Weight decay is a popular choice, but the lecture points out a flaw: it is not invariant to
rescaling or shifting the inputs or outputs. Take a network with sigmoid hidden units and a
linear output,

$$
z_j = \sigma\Big(\sum_i w_{ji}x_i + w_{j0}\Big), \qquad y_k = \sum_j w_{kj}z_j + w_{k0},
$$

and suppose the inputs are re-expressed in other units, $x_i \to a x_i + b$ (Fahrenheit for
Celsius, say). The same function of the original data is still available after the change,
using the first-layer weights

$$
w_{ji} \to \frac1a\, w_{ji}, \qquad w_{j0} \to w_{j0} - \frac{b}{a}\sum_i w_{ji} .
$$

Substituting confirms it: the new sum is
$\sum_i \frac{w_{ji}}{a}(a x_i + b) + w_{j0} - \frac{b}{a}\sum_i w_{ji} = \sum_i w_{ji}x_i + w_{j0}$,
the old one. So the transformed problem has an exactly equivalent solution. Weight decay does
not treat the two equally. It charges the rescaled first-layer weights $1/a^2$ times as much as
before, and it charges the shifted biases a different amount again, while the second-layer
weights cost what they did. The regularized fit therefore changes with the units the inputs
happen to be measured in. A similar argument applies to rescaling the outputs, $y_k \to c y_k + d$,
where the matching change multiplies the second-layer weights by $c$ and leaves the first layer alone.

The lecture's better regularizer gives each layer its own strength,

$$
\frac{\lambda_1}{2}\sum_{w \in \mathbb W_1} w^2 + \frac{\lambda_2}{2}\sum_{w \in \mathbb W_2} w^2,
$$

where $\mathbb W_1$ and $\mathbb W_2$ are the first- and second-layer weights. With separate
strengths, rescaling $\lambda_1$ (by $a^2$) undoes the effect of rescaling the inputs, and
rescaling $\lambda_2$ undoes the effect of rescaling the outputs.

> **Beyond the lecture.** The construction works only if the biases are left out of both
> sums, as PRML specifies: the shift $b$ moves the biases by an amount that no rescaling of
> $\lambda$ can compensate. The lecture's formula does not say which weights the sets contain.

### Early stopping

The second remedy uses note 6's validation set directly. Train with gradient descent, monitor the
error on a held-out validation set as training proceeds, and stop as soon as the validation error
starts to creep up. The lecture shows PRML's curves for a small regression problem over 50
iterations. Training error falls the whole time and levels off. Validation error falls with it at
first, reaches its minimum around iteration 28, and then rises slowly. The weights at the
minimum are the ones to keep.

Early stopping works because the weights start small and grow during training. Stopping early
keeps them closer to zero, which is a regularizer in the same spirit as weight decay: the number
of training iterations, times $\eta$, plays the role of $1/\lambda$.

### Dropout

The third remedy is **dropout**. At every training step, for each hidden unit, flip a biased coin
with probability $p$ of heads, and switch the unit off (set its output to 0) on heads. Each step
therefore trains a different thinned network, a random subset of the full one. No unit can rely on
any particular other unit being present, so the network cannot build fragile co-adapted
features, and the final network behaves like an average over the many thinned ones.

> **Beyond the lecture.** The lecture describes training only. At test time all units are kept,
> so a unit's input is larger on average than it was in training. The fix is to scale each unit's
> output by the keep probability $1 - p$ at test time or, equivalently, to divide the surviving
> units' outputs by $1 - p$ during training. PyTorch's `nn.Dropout(p)` does the latter, and does
> nothing once the model is put in evaluation mode with `model.eval()`. Conventions differ: here
> and in PyTorch $p$ is the probability of dropping a unit, while the original dropout paper
> (Srivastava et al. 2014) uses $p$ for the probability of *keeping* one.

## Practice

```artifact src=demos/practice-13.jsx math
```

---

> **About this note.** The lecture's outline has six parts: the motivation and history, the
> artificial neuron and its activation functions, the XOR problem, the multi-layer perceptron
> with its universal-approximation claim, training (losses and backpropagation), and
> regularization (weight decay, early stopping, dropout). The syllabus splits the material over
> 10/22 (motivation, perceptron, XOR, MLP, training) and 10/27 (backpropagation and
> regularization); this note covers the whole lecture. The network equations, the losses, the
> backpropagation derivation, the weight-decay invariance argument and the early-stopping curves
> are adapted from Bishop's PRML, chapter 5; the universal-approximation picture is from Russell
> and Norvig. Not covered: how to choose $M$ or the number of layers, initialization schemes and
> optimizers beyond plain gradient descent, all of which the lecture leaves to the labs. The
> worked numbers in the backpropagation figure were checked against finite differences.
>
> Next up: Lab 6 (10/23) codes autograd and an MLP on MNIST with stochastic, mini-batch and
> full-batch gradient descent and weight decay. The 10/27 lecture continues with backpropagation
> and regularization, covered above, and 10/29 turns to convolutional neural networks and
> backpropagation through them.
