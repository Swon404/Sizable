export const runModes = { lives: 'Five Lives', time: 'Time Trial' };
export const startingLives = 5;

export function beginRun(mode, first, last, levelCount) {
  if (!Object.hasOwn(runModes, mode) || !Number.isInteger(first) || !Number.isInteger(last) ||
      first < 0 || last < first || last >= levelCount) throw new Error('Choose a valid level range.');
  return { mode, first, last, level: first, lives: mode === 'lives' ? startingLives : null,
    deaths: 0, total: 0, levelTime: 0, splits: [], phase: 'playing' };
}

export function endRunAttempt(run, time, cleared) {
  if (run.phase !== 'playing') return;
  run.total += time;
  run.levelTime += time;
  if (cleared) {
    run.splits.push(run.levelTime);
    run.phase = run.level === run.last ? 'cleared' : 'between';
  } else {
    run.deaths++;
    if (run.lives !== null && --run.lives === 0) run.phase = 'failed';
  }
}

export function nextRunLevel(run) {
  if (run.phase !== 'between') return;
  run.level++;
  run.levelTime = 0;
  run.phase = 'playing';
}

export function runRecordKey(mode, first, last, levels) {
  const versions = levels.slice(first, last + 1).map(level => level.recordVersion ?? 1).join('.');
  return 'sizable-run:' + [mode, first + 1, last + 1, versions].join(':');
}

export function addRunResult(previous, run) {
  const result = { cleared: run.phase === 'cleared', total: run.total, deaths: run.deaths,
    lives: run.lives, splits: [...run.splits] };
  const best = previous?.best ?? null;
  const improved = result.cleared && (!best || result.total < best.total);
  return { latest: result, best: improved ? result : best, improved };
}

export function readRunResult(value, length) {
  const validTime = time => Number.isSafeInteger(time) && time >= 0;
  const valid = result => result && typeof result.cleared === 'boolean' && validTime(result.total) &&
    validTime(result.deaths) && (result.lives === null || validTime(result.lives) && result.lives <= startingLives) &&
    Array.isArray(result.splits) && result.splits.length <= length && result.splits.every(validTime) &&
    (result.cleared ? result.splits.length === length && result.splits.reduce((sum, split) => sum + split, 0) === result.total
      : result.splits.length < length && result.splits.reduce((sum, split) => sum + split, 0) <= result.total);
  return {
    best: valid(value?.best) && value.best.cleared ? value.best : null,
    latest: valid(value?.latest) ? value.latest : null,
  };
}
