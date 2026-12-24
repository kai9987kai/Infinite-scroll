// Panel templates only interpolate known species, biome IDs, static strings
// and validated numeric data. User-entered searches never become HTML.
const content = $('content');
let filterText = '',
  filterKind = 'All',
  tabOpen = '',
  pending = null;
const journalTabs = [
  ['pedia', 'Animals'],
  ['quests', 'Quests'],
  ['daily', 'Daily trio'],
  ['stats', 'Stats'],
];
const mapTabs = [
  ['map', 'Nearby'],
  ['biomes', 'Biomes'],
  ['pins', 'Pins'],
];
function button(label, action, cls = '', disabled = false) {
  return (
    '<button class="control ' +
    cls +
    '" data-do="' +
    action +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    label +
    '</button>'
  );
}
function row(icon, title, note, action, tail = '›', active = null) {
  return (
    '<button class="rowBtn" data-do="' +
    action +
    '" ' +
    (active === null ? '' : 'aria-pressed="' + active + '"') +
    '>' +
    art(icon) +
    '<span>' +
    title +
    '<small>' +
    note +
    '</small></span><em>' +
    tail +
    '</em></button>'
  );
}
function showPanel(title, icon, html, tab = '', tabs = []) {
  keys.clear();
  tabOpen = tab;
  $('headArt').innerHTML = art(icon);
  write('heading', title);
  $('tabs').innerHTML = tabs
    .map(
      ([key, label]) =>
        '<button aria-pressed="' + (key === tab) + '" data-do="' + key + '">' + label + '</button>',
    )
    .join('');
  content.innerHTML = '<div class="stack">' + html + '</div>';
  content.scrollTop = 0;
  if (!panel.open) panel.showModal();
  $('closeBtn').focus({ preventScroll: true });
}
function journal(tab = 'pedia') {
  refreshDay();
  const show = (html) => showPanel('Field journal', 'book', html, tab, journalTabs);
  if (tab === 'pedia') {
    show(
      '<div class="row"><h3 class="grow">Animalpedia</h3><span>' +
        discoveredAnimals.size +
        ' / ' +
        ANIMALS.length +
        ' species</span></div>' +
        '<div class="search"><input id="search" type="search" autocomplete="off" aria-label="Search animals" placeholder="Find a species"><select aria-label="Filter species" id="filter">' +
        ['All', 'Discovered', 'Unseen', 'Favourites', 'Common', 'Rare', 'Legendary']
          .map((x) => '<option>' + x + '</option>')
          .join('') +
        '</select></div><div class="grid" id="pediaGrid"></div>',
    );
    $('search').value = filterText;
    $('filter').value = filterKind;
    $('search').oninput = (e) => {
      filterText = e.target.value;
      updatePedia();
    };
    $('filter').onchange = (e) => {
      filterKind = e.target.value;
      updatePedia();
    };
    updatePedia();
  } else if (tab === 'quests') {
    show(
      '<p>Quest rewards unlock in order. Every find and step counts towards later goals too.</p>' +
        QUESTS.map((q, i) => {
          const done = questIndex > i,
            n = done ? q.target : progress(q);
          return (
            '<div class="box"><div class="row"><span class="grow ' +
            (done ? 'good' : '') +
            '">' +
            (done ? '✓ ' : i + 1 + '. ') +
            q.title +
            '</span><em>+' +
            q.reward +
            ' XP</em></div><div class="row"><p class="grow">' +
            q.text +
            '</p><span>' +
            n +
            ' / ' +
            q.target +
            '</span></div><div class="meter"><i style="width:' +
            (n / q.target) * 100 +
            '%"></i></div></div>'
          );
        }).join(''),
    );
  } else if (tab === 'daily') {
    show(
      '<h3>' +
        (daily.done.length === 3 ? 'Trio complete!' : 'Today’s field assignment') +
        '</h3><p>Collect a new sighting of each species today for <em>75 bonus XP</em>. The list changes at local midnight.</p>' +
        daily.targets
          .map((name) =>
            row(
              name,
              name,
              daily.done.includes(name) ? 'Found today' : 'Follow the closest sighting',
              'track:' + name,
              daily.done.includes(name) ? '✓' : 'Track',
            ),
          )
          .join('') +
        '<div class="box row"><span class="grow">Completed trios</span><em>' +
        format(dayWins) +
        '</em></div>',
    );
  } else {
    const stats = [
      ['Level', getLevel()],
      ['Total XP', format(xp)],
      ['Animals found', format(collected.size)],
      ['Species', discoveredAnimals.size + ' / 18'],
      ['Rare or legendary', format(rareFound)],
      ['Steps', format(totalDistance)],
      ['Quests', questIndex + ' / ' + QUESTS.length],
      ['Biomes', discoveredBiomes.size + ' / 7'],
      ['Portal jumps', format(portalsUsed)],
      ['Chests opened', format(chestCount)],
      ['Daily trios', format(dayWins)],
      ['Map pins', pins.length + ' / 12'],
    ];
    show(
      '<div class="grid">' +
        stats
          .map(
            ([name, value]) =>
              '<div class="box"><span class="label">' +
              name +
              '</span><em class="big">' +
              value +
              '</em></div>',
          )
          .join('') +
        '</div><p>Gain ' +
        format(getLevel() ** 2 * 45 - xp) +
        ' more XP to reach level ' +
        (getLevel() + 1) +
        '. Repeated sightings at the same location only count once.</p>',
    );
  }
}
function updatePedia() {
  const filter = filterKind.toLowerCase(),
    search = filterText.trim().toLowerCase();
  const list = ANIMALS.filter((a) => {
    const found = discoveredAnimals.has(a.name);
    return (
      a.name.toLowerCase().includes(search) &&
      (filter === 'all' ||
        filter === a.rarity ||
        (filter === 'favourites' && favourites.has(a.name)) ||
        (filter === 'discovered' && found) ||
        (filter === 'unseen' && !found))
    );
  }).sort(
    (a, b) =>
      Number(discoveredAnimals.has(b.name)) - Number(discoveredAnimals.has(a.name)) ||
      a.name.localeCompare(b.name),
  );
  $('pediaGrid').innerHTML =
    list
      .map((a) => {
        const found = discoveredAnimals.has(a.name);
        return (
          '<button data-do="animal:' +
          a.name +
          '" class="control entry ' +
          (found ? 'known' : 'unknown') +
          '">' +
          art(a.name) +
          a.name +
          '<small>' +
          (found ? '✓ ' + a.rarity : 'Unseen') +
          '</small>' +
          (favourites.has(a.name) ? '<span class="fav">★</span>' : '') +
          '</button>'
        );
      })
      .join('') || '<p style="grid-column:1/-1">No matching species.</p>';
}
function animalDetail(name) {
  const a = ANIMALS.find((v) => v.name === name),
    r = records[name],
    fav = favourites.has(name);
  const notes = r
    ? '<p>' +
      format(r.count) +
      ' found since V4. Last seen in ' +
      BIOMES.find((b) => b.id === r.biome).name +
      ' at ' +
      coords(r) +
      '.</p>'
    : '<p>' +
      (discoveredAnimals.has(name)
        ? 'Discovered on your earlier safari.'
        : 'Still waiting to be discovered. Track this species to find a nearby animal.') +
      '</p>';
  showPanel(
    name,
    'book',
    '<div class="thumb">' +
      art(name) +
      '</div><div class="row"><h3 class="grow">' +
      name +
      ' ' +
      a.emoji +
      '</h3><span>' +
      a.rarity +
      ' · +' +
      a.xp +
      ' XP</span></div>' +
      '<p>“' +
      a.sound +
      '”</p>' +
      notes +
      '<div class="split">' +
      button(fav ? '★ Favourite' : '☆ Favourite', 'fav:' + name) +
      button('Track nearest', 'track:' + name, 'primary') +
      '</div>' +
      button('Back to Animalpedia', 'pedia'),
    'pedia',
    journalTabs,
  );
}
function atlas(tab = 'map') {
  const show = (html) => showPanel('Safari map', 'map', html, tab, mapTabs);
  if (tab === 'map') {
    show(
      '<div class="row"><h3 class="grow">' +
        pickBiome(world.y).name +
        '</h3><span>' +
        coords(world) +
        '</span></div><canvas width="464" height="224" id="atlas" aria-label="Nearby terrain, animal locations and landmarks"></canvas>' +
        '<p><span style="color:white">■ Common</span>　<em>■ Rare</em>　<span style="color:#ee97ff">■ Legendary</span>　<span style="color:#56eaff">■ Pin</span></p>' +
        '<div class="split">' +
        button('Pin here', 'pin', 'primary', pins.length >= 12) +
        button('Return to camp', 'home') +
        '</div>' +
        (goal
          ? row('compass', 'Following ' + goal.name, coords(goal) + ' · Stop tracking', 'stopTrack', '×')
          : '') +
        '<h3>Track a landmark</h3><div class="split">' +
        ['chest', 'portal', 'balloon']
          .map(
            (k) =>
              '<button class="control entry" data-do="track:' +
              k +
              '">' +
              art(k) +
              k[0].toUpperCase() +
              k.slice(1) +
              '</button>',
          )
          .join('') +
        '</div>',
    );
    mapPaint($('atlas'), 0.19);
  } else if (tab === 'biomes') {
    const yNow = Math.floor(world.y / (CELL_H * 6));
    show(
      '<p>Travel north or south to discover new biomes. Revisit unlocked areas here. Fast travel earns no steps.</p>' +
        BIOMES.map((b, i) => {
          const here = pickBiome(world.y) === b,
            seen = discoveredBiomes.has(b.id);
          const offset = positiveMod(i - yNow + 3, 7) - 3;
          return (
            '<div class="box row"><span class="swatch" style="background:linear-gradient(135deg,' +
            b.bg2 +
            ',' +
            b.bg3 +
            ')"></span><span class="grow">' +
            b.name +
            '<small>' +
            (here
              ? 'You are here'
              : seen
                ? 'Discovered'
                : Math.abs(offset) +
                  ' band' +
                  (Math.abs(offset) > 1 ? 's' : '') +
                  (offset > 0 ? ' south' : ' north')) +
            '</small></span>' +
            button(here ? 'Here' : seen ? 'Travel' : 'Locked', 'biome:' + i, '', !seen || here) +
            '</div>'
          );
        }).join(''),
    );
  } else {
    show(
      '<p>Save up to 12 locations. Return to a saved spot at any time.</p>' +
        button('Pin current location', 'pin', 'primary', pins.length >= 12) +
        pins
          .map(
            (p, i) =>
              '<div class="box row"><span class="grow">' +
              pickBiome(p.y).name +
              '<small>' +
              coords(p) +
              '</small></span>' +
              button('Travel', 'jump:' + i) +
              button('Remove', 'remove:' + i) +
              '</div>',
          )
          .join(''),
    );
  }
}
function settings() {
  const y = tabOpen === 'options' ? content.scrollTop : 0;
  const toggle = (k, artId, title, note) =>
    row(artId, title, note, 'pref:' + k, prefs[k] ? 'On' : 'Off', prefs[k]);
  showPanel(
    'Settings',
    'compass',
    toggle('motion', 'glide', 'Animations', 'Bobbing, sparkles and celebrations') +
      toggle('particles', 'leaf', 'Floating scenery', 'Requires animations') +
      toggle('cycle', 'moon', 'Day and night', 'Light changes as you travel') +
      toggle('sky', 'sun', 'V3 sky', 'Replace terrain with the original gradient and grid') +
      toggle('labels', 'paw', 'Animal labels', 'Show names and rarity stars') +
      '<div class="split"><label>Glide speed<select id="speed">' +
      [0.5, 1, 2, 4]
        .map(
          (s) =>
            '<option value="' +
            s +
            '" ' +
            (prefs.speed === s ? 'selected' : '') +
            '>' +
            s +
            '×</option>',
        )
        .join('') +
      '</select></label><label>View scale<select id="scale">' +
      zooms
        .map(
          (z, i) =>
            '<option value="' + i + '" ' + (prefs.zoom === i ? 'selected' : '') + '>' + z + '×</option>',
        )
        .join('') +
      '</select></label></div>' +
      '<div class="split">' +
      button('How to play', 'help') +
      button('Field pack', 'pack') +
      '</div>',
    'options',
  );
  $('speed').onchange = (e) => {
    prefs.speed = Number(e.target.value);
    safeSave(true);
  };
  $('scale').onchange = (e) => setZoom(Number(e.target.value));
  content.scrollTop = y;
}
function pack() {
  const status = corrupt
    ? 'Unreadable local save. Export this run before resetting or importing.'
    : storageError
      ? 'Browser storage unavailable. Export to keep your progress.'
      : 'Progress saves automatically in this browser.';
  showPanel(
    'Field pack',
    'pack',
    row('tent', 'Return to camp', 'Keep your finds and steps.', 'home') +
      row(
        'Horse',
        'Classic mode',
        'Only horses, with the original long legs.',
        'classic',
        classicMode ? 'On' : 'Off',
        classicMode,
      ) +
      row(
        'paw',
        'Unicode style',
        classicMode ? 'Always on in Classic mode.' : 'Switch between pixel art and emoji legs.',
        'unicode',
        unicodeOn() ? 'On' : 'Off',
        unicodeOn(),
      ) +
      row('star', 'Safari party', 'Celebrate with a shower of stars.', 'party') +
      '<div class="box stack"><h3>Journey data</h3><p id="saveStatus" role="status">' +
      status +
      '</p><div class="split">' +
      button('Save now', 'save') +
      button('Export', 'export') +
      button('Import', 'import') +
      '</div></div>' +
      '<div class="split">' +
      button('Settings', 'settings') +
      button('Reset journey', 'reset') +
      '</div>',
    'pack',
  );
  for (const [act, id] of Object.entries({
    home: 'homeBtn',
    classic: 'classicBtn',
    unicode: 'unicodeBtn',
    party: 'partyBtn',
    save: 'saveBtn',
    reset: 'resetJourneyBtn',
  }))
    content.querySelector('[data-do="' + act + '"]').id = id;
  $('unicodeBtn').disabled = classicMode;
}
function help() {
  showPanel(
    'How to play',
    'compass',
    '<p><strong>Explore</strong> by dragging anywhere on the field, using a scroll wheel or pressing <kbd>WASD</kbd> or the arrow keys. Hold <kbd>Shift</kbd> to go faster. Pinch to zoom, or press <kbd>+</kbd>, <kbd>−</kbd> or <kbd>0</kbd>.</p>' +
      '<p><strong>Collect</strong> animals by tapping or clicking them. The same species can give XP at every new location. Gold stars mark rare animals and trophies mark legendary ones.</p>' +
      '<p><strong>Scan</strong> to mark rare animals. Open your journal to track a specific species. Follow the arrow or press <kbd>G</kbd> to glide to your target. You still choose what to collect. Use <kbd>Esc</kbd> to stop tracking.</p>' +
      '<p><strong>Use</strong> portals and balloons to travel, read signs for tips and open chests for bonus XP. Pin favourite spots in Map.</p>' +
      '<p><kbd>1</kbd> Scan　<kbd>2</kbd> Journal　<kbd>3</kbd> Map<br><kbd>4</kbd> or <kbd>Space</kbd> Auto-glide　<kbd>5</kbd> or <kbd>P</kbd> Photo<br><kbd>6</kbd> Pack　<kbd>Esc</kbd> Close or exit photo mode</p>' +
      '<p>Use <kbd>Tab</kbd> and <kbd>Enter</kbd> to activate controls. Change animations in Settings. Use Pack for the original Unicode and Classic modes, backups and resets.</p>' +
      '<div class="split">' +
      button('Settings', 'settings') +
      button('Explore', 'close', 'primary') +
      '</div>',
    'help',
  );
}
function download(blob, filename) {
  const url = URL.createObjectURL(blob),
    link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function exportJourney() {
  download(
    new Blob([JSON.stringify(snapshot())], { type: 'application/json' }),
    'Safari-' + today() + '.json',
  );
}
$('loadFile').onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = '';
  try {
    if (f.size > 32 * 1024 * 1024) throw Error('Too large');
    const s = validateSave(JSON.parse(await f.text()));
    if (!panel.open || tabOpen !== 'pack') return;
    pending = s;
    showPanel(
      'Restore journey?',
      'book',
      '<p>This V' +
        s.version +
        ' backup contains ' +
        format(s.collected.length) +
        ' animals, ' +
        format(s.xp) +
        ' XP and ' +
        format(s.totalDistance) +
        ' steps. Restoring replaces the current V4 journey.</p>' +
        '<div class="split">' +
        button('Cancel', 'pack') +
        button('Restore', 'restore', 'primary') +
        '</div>',
      'confirm',
    );
  } catch {
    pending = null;
    if ($('saveStatus'))
      write(
        'saveStatus',
        'Choose a valid V3 or V4 JSON backup up to 32 MB. Your progress is unchanged.',
      );
  }
};
function runAction(str) {
  const [action, arg] = str.split(':'),
    i = Number(arg);
  if (journalTabs.some((t) => t[0] === action)) return journal(action);
  if (mapTabs.some((t) => t[0] === action)) return atlas(action);
  switch (action) {
    case 'close':
      panel.close();
      break;
    case 'animal':
      animalDetail(arg);
      break;
    case 'track':
      trackTarget(arg);
      break;
    case 'stopTrack':
      stopTracking();
      atlas();
      break;
    case 'fav':
      favourites.has(arg) ? favourites.delete(arg) : favourites.add(arg);
      safeSave(true);
      animalDetail(arg);
      break;
    case 'pin':
      if (!pins.some((p) => coords(world) === coords(p)) && pins.length < 12)
        pins.unshift(getWorldPosition());
      lastRadar = '';
      safeSave(true);
      atlas('pins');
      break;
    case 'remove':
      pins.splice(i, 1);
      lastRadar = '';
      safeSave(true);
      atlas('pins');
      break;
    case 'jump':
    case 'biome': {
      const p = action === 'jump' ? pins[i] : { x: world.x, y: (i + 0.5) * CELL_H * 6 };
      if (!p || !discoveredBiomes.has(pickBiome(p.y).id)) return;
      autoGlide = false;
      goal = null;
      panel.close();
      jumpTo(p.x, p.y);
      render();
      safeSave(true);
      showToast('Arrived in ' + pickBiome(p.y).name);
      break;
    }
    case 'pref':
      prefs[arg] = !prefs[arg];
      invalidateScene();
      render();
      safeSave();
      settings();
      content.querySelector('[data-do="' + str + '"]').focus({ preventScroll: true });
      break;
    case 'settings':
      settings();
      break;
    case 'help':
      help();
      break;
    case 'pack':
      pending = null;
      pack();
      break;
    case 'home':
      panel.close();
      goHome();
      break;
    case 'classic':
      panel.close();
      toggleClassic();
      break;
    case 'unicode':
      prefs.unicode = !prefs.unicode;
      invalidateScene();
      safeSave();
      panel.close();
      showToast(prefs.unicode ? 'Unicode legs enabled' : 'Pixel art enabled');
      break;
    case 'party':
      panel.close();
      partyBurst();
      showToast('Safari party!');
      break;
    case 'save':
      write(
        'saveStatus',
        safeSave(true)
          ? 'Journey saved in this browser.'
          : 'Could not save locally. Use Export to keep a backup.',
      );
      break;
    case 'export':
      exportJourney();
      break;
    case 'import':
      $('loadFile').click();
      break;
    case 'restore':
      if (pending) {
        corrupt = false;
        applySave(pending);
        pending = null;
        panel.close();
        render();
        if (safeSave(true)) showToast('Journey restored.');
      }
      break;
    case 'reset':
      showPanel(
        'Start over?',
        'tent',
        '<p>This clears V4 discoveries, XP, quests, pins and preferences in this browser. An existing V3 save stays untouched. Export a backup first if you want to keep this journey.</p>' +
          button('Export current journey', 'export') +
          '<div class="split">' +
          button('Cancel', 'pack') +
          button('Reset everything', 'confirmReset', 'danger') +
          '</div>',
        'confirm',
      );
      break;
    case 'confirmReset':
      panel.close();
      resetJourney();
      break;
  }
}
panel.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-do]');
  if (btn && !btn.disabled) runAction(btn.dataset.do);
  if (e.target === panel) {
    const r = panel.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      panel.close();
  }
});
panel.addEventListener('close', () => {
  if (panel.open) return;
  keys.clear();
  pending = null;
  dirty = true;
  tabOpen = '';
});
$('closeBtn').onclick = () => panel.close();
