---
title: "3 - Components of Learning & the Perceptron"
date: "2026-09-10"
---

## What does a bank need to learn?

A bank receives thousands of applications daily and wants two answers per
application: whether to extend a card, and if so what the limit should be. It already has a
large customer base with age, gender, income, debt, credit scores, and many lifestyle attributes, and it knows whether and how much the bank made from each customer's card use.

The data table fixes the notation for the rest of the course:

- $x^i$: the input variables (*features*) of the $i$-th customer. The superscript indexes
  the example.
- $x^i_j$: the $j$-th feature of the $i$-th customer.
- $x^i = [x^i_1, x^i_2, \dots, x^i_d]$.
- $y^i$: the output variable (*label*) of the $i$-th customer. Continuous labels give
  regression, discrete labels give classification.
- $D = \{(x^1,y^1), (x^2,y^2), \dots, (x^N,y^N)\}$: the input-output pairs, called
  *data points* or *examples*. The part of $D$ used to fit the model is the
  *training data*.

The bank's two questions differ in kind: approve-or-not is classification, the credit line is regression. Same customers, same features, different output space, so $\mathcal Y$ is a modeling choice, not a property of the world.

## What are we trying to find?

Let $\mathcal X$ be the entire space of inputs, potentially infinite and
very high-dimensional, and $\mathcal Y$ the entire space of outputs: $\{+1,-1\}$ for the
binary credit decision, the positive reals for the credit line.

Assume there exists a function, unknown to us,
$$
f : \mathcal X \to \mathcal Y,
$$
the *target function*, defining the true relationship between inputs and outputs. Then
the training data $D \subset \mathcal X \times \mathcal Y$ satisfies $y^i = f(x^i)$ for all
$i$.

We do not know $f$, so the goal of learning is to use $D$ to find a
$g : \mathcal X \to \mathcal Y$ that approximates $f$. Let $\mathbb H$ denote
the universe of functions within which we believe $g$ (and hence $f$) lies, the
*hypothesis set*. The learning algorithm chooses $g$ from $\mathbb H$, and the decision
for a new customer is $g$'s output.

This works *so long as the learned $g$ is faithful to $f$ on the training data*. That condition is the whole generalization problem, and the section on unseen data below returns to it.

## Components of a learning system

Click through the figure below one box at a time. The first caption asks what the bank has to go on, so answer it before pressing Next, and at the last step look at what lies outside the dashed boundary.

```artifact src=demos/components-diagram.jsx math
```

The lecture builds this figure (adapted from *Learning from Data:
A Short Course*) incrementally, adding one box each pass: target function $f$, training data $D$ (assumed independent and identically distributed, i.i.d.), hypothesis set $\mathbb H$, learning algorithm $\mathcal A$, final hypothesis $g$. The figure replays that build and adds one thing the original does not draw: a dashed boundary around what the algorithm can actually see.

### The target $f$

The first box is the unknown target function, the true relationship between a customer's characteristics and the amount of money the bank can make from them: the ideal credit approval formula.

### The data $D$

The second box is the training data, the historical records of current customers. It is the only window into the ideal credit approval formula. Data points are typically assumed to be **i.i.d.**, independent and identically distributed.

### The hypothesis set $\mathbb H$

The third box is the family of functions you believe will best approximate the unknown $f$, the set of candidate predictive functions.

### Parametric or not?

Hypothesis sets can be sorted into parametric and non-parametric families. What does "non-parametric" mean?

<details>
<summary><b>Answer</b></summary>

It does not mean "no parameters". It means the parameter count of $h \in \mathbb H$ grows with the training set size $N$. Nearest neighbors stores the training set, so its description length is $O(N)$. A true/false question is easy to build from this inversion.

</details>

The families, sorted by whether the number of parameters depends on $N$:

| Family | Parameter count | Examples |
|---|---|---|
| Parametric, linear | fixed, independent of $N$; output linear in the parameters | linear regression, linear classification, SVMs |
| Parametric, non-linear | fixed, independent of $N$; output non-linear in the parameters | neural networks, CNNs, random forests |
| Non-parametric | grows with $N$ | nearest neighbors, Parzen window classifiers |

