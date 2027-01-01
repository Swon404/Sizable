# Sizable roadmap

**Editor available.** The campaign has 108 numbered levels. The editor supports a local library, multi-room drafts, every existing object type, undo/redo, playtesting, and JSON import/export. Custom levels have their own records and ghosts for each saved revision.

## 1. Finish testing the editor

- Ask Blaize to create a route swap from an empty grid, playtest it, revise it, and send the JSON to another browser. Check that the inspector makes the main route, cargo gate, timed exit, and ordered circuit clear to a first-time creator.
- Check dragging, pan/zoom, and file import/export on a physical iPhone. The game now blocks browser double taps and pinches during play while keeping the editor's board zoom controls.
- Use editor-authored layouts for the next campaign batch. Add further linking options if a planned room needs independent route circuits beyond the current red/blue state, crate gate, and timed exit.

## 2. Grow the shared level library

- **Available now.** Maintainers publish approved exports through the repo and GitHub Pages. The Custom levels picker shows public releases with author credit, play, download, and remix. Playlists pin the exact public revision. The build rejects changes to old revisions.
- **Next.** Have Blaize publish and remix a level, then decide whether the catalogue needs search, filters, or browsing by author as it grows. Keep the local library and JSON exchange available when the catalogue is offline.

## 3. Playtest and extend the campaign

- **Now.** Play through Levels 21–30 on a physical iPhone in Safari and from the home screen. Check landscape sizing, resize holds, tap-to-jump, audio, update prompts, and timed-gate margins. Reproduce any reported issues on desktop preview or keyboard controls as applicable.
- **34–40 shipped.** Maze routes build into required boost chains, reusable editor objects, and the three-room Maze Vault Special Level.
- **41–45 shipped.** Spring pads add compulsory launch points and timed aerial transfers.
- **46–50 shipped.** One-way grates enable vertical switchbacks and cargo transfers.
- **51–55 shipped.** Conveyor belts combine opposing routes with speed boosts, short timers, and cargo.
- **56–60 shipped.** Shape gates check one exact dimension and lead into the two-room Gauge House Special Level.
- **61–65 shipped.** Updrafts create vertical transfers and timed climbs.
- **66–70 shipped.** Phase platforms combine predictable cycles with cargo crossings and the two-room Phaseworks Special Level.
- **71–75 shipped.** Rocket panels open upward routes when hit during a rocket launch.
- **76–80 shipped.** Ice retains movement on the ground and on jumps, with dedicated runways and a two-room Special Level.
- **86–90 shipped.** Mirror zones reverse the horizontal controls.
- **91–95 shipped.** Slime rebounds grow with landing speed.
- **96–100 shipped.** Gravity switches, ceiling spikes, and a three-room finale complete the campaign.
- **81–85 shipped.** Route keys open matching gates and make detours necessary.
- Playtest the three-room finale on a physical iPhone and tune the final countdowns if needed.
- Levels 101–103 extend the campaign with shooting stars, destructible mine routes, finish keys, and one-way quicksand. Levels 104 through 108 build on those objects with timed routes, mirror zones, gravity flips, and a late shooting-star release.
- Every fifth level after 100 showcases a newer editor object. Level 105 combines two mine layouts. Reserve Level 110 for the next showcase and keep its Special Level slot.

## 4. Add shortcuts and generation

- **Shortcut variants.** Give intentional execution routes their own level entries, timing records, and ghosts. Keep the existing campaign slot stable. Build and share variants using the same editor workflow.
- **Generate room.** Start from templates with verified routes and a seed. Let the creator pick mechanics and difficulty, then open the generated draft in the editor. Check that the intended input route still clears after a variation. Untested combinations remain drafts.
- **Later modes.** Extend the existing Five Lives and Time Trial modes with shortcut categories and tool-assisted runs once the campaign and editor are stable. Revisit offline support, app wrapping, and store release when there is a release target.
