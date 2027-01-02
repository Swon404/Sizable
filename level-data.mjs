import { cell, roomHeight } from './rooms.mjs';

export const rows = roomHeight / cell;
export const formatVersion = 2;
export const draftStoragePrefix = 'sizable:draft:';
export const maxFileSize = 2_000_000;
export const maxRooms = 12;
export const circuitSymbols = ['◇', '○', '△', '□', '☆', '＋', '×', '⬡'];
export const objects = {
  spawn: { label: 'Start', group: 'Room', color: '#08d9e7', size: [2, 2], marker: 'S', fixed: true },
  flag: { label: 'Exit portal', group: 'Room', color: '#67ffc0', size: [2, 2], marker: 'F', fixed: true },
  stone: { label: 'Stone', group: 'Terrain', color: '#52618a', size: [1, 1] },
  special: { label: 'Resize-through block', group: 'Terrain', color: '#ffc155', size: [2, 2], marker: '▨' },
  updraft: { label: 'Updraft', group: 'Terrain', color: '#83def9', size: [3, 10], marker: '⇈', lift: 1600 },
  lowGravity: { label: 'Low gravity', group: 'Terrain', color: '#aa8dff', size: [8, 8], marker: '↓' },
  gravityPad: { label: 'Gravity flip switch', group: 'Switches', color: '#cdb8ff', size: [2, 1], marker: 'G', singleRow: true },
  quadSpike: { label: 'Four-way spikes', group: 'Hazards', color: '#ff6b84', size: [1, 1], marker: '+', fixed: true },
  ceilingSpikes: { label: 'Ceiling spikes', group: 'Hazards', color: '#ff4267', size: [2, 1], marker: 'v', singleRow: true },
  spikes: { label: 'Spikes', group: 'Hazards', color: '#ff4267', size: [2, 1], marker: '▲' },
  mine: { label: 'Land mine', group: 'Hazards', color: '#ff9f63', size: [1, 1], marker: '*', fixed: true, delay: 0.95, reach: 0 },
  lava: { label: 'Lava', group: 'Hazards', color: '#ff733e', size: [4, 1], marker: '~' },
  shootingStar: { label: 'Shooting star', group: 'Hazards', color: '#ffcf77', size: [1, 1], marker: '*', fixed: true, seekSpeed: 110 },
  fireball: { label: 'Fireball', group: 'Hazards', color: '#ff974e', size: [1, 1], marker: '*', fixed: true, travelX: 4, travelY: 0, period: 3 },
  oneWay: { label: 'One-way platform', group: 'Terrain', color: '#9bf0d1', size: [3, 1], marker: '↑', singleRow: true },
  phasePlatform: { label: 'Phase platform', group: 'Terrain', color: '#76efbc', size: [4, 1], marker: '◌', singleRow: true, solidFor: 1.4, awayFor: 1, offset: 0 },
  honey: { label: 'Honey zone', group: 'Terrain', color: '#e9a945', size: [5, 3], marker: '~' },
  mirror: { label: 'Mirror zone', group: 'Terrain', color: '#db9def', size: [6, 5], marker: 'M' },
  key: { label: 'Route key', group: 'Pickups', color: '#ffe27b', size: [1, 1], marker: 'K', fixed: true, channel: 1 },
  finishKey: { label: 'Finish key', group: 'Pickups', color: '#a5ffda', size: [1, 1], marker: 'F', fixed: true },
  keyGate: { label: 'Key gate', group: 'Gates', color: '#ffe27b', size: [2, 8], marker: 'K', channel: 1 },
  slime: { label: 'Bouncy slime', group: 'Terrain', color: '#97ef54', size: [4, 1], marker: 'S', singleRow: true },
  ice: { label: 'Ice', group: 'Terrain', color: '#8deeff', size: [4, 1], marker: '◇', singleRow: true },
  conveyor: { label: 'Conveyor belt', group: 'Terrain', color: '#ffbf76', size: [4, 1], marker: '→', singleRow: true, velocity: 150 },
  spring: { label: 'Spring pad', group: 'Terrain', color: '#ff8fe1', size: [2, 1], marker: '↑', impulse: 720 },
  moving: { label: 'Moving platform', group: 'Terrain', color: '#5fbdff', size: [4, 1], marker: '↔', travelX: 4, travelY: 0, period: 3 },
  portal: { label: 'Portal', group: 'Terrain', color: '#c298ff', size: [2, 2], fixed: true, pair: 1 },
  rocketPanel: { label: 'Rocket panel', group: 'Terrain', color: '#f4c681', size: [4, 1], marker: 'R', singleRow: true },
  rocketPickup: { label: 'Rocket', group: 'Pickups', color: '#ffe078', size: [1, 1], marker: 'R', fixed: true },
  burner: { label: 'Burner', group: 'Hazards', color: '#ff9269', size: [3, 3], marker: '♨' },
  speedPickup: { label: 'Speed boost', group: 'Pickups', color: '#25e7f1', size: [1, 1], marker: '»', fixed: true, duration: 4 },
  jumpPickup: { label: 'Jump boost', group: 'Pickups', color: '#87f986', size: [1, 1], marker: '↑', fixed: true, duration: 4 },
  log: { label: 'Falling log', group: 'Hazards', color: '#c37f57', size: [4, 2], marker: '≋', delay: 0.65 },
  oneWaySand: { label: 'One-way quicksand', group: 'Hazards', color: '#b5be73', size: [4, 1], marker: '^', delay: 0.45, recovery: 1.55, singleRow: true },
  sand: { label: 'Quicksand', group: 'Hazards', color: '#d7a44d', size: [4, 1], marker: '⋯', delay: 0.45, recovery: 1.55, singleRow: true },
  movable: { label: 'Crate', group: 'Cargo', color: '#92d4f5', size: [2, 2], marker: '↔', fixed: true },
  plate: { label: 'Crate plate', group: 'Cargo', color: '#ffbe52', size: [2, 1], marker: '▁' },
  cargoGate: { label: 'Cargo gate', group: 'Cargo', color: '#ffda73', size: [2, 8], marker: 'C' },
  button: { label: 'Ceiling button', group: 'Switches', color: '#ff7b92', size: [2, 1], marker: '▼' },
  floorButton: { label: 'Floor button', group: 'Switches', color: '#ff7b92', size: [2, 1], marker: '▲' },
  toggle: { label: 'Red/blue switch', group: 'Switches', color: '#fd7996', size: [2, 1], marker: '↺' },
  timed: { label: 'Timed floor switch', group: 'Switches', color: '#ffc96e', size: [2, 1], marker: 'T', duration: 5 },
  circuitSwitch: { label: 'Circuit switch', group: 'Switches', color: '#ff9eaa', size: [2, 1], marker: '◇' },
  clue: { label: 'Clue plate', group: 'Switches', color: '#d4a55b', size: [3, 1], marker: '?', fixed: true, text: 'Write your clue here.' },
  gate: { label: 'Red gate', group: 'Gates', color: '#ff4267', size: [2, 8], marker: 'R' },
  redPlatform: { label: 'Red platform', group: 'Gates', color: '#ff5374', size: [4, 1], marker: 'R' },
  blue: { label: 'Blue gate or platform', group: 'Gates', color: '#669aff', size: [2, 8], marker: 'B' },
  shapeGate: { label: 'Shape gate', group: 'Gates', color: '#d5a3ff', size: [2, 8], marker: '▣', axis: 'w', sizeCells: 3 },
  jumpGate: { label: 'Jump boost gate', group: 'Gates', color: '#89f7a1', size: [2, 8], marker: '^' },
  speedGate: { label: 'Speed gate', group: 'Gates', color: '#25e7f1', size: [2, 8], marker: '»' },
  exitGate: { label: 'Timed exit gate', group: 'Gates', color: '#ffc96e', size: [2, 8], marker: 'T' },
};

