/* AUTO-GENERATED from practice-02.jsx by `npm run build:artifacts`. Do not edit. */
import { mcq } from "@course";

/* Note 02 practice. Keyed to the places the primer is easiest to slip: which norm
   is which, the projection denominator, reading Ax down the columns, the
   density-is-not-a-probability warning, and conditioning on the right margin. */

export default mcq({
  questions: [{
    stem: "For $x = [3, -4]$, which line gives $\\|x\\|_1$, $\\|x\\|_2$ and $\\|x\\|_\\infty$ in that order?",
    choices: [{
      text: "$7,\\ 5,\\ 4$",
      correct: true
    }, {
      text: "$7,\\ 25,\\ 4$"
    }, {
      text: "$1,\\ 5,\\ 4$"
    }, {
      text: "$7,\\ 5,\\ 3$"
    }],
    why: "$\\|x\\|_1 = |3| + |-4| = 7$ (absolute values, so the sign does not cancel), $\\|x\\|_2 = \\sqrt{9 + 16} = 5$ (25 is the squared norm), and $\\|x\\|_\\infty = \\max(3, 4) = 4$."
  }, {
    stem: "Project $x = [2, 3]$ onto the line spanned by $a = [1, 1]$. Which is $\\operatorname{proj}_a(x)$?",
    choices: [{
      text: "$[2.5,\\ 2.5]$",
      correct: true
    }, {
      text: "$[5,\\ 5]$"
    }, {
      text: "$[3.54,\\ 3.54]$"
    }, {
      text: "$[1.25,\\ 1.25]$"
    }],
    why: "$a$ is not a unit vector, so the denominator matters: $\\alpha = a^{\\mathsf T}x / a^{\\mathsf T}a = 5/2$ and the projection is $2.5\\,a$. Skipping the division gives $[5,5]$, dividing by $\\|a\\| = \\sqrt 2$ once gives $[3.54, 3.54]$, and dividing by $(a^{\\mathsf T}a)^2$ gives $[1.25, 1.25]$. The residual $[-0.5, 0.5]$ is orthogonal to $a$, which is the check."
  }, {
    stem: "$A = \\begin{bmatrix}1&0\\\\0&2\\\\1&2\\end{bmatrix}$ and $x = [3, -1]^{\\mathsf T}$. Which is $Ax$?",
    choices: [{
      text: "$[3,\\ -2,\\ 1]^{\\mathsf T}$",
      correct: true
    }, {
      text: "$[-1,\\ 6,\\ 5]^{\\mathsf T}$"
    }, {
      text: "$[3,\\ 2,\\ 5]^{\\mathsf T}$"
    }, {
      text: "Undefined, since $A$ has 3 rows and $x$ has 2 entries"
    }],
    why: "$A \\in \\mathbb R^{3\\times 2}$ and $x \\in \\mathbb R^{2\\times 1}$ match on the inner dimension, so the product exists and has 3 entries. Read down the columns: $3\\,[1,0,1]^{\\mathsf T} - 1\\,[0,2,2]^{\\mathsf T} = [3,-2,1]^{\\mathsf T}$. Swapping the coefficients gives $[-1,6,5]$, and dropping the minus sign gives $[3,2,5]$."
  }, {
    stem: "$X \\sim \\text{Uniform}(0, 0.25)$. Which statement is correct?",
    choices: [{
      text: "$f_X(0.1) = 4$ and $P(X = 0.1) = 0$",
      correct: true
    }, {
      text: "$f_X(0.1) = 4$ is impossible, since a density is at most 1"
    }, {
      text: "$f_X(0.1) = 0.25$, the length of the support"
    }, {
      text: "$f_X(0.1) = 4$ and $P(X = 0.1) = 4$"
    }],
    why: "The density is $1/(b-a) = 4$ on $[0, 0.25]$, which is allowed: the area under it is $4 \\times 0.25 = 1$. A PDF value is not a probability, so it can exceed 1, and the probability of any single point of a continuous variable is exactly 0. Probabilities come from areas: $P(x \\le X \\le x+\\Delta x) \\approx 4\\,\\Delta x$."
  }, {
    stem: "A joint table has $p_{XY}(x_2, y_3) = 0.12$, $p_X(x_2) = 0.40$ and $p_Y(y_3) = 0.32$. What is $P(Y = y_3 \\mid X = x_2)$?",
    choices: [{
      text: "$0.30$",
      correct: true
    }, {
      text: "$0.12$"
    }, {
      text: "$0.375$"
    }, {
      text: "$0.40$"
    }],
    why: "Conditioning on $X = x_2$ means taking that row and rescaling it by its own margin: $0.12 / p_X(x_2) = 0.12/0.40 = 0.30$. $0.12$ is the joint probability, not rescaled. $0.375 = 0.12/0.32$ divides by the wrong margin and answers the reverse question, $P(X = x_2 \\mid Y = y_3)$."
  }]
});