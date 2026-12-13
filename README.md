# iPhone Halo

**光，自有引力。** 把橙色光环向外拉，松手，看它从金属边缘弹回。再转到镜头和屏幕，跟着同一束光走完三个场景。

[在线体验](https://daolingz46-tech.github.io/iphone-halo/) · [下载单文件 HTML](https://github.com/daolingz46-tech/iphone-halo/releases/latest/download/iPhone-Halo.html) · [English](#english)

[![iPhone Halo 首页。银色概念机悬在暖白背景上，橙色光环穿过机身前后。](preview/hero.png)](https://daolingz46-tech.github.io/iphone-halo/)

这是独立设计实验，与 Apple 无隶属或合作关系。镜组是艺术演绎。网站用 Three.js、GLSL、Canvas 和 Web Audio 在浏览器里实时绘制与发声。

## 先玩一下

下载 HTML 后双击打开，或直接打开仓库中的 [docs/index.html](docs/index.html)。单文件内含模型、字体、音效代码和备用视图，无需联网或启动服务器。

| 场景 | 可以试试 |
| --- | --- |
| 外观设计 | 拖动机身或底部刻度旋转，轻点翻面，长按蓄光。拉住光环后松手，观察它绕过机身。 |
| 影像系统 | 左上方向拖动拆开主摄镜组，反向拖动合拢。 |
| 屏幕体验 | 拨动光纹，生成一张 1179 × 2556 的 PNG 壁纸。 |
| 定格 | 选择四种配色之一，在任意场景拍下 1440 × 1800 海报。 |
| 短片 | 站内的 24 秒动画支持暂停和拖动进度，配乐跟随播放位置。 |

交互音效和短片原声默认开启。浏览器若限制自动播放，首次点击、触摸或按键时会自动尝试启用声音。页面与短片共用右上角的声音开关，静音会持续到本次页面关闭或刷新。

键盘可用 Tab 选中控件。聚焦机身或刻度后，用方向键微调，按住 Shift 加大步幅。短片播放时按空格暂停或继续，左右键跳转两秒，Esc 退出。设备不支持硬件 WebGL 2 时，页面会切换到 Canvas 2D 备用视图。

## 本地开发

使用 Node.js 20 或更高版本与 npm。常规构建无需 Python、系统字体或图形加速。

```sh
git clone https://github.com/daolingz46-tech/iphone-halo.git
cd iphone-halo
npm ci
npm run dev
```

打开 [本地预览](http://127.0.0.1:4173/)。每次刷新都会重新编译内存中的页面。用下面的命令更新可分发版本并检查它是否与源码一致。

```sh
npm run build
npm test
```

将生成的 `docs/index.html` 放到任意静态站点即可。这个仓库的 GitHub Pages 直接读取 `main` 分支下的 `docs/`。

## 从哪里改

| 文件 | 内容 |
| --- | --- |
| [src/site.html](src/site.html) · [src/style.css](src/style.css) | 中文文案、版式、手势区与响应式布局 |
| [src/app.js](src/app.js) · [src/stage.js](src/stage.js) | 拖拽、惯性、场景切换、相机与渲染调度 |
| [src/model.js](src/model.js) · [src/materials.js](src/materials.js) | 程序化几何体、镜片、材质和 `finishes` 配色 |
| [src/orbit.js](src/orbit.js) | 光环曲线、丝带、粒子与受力回弹 |
| [src/fallback.js](src/fallback.js) · [assets/fallback](assets/fallback) | Canvas 2D 备用路径与 45 张本地 WebP 视图 |
| [src/film.js](src/film.js) · [src/sound.js](src/sound.js) | 七段实时镜头、合成音乐和触控音效 |
| [src/extras.js](src/extras.js) | 设计手记、海报与壁纸导出 |

## 测试与更换资源

`npm test` 校验构建一致性、内嵌资源、符号引用和许可文本。完整交互测试使用本机的 Chrome、Edge 或 Chromium。没有可用浏览器时，可先运行 `npx playwright-core install chromium`，也可用环境变量 `BROWSER_PATH` 指定可执行文件。

```sh
npm run test:ui
npm run test:mobile
npm run test:canvas
npm run test:audio
```

交互测试在离线模式下运行，截图与结果写入未跟踪的 `checks/` 目录。附加 `-- --quick` 可跳过整段短片播放。音频测试用本地构建模拟允许和限制自动播放的浏览器，采样音量开关之后的信号。

- 改了机身、镜组或配色时，在支持 WebGL 2 的浏览器环境运行 `npm run bake`，更新备用视图。用 `npm run bake -- checks/views` 可以先把结果输出到其他目录。
- 改了中文文案时，如需扩充字体子集，在 Python 虚拟环境中运行 `python -m pip install -r scripts/requirements.txt`，再运行 `python scripts/subset.py path/to/NotoSansSC-VF.ttf`。请使用 Noto Sans SC 可变字体并核对随附的许可文本。
- 更新资源后运行 `npm run build` 和 `npm test`。提交时包含对应源码、必要资源和新的 `docs/index.html`。

## English

An independent, interactive iPhone concept. Pull the light ring and release it, rotate the device, separate the camera elements or make a wallpaper. The 24-second film runs in real time with a synthesized score. Sound is on by default. If autoplay is restricted, the first interaction activates audio. The page and film share one mute button.

[Try the demo](https://daolingz46-tech.github.io/iphone-halo/) or open `docs/index.html` offline. To develop, use Node.js 20+, run `npm ci`, then `npm run dev`. Run `npm run build` to regenerate the standalone file and `npm test` to verify it. The interface is in Simplified Chinese.

## 许可 · License

项目自有代码沿用 [ISC 许可](LICENSE)。Three.js、字体和第三方标识的适用范围见 [第三方声明](THIRD_PARTY.md)。项目许可不授予 Apple 标识或 iPhone 商标的使用权。

Original project code is licensed under [ISC](LICENSE). See [third-party notices](THIRD_PARTY.md) for bundled software, fonts and marks. This independent concept is not affiliated with or endorsed by Apple Inc.
