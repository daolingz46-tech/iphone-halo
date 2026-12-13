const { chromium } = require('playwright-core');
const { existsSync } = require('node:fs');

// Respect a user-selected build. Otherwise prefer Playwright's local Chromium,
// then the standard Chrome or Edge installation. No browser is fetched here.
async function launch(args = []) {
  const options = { headless: true, args };
  if (process.env.BROWSER_PATH)
    return chromium.launch({ ...options, executablePath: process.env.BROWSER_PATH });
  if (existsSync(chromium.executablePath()))
    return chromium.launch({ ...options, executablePath: chromium.executablePath() });
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ ...options, channel });
    } catch (err) {
      if (!/not found|doesn't exist|not installed|executable/i.test(err.message)) throw err;
    }
  }
  throw Error('No Chromium browser. Run npx playwright-core install chromium or set BROWSER_PATH.');
}
module.exports = { launch };
