import { mcq } from "@course";

/* Note 23 practice. Keyed to what is easiest to misread or most likely to be tested: what makes a
   representation useful, the siamese network and why pulling alone collapses, the margin loss and
   its arithmetic, augmentations as assumptions, InfoNCE as a (2N - 1)-way classification and its
   value for a collapsed encoder, the temperature, SimCLR's projection head, MoCo's momentum encoder,
   CLIP's matrix and zero-shot use, pretext tasks and their shortcuts, what blocks copying in each
   autoencoder, MAE's masking ratio, BERT against GPT, and the ways to transfer an encoder. Every
   number was computed from the formulas in the note. */

export default mcq({
  questions: [
    {
      stem: "An encoder for shoulder X-rays should give nearly the same $z$ for two exposures of one shoulder, and clearly different $z$ for a fractured and a healthy shoulder. Which two properties are these?",
      choices: [
        { text: "Invariant, then discriminative", correct: true },
        { text: "Discriminative, then invariant" },
        { text: "Sparse, then low-dimensional" },
        { text: "Linear, then non-linear" },
      ],
      why: "Invariance to artifacts that do not change the diagnosis (exposure, sharpness, translation, rotation), and discrimination between inputs that differ in what matters. An autoencoder does not guarantee the second: reconstructing the exposure lowers its loss as much as reconstructing the fracture.",
    },
    {
      stem: "Two encoders in a contrastive model are identical and share the same weights $W$. What is the pair called?",
      choices: [
        { text: "A siamese network", correct: true },
        { text: "A momentum encoder" },
        { text: "A projection head" },
        { text: "A denoising autoencoder" },
      ],
      why: "Both inputs go through the same $F_W$, so $z_1 = F_W(x_1)$ and $z_2 = F_W(x_2)$ are directly comparable. A momentum encoder is MoCo's slow copy of the main encoder, and a projection head is SimCLR's small network on top of the encoder.",
    },
    {
      stem: "A siamese network is trained only on $L_{sim} = D(z_1, z_2)^2$ over similar pairs. Which encoder reaches a perfect loss?",
      choices: [
        { text: "One that maps every input to the same point", correct: true },
        { text: "One that maps each image to its own point" },
        { text: "One that reproduces the input as the output" },
        { text: "One that separates fractured from healthy" },
      ],
      why: "A constant encoder gives $D = 0$ for every pair, so $L_{sim} = 0$, and it cannot tell any two inputs apart. This is the collapse problem; pushing dissimilar pairs apart, or a non-contrastive trick such as a stop-gradient, rules it out.",
    },
    {
      stem: "With margin $m = 1$, one dissimilar pair sits at distance $D = 0.4$ and another at $D = 1.5$. What is the sum of $L_{dsim} = \\max\\{0, m - D\\}^2$ over the two pairs?",
      choices: [
        { text: "$0.36$", correct: true },
        { text: "$0.6$" },
        { text: "$0.61$" },
        { text: "$2.41$" },
      ],
      why: "The first pair pays $(1 - 0.4)^2 = 0.36$; the second is beyond the margin and pays $\\max\\{0, -0.5\\}^2 = 0$. $0.6$ forgets the square, $0.61$ also charges the far pair $0.5^2$, and $2.41$ is $0.4^2 + 1.5^2$, the squared distances themselves.",
    },
    {
      stem: "For a contrastive fracture detector, which augmentation would make a bad positive pair?",
      choices: [
        { text: "A random crop small enough to leave out the fracture", correct: true },
        { text: "A random change of brightness and of contrast levels" },
        { text: "A small random rotation of the whole X-ray image" },
        { text: "A slight blur applied evenly to the whole image" },
      ],
      why: "A positive pair asserts that the two views mean the same thing. If one view no longer contains the fracture, the loss pulls a fractured and an apparently healthy view together. The augmentations chosen are the invariances the encoder will learn, so they encode the designer's assumptions.",
    },
    {
      stem: "In SimCLR with a batch of $N = 128$ images, each view's InfoNCE term is a softmax over how many candidates?",
      choices: [
        { text: "$255$", correct: true },
        { text: "$127$" },
        { text: "$256$" },
        { text: "$254$" },
      ],
      why: "$128$ images give $2N = 256$ views. A view is compared with every view but itself, $2N - 1 = 255$: one positive (the other view of its image) and $254$ negatives.",
    },
    {
      stem: "With $N = 256$ images, an encoder that maps every input to one point gets what InfoNCE loss per view?",
      choices: [
        { text: "$\\log 511 \\approx 6.24$", correct: true },
        { text: "$0$, as with $L_{sim}$ alone" },
        { text: "$\\log 256 \\approx 5.55$" },
        { text: "$1$, the largest cosine similarity" },
      ],
      why: "All cosine similarities equal 1, so the softmax over the $2N - 1 = 511$ candidates is uniform and the positive gets $1/511$: $L_i = \\log 511$, the loss of a random guess. The negatives in the denominator make collapse a bad solution.",
    },
    {
      stem: "The gradient of an InfoNCE term with respect to a negative's similarity is $p_k / \\tau$. As the temperature $\\tau$ is lowered toward 0, where does the push go?",
      choices: [
        { text: "Mostly to the negative most similar to the view", correct: true },
        { text: "Evenly to all negatives, whatever their similarity" },
        { text: "Mostly to the negative least similar to the view" },
        { text: "Nowhere, since every $p_k$ falls to the same value" },
      ],
      why: "Dividing by a small $\\tau$ widens the gaps between similarities before the exponential, so the softmax concentrates on the largest one. In the note's figure the hardest negative's share of the push grows from 27% at $\\tau = 1$ to 94% at $\\tau = 0.1$.",
    },
    {
      stem: "SimCLR computes its loss on $z = g(h)$, where $h$ is the encoder's output and $g$ a small projection head. Which is kept for downstream tasks?",
      choices: [
        { text: "$h$, and $g$ is thrown away", correct: true },
        { text: "$z$, and the encoder is thrown away" },
        { text: "$g$ alone, applied to the raw pixels" },
        { text: "both, concatenated into one vector" },
      ],
      why: "The loss is computed on $z$, but $h$, the representation before the projection head, is the one transferred. The head absorbs some of the invariances the loss asks for, which may discard information a downstream task needs.",
    },
    {
      stem: "Why does MoCo compute the keys in its queue with a momentum encoder rather than the main encoder?",
      choices: [
        { text: "So that keys from older batches stay comparable", correct: true },
        { text: "So that no negatives are needed for the loss" },
        { text: "So that the queue needs less memory per key" },
        { text: "So that the batch can contain a single image" },
      ],
      why: "The queue holds keys computed over many past batches. A slowly moving average of the main encoder changes little between batches, so old and new keys come from nearly the same function. The loss is still InfoNCE with negatives; they just come from the queue.",
    },
    {
      stem: "A CLIP batch holds $N = 32$ (image, caption) pairs. How many cells of the similarity matrix are negatives?",
      choices: [
        { text: "$992$", correct: true },
        { text: "$1024$" },
        { text: "$31$" },
        { text: "$496$" },
      ],
      why: "The $32 \\times 32$ matrix has $1024$ cells; the $32$ on the diagonal are the matching pairs, leaving $32 \\times 31 = 992$ negatives. $31$ is the negatives in one row, and $496$ counts each unordered pair once, but an image-caption cell and its transpose are different pairs.",
    },
    {
      stem: "How does CLIP classify an X-ray zero-shot, with no task-specific training?",
      choices: [
        { text: "It embeds a text prompt per class and picks the closest", correct: true },
        { text: "It fine-tunes the image encoder on a few labelled X-rays" },
        { text: "It clusters the image embeddings and names each cluster" },
        { text: "It trains a linear probe on the frozen image embeddings" },
      ],
      why: "Prompts such as \"an X-ray of a shoulder fracture\" and \"a normal shoulder X-ray\" go through the text encoder; the class whose prompt embedding is most similar to the image embedding wins. Fine-tuning and linear probes both use labels.",
    },
    {
      stem: "Context prediction gives a network a patch and one of its eight neighbours and asks for the neighbour's position. Why are the patches separated by a gap and jittered?",
      choices: [
        { text: "To stop edges running across the border from giving it away", correct: true },
        { text: "To make the classification a 9-way rather than an 8-way task" },
        { text: "To let the two CNNs use different weights for the two patches" },
        { text: "To leave room for the decoder to reconstruct the missing pixels" },
      ],
      why: "Lines and textures that continue from one patch into the next reveal the relative position without any understanding of the object. The gap and jitter break that continuity. The task stays 8-way and the two CNNs share weights; there is no decoder.",
    },
    {
      stem: "A sparse autoencoder has a code $z \\in \\mathbb{R}^p$ with $p > d$. What stops it from learning to copy its input?",
      choices: [
        { text: "The penalty $\\lambda \\lVert z \\rVert_1$ on the code", correct: true },
        { text: "The bottleneck $p < d$ leaves too little room in $z$" },
        { text: "The input is corrupted before the encoder sees it" },
        { text: "Dissimilar pairs are pushed apart in the space of $z$" },
      ],
      why: "With $p > d$ there is no bottleneck, so the limit on what $z$ can carry comes from sparsity: $\\text{Loss} = L(\\hat x, x) + \\lambda \\lVert z \\rVert_1$. Corruption is the denoising autoencoder's device, and pushing pairs apart belongs to contrastive learning.",
    },
    {
      stem: "Masked autoencoders discard 75% of an image's patches, while BERT hides about 15% of the words. Why does MAE hide so much more?",
      choices: [
        { text: "Neighbouring patches would let small holes be filled by interpolation", correct: true },
        { text: "A vision transformer cannot process more than a quarter of the patches" },
        { text: "Images carry less information per patch, so the loss would be too small" },
        { text: "The decoder needs most patches hidden to keep the encoder from copying" },
      ],
      why: "Images are highly redundant, so a small missing region can be filled from its surroundings without understanding the scene. Masking most of the image removes that shortcut. Running the encoder on only the visible quarter also makes training cheaper.",
    },
    {
      stem: "Which describes the self-supervised tasks of BERT and GPT?",
      choices: [
        { text: "BERT predicts hidden words from both sides; GPT the next word", correct: true },
        { text: "BERT predicts the next word; GPT predicts hidden words from both sides" },
        { text: "Both pull a sentence toward a paraphrase and push it from others" },
        { text: "Both need human labels for every word they are trained to predict" },
      ],
      why: "BERT masks about 15% of the words and predicts them from the rest of the sentence; GPT predicts each word from the words before it. In both, the text supplies its own labels. Pulling toward neighbours and away from random words is word2vec's negative sampling.",
    },
    {
      stem: "After self-supervised pretraining, a linear probe is used to evaluate the encoder. What does it train?",
      choices: [
        { text: "A linear classifier on the frozen embeddings $z$", correct: true },
        { text: "The whole network, encoder included, on labels" },
        { text: "Nothing: it labels each input by its nearest neighbours" },
        { text: "A new encoder, initialized at random, on the labels" },
      ],
      why: "The encoder stays fixed and only a linear map on $z$ is fitted, so the probe measures how far the representation already separates the classes. Training everything is fine-tuning, and labelling by neighbours is k-nearest neighbours on $z$.",
    },
  ],
});
