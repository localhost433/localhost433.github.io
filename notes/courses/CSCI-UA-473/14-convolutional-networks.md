---
title: "14 - Deep Learning 2: Convolutional Networks"
date: "2026-10-29"
---

## What goes wrong when a fully connected network looks at an image?

[Note 13](note.html?course=CSCI-UA-473&note=13-neural-networks)'s multi-layer perceptron
learns its own features. It helps to split such a network in two. Every layer except the last
is a **feature extractor**, or **encoder**: it maps the input $x$ to a vector $z$, the
**representation** (also called an **embedding**). The last layer is a **classifier** or
**regressor**, the **decoder**, which reads $z$ and outputs the prediction $\hat y$, say the
digit "6". Training adjusts both halves together.

Now feed the network a handwritten 6 as a vector of pixel intensities, and move the 6 two pixels
to the right. To a person nothing has changed. To the network almost everything has: every
first-layer unit $z_{1j}$ takes a weighted sum over *all* the pixels with its own weight on each
one, so when the ink moves onto pixels with different weights, every $z_{1j}$ changes, every
$z_{2j}$ after them changes, and so does $\hat y$. The same goes for a slight rotation, a change
of scale, or the elastic warping of a hand that writes the 6 a little differently.

A fully connected network can only learn to ignore these changes by seeing them, so the
training set would have to contain the 6 at every position, angle and degree of warping, and
the same for every other digit. That is hard to arrange for one invariance and hopeless for all
of them. The lecture lists four problems with the fully connected design:

- trivial invariances (translation, rotation, scaling, elastic deformation) have to be learned
  from a large training set;
- it ignores **locality**, the fact that nearby pixels in an image are strongly correlated:
  the network would learn the same thing from the pixels in a fixed random order;
- every unit sees the whole image, so the parameter count explodes: a unit looking at a
  $100 \times 100$ image needs $10{,}000$ weights, and a hidden layer of $10{,}000$ such units
  needs $10^8$;
- features can only be combined into higher-order features *of the whole image*, never of a
  part of it.

All of this makes such networks hard to train. A **convolutional neural network** (CNN)
addresses most of it with three ingredients:

1. **Local receptive fields.** A hidden unit sees only a small local patch of the image, not
   all of it.
2. **Weight sharing.** The same set of weights is applied at every position in the image.
3. **Pooling.** The outputs of several neighbouring units are summarised into one output.

The first two together make the **convolution** operation, which is where the network gets its
name.

## The convolution operation in one dimension

Start with a sequence instead of an image. The input is a function $q(t)$ of a position
$t$, here 26 values labelled $a$ to $z$. The **kernel** $w(t)$ is a short sequence of $m$
numbers, here $m = 5$ with values $1, 2, 3, 4, 5$. Lay the kernel over the start of the input,
multiply the overlapping values pairwise and add; then slide the kernel one position and repeat:

$$
\begin{aligned}
h(1) &= 1a + 2b + 3c + 4d + 5e,\\
h(2) &= 1b + 2c + 3d + 4e + 5f,\\
h(3) &= 1c + 2d + 3e + 4f + 5g,\\
h(4) &= 1d + 2e + 3f + 4g + 5h, \quad \ldots
\end{aligned}
$$

The output sequence $h = q * w$ is the **convolution** of $q$ by the kernel $w$. The lecture
writes it as

$$
h(t) = (q * w)(t) = \sum_{j=1}^{m} w(j)\, q\Big(t - j + \frac{m}{2}\Big),
$$

a weighted sum of the $m$ input values around position $t$. In a network, the kernel values are
the **parameters**: the five numbers $1, 2, 3, 4, 5$ are what training learns, and every
output uses the same five.

### Stride, padding, and how long the output is

Four hyperparameters shape a convolution:

| Symbol | Name | Meaning |
|---|---|---|
| $m$ | kernel size | how many inputs each output sees |
| $s$ | stride | how far the kernel moves between outputs |
| $p$ | padding | how many zeros are added at each end of the input |
| $k$ | number of kernels | how many output sequences (feature maps) are produced |

The lecture's example uses the input $1, 2, -1, 1, -3$, the kernel $w = (1, 0, -1)$, so $m = 3$,
and padding $p = 1$, which puts a zero at each end: $0, 1, 2, -1, 1, -3, 0$. With stride
$s = 1$ the kernel visits all five windows:

