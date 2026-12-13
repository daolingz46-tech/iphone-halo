// Canvas path for browsers without WebGL2. Embedded views are rendered from model.js.
// scripts/build.mjs injects the local WebP map here. No runtime requests.
const parts = __HALO_VIEWS__;
import { finishes } from './materials.js';
const { abs, cos, sin, PI, min, max, floor, round, exp, pow, atan2 } = Math;
const TAU = PI * 2,
  deg = PI / 180;
const clamp = (n, a = 0, b = 1) => min(b, max(a, n));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const rgb = (arr) => 'rgb(' + arr.map((n) => Math.round(clamp(n) * 255)).join(',') + ')';
const wrap = (a, n = 360) => ((a % n) + n) % n;
function shade(ctx, a, b, stops) {
  const g = ctx.createLinearGradient(...a, ...b);
  for (const s of stops) g.addColorStop(...s);
  return g;
}
function rounded(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function face(ctx, x, y, w, h, r, c) {
  rounded(ctx, x, y, w, h, r);
  ctx.fillStyle = c;
  ctx.fill();
}
function colorID(colors) {
  const list = finishes
    .map((v, i) => ({ i, n: v.body.reduce((a, x, k) => a + Math.pow(x - colors.base[k], 2), 0) }))
    .sort((a, b) => a.n - b.n);
  return list[0].i;
}
function wallpaper(ctx, v, col) {
  const t = v.time * 0.33 + v.phase * 0.44 + v.seed + v.sweep * 0.52;
  const x = (v.mx - 0.5) * 0.105 + 0.061 * sin(t),
    y = (v.my - 0.5) * 0.16 + cos(t) * 0.05;
  const warm = rgb(col.hue),
    pale = rgb(col.rim),
    soft = rgb(mix(col.rim, [1, 1, 1], 0.78));
  const low = rgb(mix(col.hue, [0.109, 0.023, 0.011], 0.68));
  ctx.fillStyle = shade(
    ctx,
    [-0.42, -0.93],
    [0.35, 1],
    [
      [0, pale],
      [0.22, soft],
      [0.66, warm],
      [1, pale],
    ],
  );
  ctx.fillRect(-0.51, -1.01, 1.02, 2.02);
  for (let j = 0; j < 3; j++) {
    const w = 0.73 - j * 0.126,
      h = 0.89 - j * 0.217;
    ctx.save();
    ctx.translate(x + j * 0.054, y - 0.22 + j * 0.189);
    ctx.rotate(0.38 * t + 0.52 + j * 1.32);
    const g = ctx.createRadialGradient(-w * 0.22, h * 0.22, w * 0.03, 0, 0, h * 1.21);
    g.addColorStop(0, low);
    g.addColorStop(0.27, warm);
    g.addColorStop(0.56, pale);
    g.addColorStop(0.74, soft);
    g.addColorStop(1, warm);
    ctx.fillStyle = g;
    function curve(scale) {
      ctx.beginPath();
      for (let i = 0; i <= 84; i++) {
        const a = (i / 84) * TAU;
        const d =
          scale * (1 + 0.192 * sin(a * 2 + j + t) + 0.076 * cos(3 * a - j * 0.9 + t * 0.311));
        const x = cos(a) * w * d,
          y = sin(a) * h * d;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
    curve(1);
    ctx.fill();
    ctx.lineWidth = 0.0017;
    for (let i = 1; i <= 85; i++) {
      curve(i / 85);
      ctx.strokeStyle = 'rgba(255,250,229,.23)';
      ctx.stroke();
    }
    ctx.restore();
  }
}
function front(ctx, v, col) {
  const t = v.ry * deg,
    depth = sin(t) * 7.12,
    sw = max(0.012, abs(cos(t)));
  ctx.save();
  ctx.transform(1, -sin(v.rx * deg) * sin(t), 0, cos(v.rx * deg), 0, 0);
  const w = 73.9 * sw + 0.67;
  const plate = shade(
    ctx,
    [0, -79],
    [0, 79],
    [
      [0, '#57504b'],
      [0.08, '#eee9e2'],
      [0.12, rgb(col.lows)],
      [0.37, rgb(col.base)],
      [0.66, rgb(col.lows)],
      [0.93, '#968b80'],
      [1, '#edece8'],
    ],
  );
  face(ctx, -w / 2 - abs(depth) / 2, -76, w + abs(depth), 152, min(12.4 * sw + 0.63, 13), plate);
  ctx.translate(-depth * 0.5, 0);
  ctx.scale(sw, 1);
  face(ctx, -36.05, -75.6, 72.1, 151.2, 12.45, '#111111');
  if (sw > 0.05) {
    rounded(ctx, -34.83, -73.875, 69.66, 147.75, 11.6);
    ctx.save();
    ctx.clip();
    ctx.scale(73.875, 73.875);
    wallpaper(ctx, v, col);
    ctx.restore();
    face(ctx, -9.87, -70.6, 19.74, 5.8, 2.9, '#070708');
    face(ctx, 5.16, -69.21, 3.05, 3.05, 1.525, '#191e2b');
  }
  ctx.restore();
}
function makeOrbit() {
  let seed = 18937;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const threads = [];
  for (let j = 0; j < 132; j++) {
    const f = (random() - 0.5) * (j > 107 ? 2.82 : 1.93);
    threads.push({ f, w: (random() - 0.5) * 1.91, step: random(), size: random(), tint: random() });
  }
  const dust = [];
  for (let i = 0; i < 285; i++)
    dust.push([random() * TAU, (random() - 0.5) * 4.26, (random() - 0.5) * 3.15, random()]);
  return function orbit(ctx, v, col, front) {
    if (v.ring < 0.005) return;
    ctx.save();
    ctx.scale(1, -1);
    ctx.translate(v.dx, v.dy);
    ctx.rotate(v.tilt);
    const a = front ? PI : 0;
    const phase = v.phase,
      life = v.life,
      energy = v.energy,
      twist = 0.25 * life + 0.53 * phase - 0.18;
    const size = v.thickness;
    const tint = col.hue[2] > 0.7 ? [0.055, 0.265, 0.897] : [1, 0.1, 0.023];
    const bright = mix(col.hue, col.rim, 0.67),
      deep = mix(tint, col.hue, 0.19);
    const ink = shade(
      ctx,
      [-v.ellipse, 0],
      [v.ellipse, 0],
      [
        [0, rgb(col.hue)],
        [0.19, rgb(deep)],
        [0.347, rgb(col.hue)],
        [0.648, rgb(mix(col.hue, col.rim, 0.19))],
        [0.81, rgb(deep)],
        [1, rgb(col.hue)],
      ],
    );
    const coords = [],
      n = 90;
    function row(t) {
      let c = cos(t),
        s = sin(t),
        size =
          v.thickness * (0.96 + 0.15 * sin(3 * t - life * 0.17) + 0.08 * cos(t * 2 + life * 0.17));
      const tw = 2 * t + twist;
      const rx = size * (0.72 * cos(tw) + 0.37),
        rw = size * (0.47 * sin(tw) + 0.11);
      let x = c * (v.ellipse + 1.2 * sin(t * 2 + 0.55 + 0.165 * life - 0.19 * phase));
      let y =
        s * (v.hr + 1.4 * sin(t * 2 - 0.6 - 0.21 * life + 0.24 * phase)) +
        cos(3 * t + life * 0.29 + phase * 0.15) * 1.03;
      y += v.flex * (sin(t * 2 + 0.3 + phase * 0.84) + 0.4 * cos(t * 3 - 0.7 + phase * 0.76));
      let spread = size * (0.022 + v.scatter);
      if (abs(v.pullX) + abs(v.pullY) > 0.004) {
        const along = 1 - cos(t - v.pullT),
          z = v.pullWave;
        const grip = exp(-along * 3.7) * cos(1.05 * (z - 1.08 * along)) * exp(-0.265 * z * z);
        const shoulder =
          exp(-(((along - z * 0.22) / 0.31) ** 2)) * 0.39 * min(1, z) * exp(-0.2 * z);
        x += (cos(v.tilt) * v.pullX + sin(v.tilt) * v.pullY) * (grip - shoulder);
        y += (cos(v.tilt) * v.pullY - sin(v.tilt) * v.pullX) * (grip - shoulder);
      }
      return [
        x,
        y,
        c * (1.08 * rx + 2.2 * spread),
        s * (0.73 * rx + spread) + 0.115 * size * sin(tw),
        c * 1.08 * rw,
        s * 0.73 * rw + 0.115 * size * cos(tw) + 0.72 * cos(2 * t - life * 0.28),
      ];
    }
    for (let l = 0; l <= n; l++) coords.push(row(a + (PI * l) / n));
    function trace(f, w, reverse) {
      for (let k = 0; k <= n; k++) {
        let [x, y, u, j, p, q] = coords[reverse ? n - k : k];
        x += u * f + p * w;
        y += j * f + q * w;
        if (k === 0 && !reverse) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.fillStyle = ink;
    for (let k = -2; k <= 2; k++) {
      const wid = 0.66 + abs(k) * 0.097;
      ctx.globalAlpha = v.ring * (0.52 - 0.133 * abs(k));
      ctx.beginPath();
      trace(-wid, k * 0.23, false);
      trace(wid, k * 0.23, true);
      ctx.closePath();
      ctx.fill();
    }
    for (const r of threads) {
      ctx.globalAlpha = v.ring * (0.3 + 0.41 * r.step) * (abs(r.f) > 1 ? 0.53 : 1);
      ctx.strokeStyle = rgb(
        r.tint > 0.87 ? mix(bright, [1, 1, 1], r.step * 0.74) : mix(deep, col.rim, r.tint * 0.53),
      );
      ctx.lineWidth = 0.071 + 0.163 * r.size;
      ctx.beginPath();
      trace(r.f, r.w, false);
      ctx.stroke();
    }
    for (const [t, f, w, m] of dust) {
      const theta = wrap(t + phase * 0.515 + life * 0.23 * m, TAU);
      if (theta > PI !== front) continue;
      const [x, y, u, j, p, q] = row(theta);
      ctx.globalAlpha = v.ring * (0.24 + 0.32 * m);
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x + f * u + w * p, y + f * j + w * q, 0.094 + 0.26 * m ** 5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };
}

export function createFallback(canvas, notify) {
  const ctx = canvas.getContext('2d', { alpha: true });
  const imageCache = {},
    orbit = makeOrbit();
  let width = 0,
    height = 0,
    ratio = 1;
  function load(src) {
    if (!imageCache[src]) {
      const i = new Image();
      imageCache[src] = i;
      i.onload = () => notify();
      i.src = src;
    }
    const image = imageCache[src];
    return image.complete && image.naturalWidth ? image : null;
  }
  load(parts[0][31]);
  load(parts[0][0]);
  for (const i of [0, 1, 2, 3]) load(parts[i][31]);
  const layers = parts.elements.map((src) => {
    load(src);
    return src;
  });
  function resize(w, h, dpr) {
    width = w;
    height = h;
    ratio = dpr;
    canvas.width = round(w * dpr);
    canvas.height = round(h * dpr);
  }
  function shell(v, col, i, amt) {
    if (amt < 0.002) return;
    ctx.save();
    ctx.globalAlpha = amt;
    ctx.rotate(-v.rz * deg);
    const yaw = wrap(v.ry + 180) - 180,
      turn = yaw * deg;
    if (abs(yaw) > 91.01) {
      front(ctx, v, col);
    } else {
      const basis = [0, 31, 60, 80, 90].reduce((a, b) =>
        abs(b - abs(yaw)) < abs(a - abs(yaw)) ? b : a,
      );
      const src = basis * Math.sign(yaw);
      const want = load(parts[i][src]);
      const backup = want ? null : load(parts[i][31]) || load(parts[0][31]);
      if (want || backup) {
        const image = want || backup,
          dir = want ? src : 31;
        const realHeight = image.naturalHeight > 1000 ? 1250 : 790,
          size = 152 / realHeight;
        const project = (angle) => abs(cos(angle * deg)) + 0.105 * abs(sin(angle * deg));
        const scale = project(yaw) / project(dir);
        const cosX = clamp(cos(v.rx * deg) / cos(12 * deg), 0.5, 1.09);
        const dy = (sin(12 * deg) * sin(dir * deg) - sin(v.rx * deg) * sin(turn)) * 0.77;
        ctx.transform(scale, dy, 0, cosX, 0, 0);
        const w = image.naturalWidth * size,
          h = image.naturalHeight * size;
        ctx.drawImage(image, -w / 2, -h / 2, w, h);
      } else {
        ctx.scale(max(0.15, abs(cos(turn))), 1);
        face(ctx, -37, -76, 74, 152, 13, rgb(col.base));
      }
    }
    ctx.restore();
  }
  function lenses(v, col, i, amt) {
    if (amt < 0.002) return;
    ctx.save();
    ctx.globalAlpha = amt;
    const base = load(parts[i].macro) || load(parts[0].macro);
    const scale = 152 / 2016;
    ctx.scale(scale, scale);
    const close = v.px > 16;
    if (close) {
      ctx.translate(135 + 162 * v.open, 59 + 185 * v.open);
      ctx.rotate((v.rz - 9) * deg * 0.72);
    } else ctx.rotate((v.rz - 9) * deg * 0.85);
    if (base) ctx.drawImage(base, -429, -585);
    const u0 = -122,
      v0 = -59;
    const beam = clamp(v.open),
      x = u0 - 318 * beam,
      y = v0 - 273 * beam;
    if (beam > 0.047) {
      ctx.save();
      ctx.lineWidth = 1.12;
      ctx.strokeStyle = rgb(col.hue);
      ctx.globalAlpha = amt * 0.39;
      for (let q = 0; q < 18; q++) {
        const f = q / 17 - 0.5;
        ctx.beginPath();
        ctx.moveTo(u0 + 15 * f, v0 - 15 * f);
        ctx.lineTo(u0 - 79 * beam + 109 * f, v0 - 67 * beam - 109 * f);
        ctx.lineTo(u0 - 183 * beam + 56 * f, v0 - 149 * beam - 56 * f);
        ctx.lineTo(x + 109 * f, y - 109 * f);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (let j = 0; j < 5; j++) {
      const p = load(layers[j]);
      if (!p || (j < 4 && beam < 0.069)) continue;
      let z = [0.17, 0.379, 0.588, 0.797, 1][j],
        a = 0.994 + z * 0.044 * beam;
      const cx = u0 - 17 + (x - u0) * z,
        cy = v0 - 15 + (y - v0) * z;
      ctx.drawImage(p, cx - 175 * a, cy - 175 * a, 350 * a, 350 * a);
    }
    ctx.restore();
  }
  function draw(v, col, wall = false) {
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    if (wall) {
      ctx.translate(width / 2, height / 2);
      ctx.scale((width * 73.875) / 69.75, height / 2);
      wallpaper(ctx, v, col);
      ctx.restore();
      return;
    }
    const i = colorID(col);
    const scale = v.h / 152;
    ctx.translate(v.x, v.y);
    ctx.scale(scale, scale);
    orbit(ctx, v, col, false);
    const mac = clamp(-v.py / 50);
    shell(v, col, i, 1 - mac);
    lenses(v, col, i, mac);
    orbit(ctx, v, col, true);
    ctx.restore();
  }
  return { resize, draw };
}
