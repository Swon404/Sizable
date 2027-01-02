import { blueBlocks, burnerActive, choose, collisionBoxes, finishKeyNeeded, gravityZones, jumpGateOpen, keyGateOpen, mineBlast, phasePlatformActive, phaseProgress, resetSize, resize, speedGateOpen, shapeGateOpen, start, tick } from './physics.mjs';
import { advanceReplay, makeReplay, recordReplayEvent, replayActions, replayInputRows, replayInputText, replayStep, seekReplayFrame, startReplay, validReplay } from './replays.mjs';
import { cell, roomHeight, roomWidth, rooms } from './rooms.mjs';
import { deathPopDelay, deathPopTime, playCue, selectLevelMusic } from './sound.mjs';
import { hazardOutline, hitboxNames } from './hitboxes.mjs';
import { compileLevel, readPublishedLevels, savedDrafts } from './level-data.mjs';
import { addRunResult, beginRun, endRunAttempt, failRun, nextRunLevel, readRunResult, runModes, runRecordKey, runTimes, startingLives } from './runs.mjs';

const element = selector => document.querySelector(selector);
const playSurface = element('main');
const canvas = element('canvas');
canvas.width = roomWidth;
canvas.height = roomHeight;
const ctx = canvas.getContext('2d');
let roomView = { x: 0, y: 0, scale: 1 };
const level = element('#level');
const levelList = element('#level-list');
const theme = element('#theme');
const settings = element('#settings');
const settingsToggle = element('#settings-toggle');
const replayMenu = element('#replay-menu');
const replayView = element('#replay-view');
const replayClose = element('#replay-close');
const replayClock = element('#replay-clock');
const watchLast = element('#watch-last');
const watchBest = element('#watch-best');
const finishWatchLast = element('#finish-watch-last');
const finishWatchBest = element('#finish-watch-best');
const iphonePreview = element('#iphone-preview');
const header = element('header');
const sizableIcon = element('.sizable-icon');
const gameLayout = element('.game-layout');
const stageSlot = element('.stage-slot');
const hint = element('#hint');
const choices = element('#choices');
const complete = element('#complete');
const timePanel = element('.time-panel');
const runClock = element('#run-time');
const gateCountdown = element('#gate-countdown');
const challengeHud = element('#challenge-hud');
const runMenu = element('#run-menu');
const runSetup = element('#run-setup');
const runMode = element('#run-mode');
const runRange = element('#run-range');
const playlistSource = element('#playlist-source');
const runFirst = element('#run-first');
const runLast = element('#run-last');
const runSplits = element('#run-splits');
const runClockMode = element('#run-clock-mode');
const runLifeLimit = element('#run-life-limit');
const runDeadline = element('#run-deadline');
const runDeadlineSeconds = element('#run-deadline-seconds');
const customLibrary = element('#custom-library');
let fromCustomLibrary = false;
let draftEntries = [];
let publicEntries = [];
let catalogueLoad = null;
let playlist = [];
const playlistKey = 'sizable-run-playlist';
const forgivingHitboxes = element('#forgiving-hitboxes');
const hitboxPreference = 'sizable-play-hitboxes';
let globalHitboxes = 'legacy';
try { if (localStorage.getItem(hitboxPreference) === 'forgiving') globalHitboxes = 'forgiving'; }
catch { /* Keep the original hitboxes when storage is unavailable. */ }
const hitboxOverlay = element('#hitbox-overlay');
const playtestPanel = element('#playtest-tools');
const playtestDock = element('#playtest-dock');
const playtestStepControls = element('#playtest-step-controls');
const playtestPause = element('#playtest-pause');
const playtestStep = element('#playtest-step');
const playtestUndo = element('#playtest-undo');
const playtestSpeed = element('#playtest-speed');
const playtestHitboxes = element('#playtest-hitboxes');
const playtestDirection = element('#playtest-direction');
const playtestJump = element('#playtest-jump');
const playtestReadout = element('#playtest-readout');
const tasView = element('#tas-view');
const tasPause = element('#tas-pause');
const tasBack = element('#tas-back');
const tasForward = element('#tas-forward');
const tasForwardTen = element('#tas-forward-ten');
const tasSeek = element('#tas-seek');
const tasInputs = element('#tas-inputs');
let backgroundStartedAt = null;
const runExit = element('#run-exit');
let challenge = null;
let returnLevel = 0;
const runRecords = new Map();
const runCountdown = element('#run-countdown');
const tasMode = element('#tas-mode');
const tasToolsToggle = element('#tas-tools-toggle');
const bestClock = element('#best-time');
const raceButton = element('#race');
const raceResult = element('#race-result');
const ghostTarget = element('#ghost-target');
const recordMessage = element('#record-message');
const previousBest = element('#previous-best');
const heightPlus = element('[data-resize="height,1"]');
const status = element('#status');
function levelTitle(index) {
  const { name, bonus } = rooms[index];
  return `${bonus ? 'Special Level' : 'Level'} ${index + 1} \u00b7 ${name}`;
}

for (const index of rooms.keys()) {
  const button = document.createElement('button');
  button.textContent = levelTitle(index);
  const badge = document.createElement('small');
  badge.className = 'level-hitbox-badge';
  badge.textContent = hitboxNames[globalHitboxes];
  button.append(badge);
  button.addEventListener('click', () => load(index));
  levelList.append(button);
}
const palettes = {
  neon: { background: '#080c1d', grid: '#182040', tile: '#354166', edge: '#6877a8', shade: '#232e4d', player: '#08e4ef', playerEdge: '#b5fcff', playerInk: '#061329', red: '#ff4165', flag: '#68ffc1', special: '#ffbe52', specialShade: '#7e4c19', glow: 13 },
  light: { background: '#fcf5e9', grid: '#e7dcc9', tile: '#68748c', edge: '#9da9bc', shade: '#505c73', player: '#087f88', playerEdge: '#053a4b', playerInk: '#052b3a', red: '#c83249', flag: '#146a4c', special: '#eeb449', specialShade: '#7d5017', glow: 0 },
};

let state = start(0);
let playtest = null;
let toolsExpanded = false;
let tasDrag = null;
let accumulator = 0;
let tasEnabled = false;
try { tasEnabled = localStorage.getItem('sizable-tas-mode') === 'on'; } catch { /* Use the default for this session. */ }
let palette = palettes.neon;
let jump = false;
let preview = '';
let messageUntil = 0;
let deathPop = null;
let exitTransition = null;
const exitAnimationTime = 780;
const exitResultsDelay = 1400;
let attemptStarted = null;
let settingsOpenedAt = null;
let bestTime = null;
let recording = [];
let replayEvents = [];
let playback = null;
const lastReplays = new Map();
let raceGhost = null;
let ghostCursor = 0;
const sessionRecords = new Map();
const sessionGhosts = new Map();
const ghostSampleInterval = 50;
const ghostSampleLimit = 12000;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const landscapeTouch = matchMedia('(orientation: landscape) and (pointer: coarse)');
const iphoneScreen = { width: 852, height: 393 };
const keys = new Set();
const pointers = new Map();
const resizeHolds = new Map();
const controlHoldDelay = 300;
const controlRepeatInterval = 65;
let frameHold = null;
const stepHistoryLimit = 240;
const sizeKeys = { ArrowLeft: ['width', -1], ArrowRight: ['width', 1], ArrowDown: ['height', -1], ArrowUp: ['height', 1] };


function formatTime(hundredths) {
  const minutes = Math.floor(hundredths / 6000);
  const seconds = String(Math.floor(hundredths / 100) % 60).padStart(2, '0');
  const fraction = String(hundredths % 100).padStart(2, '0');
  return `${minutes}:${seconds}.${fraction}`;
}

const recordCategory = () => playtest?.assisted ? 'tas' : 'regular';
const tasMilliseconds = frames => frames * replayStep * 1000;
const recordDisplay = (time, category) => formatTime(category === 'tas' ? Math.floor(tasMilliseconds(time) / 10) : time);

function recordKey(definition = state.level, category = 'regular') {
  const { name, recordVersion, customKey, recordName = name } = definition;
  const hitboxes = (definition.effectiveHitboxes ?? definition.hitboxes) === 'forgiving' ? ':forgiving' : '';
  const suffix = hitboxes + (category === 'tas' ? ':tas' : '');
  if (customKey) return 'sizable-custom-best:' + customKey + suffix;
  return `sizable-best:${recordName}${recordVersion ? ':v' + recordVersion : ''}${suffix}`;
}

function readBest(definition = state.level, category = 'regular') {
  const key = recordKey(definition, category);
  if (sessionRecords.has(key)) return sessionRecords.get(key);
  try {
    const saved = Number(localStorage.getItem(key));
    if (Number.isSafeInteger(saved) && saved > 0) return saved;
  } catch { /* The game can run without persistent storage. */ }
  return null;
}

function ghostKey(category = recordCategory()) {
  return recordKey(state.level, category) + ':ghost';
}

function readGhost(category = recordCategory()) {
  const key = ghostKey(category);
  if (sessionGhosts.has(key)) return sessionGhosts.get(key);
  let saved = null;
  try {
    const candidate = JSON.parse(localStorage.getItem(key));
    if (candidate && Number.isSafeInteger(candidate.time) && candidate.time > 0 &&
        Array.isArray(candidate.frames) && candidate.frames.length >= 2 && candidate.frames.length <= ghostSampleLimit &&
        candidate.frames.every((frame, index, frames) => Array.isArray(frame) && (frame.length === 5 || frame.length === 6) &&
          frame.every(Number.isFinite) && (frame.length === 5 || Number.isInteger(frame[5]) && frame[5] >= 0) && frame[0] >= 0 && frame[3] > 0 && frame[4] > 0 &&
          (index === 0 ? frame[0] === 0 : frame[0] > frames[index - 1][0]))) saved = candidate;
  } catch { /* A saved time can exist without a ghost recording. */ }
  sessionGhosts.set(key, saved);
  return saved;
}

function captureGhost(now, final = false) {
  if (attemptStarted === null || playtest?.assisted) return;
  recording = sampleGhost(recording, now - attemptStarted, final);
}

function captureTasGhost(final = false) {
  if (playtest && attemptStarted !== null) {
    playtest.ghost = sampleGhost(playtest.ghost, tasMilliseconds(playtest.frames), final);
  }
}

function sampleGhost(samples, time, final) {
  if (!samples) return null;
  const elapsed = Math.max(0, Math.round(time));
  const previous = samples.at(-1);
  if (previous && !final && elapsed - previous[0] < ghostSampleInterval) return samples;
  const { x, y, w, h } = state.player;
  const frame = [elapsed, x, y, w, h].map(Math.round);
  if (state.level.sections) frame.push(state.section);
  if (previous?.[0] === elapsed) samples[samples.length - 1] = frame;
  else if (samples.length < ghostSampleLimit) samples.push(frame);
  else return null;
  return samples;
}

function activeAttemptMilliseconds(now) {
  if (playtest?.assisted) return tasMilliseconds(playtest.frames);
  return attemptStarted === null ? 0 : Math.max(0, (deathPop?.start ?? exitTransition?.start ?? playback?.pausedAt ?? settingsOpenedAt ?? backgroundStartedAt ?? now) - attemptStarted);
}

function captureReplayAction(action, now = performance.now(), countForTas = true) {
  if (attemptStarted === null) return;
  if (!playtest?.assisted) replayEvents = recordReplayEvent(replayEvents, activeAttemptMilliseconds(now), action);
  if (playtest && countForTas) playtest.events = recordReplayEvent(playtest.events, playtest.frames, action);
}

function saveLastReplay(now) {
  const tas = recordCategory() === 'tas';
  const tape = tas ? makeReplay(playtest.events, playtest.frames, true) : makeReplay(replayEvents, activeAttemptMilliseconds(now));
  if (tape) lastReplays.set(ghostKey(), { tape, label: tas ? 'Last TAS attempt' : 'Last attempt replay' });
  else if (attemptStarted !== null) lastReplays.delete(ghostKey());
  return tape;
}

function readBestReplay(category = recordCategory()) {
  const tape = readGhost(category)?.replay;
  return validReplay(tape) ? { tape, label: category === 'tas' ? 'Best TAS replay' : 'Best ghost replay' } : null;
}

function beginAttempt() {
  if (!state.finished && !settings.open && !customLibrary.open && !document.hidden && attemptStarted === null) {
    attemptStarted = performance.now();
    timePanel.setAttribute('data-attempt-started', '');
    captureGhost(attemptStarted);
    captureTasGhost();
  }
}

function elapsedTime(now) {
  return Math.floor(activeAttemptMilliseconds(now) / 10);
}

function updateCountdown(bar, remaining, total) {
  bar.hidden = !(total > 0 && remaining > 0);
  if (bar.hidden) return;
  const fraction = Math.min(1, remaining / total);
  bar.style.setProperty('--remaining', fraction);
  bar.toggleAttribute('data-warning', fraction <= 0.2);
  bar.setAttribute('aria-valuenow', String(Math.ceil(fraction * 100)));
  const seconds = (Math.ceil(remaining / 10) / 10).toFixed(1) + 's';
  if (bar.getAttribute('aria-valuetext') !== seconds) {
    bar.setAttribute('aria-valuetext', seconds);
    bar.title = seconds + ' remaining';
  }
}

function updateGateCountdown() {
  const { room, gateTime, exitOpen, opened } = state;
  updateCountdown(gateCountdown, !state.finished && (room.exitGate ? exitOpen : opened) ? gateTime * 100 : 0,
    (room.timed?.duration ?? room.gateDuration) * 100);
}

function updateRunClock(now) {
  const elapsed = elapsedTime(now);
  const value = formatTime(elapsed);
  if (runClock.textContent !== value) runClock.textContent = value;
  challengeHud.hidden = !challenge;
  if (!challenge) {
    runCountdown.hidden = true;
    return;
  }
  const { igt, rta } = runTimes(challenge, elapsed);
  const lives = challenge.lives === null ? '' : ` · ${challenge.lives} / ${challenge.lifeLimit} lives`;
  const clock = challenge.clock === 'both' ? `RTA ${formatTime(rta)} · IGT ${formatTime(igt)}`
    : `${challenge.clock.toUpperCase()} ${formatTime(challenge.clock === 'igt' ? igt : rta)}`;
  const total = (challenge.tas ? 'TAS · ' : '') + clock + lives;
  if (challengeHud.textContent !== total) challengeHud.textContent = total;
  const remaining = challenge.deadline - (challenge.clock === 'igt' ? igt : rta);
  updateCountdown(runCountdown, remaining, challenge.phase === 'playing' || challenge.phase === 'between' ? challenge.deadline : 0);
}

function showBest() {
  bestClock.textContent = bestTime === null ? '—' : recordDisplay(bestTime, recordCategory());
}

