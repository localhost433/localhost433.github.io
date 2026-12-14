---
title: "Behavioral Patterns I"
date: "2026-07-29"
---

## How objects talk

The catalog's third column, and its largest: ten patterns across two notes. [The creational note](note.html?course=CSCI-UA-470&note=19-creational-patterns) was about *how objects get made*; [the structural note](note.html?course=CSCI-UA-470&note=20-structural-patterns) about *how they are composed*; this one and the next are about **who calls whom, and when**: the responsibilities each object holds and the messages that pass between them.

Ten is too many to hold at once, and they do not form one flat list. The first four vary behaviour by **holding an object** and choosing which one; Mediator and Observer coordinate participants through a hub or a registration list. The other four work by **taking something out of the object** altogether: the route, the cursor, the state, the operation. This note is the first six. [L20–L21](note.html?course=CSCI-UA-470&note=22-behavioral-patterns-ii) is the other four, and carries the closing exercise over the whole catalog.

| Pattern | Intent |
|---|---|
| **Template Method** | *Define a skeleton of an algorithm* |
| **Strategy** | *Define a family of approaches & make them interchangeable* |
| **State** | *Let an object alter its behavior when changing state* |
| **Command** | *Decouple object that invokes the operation from execution* |
| **Mediator** | *Reduce chaotic dependencies between objects* |
| **Observer** | *Many objects need to receive an update* |

Two warnings before the detail, because the structure here is unusually deceptive. Three of these six are drawn with the **same class diagram** and even the same method name, and two more are near-twins. Recognising the picture will not get you to the answer here; recognising the *intent* will.

## 1 · Template Method

Several sorters share the same four-step sequence and differ in one step each. Copying the sequence into every subclass duplicates the part that never varies in order to vary the part that does.

```artifact src=demos/pattern-template-method.jsx
```

Start here because it is the odd one out. Every other pattern in this note varies behaviour or coordination through **held references**; Template Method varies it by **being a subclass**. The consequence is practical: a `Sorter` subclass is decided the moment the object is constructed and cannot change afterwards. Strategy, State, and Command can replace their held behavior object; Mediator and Observer change their participants through registration or configuration.

The protected thing is the *order*. `run()` lives in the parent and is never overridden, so a subclass can fill a hole but cannot reorder, skip, or add a step, which is exactly what you want when the sequence is the part that must not vary.

> **Beyond the lecture:** the figure draws the steps as private (`- step_n()`) and gives each approach one override. Taken literally in Java neither part compiles: a subclass cannot override a private method, and an approach that leaves `step_1` and `step_4` abstract is itself abstract, so `new Approach-2()` is rejected. The working version makes the steps **protected** (`# step_n()`), and gives `Sorter` default bodies for the steps an approach may skip, with only the steps every subclass must supply left abstract.

## 2–4 · Strategy, State, and Command

These three have an identical class diagram: a context holding a field of an abstract type, three concrete subclasses, and one delegating call, named `run()` in all three. Rather than repeat the same figure three times, here it is once, with a knob for the cast:

```artifact src=demos/pattern-trio.jsx
```

Switch the knob and only the words change. The boxes, the arrows, the delegating call, and even the shape of the rejected design are the same in all three.

### Telling the trio apart

Since structure decides nothing, the questions have to be about intent. Two of them do all the work: **who chooses**, and **what the choice is for**.

| | Who chooses the object | What it is for | The tell |
|---|---|---|---|
| **Strategy** | the **client**, from outside | interchangeable ways of doing **one job** | each option is a complete, valid answer on its own; the options never mention each other |
| **State** | the object's **own lifecycle** | the same call behaving differently **over time** | one `receiveSMS()`, three answers: the `Phone` rings in `Normal`, stays quiet in `Silent`, buzzes in `Vibrate` |
| **Command** | whoever **issues** the request | making the request an **object**, so invoker and receiver never meet | the request travels: `s1.setCommand(new Drive())` hands the soldier an object, not a string |

Two follow-ups settle most disputed cases. *Reassignability proves nothing:* a strategy picked from a dropdown is reassigned too, so the question is whether the change comes from **outside** as a preference or from **inside** as a lifecycle event. Strategy and State usually hold one active behavior object at a time. Command is the better diagnosis when the **request itself** has become an object that can be handed to an invoker, stored, queued, or replayed; a collection alone is not sufficient. [L20–L21](note.html?course=CSCI-UA-470&note=22-behavioral-patterns-ii) supplies the close cousin: Memento stores *state* rather than requests.

> **Beyond the lecture:** these notes use one `run()` for all three patterns; GoF names the method for what it does: `Strategy.execute()` (or `doAlgorithm`), `Command.execute()` (usually paired with `undo()`), and a State whose methods are named after the events it handles (`insertCoin()`, `selectItem()`), because a state reacts to events rather than performing one job. Two other differences follow. Here the client sets the state from *outside* (`p.setState(new Vibrate())`), while in the catalog's State the states **transition themselves**. And the Command here is never *stored*, whereas in the catalog a command object is queued, logged, replayed or undone. The naming difference follows the difference in intent, which the UML cannot show.

## 5 · Mediator

A room full of objects that each need to reach the others. Wire them directly and every one of them carries a list of everyone else.

```artifact src=demos/pattern-mediator.jsx
```

The rejected half is a scribble of crossing arrows between every pair of peers. Written out it is worse than it looks: with every peer holding the membership list, *n* colleagues need *n(n−1)* references, and adding a fifth means editing the four that already exist. Route everything through a hub and it becomes *n* references held by one object whose entire job is knowing who is in the room.

## 6 · Observer

