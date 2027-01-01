import { cell, normalSize, roomHeight, roomWidth, rooms } from './rooms.mjs';
import { touchesHazard } from './hitboxes.mjs';

export const normal = normalSize;
const minimum = cell;
const maximum = 7 * normal;
const increment = cell;
const speed = 214;
const gravity = 1020;
const jumpSpeed = 321;
const epsilon = 0.00001;

export function overlaps(a, b) {
  return a.x < b.x + b.w - epsilon && a.x + a.w > b.x + epsilon &&
    a.y < b.y + b.h - epsilon && a.y + a.h > b.y + epsilon;
}

export function start(index, section = 0, level = rooms[index]) {
  const room = { ...(level.sections?.[section] ?? level) };
  return {
    index, section, level, room, hitboxes: level.effectiveHitboxes ?? level.hitboxes ?? 'legacy',
    stone: room.stone,
    mines: (room.mines || []).map(mine => ({ ...mine, fuseEnds: null, nextBeep: 0, explodedAt: null })),
    mineCues: [],
    finishBlocked: false, finishDestroyed: false,
    keys: (room.keys || []).map(key => ({ ...key, collected: false })),
    pickups: (room.pickups || []).map(pickup => ({ ...pickup, collected: false })),
    gravityDir: 1, gravityContact: null,
    mirrored: false, mirrorHold: 0, lastMovement: 0,
    horizontalSpeed: 0, sliding: false,
    brokenPanels: new Set(), rocketFlight: false,
    shootingStars: (room.shootingStars || room.homingStars || []).map(star => ({ ...star })),
    fireballs: (room.fireballs || []).map(startMotion), portalLocked: false, rocket: false,
    boost: { speed: 0, jump: 0 }, width: room.width ?? roomWidth, opened: false, finished: false, through: null, choices: null,
    lockInput: [], lockFeedback: '',
    movable: room.movable ? { ...room.movable } : null,
    platforms: (room.platforms || []).map(platform => ({ ...startMotion(platform), contact: 0, absent: 0 })),
    elapsed: 0, gateTime: 0, gatePending: false, cargoOpen: false, exitOpen: false, platePressed: false, pressing: false, flash: 0,
    player: { x: room.spawn.x - normal / 2, y: room.spawn.y - normal, w: normal, h: normal, vy: 0, grounded: true },
  };
}

function solids(state, through = state.through, includeMovable = true, shape = state.player) {
  const { room } = state;
  const blocks = [...(room.slime || []), ...state.stone, ...(room.springs || []), ...(room.conveyors || [])];
  if (shape) blocks.push(...(room.shapeGates || []).filter(gate => !shapeGateOpen(shape, gate)));
  blocks.push(...(room.phasePlatforms || []).filter(platform => phasePlatformActive(state, platform)));
  blocks.push(...(room.rocketPanels || []).filter(panel => !state.brokenPanels.has(panel)));
  blocks.push(...(room.ice || []));
  blocks.push(...(room.keyGates || []).filter(gate => !keyGateOpen(state, gate)));
  if (room.gate && !state.opened) blocks.push(room.gate);
  if (room.cargoGate && !state.cargoOpen) blocks.push(room.cargoGate);
  if (room.exitGate && !state.exitOpen) blocks.push(room.exitGate);
  if (!state.opened) blocks.push(...room.redPlatforms || []);
  for (const gate of room.speedGates || []) if (!speedGateOpen(state, gate)) blocks.push(gate);
  for (const gate of room.jumpGates || []) if (!jumpGateOpen(state, gate)) blocks.push(gate);
  if (room.special && !through) blocks.push(room.special);
  if (room.button && !room.special && room.buttonSide !== 'floor') blocks.push(room.button);
  if (room.toggle) blocks.push(room.toggle);
  blocks.push(...room.circuit?.switches || []);
  if (state.opened) blocks.push(...blueBlocks(room));
  if (includeMovable && state.movable) blocks.push(state.movable);
  blocks.push(...state.platforms.filter(platform => !platform.absent && platform.y < roomHeight));
  return blocks;
}

export function collisionBoxes(state) { return solids(state); }

export function finishKeyNeeded(state) {
  return state.keys.some(key => key.finish && !key.collected);
}

export function keyGateOpen(state, gate) {
  return !state.keys.some(key => key.channel === gate.channel && !key.collected);
}

export function shapeGateOpen(shape, gate) {
  return Math.abs(shape[gate.axis] - gate.size) < 0.001;
}

function fitsShapeGates(shape, room) {
  return !room.shapeGates?.some(gate => !shapeGateOpen(shape, gate) && overlaps(shape, gate));
}

export function phaseProgress(state, platform) {
  return (state.elapsed + platform.offset) % (platform.solidFor + platform.awayFor);
}

export function phasePlatformActive(state, platform) {
  return phaseProgress(state, platform) < platform.solidFor && !overlaps(state.player, platform) &&
    !(state.movable && overlaps(state.movable, platform));
}