function recordFinish(now) {
  const category = recordCategory();
  const tas = category === 'tas';
  const time = Math.max(1, tas ? playtest.frames : elapsedTime(now));
  const previous = bestTime;
  const improved = previous === null || time < previous;
  if (improved) {
    bestTime = time;
    const key = recordKey(state.level, category);
    sessionRecords.set(key, time);
    try { localStorage.setItem(key, String(time)); } catch { /* Retain the record for this session. */ }
  }
  captureGhost(now, true);
  captureTasGhost(true);
  const samples = tas ? playtest.ghost : recording;
  const tape = saveLastReplay(now);
  const previousGhost = readGhost();
  if (samples?.length >= 2 && (!previousGhost || time < previousGhost.time)) {
    const ghost = { time, frames: samples, ...(tape ? { replay: tape } : {}) };
    sessionGhosts.set(ghostKey(), ghost);
    try { localStorage.setItem(ghostKey(), JSON.stringify(ghost)); } catch { /* Keep a session copy. */ }
  }
  raceButton.hidden = !readGhost();
  raceButton.textContent = tas ? 'Race TAS ghost' : 'Race best ghost';
  finishWatchLast.hidden = Boolean(challenge) || !tape;
  finishWatchBest.hidden = Boolean(challenge) || !readBestReplay();
  raceResult.hidden = !raceGhost;
  if (raceGhost) {
    const difference = time - raceGhost.time;
    raceResult.textContent = difference === 0 ? 'You tied the ghost!' :
      difference < 0 ? `You beat the ghost by ${recordDisplay(-difference, category)}!` : `The ghost finished ${recordDisplay(difference, category)} ahead.`;
  }
  runClock.textContent = recordDisplay(time, category);
  showBest();
  element('#finish-time').textContent = (tas ? 'TAS ' : '') + `Time ${recordDisplay(time, category)} · Best ${recordDisplay(bestTime, category)}` + (tas ? ` · ${time} frames` : '');
  recordMessage.hidden = !improved;
  previousBest.hidden = !improved || previous === null;
  if (!improved) return;
  if (previous === null) {
    recordMessage.textContent = 'First record!';
  } else {
    const difference = previous - time;
    const margin = tas ? difference + (difference === 1 ? ' frame' : ' frames')
      : difference < 6000 ? `${(difference / 100).toFixed(2)}s` : formatTime(difference);
    recordMessage.textContent = `You broke your record by ${margin}!`;
    previousBest.textContent = `Previous best ${recordDisplay(previous, category)}`;
  }
}

function setTheme(value) {
  theme.value = Object.hasOwn(palettes, value) ? value : 'neon';
  palette = palettes[theme.value];
  document.documentElement.dataset.theme = theme.value;
}

function updateLandscape() {
  playSurface.toggleAttribute('data-landscape', landscapeTouch.matches || iphonePreview.checked);
  playSurface.toggleAttribute('data-preview', iphonePreview.checked);
  if (iphonePreview.checked) {
    const scale = Math.min(1, innerWidth / iphoneScreen.width, innerHeight / iphoneScreen.height);
    playSurface.style.setProperty('--iphone-width', `${iphoneScreen.width}px`);
    playSurface.style.setProperty('--iphone-height', `${iphoneScreen.height}px`);
    playSurface.style.setProperty('--iphone-scale', scale);
  }
}

function fitRoomView() {
  const landscape = playSurface.hasAttribute('data-landscape');
  const docked = playtestPanel.matches('[data-docked]:not([hidden])');
  if (docked && !landscape) stageSlot.style.setProperty('--room-aspect', state.width + ' / ' + roomHeight);
  const resolution = Math.min(window.devicePixelRatio || 1, 2);
  const width = landscape || docked ? Math.round(canvas.clientWidth * resolution) : state.width;
  const height = landscape || docked ? Math.round(canvas.clientHeight * resolution) : roomHeight;
  if (!width || !height) return;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const scale = Math.min(width / state.width, height / roomHeight);
  roomView = { x: (width - state.width * scale) / 2, y: (height - roomHeight * scale) / 2, scale };
  if (state.choices && !playback) syncChoices();
}

try { setTheme(localStorage.getItem('sizable-theme')); } catch { setTheme('neon'); }
theme.addEventListener('change', () => {
  setTheme(theme.value);
  try { localStorage.setItem('sizable-theme', theme.value); } catch { /* Storage can be disabled. */ }
});
try { iphonePreview.checked = localStorage.getItem('sizable-landscape-preview') === 'on'; } catch { /* Use the device layout. */ }
iphonePreview.addEventListener('change', () => {
  updateLandscape();
  try { localStorage.setItem('sizable-landscape-preview', iphonePreview.checked ? 'on' : 'off'); } catch { /* Storage may be unavailable. */ }
});
landscapeTouch.addEventListener('change', updateLandscape);
window.addEventListener('resize', updateLandscape);
updateLandscape();
new ResizeObserver(fitRoomView).observe(canvas);

function report(message) {
  status.textContent = message;
  messageUntil = performance.now() + 2400;
}

function clearHeldControls() {
  keys.clear();
  pointers.clear();
  resizeHolds.clear();
  frameHold = null;
  jump = false;
}

function setPicker(open) {
  levelList.hidden = !open;
  level.setAttribute('aria-expanded', String(open));
  clearHeldControls();
  if (open) levelList.children[state.index].focus({ preventScroll: true });
  else if (document.activeElement === level || levelList.contains(document.activeElement)) document.activeElement.blur();
}

function labelHeaderAction(button, label, icon) {
  button.querySelector('.header-label').textContent = label;
  button.querySelector('.header-icon').textContent = icon;
  button.setAttribute('aria-label', label);
  button.title = label;
}

function updateLevelLabel() {
  const { sections, sectionLabel = 'Room', customKey, name } = state.level;
  const chamber = sections?.length > 1 ? ` / ${sectionLabel} ${state.section + 1}/${sections.length}` : '';
  level.textContent = (customKey ? name : levelTitle(state.index)) + chamber;
  level.title = level.textContent + ' · ' + hitboxNames[state.hitboxes] + ' hitboxes';
  tasMode.checked = tasEnabled;
  tasMode.disabled = Boolean(challenge);
  forgivingHitboxes.checked = globalHitboxes === 'forgiving';
  forgivingHitboxes.disabled = Boolean(challenge);
  element('#hitbox-profile').textContent = hitboxNames[state.hitboxes] + ' hitboxes. ' + (challenge
    ? 'This run keeps its starting rules.' : 'Records are saved separately for each setting.');
  level.disabled = Boolean(customKey || challenge);
  element('#open-editor').disabled = Boolean(challenge);
  element('#custom-levels').disabled = Boolean(challenge);
  runMenu.hidden = Boolean(customKey && !challenge);
  replayMenu.hidden = Boolean(challenge);
  labelHeaderAction(runMenu, challenge ? 'End campaign run' : 'Campaign runs', challenge ? '■' : '⚑');
  labelHeaderAction(element('#open-editor'), customKey ? (fromCustomLibrary ? 'Back to levels' : 'Back to editor') : 'Level editor',
    customKey ? '↩' : '✎');
  for (const [index, button] of [...levelList.children].entries()) {
    button.setAttribute('aria-current', String(!customKey && index === state.index));
    button.querySelector('.level-hitbox-badge').textContent = hitboxNames[globalHitboxes];
  }
}

function closeSettings() {
  if (!settings.open) return;
  if (!playback && attemptStarted !== null && settingsOpenedAt !== null) attemptStarted += performance.now() - settingsOpenedAt;
  settingsOpenedAt = null;
  hideRunSetup();
  settings.close();
  settingsToggle.setAttribute('aria-expanded', 'false');
  replayMenu.setAttribute('aria-expanded', 'false');
}

function load(index, ghost = null, definition = rooms[index]) {
  closeSettings();
  closeReplayView(false);
  state = start(index, 0, withHitboxes(definition, challenge?.hitboxes));
  const mode = challenge ? (challenge.tas ? 'tas' : 'regular') : ghost?.category ?? (tasEnabled ? 'tas' : null);
  if (mode === 'tas' || (onPlaytestClear && !challenge)) {
    const { paused = false, speed = 1, overlay = hitboxOverlay.value } = playtest ?? {};
    playtest = { paused, speed, overlay, frames: 0, events: [], ghost: [], stepHistory: [],
      assisted: mode === 'tas' || (mode === null && (paused || speed !== 1)) };
    playtestDirection.value = '0';
  } else {
    playtest = null;
    toolsExpanded = false;
  }
  accumulator = 0;
  attemptStarted = null;
  recording = [];
  replayEvents = [];
  raceGhost = ghost;
  ghostCursor = 0;
  preparePlayView();
}

function preparePlayView() {
  selectLevelMusic(state.index);
  ghostTarget.hidden = !raceGhost;
  if (raceGhost) element('#ghost-time').textContent = recordDisplay(raceGhost.time, raceGhost.category);
  bestTime = readBest(state.level, recordCategory());
  showBest();
  timePanel.toggleAttribute('data-attempt-started', attemptStarted !== null);
  updateRunClock(performance.now());
  updateGateCountdown();
  setPicker(false);
  updateLevelLabel();
  complete.hidden = true;
  complete.removeAttribute('data-campaign-run');
  complete.removeAttribute('data-portal-clear');
  runSplits.hidden = true;
  runExit.hidden = true;
  header.inert = false;
  gameLayout.inert = false;
  deathPop = null;
  exitTransition = null;
  choices.hidden = true;
  preview = '';
  fitRoomView();
  syncChoices();
  clearHeldControls();
  syncPlaytestTools();
  report('');
}

function syncChoices() {
  const wasHidden = choices.hidden;
  choices.hidden = !state.choices;
  if (!state.choices) return;
  resizeHolds.clear();
  for (const button of choices.querySelectorAll('[data-choice]')) {
    const destination = button.dataset.choice;
    const target = state.choices[destination];
    const { player, room } = state;
    const endpoint = destination === 'top' ? room.special.y - cell : room.button.y - cell;
    button.disabled = !target;
    const x = roomView.x + (player.x + player.w) * roomView.scale;
    const y = roomView.y + (target ? target.y + target.h / 2 : endpoint) * roomView.scale;
    button.style.left = `${x / canvas.width * 100}%`;
    button.style.top = `${y / canvas.height * 100}%`;
  }
  if (wasHidden) {
    const first = choices.querySelector('button:not(:disabled)');
    if (first) {
      setPreview(first.dataset.choice);
      first.focus({ preventScroll: true });
    }
  }
}

function setPreview(destination) {
  if (!state.choices?.[destination]) return;
  preview = destination;
  for (const button of choices.querySelectorAll('[data-choice]')) button.dataset.preview = String(button.dataset.choice === destination);
}

function selectDestination(which) {
  if (!choose(state, which)) return;
  captureReplayAction(which === 'top' ? replayActions.top : replayActions.below);
  preview = '';
  syncChoices();
  report('');
  heightPlus.focus();
}

function changeSize(axis, amount) {
  if (state.choices) {
    if (axis === 'height') selectDestination(amount > 0 ? 'top' : 'below');
    return;
  }
  beginAttempt();
  const wasOpen = state.opened;
  captureReplayAction(axis === 'width'
    ? (amount > 0 ? replayActions.widthUp : replayActions.widthDown)
    : (amount > 0 ? replayActions.heightUp : replayActions.heightDown));
  const message = resize(state, axis, amount);
  if (!wasOpen && state.opened) playCue('switch');
  report(!wasOpen && state.opened ? 'Gate opened.' : message);
  syncChoices();
}

function beginResize(id, axis, amount) {
  if (state.finished || settings.open || !levelList.hidden || resizeHolds.has(id)) return;
  if (state.choices) {
    if (axis === 'height') resizeHolds.set(id, { axis, amount, next: Infinity, repeated: false });
    return;
  }
  beginAttempt();
  resizeHolds.set(id, { axis, amount, next: controlTime() + controlHoldDelay, repeated: false });
}

function endResize(id, allowTap = false) {
  const hold = resizeHolds.get(id);
  resizeHolds.delete(id);
  if (allowTap && hold && !hold.repeated) changeSize(hold.axis, hold.amount);
}

function repeatResize(now) {
  for (const hold of resizeHolds.values()) {
    if (now < hold.next) continue;
    hold.repeated = true;
    hold.next = now + controlRepeatInterval;
    changeSize(hold.axis, hold.amount);
  }
}

let editor;
let campaignRun = null;
let onPlaytestClear = null;
function showGame() {
  element('#level-editor').hidden = true;
  playSurface.hidden = false;
  document.documentElement.setAttribute('data-playing', '');
}

async function openEditor(remix = null, slot = null) {
  if (challenge) return;
  closeReplayView(false);
  const fromCampaign = !state.level.customKey;
  try {
    if (!editor) {
      const { createEditor } = await import('./editor.mjs');
      editor ??= createEditor(element('#level-editor'), (definition, onClear) => {
        onPlaytestClear = onClear;
        playtest = null;
        toolsExpanded = false;
        showGame();
        load(campaignRun.state.index, null, definition);
      }, () => {
        resumeCampaign();
        element('#open-editor').focus({ preventScroll: true });
      });
    }
  } catch {
    report('Could not open the editor. Refresh and try again.');
    return;
  }
  if (fromCampaign) rememberCampaign();
  setPicker(false);
  playSurface.hidden = true;
  document.documentElement.removeAttribute('data-playing');
  editor.show(remix, { slot, resume: !fromCampaign && !remix });
}

function rememberCampaign() {
  campaignRun = { state, attemptStarted, recording, replayEvents, raceGhost, ghostCursor,
    playtest, toolsExpanded, tasEnabled, pausedAt: performance.now() };
}

function resumeCampaign() {
  closeReplayView(false);
  onPlaytestClear = null;
  playtest = null;
  fromCustomLibrary = false;
  showGame();
  if (campaignRun) {
    ({ state, attemptStarted, recording, replayEvents, raceGhost, ghostCursor, playtest, toolsExpanded } = campaignRun);
    const tasChanged = campaignRun.tasEnabled !== tasEnabled;
    if (attemptStarted !== null) attemptStarted += performance.now() - campaignRun.pausedAt;
    campaignRun = null;
    if (tasChanged || state.hitboxes !== globalHitboxes) {
      playtest = null;
      toolsExpanded = false;
      load(state.index, null, state.level);
      return;
    }
  }
  preparePlayView();
}

function getDrafts() {
  try { return savedDrafts(localStorage); } catch { return []; }
}

function customDefinition(draft) {
  return { ...compileLevel(draft.level), customKey: draft.id + ':' + draft.revision };
}

function loadPublicLevels() {
  if (!catalogueLoad) {
    catalogueLoad = fetch(new URL('./public-levels.json', import.meta.url)).then(async response => {
      if (!response.ok) throw new Error('Could not load the public catalogue.');
      const entries = readPublishedLevels(await response.json());
      publicEntries = entries.map(entry => ({
        key: 'public:' + entry.id + ':' + entry.revision, index: null,
        label: entry.level.name + ' · r' + entry.revision,
        author: entry.author,
        level: { ...entry.level, source: (entry.level.name + ' by ' + entry.author + ' (r' + entry.revision + ')').slice(0, 150) },
        definition: { ...compileLevel(entry.level), customKey: 'public:' + entry.id + ':' + entry.revision },
      }));
      return publicEntries;
    }).catch(error => {
      catalogueLoad = null;
      throw error;
    });
  }
  return catalogueLoad;
}

