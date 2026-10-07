---
title: "9 - Probabilistic Interpretation 1: MAP & Bayesian Linear Regression"
date: "2026-10-06"
---

## Roadmap

*Slide 2.* The outline has five parts:

1. Bayesian decision theory
2. Frequentist vs Bayesian approach
3. Bayesian parameter estimation
4. Maximum a posteriori estimation
5. Bayesian linear regression

The file is FML09 because this is lecture 9. No FML08 was posted: the syllabus puts error
metrics on lecture 8 (10/01), so that lecture most likely continued FML07, and
[note 7](note.html?course=CSCI-UA-473&note=07-linear-classification) covers it.

Slides 3-7 repeat FML07's slides 36-40 word for word, so the recap below is short. Note 7's
[Bayesian decision theory](note.html?course=CSCI-UA-473&note=07-linear-classification)
section has the full treatment: priors, class-conditional densities, the posterior, the
minimum-error rule and conditional risk. New material starts at slide 9.

The syllabus lists five topics for 10/06: frequentist vs Bayesian, maximum likelihood
estimation, maximum a posteriori, Bayesian linear regression and Bayesian logistic
regression. The deck covers the first four. Logistic regression shows up only on
slide 15, as the example of an integral that is hard to compute. Lecture 10 (10/08) is
"Probabilistic interpretation 2": generative vs discriminative learning and naive Bayes.

## Recap: the decision rule

*Slides 3-7.* With priors $P(c_j)$ and class-conditional densities $P(x \mid c_j)$, Bayes'
rule gives the posterior

$$
P(c_j \mid \hat x) = \frac{P(\hat x \mid c_j)\,P(c_j)}{P(\hat x)}
\qquad
\text{(posterior = likelihood × prior / evidence)}.
$$

Choosing the class with the largest posterior minimizes the probability of error. With a
loss $\lambda(\alpha_i \mid c_j)$, choosing the action with the smallest conditional risk
$R(\alpha_i \mid x) = \sum_j \lambda(\alpha_i \mid c_j)\,P(c_j \mid x)$ minimizes the
overall risk, and no other rule does better. Note 7 derived the cost-weighted threshold
$\theta^\ast = \lambda_{12}/(\lambda_{12} + \lambda_{21})$ from this rule.

Slide 5 also asks where these probabilities come from, and slides 9-24 answer it.

## Frequentist vs Bayesian

*Slide 9.* The two readings of "probability":

| | Frequentist | Bayesian |
|---|---|---|
| A probability is | the long-run relative frequency of an event | a degree of confidence or belief that it occurs |
| It comes from | many trials of the same experiment | the data plus a prior, which can be subjective |
| Slide's example | flip a coin $N$ times and count | assume the errors in a program are Poisson |

The slide adds that the two "differ more starkly when the frequency of the events is
low". In the coin figure below, three flips that all land heads give a frequency that rules
out tails entirely.

*Slide 10.* What each school treats as random:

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
come from this formula.

The same split explains a remark in
[L4](note.html?course=CSCI-UA-473&note=04-feasibility-of-learning). Hoeffding is a
frequentist statement, with the sample random and $\mu$ fixed, so reading it as "$\mu$ has a
95% chance of lying near $\nu$" is a Bayesian reading that Hoeffding does not support.

## Bayesian parameter estimation

*Slide 12.* Start with a **prior** $P(\theta)$, which encodes what you know about the
parameters before seeing data. Bayes' theorem turns it into the **posterior**:

$$
P(\theta \mid D) = \frac{P(D \mid \theta)\,P(\theta)}{P(D)}
= \frac{\Big[\prod_{i=1}^{N} P(y_i \mid x_i, \theta)\Big]\,P(\theta)}{\displaystyle\int_\theta \Big[\prod_{i=1}^{N} P(y_i \mid x_i, \theta)\Big]\,P(\theta)\,d\theta} .
$$

The numerator is likelihood times prior. The denominator, the **evidence**, is the
numerator integrated over every $\theta$. The deck calls it intractable and says it is
rarely computed. It is intractable in general, and for logistic regression, but both of the
deck's own examples below have it in closed form. Finding the *best* $\theta$ never needs it
anyway, since it does not depend on $\theta$, so a posterior is often written only up to a
constant, with $\propto$.

