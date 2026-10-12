/* AUTO-GENERATED from practice-10.jsx by `npm run build:artifacts`. Do not edit. */
import { mcq } from "@course";

/* Note 10 practice. Keyed to the places the deck is easiest to misread: which side
   models P(x | y), slide 18's label-free likelihood, slide 20's boundary under unequal
   priors, the parameter count, pairwise vs full conditional independence, the zero
   count and its Beta-prior fix, why the sum of logs, and naive Bayes as a linear
   classifier that double-counts correlated features. */

export default mcq({
  questions: [{
    stem: "Slide 17 sorts classifiers into two kinds. Which one fits a model of $P(x \\mid y)$, what each class's inputs look like?",
    choices: [{
      text: "Generative: it models the joint $P(x \\mid y)\\,P(y)$",
      correct: true
    }, {
      text: "Discriminative: it models the boundary $P(y \\mid x)$"
    }, {
      text: "Both: each one needs $P(x \\mid y)$ to apply Bayes' rule"
    }, {
      text: "Neither: $P(x \\mid y)$ is only used at prediction time"
    }],
    why: "A **generative** model learns $P(x \\mid y)$ and $P(y)$, and gets $P(y \\mid x)$ from Bayes' rule only when it predicts. A **discriminative** model such as logistic regression learns $P(y \\mid x)$ directly and never models the inputs. Because it has $P(x \\mid y)$, a generative model can also sample new inputs, which is where the name comes from."
  }, {
    stem: "Slide 18 writes logistic regression's training objective as $\\max_\\theta \\log \\prod_i 1/(1 + e^{-\\theta^{\\mathsf T}x^i})$. What does maximizing it exactly as written do?",
    choices: [{
      text: "Pushes every point toward class 1, whatever its label is",
      correct: true
    }, {
      text: "Fits logistic regression, since the labels enter through $x^i$"
    }, {
      text: "Pushes every point toward the boundary, where $\\sigma = \\tfrac12$"
    }, {
      text: "Fits the same $\\theta$ as least squares on the 0/1 labels"
    }],
    why: "Each factor is $P(y = 1 \\mid x^i;\\, \\theta)$, and $y^i$ appears nowhere, so the objective rewards calling **every** example class 1. With a bias term it approaches its supremum of 1 as $\\theta_0 \\to \\infty$. The labels have to be in the likelihood: $\\prod_i \\sigma(\\theta^{\\mathsf T}x^i)^{y^i}(1 - \\sigma(\\theta^{\\mathsf T}x^i))^{1 - y^i}$ for 0/1 labels, or $\\prod_i \\sigma(y^i\\theta^{\\mathsf T}x^i)$ for L7's $\\pm 1$ labels."
  }, {
    stem: "Slide 20 draws the decision boundary where $P(x \\mid y = 0)$ and $P(x \\mid y = 1)$ cross. If class 1 becomes three times as common as class 0, where does the boundary go?",
    choices: [{
      text: "Toward class 0's side, so more inputs get labelled class 1",
      correct: true
    }, {
      text: "Toward class 1's side, so more inputs get labelled class 0"
    }, {
      text: "Nowhere, since the two class-conditional curves are unchanged"
    }, {
      text: "Nowhere, since the prior cancels in the ratio of posteriors"
    }],
    why: "The rule compares $P(x \\mid y)\\,P(y)$, so the boundary is where $P(x \\mid y = 1)P(y = 1) = P(x \\mid y = 0)P(y = 0)$. The crossing of the bare class-conditionals is the boundary only when the priors are equal. A larger $P(y = 1)$ scales class 1's curve up, which moves the meeting point into class 0's territory. The prior cancels only from $P(x)$, not from the ratio of the two posteriors."
  }, {
    stem: "Two classes, $d = 10$ binary features. How many free parameters does a full joint model of $P(x \\mid y)$ need, against naive Bayes (both counting the class prior)?",
    choices: [{
      text: "$2047$ for the full model, $21$ for naive Bayes",
      correct: true
    }, {
      text: "$2048$ for the full model, $20$ for naive Bayes"
    }, {
      text: "$1024$ for the full model, $11$ for naive Bayes"
    }, {
      text: "$2047$ for the full model, $41$ for naive Bayes"
    }],
    why: "Each class needs a table over $2^{10} = 1024$ outcomes whose entries sum to 1, so $1023$ free entries per class, $2046$ for two, plus $1$ for the prior: $2047$. Naive Bayes needs one Bernoulli parameter per feature per class, $2 \\times 10 = 20$, plus the prior: $21$. Slide 25's \"$2d$\" leaves out the prior, and slide 22's \"$2^d$\" ignores that the probabilities sum to 1. $41$ is the Gaussian count, $4d + 1$, where each feature has a mean and a variance per class."
  }, {
    stem: "Slide 23 states the naive Bayes assumption as $P(x_i \\mid y, x_j) = P(x_i \\mid y)$ for every pair $i \\ne j$. Within one class, let $x_1, x_2$ be independent fair bits and $x_3 = x_1 \\oplus x_2$. Which is true?",
    choices: [{
      text: "Every pair passes the slide's test, yet $P(x \\mid y) \\ne \\prod_i P(x_i \\mid y)$",
      correct: true
    }, {
      text: "Every pair passes the slide's test, so $P(x \\mid y) = \\prod_i P(x_i \\mid y)$"
    }, {
      text: "The pair $(x_1, x_3)$ fails the slide's test, since $x_3$ depends on $x_1$"
    }, {
      text: "No pair passes the slide's test, since all three bits are deterministic"
    }],
    why: "Knowing one of the three bits says nothing about any other one, so all three pairs are independent given $y$. Knowing two fixes the third, though: the true $P(x \\mid y)$ is $\\tfrac14$ on the four consistent triples and $0$ on the rest, while the product is $\\tfrac18$ everywhere. The derivation under the slide uses $P(x_1 \\mid x_2, x_3, y) = P(x_1 \\mid y)$, which conditions on two features at once. Naive Bayes needs each feature independent of **all** the others given $y$, not just of each one separately."
  }, {
    stem: "In training, the word \"meeting\" never appears in a spam email, and a test email contains it. With maximum-likelihood naive Bayes, what is $P(\\text{spam} \\mid x)$?",
    choices: [{
      text: "Exactly 0, however strongly the other words point to spam",
      correct: true
    }, {
      text: "Slightly lowered, since one word is outvoted by the others"
    }, {
      text: "Unchanged, since a word missing from training is skipped"
    }, {
      text: "Exactly 1, since the word was never seen in class 0 either"
    }],
    why: "The MLE is $\\hat\\theta_{\\text{meeting} \\mid \\text{spam}} = 0/N_{\\text{spam}} = 0$, and naive Bayes **multiplies** the per-feature likelihoods, so $P(x \\mid \\text{spam}) = 0$ and the posterior is 0, whatever the other features say. In log form one term is $-\\infty$. Laplace smoothing, $(\\text{count} + 1)/(N_c + 2)$, fixes it."
  }, {
    stem: "Laplace smoothing estimates $P(x_i = 1 \\mid y = c)$ as $(\\text{count} + 1)/(N_c + 2)$. In note 9's terms, this is the MAP estimate of a Bernoulli parameter under which prior?",
    choices: [{
      text: "$\\text{Beta}(2, 2)$, one pseudo-count for each outcome",
      correct: true
    }, {
      text: "$\\text{Beta}(1, 1)$, the uniform prior on $[0, 1]$"
    }, {
      text: "$\\text{Beta}(0, 0)$, so that the MAP equals the MLE"
    }, {
      text: "$\\text{Beta}(3, 3)$, two pseudo-counts per outcome"
    }],
    why: "Under $\\text{Beta}(a, b)$ the MAP is $(N_H + a - 1)/(N + a + b - 2)$. With $a = b = 2$ that is $(N_H + 1)/(N + 2)$. The uniform $\\text{Beta}(1, 1)$ gives back the MLE as its MAP, so it does not fix the zero count; the same formula is its posterior **mean**, $(N_H + a)/(N + a + b)$. $\\text{Beta}(3, 3)$ would add two to each count."
  }, {
    stem: "Slide 26 replaces $\\arg\\max_y \\prod_i P(x_i \\mid y)\\,P(y)$ with a sum of logs. Why does an implementation need this step?",
    choices: [{
      text: "The product of many small terms underflows to 0 in floating point",
      correct: true
    }, {
      text: "The log changes which class wins, which corrects the naive assumption"
    }, {
      text: "The log turns each $P(x_i \\mid y)$ into a linear term to be learned"
    }, {
      text: "The product needs $P(x)$ to be computed first, and the sum does not"
    }],
    why: "Since $\\log$ is increasing, it cannot change the argmax, so the step is about numbers, not decisions. With 1,000 features at probability about 0.01, the product is about $10^{-2000}$, far below the smallest double (about $10^{-308}$), so every class scores 0. The sum of logs is about $-4605$, with no trouble. $P(x)$ was already dropped one step earlier, because it does not depend on $y$."
  }, {
    stem: "A binary feature is accidentally copied 3 times into the input. How do naive Bayes and logistic regression handle the copies?",
    choices: [{
      text: "NB triples that feature's log-odds weight; LR can split it across copies",
      correct: true
    }, {
      text: "Both triple its log-odds weight, since each copy is a separate input"
    }, {
      text: "NB averages the three copies into one; LR triples the log-odds weight"
    }, {
      text: "Neither is affected, since the copies carry no new information"
    }],
    why: "Bernoulli naive Bayes has log-odds $w^{\\mathsf T}x + b$ with each $w_i$ read off feature $i$'s counts **alone**, so every copy gets the full weight and the evidence counts three times. Logistic regression has the same $\\sigma(w^{\\mathsf T}x + b)$ form, but fits $w$ jointly by maximizing the conditional likelihood, so the three copies can share one weight. Correlated features break the naive Bayes assumption in exactly this way."
  }]
});