import {
  createStage,
  deviceView,
  colorSet,
  colorMix,
  interpolate,
  clamp,
  lerp,
  damp,
  wrap,
  near,
  smooth,
} from './stage.js';
import { finishes } from './materials.js';
import { audioDeck } from './sound.js';
import { createFilm } from './film.js';
import { createExtras } from './extras.js';

const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const { min, max, abs, sin, cos, round, sqrt } = Math;
const main = $('#experience'),
  actor = $('#actor'),
  shadow = $('#shadow'),
  wheel = $('#wheel'),
  label = $('#gesture span');
const dial = $('#ticks'),
  layout = $('.layout'),
  copies = $$('.copy');
const reduceMatch = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = reduceMatch.matches;
const chapters = [
  {
    caption: '拖动旋转',
    aria: '旋转机身',
    action: '左右拖动或按方向键旋转，轻点翻面，长按后松开光环。',
    max: 359,
  },
  {
    caption: '滑动拆解镜组',
    aria: '镜组展开程度',
    action: '向左上方拖动以拆开镜组，轻点可拆开或合拢。',
    max: 100,
  },
  {
    caption: '拖动改变光纹',
    aria: '调整屏幕光纹',
    action: '在屏幕上拖动，改变壁纸。轻点切换光纹。',
    max: 359,
  },
];
dial.innerHTML = Array.from(
  { length: 105 },
  (_, i) => '<i class="' + ((i - 52) % 5 === 0 ? 'major' : '') + '"></i>',
).join('');
const sound = audioDeck();
const accent = ['#fa460d', '#ee490f', '#146ad6', '#ba4d23'];
const state = { chapter: 0, color: 0, angle: 0, tilt: 0, open: 1, fabric: 0, vx: 0, px: 0, py: 0 };
let W = 0,
  H = 0,
  ratio = 1,
  pixelLimit = 3.12e6,
  lastTime = 0,
  frameId = 0,
  dirty = 1;
let pointer = null,
  view,
  staged = null,
  transition = null,
  palette = colorSet(0),
  paintFrom = palette,
  paintTarget = palette,
  paintTime = 1,
  film = null,
  extras = null;
let time = 0,
  energy = 0,
  wave = 0,
  swing = 0,
  swell = 0,
  charge = 0,
  poseX = 0,
  poseY = 0;
let angle = 0,
  tilt = 0,
  open = 1,
  fabric = 0,
  active = true,
  angleRate = 12,
  holdAt = -1,
  shimmer = 0,
  lastTick = 0;
let toastTimer,
  speedAvg = 0,
  speedCount = 0,
  paused = false;
let spring = { x: 0, y: 0, point: 0, t: 0, held: false },
  overLight = false,
  flowPinned = false;
