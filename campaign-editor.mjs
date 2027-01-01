import { campaignFingerprint, describeLevel, eitherShape, groupedObjects, singleObjects } from './campaign-data.mjs';
import { circuitSymbols, formatVersion, makeObject } from './level-data.mjs';
import { cell, roomWidth } from './rooms.mjs';

const stores = { ...singleObjects, ...groupedObjects };
const geometry = ['x', 'y', 'w', 'h'];
const objectFields = ['delay', 'recovery', 'duration', 'pair', 'period', 'impulse', 'axis', 'velocity', 'lift',
  'solidFor', 'awayFor', 'offset', 'seekSpeed', 'reach', 'channel'];
const fromUnits = units => units / cell;
function toUnits(value) {
  const units = value * cell;
  return Math.abs(units - Math.round(units)) < 1e-9 ? Math.round(units) : units;
}
const symbolFor = item => circuitSymbols[item.symbol];

function itemFor(type, rect) {
  const item = makeObject(type, ...geometry.map(key => fromUnits(rect[key])));
  for (const key of objectFields) if (Object.hasOwn(rect, key)) item[key] = rect[key];
  if (rect.size !== undefined) item.sizeCells = fromUnits(rect.size);
  for (const key of ['travelX', 'travelY']) if (rect[key] !== undefined) item[key] = fromUnits(rect[key]);
  if (type === 'rocketPickup' && rect.duration === undefined) delete item.duration;
  return item;
}

function draftRoom(room, index) {
  const list = [makeObject('spawn', fromUnits(room.spawn.x) - 1, fromUnits(room.spawn.y) - 2)];
  for (const [key, type] of Object.entries(stores)) {
    for (const item of [room[key] ?? []].flat()) list.push(itemFor(type, item));
  }
  if (room.button) list.push(itemFor(room.buttonSide === 'floor' ? 'floorButton' : 'button', room.button));
  for (const item of room.platforms ?? []) list.push(itemFor(item.kind, item));
  for (const item of room.pickups ?? []) list.push(itemFor(item.kind + 'Pickup', item));
  for (const item of room.keys ?? []) list.push(itemFor(item.finish ? 'finishKey' : 'key', item));
  for (const item of room.circuit?.switches ?? []) {
    list.push({ ...itemFor('circuitSwitch', item), symbol: circuitSymbols.indexOf(item.symbol),
      order: room.circuit.order.indexOf(item.symbol) + 1 });
  }
  for (const clue of room.circuit?.clues ?? []) {
    const item = makeObject('clue', fromUnits(clue.x) - 1.5, fromUnits(clue.y ?? 346));
    list.push({ ...item, text: clue.text, defaultClueHeight: clue.y === undefined });
  }
  return { name: room.name ?? 'Room ' + (index + 1), columns: (room.width ?? roomWidth) / cell,
    hint: room.instruction ?? '', gateDuration: room.gateDuration ?? 0, objects: list,
    // Retain the existing representation of optional fields as well as campaign metadata.
    template: Object.fromEntries(Object.entries(room).filter(([key]) => key !== 'sections')) };
}

export function campaignDraft({ id, level }) {
  const base = campaignFingerprint(level);
  return { id, base, revision: base, verified: null, level: {
    version: formatVersion, name: level.name, hitboxes: level.hitboxes ?? 'legacy',
    bonus: level.bonus ?? false, sectionLabel: level.sectionLabel ?? 'Room',
    template: Object.fromEntries(['hitboxes', 'bonus', 'sectionLabel', 'recordVersion', 'recordName']
      .filter(key => Object.hasOwn(level, key)).map(key => [key, level[key]])),
    sectioned: Boolean(level.sections), rooms: (level.sections ?? [level]).map(draftRoom),
  } };
}

function rectangle(item) {
  const rect = Object.fromEntries(geometry.map(key => [key, toUnits(item[key])]));
  for (const key of objectFields) if (item[key] !== undefined) rect[key] = item[key];
  for (const key of ['travelX', 'travelY']) if (item[key] !== undefined) rect[key] = toUnits(item[key]);
  if (item.sizeCells !== undefined) rect.size = toUnits(item.sizeCells);
  return rect;
}

