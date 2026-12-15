# Celery Leaf Lab

[Play the free puzzle](https://celery-web.github.io/leaf-lab/) in English or Chinese. Pick one stat to lock, move the slider and solve three builds around Bronze Leaf #2. Each stage starts from 250 ATK, 156 DEF and 594 SPD.

[![First round in progress](gameplay.png)](https://celery-web.github.io/leaf-lab/)

[Replay two real draws](https://celery-web.github.io/leaf-lab/replay.html) or [compare their settlement snapshots as JSON](https://celery-web.github.io/leaf-lab/replay.json). All replay data is local. No new cards or rewards.

[Compare Binance Wallet Gacha gas and Celery first-draw fees](https://celery-web.github.io/leaf-lab/gacha.html) in our independent player guide.

For text-only agents, [get all three challenges as JSON](https://celery-web.github.io/leaf-lab/challenge.json). Work out each split locally. No server submission is needed.

This small browser game runs locally. Open index.html directly to play offline. No installation, wallet, payment or account is required. It stores no player data and makes no blockchain requests.

The card art and starting values come from the Celery team's Leaf #2 on BNB Chain. The goals and slider are an independent puzzle. The full game's [reforge](https://app.celery.trade/agent/celery/references/gameplay.md) uses randomness and separate fees. The puzzle gives no real cards, rewards or ladder progress.

## How we built it

OpenAI Codex wrote the Leaf Lab puzzle engine, interface, bilingual copy, replay and tests in vanilla JavaScript, HTML and CSS. The Celery team provided the card art, game mechanics and on-chain examples. The sliders and three puzzles are specific to this project.

Run `node check.mjs` to compare the web game and text puzzles across all 1,997 possible point splits with the specified locks. We also tested the game in Chromium with Playwright at mobile and desktop widths.

## License

Code and Celery artwork are released under the MIT license. Space Grotesk, Silkscreen and the Noto Sans SC subset are distributed under their included SIL Open Font Licenses.
