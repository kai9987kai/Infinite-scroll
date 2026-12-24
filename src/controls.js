let blockClickUntil = 0,
  frameTime = 0,
  legTime = 0,
  touchZoom = 0,
  dragged = false,
  anchor;
const pointers = new Map();
function setZoom(index) {
  prefs.zoom = clamp(index, 0, zooms.length - 1);
  dirty = true;
  safeSave();
}
function togglePhoto() {
  photoMode = !photoMode;
  keys.clear();
  document.body.classList.toggle('photo', photoMode);
  $('stage').inert = photoMode;
  $('photoTools').hidden = !photoMode;
  $('toast').classList.remove('show');
  if (photoMode) $('shutter').focus({ preventScroll: true });
  else $('photoBtn').focus({ preventScroll: true });
  dirty = true;
}
// Recompose the frame at output size so no HUD, buttons or tracking marks
// can leak into a downloaded photograph. No network or capture permission.
function photograph() {
  render();
  const c = document.createElement('canvas'),
    g = c.getContext('2d', { alpha: false });
  const scale = Math.min(2, 4096 / Math.max(innerWidth, innerHeight));
  c.width = Math.round(innerWidth * scale);
  c.height = Math.round(innerHeight * scale);
  g.scale(c.width / innerWidth, c.height / innerHeight);
  g.imageSmoothingEnabled = false;
  g.drawImage(ground, 0, 0, innerWidth, innerHeight);
  g.fillStyle = 'rgba(17,20,65,' + clockDark + ')';
  g.fillRect(0, 0, innerWidth, innerHeight);
  function shadow(x, y, w) {
    g.fillStyle = '#18253158';
    g.beginPath();
    g.ellipse(x, y, w * 0.412, w * 0.08, 0, 0, Math.PI * 2);
    g.fill();
  }
  for (const t of [...tiles.values(), ...objects.values()]) {
    const { x, y, size, animal, kind } = t;
    shadow(x + size / 2, t.legs ? y + size * 0.89 + t.len * 15 : y + size * 0.95, size);
    if (unicodeOn()) {
      g.save();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.translate(x + size / 2, y + size / 2);
      g.scale(t.flip, 1);
      g.font = Math.floor(size * 0.75) + 'px sans-serif';
      g.fillText(t.sprite.querySelector('.emoji').textContent, 0, 0);
      g.restore();
      if (t.legs) {
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.font = 'bold 18px monospace';
        t.legs.textContent
          .split('\n')
          .forEach((line, i) => g.fillText(line, x + size / 2, y + size * 0.89 + i * 15));
      }
    } else {
      const img = animal
        ? animalSprite(animal.name)
        : propSprite(kind === 'chest' && openedObjects.has(t.key) ? 'opened' : kind);
      g.save();
      g.translate(x + (t.flip < 0 ? size : 0), y);
      g.scale(t.flip, 1);
      g.drawImage(img, 0, 0, size, size);
      g.restore();
    }
  }
  c.toBlob((blob) => {
    if (blob) {
      download(blob, 'Safari-' + lastBiomeId + '-' + Date.now() + '.png');
      showToast('PNG ready');
    } else showToast('Your browser could not encode the photo.');
  }, 'image/png');
}
const actions = {
  playerBtn: () => journal('stats'),
  questBtn: () => journal('quests'),
  biomeBtn: () => atlas('biomes'),
  findBtn: () => journal(),
  stepsBtn: () => journal('stats'),
  optionsBtn: settings,
  scanBtn: scannerPulse,
  pediaBtn: () => journal(),
  mapBtn: () => atlas(),
  autoBtn: toggleAutoGlide,
  photoBtn: togglePhoto,
  packBtn: pack,
  miniMap: () => atlas(),
  minus: () => setZoom(prefs.zoom - 1),
  scaleBtn: () => setZoom(2),
  plus: () => setZoom(prefs.zoom + 1),
  helpBtn: help,
  dismiss: stopTracking,
  follow: followTarget,
  exitPhoto: togglePhoto,
  shutter: photograph,
  hidePhoto: () => {
    $('photoTools').hidden = true;
    document.activeElement.blur();
  },
};
for (const [id, action] of Object.entries(actions)) $(id).addEventListener('click', action);
function distanceBetween() {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
}
field.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || panel.open) return;
  const p = { x: e.clientX, y: e.clientY };
  pointers.set(e.pointerId, p);
  if (pointers.size === 1) {
    anchor = p;
    dragged = false;
    // Capture on the original control so a click remains a button activation.
    const owner = e.target.closest('button') || field;
    owner.setPointerCapture?.(e.pointerId);
  } else if (pointers.size === 2) {
    dragged = true;
    touchZoom = distanceBetween();
    field.setPointerCapture?.(e.pointerId);
  }
});
field.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId) || panel.open) return;
  const prev = pointers.get(e.pointerId),
    p = { x: e.clientX, y: e.clientY };
  if (!dragged && Math.hypot(anchor.x - p.x, anchor.y - p.y) < 6) return;
  if (!dragged) {
    field.setPointerCapture?.(e.pointerId);
    field.classList.add('moving');
  }
  guiding = false;
  dragged = true;
  pointers.set(e.pointerId, p);
  if (pointers.size >= 2) {
    const d = distanceBetween();
    if (d > touchZoom * 1.25 || d < touchZoom * 0.79) {
      setZoom(prefs.zoom + (d > touchZoom ? 1 : -1));
      touchZoom = d;
    }
    return;
  }
  walk((prev.x - p.x) / ratio, (prev.y - p.y) / ratio);
});
function endPointer(e) {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (dragged) blockClickUntil = performance.now() + 180;
  if (!pointers.size) {
    field.classList.remove('moving');
    if (!dragged && photoMode && e.type === 'pointerup')
      $('photoTools').hidden = !$('photoTools').hidden;
  }
}
window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', endPointer);
field.addEventListener(
  'wheel',
  (e) => {
    if (panel.open) return;
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      setZoom(prefs.zoom - Math.sign(e.deltaY));
      return;
    }
    guiding = false;
    const m = (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? innerHeight : 1) / ratio;
    if (e.shiftKey && !e.deltaX) walk(e.deltaY * m, 0);
    else walk(e.deltaX * m, e.deltaY * m);
  },
  { passive: false },
);
function halt() {
  keys.clear();
  pointers.clear();
  field.classList.remove('moving');
  frameTime = 0;
}
const directions = ['arrowright', 'arrowleft', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd', 'shift'];
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || panel.open) return;
  const key = e.key.toLowerCase();
  if (directions.includes(key)) {
    if (key !== 'shift') {
      e.preventDefault();
      guiding = false;
      dirty = true;
    }
    keys.add(key);
    return;
  }
  if (e.repeat) {
    if (key === ' ') e.preventDefault();
    return;
  }
  if (key === 'p' || (photoMode && (key === 'escape' || key === '5'))) {
    e.preventDefault();
    togglePhoto();
    return;
  }
  if (key === '+' || key === '=' || key === '-' || key === '0') {
    e.preventDefault();
    setZoom(key === '0' ? 2 : prefs.zoom + (key === '-' ? -1 : 1));
    return;
  }
  if (photoMode) {
    if (key === 'h') $('photoTools').hidden = !$('photoTools').hidden;
    if (key === ' ') {
      e.preventDefault();
      photograph();
    }
    return;
  }
  if (key === 'g' && goal) {
    followTarget();
    return;
  }
  if (key === ' ') {
    e.preventDefault();
    toggleAutoGlide();
    return;
  }
  const hotkey = {
    1: 'scanBtn',
    2: 'pediaBtn',
    3: 'mapBtn',
    4: 'autoBtn',
    5: 'photoBtn',
    6: 'packBtn',
    '?': 'helpBtn',
    m: 'mapBtn',
    j: 'pediaBtn',
  }[key];
  if (hotkey) {
    e.preventDefault();
    actions[hotkey]();
  }
  if (key === 'escape' && goal) stopTracking();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', halt);
