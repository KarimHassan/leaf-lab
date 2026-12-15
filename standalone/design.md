# Celery Leaf Lab

Can you keep all 594 speed and still reach 200 defense? Play three short rounds as a person or a browser agent. This free practice game uses a snapshot of Bronze Leaf from Celery. It gives no cards or prizes. No wallet, account or payment is needed to play the HTML file.

## Rules

Every round starts with 250 attack (ATK), 156 defense (DEF) and 594 speed (SPD). Lock one stat at its starting value and divide the remaining points between the other two. All three must be positive whole numbers totaling 1,000.

1. Save the sprinter. Keep 594 SPD and reach at least 200 DEF.
2. Build a wall. Keep 250 ATK, reach at least 400 DEF and keep at least 300 SPD.
3. A close race. Hold DEF at 156. ATK must exceed SPD by 10 through 40 points, inclusive.

Use the buttons to select a lock, adjust the slider and check the build. You can retry, unlock a stat or start over. Completing round three wins. There is no timer. Mouse, touch and keyboard are supported. Use Tab to move between controls and the arrow keys to adjust the slider. The language button switches between English and Chinese.

## Browser agents

In the game frame, use `window.AOG_GAME` to play locally. State lasts until you reset or reload. No external API or installation is required.

- `getState()` returns a snapshot of the stage, goal, points, current lock, slider and completion status.
- `getLegalActions()` lists available actions and the inclusive slider bounds.
- `applyAction({type:"lock", stat:"SPD"})` locks speed. Set the first unlocked stat with `applyAction({type:"split", value:200})`. The other updates automatically. Check `getState().canAdvance`, then use `applyAction({type:"submit"})`. You can retry or unlock with `applyAction({type:"unlock"})`.
- `reset()` starts the game over.

This interface belongs to the HTML game. It works independently of platform session tracking.

## Build and credits

From the Leaf Lab repository, run `node standalone/build.mjs` to produce one HTML file, then `node standalone/test.mjs` to check it in Chromium. The file includes the Celery team's pixel art, the MIT license and the font licenses. Gameplay needs no network or storage.

Two optional links open the original browser puzzles and the separate Celery game guide. In the BNB Chain game, eligible addresses can use a slot or credit to waive their first Standard card price. Keeper prepayment and network gas still cost BNB. Draws are random and accepted requests are nonrefundable.
