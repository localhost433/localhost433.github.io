/* AUTO-GENERATED from practice-13.jsx by `npm run build:artifacts`. Do not edit. */
import { mcq } from "@course";

/* Note 13 practice. Keyed to what the lecture is easiest to misread or most likely to
   test: why XOR needs a hidden layer, why the activation must be non-linear, counting
   weights, matching the output activation to the loss, one backpropagation step by
   hand, what the gradient of a weight is made of, what the universal-approximation
   claim does not promise, and the invariance argument against plain weight decay.
   Every number was computed in node (see the note's report). */

export default mcq({
  questions: [{
    stem: "A single threshold unit outputs 1 when $w_1x_1 + w_2x_2 + w_0 \\ge 0$. Why can no choice of $w_0, w_1, w_2$ make it compute XOR on $\\{0, 1\\}^2$?",
    choices: [{
      text: "Summing its two firing constraints contradicts the sum of its two silent ones",
      correct: true
    }, {
      text: "The threshold has zero slope, so no training algorithm can reach the weights"
    }, {
      text: "XOR needs a bias, and a unit on two inputs has only the two weights $w_1, w_2$"
    }, {
      text: "Its points are separable, but only by a line through the origin it cannot draw"
    }],
    why: "Firing at $(1,0)$ and $(0,1)$ needs $w_1 + w_0 \\ge 0$ and $w_2 + w_0 \\ge 0$, which add to $w_1 + w_2 + 2w_0 \\ge 0$. Staying off at $(0,0)$ and $(1,1)$ needs $w_0 < 0$ and $w_1 + w_2 + w_0 < 0$, which add to $w_1 + w_2 + 2w_0 < 0$. **No weights exist**, which is a statement about representation, not training. The unit does have a bias, $w_0$, and XOR is not linearly separable by any line."
  }, {
    stem: "Every hidden unit of a three-hidden-layer network uses the identity activation $\\gamma(a) = a$, and the output is linear. What can the network represent?",
    choices: [{
      text: "Only linear functions of $x$, exactly the set one linear layer gives",
      correct: true
    }, {
      text: "Any continuous function, given enough units in each hidden layer"
    }, {
      text: "Polynomials of degree up to 3, one degree for each hidden layer"
    }, {
      text: "Any function that one hidden layer of sigmoid units could represent"
    }],
    why: "With identity activations each layer is a matrix product, so the network computes $W^{(4)}W^{(3)}W^{(2)}W^{(1)}x = Vx$ for the single matrix $V$ that is their product. **A composition of linear maps is linear**, so depth adds nothing; the non-linearity of $\\gamma$ is what lets layers build features. Universal approximation needs a non-linear activation, and no layer multiplies an input by itself, so no degree-3 term ever appears."
  }, {
    stem: "A fully connected network maps $784$ inputs through $100$ hidden units to $10$ outputs, with a bias on every hidden and output unit. How many weights does it have?",
    choices: [{
      text: "79,510",
      correct: true
    }, {
      text: "79,400"
    }, {
      text: "78,500"
    }, {
      text: "7,850"
    }],
    why: "Each hidden unit has $D + 1 = 785$ weights and each output unit has $M + 1 = 101$, so the count is $785 \\cdot 100 + 101 \\cdot 10 = 78{,}500 + 1{,}010 = 79{,}510$. Leaving out the 110 biases gives $79{,}400$; $78{,}500$ is the first layer alone; $7{,}850$ is a linear softmax model on the same inputs, $785 \\cdot 10$."
  }, {
    stem: "You train a network to classify MNIST digits, where each image shows exactly one of the ten digits. Which output layer and loss fit the task?",
    choices: [{
      text: "Ten softmax outputs, with the cross-entropy over a 1-of-$K$ target",
      correct: true
    }, {
      text: "Ten sigmoid outputs, with a sum of ten binary cross-entropy terms"
    }, {
      text: "One identity output that predicts the digit, with the squared error"
    }, {
      text: "One sigmoid output per pair of digits, with binary cross-entropy"
    }],
    why: "The classes are **mutually exclusive**, so the outputs should be probabilities that sum to 1, which is what softmax gives, and its likelihood under a 1-of-$K$ target is the cross-entropy $-\\sum_k t_k \\log y_k$. Ten independent sigmoids suit $K$ separate yes/no labels, where an input can have several. Regressing on the digit's value pretends 7 is closer to 8 than to 1."
  }, {
    stem: "A hidden unit has $\\gamma'(a_j) = 0.25$. It feeds two units with deltas $\\delta_1 = 0.1$ and $\\delta_2 = 0.3$, through weights $w_{1j} = 2$ and $w_{2j} = -1$. What is $\\delta_j$?",
    choices: [{
      text: "$-0.025$",
      correct: true
    }, {
      text: "$0.025$"
    }, {
      text: "$-0.100$"
    }, {
      text: "$0.125$"
    }],
    why: "Backpropagation: $\\delta_j = \\gamma'(a_j)\\sum_k w_{kj}\\delta_k = 0.25\\,(2 \\cdot 0.1 + (-1) \\cdot 0.3) = 0.25 \\cdot (-0.1) = -0.025$. Dropping the sign of $w_{2j}$ gives $0.125$, forgetting the slope gives $-0.100$, and $0.025$ has the wrong sign: the negative weight on the larger delta dominates."
  }, {
    stem: "After the forward and backward passes, what does $\\partial E_n / \\partial w_{ji}$ for the weight from unit $i$ into unit $j$ require?",
    choices: [{
      text: "The delta at unit $j$ and the value $z_i$ sent by unit $i$",
      correct: true
    }, {
      text: "The delta at unit $i$ and the value $z_j$ output by unit $j$"
    }, {
      text: "The deltas of every unit downstream of $j$, summed up again"
    }, {
      text: "A second forward pass with $w_{ji}$ nudged up by a small $h$"
    }],
    why: "By the chain rule $\\partial E_n/\\partial w_{ji} = (\\partial E_n/\\partial a_j)(\\partial a_j/\\partial w_{ji}) = \\delta_j z_i$: the delta at the **receiving** end times the value at the **sending** end. The downstream deltas were already folded into $\\delta_j$ by the backward pass, so they are not summed again. Nudging $w_{ji}$ is the finite-difference check, which costs a forward pass per weight."
  }, {
    stem: "The lecture calls a two-layer network a universal approximator. What does the theorem guarantee?",
    choices: [{
      text: "Weights exist that approximate any continuous target on a bounded region",
      correct: true
    }, {
      text: "Gradient descent from a random start will reach weights that fit the target"
    }, {
      text: "A network that fits the training set well also has a small out-of-sample error"
    }, {
      text: "A modest number of hidden units suffices, growing linearly with the input size"
    }],
    why: "The theorem is about **existence**: for a continuous function on a closed, bounded region and any accuracy, some network with enough hidden units gets that close. It says nothing about whether training finds those weights, nothing about generalization (note 6's problem, made worse by the model's flexibility), and the constructive proof needs **exponentially** many hidden units."
  }, {
    stem: "The inputs are rescaled, $x_i \\to a x_i$ with $a = 10$, so an equivalent network divides each first-layer weight by 10. What does the plain weight-decay penalty $\\frac{\\lambda}{2}w^{\\mathsf T}w$ do to that equivalent network?",
    choices: [{
      text: "It charges its first-layer weights $1/100$ as much as it did before",
      correct: true
    }, {
      text: "It charges them the same, since the network computes the same function"
    }, {
      text: "It charges its first-layer weights $1/10$ as much, in step with the scale"
    }, {
      text: "It charges its second-layer weights $1/100$ as much, through the $z_j$"
    }],
    why: "Each first-layer weight becomes $w_{ji}/10$, so its square is divided by $10^2 = 100$, while the second-layer weights are unchanged. A single $\\lambda$ therefore weighs the two layers differently after a change of units, and the regularized fit depends on how the inputs were measured. Separate strengths per layer, $\\lambda_1$ and $\\lambda_2$ with biases excluded, fix it: rescale $\\lambda_1$ by $a^2$."
  }]
});