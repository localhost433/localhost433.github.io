---
title: "9 - Probabilistic Interpretation 1: MAP & Bayesian Linear Regression"
date: "2026-10-06"
---

## Where do the probabilities come from?

The Bayes decision rule of
[note 7](note.html?course=CSCI-UA-473&note=07-linear-classification) starts from priors
$P(c_j)$ and class-conditional densities $P(x \mid c_j)$, and Bayes' rule turns them into the
posterior:

$$
P(c_j \mid \hat x) = \frac{P(\hat x \mid c_j)\,P(c_j)}{P(\hat x)}
\qquad
\text{(posterior = likelihood × prior / evidence)}.
$$

Choosing the class with the largest posterior minimizes the probability of error. With a
loss $\lambda(\alpha_i \mid c_j)$, choosing the action with the smallest conditional risk
$R(\alpha_i \mid x) = \sum_j \lambda(\alpha_i \mid c_j)\,P(c_j \mid x)$ minimizes the
overall risk, and no other rule does better. Note 7's Bayesian decision theory section has the
full treatment, including the cost-weighted threshold
$\theta^\ast = \lambda_{12}/(\lambda_{12} + \lambda_{21})$.

That rule takes its probabilities as given. Where they come from is the subject of this note,
and the first thing to settle is what a probability is.

## What does "probability" mean?

Flip a coin three times and see three heads. What is the probability of tails?

<details>
<summary><b>Answer</b></summary>

It depends on who is asked. A reading that takes probability to be a long-run frequency gets
a tails frequency of $0/3 = 0$, which rules tails out entirely. A reading
that takes probability to be a degree of belief can start from an opinion about coins (most
are close to fair) and let three flips adjust it, so tails stays possible.
The lecture says the two readings "differ more
starkly when the frequency of the events is low".

</details>

The two readings in a table:

| | Frequentist | Bayesian |
|---|---|---|
| A probability is | the long-run relative frequency of an event | a degree of confidence or belief that it occurs |
| It comes from | many trials of the same experiment | the data plus a prior, which can be subjective |
| Example | flip a coin $N$ times and count | assume the errors in a program are Poisson |

They also disagree about what is random:

| | Frequentist | Bayesian |
|---|---|---|
| The data $D$ | a random sample from $P(x, y)$: **uncertain** | given and complete: **fixed** |
| The parameters $\theta$ | fixed but unknown | a **random variable** with a distribution |
| The goal | the single $\theta$ that best explains $D$ | the distribution over $\theta$ |
| The tool | maximum likelihood | the posterior $P(\theta \mid D)$ |

The frequentist tool is the one used since L5:

$$
\theta^\ast = \arg\max_\theta \prod_{i=1}^{N} P(y_i \mid x_i;\, \theta).
$$

Least squares in [L5](note.html?course=CSCI-UA-473&note=05-linear-regression) and
cross-entropy in [L7](note.html?course=CSCI-UA-473&note=07-linear-classification) both
come from this formula. The same split explains a remark in
[L4](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning). Hoeffding is a
frequentist statement, with the sample random and $\mu$ fixed, so reading it as "$\mu$ has a
95% chance of lying near $\nu$" is a Bayesian reading that Hoeffding does not support.

## Bayesian parameter estimation: what if the parameters are random too?

A Bayesian starts with a **prior** $P(\theta)$, which encodes what you know about the
parameters before seeing data. Bayes' theorem turns it into the **posterior**:

$$
P(\theta \mid D) = \frac{P(D \mid \theta)\,P(\theta)}{P(D)}
= \frac{\Big[\prod_{i=1}^{N} P(y_i \mid x_i, \theta)\Big]\,P(\theta)}{\displaystyle\int_\theta \Big[\prod_{i=1}^{N} P(y_i \mid x_i, \theta)\Big]\,P(\theta)\,d\theta} .
$$

The numerator is likelihood times prior. The denominator, the **evidence**, is the
numerator integrated over every $\theta$. It is often called intractable. That is true in
general, and for logistic regression, but both examples below have it in
closed form. Finding the *best* $\theta$ never needs it, since it does not depend on
$\theta$, so a posterior is often written only up to a constant, with $\propto$.

### Example: a biased coin

100 flips give $N_H = 55$ heads and $N_T = 45$ tails. What is the probability
that the next flip is heads?