$$
\begin{aligned}
0 \cdot 1 + 1 \cdot 0 + 2 \cdot (-1) &= -2, & 1 - (-1) &= 2, & 2 - 1 &= 1,\\
-1 - (-3) &= 2, & 1 - 0 &= 1,
\end{aligned}
$$

so the output is $(-2, 2, 1, 2, 1)$: five outputs from five inputs. Padding exists for exactly
this reason. Without it a size-3 kernel fits only three windows into five values, and every
further layer would shrink the sequence again.

<details>
<summary><b>Answer</b>: with stride $s = 2$ on the same padded input, what is the output?</summary>

$(-2, 1, 1)$. The kernel visits only the first, third and fifth windows, so the output keeps
every other entry of the stride-1 result. Stride is a cheap way to shrink a sequence: each step
of 2 halves its length.

</details>

The output length follows from counting window positions. An input of length $n$ padded to
$n + 2p$ holds a kernel of size $m$ at $n + 2p - m + 1$ positions with stride 1, and at every
$s$-th of them with stride $s$:

$$
n_{\text{out}} = \Big\lfloor \frac{n + 2p - m}{s} \Big\rfloor + 1.
$$

Check: $n = 5$, $p = 1$, $m = 3$ gives $5$ outputs at $s = 1$ and $\lfloor 4/2 \rfloor + 1 = 3$
at $s = 2$.

### One kernel per feature

A single kernel computes one feature at every position. To compute several features, use $k$
kernels $w_1, \ldots, w_k$, each sliding over the same input and producing its own output
sequence:

$$
h_1 = q * w_1, \quad h_2 = q * w_2, \quad \ldots, \quad h_k = q * w_k.
$$

Each $h_i$ is a **feature map**. With $w_2 = (6, 7, 8, 9, 10)$, for instance,
$h_2(1) = 6a + 7b + 8c + 9d + 10e$.

> **Beyond the lecture.** The formula and the worked example disagree about direction. In the
> sum $\sum_j w(j)\, q(t - j + m/2)$ the input index *decreases* as $j$ increases, so $w(1)$
> multiplies the rightmost input of the window: the kernel is applied flipped, which is the
> mathematical definition of convolution. The $a \ldots z$ example and the
> $(1, 0, -1)$ example both apply it unflipped, $w(1)$ on the leftmost input, which is
> **cross-correlation**: $h(t) = \sum_j w(j)\, q(t + j - 1)$. Flipping $(1, 0, -1)$ would turn
> the example's output into $(2, -2, -1, -2, -1)$. Deep-learning libraries (PyTorch's
> `nn.Conv1d`, `nn.Conv2d`) compute cross-correlation and call it convolution, and for a learned
> kernel the difference is harmless: training simply learns the flipped kernel. It matters when
> you apply a kernel by hand, and in the backward pass below. The formula's $m/2$ also only
> makes sense for even $m$ as written; for odd $m$ read it as $\lfloor m/2 \rfloor$.

## Convolution in two dimensions

An image is a two-dimensional grid of pixels, so the kernel becomes a small grid too and slides
in both directions. The lecture's example takes a $3 \times 4$ input

$$
\begin{pmatrix} a & b & c & d \\ e & f & g & h \\ i & j & k & l \end{pmatrix}
\quad\text{and a } 2 \times 2 \text{ kernel}\quad
\begin{pmatrix} w & x \\ y & z \end{pmatrix},
$$

with $s = 1$ and $p = 0$. The kernel fits at two vertical and three horizontal positions, so the
output is $2 \times 3$:

$$
\begin{pmatrix}
aw + bx + ey + fz & bw + cx + fy + gz & cw + dx + gy + hz \\
ew + fx + iy + jz & fw + gx + jy + kz & gw + hx + ky + lz
\end{pmatrix}.
$$

Each output entry is the sum of the elementwise product of the kernel with the patch under
it, and the output-length formula applies to each axis separately: rows
$(3 - 2)/1 + 1 = 2$, columns $(4 - 2)/1 + 1 = 3$.

### What does a kernel detect?

A kernel responds most strongly to patches that look like itself. The lecture applies five
hand-made kernels to a photograph of the Eiffel Tower:

