export const runModes = { lives: 'Lives challenge', time: 'Time Trial', pb: 'One-attempt PB' };
export const startingLives = 5;
export const timerModes = { igt: 'IGT', rta: 'RTA', both: 'RTA + IGT' };

export function beginRun(mode, first, last, levelCount, options = {}) {
  const { clock = 'igt', lifeLimit = mode === 'lives' ? startingLives : mode === 'pb' ? 1 : null,
    deadline = 0, startedAt = Date.now(), targets = [], tas = false } = options;
  if (!Object.hasOwn(runModes, mode) || !Object.hasOwn(timerModes, clock) || !Number.isInteger(first) ||
      !Number.isInteger(last) || first < 0 || last < first || last >= levelCount ||
      (lifeLimit !== null && (!Number.isInteger(lifeLimit) || lifeLimit < 1 || lifeLimit > 99)) ||
      !Number.isSafeInteger(deadline) || deadline < 0) throw new Error('Choose valid run settings.');
  if (mode === 'pb' && (targets.length !== last - first + 1 || targets.some(time => !Number.isSafeInteger(time) || time <= 0))) {
    throw new Error('Set a personal best on every level in this range first.');
  }
  return { mode, first, last, level: first, lives: mode === 'pb' ? 1 : lifeLimit, lifeLimit: mode === 'pb' ? 1 : lifeLimit,
    clock, deadline, startedAt, targets, tas, deaths: 0, total: 0, wallTotal: 0,
    levelTime: 0, wallSplitStart: 0, splits: [], wallSplits: [], phase: 'playing', reason: '' };
}

export function runTimes(run, activeTime, now = Date.now()) {
  const final = run.phase === 'cleared' || run.phase === 'failed';
  return {
    igt: run.total + (run.phase === 'playing' ? activeTime : 0),
    rta: final ? run.wallTotal : Math.max(run.wallSplitStart, Math.floor((now - run.startedAt) / 10)),
  };
}

export function failRun(run, time, reason, now = Date.now()) {
  if (run.phase !== 'playing' && run.phase !== 'between') return;
  run.wallTotal = runTimes(run, time, now).rta;
  if (run.phase === 'playing') {
    run.total += time;
    run.levelTime += time;
  } else run.levelTime = 0;
  run.phase = 'failed';
  run.reason = reason;
}

export function endRunAttempt(run, time, cleared, now = Date.now(), recordTime = time) {
  if (run.phase !== 'playing') return;
  if (cleared && run.mode === 'pb' && recordTime >= run.targets[run.level - run.first]) {
    failRun(run, time, 'Personal best missed', now);
    return;
  }
  if (!cleared) {
    run.deaths++;
    if (run.lives !== null && --run.lives === 0) {
      failRun(run, time, run.mode === 'pb' ? 'One attempt used' : 'Out of lives', now);
      return;
    }
  }
  run.total += time;
  run.levelTime += time;
  if (!cleared) return;
  run.wallTotal = runTimes(run, 0, now).rta;
  run.splits.push(run.levelTime);
  run.wallSplits.push(run.wallTotal - run.wallSplitStart);
  run.wallSplitStart = run.wallTotal;
  run.phase = run.level === run.last ? 'cleared' : 'between';
}

export function nextRunLevel(run) {
  if (run.phase !== 'between') return;
  run.level++;
  run.levelTime = 0;
  run.phase = 'playing';
}

export function runRecordKey(mode, first, last, levels, options = {}) {
  const versions = levels.slice(first, last + 1).map(level => level.recordVersion ?? 1).join('.');
  const { clock = 'igt', lifeLimit = mode === 'lives' ? startingLives : mode === 'pb' ? 1 : null, deadline = 0,
    hitboxes = 'level', tas = false } = options;
  const base = 'sizable-run:' + [mode, first + 1, last + 1, versions].join(':') + (tas ? ':tas' : '');
  const originalRange = hitboxes === 'legacy' && levels.slice(first, last + 1).every(level => (level.hitboxes ?? 'legacy') === 'legacy');
  const standard = mode !== 'pb' && clock === 'igt' && !deadline && (hitboxes === 'level' || originalRange) &&
    lifeLimit === (mode === 'lives' ? startingLives : null);
  return standard ? base : base + ':' + [clock, lifeLimit ?? 'unlimited', deadline, 'global-' + hitboxes].join(':');
}

export function addRunResult(previous, run) {
  const real = run.clock !== 'igt';
  const result = { cleared: run.phase === 'cleared', total: real ? run.wallTotal : run.total, deaths: run.deaths,
    lives: run.lives, splits: [...(real ? run.wallSplits : run.splits)], igt: run.total, rta: run.wallTotal,
    igtSplits: [...run.splits], rtaSplits: [...run.wallSplits] };
  const best = previous?.best ?? null;
  const improved = result.cleared && (!best || result.total < best.total);
  return { latest: result, best: improved ? result : best, improved };
}

export function readRunResult(value, length) {
  const validTime = time => Number.isSafeInteger(time) && time >= 0;
  const valid = result => result && typeof result.cleared === 'boolean' && validTime(result.total) &&
    validTime(result.deaths) && (result.lives === null || validTime(result.lives) && result.lives <= 99) &&
    Array.isArray(result.splits) && result.splits.length <= length && result.splits.every(validTime) &&
    (result.cleared ? result.splits.length === length && result.splits.reduce((sum, split) => sum + split, 0) === result.total
      : result.splits.length <= length && result.splits.reduce((sum, split) => sum + split, 0) <= result.total);
  return {
    best: valid(value?.best) && value.best.cleared ? value.best : null,
    latest: valid(value?.latest) ? value.latest : null,
  };
}