export function jumpGateOpen(state, gate) {
  return state.boost.jump > 0 || overlaps(state.player, gate);
}

export function speedGateOpen(state, gate) {
  return state.boost.speed > 0 || overlaps(state.player, gate) || Boolean(state.movable && overlaps(state.movable, gate));
}

function fitPush(state, shape, direction, blocks) {
  const block = state.movable;
  if (!block || !overlaps(shape, block)) return block;
  const moved = { ...block };
  if (direction === 'up') moved.y = shape.y - block.h;
  if (direction === 'right') moved.x = shape.x + shape.w;
  if (direction === 'left') moved.x = shape.x - block.w;
  return fits(moved, blocks, state.width) && !state.room.shapeGates?.some(gate => overlaps(moved, gate)) ? moved : null;
}

function setGate(state, opened) {
  const blocking = opened ? blueBlocks(state.room) : [state.room.gate, ...state.room.redPlatforms || []];
  if (blocking.some(block => block && (overlaps(state.player, block) || state.movable && overlaps(state.movable, block)))) return false;
  if (state.opened !== opened) {
    state.flash = 0.24;
    if (state.room.gateDuration) state.gateTime = opened ? state.room.gateDuration : 0;
    state.gatePending = false;
  }
  state.opened = opened;
  return true;
}

function fits(candidate, blocks, width) {
  return candidate.x >= -epsilon && candidate.x + candidate.w <= width + epsilon &&
    candidate.y >= -epsilon && !blocks.some(block => overlaps(candidate, block));
}

export function blueBlocks(room) {
  return Array.isArray(room.blue) ? room.blue : room.blue ? [room.blue] : [];
}

export function gravityZones(room) {
  if (!room.lowGravity) return [];
  return Array.isArray(room.lowGravity) ? room.lowGravity : [room.lowGravity];
}

export function onSpecial(state) {
  const { player, room: { special, button } } = state;
  const center = player.x + player.w / 2;
  return !!(special && button) && player.w <= special.w + epsilon && Math.abs(player.y + player.h - special.y) < 1 &&
    center >= special.x && center <= special.x + special.w;
}

function alignedBelow(state) {
  const { player, room: { special, button } } = state;
  return !!(special && button) && player.y >= special.y + special.h - epsilon &&
    player.x >= special.x - epsilon && player.x + player.w <= special.x + special.w + epsilon;
}

function prepareChoices(state) {
  const { special, button } = state.room;
  const { player } = state;
  const height = Math.min(normal, player.h - increment);
  const x = player.x;
  const top = { ...player, x, y: special.y - height, h: height };
  const below = { ...player, x, y: button.y - height, h: height };
  const blocks = solids(state, false, true, null);
  state.choices = {
    top: fitsShapeGates(top, state.room) && fits(top, blocks, state.width) ? top : null,
    below: fitsShapeGates(below, state.room) && fits(below, blocks, state.width) ? below : null,
  };
  return 'Choose where to shrink.';
}

export function choose(state, destination) {
  const shape = state.choices?.[destination];
  if (!shape) return false;
  Object.assign(state.player, shape, { vy: 0, grounded: false });
  state.through = null;
  state.choices = null;
  return true;
}

function resizeTo(state, axis, target) {
  const { room, player } = state;
  const key = axis === 'width' ? 'w' : 'h';
  const startingSize = player[key];
  const size = Math.max(minimum, Math.min(maximum, target));
  if (size === startingSize) return '';
  if (axis === 'height' && state.through && size < startingSize) return prepareChoices(state);

  const growing = size > startingSize;
  const growDown = state.gravityDir === 1 && axis === 'height' && growing && (onSpecial(state) || state.through === 'down');
  const passThrough = state.through || growDown || (state.gravityDir === 1 && axis === 'height' && growing && alignedBelow(state));
  const blocks = solids(state, passThrough, false, null);
  if (growDown && !state.opened) blocks.push(room.button);
  const candidate = amount => {
    if (axis === 'width') return { ...player, w: amount, x: player.x + (startingSize - amount) / 2 };
    const x = growDown ? room.special.x + (room.special.w - player.w) / 2 : player.x;
    return { ...player, x, h: amount, y: growDown || state.gravityDir < 0 ? player.y : player.y + startingSize - amount };
  };
  const pushDirection = axis === 'height' ? 'up' : state.movable?.x < player.x ? 'left' : 'right';
  const canResizeTo = amount => {
    const shape = candidate(amount);
    return fitsShapeGates(shape, room) && fits(shape, blocks, state.width) && (!state.movable || fitPush(state, shape, pushDirection, blocks));
  };
  let achieved = size;
  if (!canResizeTo(size)) {
    let low = 0;
    let high = 1;
    for (let step = 0; step < 18; step++) {
      const middle = (low + high) / 2;
      if (canResizeTo(startingSize + (size - startingSize) * middle)) low = middle;
      else high = middle;
    }
    achieved = startingSize + (size - startingSize) * low;
  }
  if (Math.abs(achieved - startingSize) < 0.02) return 'No more room.';
  if (state.movable) state.movable = fitPush(state, candidate(achieved), pushDirection, blocks);
  Object.assign(player, candidate(achieved));
  if (passThrough && overlaps(player, room.special)) state.through = growDown ? 'down' : state.through || 'up';
  updateFloorButton(state);
  return Math.abs(achieved - size) > 0.02 ? 'No more room.' : '';
}

