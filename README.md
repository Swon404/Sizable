# Sizable

Sizable is a browser puzzle platformer about resizing a cube to find a route. The [live campaign](https://swon404.github.io/Sizable/) has 30 levels, including bonus levels 10, 20, and 30.

## Play

- **Keyboard** — A and D move, Space jumps, Left and Right change width, Down and Up change height, and R resets size.
- **Phone** — Use the on-screen movement and resize controls. Tap the playfield to jump in landscape, or use the Jump button in portrait.
- **Desktop preview** — Turn on **iPhone 15 preview** in Settings to test the 852 × 393 landscape layout and click the playfield to jump.

Clear a level to save a best time and ghost in your browser. Choose **Race best ghost** on the finish screen to race your fastest recorded clear. On multi-room levels, the clock and ghost cover the whole run and dying returns you to the first room.

## Campaign runs

Open **Campaign runs** in Settings and choose **Five Lives** or **Time Trial**. Select all levels, a preset range, or a custom start and end. The total adds every attempt, including retries, and pauses between level clears. Five Lives spends one life on a death or a reset after you start an attempt. The fastest completion and latest result are saved in this browser for each mode and exact range.

## Create a level

Open **Level editor** from the game header. Choose **New level**, pick an object and tap the grid or drag to size it. Use **Select** to move an object and adjust its settings, **Erase** to remove objects, and **Pan** to scroll at higher zoom. The room toolbar adds, duplicates, and reorders rooms.

The inspector configures gate timing, platform delays, switch sequence positions, and clues. A room can use one red/blue route state, with separate cargo and timed exit gates. **Test room** tries the selected room. **Playtest level** runs all rooms in order. **Back to editor** returns to the draft. Drafts save in this browser, and **Export JSON** and **Import JSON** move a copy between browsers.

## Work on Sizable

Run `node serve.mjs` and open `http://127.0.0.1:5173`. The game has no package dependencies.

- [Project instructions](AGENTS.md) for changing levels, testing, and deployment
- [Current design](Sizable%20Design.md) for game rules and campaign decisions
- [Roadmap](ROADMAP.md) for the level editor and what remains through Level 100