function playLibraryLevel(definition) {
  closeCustomLibrary();
  closeReplayView(false);
  if (!state.level.customKey) rememberCampaign();
  onPlaytestClear = null;
  playtest = null;
  fromCustomLibrary = true;
  load(campaignRun.state.index, null, definition);
}

function remixLibraryLevel(level) {
  closeCustomLibrary();
  if (state.level.customKey) resumeCampaign();
  void openEditor(level);
}

function downloadLevel(level) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(level, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = (level.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'sizable-level') + '.sizable.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function showPublicLevels() {
  const status = element('#public-level-status');
  status.textContent = 'Loading public levels…';
  try {
    const levels = await loadPublicLevels();
    status.textContent = levels.length ? '' : 'No public releases yet.';
    element('#public-level-list').replaceChildren(...levels.map(entry => {
      const row = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = entry.label + ' by ' + entry.author;
      row.append(name);
      for (const [label, action] of [
        ['Play', () => playLibraryLevel(entry.definition)], ['Download', () => downloadLevel(entry.level)],
        ['Remix', () => remixLibraryLevel(entry.level)],
      ]) {
        const button = document.createElement('button');
        button.textContent = label;
        button.addEventListener('click', action);
        row.append(button);
      }
      return row;
    }));
  } catch {
    status.textContent = 'The public catalogue could not be loaded. Local levels are still available.';
  }
}

function closeCustomLibrary() {
  if (!customLibrary.open) return;
  if (!playback && attemptStarted !== null && settingsOpenedAt !== null) attemptStarted += performance.now() - settingsOpenedAt;
  settingsOpenedAt = null;
  customLibrary.close();
}

function openCustomLibrary() {
  if (challenge || customLibrary.open) return;
  setPicker(false);
  const status = element('#custom-library-status');
  const list = element('#custom-library-list');
  const drafts = getDrafts();
  status.textContent = drafts.length ? 'Levels saved in this browser.' : 'Create or import a level in the editor to play it here.';
  list.replaceChildren(...drafts.map(draft => {
    const row = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = draft.level.name;
    if (draft.level.source) name.title = 'Remixed from ' + draft.level.source;
    const play = document.createElement('button');
    play.textContent = 'Play';
    play.addEventListener('click', () => {
      try {
        playLibraryLevel(customDefinition(draft));
      } catch (error) { status.textContent = error.message; }
    });
    const remix = document.createElement('button');
    remix.textContent = 'Remix';
    remix.addEventListener('click', () => remixLibraryLevel(draft.level));
    row.append(name, play, remix);
    return row;
  }));
  settingsOpenedAt = performance.now();
  customLibrary.showModal();
  void showPublicLevels();
}

function backFromCustom() {
  if (fromCustomLibrary) {
    resumeCampaign();
    openCustomLibrary();
  } else void openEditor();
}

element('#open-editor').addEventListener('click', () => state.level.customKey ? backFromCustom() : void openEditor());
element('#campaign-dev').addEventListener('click', () => {
  settings.close();
  void openEditor(null, state.index);
});
element('#custom-levels').addEventListener('click', openCustomLibrary);
element('#custom-library-close').addEventListener('click', closeCustomLibrary);
customLibrary.addEventListener('cancel', event => {
  event.preventDefault();
  closeCustomLibrary();
});
const restart = (ghost = null) => load(state.index, ghost, state.level);

function hideRunSetup() {
  runSetup.hidden = true;
  runMenu.setAttribute('aria-expanded', 'false');
}

function refreshDraftEntries() {
  draftEntries = getDrafts().flatMap(draft => {
    try {
      return [{ key: 'custom:' + draft.id, index: null, definition: customDefinition(draft), label: draft.level.name }];
    } catch { return []; }
  });
}

function playlistEntry(key) {
  if (key.startsWith('public:')) return publicEntries.find(entry => entry.key === key);
  if (key.startsWith('custom:')) return draftEntries.find(entry => entry.key === key);
  const index = Number(key.slice('level:'.length));
  if (!key.startsWith('level:') || !rooms[index]) return;
  return { key, index, definition: rooms[index], label: levelTitle(index) };
}

try {
  const saved = JSON.parse(localStorage.getItem(playlistKey));
  if (Array.isArray(saved)) playlist = saved.filter(key => typeof key === 'string').slice(0, 100);
} catch { /* Start with an empty playlist. */ }

function renderPlaylist() {
  const source = playlistSource;
  const previous = source.value;
  source.replaceChildren(...rooms.map((_, index) => new Option(levelTitle(index), 'level:' + index)),
    ...draftEntries.map(entry => new Option('Custom · ' + entry.label, entry.key)),
    ...publicEntries.map(entry => new Option('Public · ' + entry.label, entry.key)));
  if ([...source.options].some(option => option.value === previous)) source.value = previous;
  element('#playlist-order').replaceChildren(...playlist.map((key, index) => {
    const item = document.createElement('li');
    const label = document.createElement('span');
    label.textContent = playlistEntry(key)?.label ?? 'Unavailable level';
    item.append(label);
    for (const [text, title, other] of [['↑', 'Move earlier', index - 1], ['↓', 'Move later', index + 1], ['×', 'Remove', null]]) {
      const button = document.createElement('button');
      button.textContent = text;
      button.type = 'button';
      button.setAttribute('aria-label', title + ' ' + label.textContent);
      button.disabled = other !== null && (other < 0 || other >= playlist.length);
      button.addEventListener('click', () => {
        if (other === null) playlist.splice(index, 1);
        else [playlist[index], playlist[other]] = [playlist[other], playlist[index]];
        savePlaylist();
      });
      item.append(button);
    }
    return item;
  }));
  element('#playlist-add').disabled = playlist.length === 100;
}

function savePlaylist() {
  try { localStorage.setItem(playlistKey, JSON.stringify(playlist)); } catch { /* Keep the list for this session. */ }
  renderPlaylist();
  updateRunSetup();
}

element('#playlist-add').addEventListener('click', () => {
  if (playlist.length < 100 && playlistEntry(playlistSource.value)) playlist.push(playlistSource.value);
  savePlaylist();
});

function runSelection() {
  const customOrder = runRange.value === 'playlist';
  const entries = customOrder ? (playlist.length ? playlist : [playlistSource.value]).map(playlistEntry) : null;
  const [first, last] = entries ? [0, entries.length - 1]
    : runRange.value === 'custom' ? [runFirst.value, runLast.value] : runRange.value.split(':');
  const mode = runMode.value;
  const input = runLifeLimit.value === '' ? (mode === 'lives' ? startingLives : 0) : runLifeLimit.valueAsNumber;
  return { mode, first: Number(first), last: Number(last), clock: runClockMode.value, entries,
    lifeLimit: mode === 'pb' ? 1 : input === 0 ? null : input,
    deadline: (runDeadline.valueAsNumber || 0) * 6000 + Math.round((runDeadlineSeconds.valueAsNumber || 0) * 100),
    hitboxes: globalHitboxes, tas: tasEnabled };
}

function lookupRun({ mode, first, last, entries, ...options }) {
  const config = entries ? entries.map(entry => entry.definition) : rooms;
  const identity = entries ? ':' + JSON.stringify(entries.map(entry => entry.definition.customKey ?? entry.key)) : '';
  const key = runRecordKey(mode, first, last, config, options) + identity;
  let stored;
  try { stored = JSON.parse(localStorage.getItem(key)); } catch { /* Keep records in memory if storage is unavailable. */ }
  return { key, ...readRunResult(runRecords.get(key) ?? stored, last - first + 1) };
}

function updateRunSetup() {
  const selection = runSelection();
  const { mode, first, last, clock, hitboxes, entries, tas } = selection;
  element('#run-playlist').hidden = entries === null;
  element('#run-custom-range').hidden = runRange.value !== 'custom';
  runLifeLimit.disabled = mode === 'pb';
  const clockRule = clock === 'igt' ? 'IGT counts play and retries. Pauses are excluded.'
    : clock === 'rta' ? 'RTA counts everything from Start, including pauses.'
      : 'Both clocks are shown. RTA ranks the result and sets any deadline.';
  const rules = mode === 'pb' ? 'Beat each saved level time on the first attempt. ' : '';
  const timeRule = selection.deadline ? '' : ' Time limit off.';
  element('#run-rules').textContent = (tas ? 'TAS Mode. ' : '') + rules + clockRule + ' ' + hitboxNames[hitboxes] + ' hitboxes.' + timeRule;
  const invalid = (!runLifeLimit.disabled && !runLifeLimit.checkValidity()) ||
    !runDeadline.checkValidity() || !runDeadlineSeconds.checkValidity() || selection.deadline > 1440 * 6000;
  const start = element('#run-start');
  start.textContent = entries && !playlist.length ? 'Start selected level' : 'Start run';
  start.disabled = first > last || invalid;
  const bestSplits = element('#run-best-splits');
  bestSplits.hidden = true;
  bestSplits.open = false;
  if (first > last || entries?.some(entry => !entry)) {
    element('#run-start').disabled = true;
    element('#run-record').textContent = !entries ? 'Choose an end level at or after the start.'
      : !playlist.length ? 'Choose a playable level to start.'
        : 'Remove unavailable levels from the playlist to start.';
    element('#run-latest').textContent = '';
    return;
  }
  if (invalid) {
    element('#run-record').textContent = 'Check the lives and time-limit fields.';
    element('#run-latest').textContent = '';
    return;
  }
  const missing = mode === 'pb' && (entries?.map(entry => entry.definition) ?? rooms.slice(first, last + 1)).some(room => readBest(withHitboxes(room, hitboxes), tas ? 'tas' : 'regular') === null);
  if (missing) {
    element('#run-start').disabled = true;
    element('#run-record').textContent = tas ? 'Set a TAS best on each selected level first.' : 'Set a personal best on each selected level first.';
    element('#run-latest').textContent = '';
    return;
  }
  const { best, latest } = lookupRun(selection);
  element('#run-record').textContent = best ? 'Best total ' + formatTime(best.total) : 'No completed run yet.';
  element('#run-latest').textContent = latest
    ? `Last run ${formatTime(latest.total)} · ${latest.splits.length}/${last - first + 1} cleared` : '';
  if (best) {
    bestSplits.hidden = false;
    renderRunSplits(bestSplits, best.splits, first, undefined, entries, clock === 'both' ? best.igtSplits : null);
  }
}

const rangeOption = (label, first, last) => runRange.add(new Option(label, first + ':' + last));
rangeOption('All levels', 0, rooms.length - 1);
if (rooms.length > 20) rangeOption('Levels 1–20', 0, 19);
for (let first = 0; first < rooms.length; first += 10) {
  const last = Math.min(rooms.length - 1, first + 9);
  if (last + 1 !== rooms.length || first !== 0) rangeOption(`Levels ${first + 1}–${last + 1}`, first, last);
}
runRange.add(new Option('Custom range', 'custom'));
runRange.add(new Option('Build a playlist', 'playlist'));
for (const index of rooms.keys()) {
  runFirst.add(new Option(String(index + 1), index));
  runLast.add(new Option(String(index + 1), index));
}
runLast.value = rooms.length - 1;
for (const field of [runMode, runRange, runFirst, runLast, runClockMode, runLifeLimit, runDeadline, runDeadlineSeconds, playlistSource]) field.addEventListener('change', updateRunSetup);

function withHitboxes(room, choice = globalHitboxes) {
  return { ...room, effectiveHitboxes: choice };
}

function startRun({ mode, first, last, entries = null, ...options }) {
  const definitions = entries?.map(entry => entry.definition) ?? rooms.slice(first, last + 1);
  const targets = mode === 'pb' ? definitions.map(room => readBest(withHitboxes(room, options.hitboxes), options.tas ? 'tas' : 'regular')) : [];
  const run = beginRun(mode, first, last, entries?.length ?? rooms.length, { ...options, startedAt: Date.now(), targets });
  if (!challenge) returnLevel = state.index;
  challenge = { ...run, entries, hitboxes: options.hitboxes ?? globalHitboxes };
  playtest = null;
  toolsExpanded = false;
  loadRunLevel();
  report(runModes[mode] + (entries ? ' · Custom playlist' : ' · Levels ' + (first + 1) + '–' + (last + 1)));
}

function loadRunLevel() {
  const entry = challenge.entries?.[challenge.level];
  const index = entry ? entry.index ?? returnLevel : challenge.level;
  load(index, null, entry?.definition ?? rooms[index]);
}

function exitRun() {
  challenge = null;
  playtest = null;
  toolsExpanded = false;
  load(returnLevel);
}

runMenu.addEventListener('click', () => {
  if (challenge) {
    if (window.confirm('End this campaign run?')) exitRun();
    return;
  }
  openSettings(true);
  refreshDraftEntries();
  renderPlaylist();
  updateRunSetup();
  runMode.focus({ preventScroll: true });
  void loadPublicLevels().then(() => {
    if (!runSetup.hidden) { renderPlaylist(); updateRunSetup(); }
  }).catch(() => {});
});
element('#run-start').addEventListener('click', () => {
  updateRunSetup();
  if (!element('#run-start').disabled) startRun(runSelection());
});
runExit.addEventListener('click', exitRun);

function renderRunSplits(details, splits, first, unfinished, entries = null, igtSplits = null) {
  const label = index => entries?.[index]?.label ?? `Level ${first + index + 1}`;
  const times = splits.map((time, index) => igtSplits?.[index] !== undefined
    ? `${label(index)} · RTA ${formatTime(time)} · IGT ${formatTime(igtSplits[index])}`
    : `${label(index)} · ${formatTime(time)}`);
  if (unfinished !== undefined) times.push(`${label(splits.length)} unfinished · ${formatTime(unfinished)}`);
  details.querySelector('ol').replaceChildren(...times.map(time => {
    const li = document.createElement('li');
    li.textContent = time;
    return li;
  }));
}

function showRunFinish() {
  const { phase, first, last, clock, mode, lives, deaths, reason, entries } = challenge;
  const real = clock !== 'igt';
  const splits = real ? challenge.wallSplits : challenge.splits;
  const total = real ? challenge.wallTotal : challenge.total;
  const levelTime = real && phase === 'failed' ? total - challenge.wallSplitStart : splits.at(-1) ?? challenge.levelTime;
  const final = phase !== 'between';
  const success = phase === 'cleared';
  recordMessage.hidden = true;
  previousBest.hidden = true;
  raceButton.hidden = true;
  raceResult.hidden = true;
  element('#retry').hidden = true;
  finishWatchLast.hidden = true;
  finishWatchBest.hidden = true;
  runExit.hidden = !final;
  element('#finish-level').textContent = `${challenge.tas ? 'TAS · ' : ''}${runModes[mode]} · ${entries ? 'Custom playlist' : 'Levels ' + (first + 1) + '–' + (last + 1)}`;
  element('#result').textContent = success ? 'Run cleared!' : final ? reason : 'Level cleared!';
  const lossLabel = mode === 'lives' ? 'Lives lost ' : 'Retries ';
  element('#finish-time').textContent = final
    ? `Total ${formatTime(total)} · ${splits.length}/${last - first + 1} cleared · ${lossLabel}${deaths}`
    : `${entries?.[challenge.level]?.label ?? 'Level ' + (challenge.level + 1)} ${formatTime(levelTime)} · Total ${formatTime(total)}`;
  element('#next').textContent = final ? 'Run again' : 'Next level';
  runSplits.hidden = !final;
  runSplits.open = false;
  if (final) {
    renderRunSplits(runSplits, splits, first, success ? undefined : levelTime, entries, clock === 'both' ? challenge.splits : null);
    if (clock === 'both') element('#finish-time').textContent += ' · IGT ' + formatTime(challenge.total);
    const previous = lookupRun(challenge);
    const { latest, best, improved } = addRunResult(previous, challenge);
    const results = { latest, best };
    runRecords.set(previous.key, results);
    try { localStorage.setItem(previous.key, JSON.stringify(results)); } catch { /* Keep the run for this session. */ }
    if (improved || best) {
      recordMessage.hidden = false;
      recordMessage.textContent = improved ? 'New best for this range!' : 'Best total ' + formatTime(best.total);
    }
    if (success && lives !== null) element('#finish-time').textContent += ` · ${lives} lives left`;
  }
  updateRunClock(performance.now());
  complete.setAttribute('data-campaign-run', '');
  showFinishPanel();
}

