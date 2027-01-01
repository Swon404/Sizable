import { campaign, cell } from './rooms.mjs';
import { campaignFingerprint, compareCampaign, makeCampaign, readCampaign } from './campaign-data.mjs';
import { campaignDraft, compileCampaignDraft } from './campaign-editor.mjs';
import { blankRoom, circuitSymbols, compileLevel, draftStoragePrefix, formatVersion, makeObject, maxFileSize, maxRooms, objects, readLevel, rows, savedDrafts } from './level-data.mjs';

const storagePrefix = draftStoragePrefix;
const campaignStorageKey = 'sizable:campaign-drafts-v1';
const campaignFileLimit = 20_000_000;
const zoneTypes = new Set(['lowGravity', 'updraft', 'mirror', 'honey']);
const newId = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createEditor(root, play, close) {
  root.innerHTML = `
    <header class="editor-header">
      <h1 id="editor-title">Level editor</h1>
      <button id="editor-close" type="button">Back to game</button>
      <button id="editor-test-room" type="button">Test room</button>
      <button id="editor-play" type="button" class="editor-primary">Playtest level</button>
    </header>
    <div id="editor-custom-tools" class="editor-library" aria-label="Level library">
      <label>My levels <select id="editor-library"></select></label>
      <button id="editor-new" type="button">New level</button>
      <button id="editor-copy" type="button">Duplicate level</button>
      <button id="editor-delete" type="button">Delete level</button>
      <button id="editor-import" type="button">Import JSON</button>
      <button id="editor-export" type="button">Export JSON</button>
      <input id="editor-file" type="file" hidden accept=".json,application/json">
    </div>
    <div id="editor-campaign-tools" class="editor-library" aria-label="Campaign tools" hidden>
      <label>Built-in level <select id="editor-campaign-slot"></select></label>
      <button id="editor-campaign-import" type="button">Import campaign</button>
      <button id="editor-campaign-export" type="button">Export campaign</button>
      <button id="editor-campaign-discard" type="button">Discard level edits</button>
      <input id="editor-campaign-file" type="file" hidden accept=".json,application/json">
    </div>
    <div class="editor-layout">
      <aside class="editor-tools" aria-label="Build tools">
        <h2>Objects</h2>
        <div id="editor-palette" class="editor-palette"></div>
      </aside>
      <div class="editor-workspace">
        <div class="editor-room-bar">
          <label>Room <select id="editor-room-list"></select></label>
          <button id="editor-add-room" type="button">Add room</button>
          <button id="editor-copy-room" type="button">Duplicate room</button>
          <button id="editor-prev-room" type="button" aria-label="Move room earlier">←</button>
          <button id="editor-next-room" type="button" aria-label="Move room later">→</button>
          <button id="editor-delete-room" type="button">Delete room</button>
        </div>
        <div class="editor-tools-bar">
          <button id="editor-select-tool" type="button" aria-pressed="true">Select</button>
          <button id="editor-erase-tool" type="button" aria-pressed="false">Erase</button>
          <button id="editor-pan-tool" type="button" aria-pressed="false">Pan</button>
          <button id="editor-undo" type="button">Undo</button>
          <button id="editor-redo" type="button">Redo</button>
          <label>Board zoom <select id="editor-zoom"><option value="fit">Fit</option><option value="1">100%</option><option value="1.5">150%</option><option value="2">200%</option></select></label>
        </div>
        <div class="editor-board"><canvas id="editor-canvas" aria-label="Level editor grid"></canvas></div>
        <p id="editor-help" class="editor-help"></p>
      </div>
      <aside class="editor-inspector" aria-label="Level and object properties">
        <h2>Level settings</h2>
        <label>Level name <input id="editor-name" maxlength="72"></label>
        <div id="editor-campaign-settings" hidden>
          <label><input id="editor-bonus" type="checkbox"> Special Level</label>
          <label>Room label <input id="editor-section-label" maxlength="60"></label>
        </div>
        <label>Room name <input id="editor-room-name" maxlength="60"></label>
        <label>Creator note (optional in Settings) <input id="editor-hint" maxlength="180"></label>
        <label>Width in tiles <input id="editor-room-width" type="number" min="18" max="120"></label>
        <label>Route countdown, seconds <input id="editor-route-time" type="number" min="0" max="120" step="any"></label>
        <label hidden>Timed switch, seconds <input id="editor-switch-time" type="number" min="0.05" max="120" step="any" required></label>
        <p id="editor-route-time-help" class="editor-help">Use 0 for an untimed ceiling, floor, or red/blue button.</p>
        <h2>Selected object</h2>
        <div id="editor-object"></div>
      </aside>
    </div>
    <p id="editor-status" class="editor-status" role="status"></p>`;

  const find = id => root.querySelector('#editor-' + id);
  const canvas = find('canvas');
  const ctx = canvas.getContext('2d');
  const library = new Map();
  let campaignEdits = new Map();
  let campaignMode = false;
  let customCurrent;
  const campaignSlots = () => [...campaign.levels.map(entry => entry.id),
    ...[...campaignEdits.keys()].filter(id => Number(id) > campaign.levels.length).sort((a, b) => Number(a) - Number(b))];
  let storageError = false;
  let current;
  let roomIndex = 0;
  let selected = -1;
  let selectionPoint = null;
  let tool = 'select';
  let drag = null;
  let undo = [];
  let redo = [];
  const room = () => current.level.rooms[roomIndex];
  const timedSwitch = () => room().objects.find(item => item.type === 'timed');
  const message = text => { find('status').textContent = text; };

  function readLibrary() {
    try { for (const draft of savedDrafts(localStorage)) library.set(draft.id, draft); }
    catch { storageError = true; }
  }

  function writeCampaignEdits(edits) {
    localStorage.setItem(campaignStorageKey, JSON.stringify([...edits]));
  }

  function openCampaignSlot(id) {
    const source = campaign.levels[Number(id) - 1];
    const draft = campaignEdits.get(id) ?? (source && campaignDraft(source));
    if (!draft) return;
    activate(draft);
    render();
    savedMessage();
  }

  function save() {
    if (campaignMode) {
      campaignEdits.set(current.id, current);
      try { writeCampaignEdits(campaignEdits); storageError = false; }
      catch { storageError = true; }
      return;
    }
    library.set(current.id, current);
    try {
      localStorage.setItem(storagePrefix + current.id, JSON.stringify(current));
      storageError = false;
    } catch { storageError = true; }
  }

  function savedMessage() {
    message(storageError ? 'Browser storage is unavailable or full. Export JSON to keep your changes.' :
      current.verified === current.revision ? 'Cleared in playtest. Saved on this device.' : campaignMode ?
        'Campaign edits stay on this device until you export them.' : 'Draft saved on this device.');
  }

  function addLevel(level) {
    if (!level) {
      level = { version: formatVersion, name: 'Untitled level', hitboxes: 'forgiving', rooms: [blankRoom()] };
    }
    current = { id: newId(), revision: newId(), verified: null, level };
    activate(current);
    save();
    render();
    savedMessage();
  }

  function activate(draft) {
    current = draft;
    roomIndex = 0;
    selected = -1;
    selectionPoint = null;
    tool = 'select';
    drag = null;
    undo = [];
    redo = [];
  }

  function snapshot() { return { level: structuredClone(current.level), roomIndex, selected }; }

  function commit(before) {
    undo.push(before);
    if (undo.length > 80) undo.shift();
    redo.length = 0;
    current.revision = newId();
    save();
    render();
    savedMessage();
  }

  function change(edit) {
    const before = snapshot();
    edit();
    commit(before);
  }

  function restore(from, to) {
    if (!from.length) return;
    to.push(snapshot());
    const previous = from.pop();
    current.level = previous.level;
    roomIndex = previous.roomIndex;
    selected = previous.selected;
    selectionPoint = null;
    current.revision = newId();
    save();
    render();
    savedMessage();
  }

  function option(value, text) {
    const item = document.createElement('option');
    item.value = value;
    item.textContent = text;
    return item;
  }

  function setTool(value) {
    tool = value;
    drag = null;
    if (tool !== 'select') {
      selected = -1;
      selectionPoint = null;
    }
    render();
  }

  const palette = find('palette');
  const categories = document.createElement('div');
  categories.className = 'editor-categories';
  const navigation = document.createElement('div');
  navigation.className = 'editor-palette-navigation';
  navigation.hidden = true;
  const back = document.createElement('button');
  back.type = 'button';
  back.textContent = 'Back';
  back.setAttribute('aria-label', 'Back to object categories');
  const heading = document.createElement('h3');
  navigation.append(back, heading);
  palette.append(categories, navigation);

  const groups = new Map();
  const categoriesByName = new Map();
  let activeCategory;
  back.addEventListener('click', () => {
    groups.get(activeCategory.textContent).hidden = true;
    navigation.hidden = true;
    categories.hidden = false;
    activeCategory.focus();
  });
  for (const [type, spec] of Object.entries(objects)) {
    if (!groups.has(spec.group)) {
      const group = document.createElement('div');
      group.className = 'editor-object-group';
      group.hidden = true;
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', spec.group);
      const category = document.createElement('button');
      category.type = 'button';
      category.textContent = spec.group;
      category.addEventListener('click', () => {
        activeCategory = category;
        heading.textContent = spec.group;
        categories.hidden = true;
        navigation.hidden = false;
        group.hidden = false;
        back.focus();
      });
      categories.append(category);
      groups.set(spec.group, group);
      categoriesByName.set(spec.group, category);
      palette.append(group);
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.object = type;
    button.style.setProperty('--object-color', spec.color);
    button.textContent = spec.label;
    button.addEventListener('click', () => setTool(type));
    groups.get(spec.group).append(button);
  }

  function syncObjectPalette(item) {
    if (!item) return;
    const spec = objects[item.type];
    const group = groups.get(spec.group);
    if (!group) return;
    activeCategory = categoriesByName.get(spec.group);
    heading.textContent = spec.group;
    categories.hidden = true;
    navigation.hidden = false;
    for (const value of groups.values()) value.hidden = value !== group;
  }

  function render() {
    if (!current) return;
    find('title').textContent = campaignMode ? 'Campaign Dev Mode' : 'Level editor';
    find('custom-tools').hidden = campaignMode;
    find('campaign-tools').hidden = !campaignMode;
    find('campaign-settings').hidden = !campaignMode;
    find('room-name').parentElement.hidden = campaignMode && !current.level.sectioned && current.level.rooms.length === 1;
    if (campaignMode) {
      find('campaign-slot').replaceChildren(...campaignSlots().map(id => {
        const draft = campaignEdits.get(id);
        const source = campaign.levels[Number(id) - 1];
        return option(id, 'Level ' + Number(id) + ' - ' + (draft?.level.name ?? source.level.name) + (draft ? ' (draft)' : ''));
      }));
      find('campaign-slot').value = current.id;
      find('campaign-discard').disabled = !campaignEdits.has(current.id) || Number(current.id) > campaign.levels.length;
      find('bonus').checked = current.level.bonus;
      find('section-label').value = current.level.sectionLabel;
    } else {
      find('library').replaceChildren(...[...library.values()].map(draft => option(draft.id, draft.level.name)));
      find('library').value = current.id;
    }
    find('room-list').replaceChildren(...current.level.rooms.map((item, i) => option(i, (i + 1) + ' · ' + item.name)));
    find('room-list').value = roomIndex;
    find('name').value = current.level.name;
    find('room-name').value = room().name;
    find('hint').value = room().hint;
    find('room-width').value = room().columns;
    const timed = timedSwitch();
    find('switch-time').parentElement.hidden = !timed;
    find('switch-time').value = timed?.duration ?? '';
    find('route-time').parentElement.hidden = Boolean(timed);
    find('route-time-help').hidden = Boolean(timed);
    find('route-time').value = room().gateDuration;
    find('undo').disabled = !undo.length;
    find('redo').disabled = !redo.length;
    find('delete-room').disabled = current.level.rooms.length === 1;
    find('prev-room').disabled = roomIndex === 0;
    find('next-room').disabled = roomIndex >= current.level.rooms.length - 1;
    find('add-room').disabled = find('copy-room').disabled = current.level.rooms.length >= maxRooms;
    find('select-tool').setAttribute('aria-pressed', String(tool === 'select'));
    find('erase-tool').setAttribute('aria-pressed', String(tool === 'erase'));
    find('pan-tool').setAttribute('aria-pressed', String(tool === 'pan'));
    canvas.toggleAttribute('data-pan', tool === 'pan');
    const selectedItem = tool === 'select' ? room().objects[selected] : null;
    const paletteType = selectedItem?.type ?? (['select', 'erase', 'pan'].includes(tool) ? null : tool);
    for (const button of find('palette').querySelectorAll('[data-object]')) {
      button.setAttribute('aria-pressed', String(button.dataset.object === paletteType));
      button.disabled = current.level.version === 1 && button.dataset.object.endsWith('Pickup');
    }
    find('help').textContent = tool === 'select' ? 'Select or drag an object. Drag any corner grip to resize, or choose an overlapping object in the inspector.'
      : tool === 'erase' ? 'Tap or drag over an object to remove it.' : tool === 'pan' ? 'Drag to scroll the board at higher zoom.' : 'Tap to place ' + objects[tool].label.toLowerCase() + ', or drag to size it.';
    renderInspector();
    draw();
  }

  function changeInput(id, update) {
    find(id).addEventListener('change', event => {
      const input = event.currentTarget;
      if (!input.checkValidity()) { input.reportValidity(); render(); return; }
      const before = snapshot();
      if (update(input) === false) { render(); return; }
      commit(before);
    });
  }

  changeInput('bonus', input => { current.level.bonus = input.checked; });
  changeInput('section-label', input => { current.level.sectionLabel = input.value.trim() || 'Room'; });
  changeInput('name', input => { current.level.name = input.value.trim() || 'Untitled level'; });
  changeInput('room-name', input => { room().name = input.value.trim() || 'Room ' + (roomIndex + 1); });
  changeInput('hint', input => { room().hint = input.value; });
  changeInput('route-time', input => { room().gateDuration = input.valueAsNumber || 0; });
  changeInput('switch-time', input => { timedSwitch().duration = input.valueAsNumber; });
  changeInput('room-width', input => {
    if (!Number.isInteger(input.valueAsNumber) || room().objects.some(item => item.x + item.w > input.valueAsNumber)) {
      message('Move or resize the objects outside the new width first.');
      return false;
    }
    room().columns = input.valueAsNumber;
  });

  function inspectorInput(labelText, value, apply, attributes = {}) {
    const label = document.createElement('label');
    label.textContent = labelText;
    const input = document.createElement('input');
    Object.assign(input, attributes, { value });
    input.addEventListener('change', () => {
      const next = input.type === 'number' ? input.valueAsNumber : input.value;
      if (!input.checkValidity() || input.type === 'number' && !Number.isFinite(next)) {
        input.reportValidity();
        renderInspector();
        return;
      }
      change(() => apply(next));
    });
    label.append(input);
    return label;
  }

  function renderInspector() {
    const panel = find('object');
    panel.replaceChildren();
    const item = room().objects[selected];
    if (!item) { panel.textContent = 'Select an object on the grid.'; return; }
    const spec = objects[item.type];
    const title = document.createElement('strong');
    title.textContent = spec.label;
    panel.append(title);
    const overlapping = selectionPoint ? hits(selectionPoint) : [];
    if (overlapping.length > 1 && overlapping.includes(selected)) {
      const label = document.createElement('label');
      label.textContent = 'Overlapping objects';
      const picker = document.createElement('select');
      for (const [layer, index] of overlapping.entries()) {
        const object = room().objects[index];
        picker.append(option(index, (layer + 1) + '. ' + objects[object.type].label + ' (' + object.x + ', ' + object.y + ')'));
      }
      picker.value = String(selected);
      picker.addEventListener('change', () => {
        selected = Number(picker.value);
        syncObjectPalette(room().objects[selected]);
        renderInspector();
        draw();
        panel.querySelector('select').focus({ preventScroll: true });
      });
      label.append(picker);
      panel.append(label);
    }
    for (const [key, label, min, max] of [
      ['x', 'Column', 0, room().columns - item.w], ['y', 'Row', 0, rows - item.h],
      ['w', 'Width', 1, room().columns - item.x], ['h', 'Height', 1, rows - item.y],
    ]) {
      if (spec.fixed && (key === 'w' || key === 'h') || spec.singleRow && key === 'h') continue;
      panel.append(inspectorInput(label, item[key], value => { item[key] = value; }, { type: 'number', min: campaignMode && (key === 'w' || key === 'h') ? 1 / cell : min, max, step: campaignMode ? 'any' : 1 }));
    }
    for (const [key, label] of [['delay', 'Collapse delay, seconds'], ['recovery', 'Return delay, seconds'], ['duration', 'Open time, seconds']]) {
      if (!(key in item)) continue;
      const title = item.type === 'mine' && key === 'delay' ? 'Fuse seconds' : label;
      panel.append(inspectorInput(title, item[key], value => { item[key] = value; }, { type: 'number', min: 0.05, max: 120, step: 'any' }));
    }
    if (item.type === 'shootingStar') panel.append(inspectorInput('Chase speed', item.seekSpeed, value => { item.seekSpeed = value; }, { type: 'number', min: 20, max: 400 }));
    if (item.type === 'mine') {
      const label = document.createElement('label');
      label.textContent = 'Blast area';
      const size = document.createElement('select');
      size.append(option(0, '2 x 2 above and right'));
      for (let reach = 1; reach <= 8; reach++) {
        const width = reach * 2 + 1;
        size.append(option(reach, width + ' x ' + width + ' centered'));
      }
      size.value = String(item.reach);
      size.addEventListener('change', () => change(() => { item.reach = Number(size.value); }));
      label.append(size);
      panel.append(label);
    }
    if (spec.channel !== undefined) panel.append(inspectorInput('Key channel', item.channel, value => { item.channel = value; }, { type: 'number', min: 1, max: 8 }));
    if (item.type === 'phasePlatform') {
      for (const [key, title, min, max] of [['solidFor', 'Solid seconds', 0.3, 12],
        ['awayFor', 'Absent seconds', 0.3, 12], ['offset', 'Start offset seconds', 0, 24]]) {
        panel.append(inspectorInput(title, item[key], value => { item[key] = value; }, { type: 'number', min, max, step: 'any' }));
      }
    }
    if (item.type === 'updraft') panel.append(inspectorInput('Lift strength', item.lift, value => { item.lift = value; }, { type: 'number', min: 1100, max: 2400 }));
    if (item.type === 'shapeGate') {
      panel.append(inspectorInput('Required axis (w or h)', item.axis, value => { item.axis = value; }, { required: true, pattern: '[wh]' }));
      panel.append(inspectorInput('Required size in cells', item.sizeCells, value => { item.sizeCells = value; }, { type: 'number', min: 1, max: 14 }));
    }
    if (item.type === 'conveyor') panel.append(inspectorInput('Belt speed (negative moves left)', item.velocity, value => { item.velocity = value; }, { type: 'number', min: -280, max: 280 }));
    if (item.type === 'spring') panel.append(inspectorInput('Launch strength', item.impulse, value => { item.impulse = value; }, { type: 'number', min: 400, max: 850 }));
    if (spec.period !== undefined) {
      for (const [key, title, min, max, step] of [['travelX', 'Travel columns', -120, 120, 1],
        ['travelY', 'Travel rows', -rows, rows, 1], ['period', 'Cycle seconds', 0.75, 60, 'any']]) {
        panel.append(inspectorInput(title, item[key], value => { item[key] = value; }, { type: 'number', min, max, step }));
      }
    }
    if (item.type === 'portal') panel.append(inspectorInput('Pair number', item.pair, value => { item.pair = value; }, { type: 'number', min: 1, max: 24 }));
    if (item.type === 'circuitSwitch') {
      panel.append(inspectorInput('Sequence position', item.order, value => { item.order = value; }, { type: 'number', min: 1, max: circuitSymbols.length }));
      const label = document.createElement('label');
      label.textContent = 'Switch symbol';
      const select = document.createElement('select');
      select.append(...circuitSymbols.map((symbol, index) => option(index, symbol)));
      select.value = item.symbol;
      select.addEventListener('change', () => change(() => { item.symbol = Number(select.value); }));
      label.append(select);
      panel.append(label);
    }
    if (item.type === 'clue') panel.append(inspectorInput('Clue text', item.text, value => { item.text = value; }, { maxLength: 180 }));
    const actions = document.createElement('div');
    actions.className = 'editor-inspector-actions';
    const duplicate = document.createElement('button');
    duplicate.textContent = 'Duplicate';
    const canDuplicate = item.type !== 'spawn' && item.type !== 'flag' && room().objects.length < 500;
    duplicate.disabled = !canDuplicate;
    function duplicateAt(x, y) {
      const copy = { ...item, x, y };
      if (item.type === 'circuitSwitch' && !assignCircuit(copy)) return;
      change(() => {
        selected = room().objects.push(copy) - 1;
        selectionPoint = { x, y };
      });
    }
    duplicate.addEventListener('click', () => duplicateAt(
      clamp(item.x + 1, 0, room().columns - item.w),
      clamp(item.y + 1, 0, rows - item.h),
    ));
    const directions = document.createElement('div');
    directions.className = 'editor-duplicate-directions';
    directions.setAttribute('role', 'group');
    directions.setAttribute('aria-label', 'Duplicate in a direction');
    for (const [arrow, label, dx, dy] of [
      ['←', 'Duplicate left', -item.w, 0],
      ['↑', 'Duplicate up', 0, -item.h],
      ['↓', 'Duplicate down', 0, item.h],
      ['→', 'Duplicate right', item.w, 0],
    ]) {
      const x = item.x + dx;
      const y = item.y + dy;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = arrow;
      button.title = label;
      button.setAttribute('aria-label', label);
      button.disabled = !canDuplicate || x < 0 || y < 0 || x + item.w > room().columns || y + item.h > rows;
      button.addEventListener('click', () => duplicateAt(x, y));
      directions.append(button);
    }
    const remove = document.createElement('button');
    remove.textContent = 'Delete object';
    remove.addEventListener('click', deleteSelected);
    actions.append(duplicate, remove, directions);
    panel.append(actions);
  }

  function drawObject(item, active = false, preview = false) {
    const spec = objects[item.type];
    const x = item.x * cell;
    const y = item.y * cell;
    const w = item.w * cell;
    const h = item.h * cell;
    const zone = zoneTypes.has(item.type);
    if (!zone || !active || preview) {
      ctx.globalAlpha = zone ? 0.19 : active ? 0.94 : 0.56;
      ctx.fillStyle = spec.color;
      ctx.fillRect(x + 0.5, y + 0.5, w - 1, h - 1);
      ctx.globalAlpha = 1;
    }
    if (active) {
      ctx.strokeStyle = '#080d1b';
      ctx.lineWidth = 4.5;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
    ctx.strokeStyle = active ? '#abfcff' : spec.color;
    ctx.lineWidth = active ? 2.5 : 1;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    if (active && spec.period !== undefined) {
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + h / 2);
      ctx.lineTo(x + w / 2 + item.travelX * cell, y + h / 2 + item.travelY * cell);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (active && zone && !preview) return;
    const marker = item.type === 'circuitSwitch' ? circuitSymbols[item.symbol] : item.type === 'portal' ? item.pair : spec.marker;
    if (!marker) return;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (zone) ctx.globalAlpha = 0.52;
    ctx.fillText(marker, x + w / 2, y + h / 2);
    ctx.globalAlpha = 1;
  }

  function draw() {
    const width = room().columns * cell;
    const height = rows * cell;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const zoom = find('zoom').value;
    canvas.style.width = zoom === 'fit' ? '100%' : width * Number(zoom) + 'px';
    ctx.fillStyle = '#10172a';
    ctx.fillRect(0, 0, width, height);
    const selectedItem = room().objects[selected];
    for (const item of room().objects) if (zoneTypes.has(item.type)) drawObject(item);
    for (const item of room().objects) if (!zoneTypes.has(item.type) && item !== selectedItem) drawObject(item);
    ctx.strokeStyle = '#a7b9e12b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = cell; x < width; x += cell) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, height); }
    for (let y = cell; y < height; y += cell) { ctx.moveTo(0, y + 0.5); ctx.lineTo(width, y + 0.5); }
    ctx.stroke();
    if (selectedItem) {
      drawObject(selectedItem, true);
      for (const { x, y, scaleX, scaleY, radius } of resizeHandles(selectedItem)) {
        const hx = radius * scaleX;
        const hy = radius * scaleY;
        ctx.fillStyle = '#10172a';
        ctx.fillRect(x - hx, y - hy, 2 * hx, 2 * hy);
        ctx.fillStyle = '#55f4f7';
        ctx.fillRect(x - hx * 0.7, y - hy * 0.7, hx * 1.4, hy * 1.4);
      }
    }
    if (drag?.placement) drawObject(drag.placement, true, true);
  }

  function resizeHandles(item) {
    if (tool !== 'select' || !item || objects[item.type].fixed) return [];
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return [];
    const scaleX = canvas.width / bounds.width;
    const scaleY = canvas.height / bounds.height;
    const radius = Math.min(7, item.w * cell / scaleX / 3, item.h * cell / scaleY / 3);
    return [[false, false], [true, false], [false, true], [true, true]].map(([left, top]) => {
      const x = clamp((item.x + (left ? 0 : item.w)) * cell, radius * scaleX, canvas.width - radius * scaleX);
      const y = clamp((item.y + (top ? 0 : item.h)) * cell, radius * scaleY, canvas.height - radius * scaleY);
      return { x, y, scaleX, scaleY, radius, left, top, clientX: bounds.left + x / scaleX, clientY: bounds.top + y / scaleY };
    });
  }

  function location(event, snap = true) {
    const bounds = canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width * room().columns;
    const y = (event.clientY - bounds.top) / bounds.height * rows;
    return snap ? { x: clamp(Math.floor(x), 0, room().columns - 1), y: clamp(Math.floor(y), 0, rows - 1) } : { x, y };
  }

  function hits(point) {
    const foreground = [];
    const background = [];
    const list = room().objects;
    for (let i = list.length - 1; i >= 0; i--) {
      const item = list[i];
      if (point.x < item.x || point.x >= item.x + item.w || point.y < item.y || point.y >= item.y + item.h) continue;
      (zoneTypes.has(item.type) ? background : foreground).push(i);
    }
    return [...foreground, ...background];
  }

  function placement(start, end) {
    const spec = objects[tool];
    const moved = start.x !== end.x || start.y !== end.y;
    const resize = moved && !spec.fixed;
    const width = resize ? Math.abs(start.x - end.x) + 1 : Math.min(spec.size[0], room().columns);
    const height = resize ? Math.abs(start.y - end.y) + 1 : spec.size[1];
    const w = width;
    const h = spec.singleRow ? 1 : height;
    const x = clamp(resize ? Math.min(start.x, end.x) : end.x, 0, room().columns - w);
    const y = clamp(resize && !spec.singleRow ? Math.min(start.y, end.y) : end.y, 0, rows - h);
    return makeObject(tool, x, y, w, h);
  }

  function assignCircuit(item) {
    const used = room().objects.filter(existing => existing.type === 'circuitSwitch');
    const symbol = circuitSymbols.findIndex((_, i) => !used.some(existing => existing.symbol === i));
    const index = circuitSymbols.findIndex((_, i) => !used.some(existing => existing.order === i + 1));
    if (symbol < 0 || index < 0) { message('A circuit can contain up to eight switches.'); return false; }
    item.order = index + 1;
    item.symbol = symbol;
    return true;
  }

  function erase(point) {
    const index = hits(point)[0] ?? -1;
    if (index >= 0) {
      room().objects.splice(index, 1);
      drag.changed = true;
    }
  }

  for (const type of ['contextmenu', 'selectstart', 'dragstart']) {
    root.addEventListener(type, event => {
      if (!event.target.closest('input, textarea, select')) event.preventDefault();
    });
  }

  function beginPan(gesture, x, y) {
    const board = canvas.parentElement;
    Object.assign(gesture, { pan: true, x, y, left: board.scrollLeft, top: board.scrollTop });
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || drag) return;
    if (tool === 'pan' && event.pointerType !== 'mouse') return;
    event.preventDefault();
    if (tool === 'pan') {
      drag = { id: event.pointerId };
      beginPan(drag, event.clientX, event.clientY);
      canvas.setPointerCapture(event.pointerId);
      return;
    }
    const point = location(event);
    drag = { id: event.pointerId, start: point, before: snapshot(), changed: false };
    const board = canvas.parentElement;
    const selectedItem = room().objects[selected];
    const grip = resizeHandles(selectedItem)
      .map(handle => ({ ...handle, distance: Math.hypot(event.clientX - handle.clientX, event.clientY - handle.clientY) }))
      .filter(handle => handle.distance <= 14)
      .sort((a, b) => a.distance - b.distance)[0];
    if (grip) {
      const { x, y, w, h } = selectedItem;
      drag.resize = { ...grip, startX: event.clientX, startY: event.clientY, original: { x, y, w, h } };
    }
    if (!drag.resize && (board.scrollWidth > board.clientWidth || board.scrollHeight > board.clientHeight)) {
      const gesture = drag;
      const { clientX: x, clientY: y } = event;
      gesture.holdOrigin = { x, y };
      gesture.holdTimer = setTimeout(() => {
        if (drag !== gesture) return;
        current.level = gesture.before.level;
        selected = gesture.before.selected;
        selectionPoint = null;
        gesture.placement = null;
        beginPan(gesture, x, y);
        renderInspector();
        draw();
      }, 350);
    }
    canvas.setPointerCapture(event.pointerId);
    if (tool === 'select') {
      if (!drag.resize) {
        const hitPoint = campaignMode ? location(event, false) : point;
        const overlapping = hits(hitPoint);
        const sameCell = selectionPoint && point.x === Math.floor(selectionPoint.x) && point.y === Math.floor(selectionPoint.y);
        const foregroundHit = overlapping.length > 0 && !zoneTypes.has(room().objects[overlapping[0]].type);
        if (!overlapping.includes(selected) || (!sameCell && foregroundHit && zoneTypes.has(selectedItem?.type))) {
          selected = overlapping[0] ?? -1;
        }
        selectionPoint = hitPoint;
        const item = room().objects[selected];
        if (item) syncObjectPalette(item);
        if (item) drag.original = { x: item.x, y: item.y };
      }
    } else if (tool === 'erase') erase(campaignMode ? location(event, false) : point);
    else drag.placement = placement(point, point);
    renderInspector();
    draw();
  });

  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    if (drag.pan) {
      canvas.parentElement.scrollLeft = drag.left + drag.x - event.clientX;
      canvas.parentElement.scrollTop = drag.top + drag.y - event.clientY;
      return;
    }
    if (drag.holdOrigin && Math.hypot(event.clientX - drag.holdOrigin.x, event.clientY - drag.holdOrigin.y) > 8) {
      clearTimeout(drag.holdTimer);
      drag.holdOrigin = null;
    }
    const point = location(event);
    if (drag.resize) {
      const item = room().objects[selected];
      const { startX, startY, scaleX, scaleY, left, top, original } = drag.resize;
      const { x, y, w, h } = original;
      const dx = Math.round((event.clientX - startX) * scaleX / cell);
      const dy = Math.round((event.clientY - startY) * scaleY / cell);
      if (left) {
        item.x = clamp(x + dx, Math.max(0, -(item.travelX ?? 0)), x + w - 1);
        item.w = x + w - item.x;
      } else {
        item.w = clamp(w + dx, 1, room().columns - x - Math.max(0, item.travelX ?? 0));
      }
      if (!objects[item.type].singleRow) {
        if (top) {
          item.y = clamp(y + dy, Math.max(0, -(item.travelY ?? 0)), y + h - 1);
          item.h = y + h - item.y;
        } else {
          item.h = clamp(h + dy, 1, rows - y - Math.max(0, item.travelY ?? 0));
        }
      }
      drag.changed = item.x !== x || item.y !== y || item.w !== w || item.h !== h;
    } else if (tool === 'select' && drag.original) {
      const item = room().objects[selected];
      item.x = clamp(drag.original.x + point.x - drag.start.x, 0, room().columns - item.w);
      item.y = clamp(drag.original.y + point.y - drag.start.y, 0, rows - item.h);
      drag.changed = item.x !== drag.original.x || item.y !== drag.original.y;
    } else if (tool === 'erase') erase(campaignMode ? location(event, false) : point);
    else if (drag.placement) drag.placement = placement(drag.start, point);
    draw();
  });

  function endGesture(event, cancelled) {
    if (event.pointerId !== drag?.id) return;
    const finished = drag;
    clearTimeout(finished.holdTimer);
    drag = null;
    if (finished.pan) return;
    if (cancelled) {
      current.level = finished.before.level;
      selected = finished.before.selected;
      selectionPoint = null;
    } else if (finished.placement) {
      const item = placement(finished.start, location(event));
      const list = room().objects;
      const existing = ['spawn', 'flag'].includes(item.type) ? list.findIndex(value => value.type === item.type) : -1;
      if (item.type === 'circuitSwitch' && !assignCircuit(item)) { draw(); return; }
      if (existing >= 0) list[existing] = item;
      else if (list.length < 500) list.push(item);
      else { message('This room has reached its 500-object limit.'); draw(); return; }
      selected = existing >= 0 ? existing : list.length - 1;
      finished.changed = true;
      syncObjectPalette(room().objects[selected]);
    }
    if (!cancelled && finished.changed) commit(finished.before);
    else render();
  }

  canvas.addEventListener('pointerup', event => endGesture(event, false));
  canvas.addEventListener('pointercancel', event => endGesture(event, true));
  canvas.addEventListener('lostpointercapture', event => endGesture(event, true));

  function deleteSelected() {
    if (selected < 0) return;
    change(() => { room().objects.splice(selected, 1); selected = -1; });
  }

  find('close').addEventListener('click', close);
  find('campaign-slot').addEventListener('change', event => openCampaignSlot(event.currentTarget.value));
  find('campaign-discard').addEventListener('click', () => {
    if (!confirm('Discard the local edits for Level ' + Number(current.id) + '?')) return;
    const next = new Map(campaignEdits);
    next.delete(current.id);
    try {
      writeCampaignEdits(next);
      campaignEdits = next;
      openCampaignSlot(current.id);
    } catch { message('Could not remove the campaign draft from this browser.'); }
  });
  find('campaign-import').addEventListener('click', () => find('campaign-file').click());
  find('campaign-file').addEventListener('change', async event => {
    const input = event.currentTarget;
    const [file] = input.files;
    input.value = '';
    if (!file) return;
    if (file.size > campaignFileLimit) { message('Choose a campaign JSON file under 20 MB.'); return; }
    try {
      const candidate = readCampaign(JSON.parse(await file.text()));
      if (!campaignMode) return;
      const { changed, conflicts } = compareCampaign(campaign, candidate);
      if (conflicts.length) throw new Error('These slots changed since export: ' + conflicts.join(', ') + '.');
      if (!changed.length) { message('This file matches the built-in campaign.'); return; }
      const preview = changed.slice(0, 12).map(entry => 'Level ' + Number(entry.id) + ' - ' + entry.level.name);
      if (changed.length > preview.length) preview.push('Plus ' + (changed.length - preview.length) + ' more');
      const replaced = changed.filter(entry => campaignEdits.has(entry.id)).length;
      if (!confirm('Load ' + changed.length + ' campaign drafts on this device?\\n\\n' + preview.join('\\n') +
        (replaced ? '\\n\\nThis replaces ' + replaced + ' existing drafts for these slots.' : ''))) return;
      const next = new Map(campaignEdits);
      for (const entry of changed) {
        const draft = campaignDraft(entry);
        const published = campaign.levels[Number(entry.id) - 1];
        draft.base = published ? campaignFingerprint(published.level) : undefined;
        next.set(entry.id, draft);
      }
      writeCampaignEdits(next);
      campaignEdits = next;
      openCampaignSlot(changed[0].id);
      message('Imported ' + changed.length + ' campaign drafts on this device.');
    } catch (error) { message('Could not import campaign: ' + error.message); }
  });

  find('campaign-export').addEventListener('click', () => {
    try {
      const entries = campaignSlots().map(id => {
        const draft = campaignEdits.get(id);
        const source = campaign.levels[Number(id) - 1];
        if (!draft) return { ...source, base: campaignFingerprint(source.level) };
        try { return { id, base: draft.base, level: compileCampaignDraft(draft.level) }; }
        catch (error) { throw new Error('Level ' + Number(id) + ' - ' + error.message); }
      });
      download(readCampaign(makeCampaign(entries)), 'sizable-campaign.json');
      message('Exported all ' + entries.length + ' campaign levels.');
    } catch (error) { message('Could not export campaign: ' + error.message); }
  });
  find('library').addEventListener('change', event => {
    activate(library.get(event.currentTarget.value));
    render();
    savedMessage();
  });
  find('new').addEventListener('click', () => addLevel());
  find('copy').addEventListener('click', () => {
    const copy = structuredClone(current.level);
    copy.name = current.level.name.slice(0, 65) + ' copy';
    copy.version = formatVersion;
    addLevel(copy);
  });
  find('delete').addEventListener('click', () => {
    if (!confirm('Delete “' + current.level.name + '” from this browser?')) return;
    try { localStorage.removeItem(storagePrefix + current.id); }
    catch { message('The browser could not delete this saved draft.'); return; }
    library.delete(current.id);
    if (!library.size) addLevel();
    else {
      activate(library.values().next().value);
      render();
      savedMessage();
    }
  });
  find('room-list').addEventListener('change', event => {
    roomIndex = Number(event.currentTarget.value);
    selected = -1;
    render();
  });
  find('add-room').addEventListener('click', () => change(() => {
    roomIndex = current.level.rooms.push(blankRoom(current.level.rooms.length + 1)) - 1;
    selected = -1;
  }));
  find('copy-room').addEventListener('click', () => change(() => {
    const copy = structuredClone(room());
    copy.name = copy.name.slice(0, 54) + ' copy';
    current.level.rooms.splice(++roomIndex, 0, copy);
    selected = -1;
  }));
  function moveRoom(offset) {
    change(() => {
      const list = current.level.rooms;
      const [item] = list.splice(roomIndex, 1);
      roomIndex += offset;
      list.splice(roomIndex, 0, item);
    });
  }
  find('prev-room').addEventListener('click', () => moveRoom(-1));
  find('next-room').addEventListener('click', () => moveRoom(1));
  find('delete-room').addEventListener('click', () => {
    if (!confirm('Delete “' + room().name + '” from this level? You can undo this.')) return;
    change(() => {
      current.level.rooms.splice(roomIndex, 1);
      roomIndex = Math.min(roomIndex, current.level.rooms.length - 1);
      selected = -1;
    });
  });
  find('select-tool').addEventListener('click', () => setTool('select'));
  find('erase-tool').addEventListener('click', () => setTool('erase'));
  find('pan-tool').addEventListener('click', () => setTool('pan'));
  find('undo').addEventListener('click', () => restore(undo, redo));
  find('redo').addEventListener('click', () => restore(redo, undo));
  find('zoom').addEventListener('change', draw);
  find('import').addEventListener('click', () => find('file').click());
  find('file').addEventListener('change', async event => {
    const input = event.currentTarget;
    const [file] = input.files;
    input.value = '';
    if (!file) return;
    if (file.size > maxFileSize) { message('Choose a Sizable JSON file under 2 MB.'); return; }
    try { addLevel(readLevel(JSON.parse(await file.text()))); }
    catch (error) { message('Could not import: ' + error.message); }
  });
  function download(data, filename) {
    const output = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(output);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  find('export').addEventListener('click', () => {
    download(current.level, (current.level.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'sizable-level') + '.sizable.json');
  });
  function playtest(selectedRoom = null) {
    try {
      const level = campaignMode
        ? compileCampaignDraft(selectedRoom === null ? current.level : {
          ...current.level, sectioned: true, rooms: [current.level.rooms[selectedRoom]],
          name: (current.level.name + ' / ' + current.level.rooms[selectedRoom].name).slice(0, 72),
        })
        : compileLevel(current.level, selectedRoom);
      const { id, revision } = current;
      const segment = selectedRoom === null ? '' : ':room-' + (selectedRoom + 1);
      play({ ...level, customKey: (campaignMode ? 'campaign-draft:' : '') + id + ':' + revision + segment }, () => {
        if (selectedRoom === null && current.id === id && current.revision === revision) {
          current.verified = revision;
          save();
        }
      });
    } catch (error) { message(error.message); }
  }
  find('play').addEventListener('click', () => playtest());
  find('test-room').addEventListener('click', () => playtest(roomIndex));

  root.addEventListener('keydown', event => {
    if (event.target.closest('input, select, textarea') || drag) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      deleteSelected();
    }
    if ((event.ctrlKey || event.metaKey) && ['z', 'y'].includes(event.key.toLowerCase())) {
      event.preventDefault();
      if (event.shiftKey || event.key.toLowerCase() === 'y') restore(redo, undo);
      else restore(undo, redo);
    }
  });

  readLibrary();
  if (library.size) activate(library.values().next().value);
  else addLevel();
  try {
    const saved = new Map(JSON.parse(localStorage.getItem(campaignStorageKey) ?? '[]'));
    campaignEdits = new Map([...saved].filter(([id, draft]) => /^\d{3,4}$/.test(id) &&
      draft?.id === id && draft.level?.rooms?.length && typeof draft.revision === 'string'));
  } catch { campaignEdits = new Map(); }
  return { show(remix = null, { slot = null, resume = false } = {}) {
    root.hidden = false;
    if (slot !== null) {
      if (!campaignMode) customCurrent = current;
      campaignMode = true;
      openCampaignSlot(campaign.levels[slot].id);
      find('close').focus({ preventScroll: true });
      return;
    }
    if (campaignMode && !resume) {
      campaignMode = false;
      activate(customCurrent);
    }
    if (remix) {
      const copy = structuredClone(remix);
      copy.version = formatVersion;
      copy.name = copy.name.slice(0, 65) + ' remix';
      addLevel(copy);
    }
    render();
    savedMessage();
    find('close').focus({ preventScroll: true });
  } };
}