function compileRoom(draft) {
  const original = draft.template ?? {};
  const room = { ...original, name: draft.name };
  const of = type => draft.objects.filter(item => item.type === type);
  function one(type) {
    const list = of(type);
    if (list.length > 1) throw new Error('Only one ' + type + ' is allowed in ' + draft.name + '.');
    return list[0];
  }
  const set = (key, value) => {
    if (value === undefined) delete room[key];
    else room[key] = value;
  };
  const array = (key, items) => set(key, items.length || Array.isArray(original[key]) ? items : undefined);
  const spawn = one('spawn');
  if (!spawn) throw new Error('Place a start in ' + draft.name + '.');
  room.spawn = { x: toUnits(spawn.x + 1), y: toUnits(spawn.y + 2) };
  set('width', original.width !== undefined || draft.columns * cell !== roomWidth ? draft.columns * cell : undefined);
  set('instruction', original.instruction !== undefined || draft.hint ? draft.hint : undefined);
  set('gateDuration', original.gateDuration !== undefined || draft.gateDuration ? draft.gateDuration : undefined);
  for (const [key, type] of Object.entries(singleObjects)) {
    const item = one(type);
    set(key, item && rectangle(item));
  }
  for (const [key, type] of Object.entries(groupedObjects)) {
    const items = of(type).map(rectangle);
    if (eitherShape(key) && !Array.isArray(original[key]) && items.length === 1) set(key, items[0]);
    else array(key, items);
  }
  if (!room.stone) room.stone = [];
  const ceiling = one('button');
  const floor = one('floorButton');
  if (ceiling && floor) throw new Error('Choose one floor or ceiling button in ' + draft.name + '.');
  set('button', (ceiling || floor) && rectangle(ceiling || floor));
  set('buttonSide', floor ? 'floor' : undefined);
  array('platforms', draft.objects.filter(item => ['log', 'moving', 'sand', 'oneWaySand'].includes(item.type))
    .flatMap(item => {
      const rect = rectangle(item);
      if (['sand', 'oneWaySand'].includes(item.type) && item.w > 1) {
        return Array.from({ length: Math.ceil(item.w) }, (_, index) => ({
          ...rect, x: rect.x + index * cell, w: Math.min(cell, rect.w - index * cell), kind: item.type,
        }));
      }
      return [{ ...rect, kind: item.type }];
    }));
  array('pickups', draft.objects.filter(item => item.type.endsWith('Pickup'))
    .map(item => ({ ...rectangle(item), kind: item.type.slice(0, -6) })));
  array('keys', draft.objects.filter(item => ['key', 'finishKey'].includes(item.type))
    .map(item => ({ ...rectangle(item), ...(item.type === 'finishKey' ? { finish: true } : {}) })));
  const switches = of('circuitSwitch');
  const clues = of('clue');
  if (clues.length && !switches.length) throw new Error('Clues need a circuit in ' + draft.name + '.');
  set('circuit', switches.length ? {
    switches: switches.map(item => ({ ...rectangle(item), symbol: symbolFor(item) })),
    order: [...switches].sort((a, b) => a.order - b.order).map(symbolFor),
    ...(!clues.length && original.circuit?.clues === undefined ? {} : { clues: clues.map(item => ({
      x: toUnits(item.x + item.w / 2),
      ...(item.defaultClueHeight && toUnits(item.y) === 346 ? {} : { y: toUnits(item.y) }),
      text: item.text,
    })) }),
  } : undefined);
  return room;
}

export function compileCampaignDraft(draft) {
  const sections = draft.rooms.map(compileRoom);
  const level = draft.sectioned || sections.length > 1 ? { ...draft.template, sections } : sections[0];
  // Moving between one and several rooms must not move record metadata into a room.
  if (level.sections) {
    for (const room of sections) {
      if (draft.sectioned) continue;
      for (const key of ['bonus', 'sectionLabel', 'hitboxes', 'recordVersion', 'recordName']) delete room[key];
    }
  }
  Object.assign(level, draft.template, { name: draft.name });
  if (draft.bonus || Object.hasOwn(draft.template, 'bonus')) level.bonus = draft.bonus;
  if (draft.sectionLabel !== 'Room' || Object.hasOwn(draft.template, 'sectionLabel')) level.sectionLabel = draft.sectionLabel;
  if (draft.hitboxes !== 'legacy' || Object.hasOwn(draft.template, 'hitboxes')) level.hitboxes = draft.hitboxes;
  return describeLevel(level);
}
