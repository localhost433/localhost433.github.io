import { mcq } from "@course";

/* Note 14 practice. Keyed to the computations the lecture expects by hand (output size,
   parameter count, a 1D convolution, max pooling, one kernel gradient), to the two places
   the lecture is easiest to misread (convolution vs cross-correlation, what pooling
   buys), and to the two backward passes the note works out (input gradient, max pool).
   Every number was computed in Python (see the note's report). */

export default mcq({
  questions: [
    {
      stem: "A $32 \\times 32$ image goes through a $3 \\times 3$ convolution with padding $p = 1$ and stride $s = 2$. How large is each output feature map?",
      choices: [
        { text: "$16 \\times 16$", correct: true },
        { text: "$15 \\times 15$" },
        { text: "$30 \\times 30$" },
        { text: "$32 \\times 32$" },
      ],
      why: "Per axis, $\\lfloor (n + 2p - m)/s \\rfloor + 1 = \\lfloor (32 + 2 - 3)/2 \\rfloor + 1 = 15 + 1 = 16$. Forgetting the $+1$ gives 15; ignoring the padding and the stride gives the valid size $32 - 3 + 1 = 30$; ignoring only the stride gives 32, the size padding $p = 1$ was chosen to preserve.",
    },
    {
      stem: "A convolutional layer takes a $12 \\times 12 \\times 6$ input and applies 16 kernels of size $5 \\times 5$, each with a bias. How many trainable parameters does it have?",
      choices: [
        { text: "$2{,}416$", correct: true },
        { text: "$416$" },
        { text: "$2{,}400$" },
        { text: "$154{,}624$" },
      ],
      why: "Each kernel spans all 6 input channels, so it has $5 \\cdot 5 \\cdot 6 = 150$ weights plus a bias, and $16 \\cdot 151 = 2{,}416$. Treating each kernel as $5 \\times 5$ on one channel gives $16 \\cdot 26 = 416$; leaving out the biases gives $2{,}400$. $154{,}624$ is what the layer would cost with **no weight sharing**, a separate kernel at each of the $8 \\times 8$ output positions of each map. The input's $12 \\times 12$ size never enters the count.",
    },
    {
      stem: "Slide the kernel $(1, -1)$ over the input $(2, 0, 1, 3)$ as in the lecture's examples, with stride 1 and no padding, multiplying overlapping values and adding. What is the output?",
      choices: [
        { text: "$(2, -1, -2)$", correct: true },
        { text: "$(-2, 1, 2)$" },
        { text: "$(2, 1, 4)$" },
        { text: "$(2, -1, -2, 3)$" },
      ],
      why: "The windows are $(2, 0)$, $(0, 1)$, $(1, 3)$, giving $2 - 0$, $0 - 1$, $1 - 3$. A length-4 input and a length-2 kernel leave $4 - 2 + 1 = 3$ outputs, not 4. $(-2, 1, 2)$ is what the **flipped** kernel $(-1, 1)$ gives, the textbook definition of convolution; the lecture's worked examples use the unflipped version (cross-correlation), as do PyTorch's layers. $(2, 1, 4)$ adds the pairs instead of weighting them.",
    },
    {
      stem: "Which matrix does $2 \\times 2$ max pooling with stride 2 produce from $\\begin{pmatrix} 3 & 1 & 0 & 2 \\\\ 4 & 2 & 5 & 1 \\\\ 0 & 6 & 1 & 1 \\\\ 2 & 1 & 3 & 0 \\end{pmatrix}$?",
      choices: [
        { text: "$\\begin{pmatrix} 4 & 5 \\\\ 6 & 3 \\end{pmatrix}$", correct: true },
        { text: "$\\begin{pmatrix} 2.5 & 2 \\\\ 2.25 & 1.25 \\end{pmatrix}$" },
        { text: "$\\begin{pmatrix} 3 & 0 \\\\ 0 & 1 \\end{pmatrix}$" },
        { text: "$\\begin{pmatrix} 4 & 5 \\\\ 6 & 6 \\end{pmatrix}$" },
      ],
      why: "The four non-overlapping windows are $\\{3, 1, 4, 2\\}$, $\\{0, 2, 5, 1\\}$, $\\{0, 6, 2, 1\\}$ and $\\{1, 1, 3, 0\\}$, with maxima 4, 5, 6, 3. The second choice is **average** pooling of the same windows. $\\begin{pmatrix} 3 & 0 \\\\ 0 & 1 \\end{pmatrix}$ keeps each window's top-left entry, which subsamples without pooling. $\\begin{pmatrix} 4 & 5 \\\\ 6 & 6 \\end{pmatrix}$ is the top-left corner of the $3 \\times 3$ map that stride 1 would give.",
    },
    {
      stem: "Which statement about a max-pooling layer is correct?",
      choices: [
        { text: "Nothing in it is trained, and small input shifts barely change its output", correct: true },
        { text: "Rotating the input image by any angle leaves its output unchanged as well" },
        { text: "One learned weight per window decides how much each of its inputs counts" },
        { text: "The feature map keeps its size; only its values become local maxima" },
      ],
      why: "The max has nothing to learn, and a strong response that moves by a pixel usually stays inside the same window, so the pooled output barely changes. That tolerance covers **small translations** only: a rotated stroke excites a different kernel, which spatial max pooling cannot undo. With stride 2 a $2 \\times 2$ pool halves each side of the map.",
    },
    {
      stem: "A 1D convolution layer computes $y_i = x_i w_1 + x_{i+1} w_2 + b$ for $i = 1, 2, 3$. With $x = (2, -1, 3, 1)$ and $\\delta_y = (0.5, 1, -1)$, what is $\\partial L / \\partial w_2$?",
      choices: [
        { text: "$1.5$", correct: true },
        { text: "$-3$" },
        { text: "$0.5$" },
        { text: "$3$" },
      ],
      why: "$w_2$ multiplies $x_{i+1}$ in every output, so $\\partial L/\\partial w_2 = \\sum_i \\delta_{y_i} x_{i+1} = 0.5(-1) + 1(3) + (-1)(1) = 1.5$. Using $x_i$ instead gives $\\partial L/\\partial w_1 = -3$; $0.5$ is the sum of the deltas, which is $\\partial L/\\partial b$; $3$ keeps only the middle term, as if $w_2$ were used once rather than shared by all three outputs.",
    },
    {
      stem: "Three convolutional layers are stacked, each with kernels of width 3, stride 1. How many input positions can one unit of the third layer depend on?",
      choices: [
        { text: "$7$", correct: true },
        { text: "$9$" },
        { text: "$27$" },
        { text: "$3$" },
      ],
      why: "A first-layer unit sees 3 inputs, and each further layer of width-3 kernels widens the **receptive field** by $3 - 1 = 2$: $3, 5, 7$. Adding the widths gives 9, which counts the overlapping positions twice; $3^3 = 27$ multiplies them; 3 is one layer's field. Depth is how a network of small kernels comes to see the whole image.",
    },
    {
      stem: "In the backward pass of that convolution layer, $y_i = x_i w_1 + x_{i+1} w_2 + b$, how is $\\partial L/\\partial x$ obtained from $\\delta_y$?",
      choices: [
        { text: "Slide the flipped kernel $(w_2, w_1)$ over the zero-padded $\\delta_y$", correct: true },
        { text: "Slide the deltas $\\delta_y$ over the input $x$, as for the kernel's gradient" },
        { text: "Multiply each $\\delta_{y_i}$ by its own $x_i$ and keep the products" },
        { text: "Give every input the sum $\\delta_{y_1} + \\delta_{y_2} + \\delta_{y_3}$" },
      ],
      why: "$x_i$ enters $y_{i-1}$ through $w_2$ and $y_i$ through $w_1$, so $\\partial L/\\partial x_i = w_2\\delta_{y_{i-1}} + w_1\\delta_{y_i}$, with a missing delta counted as 0 at the ends: the deltas padded with a zero at each end, convolved with the flipped kernel. Sliding $\\delta_y$ over $x$ is the **kernel's** gradient, and the sum of the deltas is the **bias's**.",
    },
    {
      stem: "A $2 \\times 2$ max-pooling window held $\\begin{pmatrix} 1 & 4 \\\\ 3 & 2 \\end{pmatrix}$ and its output's delta is $0.6$. What gradient does each of the four inputs receive?",
      choices: [
        { text: "$0.6$ for the 4 and $0$ for the other three inputs", correct: true },
        { text: "$0.15$ for each, the delta shared equally by all four" },
        { text: "$0.6$ for each, since every input was in the window" },
        { text: "$0.24$ for the 4, in proportion to its share of the sum" },
      ],
      why: "The output equals the 4, so its derivative is 1 with respect to the 4 and 0 with respect to the others: the delta is **routed** to the position of the maximum, which the forward pass has to remember. Sharing it equally, $0.6/4 = 0.15$ each, is the rule for **average** pooling.",
    },
    {
      stem: "The horizontal-line kernel $\\begin{pmatrix} -1 & -1 & -1 \\\\ 2 & 2 & 2 \\\\ -1 & -1 & -1 \\end{pmatrix}$ is centred on a one-pixel-wide vertical line of 1s on a background of 0s. What does it output?",
      choices: [
        { text: "$0$", correct: true },
        { text: "$6$" },
        { text: "$-3$" },
        { text: "$2$" },
      ],
      why: "The line covers the kernel's middle column, $-1 + 2 - 1 = 0$. The kernel's entries sum to zero and its positive weights lie along a horizontal row, so only a horizontal line, which covers the three 2s for $6$, lights it up. $-3$ is the response one row above or below a horizontal line, and $2$ ignores the $-1$s.",
    },
  ],
});