export function resize(state, axis, direction) {
  if (state.finished || state.choices) return '';
  return resizeTo(state, axis, state.player[axis === 'width' ? 'w' : 'h'] + direction * increment);
}

export function resetSize(state) {
  if (state.finished || state.choices) return '';
  const ordered = state.player.w > normal ? ['width', 'height'] : ['height', 'width'];
  let message = '';
  for (const axis of ordered) {
    message = resizeTo(state, axis, normal) || message;
    if (state.choices) break;
  }
  return message;
}

function updateFloorButton(state) {
  const { room, player } = state;
  const { button } = room;
  if (!button || (!room.special && room.buttonSide !== 'floor')) return;
  if (!room.special) {
    const pressed = player.x < button.x + button.w && player.x + player.w > button.x &&
      Math.abs(player.y + player.h - (button.y + button.h)) < 0.1;
    if (pressed && !state.buttonPressed) setGate(state, true);
    state.buttonPressed = pressed;
    return;
  }
  const pressed = player.x < button.x + button.w && player.x + player.w > button.x &&
    player.y < button.y && player.y + player.h >= button.y - 0.05;
  if (pressed && !state.buttonPressed) setGate(state, true);
  state.buttonPressed = pressed;
}

function standingOn(player, platform) {
  return Math.abs(player.y + player.h - platform.y) < 0.1 &&
    player.x < platform.x + platform.w && player.x + player.w > platform.x;
}

function startMotion(object) {
  return { ...object, fromX: object.x, fromY: object.y, motionTime: 0 };
}

function motionAt(object, time) {
  const progress = (1 - Math.cos(time / object.period * 2 * Math.PI)) / 2;
  return { ...object, x: object.fromX + object.travelX * progress, y: object.fromY + object.travelY * progress };
}

function advanceMovingObjects(state, dt) {
  const { player, movable } = state;
  for (const platform of state.platforms) {
    if (platform.kind !== 'moving') continue;
    const next = motionAt(platform, platform.motionTime + dt);
    const blocks = solids(state, false, false).filter(block => block !== platform);
    const offset = body => ({ ...body, x: body.x + next.x - platform.x, y: body.y + next.y - platform.y });
    const passenger = standingOn(player, platform) ? offset(player) : player;
    const cargo = movable && (standingOn(movable, platform) ? offset(movable) : movable);
    const movingPlayer = passenger !== player;
    const movingCargo = cargo && cargo !== movable;
    if (!fits(next, blocks, state.width) || movingPlayer && !fits(passenger, blocks, state.width) ||
        movingCargo && !fits(cargo, blocks, state.width) || cargo && (movingPlayer || movingCargo) && overlaps(passenger, cargo) ||
        overlaps(next, passenger) || cargo && overlaps(next, cargo)) continue;
    if (passenger !== player) Object.assign(player, passenger, { grounded: true, vy: 0 });
    if (cargo && cargo !== movable) Object.assign(movable, cargo);
    Object.assign(platform, { x: next.x, y: next.y, motionTime: platform.motionTime + dt });
  }
  for (const fireball of state.fireballs) Object.assign(fireball, motionAt(fireball, state.elapsed));
}

function usePortal(state) {
  const { room, player } = state;
  const entry = room.portals?.find(portal => overlaps(player, portal));
  if (!entry) { state.portalLocked = false; return; }
  if (state.portalLocked || state.through) return;
  const exit = room.portals.find(portal => portal !== entry && portal.pair === entry.pair);
  if (!exit) return;
  const arrival = { ...player, x: exit.x + (exit.w - player.w) / 2, y: exit.y + exit.h - player.h };
  if (!fits(arrival, solids(state), state.width)) return;
  Object.assign(player, arrival, { vy: 0, grounded: false });
  state.portalLocked = true;
  state.flash = 0.16;
}

function touchesCircle(player, ball) {
  const radius = ball.w / 2;
  const x = ball.x + radius;
  const y = ball.y + radius;
  const edgeX = Math.max(player.x, Math.min(x, player.x + player.w));
  const edgeY = Math.max(player.y, Math.min(y, player.y + player.h));
  return (x - edgeX) ** 2 + (y - edgeY) ** 2 < radius ** 2;
}

