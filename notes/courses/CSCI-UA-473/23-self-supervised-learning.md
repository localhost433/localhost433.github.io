---
title: "23 - Self-Supervised Learning: Contrastive Learning, Pretext Tasks & Masked Prediction"
date: "2026-12-08"
---

## Which X-rays should a radiologist label first?

A shoulder fracture has to be diagnosed correctly, and it is rare: a radiologist in training may
see too few cases to recognize every form it takes, so on an ordinary reading day one can be
missed. A system that detects shoulder fractures would be valuable, and training it needs labelled
examples.

Suppose a hospital has a large pool of unlabelled shoulder X-rays and a clinician who can annotate
some of them. Because fractures have a low prevalence, labelling the pool in random order spends
almost all of the clinician's time on normal shoulders, and brute-force labelling does not scale.
A better plan is to find the **informative** images and label those first: take one X-ray known to
show a fracture, find the images in the pool that look most like it, and send those to the
clinician.

"Look most like it" needs a distance between images, and the distance between raw pixel values
is a poor one. The same shoulder photographed with a different exposure, slightly shifted or
slightly rotated, is far away in pixel space, while two different shoulders taken under the same
conditions can be close. The distance has to be measured in a learned representation instead,
and the question of this note is how to learn one without labels.

## What should a representation capture?

A deep model for the shoulder problem has two parts. A **feature extractor**, the encoder $F_{W_1}$,
maps the image to a vector $z$, called the **representation** or **embedding**. A classifier or
regressor on top, the decoder $D_{W_2}$, maps $z$ to the outputs the clinic wants: normal or
abnormal, and where the abnormality is.

For the decoder's job to be easy, $z$ should have two properties.

1. **Invariant** to artifacts that do not change the diagnosis. Two X-rays of one shoulder with
   different exposure, sharpness, position or rotation should get nearly the same $z$.
2. **Discriminative.** Shoulders that differ in what matters, a fracture against a healthy bone,
   should get clearly different $z$.

There are three ways to train such an encoder.

- **Fully supervised learning** gathers a large, representative labelled data set. This works, but
  every label costs a radiologist's time.
- **Unsupervised learning** trains an autoencoder, as in
  [note 20](note.html?course=CSCI-UA-473&note=20-nonlinear-dimensionality-reduction), to
  reconstruct its input through a bottleneck. It needs no labels, but nothing in the
  reconstruction loss asks $z$ to separate a fracture from a normal bone. Getting the exposure
  right lowers the loss as much as getting the fracture right, so the representation is not
  guaranteed to be discriminative.
- **Self-supervised learning** (SSL) uses auxiliary information that comes with the data for free,
  and trains on a task built from it. The labels of that task are generated automatically, so any
  amount of unlabelled data can be used.

### Three families of self-supervised methods

| | Pretext tasks | Reconstruction | Joint embeddings |
|---|---|---|---|
| Idea | invent a classification task whose label comes for free | hide or corrupt part of the input and predict it back | encode two related inputs and make their embeddings agree |
| Examples | rotation angle, relative position of patches, jigsaw, colorization | denoising autoencoders, inpainting, masked autoencoders (MAE); in text, BERT and GPT | contrastive (uses dissimilar pairs): DrLIM, MoCo, SimCLR, CLIP; non-contrastive: BYOL, SimSiam, DINO, VICReg |

Whatever the family, the model and its training must rule out **trivial solutions**, ways of
solving the auxiliary task that teach the encoder nothing. An autoencoder allowed to copy its input
is the standard example, and each method below comes with its own device for blocking one.

## Contrastive learning

### Pulling similar pairs together

Joint embedding methods start from pairs of inputs that are known to be similar, such as two X-rays
of the same shoulder. Both go through the encoder,

$$
z_1 = F_W(x_1), \qquad z_2 = F_W(x_2),
$$

and a distance function compares the embeddings, usually the Euclidean distance
$D(z_1, z_2) = \lVert z_1 - z_2 \rVert$. When the two encoders are identical and share the same
weights $W$, the pair of them is called a **siamese network**. Training lowers the loss
$L_{sim} = D(z_1, z_2)^2$ over the similar pairs, so that inputs known to be alike end up close
together in the embedding space.

