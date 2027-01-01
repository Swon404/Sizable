import { choose, resetSize, resize, start, tick } from './physics.mjs';

export const replayStep = 1 / 120;
export const replayActions = { widthDown: 6, widthUp: 7, heightDown: 8, heightUp: 9, reset: 10, top: 11, below: 12, nextRoom: 13 };
const version = 5;
const eventLimit = 36000;
const codes = '0123456789abcd';

export function recordReplayEvent(events, milliseconds, action) {
  if (!events) return null;
  const previous = events.at(-1);
  const time = Math.max(previous?.[0] ?? 0, Math.round(milliseconds));
  if (previous?.[0] === time) {
    if (previous[1].length >= 256) return null;
    previous[1] += codes[action];
  } else {
    if (events.length >= eventLimit) return null;
    events.push([time, codes[action]]);
  }
  return events;
}

export function makeReplay(events, duration, frames = false) {
  if (!events?.length) return null;
  return { version, duration: Math.max(events.at(-1)[0], Math.round(duration)), events, ...(frames ? { clock: 'frames' } : {}) };
}

export function validReplay(replay) {
  return Boolean([1, 2, 3, 4, version].includes(replay?.version) && Number.isSafeInteger(replay.duration) &&
    (replay.clock === undefined || replay.clock === 'frames' && replay.duration <= eventLimit) && Array.isArray(replay.events) &&
    replay.events.length > 0 && replay.events.length <= eventLimit && replay.events.every((event, index, events) =>
      Array.isArray(event) && Number.isSafeInteger(event[0]) && event[0] >= 0 && event[0] <= replay.duration &&
      (!index || event[0] > events[index - 1][0]) &&
      typeof event[1] === 'string' && event[1].length <= 256 && /^[0-9a-d]+$/.test(event[1])));
}

export function startReplay(index, level, tape) {
  return { state: start(index, 0, level), tape, cursor: 0 };
}

export function advanceReplay(replay, position, onTick = () => {}) {
  while (replay.cursor < replay.tape.events.length && replay.tape.events[replay.cursor][0] <= position) {
    const [, actions] = replay.tape.events[replay.cursor++];
    for (const char of actions) {
      const code = codes.indexOf(char);
      const { state } = replay;
      if (code < 6) {
        const outcome = tick(state, code % 3 - 1, code >= 3, replayStep, replay.tape.version);
        onTick(state, outcome);
      } else if (code <= replayActions.heightUp) {
        resize(state, code >= replayActions.heightDown ? 'height' : 'width', code % 2 ? 1 : -1);
      } else if (code === replayActions.reset) {
        resetSize(state);
      } else if (code === replayActions.top || code === replayActions.below) {
        choose(state, code === replayActions.top ? 'top' : 'below');
      } else if (code === replayActions.nextRoom && state.section + 1 < (state.level.sections?.length ?? 0)) {
        replay.state = start(state.index, state.section + 1, state.level);
      }
    }
  }
}

const labels = ['Left', 'Idle', 'Right', 'Left + jump', 'Jump', 'Right + jump',
  'Width -', 'Width +', 'Height -', 'Height +', 'Reset size', 'Stay on top', 'Drop below', 'Next room'];

export function replayInputText(actions) {
  return [...actions].map(code => labels[codes.indexOf(code)]).join(', ');
}

export function* replayInputRows(tape) {
  for (const [frame, actions] of tape.events) yield [frame, replayInputText(actions)];
}

const checkpointInterval = 600;

export function seekReplayFrame(replay, frame, onTick) {
  const target = Math.max(0, Math.min(replay.tape.duration, Math.floor(frame)));
  if (!replay.checkpoints) {
    advanceReplay(replay, 0, onTick);
    replay.frame = 0;
    replay.checkpoints = new Map([[0, { cursor: replay.cursor, state: structuredClone(replay.state) }]]);
  }
  if (target < replay.frame) {
    const boundary = Math.floor(target / checkpointInterval) * checkpointInterval;
    const { cursor, state } = replay.checkpoints.get(boundary);
    replay.cursor = cursor;
    replay.state = structuredClone(state);
    replay.frame = boundary;
  }
  for (let boundary = (Math.floor(replay.frame / checkpointInterval) + 1) * checkpointInterval;
    boundary <= target; boundary += checkpointInterval) {
    advanceReplay(replay, boundary, onTick);
    if (!replay.checkpoints.has(boundary)) {
      replay.checkpoints.set(boundary, { cursor: replay.cursor, state: structuredClone(replay.state) });
    }
  }
  advanceReplay(replay, target, onTick);
  replay.frame = target;
}
