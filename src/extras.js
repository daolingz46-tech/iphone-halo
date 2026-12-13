import { finishes } from './materials.js';
import { logoBody } from './emblem.js';
import { clamp } from './stage.js';

const $ = (s) => document.querySelector(s);
const { sin, cos, PI } = Math;
const swatches = ['#ff4a0c', '#e75414', '#1668d4', '#ba5127'];
function drawing() {
  const art = $('#blueprint');
  const ring = (a, b, x, y, op = 1, w = 0.85) =>
    '<ellipse cx="' +
    x +
    '" cy="' +
    y +
    '" rx="' +
    a +
    '" ry="' +
    b +
    '" opacity="' +
    op +
    '" stroke-width="' +
    w +
    '"/>';
  const line = (x, y, x1, y1, op = 1, att = '') =>
    '<line x1="' +
    x +
    '" y1="' +
    y +
    '" x2="' +
    x1 +
    '" y2="' +
    y1 +
    '" opacity="' +
    op +
    '" ' +
    att +
    '/>';
  let s = '<g transform="translate(200 237) rotate(-32)">';
  s += line(0, -232, 0, 230, 0.87, 'stroke-dasharray="12 4 2 4"');
  for (const x of [-94, 94]) s += line(x, -182, x, 185, 0.52, 'stroke-dasharray="3 4"');
  s += line(-160, 92, 159, -92, 0.35, 'stroke-dasharray="1 5"');
  for (const [j, y] of [-148, -75, 0, 75, 148].entries()) {
    const r = [94, 87, 75, 86, 94][j];
    const d = [14, 5, 9, 5, 16][j];
    s += ring(r, 0.32 * r, 0, y);
    s += ring(r - 2, 0.32 * (r - 2), 0, y, 0.55);
    s += ring(r - 7, 0.32 * (r - 7), 0, y, 0.86);
    s +=
      '<path d="M' +
      -r +
      ' ' +
      y +
      'v' +
      d +
      ' a' +
      r +
      ' ' +
      r * 0.32 +
      ' 0 0 0 ' +
      r * 2 +
      ' 0v-' +
      d +
      '"/>';
    for (let i = 0; i < 100; i++) {
      const a = (PI * i) / 100;
      s += line(
        r * cos(a),
        y + r * 0.32 * sin(a),
        r * cos(a),
        y + d + r * 0.32 * sin(a),
        0.59,
        'stroke-width=".46"',
      );
    }
    if (j === 2) {
      s += ring(28, 9, 0, y);
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        s +=
          '<path d="M' +
          28 * cos(a) +
          ',' +
          (y + 9 * sin(a)) +
          ' Q' +
          40 * cos(a + 0.37) +
          ',' +
          (y + 13 * sin(a + 0.37)) +
          ' ' +
          68 * cos(a + 0.57) +
          ',' +
          (y + 21.76 * sin(a + 0.57)) +
          '"/>';
      }
    } else {
      for (let i = 0; i < (j === 0 || j === 4 ? 7 : 3); i++)
        s += ring(
          r - 11 - i * 2.1,
          0.32 * (r - 11 - i * 2.1),
          0,
          y + 2 * i * 0.51,
          0.78 - i * 0.086,
          0.6,
        );
    }
  }
  for (const k of [1, -1]) {
    s +=
      '<path opacity=".73" stroke-width=".76" d="M' +
      k * 57 +
      ' -205V-148L' +
      k * 41 +
      ' -75L' +
      k * 22 +
      ' 0L' +
      k * 38 +
      ' 75L' +
      k * 41 +
      ' 148L0 199"/>';
  }
  s += '</g>';
  for (const [x, y] of [
    [34, 32],
    [366, 32],
    [34, 424],
    [366, 424],
  ]) {
    s += line(x - 5, y, x + 5, y, 0.76) + line(x, y - 5, x, y + 5, 0.76);
  }
  art.innerHTML = s;
}
function poster(scene) {
  const { v, colors, index, chapter, stage } = scene;
  const w = 1440,
    h = 1800,
    cv = $('#poster'),
    ctx = cv.getContext('2d', { alpha: false });
  const accent = swatches[index];
  const back = ctx.createRadialGradient(w * 0.56, h * 0.45, 64, w * 0.48, h * 0.52, 1120);
  back.addColorStop(0, '#fffefa');
  back.addColorStop(0.57, '#faf9f5');
  back.addColorStop(1, '#f2f0eb');
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, w, h);
  const lens = chapter === 1;
  let render = {
    ...v,
    x: w * 0.5,
    y: h * 0.552,
    h: Math.min(h * 0.6, (w * 0.45 * 152) / (v.ellipse + v.thickness * 1.33)),
  };
  if (lens) {
    render = {
      ...v,
      x: w * 0.633,
      y: h * 0.7,
      h: Math.min(w * 1.895, h * 1.64),
      emblem: 0,
      shadow: 0,
    };
  } else {
    ctx.save();
    ctx.translate(w * 0.492, h * 0.552 + 0.512 * render.h);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, render.h * 0.32);
    shadow.addColorStop(0, 'rgba(42,32,24,.132)');
    shadow.addColorStop(0.37, 'rgba(42,32,24,.062)');
    shadow.addColorStop(1, 'rgba(42,32,24,0)');
    ctx.scale(1, 0.154);
    ctx.fillStyle = shadow;
    ctx.fillRect(-w, -h, w * 2, h * 2);
    ctx.restore();
  }
  ctx.drawImage(stage.paint(render, colors, w, h), 0, 0);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const word = (text, x, y, spacing, draw = true) => {
    let dx = 0;
    for (const char of text) {
      if (draw) ctx.fillText(char, x + dx, y);
      dx += ctx.measureText(char).width + spacing;
    }
    return dx - spacing;
  };
  function title() {
    ctx.font = '550 142px HaloSans, sans-serif';
    const first = word('iPhone', 0, 0, -5.7, false);
    ctx.font = 'italic 400 174px HaloSerif, serif';
    const second = word('Halo', 0, 0, -4, false);
    const gap = 32;
    const start = (w - first - second - gap) / 2;
    ctx.font = '550 142px HaloSans, sans-serif';
    ctx.fillStyle = '#1b1b19';
    word('iPhone', start, 247, -5.7);
    ctx.font = 'italic 400 174px HaloSerif, serif';
    ctx.fillStyle = accent;
    word('Halo', start + first + gap, 247, -4);
    ctx.font = '490 36px HaloCN, "Microsoft YaHei", sans-serif';
    const subtitle = ['光，自有引力。', '看见光的路径。', '指尖落下，光起涟漪。'][chapter];
    const width = word(subtitle, 0, 0, 5, false);
    ctx.fillStyle = '#2b2a26';
    word(subtitle, (w - width) / 2 + 7, 328, 5);
  }
  title();
  ctx.fillStyle = '#211f1d';
  ctx.save();
  ctx.translate(84, h - 109);
  ctx.scale(1.66, 1.66);
  ctx.translate(-13, -3);
  ctx.fill(new Path2D(logoBody));
  ctx.restore();
  ctx.font = '500 28px HaloSans, sans-serif';
  word('iPhone Concept', 148, h - 76, -0.3);
  if (!lens) {
    ctx.fillStyle = '#2b2927';
    ctx.font = '480 27px HaloCN, "Microsoft YaHei", sans-serif';
    const width = word(finishes[index].name, 0, 0, 2.7, false);
    word(finishes[index].name, w - 89 - width, h - 78, 2.7);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w - 116 - width, h - 88, 8, 0, 2 * PI);
    ctx.fill();
  }
}
function saveCanvas(cv, name) {
  const a = document.createElement('a');
  a.href = cv.toDataURL('image/png');
  a.download = name + '.png';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
}
export function createExtras({ getScene, toast, sound, freeze, sceneTo }) {
  const notebook = $('#notebook'),
    print = $('#print');
  let focusRef = null,
    tag = '',
    edition = '';
  drawing();
  function show(dialog) {
    focusRef = document.activeElement;
    freeze(true);
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('[data-close]')?.focus({ preventScroll: true });
  }
  function close(dialog) {
    if (!dialog.open) return;
    dialog.close();
    freeze(false);
    if (focusRef && focusRef.isConnected) focusRef.focus({ preventScroll: true });
    focusRef = null;
  }
  for (const dialog of [notebook, print]) {
    dialog.querySelector('[data-close]').onclick = () => close(dialog);
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      close(dialog);
    });
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        close(dialog);
    });
  }
  $('#about').onclick = () => {
    sound.note(1);
    show(notebook);
  };
  for (const el of notebook.querySelectorAll('button[data-go]'))
    el.onclick = () => {
      close(notebook);
      sceneTo(Number(el.dataset.go));
    };
  $('#capture').onclick = async () => {
    const scene = getScene();
    sound.shutter();
    tag = finishes[scene.index].name;
    const category = ['Halo', 'Optics', 'Flow'][scene.chapter];
    edition = category;
    $('.captionPrint span').textContent = category + ' · ' + tag;
    await document.fonts.ready;
    poster(scene);
    scene.stage.render(scene.v, scene.colors);
    show(print);
  };
  $('#savePoster').onclick = () => {
    saveCanvas($('#poster'), 'iPhone-' + edition + '-' + tag);
    sound.note(1);
  };
  $('#wallpaper').onclick = () => {
    const { v, colors, stage, index } = getScene();
    const photo = stage.paint(v, colors, 1179, 2556, true);
    saveCanvas(photo, 'Halo-Flow-' + finishes[index].name);
    sound.shutter();
    toast('壁纸已生成 · 1179 × 2556');
    freeze(false);
  };
  return {
    close: () => {
      close(notebook);
      close(print);
    },
  };
}