function advanceLogs(state, dt) {
  const { player } = state;
  for (const log of state.platforms) {
    if (!log.falling || log.y >= roomHeight) continue;
    const carryingPlayer = standingOn(player, log);
    log.fallSpeed = Math.min(180, log.fallSpeed + 420 * dt);
    log.y += log.fallSpeed * dt;
    if (carryingPlayer) {
      player.y = log.y - player.h;
      player.vy = 0;
      player.grounded = true;
    }
  }
}

function stepTriggers(state, dt) {
  const { room, player, movable } = state;
  const restsOn = (shape, block) => shape.x < block.x + block.w && shape.x + shape.w > block.x &&
    Math.abs(shape.y + shape.h - (block.y + block.h)) < 0.1;
  if (room.plate) {
    state.platePressed = Boolean(movable && restsOn(movable, room.plate));
    if (!state.platePressed) state.lockInput.length = 0;
    const unlocked = !room.circuit || state.lockInput.length === room.circuit.order.length;
    if (room.cargoGate) {
      const occupied = overlaps(player, room.cargoGate) || movable && overlaps(movable, room.cargoGate);
      state.cargoOpen = state.platePressed || state.cargoOpen && occupied;
    } else {
      state.gatePending = !setGate(state, state.platePressed && unlocked);
    }
  }
  if (room.timed) {
    const pressing = restsOn(player, room.timed);
    if (pressing && !state.pressing && (!room.exitGate || state.opened)) {
      if (room.exitGate) state.exitOpen = true;
      else setGate(state, true);
      state.gateTime = room.timed.duration;
      state.gatePending = false;
    }
    state.pressing = pressing;
  }
  if (room.exitGate ? state.exitOpen : state.opened && (room.timed || room.gateDuration)) {
    state.gateTime = Math.max(0, state.gateTime - dt);
    if (state.gateTime === 0) {
      if (room.exitGate) state.exitOpen = overlaps(player, room.exitGate);
      else state.gatePending = !setGate(state, false);
    }
  }
  for (const platform of state.platforms) {
    if (platform.falling || platform.kind === 'moving') continue;
    if (platform.absent) {
      const ready = platform.absent <= dt;
      platform.absent = ready ? (overlaps(player, platform) ? dt : 0) : platform.absent - dt;
      continue;
    }
    if (standingOn(player, platform)) {
      platform.contact += dt;
      if (platform.contact >= platform.delay) {
        if (platform.kind === 'log') {
          platform.falling = true;
          platform.fallSpeed = 0;
        } else platform.absent = platform.recovery;
        platform.contact = 0;
      }
    } else platform.contact = 0;
  }
}

export function mineBlast(mine) {
  if (mine.reach === 0) return { x: mine.x, y: mine.y - cell, w: 2 * cell, h: 2 * cell };
  const radius = mine.reach * cell;
  return { x: mine.x - radius, y: mine.y - radius, w: mine.w + radius * 2, h: mine.h + radius * 2 };
}

function cutStone(block, blast) {
  if (!overlaps(block, blast)) return [block];
  const left = Math.max(block.x, blast.x);
  const right = Math.min(block.x + block.w, blast.x + blast.w);
  const top = Math.max(block.y, blast.y);
  const bottom = Math.min(block.y + block.h, blast.y + blast.h);
  return [
    { x: block.x, y: block.y, w: block.w, h: top - block.y },
    { x: block.x, y: bottom, w: block.w, h: block.y + block.h - bottom },
    { x: block.x, y: top, w: left - block.x, h: bottom - top },
    { x: right, y: top, w: block.x + block.w - right, h: bottom - top },
  ].filter(part => part.w > epsilon && part.h > epsilon);
}

function destroyBlastObjects(state, mine, blast) {
  const { room } = state;
  const hit = object => object && Number.isFinite(object.w) && Number.isFinite(object.h) && overlaps(object, blast);
  state.stone = state.stone.flatMap(block => cutStone(block, blast));
  state.finishDestroyed ||= hit(room.flag);
  for (const [key, value] of Object.entries(room)) {
    if (key === 'stone' || key === 'flag') continue;
    if (Array.isArray(value)) room[key] = value.filter(object => !hit(object));
    else if (hit(value)) delete room[key];
  }
  for (const key of ['keys', 'pickups', 'platforms', 'fireballs', 'shootingStars']) {
    state[key] = state[key].filter(object => !hit(object));
  }
  if (hit(state.movable)) state.movable = null;
  for (const neighbor of state.mines) {
    if (neighbor !== mine && neighbor.explodedAt === null && hit(neighbor)) neighbor.destroyed = true;
  }
  if (!room.special || !room.button) {
    state.through = null;
    state.choices = null;
  }
  if (!room.plate) state.platePressed = false;
  if (!room.timed) state.pressing = false;
  if (room.circuit) {
    const switches = room.circuit.switches.filter(item => !hit(item));
    const symbols = new Set(switches.map(item => item.symbol));
    const clues = (room.circuit.clues || []).filter(clue => !hit({ x: clue.x - 29, y: clue.y ?? 346, w: 58, h: 27 }));
    room.circuit = { switches, order: room.circuit.order.filter(symbol => symbols.has(symbol)), clues };
    state.lockInput = state.lockInput.filter(symbol => symbols.has(symbol));
  }
}