### Example: a biased coin

*Slide 13.* 100 flips give $N_H = 55$ heads and $N_T = 45$ tails. What is the probability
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

That is $\text{Beta}(N_H + a,\ N_T + b)$. The prior was a Beta and the posterior is a Beta,
so the normalizing constant can be read off the Beta formula and the "intractable" integral
never has to be computed. Slide 24 gives this property a name: the Beta prior is
**conjugate** to the Bernoulli likelihood. The prior's $a$ and $b$ act like
**pseudo-counts**, as if you had already seen $a - 1$ heads and $b - 1$ tails before
flipping.

The slide stops at the posterior without answering its question. Three numbers can be read
off the posterior:

| Estimate | Formula | $a = b = 1$ (uniform) | $a = b = 2$ |
|---|---|---|---|
| MLE (peak of the likelihood) | $\dfrac{N_H}{N}$ | 0.550 | 0.550 |
| MAP (peak of the posterior) | $\dfrac{N_H + a - 1}{N + a + b - 2}$ | 0.550 | 0.549 |
| Posterior mean $= P(\text{next is heads} \mid D)$ | $\dfrac{N_H + a}{N + a + b}$ | $\tfrac{56}{102} \approx 0.549$ | $\tfrac{57}{104} \approx 0.548$ |

The last row is the answer. The probability that the next flip is heads averages $\theta$
over the posterior:
$P(\text{heads} \mid D) = \int_0^1 \theta\,P(\theta \mid D)\,d\theta$, which is the mean of
the Beta. It is slide 15's predictive integral (next section) in closed form. With 100 flips
the three estimates agree to two decimal places; with three flips they do not:

```artifact src=demos/beta-coin.jsx
```

What to try:

- **Three heads, no tails.** The MLE is 1, so it says tails is impossible. Under
  Beta(2, 2), the MAP is $4/5 = 0.8$ and the predictive is $5/7 \approx 0.71$. Slide 9's
  remark about rare events refers to this case.
- **Uniform prior.** The MAP lands exactly on the MLE, and the posterior is the
  likelihood rescaled (see the MAP section for why).
- **More data.** Push both sliders toward 100 under Beta(20, 20). The posterior narrows and
  moves from the prior to the likelihood.

## Prediction with Bayesian models

*Slide 15.* For a new input $x^0$, the Bayesian answer is a distribution over $y^0$, the
**posterior predictive**. Average the model's prediction over every $\theta$, weighting each
by how plausible the data made it:

$$
P(y^0 \mid x^0, D) = \int_\theta P(y^0 \mid x^0, \theta)\,P(\theta \mid D)\,d\theta .
$$

For logistic regression, $P(y^0 \mid x^0, \theta)$ is a sigmoid, so the integrand is a
sigmoid times a posterior that has no closed form, and the integral cannot be done by hand.
The slide writes $P(y^0 \mid x^0, \theta) = 1/(1 + e^{-\theta^{\mathsf T}x^0})$. With
L7's $\pm 1$ labels, that is $P(y^0 = +1 \mid x^0, \theta)$. The general form is
$\sigma(y^0\,\theta^{\mathsf T}x^0)$.

*Slide 16.* Two ways out:

1. **Pick the model so the integral is analytic.** The coin above is one such case.
   Bayesian linear regression, at the end of this note, is another.
2. **Don't integrate.** Replace the whole posterior with its peak, $\theta_{\text{MAP}}$, and
   predict with that one value:
   $\hat y^0 = \arg\max_y P(y \mid x^0;\, \theta = \theta_{\text{MAP}})$.

The second option discards the posterior's spread, which matters most where the posterior
is uncertain. A standard result the deck leaves out: averaging a sigmoid over an uncertain
$\theta$ pulls the probability toward $\tfrac12$. If $\theta^{\mathsf T}x^0$ has
posterior mean $m$ and variance $s^2$, a good approximation is

$$
P(y^0 = +1 \mid x^0, D) \approx \sigma(\kappa\, m),
\qquad
\kappa = \Big(1 + \frac{\pi s^2}{8}\Big)^{-1/2} < 1 .
$$

