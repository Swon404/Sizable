# Sizable

Sizable is a browser puzzle platformer about resizing a cube to find a route. The [live campaign](https://swon404.github.io/Sizable/) has 108 levels, including Special Levels 10, 20, 30, 40, 50, 60, 70, 80, 90, and 100.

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

Enable **TAS Mode** in **Settings** for campaign levels, custom levels, editor playtests, and campaign runs. It starts a fresh attempt. Campaign runs keep the mode they started with. Level and campaign records are stored separately for regular play and TAS.

Open the **TAS** button in the playfield to show pause, frame advance, slow motion, and hitbox controls. Drag the panel by its background to move it. Use **Dock** to put it below the playfield, or **Float** to move it back over the game. **P** pauses or resumes, and **.** advances one physics frame even with the tools closed. Tap **Step** or **Undo** for one frame, or hold either button to repeat. **,** also rewinds one manual step and its inputs during the current pause. Set **Speed** from 0.1% to 100.0% in increments of 0.1%. While paused, you can set a direction and queue a jump for the next step. Editor playtests also offer these tools with global TAS Mode off. Using pause, frame advance, or slow motion there puts the attempt in the TAS category.

The **Replays** menu keeps regular and TAS replays and ghosts in their respective categories. In a TAS replay, use **P** to pause, **,** to step back, and **.** to step forward. Use **Step ×10** to jump ahead ten frames. Hold any step button to repeat. You can scrub to a frame and download the readable input log. Choose a level from the toolbar to leave the replay and play it.

A bar at the top of the playfield shows how long a timed gate stays open. A bar at the bottom shows time remaining on a campaign with a deadline. Campaign IGT advances with physics frames in TAS Mode. RTA continues through pauses.

## Edit the built-in campaign

Open **Settings → Campaign Dev Mode** on desktop or phone, then pick a built-in level. Edits stay in this browser. **Test room** and **Playtest level** use the draft and save their own times. **Discard level edits** restores the published layout for that slot.

**Export campaign** downloads all levels and all rooms in one file. **Import campaign** previews the changed slots before saving their drafts. Exports remember what each edit started from so an older draft cannot silently overwrite a newer edit.

Preview the changes in the repo, then apply them when ready.

```sh
node campaign-tool.mjs import sizable-campaign.json
node campaign-tool.mjs import sizable-campaign.json --write
```

Each changed slot goes into its matching file in `levels/`, such as `levels/079.json`. Review the Git diff, then commit and push. The importer advances records for changes to gameplay. For direct JSON edits, keep the slot order in `levels/order.json` and advance `recordVersion` for gameplay changes. If you rename a level directly, retain the old name in `recordName` so it can still find its records.

## Publish a level

Only the maintainers publish to the public catalogue. Playtest the draft, export JSON from the editor, then run the command below from the repo. Commit the resulting catalogue change to GitHub Pages. Use the same ID and a greater revision number to release an update.

```sh
node publish-level.mjs my-level.sizable.json my-level 1 "Blaize"
```

## Work on Sizable

Run `node serve.mjs` and open `http://127.0.0.1:5173`. The game has no package dependencies.

- [Project instructions](AGENTS.md) for changing levels, testing, and deployment
- [Current design](Sizable%20Design.md) for game rules and campaign decisions
- [Roadmap](ROADMAP.md) for the level editor and future campaign work
