import { mcq } from "@course";

/* Note 11 practice. Keyed to the places the deck is easiest to misread: slide 11's
   "1 unit away", scale invariance and the sign of beta, complementary slackness read
   in the wrong direction, what a non-support vector contributes, the slack table, C,
   hinge vs log loss far past the margin, slide 13's min over alpha, why the dual
   prediction form is worth having, and one kernel evaluation. */

export default mcq({
  questions: [
    {
      stem: "The lecture solves $\\min w^{\\mathsf T}w$ subject to $y^i(w^{\\mathsf T}x^i + b) \\ge 1$. At the optimum, how far are the closest training points from the hyperplane?",
      choices: [
        { text: "$1/\\lVert w^\\ast\\rVert$", correct: true },
        { text: "$1$, as the lecture says" },
        { text: "$2/\\lVert w^\\ast\\rVert$" },
        { text: "$\\lVert w^\\ast\\rVert$" },
      ],
      why: "The constraint fixes the **functional** margin $y(w^{\\mathsf T}x + b)$ at 1 for the closest points. Their distance is that divided by $\\lVert w\\rVert$, so $1/\\lVert w^\\ast\\rVert$. The band between the lines $w^{\\mathsf T}x + b = \\pm 1$ is twice that wide, $2/\\lVert w^\\ast\\rVert$. The lecture's \"at least 1 unit away\" confuses the two margins.",
    },
    {
      stem: "Replace $(w, b)$ by $(-2w, -2b)$. What happens to the margin $\\gamma(w, b)$ from the lecture and to the classifier's predictions?",
      choices: [
        { text: "$\\gamma$ is unchanged and every prediction flips", correct: true },
        { text: "$\\gamma$ halves and every prediction stays the same" },
        { text: "$\\gamma$ is unchanged and every prediction stays the same" },
        { text: "$\\gamma$ doubles and every prediction flips" },
      ],
      why: "$\\gamma = \\min_x \\lvert w^{\\mathsf T}x + b\\rvert/\\lVert w\\rVert$ is the same for any $\\beta \\ne 0$: numerator and denominator both scale by $\\lvert\\beta\\rvert$. The hyperplane is the same set too. But $\\operatorname{sign}(-2(w^{\\mathsf T}x + b))$ is the opposite of $\\operatorname{sign}(w^{\\mathsf T}x + b)$, so every prediction flips. The absolute value hides the sign, which is why correct classification is a separate constraint in the SVM setup.",
    },
    {
      stem: "Complementary slackness says $\\alpha_i^\\ast[y^i(w^{\\ast\\mathsf T}x^i + b^\\ast) - 1] = 0$ for every $i$. Which statement does it guarantee?",
      choices: [
        { text: "A point strictly outside the margin has $\\alpha_i^\\ast = 0$", correct: true },
        { text: "A point exactly on the margin has $\\alpha_i^\\ast > 0$" },
        { text: "A point with $\\alpha_i^\\ast = 0$ is strictly outside the margin" },
        { text: "Every point with $\\alpha_i^\\ast > 0$ is classified wrongly" },
      ],
      why: "If the bracket is positive, the product can only be 0 when $\\alpha_i^\\ast = 0$. The converse, which the lecture also states, fails: a point on the margin can have $\\alpha_i^\\ast = 0$. Add $G = (3, 0)$ to the note's six points; both $(\\alpha_A, \\alpha_B, \\alpha_D, \\alpha_G) = (\\tfrac14, \\tfrac14, \\tfrac12, 0)$ and $(0, 0, \\tfrac12, \\tfrac12)$ are optimal. Points with $\\alpha_i^\\ast > 0$ are on the margin and classified correctly.",
    },
    {
      stem: "In the note's six-point example, point C $= (4, 0)$ has $\\alpha_C = 0$. Delete C and retrain the hard-margin SVM. What changes?",
      choices: [
        { text: "Nothing: $w^\\ast$ and $b^\\ast$ come back the same", correct: true },
        { text: "The margin grows, since one constraint is gone" },
        { text: "$b^\\ast$ moves toward the negatives; $w^\\ast$ stays" },
        { text: "The margin shrinks, since there is less data" },
      ],
      why: "$w^\\ast = \\sum_i \\alpha_i^\\ast y^i x^i$ uses only the support vectors A, B and D, and C's constraint was not active. The old solution still satisfies every remaining KKT condition, so it is still optimal. This is why the leave-one-out error is at most $\\#\\text{support vectors}/N$: leaving out a non-support vector changes nothing.",
    },
    {
      stem: "A soft-margin SVM gives training point $i$ the slack $\\xi_i = 0.4$. Where is it?",
      choices: [
        { text: "Inside the band, on the correct side of the boundary", correct: true },
        { text: "On the wrong side of the boundary: a training error" },
        { text: "Exactly on its own margin line, as a support vector" },
        { text: "Outside the band, on the correct side of the boundary" },
      ],
      why: "$\\xi_i = 1 - y^i(w^{\\mathsf T}x^i + b)$ when positive, so its functional margin is $0.6$: positive (correct side) but below 1 (inside the band). $\\xi_i = 0$ means on or beyond its margin line, $\\xi_i = 1$ on the boundary, and $\\xi_i > 1$ a training error.",
    },
    {
      stem: "On overlapping data, you raise $C$ in the soft-margin SVM from $0.1$ to $10$. Which is guaranteed?",
      choices: [
        { text: "The margin cannot widen and the total slack cannot grow", correct: true },
        { text: "The margin widens and the total slack does not grow" },
        { text: "The training error falls to zero once $C$ is large enough" },
        { text: "The margin does not change, since the data are the same" },
      ],
      why: "A larger $C$ makes slack more expensive relative to $\\lVert w\\rVert^2$, so the solution trades margin for less slack. Comparing the two optima against each other proves it: the total slack is non-increasing and $\\lVert w^\\ast\\rVert$ non-decreasing in $C$. On overlapping data no $C$ reaches zero training error, since no line separates the classes.",
    },
    {
      stem: "A training point sits far past the margin, with functional margin $m = 3$. What does it add to the hinge loss and to the log loss $\\log(1 + e^{-m})$?",
      choices: [
        { text: "Hinge $0$; log loss about $0.05$", correct: true },
        { text: "Hinge $0$; log loss $0$" },
        { text: "Hinge $-2$; log loss about $0.05$" },
        { text: "Hinge $2$; log loss about $3.05$" },
      ],
      why: "$\\max(0, 1 - 3) = 0$: the hinge is exactly zero from $m = 1$ on, so such points drop out of the SVM, which is where sparsity comes from. $\\log(1 + e^{-3}) \\approx 0.049$ is small but never zero, so in logistic regression every point keeps pulling on $w$. A hinge of 2 and a log loss of 3.05 are the values at $m = -1$ and $m = -3$, for wrongly classified points.",
    },
    {
      stem: "The lecture writes $\\min_{w, b, \\alpha} L(\\alpha, w, b)$ for the Lagrangian $\\tfrac12 w^{\\mathsf T}w - \\sum_i \\alpha_i\\big(y^i(w^{\\mathsf T}x^i + b) - 1\\big)$. What is the correct problem?",
      choices: [
        { text: "$\\min_{w, b}\\,\\max_{\\alpha \\ge 0} L$", correct: true },
        { text: "$\\max_{w, b}\\,\\min_{\\alpha \\ge 0} L$" },
        { text: "$\\min_{w, b}\\,\\min_{\\alpha \\ge 0} L$" },
        { text: "$\\min_{w, b}\\,\\max_{\\alpha} L$, $\\alpha$ of any sign" },
      ],
      why: "For fixed $(w, b)$, maximizing over $\\alpha \\ge 0$ gives $\\tfrac12 w^{\\mathsf T}w$ if every constraint holds ($\\alpha = 0$ is best) and $+\\infty$ if any fails, so minimizing that over $(w, b)$ is the original problem. Minimizing over $\\alpha$ instead sends the multiplier of any strictly satisfied constraint to $+\\infty$ and $L$ to $-\\infty$. Without $\\alpha \\ge 0$, a satisfied constraint would also give $+\\infty$.",
    },
    {
      stem: "The lecture predicts with $\\sum_i \\alpha_i^\\ast y^i (x^{i\\mathsf T}x^0) + b^\\ast$ instead of $w^{\\ast\\mathsf T}x^0 + b^\\ast$. For a plain linear SVM in $d$ dimensions with $s$ support vectors, what does the sum buy?",
      choices: [
        { text: "Only dot products of inputs, which kernels can replace", correct: true },
        { text: "Fewer multiplications: $s$ against $d$ for each prediction" },
        { text: "No need for $b^\\ast$, since it cancels in the sum" },
        { text: "Exact predictions, since $w^\\ast$ is only approximate" },
      ],
      why: "With $w^\\ast$ precomputed, a prediction costs $d$ multiplications; the sum costs $d$ for each of the $s$ support vectors, which is the slower route. Its value is that the inputs appear only as $x^{i\\mathsf T}x^0$, which a kernel $K(x^i, x^0)$ can replace when $w^\\ast$ would live in a feature space too large to store. $b^\\ast$ is still needed.",
    },
    {
      stem: "Take $K(x, z) = (x^{\\mathsf T}z)^2$, which equals $\\Phi(x)^{\\mathsf T}\\Phi(z)$ for $\\Phi(x) = (x_1^2, \\sqrt2\\,x_1x_2, x_2^2)$. What is $K(x, z)$ for $x = (1, 1)$ and $z = (2, -1)$?",
      choices: [
        { text: "$1$", correct: true },
        { text: "$9$" },
        { text: "$5$" },
        { text: "$3$" },
      ],
      why: "$x^{\\mathsf T}z = 2 - 1 = 1$, so $K = 1$. Through the features: $\\Phi(x) = (1, \\sqrt2, 1)$ and $\\Phi(z) = (4, -2\\sqrt2, 1)$, with dot product $4 - 4 + 1 = 1$. The kernel gets it from one 2D dot product and a square; the feature map needs three coordinates each, and far more in higher dimensions.",
    },
  ],
});
