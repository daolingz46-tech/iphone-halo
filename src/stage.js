import * as T from 'three';
import { buildPhone } from './model.js';
import { lightOrbit } from './orbit.js';
import { common, finishes, surface } from './materials.js';
import { createFallback } from './fallback.js';

const rad = T.MathUtils.degToRad;
const { min, max, cos, sin, sqrt, abs } = Math;
export const clamp = (v, a = 0, b = 1) => min(b, max(v, a));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrap = (x, n = 360) => ((x % n) + n) % n;
export const near = (a, b) => a + wrap(b - a + 180) - 180;
export function interpolate(from, to, t) {
  const s = {};
  for (const key in to)
    s[key] =
      typeof to[key] === 'number' && typeof from[key] === 'number'
        ? lerp(from[key], to[key], t)
        : to[key];
  return s;
}
export function deviceView(width, height, chapter = 0) {
  const ar = width / height,
    mobile = ar <= 1.15;
  const wide = clamp((ar - 1.68) * 0.81),
    slim = clamp((1.5 - ar) * 2.48);
  let h = min(height * 0.695, width * 0.48),
    x = width * (0.663 - 0.034 * wide + 0.004 * slim),
    y = height * 0.503;
  if (height < 550) h = min(h, height * (height < 423 ? 0.612 : 0.64));
  if (mobile) {
    h = min(height * (width > 560 ? 0.431 : 0.443), width * 0.883);
    y = height * (width > 560 ? 0.566 : 0.552);
    if (height < 720) {
      h = min(h, 0.411 * height);
      y = height * 0.556;
    }
    if (height < 622) {
      h = min(h, 0.392 * height);
      y = height * 0.555;
    }
    x = width * 0.506;
  }
  let a = clamp(((width - x) / h) * 152 - 23, 65, 102);
  if (mobile) a = clamp((width * 0.465 * 152) / h - 16, 64, 104);
  const base = {
    x,
    y,
    h,
    dist: 485,
    rx: 12.5,
    ry: 31,
    rz: -23.5,
    px: 0,
    py: 0,
    pz: 0,
    open: 0,
    tilt: mobile ? 0.384 : 0.341,
    ellipse: a,
    hr: mobile ? 30 : 32,
    thickness: mobile ? 11.8 : 13.25,
    ring: 1,
    dx: 0,
    dy: 0,
    scatter: 0,
    flex: 0,
    blackout: 0,
    shadow: 1,
    sx: x - 0.067 * h,
    sy: y + h * 0.49,
    sweep: 0.15,
    energy: 0,
    burst: 0,
    pullX: 0,
    pullY: 0,
    pullT: 0,
    pullWave: 0,
    phase: 0,
    life: 1.75,
    emblem: 1,
    seed: 0,
    mx: 0.5,
    my: 0.5,
    time: 0,
  };
  if (chapter === 1) {
    const oh = mobile ? min(height * 1.13, width * 1.92) : min(height * 2.04, width * 1.29);
    const oy = mobile ? height * 0.616 : height * 0.635;
    return {
      ...base,
      x: width * (mobile ? 0.664 : 0.755),
      y: oy,
      h: oh,
      rx: -50,
      ry: -30,
      rz: 9,
      px: 12,
      py: -50,
      pz: -5,
      open: 1,
      ring: 0,
      shadow: 0,
      emblem: 0,
      ellipse: 27,
      hr: 16,
      tilt: 0.6,
      thickness: 2.4,
    };
  }
  if (chapter === 2) {
    return {
      ...base,
      x: x - 0.012 * width,
      y: y - 0.008 * height,
      h: h * 1.005,
      rx: 5,
      ry: 198,
      rz: 12,
      tilt: -0.32,
      ellipse: a * 0.97,
      hr: 37,
      thickness: 10.6,
      sx: x + 0.009 * h,
      sy: y + 0.522 * h,
      seed: 0.56,
    };
  }
  return base;
}
export function createStage(canvas, notify, { baking = false } = {}) {
  let context = null,
    webgl = null,
    fallback = null,
    scene,
    phone,
    ring,
    camera,
    paper,
    ortho;
  let dims = [0, 0, 0],
    slow = false;
  const target = canvas;
  function initWebGL() {
    const opts = {
      alpha: true,
      antialias: true,
      powerPreference: 'default',
      stencil: false,
      preserveDrawingBuffer: false,
    };
    context = target.getContext('webgl2', opts);
    if (!context || context.isContextLost()) return false;
    const ext = context.getExtension('WEBGL_debug_renderer_info');
    const device = ext && context.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    slow = /SwiftShader|llvmpipe|software/i.test(device || '');
    if (slow && !baking) return false;
    webgl = new T.WebGLRenderer({ ...opts, canvas: target, context });
    scene = new T.Scene();
    phone = buildPhone();
    camera = new T.PerspectiveCamera(24, 1, 9, 1500);
    ring = lightOrbit();
    scene.add(phone.root, ring.root);
    paper = new T.Scene();
    ortho = new T.OrthographicCamera(-34.875, 34.875, 73.875, -73.875, 1, 1000);
    ortho.position.z = 450;
    paper.add(new T.Mesh(new T.PlaneGeometry(69.75, 147.75), surface('screen')));
    return true;
  }
  function enable2D() {
    if (fallback) return;
    let initial = canvas;
    if (context || webgl) {
      const replacement = document.createElement('canvas');
      replacement.id = initial.id;
      initial.replaceWith(replacement);
      canvas = replacement;
    }
    fallback = createFallback(canvas, notify);
    if (dims[0] > 0) fallback.resize(...dims);
    notify?.();
  }
  canvas.addEventListener(
    'webglcontextlost',
    (ev) => {
      ev.preventDefault();
      enable2D();
    },
    { once: true },
  );
  if (baking) {
    // Fail closed when regenerating the fallback views. Never bake the fallback itself.
    if (!initWebGL()) throw new Error('WebGL2 is required to regenerate images');
  } else {
    try {
      if (!initWebGL()) enable2D();
    } catch {
      enable2D();
    }
  }

  function resize(w, h, dpr = 1) {
    if (dims[0] === w && dims[1] === h && dims[2] === dpr) return;
    dims = [w, h, dpr];
    if (fallback) {
      fallback.resize(w, h, dpr);
      return;
    }
    webgl.setDrawingBufferSize(Math.round(w), Math.round(h), dpr);
  }
  function render(v, palette, wall = false) {
    if (fallback) {
      fallback.draw(v, palette, wall);
      return;
    }
    const [w, h, ratio] = dims;
    const d = v.dist,
      scale = v.h / 152;
    for (let key of ['base', 'lows', 'hue', 'rim']) common[key].value.fromArray(palette[key]);
    common.optical.value = v.open;
    common.haloOn.value = v.ring;
    common.energy.value = v.energy;
    common.time.value = v.time;
    common.orbit.value = v.phase;
    common.scan.value = v.sweep;
    common.seed.value = v.seed;
    common.burst.value = v.burst;
    common.frontLight.value = v.blackout;
    common.pointer.value.set(v.mx, v.my);
    if (wall) {
      webgl.render(paper, ortho);
      return;
    }
    phone.openLens(v.open);
    phone.emblem.visible = v.emblem > 0.5;
    phone.root.rotation.set(rad(v.rx), rad(v.ry), rad(v.rz), 'ZXY');
    phone.body.position.set(v.px, v.py, v.pz);
    camera.aspect = w / h;
    camera.position.z = d;
    camera.fov = (2 * Math.atan(h / (2 * scale * d)) * 180) / Math.PI;
    camera.setViewOffset(w, h, w * 0.5 - v.x, h * 0.5 - v.y, w, h);
    camera.updateProjectionMatrix();
    const u = ring.uniforms;
    ring.root.visible = v.ring > 0.002;
    if (ring.root.visible) {
      u.dist.value = d;
      u.screenScale.value = scale * ratio;
      u.life.value = v.life;
      u.phi.value = v.phase;
      u.spin.value = v.tilt;
      u.opacity.value = v.ring;
      u.bend.value = 0.89 + v.energy * 0.26 + v.burst;
      u.thickness.value = v.thickness;
      u.spread.value = 0.022 + v.scatter;
      u.heightRing.value = v.hr;
      u.ellipse.value = v.ellipse;
      u.swing.value = v.flex;
      u.drift.value.set(v.dx, v.dy);
      u.pull.value.set(v.pullX, v.pullY, v.pullT, v.pullWave);
    }
    webgl.render(scene, camera);
  }
  function paint(v, palette, w, h, wall = false) {
    const current = dims;
    const image = document.createElement('canvas');
    image.width = w;
    image.height = h;
    const ctx = image.getContext('2d');
    try {
      resize(w, h, 1);
      render(v, palette, wall);
      ctx.drawImage(canvas, 0, 0, w, h);
    } finally {
      resize(...current);
    }
    return image;
  }
  return {
    resize,
    render,
    paint,
    ...(baking ? { phone } : {}),
    get canvas() {
      return canvas;
    },
    get slow() {
      return slow;
    },
    get flat() {
      return !!fallback;
    },
  };
}
export function colorSet(index) {
  const f = finishes[index];
  return { base: f.body.slice(), lows: f.shade.slice(), hue: f.spark.slice(), rim: f.rim.slice() };
}
export function colorMix(from, to, t) {
  const c = {};
  for (const key of ['base', 'lows', 'hue', 'rim'])
    c[key] = to[key].map((v, i) => lerp(from[key][i], v, t));
  return c;
}