function stepMines(state) {
  let hit = false;
  for (const mine of state.mines) {
    if (mine.destroyed || mine.explodedAt !== null) continue;
    if (mine.fuseEnds === null && overlaps(state.player, mine)) {
      mine.fuseEnds = state.elapsed + mine.delay;
      mine.nextBeep = state.elapsed;
    }
    if (mine.fuseEnds === null) continue;
    const remaining = mine.fuseEnds - state.elapsed;
    if (remaining <= epsilon) {
      mine.explodedAt = state.elapsed;
      const blast = mineBlast(mine);
      destroyBlastObjects(state, mine, blast);
      state.mineCues.push('mineBlast');
      hit = overlaps(state.player, blast) || hit;
    } else if (state.elapsed >= mine.nextBeep) {
      state.mineCues.push('mineFuse');
      mine.nextBeep = state.elapsed + Math.min(0.28, Math.max(0.08, remaining / 3));
    }
  }
  return hit;
}

export function burnerActive(state) {
  return state.elapsed % 2.8 < 1.1;
}

export function inMirrorZone(state) {
  return Boolean(state.room.mirrors?.some(zone => overlaps(state.player, zone)));
}

export function moveStarAxis(star, axis, change, limit, obstacles) {
  const across = axis === 'x' ? 'y' : 'x';
  const length = axis === 'x' ? 'w' : 'h';
  const depth = axis === 'x' ? 'h' : 'w';
  const from = star[axis];
  let to = Math.max(0, Math.min(limit - star[length], from + change));
  for (const block of obstacles) {
    if (block === star || star[across] >= block[across] + block[depth] - epsilon ||
        star[across] + star[depth] <= block[across] + epsilon) continue;
    if (change > 0 && from + star[length] <= block[axis] + epsilon &&
        to + star[length] > block[axis]) {
      to = Math.min(to, block[axis] - star[length]);
    } else if (change < 0 && from >= block[axis] + block[length] - epsilon &&
        to < block[axis] + block[length]) {
      to = Math.max(to, block[axis] + block[length]);
    }
  }
  star[axis] = to;
}

// Stars are one cell square. Treat their top-left corner as a point and expand
// each solid by a cell to check whether that point can travel in a straight line.
function starPathClear(from, x, y, blocks) {
  return !blocks.some(block => {
    const left = block.x - cell + epsilon;
    const right = block.x + block.w - epsilon;
    const top = block.y - cell + epsilon;
    const bottom = block.y + block.h - epsilon;
    const dx = x - from.x;
    const dy = y - from.y;
    if (!dx && (from.x <= left || from.x >= right)) return false;
    if (!dy && (from.y <= top || from.y >= bottom)) return false;
    const enterX = dx ? Math.min((left - from.x) / dx, (right - from.x) / dx) : -Infinity;
    const leaveX = dx ? Math.max((left - from.x) / dx, (right - from.x) / dx) : Infinity;
    const enterY = dy ? Math.min((top - from.y) / dy, (bottom - from.y) / dy) : -Infinity;
    const leaveY = dy ? Math.max((top - from.y) / dy, (bottom - from.y) / dy) : Infinity;
    return Math.max(0, enterX, enterY) < Math.min(1, leaveX, leaveY);
  });
}

function nearbyStarCells(point, columns, rows) {
  const left = Math.max(0, Math.floor(point.x / cell));
  const top = Math.max(0, Math.floor(point.y / cell));
  const cells = [];
  for (let y = top; y <= Math.min(top + 1, rows - 1); y++) {
    for (let x = left; x <= Math.min(left + 1, columns - 1); x++) cells.push({ x: x * cell, y: y * cell, index: y * columns + x });
  }
  return cells;
}

function starFlowField(state, goal, blocks) {
  // Rebuild periodically so several stars can share a route, including when a gate moves.
  if (state.starFlow && state.elapsed < state.starFlow.expires) return state.starFlow;
  const columns = Math.floor(state.width / cell);
  const rows = Math.floor(roomHeight / cell);
  const distance = new Int16Array(columns * rows).fill(-1);
  const next = new Int16Array(distance.length).fill(-1);
  for (const block of blocks) {
    const left = Math.max(0, Math.floor((block.x + epsilon) / cell));
    const right = Math.min(columns - 1, Math.ceil((block.x + block.w - epsilon) / cell) - 1);
    const top = Math.max(0, Math.floor((block.y + epsilon) / cell));
    const bottom = Math.min(rows - 1, Math.ceil((block.y + block.h - epsilon) / cell) - 1);
    for (let y = top; y <= bottom; y++) distance.fill(-2, y * columns + left, y * columns + right + 1);
  }
  const queue = [];
  for (const { x, y, index } of nearbyStarCells(goal, columns, rows)) {
    if (distance[index] !== -1 || !starPathClear(goal, x, y, blocks)) continue;
    distance[index] = 0;
    queue.push(index);
  }
  for (let head = 0; head < queue.length; head++) {
    const index = queue[head];
    const x = index % columns;
    const neighbors = [index - columns, index + columns];
    if (x > 0) neighbors.push(index - 1);
    if (x + 1 < columns) neighbors.push(index + 1);
    for (const neighbor of neighbors) {
      if (distance[neighbor] !== -1) continue;
      distance[neighbor] = distance[index] + 1;
      next[neighbor] = index;
      queue.push(neighbor);
    }
  }
  state.starFlow = { columns, rows, distance, next, expires: state.elapsed + 0.15 };
  return state.starFlow;
}

