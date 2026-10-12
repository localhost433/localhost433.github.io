---
title: "3 - Components of Learning & the Perceptron"
date: "2026-09-10"
---

## Roadmap

1. Components of a learning system: training data, hypothesis set, learning algorithm
2. A simple linear model: the Perceptron Learning Algorithm (PLA)
3. Paradigms of learning: supervised, unsupervised, self-supervised, reinforcement

## The credit card approval problem

*Slides 3-4.* A bank receives thousands of applications daily and wants two answers per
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

The bank's two questions differ in kind: approve-or-not is classification, the credit line is regression. Same customers, same features, different output space, so $\mathcal Y$ is a modeling choice and not a property of the world.

## Formalizing it

*Slides 5-6.* Let $\mathcal X$ be the entire space of inputs, potentially infinite and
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

Slide 6 caveats that this works *so long as the learned $g$ is faithful to $f$ on the training data*. That condition is the whole generalization problem; slides 44-54 return to it.

## Components of a learning system

*Slides 7-17,* built up incrementally. The same figure (adapted from *Learning from Data:
A Short Course*) is redrawn with one more box each pass. The figure replays that build and adds one thing the deck does not draw: a dashed boundary around what the algorithm can actually see.

```artifact src=demos/components-diagram.jsx static math
```

$\mathcal A$ sees $D$ and $\mathbb H$, never $f$. Everything it can know about $f$ arrives through $N$ samples, which makes the i.i.d. assumption load-bearing: it is what lets a finite $D$ say anything about unseen $\mathcal X$.

The chart never says what kind of object a hypothesis is. The course uses two pictures and switches between them without announcing it. The figure draws one example in both.

```artifact src=demos/hypothesis-space-two-views.jsx static math
```

Left: a hypothesis is a boundary on the input space and $\mathbb H$ is a family of boundaries. This is what "we use a linear model" means, and the perceptron update moves such a line.

Right: a hypothesis is a single point, $\mathbb H$ is the region those points fill, and choosing $g$ means choosing a coordinate. Every optimization argument assumes this reading, since "search $\mathbb H$ for the $h$ minimizing $E_{\text{in}}$" needs $\mathbb H$ to have a geometry. Parametric means the region has a fixed, finite number of coordinates.

Both pictures place $f$ *outside* $\mathbb H$ on purpose. Nothing promises $f \in \mathbb H$, and when it fails there is a floor on $E_{\text{out}}$ that no amount of data lowers. Slides 44-54 reach that floor from the No Free Lunch side; the next lecture's bias-variance decomposition measures it.

## Hypothesis space

*Slide 13.* The deck sorts hypothesis sets by whether the number of parameters of $h \in \mathbb H$ depends on the training set size $N$:

| Family | Parameter count | Examples |
|---|---|---|
| Parametric, linear | fixed, independent of $N$; output linear in the parameters | linear regression, linear classification, SVMs |
| Parametric, non-linear | fixed, independent of $N$; output non-linear in the parameters | neural networks, CNNs, random forests |
| Non-parametric | grows with $N$ | nearest neighbors, Parzen window classifiers |

The intuitive reading of "non-parametric" is wrong. It does not mean "no parameters"; it means the parameter count grows with the data. Nearest neighbors stores the training set, so its description length is $O(N)$. A true/false question is easy to build from this inversion.

Also, "linear model" means linear *in the parameters*, not in the inputs. That is what makes basis expansion legal later without leaving the linear family.

## Representing data

*Slide 18.* Let $\mathcal X \subset \mathbb R^d$. Coordinates of $x = [x_1,\dots,x_d]$
correspond to different attributes (income, age, debt). Attributes come in two kinds:

- Continuous: income, debt-to-income ratio, FICO score.
- Categorical: gender, occupation type.

Categorical attributes get a **one-hot** encoding, the deck's example being education:

| Level | Encoding |
|---|---|
| High School | `1 0 0 0 0` |
| Undergraduate | `0 1 0 0 0` |
| Masters | `0 0 1 0 0` |
| PhD | `0 0 0 1 0` |
| Post-doc | `0 0 0 0 1` |

The output space is $\mathcal Y = \{+1,-1\}$ for the yes/no decision.

