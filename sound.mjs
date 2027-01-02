const sprite = {
  death: [0, 0.55],
  switch: [1.65, 0.70],
  warning: [3.05, 0.60],
  close: [4.45, 0.75],
};
const deathPlaybackRate = 0.72;
export const deathPopDelay = 110;
export const deathPopTime = deathPopDelay + Math.ceil(sprite.death[1] / deathPlaybackRate * 1000) + 25;

const music = document.querySelector('#background-music');
const musicControl = document.querySelector('#music-toggle');
const effectsControl = document.querySelector('#effects-toggle');
const tracks = ['music.wav', 'music-2.wav', 'music-3.wav', 'music-4.wav', 'music-5.wav'];
const trackVolumes = [0.23, 0.10, 0.075, 0.12, 0.11];
const availableTracks = new Set();
let levelIndex = 0;
let activeTrack = null;
let context;
let cues;
let burnerSound;
let started = false;
const available = { music: false, effects: false };

function preference(control, key) {
  try { control.checked = localStorage.getItem(key) !== 'off'; } catch { /* Use the default. */ }
  control.addEventListener('change', () => {
    try { localStorage.setItem(key, control.checked ? 'on' : 'off'); } catch { /* Storage may be unavailable. */ }
  });
}

preference(musicControl, 'sizable-music');
preference(effectsControl, 'sizable-effects');
music.volume = 0.23;

function syncMusic() {
  if (activeTrack && musicControl.checked) music.play().catch(() => {});
  else music.pause();
}

export function selectLevelMusic(index) {
  levelIndex = index;
  const chosen = tracks[index % tracks.length];
  const fallback = tracks.find(track => availableTracks.has(track));
  const next = availableTracks.has(chosen) ? chosen : fallback;
  if (!next || next === activeTrack) return;
  activeTrack = next;
  music.volume = trackVolumes[tracks.indexOf(next)];
  music.src = `./audio/${next}`;
  if (started) syncMusic();
}

Promise.all(tracks.map(async file => {
  try {
    if ((await fetch(`./audio/${file}`, { method: 'HEAD' })).ok) availableTracks.add(file);
  } catch { /* A missing track falls back to an available loop. */ }
})).then(() => {
  available.music = availableTracks.size > 0;
  musicControl.parentElement.hidden = !available.music;
  selectLevelMusic(levelIndex);
});

fetch('./audio/cues.wav', { method: 'HEAD' })
  .then(response => {
    available.effects = response.ok;
    effectsControl.parentElement.hidden = !response.ok;
  })
  .catch(() => {});

function unlock() {
  if (!started && (available.music || available.effects)) {
    started = true;
    syncMusic();
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine || !available.effects) return;
    context = new AudioEngine();
    fetch('./audio/cues.wav')
      .then(response => {
        if (!response.ok) throw Error('Sound effects are unavailable');
        return response.arrayBuffer();
      })
      .then(bytes => context.decodeAudioData(bytes))
      .then(decoded => { cues = decoded; })
      .catch(() => {});
  }
  if (context?.state === 'suspended') context.resume().catch(() => {});
}

musicControl.addEventListener('change', syncMusic);
window.addEventListener('pointerdown', unlock);
window.addEventListener('pointerup', unlock);
window.addEventListener('keydown', unlock);

function playBurner() {
  if (!burnerSound) {
    const duration = 0.88;
    const sampleRate = context.sampleRate;
    const length = Math.floor(sampleRate * duration);
    burnerSound = context.createBuffer(1, length, sampleRate);
    const samples = burnerSound.getChannelData(0);
    const smoothing = 1 - Math.exp(-2 * Math.PI * 420 / sampleRate);
    let filteredNoise = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const noise = Math.random() * 2 - 1;
      filteredNoise += (noise - filteredNoise) * smoothing;
      const fadeIn = Math.min(1, t / 0.16);
      const fadeOut = Math.min(1, (length - 1 - i) / (sampleRate * 0.30));
      const envelope = Math.sin(fadeIn * Math.PI / 2) * Math.sin(fadeOut * Math.PI / 2);
      samples[i] = filteredNoise * envelope * 0.16;
    }
  }
  const source = context.createBufferSource();
  source.buffer = burnerSound;
  source.connect(context.destination);
  source.onended = () => source.disconnect();
  source.start();
}

function playMineCue(blast) {
  const now = context.currentTime;
  const duration = blast ? 0.24 : 0.075;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = blast ? 'triangle' : 'sine';
  oscillator.frequency.setValueAtTime(blast ? 122 : 510, now);
  oscillator.frequency.exponentialRampToValueAtTime(blast ? 38 : 380, now + duration);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(blast ? 0.19 : 0.075, now + 0.009);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  oscillator.start(now);
  oscillator.stop(now + duration);
}

function playExitFanfare() {
  const now = context.currentTime;
  const chords = [
    { offset: 0, duration: 0.18, level: 0.075, notes: [293.66, 440] },
    { offset: 0.16, duration: 0.19, level: 0.075, notes: [392, 493.88] },
    { offset: 0.33, duration: 0.79, level: 0.085, notes: [293.66, 369.99, 440, 587.33] },
    { offset: 0.36, duration: 0.54, level: 0.038, notes: [880], wave: 'sine' },
  ];
  for (const { offset, duration, level, notes, wave = 'triangle' } of chords) {
    const start = now + offset;
    const end = start + duration;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(level, start + 0.027);
    gain.gain.exponentialRampToValueAtTime(0.001, end - 0.025);
    gain.gain.linearRampToValueAtTime(0, end);
    gain.connect(context.destination);
    for (const [index, frequency] of notes.entries()) {
      const voice = context.createOscillator();
      voice.type = wave;
      voice.frequency.setValueAtTime(frequency, start);
      voice.connect(gain);
      voice.onended = () => {
        voice.disconnect();
        if (index === notes.length - 1) gain.disconnect();
      };
      voice.start(start);
      voice.stop(end);
    }
  }
}

export function playCue(name, delay = 0) {
  if (!effectsControl.checked || context?.state !== 'running') return;
  if (name === 'mineFuse' || name === 'mineBlast') {
    playMineCue(name === 'mineBlast');
    return;
  }
  if (name === 'exit') {
    playExitFanfare();
    return;
  }
  if (name === 'burner') {
    playBurner();
    return;
  }
  if (!cues || !sprite[name]) return;
  const [start, duration] = sprite[name];
  if (start >= cues.duration) return;
  const source = context.createBufferSource();
  const gain = context.createGain();
  const now = context.currentTime + delay;
  const sampleLength = Math.min(duration, cues.duration - start);
  const rate = name === 'death' ? deathPlaybackRate : 1;
  const length = sampleLength / rate;
  source.buffer = cues;
  source.playbackRate.value = rate;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.58, now + 0.008);
  gain.gain.setValueAtTime(0.58, now + Math.max(0.008, length - 0.025));
  gain.gain.linearRampToValueAtTime(0, now + length);
  source.connect(gain).connect(context.destination);
  source.onended = () => { source.disconnect(); gain.disconnect(); };
  source.start(now, start, sampleLength);
}