function showFinishPanel() {
  complete.hidden = false;
  header.inert = true;
  gameLayout.inert = true;
  syncPlaytestTools();
  element('#next').focus({ preventScroll: true });
}

function retryAttempt(now, wallTime = Date.now()) {
  closeReplayView(false);
  if (!state.finished) saveLastReplay(now);
  if (challenge && attemptStarted !== null) {
    endRunAttempt(challenge, elapsedTime(now), false, wallTime);
    if (challenge.phase === 'failed') {
      closeSettings();
      state.finished = true;
      clearHeldControls();
      showRunFinish();
      return;
    }
  }
  restart(raceGhost);
}

load(0);
level.addEventListener('click', () => setPicker(levelList.hidden));
element('.level-picker').addEventListener('focusout', event => {
  if (!levelList.hidden && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setPicker(false);
});
for (const type of ['contextmenu', 'selectstart', 'dragstart', 'dblclick']) {
  playSurface.addEventListener(type, event => {
    if (!(event.target instanceof HTMLSelectElement) && event.target !== playtestSpeed) event.preventDefault();
  });
}
let lastTap = null;
let touchOrigin = null;
const gameGesture = event => !playSurface.hidden && !event.target.closest?.('input, select, textarea');

for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(type, event => {
    if (gameGesture(event) && event.cancelable) event.preventDefault();
  }, { capture: true, passive: false });
}

document.addEventListener('touchstart', event => {
  if (!gameGesture(event) || event.touches.length !== 1) {
    touchOrigin = lastTap = null;
    return;
  }
  touchOrigin = event.touches[0];
}, { capture: true, passive: true });

document.addEventListener('touchmove', event => {
  if (event.touches.length > 1 && gameGesture(event) && event.cancelable) event.preventDefault();
}, { capture: true, passive: false });

document.addEventListener('touchcancel', () => { touchOrigin = lastTap = null; }, { capture: true, passive: true });
document.addEventListener('touchend', event => {
  const origin = touchOrigin;
  touchOrigin = null;
  if (!origin || !gameGesture(event) || event.touches.length || event.changedTouches.length !== 1) {
    lastTap = null;
    return;
  }
  const { clientX: x, clientY: y, identifier } = event.changedTouches[0];
  if (identifier !== origin.identifier || Math.hypot(x - origin.clientX, y - origin.clientY) > 24) {
    lastTap = null;
    return;
  }
  const time = event.timeStamp;
  const repeated = lastTap && time - lastTap.time < 450 && Math.hypot(x - lastTap.x, y - lastTap.y) < 72;
  lastTap = { time, x, y };
  if (!repeated || !event.cancelable) return;
  event.preventDefault();
  // Movement and resizing are driven by pointer events. Menu buttons still need a click.
  const button = event.target.closest?.('button');
  if (button && !button.matches('[data-hold], [data-resize], #jump, #playtest-step, #playtest-undo, #tas-back, #tas-forward, #tas-forward-ten')) button.click();
}, { capture: true, passive: false });
document.addEventListener('pointerdown', event => {
  if (!levelList.hidden && !event.target.closest('.level-picker')) setPicker(false);
});
function openSettings(showRuns = false, showReplays = false) {
  setPicker(false);
  element('#settings-options').hidden = showRuns || showReplays;
  element('#settings-title').textContent = showRuns ? 'Campaign runs' : showReplays ? 'Replays' : 'Settings';
  runSetup.hidden = !showRuns;
  element('#replay-options').hidden = !showReplays;
  element('#restart').hidden = showRuns || showReplays;
  settingsOpenedAt = performance.now();
  const note = element('#creator-note');
  const text = state.room.instruction?.trim() || '';
  note.open = false;
  note.hidden = !text;
  note.querySelector('p').textContent = text;
  settings.showModal();
  if (!showRuns && !showReplays) drawHitboxSample();
  (showRuns ? runMenu : showReplays ? replayMenu : settingsToggle).setAttribute('aria-expanded', 'true');
}
settingsToggle.addEventListener('click', () => openSettings());
replayMenu.addEventListener('click', () => {
  if (challenge) return;
  watchLast.disabled = !lastReplays.has(ghostKey('regular'));
  watchBest.disabled = !readBestReplay('regular');
  const regularBest = readBest(state.level, 'regular');
  const tasBest = readBest(state.level, 'tas');
  const regularSummary = element('#regular-best-summary');
  const showCategories = Boolean(playtest || tasBest !== null || lastReplays.has(ghostKey('tas')));
  regularSummary.hidden = !showCategories;
  regularSummary.textContent = 'Regular best ' + (regularBest === null ? '—' : recordDisplay(regularBest, 'regular'));
  element('#tas-records').hidden = !showCategories;
  element('#tas-best-summary').textContent = 'TAS best ' + (tasBest === null ? '—' : recordDisplay(tasBest, 'tas') + ' · ' + tasBest + ' frames');
  element('#watch-tas-last').disabled = !lastReplays.has(ghostKey('tas'));
  element('#watch-tas-best').disabled = !readBestReplay('tas');
  element('#race-tas').disabled = !readGhost('tas');
  element('#race-regular').hidden = !showCategories;
  element('#race-regular').disabled = tasEnabled || !readGhost('regular');
  const notice = element('#replay-availability');
  notice.hidden = !watchLast.disabled && !watchBest.disabled;
  notice.textContent = readGhost('regular') && watchBest.disabled
    ? 'This older ghost is available for racing. Set a new record to replay its moves.'
    : watchLast.disabled ? 'Finish or reset an attempt to replay it.' : 'Set a record to replay your best ghost.';
  openSettings(false, true);
});

function openReplayView(replay, opener) {
  if (!replay || challenge) return;
  closeSettings();
  closeReplayView(false);
  setPicker(false);
  const now = performance.now();
  playback = {
    ...startReplay(state.index, state.level, replay.tape),
    label: replay.label, since: now, pausedAt: now, hiddenAt: null, opener,
    completeHidden: complete.hidden, headerInert: header.inert, gameInert: gameLayout.inert, reviewFrame: null,
  };
  complete.hidden = true;
  choices.hidden = true;
  header.inert = false;
  gameLayout.inert = true;
  playSurface.setAttribute('data-replay', '');
  replayView.hidden = false;
  tasView.hidden = playback.tape.clock !== 'frames';
  tasSeek.max = playback.tape.duration;
  tasSeek.value = 0;
  tasPause.textContent = 'Pause';
  tasInputs.value = '';
  syncPlaytestTools();
  replayClose.focus({ preventScroll: true });
}

function closeReplayView(restoreFocus = true) {
  if (!playback) return;
  const { pausedAt, opener, completeHidden, headerInert, gameInert } = playback;
  playback = null;
  frameHold = null;
  const now = performance.now();
  if (attemptStarted !== null && !state.finished) attemptStarted += now - pausedAt;
  if (settingsOpenedAt !== null) settingsOpenedAt = now;
  playSurface.removeAttribute('data-replay');
  replayView.hidden = true;
  complete.hidden = completeHidden;
  syncPlaytestTools();
  header.inert = headerInert;
  gameLayout.inert = gameInert;
  fitRoomView();
  syncChoices();
  if (restoreFocus) (completeHidden ? replayMenu : complete.contains(opener) ? opener : element('#next')).focus({ preventScroll: true });
}

function replayCue(replayState, outcome) {
  if (replayState.mineCues.length) for (const cue of new Set(replayState.mineCues)) playCue(cue);
  if (outcome === 'hazard' || outcome === 'fall' || outcome === 'finishDestroyed') playCue('death');
}

function tasPosition(now = performance.now()) {
  const elapsed = Math.max(0, (playback.hiddenAt ?? now) - playback.since);
  return playback.reviewFrame ?? Math.min(playback.tape.duration, Math.floor(elapsed / (replayStep * 1000) + 1e-7));
}

function reviewTasFrame(frame) {
  playback.reviewFrame = Math.max(0, Math.min(playback.tape.duration, frame));
}

function toggleTasReplay() {
  frameHold = null;
  if (playback.reviewFrame === null) reviewTasFrame(tasPosition());
  else {
    const startAt = playback.reviewFrame === playback.tape.duration ? 0 : playback.reviewFrame;
    playback.since = performance.now() - tasMilliseconds(startAt);
    playback.reviewFrame = null;
  }
}

function drawReplayView(now) {
  let elapsed;
  if (playback.tape.clock === 'frames') {
    const frame = tasPosition(now);
    seekReplayFrame(playback, frame, playback.reviewFrame === null ? replayCue : undefined);
    if (frame === playback.tape.duration) reviewTasFrame(frame);
    tasSeek.value = frame;
    tasPause.textContent = playback.reviewFrame === null ? 'Pause' : frame === playback.tape.duration ? 'Replay' : 'Resume';
    tasBack.disabled = frame === 0;
    tasForward.disabled = frame === playback.tape.duration;
    tasForwardTen.disabled = tasForward.disabled;
    const entry = playback.tape.events[playback.cursor - 1];
    tasInputs.value = 'Frame ' + frame + ' / ' + playback.tape.duration + ' · ' +
      (entry?.[0] === frame ? replayInputText(entry[1]) : 'No input');
    elapsed = tasMilliseconds(frame);
  } else {
    elapsed = Math.min(playback.tape.duration, Math.max(0, (playback.hiddenAt ?? now) - playback.since));
    advanceReplay(playback, elapsed, replayCue);
  }
  const text = playback.label + ' · ' + formatTime(Math.floor(elapsed / 10));
  if (replayClock.textContent !== text) replayClock.textContent = text;
  const live = { state, raceGhost, exitTransition, deathPop };
  state = playback.state;
  raceGhost = null;
  exitTransition = null;
  deathPop = null;
  try {
    fitRoomView();
    updateGateCountdown();
    draw(now);
  } finally {
    ({ state, raceGhost, exitTransition, deathPop } = live);
  }
}

for (const [button, category] of [[watchLast, 'regular'], [element('#watch-tas-last'), 'tas'], [finishWatchLast]]) {
  button.addEventListener('click', () => openReplayView(lastReplays.get(ghostKey(category)), button));
}
for (const [button, category] of [[watchBest, 'regular'], [element('#watch-tas-best'), 'tas'], [finishWatchBest]]) {
  button.addEventListener('click', () => openReplayView(readBestReplay(category), button));
}
replayClose.addEventListener('click', () => closeReplayView());
tasPause.addEventListener('click', toggleTasReplay);
tasSeek.addEventListener('input', () => {
  frameHold = null;
  reviewTasFrame(tasSeek.valueAsNumber);
});