Model each flip as an independent Bernoulli($\theta$) draw. The likelihood is

$$
P(D \mid \theta) = \theta^{N_H}(1 - \theta)^{N_T}.
$$

For the prior, take a **Beta** distribution:

$$
P(\theta;\, a, b) = \frac{\Gamma(a + b)}{\Gamma(a)\,\Gamma(b)}\,\theta^{a-1}(1 - \theta)^{b-1} \ \propto\ \theta^{a-1}(1 - \theta)^{b-1}.
$$

Multiply them:

$$
P(\theta \mid D) \ \propto\ \theta^{N_H}(1 - \theta)^{N_T}\cdot\theta^{a-1}(1 - \theta)^{b-1}
= \theta^{N_H + a - 1}(1 - \theta)^{N_T + b - 1}.
$$

That is $\text{Beta}(N_H + a,\ N_T + b)$. Prior and posterior are both Betas, so the
normalizing constant can be read off the Beta formula and the "intractable" integral is
never computed. This property is called **conjugacy**: the Beta prior is conjugate to the
Bernoulli likelihood. The prior's $a$ and $b$ act like **pseudo-counts**, as if you had
already seen $a - 1$ heads and $b - 1$ tails before flipping.

The figure opens on three heads and no tails under Beta(2, 2). Before reading the estimates
off the posterior, raise the prior from Beta(2, 2) to Beta(20, 20) and see how far three
flips can move the peak of the posterior (the MAP, defined below).

```artifact src=demos/beta-coin.jsx
```

Three numbers can be read off the posterior to answer the question:

| Estimate | Formula | $a = b = 1$ (uniform) | $a = b = 2$ |
|---|---|---|---|
| MLE (peak of the likelihood) | $\dfrac{N_H}{N}$ | 0.550 | 0.550 |
| MAP (peak of the posterior) | $\dfrac{N_H + a - 1}{N + a + b - 2}$ | 0.550 | 0.549 |
| Posterior mean $= P(\text{next is heads} \mid D)$ | $\dfrac{N_H + a}{N + a + b}$ | $\tfrac{56}{102} \approx 0.549$ | $\tfrac{57}{104} \approx 0.548$ |

The last row is the answer. The probability that the next flip is heads averages $\theta$
over the posterior:
$P(\text{heads} \mid D) = \int_0^1 \theta\,P(\theta \mid D)\,d\theta$, the mean of the Beta.
It is the predictive integral of the next section in closed form. With 100 flips the
three estimates agree to two decimal places; with three flips they do not, as the figure
showed.

Three cases to try:

- **Three heads, no tails.** The MLE is 1, so it says tails is impossible. Under
  Beta(2, 2), the MAP is $4/5 = 0.8$ and the predictive is $5/7 \approx 0.71$. This is the
  case behind the three-flip question above. Under Beta(20, 20) the same data moves the MAP
  only to $22/41 \approx 0.54$.
- **Uniform prior.** The MAP lands exactly on the MLE, and the posterior is the
  likelihood rescaled (the MAP section below explains why).
- **More data.** Push heads and tails toward 100 under Beta(20, 20). The posterior narrows
  and moves from the prior to the likelihood.

## What does the posterior predict?

For a new input $x^0$, the Bayesian answer is a distribution over $y^0$, the
**posterior predictive**. Average the model's prediction over every $\theta$, weighting each
by how plausible the data made it:

$$
P(y^0 \mid x^0, D) = \int_\theta P(y^0 \mid x^0, \theta)\,P(\theta \mid D)\,d\theta .
$$

For logistic regression, $P(y^0 \mid x^0, \theta)$ is a sigmoid, so the integrand is a
sigmoid times a posterior that has no closed form, and the integral cannot be done by hand.

There are two ways out:

1. **Pick the model so the integral is analytic.** The coin above is one such case.
   Bayesian linear regression, at the end of this note, is another.
2. **Don't integrate.** Replace the whole posterior with its peak, $\theta_{\text{MAP}}$
   (the most probable $\theta$, defined in the next section), and predict with that one value:
   $\hat y^0 = \arg\max_y P(y \mid x^0;\, \theta = \theta_{\text{MAP}})$.