"Linear model" means linear *in the parameters*, not in the inputs. That is what makes basis expansion legal later without leaving the linear family.

### Is a hypothesis a boundary or a point?

The figure never says what kind of object a hypothesis is. The course uses two pictures and switches between them without announcing it. The figure draws one example in both. Find the blue line $g$ on the left, then find where that same hypothesis sits on the right, and ask where the target $f$ ends up in each panel.

```artifact src=demos/hypothesis-space-two-views.jsx static math
```

Left: a hypothesis is a boundary on the input space and $\mathbb H$ is a family of boundaries. This is what "we use a linear model" means, and the perceptron update moves such a line.

Right: a hypothesis is a single point, $\mathbb H$ is the region those points fill, and choosing $g$ means choosing a coordinate. Every optimization argument assumes this reading, since "search $\mathbb H$ for the $h$ minimizing the in-sample error $E_{\text{in}}$" needs $\mathbb H$ to have a geometry. Parametric means the region has a fixed, finite number of coordinates.

Both pictures place $f$ *outside* $\mathbb H$ on purpose. Nothing promises $f \in \mathbb H$, and when it fails there is a floor on the out-of-sample error $E_{\text{out}}$ that no amount of data lowers. The section on unseen data below reaches that floor from the other side; the next lecture's bias-variance decomposition measures it.

### The algorithm $\mathcal A$ and the final hypothesis $g$

The fourth box is the learning algorithm, which picks a final hypothesis $g \approx f$ from $\mathbb H$: the learned credit approval function.

$\mathcal A$ sees $D$ and $\mathbb H$, never $f$, so the i.i.d. assumption is what lets a finite $D$ say anything about unseen $\mathcal X$.

## Representing data as vectors

Let $\mathcal X \subset \mathbb R^d$. Coordinates of $x = [x_1,\dots,x_d]$
correspond to different attributes (income, age, debt). Attributes come in two kinds:

- Continuous: income, debt-to-income ratio, FICO score.
- Categorical: gender, occupation type.

Categorical attributes get a **one-hot** encoding, for example education:

| Level | Encoding |
|---|---|
| High School | `1 0 0 0 0` |
| Undergraduate | `0 1 0 0 0` |
| Masters | `0 0 1 0 0` |
| PhD | `0 0 0 1 0` |
| Post-doc | `0 0 0 0 1` |

The output space is $\mathcal Y = \{+1,-1\}$ for the yes/no decision.

Why not code the levels as integers instead (High School = 1, ..., Post-doc = 5)?

<details>
<summary><b>Answer</b></summary>

A linear model reads integer codes as an ordered, evenly spaced scale. That asserts the gap
between High School and Undergraduate equals the gap between PhD and Post-doc, and that
Masters = 3 is three times High School = 1. One-hot gives each level its own parameter
instead, at the cost of growing $d$.

</details>

## A simple model: linear functions

Take $\mathbb H$ to be all linear functions,
$$
h_w(x) = w^{\mathsf T}x = \sum_{i=1}^{d} w_i x_i,
\qquad w = [w_1, \dots, w_d] \in \mathbb R^d.
$$

Each setting of $w$ *is* one hypothesis $h_w \in \mathbb H$. The weight vector and the
hypothesis are the same object, so "searching $\mathbb H$" and "optimizing over $w$" mean
the same thing. The weighted attributes combine into a **score** for a data
point.

The decision rule, with a threshold $\mathrm{th}$: approve when the score $\sum_i w_i x_i$ exceeds it, reject when it falls below. Moving the threshold across the inequality and writing $b = -\mathrm{th}$ (the **bias**) gives
$$
h(x) = \operatorname{sign}\!\left(\sum_{i=1}^{d} w_i x_i + b\right),
\qquad \operatorname{sign}(s) = +1 \text{ if } s > 0,\ -1 \text{ if } s < 0,
$$
with $h(x) = +1 \Rightarrow$ approve credit and $h(x) = -1 \Rightarrow$ reject.

