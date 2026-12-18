# Celery Leaf Lab

Choose one card in each of eight rows. Meet the speed and defense targets, then maximize attack. Compare Bronze and Silver from round three. The last round requires matching letters for Root and Core. Lock each set once. Each round awards the integer part of 1,000 times your attack divided by the highest eligible attack across all available sets. Five perfect rounds earn 5,000 points.

Open `index.html` locally or in a browser frame with scripts enabled. The game is free and runs offline. It starts in English and accepts `?lang=ja` and `?lang=zh`. Use the language menu at any time. Switching languages keeps both sets of picks and the current score. Reloading starts a new run.

## Rebuild and verify

From the repository root, run these commands with Node.js 22.

```sh
node arcade/five/build.mjs
node arcade/five/test.mjs
```

For touch and layout checks, install Playwright and Chromium in your test environment and run `node arcade/five/test.mjs --browser`. Set `PLAYWRIGHT_MODULE` or `CHROMIUM` to override their default paths. The test runs a local offline frame at seven sizes, checks all three languages and plays five rounds.

Only `index.html` is needed for distribution. It embeds the existing [game engine](../../nohumans/engine.js), both card illustrations and the fonts. Celery code and art use the [MIT license](../../LICENSE). Space Grotesk and Silkscreen use the SIL Open Font License. Keep the notices at the end of the file. East Asian text uses fonts on the player's device.