| Kernel | Effect |
|---|---|
| $5 \times 5$ of all ones | **blurring**: each output is the sum of a $5 \times 5$ neighbourhood |
| $\begin{pmatrix} 0 & 1 & 0 \\ 1 & -4 & 1 \\ 0 & 1 & 0 \end{pmatrix}$ | **edge detection**: near zero on flat regions, large where intensity changes |
| $\begin{pmatrix} -1 & -1 & -1 \\ 2 & 2 & 2 \\ -1 & -1 & -1 \end{pmatrix}$ | **horizontal line** detection |
| $\begin{pmatrix} -1 & 2 & -1 \\ -1 & 2 & -1 \\ -1 & 2 & -1 \end{pmatrix}$ | **vertical line** detection |
| $\begin{pmatrix} 2 & -1 & -1 \\ -1 & 2 & -1 \\ -1 & -1 & 2 \end{pmatrix}$ | **135° line** detection (top left to bottom right) |

The last four kernels share a design. Their entries sum to zero, so on a region of constant
intensity the positive and negative weights cancel and the output is 0. Each places its positive
weights along a line, so a thin bright line in that direction lands on the $2$s and lights the
output up, while a line in another direction crosses the kernel through one $2$ and two $-1$s
and cancels.

The figure below runs the five kernels on a photograph of the Eiffel Tower, as the lecture
does, reduced to 48 by 102 pixels so that every pixel and every window can be seen. Tap a
pixel to see the window of pixel values under the kernel and how the weighted sum comes out. Before switching to the horizontal kernel, decide which parts of the tower it will
keep.

```artifact src=demos/conv-kernels.jsx
```

A CNN does not use hand-made kernels. It starts from random ones and learns the values by
gradient descent, and the kernels of a trained network's first layer typically end up looking
like these: edge, line and blob detectors at various orientations.

> **Beyond the lecture.** The all-ones kernel adds 25 pixels, so it also multiplies the
> brightness by 25; the lecture's blurred picture looks normal only because the plotting
> routine rescales the output to the display range. A true local average divides by 25. The
> same scale issue is invisible in a CNN, where the next layer's weights absorb it.

## Why so few parameters? Sparse connectivity and weight sharing

Draw a convolution as a layer of a network: inputs $x_1, \ldots, x_5$ below, outputs
$s_1, \ldots, s_5$ above, an edge wherever an input contributes to an output. With a kernel of
width 3:

- **viewed from below**, input $x_3$ feeds only the three outputs $s_2, s_3, s_4$, where a
  fully connected layer would feed all five;
- **viewed from above**, output $s_3$ depends only on $x_2, x_3, x_4$, the **receptive field**
  of $s_3$, where a fully connected layer would make it depend on all five.

This is **sparse connectivity**: a layer of width $n$ has about $mn$ edges instead of $n^2$.
It does not stop a deep network from seeing the whole image. In a second convolutional layer, a
unit sees three first-layer units, each of which sees three inputs, so its receptive field in
the input is five values wide; every extra layer of width-3 kernels adds two more. The early
layers compute local features, and later layers combine them into features of larger and larger
regions, which was the fourth complaint about the fully connected design.

**Weight sharing** cuts the count further. In a convolutional layer the trainable parameters
are the kernel's entries and nothing else, because every output in a feature map is computed by
the same kernel. A layer with $k$ feature maps has $k$ kernels, so the number of feature maps
sets the number of weights.

When the input has several **channels** (the three colour channels of a photograph, or the
$k$ feature maps of the previous layer), each kernel spans all of them: a kernel on a
$C_{\text{in}}$-channel input is $F \times F \times C_{\text{in}}$ and sums over all channels at
once. A layer of $k$ such kernels, each with a bias, has

$$
k\,(F^2 C_{\text{in}} + 1)
$$

parameters, no matter how large the image is. Six $5 \times 5$ kernels on a $28 \times 28$
grey-scale image have $6 \cdot 26 = 156$ parameters and produce six $24 \times 24$ feature
maps. A fully connected layer with the same $3{,}456$ outputs would need
$3{,}456 \cdot 785 = 2{,}712{,}960$.

Weight sharing also explains how a CNN handles a shifted 6. Because the same kernel is applied
everywhere, shifting the input shifts the feature map by the same amount and leaves its values
unchanged: a stroke detector that fires on the 6's loop at one position fires on it at any
position. In the standard terminology, convolution is **equivariant** to translation. The
feature map still moves, though, and the next ingredient is what turns "moves with the input"
into "does not change".