function orbitPoint(x, y) {
  if (!view || state.chapter !== 0 || transition) return null;
  const { h, tilt, ellipse, hr, dy, dx, rz } = view;
  const px = ((x - view.x) * 152) / h,
    py = ((view.y - y) * 152) / h;
  // Keep the device draggable, even behind the front leg of the light trail.
  const inside = Math.abs(px * cos(rz * 0.0174533) + py * sin(rz * 0.0174533)) < 39;
  if (inside) return null;
  const u = (px - dx) * cos(tilt) + (py - dy) * sin(tilt);
  const v = (py - dy) * cos(tilt) - (px - dx) * sin(tilt);
  let dist = 1e6,
    t = 0;
  for (let j = 0; j < 86; j++) {
    const a = (j * 2 * Math.PI) / 86;
    const d = (u - ellipse * cos(a)) ** 2 + (v - hr * sin(a)) ** 2;
    if (d < dist) {
      dist = d;
      t = a;
    }
  }
  return dist < (13 + view.thickness * 0.51) ** 2 ? t : null;
}
function releaseSpring() {
  spring.held = false;
  spring.t = 0;
  overLight = false;
  main.classList.remove('onRing');
}
function newSpring() {
  spring = { x: 0, y: 0, point: 0, t: 0, held: false };
  overLight = false;
  main.classList.remove('onRing');
}
function wake() {
  dirty = 1;
  if (!frameId && active) frameId = requestAnimationFrame(loop);
}
const stage = createStage($('#scene'), wake);
const now = () => performance.now() * 0.001;
function toast(message) {
  const item = $('#toast');
  item.textContent = message;
  item.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => item.classList.remove('show'), 2150);
}
function updateSize() {
  const b = main.getBoundingClientRect();
  W = max(1, round(b.width));
  H = max(1, round(b.height));
  const mobile = W / H <= 1.15;
  let pxMax = stage.flat ? 2.68e6 : pixelLimit;
  const prefer = mobile ? clamp(devicePixelRatio, 1.72, 2.75) : clamp(devicePixelRatio, 1.95, 2.35);
  ratio = min(prefer, sqrt(pxMax / (W * H)), 4100 / W, 4100 / H);
  stage.resize(W, H, ratio);
  staged = deviceView(W, H, state.chapter);
  transition = null;
  if (paused && view) {
    view = advance(0.001);
    hud(view);
    stage.render(view, palette);
  }
  wake();
}
function hud(v) {
  const f = v.shadow;
  shadow.style.opacity = clamp(f);
  if (f > 0.005) {
    shadow.style.width = v.h * 0.72 + 'px';
    shadow.style.height = v.h * 0.12 + 'px';
    shadow.style.left = v.sx + 'px';
    shadow.style.top = v.sy + 'px';
  }
}
function updateDial() {
  const c = state.chapter;
  const val = c === 0 ? angle : c === 1 ? open * 100 : fabric;
  const display = c === 1 ? clamp(round(val), 0, 100) : wrap(round(val));
  const shift = (c === 1 ? 140 - val * 2.8 : val * -1.4) % 35;
  dial.style.transform = 'translateX(calc(-50% + ' + shift.toFixed(2) + 'px))';
  if (wheel.getAttribute('aria-valuenow') !== String(display))
    wheel.setAttribute('aria-valuenow', String(display));
  const content = pointer
    ? pointer.orbit !== null && pointer.moved
      ? '松手回弹'
      : charge > 0.11
        ? '松手释光'
        : display + (c === 1 ? '%' : '°')
    : overLight
      ? '拉动光环'
      : chapters[c].caption;
  if (label.textContent !== content) label.textContent = content;
  const click = round(val / (c === 1 ? 7 : 10));
  if (lastTick !== click && pointer && pointer.moved) sound.tick(clamp(abs(state.vx) / 900));
  lastTick = click;
}
function copyState() {
  const c = state.chapter,
    info = chapters[c];
  main.dataset.stage = c;
  $$('.chapters button').forEach((el, i) => el.setAttribute('aria-pressed', c === i));
  copies.forEach((el, i) => (el.hidden = c !== i));
  actor.setAttribute('aria-label', info.action);
  wheel.setAttribute('aria-label', info.aria);
  wheel.setAttribute('aria-description', info.action);
  wheel.setAttribute('aria-valuemax', info.max);
  $('#gesture svg').style.display = c === 0 ? '' : 'none';
  updateDial();
}
function playEntry() {
  if (reduced || !Element.prototype.animate) return;
  const elems = copies[state.chapter].children;
  [...elems].forEach((el, i) => {
    for (const running of el.getAnimations()) running.cancel();
    el.animate(
      [
        { opacity: 0, transform: 'translateY(15px)' },
        { opacity: 1, transform: 'none' },
      ],
      {
        duration: 548,
        easing: 'cubic-bezier(.2,.75,.22,1)',
        delay: i * 54 + 64,
        fill: 'backwards',
      },
    );
  });
}
function paint(index, quiet = false) {
  paintFrom = palette;
  state.color = index;
  paintTarget = colorSet(index);
  paintTime = reduced ? 1 : 0;
  if (reduced) palette = paintTarget;
  document.documentElement.style.setProperty('--accent', accent[index]);
  $$('.palette button').forEach((btn, i) => btn.setAttribute('aria-pressed', i === index));
  const output = $('#finishName');
  output.textContent = finishes[index].name;
  if (!reduced && output.animate)
    output.animate(
      [
        { opacity: 0.1, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 366 },
    );
  if (!quiet) {
    sound.note(index + 1);
    swell = 0.62;
    shimmer = 1;
    wave = 0.24;
  }
  wake();
}
function sceneTo(chapter, home = false) {
  if (pointer) cancelGrip();
  const prev = state.chapter;
  const from = view ? { ...view } : deviceView(W, H, prev);
  if (home) paint(0, true);
  state.chapter = chapter;
  flowPinned = false;
  newSpring();
  staged = deviceView(W, H, chapter);
  angle = tilt = fabric = state.angle = state.tilt = state.vx = state.fabric = 0;
  poseX = poseY = state.px = state.py = charge = 0;
  energy = swing = swell = wave = 0;
  angleRate = 12;
  open = state.open = 1;
  transition = { from, elapsed: 0, length: reduced ? 0 : chapter === prev ? 0.86 : 1.18, prev };
  copyState();
  if (prev !== chapter) playEntry();
  if (chapter === prev) shimmer = 0.87;
  sound.note(prev === chapter ? 0 : chapter + 3);
  wake();
}
function pulse(amount = 0.65) {
  wave = amount;
  energy = max(energy, amount * 0.6);
  swell = amount;
  wake();
}
function tap() {
  if (state.chapter === 0) {
    angleRate = 6.9;
    const current = state.angle / 180;
    state.angle = (Math.floor(current + 0.49) + 1) * 180;
    state.tilt = 0;
    state.vx = 0;
    pulse(0.66);
    sound.note(3);
  } else if (state.chapter === 1) {
    state.open = state.open > 0.5 ? 0 : 1;
    sound.note(state.open ? 5 : 1);
  } else {
    state.fabric += 83;
    state.px = 0;
    state.py = 0;
    pulse(0.51);
    sound.note(5);
  }
  wake();
}
function advance(dt) {
  const c = state.chapter;
  if (!pointer && abs(state.vx) > 0.04) {
    state.angle += state.vx * dt;
    state.vx *= Math.exp(-4.78 * dt);
    if (abs(state.vx) < 0.2) state.vx = 0;
  }
  const immediate = reduced && !pointer;
  const oldAngle = angle;
  const lock = pointer && pointer.moved;
  const approach = (o, t, k) => (immediate ? t : damp(o, t, k, dt));
  angle = approach(angle, state.angle, lock ? 38 : angleRate);
  tilt = approach(tilt, state.tilt, lock ? 27 : 12.8);
  open = approach(open, state.open, lock ? 24 : 8.9);
  fabric = approach(fabric, state.fabric, lock ? 24 : 7.6);
  if (abs(angle - state.angle) < 0.012) angle = state.angle;
  if (abs(open - state.open) < 0.0006) open = state.open;
  if (abs(fabric - state.fabric) < 0.012) fabric = state.fabric;
  const chargeGoal =
    pointer && !pointer.moved && pointer.origin === actor && c === 0
      ? clamp((now() - pointer.t0 - 0.24) * 2.35)
      : 0;
  charge = damp(charge, chargeGoal, 12, dt);
  if (chargeGoal > 0.15 && holdAt < 0) {
    holdAt = time;
    sound.hold(true);
  }
  energy = damp(energy, clamp(abs(angle - oldAngle) / max(0.001, dt) / 570), 8, dt);
  swing = damp(swing, clamp((angle - oldAngle) / max(0.001, dt) / 7, -95, 95), 7.8, dt);
  wave *= Math.exp(-3.05 * dt);
  swell *= Math.exp(-2.32 * dt);
  shimmer *= Math.exp(-2.36 * dt);
  poseX = damp(poseX, state.px, 10.6, dt);
  poseY = damp(poseY, state.py, 10.6, dt);
  if (paintTime < 1) {
    paintTime = clamp(paintTime + dt * 2.2);
    palette = colorMix(paintFrom, paintTarget, smooth(paintTime));
  }
  if (c === 1) {
    const ct = state.open > 0.5 ? '合拢镜组' : '展开镜组';
    const text = $('#unfold span');
    if (ct !== text.textContent) text.textContent = ct;
  }
  const v = { ...staged };
  const idle = reduced ? 0 : 1;
  const t = time * idle,
    ct = cos(t * 0.7),
    st = sin(t * 0.71);
  v.time = t;
  v.life = 1.75 + t * 0.61;
  v.sweep = 0.15 + idle * 0.073 * sin(0.77 * t) + 0.48 * shimmer;
  v.energy = energy + charge * 0.68;
  v.burst = wave;
  v.phase = angle * 0.0174533 + fabric * 0.0174533;
  v.mx = 0.5 + poseX * 0.48;
  v.my = 0.5 + poseY * 0.48;
  if (c === 0 || c === 2) {
    if (!spring.held) {
      spring.t += dt * 9;
      if (spring.t > 8 || reduced) {
        spring.x = 0;
        spring.y = 0;
        spring.t = 0;
      }
    }
    if (spring.held && pointer) {
      let dx = ((pointer.x - pointer.x0) * 152) / staged.h,
        dy = ((pointer.y0 - pointer.y) * 152) / staged.h;
      const mag = Math.hypot(dx, dy),
        force = clamp(66 / max(1, mag));
      spring.x = damp(spring.x, dx * force, 43, dt);
      spring.y = damp(spring.y, dy * force, 43, dt);
    }
    v.pullX = spring.x;
    v.pullY = spring.y;
    v.pullT = spring.point;
    v.pullWave = spring.t;
    v.rz -= spring.x * 0.039 * Math.exp(-0.17 * spring.t * spring.t);
    v.rx += spring.y * 0.061 * Math.exp(-0.17 * spring.t * spring.t);
    const ping = wave * sin(9.1 * wave);
    v.rx += tilt + 1.52 * st + idle * poseY * 4.9;
    v.ry += angle + 1.45 * sin(0.84 * t) + idle * poseX * 5;
    v.rz += idle * poseX * 0.93 + 0.94 * sin(t * 0.63) + tilt * 0.14 + 0.044 * swing;
    v.y += v.h * (0.009 * st + 0.006 * poseY * idle - 0.013 * charge);
    v.x += v.h * 0.008 * poseX * idle;
    v.h *= 1 - 0.04 * charge + 0.035 * ping;
    const ySpin = clamp(tilt * 0.004, -0.113, 0.113);
    v.tilt +=
      0.024 * sin(t * 0.49) +
      idle * (poseX * 0.063 + poseY * 0.039) -
      0.0031 * swing +
      ySpin +
      0.145 * charge +
      0.067 * ping;
    v.hr += 1.8 * sin(t * 0.47) + 0.141 * swing + tilt * 0.17 - 11 * charge + 3.9 * ping;
    v.ellipse *= 1 - 0.18 * charge - 0.065 * energy + 0.062 * ping;
    v.thickness *= 1 + 0.18 * sin(0.61 * t) * idle + 0.49 * energy + 0.43 * charge + 0.74 * swell;
    v.flex = 3.65 * energy + 0.049 * swing + poseY * 2.7 + 8 * charge * ct + 4.6 * ping;
    v.scatter = 0.21 * wave + 0.19 * energy + 0.12 * charge;
    v.dy = poseY * 3.6 - tilt * 0.26 + 1.3 * st + 4.2 * ping;
    v.dx = poseX * 4.8;
    v.shadow = 1 - 0.144 * st + 0.2 * energy - 0.25 * charge;
    v.sx += v.h * (0.013 * poseX + 0.036 * sin(v.phase));
    if (c === 2) {
      v.seed += fabric * 0.0174533;
      v.ry += poseX * 5.8;
      v.rx += poseY * 2.8;
      v.tilt += 0.085 * sin(fabric * 0.01745);
      v.dy += 3.6 * sin(fabric * 0.01);
      v.dx += 3.1 * cos(fabric * 0.01);
    }
  } else {
    v.open = open;
    v.rx += 0.74 * sin(0.74 * t) + idle * poseY * 3.44;
    v.ry += 0.84 * sin(0.56 * t) + idle * poseX * 3.52;
    v.rz += 0.52 * sin(0.81 * t) + poseX * 0.57;
    const more = 1 - open;
    v.x -= W * (W / H <= 1.15 ? 0.084 : 0.025) * more;
    v.y -= H * (W / H <= 1.15 ? 0.05 : 0.009) * more;
    v.h *= 1 + (W / H <= 1.15 ? 0.12 : 0.036) * more;
    v.sweep += open * 0.29;
  }
  if (transition) {
    const tx = transition;
    tx.elapsed += dt;
    let k = tx.length === 0 ? 1 : clamp(tx.elapsed / tx.length);
    if (k === 1) {
      transition = null;
      return v;
    }
    const ease = 1 - (1 - k) ** 4 * (1 + 4 * k);
    const a = { ...tx.from };
    a.ry = near(v.ry, a.ry);
    const out = interpolate(a, v, ease);
    out.h *= 1 - 0.149 * sin(ease * Math.PI);
    out.rz -= sin(ease * Math.PI) * 5;
    if (c !== tx.prev) {
      if (c === 1) {
        out.ring *= 1 - smooth(ease * 1.58);
        out.open = smooth((k - 0.31) / 0.66) * v.open;
      } else if (tx.prev === 1) {
        out.open = tx.from.open * (1 - smooth(k / 0.43));
        out.ring *= smooth((ease - 0.32) * 1.47);
      } else {
        out.rz -= 7 * sin(ease * Math.PI);
        out.phase += sin(ease * Math.PI) * 1.68;
        out.scatter += 0.12 * sin(ease * Math.PI);
      }
    }
    return out;
  }
  return v;
}
function loop(ms) {
  frameId = 0;
  if (!active || document.hidden) return;
  if (paused && !dirty) return;
  const interval = lastTime ? ms - lastTime : 16.66;
  const cap = stage.flat
    ? 30
    : pointer || film?.playing || transition || abs(state.angle - angle) > 0.04 || energy > 0.015
      ? 60
      : 40;
  if (lastTime > 0 && interval < 1000 / cap - 1.28 && !dirty) {
    frameId = requestAnimationFrame(loop);
    return;
  }
  lastTime = ms;
  const dt = clamp(interval / 1000, 0.001, 0.072);
  if (!paused) {
    if (!reduced) time += dt;
    if (film?.visible) {
      const shot = film.frame(W, H, dt, ms);
      if (shot) {
        hud(shot.view);
        stage.render(shot.view, shot.colors);
      } else {
        view = advance(0.001);
        hud(view);
        stage.render(view, palette);
        updateDial();
      }
    } else {
      view = advance(dt);
      hud(view);
      stage.render(view, palette);
      updateDial();
    }
  }
  dirty = 0;
  if (!stage.slow && !stage.flat && speedCount < 36 && !paused && !film?.visible && time > 1.4) {
    speedAvg += interval;
    speedCount++;
    if (speedCount === 36 && speedAvg / speedCount > 48) {
      pixelLimit = 1.7e6;
      updateSize();
    }
  }
  const animating = film?.visible
    ? film.playing
    : !reduced ||
      transition ||
      pointer ||
      paintTime < 1 ||
      wave > 0.002 ||
      swell > 0.002 ||
      abs(state.vx) > 0.2 ||
      abs(angle - state.angle) > 0.03 ||
      abs(fabric - state.fabric) > 0.03 ||
      abs(open - state.open) > 0.002 ||
      abs(poseX - state.px) + abs(poseY - state.py) > 0.001;
  if (animating && !paused && !frameId) frameId = requestAnimationFrame(loop);
}
function grip(e) {
  if (e.button !== 0 || pointer || paused || film?.visible) return;
  const origin = e.currentTarget;
  if (!e.isPrimary && e.pointerType !== 'mouse') return;
  if (origin.setPointerCapture && e.isTrusted) origin.setPointerCapture(e.pointerId);
  origin.focus({ preventScroll: true });
  const t = now();
  pointer = {
    origin,
    id: e.pointerId,
    t0: t,
    t,
    x: e.clientX,
    y: e.clientY,
    x0: e.clientX,
    y0: e.clientY,
    a0: angle,
    o0: open,
    f0: fabric,
    vel: 0,
    moved: false,
  };
  pointer.orbit = origin === actor ? orbitPoint(e.clientX, e.clientY) : null;
  if (pointer.orbit !== null) {
    spring = { x: 0, y: 0, t: 0, point: pointer.orbit, held: true };
  }
  state.vx = 0;
  main.classList.add('gripping');
  holdAt = -1;
  wake();
}
function move(e) {
  if (!pointer || e.pointerId !== pointer.id) return;
  const p = pointer,
    fromWheel = p.origin === wheel;
  const t = now(),
    dt = clamp(t - p.t, 0.007, 0.128),
    dx = e.clientX - p.x0,
    dy = e.clientY - p.y0;
  if (!p.moved && abs(dx) + abs(dy) < 4) return;
  if (!p.moved) {
    p.moved = true;
    if (holdAt >= 0) {
      holdAt = -1;
      sound.hold(false);
    }
  }
  let span = fromWheel ? wheel.clientWidth : min(staged.h * 0.7, W * 0.42);
  if (p.orbit !== null) {
    const distance = Math.hypot(dx, dy);
    if (distance > 40 !== p.chime) {
      if (distance > 40) sound.note(2);
      p.chime = distance > 40;
    }
  } else if (state.chapter === 0) {
    const sensitivity = fromWheel ? 0.82 : clamp(168 / span, 0.34, 0.95);
    state.angle = p.a0 + dx * sensitivity;
    state.tilt = fromWheel ? 0 : clamp((dy * 52) / staged.h, -26, 26);
    p.vel = lerp(p.vel, ((e.clientX - p.x) * sensitivity) / dt, 0.62);
    if (!fromWheel) {
      state.px = clamp(dx * 0.0033, -1, 1);
      state.py = clamp(-dy * 0.004, -1, 1);
    }
  } else if (state.chapter === 1) {
    state.open = clamp(p.o0 + (fromWheel ? dx / span : (-dx - dy) / min(W * 0.49, H * 0.48)));
  } else {
    flowPinned = true;
    state.fabric = p.f0 + ((dx + dy * 0.58) * 235) / span;
    if (!fromWheel) {
      state.px = clamp((e.clientX - staged.x) / (staged.h * 0.26), -1, 1);
      state.py = clamp((staged.y - e.clientY) / (staged.h * 0.495), -1, 1);
    }
    wave = max(wave, 0.27);
  }
  p.x = e.clientX;
  p.y = e.clientY;
  p.t = t;
  if (e.cancelable) e.preventDefault();
  wake();
}
function release(e) {
  if (!pointer || e.pointerId !== pointer.id) return;
  const p = pointer;
  const wasHolding = now() - p.t0 > 0.32 && state.chapter === 0 && p.origin === actor && !p.moved;
  if (!p.moved) {
    if (!wasHolding && p.orbit !== null) {
      pulse(0.84);
      sound.note(5);
    } else if (wasHolding) {
      pulse(reduced ? 0.07 : 1);
      sound.note(6);
    } else if (p.origin === wheel) {
      const b = wheel.getBoundingClientRect(),
        dx = (e.clientX - b.left) / b.width - 0.5;
      if (state.chapter === 0) {
        state.angle += abs(dx) < 0.05 ? 90 : dx * 224;
        angleRate = 9;
      } else if (state.chapter === 1) state.open = clamp(dx + 0.5);
      else state.fabric += abs(dx) < 0.07 ? 60 : dx * 340;
      sound.tick(0.73);
    } else tap();
  } else if (p.orbit !== null) {
    pulse(reduced ? 0.04 : 0.39);
    sound.note(6);
  } else if (state.chapter === 0) {
    const f = p.origin === wheel ? 0.22 : 0.58;
    state.vx = reduced ? 0 : clamp(p.vel * f * clamp(1 - (now() - p.t) / 0.119), -980, 980);
    angleRate = 13;
  }
  cancelGrip();
}
function cancelGrip() {
  if (pointer) {
    if (spring.held) releaseSpring();
    const { origin, id } = pointer;
    pointer = null;
    if (origin.hasPointerCapture?.(id)) origin.releasePointerCapture(id);
  }
  if (holdAt >= 0) sound.hold(false);
  holdAt = -1;
  main.classList.remove('gripping');
  state.tilt = 0;
  if (state.chapter !== 2) state.px = state.py = 0;
  wake();
}
function nudge(direction, step) {
  if (state.chapter === 0) {
    state.vx = 0;
    state.angle += direction * step;
    angleRate = 11;
  } else if (state.chapter === 1) state.open = clamp(state.open + (direction * step) / 150);
  else state.fabric += direction * step;
  sound.tick(0.3);
  wake();
}
function key(e) {
  if (e.altKey || e.metaKey || e.ctrlKey || paused || film?.visible) return;
  const target = e.target;
  if (target.closest('.palette,.chapters')) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const opt = [...target.parentElement.querySelectorAll('button')];
      const next = opt[wrap(opt.indexOf(target) + (e.key === 'ArrowLeft' ? -1 : 1), opt.length)];
      next.focus();
      next.click();
      e.preventDefault();
    }
    return;
  }
  if (
    e.key === 'ArrowRight' ||
    e.key === 'ArrowLeft' ||
    e.key === 'ArrowUp' ||
    e.key === 'ArrowDown'
  ) {
    e.preventDefault();
    nudge(['ArrowRight', 'ArrowUp'].includes(e.key) ? 1 : -1, e.shiftKey ? 45 : 15);
  } else if (e.key === 'Home' || e.key === 'End') {
    e.preventDefault();
    let start = e.key === 'Home';
    if (state.chapter === 1) state.open = start ? 0 : 1;
    else if (state.chapter === 0) {
      state.angle = start ? 0 : 359;
      state.vx = 0;
    } else state.fabric = start ? 0 : 359;
    wake();
  } else if ((target === actor || target === wheel) && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    if (!e.repeat) tap();
  } else if (e.key === 'Escape') sceneTo(0);
}
function hover(e) {
  if (pointer || e.pointerType === 'touch' || film?.visible || paused || reduced) return;
  if (state.chapter === 2 && (e.target !== actor || flowPinned)) return;
  const hoverRing = e.target === actor && orbitPoint(e.clientX, e.clientY) !== null;
  if (overLight !== hoverRing) {
    overLight = hoverRing;
    main.classList.toggle('onRing', overLight);
  }
  const x = (e.clientX - staged.x) / (staged.h * 0.66);
  const y = (staged.y - e.clientY) / (staged.h * 0.53);
  const factor = e.target === actor ? 1 : 0.18;
  state.px = clamp(x, -1, 1) * factor;
  state.py = clamp(y, -1, 1) * factor;
  wake();
}
function syncSound() {
  const allowed = sound.enabled;
  for (const el of $$('.sound')) {
    el.setAttribute('aria-pressed', allowed);
    el.setAttribute('aria-label', allowed ? '关闭音效' : '开启音效');
    el.querySelector('.sound-label').textContent = allowed ? '音效开' : '音效关';
  }
}
function setSound() {
  if (sound.toggle(!film?.playing) == null) {
    toast('此浏览器暂不支持音效');
    return;
  }
  syncSound();
  if (film?.playing) film.retimeAudio();
}

