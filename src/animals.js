// Tiny pixel paintings on a 40 × 40 grid. Paint each species once, at native
// resolution. The same sprite can then be scaled in the field, guide and photos.
const animalSprite = (() => {
  const cache = new Map();
  const ink = '#322331',
    dark = '#492b36',
    black = '#221a2c',
    white = '#fffdf0',
    cream = '#ffe8be',
    tan = '#dfab87',
    rose = '#ff9281',
    pink = '#ffbead';
  const fur = {
    amber: ['#a14231', '#e96b28', '#ff9933', '#ffca62'],
    rust: ['#863636', '#b85331', '#e6793d', '#ffa855'],
    toast: ['#874339', '#c97140', '#ec9953', '#ffcd76'],
    gold: ['#b65b23', '#ee9a22', '#ffc63b', '#ffed8a'],
    snow: ['#a39db6', '#d2ccd9', '#fffaf0', '#ffffff'],
    milk: ['#b98068', '#eabe8d', '#ffe5b6', '#fff8df'],
    blue: ['#525078', '#787fab', '#acbada', '#dde4f7'],
    coal: ['#292339', '#38405a', '#495370', '#677d95'],
    bark: ['#602f36', '#934939', '#be6d43', '#ea9656'],
    leaf: ['#177455', '#24ac68', '#63d668', '#bcf561'],
    jade: ['#146165', '#199889', '#3bc894', '#95ed92'],
    plum: ['#643892', '#9850cd', '#cd7efa', '#fbb0ff'],
    coral: ['#ac2f58', '#ec4d72', '#ff7a85', '#ffb590'],
    candy: ['#af3c86', '#f16eb7', '#ff9dd2', '#ffd5ee'],
  };
  return function animalSprite(name) {
    if (cache.has(name)) return cache.get(name);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 40;
    const g = canvas.getContext('2d');
    function box(c, x, y, w = 1, h = 1) {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    }
    function dots(c, ...pts) {
      for (let i = 0; i < pts.length; i += 2) box(c, pts[i], pts[i + 1]);
    }
    function line(c, ...pts) {
      for (let i = 2; i < pts.length; i += 2) {
        const x = pts[i - 2],
          y = pts[i - 1],
          dx = pts[i] - x,
          dy = pts[i + 1] - y,
          n = Math.max(1, Math.abs(dx), Math.abs(dy));
        for (let j = 0; j <= n; j++) box(c, x + Math.round((dx * j) / n), y + Math.round((dy * j) / n));
      }
    }
    // A one-pixel outside stroke keeps shapes readable even against similar terrain.
    function paint(c, edge, rows) {
      if (edge)
        for (const [x, y, w] of rows) {
          box(edge, x - 1, y, w + 2);
          box(edge, x, y - 1, w, 3);
        }
      for (const [x, y, w] of rows) box(c, x, y, w);
    }
    function oval(c, x, y, w, h, edge) {
      const rows = [];
      for (let i = 0; i < h; i++) {
        const d = (2 * i + 1 - h) / h,
          left = Math.round((w * (1 - Math.sqrt(1 - d * d))) / 2);
        rows.push([x + left, y + i, w - 2 * left]);
      }
      paint(c, edge, rows);
    }
    function poly(c, edge, ...pts) {
      const rows = [],
        ys = pts.filter((_, i) => i % 2);
      for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
        const xs = [];
        for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
          const x1 = pts[j],
            y1 = pts[j + 1],
            x2 = pts[i],
            y2 = pts[i + 1];
          if (y1 > y !== y2 > y) xs.push(x1 + ((x2 - x1) * (y - y1)) / (y2 - y1));
          if (y === y1) rows.push([x1, y, 1]);
          if (y1 === y2 && y === y1) rows.push([Math.min(x1, x2), y, Math.abs(x2 - x1) + 1]);
        }
        xs.sort((a, b) => a - b);
        for (let i = 1; i < xs.length; i += 2)
          rows.push([Math.round(xs[i - 1]), y, Math.round(xs[i]) - Math.round(xs[i - 1]) + 1]);
      }
      paint(c, edge, rows);
    }
    function orb(p, x, y, w, h, edge = ink) {
      oval(p[0], x, y, w, h, edge);
      oval(p[1], x, y, w, h - 2);
      oval(p[2], x + 1, y, w - 3, h - 4);
      box(p[3], x + Math.floor(w * 0.29), y + 1, Math.max(1, Math.floor(w * 0.24)));
      box(p[3], x + Math.floor(w * 0.29) - 2, y + 2, 2);
    }
    function eye(x, y, small = false) {
      const w = small ? 2 : 3,
        h = small ? 3 : 4;
      box(black, x, y, w, h);
      box(white, x, y);
      if (!small) box('#90535a', x + 1, y + 3);
    }
    function heartNose(x, y) {
      box(dark, x - 1, y, 3);
      box(black, x, y + 1);
      box('#c38072', x - 1, y);
    }
    function paws(p, x, y, w = 6, h = 4) {
      oval(p[1], x, y, w, h, ink);
      oval(p[2], x, y, w, h - 1);
      box(p[3], x + 1, y, 2);
      box(p[0], x + w - 2, y + h - 1);
    }
    function points(x, y, dir, p, inner = rose) {
      poly(p[1], ink, x, y, x + dir, y, x + dir * 8, y + 7, x + dir, y + 10);
      poly(p[2], null, x + dir, y + 1, x + dir * 7, y + 7, x + dir, y + 8);
      poly(inner, null, x + dir * 2, y + 3, x + dir * 5, y + 7, x + dir * 2, y + 8);
    }
    const { amber, rust, toast, gold, snow, milk, blue, coal, bark, leaf, jade, plum, coral, candy } =
      fur;
    const fox = name === 'Fox',
      cat = name === 'Cat',
      dog = name === 'Dog',
      leopard = name === 'Leopard';
    if (fox || cat || dog || leopard) {
      const p = fox ? amber : cat ? toast : dog ? rust : gold;
      if (fox) {
        poly(p[0], ink, 2, 18, 8, 19, 13, 23, 17, 31, 14, 35, 8, 34, 4, 31, 2, 25);
        poly(p[1], null, 2, 18, 8, 19, 13, 23, 14, 33, 8, 32, 4, 28);
        poly(p[2], null, 3, 19, 9, 20, 12, 23, 13, 31, 8, 28);
        poly(white, null, 2, 18, 8, 19, 11, 22, 7, 22, 8, 24, 5, 23, 4, 26, 2, 24);
        line(cream, 2, 20, 3, 24, 4, 23);
      } else if (dog) {
        oval(p[1], 4, 23, 11, 11, ink);
        oval(p[2], 5, 23, 9, 8);
        poly(cream, null, 5, 25, 9, 23, 11, 24, 10, 27, 7, 29, 4, 28);
        line(p[0], 9, 26, 11, 26, 12, 28, 10, 30, 9, 29);
      } else {
        poly(
          p[1],
          ink,
          4,
          18,
          7,
          18,
          8,
          20,
          7,
          22,
          7,
          27,
          10,
          30,
          16,
          31,
          15,
          35,
          8,
          34,
          4,
          30,
          3,
          27,
          3,
          20,
        );
        line(p[3], 4, 20, 4, 27, 6, 30);
        box(leopard ? dark : p[0], 4, 18, 3, 2);
        box(p[0], 3, 22, 5, 2);
        box(p[0], 3, 27, 5, 2);
      }
      orb(p, 11, 22, 19, 15);
      oval(cream, 19, 24, 10, 12);
      oval(white, 20, 25, 8, 9);
      oval(p[1], 10, 29, 8, 7);
      box(p[2], 12, 29, 4, 2);
      paws(p, 12, 34, 6);
      paws(fox ? coal : milk, 24, 33, 6, 5);
      paws(fox ? coal : milk, 18, 33, 5, 5);
      line(p[0], 18, 30, 18, 33);
      line(tan, 23, 31, 23, 34);
      if (leopard) {
        for (const x of [11, 27]) {
          oval(p[1], x, 7, 8, 9, ink);
          oval(dark, x + 2, 9, 5, 5);
        }
        dots(dark, 13, 30, 13, 31, 14, 30, 16, 32, 15, 33);
      } else if (!dog) {
        points(12, fox ? 4 : 6, 1, p);
        points(32, fox ? 4 : 6, -1, p);
        if (fox) {
          box(dark, 12, 4, 2, 3);
          box(dark, 30, 5, 3, 2);
          box(dark, 31, 4, 2);
        }
      }
      orb(p, 11, 10, 23, 17);
      if (!leopard && !dog) {
        poly(p[2], null, 13, 12, 18, 10, 15, 15, 12, 15);
        poly(p[2], null, 26, 11, 31, 12, 31, 15);
      }
      if (dog) {
        poly(cream, null, 22, 10, 25, 10, 25, 15, 27, 20, 21, 21, 23, 16);
        oval(p[0], 9, 11, 7, 13, ink);
        oval(p[1], 10, 11, 5, 10);
        box(p[2], 11, 13, 2, 4);
        poly(p[0], ink, 32, 12, 35, 13, 37, 18, 36, 22, 34, 22, 33, 17);
        oval(p[1], 34, 14, 2, 5);
      }
      if (fox) {
        poly(cream, ink, 10, 19, 16, 20, 23, 22, 28, 21, 35, 19, 33, 23, 27, 26, 20, 26, 13, 23);
        poly(white, null, 10, 19, 17, 20, 23, 22, 29, 21, 35, 19, 32, 22, 26, 25, 20, 25, 14, 22);
        line(white, 18, 15, 20, 15);
        box(white, 29, 15, 2);
      } else if (cat) {
        box(p[0], 19, 11, 2, 3);
        box(p[0], 23, 10, 2, 5);
        box(p[0], 27, 11, 2, 3);
        box(p[0], 11, 17, 4);
        box(p[0], 12, 20, 3);
        box(p[0], 32, 17, 2);
        box(p[0], 32, 20, 2);
      } else if (leopard) {
        for (const [x, y] of [
          [15, 14],
          [22, 12],
          [27, 13],
          [12, 17],
          [14, 20],
          [31, 15],
          [31, 21],
        ]) {
          box(dark, x, y, 2, 2);
          box(p[0], x, y);
        }
      }
      oval(white, 20, 20, 10, 6);
      eye(18, 17);
      eye(28, 17);
      box(rose, 16, 21, 3);
      box(rose, 31, 21, 2);
      heartNose(25, 20);
      line(dark, 22, 23, 23, 24, 25, 23, 26, 24, 27, 23);
      if (dog) box(rose, 24, 24, 2, 2);
      if (cat || leopard) {
        line(dark, 9, 21, 15, 22);
        line(dark, 10, 25, 15, 24);
        line(dark, 32, 22, 36, 21);
        line(dark, 32, 24, 36, 25);
      }
    } else if (name === 'Penguin') {
      paws(gold, 10, 34, 9, 4);
      paws(gold, 22, 34, 9, 4);
      poly(coal[1], ink, 10, 19, 6, 22, 3, 27, 4, 29, 9, 27, 13, 23);
      poly(coal[0], ink, 29, 19, 34, 21, 36, 24, 35, 27, 29, 25);
      orb(coal, 8, 13, 24, 23);
      oval(snow[1], 12, 18, 19, 17);
      oval(white, 13, 19, 17, 14);
      orb(coal, 9, 5, 22, 20);
      line(ink, 19, 6, 17, 3, 20, 4, 21, 5, 23, 3);
      box(coal[2], 20, 5, 3);
      oval(white, 13, 11, 10, 13);
      oval(white, 22, 11, 9, 13);
      oval(white, 14, 18, 16, 9);
      eye(16, 14);
      eye(26, 14);
      box(rose, 14, 18, 3);
      box(rose, 28, 18, 3);
      poly('#e87f25', dark, 20, 18, 24, 18, 25, 19, 22, 21, 20, 20);
      box(gold[2], 20, 18, 5);
      // A little scarf
      poly('#b62e3e', ink, 10, 22, 17, 24, 26, 24, 31, 22, 31, 25, 24, 27, 14, 26, 10, 25);
      line('#ff7050', 11, 23, 17, 25, 26, 25, 30, 23);
      poly('#ef473b', ink, 12, 25, 16, 26, 14, 31, 10, 30);
      box(white, 11, 29, 4);
    } else if (name === 'Frog') {
      orb(leaf, 5, 26, 11, 10);
      orb(leaf, 25, 26, 11, 10);
      orb(leaf, 11, 20, 19, 17);
      oval(cream, 15, 23, 13, 13);
      oval('#fff9bb', 16, 25, 11, 9);
      for (const x of [11, 25]) {
        oval(leaf[1], x, 27, 4, 10, ink);
        box(leaf[2], x + 1, 27, 3, 7);
        paws(leaf, x - 1, 34, 7, 4);
        box(leaf[0], x + 1, 37);
        box(leaf[0], x + 3, 37);
      }
      orb(leaf, 6, 12, 29, 16);
      oval('#daf280', 9, 19, 24, 8);
      for (const x of [8, 22]) {
        orb(leaf, x, 7, 11, 13);
        oval('#fffcec', x + 2, 9, 8, 10);
        oval(black, x + 4, 11, 5, 7);
        box(white, x + 5, 12, 2, 2);
        box('#71505f', x + 6, 16, 2);
      }
      box(leaf[2], 10, 19, 21);
      box(rose, 10, 20, 4, 2);
      box(rose, 29, 20, 4, 2);
      dots(leaf[0], 20, 19, 23, 19, 7, 19, 33, 18);
      line(dark, 15, 21, 17, 23, 26, 23, 28, 21);
      box('#fffaba', 16, 24, 12);
    } else if (name === 'Elephant') {
      const p = blue;
      poly(p[1], ink, 7, 22, 5, 28, 3, 29, 2, 26, 3, 24, 4, 26, 5, 22);
      box(coal[1], 2, 26, 2, 3);
      paws([p[0], p[0], p[1], p[1]], 12, 29, 6, 9);
      paws([p[0], p[0], p[1], p[1]], 22, 29, 6, 9);
      orb(p, 5, 16, 23, 19);
      for (const x of [7, 19]) {
        poly(p[1], ink, x, 30, x + 6, 30, x + 6, 36, x + 5, 37, x + 1, 37, x, 36);
        box(p[2], x, 29, 6, 6);
        box(p[1], x, 35, 6);
        box(white, x + 1, 36, 2, 2);
        box(snow[1], x + 4, 36, 2, 2);
      }
      oval(p[1], 26, 8, 10, 17, ink);
      oval(rose, 28, 11, 7, 11);
      orb(p, 14, 7, 20, 21);
      orb(p, 6, 9, 13, 18);
      oval('#bc7790', 8, 12, 9, 12);
      oval('#f3a5ac', 9, 12, 8, 10);
      box('#ffd1bd', 11, 13, 3);
      eye(21, 16);
      eye(30, 16, true);
      box(rose, 20, 21, 3);
      poly(white, dark, 22, 24, 23, 27, 25, 28, 24, 24);
      box(snow[1], 22, 24, 2);
      poly(p[0], ink, 26, 22, 30, 22, 31, 28, 33, 29, 34, 26, 37, 26, 37, 31, 34, 34, 29, 33, 26, 30);
      poly(p[2], null, 26, 21, 30, 21, 31, 28, 34, 30, 35, 27, 37, 27, 35, 31, 31, 32, 28, 30);
      line(p[1], 27, 24, 29, 24);
      box(p[1], 28, 27, 2);
      box(p[3], 34, 26, 4);
      box(p[0], 35, 26, 2);
      line(ink, 20, 7, 18, 4, 22, 6, 24, 4, 24, 6);
      box(p[2], 21, 6, 3, 2);
    } else if (['Giraffe', 'Horse', 'Unicorn', 'Llama'].includes(name)) {
      const giraffe = name === 'Giraffe',
        pony = name === 'Horse',
        unicorn = name === 'Unicorn',
        llama = name === 'Llama';
      const p = giraffe ? gold : pony ? rust : unicorn ? snow : milk;
      const hair = unicorn ? candy : bark;
      // Swishing tails, then hooves on the far side.
      if (pony || unicorn) {
        poly(hair[0], ink, 12, 19, 7, 19, 4, 22, 3, 29, 2, 31, 6, 32, 10, 28);
        poly(hair[1], null, 11, 19, 6, 20, 4, 23, 3, 29, 2, 30, 6, 29, 9, 24);
        line(hair[2], 4, 26, 5, 22, 8, 20, 10, 20);
        if (unicorn) {
          line(plum[2], 2, 31, 6, 31, 9, 26);
          line('#6be3f5', 3, 29, 6, 28, 8, 24);
        }
      } else if (giraffe) {
        poly(p[0], ink, 10, 22, 5, 22, 3, 26, 4, 27, 6, 24, 9, 24);
        oval(bark[0], 2, 26, 3, 4, ink);
        box(bark[1], 2, 27, 2);
      } else {
        orb(milk, 4, 16, 8, 10);
      }
      const hoof = (x, back) => {
        poly(back ? p[0] : p[1], ink, x, 28, x + 4, 28, x + 4, 34, x + 5, 35, x + 5, 36, x, 36);
        if (!back) {
          box(p[2], x, 28, 3, 6);
          box(p[3], x, 29, 1, 3);
        } else box(p[1], x + 1, 32, 2, 3);
        box(ink, x, 35, 6, 3);
        if (!back) box(unicorn ? plum[1] : dark, x, 35, 6, 2);
        if (!back) box(unicorn ? candy[3] : bark[1], x + 1, 35, 3);
        else box(unicorn ? plum[0] : '#663945', x + 1, 35, 4);
      };
      hoof(11, true);
      hoof(23, true);
      orb(p, 7, giraffe ? 21 : 18, 21, giraffe ? 11 : 14);
      hoof(8, false);
      hoof(20, false);
      box(p[2], 8, 26, 5, 5);
      box(p[2], 20, 26, 5, 5);
      if (giraffe || llama) {
        for (const y of [13, 16, 19, 22]) oval(giraffe ? bark[1] : cream, 18, y, 5, 5, ink);
        poly(p[1], ink, 21, 11, 28, 14, 27, 27, 24, 29, 17, 26);
        poly(p[2], null, 20, 14, 26, 15, 26, 26, 23, 29, 16, 26);
        box(p[2], 14, 23, 12, 6);
        box(p[2], 17, 28, 8, 3);
        line(p[3], 26, 20, 26, 26, 25, 28);
        if (giraffe) {
          for (const [x, y] of [
            [10, 23],
            [15, 26],
            [19, 23],
            [23, 26],
            [22, 18],
            [24, 15],
          ]) {
            oval(bark[1], x, y, 4, 4);
            box(bark[2], x + 1, y, 2);
          }
          box(bark[1], 9, 29, 3, 2);
          for (const x of [22, 29]) {
            box(ink, x - 1, 3, 4, 6);
            box(gold[2], x, 3, 2, 5);
            oval(bark[1], x - 1, 2, 4, 3, ink);
          }
          poly(gold[1], ink, 22, 10, 17, 10, 14, 6, 19, 6, 23, 9);
          line(rose, 16, 7, 18, 8, 20, 8);
          poly(gold[1], ink, 30, 10, 35, 6, 37, 6, 36, 10, 31, 11);
          box(rose, 34, 8, 2);
        } else {
          for (const x of [19, 29]) {
            oval(milk[2], x, 3, 4, 10, ink);
            box(rose, x + 1, 5, 2, 6);
          }
          // A woven blanket and woolly fringe.
          box(dark, 11, 18, 9, 11);
          box('#309597', 12, 18, 7, 10);
          box('#ff6555', 12, 20, 7, 2);
          box(gold[2], 12, 23, 7, 2);
          dots(white, 13, 24, 15, 23, 17, 24);
          for (const x of [12, 15, 18]) box('#e94b47', x, 28, 2, 2);
        }
        orb(p, 19, 8, 16, 12);
        if (llama) {
          for (const [x, y] of [
            [19, 9],
            [22, 7],
            [26, 7],
            [29, 9],
          ])
            oval(milk[3], x, y, 5, 4, ink);
          oval(milk[3], 20, 9, 13, 4);
          box(milk[2], 20, 12, 13, 3);
        }
        eye(23, 12, true);
        eye(31, 12, true);
        box(rose, 21, 15, 3);
        oval(giraffe ? cream : milk[1], 25, 15, 11, 6, ink);
        oval(giraffe ? '#ffe397' : milk[2], 25, 15, 10, 5);
        if (giraffe) {
          dots(bark[1], 29, 16, 33, 16);
          line(dark, 28, 18, 29, 19, 32, 19, 33, 18);
          box(bark[1], 20, 12, 2, 2);
        } else {
          heartNose(30, 16);
          line(dark, 28, 18, 29, 19, 30, 18, 31, 19, 32, 18);
        }
      } else {
        poly(p[2], null, 18, 21, 20, 15, 27, 14, 27, 27, 23, 30, 18, 27);
        // Mane with stepped curls.
        poly(hair[0], ink, 23, 7, 17, 9, 15, 14, 14, 18, 11, 20, 14, 20, 12, 23, 18, 22, 22, 18);
        poly(hair[1], null, 21, 8, 17, 10, 16, 16, 13, 19, 17, 18, 15, 21, 18, 20, 21, 15);
        line(hair[2], 20, 9, 18, 11, 17, 15, 15, 17);
        if (unicorn) {
          line(plum[1], 18, 14, 18, 17, 15, 20);
          line('#74e2f3', 19, 16, 18, 19, 16, 21);
        }
        points(18, 5, 1, p);
        points(31, 6, -1, p);
        orb(p, 18, 9, 16, 15);
        poly(p[1], null, 27, 14, 33, 14, 36, 19, 25, 19);
        oval(pony ? milk[1] : candy[3], 25, 17, 12, 8, ink);
        oval(pony ? cream : '#ffdfde', 25, 17, 11, 6);
        dots(bark[0], 30, 19, 34, 19);
        line(dark, 29, 21, 30, 22, 33, 22);
        eye(22, 14);
        box(rose, 21, 18, 3);
        eye(31, 14, true);
        poly(hair[0], ink, 19, 11, 21, 8, 25, 7, 30, 8, 33, 11, 28, 10, 24, 12, 24, 11, 20, 12);
        poly(hair[1], null, 19, 11, 22, 8, 27, 7, 31, 10, 27, 9, 24, 11, 24, 10, 20, 12);
        box(hair[2], 23, 8, 4);
        if (unicorn) {
          poly(gold[1], ink, 27, 9, 34, 2, 32, 11);
          line(gold[3], 28, 9, 33, 4);
          line(gold[0], 30, 6, 33, 7);
          box(gold[2], 29, 9, 3);
          dots(white, 9, 12, 11, 14, 9, 16, 7, 14);
          box(gold[2], 8, 13, 3, 3);
          box(white, 9, 14);
        } else {
          poly(cream, null, 27, 12, 29, 11, 30, 17, 28, 17);
        }
      }
    } else if (['Panda', 'Sloth', 'Otter'].includes(name)) {
      const panda = name === 'Panda',
        otter = name === 'Otter',
        sloth = name === 'Sloth';
      const p = panda ? snow : otter ? bark : toast,
        limb = panda ? coal : bark;
      if (otter) {
        poly(bark[0], ink, 2, 29, 9, 31, 16, 29, 16, 35, 8, 35, 4, 33);
        line(bark[2], 3, 30, 10, 32, 14, 31);
      }
      orb(p, 10, 19, 21, 18);
      oval(panda ? white : cream, 14, 24, 14, 12);
      for (const x of [8, 25]) {
        orb(limb, x, 30, 8, 8);
        oval(panda ? '#a88496' : tan, x + 2, 33, 5, 4);
      }
      if (!sloth) {
        for (const x of [9, 26]) {
          if (panda) {
            orb(coal, x, 4, 9, 9);
            oval('#816070', x + 2, 7, 5, 5);
          } else {
            orb(p, x, 9, 6, 7);
            oval('#753c39', x + 1, 10, 4, 5);
          }
        }
      }
      orb(p, 8, otter ? 8 : 7, 26, 18);
      if (sloth) {
        oval(cream, 10, 10, 22, 14);
        oval(milk[3], 11, 10, 20, 12);
        oval(toast[2], 19, 9, 5, 4);
        box(cream, 13, 11, 3);
        poly(bark[1], null, 10, 16, 15, 13, 18, 14, 18, 16, 12, 21, 10, 19);
        poly(bark[1], null, 24, 15, 26, 13, 32, 16, 32, 19, 30, 21, 25, 17);
        line(black, 13, 17, 15, 15, 17, 16);
        line(black, 25, 16, 27, 15, 29, 17);
        heartNose(21, 16);
        line(dark, 16, 19, 18, 21, 24, 21, 26, 19);
      } else {
        if (panda) {
          oval(coal[1], 12, 12, 7, 8);
          oval(coal[1], 25, 12, 7, 8);
          box(rose, 11, 19, 4);
          box(rose, 29, 19, 4);
        } else {
          oval(cream, 11, 17, 21, 8);
          oval(cream, 18, 15, 10, 5);
          box(rose, 11, 17, 4);
          box(rose, 29, 17, 4);
          for (const x of [10, 29]) {
            line(dark, x, 18, x + 5, 19);
            line(dark, x, 21, x + 5, 20);
          }
        }
        eye(15, 14);
        eye(26, 14);
        if (panda) {
          box(white, 15, 14, 2);
          box(white, 26, 14, 2);
        }
        heartNose(22, 17);
        line(ink, 19, 20, 20, 21, 22, 20, 24, 21, 25, 20);
      }
      if (otter) {
        poly('#f58685', ink, 20, 32, 16, 27, 17, 25, 20, 25, 22, 26, 24, 25, 27, 25, 28, 27, 23, 32);
        line(cream, 18, 26, 20, 30);
        line(cream, 25, 26, 23, 30);
        box(white, 21, 27, 2, 3);
      }
      for (const x of [10, 25]) {
        orb(limb, x, 24, 7, 7);
        if (sloth) {
          box(cream, x + 2, 29, 2, 2);
          box(cream, x + 5, 28, 1, 2);
        }
      }
    } else if (['Dragon', 'Dino', 'Kangaroo'].includes(name)) {
      const dragon = name === 'Dragon',
        kangaroo = name === 'Kangaroo';
      const p = dragon ? plum : kangaroo ? toast : jade;
      poly(p[0], ink, 2, 23, 8, 27, 14, 27, 19, 20, 27, 21, 27, 34, 13, 34, 6, 32, 3, 28);
      poly(p[2], null, 2, 23, 8, 27, 14, 27, 19, 20, 27, 21, 25, 31, 11, 31, 5, 29);
      line(p[3], 4, 25, 8, 28, 12, 28);
      if (dragon) {
        poly(gold[1], ink, 2, 22, 2, 18, 5, 21, 7, 19, 6, 24, 4, 25);
        box(gold[3], 3, 22, 2, 2);
        poly(plum[0], ink, 17, 22, 12, 15, 5, 13, 7, 17, 5, 23, 10, 21, 11, 24, 17, 23);
        poly(candy[1], null, 7, 16, 11, 17, 15, 22, 10, 19, 7, 21);
        line(plum[2], 6, 14, 11, 16, 15, 21);
        line(dark, 11, 17, 10, 20);
      } else if (!kangaroo) {
        for (const [x, y] of [
          [5, 24],
          [10, 24],
          [14, 20],
          [15, 14],
          [16, 9],
        ]) {
          poly('#ef7e37', ink, x, y + 3, x, y, x + 4, y + 3);
          box('#ffd665', x + 1, y + 1);
        }
      }
      paws(p, 23, 34, 10, 4);
      orb(p, 13, 19, 18, 17);
      oval(cream, 20, 22, 10, 13);
      oval('#fff2ca', 21, 23, 9, 10);
      if (kangaroo) {
        line(tan, 24, 30, 29, 30);
        box(p[3], 25, 31, 4);
      } else {
        line(tan, 24, 30, 29, 30);
        box(tan, 23, 27, 5);
      }
      orb(p, 11, 26, 11, 10);
      paws(p, 14, 34, 11, 4);
      if (!kangaroo) {
        dots(white, 20, 36, 22, 36, 24, 36, 30, 36, 32, 36, 28, 36);
      }
      poly(p[1], ink, 21, 24, 22, 27, 27, 29, 28, 26, 24, 23);
      line(p[2], 21, 24, 26, 27);
      if (kangaroo) {
        poly(p[1], ink, 20, 12, 16, 6, 16, 2, 18, 2, 23, 6, 24, 11);
        poly(p[1], ink, 26, 11, 29, 3, 32, 2, 32, 7, 29, 12);
        line(pink, 18, 4, 22, 9);
        line(pink, 31, 4, 29, 10);
      } else if (dragon) {
        for (const x of [18, 28]) {
          poly(gold[2], ink, x + 2, 10, x, 3, x + 4, 6, x + 5, 10);
          line(gold[3], x + 1, 5, x + 3, 9);
          box(gold[0], x + 2, 8, 3);
        }
      }
      orb(p, 17, kangaroo ? 10 : 8, 18, kangaroo ? 13 : 15);
      oval(kangaroo ? cream : p[1], 25, 15, 13, 9, ink);
      oval(kangaroo ? white : p[2], 25, 15, 12, 6);
      box(p[2], 24, 14, 9, 3);
      eye(21, 13);
      eye(30, 12, true);
      box(rose, 19, 17, 3);
      line(ink, 28, 19, 30, 20, 36, 20);
      if (kangaroo) {
        oval(dark, 33, 15, 5, 3);
        box(tan, 34, 15, 2);
      } else {
        dots(p[0], 32, 17, 35, 17);
        box(white, 30, 21, 2);
        box(white, 30, 22);
        box(white, 34, 21, 2);
        box(white, 35, 22);
        box(p[0], 16, 29, 2, 2);
        box(p[0], 13, 31, 2);
        dots(p[0], 19, 10, 26, 12, 27, 11, 18, 32);
      }
    } else if (name === 'Octopus') {
      // Little curling arms. The back ones sit behind the mantle.
      for (const x of [7, 15, 22, 29]) paws(coral, x, 28, 5, 9);
      poly(
        coral[1],
        ink,
        4,
        25,
        6,
        25,
        7,
        29,
        11,
        29,
        14,
        25,
        26,
        25,
        29,
        29,
        32,
        29,
        33,
        26,
        36,
        26,
        36,
        30,
        32,
        34,
        28,
        34,
        24,
        31,
        15,
        31,
        11,
        34,
        6,
        34,
        3,
        31,
        3,
        27,
      );
      box(coral[3], 4, 25, 2, 3);
      box(coral[3], 33, 26, 3);
      orb(coral, 7, 6, 26, 23);
      oval(coral[3], 10, 9, 7, 4);
      box(white, 12, 10, 3);
      dots(coral[3], 9, 15, 11, 14, 28, 13, 29, 15, 26, 11);
      eye(15, 16);
      eye(26, 16);
      box('#f75263', 11, 20, 5, 2);
      box('#f75263', 27, 20, 4, 2);
      oval(coral[3], 19, 19, 7, 6, coral[0]);
      oval(dark, 21, 21, 3, 3);
      box(white, 21, 19, 3);
      for (const x of [12, 21]) {
        poly(coral[0], ink, x, 28, x + 6, 28, x + 6, 35, x + 4, 37, x, 37, x - 1, 35);
        oval(coral[2], x, 28, 6, 8);
        box(coral[1], x, 27, 6, 2);
        box(coral[3], x + 1, 30, 2, 4);
        box(coral[3], x - 1, 34, 2, 2);
      }
    } else {
      // Allow future additions to fall back to a visible silhouette.
      orb(coal, 5, 7, 30, 30);
      eye(16, 17);
      eye(26, 17);
    }
    cache.set(name, canvas);
    return canvas;
  };
})();