One-hot is used instead of integer coding (High School = 1, ..., Post-doc = 5) because a
linear model reads integer codes as an ordered, evenly spaced scale. That asserts the gap
between High School and Undergraduate equals the gap between PhD and Post-doc, and that
Masters = 3 is three times High School = 1. One-hot gives each level its own parameter
instead, at the cost of growing $d$.

## A simple learning model

*Slides 19-24.* Take $\mathbb H$ to be all linear functions,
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

This model is called the Perceptron. Geometrically (slide 25) the equation
$w^{\mathsf T}x + b = 0$ is a hyperplane, $w$ is its normal, and the two classes are the
two sides.

## Bias absorption

*Slide 27.* The bias is folded into the weight vector by prepending a constant 1 to every
input:
$$
h(x) = \operatorname{sign}(w^{\mathsf T}x),
\qquad
w = [b, w_1, w_2, \dots, w_d],
\qquad
x = [1, x_1, x_2, \dots, x_d].
$$

This is legitimate because $w^{\mathsf T}x = b \cdot 1 + \sum_i w_i x_i$ reproduces the
previous expression exactly. From here on $w_0 = b$, $x_0 = 1$, and $d$ counts the original features, so the vectors have $d+1$ entries. The payoff is that the update rule below has no special case
for $b$: the bias is learned by the same line of code as every weight. The cost is that
the input space is now $d+1$ dimensional, and the separating surface in that space passes
through the origin.

In the figure, start at $b = 0$: the plane is forced through the origin, so its trace on the shelf passes through $(0,0)$ and misclassifies three points. Press *Set b = 0.9* and the trace shifts off the origin to separate all 12.

```artifact src=demos/bias-absorption-3d.jsx
```

## The Perceptron Learning Algorithm

*Slides 26-43,* built one line at a time. The complete algorithm:

> Let $w(t)$ be the weight vector at iteration $t$. Initialize $t = 0$.
> Repeat until no example is misclassified (convergence):
> - Pick a random example $(x(t), y(t))$ from $D$ that is misclassified.
> - If $y(t) = +1$ and $w(t)^{\mathsf T}x(t) < 0$, update $w(t+1) \leftarrow w(t) + x(t)$.
> - If $y(t) = -1$ and $w(t)^{\mathsf T}x(t) > 0$, update $w(t+1) \leftarrow w(t) - x(t)$.

The two cases collapse into one line (slide 42):
$$
\boxed{\,w(t+1) \leftarrow w(t) + y(t)\,x(t)\,}
$$

Step through the update in the figure and watch what changes. The small hollow
markers are a held-out set drawn from the same hidden rule, which the algorithm never sees.

```artifact src=demos/perceptron-2d.jsx
```

The controls support three experiments, each a quiz question in disguise:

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

The deck calls the final hypothesis at convergence "the $g$ that best approximates $f$". Read it as "the $g$ this run returns": PLA stops at the *first* separator it reaches and never compares separators, so "best" only means "consistent with every training point". Slide 43 states the guarantee: if the data is linearly separable, the algorithm finds a separating hyperplane.

### Why the update helps

The four-line argument behind the update. Take a misclassified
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

Worked check. Take $w = [0,-1,0]$ and the example $x = [1,2,1]$, $y = +1$. The score is $w^{\mathsf T}x = -2 < 0$, so it is misclassified. The update gives $w = w + x = [1,1,1]$, and the new score is $4 = -2 + \lVert x\rVert^2$ with $\lVert x\rVert^2 = 6$. One step flipped the sign.

The argument does not establish two things, and both are quiz-shaped:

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

## Generalization needs assumptions: inductive bias and No Free Lunch

*Slides 44-54.* The chain of reasoning, in the order the deck builds it:

1. The actual target $f$ is unknown.
2. We only approximated it with $g$ by looking at the limited data $D$.
3. So what guarantee is there that $g$ is a good approximation of $f$ and will work on
   unseen examples?
4. Probability will come to the rescue. The deck defers this to the next lecture.
5. We have to make additional assumptions about what kinds of functions to consider: we
   must posit structure that exists in both the data we have seen and the data we have not.
   This is **inductive bias**.
6. There is no "general inductive bias" that is the right one across all universes.
7. No Free Lunch Theorem: for any set of target functions on which an inductive bias
   works well, it will work badly on the complement of that set.
8. There is no machine learning without assumptions.