### What happens when pairs are only pulled together?

The figure trains a small encoder this way. Four X-rays each appear as three views. A view is
described by three numbers: two that carry what is in the picture, and an exposure that changes at
random from view to view, the artifact the encoder should learn to ignore. The encoder is linear,
$z = W x$ with $W \in \mathbb{R}^{2 \times 3}$, and gradient descent lowers $L_{sim}$ over the
pairs of views of the same X-ray, starting from a $W$ that leans heavily on exposure.

```artifact src=demos/contrastive-collapse.jsx math
```

With pull alone, every embedding shrinks toward one point. A constant encoder, $F_W(x) = c$ for
every input, gives $D = 0$ for every pair and therefore a perfect $L_{sim} = 0$, and it is useless:
it maps a fractured shoulder and a healthy one to the same place. This is the **collapse problem**,
and $L_{sim}$ alone will almost surely find it. There are two ways out. One also pushes dissimilar
pairs apart, which is the subject of the rest of this section. The other avoids collapse with no
dissimilar pairs at all, by tricks in the architecture and the training (callout below).

> **Beyond the lecture.** The non-contrastive joint embedding methods of the table block collapse
> without negatives. BYOL and SimSiam put an extra predictor network on one branch and stop the
> gradient through the other, so the two branches cannot drift to a constant together (Grill et
> al., 2020; Chen and He, 2021). VICReg adds a term that keeps the standard deviation of every
> embedding coordinate above a threshold across the batch, which a collapsed encoder violates
> (Bardes, Ponce and LeCun, 2022).

### Pushing dissimilar pairs apart

The second loss acts on pairs known to be **dissimilar**, $x_1$ and $\bar x_2$ from different
X-rays:

$$
L_{dsim} = \max\{0, \, m - D(z_1, \bar z_2)\}^2 .
$$

A dissimilar pair closer than the margin $m$ pays, and the gradient pushes its embeddings apart; a
pair already farther apart than $m$ costs nothing, so the push stops once the pair is far enough.
A loss that simply rewarded distance, such as $-D^2$, could be lowered forever by scaling every
embedding up; the margin keeps $L_{dsim}$ between $0$ and $m^2$. The full objective is

$$
L = L_{sim}\big(D(z_1, z_2)\big) + L_{dsim}\big(D(z_1, \bar z_2)\big),
$$

summed over the similar and the dissimilar pairs. A physical picture fits: each embedding is tied
to its similar partners by springs that contract and to its dissimilar ones by springs that
stretch, but only within distance $m$. Training lets the system of springs settle.

In the figure, **Pull and push** runs the same descent on $L$ with $m = 1$. The embeddings keep
their spread, the three views of each X-ray gather, and the weight $W$ puts on the exposure
coordinate falls from $0.81$ to $0.10$. The encoder has become invariant to exposure without ever
being told what exposure is: the similar pairs differed in exposure and the dissimilar pairs
differed in content.

> **Beyond the lecture.** This pair of losses is DrLIM, "dimensionality reduction by learning an
> invariant mapping" (Hadsell, Chopra and LeCun, 2006), usually written with a factor $\frac12$ on
> each term. It is sometimes written with a similarity $\mathrm{sim}(z_1, z_2)$ in place of
> $D(z_1, z_2)$; the margin term only makes sense for a distance, which is small for close pairs.

### Where do similar pairs come from?

Similar pairs may be given, or they can be made. The usual way to make them takes one image $x$,
draws two random transformations $t_1$ and $t_2$ from a family of **augmentations** (crop, rotate,
brighten for one view; crop, rotate, blur, change contrast for the other), and declares the two
views a similar pair. Every other image in the batch supplies the dissimilar partners, the
**negatives**.

The invariances asked for at the start of the note, to exposure, sharpness, translation and
rotation, are exactly the augmentations chosen. Augmentations therefore encode the designer's
assumptions about what does not matter. A crop that cuts out the fracture makes a bad positive pair,
since the two views then disagree on the one thing the clinic cares about, and an augmentation
family for fracture detection should avoid it.