## Pooling: a summary of each neighbourhood

A **pooling** layer usually follows a convolutional layer. It replaces the network's output at
each location with a summary statistic of the nearby outputs. The most common is **max
pooling**, which reports the largest value in each neighbourhood. With $2 \times 2$ windows and
stride 2, a $4 \times 4$ feature map becomes $2 \times 2$:

$$
\begin{pmatrix}
1 & 1 & 2 & 4 \\
5 & 6 & 7 & 8 \\
3 & 2 & 1 & 0 \\
1 & 2 & 3 & 4
\end{pmatrix}
\;\longrightarrow\;
\begin{pmatrix} 6 & 8 \\ 3 & 4 \end{pmatrix}.
$$

Other summaries are the **average** of the neighbourhood (here $3.25, 5.25, 2, 2$), its
**$L^2$ norm**, and a **weighted average** that weighs each value by its distance from the
centre pixel. Pooling has no trainable parameters: the window size and stride are its only
hyperparameters.

Why does pooling help with invariance? The lecture shows a row of detector outputs
$0.1, 1, 0.2, 0.1$ feeding a max pool over windows of three neighbours with stride 1, which
gives $1, 1, 1, 0.2$. Shift the input by one position and *every* detector value changes:
the row reads $0.3, 0.1, 1, 0.2$. The pooled row reads $0.3, 1, 1, 1$, so only two of its four
values changed. The strong response of 1 is still inside most of the windows, and the max does
not care where in the window it sits. Small shifts of the input therefore barely move the pooled
output, and a stack of convolution and pooling layers tolerates larger shifts at each level.

The lecture also notes a practical use: pooling can turn an input of variable size into an
output of fixed size, which a fully connected layer at the end of the network requires.

> **Beyond the lecture.** The lecture says pooling makes the network invariant to translation
> and rotation. Two qualifications. Max pooling over space gives invariance only to *small*
> translations, up to about the window size; a larger shift moves the response into a
> different window. And it gives no rotation invariance on its own: a rotated stroke excites a
> different kernel, not the same kernel at a nearby position. Rotation invariance can be
> learned by pooling *across* feature maps whose kernels detect rotated versions of one pattern
> (Goodfellow, Bengio and Courville, *Deep Learning*, section 9.3). Likewise, mapping a
> variable-size input to a fixed size needs pooling windows that scale with the input, for
> example **global average pooling**, one average per feature map; a fixed $2 \times 2$ window
> just halves whatever size it is given.

## Backpropagation through a convolution layer

Training a CNN is still gradient descent with
[backpropagation](note.html?course=CSCI-UA-473&note=13-neural-networks); what is new is the
derivative of a convolution. The lecture's example is the smallest one with weight sharing in
it: input $x = (x_1, x_2, x_3, x_4)$, kernel $w = (w_1, w_2)$ with bias $b$, and output
$y = (y_1, y_2, y_3)$, where

$$
\begin{aligned}
y_1 &= x_1 w_1 + x_2 w_2 + b,\\
y_2 &= x_2 w_1 + x_3 w_2 + b,\\
y_3 &= x_3 w_1 + x_4 w_2 + b.
\end{aligned}
$$

As in note 13, the backward pass arrives at this layer knowing the loss's derivative with
respect to each output,

$$
\delta_y = (\delta_{y_1}, \delta_{y_2}, \delta_{y_3}) =
\Big(\frac{\partial L}{\partial y_1}, \frac{\partial L}{\partial y_2}, \frac{\partial L}{\partial y_3}\Big),
$$

and has to produce two things: $\partial L / \partial w$, to update the kernel, and
$\partial L / \partial x$, to pass further back to the layer that produced $x$.

### The kernel's gradient is a convolution of the input with the deltas

By the chain rule, $\dfrac{\partial L}{\partial w} = \dfrac{\partial L}{\partial y} \cdot
\dfrac{\partial y}{\partial w} = \delta_y \cdot \dfrac{\partial y}{\partial w}$, and the
Jacobian of the outputs with respect to the weights can be read off the three equations:

$$
\frac{\partial y}{\partial w} =
\begin{pmatrix}
\partial y_1/\partial w_1 & \partial y_1/\partial w_2 \\
\partial y_2/\partial w_1 & \partial y_2/\partial w_2 \\
\partial y_3/\partial w_1 & \partial y_3/\partial w_2
\end{pmatrix}
=
\begin{pmatrix} x_1 & x_2 \\ x_2 & x_3 \\ x_3 & x_4 \end{pmatrix}.
$$

Multiplying,

$$
\frac{\partial L}{\partial w} =
\begin{pmatrix} \delta_{w_1} \\ \delta_{w_2} \end{pmatrix} =
\begin{pmatrix}
x_1\delta_{y_1} + x_2\delta_{y_2} + x_3\delta_{y_3} \\
x_2\delta_{y_1} + x_3\delta_{y_2} + x_4\delta_{y_3}
\end{pmatrix}
= x * \delta_y .
$$

The gradient of the kernel is itself a convolution: slide the three deltas over the input as if
they were a kernel. The sum has three terms because $w_1$ is shared by three outputs, and a
shared weight collects one contribution from every place it is used. Each term is note 13's rule
"delta at the output times the value at the input", $\delta_{y_i} x_{i}$ for $w_1$ and
$\delta_{y_i} x_{i+1}$ for $w_2$. The bias appears in every output with coefficient 1, so
$\partial L/\partial b = \delta_{y_1} + \delta_{y_2} + \delta_{y_3}$.

With numbers: $x = (1, 2, -1, 3)$, $w = (0.5, -1)$, $b = 0.2$, and suppose the layers above
return $\delta_y = (0.1, -0.2, 0.3)$. Then

$$
\begin{aligned}
\frac{\partial L}{\partial w_1} &= 1(0.1) + 2(-0.2) + (-1)(0.3) = -0.6,\\
\frac{\partial L}{\partial w_2} &= 2(0.1) + (-1)(-0.2) + 3(0.3) = 1.3,
\end{aligned}
$$

and $\partial L/\partial b = 0.2$. A finite-difference check of $L = \delta_y \cdot y$ gives the
same three numbers.

### The input's gradient

The input's gradient is what the layer below needs. Each $x_i$ appears in at most two outputs,
once multiplied by $w_1$ and once by $w_2$. Before opening the answer, work out
$\partial L/\partial x_2$ and the pattern for the rest.

<details>
<summary><b>Answer</b></summary>

$x_2$ appears in $y_1$ with coefficient $w_2$ and in $y_2$ with coefficient $w_1$, so
$\partial L/\partial x_2 = w_2\delta_{y_1} + w_1\delta_{y_2}$. All four:

$$
\begin{aligned}
\frac{\partial L}{\partial x_1} &= w_1\delta_{y_1}, &
\frac{\partial L}{\partial x_2} &= w_2\delta_{y_1} + w_1\delta_{y_2},\\
\frac{\partial L}{\partial x_3} &= w_2\delta_{y_2} + w_1\delta_{y_3}, &
\frac{\partial L}{\partial x_4} &= w_2\delta_{y_3}.
\end{aligned}
$$

This is again a convolution: pad $\delta_y$ with a zero at each end, $(0, \delta_{y_1},
\delta_{y_2}, \delta_{y_3}, 0)$, and slide the *flipped* kernel $(w_2, w_1)$ over it. Every
input gets a gradient, including the edge inputs $x_1$ and $x_4$ that only one output reads,
so the result has the input's length 4. In the numerical example the input gradient is
$(0.05, -0.2, 0.35, -0.3)$.

</details>

So the backward pass through a convolution layer is two more convolutions, which is why the
same fast convolution code serves training as well as prediction. The flip in the input
gradient is where the difference between convolution and cross-correlation from the 1D section
shows up: a layer that computes one in the forward pass computes the other in the backward pass.

### Backpropagation through a pooling layer

Pooling has no parameters, so only the input's gradient is needed. The lecture leaves it as an
exercise.

<details>
<summary><b>Answer</b></summary>

For **max pooling**, each output equals one of its inputs, the one that achieved the maximum,
so the derivative of the output is 1 with respect to that input and 0 with respect to the
others. The backward pass routes each output's delta to the position of the maximum (which the
forward pass has to record) and gives every other position in the window a gradient of zero. In
the $4 \times 4$ example, only the 6, 8, 3 and 4 receive gradient. If windows overlap, a
position that was the maximum of several windows receives the sum of their deltas.

