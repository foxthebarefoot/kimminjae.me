---
form: devlog
title: "Introducing EmerCiv's 6 Rules"
lang: en
project: "EmerCiv"
tags: ["EmerCiv", "indiegame", "Civ-sim"]
logs:
  - text: "A brief overview of the 6 rules."
    type: comment
  - text: "stimulus injection, propagation, hebbian learning, synaptic pruning, resistance/catalysis, crystallization"
    type: keyword
date: 2026-04-06
about: EmerCiv
---

* Translated from Korean with the help of Claude.


# Introducing EmerCiv's 6 Rules

The EMRG Engine behind the civilization sim EmerCiv is built on two layers.

- The first layer is 6 rules.
- The second layer is a set of node presets on which those rules operate. Nodes include actions (speak, heat), objects (stone, iron ore, etc.), wild flora and fauna (wood, wild horse, wild wheat, etc.), composite objects (bellows, armor, etc.), institutions (ritual, religion, etc.), and roles (priest, knight, etc.). All of these entities are treated flatly — same data structure, same rules.

My goal is to build a simulation game where civilizations emerge from nothing but these 6 rules and presets, with no tech tree. The nematode *C. elegans* has a connectome of just 302 neurons, yet it successfully forages for food, avoids danger, and produces other complex behaviors. EmerCiv draws inspiration from this, and I'm aiming for roughly 200 to 300 node presets.

Let's walk through each of the 6 rules.

## 1. Stimulus Injection

> An external source applies ±delta to a node.

There are four sources of stimuli:

```
Source a: Player input — direction choices, dilemma responses
Source b: Biome exogenous shocks — earthquakes, droughts, plagues
Source c: Internal node environmental pressure — surplus→person, person→surplus (environment_for)
Source d: Adjacent connectome contact — trade, war, cultural transmission, disease
```

These four sources have very different natures, but to the connectome they are all the same — just "external stimulus." The connectome doesn't distinguish whether the ±delta came from a flood or from trade; it simply processes the delta. The source is recorded internally in the delta log, but that's only used later for the event feed.

## 2. Propagation

> An active node awakens connected nodes. Propagation strength is determined by the source node's weight, affinity, past co-activation history, and noise.

When a node is awakened, it awakens its connected neighbors. How strongly it does so depends on several factors, including the source node's weight.

Between two nodes that have never been active at the same time, propagation barely occurs.

However, a tiny trickle of propagation always flows — which means that while making pottery, depending on the environment, you might stumble upon iron by accident.

## 3. Hebbian Learning

Connections between simultaneously active nodes are strengthened.

This is a game-design adaptation of the law proposed by Donald Hebb in 1949: "Neurons that fire together wire together."

This connection strengthening creates path dependence. However, the stronger a connection already is, the slower it grows — so culture solidifies without running away.

## 4. Synaptic Pruning

Unused nodes and connections weaken and eventually perish.

> Node weights and connection strengths decrease by decay_rate each tick.

Unlike a tech tree where once you've researched something it's yours forever, in EmerCiv any composite object, technology, institution, or role will gradually fade if it stops being used.

That said, atomic nodes (fundamental entities like stone or heat) never truly perish — they just go dormant. What actually gets pruned are complex nodes born through crystallization (stone tools, iron, rituals, etc.).

## 5. Resistance / Catalysis

The material properties of objects determine how difficult combinations are.

Every object node has an affinity and a resistance toward each action.

```
Iron ore: {heat: affinity 0.3, resistance 0.8} → weak propagation, hard to combine
Stone:    {cut: affinity 0.8, resistance 0.2}   → strong propagation, easy to combine
Wood:     {heat: affinity 0.5, resistance -1.0}  → propagation flows! but it destroys the wood
```

Composite objects (tools) can also provide catalyst values.

```
Bellows: catalysts_provided { heat: -0.7 }
Stone tool: catalysts_provided { cut: -0.4 }
```

Without bellows, it's nearly impossible to overcome iron ore's resistance of 0.8 and produce iron. But when bellows and a kiln provide their catalyst values, the resistance is overcome and success is guaranteed.

## 6. Crystallization

When the connection strength between a preset's inputs exceeds the threshold, a resistance check is made — and if it passes, a new node is born.

```
> Stage 1: Threshold check (does an attempt occur?)
Have the connections between the preset's inputs grown strong enough?

> Stage 2: Resistance check (does it succeed?)
Can the action overcome the resistance of the material?
```

```
cut–stone connection strength: 0.2 → 0.4 → 0.6 → 0.8 (threshold reached)
→ Preset table lookup: cut + stone = stone tool
→ Resistance check passed
→ "Stone tool" node created
→ New node added to the network
→ Stone tool can now serve as an ingredient for further combinations
```

A node born through crystallization can still be lost to pruning if it falls out of use.