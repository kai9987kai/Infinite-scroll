// Mutable run state stays independent of the DOM and browser scroll extents.
const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'infiniteUnicodeSafariV4Save',
  OLD_KEY = 'infiniteUnicodeSafariV3Save';
const tiles = new Map(),
  objects = new Map(),
  trail = [],
  keys = new Set();
const mediaMotion = matchMedia('(prefers-reduced-motion: reduce)');
const zooms = [0.6, 0.8, 1, 1.25, 1.5, 2];
const initPrefs = () => ({
  unicode: false,
  sky: false,
  labels: true,
  particles: true,
  motion: !mediaMotion.matches,
  cycle: true,
  zoom: 2,
  speed: 1,
});
let world = { x: 0, y: 0 },
  xp = 0,
  totalDistance = 0,
  questIndex = 0,
  portalsUsed = 0,
  rareFound = 0,
  chestCount = 0;
let guiding = false,
  autoGlide = false,
  classicMode = false,
  photoMode = false,
  dirty = true,
  prefs = initPrefs();
let collected = new Set(),
  discoveredAnimals = new Set(),
  discoveredBiomes = new Set(),
  openedObjects = new Set();
let favourites = new Set(),
  pins = [],
  goal = null,
  records = {},
  daily,
  dayWins = 0;
let lastBiomeId = '',
  saveTimer,
  storageError = false,
  corrupt = false,
  hasPlayed = false;
const panel = $('panel'),
  field = $('field');