document.addEventListener('visibilitychange', () => {
  halt();
  if (document.hidden) safeSave(true);
  else {
    refreshDay();
    dirty = true;
  }
});
window.addEventListener('resize', () => {
  dirty = true;
  lastRadar = '';
});
window.addEventListener('pagehide', () => safeSave(true));
function loop(now) {
  if (!document.hidden && !panel.open) {
    const dt = frameTime ? clamp(now - frameTime, 0, 60) / 1000 : 0;
    const glide = autoGlide && !photoMode && !pointers.size;
    if (guiding && goal && !photoMode && !pointers.size) {
      const dx = goal.x - world.x,
        dy = goal.y - world.y,
        d = Math.hypot(dx, dy);
      const step = Math.min(d, dt * 505 * prefs.speed);
      if (d > 0) walk((dx * step) / d, (dy * step) / d);
      if (d <= step + 0.001) {
        guiding = false;
        dirty = true;
        safeSave();
        showToast('Arrived · Select the highlighted ' + goal.name);
      }
    } else if (glide || keys.size) {
      const held = (a, b) => Number(keys.has(a) || keys.has(b));
      let x = held('arrowright', 'd') - held('arrowleft', 'a'),
        y = held('arrowdown', 's') - held('arrowup', 'w');
      const speed = (keys.has('shift') ? 2040 : 1080) / Math.max(1, Math.hypot(x, y));
      x *= speed;
      y *= speed;
      if (glide) {
        x += (84 + Math.sin(now / 1400) * 72) * prefs.speed;
        y += 132 * prefs.speed;
      }
      walk(x * dt, y * dt);
    }
    if (dirty) render();
    else if (unicodeOn() && prefs.motion && now - legTime > 125) {
      for (const t of tiles.values()) updateLegs(t, now);
      legTime = now;
    }
  }
  frameTime = now;
  requestAnimationFrame(loop);
}
if (matchMedia('(pointer:coarse)').matches) write('guidePick', 'Tap animals to collect');
icons();
restoreJourney();
render();
requestAnimationFrame(loop);
document.fonts.ready.then(() => {
  lastRadar = '';
  dirty = true;
});
