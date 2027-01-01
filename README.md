# Sizable

Sizable is a browser puzzle platformer about resizing a cube to find a route. The [live campaign](https://swon404.github.io/Sizable/) has 100 levels, including Special Levels 10, 20, 30, 40, 50, 60, 70, 80, 90, and 100.

## Play

- **Keyboard** — A and D move, Space jumps, Left and Right change width, Down and Up change height, and R resets size.
- **Phone** — Use the on-screen movement and resize controls. Tap the playfield to jump in landscape, or use the Jump button in portrait.
- **Desktop preview** — Turn on **iPhone 15 preview** in Settings to test the 852 × 393 landscape layout and click the playfield to jump.

Clear a level to save a best time and ghost in your browser. Choose **Race best ghost** on the finish screen to race your fastest recorded clear. On multi-room levels, the clock and ghost cover the whole run and dying returns you to the first room.

**Forgiving hitboxes (all levels)** in Settings changes the hazard collision rules for campaign levels, older custom levels, and public levels. Original rules and forgiving rules keep separate times and ghosts.

## Campaign runs

Open **Campaign runs** in Settings. Pick a range or assemble an ordered playlist of numbered levels and saved customs. Choose lives, a deadline, and **IGT**, **RTA**, or both. IGT includes every active attempt and pauses in menus. RTA runs from Start through pauses and retries. Both displays both clocks and ranks by RTA. **One-attempt PB** requires a saved time on each selected level and a strictly faster first attempt on each. Records are separate for different run rules and level revisions.

## Create a level

Open **Level editor** from the game header. Choose **New level**, pick an object and tap the grid or drag to size it. Use **Select** to move an object and adjust its settings, **Erase** to remove objects, and **Pan** to scroll at higher zoom. The room toolbar adds, duplicates, and reorders rooms.

Shooting stars can chase through openings one grid cell wide.

**Custom levels** next to the campaign picker lists your drafts and public releases. Public levels can be played, downloaded as JSON, or copied into a local remix. The inspector configures gate timing, platform delays, switch sequence positions, clues, and timed boosts, speed gates, moving platforms, lava, fireballs, paired portals, single-use rockets, and spring pads. Set travel and cycle time in the inspector. Give both ends of a portal the same pair number. A room can use one red/blue route state, with separate cargo and timed exit gates. **Test room** tries the selected room. **Playtest level** runs all rooms in order. **Back to editor** returns to the draft. Drafts save in this browser, and **Export JSON** and **Import JSON** move a copy between browsers.

## Publish a level

Only the maintainers publish to the public catalogue. Playtest the draft, export JSON from the editor, then run the command below from the repo. Commit the resulting catalogue change to GitHub Pages. Use the same ID and a greater revision number to release an update.

```sh
node publish-level.mjs my-level.sizable.json my-level 1 "Blaize"
```

## Work on Sizable

Run `node serve.mjs` and open `http://127.0.0.1:5173`. The game has no package dependencies.

- [Project instructions](AGENTS.md) for changing levels, testing, and deployment
- [Current design](Sizable%20Design.md) for game rules and campaign decisions
- [Roadmap](ROADMAP.md) for the level editor and what remains through Level 100
