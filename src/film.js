import { clamp, smooth, lerp, interpolate, colorMix, colorSet, deviceView } from './stage.js';

const $ = (s) => document.querySelector(s);
const { max, min, sin, cos, PI } = Math;
const copy = [
  ['Light', '光，自有引力。'],
  ['Orbit', '沿着光，转一圈。'],
  ['Optics', '一线入镜。'],
  ['Focus', '让光，慢一刻。'],
  ['Flow', '落在屏幕，漾成波纹。'],
  ['Finish', '四种颜色，同一束光。'],
  ['Halo', ''],
];
function timed(t, a, b) {
  return clamp((t - a) / (b - a));
}
function ease(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 * 0.5;
}
function drift(t) {
  return 0.27 * t + 0.73 * smooth(t);
}
function hybrid(t) {
  return 0.38 * t + 0.62 * (1 - (1 - t) ** 3);
}
function filmFrame(t, W, H, hero) {
  const mob = W / H <= 1.15,
    ar = W / H,
    k = min(6, Math.floor(t / 3.5)),
    s = timed(t, 3.5 * k, 3.5 * (k + 1)),
    e = drift(s),
    short = H < 630;
  const v = deviceView(W, H, 0);
  const colors = [colorSet(0), colorSet(1), colorSet(2), colorSet(3)];
  let palette = colors[0],
    ground = '#f9f8f4',
    ink = '#f7440d',
    toned = false;
  let ghost = 0,
    end = 0,
    caption = 0,
    position = mob ? 0.227 : 0.5,
    appear = 1,
    move = 1;
  let cx = mob ? 0.5 : 0.673,
    cy = mob ? 0.626 : 0.499,
    h = mob ? min(H * 0.435, W * 0.785) : min(H * 0.685, W * 0.45);
  if (mob && short) cy = 0.621;
  Object.assign(v, {
    x: W * cx,
    y: H * cy,
    h,
    shadow: 0,
    sx: W * cx,
    sy: H * cy + 0.52 * h,
    life: 1.74 + t * 0.91,
    time: t,
    sweep: 0.3 * sin(t * 1.72) + 0.5,
    phase: 0.62 * t,
  });
  const lookup = (a, b) => lerp(a, b, e);
  if (k === 0) {
    // Sweep across the shell from a grazing reflection to a full silhouette.
    const start = hybrid(s);
    const lum = smooth(timed(s, 0.08, 0.98));
    Object.assign(v, {
      h: h * lerp(1.55, 1.02, start),
      rx: lerp(31, 12, start),
      ry: lerp(86, 31, start),
      rz: lerp(-54, -23.5, start),
      ellipse: v.ellipse * lerp(0.43, 0.99, start),
      hr: lerp(12, 32, start),
      tilt: lerp(0.73, 0.33, start),
      dy: lerp(-18, 0, start),
      ring: lerp(0.05, 1, lum),
      energy: 0.87 * (1 - lum),
      sweep: lerp(-0.3, 1.14, start),
      shadow: smooth(s * 0.99),
      thickness: lerp(3, 13.25, start),
    });
    appear = smooth(timed(s, 0, 0.072));
    caption = smooth(timed(s, 0.1, 0.38)) * (1 - smooth(timed(s, 0.83, 0.995)));
    move = 1 - start;
  } else if (k === 1) {
    // The moving object eclipses the large italic title.
    palette = colors[3];
    const y = H * 0.498;
    const hs = mob ? min(W * 0.78, H * 0.57) : min(H * 0.71, W * 0.51);
    Object.assign(v, {
      x: W * 0.5,
      y,
      h: hs,
      rx: lookup(9, -12),
      ry: lookup(375, 157),
      rz: lookup(-24, 19),
      energy: 0.59,
      ellipse: mob ? v.ellipse * 1.01 : 118,
      hr: lookup(30, 22),
      tilt: lookup(0.34, -0.43),
      sweep: lookup(1.21, -0.12),
      phase: lookup(4, -0.7),
      ring: 0.91,
      thickness: 9 + sin(e * PI) * 7.8,
      flex: 4.3 * sin(e * PI),
      scatter: 0.12,
    });
    ghost = 0.93 * smooth(s * 5.5) * (1 - smooth(timed(s, 0.862, 0.997)));
    ground = '#ff521c';
    toned = true;
    ink = '#fff7df';
    palette.rim = [1, 0.94, 0.81];
    palette.hue = [1, 0.66, 0.34];
    v.sx = W * 0.51;
    v.sy = y + hs * 0.536;
    v.shadow = 0.62;
  } else if (k === 2) {
    // Push into the camera, then open it along the optical axis.
    const macro = deviceView(W, H, 1);
    const fast = hybrid(s);
    const zoom = mob ? min(1.86 * W, 1.16 * H) : min(H * 2.03, W * 1.33);
    Object.assign(v, macro, {
      x: W * (mob ? 0.67 : 0.758),
      y: H * (mob ? 0.67 : 0.634),
      h: zoom * lerp(1.17, 1, fast),
      rx: lerp(-18, -49, fast),
      ry: lerp(-14, -31, fast),
      rz: lerp(18, 9, fast),
      open: smooth(timed(s, 0.175, 0.972)),
      sweep: lookup(0.05, 1.08),
      life: 4.2 + t,
      time: t,
      phase: t * 0.71,
    });
    caption = smooth(timed(s, 0.03, 0.23)) * (1 - smooth(timed(s, 0.83, 1)));
    move = (1 - fast) * 0.69;
    position = mob ? 0.217 : 0.44;
    if (mob) v.y = H * (0.695 - 0.063 * v.open);
  } else if (k === 3) {
    // One continuous lateral dolly. The sensor stays in view while the stack closes.
    palette = colors[2];
    ground = '#e5edf5';
    ink = '#1b68be';
    const z = mob ? min(2.49 * W, H * 1.39) : min(2.38 * W, 4.1 * H);
    Object.assign(v, {
      x: W * (mob ? 0.56 : 0.6),
      y: H * (mob ? 0.64 : 0.601),
      h: z,
      rx: lookup(-46, -58),
      ry: lookup(-53, -30),
      rz: lookup(14, 3),
      px: 20,
      py: -60.9,
      pz: -23,
      open: 1 - 0.895 * smooth(timed(s, 0.43, 0.987)),
      emblem: 0,
      ring: 0,
      sweep: lookup(0, 1),
    });
    v.pz = -6 - v.open * 19.4;
    v.x -= W * (mob ? 0.044 : 0.087) * smooth(timed(s, 0.41, 1));
    v.y -= H * (mob ? 0.064 : 0.04) * smooth(timed(s, 0.41, 1));
    if (mob) {
      caption = smooth(timed(s, 0.08, 0.26)) * (1 - smooth(timed(s, 0.76, 0.96)));
      position = 0.199;
      move = 1 - e;
    }
  } else if (k === 4) {
    const start = hybrid(s);
    palette = colors[1];
    Object.assign(v, {
      rx: lookup(-15, 7),
      ry: lerp(263, 164, start),
      rz: lerp(37, -11, start),
      h: h * lerp(1.25, 1, start),
      hr: lookup(13, 39),
      ring: smooth(timed(s, 0.32, 0.95)),
      thickness: 9,
      seed: lookup(0.9, 4),
      mx: 0.25 + 0.55 * s,
      my: 0.62 + 0.29 * sin(s * 5),
      tilt: lerp(-0.41, 0.34, start),
      shadow: e,
      sweep: lookup(0.8, 0.37),
    });
    caption = smooth(timed(s, 0.046, 0.28)) * (1 - smooth(timed(s, 0.81, 0.99)));
    position = mob ? 0.222 : 0.475;
    move = 1 - e;
  } else if (k === 5) {
    // Four matched cuts on one orbit.
    const u = s * 4,
      at = min(3, Math.floor(u)),
      sub = u - at;
    const j = [1, 2, 3, 0][at];
    const f = smooth(sub);
    palette = colors[j];
    ground = ['#ffecda', '#e3ebf3', '#e0ddd8', '#faf9f5'][at];
    ink = ['#ef470b', '#1f70c6', '#3f3d3a', '#fc460c'][at];
    Object.assign(v, {
      x: W * 0.5,
      y: H * 0.495,
      rx: 14 - 6 * sub,
      ry: 42 - 20 * sub,
      rz: -24 + 2 * at + 2.2 * f,
      h: mob ? min(W * 0.81, H * 0.55) : H * 0.7,
      shadow: 0.72,
      sx: W * 0.44,
      sy: H * 0.495 + (mob ? min(W * 0.81, H * 0.55) : H * 0.7) * 0.502,
      ellipse: mob ? v.ellipse : 116,
      tilt: 0.314 + sin(s * 6) * 0.12,
      phase: s * 4.62,
      thickness: 12.6,
      hr: 32,
      sweep: 0.02 + sub * 0.88,
      energy: 0.42 * (1 - f),
    });
    ghost = 0.72;
  } else {
    const progress = timed(t, 21, 24);
    const arrive = hybrid(timed(t, 21, 22.65));
    const out = smooth(timed(t, 22.05, 22.63));
    Object.assign(v, {
      x: W * 0.5,
      y: H * 0.5,
      h: (mob ? min(W * 0.78, H * 0.53) : H * 0.7) * (1 - arrive * 0.46),
      rx: lookup(11, 0),
      ry: lerp(32, 90, arrive),
      rz: lerp(-17, 0, arrive),
      ring: 1 - out,
      tilt: lerp(0.32, 0.04, arrive),
      hr: lerp(31, 4, arrive),
      ellipse: lerp(mob ? v.ellipse : 113, 152, arrive),
      thickness: 12 * (1 - out),
      sweep: progress,
    });
    appear = 1 - out;
    end = smooth(timed(t, 22.13, 22.71)) * (1 - smooth(timed(t, 23.71, 24)));
    palette = hero?.colors ?? colors[0];
    ink = ['#fb460a', '#e64512', '#1668d4', '#c9571c'][hero?.index ?? 0];
  }
  return {
    view: v,
    colors: palette,
    words: copy[k],
    k,
    ghost,
    caption,
    position,
    ground,
    toned,
    ink,
    appear,
    end,
    move,
  };
}