Pairs can also come from the data itself: two images from the same patient case, or an image and
its radiology report.

One cost of building pairs this way shows up when two different X-rays in a batch both show a
fracture. Each is then the other's negative, and the loss pushes them apart although a radiologist
would group them. Contrastive learning with augmented pairs only knows that each image is its own
thing, so the encoder learns to tell individual images apart. Images of the same kind still tend to
land nearer each other than unrelated ones, because the features that separate one fracture image
from a healthy shoulder are shared by other fracture images, but these false negatives work against
that. Where labels exist, supervised contrastive learning (Khosla et al., 2020) makes same-class
images positives instead.

### One framework, many encoders

The general loss leaves four choices open, and the methods in the literature differ in how they
make them, mostly in how they define similarity and which loss they optimize:

- the **inputs**: images, text, speech, or a pair of different kinds;
- the **encoder**: any differentiable function, a convolutional network, a fully connected
  network, a transformer, a linear map;
- the **distance** or similarity between embeddings;
- the **contrastive loss**.

When the two inputs are of different kinds, such as an X-ray and the words "shoulder fracture", the
two branches use different encoders, $F_{W_1}$ for the image and $G_{W_2}$ for the text, that map
into the same embedding space. DrLIM, MoCo, SimCLR and SimSiam are among the many instances.

## InfoNCE: one positive against the whole batch

DrLIM compares an embedding with one dissimilar partner at a time, through a hard margin. The most
widely used contrastive loss compares it with every negative in the batch at once. A batch of $N$
images gives $2N$ augmented views, and view $i$ has one positive, the other view of its own image,
written $i^+$. Its loss is

$$
L_i = -\log \frac{\exp\big(\mathrm{sim}(z_i, z_{i^+}) / \tau\big)}{\sum_{k \ne i} \exp\big(\mathrm{sim}(z_i, z_k) / \tau\big)} ,
\qquad
\mathrm{sim}(u, v) = \frac{u^\top v}{\lVert u \rVert \, \lVert v \rVert} ,
$$

where $\mathrm{sim}$ is the cosine similarity and $\tau > 0$ is a **temperature**. The sum in the
denominator runs over the $2N - 1$ other views, the positive included, so the fraction is a
softmax and $L_i$ is its cross-entropy, the output layer and loss of a $K$-class network in
[note 13](note.html?course=CSCI-UA-473&note=13-neural-networks). InfoNCE turns each view into a
$(2N - 1)$-way classification problem: which of the other views came from the same image as me? The
total loss averages $L_i$ over all $2N$ views.

```artifact src=demos/contrastive-batch-matrix.jsx static
```

Take $N = 256$ images. What loss does an encoder that has collapsed to a single point get?

<details><summary><b>Answer</b></summary>

Every pair of embeddings is identical, so every cosine similarity is 1 and every term of the
softmax is equal. There are $2N - 1 = 511$ candidates, the positive gets probability $1/511$, and
$L_i = -\log(1/511) = \log 511 \approx 6.24$, the loss of guessing at random. Collapse no longer
minimizes the loss, because the negatives in the denominator keep it at the level of chance.

</details>

### How does the temperature divide the push?

Write $s_k = \mathrm{sim}(z_i, z_k)$ and $p_k$ for the softmax probability of candidate $k$. The
gradient of $L_i$ with respect to a negative's similarity is

$$
\frac{\partial L_i}{\partial s_k} = \frac{p_k}{\tau} ,
$$

so gradient descent lowers each negative's similarity in proportion to its probability, and $p_k$ is
that negative's share of the push. The temperature changes those shares. In the figure, one view of
a batch of four images has a positive at cosine similarity $0.8$ and six negatives from $0.6$ down
to $-0.5$:

```artifact src=demos/infonce-temperature.jsx math
```

