const assert = require('node:assert/strict');
const { launch } = require('../scripts/browser.cjs');

const origin = process.env.TEST_SITE || 'http://127.0.0.1:4173/';
const allowed = 'no-user-gesture-required';
const blocked = 'document-user-activation-required';

async function check(policy, name, exercise, mobile = false) {
  const browser = await launch(['--mute-audio', '--autoplay-policy=' + policy]);
  try {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      isMobile: mobile,
      hasTouch: mobile,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    if (!process.env.TEST_SITE) {
      await page.route('**/*', (route) =>
        route.request().url() === origin
          ? route.fulfill({ path: 'docs/index.html', contentType: 'text/html; charset=utf-8' })
          : route.fulfill({ status: 204 }),
      );
    }
    // Sample the final gain node, including its mute envelope, without playing
    // the tests through the user's speakers. No app-specific test hooks.
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect;
      window.meter = { peak: 0, contexts: 0 };
      AudioNode.prototype.connect = function (dest, ...args) {
        if (dest === this.context.destination) {
          const analyser = this.context.createAnalyser();
          analyser.fftSize = 4096;
          connect.call(this, analyser);
          const samples = new Float32Array(analyser.fftSize);
          window.meter.contexts++;
          setInterval(() => {
            analyser.getFloatTimeDomainData(samples);
            let peak = 0;
            for (const value of samples) peak = Math.max(peak, Math.abs(value));
            window.meter.peak = Math.max(window.meter.peak, peak);
          }, 20);
        }
        return connect.call(this, dest, ...args);
      };
    });
    await page.goto(origin, { waitUntil: 'load', timeout: 90000 });
    async function buttons(on) {
      const states = await page
        .locator('.sound')
        .evaluateAll((els) => els.map((el) => el.getAttribute('aria-pressed')));
      assert.deepEqual(states, [String(on), String(on)]);
    }
    async function audible() {
      await page.waitForFunction(() => window.meter.peak > 0.001, null, { timeout: 4000 });
    }
    async function reset() {
      await page.evaluate(() => {
        window.meter.peak = 0;
      });
    }
    async function quiet() {
      await page.waitForTimeout(320);
      await reset();
      await page.waitForTimeout(230);
      assert.ok(await page.evaluate(() => window.meter.peak < 0.0001), 'Expected silence');
    }
    const press = (selector) =>
      mobile ? page.locator(selector).tap() : page.locator(selector).click();
    await buttons(true);
    if (policy === blocked) assert.equal(await page.evaluate(() => window.meter.peak), 0);
    await exercise({ page, buttons, press, audible, reset, quiet });
    assert.equal(await page.evaluate(() => window.meter.contexts), 1);
    assert.deepEqual(errors, []);
    console.log('PASS', name);
  } finally {
    await browser.close();
  }
}

(async () => {
  await check(
    allowed,
    'opening chime when autoplay is allowed',
    async ({ audible, press, buttons, quiet }) => {
      await audible();
      await press('.layout .sound');
      await buttons(false);
      await quiet();
      await press('[data-color="2"]');
      await quiet();
    },
  );
  await check(
    blocked,
    'first click starts the film with its score',
    async ({ press, buttons, audible, quiet }) => {
      await press('#watch');
      await audible();
      await press('#film .sound');
      await buttons(false);
      await quiet();
      await press('#film .sound');
      await buttons(true);
      await audible();
      await press('#playPause');
      await quiet();
      await press('#playPause');
      await audible();
    },
  );
  await check(
    blocked,
    'first touch plays a finish sound',
    async ({ press, audible }) => {
      await press('[data-color="1"]');
      await audible();
    },
    true,
  );
  await check(blocked, 'first key plays the dial sound', async ({ page, audible }) => {
    await page.keyboard.press('ArrowRight');
    await audible();
  });
  await check(
    blocked,
    'muting first stays silent until unmuted',
    async ({ press, buttons, quiet, audible }) => {
      await press('.layout .sound');
      await buttons(false);
      await press('#watch');
      await quiet();
      await press('#exitFilm');
      await press('[data-color="1"]');
      await quiet();
      await press('.layout .sound');
      await buttons(true);
      await audible();
    },
    true,
  );
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
