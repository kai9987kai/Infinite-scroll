/* Landscape tiles use a continuous world-space pixel grid. A tile has an
   overscan margin when placing scenery, so silhouettes join across seams. */
const Landscape = (() => {
  const W = 240,
    H = 192,
    cache = new Map();
  function hash(x, y, s = 0) {
    let h = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801) ^ Math.imul(s, 2299484213);
    h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
    h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
    return (h ^ (h >>> 16)) >>> 0;
  }
  const palettes = {
    // grass, tufts, leaf shadows to highlights, road, pools
    meadow:
      '99d95e 91d55d a5df64 80c954 6ebc4e c7ed74 4da756 27605a 217558 299351 4eb44a 75ce49 9fe147 cbf573 e3aa62 f2c373 ffda8c a6e983 238b9a 32bdc1 4cd5cd a0f6da',
    candy:
      'f2a3d1 e994ca f8afda d989c6 c379ae ffdece ad60aa 703e86 874ab1 b35adc de7dde ff9dce ffb7ed ffdec7 e79785 ffba92 ffdda8 ffd9e9 685cce 9c7ae2 ba8bff f7decf',
    ocean:
      '64ddba 61d8b8 89e6c2 50caa7 34b19e adf6b4 258e96 214679 236191 278cb0 37acc2 61dae0 85f7d1 c0ffec e3ac76 ffd591 fff0ba c3ecfa 1668a8 1f98cf 3cbdd9 a2faff',
    space:
      '6462ab 645da5 7069ba 554d95 49488d 9389dd 54498e 232556 373477 5043a5 7956bd 986de8 c093ff f3c7ff a179bd b690d0 dfb5e9 c8b9ff 282570 473cb3 8c62e3 e0bafa',
    snow: 'e3f4fd dbf0ff edfdff c2dfef a4ccdf ffffff 79abc7 295370 346e89 448fa5 6fb6c8 aed9e1 e3f3ff ffffff c0b2ad e1cfc0 f6e1cb eefbff 3783c7 60afdf 89dafa eaffff',
    volcano:
      'c4755d b96554 cd7c5c b05e51 9d4941 eb9e64 9f4240 492941 6c3042 9b3641 c14e3e ec6d36 ff982d fdd856 8b554f a86756 e49266 ffac50 e02e21 fc641b ff9c16 ffee58',
    jungle:
      '57c077 4ab676 62cf7b 3fa970 288a66 96f778 217458 174254 185c53 0c8051 20a857 61d442 abee42 dcff79 dc9d50 e9b15f ffd681 71d583 106889 119499 18b8a8 72eaba',
  };
  for (const key in palettes) palettes[key] = palettes[key].split(' ').map((h) => '#' + h);
  function tile(tx, ty, id) {
    const key = id + '|' + tx + '|' + ty;
    if (cache.has(key)) {
      const v = cache.get(key);
      cache.delete(key);
      cache.set(key, v);
      return v;
    }
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext('2d', { alpha: false }),
      P = palettes[id];
    const ox = tx * W,
      oy = ty * H;
    g.translate(-ox, -oy);
    let seed = 1;
    function r(n) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return Math.floor((seed / 4294967296) * n);
    }
    function b(x, y, w, h, c) {
      g.fillStyle = typeof c === 'number' ? P[c] : c;
      g.fillRect(Math.floor(x), Math.floor(y), w, h);
    }
    function oval(x, y, rx, ry, c) {
      for (let i = -ry; i <= ry; i++) {
        const a = Math.round(rx * Math.sqrt(1 - (i * i) / ((ry + 0.4) * (ry + 0.4))));
        b(x - a, y + i, 2 * a + 1, 1, c);
      }
    }
    function spots(w, h, m, s, fn) {
      for (let j = Math.floor((oy - m) / h); j <= Math.floor((oy + H + m) / h); j++)
        for (let i = Math.floor((ox - m) / w); i <= Math.floor((ox + W + m) / w); i++) {
          seed = hash(i, j, s);
          const x = i * w + r(w),
            y = j * h + r(h);
          if (x < ox - m || y < oy - m || x >= ox + W + m || y >= oy + H + m) continue;
          fn(x, y, i, j);
        }
    }
    b(ox, oy, W, H, 0);
    spots(20, 13, 30, 48, (x, y) => {
      const c = r(5) === 0 ? 2 : 1;
      for (let i = 0; i < 5; i++) oval(x + r(18) - 9, y + r(9) - 4, r(10) + 3, r(5) + 1, c);
    });
    function grass(x, y) {
      const c = r(4) ? 3 : 4;
      b(x, y, 5, 1, c);
      b(x + 2, y - 2, 1, 2, c);
      b(x + 3, y - 3, 1, 1, c);
      b(x - 1, y - 1, 2, 1, c);
      b(x + 5, y - 2, 1, 2, c);
      if (r(3)) b(x + 1, y, 2, 1, 5);
      if (r(3)) b(x - 4, y + 1, 2, 1, 5);
    }
    spots(7, 6, 8, 11, (x, y) => {
      if (!r(5)) grass(x, y);
      else b(x, y, 1 + r(3), 1, r(3) ? (r(2) ? 3 : 2) : 5);
    });
    function daisy(x, y, c) {
      b(x - 2, y, 5, 1, 4);
      b(x - 3, y - 1, 2, 1, 6);
      b(x + 2, y - 2, 2, 2, 6);
      b(x, y - 4, 1, 5, 6);
      b(x - 2, y - 4, 5, 2, c);
      b(x - 1, y - 6, 2, 6, c);
      b(x - 1, y - 4, 2, 2, '#ffb22b');
      b(x, y - 4, 1, 1, '#ffe960');
    }
    function mushroom(x, y) {
      oval(x, y, 5, 1, 4);
      b(x - 2, y - 5, 4, 6, '#955749');
      b(x - 1, y - 4, 2, 4, '#ffedbe');
      oval(x, y - 5, 4, 2, '#aa3942');
      oval(x, y - 6, 3, 2, '#fb5634');
      b(x - 2, y - 7, 2, 2, '#fffbd4');
      b(x + 2, y - 6, 1, 1, '#fffbd4');
    }
    function rock(x, y, w = 7) {
      oval(x + 1, y, w + 1, 2, 4);
      oval(x, y - 1, w, 3, '#547b69');
      oval(x - 1, y - 3, w - 1, 3, '#91ada0');
      b(x - w + 2, y - 5, w, 3, '#bcc7aa');
      b(x - w + 4, y - 6, w - 2, 1, '#e6dfba');
      b(x + 1, y - 3, 2, 2, '#739688');
    }
    spots(37, 28, 24, 555, (x, y) => {
      const k = r(12);
      if (k < 4) {
        const c = ['#fffde5', '#ffd951', '#fff7df', '#ff8c8b'][k];
        for (let i = 0, n = 2 + r(5); i < n; i++) daisy(x + r(22) - 11, y + r(12) - 6, c);
      } else if (k === 4) {
        rock(x, y, 4 + r(4));
        rock(x + 7, y + 2, 3);
      } else if (k === 5) {
        mushroom(x, y);
        if (r(2)) mushroom(x - 9, y + 4);
      } else for (let i = 0; i < 4; i++) grass(x + r(15) - 7, y + r(8) - 4);
    });
    // A continuous winding path, lighter dry centre and uneven gravel shoulders.
    for (let y = oy; y < oy + H; y++) {
      const center = -35 + Math.sin(y / 48 + 0.8) * 37 + Math.sin(y / 113) * 28;
      const width = 17 + Math.sin(y / 23) * 2;
      for (
        let i = Math.floor((ox - center - 35) / 472);
        i <= Math.ceil((ox + W - center + 35) / 472);
        i++
      ) {
        const cx = center + i * 472;
        if (cx < ox - 34 || cx > ox + W + 34) continue;
        seed = hash(i, Math.floor(y / 3), 436);
        const x1 = Math.round(cx - width) + r(5) - 2,
          x2 = Math.round(cx + width) + r(5) - 2;
        b(x1 - 2, y, x2 - x1 + 4, 1, 17);
        b(x1, y, x2 - x1, 1, 14);
        b(x1 + 2, y, x2 - x1 - 4, 1, 15);
        seed = hash(i, y, 940);
        if (!r(3)) b(x1 + 2 + r(x2 - x1 - 6), y, 1 + r(4), 1, r(3) ? 16 : 14);
        if (!r(3)) b(r(2) ? x1 - r(5) : x2 + r(5), y, 1 + r(3), 1, r(2) ? 15 : 14);
        if (!r(4)) b(r(2) ? x1 : x2 - 1, y, 2, 1, 15);
      }
    }
    function pond(x, y, k, j) {
      seed = hash(k, j, 660);
      const rows = [],
        length = 63 + r(23),
        wide = 39 + r(17);
      const edge = hash(k, j, 13);
      for (let a = -length; a <= length; a++) {
        let rx = Math.round(
          Math.sqrt(Math.max(0, 1 - (a * a) / (length + 0.2) ** 2)) *
            (wide + 6 * Math.cos(a / 12) + 3 * Math.sin(a / 7)),
        );
        const cx = x + Math.round(Math.sin(a / 27) * -16 + Math.cos(a / 11) * 6);
        const x1 = cx - rx + r(3),
          x2 = cx + rx - r(3);
        rows.push([x1, x2, y + a]);
      }
      for (const [n, c, dy] of [
        [6, 4, 0],
        [4, 6, 0],
        [3, '#ba9256', 0],
        [3, '#f4d285', 2],
        [1, 20, 2],
        [0, 21, 3],
        [-2, 20, 4],
        [-6, 19, 5],
        [-11, 18, 6],
        [-12, 19, 7],
      ]) {
        for (const [l, t, v] of rows) if (t - l + 2 * n > 0) b(l - n, v + dy, t - l + 2 * n, 1, c);
      }
      for (let i = 0; i < rows.length; i++) {
        const [l, t, v] = rows[i];
        if (t - l > 18 && !r(2)) {
          const u = l + 5 + r(t - l - 16),
            ww = 3 + r(9);
          b(u, v + 4, ww, 1, r(3) ? 20 : 21);
          if (r(4) === 0) b(u + 1, v + 5, ww - 3, 1, 18);
        }
        if (!r(6)) b(r(2) ? t - 3 : l, v + 5, r(7) + 1, 1, 21);
        if (i > 7 && i < rows.length - 6 && !r(13)) {
          const xx = r(2) ? l - 3 : t + 3;
          if (r(3) === 0) rock(xx, v + 2, 6);
          else
            for (let a = -3; a < 4; a += 2) {
              const h = 6 + r(10);
              b(xx + a, v + 2 - h, 1, h, 6);
              b(xx + a + 1, v + 2 - h, 1, h - 3, 5);
              if (!(a % 3)) b(xx + a, v - h - 2, 2, 6, '#a36234');
            }
        }
      }
      for (let i = 0; i < 9; i++) {
        const [l, t, v] = rows[12 + r(rows.length - 24)],
          u = l + 9 + r(Math.max(1, t - l - 20));
        oval(u, v + 1, 6, 3, 18);
        oval(u, v, 6, 3, 6);
        oval(u - 1, v - 1, 5, 2, 11);
        b(u + 1, v, 5, 1, 19);
        b(u - 4, v - 2, 3, 1, 13);
        if (!r(3)) {
          oval(u, v - 3, 3, 1, '#fb7fac');
          b(u - 1, v - 6, 2, 4, '#ffe0e6');
          b(u, v - 4, 1, 1, '#ffaf4f');
        }
      }
    }
    for (let j = Math.floor((oy - 130) / 360); j <= Math.ceil((oy + H + 130) / 360); j++)
      for (let k = Math.floor((ox - 260) / 472); k <= Math.ceil((ox + W) / 472); k++) {
        const x = 141 + k * 472,
          y = 18 + j * 360;
        if (x >= ox - 96 && x <= ox + W + 96 && y >= oy - 105 && y <= oy + H + 105) pond(x, y, k, j);
      }
    function fence(x, y, n) {
      const d = '#72412f',
        m = '#b86b35',
        l = '#f6ad50',
        h = '#ffe299';
      for (let i = 0; i < n; i++) {
        const z = x + i * 15;
        if (i < n - 1) {
          b(z, y, 16, 2, 4);
          for (const a of [y - 11, y - 6]) {
            b(z, a, 17, 4, d);
            b(z, a, 17, 2, m);
            b(z, a, 17, 1, l);
            b(z + 7, a + 1, 5, 1, l);
          }
        }
        b(z - 3, y - 14, 7, 16, d);
        b(z - 2, y - 15, 5, 15, m);
        b(z - 2, y - 14, 3, 12, l);
        b(z - 2, y - 15, 5, 2, h);
        b(z - 1, y - 10, 1, 1, d);
        b(z, y - 5, 1, 1, d);
        grass(z - 3, y + 1);
      }
    }
    function tuft(x, y, w, h, c) {
      oval(x, y, w, h, c);
      for (let j = 0; j < 15; j++) {
        const a = (j / 15) * Math.PI * 2;
        oval(
          x + Math.round(w * 0.87 * Math.cos(a)),
          y + Math.round(h * 0.82 * Math.sin(a)),
          2 + r(3),
          2 + r(3),
          c,
        );
      }
    }
    function bush(x, y, s = 1, berries = false) {
      const w = 7 + 3 * s,
        h = 4 + s * 2;
      oval(x, y, w + 4, 4, 4);
      tuft(x, y - h, w, h, 8);
      tuft(x, y - h - 2, w - 1, h - 1, 9);
      tuft(x - 1, y - h - 4, w - 2, h - 2, 10);
      oval(x - 2, y - h * 2 - 2, w - 4, 3, 11);
      for (let i = 0; i < 12; i++) {
        const u = x + r(w * 2 - 3) - w + 1,
          v = y - r(h + 3) - h;
        b(u, v, 2, 2, r(2) ? 11 : 12);
        b(u + 2, v - 1, 2, 2, 11);
      }
      if (berries)
        for (let i = 0; i < 7; i++) {
          const u = x - w + 2 + r(w * 2 - 4),
            v = y - r(h + 1) - 3;
          b(u, v, 3, 3, '#893f52');
          b(u, v - 1, 3, 3, '#ff6253');
          b(u, v - 1, 2, 1, '#ffca76');
        }
    }
    function tree(x, y, scale, kind) {
      const dark = '#583f38',
        mid = '#935134',
        light = '#c67a3c';
      g.save();
      g.translate(x, y);
      g.scale(scale, scale);
      oval(4, 0, 27, 9, 4);
      oval(2, 0, 19, 6, 6);
      for (let i = 0; i < 18; i++) {
        const w = i > 13 ? 6 + (i - 13) * 2 : 6;
        b(-w, i - 17, w * 2 + 1, 2, dark);
        b(-w + 2, i - 17, w * 2 - 6, 2, mid);
        b(-w + 3, i - 17, 2, 2, light);
      }
      b(1, -10, 2, 9, dark);
      b(-2, -6, 1, 7, dark);
      if (kind === 1) {
        for (let i = 0; i < 4; i++) {
          const w = 25 - i * 4;
          for (let a = 0; a < w + 5; a++) {
            const v = -11 - i * 13 - a,
              span = Math.round(w - (a * (w - 2)) / (w + 4));
            b(-span, v, span * 2, 1, a < 3 ? 7 : 8);
            b(-span + 2, v, Math.max(1, (span * 1.5) | 0), 1, a < 4 ? 8 : 9);
            if (a > 4) b(-span + 2, v, span, 1, a < 10 ? 9 : 10);
            if (a > 5 && r(2)) b(-span + r(span), v, 2 + r(4), 2, 11);
          }
        }
      } else {
        tuft(0, -34, 29, 22, 7);
        tuft(0, -36, 28, 22, 8);
        const crowns = [
          [-16, -28, 12],
          [3, -23, 13],
          [17, -32, 12],
          [-4, -37, 14],
          [-15, -43, 13],
          [11, -45, 14],
          [0, -53, 13],
        ];
        for (const [u, v, w] of crowns) {
          const lighter = v <= -41 ? 1 : 0;
          tuft(u, v, w, w - 3, 8 + lighter);
          tuft(u - 1, v - 3, w - 1, w - 4, 9 + lighter);
          tuft(u - 2, v - 6, w - 3, w - 7, 10 + lighter);
          for (let j = 0; j < 24; j++) {
            const a = u + r(19) - 11,
              f = v + r(12) - 11;
            const c = f - v <= -7 ? 11 + lighter : 9 + lighter + r(2);
            b(a, f, 2 + r(3), 2, c);
            b(a + 2, f - 1, 2, 2, c);
            if (!r(6)) b(a, f, 2, 1, c + 1);
          }
        }
        for (let i = 0; i < 20; i++) {
          const a = r(46) - 23,
            v = -30 - r(17);
          b(a, v, 3, 2, 9);
          b(a + 2, v - 1, 2, 2, 10);
        }
      }
      grass(-12, 2);
      grass(7, 3);
      g.restore();
    }
    const scenery = [];
    function add(x, y, kind, size = 1, extra = false) {
      if (x < ox - 88 || y < oy - 14 || x > ox + W + 88 || y > oy + H + 100) return;
      scenery.push({ x, y, kind, size, extra });
    }
    spots(76, 59, 100, 717, (x, y) => {
      if (Math.abs(x) < 248 && Math.abs(y) < 158) return;
      if (
        Math.abs(x - 141 - Math.round((x - 141) / 472) * 472) < 60 &&
        Math.abs(y - 18 - Math.round((y - 18) / 360) * 360) < 80
      )
        return;
      const k = r(10);
      if (k < 4) {
        add(x, y, 'tree', 0.8 + r(5) / 10, r(3) === 1 ? 1 : 0);
        add(x - 19, y, 'bush', 2, !!r(2));
      } else if (k < 8) add(x, y, 'bush', 1 + r(3), !r(3));
      else if (k === 9) add(x, y, 'fence', 4);
    });
    // The first clearing is art-directed so the player has a clear path out.
    for (const [x, y, s, k] of [
      [-238, -28, 1.22],
      [-208, -59, 1],
      [-178, -69, 1.25, 1],
      [-143, -82, 1.15],
      [-114, -97, 0.92],
      [-51, -99, 0.82, 1],
      [35, -81, 1.04],
      [61, -98, 1.17],
      [126, -92, 1.05, 1],
      [159, -69, 1.18],
      [197, -86, 1.25],
      [230, -44, 1.1, 1],
      [-234, 56, 1.18],
      [-204, 88, 0.9, 1],
      [-183, 105, 1.14],
      [-217, 127, 1.2],
      [-126, 151, 1.06],
      [-98, 145, 0.88, 1],
      [206, 65, 1.1],
      [237, 48, 1.1, 1],
      [188, 121, 1.15],
      [153, 140, 0.92],
      [95, 137, 0.84, 1],
      [65, 157, 1.1],
      [-16, 171, 0.96],
    ])
      add(x, y, 'tree', s, k || 0);
    for (const [x, y, s, v] of [
      [-201, -21, 2, 1],
      [-149, -62, 2],
      [-131, -62, 1],
      [-114, -85, 1, 1],
      [-60, -91, 2],
      [-35, -85, 1],
      [28, -76, 2, 1],
      [48, -71, 1],
      [112, -94, 1],
      [126, -84, 2],
      [205, -48, 1],
      [219, -35, 2, 1],
      [-208, 36, 2],
      [-193, 48, 1, 1],
      [-182, 107, 3],
      [-115, 128, 2, 1],
      [22, 100, 2],
      [38, 106, 1, 1],
      [-69, 83, 1],
      [188, 28, 2, 1],
      [207, 62, 2],
      [120, 100, 2],
      [136, 104, 1, 1],
      [68, -9, 1, 1],
    ])
      add(x, y, 'bush', s, v);
    add(-190, -56, 'fence', 5);
    add(-142, 31, 'fence', 4);
    add(57, -72, 'fence', 5);
    add(33, 84, 'fence', 4);
    scenery.sort((a, b) => a.y - b.y || a.x - b.x);
    for (const { x, y, kind, size, extra } of scenery) {
      seed = hash(x, y, 7);
      if (kind === 'tree') tree(x, y, size, extra);
      else if (kind === 'fence') fence(x, y, size);
      else bush(x, y, size, extra);
    }
    cache.set(key, canvas);
    if (cache.size > 64) cache.delete(cache.keys().next().value);
    return canvas;
  }
  function paint(g, cx, cy, id, scale = 1) {
    g.imageSmoothingEnabled = false;
    let w = g.canvas.width / scale,
      h = g.canvas.height / scale;
    let x0 = Math.round(cx - w / 2),
      y0 = Math.round(cy - h / 2);
    for (let y = Math.floor(y0 / H); y * H < y0 + h; y++)
      for (let x = Math.floor(x0 / W); x * W < x0 + w; x++) {
        let l = Math.round((x * W - x0) * scale),
          t = Math.round((y * H - y0) * scale);
        g.drawImage(
          tile(x, y, id),
          l,
          t,
          Math.round((x * W + W - x0) * scale) - l,
          Math.round((y * H + H - y0) * scale) - t,
        );
      }
  }
  return { paint, hash };
})();