A low temperature makes the softmax sharp, and the **hardest negatives**, those most similar to the
view, receive almost all of the push. This is also why more negatives help: a larger batch is more
likely to contain negatives close to the view, and those are the ones that teach the encoder fine
distinctions. A very low temperature, on the other hand, ignores all but a few negatives and makes
training sensitive to the hardest ones, some of which may be false negatives.

> **Beyond the lecture.** The name comes from noise-contrastive estimation; the loss was introduced
> for contrastive predictive coding (van den Oord, Li and Vinyals, 2018). SimCLR calls it NT-Xent,
> the normalized temperature-scaled cross-entropy. In CLIP, $\tau$ is not fixed but learned with the
> other parameters.

### SimCLR and MoCo

**SimCLR** (Chen et al., 2020) is the recipe above taken literally: two augmented views of each
image in one big batch, one encoder $F_W$ for both, and InfoNCE over the batch.

- The composition of augmentations matters most. Random crops combined with colour distortion and
  blur do far better than any single augmentation.
- The loss is computed on $z = g(h)$, where $h$ is the encoder's output and $g$ is a small
  **projection head**. For downstream tasks, $h$ is kept and $g$ is thrown away.
- More negatives help, which means batches of thousands of images.

That last point is the problem **MoCo** (He et al., 2020) addresses. Many negatives need huge
batches, and huge batches need a lot of GPU memory. MoCo reuses embeddings of images from recent
batches, called **keys**, as negatives, kept in a queue (65,536 of them, for example): each new
batch's keys go in and the oldest leave. The keys are computed by a **momentum encoder**, a slowly
moving average of the main encoder's weights, so that keys computed several batches ago and keys
computed now stay comparable. The loss is the same InfoNCE; only the negatives come from the queue
instead of the batch.

> **Beyond the lecture.** MoCo updates the momentum encoder's weights $\theta_k$ from the main
> encoder's weights $\theta_q$ by $\theta_k \leftarrow m\,\theta_k + (1 - m)\,\theta_q$ with
> $m = 0.999$, and only the main encoder receives gradients. Copying the main encoder outright
> ($m = 0$) failed to train in the paper's experiments, which is the evidence that the keys must
> change slowly.

### CLIP: X-rays against their captions

CLIP (Radford et al., 2021) applies the same loss across two modalities. An image encoder $F_{W_1}$
and a text encoder $G_{W_2}$ map a batch of $N$ (image, caption) pairs into the same space, and the
$N \times N$ matrix of similarities between every image and every caption is the object of the
loss. The matching pairs on the diagonal are the positives; every other cell is a negative. InfoNCE
is applied over each row, which caption belongs to this image, and over each column, which image
belongs to this caption, and the two are averaged,
$L = \frac12 (L_{\text{image} \to \text{text}} + L_{\text{text} \to \text{image}})$.

A toy batch of four X-rays with captions that describe what is visible shows what the loss
demands: "frontal shoulder X-ray", "frontal chest X-ray", "shoulder X-ray, arm out to the side" and
"shoulder X-ray with a large R marker". Three of the four images are shoulders, so matching each
image to its own caption requires the encoders to capture the view, the arm position and the marker,
not only the body part.

- The training set was 400 million image and caption pairs collected from the web.
- It classifies **zero-shot**, with no task-specific training: embed prompts such as "an X-ray of a
  shoulder fracture" and "a normal shoulder X-ray", embed the image, and pick the closest prompt.
- Radiology reports are free paired text. ConVIRT (Zhang et al., 2022) trained on image and report
  pairs, and its encoder matched or beat ImageNet initialization while using only 10% of the
  labels.

### Which X-rays does the clinician see first?

With a trained encoder the labelling problem of the first section has a direct answer. Take the
query, a shoulder image with a fracture; compute the distance from its embedding to the embedding
of every image in the pool; rank the pool in increasing order of that distance. Images mapped close
to the query are the most likely to be relevant, and the clinician labels them first. Since the
embeddings are invariant to exposure, position and rotation, the distance ignores how each X-ray
was taken.

## Pretext tasks: inventing a label