This model is called the Perceptron. Geometrically the equation
$w^{\mathsf T}x + b = 0$ is a hyperplane, $w$ is its normal, and the two classes are the
two sides.

## Bias absorption

The bias is folded into the weight vector by prepending a constant 1 to every
input:
$$
h(x) = \operatorname{sign}(w^{\mathsf T}x),
\qquad
w = [b, w_1, w_2, \dots, w_d],
\qquad
x = [1, x_1, x_2, \dots, x_d].
$$

The figure lifts 12 two-dimensional points onto the shelf $x_0 = 1$ and cuts them with a plane through the origin, whose trace on the shelf is the 2D boundary. It starts at $b = 0$, so count the ringed points, then drag $b$ upward and watch the heavy line on the shelf leave $(0,0)$ while the blue plane stays pinned to the origin.

```artifact src=demos/bias-absorption-3d.jsx
```

This is legitimate because $w^{\mathsf T}x = b \cdot 1 + \sum_i w_i x_i$ reproduces the
previous expression exactly. From here on $w_0 = b$, $x_0 = 1$, and $d$ counts the original features, so the vectors have $d+1$ entries. The payoff is that the update rule below has no special case
for $b$: the bias is learned by the same line of code as every weight. The cost is that
the input space is now $d+1$ dimensional, and the separating surface in that space passes
through the origin.

At $b = 0$ the plane is forced through the origin, so its trace on the shelf passes through $(0,0)$ and misclassifies three points. Press *Set b = 0.9* and the trace shifts off the origin to separate all 12. With $w_1 = 0.8$ and $w_2 = -1$ held fixed, every $b$ from 0.6 to 1.3 separates the 12 points.

## The perceptron learning algorithm

The Perceptron Learning Algorithm, in full:

> Let $w(t)$ be the weight vector at iteration $t$. Initialize $t = 0$.
> Repeat until no example is misclassified (convergence):
> - Pick a random example $(x(t), y(t))$ from $D$ that is misclassified.
> - If $y(t) = +1$ and $w(t)^{\mathsf T}x(t) < 0$, update $w(t+1) \leftarrow w(t) + x(t)$.
> - If $y(t) = -1$ and $w(t)^{\mathsf T}x(t) > 0$, update $w(t+1) \leftarrow w(t) - x(t)$.

The two cases collapse into one line:
$$
\boxed{\,w(t+1) \leftarrow w(t) + y(t)\,x(t)\,}
$$

Before the proof below, press *Step* a dozen times from $w = 0$ on the separable data and read the "increase" line under the plot: each update raises $y\,w^{\mathsf T}x$ on the point it used by an amount you can name. The small hollow
markers are a held-out set drawn from the same hidden rule, which the algorithm never sees.

```artifact src=demos/perceptron-2d.jsx
```

The controls support three experiments:

- *Random start w*, then run to convergence twice. Both runs end at zero training error
  (the stopping condition guarantees it), but the two lines differ, and the held-out error
  tells them apart. Equal performance on $D$ does not mean equal performance off it.
- *Inputs ×2*, with *Lowest index* picking so the run is deterministic. Compare the update
  count against the unscaled run from the same start. For a perceptron through the origin
  starting at $w = 0$, the count is identical: $w$ after $t$ updates is exactly
  doubled, so every $\operatorname{sign}(w^{\mathsf T}x)$ is unchanged and the same
  mistakes occur in the same order. With the bias absorbed as an unscaled $x_0 = 1$ that
  argument breaks and the count usually shifts.
- *Non-separable*, then run. The misclassified count never reaches zero and the curve
  shows no trend. A run that never stops is the only symptom PLA gives of
  non-separability.

> **Beyond the lecture.** The lecture calls the final hypothesis at convergence "the $g$ that best approximates $f$". That overstates it: PLA stops at the *first* separator it reaches and never compares separators, so the correct reading is "the $g$ this run returns", and "best" only means "consistent with every training point".

