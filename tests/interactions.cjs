const { chromium, firefox, webkit } = require('playwright-core'),
  { pathToFileURL } = require('url'),
  path = require('path'),
  fs = require('fs'),
  assert = require('node:assert/strict');
const { launch } = require('../scripts/browser.cjs');
const flags = process.argv.slice(2);
const {
  BR = 'auto',
  MODE = flags.includes('--canvas') ? 'fallback' : 'main',
  SMALL = flags.includes('--mobile'),
  REDUCE = flags.includes('--reduce'),
  SKIP_FULL = flags.includes('--quick'),
  FILE = 'docs/index.html',
} = process.env;
fs.mkdirSync('checks', { recursive: true });
const mobile = !!SMALL,
  soft = MODE === 'software',
  flat = MODE === 'fallback';
const key = [BR, MODE, mobile ? 'mobile' : 'wide', REDUCE ? 'reduce' : 'move'].join('_');
const limit = 20000;
const config = { width: mobile ? 390 : 1440, height: mobile ? 844 : 900 };
const prefix = 'checks/' + key + '-';
(async () => {
  let err = [],
    warn = [],
    net = [],
    images = [],
    stats = {},
    start;
  const engine = BR === 'webkit' ? webkit : BR === 'firefox' ? firefox : chromium;
  const channel = engine === chromium ? BR : undefined;
  const args = flat
    ? ['--disable-webgl']
    : soft
      ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
      : [];
  const browser =
    BR === 'auto' ? await launch(args) : await engine.launch({ channel, headless: true, args });
  try {
    const page = await browser.newPage({
      viewport: config,
      acceptDownloads: true,
      deviceScaleFactor: mobile ? 2 : 1,
      hasTouch: mobile,
      isMobile: mobile && BR !== 'firefox',
      locale: 'zh-CN',
      offline: true,
      reducedMotion: REDUCE ? 'reduce' : 'no-preference',
    });
    page.setDefaultTimeout(limit);
    const delay = (n) => page.waitForTimeout(n);
    const ready = async () => delay(REDUCE ? 510 : 1420);
    const loc = (s) => page.locator(s);
    const press = (s) => (mobile ? loc(s).tap() : loc(s).click());
    const snap = async (s) => page.screenshot({ path: prefix + s + '.png', scale: 'css' });
    const check = (code) => page.evaluate(code);
    const range = async () => +(await loc('#wheel').getAttribute('aria-valuenow'));
    page.on('console', (m) => {
      if (m.type() === 'error') err.push(m.text().slice(0, 600));
      else if (m.type() === 'warning') warn.push(m.text().slice(0, 260));
    });
    page.on('pageerror', (e) => err.push(e.stack.slice(0, 580)));
    page.on('request', (r) => {
      if (!r.url().startsWith('file:') && !r.url().startsWith('data:'))
        net.push(r.url().slice(0, 180));
    });
    page.on('crash', () => err.push('browser page crashed'));
    await page.addInitScript(() => {
      const o = HTMLCanvasElement.prototype.getContext;
      window.first = {};
      HTMLCanvasElement.prototype.getContext = function (...args) {
        const v = o.apply(this, args);
        if (this.id === 'scene' && v) {
          window.first.api = args[0];
          window.first.start = performance.now();
        }
        return v;
      };
      window.outputAudio = [];
      if (window.AudioContext) {
        const prev = AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator = function (...a) {
          window.outputAudio.push([performance.now(), this.state]);
          return prev.apply(this, a);
        };
      }
    });
    const tests = [];
    const mark = (s) => {
      tests.push(s);
      process.stdout.write(s + ' ');
    };
    async function download(selector, label, w, h) {
      const [saved] = await Promise.all([
        page.waitForEvent('download', { timeout: 12000 }),
        press(selector),
      ]);
      assert.equal(await saved.failure(), null);
      await saved.saveAs(prefix + label + '.png');
      const bytes = fs.readFileSync(prefix + label + '.png');
      assert.equal(bytes.readUInt32BE(16), w);
      assert.equal(bytes.readUInt32BE(20), h);
      assert(bytes.length > 48000, label + ' too small ' + bytes.length);
      images.push({ name: saved.suggestedFilename(), w, h, bytes: bytes.length });
    }
    async function drag(x, y, dx, dy, n = 14, hold = 220) {
      if (mobile && engine === chromium) {
        const client = await page.context().newCDPSession(page);
        const send = (type, x1, y1) =>
          client.send('Input.dispatchTouchEvent', {
            type,
            touchPoints:
              type === 'touchEnd'
                ? []
                : [{ x: x1, y: y1, id: 1, radiusX: 4, radiusY: 4, force: 0.75 }],
          });
        await send('touchStart', x, y);
        for (let i = 1; i <= n; i++) {
          await send('touchMove', x + (i * dx) / n, y + (i * dy) / n);
          await delay(16);
        }
        await delay(hold);
        const whileDown = await loc('#gesture').innerText();
        await send('touchEnd');
        await client.detach();
        return whileDown;
      }
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: n });
      await delay(hold);
      const whileDown = await loc('#gesture').innerText();
      await page.mouse.up();
      return whileDown;
    }
    start = Date.now();
    await page.goto(pathToFileURL(path.resolve(FILE)).href, { waitUntil: 'load' });
    await check(() => document.fonts.ready);
    await delay(480);
    await snap('start');
    stats = await check(() => ({
      paint: performance.getEntriesByType('paint').map((el) => [el.name, el.startTime]),
      api: first.api,
      init: first.start,
      fonts: [...document.fonts].map((f) => [f.family, f.status]),
      size: [innerWidth, innerHeight],
    }));
    if (flat) assert.equal(stats.api, '2d');
    if (flags.includes('--webgl')) assert.equal(stats.api, 'webgl2');
    assert.equal(await range(), 0);
    assert.equal(await loc('.chapters [aria-pressed=true]').innerText(), '外观设计');
    assert.equal(await loc('#finishName').innerText(), '月白银');
    assert.equal(
      await check(
        () =>
          [...document.querySelectorAll('use')].filter(
            (el) => !document.querySelector(el.getAttribute('href')),
          ).length,
      ),
      0,
    );
    assert.equal(
      await check(
        () =>
          [...document.querySelectorAll('[id]')].length -
          new Set([...document.querySelectorAll('[id]')].map((e) => e.id)).size,
      ),
      0,
    );
    assert.equal(
      await check(() => [...document.fonts].filter((f) => f.status === 'error').length),
      0,
    );
    mark('boot');
    const checkSound = async (on) => {
      for (const selector of ['.layout .sound', '#film .sound']) {
        const btn = loc(selector);
        assert.equal(await btn.getAttribute('aria-pressed'), String(on));
        assert.equal(await btn.getAttribute('aria-label'), on ? '关闭音效' : '开启音效');
        assert.equal(await btn.locator('.sound-label').textContent(), on ? '音效开' : '音效关');
      }
    };
    await checkSound(true);
    mark('sound-default');
    let cx = mobile ? 199 : 957,
      cy = mobile ? 458 : 450;
    const d1 = await drag(cx, cy, mobile ? 111 : 250, mobile ? 3 : 43);
    await delay(333);
    const v1 = await range();
    assert(v1 >= 42 && v1 < 185, 'drag phone ' + v1 + ' during ' + d1);
    if (engine === chromium) assert(await check(() => outputAudio.length > 0));
    mark('drag');
    await press('.layout .sound');
    await checkSound(false);
    await press('.layout .sound');
    await checkSound(true);
    mark('sound-toggle');
    await snap('turn');
    await press('#reset');
    await ready();
    assert.equal(await range(), 0);
    await (mobile ? page.touchscreen.tap(cx, cy) : page.mouse.click(cx, cy));
    await ready();
    await snap('pretap');
    assert.equal(await range(), 180);
    await snap('front');
    mark('tap');
    await press('#reset');
    await ready();
    let pull = await drag(
      mobile ? 48 : 581,
      mobile ? 511 : 562,
      mobile ? 8 : 38,
      mobile ? -118 : -157,
    );
    if (pull !== '松手回弹' && mobile) pull = await drag(44, 527, 48, -107);
    assert.equal(pull, '松手回弹', 'halo drag ' + pull);
    mark('spring');
    await delay(430);
    const hold = await drag(cx, cy, 0, 0, 1, 790);
    assert.equal(hold, '松手释光');
    mark('charge');
    await delay(400);
    for (const [c, caption] of ['月白银', '日冕橙', '雾凇蓝', '蚀影黑'].entries()) {
      await press('[data-color="' + c + '"]');
      await delay(REDUCE ? 80 : 530);
      assert.equal(await loc('.palette [aria-pressed=true]').getAttribute('aria-label'), caption);
      assert.equal(await loc('#finishName').textContent(), caption);
    }
    mark('colors');
    await press('[data-color="2"]');
    await delay(520);
    let rc = await loc('#wheel').boundingBox();
    await drag(rc.x + rc.width * 0.3, rc.y + 13, rc.width * 0.45, 0);
    await delay(295);
    assert((await range()) >= 54);
    await loc('#wheel').focus();
    const before = await range();
    await page.keyboard.press('ArrowRight');
    await delay(456);
    assert((await range()) - before >= 12);
    await page.keyboard.press('Home');
    await delay(710);
    assert.equal(await range(), 0);
    mark('dial');
    await press('#capture');
    await loc('#print[open]').waitFor();
    await delay(528);
    await snap('print');
    await download('#savePoster', 'art', 1440, 1800);
    await page.keyboard.press('Escape');
    await loc('#print').waitFor({ state: 'hidden' });
    mark('poster');
    await press('#about');
    await loc('#notebook[open]').waitFor();
    await delay(538);
    await snap('notes');
    await press('[data-go="1"]');
    await ready();
    assert.equal(await range(), 100);
    await snap('optics');
    await press('#unfold');
    await delay(1040);
    assert.equal(await range(), 0);
    await snap('closed');
    await drag(
      mobile ? 235 : 1120,
      mobile ? 510 : 528,
      mobile ? -110 : -310,
      mobile ? -130 : -219,
      21,
    );
    await delay(300);
    assert((await range()) > 79, 'lens slide ' + (await range()));
    mark('lens');
    await press('#capture');
    await loc('#print[open]').waitFor();
    await download('#savePoster', 'macro', 1440, 1800);
    await press('#print button[data-close]');
    await press('[data-chapter="2"]');
    await ready();
    assert.equal(await range(), 0);
    await snap('flow');
    await drag(cx, cy, mobile ? 54 : 129, mobile ? 36 : 79);
    await delay(718);
    assert((await range()) > 4);
    await download('#wallpaper', 'wall', 1179, 2556);
    await delay(390);
    await snap('saved');
    await press('#capture');
    await loc('#print[open]').waitFor();
    await download('#savePoster', 'screen', 1440, 1800);
    await press('#print button[data-close]');
    mark('wall');
    await press('[data-chapter="0"]');
    await ready();
    assert.equal(await loc('#finishName').textContent(), '雾凇蓝');
    await press('#watch');
    await delay(504);
    await press('#playPause');
    await delay(190);
    const t0 = await loc('#scrub').inputValue();
    await delay(298);
    assert.equal(t0, await loc('#scrub').inputValue());
    assert(+t0 > 0);
    await page.keyboard.press('ArrowRight');
    await delay(116);
    assert(+(await loc('#scrub').inputValue()) > +t0 + 1.93);
    await press('#playPause');
    await delay(464);
    await press('#film .sound');
    await checkSound(false);
    await press('#filmSurface');
    await delay(180);
    assert(await loc('#film').evaluate((e) => e.classList.contains('paused')));
    const r = await loc('#scrub').boundingBox();
    await page.mouse.click(r.x + r.width * 0.64, r.y + r.height * 0.5);
    await delay(430);
    assert.equal(await loc('#film').getAttribute('data-act'), '4');
    await snap('seeked');
    await page.keyboard.press('Escape');
    await delay(531);
    assert(await loc('#film').isHidden());
    assert.equal(await loc('#finishName').textContent(), '雾凇蓝');
    await press('.brand');
    await ready();
    assert.equal(await loc('#finishName').textContent(), '月白银');
    mark('film-controls');
    if (!SKIP_FULL) {
      await press('.layout .sound');
      await press('#watch');
      const tStart = Date.now();
      await loc('#film').waitFor({ state: 'hidden', timeout: 29500 });
      stats.filmDuration = Date.now() - tStart;
      assert(stats.filmDuration >= 23400 && stats.filmDuration < 28000);
      await delay(670);
      await snap('afterfilm');
      assert(
        fs.statSync(prefix + 'afterfilm.png').size > 0.62 * fs.statSync(prefix + 'start.png').size,
        'film must restore the device product view',
      );
      assert(
        +(await loc('#shadow').evaluate((el) => getComputedStyle(el).opacity)) > 0.7,
        'shadow must return after film',
      );
      mark('complete-film');
    }
    stats.audioVoices = await check(() => window.outputAudio.length);
    assert.deepEqual(err, []);
    assert.deepEqual(net, []);
    console.log(
      '\nPASS',
      key,
      JSON.stringify(stats),
      images.map((i) => i.bytes),
    );
  } catch (e) {
    console.log('\nFAIL', key, String(e), e.stack?.slice(0, 570));
    process.exitCode = 1;
  } finally {
    console.log('Errors', err.slice(0, 4), 'Warnings', warn.slice(0, 3), 'Network', net);
    fs.writeFileSync(
      prefix + 'results.json',
      JSON.stringify({ stats, images, err, warn, net, pass: !process.exitCode }, null, 2),
    );
    await browser.close();
  }
})();
