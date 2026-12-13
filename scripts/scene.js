import { createStage, deviceView, colorSet } from '../src/stage.js';
const cv = document.getElementById('scene');
const stage = createStage(cv, () => {}, { baking: true });
const hero = deviceView(1440, 900, 0);
const macro = deviceView(1440, 900, 1);
window.render = (mode, angle, color, hi = 0) => {
  let width = 480,
    height = 904,
    h = 790;
  let v = { ...hero, x: 240, y: 452, h, rz: 0, rx: 12, ry: angle, ring: 0, tilt: 0, emblem: 1 };
  if (mode === 'view') {
    if (hi) {
      width = 740;
      height = 1420;
      h = 1250;
      v = { ...v, x: 370, y: 710, h };
    }
    stage.phone.root.visible = true;
    stage.phone.front.visible = true;
  } else if (mode === 'macro') {
    width = 1340;
    height = 1640;
    h = 2016;
    v = { ...macro, x: 429, y: 585, h, ring: 0, open: 1, emblem: 0 };
  } else if (mode === 'pieces') {
    width = 350;
    height = 350;
    h = 2016;
    v = {
      ...macro,
      x: 175,
      y: 175,
      h,
      px: 20,
      py: -60.9,
      pz: -5.491 - angle,
      open: 1,
      ring: 0,
      emblem: 0,
    };
  }
  stage.resize(width, height, 1);
  stage.render(v, colorSet(color));
  const eye = stage.phone.lenses[0];
  if (mode === 'macro') {
    eye.cover.visible = false;
    eye.beam.visible = false;
    eye.layers.forEach((p) => p.children.forEach((o) => (o.visible = false)));
    stage.render(v, colorSet(color));
    eye.cover.visible = true;
    eye.beam.visible = true;
    eye.layers.forEach((p) => p.children.forEach((o) => (o.visible = true)));
  } else if (mode === 'pieces') {
    let visible = [];
    const pick =
      angle === 41.268 ? eye.cover : eye.layers.find((p) => Math.abs(p.position.z - angle) < 0.002);
    if (!pick) throw Error('missing element ' + angle);
    stage.phone.root.traverse((o) => {
      if (o.isMesh && o.parent !== pick && o.visible) {
        visible.push(o);
        o.visible = false;
      }
    });
    stage.render(v, colorSet(color));
    visible.forEach((o) => (o.visible = true));
  }
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const c = out.getContext('2d');
  c.drawImage(cv, 0, 0);
  if (stage.flat) throw Error('Lost WebGL context during render');
  return out.toDataURL('image/webp', hi ? 0.862 : mode === 'view' ? 0.81 : 0.835);
};