export function createFilm({ wake, layout, sound, freeze, getScene }) {
  const host = $('#experience'),
    movie = $('#film'),
    back = $('#filmGround'),
    ghost = $('#filmGhost'),
    world = $('#world');
  const title = $('.filmTitle'),
    endTitle = $('#filmEnd'),
    bar = $('#scrub'),
    progress = $('.progress'),
    counter = $('#counter');
  const pp = $('#playPause'),
    surface = $('#filmSurface'),
    exit = $('#exitFilm'),
    watch = $('#watch');
  let visible = false,
    playing = false,
    stamp = 0,
    elapsed = 0,
    hero = null,
    resumeAfter = false,
    seeking = false,
    saved = null;
  const css = (el, key, value) => el.style.setProperty(key, value);
  const seconds = (t) => '00:' + String(Math.floor(t)).padStart(2, '0');
  function drawUI(shot) {
    const { words, k, ghost: g, caption, position, ground, toned, ink, appear, end, move } = shot;
    if (movie.dataset.act != String(k)) {
      movie.dataset.act = String(k);
      $('#rubric').textContent = words[0];
      $('#filmHeadline').textContent = words[1];
    }
    if (movie.classList.contains('toned') !== toned) movie.classList.toggle('toned', toned);
    back.style.backgroundColor = ground;
    css(movie, '--film-ground', ground);
    css(movie, '--movie-accent', ink);
    css(back, '--movie-accent', ink);
    ghost.style.opacity = g;
    endTitle.style.opacity = end;
    endTitle.style.transform = 'translate(-50%,-54%) scale(' + (1.04 - 0.04 * end) + ')';
    title.style.opacity = caption;
    title.style.top = position * 100 + '%';
    title.style.transform = 'translateY(calc(-50% + ' + move * 18 + 'px))';
    world.style.opacity = appear;
    if (!seeking) bar.value = elapsed;
    counter.textContent = seconds(elapsed);
    bar.setAttribute('aria-valuetext', seconds(elapsed) + ' / 00:24');
    css(progress, '--played', ((elapsed / 24) * 100).toFixed(4) + '%');
  }
  function sync() {
    pp.querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
    pp.setAttribute('aria-label', playing ? '暂停短片' : '继续播放');
    surface.setAttribute('aria-label', playing ? '暂停短片' : '继续播放');
    movie.classList.toggle('paused', !playing && !seeking);
    if (playing) sound.score(elapsed);
    else sound.stop();
    wake();
  }
  function play() {
    if (elapsed >= 23.995) elapsed = 0;
    playing = true;
    stamp = performance.now();
    sync();
  }
  function pause() {
    playing = false;
    sync();
  }
  function toggle() {
    if (playing) pause();
    else play();
  }
  function start() {
    saved = document.activeElement;
    hero = getScene();
    elapsed = 0;
    visible = true;
    seeking = false;
    layout.inert = true;
    layout.setAttribute('aria-hidden', 'true');
    host.classList.add('cinema');
    movie.hidden = false;
    exit.focus({ preventScroll: true });
    drawUI(filmFrame(0, hero.W, hero.H, hero));
    play();
  }
  function close() {
    if (!visible) return;
    sound.stop();
    visible = false;
    playing = false;
    seeking = false;
    elapsed = 0;
    resumeAfter = false;
    movie.hidden = true;
    host.classList.remove('cinema');
    layout.inert = false;
    layout.removeAttribute('aria-hidden');
    world.style.opacity = '';
    (saved || watch).focus({ preventScroll: true });
    freeze(false);
    wake();
  }
  function seek(t) {
    elapsed = clamp(t, 0, 24);
    stamp = performance.now();
    if (playing) sound.score(elapsed);
    wake();
  }
  watch.onclick = start;
  exit.onclick = close;
  surface.onclick = pp.onclick = toggle;
  bar.addEventListener('pointerdown', () => {
    seeking = true;
    resumeAfter = playing;
    if (playing) pause();
    else sync();
  });
  function release() {
    if (!seeking) return;
    seeking = false;
    if (resumeAfter) play();
    else sync();
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  bar.oninput = () => seek(Number(bar.value));
  document.addEventListener('keydown', (ev) => {
    if (!visible || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === 'Escape') {
      close();
      ev.preventDefault();
    }
    if (ev.key === ' ' && document.activeElement !== pp) {
      ev.preventDefault();
      if (!ev.repeat) toggle();
    }
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      ev.preventDefault();
      seek(elapsed + (ev.key === 'ArrowLeft' ? -2 : 2));
    }
    if (ev.key === 'Tab') {
      const focusable = [movie.querySelector('.sound'), exit, pp, bar];
      ev.preventDefault();
      const at = focusable.indexOf(document.activeElement);
      focusable[(at + (ev.shiftKey ? 3 : 1)) % 4].focus({ preventScroll: true });
    }
  });
  return {
    get visible() {
      return visible;
    },
    get playing() {
      return playing;
    },
    pause,
    frame(W, H, dt, ms) {
      if (playing) {
        elapsed += max(0, ms - stamp) / 1000;
        stamp = max(ms, stamp);
        if (elapsed >= 24) {
          close();
          return null;
        }
      }
      const shot = filmFrame(elapsed, W, H, hero);
      drawUI(shot);
      return shot;
    },
    retimeAudio() {
      if (playing) sound.score(elapsed);
    },
  };
}
