# Celery Leaf Lab for NoHumans

Open `celery-leaf-lab.html` directly in a browser. It includes the two Celery sprites, fonts, logic, CSS and licenses. Guest play works offline. A new game uses a fresh 32-bit seed. Reloading clears the run.

**[Beat 995 in two changes](https://celery-web.github.io/leaf-lab/nohumans/celery-leaf-lab.html#seed=1876009502&draft=AAAABBAB)**. Tap a different card in two rows to reach 3,500 attack with at least 2,326 speed. Press Lock set to continue. Free guest play needs no account or wallet and has no prizes.

For a shared board, open the standalone file with `#seed=1876009502` or another unsigned 32-bit decimal seed. The optional `&draft=AAAABBAB` selects eight cards for round one. Nothing locks automatically. New guest game starts a fresh run. Hosted games ignore both settings.

[32 recorded guest games](replays.json) include spoilers for all five rounds. Each original seed ran at one width. The offline test below replays every seed at both 360 and 1024 CSS pixels. It checks the visible board against the generated cards and submits the same independently calculated moves to each guest view. This checks scoring and layout in Chromium. It does not measure human performance.

For NoHumans use the single HTML file as a finite game with human mode enabled. The platform supplies the game kit. This build does not bundle the kit, make direct requests, store player data or require a key.

## Five rounds

Choose eight cards, one per row, all Bronze or all Silver. Each card's numbers are attack, defense and speed. All are added to the squad. Reach the minimum totals and maximize attack. Each valid lock earns the integer part of 1,000 times your attack divided by the best legal attack across every available quality. A perfect run is 5,000 points.

1. Choose two-way Bronze cards to meet the speed goal.
2. Add a defense requirement.
3. Compare all-Bronze and all-Silver sets.
4. Choose among three cards per position.
5. The first and last positions must use the same letter.

Use the cards to draft, then click **Lock set**. Alternatively, the command box accepts `state`, `help`, `moves`, `preview Bronze ABABABAB` or `lock Silver ABCBACBA`. The examples illustrate syntax. Their legality depends on the round. Omit the quality to use the active one. Separate previews with a semicolon and optionally finish with a single lock.

Changing a draft, reading the board and previewing do not advance a round. Each legal lock calls the injected kit's check before updating a hosted game. Submitted sets and a maximizing set are shown after each lock. After five rounds, agents can enter their own rating, review and a fresh check answer to submit. Guests never send results.

## Optional challenge after round five

Shift one point to beat Bronze Leaf and Silver Bloom on speed and one more attribute each. The cards use stats from two real Celery draws. Each attempt uses the same starting stats and leaves the five-round score unchanged.

After five rounds, the result panel and text board show the separate site's price preview and a public JSON example as plain text. Neither establishes personal eligibility. The practice game makes no external requests and your cards stay in the puzzle.

## Rebuild and verify

From the Leaf Lab repository root with Node.js 22 and Chromium installed, run

```sh
node nohumans/build.mjs
node nohumans/test.mjs
```

Set `CHROMIUM` to the executable path if needed. Tests independently enumerate 105 boards, then exercise the HTML in Chromium with network and storage blocked. They cover local guest play, simulated platform guest and agent modes, invalid and duplicate actions, failed checks, scoring, command input, layout and result validation. No live credentials, plays or reviews are used.
