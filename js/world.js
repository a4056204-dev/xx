/*
 * MysticPeony — voxel diorama renderer.
 * Draws original, procedural block-world scenes (isometric) on <canvas>.
 * These are illustrations of the MysticPeony world, not gameplay screenshots.
 * To use real screenshots instead, replace a [data-scene] element with an <img>.
 */
(function () {
  'use strict';

  /* ---------- utilities ---------- */
  function rng(seed) {
    let s = (seed * 2654435761) >>> 0 || 1;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  }
  function noise2(seed) {
    const r = rng(seed), N = 64, g = new Float32Array(N * N);
    for (let i = 0; i < g.length; i++) g[i] = r();
    const at = (x, y) => g[((y & (N - 1)) * N) + (x & (N - 1))];
    const sm = t => t * t * (3 - 2 * t);
    return function (x, y) {
      const xi = Math.floor(x), yi = Math.floor(y), fx = sm(x - xi), fy = sm(y - yi);
      const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
      return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
    };
  }
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pick = (arr, r) => arr[Math.floor(r() * arr.length)];
  const clamp = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;

  /* ---------- palette ---------- */
  const C = {
    grass: ['#b6d3a5', '#aacb9a', '#bfd9ae', '#a3c493'],
    dirt: ['#9a7b6b', '#8d6f60', '#a58676', '#866859'],
    stone: ['#c2b7c8', '#b5aabd', '#cbc1d0', '#ab9fb3'],
    deep: ['#9d8fa8', '#93859e', '#a597af', '#887a93'],
    path: ['#f3e6dd', '#ebdbd0', '#f7ede6', '#e4d2c6'],
    clay: ['#d8c3d3', '#cfb8ca', '#e0ccdb'],
    bark: ['#7a5a52', '#6b4d46', '#85645b'],
    plank: ['#f4e7d4', '#ecdcc5', '#f8efe2'],
    roof: ['#c99acf', '#bd8cc4', '#d3a8d8'],
    roofD: ['#a88abf', '#9c7db4', '#b295c7'],
    brick: ['#efd5e4', '#e6c7da', '#f5e0ec'],
    b1: ['#eab6d2', '#e3a6c8', '#efc3db'],
    b2: ['#f7dceb', '#f2cfe2', '#fbe8f2'],
    b3: ['#dd96bd', '#d488b4', '#e5a7c9'],
    leaf: ['#9fc092', '#93b585', '#a9c99c'],
    water: ['#bcd6ef', '#b0cdea', '#c8def3'],
    cloud: ['#ffffff', '#fdf6fa'],
    door: ['#8a6758', '#7c5a4c', '#94705f']
  };

  /* texture painters: (i, j, face, r) -> hex  ; 8x8 texels, face = top|L|R */
  const P = {
    grass: (i, j, f, r) => f === 'top' ? pick(C.grass, r) : (j < 2 || (j === 2 && r() < .5) ? pick(C.grass, r) : pick(C.dirt, r)),
    grassP: (i, j, f, r) => f === 'top' ? (r() < .2 ? pick(C.b1.concat(C.b2), r) : pick(C.grass, r)) : P.grass(i, j, f, r),
    dirt: (i, j, f, r) => pick(C.dirt, r),
    stone: (i, j, f, r) => pick(C.stone, r),
    deep: (i, j, f, r) => pick(C.deep, r),
    path: (i, j, f, r) => f === 'top' ? pick(C.path, r) : pick(C.dirt, r),
    clay: (i, j, f, r) => pick(C.clay, r),
    log: (i, j, f, r) => f === 'top'
      ? ((Math.abs(i - 3.5) + Math.abs(j - 3.5) < 3) ? ((i + j) % 3 ? '#e8cdb3' : '#d8b99d') : pick(C.bark, r))
      : (i % 3 === 0 ? C.bark[1] : pick(C.bark, r)),
    plank: (i, j, f, r) => (j % 4 === 3) ? '#dccab2' : (i === (j < 4 ? 2 : 6) ? '#e3d2bb' : pick(C.plank, r)),
    beam: (i, j, f, r) => (i === 0 || i === 7) ? '#6b4d46' : pick(C.bark, r),
    roof: (i, j, f, r) => f === 'top' ? (j % 3 === 2 ? C.roof[1] : pick(C.roof, r)) : (j % 2 ? C.roof[1] : C.roof[2]),
    roofD: (i, j, f, r) => f === 'top' ? (j % 3 === 2 ? C.roofD[1] : pick(C.roofD, r)) : (j % 2 ? C.roofD[1] : C.roofD[2]),
    brick: (i, j, f, r) => (j % 4 === 3 || i === (j < 4 ? 3 : 7)) ? '#fbf0f5' : pick(C.brick, r),
    glass: (i, j, f, r) => (i === 0 || i === 7 || j === 0 || j === 7 || i === 3 || j === 3) ? '#f4e7d4' : (r() < .15 ? '#e9f2fa' : '#cfe0f0'),
    door: (i, j, f, r) => (i === 0 || i === 7 || j === 0) ? '#6b4d46' : (i === 6 && j === 4 ? '#e8c46a' : pick(C.door, r)),
    b1: (i, j, f, r) => r() < .12 ? '#fff7fb' : pick(C.b1, r),
    b2: (i, j, f, r) => r() < .12 ? '#eab6d2' : pick(C.b2, r),
    b3: (i, j, f, r) => r() < .1 ? '#f7dceb' : pick(C.b3, r),
    leaf: (i, j, f, r) => r() < .15 ? '#eab6d2' : pick(C.leaf, r),
    water: (i, j, f, r) => (r() < .08 ? '#eef5fc' : pick(C.water, r)),
    fall: (i, j, f, r) => (i % 3 === (j >> 1) % 3 ? '#f4f9fe' : pick(C.water, r)),
    lamp: (i, j, f, r) => (i === 0 || i === 7 || j === 0 || j === 7) ? '#6b4d46' : '#ffe2a8',
    cloud: (i, j, f, r) => pick(C.cloud, r)
  };
  const TYPES = Object.keys(P);
  const ID = {}; TYPES.forEach((t, k) => { ID[t] = k + 1; });
  const SEE_THROUGH = new Set([ID.water, ID.glass, ID.fall]);
  const EMISSIVE = new Set([ID.lamp, ID.glass]);

  /* ---------- light grading ---------- */
  const LIGHT = {
    day: { mul: [1.0, 1.0, 1.0], add: [4, 2, 6] },
    dusk: { mul: [1.02, .93, .96], add: [12, 2, 10] },
    night: { mul: [.5, .45, .66], add: [16, 10, 34] }
  };
  function grade(rgb, shade, time, emissive) {
    if (emissive && time === 'night') return [255, 214, 150].map((v, k) => clamp(v * (0.9 + 0.1 * shade) + rgb[k] * 0));
    const L = LIGHT[time];
    return rgb.map((v, k) => clamp(v * shade * L.mul[k] + L.add[k]));
  }
  const FACE_SHADE = { top: 1, L: .86, R: .72 };

  const texCache = new Map();
  function texture(id, face, time) {
    const key = id + face + time;
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement('canvas'); c.width = c.height = 8;
    const x = c.getContext('2d'), img = x.createImageData(8, 8);
    const r = rng(id * 97 + (face === 'top' ? 1 : face === 'L' ? 2 : 3));
    const painter = P[TYPES[id - 1]];
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const rgb = grade(hex(painter(i, j, face, r)), FACE_SHADE[face], time, EMISSIVE.has(id));
      const k = (j * 8 + i) * 4;
      img.data[k] = rgb[0]; img.data[k + 1] = rgb[1]; img.data[k + 2] = rgb[2]; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    texCache.set(key, c);
    return c;
  }

  /* ---------- sprites (plants, lamps, figures) ---------- */
  const SPR = {
    peony: { w: 8, rows: ['..aba...', '.abbba..', 'abbcbba.', '.abbba..', '..gag...', '.g.g.g..', '..ggg...', '...g....'], c: { a: '#eab6d2', b: '#f7dceb', c: '#fff7fb', g: '#8fb383' } },
    peonyD: { w: 8, rows: ['...aa...', '..abba..', '.abccba.', '..abba..', '.g.gg.g.', '..ggg...', '...g....'], c: { a: '#d488b4', b: '#e3a6c8', c: '#f7dceb', g: '#8fb383' } },
    lav: { w: 8, rows: ['.a...a..', '.a.a.a..', '.b.a.b..', '.g.b.g..', '.g.g.g..', '..ggg...', '...g....'], c: { a: '#b98ac0', b: '#c99acf', g: '#93b585' } },
    daisy: { w: 8, rows: ['.w...w..', 'wyw.wyw.', '.w...w..', '.g...g..', '..g.g...', '...g....'], c: { w: '#fffdfd', y: '#f4d58a', g: '#93b585' } },
    tall: { w: 8, rows: ['...a....', '..aba...', '...a....', '...g.a..', '.a.g.ab.', '.bg.g.a.', '..g.g...', '...g....'], c: { a: '#efc3db', b: '#fff7fb', g: '#8fb383' } },
    lily: { w: 8, rows: ['..gg.g..', '.gggggg.', '.ggpgg..', '..ggg...'], c: { g: '#93b585', p: '#f7dceb' }, flat: true },
    lamp: { w: 8, rows: ['...bb...', '..bllb..', '..bllb..', '..bllb..', '...bb...', '...p....', '...p....', '...p....', '...p....', '...p....', '...p....', '..ppp...'], c: { b: '#5e4540', l: '#ffe2a8', p: '#6b4d46' }, glow: 1 },
    figA: { w: 8, rows: ['..hhhh..', '..hssh..', '..ssss..', '..ssss..', '.pppppp.', '.sppppps', '.sppppps', '.sppppps', '..pppp..', '..cc.cc.', '..cc.cc.', '..cc.cc.', '..cc.cc.', '..dd.dd.'], c: { h: '#5e4540', s: '#f2d3c2', p: '#eab6d2', c: '#a88abf', d: '#51415e' } },
    figB: { w: 8, rows: ['..hhhh..', '..hhhh..', '..ssss..', '..ssss..', '.qqqqqq.', '.sqqqqqs', '.sqwwqqs', '.sqqqqqs', '..qqqq..', '..cc.cc.', '..cc.cc.', '..cc.cc.', '..cc.cc.', '..dd.dd.'], c: { h: '#e9cf8f', s: '#ead0c0', q: '#c99acf', w: '#fff7fb', c: '#6c5a7a', d: '#51415e' } }
  };

  /* ---------- world ---------- */
  function World(X, Y, Z) {
    this.X = X; this.Y = Y; this.Z = Z;
    this.v = new Uint8Array(X * Y * Z);
    this.sprites = []; this.glows = [];
  }
  World.prototype.i = function (x, y, z) { return (z * this.Y + y) * this.X + x; };
  World.prototype.in = function (x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.X && y < this.Y && z < this.Z; };
  World.prototype.get = function (x, y, z) { return this.in(x, y, z) ? this.v[this.i(x, y, z)] : 0; };
  World.prototype.set = function (x, y, z, t) { if (this.in(x, y, z)) this.v[this.i(x, y, z)] = t ? ID[t] : 0; };
  World.prototype.solid = function (x, y, z) { const v = this.get(x, y, z); return v && !SEE_THROUGH.has(v); };
  World.prototype.top = function (x, y) {
    for (let z = this.Z - 1; z >= 0; z--) { const v = this.get(x, y, z); if (v && v !== ID.water) return z; }
    return -1;
  };

  /* ---------- builders ---------- */
  function island(w, o) {
    o.depth = Math.round(o.depth * 1.9); w = new World(w.X, w.Y, o.depth + (o.extra || 30));
    const n = noise2(o.seed), n2 = noise2(o.seed + 7), r = rng(o.seed + 3);
    const cx = w.X / 2, cy = w.Y / 2, D = o.depth;
    w.ground = new Int16Array(w.X * w.Y).fill(-1);
    for (let y = 0; y < w.Y; y++) for (let x = 0; x < w.X; x++) {
      const dx = (x + .5 - cx) / o.rx, dy = (y + .5 - cy) / o.ry;
      const q = Math.sqrt(dx * dx + dy * dy) + (n(x * .18, y * .18) - .5) * .42;
      if (q >= 1) continue;
      const g = D + Math.round((n2(x * .12, y * .12) - .3) * (o.hills || 2) * (1 - q * .6));
      const depth = Math.max(1, Math.round(D * Math.pow(Math.max(0, 1 - q), 1.25) * (.6 + .6 * n(x * .3 + 9, y * .3))));
      for (let z = g; z > g - depth - 2 && z >= 0; z--) {
        const d = g - z;
        w.set(x, y, z, d === 0 ? 'grass' : d < 3 ? 'dirt' : (d < 7 ? 'stone' : 'deep'));
      }
      w.ground[y * w.X + x] = g;
    }
    return w;
  }
  const G = (w, x, y) => (x < 0 || y < 0 || x >= w.X || y >= w.Y) ? -1 : w.ground[y * w.X + x];
  function flatten(w, x0, y0, x1, y1, h) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (G(w, x, y) < 0) continue;
      for (let z = h + 1; z < w.Z; z++) w.set(x, y, z, 0);
      for (let z = h; z > h - 3; z--) w.set(x, y, z, z === h ? 'grass' : 'dirt');
      w.ground[y * w.X + x] = h;
    }
  }
  function tree(w, x, y, r, big) {
    const g = G(w, x, y); if (g < 0) return;
    const th = (big ? 5 : 3) + Math.floor(r() * 2);
    for (let z = g + 1; z <= g + th; z++) w.set(x, y, z, 'log');
    const rx = (big ? 3.4 : 2.4) + r() * .5, rz = big ? 2.6 : 2.0, cz = g + th + 1;
    const kinds = ['b1', 'b1', 'b2', 'b3', 'b2', 'leaf'];
    for (let dz = -Math.ceil(rz); dz <= Math.ceil(rz); dz++)
      for (let dy = -Math.ceil(rx); dy <= Math.ceil(rx); dy++)
        for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++) {
          const d = (dx * dx + dy * dy) / (rx * rx) + (dz * dz) / (rz * rz);
          if (d > 1 || (d > .7 && r() < .35)) continue;
          if (!w.get(x + dx, y + dy, cz + dz)) w.set(x + dx, y + dy, cz + dz, pick(kinds, r));
        }
    // petals on the ground beneath
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const gx = x + dx, gy = y + dy, gg = G(w, gx, gy);
      if (gg < 0 || dx * dx + dy * dy > 14 || r() < .35) continue;
      if (w.get(gx, gy, gg) === ID.grass) w.set(gx, gy, gg, 'grassP');
    }
  }
  function cottage(w, cx, cy, W, D, r) {
    let g = 0; for (let y = cy - 1; y <= cy + D; y++) for (let x = cx - 1; x <= cx + W; x++) g = Math.max(g, G(w, x, y));
    flatten(w, cx - 1, cy - 1, cx + W, cy + D, g);
    const H = 4;
    for (let x = cx; x < cx + W; x++) for (let y = cy; y < cy + D; y++) w.set(x, y, g, 'plank');
    for (let z = g + 1; z <= g + H; z++)
      for (let x = cx; x < cx + W; x++) for (let y = cy; y < cy + D; y++) {
        const edgeX = x === cx || x === cx + W - 1, edgeY = y === cy || y === cy + D - 1;
        if (!edgeX && !edgeY) continue;
        let t = (edgeX && edgeY) ? 'log' : 'plank';
        if (z === g + H && !(edgeX && edgeY)) t = 'beam';
        const midX = x === cx + Math.floor(W / 2) || x === cx + Math.floor(W / 2) - 2;
        const midY = y === cy + Math.floor(D / 2);
        if ((z === g + 2 || z === g + 3) && ((edgeY && !edgeX && x !== cx + Math.floor(W / 2) && (x === cx + 1 || x === cx + W - 2)) || (edgeX && !edgeY && midY))) t = 'glass';
        if (y === cy + D - 1 && !edgeX && x === cx + Math.floor(W / 2) && z <= g + 2) t = 'door';
        w.set(x, y, z, t);
        if (t === 'glass' && (y === cy + D - 1 || x === cx + W - 1)) w.glows.push([x + (x === cx + W - 1 ? 1 : .5), y + (y === cy + D - 1 ? 1 : .5), z + .5, 1.6]);
        void midX;
      }
    // gable roof along x
    for (let k = 0; ; k++) {
      const y0 = cy - 1 + k, y1 = cy + D - k, z = g + H + 1 + k;
      if (y0 > y1) break;
      for (let x = cx - 1; x <= cx + W; x++) {
        w.set(x, y0, z, k % 2 ? 'roofD' : 'roof'); w.set(x, y1, z, k % 2 ? 'roofD' : 'roof');
        if (x === cx || x === cx + W - 1) for (let y = y0 + 1; y < y1; y++) w.set(x, y, z, 'plank');
      }
    }
    for (let z = g + H + 1; z <= g + H + Math.ceil(D / 2) + 2; z++) w.set(cx + W - 2, cy + 1, z, 'stone');
    // lamp by the door
    w.sprites.push({ x: cx + Math.floor(W / 2) + 1.6, y: cy + D + .5, z: g + 1, s: 'lamp' });
  }
  function tower(w, tx, ty, R, H, r) {
    let g = 0; for (let y = ty - R - 1; y <= ty + R + 1; y++) for (let x = tx - R - 1; x <= tx + R + 1; x++) g = Math.max(g, G(w, x, y));
    flatten(w, tx - R - 1, ty - R - 1, tx + R + 1, ty + R + 1, g);
    for (let z = g + 1; z <= g + H; z++)
      for (let y = ty - R; y <= ty + R; y++) for (let x = tx - R; x <= tx + R; x++) {
        const d = Math.hypot(x - tx, y - ty); if (d > R + .3) continue;
        let t = d > R - 1.1 ? 'brick' : 0;
        if (t && (z - g) % 4 === 2 && ((x === tx && y > ty) || (y === ty && x > tx))) {
          t = 'glass'; w.glows.push([x + (y === ty ? 1 : .5), y + (x === tx ? 1 : .5), z + .5, 1.4]);
        }
        if (t) w.set(x, y, z, t);
      }
    // ledge
    for (let y = ty - R - 1; y <= ty + R + 1; y++) for (let x = tx - R - 1; x <= tx + R + 1; x++)
      if (Math.hypot(x - tx, y - ty) <= R + 1.2) w.set(x, y, g + H + 1, 'plank');
    // cone roof
    let rr = R + 1.3, z = g + H + 2, k = 0;
    while (rr > .2) {
      for (let y = ty - 5; y <= ty + 5; y++) for (let x = tx - 5; x <= tx + 5; x++)
        if (Math.hypot(x - tx, y - ty) <= rr) w.set(x, y, z, k % 2 ? 'roofD' : 'roof');
      rr -= .62; z++; k++;
    }
    w.set(tx, ty, z, 'lamp'); w.glows.push([tx + .5, ty + .5, z + .5, 2.4]);
  }
  function pond(w, px, py, ax, ay, r) {
    const n = noise2(7);
    let g = 99; for (let y = py - ay; y <= py + ay; y++) for (let x = px - ax; x <= px + ax; x++) { const h = G(w, x, y); if (h >= 0) g = Math.min(g, h); }
    for (let y = py - ay - 1; y <= py + ay + 1; y++) for (let x = px - ax - 1; x <= px + ax + 1; x++) {
      const dx = (x - px) / ax, dy = (y - py) / ay, q = dx * dx + dy * dy + (n(x * .5, y * .5) - .5) * .5;
      if (G(w, x, y) < 0) continue;
      if (q < 1) {
        for (let z = g; z < w.Z; z++) w.set(x, y, z, 0);
        w.set(x, y, g - 1, 'clay'); w.set(x, y, g, 'water');
        w.ground[y * w.X + x] = -2;
        if (r() < .07) w.sprites.push({ x: x + .5, y: y + .5, z: g + .9, s: 'lily' });
      } else if (q < 1.6) {
        flattenTo(w, x, y, g); if (w.get(x, y, g) === ID.grass && r() < .55) w.set(x, y, g, 'path');
      }
    }
    return g;
  }
  function stream(w, x0, y0, g, len) {
    let x = x0;
    for (; G(w, x, y0) !== -1 || G(w, x, y0 + 1) !== -1; x++) {
      for (const y of [y0, y0 + 1]) {
        if (G(w, x, y) === -1) continue;
        for (let z = g; z < w.Z; z++) w.set(x, y, z, 0);
        w.set(x, y, g - 1, 'clay'); w.set(x, y, g, 'water'); w.ground[y * w.X + x] = -2;
      }
      if (x > w.X) return;
    }
    w.fall = { top: g, len: len };
    for (let z = g; z >= Math.max(0, g - len); z--) for (const y of [y0, y0 + 1]) w.set(x, y, z, 'fall');
  }
  function flattenTo(w, x, y, h) {
    const cur = G(w, x, y); if (cur < 0) return;
    for (let z = h + 1; z < w.Z; z++) w.set(x, y, z, 0);
    if (cur < h) for (let z = cur; z <= h; z++) w.set(x, y, z, z === h ? 'grass' : 'dirt');
    else w.set(x, y, h, 'grass');
    w.ground[y * w.X + x] = h;
  }
  function path(w, pts, r) {
    for (let k = 0; k < pts.length - 1; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let s = 0; s <= steps; s++) {
        const x = Math.round(x0 + (x1 - x0) * s / steps), y = Math.round(y0 + (y1 - y0) * s / steps);
        for (const [ox, oy] of [[0, 0], [1, 0], [0, 1]]) {
          const g = G(w, x + ox, y + oy);
          if (g >= 0 && r() < .85 && [ID.grass, ID.grassP].includes(w.get(x + ox, y + oy, g))) w.set(x + ox, y + oy, g, 'path');
        }
      }
    }
  }
  function flowers(w, density, r, kinds) {
    for (let y = 0; y < w.Y; y++) for (let x = 0; x < w.X; x++) {
      const g = G(w, x, y); if (g < 0) continue;
      const t = w.get(x, y, g); if ((t !== ID.grass && t !== ID.grassP) || w.get(x, y, g + 1)) continue;
      if (r() < density) w.sprites.push({ x: x + .5, y: y + .5, z: g + 1, s: pick(kinds, r) });
    }
  }
  function clearSpritesAt(w) { // drop sprites that ended inside blocks
    w.sprites = w.sprites.filter(s => !w.get(Math.floor(s.x), Math.floor(s.y), Math.floor(s.z)) || s.s === 'lily');
  }

  /* ---------- scenes ---------- */
  const SCENES = {
    hero: () => {
      const w = island(new World(46, 46, 40), { seed: 11, rx: 19, ry: 17, depth: 13, hills: 2 }), r = rng(5);
      cottage(w, 20, 13, 8, 6, r);
      tower(w, 12, 14, 2, 9, r);
      const pg = pond(w, 27, 30, 5, 3, r);
      for (let x = 22; x <= 32; x++) if (w.get(x, 30, pg) === ID.water) w.set(x, 30, pg, 'plank');
      stream(w, 31, 31, pg, 22);
      tree(w, 31, 17, r, true); tree(w, 13, 27, r, true); tree(w, 21, 36, r, false); tree(w, 34, 25, r, false);
      path(w, [[24, 20], [24, 25], [20, 29], [14, 33]], r);
      flowers(w, .16, r, ['peony', 'peony', 'peonyD', 'lav', 'daisy', 'tall']);
      w.sprites.push({ x: 18.5, y: 22.5, z: G(w, 18, 22) + 1, s: 'lamp' }, { x: 30.5, y: 33.5, z: G(w, 30, 33) + 1, s: 'lamp' });
      clearSpritesAt(w); return w;
    },
    garden: () => {
      const w = island(new World(34, 34, 30), { seed: 23, rx: 14, ry: 13, depth: 10, hills: 1 }), r = rng(9);
      tree(w, 16, 15, r, true); tree(w, 9, 21, r, false); tree(w, 23, 22, r, false);
      path(w, [[6, 14], [16, 22], [27, 18]], r);
      flowers(w, .34, r, ['peony', 'peonyD', 'lav', 'lav', 'daisy', 'tall']);
      clearSpritesAt(w); return w;
    },
    tower: () => {
      const w = island(new World(32, 32, 40), { seed: 31, rx: 12, ry: 12, depth: 11, hills: 1 }), r = rng(12);
      tower(w, 15, 14, 3, 14, r);
      tree(w, 22, 21, r, false); tree(w, 9, 22, r, false);
      flowers(w, .22, r, ['peony', 'lav', 'daisy']);
      w.sprites.push({ x: 18.5, y: 22.5, z: G(w, 18, 22) + 1, s: 'lamp' });
      clearSpritesAt(w); return w;
    },
    cottage: () => {
      const w = island(new World(34, 34, 32), { seed: 41, rx: 14, ry: 13, depth: 10, hills: 1 }), r = rng(4);
      cottage(w, 12, 11, 9, 7, r);
      tree(w, 24, 21, r, true); tree(w, 9, 23, r, false);
      path(w, [[16, 18], [16, 24], [12, 28]], r);
      flowers(w, .22, r, ['peony', 'peonyD', 'lav', 'tall']);
      clearSpritesAt(w); return w;
    },
    pond: () => {
      const w = island(new World(36, 30, 28), { seed: 53, rx: 15, ry: 12, depth: 9, hills: 1 }), r = rng(21);
      const g = pond(w, 18, 15, 8, 5, r);
      for (let x = 9; x <= 28; x++) if (w.get(x, 16, g) === ID.water) w.set(x, 16, g, 'plank');
      tree(w, 8, 9, r, false); tree(w, 28, 22, r, false);
      flowers(w, .3, r, ['lav', 'peony', 'daisy', 'tall']);
      w.sprites.push({ x: 9.5, y: 18.5, z: G(w, 9, 18) + 1, s: 'lamp' });
      clearSpritesAt(w); return w;
    },
    friends: () => {
      const w = island(new World(28, 28, 26), { seed: 61, rx: 11, ry: 10, depth: 8, hills: 0 }), r = rng(31);
      tree(w, 10, 10, r, true);
      flowers(w, .2, r, ['peony', 'lav', 'daisy']);
      w.sprites = w.sprites.filter(s => !(s.x > 12 && s.x < 20 && s.y > 13 && s.y < 20));
      w.sprites.push({ x: 14.5, y: 17.5, z: G(w, 14, 17) + 1, s: 'figA', tall: 1 }, { x: 18.5, y: 15.5, z: G(w, 18, 15) + 1, s: 'figB', tall: 1 });
      clearSpritesAt(w); return w;
    },
    servers: () => {
      const w = island(new World(40, 34, 30), { seed: 71, rx: 17, ry: 13, depth: 9, hills: 1 }), r = rng(44);
      cottage(w, 8, 10, 6, 5, r); cottage(w, 23, 15, 6, 5, r);
      path(w, [[11, 15], [18, 18], [26, 20]], r);
      tree(w, 18, 10, r, false); tree(w, 13, 23, r, false);
      flowers(w, .18, r, ['peony', 'lav', 'tall']);
      clearSpritesAt(w); return w;
    },
    seedling: () => {
      const w = island(new World(24, 24, 22), { seed: 83, rx: 9, ry: 9, depth: 7, hills: 0 }), r = rng(52);
      tree(w, 12, 11, r, false);
      flowers(w, .45, r, ['peony', 'peonyD', 'lav', 'daisy', 'tall']);
      clearSpritesAt(w); return w;
    },
    field: () => {
      const w = island(new World(60, 34, 26), { seed: 97, rx: 27, ry: 13, depth: 9, hills: 1 }), r = rng(61);
      tree(w, 14, 14, r, true); tree(w, 44, 18, r, true); tree(w, 30, 10, r, false);
      cottage(w, 33, 18, 6, 5, r);
      path(w, [[4, 18], [20, 20], [33, 24], [55, 19]], r);
      flowers(w, .38, r, ['peony', 'peony', 'peonyD', 'lav', 'lav', 'daisy', 'tall']);
      clearSpritesAt(w); return w;
    },
    meadow: () => {
      const w = island(new World(64, 38, 26), { seed: 173, rx: 29, ry: 15, depth: 10, hills: 1 }), r = rng(91);
      tower(w, 46, 15, 2, 8, r);
      tree(w, 16, 13, r, true); tree(w, 27, 24, r, true); tree(w, 38, 26, r, false); tree(w, 9, 22, r, false);
      path(w, [[46, 19], [36, 20], [22, 18], [6, 20]], r);
      flowers(w, .42, r, ['peony', 'peony', 'peonyD', 'lav', 'lav', 'daisy', 'tall']);
      w.sprites.push({ x: 30.5, y: 19.5, z: G(w, 30, 19) + 1, s: 'lamp' }, { x: 41.5, y: 21.5, z: G(w, 41, 21) + 1, s: 'lamp' });
      clearSpritesAt(w); return w;
    },
    islet: () => {
      const w = island(new World(12, 12, 10), { seed: 131, rx: 4.2, ry: 4, depth: 4, hills: 0, extra: 12 }), r = rng(8);
      flowers(w, .5, r, ['peony', 'peonyD', 'lav', 'tall']); w.sprites.push({ x: 6.5, y: 6.5, z: G(w, 6, 6) + 1, s: 'lamp' });
      clearSpritesAt(w); return w;
    },
    islet2: () => {
      const w = island(new World(16, 16, 10), { seed: 149, rx: 5.5, ry: 5, depth: 4, hills: 0, extra: 16 }), r = rng(18);
      tree(w, 8, 8, r, false); flowers(w, .4, r, ['peony', 'daisy', 'lav']);
      clearSpritesAt(w); return w;
    },
    grove: () => {
      const w = island(new World(40, 36, 32), { seed: 109, rx: 16, ry: 14, depth: 10, hills: 2 }), r = rng(77);
      tree(w, 13, 12, r, true); tree(w, 25, 13, r, true); tree(w, 19, 23, r, true); tree(w, 29, 24, r, false);
      flowers(w, .22, r, ['peony', 'lav', 'tall', 'daisy']);
      w.sprites.push({ x: 20.5, y: 17.5, z: G(w, 20, 17) + 1, s: 'lamp' });
      clearSpritesAt(w); return w;
    }
  };

  /* ---------- sky ---------- */
  const SKY = {
    day: ['#dfe8f6', '#f2e6f2', '#fbe9f1'],
    dusk: ['#c7a2d4', '#eebfd6', '#ffe6dc'],
    night: ['#1d1629', '#33264a', '#56406c']
  };
  function paintSky(x, W, H, time, seed) {
    const s = SKY[time], gr = x.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, s[0]); gr.addColorStop(.55, s[1]); gr.addColorStop(1, s[2]);
    x.fillStyle = gr; x.fillRect(0, 0, W, H);
    const r = rng(seed + 300), px = Math.max(3, Math.round(W / 260));
    if (time === 'night') {
      for (let k = 0; k < 140; k++) {
        x.fillStyle = `rgba(255,240,250,${.25 + r() * .6})`;
        const sx = Math.round(r() * W / px) * px, sy = Math.round(r() * H * .75 / px) * px;
        x.fillRect(sx, sy, px * (r() < .1 ? 2 : 1), px * (r() < .1 ? 2 : 1));
      }
    }
    // pixel clouds
    const cc = time === 'night' ? 'rgba(120,96,150,.35)' : 'rgba(255,255,255,.7)';
    for (let k = 0; k < 5; k++) {
      const cw = (8 + r() * 10) * px * 2, cx0 = r() * W, cy0 = r() * H * .55, u = px * 2;
      x.fillStyle = cc;
      x.fillRect(Math.round(cx0 / u) * u, Math.round(cy0 / u) * u, Math.round(cw / u) * u, u * 2);
      x.fillRect(Math.round((cx0 + cw * .2) / u) * u, Math.round((cy0 - u * 1.5) / u) * u, Math.round(cw * .45 / u) * u, u * 2);
    }
  }

  /* ---------- renderer ---------- */
  function render(w, opt) {
    const W = opt.width, H = opt.height, time = opt.time || 'day';
    const cv = opt.canvas || document.createElement('canvas');
    cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    x.imageSmoothingEnabled = false;
    if (opt.sky) paintSky(x, W, H, time, opt.seed || 1);

    // bounds in unit space (a = 1): sx = x - y, sy = (x + y)/2 - z
    let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    for (let z = 0; z < w.Z; z++) for (let y = 0; y < w.Y; y++) for (let xx = 0; xx < w.X; xx++) {
      if (!w.v[w.i(xx, y, z)]) continue;
      const sx = xx - y, sy = (xx + y) / 2 - z;
      if (sx - 1 < minX) minX = sx - 1; if (sx + 1 > maxX) maxX = sx + 1;
      if (sy - 1 < minY) minY = sy - 1; if (sy + 1 > maxY) maxY = sy + 1;
    }
    const fit = opt.fit || .86;
    const a = Math.min(W * fit / (maxX - minX), H * fit / (maxY - minY)) * (opt.zoom || 1);
    const ox = W * (opt.cx || .5) - (minX + maxX) / 2 * a;
    const oy = H * (opt.cy || .5) - (minY + maxY) / 2 * a;
    const P2 = (px, py, pz) => [ox + (px - py) * a, oy + (px + py) * a / 2 - pz * a];
    const e = Math.min(.6, 6 / a);

    function face(tex, o, u, v) {
      x.setTransform(u[0] / 8, u[1] / 8, v[0] / 8, v[1] / 8, o[0], o[1]);
      x.drawImage(tex, -e, -e, 8 + 2 * e, 8 + 2 * e);
    }
    function shadeQuad(o, u, v, alpha) {
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.fillStyle = `rgba(40,20,50,${alpha})`;
      x.beginPath(); x.moveTo(o[0], o[1]); x.lineTo(o[0] + u[0], o[1] + u[1]); x.lineTo(o[0] + u[0] + v[0], o[1] + u[1] + v[1]); x.lineTo(o[0] + v[0], o[1] + v[1]); x.fill();
    }
    const spriteAt = {};
    for (const s of w.sprites) { const k = Math.floor(s.x) + ',' + Math.floor(s.y); (spriteAt[k] = spriteAt[k] || []).push(s); }

    const U = [a, a / 2], V = [-a, a / 2], DN = [0, a];
    for (let s = 0; s <= w.X + w.Y - 2; s++) {
      for (let xx = Math.max(0, s - w.Y + 1); xx <= Math.min(w.X - 1, s); xx++) {
        const y = s - xx;
        for (let z = 0; z < w.Z; z++) {
          const id = w.v[w.i(xx, y, z)];
          if (!id) continue;
          const water = id === ID.water, fall = id === ID.fall;
          if (water) x.globalAlpha = .82;
          if (fall) {
            const fd = w.fall ? (w.fall.top - z) / w.fall.len : 0;
            x.globalAlpha = Math.max(0, .8 * (1 - fd * fd));
            if (w.get(xx + 1, y, z) !== id) face(texture(id, 'R', time), P2(xx + 1, y, z + 1), V, DN);
            if (w.get(xx, y + 1, z) !== id) face(texture(id, 'L', time), P2(xx, y + 1, z + 1), U, DN);
            if (!w.get(xx, y, z + 1)) face(texture(id, 'top', time), P2(xx, y, z + 1), U, V);
            x.globalAlpha = 1; continue;
          }
          if (!w.solid(xx, y, z + 1) && !(water && w.get(xx, y, z + 1) === ID.water)) {
            const o = P2(xx, y, z + 1);
            face(texture(id, 'top', time), o, U, V);
            if (!water) {
              let occ = 0;
              for (const [dx, dy] of [[-1, 0], [0, -1], [-1, -1], [1, 0], [0, 1]]) if (w.solid(xx + dx, y + dy, z + 1)) occ++;
              if (occ) { x.globalAlpha = 1; shadeQuad(o, U, V, Math.min(.28, occ * .07)); }
            }
          }
          if (!water) {
            if (!w.solid(xx + 1, y, z)) face(texture(id, 'R', time), P2(xx + 1, y, z + 1), V, DN);
            if (!w.solid(xx, y + 1, z)) face(texture(id, 'L', time), P2(xx, y + 1, z + 1), U, DN);
          }
          x.globalAlpha = 1;
          const sp = spriteAt[xx + ',' + y];
          if (sp) for (const t of sp) if (Math.floor(t.z) === z + 1 || (t.s === 'lily' && Math.floor(t.z) === z)) drawSprite(t);
        }
      }
    }
    function drawSprite(t) {
      const S = SPR[t.s]; const [sx, sy] = P2(t.x, t.y, t.z);
      const p = a / 8 * (t.tall ? 1.15 : (t.s === 'lamp' ? 1.15 : 1.05));
      x.setTransform(1, 0, 0, 1, 0, 0);
      const rows = S.rows, h = rows.length;
      for (let j = 0; j < h; j++) for (let i = 0; i < S.w; i++) {
        const ch = rows[j][i]; if (!ch || ch === '.') continue;
        let rgb = hex(S.c[ch]);
        rgb = (t.s === 'lamp' && ch === 'l' && time !== 'day') ? [255, 220, 160] : grade(rgb, 1, time, false);
        x.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
        const yy = S.flat ? sy - (h - j) * p * .5 : sy - (h - j) * p - p * .2;
        x.fillRect(Math.round(sx + (i - S.w / 2) * p), Math.round(yy), Math.ceil(p), Math.ceil(S.flat ? p * .5 : p));
      }
      if (S.glow) w.glows.push([t.x, t.y, t.z + 1.3, 1.8, 1]);
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    // glows
    if (time !== 'day') {
      x.globalCompositeOperation = 'lighter';
      for (const gl of w.glows) {
        const [gx, gy] = P2(gl[0], gl[1], gl[2]), R = gl[3] * a * (time === 'night' ? 1.3 : .8);
        const gr = x.createRadialGradient(gx, gy, 0, gx, gy, R);
        gr.addColorStop(0, `rgba(255,205,150,${time === 'night' ? .55 : .25})`); gr.addColorStop(1, 'rgba(255,190,160,0)');
        x.fillStyle = gr; x.fillRect(gx - R, gy - R, R * 2, R * 2);
      }
      x.globalCompositeOperation = 'source-over';
    }
    w.glows = w.glows.filter(g => !g[4]);
    return cv;
  }

  const cache = new Map();
  function scene(name) { if (!cache.has(name)) cache.set(name, SCENES[name]()); return cache.get(name); }

  window.MPWorld = { scene, render, names: Object.keys(SCENES) };
})();
