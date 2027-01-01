export const campaignFormat = 'sizable-campaign';
export const campaignVersion = 1;

export const singleObjects = {
  flag: 'flag', gate: 'gate', exitGate: 'exitGate', cargoGate: 'cargoGate', special: 'special',
  movable: 'movable', plate: 'plate', toggle: 'toggle', timed: 'timed', burner: 'burner',
};
export const groupedObjects = {
  stone: 'stone', spikes: 'spikes', redPlatforms: 'redPlatform', blue: 'blue', lowGravity: 'lowGravity',
  jumpGates: 'jumpGate', speedGates: 'speedGate', keyGates: 'keyGate', lava: 'lava', portals: 'portal',
  fireballs: 'fireball', springs: 'spring', shapeGates: 'shapeGate', oneWays: 'oneWay', conveyors: 'conveyor',
  updrafts: 'updraft', quadSpikes: 'quadSpike', phasePlatforms: 'phasePlatform', rocketPanels: 'rocketPanel',
  honey: 'honey', ice: 'ice', gravityPads: 'gravityPad', mirrors: 'mirror', ceilingSpikes: 'ceilingSpikes',
  shootingStars: 'shootingStar', mines: 'mine', slime: 'slime',
};
const mixedGroups = new Set(['blue', 'lowGravity']);
export const eitherShape = key => mixedGroups.has(key);
export const campaignId = index => String(index + 1).padStart(3, '0');
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const number = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const text = (value, length) => typeof value === 'string' && value.length <= length;
const rect = (value, width) => isObject(value) && number(value.x, 0, width) && number(value.y, 0, 450) &&
  number(value.w, 1, width - value.x + 1e-7) && number(value.h, 1, 450 - value.y + 1e-7);