One value changes and several unrelated things need to hear about it: a chart, an alert box, an audit log. Naming them inside the object that changed means editing it every time the list does.

```artifact src=demos/pattern-observer.jsx
```

### Mediator vs. Observer

The two UML pictures are nearly the same: a hub holding a list of a role type, an interface, three implementers, and a notify loop. The differences are real but small, and they are about **direction**:

| | Shape | Who registers | The loop |
|---|---|---|---|
| **Mediator** | many-to-many collapsed to a hub: peers who would otherwise talk to *each other* | whoever builds the room | skips the **sender**: a colleague does not receive its own message |
| **Observer** | one-to-many: one source announcing to listeners | observers register through the **subject's** `subscribe` / `unsubscribe` operations at run time | notifies everyone; there is no sender to exclude |

A quick test on an unfamiliar design: ask whether the participants would be talking *to each other* if the hub were removed. Chat members would; spreadsheet cells watching a value would not; they would just stop hearing about it.

You have met the Observer shape before, from the interaction side: [L13](note.html?course=CSCI-UA-470&note=13-uml-sequence-diagrams)'s MVC drill has a Model pushing an asynchronous `notify()` to its View. That async arrow is the same idea drawn as a message rather than as classes.

## The one move behind almost all of them

Three of these six begin from the same rejected design: a `String` field naming a mode, and a method that switches on it:

```java
if      (x.equals("A")) { … }
else if (x.equals("B")) { … }
else                    { … }
```

and all three fix it the same way: replace the `String` with a field of an **abstract type**, and replace the conditional with **one polymorphic call**. That is [L09](note.html?course=CSCI-UA-470&note=09-polymorphism-design-java)'s v2→v3 step and [L16](note.html?course=CSCI-UA-470&note=16-solid)'s Open–Closed fix, arriving for the fourth, fifth, and sixth time.

A related case is waiting in [L20–L21](note.html?course=CSCI-UA-470&note=22-behavioral-patterns-ii): Chain of Responsibility replaces a sender's knowledge of every possible handler with a successor link and a conditional delegation step. It is not the same String-mode if-chain: the conditional asks whether to pass the request to the next handler.

**Spotting** the smell is easy once you have seen it three times. **Naming** which of the three patterns it is takes the intent questions above.

## What to retain from L20

| Topic | Key test point |
|---|---|
| The category | behavioral patterns are about **responsibility and message flow**: who calls whom, and when |
| Template Method | fixed skeleton in the parent, holes filled by **subclasses**; the only one that varies by inheritance |
| Template Method limit | the subclass is chosen at construction and cannot change; a Strategy can be swapped at run time |
| Strategy | the **client** picks an interchangeable way to do one job |
| State | the same call answers differently over time: the `Phone`'s `receiveSMS()` in `Normal` / `Silent` / `Vibrate` |
| Command | the request becomes an **object** handed to the invoker (`setCommand(new Drive())`); invoker and executor never meet |
| Trio, the trap | all three share the same UML *and* the method name `run()`; only intent separates them |
| Trio, the tests | change from outside vs. inside (Strategy vs. State); held one at a time vs. collected (either vs. Command) |
| Mediator | many-to-many → hub-and-spoke; `broadcast` **skips the sender** |
| Observer | one-to-many; listeners opt in and out themselves with `subscribe` / `unsubscribe` |
| Mediator vs Observer | if the participants would be talking *to each other* without the hub, it is a Mediator; if not, an Observer |
| The through-line | a `String` mode + an if-chain becomes a field of an abstract type + one polymorphic call |
| The other four | Chain, Iterator, Memento and Visitor are in [L20–L21](note.html?course=CSCI-UA-470&note=22-behavioral-patterns-ii); they extract rather than swap |

## Practice

Begin with the collision this note is built around. Every scenario below would draw the same class diagram, so structure decides nothing and you have to reason from who chooses and what the choice is for. Two of the six are near-misses on purpose.

```artifact src=demos/practice-21-trio.jsx
```

Then the naming pass over these six: six designs, six names, each used exactly once, with Mediator and Observer sitting next to each other so the direction question has to be asked.

```artifact src=demos/practice-21-behavioral-match.jsx
```

The graded pass, weighted toward the two collisions and the through-line:

```artifact src=demos/practice-21-mcq.jsx
```

[L20–L21](note.html?course=CSCI-UA-470&note=22-behavioral-patterns-ii) carries the closer for the whole catalog: twenty labels over twelve designs from all three pattern notes, once the last four patterns are in hand.

---

> Where this sits in the course: the catalog's last column, opened. The pillars ([the roadmap](note.html?course=CSCI-UA-470&note=18-oop-pillars-roadmap)) gave the machinery, the UML unit ([L12](note.html?course=CSCI-UA-470&note=12-uml-use-case-diagrams)–[L15](note.html?course=CSCI-UA-470&note=15-uml-to-code)) the notation, and [SOLID](note.html?course=CSCI-UA-470&note=16-solid) the judgment; the pattern notes ([L18](note.html?course=CSCI-UA-470&note=19-creational-patterns), [L19](note.html?course=CSCI-UA-470&note=20-structural-patterns), this one, and [L20–L21](note.html?course=CSCI-UA-470&note=22-behavioral-patterns-ii)) are the named solutions those principles keep arriving at. Next: the four patterns that answer the same pressure by **removing** a job from the object rather than swapping it out. For final review, the language rules are consolidated in [the Java/C++ comparison](note.html?course=CSCI-UA-470&note=17-java-cpp-systematic-comparison) and the whole design chain runs end to end on one program in the [Password Keeper](note.html?course=CSCI-UA-470&note=password-keeper).