The lecture states the guarantee (proved separately): if the data is linearly separable, the algorithm finds a separating hyperplane.

### Why does the update help?

Take a misclassified
$(x(t), y(t))$, apply one step, and read the signed margin $y\,w^{\mathsf T}x$ line by
line:

$$
\begin{aligned}
y(t)\,w(t+1)^{\mathsf T}x(t)
  &= y(t)\big(w(t) + y(t)x(t)\big)^{\mathsf T}x(t)
     && \text{substitute the update} \\[2pt]
  &= y(t)\,w(t)^{\mathsf T}x(t) \;+\; y(t)^2\,x(t)^{\mathsf T}x(t)
     && \text{expand} \\[2pt]
  &= y(t)\,w(t)^{\mathsf T}x(t) \;+\; \lVert x(t)\rVert^2
     && y(t)^2 = 1 \text{ since } y(t) \in \{+1,-1\} \\[2pt]
  &> y(t)\,w(t)^{\mathsf T}x(t)
     && \lVert x(t)\rVert^2 > 0 \text{ for any nonzero input.}
\end{aligned}
$$

The quantity $y\,w^{\mathsf T}x$ is positive exactly when the example is classified
correctly, so one update strictly increases the margin *on the example it was applied to*.

As a check, take $w = [0,-1,0]$ and the example $x = [1,2,1]$, $y = +1$. The score is $w^{\mathsf T}x = -2 < 0$, so it is misclassified. The update gives $w = w + x = [1,1,1]$, and the new score is $4 = -2 + \lVert x\rVert^2$ with $\lVert x\rVert^2 = 6$. One step flipped the sign.

The argument does not establish two things:

1. It says nothing about the other examples. An update that fixes $x(t)$ can break
   previously correct points. Convergence is not monotone in total error, and the proper
   convergence proof (Novikoff) bounds the number of updates rather than showing error
   decreases each step.
2. It says nothing about which separating hyperplane you get. Any of infinitely many
   satisfies the stopping condition, and PLA returns whichever it reaches first, so there
   is no notion of a best separator. That gap is what max-margin methods (SVMs, on
   the course map) exist to close.

If the data is not linearly separable, the stopping condition is never met and the loop
does not terminate.

## No Free Lunch: will this work on unseen data?

The reasoning runs in order:

1. The actual target $f$ is unknown.
2. We only approximated it with $g$ by looking at the limited data $D$.
3. So what guarantee is there that $g$ is a good approximation of $f$ and will work on
   unseen examples?
4. Probability will come to the rescue. That is deferred to the next lecture.
5. We have to make additional assumptions about what kinds of functions to consider: we
   must posit structure that exists in both the data we have seen and the data we have not.
   This is **inductive bias**.
6. There is no "general inductive bias" that is the right one across all universes.
7. No Free Lunch Theorem: for any set of target functions on which an inductive bias
   works well, it will work badly on the complement of that set.
8. There is no machine learning without assumptions.

The figure below makes this concrete on the smallest interesting input space, $\{0,1\}^3$. It
has eight possible inputs and so $2^8 = 256$ possible targets, and a training set is the
subset of corners whose labels you have been told. It opens with four corners labelled and
the hypothesis set restricted to linear thresholds, a bias that suits the target it is
aimed at: three of the four unseen corners come out right, an off-training error of $0.25$
against $0.50$ for a coin. Two questions sit above the cube, the second appearing once you answer the first.
Make your guess on each before you read the explanation underneath.

```artifact src=demos/nfl-boolean-cube.jsx
```

The two answers, in the order the figure asks them:

1. *Hypothesis set → All 256 functions.* Every unseen corner drops to a vote of exactly
   $0.50$ and the off-training error becomes exactly $0.50$. This holds for any sample: for every surviving hypothesis that says $+1$ at an unlabelled corner there is another, equally consistent, that says $-1$. More labels only remove hypotheses in matched pairs. An unrestricted $\mathbb H$ says nothing about what it was not shown.