export function describeLevel(level, label = 'Level') {
  const require = (condition, message) => { if (!condition) throw new Error(label + ' — ' + message); };
  require(isObject(level) && text(level.name, 72) && level.name.trim(), 'Choose a level name.');
  require(level.recordVersion === undefined || Number.isSafeInteger(level.recordVersion) && level.recordVersion >= 1, 'Invalid record version.');
  require(level.recordName === undefined || text(level.recordName, 72) && level.recordName.trim(), 'Invalid record name.');
  require(level.bonus === undefined || typeof level.bonus === 'boolean', 'Invalid Special Level setting.');
  require(level.hitboxes === undefined || ['legacy', 'forgiving'].includes(level.hitboxes), 'Invalid hitbox setting.');
  require(level.sectionLabel === undefined || text(level.sectionLabel, 60), 'Invalid room label.');
  const sections = level.sections ?? [level];
  require(Array.isArray(sections) && sections.length >= 1 && sections.length <= 12, 'Choose between one and twelve rooms.');
  for (const [index, room] of sections.entries()) {
    const check = (condition, message) => require(condition, 'Room ' + (index + 1) + ' — ' + message);
    check(isObject(room) && text(room.name, 72), 'Choose a room name.');
    const width = room.width ?? 972;
    check(Number.isInteger(width / 18) && number(width, 324, 2160), 'Invalid room width.');
    check(isObject(room.spawn) && number(room.spawn.x, 18, width - 18) && number(room.spawn.y, 36, 450), 'Place a start inside the room.');
    check(rect(room.flag, width), 'Place a finish inside the room.');
    check(Array.isArray(room.stone), 'Terrain must be an array.');
    check(room.instruction === undefined || text(room.instruction, 180), 'Invalid creator note.');
    check(room.gateDuration === undefined || number(room.gateDuration, 0, 120), 'Invalid route countdown.');
    check(room.buttonSide === undefined || room.buttonSide === 'floor', 'Invalid button orientation.');

    const bounds = (item, key) => check(rect(item, width), 'Invalid ' + key + ' bounds.');
    for (const key of [...Object.keys(singleObjects), 'button']) {
      if (room[key] !== undefined) bounds(room[key], key);
    }
    for (const key of [...Object.keys(groupedObjects), 'platforms', 'pickups', 'keys']) {
      if (room[key] === undefined) continue;
      const items = eitherShape(key) && !Array.isArray(room[key]) ? [room[key]] : room[key];
      check(Array.isArray(items) && items.length <= 500, 'Invalid ' + key + ' list.');
      for (const item of items) bounds(item, key);
    }
    const overlaps = (a, b) => a.x < b.x + b.w - 1e-7 && a.x + a.w > b.x + 1e-7 &&
      a.y < b.y + b.h - 1e-7 && a.y + a.h > b.y + 1e-7;
    check(!room.stone.some(block => overlaps(block, { x: room.spawn.x - 18, y: room.spawn.y - 36, w: 36, h: 36 })), 'The start overlaps stone.');
    const motion = object => number(object.travelX, -width, width) && number(object.travelY, -450, 450) &&
      number(object.period, 0.1, 120) && rect({ ...object, x: object.x + object.travelX, y: object.y + object.travelY }, width);
    check(!room.timed || number(room.timed.duration, 0.05, 120), 'Invalid timed switch duration.');
    check((room.platforms ?? []).every(item => item.kind === 'moving' ? motion(item) :
      ['log', 'sand', 'oneWaySand'].includes(item.kind) && number(item.delay, 0.05, 120) &&
        (item.kind === 'log' || number(item.recovery, 0.05, 120))), 'Invalid platform settings.');
    check((room.pickups ?? []).every(item => item.kind === 'rocket' ||
      ['jump', 'speed'].includes(item.kind) && number(item.duration, 0.05, 120)), 'Invalid pickup settings.');
    check((room.fireballs ?? []).every(motion), 'Invalid fireball movement.');
    check((room.shootingStars ?? []).every((star, i, stars) => star.w === 18 && star.h === 18 && number(star.seekSpeed, 20, 400) &&
      !room.stone.some(block => overlaps(star, block)) && !stars.slice(0, i).some(other => overlaps(star, other))), 'Invalid shooting star placement or speed.');
    check((room.mines ?? []).every(item => number(item.delay, 0.05, 120) && Number.isInteger(item.reach) && number(item.reach, 0, 8)), 'Invalid mine settings.');
    check((room.shapeGates ?? []).every(item => ['w', 'h'].includes(item.axis) && number(item.size, 18, 252)), 'Invalid shape gate settings.');
    check((room.phasePlatforms ?? []).every(item => number(item.solidFor, 0.05, 120) &&
      number(item.awayFor, 0.05, 120) && number(item.offset, 0, 120)), 'Invalid phase platform settings.');
    for (const [key, field, min, max] of [['conveyors', 'velocity', -280, 280], ['springs', 'impulse', 400, 850],
      ['updrafts', 'lift', 1100, 2400], ['keyGates', 'channel', 1, 8]]) {
      check((room[key] ?? []).every(item => number(item[field], min, max)), 'Invalid ' + key + ' settings.');
    }
    check((room.keys ?? []).every(key => key.finish === true || Number.isInteger(key.channel) && number(key.channel, 1, 8)), 'Invalid key settings.');
    check((room.portals ?? []).every((portal, _, portals) => Number.isInteger(portal.pair) && number(portal.pair, 1, 24) &&
      portals.filter(other => other.pair === portal.pair).length === 2), 'Each portal needs exactly one partner.');
    const controllers = [room.button, room.toggle, room.plate && !room.cargoGate, room.timed && !room.exitGate].filter(Boolean);
    check(controllers.length <= 1, 'Choose one controller for the main route.');
    check(!(room.gate || room.blue || room.redPlatforms?.length) || controllers.length, 'Add a control for the route gate.');
    check(!room.plate || room.movable, 'Add a crate for the pressure plate.');
    check(!room.cargoGate || room.plate, 'Add a pressure plate for the cargo gate.');
    check(!room.exitGate || room.timed && controllers.length, 'Add a timed switch and a route controller for the timed exit.');
    check(!(room.jumpGates?.length) || room.pickups?.some(item => item.kind === 'jump'), 'Add a jump boost for the jump gate.');
    check(!(room.speedGates?.length) || room.pickups?.some(item => item.kind === 'speed'), 'Add a speed boost for the speed gate.');
    check((room.keyGates ?? []).every(gate => room.keys?.some(key => key.channel === gate.channel)), 'Each key gate needs a matching route key.');
    if (room.circuit !== undefined) {
      const { switches, order, clues } = room.circuit ?? {};
      check(Array.isArray(switches) && switches.length >= 2 && switches.length <= 8 &&
        switches.every(item => rect(item, width) && text(item.symbol, 2)) &&
        Array.isArray(order) && order.length === switches.length && new Set(order).size === order.length &&
        order.every(symbol => switches.some(item => item.symbol === symbol)) &&
        (clues === undefined || Array.isArray(clues) && clues.every(clue => isObject(clue) &&
          number(clue.x, 0, width) && (clue.y === undefined || number(clue.y, 0, 450)) && text(clue.text, 180))), 'Invalid circuit settings.');
    }
  }
  return level;
}