For **average pooling** over $n$ values, each input has derivative $1/n$, so each output's delta
is shared equally: every input in the window receives $\delta/n$.

</details>

## A complete convolutional network

A full CNN stacks these pieces. The lecture's network for MNIST digits:

| Layer | Operation | Output shape | Parameters (with $n_1 = 6$, $n_2 = 16$, $n_3 = 120$) |
|---|---|---|---|
| input | grey-scale image | $28 \times 28 \times 1$ | |
| conv 1 | $n_1$ kernels, $5 \times 5$, no padding | $24 \times 24 \times n_1$ | $n_1(25 + 1) = 156$ |
| pool 1 | max, $2 \times 2$, stride 2 | $12 \times 12 \times n_1$ | $0$ |
| conv 2 | $n_2$ kernels, $5 \times 5 \times n_1$, no padding | $8 \times 8 \times n_2$ | $n_2(25 n_1 + 1) = 2{,}416$ |
| pool 2 | max, $2 \times 2$, stride 2 | $4 \times 4 \times n_2$ | $0$ |
| flatten | stack the maps into one vector | $16 n_2 = 256$ | $0$ |
| fc 3 | fully connected, ReLU, dropout | $n_3$ | $(16 n_2 + 1)\, n_3 = 30{,}840$ |
| fc 4 | fully connected, softmax | $10$ | $(n_3 + 1) \cdot 10 = 1{,}210$ |

"No padding" is what libraries call **valid** padding: $p = 0$, so each $5 \times 5$
convolution shrinks the map by 4 in each direction, $28 - 5 + 1 = 24$ and $12 - 5 + 1 = 8$. Each
pooling layer halves it. The channel counts $n_1, n_2, n_3$ are hyperparameters; the table uses
6, 16 and 120, the widths of LeCun's LeNet-5, to put numbers on it.

Read top to bottom, the table is the encoder and decoder from the start of the note. The
convolution and pooling layers are the feature extractor: they turn the $28 \times 28$ image into
a 256-number representation built from local features. The two fully connected layers are a
small note-13 network that classifies that representation, with a softmax output and
cross-entropy loss for the ten mutually exclusive digits.

The whole network has $34{,}622$ parameters, fewer than half of the $79{,}510$ in note 13's
784-100-10 perceptron, and the convolutional layers account for only $2{,}572$ of them. Almost
all the weights sit in the first fully connected layer, a pattern that holds for most classic
CNNs.

> **Beyond the lecture.** Fewer parameters is not guaranteed. With the widths common in
> PyTorch's MNIST examples, $n_1 = 32$, $n_2 = 64$, $n_3 = 128$, the same architecture has
> $184{,}586$ parameters, more than the perceptron, and it still generalizes better. What the
> convolutional layers buy is not a smaller count but a better *use* of the count: weights that
> are reused at every position, and an architecture that builds locality and approximate
> translation invariance in rather than learning them from data. In the language of
> [note 6](note.html?course=CSCI-UA-473&note=06-overfitting-validation), the architecture
> shrinks the hypothesis set in a direction that matches the problem.

## Practice

```artifact src=demos/practice-14.jsx math
```

---

> **About this note.** The lecture runs from the limits of fully connected networks on images,
> through the 1D and 2D convolution operation, its hyperparameters and some hand-made kernels,
> sparse connectivity and weight sharing, and pooling, to backpropagation through a convolution
> layer and a complete CNN for MNIST. The syllabus puts it on 10/29. The 1D and 2D examples, the
> stride and padding figure, the max-pooling example and the pooling-invariance figure come from
> Srihari's CSE676 slides (after Goodfellow, Bengio and Courville, chapter 9), and the full
> architecture from a Towards Data Science article. The lecture's tower photograph carries no
> credit, so the figure uses a public-domain one by Benh LIEU SONG from Wikimedia Commons. The lecture states but does not derive the
> input gradient $\partial L/\partial x$ and leaves pooling's backward pass as an exercise; both
> are worked out above. The parameter counts, the backpropagation numbers (checked against
> finite differences) and the output sizes were computed in Python. The equivariance terminology
> and the comparison with note 13's perceptron are additions.
>
> Next up: note 15 turns from images to sequences with recurrent networks. The syllabus's 10/30
> recitation trains a CNN on MNIST, and the 11/3 lecture moves on to non-parametric methods:
> nearest neighbours and decision trees.