At $m = 2$ the plug-in answer is $\sigma(2) = 0.88$. With $s = 1$ the averaged answer is
0.84, and with $s = 3$ it is 0.72. Inputs far from the training data have large $s$, so
their predictions move toward $\tfrac12$, while a plug-in estimate reports the same
confidence whatever $s$ is.

## Maximum a posteriori (MAP)

*Slide 17.* The MAP estimate is the $\theta$ at the posterior's peak:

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

Slide 16 calls MAP "very similar to MLE, but with an additional prior term". It also
matches [L0](note.html?course=CSCI-UA-473&note=00)'s regularized ERM: negate the
bracket and the first term is a training loss and the second a regularizer:
$-\log P(\theta)$ plays the role of $\lambda\,C(M)$. Two consequences:

- **A uniform prior gives MAP = MLE.** Where $P(\theta)$ is constant, $\log P(\theta)$ is
  constant and drops out. It holds as long as the prior's support contains the MLE. The
  coin under Beta(1, 1) is an example.
- **The prior's shape picks the regularizer.** A Gaussian prior gives an $L_2$ penalty,
  derived below. A Laplace prior, $P(\theta) \propto e^{-\lvert\theta\rvert/b}$, gives an
  $L_1$ penalty: the lasso. (The Laplace case is not in the deck.)

## Bayesian linear regression

*Slide 19.* Taking logs of the posterior splits the work into two pieces:

$$
\log P(\theta \mid D) = \log P(\theta) + \log P(D \mid \theta) + \text{const},
$$

with the constant being $-\log P(D)$. That leaves two things to choose: a likelihood and a
prior.

### The likelihood

*Slides 20-21.* This is [L5](note.html?course=CSCI-UA-473&note=05-linear-regression)'s
noisy target again: $y_i = \theta^{\mathsf T}x_i + \epsilon_i$ with independent
$\epsilon_i \sim \mathcal N(0, \sigma^2)$, so
$P(y_i \mid x_i;\, \theta) = \mathcal N(y_i;\, \theta^{\mathsf T}x_i, \sigma^2)$. The picture
on slide 20 is a regression line with a small Gaussian hanging off it at each $x$. The
log-likelihood of the data is

$$
\log P(D \mid \theta) = \sum_{i=1}^{N} \log\left[\frac{1}{\sqrt{2\pi}\,\sigma}\exp\left(-\frac{(y_i - \theta^{\mathsf T}x_i)^2}{2\sigma^2}\right)\right]
= -\frac{1}{2\sigma^2}\sum_{i=1}^{N}(y_i - \theta^{\mathsf T}x_i)^2 + \text{const}.
$$

Maximizing it minimizes the sum of squared residuals, so **MLE under Gaussian noise is
least squares**. L5's squared error gets a probabilistic justification from here.

Slide 20 puts a $\tfrac1N$ in front of the sum, which gives $-\frac{1}{2N\sigma^2}$. The log
of a product of $N$ likelihoods is a sum, not an average. When maximizing the likelihood
alone, the $\tfrac1N$ is harmless. In a posterior it is not, because the prior term is not
divided by $N$, so keeping it would make the prior $N$ times too strong. Slide 21's matrix
form drops the $N$ without comment, and slides 21-23 are correct without it.

In matrix form, with the **design matrix** $X \in \mathbb R^{N \times d}$ (one example per
row, as in L5) and $Y \in \mathbb R^N$,

$$
\log P(D \mid \theta) = -\frac{1}{2\sigma^2}\,\lVert Y - X\theta\rVert^2 + \text{const}.
$$

Slide 21 instead stacks the examples as **columns**, $X = [x^1 \cdots x^N]$, and writes
$(Y - \theta^{\mathsf T}X)^2$ with $Y$ a row vector. Slide 23's $X^{\mathsf T}X$ and
$X^{\mathsf T}Y$ only make sense with examples as rows, so the deck switches convention
between the two slides. Below, examples are rows.

### The prior

*Slide 22.* Take a zero-mean Gaussian, $\theta \sim \mathcal N(0, S)$:

$$
\log P(\theta) = \log\left[\frac{1}{(2\pi)^{d/2}\lvert S\rvert^{1/2}}\exp\Big(-\tfrac12\,\theta^{\mathsf T}S^{-1}\theta\Big)\right]
= -\tfrac12\,\theta^{\mathsf T}S^{-1}\theta + \text{const}.
$$