export function makeObject(type, x, y, w = objects[type].size[0], h = objects[type].size[1]) {
  const spec = objects[type];
  const result = { type, x, y, w, h };
  for (const field of ['delay', 'recovery', 'duration', 'text', 'travelX', 'travelY', 'period', 'pair', 'impulse', 'velocity', 'axis', 'sizeCells', 'lift', 'solidFor', 'awayFor', 'offset', 'channel', 'reach', 'seekSpeed']) {
    if (spec[field] !== undefined) result[field] = spec[field];
  }
  return result;
}

export function blankRoom(number = 1) {
  return {
    name: 'Room ' + number, hint: '', columns: 54, gateDuration: 0,
    objects: [makeObject('stone', 0, 0, 54, 1), makeObject('stone', 0, 22, 54, 3),
      makeObject('spawn', 4, 20), makeObject('flag', 48, 20)],
  };
}

function requireValid(value, message) {
  if (!value) throw new Error(message);
}

const inRange = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const seconds = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;

export function readLevel(value) {
  requireValid(value && (value.version === 1 || value.version === formatVersion) && typeof value.name === 'string' && value.name.trim() &&
    value.name.length <= 72 && Array.isArray(value.rooms) && inRange(value.rooms.length, 1, maxRooms), 'Choose a Sizable level JSON file.');
  requireValid(value.version === 1 || value.hitboxes === undefined || ['legacy', 'forgiving'].includes(value.hitboxes), 'Choose a supported hitbox profile.');
  return {
    version: value.version, name: value.name.trim(), hitboxes: value.version === 1 ? 'legacy' : value.hitboxes ?? 'forgiving',
    ...(typeof value.source === 'string' && value.source.length <= 150 ? { source: value.source } : {}),
    rooms: value.rooms.map((room, index) => {
      const label = 'Room ' + (index + 1);
      requireValid(room && typeof room.name === 'string' && room.name.length <= 60 &&
        typeof room.hint === 'string' && room.hint.length <= 180 && inRange(room.columns, 18, 120) &&
        seconds(room.gateDuration, 0, 120) && Array.isArray(room.objects) && room.objects.length <= 500,
        label + ' has invalid settings.');
      const items = room.objects.map(item => {
        const type = item?.type === 'homingStar' ? 'shootingStar' : item?.type;
        const spec = item && Object.hasOwn(objects, type) && objects[type];
        requireValid(spec && inRange(item.x, 0, room.columns - 1) && inRange(item.y, 0, rows - 1) &&
          inRange(item.w, 1, room.columns - item.x) && inRange(item.h, 1, rows - item.y) &&
          (!spec.fixed || item.w === spec.size[0] && item.h === spec.size[1]) &&
          (!spec.singleRow || item.h === 1), label + ' contains an object outside the grid or with an invalid size.');
        requireValid(value.version !== 1 || !item.type.endsWith('Pickup'), label + ' needs an updated copy to use pickups.');
        const result = makeObject(type, item.x, item.y, item.w, item.h);
        for (const field of ['delay', 'recovery', 'duration']) {
          if (spec[field] === undefined) continue;
          requireValid(seconds(item[field], 0.05, 120), label + ' has an invalid timer.');
          result[field] = item[field];
        }
        if (type === 'shootingStar') {
          requireValid(inRange(item.seekSpeed, 20, 400), label + ' has an invalid shooting speed.');
          result.seekSpeed = item.seekSpeed;
        }
        if (item.type === 'mine') {
          requireValid(inRange(item.reach, 0, 8), label + ' has an invalid blast size.');
          result.reach = item.reach;
        }
        if (spec.channel !== undefined) {
          requireValid(inRange(item.channel, 1, 8), label + ' has an invalid key channel.');
          result.channel = item.channel;
        }
        if (item.type === 'phasePlatform') {
          requireValid(seconds(item.solidFor, 0.3, 12) && seconds(item.awayFor, 0.3, 12) &&
            seconds(item.offset, 0, 24), label + ' has an invalid phase cycle.');
          Object.assign(result, { solidFor: item.solidFor, awayFor: item.awayFor, offset: item.offset });
        }
        if (item.type === 'updraft') {
          requireValid(inRange(item.lift, 1100, 2400), label + ' has an invalid lift strength.');
          result.lift = item.lift;
        }
        if (item.type === 'shapeGate') {
          requireValid(['w', 'h'].includes(item.axis) && inRange(item.sizeCells, 1, 14), label + ' has an invalid shape requirement.');
          Object.assign(result, { axis: item.axis, sizeCells: item.sizeCells });
        }
        if (item.type === 'conveyor') {
          requireValid(inRange(Math.abs(item.velocity), 30, 280) && typeof item.velocity === 'number', label + ' has an invalid belt speed.');
          result.velocity = item.velocity;
        }
        if (item.type === 'spring') {
          requireValid(inRange(item.impulse, 400, 850), label + ' has an invalid spring strength.');
          result.impulse = item.impulse;
        }
        if (spec.period !== undefined) {
          requireValid(inRange(item.travelX, -120, 120) && inRange(item.travelY, -rows, rows) &&
            seconds(item.period, 0.75, 60), label + ' has invalid movement settings.');
          Object.assign(result, { travelX: item.travelX, travelY: item.travelY, period: item.period });
        }
        if (item.type === 'portal') {
          requireValid(inRange(item.pair, 1, 24), label + ' has an invalid portal pair number.');
          result.pair = item.pair;
        }
        if (item.type === 'circuitSwitch') {
          requireValid(inRange(item.order, 1, circuitSymbols.length), label + ' has an invalid circuit order.');
          requireValid(inRange(item.symbol, 0, circuitSymbols.length - 1), label + ' has an invalid circuit symbol.');
          result.order = item.order;
          result.symbol = item.symbol;
        }
        if (item.type === 'clue') {
          requireValid(typeof item.text === 'string' && item.text.length <= 180, label + ' has an invalid clue.');
          result.text = item.text;
        }
        return result;
      });
      return { name: room.name.trim() || label, hint: room.hint, columns: room.columns, gateDuration: room.gateDuration, objects: items };
    }),
  };
}