The second option discards the posterior's spread, which matters most where the posterior
is uncertain. Suppose $\theta^{\mathsf T}x^0$ has posterior mean $m = 2$. A plug-in
prediction gives $\sigma(2) = 0.88$. Should the answer averaged over an uncertain $\theta$
come out higher, the same, or lower?

<details>
<summary><b>Answer</b></summary>

Lower, and the more uncertain the lower. The sigmoid flattens away from 0, so averaging it
over an uncertain $\theta$ gives a less confident answer, pulled toward $\tfrac12$. If
$\theta^{\mathsf T}x^0$ has posterior mean $m$ and variance $s^2$, a good approximation (a
standard result beyond the lecture) is

$$
P(y^0 = +1 \mid x^0, D) \approx \sigma(\kappa\, m),
\qquad
\kappa = \Big(1 + \frac{\pi s^2}{8}\Big)^{-1/2} < 1 .
$$

At $m = 2$ the plug-in answer is $\sigma(2) = 0.88$. With $s = 1$ the averaged answer is
0.84, and with $s = 3$ it is 0.72. Inputs far from the training data have large $s$, so
their predictions move toward $\tfrac12$, while a plug-in estimate reports the same
confidence whatever $s$ is.

</details>

> **Beyond the lecture.** The lecture writes the model's prediction as
> $P(y^0 \mid x^0, \theta) = h_\theta(x^0) = 1/(1 + e^{-\theta^{\mathsf T}x^0})$, with no label in
> the formula. With L7's $\pm 1$ labels, that is $P(y^0 = +1 \mid x^0, \theta)$. The general
> form is $\sigma(y^0\,\theta^{\mathsf T}x^0)$.

## MAP: keeping only the peak of the posterior

The MAP estimate is the $\theta$ at the posterior's peak:

$$
\theta_{\text{MAP}} = \arg\max_\theta P(\theta \mid D)
= \arg\max_\theta \frac{P(D \mid \theta)\,P(\theta)}{P(D)}
= \arg\max_\theta \prod_{i=1}^{N} P(y_i \mid x_i, \theta)\cdot P(\theta).
$$

The second equality drops $P(D)$ because it does not depend on $\theta$, and dividing by a
positive constant does not move the maximum. Take logs, and MAP is MLE with one extra term:

$$
\theta_{\text{MAP}} = \arg\max_\theta \Big[\underbrace{\sum_{i=1}^{N} \log P(y_i \mid x_i, \theta)}_{\text{MLE's objective}} + \underbrace{\log P(\theta)}_{\text{prior}}\Big].
$$

The lecture calls MAP "very similar to MLE, but with an additional prior term". Two
consequences:

- **A uniform prior gives MAP = MLE.** Where $P(\theta)$ is constant, $\log P(\theta)$ is
  constant and drops out. It holds as long as the prior's support contains the MLE. The
  coin under Beta(1, 1) is an example.
- **The prior's shape picks the regularizer.** A Gaussian prior gives an $L_2$ penalty,
  derived below. A Laplace prior, $P(\theta) \propto e^{-\lvert\theta\rvert/b}$, gives an
  $L_1$ penalty: the lasso. (The Laplace case is beyond the lecture.)

MAP is also [L0](note.html?course=CSCI-UA-473&note=00)'s regularized ERM: negate the bracket and the
first term is a training loss, the second a regularizer, with $-\log P(\theta)$ playing the
role of $\lambda\,C(M)$.

## Bayesian linear regression

Taking logs of the posterior splits the work into two pieces:

$$
\log P(\theta \mid D) = \log P(\theta) + \log P(D \mid \theta) + \text{const},
$$

with the constant being $-\log P(D)$. That leaves two things to choose: a likelihood and a
prior.

### The likelihood

The noise model is [L5](note.html?course=CSCI-UA-473&note=05-linear-regression)'s
noisy target again: $y_i = \theta^{\mathsf T}x_i + \epsilon_i$ with independent
$\epsilon_i \sim \mathcal N(0, \sigma^2)$, so
$P(y_i \mid x_i;\, \theta) = \mathcal N(y_i;\, \theta^{\mathsf T}x_i, \sigma^2)$. Picture
a regression line with a small Gaussian hanging off it at each $x$. The
log-likelihood of the data is

$$
\log P(D \mid \theta) = \sum_{i=1}^{N} \log\left[\frac{1}{\sqrt{2\pi}\,\sigma}\exp\left(-\frac{(y_i - \theta^{\mathsf T}x_i)^2}{2\sigma^2}\right)\right]
= -\frac{1}{2\sigma^2}\sum_{i=1}^{N}(y_i - \theta^{\mathsf T}x_i)^2 + \text{const}.
$$

Maximizing it minimizes the sum of squared residuals, so **MLE under Gaussian noise is
least squares**. L5's squared error gets a probabilistic justification from here.

In matrix form, with the **design matrix** $X \in \mathbb R^{N \times d}$ (one example per
row, as in L5) and $Y \in \mathbb R^N$,

$$
\log P(D \mid \theta) = -\frac{1}{2\sigma^2}\,\lVert Y - X\theta\rVert^2 + \text{const}.
$$

> **Beyond the lecture.** The lecture defines the log-likelihood as an average over examples
> and arrives at
> $\log P(D \mid \theta) = -\frac{1}{2N\sigma^2}\sum_{i=1}^{N}(y^i - \theta^{\mathsf T}x^i)^2 + \text{const}$,
> with a $\tfrac1N$ in front. That is an error: the log of a product of $N$ likelihoods is a
> sum, not an average. For the likelihood alone the $\tfrac1N$ is harmless. In a posterior it
> is not, because the prior term is not divided by $N$, so keeping it would make the prior
> $N$ times too strong. The matrix form that follows drops the $N$ without comment, and the
> later steps are correct without it.

> **Beyond the lecture.** The lecture's matrix form is
> $\log P(D \mid \theta) = -\frac{1}{2\sigma^2}(Y - \theta^{\mathsf T}X)^2 + \text{const}$, which
> stacks the examples as **columns**, $X = [x^1 \cdots x^N]$, with $Y = [y^1, \dots, y^N]$ a
> row vector. The posterior step that follows uses $X^{\mathsf T}X$ and $X^{\mathsf T}Y$, which
> only make sense with examples as rows, so the lecture switches convention midway. Below,
> examples are rows.

### The prior

Take a zero-mean Gaussian, $\theta \sim \mathcal N(0, S)$:

$$
\log P(\theta) = \log\left[\frac{1}{(2\pi)^{d/2}\lvert S\rvert^{1/2}}\exp\Big(-\tfrac12\,\theta^{\mathsf T}S^{-1}\theta\Big)\right]
= -\tfrac12\,\theta^{\mathsf T}S^{-1}\theta + \text{const}.
$$

### The posterior

Add the two:

$$
\log P(\theta \mid D) = -\tfrac12\,\theta^{\mathsf T}S^{-1}\theta - \frac{1}{2\sigma^2}\big(Y^{\mathsf T}Y - 2\,Y^{\mathsf T}X\theta + \theta^{\mathsf T}X^{\mathsf T}X\theta\big) + \text{const}.
$$

The right side is a quadratic in $\theta$ with a negative-definite leading term. Completing
the square puts it in the form $-\tfrac12(\theta - \mu)^{\mathsf T}\Sigma^{-1}(\theta - \mu) + \text{const}$,
and the exponential of that is a Gaussian density:

$$
P(\theta \mid D) = \mathcal N(\mu, \Sigma),
\qquad
\Sigma^{-1} = \sigma^{-2}X^{\mathsf T}X + S^{-1},
\qquad
\mu = \sigma^{-2}\,\Sigma\, X^{\mathsf T}Y .
$$

The prior was Gaussian and so is the posterior, which is conjugacy again, for this model.

To check $\mu$, set the gradient of the log posterior to zero:
$-S^{-1}\theta + \sigma^{-2}X^{\mathsf T}(Y - X\theta) = 0$, which gives
$(\sigma^{-2}X^{\mathsf T}X + S^{-1})\,\theta = \sigma^{-2}X^{\mathsf T}Y$, that is,
$\theta = \mu$. A Gaussian's peak is its mean, so $\mu$ is also $\theta_{\text{MAP}}$.

> **Beyond the lecture.** The lecture's completed-square line reads
> $-\tfrac12(w - \mu)^{\mathsf T}\Sigma^{-1}(w - \mu) + \text{const}$, with $w$ where $\theta$
> is meant.

### The MAP estimate

With an isotropic prior, $S = \tau^2 I$, the MAP is ridge regression. Multiply the normal
equations by $\sigma^2$:

$$
\theta_{\text{MAP}} = \mu = \Big(X^{\mathsf T}X + \frac{\sigma^2}{\tau^2}\,I\Big)^{-1}X^{\mathsf T}Y,
$$

which is [L5](note.html?course=CSCI-UA-473&note=05-linear-regression)'s
$\hat w_{\text{ridge}} = (X^{\mathsf T}X + \lambda I)^{-1}X^{\mathsf T}y$ with

$$
\lambda = \frac{\sigma^2}{\tau^2} = \frac{\text{noise variance}}{\text{prior variance}} .
$$

The ratio behaves as expected:

- **Small $\tau^2$** (confident prior): $\lambda$ large, more shrinkage toward 0.
- **Large $\sigma^2$** (noisy data): $\lambda$ large, the data is trusted less.
- **$\tau^2 \to \infty$** (flat prior): $\lambda \to 0$, and the MAP becomes least squares,
  the MLE.

The lecture does not make this connection. L5 writes the weights as $w$ and treats
$\lambda$ as a tuning parameter; here the weights are $\theta$ and $\lambda$ is a ratio of
two variances.

The Bayesian version also gives two things that ridge does not:

- **A covariance.** $\Sigma^{-1} = \sigma^{-2}\sum_i x_i x_i^{\mathsf T} + S^{-1}$, so each
  training point adds a positive semi-definite term to the precision, and the uncertainty
  in $\theta$ can only shrink as data arrive. The targets $y$ enter $\mu$ only, never
  $\Sigma$.
- **Error bars on predictions.** This model is option 1 above, where the predictive
  integral is analytic. Since $y^0 = \theta^{\mathsf T}x^0 + \epsilon$ with
  $\theta \sim \mathcal N(\mu, \Sigma)$,
  $$
  P(y^0 \mid x^0, D) = \mathcal N\big(\mu^{\mathsf T}x^0,\ \sigma^2 + x^{0\mathsf T}\Sigma\,x^0\big).
  $$
  The variance is the irreducible noise $\sigma^2$ plus the parameter uncertainty in the
  direction of $x^0$, and the second part grows for inputs unlike the training data.
  (A standard result beyond the lecture.)

## Which prior should we use?

A prior should encode what you know before seeing the data. There are three
kinds:

| Kind | What it does | Example |
|---|---|---|
| **Objective** | assumes little and lets the data dominate the posterior; **non-informative** priors are a subtype | uniform |
| **Subjective** | encodes domain or outside knowledge | Gaussian |
| **Conjugate** | gives a posterior in the same family as the prior, so the integrals are closed-form | Gaussian prior for linear regression |

The categories overlap: the Gaussian appears both as a subjective and as a conjugate example.
This note has two conjugate pairs, Beta-Bernoulli (the coin) and Gaussian-Gaussian (linear
regression). Conjugacy makes the algebra easy but says nothing about whether the prior fits
the problem.

## Practice

Questions keyed to the places this lecture is easiest to misread.

```artifact src=demos/practice-09.jsx math
```

---

> **About this note.** The lecture covers Bayesian decision theory, frequentist vs Bayesian,
> Bayesian parameter estimation, MAP, and Bayesian linear regression. No FML08 was posted: the
> syllabus puts error metrics on lecture 8 (10/01), so that lecture most likely continued
> FML07, and [note 7](note.html?course=CSCI-UA-473&note=07-linear-classification) covers it.
> The lecture opens by repeating that lecture's Bayesian decision theory word for word, so the
> opening of this note is a short recap and the new material starts at frequentist vs Bayesian.
> The syllabus also lists Bayesian logistic regression for 10/06, but the lecture never covers
> it; logistic regression appears only once, in the prediction section, as an integral that is
> hard to compute.
>
> Next up: Probabilistic interpretation 2 on 10/08 covers generative vs discriminative
> learning and naive Bayes:
> [note 10](note.html?course=CSCI-UA-473&note=10-generative-naive-bayes). Note 7's remark
> that logistic regression is the discriminative side of Bayesian decision theory is the
> starting point. Lab 4 on 10/09 revisits linear regression from a Bayesian perspective and
> builds a naive Bayes classifier.
