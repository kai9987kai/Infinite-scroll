/* Integer-grid artwork for the field kit and landmarks. Native canvas sizes
   include the one-pixel contour. Scale with nearest-neighbour sampling. */
const propSprite = (() => {
  const cache = new Map();
  const ink = '#182535',
    shade = '#392537',
    ivory = '#fff2c0',
    white = '#fffef6',
    wood = '#a65131',
    bark = '#663238',
    oak = '#db793a',
    pine = '#ffb854',
    goldD = '#ac521b',
    gold = '#ffac21',
    yolk = '#ffda39',
    lemon = '#fff491',
    redD = '#902244',
    red = '#df3537',
    coral = '#ff6744',
    pink = '#ffb37a',
    navy = '#263856',
    slate = '#516183',
    steel = '#8799ad',
    silver = '#baceda',
    ice = '#e5faf4',
    deep = '#284484',
    blue = '#3081d1',
    sky = '#66dcf6',
    mint = '#aefffe',
    greenD = '#137264',
    green = '#28ae61',
    lime = '#86d848',
    bud = '#dbf970';
  return function propSprite(id) {
    if (cache.has(id)) return cache.get(id);
    const c = document.createElement('canvas');
    const n =
      (c.width =
      c.height =
        ['chest', 'opened', 'sign', 'balloon', 'portal', 'tent'].includes(id) ? 40 : 24);
    const ctx = c.getContext('2d'),
      data = Array(n * n);
    const p = (k, x, y) => {
      if (x >= 0 && x < n && y >= 0 && y < n) data[y * n + x] = k;
    };
    function r(k, x, y, w = 1, h = 1) {
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) p(k, i, j);
    }
    function b(k, x, y, w, h, cut = 1) {
      for (let j = 0; j < h; j++) {
        const gap = Math.max(0, cut - Math.min(j, h - j - 1));
        r(k, x + gap, y + j, w - 2 * gap);
      }
    }
    function oval(k, x, y, a, d = a) {
      for (let j = Math.ceil(y - d); j <= y + d; j++) {
        const edge = a * Math.sqrt(1 - ((j - y) / d) ** 2);
        r(k, Math.ceil(x - edge), j, Math.floor(x + edge) - Math.ceil(x - edge) + 1);
      }
    }
    function line(k, x, y, X, Y) {
      const count = Math.max(Math.abs(X - x), Math.abs(Y - y), 1);
      for (let t = 0; t <= count; t++)
        p(k, x + Math.round(((X - x) * t) / count), y + Math.round(((Y - y) * t) / count));
    }
    function path(k, ...v) {
      for (let j = 2; j < v.length; j += 2) line(k, v[j - 2], v[j - 1], v[j], v[j + 1]);
    }
    function poly(k, ...v) {
      for (let y = 0; y < n; y++) {
        const edges = [];
        for (let j = 0, l = v.length - 2; j < v.length; l = j, j += 2) {
          if (v[l + 1] > y !== v[j + 1] > y)
            edges.push(v[l] + ((v[j] - v[l]) * (y - v[l + 1])) / (v[j + 1] - v[l + 1]));
        }
        edges.sort((a, b) => a - b);
        for (let j = 0; j < edges.length; j += 2)
          r(k, Math.ceil(edges[j]), y, Math.floor(edges[j + 1]) - Math.ceil(edges[j]) + 1);
      }
      path(k, ...v, v[0], v[1]);
    }
    function flash(x, y, w = 1, k = white) {
      r(k, x - w, y, w * 2 + 1);
      r(k, x, y - w, 1, w * 2 + 1);
    }
    function lens(x, y) {
      b(ink, x - 4, y - 4, 9, 9, 2);
      b(silver, x - 3, y - 3, 7, 7, 2);
      b(navy, x - 3, y - 2, 7, 6, 2);
      b(blue, x - 2, y - 2, 5, 5);
      r(deep, x - 1, y - 2, 3, 2);
      r(navy, x - 2, y - 1, 2, 2);
      r(sky, x, y + 1, 2);
      r(mint, x - 1, y + 2, 2);
      r(white, x - 1, y - 1, 2);
      p(white, x - 1, y);
    }
    function sprig(x, y) {
      poly(greenD, x, y, x - 4, y - 4, x - 2, y - 4, x + 1, y - 2, x + 4, y - 5, x + 4, y - 3, x + 2, y);
      path(lime, x - 4, y - 4, x - 2, y - 4, x, y - 2);
      line(bud, x + 2, y - 3, x + 4, y - 5);
    }
    switch (id) {
      case 'scan':
        for (const x of [6, 17]) {
          b(ink, x - 3, 4, 7, 7);
          r(slate, x - 2, 5, 5, 3);
          r(silver, x - 1, 5, 2, 2);
          b(ink, x - 4, 7, 9, 10, 2);
          b(goldD, x - 3, 8, 7, 8);
          r(gold, x - 3, 9, 5, 5);
          r(yolk, x - 2, 8, 3, 4);
          r(lemon, x - 2, 8, 2, 3);
        }
        r(ink, 9, 9, 6, 7);
        r(steel, 10, 10, 4, 2);
        r(navy, 10, 12, 4, 2);
        r(yolk, 11, 11, 2, 2);
        lens(6, 15);
        lens(17, 15);
        break;
      case 'book':
        b(ink, 4, 2, 16, 20, 2);
        b(redD, 5, 3, 14, 18);
        b(red, 5, 3, 13, 15);
        r(coral, 6, 3, 11);
        r(coral, 5, 4, 1, 12);
        r(redD, 7, 4, 1, 13);
        r(ink, 6, 17, 13);
        r(ink, 18, 18, 2, 2);
        r(pine, 6, 18, 12, 2);
        r(ivory, 6, 18, 11);
        r(ink, 14, 18, 4, 4);
        r(green, 15, 18, 2, 4);
        p(green, 15, 22);
        for (const y of [5, 13]) {
          r(bark, 4, y, 3, 3);
          r(yolk, 4, y, 3, 2);
          p(lemon, 5, y);
        }
        for (const [x, y] of [
          [9, 9],
          [11, 6],
          [14, 6],
          [16, 9],
        ])
          r(ivory, x, y, 2, 2);
        b(ivory, 11, 11, 5, 4);
        r(ivory, 13, 10);
        p(red, 13, 14);
        path(yolk, 16, 3, 18, 3, 18, 5);
        p(lemon, 17, 4);
        break;
      case 'map':
        poly(ivory, 2, 6, 8, 3, 15, 6, 21, 3, 21, 17, 15, 20, 8, 17, 2, 20);
        poly('#edb768', 8, 3, 15, 6, 15, 20, 8, 17);
        poly(lime, 3, 8, 7, 6, 10, 8, 7, 10, 7, 13, 4, 14);
        poly(green, 8, 6, 12, 8, 11, 10, 8, 10);
        poly(lime, 16, 7, 20, 5, 20, 9, 17, 11);
        poly(green, 9, 15, 12, 14, 14, 15, 14, 17, 9, 16);
        poly(lime, 15, 15, 19, 13, 20, 16, 15, 18);
        path(blue, 3, 13, 7, 11, 10, 12, 13, 10, 13, 7);
        path(sky, 3, 14, 7, 12, 10, 13, 14, 11, 14, 7);
        for (const [x, y] of [
          [4, 16],
          [6, 15],
          [8, 14],
          [10, 15],
          [12, 15],
          [13, 13],
        ])
          p(ink, x, y);
        for (const i of [0, 1]) {
          line(redD, 14 + i, 9, 18 + i, 13);
          line(redD, 18 + i, 9, 14 + i, 13);
        }
        line(red, 14, 8, 18, 12);
        line(red, 18, 8, 14, 12);
        break;
      case 'glide':
        poly(white, 1, 11, 22, 3, 16, 20, 10, 15, 7, 20, 6, 14);
        poly(blue, 6, 14, 22, 3, 16, 14, 7, 20);
        poly(sky, 7, 14, 22, 3, 9, 15, 7, 19);
        poly(silver, 2, 11, 8, 11, 22, 3, 6, 14);
        poly(ice, 10, 14, 22, 3, 16, 20);
        poly(sky, 11, 14, 16, 16, 21, 6, 16, 19);
        path(ink, 1, 11, 6, 14, 12, 10);
        path(ink, 20, 6, 10, 14, 16, 20);
        p(white, 21, 4);
        break;
      case 'camera':
        b(ink, 2, 7, 20, 13);
        b(ink, 8, 4, 8, 5);
        r(ink, 3, 5, 4, 3);
        r(red, 4, 5, 2, 2);
        r(silver, 9, 5, 6, 3);
        r(ice, 10, 5, 4);
        r(ink, 10, 6, 4, 2);
        r(sky, 11, 6, 2);
        r(silver, 3, 8, 18, 10);
        r(white, 3, 8, 6);
        r(white, 15, 8, 5);
        r(navy, 3, 11, 18, 7);
        r(slate, 3, 11, 18);
        r(steel, 3, 18, 17);
        r(ink, 4, 11, 2, 7);
        r(red, 18, 9, 2, 2);
        p(pink, 18, 9);
        lens(12, 13);
        break;
      case 'pack':
        b(ink, 8, 2, 8, 6);
        r(wood, 9, 3, 6, 2);
        r(ink, 10, 4, 4, 2);
        b(ink, 4, 5, 16, 17, 3);
        b(ink, 2, 12, 20, 9);
        b(wood, 3, 13, 18, 7);
        r(gold, 3, 14, 18, 2);
        r(ink, 4, 12, 16, 8);
        b(wood, 5, 6, 14, 15, 2);
        b(oak, 5, 6, 13, 14, 2);
        r(ink, 5, 11, 14, 2);
        b(ink, 5, 6, 14, 8, 2);
        b(gold, 5, 6, 14, 6, 2);
        r(yolk, 7, 6, 10);
        r(lemon, 7, 7, 3);
        b(ink, 7, 14, 10, 7);
        b(gold, 8, 15, 8, 5);
        r(oak, 8, 17, 8);
        r(yolk, 9, 15, 6);
        for (const x of [7, 14]) {
          r(bark, x, 6, 3, 8);
          r(wood, x, 6, 1, 5);
          r(ink, x, 10, 3, 4);
          r(silver, x, 11, 3, 2);
          p(ink, x + 1, 12);
        }
        break;
      case 'compass':
        b(ink, 9, 1, 6, 5);
        r(yolk, 10, 2, 4, 3);
        r(ink, 11, 3, 2, 2);
        oval(goldD, 11.5, 12.5, 9.6);
        oval(yolk, 11.5, 12, 9.4, 8.8);
        oval(ink, 11.5, 12.5, 8.2);
        oval(navy, 11.5, 12.5, 7.2);
        path(lemon, 4, 9, 7, 6, 9, 6);
        r(ivory, 11, 6, 2, 2);
        r(silver, 11, 17, 2, 2);
        r(silver, 5, 12, 2, 2);
        r(ivory, 17, 12, 2, 2);
        poly(white, 6, 18, 10, 10, 14, 14);
        poly(steel, 6, 18, 12, 12, 14, 14);
        poly(coral, 10, 10, 17, 7, 14, 14);
        poly(red, 12, 12, 17, 7, 14, 14);
        r(ink, 11, 11, 3, 3);
        p(yolk, 12, 12);
        break;
      case 'paw':
        for (const [x, y] of [
          [2, 8],
          [7, 3],
          [13, 3],
          [18, 8],
        ]) {
          b(goldD, x, y, 4, 5);
          b(yolk, x, y, 4, 4);
          r(lemon, x + 1, y, 2);
          p(white, x + 1, y + 1);
        }
        b(goldD, 5, 14, 14, 7, 2);
        b(goldD, 8, 10, 8, 8, 2);
        b(gold, 5, 14, 14, 6, 2);
        b(yolk, 8, 10, 8, 8, 2);
        b(yolk, 6, 13, 12, 6, 2);
        path(lemon, 7, 16, 11, 11, 13, 11);
        p(white, 10, 12);
        r(null, 10, 19, 4, 2);
        break;
      case 'trophy':
        for (const x of [2, 15]) {
          b(goldD, x, 5, 7, 8);
          b(yolk, x, 5, 7, 7);
          r(null, x + 2, 7, 3, 3);
        }
        r(goldD, 9, 13, 6, 5);
        r(yolk, 10, 13, 3, 5);
        b(ink, 6, 17, 12, 5);
        r(bark, 7, 18, 10, 3);
        r(oak, 7, 18, 10);
        r(yolk, 10, 19, 4, 2);
        b(ink, 5, 3, 14, 9);
        b(ink, 7, 9, 10, 6, 2);
        b(goldD, 6, 4, 12, 8);
        b(goldD, 8, 9, 8, 5);
        b(gold, 6, 4, 11, 8, 2);
        b(gold, 8, 7, 7, 6, 2);
        b(yolk, 6, 4, 9, 7, 2);
        r(lemon, 8, 6, 2, 4);
        r(ink, 5, 5, 14);
        r(yolk, 5, 3, 14, 2);
        r(lemon, 6, 3, 8);
        flash(8, 6);
        break;
      case 'star':
        poly(goldD, 11, 2, 12, 2, 15, 8, 22, 9, 17, 14, 18, 21, 12, 18, 5, 21, 6, 14, 1, 9, 8, 8);
        poly(yolk, 11, 2, 12, 2, 15, 8, 21, 9, 16, 13, 17, 19, 12, 16, 6, 19, 7, 13, 2, 9, 8, 8);
        poly(gold, 12, 12, 21, 9, 16, 13, 17, 19, 12, 16, 6, 19);
        path(lemon, 3, 9, 9, 9, 11, 4);
        r(lemon, 10, 6, 2, 4);
        flash(9, 9);
        break;
      case 'boots':
        for (const [x, y] of [
          [7, 3],
          [1, 8],
        ]) {
          b(ink, x, y, 9, 13);
          b(ink, x, y + 7, 15, 7, 2);
          r(wood, x + 1, y + 1, 7, 10);
          r(oak, x + 2, y + 2, 4, 8);
          r(bark, x + 1, y + 6, 7);
          r(ink, x, y + 1, 9, 3);
          r(pine, x + 1, y + 1, 7, 2);
          r(gold, x + 1, y + 1, 2);
          b(bark, x + 1, y + 8, 13, 5);
          b(oak, x + 4, y + 8, 9, 4);
          r(pine, x + 8, y + 8, 4);
          r(ink, x, y + 11, 15);
          r(steel, x + 1, y + 12, 13);
          for (const h of [4, 6, 8]) r(ivory, x + 5, y + h, 3);
          r(null, x + 5, y + 13, 3);
          p(null, x + 10, y + 13);
          p(null, x + 12, y + 13);
        }
        break;
      case 'leaf':
        poly(greenD, 10, 19, 10, 13, 13, 8, 18, 6, 22, 3, 22, 11, 20, 15, 16, 18);
        poly(lime, 11, 17, 11, 12, 14, 8, 18, 6, 22, 3, 21, 10, 18, 14);
        path(bud, 11, 13, 14, 9, 19, 6);
        poly(green, 12, 18, 18, 13, 21, 7, 21, 11, 19, 15, 16, 17);
        path(greenD, 9, 21, 14, 14, 17, 12, 19, 9);
        line(greenD, 10, 21, 14, 15);
        poly(ink, 9, 19, 4, 17, 1, 12, 1, 7, 8, 9, 11, 12, 11, 18);
        poly(green, 9, 18, 5, 16, 2, 12, 2, 8, 7, 10, 10, 13, 10, 17);
        poly(lime, 2, 8, 7, 10, 10, 13, 10, 17, 5, 13);
        path(bud, 2, 8, 7, 10, 9, 12);
        path(greenD, 4, 12, 8, 16, 10, 20);
        break;
      case 'sun':
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * i) / 4;
          const x = 11 + Math.round(9 * Math.sin(a)),
            y = 11 + Math.round(9 * Math.cos(a));
          r(gold, x, y, 2, 2);
          p(lemon, x, y);
        }
        oval(goldD, 11.5, 11.5, 6.5);
        oval(gold, 11.5, 11, 6.4, 5.7);
        oval(yolk, 11, 10, 5.5, 4.6);
        path(lemon, 7, 11, 7, 9, 9, 7, 12, 7);
        r(white, 8, 8, 2);
        break;
      case 'moon':
        oval(goldD, 11.5, 11.5, 9.2);
        oval(yolk, 11, 11, 8.8);
        oval(lemon, 11, 10, 8.1);
        oval(gold, 15, 8, 7.6);
        oval(null, 16, 7, 7.9);
        b(yolk, 5, 12, 3, 3);
        r(yolk, 9, 15, 2, 2);
        flash(17, 7, 3, lemon);
        flash(21, 12, 1, white);
        break;
      case 'ranger':
        b(shade, 4, 9, 16, 12, 3);
        b(wood, 3, 13, 18, 5, 2);
        b(oak, 5, 10, 14, 12, 3);
        b(pink, 6, 11, 12, 10, 2);
        b('#ffda96', 6, 11, 12, 8, 2);
        r(ink, 8, 14, 2, 3);
        r(ink, 14, 14, 2, 3);
        p(white, 8, 14);
        p(white, 14, 14);
        r(bark, 11, 19, 2);
        p(bark, 10, 18);
        p(bark, 13, 18);
        r(coral, 6, 17, 2);
        r(coral, 16, 17, 2);
        b(bark, 4, 2, 16, 10, 4);
        b(pine, 5, 3, 14, 8, 3);
        b(ivory, 6, 3, 10, 4, 2);
        r(oak, 16, 5, 2, 3);
        r(bark, 5, 8, 14, 2);
        b(ink, 1, 9, 22, 4);
        r(pine, 2, 10, 20, 2);
        r(ivory, 3, 10, 15);
        r(ink, 13, 6, 5, 5);
        b(lime, 13, 6, 5, 4);
        r(greenD, 14, 8, 2);
        p(bud, 16, 6);
        break;
      case 'chest':
      case 'opened': {
        const open = id === 'opened';
        const y = open ? 6 : 12;
        b(ink, 4, y, 32, 37 - y, 3);
        b(ink, 6, 30, 7, 8);
        b(ink, 27, 30, 7, 8);
        r(bark, 7, 35, 5, 2);
        r(bark, 28, 35, 5, 2);
        b(bark, 5, y + 1, 30, 35 - y, 2);
        for (const row of [y + 1, y + 5, 23, 27, 31]) {
          b(wood, 5, row, 30, 4);
          r(oak, 6, row, 26);
          r(bark, 5, row + 3, 30);
          r(bark, 14, row + 2, 3);
          p(oak, 25, row + 1);
        }
        b(oak, 6, y + 1, 27, 4, 2);
        r(pine, 8, y + 1, 22);
        r(pine, 13, y + 2, 5);
        for (const x of [7, 28]) {
          r(ink, x - 1, y + 2, 7, 34 - y);
          r(goldD, x, y + 1, 5, 34 - y);
          r(gold, x, y + 2, 4, 32 - y);
          r(yolk, x, y + 2, 2, 31 - y);
          r(lemon, x, y + 2, 3, 2);
          for (const j of [y + 6, 27, 31]) {
            r(bark, x + 1, j, 2, 2);
            r(lemon, x + 1, j, 2);
          }
        }
        if (open) {
          b(ink, 4, 5, 32, 14, 2);
          b(gold, 5, 6, 30, 12);
          b(shade, 7, 8, 26, 9);
          r(wood, 8, 9, 24, 3);
          r(bark, 8, 10, 24, 3);
          r(yolk, 7, 6, 26);
          r(lemon, 9, 6, 8);
          for (const j of [16, 19])
            for (let i = 0; i < 6; i++) {
              const x = 7 + 4 * i + (j % 2 ? 1 : 0),
                row = j + ((i * 2) % 3);
              b(goldD, x, row, 6, 4);
              b(yolk, x, row, 6, 3);
              r(lemon, x + 1, row, 3);
            }
          poly(blue, 10, 17, 12, 15, 15, 15, 17, 17, 14, 21);
          poly(sky, 10, 17, 12, 15, 15, 15, 17, 17);
          r(white, 12, 16, 2);
          b(red, 21, 17, 5, 4);
          r(pink, 22, 17, 3);
          flash(26, 13, 2, lemon);
          flash(18, 4, 2);
          flash(7, 20, 2);
        }
        b(ink, 4, 21, 32, 5);
        r(goldD, 5, 22, 30, 3);
        r(yolk, 5, 22, 29, 2);
        r(lemon, 8, 22, 8);
        r(lemon, 25, 22, 5);
        b(ink, 15, 19 + (open ? 3 : 0), 10, 11 - (open ? 3 : 0));
        b(goldD, 16, 20 + (open ? 3 : 0), 8, 9 - (open ? 3 : 0));
        b(yolk, 16, 20 + (open ? 3 : 0), 7, 8 - (open ? 3 : 0));
        r(lemon, 17, open ? 23 : 20, 5);
        b(ink, 18, open ? 24 : 22, 4, 3);
        r(ink, 19, 25, 2, 2);
        p(white, 17, open ? 24 : 21);
        break;
      }
      case 'sign':
        r(bark, 17, 5, 7, 33);
        r(oak, 17, 5, 4, 33);
        r(pine, 17, 6, 1, 31);
        r(wood, 21, 27, 1, 5);
        r(pine, 18, 4, 5);
        b(bark, 14, 35, 13, 3);
        r(wood, 16, 35, 7, 2);
        for (const [a, y] of [
          [1, 7],
          [-1, 18],
        ]) {
          const x = (v) => (a === 1 ? v : 39 - v);
          const plank = (k, Y, h) =>
            poly(
              k,
              x(5),
              Y,
              x(29),
              Y,
              x(35),
              Y + Math.floor(h / 2),
              x(29),
              Y + h,
              x(5),
              Y + h,
              x(7),
              Y + h - 3,
              x(5),
              Y + h - 4,
            );
          plank(ink, y, 11);
          plank(bark, y, 10);
          plank(oak, y, 8);
          line(pine, x(5), y, x(29), y);
          line(wood, x(9), y + 2, x(14), y + 2);
          line(bark, x(7), y + 7, x(11), y + 7);
          line(wood, x(23), y + 7, x(30), y + 7);
          line(pine, x(11), y + 5, x(16), y + 5);
          for (const j of [9, 19]) {
            r(bark, x(j), y + 4, 2, 2);
            p(ivory, x(j), y + 4);
          }
          const k = a === 1 ? ivory : shade;
          line(k, x(21), y + 4, x(30), y + 4);
          line(k, x(21), y + 5, x(30), y + 5);
          poly(k, x(27), y + 1, x(31), y + 5, x(27), y + 8);
        }
        sprig(13, 37);
        sprig(27, 36);
        break;
      case 'balloon':
        for (const x of [14, 25]) line(ink, x, 23, x < 20 ? 16 : 23, 34);
        b(bark, 15, 31, 10, 7);
        r(oak, 16, 32, 8, 4);
        r(wood, 17, 33, 1, 3);
        r(wood, 21, 33, 1, 3);
        r(wood, 19, 33, 1, 3);
        r(pine, 16, 31, 8, 2);
        r(ivory, 17, 31, 4);
        b(ink, 14, 25, 12, 4);
        r(oak, 15, 26, 10, 2);
        r(yolk, 15, 26, 9);
        oval(redD, 19.5, 13, 14.5, 11.8);
        poly(redD, 6, 15, 15, 26, 24, 26, 33, 15);
        oval(red, 19, 12, 13.7, 10.5);
        oval(coral, 18, 10, 11.7, 8.4);
        for (const a of [-1, 1]) {
          const x = (t) => (a === 1 ? t : 39 - t);
          poly(
            pine,
            x(22),
            2,
            x(28),
            4,
            x(31),
            10,
            x(31),
            16,
            x(24),
            25,
            x(22),
            25,
            x(26),
            15,
            x(26),
            10,
          );
          poly(ivory, x(22), 2, x(28), 4, x(31), 10, x(31), 15, x(26), 17, x(26), 10);
          line(pink, x(26), 5, x(28), 9);
        }
        for (let x = 6; x <= 33; x++) {
          const y = 15 + Math.round(2 * Math.sin(((x - 6) / 27) * Math.PI));
          r(bark, x, y, 1, 2);
          p(yolk, x, y);
        }
        for (const x of [8, 15, 22, 29]) {
          b(ink, x - 1, 16, 5, 5);
          b(gold, x, 17, 3, 3);
          p(lemon, x + 1, 17);
        }
        path(white, 9, 9, 13, 5, 15, 5);
        r(pink, 20, 5, 1, 6);
        r(lemon, 12, 6, 2);
        r(pink, 18, 4, 3);
        flash(9, 9);
        break;
      case 'portal': {
        const violet = '#451985',
          iris = '#7a32dd',
          amethyst = '#ba6bff',
          lilac = '#ffbdff';
        oval(ink, 19.5, 17.5, 15.5, 14.6);
        r(ink, 4, 16, 32, 21);
        oval(slate, 19.5, 17.5, 14.4, 13.5);
        r(slate, 5, 16, 30, 20);
        oval(steel, 19.5, 16, 14.3, 12.3);
        r(steel, 5, 16, 29, 18);
        oval(ink, 19.5, 18, 11.5, 10.8);
        r(ink, 8, 17, 23, 19);
        for (let x = 0; x < 9; x++) {
          const angle = (x * Math.PI) / 8;
          line(
            navy,
            Math.round(19.5 + 15 * Math.cos(angle)),
            Math.round(18 - 14 * Math.sin(angle)),
            Math.round(19.5 + 10 * Math.cos(angle)),
            Math.round(18 - 9 * Math.sin(angle)),
          );
        }
        for (const x of [4, 30]) {
          for (const y of [16, 24]) {
            b(ink, x, y, 6, 9);
            r(slate, x + 1, y + 1, 4, 7);
            r(steel, x + 1, y + 1, 2, 6);
            r(silver, x + 1, y + 1, 4);
            p(mint, x + 2, y + 4);
            p(blue, x + 3, y + 5);
          }
          b(ink, x - 1, 32, 8, 6);
          r(slate, x, 33, 6, 4);
          r(steel, x, 33, 3, 3);
          r(silver, x, 33, 6);
        }
        for (const [col, j] of [
          [lilac, 0],
          [amethyst, 1],
          [iris, 2],
          [violet, 3],
          [navy, 5],
        ]) {
          oval(col, 19.5, 19, 10.6 - j, 10 - j);
          r(col, 9 + j, 18, 22 - 2 * j, 18 - j);
        }
        for (let wing = 0; wing < 2; wing++) {
          for (let i = 0; i < 65; i++) {
            const a = i / 10 + Math.PI * wing,
              d = i / 7;
            const x = Math.round(19.5 + Math.cos(a) * d),
              y = Math.round(22 + Math.sin(a) * d * 1.15);
            r(i < 20 ? lilac : amethyst, x, y, 1, 2);
            p(i < 26 ? white : iris, x, y);
          }
        }
        poly(ink, 15, 4, 20, 1, 24, 4, 20, 11);
        poly(iris, 16, 4, 20, 2, 23, 4, 20, 9);
        poly(lilac, 16, 4, 20, 2, 20, 7);
        r(white, 18, 4, 2);
        b(navy, 10, 35, 20, 3);
        r(amethyst, 11, 35, 18);
        r(lilac, 14, 35, 9);
        flash(15, 16, 2);
        flash(26, 26, 2);
        flash(29, 12, 2, mint);
        flash(19, 23);
        p(white, 23, 13);
        p(white, 15, 29);
        p(white, 20, 32);
        break;
      }
      case 'tent':
        r(bark, 14, 3, 2, 12);
        r(pine, 14, 3, 1, 11);
        b(gold, 13, 1, 4, 3);
        poly(redD, 16, 3, 21, 3, 27, 5, 23, 7, 16, 8);
        poly(coral, 16, 3, 21, 3, 25, 5, 16, 6);
        poly(bark, 2, 34, 14, 11, 28, 12, 37, 33, 34, 36, 5, 37);
        poly(oak, 14, 12, 28, 12, 37, 32, 26, 34);
        poly(gold, 15, 12, 27, 13, 34, 29, 25, 31);
        path(pine, 18, 14, 25, 29, 27, 30);
        line(pine, 26, 14, 33, 29);
        line(wood, 22, 13, 30, 33);
        line(lemon, 23, 13, 30, 29);
        poly(ink, 2, 35, 14, 10, 27, 36, 2, 36);
        poly(yolk, 3, 35, 14, 12, 26, 35);
        poly(lemon, 5, 31, 14, 12, 19, 24, 13, 19);
        poly(wood, 6, 35, 14, 16, 24, 35);
        poly(shade, 8, 35, 14, 19, 22, 35);
        poly(bark, 14, 20, 14, 34, 21, 34);
        poly(oak, 2, 34, 11, 23, 7, 35);
        poly(pine, 17, 23, 26, 34, 22, 35);
        r(ink, 2, 33, 3, 5);
        r(oak, 2, 33, 2, 4);
        r(ink, 26, 33, 3, 5);
        r(oak, 26, 33, 2, 4);
        r(wood, 9, 35, 12);
        r(pine, 10, 35, 6);
        sprig(33, 36);
        break;
      default:
        throw Error('Unknown safari prop ' + id);
    }
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        const edge = (x && data[i - 1]) || (x < n - 1 && data[i + 1]) || data[i - n] || data[i + n];
        if (data[i] || edge) {
          ctx.fillStyle = data[i] || ink;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    cache.set(id, c);
    return c;
  };
})();
