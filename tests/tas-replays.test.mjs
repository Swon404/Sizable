import test from 'node:test';
import assert from 'node:assert/strict';
import { resize, start, tick } from '../physics.mjs';
import { beginRun, endRunAttempt, runRecordKey } from '../runs.mjs';
import {
  advanceReplay, makeReplay, recordReplayEvent, replayActions, replayInputRows, replayStep, seekReplayFrame, startReplay, validReplay,
} from '../replays.mjs';

const room = {
  width: 972, spawn: { x: 90, y: 396 }, flag: { x: 864, y: 360, w: 36, h: 36 },
  stone: [{ x: 0, y: 396, w: 972, h: 54 }],
};

test('TAS replay seeks back and forward to the exact state, including room changes', () => {
  const level = { name: 'Replay test', sections: [room, room] };
  const checkpoints = new Map();
  let state = start(0, 0, level);
  let events = recordReplayEvent([], 0, replayActions.widthDown);
  resize(state, 'width', -1);
  checkpoints.set(0, structuredClone(state));
  for (let frame = 1; frame <= 1350; frame++) {
    const movement = frame % 30 < 15 ? 1 : -1;
    const jump = frame % 91 === 0;
    events = recordReplayEvent(events, frame, movement + 1 + (jump ? 3 : 0));
    tick(state, movement, jump, replayStep);
    if (frame === 420) {
      events = recordReplayEvent(events, frame, replayActions.nextRoom);
      state = start(0, 1, level);
    }
    if ([419, 420, 599, 600, 601, 1200, 1350].includes(frame)) checkpoints.set(frame, structuredClone(state));
  }
  const tape = makeReplay(events, 1350, true);
  assert.ok(validReplay(tape));
  assert.equal(tape.clock, 'frames');
  const playback = startReplay(0, level, tape);
  for (const frame of [1350, 1200, 601, 600, 599, 420, 419, 0, 601, 1350]) {
    seekReplayFrame(playback, frame);
    assert.deepEqual(playback.state, checkpoints.get(frame), 'frame ' + frame);
  }
  const rows = Array.from(replayInputRows(tape));
  assert.deepEqual(rows[0], [0, 'Width -']);
  assert.match(rows.find(([frame]) => frame === 420)[1], /Next room/);
});

test('standard replays still use millisecond timestamps', () => {
  let events = recordReplayEvent([], 15, 2);
  events = recordReplayEvent(events, 37, 2);
  const tape = makeReplay(events, 45);
  assert.ok(validReplay(tape));
  assert.equal(tape.clock, undefined);
  const playback = startReplay(0, room, tape);
  advanceReplay(playback, 36);
  assert.equal(playback.state.elapsed, replayStep);
  advanceReplay(playback, 37);
  assert.equal(playback.state.elapsed, 2 * replayStep);
});

test('TAS campaign records are separate and One-attempt PB compares exact frames', () => {
  const levels = [{ recordVersion: 1 }];
  const options = { tas: true, targets: [120], startedAt: 0 };
  const regularKey = runRecordKey('pb', 0, 0, levels);
  assert.notEqual(runRecordKey('pb', 0, 0, levels, options), regularKey);

  const faster = beginRun('pb', 0, 0, 1, options);
  endRunAttempt(faster, 99, true, 1000, 119);
  assert.equal(faster.phase, 'cleared');
  assert.deepEqual(faster.splits, [99]);

  const tied = beginRun('pb', 0, 0, 1, options);
  endRunAttempt(tied, 100, true, 1000, 120);
  assert.equal(tied.phase, 'failed');
  assert.equal(tied.reason, 'Personal best missed');
});
