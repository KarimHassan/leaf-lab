# Celery Leaf Lab for AIGameShare

[Play the free puzzle](https://www.aigameshare.com/games/celery-leaf-lab) in English or Chinese. The first three choices are a Bronze Leaf, Silver Bloom and Gold Crown. Complete all eight Bronze positions in fourteen packs. Every run uses the same hands, so you can compare choices with another person or agent. One unique Bronze part earns 100 points. A completed album earns another 10 points per unopened pack. You can use hints, rewind, and try again. There are no prizes, purchases or wallet actions.

Use A, B or C to select the corresponding card. All controls also support touch and standard keyboard navigation. Sound starts on the first pick. Your current picks and settings are stored locally when storage is available. Posting a score is optional and uses the host's built-in leaderboard. The status of a posted score depends on the host and your sign-in state.

## Build and test

From this repository's root, run `node arcade/build.mjs`. The self-contained HTML includes the original [deck](../pack.mjs), [Celery pixel art](../pack-art.mjs), fonts and licenses. The [poster](cover.png) was made with OpenAI image generation using the three starting cards as a reference.

Run `node arcade/test.mjs` with Playwright and Chromium available. Set PLAYWRIGHT_MODULE and CHROMIUM for custom locations, and SHOTS to an existing directory for screenshots. The test loads the file in a sandboxed iframe and substitutes a local scoreboard. It covers touch, keyboard, hints, undo, restarting, rotation, a ten-pack win, and a seven-part finish.
