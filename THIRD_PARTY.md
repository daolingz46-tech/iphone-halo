# Third-party notices

[ISC](LICENSE) covers the project's own source code. The standalone HTML embeds the project license and the notices for the bundled software and fonts in the text block with id `licenses`.

| Component | Role | License |
| --- | --- | --- |
| [Three.js](https://github.com/mrdoob/three.js/tree/r179) | WebGL renderer | [MIT](https://github.com/mrdoob/three.js/blob/r179/LICENSE) |
| [Inter Tight](https://fontsource.org/fonts/inter-tight) | Latin sans serif | SIL Open Font License 1.1 |
| [Instrument Serif](https://fontsource.org/fonts/instrument-serif) | Italic display face | SIL Open Font License 1.1 |
| [Noto Sans SC](https://github.com/notofonts/noto-cjk) | Simplified Chinese subset, weights 400–680 | [SIL Open Font License 1.1](licenses/NotoSansSC-OFL.txt) |

The SIL Open Font License in `licenses/NotoSansSC-OFL.txt` accompanies `assets/HaloCN.woff2`, a subset of Noto Sans SC 2.004. It retains the font's copyright and license metadata. The bundled Latin fonts and Three.js are installed from the exact packages in `package-lock.json`. Their respective notices are copied from their package files on each build.

This is an independent design study. It is not affiliated with, sponsored by or endorsed by Apple Inc. Apple, the Apple logo and iPhone are third-party marks. The ISC license grants no rights to these names or marks, including their depiction in `src/emblem.js`, device renders, exports and screenshots.

For a rebranded version, change the mark in `src/emblem.js` and the product names in the page, film and exports. Regenerate the fallback images with `npm run bake` before running `npm run build`. Refresh the preview if you redistribute screenshots.