const rect = ({ x, y, w, h }) => ({ x: x * cell, y: y * cell, w: w * cell, h: h * cell });

function playableRoom(room) {
  const of = type => room.objects.filter(item => item.type === type);
  const one = type => {
    const items = of(type);
    requireValid(items.length <= 1, room.name + ' can have one ' + objects[type].label.toLowerCase() + '.');
    return items[0];
  };
  const fail = (check, message) => requireValid(check, room.name + ' — ' + message);
  const spawn = one('spawn');
  const flag = one('flag');
  fail(spawn && flag, 'Place a start and a finish.');
  const moving = of('moving');
  const fireballs = of('fireball');
  const portals = of('portal');
  const motion = item => ({ ...rect(item), travelX: item.travelX * cell, travelY: item.travelY * cell, period: item.period });
  const roomData = { name: room.name, width: room.columns * cell, instruction: room.hint,
    spawn: { x: (spawn.x + spawn.w / 2) * cell, y: (spawn.y + spawn.h) * cell }, flag: rect(flag),
    shootingStars: of('shootingStar').map(item => ({ ...rect(item), seekSpeed: item.seekSpeed })),
    mines: of('mine').map(item => ({ ...rect(item), delay: item.delay, reach: item.reach })),
    stone: of('stone').map(rect), spikes: of('spikes').map(rect), lava: of('lava').map(rect),
    fireballs: fireballs.map(motion), portals: portals.map(item => ({ ...rect(item), pair: item.pair })),
    redPlatforms: of('redPlatform').map(rect), lowGravity: of('lowGravity').map(rect),
    pickups: ['speed', 'jump', 'rocket'].flatMap(kind => of(kind + 'Pickup').map(item => ({
      ...rect(item), kind, duration: item.duration,
    }))),
    rocketPanels: of('rocketPanel').map(rect),
    ceilingSpikes: of('ceilingSpikes').map(rect), gravityPads: of('gravityPad').map(rect),
    mirrors: of('mirror').map(rect),
    slime: of('slime').map(rect),
    ice: of('ice').map(rect), honey: of('honey').map(rect), quadSpikes: of('quadSpike').map(rect),
    keys: [...of('key').map(item => ({ ...rect(item), channel: item.channel })),
      ...of('finishKey').map(item => ({ ...rect(item), finish: true }))],
    keyGates: of('keyGate').map(item => ({ ...rect(item), channel: item.channel })),
    phasePlatforms: of('phasePlatform').map(({ solidFor, awayFor, offset, ...item }) => ({ ...rect(item), solidFor, awayFor, offset })),
    updrafts: of('updraft').map(item => ({ ...rect(item), lift: item.lift })),
    shapeGates: of('shapeGate').map(item => ({ ...rect(item), axis: item.axis, size: item.sizeCells * cell })),
    jumpGates: of('jumpGate').map(rect),
    speedGates: of('speedGate').map(rect),
    conveyors: of('conveyor').map(item => ({ ...rect(item), velocity: item.velocity })),
    oneWays: of('oneWay').map(rect),
    springs: of('spring').map(item => ({ ...rect(item), impulse: item.impulse })),
    platforms: [...of('log').map(item => ({ ...rect(item), kind: 'log', delay: item.delay })),
      ...moving.map(item => ({ ...motion(item), kind: 'moving' }))],
  };
  for (const item of [...moving, ...fireballs]) {
    const x = item.x + item.travelX;
    const y = item.y + item.travelY;
    fail(inRange(x, 0, room.columns - item.w) && inRange(y, 0, rows - item.h), 'A moving object ends outside the room.');
    fail(Math.hypot(item.travelX, item.travelY) * cell * Math.PI / item.period <= 520, 'Increase the cycle time for this travel distance.');
  }
  for (const number of new Set(portals.map(item => item.pair))) {
    fail(portals.filter(item => item.pair === number).length === 2, 'Portal pair ' + number + ' needs two endpoints.');
  }
  for (const type of ['special', 'burner', 'movable', 'plate', 'cargoGate', 'toggle', 'exitGate']) {
    const item = one(type);
    if (item) roomData[type] = rect(item);
  }
  const [firstGate, ...moreGates] = of('gate').map(rect);
  if (firstGate) roomData.gate = firstGate;
  roomData.redPlatforms.push(...moreGates);
  if (of('blue').length) roomData.blue = of('blue').map(rect);
  for (const item of [...of('sand'), ...of('oneWaySand')]) {
    for (let x = item.x; x < item.x + item.w; x++) {
      roomData.platforms.push({ ...rect({ ...item, x, w: 1 }), kind: item.type, delay: item.delay, recovery: item.recovery });
    }
  }
  const ceiling = one('button');
  const floor = one('floorButton');
  const timed = one('timed');
  fail(!(ceiling && floor), 'Choose one ceiling or floor button in this room.');
  if (ceiling || floor) roomData.button = rect(ceiling || floor);
  if (floor) roomData.buttonSide = 'floor';
  if (timed) roomData.timed = { ...rect(timed), duration: timed.duration };
  if (room.gateDuration) roomData.gateDuration = room.gateDuration;
  if (roomData.special) fail(floor, 'Pair the resize-through block with a floor button.');
  fail(!roomData.plate || roomData.movable, 'Add a crate to hold down the plate.');
  fail(!roomData.cargoGate || roomData.plate, 'A cargo gate needs a crate plate.');
  for (const gate of roomData.keyGates) fail(roomData.keys.some(key => key.channel === gate.channel), 'Each key gate needs a route key on its channel.');
  for (const key of roomData.keys) fail(key.finish || roomData.keyGates.some(gate => gate.channel === key.channel), 'Each route key needs a gate on its channel.');
  fail(!roomData.rocketPanels.length || of('rocketPickup').length, 'A rocket panel needs a rocket pickup in this room.');
  fail(!roomData.jumpGates.length || of('jumpPickup').length, 'A jump gate needs a jump boost in this room.');
  fail(!roomData.speedGates.length || of('speedPickup').length, 'A speed gate needs a speed boost in this room.');
  const switches = of('circuitSwitch').sort((a, b) => a.order - b.order);
  const clues = of('clue');
  if (switches.length) {
    fail(roomData.plate && !roomData.cargoGate, 'A circuit uses its crate plate to power the main gates.');
    fail(new Set(switches.map(item => item.symbol)).size === switches.length, 'Give each circuit switch a different symbol.');
    fail(switches.length >= 2 && switches.every((item, index) => item.order === index + 1),
      'Number the circuit switches once each, starting at 1.');
    roomData.circuit = {
      switches: switches.map(item => ({ ...rect(item), symbol: circuitSymbols[item.symbol] })),
      order: switches.map(item => circuitSymbols[item.symbol]),
      clues: clues.map(item => ({ x: (item.x + item.w / 2) * cell, y: item.y * cell, text: item.text })),
    };
  }
  fail(!clues.length || switches.length, 'Clue plates belong to a switch circuit.');
  const drivers = [roomData.button, roomData.toggle, roomData.plate && !roomData.cargoGate, timed && !roomData.exitGate].filter(Boolean);
  fail(drivers.length <= 1, 'Choose one route controller. Use a separate cargo gate or timed exit to combine controls.');
  const routeBlocks = roomData.gate || roomData.blue || roomData.redPlatforms.length;
  fail(!routeBlocks || drivers.length, 'Add a control for the red or blue blocks.');
  fail(!roomData.exitGate || timed && drivers.length, 'A timed exit needs a timed pad and a separate route controller.');
  fail(!roomData.gateDuration || (roomData.button || roomData.toggle) && !timed,
    'The route countdown applies to a ceiling, floor, or red/blue button on its own.');
  const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  fail(!roomData.stone.some(block => overlaps(rect(spawn), block)), 'The start overlaps stone.');
  fail(!roomData.stone.some(block => overlaps(rect(flag), block)), 'The finish overlaps stone.');
  for (const [index, star] of roomData.shootingStars.entries()) {
    fail(!roomData.stone.some(block => overlaps(star, block)), 'Move each shooting star out of the stone.');
    fail(!roomData.shootingStars.slice(0, index).some(other => overlaps(star, other)), 'Place each shooting star in a separate cell.');
  }
  return roomData;
}