The step from 5 to 7 is the point. Restricting $\mathbb H$ looks like a convenience (linear models are easy to fit), but No Free Lunch shows it is what lets finite data say anything about unseen inputs, and that no restriction is universally correct. The hypothesis set is the assumption itself, and every later method is a different bet about the world's structure.

The figure makes this concrete on the smallest interesting input space, $\{0,1\}^3$. It
has eight possible inputs and so $2^8 = 256$ possible targets, and a training set is the
subset of corners whose labels you have been told. It opens with four corners labelled and
the hypothesis set restricted to linear thresholds, a bias that suits the target it is
aimed at: three of the four unseen corners come out right, an off-training error of $0.25$
against $0.50$ for a coin.

Two switches are worth throwing, in this order:

1. *Hypothesis set → All 256 functions.* Every unseen corner drops to a vote of exactly
   $0.50$ and the off-training error becomes exactly $0.50$. This holds for any sample: for every surviving hypothesis that says $+1$ at an unlabelled corner there is another, equally consistent, that says $-1$. More labels only remove hypotheses in matched pairs. An unrestricted $\mathbb H$ says nothing about what it was not shown.
2. *Target → Parity of bits*, with linear thresholds still selected. Now the bias is
   decisive and *wrong*: all four unseen corners are predicted, and all four are wrong,
   an off-training error of $1.00$, worse than the coin.

Together, those two states are the theorem. A hypothesis set must be restricted before it can generalize at all, and any restriction that beats chance on one set of targets loses to chance on the complement. The training data cannot tell you which case you are in.

```artifact src=demos/nfl-boolean-cube.jsx
```

## Learning paradigms

*Slides 55-67.*

```artifact src=demos/paradigms-tree.jsx static
```

Details the figure leaves out:

- Supervised learning has two named variants (slides 56-57), and they differ in *when*
  the labels arrive rather than where they come from. In online learning, examples arrive
  one at a time in a stream, such as news or stock prices, instead of all upfront. In
  active learning, labels are expensive and there is a budget, so the algorithm chooses
  which examples to ask about.
- Unsupervised learning (slides 58-62) gets five slides because the deck wants three
  distinct uses on the record: clustering, embedding (images and words, with thousands of
  pixels reduced to a coordinate and similar inputs landing near each other), and topic
  modelling. The stated purpose is understanding the data and building concise
  representations of it, not prediction.
- Self-supervised learning (slide 64) turns on the word *indirect*. The labels are not
  absent but inferred from a property of the data that nobody annotated. The example is
  temporal correlation: frames near each other in a video show the same thing, so the
  video supervises itself.
- Transfer learning (slide 65) has an asymmetry worth remembering. The final task is the
  small one (Swedish Vallhunds) and the auxiliary task is the large one (cats versus
  dogs), and it is easy to get that backwards.
- Reinforcement learning (slides 66-67) is the only paradigm with no input-output pairs.
  The loop is environment, observation, action, $+/-$ reward, repeat. In the deck's
  example a toddler touches a hot cup: touching is a large negative reward, not touching a
  small one, and a few trials settle it.

The standard MCQ sorts a scenario by who or what is doing the supervising.

## Important questions in machine learning

*Slides 68-69.* The closing list, which doubles as the syllabus for the theory half. The course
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

Two experiments worth running in the figures:

- Perceptron, "Empty · click to add points". Place four points, two per class, and step
  until it converges. $y\,w^{\mathsf T}x$ climbs by $\|x\|^2$ on each update, yet the misclassified count sometimes goes *up*: convergence is not monotone.
- Cube, target "None". Clear the seeded sample and label corners one at a time under All 256 functions. "Consistent with D" halves on every label while "unseen vertices decided" stays at zero: the sample narrows $\mathbb H$ and does nothing for generalization. Switch to Linear threshold (104) with the same labels and the votes at unseen corners move off $0.50$. One label under all 256 functions leaves every other corner at $0.50$; the same label under the 104 moves its three neighbours to $0.63$. The data did not change; $\mathbb H$ did. (With *no* labels the 104 split 52/52 at every corner, since flipping every sign of a threshold function gives another threshold function.)

---

> Related: [note 00](note.html?course=CSCI-UA-473&note=00) carries the same setup further
> than the slides do, from the population objective as an integral, through the Monte
> Carlo approximation, to empirical risk minimization and regularization. The slides give
> the picture and note 00 gives the algebra.
