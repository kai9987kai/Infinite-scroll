// Cached raster sprites keep terrain, map and HUD useful even when offline.
const sprites = new Map(),
  ground = $('terrain'),
  groundCtx = ground.getContext('2d', { alpha: false });
let ratio = 1,
  sceneKey = '',
  lastRadar = '',
  clockDark = 0;
function art(key) {
  if (!sprites.has(key))
    sprites.set(key, (validName(key) ? animalSprite(key) : propSprite(key)).toDataURL());
  return '<img draggable="false" alt="" class="pixel" src="' + sprites.get(key) + '">';
}
function icons(el = document) {
  for (const tag of el.querySelectorAll('[data-art]')) tag.innerHTML = art(tag.dataset.art);
}
function write(id, value) {
  const n = $(id);
  if (n.textContent !== String(value)) n.textContent = value;
}
function invalidateScene() {
  $('stage').replaceChildren();
  tiles.clear();
  objects.clear();
  sceneKey = '';
  lastRadar = '';
  lastBiomeId = '';
  dirty = true;
}
function showToast(text) {
  const el = $('toast');
  write('toast', text);
  el.classList.add('show');
  $('guide').hidden = true;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(
    () => {
      el.classList.remove('show');
      dirty = true;
    },
    text.length > 45 ? 3300 : 2100,
  );
}
function burst(x, y, n, party = false) {
  const box = document.createDocumentFragment(),
    assets = party ? ['star', 'leaf', 'paw', 'sun', 'book', 'trophy'] : ['star', 'paw', 'star'];
  n = prefs.motion ? n : Math.min(n, 3);
  for (let i = 0; i < n; i++) {
    const el = document.createElement('span'),
      a = Math.random() * 6.283;
    el.className = 'burst';
    el.ariaHidden = 'true';
    if (unicodeOn())
      el.textContent = (party ? ['🎉', '🌟', '✨', '💫', '🦄', '🐎', '🦖', '🦊'] : ['✨', '⭐', '🎉'])[
        i % (party ? 8 : 3)
      ];
    else el.innerHTML = art(assets[i % assets.length]);
    const range = prefs.motion ? 1 : 0.15;
    el.style.cssText =
      'left:' +
      x +
      'px;top:' +
      y +
      'px;width:' +
      (12 + Math.random() * 20) +
      'px;--x:' +
      Math.cos(a) * (40 + Math.random() * (party ? innerWidth * 0.65 : 110)) * range +
      'px;--y:' +
      Math.sin(a) * (40 + Math.random() * (party ? innerHeight * 0.75 : 110)) * range +
      'px';
    box.append(el);
    setTimeout(() => el.remove(), 920);
  }
  document.body.append(box);
}
function burstAt(button, n) {
  const d = button.getBoundingClientRect();
  burst(d.x + d.width / 2, d.y + d.height / 2, n);
}
function partyBurst(n = 68) {
  burst(innerWidth / 2, innerHeight / 2, n, true);
}
function applyBiome(biome) {
  if (lastBiomeId === biome.id) return;
  if (lastBiomeId && !$('toast').classList.contains('show')) showToast('Entered ' + biome.name);
  lastBiomeId = biome.id;
  discoveredBiomes.add(biome.id);
  write('biomeBadge', biome.name);
  field.style.backgroundColor = biome.bg2;
  document.body.classList.toggle('still', !prefs.motion);
  document.body.classList.toggle('unicode', unicodeOn());
  document.body.classList.toggle('skyview', prefs.sky);
  const parts = $('particles');
  parts.replaceChildren();
  if (prefs.particles && prefs.motion)
    for (let i = 0; i < (unicodeOn() ? 36 : 11); i++) {
      const p = document.createElement('i'),
        w = 8 + Math.floor(Math.random() * 11);
      const icon = biome.particles[i % 4];
      p.style.cssText =
        'left:' +
        Math.random() * 100 +
        '%;width:' +
        w +
        'px;--delay:-' +
        Math.random() * 24 +
        's;--dur:' +
        (11 + Math.random() * 16) +
        's;--drift:' +
        (Math.random() * 330 - 165) +
        'px';
      if (unicodeOn()) {
        p.textContent = icon;
        p.style.fontSize = w + 6 + 'px';
      } else if (biome.id === 'meadow' || biome.id === 'jungle')
        p.innerHTML = art(i % 4 ? 'leaf' : 'star');
      else {
        p.textContent = icon;
        p.style.fontSize = w + 'px';
      }
      parts.append(p);
    }
  safeSave();
}
function updateDayNight() {
  const phase = positiveMod(world.x + world.y, 6000) / 6000;
  const darkness = prefs.cycle ? clamp((-Math.cos(phase * 2 * Math.PI) + 0.16) * 0.4, 0, 0.45) : 0;
  if (Math.round(darkness * 100) !== Math.round(clockDark * 100)) $('shade').style.opacity = darkness;
  const night = darkness > 0.22;
  if (clockDark > 0.22 !== night) $('timeArt').innerHTML = art(night ? 'moon' : 'sun');
  clockDark = darkness;
}
function paintSky(g, w, h, biome) {
  const phase = positiveMod(world.x + world.y, 6000) / 6000;
  const bg = g.createLinearGradient(0, 0, w, h);
  [biome.bg1, biome.bg2, biome.bg3].forEach((color, i) => bg.addColorStop(i / 2, color));
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const glow = (u, v, r, strength) => {
    const halo = g.createRadialGradient(u * w, v * h, 0, u * w, v * h, r * w);
    halo.addColorStop(0, 'rgba(255,255,255,' + strength + ')');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, h);
  };
  glow(0.18, 0.14, 0.25, 0.26);
  glow(0.82, 0.1, 0.2, 0.18);
  glow(0.1 + phase * 0.8, 0.18 + Math.sin(phase * Math.PI) * 0.28, 0.085, 0.5);
  glow(0.9 - phase * 0.8, 0.18 + Math.cos(phase * Math.PI) * 0.24, 0.07, 0.28);
}
function updateTrail(w, h) {
  const end = trail.at(-1);
  if (!end || Math.hypot(end.x - world.x, end.y - world.y) > 128) {
    trail.push({ ...world });
    if (trail.length > 36) trail.shift();
  }
  const layer = $('trail');
  for (let i = 0; i < trail.length; i++) {
    const p = trail[i],
      x = (p.x - world.x) * ratio + w / 2,
      y = (p.y - world.y) * ratio + h / 2;
    let dot = layer.children[i];
    if (!dot) {
      dot = document.createElement('i');
      layer.append(dot);
    }
    dot.hidden =
      (Math.abs(x - w / 2) < 5 && Math.abs(y - h / 2) < 5) || x < 0 || x > w || y < 0 || y > h;
    if (!dot.hidden) {
      dot.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      dot.style.opacity = 0.2 + (0.5 * i) / trail.length;
    }
  }
  while (layer.children.length > trail.length) layer.lastChild.remove();
}
function makeEntry(cx, cy, kind, pos) {
  const animal = kind === 'animal' ? pickAnimal(cx, cy) : null;
  const raw = cx + ',' + cy,
    key = animal ? raw : 'obj:' + raw;
  const h = hashInt(cx, cy, 99),
    flip = pos.x > 0 ? -1 : 1;
  const root = document.createElement('button');
  root.className = animal
    ? 'animal ' + animal.rarity
    : 'worldObject ' + (kind === 'chest' ? 'treasure' : '');
  root.type = 'button';
  root.dataset.key = key;
  root.style.setProperty('--delay', -(h % 2000) + 'ms');
  root.style.setProperty('--face', animal ? flip : 1);
  const shiny = animal ? animal.rarity !== 'common' : kind === 'chest' || kind === 'portal';
  const sparkle = shiny ? '<span class="sparkles"><i></i><i></i><i></i></span>' : '';
  const body = unicodeOn()
    ? animal
      ? '<span class="emoji">' +
        animal.emoji +
        '</span><span class="gem"></span><pre class="legs"></pre>'
      : '<span class="emoji">' +
        { chest: '🎁', portal: '🪐', balloon: '🎈', sign: '🪧' }[kind] +
        '</span>'
    : art(animal ? animal.name : kind);
  root.innerHTML =
    '<span class="sprite">' +
    body +
    sparkle +
    '</span><span class="speech"></span>' +
    (animal ? '<span class="tag"></span>' : '');
  root.addEventListener('click', (e) => {
    if (e.detail && performance.now() < blockClickUntil) return;
    if (animal) collectAnimal(key, root);
    else activateObject(key, root);
  });
  $('stage').append(root);
  return {
    key,
    raw,
    root,
    kind,
    h,
    animal,
    pos,
    flip,
    sprite: root.querySelector('.sprite'),
    speech: root.querySelector('.speech'),
    tag: root.querySelector('.tag'),
    legs: root.querySelector('.legs'),
    gem: root.querySelector('.gem'),
  };
}
function updateEntry(t, w, h) {
  const { pos, animal: a, root, key, kind } = t;
  const used = a ? collected.has(key) : openedObjects.has(key);
  const size = Math.round(
    (a
      ? { Frog: 84, Elephant: 123, Giraffe: 127, Fox: 125, Cat: 92, Dog: 96, Otter: 92, Penguin: 99 }[
          a.name
        ] || 109
      : kind === 'chest'
        ? 79
        : kind === 'sign'
          ? 73
          : 111) * Math.pow(ratio, 0.83),
  );
  const x = Math.round(w / 2 + (pos.x - world.x) * ratio - size / 2),
    y = Math.round(h / 2 + (pos.y - world.y) * ratio - size / 2);
  t.x = x;
  t.y = y;
  t.size = size;
  if (t.sizeWritten !== size) {
    root.style.setProperty('--size', size + 'px');
    root.style.setProperty('--tag', clamp(Math.round(20 * Math.sqrt(ratio)), 16, 24) + 'px');
    t.sizeWritten = size;
  }
  root.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
  const midX = x + size / 2,
    midY = y + size / 2;
  const margin = Math.min(midX, w - midX, midY, h - midY);
  // Leave the top and bottom HUD breathing room on portrait screens. The
  // photo mode always shows every subject, including those near the edges.
  const room =
    w / h < 0.72 && !photoMode ? Math.min(midY - 122, h - midY - 92, margin - size * 0.12) : margin;
  const opacity = photoMode ? 1 : clamp((room + size * 0.07) / (size * 0.49), 0, 1);
  root.style.opacity = opacity;
  root.style.pointerEvents = opacity < 0.3 ? 'none' : '';
  root.tabIndex = opacity >= 0.3 ? 0 : -1;
  root.classList.toggle('targeted', goal?.key === t.raw && goal?.name === (a ? a.name : kind));
  if (t.legs) {
    const len = clamp(Math.floor((h - y - size * 0.9) / 18), 1, 30);
    if (t.len !== len) {
      t.len = len;
      root.style.setProperty('--length', len);
      t.phase = -1;
    }
    updateLegs(t, performance.now());
  }
  if (t.tag) t.tag.hidden = !prefs.labels || ratio < 0.43;
  if (used === t.wasUsed) return;
  t.wasUsed = used;
  if (a) {
    const special =
      a.rarity === 'legendary'
        ? '👑'
        : a.rarity === 'rare'
          ? '💎'
          : t.h % 11 === 0
            ? SPECIALS[t.h % SPECIALS.length]
            : '⭐';
    if (t.gem) t.gem.textContent = special;
    root.classList.toggle('collected', used);
    t.speech.textContent = used
      ? a.name + ' found!'
      : a.sound + ' ' + (a.rarity === 'common' ? '+' + a.xp + ' XP' : a.rarity + '!');
    t.tag.innerHTML =
      (used ? '✓ ' : a.rarity === 'rare' ? art('star') : a.rarity === 'legendary' ? art('trophy') : '') +
      a.name;
    root.setAttribute(
      'aria-label',
      a.name + ', ' + a.rarity + (used ? ', already found' : ', collect for ' + a.xp + ' XP'),
    );
  } else {
    root.classList.toggle('objectUsed', used);
    t.speech.textContent = {
      chest: used ? 'Already open' : 'Open treasure',
      portal: used ? 'Jump again' : 'Jump portal',
      sign: 'Safari tip',
      balloon: 'Sky boost',
    }[kind];
    if (used && kind === 'chest')
      t.sprite.innerHTML = unicodeOn() ? '<span class="emoji">📦</span>' : art('opened');
    if (used && kind === 'portal' && unicodeOn()) t.sprite.innerHTML = '<span class="emoji">🌀</span>';
    root.setAttribute('aria-label', kind + ' · ' + t.speech.textContent);
  }
}
function updateLegs(t, now) {
  const phase = prefs.motion ? Math.floor(now / 135) % 8 : 0;
  if (t.phase === phase) return;
  t.phase = phase;
  t.legs.textContent = Array.from({ length: t.len }, (_, i) =>
    Math.sin((phase * Math.PI) / 4 + i + t.h) > 0 ? t.animal.legs : t.animal.legs.replaceAll(' ', '  '),
  ).join('\n');
}
function mapPaint(canvas, pixelsPerUnit, small = false) {
  const g = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  Landscape.paint(g, world.x / 3, world.y / 3, lastBiomeId, pixelsPerUnit * 3);
  g.fillStyle = '#14294132';
  g.fillRect(0, 0, w, h);
  const mapXY = (p) => [
    Math.round((p.x - world.x) * pixelsPerUnit + w / 2),
    Math.round((p.y - world.y) * pixelsPerUnit + h / 2),
  ];
  function dot(p, color, r) {
    const [x, y] = mapXY(p);
    g.fillStyle = '#1a233e';
    g.fillRect(x - r - 1, y - r - 1, r * 2 + 3, r * 2 + 3);
    g.fillStyle = color;
    g.fillRect(x - r, y - r, r * 2 + 1, r * 2 + 1);
  }
  for (const p of trail) {
    const [x, y] = mapXY(p);
    g.fillStyle = '#fff6a8';
    g.fillRect(x - 1, y - 1, 3, 3);
  }
  inView(world, w / 2 / pixelsPerUnit, h / 2 / pixelsPerUnit, (x, y, k, p) => {
    const key = x + ',' + y;
    if (k === 'animal') {
      if (collected.has(key)) return;
      const a = pickAnimal(x, y);
      dot(
        p,
        a.rarity === 'common' ? '#fffde9' : a.rarity === 'rare' ? '#ffce24' : '#ee97ff',
        small ? (a.rarity === 'common' ? 1 : 2) : 3,
      );
    } else if (!openedObjects.has('obj:' + key) || k === 'portal') {
      if (!small) {
        const [u, v] = mapXY(p);
        g.drawImage(propSprite(k), u - 13, v - 13, 26, 26);
      } else dot(p, '#ff8262', 2);
    }
  });
  for (const p of pins) dot(p, '#56eaff', small ? 2 : 4);
  if (goal) {
    const [x, y] = mapXY(goal);
    g.strokeStyle = '#ffde32';
    g.lineWidth = 2;
    g.strokeRect(x - 7, y - 7, 14, 14);
  }
  const x = w / 2,
    y = h / 2,
    s = small ? 1 : 1.6;
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = '#162234';
  g.beginPath();
  g.moveTo(0, -9);
  g.lineTo(7, 7);
  g.lineTo(0, 4);
  g.lineTo(-7, 7);
  g.closePath();
  g.fill();
  g.fillStyle = '#ff5650';
  g.beginPath();
  g.moveTo(0, -6);
  g.lineTo(4, 4);
  g.lineTo(0, 2);
  g.lineTo(-4, 4);
  g.closePath();
  g.fill();
  g.restore();
  if (small) {
    g.fillStyle = '#172840dc';
    g.fillRect(w - 18, 1, 17, 18);
    g.fillStyle = '#fff6d6';
    g.font = '18px Safari, monospace';
    g.fillText('N', w - 14, 15);
  }
}
function updateHUD() {
  if (photoMode) return;
  const level = getLevel(),
    base = (level - 1) ** 2 * 45,
    next = level ** 2 * 45,
    q = QUESTS[questIndex];
  write('levelStat', 'Lv. ' + level);
  write(
    'xpText',
    innerWidth < 710 && level > 11 ? next - xp + ' left' : xp - base + ' / ' + (next - base) + ' XP',
  );
  $('xpBar').style.width = (100 * (xp - base)) / (next - base) + '%';
  const short = (n) =>
    innerWidth < 710 && n >= 1000
      ? n < 1e6
        ? Math.floor(n / 1000) + 'k'
        : Math.floor(n / 1e6) + 'm'
      : format(n);
  write('foundStat', short(collected.size));
  write('distanceStat', short(totalDistance));
  write('coordStat', coords(world));
  write('questName', q ? q.title : 'All quests');
  write('questProgress', q ? progress(q) + ' / ' + q.target : '✓');
  write('questText', q ? q.text : 'Try the daily trio in your journal.');
  $('questBar').style.width = (q ? (100 * progress(q)) / q.target : 100) + '%';
  $('autoBtn').setAttribute('aria-pressed', String(autoGlide || guiding));
  write('scaleBtn', zooms[prefs.zoom] + '×');
  $('minus').disabled = prefs.zoom === 0;
  $('plus').disabled = prefs.zoom === zooms.length - 1;
  $('guide').hidden = hasPlayed || !!goal || $('toast').classList.contains('show');
  $('track').hidden = !goal;
  if (goal) {
    const dx = goal.x - world.x,
      dy = goal.y - world.y,
      distance = Math.hypot(dx, dy);
    const steps = Math.ceil(distance / 28);
    const arrow = $('headingArrow');
    arrow.hidden = distance < 1;
    arrow.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)';
    write('trackName', goal.name[0].toUpperCase() + goal.name.slice(1));
    write('trackRange', distance < 1 ? 'Here' : steps + (steps === 1 ? ' step' : ' steps'));
    write('follow', guiding ? 'Stop' : 'Glide');
    $('follow').disabled = distance < 1 && !guiding;
  }
  const rk = [
    Math.round(world.x / 8),
    Math.round(world.y / 8),
    lastBiomeId,
    collected.size,
    openedObjects.size,
    pins.length,
    goal?.key,
    classicMode,
  ].join('/');
  if (rk !== lastRadar && $('miniMap').offsetWidth) {
    mapPaint($('radar'), 0.087, true);
    lastRadar = rk;
  }
}
function render() {
  const w = innerWidth,
    h = innerHeight;
  ratio =
    (w / h < 0.72 ? clamp(w / 639, 0.48, 1.06) : clamp(Math.min(w / 1370, h / 800), 0.6, 1.62)) *
    zooms[prefs.zoom];
  applyBiome(pickBiome(world.y));
  updateDayNight();
  const vw = Math.round(w / (3 * ratio)),
    vh = Math.round(h / (3 * ratio));
  const k = [Math.round(world.x / 3), Math.round(world.y / 3), vw, vh, lastBiomeId].join('|');
  if (k !== sceneKey) {
    if (ground.width !== vw || ground.height !== vh) {
      ground.width = vw;
      ground.height = vh;
    }
    if (prefs.sky) paintSky(groundCtx, vw, vh, pickBiome(world.y));
    else Landscape.paint(groundCtx, world.x / 3, world.y / 3, lastBiomeId);
    sceneKey = k;
  }
  const visible = new Set();
  inView(world, (w / 2 + 90) / ratio, (h / 2 + 100) / ratio, (cx, cy, kind, pos) => {
    const list = kind === 'animal' ? tiles : objects;
    const key = (list === tiles ? '' : 'obj:') + cx + ',' + cy;
    visible.add(key);
    if (!list.has(key)) list.set(key, makeEntry(cx, cy, kind, pos));
    updateEntry(list.get(key), w, h);
  });
  for (const list of [tiles, objects])
    for (const [id, t] of list)
      if (!visible.has(id)) {
        t.root.remove();
        list.delete(id);
      }
  updateTrail(w, h);
  updateQuest();
  updateHUD();
  dirty = false;
}
