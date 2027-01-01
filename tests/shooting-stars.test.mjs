import test from 'node:test';
import assert from 'node:assert/strict';
import { moveStarAxis, overlaps, start, tick } from '../physics.mjs';
import { objects, readLevel } from '../level-data.mjs';
import { rooms } from '../rooms.mjs';
import { advanceReplay, makeReplay, startReplay, validReplay } from '../replays.mjs';

test('shooting star is named in the level editor', () => {
  assert.equal(objects.shootingStar.label, 'Shooting star');
  assert.equal(objects.homingStar, undefined);
});

test('old homing star level data imports as a shooting star', () => {
  const level = readLevel({
    version: 2,
    name: 'Legacy star',
    hitboxes: 'forgiving',
    rooms: [{
      name: 'Room 1',
      hint: '',
      columns: 54,
      gateDuration: 0,
      objects: [{
        type: 'homingStar',
        x: 10,
        y: 10,
        w: 1,
        h: 1,
        seekSpeed: 110,
      }],
    }],
  });

  assert.equal(level.rooms[0].objects[0].type, 'shootingStar');
});

test('shooting star moves through a one-block-wide vertical corridor', () => {
  const star = { x: 18, y: 18, w: 18, h: 18 };
  const walls = [
    { x: 0, y: 0, w: 18, h: 450 },
    { x: 36, y: 0, w: 18, h: 450 },
  ];

  moveStarAxis(star, 'y', 18, 450, walls);

  assert.equal(star.y, 36);
});

test('shooting star moves through a one-block-wide horizontal corridor', () => {
  const star = { x: 18, y: 18, w: 18, h: 18 };
  const walls = [
    { x: 0, y: 0, w: 450, h: 18 },
    { x: 0, y: 36, w: 450, h: 18 },
  ];

  moveStarAxis(star, 'x', 18, 450, walls);

  assert.equal(star.x, 36);
});

test('shooting star stays in an exact one-block opening while changing axes', () => {
  const star = { x: 18, y: 18, w: 18, h: 18 };
  const walls = [
    { x: 0, y: 0, w: 18, h: 450 },
    { x: 36, y: 0, w: 18, h: 450 },
  ];

  moveStarAxis(star, 'x', 18, 450, walls);
  moveStarAxis(star, 'y', 18, 450, walls);

  assert.equal(star.x, 18);
  assert.equal(star.y, 36);
});

function wallRoom(fromRight, gap = true) {
  return {
    width: 972,
    spawn: { x: fromRight ? 72 : 828, y: 396 },
    flag: { x: 900, y: 360, w: 36, h: 36 },
    stone: [
      { x: 0, y: 396, w: 972, h: 54 },
      { x: 360, y: 0, w: 36, h: gap ? 54 : 234 },
      ...(gap ? [{ x: 360, y: 72, w: 36, h: 144 }] : []),
      { x: 360, y: 234, w: 36, h: 162 },
    ],
    shootingStars: [{ x: fromRight ? 414 : 324, y: 18, w: 18, h: 18, seekSpeed: 110 }],
  };
}

for (const fromRight of [true, false]) {
  test(`shooting star chases through a one-block gap from the ${fromRight ? 'right' : 'left'}`, () => {
    const state = start(0, 0, wallRoom(fromRight));
    for (let i = 0; i < 1200; i++) {
      tick(state, 0, false, 1 / 120);
      assert.ok(!state.stone.some(block => overlaps(state.shootingStars[0], block)));
      if (fromRight ? state.shootingStars[0].x + 18 <= 360 : state.shootingStars[0].x >= 396) break;
    }
    const star = state.shootingStars[0];
    assert.ok(fromRight ? star.x + star.w <= 360 : star.x >= 396, `star stopped at ${star.x}, ${star.y}`);
  });
}

test('shooting star does not pass through solid terrain', () => {
  const state = start(0, 0, wallRoom(true, false));
  for (let i = 0; i < 600; i++) tick(state, 0, false, 1 / 120);
  assert.ok(state.shootingStars[0].x >= 396);
});

test('shooting star cannot pass through a gap narrower than one block', () => {
  const room = wallRoom(true);
  room.stone[2].y = 71;
  room.stone[2].h++;
  room.stone.push({ x: 360, y: 216, w: 36, h: 18 });
  const state = start(0, 0, room);
  for (let i = 0; i < 480; i++) tick(state, 0, false, 1 / 120);
  assert.ok(state.shootingStars[0].x >= 396);
});

test('version 3 replay physics keeps the previous gap behavior', () => {
  const state = start(0, 0, wallRoom(true));
  for (let i = 0; i < 600; i++) tick(state, 0, false, 1 / 120, 3);
  assert.equal(state.shootingStars[0].x, 396);
});

test('Star Slide keeps its stars penned until the ice-ledge switch is pressed', () => {
  const state = start(78, 0, rooms[78]);
  const divider = state.room.gate;
  for (let i = 0; i < 960; i++) tick(state, 0, false, 1 / 120);
  assert.equal(state.opened, false);
  assert.ok(state.shootingStars.every(star => star.x >= divider.x && star.y + star.h <= divider.y));

  const { button } = state.room;
  Object.assign(state.player, { x: button.x, y: button.y + button.h - state.player.h, vy: 0, grounded: true });
  tick(state, 0, false, 1 / 120);
  assert.equal(state.opened, true);
  for (let i = 0; i < 1200; i++) tick(state, 0, false, 1 / 120);
  assert.ok(state.shootingStars.some(star => star.y >= divider.y + divider.h || star.x < divider.x));
  assert.equal(start(78, 0, rooms[78]).opened, false);
});

test('Star Slide stars go around the divider without overlapping while the player is airborne', () => {
  for (const version of [4, 5]) {
    const state = start(78, 0, rooms[78]);
    state.opened = true;
    state.shootingStars.forEach((star, i) => { star.x = 53 * 18; star.y = (8 + i) * 18; });
    for (let i = 0; i < 1200; i++) {
      Object.assign(state.player, { x: 43 * 18, y: 18, vy: 0, grounded: false });
      tick(state, 0, false, 1 / 120, version);
      for (const [index, star] of state.shootingStars.entries()) {
        assert.ok(!state.stone.some(block => overlaps(star, block)));
        assert.ok(!state.shootingStars.slice(0, index).some(other => overlaps(star, other)));
      }
    }
    assert.ok(state.shootingStars.every(star => version === 4 ? star.x >= 51 * 18 : star.x + star.w <= 49 * 18));
  }
});

test('new replays use updated star rules and reproduce the same chase', () => {
  const tape = makeReplay(Array.from({ length: 900 }, (_, tick) => [tick, '1']), 900);
  assert.equal(tape.version, 5);
  for (const version of [1, 2, 3, 4, 5]) assert.ok(validReplay({ ...tape, version }));
  const level = wallRoom(true);
  const original = start(0, 0, level);
  for (const _ of tape.events) tick(original, 0, false, 1 / 120);
  const replay = startReplay(0, level, tape);
  advanceReplay(replay, tape.duration);
  assert.deepEqual(replay.state.shootingStars, original.shootingStars);
});