function steerStarAroundTerrain(state, star, dt, terrain, obstacles) {
  const { player } = state;
  const goal = {
    x: Math.max(0, Math.min(state.width - cell, player.x + (player.w - cell) / 2)),
    y: Math.max(0, Math.min(roomHeight - cell, player.y + (player.h - cell) / 2)),
  };
  if (starPathClear(star, goal.x, goal.y, terrain)) return false;
  const { columns, rows, distance, next } = starFlowField(state, goal, terrain);
  let waypoint;
  let best = Infinity;
  let remaining = Infinity;
  for (const point of nearbyStarCells(star, columns, rows)) {
    const cells = distance[point.index];
    if (cells < 0 || !starPathClear(star, point.x, point.y, terrain)) continue;
    const score = cells * cell + Math.abs(star.x - point.x) + Math.abs(star.y - point.y);
    if (score > best + epsilon || (Math.abs(score - best) <= epsilon && cells >= remaining)) continue;
    best = score;
    remaining = cells;
    waypoint = point;
  }
  if (!waypoint) return false;
  if (Math.abs(waypoint.x - star.x) <= epsilon && Math.abs(waypoint.y - star.y) <= epsilon) {
    const index = next[waypoint.index];
    if (index < 0) return false;
    waypoint = { x: index % columns * cell, y: Math.floor(index / columns) * cell };
  }
  const dx = waypoint.x - star.x;
  const dy = waypoint.y - star.y;
  const horizontalSpeed = star.seekSpeed * 0.65;
  const verticalSpeed = Math.min(28, star.seekSpeed * 0.28);
  const seconds = Math.max(Math.abs(dx) / horizontalSpeed, Math.abs(dy) / verticalSpeed);
  const step = seconds > dt ? dt / seconds : 1;
  const fromX = star.x;
  moveStarAxis(star, 'x', dx * step, state.width, obstacles);
  moveStarAxis(star, 'y', dy * step, roomHeight, obstacles);
  star.vx = (star.x - fromX) / dt;
  return true;
}

