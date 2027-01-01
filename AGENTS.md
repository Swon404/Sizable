# Sizable project instructions

Sizable is Blaize's browser-first 2D puzzle platformer. The core mechanic is resizing a cube independently on both axes to discover and execute a route. Read the [current design](Sizable%20Design.md) and [roadmap](ROADMAP.md) before changing campaign progression, controls, physics, or the editor. Blaize's original notes and sketches are design references.

## Work in the existing stack

- Run the game from this directory with `node serve.mjs` and open `http://127.0.0.1:5173`. The game uses browser JavaScript modules, Canvas, HTML, and CSS with no install step.
- Edit numbered JSON files in `levels/` for campaign layouts, `physics.mjs` for collisions and room interactions, and `game.mjs` for input, rendering, timers, level transitions, and ghosts. Audio is in `sound.mjs` and `audio/`. The update prompt is in `index.html`.
- When adding a served file, update the asset table in `serve.mjs` and the publish step in `.github/workflows/pages.yml`. Verify the build under the GitHub Pages `/Sizable/` path as well as locally.
- Preserve campaign numbering and the title **Sizable**. Levels 10, 20, 30, 40, 50, 60, 70, 80, 90, and 100 are Special Levels. The goals for future numbered levels and variant slots are in the roadmap.

## Preserve how the game plays

- Use the 18-unit square grid for new static geometry, including gaps and obstacle footprints. The starting cube and crate are 2 × 2 cells. Keep physics continuous between cells.
- Keep A/D for movement, Space for jump, and arrows for resizing. Touch landscape has movement and resize buttons with tap-to-jump on the field. Keep gameplay controls responsive during holds, and prevent game input from activating a focused menu button.
- Make the route a puzzle. Gates can change which path is available, a resize can commit the player to a lane, and low gravity can reconnect routes. Show where a switch acts and how a timed gate is counting down. Give the player a chance to read the route before a timed commitment. Let the layout and objects convey the puzzle. Skip automatic route hints or instructions that reveal the sequence of moves.
- Keep logs and quicksand distinct. Logs fall as a platform, carry the player and allow jumping off. Quicksand collapses by cell and returns after the player clears space for it. Crate plates require a crate. Ordered switches acknowledge correct steps immediately and reset on a mistake.
- Death or manual reset in a multi-room level restores the first room and a fresh attempt. Room transitions continue the clock and ghost recording. Keep names stable for existing records, and increment `recordVersion` when changing a layout or rule invalidates prior runs. Custom-level records will need their own identity.

## Check changes

- Run `node --check` on changed JavaScript modules and `git diff --check` before handing off.
- For each changed puzzle, verify a complete intended route using normal gameplay or a simulated input route through the actual physics. Check plausible bypasses, wrong switch states, expiry, and a way to retry. Keep useful execution shortcuts as separate variants when that mode is available.
- For input or layout changes, test the desktop browser and iPhone 15 landscape preview. For mobile release checks, include a physical iPhone and distinguish those results from preview or simulation results.
- The GitHub Actions workflow publishes pushes to `main`. When publishing a gameplay change, verify the deployed build in `version.json` and confirm the live site serves its assets.