A second family does not need a notion of similarity between data points. It defines an
**auxiliary task** that asks something about a single input, generates the labels of that task
automatically, and trains the encoder to predict them. No one labels anything, so the task can
use as much data as exists. The methods differ in how the auxiliary labels are defined:
**discriminative** methods predict class labels, **generative** methods produce part of the input
or all of it (next section). Pretext tasks are sometimes called non-contrastive methods, a term
with a second meaning (callout below).

- **Rotation** (RotNet; Gidaris, Singh and Komodakis, 2018). Rotate each image by $0°$, $90°$,
  $180°$ or $270°$ and ask a network which rotation was applied, a 4-way classification. Telling
  which way is up for a dog or a shoulder requires recognizing the dog or the shoulder.
- **Colorization** (Zhang, Isola and Efros, 2016). Give the network a grayscale image and ask for
  the colour image. To colour a scene correctly, a model must be able to identify the objects in
  it: the sky is blue, grass is green, a fire truck is red.
- **Context prediction** (Doersch, Gupta and Efros, 2015). Take a patch from an image and one of
  its eight neighbouring patches, and ask for the relative position of the second, an 8-way
  classification. Two copies of a CNN with shared weights encode the patches, and their features
  are concatenated before the classifier. Estimating where the ear of a cat sits relative to its
  eye needs some understanding of cats. Patches that look alike in the learned feature space turn
  out to be semantically alike, much as with the features of a supervised network (AlexNet), and far
  more than with a randomly initialized one.
- **Jigsaw puzzles** (Noroozi and Favaro, 2016). Cut the image into 9 tiles, shuffle them, and ask
  for the permutation that unscrambles them, rather than the position of one patch.

Context prediction leaves a gap between the two patches and shifts each one slightly at random.
Why?

<details><summary><b>Answer</b></summary>

Without the gap, the task has a low-level shortcut. Lines, edges and textures that cross the border
between adjacent patches continue from one patch into the other, and matching them reveals the
relative position without any understanding of the object. The gap and the random jitter break
that continuity, so the network has to recognize parts and their arrangement. Task design blocking
low-level shortcuts is how pretext tasks rule out their trivial solutions.

</details>

> **Beyond the lecture.** Doersch et al. found a subtler shortcut as well: chromatic aberration, the
> slight colour fringing of camera lenses that grows toward the edges of a photograph, lets a
> network tell where in the frame a patch came from. They removed it by dropping colour information
> from the patches. "Non-contrastive" also names the joint embedding methods without negatives in
> the table of families (BYOL, SimSiam, VICReg), and in the literature it usually has that meaning.

## Reconstruction: hiding part of the input

The generative methods train an encoder by asking a decoder to produce the input, or part of it,
from the encoder's output. The autoencoder of note 20 is the simplest:

$$
x \in \mathbb{R}^d \;\xrightarrow{\text{encoder}}\; z \in \mathbb{R}^p \;\xrightarrow{\text{decoder}}\; \hat x \in \mathbb{R}^d .
$$

Under some assumptions, an encoder trained to reconstruct images learns to extract features that
carry the information needed to rebuild them. The assumptions are about the information $z$ can
hold: either $p < d$, the bottleneck, or $z$ is sparse. Without such a constraint the autoencoder
learns to copy its input, the trivial solution.

- A **sparse autoencoder** allows $p > d$ but makes most elements of $z$ zero, by adding a penalty
  on the code:
  $$
  \text{Loss} = L(\hat x, x) + \lambda R(z) = L(\hat x, x) + \lambda \lVert z \rVert_1 ,
  $$
  the same $\ell_1$ penalty that made lasso coefficients exactly zero in
  [note 05](note.html?course=CSCI-UA-473&note=05-linear-regression).
- A **denoising autoencoder** (Vincent et al., 2008) corrupts the input, for example by setting
  random pixels to zero, and trains the network to reconstruct the clean image. Copying the input now
  reproduces the corruption, so it no longer wins. If the network can reconstruct a clean image from
  a noisy one, it has learned some of the global and local statistics of the input.
