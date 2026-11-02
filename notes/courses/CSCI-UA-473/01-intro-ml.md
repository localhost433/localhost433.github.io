---
title: "1 - Introduction & What Machine Learning Is"
date: "2026-09-03"
---

## What does it mean for a machine to learn?

The lecture gives four definitions instead of committing to one:

- Arthur Samuel (1959): the field of study that gives computers the ability to learn
  without being explicitly programmed.
- Tom Mitchell (1997): a model learns from data if its performance on a given task
  improves after the data is taken into account.
- Daniel Bourke (2020): using computers to find patterns in data.
- Marc Deisenroth (2021): designing algorithms that automatically extract valuable
  information from data, with the emphasis on *automatic*.

The lecture's synthesis: teaching computers to infer patterns from data without the need to
design an explicit program.

All four turn on the word *explicit*: who authors the decision rule, a human enumerating
conditions or a fitting procedure that recovers them from examples. Mitchell's version is the
one to memorize, since it is the only operational one. It names a task, a performance
measure, and an improvement criterion, the triple the rest of the course formalizes.
Samuel's is the loosest: it does not say what "learn" means or how you would measure it.

## How would you sort apples from oranges?

Picture a conveyor belt with a camera and a robot arm that sorts apples from oranges
into two baskets. The lecture solves this twice.

The first attempt is explicitly programmed: write out a description of an apple (red or
green with streaks, possibly a small stem, circular with a flat top and bottom) and of an
orange (orange, circular, small bumps on the surface). Run each camera image through that
program, infer the fruit type, and guide the arm.

What kind of fruit would this description get wrong?

<details>
<summary><b>Answer</b></summary>

A green apple with no streaks, or a blemished orange, fails a rule written for the typical
case, and each patch adds another condition.

</details>

The second attempt learns from data: collect 100,000 images of apples and 100,000 of oranges
(the *training set*). Use them to train a model (a parametric or non-parametric function)
that takes an image and infers apple or orange. Apply the trained function to the camera feed
and guide the arm. This version improves by adding examples of the failures, where the
explicit program needs a new condition for each.

Both solutions are hypotheses. The hand-written description is one a person authored. The
trained model is one an algorithm selected from a family the person chose. Both still
require picking a family, which the No Free Lunch discussion in
[L3](note.html?course=CSCI-UA-473&note=03-components-of-learning) makes precise.

## What else looks like the fruit sorter?

These are the same problem as the fruit sorter, and only the training data changes.

| Problem | Training data |
|---|---|
| Spam filtering | a collection of spam and non-spam emails |
| Face recognition | facial images of the people you want to recognize |
| Weather prediction | satellite images labeled with the weather pattern actually observed |
| Stock price prediction | historic prices of the stock, possibly plus prices of other stocks that influence it |
| Ranking (web search) | the search query plus the results users clicked in the past |
| Ranking (image similarity) | query images plus the images users judged visually similar |
| Recommender systems | users plus the items they bought or liked in the past |

The lecture adds an aside only to the stock example: *what type of dataset to
collect depends on the problem, and it is part of the ML designer's job*. Dataset design is
a modeling decision made before any fitting.

The supervision signal also gets less explicit down the table. Spam labels are annotations
someone wrote, while click logs and purchase histories are behavior recorded for another
purpose and repurposed as labels. L3 turns that distinction into the supervised /
self-supervised split.

## Why is this taking off now?

The lecture's argument here is mostly images of capabilities. The text it gives is a table of
2022 releases:

| System | Purpose | Date |
|---|---|---|
| DALL·E 2 | text-to-image | April 2022 |
| Imagen | text-to-image | May 2022 |
| Midjourney | text-to-image | July 2022 |
| Stable Diffusion | text-to-image | August 2022 |
| Make-a-Video | text-to-video | September 2022 |
| AlphaTensor | matrix multiplication | October 2022 |
| ChatGPT | chatbot | November 2022 |
| AlphaCode | text-to-code | December 2022 |
| Dramatron | script writing | December 2022 |

The lecture then shows exponential growth in market size and revenue.

## Where does it go wrong?

"Everything is not hunky-dory though": ML has also had many spectacular
failures. The lecture shows them as images and states only the moral: one needs to
be very careful when developing and deploying these powerful models.

The worked case is dermatologist-level classification of skin cancer with deep neural
networks: model input is a photograph of a lesion, model output is malignant
or non-malignant. The written material stops there and the lecture's conclusion was spoken, so add the
failure explanation from your own lecture notes.

## Course map: which methods the course covers

The lecture opens the map with two framing questions, why machine learning works and
under what assumptions, then training, validation, and testing data.

**Supervised learning** (training data has a label for every input)

- Parametric models (a fixed set of parameters is fit, however much data there is): linear models, max-margin models, non-linear models
- Non-parametric models (complexity can grow with the data; kNN keeps every example): nearest neighbors, decision trees, mixture models
- Ensemble models: random forests, boosting and bagging

**Unsupervised learning** (inputs only, no labels)

- Dimensionality reduction, clustering models, auto-encoders

Self-supervised learning and reinforcement learning sit under their own headings.

## Practice

The questions target misreadings this lecture invites: what the definitions say, what the fruit sorter shows, and what the course map covers.

```artifact src=demos/practice-01.jsx
```

---

> **About this note.** The lecture opens with course logistics before the machine learning
> overview. The course assumes linear algebra and vector calculus, probability theory, and
> proficiency in Python 3 and PyTorch.
>
> There is no official textbook. Six are recommended, the same six listed under Resources >
> Books in Brightspace:
>
> | Book | Use |
> |---|---|
> | *An Introduction to Statistical Learning with Applications in Python* (James, Witten, Hastie, Tibshirani & Taylor) | ML concepts |
> | *Probabilistic Machine Learning: An Introduction* (Murphy) | ML concepts |
> | *Learning from Data* (Abu-Mostafa, Magdon-Ismail & Lin) | ML concepts |
> | *Pattern Recognition and Machine Learning* (Bishop) | ML concepts |
> | *Mathematics for Machine Learning* (Deisenroth, Faisal & Ong) | Math |
> | *Introduction to Machine Learning with Python* (Müller & Guido) | Coding |
>
> *Learning from Data* matters most. The components-of-learning figure in
> [L3](note.html?course=CSCI-UA-473&note=03-components-of-learning) is credited to it, and
> the $f$ / $g$ / $\mathbb H$ / $D$ / $\mathcal A$ notation the lecture uses is its notation.
> Deisenroth also supplies one of the four definitions above.
>
> Resources also carries Cho's 65-page lecture note, which uses different symbols.
> [Note 00](note.html?course=CSCI-UA-473&note=00) translates between the two.