export function tick(state, movement, jump, dt, starRules = 5) {
  state.mineCues.length = 0;
  if (state.finished || state.choices) return null;
  const { player, room } = state;
  state.elapsed += dt;
  for (const kind of ['speed', 'jump']) state.boost[kind] = Math.max(0, state.boost[kind] - dt);
  state.flash = Math.max(0, state.flash - dt);
  advanceLogs(state, dt);
  advanceMovingObjects(state, dt);
  let blocks = solids(state, state.through, false);
  const belt = player.grounded && room.conveyors?.find(item => standingOn(player, item));
  const leavesBelt = belt && jump && fits({ ...player, y: player.y - 1 }, blocks, state.width);
  const onIce = player.grounded && room.ice?.some(tile => standingOn(player, tile));
  if (player.grounded) state.sliding = Boolean(onIce);
  const mirrored = inMirrorZone(state);
  if (mirrored !== state.mirrored) {
    // A direction held across the seam must not send the player straight back out.
    state.mirrorHold = state.lastMovement;
    state.horizontalSpeed = 0;
    state.mirrored = mirrored;
  }
  state.lastMovement = movement;
  if (movement !== state.mirrorHold) state.mirrorHold = 0;
  if (state.mirrorHold) movement = 0;
  else if (mirrored) movement = -movement;
  const desiredSpeed = movement * speed * (state.boost.speed ? 1.4 : 1) * (state.sliding ? 1.25 : 1);
  if (room.honey?.some(zone => overlaps(player, zone))) state.horizontalSpeed = desiredSpeed * 0.36;
  else if (state.sliding) {
    const acceleration = onIce ? (movement ? 470 : 155) : (movement ? 840 : 85);
    const change = Math.max(-acceleration * dt, Math.min(acceleration * dt, desiredSpeed - state.horizontalSpeed));
    state.horizontalSpeed += change;
  } else state.horizontalSpeed = desiredSpeed;
  const velocity = state.horizontalSpeed + (belt && !leavesBelt ? belt.velocity : 0);
  const horizontal = { ...player, x: Math.min(state.width - player.w, Math.max(0, player.x + velocity * dt)) };
  if (!state.through) {
    for (const block of blocks) {
      if (block.kind === 'oneWaySand') continue;
      if (overlaps(horizontal, block)) horizontal.x = velocity < 0 ? block.x + block.w : block.x - player.w;
    }
    if (velocity && state.movable) {
      const pushed = fitPush(state, horizontal, velocity < 0 ? 'left' : 'right', blocks);
      if (pushed) state.movable = pushed;
      else horizontal.x = velocity < 0 ? state.movable.x + state.movable.w : state.movable.x - player.w;
    }
    if (state.sliding && Math.abs(horizontal.x - player.x - velocity * dt) > epsilon) state.horizontalSpeed = 0;
    player.x = horizontal.x;
  }
  blocks = solids(state);
  if (jump && player.grounded && !state.through) {
    player.vy = -state.gravityDir * jumpSpeed * (state.rocket ? 2.35 : state.boost.jump ? 1.3 : 1);
    state.rocketFlight = state.rocket;
    state.rocket = false;
  }
  if (!state.through) {
    const lowGravity = gravityZones(room).some(zone => overlaps(player, zone));
    const draft = room.updrafts?.find(zone => overlaps(player, zone));
    const pull = state.gravityDir * (lowGravity ? gravity * 0.23 : gravity) - (draft?.lift ?? 0);
    const nextVelocity = player.vy + pull * dt;
    player.vy = draft && pull < 0 ? Math.max(Math.min(player.vy, -220), nextVelocity) : nextVelocity;
    let y = player.y + player.vy * dt;
    if (player.vy > 0) {
      for (const ledge of room.oneWays || []) {
        if (player.y + player.h <= ledge.y + epsilon) blocks.push(ledge);
      }
    }
    const falling = player.vy * state.gravityDir > 0;
    player.grounded = false;
    let hit = null;
    let support = null;
    for (const block of blocks) {
      if (block.kind === 'oneWaySand' && (player.vy <= 0 || player.y + player.h > block.y + epsilon)) continue;
      if (!overlaps({ ...player, y }, block)) continue;
      if (state.rocketFlight && player.vy < 0 && room.rocketPanels?.includes(block)) {
        state.brokenPanels.add(block);
        state.flash = 0.16;
        continue;
      }
      y = player.vy > 0 ? block.y - player.h : block.y + block.h;
      if (falling) {
        player.grounded = true;
        support = block;
      } else if (player.vy < 0) hit = block;
    }
    const impact = player.vy;
    if (Math.abs(y - (player.y + player.vy * dt)) > epsilon) player.vy = 0;
    if (state.gravityDir > 0 && support && room.slime?.includes(support)) {
      player.vy = -Math.min(720, Math.max(450, impact * 1.18));
      player.grounded = false;
    }
    player.y = y;
    if (player.vy >= 0 || hit) state.rocketFlight = false;
    const newContact = hit && hit !== state.ceilingContact;
    state.ceilingContact = hit;
    if (newContact && hit === room.button) setGate(state, true);
    if (newContact && hit === room.toggle) setGate(state, !state.opened);
    if (newContact && room.circuit?.switches.includes(hit) && !state.opened) {
      if (!state.platePressed) {
        state.lockFeedback = 'Circuit has no power.';
      } else if (hit.symbol === room.circuit.order[state.lockInput.length]) {
        state.lockInput.push(hit.symbol);
        state.lockFeedback = state.lockInput.length === room.circuit.order.length
          ? 'All switches correct. Gate open!'
          : `Correct switch. ${state.lockInput.length} of ${room.circuit.order.length}.`;
      } else {
        state.lockInput.length = 0;
        state.lockFeedback = 'Wrong switch. Start the sequence again.';
      }
    }
  }
  if (state.movable) {
    const block = state.movable;
    const falling = { ...block, y: block.y + 210 * dt };
    for (const platform of [...solids(state, false, false), ...(room.oneWays || []), ...(room.shapeGates || []), player]) {
      if (overlaps(falling, platform) && block.y + block.h <= platform.y + epsilon) falling.y = platform.y - block.h;
    }
    block.y = falling.y;
  }
  const spring = state.gravityDir > 0 && player.grounded && room.springs?.find(pad => standingOn(player, pad));
  if (spring && !state.through) {
    player.vy = -spring.impulse;
    player.grounded = false;
  }
  const gravityPad = room.gravityPads?.find(pad => overlaps(player, pad));
  if (gravityPad && gravityPad !== state.gravityContact) {
    state.gravityDir *= -1;
    player.vy = 0;
    player.grounded = false;
    state.flash = 0.14;
  }
  state.gravityContact = gravityPad;
  usePortal(state);
  updateFloorButton(state);
  stepTriggers(state, dt);
  const starTerrain = starRules >= 3 && state.shootingStars.length
    ? [...solids(state, false), ...(room.oneWays || [])]
    : [];
  const starObstacles = [...starTerrain, ...state.shootingStars];
  for (const star of state.shootingStars) {
    if (starRules >= 5 && star.blockedFor >= 0.3) {
      if (steerStarAroundTerrain(state, star, dt, starTerrain, starObstacles)) continue;
      star.blockedFor = 0;
    }
    const dx = player.x + player.w / 2 - star.x - star.w / 2;
    const dy = player.y + player.h / 2 - star.y - star.h / 2;
    const distance = Math.hypot(dx, dy);
    const fraction = Math.min(1, star.seekSpeed * dt / (distance || 1));
    if (starRules === 1) {
      star.x += dx * fraction;
      star.y += dy * fraction;
    } else {
      // The star carries momentum through a pass and cannot climb after an airborne player.
      const targetSpeed = dx * fraction / dt;
      const reaction = Math.min(1, dt / 0.13);
      star.vx = (star.vx ?? targetSpeed) * (1 - reaction) + targetSpeed * reaction;
      const climb = Math.min(28, star.seekSpeed * 0.28) * dt;
      const vertical = Math.max(player.grounded ? -climb : 0, Math.min(climb, dy * fraction));
      if (starRules >= 3) {
        const fromX = star.x;
        const fromY = star.y;
        moveStarAxis(star, 'x', star.vx * dt, state.width, starObstacles);
        moveStarAxis(star, 'y', vertical, roomHeight, starObstacles);
        const blocked = Math.abs(star.x - fromX) + epsilon < Math.abs(star.vx * dt);
        if (starRules >= 5) {
          // Only seek an opening after pressing against terrain. Free pursuit still uses normal momentum.
          const hitsTerrain = blocked && starTerrain.some(block => overlaps({ ...star, x: fromX + star.vx * dt, y: fromY }, block));
          const stalled = hitsTerrain && Math.abs(star.y - fromY) <= dt;
          star.blockedFor = stalled ? (star.blockedFor ?? 0) + dt : 0;
        }
        if (starRules >= 4 && blocked && star.y !== fromY) {
          // Stop at a passable edge crossed this tick so an exactly one-cell gap is not skipped.
          const candidates = starObstacles.flatMap(block => block === star ? [] : [block.y + block.h, block.y - star.h])
            .filter(y => y >= Math.min(fromY, star.y) - epsilon && y <= Math.max(fromY, star.y) + epsilon)
            .sort((a, b) => Math.abs(a - fromY) - Math.abs(b - fromY));
          for (const y of candidates) {
            const probe = { ...star, y };
            const obstacles = starObstacles.filter(block => block !== star);
            if (obstacles.some(block => overlaps(probe, block))) continue;
            moveStarAxis(probe, 'x', star.vx * dt, state.width, obstacles);
            if (Math.abs(probe.x - star.x) > epsilon) {
              star.y = y;
              break;
            }
          }
        }
      } else {
        star.x = Math.max(0, Math.min(state.width - star.w, star.x + star.vx * dt));
        star.y += vertical;
      }
    }
  }
  const hitByMine = stepMines(state);
  if (state.finishDestroyed) return 'finishDestroyed';
  if (hitByMine) return 'hazard';
  const hitHazard = (type, box) => overlaps(player, box) &&
    (state.hitboxes === 'legacy' || touchesHazard(type, box, player));
  if (room.lava?.some(lava => overlaps(player, lava)) ||
      [...state.fireballs, ...state.shootingStars].some(ball => state.hitboxes === 'legacy' ? overlaps(player, ball) : touchesCircle(player, ball)) ||
      room.spikes?.some(spike => hitHazard('spikes', spike)) ||
      room.quadSpikes?.some(spike => hitHazard('quadSpikes', spike)) ||
      room.ceilingSpikes?.some(spike => hitHazard('ceilingSpikes', spike)) ||
      room.burner && burnerActive(state) && hitHazard('burner', room.burner)) return 'hazard';
  for (const key of state.keys) {
    if (key.collected || !overlaps(player, key)) continue;
    key.collected = true;
    state.flash = 0.14;
  }
  for (const pickup of state.pickups) {
    if (!pickup.collected && overlaps(player, pickup)) {
      pickup.collected = true;
      if (pickup.kind === 'rocket') state.rocket = true;
      else state.boost[pickup.kind] = Math.max(state.boost[pickup.kind], pickup.duration);
    }
  }
  if (player.y > roomHeight || player.y + player.h < 0) return 'fall';
  const ceilingFinish = room.gravityPads?.length && room.flag.y === cell;
  if ((!ceilingFinish || state.gravityDir < 0) && overlaps(player, room.flag)) {
    state.finishBlocked = finishKeyNeeded(state);
    if (!state.finishBlocked) {
      state.finished = true;
      return 'finish';
    }
  } else {
    state.finishBlocked = false;
  }
  return null;
}