const validName = (s) => ANIMALS.some((a) => a.name === s);
const validBiome = (s) => BIOMES.some((b) => b.id === s);
const okNum = (n) => Number.isFinite(n) && Math.abs(n) < 1e12;
const isPosition = (p) => p && okNum(p.x) && okNum(p.y);
const format = (n) => Math.floor(n).toLocaleString('en-GB');
const coords = (p) => Math.round(p.x / 10) + ', ' + Math.round(p.y / 10);
const getWorldPosition = () => ({ ...world });
const getLevel = () => levelFromXp(xp);
const unicodeOn = () => prefs.unicode || classicMode;
function today() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
function refreshDay() {
  const date = today();
  if (daily?.date === date) return;
  const seed = Landscape.hash(Number(date.replaceAll('-', '')), 7);
  const commons = species.common;
  daily = {
    date,
    targets: [
      commons[seed % commons.length].name,
      commons[(seed + 4) % commons.length].name,
      species.rare[(seed >>> 8) % species.rare.length].name,
    ],
    done: [],
  };
}
function snapshot() {
  return {
    version: 4,
    ...world,
    totalDistance,
    xp,
    questIndex,
    portalsUsed,
    rareFound,
    autoGlide,
    classicMode,
    collected: [...collected],
    discoveredAnimals: [...discoveredAnimals],
    discoveredBiomes: [...discoveredBiomes],
    openedObjects: [...openedObjects],
    prefs,
    records,
    favourites: [...favourites],
    pins,
    daily,
    dayWins,
    goal,
    savedAt: new Date().toISOString(),
  };
}
function safeSave(force = false) {
  if (corrupt) return false;
  if (!force) {
    if (!saveTimer) saveTimer = setTimeout(() => safeSave(true), 800);
    return true;
  }
  clearTimeout(saveTimer);
  saveTimer = 0;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot()));
    storageError = false;
    return true;
  } catch {
    if (!storageError) showToast('Autosave unavailable. Export a backup from your pack.');
    storageError = true;
    return false;
  }
}
function validateSave(s) {
  const fail = () => {
    throw new Error('Invalid safari record');
  };
  if (!s || ![3, 4].includes(s.version)) fail();
  for (const key of ['xp', 'totalDistance', 'questIndex', 'portalsUsed', 'rareFound']) {
    if (!okNum(s[key]) || s[key] < 0 || (key !== 'totalDistance' && !Number.isInteger(s[key]))) fail();
  }
  if (
    s.questIndex > QUESTS.length ||
    typeof s.autoGlide !== 'boolean' ||
    typeof s.classicMode !== 'boolean'
  )
    fail();
  const cell = (k) => typeof k === 'string' && /^-?\d{1,10},-?\d{1,10}$/.test(k);
  for (const [key, test] of Object.entries({
    collected: cell,
    discoveredAnimals: validName,
    discoveredBiomes: validBiome,
    openedObjects: (k) => typeof k === 'string' && k.startsWith('obj:') && cell(k.slice(4)),
  }))
    if (!Array.isArray(s[key]) || !s[key].every(test)) fail();
  if (s.version === 3) {
    if (![s.virtualX, s.virtualY, s.scrollX, s.scrollY].every(okNum)) fail();
    s = { ...s, x: s.virtualX + s.scrollX - WORLD_CENTER, y: s.virtualY + s.scrollY - WORLD_CENTER };
  }
  if (!isPosition(s)) fail();
  const p = initPrefs();
  if (s.version === 4) {
    for (const k in p) if (typeof s.prefs?.[k] === typeof p[k]) p[k] = s.prefs[k];
    if (!Number.isInteger(p.zoom) || !zooms[p.zoom] || ![0.5, 1, 2, 4].includes(p.speed)) fail();
  }
  const clean = {};
  if (s.records)
    for (const a of ANIMALS) {
      const rec = s.records[a.name];
      if (
        rec &&
        Number.isSafeInteger(rec.count) &&
        rec.count > 0 &&
        isPosition(rec) &&
        validBiome(rec.biome)
      )
        clean[a.name] = { count: rec.count, x: rec.x, y: rec.y, biome: rec.biome };
    }
  const list = Array.isArray(s.pins)
    ? s.pins
        .filter(isPosition)
        .slice(0, 12)
        .map((t) => ({ x: t.x, y: t.y }))
    : [];
  const fav = Array.isArray(s.favourites) ? s.favourites.filter(validName) : [];
  const d = s.daily;
  const savedDaily =
    d &&
    d.date === today() &&
    Array.isArray(d.targets) &&
    d.targets.length === 3 &&
    d.targets.every(validName) &&
    Array.isArray(d.done) &&
    d.done.every(validName)
      ? {
          date: d.date,
          targets: d.targets,
          done: [...new Set(d.done.filter((n) => d.targets.includes(n)))],
        }
      : null;
  const t = s.goal;
  let target =
    isPosition(t) &&
    typeof t.name === 'string' &&
    cell(t.key) &&
    [...ANIMALS.map((a) => a.name), 'chest', 'portal', 'sign', 'balloon'].includes(t.name)
      ? { x: t.x, y: t.y, key: t.key, name: t.name }
      : null;
  if (target) {
    const [x, y] = target.key.split(',').map(Number);
    const pos = validName(target.name) ? animalPos(x, y) : objectPos(x, y);
    if (pos.x !== target.x || pos.y !== target.y) target = null;
  }
  return {
    ...s,
    prefs: p,
    records: clean,
    pins: list,
    favourites: fav,
    daily: savedDaily,
    goal: target,
    dayWins: Number.isSafeInteger(s.dayWins) && s.dayWins >= 0 ? s.dayWins : 0,
  };
}
function applySave(s) {
  guiding = false;
  world = { x: s.x, y: s.y };
  ({
    totalDistance,
    xp,
    questIndex,
    portalsUsed,
    rareFound,
    autoGlide,
    classicMode,
    prefs,
    records,
    pins,
    daily,
    dayWins,
    goal,
  } = s);
  collected = new Set(s.collected);
  openedObjects = new Set(s.openedObjects);
  discoveredAnimals = new Set(s.discoveredAnimals);
  discoveredBiomes = new Set(s.discoveredBiomes);
  favourites = new Set(s.favourites);
  chestCount = [...openedObjects].filter(
    (k) => getObjectType(...k.slice(4).split(',').map(Number)) === 'chest',
  ).length;
  refreshDay();
  keys.clear();
  trail.length = 0;
  lastBiomeId = '';
  dirty = true;
  hasPlayed = collected.size > 0 || totalDistance > 0;
  invalidateScene();
}
function restoreJourney() {
  refreshDay();
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(OLD_KEY);
  } catch {
    storageError = true;
    showToast('Local saves are disabled. Use Pack to export your journey.');
    return;
  }
  if (raw === null) return;
  try {
    const s = validateSave(JSON.parse(raw));
    applySave(s);
    if (s.version === 3) showToast('V3 journey copied. Your original save is unchanged.');
  } catch {
    corrupt = true;
    showToast('Unreadable save. Autosave paused until you import a backup or reset.');
  }
}
function resetJourney() {
  corrupt = false;
  clearTimeout(saveTimer);
  saveTimer = 0;
  applySave({
    x: 0,
    y: 0,
    totalDistance: 0,
    xp: 0,
    questIndex: 0,
    rareFound: 0,
    portalsUsed: 0,
    autoGlide: false,
    classicMode: false,
    collected: [],
    discoveredAnimals: [],
    discoveredBiomes: [],
    openedObjects: [],
    prefs: initPrefs(),
    records: {},
    favourites: [],
    pins: [],
    daily: null,
    dayWins: 0,
    goal: null,
  });
  render();
  safeSave(true);
  showToast('A new journey begins.');
}
function jumpTo(x, y) {
  if (!isPosition({ x, y })) return;
  guiding = false;
  world = { x, y };
  trail.length = 0;
  dirty = true;
  safeSave();
}
function walk(dx, dy) {
  if (!dx && !dy) return;
  if (!isPosition({ x: world.x + dx, y: world.y + dy })) return;
  totalDistance += Math.hypot(dx, dy) / 28;
  world.x += dx;
  world.y += dy;
  dirty = true;
  hasPlayed = true;
  safeSave();
}
function goHome() {
  autoGlide = false;
  goal = null;
  jumpTo(0, 0);
  render();
  safeSave(true);
  showToast('Back at camp. Your steps are safe.');
}
function followTarget() {
  if (!goal) return;
  guiding = !guiding;
  autoGlide = false;
  dirty = true;
  safeSave();
}
function stopTracking() {
  guiding = false;
  goal = null;
  dirty = true;
  safeSave();
}
function toggleAutoGlide() {
  if (guiding) {
    followTarget();
    return;
  }
  autoGlide = !autoGlide;
  dirty = true;
  showToast(autoGlide ? 'Gliding at ' + prefs.speed + '× speed' : 'Glide stopped');
  safeSave(true);
}
function toggleClassic() {
  classicMode = !classicMode;
  stopTracking();
  invalidateScene();
  safeSave(true);
  showToast(classicMode ? 'Classic mode · Horses only' : 'All species are back');
}
function addXp(amount) {
  const old = getLevel();
  xp += amount;
  if (getLevel() > old) {
    partyBurst(32);
    return 'Level ' + getLevel() + '!';
  }
  return '';
}
function progress(q) {
  return Math.min(
    q.target,
    {
      collect: collected.size,
      distance: Math.floor(totalDistance),
      rare: rareFound,
      biomes: discoveredBiomes.size,
      portals: portalsUsed,
      chests: chestCount,
      species: discoveredAnimals.size,
      legendary: species.legendary.filter((a) => discoveredAnimals.has(a.name)).length,
    }[q.type],
  );
}
function updateQuest() {
  const rewards = [];
  while (questIndex < QUESTS.length && progress(QUESTS[questIndex]) >= QUESTS[questIndex].target) {
    const q = QUESTS[questIndex++];
    addXp(q.reward);
    rewards.push(q);
  }
  if (rewards.length) {
    const gain = rewards.reduce((n, q) => n + q.reward, 0);
    showToast(
      (rewards.length === 1 ? rewards[0].title : rewards.length + ' quests') +
        ' complete! +' +
        gain +
        ' XP',
    );
    safeSave(true);
  }
}
function collectAnimal(key, button) {
  if (photoMode) return;
  const [cx, cy] = key.split(',').map(Number),
    a = pickAnimal(cx, cy);
  if (collected.has(key)) {
    showToast(a.name + ' already found');
    burstAt(button, 6);
    return;
  }
  refreshDay();
  hasPlayed = true;
  collected.add(key);
  discoveredAnimals.add(a.name);
  if (a.rarity !== 'common') rareFound++;
  const pos = animalPos(cx, cy);
  records[a.name] = { ...pos, biome: pickBiome(world.y).id, count: (records[a.name]?.count || 0) + 1 };
  if (goal?.key === key && goal.name === a.name) stopTracking();
  let message = a.name + ' found! +' + a.xp + ' XP';
  const level = addXp(a.xp);
  if (level) message += ' · ' + level;
  if (daily.targets.includes(a.name) && !daily.done.includes(a.name)) {
    daily.done.push(a.name);
    if (daily.done.length === 3) {
      dayWins++;
      addXp(75);
      message += ' · Daily trio! +75 XP';
      partyBurst();
    } else message += ' · Daily trio ' + daily.done.length + '/3';
  }
  burstAt(button, 16);
  showToast(message);
  dirty = true;
  render();
  safeSave(true);
}
function activateObject(key, button) {
  if (photoMode) return;
  const raw = key.slice(4),
    [cx, cy] = raw.split(',').map(Number),
    type = getObjectType(cx, cy);
  if (goal?.key === raw && goal.name === type) stopTracking();
  if (type === 'chest') {
    if (openedObjects.has(key)) {
      showToast('This chest is already open.');
      return;
    }
    openedObjects.add(key);
    chestCount++;
    addXp(35);
    burstAt(button, 20);
    showToast('Treasure found! +35 XP');
  }
  if (type === 'sign') {
    const tips = [
      'Switch to Unicode in your pack to stretch those legs.',
      'Golden stars mean rare. Crowns mark legendary animals.',
      'Use Scan to follow a rare animal.',
      'Classic mode fills the field with horses.',
      'Pack lets you export a backup of your journey.',
    ];
    showToast(tips[hashInt(cx, cy, 222) % tips.length]);
  }
  if (type === 'balloon') {
    jumpTo(world.x, world.y - CELL_H * 8);
    addXp(12);
    showToast('Balloon lift! +12 XP');
  }
  if (type === 'portal') {
    openedObjects.add(key);
    portalsUsed++;
    const h = hashInt(cx, cy, 1234),
      dx = ((h % 7) - 3) * CELL_W * 18,
      dy = (((h >> 4) % 7) - 3) * CELL_H * 18;
    jumpTo(world.x + dx, world.y + (dx || dy ? dy : CELL_H * 18));
    addXp(25);
    partyBurst(36);
    showToast('Portal jump! +25 XP');
  }
  dirty = true;
  render();
  safeSave(true);
}
// Place the first clearing by hand without changing V3 cell IDs or rolls.
// All navigation, labels, map markers and photographs use this same projection.
const clearing = {
  '-2,-1': [-268, -133],
  '-1,-1': [-84, -42],
  '0,-1': [-10, -70],
  '1,-1': [74, -43],
  '2,-1': [193, -24],
  '-2,0': [-165, 4],
  '-1,0': [-66, 21],
  '0,0': [-298, -197],
  '1,0': [-104, 194],
  '2,0': [270, 26],
  '-2,1': [-136, 74],
  '-1,1': [70, 22],
  '0,1': [138, 23],
  '1,1': [111, 73],
  '2,1': [263, 99],
  '3,0': [321, -10],
  '3,1': [318, 65],
  '-3,-2': [8, 4],
  '-1,2': [0, 193],
  '0,2': [-259, 132],
  '1,2': [97, 193],
};
function animalPos(cx, cy) {
  const p = clearing[cx + ',' + cy];
  if (p) return { x: p[0] * 3, y: p[1] * 3 };
  const h = Landscape.hash(cx, cy, 21);
  let x = cx * CELL_W + (h % 83) - 41,
    y = cy * CELL_H + ((h >>> 8) % 61) - 30;
  if (Math.abs(cx) <= 3 && Math.abs(cy) <= 4) {
    if (Math.abs(cx) === 3) x = Math.sign(cx) * Math.max(Math.abs(x), 869);
    if (Math.abs(cy) === 2) y = Math.sign(cy) * 575;
    if (Math.abs(cy) === 3) y += Math.sign(cy) * 54;
  }
  return { x, y };
}
function objectPos(cx, cy) {
  if (cx === 0 && cy === -3) return { x: -101, y: -26 };
  if (cx === -3 && cy === 1) return { x: -860, y: 340 };
  if (cx === -3 && cy === -1) return { x: -414, y: -107 };
  return { x: cx * CELL_W + 136, y: cy * CELL_H + 98 };
}
function inView(center, halfWidth, halfHeight, fn) {
  const x0 = Math.floor((center.x - halfWidth) / CELL_W) - 1,
    x1 = Math.ceil((center.x + halfWidth) / CELL_W) + 1;
  const y0 = Math.floor((center.y - halfHeight) / CELL_H) - 1,
    y1 = Math.ceil((center.y + halfHeight) / CELL_H) + 1;
  function emit(x, y, kind, pos) {
    if (Math.abs(pos.x - center.x) <= halfWidth && Math.abs(pos.y - center.y) <= halfHeight)
      fn(x, y, kind, pos);
  }
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++) {
      emit(x, y, 'animal', animalPos(x, y));
      const kind = getObjectType(x, y);
      if (kind) emit(x, y, kind, objectPos(x, y));
    }
  // The camp transpositions are the only cells that can move more than one column.
  for (const key in clearing) {
    const [x, y] = key.split(',').map(Number);
    if (x < x0 || x > x1 || y < y0 || y > y1) emit(x, y, 'animal', animalPos(x, y));
  }
  for (const [x, y] of [
    [0, -3],
    [-3, -1],
  ])
    if (x < x0 || x > x1 || y < y0 || y > y1) emit(x, y, getObjectType(x, y), objectPos(x, y));
}
function nearest(match, landmark = false) {
  let best = null,
    d2 = Infinity;
  const cx = Math.round(world.x / CELL_W),
    cy = Math.round(world.y / CELL_H);
  const consider = (x, y) => {
    const key = x + ',' + y;
    if (!landmark && collected.has(key)) return;
    const item = landmark ? getObjectType(x, y) : pickAnimal(x, y);
    if (!item || !match(item) || (item === 'chest' && openedObjects.has('obj:' + key))) return;
    const p = landmark ? objectPos(x, y) : animalPos(x, y),
      d = (p.x - world.x) ** 2 + (p.y - world.y) ** 2;
    if (d < d2) {
      best = { ...p, key, name: landmark ? item : item.name };
      d2 = d;
    }
  };
  for (let r = 0; r <= 72; r++) {
    for (let x = cx - r; x <= cx + r; x++) {
      consider(x, cy - r);
      if (r) consider(x, cy + r);
    }
    for (let y = cy - r + 1; y < cy + r; y++) {
      consider(cx - r, y);
      consider(cx + r, y);
    }
    if (r > 6 && d2 < ((r - 5) * CELL_H) ** 2) break;
  }
  return best;
}
function trackTarget(name) {
  const landmark = !validName(name);
  if (classicMode && !landmark && name !== 'Horse') {
    panel.close();
    showToast('Turn off Classic in your pack to track this animal.');
    return;
  }
  const target = nearest((item) => (landmark ? item : item.name) === name, landmark);
  if (!target) {
    panel.close();
    showToast('No uncollected sightings in range. Try another area.');
    return;
  }
  goal = target;
  guiding = false;
  autoGlide = false;
  dirty = true;
  hasPlayed = true;
  panel.close();
  safeSave(true);
}
function scannerPulse() {
  const pulse = $('scanPulse');
  pulse.classList.remove('active');
  void pulse.offsetWidth;
  pulse.classList.add('active');
  let n = 0;
  for (const [key, t] of tiles)
    if (t.root.tabIndex === 0 && t.animal.rarity !== 'common' && !collected.has(key)) {
      t.root.classList.add('scanned');
      clearTimeout(t.timer);
      t.timer = setTimeout(() => t.root.classList.remove('scanned'), 2400);
      n++;
    }
  guiding = false;
  goal = classicMode ? null : nearest((a) => a.rarity !== 'common');
  const level = addXp(3);
  dirty = true;
  hasPlayed = true;
  safeSave(true);
  showToast(
    (classicMode
      ? 'Classic mode · No rares'
      : goal
        ? n
          ? n + ' rare or legendary nearby'
          : 'Rare trail located'
        : 'No rare animals in range') +
      ' · +3 XP' +
      (level ? ' · ' + level : ''),
  );
}