export function readCampaign(value) {
  if (!isObject(value) || value.format !== campaignFormat || value.version !== campaignVersion ||
      !Array.isArray(value.levels) || !value.levels.length || value.levels.length > 9999) {
    throw new Error('Choose a supported Sizable campaign file.');
  }
  const records = new Set();
  value.levels.forEach((entry, index) => {
    if (!isObject(entry) || entry.id !== campaignId(index) ||
        (entry.base !== undefined && !/^[0-9]+-[0-9a-f]{8}$/.test(entry.base))) {
      throw new Error('Invalid campaign slot ' + (index + 1) + '. Keep all slots in order.');
    }
    describeLevel(entry.level, 'Level ' + (index + 1));
    const identity = entry.level.recordName ?? entry.level.name;
    if (records.has(identity)) throw new Error('Level ' + (index + 1) + ' shares its record name with another slot.');
    records.add(identity);
  });
  return value;
}

export function makeCampaign(levels) {
  return { format: campaignFormat, version: campaignVersion, levels };
}

const sorted = value => Array.isArray(value) ? value.map(sorted) : isObject(value) ?
  Object.fromEntries(Object.keys(value).sort().map(key => [key, sorted(value[key])])) : value;
export const canonical = value => JSON.stringify(sorted(value));

// A change marker for stale exports. It is not used for security.
export function campaignFingerprint(level) {
  const data = canonical(level);
  let hash = 2166136261;
  for (let i = 0; i < data.length; i++) hash = Math.imul(hash ^ data.charCodeAt(i), 16777619);
  return data.length + '-' + (hash >>> 0).toString(16).padStart(8, '0');
}

function editableContent(level) {
  const { recordName, recordVersion, ...content } = level;
  return canonical(content);
}

export function compareCampaign(baseline, candidate) {
  if (candidate.levels.length < baseline.levels.length) throw new Error('The export omits built-in slots.');
  const changed = [];
  const conflicts = [];
  for (const [index, entry] of candidate.levels.entries()) {
    const previous = baseline.levels[index]?.level;
    if (previous && (editableContent(previous) === editableContent(entry.level) || entry.base === campaignFingerprint(entry.level))) continue;
    if (previous && entry.base !== campaignFingerprint(previous)) conflicts.push(entry.id);
    changed.push({ ...entry, previous });
  }
  return { changed, conflicts };
}

const metadata = new Set(['name', 'instruction', 'bonus', 'sectionLabel', 'recordVersion', 'recordName', 'sections']);
function roomRules(room) {
  return Object.fromEntries(Object.entries(room).filter(([key]) => !metadata.has(key)));
}

function gameplay(level) {
  return { hitboxes: level.hitboxes ?? 'legacy', rooms: (level.sections ?? [level]).map(roomRules) };
}

export function publishedLevel(candidate, previous) {
  const level = structuredClone(candidate);
  delete level.recordName;
  delete level.recordVersion;
  if (!previous) return level;
  const recordName = previous.recordName ?? previous.name;
  if (level.name !== recordName) level.recordName = recordName;
  if (canonical(gameplay(level)) !== canonical(gameplay(previous))) level.recordVersion = (previous.recordVersion ?? 1) + 1;
  else if (previous.recordVersion !== undefined) level.recordVersion = previous.recordVersion;
  return level;
}