function stepTasReplay(amount) {
  if (playback?.tape.clock !== 'frames' || settings.open || customLibrary.open || document.hidden || !levelList.hidden) return false;
  const previous = tasPosition();
  reviewTasFrame(previous + amount);
  return playback.reviewFrame !== previous;
}
element('#tas-download').addEventListener('click', () => {
  const log = ['Frame\tInputs', ...Array.from(replayInputRows(playback.tape), row => row.join('\t'))];
  const url = URL.createObjectURL(new Blob([log.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sizable-tas-inputs.tsv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
try {
  const overlay = localStorage.getItem('sizable-hitbox-overlay');
  if (['off', 'active', 'compare'].includes(overlay)) {
    hitboxOverlay.value = overlay;
    if (playtest) playtest.overlay = overlay;
  }
} catch { /* Use the defaults when storage is unavailable. */ }
tasMode.addEventListener('change', () => {
  const inProgress = (attemptStarted !== null && !state.finished) ||
    (campaignRun && campaignRun.attemptStarted !== null && !campaignRun.state.finished);
  if (challenge || (inProgress && !window.confirm('Changing TAS Mode starts a fresh attempt. Continue?'))) {
    tasMode.checked = tasEnabled;
    return;
  }
  if (attemptStarted !== null && !state.finished) saveLastReplay(performance.now());
  tasEnabled = tasMode.checked;
  try { localStorage.setItem('sizable-tas-mode', tasEnabled ? 'on' : 'off'); } catch { /* Keep the setting for this session. */ }
  playtest = null;
  toolsExpanded = false;
  load(state.index, null, state.level);
  report(tasEnabled ? 'TAS Mode enabled.' : 'TAS Mode disabled.');
});
forgivingHitboxes.addEventListener('change', () => {
  if (challenge) return;
  globalHitboxes = forgivingHitboxes.checked ? 'forgiving' : 'legacy';
  try { localStorage.setItem(hitboxPreference, globalHitboxes); } catch { /* Keep the setting for this session. */ }
  load(state.index, null, state.level);
  report(hitboxNames[globalHitboxes] + ' hitboxes applied. Level restarted.');
});
hitboxOverlay.addEventListener('change', () => {
  try { localStorage.setItem('sizable-hitbox-overlay', hitboxOverlay.value); } catch { /* Keep the view for this session. */ }
  if (playtest) playtest.overlay = hitboxOverlay.value;
  syncPlaytestTools();
  drawHitboxSample();
});
element('#resume').addEventListener('click', closeSettings);
settings.addEventListener('cancel', event => {
  event.preventDefault();
  closeSettings();
});
settings.addEventListener('click', event => {
  if (event.target === settings) closeSettings();
});
for (const button of [element('#restart'), element('#restart-level')]) {
  button.addEventListener('click', () => retryAttempt(performance.now()));
}
element('#retry').addEventListener('click', () => restart());
function raceRecord(category) {
  const ghost = readGhost(category);
  if (!ghost || (tasEnabled && category === 'regular')) return;
  if (playtest && category === 'regular') {
    playtest.paused = false;
    playtest.speed = 1;
  }
  restart({ ...ghost, category });
}

raceButton.addEventListener('click', () => raceRecord(recordCategory()));
element('#race-regular').addEventListener('click', () => raceRecord('regular'));
element('#race-tas').addEventListener('click', () => raceRecord('tas'));
element('#next').addEventListener('click', () => {
  if (challenge) {
    if (challenge.phase === 'between') {
      nextRunLevel(challenge);
      loadRunLevel();
    } else startRun(challenge);
  } else if (state.level.customKey) backFromCustom();
  else load((state.index + 1) % rooms.length);
});
function requestJump() {
  if (playback || settings.open || customLibrary.open || state.finished || state.choices || !levelList.hidden) return false;
  beginAttempt();
  jump = true;
  return true;
}

element('#jump').addEventListener('pointerdown', event => { event.preventDefault(); requestJump(); });
element('#jump').addEventListener('click', event => { if (event.detail === 0) requestJump(); });
gameLayout.addEventListener('pointerdown', event => {
  if (event.button !== 0 || !playSurface.hasAttribute('data-landscape') ||
      (!iphonePreview.checked && event.pointerType !== 'touch') ||
      event.target.closest('#playtest-tools, button, input, select, a, [role="button"]')) return;
  event.preventDefault();
  requestJump();
});
function resetPlayerSize() {
  beginAttempt();
  captureReplayAction(replayActions.reset);
  report(resetSize(state));
  syncChoices();
}
element('#reset-size').addEventListener('click', resetPlayerSize);

for (const button of document.querySelectorAll('[data-resize]')) {
  const [axis, amount] = button.dataset.resize.split(',');
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    beginResize(`pointer:${event.pointerId}`, axis, Number(amount));
  });
  button.addEventListener('pointerup', event => endResize(`pointer:${event.pointerId}`, true));
  for (const type of ['pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, event => endResize(`pointer:${event.pointerId}`));
  }
  button.addEventListener('click', event => {
    if (event.detail === 0) changeSize(axis, Number(amount));
  });
}
for (const button of document.querySelectorAll('[data-choice]')) {
  const name = button.dataset.choice;
  button.addEventListener('click', () => selectDestination(name));
  button.addEventListener('focus', () => setPreview(name));
  button.addEventListener('pointerenter', () => setPreview(name));
}
for (const button of document.querySelectorAll('[data-hold]')) {
  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    beginAttempt();
    pointers.set(event.pointerId, button.dataset.hold);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, event => pointers.delete(event.pointerId));
  }
}

window.addEventListener('keydown', event => {
  if (playSurface.hidden || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLSelectElement || event.target === playtestSpeed) return;
  const { code } = event;
  if (settings.open || customLibrary.open) return;
  if (!levelList.hidden) {
    if (['ArrowUp', 'ArrowDown', 'Escape'].includes(code)) {
      event.preventDefault();
      if (code === 'Escape') setPicker(false);
      else {
        const items = [...levelList.children];
        const selection = items.indexOf(document.activeElement);
        const target = selection + (code === 'ArrowUp' ? -1 : 1);
        items[(target + items.length) % items.length].focus();
      }
    }
    return;
  }
  if (playback) {
    if (code === 'Escape') closeReplayView();
    else if (playback.tape.clock === 'frames' && ['KeyP', 'Comma', 'Period'].includes(code)) {
      event.preventDefault();
      if (code === 'KeyP' && !event.repeat) toggleTasReplay();
      else if (code !== 'KeyP') {
        frameHold = null;
        stepTasReplay(code === 'Comma' ? -1 : 1);
      }
    }
    return;
  }
  if (code === 'Space' && playtest && event.target.closest('#playtest-tools button, #tas-tools-toggle')) return;
  if (code === 'Space' && !(event.target instanceof HTMLInputElement)) {
    event.preventDefault();
    if (!event.repeat && requestJump()) keys.add(code);
    return;
  }
  if (event.target.closest('#playtest-tools select') && code.startsWith('Arrow')) return;
  if (playtest && ['KeyP', 'Period', 'Comma'].includes(code) && !event.target.closest('input, textarea')) {
    event.preventDefault();
    if (event.repeat) return;
    frameHold = null;
    if (code === 'KeyP') togglePlaytestPause();
    else if (code === 'Comma') undoPlaytestStep();
    else advancePlaytestFrame();
    return;
  }
  if (state.finished) return;
  if (state.choices) {
    if (['ArrowUp', 'ArrowDown'].includes(code)) event.preventDefault();
    if (code === 'ArrowUp') selectDestination('top');
    if (code === 'ArrowDown') selectDestination('below');
    return;
  }
  if (sizeKeys[code] || code === 'KeyA' || code === 'KeyD') event.preventDefault();
  if (['KeyA', 'KeyD', 'KeyR'].includes(code) && !event.repeat) beginAttempt();
  keys.add(code);
  if (event.repeat) return;
  if (sizeKeys[code]) beginResize(code, ...sizeKeys[code]);
  if (code === 'KeyR') resetPlayerSize();
});
window.addEventListener('keyup', event => {
  if (playSurface.hidden || playback || !levelList.hidden || settings.open || customLibrary.open) return;
  if (event.code === 'Space' && event.target instanceof HTMLButtonElement && event.target !== tasToolsToggle && !playtestPanel.contains(event.target)) event.preventDefault();
  keys.delete(event.code);
  endResize(event.code, true);
});
window.addEventListener('blur', clearHeldControls);
document.addEventListener('visibilitychange', () => {
  if (playback) {
    if (document.hidden) playback.hiddenAt = performance.now();
    else if (playback.hiddenAt !== null) {
      playback.since += performance.now() - playback.hiddenAt;
      playback.hiddenAt = null;
    }
    return;
  }
  if (document.hidden) {
    backgroundStartedAt = deathPop || exitTransition || settings.open || customLibrary.open ? null : performance.now();
    clearHeldControls();
  } else if (backgroundStartedAt !== null) {
    if (attemptStarted !== null) attemptStarted += performance.now() - backgroundStartedAt;
    backgroundStartedAt = null;
  }
});

function drawBox({ x, y, w, h }, color, edge = color, glow = 0) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = edge;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.restore();
}

function drawPlayer(player, blinking) {
  drawBox(player, palette.player, state.rocket ? palette.special : palette.playerEdge, palette.glow);
  const { x, y, w, h } = player;
  const eyeScale = Math.min(1, w / 24, h / 24);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(eyeScale, eyeScale);
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = palette.playerInk;
  for (const eye of [-6, 6]) {
    ctx.beginPath();
    if (blinking) {
      ctx.moveTo(eye - 2.5, 0.6);
      ctx.quadraticCurveTo(eye, -3, eye + 2.5, 0.6);
      ctx.stroke();
    } else {
      ctx.roundRect(eye - 2.75, -4.75, 5.5, 9.5, 2.75);
      ctx.fillStyle = palette.playerInk;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(eye - 0.5, -2.1, 1.15, 0, Math.PI * 2);
      ctx.fillStyle = '#e6fbff';
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCellSeams(block, opacity) {
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.fillStyle = palette.shade;
  for (let x = block.x + cell; x < block.x + block.w; x += cell) {
    ctx.fillRect(x, block.y, 1, block.h);
  }
  for (let y = block.y + cell; y < block.y + block.h; y += cell) {
    ctx.fillRect(block.x, y, block.w, 1);
  }
  ctx.restore();
}

function drawStone(block) {
  drawBox(block, palette.tile, palette.shade);
  drawCellSeams(block, 0.43);
  ctx.save();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = palette.edge;
  ctx.fillRect(block.x + 1, block.y + 1, block.w - 2, 2);
  ctx.restore();
}

function drawSpecial(block) {
  drawBox(block, palette.specialShade, palette.special);
  ctx.save();
  ctx.beginPath();
  ctx.rect(block.x + 1, block.y + 1, block.w - 2, block.h - 2);
  ctx.clip();
  ctx.strokeStyle = palette.special;
  ctx.lineWidth = 6;
  for (let x = -block.h; x < block.w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(block.x + x, block.y + block.h);
    ctx.lineTo(block.x + x + block.h, block.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGhost({ x, y, w, h }) {
  ctx.save();
  ctx.fillStyle = palette.player;
  ctx.globalAlpha = 0.20;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = palette.player;
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function drawRaceGhost(now) {
  if (!raceGhost || state.finished) return;
  const elapsed = activeAttemptMilliseconds(now);
  const { frames } = raceGhost;
  if (elapsed > frames[frames.length - 1][0] + 300) return;
  while (ghostCursor + 1 < frames.length && frames[ghostCursor + 1][0] <= elapsed) ghostCursor++;
  const [time, x, y, w, h, section = 0] = frames[ghostCursor];
  if (section !== state.section) return;
  const next = frames[ghostCursor + 1];
  const mix = next && (next[5] ?? 0) === section && Math.hypot(next[1] - x, next[2] - y) < 72 ? Math.max(0, (elapsed - time) / (next[0] - time)) : 0;
  const [left, top, width, height] = [x, y, w, h].map((value, index) => next ? value + (next[index + 1] - value) * mix : value);
  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = palette.flag;
  ctx.setLineDash([4, 4]);
  ctx.lineWidth = 2;
  ctx.strokeRect(left, top, width, height);
  ctx.restore();
}

function tracePolygon(context, polygon) {
  context.moveTo(...polygon[0]);
  for (const point of polygon.slice(1)) context.lineTo(...point);
  context.closePath();
}

function drawSpikes(box) {
  ctx.fillStyle = palette.red;
  ctx.beginPath();
  for (const polygon of hazardOutline('spikes', box)) tracePolygon(ctx, polygon);
  ctx.fill();
}

function drawHazardBounds(context, type, box, mode) {
  context.lineWidth = 1.5;
  if (mode !== 'forgiving') {
    context.strokeStyle = '#ff82b3';
    context.setLineDash([4, 3]);
    context.strokeRect(box.x, box.y, box.w, box.h);
  }
  if (mode !== 'legacy') {
    context.strokeStyle = '#88ff9e';
    context.setLineDash([]);
    context.beginPath();
    if (type === 'burner') tracePolygon(context, hazardOutline(type, box));
    else for (const polygon of hazardOutline(type, box)) tracePolygon(context, polygon);
    context.stroke();
  }
  context.setLineDash([]);
}

function drawHitboxSample() {
  const sample = element('#hitbox-sample');
  sample.hidden = hitboxOverlay.value === 'off';
  element('#hitbox-legend').hidden = sample.hidden;
  if (sample.hidden) return;
  const guide = sample.getContext('2d');
  guide.fillStyle = '#0c1221';
  guide.fillRect(0, 0, sample.width, sample.height);
  const mode = hitboxOverlay.value === 'compare' ? 'compare' : state.hitboxes;
  drawHazardBounds(guide, 'spikes', { x: 20, y: 24, w: 90, h: 28 }, mode);
  drawHazardBounds(guide, 'burner', { x: 158, y: 11, w: 58, h: 41 }, mode);
  guide.fillStyle = '#f2f5ff';
  guide.font = '13px system-ui';
  guide.fillText('Spikes', 45, 70);
  guide.fillText('Burner', 166, 70);
}

function drawHitboxOverlay(room) {
  const overlay = playtest?.overlay ?? hitboxOverlay.value;
  if (overlay === 'off') return;
  ctx.save();
  ctx.strokeStyle = '#87e5ff';
  ctx.lineWidth = 1.2;
  const triggers = [room.flag, room.plate, room.timed, room.button, ...(room.portals || []), ...(room.oneWays || []), ...(room.lava || []), ...state.pickups.filter(item => !item.collected),
    ...gravityZones(room)];
  const mines = playtest ? state.mines.filter(mine => !mine.destroyed && mine.explodedAt === null) : [];
  if (playtest) triggers.push(...state.keys.filter(key => !key.collected), ...mines,
    ...(room.gravityPads ?? []), ...(room.updrafts ?? []), ...(room.mirrors ?? []), ...(room.honey ?? []));
  for (const box of [state.player, ...collisionBoxes(state), ...triggers]) {
    if (box) ctx.strokeRect(box.x, box.y, box.w, box.h);
  }
  ctx.strokeStyle = '#ff82b3';
  ctx.setLineDash([4, 3]);
  for (const mine of mines) {
    const blast = mineBlast(mine);
    ctx.strokeRect(blast.x, blast.y, blast.w, blast.h);
  }
  ctx.setLineDash([]);
  const mode = overlay === 'compare' ? 'compare' : state.hitboxes;
  for (const spikes of room.spikes || []) drawHazardBounds(ctx, 'spikes', spikes, mode);
  for (const spikes of room.quadSpikes || []) drawHazardBounds(ctx, 'quadSpikes', spikes, mode);
  for (const spikes of room.ceilingSpikes || []) drawHazardBounds(ctx, 'ceilingSpikes', spikes, mode);
  if (room.burner && (burnerActive(state) || mode === 'compare')) drawHazardBounds(ctx, 'burner', room.burner, mode);
  for (const ball of [...state.fireballs, ...state.shootingStars]) {
    ctx.strokeStyle = '#ff82b3';
    ctx.setLineDash([4, 3]);
    if (mode !== 'forgiving') ctx.strokeRect(ball.x, ball.y, ball.w, ball.h);
    ctx.setLineDash([]);
    ctx.strokeStyle = '#88ff9e';
    ctx.beginPath();
    ctx.arc(ball.x + ball.w / 2, ball.y + ball.h / 2, ball.w / 2, 0, Math.PI * 2);
    if (mode !== 'legacy') ctx.stroke();
  }
  ctx.restore();
}

function drawCircuit({ switches, clues }) {
  ctx.save();
  ctx.textAlign = 'center';
  const ink = palette === palettes.light ? palette.background : palette.playerEdge;
  for (const { x, y, w, h, symbol } of switches) {
    const correct = state.lockInput.includes(symbol);
    const color = correct ? palette.flag : state.platePressed ? palette.red : palette.edge;
    drawBox({ x, y, w, h: 5 }, palette.shade, color);
    drawBox({ x: x + 5, y: y + 5, w: w - 10, h: correct ? 5 : h - 5 }, color, color, state.platePressed ? palette.glow : 0);
    drawBox({ x, y: y - 37, w, h: 34 }, palette.shade);
    ctx.fillStyle = ink;
    ctx.font = 'bold 30px system-ui';
    ctx.fillText(symbol, x + w / 2, y - 10);
  }
  for (const { x, y = 346 } of clues) {
    drawBox({ x: x - 29, y, w: 58, h: 27 }, palette.shade, palette.special);
    ctx.fillStyle = ink;
    ctx.font = 'bold 16px system-ui';
    ctx.fillText('CLUE', x, y + 19);
  }
  ctx.restore();
}

function drawGate(gate, solid, color, blinking = false) {
  ctx.save();
  if (blinking) ctx.globalAlpha = 0.2 + 0.8 * Math.abs(Math.sin(state.elapsed * 19));
  if (solid) {
    drawBox(gate, color, palette.shade);
    drawCellSeams(gate, 0.28);
    ctx.save();
    ctx.globalAlpha *= 0.42;
    ctx.fillStyle = palette.shade;
    ctx.fillRect(gate.x + gate.w - 5, gate.y + 2, 3, gate.h - 4);
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha *= 0.55;
    ctx.fillRect(gate.x + 2, gate.y + 2, 2, gate.h - 4);
    ctx.restore();
  }
  else {
    ctx.strokeStyle = color;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(gate.x + 1, gate.y + 1, gate.w - 2, gate.h - 2);
  }
  ctx.restore();
}

function drawFloorSwitch(plate, color, pressed) {
  drawBox({ ...plate, y: plate.y + plate.h / 2, h: plate.h / 2 }, palette.shade, color);
  const top = plate.y + Number(pressed) * 4;
  drawBox({ x: plate.x + 4, y: top, w: plate.w - 8, h: 8 }, color, palette.shade, palette.glow);
  ctx.fillStyle = '#ffffff80';
  ctx.fillRect(plate.x + 6, top + 1, plate.w - 12, 2);
}

function drawKeyChannel(item, baseline) {
  ctx.save();
  ctx.fillStyle = '#fff1ac';
  ctx.font = 'bold 12px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(String(item.channel), item.x + item.w / 2, baseline);
  ctx.restore();
}

function drawKey(key) {
  ctx.save();
  ctx.translate(key.x + key.w / 2, key.y + key.h / 2);
  ctx.rotate(-0.47);
  ctx.strokeStyle = '#44290a';
  ctx.lineWidth = 3.7;
  const shape = new Path2D('M -1 0 L 8 0 L 8 3 M 4 0 L 4 2.5 M -1.4 0 A 3.6 3.6 0 1 1 -8.6 0 A 3.6 3.6 0 1 1 -1.4 0');
  ctx.stroke(shape);
  ctx.strokeStyle = key.finish ? '#a5ffda' : '#ffe08b';
  ctx.lineWidth = 2;
  ctx.shadowColor = key.finish ? '#54d8ab' : '#e8a94e';
  ctx.shadowBlur = 5;
  ctx.stroke(shape);
  ctx.restore();
  if (!key.finish) drawKeyChannel(key, key.y - 2);
}

const flameOutline = new Path2D(
  'M 1 100 C -2 78 15 63 23 48 C 29 35 31 27 28 21 C 46 33 36 51 47 54 ' +
  'C 58 54 50 36 60 25 C 68 16 73 9 72 1 C 86 12 78 31 82 43 ' +
  'C 85 50 91 42 92 36 C 98 51 87 60 94 74 C 99 86 100 93 99 100 Z'
);
const flameMiddle = new Path2D(
  'M 12 100 C 15 88 27 79 30 63 C 43 71 36 87 45 83 C 54 80 50 68 56 58 ' +
  'C 64 46 68 36 66 28 C 79 42 67 61 73 71 C 79 78 80 63 83 59 ' +
  'C 83 77 95 82 91 100 Z'
);
const flameCore = new Path2D(
  'M 30 100 C 31 92 43 90 49 82 C 55 74 58 68 57 62 C 67 69 60 84 65 89 ' +
  'C 70 94 73 84 73 79 C 83 88 83 94 81 100 Z'
);

function drawBurner(burner) {
  const { x, y, w, h } = burner;
  const active = burnerActive(state);
  const heat = state.elapsed % 2.8;
  if (active) {
    ctx.save();
    ctx.beginPath();
    tracePolygon(ctx, hazardOutline('burner', burner));
    ctx.clip();
    ctx.fillStyle = '#ed551e55';
    ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w / 100, (h - 5) / 100);
    ctx.fillStyle = '#ff791a';
    ctx.fill(flameOutline);
    ctx.fillStyle = '#ffc439';
    ctx.fill(flameMiddle);
    ctx.fillStyle = heat < 0.095 ? '#fffde8' : '#fff196';
    ctx.globalAlpha = 0.93 + Math.sin(heat * 26) * 0.07;
    ctx.fill(flameCore);
    ctx.restore();
    ctx.fillStyle = '#fff5be';
    for (let i = 0; i < 6; i++) {
      const rise = (heat * (1.35 + i * 0.15) + i / 6) % 1;
      ctx.globalAlpha = (1 - rise) * 0.7;
      ctx.fillRect(x + w * (0.18 + i * 0.12), y + h * (1 - rise), 2, 2 + (1 - rise) * 4);
    }
    ctx.restore();
  }
  const lit = active || heat > 2.57;
  const base = y + h - 5;
  drawBox({ x, y: base, w, h: 5 }, '#34394b', lit ? '#ffc367' : '#8991a7');
  ctx.fillStyle = lit ? '#ffd979' : '#555b70';
  for (let vent = x + 4; vent < x + w - 3; vent += 7) ctx.fillRect(vent, base + 1, 3, 2);
}

const updraftArrow = new Path2D('M 0 -15 L 11 -4 L 5 -4 L 5 14 L -5 14 L -5 -4 L -11 -4 Z');
const mirrorArrow = new Path2D('M -18 0 L -8 -8 L -8 -3 L 8 -3 L 8 -8 L 18 0 L 8 8 L 8 3 L -8 3 L -8 8 Z');

function drawZoneArrows(zone, mirror) {
  const { x, y, w, h } = zone;
  const inset = 4;
  ctx.save();
  ctx.globalAlpha = mirror ? 0.64 : 0.76;
  drawBox(zone, mirror ? '#3e245c' : '#132e40',
    mirror ? (state.mirrored ? '#f1d0ff' : '#b475d2') : '#4d8da5');
  ctx.beginPath();
  ctx.rect(x + inset, y + inset, w - inset * 2, h - inset * 2);
  ctx.clip();

  const columns = Math.max(1, Math.round(w / (mirror ? 64 : 44)));
  const rows = Math.max(1, Math.round(h / 70));
  const rowHeight = h / rows;
  const scale = Math.min(1, (w / columns - inset * 2) / (mirror ? 36 : 22), (rowHeight - inset * 2) / 30);
  const offset = mirror || h < 50 ? 0 : state.elapsed * 32 % rowHeight;
  ctx.fillStyle = mirror ? '#edc2ff' : '#9ce9ff';
  for (let column = 0; column < columns; column++) {
    const centerX = x + (column + 0.5) * w / columns;
    for (let row = 0; row <= rows; row++) {
      const centerY = y + (row + 0.5) * rowHeight - offset;
      const edgeFade = Math.min(1, (centerY - y) / 20, (y + h - centerY) / 20);
      if (edgeFade <= 0) continue;
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(scale, scale);
      ctx.globalAlpha = edgeFade * (mirror && state.mirrored ? 0.32 : 0.19);
      ctx.fill(mirror ? mirrorArrow : updraftArrow);
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawMine(mine) {
  if (mine.destroyed) return;
  const { x, y, w, h } = mine;
  if (mine.explodedAt !== null) {
    const age = state.elapsed - mine.explodedAt;
    if (age < 0.28) {
      ctx.save();
      ctx.globalAlpha = 0.42 * (1 - age / 0.28);
      drawBox(mineBlast(mine), '#ff9f52', '#ffe0ae');
      ctx.restore();
    }
    return;
  }
  const armed = mine.fuseEnds !== null;
  const remaining = armed ? Math.max(0, mine.fuseEnds - state.elapsed) : 0;
  const color = armed ? '#ff8052' : '#ffcb73';
  drawBox({ x, y: y + h - 7, w, h: 7 }, '#4a2c32', color);
  drawBox({ x: x + 4, y: y + h - 11, w: w - 8, h: 5 }, color);
  if (!armed) return;
  const blast = mineBlast(mine);
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = color;
  ctx.strokeRect(blast.x, blast.y, blast.w, blast.h);
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.fillRect(x, y - 4, w * remaining / mine.delay, 2);
  ctx.restore();
}

function drawRoomObjects(room) {
  for (const zone of gravityZones(room)) {
    ctx.save();
    ctx.globalAlpha = 0.18;
    drawBox(zone, '#8168f1', '#ad9eff');
    ctx.restore();
  }
  for (const zone of room.updrafts || []) drawZoneArrows(zone, false);
  for (const zone of room.mirrors || []) drawZoneArrows(zone, true);
  for (const zone of room.honey || []) {
    ctx.save();
    ctx.globalAlpha = 0.46;
    drawBox(zone, '#946118', '#ffd272');
    ctx.fillStyle = '#ffd272';
    for (let x = zone.x + 5; x < zone.x + zone.w - 4; x += cell) {
      for (let y = zone.y + 5; y < zone.y + zone.h - 4; y += cell) ctx.fillRect(x, y, 4, 4);
    }
    ctx.restore();
  }
  state.stone.forEach(drawStone);
  for (const mine of state.mines) drawMine(mine);
  for (const panel of room.rocketPanels || []) {
    if (state.brokenPanels.has(panel)) {
      drawGate(panel, false, '#ba8963');
      continue;
    }
    drawBox(panel, '#805339', '#ffd48c');
    ctx.strokeStyle = '#ffd48c';
    for (let x = panel.x + 9; x < panel.x + panel.w; x += cell) {
      ctx.beginPath();
      ctx.moveTo(x - 4, panel.y + 13);
      ctx.lineTo(x, panel.y + 4);
      ctx.lineTo(x + 4, panel.y + 13);
      ctx.moveTo(x - 2, panel.y + 9);
      ctx.lineTo(x + 2, panel.y + 9);
      ctx.stroke();
    }
  }
  for (const platform of room.phasePlatforms || []) {
    const phase = phaseProgress(state, platform);
    const active = phasePlatformActive(state, platform);
    drawGate(platform, active, '#44d9aa', active && platform.solidFor - phase < 0.3);
    const remaining = (active ? platform.solidFor - phase : platform.solidFor + platform.awayFor - phase) /
      (active ? platform.solidFor : platform.awayFor);
    drawBox({ ...platform, y: platform.y + platform.h - 3, w: platform.w * Math.min(1, remaining), h: 3 }, '#b9ffeb');
  }
  for (const tile of room.slime || []) {
    drawBox(tile, '#406c29', '#b0ff66');
    ctx.fillStyle = '#baff79';
    for (let x = tile.x + 8; x < tile.x + tile.w; x += cell) {
      ctx.beginPath();
      ctx.arc(x, tile.y + 7, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const tile of room.ice || []) {
    drawBox(tile, '#326c8a', '#a3f4ff');
    drawBox({ ...tile, h: 3 }, '#c6faff');
    ctx.strokeStyle = '#84cbe1';
    for (let x = tile.x + 4; x + 12 < tile.x + tile.w; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, tile.y + 13);
      ctx.lineTo(x + 8, tile.y + 6);
      ctx.lineTo(x + 12, tile.y + 6);
      ctx.stroke();
    }
  }
  for (const belt of room.conveyors || []) {
    drawBox(belt, '#5d3b31', '#ffbf76');
    ctx.save();
    ctx.beginPath();
    ctx.rect(belt.x, belt.y, belt.w, belt.h);
    ctx.clip();
    const offset = ((state.elapsed * belt.velocity) % cell + cell) % cell;
    const direction = Math.sign(belt.velocity);
    ctx.strokeStyle = '#ffdd99';
    for (let x = belt.x - cell + offset; x < belt.x + belt.w + cell; x += cell) {
      ctx.beginPath();
      ctx.moveTo(x - direction * 4, belt.y + 4);
      ctx.lineTo(x + direction * 3, belt.y + 9);
      ctx.lineTo(x - direction * 4, belt.y + 14);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const ledge of room.oneWays || []) {
    drawBox({ ...ledge, h: 4 }, '#9bf0d1');
    ctx.strokeStyle = '#9bf0d1';
    for (let x = ledge.x + 8; x < ledge.x + ledge.w - 5; x += cell) {
      ctx.beginPath();
      ctx.moveTo(x - 4, ledge.y + 12);
      ctx.lineTo(x, ledge.y + 8);
      ctx.lineTo(x + 4, ledge.y + 12);
      ctx.stroke();
    }
  }
  for (const pad of room.springs || []) {
    drawBox(pad, '#3e2541', '#ad608f');
    const cx = pad.x + pad.w / 2;
    ctx.save();
    ctx.strokeStyle = '#ffb4e8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 7, pad.y + 5);
    ctx.lineTo(cx + 6, pad.y + 7);
    ctx.lineTo(cx - 6, pad.y + 10);
    ctx.lineTo(cx + 6, pad.y + 13);
    ctx.stroke();
    ctx.restore();
    drawBox({ ...pad, h: 4 }, '#ef89ca', '#ffe0f6', palette.glow);
  }
  for (const lava of room.lava || []) {
    drawBox(lava, '#a82c1c', '#ff8f36', palette.glow);
    drawBox({ ...lava, h: 3 }, '#ffbc64');
    ctx.save();
    ctx.fillStyle = '#ffe6a6';
    for (let x = lava.x + 5; x < lava.x + lava.w - 4; x += 17) {
      const phase = (state.elapsed * 1.3 + x * 0.19) % 1;
      ctx.globalAlpha = phase * 0.7;
      ctx.fillRect(x, lava.y + 4 + (1 - phase) * (lava.h - 7), 3, 2);
    }
    ctx.restore();
  }
  for (const portal of room.portals || []) {
    const color = ['#a783ff', '#56e8ff', '#ffd36e', '#ff86c6'][(portal.pair - 1) % 4];
    const cx = portal.x + portal.w / 2;
    const cy = portal.y + portal.h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.ellipse(0, 0, portal.w * 0.39, portal.h * 0.47, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#16152e';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.4;
    ctx.shadowColor = color;
    ctx.shadowBlur = 9;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.ellipse(0, 0, portal.w * 0.28, portal.h * 0.37, 0, state.elapsed * 2, state.elapsed * 2 + 4.1);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = color;
    ctx.font = 'bold 14px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(portal.pair, portal.x + portal.w / 2, portal.y + portal.h / 2 + 5);
  }
  for (const ball of state.fireballs) {
    ctx.save();
    const radius = ball.w / 2;
    const cx = ball.x + radius;
    const cy = ball.y + radius;
    const plasma = ctx.createRadialGradient(cx - radius * 0.25, cy - radius * 0.27, 0, cx, cy, radius);
    plasma.addColorStop(0, '#fff1b3');
    plasma.addColorStop(0.58, '#ffad3e');
    plasma.addColorStop(1, '#ee482b');
    ctx.fillStyle = plasma;
    ctx.shadowColor = '#ff5436';
    ctx.shadowBlur = palette.glow;
    ctx.beginPath();
    ctx.arc(ball.x + ball.w / 2, ball.y + ball.h / 2, ball.w / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const star of state.shootingStars) {
    const radius = star.w / 2;
    ctx.save();
    ctx.translate(star.x + radius, star.y + radius);
    ctx.rotate(state.elapsed * 2.4);
    ctx.beginPath();
    for (let point = 0; point < 10; point++) {
      const angle = point * Math.PI / 5 - Math.PI / 2;
      const length = radius * (point % 2 ? 0.46 : 1);
      if (point === 0) ctx.moveTo(Math.cos(angle) * length, Math.sin(angle) * length);
      else ctx.lineTo(Math.cos(angle) * length, Math.sin(angle) * length);
    }
    ctx.closePath();
    ctx.fillStyle = '#ffe38a';
    ctx.shadowColor = '#f89d4b';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.restore();
  }
  for (const spike of room.spikes || []) drawSpikes(spike);
  for (const spike of room.quadSpikes || []) {
    ctx.fillStyle = palette.red;
    for (const triangle of hazardOutline('quadSpikes', spike)) {
      ctx.beginPath();
      tracePolygon(ctx, triangle);
      ctx.fill();
    }
  }
  for (const spike of room.ceilingSpikes || []) {
    ctx.save();
    ctx.translate(0, spike.y * 2 + spike.h);
    ctx.scale(1, -1);
    drawSpikes(spike);
    ctx.restore();
  }
  for (const pad of room.gravityPads || []) {
    drawBox(pad, '#59328a', '#dbbdff');
    ctx.fillStyle = '#f2dfff';
    ctx.font = 'bold 15px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('\u2195', pad.x + pad.w / 2, pad.y + 14);
  }
  for (const platform of state.platforms) {
    if (platform.absent || platform.y >= roomHeight) continue;
    ctx.save();
    if (platform.contact) ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.cos(platform.contact * 25));
    if (platform.kind === 'moving') {
      drawBox(platform, '#31557b', '#8dddff', palette.glow);
      drawCellSeams(platform, 0.28);
      ctx.fillStyle = '#203448';
      ctx.fillRect(platform.x + 3, platform.y + platform.h - 5, platform.w - 6, 3);
      ctx.fillStyle = '#86f1ff';
      const light = (state.elapsed * 23) % Math.max(1, platform.w - 12);
      ctx.fillRect(platform.x + 4 + light, platform.y + platform.h - 5, 4, 2);
    } else if (platform.kind === 'sand' || platform.kind === 'oneWaySand') {
      drawBox(platform, '#9b672f', '#c29158');
      for (let dot = 0; dot < 3; dot++) {
        drawBox({ x: platform.x + 3 + dot * 5, y: platform.y + 4 + (dot * 7) % 10, w: 2, h: 2 }, palette.special);
      }
      if (platform.kind === 'oneWaySand') {
        const mx = platform.x + platform.w / 2;
        ctx.beginPath();
        ctx.moveTo(mx - 4, platform.y + 7);
        ctx.lineTo(mx, platform.y + 3);
        ctx.lineTo(mx + 4, platform.y + 7);
        ctx.strokeStyle = '#c5ffc3';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    } else {
      drawBox(platform, '#804334', '#ca8657');
      ctx.save();
      ctx.strokeStyle = '#f6b880';
      ctx.lineWidth = 1;
      const end = platform.x + platform.w - 8;
      const center = platform.y + platform.h / 2;
      for (const radius of [2, 4, 6]) {
        ctx.beginPath();
        ctx.ellipse(end, center, radius, radius * 0.77, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      for (let x = platform.x + 8; x < platform.x + platform.w - 12; x += 24) {
        drawBox({ x, y: platform.y + 7 + x % 5, w: 17, h: 2 }, '#d18e5f');
        drawBox({ x: x + 3, y: platform.y + 16, w: 9, h: 2 }, '#562b29');
      }
    }
    ctx.restore();
  }
  if (room.plate) drawFloorSwitch(room.plate, palette.special, state.platePressed);
  if (room.timed) {
    const color = room.exitGate ? (state.opened ? palette.special : palette.edge) : palette.red;
    drawFloorSwitch(room.timed, color, state.pressing && (!room.exitGate || state.opened));
    if (state.gateTime > 0) drawBox({ x: room.timed.x, y: room.timed.y - 18, w: room.timed.w * state.gateTime / room.timed.duration, h: 3 }, color);
  }
  if (room.toggle) drawBox(room.toggle, state.opened ? '#5895ff' : palette.red, palette.playerEdge, palette.glow);
  if (state.movable) {
    const block = state.movable;
    drawBox(block, palette.edge, palette.playerEdge);
    drawBox({ x: block.x + 4, y: block.y + 4, w: block.w - 8, h: block.h - 8 }, palette.shade, palette.tile);
    ctx.save();
    ctx.fillStyle = palette.playerEdge;
    for (const x of [block.x + 3, block.x + block.w - 5]) {
      for (const y of [block.y + 3, block.y + block.h - 5]) ctx.fillRect(x, y, 2, 2);
    }
    ctx.restore();
    ctx.fillStyle = palette.playerEdge;
    ctx.font = 'bold 21px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('↔', block.x + block.w / 2, block.y + block.h / 2 + 7);
  }
  for (const pickup of state.pickups) {
    if (pickup.collected) continue;
    const color = pickup.kind === 'rocket' ? palette.special : pickup.kind === 'speed' ? palette.player : palette.flag;
    ctx.save();
    ctx.translate(pickup.x + pickup.w / 2, pickup.y + pickup.h / 2);
    ctx.fillStyle = palette.shade;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = palette.glow;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.5;
    if (pickup.kind === 'rocket') {
      ctx.fillStyle = color;
      ctx.fill(new Path2D('M 0 -6 Q 4 -3 3 1 L 5 5 L 2 4 L 0 6 L -2 4 L -5 5 L -3 1 Q -4 -3 0 -6 Z'));
      ctx.fillStyle = palette.shade;
      ctx.fillRect(-1, -2, 2, 2);
    } else {
      const icon = pickup.kind === 'speed'
        ? 'M -6 -4 L -2 0 L -6 4 M 0 -4 L 4 0 L 0 4'
        : 'M -4 0 L 0 -5 L 4 0 M 0 -5 L 0 5';
      ctx.stroke(new Path2D(icon));
    }
    ctx.restore();
  }
  if (room.burner) drawBurner(room.burner);
}

function retryAfterDeath(outcome, now, wallTime) {
  retryAttempt(now, wallTime);
  if (!state.finished) report(outcome === 'finishDestroyed' ? 'The finish was destroyed. Try again.' : 'Try again.');
}

function startDeathPop(outcome, now) {
  const wallTime = Date.now();
  playCue('death', deathPopDelay / 1000);
  deathPop = { start: now, wallTime, outcome, done: false };
  state.finished = true;
  clearHeldControls();
  header.inert = true;
  gameLayout.inert = true;
}

function completeDeathPop(now) {
  if (!deathPop || deathPop.done || now - deathPop.start < deathPopTime) return;
  deathPop.done = true;
  state.finished = false;
  retryAfterDeath(deathPop.outcome, deathPop.start, deathPop.wallTime);
}

function drawDeathPop(player, now) {
  if (deathPop.done || reducedMotion.matches) return;
  const elapsed = Math.max(0, now - deathPop.start);
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  if (elapsed < deathPopDelay) {
    if (deathPop.outcome !== 'fall') {
      const swell = 1 + (elapsed / deathPopDelay) * 0.16;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(swell, 2 - swell);
      drawPlayer({ x: -player.w / 2, y: -player.h / 2, w: player.w, h: player.h }, true);
      ctx.restore();
    }
    return;
  }
  const progress = (elapsed - deathPopDelay) / (deathPopTime - deathPopDelay);
  const burstX = Math.max(8, Math.min(state.width - 8, cx));
  const burstY = Math.max(8, Math.min(roomHeight - 8, cy));
  const spread = 1 - (1 - progress) ** 2;
  ctx.save();
  ctx.translate(burstX, burstY);
  ctx.globalAlpha = (1 - progress) ** 1.4;
  ctx.strokeStyle = palette.playerEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 7 + 34 * spread, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 10; i++) {
    const angle = (i + 0.5) * Math.PI / 5;
    const radius = 6 + spread * (19 + 5 * (i % 4));
    const size = (2.5 + i % 3) * (1 - progress * 0.55);
    ctx.fillStyle = i % 3 === 0 ? palette.playerEdge : palette.player;
    ctx.fillRect(Math.cos(angle) * radius, Math.sin(angle) * radius + 10 * progress ** 2 * state.gravityDir, size, size);
  }
  ctx.restore();
}

function startExitTransition(now) {
  const { sections, customKey, name } = state.level;
  const nextSection = state.section + 1 < (sections?.length ?? 0) ? state.section + 1 : null;
  clearHeldControls();
  if (nextSection !== null) {
    captureReplayAction(replayActions.nextRoom, now);
  } else {
    recordFinish(now);
    if (customKey && !playtest?.assisted) onPlaytestClear?.();
    if (challenge) {
      const time = Math.max(1, elapsedTime(now));
      endRunAttempt(challenge, time, true, Date.now(), challenge.tas ? playtest.frames : time);
    } else {
      const finalLevel = !customKey && state.index === rooms.length - 1;
      element('#retry').hidden = false;
      element('#finish-level').textContent = customKey ? name : levelTitle(state.index);
      element('#result').textContent = finalLevel ? 'All rooms cleared' : 'Level cleared!';
      element('#next').textContent = customKey ? 'Back to editor' : finalLevel ? 'Play again' : 'Next level →';
    }
  }
  const duration = nextSection === null ? exitResultsDelay : reducedMotion.matches ? 180 : exitAnimationTime;
  exitTransition = { start: now, duration, nextSection, done: false };
  header.inert = true;
  gameLayout.inert = true;
  playCue('exit');
}

function completeExitTransition(now) {
  if (!exitTransition || exitTransition.done || now - exitTransition.start < exitTransition.duration) return;
  const { start: startedAt, nextSection } = exitTransition;
  if (nextSection !== null) {
    if (attemptStarted !== null) attemptStarted += now - startedAt;
    exitTransition = null;
    if (checkRunDeadline(now)) return;
    state = start(state.index, nextSection, state.level);
    header.inert = false;
    gameLayout.inert = false;
    fitRoomView();
    updateLevelLabel();
    captureGhost(now, true);
    captureTasGhost(true);
    report((state.level.sectionLabel ?? 'Room') + ' cleared. ' + state.room.name + '.');
    return;
  }
  exitTransition.done = true;
  complete.setAttribute('data-portal-clear', '');
  if (challenge) showRunFinish();
  else showFinishPanel();
}

function drawExitPortal({ x, y, w, h }, now) {
  const locked = finishKeyNeeded(state);
  const color = locked ? palette.edge : palette.flag;
  const pulse = !locked && !reducedMotion.matches ? 0.5 + 0.5 * Math.sin(now / 210) : 0.5;
  const rx = Math.max(1, w * 0.35);
  const ry = Math.max(1, h * 0.46);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = palette.shade;
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = color;
  ctx.shadowBlur = locked ? 0 : palette.glow * (0.6 + pulse * 0.5);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 0.45 + pulse * 0.25;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.7, ry * 0.78, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  if (locked) {
    ctx.strokeStyle = palette.playerEdge;
    ctx.beginPath();
    ctx.arc(0, -2, 4, Math.PI, 0);
    ctx.stroke();
    drawBox({ x: -5, y: -2, w: 10, h: 7 }, palette.edge, palette.playerEdge);
  } else {
    // The inner arcs give the exit a recognizable swirl, unlike paired teleporters.
    const angle = reducedMotion.matches ? 0.5 : now / 225;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.41, ry * 0.51, 0, angle, angle + Math.PI * 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * 0.18, ry * 0.23, 0, angle + Math.PI, angle + Math.PI * 2.4);
    ctx.stroke();
  }
  ctx.restore();
}

function drawExitingPlayer(player, flag, now, blinking) {
  if (!exitTransition) {
    drawPlayer(player, blinking);
    return;
  }
  if (exitTransition.done) return;
  if (reducedMotion.matches) {
    drawPlayer(player, blinking);
    return;
  }
  const elapsed = now - exitTransition.start;
  const progress = Math.max(0, Math.min(1, elapsed / 570));
  const travel = progress * progress * (3 - 2 * progress);
  const cx = flag.x + flag.w / 2;
  const cy = flag.y + flag.h / 2;
  if (progress < 1) {
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    const shrink = 1 - travel * 0.93;
    ctx.save();
    ctx.translate(px + (cx - px) * travel, py + (cy - py) * travel - Math.sin(progress * Math.PI) * 8 * state.gravityDir);
    ctx.scale(shrink, shrink);
    ctx.globalAlpha = Math.min(1, (1 - progress) * 4);
    drawPlayer({ x: -player.w / 2, y: -player.h / 2, w: player.w, h: player.h }, blinking);
    ctx.restore();
  }

  const burst = (elapsed - 440) / 340;
  if (burst < 0 || burst >= 1) return;
  ctx.save();
  ctx.globalAlpha = (1 - burst) * 0.85;
  ctx.strokeStyle = palette.flag;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 8 + burst * 32, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4;
    const radius = 9 + burst * (23 + (i % 3) * 5);
    ctx.fillStyle = i % 2 ? palette.playerEdge : palette.flag;
    ctx.fillRect(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, 2, 2);
  }
  ctx.restore();
}

function draw(now) {
  const { room, player, width } = state;
  const blinking = !reducedMotion.matches && now % 4400 >= 4260;
  sizableIcon.toggleAttribute('data-blinking', blinking);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (roomView.x || roomView.y) {
    ctx.fillStyle = palette.shade;
    ctx.globalAlpha = 0.23;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
  }
  ctx.setTransform(roomView.scale, 0, 0, roomView.scale, roomView.x, roomView.y);
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, width, roomHeight);
  ctx.fillStyle = palette.grid;
  ctx.globalAlpha = 0.36;
  for (let x = 0; x < width; x += cell) ctx.fillRect(x, 0, 1, roomHeight);
  for (let y = 0; y < roomHeight; y += cell) ctx.fillRect(0, y, width, 1);
  ctx.globalAlpha = 1;
  drawRoomObjects(room);
  if (room.special) drawSpecial(room.special);
  if (room.special && room.button && room.gate) {
    ctx.strokeStyle = palette.red;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(room.button.x + room.button.w, room.button.y + 13);
    ctx.lineTo(room.gate.x + room.gate.w / 2, room.button.y + 13);
    ctx.lineTo(room.gate.x + room.gate.w / 2, room.gate.y + room.gate.h);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (room.button && room.buttonSide === 'floor' && !room.special) {
    drawFloorSwitch(room.button, palette.red, state.opened);
  } else if (room.button) {
    const { x, y, w, h } = room.button;
    const cap = state.opened ? 5 : 10;
    drawBox({ x, y: room.special ? y + h - 5 : y, w, h: 5 }, palette.shade, palette.red);
    drawBox({ x: x + 5, y: room.special ? y + h - 5 - cap : y + 5, w: w - 10, h: cap }, palette.red, palette.red, palette.glow);
  }
  if (room.circuit) drawCircuit(room.circuit);
  if (room.gate) drawGate(room.gate, !state.opened, palette.red, state.gatePending || state.gateTime > 0 && state.gateTime < 0.45);
  for (const platform of room.redPlatforms || []) drawGate(platform, !state.opened, palette.red, state.gatePending);
  for (const blue of blueBlocks(room)) drawGate(blue, state.opened, '#5895ff');
  if (room.cargoGate) drawGate(room.cargoGate, !state.cargoOpen, palette.special);
  if (room.exitGate) drawGate(room.exitGate, !state.exitOpen, palette.special, state.exitOpen && state.gateTime < 0.45);
  for (const gate of room.keyGates || []) {
    drawGate(gate, !keyGateOpen(state, gate), '#e4b94f');
    drawBox({ x: gate.x, y: gate.y + gate.h / 2 - 9, w: gate.w, h: 18 }, '#47341a');
    drawKeyChannel(gate, gate.y + gate.h / 2 + 4);
  }
  for (const key of state.keys) {
    if (key.collected) continue;
    drawKey(key);
  }
  for (const gate of room.shapeGates || []) {
    const passable = shapeGateOpen(state.player, gate);
    drawGate(gate, !passable, '#ac70dc');
    const label = (gate.axis === 'w' ? '↔' : '↕') + ' ' + gate.size / cell;
    ctx.save();
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'center';
    for (let y = gate.y + 9; y < gate.y + gate.h; y += 54) {
      drawBox({ x: gate.x + gate.w / 2 - 16, y: y - 8, w: 32, h: 16 }, '#281a41', '#ddb6ff');
      ctx.fillStyle = '#f5e6ff';
      ctx.fillText(label, gate.x + gate.w / 2, y + 4);
    }
    ctx.restore();
  }
  for (const gate of room.jumpGates || []) {
    drawGate(gate, !jumpGateOpen(state, gate), '#89f7a1');
    ctx.save();
    ctx.strokeStyle = '#183e32';
    ctx.lineWidth = 2;
    const x = gate.x + gate.w / 2;
    for (let y = gate.y + 12; y < gate.y + gate.h - 5; y += 36) {
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 3);
      ctx.lineTo(x, y - 3);
      ctx.lineTo(x + 4, y + 3);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const gate of room.speedGates || []) {
    drawGate(gate, !speedGateOpen(state, gate), palette.player);
    ctx.fillStyle = palette.playerEdge;
    ctx.font = 'bold 16px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('»', gate.x + gate.w / 2, gate.y + gate.h - 7);
  }
  if (!state.finishDestroyed) drawExitPortal(room.flag, now);
  if (state.choices?.[preview]) drawGhost(state.choices[preview]);
  drawRaceGhost(now);
  if (deathPop) drawDeathPop(player, now);
  else drawExitingPlayer(player, room.flag, now, blinking);
  const clue = room.circuit?.clues.find(({ x, y }) => Math.abs(player.x + player.w / 2 - x) <= 42 &&
    (y === undefined || Math.abs(player.y + player.h - y - 27) <= 54));
  const message = !state.finished && !state.choices ? clue?.text ?? '' : '';
  hint.hidden = !message;
  if (hint.textContent !== message) hint.textContent = message;
  if (state.flash) {
    ctx.save();
    ctx.globalAlpha = state.flash * 0.55;
    ctx.fillStyle = palette.player;
    ctx.fillRect(0, 0, width, roomHeight);
    ctx.restore();
  }
  drawHitboxOverlay(room);
}

let last = performance.now();

function controlTime() {
  return playtest ? playtest.frames * replayStep * 1000 : performance.now();
}

function syncPlaytestTools() {
  tasToolsToggle.hidden = !playtest || Boolean(playback) || (state.finished && (!deathPop || deathPop.done));
  const wasHidden = playtestPanel.hidden;
  playtestPanel.hidden = tasToolsToggle.hidden || !toolsExpanded;
  if (wasHidden !== playtestPanel.hidden && playtestPanel.hasAttribute('data-docked')) fitRoomView();
  tasToolsToggle.setAttribute('aria-expanded', String(!playtestPanel.hidden));
  tasToolsToggle.toggleAttribute('data-paused', Boolean(playtest?.paused));
  if (playtestPanel.hidden) {
    frameHold = null;
    return;
  }
  const pauseText = playtest.paused ? 'Resume' : 'Pause';
  if (playtestPause.textContent !== pauseText) playtestPause.textContent = pauseText;
  playtestStep.disabled = Boolean(state.choices);
  playtestUndo.disabled = !playtest.stepHistory.length;
  if (frameHold?.button.disabled) frameHold = null;
  const speedPercent = (playtest.speed * 100).toFixed(1);
  if (document.activeElement !== playtestSpeed && playtestSpeed.value !== speedPercent) playtestSpeed.value = speedPercent;
  if (playtestHitboxes.value !== playtest.overlay) playtestHitboxes.value = playtest.overlay;
  playtestStepControls.hidden = !playtest.paused;
  playtestReadout.hidden = !playtest.paused;
  playtestJump.setAttribute('aria-pressed', String(jump));
  const { x, y } = state.player;
  const readout = 'Frame ' + playtest.frames + ' / ' + (playtest.frames * replayStep).toFixed(3) +
    's / X ' + x.toFixed(1) + ', Y ' + y.toFixed(1) + (playtest.assisted ? ' / Assisted' : '');
  if (playtestReadout.value !== readout) playtestReadout.value = readout;
}

function markAssisted() {
  if (playtest.assisted) return;
  playtest.assisted = true;
  raceGhost = null;
  ghostTarget.hidden = true;
  bestTime = readBest(state.level, 'tas');
  showBest();
}

function setPlaytestPaused(paused) {
  playtest.paused = paused;
  if (paused) markAssisted();
  else {
    frameHold = null;
    playtest.stepHistory.length = 0;
  }
  accumulator = 0;
  syncPlaytestTools();
}

function togglePlaytestPause() {
  if (playtest && !state.finished) setPlaytestPaused(!playtest.paused);
}

function advancePlaytestFrame() {
  if (!playtest || playback || state.finished || state.choices || settings.open || customLibrary.open || document.hidden) return false;
  setPlaytestPaused(true);
  rememberPlaytestStep();
  beginAttempt();
  const movement = Number(playtestDirection.value) || movementForFrame();
  simulateFrame(performance.now(), movement);
  syncPlaytestTools();
  return true;
}

function rememberPlaytestStep() {
  const { level, ...roomState } = state;
  const { frames, events, ghost, stepHistory } = playtest;
  // Keep the immutable level definition out of each live room snapshot.
  stepHistory.push({
    state: { ...structuredClone(roomState), level },
    frames, attemptStarted, ghostCursor, jump,
    events, eventCount: events?.length, lastEvent: events?.at(-1)?.slice(),
    ghost, ghostCount: ghost?.length, lastGhost: ghost?.at(-1),
  });
  if (stepHistory.length > stepHistoryLimit) stepHistory.shift();
}

function rewindTrack(entries, length, lastEntry) {
  if (!entries) return entries;
  entries.length = length;
  if (length) entries[length - 1] = lastEntry;
  return entries;
}

function undoPlaytestStep() {
  if (!playtest?.paused || playback || state.finished || settings.open || customLibrary.open || document.hidden || !levelList.hidden) return false;
  const previous = playtest.stepHistory.pop();
  if (!previous) return false;
  ({ state, attemptStarted, ghostCursor, jump } = previous);
  playtest.frames = previous.frames;
  playtest.events = rewindTrack(previous.events, previous.eventCount, previous.lastEvent);
  playtest.ghost = rewindTrack(previous.ghost, previous.ghostCount, previous.lastGhost);
  preview = '';
  timePanel.toggleAttribute('data-attempt-started', attemptStarted !== null);
  fitRoomView();
  syncChoices();
  updateLevelLabel();
  updateRunClock(performance.now());
  updateGateCountdown();
  syncPlaytestTools();
  report('');
  return true;
}

tasToolsToggle.addEventListener('click', event => {
  toolsExpanded = !toolsExpanded;
  syncPlaytestTools();
  if (event.detail) tasToolsToggle.blur();
});
playtestDock.addEventListener('click', () => {
  const docked = playtestPanel.toggleAttribute('data-docked');
  playtestDock.textContent = docked ? 'Float' : 'Dock';
  playtestDock.title = docked ? 'Float TAS tools over the playfield' : 'Dock TAS tools below the playfield';
  fitRoomView();
});
playtestPanel.addEventListener('click', event => {
  if (event.detail && event.target instanceof HTMLButtonElement) event.target.blur();
});
playtestPanel.addEventListener('pointerdown', event => {
  if (tasDrag || event.button !== 0 || playtestPanel.hasAttribute('data-docked') ||
      event.target.closest('button, input, select, label')) return;
  const panel = playtestPanel.getBoundingClientRect();
  tasDrag = { id: event.pointerId, x: event.clientX - panel.left, y: event.clientY - panel.top };
  playtestPanel.setPointerCapture(event.pointerId);
  playtestPanel.setAttribute('data-dragging', '');
});
playtestPanel.addEventListener('pointermove', event => {
  if (tasDrag?.id !== event.pointerId || playtestPanel.hidden || playtestPanel.hasAttribute('data-docked')) return;
  const slot = stageSlot.getBoundingClientRect();
  const panel = playtestPanel.getBoundingClientRect();
  const scale = slot.width / stageSlot.clientWidth;
  const inset = 4 * scale;
  const x = (event.clientX - tasDrag.x - slot.left - inset) / Math.max(1, slot.width - panel.width - inset * 2);
  const y = (event.clientY - tasDrag.y - slot.top - inset) / Math.max(1, slot.height - panel.height - inset * 2);
  playtestPanel.style.setProperty('--tas-x', Math.max(0, Math.min(1, x)));
  playtestPanel.style.setProperty('--tas-y', Math.max(0, Math.min(1, y)));
  playtestPanel.setAttribute('data-positioned', '');
});
playtestPanel.addEventListener('lostpointercapture', event => {
  if (tasDrag?.id !== event.pointerId) return;
  tasDrag = null;
  playtestPanel.removeAttribute('data-dragging');
});
playtestPause.addEventListener('click', togglePlaytestPause);
for (const [button, action] of [
  [playtestStep, advancePlaytestFrame], [playtestUndo, undoPlaytestStep],
  [tasBack, () => stepTasReplay(-1)], [tasForward, () => stepTasReplay(1)], [tasForwardTen, () => stepTasReplay(10)],
]) {
  button.addEventListener('pointerdown', event => {
    if (event.button !== 0 || frameHold || button.disabled) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    frameHold = { button, action, pointer: event.pointerId, next: performance.now() + controlHoldDelay };
    if (!action()) frameHold = null;
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, event => {
      if (frameHold?.pointer === event.pointerId) frameHold = null;
    });
  }
  button.addEventListener('click', event => {
    if (event.detail === 0) action();
  });
}
function applyPlaytestSpeed() {
  if (!playtest) return;
  const value = playtestSpeed.valueAsNumber;
  if (Number.isFinite(value)) {
    const speed = Math.min(1000, Math.max(1, Math.round(value * 10))) / 1000;
    if (playtest.speed !== speed) {
      playtest.speed = speed;
      if (speed !== 1) markAssisted();
      accumulator = 0;
    }
  }
  playtestSpeed.value = (playtest.speed * 100).toFixed(1);
}
playtestSpeed.addEventListener('change', applyPlaytestSpeed);
playtestSpeed.addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    event.preventDefault();
    applyPlaytestSpeed();
    playtestSpeed.blur();
  }
});
playtestHitboxes.addEventListener('change', () => { playtest.overlay = playtestHitboxes.value; });
playtestJump.addEventListener('click', () => { jump = !jump; syncPlaytestTools(); });

function movementForFrame() {
  const held = [...pointers.values()];
  const left = keys.has('KeyA') || held.includes('left');
  const right = keys.has('KeyD') || held.includes('right');
  return Number(right) - Number(left);
}

function simulateFrame(now, movement) {
  const gateWasOpen = state.opened;
  const gateTime = state.gateTime;
  const exitWasOpen = state.exitOpen;
  const wasPressing = state.pressing;
  const speedBefore = state.boost.speed;
  const jumpBefore = state.boost.jump;
  const rocketBefore = state.rocket;
  const burnerWasOff = state.elapsed === 0 || !burnerActive(state);
  const finishWasBlocked = state.finishBlocked;
  const advances = !state.choices;
  if (playtest && advances) playtest.frames++;
  captureReplayAction(movement + 1 + (jump ? 3 : 0), now, advances);
  const outcome = tick(state, movement, jump, replayStep);
  if (advances) captureTasGhost();
  if (challenge?.tas && checkRunDeadline(now)) return;
  if (state.mineCues.length) for (const cue of new Set(state.mineCues)) playCue(cue);
  if (state.finishBlocked && !finishWasBlocked) report('Collect every Finish key first.');
  if (state.room.burner && burnerWasOff && burnerActive(state)) playCue('burner');
  if (state.boost.speed > speedBefore) report('Speed boost');
  if (state.boost.jump > jumpBefore) report('Jump boost');
  if (state.rocket && !rocketBefore) report('Rocket ready');
  if (gateWasOpen !== state.opened) playCue(!state.opened && (state.room.timed || state.room.gateDuration || state.room.plate) ? 'close' : 'switch');
  if (state.room.exitGate && !state.opened && state.pressing && !wasPressing) report('Switch has no power.');
  if (exitWasOpen !== state.exitOpen) playCue(state.exitOpen ? 'switch' : 'close');
  if (gateTime > 0.45 && state.gateTime <= 0.45 && state.gateTime > 0) playCue('warning');
  jump = false;
  if (state.lockFeedback) {
    if (gateWasOpen === state.opened) playCue(state.lockInput.length ? 'switch' : 'close');
    report(state.lockFeedback);
    state.lockFeedback = '';
  }
  if (outcome === 'fall' || outcome === 'hazard' || outcome === 'finishDestroyed') startDeathPop(outcome, now);
  if (outcome === 'finish') startExitTransition(now);
}

function checkRunDeadline(now) {
  if (!challenge?.deadline || (challenge.phase !== 'playing' && challenge.phase !== 'between')) return false;
  const elapsed = elapsedTime(now);
  const times = runTimes(challenge, elapsed);
  if (times[challenge.clock === 'igt' ? 'igt' : 'rta'] < challenge.deadline) return false;
  failRun(challenge, elapsed, 'Time limit reached');
  closeSettings();
  state.finished = true;
  clearHeldControls();
  showRunFinish();
  return true;
}

function frame(now) {
  const delta = Math.min(0.05, (now - last) / 1000);
  if (!playtest?.paused) accumulator += delta * (playtest?.speed ?? 1);
  last = now;
  if (playSurface.hidden) {
    accumulator = 0;
    requestAnimationFrame(frame);
    return;
  }
  if (!playback) {
    completeDeathPop(now);
    completeExitTransition(now);
    if ((!deathPop || deathPop.done) && (!exitTransition || exitTransition.done)) checkRunDeadline(now);
  }
  if (frameHold && now >= frameHold.next) {
    frameHold.next = now + controlRepeatInterval;
    if (frameHold.button.disabled || !frameHold.action()) frameHold = null;
  }
  if (playback) {
    accumulator = 0;
    drawReplayView(now);
    requestAnimationFrame(frame);
    return;
  }
  if (!playtest?.paused) repeatResize(playtest ? controlTime() : now);
  while (accumulator >= replayStep) {
    accumulator -= replayStep;
    if (attemptStarted === null || state.finished || settings.open || customLibrary.open || document.hidden) continue;
    simulateFrame(now, movementForFrame());
  }
  syncPlaytestTools();
  if (challenge || !state.finished) updateRunClock(now);
  if (!state.finished) {
    if (!settings.open) captureGhost(now);
  }
  if (status.textContent && now > messageUntil) status.textContent = '';
  updateGateCountdown();
  element('[data-hold="left"]').classList.toggle('pressed', keys.has('KeyA') || [...pointers.values()].includes('left'));
  element('[data-hold="right"]').classList.toggle('pressed', keys.has('KeyD') || [...pointers.values()].includes('right'));
  element('#jump').classList.toggle('pressed', keys.has('Space'));
  draw(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