2. *Target → Parity of bits*, with linear thresholds still selected. Now the bias is
   decisive and *wrong*: all four unseen corners are predicted, and all four are wrong,
   an off-training error of $1.00$, worse than the coin.

Together, those two states are the theorem. A hypothesis set must be restricted before it can generalize at all, and any restriction that beats chance on one set of targets loses to chance on the complement. The training data cannot tell you which case you are in.

The step from 5 to 7 in the list is the point. Restricting $\mathbb H$ looks like a convenience (linear models are easy to fit), but No Free Lunch shows it is what lets finite data say anything about unseen inputs, and that no restriction is universally correct. The hypothesis set is the assumption itself, and every later method is a different bet about the world's structure.

## Learning paradigms

```artifact src=demos/paradigms-tree.jsx static
```

Details the figure leaves out:

- Supervised learning has two named variants, and they differ in *when*
  the labels arrive rather than where they come from. In online learning, examples arrive
  one at a time in a stream, such as news or stock prices, instead of all upfront. In
  active learning, labels are expensive and there is a budget, so the algorithm chooses
  which examples to ask about.
- Unsupervised learning has three distinct uses: clustering, embedding (images and words, with thousands of
  pixels reduced to a coordinate and similar inputs landing near each other), and topic
  modelling. The stated purpose is understanding the data and building concise
  representations of it, not prediction.
- Self-supervised learning turns on the word *indirect*. The labels are not
  absent but inferred from a property of the data that nobody annotated. The example is
  temporal correlation: frames near each other in a video show the same thing, so the
  video supervises itself.
- Transfer learning is asymmetric. The final task is the
  small one (Swedish Vallhunds) and the auxiliary task is the large one (cats versus
  dogs), and it is easy to get that backwards.
- Reinforcement learning is the only paradigm with no input-output pairs.
  The loop is environment, observation, action, $+/-$ reward, repeat. In the lecture's
  example a toddler touches a hot cup: touching is a large negative reward, not touching a
  small one, and a few trials settle it.

The standard MCQ sorts a scenario by who or what is doing the supervising.

## Important questions in machine learning

The closing list, which doubles as the syllabus for the theory half. The course
answers all of these:

- What data set to collect?
- What labels to collect?
- How to collect labels?
- What parametric function to choose to train?
- How to train the parameters of the function?
- How to know that the function has been trained?
- How to measure the usefulness of the trained function?
- What's the guarantee that a trained function that does well on the training data actually
  works on unseen data when deployed?

## Practice

```artifact src=demos/practice-03.jsx math
```

Two experiments to run in the figures above:

- Perceptron, "Empty · click to add points". Place four points, two per class, and step
  until it converges. $y\,w^{\mathsf T}x$ climbs by $\|x\|^2$ on each update, yet the misclassified count sometimes goes *up*: convergence is not monotone.
- Cube, target "None". Clear the seeded sample and label corners one at a time under All 256 functions. "Consistent with D" halves on every label while "unseen vertices decided" stays at zero: the sample narrows $\mathbb H$ and does nothing for generalization. Switch to Linear threshold (104) with the same labels and the votes at unseen corners move off $0.50$. One label under all 256 functions leaves every other corner at $0.50$; the same label under the 104 moves its three neighbours to $0.63$. The data did not change; $\mathbb H$ did. (With *no* labels the 104 split 52/52 at every corner, since flipping every sign of a threshold function gives another threshold function.)

---

> **About this note.** The lecture's outline has three parts: the components of a learning
> system (training data, hypothesis set, learning algorithm), a simple linear model (the
> Perceptron Learning Algorithm, PLA), and the paradigms of learning (supervised,
> unsupervised, self-supervised, reinforcement).
>
> Related: [note 00](note.html?course=CSCI-UA-473&note=00) carries the same setup further
> than this lecture does, from the population objective as an integral, through the Monte
> Carlo approximation, to empirical risk minimization and regularization. This note gives
> the picture and note 00 gives the algebra.