- **Inpainting** (context encoders; Pathak et al., 2016) blanks out a region of the image and
  trains an encoder and decoder to fill in the missing pixels. A squared error alone gives blurry
  fills, so the loss adds an adversarial term that rewards realistic ones.
- **Masked autoencoders** (MAE; He et al., 2022) divide the image into non-overlapping patches,
  discard most of them at random, encode only the remaining patches with a vision transformer, and
  let a small transformer decoder predict the pixel values of the masked ones. Masked
  reconstruction is an old idea, and MAE showed that it works well with vision transformers.

MAE masks 75% of the patches. Why so many, when most of the image is then gone?

<details><summary><b>Answer</b></summary>

Images are highly redundant: neighbouring patches are similar, so a small hole can be filled by
interpolating from the patches around it, with no understanding of the scene. Masking most of the
image removes that shortcut and forces the model to infer the missing content from what the visible
parts depict. A side effect is speed: the encoder only processes the visible quarter of the
patches.

</details>

## Language models are self-supervised

The language-modelling task of
[note 15](note.html?course=CSCI-UA-473&note=15-recurrent-networks), completing "The cat drank the
\_\_\_", is self-supervised: the text supplies its own labels.

- **Masked words** (BERT; Devlin et al., 2019). Hide about 15% of the words and predict them from
  the rest of the sentence, "The cat [MASK] the milk" with target "drank". BERT is a masked
  autoencoder for text.
- **Next word** (GPT; Radford et al., 2018). Predict each word from the words before it, "The cat
  drank the" with target "milk". Any text provides the targets, so any amount of text can be
  used.

Every large language model starts with this kind of self-supervised pretraining, and fine-tuning on
instructions comes afterwards: the same two steps as for images, pretraining on a free auxiliary
task and then transfer to a downstream task. **word2vec** (Mikolov et al., 2013), with skip-gram
and negative sampling, pulls a word's embedding toward the words that appear near it and pushes it
away from random words, a contrastive loss.

> **Beyond the lecture.** Masked language modelling has a mild mismatch of its own: the [MASK] token
> appears in pretraining but never in real inputs. BERT therefore replaces a chosen word with [MASK]
> only 80% of the time, with a random word 10% of the time, and leaves it unchanged the remaining
> 10%.

## Ruling out the trivial solution

Self-supervised learning is a task whose labels are free, together with a way to rule out the
trivial solution of that task:

| Method | Auxiliary task | What rules out the trivial solution |
|---|---|---|
| Autoencoder | reconstruct $x$ | bottleneck, $\dim(z) < \dim(x)$ |
| Sparse autoencoder | reconstruct $x$ | sparsity penalty $\lambda \lVert z \rVert_1$ |
| Denoising AE, inpainting, MAE | reconstruct clean or hidden parts | the input is corrupted or masked, so copying fails |
| Pretext tasks (rotation, context, jigsaw) | predict a generated label | task design blocks low-level shortcuts (gaps between patches) |
| Contrastive (DrLIM, SimCLR, MoCo, CLIP) | pull similar pairs together | push dissimilar pairs apart |
| BERT, GPT | predict masked or next words | the words to predict are hidden from the input |

After pretraining, the encoder is transferred to the task that has labels, in one of three ways.
A **linear probe** freezes the encoder and trains only a linear classifier on $z$; it measures how
much the representation already separates the classes. **k-nearest neighbours** on $z$, as in
[note 16](note.html?course=CSCI-UA-473&note=16-nonparametric-models), needs no training at all and
is what the fracture search above does. **Fine-tuning** trains the whole network, encoder included,
on the small labelled set, as with the autoencoder pretraining of note 20.

Which family to reach for depends on what the data offers. If trustworthy augmentations exist,
contrastive learning on augmented views makes the invariances explicit. If the data comes in pairs
of kinds, an X-ray and its report, a CLIP-style loss uses the pairing as supervision and gives
zero-shot classification as a by-product. Masked reconstruction asks for no augmentations or
negatives and suits transformers on images and text alike.

## Practice

```artifact src=demos/practice-23.jsx math
```