export function readPublishedLevels(value) {
  requireValid(Array.isArray(value), 'The public catalogue is invalid.');
  const identities = new Set();
  return value.map(entry => {
    requireValid(entry && typeof entry.id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.id) &&
      entry.id.length <= 60 && Number.isSafeInteger(entry.revision) && entry.revision > 0 &&
      typeof entry.author === 'string' && entry.author.trim() && entry.author.length <= 72,
      'A public level has invalid release details.');
    const identity = entry.id + ':' + entry.revision;
    requireValid(!identities.has(identity), 'Duplicate public level revision.');
    identities.add(identity);
    const level = readLevel(entry.level);
    compileLevel(level);
    return { id: entry.id, revision: entry.revision, author: entry.author.trim(), level };
  });
}

export function savedDrafts(storage) {
  const drafts = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith(draftStoragePrefix)) continue;
    try {
      const value = JSON.parse(storage.getItem(key));
      if (key === draftStoragePrefix + value.id && typeof value.revision === 'string') {
        drafts.push({ ...value, level: readLevel(value.level) });
      }
    } catch { /* Other drafts remain visible if one entry is damaged. */ }
  }
  return drafts;
}

export function compileLevel(value, roomIndex = null) {
  const level = readLevel(value);
  const rules = { hitboxes: level.hitboxes };
  if (roomIndex !== null) {
    requireValid(inRange(roomIndex, 0, level.rooms.length - 1), 'Choose a room to test.');
    const room = playableRoom(level.rooms[roomIndex]);
    return { ...rules, name: level.name + ' / ' + room.name, sections: [room] };
  }
  return { ...rules, name: level.name, sections: level.rooms.map(playableRoom) };
}