// Run before the chapter, dial and film handlers so the first action is audible.
function activateAudio(event) {
  if (!event.isTrusted || !sound.enabled || event.target.closest?.('.sound')) return;
  if (
    event.type === 'pointerdown' &&
    event.pointerType !== 'mouse' &&
    !navigator.userActivation?.isActive
  )
    return;
  const action = event.target.closest?.('button, input, #actor, #wheel');
  sound.unlock(Boolean(action));
}
for (const type of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) {
  document.addEventListener(type, activateAudio, { capture: true, passive: true });
}
function freeze(flag) {
  if (flag && pointer) cancelGrip();
  paused = flag;
  if (!flag) {
    lastTime = 0;
    wake();
  }
}
for (const el of [actor, wheel]) {
  el.addEventListener('pointerdown', grip);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', cancelGrip);
  el.addEventListener('lostpointercapture', (e) => {
    if (pointer?.id === e.pointerId) cancelGrip();
  });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
document.addEventListener('pointermove', hover, { passive: true });
document.documentElement.addEventListener('pointerleave', () => {
  if (!pointer && state.chapter !== 2) state.px = state.py = 0;
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Tab') document.body.classList.add('keyboard');
  key(e);
});
document.addEventListener('pointerdown', () => document.body.classList.remove('keyboard'), {
  capture: true,
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelGrip();
    if (film?.playing) film.pause();
    sound.suspend(true);
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
  } else {
    lastTime = 0;
    sound.suspend(false);
    wake();
  }
});
window.addEventListener('blur', cancelGrip);
window.addEventListener('resize', updateSize);
reduceMatch.addEventListener?.('change', () => {
  reduced = reduceMatch.matches;
  wake();
});
wheel.addEventListener(
  'wheel',
  (e) => {
    if (paused || film?.visible || e.ctrlKey) return;
    const delta =
      (abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY) *
      (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 260 : 1);
    if (!delta) return;
    e.preventDefault();
    nudge(Math.sign(delta), clamp(abs(delta) * 0.24, 1, 36));
  },
  { passive: false },
);
$('.brand').onclick = () => sceneTo(0, true);
$('#reset').onclick = () => sceneTo(state.chapter);
$('#unfold').onclick = tap;
$$('.sound').forEach((el) => (el.onclick = setSound));
$$('.chapters button').forEach((el, i) => (el.onclick = () => sceneTo(i)));
$$('.palette button').forEach((el, i) => (el.onclick = () => paint(i)));
function getScene() {
  return {
    v: view,
    colors: palette,
    stage,
    chapter: state.chapter,
    index: state.color,
    W,
    H,
    ratio,
  };
}
updateSize();
copyState();
view = advance(0.001);
hud(view);
stage.render(view, palette);
film = createFilm({ wake, layout, sound, freeze, getScene });
extras = createExtras({ freeze, getScene, toast, sound, sceneTo });
syncSound();
sound.start();
wake();
