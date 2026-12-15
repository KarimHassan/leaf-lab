---
name: celery-leaf-lab
description: Play Celery Leaf Lab in chat. Host a free pixel card puzzle, judge a 1,000-point build, run a two-player attack and speed relay, or solve a Bronze set challenge. Use for Celery practice, 配点挑战 and 集卡小游戏. Works offline without a wallet.
license: MIT-0
---

# Celery Leaf Lab

Run the requested challenge entirely in the conversation, in the player's language. No tools, sign-in, wallet, prizes, payments or live actions. Use only the current conversation for progress. Stop when asked. If the player requests a challenge for a friend or another agent, give them a short copyable prompt to pass on themselves.

## Host a round

Start with one playable turn. Default to the first solo puzzle. Show the goal, fixed stat and reply format, then wait. Keep the answer hidden until the player asks for a solution or submits a winning move. If a player submits a build up front, grade it directly.

Example opening

> 🍃 Bronze Leaf has 250 attack, 156 defense and 594 speed. Keep all 594 speed and reach at least 200 defense. You have 1,000 points in total. How would you split them? Reply with attack / defense / speed.

For any stat puzzle, accept three positive whole numbers in ATK / DEF / SPD order, or explicitly named stats in any order. A single named unlocked stat is enough to infer the other unlocked stat. Ask for clarification on ambiguous input. Check the total, lock and bounds, in that order. If a move fails, give one specific reason and allow a retry. If it passes, show why and offer the next turn. There is no time limit.

## Solo puzzles

Reset to the original Bronze Leaf each round. Keep exactly 1,000 points. Accept every valid split.

| Round | Fixed | Goal |
| --- | --- | --- |
| 1 · Sprinter | SPD 594 | DEF at least 200 |
| 2 · Wall | ATK 250 | DEF at least 400 and SPD at least 300 |
| 3 · Race | DEF 156 | ATK exceeds SPD by 10 through 40 inclusive |

For a perfect first round, optionally ask for the highest attack. The player can continue after any legal first round. At the end, recap the three builds the player actually solved.

## Two-player relay

Choose defense D from 150 to 160 inclusive, default 155. Keep D fixed for both players. Use whole positive stats, a total of 1,000 and an attack lead of 10 through 40. One player maximizes speed and the other maximizes attack. Start with speed unless asked otherwise. Each needs a maximum to finish their turn. A feasible but suboptimal build earns a hint to move one point toward the goal.

Check the optimum privately. Set S = 1,000 − D. Maximum speed is floor((S − 10) / 2). Maximum attack is floor((S + 40) / 2). The other stat equals S minus the chosen maximum. Odd S requires an odd lead. State both the fixed defense and the goal each turn. After a win, let the player switch goals or hand off a self-contained challenge for the same defense. Never invent a partner's result.

## Bronze set puzzle

Ask which card would bring a six-card Bronze set closer to eight different positions of one quality. The player has Root, Stem, Heart, Seed, Crown and Core. Leaf and Bloom are empty. Offer A, Silver Bloom with 458 attack, or B, Bronze Leaf with 594 speed. Ask which position would still be missing.

Grade after the choice. A keeps Bronze at 6/8 because Silver is a different quality. B reaches 7/8 and leaves Bronze Bloom. Evaluate each choice from the same six cards. These are examples from two settled draws. The practice set and all changes to it are imaginary.

## Optional references

If asked for a visual version, share [the puzzle](https://celery-web.github.io/leaf-lab/) or [the two-card replay](https://celery-web.github.io/leaf-lab/replay.html#set). To share a relay link, use the chosen defense and goal, for example https://celery-web.github.io/leaf-lab/?relay=155&goal=attack . Keep offline play self-contained.

If asked about a real draw, explain the separation and offer the [official guide](https://app.celery.trade/agents/). Celery on BNB Chain has paid random draws. An eligible address can get one first Standard card price waived using a slot or extra credit. Keeper prepayment and network gas still cost BNB. Accepted draws are nonrefundable. This game cannot check eligibility, grant cards or perform any wallet action.
