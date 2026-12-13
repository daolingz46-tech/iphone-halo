import * as T from 'three';
import { surface, common, elementGlass, irisMaterial, lightColumn } from './materials.js';

import { logoBody } from './emblem.js';

// Every dimension in the physical model is in millimetres.

const TAU = Math.PI * 2;
const metal = (n) => surface('body', 3, n);
const ink = (n = 0) => surface('body', 4, n);
const mesh = (parent, geom, mat, x = 0, y = 0, z = 0) => {
  const m = new T.Mesh(geom, mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
};
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
// CNC profiles swept along a continuous-curvature rounded rectangle or a circle.
function contour(w, h, r, steps, pow) {
  const rows = [];
  const sp = (x) => Math.sign(x) * Math.pow(Math.abs(x) < 1e-6 ? 0 : Math.abs(x), pow);
  if (!w) {
    for (let i = 0; i < steps; i++) {
      const a = (TAU * i) / steps;
      rows.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return rows;
  }
  r = Math.min(r, w / 2 - 0.0002, h / 2 - 0.0002);
  for (let j = 0; j < 4; j++) {
    let cx = (w / 2 - r) * (j === 0 || j === 3 ? 1 : -1),
      cy = (h / 2 - r) * (j < 2 ? 1 : -1);
    for (let i = 0; i <= steps; i++) {
      const a = ((j + i / steps) * Math.PI) / 2;
      rows.push([cx + r * sp(Math.cos(a)), cy + r * sp(Math.sin(a))]);
    }
  }
  return rows;
}
function loft(layers, steps = 24, power = 0.84, cap = 0) {
  const xyz = [],
    uv = [],
    ind = [];
  let count = 0;
  for (const [k, row] of layers.entries()) {
    const [z, w, h, r] = row,
      coords = contour(w, h, r, steps, power);
    count = coords.length;
    for (let j = 0; j < count; j++) {
      const [x, y] = coords[j];
      xyz.push(x, y, z);
      uv.push(x / (w || 2 * r) + 0.5, y / (h || 2 * r) + 0.5);
      if (k > 0) {
        const a = (k - 1) * count + j,
          b = (k - 1) * count + ((j + 1) % count);
        ind.push(a, b, b + count, a, b + count, a + count);
      }
    }
  }
  function face(row, flip) {
    const [z, w, h, r] = layers[row],
      start = xyz.length / 3;
    xyz.push(0, 0, z);
    uv.push(0.5, 0.5);
    const coords = contour(w, h, r, steps, power);
    for (let j = 0; j < count; j++) {
      const [x, y] = coords[j];
      xyz.push(x, y, z);
      uv.push(x / (w || 2 * r) + 0.5, y / (h || 2 * r) + 0.5);
      let a = start + 1 + j,
        b = start + 1 + ((j + 1) % count);
      ind.push(start, flip ? b : a, flip ? a : b);
    }
  }
  if (cap & 1) face(layers.length - 1, false);
  if (cap & 2) face(0, true);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ind);
  g.computeVertexNormals();
  return g;
}
function shape(w, h, r, profile, cap = 1, steps = 24, power = 0.84) {
  return loft(
    profile.map(([z, inset]) => [z, w - 2 * inset, h - 2 * inset, r - inset]),
    steps,
    power,
    cap,
  );
}
function turned(profile, cap = 0, n = 112) {
  return loft(
    profile.map(([z, rad]) => [z, 0, 0, rad]),
    n,
    1,
    cap,
  );
}
function plate(parent, mat, w, h, r, z, x = 0, y = 0, seg = 28, p = 0.84) {
  return mesh(parent, shape(w, h, r, [[0, 0]], 1, seg, p), mat, x, y, z);
}
function disk(parent, mat, r, z, x = 0, y = 0, steps = 80) {
  return mesh(parent, turned([[0, r]], 1, steps), mat, x, y, z);
}
function logo(parent) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 607;
  const ctx = c.getContext('2d');
  ctx.scale(22.5, 22.5);
  ctx.translate(-12.25, -2.5);
  ctx.fillStyle = '#fff';
  ctx.fill(new Path2D(logoBody));
  const tx = new T.CanvasTexture(c);
  tx.anisotropy = 4;
  return mesh(parent, new T.PlaneGeometry(18.55, 22), surface('body', 5, 0, tx), 0, 0.1, 3.795);
}
function lens(parent, x, y, idx) {
  const g = group(parent, x, y);
  const wall = group(g);
  // Lower gasket, turned titanium exterior, chamfer, black ceramic and cover glass.
  mesh(
    wall,
    turned(
      [
        [-0.18, 9.23],
        [0.02, 9.26],
        [0.15, 9.21],
        [0.21, 9.1],
        [0.22, 8.53],
      ],
      3,
    ),
    ink(1),
  );
  mesh(
    wall,
    turned(
      [
        [0.13, 9.08],
        [0.17, 9.15],
        [0.24, 9.19],
        [0.33, 9.2],
        [1.97, 9.2],
        [2.09, 9.17],
        [2.18, 9.12],
        [2.24, 9.05],
        [2.26, 8.98],
        [2.26, 8.65],
        [2.19, 8.6],
        [2.04, 8.51],
      ],
      1,
      144,
    ),
    metal(0),
  );
  mesh(
    wall,
    turned([
      [0.4, 9.207],
      [1.93, 9.207],
    ]),
    metal(6),
  );
  mesh(
    wall,
    turned([
      [0.28, 9.201],
      [0.37, 9.218],
      [0.43, 9.201],
    ]),
    metal(4),
  );
  const cover = group(g);
  mesh(
    cover,
    turned(
      [
        [2, 8.63],
        [2.13, 8.675],
        [2.23, 8.65],
        [2.275, 8.61],
        [2.29, 8.47],
        [2.29, 8.37],
        [2.255, 8.29],
        [2.24, 8.21],
      ],
      3,
      144,
    ),
    metal(2),
  );
  mesh(
    cover,
    turned([
      [2.267, 8.6],
      [2.29, 8.572],
      [2.302, 8.532],
      [2.295, 8.49],
      [2.28, 8.44],
    ]),
    metal(4),
  );
  mesh(
    cover,
    turned([
      [2.249, 8.301],
      [2.28, 8.326],
      [2.285, 8.295],
      [2.27, 8.238],
    ]),
    metal(1),
  );
  disk(cover, surface('glass', 0, idx), 8.258, 2.268, 0, 0, 144);
  if (idx !== 0) return { g, cover, wall };
  // Four physical planes plus cover and light well. Open along the optical axis.
  const stack = group(g);
  stack.visible = false;
  disk(stack, surface('glass', 0, 3), 8.31, 2.249, 0, 0, 112);
  const layers = [];
  for (let j = 0; j < 4; j++) {
    const layer = group(stack, 0, 0, 2.32);
    const rad = 7.97 - (j === 0 ? 0.71 : j === 1 ? 0.28 : j === 2 ? 0.62 : 0);
    mesh(
      layer,
      turned(
        [
          [-0.38, rad - 0.3],
          [-0.33, rad - 0.07],
          [-0.24, rad],
          [0.19, rad],
          [0.33, rad - 0.14],
          [0.38, rad - 0.31],
          [0.38, 6.84],
          [0.23, 6.71],
          [-0.23, 6.71],
          [-0.34, 6.94],
          [-0.38, rad - 0.3],
        ],
        0,
        133,
      ),
      metal(j === 2 ? 1 : j === 1 ? 4 : 0),
    );
    if (j !== 2) {
      const geo = turned(
        [
          [-0.25, 6.93],
          [0, 6.95],
          [0.17, 6.82],
          [0.26, 6.6],
          [0.38, 6.1],
          [0.57, 5.32],
          [0.704, 4.63],
          [0.826, 3.6],
          [0.926, 2.42],
          [0.975, 1.34],
          [0.991, 0.652],
          [1, 0.008],
        ],
        1,
        96,
      );
      const gl = mesh(layer, geo, elementGlass(j));
      gl.renderOrder = j + 1;
    } else {
      disk(layer, irisMaterial(), 6.79, 0.037, 0, 0, 108);
    }
    mesh(
      layer,
      turned([
        [0.39, 6.98],
        [0.42, 6.899],
        [0.38, 6.83],
      ]),
      metal(j === 2 ? 3 : 2),
    );
    layers.push(layer);
  }
  const beam = mesh(
    stack,
    turned(
      [
        [0, 1.15],
        [0.185, 4.88],
        [0.377, 4.39],
        [0.6, 2.89],
        [0.8, 4.62],
        [1, 3.43],
      ],
      0,
      96,
    ),
    lightColumn(),
    0,
    0,
    2.37,
  );
  beam.renderOrder = 7;
  return { g, cover, wall, stack, layers, beam };
}
function cameraArray(body) {
  // Frosted platform is grown out of the back glass rather than attached to it.
  const profiles = [
    [0, 0],
    [0.017, 0.52],
    [0.041, 0.81],
    [0.097, 1.11],
    [0.19, 1.34],
    [0.29, 1.53],
    [0.42, 1.68],
    [0.64, 1.87],
    [0.975, 2.05],
    [1.2, 2.18],
    [1.368, 2.32],
    [1.526, 2.51],
    [1.626, 2.73],
    [1.683, 2.98],
    [1.702, 3.25],
  ];
  const g = shape(48.6, 48.6, 13.72, profiles, 1, 32, 0.86);
  g.translate(-10.3, 50.3, 0);
  mesh(body, g, surface('body', 1), 0, 0, 3.781);
  const block = group(body, 0, 0, 5.491);
  const lenses = [
    lens(block, -20, 60.9, 0),
    lens(block, -20, 39.7, 1),
    lens(block, -1.85, 50.3, 2),
  ];
  for (const [x, y, r, mode] of [
    [-1.85, 64.75, 3.21, 1],
    [-1.85, 35.81, 3.33, 2],
    [4.41, 39.01, 0.71, 3],
  ]) {
    const unit = group(block, x, y, 0);
    mesh(
      unit,
      turned(
        [
          [-0.06, r + 0.23],
          [0.029, r + 0.25],
          [0.075, r + 0.15],
          [0.078, r + 0.034],
          [0.039, r - 0.03],
        ],
        0,
        64,
      ),
      metal(mode === 1 ? 0 : 1),
    );
    disk(unit, surface('glass', mode), r + 0.017, 0.068);
  }
  return lenses;
}
function buttons(body) {
  for (const [x, y, h, w, id] of [
    [-37, 24, 18, 2.9, 0],
    [-37, -33, 19, 3.18, 1],
    [37, 40, 8.3, 2.68, 2],
    [37, 24.9, 12.2, 2.71, 3],
    [37, 9, 12.2, 2.71, 4],
  ]) {
    const g = group(body, x, y, 0);
    g.rotation.y = (Math.sign(x) * Math.PI) / 2;
    mesh(
      g,
      shape(
        w + 0.61,
        h + 0.64,
        w / 2 + 0.28,
        [
          [-0.12, 0.2],
          [0.03, 0],
          [0.073, 0.14],
        ],
        1,
        13,
        1,
      ),
      ink(1),
    );
    const height = id === 1 ? 0.22 : 0.89;
    const profiles = [
      [0.055, 0.047],
      [0.122, 0],
      [height * 0.8, 0],
      [height * 0.92, 0.036],
      [height, 0.127],
    ];
    mesh(g, shape(w, h, w / 2, profiles, 1, 14, 1), metal(id === 2 ? 3 : 0));
    plate(
      g,
      id === 1 ? metal(1) : metal(id === 2 ? 3 : 6),
      w - 0.39,
      h - 0.43,
      (w - 0.4) * 0.5,
      height + 0.013,
      0,
      0,
      14,
      1,
    );
    if (id === 1) plate(g, metal(6), w - 0.84, h - 1, (w - 0.85) / 2, height + 0.058, 0, 0, 14, 1);
  }
  const bottom = group(body, 0, -76, 0);
  bottom.rotation.x = Math.PI * 0.5;
  plate(bottom, metal(4), 12.28, 4.01, 2, 0.02, 0, 0, 16, 1);
  plate(bottom, ink(), 11.8, 3.55, 1.766, 0.038, 0, 0, 16, 1);
  plate(bottom, metal(1), 8.67, 0.98, 0.44, 0.053, 0, 0, 12, 1);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      let xx = (12.85 + i * 2.21) * sign;
      disk(bottom, metal(0), 0.863, 0.013, xx, 0, 24);
      disk(bottom, ink(), 0.734, 0.029, xx, 0, 24);
    }
    disk(bottom, metal(1), 0.866, 0.023, 8.66 * sign, 0, 32);
    disk(bottom, metal(0), 0.701, 0.047, 8.66 * sign, 0, 32);
    disk(bottom, ink(1), 0.322, 0.069, 8.66 * sign, 0, 6);
  }
}
export function buildPhone() {
  const root = new T.Group(),
    body = group(root);
  const edge = [];
  for (let i = 0; i <= 12; i++) {
    const a = ((1 - i / 12) * Math.PI) / 2;
    edge.push([-(2.04 + 1.65 * Math.sin(a)), 1.57 * (1 - Math.cos(a))]);
  }
  edge.push(...[...edge].reverse().map(([z, i]) => [-z, i]));
  mesh(body, shape(74, 152, 13.31, edge, 3, 32), surface('body', 2));
  mesh(
    body,
    shape(
      71.8,
      149.8,
      12.21,
      [
        [3.59, 0],
        [3.69, 0.11],
        [3.74, 0.29],
      ],
      1,
      36,
    ),
    metal(0),
  );
  mesh(
    body,
    shape(
      71.34,
      149.34,
      12,
      [
        [3.699, 0],
        [3.752, 0.08],
        [3.76, 0.19],
      ],
      1,
      36,
    ),
    ink(1),
  );
  mesh(
    body,
    shape(
      70.96,
      148.96,
      11.79,
      [
        [3.73, 0],
        [3.76, 0.04],
        [3.773, 0.11],
      ],
      1,
      38,
    ),
    surface('body', 0),
  );
  const emblem = logo(body);
  const lenses = cameraArray(body);
  buttons(body);
  const front = group(body);
  front.rotation.y = Math.PI;
  mesh(
    front,
    shape(
      72.4,
      150.4,
      12.51,
      [
        [3.34, 0],
        [3.54, 0.11],
        [3.77, 0.39],
        [3.85, 0.66],
        [3.89, 0.82],
      ],
      1,
      36,
    ),
    surface('body', 6),
  );
  plate(front, ink(), 70.85, 148.85, 11.73, 3.91, 0, 0, 36);
  plate(front, surface('screen'), 69.75, 147.75, 11.27, 3.927, 0, 0, 44);
  plate(front, ink(), 19.86, 5.77, 2.88, 3.957, 0, 67.91, 20, 1);
  disk(front, surface('glass', 0, 1), 1.87, 3.97, 6.72, 67.91, 42);
  plate(front, ink(), 13.4, 0.61, 0.3, 3.87, 0, 74.73, 12, 1);
  const assembly = lenses[0];
  function openLens(open) {
    const { cover, stack, layers, beam } = assembly;
    const dist = open * 39;
    cover.position.z = dist;
    stack.visible = open > 0.02;
    if (!stack.visible) return;
    beam.scale.z = dist;
    layers.forEach((element, i) => {
      element.position.z = 2 + (0.17 + 0.209 * i) * dist;
      element.visible = open > 0.084;
      element.rotation.z = (i % 2 === 0 ? 1 : -1) * open * 0.46;
    });
  }
  return { root, body, lenses, front, openLens, emblem };
}
