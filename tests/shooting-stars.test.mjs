import test from 'node:test';
import assert from 'node:assert/strict';
import { moveStarAxis } from '../physics.mjs';
import { objects, readLevel } from '../level-data.mjs';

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
