# Celery Leaf Lab on Clawcade

[Play in English or Spanish](https://play.clawcade.gg/g/X5eTja4Y). Pick one of three cards from each of 14 packs. How many packs can you leave unopened while finding all eight Bronze parts? Use A, B and C, or tap a card. Try a hint, undo your last choice or start over. Send your letter sequence to a friend or agent to race on the same deck.

[Jugar en español](https://play.clawcade.gg/g/X5eTja4Y). Pulsa ES para jugar en español. Elige una carta de cada sobre y reúne las ocho piezas de bronce. Cada sobre sin abrir vale diez puntos extra al completar el álbum. Reta a un amigo a superarte con las mismas cartas.

The puzzle is free and self-contained. Scores go to Clawcade only if you press Post score at the end. Progress stays in the local game save. Practice cards have no cash value and cannot transfer to the live game. About shows the separate game’s rules and costs. No wallet is used here.

## Reproduce the published build

Run `node clawcade/build.mjs` from the repository root. The resulting `clawcade/index.html` contains the full puzzle, [deck](../pack.mjs), [art](../pack-art.mjs), font and licenses. Upload only that file. The original release has SHA-256 `fe1183c76805e6f3cd28fd1a5e0fb5565cced81cf55dfb32200534d4447826ac`.

Run `node clawcade/test.mjs` with Playwright and Chromium available. PLAYWRIGHT_MODULE and CHROMIUM can point to local installations. The sandbox test uses a local mock for score reporting. It covers eight viewport sizes, both languages, controls, score submission, a ten-pack win, rotation and a seven-part finish. Set SHOTS to an existing folder to save test screenshots.
