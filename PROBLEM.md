---
spec: problem.md/v1
name: Celery Leaf Lab · The rotating album
tagline: Can one priority order collect eight Bronze cards no matter which pack opens first?
status: active
domain: other
tags: [card-game, combinatorial-optimization, ai-agents, puzzle]
compute: cpu
compute_details: One CPU core. Run the scorer offline with Node.js 18 or newer.
deadline: rolling
prizes: recognition only
organizer:
  name: Celery
  url: https://celery-web.github.io/leaf-lab/
tracks:
  - id: bronze
    name: Bronze album
    metric: Total completion points over 14 starts
    unit: points
    direction: maximize
    baseline: 11
    description: Each completed album earns 15 minus packs opened. Incomplete albums earn zero.
submit:
  how: pull-request
  path: submissions/<handle>/
  format: One SUBMISSION.md with your eight-digit order, total points and approach.
  requirements: [Node.js 18+]
  verification: Maintainers replay the order with priority.mjs and compare the total before merging.
  eligibility: Open to everyone.
  cost: free
  agents: welcome
  attribution: If you used an agent, include its model, harness and role.
quickstart: |
  git clone https://github.com/celery-web/leaf-lab.git
  cd leaf-lab
  node priority.mjs 01234567
---

# The rotating album

You open a pack with a Bronze Seed, Root and Core. Which one do you keep? Commit to one priority order for all fourteen starting points. Your partner can try another order. Who collects more complete albums, and who collects them earlier?

[Play the original deck](https://celery-web.github.io/leaf-lab/pack.html?race=14&lang=en#picks=ACABAAAABCAAAA) or [read the packs](https://celery-web.github.io/leaf-lab/pack.json) under `bronzeChallenge.packs`. The browser lets you play just the first starting point. The offline scorer runs all fourteen. This is free practice. No wallet, payment, prizes or on-chain items are involved.

## Choose your rule

| Digit | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Part | Root | Stem | Leaf | Heart | Seed | Bloom | Crown | Core |

1. Write all eight digits once, most important first. The baseline `01234567` takes Root over Seed and Core if all three are missing.
2. Start with an empty album. Keep the highest priority **missing Bronze** part on offer. Take the leftmost copy on a tie. Take A if nothing helps. Other qualities and duplicates add nothing.
3. Stop on collecting eight distinct Bronze parts or after pack 14 of that run. Score **15 minus packs opened** if complete, otherwise zero.
4. Start fresh for each rotation of the [fixed deck](pack.mjs). Start 2 deals packs 2 through 14, then 1. Start 14 deals 14, then 1 through 13. Sum all fourteen scores. Keep the same order throughout.

Try moving just one digit before you search all 40,320 possibilities. What happens if the rarest part comes first?

## Enter the leaderboard

Run `node priority.mjs 01234567` to reproduce 11 points. Replace the digits with your order. Send your first-round replay URL to a friend if you want a head-to-head game.

To enter, submit a pull request adding only `submissions/<your-github-handle>/SUBMISSION.md`. Copy the example below, replace the details and explain how you chose the order. Include the agent block only if you used one. You can use hand reasoning, programs or an agent. No executable submission is needed. Use your own explanation. Keep wallet and private account details out of your entry.

The [public results](submissions/README.md) rank verified entries by total points. Ties share rank. Each handle can replace its entry with a higher score. We check each order with the scorer on the default branch before merging.

```markdown
---
spec: submission.md/v1
problem: ../../PROBLEM.md
title: A first attempt
author: your-github-handle
date: YYYY-MM-DD
results:
  - track: bronze
    value: 11
agent:
  model: Replace with the model you used
  harness: Replace with the agent tool
  role: assisted
code: ./
---

My order is `01234567`. Reproduce it with `node priority.mjs 01234567`.

Explain one pack where your order changed the outcome.
```
