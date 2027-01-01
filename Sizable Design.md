# Sizable game design

Sizable is a 2D puzzle platformer for PC and phone browsers. The player steers a cube, jumps, and changes its width and height independently. The challenge is working out how the route changes when the cube changes shape or the player operates part of the room.

Blaize's original notes, sketches, and concept images are kept with the local design material. This document describes the current game. The [roadmap](ROADMAP.md) tracks proposed work.

## Playable build

- The game uses Canvas, native JavaScript modules, HTML, and CSS. It runs locally with `node serve.mjs` and the campaign is published via GitHub Pages. Release packaging can wait until a release decision.
- The campaign has 108 numbered levels. Special Levels 10, 50, 60, 70, and 80 have two rooms. Special Levels 20, 30, 40, and 100 have three rooms each. Special Level 90, Complex, has five rooms. Levels 11, 21, 36, 65, and 105 have two rooms. A Sticky Situation at 74 has three rooms. Level 21 is the first cumulative routing challenge.
- Levels 1–8 teach resizing, gates, crate plates, timed switches, falling logs and returning quicksand, and low gravity. Levels 9–19 combine those mechanics. Levels 20–30 emphasize switching between routes, moving cargo before a change, and committing to timed paths.
- Keyboard movement uses A/D and Space. Left/Right resize width, Down/Up resize height, and R resets size. A held resize applies once, waits briefly, then repeats. Touch landscape uses movement and resize buttons and tap-to-jump on the playfield. Portrait has a Jump button.
- Neon is the default theme. Light is available in Settings. Solid gates are filled and passable gates use outlines. Settings include separate music and effects toggles and an iPhone 15 landscape preview.
- Five music loops rotate by level. Effects cover death, switch activation, countdown warnings, and gate closure. Dying or retrying keeps the current music playing.
- The deployed game checks for new versions on launch and when returning to the foreground. It offers **Update now** or **Later**. An approved update reloads the game.

## Level editor

The editor creates local custom levels with one or more rooms. It uses the campaign's 18-unit grid and exact gameplay physics. Place or drag terrain and objects, edit properties in the inspector, and return to the same draft after a playtest. Browser storage holds the drafts. JSON export and import let players share copies. A new edit gives the draft a fresh record and ghost history.

The editor supports the current room mechanics, including a shared red/blue state for route blocks, a separate cargo gate, a separate timed exit, and ordered circuits. The inspector sets switch order, timers, and custom clue text. Touch play disables page zoom gestures over the running game. The editor keeps its own zoom and pan tools.

## Size and collisions

- One square cell is 18 units. The normal cube and crate are 2 × 2 cells. New walls, gates, gaps, and platform footprints use that grid. Moving objects and the player move smoothly between cells.
- The cube can resize from one cell up to seven times its normal size. Height usually resizes around the bottom edge, and width resizes around the horizontal centre. Resizing preserves airborne motion. A blocked resize applies as far as the space permits.
- Stone stops growth. Growth can push a movable crate if it has room to move. Reset Size tries to restore both dimensions while respecting nearby geometry.
- A striped block is solid during ordinary movement. From the top, **Height +** grows down through the block. Shrinking while overlapping it offers **Stay on top** or **Drop below** when those placements fit. Tap the arrows beside the cube or use Up/Down or Height +/− to choose. Growing upward from directly below can return the player to the top where the layout allows it.

## Switches, routes, and hazards

| Object | Behavior |
| --- | --- |
| One-use button | A ceiling button is hit from below. A button beneath a striped block can be pressed by growing into it. |
| Reversible switch | Changes the red/blue state. Red gates or platforms become passable as blue pieces become solid, or the reverse. |
| Timed switch | Starts a gate countdown. Routes can use a timed floor pad, a timed route switch, or a second switch that only starts the exit timer after the route is powered. |
| Crate plate | Stays active while a crate holds it down. A level can use this to control its main gate or a separate cargo gate. |
| Ordered circuit | Marked switches and in-room clues describe a sequence. Correct entries go green immediately. A wrong hit resets the sequence. |
| Log | The whole platform drops after contact, carries the cube as it falls, and stays down until reset. The player can jump off a falling log. |
| Quicksand | Only tiles underfoot start to give way. Each tile returns after its delay when there is room for it. |
| Low gravity | Moon jumps let the player transfer between routes or clear a barrier. Several zones can appear in one room. |
| Spikes, burner, lava, and fireballs | Contact causes a restart. Burners and fireballs follow timed cycles. Lava stays active. |
| Moving platform | Carries the cube and crate along a repeating track. The editor sets travel and cycle time. |
| Portal pair | Transfers the cube between matching numbers when the destination fits. Step away before it can activate again. |
| Spring pad | Launches the cube as soon as it lands. Configure launch strength in the editor. |
| Rocket | A pickup gives the next grounded jump extra lift. Its charge resets with the room. |

A gate that is about to close can wait for an occupied opening to clear. A route change should give the player a readable response, such as a gate changing fill, progress lights, a visible countdown, or a sound cue.

## Runs, levels, and difficulty

- Let players work out the route from the layout, object states, and deliberate in-world clues. Put controls and optional creator notes in Settings. Use gameplay text for feedback and the clues players find themselves.

- The count-up clock starts with the first gameplay action. A timed gate has its own countdown. The introductory levels are untimed in the sense that the count-up clock never forces a restart.
- A multi-room level uses one clock and one ghost recording. Death or Reset Level restores the attempt from Room 1, including switch states, the original shape, the crate, logs, and quicksand. Saved best times and ghosts survive the reset.
- The finish screen shows the time and best time, including the previous record and improvement when applicable. Retry starts a fresh run. Race best ghost replays the fastest stored route without collisions or switch interactions.
- Teach a mechanic in a room where its effect is easy to read. Later levels combine those rules into decisions about shape, direction, switch state, cargo placement, and when to start a countdown. Level 1 requires a low profile to get under stone and extra height to jump into an upside-down ceiling switch. The red gate blocks the full opening until the switch is hit.
- Level 2 asks the player to widen across a low-roofed gap, drop down the right-hand shaft, and head left to the flag under the start. Level 3 introduces the striped floor and a one-use switch below it. The early rooms show the required resize and let the player try both shrink destinations.
- Level 21 onward uses consequences the player can plan around. Activating a switch can remove the bridge just used, close a lower route, or power a switch on another floor. Players may need to leave a crate on a plate before changing routes. Save deliberate execution-heavy shortcuts for variants once that mode ships.
- Campaign runs accept a contiguous range or an ordered playlist of official and locally saved custom levels. Players can set a life count, IGT or RTA, and an optional deadline. Both clocks may be displayed, with ranking and deadline based on RTA. One-attempt PB snapshots the level records at Start and requires a strict improvement on every level on the first attempt.
- The global Forgiving hitboxes switch applies to every level and revision, including public releases and older custom files. Forgiving rules follow the visible spikes and burner flames. Original mode preserves the original hazard shapes. Times and ghosts are separated by rules, and a campaign run keeps its starting setting.
- Levels 31–33 use low-gravity corridors and speed gates. A cyan gate requires an active speed boost. Level 33 has stacked lanes, dead ends, a drop route, and a moon-gravity shaft back to the exit. The editor exposes both pickup types, their durations, and speed gates.
- Level 100 caps the original campaign. Levels 101 onward combine newer editor mechanics, starting with shooting stars, mine blasts, and one-way quicksand. A solution that works in a simulation is ready for playtesting. Keyboard and physical touch clears are the release checks.
