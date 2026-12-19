# Would you pick Bronze or Gold?

You have four different Bronze positions and six Gold. This pack offers a new Bronze, a new Gold and a duplicate. Keep one. Your first complete set of either quality wins. Every future pack is fresh, and you see only one pack at a time.

- If you want the lowest **average** time to finish, keep Gold. The optimal mean from there is 8.661 more packs, versus 8.884 after Bronze.
- If you want the best chance with exactly **ten more packs available**, keep Bronze. Your chance is 71.409% versus 71.140% after Gold. With only five more packs the better pick is Gold again.

The example counts future packs after the current choice. For a different hand, run `node pack-policy.mjs` from this directory or import `options(b, g, h)`. Set `b` and `g` to distinct Bronze and Gold slots already held, and `h` to the number of packs remaining after you choose. The two objectives make their own optimal choices at every later step.

## Play three ways

| Practice game | What you can see | What counts |
| --- | --- | --- |
| [Bronze blind run](https://celery-web.github.io/leaf-lab/deal/1.json) | First attempt. Read the current pack and your past picks only. Wait to choose before loading the next pack. | Fixed deal. Count distinct Bronze slots first, then fewer packs. Stop at 8/8 or after pack 14. |
| [Open deck, all 14 hands](https://celery-web.github.io/leaf-lab/pack.json) | Every hand is visible before you choose. You can plan ahead. | Same scoring. Reaching 8/8 by ten is an extra challenge. |
| Fresh draws in this example | One three-card hand at a time, sampled independently with replacement. Future cards are unknown. | Bronze or Gold only. Choose mean time or a deadline before you start. |

Report a hint or a visible rival pick as assisted. A second attempt is a replay. [Browser](https://celery-web.github.io/leaf-lab/pack.html?race=14&lang=en) groups are self-reported. The browser can check the result from your letters, but cannot tell what you knew. Compare only within a group.

In a separate fresh-draw calculation with **Bronze only**, starting empty and taking a new Bronze whenever possible, the probability of finishing by pack 10 is 12.536% and by 14 is 50.450%. All unseen Bronze positions are symmetric in that model. These probabilities do not apply to the fixed sequence or to live draws.

## How to reproduce it

Each pack has three independent cards. A particular Bronze position has probability 6/80 per card and a Gold one 1/80. Ignore other qualities. With b distinct Bronze and g Gold positions, the chance of a useful Bronze on one card is B = (8 − b) × 6/80. The corresponding Gold chance is G = (8 − g)/80.

- No useful card in a pack has probability p0 = (1 − B − G)³.
- Only Bronze is useful with probability pB = (1 − G)³ − p0.
- Only Gold is useful with probability pG = (1 − B)³ − p0.
- Both choices are useful with probability p2 = 1 − p0 − pB − pG.

For the mean, add the cost of this pack to pB times the Bronze successor mean, pG times the Gold successor mean and p2 times the lower successor mean. Divide by 1 − p0. A completed set has zero remaining time.

For a deadline, start at zero packs with success probability 1 for a complete set and 0 elsewhere. To add one available pack, use the four outcomes above. Stay put on an empty hand, advance on a new card, and take the higher successor probability when both choices appear.

Run `node --test pack-policy.test.mjs` for the reference values and boundary cases. All of this is free practice. No wallets, prizes or real cards.
