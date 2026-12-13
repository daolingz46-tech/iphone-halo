import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const angles = [31, 0, -31, 60, -60, 80, -80, 90, -90];
export const finishes = [0, 1, 2, 3];
export const layers = [0.17, 0.379, 0.588, 0.797].map((t) => 2 + 39 * t).concat(41.268);

export function filename(group, key) {
  return group + '_' + key + '.webp';
}

export function embedViews(directory) {
  const map = {};
  function load(group, key) {
    const file = join(directory, filename(group, key));
    const bytes = readFileSync(file);
    if (
      bytes.toString('ascii', 0, 4) !== 'RIFF' ||
      bytes.toString('ascii', 8, 12) !== 'WEBP' ||
      bytes.readUInt32LE(4) + 8 !== bytes.length
    ) {
      throw Error('Invalid WebP: ' + file);
    }
    return 'data:image/webp;base64,' + bytes.toString('base64');
  }
  for (const color of finishes) {
    map[color] = {};
    for (const key of [...angles, 'macro']) map[color][key] = load(color, key);
  }
  map.elements = layers.map((_, i) => load('elements', i));
  return map;
}