### The posterior

*Slide 23.* Add the two:

$$
\log P(\theta \mid D) = -\tfrac12\,\theta^{\mathsf T}S^{-1}\theta - \frac{1}{2\sigma^2}\big(Y^{\mathsf T}Y - 2\,Y^{\mathsf T}X\theta + \theta^{\mathsf T}X^{\mathsf T}X\theta\big) + \text{const}.
$$

The right side is a quadratic in $\theta$ with a negative-definite leading term. Completing the square
puts it in the form $-\tfrac12(\theta - \mu)^{\mathsf T}\Sigma^{-1}(\theta - \mu) + \text{const}$,
and the exponential of that is a Gaussian density:

$$
P(\theta \mid D) = \mathcal N(\mu, \Sigma),
\qquad
\Sigma^{-1} = \sigma^{-2}X^{\mathsf T}X + S^{-1},
\qquad
\mu = \sigma^{-2}\,\Sigma\, X^{\mathsf T}Y .
$$

(The slide's last line has $w$ where it means $\theta$.) The prior was Gaussian and so is
the posterior, which is slide 24's conjugacy again, for this model.

To check $\mu$, set the gradient of the log posterior to zero:
$-S^{-1}\theta + \sigma^{-2}X^{\mathsf T}(Y - X\theta) = 0$, which gives
$(\sigma^{-2}X^{\mathsf T}X + S^{-1})\,\theta = \sigma^{-2}X^{\mathsf T}Y$, that is,
$\theta = \mu$. A Gaussian's peak is its mean, so $\mu$ is also $\theta_{\text{MAP}}$.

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

L5 treated $\lambda$ as a tuning parameter; here it is a ratio of two variances. A confident prior (small
$\tau^2$) or noisy data (large $\sigma^2$) both mean "trust the data less", which means more
shrinkage. As $\tau^2 \to \infty$ the prior goes flat, $\lambda \to 0$, and the MAP becomes
least squares, the MLE. (The deck does not make this connection.)

The Bayesian version also gives two things that ridge does not:

- **A covariance.** $\Sigma^{-1} = \sigma^{-2}\sum_i x_i x_i^{\mathsf T} + S^{-1}$, so each
  training point adds a positive semi-definite term to the precision, and the uncertainty
  in $\theta$ can only shrink as data arrive. The targets $y$ enter $\mu$ only, never
  $\Sigma$.
- **Error bars on predictions.** This model is slide 16's option 1, where the predictive
  integral is analytic. Since $y^0 = \theta^{\mathsf T}x^0 + \epsilon$ with
  $\theta \sim \mathcal N(\mu, \Sigma)$,
  $$
  P(y^0 \mid x^0, D) = \mathcal N\big(\mu^{\mathsf T}x^0,\ \sigma^2 + x^{0\mathsf T}\Sigma\,x^0\big).
  $$
  The variance is the irreducible noise $\sigma^2$ plus the parameter uncertainty in the
  direction of $x^0$, and the second part grows for inputs unlike the training data.
  (A standard result the deck does not state.)

## How to choose a prior

*Slide 24.* A prior should encode what you know before seeing the data. There are three
kinds:

| Kind | What it does | Deck's example |
|---|---|---|
| **Objective** | assumes little and lets the data dominate the posterior; **non-informative** priors are a subtype | uniform |
| **Subjective** | encodes domain or outside knowledge | Gaussian |
| **Conjugate** | gives a posterior in the same family as the prior, so the integrals are closed-form | Gaussian prior for linear regression |

The categories overlap: the Gaussian is on the slide both as subjective and as conjugate.
This note has two conjugate pairs, Beta-Bernoulli (the coin) and Gaussian-Gaussian (linear
regression). Conjugacy makes the algebra easy; it says nothing about whether the prior fits
the problem.

## Practice

Questions keyed to the places the deck is easiest to misread.

```artifact src=demos/practice-09.jsx math
```

---

> Next up: Probabilistic interpretation 2 on 10/08 covers generative vs discriminative
> learning and naive Bayes. Note 7's remark that logistic regression is the discriminative
> side of Bayesian decision theory is the starting point. Lab 4 on 10/09 revisits linear
> regression from a Bayesian perspective and builds a naive Bayes classifier.
